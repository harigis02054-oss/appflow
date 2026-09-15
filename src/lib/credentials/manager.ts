import fs from "fs";
import path from "path";
import crypto from "crypto";
import { spawnSync } from "child_process";
import { getServiceAccount } from "../google-play/client";
import { generateAppleJWT } from "../apple/client";

const ENV_LOCAL_PATH = path.join(process.cwd(), ".env.local");

export function maskString(val?: string, prefixLen = 4, suffixLen = 4): string {
  if (!val) return "";
  const trimmed = val.trim();
  if (trimmed.length <= prefixLen + suffixLen) {
    return "***";
  }
  return `${trimmed.slice(0, prefixLen)}...${trimmed.slice(-suffixLen)}`;
}

export interface CredentialStatusResponse {
  github: {
    configured: boolean;
    maskedToken?: string;
    account?: {
      login?: string;
      avatarUrl?: string;
    };
  };
  googlePlay: {
    configured: boolean;
    clientEmail?: string;
    projectId?: string;
    hasKeyPath: boolean;
    keyType?: "json" | "p12";
  };
  "google-play"?: {
    configured: boolean;
    clientEmail?: string;
    projectId?: string;
    hasKeyPath: boolean;
    keyType?: "json" | "p12";
  };
  apple: {
    configured: boolean;
    issuerIdMasked?: string;
    keyId?: string;
    hasPrivateKey: boolean;
  };
  keystore: {
    configured: boolean;
    alias?: string;
    pathPresent: boolean;
  };
  supabase: {
    configured: boolean;
    url?: string;
    projectRef?: string;
  };
}

export const VAULT_COOKIE_NAME = "appflow_vault";

export function parseVaultCookie(cookieHeader?: string | null): Record<string, string> {
  if (!cookieHeader) return {};
  try {
    const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${VAULT_COOKIE_NAME}=([^;]*)`));
    if (!match) return {};
    let raw = match[1].trim();

    // 1. Try base64 decoding
    try {
      const b64Decoded = Buffer.from(decodeURIComponent(raw), "base64").toString("utf-8");
      if (b64Decoded.trim().startsWith("{") && b64Decoded.trim().endsWith("}")) {
        const parsed = JSON.parse(b64Decoded);
        if (typeof parsed === "object" && parsed !== null) return parsed;
      }
    } catch {}

    // 2. Try repeated URI decoding
    while (raw.includes("%")) {
      try {
        const decoded = decodeURIComponent(raw);
        if (decoded === raw) break;
        raw = decoded;
      } catch {
        break;
      }
    }

    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

export function syncEnvFromVault(vault: Record<string, string>): void {
  for (const [key, val] of Object.entries(vault)) {
    if (val && typeof val === "string") {
      process.env[key] = val;
    }
  }
}

export function syncEnvFromRequest(req?: Request): Record<string, string> {
  syncEnvFromDisk();
  if (!req) return {};

  let combinedVault: Record<string, string> = {};

  // 1. Check x-appflow-vault header
  const headerVaultRaw = req.headers.get("x-appflow-vault");
  if (headerVaultRaw) {
    try {
      const headerVault = JSON.parse(headerVaultRaw);
      if (typeof headerVault === "object" && headerVault !== null) {
        combinedVault = { ...combinedVault, ...headerVault };
      }
    } catch {}
  }

  // 2. Check cookie header
  const cookieHeader = req.headers.get("cookie");
  const cookieVault = parseVaultCookie(cookieHeader);
  combinedVault = { ...cookieVault, ...combinedVault };

  syncEnvFromVault(combinedVault);
  return combinedVault;
}

/**
 * Returns currently configured integration status with masked secrets.
 * NEVER returns raw tokens or private keys to the client.
 */
export function syncEnvFromDisk(): void {
  try {
    if (fs.existsSync(ENV_LOCAL_PATH)) {
      const content = fs.readFileSync(ENV_LOCAL_PATH, "utf-8");
      for (const line of content.split("\n")) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
        const eqIdx = trimmed.indexOf("=");
        const key = trimmed.slice(0, eqIdx).trim();
        let val = trimmed.slice(eqIdx + 1).trim();
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
          try {
            val = JSON.parse(val);
          } catch {
            val = val.slice(1, -1);
          }
        }
        if (val) {
          process.env[key] = val;
        }
      }
    }
  } catch {}

  // Auto-discover keys in adjacent API_Keys directory if paths are missing or broken
  const defaultKeysDir = path.join(process.cwd(), "../API_Keys");
  if (fs.existsSync(defaultKeysDir)) {
    try {
      const files = fs.readdirSync(defaultKeysDir);
      if (!process.env.GOOGLE_SERVICE_ACCOUNT_JSON_PATH || !fs.existsSync(process.env.GOOGLE_SERVICE_ACCOUNT_JSON_PATH)) {
        const saFile = files.find((f) => f.endsWith(".json") && (f.includes("play") || f.includes("service") || f.includes("google")));
        if (saFile) process.env.GOOGLE_SERVICE_ACCOUNT_JSON_PATH = path.join(defaultKeysDir, saFile);
      }
      if (!process.env.GOOGLE_SERVICE_ACCOUNT_P12_PATH || !fs.existsSync(process.env.GOOGLE_SERVICE_ACCOUNT_P12_PATH)) {
        const p12File = files.find((f) => (f.endsWith(".p12") || f.endsWith(".pfx")) && (f.includes("play") || f.includes("service") || f.includes("google")));
        if (p12File) process.env.GOOGLE_SERVICE_ACCOUNT_P12_PATH = path.join(defaultKeysDir, p12File);
      }
      if (!process.env.ANDROID_KEYSTORE_PATH || !fs.existsSync(process.env.ANDROID_KEYSTORE_PATH)) {
        const ksFile = files.find((f) => f.endsWith(".jks") || f.endsWith(".keystore"));
        if (ksFile) process.env.ANDROID_KEYSTORE_PATH = path.join(defaultKeysDir, ksFile);
      }
      if (!process.env.APPLE_PRIVATE_KEY_PATH || !fs.existsSync(process.env.APPLE_PRIVATE_KEY_PATH)) {
        const p8File = files.find((f) => f.endsWith(".p8"));
        if (p8File) process.env.APPLE_PRIVATE_KEY_PATH = path.join(defaultKeysDir, p8File);
      }
    } catch {}
  }
}

/**
 * Returns currently configured integration status with masked secrets.
 * NEVER returns raw tokens or private keys to the client.
 */
export function getMaskedCredentialsStatus(req?: Request): CredentialStatusResponse {
  if (req) {
    syncEnvFromRequest(req);
  } else {
    syncEnvFromDisk();
  }

  const ghToken = process.env.GITHUB_TOKEN;
  const sa = getServiceAccount();
  const appleIssuer = process.env.APPLE_ISSUER_ID;
  const appleKeyId = process.env.APPLE_KEY_ID;
  const hasAppleKey = Boolean(
    process.env.APPLE_PRIVATE_KEY ||
      (process.env.APPLE_PRIVATE_KEY_PATH &&
        fs.existsSync(process.env.APPLE_PRIVATE_KEY_PATH))
  );
  const keystorePath = process.env.ANDROID_KEYSTORE_PATH;
  const keystorePass = process.env.ANDROID_KEYSTORE_PASSWORD;
  const keyAlias = process.env.ANDROID_KEY_ALIAS;

  const hasJsonPath = Boolean(
    process.env.GOOGLE_SERVICE_ACCOUNT_JSON_PATH &&
      fs.existsSync(process.env.GOOGLE_SERVICE_ACCOUNT_JSON_PATH)
  );
  const hasP12Path = Boolean(
    process.env.GOOGLE_SERVICE_ACCOUNT_P12_PATH &&
      fs.existsSync(process.env.GOOGLE_SERVICE_ACCOUNT_P12_PATH)
  );

  const googlePlayStatus = {
    configured: Boolean(sa),
    clientEmail: sa?.client_email,
    projectId: sa?.project_id,
    hasKeyPath: hasJsonPath || hasP12Path,
    keyType: (hasP12Path && !hasJsonPath ? "p12" : "json") as "json" | "p12",
  };

  return {
    github: {
      configured: Boolean(ghToken && ghToken.trim()),
      maskedToken: ghToken ? maskString(ghToken, 8, 4) : undefined,
    },
    googlePlay: googlePlayStatus,
    "google-play": googlePlayStatus,
    apple: {
      configured: Boolean(appleIssuer && appleKeyId && hasAppleKey),
      issuerIdMasked: appleIssuer ? maskString(appleIssuer, 8, 4) : undefined,
      keyId: appleKeyId,
      hasPrivateKey: hasAppleKey,
    },
    keystore: {
      configured: Boolean(keystorePath && keystorePass && keyAlias),
      alias: keyAlias,
      pathPresent: Boolean(keystorePath && fs.existsSync(keystorePath)),
    },
    supabase: {
      configured: Boolean(
        (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL) &&
          (process.env.SUPABASE_SERVICE_ROLE_KEY ||
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
            process.env.SUPABASE_KEY)
      ),
      url: (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "") || undefined,
      projectRef: (() => {
        const u = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
        if (!u) return undefined;
        try {
          return new URL(u).hostname.split(".")[0];
        } catch {
          return undefined;
        }
      })(),
    },
  };
}

/**
 * Safely updates or deletes keys in .env.local and in process.env memory.
 */
export function updateEnvVariables(updates: Record<string, string | null>): void {
  let content = "";
  if (fs.existsSync(ENV_LOCAL_PATH)) {
    content = fs.readFileSync(ENV_LOCAL_PATH, "utf-8");
  }

  const lines = content.split("\n");
  const processedKeys = new Set<string>();

  const newLines = lines.map((line) => {
    const trimmed = line.trim();
    if (trimmed.startsWith("#") || !trimmed.includes("=")) {
      return line;
    }

    const eqIdx = line.indexOf("=");
    const key = line.slice(0, eqIdx).trim();

    if (key in updates) {
      processedKeys.add(key);
      const val = updates[key];
      if (val === null) {
        // Mark for deletion by returning null or empty comment
        delete process.env[key];
        return null;
      }
      process.env[key] = val;
      // Handle values with newlines or spaces
      const formattedVal = val.includes("\n") || val.includes(" ")
        ? JSON.stringify(val)
        : val;
      return `${key}=${formattedVal}`;
    }

    return line;
  }).filter((line): line is string => line !== null);

  // Append any keys that weren't already in .env.local
  for (const [key, val] of Object.entries(updates)) {
    if (!processedKeys.has(key) && val !== null) {
      process.env[key] = val;
      const formattedVal = val.includes("\n") || val.includes(" ")
        ? JSON.stringify(val)
        : val;
      newLines.push(`${key}=${formattedVal}`);
    }
  }

  try {
    fs.writeFileSync(ENV_LOCAL_PATH, newLines.join("\n").trim() + "\n", {
      mode: 0o600, // Secure read/write only for owner
    });
  } catch (err) {
    // In serverless environments (like Vercel), the filesystem is read-only.
    // process.env remains updated in-memory for the runtime instance.
  }
}

/**
 * Live test a Git / GitHub Personal Access Token.
 */
export async function testGitToken(token: string): Promise<{
  valid: boolean;
  login?: string;
  name?: string;
  avatarUrl?: string;
  scopes?: string;
  error?: string;
}> {
  if (!token || !token.trim()) {
    return { valid: false, error: "Access token cannot be empty" };
  }

  try {
    const res = await fetch("https://api.github.com/user", {
      headers: {
        Authorization: `Bearer ${token.trim()}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "AppFlow-CI-CD",
      },
      cache: "no-store",
    });

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      return {
        valid: false,
        error:
          errBody.message ||
          `GitHub verification failed with HTTP ${res.status}: ${res.statusText}`,
      };
    }

    const data = await res.json();
    const scopes = res.headers.get("x-oauth-scopes") || "fine-grained";

    return {
      valid: true,
      login: data.login,
      name: data.name || data.login,
      avatarUrl: data.avatar_url,
      scopes,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { valid: false, error: `Connection failed: ${msg}` };
  }
}

/**
 * Live test Google Play service account JSON key.
 */
export async function testGooglePlayJson(jsonStr: string): Promise<{
  valid: boolean;
  clientEmail?: string;
  projectId?: string;
  error?: string;
}> {
  let sa: {
    client_email?: string;
    private_key?: string;
    project_id?: string;
  };

  try {
    sa = JSON.parse(jsonStr.trim());
  } catch {
    return { valid: false, error: "Invalid JSON format. Please upload a valid service-account .json file." };
  }

  if (!sa.client_email || !sa.private_key || !sa.project_id) {
    return {
      valid: false,
      error: "Service account JSON is missing required fields: client_email, private_key, or project_id.",
    };
  }

  try {
    const now = Math.floor(Date.now() / 1000);
    const header = Buffer.from(
      JSON.stringify({ alg: "RS256", typ: "JWT" })
    ).toString("base64url");

    const payload = Buffer.from(
      JSON.stringify({
        iss: sa.client_email,
        scope: "https://www.googleapis.com/auth/androidpublisher",
        aud: "https://oauth2.googleapis.com/token",
        iat: now,
        exp: now + 3600,
      })
    ).toString("base64url");

    const sign = crypto.createSign("RSA-SHA256");
    sign.update(`${header}.${payload}`);
    const signature = sign.sign(sa.private_key, "base64url");
    const jwt = `${header}.${payload}.${signature}`;

    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion: jwt,
      }),
    });

    const data = await res.json();
    if (!res.ok || !data.access_token) {
      return {
        valid: false,
        clientEmail: sa.client_email,
        projectId: sa.project_id,
        error: data.error_description || data.error || `HTTP ${res.status}: OAuth exchange failed`,
      };
    }

    return {
      valid: true,
      clientEmail: sa.client_email,
      projectId: sa.project_id,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      valid: false,
      clientEmail: sa.client_email,
      projectId: sa.project_id,
      error: `Authentication failed: ${msg}`,
    };
  }
}

/**
 * Extracts PEM private key and optional certificate email from a Google PKCS#12 (.p12) buffer.
 */
export function extractGooglePlayP12(
  p12Buffer: Buffer,
  passphrase = "notasecret"
): { privateKey: string; extractedEmail?: string } {
  if (!p12Buffer || p12Buffer.length === 0) {
    throw new Error("P12 file buffer is empty.");
  }

  // 1. Extract private key in PEM format using openssl
  const keyProc = spawnSync(
    "openssl",
    ["pkcs12", "-nodes", "-nocerts", "-passin", `pass:${passphrase}`],
    {
      input: p12Buffer,
      encoding: "utf-8",
      maxBuffer: 10 * 1024 * 1024,
    }
  );

  if (keyProc.status !== 0) {
    const errText = (keyProc.stderr || keyProc.stdout || "").toLowerCase();
    if (
      errText.includes("invalid password") ||
      errText.includes("bad password") ||
      errText.includes("verify error") ||
      errText.includes("mac verify error")
    ) {
      throw new Error(
        "Incorrect P12 password. Google's standard default service account password is 'notasecret'."
      );
    }
    throw new Error(
      `OpenSSL failed to extract private key from P12: ${(keyProc.stderr || keyProc.stdout || "").trim() || "Unknown error"}`
    );
  }

  const pemMatch = keyProc.stdout.match(
    /-----BEGIN[ A-Z0-9_-]+PRIVATE KEY-----[\s\S]*?-----END[ A-Z0-9_-]+PRIVATE KEY-----/
  );
  if (!pemMatch) {
    throw new Error("No private key found in the provided P12 file.");
  }
  const privateKey = pemMatch[0].trim();

  // 2. Attempt to extract client email from certificate if available
  let extractedEmail: string | undefined;
  try {
    const certProc = spawnSync(
      "openssl",
      ["pkcs12", "-nodes", "-nokeys", "-passin", `pass:${passphrase}`],
      {
        input: p12Buffer,
        encoding: "utf-8",
        maxBuffer: 10 * 1024 * 1024,
      }
    );
    if (certProc.status === 0 && certProc.stdout) {
      const emailMatch = certProc.stdout.match(
        /(?:emailAddress|CN)\s*=\s*([^,\/\n\r]+@[^,\/\n\r]+)/i
      );
      if (emailMatch) {
        extractedEmail = emailMatch[1].trim();
      }
    }
  } catch {}

  return { privateKey, extractedEmail };
}

/**
 * Live test Google Play service account P12 (.p12) key with Google OAuth2.
 */
export async function testGooglePlayP12(params: {
  p12Base64: string;
  clientEmail?: string;
  password?: string;
}): Promise<{
  valid: boolean;
  clientEmail?: string;
  projectId?: string;
  error?: string;
  extractedKey?: string;
}> {
  try {
    if (!params.p12Base64 || !params.p12Base64.trim()) {
      return { valid: false, error: "P12 file content is missing." };
    }

    const p12Buffer = Buffer.from(params.p12Base64.trim(), "base64");
    const { privateKey, extractedEmail } = extractGooglePlayP12(
      p12Buffer,
      params.password || "notasecret"
    );

    const clientEmail = (params.clientEmail?.trim() || extractedEmail?.trim() || "");
    if (!clientEmail) {
      return {
        valid: false,
        error:
          "Service account email is required for P12 keys. Please provide the client email (e.g. your-service-account@project.iam.gserviceaccount.com).",
      };
    }

    let projectId = "google-play-project";
    if (clientEmail.includes("@")) {
      const domainPart = clientEmail.split("@")[1];
      projectId = domainPart.replace(
        /\.iam\.gserviceaccount\.com$|\.gserviceaccount\.com$/,
        ""
      );
    }

    const now = Math.floor(Date.now() / 1000);
    const header = Buffer.from(
      JSON.stringify({ alg: "RS256", typ: "JWT" })
    ).toString("base64url");

    const payload = Buffer.from(
      JSON.stringify({
        iss: clientEmail,
        scope: "https://www.googleapis.com/auth/androidpublisher",
        aud: "https://oauth2.googleapis.com/token",
        iat: now,
        exp: now + 3600,
      })
    ).toString("base64url");

    const sign = crypto.createSign("RSA-SHA256");
    sign.update(`${header}.${payload}`);
    const signature = sign.sign(privateKey, "base64url");
    const jwt = `${header}.${payload}.${signature}`;

    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion: jwt,
      }),
    });

    const data = await res.json();
    if (!res.ok || !data.access_token) {
      return {
        valid: false,
        clientEmail,
        projectId,
        error:
          data.error_description ||
          data.error ||
          `HTTP ${res.status}: OAuth exchange failed`,
      };
    }

    return {
      valid: true,
      clientEmail,
      projectId,
      extractedKey: privateKey,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      valid: false,
      error: `P12 verification failed: ${msg}`,
    };
  }
}

/**
 * Live test Apple App Store Connect credentials.
 */
export async function testAppleCredentials(params: {
  issuerId: string;
  keyId: string;
  privateKey: string;
}): Promise<{
  valid: boolean;
  issuerIdMasked?: string;
  error?: string;
}> {
  const { issuerId, keyId, privateKey } = params;

  if (!issuerId || !keyId || !privateKey) {
    return { valid: false, error: "Issuer ID, Key ID, and Private Key are all required." };
  }

  // Format private key if needed (restore newlines if user pasted single-line with \n)
  let formattedKey = privateKey.trim();
  if (!formattedKey.includes("\n") && formattedKey.includes("\\n")) {
    formattedKey = formattedKey.replace(/\\n/g, "\n");
  }

  try {
    const token = generateAppleJWT({
      issuerId: issuerId.trim(),
      keyId: keyId.trim(),
      privateKey: formattedKey,
    });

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
      return {
        valid: false,
        issuerIdMasked: maskString(issuerId),
        error: `Apple API rejected credentials: ${errorMsg}`,
      };
    }

    return {
      valid: true,
      issuerIdMasked: maskString(issuerId),
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      valid: false,
      issuerIdMasked: maskString(issuerId),
      error: `Signing or connection failed: ${msg}`,
    };
  }
}
