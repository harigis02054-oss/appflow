"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { EmptyState, Button, ReadinessBar } from "@/components/ui";
import { getApps } from "@/lib/storage/apps";
import type { AppRecord } from "@/lib/types";
import { Plus, Boxes, ChevronRight } from "lucide-react";

export default function AppsPage() {
  const [apps, setApps] = useState<AppRecord[]>([]);

  useEffect(() => {
    function load() {
      fetch("/api/apps")
        .then((r) => r.json())
        .then((data) => {
          if (Array.isArray(data.apps)) setApps(data.apps);
        })
        .catch(() => {
          setApps(getApps());
        });
    }
    load();
    window.addEventListener("appflow:storage-change", load);
    return () => window.removeEventListener("appflow:storage-change", load);
  }, []);

  return (
    <PageShell
      title="Applications"
      description="Every application AppFlow is tracking, with release readiness and store configurations."
      actions={
        <Link href="/apps/new">
          <Button variant="primary" size="sm">
            <Plus className="w-3.5 h-3.5" />
            <span>Register Application</span>
          </Button>
        </Link>
      }
    >
      {apps.length === 0 ? (
        <EmptyState
          icon={<Boxes className="w-8 h-8" />}
          title="No applications yet"
          description="Connect a GitHub repository to detect its project type and start tracking automated builds and store releases."
          action={
            <Link href="/apps/new">
              <Button variant="primary">
                <Plus className="w-3.5 h-3.5" />
                <span>Add Application</span>
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {apps.map((app) => (
            <Link
              key={app.id}
              href={`/apps/${app.id}`}
              className="light-card p-5 group flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[15px] font-bold text-slate-900 dark:text-slate-100 group-hover:text-[#0071E3] transition-colors font-sans">
                    {app.name}
                  </span>
                  <span className="text-[12px] mono font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
                    v{app.version}
                  </span>
                </div>
                <div className="text-[12px] text-slate-500 dark:text-slate-400 mono mb-4 flex items-center justify-between">
                  <span className="truncate">{app.repositoryId}</span>
                  {(app.androidPackage || app.iosBundleId) && (
                    <span className="badge badge-idle text-[10px] mono">
                      {app.androidPackage || app.iosBundleId}
                    </span>
                  )}
                </div>
              </div>

              {app.analysis && (
                <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-[#222734]">
                  {app.analysis.hasAndroid && (
                    <ReadinessBar
                      label="Android Readiness"
                      pct={app.analysis.androidReadinessPct}
                    />
                  )}
                  {app.analysis.hasIOS && (
                    <ReadinessBar
                      label="iOS Readiness"
                      pct={app.analysis.iosReadinessPct}
                    />
                  )}
                </div>
              )}

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-[#222734] flex items-center justify-between text-[12px] text-[#0071E3] font-semibold">
                <span>View app pipelines</span>
                <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </PageShell>
  );
}
