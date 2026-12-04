"use client";

import React, { useState, useTransition } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Shirt,
  Tag,
  Trash2,
  Loader2,
  Check,
  Users,
  Clock,
  Megaphone,
  Mail,
  Siren,
  Sparkles,
  X,
  Copy,
  Camera,
  QrCode,
  ScanLine,
  ShieldCheck,
  History,
  Share2,
  Pencil,
} from "lucide-react";
import BottomNav from "@/components/BottomNav";
import GarmentImage from "@/components/GarmentImage";
import FormMessage from "@/components/ui/FormMessage";
import { cn } from "@/utils/cn";
import { shareViaNativeApi } from "@/utils/share";
import {
  updateItemStatus,
  updateItemTags,
  deleteItem,
} from "@/app/items/actions";
import {
  nudgeReturn,
  resolveBorrowDrama,
  cancelBorrowRequest,
  generateHandoffToken,
  toggleWearingToday,
} from "@/app/sharedrobe/actions";
import {
  ALLOWED_ITEM_STATUSES,
  ALLOWED_ITEM_TAGS,
  type ItemStatus,
} from "@/app/items/constants";
import type { ItemHistoryEvent } from "@/app/sharedrobe/constants";

const BorrowRequestModal = dynamic(
  () => import("@/components/BorrowRequestModal"),
  { ssr: false }
);
const HandoffQrModal = dynamic(() => import("@/components/HandoffQrModal"), {
  ssr: false,
});
const QRScannerModal = dynamic(() => import("@/components/QRScannerModal"), {
  ssr: false,
});
const ShareItemModal = dynamic(() => import("@/components/ShareItemModal"), {
  ssr: false,
});
const ItemQuickEditModal = dynamic(
  () => import("@/components/ItemQuickEditModal"),
  { ssr: false }
);

function computeOptimisticWearingUntilIso(): string {
  return new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
}

function isFutureTimestamp(iso?: string | null): boolean {
  if (!iso) return false;
  return new Date(iso).getTime() > Date.now();
}

export interface FriendOption {
  id: string;
  fullName: string;
  email: string;
}

export interface OwnerPendingBorrowRequest {
  id: string;
  requesterId: string;
  requesterName: string;
  requesterEmail?: string;
  circleId: string;
  circleName: string;
  durationIntent: string;
  createdAt: string;
}

export interface ItemDetailData {
  id: string;
  ownerId: string;
  title: string;
  category: string;
  size?: string | null;
  imageUrl: string;
  tags: string[];
  status: ItemStatus;
  borrowedBy: string | null;
  borrowerName: string | null;
  ownerName: string;
  createdAt: string;
  wearingTodayUntil?: string | null;
  detectedColor?: string | null;
}

interface ItemDetailClientProps {
  item: ItemDetailData;
  friends: FriendOption[];
  isOwner: boolean;
  currentUserId: string;
  backHref?: string;
  borrowCircle?: { id: string; name: string } | null;
  initialPendingBorrowRequest?: { id: string; durationIntent: string } | null;
  ownerPendingBorrowRequests?: OwnerPendingBorrowRequest[];
  initialTimelineEvents?: ItemHistoryEvent[];
  currentSharedCircles?: { id: string; name: string }[];
  passportSlot?: React.ReactNode;
}

interface DetailsPatchState {
  fromTitle: string;
  fromCategory: string;
  fromSize: string | null;
  title: string;
  category: string;
  size: string | null;
}

export function GarmentPassportSection({
  initialTimelineEvents = [],
}: {
  initialTimelineEvents?: ItemHistoryEvent[];
}) {
  return (
    <section className="mt-2 rounded-[24px] border border-sd-border bg-sd-surface p-4 shadow-card">
      <div className="flex items-center justify-between border-b border-sd-border pb-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sd-primary text-sd-primary-fg shadow-2xs">
            <History size={14} />
          </span>
          <div>
            <h3 className="font-display text-sm font-bold text-sd-ink">
              Garment Passport • 90-Day History
            </h3>
            <p className="text-[11px] text-sd-ink-muted">
              Verified handoffs, circle loans &amp; closet drama
            </p>
          </div>
        </div>
        <span className="shrink-0 rounded-full border border-sd-border bg-sd-accent-soft px-2.5 py-0.5 font-mono text-[10px] font-bold text-sd-accent-fg">
          {initialTimelineEvents.length}{" "}
          {initialTimelineEvents.length === 1 ? "stamp" : "stamps"}
        </span>
      </div>

      <div className="mt-4">
        {initialTimelineEvents.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-6 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sd-success-soft text-sd-success shadow-2xs">
              <ShieldCheck size={20} />
            </div>
            <p className="mt-2.5 font-display text-sm font-bold text-sd-ink">
              Passport Clean ✨
            </p>
            <p className="mt-1 max-w-xs text-[11px] leading-relaxed text-sd-ink-muted">
              No loans or drama recorded in the last 90 days. Every in-person
              handoff scanned with QR gets stamped here permanently!
            </p>
          </div>
        ) : (
          <div className="relative space-y-3.5 pl-7 before:absolute before:top-2 before:bottom-2 before:left-2.5 before:w-0.5 before:bg-sd-border-strong">
            {initialTimelineEvents.map((event) => (
              <div key={event.event_id} className="group relative">
                {/* Timeline node marker */}
                <span
                  className={cn(
                    "absolute top-1.5 -left-7 flex h-5 w-5 items-center justify-center rounded-full border shadow-card transition",
                    event.is_qr_verified
                      ? "border-sd-success bg-sd-success text-white"
                      : "border-sd-primary bg-sd-primary text-sd-primary-fg"
                  )}
                >
                  {event.is_qr_verified ? (
                    <ShieldCheck size={11} strokeWidth={2.5} />
                  ) : (
                    <Sparkles size={9} />
                  )}
                </span>

                <div className="rounded-2xl border border-sd-border bg-sd-subtle/60 p-3.5 transition hover:border-sd-accent/40">
                  {/* Event Header with Date & Circle Pill */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-medium text-sd-ink-muted">
                      {new Date(event.created_at).toLocaleDateString(
                        undefined,
                        {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        }
                      )}
                    </span>

                    <span className="rounded-lg border border-sd-border bg-sd-surface px-2 py-0.5 font-mono text-[9px] font-bold text-sd-accent">
                      {event.circle_name}
                    </span>
                  </div>

                  {/* Distinct Badge for QR-Verified Handoffs */}
                  {event.is_qr_verified && (
                    <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-sd-success/30 bg-sd-success-soft px-2.5 py-1 text-[10px] font-extrabold text-sd-success shadow-2xs">
                      <ShieldCheck size={12} className="shrink-0 text-sd-success" />
                      <span>🤝 QR-Verified In-Person Handoff</span>
                    </div>
                  )}

                  {/* Event message / text */}
                  <p className="mt-2 text-xs leading-snug font-semibold text-sd-ink">
                    {event.message ||
                      (event.event_type === "qr_handoff_verified"
                        ? `🤝 In-person QR handoff verified with ${
                            event.actor_name || "a circle bestie"
                          }`
                        : `Activity logged by ${
                            event.actor_name || "a friend"
                          }`)}
                  </p>

                  {event.actor_name && (
                    <div className="mt-2 flex items-center gap-1.5 border-t border-sd-border pt-1.5">
                      <span className="font-mono text-[9px] text-sd-ink-muted">
                        Stamper:
                      </span>
                      <span className="font-mono text-[9px] font-bold text-sd-ink">
                        {event.actor_name}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default function ItemDetailClient({
  item,
  friends,
  isOwner,
  currentUserId,
  backHref = "/",
  borrowCircle = null,
  initialPendingBorrowRequest = null,
  ownerPendingBorrowRequests = [],
  initialTimelineEvents = [],
  currentSharedCircles = [],
  passportSlot,
}: ItemDetailClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isTogglingWearing, startToggleWearing] = useTransition();

  const [activeAction, setActiveAction] = useState<
    | "status"
    | "details"
    | "tags"
    | "delete"
    | "nudge_private"
    | "nudge_public"
    | "resolve_drama"
    | "cancel_borrow"
    | null
  >(null);

  // Quick-Edit Details state
  const [detailsPatch, setDetailsPatch] = useState<DetailsPatchState | null>(
    null
  );
  const [isEditingDetails, setIsEditingDetails] = useState(false);

  // Contextual QR Scanner for Borrower
  const [isBorrowerScannerOpen, setIsBorrowerScannerOpen] = useState(false);

  // Optimistically committed + editing status state
  const [savedStatus, setSavedStatus] = useState<ItemStatus>(item.status);
  const [savedBorrowerId, setSavedBorrowerId] = useState<string | null>(
    item.borrowedBy
  );
  const [savedBorrowerName, setSavedBorrowerName] = useState<string | null>(
    item.borrowerName
  );
  const [currentStatus, setCurrentStatus] = useState<ItemStatus>(item.status);
  const [selectedBorrowerId, setSelectedBorrowerId] = useState<string | null>(
    item.borrowedBy
  );

  // Optimistically committed + editing tags state
  const [savedTags, setSavedTags] = useState<string[]>(item.tags);
  const [selectedTags, setSelectedTags] = useState<string[]>(item.tags);

  // Modals state
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDuplicateModalOpen, setIsDuplicateModalOpen] = useState(false);
  const [isNudgeModalOpen, setIsNudgeModalOpen] = useState(false);
  const [isBorrowModalOpen, setIsBorrowModalOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [hasRequestedBorrow, setHasRequestedBorrow] = useState(
    Boolean(initialPendingBorrowRequest)
  );

  // QR Generation state (Lender)
  const [selectedBorrowRequestForQr, setSelectedBorrowRequestForQr] =
    useState<OwnerPendingBorrowRequest | null>(null);
  const [generatedQrToken, setGeneratedQrToken] = useState<string | null>(null);
  const [qrExpiresAt, setQrExpiresAt] = useState<string | null>(null);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [isGeneratingQr, setIsGeneratingQr] = useState(false);
  const [qrError, setQrError] = useState<string | null>(null);

  // 24-Hour Wearing Today Lock state
  const [wearingTodayUntil, setWearingTodayUntil] = useState<string | null>(
    item.wearingTodayUntil || null
  );
  const [isWearingLocked, setIsWearingLocked] = useState<boolean>(() =>
    isFutureTimestamp(item.wearingTodayUntil)
  );

  // Feedback banner state
  const [feedback, setFeedback] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const isDetailsPatchActive =
    detailsPatch !== null &&
    item.title === detailsPatch.fromTitle &&
    item.category === detailsPatch.fromCategory &&
    (item.size ?? null) === detailsPatch.fromSize;

  const detailTitle = isDetailsPatchActive ? detailsPatch.title : item.title;
  const detailCategory = isDetailsPatchActive
    ? detailsPatch.category
    : item.category;
  const detailSize = isDetailsPatchActive
    ? detailsPatch.size
    : (item.size ?? null);

  const showFeedback = (tone: "success" | "error", text: string) => {
    setFeedback({ tone, text });
    setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  };

  const handleToggleWearingToday = () => {
    const prevUntil = wearingTodayUntil;
    const prevLocked = isWearingLocked;
    const willBeLocked = !prevLocked;
    const optimisticUntil = willBeLocked
      ? computeOptimisticWearingUntilIso()
      : null;

    setWearingTodayUntil(optimisticUntil);
    setIsWearingLocked(willBeLocked);

    startToggleWearing(async () => {
      try {
        const res = await toggleWearingToday(item.id);
        if (res.success) {
          setWearingTodayUntil(res.data?.wearingTodayUntil || null);
          setIsWearingLocked(Boolean(res.data?.isWearingToday));
          showFeedback("success", res.message);
        } else {
          setWearingTodayUntil(prevUntil);
          setIsWearingLocked(prevLocked);
          showFeedback(
            "error",
            res.error || "Failed to update wearing today lock."
          );
        }
      } catch (err) {
        console.error("[ItemDetailClient] Toggle wearing today error:", err);
        setWearingTodayUntil(prevUntil);
        setIsWearingLocked(prevLocked);
        showFeedback("error", "An unexpected error occurred.");
      }
    });
  };

  const handleGenerateQr = async (req: OwnerPendingBorrowRequest) => {
    setIsGeneratingQr(true);
    setQrError(null);
    setSelectedBorrowRequestForQr(req);

    try {
      const res = await generateHandoffToken(req.id);
      if (!res.success) {
        setQrError(res.error || "Failed to generate handoff QR code.");
        return;
      }

      if (res.data) {
        setGeneratedQrToken(res.data.token);
        setQrExpiresAt(res.data.expiresAt);
        setIsQrModalOpen(true);
      }
    } catch (err) {
      console.error("[ItemDetailClient] Generate QR error:", err);
      setQrError("An unexpected error occurred while generating QR token.");
    } finally {
      setIsGeneratingQr(false);
    }
  };

  const handleDuplicateConfirm = (duplicatePhoto: boolean) => {
    setIsDuplicateModalOpen(false);
    try {
      const duplicateData = {
        title: duplicatePhoto ? `${detailTitle} (Copy)` : detailTitle,
        category: detailCategory,
        size: detailSize || "",
        tags: selectedTags.length > 0 ? selectedTags : item.tags,
        is_sharable: true,
        imageUrl: duplicatePhoto ? item.imageUrl : null,
      };
      localStorage.setItem(
        "sharedrobe_duplicate_item",
        JSON.stringify(duplicateData)
      );
    } catch (err) {
      console.warn("Could not save duplicate item to localStorage:", err);
    }
    router.push("/?action=add_item");
  };

  // Has status changed for Lent Out confirmation?
  const isLentOutPendingSave =
    currentStatus === "Lent Out" &&
    (savedStatus !== "Lent Out" || selectedBorrowerId !== savedBorrowerId);

  // Has tags changed from committed value?
  const areTagsChanged =
    selectedTags.length !== savedTags.length ||
    !selectedTags.every((t) => savedTags.includes(t));

  // Toggle tag selection
  const handleToggleTag = (tag: string) => {
    if (!isOwner) return;
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  // Immediate status toggle for Available / In Laundry, or reveal friend picker for Lent Out
  const handleQuickStatusSelect = (st: ItemStatus) => {
    if (!isOwner || isPending) return;

    if (st === "Lent Out") {
      setCurrentStatus("Lent Out");
      return;
    }

    setCurrentStatus(st);
    setSelectedBorrowerId(null);

    if (savedStatus === st && savedBorrowerId === null) {
      return;
    }

    const prevSavedStatus = savedStatus;
    const prevSavedBorrowerId = savedBorrowerId;
    const prevSavedBorrowerName = savedBorrowerName;

    setSavedStatus(st);
    setSavedBorrowerId(null);
    setSavedBorrowerName(null);
    showFeedback("success", `Garment status updated to "${st}".`);

    setActiveAction("status");
    startTransition(async () => {
      try {
        const res = await updateItemStatus(item.id, st, null);
        setActiveAction(null);

        if (res.success) {
          router.refresh();
        } else {
          setSavedStatus(prevSavedStatus);
          setSavedBorrowerId(prevSavedBorrowerId);
          setSavedBorrowerName(prevSavedBorrowerName);
          setCurrentStatus(prevSavedStatus);
          setSelectedBorrowerId(prevSavedBorrowerId);
          showFeedback("error", res.error);
        }
      } catch {
        setActiveAction(null);
        setSavedStatus(prevSavedStatus);
        setSavedBorrowerId(prevSavedBorrowerId);
        setSavedBorrowerName(prevSavedBorrowerName);
        setCurrentStatus(prevSavedStatus);
        setSelectedBorrowerId(prevSavedBorrowerId);
        showFeedback("error", "Failed to update garment status.");
      }
    });
  };

  // Save Status for Lent Out loan confirmation (0ms optimistic update + rollback on failure)
  const handleSaveStatus = () => {
    if (!isOwner || isPending) return;

    if (currentStatus === "Lent Out" && !selectedBorrowerId) {
      showFeedback(
        "error",
        "Please select which friend borrowed this garment."
      );
      return;
    }

    const prevSavedStatus = savedStatus;
    const prevSavedBorrowerId = savedBorrowerId;
    const prevSavedBorrowerName = savedBorrowerName;
    const nextStatus = currentStatus;
    const nextBorrowerId =
      nextStatus === "Lent Out" ? selectedBorrowerId : null;
    const matchedFriend = nextBorrowerId
      ? friends.find((f) => f.id === nextBorrowerId)
      : null;

    setSavedStatus(nextStatus);
    setSavedBorrowerId(nextBorrowerId);
    setSavedBorrowerName(
      nextStatus === "Lent Out"
        ? matchedFriend?.fullName || matchedFriend?.email || "Friend"
        : null
    );
    showFeedback("success", `Garment status updated to "${nextStatus}".`);

    setActiveAction("status");
    startTransition(async () => {
      const res = await updateItemStatus(item.id, nextStatus, nextBorrowerId);
      setActiveAction(null);

      if (res.success) {
        router.refresh();
      } else {
        setSavedStatus(prevSavedStatus);
        setSavedBorrowerId(prevSavedBorrowerId);
        setSavedBorrowerName(prevSavedBorrowerName);
        setCurrentStatus(prevSavedStatus);
        setSelectedBorrowerId(prevSavedBorrowerId);
        showFeedback("error", res.error);
      }
    });
  };

  // Save Tags (0ms optimistic update + rollback on failure)
  const handleSaveTags = () => {
    if (!isOwner || isPending) return;

    const prevTags = savedTags;
    const nextTags = [...selectedTags];
    setSavedTags(nextTags);
    showFeedback("success", "Garment tags updated successfully.");

    setActiveAction("tags");
    startTransition(async () => {
      const res = await updateItemTags(item.id, nextTags);
      setActiveAction(null);

      if (res.success) {
        router.refresh();
      } else {
        setSavedTags(prevTags);
        setSelectedTags(prevTags);
        showFeedback("error", res.error);
      }
    });
  };

  // Navigate back to the previous screen (e.g. Circle Closet, ShareDrobe, or MyDrobe)
  const handleBack = () => {
    if (backHref && backHref !== "/") {
      router.push(backHref);
      return;
    }

    if (
      typeof window !== "undefined" &&
      window.history.length > 1 &&
      document.referrer &&
      document.referrer.startsWith(window.location.origin)
    ) {
      router.back();
      return;
    }

    router.push("/");
  };

  // Delete Garment
  const handleConfirmDelete = () => {
    if (!isOwner || isPending) return;

    setActiveAction("delete");
    startTransition(async () => {
      const res = await deleteItem(item.id, item.imageUrl);
      setActiveAction(null);

      if (res.success) {
        setIsDeleteModalOpen(false);
        router.push(backHref || "/");
      } else {
        showFeedback("error", res.error);
        setIsDeleteModalOpen(false);
      }
    });
  };

  // Nudge Borrower to Return Garment ('private' | 'public')
  const handleNudgeReturn = (type: "private" | "public") => {
    if (!isOwner || isPending) return;

    setActiveAction(type === "private" ? "nudge_private" : "nudge_public");
    startTransition(async () => {
      const res = await nudgeReturn(item.id, type);
      setActiveAction(null);
      setIsNudgeModalOpen(false);

      if (res.success) {
        showFeedback("success", res.message);
        router.refresh();
      } else {
        showFeedback("error", res.error);
      }
    });
  };

  // Resolve Borrow Drama & Mark Item Returned (0ms optimistic update + rollback)
  const handleResolveDrama = () => {
    if (isPending) return;

    const prevStatus = savedStatus;
    const prevBorrowerId = savedBorrowerId;
    const prevBorrowerName = savedBorrowerName;

    setSavedStatus("Available");
    setSavedBorrowerId(null);
    setSavedBorrowerName(null);
    setCurrentStatus("Available");
    setSelectedBorrowerId(null);

    setActiveAction("resolve_drama");
    startTransition(async () => {
      const res = await resolveBorrowDrama({
        itemId: item.id,
        circleId: borrowCircle?.id ?? null,
      });
      setActiveAction(null);

      if (res.success) {
        showFeedback("success", res.message);
        router.refresh();
      } else {
        setSavedStatus(prevStatus);
        setSavedBorrowerId(prevBorrowerId);
        setSavedBorrowerName(prevBorrowerName);
        setCurrentStatus(prevStatus);
        setSelectedBorrowerId(prevBorrowerId);
        showFeedback("error", res.error);
      }
    });
  };

  // Cancel Pending Borrow Request before Lender Approves (0ms optimistic update + rollback)
  const handleCancelBorrowRequest = () => {
    if (isPending) return;

    setHasRequestedBorrow(false);
    setActiveAction("cancel_borrow");
    startTransition(async () => {
      const res = await cancelBorrowRequest({
        requestId: initialPendingBorrowRequest?.id ?? null,
        itemId: item.id,
        circleId: borrowCircle?.id ?? null,
      });
      setActiveAction(null);

      if (res.success) {
        showFeedback("success", res.message);
        router.refresh();
      } else {
        setHasRequestedBorrow(true);
        showFeedback("error", res.error);
      }
    });
  };

  return (
    <div className="flex min-h-dvh flex-col items-center bg-sd-subtle sm:py-6">
      <main className="relative flex w-full max-w-md flex-1 flex-col justify-between bg-sd-canvas sm:rounded-[36px] sm:border sm:border-sd-border sm:shadow-[0_24px_80px_-20px_rgb(var(--sd-shadow-rgb)/0.18)]">
        <div className="flex-1 px-4 pt-4 pb-8 sm:px-5 sm:pt-5">
          {/* Screen Header with back link */}
          <header className="flex items-center justify-between gap-2 border-b border-sd-border px-1 pt-1 pb-3.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={handleBack}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-sd-border bg-sd-surface text-sd-ink shadow-card transition hover:bg-sd-subtle active:scale-95"
                aria-label="Go back"
              >
                <ArrowLeft size={18} />
              </button>
              <div className="min-w-0">
                <p className="text-[11px] font-extrabold uppercase tracking-widest text-sd-accent">
                  Garment Details
                </p>
                <h1 className="mt-0.5 truncate font-display text-xl font-bold tracking-tight text-sd-ink">
                  {detailTitle}
                </h1>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={async () => {
                  const res = await shareViaNativeApi({
                    title: detailTitle,
                    text: `Check out "${detailTitle}" on ShareDrobe!`,
                    url: `/items/${item.id}`,
                  });
                  showFeedback("success", res.message);
                }}
                className="flex h-11 w-11 items-center justify-center rounded-2xl border border-sd-border bg-sd-surface text-sd-ink shadow-card transition hover:bg-sd-subtle active:scale-95"
                title="Share via..."
                aria-label="Share garment"
              >
                <Share2 size={16} />
              </button>
              {detailSize && (
                <span className="rounded-xl border border-sd-accent/30 bg-sd-accent-soft px-2 py-1 font-mono text-[11px] font-bold text-sd-accent-fg">
                  {detailSize}
                </span>
              )}
              <span className="rounded-xl border border-sd-border bg-sd-subtle px-2.5 py-1 font-mono text-[11px] font-bold text-sd-ink">
                {detailCategory}
              </span>
            </div>
          </header>

          {/* Feedback Alert Banner */}
          {feedback && (
            <div className="mt-3">
              <FormMessage tone={feedback.tone}>{feedback.text}</FormMessage>
            </div>
          )}

          {/* High-Res Garment Image Container */}
          <div className="relative mt-4 overflow-hidden rounded-[26px] border border-sd-border bg-sd-surface shadow-card">
            <div className="relative aspect-[4/5] w-full bg-sd-subtle">
              <GarmentImage
                src={item.imageUrl}
                alt={detailTitle}
                variant="hero"
                priority
              />

              {/* Category, Size & Detected Color badge */}
              <div className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-xl bg-sd-ink/90 px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-white shadow-2xs">
                <Shirt size={11} />
                <span>{detailCategory}</span>
                {detailSize && (
                  <span className="rounded bg-white/15 px-1.5 py-0.5 text-[9px] text-white">
                    {detailSize}
                  </span>
                )}
                {item.detectedColor && (
                  <span
                    className="ml-0.5 h-2.5 w-2.5 rounded-full border border-white/60"
                    style={{ backgroundColor: item.detectedColor }}
                    title={`Color ${item.detectedColor}`}
                  />
                )}
              </div>

              {/* Current Status Pill */}
              <div className="absolute top-3 right-3">
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-3 py-1 font-mono text-[10px] font-bold shadow-card",
                    savedStatus === "Available" &&
                      "border-sd-success bg-sd-success text-white",
                    savedStatus === "Lent Out" &&
                      "border-sd-accent bg-sd-accent text-white",
                    savedStatus === "In Laundry" &&
                      "border-sd-accent/30 bg-sd-accent-soft text-sd-accent-fg"
                  )}
                >
                  {savedStatus === "Available" && (
                    <Check size={11} strokeWidth={3} />
                  )}
                  {savedStatus === "Lent Out" && <Users size={11} />}
                  {savedStatus === "In Laundry" && <Clock size={11} />}
                  <span>
                    {savedStatus === "Lent Out" && savedBorrowerName
                      ? `Lent to ${savedBorrowerName.split(" ")[0]}`
                      : savedStatus}
                  </span>
                </span>
              </div>
            </div>
          </div>

          {/* Garment Details & Management */}
          <div className="mt-4 space-y-4">
            {/* Prominent Style in Lookbook CTA (Owners & Circle Members) */}
            <Link
              href={`/outfits/builder?preset=${item.id}&from=/items/${item.id}`}
              prefetch={true}
              className="flex min-h-[50px] w-full items-center justify-between gap-3 rounded-[22px] border border-sd-accent/35 bg-gradient-to-r from-sd-accent-soft via-sd-surface to-sd-subtle px-4 py-3 shadow-card transition hover:border-sd-accent hover:shadow-editorial active:scale-[0.99]"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sd-accent text-white shadow-2xs">
                  <Sparkles size={16} />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold text-sd-ink">
                    Style in Lookbook ✨
                  </p>
                  <p className="truncate text-[10px] font-medium text-sd-ink-muted">
                    Pair this piece in your Lookbook Studio
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-xl bg-sd-primary px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-sd-primary-fg shadow-2xs">
                Open →
              </span>
            </Link>

            {/* OWNER INLINE QUICK-EDIT DETAILS TRIGGER */}
            {isOwner && (
              <section className="rounded-[22px] border border-sd-border bg-sd-surface p-4 shadow-card">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-sd-ink-muted">
                      Garment Info
                    </span>
                    <p className="mt-0.5 truncate text-xs font-bold text-sd-ink">
                      {detailTitle} •{" "}
                      <span className="text-sd-accent">{detailCategory}</span>
                      {detailSize ? ` • Size ${detailSize}` : " • No size"}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => setIsEditingDetails(true)}
                    className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl border border-sd-border bg-sd-subtle px-3 py-1.5 text-xs font-bold text-sd-ink shadow-2xs transition hover:border-sd-primary hover:bg-sd-surface active:scale-95 disabled:opacity-50"
                  >
                    <Pencil size={12} className="text-sd-accent" />
                    <span>Edit Details</span>
                  </button>
                </div>
              </section>
            )}

            {/* SECTION 1: STATUS TOGGLE & CONDITIONAL FRIEND SELECTOR */}
            <section className="rounded-[22px] border border-sd-border bg-sd-surface p-4 shadow-card">
              <div className="mb-2.5 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-sd-ink-muted">
                    Lending &amp; Closet Status
                  </span>
                </div>
                {!isOwner && (
                  <span className="rounded-full bg-sd-subtle px-2 py-0.5 font-mono text-[9px] font-semibold text-sd-ink-muted">
                    View Only
                  </span>
                )}
              </div>

              {isOwner ? (
                <div className="space-y-3">
                  {/* Instant 1-tap Status Segmented Control for Available / In Laundry; friend picker for Lent Out */}
                  <div className="grid grid-cols-3 gap-2">
                    {ALLOWED_ITEM_STATUSES.map((st) => {
                      const isSelected = currentStatus === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          disabled={isPending && activeAction === "status"}
                          onClick={() => handleQuickStatusSelect(st)}
                          className={cn(
                            "flex min-h-[44px] flex-col items-center justify-center rounded-xl border px-1.5 py-2 text-center transition active:scale-95 disabled:opacity-60",
                            isSelected
                              ? "border-sd-primary bg-sd-primary font-bold text-sd-primary-fg shadow-card"
                              : "border-sd-border bg-sd-subtle text-xs font-semibold text-sd-ink-muted hover:border-sd-border-strong hover:text-sd-ink"
                          )}
                        >
                          <span className="text-[11px] leading-tight">
                            {st}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Conditional Friend Selector (when 'Lent Out' is selected) */}
                  {currentStatus === "Lent Out" && (
                    <div className="rounded-2xl border border-sd-border bg-sd-subtle p-3.5 animate-in fade-in duration-200">
                      <label
                        htmlFor="borrower-select"
                        className="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-wider text-sd-ink"
                      >
                        Lent to which friend?
                      </label>

                      {friends.length === 0 ? (
                        <div className="py-2 text-center">
                          <p className="text-[11px] text-sd-ink-muted">
                            You have no connected friends yet.
                          </p>
                          <Link
                            href="/sharedrobe"
                            className="mt-1.5 inline-flex items-center gap-1 font-mono text-[10px] font-bold text-sd-accent transition hover:text-sd-ink"
                          >
                            <Users size={11} /> Find friends in ShareDrobe →
                          </Link>
                        </div>
                      ) : (
                        <select
                          id="borrower-select"
                          value={selectedBorrowerId || ""}
                          onChange={(e) =>
                            setSelectedBorrowerId(e.target.value || null)
                          }
                          className="min-h-[44px] w-full rounded-xl border border-sd-border-strong bg-sd-surface px-3 py-2 text-xs font-semibold text-sd-ink focus:border-sd-primary focus:outline-hidden"
                        >
                          <option value="">
                            -- Choose connected friend --
                          </option>
                          {friends.map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.fullName} ({f.email})
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  )}

                  {/* Confirm Loan / Save Status CTA (when Lent Out selected or borrower changed) */}
                  {isLentOutPendingSave && (
                    <button
                      type="button"
                      disabled={isPending && activeAction === "status"}
                      onClick={handleSaveStatus}
                      className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-2xl bg-sd-primary py-2.5 text-xs font-bold uppercase tracking-wider text-sd-primary-fg shadow-card transition hover:bg-sd-primary-hover active:scale-95 disabled:opacity-50"
                    >
                      {isPending && activeAction === "status" ? (
                        <>
                          <Loader2 size={13} className="animate-spin" />
                          <span>Updating Status...</span>
                        </>
                      ) : (
                        <>
                          <Check size={13} strokeWidth={2.5} />
                          <span>Confirm Loan</span>
                        </>
                      )}
                    </button>
                  )}

                  {/* LENDER CONTROLS: 'Ask for it back' OR 'Mark Returned & Resolve Drama' when item is Lent Out */}
                  {savedStatus === "Lent Out" && (
                    <div className="border-t border-sd-border pt-2.5">
                      <div className="space-y-3 rounded-2xl border border-sd-accent/35 bg-sd-accent-soft/65 p-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[10px] font-extrabold uppercase tracking-wider text-sd-accent">
                              On Loan • Lender Controls
                            </p>
                            <p className="mt-0.5 truncate text-xs font-bold text-sd-ink">
                              With {savedBorrowerName || "a friend"} right now
                            </p>
                          </div>

                          {savedBorrowerId && (
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => setIsNudgeModalOpen(true)}
                              className="flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl bg-sd-primary px-3.5 py-2 text-xs font-bold text-sd-primary-fg shadow-card transition hover:bg-sd-primary-hover active:scale-95 disabled:opacity-50"
                            >
                              <Megaphone size={13} className="text-sd-accent" />
                              <span>Ask for it back</span>
                            </button>
                          )}
                        </div>

                        <button
                          type="button"
                          disabled={
                            isPending && activeAction === "resolve_drama"
                          }
                          onClick={handleResolveDrama}
                          className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-sd-success px-3 py-2.5 text-xs font-extrabold text-white shadow-card transition hover:brightness-95 active:scale-95 disabled:opacity-50"
                        >
                          {isPending && activeAction === "resolve_drama" ? (
                            <>
                              <Loader2 size={13} className="animate-spin" />
                              <span>Resolving &amp; Marking Returned...</span>
                            </>
                          ) : (
                            <>
                              <Check size={13} strokeWidth={3} />
                              <span>🕊️ Mark Returned &amp; Resolve Drama</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* 24-Hour 'Wearing Today' Lock Button */}
                  <div className="border-t border-sd-border pt-2.5">
                    <div
                      className={cn(
                        "rounded-2xl border p-3.5 transition",
                        isWearingLocked
                          ? "border-sd-accent/50 bg-gradient-to-r from-sd-surface via-sd-accent-soft/50 to-sd-accent-soft shadow-card"
                          : "border-sd-border bg-sd-subtle/75"
                      )}
                    >
                      <div className="flex items-center justify-between gap-2.5">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <Shirt
                              size={14}
                              className={
                                isWearingLocked
                                  ? "text-sd-accent"
                                  : "text-sd-ink"
                              }
                            />
                            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-sd-ink">
                              {isWearingLocked
                                ? "Wearing Today • Locked"
                                : "Wearing Today Lock"}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-xs text-sd-ink-muted">
                            {isWearingLocked
                              ? `Locked from borrow requests until ${
                                  wearingTodayUntil
                                    ? new Date(
                                        wearingTodayUntil
                                      ).toLocaleString([], {
                                        month: "short",
                                        day: "numeric",
                                        hour: "numeric",
                                        minute: "2-digit",
                                      })
                                    : "tomorrow"
                                }`
                              : "Lock this piece from borrow requests for 24h"}
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={
                            isTogglingWearing || currentStatus === "Lent Out"
                          }
                          onClick={handleToggleWearingToday}
                          className={cn(
                            "flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold shadow-2xs transition active:scale-95 disabled:opacity-50",
                            isWearingLocked
                              ? "border border-sd-accent/40 bg-sd-surface text-sd-ink hover:bg-sd-accent-soft/40"
                              : "bg-sd-primary text-sd-primary-fg hover:bg-sd-primary-hover"
                          )}
                        >
                          {isTogglingWearing ? (
                            <Loader2 size={13} className="animate-spin" />
                          ) : isWearingLocked ? (
                            <>
                              <Check
                                size={13}
                                className="stroke-[3] text-sd-accent"
                              />
                              <span>Unlock</span>
                            </>
                          ) : (
                            <>
                              <Sparkles size={13} className="text-sd-accent" />
                              <span>Wearing Today</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between rounded-xl border border-sd-border bg-sd-subtle p-3">
                    <span className="text-xs font-bold text-sd-ink">
                      {savedStatus}
                    </span>
                    <span className="text-[11px] font-medium text-sd-ink-muted">
                      Owner: {item.ownerName}
                    </span>
                  </div>

                  {savedStatus === "Lent Out" &&
                    savedBorrowerId === currentUserId && (
                      <button
                        type="button"
                        disabled={
                          isPending && activeAction === "resolve_drama"
                        }
                        onClick={handleResolveDrama}
                        className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-sd-success px-3 py-2.5 text-xs font-extrabold text-white shadow-card transition hover:brightness-95 active:scale-95 disabled:opacity-50"
                      >
                        {isPending && activeAction === "resolve_drama" ? (
                          <>
                            <Loader2 size={13} className="animate-spin" />
                            <span>Returning &amp; Resolving...</span>
                          </>
                        ) : (
                          <>
                            <Check size={13} strokeWidth={3} />
                            <span>🕊️ Confirm Returned &amp; Resolve Drama</span>
                          </>
                        )}
                      </button>
                    )}
                </div>
              )}
            </section>

            {/* SECTION 2: INTERACTIVE STYLE TAG SELECTOR */}
            <section className="rounded-[22px] border border-sd-border bg-sd-surface p-4 shadow-card">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-sd-ink-muted">
                  Style &amp; Aesthetic Tags
                </span>
                {isOwner && (
                  <span className="font-mono text-[10px] font-bold text-sd-accent">
                    {selectedTags.length} selected
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {ALLOWED_ITEM_TAGS.map((tag) => {
                  const isSelected = selectedTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      disabled={!isOwner}
                      onClick={() => handleToggleTag(tag)}
                      className={cn(
                        "min-h-[34px] rounded-xl border px-3 py-1 text-xs font-semibold transition active:scale-95",
                        isSelected
                          ? "border-sd-primary bg-sd-primary font-bold text-sd-primary-fg shadow-2xs"
                          : "border-sd-border bg-sd-subtle text-sd-ink-muted hover:border-sd-border-strong hover:text-sd-ink",
                        !isOwner && "cursor-default opacity-80"
                      )}
                    >
                      #{tag}
                    </button>
                  );
                })}
              </div>

              {/* Save Tags CTA (visible when tags modified) */}
              {isOwner && areTagsChanged && (
                <button
                  type="button"
                  disabled={isPending && activeAction === "tags"}
                  onClick={handleSaveTags}
                  className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-2xl bg-sd-primary py-2.5 text-xs font-bold uppercase tracking-wider text-sd-primary-fg shadow-card transition hover:bg-sd-primary-hover active:scale-95 disabled:opacity-50"
                >
                  {isPending && activeAction === "tags" ? (
                    <>
                      <Loader2 size={13} className="animate-spin" />
                      <span>Saving Tags...</span>
                    </>
                  ) : (
                    <>
                      <Tag size={13} />
                      <span>Save Tag Changes</span>
                    </>
                  )}
                </button>
              )}
            </section>

            {/* SECTION 3: PROMINENT OWNER ACTIONS (Duplicate / Delete) OR BORROW REQUEST BUTTON (Non-Owner) */}
            {isOwner ? (
              <section className="flex flex-col gap-3 pt-1">
                {/* LENDER: Pending Borrow Requests with Generate Handoff QR trigger */}
                {ownerPendingBorrowRequests &&
                  ownerPendingBorrowRequests.length > 0 && (
                    <div className="rounded-[22px] border border-sd-accent/40 bg-sd-accent-soft/50 p-4 shadow-card">
                      <div className="flex items-center justify-between border-b border-sd-accent/20 pb-2.5">
                        <div className="flex items-center gap-1.5">
                          <Sparkles size={14} className="text-sd-accent" />
                          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-sd-ink">
                            Pending Borrow Request (
                            {ownerPendingBorrowRequests.length})
                          </span>
                        </div>
                      </div>

                      {qrError && (
                        <div className="mt-2.5">
                          <FormMessage tone="error">{qrError}</FormMessage>
                        </div>
                      )}

                      <div className="mt-3 flex flex-col gap-2">
                        {ownerPendingBorrowRequests.map((req) => (
                          <div
                            key={req.id}
                            className="flex flex-col gap-2.5 rounded-2xl border border-sd-border bg-sd-surface p-3 shadow-2xs sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-sd-ink">
                                {req.requesterName} wants to borrow this
                              </p>
                              <p className="font-mono text-[10px] font-medium text-sd-accent">
                                ⏳ &ldquo;{req.durationIntent}&rdquo; •{" "}
                                {req.circleName}
                              </p>
                            </div>

                            <button
                              type="button"
                              disabled={isGeneratingQr}
                              onClick={() => handleGenerateQr(req)}
                              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-sd-primary px-3.5 py-2 text-xs font-bold text-sd-primary-fg shadow-card transition hover:bg-sd-primary-hover active:scale-95 disabled:opacity-50"
                            >
                              {isGeneratingQr &&
                              selectedBorrowRequestForQr?.id === req.id ? (
                                <>
                                  <Loader2
                                    size={13}
                                    className="animate-spin"
                                  />
                                  <span>Generating...</span>
                                </>
                              ) : (
                                <>
                                  <QrCode size={14} />
                                  <span>Generate Handoff QR</span>
                                </>
                              )}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                {/* CIRCLE SHARING & DISTRIBUTION */}
                <div className="rounded-[22px] border border-sd-border bg-sd-surface p-4 shadow-card">
                  <div className="flex items-center justify-between border-b border-sd-border pb-2.5">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-sd-accent-soft text-sd-accent shadow-2xs">
                        <Share2 size={13} />
                      </span>
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-sd-ink">
                        Shared Circles ({currentSharedCircles.length})
                      </span>
                    </div>
                    {currentSharedCircles.length > 0 && (
                      <span className="font-mono text-[10px] font-semibold text-sd-accent">
                        Active in {currentSharedCircles.length} circle
                        {currentSharedCircles.length > 1 ? "s" : ""}
                      </span>
                    )}
                  </div>

                  {currentSharedCircles.length > 0 ? (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {currentSharedCircles.map((circle) => (
                        <Link
                          key={circle.id}
                          href={`/sharedrobe/${circle.id}`}
                          prefetch={true}
                          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-sd-border bg-sd-subtle px-3 py-1 text-xs font-semibold text-sd-ink transition hover:border-sd-accent hover:bg-sd-accent-soft/50"
                        >
                          <Users size={12} className="text-sd-accent" />
                          <span>{circle.name}</span>
                          <span className="text-[10px] text-sd-ink-muted">↗</span>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-2.5 text-xs leading-relaxed text-sd-ink-muted">
                      This garment isn&apos;t in any shared circles yet. Share
                      it with your circles so your circle besties can see and
                      borrow it!
                    </p>
                  )}

                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => setIsShareModalOpen(true)}
                    className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl bg-sd-primary py-2.5 text-xs font-bold text-sd-primary-fg shadow-card transition hover:bg-sd-primary-hover active:scale-95 disabled:opacity-50"
                  >
                    <Share2 size={14} className="text-sd-accent" />
                    <span>
                      {currentSharedCircles.length > 0
                        ? "Manage / Share with More Circles"
                        : "Share Garment to Circle"}
                    </span>
                  </button>
                </div>

                {/* Duplicate & Delete 2-Column Utility Grid */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => setIsDuplicateModalOpen(true)}
                    className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-2xl border border-sd-border bg-sd-surface px-2.5 py-3 text-center text-xs font-bold text-sd-ink shadow-card transition hover:border-sd-accent/50 hover:bg-sd-accent-soft/40 active:scale-95"
                  >
                    <Copy size={14} className="shrink-0 text-sd-accent" />
                    <span className="leading-tight">Duplicate Item</span>
                  </button>

                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => setIsDeleteModalOpen(true)}
                    className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-2xl border border-sd-accent/35 bg-sd-accent-soft px-2.5 py-3 text-center text-xs font-bold text-sd-accent-fg shadow-2xs transition hover:bg-sd-accent/15 active:scale-95"
                  >
                    <Trash2 size={14} className="shrink-0" />
                    <span className="leading-tight">
                      Delete Garment from Closet
                    </span>
                  </button>
                </div>
              </section>
            ) : (
              <section className="pt-1">
                {hasRequestedBorrow ? (
                  <div className="flex flex-col gap-3 rounded-[22px] border border-sd-accent/40 bg-sd-accent-soft/60 p-4 shadow-card">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Clock size={16} className="shrink-0 text-sd-accent" />
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-sd-ink">
                            Borrow Request Pending ✨
                          </p>
                          {initialPendingBorrowRequest?.durationIntent && (
                            <p className="truncate font-mono text-[10px] font-semibold text-sd-accent">
                              ⏳ &ldquo;
                              {initialPendingBorrowRequest.durationIntent}
                              &rdquo;
                            </p>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={isPending && activeAction === "cancel_borrow"}
                        onClick={handleCancelBorrowRequest}
                        className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-sd-accent/35 bg-sd-surface px-3 py-1.5 text-xs font-bold text-sd-accent-fg shadow-2xs transition hover:bg-sd-accent-soft active:scale-95 disabled:opacity-50"
                      >
                        {isPending && activeAction === "cancel_borrow" ? (
                          <>
                            <Loader2 size={13} className="animate-spin" />
                            <span>Cancelling...</span>
                          </>
                        ) : (
                          <>
                            <X size={13} strokeWidth={2.5} />
                            <span>Cancel</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Contextual QR Scanner trigger for Borrower */}
                    <button
                      type="button"
                      onClick={() => setIsBorrowerScannerOpen(true)}
                      className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl bg-sd-primary py-2.5 text-xs font-bold text-sd-primary-fg shadow-card transition hover:bg-sd-primary-hover active:scale-98"
                    >
                      <ScanLine size={15} className="text-sd-accent" />
                      <span>Scan Lender&apos;s Handoff QR Code</span>
                    </button>
                  </div>
                ) : isWearingLocked ? (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2.5 rounded-2xl border border-sd-accent/35 bg-sd-accent-soft p-3.5 text-xs font-semibold text-sd-ink shadow-2xs">
                      <Shirt size={16} className="shrink-0 text-sd-accent" />
                      <span>
                        {item.ownerName} is wearing this piece today! Locked
                        from borrow requests for 24 hours.
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled
                      className="flex min-h-[48px] w-full cursor-not-allowed items-center justify-center gap-2 rounded-2xl border border-sd-border bg-sd-subtle p-3.5 text-xs font-bold text-sd-ink-muted"
                    >
                      <Clock size={15} />
                      <span>Wearing Today (Locked from Borrow Requests)</span>
                    </button>
                  </div>
                ) : item.status === "Available" && borrowCircle ? (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => setIsBorrowModalOpen(true)}
                    className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-sd-primary p-3.5 text-xs font-bold uppercase tracking-wider text-sd-primary-fg shadow-editorial transition hover:bg-sd-primary-hover active:scale-95 disabled:opacity-50"
                  >
                    <Sparkles size={15} className="text-sd-accent" />
                    <span>Request to Borrow Item</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="flex min-h-[48px] w-full cursor-not-allowed items-center justify-center gap-2 rounded-2xl border border-sd-border bg-sd-subtle p-3.5 text-xs font-bold text-sd-ink-muted"
                  >
                    <Clock size={15} />
                    <span>
                      {item.borrowedBy === currentUserId
                        ? "You're Currently Borrowing This Piece ✨"
                        : `Currently ${item.status} — Cannot Borrow Right Now`}
                    </span>
                  </button>
                )}
              </section>
            )}

            {/* SECTION 4: GARMENT PASSPORT (90-DAY VERTICAL TIMELINE) */}
            {passportSlot ?? (
              <GarmentPassportSection
                initialTimelineEvents={initialTimelineEvents}
              />
            )}
          </div>
        </div>

        {/* Persistent Bottom Nav Docked as Part of the Screen */}
        <BottomNav />
      </main>

      {/* BORROW REQUEST MODAL (Non-owner viewing item from a circle) */}
      {isBorrowModalOpen && borrowCircle && (
        <BorrowRequestModal
          isOpen={isBorrowModalOpen}
          onClose={() => setIsBorrowModalOpen(false)}
          item={{
            id: item.id,
            title: detailTitle,
            category: detailCategory,
            image_url: item.imageUrl,
            owner_id: item.ownerId,
            ownerName: item.ownerName,
            status: item.status,
          }}
          circleId={borrowCircle.id}
          circleName={borrowCircle.name}
          onSuccess={(message) => {
            setHasRequestedBorrow(true);
            showFeedback("success", message);
            router.refresh();
          }}
        />
      )}

      {/* LENDER CONTROLS MODAL: 'Keep it Private (Email)' vs 'Create Drama (Public Call-out)' */}
      {isNudgeModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="nudge-modal-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-sd-ink/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
        >
          <div className="relative flex w-full max-w-md flex-col rounded-t-[30px] border border-sd-border bg-sd-canvas px-5 pt-3 pb-safe shadow-[0_-12px_40px_-10px_rgb(var(--sd-shadow-rgb)/0.25)] animate-in slide-in-from-bottom duration-200 sm:rounded-[30px] sm:p-5 sm:zoom-in-95">
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-sd-border-strong sm:hidden" />

            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1 rounded-lg bg-sd-accent-soft px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-sd-accent-fg">
                  <Megaphone className="h-3 w-3 text-sd-accent" />
                  Request Garment Return
                </span>
                <h3
                  id="nudge-modal-title"
                  className="mt-1.5 font-display text-lg font-bold text-sd-ink"
                >
                  Want &ldquo;{detailTitle}&rdquo; back?
                </h3>
                <p className="mt-0.5 text-xs text-sd-ink-muted">
                  Choose your vibe for nudging{" "}
                  <strong className="text-sd-ink">
                    {item.borrowerName || "your friend"}
                  </strong>
                  :
                </p>
              </div>

              <button
                type="button"
                disabled={isPending}
                onClick={() => setIsNudgeModalOpen(false)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-sd-border bg-sd-surface text-sd-ink-muted transition hover:bg-sd-subtle hover:text-sd-ink disabled:opacity-50"
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-4 space-y-2.5">
              {/* Option 1: Keep it Private (Email) */}
              <button
                type="button"
                disabled={isPending}
                onClick={() => handleNudgeReturn("private")}
                className="group flex w-full items-center gap-3.5 rounded-2xl border border-sd-border bg-sd-surface p-3.5 text-left shadow-card transition hover:border-sd-primary active:scale-99 disabled:opacity-50"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sd-primary text-sd-primary-fg shadow-2xs transition group-hover:scale-105">
                  {isPending && activeAction === "nudge_private" ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <Mail size={18} />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-extrabold text-sd-ink">
                    Keep it Private (Email) 💌
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-sd-ink-muted">
                    Sends a sweet, low-key email reminder just between the two
                    of you. Zero public embarrassment.
                  </p>
                </div>
              </button>

              {/* Option 2: Create Drama (Public Call-out) */}
              <button
                type="button"
                disabled={isPending}
                onClick={() => handleNudgeReturn("public")}
                className="group flex w-full items-center gap-3.5 rounded-2xl border-2 border-sd-accent bg-sd-accent p-3.5 text-left text-white shadow-editorial transition hover:brightness-95 active:scale-99 disabled:opacity-50"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sd-primary text-sd-accent shadow-2xs transition group-hover:scale-105">
                  {isPending && activeAction === "nudge_public" ? (
                    <Loader2 size={18} className="animate-spin text-white" />
                  ) : (
                    <Siren size={19} />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-extrabold text-white">
                    Create Drama (Public Call-out) 🚨
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-white/90">
                    Blasts a bold siren card directly into the Circle Drama Feed
                    calling out {item.borrowerName?.split(" ")[0] || "them"} in
                    front of the squad!
                  </p>
                </div>
              </button>
            </div>

            <button
              type="button"
              disabled={isPending}
              onClick={() => setIsNudgeModalOpen(false)}
              className="mt-4 min-h-[44px] w-full rounded-2xl border border-sd-border bg-sd-surface py-2.5 text-xs font-bold text-sd-ink-muted transition hover:border-sd-border-strong hover:text-sd-ink disabled:opacity-50"
            >
              Let them keep rocking it for now
            </button>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {isDeleteModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-sd-ink/50 p-4 backdrop-blur-xs"
        >
          <div className="relative flex w-full max-w-[380px] flex-col rounded-[28px] border border-sd-border bg-sd-canvas p-5 shadow-editorial animate-in fade-in zoom-in-95 duration-200">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sd-accent-soft text-sd-accent">
              <Trash2 size={20} />
            </div>

            <h3 className="mt-3 font-display text-base font-bold text-sd-ink">
              Delete &ldquo;{detailTitle}&rdquo;?
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-sd-ink-muted">
              This action permanently removes this garment from your wardrobe,
              deletes its photo from cloud storage, and unshares it from any
              circles. This cannot be undone.
            </p>

            <div className="mt-5 flex items-center gap-2">
              <button
                type="button"
                disabled={isPending && activeAction === "delete"}
                onClick={() => setIsDeleteModalOpen(false)}
                className="min-h-[44px] flex-1 rounded-xl border border-sd-border bg-sd-surface py-2.5 text-xs font-bold uppercase tracking-wider text-sd-ink-muted transition hover:bg-sd-subtle hover:text-sd-ink active:scale-95 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isPending && activeAction === "delete"}
                onClick={handleConfirmDelete}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-sd-accent py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-card transition hover:brightness-95 active:scale-95 disabled:opacity-50"
              >
                {isPending && activeAction === "delete" ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 size={13} />
                    <span>Delete</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Duplicate Item Confirmation Modal */}
      {isDuplicateModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-sd-ink/50 p-4 backdrop-blur-xs"
        >
          <div className="relative flex w-full max-w-[380px] flex-col rounded-[28px] border border-sd-border bg-sd-canvas p-5 shadow-editorial animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-sd-border pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sd-accent-soft text-sd-accent">
                  <Copy size={18} />
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-sd-ink">
                    Duplicate Garment
                  </h3>
                  <p className="text-[10px] font-medium text-sd-ink-muted">
                    Duplicate to Closet
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsDuplicateModalOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-sd-border bg-sd-surface text-sd-ink-muted transition hover:bg-sd-subtle hover:text-sd-ink"
                aria-label="Close duplicate modal"
              >
                <X size={16} />
              </button>
            </div>

            <div className="py-4">
              <p className="text-xs leading-relaxed text-sd-ink-muted">
                Do you want to upload a duplicate photo?
              </p>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleDuplicateConfirm(true)}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-sd-primary py-2.5 text-xs font-bold text-sd-primary-fg shadow-card transition hover:bg-sd-primary-hover active:scale-95"
              >
                <Check size={14} />
                <span>Yes, Keep Existing Photo</span>
              </button>
              <button
                type="button"
                onClick={() => handleDuplicateConfirm(false)}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-sd-border bg-sd-surface py-2.5 text-xs font-bold text-sd-ink shadow-2xs transition hover:bg-sd-subtle active:scale-95"
              >
                <Camera size={14} className="text-sd-accent" />
                <span>No, Upload New Photo</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lender 24-Hour Handoff QR Modal */}
      {isQrModalOpen && generatedQrToken && selectedBorrowRequestForQr && (
        <HandoffQrModal
          isOpen={isQrModalOpen}
          onClose={() => setIsQrModalOpen(false)}
          token={generatedQrToken}
          expiresAt={qrExpiresAt || ""}
          itemTitle={detailTitle}
          itemImageUrl={item.imageUrl}
          borrowerName={selectedBorrowRequestForQr.requesterName}
          circleName={selectedBorrowRequestForQr.circleName}
          durationIntent={selectedBorrowRequestForQr.durationIntent}
        />
      )}

      {/* Borrower Contextual QR Scanner Modal */}
      {isBorrowerScannerOpen && (
        <QRScannerModal
          isOpen={isBorrowerScannerOpen}
          onClose={() => setIsBorrowerScannerOpen(false)}
          contextTitle={`Scan QR for "${detailTitle}"`}
          onSuccess={() => {
            setHasRequestedBorrow(false);
            showFeedback(
              "success",
              "🤝 In-person handoff verified! Garment stamped to your closet."
            );
            startTransition(() => {
              router.refresh();
            });
          }}
        />
      )}

      {/* Owner Share Garment to Circles Modal */}
      {isOwner && isShareModalOpen && (
        <ShareItemModal
          item={{
            id: item.id,
            title: detailTitle,
            category: detailCategory,
            tags: item.tags,
            image_url: item.imageUrl,
          }}
          isOpen={isShareModalOpen}
          onClose={() => setIsShareModalOpen(false)}
          onSuccess={(count, title) => {
            showFeedback(
              "success",
              `Shared "${title}" with ${count} circle${count > 1 ? "s" : ""}!`
            );
            startTransition(() => {
              router.refresh();
            });
          }}
        />
      )}

      {/* Owner Quick-Edit Metadata Modal (lazy chunk loaded only when opened) */}
      {isOwner && isEditingDetails && (
        <ItemQuickEditModal
          isOpen={isEditingDetails}
          itemId={item.id}
          initialTitle={detailTitle}
          initialCategory={detailCategory}
          initialSize={detailSize}
          onClose={() => setIsEditingDetails(false)}
          onOptimisticApply={(next) => {
            const token = detailsPatch ? JSON.stringify(detailsPatch) : "";
            setDetailsPatch({
              fromTitle: item.title,
              fromCategory: item.category,
              fromSize: item.size ?? null,
              title: next.title,
              category: next.category,
              size: next.size,
            });
            return token;
          }}
          onRollback={(token) => {
            if (token) {
              try {
                setDetailsPatch(JSON.parse(token) as DetailsPatchState);
              } catch {
                setDetailsPatch(null);
              }
            } else {
              setDetailsPatch(null);
            }
            showFeedback("error", "Failed to update garment details.");
          }}
          onSuccess={(msg) => {
            showFeedback("success", msg);
            startTransition(() => {
              router.refresh();
            });
          }}
        />
      )}
    </div>
  );
}
