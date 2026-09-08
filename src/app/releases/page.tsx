"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { EmptyState, Button } from "@/components/ui";
import { getApps } from "@/lib/storage/apps";
import type { ReleaseModel, AppRecord, ReleaseTrack } from "@/lib/types";
import {
  ShieldCheck,
  ArrowUpRight,
  FlaskConical,
  Layers,
  ChevronRight,
  Plus,
  RefreshCw,
} from "lucide-react";

export default function ReleasesPage() {
  const [orchestratedReleases, setOrchestratedReleases] = useState<ReleaseModel[]>([]);
  const [apps, setApps] = useState<AppRecord[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadReleases() {
    try {
      setApps(getApps());
      const res = await fetch("/api/releases");
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.releases)) {
          setOrchestratedReleases(data.releases);
        }
      }
    } catch (err) {
      console.error("Failed to load releases:", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReleases();
    const interval = setInterval(loadReleases, 5000);
    return () => clearInterval(interval);
  }, []);

  const appName = (appId: string, fallbackName?: string) =>
    apps.find((a) => a.id === appId)?.name ?? fallbackName ?? appId;

  const trackStyles: Record<string, { label: string; style: string }> = {
    "internal-testing": {
      label: "Internal Testing",
      style: "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800",
    },
    "closed-testing": {
      label: "Closed (Alpha)",
      style: "bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800",
    },
    production: {
      label: "Production",
      style: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
    },
    testflight: {
      label: "TestFlight",
      style: "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800",
    },
    "app-store": {
      label: "App Store",
      style: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
    },
  };

  const stateColors: Record<string, string> = {
    CREATED: "bg-slate-100 dark:bg-[#181c26] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-[#262c3b]",
    ANALYZING: "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800",
    VALIDATED: "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800",
    BUILDING: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800 animate-pulse",
    BUILT: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
    SIGNED: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
    TESTED: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
    READY_FOR_TESTING: "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800",
    TESTING: "bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800",
    READY_FOR_REVIEW: "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800",
    APPROVED: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
    RELEASED: "bg-emerald-600 text-white font-bold",
    FAILED: "bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-500/30",
    BLOCKED: "bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-500/30",
    CANCELLED: "bg-slate-100 dark:bg-[#181c26] text-slate-500 dark:text-slate-400 border-slate-200 dark:border-[#262c3b]",
  };

  return (
    <PageShell
      title="Release Pipelines"
      description="Centrally managed, multi-stage release orchestrator for Android (Google Play) and iOS (TestFlight / App Store)."
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            onClick={loadReleases}
            className="text-xs h-8"
            disabled={loading}
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Link href="/apps">
            <Button variant="primary" className="text-xs h-8">
              <Plus className="w-3.5 h-3.5 mr-1.5" />
              New Release from App
            </Button>
          </Link>
        </div>
      }
    >
      {loading && orchestratedReleases.length === 0 ? (
        <div className="p-12 text-center text-slate-500 dark:text-slate-400 text-xs flex items-center justify-center">
          <RefreshCw className="w-4 h-4 animate-spin mr-2" />
          Loading releases...
        </div>
      ) : orchestratedReleases.length === 0 ? (
        <EmptyState
          title="No orchestrated releases recorded yet"
          description="Navigate to an application and click 'Start Release Pipeline' to orchestrate your first release through testing and store tracks."
        />
      ) : (
        <div className="light-card divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
          {orchestratedReleases.map((r) => {
            const trackInfo = trackStyles[r.track] || {
              label: r.track,
              style: "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700",
            };

            const completedStages = r.stages.filter((s) => s.status === "success").length;
            const progressPct = Math.round((completedStages / r.stages.length) * 100);

            return (
              <Link
                key={r.id}
                href={`/releases/${r.id}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between px-6 py-4 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors border-l-4 border-l-[#0071E3] group gap-3"
              >
                <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 group-hover:text-[#0071E3] transition-colors shrink-0">
                    <Layers className="w-4 h-4" />
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[14px] font-bold text-slate-900 dark:text-slate-100 group-hover:text-[#0071E3] font-sans transition-colors flex items-center gap-1">
                        {appName(r.appId, r.appName)}
                        <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </span>
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 border rounded-md uppercase font-semibold ${trackInfo.style}`}
                      >
                        {trackInfo.label}
                      </span>
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 border rounded-md uppercase font-semibold ${
                          stateColors[r.state] || "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                        }`}
                      >
                        {r.state}
                      </span>
                    </div>

                    <div className="text-[12px] text-slate-500 dark:text-slate-400 font-mono flex items-center gap-2 mt-1 flex-wrap">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">v{r.version} (Build #{r.buildNumber})</span>
                      <span>·</span>
                      <span className="uppercase text-slate-400 dark:text-slate-500 font-bold">{r.platform}</span>
                      <span>·</span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {completedStages}/{r.stages.length} stages complete ({progressPct}%)
                      </span>
                      {r.commitSha && (
                        <>
                          <span>·</span>
                          <span className="text-blue-600 dark:text-blue-400">Commit: {r.commitSha}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 self-end sm:self-center shrink-0">
                  <div className="text-right hidden sm:block">
                    <div className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                      {new Date(r.createdAt).toLocaleString()}
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                      Stage: {r.currentStageId}
                    </div>
                  </div>

                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200 group-hover:translate-x-0.5 transition-all" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </PageShell>
  );
}
