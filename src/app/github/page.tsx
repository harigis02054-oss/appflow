"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { EmptyState, Button } from "@/components/ui";
import { AddApiModal } from "@/components/AddApiModal";
import { GitHubIcon } from "@/components/Icons";
import { Plus, RefreshCw, KeyRound, Lock, Globe } from "lucide-react";

interface RepoSummary {
  id: string;
  owner: string;
  name: string;
  defaultBranch: string;
  private: boolean;
  htmlUrl: string;
  updatedAt: string;
}

export default function GitHubPage() {
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [repos, setRepos] = useState<RepoSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [apiModalOpen, setApiModalOpen] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const statusRes = await fetch("/api/github/status");
      const status = await statusRes.json();
      setConfigured(status.configured);

      if (!status.configured) {
        setLoading(false);
        return;
      }

      const reposRes = await fetch("/api/github/repos");
      if (!reposRes.ok) {
        const body = await reposRes.json().catch(() => ({}));
        throw new Error(body.error ?? `Request failed (${reposRes.status})`);
      }
      const data = await reposRes.json();
      setRepos(data.repositories || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <PageShell
      title="GitHub Repositories"
      description="Repositories visible to your server-side GitHub Personal Access Token."
      actions={
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={load} disabled={loading} size="sm">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>{loading ? "Refreshing…" : "Refresh"}</span>
          </Button>
          <Button variant="primary" onClick={() => setApiModalOpen(true)} size="sm">
            <KeyRound className="w-3.5 h-3.5" />
            <span>{configured ? "Update Token" : "Connect GitHub"}</span>
          </Button>
        </div>
      }
    >
      <AddApiModal
        open={apiModalOpen}
        onClose={() => setApiModalOpen(false)}
        initialTab="github"
        onSuccess={() => {
          load();
        }}
      />

      {loading && configured === null && (
        <div className="light-card p-12 text-center flex flex-col items-center justify-center space-y-3">
          <RefreshCw className="w-6 h-6 text-[#0071E3] animate-spin" />
          <p className="text-[13.5px] text-slate-500 dark:text-slate-400 font-medium">
            Checking GitHub connection status…
          </p>
        </div>
      )}

      {!loading && configured === false && (
        <EmptyState
          title="GitHub isn't connected yet"
          description="Connect your GitHub Personal Access Token to browse repositories and start automated mobile compiles. The token is stored securely on the server."
          action={
            <Button variant="primary" onClick={() => setApiModalOpen(true)}>
              <Plus className="w-4 h-4" />
              <span>Connect GitHub API Token</span>
            </Button>
          }
        />
      )}

      {error && (
        <div className="border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 text-[13px] px-4 py-3 mb-6 rounded-xl">
          {error}
        </div>
      )}

      {configured && !error && repos.length === 0 && !loading && (
        <EmptyState
          title="No repositories found"
          description="The token is configured, but GitHub returned no repositories for this account."
        />
      )}

      {repos.length > 0 && (
        <div className="light-card divide-y divide-slate-100 dark:divide-[#222734] overflow-hidden">
          {repos.map((repo) => (
            <div
              key={repo.id}
              className="flex items-center justify-between px-6 py-4 hover:bg-slate-50/80 dark:hover:bg-[#181c26]/60 transition-colors"
            >
              <div className="flex items-center gap-3.5 min-w-0 pr-4">
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#181c26] border border-slate-200 dark:border-[#262c3b] text-slate-700 dark:text-slate-300 shrink-0">
                  <GitHubIcon size={18} />
                </div>
                <div className="min-w-0">
                  <div className="text-[14px] text-slate-900 dark:text-slate-100 font-bold mono truncate">
                    {repo.id}
                  </div>
                  <div className="text-[12px] text-slate-500 dark:text-slate-400 flex items-center gap-2 mt-0.5">
                    <span>branch: <strong className="text-slate-700 dark:text-slate-300 mono">{repo.defaultBranch}</strong></span>
                    <span>·</span>
                    <span className="flex items-center gap-1">
                      {repo.private ? (
                        <>
                          <Lock className="w-3 h-3 text-amber-500" /> Private
                        </>
                      ) : (
                        <>
                          <Globe className="w-3 h-3 text-slate-400" /> Public
                        </>
                      )}
                    </span>
                  </div>
                </div>
              </div>
              <Link href={`/apps/new?repo=${encodeURIComponent(repo.id)}`}>
                <Button variant="secondary" size="sm">
                  Register App
                </Button>
              </Link>
            </div>
          ))}
        </div>
      )}
    </PageShell>
  );
}
