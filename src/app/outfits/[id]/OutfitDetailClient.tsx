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
    <div className="flex min-h-dvh flex-col items-center bg-linen sm:py-6">
      <main className="relative flex w-full max-w-md flex-1 flex-col justify-between bg-buttercream sm:rounded-[32px] sm:border sm:border-border-neutral sm:shadow-2xl">
        <div className="flex-1 p-4 pb-8 sm:p-5 sm:pb-8">
          {/* ============================================================== */}
          {/* TOP NAVIGATION BAR: Clean, uncluttered mobile header           */}
          {/* ============================================================== */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border-neutral bg-chalk px-3 py-2 text-xs font-bold text-midnight-slate transition hover:border-french-navy active:scale-95"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </button>

            <div className="flex items-center gap-2">
              {/* Circle Status Badge */}
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider shadow-2xs border",
                  isCirclePublic
                    ? "bg-dusty-lilac text-white border-dusty-lilac/80"
                    : "bg-french-navy/10 text-french-navy border-french-navy/20"
                )}
              >
                {isCirclePublic ? (
                  <>
                    <Globe className="h-3.5 w-3.5" />
                    <span className="max-w-[130px] truncate">
                      {outfit.circleName || "Circle Fit"}
                    </span>
                  </>
                ) : (
                  <>
                    <Lock className="h-3.5 w-3.5" />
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
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-border-neutral bg-chalk text-midnight-slate shadow-2xs transition hover:border-french-navy active:scale-95"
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
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-border-neutral bg-chalk text-midnight-slate shadow-2xs transition hover:border-french-navy active:scale-95"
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
                      <div className="absolute right-0 top-11 z-50 w-52 overflow-hidden rounded-2xl border border-border-neutral bg-buttercream p-1.5 shadow-xl animate-in fade-in zoom-in-95 duration-150">
                        {outfit.circleId && (
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => {
                              setIsActionsMenuOpen(false);
                              handleToggleVisibility();
                            }}
                            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-midnight-slate transition hover:bg-chalk active:scale-[0.99]"
                          >
                            {isCirclePublic ? (
                              <>
                                <Lock className="h-4 w-4 text-french-navy shrink-0" />
                                <div>
                                  <p className="font-extrabold">Make Private</p>
                                  <p className="text-[10px] font-normal text-muted">
                                    Remove from circle voting
                                  </p>
                                </div>
                              </>
                            ) : (
                              <>
                                <Globe className="h-4 w-4 text-dusty-lilac shrink-0" />
                                <div>
                                  <p className="font-extrabold">Share for Fit Check</p>
                                  <p className="text-[10px] font-normal text-muted">
                                    Post to Circle Drama Feed
                                  </p>
                                </div>
                              </>
                            )}
                          </button>
                        )}

                        {outfit.circleId && (
                          <div className="my-1 border-t border-border-neutral/60" />
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setIsActionsMenuOpen(false);
                            setIsDeleteModalOpen(true);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-rose-600 transition hover:bg-rose-50 active:scale-[0.99]"
                        >
                          <Trash2 className="h-4 w-4 text-rose-500 shrink-0" />
                          <div>
                            <p className="font-extrabold">Delete Lookbook</p>
                            <p className="text-[10px] font-normal text-rose-500/80">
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
          <div className="mt-4 overflow-hidden rounded-3xl border-2 border-dusty-lilac/60 bg-gradient-to-br from-dusty-lilac/25 via-chalk to-buttercream p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest text-dusty-lilac">
                  <Sparkles className="h-3.5 w-3.5 text-dusty-lilac" />
                  Curated Lookbook • {outfit.items.length}{" "}
                  {outfit.items.length === 1 ? "Piece" : "Pieces"}
                </span>
                <h1 className="mt-1 text-xl font-extrabold tracking-tight text-midnight-slate">
                  {outfit.title}
                </h1>
                <p className="mt-0.5 text-xs font-medium text-graphite">
                  Styled by{" "}
                  <span className="font-bold text-midnight-slate">
                    {isCreator ? "You" : outfit.creatorName}
                  </span>
                  {outfit.circleName && ` in ${outfit.circleName}`}
                </p>
              </div>
            </div>

            {/* Yay / Nay Poll Bar if Circle Public */}
            {isCirclePublic && (
              <div className="mt-4 rounded-2xl border border-dusty-lilac/40 bg-buttercream/95 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-midnight-slate">
                    Circle Fit Check ✨
                  </span>
                  <span className="text-[11px] font-semibold text-muted">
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
                      "flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-extrabold transition active:scale-95",
                      optimisticVote === "yay"
                        ? "border-2 border-emerald-600 bg-emerald-600 text-white shadow-sm"
                        : "border-border-strong bg-chalk text-midnight-slate hover:border-emerald-500"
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
                      "flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-extrabold transition active:scale-95",
                      optimisticVote === "nay"
                        ? "border-2 border-rose-600 bg-rose-600 text-white shadow-sm"
                        : "border-border-strong bg-chalk text-midnight-slate hover:border-rose-500"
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
              className={cn(
                "mt-3 flex items-center justify-between gap-2 rounded-xl border p-3 text-xs font-semibold",
                feedback.tone === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border-rose-200 bg-rose-50 text-rose-900"
              )}
            >
              <div className="flex items-center gap-2">
                {feedback.tone === "success" ? (
                  <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                )}
                <span>{feedback.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                className="rounded-lg p-1 opacity-70 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Pieces in this Lookbook */}
          <section className="mt-5" aria-label="Lookbook Garments">
            <div className="flex items-center justify-between gap-2 px-1">
              <div>
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-midnight-slate">
                  Pieces in This Fit ({outfit.items.length})
                </h2>
                <span className="text-[10px] text-muted">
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
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-french-navy px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-french-navy-hover active:scale-95 disabled:opacity-50"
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

            <div className="mt-3 grid grid-cols-2 gap-3">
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
                    className="group relative flex flex-col overflow-hidden rounded-2xl border border-border-neutral bg-chalk shadow-2xs transition hover:border-french-navy/40 hover:shadow-md"
                  >
                    <Link
                      href={`/items/${item.id}?from=/outfits/${outfit.id}`}
                      className="block"
                    >
                      <div className="relative aspect-[4/5] w-full overflow-hidden bg-buttercream">
                        <Image
                          src={item.image_url}
                          alt={item.title}
                          fill
                          unoptimized
                          className="object-cover transition duration-300 group-hover:scale-105"
                        />

                        <span
                          className={cn(
                            "absolute top-2 left-2 rounded-md px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide shadow-xs",
                            isMine
                              ? "bg-french-navy text-white"
                              : "bg-dusty-lilac text-white"
                          )}
                        >
                          {isMine
                            ? "Your Piece"
                            : `${item.ownerName.split(" ")[0]}'s Closet`}
                        </span>

                        {!isMine && (
                          <div className="absolute bottom-2 left-2 right-2">
                            {isPendingReq ? (
                              <span className="inline-flex w-full items-center justify-center gap-1 rounded-lg bg-dusty-lilac/95 px-2 py-1 text-[9px] font-bold text-white shadow-xs">
                                <Clock className="h-2.5 w-2.5" />
                                Pending ✨
                              </span>
                            ) : item.status === "Available" ? (
                              <span className="inline-flex w-full items-center justify-center rounded-lg bg-emerald-600/95 px-2 py-1 text-[9px] font-bold text-white shadow-xs">
                                Available
                              </span>
                            ) : (
                              <span className="inline-flex w-full items-center justify-center rounded-lg bg-amber-500/95 px-2 py-1 text-[9px] font-bold text-white shadow-xs">
                                {item.status}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="p-2.5">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-dusty-lilac">
                          {item.category}
                        </span>
                        <h3 className="mt-0.5 truncate text-xs font-extrabold text-midnight-slate">
                          {item.title}
                        </h3>
                      </div>
                    </Link>

                    {/* Single sleek remove action button on card for creators */}
                    {isCreator && (
                      <button
                        type="button"
                        disabled={isPending || isBeingRemoved}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleRemovePiece(item.id, item.title);
                        }}
                        className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-buttercream/95 text-graphite shadow-sm transition hover:bg-rose-50 hover:text-rose-600 active:scale-90"
                        title="Remove piece from fit"
                      >
                        {isBeingRemoved ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-rose-500" />
                        ) : (
                          <X className="h-4 w-4 stroke-[2.5]" />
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
              className="mt-6 rounded-2xl border-2 border-dusty-lilac/60 bg-chalk p-4 shadow-sm"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-french-navy text-white shadow-xs">
                  <Shirt className="h-5 w-5 text-dusty-lilac" />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-extrabold text-midnight-slate">
                    Complete This Lookbook ✨
                  </h3>
                  <p className="mt-0.5 text-xs text-graphite">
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
                  className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-xl bg-french-navy px-4 py-3 text-xs font-extrabold text-white shadow-md transition hover:bg-french-navy-hover active:scale-[0.99]"
                >
                  <Sparkles className="h-4 w-4 text-dusty-lilac" />
                  <span>
                    Request to Borrow Remaining Items (
                    {borrowableRemainingItems.length})
                  </span>
                </button>
              ) : (
                <div className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dusty-lilac/40 bg-dusty-lilac/15 px-4 py-2.5 text-xs font-bold text-french-navy">
                  <Clock className="h-4 w-4 text-dusty-lilac" />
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
            className="fixed inset-0 z-50 flex items-end justify-center bg-midnight-slate/60 p-0 sm:items-center sm:p-4 backdrop-blur-xs"
          >
            <div className="flex max-h-[85vh] w-full max-w-md flex-col rounded-t-[32px] border border-border-neutral bg-buttercream p-5 shadow-2xl sm:rounded-3xl">
              <div className="flex items-start justify-between gap-2 border-b border-border-neutral pb-3">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-md bg-dusty-lilac/20 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-dusty-lilac">
                    <Plus className="h-3 w-3 stroke-[2.5]" />
                    Add Pieces • Fit Builder
                  </span>
                  <h2
                    id="add-pieces-modal-title"
                    className="mt-1 text-lg font-extrabold text-midnight-slate"
                  >
                    Add Pieces to Fit
                  </h2>
                  <p className="text-xs text-muted">
                    Choose garments from your closet or circle racks (Max 8 total)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="rounded-xl border border-border-neutral bg-chalk p-1.5 text-muted hover:text-midnight-slate"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Search bar */}
              <div className="relative mt-3">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted" />
                <input
                  type="text"
                  placeholder="Search pieces by title, category, or tag..."
                  value={candidateSearchQuery}
                  onChange={(e) => setCandidateSearchQuery(e.target.value)}
                  className="w-full rounded-xl border border-border-strong bg-chalk py-2 pl-9 pr-3 text-xs font-semibold text-midnight-slate placeholder:text-muted focus:border-french-navy focus:outline-hidden"
                />
              </div>

              {addModalError && (
                <div className="mt-2 rounded-xl border border-rose-200 bg-rose-50 p-2 text-xs font-semibold text-rose-800">
                  {addModalError}
                </div>
              )}

              {/* Candidates Grid */}
              <div className="mt-3 flex-1 overflow-y-auto pr-1">
                {isLoadingCandidates ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <Loader2 className="h-7 w-7 animate-spin text-dusty-lilac" />
                    <p className="mt-2 text-xs font-bold text-midnight-slate">
                      Loading available closet pieces...
                    </p>
                  </div>
                ) : filteredCandidates.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 text-center">
                    <Shirt className="h-8 w-8 text-muted/60" />
                    <p className="mt-2 text-xs font-bold text-midnight-slate">
                      No eligible pieces found
                    </p>
                    <p className="text-[11px] text-muted">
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
                            "group relative flex flex-col overflow-hidden rounded-xl border p-1 text-left transition active:scale-98",
                            isSelected
                              ? "border-2 border-french-navy bg-french-navy/5 shadow-xs"
                              : "border-border-neutral bg-chalk hover:border-dusty-lilac"
                          )}
                        >
                          <div className="relative aspect-[4/5] w-full overflow-hidden rounded-lg bg-buttercream">
                            <Image
                              src={candidate.image_url}
                              alt={candidate.title}
                              fill
                              unoptimized
                              className="object-cover"
                            />
                            {isSelected && (
                              <div className="absolute inset-0 flex items-center justify-center bg-french-navy/30">
                                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-french-navy text-white shadow-md">
                                  <Check className="h-4 w-4 stroke-[3]" />
                                </span>
                              </div>
                            )}
                            <span className="absolute bottom-1 left-1 rounded-md bg-midnight-slate/80 px-1.5 py-0.5 text-[8px] font-bold uppercase text-white">
                              {candidate.ownerName}
                            </span>
                          </div>
                          <div className="p-1">
                            <p className="truncate text-[11px] font-bold text-midnight-slate">
                              {candidate.title}
                            </p>
                            <p className="text-[9px] font-semibold text-dusty-lilac uppercase">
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
              <div className="mt-3 flex items-center justify-between border-t border-border-neutral pt-3">
                <span className="text-xs font-bold text-midnight-slate">
                  {selectedCandidateIds.length} selected{" "}
                  <span className="text-[11px] font-normal text-muted">
                    ({8 - outfit.items.length - selectedCandidateIds.length} slots remaining)
                  </span>
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(false)}
                    className="rounded-xl border border-border-neutral bg-chalk px-3 py-2 text-xs font-bold text-graphite hover:text-midnight-slate"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={selectedCandidateIds.length === 0 || isPending}
                    onClick={handleAddPiecesSubmit}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-french-navy px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-french-navy-hover active:scale-95 disabled:opacity-50"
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
            className="fixed inset-0 z-50 flex items-center justify-center bg-midnight-slate/60 p-4 backdrop-blur-xs"
          >
            <div className="w-full max-w-sm rounded-3xl border border-border-neutral bg-buttercream p-5 shadow-2xl">
              <div className="flex items-center gap-3 text-rose-600">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-rose-100">
                  <Trash2 className="h-5 w-5" />
                </div>
                <div>
                  <h3
                    id="delete-lookbook-modal-title"
                    className="text-base font-extrabold text-midnight-slate"
                  >
                    Delete This Lookbook?
                  </h3>
                  <p className="text-xs text-muted">
                    This styling will be removed.
                  </p>
                </div>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-graphite">
                Are you sure you want to delete{" "}
                <span className="font-bold text-midnight-slate">
                  &ldquo;{outfit.title}&rdquo;
                </span>
                ? Your garments will remain safe in your wardrobe.
              </p>

              <div className="mt-5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={isDeletingLookbook}
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="rounded-xl border border-border-neutral bg-chalk px-4 py-2 text-xs font-bold text-midnight-slate hover:border-french-navy active:scale-95"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isDeletingLookbook}
                  onClick={handleDeleteLookbook}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-rose-700 active:scale-95 disabled:opacity-50"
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
            className="fixed inset-0 z-50 flex items-center justify-center bg-midnight-slate/60 p-4 backdrop-blur-xs"
          >
            <div className="w-full max-w-sm rounded-3xl border border-border-neutral bg-buttercream p-5 shadow-2xl">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-md bg-dusty-lilac/20 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-dusty-lilac">
                    <Sparkles className="h-3 w-3" />
                    Borrow Pieces • {borrowableRemainingItems.length}{" "}
                    {borrowableRemainingItems.length === 1 ? "Piece" : "Pieces"}
                  </span>
                  <h2
                    id="batch-borrow-modal-title"
                    className="mt-1 text-lg font-extrabold text-midnight-slate"
                  >
                    Borrow Remaining Pieces
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setIsBatchBorrowModalOpen(false)}
                  className="rounded-xl border border-border-neutral bg-chalk p-1.5 text-muted hover:text-midnight-slate"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* List of items being batch-requested */}
              <div className="mt-3 max-h-36 space-y-1.5 overflow-y-auto rounded-2xl border border-border-neutral bg-chalk p-2.5">
                {borrowableRemainingItems.map((piece) => (
                  <div
                    key={piece.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-buttercream px-2.5 py-1.5"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-lg border border-border-neutral">
                        <Image
                          src={piece.image_url}
                          alt={piece.title}
                          fill
                          unoptimized
                          className="object-cover"
                        />
                      </div>
                      <p className="truncate text-xs font-bold text-midnight-slate">
                        {piece.title}
                      </p>
                    </div>
                    <span className="shrink-0 text-[10px] font-bold text-dusty-lilac">
                      @{piece.ownerName.split(" ")[0]}
                    </span>
                  </div>
                ))}
              </div>

              <form onSubmit={handleBatchBorrowSubmit} className="mt-4 space-y-3">
                <div>
                  <label
                    htmlFor="batch-duration-select"
                    className="block text-[10px] font-extrabold uppercase tracking-wider text-muted"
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
                    className="mt-1.5 w-full rounded-xl border border-border-strong bg-chalk px-3 py-2.5 text-xs font-bold text-midnight-slate focus:border-french-navy focus:outline-hidden"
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
                  <p className="rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs font-semibold text-rose-800">
                    {modalError}
                  </p>
                )}

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsBatchBorrowModalOpen(false)}
                    className="rounded-xl border border-border-neutral bg-chalk px-4 py-2.5 text-xs font-bold text-graphite hover:text-midnight-slate"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isPending || !selectedDuration}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-french-navy px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-french-navy-hover disabled:opacity-50"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-dusty-lilac" />
                    {isPending
                      ? "Sending Requests..."
                      : `Send ${borrowableRemainingItems.length} ${
                          borrowableRemainingItems.length === 1
                            ? "Request"
                            : "Requests"
                        } ✨`}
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
