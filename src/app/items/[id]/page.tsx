import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { getCachedServerClient, getCurrentUser } from "@/utils/supabase/cached";
import { isValidUuid } from "@/app/items/constants";
import ItemDetailClient, {
  GarmentPassportSection,
  type ItemDetailData,
  type FriendOption,
  type OwnerPendingBorrowRequest,
} from "./ItemDetailClient";
import type { ItemHistoryEvent } from "@/app/sharedrobe/constants";

export const dynamic = "force-dynamic";

interface ItemPageProps {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ from?: string }>;
}

function GarmentPassportSkeleton() {
  return (
    <section className="mt-2 rounded-[24px] border border-hairline bg-surface p-4 shadow-card">
      <div className="flex items-center justify-between border-b border-hairline pb-3">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 animate-pulse rounded-xl bg-surface-subtle" />
          <div className="space-y-1.5">
            <div className="h-4 w-44 animate-pulse rounded bg-surface-subtle" />
            <div className="h-3 w-36 animate-pulse rounded bg-surface-subtle" />
          </div>
        </div>
        <div className="h-5 w-14 animate-pulse rounded-full bg-surface-subtle" />
      </div>
      <div className="mt-4 space-y-3">
        <div className="h-20 w-full animate-pulse rounded-2xl bg-surface-subtle" />
        <div className="h-20 w-full animate-pulse rounded-2xl bg-surface-subtle" />
      </div>
    </section>
  );
}

async function ItemPassportStream({ itemId }: { itemId: string }) {
  const supabase = await getCachedServerClient();
  const { data: timelineData } = await supabase
    .from("item_history_timeline")
    .select(
      "event_id, item_id, circle_id, circle_name, event_source, event_type, actor_id, actor_name, actor_email, actor_avatar_url, message, is_qr_verified, created_at"
    )
    .eq("item_id", itemId)
    .order("created_at", { ascending: false });

  const initialTimelineEvents = (timelineData ?? []) as ItemHistoryEvent[];

  return (
    <GarmentPassportSection initialTimelineEvents={initialTimelineEvents} />
  );
}

export default async function ItemDetailPage({
  params,
  searchParams,
}: ItemPageProps) {
  const [{ id }, resolvedSearchParams, supabase, user] = await Promise.all([
    params,
    searchParams ? searchParams : Promise.resolve(undefined),
    getCachedServerClient(),
    getCurrentUser(),
  ]);

  const rawFrom = resolvedSearchParams?.from || "";
  const backHref =
    rawFrom.startsWith("/") && !rawFrom.startsWith("//") ? rawFrom : "/";

  if (!isValidUuid(id)) {
    notFound();
  }

  if (!user) {
    redirect("/login");
  }

  // Hop 1: Fetch item with borrower profile
  const { data: itemData, error: itemErr } = await supabase
    .from("items")
    .select(`
      id,
      owner_id,
      title,
      category,
      size,
      image_url,
      tags,
      status,
      borrowed_by,
      wearing_today_until,
      detected_color,
      created_at,
      borrower:borrowed_by (
        id,
        full_name,
        email
      )
    `)
    .eq("id", id)
    .maybeSingle();

  if (itemErr || !itemData) {
    if (itemErr) {
      console.error("[ItemDetailPage] Error fetching item:", itemErr);
    }
    notFound();
  }

  const isOwner = user.id === itemData.owner_id;

  let ownerName = "Drobe Member";
  const friendsList: FriendOption[] = [];
  let borrowCircle: { id: string; name: string } | null = null;
  let initialPendingBorrowRequest: {
    id: string;
    durationIntent: string;
  } | null = null;
  const ownerPendingBorrowRequests: OwnerPendingBorrowRequest[] = [];
  const currentSharedCircles: { id: string; name: string }[] = [];

  // Hop 2: Run role-specific + owner profile queries completely in parallel
  if (isOwner) {
    ownerName =
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      user.email ||
      "You";

    const [
      { data: friendshipsData },
      { data: pendingRequestsData },
      { data: itemSharedCirclesData },
    ] = await Promise.all([
      supabase
        .from("friendships")
        .select(`
          id,
          requester_id,
          addressee_id,
          status,
          requester:requester_id (id, full_name, email),
          addressee:addressee_id (id, full_name, email)
        `)
        .eq("status", "accepted")
        .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`),
      supabase
        .from("borrow_requests")
        .select(`
          id,
          requester_id,
          circle_id,
          duration_intent,
          status,
          created_at,
          requester:requester_id (id, full_name, email),
          circle:circle_id (id, name)
        `)
        .eq("item_id", id)
        .eq("status", "pending")
        .order("created_at", { ascending: false }),
      supabase
        .from("circle_items")
        .select("circle_id, circle:circle_id (id, name)")
        .eq("item_id", id),
    ]);

    if (itemSharedCirclesData) {
      interface DbItemSharedCircleRow {
        circle_id: string;
        circle: { id: string; name: string } | null;
      }
      for (const row of itemSharedCirclesData as unknown as DbItemSharedCircleRow[]) {
        if (row.circle) {
          currentSharedCircles.push({
            id: row.circle.id,
            name: row.circle.name,
          });
        }
      }
    }

    interface DbFriendshipRow {
      requester_id: string;
      addressee_id: string;
      requester: { id: string; full_name: string | null; email: string } | null;
      addressee: { id: string; full_name: string | null; email: string } | null;
    }

    const friendships = (friendshipsData as unknown as DbFriendshipRow[]) || [];
    friendships.forEach((f) => {
      const isRequester = f.requester_id === user.id;
      const other = isRequester ? f.addressee : f.requester;
      if (other && other.id) {
        friendsList.push({
          id: other.id,
          fullName: other.full_name || "Drobe Member",
          email: other.email,
        });
      }
    });

    interface DbPendingReqRow {
      id: string;
      requester_id: string;
      circle_id: string;
      duration_intent: string;
      status: string;
      created_at: string;
      requester: { id: string; full_name: string | null; email: string } | null;
      circle: { id: string; name: string } | null;
    }

    const rawPending =
      (pendingRequestsData as unknown as DbPendingReqRow[]) || [];
    rawPending.forEach((pr) => {
      ownerPendingBorrowRequests.push({
        id: pr.id,
        requesterId: pr.requester_id,
        requesterName:
          pr.requester?.full_name || pr.requester?.email || "A circle bestie",
        requesterEmail: pr.requester?.email,
        circleId: pr.circle_id,
        circleName: pr.circle?.name || "Shared Circle",
        durationIntent: pr.duration_intent,
        createdAt: pr.created_at,
      });
    });
  } else {
    interface DbSharedCircleRow {
      circle_id: string;
      circle: { id: string; name: string } | null;
    }

    const [
      { data: ownerProfile },
      { data: sharedCirclesData },
      { data: pendingReqData },
    ] = await Promise.all([
      itemData.owner_id
        ? supabase
            .from("profiles")
            .select("id, full_name, email")
            .eq("id", itemData.owner_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      supabase
        .from("circle_items")
        .select("circle_id, circle:circle_id (id, name)")
        .eq("item_id", id),
      supabase
        .from("borrow_requests")
        .select("id, circle_id, duration_intent, status")
        .eq("item_id", id)
        .eq("requester_id", user.id)
        .eq("status", "pending")
        .maybeSingle(),
    ]);

    if (ownerProfile) {
      ownerName =
        ownerProfile.full_name || ownerProfile.email || "Drobe Member";
    }

    const sharedCircleRows =
      (sharedCirclesData as unknown as DbSharedCircleRow[]) || [];
    const fromCircleId = backHref.startsWith("/sharedrobe/")
      ? backHref.split("/")[2] || null
      : null;

    const preferredRow =
      (fromCircleId &&
        sharedCircleRows.find((r) => r.circle_id === fromCircleId)) ||
      sharedCircleRows[0];

    if (preferredRow?.circle) {
      borrowCircle = {
        id: preferredRow.circle.id,
        name: preferredRow.circle.name,
      };
    }

    if (pendingReqData) {
      initialPendingBorrowRequest = {
        id: pendingReqData.id,
        durationIntent: pendingReqData.duration_intent,
      };
    }
  }

  interface ProfileRef {
    id: string;
    full_name: string | null;
    email: string;
  }

  const borrower = itemData.borrower as unknown as ProfileRef | null;

  const item: ItemDetailData = {
    id: itemData.id,
    ownerId: itemData.owner_id || "",
    title: itemData.title,
    category: itemData.category,
    size: itemData.size ?? null,
    imageUrl: itemData.image_url,
    tags: Array.isArray(itemData.tags) ? itemData.tags : [],
    status:
      (itemData.status as "Available" | "Lent Out" | "In Laundry") || "Available",
    borrowedBy: itemData.borrowed_by,
    borrowerName: borrower?.full_name || borrower?.email || null,
    ownerName,
    createdAt: itemData.created_at,
    wearingTodayUntil: itemData.wearing_today_until || null,
    detectedColor: itemData.detected_color || null,
  };

  return (
    <ItemDetailClient
      item={item}
      friends={friendsList}
      isOwner={isOwner}
      currentUserId={user.id}
      backHref={backHref}
      borrowCircle={borrowCircle}
      initialPendingBorrowRequest={initialPendingBorrowRequest}
      ownerPendingBorrowRequests={ownerPendingBorrowRequests}
      currentSharedCircles={currentSharedCircles}
      passportSlot={
        <Suspense fallback={<GarmentPassportSkeleton />}>
          <ItemPassportStream itemId={id} />
        </Suspense>
      }
    />
  );
}
