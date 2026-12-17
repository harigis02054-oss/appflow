import { printBanner, colors } from "./ui";
import { AppFlowClient } from "./client";
import { runDoctorCommand } from "./commands/doctor";
import { runAppsCommand } from "./commands/apps";
import { runBuildsCommand } from "./commands/builds";
import { runReleasesCommand } from "./commands/releases";
import { runRepoCommand } from "./commands/repo";
import { runConfigCommand } from "./commands/config";

const VERSION = "0.1.0";

function parseArgs(args: string[]) {
  const flags: Record<string, string | boolean> = {};
  const positional: string[] = [];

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

function printHelp(): void {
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

export async function main(argv = process.argv.slice(2)): Promise<void> {
  const { positional, flags } = parseArgs(argv);

  // With a command, --version is the app version to build.
  if (flags.version === true || flags.v || (flags.version && positional.length === 0)) {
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
    apiUrl: flags.url as string,
    // --mode also selects the build format (builds trigger --mode debug-apk).
    mode: flags.mode === "local" || flags.mode === "remote" ? flags.mode : undefined,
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
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (isJson) {
      console.error(JSON.stringify({ error: msg }));
    } else {
      console.error(`\n${colors.brightRed}✖ Error: ${msg}${colors.reset}\n`);
    }
    process.exit(1);
  }
}

// Always execute when run as CLI binary (bypasses require.main issues on newer Node versions)
if (!process.env.VITEST) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
