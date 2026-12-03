export const BORROW_DURATION_OPTIONS = [
  "Just for the weekend",
  "A couple of weeks",
  "Until you notice it's missing",
  "Infinity (It looks better on me anyway)",
] as const;

export type BorrowDurationOption = (typeof BORROW_DURATION_OPTIONS)[number];

export const BORROW_REQUEST_STATUSES = [
  "pending",
  "approved",
  "rejected",
  "returned",
] as const;

export type BorrowRequestStatus = (typeof BORROW_REQUEST_STATUSES)[number];

export const CIRCLE_ACTIVITY_TYPES = [
  "shared_item",
  "borrowed_item",
  "public_nudge",
  "shared_outfit",
  "sos_request",
  "sos_suggestion",
  "qr_handoff_verified",
] as const;

export type CircleActivityType = (typeof CIRCLE_ACTIVITY_TYPES)[number];

export const SOS_REQUEST_STATUSES = [
  "active",
  "fulfilled",
  "cancelled",
] as const;

export type SosRequestStatus = (typeof SOS_REQUEST_STATUSES)[number];

export const SOS_SUGGESTION_STATUSES = [
  "suggested",
  "accepted",
  "declined",
] as const;

export type SosSuggestionStatus = (typeof SOS_SUGGESTION_STATUSES)[number];

export const NUDGE_RETURN_TYPES = ["private", "public"] as const;
export type NudgeReturnType = (typeof NUDGE_RETURN_TYPES)[number];

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(id: unknown): id is string {
  return typeof id === "string" && UUID_REGEX.test(id.trim());
}

export function isValidBorrowDuration(
  duration: unknown
): duration is BorrowDurationOption {
  return (
    typeof duration === "string" &&
    (BORROW_DURATION_OPTIONS as readonly string[]).includes(duration.trim())
  );
}

export function isValidNudgeType(type: unknown): type is NudgeReturnType {
  return (
    typeof type === "string" &&
    (NUDGE_RETURN_TYPES as readonly string[]).includes(type)
  );
}

export function formatPublicNudgeMessage(
  borrowerName: string,
  itemTitle: string,
  ownerName?: string
): string {
  const safeBorrower = borrowerName.trim() || "Bestie";
  const safeItem = itemTitle.trim() || " that piece";
  const ownerClause = ownerName?.trim()
    ? ` (${ownerName.trim()} is officially calling you out 👀)`
    : "";
  return `🚨 Targeting ${safeBorrower}, time to give "${safeItem}" back!${ownerClause}`;
}

export function isValidSosDescription(desc: unknown): desc is string {
  if (typeof desc !== "string") return false;
  const trimmed = desc.trim();
  return trimmed.length >= 3 && trimmed.length <= 500;
}

export function isValidSosTargetDate(dateStr: unknown): dateStr is string {
  if (typeof dateStr !== "string") return false;
  const trimmed = dateStr.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return false;
  const parsed = new Date(trimmed);
  return !isNaN(parsed.getTime());
}

export function formatSosRequestActivityMessage(
  requesterName: string,
  eventDescription: string
): string {
  const safeRequester = requesterName.trim() || "A circle bestie";
  const safeDesc = eventDescription.trim();
  return `🚨 SOS Alert: ${safeRequester} needs an outfit for "${safeDesc}"!`;
}

export function formatSosSuggestionActivityMessage(
  suggesterName: string,
  itemTitle: string
): string {
  const safeSuggester = suggesterName.trim() || "A circle bestie";
  const safeItem = itemTitle.trim() || "a garment";
  return `✨ ${safeSuggester} suggested "${safeItem}" for the SOS request!`;
}

// ==============================================================================
// Sprint 6: Analytics, Leaderboards, 90-Day Timeline & QR Handoff
// ==============================================================================

export const HANDOFF_TOKEN_EXPIRATION_MS = 24 * 60 * 60 * 1000; // 24 hours

export interface ItemHistoryEvent {
  event_id: string;
  item_id: string;
  circle_id: string;
  circle_name: string;
  event_source: "circle_activity" | "borrow_requests";
  event_type: string;
  actor_id: string;
  actor_name: string | null;
  actor_email: string | null;
  actor_avatar_url: string | null;
  message: string | null;
  is_qr_verified: boolean;
  created_at: string;
}

export interface CircleLeaderboardEntry {
  circle_id: string;
  user_id: string;
  role_type: "lender" | "borrower";
  full_name: string | null;
  email: string | null;
  avatar_url: string | null;
  activity_count: number;
  rank: number;
}

export interface CircleAnalyticsData {
  circle_id: string;
  topLenders: CircleLeaderboardEntry[];
  topBorrowers: CircleLeaderboardEntry[];
}

export interface HandoffTokenPayload {
  requestId: string;
  itemId: string;
  exp: number; // unix timestamp in ms (now + 24 hours)
  iat: number; // unix timestamp in ms
}

export function formatQrHandoffActivityMessage(
  actorName: string,
  itemTitle: string
): string {
  const safeActor = actorName.trim() || "A circle bestie";
  const safeItem = itemTitle.trim() || "a garment";
  return `🤝 In-person QR handoff verified! ${safeActor} received "${safeItem}".`;
}

// ==============================================================================
// Sprint 7: Discovery, Sizing & Private Wishlists
// ==============================================================================

export interface UserSizes {
  top_size: string | null;
  bottom_size: string | null;
  shoe_size: string | null;
}

export interface WishlistItemData {
  wishlistId: string;
  item: {
    id: string;
    owner_id: string;
    category: string;
    title: string;
    image_url: string;
    tags: string[];
    status: string;
    borrowed_by: string | null;
    is_sharable: boolean;
    size?: string | null;
    created_at: string;
  };
  ownerName?: string;
  ownerEmail?: string;
  created_at: string;
}

export function sanitizeSizeInput(size: unknown): string | null {
  if (typeof size !== "string") return null;
  const trimmed = size.trim();
  if (trimmed.length === 0) return null;
  return trimmed.slice(0, 30);
}

const COUNTRY_PREFIXES = new Set(["us", "eu", "uk", "size", "sz"]);

function normalizeSizeAlias(val: string): string {
  const v = val.trim().toLowerCase();
  if (v === "small") return "s";
  if (v === "medium") return "m";
  if (v === "large") return "l";
  if (v === "extra small" || v === "x-small") return "xs";
  if (v === "extra large" || v === "x-large") return "xl";
  return v;
}

export function matchesUserSize(
  itemSize: string | null | undefined,
  userSizes?: {
    top_size?: string | null;
    bottom_size?: string | null;
    shoe_size?: string | null;
  } | null
): boolean {
  if (!itemSize || !itemSize.trim()) return false;
  if (!userSizes) return false;

  const normalizedItem = itemSize.trim().toLowerCase();

  const activeSizes = [
    userSizes.top_size,
    userSizes.bottom_size,
    userSizes.shoe_size,
  ]
    .filter((s): s is string => typeof s === "string" && s.trim().length > 0)
    .map((s) => s.trim().toLowerCase());

  if (activeSizes.length === 0) return false;

  return activeSizes.some((userSize) => {
    // 1. Direct or normalized alias equality
    if (normalizedItem === userSize) return true;
    if (normalizeSizeAlias(normalizedItem) === normalizeSizeAlias(userSize)) return true;

    // 2. Token-aware boundary matching (e.g., 'US 8' and '8', 'M / 6' and 'M')
    const itemTokens = normalizedItem
      .split(/[\s/,.-]+/)
      .map(normalizeSizeAlias)
      .filter(Boolean);
    const userTokens = userSize
      .split(/[\s/,.-]+/)
      .map(normalizeSizeAlias)
      .filter(Boolean);

    return itemTokens.some(
      (tItem) => !COUNTRY_PREFIXES.has(tItem) && userTokens.includes(tItem)
    );
  });
}

export interface OverdueLentItem {
  id: string;
  title: string;
  imageUrl: string;
  borrowerId: string | null;
  borrowerName: string;
  borrowerEmail?: string;
  lentDate: string;
  daysLent: number;
}

const RAW_HANDOFF_TOKEN_REGEX =
  /^[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{12,}$/;

/**
 * Builds the universal HTTPS/localhost deep-link URL encoded inside Handoff QR codes
 * and Share links so native phone camera apps open `/handoff?token=...` directly.
 */
export function buildHandoffDeepLink(origin: string, token: string): string {
  const cleanToken = typeof token === "string" ? token.trim() : "";
  const cleanOrigin =
    typeof origin === "string" ? origin.trim().replace(/\/+$/, "") : "";
  const encoded = encodeURIComponent(cleanToken);
  return cleanOrigin
    ? `${cleanOrigin}/handoff?token=${encoded}`
    : `/handoff?token=${encoded}`;
}

/**
 * Extracts a 3-part AES-256-GCM handoff token from either a full deep-link URL
 * (`https://<host>/handoff?token=...`), relative URL (`/handoff?token=...`),
 * or raw token string. Returns null for empty or structurally invalid inputs.
 */
export function extractHandoffToken(scannedValue: unknown): string | null {
  if (typeof scannedValue !== "string") return null;
  const trimmed = scannedValue.trim();
  if (!trimmed) return null;

  if (RAW_HANDOFF_TOKEN_REGEX.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsedUrl = trimmed.startsWith("/")
      ? new URL(trimmed, "https://sharedrobe.local")
      : new URL(trimmed);

    const tokenParam =
      parsedUrl.searchParams.get("token")?.trim() ||
      parsedUrl.searchParams.get("handoff")?.trim() ||
      "";

    if (RAW_HANDOFF_TOKEN_REGEX.test(tokenParam)) {
      return tokenParam;
    }
  } catch {
    // Fallback regex extraction if URL formatting is partial
    const queryMatch = trimmed.match(/[?&]token=([^&#\s]+)/i);
    if (queryMatch && queryMatch[1]) {
      try {
        const decoded = decodeURIComponent(queryMatch[1]).trim();
        if (RAW_HANDOFF_TOKEN_REGEX.test(decoded)) {
          return decoded;
        }
      } catch {
        return null;
      }
    }
  }

  return null;
}



