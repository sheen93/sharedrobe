"use client";

import React, { useState, useEffect, useTransition, useMemo } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Users,
  UserCheck,
  UserPlus,
  UserMinus,
  LogOut,
  Search,
  Check,
  X,
  Clock,
  FolderArchive,
  Loader2,
  Shield,
  ChevronRight,
  AlertCircle,
  Share2,
} from "lucide-react";
import ScreenHeader from "@/components/ui/ScreenHeader";
import BottomNav from "@/components/BottomNav";
import GarmentImage from "@/components/GarmentImage";
import { shareViaNativeApi } from "@/utils/share";

const CreateCircleModal = dynamic(
  () => import("@/components/CreateCircleModal"),
  { ssr: false }
);
const AddFriendsToCircleModal = dynamic(
  () => import("@/components/AddFriendsToCircleModal"),
  { ssr: false }
);
import { cn } from "@/utils/cn";
import {
  sendFriendRequest,
  respondToFriendRequest,
  requestJoinCircle,
  respondToCircleMemberRequest,
  removeCircleMember,
  leaveCircle,
  searchSocial,
  type SocialSearchResult,
} from "./actions";

export interface CircleItemPreview {
  id: string;
  title: string;
  category: string;
  image_url: string;
  owner_id: string;
  status?: string;
  borrowed_by?: string | null;
  borrowerName?: string | null;
}

export interface CircleMemberSummary {
  membershipId: string;
  userId: string;
  fullName: string;
  email: string;
  role: "admin" | "member";
  isCurrentUser: boolean;
}

export interface UserCircleData {
  id: string;
  name: string;
  description: string | null;
  role: "admin" | "member";
  status: "approved" | "pending";
  memberCount: number;
  sharedItemCount: number;
  items?: CircleItemPreview[];
  memberUserIds?: string[];
  members?: CircleMemberSummary[];
}

export interface UserFriendData {
  id: string;
  friendshipId: string;
  fullName: string;
  email: string;
  createdAt: string;
}

export interface PendingFriendRequestData {
  friendshipId: string;
  requesterId: string;
  fullName: string;
  email: string;
  createdAt: string;
}

export interface OutgoingFriendRequestData {
  friendshipId: string;
  addresseeId: string;
  fullName: string;
  email: string;
  createdAt: string;
}

export interface PendingCircleRequestData {
  membershipId: string;
  circleId: string;
  circleName: string;
  requesterId: string;
  fullName: string;
  email: string;
  createdAt: string;
}

interface SharedrobeClientProps {
  initialCircles: UserCircleData[];
  initialFriends: UserFriendData[];
  initialIncomingFriendRequests: PendingFriendRequestData[];
  initialOutgoingFriendRequests: OutgoingFriendRequestData[];
  initialIncomingCircleRequests: PendingCircleRequestData[];
}

export default function SharedrobeClient({
  initialCircles,
  initialFriends,
  initialIncomingFriendRequests,
  initialOutgoingFriendRequests,
  initialIncomingCircleRequests,
}: SharedrobeClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"circles" | "friends" | "search">(
    "circles"
  );
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [addFriendsModalCircle, setAddFriendsModalCircle] =
    useState<UserCircleData | null>(null);

  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFilter, setSearchFilter] = useState<"all" | "people" | "circles">(
    "all"
  );
  const [searchResults, setSearchResults] = useState<SocialSearchResult>({
    profiles: [],
    circles: [],
  });
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  // Feedback banner state
  const [actionFeedback, setActionFeedback] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  // Expanded circle member management view state
  const [expandedCircleId, setExpandedCircleId] = useState<string | null>(null);

  // Pending action transitions
  const [isPending, startTransition] = useTransition();
  const [activeActionId, setActiveActionId] = useState<string | null>(null);

  // Optimistic client overlays (0ms feedback without useEffect prop sync)
  const [dismissedFriendRequestIds, setDismissedFriendRequestIds] = useState<
    Set<string>
  >(() => new Set());
  const [dismissedCircleRequestIds, setDismissedCircleRequestIds] = useState<
    Set<string>
  >(() => new Set());
  const [removedMemberIds, setRemovedMemberIds] = useState<Set<string>>(
    () => new Set()
  );

  const visibleIncomingFriendRequests = useMemo(
    () =>
      initialIncomingFriendRequests.filter(
        (req) => !dismissedFriendRequestIds.has(req.friendshipId)
      ),
    [initialIncomingFriendRequests, dismissedFriendRequestIds]
  );

  const visibleIncomingCircleRequests = useMemo(
    () =>
      initialIncomingCircleRequests.filter(
        (req) => !dismissedCircleRequestIds.has(req.membershipId)
      ),
    [initialIncomingCircleRequests, dismissedCircleRequestIds]
  );

  const approvedCircles = useMemo(
    () => initialCircles.filter((c) => c.status === "approved"),
    [initialCircles]
  );
  const pendingCircles = useMemo(
    () => initialCircles.filter((c) => c.status === "pending"),
    [initialCircles]
  );

  const totalPendingRequests =
    visibleIncomingFriendRequests.length + visibleIncomingCircleRequests.length;

  // Debounced search effect (asynchronous callback updates only)
  useEffect(() => {
    if (activeTab !== "search") return;

    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      return;
    }

    const timer = setTimeout(async () => {
      const res = await searchSocial(trimmed);
      if (res.success && res.data) {
        setSearchResults(res.data);
      }
      setIsSearching(false);
      setHasSearched(true);
    }, 280);

    return () => clearTimeout(timer);
  }, [searchQuery, activeTab]);

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    if (value.trim().length >= 2) {
      setIsSearching(true);
    } else {
      setIsSearching(false);
      setHasSearched(false);
    }
  };

  const handleClearSearch = () => {
    setSearchQuery("");
    setSearchResults({ profiles: [], circles: [] });
    setHasSearched(false);
    setIsSearching(false);
  };

  const isQueryActive = searchQuery.trim().length >= 2;
  const displayedProfiles = isQueryActive ? searchResults.profiles : [];
  const displayedCircles = isQueryActive ? searchResults.circles : [];

  const showFeedback = (tone: "success" | "error", text: string) => {
    setActionFeedback({ tone, text });
    setTimeout(() => {
      setActionFeedback((prev) => (prev?.text === text ? null : prev));
    }, 4000);
  };

  const handleShareInvite = async () => {
    const res = await shareViaNativeApi({
      title: "Join me on ShareDrobe",
      text: "Join my sharing circle on ShareDrobe so we can swap & borrow closets! ✨",
      url: "/sharedrobe",
    });
    if (res.shared) {
      showFeedback("success", res.message);
    } else if (res.message !== "Share cancelled.") {
      showFeedback("error", res.message);
    }
  };

  // Actions
  const handleRespondFriend = (
    friendshipId: string,
    action: "accept" | "decline"
  ) => {
    setDismissedFriendRequestIds((prev) => {
      const next = new Set(prev);
      next.add(friendshipId);
      return next;
    });
    const rollback = () => {
      setDismissedFriendRequestIds((prev) => {
        const next = new Set(prev);
        next.delete(friendshipId);
        return next;
      });
    };

    setActiveActionId(friendshipId);
    startTransition(async () => {
      try {
        const res = await respondToFriendRequest(friendshipId, action);
        setActiveActionId(null);
        if (res.success) {
          if (action === "accept") {
            setSearchResults((prev) => ({
              ...prev,
              profiles: prev.profiles.map((p) =>
                p.friendshipId === friendshipId
                  ? { ...p, friendshipStatus: "accepted" }
                  : p
              ),
            }));
          }
          showFeedback("success", res.message);
          router.refresh();
        } else {
          rollback();
          showFeedback("error", res.error);
        }
      } catch {
        setActiveActionId(null);
        rollback();
        showFeedback("error", "Failed to respond to friend request.");
      }
    });
  };

  const handleRespondCircleMember = (
    membershipId: string,
    decision: "approve" | "reject"
  ) => {
    setDismissedCircleRequestIds((prev) => {
      const next = new Set(prev);
      next.add(membershipId);
      return next;
    });
    const rollback = () => {
      setDismissedCircleRequestIds((prev) => {
        const next = new Set(prev);
        next.delete(membershipId);
        return next;
      });
    };

    setActiveActionId(membershipId);
    startTransition(async () => {
      try {
        const res = await respondToCircleMemberRequest(membershipId, decision);
        setActiveActionId(null);
        if (res.success) {
          showFeedback("success", res.message);
          router.refresh();
        } else {
          rollback();
          showFeedback("error", res.error);
        }
      } catch {
        setActiveActionId(null);
        rollback();
        showFeedback("error", "Failed to respond to circle request.");
      }
    });
  };

  const handleSendFriendRequest = (profileId: string) => {
    setActiveActionId(profileId);
    startTransition(async () => {
      const res = await sendFriendRequest(profileId);
      setActiveActionId(null);
      if (res.success) {
        showFeedback(
          "success",
          res.notificationSent
            ? `${res.message} Notification email sent.`
            : res.message
        );
        setSearchResults((prev) => ({
          ...prev,
          profiles: prev.profiles.map((p) =>
            p.id === profileId
              ? { ...p, friendshipStatus: "pending_sent" }
              : p
          ),
        }));
        router.refresh();
      } else {
        showFeedback("error", res.error);
      }
    });
  };

  const handleRequestJoinCircle = (circleId: string) => {
    setActiveActionId(circleId);
    startTransition(async () => {
      const res = await requestJoinCircle(circleId);
      setActiveActionId(null);
      if (res.success) {
        showFeedback(
          "success",
          res.notificationSent
            ? `${res.message} Admin notified by email.`
            : res.message
        );
        setSearchResults((prev) => ({
          ...prev,
          circles: prev.circles.map((c) =>
            c.id === circleId ? { ...c, membershipStatus: "pending" } : c
          ),
        }));
        router.refresh();
      } else {
        showFeedback("error", res.error);
      }
    });
  };

  const handleRemoveCircleMember = (
    circleId: string,
    membershipId: string,
    memberName: string
  ) => {
    setRemovedMemberIds((prev) => {
      const next = new Set(prev);
      next.add(membershipId);
      return next;
    });
    const rollback = () => {
      setRemovedMemberIds((prev) => {
        const next = new Set(prev);
        next.delete(membershipId);
        return next;
      });
    };

    setActiveActionId(membershipId);
    startTransition(async () => {
      try {
        const res = await removeCircleMember(circleId, membershipId);
        setActiveActionId(null);
        if (res.success) {
          showFeedback(
            "success",
            `${memberName} was removed from the circle.`
          );
          router.refresh();
        } else {
          rollback();
          showFeedback("error", res.error);
        }
      } catch {
        setActiveActionId(null);
        rollback();
        showFeedback("error", "Failed to remove member from circle.");
      }
    });
  };

  const handleLeaveCircle = (circleId: string, circleName: string) => {
    setActiveActionId(`leave-${circleId}`);
    startTransition(async () => {
      const res = await leaveCircle(circleId);
      setActiveActionId(null);
      if (res.success) {
        showFeedback("success", `You have left "${circleName}".`);
        if (expandedCircleId === circleId) {
          setExpandedCircleId(null);
        }
        router.refresh();
      } else {
        showFeedback("error", res.error);
      }
    });
  };

  return (
    <div className="flex min-h-dvh flex-col items-center bg-sd-subtle sm:py-6">
      {/* Responsive App Shell: Full-width on mobile devices, centered card on desktops */}
      <main className="relative flex w-full max-w-md flex-1 flex-col justify-between bg-sd-canvas sm:rounded-[36px] sm:border sm:border-sd-border sm:shadow-[0_24px_80px_-20px_rgb(var(--sd-shadow-rgb)/0.18)]">
        <div className="flex-1 px-4 pt-4 pb-8 sm:px-5 sm:pt-5">
          {/* Editorial Screen Header */}
          <ScreenHeader
            meta="Shared Circles"
            title="ShareDrobe"
            action={
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(true)}
                className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sd-primary text-sd-primary-fg shadow-card transition hover:bg-sd-primary-hover active:scale-95"
                title="Create new circle"
                aria-label="Create new circle"
              >
                <Plus className="h-5 w-5 stroke-[2.5]" />
              </button>
            }
          />

          {/* Inline Feedback Banner */}
          {actionFeedback && (
            <div
              role={actionFeedback.tone === "error" ? "alert" : "status"}
              className={cn(
                "mt-3.5 flex items-center gap-2.5 rounded-2xl border p-3.5 text-xs font-semibold shadow-card animate-in fade-in duration-200",
                actionFeedback.tone === "success"
                  ? "border-sage/30 bg-sage-soft text-ink"
                  : "border-coral/30 bg-coral-soft text-coral"
              )}
            >
              {actionFeedback.tone === "success" ? (
                <Check className="h-4 w-4 shrink-0 text-sage" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 text-coral" />
              )}
              <span>{actionFeedback.text}</span>
            </div>
          )}

          {/* PROMINENT PENDING REQUESTS SECTION */}
          {totalPendingRequests > 0 && (
            <section
              aria-label="Pending Requests"
              className="mt-4 rounded-[24px] border border-accent/25 bg-accent-soft/75 p-4 text-ink shadow-card"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 min-w-[24px] items-center justify-center rounded-lg bg-ink px-1.5 font-mono text-[10px] font-bold text-white">
                    {totalPendingRequests}
                  </span>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-ink">
                    Pending Action Requests
                  </h3>
                </div>
                <span className="font-mono text-[10px] font-bold text-accent">
                  Requires Response
                </span>
              </div>

              <div className="mt-3 space-y-2.5">
                {/* Incoming Friend Requests */}
                {visibleIncomingFriendRequests.map((req) => (
                  <div
                    key={req.friendshipId}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-hairline bg-surface p-3 shadow-card"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink text-[11px] font-bold text-white uppercase">
                        {req.fullName.slice(0, 2) || "FR"}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-ink">
                          {req.fullName}
                        </p>
                        <p className="truncate text-[10px] text-ink-muted">
                          Friend Request • {req.email}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={
                          isPending && activeActionId === req.friendshipId
                        }
                        onClick={() =>
                          handleRespondFriend(req.friendshipId, "accept")
                        }
                        className="flex min-h-[44px] items-center gap-1 rounded-xl bg-ink px-3 text-[11px] font-bold text-white shadow-card transition hover:bg-ink-hover active:scale-95 disabled:opacity-50"
                        title="Accept friend request"
                      >
                        {isPending && activeActionId === req.friendshipId ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Check className="h-3.5 w-3.5 stroke-[3]" />
                        )}
                        <span>Accept</span>
                      </button>
                      <button
                        type="button"
                        disabled={
                          isPending && activeActionId === req.friendshipId
                        }
                        onClick={() =>
                          handleRespondFriend(req.friendshipId, "decline")
                        }
                        className="flex h-11 w-11 items-center justify-center rounded-xl border border-hairline bg-surface-subtle text-ink-muted transition hover:border-coral/40 hover:bg-coral-soft hover:text-coral active:scale-95 disabled:opacity-50"
                        title="Decline friend request"
                        aria-label={`Decline friend request from ${req.fullName}`}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}

                {/* Incoming Circle Member Requests (Admin approval) */}
                {visibleIncomingCircleRequests.map((req) => (
                  <div
                    key={req.membershipId}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-hairline bg-surface p-3 shadow-card"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent text-[11px] font-bold text-white uppercase">
                        {req.fullName.slice(0, 2) || "CM"}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-ink">
                          {req.fullName}
                        </p>
                        <p className="truncate text-[10px] text-ink-muted">
                          Wants to join{" "}
                          <strong className="text-ink">{req.circleName}</strong>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={
                          isPending && activeActionId === req.membershipId
                        }
                        onClick={() =>
                          handleRespondCircleMember(req.membershipId, "approve")
                        }
                        className="flex min-h-[44px] items-center gap-1 rounded-xl bg-ink px-3 text-[11px] font-bold text-white shadow-card transition hover:bg-ink-hover active:scale-95 disabled:opacity-50"
                        title="Approve member to circle"
                      >
                        {isPending && activeActionId === req.membershipId ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Check className="h-3.5 w-3.5 stroke-[3]" />
                        )}
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        disabled={
                          isPending && activeActionId === req.membershipId
                        }
                        onClick={() =>
                          handleRespondCircleMember(req.membershipId, "reject")
                        }
                        className="flex h-11 w-11 items-center justify-center rounded-xl border border-hairline bg-surface-subtle text-ink-muted transition hover:border-coral/40 hover:bg-coral-soft hover:text-coral active:scale-95 disabled:opacity-50"
                        title="Decline member request"
                        aria-label={`Decline join request from ${req.fullName}`}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Tabbed Segmented Switcher: 'My Circles' | 'My Friends' | 'Search' */}
          <div className="mt-4 flex rounded-2xl border border-hairline bg-surface-subtle p-1 gap-1">
            <button
              type="button"
              onClick={() => setActiveTab("circles")}
              className={cn(
                "flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold tracking-tight transition",
                activeTab === "circles"
                  ? "bg-ink text-white shadow-card"
                  : "text-ink-muted hover:text-ink"
              )}
            >
              <FolderArchive className="h-3.5 w-3.5 shrink-0" />
              <span>My Circles</span>
              {approvedCircles.length > 0 && (
                <span
                  className={cn(
                    "rounded-md px-1.5 py-0.5 font-mono text-[9px] font-bold",
                    activeTab === "circles"
                      ? "bg-white/20 text-white"
                      : "bg-surface text-ink"
                  )}
                >
                  {approvedCircles.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("friends")}
              className={cn(
                "flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold tracking-tight transition",
                activeTab === "friends"
                  ? "bg-ink text-white shadow-card"
                  : "text-ink-muted hover:text-ink"
              )}
            >
              <Users className="h-3.5 w-3.5 shrink-0" />
              <span>My Friends</span>
              {initialFriends.length > 0 && (
                <span
                  className={cn(
                    "rounded-md px-1.5 py-0.5 font-mono text-[9px] font-bold",
                    activeTab === "friends"
                      ? "bg-white/20 text-white"
                      : "bg-surface text-ink"
                  )}
                >
                  {initialFriends.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("search")}
              className={cn(
                "flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold tracking-tight transition",
                activeTab === "search"
                  ? "bg-ink text-white shadow-card"
                  : "text-ink-muted hover:text-ink"
              )}
            >
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span>Search</span>
            </button>
          </div>

          {/* TAB 1: MY CIRCLES */}
          {activeTab === "circles" && (
            <div className="mt-4 flex-1 space-y-3">
              <div className="flex items-center justify-between px-1">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                  ACTIVE CIRCLES ({approvedCircles.length})
                </span>
              </div>

              {/* Approved circles list */}
              {approvedCircles.length === 0 && pendingCircles.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-[24px] border border-dashed border-hairline-strong bg-surface p-8 text-center shadow-card">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent shadow-card">
                    <FolderArchive className="h-6 w-6" />
                  </div>
                  <h3 className="mt-3 font-display text-base font-bold text-ink">
                    No sharing circles yet
                  </h3>
                  <p className="mt-1 text-xs text-ink-muted max-w-xs">
                    Create a circle for roommates, clubs, or friends to share
                    and lend wardrobes together.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsCreateModalOpen(true)}
                    className="mt-4 flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-ink px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-editorial transition hover:bg-ink-hover active:scale-95"
                  >
                    <Plus size={14} /> Create a Circle
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {approvedCircles.map((circle, circleIdx) => {
                    const isExpanded = expandedCircleId === circle.id;
                    const rawMembers = circle.members || [];
                    const circleMembers = rawMembers.filter(
                      (m) => !removedMemberIds.has(m.membershipId)
                    );
                    const removedInCircleCount =
                      rawMembers.length - circleMembers.length;
                    const effectiveMemberCount =
                      circleMembers.length > 0
                        ? circleMembers.length
                        : Math.max(
                            1,
                            circle.memberCount - removedInCircleCount
                          );
                    const circleItems = circle.items || [];
                    const isCircleAdmin = circle.role === "admin";
                    const visibleMembers = circleMembers.slice(0, 3);
                    const overflowMembers = Math.max(
                      0,
                      effectiveMemberCount - visibleMembers.length
                    );
                    const previewItems = circleItems.slice(0, 3);
                    const overflowItems = Math.max(
                      0,
                      circleItems.length - previewItems.length
                    );

                    return (
                      <div
                        key={circle.id}
                        className="group overflow-hidden rounded-[24px] border border-hairline bg-surface shadow-card transition hover:border-accent/50 hover:shadow-editorial"
                      >
                        <Link
                          href={`/sharedrobe/${circle.id}`}
                          prefetch={true}
                          className="w-full flex items-center justify-between p-4 text-left"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-sd-border bg-sd-subtle text-sd-ink transition group-hover:bg-sd-primary group-hover:text-sd-primary-fg">
                              <FolderArchive className="h-5 w-5" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <h4 className="font-display text-base font-bold text-sd-ink truncate">
                                  {circle.name}
                                </h4>
                                {isCircleAdmin && (
                                  <span className="inline-flex items-center gap-0.5 rounded-md border border-sd-accent/25 bg-sd-accent-soft px-1.5 py-0.5 font-mono text-[9px] font-bold text-sd-accent-fg">
                                    <Shield size={9} /> ADMIN
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 text-xs text-ink-muted truncate">
                                {circle.description ||
                                  `${circle.sharedItemCount} shared ${
                                    circle.sharedItemCount === 1
                                      ? "look"
                                      : "looks"
                                  } • ${effectiveMemberCount} ${
                                    effectiveMemberCount === 1
                                      ? "member"
                                      : "members"
                                  }`}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0 ml-2">
                            <ChevronRight className="h-4 w-4 text-ink-muted transition duration-200 group-hover:translate-x-0.5 group-hover:text-ink" />
                          </div>
                        </Link>

                        {/* Compact Member Avatar Bar + Circle Item Preview Strip + Footer Actions */}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline/70 bg-surface-subtle/35 px-4 py-2.5">
                          {/* Compact Member Avatar Bar + Item Preview Strip */}
                          <div className="flex items-center gap-2 min-w-0">
                            {visibleMembers.length > 0 && (
                              <div className="flex items-center -space-x-1.5 shrink-0">
                                {visibleMembers.map((m) => (
                                  <span
                                    key={m.membershipId}
                                    title={m.fullName}
                                    className={cn(
                                      "inline-flex h-7 w-7 items-center justify-center rounded-full border-2 border-surface text-[9px] font-extrabold uppercase",
                                      m.isCurrentUser
                                        ? "bg-sd-primary text-sd-primary-fg"
                                        : "bg-sd-accent-soft text-sd-accent-fg"
                                    )}
                                  >
                                    {(
                                      m.fullName.trim()[0] ||
                                      m.email.trim()[0] ||
                                      "M"
                                    ).toUpperCase()}
                                  </span>
                                ))}
                                {overflowMembers > 0 && (
                                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border-2 border-surface bg-surface-subtle font-mono text-[9px] font-bold text-ink-secondary">
                                    +{overflowMembers}
                                  </span>
                                )}
                              </div>
                            )}

                            {previewItems.length > 0 && (
                              <div
                                className="flex items-center gap-1"
                                aria-label="Circle item previews"
                              >
                                {previewItems.map((preview) => (
                                  <div
                                    key={preview.id}
                                    className="relative h-8 w-8 overflow-hidden rounded-lg border border-hairline bg-surface-subtle"
                                    title={preview.title}
                                  >
                                    <GarmentImage
                                      src={preview.image_url}
                                      alt={preview.title}
                                      variant="avatar"
                                      priority={circleIdx < 2}
                                    />
                                  </div>
                                ))}
                                {overflowItems > 0 && (
                                  <span className="inline-flex h-8 items-center justify-center rounded-lg border border-hairline bg-surface px-1.5 font-mono text-[9px] font-bold text-ink-muted">
                                    +{overflowItems}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Member Accordion Toggle + Direct Closet Link */}
                          <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedCircleId(isExpanded ? null : circle.id)
                              }
                              aria-expanded={isExpanded}
                              className={cn(
                                "inline-flex min-h-[36px] items-center gap-1 rounded-xl border px-2.5 py-1.5 font-mono text-[10px] font-bold transition active:scale-95",
                                isExpanded
                                  ? "border-ink bg-ink/10 text-ink"
                                  : "border-hairline bg-surface text-ink-secondary shadow-card hover:border-ink hover:text-ink"
                              )}
                            >
                              <Users size={11} className="shrink-0 text-accent" />
                              <span>
                                Members (
                                {circleMembers.length || circle.memberCount})
                              </span>
                            </button>

                            <Link
                              href={`/sharedrobe/${circle.id}`}
                              prefetch={true}
                              className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-sd-primary px-3 py-1.5 text-[11px] font-bold text-sd-primary-fg shadow-card transition hover:bg-sd-primary-hover active:scale-95"
                            >
                              <span>Open →</span>
                            </Link>
                          </div>
                        </div>

                        {/* Expandable Circle Member Avatars & Role Controls */}
                        {isExpanded && (
                          <div className="border-t border-hairline bg-surface-subtle/60 p-4 animate-in fade-in duration-150">
                            {/* Circle Member Management Bar */}
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5 pb-3 border-b border-hairline">
                              <div className="flex items-center gap-1.5">
                                <Users size={13} className="text-accent" />
                                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                                  CIRCLE MEMBERS (
                                  {circleMembers.length || circle.memberCount})
                                </span>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                {isCircleAdmin ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setAddFriendsModalCircle(circle)
                                    }
                                    className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-hairline bg-surface px-3 text-[11px] font-bold text-ink shadow-card transition hover:border-ink active:scale-95"
                                  >
                                    <UserPlus size={12} strokeWidth={2.5} />
                                    <span>+ Add Friends</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={
                                      isPending &&
                                      activeActionId === `leave-${circle.id}`
                                    }
                                    onClick={() =>
                                      handleLeaveCircle(circle.id, circle.name)
                                    }
                                    className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-coral/30 bg-coral-soft px-3 text-[11px] font-bold text-coral shadow-card transition hover:bg-coral/15 active:scale-95 disabled:opacity-50"
                                  >
                                    {isPending &&
                                    activeActionId === `leave-${circle.id}` ? (
                                      <Loader2
                                        size={12}
                                        className="animate-spin"
                                      />
                                    ) : (
                                      <LogOut size={12} strokeWidth={2.5} />
                                    )}
                                    <span>Leave Circle</span>
                                  </button>
                                )}

                                <Link
                                  href={`/sharedrobe/${circle.id}`}
                                  prefetch={true}
                                  className="flex min-h-[44px] items-center gap-1 rounded-xl bg-ink px-3.5 text-[11px] font-bold text-white shadow-card transition hover:bg-ink-hover active:scale-95"
                                >
                                  <span>Enter Circle Closet →</span>
                                </Link>
                              </div>
                            </div>

                            {/* Member Profiles / Avatars */}
                            <div className="flex flex-wrap items-start gap-3 py-1">
                              {circleMembers.map((member) => {
                                const initial = (
                                  member.fullName.trim()[0] ||
                                  member.email.trim()[0] ||
                                  "M"
                                ).toUpperCase();
                                const firstName = member.isCurrentUser
                                  ? "You"
                                  : member.fullName.split(" ")[0] || "Member";
                                const canRemoveMember =
                                  isCircleAdmin && !member.isCurrentUser;

                                return (
                                  <div
                                    key={member.membershipId}
                                    className="flex flex-col items-center text-center min-w-[60px]"
                                  >
                                    <div className="relative">
                                      <div
                                        className={cn(
                                          "flex h-11 w-11 items-center justify-center rounded-full border text-xs font-extrabold uppercase shadow-card",
                                          member.isCurrentUser
                                            ? "border-ink bg-ink text-white"
                                            : "border-hairline-strong bg-surface text-ink"
                                        )}
                                        title={`${member.fullName} (${member.email})`}
                                      >
                                        {initial}
                                      </div>

                                      {member.role === "admin" && (
                                        <span
                                          className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full border border-surface bg-accent text-white shadow-card"
                                          title="Circle Admin"
                                        >
                                          <Shield size={8} />
                                        </span>
                                      )}
                                    </div>

                                    <span className="mt-1.5 max-w-[72px] truncate text-[11px] font-bold text-ink">
                                      {firstName}
                                    </span>

                                    {canRemoveMember && (
                                      <button
                                        type="button"
                                        disabled={
                                          isPending &&
                                          activeActionId === member.membershipId
                                        }
                                        onClick={() =>
                                          handleRemoveCircleMember(
                                            circle.id,
                                            member.membershipId,
                                            member.fullName
                                          )
                                        }
                                        className="mt-1 inline-flex min-h-[28px] items-center gap-1 rounded-full border border-coral/30 bg-coral-soft px-2 py-0.5 font-mono text-[9px] font-bold text-coral transition hover:bg-coral/15 active:scale-95 disabled:opacity-50"
                                        title={`Remove ${member.fullName} from circle`}
                                      >
                                        {isPending &&
                                        activeActionId ===
                                          member.membershipId ? (
                                          <Loader2
                                            size={9}
                                            className="animate-spin"
                                          />
                                        ) : (
                                          <UserMinus size={9} />
                                        )}
                                        <span>Remove</span>
                                      </button>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {/* Pending Circles Requested By User */}
                  {pendingCircles.length > 0 && (
                    <div className="pt-2">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted px-1">
                        PENDING CIRCLE REQUESTS ({pendingCircles.length})
                      </span>
                      <div className="mt-2 space-y-2">
                        {pendingCircles.map((circle) => (
                          <div
                            key={circle.id}
                            className="flex items-center justify-between rounded-2xl border border-dashed border-hairline-strong bg-surface/80 p-3.5"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <Clock className="h-4 w-4 shrink-0 text-ink-muted" />
                              <div className="min-w-0">
                                <p className="truncate text-xs font-bold text-ink">
                                  {circle.name}
                                </p>
                                <p className="truncate text-[10px] text-ink-muted">
                                  Request sent • Awaiting Admin approval
                                </p>
                              </div>
                            </div>
                            <span className="shrink-0 font-mono text-[10px] rounded-lg bg-surface-subtle px-2.5 py-1 font-semibold text-ink-muted">
                              Pending
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: MY FRIENDS */}
          {activeTab === "friends" && (
            <div className="mt-4 flex-1 space-y-3">
              <div className="flex items-center justify-between gap-2 px-1">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted truncate">
                  CONNECTED FRIENDS ({initialFriends.length})
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleShareInvite}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-hairline bg-surface px-2.5 font-mono text-[10px] font-bold text-ink shadow-card transition hover:border-accent hover:text-accent active:scale-95"
                    title="Share ShareDrobe invite link"
                  >
                    <Share2 size={12} strokeWidth={2.5} className="text-accent" />
                    <span>Share Invite</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("search")}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-xl px-2 font-mono text-[10px] font-bold text-ink transition hover:bg-accent-soft hover:text-accent"
                  >
                    <UserPlus size={12} strokeWidth={2.5} /> Add Friends
                  </button>
                </div>
              </div>

              {initialFriends.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-[24px] border border-dashed border-hairline-strong bg-surface p-8 text-center shadow-card">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent shadow-card">
                    <Users className="h-6 w-6" />
                  </div>
                  <h3 className="mt-3 font-display text-base font-bold text-ink">
                    No friends connected yet
                  </h3>
                  <p className="mt-1 text-xs text-ink-muted max-w-xs">
                    Connect with friends to share closet collections and invite
                    each other to circles.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab("search")}
                    className="mt-4 flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-ink px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-editorial transition hover:bg-ink-hover active:scale-95"
                  >
                    <Search size={14} /> Find & Add Friends
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {initialFriends.map((friend) => (
                    <div
                      key={friend.friendshipId}
                      className="flex items-center justify-between rounded-[22px] border border-hairline bg-surface p-3.5 shadow-card"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-white font-bold text-xs uppercase shadow-card">
                          {friend.fullName.slice(0, 2) || "FR"}
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-sm font-bold text-ink truncate">
                            {friend.fullName}
                          </h4>
                          <p className="text-[11px] text-ink-muted truncate">
                            {friend.email}
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-lg border border-sage/30 bg-sage-soft px-2.5 py-1 text-[10px] font-bold text-sage shrink-0">
                        <UserCheck size={11} /> Connected
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Outgoing pending friend requests */}
              {initialOutgoingFriendRequests.length > 0 && (
                <div className="pt-3">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted px-1">
                    SENT FRIEND REQUESTS ({initialOutgoingFriendRequests.length})
                  </span>
                  <div className="mt-2 space-y-2">
                    {initialOutgoingFriendRequests.map((out) => (
                      <div
                        key={out.friendshipId}
                        className="flex items-center justify-between rounded-2xl border border-dashed border-hairline-strong bg-surface/80 p-3"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Clock className="h-4 w-4 text-ink-muted shrink-0" />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-ink">
                              {out.fullName}
                            </p>
                            <p className="truncate text-[10px] text-ink-muted">
                              Request sent to {out.email}
                            </p>
                          </div>
                        </div>
                        <span className="font-mono text-[10px] font-semibold text-ink-muted shrink-0">
                          Pending
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: REAL-TIME FUZZY SEARCH */}
          {activeTab === "search" && (
            <div className="mt-4 flex-1 space-y-3.5">
              {/* Search Input Bar */}
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder="Search people by name/email or circles..."
                  aria-label="Search people or circles"
                  className="min-h-[44px] w-full rounded-2xl border border-hairline-strong bg-surface py-2.5 pl-10 pr-10 text-sm font-medium text-ink shadow-card placeholder:text-ink-muted/70 focus:border-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/20"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-ink-muted hover:text-ink"
                  >
                    <X className="h-4 w-4" />
                  </button>
                ) : isSearching ? (
                  <div className="absolute right-3.5 top-1/2 -translate-y-1/2">
                    <Loader2 className="h-4 w-4 animate-spin text-accent" />
                  </div>
                ) : null}
              </div>

              {/* Filter Pills */}
              <div className="flex items-center gap-2">
                {(["all", "people", "circles"] as const).map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setSearchFilter(filter)}
                    className={cn(
                      "min-h-[44px] rounded-xl px-4 py-1.5 text-xs font-bold uppercase tracking-wider transition",
                      searchFilter === filter
                        ? "bg-ink text-white shadow-card"
                        : "border border-hairline bg-surface text-ink-muted hover:text-ink"
                    )}
                  >
                    {filter}
                  </button>
                ))}
              </div>

              {/* Loading state indicator */}
              {isSearching && (
                <div className="flex items-center justify-center py-8 text-ink-muted">
                  <Loader2 className="h-5 w-5 animate-spin text-accent mr-2" />
                  <span className="text-xs font-medium">
                    Searching ShareDrobe...
                  </span>
                </div>
              )}

              {/* Initial empty state (before typing) */}
              {!searchQuery.trim() && !isSearching && (
                <div className="flex flex-col items-center justify-center rounded-[24px] border border-dashed border-hairline-strong bg-surface p-8 text-center shadow-card">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent-soft text-accent shadow-card">
                    <Search className="h-5 w-5" />
                  </div>
                  <h4 className="mt-3 font-display text-sm font-bold text-ink">
                    Find Friends & Circles
                  </h4>
                  <p className="mt-1 text-xs text-ink-muted max-w-xs">
                    Type at least 2 characters to search for fellow fashion
                    lovers or public community sharing groups.
                  </p>
                </div>
              )}

              {/* No users / circles found empty state */}
              {hasSearched &&
                !isSearching &&
                displayedProfiles.length === 0 &&
                displayedCircles.length === 0 && (
                  <div className="flex flex-col items-center justify-center rounded-[24px] border border-dashed border-hairline-strong bg-surface p-8 text-center shadow-card">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-surface-subtle text-ink-muted shadow-card">
                      <AlertCircle className="h-5 w-5" />
                    </div>
                    <h4 className="mt-3 font-display text-sm font-bold text-ink">
                      No results found
                    </h4>
                    <p className="mt-1 text-xs text-ink-muted max-w-xs">
                      No members or circles matched &ldquo;{searchQuery}&rdquo;.
                      Check spelling or create your own circle above.
                    </p>
                  </div>
                )}

              {/* SEARCH RESULTS */}
              {!isSearching && (
                <div className="space-y-4">
                  {/* Profiles Results */}
                  {(searchFilter === "all" || searchFilter === "people") &&
                    displayedProfiles.length > 0 && (
                      <div className="space-y-2.5">
                        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted px-1">
                          PEOPLE ({displayedProfiles.length})
                        </span>
                        {displayedProfiles.map((profile) => (
                          <div
                            key={profile.id}
                            className="flex items-center justify-between gap-2 rounded-[22px] border border-hairline bg-surface p-3.5 shadow-card"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink text-white text-xs font-bold uppercase">
                                {profile.fullName.slice(0, 2) || "MB"}
                              </div>
                              <div className="min-w-0">
                                <h5 className="text-xs font-bold text-ink truncate">
                                  {profile.fullName}
                                </h5>
                                <p className="text-[11px] text-ink-muted truncate">
                                  {profile.email}
                                </p>
                              </div>
                            </div>

                            <div className="shrink-0 ml-2">
                              {profile.friendshipStatus === "accepted" ? (
                                <span className="inline-flex items-center gap-1 rounded-lg border border-sage/30 bg-sage-soft px-2.5 py-1.5 text-[10px] font-bold text-sage">
                                  <UserCheck size={12} /> Friends
                                </span>
                              ) : profile.friendshipStatus === "pending_sent" ? (
                                <span className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-surface-subtle px-2.5 py-1.5 font-mono text-[10px] font-semibold text-ink-muted">
                                  <Clock size={12} /> Requested
                                </span>
                              ) : profile.friendshipStatus ===
                                "pending_received" ? (
                                <button
                                  type="button"
                                  disabled={isPending}
                                  onClick={() =>
                                    profile.friendshipId &&
                                    handleRespondFriend(
                                      profile.friendshipId,
                                      "accept"
                                    )
                                  }
                                  className="flex min-h-[44px] items-center gap-1 rounded-xl bg-ink px-3.5 text-[11px] font-bold text-white shadow-card hover:bg-ink-hover active:scale-95 transition"
                                >
                                  <Check size={12} /> Accept Request
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={
                                    isPending && activeActionId === profile.id
                                  }
                                  onClick={() =>
                                    handleSendFriendRequest(profile.id)
                                  }
                                  className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-ink px-3.5 text-[11px] font-bold text-white shadow-card hover:bg-ink-hover active:scale-95 transition disabled:opacity-50"
                                >
                                  {isPending && activeActionId === profile.id ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <UserPlus size={12} />
                                  )}
                                  <span>Add Friend</span>
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                  {/* Circles Results */}
                  {(searchFilter === "all" || searchFilter === "circles") &&
                    displayedCircles.length > 0 && (
                      <div className="space-y-2.5">
                        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted px-1">
                          CIRCLES ({displayedCircles.length})
                        </span>
                        {displayedCircles.map((circle) => (
                          <div
                            key={circle.id}
                            className="flex items-center justify-between gap-2 rounded-[22px] border border-hairline bg-surface p-3.5 shadow-card"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-hairline bg-surface-subtle text-ink">
                                <FolderArchive className="h-4 w-4" />
                              </div>
                              <div className="min-w-0">
                                <h5 className="text-xs font-bold text-ink truncate">
                                  {circle.name}
                                </h5>
                                <p className="text-[11px] text-ink-muted truncate">
                                  {circle.description ||
                                    `${circle.memberCount} members`}
                                </p>
                              </div>
                            </div>

                            <div className="shrink-0 ml-2">
                              {circle.membershipStatus === "approved" ? (
                                <span className="inline-flex items-center gap-1 rounded-lg border border-sage/30 bg-sage-soft px-2.5 py-1.5 text-[10px] font-bold text-sage">
                                  <Check size={12} /> Member
                                </span>
                              ) : circle.membershipStatus === "pending" ? (
                                <span className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-surface-subtle px-2.5 py-1.5 font-mono text-[10px] font-semibold text-ink-muted">
                                  <Clock size={12} /> Pending
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  disabled={
                                    isPending && activeActionId === circle.id
                                  }
                                  onClick={() =>
                                    handleRequestJoinCircle(circle.id)
                                  }
                                  className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-ink px-3.5 text-[11px] font-bold text-white shadow-card hover:bg-ink-hover active:scale-95 transition disabled:opacity-50"
                                >
                                  {isPending && activeActionId === circle.id ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <Plus size={12} strokeWidth={2.5} />
                                  )}
                                  <span>Join Circle</span>
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Persistent Bottom Nav Docked as Part of the Screen */}
        <BottomNav pendingBadgeCount={totalPendingRequests} />
      </main>

      {/* Create Circle Modal */}
      {isCreateModalOpen && (
        <CreateCircleModal
          isOpen={isCreateModalOpen}
          friends={initialFriends}
          onClose={() => setIsCreateModalOpen(false)}
          onSuccess={(circleName, addedCount) => {
            setIsCreateModalOpen(false);
            showFeedback(
              "success",
              addedCount && addedCount > 0
                ? `Circle "${circleName || "New Circle"}" created with ${addedCount} ${
                    addedCount === 1 ? "friend" : "friends"
                  }! ✨`
                : `Circle "${circleName || "New circle"}" created successfully!`
            );
            router.refresh();
          }}
        />
      )}

      {/* Add Friends to Circle Modal */}
      {addFriendsModalCircle && (
        <AddFriendsToCircleModal
          circle={addFriendsModalCircle}
          friends={initialFriends}
          isOpen={Boolean(addFriendsModalCircle)}
          onClose={() => setAddFriendsModalCircle(null)}
          onSuccess={(addedCount, circleName) => {
            showFeedback(
              "success",
              `Successfully added ${addedCount} ${
                addedCount === 1 ? "friend" : "friends"
              } to "${circleName}"!`
            );
            router.refresh();
          }}
          onSwitchToSearch={() => setActiveTab("search")}
        />
      )}
    </div>
  );
}
