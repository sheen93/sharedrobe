import { getCachedServerClient } from "./cached";

/**
 * Supabase client for Server Components, Server Actions and Route Handlers.
 *
 * Uses per-request React `cache()` deduplication under the hood — safe per request
 * and never shared across different requests.
 */
export async function createClient() {
  return getCachedServerClient();
}
