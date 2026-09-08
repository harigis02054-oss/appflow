import fs from "fs";
import path from "path";
import os from "os";

const BUILDS_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), ".builds")
  : path.join(process.cwd(), ".builds");

function ensureBuildsDir() {
  try {
    if (!fs.existsSync(BUILDS_DIR)) {
      fs.mkdirSync(BUILDS_DIR, { recursive: true });
    }
  } catch {}
}

function getCollectionFilePath(collection: string): string {
  ensureBuildsDir();
  const safeName = collection.replace(/[^a-zA-Z0-9_-]/g, "_");
  return path.join(BUILDS_DIR, `${safeName}.json`);
}

/**
 * Reads a collection from server-side persistent storage.
 */
export function readServerCollection<T>(collection: string, defaultValue: T[] = []): T[] {
  const filePath = getCollectionFilePath(collection);
  if (!fs.existsSync(filePath)) {
    return defaultValue;
  }
  try {
    const raw = fs.readFileSync(filePath, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : defaultValue;
  } catch (err) {
    console.error(`[server-store] Failed to read collection "${collection}":`, err);
    return defaultValue;
  }
}

/**
 * Writes a collection to server-side persistent storage using atomic rename.
 */
export function writeServerCollection<T>(collection: string, items: T[]): void {
  const filePath = getCollectionFilePath(collection);
  ensureBuildsDir();
  const tempPath = `${filePath}.tmp.${Date.now()}.${Math.random().toString(36).slice(2, 8)}`;
  try {
    fs.writeFileSync(tempPath, JSON.stringify(items, null, 2), "utf-8");
    fs.renameSync(tempPath, filePath);
  } catch (err) {
    console.error(`[server-store] Failed to write collection "${collection}":`, err);
    if (fs.existsSync(tempPath)) {
      try {
        fs.unlinkSync(tempPath);
      } catch {}
    }
  }
}

/**
 * Clears a collection on the server.
 */
export function clearServerCollection(collection: string): void {
  const filePath = getCollectionFilePath(collection);
  if (fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch (err) {
      console.error(`[server-store] Failed to clear collection "${collection}":`, err);
    }
  }
}
