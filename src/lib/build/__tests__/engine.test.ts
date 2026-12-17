import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { execFileSync } from "child_process";
import { runAndroidBuildPipeline } from "../engine";
import { getServerBuild } from "../store";
import fs from "fs";
import os from "os";
import path from "path";
import { pathToFileURL } from "url";

let fixtureRoot: string;

// Redirect the engine's GitHub clone to a local repo so the test needs no token or network.
beforeAll(() => {
  fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), "appflow-engine-"));
  const repoDir = path.join(fixtureRoot, "acme/web-project.git");
  fs.mkdirSync(repoDir, { recursive: true });
  fs.writeFileSync(path.join(repoDir, "package.json"), "{}");

  const git = (...args: string[]) => execFileSync("git", args, { cwd: repoDir, stdio: "pipe" });
  git("init", "-b", "main");
  git("add", ".");
  git("-c", "user.name=test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", "commit", "-m", "init");

  vi.stubEnv("GITHUB_TOKEN", "test-token");
  vi.stubEnv("GIT_CONFIG_COUNT", "1");
  vi.stubEnv("GIT_CONFIG_KEY_0", `url.${pathToFileURL(fixtureRoot).href}/.insteadOf`);
  vi.stubEnv("GIT_CONFIG_VALUE_0", "https://x-access-token:test-token@github.com/");
});

afterAll(() => {
  vi.unstubAllEnvs();
  fs.rmSync(fixtureRoot, { recursive: true, force: true });
});

describe("Build Engine Integration: Non-Android Repository Blocked Behavior", () => {
  it("transitions to 'blocked' status (not 'success') when repo lacks android/ directory (Finding #11, #14)", async () => {
    const build = await runAndroidBuildPipeline({
      appId: "test_web_app",
      appName: "Non Android App",
      repositoryId: "acme/web-project",
      branch: "main",
      platform: "android",
      buildMode: "release-aab",
      version: "1.0.0",
      buildNumber: 1,
    });

    expect(build.status).toBe("queued");

    // Poll until terminal status
    let finalBuild = getServerBuild(build.id);
    const start = Date.now();
    while (finalBuild && (finalBuild.status === "queued" || finalBuild.status === "running")) {
      if (Date.now() - start > 30000) break; // 30s timeout
      await new Promise((r) => setTimeout(r, 500));
      finalBuild = getServerBuild(build.id);
    }

    expect(finalBuild).toBeDefined();
    // Must be 'blocked', NOT 'success' with a fake demo artifact
    expect(finalBuild!.status).toBe("blocked");
    expect(finalBuild!.errorSummary).toContain("android");
  }, 40000);
});
