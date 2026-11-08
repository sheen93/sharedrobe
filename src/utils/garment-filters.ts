import type { ItemTag } from "@/app/items/constants";
import { matchesUserSize, type UserSizes } from "@/app/sharedrobe/constants";

export type SortOption =
  | "recent"
  | "title_asc"
  | "title_desc"
  | "category"
  | "color";

export type CategoryFilterOption =
  | "all"
  | "Tops"
  | "Bottoms"
  | "Dresses"
  | "Outerwear"
  | "Shoes"
  | "Bags"
  | "Accessories";

export type ColorFilterOption =
  | "all"
  | "black"
  | "white"
  | "blue"
  | "red"
  | "green"
  | "pink"
  | "yellow"
  | "brown"
  | "neutral"
  | "grey"
  | "purple"
  | "multi";

export type OccasionFilterOption =
  | "all"
  | "formal"
  | "casual"
  | "official"
  | "lounge"
  | "athletic";

export type SeasonFilterOption =
  | "all"
  | "summer"
  | "winter"
  | "spring"
  | "fall";

export type TagFilterOption = "all" | ItemTag;

export type StatusFilterOption = "all" | "available" | "lent_out";

export interface GarmentFilterState {
  sortBy: SortOption;
  category: CategoryFilterOption;
  color: ColorFilterOption;
  occasion: OccasionFilterOption;
  season: SeasonFilterOption;
  tag: TagFilterOption;
  status: StatusFilterOption;
  mySizeOnly?: boolean;
}

export const DEFAULT_GARMENT_FILTERS: GarmentFilterState = {
  sortBy: "recent",
  category: "all",
  color: "all",
  occasion: "all",
  season: "all",
  tag: "all",
  status: "all",
  mySizeOnly: false,
};

export const SORT_LABELS: Record<SortOption, string> = {
  recent: "Recently Added",
  title_asc: "Alphabetical (A - Z)",
  title_desc: "Alphabetical (Z - A)",
  category: "By Garment Type",
  color: "By Color Family",
};

export const CATEGORY_LABELS: Record<CategoryFilterOption, string> = {
  all: "All Types",
  Tops: "Tops 👚",
  Bottoms: "Bottoms 👖",
  Dresses: "Dresses 👗",
  Outerwear: "Outerwear 🧥",
  Shoes: "Shoes 👟",
  Bags: "Bags 👜",
  Accessories: "Accessories 🕶️",
};

export const COLOR_OPTIONS: {
  value: ColorFilterOption;
  label: string;
  dotColor: string;
}[] = [
  { value: "all", label: "All Colors", dotColor: "bg-transparent border border-muted" },
  { value: "black", label: "Black", dotColor: "bg-black" },
  { value: "white", label: "White", dotColor: "bg-white border border-border-strong" },
  { value: "neutral", label: "Beige / Cream", dotColor: "bg-[#F5F2EB] border border-border-strong" },
  { value: "grey", label: "Grey", dotColor: "bg-slate-400" },
  { value: "blue", label: "Blue / Navy", dotColor: "bg-blue-600" },
  { value: "red", label: "Red / Burgundy", dotColor: "bg-rose-600" },
  { value: "green", label: "Green / Olive", dotColor: "bg-emerald-600" },
  { value: "pink", label: "Pink", dotColor: "bg-pink-400" },
  { value: "purple", label: "Purple / Lilac", dotColor: "bg-purple-500" },
  { value: "yellow", label: "Yellow / Gold", dotColor: "bg-amber-400" },
  { value: "brown", label: "Brown / Tan", dotColor: "bg-amber-800" },
  { value: "multi", label: "Multi / Pattern", dotColor: "bg-gradient-to-tr from-rose-400 via-amber-300 to-blue-400" },
];

export const OCCASION_OPTIONS: {
  value: OccasionFilterOption;
  label: string;
  icon: string;
}[] = [
  { value: "all", label: "All Occasions", icon: "✨" },
  { value: "formal", label: "Formal", icon: "🍸" },
  { value: "casual", label: "Casual", icon: "☕" },
  { value: "official", label: "Official / Work", icon: "💼" },
  { value: "lounge", label: "Lounge / Cozy", icon: "🛋️" },
  { value: "athletic", label: "Athletic / Gym", icon: "🏃" },
];

export const SEASON_OPTIONS: {
  value: SeasonFilterOption;
  label: string;
  icon: string;
}[] = [
  { value: "all", label: "All Seasons", icon: "🌍" },
  { value: "summer", label: "Summer", icon: "☀️" },
  { value: "winter", label: "Winter", icon: "❄️" },
  { value: "spring", label: "Spring", icon: "🌸" },
  { value: "fall", label: "Fall / Autumn", icon: "🍂" },
];

export const STATUS_LABELS: Record<StatusFilterOption, string> = {
  all: "All Statuses",
  available: "Available to Borrow",
  lent_out: "Currently Lent Out",
};

const COLOR_KEYWORDS: Record<Exclude<ColorFilterOption, "all">, string[]> = {
  black: ["black", "noir", "dark", "onyx", "ebony"],
  white: ["white", "ivory", "pearl", "snow", "chalk"],
  neutral: ["beige", "cream", "neutral", "nude", "taupe", "sand", "ecru", "linen", "khaki", "camel", "oatmeal"],
  grey: ["grey", "gray", "silver", "charcoal", "slate", "ash", "heather"],
  blue: ["blue", "navy", "denim", "indigo", "cyan", "azure", "cobalt", "sapphire", "chambray"],
  red: ["red", "crimson", "burgundy", "maroon", "wine", "cherry", "ruby", "scarlet", "bordeaux"],
  green: ["green", "olive", "emerald", "sage", "forest", "mint", "moss", "khaki"],
  pink: ["pink", "rose", "blush", "magenta", "fuchsia", "coral", "salmon"],
  purple: ["purple", "lilac", "violet", "lavender", "plum", "mauve", "amethyst"],
  yellow: ["yellow", "gold", "mustard", "lemon", "ochre", "sunshine"],
  brown: ["brown", "tan", "chocolate", "caramel", "mocha", "espresso", "cognac"],
  multi: ["multi", "pattern", "print", "floral", "stripe", "striped", "plaid", "check", "checked", "polka", "tie dye", "graphic"],
};

export interface FilterableGarment {
  id: string;
  title: string;
  category: string;
  tags?: string[] | null;
  status?: string | null;
  created_at?: string;
  image_url?: string;
  size?: string | null;
}

/**
 * Checks whether a garment matches a target color family
 */
export function matchesGarmentColor(
  item: FilterableGarment,
  targetColor: ColorFilterOption
): boolean {
  if (targetColor === "all") return true;

  const titleLower = (item.title || "").toLowerCase();
  const tagsLower = (item.tags || []).map((t) => t.toLowerCase());
  const keywords = COLOR_KEYWORDS[targetColor] || [];

  return keywords.some(
    (kw) =>
      titleLower.includes(kw) ||
      tagsLower.some((t) => t.includes(kw))
  );
}

/**
 * Checks whether a garment matches a target occasion
 */
export function matchesGarmentOccasion(
  item: FilterableGarment,
  targetOccasion: OccasionFilterOption
): boolean {
  if (targetOccasion === "all") return true;

  const titleLower = (item.title || "").toLowerCase();
  const tagsLower = (item.tags || []).map((t) => t.toLowerCase());

  switch (targetOccasion) {
    case "formal":
      return (
        tagsLower.includes("formal") ||
        ["formal", "gala", "wedding", "cocktail", "gown", "tuxedo", "dressy", "evening", "suit", "black tie"].some(
          (kw) => titleLower.includes(kw)
        )
      );
    case "casual":
      return (
        tagsLower.includes("casual") ||
        tagsLower.includes("streetwear") ||
        ["casual", "everyday", "tee", "t-shirt", "denim", "jeans", "hoodie", "sneakers", "relaxed", "shorts"].some(
          (kw) => titleLower.includes(kw)
        )
      );
    case "official":
      return (
        tagsLower.includes("workwear") ||
        ["official", "workwear", "office", "blazer", "trouser", "slacks", "business", "corporate", "professional", "tailored", "suit", "pencil"].some(
          (kw) => titleLower.includes(kw)
        )
      );
    case "lounge":
      return (
        tagsLower.includes("lounge") ||
        ["lounge", "pajama", "pj", "sweatpants", "joggers", "cozy", "sleepwear", "robe", "sweatshirt"].some(
          (kw) => titleLower.includes(kw)
        )
      );
    case "athletic":
      return (
        tagsLower.includes("athletic") ||
        ["athletic", "gym", "active", "workout", "sport", "yoga", "running", "leggings", "track", "trainer"].some(
          (kw) => titleLower.includes(kw)
        )
      );
    default:
      return true;
  }
}

/**
 * Checks whether a garment matches a target season
 */
export function matchesGarmentSeason(
  item: FilterableGarment,
  targetSeason: SeasonFilterOption
): boolean {
  if (targetSeason === "all") return true;

  const titleLower = (item.title || "").toLowerCase();
  const categoryLower = (item.category || "").toLowerCase();

  switch (targetSeason) {
    case "summer":
      return (
        ["summer", "linen", "swim", "bikini", "shorts", "tank", "sundress", "sandals", "sleeveless", "crop"].some(
          (kw) => titleLower.includes(kw)
        ) ||
        (categoryLower === "dresses" && !titleLower.includes("wool") && !titleLower.includes("sweater"))
      );
    case "winter":
      return (
        ["winter", "coat", "wool", "sweater", "puffer", "jacket", "fleece", "knit", "thermal", "scarf", "boots", "gloves", "down"].some(
          (kw) => titleLower.includes(kw)
        ) ||
        categoryLower === "outerwear"
      );
    case "spring":
      return [
        "spring", "floral", "pastel", "light", "cardigan", "trench", "rain", "windbreaker", "chiffon", "wrap"
      ].some((kw) => titleLower.includes(kw));
    case "fall":
      return [
        "fall", "autumn", "flannel", "leather", "corduroy", "earth", "tweed", "plaid", "boot", "vest"
      ].some((kw) => titleLower.includes(kw));
    default:
      return true;
  }
}

/**
 * Checks whether a garment matches a target category
 */
export function matchesGarmentCategory(
  item: FilterableGarment,
  targetCategory: CategoryFilterOption
): boolean {
  if (targetCategory === "all") return true;
  if (!item.category) return false;

  const itemCat = item.category.toLowerCase().trim().replace(/s$/, "");
  const targetCat = targetCategory.toLowerCase().trim().replace(/s$/, "");

  return itemCat === targetCat;
}

/**
 * Checks whether a garment matches a target tag
 */
export function matchesGarmentTag(
  item: FilterableGarment,
  targetTag: TagFilterOption
): boolean {
  if (targetTag === "all") return true;
  const tags = item.tags || [];
  return tags.some((t) => t.toLowerCase() === targetTag.toLowerCase());
}

/**
 * Checks whether a garment matches availability status
 */
export function matchesGarmentStatus(
  item: FilterableGarment,
  targetStatus: StatusFilterOption
): boolean {
  if (targetStatus === "all") return true;
  if (targetStatus === "available") {
    return item.status === "Available" || !item.status;
  }
  if (targetStatus === "lent_out") {
    return item.status === "Lent Out";
  }
  return true;
}

/**
 * Primary pure filter & sort function supporting multi-dimensional criteria,
 * fuzzy title/tag search, and My Size Only filtering.
 */
export function filterAndSortGarments<T extends FilterableGarment>(
  items: T[],
  filters: GarmentFilterState,
  userSizes?: UserSizes | null,
  searchQuery?: string
): T[] {
  const trimmedQuery = searchQuery?.trim().toLowerCase();
  const tagQuery = trimmedQuery?.startsWith("#")
    ? trimmedQuery.slice(1)
    : trimmedQuery;

  return items
    .filter((item) => {
      // 0. Fuzzy Search Filter: checks both title and tags case-insensitively
      if (trimmedQuery) {
        const titleMatches = (item.title || "").toLowerCase().includes(trimmedQuery);
        const tagsMatches = (item.tags || []).some((t) =>
          t.toLowerCase().includes(tagQuery!)
        );
        if (!titleMatches && !tagsMatches) return false;
      }

      // 1. My Size Only filter
      if (filters.mySizeOnly) {
        if (!matchesUserSize(item.size, userSizes)) return false;
      }

      // 2. Category filter
      if (!matchesGarmentCategory(item, filters.category)) return false;

      // 3. Color filter
      if (!matchesGarmentColor(item, filters.color)) return false;

      // 4. Occasion filter
      if (!matchesGarmentOccasion(item, filters.occasion)) return false;

      // 5. Season filter
      if (!matchesGarmentSeason(item, filters.season)) return false;

      // 6. Specific Tag filter
      if (!matchesGarmentTag(item, filters.tag)) return false;

      // 7. Availability Status filter
      if (!matchesGarmentStatus(item, filters.status)) return false;

      return true;
    })
    .sort((a, b) => {
      if (filters.sortBy === "title_asc") {
        return (a.title || "").localeCompare(b.title || "");
      }
      if (filters.sortBy === "title_desc") {
        return (b.title || "").localeCompare(a.title || "");
      }
      if (filters.sortBy === "category") {
        return (a.category || "").localeCompare(b.category || "");
      }
      if (filters.sortBy === "color") {
        // Group by identified primary color keyword or title
        return (a.title || "").localeCompare(b.title || "");
      }
      // "recent" default (created_at descending)
      const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
      const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;
      return timeB - timeA;
    });
}
