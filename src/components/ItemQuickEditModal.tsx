"use client";

import React, { useEffect, useState, useTransition } from "react";
import { X, Check, Loader2, AlertCircle } from "lucide-react";
import { VALID_ENUM_CATEGORIES } from "@/utils/upload-errors";
import { updateItemDetails } from "@/app/items/actions";
import { cn } from "@/utils/cn";

const QUICK_SIZE_OPTIONS = ["XS", "S", "M", "L", "XL", "One Size"] as const;

export interface ItemQuickEditPayload {
  title: string;
  category: string;
  size: string | null;
}

interface ItemQuickEditModalProps {
  isOpen: boolean;
  itemId: string;
  initialTitle: string;
  initialCategory: string;
  initialSize: string | null;
  onClose: () => void;
  onOptimisticApply: (next: ItemQuickEditPayload) => string;
  onRollback: (rollbackToken: string) => void;
  onSuccess: (message: string) => void;
}

export default function ItemQuickEditModal({
  isOpen,
  itemId,
  initialTitle,
  initialCategory,
  initialSize,
  onClose,
  onOptimisticApply,
  onRollback,
  onSuccess,
}: ItemQuickEditModalProps) {
  const [editTitle, setEditTitle] = useState(initialTitle);
  const [editCategory, setEditCategory] = useState(initialCategory);
  const [editSize, setEditSize] = useState(initialSize ?? "");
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

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const trimmedTitle = editTitle.trim();
    if (trimmedTitle.length < 2 || trimmedTitle.length > 100) {
      setErrorMsg("Item title must be between 2 and 100 characters long.");
      return;
    }

    const nextSize = editSize.trim() ? editSize.trim().slice(0, 30) : null;
    if (
      trimmedTitle === initialTitle &&
      editCategory === initialCategory &&
      nextSize === (initialSize ?? null)
    ) {
      onClose();
      return;
    }

    const rollbackToken = onOptimisticApply({
      title: trimmedTitle,
      category: editCategory,
      size: nextSize,
    });
    onClose();

    startTransition(async () => {
      try {
        const res = await updateItemDetails(itemId, {
          title: trimmedTitle,
          category: editCategory,
          size: nextSize,
        });
        if (res.success) {
          onSuccess(res.message);
        } else {
          onRollback(rollbackToken);
          setErrorMsg(res.error);
        }
      } catch {
        onRollback(rollbackToken);
      }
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
        aria-labelledby="quick-edit-item-title"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-md flex-col overflow-y-auto rounded-t-[30px] border border-sd-border bg-sd-canvas px-5 pt-3 pb-safe shadow-[0_-12px_40px_-10px_rgb(var(--sd-shadow-rgb)/0.22)] animate-in slide-in-from-bottom duration-200 sm:rounded-[30px] sm:p-6"
      >
        <div className="mx-auto mb-2.5 h-1.5 w-12 shrink-0 rounded-full bg-sd-border-strong sm:hidden" />

        <div className="flex items-center justify-between border-b border-sd-border pb-3.5">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-sd-accent">
              Garment Metadata
            </span>
            <h2
              id="quick-edit-item-title"
              className="mt-0.5 font-display text-xl font-bold tracking-tight text-sd-ink"
            >
              Edit Piece Details
            </h2>
          </div>
          <button
            type="button"
            disabled={isPending}
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-sd-border bg-sd-surface text-sd-ink-muted transition hover:bg-sd-subtle hover:text-sd-ink active:scale-95 disabled:opacity-50"
          >
            <X size={16} />
          </button>
        </div>

        {errorMsg && (
          <div className="mt-3 flex items-center gap-2 rounded-2xl border border-sd-accent/35 bg-sd-accent-soft p-3 text-xs font-semibold text-sd-accent-fg">
            <AlertCircle size={15} className="shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="mt-4 space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="edit-garment-title"
              className="font-mono text-[10px] font-bold uppercase tracking-wider text-sd-ink-muted"
            >
              Title
            </label>
            <input
              id="edit-garment-title"
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              maxLength={100}
              placeholder="Garment title"
              className="min-h-[44px] w-full rounded-xl border border-sd-border-strong bg-sd-surface px-3 py-2 text-xs font-semibold text-sd-ink focus:border-sd-primary focus:outline-hidden"
            />
          </div>

          <div className="space-y-1.5">
            <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-sd-ink-muted">
              Category
            </span>
            <div className="flex flex-wrap gap-1.5">
              {VALID_ENUM_CATEGORIES.map((cat) => {
                const isSelected = editCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setEditCategory(cat)}
                    className={cn(
                      "min-h-[34px] rounded-xl border px-3 py-1 text-[11px] font-bold transition active:scale-95",
                      isSelected
                        ? "border-sd-primary bg-sd-primary text-sd-primary-fg shadow-2xs"
                        : "border-sd-border bg-sd-surface text-sd-ink-muted hover:border-sd-border-strong hover:text-sd-ink"
                    )}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="edit-garment-size"
              className="block font-mono text-[10px] font-bold uppercase tracking-wider text-sd-ink-muted"
            >
              Size
            </label>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_SIZE_OPTIONS.map((sz) => {
                const isSelected = editSize === sz;
                return (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setEditSize(isSelected ? "" : sz)}
                    className={cn(
                      "min-h-[30px] rounded-lg border px-2.5 py-0.5 font-mono text-[10px] font-bold transition active:scale-95",
                      isSelected
                        ? "border-sd-primary bg-sd-primary text-sd-primary-fg shadow-2xs"
                        : "border-sd-border bg-sd-surface text-sd-ink-muted hover:border-sd-border-strong"
                    )}
                  >
                    {sz}
                  </button>
                );
              })}
            </div>
            <input
              id="edit-garment-size"
              type="text"
              value={editSize}
              onChange={(e) => setEditSize(e.target.value)}
              placeholder="e.g., S, M, L, 28, US 8"
              className="min-h-[42px] w-full rounded-xl border border-sd-border-strong bg-sd-surface px-3 py-2 text-xs font-semibold text-sd-ink focus:border-sd-primary focus:outline-hidden"
            />
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              disabled={isPending}
              onClick={onClose}
              className="min-h-[44px] flex-1 rounded-xl border border-sd-border bg-sd-surface py-2 text-xs font-bold text-sd-ink-muted transition hover:text-sd-ink active:scale-95"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-sd-primary py-2 text-xs font-bold text-sd-primary-fg shadow-card transition hover:bg-sd-primary-hover active:scale-95 disabled:opacity-50"
            >
              {isPending ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Check size={13} strokeWidth={2.5} />
                  <span>Save Details</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
