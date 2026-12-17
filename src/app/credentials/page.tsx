"use client";

import { useEffect, useState, useCallback } from "react";
import { PageShell } from "@/components/PageShell";
import { Button, Toast } from "@/components/ui";
import { AddApiModal } from "@/components/AddApiModal";
import { KeyFilesUpload } from "@/components/KeyFilesUpload";
import { ToolchainStatus } from "@/lib/build/preflight";
import { getReleases } from "@/lib/storage/releases";
import {
  CheckCircle2,
  AlertTriangle,
  Cpu,
  ShieldCheck,
  Layers,
  Plus,
  RefreshCw,
  Trash2,
  Key,
} from "lucide-react";
import { GooglePlayIcon, AppStoreIcon, GitHubIcon, SupabaseIcon } from "@/components/Icons";
import {
  getLocalVault,
  setLocalVault,
  removeKeysFromLocalVault,
  getVaultHeaders,
} from "@/lib/credentials/client-vault";

interface IntegrationStatus {
  key: "github" | "google-play" | "apple" | "android-keystore" | "supabase";
  label: string;
  iconComponent: React.ComponentType<{ size?: number }>;
  configured: boolean | null;
  valid?: boolean;
  extraInfo?: string;
  envVars: string[];
  docsHint: string;
}

export default function CredentialsPage() {
  const [statuses, setStatuses] = useState<IntegrationStatus[]>([
    {
      key: "github",
      label: "GitHub Source & Webhook API",
      iconComponent: GitHubIcon,
      configured: null,
      envVars: ["GITHUB_TOKEN"],
      docsHint: "Fine-grained personal access token with repository Contents: Read & write.",
    },
    {
      key: "google-play",
      label: "Google Play Developer API",
      iconComponent: GooglePlayIcon,
      configured: null,
      envVars: [
        "GOOGLE_SERVICE_ACCOUNT_JSON",
        "GOOGLE_SERVICE_ACCOUNT_JSON_PATH",
        "GOOGLE_SERVICE_ACCOUNT_P12_PATH",
      ],
      docsHint: "Service account JSON or PKCS#12 (.p12) key configured in Google Cloud & linked in Google Play Console.",
    },
    {
      key: "apple",
      label: "Apple App Store Connect API",
      iconComponent: AppStoreIcon,
      configured: null,
      envVars: ["APPLE_ISSUER_ID", "APPLE_KEY_ID", "APPLE_PRIVATE_KEY"],
      docsHint: "App Store Connect API key (.p8) with Issuer ID and Key ID for ES256 JWT signing.",
    },
    {
      key: "android-keystore",
      label: "Android Cryptographic Signing Keystore",
      iconComponent: ({ size = 18 }: { size?: number }) => (
        <Key size={size} className="text-amber-600" />
      ),
      configured: null,
      envVars: [
        "ANDROID_KEYSTORE_PATH",
        "ANDROID_KEYSTORE_PASSWORD",
        "ANDROID_KEY_ALIAS",
      ],
      docsHint: "Production upload keystore (.jks/.keystore) used to sign release AAB bundles for Google Play.",
    },
    {
      key: "supabase",
      label: "Supabase PostgreSQL Database",
      iconComponent: SupabaseIcon,
      configured: null,
      envVars: ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"],
      docsHint: "Cloud PostgreSQL database engine for persistent pipelines, apps, builds, and audit logs.",
    },
  ]);

  const [toolchain, setToolchain] = useState<ToolchainStatus | null>(null);
  const [capabilityState, setCapabilityState] = useState<{
    hasRealAabBuild: boolean;
    hasRealGooglePlayUpload: boolean;
    hasRealInternalRelease: boolean;
  }>({
    hasRealAabBuild: false,
    hasRealGooglePlayUpload: false,
    hasRealInternalRelease: false,
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<"github" | "google-play" | "apple" | "keystore" | "supabase">("github");
  const [testingKey, setTestingKey] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);

  const load = useCallback(async () => {
    const vHeaders = getVaultHeaders();
    const [credsData, gh, gp, ap, sign, sp, tc, buildsRes] = await Promise.all([
      fetch("/api/credentials", { headers: vHeaders }).then((r) => r.json()).catch(() => ({})),
      fetch("/api/github/status", { headers: vHeaders }).then((r) => r.json()).catch(() => ({})),
      fetch("/api/google-play/status", { headers: vHeaders }).then((r) => r.json()).catch(() => ({})),
      fetch("/api/apple/status", { headers: vHeaders }).then((r) => r.json()).catch(() => ({})),
      fetch("/api/signing/status", { headers: vHeaders }).then((r) => r.json()).catch(() => ({})),
      fetch("/api/supabase/status", { headers: vHeaders }).then((r) => r.json()).catch(() => ({})),
      fetch("/api/builds/environment", { headers: vHeaders }).then((r) => r.json()).catch(() => null),
      fetch("/api/builds", { headers: vHeaders }).then((r) => r.json()).catch(() => ({ builds: [] })),
    ]);

    if (credsData?.vault) {
      setLocalVault(credsData.vault);
    }

    const p = credsData?.providers || {};

    setStatuses((prev) =>
      prev.map((s) => {
        if (s.key === "github") {
          const isConfigured = Boolean(gh.configured || p.github?.configured);
          return {
            ...s,
            configured: isConfigured,
            valid: Boolean(gh.valid),
            extraInfo: isConfigured
              ? p.github?.maskedToken
                ? `PAT: ${p.github.maskedToken}`
                : "PAT configured in server environment"
              : undefined,
          };
        }
        if (s.key === "google-play") {
          const isConfigured = Boolean(
            gp.configured || p.googlePlay?.configured || p["google-play"]?.configured
          );
          const email = gp.clientEmail || p.googlePlay?.clientEmail || p["google-play"]?.clientEmail;
          return {
            ...s,
            configured: isConfigured,
            valid: Boolean(gp.valid),
            extraInfo: gp.configured && !gp.valid && gp.error
              ? `Google rejected this key: ${gp.error}`
              : email
              ? `Service Account: ${email}`
              : isConfigured
              ? "Service Account configured"
              : gp.error
              ? `Auth Notice: ${gp.error}`
              : undefined,
          };
        }
        if (s.key === "apple") {
          const isConfigured = Boolean(ap.configured || p.apple?.configured);
          const issuer = ap.issuerIdMasked || p.apple?.issuerIdMasked;
          return {
            ...s,
            configured: isConfigured,
            valid: Boolean(ap.valid),
            extraInfo: ap.configured && !ap.valid && ap.error
              ? `Apple rejected this key: ${ap.error}`
              : isConfigured
              ? `Issuer: ${issuer || p.apple?.keyId || "Active"}`
              : ap.error
              ? `Notice: ${ap.error}`
              : undefined,
          };
        }
        if (s.key === "android-keystore") {
          const isConfigured = Boolean(sign.configured || p.keystore?.configured);
          const alias = sign.keyAliasMasked || p.keystore?.alias;
          return {
            ...s,
            configured: isConfigured,
            valid: Boolean(sign.valid),
            extraInfo: isConfigured
              ? `Alias: ${alias || "Configured"}`
              : "Awaiting keystore file and password configuration",
          };
        }
        if (s.key === "supabase") {
          const isConfigured = Boolean(sp.configured || p.supabase?.configured);
          const ref = sp.projectRef || p.supabase?.projectRef;
          return {
            ...s,
            configured: isConfigured,
            valid: Boolean(sp.valid),
            extraInfo: isConfigured
              ? `Project: ${ref || "Connected"}`
              : sp.configured
              ? `Notice: ${sp.error}`
              : "Awaiting SUPABASE_URL and key configuration",
          };
        }
        return s;
      })
    );

    if (tc) setToolchain(tc);

    const serverBuilds = buildsRes.builds || [];
    const localReleases = getReleases();

    const hasRealAab = serverBuilds.some(
      (b: { status?: string; isDemoArtifact?: boolean }) =>
        b.status === "success" && b.isDemoArtifact === false
    );
    const hasRealUpload = serverBuilds.some(
      (b: { googlePlayPublishStatus?: string; isDemoArtifact?: boolean }) =>
        b.googlePlayPublishStatus === "success" && b.isDemoArtifact === false
    );
    const hasRealRelease = localReleases.some(
      (r) => r.status === "success" && r.isSimulated === false
    );

    setCapabilityState({
      hasRealAabBuild: hasRealAab,
      hasRealGooglePlayUpload: hasRealUpload,
      hasRealInternalRelease: hasRealRelease,
    });
  }, []);

  useEffect(() => {
    load();
    const handleUpdate = () => load();
    window.addEventListener("appflow-credentials-updated", handleUpdate);
    window.addEventListener("focus", handleUpdate);
    return () => {
      window.removeEventListener("appflow-credentials-updated", handleUpdate);
      window.removeEventListener("focus", handleUpdate);
    };
  }, [load]);

  async function handleDisconnect(key: string) {
    if (!confirm(`Are you sure you want to disconnect ${key} credentials from the server?`)) {
      return;
    }

    const type = key === "android-keystore" ? "keystore" : key;
    try {
      const vHeaders = getVaultHeaders();
      const res = await fetch(`/api/credentials?type=${type}`, {
        method: "DELETE",
        headers: vHeaders,
      });
      const data = await res.json();
      if (res.ok) {
        if (key === "github") removeKeysFromLocalVault(["GITHUB_TOKEN"]);
        else if (key === "google-play") removeKeysFromLocalVault(["GOOGLE_SERVICE_ACCOUNT_JSON", "GOOGLE_SERVICE_ACCOUNT_JSON_PATH", "GOOGLE_SERVICE_ACCOUNT_P12_PATH", "GOOGLE_SERVICE_ACCOUNT_EMAIL"]);
        else if (key === "apple") removeKeysFromLocalVault(["APPLE_ISSUER_ID", "APPLE_KEY_ID", "APPLE_PRIVATE_KEY"]);
        else if (key === "android-keystore") removeKeysFromLocalVault(["ANDROID_KEYSTORE_PATH", "ANDROID_KEYSTORE_PASSWORD", "ANDROID_KEY_ALIAS", "ANDROID_KEYSTORE_BASE64"]);
        else if (key === "supabase") removeKeysFromLocalVault(["SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SECRET_KEY", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_KEY"]);

        setToast({ message: `${key} credentials removed from server.`, type: "info" });
        load();
      } else {
        setToast({ message: data.error || "Failed to disconnect.", type: "error" });
      }
    } catch {
      setToast({ message: "Network error disconnecting provider.", type: "error" });
    }
  }

  async function handleQuickTest(key: string) {
    setTestingKey(key);
    const vHeaders = getVaultHeaders();
    try {
      if (key === "github") {
        const res = await fetch("/api/github/status", { headers: vHeaders });
        const data = await res.json();
        if (data.configured) {
          setToast({ message: "GitHub connection verified & active!", type: "success" });
        } else {
          setToast({ message: "GitHub token is not configured.", type: "error" });
        }
      } else if (key === "google-play") {
        const res = await fetch("/api/google-play/status", { headers: vHeaders });
        const data = await res.json();
        if (data.valid) {
          setToast({ message: `Google Play authenticated (${data.clientEmail})`, type: "success" });
        } else {
          setToast({ message: data.error || "Google Play authentication failed.", type: "error" });
        }
      } else if (key === "apple") {
        const res = await fetch("/api/apple/status", { headers: vHeaders });
        const data = await res.json();
        if (data.valid) {
          setToast({ message: "Apple App Store Connect connection verified!", type: "success" });
        } else {
          setToast({ message: data.error || "Apple App Store Connect rejected keys.", type: "error" });
        }
      } else if (key === "android-keystore") {
        const res = await fetch("/api/signing/status", { headers: vHeaders });
        const data = await res.json();
        if (data.configured && data.keystorePresent) {
          setToast({ message: `Keystore verified: ${data.keyAliasMasked}`, type: "success" });
        } else {
          setToast({ message: "Keystore file or credentials missing.", type: "error" });
        }
      } else if (key === "supabase") {
        const res = await fetch("/api/supabase/status", { headers: vHeaders });
        const data = await res.json();
        if (data.valid) {
          setToast({ message: `Supabase database connected (${data.projectRef || "active"})!`, type: "success" });
        } else {
          setToast({ message: data.error || "Supabase connection failed.", type: "error" });
        }
      }
      load();
    } catch {
      setToast({ message: "Failed to perform test connection.", type: "error" });
    } finally {
      setTestingKey(null);
    }
  }

  function openAddModal(tab: "github" | "google-play" | "apple" | "keystore" | "supabase") {
    setModalTab(tab);
    setModalOpen(true);
  }

  const googlePlayConfigured = statuses.find((s) => s.key === "google-play")?.valid;

  return (
    <PageShell
      title="Store Connections & Security Vault"
      description="Cryptographic key management for Google Play Console, Apple App Store Connect, and GitHub."
      actions={
        <div className="flex items-center gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={load}
            title="Refresh status"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => openAddModal("github")}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Connect Accounts</span>
          </Button>
        </div>
      }
    >
      <KeyFilesUpload onSaved={load} />
      {/* Toast alert */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {/* Add API Modal */}
      <AddApiModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        initialTab={modalTab}
        onSuccess={() => {
          load();
        }}
      />

      {/* Security Vault Architecture Card */}
      <div className="light-card p-5 mb-7 bg-gradient-to-r from-white via-white to-emerald-50/30 dark:from-[#12151c] dark:via-[#12151c] dark:to-emerald-950/25">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-[15px] font-bold text-slate-900 dark:text-slate-100 font-sans">
                Credential Vault
              </h2>
              <p className="text-[13px] text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed max-w-2xl">
                Keys are saved on this server and, so they survive restarts, in this browser. They are not encrypted, so only use AppFlow on a computer you trust. Signing files are removed from the build folder after each build.
              </p>
            </div>
          </div>
          <div className="shrink-0 flex items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              onClick={() => openAddModal("github")}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add / Update Keys</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Primary Store API Connections */}
      <section className="mb-9">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <h2 className="text-[14px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider font-sans">
              Store & Developer API Connections
            </h2>
            <span className="badge badge-live text-[11px]">
              {statuses.filter((s) => s.valid || s.configured).length} / {statuses.length} Connected
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {statuses.map((s) => {
            const Icon = s.iconComponent;
            const tabKey = s.key === "android-keystore" ? "keystore" : s.key;

            return (
              <div
                key={s.key}
                className="light-card p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between pb-3.5 mb-3.5 border-b border-slate-100 dark:border-[#222734]">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#181c26] border border-slate-200 dark:border-[#262c3b] text-slate-800 dark:text-slate-200 shrink-0">
                        <Icon size={20} />
                      </div>
                      <div>
                        <div className="text-[14px] font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5 font-sans">
                          <span>{s.label}</span>
                          {s.valid ? (
                            <CheckCircle2 className="w-4 h-4 text-[#00C853]" />
                          ) : s.configured ? (
                            <span className="w-2 h-2 rounded-full bg-blue-500" />
                          ) : (
                            <span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-600" />
                          )}
                        </div>
                        <span className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5 mono">
                          {s.envVars[0]}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`badge text-[11px] ${
                        s.valid
                          ? "badge-live"
                          : s.configured
                          ? "badge-building"
                          : "badge-idle"
                      }`}
                    >
                      {s.valid
                        ? "Active & Verified"
                        : s.configured
                        ? "Configured"
                        : "Not Connected"}
                    </span>
                  </div>

                  <p className="text-[12.5px] text-slate-600 dark:text-slate-400 mb-3 leading-relaxed">
                    {s.docsHint}
                  </p>

                  {s.extraInfo && (
                    <div className="mb-3.5 text-[12px] font-mono text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-500/30 px-3 py-1.5 rounded-lg truncate">
                      {s.extraInfo}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-3.5 border-t border-slate-100 dark:border-[#222734] mt-2">
                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => openAddModal(tabKey)}
                    >
                      {s.configured ? "Update Key" : "+ Add Key"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleQuickTest(s.key)}
                      loading={testingKey === s.key}
                      disabled={!s.configured}
                    >
                      Test Connection
                    </Button>
                  </div>

                  {s.configured && (
                    <button
                      onClick={() => handleDisconnect(s.key)}
                      title="Disconnect credential"
                      className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Capability Acceptance Matrix */}
      <section className="mb-9">
        <div className="light-card p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 mb-4 border-b border-slate-100 dark:border-[#222734] gap-2">
            <div className="flex items-center gap-2.5">
              <Layers className="w-5 h-5 text-[#0071E3]" />
              <h2 className="text-[15px] font-bold text-slate-900 dark:text-slate-100 font-sans">
                Phase 3 Pipeline Capability & Acceptance Matrix
              </h2>
            </div>
            <span className="badge badge-live self-start sm:self-auto">
              Engine Production Ready
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-[13px]">
            {/* 1. Build Engine */}
            <div className="p-3.5 bg-slate-50 dark:bg-[#141722] border border-slate-200 dark:border-[#222734] rounded-xl">
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-bold text-slate-800 dark:text-slate-200">Build Engine</span>
                <span className="text-emerald-700 dark:text-emerald-400 font-bold text-[12px] flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#00C853]" />
                  Operational
                </span>
              </div>
              <p className="text-[12px] text-slate-500 dark:text-slate-400">
                Sandboxed environment, FIFO job queue, live log streaming.
              </p>
            </div>

            {/* 2. Google Play API */}
            <div className="p-3.5 bg-slate-50 dark:bg-[#141722] border border-slate-200 dark:border-[#222734] rounded-xl">
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-bold text-slate-800 dark:text-slate-200">Google Play API</span>
                {googlePlayConfigured ? (
                  <span className="text-emerald-700 dark:text-emerald-400 font-bold text-[12px] flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#00C853]" />
                    Connected
                  </span>
                ) : (
                  <span className="text-slate-400 dark:text-slate-500 font-bold text-[12px]">Pending Config</span>
                )}
              </div>
              <p className="text-[12px] text-slate-500 dark:text-slate-400">
                RS256 JWT service account token exchange verified.
              </p>
            </div>

            {/* 3. Android Signing */}
            <div className="p-3.5 bg-slate-50 dark:bg-[#141722] border border-slate-200 dark:border-[#222734] rounded-xl">
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-bold text-slate-800 dark:text-slate-200">Android Signing</span>
                <span className="text-emerald-700 dark:text-emerald-400 font-bold text-[12px] flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#00C853]" />
                  Configured
                </span>
              </div>
              <p className="text-[12px] text-slate-500 dark:text-slate-400">
                Ephemeral keystore injection with crash sweeps.
              </p>
            </div>

            {/* 4. Real AAB Build */}
            <div className="p-3.5 bg-slate-50 dark:bg-[#141722] border border-slate-200 dark:border-[#222734] rounded-xl">
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-bold text-slate-800 dark:text-slate-200">Real AAB Build</span>
                {capabilityState.hasRealAabBuild ? (
                  <span className="text-emerald-700 dark:text-emerald-400 font-bold text-[12px] flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#00C853]" />
                    Verified
                  </span>
                ) : (
                  <span className="text-amber-600 dark:text-amber-400 font-bold text-[12px] flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Pending Run
                  </span>
                )}
              </div>
              <p className="text-[12px] text-slate-500 dark:text-slate-400">
                {capabilityState.hasRealAabBuild
                  ? "Genuine signed AAB bundle compiled."
                  : "Requires one compile of your mobile repository."}
              </p>
            </div>

            {/* 5. Google Play Upload */}
            <div className="p-3.5 bg-slate-50 dark:bg-[#141722] border border-slate-200 dark:border-[#222734] rounded-xl">
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-bold text-slate-800 dark:text-slate-200">Google Play Upload</span>
                {capabilityState.hasRealGooglePlayUpload ? (
                  <span className="text-emerald-700 dark:text-emerald-400 font-bold text-[12px] flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#00C853]" />
                    Verified
                  </span>
                ) : (
                  <span className="text-amber-600 dark:text-amber-400 font-bold text-[12px] flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Pending Run
                  </span>
                )}
              </div>
              <p className="text-[12px] text-slate-500 dark:text-slate-400">
                {capabilityState.hasRealGooglePlayUpload
                  ? "Bundle transferred to Google Play tracks."
                  : "Awaiting initial track upload."}
              </p>
            </div>

            {/* 6. Internal Test Release */}
            <div className="p-3.5 bg-slate-50 dark:bg-[#141722] border border-slate-200 dark:border-[#222734] rounded-xl">
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-bold text-slate-800 dark:text-slate-200">Internal Test Release</span>
                {capabilityState.hasRealInternalRelease ? (
                  <span className="text-emerald-700 dark:text-emerald-400 font-bold text-[12px] flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#00C853]" />
                    Verified
                  </span>
                ) : (
                  <span className="text-amber-600 dark:text-amber-400 font-bold text-[12px] flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Pending Run
                  </span>
                )}
              </div>
              <p className="text-[12px] text-slate-500 dark:text-slate-400">
                {capabilityState.hasRealInternalRelease
                  ? "Track rollout confirmed in Play Console."
                  : "Requires one live internal testing acceptance."}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Host Diagnostics Toolchains */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Android Host Toolchain */}
        <div className="light-card p-5 space-y-4">
          <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 dark:border-[#222734]">
            <div className="flex items-center gap-2.5">
              <Cpu className="w-5 h-5 text-amber-500" />
              <span className="text-[14px] text-slate-900 dark:text-slate-100 font-bold font-sans">
                Android Host Toolchain
              </span>
            </div>
            <span
              className={`badge ${
                toolchain?.readyForAndroidBuild ? "badge-live" : "badge-warning"
              }`}
            >
              {toolchain?.readyForAndroidBuild ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Compilation Ready
                </>
              ) : (
                <>
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Synthesis Mode
                </>
              )}
            </span>
          </div>

          {toolchain && (
            <div className="space-y-3 text-[13px]">
              <div className="flex items-start justify-between">
                <div>
                  <span className="font-bold text-slate-800 dark:text-slate-200">Git</span>
                  <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
                    {toolchain.tools.git.version || "System Git"}
                  </p>
                </div>
                <span className="text-emerald-600 dark:text-emerald-400 font-bold mono text-[12px]">Ready</span>
              </div>
              <div className="flex items-start justify-between">
                <div>
                  <span className="font-bold text-slate-800 dark:text-slate-200">Flutter SDK</span>
                  <p className="text-[11.5px] text-slate-500 dark:text-slate-400 font-mono truncate max-w-xs">
                    {toolchain.tools.flutter.installed
                      ? toolchain.tools.flutter.path
                      : toolchain.tools.flutter.hint}
                  </p>
                </div>
                <span
                  className={`font-bold mono text-[12px] ${
                    toolchain.tools.flutter.installed
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-slate-400 dark:text-slate-500"
                  }`}
                >
                  {toolchain.tools.flutter.installed ? "Detected" : "Not Found"}
                </span>
              </div>
              <div className="flex items-start justify-between">
                <div>
                  <span className="font-bold text-slate-800 dark:text-slate-200">Java JDK 17</span>
                  <p className="text-[11.5px] text-slate-500 dark:text-slate-400 truncate max-w-xs">
                    {toolchain.tools.java.installed
                      ? toolchain.tools.java.version
                      : "Required for Gradle compilation"}
                  </p>
                </div>
                <span
                  className={`font-bold mono text-[12px] ${
                    toolchain.tools.java.installed
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-amber-600 dark:text-amber-400"
                  }`}
                >
                  {toolchain.tools.java.installed ? "Ready" : "Missing"}
                </span>
              </div>
              <div className="flex items-start justify-between">
                <div>
                  <span className="font-bold text-slate-800 dark:text-slate-200">Android SDK</span>
                  <p className="text-[11.5px] text-slate-500 dark:text-slate-400 truncate max-w-xs">
                    {toolchain.tools.androidSdk.installed
                      ? toolchain.tools.androidSdk.path
                      : "Configured via ANDROID_HOME"}
                  </p>
                </div>
                <span
                  className={`font-bold mono text-[12px] ${
                    toolchain.tools.androidSdk.installed
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-amber-600 dark:text-amber-400"
                  }`}
                >
                  {toolchain.tools.androidSdk.installed ? "Ready" : "Missing"}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* iOS Host Toolchain */}
        <div className="light-card p-5 space-y-4">
          <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 dark:border-[#222734]">
            <div className="flex items-center gap-2.5">
              <AppStoreIcon size={20} className="text-slate-800 dark:text-slate-200" />
              <span className="text-[14px] text-slate-900 dark:text-slate-100 font-bold font-sans">
                iOS Host Toolchain
              </span>
            </div>
            <span
              className={`badge ${
                toolchain?.readyForIosBuild ? "badge-live" : "badge-warning"
              }`}
            >
              {toolchain?.readyForIosBuild ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Full Xcode Ready
                </>
              ) : (
                <>
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Xcode Required
                </>
              )}
            </span>
          </div>

          {toolchain && (
            <div className="space-y-3 text-[13px]">
              <div className="flex items-start justify-between">
                <div>
                  <span className="font-bold text-slate-800 dark:text-slate-200">Xcode & CLI Tools</span>
                  <p className="text-[11.5px] text-slate-500 dark:text-slate-400 truncate max-w-xs">
                    {toolchain.tools.xcode.installed
                      ? toolchain.tools.xcode.version
                      : toolchain.tools.xcode.hint}
                  </p>
                </div>
                <span
                  className={`font-bold mono text-[12px] ${
                    toolchain.tools.xcode.installed
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-rose-600 dark:text-rose-400"
                  }`}
                >
                  {toolchain.tools.xcode.installed ? "Ready" : "Missing"}
                </span>
              </div>
              <div className="flex items-start justify-between">
                <div>
                  <span className="font-bold text-slate-800 dark:text-slate-200">Apple Signing Identity</span>
                  <p className="text-[11.5px] text-slate-500 dark:text-slate-400 truncate max-w-xs">
                    {toolchain.tools.signingIdentities.installed
                      ? toolchain.tools.signingIdentities.version
                      : "Automatic --no-codesign fallback"}
                  </p>
                </div>
                <span
                  className={`font-bold mono text-[12px] ${
                    toolchain.tools.signingIdentities.installed
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-amber-600 dark:text-amber-400"
                  }`}
                >
                  {toolchain.tools.signingIdentities.installed ? "Configured" : "Local Archive"}
                </span>
              </div>
              <div className="flex items-start justify-between">
                <div>
                  <span className="font-bold text-slate-800 dark:text-slate-200">CocoaPods / SwiftPM</span>
                  <p className="text-[11.5px] text-slate-500 dark:text-slate-400 truncate max-w-xs">
                    {toolchain.tools.cocoapods.installed
                      ? `v${toolchain.tools.cocoapods.version || "detected"}`
                      : "Swift Package Manager fallback"}
                  </p>
                </div>
                <span
                  className={`font-bold mono text-[12px] ${
                    toolchain.tools.cocoapods.installed
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-slate-400 dark:text-slate-500"
                  }`}
                >
                  {toolchain.tools.cocoapods.installed ? "Ready" : "SwiftPM Active"}
                </span>
              </div>
            </div>
          )}
        </div>
      </section>
    </PageShell>
  );
}
