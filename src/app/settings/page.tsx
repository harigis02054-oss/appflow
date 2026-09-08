"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui";
import { driver } from "@/lib/storage/storage";
import { Database, AlertTriangle } from "lucide-react";

const COLLECTIONS = [
  "apps",
  "repositories",
  "builds",
  "releases",
  "activity",
  "settings",
];

export default function SettingsPage() {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);

  function resetAll() {
    COLLECTIONS.forEach((c) => driver.clear(c));
    router.push("/");
  }

  return (
    <PageShell
      title="Platform Settings"
      description="Storage engine, database state, and browser data management."
    >
      <div className="max-w-2xl space-y-6">
        <section className="light-card p-6 space-y-3">
          <div className="flex items-center gap-2.5 text-slate-900 dark:text-slate-100 font-bold text-[15px]">
            <Database className="w-5 h-5 text-[#0071E3]" />
            <h2>Storage Backend & Engine</h2>
          </div>
          <p className="text-[13px] text-slate-600 dark:text-slate-400 leading-relaxed">
            Currently utilizing: <span className="mono font-bold text-slate-900 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">localStorage</span>{" "}
            (browser-local persistence). All storage operations adhere to the{" "}
            <code className="mono font-semibold text-slate-800 dark:text-slate-200">StorageDriver</code> interface under{" "}
            <code className="mono text-slate-800 dark:text-slate-200">src/lib/storage/</code> for pluggable SQLite, PostgreSQL, or Supabase adapters.
          </p>
        </section>

        <section className="light-card p-6 border-rose-200 dark:border-rose-900/50 bg-rose-50/30 dark:bg-rose-950/20 space-y-3">
          <div className="flex items-center gap-2 text-rose-700 dark:text-rose-400 font-bold text-[15px]">
            <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400" />
            <h2>Danger Zone</h2>
          </div>
          <p className="text-[13px] text-slate-600 dark:text-slate-400 leading-relaxed">
            Resetting clears all registered applications, repositories, build artifacts, release pipelines, and local activity history. This action cannot be reversed.
          </p>
          <div className="pt-2">
            {!confirming ? (
              <Button variant="danger" size="sm" onClick={() => setConfirming(true)}>
                Reset All Local Storage Data
              </Button>
            ) : (
              <div className="flex items-center gap-3 p-3 bg-white dark:bg-slate-900 rounded-xl border border-rose-200 dark:border-rose-900/60 shadow-sm">
                <span className="text-[13px] font-bold text-slate-900 dark:text-slate-100">Are you sure?</span>
                <Button variant="danger" size="sm" onClick={resetAll}>
                  Yes, Delete Everything
                </Button>
                <Button variant="secondary" size="sm" onClick={() => setConfirming(false)}>
                  Cancel
                </Button>
              </div>
            )}
          </div>
        </section>
      </div>
    </PageShell>
  );
}
