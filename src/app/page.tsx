"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { StatCard, EmptyState, Button } from "@/components/ui";
import { AddApiModal } from "@/components/AddApiModal";
import { getApps } from "@/lib/storage/apps";
import { getBuilds } from "@/lib/storage/builds";
import { getReleases } from "@/lib/storage/releases";
import { getActivity } from "@/lib/storage/activity";
import type { AppRecord, BuildRecord, ReleaseRecord, ActivityEntry } from "@/lib/types";
import {
  Boxes,
  Plus,
  KeyRound,
  ArrowRight,
  Rocket,
  ShieldCheck,
  Smartphone,
  ChevronRight,
} from "lucide-react";
import { GooglePlayIcon, AppStoreIcon, GitHubIcon } from "@/components/Icons";
import { getVaultHeaders } from "@/lib/credentials/client-vault";

export default function DashboardPage() {
  const [apps, setApps] = useState<AppRecord[]>([]);
  const [builds, setBuilds] = useState<BuildRecord[]>([]);
  const [releases, setReleases] = useState<ReleaseRecord[]>([]);
  const [activity, setActivity] = useState<ActivityEntry[]>([]);
  const [apiModalOpen, setApiModalOpen] = useState(false);
  const [apiStatus, setApiStatus] = useState<{
    github: boolean;
    googlePlay: boolean;
    apple: boolean;
  }>({ github: false, googlePlay: false, apple: false });

  useEffect(() => {
    setApps(getApps());
    setBuilds(getBuilds());
    setReleases(getReleases());
    setActivity(getActivity());

    function refreshCreds() {
      fetch("/api/credentials", { headers: getVaultHeaders() })
        .then((r) => r.json())
        .then((data) => {
          if (data?.providers) {
            setApiStatus({
              github: Boolean(data.providers.github?.configured),
              googlePlay: Boolean(
                data.providers.googlePlay?.configured ||
                  data.providers["google-play"]?.configured
              ),
              apple: Boolean(data.providers.apple?.configured),
            });
          }
        })
        .catch(() => {});
    }

    refreshCreds();
    window.addEventListener("appflow-credentials-updated", refreshCreds);
    return () => {
      window.removeEventListener("appflow-credentials-updated", refreshCreds);
    };
  }, []);

  const failedBuilds = builds.filter((b) => b.status === "failed").length;
  const runningBuilds = builds.filter((b) => b.status === "running").length;

  return (
    <PageShell
      title="Dashboard"
      description="Overview of your mobile application builds, releases, and store connections."
      actions={
        <div className="flex items-center gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setApiModalOpen(true)}
          >
            <KeyRound className="w-3.5 h-3.5 text-[#0071E3]" />
            <span>Store Keys</span>
          </Button>
          <Link href="/apps/new">
            <Button variant="primary" size="sm">
              <Plus className="w-3.5 h-3.5" />
              <span>Register App</span>
            </Button>
          </Link>
        </div>
      }
    >
      <AddApiModal
        open={apiModalOpen}
        onClose={() => setApiModalOpen(false)}
        onSuccess={() => {
          fetch("/api/credentials", { headers: getVaultHeaders() })
            .then((r) => r.json())
            .then((data) => {
              if (data?.providers) {
                setApiStatus({
                  github: Boolean(data.providers.github?.configured),
                  googlePlay: Boolean(
                    data.providers.googlePlay?.configured ||
                      data.providers["google-play"]?.configured
                  ),
                  apple: Boolean(data.providers.apple?.configured),
                });
              }
            })
            .catch(() => {});
        }}
      />

      {/* DeployOne Style Hero Header */}
      <div className="light-card p-6 mb-7 relative overflow-hidden bg-gradient-to-r from-white via-white to-blue-50/40 dark:from-[#12151c] dark:via-[#12151c] dark:to-blue-950/25">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/appflow-icon.png?v=3" alt="AppFlow" className="w-6 h-6 rounded-[6px] shadow-xs shrink-0" />
              <span className="badge badge-live font-bold">
                <Rocket className="w-3.5 h-3.5 text-[#00C853]" />
                Automated Mobile Release Engine
              </span>
              <span className="text-[12px] text-slate-400 font-mono hidden sm:inline">•</span>
              <span className="text-[12px] font-semibold text-slate-600 dark:text-slate-300 hidden sm:flex items-center gap-1">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Zero-Exposure KMS Security
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight font-sans">
              Deploy to <span className="text-gradient-play font-extrabold">Google Play</span> &{" "}
              <span className="text-gradient-apple font-extrabold">App Store</span>
            </h2>
            <p className="text-[13.5px] text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
              Automated mobile pipeline: checkout GitHub source code, compile Flutter & native Android AAB bundles, cryptographically sign artifacts, and push to Google Play tracks and Apple TestFlight.
            </p>
          </div>

          {/* Connected Store Accounts Status Chips */}
          <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-center">
            <button
              onClick={() => setApiModalOpen(true)}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-[#262c3b] hover:border-[#0071E3] dark:hover:border-[#0071E3] text-[12.5px] font-semibold text-slate-800 dark:text-slate-200 shadow-xs transition-colors cursor-pointer"
            >
              <GitHubIcon size={16} />
              <span>GitHub API</span>
              <span
                className={`w-2 h-2 rounded-full ${
                  apiStatus.github ? "bg-[#00C853]" : "bg-slate-300 dark:bg-slate-600"
                }`}
              />
            </button>
            <button
              onClick={() => setApiModalOpen(true)}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-[#262c3b] hover:border-[#0071E3] dark:hover:border-[#0071E3] text-[12.5px] font-semibold text-slate-800 dark:text-slate-200 shadow-xs transition-colors cursor-pointer"
            >
              <GooglePlayIcon size={16} />
              <span>Google Play</span>
              <span
                className={`w-2 h-2 rounded-full ${
                  apiStatus.googlePlay ? "bg-[#00C853]" : "bg-slate-300 dark:bg-slate-600"
                }`}
              />
            </button>
            <button
              onClick={() => setApiModalOpen(true)}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-[#181c26] border border-slate-200 dark:border-[#262c3b] hover:border-[#0071E3] dark:hover:border-[#0071E3] text-[12.5px] font-semibold text-slate-800 dark:text-slate-200 shadow-xs transition-colors cursor-pointer"
            >
              <AppStoreIcon size={16} />
              <span>Apple Connect</span>
              <span
                className={`w-2 h-2 rounded-full ${
                  apiStatus.apple ? "bg-[#00C853]" : "bg-slate-300 dark:bg-slate-600"
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Primary Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Applications" value={apps.length} subtext="Connected repositories" />
        <StatCard
          label="Builds"
          value={builds.length}
          tone={runningBuilds > 0 ? "building" : "idle"}
          subtext={runningBuilds > 0 ? `${runningBuilds} building right now` : "Total build jobs"}
        />
        <StatCard label="Releases" value={releases.length} tone="success" subtext="Production & test tracks" />
        <StatCard
          label="Failed Builds"
          value={failedBuilds}
          tone={failedBuilds > 0 ? "danger" : "idle"}
          subtext={failedBuilds > 0 ? "Check build logs" : "Zero errors"}
        />
      </div>

      {/* Applications Section */}
      <section className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Boxes className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            <h2 className="text-[14px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider font-sans">
              Connected Applications
            </h2>
          </div>
          <Link href="/apps" className="text-[13px] font-semibold text-[#0071E3] hover:underline flex items-center gap-1">
            <span>View all apps</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {apps.length === 0 ? (
          <EmptyState
            title="No applications registered yet"
            description="Connect a GitHub mobile repository (Flutter, Native Android, or iOS) to configure automated compilation and store deployments."
            action={
              <Link href="/apps/new">
                <Button variant="primary">
                  <Plus className="w-4 h-4" />
                  <span>Register First Application</span>
                </Button>
              </Link>
            }
          />
        ) : (
          <div className="light-card divide-y divide-slate-100 dark:divide-[#222734] overflow-hidden">
            {apps.slice(0, 5).map((app) => (
              <Link
                key={app.id}
                href={`/apps/${app.id}`}
                className="group flex items-center justify-between px-6 py-4 hover:bg-slate-50/80 dark:hover:bg-[#181c26]/60 transition-colors"
              >
                <div className="min-w-0 pr-4">
                  <div className="text-[14px] font-bold text-slate-900 dark:text-slate-100 group-hover:text-[#0071E3] transition-colors truncate font-sans">
                    {app.name}
                  </div>
                  <div className="flex items-center gap-2.5 mt-1">
                    <span className="text-[12px] text-slate-500 dark:text-slate-400 mono truncate">
                      {app.repositoryId}
                    </span>
                    {(app.androidPackage || app.iosBundleId) && (
                      <span className="badge badge-idle text-[10px] font-mono truncate max-w-[200px]">
                        {app.androidPackage || app.iosBundleId}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <span className="text-[12px] font-bold text-slate-600 dark:text-slate-300 mono bg-slate-100 dark:bg-[#181c26] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-[#262c3b]">
                    v{app.version}
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200 group-hover:translate-x-0.5 transition-all" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Recent Activity Timeline */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[14px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider font-sans">
            Immutable Activity Log
          </h2>
          <Link href="/activity" className="text-[13px] font-semibold text-[#0071E3] hover:underline flex items-center gap-1">
            <span>Full audit history</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {activity.length === 0 ? (
          <div className="p-8 text-center light-card text-[13px] text-slate-500 dark:text-slate-400">
            No pipeline events recorded yet. Run a build to stream events.
          </div>
        ) : (
          <div className="light-card divide-y divide-slate-100 dark:divide-[#222734] overflow-hidden">
            {activity.slice(0, 6).map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between px-6 py-3.5 text-[13px] hover:bg-slate-50/60 dark:hover:bg-[#181c26]/60 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0 pr-4">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      {
                        info: "bg-blue-500",
                        success: "bg-emerald-500",
                        warning: "bg-amber-500",
                        danger: "bg-rose-500",
                      }[entry.severity]
                    }`}
                  />
                  <span className="text-slate-800 dark:text-slate-200 font-medium truncate">{entry.message}</span>
                </div>
                <span className="text-slate-400 mono text-[11.5px] shrink-0 font-medium">
                  {new Date(entry.timestamp).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </PageShell>
  );
}

