"use client";

import React, { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Sparkles, Check, X, Shirt } from "lucide-react";
import GarmentImage from "@/components/GarmentImage";
import {
  approveBorrowRequest,
  rejectBorrowRequest,
  resolveBorrowDrama,
} from "@/app/sharedrobe/actions";

export interface IncomingDibsItem {
  id: string;
  itemId: string;
  itemTitle: string;
  itemImageUrl: string;
  requesterId?: string;
  requesterName: string;
  circleId: string;
  circleName: string;
  durationIntent: string;
  createdAt: string;
}

export interface BorrowedFromFriendItem {
  id: string;
  title: string;
  category: string;
  imageUrl: string;
  ownerId: string;
  ownerName: string;
}

interface HomeRotationStripProps {
  initialIncomingRequests: IncomingDibsItem[];
  initialBorrowedItems: BorrowedFromFriendItem[];
  onFeedback: (message: string) => void;
  onPendingCountChange: (count: number) => void;
  onApproveOptimisticItem?: (req: IncomingDibsItem) => string | void;
  onRollbackOptimisticItem?: (itemId: string, token?: string) => void;
}

export default function HomeRotationStrip({
  initialIncomingRequests,
  initialBorrowedItems,
  onFeedback,
  onPendingCountChange,
  onApproveOptimisticItem,
  onRollbackOptimisticItem,
}: HomeRotationStripProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();

  const [dismissedRequestIds, setDismissedRequestIds] = useState<Set<string>>(
    () => new Set()
  );
  const [activeDibsActionId, setActiveDibsActionId] = useState<string | null>(
    null
  );
  const [returnedBorrowedIds, setReturnedBorrowedIds] = useState<Set<string>>(
    () => new Set()
  );
  const [activeReturnId, setActiveReturnId] = useState<string | null>(null);

  const visibleIncomingRequests = useMemo(
    () =>
      initialIncomingRequests.filter((req) => !dismissedRequestIds.has(req.id)),
    [initialIncomingRequests, dismissedRequestIds]
  );

  const visibleBorrowedItems = useMemo(
    () =>
      initialBorrowedItems.filter((item) => !returnedBorrowedIds.has(item.id)),
    [initialBorrowedItems, returnedBorrowedIds]
  );

  if (
    visibleIncomingRequests.length === 0 &&
    visibleBorrowedItems.length === 0
  ) {
    return null;
  }

  const handleApproveDibs = async (req: IncomingDibsItem) => {
    setActiveDibsActionId(`approve-${req.id}`);
    setDismissedRequestIds((prev) => {
      const next = new Set(prev);
      next.add(req.id);
      return next;
    });
    const nextCount = Math.max(0, visibleIncomingRequests.length - 1);
    onPendingCountChange(nextCount);
    const rollbackToken = onApproveOptimisticItem?.(req);

    try {
      const res = await approveBorrowRequest(req.id);
      if (res.success) {
        onFeedback(res.message);
        startTransition(() => {
          router.refresh();
        });
      } else {
        onRollbackOptimisticItem?.(req.itemId, rollbackToken ?? undefined);
        setDismissedRequestIds((prev) => {
          const next = new Set(prev);
          next.delete(req.id);
          return next;
        });
        onPendingCountChange(visibleIncomingRequests.length);
        onFeedback(res.error || "Could not approve borrow request.");
      }
    } catch {
      onRollbackOptimisticItem?.(req.itemId, rollbackToken ?? undefined);
      setDismissedRequestIds((prev) => {
        const next = new Set(prev);
        next.delete(req.id);
        return next;
      });
      onPendingCountChange(visibleIncomingRequests.length);
      onFeedback("Error approving borrow request.");
    } finally {
      setActiveDibsActionId(null);
    }
  };

  const handleDeclineDibs = async (req: IncomingDibsItem) => {
    setActiveDibsActionId(`decline-${req.id}`);
    setDismissedRequestIds((prev) => {
      const next = new Set(prev);
      next.add(req.id);
      return next;
    });
    onPendingCountChange(Math.max(0, visibleIncomingRequests.length - 1));

    try {
      const res = await rejectBorrowRequest(req.id);
      if (res.success) {
        onFeedback(`Declined borrow request from ${req.requesterName}.`);
        startTransition(() => {
          router.refresh();
        });
      } else {
        setDismissedRequestIds((prev) => {
          const next = new Set(prev);
          next.delete(req.id);
          return next;
        });
        onPendingCountChange(visibleIncomingRequests.length);
        onFeedback(res.error || "Could not decline borrow request.");
      }
    } catch {
      setDismissedRequestIds((prev) => {
        const next = new Set(prev);
        next.delete(req.id);
        return next;
      });
      onPendingCountChange(visibleIncomingRequests.length);
      onFeedback("Error declining borrow request.");
    } finally {
      setActiveDibsActionId(null);
    }
  };

  const handleReturnBorrowed = async (borrowed: BorrowedFromFriendItem) => {
    setActiveReturnId(borrowed.id);
    setReturnedBorrowedIds((prev) => {
      const next = new Set(prev);
      next.add(borrowed.id);
      return next;
    });

    try {
      const res = await resolveBorrowDrama({ itemId: borrowed.id });
      if (res.success) {
        onFeedback(
          `✨ Marked "${borrowed.title}" returned to ${borrowed.ownerName}!`
        );
        startTransition(() => {
          router.refresh();
        });
      } else {
        setReturnedBorrowedIds((prev) => {
          const next = new Set(prev);
          next.delete(borrowed.id);
          return next;
        });
        onFeedback(res.error || "Could not mark item returned.");
      }
    } catch {
      setReturnedBorrowedIds((prev) => {
        const next = new Set(prev);
        next.delete(borrowed.id);
        return next;
      });
      onFeedback("Error returning borrowed piece.");
    } finally {
      setActiveReturnId(null);
    }
  };

  return (
    <section
      aria-label="Live Rotation and Dibs Inbox"
      className="mt-3.5 space-y-2"
    >
      {visibleIncomingRequests.length > 0 && (
        <div className="rounded-[20px] border border-sd-accent/35 bg-sd-surface p-3 shadow-card">
          <div className="mb-2 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-extrabold uppercase tracking-wider text-sd-accent">
              <Sparkles className="h-3 w-3" />
              Incoming Dibs ({visibleIncomingRequests.length})
            </span>
            <Link
              href="/sharedrobe"
              className="text-[10px] font-bold text-sd-ink-muted transition hover:text-sd-ink"
            >
              Circles →
            </Link>
          </div>

          <div className="space-y-2">
            {visibleIncomingRequests.map((req) => {
              const isBusy =
                activeDibsActionId === `approve-${req.id}` ||
                activeDibsActionId === `decline-${req.id}`;
              return (
                <div
                  key={req.id}
                  className="flex items-center justify-between gap-2.5 rounded-2xl border border-sd-border bg-sd-subtle/60 p-2"
                >
                  <Link
                    href={`/items/${req.itemId}?from=/`}
                    prefetch={false}
                    className="flex min-w-0 flex-1 items-center gap-2.5"
                  >
                    <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-sd-border bg-sd-surface">
                      <GarmentImage
                        src={req.itemImageUrl}
                        alt={req.itemTitle}
                        variant="avatar"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-sd-ink">
                        <span className="text-sd-accent">{req.requesterName}</span>{" "}
                        wants {req.itemTitle}
                      </p>
                      <p className="truncate font-mono text-[10px] text-sd-ink-muted">
                        {req.circleName} • &ldquo;{req.durationIntent}&rdquo;
                      </p>
                    </div>
                  </Link>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleApproveDibs(req)}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-xl bg-sd-primary px-2.5 py-1 text-[11px] font-bold text-sd-primary-fg shadow-2xs transition hover:bg-sd-primary-hover active:scale-95 disabled:opacity-50"
                    >
                      <Check className="h-3 w-3 text-sd-primary-fg" />
                      <span>Approve</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDeclineDibs(req)}
                      aria-label={`Decline ${req.requesterName}'s request`}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-sd-accent/35 bg-sd-accent-soft px-2.5 py-1 text-[11px] font-bold text-sd-accent-fg transition hover:bg-sd-accent/15 active:scale-95 disabled:opacity-50"
                    >
                      <X className="h-3 w-3" />
                      <span>Decline</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {visibleBorrowedItems.length > 0 && (
        <div className="rounded-[20px] border border-sd-border bg-sd-surface p-3 shadow-card">
          <div className="mb-2 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-extrabold uppercase tracking-wider text-sd-ink">
              <Shirt className="h-3 w-3 text-sd-accent" />
              In Your Rotation ({visibleBorrowedItems.length})
            </span>
            <span className="text-[10px] font-medium text-sd-ink-muted">
              Borrowed pieces
            </span>
          </div>

          <div className="space-y-2">
            {visibleBorrowedItems.map((borrowed) => (
              <div
                key={borrowed.id}
                className="flex items-center justify-between gap-2.5 rounded-2xl border border-sd-border bg-sd-subtle/60 p-2"
              >
                <Link
                  href={`/items/${borrowed.id}?from=/`}
                  prefetch={false}
                  className="flex min-w-0 flex-1 items-center gap-2.5"
                >
                  <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-sd-border bg-sd-surface">
                    <GarmentImage
                      src={borrowed.imageUrl}
                      alt={borrowed.title}
                      variant="avatar"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-sd-ink">
                      {borrowed.title}
                    </p>
                    <p className="truncate font-mono text-[10px] text-sd-ink-muted">
                      From {borrowed.ownerName} • {borrowed.category}
                    </p>
                  </div>
                </Link>

                <button
                  type="button"
                  disabled={activeReturnId === borrowed.id}
                  onClick={() => handleReturnBorrowed(borrowed)}
                  className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-xl bg-sd-success px-2.5 py-1 text-[11px] font-bold text-white shadow-2xs transition hover:brightness-95 active:scale-95 disabled:opacity-50"
                >
                  <span>Return ✨</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
