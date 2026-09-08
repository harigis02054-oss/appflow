import { NextRequest, NextResponse } from "next/server";
import { getStorageProvider } from "@/lib/storage/provider";
import { syncEnvFromRequest } from "@/lib/credentials/manager";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    syncEnvFromRequest(_request);
    const { id } = await params;
    const provider = getStorageProvider();
    const app = await provider.getApp(id);

    if (!app) {
      return NextResponse.json({ error: "App not found" }, { status: 404 });
    }

    return NextResponse.json({ app });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    syncEnvFromRequest(request);
    const { id } = await params;
    const body = await request.json();
    const provider = getStorageProvider();
    const existing = await provider.getApp(id);

    if (!existing) {
      return NextResponse.json({ error: "App not found" }, { status: 404 });
    }

    const updated = {
      ...existing,
      ...body,
      id: existing.id, // Immutable ID
      updatedAt: new Date().toISOString(),
    };

    await provider.saveApp(updated);
    return NextResponse.json({ app: updated });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    syncEnvFromRequest(_request);
    const { id } = await params;
    const provider = getStorageProvider();
    const deleted = await provider.deleteApp(id);

    if (!deleted) {
      return NextResponse.json({ error: "App not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, id });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
