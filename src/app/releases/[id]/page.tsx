"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui";
import type { ReleaseModel, ReleaseStage } from "@/lib/types";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  Shield,
  Download,
  Terminal,
  ArrowUpRight,
  RefreshCw,
  Play,
  FileCode,
  GitCommit,
  User,
  Calendar,
  Layers,
  UploadCloud,
  ThumbsUp,
  ThumbsDown,
} from "lucide-react";

export default function ReleaseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [release, setRelease] = useState<ReleaseModel | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [advancing, setAdvancing] = useState(false);
  const [selectedStageId, setSelectedStageId] = useState<string | null>(null);
  const [recoveryRec, setRecoveryRec] = useState<{
    severity: string;
    suggestedAction: string;
    remediationSteps: string[];
    previousStableRelease?: {
      version: string;
      buildNumber: number;
      artifactName?: string;
    };
  } | null>(null);

  async function fetchRelease() {
    try {
      const res = await fetch(`/api/releases/${id}`);
      if (!res.ok) {
        if (res.status === 404) {
          setError("Release record not found.");
        } else {
          setError(`Server returned status ${res.status}`);
        }
        return;
      }
      const data = await res.json();
      if (data.release) {
        setRelease(data.release);
        if (!selectedStageId) {
          setSelectedStageId(data.release.currentStageId || "build");
        }
        if (data.release.state === "FAILED" || data.release.state === "BLOCKED") {
          fetch(`/api/releases/${id}/recovery`)
            .then((r) => r.json())
            .then(setRecoveryRec)
            .catch(() => {});
        }
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchRelease();
    const interval = setInterval(() => {
      fetchRelease();
    }, 4000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function handleAdvanceToBuild() {
    if (!release) return;
    setAdvancing(true);
    try {
      const res = await fetch(`/api/releases/${id}/transition`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "advance-to-build", actor: "Team Member" }),
      });
      if (res.ok) {
        await fetchRelease();
      } else {
        const d = await res.json();
        alert(d.error || "Failed to trigger build");
      }
    } finally {
      setAdvancing(false);
    }
  }

  async function handleCancelRelease() {
    if (!confirm("Are you sure you want to cancel this active release pipeline?")) return;
    try {
      const res = await fetch(`/api/releases/${id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ actor: "Team Member" }),
      });
      if (res.ok) {
        await fetchRelease();
      }
    } catch {}
  }

  const [uploading, setUploading] = useState(false);
  const [approving, setApproving] = useState(false);

  async function handleStoreUpload() {
    setUploading(true);
    try {
      const res = await fetch(`/api/releases/${id}/upload`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ actor: "Release Manager" }),
      });
      if (res.ok) {
        await fetchRelease();
      } else {
        const d = await res.json();
        alert(d.error || "Failed to upload release to store");
      }
    } catch {
      alert("Network error during store upload");
    } finally {
      setUploading(false);
    }
  }

  async function handleApproveRelease(decision: "approved" | "rejected") {
    const notes = prompt(
      decision === "approved"
        ? "Enter optional approval sign-off notes:"
        : "Enter reason for rejection:"
    );
    if (decision === "rejected" && notes === null) return;
    setApproving(true);
    try {
      const res = await fetch(`/api/releases/${id}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          notes: notes || undefined,
          actor: "QA Lead",
          role: "qa",
        }),
      });
      if (res.ok) {
        await fetchRelease();
      } else {
        const d = await res.json();
        alert(d.error || "Approval failed");
      }
    } catch {
      alert("Network error during approval");
    } finally {
      setApproving(false);
    }
  }

  async function handleRetryRelease() {
    try {
      const res = await fetch(`/api/releases/${id}/retry`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ actor: "Team Member" }),
      });
      if (res.ok) {
        await fetchRelease();
      } else {
        const d = await res.json();
        alert(d.error || "Failed to retry release pipeline");
      }
    } catch {}
  }

  if (loading) {
    return (
      <PageShell title="Release Pipeline" description="Loading release details...">
        <div className="flex items-center justify-center p-12 text-slate-500 dark:text-slate-400 text-sm font-medium">
          <RefreshCw className="w-5 h-5 animate-spin mr-2 text-[#0071E3]" />
          Loading orchestrated release...
        </div>
      </PageShell>
    );
  }

  if (error || !release) {
    return (
      <PageShell title="Release Pipeline" description="Release could not be loaded">
        <div className="light-card p-8 text-center space-y-4">
          <p className="text-rose-500 font-semibold text-[14px]">{error || "Release not found"}</p>
          <Link href="/releases">
            <Button variant="secondary">Back to Releases</Button>
          </Link>
        </div>
      </PageShell>
    );
  }

  const selectedStage =
    release.stages.find((s) => s.id === selectedStageId) || release.stages[0];

  const stateColors: Record<string, string> = {
    CREATED: "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700",
    ANALYZING: "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800",
    VALIDATED: "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800",
    BUILDING: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800 animate-pulse",
    BUILT: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
    SIGNED: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
    TESTED: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
    READY_FOR_TESTING: "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800",
    TESTING: "bg-purple-50 dark:purple-950/40 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800",
    READY_FOR_REVIEW: "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800",
    APPROVED: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
    RELEASED: "bg-[#00C853] text-white font-bold",
    FAILED: "bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-500/30",
    BLOCKED: "bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-500/30",
    CANCELLED: "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700",
  };

  const stageIcon = (status: ReleaseStage["status"]) => {
    switch (status) {
      case "success":
        return <CheckCircle2 className="w-4 h-4 text-[#00C853]" />;
      case "running":
        return <RefreshCw className="w-4 h-4 text-amber-500 animate-spin" />;
      case "failed":
        return <XCircle className="w-4 h-4 text-rose-500" />;
      case "blocked":
      case "warning":
        return <AlertTriangle className="w-4 h-4 text-amber-500" />;
      default:
        return <div className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-700" />;
    }
  };

  const completedStages = release.stages.filter((s) => s.status === "success").length;
  const progressPct = Math.round((completedStages / release.stages.length) * 100);

  return (
    <PageShell
      title={`Release v${release.version}`}
      description={`Orchestrated pipeline for ${release.appName} (${release.platform.toUpperCase()})`}
      actions={
        <div className="flex items-center gap-2">
          <Link href="/releases">
            <Button variant="secondary" className="text-xs h-8">
              <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
              All Releases
            </Button>
          </Link>
          {release.state === "CREATED" && (
            <Button
              variant="primary"
              onClick={handleAdvanceToBuild}
              disabled={advancing}
              className="text-xs h-8"
            >
              <Play className="w-3.5 h-3.5 mr-1.5" />
              {advancing ? "Triggering..." : "Start Pipeline & Build"}
            </Button>
          )}
          {(release.state === "BUILDING" || release.state === "ANALYZING") && (
            <Button
              variant="danger"
              onClick={handleCancelRelease}
              className="text-xs h-8 bg-rose-500/10 border-rose-500/30 text-rose-500 hover:bg-rose-500/20"
            >
              <XCircle className="w-3.5 h-3.5 mr-1.5" />
              Cancel Release
            </Button>
          )}
          {(release.state === "FAILED" || release.state === "CANCELLED") && (
            <Button
              variant="primary"
              onClick={handleRetryRelease}
              className="text-xs h-8 bg-amber-500 text-white hover:bg-amber-600"
            >
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
              Retry Pipeline
            </Button>
          )}
          {release.buildId && (
            <Link href={`/apps/${release.appId}?openConsole=${release.buildId}`}>
              <Button variant="secondary" className="text-xs h-8">
                <Terminal className="w-3.5 h-3.5 mr-1.5" />
                Build Console
              </Button>
            </Link>
          )}
          {release.artifactPath &&
            release.stages.find((s) => s.id === "upload")?.status !== "success" &&
            release.state !== "FAILED" &&
            release.state !== "CANCELLED" && (
              <Button
                variant="primary"
                onClick={handleStoreUpload}
                disabled={uploading}
                className="text-xs h-8 bg-indigo-600 hover:bg-indigo-500 text-white"
              >
                <UploadCloud className="w-3.5 h-3.5 mr-1.5" />
                {uploading ? "Uploading..." : "Upload to Store"}
              </Button>
            )}
          {(release.state === "READY_FOR_REVIEW" ||
            release.currentStageId === "approve" ||
            release.stages.find((s) => s.id === "approve")?.status === "running") && (
            <>
              <Button
                variant="primary"
                onClick={() => handleApproveRelease("approved")}
                disabled={approving}
                className="text-xs h-8 bg-emerald-600 hover:bg-emerald-500 text-white"
              >
                <ThumbsUp className="w-3.5 h-3.5 mr-1.5" />
                {approving ? "Approving..." : "Approve Release"}
              </Button>
              <Button
                variant="danger"
                onClick={() => handleApproveRelease("rejected")}
                disabled={approving}
                className="text-xs h-8 bg-red-600/20 border-red-500/30 text-red-400 hover:bg-red-600/30"
              >
                <ThumbsDown className="w-3.5 h-3.5 mr-1.5" />
                Reject
              </Button>
            </>
          )}
        </div>
      }
    >
      {/* ── Metadata Header Bar ────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="light-card p-4">
          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono uppercase">State Machine</div>
          <div className="flex items-center gap-2 mt-2">
            <span
              className={`text-[11px] font-mono px-2.5 py-0.5 border rounded-md uppercase font-semibold ${
                stateColors[release.state] || "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
              }`}
            >
              {release.state}
            </span>
          </div>
        </div>

        <div className="light-card p-4">
          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono uppercase">Platform & Track</div>
          <div className="text-[13px] font-medium text-slate-900 dark:text-slate-100 mt-2 flex items-center gap-1.5">
            <span className="uppercase font-mono text-[11px] px-2 py-0.5 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 rounded-md font-bold">
              {release.platform}
            </span>
            <span className="text-slate-400 font-mono text-[11px]">·</span>
            <span className="text-[12.5px] font-semibold">{release.track}</span>
          </div>
        </div>

        <div className="light-card p-4">
          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono uppercase">Version Target</div>
          <div className="text-[13.5px] font-mono font-bold text-slate-900 dark:text-slate-100 mt-2">
            v{release.version} (Build #{release.buildNumber})
          </div>
        </div>

        <div className="light-card p-4">
          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono uppercase">Pipeline Progress</div>
          <div className="text-[13px] font-mono font-bold text-slate-900 dark:text-slate-100 mt-2 flex items-center gap-2">
            <span>{progressPct}%</span>
            <div className="flex-1 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#00C853] transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── Rollback & Recovery Recommendation Banner ─────────────────── */}
      {recoveryRec && (release.state === "FAILED" || release.state === "BLOCKED") && (
        <div className="border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 rounded-2xl p-5 mb-6 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              <h3 className="text-xs font-bold text-rose-800 dark:text-rose-300">
                Automated Recovery & Rollback Advice
              </h3>
              <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-500/30 font-bold">
                {recoveryRec.severity}
              </span>
            </div>
            {recoveryRec.previousStableRelease && (
              <span className="text-[11px] font-mono text-slate-600 dark:text-slate-400">
                Fallback: v{recoveryRec.previousStableRelease.version} (#{recoveryRec.previousStableRelease.buildNumber})
              </span>
            )}
          </div>

          <p className="text-xs text-rose-950 dark:text-zinc-300 font-medium">
            {recoveryRec.suggestedAction}
          </p>

          <div className="space-y-1">
            <div className="text-[11px] font-mono text-rose-800 dark:text-zinc-400">Recommended Steps:</div>
            <ul className="list-disc list-inside text-xs text-rose-700 dark:text-zinc-400 space-y-0.5">
              {recoveryRec.remediationSteps.map((step, idx) => (
                <li key={idx}>{step}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* ── Visual Release Pipeline (11 Stages) ─────────────────────────── */}
      <div className="light-card p-6 mb-6">
        <div className="text-[12px] font-mono text-slate-500 dark:text-slate-400 uppercase mb-3 flex items-center justify-between">
          <span className="font-bold font-sans">Release Pipeline Stages ({completedStages}/{release.stages.length} Completed)</span>
          <span className="text-slate-400 text-[11px]">Click stage for details & logs</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 lg:grid-cols-11 gap-2">
          {release.stages.map((stage, idx) => {
            const isSelected = stage.id === selectedStageId;
            const isCurrent = stage.id === release.currentStageId;

            return (
              <button
                key={stage.id}
                onClick={() => setSelectedStageId(stage.id)}
                className={`text-left p-2.5 border rounded-xl transition-all text-xs flex flex-col justify-between min-h-[90px] cursor-pointer ${
                  isSelected
                    ? "border-blue-500 bg-blue-50/80 dark:bg-blue-950/40 shadow-sm ring-2 ring-blue-500/20"
                    : isCurrent
                    ? "border-amber-500/50 bg-amber-50 dark:bg-amber-950/30"
                    : "border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 hover:border-slate-300 dark:hover:border-slate-700"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500 font-bold">
                      {(idx + 1).toString().padStart(2, "0")}
                    </span>
                    {stageIcon(stage.status)}
                  </div>
                  <div className="text-[11px] font-bold text-slate-900 dark:text-slate-100 line-clamp-2 leading-tight">
                    {stage.name}
                  </div>
                </div>

                <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 uppercase mt-2 font-semibold">
                  {stage.status}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Stage Details & Inspector ─────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Stage Description & Logs (2 Cols) */}
        <div className="lg:col-span-2 light-card p-6">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3.5 mb-4">
            <div className="flex items-center gap-2.5">
              {stageIcon(selectedStage.status)}
              <h3 className="text-[15px] font-bold text-slate-900 dark:text-slate-100 font-sans">{selectedStage.name}</h3>
              <span className="text-[10px] font-mono px-2 py-0.5 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 rounded-md uppercase font-semibold text-slate-600 dark:text-slate-300">
                {selectedStage.status}
              </span>
            </div>
            {selectedStage.durationMs && (
              <span className="text-[11.5px] font-mono text-slate-500 dark:text-slate-400">
                {(selectedStage.durationMs / 1000).toFixed(1)}s
              </span>
            )}
          </div>

          <p className="text-[13px] text-slate-600 dark:text-slate-300 mb-4 leading-relaxed">{selectedStage.description}</p>

          {selectedStage.error && (
            <div className="p-3.5 border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 text-xs font-mono mb-4 rounded-xl">
              <strong>Error:</strong> {selectedStage.error}
            </div>
          )}

          {selectedStage.warnings && selectedStage.warnings.length > 0 && (
            <div className="p-3.5 border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300 text-xs font-mono mb-4 rounded-xl">
              <strong>Warnings:</strong>
              <ul className="list-disc ml-4 mt-1">
                {selectedStage.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="text-[11.5px] font-mono text-slate-500 dark:text-slate-400 uppercase font-bold mb-2">
            Stage Execution Log
          </div>
          <div className="border border-slate-700/60 dark:border-slate-800 bg-[#08090d] p-3.5 font-mono text-[11.5px] text-zinc-300 min-h-[160px] max-h-[260px] overflow-y-auto rounded-xl">
            {selectedStage.logs && selectedStage.logs.length > 0 ? (
              selectedStage.logs.map((log, i) => (
                <div key={i} className="leading-relaxed py-0.5">
                  {log}
                </div>
              ))
            ) : (
              <div className="text-zinc-500 italic py-6 text-center">
                No logs recorded for this stage yet.
              </div>
            )}
          </div>
        </div>

        {/* Git & Artifact Cards (1 Col) */}
        <div className="space-y-4">
          {/* Artifact Card */}
          <div className="light-card p-6">
            <h4 className="text-[12px] font-bold font-sans uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-1.5">
              <FileCode className="w-4 h-4 text-blue-500" />
              Build Artifact
            </h4>

            {release.artifactName ? (
              <div className="space-y-2">
                <div className="text-[13px] font-mono font-bold text-slate-900 dark:text-slate-100 truncate">
                  {release.artifactName}
                </div>
                <div className="text-[11.5px] font-mono text-slate-500 dark:text-slate-400">
                  Size: {((release.artifactSize || 0) / (1024 * 1024)).toFixed(2)} MB
                </div>
                {release.buildId && (
                  <a
                    href={`/api/builds/${release.buildId}/artifact`}
                    download
                    className="inline-flex items-center justify-center w-full px-3 py-2 text-xs font-bold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-900 dark:text-slate-100 transition-colors rounded-xl mt-2 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 mr-1.5 text-[#00C853]" />
                    Download Binary Package
                  </a>
                )}
              </div>
            ) : (
              <div className="text-[12px] text-slate-500 dark:text-slate-400 italic">
                Artifact pending compilation.
              </div>
            )}
          </div>

          {/* Git Commit Card */}
          <div className="light-card p-6">
            <h4 className="text-[12px] font-bold font-sans uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-1.5">
              <GitCommit className="w-4 h-4 text-[#0071E3]" />
              Git Source
            </h4>
            <div className="text-[12.5px] space-y-2 text-slate-600 dark:text-slate-300">
              <div>
                <span className="text-slate-400 dark:text-slate-500">Repo: </span>
                <span className="text-slate-900 dark:text-slate-100 font-mono text-[12px] font-semibold">{release.repositoryId}</span>
              </div>
              <div>
                <span className="text-slate-400 dark:text-slate-500">Branch: </span>
                <span className="text-slate-900 dark:text-slate-100 font-mono text-[12px] font-semibold">{release.branch}</span>
              </div>
              {release.commitSha && (
                <div>
                  <span className="text-slate-400 dark:text-slate-500">Commit: </span>
                  <span className="text-blue-600 dark:text-blue-400 font-mono text-[12px]">{release.commitSha}</span>
                </div>
              )}
              {release.commitAuthor && (
                <div>
                  <span className="text-slate-400 dark:text-slate-500">Author: </span>
                  <span className="text-slate-900 dark:text-slate-100 font-medium">{release.commitAuthor}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Policy & Release Readiness Gates ───────────────────────── */}
      <div className="light-card p-6 mb-6">
        <h3 className="text-[13px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-1.5 font-sans">
          <Shield className="w-4 h-4 text-[#0071E3]" />
          Release Policy & Store Readiness Gates
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="p-3.5 border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 rounded-xl">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 font-mono">1. Development Gate</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 font-bold">
                ALLOWED
              </span>
            </div>
            <div className="text-[12px] text-slate-900 dark:text-slate-100 font-bold">Local Compilation</div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              Source code, build manifests, and local developer toolchain are valid.
            </p>
          </div>

          <div className="p-3.5 border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 rounded-xl">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 font-mono">2. Testing Gate</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 font-bold">
                ALLOWED
              </span>
            </div>
            <div className="text-[12px] text-slate-900 dark:text-slate-100 font-bold">Internal & TestFlight</div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              Verified package identifier and code signing. Eligible for tester distribution.
            </p>
          </div>

          <div className="p-3.5 border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 rounded-xl">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 font-mono">3. Store Submission</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800 font-bold">
                WARNING
              </span>
            </div>
            <div className="text-[12px] text-slate-900 dark:text-slate-100 font-bold">Review Preparation</div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              External beta review requires active Privacy Policy URL and app descriptions.
            </p>
          </div>

          <div className="p-3.5 border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 rounded-xl">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 font-mono">4. Production Gate</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800 font-bold">
                BLOCKED
              </span>
            </div>
            <div className="text-[12px] text-slate-900 dark:text-slate-100 font-bold">Public Store Rollout</div>
            <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1 leading-relaxed font-medium">
              Missing required production information. You may continue with build/testing.
            </p>
          </div>
        </div>
      </div>

      {/* ── Audit Trail ──────────────────────────────────────────────── */}
      <div className="light-card p-6">
        <h3 className="text-[13px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-1.5 font-sans">
          <Clock className="w-4 h-4 text-slate-500" />
          Release Audit History
        </h3>

        <div className="divide-y divide-slate-100 dark:divide-slate-800 -mx-6">
          {release.auditLogs && release.auditLogs.length > 0 ? (
            release.auditLogs.map((audit) => (
              <div
                key={audit.id}
                className="px-6 py-3.5 flex items-center justify-between text-xs hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-800 dark:text-slate-200 font-sans">{audit.action}</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 rounded text-slate-600 dark:text-slate-400 font-semibold">
                      {audit.actor}
                    </span>
                  </div>
                  {audit.details && (
                    <div className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                      {audit.details}
                    </div>
                  )}
                </div>
                <div className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                  {new Date(audit.timestamp).toLocaleTimeString()}
                </div>
              </div>
            ))
          ) : (
            <div className="p-6 text-center text-slate-500 dark:text-slate-400 text-xs">No audit events logged.</div>
          )}
        </div>
      </div>
    </PageShell>
  );
}
