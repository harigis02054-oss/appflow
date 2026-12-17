import fs from "fs";
import path from "path";
import os from "os";
import type { AppRecord, ReleaseModel, ReleaseTrack } from "../lib/types";
import { getStorageProvider } from "../lib/storage/provider";
import { listServerBuilds, getServerBuild, getServerLogs, type ServerBuildRecord } from "../lib/build/store";
import { runBuildPipeline, StartBuildParams } from "../lib/build/engine";
import { listReleases } from "../lib/release/store";
import { createReleasePipeline, advanceReleaseToBuild, syncRelease } from "../lib/release/orchestrator";
import { inspectSystemToolchain, type ToolchainStatus } from "../lib/build/preflight";
import { getMaskedCredentialsStatus, type CredentialStatusResponse } from "../lib/credentials/manager";
import { deepAnalyzeRepository } from "../lib/github/analyzer";

export interface CLIConfig {
  apiUrl?: string;
  vaultToken?: string;
  githubToken?: string;
  mode?: "local" | "remote";
}

const GLOBAL_CONFIG_DIR = path.join(os.homedir(), ".appflow");
const GLOBAL_CONFIG_FILE = path.join(GLOBAL_CONFIG_DIR, "config.json");

export function loadCLIConfig(): CLIConfig {
  const config: CLIConfig = {
    apiUrl: process.env.APPFLOW_API_URL,
    vaultToken: process.env.APPFLOW_VAULT_TOKEN,
    githubToken: process.env.GITHUB_TOKEN,
    mode: (process.env.APPFLOW_MODE as "local" | "remote") || "local",
  };

  if (fs.existsSync(GLOBAL_CONFIG_FILE)) {
    try {
      const raw = fs.readFileSync(GLOBAL_CONFIG_FILE, "utf-8");
      const parsed = JSON.parse(raw);
      return { ...parsed, ...config };
    } catch {}
  }
  return config;
}

export function saveCLIConfig(newConfig: Partial<CLIConfig>): void {
  try {
    if (!fs.existsSync(GLOBAL_CONFIG_DIR)) {
      fs.mkdirSync(GLOBAL_CONFIG_DIR, { recursive: true });
    }
    const current = loadCLIConfig();
    const merged = { ...current, ...newConfig };
    fs.writeFileSync(GLOBAL_CONFIG_FILE, JSON.stringify(merged, null, 2), "utf-8");
  } catch (err) {
    console.error("Failed to save CLI config:", err);
  }
}

export class AppFlowClient {
  private config: CLIConfig;
  private isRemote: boolean;

  constructor(options?: { apiUrl?: string; mode?: "local" | "remote" }) {
    this.config = loadCLIConfig();
    if (options?.apiUrl) {
      this.config.apiUrl = options.apiUrl;
      this.isRemote = true;
    } else if (options?.mode) {
      this.isRemote = options.mode === "remote";
    } else {
      // If apiUrl is set or mode is remote, connect remotely; otherwise local direct
      this.isRemote = this.config.mode === "remote" || Boolean(this.config.apiUrl);
    }
  }

  // --- DOCTOR & CREDENTIALS ---
  async getDoctorStatus(): Promise<{ toolchain: ToolchainStatus; credentials: CredentialStatusResponse }> {
    if (this.isRemote && this.config.apiUrl) {
      const getJson = async (route: string) => {
        const res = await fetch(`${this.config.apiUrl}${route}`);
        if (!res.ok) throw new Error(`${route} returned HTTP ${res.status}`);
        return res.json();
      };
      const [toolchain, { providers }] = await Promise.all([
        getJson("/api/builds/environment"),
        getJson("/api/credentials"),
      ]);
      return { toolchain, credentials: providers };
    }

    const toolchain = inspectSystemToolchain();
    const credentials = getMaskedCredentialsStatus();
    return { toolchain, credentials };
  }

  // --- APPS ---
  async listApps(): Promise<AppRecord[]> {
    if (this.isRemote && this.config.apiUrl) {
      const res = await fetch(`${this.config.apiUrl}/api/apps`);
      const data = await res.json();
      return data.apps || [];
    }
    const provider = getStorageProvider();
    return provider.getApps();
  }

  async getApp(id: string): Promise<AppRecord | null> {
    const apps = await this.listApps();
    return apps.find((a) => a.id === id || a.name.toLowerCase() === id.toLowerCase()) || null;
  }

  async createApp(params: {
    name: string;
    repositoryId: string;
    platform?: string;
    version?: string;
    androidPackage?: string;
    iosBundleId?: string;
  }): Promise<AppRecord> {
    if (this.isRemote && this.config.apiUrl) {
      const res = await fetch(`${this.config.apiUrl}/api/apps`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create app");
      return data.app;
    }

    const now = new Date().toISOString();
    const newApp: AppRecord = {
      id: `app_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: params.name,
      repositoryId: params.repositoryId,
      version: params.version || "1.0.0",
      androidBuildNumber: 1,
      iosBuildNumber: 1,
      androidPackage: params.androidPackage,
      iosBundleId: params.iosBundleId,
      googlePlayConnection: "not-connected",
      appStoreConnection: "not-connected",
      createdAt: now,
      updatedAt: now,
    };

    const provider = getStorageProvider();
    await provider.saveApp(newApp);
    return newApp;
  }

  async deleteApp(id: string): Promise<boolean> {
    if (this.isRemote && this.config.apiUrl) {
      const res = await fetch(`${this.config.apiUrl}/api/apps/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      return res.ok;
    }
    const provider = getStorageProvider();
    return provider.deleteApp(id);
  }

  // --- BUILDS ---
  async listBuilds(appId?: string): Promise<ServerBuildRecord[]> {
    if (this.isRemote && this.config.apiUrl) {
      const url = appId ? `${this.config.apiUrl}/api/builds?appId=${encodeURIComponent(appId)}` : `${this.config.apiUrl}/api/builds`;
      const res = await fetch(url);
      const data = await res.json();
      return data.builds || [];
    }
    return listServerBuilds(appId);
  }

  async getBuild(id: string): Promise<ServerBuildRecord | null> {
    if (this.isRemote && this.config.apiUrl) {
      const res = await fetch(`${this.config.apiUrl}/api/builds/${encodeURIComponent(id)}`);
      const data = await res.json();
      return data.build || null;
    }
    return getServerBuild(id);
  }

  async triggerBuild(params: StartBuildParams): Promise<ServerBuildRecord> {
    if (this.isRemote && this.config.apiUrl) {
      const res = await fetch(`${this.config.apiUrl}/api/builds`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to trigger build");
      return data.build;
    }
    return runBuildPipeline(params);
  }

  async getBuildLogs(id: string): Promise<string> {
    if (this.isRemote && this.config.apiUrl) {
      const res = await fetch(`${this.config.apiUrl}/api/builds/${encodeURIComponent(id)}/logs`);
      const data = await res.json();
      if (Array.isArray(data.lines)) {
        return data.lines.map((l: { timestamp?: string; level?: string; message: string }) => `[${l.timestamp?.slice(11, 19) || ""}] [${l.level?.toUpperCase() || "INFO"}] ${l.message}`).join("\n");
      }
      return data.logs || "";
    }
    const logData = getServerLogs(id);
    if (logData.lines.length > 0) {
      return logData.lines.map((l) => `[${l.timestamp?.slice(11, 19) || ""}] [${l.level?.toUpperCase() || "INFO"}] ${l.message}`).join("\n");
    }
    return "";
  }

  // --- RELEASES ---
  async listReleases(appId?: string): Promise<ReleaseModel[]> {
    if (this.isRemote && this.config.apiUrl) {
      const url = appId ? `${this.config.apiUrl}/api/releases?appId=${encodeURIComponent(appId)}` : `${this.config.apiUrl}/api/releases`;
      const res = await fetch(url);
      const data = await res.json();
      return data.releases || [];
    }
    return listReleases(appId);
  }

  async getRelease(id: string): Promise<ReleaseModel | null> {
    if (this.isRemote && this.config.apiUrl) {
      const res = await fetch(`${this.config.apiUrl}/api/releases/${encodeURIComponent(id)}`);
      const data = await res.json();
      return data.release || null;
    }
    return syncRelease(id);
  }

  async triggerRelease(params: {
    appId: string;
    appName: string;
    repositoryId: string;
    branch?: string;
    platform: "android" | "ios";
    track?: string;
    version: string;
    buildNumber: number;
    actor?: string;
    projectPath?: string;
  }): Promise<ReleaseModel> {
    if (this.isRemote && this.config.apiUrl) {
      const res = await fetch(`${this.config.apiUrl}/api/releases`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to start release pipeline");
      return data.release;
    }
    return createReleasePipeline({
      appId: params.appId,
      appName: params.appName,
      repositoryId: params.repositoryId,
      branch: params.branch || "main",
      platform: params.platform,
      track: (params.track || (params.platform === "ios" ? "testflight" : "internal-testing")) as ReleaseTrack,
      version: params.version,
      buildNumber: params.buildNumber,
      actor: params.actor || "appflow-cli",
      projectPath: params.projectPath,
    });
  }

  async advanceRelease(releaseId: string): Promise<{ success: boolean; buildId?: string; error?: string }> {
    if (this.isRemote && this.config.apiUrl) {
      const res = await fetch(`${this.config.apiUrl}/api/releases/${encodeURIComponent(releaseId)}/transition`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "advance-to-build", actor: "appflow-cli" }),
      });
      const data = await res.json();
      return { success: res.ok, ...data };
    }
    return advanceReleaseToBuild(releaseId, "appflow-cli");
  }

  // --- REPOSITORIES ---
  async analyzeRepo(owner: string, repo: string, token?: string) {
    if (token) {
      process.env.GITHUB_TOKEN = token;
    }
    return deepAnalyzeRepository(owner, repo);
  }
}
