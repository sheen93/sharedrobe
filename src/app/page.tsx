import { redirect } from "next/navigation";
import {
  getCachedServerClient,
  getCurrentUser,
  getCurrentUserSizes,
} from "@/utils/supabase/cached";
import MyDrobeClient, {
  type WardrobeItem,
  type IncomingDibsItem,
  type BorrowedFromFriendItem,
  type MyDrobeCircleOption,
} from "./MyDrobeClient";
import { getWishlistItems, getOverdueLentItems } from "@/app/sharedrobe/actions";

export const dynamic = "force-dynamic";

interface DbItemWithShares {
  id: string;
  title: string;
  category: string;
  tags: string[] | null;
  image_url: string;
  owner_id: string;
  created_at: string;
  status: string | null;
  borrowed_by: string | null;
  size?: string | null;
  detected_color?: string | null;
  borrower: { id: string; full_name: string | null; email: string } | null;
  circle_items: Array<{ circle_id: string }> | null;
}

interface DbApprovedCircleRow {
  circle_id: string;
  circle:
    | { id: string; name: string }
    | Array<{ id: string; name: string }>
    | null;
}

interface DbIncomingBorrowRequestRow {
  id: string;
  item_id: string;
  circle_id: string;
  duration_intent: string;
  created_at: string;
  items:
    | { id: string; title: string; image_url: string; owner_id: string }
    | Array<{ id: string; title: string; image_url: string; owner_id: string }>
    | null;
  requester:
    | { id: string; full_name: string | null; email: string }
    | Array<{ id: string; full_name: string | null; email: string }>
    | null;
  circle:
    | { id: string; name: string }
    | Array<{ id: string; name: string }>
    | null;
}

interface DbBorrowedItemRow {
  id: string;
  title: string;
  category: string;
  image_url: string;
  owner_id: string;
}

export default async function MyDrobePage() {
  const [supabase, user] = await Promise.all([
    getCachedServerClient(),
    getCurrentUser(),
  ]);

  if (!user) {
    redirect("/login");
  }

  const [
    { data: rawItems, error },
    profileSizes,
    wishlistRes,
    overdueRes,
    { data: rawCircleMembers },
    { data: rawIncomingRequests },
    { data: rawBorrowedItems },
    { count: friendCount },
  ] = await Promise.all([
    supabase
      .from("items")
      .select(`
        id,
        title,
        category,
        tags,
        image_url,
        owner_id,
        status,
        borrowed_by,
        size,
        detected_color,
        created_at,
        borrower:borrowed_by (
          id,
          full_name,
          email
        ),
        circle_items (
          circle_id
        )
      `)
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false }),
    getCurrentUserSizes(user.id),
    getWishlistItems(),
    getOverdueLentItems(),
    supabase
      .from("circle_members")
      .select("circle_id, circle:circle_id (id, name)")
      .eq("user_id", user.id)
      .eq("status", "approved"),
    supabase
      .from("borrow_requests")
      .select(`
        id,
        item_id,
        circle_id,
        duration_intent,
        created_at,
        items:item_id!inner (
          id,
          title,
          image_url,
          owner_id
        ),
        requester:requester_id (
          id,
          full_name,
          email
        ),
        circle:circle_id (
          id,
          name
        )
      `)
      .eq("items.owner_id", user.id)
      .eq("status", "pending")
      .order("created_at", { ascending: false }),
    supabase
      .from("items")
      .select("id, title, category, image_url, owner_id")
      .eq("borrowed_by", user.id)
      .eq("status", "Lent Out"),
    supabase
      .from("friendships")
      .select("id", { count: "exact", head: true })
      .eq("addressee_id", user.id)
      .eq("status", "pending"),
  ]);

  if (error) {
    console.error("[MyDrobePage] Failed to fetch items:", error);
  }

  const items = (rawItems as unknown as DbItemWithShares[]) || [];

  const initialItems: WardrobeItem[] = items.map((item) => ({
    id: item.id,
    title: item.title,
    category: item.category,
    tags: item.tags || [],
    image_url: item.image_url,
    owner_id: item.owner_id,
    created_at: item.created_at,
    sharedCirclesCount: (item.circle_items || []).length,
    status: item.status || "Available",
    borrowedBy: item.borrowed_by,
    borrowerName: item.borrower?.full_name || item.borrower?.email || null,
    size: item.size || null,
    detected_color: item.detected_color ?? null,
  }));

  const circleMap = new Map<string, MyDrobeCircleOption>();
  for (const row of (rawCircleMembers as unknown as DbApprovedCircleRow[]) || []) {
    const circleObj = Array.isArray(row.circle) ? row.circle[0] : row.circle;
    if (circleObj?.id && !circleMap.has(circleObj.id)) {
      circleMap.set(circleObj.id, { id: circleObj.id, name: circleObj.name });
    }
  }
  const initialCircles: MyDrobeCircleOption[] = Array.from(circleMap.values());

  const initialIncomingRequests: IncomingDibsItem[] = [];
  for (const req of (rawIncomingRequests as unknown as DbIncomingBorrowRequestRow[]) ||
    []) {
    const reqItem = Array.isArray(req.items) ? req.items[0] : req.items;
    const requester = Array.isArray(req.requester)
      ? req.requester[0]
      : req.requester;
    const circle = Array.isArray(req.circle) ? req.circle[0] : req.circle;
    if (!reqItem) continue;

    initialIncomingRequests.push({
      id: req.id,
      itemId: req.item_id,
      itemTitle: reqItem.title,
      itemImageUrl: reqItem.image_url,
      requesterId: requester?.id || "",
      requesterName:
        requester?.full_name ||
        requester?.email?.split("@")[0] ||
        "A circle bestie",
      circleId: req.circle_id,
      circleName: circle?.name || "Shared Circle",
      durationIntent: req.duration_intent,
      createdAt: req.created_at,
    });
  }

  const borrowedRows =
    (rawBorrowedItems as unknown as DbBorrowedItemRow[]) || [];
  const borrowedOwnerIds = Array.from(
    new Set(borrowedRows.map((b) => b.owner_id).filter(Boolean))
  );
  const ownerNameMap = new Map<string, string>();

  if (borrowedOwnerIds.length > 0) {
    const { data: ownerProfiles } = await supabase
      .from("profiles")
      .select("id, full_name, email")
      .in("id", borrowedOwnerIds);

    for (const profile of ownerProfiles ?? []) {
      ownerNameMap.set(
        profile.id,
        profile.full_name || profile.email?.split("@")[0] || "Circle Friend"
      );
    }
  }

  const initialBorrowedItems: BorrowedFromFriendItem[] = borrowedRows.map(
    (b) => ({
      id: b.id,
      title: b.title,
      category: b.category,
      imageUrl: b.image_url,
      ownerId: b.owner_id,
      ownerName: ownerNameMap.get(b.owner_id) || "Circle Friend",
    })
  );

  const pendingSocialCount = friendCount ?? 0;

  return (
    <MyDrobeClient
      initialItems={initialItems}
      userId={user.id}
      userSizes={profileSizes}
      initialWishlistItems={
        wishlistRes.success && wishlistRes.data ? wishlistRes.data : []
      }
      initialOverdueItems={
        overdueRes.success && overdueRes.data ? overdueRes.data : []
      }
      initialCircles={initialCircles}
      initialIncomingRequests={initialIncomingRequests}
      initialBorrowedItems={initialBorrowedItems}
      pendingSocialCount={pendingSocialCount}
    />
  );
}
