import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCachedServerClient, getCurrentUser } from "@/utils/supabase/cached";
import OutfitBuilderClient, {
  SavedOutfitsPanel,
  type BuilderCircleOption,
  type BuilderGarmentItem,
  type SavedOutfitSummary,
} from "./OutfitBuilderClient";
import {
  deduplicateItemIds,
  MAX_LOOKBOOK_ITEMS,
  type OutfitType,
  type OutfitVisibility,
} from "@/app/outfits/constants";

interface OutfitBuilderPageProps {
  searchParams: Promise<{
    circleId?: string;
    from?: string;
    preset?: string;
  }>;
}

function SavedOutfitsSkeleton() {
  return (
    <section className="mt-6 border-t border-hairline pt-5">
      <div className="space-y-1.5">
        <div className="h-5 w-48 animate-pulse rounded bg-surface-subtle" />
        <div className="h-3 w-56 animate-pulse rounded bg-surface-subtle" />
      </div>
      <div className="mt-3.5 space-y-3">
        <div className="h-40 w-full animate-pulse rounded-[24px] border border-hairline bg-surface" />
        <div className="h-40 w-full animate-pulse rounded-[24px] border border-hairline bg-surface" />
      </div>
    </section>
  );
}

async function SavedOutfitsStream({
  userId,
  myDisplayName,
  circles,
}: {
  userId: string;
  myDisplayName: string;
  circles: BuilderCircleOption[];
}) {
  const supabase = await getCachedServerClient();
  const circleNameMap = new Map(circles.map((c) => [c.id, c.name]));

  const { data: rawSavedOutfits } = await supabase
    .from("outfits")
    .select(
      `
      id,
      title,
      visibility,
      outfit_type,
      circle_id,
      created_at,
      outfit_items (
        item_id,
        items:item_id (
          id,
          title,
          category,
          tags,
          image_url,
          owner_id,
          status
        )
      ),
      outfit_votes (
        vote
      )
    `
    )
    .eq("creator_id", userId)
    .order("created_at", { ascending: false });

  const savedOutfits: SavedOutfitSummary[] = (rawSavedOutfits ?? []).map(
    (outfitRow) => {
      const pieces: BuilderGarmentItem[] = [];
      for (const oi of outfitRow.outfit_items ?? []) {
        const itemObj = Array.isArray(oi.items) ? oi.items[0] : oi.items;
        if (itemObj && itemObj.id) {
          pieces.push({
            id: itemObj.id,
            title: itemObj.title,
            category: itemObj.category,
            tags: Array.isArray(itemObj.tags) ? itemObj.tags : [],
            image_url: itemObj.image_url,
            owner_id: itemObj.owner_id,
            ownerName:
              itemObj.owner_id === userId ? myDisplayName : "Circle Friend",
            status: itemObj.status ?? "Available",
          });
        }
      }

      const votes = outfitRow.outfit_votes ?? [];
      const yayCount = votes.filter((v) => v.vote === "yay").length;
      const nayCount = votes.filter((v) => v.vote === "nay").length;

      return {
        id: outfitRow.id,
        title: outfitRow.title,
        visibility: (outfitRow.visibility as OutfitVisibility) ?? "private",
        outfitType:
          ((outfitRow as unknown as { outfit_type?: OutfitType | null })
            .outfit_type as OutfitType) ?? "lookbook",
        circleId: outfitRow.circle_id ?? null,
        circleName: outfitRow.circle_id
          ? circleNameMap.get(outfitRow.circle_id) ?? null
          : null,
        createdAt: outfitRow.created_at,
        items: pieces,
        yayCount,
        nayCount,
      };
    }
  );

  return <SavedOutfitsPanel savedOutfits={savedOutfits} circles={circles} />;
}

export default async function OutfitBuilderPage({
  searchParams,
}: OutfitBuilderPageProps) {
  const [resolvedSearch, supabase, user] = await Promise.all([
    searchParams,
    getCachedServerClient(),
    getCurrentUser(),
  ]);

  if (!user) {
    redirect("/login");
  }

  // Hop 1: Fetch profile, personal closet items & circle memberships in parallel
  const [{ data: myProfile }, { data: myItemsData }, { data: membershipRows }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("id, full_name, email")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("items")
        .select(
          "id, title, category, tags, image_url, owner_id, status, detected_color"
        )
        .eq("owner_id", user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("circle_members")
        .select(
          `
          circle_id,
          status,
          circles:circle_id (
            id,
            name,
            description
          )
        `
        )
        .eq("user_id", user.id)
        .eq("status", "approved"),
    ]);

  const myDisplayName =
    myProfile?.full_name ||
    myProfile?.email?.split("@")[0] ||
    user.email?.split("@")[0] ||
    "Me";

  const myClosetItems: BuilderGarmentItem[] = (myItemsData ?? []).map(
    (item) => ({
      id: item.id,
      title: item.title,
      category: item.category,
      tags: Array.isArray(item.tags) ? item.tags : [],
      image_url: item.image_url,
      owner_id: item.owner_id,
      ownerName: myDisplayName,
      status: item.status ?? "Available",
      detected_color:
        (item as { detected_color?: string | null }).detected_color ?? null,
      circleId: null,
      circleName: null,
    })
  );

  const circles: BuilderCircleOption[] = [];
  const circleNameMap = new Map<string, string>();

  for (const row of membershipRows ?? []) {
    const cObj = Array.isArray(row.circles) ? row.circles[0] : row.circles;
    if (cObj && cObj.id) {
      circles.push({
        id: cObj.id,
        name: cObj.name,
        description: cObj.description ?? null,
      });
      circleNameMap.set(cObj.id, cObj.name);
    }
  }

  const approvedCircleIds = circles.map((c) => c.id);

  // Hop 2: Fetch circle items once (using sharer profile where owner == sharer to avoid extra round-trip when possible)
  const circleClosetItems: BuilderGarmentItem[] = [];
  if (approvedCircleIds.length > 0) {
    const { data: rawCircleItems } = await supabase
      .from("circle_items")
      .select(
        `
        circle_id,
        item_id,
        shared_by,
        sharer:shared_by (
          id,
          full_name,
          email
        ),
        items:item_id (
          id,
          title,
          category,
          tags,
          image_url,
          owner_id,
          status,
          detected_color
        )
      `
      )
      .in("circle_id", approvedCircleIds)
      .order("created_at", { ascending: false });

    const ownerNameMap = new Map<string, string>();
    const missingOwnerIds = new Set<string>();

    for (const row of rawCircleItems ?? []) {
      const itemObj = Array.isArray(row.items) ? row.items[0] : row.items;
      const sharerObj = Array.isArray(row.sharer) ? row.sharer[0] : row.sharer;
      if (!itemObj?.owner_id || itemObj.owner_id === user.id) continue;
      if (sharerObj && row.shared_by === itemObj.owner_id) {
        ownerNameMap.set(
          itemObj.owner_id,
          sharerObj.full_name || sharerObj.email?.split("@")[0] || "Friend"
        );
      } else if (!ownerNameMap.has(itemObj.owner_id)) {
        missingOwnerIds.add(itemObj.owner_id);
      }
    }

    if (missingOwnerIds.size > 0) {
      const { data: ownerProfiles } = await supabase
        .from("profiles")
        .select("id, full_name, email")
        .in("id", Array.from(missingOwnerIds));

      for (const p of ownerProfiles ?? []) {
        ownerNameMap.set(
          p.id,
          p.full_name || p.email?.split("@")[0] || "Friend"
        );
      }
    }

    const seenCircleItems = new Set<string>();
    for (const row of rawCircleItems ?? []) {
      const itemObj = Array.isArray(row.items) ? row.items[0] : row.items;
      const sharerObj = Array.isArray(row.sharer) ? row.sharer[0] : row.sharer;
      if (!itemObj || !itemObj.id) continue;
      if (itemObj.owner_id === user.id) continue;
      if (seenCircleItems.has(itemObj.id)) continue;
      seenCircleItems.add(itemObj.id);

      const resolvedOwnerName =
        ownerNameMap.get(itemObj.owner_id) ||
        sharerObj?.full_name ||
        sharerObj?.email?.split("@")[0] ||
        "Circle Friend";

      circleClosetItems.push({
        id: itemObj.id,
        title: itemObj.title,
        category: itemObj.category,
        tags: Array.isArray(itemObj.tags) ? itemObj.tags : [],
        image_url: itemObj.image_url,
        owner_id: itemObj.owner_id,
        ownerName: resolvedOwnerName,
        status: itemObj.status ?? "Available",
        detected_color:
          (itemObj as { detected_color?: string | null }).detected_color ??
          null,
        circleId: row.circle_id,
        circleName: circleNameMap.get(row.circle_id) ?? null,
      });
    }
  }

  const initialCircleId =
    typeof resolvedSearch.circleId === "string" &&
    circleNameMap.has(resolvedSearch.circleId)
      ? resolvedSearch.circleId
      : null;

  const initialPresetItemIds =
    typeof resolvedSearch.preset === "string"
      ? deduplicateItemIds(
          resolvedSearch.preset
            .split(",")
            .map((id) => id.trim().toLowerCase())
        ).slice(0, MAX_LOOKBOOK_ITEMS)
      : [];

  const backHref =
    typeof resolvedSearch.from === "string" &&
    resolvedSearch.from.startsWith("/")
      ? resolvedSearch.from
      : initialCircleId
      ? `/sharedrobe/${initialCircleId}`
      : "/";

  return (
    <OutfitBuilderClient
      currentUserId={user.id}
      myClosetItems={myClosetItems}
      circleClosetItems={circleClosetItems}
      circles={circles}
      initialCircleId={initialCircleId}
      initialPresetItemIds={initialPresetItemIds}
      backHref={backHref}
      savedOutfitsSlot={
        <Suspense fallback={<SavedOutfitsSkeleton />}>
          <SavedOutfitsStream
            userId={user.id}
            myDisplayName={myDisplayName}
            circles={circles}
          />
        </Suspense>
      }
    />
  );
}
