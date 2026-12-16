#!/usr/bin/env node
// Copies popuri-kit into the app repository (vendor/popuri-kit) and points every
// "@popuri/kit": "file:..." dependency of the app at that copy.
//
// Why: locally and in GitHub Actions the kit sits next to the app, but an EAS build packs only the
// app's git repository, so a dependency outside it would be missing. Run by the mobile workflow
// before `npm install` and `eas build`; never commit its result to the app's own branches.
//
// Usage (in the app root): node ../popuri-kit/ci/vendor-kit.mjs [kitDir]
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const appRoot = process.cwd();
const kitDir = path.resolve(process.argv[2] ?? path.join(appRoot, "..", "popuri-kit"));
const dest = path.join(appRoot, "vendor", "popuri-kit");

// Only the kit's tracked files: no node_modules (its dev React would be bundled twice)
const files = execFileSync("git", ["-C", kitDir, "ls-files", "-z"], { encoding: "utf8" })
  .split("\0")
  .filter((f) => f && !f.startsWith(".github/") && !f.startsWith("python/") && !f.startsWith("scripts/"));
fs.rmSync(dest, { recursive: true, force: true });
for (const f of files) {
  const to = path.join(dest, f);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(path.join(kitDir, f), to);
}
console.log(`vendored ${files.length} kit files into ${path.relative(appRoot, dest)}`);

const skip = new Set(["node_modules", ".git", "vendor", "dist", "release", "android", "ios"]);
function* packageJsons(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory() && !skip.has(e.name)) yield* packageJsons(path.join(dir, e.name));
    else if (e.isFile() && e.name === "package.json") yield path.join(dir, e.name);
  }
}

let changed = 0;
for (const file of packageJsons(appRoot)) {
  const text = fs.readFileSync(file, "utf8");
  const json = JSON.parse(text);
  for (const field of ["dependencies", "devDependencies", "optionalDependencies"]) {
    const spec = json[field]?.["@popuri/kit"];
    if (typeof spec !== "string" || !spec.startsWith("file:")) continue;
    const rel = path.relative(path.dirname(file), dest).split(path.sep).join("/");
    json[field]["@popuri/kit"] = `file:${rel}`;
    fs.writeFileSync(file, JSON.stringify(json, null, 2) + "\n");
    console.log(`${path.relative(appRoot, file)}: @popuri/kit -> file:${rel}`);
    changed++;
  }
}
if (!changed) console.log("no package.json depends on @popuri/kit: nothing rewritten");
