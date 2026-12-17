#!/usr/bin/env node
"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/cli/index.ts
var index_exports = {};
__export(index_exports, {
  main: () => main
});
module.exports = __toCommonJS(index_exports);

// src/cli/ui.ts
var isTTY = Boolean(process.stdout.isTTY);
var colors = {
  reset: isTTY ? "\x1B[0m" : "",
  bold: isTTY ? "\x1B[1m" : "",
  dim: isTTY ? "\x1B[2m" : "",
  italic: isTTY ? "\x1B[3m" : "",
  underline: isTTY ? "\x1B[4m" : "",
  // Foreground colors
  black: isTTY ? "\x1B[30m" : "",
  red: isTTY ? "\x1B[31m" : "",
  green: isTTY ? "\x1B[32m" : "",
  yellow: isTTY ? "\x1B[33m" : "",
  blue: isTTY ? "\x1B[34m" : "",
  magenta: isTTY ? "\x1B[35m" : "",
  cyan: isTTY ? "\x1B[36m" : "",
  white: isTTY ? "\x1B[37m" : "",
  // Bright colors
  gray: isTTY ? "\x1B[90m" : "",
  brightRed: isTTY ? "\x1B[91m" : "",
  brightGreen: isTTY ? "\x1B[92m" : "",
  brightYellow: isTTY ? "\x1B[93m" : "",
  brightBlue: isTTY ? "\x1B[94m" : "",
  brightMagenta: isTTY ? "\x1B[95m" : "",
  brightCyan: isTTY ? "\x1B[96m" : "",
  brightWhite: isTTY ? "\x1B[97m" : "",
  // Background
  bgBlue: isTTY ? "\x1B[44m" : "",
  bgGreen: isTTY ? "\x1B[42m" : "",
  bgRed: isTTY ? "\x1B[41m" : "",
  bgYellow: isTTY ? "\x1B[43m" : ""
};
function badge(text, type = "info") {
  switch (type) {
    case "success":
      return `${colors.brightGreen}\u2714 ${text}${colors.reset}`;
    case "warn":
      return `${colors.brightYellow}\u25B2 ${text}${colors.reset}`;
    case "error":
      return `${colors.brightRed}\u2716 ${text}${colors.reset}`;
    case "info":
      return `${colors.brightCyan}\u25CF ${text}${colors.reset}`;
    case "neutral":
    default:
      return `${colors.dim}${text}${colors.reset}`;
  }
}
function statusPill(status) {
  const s = status.toLowerCase();
  if (["success", "completed", "submitted", "validated", "ready"].includes(s)) {
    return `${colors.brightGreen}[${status.toUpperCase()}]${colors.reset}`;
  }
  if (["running", "analyzing", "building", "promoting", "submitting"].includes(s)) {
    return `${colors.brightCyan}[${status.toUpperCase()}]${colors.reset}`;
  }
  if (["pending", "queued", "created"].includes(s)) {
    return `${colors.brightYellow}[${status.toUpperCase()}]${colors.reset}`;
  }
  if (["failed", "error", "blocked"].includes(s)) {
    return `${colors.brightRed}[${status.toUpperCase()}]${colors.reset}`;
  }
  return `${colors.dim}[${status.toUpperCase()}]${colors.reset}`;
}
function printBanner() {
  console.log(`
${colors.brightCyan}    ___              ______  __              ${colors.reset}
${colors.brightCyan}   /   |  ____  ____/ / __ \\/ /___ _      __ ${colors.reset}
${colors.brightBlue}  / /| | / __ \\/ __  / /_/ / / __ \\ | /| / / ${colors.reset}
${colors.brightBlue} / ___ |/ /_/ / /_/ / ____/ / /_/ / |/ |/ /  ${colors.reset}
${colors.cyan}/_/  |_/ .___/\\__,_/_/   /_/\\____/|__/|__/   ${colors.reset}
${colors.cyan}      /_/                                    ${colors.reset}
${colors.dim} AppFlow CLI \u2014 Mobile CI/CD & Release Automation${colors.reset}
`);
}
function renderTable(headers, rows) {
  if (rows.length === 0) {
    console.log(`${colors.dim}No records found.${colors.reset}
`);
    return;
  }
  const stripAnsi = (str) => str.replace(/\x1b\[[0-9;]*m/g, "");
  const colWidths = headers.map((h, i) => {
    let max = stripAnsi(h).length;
    for (const row of rows) {
      const cell = String(row[i] ?? "");
      const len = stripAnsi(cell).length;
      if (len > max) max = len;
    }
    return max + 2;
  });
  const headerStr = headers.map((h, i) => `${colors.bold}${h.padEnd(colWidths[i])}${colors.reset}`).join(" ");
  console.log(headerStr);
  const sepStr = colWidths.map((w) => `${colors.dim}${"\u2500".repeat(w - 1)}${colors.reset}`).join(" ");
  console.log(sepStr);
  for (const row of rows) {
    const rowStr = row.map((cell, i) => {
      const text = String(cell ?? "");
      const plainLen = stripAnsi(text).length;
      const padLen = Math.max(0, colWidths[i] - plainLen);
      return text + " ".repeat(padLen);
    }).join(" ");
    console.log(rowStr);
  }
  console.log();
}
function formatDuration(ms) {
  if (!ms || ms <= 0) return "-";
  if (ms < 1e3) return `${ms}ms`;
  const sec = Math.round(ms / 1e3);
  if (sec < 60) return `${sec}s`;
  const min = Math.floor(sec / 60);
  const remSec = sec % 60;
  return `${min}m ${remSec}s`;
}

// src/cli/client.ts
var import_fs19 = __toESM(require("fs"));
var import_path17 = __toESM(require("path"));
var import_os5 = __toESM(require("os"));

// src/lib/storage/server-store.ts
var import_fs = __toESM(require("fs"));
var import_path = __toESM(require("path"));
var import_os = __toESM(require("os"));
var BUILDS_DIR = process.env.VERCEL ? import_path.default.join(import_os.default.tmpdir(), ".builds") : import_path.default.join(process.cwd(), ".builds");
function ensureBuildsDir() {
  try {
    if (!import_fs.default.existsSync(BUILDS_DIR)) {
      import_fs.default.mkdirSync(BUILDS_DIR, { recursive: true });
    }
  } catch {
  }
}
function getCollectionFilePath(collection) {
  ensureBuildsDir();
  const safeName = collection.replace(/[^a-zA-Z0-9_-]/g, "_");
  return import_path.default.join(BUILDS_DIR, `${safeName}.json`);
}
function readServerCollection(collection, defaultValue = []) {
  const filePath = getCollectionFilePath(collection);
  if (!import_fs.default.existsSync(filePath)) {
    return defaultValue;
  }
  try {
    const raw = import_fs.default.readFileSync(filePath, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : defaultValue;
  } catch (err) {
    console.error(`[server-store] Failed to read collection "${collection}":`, err);
    return defaultValue;
  }
}
function writeServerCollection(collection, items) {
  const filePath = getCollectionFilePath(collection);
  ensureBuildsDir();
  const tempPath = `${filePath}.tmp.${Date.now()}.${Math.random().toString(36).slice(2, 8)}`;
  try {
    import_fs.default.writeFileSync(tempPath, JSON.stringify(items, null, 2), "utf-8");
    import_fs.default.renameSync(tempPath, filePath);
  } catch (err) {
    console.error(`[server-store] Failed to write collection "${collection}":`, err);
    if (import_fs.default.existsSync(tempPath)) {
      try {
        import_fs.default.unlinkSync(tempPath);
      } catch {
      }
    }
  }
}

// src/lib/release/store.ts
var import_fs2 = __toESM(require("fs"));
var import_path2 = __toESM(require("path"));
var BUILDS_DIR2 = import_path2.default.join(process.cwd(), ".builds");
var RELEASES_FILE = import_path2.default.join(BUILDS_DIR2, "releases.json");
function ensureBuildsDir2() {
  if (!import_fs2.default.existsSync(BUILDS_DIR2)) {
    import_fs2.default.mkdirSync(BUILDS_DIR2, { recursive: true });
  }
}
function listReleases(appId) {
  ensureBuildsDir2();
  if (!import_fs2.default.existsSync(RELEASES_FILE)) {
    return [];
  }
  try {
    const raw = import_fs2.default.readFileSync(RELEASES_FILE, "utf-8");
    const releases = JSON.parse(raw);
    const sorted = releases.sort((a, b) => a.createdAt < b.createdAt ? 1 : -1);
    return appId ? sorted.filter((r) => r.appId === appId) : sorted;
  } catch (err) {
    console.error("[release-store] Failed to read releases.json:", err);
    return [];
  }
}
function getRelease(id) {
  const releases = listReleases();
  return releases.find((r) => r.id === id) || null;
}
function saveRelease(release) {
  ensureBuildsDir2();
  const releases = listReleases();
  const idx = releases.findIndex((r) => r.id === release.id);
  if (idx >= 0) {
    releases[idx] = release;
  } else {
    releases.push(release);
  }
  const tempFile = `${RELEASES_FILE}.tmp.${Date.now()}.${Math.random().toString(36).slice(2, 6)}`;
  import_fs2.default.writeFileSync(tempFile, JSON.stringify(releases, null, 2), "utf-8");
  import_fs2.default.renameSync(tempFile, RELEASES_FILE);
}
function updateRelease(id, patch) {
  const release = getRelease(id);
  if (!release) return null;
  const updated = {
    ...release,
    ...patch,
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  saveRelease(updated);
  return updated;
}
function appendReleaseStageLog(releaseId, stageId, message) {
  const release = getRelease(releaseId);
  if (!release) return;
  const stage = release.stages.find((s) => s.id === stageId);
  if (stage) {
    if (!stage.logs) stage.logs = [];
    const timestamp = (/* @__PURE__ */ new Date()).toISOString().slice(11, 19);
    stage.logs.push(`[${timestamp}] ${message}`);
    saveRelease(release);
  }
}
function deleteRelease(id) {
  ensureBuildsDir2();
  const releases = listReleases();
  const filtered = releases.filter((r) => r.id !== id);
  if (filtered.length === releases.length) return false;
  const tempFile = `${RELEASES_FILE}.tmp.${Date.now()}`;
  import_fs2.default.writeFileSync(tempFile, JSON.stringify(filtered, null, 2), "utf-8");
  import_fs2.default.renameSync(tempFile, RELEASES_FILE);
  return true;
}

// src/lib/store/store.ts
var import_fs3 = __toESM(require("fs"));
var import_path3 = __toESM(require("path"));
var BUILDS_DIR3 = import_path3.default.join(process.cwd(), ".builds");
var STORE_LISTINGS_FILE = import_path3.default.join(BUILDS_DIR3, "store_listings.json");
function ensureBuildsDir3() {
  if (!import_fs3.default.existsSync(BUILDS_DIR3)) {
    import_fs3.default.mkdirSync(BUILDS_DIR3, { recursive: true });
  }
}
function listStoreListings() {
  ensureBuildsDir3();
  if (!import_fs3.default.existsSync(STORE_LISTINGS_FILE)) {
    return [];
  }
  try {
    const raw = import_fs3.default.readFileSync(STORE_LISTINGS_FILE, "utf-8");
    return JSON.parse(raw);
  } catch (err) {
    console.error("[store-listings] Failed to read store_listings.json:", err);
    return [];
  }
}
function getStoreListing(appId) {
  const listings = listStoreListings();
  return listings.find((l) => l.appId === appId) || null;
}
function saveStoreListing(listing) {
  ensureBuildsDir3();
  const listings = listStoreListings();
  const idx = listings.findIndex((l) => l.appId === listing.appId);
  if (idx >= 0) {
    listings[idx] = listing;
  } else {
    listings.push(listing);
  }
  const tempFile = `${STORE_LISTINGS_FILE}.tmp.${Date.now()}`;
  import_fs3.default.writeFileSync(tempFile, JSON.stringify(listings, null, 2), "utf-8");
  import_fs3.default.renameSync(tempFile, STORE_LISTINGS_FILE);
}

// src/lib/testing/store.ts
var import_fs4 = __toESM(require("fs"));
var import_path4 = __toESM(require("path"));
var import_crypto = __toESM(require("crypto"));
var BUILDS_DIR4 = import_path4.default.join(process.cwd(), ".builds");
var TESTING_FILE = import_path4.default.join(BUILDS_DIR4, "testing.json");
function ensureBuildsDir4() {
  if (!import_fs4.default.existsSync(BUILDS_DIR4)) {
    import_fs4.default.mkdirSync(BUILDS_DIR4, { recursive: true });
  }
}
function listAllTestingData() {
  ensureBuildsDir4();
  if (!import_fs4.default.existsSync(TESTING_FILE)) {
    return [];
  }
  try {
    const raw = import_fs4.default.readFileSync(TESTING_FILE, "utf-8");
    return JSON.parse(raw);
  } catch (err) {
    console.error("[testing-store] Failed to read testing.json:", err);
    return [];
  }
}
function saveAllTestingData(records) {
  ensureBuildsDir4();
  const tempPath = `${TESTING_FILE}.${Date.now()}.${Math.random().toString(36).slice(2, 6)}.tmp`;
  import_fs4.default.writeFileSync(tempPath, JSON.stringify(records, null, 2), "utf-8");
  import_fs4.default.renameSync(tempPath, TESTING_FILE);
}
function getAppData(appId, platform = "android") {
  const all = listAllTestingData();
  let appData = all.find((d) => d.appId === appId);
  if (!appData) {
    const defaultGroups = [
      {
        id: `grp_${import_crypto.default.randomBytes(4).toString("hex")}`,
        name: platform === "ios" ? "TestFlight Internal" : "Internal Testers",
        platform,
        track: "internal-testing",
        testerCount: 0,
        testers: [],
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      },
      {
        id: `grp_${import_crypto.default.randomBytes(4).toString("hex")}`,
        name: platform === "ios" ? "External Beta" : "Closed Alpha/Beta Testers",
        platform,
        track: "closed-testing",
        testerCount: 0,
        testers: [],
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      }
    ];
    appData = {
      appId,
      groups: defaultGroups,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    all.push(appData);
    saveAllTestingData(all);
  }
  return { all, appData };
}
function computeClosedTestingPrerequisites(testers, startDateStr) {
  const requiredTesters = 12;
  const requiredDays = 14;
  const uniqueEmails = new Set(testers.map((t) => t.email.toLowerCase().trim()));
  const currentTesters = uniqueEmails.size;
  let daysCompleted = 0;
  if (startDateStr) {
    const start = new Date(startDateStr).getTime();
    const diffMs = Date.now() - start;
    if (diffMs > 0) {
      daysCompleted = Math.min(requiredDays, Math.floor(diffMs / (1e3 * 60 * 60 * 24)));
    }
  }
  const isEligibleForProduction = currentTesters >= requiredTesters && daysCompleted >= requiredDays;
  let statusSummary;
  if (isEligibleForProduction) {
    statusSummary = "Closed testing requirement satisfied (12+ testers active for 14+ continuous days). Eligible for Production release.";
  } else {
    const missingTesters = Math.max(0, requiredTesters - currentTesters);
    const missingDays = Math.max(0, requiredDays - daysCompleted);
    const testerPart = missingTesters > 0 ? `${missingTesters} more tester${missingTesters > 1 ? "s" : ""} needed` : "Tester count met";
    const dayPart = missingDays > 0 ? `${missingDays} day${missingDays > 1 ? "s" : ""} remaining` : "14-day testing period complete";
    statusSummary = `${testerPart} \u2022 ${dayPart}`;
  }
  return {
    requiredTesters,
    currentTesters,
    requiredDays,
    daysCompleted,
    startDate: startDateStr,
    isEligibleForProduction,
    statusSummary
  };
}
async function getTestingOverview(appId) {
  const app = await getStorageProvider().getApp(appId);
  const appName = app?.name || "Application";
  const platform = app?.iosBundleId ? "ios" : "android";
  const bundleId = app?.androidPackage;
  const { appData: data } = getAppData(appId, platform);
  const allTesters = [];
  data.groups.forEach((g) => {
    g.testerCount = g.testers.length;
    allTesters.push(...g.testers);
  });
  const closedTesting = computeClosedTestingPrerequisites(allTesters, data.closedTestingStartDate);
  const defaultStoreLinks = {
    googlePlayOptInUrl: platform === "android" && bundleId ? `https://play.google.com/apps/testing/${bundleId}` : void 0,
    googlePlayPublicUrl: platform === "android" && bundleId ? `https://play.google.com/store/apps/details?id=${bundleId}` : void 0,
    testFlightPublicUrl: platform === "ios" ? data.storeLinks?.testFlightPublicUrl || void 0 : void 0,
    appStorePublicUrl: platform === "ios" ? data.storeLinks?.appStorePublicUrl || void 0 : void 0,
    internalAppSharingUrl: data.storeLinks?.internalAppSharingUrl,
    ...data.storeLinks
  };
  const appReleases = listReleases().filter((r) => r.appId === appId).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const activeReleases = appReleases.slice(0, 5).map((r) => {
    let trackStatus = "uploaded";
    if (r.state === "READY_FOR_TESTING" || r.state === "RELEASED") {
      trackStatus = "available";
    } else if (r.state === "PROCESSING") {
      trackStatus = "processing";
    } else if (r.state === "FAILED" || r.state === "CANCELLED") {
      trackStatus = "halted";
    } else if (r.state === "CREATED") {
      trackStatus = "draft";
    }
    return {
      track: r.track,
      platform: r.platform,
      version: r.version,
      buildNumber: r.buildNumber,
      status: trackStatus,
      updatedAt: r.updatedAt
    };
  });
  return {
    appId,
    appName,
    groups: data.groups,
    closedTesting,
    storeLinks: defaultStoreLinks,
    activeReleases
  };
}

// src/lib/team/store.ts
var import_fs5 = __toESM(require("fs"));
var import_path5 = __toESM(require("path"));
var import_crypto2 = __toESM(require("crypto"));
var BUILDS_DIR5 = import_path5.default.join(process.cwd(), ".builds");
var TEAM_FILE = import_path5.default.join(BUILDS_DIR5, "team.json");
function ensureBuildsDir5() {
  if (!import_fs5.default.existsSync(BUILDS_DIR5)) {
    import_fs5.default.mkdirSync(BUILDS_DIR5, { recursive: true });
  }
}
function listTeamMembers() {
  ensureBuildsDir5();
  if (!import_fs5.default.existsSync(TEAM_FILE)) {
    const defaultMembers = [
      {
        id: "mem_owner",
        name: "Alice Chen",
        email: "alice@appflow.dev",
        role: "owner",
        status: "active",
        addedAt: (/* @__PURE__ */ new Date()).toISOString()
      },
      {
        id: "mem_rm",
        name: "David Vance",
        email: "david@appflow.dev",
        role: "release_manager",
        status: "active",
        addedAt: (/* @__PURE__ */ new Date()).toISOString()
      },
      {
        id: "mem_qa",
        name: "Sara Connor",
        email: "sara@appflow.dev",
        role: "qa",
        status: "active",
        addedAt: (/* @__PURE__ */ new Date()).toISOString()
      },
      {
        id: "mem_dev",
        name: "Leo Miller",
        email: "leo@appflow.dev",
        role: "developer",
        status: "active",
        addedAt: (/* @__PURE__ */ new Date()).toISOString()
      }
    ];
    saveAllTeamMembers(defaultMembers);
    return defaultMembers;
  }
  try {
    const raw = import_fs5.default.readFileSync(TEAM_FILE, "utf-8");
    return JSON.parse(raw);
  } catch (err) {
    console.error("[team-store] Failed to read team.json:", err);
    return [];
  }
}
function saveAllTeamMembers(members) {
  ensureBuildsDir5();
  const tempPath = `${TEAM_FILE}.${Date.now()}.${Math.random().toString(36).slice(2, 6)}.tmp`;
  import_fs5.default.writeFileSync(tempPath, JSON.stringify(members, null, 2), "utf-8");
  import_fs5.default.renameSync(tempPath, TEAM_FILE);
}
function addTeamMember(input) {
  const members = listTeamMembers();
  const emailLower = input.email.trim().toLowerCase();
  const existing = members.find((m) => m.email.toLowerCase() === emailLower);
  if (existing) {
    existing.name = input.name.trim();
    existing.role = input.role;
    saveAllTeamMembers(members);
    return existing;
  }
  const newMember = {
    id: `mem_${import_crypto2.default.randomBytes(4).toString("hex")}`,
    name: input.name.trim(),
    email: emailLower,
    role: input.role,
    status: "active",
    addedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  members.push(newMember);
  saveAllTeamMembers(members);
  return newMember;
}
function removeTeamMember(id) {
  const members = listTeamMembers();
  const filtered = members.filter((m) => m.id !== id);
  if (filtered.length === members.length) return false;
  saveAllTeamMembers(filtered);
  return true;
}

// src/lib/automations/store.ts
var import_fs6 = __toESM(require("fs"));
var import_path6 = __toESM(require("path"));
var BUILDS_DIR6 = import_path6.default.join(process.cwd(), ".builds");
var AUTOMATIONS_FILE = import_path6.default.join(BUILDS_DIR6, "automations.json");
function ensureBuildsDir6() {
  if (!import_fs6.default.existsSync(BUILDS_DIR6)) {
    import_fs6.default.mkdirSync(BUILDS_DIR6, { recursive: true });
  }
}
function listAutomations() {
  ensureBuildsDir6();
  if (!import_fs6.default.existsSync(AUTOMATIONS_FILE)) {
    const defaultRules = [
      {
        id: "auto_git_push",
        name: "Auto-Build on Git Push",
        description: "Automatically trigger a clean release compile whenever commits are pushed to the main branch.",
        trigger: {
          type: "github_push",
          branch: "main"
        },
        actions: [
          {
            type: "trigger_build"
          },
          {
            type: "send_notification",
            params: { template: "Automated build triggered for branch main" }
          }
        ],
        enabled: true,
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      },
      {
        id: "auto_distribute_internal",
        name: "Auto-Distribute to Internal Testing",
        description: "Immediately upload and distribute binary packages to Google Play Internal Testing & Apple TestFlight after build succeeds.",
        trigger: {
          type: "build_success"
        },
        actions: [
          {
            type: "upload_to_testing"
          },
          {
            type: "send_notification",
            params: { template: "Binary package uploaded to internal testing track" }
          }
        ],
        enabled: true,
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      },
      {
        id: "auto_advance_closed_testing",
        name: "Advance on Closed Testing Quorum",
        description: "Automatically move release to Ready for Review when 12 testers and 14 days closed testing requirement is fulfilled.",
        trigger: {
          type: "testing_completed"
        },
        actions: [
          {
            type: "advance_to_review"
          },
          {
            type: "send_notification",
            params: { template: "12-tester / 14-day requirement met. Release advanced to review." }
          }
        ],
        enabled: true,
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      },
      {
        id: "auto_nightly_build",
        name: "Nightly Clean Release Pipeline",
        description: "Scheduled daily build to detect regression issues and ensure release health.",
        trigger: {
          type: "cron_schedule",
          cron: "0 0 * * *"
        },
        actions: [
          {
            type: "trigger_build"
          }
        ],
        enabled: false,
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      }
    ];
    saveAllAutomations(defaultRules);
    return defaultRules;
  }
  try {
    const raw = import_fs6.default.readFileSync(AUTOMATIONS_FILE, "utf-8");
    return JSON.parse(raw);
  } catch (err) {
    console.error("[automations-store] Failed to read automations.json:", err);
    return [];
  }
}
function saveAllAutomations(rules) {
  ensureBuildsDir6();
  const tempPath = `${AUTOMATIONS_FILE}.${Date.now()}.${Math.random().toString(36).slice(2, 6)}.tmp`;
  import_fs6.default.writeFileSync(tempPath, JSON.stringify(rules, null, 2), "utf-8");
  import_fs6.default.renameSync(tempPath, AUTOMATIONS_FILE);
}

// src/lib/notifications/store.ts
var import_fs7 = __toESM(require("fs"));
var import_path7 = __toESM(require("path"));
var BUILDS_DIR7 = import_path7.default.join(process.cwd(), ".builds");
var NOTIFICATIONS_FILE = import_path7.default.join(BUILDS_DIR7, "notifications.json");
function ensureBuildsDir7() {
  if (!import_fs7.default.existsSync(BUILDS_DIR7)) {
    import_fs7.default.mkdirSync(BUILDS_DIR7, { recursive: true });
  }
}
function listNotifications() {
  ensureBuildsDir7();
  if (!import_fs7.default.existsSync(NOTIFICATIONS_FILE)) {
    return [];
  }
  try {
    const raw = import_fs7.default.readFileSync(NOTIFICATIONS_FILE, "utf-8");
    return JSON.parse(raw);
  } catch (err) {
    console.error("[notifications-store] Failed to read notifications.json:", err);
    return [];
  }
}

// src/lib/credentials/manager.ts
var import_fs12 = __toESM(require("fs"));
var import_path11 = __toESM(require("path"));

// src/lib/google-play/client.ts
var import_fs9 = __toESM(require("fs"));
var import_path9 = __toESM(require("path"));

// src/lib/credentials/key-files.ts
var import_fs8 = __toESM(require("fs"));
var import_os2 = __toESM(require("os"));
var import_path8 = __toESM(require("path"));
var import_crypto3 = __toESM(require("crypto"));
var import_child_process = require("child_process");
var KEYS_DIR = import_path8.default.join(process.cwd(), "API_Keys");
var keyDirs = () => [
  KEYS_DIR,
  import_path8.default.join(process.cwd(), "../API_Keys"),
  import_path8.default.join(import_os2.default.homedir(), "Desktop/API_Keys")
];
var profileDirs = () => [
  import_path8.default.join(import_os2.default.homedir(), "Library/MobileDevice/Provisioning Profiles"),
  import_path8.default.join(import_os2.default.homedir(), "Library/Developer/Xcode/UserData/Provisioning Profiles")
];
function classifyKeyFile(name, content) {
  const ext = import_path8.default.extname(name).toLowerCase();
  if (content.length === 0) return "unknown";
  if (content.subarray(0, 4).toString("hex") === "feedfeed") return "android-keystore";
  if (ext === ".mobileprovision" || content.includes("<key>ProvisionedDevices</key>") || content.includes("<key>DeveloperCertificates</key>") && content.includes("<key>Entitlements</key>")) {
    return "ios-profile";
  }
  const text = content.subarray(0, 64 * 1024).toString("utf8").trim();
  if (text.startsWith("{")) {
    try {
      const json = JSON.parse(text);
      return json.type === "service_account" && json.private_key && json.client_email ? "google-json" : "unknown";
    } catch {
      return "unknown";
    }
  }
  if (text.includes("BEGIN PRIVATE KEY")) {
    try {
      return import_crypto3.default.createPrivateKey(text).asymmetricKeyType === "ec" ? "apple-p8" : "unknown";
    } catch {
      return "unknown";
    }
  }
  if (content[0] === 48) {
    if (ext === ".jks" || ext === ".keystore") return "android-keystore";
    if (ext === ".p12" || ext === ".pfx") {
      const opened = (0, import_child_process.spawnSync)("openssl", ["pkcs12", "-nokeys", "-passin", "pass:notasecret"], { input: content });
      return opened.status === 0 || /play|service|google/i.test(name) ? "google-p12" : "apple-certificate";
    }
  }
  return "unknown";
}
var cache = /* @__PURE__ */ new Map();
function kindOf(file) {
  try {
    const stat = import_fs8.default.statSync(file);
    if (stat.size > 1024 * 1024) return "unknown";
    const stamp = `${stat.mtimeMs}:${stat.size}`;
    const hit = cache.get(file);
    if (hit?.stamp === stamp) return hit.kind;
    const kind = classifyKeyFile(import_path8.default.basename(file), import_fs8.default.readFileSync(file));
    cache.set(file, { stamp, kind });
    return kind;
  } catch {
    return "unknown";
  }
}
function listFiles(dir, depth) {
  try {
    return import_fs8.default.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      const full = import_path8.default.join(dir, e.name);
      if (e.isFile()) return e.name.startsWith(".") ? [] : [full];
      return e.isDirectory() && depth > 0 && !e.name.startsWith(".") ? listFiles(full, depth - 1) : [];
    });
  } catch {
    return [];
  }
}
function findKeyFiles(kind) {
  const dirs = [...keyDirs(), ...kind === "ios-profile" ? profileDirs() : []];
  const seen = new Set(dirs.map((d) => import_path8.default.resolve(d)));
  return [...seen].flatMap((d) => listFiles(d, 3)).filter((f) => kindOf(f) === kind);
}
function appleKeyIdFromName(file) {
  return import_path8.default.basename(file).match(/(?:Auth|Api)Key_([A-Z0-9]{8,12})\b/i)?.[1]?.toUpperCase();
}
function findAppleKeyFile(keyId) {
  const files = findKeyFiles("apple-p8");
  const match = keyId && files.find((f) => appleKeyIdFromName(f) === keyId.toUpperCase());
  return match || (files.length === 1 ? files[0] : void 0);
}

// src/lib/google-play/client.ts
var import_child_process2 = require("child_process");
var GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
function getServiceAccount() {
  const jsonStr = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (jsonStr && jsonStr.trim()) {
    try {
      return JSON.parse(jsonStr.trim());
    } catch {
    }
  }
  let jsonPath = process.env.GOOGLE_SERVICE_ACCOUNT_JSON_PATH;
  if (!jsonPath || !import_fs9.default.existsSync(jsonPath.trim())) {
    try {
      const envLocalPath = import_path9.default.join(process.cwd(), ".env.local");
      if (import_fs9.default.existsSync(envLocalPath)) {
        const rawEnv = import_fs9.default.readFileSync(envLocalPath, "utf-8");
        for (const line of rawEnv.split("\n")) {
          const trimmed = line.trim();
          if (trimmed.startsWith("GOOGLE_SERVICE_ACCOUNT_JSON_PATH=")) {
            const rawVal = trimmed.slice("GOOGLE_SERVICE_ACCOUNT_JSON_PATH=".length).trim().replace(/^["']|["']$/g, "");
            if (rawVal && import_fs9.default.existsSync(rawVal)) {
              jsonPath = rawVal;
              process.env.GOOGLE_SERVICE_ACCOUNT_JSON_PATH = rawVal;
              break;
            }
          }
        }
      }
    } catch {
    }
  }
  if (!jsonPath || !import_fs9.default.existsSync(jsonPath.trim())) {
    jsonPath = findKeyFiles("google-json")[0];
  }
  if (jsonPath && import_fs9.default.existsSync(jsonPath.trim())) {
    try {
      const raw = import_fs9.default.readFileSync(jsonPath.trim(), "utf-8");
      return JSON.parse(raw);
    } catch {
    }
  }
  let p12Path = process.env.GOOGLE_SERVICE_ACCOUNT_P12_PATH;
  if (!p12Path || !import_fs9.default.existsSync(p12Path.trim())) {
    p12Path = findKeyFiles("google-p12")[0];
  }
  if (p12Path && import_fs9.default.existsSync(p12Path.trim())) {
    try {
      const p12Buf = import_fs9.default.readFileSync(p12Path.trim());
      const pass = process.env.GOOGLE_SERVICE_ACCOUNT_P12_PASSWORD || "notasecret";
      const keyProc = (0, import_child_process2.spawnSync)(
        "openssl",
        ["pkcs12", "-nodes", "-nocerts", "-passin", `pass:${pass}`],
        {
          input: p12Buf,
          encoding: "utf-8"
        }
      );
      const pemMatch = keyProc.stdout?.match(
        /-----BEGIN[ A-Z0-9_-]+PRIVATE KEY-----[\s\S]*?-----END[ A-Z0-9_-]+PRIVATE KEY-----/
      );
      if (pemMatch) {
        let email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || "";
        if (!email) {
          const certProc = (0, import_child_process2.spawnSync)(
            "openssl",
            ["pkcs12", "-nodes", "-nokeys", "-passin", `pass:${pass}`],
            {
              input: p12Buf,
              encoding: "utf-8"
            }
          );
          const match = certProc.stdout?.match(
            /(?:emailAddress|CN)\s*=\s*([^,\/\n\r]+@[^,\/\n\r]+)/i
          );
          if (match) email = match[1].trim();
        }
        if (email) {
          const projectId = email.includes("@") ? email.split("@")[1].replace(/\.iam\.gserviceaccount\.com$|\.gserviceaccount\.com$/, "") : "google-play-project";
          return {
            type: "service_account",
            project_id: projectId,
            private_key_id: "p12-key",
            private_key: pemMatch[0].trim(),
            client_email: email,
            client_id: "",
            auth_uri: "https://accounts.google.com/o/oauth2/auth",
            token_uri: GOOGLE_TOKEN_URL,
            auth_provider_x509_cert_url: "https://www.googleapis.com/oauth2/v1/certs",
            client_x509_cert_url: ""
          };
        }
      }
    } catch {
    }
  }
  return null;
}

// src/lib/apple/client.ts
var import_crypto4 = __toESM(require("crypto"));
var import_fs10 = __toESM(require("fs"));
function getAppleConfig() {
  const issuerId = process.env.APPLE_ISSUER_ID;
  let keyId = process.env.APPLE_KEY_ID;
  let privateKey = process.env.APPLE_PRIVATE_KEY;
  if (!privateKey) {
    const configured = process.env.APPLE_PRIVATE_KEY_PATH;
    const keyFile = configured && import_fs10.default.existsSync(configured) ? configured : findAppleKeyFile(keyId);
    if (keyFile) {
      privateKey = import_fs10.default.readFileSync(keyFile, "utf8");
      keyId ||= appleKeyIdFromName(keyFile);
    }
  }
  if (!issuerId || !keyId || !privateKey) {
    return null;
  }
  return { issuerId, keyId, privateKey };
}
function encodeBase64Url(buffer) {
  const b = typeof buffer === "string" ? Buffer.from(buffer) : buffer;
  return b.toString("base64").replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}
function generateAppleJWT(config) {
  const header = {
    alg: "ES256",
    kid: config.keyId,
    typ: "JWT"
  };
  const now = Math.floor(Date.now() / 1e3);
  const payload = {
    iss: config.issuerId,
    iat: now,
    exp: now + 10 * 60,
    // 10 minutes (max 20)
    aud: "appstoreconnect-v1"
  };
  const encodedHeader = encodeBase64Url(JSON.stringify(header));
  const encodedPayload = encodeBase64Url(JSON.stringify(payload));
  const dataToSign = `${encodedHeader}.${encodedPayload}`;
  const signature = import_crypto4.default.sign("SHA256", Buffer.from(dataToSign), {
    key: config.privateKey,
    dsaEncoding: "ieee-p1363"
  });
  const encodedSignature = encodeBase64Url(signature);
  return `${dataToSign}.${encodedSignature}`;
}
async function appleGet(config, route) {
  const res = await fetch(`https://api.appstoreconnect.apple.com/v1${route}`, {
    headers: { Authorization: `Bearer ${generateAppleJWT(config)}` },
    cache: "no-store"
  });
  if (!res.ok) throw new Error(`App Store Connect returned HTTP ${res.status}`);
  return res.json();
}
async function getAppleBuildState(bundleId, version, buildNumber) {
  const config = getAppleConfig();
  if (!config) return null;
  const apps = await appleGet(
    config,
    `/apps?filter[bundleId]=${encodeURIComponent(bundleId)}`
  );
  const app = apps.data.find((a) => a.attributes.bundleId === bundleId);
  if (!app) return null;
  const builds = await appleGet(
    config,
    `/builds?filter[app]=${app.id}&filter[version]=${buildNumber}&filter[preReleaseVersion.version]=${encodeURIComponent(version)}`
  );
  return builds.data[0]?.attributes.processingState ?? null;
}

// src/lib/build/signing.ts
var import_fs11 = __toESM(require("fs"));
var import_path10 = __toESM(require("path"));
var import_child_process3 = require("child_process");
var import_util = require("util");
var run = (0, import_util.promisify)(import_child_process3.execFile);
function getKeystoreConfig() {
  const storePath = process.env.ANDROID_KEYSTORE_PATH;
  const storeBase64 = process.env.ANDROID_KEYSTORE_BASE64;
  const storePassword = process.env.ANDROID_KEYSTORE_PASSWORD;
  const keyAlias = process.env.ANDROID_KEY_ALIAS;
  const keyPassword = process.env.ANDROID_KEY_PASSWORD || storePassword;
  const hasKeystore = Boolean(
    storePath && import_fs11.default.existsSync(storePath) || storeBase64
  );
  const configured = Boolean(hasKeystore && storePassword && keyAlias);
  return {
    configured,
    storeFilePath: storePath,
    storePassword,
    keyAlias,
    keyPassword
  };
}
function injectWorkspaceSigningConfig(androidDir) {
  const config = getKeystoreConfig();
  if (!config.configured) {
    return { injected: false, cleanup: () => {
    } };
  }
  if (!import_fs11.default.existsSync(androidDir)) {
    return { injected: false, cleanup: () => {
    } };
  }
  const keyPropsFile = import_path10.default.join(androidDir, "key.properties");
  let temporaryKeystorePath = null;
  let finalStorePath = config.storeFilePath && import_fs11.default.existsSync(config.storeFilePath) ? import_path10.default.resolve(config.storeFilePath) : void 0;
  if (!finalStorePath && process.env.ANDROID_KEYSTORE_BASE64) {
    temporaryKeystorePath = import_path10.default.join(androidDir, "release-upload.jks");
    import_fs11.default.writeFileSync(
      temporaryKeystorePath,
      Buffer.from(process.env.ANDROID_KEYSTORE_BASE64, "base64"),
      { mode: 384 }
    );
    finalStorePath = temporaryKeystorePath;
  }
  if (!finalStorePath) {
    return { injected: false, cleanup: () => {
    } };
  }
  const keyPropsContent = [
    `storeFile=${finalStorePath}`,
    `storePassword=${config.storePassword}`,
    `keyAlias=${config.keyAlias}`,
    `keyPassword=${config.keyPassword}`
  ].join("\n");
  import_fs11.default.writeFileSync(keyPropsFile, keyPropsContent, {
    encoding: "utf-8",
    mode: 384
  });
  const cleanup = () => {
    try {
      if (import_fs11.default.existsSync(keyPropsFile)) {
        import_fs11.default.unlinkSync(keyPropsFile);
      }
      if (temporaryKeystorePath && import_fs11.default.existsSync(temporaryKeystorePath)) {
        import_fs11.default.unlinkSync(temporaryKeystorePath);
      }
    } catch {
    }
  };
  return { injected: true, cleanup };
}
function fingerprint(keytoolOutput) {
  return keytoolOutput.match(/SHA256:\s*([0-9A-F:]+)/i)?.[1]?.toUpperCase();
}
async function ensureBundleSigned(aabPath, javaHome) {
  const { storePassword, keyPassword, keyAlias, storeFilePath } = getKeystoreConfig();
  const tool = (name) => javaHome ? import_path10.default.join(javaHome, "bin", name) : name;
  const tempDir = import_fs11.default.mkdtempSync(import_path10.default.join(import_path10.default.dirname(aabPath), "sign-"));
  try {
    let keystore = storeFilePath && import_fs11.default.existsSync(storeFilePath) ? storeFilePath : void 0;
    if (!keystore) {
      keystore = import_path10.default.join(tempDir, "upload.jks");
      import_fs11.default.writeFileSync(keystore, Buffer.from(process.env.ANDROID_KEYSTORE_BASE64 ?? "", "base64"), { mode: 384 });
    }
    const env = { ...process.env, AF_STORE_PASS: storePassword, AF_KEY_PASS: keyPassword };
    const expected = fingerprint(
      (await run(tool("keytool"), ["-list", "-v", "-keystore", keystore, "-alias", keyAlias, "-storepass:env", "AF_STORE_PASS"], { env })).stdout
    );
    const signer = async () => {
      try {
        return fingerprint((await run(tool("keytool"), ["-printcert", "-jarfile", aabPath])).stdout);
      } catch {
        return void 0;
      }
    };
    if (!expected) throw new Error("Could not read the upload certificate from the keystore.");
    if (await signer() === expected) return "already";
    await run("zip", ["-q", "-d", aabPath, "META-INF/*.SF", "META-INF/*.RSA", "META-INF/*.DSA", "META-INF/*.EC", "META-INF/MANIFEST.MF"]).catch(() => {
    });
    await run(
      tool("jarsigner"),
      ["-keystore", keystore, "-storepass:env", "AF_STORE_PASS", "-keypass:env", "AF_KEY_PASS", aabPath, keyAlias],
      { env, maxBuffer: 64 * 1024 * 1024 }
    );
    if (await signer() !== expected) throw new Error("The bundle is still not signed with the upload key.");
    return "resigned";
  } finally {
    import_fs11.default.rmSync(tempDir, { recursive: true, force: true });
  }
}
function sweepStaleSigningFiles(baseDir = import_path10.default.join(process.cwd(), ".builds")) {
  let cleanedCount = 0;
  const sweep = (dir, depth) => {
    let entries;
    try {
      entries = import_fs11.default.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = import_path10.default.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (depth > 0 && entry.name !== "node_modules" && entry.name !== "Pods") sweep(full, depth - 1);
      } else if (entry.name === "key.properties" || entry.name === "release-upload.jks") {
        try {
          import_fs11.default.unlinkSync(full);
          cleanedCount++;
        } catch {
        }
      }
    }
  };
  sweep(baseDir, 6);
  return cleanedCount;
}

// src/lib/credentials/manager.ts
var ENV_LOCAL_PATH = import_path11.default.join(process.cwd(), ".env.local");
function maskString(val, prefixLen = 4, suffixLen = 4) {
  if (!val) return "";
  const trimmed = val.trim();
  if (trimmed.length <= prefixLen + suffixLen) {
    return "***";
  }
  return `${trimmed.slice(0, prefixLen)}...${trimmed.slice(-suffixLen)}`;
}
var VAULT_COOKIE_NAME = "appflow_vault";
function parseVaultCookie(cookieHeader) {
  if (!cookieHeader) return {};
  try {
    const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${VAULT_COOKIE_NAME}=([^;]*)`));
    if (!match) return {};
    let raw = match[1].trim();
    try {
      const b64Decoded = Buffer.from(decodeURIComponent(raw), "base64").toString("utf-8");
      if (b64Decoded.trim().startsWith("{") && b64Decoded.trim().endsWith("}")) {
        const parsed2 = JSON.parse(b64Decoded);
        if (typeof parsed2 === "object" && parsed2 !== null) return parsed2;
      }
    } catch {
    }
    while (raw.includes("%")) {
      try {
        const decoded = decodeURIComponent(raw);
        if (decoded === raw) break;
        raw = decoded;
      } catch {
        break;
      }
    }
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}
var VAULT_KEY = /^(GITHUB_TOKEN|(GOOGLE_SERVICE_ACCOUNT|APPLE|ANDROID_KEY|SUPABASE|NEXT_PUBLIC_SUPABASE)[A-Z0-9_]*)$/;
function syncEnvFromVault(vault) {
  for (const [key, val] of Object.entries(vault)) {
    if (VAULT_KEY.test(key) && val && typeof val === "string") {
      process.env[key] = val;
    }
  }
}
function syncEnvFromRequest(req) {
  syncEnvFromDisk();
  if (!req) return {};
  let combinedVault = {};
  const headerVaultRaw = req.headers.get("x-appflow-vault");
  if (headerVaultRaw) {
    try {
      const headerVault = JSON.parse(headerVaultRaw);
      if (typeof headerVault === "object" && headerVault !== null) {
        combinedVault = { ...combinedVault, ...headerVault };
      }
    } catch {
    }
  }
  const cookieHeader = req.headers.get("cookie");
  const cookieVault = parseVaultCookie(cookieHeader);
  combinedVault = { ...cookieVault, ...combinedVault };
  syncEnvFromVault(combinedVault);
  return combinedVault;
}
function syncEnvFromDisk() {
  try {
    if (import_fs12.default.existsSync(ENV_LOCAL_PATH)) {
      const content = import_fs12.default.readFileSync(ENV_LOCAL_PATH, "utf-8");
      for (const line of content.split("\n")) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
        const eqIdx = trimmed.indexOf("=");
        const key = trimmed.slice(0, eqIdx).trim();
        let val = trimmed.slice(eqIdx + 1).trim();
        if (val.startsWith('"') && val.endsWith('"') || val.startsWith("'") && val.endsWith("'")) {
          try {
            val = JSON.parse(val);
          } catch {
            val = val.slice(1, -1);
          }
        }
        if (val) {
          process.env[key] = val;
        }
      }
    }
  } catch {
  }
  const keystore = process.env.ANDROID_KEYSTORE_PATH;
  if (!process.env.ANDROID_KEYSTORE_BASE64 && (!keystore || !import_fs12.default.existsSync(keystore))) {
    const found = findKeyFiles("android-keystore");
    if (found.length === 1) process.env.ANDROID_KEYSTORE_PATH = found[0];
  }
}
function getMaskedCredentialsStatus(req) {
  if (req) {
    syncEnvFromRequest(req);
  } else {
    syncEnvFromDisk();
  }
  const ghToken = process.env.GITHUB_TOKEN;
  const sa = getServiceAccount();
  const apple = getAppleConfig();
  const appleIssuer = process.env.APPLE_ISSUER_ID;
  const appleKeyId = apple?.keyId ?? process.env.APPLE_KEY_ID;
  const hasAppleKey = Boolean(apple || process.env.APPLE_PRIVATE_KEY || findAppleKeyFile(appleKeyId));
  const keystorePath = process.env.ANDROID_KEYSTORE_PATH;
  const keystorePass = process.env.ANDROID_KEYSTORE_PASSWORD;
  const keyAlias = process.env.ANDROID_KEY_ALIAS;
  const hasJsonPath = Boolean(
    process.env.GOOGLE_SERVICE_ACCOUNT_JSON_PATH && import_fs12.default.existsSync(process.env.GOOGLE_SERVICE_ACCOUNT_JSON_PATH)
  );
  const hasP12Path = Boolean(
    process.env.GOOGLE_SERVICE_ACCOUNT_P12_PATH && import_fs12.default.existsSync(process.env.GOOGLE_SERVICE_ACCOUNT_P12_PATH)
  );
  const googlePlayStatus = {
    configured: Boolean(sa),
    clientEmail: sa?.client_email,
    projectId: sa?.project_id,
    hasKeyPath: hasJsonPath || hasP12Path,
    keyType: hasP12Path && !hasJsonPath ? "p12" : "json"
  };
  return {
    github: {
      configured: Boolean(ghToken && ghToken.trim()),
      maskedToken: ghToken ? maskString(ghToken, 8, 4) : void 0
    },
    googlePlay: googlePlayStatus,
    "google-play": googlePlayStatus,
    apple: {
      configured: Boolean(apple),
      issuerIdMasked: appleIssuer ? maskString(appleIssuer, 8, 4) : void 0,
      keyId: appleKeyId,
      hasPrivateKey: hasAppleKey
    },
    keystore: {
      configured: getKeystoreConfig().configured,
      alias: keyAlias,
      pathPresent: Boolean(keystorePath && import_fs12.default.existsSync(keystorePath))
    },
    supabase: {
      configured: Boolean(
        (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL) && (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_KEY)
      ),
      url: (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "") || void 0,
      projectRef: (() => {
        const u = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
        if (!u) return void 0;
        try {
          return new URL(u).hostname.split(".")[0];
        } catch {
          return void 0;
        }
      })()
    }
  };
}

// src/lib/storage/provider.ts
var LocalStorageProvider = class {
  constructor() {
    this.name = "local-filesystem";
  }
  async getApps() {
    return readServerCollection("apps");
  }
  async getApp(id) {
    const apps = await this.getApps();
    return apps.find((a) => a.id === id) || null;
  }
  async saveApp(app) {
    const apps = await this.getApps();
    const idx = apps.findIndex((a) => a.id === app.id);
    if (idx >= 0) {
      apps[idx] = app;
    } else {
      apps.push(app);
    }
    writeServerCollection("apps", apps);
  }
  async deleteApp(id) {
    const apps = await this.getApps();
    writeServerCollection(
      "apps",
      apps.filter((a) => a.id !== id)
    );
    return true;
  }
  async getReleases(appId) {
    return listReleases(appId);
  }
  async getRelease(id) {
    return getRelease(id);
  }
  async saveRelease(release) {
    saveRelease(release);
  }
  async deleteRelease(id) {
    return deleteRelease(id);
  }
  async getStoreListing(appId) {
    return getStoreListing(appId);
  }
  async saveStoreListing(listing) {
    saveStoreListing(listing);
  }
  async getTestingOverview(appId) {
    return getTestingOverview(appId);
  }
  async getTeamMembers() {
    return listTeamMembers();
  }
  async saveTeamMember(member) {
    return addTeamMember(member);
  }
  async deleteTeamMember(id) {
    return removeTeamMember(id);
  }
  async getAutomations() {
    return listAutomations();
  }
  async getNotifications() {
    return listNotifications();
  }
};
function appToRow(app) {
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
    updated_at: app.updatedAt
  };
}
function rowToApp(row) {
  return {
    id: String(row.id || ""),
    name: String(row.name || ""),
    repositoryId: String(row.repository_id || row.repositoryId || ""),
    version: String(row.version || "1.0.0"),
    androidBuildNumber: Number(row.android_build_number ?? row.androidBuildNumber ?? 1),
    iosBuildNumber: Number(row.ios_build_number ?? row.iosBuildNumber ?? 1),
    androidPackage: row.android_package ? String(row.android_package) : row.androidPackage ? String(row.androidPackage) : void 0,
    iosBundleId: row.ios_bundle_id ? String(row.ios_bundle_id) : row.iosBundleId ? String(row.iosBundleId) : void 0,
    googlePlayConnection: row.google_play_connection === "connected" || row.googlePlayConnection === "connected" ? "connected" : "not-connected",
    appStoreConnection: row.app_store_connection === "connected" || row.appStoreConnection === "connected" ? "connected" : "not-connected",
    analysis: row.analysis,
    createdAt: String(row.created_at || row.createdAt || (/* @__PURE__ */ new Date()).toISOString()),
    updatedAt: String(row.updated_at || row.updatedAt || (/* @__PURE__ */ new Date()).toISOString())
  };
}
var SupabaseStorageProvider = class {
  constructor(url, key) {
    this.name = "supabase-postgresql";
    this.localFallback = new LocalStorageProvider();
    this.supabaseUrl = url.replace(/\/$/, "");
    this.supabaseKey = key;
  }
  async fetchTable(table, query = "") {
    try {
      const res = await fetch(`${this.supabaseUrl}/rest/v1/${table}${query}`, {
        headers: {
          apikey: this.supabaseKey,
          Authorization: `Bearer ${this.supabaseKey}`,
          "Content-Type": "application/json"
        }
      });
      if (!res.ok) return [];
      return await res.json();
    } catch {
      return [];
    }
  }
  async getApps() {
    const remote = await this.fetchTable("apps", "?select=*");
    if (remote.length > 0) {
      return remote.map(rowToApp);
    }
    return this.localFallback.getApps();
  }
  async getApp(id) {
    const remote = await this.fetchTable("apps", `?id=eq.${id}&limit=1`);
    if (remote.length > 0) {
      return rowToApp(remote[0]);
    }
    return this.localFallback.getApp(id);
  }
  async saveApp(app) {
    try {
      const row = appToRow(app);
      await fetch(`${this.supabaseUrl}/rest/v1/apps`, {
        method: "POST",
        headers: {
          apikey: this.supabaseKey,
          Authorization: `Bearer ${this.supabaseKey}`,
          "Content-Type": "application/json",
          Prefer: "resolution=merge-duplicates"
        },
        body: JSON.stringify(row)
      });
    } catch {
    }
    await this.localFallback.saveApp(app);
  }
  async deleteApp(id) {
    try {
      await fetch(`${this.supabaseUrl}/rest/v1/apps?id=eq.${id}`, {
        method: "DELETE",
        headers: {
          apikey: this.supabaseKey,
          Authorization: `Bearer ${this.supabaseKey}`
        }
      });
    } catch {
    }
    return this.localFallback.deleteApp(id);
  }
  async getReleases(appId) {
    const query = appId ? `?app_id=eq.${appId}&order=created_at.desc` : "?order=created_at.desc";
    const remote = await this.fetchTable("releases", query);
    return remote.length > 0 ? remote : this.localFallback.getReleases(appId);
  }
  async getRelease(id) {
    const remote = await this.fetchTable("releases", `?id=eq.${id}&limit=1`);
    return remote[0] || this.localFallback.getRelease(id);
  }
  async saveRelease(release) {
    try {
      await fetch(`${this.supabaseUrl}/rest/v1/releases`, {
        method: "POST",
        headers: {
          apikey: this.supabaseKey,
          Authorization: `Bearer ${this.supabaseKey}`,
          "Content-Type": "application/json",
          Prefer: "resolution=merge-duplicates"
        },
        body: JSON.stringify(release)
      });
    } catch {
    }
    await this.localFallback.saveRelease(release);
  }
  async deleteRelease(id) {
    return this.localFallback.deleteRelease(id);
  }
  async getStoreListing(appId) {
    return this.localFallback.getStoreListing(appId);
  }
  async saveStoreListing(listing) {
    await this.localFallback.saveStoreListing(listing);
  }
  async getTestingOverview(appId) {
    return this.localFallback.getTestingOverview(appId);
  }
  async getTeamMembers() {
    const remote = await this.fetchTable("team_members", "?select=*");
    return remote.length > 0 ? remote : this.localFallback.getTeamMembers();
  }
  async saveTeamMember(member) {
    return this.localFallback.saveTeamMember(member);
  }
  async deleteTeamMember(id) {
    return this.localFallback.deleteTeamMember(id);
  }
  async getAutomations() {
    return this.localFallback.getAutomations();
  }
  async getNotifications() {
    return this.localFallback.getNotifications();
  }
};
function getStorageProvider(req) {
  if (req) {
    syncEnvFromRequest(req);
  } else if (process.env.NODE_ENV !== "test") {
    syncEnvFromDisk();
  }
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_KEY;
  if (url && key) {
    return new SupabaseStorageProvider(url, key);
  }
  return new LocalStorageProvider();
}

// src/lib/build/store.ts
var import_fs13 = __toESM(require("fs"));
var import_path12 = __toESM(require("path"));
function isValidBuildId(id) {
  return /^[a-zA-Z0-9_-]{4,64}$/.test(id);
}
var BUILDS_DIR8 = import_path12.default.join(process.cwd(), ".builds");
var JOBS_FILE = import_path12.default.join(BUILDS_DIR8, "jobs.json");
function ensureBuildsDir8() {
  if (!import_fs13.default.existsSync(BUILDS_DIR8)) {
    import_fs13.default.mkdirSync(BUILDS_DIR8, { recursive: true });
  }
}
function isPathContained(baseDir, targetPath) {
  const rel = import_path12.default.relative(import_path12.default.resolve(baseDir), import_path12.default.resolve(targetPath));
  return !rel.startsWith("..") && !import_path12.default.isAbsolute(rel) && rel !== "";
}
function createBuildDir(buildId) {
  if (!isValidBuildId(buildId)) {
    throw new Error(`Invalid buildId format: '${buildId}'`);
  }
  ensureBuildsDir8();
  const dir = import_path12.default.join(BUILDS_DIR8, buildId);
  if (!isPathContained(BUILDS_DIR8, dir)) {
    throw new Error("Path traversal attempted");
  }
  if (!import_fs13.default.existsSync(dir)) {
    import_fs13.default.mkdirSync(dir, { recursive: true });
  }
  return dir;
}
function getExistingBuildDir(buildId) {
  if (!isValidBuildId(buildId)) {
    return null;
  }
  const dir = import_path12.default.join(BUILDS_DIR8, buildId);
  if (!isPathContained(BUILDS_DIR8, dir)) {
    return null;
  }
  return import_fs13.default.existsSync(dir) ? dir : null;
}
function listServerBuilds(appId) {
  ensureBuildsDir8();
  if (!import_fs13.default.existsSync(JOBS_FILE)) {
    return [];
  }
  try {
    const content = import_fs13.default.readFileSync(JOBS_FILE, "utf-8");
    const builds = JSON.parse(content);
    const sorted = builds.sort((a, b) => a.startedAt < b.startedAt ? 1 : -1);
    return appId ? sorted.filter((b) => b.appId === appId) : sorted;
  } catch {
    return [];
  }
}
function getServerBuild(id) {
  const builds = listServerBuilds();
  return builds.find((b) => b.id === id) || null;
}
function isProcessAlive(pid) {
  if (!pid) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}
function failInterruptedBuilds() {
  for (const build of listServerBuilds()) {
    if ((build.status === "running" || build.status === "queued") && !isProcessAlive(build.pid)) {
      updateServerBuild(build.id, { status: "failed", errorSummary: "AppFlow was restarted during this build. Start it again." });
    }
  }
}
function saveServerBuild(build) {
  ensureBuildsDir8();
  const builds = listServerBuilds();
  const idx = builds.findIndex((b) => b.id === build.id);
  if (idx >= 0) {
    builds[idx] = build;
  } else {
    builds.push(build);
  }
  import_fs13.default.writeFileSync(JOBS_FILE, JSON.stringify(builds, null, 2), "utf-8");
}
function updateServerBuild(id, patch) {
  const build = getServerBuild(id);
  if (!build) return null;
  const updated = { ...build, ...patch };
  if ((patch.status === "success" || patch.status === "failed" || patch.status === "blocked" || patch.status === "cancelled") && !updated.completedAt) {
    updated.completedAt = (/* @__PURE__ */ new Date()).toISOString();
    updated.durationMs = new Date(updated.completedAt).getTime() - new Date(updated.startedAt).getTime();
  }
  saveServerBuild(updated);
  return updated;
}
var logLineIndexCache = /* @__PURE__ */ new Map();
function appendServerLog(buildId, message, level = "info") {
  const dir = createBuildDir(buildId);
  const logFile = import_path12.default.join(dir, "logs.jsonl");
  let lineCount = logLineIndexCache.get(buildId);
  if (lineCount === void 0) {
    lineCount = import_fs13.default.existsSync(logFile) ? import_fs13.default.readFileSync(logFile, "utf-8").split("\n").filter(Boolean).length : 0;
  }
  const logLine = {
    index: lineCount,
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    message,
    level
  };
  logLineIndexCache.set(buildId, lineCount + 1);
  import_fs13.default.appendFileSync(logFile, JSON.stringify(logLine) + "\n", "utf-8");
  return logLine;
}
function getServerLogs(buildId, sinceIndex = 0) {
  const dir = getExistingBuildDir(buildId);
  if (!dir) {
    return { lines: [], totalLines: 0 };
  }
  const logFile = import_path12.default.join(dir, "logs.jsonl");
  if (!import_fs13.default.existsSync(logFile)) {
    return { lines: [], totalLines: 0 };
  }
  try {
    const raw = import_fs13.default.readFileSync(logFile, "utf-8");
    const allLines = raw.split("\n").filter(Boolean).map((line) => {
      try {
        return JSON.parse(line);
      } catch {
        return null;
      }
    }).filter((item) => item !== null);
    const filtered = allLines.filter((l) => l.index >= sinceIndex);
    return { lines: filtered, totalLines: allLines.length };
  } catch {
    return { lines: [], totalLines: 0 };
  }
}
function cleanBuildWorkspace(buildId) {
  const dir = getExistingBuildDir(buildId);
  if (!dir) return;
  const workspaceDir = import_path12.default.join(dir, "workspace");
  if (import_fs13.default.existsSync(workspaceDir)) {
    try {
      import_fs13.default.rmSync(workspaceDir, { recursive: true, force: true });
    } catch {
    }
  }
}
function pruneOldBuildArtifacts(maxDays = 14) {
  ensureBuildsDir8();
  const builds = listServerBuilds();
  const cutoffTime = Date.now() - maxDays * 24 * 60 * 60 * 1e3;
  const workspaceCutoffTime = Date.now() - 1 * 24 * 60 * 60 * 1e3;
  let prunedCount = 0;
  for (const build of builds) {
    const buildTime = new Date(build.startedAt).getTime();
    const buildDir = getExistingBuildDir(build.id);
    if (buildDir && buildTime < workspaceCutoffTime) {
      cleanBuildWorkspace(build.id);
    }
    if (buildTime < cutoffTime && build.artifactPath && import_fs13.default.existsSync(build.artifactPath)) {
      try {
        import_fs13.default.unlinkSync(build.artifactPath);
        prunedCount++;
      } catch {
      }
    }
  }
  return prunedCount;
}

// src/lib/build/engine.ts
var import_child_process7 = require("child_process");
var import_fs18 = __toESM(require("fs"));
var import_path16 = __toESM(require("path"));

// src/lib/build/preflight.ts
var import_child_process4 = require("child_process");
var import_fs14 = __toESM(require("fs"));
var import_path13 = __toESM(require("path"));
var import_os3 = __toESM(require("os"));
function tryExec(cmd) {
  try {
    return (0, import_child_process4.execSync)(cmd, { encoding: "utf8", timeout: 3e3, stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return null;
  }
}
function detectFlutterPath() {
  if (process.env.FLUTTER_BIN_PATH && import_fs14.default.existsSync(process.env.FLUTTER_BIN_PATH)) {
    return process.env.FLUTTER_BIN_PATH;
  }
  const defaultUserPath = import_path13.default.join(import_os3.default.homedir(), "development/flutter/bin/flutter");
  if (import_fs14.default.existsSync(defaultUserPath)) {
    return defaultUserPath;
  }
  const whichResult = tryExec("which flutter");
  if (whichResult && import_fs14.default.existsSync(whichResult)) {
    return whichResult;
  }
  return null;
}
function detectAndroidSdkPath() {
  if (process.env.ANDROID_HOME && import_fs14.default.existsSync(process.env.ANDROID_HOME)) {
    return process.env.ANDROID_HOME;
  }
  if (process.env.ANDROID_SDK_ROOT && import_fs14.default.existsSync(process.env.ANDROID_SDK_ROOT)) {
    return process.env.ANDROID_SDK_ROOT;
  }
  const defaultMacPath = import_path13.default.join(import_os3.default.homedir(), "Library/Android/sdk");
  if (import_fs14.default.existsSync(defaultMacPath)) {
    return defaultMacPath;
  }
  return null;
}
function detectXcode() {
  const devPath = tryExec("xcode-select -p");
  if (!devPath || !import_fs14.default.existsSync(devPath)) {
    return { path: null, version: null, installed: false };
  }
  const ver = tryExec("xcodebuild -version");
  const firstLine = ver ? ver.split("\n")[0] : "Xcode Developer Tools";
  return { path: devPath, version: firstLine, installed: true };
}
function detectCocoaPods() {
  const whichPod = tryExec("which pod");
  if (whichPod && import_fs14.default.existsSync(whichPod)) {
    const ver = tryExec("pod --version");
    return { path: whichPod, version: ver || null, installed: true };
  }
  const candidatePaths = [
    "/usr/local/bin/pod",
    "/opt/homebrew/bin/pod",
    import_path13.default.join(import_os3.default.homedir(), ".local/bin/pod")
  ];
  for (const p of candidatePaths) {
    if (import_fs14.default.existsSync(p)) {
      const ver = tryExec(`"${p}" --version`);
      return { path: p, version: ver || null, installed: true };
    }
  }
  return { path: null, version: null, installed: false };
}
function detectIosSigningIdentities() {
  const output = tryExec("security find-identity -v -p codesigning");
  if (!output) {
    return { count: 0, identities: [], hasDistribution: false };
  }
  const lines = output.split("\n").filter((l) => /^\s*\d+\)/.test(l));
  const identities = lines.map((l) => l.trim());
  const hasDistribution = identities.some(
    (id) => id.toLowerCase().includes("apple distribution") || id.toLowerCase().includes("iphone distribution")
  );
  return { count: identities.length, identities, hasDistribution };
}
function detectJavaHome() {
  if (process.env.JAVA_HOME && import_fs14.default.existsSync(process.env.JAVA_HOME)) {
    const v = tryExec(`"${import_path13.default.join(process.env.JAVA_HOME, "bin/java")}" -version 2>&1 | head -1`);
    const valid = Boolean(v && !v.includes("Unable to locate"));
    return { path: process.env.JAVA_HOME, version: valid ? v : null, installed: valid };
  }
  const macJavaHome = tryExec("/usr/libexec/java_home 2>/dev/null");
  if (macJavaHome && import_fs14.default.existsSync(macJavaHome)) {
    const v = tryExec(`"${import_path13.default.join(macJavaHome, "bin/java")}" -version 2>&1 | head -1`);
    const valid = Boolean(v && !v.includes("Unable to locate"));
    return { path: macJavaHome, version: valid ? v : null, installed: valid };
  }
  const whichJava = tryExec("which java");
  if (whichJava) {
    const v = tryExec("java -version 2>&1 | head -1");
    const valid = Boolean(v && !v.includes("Unable to locate"));
    if (valid) return { path: whichJava, version: v, installed: true };
  }
  const candidateDirs = [
    import_path13.default.join(import_os3.default.homedir(), "development/jdk-17/Contents/Home"),
    import_path13.default.join(import_os3.default.homedir(), "development/jdk-17"),
    "/Library/Java/JavaVirtualMachines/temurin-17.jdk/Contents/Home",
    "/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home",
    "/opt/homebrew/opt/openjdk@17"
  ];
  for (const dir of candidateDirs) {
    const binJava = import_path13.default.join(dir, "bin/java");
    if (import_fs14.default.existsSync(binJava)) {
      const v = tryExec(`"${binJava}" -version 2>&1 | head -1`);
      const valid = Boolean(v && !v.includes("Unable to locate"));
      if (valid) return { path: dir, version: v, installed: true };
    }
  }
  return { path: null, version: null, installed: false };
}
function inspectSystemToolchain() {
  const gitPath = tryExec("which git");
  const gitVer = gitPath ? tryExec("git --version") : null;
  const flutterBin = detectFlutterPath();
  const flutterVer = flutterBin ? tryExec(`"${flutterBin}" --version 2>&1 | head -1`) : null;
  const { path: javaPath, version: javaVer, installed: javaInstalled } = detectJavaHome();
  const androidSdkPath = detectAndroidSdkPath();
  const { path: xcodePath, version: xcodeVer, installed: xcodeInstalled } = detectXcode();
  const { path: podPath, version: podVer, installed: podInstalled } = detectCocoaPods();
  const { count: certCount, hasDistribution } = detectIosSigningIdentities();
  const gitCheck = {
    id: "git",
    name: "Git",
    installed: Boolean(gitPath),
    version: gitVer ?? void 0,
    path: gitPath ?? void 0,
    required: true,
    hint: "Install git using Xcode command line tools or brew install git."
  };
  const flutterCheck = {
    id: "flutter",
    name: "Flutter SDK",
    installed: Boolean(flutterBin),
    version: flutterVer ?? void 0,
    path: flutterBin ?? void 0,
    required: false,
    hint: "Required for Flutter apps. Download from flutter.dev."
  };
  const javaCheck = {
    id: "java",
    name: "Java JDK (v17 recommended)",
    installed: javaInstalled,
    version: javaVer ?? void 0,
    path: javaPath ?? void 0,
    required: true,
    hint: "Required for Android Gradle builds. Install via 'brew install openjdk@17'."
  };
  const androidSdkCheck = {
    id: "android-sdk",
    name: "Android SDK",
    installed: Boolean(androidSdkPath),
    path: androidSdkPath ?? void 0,
    required: true,
    hint: "Install Android Studio or set ANDROID_HOME in .env.local."
  };
  const xcodeCheck = {
    id: "xcode",
    name: "Xcode & Command Line Tools",
    installed: xcodeInstalled,
    version: xcodeVer ?? void 0,
    path: xcodePath ?? void 0,
    required: true,
    hint: "Required for iOS compilation. Install via Mac App Store or developer.apple.com."
  };
  const cocoapodsCheck = {
    id: "cocoapods",
    name: "CocoaPods",
    installed: podInstalled,
    version: podVer ?? void 0,
    path: podPath ?? void 0,
    required: false,
    hint: "Required for iOS projects with native Pod dependencies. Install via 'sudo gem install cocoapods'."
  };
  const signingIdentitiesCheck = {
    id: "signing-identities",
    name: "Apple Code Signing Identity",
    installed: certCount > 0,
    version: certCount > 0 ? `${certCount} identity found${hasDistribution ? " (includes Distribution)" : ""}` : void 0,
    required: false,
    hint: "Optional for local testing (uses --no-codesign). Required for App Store / TestFlight exports."
  };
  const details = [];
  if (!gitCheck.installed) details.push("Git is missing.");
  if (!flutterCheck.installed) details.push("Flutter SDK not found on path.");
  if (!javaCheck.installed) details.push("Java runtime not detected. Gradle compilation requires JDK 17.");
  if (!androidSdkCheck.installed) details.push("Android SDK directory not found.");
  if (!xcodeCheck.installed) details.push("Xcode is not installed or configured on host.");
  const readyForAndroidBuild = Boolean(gitCheck.installed && javaCheck.installed && androidSdkCheck.installed);
  const readyForIosBuild = Boolean(gitCheck.installed && xcodeCheck.installed);
  return {
    readyForAndroidBuild,
    readyForIosBuild,
    tools: {
      git: gitCheck,
      flutter: flutterCheck,
      java: javaCheck,
      androidSdk: androidSdkCheck,
      xcode: xcodeCheck,
      cocoapods: cocoapodsCheck,
      signingIdentities: signingIdentitiesCheck
    },
    details
  };
}

// src/lib/build/workspace.ts
var import_fs15 = __toESM(require("fs"));
var import_path14 = __toESM(require("path"));
var import_child_process5 = require("child_process");

// src/lib/project/layout.ts
var IGNORED = /* @__PURE__ */ new Set([
  "node_modules",
  "pods",
  "build",
  ".dart_tool",
  ".git",
  "vendor",
  "deriveddata",
  ".gradle",
  ".symlinks"
]);
var SECONDARY = /(^|\/)(examples?|samples?|tests?|templates?|fixtures|demos?)(\/|$)/i;
var dirname = (p) => p.includes("/") ? p.slice(0, p.lastIndexOf("/")) : "";
var basename = (p) => p.slice(p.lastIndexOf("/") + 1);
var joinPath = (...parts) => parts.filter(Boolean).join("/");
var isInside = (path18, dir) => dir === "" || path18 === dir || path18.startsWith(`${dir}/`);
function byRelevance(a, b) {
  const depth = (p) => p ? p.split("/").length : 0;
  return Number(SECONDARY.test(a)) - Number(SECONDARY.test(b)) || depth(a) - depth(b) || a.localeCompare(b);
}
function appsOnly(dirs) {
  const sorted = [...new Set(dirs)].sort(byRelevance);
  const primary = sorted.filter((d) => !SECONDARY.test(d));
  return primary.length > 0 ? primary : sorted;
}
async function filterByText(paths, read, test) {
  const texts = await Promise.all(paths.map(read));
  return paths.filter((_, i) => test(texts[i] ?? ""));
}
function isAndroidApp(gradle) {
  return gradle.split("\n").filter((line) => !/apply\s*\(?\s*false/.test(line)).some((line) => /com\.android\.application|android[.-]?application\b|^\s*applicationId\b/i.test(line));
}
function isJsMobileApp(text) {
  try {
    const pkg = JSON.parse(text);
    const deps = { ...pkg.dependencies, ...pkg.devDependencies };
    return Boolean(deps["react-native"] || deps["@capacitor/core"]);
  } catch {
    return false;
  }
}
function toAndroid(buildFile, files) {
  const moduleDir = dirname(buildFile);
  let gradleRoot = moduleDir;
  while (gradleRoot && !files.has(joinPath(gradleRoot, "settings.gradle")) && !files.has(joinPath(gradleRoot, "settings.gradle.kts"))) {
    gradleRoot = dirname(gradleRoot);
  }
  const atRoot = files.has("settings.gradle") || files.has("settings.gradle.kts");
  if (!gradleRoot && !atRoot) gradleRoot = dirname(moduleDir);
  const manifest = joinPath(moduleDir, "src/main/AndroidManifest.xml");
  return { gradleRoot, moduleDir, buildFile, manifest: files.has(manifest) ? manifest : void 0 };
}
function toIos(xcodeproj, pbxproj, paths, files) {
  const dir = dirname(xcodeproj);
  const workspaces = paths.filter((p) => p.endsWith(".xcworkspace/contents.xcworkspacedata") && !p.includes(".xcodeproj/")).map(dirname).filter((w) => dirname(w) === dir);
  const name = basename(xcodeproj).replace(".xcodeproj", "");
  const podfile = joinPath(dir, "Podfile");
  const plists = [...pbxproj.matchAll(/INFOPLIST_FILE\s*=\s*"?([^";]+)"?;/g)].map((m) => joinPath(dir, m[1].trim().replace(/^\$[({](SRCROOT|PROJECT_DIR)[)}]\//, ""))).filter((p) => files.has(p));
  return {
    dir,
    xcodeproj,
    workspace: workspaces.find((w) => basename(w) === `${name}.xcworkspace`) ?? workspaces[0],
    podfile: files.has(podfile) ? podfile : void 0,
    infoPlist: plists.find((p) => !/tests?|extension|widget/i.test(p.slice(dir.length))) ?? plists[0],
    generatesInfoPlist: /GENERATE_INFOPLIST_FILE\s*=\s*YES/.test(pbxproj)
  };
}
async function detectProjectLayout(allPaths, read, projectPath) {
  const paths = allPaths.filter((p) => !p.toLowerCase().split("/").slice(0, -1).some((s) => IGNORED.has(s)));
  const files = new Set(paths);
  const named = (...names) => paths.filter((p) => names.includes(basename(p)));
  const [flutterFiles, jsFiles, gradleFiles] = await Promise.all([
    filterByText(named("pubspec.yaml"), read, (t) => /sdk:\s*flutter/.test(t)),
    filterByText(named("package.json"), read, isJsMobileApp),
    filterByText(named("build.gradle", "build.gradle.kts"), read, isAndroidApp)
  ]);
  const pbxprojs = paths.filter(
    (p) => p.endsWith(".xcodeproj/project.pbxproj") && !/(^|\/)macos\//i.test(p)
  );
  const pbxTexts = new Map(
    await Promise.all(pbxprojs.map(async (p) => [dirname(p), await read(p) ?? ""]))
  );
  const xcodeprojs = [...pbxTexts.keys()].filter((p) => /iphoneos|IPHONEOS_DEPLOYMENT_TARGET/.test(pbxTexts.get(p))).sort(byRelevance);
  const androidAll = gradleFiles.map((f) => toAndroid(f, files)).sort((a, b) => byRelevance(a.moduleDir, b.moduleDir));
  const flutterRoots = appsOnly(
    flutterFiles.map(dirname).filter(
      (d) => files.has(joinPath(d, "lib/main.dart")) || androidAll.some((a) => isInside(a.gradleRoot, joinPath(d, "android"))) || xcodeprojs.some((x) => isInside(x, joinPath(d, "ios")))
    )
  );
  const jsRoots = appsOnly(jsFiles.map(dirname));
  let framework;
  let roots;
  if (flutterRoots.length > 0) {
    framework = "flutter";
    roots = flutterRoots;
  } else if (jsRoots.length > 0) {
    framework = "react-native";
    roots = jsRoots;
  } else {
    framework = androidAll.length && xcodeprojs.length ? "native" : androidAll.length ? "native-android" : xcodeprojs.length ? "native-ios" : "unknown";
    roots = [""];
  }
  const root = projectPath !== void 0 && roots.includes(projectPath) ? projectPath : roots[0];
  const otherRoots = roots.filter((r) => r !== root && r !== "");
  const pick = (items, dirOf) => items.find((i) => isInside(dirOf(i), root)) ?? items.find((i) => !otherRoots.some((r) => isInside(dirOf(i), r)));
  const android = pick(androidAll, (a) => a.moduleDir);
  const xcodeproj = pick(xcodeprojs, dirname);
  return {
    framework,
    root,
    roots,
    android,
    ios: xcodeproj ? toIos(xcodeproj, pbxTexts.get(xcodeproj), paths, files) : void 0
  };
}

// src/lib/build/workspace.ts
function listWorkspaceFiles(workspaceDir) {
  return (0, import_child_process5.execFileSync)("git", ["ls-files", "-z"], { cwd: workspaceDir, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 }).split("\0").filter(Boolean);
}
var detect = (workspaceDir, files, projectPath) => detectProjectLayout(
  files,
  async (p) => {
    try {
      return import_fs15.default.readFileSync(import_path14.default.join(workspaceDir, p), "utf8");
    } catch {
      return null;
    }
  },
  projectPath
);
async function prepareWorkspace(workspaceDir, projectPath) {
  let files = listWorkspaceFiles(workspaceDir);
  let layout = await detect(workspaceDir, files, projectPath);
  const moved = [];
  if (layout.framework === "flutter") {
    const platforms = { android: layout.android?.gradleRoot, ios: layout.ios?.dir };
    for (const [name, from] of Object.entries(platforms)) {
      const to = joinPath(layout.root, name);
      if (!from || from === to || isInside(layout.root, from) || import_fs15.default.existsSync(import_path14.default.join(workspaceDir, to))) continue;
      import_fs15.default.renameSync(import_path14.default.join(workspaceDir, from), import_path14.default.join(workspaceDir, to));
      files = files.map((f) => isInside(f, from) ? to + f.slice(from.length) : f);
      moved.push(`${from}/ \u2192 ${to}/`);
    }
    if (moved.length > 0) layout = await detect(workspaceDir, files, layout.root);
  }
  const placements = [
    ["google-services.json", layout.android?.moduleDir],
    ["GoogleService-Info.plist", layout.ios?.infoPlist && import_path14.default.posix.dirname(layout.ios.infoPlist)]
  ];
  for (const [name, dir] of placements) {
    if (dir === void 0) continue;
    const found = files.filter((f) => import_path14.default.posix.basename(f) === name);
    if (found.length !== 1 || isInside(found[0], dir === "." ? "" : dir)) continue;
    import_fs15.default.copyFileSync(import_path14.default.join(workspaceDir, found[0]), import_path14.default.join(workspaceDir, dir, name));
    moved.push(`${found[0]} \u2192 ${joinPath(dir, name)}`);
  }
  return { layout, moved };
}
function findBuildOutputs(workspaceDir, ext, since) {
  const found = [];
  const walk = (dir) => {
    for (const entry of import_fs15.default.readdirSync(dir, { withFileTypes: true })) {
      const full = import_path14.default.join(dir, entry.name);
      if (entry.name.endsWith(ext) && entry.isDirectory() === (ext === ".app")) {
        const mtime = import_fs15.default.statSync(full).mtimeMs;
        if (mtime >= since && !/androidTest|-unaligned/i.test(entry.name)) found.push({ file: full, mtime });
      } else if (entry.isDirectory() && !/^(node_modules|Pods|\.git|intermediates|\.gradle|\.dart_tool)$/.test(entry.name)) {
        walk(full);
      }
    }
  };
  walk(workspaceDir);
  const inOutputs = (f) => Number(/\/outputs\/|iphoneos/.test(f));
  found.sort((a, b) => inOutputs(b.file) - inOutputs(a.file) || b.mtime - a.mtime);
  return found.map((f) => f.file);
}

// src/lib/build/ios-package.ts
var import_fs16 = __toESM(require("fs"));
var import_os4 = __toESM(require("os"));
var import_path15 = __toESM(require("path"));
var import_crypto5 = __toESM(require("crypto"));
var import_child_process6 = require("child_process");
var import_util2 = require("util");
var exec = (0, import_util2.promisify)(import_child_process6.execFile);
var run2 = async (cmd, args, cwd) => (await exec(cmd, args, { cwd, timeout: 18e4, maxBuffer: 64 * 1024 * 1024 })).stdout;
var readPlist = async (file, key, format = "raw") => {
  try {
    return (await run2("plutil", ["-extract", key, format, "-o", "-", file])).trim();
  } catch {
    return void 0;
  }
};
function profileMatches(appIdentifier, bundleId) {
  const pattern = appIdentifier.slice(appIdentifier.indexOf(".") + 1);
  return pattern === bundleId || pattern.endsWith("*") && bundleId.startsWith(pattern.slice(0, -1));
}
async function readProfile(file, tempDir) {
  try {
    const plist = import_path15.default.join(tempDir, `${import_crypto5.default.randomUUID()}.plist`);
    await run2("security", ["cms", "-D", "-i", file, "-o", plist]);
    const certificates = [];
    for (let i = 0; ; i++) {
      const der = await readPlist(plist, `DeveloperCertificates.${i}`);
      if (!der) break;
      certificates.push(new import_crypto5.default.X509Certificate(Buffer.from(der, "base64")).fingerprint.replace(/:/g, ""));
    }
    const restricted = await readPlist(plist, "ProvisionedDevices", "xml1") || await readPlist(plist, "ProvisionsAllDevices") === "true" || await readPlist(plist, "Entitlements.get-task-allow") === "true";
    return {
      file,
      plist,
      name: await readPlist(plist, "Name") ?? import_path15.default.basename(file),
      appIdentifier: await readPlist(plist, "Entitlements.application-identifier") ?? "",
      expires: Date.parse(await readPlist(plist, "ExpirationDate") ?? ""),
      isAppStore: !restricted,
      certificates
    };
  } catch {
    return null;
  }
}
async function signingIdentities() {
  const keychain = import_path15.default.join(process.env.HOME || import_os4.default.homedir(), "Library/Keychains/appflow.keychain-db");
  if (import_fs16.default.existsSync(keychain)) {
    await run2("security", ["unlock-keychain", "-p", process.env.APPFLOW_KEYCHAIN_PASSWORD || "appflow_ci_secret", keychain]).catch(() => {
    });
  }
  const output = await run2("security", ["find-identity", "-v", "-p", "codesigning"]);
  return [...output.matchAll(/^\s*\d+\)\s+([0-9A-F]{40})/gm)].map((m) => m[1]);
}
var children = (dir, ext) => import_fs16.default.existsSync(dir) ? import_fs16.default.readdirSync(dir).filter((f) => ext.test(f)).map((f) => import_path15.default.join(dir, f)) : [];
async function packageIosApp(params) {
  const { appPath, destPath, buildDir, log } = params;
  const payload = import_path15.default.join(buildDir, "Payload");
  const tempDir = import_fs16.default.mkdtempSync(import_path15.default.join(buildDir, "ios-sign-"));
  import_fs16.default.rmSync(payload, { recursive: true, force: true });
  import_fs16.default.mkdirSync(payload);
  try {
    const app = import_path15.default.join(payload, import_path15.default.basename(appPath));
    import_fs16.default.cpSync(appPath, app, { recursive: true, verbatimSymlinks: true });
    const extensions = children(import_path15.default.join(app, "PlugIns"), /\.appex$/);
    const bundles = [...extensions, app];
    for (const bundle of bundles) {
      const plist = import_path15.default.join(bundle, "Info.plist");
      await run2("plutil", ["-replace", "CFBundleShortVersionString", "-string", params.version.replace(/^v/, ""), plist]);
      await run2("plutil", ["-replace", "CFBundleVersion", "-string", String(params.buildNumber), plist]);
    }
    const bundleId = await readPlist(import_path15.default.join(app, "Info.plist"), "CFBundleIdentifier");
    if (!bundleId) throw new Error("The compiled app has no bundle identifier.");
    if (params.sign) {
      const identities = await signingIdentities();
      const profiles = (await Promise.all(findKeyFiles("ios-profile").map((f) => readProfile(f, tempDir)))).filter(
        (p) => p !== null
      );
      for (const bundle of bundles) {
        const id = await readPlist(import_path15.default.join(bundle, "Info.plist"), "CFBundleIdentifier") ?? bundleId;
        const matching = profiles.filter((p) => profileMatches(p.appIdentifier, id));
        const usable = matching.filter((p) => p.isAppStore && p.expires > Date.now()).sort((a, b) => Number(a.appIdentifier.endsWith("*")) - Number(b.appIdentifier.endsWith("*")) || b.expires - a.expires);
        if (usable.length === 0) {
          const why = matching.length === 0 ? "none was found" : matching.some((p) => p.isAppStore) ? "the one found has expired" : "the one found is for development or ad hoc, not the App Store";
          throw new Error(
            `No App Store provisioning profile for '${id}': ${why}. Download one from developer.apple.com/account/resources/profiles and add it on the Credentials page.`
          );
        }
        const profile = usable.find((p) => p.certificates.some((c) => identities.includes(c)));
        if (!profile) {
          throw new Error(
            `The signing certificate for profile '${usable[0].name}' is not in this Mac's keychain. Import its distribution certificate (.p12), or create a profile that uses a certificate you have.`
          );
        }
        const identity = profile.certificates.find((c) => identities.includes(c));
        import_fs16.default.copyFileSync(profile.file, import_path15.default.join(bundle, "embedded.mobileprovision"));
        const entitlements = import_path15.default.join(tempDir, `${import_crypto5.default.randomUUID()}.entitlements`);
        await run2("plutil", ["-extract", "Entitlements", "xml1", "-o", entitlements, profile.plist]);
        const team = profile.appIdentifier.slice(0, profile.appIdentifier.indexOf("."));
        await run2("plutil", ["-replace", "application-identifier", "-string", `${team}.${id}`, entitlements]);
        for (const framework of children(import_path15.default.join(bundle, "Frameworks"), /\.(framework|dylib)$/)) {
          await run2("codesign", ["-f", "-s", identity, "--timestamp", framework]);
        }
        await run2("codesign", ["-f", "-s", identity, "--entitlements", entitlements, "--generate-entitlement-der", "--timestamp", bundle]);
        log(`   [SIGNING]: Signed ${id} with profile '${profile.name}'.`);
      }
      await run2("codesign", ["--verify", "--deep", "--strict", app]);
    }
    import_fs16.default.rmSync(destPath, { force: true });
    await run2("/usr/bin/zip", ["-q", "-r", "-y", destPath, "Payload"], buildDir);
    return { bundleId };
  } finally {
    import_fs16.default.rmSync(payload, { recursive: true, force: true });
    import_fs16.default.rmSync(tempDir, { recursive: true, force: true });
  }
}

// src/lib/build/validate.ts
var import_fs17 = __toESM(require("fs"));
function validateBuildArtifact(filePath) {
  if (!filePath || !import_fs17.default.existsSync(filePath)) {
    return { valid: false, format: "unknown", sizeBytes: 0, error: "Artifact file does not exist" };
  }
  const stat = import_fs17.default.statSync(filePath);
  if (stat.size < 1024) {
    return {
      valid: false,
      format: "unknown",
      sizeBytes: stat.size,
      error: `Artifact file is too small (${stat.size} bytes). Expected complete binary package.`
    };
  }
  const fd = import_fs17.default.openSync(filePath, "r");
  const headerBuf = Buffer.alloc(4);
  import_fs17.default.readSync(fd, headerBuf, 0, 4, 0);
  const isZip = headerBuf[0] === 80 && headerBuf[1] === 75 && headerBuf[2] === 3 && headerBuf[3] === 4;
  if (!isZip) {
    import_fs17.default.closeSync(fd);
    return {
      valid: false,
      format: "unknown",
      sizeBytes: stat.size,
      error: "Artifact is not a valid ZIP container (missing PK\\x03\\x04 signature)"
    };
  }
  const sampleSize = Math.min(stat.size, 65536);
  const headBuf = Buffer.alloc(sampleSize);
  import_fs17.default.readSync(fd, headBuf, 0, sampleSize, 0);
  const tailBuf = Buffer.alloc(sampleSize);
  const tailOffset = Math.max(0, stat.size - sampleSize);
  import_fs17.default.readSync(fd, tailBuf, 0, sampleSize, tailOffset);
  import_fs17.default.closeSync(fd);
  const combined = Buffer.concat([headBuf, tailBuf]).toString("latin1");
  const isAab = filePath.endsWith(".aab") || combined.includes("BundleConfig.pb") || combined.includes("base/manifest/AndroidManifest.xml");
  const isApk = filePath.endsWith(".apk") || combined.includes("AndroidManifest.xml") || combined.includes("classes.dex");
  const isIpa = filePath.endsWith(".ipa") || combined.includes("Payload/") || combined.includes("Info.plist");
  const format = isAab ? "aab" : isApk ? "apk" : isIpa ? "ipa" : "unknown";
  const hasManifest = combined.includes("AndroidManifest.xml") || combined.includes("base/manifest/AndroidManifest.xml") || combined.includes("Info.plist");
  if (isAab && !hasManifest && !combined.includes("BundleConfig.pb")) {
    return {
      valid: false,
      format: "aab",
      sizeBytes: stat.size,
      error: "Android App Bundle is missing required BundleConfig.pb or AndroidManifest"
    };
  }
  if (isApk && !hasManifest) {
    return {
      valid: false,
      format: "apk",
      sizeBytes: stat.size,
      error: "Android APK package is missing required AndroidManifest.xml"
    };
  }
  if (isIpa && !hasManifest && !combined.includes("Payload/")) {
    return {
      valid: false,
      format: "ipa",
      sizeBytes: stat.size,
      error: "iOS IPA package is missing required Payload/ or Info.plist"
    };
  }
  return {
    valid: true,
    format,
    sizeBytes: stat.size,
    hasManifest
  };
}

// src/lib/build/engine.ts
failInterruptedBuilds();
if (!listServerBuilds().some((b) => b.status === "running")) sweepStaleSigningFiles();
var activeProcesses = /* @__PURE__ */ new Map();
var buildQueue = [];
var isWorkerBusy = false;
function isValidRepositoryId(repoId) {
  if (!repoId || typeof repoId !== "string") return false;
  if (repoId.startsWith("-") || repoId.includes("..") || repoId.length > 100) return false;
  return /^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(repoId);
}
function isValidVersion(version) {
  if (!version || typeof version !== "string") return false;
  if (version.includes("/") || version.includes("\\") || version.includes("..") || version.length > 32) {
    return false;
  }
  return /^v?[0-9]+(\.[0-9]+)*(-[a-zA-Z0-9.]+)?$/.test(version);
}
function isValidBuildNumber(buildNumber) {
  return typeof buildNumber === "number" && Number.isInteger(buildNumber) && buildNumber > 0 && buildNumber < 21e8;
}
function getSanitizedBuildEnv() {
  const env = { ...process.env };
  const blockedPrefixes = [
    "GOOGLE_",
    "APPLE_",
    "GITHUB_",
    "FIREBASE_",
    "SUPABASE_",
    "AWS_",
    "AZURE_",
    "ANTHROPIC_",
    "OPENAI_"
  ];
  const blockedExact = [
    "APPFLOW_API_SECRET",
    "ANDROID_KEYSTORE_PASSWORD",
    "ANDROID_KEY_PASSWORD",
    "ANDROID_KEYSTORE_BASE64",
    "SECRET_KEY",
    "PRIVATE_KEY",
    "API_KEY",
    "TOKEN"
  ];
  for (const k of Object.keys(env)) {
    if (blockedPrefixes.some((p) => k.startsWith(p))) {
      delete env[k];
    } else if (blockedExact.includes(k)) {
      delete env[k];
    }
  }
  const { path: javaPath } = detectJavaHome();
  if (javaPath) {
    env.JAVA_HOME = javaPath;
    env.PATH = `${import_path16.default.join(javaPath, "bin")}:${env.PATH || ""}`;
  }
  return env;
}
var BuildCancelledError = class extends Error {
};
var isCancelled = (buildId) => getServerBuild(buildId)?.status === "cancelled";
function runStep(buildId, command, args, options) {
  if (isCancelled(buildId)) return Promise.reject(new BuildCancelledError());
  return new Promise((resolve, reject) => {
    const proc = (0, import_child_process7.spawn)(command, args, {
      cwd: options.cwd,
      stdio: ["ignore", "pipe", "pipe"],
      env: options.env,
      detached: true
    });
    activeProcesses.set(buildId, proc);
    let cause = "";
    let previous = "";
    const forward = (level) => (data) => {
      for (const raw of data.toString().split("\n").filter(Boolean)) {
        const line = options.secret ? raw.replaceAll(options.secret, "***") : raw;
        if (/(^|\s)(error|fatal|e)( \([^)]*\))?: /i.test(line) || /What went wrong:/.test(previous)) cause = line.trim().slice(0, 300);
        previous = line;
        appendServerLog(buildId, `   ${line}`, level);
      }
    };
    proc.stdout?.on("data", forward("info"));
    proc.stderr?.on("data", forward("warn"));
    proc.on("close", (code) => {
      activeProcesses.delete(buildId);
      if (isCancelled(buildId)) reject(new BuildCancelledError());
      else if (code === 0) resolve();
      else reject(new Error(cause ? `${options.failure}: ${cause}` : `${options.failure} (exit code ${code})`));
    });
    proc.on("error", (err) => {
      activeProcesses.delete(buildId);
      reject(err);
    });
  });
}
async function installJsDependencies(buildId, workspaceDir, appDir, env) {
  const managers = [
    ["pnpm-lock.yaml", "pnpm", ["install", "--frozen-lockfile"]],
    ["yarn.lock", "yarn", ["install"]],
    ["package-lock.json", "npm", ["ci"]]
  ];
  for (let dir = appDir; ; dir = import_path16.default.dirname(dir)) {
    const match = managers.find(([lockfile]) => import_fs18.default.existsSync(import_path16.default.join(dir, lockfile)));
    if (match || dir === workspaceDir) {
      const [, command, args] = match ?? ["", "npm", ["install"]];
      const cwd = match ? dir : appDir;
      appendServerLog(buildId, `   Executing '${command} ${args.join(" ")}'...`, "info");
      return runStep(buildId, command, args, { cwd, env, failure: `${command} install failed` });
    }
  }
}
function pickScheme(container, cwd, projectName) {
  const output = (0, import_child_process7.execFileSync)("xcodebuild", ["-list", "-json", ...container], { cwd, encoding: "utf8", timeout: 18e4 });
  const info = JSON.parse(output.slice(output.indexOf("{")));
  const schemes = (info.workspace ?? info.project)?.schemes ?? [];
  const scheme = schemes.includes(projectName) ? projectName : schemes.find((s) => !/tests?$|^Pods|extension|widget/i.test(s));
  if (!scheme) throw new Error("The Xcode project has no app scheme. Open it in Xcode and share its scheme.");
  return scheme;
}
async function processQueue() {
  if (isWorkerBusy || buildQueue.length === 0) {
    return;
  }
  isWorkerBusy = true;
  const nextTask = buildQueue.shift();
  const { buildId, params } = nextTask;
  try {
    await executeBuildPipeline(buildId, params);
  } catch (err) {
    console.error(`Error in build pipeline ${buildId}:`, err);
  } finally {
    isWorkerBusy = false;
    setTimeout(processQueue, 100);
  }
}
async function executeBuildPipeline(buildId, params) {
  const branch = params.branch || "main";
  const buildMode = params.buildMode || "release-aab";
  const buildDir = createBuildDir(buildId);
  const workspaceDir = import_path16.default.join(buildDir, "workspace");
  const startTime = Date.now();
  let signingCleanup = () => {
  };
  try {
    updateServerBuild(buildId, { status: "running" });
    appendServerLog(buildId, `\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550`, "step");
    appendServerLog(buildId, `\u{1F680} Starting AppFlow Build [${buildId}]`, "step");
    const platformDisplay = params.platform === "ios" ? "iOS" : "Android";
    appendServerLog(buildId, `   App: ${params.appName} | Platform: ${platformDisplay} | Target: ${buildMode.toUpperCase()}`, "info");
    appendServerLog(buildId, `   Repository: ${params.repositoryId} | Branch: ${branch}`, "info");
    appendServerLog(buildId, `   Version: v${params.version} (Build #${params.buildNumber})`, "info");
    appendServerLog(buildId, `   Sandboxing: Child process environment stripped of all cloud credentials`, "info");
    appendServerLog(buildId, `\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550`, "step");
    appendServerLog(buildId, `[1/6] \u{1F50D} Inspecting System Toolchain...`, "step");
    const toolchain = inspectSystemToolchain();
    for (const tool of Object.values(toolchain.tools)) {
      if (tool.installed) {
        appendServerLog(buildId, `   \u2022 ${tool.name}: Installed (${tool.version || tool.path})`, "info");
      } else if (tool.required) {
        appendServerLog(buildId, `   \u2022 ${tool.name}: Missing (${tool.hint})`, "warn");
      }
    }
    appendServerLog(buildId, `[2/6] \u{1F4E5} Cloning repository ${params.repositoryId} [branch: ${branch}]...`, "step");
    if (import_fs18.default.existsSync(workspaceDir)) {
      import_fs18.default.rmSync(workspaceDir, { recursive: true, force: true });
    }
    import_fs18.default.mkdirSync(workspaceDir, { recursive: true });
    const token = process.env.GITHUB_TOKEN;
    if (!token) {
      throw new Error("GitHub PAT not configured on server host (.env.local missing GITHUB_TOKEN)");
    }
    const cloneUrl = `https://x-access-token:${token}@github.com/${params.repositoryId}.git`;
    const sanitizedEnv = getSanitizedBuildEnv();
    const repoUrl = `https://github.com/${params.repositoryId}.git`;
    await runStep(buildId, "git", ["clone", "--depth", "1", "--branch", branch, cloneUrl, workspaceDir], {
      env: sanitizedEnv,
      failure: "Git clone failed",
      secret: token
    });
    (0, import_child_process7.execFileSync)("git", ["remote", "set-url", "origin", repoUrl], { cwd: workspaceDir });
    let commitSha;
    let commitMessage;
    let commitAuthor;
    try {
      const git = (...args) => (0, import_child_process7.execFileSync)("git", args, { cwd: workspaceDir, encoding: "utf8" }).trim();
      commitSha = git("rev-parse", "--short", "HEAD");
      commitMessage = git("log", "-1", "--pretty=%s");
      commitAuthor = git("log", "-1", "--pretty=%an");
      appendServerLog(buildId, `   \u2713 Cloned commit: ${commitSha} ("${commitMessage}") by ${commitAuthor}`, "info");
      updateServerBuild(buildId, { commitSha, commitMessage, commitAuthor });
    } catch {
      appendServerLog(buildId, `   \u2713 Repository successfully cloned to workspace.`, "info");
    }
    appendServerLog(buildId, `[3/6] \u{1F50E} Validating Project Configuration...`, "step");
    const { layout, moved } = await prepareWorkspace(workspaceDir, params.projectPath);
    const { android, ios } = layout;
    const inWorkspace = (p) => import_path16.default.join(workspaceDir, p);
    const projectDir = inWorkspace(layout.root);
    const isFlutter = layout.framework === "flutter";
    const isIos = params.platform === "ios";
    const flutterBin = detectFlutterPath();
    appendServerLog(buildId, `   \u2022 Framework: ${layout.framework}`, "info");
    appendServerLog(buildId, `   \u2022 App folder: ${layout.root || "repository root"}`, "info");
    if (layout.roots.length > 1) {
      appendServerLog(buildId, `   \u2022 This repository has several apps (${layout.roots.join(", ")}). Building '${layout.root}'.`, "warn");
    }
    for (const move of moved) appendServerLog(buildId, `   \u2022 Moved into place for this build: ${move}`, "info");
    appendServerLog(buildId, `   \u2022 Android project: ${android ? android.buildFile : "Not detected"}`, android || isIos ? "info" : "warn");
    appendServerLog(buildId, `   \u2022 iOS project: ${ios ? ios.xcodeproj : "Not detected"}`, ios || !isIos ? "info" : "warn");
    const gradlew = android && import_path16.default.join(inWorkspace(android.gradleRoot), "gradlew");
    let missingReason = "";
    if (params.projectPath !== void 0 && !layout.roots.includes(params.projectPath)) {
      missingReason = `No app found in folder '${params.projectPath}'. Re-analyze the repository.`;
    } else if (isIos ? !ios : !android) {
      missingReason = isIos ? `No iOS app (.xcodeproj) found anywhere in the repository.` : `No android app (build.gradle with the application plugin) found anywhere in the repository.`;
    } else if (isFlutter && !import_fs18.default.existsSync(import_path16.default.join(projectDir, params.platform))) {
      missingReason = `Flutter needs the ${params.platform} project at '${import_path16.default.posix.join(layout.root, params.platform)}', and it could not be moved there automatically.`;
    } else if (isIos ? !toolchain.readyForIosBuild : !toolchain.readyForAndroidBuild) {
      missingReason = `Host ${isIos ? "iOS " : ""}toolchain not ready: ${toolchain.details.join("; ")}`;
    } else if (isFlutter && !flutterBin) {
      missingReason = `Flutter executable not found on host path.`;
    } else if (!isIos && !isFlutter && !import_fs18.default.existsSync(gradlew)) {
      missingReason = `The Gradle wrapper (gradlew) is missing from '${android.gradleRoot || "the repository root"}'. Commit it to the repository.`;
    }
    if (missingReason) {
      appendServerLog(
        buildId,
        `\u274C [BUILD BLOCKED]: Native compilation requirements not met.`,
        "error"
      );
      appendServerLog(buildId, `   Reason: ${missingReason}`, "error");
      updateServerBuild(buildId, {
        status: "blocked",
        errorSummary: `Build blocked: ${missingReason}`,
        isDemoArtifact: true
      });
      return;
    }
    appendServerLog(buildId, `[4/6] \u{1F4E6} Resolving Project Dependencies...`, "step");
    if (isFlutter) {
      await runStep(buildId, flutterBin, ["pub", "get"], {
        cwd: projectDir,
        env: sanitizedEnv,
        failure: "flutter pub get failed"
      });
    } else if (layout.framework === "react-native") {
      await installJsDependencies(buildId, workspaceDir, projectDir, sanitizedEnv);
    } else {
      appendServerLog(buildId, `   No package manager step needed for a native project.`, "info");
    }
    const compileStart = Date.now();
    const versionName = params.version.replace(/^v/, "");
    let outputs;
    if (isIos) {
      appendServerLog(buildId, `[5/6] \u2699\uFE0F Compiling iOS Application...`, "step");
      const iosDir = inWorkspace(ios.dir);
      const podfilePath = import_path16.default.join(iosDir, "Podfile");
      let podfileTemporarilyRenamed = false;
      const pbxproj = import_fs18.default.readFileSync(import_path16.default.join(inWorkspace(ios.xcodeproj), "project.pbxproj"), "utf8");
      const podfileUnused = isFlutter && pbxproj.includes("FlutterGeneratedPluginSwiftPackage") && !/Pods[-_]/.test(pbxproj);
      if ((podfileUnused || !toolchain.tools.cocoapods.installed) && import_fs18.default.existsSync(podfilePath)) {
        appendServerLog(
          buildId,
          podfileUnused ? `   [SWIFTPM]: The project uses Swift packages, so its leftover Podfile is ignored for this build.` : `   [SWIFTPM]: CocoaPods not detected. Activating native Swift Package Manager (SwiftPM) mode...`,
          "info"
        );
        try {
          import_fs18.default.renameSync(podfilePath, `${podfilePath}.appflow.bak`);
          podfileTemporarilyRenamed = true;
        } catch {
        }
      }
      try {
        if (isFlutter) {
          await runStep(
            buildId,
            flutterBin,
            ["build", "ios", "--release", "--no-codesign", `--build-name=${versionName}`, `--build-number=${params.buildNumber}`],
            { cwd: projectDir, env: sanitizedEnv, failure: "iOS compilation failed" }
          );
          outputs = findBuildOutputs(import_path16.default.join(projectDir, "build"), ".app", compileStart);
        } else {
          if (ios.podfile && toolchain.tools.cocoapods.installed) {
            await runStep(buildId, toolchain.tools.cocoapods.path, ["install"], {
              cwd: iosDir,
              env: { LANG: "en_US.UTF-8", ...sanitizedEnv },
              failure: "pod install failed"
            });
          }
          const name = import_path16.default.basename(ios.xcodeproj, ".xcodeproj");
          const workspace = [`${name}.xcworkspace`, ios.workspace && import_path16.default.basename(ios.workspace)].find(
            (w) => w && import_fs18.default.existsSync(import_path16.default.join(iosDir, w))
          );
          const container = workspace ? ["-workspace", workspace] : ["-project", `${name}.xcodeproj`];
          const derivedData = import_path16.default.join(buildDir, "DerivedData");
          try {
            await runStep(
              buildId,
              "xcodebuild",
              [
                ...container,
                "-scheme",
                pickScheme(container, iosDir, name),
                "-configuration",
                "Release",
                "-destination",
                "generic/platform=iOS",
                "-derivedDataPath",
                derivedData,
                "CODE_SIGNING_ALLOWED=NO",
                "build"
              ],
              { cwd: iosDir, env: sanitizedEnv, failure: "iOS compilation failed" }
            );
            const products = import_path16.default.join(workspaceDir, ".appflow-products");
            import_fs18.default.renameSync(import_path16.default.join(derivedData, "Build/Products"), products);
            outputs = findBuildOutputs(products, ".app", compileStart);
          } finally {
            import_fs18.default.rmSync(derivedData, { recursive: true, force: true });
          }
        }
      } finally {
        if (podfileTemporarilyRenamed && import_fs18.default.existsSync(`${podfilePath}.appflow.bak`)) {
          try {
            import_fs18.default.renameSync(`${podfilePath}.appflow.bak`, podfilePath);
          } catch {
          }
        }
      }
    } else {
      appendServerLog(
        buildId,
        `[5/6] \u2699\uFE0F Compiling ${buildMode === "release-aab" ? "Android App Bundle (AAB)" : "Android APK"}...`,
        "step"
      );
      const signing = injectWorkspaceSigningConfig(inWorkspace(android.gradleRoot));
      signingCleanup = signing.cleanup;
      if (signing.injected) {
        appendServerLog(
          buildId,
          `   [SIGNING]: Injected ephemeral release signing key.properties into workspace.`,
          "info"
        );
      } else if (buildMode === "release-aab") {
        appendServerLog(
          buildId,
          `\u274C [SIGNING BLOCKED]: A release AAB cannot be built with debug signing. Configure ANDROID_KEYSTORE_PATH, ANDROID_KEYSTORE_PASSWORD, and ANDROID_KEY_ALIAS in .env.local to proceed.`,
          "error"
        );
        updateServerBuild(buildId, {
          status: "blocked",
          errorSummary: "Release AAB build blocked: No release keystore configured on host."
        });
        return;
      } else {
        appendServerLog(
          buildId,
          `   [SIGNING]: Host keystore not configured; continuing with debug build config.`,
          "warn"
        );
      }
      const isBundle = buildMode === "release-aab";
      if (isFlutter) {
        await runStep(
          buildId,
          flutterBin,
          ["build", isBundle ? "appbundle" : "apk", "--release", `--build-name=${versionName}`, `--build-number=${params.buildNumber}`],
          { cwd: projectDir, env: sanitizedEnv, failure: "Compilation failed" }
        );
      } else {
        const versionScript = import_path16.default.join(buildDir, "version.init.gradle");
        import_fs18.default.writeFileSync(
          versionScript,
          `allprojects {
  pluginManager.withPlugin("com.android.application") {
    def components = extensions.getByName("androidComponents")
    components.onVariants(components.selector().all()) { variant ->
      variant.outputs.each {
        it.versionCode.set(${params.buildNumber})
        it.versionName.set(${JSON.stringify(versionName)})
      }
    }
  }
}
`
        );
        await runStep(
          buildId,
          "bash",
          [
            "./gradlew",
            isBundle ? "bundleRelease" : "assembleRelease",
            "--init-script",
            versionScript
          ],
          {
            cwd: inWorkspace(android.gradleRoot),
            env: { ANDROID_HOME: toolchain.tools.androidSdk.path, ...sanitizedEnv },
            failure: "Compilation failed"
          }
        );
      }
      outputs = findBuildOutputs(isFlutter ? projectDir : inWorkspace(android.moduleDir), isBundle ? ".aab" : ".apk", compileStart);
    }
    appendServerLog(buildId, `[6/6] \u{1F4E6} Finalizing & Validating Build Artifacts...`, "step");
    if (isCancelled(buildId)) throw new BuildCancelledError();
    const nativeArtifactPath = outputs[0];
    if (!nativeArtifactPath) {
      throw new Error(`The compiler finished but produced no ${isIos ? ".app" : buildMode === "release-aab" ? ".aab" : ".apk"} file.`);
    }
    if (outputs.length > 1) {
      appendServerLog(
        buildId,
        `   \u26A0\uFE0F Several outputs were built (${outputs.map((o) => import_path16.default.basename(o)).join(", ")}). Using ${import_path16.default.basename(nativeArtifactPath)}.`,
        "warn"
      );
    }
    const artifactDir = import_path16.default.join(buildDir, "artifact");
    if (!import_fs18.default.existsSync(artifactDir)) {
      import_fs18.default.mkdirSync(artifactDir, { recursive: true });
    }
    const sanitizedAppName = params.appName.toLowerCase().replace(/[^a-z0-9]/g, "-");
    const ext = isIos ? "ipa" : buildMode === "release-aab" ? "aab" : "apk";
    const fileName = `${sanitizedAppName}-v${params.version}-${params.buildNumber}.${ext}`;
    const destPath = import_path16.default.join(artifactDir, fileName);
    if (isIos) {
      const { bundleId } = await packageIosApp({
        appPath: nativeArtifactPath,
        destPath,
        buildDir,
        version: versionName,
        buildNumber: params.buildNumber,
        sign: buildMode === "release-ipa",
        log: (message) => appendServerLog(buildId, message, "info")
      });
      updateServerBuild(buildId, { bundleId });
    } else {
      import_fs18.default.copyFileSync(nativeArtifactPath, destPath);
      if (ext === "aab") {
        const result = await ensureBundleSigned(destPath, detectJavaHome().path);
        appendServerLog(
          buildId,
          result === "resigned" ? `   [SIGNING]: The project did not use your upload key, so AppFlow signed the bundle with it.` : `   [SIGNING]: Bundle is signed with your upload key.`,
          "info"
        );
      }
    }
    const validation = validateBuildArtifact(destPath);
    if (!validation.valid) {
      throw new Error(`Artifact validation failed: ${validation.error}`);
    }
    const stat = import_fs18.default.statSync(destPath);
    appendServerLog(
      buildId,
      `   \u2713 Validated authentic ${validation.format.toUpperCase()} binary (${(stat.size / (1024 * 1024)).toFixed(2)} MB): ${fileName}`,
      "info"
    );
    appendServerLog(buildId, `   \u2713 Artifact saved at: ${destPath}`, "info");
    const elapsedSeconds = ((Date.now() - startTime) / 1e3).toFixed(1);
    const destinationTarget = params.platform === "ios" ? "TestFlight / App Store" : "Google Play";
    appendServerLog(buildId, `\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550`, "step");
    appendServerLog(buildId, `\u2705 BUILD SUCCESSFUL in ${elapsedSeconds}s`, "step");
    appendServerLog(
      buildId,
      ext === "apk" || buildMode === "debug-ios" ? `   Test build ready. It cannot be uploaded to a store.` : `   Signed and ready for ${destinationTarget}.`,
      "info"
    );
    appendServerLog(buildId, `\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550`, "step");
    updateServerBuild(buildId, {
      status: "success",
      artifactPath: destPath,
      artifactName: fileName,
      artifactSize: stat.size,
      isDemoArtifact: false,
      commitSha,
      commitMessage,
      commitAuthor
    });
  } catch (err) {
    if (err instanceof BuildCancelledError) return;
    const errMsg = err instanceof Error ? err.message : String(err);
    appendServerLog(buildId, `\u274C BUILD FAILED: ${errMsg}`, "error");
    updateServerBuild(buildId, {
      status: "failed",
      errorSummary: errMsg
    });
  } finally {
    activeProcesses.delete(buildId);
    try {
      signingCleanup();
    } catch {
    }
    cleanBuildWorkspace(buildId);
    pruneOldBuildArtifacts(14);
  }
}
async function runBuildPipeline(params) {
  if (!isValidRepositoryId(params.repositoryId)) {
    throw new Error(
      `Invalid repositoryId: '${params.repositoryId}'. Expected format 'owner/repo' without special characters.`
    );
  }
  if (!isValidVersion(params.version)) {
    throw new Error(
      `Invalid version: '${params.version}'. Expected valid semver (e.g. 1.0.0) without path separators.`
    );
  }
  if (!isValidBuildNumber(params.buildNumber)) {
    throw new Error(
      `Invalid buildNumber: '${params.buildNumber}'. Expected a positive integer.`
    );
  }
  const buildId = `build_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const branch = params.branch || "main";
  const buildMode = params.buildMode || "release-aab";
  const initialRecord = {
    id: buildId,
    appId: params.appId,
    appName: params.appName,
    repositoryId: params.repositoryId,
    branch,
    platform: params.platform || "android",
    buildMode,
    status: "queued",
    version: params.version,
    buildNumber: params.buildNumber,
    startedAt: (/* @__PURE__ */ new Date()).toISOString(),
    pid: process.pid
  };
  saveServerBuild(initialRecord);
  buildQueue.push({ buildId, params });
  setTimeout(processQueue, 0);
  return initialRecord;
}

// src/lib/release/orchestrator.ts
var import_crypto6 = __toESM(require("crypto"));

// src/lib/github/client.ts
var GITHUB_API = "https://api.github.com";
var GitHubNotConfiguredError = class extends Error {
  constructor() {
    super("GITHUB_TOKEN is not set on the server. Add it to .env.local.");
    this.name = "GitHubNotConfiguredError";
  }
};
var GitHubApiError = class extends Error {
  constructor(message, status) {
    super(message);
    this.name = "GitHubApiError";
    this.status = status;
  }
};
function getToken() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new GitHubNotConfiguredError();
  return token;
}
async function ghFetch(path18) {
  const token = getToken();
  const res = await fetch(`${GITHUB_API}${path18}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28"
    },
    // Repo lists/branches/commits change; avoid stale Next.js data cache.
    cache: "no-store"
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new GitHubApiError(
      `GitHub API ${path18} failed: ${res.status} ${res.statusText} ${body}`,
      res.status
    );
  }
  return res.json();
}
async function getContents(owner, repo, path18, ref) {
  try {
    const qs = ref ? `?ref=${encodeURIComponent(ref)}` : "";
    return await ghFetch(
      `/repos/${owner}/${repo}/contents/${path18.split("/").map(encodeURIComponent).join("/")}${qs}`
    );
  } catch (err) {
    if (err instanceof GitHubApiError && err.status === 404) return null;
    throw err;
  }
}
async function getFileText(owner, repo, path18, ref) {
  const result = await getContents(owner, repo, path18, ref);
  if (!result || Array.isArray(result) || !result.content) return null;
  return Buffer.from(result.content, "base64").toString("utf-8");
}
async function getDefaultBranch(owner, repo) {
  const { default_branch } = await ghFetch(`/repos/${owner}/${repo}`);
  return default_branch;
}
async function listRepositoryFiles(owner, repo, ref) {
  const { tree } = await ghFetch(
    `/repos/${owner}/${repo}/git/trees/${encodeURIComponent(ref)}?recursive=1`
  );
  return tree.filter((e) => e.type === "blob").map((e) => e.path);
}

// src/lib/github/detect.ts
function scorePct(checks) {
  if (checks.length === 0) return 0;
  let earned = 0;
  let possible = 0;
  for (const c of checks) {
    const weight = c.severity === "required" ? 1 : 0.5;
    possible += weight;
    if (c.found) earned += weight;
  }
  return possible === 0 ? 100 : Math.round(earned / possible * 100);
}
function extractPubspecVersion(text) {
  if (!text) return {};
  const match = text.match(/^version:\s*([^\s+]+)(?:\+(\d+))?/m);
  if (!match) return {};
  return {
    version: match[1],
    code: match[2] ? parseInt(match[2], 10) : void 0
  };
}
function extractPackageJsonVersion(text) {
  if (!text) return void 0;
  try {
    const parsed = JSON.parse(text);
    return typeof parsed.version === "string" ? parsed.version : void 0;
  } catch {
    return void 0;
  }
}
function extractAndroidApplicationId(gradleText, manifestText) {
  if (gradleText) {
    const appMatch = gradleText.match(/applicationId\s*[=\s]\s*["']([^"']+)["']/);
    if (appMatch?.[1]) return appMatch[1];
    const nsMatch = gradleText.match(/namespace\s*[=\s]\s*["']([^"']+)["']/);
    if (nsMatch?.[1]) return nsMatch[1];
  }
  if (manifestText) {
    const pkgMatch = manifestText.match(/package\s*=\s*["']([^"']+)["']/);
    if (pkgMatch?.[1]) return pkgMatch[1];
  }
  return void 0;
}
function extractGradleVersion(text) {
  const version = text?.match(/versionName\s*[=\s]\s*["']([^"'$]+)["']/)?.[1];
  const code = text?.match(/versionCode\s*[=\s]\s*(\d+)/)?.[1];
  return { version, code: code ? parseInt(code, 10) : void 0 };
}
function extractIOSBundleId(text) {
  if (!text) return void 0;
  return [...text.matchAll(/PRODUCT_BUNDLE_IDENTIFIER\s*=\s*"?([^";\s]+)/g)].map((m) => m[1]).filter((id) => !id.includes("$") && !/tests?$/i.test(id)).sort((a, b) => a.length - b.length)[0];
}
async function inspectRepository(owner, repo, ref, projectPath) {
  const branch = ref || await getDefaultBranch(owner, repo);
  const files = await listRepositoryFiles(owner, repo, branch);
  const cache2 = /* @__PURE__ */ new Map();
  const read = (path18) => {
    if (!path18) return Promise.resolve(null);
    if (!cache2.has(path18)) cache2.set(path18, getFileText(owner, repo, path18, branch));
    return cache2.get(path18);
  };
  const layout = await detectProjectLayout(files, read, projectPath);
  const { android, ios, root, framework } = layout;
  const xcconfigs = ios ? files.filter((f) => isInside(f, ios.dir) && f.endsWith(".xcconfig") && !/(^|\/)Pods\//.test(f)).slice(0, 10) : [];
  const [pubspecText, gradleText, manifestText, pbxprojText, packageJsonText, ...xcconfigTexts] = await Promise.all([
    framework === "flutter" ? read(joinPath(root, "pubspec.yaml")) : null,
    read(android?.buildFile),
    read(android?.manifest),
    ios ? read(`${ios.xcodeproj}/project.pbxproj`) : null,
    framework === "react-native" ? read(joinPath(root, "package.json")) : null,
    ...xcconfigs.map(read)
  ]);
  const pubspec = extractPubspecVersion(pubspecText);
  const gradle = extractGradleVersion(gradleText);
  const hostSigningReady = getKeystoreConfig().configured;
  const keyProperties = joinPath(android?.gradleRoot ?? "android", "key.properties");
  const androidChecks = [
    {
      id: "android-manifest",
      label: "Android manifest",
      path: android?.manifest ?? "src/main/AndroidManifest.xml",
      found: Boolean(android?.manifest),
      severity: "required"
    },
    {
      id: "android-gradle",
      label: "Gradle build file",
      path: android?.buildFile ?? "build.gradle",
      found: Boolean(android),
      severity: "required"
    },
    {
      id: "android-signing",
      label: "Release signing config",
      path: keyProperties,
      found: files.includes(keyProperties) || hostSigningReady,
      severity: "recommended"
    }
  ];
  const iosChecks = [
    {
      id: "ios-xcodeproj",
      label: "Xcode project",
      path: ios?.xcodeproj ?? "*.xcodeproj",
      found: Boolean(ios),
      severity: "required"
    },
    {
      id: "ios-podfile",
      label: "Podfile",
      path: ios?.podfile ?? "Podfile",
      found: Boolean(ios?.podfile),
      severity: "recommended"
    },
    {
      id: "ios-info-plist",
      label: "Info.plist",
      path: ios?.infoPlist ?? "Info.plist",
      found: Boolean(ios?.infoPlist || ios?.generatesInfoPlist),
      severity: "required"
    }
  ];
  return {
    files,
    layout,
    read,
    analysis: {
      framework,
      hasAndroid: Boolean(android),
      hasIOS: Boolean(ios),
      androidPackage: extractAndroidApplicationId(gradleText, manifestText),
      iosBundleId: extractIOSBundleId([pbxprojText, ...xcconfigTexts].filter(Boolean).join("\n")),
      currentVersion: pubspec.version ?? gradle.version ?? extractPackageJsonVersion(packageJsonText),
      versionCode: pubspec.code ?? gradle.code ?? 1,
      androidChecks,
      iosChecks,
      androidReadinessPct: android ? scorePct(androidChecks) : 0,
      iosReadinessPct: ios ? scorePct(iosChecks) : 0,
      projectPath: root,
      projectPaths: layout.roots,
      branch,
      analyzedAt: (/* @__PURE__ */ new Date()).toISOString()
    }
  };
}

// src/lib/release/orchestrator.ts
function getDefaultReleaseStages() {
  return [
    {
      id: "analyze",
      name: "Repository Analysis",
      description: "Inspect Git repository structure, platform configuration, and dependencies.",
      status: "pending"
    },
    {
      id: "validate",
      name: "Preflight Validation",
      description: "Verify host toolchains, signing assets, and bundle identifiers.",
      status: "pending"
    },
    {
      id: "build",
      name: "Compile Binary",
      description: "Compile source code into native release binary (AAB / IPA / APK).",
      status: "pending"
    },
    {
      id: "sign",
      name: "Code Signing & Entitlements",
      description: "Sign with Apple Distribution or Android Keystore certificates.",
      status: "pending"
    },
    {
      id: "test",
      name: "Artifact Validation",
      description: "Verify binary checksum, container integrity, and minimum requirements.",
      status: "pending"
    },
    {
      id: "upload",
      name: "Store Upload",
      description: "Upload package to Google Play Console or Apple App Store Connect.",
      status: "pending"
    },
    {
      id: "process",
      name: "Store Processing",
      description: "Monitor official store ingest and automated binary verification.",
      status: "pending"
    },
    {
      id: "testing-track",
      name: "Testing Track Rollout",
      description: "Deploy to Internal App Sharing, Play Internal Testing, or TestFlight.",
      status: "pending"
    },
    {
      id: "review",
      name: "Release Readiness",
      description: "Check store listing, privacy policy, and policy gate compliance.",
      status: "pending"
    },
    {
      id: "approve",
      name: "Team Approval",
      description: "QA and Release Manager sign-off before public distribution.",
      status: "pending"
    },
    {
      id: "production",
      name: "Production Release",
      description: "Public rollout to end users on App Store or Google Play.",
      status: "pending"
    }
  ];
}
async function createReleasePipeline(params) {
  const releaseId = `rel_${Date.now()}_${import_crypto6.default.randomBytes(3).toString("hex")}`;
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const branch = params.branch || "main";
  const actor = params.actor || "System";
  const stages = getDefaultReleaseStages();
  stages[0].status = "running";
  stages[0].startedAt = now;
  const initialAudit = {
    id: `audit_${Date.now()}_init`,
    timestamp: now,
    actor,
    action: "Created Release Pipeline",
    details: `Initiated release v${params.version} (#${params.buildNumber}) on ${params.platform} [${params.track}]`,
    toState: "CREATED"
  };
  const release = {
    id: releaseId,
    appId: params.appId,
    appName: params.appName,
    repositoryId: params.repositoryId,
    branch,
    commitSha: params.commitSha,
    commitMessage: params.commitMessage,
    commitAuthor: params.commitAuthor,
    commitDate: now,
    platform: params.platform,
    track: params.track,
    version: params.version,
    buildNumber: params.buildNumber,
    state: "CREATED",
    currentStageId: "analyze",
    stages,
    androidPackage: params.androidPackage,
    iosBundleId: params.iosBundleId,
    projectPath: params.projectPath,
    isSimulated: false,
    auditLogs: [initialAudit],
    createdAt: now,
    updatedAt: now
  };
  saveRelease(release);
  appendReleaseStageLog(releaseId, "analyze", `Release pipeline initialized for ${params.appName}`);
  appendReleaseStageLog(releaseId, "analyze", `Target: ${params.platform.toUpperCase()} (${params.track})`);
  return release;
}
function transitionReleaseStage(releaseId, stageId, status, options) {
  const release = getRelease(releaseId);
  if (!release) return null;
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const stage = release.stages.find((s) => s.id === stageId);
  if (stage) {
    stage.status = status;
    if (status === "running" && !stage.startedAt) {
      stage.startedAt = now;
    }
    if (status === "success" || status === "failed" || status === "blocked") {
      stage.completedAt = now;
      if (stage.startedAt) {
        stage.durationMs = new Date(now).getTime() - new Date(stage.startedAt).getTime();
      }
    }
    if (options?.error) stage.error = options.error;
    if (options?.warnings) stage.warnings = options.warnings;
    if (options?.log) {
      if (!stage.logs) stage.logs = [];
      stage.logs.push(`[${now.slice(11, 19)}] ${options.log}`);
    }
  }
  const fromState = release.state;
  if (options?.nextState) {
    release.state = options.nextState;
  }
  const auditEntry = {
    id: `audit_${Date.now()}_${import_crypto6.default.randomBytes(3).toString("hex")}`,
    timestamp: now,
    actor: options?.actor || "System",
    action: `Stage [${stage?.name || stageId}] transitioned to ${status.toUpperCase()}`,
    details: options?.error || options?.warnings && options.warnings.join(", ") || void 0,
    fromState,
    toState: release.state
  };
  release.auditLogs.push(auditEntry);
  saveRelease(release);
  return release;
}
async function advanceReleaseToBuild(releaseId, actor = "System") {
  const release = getRelease(releaseId);
  if (!release) return { success: false, error: "Release not found" };
  let stage = "analyze";
  try {
    stage = "analyze";
    transitionReleaseStage(releaseId, "analyze", "running", { nextState: "ANALYZING", actor });
    const [owner, repo] = release.repositoryId.split("/");
    const { layout, analysis } = await inspectRepository(owner, repo, release.branch, release.projectPath);
    const project = release.platform === "ios" ? layout.ios?.xcodeproj : layout.android?.buildFile;
    if (!project) {
      throw new Error(`No ${release.platform === "ios" ? "iOS" : "Android"} app was found in ${release.repositoryId} (${release.branch}).`);
    }
    transitionReleaseStage(releaseId, "analyze", "success", { actor, log: `Found ${layout.framework} app: ${project}` });
    stage = "validate";
    const appIdentifier = release.platform === "ios" ? release.iosBundleId || analysis.iosBundleId : release.androidPackage || analysis.androidPackage;
    if (!appIdentifier) {
      throw new Error(`Could not find the ${release.platform === "ios" ? "bundle ID" : "package name"} in ${project}.`);
    }
    updateRelease(releaseId, release.platform === "ios" ? { iosBundleId: appIdentifier } : { androidPackage: appIdentifier });
    transitionReleaseStage(releaseId, "validate", "success", {
      nextState: "VALIDATED",
      actor,
      log: `App identifier: ${appIdentifier}`
    });
    stage = "build";
    transitionReleaseStage(releaseId, "build", "running", {
      nextState: "BUILDING",
      actor,
      log: `Starting ${release.platform} compilation job...`
    });
    const buildRecord = await runBuildPipeline({
      appId: release.appId,
      appName: release.appName,
      repositoryId: release.repositoryId,
      branch: release.branch,
      platform: release.platform,
      buildMode: release.platform === "ios" ? "release-ipa" : "release-aab",
      version: release.version,
      buildNumber: release.buildNumber,
      projectPath: release.projectPath
    });
    updateRelease(releaseId, {
      buildId: buildRecord.id,
      currentStageId: "build"
    });
    return { success: true, buildId: buildRecord.id };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    transitionReleaseStage(releaseId, stage, "failed", {
      nextState: "FAILED",
      actor,
      error: msg
    });
    updateRelease(releaseId, { errorSummary: msg });
    return { success: false, error: msg };
  }
}
var needsApproval = (release) => release.platform === "android" && release.track === "production" && release.approvalStatus !== "approved";
var lastAppleCheck = /* @__PURE__ */ new Map();
async function syncRelease(releaseId) {
  const release = getRelease(releaseId);
  if (!release) return null;
  const build = release.buildId ? getServerBuild(release.buildId) : null;
  if (release.state === "BUILDING" && build) {
    if (build.status === "success") {
      for (const id of ["build", "sign", "test"]) transitionReleaseStage(releaseId, id, "success", { actor: "Build Engine" });
      const approval = needsApproval(release);
      updateRelease(releaseId, {
        state: approval ? "READY_FOR_REVIEW" : "BUILT",
        currentStageId: approval ? "approve" : "upload",
        artifactPath: build.artifactPath,
        artifactName: build.artifactName,
        artifactSize: build.artifactSize,
        commitSha: build.commitSha,
        iosBundleId: build.bundleId ?? release.iosBundleId,
        errorSummary: void 0
      });
    } else if (build.status === "failed" || build.status === "blocked" || build.status === "cancelled") {
      const error = build.errorSummary || `Build was ${build.status}`;
      transitionReleaseStage(releaseId, "build", "failed", {
        nextState: build.status === "cancelled" ? "CANCELLED" : "FAILED",
        actor: "Build Engine",
        error
      });
      updateRelease(releaseId, { errorSummary: error });
    }
  } else if (release.state === "UPLOADING" && !isProcessAlive(release.uploadPid)) {
    const error = "AppFlow was restarted during the upload. Check the store before retrying, because the file may have arrived.";
    transitionReleaseStage(releaseId, "upload", "failed", { nextState: "FAILED", error });
    updateRelease(releaseId, { errorSummary: error });
  } else if (release.platform === "ios" && release.storeProcessingStatus === "processing" && release.iosBundleId) {
    if (Date.now() - (lastAppleCheck.get(releaseId) ?? 0) > 3e4) {
      lastAppleCheck.set(releaseId, Date.now());
      const state = await getAppleBuildState(release.iosBundleId, release.version, release.buildNumber).catch(() => null);
      if (state === "VALID") updateStoreProcessingState(releaseId, "valid");
      else if (state === "FAILED" || state === "INVALID") {
        updateStoreProcessingState(releaseId, "failed", { error: "Apple rejected the build while processing it. Check the email Apple sent you." });
      }
    }
  }
  return getRelease(releaseId);
}
function updateStoreProcessingState(releaseId, status, details) {
  const release = getRelease(releaseId);
  if (!release) return null;
  if (status === "processing") {
    transitionReleaseStage(releaseId, "process", "running", {
      nextState: "PROCESSING",
      log: "Binary package uploaded. Waiting for store automated validation and processing..."
    });
    updateRelease(releaseId, { storeProcessingStatus: "processing" });
  } else if (status === "valid") {
    transitionReleaseStage(releaseId, "process", "success", {
      log: "The store accepted the build."
    });
    if (release.track === "production") {
      transitionReleaseStage(releaseId, "testing-track", "skipped");
      transitionReleaseStage(releaseId, "production", "success", {
        nextState: "RELEASED",
        log: "Published to the production track. Google may review it before users see it."
      });
    } else if (release.track === "app-store") {
      transitionReleaseStage(releaseId, "testing-track", "skipped");
      transitionReleaseStage(releaseId, "review", "running", {
        nextState: "READY_FOR_REVIEW",
        log: "Build is in App Store Connect. Select it for this version and submit it for review there."
      });
    } else {
      transitionReleaseStage(releaseId, "testing-track", "success", {
        nextState: "READY_FOR_TESTING",
        log: "Release is live on testing track."
      });
    }
    updateRelease(releaseId, {
      storeProcessingStatus: "valid",
      ...details ? { storeLinks: { internalTestingUrl: details.internalTestingUrl, publicUrl: details.publicUrl } } : {}
    });
  } else if (status === "failed") {
    transitionReleaseStage(releaseId, "process", "failed", {
      nextState: "FAILED",
      error: details?.error || "Store processing rejected the binary package."
    });
    updateRelease(releaseId, {
      storeProcessingStatus: "failed",
      errorSummary: details?.error
    });
  }
  return getRelease(releaseId);
}

// src/lib/github/analyzer.ts
function extractAndroidPermissions(manifestText) {
  if (!manifestText) return [];
  const permissions = [];
  const matches = manifestText.matchAll(/<uses-permission[^>]*android:name=["']([^"']+)["']/g);
  for (const m of matches) {
    if (m[1]) {
      const clean = m[1].replace("android.permission.", "");
      if (!permissions.includes(clean)) permissions.push(clean);
    }
  }
  return permissions;
}
function extractIOSPermissions(infoPlistText) {
  if (!infoPlistText) return [];
  const permissions = [];
  const matches = infoPlistText.matchAll(/<key>(NS[A-Za-z]+UsageDescription)<\/key>/g);
  for (const m of matches) {
    if (m[1]) {
      const clean = m[1].replace("UsageDescription", "").replace(/^NS/, "");
      if (!permissions.includes(clean)) permissions.push(clean);
    }
  }
  return permissions;
}
async function deepAnalyzeRepository(owner, repo, ref, projectPath) {
  const { files, layout, read, analysis: baseAnalysis } = await inspectRepository(owner, repo, ref, projectPath);
  const { android, ios, framework } = layout;
  const [manifestText, infoPlistText, gradleText] = await Promise.all([
    read(android?.manifest),
    read(ios?.infoPlist),
    read(android?.buildFile)
  ]);
  const hasPrivacyPolicy = files.some((f) => /(^|\/)privacy([-_ ]?policy)?\.(md|txt|html)$/i.test(f));
  const hasFastlane = files.some((f) => /(^|\/)fastlane\/Fastfile$/i.test(f));
  const hasAppIconAndroid = files.some(
    (f) => android && isInside(f, android.moduleDir) && /\/mipmap-[^/]+\/ic_launcher[^/]*$/.test(f)
  );
  const hasAppIconIos = files.some((f) => ios && isInside(f, ios.dir) && f.includes("AppIcon.appiconset/"));
  let androidPackageSource;
  if (gradleText && /applicationId\s*[=\s]\s*["']/.test(gradleText)) {
    androidPackageSource = `${android.buildFile} (applicationId)`;
  } else if (gradleText && /namespace\s*[=\s]\s*["']/.test(gradleText)) {
    androidPackageSource = `${android.buildFile} (namespace)`;
  } else if (baseAnalysis.androidPackage) {
    androidPackageSource = `${android.manifest} (package)`;
  }
  const iosBundleIdSource = baseAnalysis.iosBundleId ? `${ios.xcodeproj} (PRODUCT_BUNDLE_IDENTIFIER)` : void 0;
  const missingFiles = [
    ...framework === "flutter" ? [
      {
        id: "pubspec",
        path: "pubspec.yaml",
        category: "flutter",
        label: "Flutter Configuration",
        found: true,
        severity: "required",
        impact: "Defines Flutter dependencies, app version, and build number.",
        canBuildAnyway: false
      }
    ] : [],
    {
      id: "android-dir",
      path: android?.gradleRoot || "android/",
      category: "android",
      label: "Android Project Directory",
      found: baseAnalysis.hasAndroid,
      severity: "required",
      impact: "Required for Android Gradle compilation.",
      canBuildAnyway: false
    },
    {
      id: "android-gradle",
      path: android?.buildFile ?? "build.gradle",
      category: "android",
      label: "Android Build Script",
      found: baseAnalysis.androidChecks.some((c) => c.id === "android-gradle" && c.found),
      severity: "required",
      impact: "Specifies target SDK, compile options, and package applicationId.",
      canBuildAnyway: false
    },
    {
      id: "android-manifest",
      path: android?.manifest ?? "src/main/AndroidManifest.xml",
      category: "android",
      label: "Android Manifest",
      found: Boolean(android?.manifest),
      severity: "required",
      impact: "Defines application activities, permissions, and app name.",
      canBuildAnyway: false
    },
    {
      id: "android-icon",
      path: "src/main/res/mipmap-*/ic_launcher",
      category: "android",
      label: "Android Launcher Icon",
      found: hasAppIconAndroid,
      severity: "recommended",
      impact: "Default system icon will be used if custom icon is missing.",
      canBuildAnyway: true
    },
    {
      id: "ios-dir",
      path: ios?.dir || "ios/",
      category: "ios",
      label: "iOS Project Directory",
      found: baseAnalysis.hasIOS,
      severity: "required",
      impact: "Required for iOS Xcode / SwiftPM compilation.",
      canBuildAnyway: false
    },
    {
      id: "ios-xcodeproj",
      path: ios?.xcodeproj ?? "*.xcodeproj",
      category: "ios",
      label: "Xcode Project File",
      found: baseAnalysis.iosChecks.some((c) => c.id === "ios-xcodeproj" && c.found),
      severity: "required",
      impact: "Xcode project containing build targets and bundle configuration.",
      canBuildAnyway: false
    },
    {
      id: "ios-info-plist",
      path: ios?.infoPlist ?? "Info.plist",
      category: "ios",
      label: "iOS Info.plist",
      found: Boolean(ios?.infoPlist || ios?.generatesInfoPlist),
      severity: "required",
      impact: "Configures bundle display name, permissions descriptions, and capabilities.",
      canBuildAnyway: false
    },
    {
      id: "ios-icon",
      path: "Assets.xcassets/AppIcon.appiconset",
      category: "ios",
      label: "iOS App Icon Asset Catalog",
      found: hasAppIconIos,
      severity: "recommended",
      impact: "Apple App Store Connect requires 1024x1024 app store icon before public release.",
      canBuildAnyway: true
    },
    {
      id: "privacy-policy",
      path: "PRIVACY.md",
      category: "compliance",
      label: "Privacy Policy Document",
      found: hasPrivacyPolicy,
      severity: "production-only",
      impact: "Missing. Production release on Google Play and Apple App Store requires a public privacy policy URL. You may continue with build and testing.",
      canBuildAnyway: true
    },
    {
      id: "fastlane",
      path: "fastlane/Fastfile",
      category: "store-metadata",
      label: "Fastlane Automation Config",
      found: hasFastlane,
      severity: "recommended",
      impact: "AppFlow provides built-in native publishing; fastlane is optional.",
      canBuildAnyway: true
    }
  ];
  const targeted = missingFiles.filter(
    (m) => (m.category !== "android" || android || !ios) && (m.category !== "ios" || ios || !android)
  );
  const buildChecks = targeted.filter((m) => m.severity === "required");
  const buildReadinessPct = buildChecks.length === 0 ? 100 : Math.round(
    buildChecks.filter((c) => c.found).length / buildChecks.length * 100
  );
  const storeChecks = targeted;
  const storeReadinessPct = storeChecks.length === 0 ? 100 : Math.round(
    storeChecks.filter((c) => c.found).length / storeChecks.length * 100
  );
  return {
    ...baseAnalysis,
    missingFiles,
    detectedPermissions: {
      android: extractAndroidPermissions(manifestText),
      ios: extractIOSPermissions(infoPlistText)
    },
    packageProvenance: {
      androidPackageSource,
      iosBundleIdSource
    },
    buildReadinessPct,
    storeReadinessPct
  };
}

// src/cli/client.ts
var GLOBAL_CONFIG_DIR = import_path17.default.join(import_os5.default.homedir(), ".appflow");
var GLOBAL_CONFIG_FILE = import_path17.default.join(GLOBAL_CONFIG_DIR, "config.json");
function loadCLIConfig() {
  const config = {
    apiUrl: process.env.APPFLOW_API_URL,
    vaultToken: process.env.APPFLOW_VAULT_TOKEN,
    githubToken: process.env.GITHUB_TOKEN,
    mode: process.env.APPFLOW_MODE || "local"
  };
  if (import_fs19.default.existsSync(GLOBAL_CONFIG_FILE)) {
    try {
      const raw = import_fs19.default.readFileSync(GLOBAL_CONFIG_FILE, "utf-8");
      const parsed = JSON.parse(raw);
      return { ...parsed, ...config };
    } catch {
    }
  }
  return config;
}
function saveCLIConfig(newConfig) {
  try {
    if (!import_fs19.default.existsSync(GLOBAL_CONFIG_DIR)) {
      import_fs19.default.mkdirSync(GLOBAL_CONFIG_DIR, { recursive: true });
    }
    const current = loadCLIConfig();
    const merged = { ...current, ...newConfig };
    import_fs19.default.writeFileSync(GLOBAL_CONFIG_FILE, JSON.stringify(merged, null, 2), "utf-8");
  } catch (err) {
    console.error("Failed to save CLI config:", err);
  }
}
var AppFlowClient = class {
  constructor(options) {
    this.config = loadCLIConfig();
    if (options?.apiUrl) {
      this.config.apiUrl = options.apiUrl;
      this.isRemote = true;
    } else if (options?.mode) {
      this.isRemote = options.mode === "remote";
    } else {
      this.isRemote = this.config.mode === "remote" || Boolean(this.config.apiUrl);
    }
  }
  // --- DOCTOR & CREDENTIALS ---
  async getDoctorStatus() {
    if (this.isRemote && this.config.apiUrl) {
      const getJson = async (route) => {
        const res = await fetch(`${this.config.apiUrl}${route}`);
        if (!res.ok) throw new Error(`${route} returned HTTP ${res.status}`);
        return res.json();
      };
      const [toolchain2, { providers }] = await Promise.all([
        getJson("/api/builds/environment"),
        getJson("/api/credentials")
      ]);
      return { toolchain: toolchain2, credentials: providers };
    }
    const toolchain = inspectSystemToolchain();
    const credentials = getMaskedCredentialsStatus();
    return { toolchain, credentials };
  }
  // --- APPS ---
  async listApps() {
    if (this.isRemote && this.config.apiUrl) {
      const res = await fetch(`${this.config.apiUrl}/api/apps`);
      const data = await res.json();
      return data.apps || [];
    }
    const provider = getStorageProvider();
    return provider.getApps();
  }
  async getApp(id) {
    const apps = await this.listApps();
    return apps.find((a) => a.id === id || a.name.toLowerCase() === id.toLowerCase()) || null;
  }
  async createApp(params) {
    if (this.isRemote && this.config.apiUrl) {
      const res = await fetch(`${this.config.apiUrl}/api/apps`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create app");
      return data.app;
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const newApp = {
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
      updatedAt: now
    };
    const provider = getStorageProvider();
    await provider.saveApp(newApp);
    return newApp;
  }
  async deleteApp(id) {
    if (this.isRemote && this.config.apiUrl) {
      const res = await fetch(`${this.config.apiUrl}/api/apps/${encodeURIComponent(id)}`, {
        method: "DELETE"
      });
      return res.ok;
    }
    const provider = getStorageProvider();
    return provider.deleteApp(id);
  }
  // --- BUILDS ---
  async listBuilds(appId) {
    if (this.isRemote && this.config.apiUrl) {
      const url = appId ? `${this.config.apiUrl}/api/builds?appId=${encodeURIComponent(appId)}` : `${this.config.apiUrl}/api/builds`;
      const res = await fetch(url);
      const data = await res.json();
      return data.builds || [];
    }
    return listServerBuilds(appId);
  }
  async getBuild(id) {
    if (this.isRemote && this.config.apiUrl) {
      const res = await fetch(`${this.config.apiUrl}/api/builds/${encodeURIComponent(id)}`);
      const data = await res.json();
      return data.build || null;
    }
    return getServerBuild(id);
  }
  async triggerBuild(params) {
    if (this.isRemote && this.config.apiUrl) {
      const res = await fetch(`${this.config.apiUrl}/api/builds`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to trigger build");
      return data.build;
    }
    return runBuildPipeline(params);
  }
  async getBuildLogs(id) {
    if (this.isRemote && this.config.apiUrl) {
      const res = await fetch(`${this.config.apiUrl}/api/builds/${encodeURIComponent(id)}/logs`);
      const data = await res.json();
      if (Array.isArray(data.lines)) {
        return data.lines.map((l) => `[${l.timestamp?.slice(11, 19) || ""}] [${l.level?.toUpperCase() || "INFO"}] ${l.message}`).join("\n");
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
  async listReleases(appId) {
    if (this.isRemote && this.config.apiUrl) {
      const url = appId ? `${this.config.apiUrl}/api/releases?appId=${encodeURIComponent(appId)}` : `${this.config.apiUrl}/api/releases`;
      const res = await fetch(url);
      const data = await res.json();
      return data.releases || [];
    }
    return listReleases(appId);
  }
  async getRelease(id) {
    if (this.isRemote && this.config.apiUrl) {
      const res = await fetch(`${this.config.apiUrl}/api/releases/${encodeURIComponent(id)}`);
      const data = await res.json();
      return data.release || null;
    }
    return syncRelease(id);
  }
  async triggerRelease(params) {
    if (this.isRemote && this.config.apiUrl) {
      const res = await fetch(`${this.config.apiUrl}/api/releases`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params)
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
      track: params.track || (params.platform === "ios" ? "testflight" : "internal-testing"),
      version: params.version,
      buildNumber: params.buildNumber,
      actor: params.actor || "appflow-cli",
      projectPath: params.projectPath
    });
  }
  async advanceRelease(releaseId) {
    if (this.isRemote && this.config.apiUrl) {
      const res = await fetch(`${this.config.apiUrl}/api/releases/${encodeURIComponent(releaseId)}/transition`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "advance-to-build", actor: "appflow-cli" })
      });
      const data = await res.json();
      return { success: res.ok, ...data };
    }
    return advanceReleaseToBuild(releaseId, "appflow-cli");
  }
  // --- REPOSITORIES ---
  async analyzeRepo(owner, repo, token) {
    if (token) {
      process.env.GITHUB_TOKEN = token;
    }
    return deepAnalyzeRepository(owner, repo);
  }
};

// src/cli/commands/doctor.ts
async function runDoctorCommand(client, isJson) {
  const data = await client.getDoctorStatus();
  if (isJson) {
    console.log(JSON.stringify(data, null, 2));
    return;
  }
  console.log(`
${colors.bold}${colors.brightCyan}=== System Diagnostics & Toolchain Doctor ===${colors.reset}
`);
  const { toolchain, credentials } = data;
  const tools = toolchain?.tools ?? {};
  const toolchainRows = [
    [
      "Node.js Runtime",
      process.version,
      badge("Ready", "success")
    ],
    [
      "Git CLI",
      tools.git?.version || (tools.git?.installed ? "Installed" : "Not found"),
      tools.git?.installed ? badge("Ready", "success") : badge("Required", "error")
    ],
    [
      "Java JDK",
      tools.java?.version || tools.java?.path || "Not found",
      tools.java?.installed ? badge("Ready", "success") : badge("Required for Android", "warn")
    ],
    [
      "Android SDK",
      tools.androidSdk?.path || "Not found",
      tools.androidSdk?.installed ? badge("Ready", "success") : badge("Required for Android", "warn")
    ],
    [
      "Flutter SDK",
      tools.flutter?.version || tools.flutter?.path || "Not found",
      tools.flutter?.installed ? badge("Ready", "success") : badge("Optional", "neutral")
    ],
    [
      "Xcode & Simctl",
      tools.xcode?.version || tools.xcode?.path || "Not found",
      tools.xcode?.installed ? badge("Ready", "success") : badge("macOS Only", "neutral")
    ],
    [
      "CocoaPods",
      tools.cocoapods?.version || tools.cocoapods?.path || "Not found",
      tools.cocoapods?.installed ? badge("Ready", "success") : badge("Optional", "neutral")
    ]
  ];
  renderTable(["Toolchain / Engine", "Detected Version / Path", "Status"], toolchainRows);
  console.log(`${colors.bold}${colors.brightCyan}=== Integrations & Secret Vault Status ===${colors.reset}
`);
  const credRows = [
    [
      "GitHub Integration",
      credentials.github?.account?.login || credentials.github?.maskedToken || "Not configured",
      credentials.github?.configured ? badge("Configured", "success") : badge("Optional", "neutral")
    ],
    [
      "Google Play Console",
      credentials.googlePlay?.clientEmail || "Not configured",
      credentials.googlePlay?.configured ? badge("Configured", "success") : badge("Optional", "neutral")
    ],
    [
      "Apple App Store Connect",
      credentials.apple?.keyId ? `Key ${credentials.apple.keyId}` : "Not configured",
      credentials.apple?.configured ? badge("Configured", "success") : badge("Optional", "neutral")
    ],
    [
      "Android Keystore",
      credentials.keystore?.alias ? `Alias: ${credentials.keystore.alias}` : "Not configured",
      credentials.keystore?.configured ? badge("Configured", "success") : badge("Optional", "neutral")
    ],
    [
      "Supabase PostgreSQL",
      credentials.supabase?.url ? "Connected" : "Local Disk Storage Active",
      credentials.supabase?.configured ? badge("Cloud Connected", "success") : badge("Local Storage", "info")
    ]
  ];
  renderTable(["Service / Credential", "Details", "Status"], credRows);
}

// src/cli/commands/apps.ts
async function runAppsCommand(client, subcommand, args, flags) {
  const isJson = Boolean(flags.json);
  if (!subcommand || subcommand === "list") {
    const apps = await client.listApps();
    if (isJson) {
      console.log(JSON.stringify(apps, null, 2));
      return;
    }
    console.log(`
${colors.bold}${colors.brightCyan}=== Registered Applications (${apps.length}) ===${colors.reset}
`);
    const rows = apps.map((app) => [
      app.id,
      app.name,
      app.repositoryId,
      app.version || "1.0.0",
      `Android: #${app.androidBuildNumber ?? 1} | iOS: #${app.iosBuildNumber ?? 1}`,
      app.androidPackage || app.iosBundleId || "-"
    ]);
    renderTable(["App ID", "Name", "Repository", "Version", "Build Numbers", "Package / Bundle ID"], rows);
    return;
  }
  if (subcommand === "get") {
    const id = args[0];
    if (!id) {
      console.error(`${colors.brightRed}Error: Please specify an App ID or Name. Example: appflow apps get my-app${colors.reset}`);
      process.exit(1);
    }
    const app = await client.getApp(id);
    if (!app) {
      console.error(`${colors.brightRed}App not found: "${id}"${colors.reset}`);
      process.exit(1);
    }
    if (isJson) {
      console.log(JSON.stringify(app, null, 2));
      return;
    }
    console.log(`
${colors.bold}${colors.brightCyan}Application: ${app.name}${colors.reset}
`);
    const rows = [
      ["ID", app.id],
      ["Repository", app.repositoryId],
      ["Version", app.version],
      ["Android Build #", app.androidBuildNumber ?? 1],
      ["iOS Build #", app.iosBuildNumber ?? 1],
      ["Android Package", app.androidPackage || "-"],
      ["iOS Bundle ID", app.iosBundleId || "-"],
      ["Google Play", app.googlePlayConnection || "not-connected"],
      ["App Store Connect", app.appStoreConnection || "not-connected"],
      ["Created", app.createdAt ? new Date(app.createdAt).toLocaleString() : "-"],
      ["Updated", app.updatedAt ? new Date(app.updatedAt).toLocaleString() : "-"]
    ];
    renderTable(["Property", "Value"], rows);
    return;
  }
  if (subcommand === "create") {
    const name = flags.name || args[0];
    const repo = flags.repo || flags.repositoryId;
    if (!name || !repo) {
      console.error(
        `${colors.brightRed}Error: --name and --repo are required to create an app.${colors.reset}
Example: appflow apps create --name "My App" --repo "octocat/hello-world"`
      );
      process.exit(1);
    }
    const app = await client.createApp({
      name,
      repositoryId: repo,
      platform: flags.platform || "android",
      version: flags.version || "1.0.0",
      androidPackage: flags.package,
      iosBundleId: flags.bundleId
    });
    if (isJson) {
      console.log(JSON.stringify(app, null, 2));
      return;
    }
    console.log(`${badge("Successfully registered application!", "success")} (ID: ${colors.bold}${app.id}${colors.reset})
`);
    return;
  }
  if (subcommand === "delete") {
    const id = args[0];
    if (!id) {
      console.error(`${colors.brightRed}Error: Please specify an App ID to delete.${colors.reset}`);
      process.exit(1);
    }
    const ok = await client.deleteApp(id);
    if (ok) {
      if (isJson) {
        console.log(JSON.stringify({ success: true, id }));
      } else {
        console.log(`${badge(`Deleted application ${id}`, "success")}
`);
      }
    } else {
      console.error(`${colors.brightRed}Failed to delete application "${id}"${colors.reset}`);
      process.exit(1);
    }
    return;
  }
  console.error(`${colors.brightRed}Unknown apps subcommand: "${subcommand}". Use "list", "get", "create", or "delete".${colors.reset}`);
  process.exit(1);
}

// src/cli/commands/builds.ts
async function runBuildsCommand(client, subcommand, args, flags) {
  const isJson = Boolean(flags.json);
  if (!subcommand || subcommand === "list") {
    const appId = args[0] || flags.appId;
    const builds = await client.listBuilds(appId);
    if (isJson) {
      console.log(JSON.stringify(builds, null, 2));
      return;
    }
    console.log(`
${colors.bold}${colors.brightCyan}=== Builds History (${builds.length}) ===${colors.reset}
`);
    const rows = builds.slice(0, 25).map((b) => [
      b.id,
      b.appName,
      b.platform.toUpperCase(),
      statusPill(b.status),
      `v${b.version || "1.0.0"} (#${b.buildNumber || 1})`,
      b.branch || "main",
      formatDuration(b.durationMs),
      b.startedAt ? new Date(b.startedAt).toLocaleDateString() : "-"
    ]);
    renderTable(["Build ID", "App", "Platform", "Status", "Version", "Branch", "Duration", "Date"], rows);
    return;
  }
  if (subcommand === "get") {
    const id = args[0];
    if (!id) {
      console.error(`${colors.brightRed}Error: Please specify a Build ID. Example: appflow builds get build_123${colors.reset}`);
      process.exit(1);
    }
    const build = await client.getBuild(id);
    if (!build) {
      console.error(`${colors.brightRed}Build not found: "${id}"${colors.reset}`);
      process.exit(1);
    }
    if (isJson) {
      console.log(JSON.stringify(build, null, 2));
      return;
    }
    console.log(`
${colors.bold}${colors.brightCyan}Build Details: ${build.id}${colors.reset}
`);
    const rows = [
      ["ID", build.id],
      ["App Name", build.appName],
      ["App ID", build.appId],
      ["Platform", build.platform.toUpperCase()],
      ["Status", statusPill(build.status)],
      ["Build Mode", build.buildMode],
      ["Branch", build.branch],
      ["Commit", build.commitSha ? build.commitSha.slice(0, 7) : "-"],
      ["Version", `v${build.version} (#${build.buildNumber})`],
      ["Duration", formatDuration(build.durationMs)],
      ["Artifact", build.artifactPath || "-"],
      ["Error / Reason", build.errorSummary || "-"],
      ["Started", build.startedAt ? new Date(build.startedAt).toLocaleString() : "-"],
      ["Completed", build.completedAt ? new Date(build.completedAt).toLocaleString() : "-"]
    ];
    renderTable(["Property", "Value"], rows);
    return;
  }
  if (subcommand === "trigger") {
    const appId = args[0] || flags.appId;
    if (!appId) {
      console.error(`${colors.brightRed}Error: Please specify an App ID or Name. Example: appflow builds trigger my-app${colors.reset}`);
      process.exit(1);
    }
    const app = await client.getApp(appId);
    if (!app) {
      console.error(`${colors.brightRed}App not found: "${appId}"${colors.reset}`);
      process.exit(1);
    }
    const platform = flags.platform || "android";
    const branch = flags.branch || app.analysis?.branch || "main";
    const requestedMode = flags.mode === "local" || flags.mode === "remote" ? void 0 : flags.mode;
    const mode = requestedMode || (platform === "ios" ? "release-ipa" : "release-aab");
    const version = flags.version || app.version || "1.0.0";
    const buildNumber = flags.buildNumber ? Number(flags.buildNumber) : ((platform === "ios" ? app.iosBuildNumber : app.androidBuildNumber) || 1) + 1;
    console.log(
      `${badge(`Triggering ${platform.toUpperCase()} build for ${app.name} (${branch})...`, "info")}`
    );
    const build = await client.triggerBuild({
      appId: app.id,
      appName: app.name,
      repositoryId: app.repositoryId,
      branch,
      platform,
      buildMode: mode,
      version,
      buildNumber,
      projectPath: app.analysis?.projectPath
    });
    if (isJson) {
      console.log(JSON.stringify(build, null, 2));
      return;
    }
    console.log(`
${badge(`Build initiated: ${build.id}`, "success")}`);
    console.log(`Status: ${statusPill(build.status)}`);
    console.log(`View live logs: ${colors.bold}appflow builds logs ${build.id}${colors.reset}
`);
    return;
  }
  if (subcommand === "logs") {
    const id = args[0];
    if (!id) {
      console.error(`${colors.brightRed}Error: Please specify a Build ID. Example: appflow builds logs build_123${colors.reset}`);
      process.exit(1);
    }
    const logs = await client.getBuildLogs(id);
    if (!logs) {
      console.log(`${colors.dim}No logs recorded for build ${id}.${colors.reset}`);
      return;
    }
    if (isJson) {
      console.log(JSON.stringify({ id, logs }));
      return;
    }
    console.log(`
${colors.bold}${colors.brightCyan}=== Build Logs: ${id} ===${colors.reset}
`);
    console.log(logs);
    return;
  }
  console.error(`${colors.brightRed}Unknown builds subcommand: "${subcommand}". Use "list", "get", "trigger", or "logs".${colors.reset}`);
  process.exit(1);
}

// src/cli/commands/releases.ts
async function runReleasesCommand(client, subcommand, args, flags) {
  const isJson = Boolean(flags.json);
  if (!subcommand || subcommand === "list") {
    const appId = args[0] || flags.appId;
    const releases = await client.listReleases(appId);
    if (isJson) {
      console.log(JSON.stringify(releases, null, 2));
      return;
    }
    console.log(`
${colors.bold}${colors.brightCyan}=== Release Pipelines (${releases.length}) ===${colors.reset}
`);
    const rows = releases.slice(0, 25).map((r) => [
      r.id,
      r.appName,
      r.platform.toUpperCase(),
      statusPill(r.state),
      `v${r.version} (#${r.buildNumber})`,
      r.track,
      r.currentStageId || "-",
      r.createdAt ? new Date(r.createdAt).toLocaleDateString() : "-"
    ]);
    renderTable(["Release ID", "App", "Platform", "State", "Version", "Track", "Stage", "Created"], rows);
    return;
  }
  if (subcommand === "get") {
    const id = args[0];
    if (!id) {
      console.error(`${colors.brightRed}Error: Please specify a Release ID. Example: appflow releases get rel_123${colors.reset}`);
      process.exit(1);
    }
    const release = await client.getRelease(id);
    if (!release) {
      console.error(`${colors.brightRed}Release not found: "${id}"${colors.reset}`);
      process.exit(1);
    }
    if (isJson) {
      console.log(JSON.stringify(release, null, 2));
      return;
    }
    console.log(`
${colors.bold}${colors.brightCyan}Release Details: ${release.id}${colors.reset}
`);
    const metaRows = [
      ["ID", release.id],
      ["App Name", release.appName],
      ["Platform", release.platform.toUpperCase()],
      ["Track", release.track],
      ["Version", `v${release.version} (#${release.buildNumber})`],
      ["Pipeline State", statusPill(release.state)],
      ["Branch", release.branch],
      ["Commit", release.commitSha ? release.commitSha.slice(0, 7) : "-"]
    ];
    renderTable(["Metadata", "Value"], metaRows);
    console.log(`${colors.bold}${colors.brightCyan}Pipeline Stages (11-Stage Workflow)${colors.reset}
`);
    const stageRows = (release.stages || []).map((s, idx) => [
      `${idx + 1}. ${s.name}`,
      statusPill(s.status),
      s.durationMs ? `${Math.round(s.durationMs / 1e3)}s` : "-",
      s.completedAt ? new Date(s.completedAt).toLocaleTimeString() : "-"
    ]);
    renderTable(["Stage", "Status", "Duration", "Completed"], stageRows);
    return;
  }
  if (subcommand === "trigger") {
    const appId = args[0] || flags.appId;
    if (!appId) {
      console.error(`${colors.brightRed}Error: Please specify an App ID or Name. Example: appflow releases trigger my-app${colors.reset}`);
      process.exit(1);
    }
    const app = await client.getApp(appId);
    if (!app) {
      console.error(`${colors.brightRed}App not found: "${appId}"${colors.reset}`);
      process.exit(1);
    }
    const platform = flags.platform || "android";
    const track = flags.track || (platform === "ios" ? "testflight" : "internal-testing");
    const version = flags.version || app.version || "1.0.0";
    const buildNumber = flags.buildNumber ? Number(flags.buildNumber) : ((platform === "ios" ? app.iosBuildNumber : app.androidBuildNumber) || 1) + 1;
    const branch = flags.branch || app.analysis?.branch || "main";
    console.log(`${badge(`Initializing release pipeline for ${app.name} (${platform.toUpperCase()})...`, "info")}`);
    const release = await client.triggerRelease({
      appId: app.id,
      appName: app.name,
      repositoryId: app.repositoryId,
      branch,
      platform,
      track,
      version,
      buildNumber,
      actor: flags.actor || "CLI",
      projectPath: app.analysis?.projectPath
    });
    if (isJson) {
      console.log(JSON.stringify(release, null, 2));
      return;
    }
    console.log(`
${badge(`Release pipeline initialized: ${release.id}`, "success")}`);
    console.log(`State: ${statusPill(release.state)}`);
    console.log(`Track: ${colors.bold}${release.track}${colors.reset}`);
    console.log(`Check status: ${colors.bold}appflow releases get ${release.id}${colors.reset}
`);
    return;
  }
  if (subcommand === "advance") {
    const id = args[0];
    if (!id) {
      console.error(`${colors.brightRed}Error: Please specify a Release ID. Example: appflow releases advance rel_123${colors.reset}`);
      process.exit(1);
    }
    console.log(`${badge(`Advancing release ${id} to build stage...`, "info")}`);
    const result = await client.advanceRelease(id);
    if (isJson) {
      console.log(JSON.stringify(result, null, 2));
      return;
    }
    if (result.success) {
      console.log(`
${badge("Release pipeline advanced successfully!", "success")}`);
      if (result.buildId) {
        console.log(`Triggered build: ${colors.bold}${result.buildId}${colors.reset}`);
      }
    } else {
      console.error(`${colors.brightRed}Failed to advance release: ${result.error}${colors.reset}`);
      process.exit(1);
    }
    return;
  }
  if (subcommand === "audit") {
    const id = args[0];
    if (!id) {
      console.error(`${colors.brightRed}Error: Please specify a Release ID. Example: appflow releases audit rel_123${colors.reset}`);
      process.exit(1);
    }
    const release = await client.getRelease(id);
    if (!release) {
      console.error(`${colors.brightRed}Release not found: "${id}"${colors.reset}`);
      process.exit(1);
    }
    if (isJson) {
      console.log(JSON.stringify(release.auditLogs || [], null, 2));
      return;
    }
    console.log(`
${colors.bold}${colors.brightCyan}=== Audit Trail for Release: ${id} ===${colors.reset}
`);
    const rows = (release.auditLogs || []).map((a) => [
      new Date(a.timestamp).toLocaleString(),
      a.actor,
      a.action,
      a.fromState ? `${a.fromState} \u2192 ${a.toState}` : a.toState || "-",
      a.details || "-"
    ]);
    renderTable(["Timestamp", "Actor", "Action", "State Transition", "Details"], rows);
    return;
  }
  console.error(
    `${colors.brightRed}Unknown releases subcommand: "${subcommand}". Use "list", "get", "trigger", "advance", or "audit".${colors.reset}`
  );
  process.exit(1);
}

// src/cli/commands/repo.ts
async function runRepoCommand(client, subcommand, args, flags) {
  const isJson = Boolean(flags.json);
  if (subcommand === "analyze") {
    const repoArg = args[0] || flags.repo;
    if (!repoArg || !repoArg.includes("/")) {
      console.error(
        `${colors.brightRed}Error: Please specify repository as "owner/repo". Example: appflow repo analyze facebook/react-native${colors.reset}`
      );
      process.exit(1);
    }
    const [owner, repo] = repoArg.split("/");
    console.log(`${badge(`Analyzing repository structure for ${owner}/${repo}...`, "info")}`);
    try {
      const analysis = await client.analyzeRepo(owner, repo, flags.token);
      if (isJson) {
        console.log(JSON.stringify(analysis, null, 2));
        return;
      }
      console.log(`
${colors.bold}${colors.brightCyan}=== Mobile Architecture Analysis: ${owner}/${repo} ===${colors.reset}
`);
      const summaryRows = [
        ["Framework Type", analysis.framework.toUpperCase()],
        ["Android Support", analysis.hasAndroid ? badge("Detected", "success") : badge("Not detected", "neutral")],
        ["iOS Support", analysis.hasIOS ? badge("Detected", "success") : badge("Not detected", "neutral")],
        ["Android Package", analysis.androidPackage || "-"],
        ["iOS Bundle ID", analysis.iosBundleId || "-"]
      ];
      renderTable(["Attribute", "Result"], summaryRows);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`${colors.brightRed}Failed to analyze repository: ${msg}${colors.reset}`);
      process.exit(1);
    }
    return;
  }
  console.error(`${colors.brightRed}Unknown repo subcommand: "${subcommand}". Use "analyze <owner/repo>".${colors.reset}`);
  process.exit(1);
}

// src/cli/commands/config.ts
async function runConfigCommand(subcommand, args, flags) {
  const isJson = Boolean(flags.json);
  if (!subcommand || subcommand === "show" || subcommand === "list") {
    const config = loadCLIConfig();
    if (isJson) {
      console.log(JSON.stringify(config, null, 2));
      return;
    }
    console.log(`
${colors.bold}${colors.brightCyan}=== AppFlow CLI Configuration ===${colors.reset}
`);
    const rows = [
      ["mode", config.mode || "local (direct storage & engine)"],
      ["api-url", config.apiUrl || "(none, using direct local execution)"],
      ["github-token", config.githubToken ? maskString(config.githubToken) : "(not set)"],
      ["vault-token", config.vaultToken ? maskString(config.vaultToken) : "(not set)"]
    ];
    renderTable(["Configuration Key", "Configured Value"], rows);
    console.log(`${colors.dim}To change settings: appflow config set <key> <val>${colors.reset}
`);
    return;
  }
  if (subcommand === "set") {
    const key = args[0];
    const val = args[1];
    if (!key || val === void 0) {
      console.error(`${colors.brightRed}Error: Please specify key and value. Example: appflow config set api-url http://localhost:3000${colors.reset}`);
      process.exit(1);
    }
    const updates = {};
    if (key === "api-url" || key === "apiUrl") {
      updates.apiUrl = val;
      updates.mode = "remote";
    } else if (key === "github-token" || key === "githubToken") updates.githubToken = val;
    else if (key === "vault-token" || key === "vaultToken") updates.vaultToken = val;
    else if (key === "mode") updates.mode = val;
    else {
      console.error(`${colors.brightRed}Unknown configuration key "${key}". Valid keys: api-url, github-token, vault-token, mode.${colors.reset}`);
      process.exit(1);
    }
    saveCLIConfig(updates);
    console.log(`${badge(`Configuration updated: ${key} = ${val}`, "success")}
`);
    return;
  }
  console.error(`${colors.brightRed}Unknown config subcommand: "${subcommand}". Use "show" or "set <key> <value>".${colors.reset}`);
  process.exit(1);
}

// src/cli/index.ts
var VERSION = "0.1.0";
function parseArgs(args) {
  const flags = {};
  const positional = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg.startsWith("--")) {
      const key = arg.slice(2);
      if (key.includes("=")) {
        const [k, v] = key.split("=");
        flags[k] = v;
      } else if (i + 1 < args.length && !args[i + 1].startsWith("-")) {
        flags[key] = args[i + 1];
        i++;
      } else {
        flags[key] = true;
      }
    } else if (arg.startsWith("-")) {
      const key = arg.slice(1);
      if (key === "h") flags.help = true;
      else if (key === "v") flags.version = true;
      else if (key === "j") flags.json = true;
      else flags[key] = true;
    } else {
      positional.push(arg);
    }
  }
  return { positional, flags };
}
function printHelp() {
  printBanner();
  console.log(`
${colors.bold}USAGE${colors.reset}
  $ appflow <command> [subcommand] [options]
  $ appflow-cli <command> [subcommand] [options]

${colors.bold}COMMANDS${colors.reset}
  ${colors.brightCyan}doctor, status${colors.reset}         Inspect system toolchains and credentials readiness
  ${colors.brightCyan}apps${colors.reset}                   Manage registered mobile applications
    apps list                  List all registered mobile applications
    apps get <id>              Show deep configuration and store links for an app
    apps create [options]      Register a new application (--name, --repo, --package)
    apps delete <id>           Delete an application
  ${colors.brightCyan}builds, build${colors.reset}          Manage and trigger sandboxed mobile builds
    builds list [appId]        List build history
    builds get <id>            Show build metadata and status
    builds trigger <appId>     Queue/run a native build (--branch, --platform, --mode)
    builds logs <id>           View build logs
  ${colors.brightCyan}releases, release${colors.reset}      Manage 11-stage automated release pipelines
    releases list [appId]      List active and completed release pipelines
    releases get <id>          Inspect release stages and policy status
    releases trigger <appId>   Start a new release pipeline
    releases advance <id>      Advance release pipeline to the next stage
    releases audit <id>        View immutable release audit trail
  ${colors.brightCyan}repo, repos${colors.reset}            Inspect and analyze GitHub mobile repositories
    repo analyze <owner/repo>  Analyze repository for Android/iOS framework & variants
  ${colors.brightCyan}config, credentials${colors.reset}    View or set CLI configuration and API endpoints
    config show                Show current configuration
    config set <key> <val>     Set configuration key (api-url, mode, github-token)

${colors.bold}GLOBAL OPTIONS${colors.reset}
  ${colors.dim}--json${colors.reset}                     Output raw JSON instead of formatted tables
  ${colors.dim}--url <url>${colors.reset}                Connect to remote AppFlow server instance
  ${colors.dim}--mode <local|remote>${colors.reset}     Execution mode: local direct storage or remote API
  ${colors.dim}-h, --help${colors.reset}                 Show this help message
  ${colors.dim}-v, --version${colors.reset}              Show AppFlow CLI version

${colors.bold}EXAMPLES${colors.reset}
  $ appflow doctor
  $ appflow apps list
  $ appflow builds trigger my-app --branch main --platform android
  $ appflow builds logs build_1788762594188_emt5v
  $ appflow releases list --json | jq .
`);
}
async function main(argv = process.argv.slice(2)) {
  const { positional, flags } = parseArgs(argv);
  if (flags.version === true || flags.v || flags.version && positional.length === 0) {
    console.log(`appflow-cli v${VERSION}`);
    return;
  }
  if (flags.help || flags.h || positional.length === 0) {
    printHelp();
    return;
  }
  const [command, subcommand, ...restArgs] = positional;
  const isJson = Boolean(flags.json);
  const client = new AppFlowClient({
    apiUrl: flags.url,
    // --mode also selects the build format (builds trigger --mode debug-apk).
    mode: flags.mode === "local" || flags.mode === "remote" ? flags.mode : void 0
  });
  try {
    switch (command.toLowerCase()) {
      case "doctor":
      case "status":
        await runDoctorCommand(client, isJson);
        break;
      case "apps":
      case "app":
        await runAppsCommand(client, subcommand, restArgs, flags);
        break;
      case "builds":
      case "build":
        await runBuildsCommand(client, subcommand, restArgs, flags);
        break;
      case "releases":
      case "release":
        await runReleasesCommand(client, subcommand, restArgs, flags);
        break;
      case "repo":
      case "repos":
        await runRepoCommand(client, subcommand, restArgs, flags);
        break;
      case "config":
      case "credentials":
        await runConfigCommand(subcommand, restArgs, flags);
        break;
      default:
        console.error(`${colors.brightRed}Unknown command: "${command}". Run "appflow --help" for usage.${colors.reset}`);
        process.exit(1);
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (isJson) {
      console.error(JSON.stringify({ error: msg }));
    } else {
      console.error(`
${colors.brightRed}\u2716 Error: ${msg}${colors.reset}
`);
    }
    process.exit(1);
  }
}
if (!process.env.VITEST) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  main
});
