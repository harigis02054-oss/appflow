import { AppFlowClient } from "../client";
import { colors, statusPill, renderTable, badge } from "../ui";

export async function runReleasesCommand(
  client: AppFlowClient,
  subcommand: string,
  args: string[],
  flags: Record<string, string | boolean>
): Promise<void> {
  const isJson = Boolean(flags.json);

  if (!subcommand || subcommand === "list") {
    const appId = args[0] || (flags.appId as string);
    const releases = await client.listReleases(appId);

    if (isJson) {
      console.log(JSON.stringify(releases, null, 2));
      return;
    }

    console.log(`\n${colors.bold}${colors.brightCyan}=== Release Pipelines (${releases.length}) ===${colors.reset}\n`);
    const rows = releases.slice(0, 25).map((r) => [
      r.id,
      r.appName,
      r.platform.toUpperCase(),
      statusPill(r.state),
      `v${r.version} (#${r.buildNumber})`,
      r.track,
      r.currentStageId || "-",
      r.createdAt ? new Date(r.createdAt).toLocaleDateString() : "-",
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

    console.log(`\n${colors.bold}${colors.brightCyan}Release Details: ${release.id}${colors.reset}\n`);
    const metaRows: (string | number)[][] = [
      ["ID", release.id],
      ["App Name", release.appName],
      ["Platform", release.platform.toUpperCase()],
      ["Track", release.track],
      ["Version", `v${release.version} (#${release.buildNumber})`],
      ["Pipeline State", statusPill(release.state)],
      ["Branch", release.branch],
      ["Commit", release.commitSha ? release.commitSha.slice(0, 7) : "-"],
    ];
    renderTable(["Metadata", "Value"], metaRows);

    console.log(`${colors.bold}${colors.brightCyan}Pipeline Stages (11-Stage Workflow)${colors.reset}\n`);
    const stageRows = (release.stages || []).map((s, idx) => [
      `${idx + 1}. ${s.name}`,
      statusPill(s.status),
      s.durationMs ? `${Math.round(s.durationMs / 1000)}s` : "-",
      s.completedAt ? new Date(s.completedAt).toLocaleTimeString() : "-",
    ]);
    renderTable(["Stage", "Status", "Duration", "Completed"], stageRows);
    return;
  }

  if (subcommand === "trigger") {
    const appId = args[0] || (flags.appId as string);
    if (!appId) {
      console.error(`${colors.brightRed}Error: Please specify an App ID or Name. Example: appflow releases trigger my-app${colors.reset}`);
      process.exit(1);
    }

    const app = await client.getApp(appId);
    if (!app) {
      console.error(`${colors.brightRed}App not found: "${appId}"${colors.reset}`);
      process.exit(1);
    }

    const platform = ((flags.platform as string) || "android") as "android" | "ios";
    const track = (flags.track as string) || (platform === "ios" ? "testflight" : "internal-testing");
    const version = (flags.version as string) || app.version || "1.0.0";
    const buildNumber = flags.buildNumber ? Number(flags.buildNumber) : ((platform === "ios" ? app.iosBuildNumber : app.androidBuildNumber) || 1) + 1;
    const branch = (flags.branch as string) || app.analysis?.branch || "main";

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
      actor: (flags.actor as string) || "CLI",
      projectPath: app.analysis?.projectPath,
    });

    if (isJson) {
      console.log(JSON.stringify(release, null, 2));
      return;
    }

    console.log(`\n${badge(`Release pipeline initialized: ${release.id}`, "success")}`);
    console.log(`State: ${statusPill(release.state)}`);
    console.log(`Track: ${colors.bold}${release.track}${colors.reset}`);
    console.log(`Check status: ${colors.bold}appflow releases get ${release.id}${colors.reset}\n`);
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
      console.log(`\n${badge("Release pipeline advanced successfully!", "success")}`);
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

    console.log(`\n${colors.bold}${colors.brightCyan}=== Audit Trail for Release: ${id} ===${colors.reset}\n`);
    const rows = (release.auditLogs || []).map((a) => [
      new Date(a.timestamp).toLocaleString(),
      a.actor,
      a.action,
      a.fromState ? `${a.fromState} → ${a.toState}` : a.toState || "-",
      a.details || "-",
    ]);

    renderTable(["Timestamp", "Actor", "Action", "State Transition", "Details"], rows);
    return;
  }

  console.error(
    `${colors.brightRed}Unknown releases subcommand: "${subcommand}". Use "list", "get", "trigger", "advance", or "audit".${colors.reset}`
  );
  process.exit(1);
}
