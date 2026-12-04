"use client";

import React, {
  useState,
  useTransition,
  useEffect,
  useMemo,
  useCallback,
  useDeferredValue,
} from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Shirt,
  Tag,
  Sparkles,
  Share2,
  Check,
  RotateCcw,
  Search,
  Heart,
  CheckSquare,
  Clock,
  Send,
  User,
  Dices,
  Users,
} from "lucide-react";
import BottomNav from "@/components/BottomNav";
import GarmentImage from "@/components/GarmentImage";
import type {
  IncomingDibsItem,
  BorrowedFromFriendItem,
} from "@/components/HomeRotationStrip";
import ScreenHeader from "@/components/ui/ScreenHeader";
import IconInput from "@/components/ui/IconInput";
import FeedControls, { type GridColumns } from "@/components/FeedControls";
import {
  type GarmentFilterState,
  type CategoryFilterOption,
  DEFAULT_GARMENT_FILTERS,
  filterAndSortGarments,
} from "@/utils/garment-filters";
import {
  getUserSizes,
  getWishlistItems,
  toggleWishlistItem,
  setBulkLaundryStatus,
  getOverdueLentItems,
  nudgeReturn,
  resolveBorrowDrama,
} from "@/app/sharedrobe/actions";
import {
  matchesUserSize,
  type UserSizes,
  type WishlistItemData,
  type OverdueLentItem,
} from "@/app/sharedrobe/constants";
import { shareViaNativeApi } from "@/utils/share";
import { cn } from "@/utils/cn";

const AddItemModal = dynamic(() => import("@/components/AddItemModal"), {
  ssr: false,
});
const ShareItemModal = dynamic(() => import("@/components/ShareItemModal"), {
  ssr: false,
});
const FitRouletteModal = dynamic(
  () => import("@/components/FitRouletteModal"),
  { ssr: false }
);
const CircleQuickDropModal = dynamic(
  () => import("@/components/CircleQuickDropModal"),
  { ssr: false }
);
const HomeRotationStrip = dynamic(
  () => import("@/components/HomeRotationStrip"),
  { ssr: false }
);

export const CATEGORIES = [
  "All",
  "Tops",
  "Bottoms",
  "Dresses",
  "Outerwear",
  "Shoes",
  "Bags",
  "Accessories",
] as const;

export interface WardrobeItem {
  id: string;
  title: string;
  category: string;
  tags: string[];
  image_url: string;
  owner_id?: string;
  created_at?: string;
  sharedCirclesCount?: number;
  status?: string;
  borrowedBy?: string | null;
  borrowerName?: string | null;
  size?: string | null;
  detected_color?: string | null;
}

export type { IncomingDibsItem, BorrowedFromFriendItem };

export interface MyDrobeCircleOption {
  id: string;
  name: string;
}

interface ItemPatchEntry {
  fromStatus: string | undefined;
  fromBorrowedBy: string | null;
  patch: Partial<WardrobeItem>;
}

interface MyDrobeClientProps {
  initialItems: WardrobeItem[];
  userId: string;
  userSizes?: UserSizes | null;
  initialWishlistItems?: WishlistItemData[];
  initialOverdueItems?: OverdueLentItem[];
  initialCircles?: MyDrobeCircleOption[];
  initialIncomingRequests?: IncomingDibsItem[];
  initialBorrowedItems?: BorrowedFromFriendItem[];
  pendingSocialCount?: number;
}

interface ClosetGarmentCardProps {
  item: WardrobeItem;
  idx: number;
  gridCols: GridColumns;
  isSelectMode: boolean;
  isSelected: boolean;
  onToggleSelect: (itemId: string) => void;
  onShareNative: (title: string, itemId: string) => void;
  onOpenShare: (item: WardrobeItem) => void;
}

const ClosetGarmentCard = React.memo(function ClosetGarmentCard({
  item,
  idx,
  gridCols,
  isSelectMode,
  isSelected,
  onToggleSelect,
  onShareNative,
  onOpenShare,
}: ClosetGarmentCardProps) {
  return (
    <div
      onClick={() => {
        if (isSelectMode) {
          onToggleSelect(item.id);
        }
      }}
      className={cn(
        gridCols === 3 ? "garment-card-cv-compact" : "garment-card-cv",
        "group relative flex flex-col overflow-hidden rounded-[20px] border bg-sd-surface shadow-card transition hover:shadow-editorial",
        isSelectMode ? "cursor-pointer" : "",
        isSelected
          ? "border-sd-primary bg-sd-accent-soft/20 ring-2 ring-sd-accent/35"
          : "border-sd-border hover:border-sd-border-strong"
      )}
    >
      {/* Select Mode Checkbox Overlay */}
      {isSelectMode && (
        <div className="absolute top-2 left-2 z-20">
          <div
            className={cn(
              "flex h-5 w-5 items-center justify-center rounded-md border shadow-xs transition",
              isSelected
                ? "border-sd-primary bg-sd-primary text-sd-primary-fg"
                : "border-sd-border-strong bg-sd-surface/95 text-transparent"
            )}
          >
            <Check size={12} strokeWidth={3} />
          </div>
        </div>
      )}

      <Link
        href={isSelectMode ? "#" : `/items/${item.id}`}
        prefetch={false}
        onClick={(e) => {
          if (isSelectMode) {
            e.preventDefault();
            onToggleSelect(item.id);
          }
        }}
        className="flex flex-1 flex-col focus:outline-hidden"
      >
        <div className="relative aspect-[3/4] w-full overflow-hidden bg-sd-subtle">
          <GarmentImage
            src={item.image_url}
            alt={item.title}
            variant={gridCols === 3 ? "grid3" : "grid2"}
            priority={idx < 4}
            className="transition duration-300 group-hover:scale-105"
          />

          {/* Visual Status Badges if not Available */}
          {item.status && item.status !== "Available" && (
            <div className="absolute top-1.5 left-1.5 z-10">
              <span
                className={cn(
                  "inline-flex items-center gap-0.5 rounded-md font-mono font-bold shadow-xs",
                  gridCols === 3
                    ? "px-1 py-0.5 text-[8px]"
                    : "px-1.5 py-0.5 text-[9px]",
                  item.status === "Lent Out"
                    ? "border border-sd-accent bg-sd-accent/95 text-white"
                    : "border border-sd-accent/30 bg-sd-accent-soft text-sd-accent-fg"
                )}
              >
                {item.status === "Lent Out"
                  ? gridCols === 3
                    ? "Lent Out"
                    : item.borrowerName
                    ? `Lent to ${item.borrowerName.split(" ")[0]}`
                    : "Lent Out"
                  : gridCols === 3
                  ? "Laundry"
                  : "In Laundry"}
              </span>
            </div>
          )}

          <div
            className={cn(
              "absolute top-1.5 right-1.5 rounded-lg border border-sd-border bg-sd-surface/92 font-mono font-bold text-sd-ink shadow-2xs",
              gridCols === 3
                ? "px-1 py-0.5 text-[8px]"
                : "px-1.5 py-0.5 text-[10px]"
            )}
          >
            {item.category}
          </div>
        </div>

        <div className={cn(gridCols === 3 ? "p-2 pb-1" : "p-3 pb-1.5")}>
          <div className="flex items-center justify-between gap-1">
            <h3
              className={cn(
                "truncate font-bold text-sd-ink transition-colors group-hover:text-sd-accent",
                gridCols === 3 ? "text-[11px]" : "text-xs"
              )}
            >
              {item.title}
            </h3>
            {item.size && (
              <span className="shrink-0 rounded-md border border-sd-border bg-sd-subtle px-1 py-0.5 font-mono text-[8px] font-bold text-sd-ink">
                {item.size}
              </span>
            )}
          </div>
          {item.tags && item.tags.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-1">
              {item.tags.slice(0, gridCols === 3 ? 1 : 2).map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-0.5 rounded-md border border-sd-border bg-sd-subtle px-1.5 py-0.5 font-mono text-[8px] text-sd-ink-muted"
                >
                  <Tag size={7} /> #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </Link>

      {/* Share to Circle Trigger, Native Share via..., & Status */}
      <div className={cn(gridCols === 3 ? "p-2 pt-0" : "p-3 pt-0")}>
        <div className="mt-1.5 flex items-center justify-between gap-1 border-t border-sd-border pt-1.5">
          <span className="max-w-[54px] truncate font-mono text-[9px] text-sd-ink-muted">
            {item.sharedCirclesCount && item.sharedCirclesCount > 0
              ? gridCols === 3
                ? `${item.sharedCirclesCount} cir.`
                : `In ${item.sharedCirclesCount} ${
                    item.sharedCirclesCount === 1 ? "Circle" : "Circles"
                  }`
              : "Private"}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onShareNative(item.title, item.id);
              }}
              className={cn(
                "flex items-center justify-center rounded-lg border border-sd-border bg-sd-subtle font-bold text-sd-ink shadow-2xs transition hover:border-sd-primary hover:bg-sd-surface active:scale-95",
                gridCols === 3
                  ? "h-6 w-6 p-0 text-[9px]"
                  : "px-2 py-1 text-[10px] gap-1"
              )}
              title={`Share "${item.title}" via...`}
            >
              <Share2 size={gridCols === 3 ? 11 : 10} strokeWidth={2.5} />
              {gridCols !== 3 && <span>Share via...</span>}
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onOpenShare(item);
              }}
              className={cn(
                "flex items-center justify-center rounded-lg border border-sd-border bg-sd-surface font-bold text-sd-ink shadow-2xs transition hover:border-sd-primary hover:bg-sd-primary hover:text-sd-primary-fg active:scale-95",
                gridCols === 3
                  ? "h-6 w-6 p-0 text-[9px]"
                  : "px-2 py-1 text-[10px] gap-1"
              )}
              title={`Share "${item.title}" to circles`}
            >
              <Sparkles size={gridCols === 3 ? 11 : 10} strokeWidth={2.5} />
              {gridCols !== 3 && <span>Circles</span>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});

interface WishlistGarmentCardProps {
  w: WishlistItemData;
  idx: number;
  gridCols: GridColumns;
  onRemoveWishlist: (itemId: string) => void;
  onShareNative: (title: string, itemId: string) => void;
}

const WishlistGarmentCard = React.memo(function WishlistGarmentCard({
  w,
  idx,
  gridCols,
  onRemoveWishlist,
  onShareNative,
}: WishlistGarmentCardProps) {
  return (
    <div
      className={cn(
        gridCols === 3 ? "garment-card-cv-compact" : "garment-card-cv",
        "group relative flex flex-col overflow-hidden rounded-[20px] border border-sd-border bg-sd-surface shadow-card transition hover:border-sd-border-strong hover:shadow-editorial"
      )}
    >
      <Link
        href={`/items/${w.item.id}?from=/`}
        prefetch={false}
        className="flex flex-1 flex-col focus:outline-hidden"
      >
        <div className="relative aspect-[3/4] w-full overflow-hidden bg-sd-subtle">
          <GarmentImage
            src={w.item.image_url}
            alt={w.item.title}
            variant={gridCols === 3 ? "grid3" : "grid2"}
            priority={idx < 4}
            className="transition duration-300 group-hover:scale-105"
          />

          {/* Remove from Wishlist Button Overlay Top-Right */}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onRemoveWishlist(w.item.id);
            }}
            aria-label={`Remove ${w.item.title} from wishlist`}
            title="Remove from wishlist"
            className={cn(
              "absolute z-10 flex items-center justify-center rounded-full bg-sd-surface/95 text-sd-accent shadow-card transition hover:bg-sd-accent-soft active:scale-90",
              gridCols === 3
                ? "top-1.5 right-1.5 h-6 w-6"
                : "top-2 right-2 h-8 w-8"
            )}
          >
            <Heart
              className={cn(
                "fill-sd-accent text-sd-accent",
                gridCols === 3 ? "h-3 w-3" : "h-3.5 w-3.5"
              )}
            />
          </button>

          {/* Category Pill Top-Left */}
          <div
            className={cn(
              "absolute top-1.5 left-1.5 rounded-lg border border-sd-border bg-sd-surface/92 font-mono font-bold text-sd-ink shadow-2xs",
              gridCols === 3
                ? "px-1 py-0.5 text-[8px]"
                : "px-1.5 py-0.5 text-[10px]"
            )}
          >
            {w.item.category}
          </div>
        </div>

        <div className={cn(gridCols === 3 ? "p-2 pb-1" : "p-3 pb-1.5")}>
          <div className="flex items-center justify-between gap-1">
            <h3
              className={cn(
                "truncate font-bold text-sd-ink transition-colors group-hover:text-sd-accent",
                gridCols === 3 ? "text-[11px]" : "text-xs"
              )}
            >
              {w.item.title}
            </h3>
            {w.item.size && (
              <span className="shrink-0 rounded-md border border-sd-border bg-sd-subtle px-1 py-0.5 font-mono text-[8px] font-bold text-sd-ink">
                {w.item.size}
              </span>
            )}
          </div>
          <p
            className={cn(
              "mt-0.5 truncate font-medium text-sd-ink-muted",
              gridCols === 3 ? "text-[9px]" : "text-[10px]"
            )}
          >
            {(w.ownerName || "Circle Member").split(" ")[0]}
            &apos;s Closet
          </p>
          {w.item.tags && w.item.tags.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-1">
              {w.item.tags.slice(0, gridCols === 3 ? 1 : 2).map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-0.5 rounded-md border border-sd-border bg-sd-subtle px-1.5 py-0.5 font-mono text-[8px] text-sd-ink-muted"
                >
                  <Tag size={7} /> #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </Link>

      {/* Card Action: View Garment */}
      <div className={cn(gridCols === 3 ? "p-2 pt-0" : "p-3 pt-0")}>
        <div className="mt-1.5 flex items-center justify-between border-t border-sd-border pt-1.5">
          <span
            className={cn(
              "rounded-md font-mono font-bold",
              gridCols === 3 ? "text-[8px]" : "text-[9px]",
              w.item.status === "Available" ? "text-sd-success" : "text-sd-accent-fg"
            )}
          >
            {w.item.status === "Available" ? "Available" : w.item.status}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onShareNative(w.item.title, w.item.id);
              }}
              className="flex h-6 w-6 items-center justify-center rounded-lg border border-sd-border bg-sd-subtle text-sd-ink shadow-2xs transition hover:bg-sd-surface active:scale-95"
              title="Share via..."
            >
              <Share2 size={10} strokeWidth={2.5} />
            </button>
            <Link
              href={`/items/${w.item.id}?from=/`}
              prefetch={false}
              className={cn(
                "flex items-center justify-center rounded-lg bg-sd-primary font-bold text-sd-primary-fg shadow-2xs transition hover:bg-sd-primary-hover active:scale-95",
                gridCols === 3
                  ? "h-6 px-1.5 text-[8px]"
                  : "gap-1 px-2 py-1 text-[9px]"
              )}
            >
              <span>View Piece →</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
});

export default function MyDrobeClient({
  initialItems,
  userSizes: initialUserSizes,
  initialWishlistItems,
  initialOverdueItems,
  initialCircles = [],
  initialIncomingRequests = [],
  initialBorrowedItems = [],
  pendingSocialCount = 0,
}: MyDrobeClientProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [isBulkPending, startBulkTransition] = useTransition();

  const [itemPatches, setItemPatches] = useState<
    Record<string, ItemPatchEntry>
  >({});
  const [activeTab, setActiveTab] = useState<"closet" | "wishlist">("closet");
  const [wishlistItems, setWishlistItems] = useState<WishlistItemData[]>(
    initialWishlistItems ?? []
  );
  const [gridCols, setGridCols] = useState<GridColumns>(2);
  const [filters, setFilters] = useState<GarmentFilterState>(
    DEFAULT_GARMENT_FILTERS
  );
  const [searchQuery, setSearchQuery] = useState("");
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [userSizes, setUserSizes] = useState<UserSizes | null>(
    initialUserSizes ?? null
  );

  const [isModalOpen, setIsModalOpen] = useState(() => {
    if (typeof window === "undefined") return false;
    const params = new URLSearchParams(window.location.search);
    const hasDuplicate = Boolean(
      localStorage.getItem("sharedrobe_duplicate_item")
    );
    return params.get("action") === "add_item" || hasDuplicate;
  });
  const [selectedItemToShare, setSelectedItemToShare] =
    useState<WardrobeItem | null>(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isRouletteOpen, setIsRouletteOpen] = useState(false);
  const [isQuickDropOpen, setIsQuickDropOpen] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  // Overdue Lent Items State & Proactive Nudge Handlers
  const [overdueItems, setOverdueItems] = useState<OverdueLentItem[]>(
    initialOverdueItems ?? []
  );
  const [activeNudgeActionId, setActiveNudgeActionId] = useState<string | null>(
    null
  );

  // Live Incoming Dibs count override for BottomNav badge
  const [incomingCountOverride, setIncomingCountOverride] = useState<{
    baseCount: number;
    count: number;
  } | null>(null);
  const liveIncomingCount =
    incomingCountOverride &&
    incomingCountOverride.baseCount === initialIncomingRequests.length
      ? incomingCountOverride.count
      : initialIncomingRequests.length;

  // Bulk Laundry & Quick Drop Select Mode state
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [bulkFeedback, setBulkFeedback] = useState<string | null>(null);

  const items = useMemo(
    () =>
      initialItems.map((item) => {
        const entry = itemPatches[item.id];
        if (
          entry &&
          item.status === entry.fromStatus &&
          (item.borrowedBy ?? null) === entry.fromBorrowedBy
        ) {
          return { ...item, ...entry.patch };
        }
        return item;
      }),
    [initialItems, itemPatches]
  );

  const filteredItems = useMemo(
    () => filterAndSortGarments(items, filters, userSizes, deferredSearchQuery),
    [items, filters, userSizes, deferredSearchQuery]
  );

  const filteredWishlistItems = useMemo(() => {
    return wishlistItems.filter((w) => {
      if (deferredSearchQuery.trim()) {
        const q = deferredSearchQuery.toLowerCase().trim();
        const titleMatch = w.item.title.toLowerCase().includes(q);
        const tagMatch = (w.item.tags || []).some((t) =>
          t.toLowerCase().includes(q)
        );
        const ownerMatch = Boolean(w.ownerName?.toLowerCase().includes(q));
        if (!titleMatch && !tagMatch && !ownerMatch) return false;
      }
      if (filters.category !== "all") {
        if (w.item.category.toLowerCase() !== filters.category.toLowerCase()) {
          return false;
        }
      }
      if (filters.mySizeOnly && userSizes) {
        if (!matchesUserSize(w.item.size, userSizes)) return false;
      }
      return true;
    });
  }, [wishlistItems, deferredSearchQuery, filters, userSizes]);

  const activeCategory = filters.category === "all" ? "All" : filters.category;

  useEffect(() => {
    if (initialUserSizes === undefined) {
      getUserSizes().then((res) => {
        if (res.success && res.data) {
          setUserSizes(res.data);
        }
      });
    }
  }, [initialUserSizes]);

  useEffect(() => {
    if (initialWishlistItems === undefined) {
      getWishlistItems().then((res) => {
        if (res.success && res.data) {
          setWishlistItems(res.data);
        }
      });
    }
  }, [initialWishlistItems]);

  useEffect(() => {
    if (initialOverdueItems === undefined) {
      getOverdueLentItems().then((res) => {
        if (res.success && res.data) {
          setOverdueItems(res.data);
        }
      });
    }
  }, [initialOverdueItems]);

  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      if (params.get("action") === "add_item") {
        setIsModalOpen(true);
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const toggleSelectItem = useCallback((itemId: string) => {
    setSelectedItemIds((prev) =>
      prev.includes(itemId)
        ? prev.filter((id) => id !== itemId)
        : [...prev, itemId]
    );
  }, []);

  const handleSelectAllToggle = () => {
    if (selectedItemIds.length === filteredItems.length) {
      setSelectedItemIds([]);
    } else {
      setSelectedItemIds(filteredItems.map((i) => i.id));
    }
  };

  const handleBulkLaundry = (isLaundry: boolean) => {
    if (selectedItemIds.length === 0) return;
    startBulkTransition(async () => {
      const targetStatus = isLaundry ? "In Laundry" : "Available";
      const count = selectedItemIds.length;
      const prevPatches = itemPatches;

      setItemPatches((prev) => {
        const next = { ...prev };
        for (const id of selectedItemIds) {
          const serverItem = initialItems.find((i) => i.id === id);
          if (!serverItem) continue;
          if (
            serverItem.status === targetStatus &&
            (serverItem.borrowedBy ?? null) === null
          ) {
            delete next[id];
          } else {
            next[id] = {
              fromStatus: serverItem.status,
              fromBorrowedBy: serverItem.borrowedBy ?? null,
              patch: {
                status: targetStatus,
                borrowedBy: null,
                borrowerName: null,
              },
            };
          }
        }
        return next;
      });

      try {
        const res = await setBulkLaundryStatus(selectedItemIds, isLaundry);
        if (res.success) {
          setBulkFeedback(
            `Successfully marked ${count} garment${count === 1 ? "" : "s"} as ${targetStatus}!`
          );
          setSelectedItemIds([]);
          setIsSelectMode(false);
          setTimeout(() => setBulkFeedback(null), 4000);
          router.refresh();
        } else {
          setItemPatches(prevPatches);
          setBulkFeedback(
            res.error || "Failed to update bulk laundry status."
          );
          setTimeout(() => setBulkFeedback(null), 4000);
        }
      } catch (err) {
        console.error("Bulk laundry update failed:", err);
        setItemPatches(prevPatches);
        setBulkFeedback("An error occurred during bulk update.");
        setTimeout(() => setBulkFeedback(null), 4000);
      }
    });
  };

  const handleResolveOverdue = async (overdue: OverdueLentItem) => {
    const prevPatches = itemPatches;
    setActiveNudgeActionId(`resolve-${overdue.id}`);
    setOverdueItems((prev) => prev.filter((item) => item.id !== overdue.id));

    const serverItem = initialItems.find((i) => i.id === overdue.id);
    if (serverItem) {
      setItemPatches((prev) => ({
        ...prev,
        [overdue.id]: {
          fromStatus: serverItem.status,
          fromBorrowedBy: serverItem.borrowedBy ?? null,
          patch: {
            status: "Available",
            borrowedBy: null,
            borrowerName: null,
          },
        },
      }));
    }

    try {
      const res = await resolveBorrowDrama({ itemId: overdue.id });
      if (res.success) {
        setShareFeedback(
          `🎉 "${overdue.title}" is back in your closet & marked Available!`
        );
        setTimeout(() => setShareFeedback(null), 4000);
        router.refresh();
      } else {
        setItemPatches(prevPatches);
        setOverdueItems((prev) => [overdue, ...prev]);
        setShareFeedback(res.error || "Could not resolve return status.");
        setTimeout(() => setShareFeedback(null), 4000);
      }
    } catch (err) {
      console.error("Resolve overdue failed:", err);
      setItemPatches(prevPatches);
      setOverdueItems((prev) => [overdue, ...prev]);
      setShareFeedback("Error resolving return status.");
      setTimeout(() => setShareFeedback(null), 4000);
    } finally {
      setActiveNudgeActionId(null);
    }
  };

  const handleNudgeOverdue = async (overdue: OverdueLentItem) => {
    setActiveNudgeActionId(`nudge-${overdue.id}`);
    try {
      const res = await nudgeReturn(overdue.id, "private");
      if (res.success) {
        setShareFeedback(
          `💌 Sent a gentle return nudge to ${overdue.borrowerName}!`
        );
        setTimeout(() => setShareFeedback(null), 4000);
      } else {
        setShareFeedback(
          res.error || `Could not nudge ${overdue.borrowerName}.`
        );
        setTimeout(() => setShareFeedback(null), 4000);
      }
    } catch (err) {
      console.error("Nudge overdue failed:", err);
      setShareFeedback("Error sending return nudge.");
      setTimeout(() => setShareFeedback(null), 4000);
    } finally {
      setActiveNudgeActionId(null);
    }
  };

  const handleStripFeedback = useCallback((message: string) => {
    setShareFeedback(message);
    setTimeout(() => setShareFeedback(null), 4000);
  }, []);

  const handlePendingCountChange = useCallback(
    (nextCount: number) => {
      setIncomingCountOverride({
        baseCount: initialIncomingRequests.length,
        count: nextCount,
      });
    },
    [initialIncomingRequests.length]
  );

  const handleApproveOptimisticItem = useCallback(
    (req: IncomingDibsItem) => {
      const serverItem = initialItems.find((i) => i.id === req.itemId);
      if (!serverItem) return;
      const prevEntry = itemPatches[req.itemId];
      setItemPatches((prev) => ({
        ...prev,
        [req.itemId]: {
          fromStatus: serverItem.status,
          fromBorrowedBy: serverItem.borrowedBy ?? null,
          patch: {
            status: "Lent Out",
            borrowedBy: req.requesterId || null,
            borrowerName: req.requesterName,
          },
        },
      }));
      return prevEntry ? JSON.stringify(prevEntry) : "";
    },
    [initialItems, itemPatches]
  );

  const handleRollbackOptimisticItem = useCallback(
    (itemId: string, token?: string) => {
      setItemPatches((prev) => {
        const next = { ...prev };
        if (token) {
          try {
            next[itemId] = JSON.parse(token) as ItemPatchEntry;
          } catch {
            delete next[itemId];
          }
        } else {
          delete next[itemId];
        }
        return next;
      });
    },
    []
  );

  const handleRemoveWishlistItem = useCallback(
    async (itemId: string) => {
      const itemToRemove = wishlistItems.find((w) => w.item.id === itemId);
      if (!itemToRemove) return;

      setWishlistItems((prev) => prev.filter((w) => w.item.id !== itemId));

      try {
        const res = await toggleWishlistItem(itemId);
        if (!res.success) {
          setWishlistItems((prev) => [itemToRemove, ...prev]);
          setShareFeedback("Failed to update wishlist.");
          setTimeout(() => setShareFeedback(null), 3500);
        } else {
          setShareFeedback("Removed from wishlist.");
          setTimeout(() => setShareFeedback(null), 3500);
        }
      } catch {
        setWishlistItems((prev) => [itemToRemove, ...prev]);
        setShareFeedback("Failed to update wishlist.");
        setTimeout(() => setShareFeedback(null), 3500);
      }
    },
    [wishlistItems]
  );

  const handleModalClose = () => {
    setIsModalOpen(false);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (url.searchParams.has("action")) {
        url.searchParams.delete("action");
        window.history.replaceState(
          {},
          "",
          url.pathname + (url.search ? url.search : "")
        );
      }
    }
  };

  const handleItemAdded = () => {
    handleModalClose();
    startTransition(() => {
      router.refresh();
    });
  };

  const handleOpenShare = useCallback((item: WardrobeItem) => {
    setSelectedItemToShare(item);
    setIsShareModalOpen(true);
  }, []);

  const handleShareCard = useCallback(async (title: string, itemId: string) => {
    const res = await shareViaNativeApi({
      title,
      text: `Check out "${title}" on ShareDrobe!`,
      url: `/items/${itemId}`,
    });
    setShareFeedback(res.message);
    setTimeout(() => setShareFeedback(null), 3500);
  }, []);

  const handleShareSuccess = (count: number, itemTitle: string) => {
    setIsShareModalOpen(false);
    setShareFeedback(
      count > 0
        ? `"${itemTitle}" shared to ${count} ${count === 1 ? "circle" : "circles"}!`
        : `"${itemTitle}" is already shared in your circles.`
    );
    setTimeout(() => {
      setShareFeedback(null);
    }, 4000);
    startTransition(() => {
      router.refresh();
    });
  };

  const handleQuickDropSuccess = (message: string) => {
    setIsQuickDropOpen(false);
    setSelectedItemIds([]);
    setIsSelectMode(false);
    setBulkFeedback(message);
    setTimeout(() => setBulkFeedback(null), 4000);
    startTransition(() => {
      router.refresh();
    });
  };

  return (
    <div className="flex min-h-dvh flex-col items-center bg-sd-subtle sm:py-6">
      {/* Responsive App Shell: Full-width on mobile devices, centered card on desktops */}
      <main className="relative flex w-full max-w-md flex-1 flex-col justify-between bg-sd-canvas sm:rounded-[36px] sm:border sm:border-sd-border sm:shadow-[0_24px_80px_-20px_rgb(var(--sd-shadow-rgb)/0.18)]">
        <div className="flex-1 px-4 pt-4 pb-8 sm:px-5 sm:pt-5">
          {/* Screen Header */}
          <ScreenHeader
            meta="Personal Closet"
            title="MyDrobe"
            action={
              activeTab === "closet" ? (
                <button
                  type="button"
                  onClick={() => setIsModalOpen(true)}
                  className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sd-primary text-sd-primary-fg shadow-editorial transition hover:bg-sd-primary-hover active:scale-95"
                  title="Add clothing to wardrobe"
                  aria-label="Add clothing to wardrobe"
                >
                  <Plus className="h-5 w-5 stroke-[2.5]" />
                </button>
              ) : (
                <Link
                  href="/sharedrobe"
                  className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sd-accent text-white shadow-editorial transition hover:brightness-95 active:scale-95"
                  title="Explore Circles"
                  aria-label="Explore Circles"
                >
                  <Sparkles className="h-5 w-5 stroke-[2.5]" />
                </Link>
              )
            }
          />

          {/* Proactive Sticky Nudge Banner for Overdue Lent Items */}
          {overdueItems.length > 0 && (
            <div className="sticky top-2 z-30 mt-3.5 space-y-2">
              {overdueItems.map((overdue) => (
                <div
                  key={overdue.id}
                  className="flex flex-col justify-between gap-2.5 rounded-[20px] border border-sd-accent/45 bg-sd-surface/95 p-3.5 shadow-editorial backdrop-blur-md animate-in slide-in-from-top-2 duration-200 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-sd-border bg-sd-subtle shadow-2xs">
                      <GarmentImage
                        src={overdue.imageUrl}
                        alt={overdue.title}
                        variant="avatar"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-md bg-sd-accent-soft px-1.5 py-0.5 font-mono text-[9px] font-extrabold uppercase text-sd-accent-fg">
                          <Clock className="h-2.5 w-2.5" />
                          Lent {overdue.daysLent}d ago
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs font-bold text-sd-ink">
                        Did{" "}
                        <span className="font-extrabold text-sd-ink">
                          {overdue.borrowerName}
                        </span>{" "}
                        return your{" "}
                        <span className="font-extrabold text-sd-accent">
                          {overdue.title}
                        </span>{" "}
                        yet?
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                    <button
                      type="button"
                      disabled={
                        activeNudgeActionId === `resolve-${overdue.id}`
                      }
                      onClick={() => handleResolveOverdue(overdue)}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-sd-primary px-3 py-1.5 text-xs font-bold text-sd-primary-fg shadow-2xs transition hover:bg-sd-primary-hover active:scale-95 disabled:opacity-50"
                    >
                      <Check className="h-3.5 w-3.5 text-sd-primary-fg" />
                      <span>Resolve</span>
                    </button>

                    <button
                      type="button"
                      disabled={activeNudgeActionId === `nudge-${overdue.id}`}
                      onClick={() => handleNudgeOverdue(overdue)}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-sd-accent/35 bg-sd-accent-soft px-3 py-1.5 text-xs font-bold text-sd-accent-fg shadow-2xs transition hover:bg-sd-accent/15 active:scale-95 disabled:opacity-50"
                    >
                      <Send className="h-3 w-3 text-sd-accent" />
                      <span>Nudge</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Live Rotation & Dibs Inbox Strip (lazy-loaded only when items/requests exist) */}
          {(initialIncomingRequests.length > 0 ||
            initialBorrowedItems.length > 0) && (
            <HomeRotationStrip
              initialIncomingRequests={initialIncomingRequests}
              initialBorrowedItems={initialBorrowedItems}
              onFeedback={handleStripFeedback}
              onPendingCountChange={handlePendingCountChange}
              onApproveOptimisticItem={handleApproveOptimisticItem}
              onRollbackOptimisticItem={handleRollbackOptimisticItem}
            />
          )}

          {/* Segmented Control: My Closet vs. Private Wishlist */}
          <div className="mt-3.5 grid grid-cols-2 rounded-2xl border border-sd-border bg-sd-subtle p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setActiveTab("closet")}
              className={cn(
                "flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl py-2 transition active:scale-[0.98]",
                activeTab === "closet"
                  ? "bg-sd-primary text-sd-primary-fg shadow-card"
                  : "text-sd-ink-muted hover:text-sd-ink"
              )}
            >
              <Shirt className="h-3.5 w-3.5" />
              <span>My Closet ({items.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("wishlist")}
              className={cn(
                "flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl py-2 transition active:scale-[0.98]",
                activeTab === "wishlist"
                  ? "bg-sd-primary text-sd-primary-fg shadow-card"
                  : "text-sd-ink-muted hover:text-sd-ink"
              )}
            >
              <Heart className="h-3.5 w-3.5 fill-sd-accent text-sd-accent" />
              <span>Wishlist ({wishlistItems.length}) ✨</span>
            </button>
          </div>

          {/* Success toast / feedback banner */}
          {shareFeedback && (
            <div className="mt-3 flex items-center gap-2 rounded-2xl border border-sd-success/30 bg-sd-success-soft p-3 text-xs font-semibold text-sd-success animate-in fade-in duration-200">
              <Check className="h-4 w-4 shrink-0 text-sd-success" />
              <span>{shareFeedback}</span>
            </div>
          )}

          {/* Category Pills (horizontal scroll) */}
          <div className="hide-scrollbar -mx-1 mt-3.5 flex gap-1.5 overflow-x-auto px-1 py-1">
            {CATEGORIES.map((cat) => {
              const isActive = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() =>
                    setFilters((prev) => ({
                      ...prev,
                      category:
                        cat === "All" ? "all" : (cat as CategoryFilterOption),
                    }))
                  }
                  className={cn(
                    "min-h-[36px] shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-bold tracking-tight transition active:scale-95",
                    isActive
                      ? "bg-sd-primary text-sd-primary-fg shadow-card"
                      : "border border-sd-border bg-sd-surface text-sd-ink-muted hover:border-sd-border-strong hover:text-sd-ink"
                  )}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Fuzzy Search Bar (Filters title and tags) */}
          <div className="mt-3 mb-2.5">
            <IconInput
              icon={Search}
              type="search"
              placeholder={
                activeTab === "closet"
                  ? "Search wardrobe by title or #tag..."
                  : "Search wishlist by title, owner, or #tag..."
              }
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label={
                activeTab === "closet"
                  ? "Search your wardrobe"
                  : "Search your wishlist"
              }
            />
          </div>

          {/* Feed Controls (2-grid / 3-grid toggle + My Size Only + Comprehensive Sort & Filter) */}
          <FeedControls
            storageKey="sharedrobe_grid_mydrobe"
            gridCols={gridCols}
            onGridChange={setGridCols}
            filters={filters}
            onFiltersChange={setFilters}
            userSizes={userSizes}
            totalCount={
              activeTab === "closet" ? items.length : wishlistItems.length
            }
            filteredCount={
              activeTab === "closet"
                ? filteredItems.length
                : filteredWishlistItems.length
            }
            className="mb-2.5"
          />

          {/* Quick Actions Bar (Closet tab: Fit Roulette + Select Mode) */}
          {activeTab === "closet" && items.length > 0 && (
            <div className="mb-3 flex items-center justify-between gap-2 rounded-2xl border border-sd-border bg-sd-subtle/85 px-2.5 py-2">
              <div className="flex items-center gap-1.5">
                {!isSelectMode && (
                  <button
                    type="button"
                    onClick={() => setIsRouletteOpen(true)}
                    className="flex min-h-[36px] items-center gap-1.5 rounded-xl border border-sd-accent/25 bg-sd-accent-soft px-3 py-1.5 text-xs font-bold text-sd-accent-fg shadow-2xs transition hover:bg-sd-accent/15 active:scale-95"
                  >
                    <Dices size={14} />
                    <span>Fit Roulette 🎲</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setIsSelectMode(!isSelectMode);
                    setSelectedItemIds([]);
                  }}
                  className={cn(
                    "flex min-h-[36px] items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold shadow-2xs transition active:scale-95",
                    isSelectMode
                      ? "border border-sd-accent/35 bg-sd-accent-soft text-sd-accent-fg"
                      : "border border-sd-border bg-sd-surface text-sd-ink hover:border-sd-border-strong"
                  )}
                >
                  <CheckSquare
                    size={13}
                    className="text-sd-accent"
                  />
                  <span>{isSelectMode ? "Exit Select Mode" : "Select Mode"}</span>
                </button>
              </div>

              {isSelectMode ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSelectAllToggle}
                    className="min-h-[34px] rounded-xl border border-sd-border bg-sd-surface px-2.5 py-1 text-[11px] font-bold text-sd-ink transition hover:border-sd-border-strong"
                  >
                    {selectedItemIds.length === filteredItems.length &&
                    filteredItems.length > 0
                      ? "Deselect All"
                      : "Select All"}
                  </button>
                  <span className="font-mono text-xs font-extrabold text-sd-accent">
                    {selectedItemIds.length} selected
                  </span>
                </div>
              ) : (
                <span className="truncate text-[11px] font-medium text-sd-ink-muted">
                  Spin or batch
                </span>
              )}
            </div>
          )}

          {/* Bulk feedback notification banner */}
          {bulkFeedback && (
            <div className="mb-3 flex items-center gap-2 rounded-2xl border border-sd-success/30 bg-sd-success-soft p-3 text-xs font-semibold text-sd-success animate-in fade-in duration-200">
              <Check className="h-4 w-4 shrink-0 text-sd-success" />
              <span>{bulkFeedback}</span>
            </div>
          )}

          {/* Wardrobe Items Display */}
          <div className="flex-1">
            {activeTab === "closet" ? (
              filteredItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-[22px] border border-dashed border-sd-border-strong bg-sd-surface px-4 py-8 text-center shadow-card">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sd-accent-soft text-sd-accent shadow-2xs">
                    <Shirt className="h-6 w-6 stroke-[2]" />
                  </div>
                  <h3 className="mt-3 font-display text-base font-bold text-sd-ink">
                    {items.length === 0
                      ? "Your closet is ready for its first drop ✨"
                      : searchQuery.trim()
                      ? `No items match "${searchQuery.trim()}"`
                      : filters.mySizeOnly
                      ? "No pieces match your sizes"
                      : `No matching items found`}
                  </h3>
                  <p className="mt-1 max-w-xs text-xs text-sd-ink-muted">
                    {items.length === 0
                      ? "Tap the + button above to upload garments to your personal wardrobe."
                      : searchQuery.trim()
                      ? "Try searching a different item title or aesthetic #tag."
                      : filters.mySizeOnly
                      ? "Try toggling 'My Size Only' off or updating your standard sizes in Profile."
                      : "Try switching categories or resetting your filters to see more pieces."}
                  </p>
                  {searchQuery.trim() ? (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="mt-4 flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-sd-primary px-4 py-2 text-xs font-bold text-sd-primary-fg shadow-card transition hover:bg-sd-primary-hover active:scale-95"
                    >
                      <RotateCcw size={13} />
                      <span>Clear Search</span>
                    </button>
                  ) : filters.mySizeOnly ? (
                    <div className="mt-4 flex flex-col items-center justify-center gap-2 sm:flex-row">
                      <button
                        type="button"
                        onClick={() => {
                          setFilters((prev) => ({ ...prev, mySizeOnly: false }));
                          try {
                            localStorage.setItem(
                              "sharedrobe_grid_mydrobe_my_size",
                              "false"
                            );
                          } catch {}
                        }}
                        className="flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-sd-primary px-4 py-2 text-xs font-bold text-sd-primary-fg shadow-card transition hover:bg-sd-primary-hover active:scale-95"
                      >
                        <RotateCcw size={13} />
                        <span>Turn Off &apos;My Size Only&apos;</span>
                      </button>
                      <Link
                        href="/profile"
                        className="flex min-h-[44px] items-center gap-1.5 rounded-2xl border border-sd-border bg-sd-subtle px-3.5 py-2 text-xs font-bold text-sd-ink shadow-2xs transition hover:border-sd-border-strong active:scale-95"
                      >
                        <User size={13} className="text-sd-accent" />
                        <span>Update Sizes in Profile →</span>
                      </Link>
                    </div>
                  ) : items.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setFilters(DEFAULT_GARMENT_FILTERS);
                        setSearchQuery("");
                      }}
                      className="mt-4 flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-sd-primary px-4 py-2 text-xs font-bold text-sd-primary-fg shadow-card transition hover:bg-sd-primary-hover active:scale-95"
                    >
                      <RotateCcw size={13} />
                      <span>Reset All Filters</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsModalOpen(true)}
                      className="mt-4 flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-sd-primary px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-sd-primary-fg shadow-editorial transition hover:bg-sd-primary-hover active:scale-95"
                    >
                      <Plus size={14} /> Add Item
                    </button>
                  )}
                </div>
              ) : (
                <div
                  className={cn(
                    "grid",
                    gridCols === 3 ? "grid-cols-3 gap-2" : "grid-cols-2 gap-3"
                  )}
                >
                  {filteredItems.map((item, idx) => (
                    <ClosetGarmentCard
                      key={item.id}
                      item={item}
                      idx={idx}
                      gridCols={gridCols}
                      isSelectMode={isSelectMode}
                      isSelected={selectedItemIds.includes(item.id)}
                      onToggleSelect={toggleSelectItem}
                      onShareNative={handleShareCard}
                      onOpenShare={handleOpenShare}
                    />
                  ))}
                </div>
              )
            ) : /* WISHLIST TAB VIEW */
            filteredWishlistItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-[22px] border border-dashed border-sd-border-strong bg-sd-surface p-8 text-center shadow-card">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sd-accent-soft text-sd-accent shadow-2xs">
                  <Heart className="h-6 w-6 fill-sd-accent/25 stroke-[2]" />
                </div>
                <h3 className="mt-3 font-display text-base font-bold text-sd-ink">
                  {wishlistItems.length === 0
                    ? "Your wishlist is empty"
                    : searchQuery.trim()
                    ? `No bookmarks match "${searchQuery.trim()}"`
                    : filters.mySizeOnly
                    ? "No wishlisted pieces match your sizes"
                    : "No matching wishlist items"}
                </h3>
                <p className="mt-1 max-w-xs text-xs text-sd-ink-muted">
                  {wishlistItems.length === 0
                    ? "Explore garments shared across your circles and tap the heart icon to save your private bookmarks."
                    : searchQuery.trim()
                    ? "Try searching a different item title, owner, or #tag."
                    : filters.mySizeOnly
                    ? "Try toggling 'My Size Only' off or updating your sizing in Profile."
                    : "Try switching categories or resetting your filters."}
                </p>
                {wishlistItems.length === 0 ? (
                  <Link
                    href="/sharedrobe"
                    className="mt-4 flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-sd-primary px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-sd-primary-fg shadow-editorial transition hover:bg-sd-primary-hover active:scale-95"
                  >
                    <Sparkles size={13} />
                    <span>Explore Circles →</span>
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setFilters(DEFAULT_GARMENT_FILTERS);
                      setSearchQuery("");
                    }}
                    className="mt-4 flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-sd-primary px-4 py-2 text-xs font-bold text-sd-primary-fg shadow-card transition hover:bg-sd-primary-hover active:scale-95"
                  >
                    <RotateCcw size={13} />
                    <span>Reset All Filters</span>
                  </button>
                )}
              </div>
            ) : (
              <div
                className={cn(
                  "grid",
                  gridCols === 3 ? "grid-cols-3 gap-2" : "grid-cols-2 gap-3"
                )}
              >
                {filteredWishlistItems.map((w, idx) => (
                  <WishlistGarmentCard
                    key={w.wishlistId}
                    w={w}
                    idx={idx}
                    gridCols={gridCols}
                    onRemoveWishlist={handleRemoveWishlistItem}
                    onShareNative={handleShareCard}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Bulk Select Floating Action Bar (Docked above bottom nav) */}
        {isSelectMode && (
          <div className="fixed right-0 bottom-20 left-0 z-40 px-4 pb-safe">
            <div className="mx-auto max-w-md rounded-[22px] border border-sd-border-strong bg-sd-surface/95 p-3 shadow-editorial backdrop-blur-md animate-in slide-in-from-bottom duration-200">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-extrabold text-sd-ink">
                  {selectedItemIds.length} item
                  {selectedItemIds.length === 1 ? "" : "s"} selected
                </span>
                <span className="text-[10px] font-medium text-sd-ink-muted">
                  Batch closet actions
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  disabled={selectedItemIds.length === 0 || isBulkPending}
                  onClick={() => setIsQuickDropOpen(true)}
                  className="flex min-h-[40px] items-center justify-center gap-1 rounded-xl border border-sd-accent/40 bg-sd-accent-soft px-2 py-2 text-[10px] font-bold text-sd-accent-fg shadow-2xs transition hover:bg-sd-accent/15 active:scale-95 disabled:opacity-50 sm:text-[11px]"
                >
                  <Users size={12} className="shrink-0" />
                  <span className="truncate">Share to Circle</span>
                </button>

                <button
                  type="button"
                  disabled={selectedItemIds.length === 0 || isBulkPending}
                  onClick={() => handleBulkLaundry(true)}
                  className="flex min-h-[40px] items-center justify-center gap-1 rounded-xl border border-sd-accent/30 bg-sd-accent-soft px-2 py-2 text-[10px] font-bold text-sd-accent-fg shadow-2xs transition hover:bg-sd-accent/20 active:scale-95 disabled:opacity-50 sm:text-[11px]"
                >
                  <Shirt size={12} className="shrink-0" />
                  <span className="truncate">Mark as Laundry</span>
                </button>

                <button
                  type="button"
                  disabled={selectedItemIds.length === 0 || isBulkPending}
                  onClick={() => handleBulkLaundry(false)}
                  className="flex min-h-[40px] items-center justify-center gap-1 rounded-xl bg-sd-primary px-2 py-2 text-[10px] font-bold text-sd-primary-fg shadow-2xs transition hover:bg-sd-primary-hover active:scale-95 disabled:opacity-50 sm:text-[11px]"
                >
                  <Check size={12} strokeWidth={2.5} className="shrink-0" />
                  <span className="truncate">Mark Available</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Persistent Bottom Nav Docked as Part of the Screen */}
        <BottomNav
          pendingBadgeCount={pendingSocialCount + liveIncomingCount}
        />
      </main>

      {/* Add Item Modal (lazy chunk loaded only when opened) */}
      {isModalOpen && (
        <AddItemModal
          isOpen={isModalOpen}
          onClose={handleModalClose}
          onSuccess={handleItemAdded}
          userSizes={userSizes}
          circles={initialCircles}
        />
      )}

      {/* Share Item to Circles Modal (lazy chunk loaded only when opened) */}
      {isShareModalOpen && selectedItemToShare && (
        <ShareItemModal
          item={selectedItemToShare}
          isOpen={isShareModalOpen}
          onClose={() => setIsShareModalOpen(false)}
          onSuccess={handleShareSuccess}
        />
      )}

      {/* Fit Roulette Modal (lazy chunk loaded only when opened) */}
      {isRouletteOpen && (
        <FitRouletteModal
          isOpen={isRouletteOpen}
          onClose={() => setIsRouletteOpen(false)}
          items={items}
          fromPath="/"
        />
      )}

      {/* Circle Quick Drop Modal (lazy chunk loaded only when opened) */}
      {isQuickDropOpen && (
        <CircleQuickDropModal
          isOpen={isQuickDropOpen}
          onClose={() => setIsQuickDropOpen(false)}
          mode="select-circle"
          circles={initialCircles}
          preselectedItemIds={selectedItemIds}
          onSuccess={handleQuickDropSuccess}
        />
      )}
    </div>
  );
}
