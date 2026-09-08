import { NextResponse } from "next/server";
import { readServerCollection, writeServerCollection } from "@/lib/storage/server-store";
import type { ActivityEntry } from "@/lib/types";
import crypto from "crypto";

const MAX_ACTIVITY_ENTRIES = 200;

export async function GET() {
  try {
    const entries = readServerCollection<ActivityEntry>("activity");
    const sorted = entries.sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1));
    return NextResponse.json({ activity: sorted });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const message = body.message || body.description || body.action;
    if (!message) {
      return NextResponse.json(
        { error: "Message or description is required" },
        { status: 400 }
      );
    }

    const severity = ["info", "success", "warning", "danger"].includes(body.severity)
      ? body.severity
      : "info";

    const newEntry: ActivityEntry = {
      id: body.id || `act-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`,
      message,
      appId: body.appId,
      severity,
      timestamp: body.timestamp || new Date().toISOString(),
    };

    const current = readServerCollection<ActivityEntry>("activity");
    const updated = [newEntry, ...current].slice(0, MAX_ACTIVITY_ENTRIES);
    writeServerCollection("activity", updated);

    return NextResponse.json({ entry: newEntry }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
