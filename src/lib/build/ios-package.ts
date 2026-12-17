import fs from "fs";
import os from "os";
import path from "path";
import crypto from "crypto";
import { execFile } from "child_process";
import { promisify } from "util";
import { findKeyFiles } from "../credentials/key-files";

const exec = promisify(execFile);
// A locked keychain can show a prompt nobody sees, so never wait forever.
const run = async (cmd: string, args: string[], cwd?: string) =>
  (await exec(cmd, args, { cwd, timeout: 180_000, maxBuffer: 64 * 1024 * 1024 })).stdout;

const readPlist = async (file: string, key: string, format = "raw") => {
  try {
    return (await run("plutil", ["-extract", key, format, "-o", "-", file])).trim();
  } catch {
    return undefined;
  }
};

export interface ProvisioningProfile {
  file: string;
  plist: string;
  name: string;
  /** e.g. "TEAMID.com.example.app" or "TEAMID.*" */
  appIdentifier: string;
  expires: number;
  isAppStore: boolean;
  certificates: string[];
}

export function profileMatches(appIdentifier: string, bundleId: string): boolean {
  const pattern = appIdentifier.slice(appIdentifier.indexOf(".") + 1);
  return pattern === bundleId || (pattern.endsWith("*") && bundleId.startsWith(pattern.slice(0, -1)));
}

async function readProfile(file: string, tempDir: string): Promise<ProvisioningProfile | null> {
  try {
    const plist = path.join(tempDir, `${crypto.randomUUID()}.plist`);
    await run("security", ["cms", "-D", "-i", file, "-o", plist]);
    const certificates: string[] = [];
    for (let i = 0; ; i++) {
      const der = await readPlist(plist, `DeveloperCertificates.${i}`);
      if (!der) break;
      certificates.push(new crypto.X509Certificate(Buffer.from(der, "base64")).fingerprint.replace(/:/g, ""));
    }
    const restricted =
      (await readPlist(plist, "ProvisionedDevices", "xml1")) ||
      (await readPlist(plist, "ProvisionsAllDevices")) === "true" ||
      (await readPlist(plist, "Entitlements.get-task-allow")) === "true";
    return {
      file,
      plist,
      name: (await readPlist(plist, "Name")) ?? path.basename(file),
      appIdentifier: (await readPlist(plist, "Entitlements.application-identifier")) ?? "",
      expires: Date.parse((await readPlist(plist, "ExpirationDate")) ?? ""),
      isAppStore: !restricted,
      certificates,
    };
  } catch {
    return null;
  }
}

async function signingIdentities(): Promise<string[]> {
  const keychain = path.join(process.env.HOME || os.homedir(), "Library/Keychains/appflow.keychain-db");
  if (fs.existsSync(keychain)) {
    await run("security", ["unlock-keychain", "-p", process.env.APPFLOW_KEYCHAIN_PASSWORD || "appflow_ci_secret", keychain]).catch(() => {});
  }
  const output = await run("security", ["find-identity", "-v", "-p", "codesigning"]);
  return [...output.matchAll(/^\s*\d+\)\s+([0-9A-F]{40})/gm)].map((m) => m[1]);
}

const children = (dir: string, ext: RegExp) =>
  fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => ext.test(f)).map((f) => path.join(dir, f)) : [];

/**
 * Turns a compiled .app into an .ipa. With `sign`, signs it for the App Store and throws a
 * specific error when that is not possible, instead of producing a package Apple will reject.
 */
export async function packageIosApp(params: {
  appPath: string;
  destPath: string;
  buildDir: string;
  version: string;
  buildNumber: number;
  sign: boolean;
  log: (message: string) => void;
}): Promise<{ bundleId: string }> {
  const { appPath, destPath, buildDir, log } = params;
  const payload = path.join(buildDir, "Payload");
  const tempDir = fs.mkdtempSync(path.join(buildDir, "ios-sign-"));
  fs.rmSync(payload, { recursive: true, force: true });
  fs.mkdirSync(payload);

  try {
    const app = path.join(payload, path.basename(appPath));
    fs.cpSync(appPath, app, { recursive: true, verbatimSymlinks: true });

    const extensions = children(path.join(app, "PlugIns"), /\.appex$/);
    // Extensions first: the app's signature covers everything inside it.
    const bundles = [...extensions, app];
    for (const bundle of bundles) {
      const plist = path.join(bundle, "Info.plist");
      await run("plutil", ["-replace", "CFBundleShortVersionString", "-string", params.version.replace(/^v/, ""), plist]);
      await run("plutil", ["-replace", "CFBundleVersion", "-string", String(params.buildNumber), plist]);
    }
    const bundleId = await readPlist(path.join(app, "Info.plist"), "CFBundleIdentifier");
    if (!bundleId) throw new Error("The compiled app has no bundle identifier.");

    if (params.sign) {
      const identities = await signingIdentities();
      const profiles = (await Promise.all(findKeyFiles("ios-profile").map((f) => readProfile(f, tempDir)))).filter(
        (p): p is ProvisioningProfile => p !== null
      );

      for (const bundle of bundles) {
        const id = (await readPlist(path.join(bundle, "Info.plist"), "CFBundleIdentifier")) ?? bundleId;
        const matching = profiles.filter((p) => profileMatches(p.appIdentifier, id));
        const usable = matching
          .filter((p) => p.isAppStore && p.expires > Date.now())
          .sort((a, b) => Number(a.appIdentifier.endsWith("*")) - Number(b.appIdentifier.endsWith("*")) || b.expires - a.expires);
        if (usable.length === 0) {
          const why = matching.length === 0 ? "none was found"
            : matching.some((p) => p.isAppStore) ? "the one found has expired"
            : "the one found is for development or ad hoc, not the App Store";
          throw new Error(
            `No App Store provisioning profile for '${id}': ${why}. Download one from developer.apple.com/account/resources/profiles and add it on the Credentials page.`
          );
        }
        const profile = usable.find((p) => p.certificates.some((c) => identities.includes(c)));
        if (!profile) {
          throw new Error(
            `The signing certificate for profile '${usable[0].name}' is not in this Mac's keychain. Import its distribution certificate (.p12), or create a profile that uses a certificate you have.`
          );
        }
        const identity = profile.certificates.find((c) => identities.includes(c))!;
        fs.copyFileSync(profile.file, path.join(bundle, "embedded.mobileprovision"));

        const entitlements = path.join(tempDir, `${crypto.randomUUID()}.entitlements`);
        await run("plutil", ["-extract", "Entitlements", "xml1", "-o", entitlements, profile.plist]);
        const team = profile.appIdentifier.slice(0, profile.appIdentifier.indexOf("."));
        await run("plutil", ["-replace", "application-identifier", "-string", `${team}.${id}`, entitlements]);

        for (const framework of children(path.join(bundle, "Frameworks"), /\.(framework|dylib)$/)) {
          await run("codesign", ["-f", "-s", identity, "--timestamp", framework]);
        }
        await run("codesign", ["-f", "-s", identity, "--entitlements", entitlements, "--generate-entitlement-der", "--timestamp", bundle]);
        log(`   [SIGNING]: Signed ${id} with profile '${profile.name}'.`);
      }
      await run("codesign", ["--verify", "--deep", "--strict", app]);
    }

    fs.rmSync(destPath, { force: true });
    // -y keeps symlinks as links; following them breaks framework signatures.
    await run("/usr/bin/zip", ["-q", "-r", "-y", destPath, "Payload"], buildDir);
    return { bundleId };
  } finally {
    fs.rmSync(payload, { recursive: true, force: true });
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}
