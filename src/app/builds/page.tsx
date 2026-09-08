"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { EmptyState, BuildStatusBadge } from "@/components/ui";
import { getBuilds, createBuild, updateBuild } from "@/lib/storage/builds";
import { getApps } from "@/lib/storage/apps";
import type { BuildRecord, AppRecord } from "@/lib/types";
import { BuildConsole } from "@/components/BuildConsole";
import { Terminal, Download, ShieldCheck } from "lucide-react";

export default function BuildsPage() {
  const [builds, setBuilds] = useState<BuildRecord[]>([]);
  const [apps, setApps] = useState<AppRecord[]>([]);
  const [consoleBuildId, setConsoleBuildId] = useState<string | null>(null);

  function refresh() {
    setBuilds(getBuilds());
    setApps(getApps());
  }

  useEffect(() => {
    refresh();

    // Sync server builds
    async function syncServer() {
      try {
        const res = await fetch("/api/builds");
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data.builds)) {
          interface ServerBuildListItem {
            id: string;
            appId: string;
            platform: "android" | "ios";
            status: "running" | "success" | "failed" | "cancelled" | "blocked";
            version: string;
            buildNumber: number;
            startedAt: string;
            completedAt?: string;
            durationMs?: number;
            artifactPath?: string;
            artifactName?: string;
            artifactSize?: number;
            googlePlayPublishStatus?: "success" | "failed" | "simulated";
            googlePlayPublishedTrack?: string;
          }
          data.builds.forEach((sb: ServerBuildListItem) => {
            const existing = getBuilds().find((b) => b.id === sb.id);
            if (!existing) {
              createBuild({
                id: sb.id,
                appId: sb.appId,
                platform: sb.platform,
                status: sb.status,
                version: sb.version,
                buildNumber: sb.buildNumber,
                startedAt: sb.startedAt,
                completedAt: sb.completedAt,
                durationMs: sb.durationMs,
                artifactPath: sb.artifactPath,
                artifactName: sb.artifactName,
                artifactSize: sb.artifactSize,
                googlePlayPublishStatus: sb.googlePlayPublishStatus,
                googlePlayPublishedTrack: sb.googlePlayPublishedTrack,
              });
            } else {
              updateBuild(sb.id, {
                status: sb.status,
                completedAt: sb.completedAt,
                durationMs: sb.durationMs,
                artifactPath: sb.artifactPath,
                artifactName: sb.artifactName,
                artifactSize: sb.artifactSize,
                googlePlayPublishStatus: sb.googlePlayPublishStatus,
                googlePlayPublishedTrack: sb.googlePlayPublishedTrack,
              });
            }
          });
          refresh();
        }
      } catch {}
    }

    syncServer();
  }, []);

  const appName = (appId: string) =>
    apps.find((a) => a.id === appId)?.name ?? appId;

  return (
    <PageShell
      title="Builds"
      description="Every build recorded across all applications, newest first."
    >
      {builds.length === 0 ? (
        <EmptyState
          title="No builds yet"
          description="Start a build from an application page to see it appear here."
        />
      ) : (
        <div className="light-card divide-y divide-slate-100 dark:divide-[#222734] overflow-hidden">
          {builds.map((b) => (
            <div
              key={b.id}
              className="flex items-center justify-between px-6 py-4 hover:bg-slate-50/80 dark:hover:bg-[#181c26]/60 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0 pr-4">
                <span className={`mono font-bold uppercase text-[11px] px-2 py-0.5 rounded-md shrink-0 ${
                  b.platform === "ios"
                    ? "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800"
                    : "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                }`}>
                  {b.platform}
                </span>
                <div className="min-w-0">
                  <Link
                    href={`/apps/${b.appId}`}
                    className="text-[13.5px] text-slate-900 dark:text-slate-100 hover:text-[#0071E3] font-bold font-sans transition-colors truncate block"
                  >
                    {appName(b.appId)}
                  </Link>
                  <div className="text-[11.5px] text-slate-500 dark:text-slate-400 mono flex items-center gap-2 mt-0.5 flex-wrap">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">v{b.version} ({b.buildNumber})</span>
                    <span>·</span>
                    <span>{b.id.slice(0, 16)}</span>
                    {b.commitSha && (
                      <span className="text-blue-600 dark:text-blue-400">· {b.commitSha}</span>
                    )}
                    {b.durationMs && (
                      <span>· {(b.durationMs / 1000).toFixed(1)}s</span>
                    )}
                    {b.isDemoArtifact && (
                      <span className="text-amber-600 dark:text-amber-400 font-sans italic">· (demo mode)</span>
                    )}
                    {b.googlePlayPublishStatus === "success" && (
                      <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-sans font-medium">
                        · <ShieldCheck className="w-3 h-3" /> Published ({b.googlePlayPublishedTrack || "internal"})
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <BuildStatusBadge status={b.status} />

                {/* Download artifact */}
                {b.status === "success" && (
                  <a
                    href={`/api/builds/${b.id}/artifact`}
                    download
                    className="p-2 text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 border border-slate-200 dark:border-[#262c3b] bg-white dark:bg-[#141722] hover:border-blue-400 rounded-lg transition-colors"
                    title="Download bundle package"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </a>
                )}

                {/* Open Console */}
                <button
                  onClick={() => setConsoleBuildId(b.id)}
                  className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border border-slate-200 dark:border-[#262c3b] bg-white dark:bg-[#141722] hover:border-slate-400 rounded-lg transition-colors cursor-pointer"
                  title="View console logs"
                >
                  <Terminal className="w-3.5 h-3.5" />
                </button>

                <span className="text-[11.5px] text-slate-400 dark:text-slate-500 mono hidden md:inline">
                  {new Date(b.startedAt).toLocaleString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {consoleBuildId && (
        <BuildConsole
          buildId={consoleBuildId}
          isOpen={Boolean(consoleBuildId)}
          onClose={() => setConsoleBuildId(null)}
        />
      )}
    </PageShell>
  );
}
