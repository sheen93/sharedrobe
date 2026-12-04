"use client";

import React, { useState, useEffect, useTransition } from "react";
import {
  X,
  UserPlus,
  Users,
  Check,
  Search,
  Loader2,
  Shield,
  Clock,
} from "lucide-react";
import FormMessage from "@/components/ui/FormMessage";
import { cn } from "@/utils/cn";
import {
  addFriendsToCircle,
  getCircleFriendsStatus,
  type CircleFriendCandidate,
} from "@/app/sharedrobe/actions";
import type {
  UserCircleData,
  UserFriendData,
} from "@/app/sharedrobe/SharedrobeClient";

interface AddFriendsToCircleModalProps {
  circle: UserCircleData | null;
  friends: UserFriendData[];
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (addedCount: number, circleName: string) => void;
  onSwitchToSearch?: () => void;
}

export default function AddFriendsToCircleModal({
  circle,
  friends,
  isOpen,
  onClose,
  onSuccess,
  onSwitchToSearch,
}: AddFriendsToCircleModalProps) {
  const [selectedFriendIds, setSelectedFriendIds] = useState<string[]>([]);
  const [searchFilter, setSearchFilter] = useState("");
  const [candidates, setCandidates] = useState<CircleFriendCandidate[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Load authoritative circle friends status asynchronously
  useEffect(() => {
    if (!isOpen || !circle) return;

    let isMounted = true;
    getCircleFriendsStatus(circle.id).then((res) => {
      if (!isMounted) return;
      if (res.success && res.data) {
        setCandidates(res.data);
      } else {
        const existingMemberSet = new Set(circle.memberUserIds || []);
        setCandidates(
          friends.map((f) => ({
            id: f.id,
            fullName: f.fullName,
            email: f.email,
            isAlreadyMember: existingMemberSet.has(f.id),
            isPending: false,
          }))
        );
      }
    });

    return () => {
      isMounted = false;
    };
  }, [isOpen, circle, friends]);

  const handleClose = () => {
    if (isPending) return;
    setSelectedFriendIds([]);
    setSearchFilter("");
    setErrorMessage(null);
    onClose();
  };

  if (!isOpen || !circle) return null;

  // Filter candidates by search term
  const query = searchFilter.trim().toLowerCase();
  const filteredCandidates = candidates.filter(
    (c) =>
      c.fullName.toLowerCase().includes(query) ||
      c.email.toLowerCase().includes(query)
  );

  const availableCandidates = filteredCandidates.filter(
    (c) => !c.isAlreadyMember && !c.isPending
  );

  const allAvailableSelected =
    availableCandidates.length > 0 &&
    availableCandidates.every((c) => selectedFriendIds.includes(c.id));

  const toggleSelectFriend = (friendId: string, isAlreadyInCircle: boolean) => {
    if (isAlreadyInCircle || isPending) return;
    setErrorMessage(null);
    setSelectedFriendIds((prev) =>
      prev.includes(friendId)
        ? prev.filter((id) => id !== friendId)
        : [...prev, friendId]
    );
  };

  const handleSelectAllToggle = () => {
    if (allAvailableSelected) {
      const availableIdSet = new Set(availableCandidates.map((c) => c.id));
      setSelectedFriendIds((prev) =>
        prev.filter((id) => !availableIdSet.has(id))
      );
    } else {
      const newIds = new Set([
        ...selectedFriendIds,
        ...availableCandidates.map((c) => c.id),
      ]);
      setSelectedFriendIds(Array.from(newIds));
    }
  };

  const handleSubmit = () => {
    if (selectedFriendIds.length === 0) return;

    setErrorMessage(null);
    startTransition(async () => {
      const res = await addFriendsToCircle(circle.id, selectedFriendIds);
      if (res.success) {
        const addedCount = res.data?.addedCount ?? selectedFriendIds.length;
        setSelectedFriendIds([]);
        setSearchFilter("");
        setErrorMessage(null);
        onSuccess(addedCount, circle.name);
        onClose();
      } else {
        setErrorMessage(
          res.error || "Failed to add selected friends to circle."
        );
      }
    });
  };

  const selectedCount = selectedFriendIds.length;
  const hasAnyCandidates = friends.length > 0 || candidates.length > 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-friends-circle-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-sd-primary/45 p-0 backdrop-blur-xs sm:items-center sm:p-4 animate-in fade-in duration-150"
    >
      <div className="relative flex w-full max-w-md max-h-[92dvh] flex-col overflow-hidden rounded-t-[30px] sm:rounded-[30px] border border-sd-border bg-sd-canvas shadow-[0_24px_80px_-20px_rgb(var(--sd-shadow-rgb)/0.28)] animate-in fade-in zoom-in-95 duration-200">
        {/* Mobile drag handle pill */}
        <div
          className="mx-auto mt-2.5 h-1.5 w-11 shrink-0 rounded-full bg-hairline-strong sm:hidden"
          aria-hidden="true"
        />

        {/* Header */}
        <div className="flex items-start justify-between border-b border-hairline px-5 pt-3.5 pb-4 sm:pt-5">
          <div className="min-w-0 pr-3">
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest text-accent">
              <Users size={12} className="shrink-0" />
              <span>Circle Members</span>
            </div>
            <h2
              id="add-friends-circle-title"
              className="mt-0.5 truncate font-display text-2xl font-bold leading-tight tracking-tight text-ink"
            >
              Add Friends to Circle
            </h2>
            <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
              <span className="rounded-lg bg-surface-subtle border border-hairline px-2 py-0.5 font-mono text-[10px] font-bold text-ink">
                {circle.name}
              </span>
              {circle.role === "admin" && (
                <span className="inline-flex items-center gap-1 rounded-lg border border-accent/25 bg-accent-soft px-2 py-0.5 font-mono text-[9px] font-bold text-accent">
                  <Shield size={9} /> ADMIN
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={isPending}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-hairline bg-surface text-ink-muted shadow-card transition hover:border-hairline-strong hover:text-ink active:scale-95 disabled:opacity-50"
            aria-label="Close modal"
          >
            <X size={16} />
          </button>
        </div>

        {/* Error Notification */}
        {errorMessage && (
          <div className="px-5 pt-3">
            <FormMessage tone="error">{errorMessage}</FormMessage>
          </div>
        )}

        {/* Friends Filter & List Card */}
        <div className="flex-1 overflow-y-auto px-5 pt-4 pb-4 space-y-3 custom-scroll">
          {hasAnyCandidates && (
            <div className="rounded-[20px] border border-hairline bg-surface p-3.5 shadow-card space-y-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted h-4 w-4" />
                <input
                  type="text"
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  placeholder="Search friends by name or email..."
                  aria-label="Search friends by name or email"
                  className="min-h-[44px] w-full rounded-xl border border-hairline-strong bg-surface-subtle py-2 pl-10 pr-9 text-xs font-semibold text-ink placeholder:font-medium placeholder:text-ink-muted/70 focus:border-ink focus:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/20"
                />
                {searchFilter && (
                  <button
                    type="button"
                    onClick={() => setSearchFilter("")}
                    aria-label="Clear search filter"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-ink-muted hover:text-ink"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              {availableCandidates.length > 0 && (
                <div className="flex items-center justify-between px-0.5">
                  <span className="font-mono text-[10px] font-semibold text-ink-muted">
                    {selectedCount} selected of {availableCandidates.length}{" "}
                    eligible
                  </span>
                  <button
                    type="button"
                    onClick={handleSelectAllToggle}
                    className="min-h-[36px] rounded-xl bg-accent-soft px-2.5 py-1 font-mono text-[10px] font-bold text-accent transition hover:bg-accent hover:text-white active:scale-95"
                  >
                    {allAvailableSelected ? "Deselect All" : "Select All"}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Friends List Container */}
          {!hasAnyCandidates ? (
            <div className="flex flex-col items-center justify-center rounded-[22px] border border-dashed border-hairline-strong bg-surface p-6 text-center shadow-card">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent shadow-card">
                <Users className="h-5 w-5" />
              </div>
              <h4 className="mt-3 font-display text-base font-bold text-ink">
                No connected friends yet
              </h4>
              <p className="mt-1 text-xs text-ink-muted max-w-[260px]">
                Connect with members in your network before inviting them into
                private circles.
              </p>
              {onSwitchToSearch && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSwitchToSearch();
                  }}
                  className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-ink px-4 py-2 text-xs font-bold uppercase tracking-wider text-white shadow-card transition hover:bg-ink-hover active:scale-95"
                >
                  <UserPlus size={14} />
                  <span>Search Members</span>
                </button>
              )}
            </div>
          ) : filteredCandidates.length === 0 ? (
            <div className="rounded-[20px] border border-hairline bg-surface p-5 text-center text-xs font-medium text-ink-muted shadow-card">
              No friends match &ldquo;{searchFilter}&rdquo;
            </div>
          ) : (
            <div className="space-y-2">
              {filteredCandidates.map((friend) => {
                const isAlreadyInCircle = friend.isAlreadyMember;
                const isPendingApproval = friend.isPending;
                const isSelected = selectedFriendIds.includes(friend.id);

                return (
                  <button
                    key={friend.id}
                    type="button"
                    disabled={isAlreadyInCircle || isPendingApproval || isPending}
                    onClick={() =>
                      toggleSelectFriend(
                        friend.id,
                        isAlreadyInCircle || isPendingApproval
                      )
                    }
                    className={cn(
                      "flex min-h-[54px] w-full items-center justify-between rounded-[20px] border p-3 transition text-left select-none",
                      isAlreadyInCircle || isPendingApproval
                        ? "border-hairline bg-surface-subtle/60 opacity-75 cursor-not-allowed"
                        : isSelected
                        ? "border-ink bg-surface shadow-card ring-1 ring-ink cursor-pointer"
                        : "border-hairline bg-surface shadow-card hover:border-accent/60 cursor-pointer active:scale-[0.99]"
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0 pr-2">
                      <div
                        className={cn(
                          "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[11px] font-bold text-white uppercase transition",
                          isAlreadyInCircle
                            ? "bg-ink-muted"
                            : isSelected
                            ? "bg-ink"
                            : "bg-accent"
                        )}
                      >
                        {friend.fullName.slice(0, 2) || "FR"}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-ink">
                          {friend.fullName}
                        </p>
                        <p className="truncate text-[11px] text-ink-muted">
                          {friend.email}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center">
                      {isAlreadyInCircle ? (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-sage-soft border border-sage/30 px-2 py-1 font-mono text-[9px] font-bold text-sage">
                          <Check size={10} strokeWidth={3} /> MEMBER
                        </span>
                      ) : isPendingApproval ? (
                        <span className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-surface-subtle px-2 py-1 font-mono text-[9px] font-semibold text-ink-muted">
                          <Clock size={10} /> PENDING
                        </span>
                      ) : (
                        <div
                          className={cn(
                            "flex h-5 w-5 items-center justify-center rounded-md border transition",
                            isSelected
                              ? "border-ink bg-ink text-white"
                              : "border-hairline-strong bg-surface-subtle text-transparent"
                          )}
                        >
                          <Check size={12} strokeWidth={3} />
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2.5 border-t border-hairline bg-canvas px-5 pt-3 pb-safe">
          <button
            type="button"
            disabled={isPending}
            onClick={handleClose}
            className="min-h-[44px] flex-1 rounded-2xl border border-hairline bg-surface py-2.5 text-xs font-bold uppercase tracking-wider text-ink-secondary shadow-card transition hover:border-hairline-strong hover:text-ink active:scale-[0.985] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isPending || selectedCount === 0}
            onClick={handleSubmit}
            className="min-h-[44px] flex-[1.5] flex items-center justify-center gap-1.5 rounded-2xl bg-sd-primary py-2.5 px-4 text-xs font-bold uppercase tracking-wider text-sd-primary-fg shadow-editorial transition hover:bg-sd-primary-hover active:scale-[0.985] disabled:opacity-40"
          >
            {isPending ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>Adding...</span>
              </>
            ) : (
              <>
                <UserPlus size={14} />
                <span>
                  Add {selectedCount > 0 ? `(${selectedCount}) ` : ""}Friends
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
