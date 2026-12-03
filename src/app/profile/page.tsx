import { redirect } from "next/navigation";
import { getCachedServerClient, getCurrentUser } from "@/utils/supabase/cached";
import ProfileClient from "./ProfileClient";

export default async function ProfilePage() {
  const [supabase, user] = await Promise.all([
    getCachedServerClient(),
    getCurrentUser(),
  ]);

  if (!user) {
    redirect("/login");
  }

  const [
    { data: profile },
    { count: totalItems },
    { count: lentOutItems },
    { count: circlesCount },
    { count: outfitsCount },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, top_size, bottom_size, shoe_size, updated_at")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("items")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", user.id),
    supabase
      .from("items")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", user.id)
      .eq("status", "Lent Out"),
    supabase
      .from("circle_members")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("status", "approved"),
    supabase
      .from("outfits")
      .select("id", { count: "exact", head: true })
      .eq("creator_id", user.id),
  ]);

  const initialFullName =
    profile?.full_name ||
    (user.user_metadata?.full_name as string | undefined) ||
    (user.email ? user.email.split("@")[0] : "");

  return (
    <ProfileClient
      initialFullName={initialFullName}
      email={user.email ?? ""}
      updatedAt={profile?.updated_at || user.updated_at}
      initialTopSize={profile?.top_size || ""}
      initialBottomSize={profile?.bottom_size || ""}
      initialShoeSize={profile?.shoe_size || ""}
      closetStats={{
        totalItems: totalItems ?? 0,
        lentOutItems: lentOutItems ?? 0,
        circlesCount: circlesCount ?? 0,
        outfitsCount: outfitsCount ?? 0,
      }}
    />
  );
}
