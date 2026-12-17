import type { ProjectFramework } from "../types";

export interface AndroidLayout {
  /** Directory Gradle runs in (holds settings.gradle / gradlew). "" is the repo root. */
  gradleRoot: string;
  /** Directory of the application module, e.g. "android/app". */
  moduleDir: string;
  buildFile: string;
  manifest?: string;
}

export interface IosLayout {
  /** Directory holding the .xcodeproj. "" is the repo root. */
  dir: string;
  xcodeproj: string;
  workspace?: string;
  podfile?: string;
  infoPlist?: string;
  /** Xcode generates Info.plist at build time, so a missing file is fine. */
  generatesInfoPlist: boolean;
}

export interface ProjectLayout {
  framework: ProjectFramework;
  root: string;
  /** Every app found. More than one means the user should choose. */
  roots: string[];
  android?: AndroidLayout;
  ios?: IosLayout;
}

export type ReadText = (path: string) => Promise<string | null>;

const IGNORED = new Set([
  "node_modules", "pods", "build", ".dart_tool", ".git", "vendor", "deriveddata", ".gradle", ".symlinks",
]);
const SECONDARY = /(^|\/)(examples?|samples?|tests?|templates?|fixtures|demos?)(\/|$)/i;

const dirname = (p: string) => (p.includes("/") ? p.slice(0, p.lastIndexOf("/")) : "");
const basename = (p: string) => p.slice(p.lastIndexOf("/") + 1);
export const joinPath = (...parts: string[]) => parts.filter(Boolean).join("/");
export const isInside = (path: string, dir: string) => dir === "" || path === dir || path.startsWith(`${dir}/`);

/** Real apps before examples/tests, then closest to the repo root, then alphabetical. */
function byRelevance(a: string, b: string): number {
  const depth = (p: string) => (p ? p.split("/").length : 0);
  return (
    Number(SECONDARY.test(a)) - Number(SECONDARY.test(b)) || depth(a) - depth(b) || a.localeCompare(b)
  );
}

function appsOnly(dirs: string[]): string[] {
  const sorted = [...new Set(dirs)].sort(byRelevance);
  const primary = sorted.filter((d) => !SECONDARY.test(d));
  return primary.length > 0 ? primary : sorted;
}

async function filterByText(paths: string[], read: ReadText, test: (text: string) => boolean) {
  const texts = await Promise.all(paths.map(read));
  return paths.filter((_, i) => test(texts[i] ?? ""));
}

function isAndroidApp(gradle: string): boolean {
  return gradle
    .split("\n")
    .filter((line) => !/apply\s*\(?\s*false/.test(line))
    .some((line) => /com\.android\.application|android[.-]?application\b|^\s*applicationId\b/i.test(line));
}

function isJsMobileApp(text: string): boolean {
  try {
    const pkg = JSON.parse(text);
    const deps = { ...pkg.dependencies, ...pkg.devDependencies };
    return Boolean(deps["react-native"] || deps["@capacitor/core"]);
  } catch {
    return false;
  }
}

function toAndroid(buildFile: string, files: Set<string>): AndroidLayout {
  const moduleDir = dirname(buildFile);
  let gradleRoot = moduleDir;
  while (
    gradleRoot &&
    !files.has(joinPath(gradleRoot, "settings.gradle")) &&
    !files.has(joinPath(gradleRoot, "settings.gradle.kts"))
  ) {
    gradleRoot = dirname(gradleRoot);
  }
  const atRoot = files.has("settings.gradle") || files.has("settings.gradle.kts");
  if (!gradleRoot && !atRoot) gradleRoot = dirname(moduleDir);
  const manifest = joinPath(moduleDir, "src/main/AndroidManifest.xml");
  return { gradleRoot, moduleDir, buildFile, manifest: files.has(manifest) ? manifest : undefined };
}

function toIos(xcodeproj: string, pbxproj: string, paths: string[], files: Set<string>): IosLayout {
  const dir = dirname(xcodeproj);
  const workspaces = paths
    .filter((p) => p.endsWith(".xcworkspace/contents.xcworkspacedata") && !p.includes(".xcodeproj/"))
    .map(dirname)
    .filter((w) => dirname(w) === dir);
  const name = basename(xcodeproj).replace(".xcodeproj", "");
  const podfile = joinPath(dir, "Podfile");
  const plists = [...pbxproj.matchAll(/INFOPLIST_FILE\s*=\s*"?([^";]+)"?;/g)]
    .map((m) => joinPath(dir, m[1].trim().replace(/^\$[({](SRCROOT|PROJECT_DIR)[)}]\//, "")))
    .filter((p) => files.has(p));
  return {
    dir,
    xcodeproj,
    workspace: workspaces.find((w) => basename(w) === `${name}.xcworkspace`) ?? workspaces[0],
    podfile: files.has(podfile) ? podfile : undefined,
    infoPlist: plists.find((p) => !/tests?|extension|widget/i.test(p.slice(dir.length))) ?? plists[0],
    generatesInfoPlist: /GENERATE_INFOPLIST_FILE\s*=\s*YES/.test(pbxproj),
  };
}

/**
 * Finds the mobile app in a repository from its file list, wherever its folders are.
 * Used for both the GitHub preview and the cloned workspace, so they always agree.
 */
export async function detectProjectLayout(
  allPaths: string[],
  read: ReadText,
  projectPath?: string
): Promise<ProjectLayout> {
  const paths = allPaths.filter((p) => !p.toLowerCase().split("/").slice(0, -1).some((s) => IGNORED.has(s)));
  const files = new Set(paths);
  const named = (...names: string[]) => paths.filter((p) => names.includes(basename(p)));

  const [flutterFiles, jsFiles, gradleFiles] = await Promise.all([
    filterByText(named("pubspec.yaml"), read, (t) => /sdk:\s*flutter/.test(t)),
    filterByText(named("package.json"), read, isJsMobileApp),
    filterByText(named("build.gradle", "build.gradle.kts"), read, isAndroidApp),
  ]);

  const pbxprojs = paths.filter(
    (p) => p.endsWith(".xcodeproj/project.pbxproj") && !/(^|\/)macos\//i.test(p)
  );
  const pbxTexts = new Map(
    await Promise.all(pbxprojs.map(async (p) => [dirname(p), (await read(p)) ?? ""] as const))
  );
  const xcodeprojs = [...pbxTexts.keys()]
    .filter((p) => /iphoneos|IPHONEOS_DEPLOYMENT_TARGET/.test(pbxTexts.get(p)!))
    .sort(byRelevance);

  const androidAll = gradleFiles
    .map((f) => toAndroid(f, files))
    .sort((a, b) => byRelevance(a.moduleDir, b.moduleDir));

  // Flutter packages without an app entry point are libraries, not apps.
  const flutterRoots = appsOnly(
    flutterFiles.map(dirname).filter(
      (d) =>
        files.has(joinPath(d, "lib/main.dart")) ||
        androidAll.some((a) => isInside(a.gradleRoot, joinPath(d, "android"))) ||
        xcodeprojs.some((x) => isInside(x, joinPath(d, "ios")))
    )
  );
  const jsRoots = appsOnly(jsFiles.map(dirname));

  let framework: ProjectFramework;
  let roots: string[];
  if (flutterRoots.length > 0) {
    framework = "flutter";
    roots = flutterRoots;
  } else if (jsRoots.length > 0) {
    framework = "react-native";
    roots = jsRoots;
  } else {
    framework =
      androidAll.length && xcodeprojs.length ? "native"
      : androidAll.length ? "native-android"
      : xcodeprojs.length ? "native-ios"
      : "unknown";
    roots = [""];
  }

  const root = projectPath !== undefined && roots.includes(projectPath) ? projectPath : roots[0];
  const otherRoots = roots.filter((r) => r !== root && r !== "");
  // Prefer platform folders inside the chosen app; otherwise use one no other app owns.
  const pick = <T>(items: T[], dirOf: (item: T) => string): T | undefined =>
    items.find((i) => isInside(dirOf(i), root)) ??
    items.find((i) => !otherRoots.some((r) => isInside(dirOf(i), r)));

  const android = pick(androidAll, (a) => a.moduleDir);
  const xcodeproj = pick(xcodeprojs, dirname);

  return {
    framework,
    root,
    roots,
    android,
    ios: xcodeproj ? toIos(xcodeproj, pbxTexts.get(xcodeproj)!, paths, files) : undefined,
  };
}
