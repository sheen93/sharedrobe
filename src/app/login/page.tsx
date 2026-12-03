import { redirect } from "next/navigation";
import { sanitizeInternalRedirectPath } from "@/utils/auth/redirect";
import { createClient } from "@/utils/supabase/server";
import LoginClient from "./LoginClient";

export const dynamic = "force-dynamic";

interface LoginPageProps {
  searchParams: Promise<{
    next?: string;
    error?: string;
  }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const resolved = await searchParams;
  const nextPath = sanitizeInternalRedirectPath(resolved?.next, "/");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect(nextPath);
  }

  return (
    <LoginClient
      nextPath={nextPath}
      initialError={typeof resolved?.error === "string" ? resolved.error : null}
    />
  );
}
