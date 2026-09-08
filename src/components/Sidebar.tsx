"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutGrid,
  Boxes,
  GitBranch,
  Hammer,
  Rocket,
  KeyRound,
  Users,
  Zap,
  Activity,
  Settings,
  X,
} from "lucide-react";
import { GooglePlayIcon, AppStoreIcon, GitHubIcon, DeployLogo } from "@/components/Icons";
import { getVaultHeaders } from "@/lib/credentials/client-vault";

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutGrid },
  { href: "/apps", label: "Apps", icon: Boxes },
  { href: "/github", label: "GitHub", icon: GitBranch },
  { href: "/builds", label: "Builds", icon: Hammer },
  { href: "/releases", label: "Releases", icon: Rocket },
  { href: "/automations", label: "Automations", icon: Zap },
  { href: "/team", label: "Team", icon: Users },
  { href: "/credentials", label: "Credentials & APIs", icon: KeyRound },
  { href: "/activity", label: "Activity", icon: Activity },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const [apiStatus, setApiStatus] = useState<{
    github: boolean;
    googlePlay: boolean;
    apple: boolean;
  }>({ github: false, googlePlay: false, apple: false });

  useEffect(() => {
    function loadStatus() {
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

    loadStatus();
    window.addEventListener("appflow-credentials-updated", loadStatus);
    const interval = setInterval(loadStatus, 5000);
    return () => {
      window.removeEventListener("appflow-credentials-updated", loadStatus);
      clearInterval(interval);
    };
  }, [pathname]);

  return (
    <div className="flex flex-col h-full bg-white dark:bg-[#0d1017] select-none transition-colors">
      {/* Brand Header */}
      <div className="h-16 flex items-center justify-between px-5 border-b border-slate-200/80 dark:border-[#222734] bg-white dark:bg-[#0d1017]">
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center gap-2.5 transition-opacity hover:opacity-90"
        >
          <DeployLogo size={32} />
        </Link>
        <span className="badge badge-live text-[10px]">v1.0</span>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto custom-scrollbar">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active =
            href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              className={`group flex items-center justify-between px-3.5 py-2.5 text-[13px] rounded-xl transition-all duration-150 ${
                active
                  ? "bg-blue-50 dark:bg-blue-500/15 text-[#0071E3] dark:text-blue-400 font-semibold shadow-xs border border-blue-100 dark:border-blue-500/25"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-[#181c26] font-medium"
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon
                  size={17}
                  strokeWidth={active ? 2.2 : 1.8}
                  className={`transition-colors ${
                    active
                      ? "text-[#0071E3] dark:text-blue-400"
                      : "text-slate-400 dark:text-slate-500 group-hover:text-slate-700 dark:group-hover:text-slate-300"
                  }`}
                />
                <span>{label}</span>
              </div>
              {href === "/credentials" && (
                <div className="flex items-center gap-1">
                  <span
                    title={apiStatus.github ? "GitHub Active" : "GitHub Inactive"}
                    className={`w-2 h-2 rounded-full ${
                      apiStatus.github ? "bg-[#00C853]" : "bg-slate-300 dark:bg-slate-700"
                    }`}
                  />
                  <span
                    title={apiStatus.googlePlay ? "Google Play Active" : "Google Play Inactive"}
                    className={`w-2 h-2 rounded-full ${
                      apiStatus.googlePlay ? "bg-[#00C853]" : "bg-slate-300 dark:bg-slate-700"
                    }`}
                  />
                  <span
                    title={apiStatus.apple ? "Apple Connect Active" : "Apple Connect Inactive"}
                    className={`w-2 h-2 rounded-full ${
                      apiStatus.apple ? "bg-[#00C853]" : "bg-slate-300 dark:bg-slate-700"
                    }`}
                  />
                </div>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Store Connections Quick Widget */}
      <div className="p-3.5 mx-3 mb-3 rounded-xl bg-slate-50 dark:bg-[#141722] border border-slate-200 dark:border-[#222734]">
        <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-2">
          <span>STORE CONNECTIONS</span>
          <Link
            href="/credentials"
            onClick={onNavigate}
            className="text-[11px] font-semibold text-[#0071E3] dark:text-blue-400 hover:underline"
          >
            Manage
          </Link>
        </div>
        <div className="grid grid-cols-3 gap-1.5 text-center text-[10px] font-semibold">
          <div
            className={`p-1.5 rounded-lg border flex flex-col items-center gap-1 ${
              apiStatus.github
                ? "bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-400"
                : "bg-white dark:bg-[#181c26] border-slate-200 dark:border-[#262c3b] text-slate-500 dark:text-slate-400"
            }`}
          >
            <GitHubIcon size={14} />
            <span>Git</span>
          </div>
          <div
            className={`p-1.5 rounded-lg border flex flex-col items-center gap-1 ${
              apiStatus.googlePlay
                ? "bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-400"
                : "bg-white dark:bg-[#181c26] border-slate-200 dark:border-[#262c3b] text-slate-500 dark:text-slate-400"
            }`}
          >
            <GooglePlayIcon size={14} />
            <span>Play</span>
          </div>
          <div
            className={`p-1.5 rounded-lg border flex flex-col items-center gap-1 ${
              apiStatus.apple
                ? "bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-400"
                : "bg-white dark:bg-[#181c26] border-slate-200 dark:border-[#262c3b] text-slate-500 dark:text-slate-400"
            }`}
          >
            <AppStoreIcon size={14} />
            <span>Apple</span>
          </div>
        </div>
      </div>

      {/* Footer Info */}
      <div className="px-5 py-3 border-t border-slate-200 dark:border-[#222734] text-[11px] text-slate-500 dark:text-slate-400 font-medium flex items-center justify-between bg-white dark:bg-[#0d1017]">
        <span>Storage: Local</span>
        <span className="mono text-emerald-600 dark:text-emerald-400 font-semibold">Online</span>
      </div>
    </div>
  );
}

export function Sidebar({
  mobileOpen = false,
  onMobileClose,
}: {
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}) {
  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 border-r border-slate-200 dark:border-[#222734] bg-white dark:bg-[#0d1017] flex-col h-screen sticky top-0 z-20 shadow-xs transition-colors">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 dark:bg-black/75 backdrop-blur-sm animate-fade-in"
            onClick={onMobileClose}
          />
          <div className="relative w-68 max-w-[85vw] bg-white dark:bg-[#0d1017] border-r border-slate-200 dark:border-[#222734] h-full z-10 shadow-2xl flex flex-col animate-slide-up">
            <div className="absolute right-3.5 top-4 z-20">
              <button
                onClick={onMobileClose}
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-[#181c26] transition-colors"
                aria-label="Close menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <SidebarContent onNavigate={onMobileClose} />
          </div>
        </div>
      )}
    </>
  );
}
