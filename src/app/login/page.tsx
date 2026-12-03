import { redirect } from "next/navigation";
import { sanitizeInternalRedirectPath } from "@/utils/auth/redirect";
import { getCurrentUser } from "@/utils/supabase/cached";
import LoginClient from "./LoginClient";

export const dynamic = "force-dynamic";

interface LoginPageProps {
  searchParams: Promise<{
    next?: string;
    error?: string;
  }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const [resolved, user] = await Promise.all([searchParams, getCurrentUser()]);
  const nextPath = sanitizeInternalRedirectPath(resolved?.next, "/");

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
