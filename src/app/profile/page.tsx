import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import ProfileClient from "./ProfileClient";

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: profile }] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, top_size, bottom_size, shoe_size, updated_at")
      .eq("id", user.id)
      .maybeSingle(),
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
    />
  );
}
