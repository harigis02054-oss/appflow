import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";
import { detectProjectLayout, isInside, joinPath, type ProjectLayout } from "../project/layout";

export function listWorkspaceFiles(workspaceDir: string): string[] {
  return execFileSync("git", ["ls-files", "-z"], { cwd: workspaceDir, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 })
    .split("\0")
    .filter(Boolean);
}

const detect = (workspaceDir: string, files: string[], projectPath?: string) =>
  detectProjectLayout(
    files,
    async (p) => {
      try {
        return fs.readFileSync(path.join(workspaceDir, p), "utf8");
      } catch {
        return null;
      }
    },
    projectPath
  );

/**
 * Detects the project and puts misplaced files where the build tools insist on finding them.
 * Only the temporary clone is changed, never the repository.
 */
export async function prepareWorkspace(
  workspaceDir: string,
  projectPath?: string
): Promise<{ layout: ProjectLayout; moved: string[] }> {
  let files = listWorkspaceFiles(workspaceDir);
  let layout = await detect(workspaceDir, files, projectPath);
  const moved: string[] = [];

  // Flutter only builds <app>/android and <app>/ios.
  if (layout.framework === "flutter") {
    const platforms = { android: layout.android?.gradleRoot, ios: layout.ios?.dir };
    for (const [name, from] of Object.entries(platforms)) {
      const to = joinPath(layout.root, name);
      // Moving a folder that contains the app into the app is impossible.
      if (!from || from === to || isInside(layout.root, from) || fs.existsSync(path.join(workspaceDir, to))) continue;
      fs.renameSync(path.join(workspaceDir, from), path.join(workspaceDir, to));
      files = files.map((f) => (isInside(f, from) ? to + f.slice(from.length) : f));
      moved.push(`${from}/ → ${to}/`);
    }
    if (moved.length > 0) layout = await detect(workspaceDir, files, layout.root);
  }

  // Firebase configs belong beside the app they configure.
  const placements: [string, string | undefined][] = [
    ["google-services.json", layout.android?.moduleDir],
    ["GoogleService-Info.plist", layout.ios?.infoPlist && path.posix.dirname(layout.ios.infoPlist)],
  ];
  for (const [name, dir] of placements) {
    if (dir === undefined) continue;
    const found = files.filter((f) => path.posix.basename(f) === name);
    if (found.length !== 1 || isInside(found[0], dir === "." ? "" : dir)) continue;
    fs.copyFileSync(path.join(workspaceDir, found[0]), path.join(workspaceDir, dir, name));
    moved.push(`${found[0]} → ${joinPath(dir, name)}`);
  }

  return { layout, moved };
}

/** Compiled outputs created since the build started (so never files committed to the repo), best match first. */
export function findBuildOutputs(workspaceDir: string, ext: ".aab" | ".apk" | ".app", since: number): string[] {
  const found: { file: string; mtime: number }[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.name.endsWith(ext) && entry.isDirectory() === (ext === ".app")) {
        const mtime = fs.statSync(full).mtimeMs;
        if (mtime >= since && !/androidTest|-unaligned/i.test(entry.name)) found.push({ file: full, mtime });
      } else if (entry.isDirectory() && !/^(node_modules|Pods|\.git|intermediates|\.gradle|\.dart_tool)$/.test(entry.name)) {
        walk(full);
      }
    }
  };
  walk(workspaceDir);
  const inOutputs = (f: string) => Number(/\/outputs\/|iphoneos/.test(f));
  found.sort((a, b) => inOutputs(b.file) - inOutputs(a.file) || b.mtime - a.mtime);
  return found.map((f) => f.file);
}
