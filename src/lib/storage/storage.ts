// Storage abstraction.
//
// Every collection (apps, repositories, builds, releases, activity, settings)
// reads and writes through this single driver interface.
//
// Backed by persistent server-side storage and Supabase PostgreSQL via /api/storage.
// Completely independent of browser window.localStorage.

export interface StorageDriver {
  getAll<T>(collection: string): T[];
  setAll<T>(collection: string, items: T[]): void;
  clear(collection: string): void;
}

function isBrowser() {
  return typeof window !== "undefined";
}

class ServerStorageDriver implements StorageDriver {
  private memoryCache: Map<string, unknown[]> = new Map();
  private pendingFetches: Set<string> = new Set();
  private broadcastChannel: BroadcastChannel | null = null;
  private migratedLegacy: boolean = false;

  constructor() {
    if (isBrowser()) {
      try {
        if ("BroadcastChannel" in window) {
          this.broadcastChannel = new BroadcastChannel("appflow:storage-sync");
          this.broadcastChannel.onmessage = (event) => {
            if (event.data?.collection && Array.isArray(event.data?.items)) {
              this.memoryCache.set(event.data.collection, event.data.items);
              window.dispatchEvent(
                new CustomEvent("appflow:storage-change", {
                  detail: { collection: event.data.collection },
                })
              );
            }
          };
        }
      } catch {}

      // One-time legacy migration: if user previously had data in localStorage,
      // upload it to the server store and clean up localStorage.
      this.migrateLegacyLocalStorage();
    }
  }

  private migrateLegacyLocalStorage() {
    if (!isBrowser() || this.migratedLegacy) return;
    this.migratedLegacy = true;
    try {
      const collections = ["apps", "repositories", "builds", "releases", "activity", "settings"];
      for (const col of collections) {
        const key = `appflow:${col}`;
        const raw = window.localStorage.getItem(key);
        if (raw) {
          try {
            const items = JSON.parse(raw);
            if (Array.isArray(items) && items.length > 0) {
              fetch("/api/storage", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ collection: col, items }),
              }).catch(() => {});
            }
          } catch {}
          window.localStorage.removeItem(key);
        }
      }
    } catch {}
  }

  getAll<T>(collection: string): T[] {
    if (!this.memoryCache.has(collection)) {
      if (isBrowser() && !this.pendingFetches.has(collection)) {
        this.pendingFetches.add(collection);
        fetch(`/api/storage?collection=${encodeURIComponent(collection)}`)
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (data && Array.isArray(data.items)) {
              this.memoryCache.set(collection, data.items);
              window.dispatchEvent(
                new CustomEvent("appflow:storage-change", { detail: { collection } })
              );
            }
          })
          .catch(() => {})
          .finally(() => {
            this.pendingFetches.delete(collection);
          });
      }
      return [];
    }

    return (this.memoryCache.get(collection) as T[]) || [];
  }

  setAll<T>(collection: string, items: T[]): void {
    this.memoryCache.set(collection, items);

    if (isBrowser()) {
      window.dispatchEvent(
        new CustomEvent("appflow:storage-change", { detail: { collection } })
      );

      if (this.broadcastChannel) {
        try {
          this.broadcastChannel.postMessage({ collection, items });
        } catch {}
      }

      fetch("/api/storage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ collection, items }),
      }).catch((err) => {
        console.error(`[storage] Background sync failed for "${collection}":`, err);
      });
    }
  }

  clear(collection: string): void {
    this.memoryCache.delete(collection);

    if (isBrowser()) {
      window.dispatchEvent(
        new CustomEvent("appflow:storage-change", { detail: { collection } })
      );

      if (this.broadcastChannel) {
        try {
          this.broadcastChannel.postMessage({ collection, items: [] });
        } catch {}
      }

      fetch(`/api/storage?collection=${encodeURIComponent(collection)}`, {
        method: "DELETE",
      }).catch((err) => {
        console.error(`[storage] Background clear failed for "${collection}":`, err);
      });
    }
  }
}

export const driver: StorageDriver = new ServerStorageDriver();

export function newId(): string {
  if (isBrowser() && "randomUUID" in window.crypto) {
    return window.crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}
