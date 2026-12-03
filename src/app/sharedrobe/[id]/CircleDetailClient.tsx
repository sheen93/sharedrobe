"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Users,
  User,
  UserPlus,
  Shield,
  Sparkles,
  Check,
  X,
  Clock,
  UserMinus,
  Loader2,
  AlertCircle,
  ExternalLink,
  Shirt,
  Filter,
  Megaphone,
  Siren,
  Activity,
  ThumbsUp,
  ThumbsDown,
  Layers,
  LogOut,
  Settings2,
  Trophy,
  ScanLine,
  RotateCcw,
  Search,
  Heart,
  Share2,
} from "lucide-react";
import BottomNav from "@/components/BottomNav";
import AddFriendsToCircleModal from "@/components/AddFriendsToCircleModal";
import BorrowRequestModal, {
  type BorrowModalItem,
} from "@/components/BorrowRequestModal";
import QRScannerModal from "@/components/QRScannerModal";
import IconInput from "@/components/ui/IconInput";
import { shareViaNativeApi } from "@/utils/share";
import {
  approveBorrowRequest,
  rejectBorrowRequest,
  removeCircleMember,
  leaveCircle,
  resolveBorrowDrama,
  cancelBorrowRequest,
  createSosRequest,
  suggestItemForSos,
  acceptSosSuggestion,
  getUserSizes,
  toggleWishlistItem,
  getUserWishlistIds,
} from "@/app/sharedrobe/actions";
import { castOutfitVote } from "@/app/outfits/actions";
import type { OutfitVoteType } from "@/app/outfits/constants";
import type {
  CircleActivityType,
  CircleAnalyticsData,
  UserSizes,
} from "@/app/sharedrobe/constants";
import FeedControls, {
  type GridColumns,
} from "@/components/FeedControls";
import {
  type GarmentFilterState,
  DEFAULT_GARMENT_FILTERS,
  filterAndSortGarments,
} from "@/utils/garment-filters";
import { cn } from "@/utils/cn";

export interface SosSuggestionItem {
  id: string;
  sos_id: string;
  suggester_id: string;
  suggesterName: string;
  item_id: string;
  itemTitle: string;
  itemImageUrl: string;
  itemCategory: string;
  itemStatus: string;
  itemOwnerId: string;
  status: "suggested" | "accepted" | "declined";
  created_at: string;
}

export interface SosRequestItem {
  id: string;
  requester_id: string;
  requesterName: string;
  circle_id: string;
  event_description: string;
  target_date: string;
  status: "active" | "fulfilled" | "cancelled";
  created_at: string;
  suggestions: SosSuggestionItem[];
}

export interface MyAvailableGarment {
  id: string;
  title: string;
  category: string;
  image_url: string;
  status: string;
}

export interface CircleMemberProfile {
  membershipId: string;
  userId: string;
  fullName: string;
  email: string;
  role: "admin" | "member";
}

export interface CircleGarmentItem {
  id: string;
  title: string;
  category: string;
  image_url: string;
  tags: string[];
  owner_id: string;
  ownerName: string;
  ownerEmail: string;
  status: string;
  borrowed_by: string | null;
  borrowerName: string | null;
  created_at?: string;
  size?: string | null;
}

export interface CircleBorrowRequestItem {
  id: string;
  item_id: string;
  itemTitle: string;
  itemImageUrl: string;
  itemOwnerId: string;
  requester_id: string;
  requesterName: string;
  circle_id: string;
  status: string;
  duration_intent: string;
  created_at: string;
}

export interface CircleLookbookSummary {
  id: string;
  title: string;
  creatorId: string;
  creatorName: string;
  yayCount: number;
  nayCount: number;
  myVote: OutfitVoteType | null;
  items: {
    id: string;
    title: string;
    image_url: string;
    owner_id: string;
  }[];
}

export interface CircleActivityItem {
  id: string;
  circle_id: string;
  actor_id: string;
  actorName: string;
  action_type: CircleActivityType;
  target_item_id: string | null;
  targetItemTitle: string | null;
  targetItemImageUrl: string | null;
  target_outfit_id?: string | null;
  targetOutfit?: CircleLookbookSummary | null;
  message: string | null;
  created_at: string;
}

interface CircleDetailClientProps {
  circle: {
    id: string;
    name: string;
    description: string | null;
    createdBy: string;
  };
  currentUserId: string;
  currentUserRole: "admin" | "member";
  members: CircleMemberProfile[];
  items: CircleGarmentItem[];
  pendingBorrowRequests: CircleBorrowRequestItem[];
  activities: CircleActivityItem[];
  sosRequests?: SosRequestItem[];
  myAvailableItems?: MyAvailableGarment[];
  analyticsData?: CircleAnalyticsData | null;
  currentUserSizes?: UserSizes | null;
  initialWishlistIds?: string[];
}

function formatRelativeTime(isoDate: string): string {
  const date = new Date(isoDate);
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export default function CircleDetailClient({
  circle,
  currentUserId,
  currentUserRole,
  members,
  items,
  pendingBorrowRequests,
  activities,
  sosRequests = [],
  myAvailableItems = [],
  analyticsData = null,
  currentUserSizes: initialUserSizes = null,
  initialWishlistIds = [],
}: CircleDetailClientProps) {
  const router = useRouter();

  // Wishlist state for optimistic favoriting in circle views
  const [wishlistIds, setWishlistIds] = useState<Set<string>>(
    () => new Set(initialWishlistIds)
  );

  React.useEffect(() => {
    if (initialWishlistIds.length === 0) {
      getUserWishlistIds().then((res) => {
        if (res.success && res.data) {
          setWishlistIds(new Set(res.data));
        }
      });
    }
  }, [initialWishlistIds]);

  // Search state (Fuzzy title and tags search)
  const [searchQuery, setSearchQuery] = useState("");

  // User sizes state (hydrated from SSR or fetched on client)
  const [userSizes, setUserSizes] = useState<UserSizes | null>(initialUserSizes);

  React.useEffect(() => {
    if (!userSizes) {
      getUserSizes().then((res) => {
        if (res.success && res.data) {
          setUserSizes(res.data);
        }
      });
    }
  }, [userSizes]);

  // SOS state
  const [isSosModalOpen, setIsSosModalOpen] = useState(false);
  const [sosEventDescription, setSosEventDescription] = useState("");
  const [sosTargetDate, setSosTargetDate] = useState("");
  const [isSubmittingSos, setIsSubmittingSos] = useState(false);

  // Suggest Item State
  const [selectedSosForSuggest, setSelectedSosForSuggest] =
    useState<SosRequestItem | null>(null);
  const [isSuggestingItemId, setIsSuggestingItemId] = useState<string | null>(
    null
  );
  const [isAcceptingSuggestion, setIsAcceptingSuggestion] = useState<
    string | null
  >(null);

  // Circle View Tab state ('closet' | 'activity' | 'insights')
  const [activeViewTab, setActiveViewTab] = useState<
    "closet" | "activity" | "insights"
  >("closet");

  // Contextual QR Scanner for in-person handoffs
  const [isCircleScannerOpen, setIsCircleScannerOpen] = useState(false);

  // Member Drawer filter state (null = All Closets, string = specific member's userId)
  const [selectedOwnerId, setSelectedOwnerId] = useState<string | null>(null);

  // Modals state
  const [borrowModalItem, setBorrowModalItem] =
    useState<BorrowModalItem | null>(null);
  const [isAddFriendsOpen, setIsAddFriendsOpen] = useState(false);
  const [isManageMembersOpen, setIsManageMembersOpen] = useState(false);

  // Optimistic tracking for newly submitted borrow requests in this session
  const [localRequestedItemIds, setLocalRequestedItemIds] = useState<string[]>(
    []
  );

  // Track seen public_nudge drama signature so the alert banner disappears after checking once
  const publicNudgeActivities = activities.filter(
    (act) => act.action_type === "public_nudge"
  );
  const publicNudgeCount = publicNudgeActivities.length;
  const publicNudgeSignature = publicNudgeActivities
    .map((act) => act.id)
    .sort()
    .join(",");
  const dramaStorageKey = `sharedrobe_seen_drama_${circle.id}`;

  const [seenDramaSignature, setSeenDramaSignature] = useState<string | null>(
    () => {
      if (typeof window === "undefined") return null;
      try {
        return window.localStorage.getItem(dramaStorageKey);
      } catch {
        return null;
      }
    }
  );

  const markDramaFeedSeen = () => {
    if (!publicNudgeSignature) return;
    setSeenDramaSignature(publicNudgeSignature);
    try {
      window.localStorage.setItem(dramaStorageKey, publicNudgeSignature);
    } catch {
      // Ignore storage errors
    }
  };

  // Track last visited timestamp for the Activity & Drama feed so the count reflects only new notifications
  const activityStorageKey = `sharedrobe_last_seen_activity_${circle.id}`;

  const [lastSeenActivityTime, setLastSeenActivityTime] = useState<number>(() => {
    if (typeof window === "undefined") return Date.now();
    try {
      const stored = window.localStorage.getItem(activityStorageKey);
      if (stored) {
        const parsed = parseInt(stored, 10);
        if (!isNaN(parsed) && parsed > 0) return parsed;
      }
      // On initial visit to this circle, initialize to now so historical activities aren't counted as new
      const now = Date.now();
      window.localStorage.setItem(activityStorageKey, String(now));
      return now;
    } catch {
      return Date.now();
    }
  });

  const markActivityFeedSeen = () => {
    const now = Date.now();
    setLastSeenActivityTime(now);
    try {
      window.localStorage.setItem(activityStorageKey, String(now));
    } catch {
      // Ignore storage errors
    }
  };

  const handleSwitchViewTab = (tab: "closet" | "activity" | "insights") => {
    if (tab === "activity") {
      markDramaFeedSeen();
      markActivityFeedSeen();
    }
    setActiveViewTab(tab);
  };

  const hasUnseenPublicNudge =
    publicNudgeCount > 0 && seenDramaSignature !== publicNudgeSignature;

  // Count unread activities created after the user's last visit to the activity feed
  const unreadActivityCount =
    activeViewTab === "activity"
      ? 0
      : activities.filter((act) => {
          const actTime = new Date(act.created_at).getTime();
          return !isNaN(actTime) && actTime > lastSeenActivityTime;
        }).length;

  // Feedback banner
  const [feedback, setFeedback] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const [isPending, startTransition] = useTransition();
  const [activeActionId, setActiveActionId] = useState<string | null>(null);

  const showFeedback = (tone: "success" | "error", text: string) => {
    setFeedback({ tone, text });
    setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  };

  const handleToggleWishlist = async (itemId: string) => {
    const isCurrentlyWishlisted = wishlistIds.has(itemId);
    // Optimistic toggle
    setWishlistIds((prev) => {
      const next = new Set(prev);
      if (isCurrentlyWishlisted) {
        next.delete(itemId);
      } else {
        next.add(itemId);
      }
      return next;
    });

    try {
      const res = await toggleWishlistItem(itemId);
      if (!res.success) {
        // Rollback on failure
        setWishlistIds((prev) => {
          const next = new Set(prev);
          if (isCurrentlyWishlisted) {
            next.add(itemId);
          } else {
            next.delete(itemId);
          }
          return next;
        });
        showFeedback("error", res.error || "Failed to update wishlist.");
      } else {
        showFeedback(
          "success",
          res.data?.isWishlisted
            ? "Saved to wishlist! ✨"
            : "Removed from wishlist."
        );
      }
    } catch {
      // Rollback on exception
      setWishlistIds((prev) => {
        const next = new Set(prev);
        if (isCurrentlyWishlisted) {
          next.add(itemId);
        } else {
          next.delete(itemId);
        }
        return next;
      });
      showFeedback("error", "Failed to update wishlist.");
    }
  };

  const handleCreateSos = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sosEventDescription.trim().length < 3) {
      showFeedback(
        "error",
        "Please provide a valid event description (at least 3 characters)."
      );
      return;
    }
    if (!sosTargetDate) {
      showFeedback("error", "Please pick an event date.");
      return;
    }
    setIsSubmittingSos(true);
    try {
      const res = await createSosRequest(
        circle.id,
        sosEventDescription,
        sosTargetDate
      );
      if (res.success) {
        setIsSosModalOpen(false);
        setSosEventDescription("");
        setSosTargetDate("");
        showFeedback("success", res.message);
        router.refresh();
      } else {
        showFeedback("error", res.error);
      }
    } catch {
      showFeedback("error", "Failed to submit SOS request.");
    } finally {
      setIsSubmittingSos(false);
    }
  };

  const handleSuggestItem = async (itemId: string, itemTitle?: string) => {
    if (!selectedSosForSuggest) return;
    setIsSuggestingItemId(itemId);
    try {
      const res = await suggestItemForSos(selectedSosForSuggest.id, itemId);
      if (res.success) {
        setSelectedSosForSuggest(null);
        showFeedback(
          "success",
          res.message ||
            (itemTitle ? `Suggested "${itemTitle}"!` : "Garment suggested!")
        );
        router.refresh();
      } else {
        showFeedback("error", res.error);
      }
    } catch {
      showFeedback("error", "Failed to suggest garment.");
    } finally {
      setIsSuggestingItemId(null);
    }
  };

  const handleAcceptSuggestion = async (
    suggestionId: string,
    itemTitle?: string
  ) => {
    setIsAcceptingSuggestion(suggestionId);
    try {
      const res = await acceptSosSuggestion(
        suggestionId,
        "Just for the weekend"
      );
      if (res.success) {
        showFeedback(
          "success",
          res.message ||
            (itemTitle ? `Accepted "${itemTitle}"!` : "Suggestion accepted!")
        );
        router.refresh();
      } else {
        showFeedback("error", res.error);
      }
    } catch {
      showFeedback("error", "Failed to accept garment suggestion.");
    } finally {
      setIsAcceptingSuggestion(null);
    }
  };

  // Feed Controls state (2-grid / 3-grid + Comprehensive Sort & Filter)
  const [circleGridCols, setCircleGridCols] = useState<GridColumns>(2);
  const [circleFilters, setCircleFilters] =
    useState<GarmentFilterState>(DEFAULT_GARMENT_FILTERS);

  // Filtered & sorted garments by selected member drawer and comprehensive filters
  const drawerFiltered = selectedOwnerId
    ? items.filter((item) => item.owner_id === selectedOwnerId)
    : items;

  const filteredItems = filterAndSortGarments(
    drawerFiltered,
    circleFilters,
    userSizes,
    searchQuery
  );

  const selectedMember = selectedOwnerId
    ? members.find((m) => m.userId === selectedOwnerId) || null
    : null;

  // Requests targeting items owned by the current user
  const incomingOwnerRequests = pendingBorrowRequests.filter(
    (req) => req.itemOwnerId === currentUserId && req.status === "pending"
  );

  // Set of item IDs where the current user already has a pending borrow request
  const myPendingRequestedItemIds = new Set<string>([
    ...pendingBorrowRequests
      .filter(
        (req) => req.requester_id === currentUserId && req.status === "pending"
      )
      .map((req) => req.item_id),
    ...localRequestedItemIds,
  ]);

  // Count how many items each member has shared into this circle
  const memberItemCounts = items.reduce<Record<string, number>>((acc, item) => {
    acc[item.owner_id] = (acc[item.owner_id] || 0) + 1;
    return acc;
  }, {});

  const handleSelectMemberAvatar = (userId: string) => {
    setSelectedOwnerId((prev) => (prev === userId ? null : userId));
  };

  const handleRemoveMember = (member: CircleMemberProfile) => {
    setActiveActionId(member.userId);

    startTransition(async () => {
      const res = await removeCircleMember(circle.id, member.userId);
      setActiveActionId(null);

      if (res.success) {
        if (selectedOwnerId === member.userId) {
          setSelectedOwnerId(null);
        }
        showFeedback(
          "success",
          `${member.fullName} has been removed from ${circle.name}.`
        );
        router.refresh();
      } else {
        showFeedback("error", res.error);
      }
    });
  };

  const handleLeaveCircle = () => {
    setActiveActionId("leave-circle");
    startTransition(async () => {
      const res = await leaveCircle(circle.id);
      setActiveActionId(null);
      if (res.success) {
        setIsManageMembersOpen(false);
        router.push("/sharedrobe");
        router.refresh();
      } else {
        showFeedback("error", res.error);
      }
    });
  };

  const handleResolveDrama = (params: {
    itemId?: string | null;
    activityId?: string | null;
    actionKey: string;
  }) => {
    setActiveActionId(params.actionKey);
    startTransition(async () => {
      const res = await resolveBorrowDrama({
        itemId: params.itemId,
        activityId: params.activityId,
        circleId: circle.id,
      });
      setActiveActionId(null);
      if (res.success) {
        showFeedback("success", res.message);
        router.refresh();
      } else {
        showFeedback("error", res.error);
      }
    });
  };

  const handleApproveBorrow = (requestId: string) => {
    setActiveActionId(requestId);
    startTransition(async () => {
      const res = await approveBorrowRequest(requestId);
      setActiveActionId(null);
      if (res.success) {
        showFeedback("success", res.message);
        router.refresh();
      } else {
        showFeedback("error", res.error);
      }
    });
  };

  const handleRejectBorrow = (requestId: string) => {
    setActiveActionId(requestId);
    startTransition(async () => {
      const res = await rejectBorrowRequest(requestId);
      setActiveActionId(null);
      if (res.success) {
        showFeedback("success", "Borrow request declined.");
        router.refresh();
      } else {
        showFeedback("error", res.error);
      }
    });
  };

  const handleCancelBorrow = (itemId: string) => {
    const actionKey = `cancel-borrow-${itemId}`;
    setActiveActionId(actionKey);
    startTransition(async () => {
      const res = await cancelBorrowRequest({
        itemId,
        circleId: circle.id,
      });
      setActiveActionId(null);
      if (res.success) {
        setLocalRequestedItemIds((prev) =>
          prev.filter((id) => id !== itemId)
        );
        showFeedback("success", res.message);
        router.refresh();
      } else {
        showFeedback("error", res.error);
      }
    });
  };

  const handleGarmentCardClick = (item: CircleGarmentItem) => {
    router.push(`/items/${item.id}?from=/sharedrobe/${circle.id}`);
  };

  const handleVoteOnLookbook = (outfitId: string, vote: OutfitVoteType) => {
    setActiveActionId(`${outfitId}-${vote}`);
    startTransition(async () => {
      const res = await castOutfitVote(outfitId, vote);
      setActiveActionId(null);
      if (res.success) {
        showFeedback(
          "success",
          res.message ?? `Voted ${vote === "yay" ? "👍 Yay" : "👎 Nay"}!`
        );
        router.refresh();
      } else {
        showFeedback("error", res.error ?? "Could not record vote.");
      }
    });
  };

  return (
    <div className="flex min-h-dvh flex-col items-center bg-backdrop sm:py-6">
      <main className="relative flex w-full max-w-md flex-1 flex-col justify-between bg-canvas sm:rounded-[36px] sm:border sm:border-hairline sm:shadow-[0_24px_80px_-20px_rgba(23,20,26,0.18)]">
        <div className="flex-1 px-4 pt-4 pb-8 sm:px-5 sm:pt-5">
          {/* Top Navigation Bar */}
          <div className="flex items-center justify-between gap-2">
            <Link
              href="/sharedrobe"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border border-hairline bg-surface px-3.5 py-2 text-xs font-bold text-ink shadow-card transition hover:border-ink active:scale-95"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>All Circles</span>
            </Link>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setIsCircleScannerOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border border-accent/30 bg-accent-soft px-3 py-2 text-xs font-bold text-ink shadow-card transition hover:border-accent active:scale-95"
                title="Scan Handoff QR Code"
              >
                <ScanLine className="h-3.5 w-3.5 text-accent" />
                <span>Scan QR</span>
              </button>

              <button
                type="button"
                onClick={() => setIsManageMembersOpen(true)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-hairline bg-surface text-ink shadow-card transition hover:border-ink active:scale-95"
                title={
                  currentUserRole === "admin"
                    ? "Manage circle members"
                    : "View circle members"
                }
                aria-label={
                  currentUserRole === "admin"
                    ? "Manage circle members"
                    : "View circle members"
                }
              >
                <Users className="h-4 w-4 text-accent" />
              </button>

              <button
                type="button"
                onClick={() => setIsAddFriendsOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-ink px-3.5 py-2 text-xs font-bold text-white shadow-card transition hover:bg-ink-hover active:scale-95"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>+ Invite</span>
              </button>
            </div>
          </div>

          {/* Circle Hero Title Card */}
          <div className="mt-4 rounded-[26px] border border-hairline bg-surface p-4 shadow-editorial">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] font-extrabold uppercase tracking-widest text-accent">
                    Circle Closet
                  </span>
                  {currentUserRole === "admin" && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-hairline bg-surface-subtle px-2 py-0.5 font-mono text-[9px] font-bold text-ink">
                      <Shield className="h-2.5 w-2.5 text-accent" />
                      CIRCLE ADMIN
                    </span>
                  )}
                </div>
                <h1 className="mt-1 font-display text-2xl font-bold leading-tight tracking-tight text-ink">
                  {circle.name}
                </h1>
                <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                  {circle.description ||
                    "Tap a bestie's avatar below to raid their closet or check the Drama Feed!"}
                </p>
              </div>
              <div className="shrink-0 rounded-2xl border border-hairline bg-surface-subtle px-3 py-2 text-center">
                <p className="font-mono text-sm font-extrabold text-ink">
                  {items.length}
                </p>
                <p className="font-mono text-[9px] uppercase tracking-wider text-ink-muted">
                  Looks
                </p>
              </div>
            </div>

            <div className="mt-4 border-t border-hairline pt-3.5">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsSosModalOpen(true)}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-coral/30 bg-coral-soft px-3 text-[11px] sm:text-xs font-bold text-coral shadow-card transition hover:bg-coral/15 active:scale-95"
                >
                  <Siren className="h-3.5 w-3.5 shrink-0 text-coral animate-pulse" />
                  <span className="truncate">Ask the Group (SOS)</span>
                </button>

                <Link
                  href={`/outfits/builder?circleId=${circle.id}&from=/sharedrobe/${circle.id}`}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl bg-accent px-3 text-[11px] sm:text-xs font-bold text-white shadow-card transition hover:opacity-95 active:scale-95"
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">+ Build Lookbook</span>
                </Link>
              </div>
            </div>
          </div>

          {/* Mini SOS Alert Teaser if there are active SOS requests */}
          {sosRequests.length > 0 && (
            <button
              type="button"
              onClick={() => handleSwitchViewTab("activity")}
              className="mt-3.5 flex w-full items-center justify-between gap-2.5 rounded-[22px] border border-coral/30 bg-coral-soft/85 p-3.5 text-left shadow-card transition hover:bg-coral-soft"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-coral text-white shadow-card">
                  <Siren className="h-4 w-4 animate-pulse" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-ink truncate">
                    🚨 {sosRequests.length} Active{" "}
                    {sosRequests.length === 1
                      ? "Outfit SOS"
                      : "Outfit SOS Events"}
                    !
                  </p>
                  <p className="text-[11px] text-ink-secondary truncate">
                    &ldquo;{sosRequests[0].event_description}&rdquo; — tap to
                    help!
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-xl bg-coral px-2.5 py-1.5 text-[10px] font-bold text-white shadow-card">
                Urgent Requests →
              </span>
            </button>
          )}

          {/* Feedback Banner */}
          {feedback && (
            <div
              role={feedback.tone === "error" ? "alert" : "status"}
              className={cn(
                "mt-3.5 flex items-center gap-2.5 rounded-2xl border p-3.5 text-xs font-semibold shadow-card animate-in fade-in duration-150",
                feedback.tone === "success"
                  ? "border-sage/30 bg-sage-soft text-ink"
                  : "border-coral/30 bg-coral-soft text-coral"
              )}
            >
              {feedback.tone === "success" ? (
                <Check className="h-4 w-4 shrink-0 text-sage" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 text-coral" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          {/* Segmented View Switcher: 'Closet Rack' | 'Activity & Drama' | 'Insights' */}
          <div className="mt-4 flex rounded-2xl border border-hairline bg-surface-subtle p-1 gap-1">
            <button
              type="button"
              onClick={() => handleSwitchViewTab("closet")}
              className={cn(
                "flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-bold tracking-tight transition",
                activeViewTab === "closet"
                  ? "bg-ink text-white shadow-card"
                  : "text-ink-muted hover:text-ink"
              )}
            >
              <Shirt className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Closet Rack</span>
              <span
                className={cn(
                  "rounded-md px-1.5 py-0.5 font-mono text-[9px] font-bold",
                  activeViewTab === "closet"
                    ? "bg-white/20 text-white"
                    : "bg-surface text-ink"
                )}
              >
                {items.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSwitchViewTab("activity")}
              aria-label="Activity & Drama"
              title="Activity & Drama"
              className={cn(
                "flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-bold tracking-tight transition",
                activeViewTab === "activity"
                  ? "bg-ink text-white shadow-card"
                  : "text-ink-muted hover:text-ink"
              )}
            >
              {hasUnseenPublicNudge ? (
                <Megaphone
                  className={cn(
                    "h-3.5 w-3.5 shrink-0",
                    activeViewTab === "activity"
                      ? "text-accent-soft"
                      : "text-coral animate-pulse"
                  )}
                />
              ) : (
                <Activity className="h-3.5 w-3.5 shrink-0" />
              )}
              <span className="truncate">Drama</span>
              {unreadActivityCount > 0 && (
                <span
                  className={cn(
                    "rounded-md px-1.5 py-0.5 font-mono text-[9px] font-bold animate-in fade-in zoom-in-95 duration-150",
                    hasUnseenPublicNudge
                      ? "bg-coral text-white shadow-card animate-pulse"
                      : activeViewTab === "activity"
                      ? "bg-white/20 text-white"
                      : "bg-accent text-white shadow-card"
                  )}
                  title={`${unreadActivityCount} new notification${
                    unreadActivityCount > 1 ? "s" : ""
                  } since last visit`}
                >
                  {unreadActivityCount > 99 ? "99+" : unreadActivityCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleSwitchViewTab("insights")}
              className={cn(
                "flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-bold tracking-tight transition",
                activeViewTab === "insights"
                  ? "bg-ink text-white shadow-card"
                  : "text-ink-muted hover:text-ink"
              )}
            >
              <Trophy className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Insights</span>
            </button>
          </div>

          {/* VIEW 1: CLOSET RACKS & MEMBER DRAWERS */}
          {activeViewTab === "closet" && (
            <>
              {/* Mini Drama Alert Teaser if there's an UNSEEN public_nudge */}
              {hasUnseenPublicNudge && (
                <button
                  type="button"
                  onClick={() => handleSwitchViewTab("activity")}
                  className="mt-3.5 flex w-full items-center justify-between gap-2 rounded-[22px] border border-accent/40 bg-accent-soft px-3.5 py-3 text-left shadow-card transition hover:bg-accent-soft/80"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-accent text-white shadow-card">
                      <Siren className="h-3.5 w-3.5" />
                    </span>
                    <p className="truncate text-xs font-bold text-ink">
                      🚨 {publicNudgeCount} Public Call-out
                      {publicNudgeCount > 1 ? "s" : ""} in the Drama Feed!
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-[10px] font-bold text-accent underline">
                    Spill Tea →
                  </span>
                </button>
              )}

              {/* MEMBER DRAWERS: Uniform Horizontal Scroll of Member Avatars */}
              <section aria-label="Circle Member Drawers" className="mt-4">
                <div className="flex items-center justify-between px-1 gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Users className="h-3.5 w-3.5 shrink-0 text-accent" />
                    <h2 className="truncate font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                      MEMBER CLOSET DRAWERS ({members.length})
                    </h2>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {selectedOwnerId && (
                      <button
                        type="button"
                        onClick={() => setSelectedOwnerId(null)}
                        className="font-mono text-[10px] font-bold text-ink underline hover:text-accent"
                      >
                        Show All ({items.length})
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsManageMembersOpen(true)}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-hairline bg-surface px-2.5 py-1 font-mono text-[10px] font-bold text-ink shadow-card transition hover:border-ink"
                    >
                      <Settings2 className="h-3 w-3 text-accent" />
                      <span>
                        {currentUserRole === "admin"
                          ? "Manage Members"
                          : "Members"}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="mt-2.5 flex items-stretch gap-2.5 overflow-x-auto pb-2 pt-1 no-scrollbar">
                  {/* "All Closets" Uniform Card */}
                  <button
                    type="button"
                    onClick={() => setSelectedOwnerId(null)}
                    className={cn(
                      "flex h-[112px] w-[90px] shrink-0 flex-col items-center justify-center rounded-[22px] border p-2.5 text-center transition",
                      selectedOwnerId === null
                        ? "border-ink bg-ink text-white shadow-editorial"
                        : "border-hairline bg-surface text-ink shadow-card hover:border-accent/60"
                    )}
                  >
                    <div
                      className={cn(
                        "flex h-11 w-11 shrink-0 items-center justify-center rounded-full border text-xs font-extrabold",
                        selectedOwnerId === null
                          ? "border-white/30 bg-white/15 text-white"
                          : "border-hairline bg-surface-subtle text-ink"
                      )}
                    >
                      ALL
                    </div>
                    <span className="mt-1.5 w-full truncate text-[11px] font-bold">
                      All Closets
                    </span>
                    <span
                      className={cn(
                        "font-mono text-[9px]",
                        selectedOwnerId === null
                          ? "text-white/75"
                          : "text-ink-muted"
                      )}
                    >
                      {items.length} {items.length === 1 ? "item" : "items"}
                    </span>
                  </button>

                  {/* Individual Member Uniform Cards */}
                  {members.map((member) => {
                    const isSelected = selectedOwnerId === member.userId;
                    const isMe = member.userId === currentUserId;
                    const count = memberItemCounts[member.userId] || 0;
                    const initials =
                      member.fullName
                        .split(" ")
                        .map((part) => part[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase() || "DR";

                    return (
                      <button
                        key={member.userId}
                        type="button"
                        onClick={() => handleSelectMemberAvatar(member.userId)}
                        title={`Filter by ${member.fullName}'s garments`}
                        className={cn(
                          "flex h-[112px] w-[90px] shrink-0 flex-col items-center justify-center rounded-[22px] border p-2.5 text-center transition focus:outline-none",
                          isSelected
                            ? "border-ink bg-ink text-white shadow-editorial"
                            : "border-hairline bg-surface text-ink shadow-card hover:border-accent/60"
                        )}
                      >
                        <div className="relative">
                          <div
                            className={cn(
                              "flex h-11 w-11 shrink-0 items-center justify-center rounded-full border text-xs font-extrabold uppercase transition",
                              isSelected
                                ? "border-white/30 bg-accent text-white"
                                : isMe
                                ? "border-accent/30 bg-accent-soft text-accent"
                                : "border-hairline bg-surface-subtle text-ink"
                            )}
                          >
                            {initials}
                          </div>
                          {member.role === "admin" && (
                            <span
                              className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-accent text-white shadow-card"
                              title="Circle Admin"
                            >
                              <Shield className="h-2.5 w-2.5" />
                            </span>
                          )}
                        </div>

                        <span className="mt-1.5 w-full truncate text-[11px] font-bold">
                          {isMe ? "You" : member.fullName.split(" ")[0]}
                        </span>
                        <span
                          className={cn(
                            "font-mono text-[9px]",
                            isSelected ? "text-white/75" : "text-ink-muted"
                          )}
                        >
                          {count} {count === 1 ? "item" : "items"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* INCOMING BORROW REQUESTS FOR CURRENT USER'S ITEMS */}
              {incomingOwnerRequests.length > 0 && (
                <section
                  aria-label="Incoming Borrow Requests"
                  className="mt-4 rounded-[24px] border border-accent/30 bg-accent-soft/75 p-4 shadow-card"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 min-w-[24px] items-center justify-center rounded-lg bg-ink px-1.5 font-mono text-[10px] font-bold text-white">
                        {incomingOwnerRequests.length}
                      </span>
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-ink">
                        Friends Calling Dibs on Your Closet! ✨
                      </h3>
                    </div>
                  </div>

                  <div className="mt-3 space-y-2.5">
                    {incomingOwnerRequests.map((req) => (
                      <div
                        key={req.id}
                        className="flex items-center justify-between gap-2.5 rounded-2xl border border-hairline bg-surface p-3 shadow-card"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-hairline bg-surface-subtle">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={req.itemImageUrl}
                              alt={req.itemTitle}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-ink">
                              {req.requesterName} wants &ldquo;{req.itemTitle}
                              &rdquo;
                            </p>
                            <p className="truncate font-mono text-[10px] text-accent font-semibold">
                              ⏳ &ldquo;{req.duration_intent}&rdquo;
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={isPending && activeActionId === req.id}
                            onClick={() => handleApproveBorrow(req.id)}
                            className="flex min-h-[40px] items-center gap-1 rounded-xl bg-ink px-3 text-[11px] font-bold text-white shadow-card transition hover:bg-ink-hover active:scale-95 disabled:opacity-50"
                          >
                            {isPending && activeActionId === req.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Check className="h-3.5 w-3.5 stroke-[3]" />
                            )}
                            <span>Approve</span>
                          </button>
                          <button
                            type="button"
                            disabled={isPending && activeActionId === req.id}
                            onClick={() => handleRejectBorrow(req.id)}
                            className="flex h-10 w-10 items-center justify-center rounded-xl border border-hairline bg-surface-subtle text-ink-muted transition hover:border-coral/40 hover:bg-coral-soft hover:text-coral disabled:opacity-50"
                            title="Decline request"
                            aria-label={`Decline borrow request from ${req.requesterName}`}
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* GARMENT GRID SECTION */}
              <section aria-label="Circle Shared Garments" className="mt-5">
                <div className="flex items-center justify-between px-1 mb-2.5 gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Filter className="h-3.5 w-3.5 shrink-0 text-ink" />
                    <h2 className="truncate font-mono text-[10px] font-bold uppercase tracking-wider text-ink">
                      {selectedMember
                        ? `${selectedMember.fullName}'s Shared Drawer (${filteredItems.length})`
                        : `All Circle Garments (${filteredItems.length})`}
                    </h2>
                  </div>
                  <span className="shrink-0 font-mono text-[10px] text-accent font-bold">
                    Tap item to open ✨
                  </span>
                </div>

                {/* Fuzzy Search Bar (Filters title and tags) */}
                <div className="mb-2.5">
                  <IconInput
                    icon={Search}
                    type="search"
                    placeholder="Search circle rack by title or #tag..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    aria-label="Search circle rack"
                  />
                </div>

                {/* Feed Controls (2-grid / 3-grid + My Size Only + Comprehensive Sort & Filter) */}
                <FeedControls
                  storageKey="sharedrobe_grid_circle"
                  gridCols={circleGridCols}
                  onGridChange={setCircleGridCols}
                  filters={circleFilters}
                  onFiltersChange={setCircleFilters}
                  userSizes={userSizes}
                  totalCount={drawerFiltered.length}
                  filteredCount={filteredItems.length}
                  className="mb-3"
                />

                {filteredItems.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-[24px] border border-dashed border-hairline-strong bg-surface py-8 px-5 text-center shadow-card">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent shadow-card">
                      <Shirt className="h-6 w-6" />
                    </div>
                    <h3 className="mt-3 font-display text-base font-bold text-ink">
                      {searchQuery.trim()
                        ? `No pieces match "${searchQuery.trim()}"`
                        : circleFilters.mySizeOnly
                        ? "No circle pieces match your size"
                        : selectedMember
                        ? `${selectedMember.fullName.split(" ")[0]} hasn't dropped any pieces matching filters!`
                        : drawerFiltered.length > 0
                        ? "No circle garments match the selected filters."
                        : "This circle closet is currently empty!"}
                    </h3>
                    <p className="mt-1 max-w-xs text-xs text-ink-muted">
                      {searchQuery.trim()
                        ? "Try searching a different item title or aesthetic #tag."
                        : circleFilters.mySizeOnly
                        ? "Try toggling 'My Size Only' off or updating your standard sizes in Profile."
                        : selectedMember
                        ? "Tap another member's avatar above or reset filters to see all garments."
                        : drawerFiltered.length > 0
                        ? "Try clearing filters or switching tags, occasion, or color options."
                        : "Head to MyDrobe and tap 'Share' on your favorite outfits to start the rotation."}
                    </p>
                    {searchQuery.trim() ? (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-ink px-5 py-2.5 text-xs font-bold text-white shadow-editorial transition hover:bg-ink-hover"
                      >
                        <RotateCcw size={13} />
                        <span>Clear Search</span>
                      </button>
                    ) : selectedMember ? (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedOwnerId(null);
                          setCircleFilters(DEFAULT_GARMENT_FILTERS);
                        }}
                        className="mt-4 min-h-[44px] rounded-2xl bg-ink px-5 py-2.5 text-xs font-bold text-white shadow-editorial transition hover:bg-ink-hover"
                      >
                        Show All Circle Looks
                      </button>
                    ) : circleFilters.mySizeOnly ? (
                      <div className="mt-4 flex flex-col sm:flex-row items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setCircleFilters((prev) => ({
                              ...prev,
                              mySizeOnly: false,
                            }));
                            try {
                              localStorage.setItem(
                                "sharedrobe_grid_circle_my_size",
                                "false"
                              );
                            } catch {}
                          }}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-ink px-4 py-2 text-xs font-bold text-white shadow-editorial transition hover:bg-ink-hover active:scale-95"
                        >
                          <RotateCcw size={13} />
                          <span>Turn Off &apos;My Size Only&apos;</span>
                        </button>
                        <Link
                          href="/profile"
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border border-hairline bg-surface-subtle px-4 py-2 text-xs font-bold text-ink shadow-card transition hover:border-ink active:scale-95"
                        >
                          <User size={13} className="text-accent" />
                          <span>Update Sizes in Profile →</span>
                        </Link>
                      </div>
                    ) : drawerFiltered.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => {
                          setCircleFilters(DEFAULT_GARMENT_FILTERS);
                          setSearchQuery("");
                        }}
                        className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-ink px-5 py-2.5 text-xs font-bold text-white shadow-editorial transition hover:bg-ink-hover"
                      >
                        <RotateCcw size={13} />
                        <span>Reset All Filters</span>
                      </button>
                    ) : (
                      <Link
                        href="/"
                        className="mt-4 inline-flex min-h-[44px] items-center rounded-2xl bg-ink px-5 py-2.5 text-xs font-bold text-white shadow-editorial transition hover:bg-ink-hover"
                      >
                        Share from MyDrobe →
                      </Link>
                    )}
                  </div>
                ) : (
                  <div
                    className={cn(
                      "grid",
                      circleGridCols === 3
                        ? "grid-cols-3 gap-2"
                        : "grid-cols-2 gap-3"
                    )}
                  >
                    {filteredItems.map((item) => {
                      const isOwner = item.owner_id === currentUserId;
                      const isAvailable = item.status === "Available";
                      const hasPendingDibs = myPendingRequestedItemIds.has(
                        item.id
                      );

                      return (
                        <div
                          key={item.id}
                          onClick={() => handleGarmentCardClick(item)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              handleGarmentCardClick(item);
                            }
                          }}
                          className="group relative flex cursor-pointer flex-col overflow-hidden rounded-[22px] border border-hairline bg-surface shadow-card transition hover:-translate-y-0.5 hover:border-ink/40 hover:shadow-editorial focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                        >
                          {/* Garment Image */}
                          <div className="relative aspect-[4/5] w-full overflow-hidden bg-surface-subtle">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={item.image_url}
                              alt={item.title}
                              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                            />

                            {/* Status Badge Top-Left */}
                            <div
                              className={cn(
                                "absolute z-10 flex flex-col gap-1",
                                circleGridCols === 3
                                  ? "left-1.5 top-1.5"
                                  : "left-2 top-2"
                              )}
                            >
                              {item.status !== "Available" ? (
                                <span
                                  className={cn(
                                    "inline-flex items-center gap-1 rounded-lg font-mono font-bold shadow-card backdrop-blur-xs",
                                    circleGridCols === 3
                                      ? "px-1.5 py-0.5 text-[8px]"
                                      : "px-2 py-0.5 text-[9px]",
                                    item.status === "Lent Out"
                                      ? "bg-accent/95 text-white"
                                      : "bg-amber-500/95 text-white"
                                  )}
                                >
                                  {item.status === "Lent Out"
                                    ? circleGridCols === 3
                                      ? "Lent Out"
                                      : item.borrowerName
                                      ? `Lent to ${item.borrowerName.split(" ")[0]}`
                                      : "Lent Out"
                                    : circleGridCols === 3
                                    ? "Laundry"
                                    : "In Laundry"}
                                </span>
                              ) : hasPendingDibs ? (
                                <span
                                  className={cn(
                                    "inline-flex items-center gap-1 rounded-lg bg-ink/90 font-mono font-bold text-white shadow-card",
                                    circleGridCols === 3
                                      ? "px-1.5 py-0.5 text-[8px]"
                                      : "px-2 py-0.5 text-[9px]"
                                  )}
                                >
                                  <Clock
                                    className={cn(
                                      "shrink-0",
                                      circleGridCols === 3
                                        ? "h-2 w-2"
                                        : "h-2.5 w-2.5"
                                    )}
                                  />
                                  <span>
                                    {circleGridCols === 3
                                      ? "Dibs"
                                      : "Dibs Pending"}
                                  </span>
                                </span>
                              ) : (
                                <span
                                  className={cn(
                                    "inline-flex items-center gap-1 rounded-lg bg-sage/95 font-mono font-bold text-white shadow-card",
                                    circleGridCols === 3
                                      ? "px-1.5 py-0.5 text-[8px]"
                                      : "px-2 py-0.5 text-[9px]"
                                  )}
                                >
                                  <Sparkles
                                    className={cn(
                                      "shrink-0",
                                      circleGridCols === 3
                                        ? "h-2 w-2"
                                        : "h-2.5 w-2.5"
                                    )}
                                  />
                                  <span>Available</span>
                                </span>
                              )}
                            </div>

                            {/* Top-Right Action Overlay: Favorite / Wishlist Button, Share & Direct Item Link */}
                            <div
                              className={cn(
                                "absolute z-10 flex items-center gap-1",
                                circleGridCols === 3
                                  ? "right-1.5 top-1.5"
                                  : "right-2 top-2"
                              )}
                            >
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  e.preventDefault();
                                  handleToggleWishlist(item.id);
                                }}
                                aria-label={
                                  wishlistIds.has(item.id)
                                    ? `Remove ${item.title} from wishlist`
                                    : `Save ${item.title} to wishlist`
                                }
                                title={
                                  wishlistIds.has(item.id)
                                    ? "Remove from wishlist"
                                    : "Save to wishlist"
                                }
                                className={cn(
                                  "flex items-center justify-center rounded-full bg-surface/95 shadow-card transition backdrop-blur-xs active:scale-90",
                                  wishlistIds.has(item.id)
                                    ? "text-rose-500 hover:bg-coral-soft"
                                    : "text-ink hover:text-rose-500 hover:bg-surface",
                                  circleGridCols === 3 ? "h-6 w-6" : "h-7 w-7"
                                )}
                              >
                                <Heart
                                  className={cn(
                                    circleGridCols === 3
                                      ? "h-3 w-3"
                                      : "h-3.5 w-3.5",
                                    wishlistIds.has(item.id)
                                      ? "fill-rose-500 text-rose-500"
                                      : "text-ink"
                                  )}
                                />
                              </button>

                              <button
                                type="button"
                                onClick={async (e) => {
                                  e.stopPropagation();
                                  e.preventDefault();
                                  const res = await shareViaNativeApi({
                                    title: item.title,
                                    text: `Check out "${item.title}" in ${circle.name} on ShareDrobe!`,
                                    url: `/items/${item.id}`,
                                  });
                                  showFeedback("success", res.message);
                                }}
                                aria-label={`Share ${item.title}`}
                                title="Share via..."
                                className={cn(
                                  "flex items-center justify-center rounded-full bg-surface/95 text-ink shadow-card transition hover:bg-ink hover:text-white backdrop-blur-xs active:scale-95",
                                  circleGridCols === 3 ? "h-6 w-6" : "h-7 w-7"
                                )}
                              >
                                <Share2
                                  className={cn(
                                    circleGridCols === 3
                                      ? "h-3 w-3"
                                      : "h-3.5 w-3.5"
                                  )}
                                />
                              </button>

                              <Link
                                href={`/items/${item.id}?from=/sharedrobe/${circle.id}`}
                                onClick={(e) => e.stopPropagation()}
                                className={cn(
                                  "flex items-center justify-center rounded-full bg-surface/95 text-ink shadow-card transition hover:bg-ink hover:text-white backdrop-blur-xs active:scale-95",
                                  circleGridCols === 3 ? "h-6 w-6" : "h-7 w-7"
                                )}
                                title="Inspect item page"
                              >
                                <ExternalLink
                                  className={cn(
                                    circleGridCols === 3
                                      ? "h-3 w-3"
                                      : "h-3.5 w-3.5"
                                  )}
                                />
                              </Link>
                            </div>

                            {/* Category Pill Bottom-Right */}
                            <span
                              className={cn(
                                "absolute rounded-md bg-ink/85 font-mono font-bold text-white backdrop-blur-xs",
                                circleGridCols === 3
                                  ? "bottom-1.5 right-1.5 px-1.5 py-0.5 text-[8px]"
                                  : "bottom-2 right-2 px-2 py-0.5 text-[9px]"
                              )}
                            >
                              {item.category}
                            </span>
                          </div>

                          {/* Card Footer */}
                          <div
                            className={cn(
                              "flex flex-1 flex-col justify-between",
                              circleGridCols === 3 ? "p-2" : "p-3"
                            )}
                          >
                            <div>
                              <h3
                                className={cn(
                                  "truncate font-extrabold text-ink group-hover:text-accent transition-colors",
                                  circleGridCols === 3
                                    ? "text-[11px]"
                                    : "text-xs"
                                )}
                              >
                                {item.title}
                              </h3>
                              <p
                                className={cn(
                                  "mt-0.5 truncate text-ink-muted",
                                  circleGridCols === 3
                                    ? "text-[9px]"
                                    : "text-[10px]"
                                )}
                              >
                                {isOwner
                                  ? circleGridCols === 3
                                    ? "Your Piece"
                                    : "Your Closet Piece"
                                  : `${item.ownerName.split(" ")[0]}'s Closet`}
                              </p>
                            </div>

                            {/* Action Callout Button */}
                            <div
                              className={cn(
                                "border-t border-hairline",
                                circleGridCols === 3
                                  ? "mt-1.5 pt-1.5"
                                  : "mt-2.5 pt-2"
                              )}
                            >
                              {item.status === "Lent Out" &&
                              (isOwner ||
                                item.borrowed_by === currentUserId) ? (
                                <button
                                  type="button"
                                  disabled={
                                    isPending &&
                                    activeActionId === `resolve-item-${item.id}`
                                  }
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleResolveDrama({
                                      itemId: item.id,
                                      actionKey: `resolve-item-${item.id}`,
                                    });
                                  }}
                                  className={cn(
                                    "inline-flex w-full items-center justify-center gap-1 rounded-xl bg-sage font-mono font-bold text-white shadow-card transition hover:opacity-95 active:scale-95 disabled:opacity-50",
                                    circleGridCols === 3
                                      ? "py-1.5 text-[9px]"
                                      : "min-h-[38px] py-2 text-[10px]"
                                  )}
                                >
                                  {isPending &&
                                  activeActionId ===
                                    `resolve-item-${item.id}` ? (
                                    <Loader2
                                      className={cn(
                                        "animate-spin shrink-0",
                                        circleGridCols === 3
                                          ? "h-2.5 w-2.5"
                                          : "h-3 w-3"
                                      )}
                                    />
                                  ) : (
                                    <Check
                                      className={cn(
                                        "stroke-[3] shrink-0",
                                        circleGridCols === 3
                                          ? "h-2.5 w-2.5"
                                          : "h-3 w-3"
                                      )}
                                    />
                                  )}
                                  <span className="truncate">
                                    {circleGridCols === 3
                                      ? "Return ✨"
                                      : "Mark Returned ✨"}
                                  </span>
                                </button>
                              ) : isOwner ? (
                                <span
                                  className={cn(
                                    "inline-flex w-full items-center justify-center rounded-xl bg-surface-subtle font-mono font-bold text-ink-muted transition",
                                    circleGridCols === 3
                                      ? "py-1.5 text-[9px]"
                                      : "min-h-[38px] py-2 text-[10px]"
                                  )}
                                >
                                  <span className="truncate">
                                    {circleGridCols === 3
                                      ? "Manage →"
                                      : "Manage Your Piece →"}
                                  </span>
                                </span>
                              ) : hasPendingDibs ? (
                                <button
                                  type="button"
                                  disabled={
                                    isPending &&
                                    activeActionId ===
                                      `cancel-borrow-${item.id}`
                                  }
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleCancelBorrow(item.id);
                                  }}
                                  className={cn(
                                    "inline-flex w-full items-center justify-center gap-1 rounded-xl border border-coral/30 bg-coral-soft font-mono font-bold text-coral transition hover:bg-coral/15 active:scale-95 disabled:opacity-50",
                                    circleGridCols === 3
                                      ? "py-1.5 text-[9px]"
                                      : "min-h-[38px] py-2 text-[10px]"
                                  )}
                                >
                                  {isPending &&
                                  activeActionId ===
                                    `cancel-borrow-${item.id}` ? (
                                    <Loader2
                                      className={cn(
                                        "animate-spin shrink-0",
                                        circleGridCols === 3
                                          ? "h-2.5 w-2.5"
                                          : "h-3 w-3"
                                      )}
                                    />
                                  ) : (
                                    <X
                                      className={cn(
                                        "shrink-0",
                                        circleGridCols === 3
                                          ? "h-2.5 w-2.5"
                                          : "h-3 w-3"
                                      )}
                                    />
                                  )}
                                  <span className="truncate">
                                    {circleGridCols === 3
                                      ? "Cancel"
                                      : "Cancel Request"}
                                  </span>
                                </button>
                              ) : isAvailable ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setBorrowModalItem({
                                      id: item.id,
                                      title: item.title,
                                      category: item.category,
                                      image_url: item.image_url,
                                      owner_id: item.owner_id,
                                      ownerName: item.ownerName,
                                      status: item.status,
                                    });
                                  }}
                                  className={cn(
                                    "inline-flex w-full items-center justify-center gap-1 rounded-xl bg-ink font-mono font-bold text-white shadow-card transition hover:bg-ink-hover active:scale-95",
                                    circleGridCols === 3
                                      ? "py-1.5 text-[9px]"
                                      : "min-h-[38px] py-2 text-[10px]"
                                  )}
                                >
                                  <Sparkles
                                    className={cn(
                                      "text-accent-soft shrink-0",
                                      circleGridCols === 3
                                        ? "h-2.5 w-2.5"
                                        : "h-3 w-3"
                                    )}
                                  />
                                  <span className="truncate">
                                    {circleGridCols === 3
                                      ? "Borrow"
                                      : "Borrow This Item"}
                                  </span>
                                </button>
                              ) : (
                                <span
                                  className={cn(
                                    "inline-flex w-full items-center justify-center rounded-xl bg-surface-subtle font-mono font-semibold text-ink-muted",
                                    circleGridCols === 3
                                      ? "py-1.5 text-[9px]"
                                      : "min-h-[38px] py-2 text-[10px]"
                                  )}
                                >
                                  <span className="truncate">
                                    {circleGridCols === 3
                                      ? item.status
                                      : `Currently ${item.status}`}
                                  </span>
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          )}

          {/* VIEW 2: THE DRAMA & ACTIVITY FEED */}
          {activeViewTab === "activity" && (
            <section
              aria-label="Circle Activity and Drama Feed"
              className="mt-4 space-y-4"
            >
              {/* URGENT SOS REQUESTS SECTION */}
              {sosRequests.length > 0 && (
                <div className="space-y-3 pb-3 border-b border-hairline">
                  <div className="flex items-center justify-between px-1">
                    <div className="flex items-center gap-1.5">
                      <Siren className="h-4 w-4 text-coral animate-pulse" />
                      <h2 className="font-mono text-[10px] font-bold uppercase tracking-wider text-coral">
                        Urgent Requests ({sosRequests.length})
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsSosModalOpen(true)}
                      className="font-mono text-[10px] font-bold text-coral hover:text-ink underline"
                    >
                      + Ask SOS
                    </button>
                  </div>

                  <div className="space-y-3">
                    {sosRequests.map((sos) => {
                      const isMySos = sos.requester_id === currentUserId;
                      const hasAccepted = sos.suggestions.some(
                        (s) => s.status === "accepted"
                      );

                      return (
                        <div
                          key={sos.id}
                          className="flex flex-col gap-3 rounded-[24px] border border-coral/30 bg-surface p-4 shadow-card"
                        >
                          {/* Header */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-coral-soft font-mono text-xs font-bold text-coral">
                                {sos.requesterName.slice(0, 2).toUpperCase()}
                              </div>
                              <div>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-xs font-bold text-ink">
                                    {isMySos ? "You" : sos.requesterName}
                                  </span>
                                  <span className="rounded-md bg-coral-soft px-1.5 py-0.5 font-mono text-[9px] font-extrabold uppercase text-coral">
                                    SOS Event
                                  </span>
                                </div>
                                <p className="font-mono text-[10px] text-ink-muted">
                                  {formatRelativeTime(sos.created_at)}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-1 rounded-xl border border-coral/25 bg-coral-soft/60 px-2.5 py-1 font-mono text-[10px] font-bold text-coral">
                              <Clock size={11} className="text-coral" />
                              <span>Needed: {sos.target_date}</span>
                            </div>
                          </div>

                          {/* Event Description */}
                          <div className="rounded-2xl border border-coral/20 bg-coral-soft/45 p-3">
                            <p className="text-xs font-semibold text-ink leading-relaxed">
                              &ldquo;{sos.event_description}&rdquo;
                            </p>
                          </div>

                          {/* Suggestions Received */}
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                                Suggestions ({sos.suggestions.length})
                              </span>
                              {isMySos &&
                                sos.suggestions.length > 0 &&
                                !hasAccepted && (
                                  <span className="text-[10px] font-semibold text-accent">
                                    Accept &amp; auto-borrow
                                  </span>
                                )}
                            </div>

                            {sos.suggestions.length === 0 ? (
                              <p className="text-[11px] text-ink-muted italic">
                                No suggestions yet — help a bestie out!
                              </p>
                            ) : (
                              <div className="grid grid-cols-1 gap-2">
                                {sos.suggestions.map((sug) => {
                                  const isAccepted = sug.status === "accepted";
                                  return (
                                    <div
                                      key={sug.id}
                                      className={cn(
                                        "flex items-center gap-3 rounded-2xl border p-2.5 transition",
                                        isAccepted
                                          ? "border-sage/40 bg-sage-soft/50"
                                          : "border-hairline bg-surface-subtle/60"
                                      )}
                                    >
                                      <div className="relative h-12 w-12 shrink-0 rounded-xl overflow-hidden border border-hairline bg-surface">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                          src={sug.itemImageUrl}
                                          alt={sug.itemTitle}
                                          className="h-full w-full object-cover"
                                        />
                                      </div>
                                      <div className="min-w-0 flex-1">
                                        <p className="text-xs font-bold text-ink truncate">
                                          {sug.itemTitle}
                                        </p>
                                        <p className="font-mono text-[10px] text-ink-muted truncate">
                                          From{" "}
                                          {sug.suggester_id === currentUserId
                                            ? "You"
                                            : sug.suggesterName}
                                        </p>
                                        {isAccepted && (
                                          <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-sage">
                                            <Check size={10} /> Accepted
                                          </span>
                                        )}
                                      </div>

                                      {isMySos && !hasAccepted && (
                                        <button
                                          type="button"
                                          disabled={
                                            isAcceptingSuggestion === sug.id
                                          }
                                          onClick={() =>
                                            handleAcceptSuggestion(
                                              sug.id,
                                              sug.itemTitle
                                            )
                                          }
                                          className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl bg-ink px-3 text-[11px] font-bold text-white shadow-card hover:bg-ink-hover active:scale-95 transition disabled:opacity-50"
                                        >
                                          {isAcceptingSuggestion === sug.id ? (
                                            <Loader2
                                              size={12}
                                              className="animate-spin"
                                            />
                                          ) : (
                                            <Check size={12} />
                                          )}
                                          <span>Accept</span>
                                        </button>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>

                          {/* Peer Suggest Button */}
                          {!isMySos && (
                            <div className="pt-1 flex items-center justify-end">
                              <button
                                type="button"
                                onClick={() => setSelectedSosForSuggest(sos)}
                                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-ink px-4 py-2 text-xs font-bold text-white shadow-card hover:bg-ink-hover active:scale-95 transition"
                              >
                                <Sparkles
                                  size={13}
                                  className="text-accent-soft"
                                />
                                <span>Suggest Item</span>
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-1.5">
                  <Megaphone className="h-3.5 w-3.5 text-accent" />
                  <h2 className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink">
                    Activity &amp; Drama Feed ({activities.length})
                  </h2>
                </div>
                <span className="font-mono text-[10px] font-bold text-accent">
                  Live Circle Tea ☕
                </span>
              </div>

              {activities.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-[24px] border border-dashed border-hairline-strong bg-surface p-8 text-center shadow-card">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent shadow-card">
                    <Megaphone className="h-6 w-6" />
                  </div>
                  <h3 className="mt-3 font-display text-base font-bold text-ink">
                    Zero drama in {circle.name}... yet! 👀
                  </h3>
                  <p className="mt-1 max-w-xs text-xs text-ink-muted">
                    When members drop new clothes, borrow outfits, or publicly
                    call someone out to return a piece, it all goes down right
                    here.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleSwitchViewTab("closet")}
                    className="mt-4 min-h-[44px] rounded-2xl bg-ink px-5 py-2.5 text-xs font-bold text-white shadow-editorial transition hover:bg-ink-hover"
                  >
                    Browse Circle Closet →
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {activities.map((act) => {
                    const isPublicNudge = act.action_type === "public_nudge";
                    const isBorrowed = act.action_type === "borrowed_item";
                    const isSharedOutfit =
                      act.action_type === "shared_outfit" && act.targetOutfit;

                    if (isSharedOutfit && act.targetOutfit) {
                      const lookbook = act.targetOutfit;
                      const nonOwnedCount = lookbook.items.filter(
                        (i) => i.owner_id !== currentUserId
                      ).length;

                      return (
                        <div
                          key={act.id}
                          onClick={() =>
                            router.push(
                              `/outfits/${lookbook.id}?from=/sharedrobe/${circle.id}`
                            )
                          }
                          className="group cursor-pointer overflow-hidden rounded-[24px] border-2 border-accent/55 bg-surface p-4 shadow-editorial transition hover:border-ink active:scale-[0.995]"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-card">
                              <Layers className="h-3.5 w-3.5" />
                              Lookbook Fit Check ✨
                            </span>
                            <span className="font-mono text-[10px] font-bold text-ink-muted">
                              {formatRelativeTime(act.created_at)}
                            </span>
                          </div>

                          <div className="mt-3 flex flex-col gap-2.5">
                            <div>
                              <h3 className="font-display text-base font-bold text-ink group-hover:text-accent transition-colors">
                                {lookbook.title}
                              </h3>
                              <p className="mt-0.5 text-[11px] font-medium text-ink-secondary">
                                Styled by{" "}
                                <span className="font-bold text-ink">
                                  {lookbook.creatorId === currentUserId
                                    ? "You"
                                    : lookbook.creatorName}
                                </span>{" "}
                                • {lookbook.items.length}{" "}
                                {lookbook.items.length === 1
                                  ? "piece"
                                  : "pieces"}
                              </p>
                            </div>

                            <div className="flex items-center gap-2 flex-wrap">
                              <button
                                type="button"
                                onClick={async (e) => {
                                  e.stopPropagation();
                                  const res = await shareViaNativeApi({
                                    title: lookbook.title,
                                    text: `Check out lookbook "${lookbook.title}" in ${circle.name} on ShareDrobe!`,
                                    url: `/outfits/${lookbook.id}`,
                                  });
                                  showFeedback("success", res.message);
                                }}
                                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-hairline bg-surface-subtle px-2.5 py-1.5 font-mono text-[10px] font-bold text-ink transition hover:border-ink active:scale-95"
                                title="Share via..."
                              >
                                <Share2 className="h-3 w-3" />
                                <span>Share via...</span>
                              </button>

                              <Link
                                href={`/outfits/${lookbook.id}?from=/sharedrobe/${circle.id}`}
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-ink px-3 py-1.5 font-mono text-[10px] font-bold text-white shadow-card transition hover:bg-ink-hover"
                              >
                                <span>
                                  {nonOwnedCount > 0
                                    ? "Open & Borrow Fit →"
                                    : "Open Fit →"}
                                </span>
                              </Link>
                            </div>
                          </div>

                          {/* Garment Collage Strip */}
                          {lookbook.items.length > 0 && (
                            <div className="mt-3 flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                              {lookbook.items.map((piece) => (
                                <div
                                  key={piece.id}
                                  className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-accent/30 bg-surface-subtle shadow-card"
                                >
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={piece.image_url}
                                    alt={piece.title}
                                    className="h-full w-full object-cover"
                                  />
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Prominent 👍 Yay and 👎 Nay Vote Tally Buttons */}
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="mt-3 grid grid-cols-2 gap-2.5 border-t border-hairline pt-3"
                          >
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() =>
                                handleVoteOnLookbook(lookbook.id, "yay")
                              }
                              className={cn(
                                "flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border py-2 text-xs font-extrabold transition active:scale-95",
                                lookbook.myVote === "yay"
                                  ? "border-sage bg-sage text-white shadow-card"
                                  : "border-hairline bg-surface-subtle text-ink hover:border-sage"
                              )}
                            >
                              {activeActionId === `${lookbook.id}-yay` ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <ThumbsUp className="h-3.5 w-3.5" />
                              )}
                              <span>👍 Yay ({lookbook.yayCount})</span>
                            </button>

                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() =>
                                handleVoteOnLookbook(lookbook.id, "nay")
                              }
                              className={cn(
                                "flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border py-2 text-xs font-extrabold transition active:scale-95",
                                lookbook.myVote === "nay"
                                  ? "border-coral bg-coral text-white shadow-card"
                                  : "border-hairline bg-surface-subtle text-ink hover:border-coral"
                              )}
                            >
                              {activeActionId === `${lookbook.id}-nay` ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <ThumbsDown className="h-3.5 w-3.5" />
                              )}
                              <span>👎 Nay ({lookbook.nayCount})</span>
                            </button>
                          </div>
                        </div>
                      );
                    }

                    if (isPublicNudge) {
                      const targetGarment = act.target_item_id
                        ? items.find((i) => i.id === act.target_item_id) || null
                        : null;
                      const canResolveDrama =
                        act.actor_id === currentUserId ||
                        currentUserRole === "admin" ||
                        targetGarment?.owner_id === currentUserId ||
                        targetGarment?.borrowed_by === currentUserId;

                      return (
                        <div
                          key={act.id}
                          className="relative overflow-hidden rounded-[24px] border-2 border-accent bg-accent p-4 text-white shadow-editorial"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-card">
                              <Siren className="h-3.5 w-3.5 text-amber-300 animate-bounce" />
                              Closet Alert • Public Call-Out
                            </span>
                            <span className="font-mono text-[10px] font-bold text-white/85">
                              {formatRelativeTime(act.created_at)}
                            </span>
                          </div>

                          <div className="mt-3 flex items-center gap-3">
                            {act.targetItemImageUrl ? (
                              <Link
                                href={
                                  act.target_item_id
                                    ? `/items/${act.target_item_id}?from=/sharedrobe/${circle.id}`
                                    : "#"
                                }
                                className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border-2 border-white/60 bg-surface shadow-card transition hover:scale-105"
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={act.targetItemImageUrl}
                                  alt={act.targetItemTitle || "Garment"}
                                  className="h-full w-full object-cover"
                                />
                              </Link>
                            ) : (
                              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-ink/30 text-white">
                                <Megaphone className="h-6 w-6" />
                              </div>
                            )}

                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-extrabold leading-snug text-white">
                                {act.message ||
                                  `🚨 Time to return "${
                                    act.targetItemTitle || "that borrowed piece"
                                  }"!`}
                              </p>
                              <p className="mt-1 font-mono text-[10px] font-semibold text-white/90">
                                Sounded by {act.actorName}
                              </p>
                            </div>
                          </div>

                          {canResolveDrama && (
                            <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/25 pt-3 flex-wrap">
                              <span className="font-mono text-[10px] font-semibold text-white/90">
                                Item back safe &amp; sound?
                              </span>
                              <button
                                type="button"
                                disabled={
                                  isPending &&
                                  activeActionId === `resolve-act-${act.id}`
                                }
                                onClick={() =>
                                  handleResolveDrama({
                                    itemId: act.target_item_id,
                                    activityId: act.id,
                                    actionKey: `resolve-act-${act.id}`,
                                  })
                                }
                                className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-ink px-3.5 py-2 text-[11px] font-extrabold text-white shadow-card transition hover:bg-ink-hover active:scale-95 disabled:opacity-50"
                              >
                                {isPending &&
                                activeActionId === `resolve-act-${act.id}` ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Check className="h-3.5 w-3.5 text-emerald-300 stroke-[3]" />
                                )}
                                <span>
                                  🕊️ Resolve Drama &amp; Mark Returned
                                </span>
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    }

                    return (
                      <div
                        key={act.id}
                        className="flex items-center justify-between gap-3 rounded-[22px] border border-hairline bg-surface p-3.5 shadow-card"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {act.targetItemImageUrl ? (
                            <Link
                              href={
                                act.target_item_id
                                  ? `/items/${act.target_item_id}?from=/sharedrobe/${circle.id}`
                                  : "#"
                              }
                              className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-hairline bg-surface-subtle"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={act.targetItemImageUrl}
                                alt={act.targetItemTitle || "Garment"}
                                className="h-full w-full object-cover"
                              />
                            </Link>
                          ) : (
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-surface-subtle text-ink">
                              {isBorrowed ? (
                                <Sparkles className="h-5 w-5 text-accent" />
                              ) : (
                                <Shirt className="h-5 w-5 text-ink" />
                              )}
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={cn(
                                  "rounded-md px-1.5 py-0.5 font-mono text-[8px] font-bold uppercase",
                                  isBorrowed
                                    ? "bg-ink text-white"
                                    : "bg-accent-soft text-accent"
                                )}
                              >
                                {isBorrowed
                                  ? "BORROWED LOOK ✨"
                                  : "CLOSET DROP 🧥"}
                              </span>
                              <span className="font-mono text-[9px] text-ink-muted">
                                {formatRelativeTime(act.created_at)}
                              </span>
                            </div>

                            <p className="mt-1 text-xs font-bold text-ink leading-snug">
                              {act.message ||
                                `${act.actorName} ${
                                  isBorrowed ? "borrowed" : "shared"
                                } "${act.targetItemTitle || "a garment"}"`}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* VIEW 3: CIRCLE INSIGHTS & LEADERBOARDS */}
          {activeViewTab === "insights" && (
            <section
              aria-label="Circle Insights & Leaderboard"
              className="mt-4 space-y-4"
            >
              {/* Insights Overview Banner */}
              <div className="rounded-[24px] border border-accent/30 bg-accent-soft/65 p-4 shadow-card">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-white shadow-card">
                    <Trophy className="h-4 w-4 text-amber-300" />
                  </span>
                  <div>
                    <h2 className="font-mono text-[10px] font-extrabold uppercase tracking-wider text-ink">
                      CIRCLE REPUTATION &amp; 90-DAY STATS
                    </h2>
                    <p className="font-display text-sm font-bold text-ink">
                      Squad Leaderboards
                    </p>
                  </div>
                </div>
                <p className="mt-2 text-xs text-ink-secondary leading-relaxed">
                  Celebrating top lenders keeping besties stylish, and top
                  borrowers rocking circle pieces. Updated in real-time from
                  verified closet handoffs!
                </p>
              </div>

              {/* Leaderboard Cards */}
              <div className="space-y-4">
                {/* CARD 1: TOP 3 LENDERS */}
                <div className="rounded-[24px] border border-hairline bg-surface p-4 shadow-card">
                  <div className="flex items-center justify-between border-b border-hairline pb-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-ink text-white shadow-card">
                        <Sparkles className="h-4 w-4 text-accent-soft" />
                      </span>
                      <div>
                        <h3 className="font-display text-sm font-bold text-ink">
                          Top Lenders 🏆
                        </h3>
                        <p className="font-mono text-[9px] text-ink-muted">
                          Circle MVPs sharing pieces
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-accent-soft px-2.5 py-1 font-mono text-[9px] font-bold text-accent border border-accent/20">
                      Last 90 Days
                    </span>
                  </div>

                  <div className="mt-3">
                    {!analyticsData ||
                    analyticsData.topLenders.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-6 text-center">
                        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-surface-subtle text-accent shadow-card">
                          <Shirt className="h-5 w-5" />
                        </div>
                        <p className="mt-2.5 font-display text-sm font-bold text-ink">
                          No Loans Stamped Yet
                        </p>
                        <p className="mt-1 max-w-xs text-[11px] text-ink-muted">
                          Share your closet garments to this circle to claim
                          the #1 MVP Lender crown!
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {analyticsData.topLenders.map((entry) => {
                          const rankBadge =
                            entry.rank === 1
                              ? {
                                  emoji: "🥇",
                                  label: "1st",
                                  color:
                                    "bg-amber-100 text-amber-800 border-amber-300",
                                }
                              : entry.rank === 2
                              ? {
                                  emoji: "🥈",
                                  label: "2nd",
                                  color:
                                    "bg-slate-200 text-slate-800 border-slate-300",
                                }
                              : {
                                  emoji: "🥉",
                                  label: "3rd",
                                  color:
                                    "bg-orange-100 text-orange-800 border-orange-300",
                                };

                          const initials = (
                            entry.full_name ||
                            entry.email ||
                            "Bestie"
                          )
                            .split(" ")
                            .map((p) => p[0])
                            .join("")
                            .slice(0, 2)
                            .toUpperCase();

                          const isMe = entry.user_id === currentUserId;

                          return (
                            <div
                              key={`lender-${entry.user_id}`}
                              className="flex items-center justify-between gap-2.5 rounded-2xl border border-hairline bg-surface-subtle/65 p-3 shadow-card transition hover:border-accent/50"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span
                                  className={cn(
                                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border font-mono text-xs font-extrabold shadow-card",
                                    rankBadge.color
                                  )}
                                  title={`Rank #${entry.rank}`}
                                >
                                  {rankBadge.emoji}
                                </span>

                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-hairline bg-surface text-[10px] font-extrabold text-ink">
                                  {initials}
                                </div>

                                <div className="min-w-0">
                                  <p className="truncate text-xs font-bold text-ink">
                                    {entry.full_name ||
                                      entry.email ||
                                      "Circle Member"}
                                    {isMe && (
                                      <span className="ml-1 font-mono text-[9px] font-bold text-accent">
                                        (You)
                                      </span>
                                    )}
                                  </p>
                                  <p className="font-mono text-[10px] text-ink-muted">
                                    Rank #{entry.rank} Lender
                                  </p>
                                </div>
                              </div>

                              <div className="shrink-0 rounded-xl bg-surface px-2.5 py-1.5 text-right border border-hairline">
                                <p className="font-mono text-xs font-extrabold text-ink">
                                  {entry.activity_count}
                                </p>
                                <p className="font-mono text-[8px] uppercase tracking-wider text-ink-muted">
                                  {entry.activity_count === 1
                                    ? "Piece Lent"
                                    : "Pieces Lent"}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* CARD 2: TOP 3 BORROWERS */}
                <div className="rounded-[24px] border border-hairline bg-surface p-4 shadow-card">
                  <div className="flex items-center justify-between border-b border-hairline pb-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-ink text-white shadow-card">
                        <Trophy className="h-4 w-4 text-accent-soft" />
                      </span>
                      <div>
                        <h3 className="font-display text-sm font-bold text-ink">
                          Top Borrowers 🛍️
                        </h3>
                        <p className="font-mono text-[9px] text-ink-muted">
                          Fashion raiding champions
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-accent-soft px-2.5 py-1 font-mono text-[9px] font-bold text-accent border border-accent/20">
                      Last 90 Days
                    </span>
                  </div>

                  <div className="mt-3">
                    {!analyticsData ||
                    analyticsData.topBorrowers.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-6 text-center">
                        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-surface-subtle text-accent shadow-card">
                          <Users className="h-5 w-5" />
                        </div>
                        <p className="mt-2.5 font-display text-sm font-bold text-ink">
                          No Borrows Stamped Yet
                        </p>
                        <p className="mt-1 max-w-xs text-[11px] text-ink-muted">
                          Request a piece from this circle closet to earn the
                          first borrowing badge!
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {analyticsData.topBorrowers.map((entry) => {
                          const rankBadge =
                            entry.rank === 1
                              ? {
                                  emoji: "🥇",
                                  label: "1st",
                                  color:
                                    "bg-amber-100 text-amber-800 border-amber-300",
                                }
                              : entry.rank === 2
                              ? {
                                  emoji: "🥈",
                                  label: "2nd",
                                  color:
                                    "bg-slate-200 text-slate-800 border-slate-300",
                                }
                              : {
                                  emoji: "🥉",
                                  label: "3rd",
                                  color:
                                    "bg-orange-100 text-orange-800 border-orange-300",
                                };

                          const initials = (
                            entry.full_name ||
                            entry.email ||
                            "Bestie"
                          )
                            .split(" ")
                            .map((p) => p[0])
                            .join("")
                            .slice(0, 2)
                            .toUpperCase();

                          const isMe = entry.user_id === currentUserId;

                          return (
                            <div
                              key={`borrower-${entry.user_id}`}
                              className="flex items-center justify-between gap-2.5 rounded-2xl border border-hairline bg-surface-subtle/65 p-3 shadow-card transition hover:border-accent/50"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span
                                  className={cn(
                                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border font-mono text-xs font-extrabold shadow-card",
                                    rankBadge.color
                                  )}
                                  title={`Rank #${entry.rank}`}
                                >
                                  {rankBadge.emoji}
                                </span>

                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-hairline bg-surface text-[10px] font-extrabold text-ink">
                                  {initials}
                                </div>

                                <div className="min-w-0">
                                  <p className="truncate text-xs font-bold text-ink">
                                    {entry.full_name ||
                                      entry.email ||
                                      "Circle Member"}
                                    {isMe && (
                                      <span className="ml-1 font-mono text-[9px] font-bold text-accent">
                                        (You)
                                      </span>
                                    )}
                                  </p>
                                  <p className="font-mono text-[10px] text-ink-muted">
                                    Rank #{entry.rank} Borrower
                                  </p>
                                </div>
                              </div>

                              <div className="shrink-0 rounded-xl bg-surface px-2.5 py-1.5 text-right border border-hairline">
                                <p className="font-mono text-xs font-extrabold text-ink">
                                  {entry.activity_count}
                                </p>
                                <p className="font-mono text-[8px] uppercase tracking-wider text-ink-muted">
                                  {entry.activity_count === 1
                                    ? "Piece Borrowed"
                                    : "Pieces Borrowed"}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>

        {/* Integrated Docked Bottom Nav */}
        <BottomNav />
      </main>

      {/* Borrow Request Modal */}
      <BorrowRequestModal
        isOpen={Boolean(borrowModalItem)}
        onClose={() => setBorrowModalItem(null)}
        item={borrowModalItem}
        circleId={circle.id}
        circleName={circle.name}
        onSuccess={(message, itemId) => {
          setLocalRequestedItemIds((prev) => [...prev, itemId]);
          showFeedback("success", message);
          router.refresh();
        }}
      />

      {/* Manage Circle Members Sheet */}
      {isManageMembersOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-0 backdrop-blur-xs sm:items-center sm:p-4 animate-in fade-in duration-150"
          role="dialog"
          aria-modal="true"
          aria-labelledby="manage-circle-members-title"
        >
          <div className="relative flex w-full max-w-md max-h-[90dvh] flex-col overflow-hidden rounded-t-[30px] sm:rounded-[30px] border border-hairline bg-canvas shadow-[0_24px_80px_-20px_rgba(23,20,26,0.28)]">
            {/* Mobile drag handle pill */}
            <div
              className="mx-auto mt-2.5 h-1.5 w-11 shrink-0 rounded-full bg-hairline-strong sm:hidden"
              aria-hidden="true"
            />

            <div className="flex items-start justify-between gap-3 border-b border-hairline px-5 pt-3.5 pb-4 sm:pt-5">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-widest text-accent">
                  Circle Members • {circle.name}
                </p>
                <h2
                  id="manage-circle-members-title"
                  className="mt-0.5 font-display text-xl font-bold text-ink"
                >
                  {currentUserRole === "admin"
                    ? "Manage Circle Members"
                    : "Circle Members"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsManageMembersOpen(false)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-hairline bg-surface text-ink-muted shadow-card transition hover:border-hairline-strong hover:text-ink active:scale-95"
                aria-label="Close member management"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-2.5 custom-scroll">
              {members.map((member) => {
                const isMe = member.userId === currentUserId;
                const count = memberItemCounts[member.userId] || 0;
                const initials =
                  member.fullName
                    .split(" ")
                    .map((part) => part[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase() || "DR";

                return (
                  <div
                    key={member.userId}
                    className="flex items-center justify-between gap-2.5 rounded-[20px] border border-hairline bg-surface p-3.5 shadow-card"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-hairline bg-surface-subtle text-xs font-extrabold text-ink">
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="truncate text-xs font-bold text-ink">
                            {isMe
                              ? `${member.fullName} (You)`
                              : member.fullName}
                          </p>
                          {member.role === "admin" && (
                            <span className="inline-flex items-center gap-0.5 rounded-md bg-accent-soft px-1.5 py-0.5 font-mono text-[9px] font-bold text-accent">
                              <Shield className="h-2.5 w-2.5" />
                              ADMIN
                            </span>
                          )}
                        </div>
                        <p className="truncate font-mono text-[10px] text-ink-muted">
                          {count} shared {count === 1 ? "item" : "items"}
                        </p>
                      </div>
                    </div>

                    {currentUserRole === "admin" &&
                      !isMe &&
                      member.role !== "admin" && (
                        <button
                          type="button"
                          disabled={
                            isPending && activeActionId === member.userId
                          }
                          onClick={() => handleRemoveMember(member)}
                          className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl border border-coral/30 bg-coral-soft px-3 py-1.5 text-[10px] font-bold text-coral transition hover:bg-coral/15 disabled:opacity-50"
                        >
                          {isPending && activeActionId === member.userId ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <UserMinus className="h-3 w-3" />
                          )}
                          <span>Remove</span>
                        </button>
                      )}
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-2.5 border-t border-hairline bg-canvas px-5 pt-3 pb-safe">
              {currentUserRole !== "admin" ? (
                <button
                  type="button"
                  disabled={isPending && activeActionId === "leave-circle"}
                  onClick={handleLeaveCircle}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border border-coral/30 bg-coral-soft px-4 py-2 text-xs font-bold text-coral transition hover:bg-coral/15 disabled:opacity-50"
                >
                  {isPending && activeActionId === "leave-circle" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <LogOut className="h-3.5 w-3.5" />
                  )}
                  <span>Leave Circle</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setIsManageMembersOpen(false);
                    setIsAddFriendsOpen(true);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-ink px-4 py-2 text-xs font-bold text-white shadow-card transition hover:bg-ink-hover active:scale-95"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>+ Invite Friends</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsManageMembersOpen(false)}
                className="min-h-[44px] rounded-2xl border border-hairline bg-surface px-4 py-2 text-xs font-bold text-ink shadow-card transition hover:border-ink"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Invite Friends Modal */}
      <AddFriendsToCircleModal
        isOpen={isAddFriendsOpen}
        onClose={() => setIsAddFriendsOpen(false)}
        circle={{
          id: circle.id,
          name: circle.name,
          description: circle.description,
          role: currentUserRole,
          status: "approved",
          memberCount: members.length,
          sharedItemCount: items.length,
          memberUserIds: members.map((m) => m.userId),
        }}
        friends={[]}
        onSuccess={(addedCount, circleName) => {
          showFeedback(
            "success",
            addedCount > 0
              ? `Added ${addedCount} ${
                  addedCount === 1 ? "friend" : "friends"
                } to ${circleName}!`
              : `Friends updated for ${circleName}.`
          );
          router.refresh();
        }}
      />

      {/* Ask the Group (SOS) Bottom Sheet */}
      {isSosModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-0 backdrop-blur-xs sm:items-center sm:p-4 animate-in fade-in duration-150"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sos-modal-title"
        >
          <div className="relative flex w-full max-w-md max-h-[92dvh] flex-col overflow-hidden rounded-t-[30px] sm:rounded-[30px] border border-hairline bg-canvas shadow-[0_24px_80px_-20px_rgba(23,20,26,0.28)]">
            {/* Mobile drag handle pill */}
            <div
              className="mx-auto mt-2.5 h-1.5 w-11 shrink-0 rounded-full bg-hairline-strong sm:hidden"
              aria-hidden="true"
            />

            <div className="flex items-start justify-between gap-3 border-b border-hairline px-5 pt-3.5 pb-4 sm:pt-5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-coral-soft text-coral">
                  <Siren className="h-5 w-5 animate-pulse" />
                </span>
                <div>
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-coral">
                    EMERGENCY OUTFIT REQUEST
                  </p>
                  <h2
                    id="sos-modal-title"
                    className="font-display text-xl font-bold text-ink"
                  >
                    Ask the Group (SOS)
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsSosModalOpen(false)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-hairline bg-surface text-ink-muted shadow-card transition hover:border-hairline-strong hover:text-ink active:scale-95"
                aria-label="Close SOS modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleCreateSos}
              className="flex flex-1 flex-col overflow-hidden"
            >
              <div className="flex-1 overflow-y-auto px-5 pt-4 pb-4 space-y-3.5 custom-scroll">
                <p className="text-xs text-ink-secondary leading-relaxed">
                  Broadcast an urgent outfit need to your circle besties. Anyone
                  in the circle can pitch garments from their closet to help you
                  out!
                </p>

                <div className="rounded-[20px] border border-hairline bg-surface p-4 shadow-card">
                  <label
                    htmlFor="sos-event-desc"
                    className="block font-mono text-[10px] font-bold uppercase tracking-wider text-ink"
                  >
                    What do you need / what&apos;s the event?
                  </label>
                  <textarea
                    id="sos-event-desc"
                    required
                    rows={3}
                    value={sosEventDescription}
                    onChange={(e) => setSosEventDescription(e.target.value)}
                    placeholder="e.g. Wedding guest outfit this Saturday! Looking for a jewel-toned slip dress or chic jumpsuit size S/M."
                    className="mt-2 w-full rounded-xl border border-hairline-strong bg-surface-subtle p-3 text-xs font-medium text-ink placeholder:text-ink-muted/70 focus:border-coral focus:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-coral/20"
                  />
                </div>

                <div className="rounded-[20px] border border-hairline bg-surface p-4 shadow-card">
                  <label
                    htmlFor="sos-target-date"
                    className="block font-mono text-[10px] font-bold uppercase tracking-wider text-ink"
                  >
                    Target Date (When do you need it by?)
                  </label>
                  <div className="relative mt-2">
                    <input
                      id="sos-target-date"
                      type="date"
                      required
                      value={sosTargetDate}
                      min={new Date().toISOString().split("T")[0]}
                      onChange={(e) => setSosTargetDate(e.target.value)}
                      className="min-h-[44px] w-full rounded-xl border border-hairline-strong bg-surface-subtle px-3.5 py-2.5 text-xs font-semibold text-ink focus:border-coral focus:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-coral/20"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2.5 border-t border-hairline bg-canvas px-5 pt-3 pb-safe">
                <button
                  type="button"
                  onClick={() => setIsSosModalOpen(false)}
                  className="min-h-[44px] flex-1 rounded-2xl border border-hairline bg-surface py-2.5 text-xs font-bold text-ink-secondary shadow-card transition hover:border-hairline-strong hover:text-ink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    isSubmittingSos ||
                    sosEventDescription.trim().length < 3 ||
                    !sosTargetDate
                  }
                  className="min-h-[44px] flex-[1.5] inline-flex items-center justify-center gap-1.5 rounded-2xl bg-coral px-4 py-2.5 text-xs font-bold text-white shadow-editorial transition hover:opacity-95 active:scale-95 disabled:opacity-50"
                >
                  {isSubmittingSos ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Siren className="h-4 w-4" />
                  )}
                  <span>Broadcast SOS</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Suggest Item Bottom Sheet */}
      {selectedSosForSuggest && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 backdrop-blur-xs p-0 sm:items-center sm:p-4 animate-in fade-in duration-150"
          role="dialog"
          aria-modal="true"
          aria-labelledby="suggest-item-drawer-title"
        >
          <div className="relative flex max-h-[88dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[30px] sm:rounded-[30px] border border-hairline bg-canvas shadow-[0_24px_80px_-20px_rgba(23,20,26,0.28)]">
            {/* Mobile drag handle pill */}
            <div
              className="mx-auto mt-2.5 h-1.5 w-11 shrink-0 rounded-full bg-hairline-strong sm:hidden"
              aria-hidden="true"
            />

            <div className="flex items-start justify-between gap-3 border-b border-hairline px-5 pt-3.5 pb-4 sm:pt-5">
              <div className="min-w-0">
                <p className="text-[11px] font-extrabold uppercase tracking-widest text-accent">
                  Suggest a Look
                </p>
                <h2
                  id="suggest-item-drawer-title"
                  className="mt-0.5 font-display text-xl font-bold text-ink"
                >
                  Suggest for {selectedSosForSuggest.requesterName}
                </h2>
                <p className="mt-1 line-clamp-2 text-xs text-ink-muted">
                  &ldquo;{selectedSosForSuggest.event_description}&rdquo;
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSosForSuggest(null)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-hairline bg-surface text-ink-muted shadow-card transition hover:border-hairline-strong hover:text-ink active:scale-95"
                aria-label="Close drawer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 custom-scroll">
              {myAvailableItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-[24px] border border-dashed border-hairline-strong bg-surface p-6 text-center shadow-card">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                    <Shirt className="h-5 w-5" />
                  </div>
                  <h3 className="mt-2.5 font-display text-sm font-bold text-ink">
                    No Available Items in Your Closet
                  </h3>
                  <p className="mt-1 text-[11px] text-ink-muted">
                    Only your garments currently marked &ldquo;Available&rdquo;
                    can be suggested.
                  </p>
                  <Link
                    href="/?action=add_item"
                    className="mt-4 inline-flex min-h-[44px] items-center gap-1 rounded-2xl bg-ink px-4 py-2 text-xs font-bold text-white shadow-card hover:bg-ink-hover transition"
                  >
                    + Add New Item
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {myAvailableItems.map((garment) => {
                    const alreadySuggested =
                      selectedSosForSuggest.suggestions.some(
                        (s) => s.item_id === garment.id
                      );
                    const isSuggesting = isSuggestingItemId === garment.id;

                    return (
                      <div
                        key={garment.id}
                        className={cn(
                          "flex flex-col overflow-hidden rounded-[22px] border bg-surface shadow-card transition",
                          alreadySuggested
                            ? "border-sage/40 opacity-65"
                            : "border-hairline hover:border-ink hover:shadow-editorial"
                        )}
                      >
                        <div className="relative aspect-square w-full overflow-hidden bg-surface-subtle">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={garment.image_url}
                            alt={garment.title}
                            className="h-full w-full object-cover"
                          />
                          <span className="absolute top-2 left-2 rounded-lg bg-surface/95 px-2 py-0.5 font-mono text-[9px] font-bold text-ink shadow-card">
                            {garment.category}
                          </span>
                        </div>
                        <div className="flex flex-1 flex-col justify-between p-3">
                          <p className="truncate text-xs font-bold text-ink">
                            {garment.title}
                          </p>
                          <div className="mt-2.5">
                            {alreadySuggested ? (
                              <span className="inline-flex min-h-[38px] w-full items-center justify-center gap-1 rounded-xl bg-sage-soft py-1.5 text-[10px] font-bold text-sage">
                                <Check size={11} /> Suggested
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={
                                  isSuggesting || isSuggestingItemId !== null
                                }
                                onClick={() =>
                                  handleSuggestItem(garment.id, garment.title)
                                }
                                className="inline-flex min-h-[38px] w-full items-center justify-center gap-1 rounded-xl bg-ink py-1.5 text-[10px] font-bold text-white shadow-card transition hover:bg-ink-hover active:scale-95 disabled:opacity-50"
                              >
                                {isSuggesting ? (
                                  <Loader2
                                    size={12}
                                    className="animate-spin"
                                  />
                                ) : (
                                  <Sparkles
                                    size={12}
                                    className="text-accent-soft"
                                  />
                                )}
                                <span>Pitch Item</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="border-t border-hairline bg-canvas px-5 pt-3 pb-safe">
              <button
                type="button"
                onClick={() => setSelectedSosForSuggest(null)}
                className="min-h-[44px] w-full rounded-2xl border border-hairline bg-surface py-2.5 text-xs font-bold text-ink shadow-card transition hover:border-ink"
              >
                Close Drawer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contextual Circle Hub QR Scanner Modal */}
      <QRScannerModal
        isOpen={isCircleScannerOpen}
        onClose={() => setIsCircleScannerOpen(false)}
        contextTitle={`Scan QR in ${circle.name}`}
        onSuccess={() => {
          showFeedback(
            "success",
            "🤝 In-person handoff verified successfully!"
          );
          startTransition(() => {
            router.refresh();
          });
        }}
      />
    </div>
  );
}
