import { inspectRepository } from "./detect";
import { isInside } from "../project/layout";
import type { DeepProjectAnalysis, MissingFileDiagnostic } from "@/lib/types";

export function extractAndroidPermissions(manifestText: string | null): string[] {
  if (!manifestText) return [];
  const permissions: string[] = [];
  const matches = manifestText.matchAll(/<uses-permission[^>]*android:name=["']([^"']+)["']/g);
  for (const m of matches) {
    if (m[1]) {
      const clean = m[1].replace("android.permission.", "");
      if (!permissions.includes(clean)) permissions.push(clean);
    }
  }
  return permissions;
}

export function extractIOSPermissions(infoPlistText: string | null): string[] {
  if (!infoPlistText) return [];
  const permissions: string[] = [];
  const matches = infoPlistText.matchAll(/<key>(NS[A-Za-z]+UsageDescription)<\/key>/g);
  for (const m of matches) {
    if (m[1]) {
      const clean = m[1].replace("UsageDescription", "").replace(/^NS/, "");
      if (!permissions.includes(clean)) permissions.push(clean);
    }
  }
  return permissions;
}

export async function deepAnalyzeRepository(
  owner: string,
  repo: string,
  ref?: string,
  projectPath?: string
): Promise<DeepProjectAnalysis> {
  const { files, layout, read, analysis: baseAnalysis } = await inspectRepository(owner, repo, ref, projectPath);
  const { android, ios, framework } = layout;

  const [manifestText, infoPlistText, gradleText] = await Promise.all([
    read(android?.manifest),
    read(ios?.infoPlist),
    read(android?.buildFile),
  ]);

  const hasPrivacyPolicy = files.some((f) => /(^|\/)privacy([-_ ]?policy)?\.(md|txt|html)$/i.test(f));
  const hasFastlane = files.some((f) => /(^|\/)fastlane\/Fastfile$/i.test(f));
  const hasAppIconAndroid = files.some(
    (f) => android && isInside(f, android.moduleDir) && /\/mipmap-[^/]+\/ic_launcher[^/]*$/.test(f)
  );
  const hasAppIconIos = files.some((f) => ios && isInside(f, ios.dir) && f.includes("AppIcon.appiconset/"));

  // Provenance of identifiers (Rule #49: Never fabricate identifiers)
  let androidPackageSource: string | undefined;
  if (gradleText && /applicationId\s*[=\s]\s*["']/.test(gradleText)) {
    androidPackageSource = `${android!.buildFile} (applicationId)`;
  } else if (gradleText && /namespace\s*[=\s]\s*["']/.test(gradleText)) {
    androidPackageSource = `${android!.buildFile} (namespace)`;
  } else if (baseAnalysis.androidPackage) {
    androidPackageSource = `${android!.manifest} (package)`;
  }
  const iosBundleIdSource = baseAnalysis.iosBundleId
    ? `${ios!.xcodeproj} (PRODUCT_BUNDLE_IDENTIFIER)`
    : undefined;

  // Diagnostic checklist conforming to Rule #2 (Never block dev/test on missing production-only items)
  const missingFiles: MissingFileDiagnostic[] = [
    ...(framework === "flutter"
      ? [
          {
            id: "pubspec",
            path: "pubspec.yaml",
            category: "flutter" as const,
            label: "Flutter Configuration",
            found: true,
            severity: "required" as const,
            impact: "Defines Flutter dependencies, app version, and build number.",
            canBuildAnyway: false,
          },
        ]
      : []),
    {
      id: "android-dir",
      path: android?.gradleRoot || "android/",
      category: "android",
      label: "Android Project Directory",
      found: baseAnalysis.hasAndroid,
      severity: "required",
      impact: "Required for Android Gradle compilation.",
      canBuildAnyway: false,
    },
    {
      id: "android-gradle",
      path: android?.buildFile ?? "build.gradle",
      category: "android",
      label: "Android Build Script",
      found: baseAnalysis.androidChecks.some((c) => c.id === "android-gradle" && c.found),
      severity: "required",
      impact: "Specifies target SDK, compile options, and package applicationId.",
      canBuildAnyway: false,
    },
    {
      id: "android-manifest",
      path: android?.manifest ?? "src/main/AndroidManifest.xml",
      category: "android",
      label: "Android Manifest",
      found: Boolean(android?.manifest),
      severity: "required",
      impact: "Defines application activities, permissions, and app name.",
      canBuildAnyway: false,
    },
    {
      id: "android-icon",
      path: "src/main/res/mipmap-*/ic_launcher",
      category: "android",
      label: "Android Launcher Icon",
      found: hasAppIconAndroid,
      severity: "recommended",
      impact: "Default system icon will be used if custom icon is missing.",
      canBuildAnyway: true,
    },
    {
      id: "ios-dir",
      path: ios?.dir || "ios/",
      category: "ios",
      label: "iOS Project Directory",
      found: baseAnalysis.hasIOS,
      severity: "required",
      impact: "Required for iOS Xcode / SwiftPM compilation.",
      canBuildAnyway: false,
    },
    {
      id: "ios-xcodeproj",
      path: ios?.xcodeproj ?? "*.xcodeproj",
      category: "ios",
      label: "Xcode Project File",
      found: baseAnalysis.iosChecks.some((c) => c.id === "ios-xcodeproj" && c.found),
      severity: "required",
      impact: "Xcode project containing build targets and bundle configuration.",
      canBuildAnyway: false,
    },
    {
      id: "ios-info-plist",
      path: ios?.infoPlist ?? "Info.plist",
      category: "ios",
      label: "iOS Info.plist",
      found: Boolean(ios?.infoPlist || ios?.generatesInfoPlist),
      severity: "required",
      impact: "Configures bundle display name, permissions descriptions, and capabilities.",
      canBuildAnyway: false,
    },
    {
      id: "ios-icon",
      path: "Assets.xcassets/AppIcon.appiconset",
      category: "ios",
      label: "iOS App Icon Asset Catalog",
      found: hasAppIconIos,
      severity: "recommended",
      impact: "Apple App Store Connect requires 1024x1024 app store icon before public release.",
      canBuildAnyway: true,
    },
    {
      id: "privacy-policy",
      path: "PRIVACY.md",
      category: "compliance",
      label: "Privacy Policy Document",
      found: hasPrivacyPolicy,
      severity: "production-only",
      impact: "Missing. Production release on Google Play and Apple App Store requires a public privacy policy URL. You may continue with build and testing.",
      canBuildAnyway: true,
    },
    {
      id: "fastlane",
      path: "fastlane/Fastfile",
      category: "store-metadata",
      label: "Fastlane Automation Config",
      found: hasFastlane,
      severity: "recommended",
      impact: "AppFlow provides built-in native publishing; fastlane is optional.",
      canBuildAnyway: true,
    },
  ];

  // Calculate separate Build Readiness vs Store Readiness scores
  // A platform the project does not target is not a missing file.
  const targeted = missingFiles.filter(
    (m) =>
      (m.category !== "android" || android || !ios) && (m.category !== "ios" || ios || !android)
  );
  const buildChecks = targeted.filter((m) => m.severity === "required");
  const buildReadinessPct =
    buildChecks.length === 0
      ? 100
      : Math.round(
          (buildChecks.filter((c) => c.found).length / buildChecks.length) * 100
        );

  const storeChecks = targeted;
  const storeReadinessPct =
    storeChecks.length === 0
      ? 100
      : Math.round(
          (storeChecks.filter((c) => c.found).length / storeChecks.length) * 100
        );

  return {
    ...baseAnalysis,
    missingFiles,
    detectedPermissions: {
      android: extractAndroidPermissions(manifestText),
      ios: extractIOSPermissions(infoPlistText),
    },
    packageProvenance: {
      androidPackageSource,
      iosBundleIdSource,
    },
    buildReadinessPct,
    storeReadinessPct,
  };
}
