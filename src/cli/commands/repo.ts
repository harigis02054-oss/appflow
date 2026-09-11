import { AppFlowClient } from "../client";
import { colors, renderTable, badge } from "../ui";

export async function runRepoCommand(
  client: AppFlowClient,
  subcommand: string,
  args: string[],
  flags: Record<string, string | boolean>
): Promise<void> {
  const isJson = Boolean(flags.json);

  if (subcommand === "analyze") {
    const repoArg = args[0] || (flags.repo as string);
    if (!repoArg || !repoArg.includes("/")) {
      console.error(
        `${colors.brightRed}Error: Please specify repository as "owner/repo". Example: appflow repo analyze facebook/react-native${colors.reset}`
      );
      process.exit(1);
    }

    const [owner, repo] = repoArg.split("/");
    console.log(`${badge(`Analyzing repository structure for ${owner}/${repo}...`, "info")}`);

    try {
      const analysis = await client.analyzeRepo(owner, repo, flags.token as string);

      if (isJson) {
        console.log(JSON.stringify(analysis, null, 2));
        return;
      }

      console.log(`\n${colors.bold}${colors.brightCyan}=== Mobile Architecture Analysis: ${owner}/${repo} ===${colors.reset}\n`);

      const summaryRows: (string | number)[][] = [
        ["Framework Type", analysis.framework.toUpperCase()],
        ["Language", analysis.language || "Unknown"],
        ["Android Support", analysis.hasAndroid ? badge("Detected", "success") : badge("Not detected", "neutral")],
        ["iOS Support", analysis.hasIos ? badge("Detected", "success") : badge("Not detected", "neutral")],
        ["Android Package", analysis.androidPackage || "-"],
        ["iOS Bundle ID", analysis.iosBundleId || "-"],
        ["Default Branch", analysis.defaultBranch || "main"],
      ];
      renderTable(["Attribute", "Result"], summaryRows);

      if (analysis.detectedVariants && analysis.detectedVariants.length > 0) {
        console.log(`${colors.bold}Detected Build Variants:${colors.reset} ${analysis.detectedVariants.join(", ")}\n`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`${colors.brightRed}Failed to analyze repository: ${msg}${colors.reset}`);
      process.exit(1);
    }
    return;
  }

  console.error(`${colors.brightRed}Unknown repo subcommand: "${subcommand}". Use "analyze <owner/repo>".${colors.reset}`);
  process.exit(1);
}
