import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { main } from "../index";

describe("AppFlow CLI Interface", () => {
  let logSpy: ReturnType<typeof vi.spyOn>;
  let errorSpy: ReturnType<typeof vi.spyOn>;
  let exitSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    exitSpy = vi.spyOn(process, "exit").mockImplementation((() => {}) as unknown as typeof process.exit);
  });

  afterEach(() => {
    logSpy.mockRestore();
    errorSpy.mockRestore();
    exitSpy.mockRestore();
  });

  it("prints version with --version", async () => {
    await main(["--version"]);
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining("appflow-cli v"));
  });

  it("prints help when called with --help", async () => {
    await main(["--help"]);
    const output = logSpy.mock.calls.map((c: unknown[]) => c[0]).join("\n");
    expect(output).toContain("AppFlow CLI");
    expect(output).toContain("USAGE");
    expect(output).toContain("COMMANDS");
  });

  it("reads doctor credentials from the remote server", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (url) =>
      String(url).endsWith("/api/credentials")
        ? Response.json({ providers: { github: { configured: true } } })
        : Response.json({ tools: {} })
    );
    await main(["doctor", "--json", "--url", "http://appflow.test"]);
    const parsed = JSON.parse(logSpy.mock.calls[0][0] as string);
    expect(parsed.credentials.github.configured).toBe(true);
    fetchSpy.mockRestore();
  });

  it("executes doctor with --json", async () => {
    await main(["doctor", "--json"]);
    expect(logSpy).toHaveBeenCalled();
    const lastCall = logSpy.mock.calls[0][0];
    const parsed = JSON.parse(lastCall);
    expect(parsed).toHaveProperty("toolchain");
    expect(parsed).toHaveProperty("credentials");
  });

  it("executes apps list with --json", async () => {
    await main(["apps", "list", "--json"]);
    expect(logSpy).toHaveBeenCalled();
    const lastCall = logSpy.mock.calls[0][0];
    const parsed = JSON.parse(lastCall);
    expect(Array.isArray(parsed)).toBe(true);
  });

  it("executes builds list with --json", async () => {
    await main(["builds", "list", "--json"]);
    expect(logSpy).toHaveBeenCalled();
    const lastCall = logSpy.mock.calls[0][0];
    const parsed = JSON.parse(lastCall);
    expect(Array.isArray(parsed)).toBe(true);
  });

  it("executes releases list with --json", async () => {
    await main(["releases", "list", "--json"]);
    expect(logSpy).toHaveBeenCalled();
    const lastCall = logSpy.mock.calls[0][0];
    const parsed = JSON.parse(lastCall);
    expect(Array.isArray(parsed)).toBe(true);
  });

  it("executes config show with --json", async () => {
    await main(["config", "show", "--json"]);
    expect(logSpy).toHaveBeenCalled();
    const lastCall = logSpy.mock.calls[0][0];
    const parsed = JSON.parse(lastCall);
    expect(parsed).toHaveProperty("mode");
  });

  it("handles unknown command gracefully", async () => {
    await main(["unknown-command"]);
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining("Unknown command: \"unknown-command\""));
    expect(exitSpy).toHaveBeenCalledWith(1);
  });
});
