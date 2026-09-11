import { AppFlowClient } from "../client";
import { colors, badge, renderTable } from "../ui";

export async function runAppsCommand(
  client: AppFlowClient,
  subcommand: string,
  args: string[],
  flags: Record<string, string | boolean>
): Promise<void> {
  const isJson = Boolean(flags.json);

  if (!subcommand || subcommand === "list") {
    const apps = await client.listApps();
    if (isJson) {
      console.log(JSON.stringify(apps, null, 2));
      return;
    }

    console.log(`\n${colors.bold}${colors.brightCyan}=== Registered Applications (${apps.length}) ===${colors.reset}\n`);
    const rows = apps.map((app) => [
      app.id,
      app.name,
      app.repositoryId,
      app.version || "1.0.0",
      `Android: #${app.androidBuildNumber ?? 1} | iOS: #${app.iosBuildNumber ?? 1}`,
      app.androidPackage || app.iosBundleId || "-",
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

    console.log(`\n${colors.bold}${colors.brightCyan}Application: ${app.name}${colors.reset}\n`);
    const rows: (string | number)[][] = [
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
      ["Updated", app.updatedAt ? new Date(app.updatedAt).toLocaleString() : "-"],
    ];

    renderTable(["Property", "Value"], rows);
    return;
  }

  if (subcommand === "create") {
    const name = (flags.name as string) || args[0];
    const repo = (flags.repo as string) || (flags.repositoryId as string);

    if (!name || !repo) {
      console.error(
        `${colors.brightRed}Error: --name and --repo are required to create an app.${colors.reset}\nExample: appflow apps create --name "My App" --repo "octocat/hello-world"`
      );
      process.exit(1);
    }

    const app = await client.createApp({
      name,
      repositoryId: repo,
      platform: (flags.platform as string) || "android",
      version: (flags.version as string) || "1.0.0",
      androidPackage: flags.package as string,
      iosBundleId: flags.bundleId as string,
    });

    if (isJson) {
      console.log(JSON.stringify(app, null, 2));
      return;
    }

    console.log(`${badge("Successfully registered application!", "success")} (ID: ${colors.bold}${app.id}${colors.reset})\n`);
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
        console.log(`${badge(`Deleted application ${id}`, "success")}\n`);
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
