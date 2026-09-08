import { NextResponse } from "next/server";
import { syncEnvFromRequest } from "@/lib/credentials/manager";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  syncEnvFromRequest(req);
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_KEY;

  if (!url || !key) {
    return NextResponse.json({
      configured: false,
      valid: false,
      message: "Supabase URL and API Key are not configured in environment.",
    });
  }

  const cleanUrl = url.replace(/\/$/, "");

  try {
    // Ping Supabase PostgREST root or schema endpoint
    const res = await fetch(`${cleanUrl}/rest/v1/`, {
      method: "GET",
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
      },
    });

    if (res.ok) {
      // Extract project ref from URL (e.g. https://xyz.supabase.co -> xyz)
      let projectRef: string | undefined;
      try {
        const u = new URL(cleanUrl);
        projectRef = u.hostname.split(".")[0];
      } catch {}

      return NextResponse.json({
        configured: true,
        valid: true,
        url: cleanUrl,
        projectRef,
      });
    }

    const text = await res.text();
    return NextResponse.json({
      configured: true,
      valid: false,
      url: cleanUrl,
      error: `HTTP ${res.status}: ${text || res.statusText}`,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({
      configured: true,
      valid: false,
      url: cleanUrl,
      error: `Connection error: ${msg}`,
    });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { url, key } = body;

    if (!url || !key) {
      return NextResponse.json(
        { valid: false, error: "Both Supabase URL and Key are required." },
        { status: 400 }
      );
    }

    const cleanUrl = url.trim().replace(/\/$/, "");
    const cleanKey = key.trim();

    const res = await fetch(`${cleanUrl}/rest/v1/`, {
      method: "GET",
      headers: {
        apikey: cleanKey,
        Authorization: `Bearer ${cleanKey}`,
      },
    });

    if (res.ok) {
      let projectRef: string | undefined;
      try {
        const u = new URL(cleanUrl);
        projectRef = u.hostname.split(".")[0];
      } catch {}

      return NextResponse.json({
        valid: true,
        projectRef,
        message: "Successfully connected to Supabase PostgreSQL database!",
      });
    }

    const text = await res.text();
    return NextResponse.json({
      valid: false,
      error: `Supabase authentication failed (${res.status}): ${text || res.statusText}`,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({
      valid: false,
      error: `Failed to connect to Supabase: ${msg}`,
    });
  }
}
