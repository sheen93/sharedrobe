"use client";

import React, { useState, useEffect, useTransition } from "react";
import { X, Check, Loader2, Sparkles, Search, Users, AlertCircle } from "lucide-react";
import GarmentImage from "@/components/GarmentImage";
import { shareItemsToCircle } from "@/app/sharedrobe/actions";
import { cn } from "@/utils/cn";

export interface QuickDropGarmentOption {
  id: string;
  title: string;
  category: string;
  image_url: string;
  status?: string;
}

export interface QuickDropCircleOption {
  id: string;
  name: string;
}

interface CircleQuickDropModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: "select-items" | "select-circle";
  circleId?: string;
  circleName?: string;
  availableItems?: QuickDropGarmentOption[];
  alreadySharedItemIds?: string[];
  circles?: QuickDropCircleOption[];
  preselectedItemIds?: string[];
  onSuccess: (message: string) => void;
}

export default function CircleQuickDropModal({
  isOpen,
  onClose,
  mode,
  circleId,
  circleName,
  availableItems = [],
  alreadySharedItemIds = [],
  circles = [],
  preselectedItemIds = [],
  onSuccess,
}: CircleQuickDropModalProps) {
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [selectedCircleIds, setSelectedCircleIds] = useState<string[]>(() =>
    circles.length === 1 ? [circles[0].id] : []
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isPending) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, isPending, onClose]);

  if (!isOpen) return null;

  const sharedSet = new Set(alreadySharedItemIds);
  const q = searchQuery.trim().toLowerCase();

  const filteredItems = availableItems.filter((item) => {
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q)
    );
  });

  const selectableItems = availableItems.filter((i) => !sharedSet.has(i.id));

  const toggleItem = (id: string) => {
    if (sharedSet.has(id)) return;
    setSelectedItemIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleCircle = (id: string) => {
    setSelectedCircleIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSubmit = () => {
    setErrorMsg(null);
    if (mode === "select-items") {
      if (!circleId || selectedItemIds.length === 0) {
        setErrorMsg("Select at least 1 piece to drop into this circle.");
        return;
      }
      startTransition(async () => {
        const res = await shareItemsToCircle(selectedItemIds, circleId);
        if (res.success) {
          onSuccess(res.message);
          onClose();
        } else {
          setErrorMsg(res.error);
        }
      });
      return;
    }

    if (selectedCircleIds.length === 0 || preselectedItemIds.length === 0) {
      setErrorMsg("Choose at least 1 circle to share your pieces into.");
      return;
    }

    startTransition(async () => {
      const results = await Promise.all(
        selectedCircleIds.map((cid) =>
          shareItemsToCircle(preselectedItemIds, cid)
        )
      );
      const firstErr = results.find((r) => !r.success);
      if (firstErr && !firstErr.success) {
        setErrorMsg(firstErr.error);
        return;
      }
      const totalAdded = results.reduce(
        (acc, r) => acc + (r.success ? r.data?.addedCount ?? 0 : 0),
        0
      );
      onSuccess(
        totalAdded > 0
          ? `Shared pieces across ${selectedCircleIds.length} ${
              selectedCircleIds.length === 1 ? "circle" : "circles"
            }! ✨`
          : "Selected pieces were already shared in those circles."
      );
      onClose();
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-sd-ink/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={() => !isPending && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-drop-title"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88vh] w-full max-w-md flex-col overflow-hidden rounded-t-[30px] border border-sd-border bg-sd-canvas px-5 pt-3 pb-safe shadow-[0_-12px_40px_-10px_rgb(var(--sd-shadow-rgb)/0.22)] animate-in slide-in-from-bottom duration-200 sm:rounded-[30px] sm:p-6"
      >
        <div className="mx-auto mb-2.5 h-1.5 w-12 shrink-0 rounded-full bg-sd-border-strong sm:hidden" />

        <div className="flex items-center justify-between border-b border-sd-border pb-3.5">
          <div className="min-w-0">
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-sd-accent">
              Quick Circle Drop
            </span>
            <h2
              id="quick-drop-title"
              className="mt-0.5 truncate font-display text-xl font-bold tracking-tight text-sd-ink"
            >
              {mode === "select-items"
                ? `Drop into ${circleName || "Circle"}`
                : `Share ${preselectedItemIds.length} ${
                    preselectedItemIds.length === 1 ? "Piece" : "Pieces"
                  }`}
            </h2>
          </div>
          <button
            type="button"
            disabled={isPending}
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-sd-border bg-sd-surface text-sd-ink-muted transition hover:bg-sd-subtle hover:text-sd-ink active:scale-95 disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {errorMsg && (
          <div className="mt-3 flex items-center gap-2 rounded-2xl border border-sd-accent/35 bg-sd-accent-soft p-3 text-xs font-semibold text-sd-accent-fg">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {mode === "select-items" ? (
          <>
            <div className="mt-3 flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-sd-ink-muted" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter your closet..."
                  className="min-h-[40px] w-full rounded-xl border border-sd-border-strong bg-sd-surface pl-8 pr-3 text-xs font-medium text-sd-ink placeholder:text-sd-ink-muted/70 focus:border-sd-primary focus:outline-hidden"
                />
              </div>
              {selectableItems.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setSelectedItemIds((prev) =>
                      prev.length === selectableItems.length
                        ? []
                        : selectableItems.map((i) => i.id)
                    )
                  }
                  className="min-h-[40px] shrink-0 rounded-xl border border-sd-border bg-sd-surface px-3 text-[11px] font-bold text-sd-ink transition hover:border-sd-primary"
                >
                  {selectedItemIds.length === selectableItems.length
                    ? "Clear"
                    : "Select All"}
                </button>
              )}
            </div>

            <div className="custom-scroll mt-3 flex-1 space-y-2 overflow-y-auto pr-1">
              {filteredItems.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-sd-border-strong bg-sd-surface p-6 text-center">
                  <p className="text-xs font-bold text-sd-ink">
                    No matching closet pieces
                  </p>
                  <p className="mt-1 text-[11px] text-sd-ink-muted">
                    Upload pieces in MyDrobe first, then drop them into your
                    circles in seconds.
                  </p>
                </div>
              ) : (
                filteredItems.map((item) => {
                  const isAlready = sharedSet.has(item.id);
                  const isChecked = selectedItemIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={isAlready}
                      onClick={() => toggleItem(item.id)}
                      className={cn(
                        "flex w-full items-center justify-between gap-2.5 rounded-2xl border p-2.5 text-left transition",
                        isAlready
                          ? "cursor-not-allowed border-sd-border bg-sd-subtle/60 opacity-60"
                          : isChecked
                          ? "border-sd-accent bg-sd-accent-soft/45 shadow-card"
                          : "border-sd-border bg-sd-surface hover:border-sd-border-strong"
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="relative h-12 w-10 shrink-0 overflow-hidden rounded-xl border border-sd-border bg-sd-subtle">
                          <GarmentImage
                            src={item.image_url}
                            alt={item.title}
                            variant="avatar"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-sd-ink">
                            {item.title}
                          </p>
                          <p className="font-mono text-[10px] text-sd-ink-muted">
                            {item.category}
                          </p>
                        </div>
                      </div>

                      {isAlready ? (
                        <span className="shrink-0 rounded-lg bg-sd-success-soft px-2 py-1 font-mono text-[9px] font-bold text-sd-success">
                          In Circle
                        </span>
                      ) : (
                        <span
                          className={cn(
                            "flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition",
                            isChecked
                              ? "border-sd-accent bg-sd-accent text-white"
                              : "border-sd-border-strong bg-sd-subtle text-transparent"
                          )}
                        >
                          <Check className="h-3.5 w-3.5 stroke-[3]" />
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </>
        ) : (
          <div className="custom-scroll mt-3 flex-1 space-y-2 overflow-y-auto pr-1">
            {circles.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-sd-border-strong bg-sd-surface p-6 text-center">
                <p className="text-xs font-bold text-sd-ink">
                  You aren&apos;t in any circles yet
                </p>
                <p className="mt-1 text-[11px] text-sd-ink-muted">
                  Create or join a circle in ShareDrobe first to drop pieces.
                </p>
              </div>
            ) : (
              circles.map((c) => {
                const isSelected = selectedCircleIds.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggleCircle(c.id)}
                    className={cn(
                      "flex w-full items-center justify-between gap-2.5 rounded-2xl border p-3 text-left transition",
                      isSelected
                        ? "border-sd-accent bg-sd-accent-soft/45 shadow-card"
                        : "border-sd-border bg-sd-surface hover:border-sd-border-strong"
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sd-accent-soft text-sd-accent">
                        <Users className="h-4 w-4" />
                      </span>
                      <span className="truncate text-xs font-bold text-sd-ink">
                        {c.name}
                      </span>
                    </div>
                    <span
                      className={cn(
                        "flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition",
                        isSelected
                          ? "border-sd-accent bg-sd-accent text-white"
                          : "border-sd-border-strong bg-sd-subtle text-transparent"
                      )}
                    >
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                    </span>
                  </button>
                );
              })
            )}
          </div>
        )}

        <div className="mt-4 border-t border-sd-border pt-3">
          <button
            type="button"
            disabled={
              isPending ||
              (mode === "select-items"
                ? selectedItemIds.length === 0
                : selectedCircleIds.length === 0)
            }
            onClick={handleSubmit}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-sd-primary px-4 py-3 text-xs font-bold uppercase tracking-wider text-sd-primary-fg shadow-editorial transition hover:bg-sd-primary-hover active:scale-95 disabled:opacity-50"
          >
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Dropping Pieces...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 text-sd-accent" />
                <span>
                  {mode === "select-items"
                    ? `Drop ${selectedItemIds.length} ${
                        selectedItemIds.length === 1 ? "Piece" : "Pieces"
                      }`
                    : `Share to ${selectedCircleIds.length} ${
                        selectedCircleIds.length === 1 ? "Circle" : "Circles"
                      }`}
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
