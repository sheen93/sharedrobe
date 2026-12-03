"use client";

import Image from "next/image";
import { cn } from "@/utils/cn";

export type GarmentImageVariant = "grid2" | "grid3" | "avatar" | "hero";

export interface GarmentImageProps {
  src: string;
  alt: string;
  variant: GarmentImageVariant;
  priority?: boolean;
  className?: string;
  sizes?: string;
}

const SIZES_MAP: Record<GarmentImageVariant, string> = {
  grid2: "(max-width: 640px) 48vw, 210px",
  grid3: "(max-width: 640px) 32vw, 140px",
  avatar: "64px",
  hero: "(max-width: 640px) 100vw, 448px",
};

// Tiny SVG shimmer/ivory gradient matching #FAF7F2 / #EAE3D8 Neon Atelier surfaces (zero CLS)
const SHIMMER_BLUR_DATA_URL =
  "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iOCIgaGVpZ2h0PSI4IiB2aWV3Qm94PSIwIDAgOCA4IiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjxyZWN0IHdpZHRoPSI4IiBoZWlnaHQ9IjgiIGZpbGw9IiNGMkVERTUiLz48L3N2Zz4=";

function isSupabaseOrLocalUrl(src: string): boolean {
  if (src.startsWith("/")) return true;
  try {
    const parsed = new URL(src);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname.endsWith(".supabase.co") &&
      (parsed.pathname.startsWith("/storage/v1/object/public/") ||
        parsed.pathname.startsWith("/storage/v1/object/sign/"))
    );
  } catch {
    return false;
  }
}

/**
 * Optimized garment photography renderer built on `next/image`.
 * - Enforces variant-specific responsive `sizes` so mobile downloads 140px-420px AVIF/WebP thumbnails.
 * - Uses Next.js 16 `preload` on LCP hero images and `loading="eager"` + `fetchPriority="high"` on fold cards.
 * - Safely bypasses optimizer for `blob:` / `data:` local previews and unexpected third-party hosts.
 */
export default function GarmentImage({
  src,
  alt,
  variant,
  priority = false,
  className,
  sizes,
}: GarmentImageProps) {
  if (!src) {
    return (
      <div
        aria-hidden="true"
        className={cn("h-full w-full bg-surface-subtle", className)}
      />
    );
  }

  if (src.startsWith("blob:") || src.startsWith("data:")) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={src}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        className={cn("h-full w-full object-cover", className)}
      />
    );
  }

  const optimizable = isSupabaseOrLocalUrl(src);
  const resolvedSizes = sizes ?? SIZES_MAP[variant];
  const mergedClassName = cn("object-cover", className);

  if (priority && variant === "hero") {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        sizes={resolvedSizes}
        preload
        quality={80}
        placeholder="blur"
        blurDataURL={SHIMMER_BLUR_DATA_URL}
        unoptimized={!optimizable}
        className={mergedClassName}
      />
    );
  }

  if (priority) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        sizes={resolvedSizes}
        loading="eager"
        fetchPriority="high"
        decoding="async"
        quality={75}
        placeholder="blur"
        blurDataURL={SHIMMER_BLUR_DATA_URL}
        unoptimized={!optimizable}
        className={mergedClassName}
      />
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={resolvedSizes}
      loading="lazy"
      decoding="async"
      quality={75}
      placeholder="blur"
      blurDataURL={SHIMMER_BLUR_DATA_URL}
      unoptimized={!optimizable}
      className={mergedClassName}
    />
  );
}
