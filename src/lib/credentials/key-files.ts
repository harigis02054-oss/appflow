import fs from "fs";
import os from "os";
import path from "path";
import crypto from "crypto";
import { spawnSync } from "child_process";

export type KeyFileKind =
  | "google-json"
  | "google-p12"
  | "apple-p8"
  | "android-keystore"
  | "ios-profile"
  | "apple-certificate"
  | "unknown";

/** Where uploaded keys are stored. Git-ignored. */
export const KEYS_DIR = path.join(process.cwd(), "API_Keys");

const keyDirs = () => [
  KEYS_DIR,
  path.join(process.cwd(), "../API_Keys"),
  path.join(os.homedir(), "Desktop/API_Keys"),
];

const profileDirs = () => [
  path.join(os.homedir(), "Library/MobileDevice/Provisioning Profiles"),
  path.join(os.homedir(), "Library/Developer/Xcode/UserData/Provisioning Profiles"),
];

/** Identifies a key file by what is inside it, so its name and folder do not matter. */
export function classifyKeyFile(name: string, content: Buffer): KeyFileKind {
  const ext = path.extname(name).toLowerCase();
  if (content.length === 0) return "unknown";

  if (content.subarray(0, 4).toString("hex") === "feedfeed") return "android-keystore";
  if (ext === ".mobileprovision" || content.includes("<key>ProvisionedDevices</key>") ||
      (content.includes("<key>DeveloperCertificates</key>") && content.includes("<key>Entitlements</key>"))) {
    return "ios-profile";
  }

  const text = content.subarray(0, 64 * 1024).toString("utf8").trim();
  if (text.startsWith("{")) {
    try {
      const json = JSON.parse(text);
      return json.type === "service_account" && json.private_key && json.client_email ? "google-json" : "unknown";
    } catch {
      return "unknown";
    }
  }
  if (text.includes("BEGIN PRIVATE KEY")) {
    try {
      return crypto.createPrivateKey(text).asymmetricKeyType === "ec" ? "apple-p8" : "unknown";
    } catch {
      return "unknown";
    }
  }

  // Modern Android keystores and both .p12 kinds share one binary format (PKCS#12).
  if (content[0] === 0x30) {
    if (ext === ".jks" || ext === ".keystore") return "android-keystore";
    if (ext === ".p12" || ext === ".pfx") {
      // Google issues every .p12 with this fixed password.
      const opened = spawnSync("openssl", ["pkcs12", "-nokeys", "-passin", "pass:notasecret"], { input: content });
      return opened.status === 0 || /play|service|google/i.test(name) ? "google-p12" : "apple-certificate";
    }
  }
  return "unknown";
}

const cache = new Map<string, { stamp: string; kind: KeyFileKind }>();

function kindOf(file: string): KeyFileKind {
  try {
    const stat = fs.statSync(file);
    if (stat.size > 1024 * 1024) return "unknown";
    const stamp = `${stat.mtimeMs}:${stat.size}`;
    const hit = cache.get(file);
    if (hit?.stamp === stamp) return hit.kind;
    const kind = classifyKeyFile(path.basename(file), fs.readFileSync(file));
    cache.set(file, { stamp, kind });
    return kind;
  } catch {
    return "unknown";
  }
}

function listFiles(dir: string, depth: number): string[] {
  try {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      const full = path.join(dir, e.name);
      if (e.isFile()) return e.name.startsWith(".") ? [] : [full];
      return e.isDirectory() && depth > 0 && !e.name.startsWith(".") ? listFiles(full, depth - 1) : [];
    });
  } catch {
    return [];
  }
}

/** Finds keys of one kind in the API_Keys folders, including subfolders. */
export function findKeyFiles(kind: KeyFileKind): string[] {
  const dirs = [...keyDirs(), ...(kind === "ios-profile" ? profileDirs() : [])];
  const seen = new Set(dirs.map((d) => path.resolve(d)));
  return [...seen].flatMap((d) => listFiles(d, 3)).filter((f) => kindOf(f) === kind);
}

/** Deletes AppFlow's own copies. Files in the user's other folders are left alone. */
export function removeStoredKeyFiles(...kinds: KeyFileKind[]): void {
  for (const file of listFiles(KEYS_DIR, 3)) {
    if (kinds.includes(kindOf(file))) fs.rmSync(file);
  }
}

/** Apple puts the key ID in the download's name: AuthKey_ABC123DEFG.p8 */
export function appleKeyIdFromName(file: string): string | undefined {
  return path.basename(file).match(/(?:Auth|Api)Key_([A-Z0-9]{8,12})\b/i)?.[1]?.toUpperCase();
}

/** The .p8 for the configured key ID, or the only one present. Push (APNs) keys look identical, so never guess. */
export function findAppleKeyFile(keyId?: string): string | undefined {
  const files = findKeyFiles("apple-p8");
  const match = keyId && files.find((f) => appleKeyIdFromName(f) === keyId.toUpperCase());
  return match || (files.length === 1 ? files[0] : undefined);
}
