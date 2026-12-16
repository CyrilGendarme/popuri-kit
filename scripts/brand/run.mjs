// npm run brand: re-renders brand/ with Electron (any local install: ELECTRON=<path to electron(.exe)>,
// or the `electron` package if this folder can resolve it).
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

let bin = process.env.ELECTRON;
if (!bin) {
  try {
    bin = createRequire(import.meta.url)("electron");
  } catch {
    console.error("Set ELECTRON to an electron executable, e.g. ../Followed/apps/desktop/node_modules/electron/dist/electron.exe");
    process.exit(1);
  }
}
const script = fileURLToPath(new URL("./render.cjs", import.meta.url));
const r = spawnSync(bin, [script], { stdio: "inherit" });
process.exit(r.status ?? 1);
