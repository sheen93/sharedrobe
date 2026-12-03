import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import {
  getCachedServerClient,
  getCurrentUser,
  getCurrentUserSizes,
} from "@/utils/supabase/cached";
import {
  isValidUuid,
  type CircleActivityType,
  type CircleAnalyticsData,
  type CircleLeaderboardEntry,
} from "../constants";
import CircleDetailClient, {
  CircleInsightsPanel,
  type CircleMemberProfile,
  type CircleGarmentItem,
  type CircleBorrowRequestItem,
  type CircleActivityItem,
  type SosRequestItem,
  type MyAvailableGarment,
} from "./CircleDetailClient";

export const dynamic = "force-dynamic";

interface CircleDetailPageProps {
  params: Promise<{ id: string }>;
}

interface DbSosSuggestionRow {
  id: string;
  sos_id: string;
  suggester_id: string;
  item_id: string;
  status: "suggested" | "accepted" | "declined";
  created_at: string;
  suggester: {
    id: string;
    full_name: string | null;
    email: string;
  } | null;
  item: {
    id: string;
    title: string;
    category: string;
    image_url: string;
    status: string | null;
    owner_id: string;
  } | null;
}

interface DbSosRequestRow {
  id: string;
  requester_id: string;
  circle_id: string;
  event_description: string;
  target_date: string;
  status: "active" | "fulfilled" | "cancelled";
  created_at: string;
  requester: {
    id: string;
    full_name: string | null;
    email: string;
  } | null;
  sos_suggestions: DbSosSuggestionRow[] | null;
}

interface DbMyAvailableItemRow {
  id: string;
  title: string;
  category: string;
  image_url: string;
  status: string | null;
}

interface DbMemberRow {
  id: string;
  user_id: string;
  role: "admin" | "member";
  status: string;
  profile: {
    id: string;
    full_name: string | null;
    email: string;
  } | null;
}

interface DbCircleItemRow {
  id: string;
  circle_id: string;
  item_id: string;
  shared_by: string;
  created_at: string;
  sharer: { id: string; full_name: string | null; email: string } | null;
  items: {
    id: string;
    title: string;
    category: string;
    image_url: string;
    tags: string[] | null;
    owner_id: string;
    status: string | null;
    borrowed_by: string | null;
    size?: string | null;
    created_at?: string;
    borrower: { id: string; full_name: string | null; email: string } | null;
  } | null;
}

interface DbBorrowRequestRow {
  id: string;
  item_id: string;
  requester_id: string;
  circle_id: string;
  status: string;
  duration_intent: string;
  created_at: string;
  item: {
    id: string;
    title: string;
    image_url: string;
    owner_id: string;
  } | null;
  requester: {
    id: string;
    full_name: string | null;
    email: string;
  } | null;
}

interface DbCircleActivityRow {
  id: string;
  circle_id: string;
  actor_id: string;
  action_type: CircleActivityType;
  target_item_id: string | null;
  target_outfit_id: string | null;
  message: string | null;
  created_at: string;
  actor: {
    id: string;
    full_name: string | null;
    email: string;
  } | null;
  target_item: {
    id: string;
    title: string;
    image_url: string;
  } | null;
}

interface DbCircleOutfitRow {
  id: string;
  creator_id: string;
  circle_id: string | null;
  title: string;
  visibility: string;
  created_at: string;
  outfit_items: {
    item_id: string;
    items:
      | { id: string; title: string; image_url: string; owner_id: string }
      | { id: string; title: string; image_url: string; owner_id: string }[]
      | null;
  }[];
  outfit_votes: {
    voter_id: string;
    vote: "yay" | "nay";
  }[];
}

function CircleInsightsSkeleton() {
  return (
    <section className="mt-4 space-y-4">
      <div className="h-28 w-full animate-pulse rounded-[24px] border border-hairline bg-surface" />
      <div className="h-52 w-full animate-pulse rounded-[24px] border border-hairline bg-surface" />
      <div className="h-52 w-full animate-pulse rounded-[24px] border border-hairline bg-surface" />
    </section>
  );
}

async function CircleInsightsStream({
  circleId,
  currentUserId,
}: {
  circleId: string;
  currentUserId: string;
}) {
  const supabase = await getCachedServerClient();
  const { data: leaderboardsData, error: leaderboardsErr } = await supabase
    .from("circle_leaderboards")
    .select(
      "circle_id, user_id, role_type, full_name, email, avatar_url, activity_count, rank"
    )
    .eq("circle_id", circleId)
    .order("rank", { ascending: true });

  if (leaderboardsErr) {
    console.error(
      "[CircleDetailPage] Error fetching circle_leaderboards:",
      leaderboardsErr
    );
  }

  const rawLeaderboards = (leaderboardsData ?? []) as CircleLeaderboardEntry[];
  const analyticsData: CircleAnalyticsData = {
    circle_id: circleId,
    topLenders: rawLeaderboards.filter((r) => r.role_type === "lender"),
    topBorrowers: rawLeaderboards.filter((r) => r.role_type === "borrower"),
  };

  return (
    <CircleInsightsPanel
      analyticsData={analyticsData}
      currentUserId={currentUserId}
    />
  );
}

export default async function CircleDetailPage({
  params,
}: CircleDetailPageProps) {
  const [{ id: circleId }, supabase, user] = await Promise.all([
    params,
    getCachedServerClient(),
    getCurrentUser(),
  ]);

  if (!isValidUuid(circleId)) {
    notFound();
  }

  if (!user) {
    redirect("/login");
  }

  // 1. Verify circle exists and current user is an approved member
  const [{ data: circle }, { data: myMembership }, myProfile] =
    await Promise.all([
      supabase
        .from("circles")
        .select("id, name, description, created_by")
        .eq("id", circleId)
        .maybeSingle(),
      supabase
        .from("circle_members")
        .select("id, role, status")
        .eq("circle_id", circleId)
        .eq("user_id", user.id)
        .eq("status", "approved")
        .maybeSingle(),
      getCurrentUserSizes(user.id),
    ]);

  if (!circle || !myMembership) {
    redirect("/sharedrobe");
  }

  // 2. Fetch primary Closet/Activity/SOS/Wishlist queries in parallel (Leaderboards stream separately via Suspense)
  const [
    { data: memberRowsData, error: memberErr },
    { data: circleItemsData, error: circleItemsErr },
    { data: borrowRequestsData, error: borrowRequestsErr },
    { data: activityRowsData, error: activityErr },
    { data: circleOutfitsData, error: outfitsErr },
    { data: sosRequestsData, error: sosRequestsErr },
    { data: myAvailableItemsData, error: myAvailableItemsErr },
    { data: wishlistRowsData },
  ] = await Promise.all([
    supabase
      .from("circle_members")
      .select(`
        id,
        user_id,
        role,
        status,
        profile:user_id (
          id,
          full_name,
          email
        )
      `)
      .eq("circle_id", circleId)
      .eq("status", "approved")
      .order("role", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("circle_items")
      .select(`
        id,
        circle_id,
        item_id,
        shared_by,
        created_at,
        sharer:shared_by (
          id,
          full_name,
          email
        ),
        items:item_id (
          id,
          title,
          category,
          image_url,
          tags,
          owner_id,
          status,
          borrowed_by,
          size,
          created_at,
          borrower:borrowed_by (
            id,
            full_name,
            email
          )
        )
      `)
      .eq("circle_id", circleId)
      .order("created_at", { ascending: false }),
    supabase
      .from("borrow_requests")
      .select(`
        id,
        item_id,
        requester_id,
        circle_id,
        status,
        duration_intent,
        created_at,
        item:item_id (
          id,
          title,
          image_url,
          owner_id
        ),
        requester:requester_id (
          id,
          full_name,
          email
        )
      `)
      .eq("circle_id", circleId)
      .eq("status", "pending")
      .order("created_at", { ascending: false }),
    supabase
      .from("circle_activity")
      .select(`
        id,
        circle_id,
        actor_id,
        action_type,
        target_item_id,
        target_outfit_id,
        message,
        created_at,
        actor:actor_id (
          id,
          full_name,
          email
        ),
        target_item:target_item_id (
          id,
          title,
          image_url
        )
      `)
      .eq("circle_id", circleId)
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("outfits")
      .select(`
        id,
        creator_id,
        circle_id,
        title,
        visibility,
        created_at,
        outfit_items (
          item_id,
          items:item_id (
            id,
            title,
            image_url,
            owner_id
          )
        ),
        outfit_votes (
          voter_id,
          vote
        )
      `)
      .eq("circle_id", circleId)
      .eq("visibility", "circle_public")
      .order("created_at", { ascending: false }),
    supabase
      .from("sos_requests")
      .select(`
        id,
        requester_id,
        circle_id,
        event_description,
        target_date,
        status,
        created_at,
        requester:requester_id (
          id,
          full_name,
          email
        ),
        sos_suggestions (
          id,
          sos_id,
          suggester_id,
          item_id,
          status,
          created_at,
          suggester:suggester_id (
            id,
            full_name,
            email
          ),
          item:item_id (
            id,
            title,
            category,
            image_url,
            status,
            owner_id
          )
        )
      `)
      .eq("circle_id", circleId)
      .eq("status", "active")
      .order("created_at", { ascending: false }),
    supabase
      .from("items")
      .select("id, title, category, image_url, status")
      .eq("owner_id", user.id)
      .eq("status", "Available")
      .order("created_at", { ascending: false }),
    supabase
      .from("wishlists")
      .select("item_id")
      .eq("user_id", user.id),
  ]);

  if (memberErr) {
    console.error("[CircleDetailPage] Error fetching circle_members:", memberErr);
  }
  if (circleItemsErr) {
    console.error("[CircleDetailPage] Error fetching circle_items:", circleItemsErr);
  }
  if (borrowRequestsErr) {
    console.error("[CircleDetailPage] Error fetching borrow_requests:", borrowRequestsErr);
  }
  if (activityErr) {
    console.error("[CircleDetailPage] Error fetching circle_activity:", activityErr);
  }
  if (outfitsErr) {
    console.error("[CircleDetailPage] Error fetching circle outfits:", outfitsErr);
  }
  if (sosRequestsErr) {
    console.error("[CircleDetailPage] Error fetching sos_requests:", sosRequestsErr);
  }
  if (myAvailableItemsErr) {
    console.error("[CircleDetailPage] Error fetching my available items:", myAvailableItemsErr);
  }

  // Format members list (also build a profile lookup map for item owners)
  const memberRows = (memberRowsData as unknown as DbMemberRow[]) || [];
  const profileNameMap = new Map<string, { fullName: string; email: string }>();

  const members: CircleMemberProfile[] = memberRows
    .filter((row): row is DbMemberRow & { profile: NonNullable<DbMemberRow["profile"]> } =>
      Boolean(row.profile)
    )
    .map((row) => {
      const fullName =
        row.profile.full_name || row.profile.email.split("@")[0] || "Drobe Member";
      profileNameMap.set(row.user_id, {
        fullName,
        email: row.profile.email,
      });

      return {
        membershipId: row.id,
        userId: row.user_id,
        fullName,
        email: row.profile.email,
        role: row.role === "admin" ? "admin" : "member",
      };
    });

  // Format shared garments
  const rawCircleItems = (circleItemsData as unknown as DbCircleItemRow[]) || [];
  const items: CircleGarmentItem[] = [];

  rawCircleItems.forEach((row) => {
    if (row.items && !Array.isArray(row.items)) {
      const rawItem = row.items;
      const fallbackOwner = profileNameMap.get(rawItem.owner_id);
      const sharerProfile =
        row.sharer && row.shared_by === rawItem.owner_id ? row.sharer : null;
      const ownerName =
        fallbackOwner?.fullName ||
        sharerProfile?.full_name ||
        sharerProfile?.email?.split("@")[0] ||
        "Circle Member";
      const ownerEmail =
        fallbackOwner?.email || sharerProfile?.email || "";

      items.push({
        id: rawItem.id,
        title: rawItem.title,
        category: rawItem.category,
        image_url: rawItem.image_url,
        tags: Array.isArray(rawItem.tags) ? rawItem.tags : [],
        owner_id: rawItem.owner_id,
        ownerName,
        ownerEmail,
        status: rawItem.status || "Available",
        borrowed_by: rawItem.borrowed_by,
        borrowerName:
          rawItem.borrower?.full_name || rawItem.borrower?.email || null,
        created_at: rawItem.created_at || row.created_at,
        size: rawItem.size || null,
      });
    }
  });

  // Format pending borrow requests
  const rawBorrowRequests =
    (borrowRequestsData as unknown as DbBorrowRequestRow[]) || [];
  const pendingBorrowRequests: CircleBorrowRequestItem[] = [];

  rawBorrowRequests.forEach((req) => {
    if (req.item) {
      const requesterName =
        req.requester?.full_name ||
        profileNameMap.get(req.requester_id)?.fullName ||
        req.requester?.email ||
        "Circle Friend";

      pendingBorrowRequests.push({
        id: req.id,
        item_id: req.item_id,
        itemTitle: req.item.title,
        itemImageUrl: req.item.image_url,
        itemOwnerId: req.item.owner_id,
        requester_id: req.requester_id,
        requesterName,
        circle_id: req.circle_id,
        status: req.status,
        duration_intent: req.duration_intent,
        created_at: req.created_at,
      });
    }
  });

  // Build lookup map of shared circle_public outfits
  const rawOutfits = (circleOutfitsData as unknown as DbCircleOutfitRow[]) || [];
  const outfitLookupMap = new Map<
    string,
    NonNullable<CircleActivityItem["targetOutfit"]>
  >();

  for (const oRow of rawOutfits) {
    const pieces: {
      id: string;
      title: string;
      image_url: string;
      owner_id: string;
    }[] = [];

    for (const oi of oRow.outfit_items ?? []) {
      const itemObj = Array.isArray(oi.items) ? oi.items[0] : oi.items;
      if (itemObj && itemObj.id) {
        pieces.push({
          id: itemObj.id,
          title: itemObj.title,
          image_url: itemObj.image_url,
          owner_id: itemObj.owner_id,
        });
      }
    }

    const votes = oRow.outfit_votes ?? [];
    const yayCount = votes.filter((v) => v.vote === "yay").length;
    const nayCount = votes.filter((v) => v.vote === "nay").length;
    const myVoteRow = votes.find((v) => v.voter_id === user.id);

    outfitLookupMap.set(oRow.id, {
      id: oRow.id,
      title: oRow.title,
      creatorId: oRow.creator_id,
      creatorName:
        profileNameMap.get(oRow.creator_id)?.fullName || "Circle Member",
      yayCount,
      nayCount,
      myVote: myVoteRow?.vote ?? null,
      items: pieces,
    });
  }

  // Format chronological activity / drama feed rows
  const rawActivities =
    (activityRowsData as unknown as DbCircleActivityRow[]) || [];
  const referencedOutfitIds = new Set<string>();

  const activities: CircleActivityItem[] = rawActivities.map((act) => {
    const actorName =
      act.actor?.full_name ||
      profileNameMap.get(act.actor_id)?.fullName ||
      act.actor?.email?.split("@")[0] ||
      "Circle Member";

    if (act.target_outfit_id) {
      referencedOutfitIds.add(act.target_outfit_id);
    }

    return {
      id: act.id,
      circle_id: act.circle_id,
      actor_id: act.actor_id,
      actorName,
      action_type: act.action_type,
      target_item_id: act.target_item_id,
      targetItemTitle: act.target_item?.title || null,
      targetItemImageUrl: act.target_item?.image_url || null,
      target_outfit_id: act.target_outfit_id ?? null,
      targetOutfit: act.target_outfit_id
        ? outfitLookupMap.get(act.target_outfit_id) ?? null
        : null,
      message: act.message,
      created_at: act.created_at,
    };
  });

  // Also ensure any circle_public outfit that didn't have an activity row is included in the feed
  for (const oRow of rawOutfits) {
    if (!referencedOutfitIds.has(oRow.id)) {
      const hydratedOutfit = outfitLookupMap.get(oRow.id);
      if (hydratedOutfit) {
        activities.push({
          id: `outfit-activity-${oRow.id}`,
          circle_id: circleId,
          actor_id: oRow.creator_id,
          actorName: hydratedOutfit.creatorName,
          action_type: "shared_outfit",
          target_item_id: null,
          targetItemTitle: null,
          targetItemImageUrl: null,
          target_outfit_id: oRow.id,
          targetOutfit: hydratedOutfit,
          message: `✨ ${hydratedOutfit.creatorName} dropped a new lookbook "${oRow.title}" — cast your Yay or Nay!`,
          created_at: oRow.created_at,
        });
      }
    }
  }

  // Sort combined activities chronologically descending
  activities.sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  // Format SOS Requests
  const rawSosRequests = (sosRequestsData as unknown as DbSosRequestRow[]) || [];
  const sosRequests: SosRequestItem[] = rawSosRequests.map((sos) => {
    const requesterName =
      sos.requester?.full_name ||
      profileNameMap.get(sos.requester_id)?.fullName ||
      sos.requester?.email?.split("@")[0] ||
      "Circle Bestie";

    const suggestions: SosRequestItem["suggestions"] = (
      sos.sos_suggestions || []
    )
      .filter((sug) => Boolean(sug.item))
      .map((sug) => {
        const item = sug.item!;
        const suggesterName =
          sug.suggester?.full_name ||
          profileNameMap.get(sug.suggester_id)?.fullName ||
          sug.suggester?.email?.split("@")[0] ||
          "Circle Member";

        return {
          id: sug.id,
          sos_id: sug.sos_id,
          suggester_id: sug.suggester_id,
          suggesterName,
          item_id: sug.item_id,
          itemTitle: item.title,
          itemImageUrl: item.image_url,
          itemCategory: item.category,
          itemStatus: item.status || "Available",
          itemOwnerId: item.owner_id,
          status: sug.status,
          created_at: sug.created_at,
        };
      });

    return {
      id: sos.id,
      requester_id: sos.requester_id,
      requesterName,
      circle_id: sos.circle_id,
      event_description: sos.event_description,
      target_date: sos.target_date,
      status: sos.status,
      created_at: sos.created_at,
      suggestions,
    };
  });

  // Format my available items
  const rawMyAvailableItems =
    (myAvailableItemsData as unknown as DbMyAvailableItemRow[]) || [];
  const myAvailableItems: MyAvailableGarment[] = rawMyAvailableItems.map(
    (item) => ({
      id: item.id,
      title: item.title,
      category: item.category,
      image_url: item.image_url,
      status: item.status || "Available",
    })
  );

  return (
    <CircleDetailClient
      circle={{
        id: circle.id,
        name: circle.name,
        description: circle.description,
        createdBy: circle.created_by,
      }}
      currentUserId={user.id}
      currentUserRole={myMembership.role === "admin" ? "admin" : "member"}
      members={members}
      items={items}
      pendingBorrowRequests={pendingBorrowRequests}
      activities={activities}
      sosRequests={sosRequests}
      myAvailableItems={myAvailableItems}
      currentUserSizes={myProfile}
      initialWishlistIds={(
        (wishlistRowsData as unknown as { item_id: string }[]) || []
      ).map((w) => w.item_id)}
      insightsSlot={
        <Suspense fallback={<CircleInsightsSkeleton />}>
          <CircleInsightsStream circleId={circleId} currentUserId={user.id} />
        </Suspense>
      }
    />
  );
}
