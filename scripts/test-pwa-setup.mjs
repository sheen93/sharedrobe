#!/usr/bin/env node

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

console.log("==================================================");
console.log("  QA: Production Vercel PWA & Proxy Verification");
console.log("==================================================");

// 1. Single-source manifest & no duplicate manifests
assert.equal(fs.existsSync(path.join(root, "public/manifest.json")), false, "Duplicate public/manifest.json must not exist");
assert.equal(fs.existsSync(path.join(root, "src/app/manifest.ts")), false, "Duplicate src/app/manifest.ts must not exist");
const manifest = JSON.parse(read("public/manifest.webmanifest"));
assert.equal(manifest.id, "/", "manifest.id must be /");
assert.equal(manifest.name, "ShareDrobe", "manifest.name must be ShareDrobe");
assert.equal(manifest.start_url, "/", "manifest.start_url must be /");
assert.equal(manifest.scope, "/", "manifest.scope must be /");
assert.equal(manifest.display, "standalone", "manifest.display must be standalone");
assert.equal(manifest.background_color, "#FAF7F2", "manifest.background_color must match #FAF7F2");
assert.equal(manifest.theme_color, "#FAF7F2", "manifest.theme_color must match #FAF7F2");

const iconEntries = manifest.icons || [];
assert.ok(iconEntries.some((i) => i.src === "/icons/icon-192.png" && i.sizes === "192x192" && i.purpose === "any"), "Manifest must include 192x192 any icon");
assert.ok(iconEntries.some((i) => i.src === "/icons/icon-512.png" && i.sizes === "512x512" && i.purpose === "any"), "Manifest must include 512x512 any icon");
assert.ok(iconEntries.some((i) => i.src === "/icons/icon-maskable-512.png" && i.sizes === "512x512" && i.purpose === "maskable"), "Manifest must include 512x512 maskable icon");
console.log("  ✅ [PASS] 1: Single-source public/manifest.webmanifest validated");

// 2. Opaque brand PNG icon verification
const iconChecks = [
  { file: "public/icons/icon-192.png", width: 192, height: 192, requireOpaqueRgb: false },
  { file: "public/icons/icon-512.png", width: 512, height: 512, requireOpaqueRgb: false },
  { file: "public/icons/icon-maskable-512.png", width: 512, height: 512, requireOpaqueRgb: true },
  { file: "public/icons/apple-touch-icon.png", width: 180, height: 180, requireOpaqueRgb: true },
];
for (const check of iconChecks) {
  const fullPath = path.join(root, check.file);
  assert.ok(fs.existsSync(fullPath), `Missing icon file: ${check.file}`);
  const bytes = fs.readFileSync(fullPath);
  assert.ok(bytes.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])), `${check.file} must have valid PNG magic header`);
  assert.equal(bytes.readUInt32BE(16), check.width, `${check.file} width must be ${check.width}`);
  assert.equal(bytes.readUInt32BE(20), check.height, `${check.file} height must be ${check.height}`);
  if (check.requireOpaqueRgb) {
    assert.equal(bytes[25], 2, `${check.file} must use colorType=2 opaque RGB (no alpha transparency)`);
  }
}
console.log("  ✅ [PASS] 2: All 4 public/icons/*.png verified with dimensions and opaque maskable/Apple RGB encoding");

// 3. Service Worker auth-safety & deterministic Vercel update behavior
const sw = read("public/sw.js");
assert.ok(sw.includes("const CACHE_VERSION ="), "sw.js must declare deterministic CACHE_VERSION");
const installBlockMatch = sw.match(/addEventListener\(\s*["']install["'][\s\S]*?\}\s*\);/);
assert.ok(installBlockMatch && !installBlockMatch[0].includes("skipWaiting"), "sw.js must NOT call self.skipWaiting() unconditionally inside install");
assert.ok(sw.includes("SKIP_WAITING") && sw.includes("self.skipWaiting()"), "sw.js must call self.skipWaiting() on SKIP_WAITING message");
assert.ok(sw.includes("self.clients.claim()"), "sw.js must claim clients on activate");
assert.ok(
  sw.includes('request.method !== "GET"') &&
    sw.includes("Next-Action") &&
    sw.includes('"/api/"') &&
    sw.includes('"/auth/"') &&
    sw.includes('"/_next/"') &&
    sw.includes("url.origin !== self.location.origin"),
  "sw.js must bypass non-GET, Next-Action, cross-origin, /api/, /auth/, and /_next/ requests"
);
assert.ok(sw.includes('request.mode === "navigate"') && sw.includes('"/offline"'), "sw.js must use Network-Only with /offline fallback on navigations");
assert.ok(fs.existsSync(path.join(root, "src/app/offline/page.tsx")), "src/app/offline/page.tsx must exist");
const offlinePage = read("src/app/offline/page.tsx");
assert.ok(!offlinePage.includes("supabase") && offlinePage.includes("Try Again"), "Offline page must avoid Supabase Auth and include Try Again button");
console.log("  ✅ [PASS] 3: Auth-safe sw.js, SKIP_WAITING update cycle & zero-auth /offline route verified");

// 4. Next.js & Vercel Edge HTTP Headers
const nextConfig = read("next.config.ts");
const vercelJson = JSON.parse(read("vercel.json"));
for (const cfgSource of [nextConfig, JSON.stringify(vercelJson)]) {
  assert.ok(cfgSource.includes("no-cache, no-store, must-revalidate"), "Headers must set no-cache, no-store, must-revalidate on /sw.js");
  assert.ok(cfgSource.includes("Service-Worker-Allowed"), "Headers must set Service-Worker-Allowed: /");
  assert.ok(cfgSource.includes("camera=(self)"), "Headers must set Permissions-Policy: camera=(self)");
  assert.ok(cfgSource.includes("public, max-age=31536000, immutable"), "Headers must set immutable long cache on /icons/*");
}
assert.ok(vercelJson.headers.some((h) => h.source === "/sw.js"), "vercel.json must declare /sw.js headers");
assert.ok(vercelJson.headers.some((h) => h.source === "/manifest.webmanifest"), "vercel.json must declare /manifest.webmanifest headers");
console.log("  ✅ [PASS] 4: next.config.ts & vercel.json HTTP headers verified");

// 5. Proxy public bypass allowlist
const proxyRoot = read("src/proxy.ts");
const proxySupa = read("src/utils/supabase/proxy.ts");
for (const entry of ["manifest.webmanifest", "sw.js", "offline", "icons"]) {
  assert.ok(proxyRoot.includes(entry), `src/proxy.ts matcher must bypass ${entry}`);
  assert.ok(proxySupa.includes(entry), `src/utils/supabase/proxy.ts allowlist must include ${entry}`);
}
assert.ok(proxySupa.includes("sanitizeInternalRedirectPath") && proxySupa.includes("/login"), "Protected auth redirect logic must remain intact");
console.log("  ✅ [PASS] 5: Auth proxy allowlist for public PWA endpoints & protected routes verified");

// 6. Hook & Install UX wiring + clean consolidated components
const hookSource = read("src/hooks/usePwaInstall.ts");
const managerSource = read("src/components/PwaManager.tsx");
const sheetSource = read("src/components/InstallPwaSheet.tsx");
const layoutSource = read("src/app/layout.tsx");
const profileSource = read("src/app/profile/ProfileClient.tsx");

assert.ok(
  hookSource.includes("isStandalone") &&
    hookSource.includes("canPromptInstall") &&
    hookSource.includes("isIosSafari") &&
    hookSource.includes("isInAppBrowser") &&
    hookSource.includes("hasUpdate") &&
    hookSource.includes("applyUpdate") &&
    hookSource.includes("sharedrobe:pwa-banner-dismissed-at"),
  "usePwaInstall hook must expose unified install & update states"
);
assert.ok(managerSource.includes('import("@/components/InstallPwaSheet")') && managerSource.includes("Refresh"), "PwaManager must lazily load InstallPwaSheet and show update Refresh toast");
assert.ok(sheetSource.includes('role="dialog"') && sheetSource.includes("Copy App Link") && sheetSource.includes("Add to Home Screen"), "InstallPwaSheet must handle iOS Safari & in-app browser instructions");
assert.ok(layoutSource.includes("<PwaManager") && layoutSource.includes("/manifest.webmanifest"), "layout.tsx must mount <PwaManager /> and link /manifest.webmanifest");
assert.ok(profileSource.includes("ShareDrobe Mobile App") && profileSource.includes("Installed on Device"), "ProfileClient must include ShareDrobe Mobile App card");
assert.equal(fs.existsSync(path.join(root, "src/components/PwaRegistrar.tsx")), false, "Superseded PwaRegistrar.tsx must be deleted");
assert.equal(fs.existsSync(path.join(root, "src/components/InstallPwaPrompt.tsx")), false, "Superseded InstallPwaPrompt.tsx must be deleted");
console.log("  ✅ [PASS] 6: usePwaInstall, PwaManager, lazy InstallPwaSheet & Profile integration verified");

console.log("==================================================");
console.log("🎉 All 6 Vercel PWA Verification Checks PASSED!");
console.log("==================================================");
