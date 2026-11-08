"use client";

import { useState, useTransition, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Shirt, Tag, Sparkles, Share2, Check, RotateCcw, Search, Heart, CheckSquare, Clock, Send, User } from "lucide-react";
import BottomNav from "@/components/BottomNav";
import AddItemModal from "@/components/AddItemModal";
import ShareItemModal from "@/components/ShareItemModal";
import ScreenHeader from "@/components/ui/ScreenHeader";
import IconInput from "@/components/ui/IconInput";
import FeedControls, {
  type GridColumns,
} from "@/components/FeedControls";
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
}

interface MyDrobeClientProps {
  initialItems: WardrobeItem[];
  userId: string;
  userSizes?: UserSizes | null;
  initialWishlistItems?: WishlistItemData[];
  initialOverdueItems?: OverdueLentItem[];
}

export default function MyDrobeClient({
  initialItems,
  userSizes: initialUserSizes = null,
  initialWishlistItems = [],
  initialOverdueItems = [],
}: MyDrobeClientProps) {
  const [items, setItems] = useState<WardrobeItem[]>(initialItems);

  const [activeTab, setActiveTab] = useState<"closet" | "wishlist">("closet");
  const [wishlistItems, setWishlistItems] = useState<WishlistItemData[]>(
    initialWishlistItems
  );
  const [gridCols, setGridCols] = useState<GridColumns>(2);
  const [filters, setFilters] = useState<GarmentFilterState>(DEFAULT_GARMENT_FILTERS);
  const [searchQuery, setSearchQuery] = useState("");
  const [userSizes, setUserSizes] = useState<UserSizes | null>(initialUserSizes);

  // Bulk Laundry Select Mode state
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [isBulkPending, startBulkTransition] = useTransition();
  const [bulkFeedback, setBulkFeedback] = useState<string | null>(null);

  const toggleSelectItem = (itemId: string) => {
    setSelectedItemIds((prev) =>
      prev.includes(itemId)
        ? prev.filter((id) => id !== itemId)
        : [...prev, itemId]
    );
  };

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

      // Optimistic state update
      setItems((prev) =>
        prev.map((item) =>
          selectedItemIds.includes(item.id)
            ? {
                ...item,
                status: targetStatus,
                borrowedBy: null,
                borrowerName: null,
              }
            : item
        )
      );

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
          setBulkFeedback(res.error || "Failed to update bulk laundry status.");
          setTimeout(() => setBulkFeedback(null), 4000);
        }
      } catch (err) {
        console.error("Bulk laundry update failed:", err);
        setBulkFeedback("An error occurred during bulk update.");
        setTimeout(() => setBulkFeedback(null), 4000);
      }
    });
  };

  useEffect(() => {
    if (!userSizes) {
      getUserSizes().then((res) => {
        if (res.success && res.data) {
          setUserSizes(res.data);
        }
      });
    }
  }, [userSizes]);

  useEffect(() => {
    if (initialWishlistItems.length === 0) {
      getWishlistItems().then((res) => {
        if (res.success && res.data) {
          setWishlistItems(res.data);
        }
      });
    }
  }, [initialWishlistItems]);

  // Overdue Lent Items State & Proactive Nudge Handlers
  const [overdueItems, setOverdueItems] = useState<OverdueLentItem[]>(initialOverdueItems);
  const [activeNudgeActionId, setActiveNudgeActionId] = useState<string | null>(null);

  useEffect(() => {
    if (initialOverdueItems.length === 0) {
      getOverdueLentItems().then((res) => {
        if (res.success && res.data) {
          setOverdueItems(res.data);
        }
      });
    }
  }, [initialOverdueItems]);

  const handleResolveOverdue = async (overdue: OverdueLentItem) => {
    setActiveNudgeActionId(`resolve-${overdue.id}`);
    setOverdueItems((prev) => prev.filter((item) => item.id !== overdue.id));
    setItems((prev) =>
      prev.map((item) =>
        item.id === overdue.id
          ? { ...item, status: "Available", borrowedBy: null, borrowerName: null }
          : item
      )
    );

    try {
      const res = await resolveBorrowDrama({ itemId: overdue.id });
      if (res.success) {
        setShareFeedback(`🎉 "${overdue.title}" is back in your closet & marked Available!`);
        setTimeout(() => setShareFeedback(null), 4000);
        router.refresh();
      } else {
        setOverdueItems((prev) => [overdue, ...prev]);
        setShareFeedback(res.error || "Could not resolve return status.");
        setTimeout(() => setShareFeedback(null), 4000);
      }
    } catch (err) {
      console.error("Resolve overdue failed:", err);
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
        setShareFeedback(`💌 Sent a gentle return nudge to ${overdue.borrowerName}!`);
        setTimeout(() => setShareFeedback(null), 4000);
      } else {
        setShareFeedback(res.error || `Could not nudge ${overdue.borrowerName}.`);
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

  const handleRemoveWishlistItem = async (itemId: string) => {
    const itemToRemove = wishlistItems.find((w) => w.item.id === itemId);
    if (!itemToRemove) return;

    // Optimistically remove
    setWishlistItems((prev) => prev.filter((w) => w.item.id !== itemId));

    try {
      const res = await toggleWishlistItem(itemId);
      if (!res.success) {
        // Rollback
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
  };

  const activeCategory = filters.category === "all" ? "All" : filters.category;
  const [isModalOpen, setIsModalOpen] = useState(() => {
    if (typeof window === "undefined") return false;
    const params = new URLSearchParams(window.location.search);
    const hasDuplicate = Boolean(
      localStorage.getItem("sharedrobe_duplicate_item")
    );
    return params.get("action") === "add_item" || hasDuplicate;
  });
  const [selectedItemToShare, setSelectedItemToShare] = useState<WardrobeItem | null>(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  const [, startTransition] = useTransition();
  const router = useRouter();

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

  const handleOpenShare = (item: WardrobeItem) => {
    setSelectedItemToShare(item);
    setIsShareModalOpen(true);
  };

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

  const filteredItems = filterAndSortGarments(
    items,
    filters,
    userSizes,
    searchQuery
  );

  const filteredWishlistItems = wishlistItems.filter((w) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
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

  return (
    <div className="flex min-h-dvh flex-col items-center bg-linen sm:py-6">
      {/* Responsive App Shell: Full-width on mobile devices, centered card on desktops */}
      <main className="relative flex w-full max-w-md flex-1 flex-col justify-between bg-buttercream sm:rounded-[32px] sm:border sm:border-border-neutral sm:shadow-2xl">
        <div className="flex-1 p-4 sm:p-5 pb-8 sm:pb-8">
          {/* Screen Header */}
          <ScreenHeader
            meta="Personal Closet"
            title="MyDrobe"
            action={
              activeTab === "closet" ? (
                <button
                  type="button"
                  onClick={() => setIsModalOpen(true)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-french-navy text-white shadow-md transition active:scale-95 hover:bg-french-navy-hover"
                  title="Add clothing to wardrobe"
                >
                  <Plus className="h-5 w-5 stroke-[2.5]" />
                </button>
              ) : (
                <Link
                  href="/sharedrobe"
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-dusty-lilac text-white shadow-md transition active:scale-95 hover:bg-dusty-lilac/90"
                  title="Explore Circles"
                >
                  <Sparkles className="h-5 w-5 stroke-[2.5]" />
                </Link>
              )
            }
          />

          {/* Proactive Sticky Nudge Banner for Overdue Lent Items */}
          {overdueItems.length > 0 && (
            <div className="sticky top-2 z-30 mt-3 space-y-2">
              {overdueItems.map((overdue) => (
                <div
                  key={overdue.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-2xl border-2 border-dusty-lilac bg-buttercream/95 p-3.5 shadow-md backdrop-blur-md animate-in slide-in-from-top-2 duration-200"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-dusty-lilac/40 bg-chalk shadow-2xs">
                      <Image
                        src={overdue.imageUrl}
                        alt={overdue.title}
                        fill
                        unoptimized
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-md bg-dusty-lilac/15 px-1.5 py-0.2 font-mono text-[9px] font-extrabold text-dusty-lilac uppercase">
                          <Clock className="h-2.5 w-2.5" />
                          Lent {overdue.daysLent}d ago
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs font-extrabold text-midnight-slate truncate">
                        Did{" "}
                        <span className="text-french-navy font-black">
                          {overdue.borrowerName}
                        </span>{" "}
                        return your{" "}
                        <span className="text-dusty-lilac font-black">
                          {overdue.title}
                        </span>{" "}
                        yet?
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                    <button
                      type="button"
                      disabled={activeNudgeActionId === `resolve-${overdue.id}`}
                      onClick={() => handleResolveOverdue(overdue)}
                      className="inline-flex items-center gap-1 rounded-xl bg-french-navy px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-french-navy-hover active:scale-95 disabled:opacity-50"
                    >
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      <span>Resolve</span>
                    </button>

                    <button
                      type="button"
                      disabled={activeNudgeActionId === `nudge-${overdue.id}`}
                      onClick={() => handleNudgeOverdue(overdue)}
                      className="inline-flex items-center gap-1 rounded-xl border border-dusty-lilac bg-chalk px-3 py-1.5 text-xs font-bold text-dusty-lilac shadow-xs transition hover:bg-dusty-lilac/10 active:scale-95 disabled:opacity-50"
                    >
                      <Send className="h-3 w-3 text-dusty-lilac" />
                      <span>Nudge</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Segmented Control: My Closet vs. Private Wishlist */}
          <div className="mt-3 grid grid-cols-2 rounded-2xl border border-border-neutral bg-chalk p-1 text-xs font-bold shadow-2xs">
            <button
              type="button"
              onClick={() => setActiveTab("closet")}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-xl py-2 transition active:scale-[0.98]",
                activeTab === "closet"
                  ? "bg-french-navy text-white shadow-xs"
                  : "text-muted hover:text-midnight-slate"
              )}
            >
              <Shirt className="h-3.5 w-3.5" />
              <span>My Closet ({items.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("wishlist")}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-xl py-2 transition active:scale-[0.98]",
                activeTab === "wishlist"
                  ? "bg-french-navy text-white shadow-xs"
                  : "text-muted hover:text-midnight-slate"
              )}
            >
              <Heart className="h-3.5 w-3.5 fill-rose-500 text-rose-500" />
              <span>Wishlist ({wishlistItems.length}) ✨</span>
            </button>
          </div>

          {/* Lookbook Builder Studio CTA Card (Only in Closet view) */}
          {activeTab === "closet" && (
            <Link
              href="/outfits/builder?from=/"
              className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-dusty-lilac/50 bg-gradient-to-r from-dusty-lilac/20 via-chalk to-buttercream px-3.5 py-3 shadow-xs transition hover:border-dusty-lilac hover:shadow-sm active:scale-[0.99]"
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-dusty-lilac text-white shadow-xs">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-extrabold text-midnight-slate">
                    Lookbook Studio • Favorite Outfits ✨
                  </p>
                  <p className="text-[11px] text-muted">
                    Style looks from your closet & friends&apos; circle racks
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-xl bg-french-navy px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-xs">
                Build Look →
              </span>
            </Link>
          )}

          {/* Success toast / feedback banner */}
          {shareFeedback && (
            <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-xs font-semibold text-emerald-900 animate-in fade-in duration-200">
              <Check className="h-4 w-4 shrink-0 text-emerald-600" />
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
                  className={`shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-bold tracking-tight transition ${
                    isActive
                      ? "bg-french-navy text-white shadow-sm"
                      : "border border-border-neutral bg-chalk text-muted hover:text-midnight-slate"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Fuzzy Search Bar (Filters title and tags) */}
          <div className="mt-3.5 mb-2.5">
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

          {/* Bulk Laundry Mode Toolbar (Closet tab) */}
          {activeTab === "closet" && items.length > 0 && (
            <div className="mb-2.5 flex items-center justify-between gap-2 rounded-xl border border-border-neutral bg-chalk/80 px-3 py-2">
              <button
                type="button"
                onClick={() => {
                  setIsSelectMode(!isSelectMode);
                  setSelectedItemIds([]);
                }}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition shadow-2xs active:scale-95",
                  isSelectMode
                    ? "border border-rose-200 bg-rose-50 text-rose-700"
                    : "border border-border-neutral bg-white text-french-navy hover:bg-buttercream"
                )}
              >
                <CheckSquare
                  size={13}
                  className={isSelectMode ? "text-rose-600" : "text-dusty-lilac"}
                />
                <span>{isSelectMode ? "Exit Select Mode" : "Select Mode"}</span>
              </button>

              {isSelectMode ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSelectAllToggle}
                    className="rounded-lg border border-border-neutral bg-white px-2 py-1 text-[11px] font-bold text-french-navy transition hover:bg-buttercream"
                  >
                    {selectedItemIds.length === filteredItems.length &&
                    filteredItems.length > 0
                      ? "Deselect All"
                      : "Select All"}
                  </button>
                  <span className="font-mono text-xs font-extrabold text-dusty-lilac">
                    {selectedItemIds.length} selected
                  </span>
                </div>
              ) : (
                <span className="text-[11px] font-medium text-muted">
                  Tap to batch mark laundry
                </span>
              )}
            </div>
          )}

          {/* Bulk feedback notification banner */}
          {bulkFeedback && (
            <div className="mb-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-xs font-semibold text-emerald-900 animate-in fade-in duration-200">
              <Check className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>{bulkFeedback}</span>
            </div>
          )}

        {/* Wardrobe Items Display */}
        <div className="flex-1">
          {activeTab === "closet" ? (
            filteredItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border-strong bg-chalk py-6 px-4 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-buttercream text-dusty-lilac shadow-sm">
                <Shirt className="h-6 w-6 stroke-[2]" />
              </div>
              <h3 className="mt-3 text-sm font-bold text-midnight-slate">
                {items.length === 0
                  ? "Your closet database is empty"
                  : searchQuery.trim()
                  ? `No items match "${searchQuery.trim()}"`
                  : filters.mySizeOnly
                  ? "No pieces match your sizes"
                  : `No matching items found`}
              </h3>
              <p className="mt-1 text-xs text-muted">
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
                  className="mt-4 flex items-center gap-1.5 rounded-xl bg-french-navy px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-french-navy-hover"
                >
                  <RotateCcw size={13} />
                  <span>Clear Search</span>
                </button>
              ) : filters.mySizeOnly ? (
                <div className="mt-4 flex flex-col sm:flex-row items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setFilters((prev) => ({ ...prev, mySizeOnly: false }));
                      try {
                        localStorage.setItem("sharedrobe_grid_mydrobe_my_size", "false");
                      } catch {}
                    }}
                    className="flex items-center gap-1.5 rounded-xl bg-french-navy px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-french-navy-hover active:scale-95"
                  >
                    <RotateCcw size={13} />
                    <span>Turn Off &apos;My Size Only&apos;</span>
                  </button>
                  <Link
                    href="/profile"
                    className="flex items-center gap-1 rounded-xl border border-border-neutral bg-white px-3.5 py-2 text-xs font-bold text-french-navy shadow-2xs transition hover:bg-buttercream active:scale-95"
                  >
                    <User size={13} className="text-dusty-lilac" />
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
                  className="mt-4 flex items-center gap-1.5 rounded-xl bg-french-navy px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-french-navy-hover"
                >
                  <RotateCcw size={13} />
                  <span>Reset All Filters</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsModalOpen(true)}
                  className="mt-4 flex items-center gap-1.5 rounded-xl bg-french-navy px-4 py-2 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition hover:bg-french-navy-hover"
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
              {filteredItems.map((item) => {
                const isSelected = selectedItemIds.includes(item.id);
                return (
                <div
                  key={item.id}
                  onClick={() => {
                    if (isSelectMode) {
                      toggleSelectItem(item.id);
                    }
                  }}
                  className={cn(
                    "group relative flex flex-col overflow-hidden rounded-2xl border bg-chalk shadow-xs transition hover:shadow-md",
                    isSelectMode ? "cursor-pointer" : "",
                    isSelected
                      ? "border-french-navy ring-2 ring-french-navy/40 bg-buttercream/50"
                      : "border-border-neutral hover:border-french-navy/40"
                  )}
                >
                  {/* Select Mode Checkbox Overlay */}
                  {isSelectMode && (
                    <div className="absolute top-2 left-2 z-20">
                      <div
                        className={cn(
                          "flex h-5 w-5 items-center justify-center rounded-md border shadow-xs transition",
                          isSelected
                            ? "border-french-navy bg-french-navy text-white"
                            : "border-border-strong bg-white/90 text-transparent"
                        )}
                      >
                        <Check size={12} strokeWidth={3} />
                      </div>
                    </div>
                  )}

                  <Link
                    href={isSelectMode ? "#" : `/items/${item.id}`}
                    onClick={(e) => {
                      if (isSelectMode) {
                        e.preventDefault();
                        toggleSelectItem(item.id);
                      }
                    }}
                    className="flex flex-1 flex-col focus:outline-hidden"
                  >
                    <div className="relative aspect-[4/5] w-full overflow-hidden bg-buttercream">
                      <Image
                        src={item.image_url}
                        alt={item.title}
                        fill
                        unoptimized
                        className="object-cover transition duration-300 group-hover:scale-105"
                      />

                      {/* Visual Status Badges if not Available */}
                      {item.status && item.status !== "Available" && (
                        <div className="absolute top-1.5 left-1.5 z-10">
                          <span
                            className={cn(
                              "inline-flex items-center gap-0.5 rounded-md font-mono font-bold shadow-xs backdrop-blur-xs",
                              gridCols === 3
                                ? "px-1 py-0.2 text-[8px]"
                                : "px-1.5 py-0.5 text-[9px]",
                              item.status === "Lent Out"
                                ? "border border-dusty-lilac bg-dusty-lilac/95 text-white"
                                : "border border-amber-400 bg-amber-500/95 text-white"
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
                          "absolute top-1.5 right-1.5 rounded-md border border-border-neutral bg-buttercream/90 font-mono font-bold text-french-navy backdrop-blur-xs",
                          gridCols === 3
                            ? "px-1 py-0.2 text-[8px]"
                            : "px-1.5 py-0.5 text-[10px]"
                        )}
                      >
                        {item.category}
                      </div>
                    </div>

                    <div className={cn(gridCols === 3 ? "p-2 pb-0.5" : "p-3 pb-1")}>
                      <div className="flex items-center justify-between gap-1">
                        <h3
                          className={cn(
                            "truncate font-bold text-midnight-slate group-hover:text-french-navy transition-colors",
                            gridCols === 3 ? "text-[11px]" : "text-xs"
                          )}
                        >
                          {item.title}
                        </h3>
                        {item.size && (
                          <span className="shrink-0 rounded-md bg-chalk px-1 py-0.2 font-mono text-[8px] font-bold text-french-navy border border-border-neutral">
                            {item.size}
                          </span>
                        )}
                      </div>
                      {item.tags && item.tags.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {item.tags
                            .slice(0, gridCols === 3 ? 1 : 2)
                            .map((tag) => (
                              <span
                                key={tag}
                                className="inline-flex items-center gap-0.5 rounded-md border border-border-neutral bg-buttercream px-1 py-0.2 font-mono text-[8px] text-muted"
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
                    <div className="mt-1.5 flex items-center justify-between border-t border-border-neutral/60 pt-1.5 gap-1">
                      <span className="font-mono text-[9px] text-muted truncate max-w-[50px]">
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
                          onClick={async (e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            const res = await shareViaNativeApi({
                              title: item.title,
                              text: `Check out "${item.title}" on ShareDrobe!`,
                              url: `/items/${item.id}`,
                            });
                            setShareFeedback(res.message);
                            setTimeout(() => setShareFeedback(null), 3500);
                          }}
                          className={cn(
                            "flex items-center justify-center rounded-lg border border-border-neutral bg-chalk font-bold text-french-navy transition hover:border-french-navy hover:bg-buttercream shadow-2xs active:scale-95",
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
                            handleOpenShare(item);
                          }}
                          className={cn(
                            "flex items-center justify-center rounded-lg border border-border-neutral bg-buttercream font-bold text-french-navy transition hover:border-french-navy hover:bg-french-navy hover:text-white shadow-2xs active:scale-95",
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
            })}
            </div>
          )
        ) : (
            /* WISHLIST TAB VIEW */
            filteredWishlistItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border-strong bg-chalk p-8 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-rose-500 shadow-xs">
                  <Heart className="h-6 w-6 fill-rose-500/20 stroke-[2]" />
                </div>
                <h3 className="mt-3 text-sm font-bold text-midnight-slate">
                  {wishlistItems.length === 0
                    ? "Your wishlist is empty"
                    : searchQuery.trim()
                    ? `No bookmarks match "${searchQuery.trim()}"`
                    : filters.mySizeOnly
                    ? "No wishlisted pieces match your sizes"
                    : "No matching wishlist items"}
                </h3>
                <p className="mt-1 text-xs text-muted max-w-xs">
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
                    className="mt-4 flex items-center gap-1.5 rounded-xl bg-french-navy px-4 py-2 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition hover:bg-french-navy-hover active:scale-95"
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
                    className="mt-4 flex items-center gap-1.5 rounded-xl bg-french-navy px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-french-navy-hover active:scale-95"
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
                {filteredWishlistItems.map((w) => (
                  <div
                    key={w.wishlistId}
                    className="group relative flex flex-col overflow-hidden rounded-2xl border border-border-neutral bg-chalk shadow-xs transition hover:shadow-md hover:border-french-navy/40"
                  >
                    <Link
                      href={`/items/${w.item.id}?from=/`}
                      className="flex flex-1 flex-col focus:outline-hidden"
                    >
                      <div className="relative aspect-[4/5] w-full overflow-hidden bg-buttercream">
                        <Image
                          src={w.item.image_url}
                          alt={w.item.title}
                          fill
                          unoptimized
                          className="object-cover transition duration-300 group-hover:scale-105"
                        />

                        {/* Remove from Wishlist Button Overlay Top-Right */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleRemoveWishlistItem(w.item.id);
                          }}
                          aria-label={`Remove ${w.item.title} from wishlist`}
                          title="Remove from wishlist"
                          className={cn(
                            "absolute z-10 flex items-center justify-center rounded-full bg-buttercream/95 text-rose-500 shadow-xs transition hover:bg-rose-50 active:scale-90 backdrop-blur-xs",
                            gridCols === 3
                              ? "top-1.5 right-1.5 h-6 w-6"
                              : "top-2 right-2 h-7 w-7"
                          )}
                        >
                          <Heart
                            className={cn(
                              "fill-rose-500 text-rose-500",
                              gridCols === 3 ? "h-3 w-3" : "h-3.5 w-3.5"
                            )}
                          />
                        </button>

                        {/* Category Pill Top-Left */}
                        <div
                          className={cn(
                            "absolute top-1.5 left-1.5 rounded-md border border-border-neutral bg-buttercream/90 font-mono font-bold text-french-navy backdrop-blur-xs",
                            gridCols === 3
                              ? "px-1 py-0.2 text-[8px]"
                              : "px-1.5 py-0.5 text-[10px]"
                          )}
                        >
                          {w.item.category}
                        </div>
                      </div>

                      <div className={cn(gridCols === 3 ? "p-2 pb-0.5" : "p-3 pb-1")}>
                        <div className="flex items-center justify-between gap-1">
                          <h3
                            className={cn(
                              "truncate font-bold text-midnight-slate group-hover:text-french-navy transition-colors",
                              gridCols === 3 ? "text-[11px]" : "text-xs"
                            )}
                          >
                            {w.item.title}
                          </h3>
                          {w.item.size && (
                            <span className="shrink-0 rounded-md bg-chalk px-1 py-0.2 font-mono text-[8px] font-bold text-french-navy border border-border-neutral">
                              {w.item.size}
                            </span>
                          )}
                        </div>
                        <p
                          className={cn(
                            "mt-0.5 truncate text-muted font-medium",
                            gridCols === 3 ? "text-[9px]" : "text-[10px]"
                          )}
                        >
                          {(w.ownerName || "Circle Member").split(" ")[0]}&apos;s Closet
                        </p>
                        {w.item.tags && w.item.tags.length > 0 && (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {w.item.tags
                              .slice(0, gridCols === 3 ? 1 : 2)
                              .map((tag) => (
                                <span
                                  key={tag}
                                  className="inline-flex items-center gap-0.5 rounded-md border border-border-neutral bg-buttercream px-1 py-0.2 font-mono text-[8px] text-muted"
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
                      <div className="mt-1.5 flex items-center justify-between border-t border-border-neutral/60 pt-1.5">
                        <span
                          className={cn(
                            "rounded-md font-mono font-bold",
                            gridCols === 3 ? "text-[8px]" : "text-[9px]",
                            w.item.status === "Available"
                              ? "text-emerald-700"
                              : "text-amber-600"
                          )}
                        >
                          {w.item.status === "Available"
                            ? "Available"
                            : w.item.status}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={async (e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              const res = await shareViaNativeApi({
                                title: w.item.title,
                                text: `Check out "${w.item.title}" on ShareDrobe!`,
                                url: `/items/${w.item.id}`,
                              });
                              setShareFeedback(res.message);
                              setTimeout(() => setShareFeedback(null), 3500);
                            }}
                            className="flex h-6 w-6 items-center justify-center rounded-lg border border-border-neutral bg-chalk text-french-navy hover:bg-buttercream transition shadow-2xs active:scale-95"
                            title="Share via..."
                          >
                            <Share2 size={10} strokeWidth={2.5} />
                          </button>
                          <Link
                            href={`/items/${w.item.id}?from=/`}
                            className={cn(
                              "flex items-center justify-center rounded-lg bg-french-navy font-bold text-white transition hover:bg-french-navy-hover active:scale-95 shadow-2xs",
                              gridCols === 3
                                ? "h-6 px-1.5 text-[8px]"
                                : "px-2 py-1 text-[9px] gap-1"
                            )}
                          >
                            <span>View Piece →</span>
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      </div>

      {/* Bulk Laundry Floating Action Bar (Docked above bottom nav) */}
      {isSelectMode && (
        <div className="fixed bottom-18 left-0 right-0 z-40 px-4">
          <div className="mx-auto max-w-lg rounded-2xl border border-french-navy/20 bg-white/95 p-3.5 shadow-xl backdrop-blur-md animate-in slide-in-from-bottom duration-200">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="font-mono text-xs font-extrabold text-french-navy">
                  {selectedItemIds.length} item{selectedItemIds.length === 1 ? "" : "s"} selected
                </span>
                <p className="text-[10px] text-muted truncate">
                  Bulk wardrobe status update
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={selectedItemIds.length === 0 || isBulkPending}
                  onClick={() => handleBulkLaundry(true)}
                  className="flex items-center gap-1 rounded-xl border border-amber-300 bg-amber-500 px-3 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-amber-600 active:scale-95 disabled:opacity-50"
                >
                  <Shirt size={13} />
                  <span>Mark as Laundry</span>
                </button>

                <button
                  type="button"
                  disabled={selectedItemIds.length === 0 || isBulkPending}
                  onClick={() => handleBulkLaundry(false)}
                  className="flex items-center gap-1 rounded-xl bg-french-navy px-3 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-french-navy-hover active:scale-95 disabled:opacity-50"
                >
                  <Check size={13} strokeWidth={2.5} />
                  <span>Mark Available</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Persistent Bottom Nav Docked as Part of the Screen */}
      <BottomNav />
    </main>

      {/* Add Item Modal */}
      <AddItemModal
        isOpen={isModalOpen}
        onClose={handleModalClose}
        onSuccess={handleItemAdded}
      />

      {/* Share Item to Circles Modal */}
      <ShareItemModal
        item={selectedItemToShare}
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        onSuccess={handleShareSuccess}
      />
    </div>
  );
}
