#!/usr/bin/env node

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

function hexToRgb(hex) {
  const clean = hex.replace("#", "");
  assert.equal(clean.length, 6, `Invalid hex color: ${hex}`);
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function relativeLuminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fg, bg) {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

console.log("==================================================");
console.log("  QA: Phase 12 Multi-Theme & Zero-Black/Purple");
console.log("==================================================");

// 1. Validate 5 themes in src/utils/themes.ts and matching CSS blocks in src/app/globals.css
const themesSrc = read("src/utils/themes.ts");
const globalsCss = read("src/app/globals.css");

const expectedThemes = [
  {
    id: "botanical",
    canvas: "#FAF7F2",
    ink: "#182C26",
    inkMuted: "#5A6B65",
    primary: "#1F4037",
    primaryFg: "#FFFFFF",
    accentSoft: "#FCECE6",
    accentFg: "#9E4120",
    success: "#256F4F",
    successSoft: "#E7F4EE",
  },
  {
    id: "espresso",
    canvas: "#FBF6F0",
    ink: "#2A1B16",
    inkMuted: "#735F58",
    primary: "#3D2720",
    primaryFg: "#FFFFFF",
    accentSoft: "#FDECEF",
    accentFg: "#A63346",
    success: "#2F6B4C",
    successSoft: "#E8F3EC",
  },
  {
    id: "amalfi",
    canvas: "#F8FAFB",
    ink: "#112F38",
    inkMuted: "#536971",
    primary: "#154C5C",
    primaryFg: "#FFFFFF",
    accentSoft: "#FDEEE9",
    accentFg: "#B04425",
    success: "#206E5D",
    successSoft: "#E6F4F0",
  },
  {
    id: "matcha",
    canvas: "#F7F9F4",
    ink: "#22301E",
    inkMuted: "#586754",
    primary: "#354A2F",
    primaryFg: "#FFFFFF",
    accentSoft: "#FDEFE8",
    accentFg: "#A84D2B",
    success: "#2E6D44",
    successSoft: "#E8F4EC",
  },
  {
    id: "riviera",
    canvas: "#FCFBF7",
    ink: "#142038",
    inkMuted: "#58657A",
    primary: "#1D2A44",
    primaryFg: "#FFFFFF",
    accentSoft: "#FDF0EA",
    accentFg: "#AB421F",
    success: "#246D52",
    successSoft: "#E7F4EF",
  },
];

for (const t of expectedThemes) {
  assert.ok(themesSrc.includes(`id: "${t.id}"`), `themes.ts missing ${t.id}`);
  assert.ok(
    globalsCss.includes(`[data-theme="${t.id}"]`),
    `globals.css missing [data-theme="${t.id}"]`
  );
  assert.ok(
    globalsCss.includes(t.canvas) && globalsCss.includes(t.primary),
    `globals.css missing hex tokens for ${t.id}`
  );
}
console.log("  ✅ [PASS] 1: All 5 themes registered in themes.ts & globals.css");

// 2. Verify WCAG AA contrast (>= 4.5:1) across all 5 palettes
for (const t of expectedThemes) {
  const inkRatio = contrastRatio(t.ink, t.canvas);
  const mutedRatio = contrastRatio(t.inkMuted, t.canvas);
  const primaryRatio = contrastRatio(t.primaryFg, t.primary);
  const accentRatio = contrastRatio(t.accentFg, t.accentSoft);
  const successRatio = contrastRatio(t.success, t.successSoft);
  const accentCanvasRatio = contrastRatio(t.accentFg, t.canvas);
  const whiteOnAccentFgRatio = contrastRatio("#FFFFFF", t.accentFg);
  assert.ok(inkRatio >= 4.5, `${t.id} ink/canvas contrast too low: ${inkRatio.toFixed(2)}`);
  assert.ok(mutedRatio >= 4.5, `${t.id} inkMuted/canvas contrast too low: ${mutedRatio.toFixed(2)}`);
  assert.ok(primaryRatio >= 4.5, `${t.id} primaryFg/primary contrast too low: ${primaryRatio.toFixed(2)}`);
  assert.ok(accentRatio >= 4.5, `${t.id} accentFg/accentSoft contrast too low: ${accentRatio.toFixed(2)}`);
  assert.ok(successRatio >= 4.5, `${t.id} success/successSoft contrast too low: ${successRatio.toFixed(2)}`);
  assert.ok(accentCanvasRatio >= 4.5, `${t.id} accentFg/canvas contrast too low: ${accentCanvasRatio.toFixed(2)}`);
  assert.ok(whiteOnAccentFgRatio >= 4.5, `${t.id} white/accentFg contrast too low: ${whiteOnAccentFgRatio.toFixed(2)}`);
}
console.log("  ✅ [PASS] 2: WCAG AA (>= 4.5:1) contrast verified across all 5 themes");

// 3. Zero pure black & zero purple/violet/indigo across src/ UI files
function walkFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else if (/\.(ts|tsx|css)$/.test(entry.name)) out.push(full);
  }
  return out;
}

const forbiddenRe =
  /(bg-black|text-black|border-black|from-black|to-black|via-black|bg-neutral-9|bg-zinc-9|bg-slate-9|purple-|violet-|indigo-|fuchsia-|#000000|#000\b|#111111|#111\b|#17141a|#7c5cfa|#7c3aed|#6d28d9|#8b5cf6|#9683b8|#a855f7|#9333ea)/i;

for (const file of walkFiles(path.join(root, "src"))) {
  const rel = path.relative(root, file);
  if (rel === "src/utils/garment-filters.ts" || rel === "src/utils/color-thief.ts") {
    continue;
  }
  const content = fs.readFileSync(file, "utf8");
  assert.equal(
    forbiddenRe.test(content),
    false,
    `Forbidden black/purple token found in ${rel}`
  );
}
console.log("  ✅ [PASS] 3: Zero black & zero purple tokens across src/ UI & theme files");

// 4. Pre-paint zero-FOUC script & ThemeSwitcher integration
const layoutSrc = read("src/app/layout.tsx");
const profileSrc = read("src/app/profile/ProfileClient.tsx");
const loginSrc = read("src/app/login/LoginClient.tsx");
const switcherSrc = read("src/components/ThemeSwitcher.tsx");

assert.ok(
  layoutSrc.includes("suppressHydrationWarning") &&
    layoutSrc.includes("sharedrobe:theme") &&
    layoutSrc.includes("document.documentElement.dataset.theme"),
  "layout.tsx must inject zero-FOUC theme boot script"
);
assert.ok(
  switcherSrc.includes("useTheme") && switcherSrc.includes("App Theme"),
  "ThemeSwitcher.tsx must use useTheme hook"
);
assert.ok(
  profileSrc.includes("<ThemeSwitcher") && loginSrc.includes("<ThemeSwitcher"),
  "ThemeSwitcher must be mounted in ProfileClient.tsx and LoginClient.tsx"
);
console.log("  ✅ [PASS] 4: Zero-FOUC layout boot script & ThemeSwitcher integration verified");
