import { AppFlowClient } from "../client";
import { colors, statusPill, renderTable, formatDuration, badge } from "../ui";
import type { BuildMode } from "../../lib/build/store";
import type { Platform } from "../../lib/types";

export async function runBuildsCommand(
  client: AppFlowClient,
  subcommand: string,
  args: string[],
  flags: Record<string, string | boolean>
): Promise<void> {
  const isJson = Boolean(flags.json);

  if (!subcommand || subcommand === "list") {
    const appId = args[0] || (flags.appId as string);
    const builds = await client.listBuilds(appId);

    if (isJson) {
      console.log(JSON.stringify(builds, null, 2));
      return;
    }

    console.log(`\n${colors.bold}${colors.brightCyan}=== Builds History (${builds.length}) ===${colors.reset}\n`);
    const rows = builds.slice(0, 25).map((b) => [
      b.id,
      b.appName,
      b.platform.toUpperCase(),
      statusPill(b.status),
      `v${b.version || "1.0.0"} (#${b.buildNumber || 1})`,
      b.branch || "main",
      formatDuration(b.durationMs),
      b.startedAt ? new Date(b.startedAt).toLocaleDateString() : "-",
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

    console.log(`\n${colors.bold}${colors.brightCyan}Build Details: ${build.id}${colors.reset}\n`);
    const rows: (string | number)[][] = [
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
      ["Completed", build.completedAt ? new Date(build.completedAt).toLocaleString() : "-"],
    ];

    renderTable(["Property", "Value"], rows);
    return;
  }

  if (subcommand === "trigger") {
    const appId = args[0] || (flags.appId as string);
    if (!appId) {
      console.error(`${colors.brightRed}Error: Please specify an App ID or Name. Example: appflow builds trigger my-app${colors.reset}`);
      process.exit(1);
    }

    const app = await client.getApp(appId);
    if (!app) {
      console.error(`${colors.brightRed}App not found: "${appId}"${colors.reset}`);
      process.exit(1);
    }

    const platform = ((flags.platform as string) || "android") as Platform;
    const branch = (flags.branch as string) || app.analysis?.branch || "main";
    const requestedMode = flags.mode === "local" || flags.mode === "remote" ? undefined : flags.mode;
    const mode = (requestedMode || (platform === "ios" ? "release-ipa" : "release-aab")) as BuildMode;
    const version = (flags.version as string) || app.version || "1.0.0";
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
      projectPath: app.analysis?.projectPath,
    });

    if (isJson) {
      console.log(JSON.stringify(build, null, 2));
      return;
    }

    console.log(`\n${badge(`Build initiated: ${build.id}`, "success")}`);
    console.log(`Status: ${statusPill(build.status)}`);
    console.log(`View live logs: ${colors.bold}appflow builds logs ${build.id}${colors.reset}\n`);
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

    console.log(`\n${colors.bold}${colors.brightCyan}=== Build Logs: ${id} ===${colors.reset}\n`);
    console.log(logs);
    return;
  }

  console.error(`${colors.brightRed}Unknown builds subcommand: "${subcommand}". Use "list", "get", "trigger", or "logs".${colors.reset}`);
  process.exit(1);
}
