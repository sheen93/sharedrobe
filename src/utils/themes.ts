export type ThemeId =
  | "botanical"
  | "espresso"
  | "amalfi"
  | "matcha"
  | "riviera";

export const DEFAULT_THEME_ID: ThemeId = "botanical";
export const THEME_STORAGE_KEY = "sharedrobe:theme";
export const THEME_CHANGE_EVENT = "sharedrobe:theme-change";

export interface ThemeTokens {
  canvas: string;
  surface: string;
  subtle: string;
  ink: string;
  inkMuted: string;
  border: string;
  borderStrong: string;
  primary: string;
  primaryHover: string;
  primaryFg: string;
  accent: string;
  accentHover: string;
  accentSoft: string;
  accentFg: string;
  spark: string;
  success: string;
  successSoft: string;
}

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  tagline: string;
  themeColor: string;
  shadowRgb: string;
  tokens: ThemeTokens;
}

export const THEMES: readonly ThemeDefinition[] = [
  {
    id: "botanical",
    name: "Botanical Atelier",
    tagline: "Warm ivory, deep pine & terracotta",
    themeColor: "#FAF7F2",
    shadowRgb: "24 44 38",
    tokens: {
      canvas: "#FAF7F2",
      surface: "#FFFFFF",
      subtle: "#EFECE4",
      ink: "#182C26",
      inkMuted: "#5A6B65",
      border: "#E6E0D4",
      borderStrong: "#D2C9B8",
      primary: "#1F4037",
      primaryHover: "#17322B",
      primaryFg: "#FFFFFF",
      accent: "#C85A32",
      accentHover: "#B24C27",
      accentSoft: "#FCECE6",
      accentFg: "#9E4120",
      spark: "#D99B38",
      success: "#2E7D5B",
      successSoft: "#E7F4EE",
    },
  },
  {
    id: "espresso",
    name: "Espresso & Hibiscus",
    tagline: "Toasted cream, roast cocoa & rosewood",
    themeColor: "#FBF6F0",
    shadowRgb: "42 27 22",
    tokens: {
      canvas: "#FBF6F0",
      surface: "#FFFFFF",
      subtle: "#F1E8DF",
      ink: "#2A1B16",
      inkMuted: "#735F58",
      border: "#E6DAD0",
      borderStrong: "#D4C3B5",
      primary: "#3D2720",
      primaryHover: "#2E1C17",
      primaryFg: "#FFFFFF",
      accent: "#CF4B5F",
      accentHover: "#B83E50",
      accentSoft: "#FDECEF",
      accentFg: "#A63346",
      spark: "#E59556",
      success: "#3D7A5A",
      successSoft: "#E8F3EC",
    },
  },
  {
    id: "amalfi",
    name: "Amalfi Coast",
    tagline: "Sea-salt mist, deep teal & tangerine",
    themeColor: "#F8FAFB",
    shadowRgb: "17 47 56",
    tokens: {
      canvas: "#F8FAFB",
      surface: "#FFFFFF",
      subtle: "#EAF1F2",
      ink: "#112F38",
      inkMuted: "#536971",
      border: "#D9E6E8",
      borderStrong: "#C1D5D8",
      primary: "#154C5C",
      primaryHover: "#0F3B48",
      primaryFg: "#FFFFFF",
      accent: "#D95D39",
      accentHover: "#C04E2D",
      accentSoft: "#FDEEE9",
      accentFg: "#B04425",
      spark: "#E2A83B",
      success: "#2A7E6B",
      successSoft: "#E6F4F0",
    },
  },
  {
    id: "matcha",
    name: "Matcha & Peach",
    tagline: "Oat milk linen, forest matcha & coral clay",
    themeColor: "#F7F9F4",
    shadowRgb: "34 48 30",
    tokens: {
      canvas: "#F7F9F4",
      surface: "#FFFFFF",
      subtle: "#EAEFE5",
      ink: "#22301E",
      inkMuted: "#586754",
      border: "#DCE4D5",
      borderStrong: "#C4D1B9",
      primary: "#354A2F",
      primaryHover: "#273822",
      primaryFg: "#FFFFFF",
      accent: "#D46A43",
      accentHover: "#BC5A36",
      accentSoft: "#FDEFE8",
      accentFg: "#A84D2B",
      spark: "#D9A438",
      success: "#3C7D53",
      successSoft: "#E8F4EC",
    },
  },
  {
    id: "riviera",
    name: "Parisian Riviera",
    tagline: "Warm alabaster, French navy & burnt sienna",
    themeColor: "#FCFBF7",
    shadowRgb: "20 32 56",
    tokens: {
      canvas: "#FCFBF7",
      surface: "#FFFFFF",
      subtle: "#F0EFE9",
      ink: "#142038",
      inkMuted: "#58657A",
      border: "#E5E2D6",
      borderStrong: "#CFCAB8",
      primary: "#1D2A44",
      primaryHover: "#152036",
      primaryFg: "#FFFFFF",
      accent: "#D65A31",
      accentHover: "#BE4D28",
      accentSoft: "#FDF0EA",
      accentFg: "#AB421F",
      spark: "#DCA035",
      success: "#2E7D60",
      successSoft: "#E7F4EF",
    },
  },
] as const;

const VALID_THEME_IDS = new Set<string>(THEMES.map((t) => t.id));

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === "string" && VALID_THEME_IDS.has(value);
}

export function getThemeDefinition(themeId: ThemeId): ThemeDefinition {
  return THEMES.find((t) => t.id === themeId) ?? THEMES[0];
}
