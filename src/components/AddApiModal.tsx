"use client";

import { useState } from "react";
import {
  Modal,
  Button,
  SecretInput,
} from "@/components/ui";
import {
  Key,
  CheckCircle2,
  AlertCircle,
  Upload,
  ExternalLink,
  ShieldCheck,
  FileCode,
  FileCheck,
  Eye,
  EyeOff,
  X,
  Database,
} from "lucide-react";
import { GooglePlayIcon, AppStoreIcon, GitHubIcon, SupabaseIcon } from "@/components/Icons";
import { getLocalVault, setLocalVault } from "@/lib/credentials/client-vault";

type ProviderType = "github" | "google-play" | "apple" | "keystore" | "supabase";

export function AddApiModal({
  open,
  onClose,
  initialTab = "github",
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  initialTab?: ProviderType;
  onSuccess?: () => void;
}) {
  const [activeTab, setActiveTab] = useState<ProviderType>(initialTab);

  // GitHub state
  const [ghToken, setGhToken] = useState("");
  const [ghTesting, setGhTesting] = useState(false);
  const [ghSaving, setGhSaving] = useState(false);
  const [ghTestResult, setGhTestResult] = useState<{
    valid: boolean;
    login?: string;
    name?: string;
    avatarUrl?: string;
    scopes?: string;
    error?: string;
  } | null>(null);

  // Google Play state
  const [gpKeyFormat, setGpKeyFormat] = useState<"json" | "p12">("json");
  const [gpJson, setGpJson] = useState("");
  const [gpParsed, setGpParsed] = useState<{
    client_email?: string;
    project_id?: string;
  } | null>(null);
  const [gpP12Base64, setGpP12Base64] = useState("");
  const [gpP12FileName, setGpP12FileName] = useState("");
  const [gpP12FileSize, setGpP12FileSize] = useState("");
  const [gpP12Email, setGpP12Email] = useState("");
  const [gpP12Password, setGpP12Password] = useState("notasecret");
  const [gpShowP12Pass, setGpShowP12Pass] = useState(false);
  const [gpTesting, setGpTesting] = useState(false);
  const [gpSaving, setGpSaving] = useState(false);
  const [gpTestResult, setGpTestResult] = useState<{
    valid: boolean;
    clientEmail?: string;
    projectId?: string;
    error?: string;
  } | null>(null);

  // Apple state
  const [appleIssuer, setAppleIssuer] = useState("");
  const [appleKeyId, setAppleKeyId] = useState("");
  const [applePrivateKey, setApplePrivateKey] = useState("");
  const [appleTesting, setAppleTesting] = useState(false);
  const [appleSaving, setAppleSaving] = useState(false);
  const [appleTestResult, setAppleTestResult] = useState<{
    valid: boolean;
    issuerIdMasked?: string;
    error?: string;
  } | null>(null);

  // Keystore state
  const [ksPath, setKsPath] = useState("");
  const [ksPassword, setKsPassword] = useState("");
  const [ksAlias, setKsAlias] = useState("");
  const [ksKeyPassword, setKsKeyPassword] = useState("");
  const [ksSaving, setKsSaving] = useState(false);

  // Supabase state
  const [sbUrl, setSbUrl] = useState("");
  const [sbKey, setSbKey] = useState("");
  const [sbTesting, setSbTesting] = useState(false);
  const [sbSaving, setSbSaving] = useState(false);
  const [sbTestResult, setSbTestResult] = useState<{
    valid: boolean;
    projectRef?: string;
    message?: string;
    error?: string;
  } | null>(null);

  // Global notification
  const [alert, setAlert] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // --- Handlers: GitHub ---
  async function testGitHub() {
    if (!ghToken.trim()) {
      setAlert({ type: "error", message: "Please enter a GitHub access token." });
      return;
    }
    setGhTesting(true);
    setGhTestResult(null);
    try {
      const res = await fetch("/api/credentials/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "github", data: { token: ghToken } }),
      });
      const data = await res.json();
      setGhTestResult(data);
      if (data.valid) {
        setAlert({
          type: "success",
          message: `Connected successfully as @${data.login}!`,
        });
      } else {
        setAlert({
          type: "error",
          message: data.error || "GitHub token authentication failed.",
        });
      }
    } catch {
      setAlert({ type: "error", message: "Failed to connect to test endpoint." });
    } finally {
      setGhTesting(false);
    }
  }

  async function saveGitHub() {
    if (!ghToken.trim()) return;
    setGhSaving(true);
    setLocalVault({ GITHUB_TOKEN: ghToken.trim() });
    try {
      const res = await fetch("/api/credentials", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-appflow-vault": JSON.stringify(getLocalVault()),
        },
        body: JSON.stringify({ type: "github", data: { token: ghToken } }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (data.vault) setLocalVault(data.vault);
        setAlert({
          type: "success",
          message: "GitHub API credentials saved to server securely.",
        });
        setGhToken("");
        onSuccess?.();
      } else {
        setAlert({ type: "error", message: data.error || "Failed to save." });
      }
    } catch {
      setAlert({ type: "error", message: "Network error saving credentials." });
    } finally {
      setGhSaving(false);
    }
  }

  // --- Handlers: Google Play ---
  function handleGooglePlayFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const isP12 =
      file.name.toLowerCase().endsWith(".p12") ||
      file.name.toLowerCase().endsWith(".pfx") ||
      file.type === "application/x-pkcs12";

    if (isP12) {
      setGpKeyFormat("p12");
      setGpP12FileName(file.name);
      setGpP12FileSize(`${(file.size / 1024).toFixed(1)} KB`);
      const reader = new FileReader();
      reader.onload = (event) => {
        const arrayBuf = event.target?.result as ArrayBuffer;
        if (arrayBuf) {
          const bytes = new Uint8Array(arrayBuf);
          let binary = "";
          for (let i = 0; i < bytes.byteLength; i++) {
            binary += String.fromCharCode(bytes[i]);
          }
          const b64 = btoa(binary);
          setGpP12Base64(b64);
        }
      };
      reader.readAsArrayBuffer(file);
    } else {
      setGpKeyFormat("json");
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        setGpJson(content);
        try {
          const parsed = JSON.parse(content);
          setGpParsed({
            client_email: parsed.client_email,
            project_id: parsed.project_id,
          });
        } catch {
          setGpParsed(null);
        }
      };
      reader.readAsText(file);
    }
  }

  function handleGooglePlayTextChange(val: string) {
    setGpJson(val);
    try {
      const parsed = JSON.parse(val);
      setGpParsed({
        client_email: parsed.client_email,
        project_id: parsed.project_id,
      });
    } catch {
      setGpParsed(null);
    }
  }

  function clearGooglePlayP12() {
    setGpP12Base64("");
    setGpP12FileName("");
    setGpP12FileSize("");
  }

  async function testGooglePlay() {
    if (gpKeyFormat === "p12") {
      if (!gpP12Base64) {
        setAlert({
          type: "error",
          message: "Please upload your Google service-account .p12 key file.",
        });
        return;
      }
      if (!gpP12Email.trim()) {
        setAlert({
          type: "error",
          message: "Please provide the service account client email for the P12 key.",
        });
        return;
      }
    } else {
      if (!gpJson.trim()) {
        setAlert({
          type: "error",
          message: "Please upload or paste your service-account JSON key.",
        });
        return;
      }
    }

    setGpTesting(true);
    setGpTestResult(null);
    try {
      const payload =
        gpKeyFormat === "p12"
          ? {
              type: "google-play",
              data: {
                p12Base64: gpP12Base64,
                clientEmail: gpP12Email.trim(),
                password: gpP12Password,
                fileName: gpP12FileName,
              },
            }
          : {
              type: "google-play",
              data: { jsonContent: gpJson },
            };

      const res = await fetch("/api/credentials/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      setGpTestResult(data);
      if (data.valid) {
        setAlert({
          type: "success",
          message: `Service account verified: ${data.clientEmail}`,
        });
      } else {
        setAlert({
          type: "error",
          message: data.error || "Google Play service account authentication failed.",
        });
      }
    } catch {
      setAlert({ type: "error", message: "Failed to connect to Google OAuth." });
    } finally {
      setGpTesting(false);
    }
  }

  async function saveGooglePlay() {
    if (gpKeyFormat === "p12") {
      if (!gpP12Base64 || !gpP12Email.trim()) return;
    } else {
      if (!gpJson.trim()) return;
    }

    setGpSaving(true);
    if (gpKeyFormat === "json") {
      setLocalVault({ GOOGLE_SERVICE_ACCOUNT_JSON: gpJson.trim() });
    }

    try {
      const payload =
        gpKeyFormat === "p12"
          ? {
              type: "google-play",
              data: {
                p12Base64: gpP12Base64,
                clientEmail: gpP12Email.trim(),
                password: gpP12Password,
                fileName: gpP12FileName,
              },
            }
          : {
              type: "google-play",
              data: { jsonContent: gpJson },
            };

      const res = await fetch("/api/credentials", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-appflow-vault": JSON.stringify(getLocalVault()),
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (data.vault) setLocalVault(data.vault);
        setAlert({
          type: "success",
          message: "Google Play Console API credentials saved to server securely.",
        });
        setGpJson("");
        setGpP12Base64("");
        setGpP12FileName("");
        onSuccess?.();
      } else {
        setAlert({ type: "error", message: data.error || "Failed to save." });
      }
    } catch {
      setAlert({ type: "error", message: "Network error saving credentials." });
    } finally {
      setGpSaving(false);
    }
  }

  // --- Handlers: Apple ---
  function handleAppleP8File(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setApplePrivateKey(content);
    };
    reader.readAsText(file);
  }

  async function testApple() {
    if (!appleIssuer.trim() || !appleKeyId.trim() || !applePrivateKey.trim()) {
      setAlert({
        type: "error",
        message: "Issuer ID, Key ID, and Private Key (.p8) are required.",
      });
      return;
    }
    setAppleTesting(true);
    setAppleTestResult(null);
    try {
      const res = await fetch("/api/credentials/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "apple",
          data: {
            issuerId: appleIssuer,
            keyId: appleKeyId,
            privateKey: applePrivateKey,
          },
        }),
      });
      const data = await res.json();
      setAppleTestResult(data);
      if (data.valid) {
        setAlert({
          type: "success",
          message: "Apple App Store Connect connection verified!",
        });
      } else {
        setAlert({
          type: "error",
          message: data.error || "Apple authentication rejected.",
        });
      }
    } catch {
      setAlert({ type: "error", message: "Failed to connect to Apple API." });
    } finally {
      setAppleTesting(false);
    }
  }

  async function saveApple() {
    if (!appleIssuer.trim() || !appleKeyId.trim() || !applePrivateKey.trim()) return;
    setAppleSaving(true);
    setLocalVault({
      APPLE_ISSUER_ID: appleIssuer.trim(),
      APPLE_KEY_ID: appleKeyId.trim(),
      APPLE_PRIVATE_KEY: applePrivateKey.trim(),
    });
    try {
      const res = await fetch("/api/credentials", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-appflow-vault": JSON.stringify(getLocalVault()),
        },
        body: JSON.stringify({
          type: "apple",
          data: {
            issuerId: appleIssuer,
            keyId: appleKeyId,
            privateKey: applePrivateKey,
          },
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (data.vault) setLocalVault(data.vault);
        setAlert({
          type: "success",
          message: "Apple Developer credentials saved to server securely.",
        });
        setApplePrivateKey("");
        onSuccess?.();
      } else {
        setAlert({ type: "error", message: data.error || "Failed to save." });
      }
    } catch {
      setAlert({ type: "error", message: "Network error saving credentials." });
    } finally {
      setAppleSaving(false);
    }
  }

  // --- Handlers: Keystore ---
  async function saveKeystore() {
    if (!ksPath.trim() || !ksPassword.trim() || !ksAlias.trim()) {
      setAlert({
        type: "error",
        message: "Keystore path, password, and alias are required.",
      });
      return;
    }
    setKsSaving(true);
    setLocalVault({
      ANDROID_KEYSTORE_PATH: ksPath.trim(),
      ANDROID_KEYSTORE_PASSWORD: ksPassword.trim(),
      ANDROID_KEY_ALIAS: ksAlias.trim(),
      ...(ksKeyPassword ? { ANDROID_KEY_PASSWORD: ksKeyPassword.trim() } : {}),
    });
    try {
      const res = await fetch("/api/credentials", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-appflow-vault": JSON.stringify(getLocalVault()),
        },
        body: JSON.stringify({
          type: "keystore",
          data: {
            keystorePath: ksPath,
            password: ksPassword,
            alias: ksAlias,
            keyPassword: ksKeyPassword,
          },
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (data.vault) setLocalVault(data.vault);
        setAlert({
          type: "success",
          message: "Android keystore signing credentials saved securely.",
        });
        onSuccess?.();
      } else {
        setAlert({ type: "error", message: data.error || "Failed to save." });
      }
    } catch {
      setAlert({ type: "error", message: "Network error saving credentials." });
    } finally {
      setKsSaving(false);
    }
  }

  // --- Handlers: Supabase ---
  async function testSupabase() {
    if (!sbUrl.trim() || !sbKey.trim()) {
      setAlert({ type: "error", message: "Please enter both Supabase URL and Key." });
      return;
    }
    setSbTesting(true);
    setSbTestResult(null);
    try {
      const res = await fetch("/api/supabase/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: sbUrl.trim(), key: sbKey.trim() }),
      });
      const data = await res.json();
      setSbTestResult(data);
      if (data.valid) {
        setAlert({
          type: "success",
          message: data.message || "Supabase connection verified successfully!",
        });
      } else {
        setAlert({
          type: "error",
          message: data.error || "Supabase authentication failed.",
        });
      }
    } catch {
      setAlert({ type: "error", message: "Network error testing Supabase connection." });
    } finally {
      setSbTesting(false);
    }
  }

  async function saveSupabase() {
    if (!sbUrl.trim() || !sbKey.trim()) {
      setAlert({ type: "error", message: "Please enter both Supabase URL and Key." });
      return;
    }
    setSbSaving(true);
    setLocalVault({
      SUPABASE_URL: sbUrl.trim(),
      NEXT_PUBLIC_SUPABASE_URL: sbUrl.trim(),
      SUPABASE_SERVICE_ROLE_KEY: sbKey.trim(),
      SUPABASE_SECRET_KEY: sbKey.trim(),
      NEXT_PUBLIC_SUPABASE_ANON_KEY: sbKey.trim(),
    });
    try {
      const res = await fetch("/api/credentials", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-appflow-vault": JSON.stringify(getLocalVault()),
        },
        body: JSON.stringify({
          type: "supabase",
          data: { url: sbUrl.trim(), key: sbKey.trim() },
        }),
      });
      const data = await res.json();
      if (res.ok) {
        if (data.vault) setLocalVault(data.vault);
        setAlert({
          type: "success",
          message: "Supabase database credentials saved securely to server vault!",
        });
        onSuccess?.();
        setTimeout(onClose, 1200);
      } else {
        setAlert({
          type: "error",
          message: data.error || "Failed to save Supabase credentials.",
        });
      }
    } catch {
      setAlert({ type: "error", message: "Network error saving credentials." });
    } finally {
      setSbSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      maxWidth="max-w-2xl"
      title={
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-500/20 text-[#0071E3] dark:text-blue-400">
            <Key className="w-4 h-4" />
          </div>
          <span className="font-bold text-slate-900 dark:text-white">Connect Store & Developer Accounts</span>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Security architecture banner */}
        <div className="flex items-start gap-3 p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-500/10 border border-blue-100 dark:border-blue-500/30 text-[12.5px] text-slate-700 dark:text-slate-300">
          <ShieldCheck className="w-4 h-4 text-[#0071E3] dark:text-blue-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold text-slate-900 dark:text-white">Encrypted Server Vault:</span>{" "}
            <span className="text-slate-600 dark:text-slate-400">
              Credentials are stored securely in backend server environment (<code className="mono text-slate-800 dark:text-slate-200 bg-white dark:bg-[#181c26] px-1.5 py-0.5 rounded border border-blue-200 dark:border-blue-500/30">.env.local</code>). Client browsers never receive your raw private keys.
            </span>
          </div>
        </div>

        {/* Tab selection */}
        <div className="flex border-b border-slate-200 dark:border-[#222734] gap-1 pb-px overflow-x-auto custom-scrollbar">
          <button
            onClick={() => setActiveTab("github")}
            className={`flex items-center gap-2 px-4 py-2.5 text-[13px] font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap rounded-t-lg ${
              activeTab === "github"
                ? "border-[#0071E3] text-[#0071E3] dark:text-blue-400 bg-blue-50/60 dark:bg-blue-500/10"
                : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-[#181c26]/60"
            }`}
          >
            <GitHubIcon size={16} />
            <span>Git / GitHub</span>
          </button>
          <button
            onClick={() => setActiveTab("google-play")}
            className={`flex items-center gap-2 px-4 py-2.5 text-[13px] font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap rounded-t-lg ${
              activeTab === "google-play"
                ? "border-[#0071E3] text-[#0071E3] dark:text-blue-400 bg-blue-50/60 dark:bg-blue-500/10"
                : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-[#181c26]/60"
            }`}
          >
            <GooglePlayIcon size={16} />
            <span>Google Play Console</span>
          </button>
          <button
            onClick={() => setActiveTab("apple")}
            className={`flex items-center gap-2 px-4 py-2.5 text-[13px] font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap rounded-t-lg ${
              activeTab === "apple"
                ? "border-[#0071E3] text-[#0071E3] dark:text-blue-400 bg-blue-50/60 dark:bg-blue-500/10"
                : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-[#181c26]/60"
            }`}
          >
            <AppStoreIcon size={16} />
            <span>Apple App Store</span>
          </button>
          <button
            onClick={() => setActiveTab("keystore")}
            className={`flex items-center gap-2 px-4 py-2.5 text-[13px] font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap rounded-t-lg ${
              activeTab === "keystore"
                ? "border-[#0071E3] text-[#0071E3] dark:text-blue-400 bg-blue-50/60 dark:bg-blue-500/10"
                : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-[#181c26]/60"
            }`}
          >
            <Key className="w-4 h-4 text-amber-500" />
            <span>Android Keystore</span>
          </button>
          <button
            onClick={() => setActiveTab("supabase")}
            className={`flex items-center gap-2 px-4 py-2.5 text-[13px] font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap rounded-t-lg ${
              activeTab === "supabase"
                ? "border-[#0071E3] text-[#0071E3] dark:text-blue-400 bg-blue-50/60 dark:bg-blue-500/10"
                : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-[#181c26]/60"
            }`}
          >
            <SupabaseIcon size={16} />
            <span>Supabase Database</span>
          </button>
        </div>

        {/* Global Alert Notification */}
        {alert && (
          <div
            className={`flex items-center justify-between p-3.5 rounded-xl text-[12.5px] animate-fade-in border ${
              alert.type === "success"
                ? "bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-400"
                : "bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/30 text-rose-800 dark:text-rose-400"
            }`}
          >
            <div className="flex items-center gap-2.5">
              {alert.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              )}
              <span className="font-medium">{alert.message}</span>
            </div>
            <button
              onClick={() => setAlert(null)}
              className="text-[12px] text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 font-semibold cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Tab 1: GitHub / Git */}
        {activeTab === "github" && (
          <div className="space-y-4 animate-fade-in">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[13px] font-bold text-slate-800 dark:text-slate-200">
                  GitHub Personal Access Token (PAT)
                </label>
                <a
                  href="https://github.com/settings/tokens?type=beta"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[12px] text-[#0071E3] dark:text-blue-400 hover:underline flex items-center gap-1 font-semibold"
                >
                  Create token on GitHub <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <SecretInput
                value={ghToken}
                onChange={setGhToken}
                placeholder="ghp_... or github_pat_..."
              />
              <p className="mt-1.5 text-[11.5px] text-slate-500 dark:text-slate-400 leading-relaxed">
                Recommended: Fine-grained personal token with <code className="mono text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-[#181c26] px-1 py-0.5 rounded border border-slate-200 dark:border-[#262c3b]">Contents: Read & write</code> on your app repositories.
              </p>
            </div>

            {/* Test result display */}
            {ghTestResult && (
              <div
                className={`p-3.5 rounded-xl border text-[12.5px] flex items-center gap-3 ${
                  ghTestResult.valid
                    ? "bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-900 dark:text-emerald-300"
                    : "bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/30 text-rose-900 dark:text-rose-300"
                }`}
              >
                {ghTestResult.avatarUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={ghTestResult.avatarUrl}
                    alt={ghTestResult.login}
                    className="w-10 h-10 rounded-full border border-slate-200 dark:border-[#262c3b] shadow-sm"
                  />
                )}
                <div>
                  <div className="font-bold">
                    {ghTestResult.valid
                      ? `Authenticated as @${ghTestResult.login}`
                      : "Verification Failed"}
                  </div>
                  <div className="text-[11.5px] text-slate-600 dark:text-slate-400">
                    {ghTestResult.valid
                      ? `Scopes: ${ghTestResult.scopes || "fine-grained repo access"}`
                      : ghTestResult.error}
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-[#222734]">
              <Button
                variant="secondary"
                onClick={testGitHub}
                loading={ghTesting}
                disabled={!ghToken.trim()}
              >
                Test Connection
              </Button>
              <Button
                variant="primary"
                onClick={saveGitHub}
                loading={ghSaving}
                disabled={!ghToken.trim()}
              >
                Save & Connect Git
              </Button>
            </div>
          </div>
        )}

        {/* Tab 2: Google Play Console */}
        {activeTab === "google-play" && (
          <div className="space-y-4 animate-fade-in">
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <label className="text-[13px] font-bold text-slate-800 dark:text-slate-200">
                    Google Play Service Account Key
                  </label>
                  <div className="flex items-center p-0.5 bg-slate-100 dark:bg-[#181c26] rounded-lg border border-slate-200 dark:border-[#262c3b] text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setGpKeyFormat("json")}
                      className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                        gpKeyFormat === "json"
                          ? "bg-white dark:bg-[#222734] text-[#0071E3] dark:text-blue-400 shadow-sm font-bold"
                          : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                      }`}
                    >
                      JSON Key
                    </button>
                    <button
                      type="button"
                      onClick={() => setGpKeyFormat("p12")}
                      className={`px-2.5 py-1 rounded-md transition-all cursor-pointer flex items-center gap-1 ${
                        gpKeyFormat === "p12"
                          ? "bg-white dark:bg-[#222734] text-[#0071E3] dark:text-blue-400 shadow-sm font-bold"
                          : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                      }`}
                    >
                      <span>P12 Key</span>
                      <span className="px-1 py-0.2 text-[9px] bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 rounded font-bold">
                        .p12
                      </span>
                    </button>
                  </div>
                </div>
                <a
                  href="https://play.google.com/console/developers/api-access"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[12px] text-[#0071E3] dark:text-blue-400 hover:underline flex items-center gap-1 font-semibold"
                >
                  Play Console API Access <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              {/* Upload box */}
              <div className="border-2 border-dashed border-slate-300 dark:border-[#262c3b] hover:border-[#0071E3] p-4 rounded-xl text-center bg-slate-50/70 dark:bg-[#181c26] transition-colors mb-3">
                <input
                  type="file"
                  accept=".json,.p12,.pfx,application/json,application/x-pkcs12"
                  onChange={handleGooglePlayFile}
                  id="gp-file-input"
                  className="hidden"
                />
                <label
                  htmlFor="gp-file-input"
                  className="cursor-pointer flex flex-col items-center gap-1.5"
                >
                  <Upload className="w-6 h-6 text-[#0071E3] dark:text-blue-400" />
                  <span className="text-[13px] font-bold text-slate-800 dark:text-slate-200">
                    Click to select <code className="mono text-slate-900 dark:text-white">service-account.json</code> or <code className="mono text-blue-600 dark:text-blue-400">.p12</code> file
                  </span>
                  <span className="text-[11.5px] text-slate-500 dark:text-slate-400">
                    Supports Google Cloud JSON keys & PKCS#12 (.p12 / .pfx) keys
                  </span>
                </label>
              </div>

              {/* Format View 1: P12 */}
              {gpKeyFormat === "p12" && (
                <div className="space-y-3 animate-fade-in">
                  {gpP12FileName ? (
                    <div className="flex items-center justify-between p-3 bg-blue-50/60 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 rounded-xl">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-blue-500/15 text-[#0071E3] dark:text-blue-400 flex items-center justify-center font-bold text-[11px]">
                          P12
                        </div>
                        <div>
                          <div className="text-[12.5px] font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                            <span>{gpP12FileName}</span>
                            <span className="text-[10.5px] font-medium text-slate-500">
                              ({gpP12FileSize})
                            </span>
                          </div>
                          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                            PKCS#12 key archive loaded
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={clearGooglePlayP12}
                        className="p-1 rounded-md text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                        title="Remove file"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="p-3 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl text-[12px] text-amber-800 dark:text-amber-300">
                      Please choose your Google Service Account <code className="mono font-bold">.p12</code> file using the file selector above.
                    </div>
                  )}

                  <div>
                    <label className="text-[12.5px] font-bold text-slate-800 dark:text-slate-200 block mb-1">
                      Service Account Client Email <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="email"
                      value={gpP12Email}
                      onChange={(e) => setGpP12Email(e.target.value)}
                      placeholder="e.g. appflow-publisher@project-id.iam.gserviceaccount.com"
                      className="w-full bg-white dark:bg-[#141722] border border-slate-300 dark:border-[#262c3b] px-3.5 py-2 text-[12.5px] text-slate-900 dark:text-white mono rounded-[10px] focus:outline-none focus:border-[#0071E3] focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900/30"
                    />
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      Located in Google Cloud Console under <strong>IAM & Admin &gt; Service Accounts</strong>.
                    </p>
                  </div>

                  <div>
                    <label className="text-[12.5px] font-bold text-slate-800 dark:text-slate-200 block mb-1">
                      P12 Passphrase
                    </label>
                    <div className="relative">
                      <input
                        type={gpShowP12Pass ? "text" : "password"}
                        value={gpP12Password}
                        onChange={(e) => setGpP12Password(e.target.value)}
                        placeholder="notasecret"
                        className="w-full bg-white dark:bg-[#141722] border border-slate-300 dark:border-[#262c3b] px-3.5 py-2 pr-10 text-[12.5px] text-slate-900 dark:text-white mono rounded-[10px] focus:outline-none focus:border-[#0071E3] focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900/30"
                      />
                      <button
                        type="button"
                        onClick={() => setGpShowP12Pass(!gpShowP12Pass)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                      >
                        {gpShowP12Pass ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      Standard default password generated by Google Cloud for P12 keys is <code className="mono text-slate-800 dark:text-slate-200">notasecret</code>.
                    </p>
                  </div>
                </div>
              )}

              {/* Format View 2: JSON */}
              {gpKeyFormat === "json" && (
                <div className="space-y-2 animate-fade-in">
                  <textarea
                    rows={5}
                    value={gpJson}
                    onChange={(e) => handleGooglePlayTextChange(e.target.value)}
                    placeholder='{"type": "service_account", "project_id": "...", "private_key": "..."}'
                    className="w-full bg-white dark:bg-[#141722] border border-slate-300 dark:border-[#262c3b] p-3 text-[12px] text-slate-900 dark:text-white mono focus:outline-none focus:border-[#0071E3] focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900/30 rounded-xl custom-scrollbar"
                  />

                  {/* Parsed summary preview */}
                  {gpParsed && (
                    <div className="mt-2.5 p-3 bg-slate-50 dark:bg-[#181c26] border border-slate-200 dark:border-[#222734] rounded-xl text-[12px] space-y-1">
                      <div className="text-slate-600 dark:text-slate-400">
                        Client Email: <span className="mono font-bold text-slate-900 dark:text-white">{gpParsed.client_email}</span>
                      </div>
                      <div className="text-slate-600 dark:text-slate-400">
                        Project ID: <span className="mono font-bold text-slate-900 dark:text-white">{gpParsed.project_id}</span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Test result display */}
            {gpTestResult && (
              <div
                className={`p-3.5 rounded-xl border text-[12.5px] ${
                  gpTestResult.valid
                    ? "bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-900 dark:text-emerald-300"
                    : "bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/30 text-rose-900 dark:text-rose-300"
                }`}
              >
                <div className="font-bold">
                  {gpTestResult.valid
                    ? "OAuth2 RS256 JWT Token Exchange Succeeded"
                    : "Google Play Verification Failed"}
                </div>
                <div className="text-[11.5px] mt-0.5 text-slate-600 dark:text-slate-400">
                  {gpTestResult.valid
                    ? `Authenticated account: ${gpTestResult.clientEmail} (Project: ${gpTestResult.projectId})`
                    : gpTestResult.error}
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-[#222734]">
              <Button
                variant="secondary"
                onClick={testGooglePlay}
                loading={gpTesting}
                disabled={
                  gpKeyFormat === "p12"
                    ? !gpP12Base64 || !gpP12Email.trim()
                    : !gpJson.trim()
                }
              >
                Test Authentication
              </Button>
              <Button
                variant="primary"
                onClick={saveGooglePlay}
                loading={gpSaving}
                disabled={
                  gpKeyFormat === "p12"
                    ? !gpP12Base64 || !gpP12Email.trim()
                    : !gpJson.trim()
                }
              >
                Save & Connect Google Play
              </Button>
            </div>
          </div>
        )}

        {/* Tab 3: Apple App Store Connect */}
        {activeTab === "apple" && (
          <div className="space-y-4 animate-fade-in">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[12.5px] font-bold text-slate-800 dark:text-slate-200 block mb-1">
                  Issuer ID (UUID)
                </label>
                <input
                  type="text"
                  value={appleIssuer}
                  onChange={(e) => setAppleIssuer(e.target.value)}
                  placeholder="e.g. 57246542-96fe-1a63-e053-..."
                  className="w-full bg-white dark:bg-[#141722] border border-slate-300 dark:border-[#262c3b] px-3.5 py-2 text-[12.5px] text-slate-900 dark:text-white mono rounded-[10px] focus:outline-none focus:border-[#0071E3] focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900/30"
                />
              </div>
              <div>
                <label className="text-[12.5px] font-bold text-slate-800 dark:text-slate-200 block mb-1">
                  Key ID (10 alphanumeric)
                </label>
                <input
                  type="text"
                  value={appleKeyId}
                  onChange={(e) => setAppleKeyId(e.target.value)}
                  placeholder="e.g. 2X9R4HXF34"
                  className="w-full bg-white dark:bg-[#141722] border border-slate-300 dark:border-[#262c3b] px-3.5 py-2 text-[12.5px] text-slate-900 dark:text-white mono rounded-[10px] focus:outline-none focus:border-[#0071E3] focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900/30"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[12.5px] font-bold text-slate-800 dark:text-slate-200">
                  Private Key (.p8)
                </label>
                <a
                  href="https://appstoreconnect.apple.com/access/integrations/api"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[12px] text-[#0071E3] dark:text-blue-400 hover:underline flex items-center gap-1 font-semibold"
                >
                  App Store Connect Keys <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              {/* Upload button for .p8 */}
              <div className="mb-2.5">
                <input
                  type="file"
                  accept=".p8,text/plain"
                  onChange={handleAppleP8File}
                  id="apple-p8-file"
                  className="hidden"
                />
                <label
                  htmlFor="apple-p8-file"
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-[12.5px] font-medium bg-slate-50 dark:bg-[#181c26] border border-slate-300 dark:border-[#262c3b] hover:border-[#0071E3] hover:bg-blue-50/50 dark:hover:bg-blue-900/20 cursor-pointer rounded-xl text-slate-800 dark:text-slate-200 transition-colors"
                >
                  <FileCode className="w-4 h-4 text-[#0071E3] dark:text-blue-400" />
                  <span>Choose AuthKey_XXXXX.p8 file</span>
                </label>
              </div>

              <textarea
                rows={4}
                value={applePrivateKey}
                onChange={(e) => setApplePrivateKey(e.target.value)}
                placeholder="-----BEGIN PRIVATE KEY-----&#10;MIGTAgEAMBMGByqGSM49AgEGCCqGSM49AwEHBHkwdwIBAQQg...&#10;-----END PRIVATE KEY-----"
                className="w-full bg-white dark:bg-[#141722] border border-slate-300 dark:border-[#262c3b] p-3 text-[12px] text-slate-900 dark:text-white mono focus:outline-none focus:border-[#0071E3] focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900/30 rounded-xl custom-scrollbar"
              />
            </div>

            {/* Test result display */}
            {appleTestResult && (
              <div
                className={`p-3.5 rounded-xl border text-[12.5px] ${
                  appleTestResult.valid
                    ? "bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-900 dark:text-emerald-300"
                    : "bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/30 text-rose-900 dark:text-rose-300"
                }`}
              >
                <div className="font-bold">
                  {appleTestResult.valid
                    ? "App Store Connect API Verified"
                    : "Apple Verification Failed"}
                </div>
                <div className="text-[11.5px] mt-0.5 text-slate-600 dark:text-slate-400">
                  {appleTestResult.valid
                    ? `Authenticated Issuer: ${appleTestResult.issuerIdMasked}`
                    : appleTestResult.error}
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-[#222734]">
              <Button
                variant="secondary"
                onClick={testApple}
                loading={appleTesting}
                disabled={!appleIssuer || !appleKeyId || !applePrivateKey}
              >
                Test Connection
              </Button>
              <Button
                variant="primary"
                onClick={saveApple}
                loading={appleSaving}
                disabled={!appleIssuer || !appleKeyId || !applePrivateKey}
              >
                Save & Connect Apple
              </Button>
            </div>
          </div>
        )}

        {/* Tab 4: Keystore */}
        {activeTab === "keystore" && (
          <div className="space-y-4 animate-fade-in">
            <p className="text-[12.5px] text-slate-600 dark:text-slate-400 leading-relaxed">
              Configure upload keystore credentials used by the build worker to cryptographically sign production AAB bundles for Google Play.
            </p>

            <div className="space-y-3">
              <div>
                <label className="text-[12.5px] font-bold text-slate-800 dark:text-slate-200 block mb-1">
                  Keystore File Path (.jks / .keystore)
                </label>
                <input
                  type="text"
                  value={ksPath}
                  onChange={(e) => setKsPath(e.target.value)}
                  placeholder="/Users/username/Desktop/upload-keystore.jks"
                  className="w-full bg-white dark:bg-[#141722] border border-slate-300 dark:border-[#262c3b] px-3.5 py-2 text-[12.5px] text-slate-900 dark:text-white mono rounded-[10px] focus:outline-none focus:border-[#0071E3] focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900/30"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[12.5px] font-bold text-slate-800 dark:text-slate-200 block mb-1">
                    Keystore Password
                  </label>
                  <SecretInput
                    value={ksPassword}
                    onChange={setKsPassword}
                    placeholder="Keystore password"
                  />
                </div>
                <div>
                  <label className="text-[12.5px] font-bold text-slate-800 dark:text-slate-200 block mb-1">
                    Key Alias
                  </label>
                  <input
                    type="text"
                    value={ksAlias}
                    onChange={(e) => setKsAlias(e.target.value)}
                    placeholder="e.g. upload or key0"
                    className="w-full bg-white dark:bg-[#141722] border border-slate-300 dark:border-[#262c3b] px-3.5 py-2 text-[12.5px] text-slate-900 dark:text-white mono rounded-[10px] focus:outline-none focus:border-[#0071E3] focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900/30"
                  />
                </div>
              </div>
              <div>
                <label className="text-[12.5px] font-bold text-slate-800 dark:text-slate-200 block mb-1">
                  Key Password (Optional, if different from keystore password)
                </label>
                <SecretInput
                  value={ksKeyPassword}
                  onChange={setKsKeyPassword}
                  placeholder="Leave blank if same as keystore"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-[#222734]">
              <Button
                variant="primary"
                onClick={saveKeystore}
                loading={ksSaving}
                disabled={!ksPath || !ksPassword || !ksAlias}
              >
                Save Keystore Configuration
              </Button>
            </div>
          </div>
        )}

        {/* --- SUPABASE TAB --- */}
        {activeTab === "supabase" && (
          <div className="space-y-5 animate-fade-in">
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-[#141722] border border-slate-200 dark:border-[#222734]">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-600 dark:text-emerald-400">
                  <SupabaseIcon size={20} />
                </div>
                <div>
                  <h4 className="text-[13.5px] font-bold text-slate-900 dark:text-white">
                    Supabase PostgreSQL Connection
                  </h4>
                  <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
                    Eliminates localStorage and provides centralized persistence for apps, builds, and pipelines.
                  </p>
                </div>
              </div>
              <a
                href="https://supabase.com/dashboard"
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 text-xs text-[#0071E3] dark:text-blue-400 hover:underline font-semibold"
              >
                <span>Dashboard</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="text-[12.5px] font-bold text-slate-800 dark:text-slate-200 block mb-1">
                  Supabase Project URL
                </label>
                <input
                  type="text"
                  value={sbUrl}
                  onChange={(e) => setSbUrl(e.target.value)}
                  placeholder="https://your-project.supabase.co"
                  className="w-full bg-white dark:bg-[#141722] border border-slate-300 dark:border-[#262c3b] px-3.5 py-2 text-[12.5px] text-slate-900 dark:text-white mono rounded-[10px] focus:outline-none focus:border-[#0071E3] focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900/30"
                />
              </div>

              <div>
                <label className="text-[12.5px] font-bold text-slate-800 dark:text-slate-200 block mb-1">
                  Supabase Secret Key / Service Role Key
                </label>
                <SecretInput
                  value={sbKey}
                  onChange={setSbKey}
                  placeholder="sb_secret_... or eyJhbGciOi..."
                />
                <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                  Use your project service_role secret key for unrestricted server-side pipeline persistence.
                </p>
              </div>

              {sbTestResult && (
                <div
                  className={`p-3.5 rounded-xl border text-xs flex items-center gap-2.5 ${
                    sbTestResult.valid
                      ? "bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-400"
                      : "bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/30 text-rose-800 dark:text-rose-400"
                  }`}
                >
                  {sbTestResult.valid ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                  )}
                  <span>
                    {sbTestResult.valid
                      ? `Successfully connected to Supabase (Project: ${sbTestResult.projectRef || "Verified"})!`
                      : sbTestResult.error || "Connection test failed."}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-[#222734]">
              <Button
                variant="secondary"
                onClick={testSupabase}
                loading={sbTesting}
                disabled={!sbUrl || !sbKey}
              >
                Test Connection
              </Button>
              <Button
                variant="primary"
                onClick={saveSupabase}
                loading={sbSaving}
                disabled={!sbUrl || !sbKey}
              >
                Save Supabase Configuration
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
