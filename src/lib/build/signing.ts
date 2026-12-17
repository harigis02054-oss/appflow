import fs from "fs";
import path from "path";
import { execFile } from "child_process";
import { promisify } from "util";

const run = promisify(execFile);

export interface KeystoreConfig {
  configured: boolean;
  storeFilePath?: string;
  storePassword?: string;
  keyAlias?: string;
  keyPassword?: string;
}

/**
 * Reads release keystore credentials from server environment.
 * These secrets live in .env.local on the build host and are never checked into Git.
 */
export function getKeystoreConfig(): KeystoreConfig {
  const storePath = process.env.ANDROID_KEYSTORE_PATH;
  const storeBase64 = process.env.ANDROID_KEYSTORE_BASE64;
  const storePassword = process.env.ANDROID_KEYSTORE_PASSWORD;
  const keyAlias = process.env.ANDROID_KEY_ALIAS;
  const keyPassword = process.env.ANDROID_KEY_PASSWORD || storePassword;

  const hasKeystore = Boolean(
    (storePath && fs.existsSync(storePath)) || storeBase64
  );

  const configured = Boolean(hasKeystore && storePassword && keyAlias);

  return {
    configured,
    storeFilePath: storePath,
    storePassword,
    keyAlias,
    keyPassword,
  };
}

/**
 * Injects ephemeral key.properties and keystore into the Gradle root
 * for the duration of the compilation step.
 * Written with strict 0600 file mode permissions (owner read/write only).
 */
export function injectWorkspaceSigningConfig(androidDir: string): {
  injected: boolean;
  cleanup: () => void;
} {
  const config = getKeystoreConfig();
  if (!config.configured) {
    return { injected: false, cleanup: () => {} };
  }

  if (!fs.existsSync(androidDir)) {
    return { injected: false, cleanup: () => {} };
  }

  const keyPropsFile = path.join(androidDir, "key.properties");
  let temporaryKeystorePath: string | null = null;
  let finalStorePath =
    config.storeFilePath && fs.existsSync(config.storeFilePath) ? path.resolve(config.storeFilePath) : undefined;

  // If provided as base64, write to a temporary file with strict 0600 permissions
  if (!finalStorePath && process.env.ANDROID_KEYSTORE_BASE64) {
    temporaryKeystorePath = path.join(androidDir, "release-upload.jks");
    fs.writeFileSync(
      temporaryKeystorePath,
      Buffer.from(process.env.ANDROID_KEYSTORE_BASE64, "base64"),
      { mode: 0o600 }
    );
    finalStorePath = temporaryKeystorePath;
  }

  if (!finalStorePath) {
    return { injected: false, cleanup: () => {} };
  }

  // Create key.properties format expected by Gradle/Flutter with 0600 permissions
  const keyPropsContent = [
    `storeFile=${finalStorePath}`,
    `storePassword=${config.storePassword}`,
    `keyAlias=${config.keyAlias}`,
    `keyPassword=${config.keyPassword}`,
  ].join("\n");

  fs.writeFileSync(keyPropsFile, keyPropsContent, {
    encoding: "utf-8",
    mode: 0o600,
  });

  const cleanup = () => {
    try {
      if (fs.existsSync(keyPropsFile)) {
        fs.unlinkSync(keyPropsFile);
      }
      if (temporaryKeystorePath && fs.existsSync(temporaryKeystorePath)) {
        fs.unlinkSync(temporaryKeystorePath);
      }
    } catch {
      // Best effort cleanup
    }
  };

  return { injected: true, cleanup };
}

function fingerprint(keytoolOutput: string): string | undefined {
  return keytoolOutput.match(/SHA256:\s*([0-9A-F:]+)/i)?.[1]?.toUpperCase();
}

/**
 * Guarantees the bundle carries the configured upload key. Many projects (including Flutter's own
 * template) ignore key.properties and sign releases with the debug key, which Google Play rejects.
 */
export async function ensureBundleSigned(aabPath: string, javaHome?: string | null): Promise<"already" | "resigned"> {
  const { storePassword, keyPassword, keyAlias, storeFilePath } = getKeystoreConfig();
  const tool = (name: string) => (javaHome ? path.join(javaHome, "bin", name) : name);
  const tempDir = fs.mkdtempSync(path.join(path.dirname(aabPath), "sign-"));
  try {
    let keystore = storeFilePath && fs.existsSync(storeFilePath) ? storeFilePath : undefined;
    if (!keystore) {
      keystore = path.join(tempDir, "upload.jks");
      fs.writeFileSync(keystore, Buffer.from(process.env.ANDROID_KEYSTORE_BASE64 ?? "", "base64"), { mode: 0o600 });
    }
    // Passwords go through the environment so they never show up in the process list.
    const env = { ...process.env, AF_STORE_PASS: storePassword, AF_KEY_PASS: keyPassword };
    const expected = fingerprint(
      (await run(tool("keytool"), ["-list", "-v", "-keystore", keystore, "-alias", keyAlias!, "-storepass:env", "AF_STORE_PASS"], { env })).stdout
    );
    const signer = async () => {
      try {
        return fingerprint((await run(tool("keytool"), ["-printcert", "-jarfile", aabPath])).stdout);
      } catch {
        return undefined;
      }
    };
    if (!expected) throw new Error("Could not read the upload certificate from the keystore.");
    if ((await signer()) === expected) return "already";

    // zip exits non-zero when the bundle has no old signature to remove.
    await run("zip", ["-q", "-d", aabPath, "META-INF/*.SF", "META-INF/*.RSA", "META-INF/*.DSA", "META-INF/*.EC", "META-INF/MANIFEST.MF"]).catch(() => {});
    await run(
      tool("jarsigner"),
      ["-keystore", keystore, "-storepass:env", "AF_STORE_PASS", "-keypass:env", "AF_KEY_PASS", aabPath, keyAlias!],
      { env, maxBuffer: 64 * 1024 * 1024 }
    );
    if ((await signer()) !== expected) throw new Error("The bundle is still not signed with the upload key.");
    return "resigned";
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

/**
 * Startup sweep: Scans `.builds/` directory and scrubs any lingering key.properties
 * or temporary keystores from previous runs if the server died uncleanly (OOM, SIGKILL).
 */
export function sweepStaleSigningFiles(baseDir = path.join(process.cwd(), ".builds")): number {
  let cleanedCount = 0;

  const sweep = (dir: string, depth: number) => {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (depth > 0 && entry.name !== "node_modules" && entry.name !== "Pods") sweep(full, depth - 1);
      } else if (entry.name === "key.properties" || entry.name === "release-upload.jks") {
        try {
          fs.unlinkSync(full);
          cleanedCount++;
        } catch {}
      }
    }
  };
  sweep(baseDir, 6);

  return cleanedCount;
}
