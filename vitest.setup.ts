import fs from "fs";
import os from "os";
import path from "path";

// Run in an empty folder and home so tests never touch real app data, .env.local or signing keys.
const sandbox = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "appflow-test-")));
process.env.HOME = sandbox;
process.chdir(sandbox);
process.on("exit", () => fs.rmSync(sandbox, { recursive: true, force: true }));
