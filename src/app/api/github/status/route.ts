import { NextResponse } from "next/server";
import { isGitHubConfigured } from "@/lib/github/client";
import { syncEnvFromRequest } from "@/lib/credentials/manager";

export async function GET(req: Request) {
  syncEnvFromRequest(req);
  return NextResponse.json({ configured: isGitHubConfigured() });
}
