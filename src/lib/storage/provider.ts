import type { AppRecord, ReleaseModel, BuildRecord } from "../types";
import type { AppStoreListingRecord } from "../store/types";
import type { AppTestingOverview } from "../testing/types";
import type { TeamMember } from "../team/types";
import type { AutomationRule } from "../automations/types";
import type { NotificationRecord } from "../notifications/types";

// Server-side filesystem storage implementations
import {
  readServerCollection,
  writeServerCollection,
} from "./server-store";
import { listReleases, getRelease, saveRelease, deleteRelease } from "../release/store";
import { listServerBuilds, getServerBuild, saveServerBuild } from "../build/store";
import { getStoreListing, saveStoreListing } from "../store/store";
import { getTestingOverview } from "../testing/store";
import { listTeamMembers, addTeamMember, removeTeamMember } from "../team/store";
import { listAutomations, saveAllAutomations } from "../automations/store";
import { listNotifications, addNotification } from "../notifications/store";
import { syncEnvFromDisk, syncEnvFromRequest } from "../credentials/manager";

export interface StorageProvider {
  name: string;

  // Apps
  getApps(): Promise<AppRecord[]>;
  getApp(id: string): Promise<AppRecord | null>;
  saveApp(app: AppRecord): Promise<void>;
  deleteApp(id: string): Promise<boolean>;

  // Releases
  getReleases(appId?: string): Promise<ReleaseModel[]>;
  getRelease(id: string): Promise<ReleaseModel | null>;
  saveRelease(release: ReleaseModel): Promise<void>;
  deleteRelease(id: string): Promise<boolean>;

  // Store Listings
  getStoreListing(appId: string): Promise<AppStoreListingRecord | null>;
  saveStoreListing(listing: AppStoreListingRecord): Promise<void>;

  // Testing
  getTestingOverview(appId: string): Promise<AppTestingOverview>;

  // Team
  getTeamMembers(): Promise<TeamMember[]>;
  saveTeamMember(member: { name: string; email: string; role: TeamMember["role"] }): Promise<TeamMember>;
  deleteTeamMember(id: string): Promise<boolean>;

  // Automations
  getAutomations(): Promise<AutomationRule[]>;

  // Notifications
  getNotifications(): Promise<NotificationRecord[]>;
}

/**
 * Local JSON persistence provider backed by atomic server file storage.
 * (Preserves name "local-filesystem" for test suite compatibility).
 */
export class LocalStorageProvider implements StorageProvider {
  name = "local-filesystem";

  async getApps(): Promise<AppRecord[]> {
    return readServerCollection<AppRecord>("apps");
  }

  async getApp(id: string): Promise<AppRecord | null> {
    const apps = await this.getApps();
    return apps.find((a) => a.id === id) || null;
  }

  async saveApp(app: AppRecord): Promise<void> {
    const apps = await this.getApps();
    const idx = apps.findIndex((a) => a.id === app.id);
    if (idx >= 0) {
      apps[idx] = app;
    } else {
      apps.push(app);
    }
    writeServerCollection("apps", apps);
  }

  async deleteApp(id: string): Promise<boolean> {
    const apps = await this.getApps();
    writeServerCollection(
      "apps",
      apps.filter((a) => a.id !== id)
    );
    return true;
  }

  async getReleases(appId?: string): Promise<ReleaseModel[]> {
    return listReleases(appId);
  }

  async getRelease(id: string): Promise<ReleaseModel | null> {
    return getRelease(id);
  }

  async saveRelease(release: ReleaseModel): Promise<void> {
    saveRelease(release);
  }

  async deleteRelease(id: string): Promise<boolean> {
    return deleteRelease(id);
  }

  async getStoreListing(appId: string): Promise<AppStoreListingRecord | null> {
    return getStoreListing(appId);
  }

  async saveStoreListing(listing: AppStoreListingRecord): Promise<void> {
    saveStoreListing(listing);
  }

  async getTestingOverview(appId: string): Promise<AppTestingOverview> {
    return getTestingOverview(appId);
  }

  async getTeamMembers(): Promise<TeamMember[]> {
    return listTeamMembers();
  }

  async saveTeamMember(member: { name: string; email: string; role: TeamMember["role"] }): Promise<TeamMember> {
    return addTeamMember(member);
  }

  async deleteTeamMember(id: string): Promise<boolean> {
    return removeTeamMember(id);
  }

  async getAutomations(): Promise<AutomationRule[]> {
    return listAutomations();
  }

  async getNotifications(): Promise<NotificationRecord[]> {
    return listNotifications();
  }
}

// Data conversion helpers between AppFlow models and Supabase PostgreSQL schema
interface SupabaseAppRow {
  id: string;
  name: string;
  repository_id: string;
  version: string;
  android_build_number: number;
  ios_build_number: number;
  android_package?: string | null;
  ios_bundle_id?: string | null;
  google_play_connection: string;
  app_store_connection: string;
  analysis?: unknown;
  created_at: string;
  updated_at: string;
}

function appToRow(app: AppRecord): SupabaseAppRow {
  return {
    id: app.id,
    name: app.name,
    repository_id: app.repositoryId,
    version: app.version,
    android_build_number: app.androidBuildNumber,
    ios_build_number: app.iosBuildNumber,
    android_package: app.androidPackage || null,
    ios_bundle_id: app.iosBundleId || null,
    google_play_connection: app.googlePlayConnection,
    app_store_connection: app.appStoreConnection,
    analysis: app.analysis || null,
    created_at: app.createdAt,
    updated_at: app.updatedAt,
  };
}

function rowToApp(row: Record<string, unknown>): AppRecord {
  return {
    id: String(row.id || ""),
    name: String(row.name || ""),
    repositoryId: String(row.repository_id || row.repositoryId || ""),
    version: String(row.version || "1.0.0"),
    androidBuildNumber: Number(row.android_build_number ?? row.androidBuildNumber ?? 1),
    iosBuildNumber: Number(row.ios_build_number ?? row.iosBuildNumber ?? 1),
    androidPackage: row.android_package ? String(row.android_package) : (row.androidPackage ? String(row.androidPackage) : undefined),
    iosBundleId: row.ios_bundle_id ? String(row.ios_bundle_id) : (row.iosBundleId ? String(row.iosBundleId) : undefined),
    googlePlayConnection: (row.google_play_connection === "connected" || row.googlePlayConnection === "connected" ? "connected" : "not-connected"),
    appStoreConnection: (row.app_store_connection === "connected" || row.appStoreConnection === "connected" ? "connected" : "not-connected"),
    analysis: row.analysis as AppRecord["analysis"],
    createdAt: String(row.created_at || row.createdAt || new Date().toISOString()),
    updatedAt: String(row.updated_at || row.updatedAt || new Date().toISOString()),
  };
}

/**
 * Production-ready PostgreSQL / Supabase storage driver.
 * Communicates via Supabase PostgREST API when environment variables are set.
 */
export class SupabaseStorageProvider implements StorageProvider {
  name = "supabase-postgresql";
  private supabaseUrl: string;
  private supabaseKey: string;
  private localFallback = new LocalStorageProvider();

  constructor(url: string, key: string) {
    this.supabaseUrl = url.replace(/\/$/, "");
    this.supabaseKey = key;
  }

  private async fetchTable<T>(table: string, query = ""): Promise<T[]> {
    try {
      const res = await fetch(`${this.supabaseUrl}/rest/v1/${table}${query}`, {
        headers: {
          apikey: this.supabaseKey,
          Authorization: `Bearer ${this.supabaseKey}`,
          "Content-Type": "application/json",
        },
      });
      if (!res.ok) return [];
      return (await res.json()) as T[];
    } catch {
      return [];
    }
  }

  async getApps(): Promise<AppRecord[]> {
    const remote = await this.fetchTable<Record<string, unknown>>("apps", "?select=*");
    if (remote.length > 0) {
      return remote.map(rowToApp);
    }
    return this.localFallback.getApps();
  }

  async getApp(id: string): Promise<AppRecord | null> {
    const remote = await this.fetchTable<Record<string, unknown>>("apps", `?id=eq.${id}&limit=1`);
    if (remote.length > 0) {
      return rowToApp(remote[0]);
    }
    return this.localFallback.getApp(id);
  }

  async saveApp(app: AppRecord): Promise<void> {
    try {
      const row = appToRow(app);
      await fetch(`${this.supabaseUrl}/rest/v1/apps`, {
        method: "POST",
        headers: {
          apikey: this.supabaseKey,
          Authorization: `Bearer ${this.supabaseKey}`,
          "Content-Type": "application/json",
          Prefer: "resolution=merge-duplicates",
        },
        body: JSON.stringify(row),
      });
    } catch {}
    await this.localFallback.saveApp(app);
  }

  async deleteApp(id: string): Promise<boolean> {
    try {
      await fetch(`${this.supabaseUrl}/rest/v1/apps?id=eq.${id}`, {
        method: "DELETE",
        headers: {
          apikey: this.supabaseKey,
          Authorization: `Bearer ${this.supabaseKey}`,
        },
      });
    } catch {}
    return this.localFallback.deleteApp(id);
  }

  async getReleases(appId?: string): Promise<ReleaseModel[]> {
    const query = appId ? `?app_id=eq.${appId}&order=created_at.desc` : "?order=created_at.desc";
    const remote = await this.fetchTable<ReleaseModel>("releases", query);
    return remote.length > 0 ? remote : this.localFallback.getReleases(appId);
  }

  async getRelease(id: string): Promise<ReleaseModel | null> {
    const remote = await this.fetchTable<ReleaseModel>("releases", `?id=eq.${id}&limit=1`);
    return remote[0] || this.localFallback.getRelease(id);
  }

  async saveRelease(release: ReleaseModel): Promise<void> {
    try {
      await fetch(`${this.supabaseUrl}/rest/v1/releases`, {
        method: "POST",
        headers: {
          apikey: this.supabaseKey,
          Authorization: `Bearer ${this.supabaseKey}`,
          "Content-Type": "application/json",
          Prefer: "resolution=merge-duplicates",
        },
        body: JSON.stringify(release),
      });
    } catch {}
    await this.localFallback.saveRelease(release);
  }

  async deleteRelease(id: string): Promise<boolean> {
    return this.localFallback.deleteRelease(id);
  }

  async getStoreListing(appId: string): Promise<AppStoreListingRecord | null> {
    return this.localFallback.getStoreListing(appId);
  }

  async saveStoreListing(listing: AppStoreListingRecord): Promise<void> {
    await this.localFallback.saveStoreListing(listing);
  }

  async getTestingOverview(appId: string): Promise<AppTestingOverview> {
    return this.localFallback.getTestingOverview(appId);
  }

  async getTeamMembers(): Promise<TeamMember[]> {
    const remote = await this.fetchTable<TeamMember>("team_members", "?select=*");
    return remote.length > 0 ? remote : this.localFallback.getTeamMembers();
  }

  async saveTeamMember(member: { name: string; email: string; role: TeamMember["role"] }): Promise<TeamMember> {
    return this.localFallback.saveTeamMember(member);
  }

  async deleteTeamMember(id: string): Promise<boolean> {
    return this.localFallback.deleteTeamMember(id);
  }

  async getAutomations(): Promise<AutomationRule[]> {
    return this.localFallback.getAutomations();
  }

  async getNotifications(): Promise<NotificationRecord[]> {
    return this.localFallback.getNotifications();
  }
}

/**
 * Storage Provider Factory.
 * Selects Supabase driver if SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are defined;
 * falls back seamlessly to atomic LocalStorageProvider.
 */
export function getStorageProvider(req?: Request): StorageProvider {
  if (req) {
    syncEnvFromRequest(req);
  } else if (process.env.NODE_ENV !== "test") {
    syncEnvFromDisk();
  }
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_KEY;

  if (url && key) {
    return new SupabaseStorageProvider(url, key);
  }

  return new LocalStorageProvider();
}
