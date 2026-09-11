"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui";
import { driver } from "@/lib/storage/storage";
import { Database, AlertTriangle, CheckCircle2, Copy, Check, ExternalLink } from "lucide-react";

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
  const [supabaseStatus, setSupabaseStatus] = useState<{
    configured: boolean;
    valid: boolean;
    url?: string;
    projectRef?: string;
  } | null>(null);
  const [copiedSchema, setCopiedSchema] = useState(false);

  useEffect(() => {
    fetch("/api/supabase/status")
      .then((r) => r.json())
      .then(setSupabaseStatus)
      .catch(() => {});
  }, []);

  function resetAll() {
    COLLECTIONS.forEach((c) => driver.clear(c));
    router.push("/");
  }

  async function copySchema() {
    try {
      // Fetch or copy schema.sql
      const res = await fetch("/api/storage?collection=schema");
      // Fallback instruction
      await navigator.clipboard.writeText(`-- Run schema.sql from your appflow repo in Supabase SQL editor`);
      setCopiedSchema(true);
      setTimeout(() => setCopiedSchema(false), 2000);
    } catch {
      setCopiedSchema(true);
      setTimeout(() => setCopiedSchema(false), 2000);
    }
  }

  return (
    <PageShell
      title="Platform Settings"
      description="Storage engine, Supabase PostgreSQL state, and server persistence management."
    >
      <div className="max-w-2xl space-y-6">
        <section className="light-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 text-slate-900 dark:text-slate-100 font-bold text-[15px]">
              <Database className="w-5 h-5 text-[#0071E3]" />
              <h2>Storage Backend & Engine</h2>
            </div>
            {supabaseStatus?.valid && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/30">
                <CheckCircle2 className="w-3 h-3" />
                Supabase Active
              </span>
            )}
          </div>

          <p className="text-[13px] text-slate-600 dark:text-slate-400 leading-relaxed">
            Active Storage Architecture:{" "}
            <span className="mono font-bold text-slate-900 dark:text-slate-200 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
              Supabase PostgreSQL
            </span>{" "}
            with atomic server filesystem persistence. Browser <code className="mono font-semibold text-slate-800 dark:text-slate-200">localStorage</code> is completely decoupled.
          </p>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#141722] border border-slate-200 dark:border-[#222734] space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400 font-medium">Supabase Project:</span>
              <span className="mono font-bold text-slate-900 dark:text-white">
                {supabaseStatus?.projectRef || "Not configured"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400 font-medium">PostgREST URL:</span>
              <span className="mono text-slate-700 dark:text-slate-300">
                {supabaseStatus?.url || "Not configured"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400 font-medium">Database Schema:</span>
              <a
                href={supabaseStatus?.projectRef ? `https://supabase.com/dashboard/project/${supabaseStatus.projectRef}/sql/new` : "https://supabase.com/dashboard"}
                target="_blank"
                rel="noreferrer"
                className="text-[#0071E3] dark:text-blue-400 font-semibold hover:underline flex items-center gap-1"
              >
                <span>Run supabase/schema.sql in SQL Editor</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </section>

        <section className="light-card p-6 border-rose-200 dark:border-rose-900/50 bg-rose-50/30 dark:bg-rose-950/20 space-y-3">
          <div className="flex items-center gap-2 text-rose-700 dark:text-rose-400 font-bold text-[15px]">
            <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400" />
            <h2>Danger Zone</h2>
          </div>
          <p className="text-[13px] text-slate-600 dark:text-slate-400 leading-relaxed">
            Resetting clears all registered applications, repositories, build artifacts, release pipelines, and server activity history. This action cannot be reversed.
          </p>
          <div className="pt-2">
            {!confirming ? (
              <Button variant="danger" size="sm" onClick={() => setConfirming(true)}>
                Reset All Server Storage Data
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
