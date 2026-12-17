import { spawn, ChildProcess, execFileSync } from "child_process";
import fs from "fs";
import path from "path";
import {
  saveServerBuild,
  getServerBuild,
  listServerBuilds,
  failInterruptedBuilds,
  updateServerBuild,
  appendServerLog,
  ServerBuildRecord,
  BuildMode,
  createBuildDir,
  cleanBuildWorkspace,
  pruneOldBuildArtifacts,
} from "./store";
import {
  inspectSystemToolchain,
  detectFlutterPath,
  detectJavaHome,
} from "./preflight";
import { prepareWorkspace, findBuildOutputs } from "./workspace";
import { packageIosApp } from "./ios-package";
import {
  ensureBundleSigned,
  injectWorkspaceSigningConfig,
  sweepStaleSigningFiles,
} from "./signing";
import { validateBuildArtifact } from "./validate";

// Startup sweep: scrub any orphaned key.properties left over from prior process crashes
failInterruptedBuilds();
if (!listServerBuilds().some((b) => b.status === "running")) sweepStaleSigningFiles();

// Map to track active running child processes for cancellation
const activeProcesses = new Map<string, ChildProcess>();

// In-memory FIFO queue for builds to prevent overloading host CPU / memory
interface QueuedBuildTask {
  buildId: string;
  params: StartBuildParams;
}

const buildQueue: QueuedBuildTask[] = [];
let isWorkerBusy = false;

export interface StartBuildParams {
  appId: string;
  appName: string;
  repositoryId: string;
  branch?: string;
  platform: "android" | "ios";
  buildMode?: BuildMode;
  version: string;
  buildNumber: number;
  /** Which app to build when the repository holds several. */
  projectPath?: string;
}

/**
 * Validates repository ID format: 'owner/repo'.
 * Rejects leading hyphens, path traversal, or non-alphanumeric special characters (Finding #19).
 */
export function isValidRepositoryId(repoId: string): boolean {
  if (!repoId || typeof repoId !== "string") return false;
  if (repoId.startsWith("-") || repoId.includes("..") || repoId.length > 100) return false;
  return /^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(repoId);
}

/**
 * Validates version format: e.g. 1.0.0, 1.2.3-beta.1, v1.0 (Finding #20).
 * Strictly forbids path separators and path traversal characters.
 */
export function isValidVersion(version: string): boolean {
  if (!version || typeof version !== "string") return false;
  if (
    version.includes("/") ||
    version.includes("\\") ||
    version.includes("..") ||
    version.length > 32
  ) {
    return false;
  }
  return /^v?[0-9]+(\.[0-9]+)*(-[a-zA-Z0-9.]+)?$/.test(version);
}

/**
 * Validates build number as a positive integer (Finding #20).
 */
export function isValidBuildNumber(buildNumber: unknown): boolean {
  return (
    typeof buildNumber === "number" &&
    Number.isInteger(buildNumber) &&
    buildNumber > 0 &&
    buildNumber < 2100000000
  );
}

/**
 * Sanitizes child process environment by stripping all cloud credentials, tokens,
 * and API keys so builds cannot leak secrets via Gradle plugins or build scripts.
 */
function getSanitizedBuildEnv(): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env };

  const blockedPrefixes = [
    "GOOGLE_",
    "APPLE_",
    "GITHUB_",
    "FIREBASE_",
    "SUPABASE_",
    "AWS_",
    "AZURE_",
    "ANTHROPIC_",
    "OPENAI_",
  ];

  const blockedExact = [
    "APPFLOW_API_SECRET",
    "ANDROID_KEYSTORE_PASSWORD",
    "ANDROID_KEY_PASSWORD",
    "ANDROID_KEYSTORE_BASE64",
    "SECRET_KEY",
    "PRIVATE_KEY",
    "API_KEY",
    "TOKEN",
  ];

  for (const k of Object.keys(env)) {
    if (blockedPrefixes.some((p) => k.startsWith(p))) {
      delete env[k];
    } else if (blockedExact.includes(k)) {
      delete env[k];
    }
  }

  const { path: javaPath } = detectJavaHome();
  if (javaPath) {
    env.JAVA_HOME = javaPath;
    env.PATH = `${path.join(javaPath, "bin")}:${env.PATH || ""}`;
  }

  return env;
}

class BuildCancelledError extends Error {}

const isCancelled = (buildId: string) => getServerBuild(buildId)?.status === "cancelled";

/** Runs one build command, streaming its output into the build log. */
function runStep(
  buildId: string,
  command: string,
  args: string[],
  options: { cwd?: string; env: NodeJS.ProcessEnv; failure: string; secret?: string }
): Promise<void> {
  if (isCancelled(buildId)) return Promise.reject(new BuildCancelledError());
  return new Promise((resolve, reject) => {
    const proc = spawn(command, args, {
      cwd: options.cwd,
      stdio: ["ignore", "pipe", "pipe"],
      env: options.env,
      detached: true,
    });
    activeProcesses.set(buildId, proc);

    let cause = "";
    let previous = "";
    const forward = (level: "info" | "warn") => (data: Buffer) => {
      for (const raw of data.toString().split("\n").filter(Boolean)) {
        const line = options.secret ? raw.replaceAll(options.secret, "***") : raw;
        // Keep the tool's own explanation; an exit code alone tells the user nothing.
        if (/(^|\s)(error|fatal|e)( \([^)]*\))?: /i.test(line) || /What went wrong:/.test(previous)) cause = line.trim().slice(0, 300);
        previous = line;
        appendServerLog(buildId, `   ${line}`, level);
      }
    };
    proc.stdout?.on("data", forward("info"));
    proc.stderr?.on("data", forward("warn"));
    proc.on("close", (code) => {
      activeProcesses.delete(buildId);
      if (isCancelled(buildId)) reject(new BuildCancelledError());
      else if (code === 0) resolve();
      else reject(new Error(cause ? `${options.failure}: ${cause}` : `${options.failure} (exit code ${code})`));
    });
    proc.on("error", (err) => {
      activeProcesses.delete(buildId);
      reject(err);
    });
  });
}

/** Installs JavaScript dependencies with whichever package manager the project locks to. */
async function installJsDependencies(buildId: string, workspaceDir: string, appDir: string, env: NodeJS.ProcessEnv) {
  const managers: [lockfile: string, command: string, args: string[]][] = [
    ["pnpm-lock.yaml", "pnpm", ["install", "--frozen-lockfile"]],
    ["yarn.lock", "yarn", ["install"]],
    ["package-lock.json", "npm", ["ci"]],
  ];
  // In a monorepo the lockfile sits in a parent folder.
  for (let dir = appDir; ; dir = path.dirname(dir)) {
    const match = managers.find(([lockfile]) => fs.existsSync(path.join(dir, lockfile)));
    if (match || dir === workspaceDir) {
      const [, command, args] = match ?? ["", "npm", ["install"]];
      const cwd = match ? dir : appDir;
      appendServerLog(buildId, `   Executing '${command} ${args.join(" ")}'...`, "info");
      return runStep(buildId, command, args, { cwd, env, failure: `${command} install failed` });
    }
  }
}

function pickScheme(container: string[], cwd: string, projectName: string): string {
  const output = execFileSync("xcodebuild", ["-list", "-json", ...container], { cwd, encoding: "utf8", timeout: 180_000 });
  const info = JSON.parse(output.slice(output.indexOf("{")));
  const schemes: string[] = (info.workspace ?? info.project)?.schemes ?? [];
  const scheme = schemes.includes(projectName)
    ? projectName
    : schemes.find((s) => !/tests?$|^Pods|extension|widget/i.test(s));
  if (!scheme) throw new Error("The Xcode project has no app scheme. Open it in Xcode and share its scheme.");
  return scheme;
}

/**
 * Process the next queued build job in FIFO order.
 */
async function processQueue() {
  if (isWorkerBusy || buildQueue.length === 0) {
    return;
  }

  isWorkerBusy = true;
  const nextTask = buildQueue.shift()!;
  const { buildId, params } = nextTask;

  try {
    await executeBuildPipeline(buildId, params);
  } catch (err) {
    console.error(`Error in build pipeline ${buildId}:`, err);
  } finally {
    isWorkerBusy = false;
    setTimeout(processQueue, 100);
  }
}

/**
 * Executes the build pipeline steps for a specific build job.
 */
async function executeBuildPipeline(buildId: string, params: StartBuildParams) {
  const branch = params.branch || "main";
  const buildMode = params.buildMode || "release-aab";
  const buildDir = createBuildDir(buildId);
  const workspaceDir = path.join(buildDir, "workspace");
  const startTime = Date.now();
  let signingCleanup = () => {};

  try {
    updateServerBuild(buildId, { status: "running" });

    appendServerLog(buildId, `═══════════════════════════════════════════════════════════`, "step");
    appendServerLog(buildId, `🚀 Starting AppFlow Build [${buildId}]`, "step");
    const platformDisplay = params.platform === "ios" ? "iOS" : "Android";
    appendServerLog(buildId, `   App: ${params.appName} | Platform: ${platformDisplay} | Target: ${buildMode.toUpperCase()}`, "info");
    appendServerLog(buildId, `   Repository: ${params.repositoryId} | Branch: ${branch}`, "info");
    appendServerLog(buildId, `   Version: v${params.version} (Build #${params.buildNumber})`, "info");
    appendServerLog(buildId, `   Sandboxing: Child process environment stripped of all cloud credentials`, "info");
    appendServerLog(buildId, `═══════════════════════════════════════════════════════════`, "step");

    // ── Step 1: Preflight Toolchain Verification ────────────────────────────
    appendServerLog(buildId, `[1/6] 🔍 Inspecting System Toolchain...`, "step");
    const toolchain = inspectSystemToolchain();

    for (const tool of Object.values(toolchain.tools)) {
      if (tool.installed) {
        appendServerLog(buildId, `   • ${tool.name}: Installed (${tool.version || tool.path})`, "info");
      } else if (tool.required) {
        appendServerLog(buildId, `   • ${tool.name}: Missing (${tool.hint})`, "warn");
      }
    }

    // ── Step 2: Clone Repository with Sanitized Environment ─────────────────
    appendServerLog(buildId, `[2/6] 📥 Cloning repository ${params.repositoryId} [branch: ${branch}]...`, "step");

    if (fs.existsSync(workspaceDir)) {
      fs.rmSync(workspaceDir, { recursive: true, force: true });
    }
    fs.mkdirSync(workspaceDir, { recursive: true });

    const token = process.env.GITHUB_TOKEN;
    if (!token) {
      throw new Error("GitHub PAT not configured on server host (.env.local missing GITHUB_TOKEN)");
    }

    const cloneUrl = `https://x-access-token:${token}@github.com/${params.repositoryId}.git`;
    const sanitizedEnv = getSanitizedBuildEnv();

    const repoUrl = `https://github.com/${params.repositoryId}.git`;
    await runStep(buildId, "git", ["clone", "--depth", "1", "--branch", branch, cloneUrl, workspaceDir], {
      env: sanitizedEnv,
      failure: "Git clone failed",
      secret: token,
    });
    // Git remembers the clone URL; without this the project's build scripts could read the token.
    execFileSync("git", ["remote", "set-url", "origin", repoUrl], { cwd: workspaceDir });

    let commitSha: string | undefined;
    let commitMessage: string | undefined;
    let commitAuthor: string | undefined;

    try {
      const git = (...args: string[]) => execFileSync("git", args, { cwd: workspaceDir, encoding: "utf8" }).trim();
      commitSha = git("rev-parse", "--short", "HEAD");
      commitMessage = git("log", "-1", "--pretty=%s");
      commitAuthor = git("log", "-1", "--pretty=%an");
      appendServerLog(buildId, `   ✓ Cloned commit: ${commitSha} ("${commitMessage}") by ${commitAuthor}`, "info");
      updateServerBuild(buildId, { commitSha, commitMessage, commitAuthor });
    } catch {
      appendServerLog(buildId, `   ✓ Repository successfully cloned to workspace.`, "info");
    }

    // ── Step 3: Project Analysis & Configuration Validation ───────────────
    appendServerLog(buildId, `[3/6] 🔎 Validating Project Configuration...`, "step");
    const { layout, moved } = await prepareWorkspace(workspaceDir, params.projectPath);
    const { android, ios } = layout;
    const inWorkspace = (p: string) => path.join(workspaceDir, p);
    const projectDir = inWorkspace(layout.root);
    const isFlutter = layout.framework === "flutter";
    const isIos = params.platform === "ios";
    const flutterBin = detectFlutterPath();

    appendServerLog(buildId, `   • Framework: ${layout.framework}`, "info");
    appendServerLog(buildId, `   • App folder: ${layout.root || "repository root"}`, "info");
    if (layout.roots.length > 1) {
      appendServerLog(buildId, `   • This repository has several apps (${layout.roots.join(", ")}). Building '${layout.root}'.`, "warn");
    }
    for (const move of moved) appendServerLog(buildId, `   • Moved into place for this build: ${move}`, "info");
    appendServerLog(buildId, `   • Android project: ${android ? android.buildFile : "Not detected"}`, android || isIos ? "info" : "warn");
    appendServerLog(buildId, `   • iOS project: ${ios ? ios.xcodeproj : "Not detected"}`, ios || !isIos ? "info" : "warn");

    const gradlew = android && path.join(inWorkspace(android.gradleRoot), "gradlew");
    let missingReason = "";
    if (params.projectPath !== undefined && !layout.roots.includes(params.projectPath)) {
      missingReason = `No app found in folder '${params.projectPath}'. Re-analyze the repository.`;
    } else if (isIos ? !ios : !android) {
      missingReason = isIos
        ? `No iOS app (.xcodeproj) found anywhere in the repository.`
        : `No android app (build.gradle with the application plugin) found anywhere in the repository.`;
    } else if (isFlutter && !fs.existsSync(path.join(projectDir, params.platform))) {
      missingReason = `Flutter needs the ${params.platform} project at '${path.posix.join(layout.root, params.platform)}', and it could not be moved there automatically.`;
    } else if (isIos ? !toolchain.readyForIosBuild : !toolchain.readyForAndroidBuild) {
      missingReason = `Host ${isIos ? "iOS " : ""}toolchain not ready: ${toolchain.details.join("; ")}`;
    } else if (isFlutter && !flutterBin) {
      missingReason = `Flutter executable not found on host path.`;
    } else if (!isIos && !isFlutter && !fs.existsSync(gradlew!)) {
      missingReason = `The Gradle wrapper (gradlew) is missing from '${android!.gradleRoot || "the repository root"}'. Commit it to the repository.`;
    }

    if (missingReason) {
      appendServerLog(
        buildId,
        `❌ [BUILD BLOCKED]: Native compilation requirements not met.`,
        "error"
      );
      appendServerLog(buildId, `   Reason: ${missingReason}`, "error");

      updateServerBuild(buildId, {
        status: "blocked",
        errorSummary: `Build blocked: ${missingReason}`,
        isDemoArtifact: true,
      });
      return;
    }

    // ── Step 4: Resolve Dependencies (Real Execution, Finding #10) ─────────
    appendServerLog(buildId, `[4/6] 📦 Resolving Project Dependencies...`, "step");

    if (isFlutter) {
      await runStep(buildId, flutterBin!, ["pub", "get"], {
        cwd: projectDir,
        env: sanitizedEnv,
        failure: "flutter pub get failed",
      });
    } else if (layout.framework === "react-native") {
      await installJsDependencies(buildId, workspaceDir, projectDir, sanitizedEnv);
    } else {
      appendServerLog(buildId, `   No package manager step needed for a native project.`, "info");
    }

    // ── Step 5: Compile Binary / Package ───────────────────────────
    const compileStart = Date.now();
    const versionName = params.version.replace(/^v/, "");
    let outputs: string[];

    if (isIos) {
      appendServerLog(buildId, `[5/6] ⚙️ Compiling iOS Application...`, "step");
      const iosDir = inWorkspace(ios!.dir);

      const podfilePath = path.join(iosDir, "Podfile");
      let podfileTemporarilyRenamed = false;
      // Flutter projects moved to Swift packages often keep an unused Podfile, which breaks the Xcode build.
      const pbxproj = fs.readFileSync(path.join(inWorkspace(ios!.xcodeproj), "project.pbxproj"), "utf8");
      const podfileUnused =
        isFlutter && pbxproj.includes("FlutterGeneratedPluginSwiftPackage") && !/Pods[-_]/.test(pbxproj);
      if ((podfileUnused || !toolchain.tools.cocoapods.installed) && fs.existsSync(podfilePath)) {
        appendServerLog(
          buildId,
          podfileUnused
            ? `   [SWIFTPM]: The project uses Swift packages, so its leftover Podfile is ignored for this build.`
            : `   [SWIFTPM]: CocoaPods not detected. Activating native Swift Package Manager (SwiftPM) mode...`,
          "info"
        );
        try {
          fs.renameSync(podfilePath, `${podfilePath}.appflow.bak`);
          podfileTemporarilyRenamed = true;
        } catch {
          // Continue
        }
      }

      try {
        if (isFlutter) {
          await runStep(
            buildId,
            flutterBin!,
            ["build", "ios", "--release", "--no-codesign", `--build-name=${versionName}`, `--build-number=${params.buildNumber}`],
            { cwd: projectDir, env: sanitizedEnv, failure: "iOS compilation failed" }
          );
          outputs = findBuildOutputs(path.join(projectDir, "build"), ".app", compileStart);
        } else {
          if (ios!.podfile && toolchain.tools.cocoapods.installed) {
            await runStep(buildId, toolchain.tools.cocoapods.path!, ["install"], {
              cwd: iosDir,
              env: { LANG: "en_US.UTF-8", ...sanitizedEnv },
              failure: "pod install failed",
            });
          }
          // CocoaPods creates the workspace, so look again after installing.
          const name = path.basename(ios!.xcodeproj, ".xcodeproj");
          const workspace = [`${name}.xcworkspace`, ios!.workspace && path.basename(ios!.workspace)].find(
            (w) => w && fs.existsSync(path.join(iosDir, w))
          );
          const container = workspace ? ["-workspace", workspace] : ["-project", `${name}.xcodeproj`];
          const derivedData = path.join(buildDir, "DerivedData");
          try {
            await runStep(
              buildId,
              "xcodebuild",
              [
                ...container,
                "-scheme", pickScheme(container, iosDir, name),
                "-configuration", "Release",
                "-destination", "generic/platform=iOS",
                "-derivedDataPath", derivedData,
                "CODE_SIGNING_ALLOWED=NO",
                "build",
              ],
              { cwd: iosDir, env: sanitizedEnv, failure: "iOS compilation failed" }
            );
            // Keep the app and drop the gigabytes of intermediates around it.
            const products = path.join(workspaceDir, ".appflow-products");
            fs.renameSync(path.join(derivedData, "Build/Products"), products);
            outputs = findBuildOutputs(products, ".app", compileStart);
          } finally {
            fs.rmSync(derivedData, { recursive: true, force: true });
          }
        }
      } finally {
        if (podfileTemporarilyRenamed && fs.existsSync(`${podfilePath}.appflow.bak`)) {
          try {
            fs.renameSync(`${podfilePath}.appflow.bak`, podfilePath);
          } catch {}
        }
      }
    } else {
      appendServerLog(
        buildId,
        `[5/6] ⚙️ Compiling ${buildMode === "release-aab" ? "Android App Bundle (AAB)" : "Android APK"}...`,
        "step"
      );

      const signing = injectWorkspaceSigningConfig(inWorkspace(android!.gradleRoot));
      signingCleanup = signing.cleanup;

      if (signing.injected) {
        appendServerLog(
          buildId,
          `   [SIGNING]: Injected ephemeral release signing key.properties into workspace.`,
          "info"
        );
      } else if (buildMode === "release-aab") {
        // Hard block release-aab builds without a keystore (Finding #8)
        appendServerLog(
          buildId,
          `❌ [SIGNING BLOCKED]: A release AAB cannot be built with debug signing. Configure ANDROID_KEYSTORE_PATH, ANDROID_KEYSTORE_PASSWORD, and ANDROID_KEY_ALIAS in .env.local to proceed.`,
          "error"
        );
        updateServerBuild(buildId, {
          status: "blocked",
          errorSummary: "Release AAB build blocked: No release keystore configured on host.",
        });
        return;
      } else {
        appendServerLog(
          buildId,
          `   [SIGNING]: Host keystore not configured; continuing with debug build config.`,
          "warn"
        );
      }

      const isBundle = buildMode === "release-aab";
      if (isFlutter) {
        await runStep(
          buildId,
          flutterBin!,
          ["build", isBundle ? "appbundle" : "apk", "--release", `--build-name=${versionName}`, `--build-number=${params.buildNumber}`],
          { cwd: projectDir, env: sanitizedEnv, failure: "Compilation failed" }
        );
      } else {
        // Sets the version on any project, however its build.gradle is written (needs Android plugin 7+).
        const versionScript = path.join(buildDir, "version.init.gradle");
        fs.writeFileSync(
          versionScript,
          `allprojects {
  pluginManager.withPlugin("com.android.application") {
    def components = extensions.getByName("androidComponents")
    components.onVariants(components.selector().all()) { variant ->
      variant.outputs.each {
        it.versionCode.set(${params.buildNumber})
        it.versionName.set(${JSON.stringify(versionName)})
      }
    }
  }
}
`
        );
        await runStep(
          buildId,
          "bash",
          [
            "./gradlew",
            isBundle ? "bundleRelease" : "assembleRelease",
            "--init-script",
            versionScript,
          ],
          {
            cwd: inWorkspace(android!.gradleRoot),
            env: { ANDROID_HOME: toolchain.tools.androidSdk.path, ...sanitizedEnv },
            failure: "Compilation failed",
          }
        );
      }
      outputs = findBuildOutputs(isFlutter ? projectDir : inWorkspace(android!.moduleDir), isBundle ? ".aab" : ".apk", compileStart);
    }

    // ── Step 6: Artifact Validation & Packaging (Findings #4, #2, #17) ─────
    appendServerLog(buildId, `[6/6] 📦 Finalizing & Validating Build Artifacts...`, "step");
    if (isCancelled(buildId)) throw new BuildCancelledError();
    const nativeArtifactPath = outputs[0];
    if (!nativeArtifactPath) {
      throw new Error(`The compiler finished but produced no ${isIos ? ".app" : buildMode === "release-aab" ? ".aab" : ".apk"} file.`);
    }
    if (outputs.length > 1) {
      appendServerLog(
        buildId,
        `   ⚠️ Several outputs were built (${outputs.map((o) => path.basename(o)).join(", ")}). Using ${path.basename(nativeArtifactPath)}.`,
        "warn"
      );
    }

    const artifactDir = path.join(buildDir, "artifact");
    if (!fs.existsSync(artifactDir)) {
      fs.mkdirSync(artifactDir, { recursive: true });
    }

    const sanitizedAppName = params.appName.toLowerCase().replace(/[^a-z0-9]/g, "-");
    const ext = isIos ? "ipa" : buildMode === "release-aab" ? "aab" : "apk";
    const fileName = `${sanitizedAppName}-v${params.version}-${params.buildNumber}.${ext}`;
    const destPath = path.join(artifactDir, fileName);

    if (isIos) {
      const { bundleId } = await packageIosApp({
        appPath: nativeArtifactPath,
        destPath,
        buildDir,
        version: versionName,
        buildNumber: params.buildNumber,
        sign: buildMode === "release-ipa",
        log: (message) => appendServerLog(buildId, message, "info"),
      });
      updateServerBuild(buildId, { bundleId });
    } else {
      fs.copyFileSync(nativeArtifactPath, destPath);
      if (ext === "aab") {
        const result = await ensureBundleSigned(destPath, detectJavaHome().path);
        appendServerLog(
          buildId,
          result === "resigned"
            ? `   [SIGNING]: The project did not use your upload key, so AppFlow signed the bundle with it.`
            : `   [SIGNING]: Bundle is signed with your upload key.`,
          "info"
        );
      }
    }

    // Validate binary container format and essential bundle files
    const validation = validateBuildArtifact(destPath);
    if (!validation.valid) {
      throw new Error(`Artifact validation failed: ${validation.error}`);
    }

    const stat = fs.statSync(destPath);

    appendServerLog(
      buildId,
      `   ✓ Validated authentic ${validation.format.toUpperCase()} binary (${(stat.size / (1024 * 1024)).toFixed(2)} MB): ${fileName}`,
      "info"
    );
    appendServerLog(buildId, `   ✓ Artifact saved at: ${destPath}`, "info");

    const elapsedSeconds = ((Date.now() - startTime) / 1000).toFixed(1);
    const destinationTarget = params.platform === "ios" ? "TestFlight / App Store" : "Google Play";
    appendServerLog(buildId, `═══════════════════════════════════════════════════════════`, "step");
    appendServerLog(buildId, `✅ BUILD SUCCESSFUL in ${elapsedSeconds}s`, "step");
    appendServerLog(
      buildId,
      ext === "apk" || buildMode === "debug-ios"
        ? `   Test build ready. It cannot be uploaded to a store.`
        : `   Signed and ready for ${destinationTarget}.`,
      "info"
    );
    appendServerLog(buildId, `═══════════════════════════════════════════════════════════`, "step");

    updateServerBuild(buildId, {
      status: "success",
      artifactPath: destPath,
      artifactName: fileName,
      artifactSize: stat.size,
      isDemoArtifact: false,
      commitSha,
      commitMessage,
      commitAuthor,
    });
  } catch (err: unknown) {
    if (err instanceof BuildCancelledError) return;
    const errMsg = err instanceof Error ? err.message : String(err);
    appendServerLog(buildId, `❌ BUILD FAILED: ${errMsg}`, "error");
    updateServerBuild(buildId, {
      status: "failed",
      errorSummary: errMsg,
    });
  } finally {
    activeProcesses.delete(buildId);
    try {
      signingCleanup();
    } catch {}
    // Prune heavy compilation workspace to eliminate the ~850MB footprint per build (Finding #17)
    cleanBuildWorkspace(buildId);
    pruneOldBuildArtifacts(14);
  }
}

/**
 * Initiates an Android build in the background with FIFO queue serialization.
 */
export async function runBuildPipeline(params: StartBuildParams): Promise<ServerBuildRecord> {
  // Strict parameter validations (Findings #19, #20)
  if (!isValidRepositoryId(params.repositoryId)) {
    throw new Error(
      `Invalid repositoryId: '${params.repositoryId}'. Expected format 'owner/repo' without special characters.`
    );
  }
  if (!isValidVersion(params.version)) {
    throw new Error(
      `Invalid version: '${params.version}'. Expected valid semver (e.g. 1.0.0) without path separators.`
    );
  }
  if (!isValidBuildNumber(params.buildNumber)) {
    throw new Error(
      `Invalid buildNumber: '${params.buildNumber}'. Expected a positive integer.`
    );
  }

  const buildId = `build_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const branch = params.branch || "main";
  const buildMode = params.buildMode || "release-aab";

  const initialRecord: ServerBuildRecord = {
    id: buildId,
    appId: params.appId,
    appName: params.appName,
    repositoryId: params.repositoryId,
    branch,
    platform: params.platform || "android",
    buildMode,
    status: "queued",
    version: params.version,
    buildNumber: params.buildNumber,
    startedAt: new Date().toISOString(),
    pid: process.pid,
  };

  saveServerBuild(initialRecord);

  // Enqueue job for FIFO execution
  buildQueue.push({ buildId, params });
  setTimeout(processQueue, 0);

  return initialRecord;
}

/**
 * Cancels a running build process using process-group signaling (Finding #15).
 */
export function cancelServerBuild(buildId: string): boolean {
  const proc = activeProcesses.get(buildId);
  if (proc && proc.pid) {
    try {
      // Kill the entire process group spawned with detached: true
      process.kill(-proc.pid, "SIGTERM");
    } catch {
      try {
        proc.kill("SIGTERM");
      } catch {}
    }
    activeProcesses.delete(buildId);
  }

  // Remove from queue if still pending
  const queueIdx = buildQueue.findIndex((t) => t.buildId === buildId);
  if (queueIdx >= 0) {
    buildQueue.splice(queueIdx, 1);
  }

  updateServerBuild(buildId, { status: "cancelled" });
  appendServerLog(buildId, "⚠️ Build was cancelled by user request.", "warn");
  return true;
}

export const cancelRunningBuild = cancelServerBuild;
export const runAndroidBuildPipeline = runBuildPipeline;
