import { NextResponse } from "next/server";
import { getStorageProvider } from "@/lib/storage/provider";
import { syncEnvFromRequest } from "@/lib/credentials/manager";
import type { AppRecord } from "@/lib/types";
import crypto from "crypto";

export async function GET(req: Request) {
  try {
    syncEnvFromRequest(req);
    const provider = getStorageProvider();
    const apps = await provider.getApps();
    return NextResponse.json({ apps });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    syncEnvFromRequest(req);
    const body = await req.json();
    const {
      name,
      repositoryId,
      version = "1.0.0",
      androidBuildNumber = 1,
      iosBuildNumber = 1,
      androidPackage,
      iosBundleId,
      googlePlayConnection = "not-connected",
      appStoreConnection = "not-connected",
      analysis,
    } = body;

    if (!name || !repositoryId) {
      return NextResponse.json(
        { error: "App name and repository ID are required" },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const newApp: AppRecord = {
      id: body.id || crypto.randomUUID(),
      name: name.trim(),
      repositoryId: repositoryId.trim(),
      version: version.trim(),
      androidBuildNumber: Number(androidBuildNumber) || 1,
      iosBuildNumber: Number(iosBuildNumber) || 1,
      androidPackage: androidPackage?.trim() || undefined,
      iosBundleId: iosBundleId?.trim() || undefined,
      googlePlayConnection,
      appStoreConnection,
      analysis,
      createdAt: now,
      updatedAt: now,
    };

    const provider = getStorageProvider();
    await provider.saveApp(newApp);

    return NextResponse.json({ app: newApp }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
