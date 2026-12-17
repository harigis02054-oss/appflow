import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { appleKeyIdFromName, classifyKeyFile, KEYS_DIR, type KeyFileKind } from "@/lib/credentials/key-files";
import { syncEnvFromRequest, updateEnvVariables } from "@/lib/credentials/manager";

const MAX_BYTES = 1024 * 1024;

const RESULT: Record<KeyFileKind, { ok: boolean; message: string }> = {
  "google-json": { ok: true, message: "Google Play service account. Saved; its status below shows whether Google accepts it." },
  "google-p12": { ok: true, message: "Google Play service account (.p12). Saved; its status below shows whether Google accepts it." },
  "apple-p8": { ok: true, message: "App Store Connect key. Add your Issuer ID (and Key ID, if the file was renamed) to finish." },
  "android-keystore": { ok: true, message: "Android upload keystore. Add its password and alias to finish; the path can stay blank." },
  "ios-profile": { ok: true, message: "iOS provisioning profile. Used automatically for the matching app." },
  "apple-certificate": {
    ok: false,
    message: "Apple signing certificate. Double-click it on the build Mac to add it to the keychain; AppFlow signs from there.",
  },
  unknown: { ok: false, message: "Not a key file AppFlow recognizes. Nothing was saved." },
};

/** Where each kind of key is looked up. `null` clears an older key that would otherwise win. */
function settingsFor(kind: KeyFileKind, file: string): Record<string, string | null> {
  switch (kind) {
    case "google-json":
      return { GOOGLE_SERVICE_ACCOUNT_JSON: null, GOOGLE_SERVICE_ACCOUNT_JSON_PATH: file };
    case "google-p12":
      return {
        GOOGLE_SERVICE_ACCOUNT_JSON: null,
        GOOGLE_SERVICE_ACCOUNT_JSON_PATH: null,
        GOOGLE_SERVICE_ACCOUNT_P12_PATH: file,
      };
    case "apple-p8": {
      const keyId = appleKeyIdFromName(file);
      return { APPLE_PRIVATE_KEY: null, APPLE_PRIVATE_KEY_PATH: file, ...(keyId ? { APPLE_KEY_ID: keyId } : {}) };
    }
    case "android-keystore":
      return { ANDROID_KEYSTORE_BASE64: null, ANDROID_KEYSTORE_PATH: file };
    default:
      return {};
  }
}

function store(name: string, content: Buffer): string {
  fs.mkdirSync(KEYS_DIR, { recursive: true, mode: 0o700 });
  const { name: base, ext } = path.parse(name.replace(/[^a-zA-Z0-9._-]/g, "_").replace(/^\.+/, "") || "key");
  for (let n = 1; ; n++) {
    const file = path.join(KEYS_DIR, n === 1 ? `${base}${ext}` : `${base}-${n}${ext}`);
    if (!fs.existsSync(file)) {
      fs.writeFileSync(file, content, { mode: 0o600 });
      return file;
    }
    // Never overwrite a different key that happens to share the name.
    if (fs.readFileSync(file).equals(content)) return file;
  }
}

export async function POST(req: Request) {
  try {
    syncEnvFromRequest(req);
    const uploads = (await req.formData()).getAll("files").filter((f): f is File => f instanceof File);
    if (uploads.length === 0) return NextResponse.json({ error: "No files were sent." }, { status: 400 });

    const vault: Record<string, string | null> = {};
    const results = [];
    for (const upload of uploads) {
      if (upload.size > MAX_BYTES) {
        results.push({ name: upload.name, ok: false, message: "Too large to be a key file. Nothing was saved." });
        continue;
      }
      const content = Buffer.from(await upload.arrayBuffer());
      const kind = classifyKeyFile(upload.name, content);
      if (RESULT[kind].ok) Object.assign(vault, settingsFor(kind, store(upload.name, content)));
      results.push({ name: upload.name, kind, ...RESULT[kind] });
    }
    updateEnvVariables(vault);
    return NextResponse.json({ results, vault });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: `Could not save the key files: ${msg}` }, { status: 500 });
  }
}
