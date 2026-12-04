#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const pkgPath = path.join(rootDir, "package.json");
const swPath = path.join(rootDir, "public/sw.js");

if (!fs.existsSync(swPath)) {
  process.exit(0);
}

const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
const gitSha = (process.env.VERCEL_GIT_COMMIT_SHA || "").trim().slice(0, 8);
const targetVersion = gitSha || pkg.version || "0.1.0";

const currentSw = fs.readFileSync(swPath, "utf8");
const updatedSw = currentSw.replace(
  /const CACHE_VERSION = "[^"]+";/,
  `const CACHE_VERSION = "${targetVersion}";`
);

if (updatedSw !== currentSw) {
  fs.writeFileSync(swPath, updatedSw, "utf8");
  console.log(`[stampSwVersion] Updated public/sw.js CACHE_VERSION to ${targetVersion}`);
} else {
  console.log(`[stampSwVersion] public/sw.js CACHE_VERSION already at ${targetVersion}`);
}
