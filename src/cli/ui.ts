// Terminal UI styling utilities for AppFlow CLI

const isTTY = Boolean(process.stdout.isTTY);

export const colors = {
  reset: isTTY ? "\x1b[0m" : "",
  bold: isTTY ? "\x1b[1m" : "",
  dim: isTTY ? "\x1b[2m" : "",
  italic: isTTY ? "\x1b[3m" : "",
  underline: isTTY ? "\x1b[4m" : "",

  // Foreground colors
  black: isTTY ? "\x1b[30m" : "",
  red: isTTY ? "\x1b[31m" : "",
  green: isTTY ? "\x1b[32m" : "",
  yellow: isTTY ? "\x1b[33m" : "",
  blue: isTTY ? "\x1b[34m" : "",
  magenta: isTTY ? "\x1b[35m" : "",
  cyan: isTTY ? "\x1b[36m" : "",
  white: isTTY ? "\x1b[37m" : "",

  // Bright colors
  gray: isTTY ? "\x1b[90m" : "",
  brightRed: isTTY ? "\x1b[91m" : "",
  brightGreen: isTTY ? "\x1b[92m" : "",
  brightYellow: isTTY ? "\x1b[93m" : "",
  brightBlue: isTTY ? "\x1b[94m" : "",
  brightMagenta: isTTY ? "\x1b[95m" : "",
  brightCyan: isTTY ? "\x1b[96m" : "",
  brightWhite: isTTY ? "\x1b[97m" : "",

  // Background
  bgBlue: isTTY ? "\x1b[44m" : "",
  bgGreen: isTTY ? "\x1b[42m" : "",
  bgRed: isTTY ? "\x1b[41m" : "",
  bgYellow: isTTY ? "\x1b[43m" : "",
};

export function badge(text: string, type: "success" | "warn" | "error" | "info" | "neutral" = "info"): string {
  switch (type) {
    case "success":
      return `${colors.brightGreen}✔ ${text}${colors.reset}`;
    case "warn":
      return `${colors.brightYellow}▲ ${text}${colors.reset}`;
    case "error":
      return `${colors.brightRed}✖ ${text}${colors.reset}`;
    case "info":
      return `${colors.brightCyan}● ${text}${colors.reset}`;
    case "neutral":
    default:
      return `${colors.dim}${text}${colors.reset}`;
  }
}

export function statusPill(status: string): string {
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

export function printBanner(): void {
  console.log(`
${colors.brightCyan}    ___              ______  __              ${colors.reset}
${colors.brightCyan}   /   |  ____  ____/ / __ \\/ /___ _      __ ${colors.reset}
${colors.brightBlue}  / /| | / __ \\/ __  / /_/ / / __ \\ | /| / / ${colors.reset}
${colors.brightBlue} / ___ |/ /_/ / /_/ / ____/ / /_/ / |/ |/ /  ${colors.reset}
${colors.cyan}/_/  |_/ .___/\\__,_/_/   /_/\\____/|__/|__/   ${colors.reset}
${colors.cyan}      /_/                                    ${colors.reset}
${colors.dim} AppFlow CLI — Mobile CI/CD & Release Automation${colors.reset}
`);
}

export function renderTable(headers: string[], rows: (string | number)[][]): void {
  if (rows.length === 0) {
    console.log(`${colors.dim}No records found.${colors.reset}\n`);
    return;
  }

  // Strip ANSI for width calculation
  const stripAnsi = (str: string) => str.replace(/\x1b\[[0-9;]*m/g, "");

  const colWidths = headers.map((h, i) => {
    let max = stripAnsi(h).length;
    for (const row of rows) {
      const cell = String(row[i] ?? "");
      const len = stripAnsi(cell).length;
      if (len > max) max = len;
    }
    return max + 2; // padding
  });

  // Header line
  const headerStr = headers
    .map((h, i) => `${colors.bold}${h.padEnd(colWidths[i])}${colors.reset}`)
    .join(" ");
  console.log(headerStr);

  // Separator line
  const sepStr = colWidths
    .map((w) => `${colors.dim}${"─".repeat(w - 1)}${colors.reset}`)
    .join(" ");
  console.log(sepStr);

  // Row lines
  for (const row of rows) {
    const rowStr = row
      .map((cell, i) => {
        const text = String(cell ?? "");
        const plainLen = stripAnsi(text).length;
        const padLen = Math.max(0, colWidths[i] - plainLen);
        return text + " ".repeat(padLen);
      })
      .join(" ");
    console.log(rowStr);
  }
  console.log();
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(1)} MB`;
}

export function formatDuration(ms?: number): string {
  if (!ms || ms <= 0) return "-";
  if (ms < 1000) return `${ms}ms`;
  const sec = Math.round(ms / 1000);
  if (sec < 60) return `${sec}s`;
  const min = Math.floor(sec / 60);
  const remSec = sec % 60;
  return `${min}m ${remSec}s`;
}
