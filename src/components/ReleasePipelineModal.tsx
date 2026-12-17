"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import { updateApp } from "@/lib/storage/apps";
import { createVersionPlan } from "@/lib/release/versioning";
import type { AppRecord, Platform, ReleaseTrack, VersionIncrementType } from "@/lib/types";
import { Layers, ArrowRight, X, Shield, GitCommit, Sparkles } from "lucide-react";

interface ReleasePipelineModalProps {
  isOpen: boolean;
  onClose: () => void;
  app: AppRecord;
}

export function ReleasePipelineModal({
  isOpen,
  onClose,
  app,
}: ReleasePipelineModalProps) {
  const router = useRouter();
  const [platform, setPlatform] = useState<Platform>("android");
  const [track, setTrack] = useState<ReleaseTrack>("internal-testing");
  const [incrementType, setIncrementType] = useState<VersionIncrementType>("patch");
  const [manualVersion, setManualVersion] = useState(app.version || "1.0.0");
  const [manualBuildNumber, setManualBuildNumber] = useState(
    platform === "ios" ? (app.iosBuildNumber || 1) : app.androidBuildNumber
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currentBuildNumber =
    platform === "ios" ? (app.iosBuildNumber || 1) : app.androidBuildNumber;

  const versionPlan = useMemo(() => {
    return createVersionPlan(
      app.version || "1.0.0",
      currentBuildNumber,
      incrementType,
      manualVersion,
      manualBuildNumber
    );
  }, [app.version, currentBuildNumber, incrementType, manualVersion, manualBuildNumber]);

  if (!isOpen) return null;

  async function handleCreateRelease() {
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/releases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appId: app.id,
          appName: app.name,
          repositoryId: app.repositoryId,
          platform,
          track: platform === "ios" && track === "internal-testing" ? "testflight" : track,
          version: versionPlan.nextVersion,
          buildNumber: versionPlan.nextBuildNumber,
          androidPackage: app.androidPackage,
          iosBundleId: app.iosBundleId,
          projectPath: app.analysis?.projectPath,
          branch: app.analysis?.branch,
          actor: "Team Member",
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to initiate release pipeline");
      }

      // The next release must start from these numbers; stores reject reused ones.
      updateApp(app.id, {
        version: versionPlan.nextVersion,
        ...(platform === "ios"
          ? { iosBuildNumber: versionPlan.nextBuildNumber }
          : { androidBuildNumber: versionPlan.nextBuildNumber }),
      });
      onClose();
      router.push(`/releases/${data.release.id}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 dark:bg-black/80 backdrop-blur-md">
      <div className="border border-slate-200 dark:border-[#222734] bg-white dark:bg-[#12151c] w-full max-w-lg shadow-2xl rounded-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-[#222734]">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#0071E3]" />
            <h2 className="text-[16px] font-bold text-slate-900 dark:text-slate-100 font-sans">
              Start Orchestrated Release Pipeline
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-[#181c26] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4 text-xs">
          {error && (
            <div className="p-3.5 border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 font-mono rounded-xl">
              {error}
            </div>
          )}

          {/* Platform Selector */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
              Target Platform
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setPlatform("android");
                  setTrack("internal-testing");
                }}
                className={`p-3 border rounded-xl text-center font-bold text-[13px] transition-all cursor-pointer ${
                  platform === "android"
                    ? "border-[#00C853] bg-emerald-50/80 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 ring-2 ring-emerald-500/20"
                    : "border-slate-200 dark:border-[#262c3b] bg-slate-50/50 dark:bg-[#141722]/50 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-[#323a4d]"
                }`}
              >
                Android (Google Play)
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlatform("ios");
                  setTrack("testflight");
                }}
                className={`p-3 border rounded-xl text-center font-bold text-[13px] transition-all cursor-pointer ${
                  platform === "ios"
                    ? "border-[#0071E3] bg-blue-50/80 dark:bg-blue-950/30 text-blue-800 dark:text-blue-300 ring-2 ring-blue-500/20"
                    : "border-slate-200 dark:border-[#262c3b] bg-slate-50/50 dark:bg-[#141722]/50 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-[#323a4d]"
                }`}
              >
                iOS (TestFlight / App Store)
              </button>
            </div>
          </div>

          {/* Target Track */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
              Distribution Track
            </label>
            <select
              value={track}
              onChange={(e) => setTrack(e.target.value as ReleaseTrack)}
              className="w-full p-2.5 border border-slate-200 dark:border-[#262c3b] bg-slate-50 dark:bg-[#141722] rounded-xl text-slate-900 dark:text-slate-100 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            >
              {platform === "android" ? (
                <>
                  <option value="internal-testing">Internal Testing (Google Play)</option>
                  <option value="closed-testing">Closed Alpha / Beta Track</option>
                  <option value="production">Production Public Release</option>
                </>
              ) : (
                <>
                  <option value="testflight">TestFlight (App Store Connect Beta)</option>
                  <option value="app-store">App Store Production Release</option>
                </>
              )}
            </select>
          </div>

          {/* Version Increment Strategy */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
              Version Increment Strategy
            </label>
            <div className="grid grid-cols-4 gap-2 font-mono text-[11.5px]">
              {(["patch", "minor", "major", "build-only"] as VersionIncrementType[]).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setIncrementType(type)}
                  className={`p-2 border rounded-xl text-center capitalize transition-all cursor-pointer ${
                    incrementType === type
                      ? "border-[#0071E3] bg-blue-50/80 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-bold ring-2 ring-blue-500/20"
                      : "border-slate-200 dark:border-[#262c3b] bg-slate-50/50 dark:bg-[#141722]/50 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-[#323a4d]"
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          {/* Version Preview Card */}
          <div className="border border-slate-200 dark:border-[#222734] bg-slate-50/70 dark:bg-[#181c26] p-3.5 rounded-xl">
            <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 uppercase mb-2 flex items-center justify-between">
              <span>Version Resolution</span>
              <Sparkles className="w-3.5 h-3.5 text-[#0071E3]" />
            </div>

            <div className="flex items-center justify-between font-mono text-xs">
              <div>
                <span className="text-slate-400 dark:text-slate-500 text-[10px] block font-sans">Current</span>
                <span className="text-slate-600 dark:text-slate-400 font-semibold">
                  v{app.version || "1.0.0"} (#{currentBuildNumber})
                </span>
              </div>

              <ArrowRight className="w-4 h-4 text-slate-400 dark:text-slate-600 mx-2" />

              <div className="text-right">
                <span className="text-[#0071E3] dark:text-blue-400 text-[10px] block font-bold font-sans">Next Release</span>
                <span className="text-[#0071E3] dark:text-blue-400 font-bold">
                  v{versionPlan.nextVersion} (#{versionPlan.nextBuildNumber})
                </span>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-2 pt-2 border-t border-slate-200 dark:border-[#222734]">
              {versionPlan.rationale}
            </p>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2.5 p-4 border-t border-slate-100 dark:border-[#222734] bg-slate-50/50 dark:bg-[#141722]/60">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleCreateRelease}
            disabled={submitting}
          >
            {submitting ? "Initializing Pipeline..." : "Create & Launch Pipeline"}
          </Button>
        </div>
      </div>
    </div>
  );
}
