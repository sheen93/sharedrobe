/**
 * Pure Outfit Roulette Engine for ShareDrobe.
 * Assembles cohesive 1-5 piece outfits from personal or circle garments
 * while respecting locked slots, availability, and duplicate prevention.
 */

export interface RouletteGarment {
  id: string;
  title: string;
  category: string;
  image_url: string;
  tags?: string[];
  status?: string;
  detected_color?: string | null;
  owner_id?: string;
  ownerName?: string;
}

export interface RouletteOptions {
  lockedIds?: string[];
  excludeSignature?: string;
}

const MAX_ROULETTE_PIECES = 5;

function normalizeCategory(category?: string | null): string {
  return (category || "").trim().toLowerCase();
}

function pickRandom<T>(pool: T[], rng: () => number): T | undefined {
  if (pool.length === 0) return undefined;
  const idx = Math.min(pool.length - 1, Math.floor(rng() * pool.length));
  return pool[idx];
}

export function getOutfitSignature(pieces: Array<{ id: string }>): string {
  return [...pieces]
    .map((p) => p.id)
    .sort()
    .join("|");
}

function assembleCandidate(
  pool: RouletteGarment[],
  lockedPieces: RouletteGarment[],
  rng: () => number
): RouletteGarment[] {
  const result: RouletteGarment[] = [];
  const usedIds = new Set<string>();
  const usedCategories = new Set<string>();

  for (const locked of lockedPieces) {
    if (result.length >= MAX_ROULETTE_PIECES) break;
    if (!usedIds.has(locked.id)) {
      result.push(locked);
      usedIds.add(locked.id);
      usedCategories.add(normalizeCategory(locked.category));
    }
  }

  const byCategory = (cat: string) =>
    pool.filter(
      (item) => normalizeCategory(item.category) === cat && !usedIds.has(item.id)
    );

  const dresses = byCategory("dresses");
  const tops = byCategory("tops");
  const bottoms = byCategory("bottoms");

  const hasDress = usedCategories.has("dresses");
  const hasTop = usedCategories.has("tops");
  const hasBottom = usedCategories.has("bottoms");

  // 1. Base silhouette: Dress OR Top + Bottom
  if (!hasDress && !hasTop && !hasBottom) {
    const useDress =
      dresses.length > 0 &&
      (tops.length === 0 || bottoms.length === 0 || rng() < 0.35);

    if (useDress) {
      const picked = pickRandom(dresses, rng);
      if (picked && result.length < MAX_ROULETTE_PIECES) {
        result.push(picked);
        usedIds.add(picked.id);
      }
    } else {
      const pickedTop = pickRandom(tops, rng);
      if (pickedTop && result.length < MAX_ROULETTE_PIECES) {
        result.push(pickedTop);
        usedIds.add(pickedTop.id);
      }
      const pickedBottom = pickRandom(bottoms, rng);
      if (pickedBottom && result.length < MAX_ROULETTE_PIECES) {
        result.push(pickedBottom);
        usedIds.add(pickedBottom.id);
      }
    }
  } else if (!hasDress) {
    if (hasTop && !hasBottom) {
      const pickedBottom = pickRandom(bottoms, rng);
      if (pickedBottom && result.length < MAX_ROULETTE_PIECES) {
        result.push(pickedBottom);
        usedIds.add(pickedBottom.id);
      }
    } else if (hasBottom && !hasTop) {
      const pickedTop = pickRandom(tops, rng);
      if (pickedTop && result.length < MAX_ROULETTE_PIECES) {
        result.push(pickedTop);
        usedIds.add(pickedTop.id);
      }
    }
  }

  // 2. Optional finishing layers: Outerwear, Shoes, Bags/Accessories
  if (!usedCategories.has("outerwear") && result.length < MAX_ROULETTE_PIECES) {
    const outerwear = byCategory("outerwear");
    if (outerwear.length > 0 && (result.length < 2 || rng() < 0.65)) {
      const picked = pickRandom(outerwear, rng);
      if (picked) {
        result.push(picked);
        usedIds.add(picked.id);
      }
    }
  }

  if (!usedCategories.has("shoes") && result.length < MAX_ROULETTE_PIECES) {
    const shoes = byCategory("shoes");
    if (shoes.length > 0) {
      const picked = pickRandom(shoes, rng);
      if (picked) {
        result.push(picked);
        usedIds.add(picked.id);
      }
    }
  }

  if (
    !usedCategories.has("bags") &&
    !usedCategories.has("accessories") &&
    result.length < MAX_ROULETTE_PIECES
  ) {
    const extras = [...byCategory("bags"), ...byCategory("accessories")];
    if (extras.length > 0 && (result.length < 3 || rng() < 0.7)) {
      const picked = pickRandom(extras, rng);
      if (picked) {
        result.push(picked);
        usedIds.add(picked.id);
      }
    }
  }

  // 3. Fallback if closet has unconventional categories (e.g. only Accessories/Bags/Shoes)
  if (result.length < Math.min(2, pool.length)) {
    const remaining = pool.filter((item) => !usedIds.has(item.id));
    while (result.length < Math.min(3, pool.length) && remaining.length > 0) {
      const idx = Math.floor(rng() * remaining.length);
      const [picked] = remaining.splice(idx, 1);
      if (picked) {
        result.push(picked);
        usedIds.add(picked.id);
      }
    }
  }

  return result.slice(0, MAX_ROULETTE_PIECES);
}

/**
 * Generates an editorial outfit combination prioritizing Available pieces
 * and preserving locked garment slots.
 */
export function generateRouletteOutfit(
  items: RouletteGarment[],
  options: RouletteOptions = {},
  rng: () => number = Math.random
): RouletteGarment[] {
  if (!Array.isArray(items) || items.length === 0) {
    return [];
  }

  const availablePool = items.filter(
    (item) => !item.status || item.status === "Available"
  );
  const pool = availablePool.length > 0 ? availablePool : items;

  const lockedIdSet = new Set(options.lockedIds ?? []);
  const lockedPieces = items.filter((item) => lockedIdSet.has(item.id));

  let candidate = assembleCandidate(pool, lockedPieces, rng);
  if (!options.excludeSignature || pool.length <= 1) {
    return candidate;
  }

  for (let attempt = 0; attempt < 6; attempt++) {
    if (getOutfitSignature(candidate) !== options.excludeSignature) {
      return candidate;
    }
    candidate = assembleCandidate(pool, lockedPieces, rng);
  }

  return candidate;
}
