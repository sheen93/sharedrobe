"use client";

import React, {
  useState,
  useMemo,
  useTransition,
  useCallback,
  useDeferredValue,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Sparkles,
  Shirt,
  Users,
  Lock,
  Globe,
  Plus,
  X,
  Trash2,
  ThumbsUp,
  ThumbsDown,
  Layers,
  Eye,
  Luggage,
  Share2,
  AlertCircle,
  CheckCircle2,
  Search,
  Dices,
} from "lucide-react";
import BottomNav from "@/components/BottomNav";
import GarmentImage from "@/components/GarmentImage";
import IconInput from "@/components/ui/IconInput";
import {
  createOutfit,
  toggleOutfitVisibility,
  deleteOutfit,
} from "@/app/outfits/actions";
import {
  MAX_LOOKBOOK_ITEMS,
  MAX_TRIP_ITEMS,
  getMaxItemsForOutfitType,
  type OutfitType,
  type OutfitVisibility,
} from "@/app/outfits/constants";
import { shareViaNativeApi } from "@/utils/share";
import { cn } from "@/utils/cn";

export interface BuilderGarmentItem {
  id: string;
  title: string;
  category: string;
  tags: string[];
  image_url: string;
  owner_id: string;
  ownerName: string;
  status: string;
  detected_color?: string | null;
  circleId?: string | null;
  circleName?: string | null;
}

export interface BuilderCircleOption {
  id: string;
  name: string;
  description: string | null;
}

export interface SavedOutfitSummary {
  id: string;
  title: string;
  visibility: OutfitVisibility;
  outfitType?: OutfitType;
  circleId: string | null;
  circleName: string | null;
  createdAt: string;
  items: BuilderGarmentItem[];
  yayCount: number;
  nayCount: number;
}

interface OutfitBuilderClientProps {
  currentUserId: string;
  myClosetItems: BuilderGarmentItem[];
  circleClosetItems: BuilderGarmentItem[];
  circles: BuilderCircleOption[];
  savedOutfits?: SavedOutfitSummary[];
  savedOutfitsSlot?: React.ReactNode;
  initialCircleId?: string | null;
  initialPresetItemIds?: string[];
  backHref?: string;
}

const CATEGORIES = [
  "All",
  "Tops",
  "Bottoms",
  "Dresses",
  "Outerwear",
  "Shoes",
  "Bags",
  "Accessories",
] as const;

export function SavedOutfitsPanel({
  savedOutfits,
  circles,
  onFeedback,
}: {
  savedOutfits: SavedOutfitSummary[];
  circles: BuilderCircleOption[];
  onFeedback?: (fb: { type: "success" | "error"; text: string }) => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [localFeedback, setLocalFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const emitFeedback = (fb: { type: "success" | "error"; text: string }) => {
    if (onFeedback) {
      onFeedback(fb);
    } else {
      setLocalFeedback(fb);
      setTimeout(() => setLocalFeedback(null), 3500);
    }
  };

  const handleToggleSavedVisibility = (outfit: SavedOutfitSummary) => {
    const nextVisibility: OutfitVisibility =
      outfit.visibility === "circle_public" ? "private" : "circle_public";
    const fallbackCircleId = outfit.circleId ?? circles[0]?.id ?? null;

    if (nextVisibility === "circle_public" && !fallbackCircleId) {
      emitFeedback({
        type: "error",
        text: "Join or create a circle first to share lookbooks for Yay/Nay voting!",
      });
      return;
    }

    startTransition(async () => {
      const res = await toggleOutfitVisibility(
        outfit.id,
        nextVisibility,
        fallbackCircleId
      );
      if (res.success) {
        emitFeedback({
          type: "success",
          text: res.message ?? "Visibility updated!",
        });
        router.refresh();
      } else {
        emitFeedback({
          type: "error",
          text: res.error ?? "Could not update visibility.",
        });
      }
    });
  };

  const handleDeleteOutfit = (outfitId: string, title: string) => {
    if (!window.confirm(`Delete lookbook "${title}"?`)) return;
    startTransition(async () => {
      const res = await deleteOutfit(outfitId);
      if (res.success) {
        emitFeedback({
          type: "success",
          text: res.message ?? "Lookbook deleted.",
        });
        router.refresh();
      } else {
        emitFeedback({
          type: "error",
          text: res.error ?? "Could not delete lookbook.",
        });
      }
    });
  };

  if (savedOutfits.length === 0) return null;

  return (
    <section
      className="mt-6 border-t border-hairline pt-5"
      aria-label="Your Saved Lookbooks"
    >
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-lg font-bold tracking-tight text-ink">
            Your Saved Lookbooks ({savedOutfits.length})
          </h2>
          <p className="text-[11px] text-ink-muted">
            Tap a lookbook to open details or toggle circle polling
          </p>
        </div>
      </div>

      {localFeedback && (
        <div
          role={localFeedback.type === "error" ? "alert" : "status"}
          className={cn(
            "mt-3 flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-xs font-semibold shadow-2xs",
            localFeedback.type === "success"
              ? "border-sage/30 bg-sage-soft text-ink"
              : "border-coral/30 bg-coral-soft text-coral"
          )}
        >
          <span>{localFeedback.text}</span>
          <button
            type="button"
            onClick={() => setLocalFeedback(null)}
            aria-label="Dismiss notification"
            className="flex h-8 w-8 items-center justify-center rounded-lg"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="mt-3.5 space-y-3">
        {savedOutfits.map((outfit) => {
          const isPublic = outfit.visibility === "circle_public";
          return (
            <div
              key={outfit.id}
              className="rounded-[24px] border border-hairline bg-surface p-4 shadow-card transition hover:border-hairline-strong"
            >
              {/* Top Status Row + Delete Action */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                  {outfit.outfitType === "trip" ? (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-ink px-2.5 py-1 font-mono text-[9px] font-bold uppercase text-white shadow-2xs">
                      <Luggage className="h-3 w-3 shrink-0" />
                      <span>Trip Packing List</span>
                    </span>
                  ) : (
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-mono text-[9px] font-bold uppercase",
                        isPublic
                          ? "bg-accent text-white shadow-2xs"
                          : "border border-hairline bg-surface-subtle text-ink-secondary"
                      )}
                    >
                      {isPublic ? (
                        <>
                          <Globe className="h-3 w-3 shrink-0" />
                          <span className="truncate">
                            {outfit.circleName
                              ? `Shared in ${outfit.circleName}`
                              : "Circle Public"}
                          </span>
                        </>
                      ) : (
                        <>
                          <Lock className="h-3 w-3 shrink-0 text-ink-muted" />
                          <span>Private Look</span>
                        </>
                      )}
                    </span>
                  )}

                  {isPublic && outfit.outfitType !== "trip" && (
                    <span className="inline-flex items-center gap-2 rounded-lg border border-hairline bg-surface-subtle px-2 py-1 font-mono text-[10px] font-bold text-ink">
                      <span className="inline-flex items-center gap-1 text-sage">
                        <ThumbsUp className="h-2.5 w-2.5" /> {outfit.yayCount}
                      </span>
                      <span className="inline-flex items-center gap-1 text-coral">
                        <ThumbsDown className="h-2.5 w-2.5" /> {outfit.nayCount}
                      </span>
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleDeleteOutfit(outfit.id, outfit.title)}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-hairline bg-surface-subtle text-ink-muted transition hover:border-coral/40 hover:bg-coral-soft hover:text-coral active:scale-95 disabled:opacity-50"
                  title="Delete lookbook"
                  aria-label={`Delete ${outfit.title}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              {/* Clickable Title & Garment Collage Strip */}
              <Link
                href={`/outfits/${outfit.id}?from=/outfits/builder`}
                className="group mt-2.5 block"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="truncate font-display text-base font-bold text-ink transition group-hover:text-accent">
                    {outfit.title}
                  </h3>
                  <span className="shrink-0 font-mono text-[10px] font-medium text-ink-muted">
                    {outfit.items.length}{" "}
                    {outfit.items.length === 1 ? "piece" : "pieces"}
                  </span>
                </div>

                <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1">
                  {outfit.items.map((piece) => (
                    <div
                      key={piece.id}
                      className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-hairline bg-surface-subtle transition group-hover:border-hairline-strong"
                    >
                      <GarmentImage
                        src={piece.image_url}
                        alt={piece.title}
                        variant="avatar"
                      />
                    </div>
                  ))}
                </div>
              </Link>

              {/* Side-by-Side Equal-Height Action Toolbar with Share via */}
              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-hairline pt-3">
                <Link
                  href={`/outfits/${outfit.id}?from=/outfits/builder`}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-1 rounded-xl bg-ink px-2 text-[11px] font-bold whitespace-nowrap text-white shadow-card transition hover:bg-ink-hover active:scale-95"
                >
                  <Eye className="h-3.5 w-3.5 shrink-0 text-accent" />
                  <span className="truncate">
                    {outfit.outfitType === "trip" ? "Open Trip" : "Open Fit"}
                  </span>
                </Link>

                {outfit.outfitType === "trip" ? (
                  <div className="inline-flex min-h-[44px] w-full items-center justify-center gap-1 rounded-xl border border-hairline bg-surface-subtle px-2 text-[11px] font-bold text-ink-muted">
                    <Lock className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                    <span className="truncate">Private</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleToggleSavedVisibility(outfit)}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-1 rounded-xl border border-hairline bg-surface-subtle px-2 text-[11px] font-bold whitespace-nowrap text-ink transition hover:border-accent/50 hover:bg-accent-soft/50 active:scale-95 disabled:opacity-50"
                    title="Toggle Private / Circle Public"
                  >
                    {isPublic ? (
                      <>
                        <Lock className="h-3.5 w-3.5 shrink-0 text-ink" />
                        <span className="truncate">Private</span>
                      </>
                    ) : (
                      <>
                        <Globe className="h-3.5 w-3.5 shrink-0 text-accent" />
                        <span className="truncate">Share Poll</span>
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={async () => {
                    const res = await shareViaNativeApi({
                      title: outfit.title,
                      text:
                        outfit.outfitType === "trip"
                          ? `Check out my packing list "${outfit.title}" on ShareDrobe!`
                          : `Check out my lookbook "${outfit.title}" on ShareDrobe!`,
                      url: `/outfits/${outfit.id}`,
                    });
                    emitFeedback({
                      type: "success",
                      text: res.message,
                    });
                  }}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-1 rounded-xl border border-hairline bg-surface px-2 text-[11px] font-bold whitespace-nowrap text-ink transition hover:border-hairline-strong hover:bg-surface-subtle active:scale-95"
                  title="Share via..."
                >
                  <Share2 className="h-3.5 w-3.5 shrink-0 text-ink" />
                  <span className="truncate">Share via...</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

interface BuilderGarmentCardProps {
  item: BuilderGarmentItem;
  idx: number;
  isSelected: boolean;
  isMine: boolean;
  onToggle: (item: BuilderGarmentItem) => void;
}

const BuilderGarmentCard = React.memo(function BuilderGarmentCard({
  item,
  idx,
  isSelected,
  isMine,
  onToggle,
}: BuilderGarmentCardProps) {
  return (
    <button
      type="button"
      onClick={() => onToggle(item)}
      className={cn(
        "garment-card-cv group relative flex flex-col overflow-hidden rounded-[22px] border text-left transition active:scale-[0.98]",
        isSelected
          ? "border-2 border-accent bg-accent-soft/35 shadow-editorial ring-2 ring-accent/20"
          : "border-hairline bg-surface shadow-card hover:border-hairline-strong"
      )}
    >
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-surface-subtle">
        <GarmentImage
          src={item.image_url}
          alt={item.title}
          variant="grid2"
          priority={idx < 4}
          className="transition duration-300 group-hover:scale-105"
        />

        {/* Selection Check Badge */}
        <div
          className={cn(
            "absolute top-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full border shadow-card transition",
            isSelected
              ? "border-accent bg-accent text-white"
              : "border-hairline-strong bg-surface/95 text-ink"
          )}
        >
          {isSelected ? (
            <Check className="h-4 w-4 stroke-[2.5]" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
        </div>

        {/* Owner / Circle Badge */}
        <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between gap-1">
          <span
            className={cn(
              "truncate rounded-lg px-2 py-0.5 font-mono text-[9px] font-bold uppercase shadow-2xs",
              isMine ? "bg-ink/90 text-white" : "bg-accent/95 text-white"
            )}
          >
            {isMine ? "My Closet" : `${item.ownerName}'s`}
          </span>
          {item.status !== "Available" && (
            <span className="rounded-lg bg-coral/95 px-1.5 py-0.5 font-mono text-[8px] font-bold text-white">
              {item.status}
            </span>
          )}
        </div>
      </div>

      <div className="p-2.5">
        <div className="flex items-center justify-between gap-1">
          <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-accent">
            {item.category}
          </span>
          {item.circleName && (
            <span className="truncate font-mono text-[9px] text-ink-muted">
              {item.circleName}
            </span>
          )}
        </div>
        <p className="mt-0.5 truncate text-xs font-bold text-ink">
          {item.title}
        </p>
      </div>
    </button>
  );
});

export default function OutfitBuilderClient({
  currentUserId,
  myClosetItems,
  circleClosetItems,
  circles,
  savedOutfits = [],
  savedOutfitsSlot,
  initialCircleId = null,
  initialPresetItemIds = [],
  backHref = "/",
}: OutfitBuilderClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Tab state: 'my_closet' vs 'circle_closets'
  const [activeClosetTab, setActiveClosetTab] = useState<
    "my_closet" | "circle_closets"
  >("my_closet");
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [selectedCircleFilter, setSelectedCircleFilter] =
    useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const deferredSearchQuery = useDeferredValue(searchQuery);

  // Outfit Type state: 'lookbook' (max 8) vs 'trip' (max 40)
  const [outfitType, setOutfitType] = useState<OutfitType>("lookbook");
  const maxCanvasPieces = getMaxItemsForOutfitType(outfitType);

  // Selected items on the Outfit Canvas (ordered array of item IDs)
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>(() => {
    if (!initialPresetItemIds || initialPresetItemIds.length === 0) {
      return [];
    }
    const validIds = new Set<string>();
    for (const item of myClosetItems) {
      validIds.add(item.id);
    }
    for (const item of circleClosetItems) {
      validIds.add(item.id);
    }

    const seen = new Set<string>();
    const initial: string[] = [];
    for (const id of initialPresetItemIds) {
      if (validIds.has(id) && !seen.has(id)) {
        seen.add(id);
        initial.push(id);
        if (initial.length >= MAX_LOOKBOOK_ITEMS) break;
      }
    }
    return initial;
  });

  // Save Outfit Modal state
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [outfitTitle, setOutfitTitle] = useState("");
  const [visibilityMode, setVisibilityMode] = useState<OutfitVisibility>(
    initialCircleId ? "circle_public" : "private"
  );
  const [targetCircleId, setTargetCircleId] = useState<string>(
    initialCircleId && circles.some((c) => c.id === initialCircleId)
      ? initialCircleId
      : circles[0]?.id ?? ""
  );

  // Feedback state
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  // Build unified lookup map of all items by ID
  const itemLookupMap = useMemo(() => {
    const map = new Map<string, BuilderGarmentItem>();
    for (const item of myClosetItems) {
      map.set(item.id, item);
    }
    for (const item of circleClosetItems) {
      if (!map.has(item.id)) {
        map.set(item.id, item);
      }
    }
    return map;
  }, [myClosetItems, circleClosetItems]);

  const allBuilderItems = useMemo(
    () => Array.from(itemLookupMap.values()),
    [itemLookupMap]
  );

  const selectedItems = useMemo(() => {
    return selectedItemIds
      .map((id) => itemLookupMap.get(id))
      .filter((item): item is BuilderGarmentItem => Boolean(item));
  }, [selectedItemIds, itemLookupMap]);

  const borrowedCountOnCanvas = useMemo(
    () =>
      selectedItems.filter((item) => item.owner_id !== currentUserId).length,
    [selectedItems, currentUserId]
  );

  // Filtered items for the active selector tab
  const displayedSelectorItems = useMemo(() => {
    const sourceList =
      activeClosetTab === "my_closet" ? myClosetItems : circleClosetItems;
    const normalizedQuery = deferredSearchQuery.trim().toLowerCase();
    const searchTokens = normalizedQuery
      ? normalizedQuery.split(/\s+/).filter(Boolean)
      : [];

    return sourceList.filter((item) => {
      if (
        activeClosetTab === "circle_closets" &&
        selectedCircleFilter !== "all" &&
        item.circleId !== selectedCircleFilter
      ) {
        return false;
      }

      if (activeCategory !== "All") {
        const itemCat = (item.category || "").toLowerCase().trim();
        const activeCat = activeCategory.toLowerCase().trim();
        const categoryMatches =
          itemCat === activeCat ||
          itemCat.replace(/s$/, "") === activeCat.replace(/s$/, "");
        if (!categoryMatches) return false;
      }

      if (searchTokens.length > 0) {
        const titleLower = (item.title || "").toLowerCase();
        const categoryLower = (item.category || "").toLowerCase();
        const ownerLower = (item.ownerName || "").toLowerCase();
        const tagsLower = (item.tags || []).map((tag) => tag.toLowerCase());

        const allTokensMatch = searchTokens.every((token) => {
          const cleanToken =
            token.startsWith("#") && token.length > 1 ? token.slice(1) : token;
          return (
            titleLower.includes(cleanToken) ||
            categoryLower.includes(cleanToken) ||
            ownerLower.includes(cleanToken) ||
            tagsLower.some((tag) => tag.includes(cleanToken))
          );
        });
        if (!allTokensMatch) return false;
      }

      return true;
    });
  }, [
    activeClosetTab,
    myClosetItems,
    circleClosetItems,
    selectedCircleFilter,
    activeCategory,
    deferredSearchQuery,
  ]);

  const handleToggleCanvasItem = useCallback(
    (item: BuilderGarmentItem) => {
      setFeedback(null);
      setSelectedItemIds((prev) => {
        if (prev.includes(item.id)) {
          return prev.filter((id) => id !== item.id);
        }
        if (prev.length >= maxCanvasPieces) {
          setFeedback({
            type: "error",
            text: `You can add up to ${maxCanvasPieces} pieces for a ${
              outfitType === "trip" ? "trip packing list" : "lookbook"
            }.`,
          });
          return prev;
        }
        // If adding a circle item and targetCircleId isn't set yet, prefill with that item's circle
        if (item.circleId && !targetCircleId) {
          setTargetCircleId(item.circleId);
        }
        return [...prev, item.id];
      });
    },
    [maxCanvasPieces, outfitType, targetCircleId]
  );

  const handleSurpriseMe = useCallback(async () => {
    if (allBuilderItems.length < 2) return;
    const { generateRouletteOutfit, getOutfitSignature } = await import(
      "@/utils/fit-roulette"
    );
    const nextPieces = generateRouletteOutfit(allBuilderItems, {
      excludeSignature: getOutfitSignature(selectedItems),
    });
    if (nextPieces.length > 0) {
      setSelectedItemIds(
        nextPieces.slice(0, MAX_LOOKBOOK_ITEMS).map((piece) => piece.id)
      );
      const firstCircleItem = nextPieces.find((piece) =>
        Boolean(itemLookupMap.get(piece.id)?.circleId)
      );
      const circleId = firstCircleItem
        ? itemLookupMap.get(firstCircleItem.id)?.circleId
        : null;
      if (circleId && !targetCircleId) {
        setTargetCircleId(circleId);
      }
      setFeedback(null);
    }
  }, [allBuilderItems, selectedItems, itemLookupMap, targetCircleId]);

  const handleOpenSaveModal = () => {
    if (selectedItemIds.length === 0) {
      setFeedback({
        type: "error",
        text: `Tap at least 1 garment below to add it to your ${
          outfitType === "trip" ? "Trip Packing Canvas" : "Outfit Canvas"
        } first!`,
      });
      return;
    }
    setModalError(null);
    setIsSaveModalOpen(true);
  };

  const handleSaveOutfit = (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);

    const isTrip = outfitType === "trip";
    const trimmedTitle = outfitTitle.trim();
    if (trimmedTitle.length < 2) {
      setModalError(
        `Give your ${
          isTrip ? "trip packing list" : "lookbook"
        } a fun name (at least 2 characters)!`
      );
      return;
    }

    if (!isTrip && visibilityMode === "circle_public" && !targetCircleId) {
      setModalError(
        "Please select a circle to share your lookbook for Yay/Nay voting."
      );
      return;
    }

    startTransition(async () => {
      const resolvedCircle =
        !isTrip && visibilityMode === "circle_public"
          ? targetCircleId
          : initialCircleId || null;

      const result = await createOutfit(
        trimmedTitle,
        selectedItemIds,
        resolvedCircle,
        isTrip ? "private" : visibilityMode,
        outfitType
      );

      if (!result.success) {
        setModalError(
          result.error ??
            `Failed to save ${isTrip ? "trip packing list" : "lookbook"}.`
        );
        return;
      }

      setIsSaveModalOpen(false);
      setOutfitTitle("");
      setSelectedItemIds([]);
      setFeedback({
        type: "success",
        text:
          result.message ??
          `${isTrip ? "Trip packing list" : "Lookbook"} saved!`,
      });
      router.refresh();
    });
  };

  return (
    <div className="flex min-h-dvh flex-col items-center bg-sd-subtle sm:py-6">
      <main className="relative flex w-full max-w-md flex-1 flex-col justify-between bg-sd-canvas sm:rounded-[36px] sm:border sm:border-sd-border sm:shadow-[0_24px_80px_-20px_rgb(var(--sd-shadow-rgb)/0.18)]">
        <div className="flex-1 px-4 pt-4 pb-8 sm:px-5 sm:pt-5">
          {/* Top Navigation & Header */}
          <div className="flex items-center justify-between gap-2">
            <Link
              href={backHref}
              prefetch={true}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border border-hairline bg-surface px-3.5 text-xs font-bold text-ink shadow-card transition hover:border-hairline-strong active:scale-95"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </Link>

            <span className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-sd-accent/20 bg-sd-accent-soft px-3.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-sd-accent-fg">
              <Sparkles className="h-3.5 w-3.5 text-sd-accent" />
              Lookbook Studio
            </span>
          </div>

          <div className="mt-4 flex items-end justify-between gap-3">
            <div>
              <h1 className="font-display text-[26px] font-bold leading-tight tracking-tight text-ink">
                Outfit Canvas Builder
              </h1>
              <p className="mt-0.5 text-xs text-ink-muted">
                Mix pieces from your closet &amp; your friends&apos; circle racks ✨
              </p>
            </div>
          </div>

          {/* Feedback Banner */}
          {feedback && (
            <div
              role={feedback.type === "error" ? "alert" : "status"}
              className={cn(
                "mt-3.5 flex items-center justify-between gap-2.5 rounded-2xl border px-3.5 py-2.5 text-xs font-semibold shadow-2xs",
                feedback.type === "success"
                  ? "border-sage/30 bg-sage-soft text-ink"
                  : "border-coral/30 bg-coral-soft text-coral"
              )}
            >
              <div className="flex items-center gap-2 min-w-0">
                {feedback.type === "success" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-sage" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0 text-coral" />
                )}
                <span className="leading-snug">{feedback.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                aria-label="Dismiss notification"
                className="flex h-11 w-11 -my-1.5 -mr-1.5 shrink-0 items-center justify-center rounded-xl opacity-75 transition hover:opacity-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* ============================================================== */}
          {/* OUTFIT CANVAS BOARD (Neon Atelier Editorial)                   */}
          {/* ============================================================== */}
          <section
            aria-label="Outfit Canvas"
            className="relative mt-4 overflow-hidden rounded-[26px] border border-hairline bg-surface p-4 shadow-editorial"
          >
            {/* Segmented Mode Toggle: Lookbook (Max 8) vs Trip Packing List (Max 40) */}
            <div className="mb-3.5 grid grid-cols-2 gap-1.5 rounded-2xl border border-hairline bg-surface-subtle p-1">
              <button
                type="button"
                onClick={() => {
                  setOutfitType("lookbook");
                  if (selectedItemIds.length > MAX_LOOKBOOK_ITEMS) {
                    setFeedback({
                      type: "error",
                      text: `Switched to Lookbook mode (max ${MAX_LOOKBOOK_ITEMS} pieces). Canvas currently has ${selectedItemIds.length} items.`,
                    });
                  } else {
                    setFeedback(null);
                  }
                }}
                className={cn(
                  "flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold transition active:scale-[0.98]",
                  outfitType === "lookbook"
                    ? "bg-sd-accent text-white shadow-card"
                    : "text-sd-ink-muted hover:text-sd-ink"
                )}
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>Lookbook (Max 8)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setOutfitType("trip");
                  setVisibilityMode("private");
                  setFeedback(null);
                }}
                className={cn(
                  "flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold transition active:scale-[0.98]",
                  outfitType === "trip"
                    ? "bg-sd-primary text-sd-primary-fg shadow-card"
                    : "text-sd-ink-muted hover:text-sd-ink"
                )}
              >
                <Luggage className="h-3.5 w-3.5 shrink-0" />
                <span>Trip Packing (Max 40)</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-2xs",
                    outfitType === "trip"
                      ? "bg-sd-primary text-sd-primary-fg"
                      : "bg-sd-accent-soft text-sd-accent-fg"
                  )}
                >
                  {outfitType === "trip" ? (
                    <Luggage className="h-4 w-4" />
                  ) : (
                    <Layers className="h-4 w-4" />
                  )}
                </span>
                <div>
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-ink">
                    {outfitType === "trip"
                      ? "Trip Packing Canvas"
                      : "Active Outfit Canvas"}
                  </h2>
                  <p className="font-mono text-[10px] font-semibold text-ink-muted">
                    {selectedItems.length} / {maxCanvasPieces} pieces
                    {outfitType === "trip" && " • Private Luggage"}
                    {borrowedCountOnCanvas > 0 &&
                      ` • ${borrowedCountOnCanvas} from friends`}
                  </p>
                </div>
              </div>

              {((outfitType === "lookbook" && allBuilderItems.length >= 2) ||
                selectedItems.length > 0) && (
                <div className="ml-auto flex shrink-0 items-center gap-1.5">
                  {outfitType === "lookbook" && allBuilderItems.length >= 2 && (
                    <button
                      type="button"
                      onClick={handleSurpriseMe}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-sd-accent/25 bg-sd-accent-soft px-2.5 text-[11px] font-bold whitespace-nowrap text-sd-accent-fg transition hover:bg-sd-accent hover:text-white active:scale-95"
                      title="Generate a surprise outfit from your wardrobe"
                    >
                      <Dices className="h-3.5 w-3.5 shrink-0" />
                      <span>Surprise Me 🎲</span>
                    </button>
                  )}

                  {selectedItems.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedItemIds([])}
                      className="min-h-[36px] rounded-xl border border-hairline bg-surface-subtle px-3 text-[11px] font-bold whitespace-nowrap text-ink-secondary transition hover:border-coral/40 hover:bg-coral-soft hover:text-coral active:scale-95"
                    >
                      Clear Canvas
                    </button>
                  )}
                </div>
              )}
            </div>

            {selectedItems.length === 0 ? (
              <div className="mt-3.5 flex flex-col items-center justify-center rounded-2xl border border-dashed border-hairline-strong bg-surface-subtle/60 px-4 py-7 text-center">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sd-accent-soft text-sd-accent-fg">
                  <Sparkles className="h-5 w-5" />
                </span>
                <p className="mt-2.5 font-display text-sm font-bold text-ink">
                  Your Outfit Canvas is waiting for a look!
                </p>
                <p className="mt-1 max-w-[260px] text-[11px] leading-relaxed text-ink-muted">
                  Tap garments below from{" "}
                  <span className="font-bold text-ink">My Closet</span> or{" "}
                  <span className="font-bold text-accent">Circle Closets</span>{" "}
                  to layer your outfit.
                </p>
              </div>
            ) : (
              <div className="mt-3.5 grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                {selectedItems.map((item) => {
                  const isMine =
                    item.owner_id?.trim().toLowerCase() ===
                    currentUserId?.trim().toLowerCase();
                  return (
                    <div
                      key={item.id}
                      className="group relative flex flex-col overflow-hidden rounded-2xl border border-hairline bg-canvas shadow-2xs"
                    >
                      <div className="relative aspect-square w-full overflow-hidden bg-surface-subtle">
                        <GarmentImage
                          src={item.image_url}
                          alt={item.title}
                          variant="avatar"
                          priority
                        />
                        <button
                          type="button"
                          onClick={() => handleToggleCanvasItem(item)}
                          aria-label={`Remove ${item.title} from canvas`}
                          className="absolute top-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-ink/85 text-white shadow-card transition hover:bg-coral active:scale-90"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                        <span
                          className={cn(
                            "absolute bottom-1.5 left-1.5 rounded-md px-1.5 py-0.5 font-mono text-[8px] font-bold uppercase shadow-2xs",
                            isMine
                              ? "bg-ink/90 text-white"
                              : "bg-accent/95 text-white"
                          )}
                        >
                          {isMine
                            ? "Mine"
                            : `@${item.ownerName.split(" ")[0]}`}
                        </span>
                      </div>
                      <div className="p-1.5">
                        <p className="truncate text-[10px] font-bold text-ink-primary">
                          {item.title}
                        </p>
                        <p className="truncate font-mono text-[9px] text-ink-muted">
                          {item.category}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Save Outfit Master Trigger */}
            <div className="mt-4 flex items-center justify-between gap-3 border-t border-hairline pt-3.5">
              <div className="text-[11px] font-medium text-ink-secondary">
                {selectedItems.length === 0
                  ? "Select pieces below to unlock Save"
                  : `Ready to save ${selectedItems.length} ${
                      selectedItems.length === 1 ? "piece" : "pieces"
                    }`}
              </div>

              <button
                type="button"
                disabled={selectedItems.length === 0 || isPending}
                onClick={handleOpenSaveModal}
                className={cn(
                  "inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl px-5 py-2.5 text-xs font-bold text-sd-primary-fg shadow-card transition active:scale-95",
                  selectedItems.length > 0
                    ? "bg-sd-primary hover:bg-sd-primary-hover"
                    : "cursor-not-allowed bg-sd-primary/35"
                )}
              >
                <Sparkles className="h-3.5 w-3.5 text-sd-accent" />
                <span>
                  {outfitType === "trip" ? "Save Trip List" : "Save Lookbook"}
                </span>
              </button>
            </div>
          </section>

          {/* ============================================================== */}
          {/* TABBED ITEM SELECTOR ('My Closet' vs 'Circle Closets')         */}
          {/* ============================================================== */}
          <section className="mt-5" aria-label="Wardrobe Item Selector">
            <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-hairline bg-surface-subtle p-1">
              <button
                type="button"
                onClick={() => setActiveClosetTab("my_closet")}
                className={cn(
                  "flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold transition active:scale-[0.98]",
                  activeClosetTab === "my_closet"
                    ? "bg-ink text-white shadow-card"
                    : "text-ink-muted hover:text-ink"
                )}
              >
                <Shirt className="h-3.5 w-3.5 shrink-0" />
                <span>My Closet ({myClosetItems.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveClosetTab("circle_closets")}
                className={cn(
                  "flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold transition active:scale-[0.98]",
                  activeClosetTab === "circle_closets"
                    ? "bg-accent text-white shadow-card"
                    : "text-ink-muted hover:text-ink"
                )}
              >
                <Users className="h-3.5 w-3.5 shrink-0" />
                <span>Circle Closets ({circleClosetItems.length})</span>
              </button>
            </div>

            {/* Optional Circle Filter when on 'Circle Closets' tab */}
            {activeClosetTab === "circle_closets" && circles.length > 0 && (
              <div className="hide-scrollbar -mx-1 mt-3 flex gap-1.5 overflow-x-auto px-1 py-0.5">
                <button
                  type="button"
                  onClick={() => setSelectedCircleFilter("all")}
                  className={cn(
                    "min-h-[36px] shrink-0 rounded-xl px-3 py-1.5 font-mono text-[10px] font-bold uppercase transition",
                    selectedCircleFilter === "all"
                      ? "bg-accent text-white shadow-card"
                      : "border border-hairline bg-surface text-ink-muted hover:text-ink"
                  )}
                >
                  All Circles
                </button>
                {circles.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedCircleFilter(c.id)}
                    className={cn(
                      "min-h-[36px] shrink-0 rounded-xl px-3 py-1.5 font-mono text-[10px] font-bold uppercase transition",
                      selectedCircleFilter === c.id
                        ? "bg-accent text-white shadow-card"
                        : "border border-hairline bg-surface text-ink-muted hover:text-ink"
                    )}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            )}

            {/* Category Filter Pills */}
            <div className="hide-scrollbar -mx-1 mt-3 flex gap-1.5 overflow-x-auto px-1 py-1">
              {CATEGORIES.map((cat) => {
                const isActive = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={cn(
                      "min-h-[36px] shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-bold tracking-tight transition",
                      isActive
                        ? "bg-ink text-white shadow-card"
                        : "border border-hairline bg-surface text-ink-muted hover:text-ink"
                    )}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            {/* Fuzzy Search Bar */}
            <div className="mt-2.5">
              <IconInput
                icon={Search}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  activeClosetTab === "my_closet"
                    ? "Search my closet by title, category, or #tag..."
                    : "Search circle closets by title, owner, or #tag..."
                }
                aria-label="Search wardrobe garments"
              />
            </div>

            {/* Garment Selector Grid */}
            <div className="mt-3">
              {displayedSelectorItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-[24px] border border-dashed border-hairline-strong bg-surface p-7 text-center shadow-2xs">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-surface-subtle text-ink-muted">
                    <Shirt className="h-5 w-5" />
                  </span>
                  <p className="mt-2.5 font-display text-sm font-bold text-ink">
                    {activeClosetTab === "my_closet"
                      ? "No matching pieces in My Closet"
                      : "No matching pieces in Circle Closets"}
                  </p>
                  <p className="mt-1 max-w-[260px] text-[11px] leading-relaxed text-ink-muted">
                    {searchQuery.trim()
                      ? `No garments match "${searchQuery.trim()}". Try clearing your search or switching filters.`
                      : activeClosetTab === "my_closet"
                      ? "Upload items in MyDrobe or switch to Circle Closets to style friends' pieces."
                      : "Ask friends to share items into your circles to mix them into lookbooks!"}
                  </p>
                  {searchQuery.trim() && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="mt-3 min-h-[36px] rounded-xl border border-hairline bg-surface-subtle px-3.5 text-xs font-bold text-ink transition hover:border-hairline-strong active:scale-95"
                    >
                      Clear Search
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {displayedSelectorItems.map((item, idx) => {
                    const isSelected = selectedItemIds.includes(item.id);
                    const isMine =
                      item.owner_id?.trim().toLowerCase() ===
                      currentUserId?.trim().toLowerCase();
                    return (
                      <BuilderGarmentCard
                        key={`${activeClosetTab}-${item.id}`}
                        item={item}
                        idx={idx}
                        isSelected={isSelected}
                        isMine={isMine}
                        onToggle={handleToggleCanvasItem}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* ============================================================== */}
          {/* SAVED LOOKBOOKS & TRIPS SECTION                                */}
          {/* ============================================================== */}
          {savedOutfitsSlot ?? (
            <SavedOutfitsPanel
              savedOutfits={savedOutfits}
              circles={circles}
              onFeedback={setFeedback}
            />
          )}
        </div>

        {/* ================================================================ */}
        {/* SAVE OUTFIT MODAL ('Keep Private' vs 'Share to Circle Yay/Nay')  */}
        {/* ================================================================ */}
        {isSaveModalOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="save-outfit-modal-title"
            className="fixed inset-0 z-50 flex items-end justify-center bg-ink/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          >
            <div className="w-full max-w-md rounded-t-[30px] border border-hairline bg-canvas px-5 pt-3 pb-5 shadow-editorial sm:max-w-sm sm:rounded-[30px] sm:p-6 pb-safe">
              {/* Mobile Drag Handle */}
              <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-hairline-strong sm:hidden" />

              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-sd-accent-soft px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-sd-accent-fg">
                    {outfitType === "trip" ? (
                      <>
                        <Luggage className="h-3 w-3" />
                        SAVE TRIP PACKING LIST
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-3 w-3" />
                        SAVE LOOKBOOK
                      </>
                    )}
                  </span>
                  <h2
                    id="save-outfit-modal-title"
                    className="mt-1.5 font-display text-xl font-bold text-ink"
                  >
                    {outfitType === "trip"
                      ? "Pack Your Trip Wardrobe"
                      : "Name & Share Your Fit"}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setIsSaveModalOpen(false)}
                  aria-label="Close save modal"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-hairline bg-surface text-ink-muted transition hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSaveOutfit} className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="outfit-title-input"
                    className="block font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted"
                  >
                    {outfitType === "trip"
                      ? "Trip Packing List Title"
                      : "Lookbook Title"}
                  </label>
                  <input
                    id="outfit-title-input"
                    type="text"
                    required
                    maxLength={80}
                    value={outfitTitle}
                    onChange={(e) => setOutfitTitle(e.target.value)}
                    placeholder={
                      outfitType === "trip"
                        ? "e.g., Amalfi Coast Summer '26 🧳"
                        : "e.g., Soho Gallery Night Out ✨"
                    }
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-hairline-strong bg-surface px-3.5 py-2.5 text-xs font-semibold text-ink placeholder:text-ink-muted focus:border-ink focus:outline-hidden"
                  />
                </div>

                {/* Visibility Toggle or Trip Lock */}
                {outfitType === "trip" ? (
                  <div>
                    <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                      Visibility
                    </span>
                    <div className="mt-1.5 flex items-center gap-3 rounded-2xl border-2 border-ink bg-surface p-3.5 shadow-card">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink text-white">
                        <Lock className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-xs font-bold text-ink">
                          Personal Trip Packing List (Private 🔒)
                        </p>
                        <p className="mt-0.5 text-[10px] leading-relaxed text-ink-muted">
                          Trips remain strictly private so you can plan up to{" "}
                          {MAX_TRIP_ITEMS} pieces just for yourself.
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div>
                    <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                      Visibility &amp; Circle Poll
                    </span>
                    <div className="mt-1.5 grid grid-cols-1 gap-2">
                      <button
                        type="button"
                        onClick={() => setVisibilityMode("private")}
                        className={cn(
                          "flex min-h-[56px] items-center justify-between rounded-2xl border p-3 text-left transition",
                          visibilityMode === "private"
                            ? "border-2 border-ink bg-surface shadow-card"
                            : "border-hairline bg-surface-subtle hover:border-hairline-strong"
                        )}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink text-white">
                            <Lock className="h-4 w-4" />
                          </span>
                          <div>
                            <p className="text-xs font-bold text-ink">
                              Keep Private
                            </p>
                            <p className="text-[10px] text-ink-muted">
                              Only visible in your personal Lookbook Studio
                            </p>
                          </div>
                        </div>
                        {visibilityMode === "private" && (
                          <Check className="h-4 w-4 shrink-0 text-ink" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setVisibilityMode("circle_public")}
                        className={cn(
                          "flex min-h-[56px] items-center justify-between rounded-2xl border p-3 text-left transition",
                          visibilityMode === "circle_public"
                            ? "border-2 border-accent bg-accent-soft/50 shadow-card"
                            : "border-hairline bg-surface-subtle hover:border-accent/50"
                        )}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent text-white">
                            <Globe className="h-4 w-4" />
                          </span>
                          <div>
                            <p className="text-xs font-bold text-ink">
                              Share to Circle for Yay/Nay
                            </p>
                            <p className="text-[10px] text-ink-muted">
                              Drops a Lookbook Card in your circle feed for 👍/👎 votes!
                            </p>
                          </div>
                        </div>
                        {visibilityMode === "circle_public" && (
                          <Check className="h-4 w-4 shrink-0 text-accent" />
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {/* Circle Picker when 'Share to Circle for Yay/Nay' is chosen */}
                {outfitType !== "trip" && visibilityMode === "circle_public" && (
                  <div>
                    <label
                      htmlFor="target-circle-select"
                      className="block font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted"
                    >
                      Select Circle for Poll
                    </label>
                    {circles.length === 0 ? (
                      <p className="mt-1.5 rounded-2xl border border-coral/30 bg-coral-soft p-3 text-[11px] font-medium text-coral">
                        You aren&apos;t in any circles yet! Save as Private or
                        create a circle in ShareDrobe first.
                      </p>
                    ) : (
                      <select
                        id="target-circle-select"
                        value={targetCircleId}
                        onChange={(e) => setTargetCircleId(e.target.value)}
                        className="mt-1.5 min-h-[44px] w-full rounded-xl border border-hairline-strong bg-surface px-3.5 py-2.5 text-xs font-bold text-ink focus:border-accent focus:outline-hidden"
                      >
                        {circles.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                )}

                {modalError && (
                  <p className="rounded-2xl border border-coral/30 bg-coral-soft p-3 text-xs font-semibold text-coral">
                    {modalError}
                  </p>
                )}

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsSaveModalOpen(false)}
                    className="min-h-[44px] rounded-2xl border border-hairline bg-surface px-4 py-2.5 text-xs font-bold text-ink-secondary transition hover:text-ink"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={
                      isPending ||
                      (outfitType !== "trip" &&
                        visibilityMode === "circle_public" &&
                        circles.length === 0)
                    }
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl bg-sd-primary px-5 py-2.5 text-xs font-bold text-sd-primary-fg shadow-card transition hover:bg-sd-primary-hover active:scale-95 disabled:opacity-50"
                  >
                    {outfitType === "trip" ? (
                      <Luggage className="h-3.5 w-3.5 text-accent" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5 text-accent" />
                    )}
                    <span>
                      {isPending
                        ? "Saving..."
                        : outfitType === "trip"
                        ? "Save Trip Packing List 🧳"
                        : visibilityMode === "circle_public"
                        ? "Drop Lookbook in Circle ✨"
                        : "Save Private Look 🔒"}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Docked Bottom Navigation */}
        <BottomNav />
      </main>
    </div>
  );
}
