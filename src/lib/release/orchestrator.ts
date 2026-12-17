import crypto from "crypto";
import fs from "fs";
import type {
  ReleaseModel,
  ReleaseStage,
  ReleaseStageStatus,
  ReleaseState,
  Platform,
  ReleaseTrack,
  ReleaseAuditEvent,
} from "@/lib/types";
import {
  saveRelease,
  getRelease,
  listReleases,
  updateRelease,
  appendReleaseAudit,
  appendReleaseStageLog,
} from "./store";
import { cancelServerBuild, runBuildPipeline } from "../build/engine";
import { getServerBuild, isProcessAlive } from "../build/store";
import { getAppleBuildState, uploadIpa } from "../apple/client";
import { isGooglePlayConfigured, publishBundle } from "../google-play/client";
import { inspectRepository } from "../github/detect";
import { hasPermission, type TeamRole } from "../team/types";

export function getDefaultReleaseStages(): ReleaseStage[] {
  return [
    {
      id: "analyze",
      name: "Repository Analysis",
      description: "Inspect Git repository structure, platform configuration, and dependencies.",
      status: "pending",
    },
    {
      id: "validate",
      name: "Preflight Validation",
      description: "Verify host toolchains, signing assets, and bundle identifiers.",
      status: "pending",
    },
    {
      id: "build",
      name: "Compile Binary",
      description: "Compile source code into native release binary (AAB / IPA / APK).",
      status: "pending",
    },
    {
      id: "sign",
      name: "Code Signing & Entitlements",
      description: "Sign with Apple Distribution or Android Keystore certificates.",
      status: "pending",
    },
    {
      id: "test",
      name: "Artifact Validation",
      description: "Verify binary checksum, container integrity, and minimum requirements.",
      status: "pending",
    },
    {
      id: "upload",
      name: "Store Upload",
      description: "Upload package to Google Play Console or Apple App Store Connect.",
      status: "pending",
    },
    {
      id: "process",
      name: "Store Processing",
      description: "Monitor official store ingest and automated binary verification.",
      status: "pending",
    },
    {
      id: "testing-track",
      name: "Testing Track Rollout",
      description: "Deploy to Internal App Sharing, Play Internal Testing, or TestFlight.",
      status: "pending",
    },
    {
      id: "review",
      name: "Release Readiness",
      description: "Check store listing, privacy policy, and policy gate compliance.",
      status: "pending",
    },
    {
      id: "approve",
      name: "Team Approval",
      description: "QA and Release Manager sign-off before public distribution.",
      status: "pending",
    },
    {
      id: "production",
      name: "Production Release",
      description: "Public rollout to end users on App Store or Google Play.",
      status: "pending",
    },
  ];
}

export interface CreateReleaseParams {
  appId: string;
  appName: string;
  repositoryId: string;
  branch?: string;
  commitSha?: string;
  commitMessage?: string;
  commitAuthor?: string;
  platform: Platform;
  track: ReleaseTrack;
  version: string;
  buildNumber: number;
  androidPackage?: string;
  iosBundleId?: string;
  actor?: string;
  projectPath?: string;
}

export async function createReleasePipeline(
  params: CreateReleaseParams
): Promise<ReleaseModel> {
  const releaseId = `rel_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`;
  const now = new Date().toISOString();
  const branch = params.branch || "main";
  const actor = params.actor || "System";

  const stages = getDefaultReleaseStages();
  stages[0].status = "running";
  stages[0].startedAt = now;

  const initialAudit: ReleaseAuditEvent = {
    id: `audit_${Date.now()}_init`,
    timestamp: now,
    actor,
    action: "Created Release Pipeline",
    details: `Initiated release v${params.version} (#${params.buildNumber}) on ${params.platform} [${params.track}]`,
    toState: "CREATED",
  };

  const release: ReleaseModel = {
    id: releaseId,
    appId: params.appId,
    appName: params.appName,
    repositoryId: params.repositoryId,
    branch,
    commitSha: params.commitSha,
    commitMessage: params.commitMessage,
    commitAuthor: params.commitAuthor,
    commitDate: now,
    platform: params.platform,
    track: params.track,
    version: params.version,
    buildNumber: params.buildNumber,
    state: "CREATED",
    currentStageId: "analyze",
    stages,
    androidPackage: params.androidPackage,
    iosBundleId: params.iosBundleId,
    projectPath: params.projectPath,
    isSimulated: false,
    auditLogs: [initialAudit],
    createdAt: now,
    updatedAt: now,
  };

  saveRelease(release);
  appendReleaseStageLog(releaseId, "analyze", `Release pipeline initialized for ${params.appName}`);
  appendReleaseStageLog(releaseId, "analyze", `Target: ${params.platform.toUpperCase()} (${params.track})`);

  return release;
}

export function transitionReleaseStage(
  releaseId: string,
  stageId: string,
  status: ReleaseStageStatus,
  options?: {
    nextState?: ReleaseState;
    actor?: string;
    error?: string;
    warnings?: string[];
    log?: string;
  }
): ReleaseModel | null {
  const release = getRelease(releaseId);
  if (!release) return null;

  const now = new Date().toISOString();
  const stage = release.stages.find((s) => s.id === stageId);

  if (stage) {
    stage.status = status;
    if (status === "running" && !stage.startedAt) {
      stage.startedAt = now;
    }
    if (status === "success" || status === "failed" || status === "blocked") {
      stage.completedAt = now;
      if (stage.startedAt) {
        stage.durationMs = new Date(now).getTime() - new Date(stage.startedAt).getTime();
      }
    }
    if (options?.error) stage.error = options.error;
    if (options?.warnings) stage.warnings = options.warnings;
    if (options?.log) {
      if (!stage.logs) stage.logs = [];
      stage.logs.push(`[${now.slice(11, 19)}] ${options.log}`);
    }
  }

  const fromState = release.state;
  if (options?.nextState) {
    release.state = options.nextState;
  }

  const auditEntry: ReleaseAuditEvent = {
    id: `audit_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`,
    timestamp: now,
    actor: options?.actor || "System",
    action: `Stage [${stage?.name || stageId}] transitioned to ${status.toUpperCase()}`,
    details: options?.error || (options?.warnings && options.warnings.join(", ")) || undefined,
    fromState,
    toState: release.state,
  };
  release.auditLogs.push(auditEntry);

  saveRelease(release);
  return release;
}

export async function advanceReleaseToBuild(
  releaseId: string,
  actor = "System"
): Promise<{ success: boolean; buildId?: string; error?: string }> {
  const release = getRelease(releaseId);
  if (!release) return { success: false, error: "Release not found" };

  let stage = "analyze";
  try {
    // 1. Check the repository really holds an app for this platform
    stage = "analyze";
    transitionReleaseStage(releaseId, "analyze", "running", { nextState: "ANALYZING", actor });
    const [owner, repo] = release.repositoryId.split("/");
    const { layout, analysis } = await inspectRepository(owner, repo, release.branch, release.projectPath);
    const project = release.platform === "ios" ? layout.ios?.xcodeproj : layout.android?.buildFile;
    if (!project) {
      throw new Error(`No ${release.platform === "ios" ? "iOS" : "Android"} app was found in ${release.repositoryId} (${release.branch}).`);
    }
    transitionReleaseStage(releaseId, "analyze", "success", { actor, log: `Found ${layout.framework} app: ${project}` });

    stage = "validate";
    const appIdentifier =
      release.platform === "ios"
        ? release.iosBundleId || analysis.iosBundleId
        : release.androidPackage || analysis.androidPackage;
    if (!appIdentifier) {
      throw new Error(`Could not find the ${release.platform === "ios" ? "bundle ID" : "package name"} in ${project}.`);
    }
    updateRelease(releaseId, release.platform === "ios" ? { iosBundleId: appIdentifier } : { androidPackage: appIdentifier });
    transitionReleaseStage(releaseId, "validate", "success", {
      nextState: "VALIDATED",
      actor,
      log: `App identifier: ${appIdentifier}`,
    });

    // 2. Start build
    stage = "build";
    transitionReleaseStage(releaseId, "build", "running", {
      nextState: "BUILDING",
      actor,
      log: `Starting ${release.platform} compilation job...`,
    });

    const buildRecord = await runBuildPipeline({
      appId: release.appId,
      appName: release.appName,
      repositoryId: release.repositoryId,
      branch: release.branch,
      platform: release.platform,
      buildMode: release.platform === "ios" ? "release-ipa" : "release-aab",
      version: release.version,
      buildNumber: release.buildNumber,
      projectPath: release.projectPath,
    });

    updateRelease(releaseId, {
      buildId: buildRecord.id,
      currentStageId: "build",
    });

    return { success: true, buildId: buildRecord.id };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    transitionReleaseStage(releaseId, stage, "failed", {
      nextState: "FAILED",
      actor,
      error: msg,
    });
    updateRelease(releaseId, { errorSummary: msg });
    return { success: false, error: msg };
  }
}

/** Publishing to Google Play's production track reaches the public at once, so it needs sign-off first. */
const needsApproval = (release: ReleaseModel) =>
  release.platform === "android" && release.track === "production" && release.approvalStatus !== "approved";

const lastAppleCheck = new Map<string, number>();

/** Brings a release up to date with its build job and with Apple's processing. */
export async function syncRelease(releaseId: string): Promise<ReleaseModel | null> {
  const release = getRelease(releaseId);
  if (!release) return null;

  const build = release.buildId ? getServerBuild(release.buildId) : null;
  if (release.state === "BUILDING" && build) {
    if (build.status === "success") {
      for (const id of ["build", "sign", "test"]) transitionReleaseStage(releaseId, id, "success", { actor: "Build Engine" });
      const approval = needsApproval(release);
      updateRelease(releaseId, {
        state: approval ? "READY_FOR_REVIEW" : "BUILT",
        currentStageId: approval ? "approve" : "upload",
        artifactPath: build.artifactPath,
        artifactName: build.artifactName,
        artifactSize: build.artifactSize,
        commitSha: build.commitSha,
        iosBundleId: build.bundleId ?? release.iosBundleId,
        errorSummary: undefined,
      });
    } else if (build.status === "failed" || build.status === "blocked" || build.status === "cancelled") {
      const error = build.errorSummary || `Build was ${build.status}`;
      transitionReleaseStage(releaseId, "build", "failed", {
        nextState: build.status === "cancelled" ? "CANCELLED" : "FAILED",
        actor: "Build Engine",
        error,
      });
      updateRelease(releaseId, { errorSummary: error });
    }
  } else if (release.state === "UPLOADING" && !isProcessAlive(release.uploadPid)) {
    const error = "AppFlow was restarted during the upload. Check the store before retrying, because the file may have arrived.";
    transitionReleaseStage(releaseId, "upload", "failed", { nextState: "FAILED", error });
    updateRelease(releaseId, { errorSummary: error });
  } else if (release.platform === "ios" && release.storeProcessingStatus === "processing" && release.iosBundleId) {
    if (Date.now() - (lastAppleCheck.get(releaseId) ?? 0) > 30_000) {
      lastAppleCheck.set(releaseId, Date.now());
      const state = await getAppleBuildState(release.iosBundleId, release.version, release.buildNumber).catch(() => null);
      if (state === "VALID") updateStoreProcessingState(releaseId, "valid");
      else if (state === "FAILED" || state === "INVALID") {
        updateStoreProcessingState(releaseId, "failed", { error: "Apple rejected the build while processing it. Check the email Apple sent you." });
      }
    }
  }
  return getRelease(releaseId);
}

/**
 * Checks whether an identical active or released package already exists (Finding: Release Idempotency).
 * Prevents accidental duplicated releases of the same version/build/commit combination.
 */
export function checkReleaseIdempotency(params: {
  appId: string;
  platform: Platform;
  version: string;
  buildNumber: number;
}): { isDuplicate: boolean; existingRelease?: ReleaseModel } {
  const allReleases = listReleases(params.appId);
  const match = allReleases.find(
    (r) =>
      r.platform === params.platform &&
      r.version === params.version &&
      r.buildNumber === params.buildNumber &&
      r.state !== "FAILED" &&
      r.state !== "CANCELLED"
  );

  return {
    isDuplicate: Boolean(match),
    existingRelease: match,
  };
}

/**
 * Cancels a running release pipeline and terminates any underlying compilation processes.
 */
export function cancelReleasePipeline(
  releaseId: string,
  actor = "System"
): boolean {
  const release = getRelease(releaseId);
  if (!release) return false;

  if (release.buildId && ["queued", "running"].includes(getServerBuild(release.buildId)?.status ?? "")) {
    cancelServerBuild(release.buildId);
  }

  const activeStage = release.stages.find((s) => s.status === "running");
  transitionReleaseStage(releaseId, activeStage?.id ?? release.currentStageId, "failed", {
    nextState: "CANCELLED",
    actor,
    error: "Cancelled by user",
    log: "Release pipeline was cancelled by user request.",
  });

  return true;
}

/**
 * Retries a failed or cancelled release from the last failed stage.
 */
export async function retryReleasePipeline(
  releaseId: string,
  actor = "System"
): Promise<{ success: boolean; error?: string }> {
  const release = getRelease(releaseId);
  if (!release) return { success: false, error: "Release not found" };

  if (release.state !== "FAILED" && release.state !== "CANCELLED") {
    return {
      success: false,
      error: `Cannot retry release in '${release.state}' state. Only FAILED or CANCELLED releases can be retried.`,
    };
  }

  // A finished build is still good when only the upload failed.
  const uploadOnly =
    release.stages.find((s) => s.id === "upload")?.status === "failed" &&
    Boolean(release.artifactPath && fs.existsSync(release.artifactPath));

  const stages = release.stages.map((s) =>
    s.status === "failed" ? { ...s, status: "pending" as const, error: undefined, startedAt: undefined, completedAt: undefined } : s
  );
  updateRelease(releaseId, {
    stages,
    errorSummary: undefined,
    ...(uploadOnly
      ? { state: "BUILT", currentStageId: "upload" }
      : { state: "VALIDATED", currentStageId: "build", buildId: undefined, artifactPath: undefined, artifactName: undefined }),
  });
  appendReleaseAudit(releaseId, {
    actor,
    action: "Retrying Release Pipeline",
    details: uploadOnly ? "Build kept. Ready to upload again." : "Reset failed stages and restarted pipeline execution.",
    fromState: release.state,
    toState: uploadOnly ? "BUILT" : "VALIDATED",
  });

  return uploadOnly ? { success: true } : advanceReleaseToBuild(releaseId, actor);
}

/**
 * Handles asynchronous store processing status updates (e.g. Google Play or TestFlight ingestion).
 */
export function updateStoreProcessingState(
  releaseId: string,
  status: "processing" | "valid" | "failed",
  details?: { error?: string; internalTestingUrl?: string; publicUrl?: string }
): ReleaseModel | null {
  const release = getRelease(releaseId);
  if (!release) return null;

  if (status === "processing") {
    transitionReleaseStage(releaseId, "process", "running", {
      nextState: "PROCESSING",
      log: "Binary package uploaded. Waiting for store automated validation and processing...",
    });
    updateRelease(releaseId, { storeProcessingStatus: "processing" });
  } else if (status === "valid") {
    transitionReleaseStage(releaseId, "process", "success", {
      log: "The store accepted the build.",
    });

    if (release.track === "production") {
      transitionReleaseStage(releaseId, "testing-track", "skipped");
      transitionReleaseStage(releaseId, "production", "success", {
        nextState: "RELEASED",
        log: "Published to the production track. Google may review it before users see it.",
      });
    } else if (release.track === "app-store") {
      transitionReleaseStage(releaseId, "testing-track", "skipped");
      transitionReleaseStage(releaseId, "review", "running", {
        nextState: "READY_FOR_REVIEW",
        log: "Build is in App Store Connect. Select it for this version and submit it for review there.",
      });
    } else {
      transitionReleaseStage(releaseId, "testing-track", "success", {
        nextState: "READY_FOR_TESTING",
        log: "Release is live on testing track.",
      });
    }

    updateRelease(releaseId, {
      storeProcessingStatus: "valid",
      ...(details ? { storeLinks: { internalTestingUrl: details.internalTestingUrl, publicUrl: details.publicUrl } } : {}),
    });
  } else if (status === "failed") {
    transitionReleaseStage(releaseId, "process", "failed", {
      nextState: "FAILED",
      error: details?.error || "Store processing rejected the binary package.",
    });
    updateRelease(releaseId, {
      storeProcessingStatus: "failed",
      errorSummary: details?.error,
    });
  }

  return getRelease(releaseId);
}

/**
 * Uploads a release to its store. Succeeds only if the store accepted the file.
 */
export async function executeReleaseUpload(
  releaseId: string,
  actor = "System"
): Promise<{ success: boolean; release?: ReleaseModel | null; error?: string }> {
  const release = await syncRelease(releaseId);
  if (!release) {
    return { success: false, error: `Release ${releaseId} not found.` };
  }
  if (release.state === "CANCELLED" || release.state === "FAILED" || release.state === "BLOCKED") {
    return { success: false, error: `Cannot upload a release in ${release.state} state.` };
  }
  const uploadStatus = release.stages.find((s) => s.id === "upload")?.status;
  if (uploadStatus === "running" || uploadStatus === "success") {
    return { success: false, error: uploadStatus === "running" ? "This release is already uploading." : "This release was already uploaded." };
  }
  const { artifactPath } = release;
  if (!artifactPath || !fs.existsSync(artifactPath)) {
    return { success: false, error: "No compiled artifact found for this release." };
  }
  if (needsApproval(release)) {
    return { success: false, error: "Approve this release first. Uploading to the production track publishes it to everyone." };
  }

  const isIos = release.platform === "ios";
  const store = isIos ? "App Store Connect" : "Google Play";
  transitionReleaseStage(releaseId, "upload", "running", {
    nextState: "UPLOADING",
    actor,
    log: `Uploading ${release.artifactName} to ${store}...`,
  });
  updateRelease(releaseId, { uploadPid: process.pid });

  try {
    if (isIos) {
      await uploadIpa(artifactPath);
    } else {
      if (!isGooglePlayConfigured()) {
        throw new Error("Google Play is not connected. Add its service account key on the Credentials page.");
      }
      if (!release.androidPackage) {
        throw new Error("This release has no package name. Re-analyze the app's repository, then start a new release.");
      }
      const result = await publishBundle({
        packageName: release.androidPackage,
        track: release.track,
        bundleBuffer: fs.readFileSync(artifactPath),
        releaseNotes: `Version ${release.version}`,
      });
      appendReleaseStageLog(releaseId, "upload", `Google Play accepted version code ${result.versionCode} on the ${result.track} track.`);
    }
  } catch (err: unknown) {
    const error = `${store} upload failed: ${err instanceof Error ? err.message : String(err)}`;
    transitionReleaseStage(releaseId, "upload", "failed", { nextState: "FAILED", actor, error });
    updateRelease(releaseId, { errorSummary: error });
    return { success: false, error };
  }

  transitionReleaseStage(releaseId, "upload", "success", { actor, log: `${store} accepted the upload.` });
  updateRelease(releaseId, { currentStageId: "process" });

  if (isIos) {
    // Apple keeps processing after the upload; syncRelease finishes this stage.
    updateStoreProcessingState(releaseId, "processing");
    updateRelease(releaseId, { storeLinks: { consoleUrl: "https://appstoreconnect.apple.com/apps" } });
  } else {
    const isProduction = release.track === "production";
    updateStoreProcessingState(releaseId, "valid", {
      internalTestingUrl: isProduction ? undefined : `https://play.google.com/apps/testing/${release.androidPackage}`,
      publicUrl: isProduction ? `https://play.google.com/store/apps/details?id=${release.androidPackage}` : undefined,
    });
  }
  return { success: true, release: getRelease(releaseId) };
}

/**
 * Evaluates and records QA/Release Manager sign-off on a release candidate.
 */
export function recordReleaseApproval(
  releaseId: string,
  input: {
    decision: "approved" | "rejected";
    notes?: string;
    actor: string;
    role?: TeamRole;
  }
): { success: boolean; release?: ReleaseModel | null; error?: string } {
  const release = getRelease(releaseId);
  if (!release) {
    return { success: false, error: `Release ${releaseId} not found.` };
  }

  // Check RBAC permissions if role is supplied
  if (input.role && !hasPermission(input.role, "approve_release")) {
    return {
      success: false,
      error: `Role '${input.role}' is not authorized to approve releases. QA, Release Manager, Admin, or Owner role required.`,
    };
  }

  if (input.decision === "approved") {
    transitionReleaseStage(releaseId, "approve", "success", {
      actor: input.actor,
      log: `Release approved by ${input.actor} (${input.role || "Approver"}). Notes: ${input.notes || "Ready for distribution"}`,
    });

    updateRelease(releaseId, {
      approvalStatus: "approved",
      ...(release.artifactPath && needsApproval(release) ? { state: "APPROVED", currentStageId: "upload" } : {}),
    });

    return { success: true, release: getRelease(releaseId) };
  } else {
    transitionReleaseStage(releaseId, "approve", "failed", {
      nextState: "BLOCKED",
      actor: input.actor,
      error: input.notes || "Release rejected during sign-off review.",
    });

    updateRelease(releaseId, {
      approvalStatus: "rejected",
      errorSummary: input.notes || "Release approval rejected.",
    });

    return { success: true, release: getRelease(releaseId) };
  }
}

