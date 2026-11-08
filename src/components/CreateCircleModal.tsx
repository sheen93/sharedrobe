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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-midnight-slate/40 backdrop-blur-xs"
    >
      <div className="relative flex w-full max-w-[420px] max-h-[90vh] flex-col overflow-hidden rounded-[28px] border border-border-neutral bg-buttercream p-5 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <ScreenHeader
          meta="Shared Circles"
          title="New Circle"
          action={
            <button
              type="button"
              onClick={handleClose}
              disabled={isPending}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border-neutral bg-chalk text-muted hover:text-french-navy transition"
              title="Close modal"
            >
              <X className="h-4 w-4" />
            </button>
          }
        />

        {error && (
          <div className="mt-3">
            <FormMessage tone="error">{error}</FormMessage>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="mt-3 flex flex-1 flex-col overflow-hidden"
        >
          <div className="flex-1 overflow-y-auto space-y-3.5 pr-0.5">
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
                className="w-full resize-none rounded-xl border border-border-neutral bg-chalk p-3 text-xs text-midnight-slate placeholder:text-muted focus:border-dusty-lilac focus:outline-hidden"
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
              helper="Add friends from your network to join this circle immediately."
            >
              {availableFriends.length > 0 ? (
                <div className="space-y-2 pt-1">
                  {/* Search Bar + Select All Header */}
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <Search
                        size={13}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                      />
                      <input
                        id="circle-friends-search"
                        type="text"
                        value={friendSearchQuery}
                        onChange={(e) => setFriendSearchQuery(e.target.value)}
                        placeholder="Search friends..."
                        disabled={isPending}
                        className="w-full rounded-xl border border-border-neutral bg-chalk py-1.5 pl-8 pr-7 text-xs text-midnight-slate placeholder:text-muted focus:border-dusty-lilac focus:outline-hidden"
                      />
                      {friendSearchQuery && (
                        <button
                          type="button"
                          onClick={() => setFriendSearchQuery("")}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-midnight-slate"
                        >
                          <X size={12} />
                        </button>
                      )}
                    </div>
                    {filteredFriends.length > 0 && (
                      <button
                        type="button"
                        onClick={handleSelectAllToggle}
                        disabled={isPending}
                        className="shrink-0 rounded-lg border border-border-neutral bg-chalk px-2.5 py-1.5 text-[10px] font-bold text-french-navy hover:border-dusty-lilac hover:bg-white transition"
                      >
                        {allFilteredSelected ? "Clear" : "Select All"}
                      </button>
                    )}
                  </div>

                  {/* Friend Checklist Rows */}
                  <div className="max-h-36 overflow-y-auto space-y-1.5 pr-0.5">
                    {filteredFriends.length === 0 ? (
                      <div className="rounded-xl border border-border-neutral bg-chalk p-3 text-center text-xs text-muted">
                        No friends match &ldquo;{friendSearchQuery}&rdquo;
                      </div>
                    ) : (
                      filteredFriends.map((friend) => {
                        const isSelected = selectedFriendIds.includes(friend.id);
                        return (
                          <div
                            key={friend.id}
                            onClick={() =>
                              !isPending && toggleSelectFriend(friend.id)
                            }
                            className={cn(
                              "flex items-center justify-between rounded-xl border p-2 text-left select-none cursor-pointer transition",
                              isSelected
                                ? "border-french-navy bg-white shadow-xs ring-1 ring-french-navy"
                                : "border-border-neutral bg-chalk hover:border-dusty-lilac hover:bg-white"
                            )}
                          >
                            <div className="flex items-center gap-2.5 min-w-0 pr-2">
                              <div
                                className={cn(
                                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold text-white uppercase transition",
                                  isSelected
                                    ? "bg-french-navy"
                                    : "bg-dusty-lilac"
                                )}
                              >
                                {friend.fullName.slice(0, 2) || "FR"}
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-xs font-bold text-midnight-slate">
                                  {friend.fullName}
                                </p>
                                <p className="truncate text-[10px] text-muted">
                                  {friend.email}
                                </p>
                              </div>
                            </div>

                            <div
                              className={cn(
                                "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition",
                                isSelected
                                  ? "border-french-navy bg-french-navy text-white"
                                  : "border-border-strong bg-white"
                              )}
                            >
                              {isSelected && (
                                <Check size={12} strokeWidth={3} />
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-border-neutral bg-chalk p-3.5 text-center">
                  <p className="text-xs font-semibold text-midnight-slate">
                    No connected friends yet
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted">
                    You can create this circle now and invite friends anytime later.
                  </p>
                </div>
              )}
            </FieldCard>
          </div>

          {/* Action Buttons */}
          <div className="pt-3 border-t border-border-neutral mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={handleClose}
              disabled={isPending}
              className="flex-1 rounded-xl border border-border-neutral bg-chalk py-2.5 text-xs font-bold text-muted hover:text-midnight-slate transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-french-navy py-2.5 text-xs font-bold text-white shadow-sm hover:bg-french-navy-hover transition disabled:opacity-70"
            >
              {isPending ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  {selectedFriendIds.length > 0
                    ? `Create & Invite (${selectedFriendIds.length})`
                    : "Create Circle"}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
