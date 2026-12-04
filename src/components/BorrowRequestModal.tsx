"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import {
  Sparkles,
  X,
  Clock,
  Check,
  AlertCircle,
  Loader2,
  ExternalLink,
} from "lucide-react";
import { createBorrowRequest } from "@/app/sharedrobe/actions";
import {
  BORROW_DURATION_OPTIONS,
  type BorrowDurationOption,
} from "@/app/sharedrobe/constants";
import { cn } from "@/utils/cn";
import GarmentImage from "@/components/GarmentImage";

export interface BorrowModalItem {
  id: string;
  title: string;
  category: string;
  image_url: string;
  owner_id: string;
  ownerName: string;
  status: string;
}

interface BorrowRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: BorrowModalItem | null;
  circleId: string;
  circleName: string;
  onSuccess?: (message: string, itemId: string, duration: string) => void;
}

export default function BorrowRequestModal({
  isOpen,
  onClose,
  item,
  circleId,
  circleName,
  onSuccess,
}: BorrowRequestModalProps) {
  const [durationIntent, setDurationIntent] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (!isOpen || !item) return null;

  const handleClose = () => {
    if (isPending) return;
    setDurationIntent("");
    setErrorMessage(null);
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmed = durationIntent.trim();
    if (
      !trimmed ||
      !(BORROW_DURATION_OPTIONS as readonly string[]).includes(trimmed)
    ) {
      setErrorMessage(
        "Hold up! Pick how long you're planning to borrow this piece first."
      );
      return;
    }

    startTransition(async () => {
      const result = await createBorrowRequest(
        item.id,
        circleId,
        trimmed as BorrowDurationOption
      );

      if (!result.success) {
        setErrorMessage(result.error);
        return;
      }

      const finalDuration = trimmed;
      setDurationIntent("");
      setErrorMessage(null);
      if (onSuccess) {
        onSuccess(result.message, item.id, finalDuration);
      }
      onClose();
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="borrow-request-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-sd-primary/45 p-0 backdrop-blur-xs sm:items-center sm:p-4 animate-in fade-in duration-150"
    >
      <div className="relative flex w-full max-w-md max-h-[92dvh] flex-col overflow-hidden rounded-t-[30px] sm:rounded-[30px] border border-sd-border bg-sd-canvas shadow-[0_24px_80px_-20px_rgb(var(--sd-shadow-rgb)/0.28)]">
        {/* Mobile drag handle pill */}
        <div
          className="mx-auto mt-2.5 h-1.5 w-11 shrink-0 rounded-full bg-hairline-strong sm:hidden"
          aria-hidden="true"
        />

        {/* Top Modal Header */}
        <div className="flex items-start justify-between gap-3 border-b border-hairline px-5 pt-3.5 pb-4 sm:pt-5">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-accent-soft px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-ink">
              <Sparkles className="h-3 w-3 text-accent" />
              <span className="truncate">Borrow Request • {circleName}</span>
            </span>
            <h2
              id="borrow-request-modal-title"
              className="mt-2 font-display text-xl font-bold tracking-tight text-ink"
            >
              Borrow from {item.ownerName.split(" ")[0]}&apos;s Closet ✨
            </h2>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={isPending}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-hairline bg-surface text-ink-muted shadow-card transition hover:border-hairline-strong hover:text-ink active:scale-95 disabled:opacity-50"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Sheet Body */}
        <form
          onSubmit={handleSubmit}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div className="flex-1 overflow-y-auto px-5 pt-4 pb-4 space-y-4 custom-scroll">
            {/* Garment Preview Card */}
            <div className="flex items-center gap-3.5 rounded-[20px] border border-hairline bg-surface p-3.5 shadow-card">
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-hairline bg-surface-subtle">
                <GarmentImage
                  src={item.image_url}
                  alt={item.title}
                  variant="avatar"
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="rounded-md bg-ink px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-white">
                    {item.category}
                  </span>
                  <span className="rounded-md border border-sage/30 bg-sage-soft px-2 py-0.5 font-mono text-[9px] font-bold text-sage">
                    Available
                  </span>
                </div>
                <h3 className="mt-1.5 truncate font-display text-sm font-bold text-ink">
                  {item.title}
                </h3>
                <p className="mt-0.5 truncate text-[11px] text-ink-muted">
                  Owned by{" "}
                  <strong className="text-ink font-semibold">
                    {item.ownerName}
                  </strong>
                </p>
                <Link
                  href={`/items/${item.id}?from=/sharedrobe/${circleId}`}
                  className="mt-1.5 inline-flex items-center gap-1 font-mono text-[10px] font-bold text-accent underline-offset-2 hover:text-ink hover:underline"
                >
                  <span>Inspect full item details</span>
                  <ExternalLink className="h-2.5 w-2.5" />
                </Link>
              </div>
            </div>

            {/* Duration Field Card */}
            <div className="rounded-[20px] border border-hairline bg-surface p-4 shadow-card">
              <label
                htmlFor="borrow-duration-select"
                className="flex items-center justify-between text-xs font-bold text-ink"
              >
                <span className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-accent" />
                  How long are you borrowing this?
                </span>
                <span className="font-mono text-[10px] font-bold uppercase text-coral">
                  * Mandatory
                </span>
              </label>

              <p className="mt-1 text-[11px] text-ink-muted">
                Be honest with your bestie (or at least entertaining):
              </p>

              <select
                id="borrow-duration-select"
                required
                value={durationIntent}
                onChange={(e) => {
                  setDurationIntent(e.target.value);
                  if (errorMessage) setErrorMessage(null);
                }}
                disabled={isPending}
                className={cn(
                  "mt-2.5 min-h-[44px] w-full rounded-xl border bg-surface-subtle px-3.5 py-2.5 text-xs font-semibold transition focus:border-ink focus:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/20",
                  !durationIntent
                    ? "border-hairline-strong text-ink-muted"
                    : "border-ink bg-surface text-ink"
                )}
              >
                <option value="" disabled>
                  Select your borrow vibe...
                </option>
                {BORROW_DURATION_OPTIONS.map((option) => (
                  <option
                    key={option}
                    value={option}
                    className="text-ink font-medium"
                  >
                    {option}
                  </option>
                ))}
              </select>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="flex items-center gap-2.5 rounded-2xl border border-coral/30 bg-coral-soft p-3.5 text-xs font-semibold text-coral"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-coral" />
                <span>{errorMessage}</span>
              </div>
            )}
          </div>

          {/* Sticky Action Footer */}
          <div className="flex items-center gap-2.5 border-t border-hairline bg-canvas px-5 pt-3 pb-safe">
            <button
              type="button"
              onClick={handleClose}
              disabled={isPending}
              className="min-h-[44px] flex-1 rounded-2xl border border-hairline bg-surface py-2.5 text-xs font-bold text-ink-secondary shadow-card transition hover:border-hairline-strong hover:text-ink active:scale-[0.985] disabled:opacity-50"
            >
              Nevermind
            </button>
            <button
              type="submit"
              disabled={isPending || !durationIntent}
              className="min-h-[44px] flex-[1.6] flex items-center justify-center gap-1.5 rounded-2xl bg-sd-primary py-2.5 px-4 text-xs font-bold text-sd-primary-fg shadow-editorial transition hover:bg-sd-primary-hover active:scale-[0.985] disabled:opacity-45"
            >
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Sending Dibs...</span>
                </>
              ) : (
                <>
                  <Check className="h-4 w-4 stroke-[2.5]" />
                  <span>Call Dibs & Request ✨</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
