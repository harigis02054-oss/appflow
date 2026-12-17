"use client";

import { useState, useEffect } from "react";
import { Button } from "./ui";
import { X, Play, AlertTriangle, CheckCircle2, Cpu } from "lucide-react";
import type { RepositoryAnalysis } from "@/lib/types";
import { ToolchainStatus } from "@/lib/build/preflight";

interface BuildModalProps {
  app: {
    id: string;
    name: string;
    repositoryId: string;
    version: string;
    androidBuildNumber: number;
    iosBuildNumber?: number;
    analysis?: RepositoryAnalysis;
  };
  platform?: "android" | "ios";
  isOpen: boolean;
  onClose: () => void;
  onStarted: (buildId: string, platform: "android" | "ios") => void;
}

export function BuildModal({
  app,
  platform = "android",
  isOpen,
  onClose,
  onStarted,
}: BuildModalProps) {
  const isIos = platform === "ios";
  const [branch, setBranch] = useState(app.analysis?.branch || "main");
  const [branches, setBranches] = useState<string[]>(["main"]);
  const [buildMode, setBuildMode] = useState<"release-aab" | "debug-apk" | "release-ipa" | "debug-ios">(
    isIos ? "release-ipa" : "release-aab"
  );
  const [loading, setLoading] = useState(false);
  const [toolchain, setToolchain] = useState<ToolchainStatus | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setBuildMode(isIos ? "release-ipa" : "release-aab");

    // Load branches
    const [owner, repo] = app.repositoryId.split("/");
    if (owner && repo) {
      fetch(`/api/github/repos/${owner}/${repo}/branches`)
        .then((r) => r.json())
        .then((data) => {
          if (Array.isArray(data.branches) && data.branches.length > 0) {
            const names = data.branches.map((b: { name: string }) => b.name);
            setBranches(names);
            setBranch((prev) => (names.includes(prev) ? prev : names[0]));
          }
        })
        .catch(() => {});
    }

    // Load toolchain
    fetch("/api/builds/environment")
      .then((r) => r.json())
      .then((data) => setToolchain(data))
      .catch(() => {});
  }, [isOpen, app.repositoryId, isIos]);

  if (!isOpen) return null;

  async function handleLaunch() {
    setLoading(true);
    const targetBuildNumber = isIos ? (app.iosBuildNumber || 1) : app.androidBuildNumber;

    try {
      const res = await fetch("/api/builds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appId: app.id,
          appName: app.name,
          repositoryId: app.repositoryId,
          branch,
          platform,
          buildMode,
          version: app.version,
          buildNumber: targetBuildNumber,
          projectPath: app.analysis?.projectPath,
        }),
      });

      const data = await res.json();
      if (res.ok && data.build?.id) {
        onStarted(data.build.id, platform);
        onClose();
      } else {
        alert(data.details || data.error || "Failed to start build");
      }
    } catch (err) {
      alert(String(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 dark:bg-black/80 backdrop-blur-md p-4">
      <div className="w-full max-w-lg bg-white dark:bg-[#12151c] border border-slate-200 dark:border-[#222734] rounded-2xl shadow-2xl p-6 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100 dark:border-[#222734]">
          <div>
            <h2 className="text-[17px] font-bold text-slate-900 dark:text-slate-100 font-sans">
              Run {isIos ? "iOS" : "Android"} Build
            </h2>
            <p className="text-[12.5px] text-slate-500 dark:text-slate-400 mt-0.5">
              {app.name} · <span className="font-mono">{app.repositoryId}</span>
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#181c26] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4">
          {/* Target Branch */}
          <div>
            <label className="block text-[12px] font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Git Branch
            </label>
            {branches.length > 1 ? (
              <select
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="w-full bg-slate-50 dark:bg-[#141722] border border-slate-200 dark:border-[#262c3b] rounded-xl px-3.5 py-2.5 text-[13px] text-slate-900 dark:text-slate-100 font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
              >
                {branches.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                placeholder="main"
                className="w-full bg-slate-50 dark:bg-[#141722] border border-slate-200 dark:border-[#262c3b] rounded-xl px-3.5 py-2.5 text-[13px] text-slate-900 dark:text-slate-100 font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
              />
            )}
          </div>

          {/* Build Output Format */}
          <div>
            <label className="block text-[12px] font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Build Format
            </label>
            {isIos ? (
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setBuildMode("release-ipa")}
                  className={`p-3 text-left border rounded-xl transition-all cursor-pointer ${
                    buildMode === "release-ipa"
                      ? "border-blue-500 bg-blue-50/80 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 ring-2 ring-blue-500/20"
                      : "border-slate-200 dark:border-[#262c3b] bg-slate-50/50 dark:bg-[#141722]/50 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-[#323a4d]"
                  }`}
                >
                  <div className="text-[13px] font-bold">Release IPA</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    TestFlight & App Store package
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setBuildMode("debug-ios")}
                  className={`p-3 text-left border rounded-xl transition-all cursor-pointer ${
                    buildMode === "debug-ios"
                      ? "border-blue-500 bg-blue-50/80 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 ring-2 ring-blue-500/20"
                      : "border-slate-200 dark:border-[#262c3b] bg-slate-50/50 dark:bg-[#141722]/50 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-[#323a4d]"
                  }`}
                >
                  <div className="text-[13px] font-bold">Unsigned Archive</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Local testing (--no-codesign)
                  </div>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setBuildMode("release-aab")}
                  className={`p-3 text-left border rounded-xl transition-all cursor-pointer ${
                    buildMode === "release-aab"
                      ? "border-[#0071E3] bg-blue-50/80 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 ring-2 ring-blue-500/20"
                      : "border-slate-200 dark:border-[#262c3b] bg-slate-50/50 dark:bg-[#141722]/50 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-[#323a4d]"
                  }`}
                >
                  <div className="text-[13px] font-bold">Release AAB</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Google Play Bundle format
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setBuildMode("debug-apk")}
                  className={`p-3 text-left border rounded-xl transition-all cursor-pointer ${
                    buildMode === "debug-apk"
                      ? "border-[#0071E3] bg-blue-50/80 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 ring-2 ring-blue-500/20"
                      : "border-slate-200 dark:border-[#262c3b] bg-slate-50/50 dark:bg-[#141722]/50 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-[#323a4d]"
                  }`}
                >
                  <div className="text-[13px] font-bold">Debug APK</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Direct Android installation
                  </div>
                </button>
              </div>
            )}
          </div>

          {/* Target Version Info */}
          <div className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-[#181c26] border border-slate-200 dark:border-[#222734] rounded-xl text-[12.5px]">
            <span className="text-slate-500 dark:text-slate-400 font-medium">Target Release Version:</span>
            <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
              v{app.version} (Build #{isIos ? (app.iosBuildNumber || 1) : app.androidBuildNumber})
            </span>
          </div>

          {/* Toolchain Preflight Status */}
          <div className="p-3.5 bg-slate-50/80 dark:bg-[#181c26] border border-slate-200 dark:border-[#222734] rounded-xl text-[12px] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-slate-700 dark:text-slate-300 flex items-center gap-1.5 font-bold">
                <Cpu className="w-3.5 h-3.5 text-blue-500" />
                Host {isIos ? "iOS" : "Android"} Toolchain
              </span>
              {(isIos ? toolchain?.readyForIosBuild : toolchain?.readyForAndroidBuild) ? (
                <span className="text-[#00C853] flex items-center gap-1 font-bold text-[11.5px]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Ready
                </span>
              ) : (
                <span className="text-amber-500 dark:text-amber-400 flex items-center gap-1 font-bold text-[11.5px]">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Preflight Warning
                </span>
              )}
            </div>

            {isIos ? (
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200/80 dark:border-[#222734]">
                <div>
                  • Xcode:{" "}
                  <span className={toolchain?.tools.xcode.installed ? "text-emerald-600 dark:text-emerald-400 font-medium" : "text-rose-600 dark:text-rose-400 font-medium"}>
                    {toolchain?.tools.xcode.installed ? toolchain.tools.xcode.version : "Not installed"}
                  </span>
                </div>
                <div>
                  • Flutter:{" "}
                  <span className={toolchain?.tools.flutter.installed ? "text-emerald-600 dark:text-emerald-400 font-medium" : "text-slate-400"}>
                    {toolchain?.tools.flutter.installed ? "Ready" : "Not on PATH"}
                  </span>
                </div>
                <div>
                  • Signing:{" "}
                  <span className={toolchain?.tools.signingIdentities.installed ? "text-emerald-600 dark:text-emerald-400 font-medium" : "text-amber-600 dark:text-amber-400 font-medium"}>
                    {toolchain?.tools.signingIdentities.installed ? "Identity detected" : "Local mode (--no-codesign)"}
                  </span>
                </div>
                <div>
                  • CocoaPods:{" "}
                  <span className={toolchain?.tools.cocoapods.installed ? "text-emerald-600 dark:text-emerald-400 font-medium" : "text-slate-400"}>
                    {toolchain?.tools.cocoapods.installed ? "Ready" : "SwiftPM fallback"}
                  </span>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200/80 dark:border-[#222734]">
                <div>
                  • Git:{" "}
                  <span className={toolchain?.tools.git.installed ? "text-emerald-600 dark:text-emerald-400 font-medium" : "text-rose-600 dark:text-rose-400 font-medium"}>
                    {toolchain?.tools.git.installed ? "Ready" : "Missing"}
                  </span>
                </div>
                <div>
                  • Flutter:{" "}
                  <span className={toolchain?.tools.flutter.installed ? "text-emerald-600 dark:text-emerald-400 font-medium" : "text-slate-400"}>
                    {toolchain?.tools.flutter.installed ? "Ready" : "Not on PATH"}
                  </span>
                </div>
                <div>
                  • Java JDK:{" "}
                  <span className={toolchain?.tools.java.installed ? "text-emerald-600 dark:text-emerald-400 font-medium" : "text-amber-600 dark:text-amber-400 font-medium"}>
                    {toolchain?.tools.java.installed ? "Ready" : "Missing JDK 17"}
                  </span>
                </div>
                <div>
                  • Android SDK:{" "}
                  <span className={toolchain?.tools.androidSdk.installed ? "text-emerald-600 dark:text-emerald-400 font-medium" : "text-amber-600 dark:text-amber-400 font-medium"}>
                    {toolchain?.tools.androidSdk.installed ? "Ready" : "Missing"}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-slate-100 dark:border-[#222734]">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleLaunch} disabled={loading}>
            <Play className="w-3.5 h-3.5 mr-1.5 inline" />
            {loading ? "Starting..." : `Start ${isIos ? "iOS" : "Android"} Build`}
          </Button>
        </div>
      </div>
    </div>
  );
}
