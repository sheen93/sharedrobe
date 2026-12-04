"use client";

import React, { useState, useTransition } from "react";
import { X, Users, Sparkles, Loader2, Search, Check } from "lucide-react";
import { createCircle } from "@/app/sharedrobe/actions";
import ScreenHeader from "@/components/ui/ScreenHeader";
import FieldCard from "@/components/ui/FieldCard";
import IconInput from "@/components/ui/IconInput";
import FormMessage from "@/components/ui/FormMessage";
import { cn } from "@/utils/cn";
import type { UserFriendData } from "@/app/sharedrobe/SharedrobeClient";

interface CreateCircleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (circleName?: string, addedCount?: number) => void;
  friends?: UserFriendData[];
}

export default function CreateCircleModal({
  isOpen,
  onClose,
  onSuccess,
  friends = [],
}: CreateCircleModalProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedFriendIds, setSelectedFriendIds] = useState<string[]>([]);
  const [friendSearchQuery, setFriendSearchQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (!isOpen) return null;

  const handleClose = () => {
    if (isPending) return;
    setName("");
    setDescription("");
    setSelectedFriendIds([]);
    setFriendSearchQuery("");
    setError(null);
    onClose();
  };

  const availableFriends = friends || [];
  const searchFilter = friendSearchQuery.trim().toLowerCase();
  const filteredFriends = availableFriends.filter(
    (f) =>
      f.fullName.toLowerCase().includes(searchFilter) ||
      f.email.toLowerCase().includes(searchFilter)
  );

  const allFilteredSelected =
    filteredFriends.length > 0 &&
    filteredFriends.every((f) => selectedFriendIds.includes(f.id));

  const toggleSelectFriend = (friendId: string) => {
    setError(null);
    setSelectedFriendIds((prev) =>
      prev.includes(friendId)
        ? prev.filter((id) => id !== friendId)
        : [...prev, friendId]
    );
  };

  const handleSelectAllToggle = () => {
    if (allFilteredSelected) {
      const filteredIdSet = new Set(filteredFriends.map((f) => f.id));
      setSelectedFriendIds((prev) => prev.filter((id) => !filteredIdSet.has(id)));
    } else {
      const newIds = new Set([
        ...selectedFriendIds,
        ...filteredFriends.map((f) => f.id),
      ]);
      setSelectedFriendIds(Array.from(newIds));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError("Circle name must be at least 2 characters.");
      return;
    }
    if (trimmed.length > 50) {
      setError("Circle name cannot exceed 50 characters.");
      return;
    }

    startTransition(async () => {
      const result = await createCircle(
        trimmed,
        description.trim() || undefined,
        selectedFriendIds.length > 0 ? selectedFriendIds : undefined
      );
      if (!result.success) {
        setError(result.error);
      } else {
        const addedCount =
          result.data?.addedFriendsCount ?? selectedFriendIds.length;
        const createdName = result.data?.name ?? trimmed;
        setName("");
        setDescription("");
        setSelectedFriendIds([]);
        setFriendSearchQuery("");
        onSuccess(createdName, addedCount);
      }
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Create a new circle"
      className="fixed inset-0 z-50 flex items-end justify-center bg-sd-primary/45 p-0 backdrop-blur-xs sm:items-center sm:p-4 animate-in fade-in duration-150"
    >
      <div className="relative flex w-full max-w-md max-h-[92dvh] flex-col overflow-hidden rounded-t-[30px] sm:rounded-[30px] border border-sd-border bg-sd-canvas shadow-[0_24px_80px_-20px_rgb(var(--sd-shadow-rgb)/0.28)] animate-in fade-in zoom-in-95 duration-200">
        {/* Mobile drag handle pill */}
        <div
          className="mx-auto mt-2.5 h-1.5 w-11 shrink-0 rounded-full bg-hairline-strong sm:hidden"
          aria-hidden="true"
        />

        {/* Header */}
        <div className="px-5 pt-3 sm:pt-5">
          <ScreenHeader
            meta="Shared Circles"
            title="New Circle"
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

        {error && (
          <div className="px-5 pt-3">
            <FormMessage tone="error">{error}</FormMessage>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div className="flex-1 overflow-y-auto px-5 pt-3.5 pb-4 space-y-3.5 custom-scroll">
            <FieldCard
              label="Circle Name"
              htmlFor="circle-name"
              meta="Required"
              helper="e.g., Roommates, Brooklyn Fashion Swap, Work Besties"
            >
              <IconInput
                id="circle-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Weekend Gala Circle"
                icon={Users}
                disabled={isPending}
              />
            </FieldCard>

            <FieldCard
              label="Description"
              htmlFor="circle-desc"
              meta="Optional"
              helper="A short note explaining what wardrobe items to share."
            >
              <textarea
                id="circle-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Coats, cocktail dresses, and seasonal outerwear..."
                maxLength={250}
                rows={2}
                disabled={isPending}
                className="w-full resize-none rounded-xl border border-hairline-strong bg-surface-subtle p-3 text-sm font-medium text-ink placeholder:text-ink-muted/70 focus:border-ink focus:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/20 disabled:opacity-60"
              />
            </FieldCard>

            {/* Invite Friends Section */}
            <FieldCard
              label="Invite Friends"
              htmlFor="circle-friends-search"
              meta={
                selectedFriendIds.length > 0
                  ? `${selectedFriendIds.length} selected`
                  : "Optional"
              }
              metaClassName={
                selectedFriendIds.length > 0 ? "text-accent font-bold" : undefined
              }
              helper="Add friends from your network to join this circle immediately."
            >
              {availableFriends.length > 0 ? (
                <div className="space-y-2.5 pt-0.5">
                  {/* Search Bar + Select All Header */}
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <Search
                        size={14}
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
                      />
                      <input
                        id="circle-friends-search"
                        type="text"
                        value={friendSearchQuery}
                        onChange={(e) => setFriendSearchQuery(e.target.value)}
                        placeholder="Search friends..."
                        disabled={isPending}
                        className="min-h-[44px] w-full rounded-xl border border-hairline-strong bg-surface-subtle py-2 pl-9 pr-8 text-xs font-semibold text-ink placeholder:font-medium placeholder:text-ink-muted/70 focus:border-ink focus:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/20"
                      />
                      {friendSearchQuery && (
                        <button
                          type="button"
                          onClick={() => setFriendSearchQuery("")}
                          aria-label="Clear friend search"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-ink-muted hover:text-ink"
                        >
                          <X size={13} />
                        </button>
                      )}
                    </div>
                    {filteredFriends.length > 0 && (
                      <button
                        type="button"
                        onClick={handleSelectAllToggle}
                        disabled={isPending}
                        className="min-h-[44px] shrink-0 rounded-xl border border-hairline bg-surface-subtle px-3 text-[11px] font-bold text-ink transition hover:border-accent/50 hover:bg-accent-soft hover:text-accent active:scale-95"
                      >
                        {allFilteredSelected ? "Clear" : "Select All"}
                      </button>
                    )}
                  </div>

                  {/* Friend Checklist Rows */}
                  <div className="max-h-40 overflow-y-auto space-y-2 pr-0.5 custom-scroll">
                    {filteredFriends.length === 0 ? (
                      <div className="rounded-xl border border-hairline bg-surface-subtle p-3.5 text-center text-xs font-medium text-ink-muted">
                        No friends match &ldquo;{friendSearchQuery}&rdquo;
                      </div>
                    ) : (
                      filteredFriends.map((friend) => {
                        const isSelected = selectedFriendIds.includes(friend.id);
                        return (
                          <button
                            key={friend.id}
                            type="button"
                            disabled={isPending}
                            onClick={() => toggleSelectFriend(friend.id)}
                            className={cn(
                              "flex min-h-[48px] w-full items-center justify-between rounded-2xl border p-2.5 text-left transition active:scale-[0.99]",
                              isSelected
                                ? "border-ink bg-accent-soft/60 shadow-card ring-1 ring-ink"
                                : "border-hairline bg-surface-subtle hover:border-accent/50 hover:bg-surface"
                            )}
                          >
                            <div className="flex items-center gap-2.5 min-w-0 pr-2">
                              <div
                                className={cn(
                                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[11px] font-bold text-white uppercase transition",
                                  isSelected ? "bg-ink" : "bg-accent"
                                )}
                              >
                                {friend.fullName.slice(0, 2) || "FR"}
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-xs font-bold text-ink">
                                  {friend.fullName}
                                </p>
                                <p className="truncate text-[10px] text-ink-muted">
                                  {friend.email}
                                </p>
                              </div>
                            </div>

                            <div
                              className={cn(
                                "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition",
                                isSelected
                                  ? "border-ink bg-ink text-white"
                                  : "border-hairline-strong bg-surface"
                              )}
                            >
                              {isSelected && <Check size={12} strokeWidth={3} />}
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-hairline-strong bg-surface-subtle p-4 text-center">
                  <p className="text-xs font-bold text-ink">
                    No connected friends yet
                  </p>
                  <p className="mt-1 text-[11px] text-ink-muted">
                    You can create this circle now and invite friends anytime later.
                  </p>
                </div>
              )}
            </FieldCard>
          </div>

          {/* Action Buttons */}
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
              type="submit"
              disabled={isPending}
              className="min-h-[44px] flex-[1.5] flex items-center justify-center gap-1.5 rounded-2xl bg-sd-primary py-2.5 px-4 text-xs font-bold text-sd-primary-fg shadow-editorial transition hover:bg-sd-primary-hover active:scale-[0.985] disabled:opacity-70"
            >
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Creating...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 text-accent-soft" />
                  <span>
                    {selectedFriendIds.length > 0
                      ? `Create & Invite (${selectedFriendIds.length})`
                      : "Create Circle"}
                  </span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
