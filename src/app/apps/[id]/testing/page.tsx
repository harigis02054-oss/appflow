"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui";
import type { AppTestingOverview } from "@/lib/testing/types";
import {
  ArrowLeft,
  Users,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Copy,
  Check,
  Plus,
  Trash2,
  Sparkles,
  ShieldCheck,
  Radio,
  Layers,
} from "lucide-react";

export default function AppTestingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [data, setData] = useState<AppTestingOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // New tester form state
  const [newEmail, setNewEmail] = useState("");
  const [selectedGroup, setSelectedGroup] = useState<string>("Closed Testing (Google Play)");
  const [addingTester, setAddingTester] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Filter state
  const [filterGroup, setFilterGroup] = useState<string>("all");

  useEffect(() => {
    loadTestingData();
  }, [id]);

  async function loadTestingData() {
    try {
      const res = await fetch(`/api/apps/${id}/testing`);
      if (!res.ok) throw new Error("Failed to load testing details");
      const json: AppTestingOverview = await res.json();
      setData(json);
      if (json.groups.length > 0 && !selectedGroup) {
        setSelectedGroup(json.groups[0].name);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleAddTester(e: React.FormEvent) {
    e.preventDefault();
    if (!newEmail.trim()) return;
    setAddingTester(true);
    try {
      const res = await fetch(`/api/apps/${id}/testing/testers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: newEmail.trim(),
          groupName: selectedGroup || undefined,
        }),
      });
      if (!res.ok) throw new Error("Failed to add tester");
      const resJson = await res.json();
      if (resJson.overview) {
        setData(resJson.overview);
      } else {
        await loadTestingData();
      }
      setNewEmail("");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Error adding tester");
    } finally {
      setAddingTester(false);
    }
  }

  async function handleRemoveTester(testerId: string) {
    if (!confirm("Remove this tester from the group?")) return;
    try {
      const res = await fetch(`/api/apps/${id}/testing/testers?testerId=${testerId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to remove tester");
      const resJson = await res.json();
      if (resJson.overview) {
        setData(resJson.overview);
      } else {
        await loadTestingData();
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : "Error removing tester");
    }
  }

  function copyToClipboard(text: string, key: string) {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  async function handleStartClosedTesting() {
    try {
      const res = await fetch(`/api/apps/${id}/testing`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startDate: new Date().toISOString(),
        }),
      });
      if (!res.ok) throw new Error("Failed to update closed testing start date");
      const updated = await res.json();
      setData(updated);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Error updating date");
    }
  }

  if (loading) {
    return (
      <PageShell title="Testing & Distribution" description="Loading testing environment...">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#0071E3]"></div>
        </div>
      </PageShell>
    );
  }

  if (error || !data) {
    return (
      <PageShell title="Testing & Distribution" description="Error loading data">
        <div className="p-8 max-w-xl mx-auto">
          <div className="light-card p-6 text-center border-rose-200 dark:border-rose-900/50 bg-rose-50/20 dark:bg-rose-950/20 space-y-3">
            <h2 className="text-base font-bold text-rose-600 dark:text-rose-400">Failed to load testing dashboard</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{error || "Unknown error"}</p>
            <Link href={`/apps/${id}`}>
              <Button variant="secondary" className="mt-2 text-xs">
                Return to App
              </Button>
            </Link>
          </div>
        </div>
      </PageShell>
    );
  }

  const allTesters = data.groups.flatMap((g) => g.testers);
  const displayedTesters =
    filterGroup === "all"
      ? allTesters
      : data.groups.find((g) => g.name === filterGroup)?.testers || [];

  const closed = data.closedTesting;
  const testerPct = Math.min(100, Math.round((closed.currentTesters / closed.requiredTesters) * 100));
  const daysPct = Math.min(100, Math.round((closed.daysCompleted / closed.requiredDays) * 100));

  return (
    <PageShell
      title="Testing & Distribution"
      description={`Automated tester management, Google Play 12-testers/14-days countdown, and TestFlight tracks for ${data.appName}`}
      actions={
        <div className="flex items-center gap-2">
          <Link href={`/apps/${id}/store`}>
            <Button variant="secondary" className="text-xs font-mono">
              <Layers className="w-3.5 h-3.5 mr-1.5 inline text-[#0071E3]" /> Store Metadata
            </Button>
          </Link>
          <Link href={`/releases`}>
            <Button variant="secondary" className="text-xs font-mono">
              <Radio className="w-3.5 h-3.5 mr-1.5 inline text-[#00C853]" /> Release Pipeline
            </Button>
          </Link>
        </div>
      }
    >
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Top Navigation */}
        <div>
          <Link
            href={`/apps/${id}`}
            className="inline-flex items-center text-xs font-mono text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white mb-2 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Back to {data.appName}
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Testing & Tracks</h1>
            <span className="text-xs px-2.5 py-0.5 rounded-full border border-[#0071E3]/30 bg-blue-500/10 text-[#0071E3] dark:text-blue-400 font-semibold">
              Phase 6 Automation
            </span>
          </div>
        </div>

        {/* Google Play Closed Testing 12 Testers / 14 Days Prerequisites Card */}
        <div className="light-card p-6 shadow-sm relative overflow-hidden bg-gradient-to-b from-white via-white to-slate-50/50 dark:from-[#12151c] dark:via-[#12151c] dark:to-[#0a0c10]">
          <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
            <ShieldCheck className="w-48 h-48 text-[#0071E3]" />
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-100 dark:border-[#222734]">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Google Play Closed Testing Readiness</h2>
                {closed.isEligibleForProduction ? (
                  <span className="inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Eligible for Production
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 font-semibold">
                    <Clock className="w-3.5 h-3.5" /> In Progress (Required for Personal Dev Accounts)
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Google requires 12 opt-in testers continuously enrolled for at least 14 days before production publishing is unlocked.
              </p>
            </div>

            {!closed.startDate && (
              <Button onClick={handleStartClosedTesting} variant="secondary" className="text-xs shrink-0">
                <Sparkles className="w-3.5 h-3.5 mr-1.5 inline text-amber-500" /> Start 14-Day Clock
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
            {/* Progress 1: Testers */}
            <div className="bg-slate-50 dark:bg-[#141722] rounded-xl p-4 border border-slate-200/80 dark:border-[#222734]">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 font-semibold">
                  <Users className="w-4 h-4 text-[#0071E3]" /> Enrolled Testers
                </span>
                <span className="font-mono text-slate-500 dark:text-slate-400">
                  <strong className="text-slate-900 dark:text-slate-100 text-sm">{closed.currentTesters}</strong> / {closed.requiredTesters} testers
                </span>
              </div>
              <div className="w-full bg-slate-200 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${
                    testerPct >= 100 ? "bg-[#00C853]" : "bg-[#0071E3]"
                  }`}
                  style={{ width: `${testerPct}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
                {closed.currentTesters >= closed.requiredTesters
                  ? "✓ Quorum reached. Maintain enrolled testers during testing window."
                  : `Need ${closed.requiredTesters - closed.currentTesters} more testers to fulfill requirement.`}
              </p>
            </div>

            {/* Progress 2: Days */}
            <div className="bg-slate-50 dark:bg-[#141722] rounded-xl p-4 border border-slate-200/80 dark:border-[#222734]">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 font-semibold">
                  <Calendar className="w-4 h-4 text-[#00C853]" /> Continuous Testing Period
                </span>
                <span className="font-mono text-slate-500 dark:text-slate-400">
                  <strong className="text-slate-900 dark:text-slate-100 text-sm">{closed.daysCompleted}</strong> / {closed.requiredDays} days
                </span>
              </div>
              <div className="w-full bg-slate-200 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${
                    daysPct >= 100 ? "bg-[#00C853]" : "bg-[#00C853]"
                  }`}
                  style={{ width: `${daysPct}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
                {closed.daysCompleted >= closed.requiredDays
                  ? "✓ 14 consecutive testing days satisfied."
                  : closed.startDate
                  ? `${closed.requiredDays - closed.daysCompleted} days remaining until production unlocks.`
                  : "Clock will start automatically when your first tester is added to Closed Testing."}
              </p>
            </div>
          </div>

          <div className="mt-4 p-3 bg-slate-100/80 dark:bg-[#141722] rounded-xl border border-slate-200/80 dark:border-[#222734] text-xs text-slate-600 dark:text-slate-400 flex items-center justify-between font-medium">
            <span>
              <strong>Status:</strong> {closed.statusSummary}
            </span>
          </div>
        </div>

        {/* Store & Public Distribution Links Card */}
        <div className="light-card p-6 space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Official Track & Distribution Links</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Authentic opt-in URLs and store destinations for testers and end users.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Google Play Opt-In URL */}
            {data.storeLinks.googlePlayOptInUrl && (
              <div className="p-4 rounded-xl border border-slate-200 dark:border-[#222734] bg-slate-50/60 dark:bg-[#141722] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#00C853] flex items-center gap-1.5">
                    Google Play Opt-In URL (Closed Testing)
                  </span>
                  <a
                    href={data.storeLinks.googlePlayOptInUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
                <div className="flex items-center gap-2">
                  <code className="text-xs font-mono text-slate-800 dark:text-slate-200 truncate flex-1 bg-white dark:bg-[#181c26] px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#262c3b]">
                    {data.storeLinks.googlePlayOptInUrl}
                  </code>
                  <Button
                    variant="secondary"
                    onClick={() => copyToClipboard(data.storeLinks.googlePlayOptInUrl!, "play-optin")}
                    className="shrink-0 text-xs font-mono py-1 px-2.5 h-8"
                  >
                    {copiedKey === "play-optin" ? <Check className="w-3.5 h-3.5 text-[#00C853]" /> : <Copy className="w-3.5 h-3.5" />}
                  </Button>
                </div>
              </div>
            )}

            {/* TestFlight Invite Link */}
            {data.storeLinks.testFlightPublicUrl ? (
              <div className="p-4 rounded-xl border border-slate-200 dark:border-[#222734] bg-slate-50/60 dark:bg-[#141722] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#0071E3] dark:text-blue-400 flex items-center gap-1.5">
                    Apple TestFlight Public Invite
                  </span>
                  <a
                    href={data.storeLinks.testFlightPublicUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
                <div className="flex items-center gap-2">
                  <code className="text-xs font-mono text-slate-800 dark:text-slate-200 truncate flex-1 bg-white dark:bg-[#181c26] px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#262c3b]">
                    {data.storeLinks.testFlightPublicUrl}
                  </code>
                  <Button
                    variant="secondary"
                    onClick={() => copyToClipboard(data.storeLinks.testFlightPublicUrl!, "tf-invite")}
                    className="shrink-0 text-xs font-mono py-1 px-2.5 h-8"
                  >
                    {copiedKey === "tf-invite" ? <Check className="w-3.5 h-3.5 text-[#00C853]" /> : <Copy className="w-3.5 h-3.5" />}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl border border-slate-200 dark:border-[#222734] bg-slate-50/40 dark:bg-[#141722]/50 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#0071E3] dark:text-blue-400">Apple TestFlight Link</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  TestFlight links generate automatically upon App Store Connect beta distribution.
                </p>
              </div>
            )}

            {/* Google Play Public Store */}
            {data.storeLinks.googlePlayPublicUrl && (
              <div className="p-4 rounded-xl border border-slate-200 dark:border-[#222734] bg-slate-50/60 dark:bg-[#141722] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    Google Play Public Store Page
                  </span>
                  <a
                    href={data.storeLinks.googlePlayPublicUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
                <div className="flex items-center gap-2">
                  <code className="text-xs font-mono text-slate-800 dark:text-slate-200 truncate flex-1 bg-white dark:bg-[#181c26] px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#262c3b]">
                    {data.storeLinks.googlePlayPublicUrl}
                  </code>
                  <Button
                    variant="secondary"
                    onClick={() => copyToClipboard(data.storeLinks.googlePlayPublicUrl!, "play-public")}
                    className="shrink-0 text-xs font-mono py-1 px-2.5 h-8"
                  >
                    {copiedKey === "play-public" ? <Check className="w-3.5 h-3.5 text-[#00C853]" /> : <Copy className="w-3.5 h-3.5" />}
                  </Button>
                </div>
              </div>
            )}

            {/* Internal App Sharing */}
            <div className="p-4 rounded-xl border border-slate-200 dark:border-[#222734] bg-slate-50/60 dark:bg-[#141722] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  Internal App Sharing
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Direct zero-review installation links generated via Google Play developer API for internal team testing.
              </p>
            </div>
          </div>
        </div>

        {/* Tester Groups & Testers Section */}
        <div className="light-card p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Tester Management</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Add testers to internal tracks and closed testing groups.
              </p>
            </div>

            {/* Add Tester Inline Form */}
            <form onSubmit={handleAddTester} className="flex items-center gap-2 w-full sm:w-auto">
              <input
                type="email"
                placeholder="tester@example.com"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                required
                className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0071E3]/20 focus:border-[#0071E3] w-full sm:w-64"
              />
              <select
                value={selectedGroup}
                onChange={(e) => setSelectedGroup(e.target.value)}
                className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0071E3]/20 focus:border-[#0071E3] font-medium"
              >
                {data.groups.map((g) => (
                  <option key={g.id} value={g.name}>
                    {g.name}
                  </option>
                ))}
              </select>
              <Button type="submit" disabled={addingTester} className="text-xs shrink-0 py-1.5 px-3 h-8">
                <Plus className="w-3.5 h-3.5 mr-1 inline" /> Add Tester
              </Button>
            </form>
          </div>

          {/* Group Filter Tabs */}
          <div className="flex items-center gap-2 border-b border-slate-200 dark:border-[#222734] pb-2 overflow-x-auto">
            <button
              onClick={() => setFilterGroup("all")}
              className={`text-xs px-3 py-1.5 rounded-lg transition-colors font-semibold cursor-pointer ${
                filterGroup === "all"
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              All Groups ({allTesters.length})
            </button>
            {data.groups.map((g) => (
              <button
                key={g.id}
                onClick={() => setFilterGroup(g.name)}
                className={`text-xs px-3 py-1.5 rounded-lg transition-colors font-semibold flex items-center gap-1.5 cursor-pointer ${
                  filterGroup === g.name
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                <span>{g.name}</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-100 dark:bg-[#181c26] border border-slate-200 dark:border-[#262c3b]">
                  {g.testers.length}
                </span>
              </button>
            ))}
          </div>

          {/* Testers Table */}
          {displayedTesters.length === 0 ? (
            <div className="py-12 text-center text-slate-400 dark:text-slate-500 text-xs border border-dashed border-slate-200 dark:border-[#222734] rounded-xl">
              No testers added yet. Use the form above to enroll your first tester.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-[#222734] text-slate-400 dark:text-slate-500 font-mono">
                    <th className="pb-3 font-semibold">Tester Email</th>
                    <th className="pb-3 font-semibold">Group</th>
                    <th className="pb-3 font-semibold">Status</th>
                    <th className="pb-3 font-semibold">Enrolled At</th>
                    <th className="pb-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#222734]">
                  {displayedTesters.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50/70 dark:hover:bg-[#181c26]/60 transition-colors">
                      <td className="py-3 font-semibold text-slate-900 dark:text-slate-100">{t.email}</td>
                      <td className="py-3 text-slate-500 dark:text-slate-400">{t.groupName}</td>
                      <td className="py-3">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 capitalize font-semibold">
                          {t.status}
                        </span>
                      </td>
                      <td className="py-3 text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                        {new Date(t.addedAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          onClick={() => handleRemoveTester(t.id)}
                          className="text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                          title="Remove tester"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Active Releases on Distribution Tracks */}
        <div className="light-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Active Releases on Tracks</h2>
            <Link href="/releases">
              <Button variant="secondary" className="text-xs py-1 px-2.5 h-8">
                View All Releases
              </Button>
            </Link>
          </div>

          {data.activeReleases.length === 0 ? (
            <div className="py-8 text-center text-slate-400 dark:text-slate-500 text-xs border border-dashed border-slate-200 dark:border-[#222734] rounded-xl">
              No releases built yet. Create and compile a release to see it on distribution tracks.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {data.activeReleases.map((rel, idx) => (
                <div key={idx} className="p-4 rounded-xl border border-slate-200 dark:border-[#222734] bg-slate-50/60 dark:bg-[#141722] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      v{rel.version} ({rel.buildNumber})
                    </span>
                    <span className="text-[10px] px-2.5 py-0.5 rounded-full uppercase font-mono bg-blue-500/10 text-[#0071E3] dark:text-blue-400 border border-blue-500/20 font-semibold">
                      {rel.track}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="capitalize">{rel.platform}</span>
                    <span className="text-[#00C853] font-semibold capitalize">{rel.status}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 dark:text-slate-500 font-mono">
                    Updated {new Date(rel.updatedAt).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </PageShell>
  );
}
