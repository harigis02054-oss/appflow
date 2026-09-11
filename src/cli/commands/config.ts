import { loadCLIConfig, saveCLIConfig } from "../client";
import { colors, renderTable, badge } from "../ui";
import { maskString } from "../../lib/credentials/manager";

export async function runConfigCommand(
  subcommand: string,
  args: string[],
  flags: Record<string, string | boolean>
): Promise<void> {
  const isJson = Boolean(flags.json);

  if (!subcommand || subcommand === "show" || subcommand === "list") {
    const config = loadCLIConfig();
    if (isJson) {
      console.log(JSON.stringify(config, null, 2));
      return;
    }

    console.log(`\n${colors.bold}${colors.brightCyan}=== AppFlow CLI Configuration ===${colors.reset}\n`);
    const rows = [
      ["mode", config.mode || "local (direct storage & engine)"],
      ["api-url", config.apiUrl || "(none, using direct local execution)"],
      ["github-token", config.githubToken ? maskString(config.githubToken) : "(not set)"],
      ["vault-token", config.vaultToken ? maskString(config.vaultToken) : "(not set)"],
    ];

    renderTable(["Configuration Key", "Configured Value"], rows);
    console.log(`${colors.dim}To change settings: appflow config set <key> <val>${colors.reset}\n`);
    return;
  }

  if (subcommand === "set") {
    const key = args[0];
    const val = args[1];
    if (!key || val === undefined) {
      console.error(`${colors.brightRed}Error: Please specify key and value. Example: appflow config set api-url http://localhost:3000${colors.reset}`);
      process.exit(1);
    }

    const updates: Record<string, string> = {};
    if (key === "api-url" || key === "apiUrl") {
      updates.apiUrl = val;
      updates.mode = "remote";
    }
    else if (key === "github-token" || key === "githubToken") updates.githubToken = val;
    else if (key === "vault-token" || key === "vaultToken") updates.vaultToken = val;
    else if (key === "mode") updates.mode = val;
    else {
      console.error(`${colors.brightRed}Unknown configuration key "${key}". Valid keys: api-url, github-token, vault-token, mode.${colors.reset}`);
      process.exit(1);
    }

    saveCLIConfig(updates);
    console.log(`${badge(`Configuration updated: ${key} = ${val}`, "success")}\n`);
    return;
  }

  console.error(`${colors.brightRed}Unknown config subcommand: "${subcommand}". Use "show" or "set <key> <value>".${colors.reset}`);
  process.exit(1);
}
