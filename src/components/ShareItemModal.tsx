"use client";

import React, { useState, useEffect, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  X,
  Share2,
  Check,
  CheckSquare,
  Square,
  Loader2,
  FolderArchive,
  ArrowRight,
} from "lucide-react";
import ScreenHeader from "@/components/ui/ScreenHeader";
import FormMessage from "@/components/ui/FormMessage";
import { cn } from "@/utils/cn";
import {
  getUserApprovedCirclesForItem,
  shareItemToCircles,
  type CircleShareOption,
} from "@/app/sharedrobe/actions";
import type { WardrobeItem } from "@/app/MyDrobeClient";

interface ShareItemModalProps {
  item: WardrobeItem | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (count: number, itemTitle: string) => void;
}

export default function ShareItemModal({
  item,
  isOpen,
  onClose,
  onSuccess,
}: ShareItemModalProps) {
  const router = useRouter();
  const [circles, setCircles] = useState<CircleShareOption[]>([]);
  const [selectedCircleIds, setSelectedCircleIds] = useState<string[]>([]);
  const [isLoadingCircles, setIsLoadingCircles] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Load circles when modal opens for an item
  useEffect(() => {
    if (!isOpen || !item) return;

    let isMounted = true;
    getUserApprovedCirclesForItem(item.id).then((res) => {
      if (!isMounted) return;
      setIsLoadingCircles(false);
      if (res.success) {
        setCircles(res.data || []);
      } else {
        setErrorMessage(res.error);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [isOpen, item]);

  const handleClose = () => {
    if (isPending) return;
    setSelectedCircleIds([]);
    setErrorMessage(null);
    onClose();
  };

  if (!isOpen || !item) return null;

  const toggleCircleSelection = (circleId: string, isAlreadyShared: boolean) => {
    if (isAlreadyShared) return; // Cannot toggle already shared circle
    setSelectedCircleIds((prev) =>
      prev.includes(circleId)
        ? prev.filter((id) => id !== circleId)
        : [...prev, circleId]
    );
  };

  const handleShareSubmit = () => {
    if (selectedCircleIds.length === 0) return;

    setErrorMessage(null);
    startTransition(async () => {
      const res = await shareItemToCircles(selectedCircleIds, item.id);
      if (res.success) {
        const count = res.data?.sharedCount || selectedCircleIds.length;
        setSelectedCircleIds([]);
        setErrorMessage(null);
        onSuccess(count, item.title);
        onClose();
      } else {
        setErrorMessage(
          res.error || "Failed to share garment to selected circles."
        );
      }
    });
  };

  const newlySelectedCount = selectedCircleIds.length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Share garment to circles"
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-0 backdrop-blur-xs sm:items-center sm:p-4 animate-in fade-in duration-150"
    >
      <div className="relative flex w-full max-w-md max-h-[92dvh] flex-col overflow-hidden rounded-t-[30px] sm:rounded-[30px] border border-hairline bg-canvas shadow-[0_24px_80px_-20px_rgba(23,20,26,0.28)] animate-in fade-in zoom-in-95 duration-200">
        {/* Mobile drag handle pill */}
        <div
          className="mx-auto mt-2.5 h-1.5 w-11 shrink-0 rounded-full bg-hairline-strong sm:hidden"
          aria-hidden="true"
        />

        {/* Header */}
        <div className="px-5 pt-3 sm:pt-5">
          <ScreenHeader
            meta="Share with Circles"
            title="Share Garment"
            action={
              <button
                type="button"
                onClick={handleClose}
                disabled={isPending}
                className="flex h-11 w-11 items-center justify-center rounded-2xl border border-hairline bg-surface text-ink-muted shadow-card transition hover:border-hairline-strong hover:text-ink active:scale-95 disabled:opacity-50"
                aria-label="Close modal"
                title="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            }
          />
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 pt-3.5 pb-4 space-y-4 custom-scroll">
          {/* Item Preview Card */}
          <div className="flex items-center gap-3.5 rounded-[20px] border border-hairline bg-surface p-3 shadow-card">
            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-hairline bg-surface-subtle">
              <Image
                src={item.image_url}
                alt={item.title}
                fill
                unoptimized
                className="object-cover"
              />
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="truncate font-display text-sm font-bold text-ink">
                {item.title}
              </h4>
              <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                <span className="rounded-lg bg-surface-subtle px-2 py-0.5 font-mono text-[9px] font-bold text-ink border border-hairline">
                  {item.category}
                </span>
                {item.tags && item.tags.length > 0 && (
                  <span className="truncate text-[10px] font-medium text-ink-muted">
                    #{item.tags.join(" #")}
                  </span>
                )}
              </div>
            </div>
          </div>

          {errorMessage && <FormMessage tone="error">{errorMessage}</FormMessage>}

          {/* Circles Checklist Card */}
          <div className="rounded-[20px] border border-hairline bg-surface p-4 shadow-card">
            <div className="flex items-center justify-between mb-3">
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                SELECT CIRCLES TO SHARE WITH
              </span>
              {circles.length > 0 && (
                <span className="rounded-md bg-accent-soft px-2 py-0.5 font-mono text-[10px] font-bold text-accent">
                  {circles.length} Available
                </span>
              )}
            </div>

            {isLoadingCircles ? (
              <div className="flex flex-col items-center justify-center py-8 text-ink-muted">
                <Loader2 className="h-5 w-5 animate-spin text-accent" />
                <span className="mt-2 text-xs font-medium">
                  Loading your circles...
                </span>
              </div>
            ) : circles.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-hairline-strong bg-surface-subtle p-6 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-surface text-accent shadow-card">
                  <FolderArchive className="h-5 w-5" />
                </div>
                <h5 className="mt-3 font-display text-sm font-bold text-ink">
                  No circles joined yet
                </h5>
                <p className="mt-1 text-[11px] text-ink-muted max-w-xs">
                  You must be an approved member of at least one circle in
                  ShareDrobe before you can share wardrobe items.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                    router.push("/sharedrobe");
                  }}
                  className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-ink px-4 py-2 text-xs font-bold text-white shadow-card transition hover:bg-ink-hover active:scale-95"
                >
                  <span>Go to ShareDrobe</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            ) : (
              <div className="max-h-56 overflow-y-auto space-y-2 pr-0.5 hide-scrollbar">
                {circles.map((c) => {
                  const isSelected = selectedCircleIds.includes(c.id);
                  const isAlready = c.isAlreadyShared;

                  return (
                    <button
                      key={c.id}
                      type="button"
                      disabled={isAlready || isPending}
                      onClick={() => toggleCircleSelection(c.id, isAlready)}
                      className={cn(
                        "w-full min-h-[52px] flex items-center justify-between p-3 rounded-2xl border text-left transition",
                        isAlready
                          ? "border-hairline bg-surface-subtle/60 cursor-default opacity-80"
                          : isSelected
                          ? "border-ink bg-accent-soft/60 shadow-card ring-1 ring-ink"
                          : "border-hairline bg-surface-subtle hover:border-accent/60 hover:bg-surface active:scale-[0.99]"
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="shrink-0 text-ink">
                          {isAlready ? (
                            <div className="flex h-5 w-5 items-center justify-center rounded-md bg-sage-soft text-sage border border-sage/30">
                              <Check className="h-3 w-3 stroke-[3]" />
                            </div>
                          ) : isSelected ? (
                            <CheckSquare className="h-5 w-5 text-ink" />
                          ) : (
                            <Square className="h-5 w-5 text-hairline-strong" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs font-bold text-ink truncate">
                              {c.name}
                            </p>
                            {c.role === "admin" && (
                              <span className="font-mono text-[8px] rounded-md bg-accent-soft px-1.5 py-0.5 font-bold text-accent">
                                Admin
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-ink-muted truncate">
                            {c.memberCount}{" "}
                            {c.memberCount === 1 ? "Member" : "Members"}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0 ml-2">
                        {isAlready ? (
                          <span className="rounded-lg bg-sage-soft border border-sage/30 px-2 py-0.5 font-mono text-[9px] font-bold text-sage">
                            Shared
                          </span>
                        ) : isSelected ? (
                          <span className="rounded-lg bg-ink px-2 py-0.5 font-mono text-[9px] font-bold text-white">
                            Selected
                          </span>
                        ) : null}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Modal Action Buttons */}
        <div className="flex items-center gap-2.5 border-t border-hairline bg-canvas px-5 pt-3 pb-safe">
          <button
            type="button"
            onClick={handleClose}
            disabled={isPending}
            className="min-h-[44px] flex-1 rounded-2xl border border-hairline bg-surface py-2.5 text-xs font-bold text-ink-secondary shadow-card transition hover:border-hairline-strong hover:text-ink active:scale-[0.985] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isPending || newlySelectedCount === 0}
            onClick={handleShareSubmit}
            className="min-h-[44px] flex-[1.5] flex items-center justify-center gap-1.5 rounded-2xl bg-ink py-2.5 px-4 text-xs font-bold text-white shadow-editorial transition hover:bg-ink-hover active:scale-[0.985] disabled:opacity-45"
          >
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Sharing...</span>
              </>
            ) : (
              <>
                <Share2 className="h-4 w-4" />
                <span>
                  Share {newlySelectedCount > 0 ? `(${newlySelectedCount})` : ""}
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
