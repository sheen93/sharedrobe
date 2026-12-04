#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const OUT_DIR = path.resolve(process.cwd(), "public/icons");

// Botanical Atelier Default Palette from src/utils/themes.ts (zero black, zero purple)
const INK = [0x1f, 0x40, 0x37]; // Deep Pine Primary
const INK_SOFT = [0x17, 0x32, 0x2b]; // Deep Pine Hover elevation
const VIOLET = [0xc8, 0x5a, 0x32]; // Warm Terracotta Accent
const VIOLET_SOFT = [0xfc, 0xec, 0xe6]; // Soft Terracotta Tint
const IVORY = [0xfa, 0xf7, 0xf2]; // Warm Silk Ivory

// Build CRC32 lookup table for valid PNG chunks
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  const crcVal = crc32(Buffer.concat([typeBuf, data]));
  crcBuf.writeUInt32BE(crcVal, 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodeOpaqueRgbPng(width, height, rgbPixels) {
  // colorType = 2 (RGB, strictly opaque — no alpha channel)
  const stride = width * 3 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0; // filter type 0 (None)
    rgbPixels.copy(raw, y * stride + 1, y * width * 3, (y + 1) * width * 3);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB color type (opaque)
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", compressed),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function distToArc(px, py, cx, cy, r, a0, a1) {
  const angle = Math.atan2(py - cy, px - cx);
  // Check distance to closest point along arc [a0, a1]
  let best = Math.min(
    Math.hypot(px - (cx + r * Math.cos(a0)), py - (cy + r * Math.sin(a0))),
    Math.hypot(px - (cx + r * Math.cos(a1)), py - (cy + r * Math.sin(a1)))
  );
  // Normalize angle to test membership in [a0, a1]
  for (let shift = -2 * Math.PI; shift <= 2 * Math.PI; shift += 2 * Math.PI) {
    const a = angle + shift;
    if (a >= a0 && a <= a1) {
      best = Math.min(best, Math.abs(Math.hypot(px - cx, py - cy) - r));
    }
  }
  return best;
}

function blendColor(base, overlay, alpha) {
  const a = Math.max(0, Math.min(1, alpha));
  return [
    Math.round(base[0] * (1 - a) + overlay[0] * a),
    Math.round(base[1] * (1 - a) + overlay[1] * a),
    Math.round(base[2] * (1 - a) + overlay[2] * a),
  ];
}

function renderShareDrobeIcon(size, safeScale) {
  const buf = Buffer.alloc(size * size * 3);
  const half = size / 2;
  const iconRadius = half * safeScale;
  const aa = 1.5 / size; // smooth normalized antialiasing step

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Normalized coordinates centered at (0, 0) where [-1, 1] fits safeScale
      const u = (x + 0.5 - half) / iconRadius;
      const v = (y + 0.5 - half) / iconRadius;

      // Subtle diagonal Obsidian editorial gradient
      const bgT = Math.max(0, Math.min(1, (x + y) / (2 * size)));
      let rgb = blendColor(INK, INK_SOFT, bgT * 0.65);

      // Ambient Violet halo behind centerpiece
      const glowDist = Math.hypot(u, v + 0.05);
      if (glowDist < 0.95) {
        rgb = blendColor(rgb, VIOLET, Math.pow(1 - glowDist / 0.95, 2) * 0.28);
      }

      // Inner rounded Atelier card tile on standard non-maskable icons (subtle border frame)
      if (safeScale > 0.72) {
        const boxEdge = Math.max(Math.abs(u) - 0.86, Math.abs(v) - 0.86);
        const corner =
          Math.hypot(Math.max(Math.abs(u) - 0.64, 0), Math.max(Math.abs(v) - 0.64, 0)) - 0.22;
        const borderDist = Math.abs(Math.max(boxEdge, corner));
        if (borderDist < 0.03) {
          rgb = blendColor(rgb, VIOLET, (1 - borderDist / 0.03) * 0.45);
        }
      }

      // Crisp Geometric Cloth Hanger Mark (centered inside safe area)
      const stroke = 0.068;
      const hookArc = distToArc(u, v, 0.0, -0.34, 0.145, -Math.PI, 0.12);
      const hookStem = distToSegment(u, v, 0.0, -0.2, 0.0, -0.1);
      const shoulderL = distToSegment(u, v, 0.0, -0.1, -0.56, 0.26);
      const shoulderR = distToSegment(u, v, 0.0, -0.1, 0.56, 0.26);
      const barBottom = distToSegment(u, v, -0.56, 0.26, 0.56, 0.26);

      const hangerDist = Math.min(hookArc, hookStem, shoulderL, shoulderR, barBottom);
      const hangerAlpha = Math.max(
        0,
        Math.min(1, (stroke - hangerDist) / (aa * 1.8) + 0.5)
      );
      if (hangerAlpha > 0) {
        rgb = blendColor(rgb, IVORY, hangerAlpha);
      }

      // Signature Atelier Violet sparkle diamond nested inside the hanger triangle
      const diamondDist = Math.abs(u) / 0.13 + Math.abs(v - 0.09) / 0.13;
      const sparkAlpha = Math.max(
        0,
        Math.min(1, (1 - diamondDist) / (aa * 8) + 0.5)
      );
      if (sparkAlpha > 0) {
        const sparkColor = blendColor(VIOLET, VIOLET_SOFT, 0.35);
        rgb = blendColor(rgb, sparkColor, sparkAlpha);
      }

      const idx = (y * size + x) * 3;
      buf[idx] = rgb[0];
      buf[idx + 1] = rgb[1];
      buf[idx + 2] = rgb[2];
    }
  }

  return encodeOpaqueRgbPng(size, size, buf);
}

fs.mkdirSync(OUT_DIR, { recursive: true });

const specs = [
  { file: "icon-192.png", size: 192, safeScale: 0.78 },
  { file: "icon-512.png", size: 512, safeScale: 0.78 },
  // Maskable icons stay comfortably inside >=20% safe zone (center 60% radius)
  { file: "icon-maskable-512.png", size: 512, safeScale: 0.56 },
  { file: "apple-touch-icon.png", size: 180, safeScale: 0.76 },
];

for (const spec of specs) {
  const png = renderShareDrobeIcon(spec.size, spec.safeScale);
  const dest = path.join(OUT_DIR, spec.file);
  fs.writeFileSync(dest, png);
  console.log(`Generated ${path.relative(process.cwd(), dest)} (${spec.size}x${spec.size}, ${png.length}B, opaque RGB)`);
}
