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
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={() => !isPending && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-edit-item-title"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-md flex-col overflow-y-auto rounded-t-[30px] border border-hairline bg-canvas px-5 pt-3 pb-safe shadow-[0_-12px_40px_-10px_rgba(23,20,26,0.22)] animate-in slide-in-from-bottom duration-200 sm:rounded-[30px] sm:p-6"
      >
        <div className="mx-auto mb-2.5 h-1.5 w-12 shrink-0 rounded-full bg-hairline-strong sm:hidden" />

        <div className="flex items-center justify-between border-b border-hairline pb-3.5">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-accent">
              Garment Metadata
            </span>
            <h2
              id="quick-edit-item-title"
              className="mt-0.5 font-display text-xl font-bold tracking-tight text-ink-primary"
            >
              Edit Piece Details
            </h2>
          </div>
          <button
            type="button"
            disabled={isPending}
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-hairline bg-surface text-ink-muted transition hover:bg-surface-subtle hover:text-ink-primary active:scale-95 disabled:opacity-50"
          >
            <X size={16} />
          </button>
        </div>

        {errorMsg && (
          <div className="mt-3 flex items-center gap-2 rounded-2xl border border-coral/35 bg-coral-soft p-3 text-xs font-semibold text-coral">
            <AlertCircle size={15} className="shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="mt-4 space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="edit-garment-title"
              className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted"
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
              className="min-h-[44px] w-full rounded-xl border border-hairline-strong bg-surface px-3 py-2 text-xs font-semibold text-ink-primary focus:border-ink focus:outline-hidden"
            />
          </div>

          <div className="space-y-1.5">
            <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted">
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
                        ? "border-ink bg-ink text-white shadow-2xs"
                        : "border-hairline bg-surface text-ink-secondary hover:border-hairline-strong hover:text-ink-primary"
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
              className="block font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted"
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
                        ? "border-ink bg-ink text-white shadow-2xs"
                        : "border-hairline bg-surface text-ink-secondary hover:border-hairline-strong"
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
              className="min-h-[42px] w-full rounded-xl border border-hairline-strong bg-surface px-3 py-2 text-xs font-semibold text-ink-primary focus:border-ink focus:outline-hidden"
            />
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              disabled={isPending}
              onClick={onClose}
              className="min-h-[44px] flex-1 rounded-xl border border-hairline bg-surface py-2 text-xs font-bold text-ink-secondary transition hover:text-ink-primary active:scale-95"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-ink py-2 text-xs font-bold text-white shadow-card transition hover:bg-ink-hover active:scale-95 disabled:opacity-50"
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
