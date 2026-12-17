"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PageShell } from "@/components/PageShell";
import { Button, ReadinessBar } from "@/components/ui";
import { upsertRepository } from "@/lib/storage/repositories";
import { createApp } from "@/lib/storage/apps";
import { logActivity } from "@/lib/storage/activity";
import type { RepositoryAnalysis } from "@/lib/types";

export default function NewAppForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [repoInput, setRepoInput] = useState(searchParams.get("repo") ?? "");
  const [analysis, setAnalysis] = useState<RepositoryAnalysis | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analyzedRepo, setAnalyzedRepo] = useState("");
  const [appName, setAppName] = useState("");
  const [defaultBranch, setDefaultBranch] = useState("");

  function parseRepo(input: string): { owner: string; repo: string; fullName: string } | null {
    if (!input) return null;
    let clean = input.trim().replace(/[—–]/g, "-");
    clean = clean.replace(/^(https?:\/\/)?(www\.)?github\.com\//i, "");
    clean = clean.replace(/^git@github\.com:/i, "");
    clean = clean.replace(/\.git$/i, "").replace(/\/+$/, "");

    const parts = clean.split("/").filter(Boolean);
    if (parts.length >= 2) {
      const owner = parts[parts.length - 2];
      const repo = parts[parts.length - 1];
      return { owner, repo, fullName: `${owner}/${repo}` };
    }
    return null;
  }

  async function runAnalysis(rawInput: string, projectPath?: string) {
    const parsed = parseRepo(rawInput);
    if (!parsed) {
      setError('Enter a repository as "owner/repo" or full GitHub URL');
      return;
    }
    const { owner, repo, fullName } = parsed;
    // Auto-normalize the displayed input to owner/repo
    setRepoInput(fullName);
    setAnalyzing(true);
    setError(null);
    setAnalysis(null);
    try {
      const res = await fetch(
        `/api/github/repos/${owner}/${repo}/analyze?${new URLSearchParams({
          // A branch typed for one repository does not apply to another.
          ref: analysis && fullName === analyzedRepo ? defaultBranch : "",
          ...(projectPath !== undefined ? { path: projectPath } : {}),
        })}`
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Analysis failed");
      setAnalysis(data.analysis);
      setAnalyzedRepo(fullName);
      setDefaultBranch(data.analysis.branch);
      if (!appName || appName === owner) setAppName(repo);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed");
    } finally {
      setAnalyzing(false);
    }
  }

  useEffect(() => {
    if (repoInput.includes("/")) {
      runAnalysis(repoInput);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleCreate() {
    const parsed = parseRepo(repoInput);
    if (!analysis || !parsed) return;
    const { owner, repo: name, fullName } = parsed;

    upsertRepository({
      id: fullName,
      owner,
      name,
      defaultBranch,
      htmlUrl: `https://github.com/${fullName}`,
      private: false,
    });

    const app = createApp({
      name: appName || name,
      repositoryId: fullName,
      version: analysis.currentVersion ?? "1.0.0",
      androidBuildNumber: analysis.versionCode ?? 1,
      iosBuildNumber: analysis.versionCode ?? 1,
      androidPackage: analysis.androidPackage,
      iosBundleId: analysis.iosBundleId,
      analysis,
    });

    try {
      await fetch("/api/apps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(app),
      });
    } catch {}

    logActivity(`Created application "${app.name}" from ${fullName}`, "success", app.id);
    router.push(`/apps/${app.id}`);
  }

  return (
    <PageShell
      title="Add application"
      description="Connect a repository and AppFlow will detect its framework and release readiness."
    >
      <div className="max-w-xl">
        <div className="light-card p-6 mb-6">
          <label className="block text-[12px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
            Repository (owner/repo or GitHub URL)
          </label>
          <div className="flex gap-2 mb-2">
            <input
              value={repoInput}
              onChange={(e) => setRepoInput(e.target.value)}
              placeholder="owner/repo (e.g. harigis02054-oss/QuickDrop)"
              className="flex-1 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-[13px] mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            />
            <Button
              variant="secondary"
              onClick={() => runAnalysis(repoInput)}
              disabled={analyzing}
            >
              {analyzing ? "Analyzing…" : "Analyze"}
            </Button>
          </div>
        </div>

        {error && (
          <div className="border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 text-[13px] px-4 py-3 mb-4 rounded-xl">
            {error}
          </div>
        )}

        {analysis && (
          <div className="light-card p-6 mb-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-[#222734]">
              <span className="text-[14px] text-slate-900 dark:text-slate-100 font-bold font-sans">
                Project detected
              </span>
              <span className="badge badge-live text-[11px] mono">
                {analysis.framework}
              </span>
            </div>

            <div className="space-y-3">
              {analysis.hasAndroid && (
                <ReadinessBar label="Android Readiness" pct={analysis.androidReadinessPct} />
              )}
              {analysis.hasIOS && (
                <ReadinessBar label="iOS Readiness" pct={analysis.iosReadinessPct} />
              )}
              {!analysis.hasAndroid && !analysis.hasIOS && (
                <p className="text-[12px] text-slate-500 dark:text-slate-400">
                  No Android or iOS app was found in this repository.
                </p>
              )}
            </div>

            {(analysis.projectPaths?.length ?? 0) > 1 && (
              <div>
                <label htmlFor="project-path" className="block text-[12px] font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  This repository has several apps. Which one is this?
                </label>
                <select
                  id="project-path"
                  value={analysis.projectPath}
                  onChange={(e) => runAnalysis(repoInput, e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-[13px] mono text-slate-900 dark:text-slate-100"
                >
                  {analysis.projectPaths!.map((p) => (
                    <option key={p} value={p}>{p || "(repository root)"}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 text-[12px] pt-2 border-t border-slate-100 dark:border-[#222734]">
              <div>
                <div className="text-slate-500 dark:text-slate-400 font-bold mb-1.5 font-sans">Android Checks</div>
                {analysis.androidChecks.map((c) => (
                  <div key={c.id} className="flex items-center gap-1.5 py-0.5">
                    <span
                      className={c.found ? "text-[#00C853] font-bold" : "text-rose-500"}
                    >
                      {c.found ? "✓" : "✗"}
                    </span>
                    <span title={c.path} className="text-slate-600 dark:text-slate-300 text-[11.5px]">{c.label}</span>
                  </div>
                ))}
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400 font-bold mb-1.5 font-sans">iOS Checks</div>
                {analysis.iosChecks.map((c) => (
                  <div key={c.id} className="flex items-center gap-1.5 py-0.5">
                    <span
                      className={c.found ? "text-[#00C853] font-bold" : "text-rose-500"}
                    >
                      {c.found ? "✓" : "✗"}
                    </span>
                    <span className="text-slate-600 dark:text-slate-300 text-[11.5px]">{c.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-2">
              Missing files won&apos;t block you from creating the app or
              running test builds — they just lower the release readiness
              score above.
            </p>
          </div>
        )}

        {analysis && (
          <div className="light-card p-6 space-y-4">
            <div>
              <label className="block text-[12px] font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Application name
              </label>
              <input
                value={appName}
                onChange={(e) => setAppName(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-[13px] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
              />
            </div>
            <div>
              <label className="block text-[12px] font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Default branch
              </label>
              <input
                value={defaultBranch}
                onChange={(e) => setDefaultBranch(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-[13px] mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
              />
            </div>
            <div className="pt-2">
              <Button variant="primary" onClick={handleCreate}>Create application</Button>
            </div>
          </div>
        )}
      </div>
    </PageShell>
  );
}
