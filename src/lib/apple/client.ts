import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";
import { execFile } from "child_process";
import { promisify } from "util";
import { appleKeyIdFromName, findAppleKeyFile } from "../credentials/key-files";

interface AppleConfig {
  issuerId: string;
  keyId: string;
  privateKey: string;
}

export function getAppleConfig(): AppleConfig | null {
  const issuerId = process.env.APPLE_ISSUER_ID;
  let keyId = process.env.APPLE_KEY_ID;
  let privateKey = process.env.APPLE_PRIVATE_KEY;

  if (!privateKey) {
    const configured = process.env.APPLE_PRIVATE_KEY_PATH;
    const keyFile = configured && fs.existsSync(configured) ? configured : findAppleKeyFile(keyId);
    if (keyFile) {
      privateKey = fs.readFileSync(keyFile, "utf8");
      keyId ||= appleKeyIdFromName(keyFile);
    }
  }

  if (!issuerId || !keyId || !privateKey) {
    return null;
  }

  return { issuerId, keyId, privateKey };
}

function encodeBase64Url(buffer: Buffer | string): string {
  const b = typeof buffer === "string" ? Buffer.from(buffer) : buffer;
  return b
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

export function generateAppleJWT(config: AppleConfig): string {
  const header = {
    alg: "ES256",
    kid: config.keyId,
    typ: "JWT",
  };

  const now = Math.floor(Date.now() / 1000);
  const payload = {
    iss: config.issuerId,
    iat: now,
    exp: now + 10 * 60, // 10 minutes (max 20)
    aud: "appstoreconnect-v1",
  };

  const encodedHeader = encodeBase64Url(JSON.stringify(header));
  const encodedPayload = encodeBase64Url(JSON.stringify(payload));

  const dataToSign = `${encodedHeader}.${encodedPayload}`;

  // App Store Connect requires IEEE P1363 (raw r || s) signature encoding, not ASN.1 DER.
  const signature = crypto.sign("SHA256", Buffer.from(dataToSign), {
    key: config.privateKey,
    dsaEncoding: "ieee-p1363",
  });

  const encodedSignature = encodeBase64Url(signature);

  return `${dataToSign}.${encodedSignature}`;
}

export async function verifyAppleConnection(config: AppleConfig): Promise<{ valid: boolean; error?: string; issuerIdMasked?: string }> {
  const issuerIdMasked = config.issuerId ? `${config.issuerId.slice(0, 8)}...` : undefined;
  try {
    const token = generateAppleJWT(config);
    const res = await fetch("https://api.appstoreconnect.apple.com/v1/apps?limit=1", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!res.ok) {
      const text = await res.text();
      let errorMsg = `HTTP ${res.status}`;
      try {
        const parsed = JSON.parse(text);
        if (parsed.errors && parsed.errors[0]) {
          errorMsg = parsed.errors[0].detail || parsed.errors[0].title || errorMsg;
        }
      } catch {
        // fallback
      }
      return { valid: false, error: errorMsg, issuerIdMasked };
    }
    return { valid: true, issuerIdMasked };
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : "Connection error",
      issuerIdMasked,
    };
  }
}

async function appleGet<T>(config: AppleConfig, route: string): Promise<T> {
  const res = await fetch(`https://api.appstoreconnect.apple.com/v1${route}`, {
    headers: { Authorization: `Bearer ${generateAppleJWT(config)}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`App Store Connect returned HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

/** Apple processes uploads for several minutes. Returns null until the build shows up. */
export async function getAppleBuildState(
  bundleId: string,
  version: string,
  buildNumber: number
): Promise<"PROCESSING" | "VALID" | "FAILED" | "INVALID" | null> {
  const config = getAppleConfig();
  if (!config) return null;
  const apps = await appleGet<{ data: { id: string; attributes: { bundleId: string } }[] }>(
    config,
    `/apps?filter[bundleId]=${encodeURIComponent(bundleId)}`
  );
  const app = apps.data.find((a) => a.attributes.bundleId === bundleId);
  if (!app) return null;
  const builds = await appleGet<{ data: { attributes: { processingState: "PROCESSING" | "VALID" | "FAILED" | "INVALID" } }[] }>(
    config,
    `/builds?filter[app]=${app.id}&filter[version]=${buildNumber}&filter[preReleaseVersion.version]=${encodeURIComponent(version)}`
  );
  return builds.data[0]?.attributes.processingState ?? null;
}

export function describeAltoolError(output: string): string {
  if (output.includes("Cannot determine the Apple ID from Bundle ID")) {
    return "App record not found in App Store Connect. Apple requires creating the app entry once at appstoreconnect.apple.com/apps before uploads can be accepted.";
  }
  const messages = [...output.matchAll(/"(?:message|NSLocalizedFailureReason|NSLocalizedDescription)"\s*:\s*"((?:[^"\\]|\\.)*)"/g)]
    .map((m) => m[1].replace(/\\(.)/g, "$1"));
  return [...new Set(messages)].join(" ") || output.trim().slice(-400) || "altool failed without a message";
}

/** Uploads an .ipa to App Store Connect. Throws unless Apple accepted it. */
export async function uploadIpa(ipaPath: string): Promise<void> {
  const config = getAppleConfig();
  if (!config) {
    throw new Error("App Store Connect is not connected. Add the Issuer ID, Key ID and .p8 key on the Credentials page.");
  }
  // altool only reads keys from disk, but keys added in the browser exist only as text.
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "appflow-asc-"));
  try {
    const keyFile = path.join(tempDir, `AuthKey_${config.keyId.replace(/[^A-Za-z0-9]/g, "")}.p8`);
    fs.writeFileSync(keyFile, config.privateKey, { mode: 0o600 });
    let output: string;
    try {
      const { stdout, stderr } = await promisify(execFile)(
        "xcrun",
        ["altool", "--upload-package", ipaPath, "--type", "ios", "--api-key", config.keyId, "--api-issuer", config.issuerId, "--p8-file-path", keyFile, "--output-format", "json"],
        { timeout: 30 * 60_000, maxBuffer: 16 * 1024 * 1024 }
      );
      output = `${stdout}\n${stderr}`;
    } catch (err: unknown) {
      const { stdout = "", stderr = "", message } = err as { stdout?: string; stderr?: string; message: string };
      throw new Error(describeAltoolError(`${stdout}\n${stderr}`.trim() || message));
    }
    // altool can report errors and still exit successfully.
    if (output.includes('"product-errors"')) throw new Error(describeAltoolError(output));
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}
