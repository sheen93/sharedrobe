"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { X, Dices, Lock, Unlock, Sparkles, Shirt } from "lucide-react";
import GarmentImage from "@/components/GarmentImage";
import {
  generateRouletteOutfit,
  getOutfitSignature,
  type RouletteGarment,
} from "@/utils/fit-roulette";
import { cn } from "@/utils/cn";

interface FitRouletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: RouletteGarment[];
  fromPath?: string;
}

export default function FitRouletteModal({
  isOpen,
  onClose,
  items,
  fromPath = "/",
}: FitRouletteModalProps) {
  const [lockedIds, setLockedIds] = useState<string[]>([]);
  const [pieces, setPieces] = useState<RouletteGarment[]>(() =>
    generateRouletteOutfit(items)
  );

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const toggleLock = (id: string) => {
    setLockedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleRespin = () => {
    const next = generateRouletteOutfit(items, {
      lockedIds,
      excludeSignature: getOutfitSignature(pieces),
    });
    setPieces(next);
  };

  const presetQuery = pieces.map((p) => p.id).join(",");
  const studioHref = `/outfits/builder?preset=${encodeURIComponent(
    presetQuery
  )}&from=${encodeURIComponent(fromPath)}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-sd-ink/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="fit-roulette-title"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-md flex-col overflow-y-auto rounded-t-[30px] border border-sd-border bg-sd-canvas px-5 pt-3 pb-safe shadow-[0_-12px_40px_-10px_rgb(var(--sd-shadow-rgb)/0.22)] animate-in slide-in-from-bottom duration-200 sm:rounded-[30px] sm:p-6"
      >
        <div className="mx-auto mb-2.5 h-1.5 w-12 shrink-0 rounded-full bg-sd-border-strong sm:hidden" />

        <div className="flex items-center justify-between border-b border-sd-border pb-3.5">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-sd-accent">
              Outfit Roulette
            </span>
            <h2
              id="fit-roulette-title"
              className="mt-0.5 font-display text-xl font-bold tracking-tight text-sd-ink"
            >
              Styled For Today ✨
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Fit Roulette"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-sd-border bg-sd-surface text-sd-ink-muted transition hover:bg-sd-subtle hover:text-sd-ink active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {items.length < 2 || pieces.length === 0 ? (
          <div className="my-6 flex flex-col items-center justify-center rounded-[22px] border border-dashed border-sd-border-strong bg-sd-surface p-6 text-center shadow-card">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sd-accent-soft text-sd-accent">
              <Shirt className="h-6 w-6" />
            </div>
            <p className="mt-3 font-display text-base font-bold text-sd-ink">
              Add at least 2 closet pieces first
            </p>
            <p className="mt-1 text-xs text-sd-ink-muted">
              Once you have a couple of tops, bottoms, or dresses available, Fit
              Roulette will remix instant outfits for you.
            </p>
          </div>
        ) : (
          <>
            <p className="mt-3 text-xs text-sd-ink-muted">
              Tap the lock icon on pieces you want to keep, then re-spin the
              rest!
            </p>

            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {pieces.map((piece) => {
                const isLocked = lockedIds.includes(piece.id);
                return (
                  <div
                    key={piece.id}
                    className={cn(
                      "relative flex flex-col overflow-hidden rounded-[20px] border bg-sd-surface shadow-card transition",
                      isLocked
                        ? "border-sd-accent ring-2 ring-sd-accent/25"
                        : "border-sd-border"
                    )}
                  >
                    <div className="relative aspect-[4/5] w-full overflow-hidden bg-sd-subtle">
                      <GarmentImage
                        src={piece.image_url}
                        alt={piece.title}
                        variant="grid2"
                        priority
                      />
                      <button
                        type="button"
                        onClick={() => toggleLock(piece.id)}
                        aria-label={
                          isLocked
                            ? `Unlock ${piece.title}`
                            : `Lock ${piece.title}`
                        }
                        title={isLocked ? "Unlock slot" : "Keep this piece"}
                        className={cn(
                          "absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-full shadow-card transition active:scale-90",
                          isLocked
                            ? "bg-sd-accent text-white"
                            : "bg-sd-surface/95 text-sd-ink hover:bg-sd-surface"
                        )}
                      >
                        {isLocked ? (
                          <Lock className="h-3.5 w-3.5" />
                        ) : (
                          <Unlock className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <span className="absolute bottom-2 left-2 rounded-md bg-sd-ink/85 px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-white">
                        {piece.category}
                      </span>
                    </div>
                    <div className="p-2.5">
                      <p className="truncate text-xs font-bold text-sd-ink">
                        {piece.title}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleRespin}
                className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-2xl border border-sd-border bg-sd-surface px-4 py-2.5 text-xs font-bold text-sd-ink shadow-card transition hover:border-sd-primary active:scale-95"
              >
                <Dices className="h-4 w-4 text-sd-accent" />
                <span>Re-spin 🎲</span>
              </button>

              <Link
                href={studioHref}
                onClick={onClose}
                className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-2xl bg-sd-primary px-4 py-2.5 text-xs font-bold text-sd-primary-fg shadow-editorial transition hover:bg-sd-primary-hover active:scale-95"
              >
                <Sparkles className="h-4 w-4 text-sd-accent" />
                <span>Open in Studio →</span>
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
