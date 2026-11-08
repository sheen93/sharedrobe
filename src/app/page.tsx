import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import MyDrobeClient, { type WardrobeItem } from "./MyDrobeClient";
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
  borrower: { id: string; full_name: string | null; email: string } | null;
  circle_items: Array<{ circle_id: string }> | null;
}

export default async function MyDrobePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [
    { data: rawItems, error },
    { data: profileSizes },
    wishlistRes,
    overdueRes,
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
    supabase
      .from("profiles")
      .select("top_size, bottom_size, shoe_size")
      .eq("id", user.id)
      .maybeSingle(),
    getWishlistItems(),
    getOverdueLentItems(),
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
  }));

  return (
    <MyDrobeClient
      initialItems={initialItems}
      userId={user.id}
      userSizes={profileSizes || null}
      initialWishlistItems={
        wishlistRes.success && wishlistRes.data ? wishlistRes.data : []
      }
      initialOverdueItems={
        overdueRes.success && overdueRes.data ? overdueRes.data : []
      }
    />
  );
}
