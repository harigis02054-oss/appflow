import { NextRequest, NextResponse } from "next/server";
import { analyzeRepository } from "@/lib/github/detect";
import { syncEnvFromRequest } from "@/lib/credentials/manager";
import { GitHubNotConfiguredError, GitHubApiError } from "@/lib/github/client";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ owner: string; repo: string }> }
) {
  const { owner, repo } = await params;
  const ref = request.nextUrl.searchParams.get("ref") || undefined;
  const projectPath = request.nextUrl.searchParams.get("path") ?? undefined;

  try {
    syncEnvFromRequest(request);
    const analysis = await analyzeRepository(owner, repo, ref, projectPath);
    return NextResponse.json({ analysis });
  } catch (err) {
    if (err instanceof GitHubNotConfiguredError) {
      return NextResponse.json({ error: err.message }, { status: 501 });
    }
    if (err instanceof GitHubApiError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error(err);
    return NextResponse.json(
      { error: "Unexpected error analyzing repository" },
      { status: 500 }
    );
  }
}
