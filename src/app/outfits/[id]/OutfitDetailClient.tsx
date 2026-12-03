"use client";

import { useState, useMemo, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Sparkles,
  ThumbsUp,
  ThumbsDown,
  Lock,
  Globe,
  Check,
  Clock,
  Shirt,
  X,
  AlertCircle,
  Trash2,
  Plus,
  Search,
  Loader2,
  MoreHorizontal,
  Share2,
} from "lucide-react";
import BottomNav from "@/components/BottomNav";
import { shareViaNativeApi } from "@/utils/share";
import {
  castOutfitVote,
  batchBorrowOutfitItems,
  toggleOutfitVisibility,
  removeOutfitItem,
  addOutfitItems,
  getEligibleItemsForLookbook,
  deleteOutfit,
} from "@/app/outfits/actions";
import {
  BORROW_DURATION_OPTIONS,
  type BorrowDurationOption,
} from "@/app/sharedrobe/constants";
import type { OutfitVisibility, OutfitVoteType } from "@/app/outfits/constants";
import { cn } from "@/utils/cn";

export interface OutfitDetailGarment {
  id: string;
  title: string;
  category: string;
  tags: string[];
  image_url: string;
  owner_id: string;
  ownerName: string;
  status: string;
  hasPendingRequest: boolean;
}

export interface OutfitDetailData {
  id: string;
  title: string;
  creatorId: string;
  creatorName: string;
  circleId: string | null;
  circleName: string | null;
  visibility: OutfitVisibility;
  createdAt: string;
  yayCount: number;
  nayCount: number;
  myVote: OutfitVoteType | null;
  items: OutfitDetailGarment[];
}

interface OutfitDetailClientProps {
  outfit: OutfitDetailData;
  currentUserId: string;
  backHref: string | null;
}

export default function OutfitDetailClient({
  outfit,
  currentUserId,
  backHref,
}: OutfitDetailClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Optimistic voting state
  const [optimisticVote, setOptimisticVote] = useState<OutfitVoteType | null>(
    outfit.myVote
  );
  const [yayCount, setYayCount] = useState<number>(outfit.yayCount);
  const [nayCount, setNayCount] = useState<number>(outfit.nayCount);

  // Batch Borrow Modal state
  const [isBatchBorrowModalOpen, setIsBatchBorrowModalOpen] = useState(false);
  const [selectedDuration, setSelectedDuration] = useState<
    BorrowDurationOption | ""
  >("");
  const [modalError, setModalError] = useState<string | null>(null);
  const [localBatchRequestedIds, setLocalBatchRequestedIds] = useState<
    string[]
  >([]);

  // Creator Actions Dropdown Menu state
  const [isActionsMenuOpen, setIsActionsMenuOpen] = useState(false);

  // Delete Lookbook Modal state
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeletingLookbook, setIsDeletingLookbook] = useState(false);

  // Remove Item state
  const [removingItemId, setRemovingItemId] = useState<string | null>(null);

  // Add Item to Lookbook Modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isLoadingCandidates, setIsLoadingCandidates] = useState(false);
  const [candidateItems, setCandidateItems] = useState<
    {
      id: string;
      title: string;
      category: string;
      tags: string[];
      image_url: string;
      owner_id: string;
      ownerName: string;
      status: string;
    }[]
  >([]);
  const [selectedCandidateIds, setSelectedCandidateIds] = useState<string[]>([]);
  const [candidateSearchQuery, setCandidateSearchQuery] = useState("");
  const [addModalError, setAddModalError] = useState<string | null>(null);

  // Feedback banner
  const [feedback, setFeedback] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const normalizedCurrentUserId = currentUserId?.trim().toLowerCase();
  const isCreator =
    outfit.creatorId?.trim().toLowerCase() === normalizedCurrentUserId;
  const isCirclePublic = outfit.visibility === "circle_public";

  // Non-owned items in this outfit
  const nonOwnedItems = useMemo(
    () =>
      outfit.items.filter(
        (item) => item.owner_id?.trim().toLowerCase() !== normalizedCurrentUserId
      ),
    [outfit.items, normalizedCurrentUserId]
  );

  // Non-owned items that are Available and not yet requested by currentUserId
  const borrowableRemainingItems = useMemo(
    () =>
      nonOwnedItems.filter(
        (item) =>
          item.status === "Available" &&
          !item.hasPendingRequest &&
          !localBatchRequestedIds.includes(item.id)
      ),
    [nonOwnedItems, localBatchRequestedIds]
  );

  const handleBack = () => {
    if (backHref) {
      router.push(backHref);
    } else {
      router.back();
    }
  };

  const handleVote = (vote: OutfitVoteType) => {
    if (!isCirclePublic) return;

    const prevVote = optimisticVote;
    const prevYay = yayCount;
    const prevNay = nayCount;

    if (prevVote !== vote) {
      setOptimisticVote(vote);
      if (vote === "yay") {
        setYayCount((c) => c + 1);
        if (prevVote === "nay") setNayCount((c) => Math.max(0, c - 1));
      } else {
        setNayCount((c) => c + 1);
        if (prevVote === "yay") setYayCount((c) => Math.max(0, c - 1));
      }
    }

    startTransition(async () => {
      const res = await castOutfitVote(outfit.id, vote);
      if (!res.success) {
        setOptimisticVote(prevVote);
        setYayCount(prevYay);
        setNayCount(prevNay);
        setFeedback({
          tone: "error",
          text: res.error ?? "Could not record vote.",
        });
        return;
      }
      setFeedback({
        tone: "success",
        text: res.message ?? `Voted ${vote.toUpperCase()}!`,
      });
      router.refresh();
    });
  };

  const handleToggleVisibility = () => {
    const nextVisibility: OutfitVisibility = isCirclePublic
      ? "private"
      : "circle_public";

    startTransition(async () => {
      const res = await toggleOutfitVisibility(
        outfit.id,
        nextVisibility,
        outfit.circleId
      );
      if (!res.success) {
        setFeedback({
          tone: "error",
          text: res.error ?? "Could not change visibility.",
        });
        return;
      }
      setFeedback({
        tone: "success",
        text: res.message ?? "Lookbook visibility updated!",
      });
      router.refresh();
    });
  };

  const handleBatchBorrowSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);

    if (!selectedDuration) {
      setModalError("Pick how long you're borrowing these pieces for!");
      return;
    }

    startTransition(async () => {
      const res = await batchBorrowOutfitItems(outfit.id, selectedDuration);
      if (!res.success) {
        setModalError(res.error ?? "Could not submit borrow requests.");
        return;
      }

      setLocalBatchRequestedIds((prev) => [
        ...prev,
        ...borrowableRemainingItems.map((i) => i.id),
      ]);
      setIsBatchBorrowModalOpen(false);
      setSelectedDuration("");
      setFeedback({
        tone: "success",
        text:
          res.message ??
          "Borrow requests sent to all item owners in this lookbook! ✨",
      });
      router.refresh();
    });
  };

  const handleDeleteLookbook = () => {
    setIsDeletingLookbook(true);
    startTransition(async () => {
      const res = await deleteOutfit(outfit.id);
      setIsDeletingLookbook(false);
      setIsDeleteModalOpen(false);
      if (!res.success) {
        setFeedback({
          tone: "error",
          text: res.error ?? "Could not delete lookbook.",
        });
        return;
      }
      handleBack();
    });
  };

  const handleRemovePiece = (itemId: string, itemTitle: string) => {
    if (outfit.items.length <= 1) {
      setFeedback({
        tone: "error",
        text: "A lookbook must contain at least 1 piece. To remove this entire fit, tap Delete Fit.",
      });
      return;
    }

    setRemovingItemId(itemId);
    startTransition(async () => {
      const res = await removeOutfitItem(outfit.id, itemId);
      setRemovingItemId(null);
      if (!res.success) {
        setFeedback({
          tone: "error",
          text: res.error ?? `Could not remove "${itemTitle}".`,
        });
        return;
      }
      setFeedback({
        tone: "success",
        text: `Removed "${itemTitle}" from this lookbook.`,
      });
      router.refresh();
    });
  };

  const handleOpenAddModal = async () => {
    setIsAddModalOpen(true);
    setSelectedCandidateIds([]);
    setAddModalError(null);
    setCandidateSearchQuery("");
    setIsLoadingCandidates(true);

    try {
      const res = await getEligibleItemsForLookbook(outfit.id);
      if (res.success && res.data) {
        setCandidateItems(res.data);
      } else {
        setAddModalError(res.error ?? "Could not fetch garments.");
      }
    } catch (err) {
      console.error(err);
      setAddModalError("Failed to load garments.");
    } finally {
      setIsLoadingCandidates(false);
    }
  };

  const toggleCandidateSelection = (itemId: string) => {
    const maxSelectable = 8 - outfit.items.length;
    setSelectedCandidateIds((prev) => {
      if (prev.includes(itemId)) {
        return prev.filter((id) => id !== itemId);
      }
      if (prev.length >= maxSelectable) {
        setAddModalError(
          `You can add at most ${maxSelectable} more ${
            maxSelectable === 1 ? "piece" : "pieces"
          } to this fit.`
        );
        return prev;
      }
      setAddModalError(null);
      return [...prev, itemId];
    });
  };

  const handleAddPiecesSubmit = () => {
    if (selectedCandidateIds.length === 0) return;

    startTransition(async () => {
      const res = await addOutfitItems(outfit.id, selectedCandidateIds);
      if (!res.success) {
        setAddModalError(res.error ?? "Could not add garments.");
        return;
      }
      setIsAddModalOpen(false);
      setSelectedCandidateIds([]);
      setFeedback({
        tone: "success",
        text: res.message ?? "Added garments to lookbook! ✨",
      });
      router.refresh();
    });
  };

  const filteredCandidates = useMemo(() => {
    if (!candidateSearchQuery.trim()) return candidateItems;
    const query = candidateSearchQuery.toLowerCase();
    return candidateItems.filter(
      (c) =>
        c.title.toLowerCase().includes(query) ||
        c.category.toLowerCase().includes(query) ||
        c.tags.some((t) => t.toLowerCase().includes(query))
    );
  }, [candidateItems, candidateSearchQuery]);

  return (
    <div className="flex min-h-dvh flex-col items-center bg-backdrop sm:py-6">
      <main className="relative flex w-full max-w-md flex-1 flex-col justify-between bg-canvas sm:rounded-[36px] sm:border sm:border-hairline sm:shadow-[0_24px_80px_-20px_rgba(23,20,26,0.18)]">
        <div className="flex-1 px-4 pt-4 pb-8 sm:px-5 sm:pt-5">
          {/* ============================================================== */}
          {/* TOP NAVIGATION BAR: Clean editorial mobile header              */}
          {/* ============================================================== */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border border-hairline bg-surface px-3.5 text-xs font-bold text-ink shadow-card transition hover:border-hairline-strong active:scale-95"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </button>

            <div className="flex items-center gap-2">
              {/* Circle Status Badge */}
              <span
                className={cn(
                  "inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold tracking-wide shadow-2xs",
                  isCirclePublic
                    ? "border-accent/30 bg-accent text-white"
                    : "border-hairline bg-surface-subtle text-ink-secondary"
                )}
              >
                {isCirclePublic ? (
                  <>
                    <Globe className="h-3.5 w-3.5 shrink-0" />
                    <span className="max-w-[130px] truncate">
                      {outfit.circleName || "Circle Fit"}
                    </span>
                  </>
                ) : (
                  <>
                    <Lock className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                    <span>Private Fit</span>
                  </>
                )}
              </span>

              {/* Share via... Button */}
              <button
                type="button"
                onClick={async () => {
                  const res = await shareViaNativeApi({
                    title: outfit.title,
                    text: `Check out lookbook "${outfit.title}" on ShareDrobe!`,
                    url: `/outfits/${outfit.id}`,
                  });
                  setFeedback({
                    tone: "success",
                    text: res.message,
                  });
                }}
                className="flex h-11 w-11 items-center justify-center rounded-2xl border border-hairline bg-surface text-ink shadow-card transition hover:border-hairline-strong active:scale-95"
                title="Share via..."
                aria-label="Share lookbook"
              >
                <Share2 className="h-4 w-4" />
              </button>

              {/* Creator Options Menu */}
              {isCreator && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsActionsMenuOpen((prev) => !prev)}
                    className="flex h-11 w-11 items-center justify-center rounded-2xl border border-hairline bg-surface text-ink shadow-card transition hover:border-hairline-strong active:scale-95"
                    aria-label="Lookbook options"
                    title="Lookbook options"
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </button>

                  {/* Dropdown Menu */}
                  {isActionsMenuOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-40"
                        onClick={() => setIsActionsMenuOpen(false)}
                      />
                      <div className="absolute right-0 top-13 z-50 w-56 overflow-hidden rounded-2xl border border-hairline bg-surface p-1.5 shadow-editorial animate-in fade-in zoom-in-95 duration-150">
                        {outfit.circleId && (
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => {
                              setIsActionsMenuOpen(false);
                              handleToggleVisibility();
                            }}
                            className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-ink transition hover:bg-surface-subtle active:scale-[0.99]"
                          >
                            {isCirclePublic ? (
                              <>
                                <Lock className="h-4 w-4 shrink-0 text-ink" />
                                <div>
                                  <p className="font-bold">Make Private</p>
                                  <p className="text-[10px] font-normal text-ink-muted">
                                    Remove from circle voting
                                  </p>
                                </div>
                              </>
                            ) : (
                              <>
                                <Globe className="h-4 w-4 shrink-0 text-accent" />
                                <div>
                                  <p className="font-bold">Share for Fit Check</p>
                                  <p className="text-[10px] font-normal text-ink-muted">
                                    Post to Circle Drama Feed
                                  </p>
                                </div>
                              </>
                            )}
                          </button>
                        )}

                        {outfit.circleId && (
                          <div className="my-1 border-t border-hairline" />
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setIsActionsMenuOpen(false);
                            setIsDeleteModalOpen(true);
                          }}
                          className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-coral transition hover:bg-coral-soft active:scale-[0.99]"
                        >
                          <Trash2 className="h-4 w-4 shrink-0 text-coral" />
                          <div>
                            <p className="font-bold">Delete Lookbook</p>
                            <p className="text-[10px] font-normal text-coral/80">
                              Permanently remove fit
                            </p>
                          </div>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Lookbook Hero Header Card */}
          <div className="relative mt-4 overflow-hidden rounded-[26px] border border-hairline bg-surface p-4.5 shadow-editorial">
            <div className="pointer-events-none absolute -top-10 -right-10 h-28 w-28 rounded-full bg-accent-soft blur-2xl" />
            <div className="relative flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest text-accent">
                  <Sparkles className="h-3.5 w-3.5 text-accent" />
                  Curated Lookbook • {outfit.items.length}{" "}
                  {outfit.items.length === 1 ? "Piece" : "Pieces"}
                </span>
                <h1 className="mt-1.5 font-display text-2xl font-bold leading-tight tracking-tight text-ink">
                  {outfit.title}
                </h1>
                <p className="mt-1 text-xs font-medium text-ink-secondary">
                  Styled by{" "}
                  <span className="font-bold text-ink">
                    {isCreator ? "You" : outfit.creatorName}
                  </span>
                  {outfit.circleName && ` in ${outfit.circleName}`}
                </p>
              </div>
            </div>

            {/* Yay / Nay Poll Bar if Circle Public */}
            {isCirclePublic && (
              <div className="relative mt-4 rounded-2xl border border-hairline bg-surface-subtle/75 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-ink">
                    Circle Fit Check ✨
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-ink-muted">
                    {yayCount + nayCount}{" "}
                    {yayCount + nayCount === 1 ? "vote" : "votes"}
                  </span>
                </div>

                <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleVote("yay")}
                    className={cn(
                      "flex min-h-[44px] items-center justify-center gap-2 rounded-xl border text-xs font-extrabold transition active:scale-95",
                      optimisticVote === "yay"
                        ? "border-2 border-sage bg-sage text-white shadow-card"
                        : "border-hairline-strong bg-surface text-ink hover:border-sage/60 hover:bg-sage-soft/40"
                    )}
                  >
                    <ThumbsUp className="h-4 w-4" />
                    <span>Yay ({yayCount})</span>
                  </button>

                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleVote("nay")}
                    className={cn(
                      "flex min-h-[44px] items-center justify-center gap-2 rounded-xl border text-xs font-extrabold transition active:scale-95",
                      optimisticVote === "nay"
                        ? "border-2 border-coral bg-coral text-white shadow-card"
                        : "border-hairline-strong bg-surface text-ink hover:border-coral/60 hover:bg-coral-soft/40"
                    )}
                  >
                    <ThumbsDown className="h-4 w-4" />
                    <span>Nay ({nayCount})</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Feedback Banner */}
          {feedback && (
            <div
              role={feedback.tone === "error" ? "alert" : "status"}
              className={cn(
                "mt-3.5 flex items-center justify-between gap-2.5 rounded-2xl border px-3.5 py-2.5 text-xs font-semibold shadow-2xs",
                feedback.tone === "success"
                  ? "border-sage/30 bg-sage-soft text-ink"
                  : "border-coral/30 bg-coral-soft text-coral"
              )}
            >
              <div className="flex items-center gap-2 min-w-0">
                {feedback.tone === "success" ? (
                  <Check className="h-4 w-4 shrink-0 text-sage" />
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

          {/* Pieces in this Lookbook */}
          <section className="mt-5" aria-label="Lookbook Garments">
            <div className="flex items-center justify-between gap-2 px-1">
              <div>
                <h2 className="font-display text-lg font-bold tracking-tight text-ink">
                  Pieces in This Fit ({outfit.items.length})
                </h2>
                <span className="text-[11px] text-ink-muted">
                  {nonOwnedItems.length === 0
                    ? "100% from your closet"
                    : nonOwnedItems.length === outfit.items.length
                    ? "From circle friends' closets"
                    : `${nonOwnedItems.length} from friends' closets`}
                </span>
              </div>

              {isCreator && (
                <button
                  type="button"
                  onClick={handleOpenAddModal}
                  disabled={outfit.items.length >= 8 || isPending}
                  className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-2xl bg-ink px-4 text-xs font-bold text-white shadow-card transition hover:bg-ink-hover active:scale-95 disabled:opacity-50"
                  title={
                    outfit.items.length >= 8
                      ? "Maximum 8 pieces per lookbook"
                      : "Add more garments to this lookbook"
                  }
                >
                  <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                  <span>Add Piece</span>
                </button>
              )}
            </div>

            <div className="mt-3.5 grid grid-cols-2 gap-3">
              {outfit.items.map((item) => {
                const isMine =
                  item.owner_id?.trim().toLowerCase() ===
                  normalizedCurrentUserId;
                const isPendingReq =
                  item.hasPendingRequest ||
                  localBatchRequestedIds.includes(item.id);
                const isBeingRemoved = removingItemId === item.id;

                return (
                  <div
                    key={item.id}
                    className="group relative flex flex-col overflow-hidden rounded-[22px] border border-hairline bg-surface shadow-card transition hover:border-hairline-strong hover:shadow-editorial"
                  >
                    <Link
                      href={`/items/${item.id}?from=/outfits/${outfit.id}`}
                      className="block"
                    >
                      <div className="relative aspect-[4/5] w-full overflow-hidden bg-surface-subtle">
                        <Image
                          src={item.image_url}
                          alt={item.title}
                          fill
                          unoptimized
                          className="object-cover transition duration-300 group-hover:scale-105"
                        />

                        <span
                          className={cn(
                            "absolute top-2.5 left-2.5 rounded-lg px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wide shadow-2xs",
                            isMine
                              ? "bg-ink/90 text-white"
                              : "bg-accent/95 text-white"
                          )}
                        >
                          {isMine
                            ? "Your Piece"
                            : `${item.ownerName.split(" ")[0]}'s Closet`}
                        </span>

                        {!isMine && (
                          <div className="absolute bottom-2.5 left-2.5 right-2.5">
                            {isPendingReq ? (
                              <span className="inline-flex w-full items-center justify-center gap-1 rounded-xl bg-accent/95 px-2 py-1 text-[10px] font-bold text-white shadow-2xs">
                                <Clock className="h-3 w-3" />
                                Pending ✨
                              </span>
                            ) : item.status === "Available" ? (
                              <span className="inline-flex w-full items-center justify-center rounded-xl bg-sage/95 px-2 py-1 text-[10px] font-bold text-white shadow-2xs">
                                Available
                              </span>
                            ) : (
                              <span className="inline-flex w-full items-center justify-center rounded-xl bg-coral/95 px-2 py-1 text-[10px] font-bold text-white shadow-2xs">
                                {item.status}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="p-2.5">
                        <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-accent">
                          {item.category}
                        </span>
                        <h3 className="mt-0.5 truncate text-xs font-bold text-ink">
                          {item.title}
                        </h3>
                      </div>
                    </Link>

                    {/* Creator piece remove button */}
                    {isCreator && (
                      <button
                        type="button"
                        disabled={isPending || isBeingRemoved}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleRemovePiece(item.id, item.title);
                        }}
                        className="absolute top-2 right-2 flex h-11 w-11 items-center justify-center rounded-full border border-hairline bg-surface/95 text-ink-secondary shadow-card backdrop-blur-xs transition hover:border-coral/40 hover:bg-coral-soft hover:text-coral active:scale-90"
                        title="Remove piece from fit"
                        aria-label={`Remove ${item.title} from fit`}
                      >
                        {isBeingRemoved ? (
                          <Loader2 className="h-4 w-4 animate-spin text-coral" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* ============================================================== */}
          {/* MASTER BATCH BORROW ACTION CARD (For Non-Owned Outfit Items)   */}
          {/* ============================================================== */}
          {nonOwnedItems.length > 0 && (
            <section
              aria-label="Batch Borrow Controls"
              className="mt-6 rounded-[24px] border border-hairline bg-surface p-4 shadow-editorial"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent shadow-2xs">
                  <Shirt className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-base font-bold text-ink">
                    Complete This Lookbook ✨
                  </h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-ink-secondary">
                    {borrowableRemainingItems.length > 0
                      ? `This outfit includes ${borrowableRemainingItems.length} available ${
                          borrowableRemainingItems.length === 1
                            ? "piece"
                            : "pieces"
                        } from your friends' closets. Request them all in one tap!`
                      : "All friend pieces in this lookbook have already been requested or are currently lent out."}
                  </p>
                </div>
              </div>

              {borrowableRemainingItems.length > 0 ? (
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => {
                    setModalError(null);
                    setIsBatchBorrowModalOpen(true);
                  }}
                  className="mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-ink px-4 py-3 text-xs font-extrabold tracking-wide text-white shadow-editorial transition hover:bg-ink-hover active:scale-[0.985] disabled:opacity-50"
                >
                  <Sparkles className="h-4 w-4 text-accent" />
                  <span>
                    Batch Borrow Remaining Items (
                    {borrowableRemainingItems.length})
                  </span>
                </button>
              ) : (
                <div className="mt-4 flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-2xl border border-accent/25 bg-accent-soft px-4 py-2.5 text-xs font-bold text-ink">
                  <Clock className="h-4 w-4 text-accent" />
                  <span>All Borrowable Pieces Requested ✨</span>
                </div>
              )}
            </section>
          )}
        </div>

        {/* ================================================================ */}
        {/* MODAL: ADD PIECES TO FIT                                         */}
        {/* ================================================================ */}
        {isAddModalOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-pieces-modal-title"
            className="fixed inset-0 z-50 flex items-end justify-center bg-ink/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          >
            <div className="flex max-h-[88vh] w-full max-w-md flex-col rounded-t-[30px] border border-hairline bg-canvas px-5 pt-3 pb-5 shadow-editorial sm:rounded-[30px] sm:p-6 pb-safe">
              {/* Mobile Drag Handle */}
              <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-hairline-strong sm:hidden" />

              <div className="flex items-start justify-between gap-2 border-b border-hairline pb-3.5">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-accent-soft px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-accent">
                    <Plus className="h-3 w-3 stroke-[2.5]" />
                    Add Pieces • Fit Builder
                  </span>
                  <h2
                    id="add-pieces-modal-title"
                    className="mt-1.5 font-display text-xl font-bold text-ink"
                  >
                    Add Pieces to Fit
                  </h2>
                  <p className="text-xs text-ink-muted">
                    Choose garments from your closet or circle racks (Max 8 total)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  aria-label="Close add pieces modal"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-hairline bg-surface text-ink-muted transition hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Search bar */}
              <div className="relative mt-3.5">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                <input
                  type="text"
                  placeholder="Search pieces by title, category, or tag..."
                  value={candidateSearchQuery}
                  onChange={(e) => setCandidateSearchQuery(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-hairline-strong bg-surface py-2.5 pl-10 pr-3.5 text-xs font-semibold text-ink placeholder:text-ink-muted focus:border-ink focus:outline-hidden"
                />
              </div>

              {addModalError && (
                <div className="mt-2.5 rounded-2xl border border-coral/30 bg-coral-soft p-2.5 text-xs font-semibold text-coral">
                  {addModalError}
                </div>
              )}

              {/* Candidates Grid */}
              <div className="mt-3.5 flex-1 overflow-y-auto pr-1">
                {isLoadingCandidates ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <Loader2 className="h-7 w-7 animate-spin text-accent" />
                    <p className="mt-2 text-xs font-bold text-ink">
                      Loading available closet pieces...
                    </p>
                  </div>
                ) : filteredCandidates.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 text-center">
                    <Shirt className="h-8 w-8 text-ink-muted/60" />
                    <p className="mt-2 font-display text-sm font-bold text-ink">
                      No eligible pieces found
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink-muted">
                      All your garments or circle pieces are already in this fit or none match your search.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {filteredCandidates.map((candidate) => {
                      const isSelected = selectedCandidateIds.includes(candidate.id);
                      return (
                        <button
                          key={candidate.id}
                          type="button"
                          onClick={() => toggleCandidateSelection(candidate.id)}
                          className={cn(
                            "group relative flex flex-col overflow-hidden rounded-2xl border p-1.5 text-left transition active:scale-[0.98]",
                            isSelected
                              ? "border-2 border-accent bg-accent-soft/40 shadow-card"
                              : "border-hairline bg-surface hover:border-hairline-strong"
                          )}
                        >
                          <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-surface-subtle">
                            <Image
                              src={candidate.image_url}
                              alt={candidate.title}
                              fill
                              unoptimized
                              className="object-cover"
                            />
                            {isSelected && (
                              <div className="absolute inset-0 flex items-center justify-center bg-ink/35">
                                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-white shadow-editorial">
                                  <Check className="h-4 w-4 stroke-[3]" />
                                </span>
                              </div>
                            )}
                            <span className="absolute bottom-1.5 left-1.5 rounded-md bg-ink/85 px-1.5 py-0.5 font-mono text-[8px] font-bold uppercase text-white">
                              {candidate.ownerName}
                            </span>
                          </div>
                          <div className="p-1.5">
                            <p className="truncate text-[11px] font-bold text-ink">
                              {candidate.title}
                            </p>
                            <p className="font-mono text-[9px] font-semibold uppercase text-accent">
                              {candidate.category}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Bottom Actions */}
              <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-hairline pt-3.5">
                <span className="font-mono text-xs font-bold text-ink">
                  {selectedCandidateIds.length} selected{" "}
                  <span className="text-[11px] font-normal text-ink-muted">
                    ({8 - outfit.items.length - selectedCandidateIds.length} left)
                  </span>
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(false)}
                    className="min-h-[44px] rounded-2xl border border-hairline bg-surface px-3.5 py-2 text-xs font-bold text-ink-secondary transition hover:text-ink"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={selectedCandidateIds.length === 0 || isPending}
                    onClick={handleAddPiecesSubmit}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl bg-ink px-4 py-2 text-xs font-bold text-white shadow-card transition hover:bg-ink-hover active:scale-95 disabled:opacity-50"
                  >
                    {isPending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                    )}
                    <span>
                      Add {selectedCandidateIds.length}{" "}
                      {selectedCandidateIds.length === 1 ? "Piece" : "Pieces"}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* MODAL: DELETE LOOKBOOK CONFIRMATION                              */}
        {/* ================================================================ */}
        {isDeleteModalOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-lookbook-modal-title"
            className="fixed inset-0 z-50 flex items-end justify-center bg-ink/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          >
            <div className="w-full max-w-md rounded-t-[30px] border border-hairline bg-canvas px-5 pt-3 pb-5 shadow-editorial sm:max-w-sm sm:rounded-[30px] sm:p-6 pb-safe">
              {/* Mobile Drag Handle */}
              <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-hairline-strong sm:hidden" />

              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 text-coral">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-coral-soft">
                    <Trash2 className="h-5 w-5" />
                  </div>
                  <div>
                    <h3
                      id="delete-lookbook-modal-title"
                      className="font-display text-lg font-bold text-ink"
                    >
                      Delete This Lookbook?
                    </h3>
                    <p className="text-xs text-ink-muted">
                      This styling will be removed.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isDeletingLookbook}
                  onClick={() => setIsDeleteModalOpen(false)}
                  aria-label="Close delete confirmation"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-hairline bg-surface text-ink-muted transition hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-3.5 text-xs leading-relaxed text-ink-secondary">
                Are you sure you want to delete{" "}
                <span className="font-bold text-ink">
                  &ldquo;{outfit.title}&rdquo;
                </span>
                ? Your garments will remain safe in your wardrobe.
              </p>

              <div className="mt-5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={isDeletingLookbook}
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="min-h-[44px] rounded-2xl border border-hairline bg-surface px-4 py-2 text-xs font-bold text-ink transition hover:border-hairline-strong active:scale-95"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isDeletingLookbook}
                  onClick={handleDeleteLookbook}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl bg-coral px-5 py-2 text-xs font-bold text-white shadow-card transition hover:bg-coral/90 active:scale-95 disabled:opacity-50"
                >
                  {isDeletingLookbook ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                  <span>Delete Fit</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* BATCH BORROW REQUEST MODAL (With Mandatory Duration Intents)     */}
        {/* ================================================================ */}
        {isBatchBorrowModalOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="batch-borrow-modal-title"
            className="fixed inset-0 z-50 flex items-end justify-center bg-ink/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          >
            <div className="w-full max-w-md rounded-t-[30px] border border-hairline bg-canvas px-5 pt-3 pb-5 shadow-editorial sm:max-w-sm sm:rounded-[30px] sm:p-6 pb-safe">
              {/* Mobile Drag Handle */}
              <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-hairline-strong sm:hidden" />

              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-accent-soft px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-accent">
                    <Sparkles className="h-3 w-3" />
                    Borrow Pieces • {borrowableRemainingItems.length}{" "}
                    {borrowableRemainingItems.length === 1 ? "Piece" : "Pieces"}
                  </span>
                  <h2
                    id="batch-borrow-modal-title"
                    className="mt-1.5 font-display text-xl font-bold text-ink"
                  >
                    Borrow Remaining Pieces
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setIsBatchBorrowModalOpen(false)}
                  aria-label="Close borrow modal"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-hairline bg-surface text-ink-muted transition hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* List of items being batch-requested */}
              <div className="mt-3.5 max-h-40 space-y-2 overflow-y-auto rounded-2xl border border-hairline bg-surface p-2.5 shadow-2xs">
                {borrowableRemainingItems.map((piece) => (
                  <div
                    key={piece.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-surface-subtle px-2.5 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-hairline bg-surface">
                        <Image
                          src={piece.image_url}
                          alt={piece.title}
                          fill
                          unoptimized
                          className="object-cover"
                        />
                      </div>
                      <p className="truncate text-xs font-bold text-ink">
                        {piece.title}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] font-bold text-accent">
                      @{piece.ownerName.split(" ")[0]}
                    </span>
                  </div>
                ))}
              </div>

              <form onSubmit={handleBatchBorrowSubmit} className="mt-4 space-y-3.5">
                <div>
                  <label
                    htmlFor="batch-duration-select"
                    className="block font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted"
                  >
                    How long are you borrowing this fit for? (Required)
                  </label>
                  <select
                    id="batch-duration-select"
                    required
                    value={selectedDuration}
                    onChange={(e) =>
                      setSelectedDuration(
                        e.target.value as BorrowDurationOption | ""
                      )
                    }
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-hairline-strong bg-surface px-3.5 py-2.5 text-xs font-bold text-ink focus:border-ink focus:outline-hidden"
                  >
                    <option value="" disabled>
                      Choose your borrow vibe...
                    </option>
                    {BORROW_DURATION_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                {modalError && (
                  <p className="rounded-2xl border border-coral/30 bg-coral-soft p-3 text-xs font-semibold text-coral">
                    {modalError}
                  </p>
                )}

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsBatchBorrowModalOpen(false)}
                    className="min-h-[44px] rounded-2xl border border-hairline bg-surface px-4 py-2.5 text-xs font-bold text-ink-secondary transition hover:text-ink"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isPending || !selectedDuration}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl bg-ink px-5 py-2.5 text-xs font-bold text-white shadow-card transition hover:bg-ink-hover active:scale-95 disabled:opacity-50"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-accent" />
                    <span>
                      {isPending
                        ? "Sending Requests..."
                        : `Send ${borrowableRemainingItems.length} ${
                            borrowableRemainingItems.length === 1
                              ? "Request"
                              : "Requests"
                          } ✨`}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Docked Bottom Nav */}
        <BottomNav />
      </main>
    </div>
  );
}
