import { NextResponse } from "next/server";
import {
  readServerCollection,
  writeServerCollection,
  clearServerCollection,
} from "@/lib/storage/server-store";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const collection = searchParams.get("collection");
    if (!collection) {
      return NextResponse.json(
        { error: "Query parameter 'collection' is required" },
        { status: 400 }
      );
    }
    const items = readServerCollection(collection);
    return NextResponse.json({ collection, items });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { collection, items } = body;
    if (!collection || !Array.isArray(items)) {
      return NextResponse.json(
        { error: "Body must include 'collection' (string) and 'items' (array)" },
        { status: 400 }
      );
    }
    writeServerCollection(collection, items);
    return NextResponse.json({ success: true, collection, count: items.length });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const collection = searchParams.get("collection");
    if (!collection) {
      return NextResponse.json(
        { error: "Query parameter 'collection' is required" },
        { status: 400 }
      );
    }
    clearServerCollection(collection);
    return NextResponse.json({ success: true, collection });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
