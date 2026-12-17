import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fs from "fs";
import path from "path";

vi.mock("../../google-play/client", () => ({ isGooglePlayConfigured: vi.fn(), publishBundle: vi.fn() }));
vi.mock("../../apple/client", () => ({ uploadIpa: vi.fn(), getAppleBuildState: vi.fn() }));

import { isGooglePlayConfigured, publishBundle } from "../../google-play/client";
import { getAppleBuildState, uploadIpa } from "../../apple/client";
import { saveServerBuild, type ServerBuildRecord } from "../../build/store";
import { createReleasePipeline, executeReleaseUpload, recordReleaseApproval, retryReleasePipeline, syncRelease } from "../orchestrator";
import { updateRelease } from "../store";
import type { ReleaseTrack } from "../../types";

const artifact = path.resolve("app.bin");
const stage = (r: { stages: { id: string; status: string }[] } | null | undefined, id: string) =>
  r?.stages.find((s) => s.id === id)?.status;

async function builtRelease(track: ReleaseTrack, status: ServerBuildRecord["status"] = "success") {
  const platform = track === "testflight" || track === "app-store" ? "ios" : "android";
  const release = await createReleasePipeline({
    appId: "a", appName: "A", repositoryId: "o/r", platform, track, version: "1.0.0", buildNumber: 7,
    androidPackage: platform === "android" ? "com.acme.app" : undefined,
    iosBundleId: platform === "ios" ? "com.acme.app" : undefined,
  });
  const buildId = `build_${release.id}`;
  saveServerBuild({
    id: buildId, appId: "a", appName: "A", repositoryId: "o/r", branch: "main", platform,
    buildMode: platform === "ios" ? "release-ipa" : "release-aab", status, version: "1.0.0", buildNumber: 7,
    startedAt: new Date().toISOString(), artifactPath: artifact, artifactName: "app.bin", errorSummary: status === "success" ? undefined : "No keystore",
  });
  updateRelease(release.id, { buildId, state: "BUILDING" });
  return release.id;
}

describe("store upload", () => {
  beforeEach(() => {
    fs.writeFileSync(artifact, "binary");
    vi.mocked(isGooglePlayConfigured).mockReturnValue(true);
    vi.mocked(publishBundle).mockResolvedValue({ success: true, versionCode: 7, editId: "e", track: "internal" });
    vi.mocked(uploadIpa).mockResolvedValue();
  });
  afterEach(() => vi.clearAllMocks());

  it("fails, with no store links, when Google Play is not connected", async () => {
    vi.mocked(isGooglePlayConfigured).mockReturnValue(false);
    const id = await builtRelease("internal-testing");
    const result = await executeReleaseUpload(id);
    expect(result.success).toBe(false);
    expect(result.error).toContain("not connected");
    const release = await syncRelease(id);
    expect(release?.state).toBe("FAILED");
    expect(stage(release, "upload")).toBe("failed");
    expect(release?.storeLinks).toBeUndefined();
  });

  it("sends closed testing releases to the closed testing track", async () => {
    const result = await executeReleaseUpload(await builtRelease("closed-testing"));
    expect(vi.mocked(publishBundle).mock.calls[0][0]).toMatchObject({ packageName: "com.acme.app", track: "closed-testing" });
    expect(result.release?.state).toBe("READY_FOR_TESTING");
  });

  it("does not publish to production before approval, and publishes after it", async () => {
    const id = await builtRelease("production");
    expect((await syncRelease(id))?.state).toBe("READY_FOR_REVIEW");
    expect((await executeReleaseUpload(id)).error).toContain("Approve");
    expect(publishBundle).not.toHaveBeenCalled();

    const approved = recordReleaseApproval(id, { decision: "approved", actor: "QA", role: "qa" });
    expect(approved.release?.state).toBe("APPROVED");
    const result = await executeReleaseUpload(id);
    expect(publishBundle).toHaveBeenCalledOnce();
    expect(result.release?.state).toBe("RELEASED");
  });

  it("waits for Apple to finish processing", async () => {
    const id = await builtRelease("testflight");
    expect((await executeReleaseUpload(id)).release?.state).toBe("PROCESSING");
    vi.mocked(getAppleBuildState).mockResolvedValue("VALID");
    expect((await syncRelease(id))?.state).toBe("READY_FOR_TESTING");
  });

  it("never claims an App Store upload is released", async () => {
    const id = await builtRelease("app-store");
    await executeReleaseUpload(id);
    vi.mocked(getAppleBuildState).mockResolvedValue("VALID");
    const release = await syncRelease(id);
    expect(release?.state).toBe("READY_FOR_REVIEW");
    expect(stage(release, "production")).toBe("pending");
  });

  it("keeps the finished build when retrying a failed upload", async () => {
    vi.mocked(publishBundle).mockRejectedValueOnce(new Error("quota"));
    const id = await builtRelease("internal-testing");
    expect((await executeReleaseUpload(id)).error).toContain("quota");
    expect((await retryReleasePipeline(id)).success).toBe(true);
    expect((await executeReleaseUpload(id)).success).toBe(true);
    expect((await executeReleaseUpload(id)).error).toContain("already uploaded");
  });

  it("reports a blocked build instead of staying in BUILDING", async () => {
    const release = await syncRelease(await builtRelease("internal-testing", "blocked"));
    expect(release).toMatchObject({ state: "FAILED", errorSummary: "No keystore" });
  });
});
