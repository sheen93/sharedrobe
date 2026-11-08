/**
 * Color Thief & Stitch Palette Mapper
 * Extracts dominant color from image files or canvas elements,
 * and maps RGB/hex values to Google Stitch tokens and standard wardrobe color families.
 */

export interface ColorExtractionResult {
  hex: string;
  rgb: [number, number, number];
  colorFamily: string;
  tokenName: string;
}

export interface ColorTokenDefinition {
  name: string;
  family: string;
  hex: string;
  rgb: [number, number, number];
}

export const STITCH_COLOR_TOKENS: ColorTokenDefinition[] = [
  { name: "French Navy", family: "blue", hex: "#1D2A44", rgb: [29, 42, 68] },
  { name: "Midnight Slate", family: "black", hex: "#121926", rgb: [18, 25, 38] },
  { name: "Buttercream", family: "neutral", hex: "#FCFBF7", rgb: [252, 251, 247] },
  { name: "Chalk", family: "white", hex: "#F0EFE9", rgb: [240, 239, 233] },
  { name: "Dusty Lilac", family: "purple", hex: "#9683B8", rgb: [150, 131, 184] },
  { name: "Terracotta", family: "red", hex: "#E07A5F", rgb: [224, 122, 95] },
  { name: "Sage Green", family: "green", hex: "#81B29A", rgb: [129, 178, 154] },
  { name: "Sunflower", family: "yellow", hex: "#F4A261", rgb: [244, 162, 97] },
  { name: "Mocha", family: "brown", hex: "#6F4E37", rgb: [111, 78, 55] },
  { name: "Rose", family: "pink", hex: "#E898AC", rgb: [232, 152, 172] },
  { name: "Charcoal", family: "grey", hex: "#4A5568", rgb: [74, 85, 104] },
  { name: "Classic Blue", family: "blue", hex: "#2563EB", rgb: [37, 99, 235] },
  { name: "Emerald", family: "green", hex: "#059669", rgb: [5, 150, 105] },
  { name: "Crimson", family: "red", hex: "#DC2626", rgb: [220, 38, 38] },
];

/**
 * Calculates Euclidean distance between two RGB colors.
 */
function colorDistance(
  rgb1: [number, number, number],
  rgb2: [number, number, number]
): number {
  const dr = rgb1[0] - rgb2[0];
  const dg = rgb1[1] - rgb2[1];
  const db = rgb1[2] - rgb2[2];
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

/**
 * Maps any RGB triplet to the closest Stitch token and wardrobe color family.
 */
export function mapRgbToColorFamily(
  r: number,
  g: number,
  b: number
): { colorFamily: string; tokenName: string } {
  let closest = STITCH_COLOR_TOKENS[0];
  let minDistance = Infinity;

  for (const token of STITCH_COLOR_TOKENS) {
    const dist = colorDistance([r, g, b], token.rgb);
    if (dist < minDistance) {
      minDistance = dist;
      closest = token;
    }
  }

  return {
    colorFamily: closest.family,
    tokenName: closest.name,
  };
}

/**
 * Converts RGB numbers to #RRGGBB hex string.
 */
export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

/**
 * Extracts dominant color from an image File, Blob, or URL string using HTML5 Canvas.
 * Operates client-side with zero external dependencies.
 */
export async function extractDominantColor(
  source: File | Blob | string
): Promise<ColorExtractionResult> {
  if (typeof window === "undefined") {
    return {
      hex: "#1D2A44",
      rgb: [29, 42, 68],
      colorFamily: "blue",
      tokenName: "French Navy",
    };
  }

  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";

    let objectUrl: string | null = null;
    if (typeof source === "string") {
      img.src = source;
    } else {
      objectUrl = URL.createObjectURL(source);
      img.src = objectUrl;
    }

    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) {
          throw new Error("Canvas 2D context unavailable");
        }

        // Downsample to 64x64 for instant client-side performance
        const sampleSize = 64;
        canvas.width = sampleSize;
        canvas.height = sampleSize;
        ctx.drawImage(img, 0, 0, sampleSize, sampleSize);

        const imgData = ctx.getImageData(0, 0, sampleSize, sampleSize).data;
        const colorBuckets = new Map<string, { count: number; r: number; g: number; b: number }>();

        // Sample pixels with bucket quantization (step size 16)
        for (let i = 0; i < imgData.length; i += 4) {
          const a = imgData[i + 3];
          if (a < 128) continue; // ignore transparent pixels

          const r = imgData[i];
          const g = imgData[i + 1];
          const b = imgData[i + 2];

          // Skip pure white or pure black backgrounds
          if (r > 248 && g > 248 && b > 248) continue;
          if (r < 8 && g < 8 && b < 8) continue;

          // Quantize to 16-level buckets
          const qr = Math.round(r / 16) * 16;
          const qg = Math.round(g / 16) * 16;
          const qb = Math.round(b / 16) * 16;
          const key = `${qr},${qg},${qb}`;

          const existing = colorBuckets.get(key);
          if (existing) {
            existing.count++;
            existing.r += r;
            existing.g += g;
            existing.b += b;
          } else {
            colorBuckets.set(key, { count: 1, r, g, b });
          }
        }

        let dominantBucket = { count: 0, r: 29, g: 42, b: 68 };
        for (const bucket of colorBuckets.values()) {
          if (bucket.count > dominantBucket.count) {
            dominantBucket = bucket;
          }
        }

        const count = Math.max(1, dominantBucket.count);
        const avgR = Math.round(dominantBucket.r / count);
        const avgG = Math.round(dominantBucket.g / count);
        const avgB = Math.round(dominantBucket.b / count);

        const hex = rgbToHex(avgR, avgG, avgB);
        const { colorFamily, tokenName } = mapRgbToColorFamily(avgR, avgG, avgB);

        if (objectUrl) URL.revokeObjectURL(objectUrl);

        resolve({
          hex,
          rgb: [avgR, avgG, avgB],
          colorFamily,
          tokenName,
        });
      } catch {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        // Resilient fallback to French Navy
        resolve({
          hex: "#1D2A44",
          rgb: [29, 42, 68],
          colorFamily: "blue",
          tokenName: "French Navy",
        });
      }
    };

    img.onerror = () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      resolve({
        hex: "#1D2A44",
        rgb: [29, 42, 68],
        colorFamily: "blue",
        tokenName: "French Navy",
      });
    };
  });
}
