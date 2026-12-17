import { getDefaultBranch, getFileText, listRepositoryFiles } from "./client";
import { getKeystoreConfig } from "../build/signing";
import { detectProjectLayout, isInside, joinPath, type ProjectLayout } from "../project/layout";
import type {
  RepositoryAnalysis,
  RequiredFileCheck,
} from "@/lib/types";

export function scorePct(checks: RequiredFileCheck[]): number {
  if (checks.length === 0) return 0;
  // Required files count fully; recommended files count for half credit,
  // matching the "don't hard-block on missing optional config" requirement.
  let earned = 0;
  let possible = 0;
  for (const c of checks) {
    const weight = c.severity === "required" ? 1 : 0.5;
    possible += weight;
    if (c.found) earned += weight;
  }
  return possible === 0 ? 100 : Math.round((earned / possible) * 100);
}

export function extractPubspecVersion(text: string | null): { version?: string; code?: number } {
  if (!text) return {};
  const match = text.match(/^version:\s*([^\s+]+)(?:\+(\d+))?/m);
  if (!match) return {};
  return {
    version: match[1],
    code: match[2] ? parseInt(match[2], 10) : undefined,
  };
}

export function extractPackageJsonVersion(text: string | null): string | undefined {
  if (!text) return undefined;
  try {
    const parsed = JSON.parse(text);
    return typeof parsed.version === "string" ? parsed.version : undefined;
  } catch {
    return undefined;
  }
}

export function extractAndroidApplicationId(
  gradleText: string | null,
  manifestText: string | null
): string | undefined {
  if (gradleText) {
    const appMatch = gradleText.match(/applicationId\s*[=\s]\s*["']([^"']+)["']/);
    if (appMatch?.[1]) return appMatch[1];

    const nsMatch = gradleText.match(/namespace\s*[=\s]\s*["']([^"']+)["']/);
    if (nsMatch?.[1]) return nsMatch[1];
  }
  if (manifestText) {
    const pkgMatch = manifestText.match(/package\s*=\s*["']([^"']+)["']/);
    if (pkgMatch?.[1]) return pkgMatch[1];
  }
  return undefined;
}

export function extractGradleVersion(text: string | null): { version?: string; code?: number } {
  const version = text?.match(/versionName\s*[=\s]\s*["']([^"'$]+)["']/)?.[1];
  const code = text?.match(/versionCode\s*[=\s]\s*(\d+)/)?.[1];
  return { version, code: code ? parseInt(code, 10) : undefined };
}

/** The app's own ID: ignores test targets, and extensions (whose IDs extend the app's). */
export function extractIOSBundleId(text: string | null): string | undefined {
  if (!text) return undefined;
  return [...text.matchAll(/PRODUCT_BUNDLE_IDENTIFIER\s*=\s*"?([^";\s]+)/g)]
    .map((m) => m[1])
    .filter((id) => !id.includes("$") && !/tests?$/i.test(id))
    .sort((a, b) => a.length - b.length)[0];
}

export interface RepositoryInspection {
  files: string[];
  layout: ProjectLayout;
  read: (path: string | undefined) => Promise<string | null>;
  analysis: RepositoryAnalysis;
}

export async function inspectRepository(
  owner: string,
  repo: string,
  ref?: string,
  projectPath?: string
): Promise<RepositoryInspection> {
  const branch = ref || (await getDefaultBranch(owner, repo));
  const files = await listRepositoryFiles(owner, repo, branch);

  const cache = new Map<string, Promise<string | null>>();
  const read = (path: string | undefined) => {
    if (!path) return Promise.resolve(null);
    if (!cache.has(path)) cache.set(path, getFileText(owner, repo, path, branch));
    return cache.get(path)!;
  };

  const layout = await detectProjectLayout(files, read, projectPath);
  const { android, ios, root, framework } = layout;
  const xcconfigs = ios
    ? files.filter((f) => isInside(f, ios.dir) && f.endsWith(".xcconfig") && !/(^|\/)Pods\//.test(f)).slice(0, 10)
    : [];

  const [pubspecText, gradleText, manifestText, pbxprojText, packageJsonText, ...xcconfigTexts] =
    await Promise.all([
      framework === "flutter" ? read(joinPath(root, "pubspec.yaml")) : null,
      read(android?.buildFile),
      read(android?.manifest),
      ios ? read(`${ios.xcodeproj}/project.pbxproj`) : null,
      framework === "react-native" ? read(joinPath(root, "package.json")) : null,
      ...xcconfigs.map(read),
    ]);

  const pubspec = extractPubspecVersion(pubspecText);
  const gradle = extractGradleVersion(gradleText);

  // Check if AppFlow host has keystore configured
  const hostSigningReady = getKeystoreConfig().configured;

  const keyProperties = joinPath(android?.gradleRoot ?? "android", "key.properties");
  const androidChecks: RequiredFileCheck[] = [
    {
      id: "android-manifest",
      label: "Android manifest",
      path: android?.manifest ?? "src/main/AndroidManifest.xml",
      found: Boolean(android?.manifest),
      severity: "required",
    },
    {
      id: "android-gradle",
      label: "Gradle build file",
      path: android?.buildFile ?? "build.gradle",
      found: Boolean(android),
      severity: "required",
    },
    {
      id: "android-signing",
      label: "Release signing config",
      path: keyProperties,
      found: files.includes(keyProperties) || hostSigningReady,
      severity: "recommended",
    },
  ];

  const iosChecks: RequiredFileCheck[] = [
    {
      id: "ios-xcodeproj",
      label: "Xcode project",
      path: ios?.xcodeproj ?? "*.xcodeproj",
      found: Boolean(ios),
      severity: "required",
    },
    {
      id: "ios-podfile",
      label: "Podfile",
      path: ios?.podfile ?? "Podfile",
      found: Boolean(ios?.podfile),
      severity: "recommended",
    },
    {
      id: "ios-info-plist",
      label: "Info.plist",
      path: ios?.infoPlist ?? "Info.plist",
      found: Boolean(ios?.infoPlist || ios?.generatesInfoPlist),
      severity: "required",
    },
  ];

  return {
    files,
    layout,
    read,
    analysis: {
      framework,
      hasAndroid: Boolean(android),
      hasIOS: Boolean(ios),
      androidPackage: extractAndroidApplicationId(gradleText, manifestText),
      iosBundleId: extractIOSBundleId([pbxprojText, ...xcconfigTexts].filter(Boolean).join("\n")),
      currentVersion: pubspec.version ?? gradle.version ?? extractPackageJsonVersion(packageJsonText),
      versionCode: pubspec.code ?? gradle.code ?? 1,
      androidChecks,
      iosChecks,
      androidReadinessPct: android ? scorePct(androidChecks) : 0,
      iosReadinessPct: ios ? scorePct(iosChecks) : 0,
      projectPath: root,
      projectPaths: layout.roots,
      branch,
      analyzedAt: new Date().toISOString(),
    },
  };
}

export async function analyzeRepository(
  owner: string,
  repo: string,
  ref?: string,
  projectPath?: string
): Promise<RepositoryAnalysis> {
  return (await inspectRepository(owner, repo, ref, projectPath)).analysis;
}
