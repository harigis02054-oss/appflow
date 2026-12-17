import { AppFlowClient } from "../client";
import { colors, badge, renderTable } from "../ui";

export async function runDoctorCommand(client: AppFlowClient, isJson: boolean): Promise<void> {
  const data = await client.getDoctorStatus();

  if (isJson) {
    console.log(JSON.stringify(data, null, 2));
    return;
  }

  console.log(`\n${colors.bold}${colors.brightCyan}=== System Diagnostics & Toolchain Doctor ===${colors.reset}\n`);

  const { toolchain, credentials } = data;

  const tools: Partial<typeof toolchain.tools> = toolchain?.tools ?? {};

  // Toolchains
  const toolchainRows: (string | number)[][] = [
    [
      "Node.js Runtime",
      process.version,
      badge("Ready", "success"),
    ],
    [
      "Git CLI",
      tools.git?.version || (tools.git?.installed ? "Installed" : "Not found"),
      tools.git?.installed ? badge("Ready", "success") : badge("Required", "error"),
    ],
    [
      "Java JDK",
      tools.java?.version || tools.java?.path || "Not found",
      tools.java?.installed ? badge("Ready", "success") : badge("Required for Android", "warn"),
    ],
    [
      "Android SDK",
      tools.androidSdk?.path || "Not found",
      tools.androidSdk?.installed ? badge("Ready", "success") : badge("Required for Android", "warn"),
    ],
    [
      "Flutter SDK",
      tools.flutter?.version || tools.flutter?.path || "Not found",
      tools.flutter?.installed ? badge("Ready", "success") : badge("Optional", "neutral"),
    ],
    [
      "Xcode & Simctl",
      tools.xcode?.version || tools.xcode?.path || "Not found",
      tools.xcode?.installed ? badge("Ready", "success") : badge("macOS Only", "neutral"),
    ],
    [
      "CocoaPods",
      tools.cocoapods?.version || tools.cocoapods?.path || "Not found",
      tools.cocoapods?.installed ? badge("Ready", "success") : badge("Optional", "neutral"),
    ],
  ];

  renderTable(["Toolchain / Engine", "Detected Version / Path", "Status"], toolchainRows);

  console.log(`${colors.bold}${colors.brightCyan}=== Integrations & Secret Vault Status ===${colors.reset}\n`);

  const credRows: (string | number)[][] = [
    [
      "GitHub Integration",
      credentials.github?.account?.login || credentials.github?.maskedToken || "Not configured",
      credentials.github?.configured ? badge("Configured", "success") : badge("Optional", "neutral"),
    ],
    [
      "Google Play Console",
      credentials.googlePlay?.clientEmail || "Not configured",
      credentials.googlePlay?.configured ? badge("Configured", "success") : badge("Optional", "neutral"),
    ],
    [
      "Apple App Store Connect",
      credentials.apple?.keyId ? `Key ${credentials.apple.keyId}` : "Not configured",
      credentials.apple?.configured ? badge("Configured", "success") : badge("Optional", "neutral"),
    ],
    [
      "Android Keystore",
      credentials.keystore?.alias ? `Alias: ${credentials.keystore.alias}` : "Not configured",
      credentials.keystore?.configured ? badge("Configured", "success") : badge("Optional", "neutral"),
    ],
    [
      "Supabase PostgreSQL",
      credentials.supabase?.url ? "Connected" : "Local Disk Storage Active",
      credentials.supabase?.configured ? badge("Cloud Connected", "success") : badge("Local Storage", "info"),
    ],
  ];

  renderTable(["Service / Credential", "Details", "Status"], credRows);
}
