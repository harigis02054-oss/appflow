import { NextResponse } from "next/server";
import { getAppleConfig, uploadIpa, verifyAppleConnection } from "@/lib/apple/client";
import { getServerBuild, updateServerBuild } from "@/lib/build/store";
import { syncEnvFromRequest } from "@/lib/credentials/manager";
import fs from "fs";

export async function POST(req: Request) {
  try {
    syncEnvFromRequest(req);
    const {
      buildId,
      appId,
      track = "testflight",
      simulateIfUnregistered = false,
    } = await req.json();

    if (!buildId || !appId) {
      return NextResponse.json({ error: "Missing buildId or appId" }, { status: 400 });
    }

    const build = getServerBuild(buildId);
    if (!build) {
      return NextResponse.json({ error: `Build '${buildId}' not found.` }, { status: 404 });
    }

    const artifactPath = build.artifactPath;
    if (!artifactPath || !fs.existsSync(artifactPath)) {
      return NextResponse.json(
        { error: "Build artifact not found on disk. Rebuild the app before publishing." },
        { status: 400 }
      );
    }

    const config = getAppleConfig();

    if (build.isDemoArtifact || simulateIfUnregistered) {
      updateServerBuild(buildId, {
        googlePlayPublishStatus: "simulated",
        googlePlayPublishedTrack: track,
        googlePlayPublishedAt: new Date().toISOString(),
      });

      return NextResponse.json({
        success: true,
        isSimulated: true,
        track,
        versionCode: build.buildNumber,
        notice: "Release was simulated, as requested. Nothing was sent to Apple.",
      });
    }

    if (build.buildMode !== "release-ipa") {
      return NextResponse.json(
        { error: "Apple only accepts signed Release IPA builds. Build this app again with the Release IPA format." },
        { status: 400 }
      );
    }
    if (!config) {
      return NextResponse.json(
        { error: "App Store Connect is not connected. Add the Issuer ID, Key ID and .p8 key on the Credentials page." },
        { status: 501 }
      );
    }

    // Verify Apple credentials
    const connCheck = await verifyAppleConnection(config);
    if (!connCheck.valid) {
      return NextResponse.json(
        {
          error: `App Store Connect authentication failed: ${connCheck.error || "Invalid credentials"}. Verify APPLE_KEY_ID and APPLE_ISSUER_ID.`,
        },
        { status: 401 }
      );
    }

    try {
      await uploadIpa(artifactPath);
    } catch (uploadErr: unknown) {
      updateServerBuild(buildId, { googlePlayPublishStatus: "failed" });
      return NextResponse.json(
        { error: `Upload to Apple failed: ${uploadErr instanceof Error ? uploadErr.message : String(uploadErr)}` },
        { status: 502 }
      );
    }

    updateServerBuild(buildId, {
      googlePlayPublishStatus: "success",
      googlePlayPublishedTrack: track,
      googlePlayPublishedAt: new Date().toISOString(),
    });
    return NextResponse.json({ success: true, isSimulated: false, track, versionCode: build.buildNumber });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unknown server error" },
      { status: 500 }
    );
  }
}
