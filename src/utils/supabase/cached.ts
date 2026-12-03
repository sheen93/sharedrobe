import { cache } from "react";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { User } from "@supabase/supabase-js";
import type { UserSizes } from "@/app/sharedrobe/constants";
import { getSupabaseEnv } from "./env";

/**
 * Per-request memoized Supabase server client via React `cache()`.
 * Deduplicates cookie-store instantiation across nested Server Components,
 * Suspense boundaries, and Server Actions invoked within the same RSC render.
 */
export const getCachedServerClient = cache(async () => {
  const { url, anonKey } = getSupabaseEnv();
  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // `setAll` was called from a Server Component, where cookies are
          // read-only. Safe to ignore: src/proxy.ts refreshes the session
          // cookies on every request before rendering.
        }
      },
    },
  });
});

/**
 * Per-request memoized authenticated user lookup via React `cache()`.
 * Prevents duplicate `supabase.auth.getUser()` network round-trips when
 * a page and its streamed `<Suspense>` sections or helper actions both verify auth.
 */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const supabase = await getCachedServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

/**
 * Per-request memoized sizing profile lookup for the active user.
 */
export const getCurrentUserSizes = cache(
  async (userId: string): Promise<UserSizes | null> => {
    if (!userId) return null;
    const supabase = await getCachedServerClient();
    const { data } = await supabase
      .from("profiles")
      .select("top_size, bottom_size, shoe_size")
      .eq("id", userId)
      .maybeSingle();

    if (!data) return null;
    return {
      top_size: data.top_size ?? null,
      bottom_size: data.bottom_size ?? null,
      shoe_size: data.shoe_size ?? null,
    };
  }
);
