// ShareDrobe Vercel-Safe Minimal Service Worker
// Enables PWA installability (beforeinstallprompt) without stale-caching
// /_next/static/* chunks, /api/* routes, or authenticated Supabase traffic.

const LEGACY_CACHE_PREFIXES = ["sharedrobe-", "next-"];

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      try {
        const keys = await caches.keys();
        await Promise.all(
          keys
            .filter((key) =>
              LEGACY_CACHE_PREFIXES.some((prefix) => key.startsWith(prefix))
            )
            .map((key) => caches.delete(key))
        );
      } catch {
        // Ignore cache cleanup errors
      }
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  if (request.cache === "only-if-cached" && request.mode !== "same-origin") return;

  try {
    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;
    if (url.pathname.startsWith("/_next/")) return;
    if (url.pathname.startsWith("/api/")) return;
    if (url.pathname.startsWith("/auth/")) return;

    // Pass-through network-first handler: never serve stale App Router HTML/RSC payloads
    event.respondWith(fetch(request));
  } catch {
    // Allow browser default fetch on malformed URLs
  }
});
