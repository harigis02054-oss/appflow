import { describe, it, expect } from "vitest";
import { detectProjectLayout } from "../layout";

const GRADLE = `plugins { id("com.android.application") }\nandroid { defaultConfig { applicationId = "com.acme.app" } }`;
const ROOT_GRADLE = `plugins { id("com.android.application") version "8.7.0" apply false }`;
const PBX = `IPHONEOS_DEPLOYMENT_TARGET = 15.0;\nINFOPLIST_FILE = NAME/Info.plist;\nPRODUCT_BUNDLE_IDENTIFIER = com.acme.app;`;
const PUBSPEC = `dependencies:\n  flutter:\n    sdk: flutter\n`;

const pbx = (name: string) => PBX.replace("NAME", name);
const detect = (files: Record<string, string>, projectPath?: string) =>
  detectProjectLayout(Object.keys(files), async (p) => files[p] ?? null, projectPath);

const flutterApp = (root: string, android = `${root}android`, ios = `${root}ios`) => ({
  [`${root}pubspec.yaml`]: PUBSPEC,
  [`${root}lib/main.dart`]: "",
  [`${android}/settings.gradle.kts`]: "",
  [`${android}/build.gradle.kts`]: ROOT_GRADLE,
  [`${android}/app/build.gradle.kts`]: GRADLE,
  [`${android}/app/src/main/AndroidManifest.xml`]: "",
  [`${ios}/Podfile`]: "",
  [`${ios}/Runner.xcodeproj/project.pbxproj`]: pbx("Runner"),
  [`${ios}/Runner.xcworkspace/contents.xcworkspacedata`]: "",
  [`${ios}/Runner/Info.plist`]: "",
});

describe("detectProjectLayout", () => {
  it("finds a standard Flutter app and ignores its macOS project", async () => {
    const layout = await detect({ ...flutterApp(""), "macos/Runner.xcodeproj/project.pbxproj": pbx("Runner") });
    expect(layout).toMatchObject({
      framework: "flutter",
      root: "",
      android: { gradleRoot: "android", moduleDir: "android/app", manifest: "android/app/src/main/AndroidManifest.xml" },
      ios: { dir: "ios", workspace: "ios/Runner.xcworkspace", podfile: "ios/Podfile", infoPlist: "ios/Runner/Info.plist" },
    });
  });

  it("finds a Flutter app in a subfolder, skipping packages and examples", async () => {
    const layout = await detect({
      ...flutterApp("apps/mobile/"),
      "packages/core/pubspec.yaml": PUBSPEC,
      ...flutterApp("packages/core/example/"),
    });
    expect(layout.roots).toEqual(["apps/mobile"]);
    expect(layout.android?.moduleDir).toBe("apps/mobile/android/app");
  });

  it("finds platform folders kept away from the Flutter code", async () => {
    const layout = await detect(flutterApp("app/", "platforms/android-project", "platforms/ios-project"));
    expect(layout.root).toBe("app");
    expect(layout.android?.gradleRoot).toBe("platforms/android-project");
    expect(layout.ios?.dir).toBe("platforms/ios-project");
  });

  it("lists every app in a repository and builds the chosen one", async () => {
    const files = { ...flutterApp("customer/"), ...flutterApp("driver/") };
    expect((await detect(files)).roots).toEqual(["customer", "driver"]);
    const chosen = await detect(files, "driver");
    expect(chosen.android?.moduleDir).toBe("driver/android/app");
    expect(chosen.ios?.dir).toBe("driver/ios");
  });

  it("does not borrow another app's platform folder", async () => {
    const files = { ...flutterApp("customer/"), "web/pubspec.yaml": PUBSPEC, "web/lib/main.dart": "" };
    const chosen = await detect(files, "web");
    expect(chosen.android).toBeUndefined();
    expect(chosen.ios).toBeUndefined();
  });

  it("finds a native Android app at the repository root", async () => {
    const layout = await detect({
      "settings.gradle": "",
      "build.gradle": ROOT_GRADLE,
      "app/build.gradle": "apply plugin: 'com.android.application'",
      "app/src/main/AndroidManifest.xml": "",
      "core/build.gradle": "apply plugin: 'com.android.library'",
    });
    expect(layout).toMatchObject({ framework: "native-android", android: { gradleRoot: "", moduleDir: "app" } });
  });

  it("recognizes version catalog plugin aliases", async () => {
    const layout = await detect({
      "settings.gradle.kts": "",
      "build.gradle.kts": "plugins { alias(libs.plugins.android.application) apply false }",
      "composeApp/build.gradle.kts": "plugins { alias(libs.plugins.androidApplication) }",
    });
    expect(layout.android?.moduleDir).toBe("composeApp");
  });

  it("finds a native iOS app at the repository root, ignoring Pods", async () => {
    const layout = await detect({
      "Shop.xcodeproj/project.pbxproj": `${PBX.replace("NAME/Info.plist", '"$(SRCROOT)/Shop/Info.plist"')}`,
      "Shop.xcodeproj/project.xcworkspace/contents.xcworkspacedata": "",
      "Shop/Info.plist": "",
      "Pods/Pods.xcodeproj/project.pbxproj": PBX,
    });
    expect(layout).toMatchObject({ framework: "native-ios", ios: { dir: "", xcodeproj: "Shop.xcodeproj", infoPlist: "Shop/Info.plist" } });
    expect(layout.ios?.workspace).toBeUndefined();
  });

  it("finds separate native Android and iOS folders with any names", async () => {
    const layout = await detect({
      "Shop-Android/settings.gradle": "",
      "Shop-Android/app/build.gradle": GRADLE,
      "Shop-iOS/Shop.xcodeproj/project.pbxproj": pbx("Shop"),
    });
    expect(layout).toMatchObject({ framework: "native", android: { gradleRoot: "Shop-Android" }, ios: { dir: "Shop-iOS" } });
  });

  it.each([["react-native", "ios"], ["@capacitor/core", "ios/App"]])("finds a %s app", async (dependency, iosDir) => {
    const layout = await detect({
      "package.json": JSON.stringify({ dependencies: { [dependency]: "1.0.0" } }),
      "android/settings.gradle": "",
      "android/app/build.gradle": GRADLE,
      [`${iosDir}/App.xcodeproj/project.pbxproj`]: pbx("App"),
      "node_modules/lib/android/app/build.gradle": GRADLE,
    });
    expect(layout).toMatchObject({ framework: "react-native", root: "", ios: { dir: iosDir }, android: { gradleRoot: "android" } });
  });

  it("reports a web project as not mobile", async () => {
    const layout = await detect({ "package.json": JSON.stringify({ dependencies: { next: "16.0.0" } }) });
    expect(layout).toEqual({ framework: "unknown", root: "", roots: [""], android: undefined, ios: undefined });
  });
});
