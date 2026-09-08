import { NextResponse } from "next/server";
import {
  getMaskedCredentialsStatus,
  updateEnvVariables,
  parseVaultCookie,
  syncEnvFromRequest,
  VAULT_COOKIE_NAME,
} from "@/lib/credentials/manager";

export async function GET(req: Request) {
  syncEnvFromRequest(req);
  const status = getMaskedCredentialsStatus(req);
  return NextResponse.json({ providers: status });
}

export async function POST(req: Request) {
  try {
    syncEnvFromRequest(req);
    const body = await req.json();
    const { type, data } = body;

    if (!type || !data) {
      return NextResponse.json(
        { error: "Missing required fields: type and data" },
        { status: 400 }
      );
    }

    const envUpdates: Record<string, string | null> = {};

    if (type === "github") {
      const token = data.token?.trim();
      if (!token) {
        return NextResponse.json(
          { error: "GitHub token is required" },
          { status: 400 }
        );
      }
      envUpdates["GITHUB_TOKEN"] = token;
    } else if (type === "google-play") {
      const jsonContent = data.jsonContent?.trim();
      if (!jsonContent) {
        return NextResponse.json(
          { error: "Google service account JSON is required" },
          { status: 400 }
        );
      }
      // Validate JSON parse
      try {
        JSON.parse(jsonContent);
      } catch {
        return NextResponse.json(
          { error: "Invalid JSON format" },
          { status: 400 }
        );
      }
      envUpdates["GOOGLE_SERVICE_ACCOUNT_JSON"] = jsonContent;
    } else if (type === "apple") {
      const { issuerId, keyId, privateKey } = data;
      if (!issuerId || !keyId || !privateKey) {
        return NextResponse.json(
          { error: "Issuer ID, Key ID, and Private Key are all required" },
          { status: 400 }
        );
      }

      let formattedKey = privateKey.trim();
      if (!formattedKey.includes("\n") && formattedKey.includes("\\n")) {
        formattedKey = formattedKey.replace(/\\n/g, "\n");
      }

      envUpdates["APPLE_ISSUER_ID"] = issuerId.trim();
      envUpdates["APPLE_KEY_ID"] = keyId.trim();
      envUpdates["APPLE_PRIVATE_KEY"] = formattedKey;
    } else if (type === "keystore") {
      const { keystorePath, password, alias, keyPassword } = data;
      if (!keystorePath || !password || !alias) {
        return NextResponse.json(
          { error: "Keystore path, password, and alias are required" },
          { status: 400 }
        );
      }
      envUpdates["ANDROID_KEYSTORE_PATH"] = keystorePath.trim();
      envUpdates["ANDROID_KEYSTORE_PASSWORD"] = password.trim();
      envUpdates["ANDROID_KEY_ALIAS"] = alias.trim();
      if (keyPassword) {
        envUpdates["ANDROID_KEY_PASSWORD"] = keyPassword.trim();
      }
    } else if (type === "supabase") {
      const { url, key } = data;
      if (!url || !key) {
        return NextResponse.json(
          { error: "Supabase URL and API Key are required" },
          { status: 400 }
        );
      }
      const cleanUrl = url.trim();
      const cleanKey = key.trim();
      envUpdates["SUPABASE_URL"] = cleanUrl;
      envUpdates["NEXT_PUBLIC_SUPABASE_URL"] = cleanUrl;
      envUpdates["SUPABASE_SERVICE_ROLE_KEY"] = cleanKey;
      envUpdates["SUPABASE_SECRET_KEY"] = cleanKey;
      envUpdates["NEXT_PUBLIC_SUPABASE_ANON_KEY"] = cleanKey;
    } else {
      return NextResponse.json(
        { error: `Unknown provider type: ${type}` },
        { status: 400 }
      );
    }

    updateEnvVariables(envUpdates);

    // Merge into vault cookie
    let headerVault: Record<string, string> = {};
    try {
      const hvRaw = req.headers.get("x-appflow-vault");
      if (hvRaw) headerVault = JSON.parse(hvRaw);
    } catch {}

    const currentVault: Record<string, string> = {
      ...parseVaultCookie(req.headers.get("cookie")),
      ...headerVault,
    };
    const newVault: Record<string, string> = { ...currentVault };
    for (const [k, v] of Object.entries(envUpdates)) {
      if (v) {
        newVault[k] = v;
      } else {
        delete newVault[k];
      }
    }

    const updatedStatus = getMaskedCredentialsStatus(req);
    const res = NextResponse.json({
      success: true,
      message: `${type} credentials updated successfully`,
      providers: updatedStatus,
      vault: newVault,
    });

    const b64 = Buffer.from(JSON.stringify(newVault)).toString("base64");
    res.cookies.set(VAULT_COOKIE_NAME, b64, {
      path: "/",
      maxAge: 31536000,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });

    return res;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: `Failed to update credentials: ${msg}` },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    syncEnvFromRequest(req);
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type");

    if (!type) {
      return NextResponse.json(
        { error: "Query parameter 'type' is required" },
        { status: 400 }
      );
    }

    const envDeletions: Record<string, string | null> = {};

    if (type === "github") {
      envDeletions["GITHUB_TOKEN"] = null;
    } else if (type === "google-play") {
      envDeletions["GOOGLE_SERVICE_ACCOUNT_JSON"] = null;
      envDeletions["GOOGLE_SERVICE_ACCOUNT_JSON_PATH"] = null;
    } else if (type === "apple") {
      envDeletions["APPLE_ISSUER_ID"] = null;
      envDeletions["APPLE_KEY_ID"] = null;
      envDeletions["APPLE_PRIVATE_KEY"] = null;
      envDeletions["APPLE_PRIVATE_KEY_PATH"] = null;
    } else if (type === "keystore") {
      envDeletions["ANDROID_KEYSTORE_PATH"] = null;
      envDeletions["ANDROID_KEYSTORE_PASSWORD"] = null;
      envDeletions["ANDROID_KEY_ALIAS"] = null;
      envDeletions["ANDROID_KEY_PASSWORD"] = null;
    } else if (type === "supabase") {
      envDeletions["SUPABASE_URL"] = null;
      envDeletions["SUPABASE_SERVICE_ROLE_KEY"] = null;
      envDeletions["SUPABASE_SECRET_KEY"] = null;
      envDeletions["NEXT_PUBLIC_SUPABASE_URL"] = null;
      envDeletions["NEXT_PUBLIC_SUPABASE_ANON_KEY"] = null;
    } else {
      return NextResponse.json(
        { error: `Unknown provider type: ${type}` },
        { status: 400 }
      );
    }

    updateEnvVariables(envDeletions);

    let headerVault: Record<string, string> = {};
    try {
      const hvRaw = req.headers.get("x-appflow-vault");
      if (hvRaw) headerVault = JSON.parse(hvRaw);
    } catch {}

    const currentVault: Record<string, string> = {
      ...parseVaultCookie(req.headers.get("cookie")),
      ...headerVault,
    };
    for (const k of Object.keys(envDeletions)) {
      delete currentVault[k];
      delete process.env[k];
    }

    const updatedStatus = getMaskedCredentialsStatus(req);
    const res = NextResponse.json({
      success: true,
      message: `${type} credentials removed`,
      providers: updatedStatus,
      vault: currentVault,
    });

    const b64 = Buffer.from(JSON.stringify(currentVault)).toString("base64");
    res.cookies.set(VAULT_COOKIE_NAME, b64, {
      path: "/",
      maxAge: 31536000,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });

    return res;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: `Failed to remove credentials: ${msg}` },
      { status: 500 }
    );
  }
}
