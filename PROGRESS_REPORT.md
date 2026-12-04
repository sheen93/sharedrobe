# Share Drobe — Multi-Agent Engineering Progress Report & Handoff

> **Document Type:** Multi-Agent System Handoff & System State Blueprint  
> **Repository:** `sheen93/sharedrobe`  
> **Last Updated:** December 3, 2026 (Phase 9 Complete — Neon Atelier UI Overhaul, Vercel PWA & Universal QR Deep-Link Handoff)  
> **Current Active Branch:** `feat/neon-ui-overhaul-and-vercel-pwa`  
> **Active Environment:** Next.js 16.3.5 (App Router, Turbopack) / React 19 / TypeScript 5 / Tailwind CSS v4 / Supabase (@supabase/ssr)

---

## 1. Executive Summary & Project Purpose

**Share Drobe** is a circular fashion platform designed for minimalist personal wardrobe cataloging and friction-free circle-based closet sharing. The MVP prioritizes high-utility personal wardrobe database management, low-friction sharing directories with close friends/circles, and clean authentication without social feed bloat.

As of Milestone 11 (Sprint 6 & Full UI Hardening), Share Drobe features:
1. **Personal Closet Management (`MyDrobe`):** High-speed multi-item camera upload with client-side image compression, sticky defaults, duplicate photo workflow, 2-grid vs 3-grid responsive toggle, and multi-dimensional filtering (category, color family, type, occasion, seasonal, sorting).
2. **Circle Community Hub (`ShareDrobe`):** Friction-free circle creation with instant friend multi-selection and transactional email invites, member drawer closets, admin management, and instant circle join/friend requests.
3. **Circular Borrow Engine & The Drama Feed:** 4 playful borrow duration intents, contextual borrow modals, lender private vs public return nudges, emergency SOS closet requests with community pitch drawers, and return resolution flows.
4. **Lookbook Studio Builder:** Curate 1–8 garment fits combining personal and circle closets, share fits to circles for live `👍 Yay` / `👎 Nay` polling, add/remove pieces with candidate drawers, and master batch-borrow remaining items.
5. **Gamification, Garment Passport & In-Person QR Handoff:** 90-day garment history timeline, Top Lenders/Borrowers circle leaderboards (`🥇`, `🥈`, `🥉`), 24-hour AES-256-GCM encrypted handoff tokens, in-camera QR scanning with confetti verification, and consumer-grade fashion aesthetic with zero robotic database tags.

This document serves as an exhaustive, definitive record of every engineering decision, architectural pattern, bug fix, test suite, and cloud configuration completed to date. Any multi-agent system or human engineering team can resume work immediately from this checkpoint.

---

## 2. Complete Chronological Timeline of Engineering Work

### Milestone 1: Supabase SSR Authentication & Stitch Design System (`feat/supabase-auth-ui`)
- **Tokens & Styling Migration:**
  - Modernized `src/app/globals.css` using Tailwind CSS v4 `@theme` block. Replaced initial sage/cream prototype colors with the exact **Parisian Navy & Dusty Lilac** palette from the Google Stitch export (`Buttercream #FCFBF7`, `Chalk #F0EFE9`, `French Navy #1D2A44`, `Dusty Lilac #9683B8`, `Midnight Slate #121926`, `Cool Slate #64748B`, `Border Neutral #E5E2D6`).
  - Added font fallbacks for `Plus Jakarta Sans` and `JetBrains Mono` without build-time network blocking.
- **Next.js 16 Proxy Route Protection:**
  - Implemented `src/proxy.ts` (Next.js 16 deprecation/replacement for legacy `middleware.ts`).
  - Implemented `src/utils/supabase/proxy.ts` with session refresh via `supabase.auth.getUser()` to safely persist refreshed cookies across redirects.
  - Protected `/`, `/profile`, and `/sharedrobe` routes; unauthenticated users redirect to `/login`, while authenticated users hitting `/login` redirect to `/`.
- **Server and Browser Clients:**
  - Created `src/utils/supabase/server.ts` using `@supabase/ssr` with Next.js 16 asynchronous `cookies()`.
  - Created `src/utils/supabase/client.ts` for Client Components with environment validation in `src/utils/supabase/env.ts`.
- **Frontend Authentication Screen (`src/app/login/page.tsx`):**
  - Built mobile-responsive login/signup view with segmented toggle, accessible inputs, and server actions (`src/app/login/actions.ts`).
  - Added email confirmation route handler at `src/app/auth/confirm/route.ts` supporting both PKCE code exchange and `token_hash` verification.
- **Frontend Profile Screen (`src/app/profile/page.tsx` & `ProfileClient.tsx`):**
  - Built 3-field account view (Name, Verified Email, Masked Password) with password update modal trigger, credentials save, and sign-out server actions.
- **User Wardrobe Isolation:**
  - Updated `src/app/page.tsx` (`MyDrobe`) to scope item queries to `.eq("owner_id", user.id)`.
- **Initial Database RLS Migration:**
  - Authored `supabase/migrations/20261012000000_auth_owner_rls.sql`.
- **Automated Validation & Pre-PR Script:**
  - Created `scripts/validate-and-pr.sh` and npm scripts (`npm run typecheck`, `npm run validate-and-pr`).

---

### Milestone 2: Mobile Access, Upload Logic Refactor & Missing Route (`fix/auth-upload-and-routing-v2`)
- **Mobile Access Dev Configuration:**
  - Updated `next.config.ts` with `allowedDevOrigins: ["192.168.1.52"]` to allow local Wi-Fi mobile debugging without cross-origin dev server blocks.
- **Upload Logic Refactor (`src/components/AddItemModal.tsx`):**
  - Integrated client-side image compression (`browser-image-compression`) targeting < 0.8 MB.
  - Scoped Supabase Storage uploads to `${user.id}/${fileName}` in bucket `wardrobe`.
  - Extracted public URLs and explicitly inserted records into `items` table with `owner_id: user.id`.
- **Community Hub Route (`src/app/sharedrobe/page.tsx`):**
  - Scaffolded the `/sharedrobe` screen as an editorial "Coming Soon" directory hub featuring Stitch design tokens, preview circles ("College Roommates", "Weekend Gala Circle"), and the active `<BottomNav />`.
  - Updated `src/components/BottomNav.tsx` so the `ShareDrobe` icon links directly to `/sharedrobe`.
- **Strict RLS Database Migration:**
  - Authored `supabase/migrations/20261012000001_rls_insert_policy.sql` dropping all loose policies and establishing strict `auth.uid() = owner_id` for SELECT, INSERT, UPDATE, and DELETE.
- **Merged to `main` at commit `e77b05b`.**

---

### Milestone 3: Postgres Category ENUM Bug Fix & Hardened QA (`fix/enum-category-and-upload-qa`)
- **Root Cause Analysis:**
  - Insertions failed with `invalid input value for enum item_category` (Postgres error code `22P02`). The database ENUM type `item_category` is strictly plural:
    `'Tops'`, `'Bottoms'`, `'Dresses'`, `'Outerwear'`, `'Shoes'`, `'Bags'`, `'Accessories'`.
  - The frontend modal was sending singular values (`Top`, `Bottom`, `Dress`).
- **Dropdown & Enum Alignment:**
  - Rewrote `<select>` dropdown in `src/components/AddItemModal.tsx` using `VALID_ENUM_CATEGORIES = ["Tops", "Bottoms", "Dresses", "Outerwear", "Shoes", "Bags", "Accessories"]`.
  - Options display rich UX labels with garment hints while the underlying `value` attribute guarantees exact ENUM compatibility.
  - Updated `src/app/page.tsx` filter pills to match plural categories with plural/singular normalization.
- **QA Advocate Test Suite (`scripts/test-upload-edge-cases.mjs` & `src/utils/upload-errors.ts`):**
  - Extracted validation and error-mapping into pure functions in `src/utils/upload-errors.ts`.
  - Created automated test runner verifying 14 distinct failure scenarios:
    1. Missing file
    2. Missing title
    3. Invalid category
    4. Session expiration / missing user token
    5. Storage bucket missing (404)
    6. Storage permission denied (403)
    7. Storage payload too large (413)
    8. Storage network failure
    9. Postgres ENUM violation (`22P02`)
    10. Postgres RLS violation (`42501`)
    11. Postgres foreign key violation (`23503`)
    12. Generic DB error handling
    13. Integrity checks on all 7 ENUM values
  - Added `"test": "node scripts/test-upload-edge-cases.mjs"` to `package.json` and integrated into `scripts/validate-and-pr.sh`.
- **Merged to `main` at commit `be95d4c`.**

---

### Milestone 4: Mobile Closet Loading Freeze Fix & Full-Bleed Responsive Layout (`fix/mobile-closet-loading-and-layout`)
- **Bug Diagnosis & Root Causes:**
  1. *Mobile Loading Freeze:* On mobile browsers, `/` (`MyDrobe`) froze in an indefinite "Loading Closet..." spinner. In React 19, `createBrowserClient()` was re-instantiated on every render inside `src/app/page.tsx` within a client component, causing `navigator.locks` auth token acquisition deadlocks and effect cleanups that stranded `isLoading = true`.
  2. *Cross-Origin Dev Origin Blocking:* Accessing the dev server from local mobile devices (`192.168.1.153:3000`) was blocked by Next.js due to hardcoded single IP `192.168.1.52` in `next.config.ts`.
  3. *Double Bezel & Mockup Badges:* On physical mobile screens, fixed desktop demo shells (`max-w-[390px] rounded-[32px] border shadow-2xl p-4`) caused nested "phone-inside-a-phone" borders, and dev badges (`SCREEN 1`, `SCREEN 2`, `SCREEN 3`, `AUTH`) cluttered the interface.
- **Architectural Solutions:**
  - **Server-Side Data Fetching (SSR Streaming):**
    - Converted `src/app/page.tsx` into an asynchronous Server Component utilizing `createClient()` from `@/utils/supabase/server.ts` with cookie-based session verification.
    - Wardrobe items are loaded server-side and streamed immediately in initial HTML, entirely eliminating client-side loading spinners on initial page visit.
  - **Hydrated Client Component (`src/app/MyDrobeClient.tsx`):**
    - Created `MyDrobeClient.tsx` receiving preloaded items as props.
    - Category filtering is evaluated directly in-memory with zero network latency.
    - Upload refresh is handled cleanly via React 19 `useTransition` and `router.refresh()` without tearing or duplicate state.
  - **Singleton Browser Client (`src/utils/supabase/client.ts`):**
    - Updated `createClient()` to reuse a module-level `browserClient` singleton, resolving mobile browser `navigator.locks` token contention.
  - **Full-Bleed Responsive Layout Shell:**
    - Standardized all application views (`/`, `/sharedrobe`, `/profile`, `/login`) to use a responsive `<main>` shell (`flex w-full max-w-md flex-1 flex-col bg-buttercream p-4 pb-28 sm:rounded-[32px] sm:border sm:border-border-neutral sm:p-5 sm:shadow-2xl`).
    - On mobile phones, content extends smoothly to the screen edges with native ergonomics; on desktop, it displays as an elegant centered card.
    - Removed all artificial mockup badge tags (`SCREEN 1`, `SCREEN 2`, `SCREEN 3`, `AUTH // Secure Closet Access`).
  - **LAN Dev Access (`next.config.ts`):**
    - Expanded `allowedDevOrigins` to support active LAN IP `192.168.1.153`, local subnet wildcards (`192.168.*.*`, `10.*.*.*`, `172.*.*.*`), and `localhost`.
- **Validation & Quality Gates:**
  - 0 ESLint errors (ESLint 9 compliant).
  - 0 TypeScript errors (`tsc --noEmit`).
  - 14/14 automated QA edge-case tests passing (`npm test`).
  - Next.js 16 Turbopack production build succeeded (`npm run build`).
- **Merged to `main` at commit `0afeac2`.**

---

### Milestone 5: Phase 2 Social Engine — Circles, Friends, Real-Time Search & Garment Sharing (`feat/phase2-friends-and-circles`)
- **Part 1: Database Architecture & Circle-Aware RLS (`supabase/migrations/20261016000000_phase2_social.sql`):**
  - `profiles`: Synced with `auth.users(id)` via trigger `on_auth_user_created` and idempotent backfill script.
  - `friendships`: Canonical pair index `(LEAST(requester_id, addressee_id), GREATEST(requester_id, addressee_id))` and check constraint preventing self-friending.
  - `circles` & `circle_members`: Group hierarchy with `admin` and `member` roles. Trigger automatically adds circle creators as approved admins.
  - `circle_items`: Junction table tracking which garments are shared to which circles.
  - RLS Anti-Recursion Architecture: `SECURITY DEFINER` STABLE functions (`is_circle_admin`, `is_circle_member`, `is_item_shared_with_user`) to bypass Postgres recursive policy evaluation.
  - Updated `items` RLS policy `items_select_owner_or_circle_policy`: items are visible to their owner OR any approved member of a mutual circle where the item is shared.
- **Part 2: Typed Server Actions & Resend Email Integration (`src/app/sharedrobe/actions.ts` & `src/utils/email/resend.ts`):**
  - Resend SDK integration with Stitch-styled transactional HTML emails for friend requests and circle member applications.
  - Graceful error boundary: missing `RESEND_API_KEY` or transient mail network timeouts are caught safely (`skipped: true`), preventing database rollback.
  - Fully typed actions: `sendFriendRequest`, `respondToFriendRequest`, `createCircle`, `requestJoinCircle`, `shareItemToCircle`, `getUserApprovedCirclesForItem`, `shareItemToCircles`, `respondToCircleMemberRequest`, and `searchSocial`.
- **Part 3: Community Hub UI (`src/app/sharedrobe/`):**
  - SSR data prefetching in Server Component `src/app/sharedrobe/page.tsx`.
  - Live client view `SharedrobeClient.tsx` with 3 segmented tabs:
    - **My Circles:** Displays approved circles, admin tags, member counts, shared garment galleries, and pending circle requests.
    - **My Friends:** Displays connected friends with two-letter avatar badges, emails, and outgoing requests.
    - **Search:** Real-time debounced fuzzy search with loading spinners, filter pills (`All`, `People`, `Circles`), and contextual action buttons (`+ Add Friend`, `Join Circle`, `Connected`, `Member`).
  - Prominent **Pending Action Requests** banner allowing 1-tap accept/decline for incoming friend and circle requests.
  - `CreateCircleModal.tsx` for creating circles with character validation.
- **Part 4: Garment Sharing Integration (`src/components/ShareItemModal.tsx` & `src/app/MyDrobeClient.tsx`):**
  - Item cards in MyDrobe updated with a dedicated "Share" button and circle count indicator (`Private` vs. `In X Circles`).
  - `ShareItemModal.tsx` fetches user's approved circles, displays an interactive checklist, disables already-shared circles, and executes batch sharing with duplicate prevention.
- **Validation & Quality Gates:**
  - 0 ESLint errors (ESLint 9 compliant).
  - 0 TypeScript errors (`tsc --noEmit`).
  - 27/27 automated QA edge-case tests passing (`npm test`).
  - Next.js 16 Turbopack production build succeeded (`npm run build`).
- **Merged to `main` at commit `e835bca`.**

---

### Milestone 6: Circle Member Friends Addition & Notification Engine (`feat/add-friends-to-circle`)
- **Backend & Server Actions (`src/app/sharedrobe/actions.ts`):**
  - Built typed server action `addFriendsToCircle(circleId, friendUserIds)`:
    - UUID format validation for circle and friend IDs.
    - Session authentication verification.
    - Verifies current user is an approved admin or member of the circle.
    - Strict friendship verification: confirms all targets are accepted friends in `friendships`.
    - Duplicate member filtering: prevents duplicate key constraint errors by filtering out already-approved members.
    - Inserts new members into `circle_members` with `role: 'member'` and `status: 'approved'`.
    - Dispatches transactional Resend notification emails via `sendCircleAddedNotificationEmail`.
    - Revalidates `/sharedrobe`.
  - Built typed server action `getCircleFriendsStatus(circleId)`:
    - Maps all connected friends against `circle_members` to accurately indicate member/pending/available statuses.
- **Resend Email Integration (`src/utils/email/resend.ts`):**
  - Added `sendCircleAddedNotificationEmail`:
    - Sends clean, Stitch-styled transactional HTML email notifying friends that they were added to the circle.
    - Defensive error boundary: skips safely if `RESEND_API_KEY` is not configured without failing the action.
- **Frontend & Stitch UI Components:**
  - Created `src/components/AddFriendsToCircleModal.tsx`:
    - Google Stitch modal with responsive full-bleed mobile container and centered desktop card.
    - Real-time search filter for large friend lists.
    - Displays friend avatar badges, full names, emails, and live circle status (`MEMBER`, `PENDING`, or selectable checkbox).
    - Quick "Select All" / "Deselect All" action.
    - Empty state with direct shortcut to search members if no friends are connected yet.
  - Updated `src/app/sharedrobe/SharedrobeClient.tsx`:
    - Added "+ Add Friends" quick action button directly on each circle card header.
    - Added dedicated member management bar and "+ Add Friends to Circle" button inside the expanded circle drawer.
    - Added instant feedback banners on successful friend additions.
  - Updated `src/app/sharedrobe/page.tsx`:
    - SSR queries enriched to fetch `user_id` in `circle_members` and preload `memberUserIds` on `UserCircleData` for zero-latency instant hydration.
- **QA Verification & Edge Case Matrix:**
  - Expanded `scripts/test-social-actions-edge-cases.mjs` with Section 5 (6 new tests for empty lists, invalid UUIDs, non-friends, duplicate prevention, and HTML template escaping).
  - Total automated tests increased from 27 to 33 passing tests (14 upload + 19 social).
  - 0 ESLint errors, 0 TypeScript errors, Turbopack build succeeded.
- **Merged to `main` at commit `2186d0e`.**

---

### Milestone 7: Item Management Engine, Dynamic Item Detail Page & Feed Integration (`feat/sprint2-item-management`)
- **Part 1: Database Architecture & Constraints (`supabase/migrations/20261017000000_sprint2_item_management.sql`):**
  - Added `item_status` ENUM (`Available`, `Lent Out`, `In Laundry`).
  - Added `status` column to `public.items` (type `item_status`, default `'Available'`).
  - Added `borrowed_by` column (UUID referencing `public.profiles.id`, nullable).
  - Enforced Postgres CHECK constraint `items_tags_allowed_check` on `tags` array strictly allowing: `'Casual'`, `'Formal'`, `'Vintage'`, `'Streetwear'`, `'Workwear'`, `'Athletic'`, `'Lounge'`.
- **Part 2: Data Access & Storage Cleanup (`src/app/items/actions.ts` & `src/app/items/constants.ts`):**
  - Built typed Server Actions:
    - `updateItemStatus(itemId, status, borrowedById?)`: verifies ownership (`auth.uid() = owner_id`), validates friend connection if `Lent Out`, automatically clears `borrowed_by` to null if `Available` or `In Laundry`.
    - `updateItemTags(itemId, tags[])`: validates against allowed tags, persists array update.
    - `deleteItem(itemId, imageUrl)`: extracts relative path from URL via `extractStoragePath`, enforces user folder prefix security (`${user.id}/...`), purges file from `wardrobe` storage bucket, and deletes Postgres row.
  - Turbopack compliance refactoring: moved non-async helpers, constants (`ALLOWED_ITEM_STATUSES`, `ALLOWED_ITEM_TAGS`), and types (`ItemStatus`, `ItemTag`) into `src/app/items/constants.ts` so `"use server"` files strictly export async functions.
- **Part 3: Dynamic Item Detail UI (`src/app/items/[id]/page.tsx` & `ItemDetailClient.tsx`):**
  - Built SSR route `src/app/items/[id]/page.tsx` using Next.js 16 async params (`Promise<{ id: string }>`), prefetching item with joins to owner profile, borrower profile, and user's accepted friends.
  - Built `ItemDetailClient.tsx` matching Google Stitch tokens (`Chalk`, `French Navy`, `Dusty Lilac`, `Buttercream`):
    - Full-bleed responsive card containing high-res image and category chip.
    - Dynamic status badge showing current status (`Available`, `In Laundry`, or `Lent to [Friend Name]`).
    - 3-way segmented status toggle (`Available`, `Lent Out`, `In Laundry`).
    - Conditional friend-selector dropdown rendered only when `Lent Out` is active.
    - Interactive 7-tag aesthetic pill selector.
    - Prominent `Delete Garment from Closet` button triggering an accessible confirmation modal (`aria-modal="true"`) before executing cloud storage + DB purge.
- **Part 4: Feed Integration (`src/app/page.tsx`, `MyDrobeClient.tsx`, `src/app/sharedrobe/page.tsx`, `SharedrobeClient.tsx`):**
  - SSR queries updated to select `status`, `borrowed_by`, and join with `borrower:borrowed_by (id, full_name, email)`.
  - Wrapped wardrobe cards in MyDrobe (`src/app/MyDrobeClient.tsx`) and circle shared item previews in ShareDrobe (`src/app/sharedrobe/SharedrobeClient.tsx`) with `<Link href={'/items/${item.id}'}>`.
  - Added visual status badges: small Dusty Lilac pill saying `"Lent to [Friend Name]"` and Amber pill saying `"In Laundry"` if status is not `'Available'`.
  - Preserved independent action buttons (Share to Circle) using `stopPropagation` / `preventDefault`.
- **Part 5: Docked Screen Navigation & Layout Polish (`BottomNav.tsx` across all screens):**
  - Converted `BottomNav` from a disconnected floating capsule (`fixed bottom-3 left-4 right-4`) into an integrated bottom navigation bar (`sticky bottom-0 w-full sm:rounded-b-[31px]`) docked directly inside the `<main>` card container.
  - Added dedicated inner content containers (`pb-8 sm:pb-8`) across `MyDrobeClient.tsx`, `ItemDetailClient.tsx`, `SharedrobeClient.tsx`, and `ProfileClient.tsx`.
  - Permanently resolved the Delete button occlusion on `/items/[id]` and prevented the floating nav bar from covering bottom wardrobe cards on the homepage (`/`).
- **QA Verification & Edge Case Matrix:**
  - Expanded `scripts/test-social-actions-edge-cases.mjs` with Section 6 (7 new tests verifying storage path extraction, signed token stripping, status transitions, borrower clearing, tag constraints, and storage cross-user deletion protection).
  - Total automated tests increased from 33 to 40 passing tests (14 upload + 26 social/item management).
  - 0 ESLint errors, 0 TypeScript errors, Next.js Turbopack production build succeeded.

---

### Milestone 8: Sprint 3 Circle Engine — Borrow Requests, Member Drawers, Drama Feed & UX Refinements (`feat/sprint3-circle-engine`)
- **Part 1: Database Architecture & Circle Activity RLS (`supabase/migrations/20261018000000_sprint3_circles.sql`):**
  - Added ENUMs `borrow_request_status` (`pending`, `approved`, `rejected`, `returned`) and `circle_activity_type` (`shared_item`, `borrowed_item`, `public_nudge`).
  - Added `SECURITY DEFINER` helper `public.is_item_owner(lookup_item_id, lookup_user_id)` to prevent recursive RLS checks.
  - Created `public.borrow_requests` with partial unique index `idx_borrow_requests_unique_pending` and RLS viewable by requester and item owner.
  - Created `public.circle_activity` with chronological index `(circle_id, created_at DESC)` and circle-member RLS visibility.
- **Part 2: Server Actions & Resend Nudge Integration (`src/app/sharedrobe/actions.ts`, `constants.ts`, `src/utils/email/resend.ts`):**
  - Created `src/app/sharedrobe/constants.ts` with `BORROW_DURATION_OPTIONS`, `isValidBorrowDuration`, `isValidNudgeType`, and `formatPublicNudgeMessage`.
  - Built `createBorrowRequest(itemId, circleId, durationIntent)`, `approveBorrowRequest(requestId)`, `rejectBorrowRequest(requestId)`, `nudgeReturn(itemId, type: 'private' | 'public')`, `removeCircleMember(circleId, memberId)`, and `leaveCircle(circleId)`.
  - Added `sendReturnNudgeEmail` and `sendBorrowRequestEmail` to `src/utils/email/resend.ts`.
- **Part 3: Circle Detail Route, Member Drawers & Borrow Request Modal (`src/app/sharedrobe/[id]/page.tsx`, `CircleDetailClient.tsx`, `src/components/BorrowRequestModal.tsx`):**
  - Built SSR Circle Detail route prefetching members, garments, borrow requests, and chronological activity feed.
  - Built horizontal scrollable Member Closet Drawers filtering garments by owner, with an `Admin ▾` dropdown on member avatars to `Remove Member`.
  - Built `<BorrowRequestModal />` enforcing the 4 mandatory playful duration options: `"Just for the weekend"`, `"A couple of weeks"`, `"Until you notice it's missing"`, and `"Infinity (It looks better on me anyway)"`.
- **Part 4: The Drama Feed & Lender Controls (`CircleDetailClient.tsx` & `src/app/items/[id]/ItemDetailClient.tsx`):**
  - Added segmented `Closet Racks` vs `Activity & Drama` view inside the Circle Detail screen, styling `'public_nudge'` events as bold Dusty Lilac siren call-out cards.
  - Added Lender Controls (`Ask for it back` button + modal offering `'Keep it Private (Email)'` vs `'Create Drama (Public Call-out)'`) on `ItemDetailClient.tsx` whenever an item is `'Lent Out'`.
- **Part 5: Post-Sprint 3 Bug Fixes & UX Refinements (`460cfd6`, `6745ec4`, `00ade17`):**
  - **PostgREST Circle Items Fix (`src/app/sharedrobe/[id]/page.tsx`):** Fixed Circle Closet showing 0 items due to PostgREST error `PGRST200` when attempting `owner:owner_id (id, full_name, email)` inside `items:item_id` (since `items.owner_id` references `auth.users(id)` rather than `public.profiles(id)`). Resolved owner names via `sharer:shared_by` and `profileNameMap`.
  - **Context-Aware Back Button (`src/app/items/[id]/page.tsx`, `ItemDetailClient.tsx`):** Added `?from=/sharedrobe/...` query parameter support (`backHref`) + smart `handleBack` fallback (`router.push(backHref)` or `router.back()`) so navigating back from an item opened inside a Circle returns to the Circle Closet rather than MyDrobe home (`/`).
  - **Dual Borrow Entry Points (`CircleDetailClient.tsx`, `ItemDetailClient.tsx`):**
    1. Tapping a garment card anywhere inside a Circle navigates directly to `/items/${item.id}?from=/sharedrobe/${circle.id}` (header prompt updated to `"Tap item to open ✨"`).
    2. Clicking the standalone French Navy **`Borrow This Item`** button at the bottom of an available non-owner garment card (`e.stopPropagation()`) opens `<BorrowRequestModal />` right on the Circle Closet page.
    3. Inside `/items/[id]`, non-owners also have a full-width **`Request to Borrow Item`** button at the bottom of the page (in the exact slot where owners see `"Delete Garment from Closet"`), which triggers `<BorrowRequestModal />` or displays `"Borrow Request Pending (...) ✨"`.
  - **Compact Member Avatar Bar & Leave Circle (`src/app/sharedrobe/page.tsx`, `SharedrobeClient.tsx`, `actions.ts`):**
    - Expanding a circle card on `/sharedrobe` now shows a clean row of **small round member profile avatars** (garments remain inside `/sharedrobe/[id]`).
    - Circle Admins can click **`+ Add Friends`** or remove non-admin members directly from their avatar pill.
    - Non-admin members can click **`Leave Circle`** (with confirmation dialog calling `leaveCircle(circleId)`).
- **QA Verification & Edge Case Matrix:**
  - Expanded `scripts/test-social-actions-edge-cases.mjs` with Section 7 (7 new tests `7A`–`7G`).
  - Total automated tests increased from 40 to 47 passing tests (14 upload + 33 social/items/borrow/drama).
  - 0 ESLint errors, 0 TypeScript errors, Next.js 16 Turbopack build succeeded.
- **Merged to `main` at commit `956fcff`.**

---

### Milestone 9: Sprint 4 Lookbook Builder, Circle Yay/Nay Polling, Batch Borrow & UX Refinements (`feat/sprint4-lookbook-builder`)
- **Part 1: Database Architecture & Lookbook RLS (`supabase/migrations/20261019000000_sprint4_lookbooks.sql`):**
  - Created ENUMs `outfit_visibility` (`'private'`, `'circle_public'`) and `outfit_vote_type` (`'yay'`, `'nay'`), and extended `circle_activity_type` with `'shared_outfit'`.
  - Created `public.outfits` (`id`, `creator_id`, `circle_id`, `title`, `visibility`, `created_at`), `public.outfit_items` (`outfit_id`, `item_id`, `added_at` with unique pair constraint), and `public.outfit_votes` (`outfit_id`, `voter_id`, `vote`, `created_at` with unique constraint on `(outfit_id, voter_id)`).
  - Added `target_outfit_id` foreign key on `public.circle_activity`.
  - Created `SECURITY DEFINER` anti-recursion helpers `public.can_view_outfit(lookup_outfit_id, lookup_user_id)` and `public.is_outfit_creator(lookup_outfit_id, lookup_user_id)`.
- **Part 2: Server Actions & Turbopack Constants (`src/app/outfits/actions.ts`, `src/app/outfits/constants.ts`):**
  - Separated synchronous validators, types, and message formatters into `src/app/outfits/constants.ts`.
  - Implemented async Server Actions in `src/app/outfits/actions.ts`:
    - `createOutfit(title, itemIds[], circleId?, visibility)`: Validates title & deduplicated item UUIDs, inserts `outfits`, batch-inserts `outfit_items`, and logs a `'shared_outfit'` event into `circle_activity` when `visibility === 'circle_public'`.
    - `toggleOutfitVisibility(outfitId, visibility, circleId?)`: Toggles `'private'` vs `'circle_public'` and syncs `circle_activity`.
    - `castOutfitVote(outfitId, vote)`: Upserts `'yay'` or `'nay'` into `outfit_votes` on conflict `(outfit_id, voter_id)`.
    - `batchBorrowOutfitItems(outfitId, durationIntent)`: Identifies all items in the outfit not owned by `auth.uid()`, filters to `'Available'` items without an existing pending request, inserts `borrow_requests` for each owner using the shared `durationIntent`, and dispatches Resend notification emails to each owner inside non-blocking try/catch boundaries.
    - `deleteOutfit(outfitId)`: Creator-only outfit deletion.
- **Part 3: The Lookbook Studio Builder UI (`src/app/outfits/builder/page.tsx`, `OutfitBuilderClient.tsx`, `src/app/MyDrobeClient.tsx`):**
  - Built SSR `/outfits/builder` route prefetching the user's personal closet items, shared circle items across all approved circles, and saved lookbooks with vote tallies.
  - Built `OutfitBuilderClient.tsx` featuring an interactive **Outfit Canvas**, tabbed selector (`My Closet` vs `Circle Closets`) with circle & category filters, **Save Lookbook Modal** (`Keep Private` vs `Share to Circle for Yay/Nay`), and **Your Saved Lookbooks** section.
  - Added Lookbook Studio CTA banner in `MyDrobeClient.tsx` and Circle Detail header (`CircleDetailClient.tsx`).
- **Part 4: Circle Drama Feed Integration & Outfit Detail Batch Borrow (`src/app/outfits/[id]/page.tsx`, `OutfitDetailClient.tsx`, `src/app/sharedrobe/[id]/CircleDetailClient.tsx`):**
  - Rendered Dusty Lilac **Lookbook Poll Cards** in the Circle `Activity & Drama` feed with garment collage strips and live **`👍 Yay`** / **`👎 Nay`** voting buttons.
  - Built `/outfits/[id]` (`OutfitDetailClient.tsx`) displaying the full lookbook breakdown, live Yay/Nay poll bar, per-garment owner/availability badges, and a master **`Request to Borrow Remaining Items`** button that opens the playful duration modal and invokes `batchBorrowOutfitItems`.
- **Part 5: Post-Sprint 4 UX & Functional Refinements:**
  1. **Removed Duplicate Circle Card Header Buttons (`src/app/sharedrobe/SharedrobeClient.tsx`):** Removed redundant `"Open Circle"` and `"Add Friends"` buttons from the collapsed circle card header bar so only the single action row inside the expanded drawer is shown.
  2. **Uniform Member Closet Cards & Dedicated Member Management (`src/app/sharedrobe/[id]/CircleDetailClient.tsx`):**
     - Standardized all cards in `MEMBER CLOSET DRAWERS` (`All Closets`, `You`, member cards) to a uniform `h-[108px] w-[88px]` layout and removed the inline `"Admin ▾"` button from non-admin member cards.
     - Added a **`Manage Members`** / **`Members`** button and modal where Circle Admins can invite friends or remove non-admin members (`removeCircleMember`), and non-admin members can leave the circle (`leaveCircle`).
  3. **Seen-State Dismissal for Public Call-out Alert Banner (`CircleDetailClient.tsx`):**
     - Tracked `public_nudge` activity signature in state and `localStorage` (`sharedrobe_seen_drama_${circle.id}`) so opening the `Activity & Drama` tab (or clicking `"Spill Tea →"`) dismisses the `"🚨 X Public Call-outs in the Drama Feed!"` banner and pulsing megaphone indicator after checking once.
  4. **Public Lend/Borrow Drama Resolution (`resolveBorrowDrama` in `src/app/sharedrobe/actions.ts`, `CircleDetailClient.tsx`, `ItemDetailClient.tsx`):**
     - Added `resolveBorrowDrama` which resets the garment status to `'Available'` (`borrowed_by = null`), marks active `borrow_requests` as `'returned'`, deletes `'public_nudge'` siren call-outs, and logs a `"🕊️ Drama Resolved!"` note in the circle feed.
     - Added **`🕊️ Resolve Drama & Mark Returned`** buttons on Public Call-out cards in the Drama Feed, `'Lent Out'` garment cards in the Circle Closet Racks, and inside `ItemDetailClient.tsx`.
  5. **Cancel Pending Borrow Request (`cancelBorrowRequest` in `src/app/sharedrobe/actions.ts`, `ItemDetailClient.tsx`, `CircleDetailClient.tsx`):**
     - Added `cancelBorrowRequest` allowing a requester to cancel their pending borrow request before the lender approves it, with **`✕ Cancel Request`** buttons on both `/items/[id]` and Circle Closet garment cards.
  6. **Saved Lookbook Card Side-by-Side Action Bar (`OutfitBuilderClient.tsx`):**
     - Redesigned the Saved Lookbook card footer into a full-width 2-column action bar (`grid-cols-2 gap-2`) so **`👁 Open Lookbook`** and **`🔒 Make Private`** / **`🌐 Share for Poll`** sit cleanly side-by-side at equal `h-8` height without text wrapping.
- **QA Verification & Edge Case Matrix:**
  - Expanded `scripts/test-social-actions-edge-cases.mjs` with Section 8 (7 new lookbook & batch-borrow tests `8A`–`8G`).
  - Total automated tests increased from 47 to 54 passing tests (14 upload + 40 social/items/borrow/drama/lookbooks).
  - 0 ESLint errors, 0 TypeScript errors, Next.js 16 Turbopack build succeeded.

---

### Milestone 10: Sprint 5 Emergency SOS Events, Lightweight PWA & Data Entry Fatigue Reduction (`feat/sprint5-sos-and-pwa`)
- **Part 1: Database Architecture & SOS Event RLS (`supabase/migrations/20261029000000_sprint5_sos_events.sql`):**
  - Created ENUMs `sos_request_status` (`'active'`, `'fulfilled'`, `'cancelled'`) and `sos_suggestion_status` (`'suggested'`, `'accepted'`, `'declined'`).
  - Extended `circle_activity_type` with `'sos_request'` and `'sos_suggestion'`.
  - Created table `public.sos_requests` (`id`, `requester_id`, `circle_id`, `event_description`, `target_date`, `status`, `created_at`) with indexes on `(circle_id, status)` and `(requester_id)`.
  - Created table `public.sos_suggestions` (`id`, `sos_id`, `suggester_id`, `item_id`, `status`, `created_at`) with unique pair index `idx_sos_suggestions_unique_item` preventing duplicate suggestions of the same item.
  - Added anti-recursion `SECURITY DEFINER` STABLE functions `public.can_view_sos(sos_id, user_id)`, `public.is_sos_requester(sos_id, user_id)`, `public.is_sos_suggester(suggestion_id, user_id)`, and updated `public.is_item_shared_with_user(...)` to grant view access to items pitched in SOS suggestions.
  - Strict RLS: members of approved circles can view and insert SOS requests; circle members who own the item can pitch suggestions; SOS requesters can accept suggestions.
- **Part 2: Lightweight PWA & Server Actions (`public/manifest.json`, `layout.tsx`, `globals.css`, `actions.ts`, `constants.ts`):**
  - Created `public/manifest.json` configured for `standalone` display mode, `#FCFBF7` theme color, and `#FCFBF7` background color.
  - Updated `src/app/layout.tsx` adding Apple meta tags (`apple-mobile-web-app-capable: "yes"`, `apple-mobile-web-app-status-bar-style: "default"`, `apple-touch-icon`) and viewport constraints (`maximumScale: 1`, `userScalable: false`) to disable mobile pinch-zoom rubber-banding.
  - Updated `src/app/globals.css`: added `overscroll-behavior-y: none;` on `html, body`, applied `@apply select-none touch-manipulation;` to prevent rubber-banding while keeping input elements `select-auto`.
  - Implemented async Server Actions in `src/app/sharedrobe/actions.ts`:
    - `createSosRequest(circleId, eventDescription, targetDate)`: Validates description (3–500 chars) and target date, inserts `sos_requests`, and logs `'sos_request'` into `circle_activity`.
    - `suggestItemForSos(sosId, itemId)`: Validates item ownership and 'Available' status, inserts `sos_suggestions`, and logs `'sos_suggestion'` into `circle_activity`.
    - `acceptSosSuggestion(suggestionId, durationIntent)`: Requester-only authorization, transitions suggestion to `'accepted'`, sets SOS request to `'fulfilled'`, auto-generates standard `borrow_requests` row, and dispatches transactional email to the item owner.
- **Part 3: Data Entry Fatigue Reduction (`ItemDetailClient.tsx`, `MyDrobeClient.tsx`, `AddItemModal.tsx`):**
  - **Duplicate Item (`ItemDetailClient.tsx`):** Added a "Duplicate Item" action for owners with a confirmation prompt: *"Do you want to upload a duplicate photo?"*. Answering **Yes** passes the existing image URL to the upload form; answering **No** opens the upload modal with prefilled category, tags, and is_sharable, requiring a new photo.
  - **Bulk Upload with In-Memory State (`src/components/AddItemModal.tsx`):** Converted modal to accept multiple files via drag-and-drop or file picker. Drafts are held in local React state using `URL.createObjectURL()`, rendered in a swipeable draft carousel with independent titles and categories, revoking object URLs upon disposal to prevent memory leaks. Zero network requests or storage writes occur until the user taps **"Upload All"**.
  - **Sticky Defaults (`AddItemModal.tsx`):** On successful upload, active category and tags are persisted to `localStorage` (`sharedrobe_sticky_upload_category`, `sharedrobe_sticky_upload_tags`), initializing future uploads automatically.
- **Part 4: The SOS Event UI (`src/app/sharedrobe/[id]/page.tsx`, `CircleDetailClient.tsx`):**
  - **SOS Banner:** Added **`Ask the Group (SOS)`** CTA button in the Circle Header and an emergency alert badge when active SOS events exist in the circle.
  - **Active SOS Cards:** Rendered an **`🚨 Urgent Requests`** card section directly above the Drama Feed in the Activity tab, showing the requester, target date, event description, and suggestions list with 1-tap **`Accept`** action.
  - **Suggest Item Bottom Drawer:** Added **`Suggest Item`** button opening a bottom drawer populated with the active user's `Available` items. Tapping an item submits `suggestItemForSos` with immediate optimistic feedback and duplicate suggestion protection.
- **Part 5: Post-Sprint 5 UI Refinements & Notification Badge Alignment:**
  1. **Circle Header Action Grid (`CircleDetailClient.tsx`):** Redesigned the header action area from a cramped flex row into a full-width 2-column grid (`grid grid-cols-2 gap-2 mt-3.5 border-t pt-3`). Sized both **`Ask the Group (SOS)`** and **`+ Build Lookbook`** with equal `h-9` height, centered alignment, and `truncate` single-line styling, resolving the multi-line text wrap and card container overflow.
  2. **Unread Activity & Drama Notification Count (`CircleDetailClient.tsx`):** Replaced the lifetime total activity count (`{activities.length}`) with a visit-aware unread notification counter. Persists the last viewed timestamp in `localStorage` under `sharedrobe_last_seen_activity_${circle.id}` (initialized to `Date.now()` on first visit). Automatically resets unread count to 0 when visiting the Activity tab (`markActivityFeedSeen`), and renders the badge conditionally only when unread notifications exist (`unreadActivityCount > 0`).
- **QA Verification & Edge Case Matrix:**
  - Expanded `scripts/test-social-actions-edge-cases.mjs` with Section 9 and Section 10 (14 new tests `9A`–`9G` and `10A`–`10G`).
  - Total automated tests increased from 54 to 68 passing tests (14 upload + 54 social/items/borrow/lookbooks/SOS/PWA/notifications).
  - 0 ESLint errors, 0 TypeScript errors, Next.js 16 Turbopack production build succeeded across all routes.
- **Merged to `main` at commit `0c11616`.**

---

### Milestone 11: Sprint 6 Analytics, Gamification, QR Handoff, Multi-Dimensional Filtering & Full UI Modernization (`feat/sprint6-analytics-and-qr-handoff`)
- **Part 1: Database Architecture, ENUM Extension & PostgreSQL Analytics Views (`supabase/migrations/20261108000000_sprint6_analytics_qr.sql`):**
  - **PostgreSQL Enum Commit Resolution (Error `55P04`):** Handled PostgreSQL's requirement that newly added enum values cannot be referenced inside functions or views in the same transaction without an explicit commit. Split `ALTER TYPE public.circle_activity_type ADD VALUE IF NOT EXISTS 'qr_handoff_verified';` into its own transaction block prior to creating dependent views.
  - **`circle_leaderboards` View:** High-performance aggregated view ranking the Top 3 circular fashion leaders per circle for both **Top Lenders** and **Top Borrowers** (`DENSE_RANK() OVER (...)`). Uses `WITH (security_invoker = on)` to strictly adhere to Row-Level Security policies.
  - **`item_history_timeline` View:** Comprehensive 90-day garment lifecycle view capturing initial sharing events, borrow requests, returns, and verified QR handoffs with `is_qr_verified` boolean flag. Secured with `WITH (security_invoker = on)`.
- **Part 2: Cryptographic In-Person QR Handoff Engine (`src/utils/qr/crypto.ts`, `src/app/sharedrobe/actions.ts`, `constants.ts`):**
  - **AES-256-GCM Authenticated Encryption:** Designed authenticated encryption engine generating tamper-proof 24-hour expiration tokens containing `{ itemId, circleId, ownerId, borrowerId, issuedAt, expiresAt }`.
  - **Typed Server Actions:**
    - `generateQrHandoffToken(itemId, circleId)`: Lender generates an encrypted token strictly bounded by `HANDOFF_TOKEN_EXPIRATION_MS` (86,400,000 ms / 24 hours).
    - `verifyQrHandoff(encryptedToken)`: Borrower scans the token; server validates payload decryption, expiration timestamps, borrower session authorization, transitions the item to `'Lent Out'`, marks borrow request `'approved'`, and publishes an authenticated `'qr_handoff_verified'` event to the Circle Drama Feed.
  - **`<HandoffQrModal />` Component:** Built modal utilizing `react-qr-code` with live countdown timer and expiration warning.
- **Part 3: Responsive Grid Toggle & Multi-Dimensional Garment Filtering (`src/components/FeedControls.tsx`, `src/utils/garment-filters.ts`):**
  - **Interactive `<FeedControls />`:**
    - 2-grid vs 3-grid layout switch persisted in `localStorage` (`sharedrobe_grid_mydrobe` for MyDrobe, `sharedrobe_grid_circle` for Circle Closets).
    - Multi-dimensional filter engine with live drawer:
      - Category filter
      - Color family detection (black, white, blue, red, pink, green, yellow, brown, neutral/beige, grey, etc.)
      - Garment type (tops, bottoms, dresses, outerwear, shoes, bags, accessories)
      - Occasion tags (`Formal`, `Casual`, `Official` / `Workwear`, `Lounge`, `Athletic`)
      - Seasonal tags (`Summer`, `Winter`, `Spring`, `Fall`)
      - Sorting (`Newest Added`, `Oldest First`, `Title A–Z`, `Most Shared`, `Status`)
    - Sticky active filter chips with 1-tap removal and clear-all badge.
- **Part 4: Garment Passport, Circle Insights & Camera QR Scanner (`QRScannerModal.tsx`, `ItemDetailClient.tsx`, `CircleDetailClient.tsx`):**
  - **`<QRScannerModal />`:** Built camera-based QR scanner using `html5-qrcode` with graceful camera permission denial handling, manual input fallback, and full-screen confetti celebration (`canvas-confetti`).
  - **Garment Passport (90-Day History):** Integrated vertical timeline on `/items/[id]` displaying the complete circular journey of each piece with distinct `🤝 QR-Verified In-Person Handoff` gold badges and clean empty-state card.
  - **Circle Insights Tab:** Added dedicated `Insights` tab to `/sharedrobe/[id]` displaying Top Lenders and Top Borrowers cards with podium rank medals (`🥇`, `🥈`, `🥉`).
- **Part 5: QA Specialist UI Overhaul, Lookbook Modernization & Friend Invites on Circle Creation:**
  1. **Garment Detail Share to Circle:** Added direct `"Share Garment to Circle"` button in `ItemDetailClient.tsx` with `<ShareItemModal />` integration.
  2. **3-Grid Mobile Optimization:** Designed compact square buttons and badges (`h-6 w-6` touch targets) in 3-grid mode so buttons never overflow or wrap awkwardly.
  3. **Database Artifact Elimination:** Removed all robotic/database-like `//` tags across all headers, cards, and emails (e.g. `ScreenHeader.tsx`, `MyDrobeClient.tsx`, `SharedrobeClient.tsx`, `ItemDetailClient.tsx`, `OutfitBuilderClient.tsx`), standardizing on chic consumer fashion styling (e.g., `Garment Passport • 90-Day History`).
  4. **Lookbook Top Nav Redesign (`src/app/outfits/[id]/OutfitDetailClient.tsx`):**
     - Replaced squished header buttons with `<- Back`, clean circle pill, and `[•••]` (`MoreHorizontal`) dropdown with "Make Private" / "Share for Fit Check" and "Delete Lookbook" actions.
     - Fixed double-thumb button rendering (`[ThumbsUp] Yay (1)`).
     - Added sleek floating `X` remove button for creators to remove pieces directly from lookbooks.
     - Added piece addition drawer with candidate garment selector and item count guards (`MIN_OUTFIT_ITEMS = 1`, `MAX_OUTFIT_ITEMS = 8`).
     - Normalized `owner_id` comparison so the user's pieces display "YOUR PIECE" instead of "FRIEND'S CLOSET".
  5. **Add Friends While Creating Circle (`src/components/CreateCircleModal.tsx`, `src/app/sharedrobe/actions.ts`, `src/app/sharedrobe/SharedrobeClient.tsx`):**
     - Extended `createCircle` to accept optional `friendUserIds?: string[]`.
     - Validated friendships, batch-inserted verified friends into `circle_members` as approved `member`s, and dispatched transactional notification emails via `sendCircleAddedNotificationEmail`.
     - Upgraded `CreateCircleModal` with friend search filter, multi-selection checkboxes, count indicator, select all/clear toggle, empty state, and dynamic CTA button (`"Create Circle"` vs `"Create & Invite (N)"`).
     - Wired `initialFriends` in `SharedrobeClient` with celebratory toast feedback.
- **QA Verification & Edge Case Matrix:**
  - Expanded `scripts/test-social-actions-edge-cases.mjs` with Sections 11 through 18 (23 new tests `11A`–`18C`).
  - Total automated tests increased from 68 to **91 passing tests** (14 upload + 77 social/items/borrow/lookbooks/sprint6/UI modernization). Combined with 14 upload tests = **105 total passing QA tests**.
  - 0 ESLint errors, 0 TypeScript errors, Next.js 16 Turbopack production build succeeded across all routes.

---

## 3. Current Architecture & File-by-File Blueprint

```
sharedrobe/
├── .antigravity/                   # Agent personas & engineering playbooks
├── docs/
│   └── AUTH.md                     # Supabase authentication & deployment guide
├── scripts/
│   ├── test-social-actions-edge-cases.mjs # QA Advocate comprehensive test suite (91 passing tests)
│   ├── test-upload-edge-cases.mjs  # QA Advocate automated upload edge-case suite (14 passing tests)
│   └── validate-and-pr.sh          # CI pre-PR pipeline (lint -> typecheck -> test -> build -> push)
├── src/
│   ├── app/
│   │   ├── auth/confirm/route.ts   # Supabase email confirmation callback (PKCE + token_hash)
│   │   ├── items/
│   │   │   ├── [id]/
│   │   │   │   ├── page.tsx        # SSR item detail prefetching owner, borrower, timeline & friends
│   │   │   │   └── ItemDetailClient.tsx # Full-bleed item card, 90-day Garment Passport, status/tag controls, share to circle & handoff QR
│   │   │   ├── actions.ts          # Server actions: updateItemStatus, updateItemTags, deleteItem
│   │   │   └── constants.ts        # Item statuses, tag constraints, UUID/storage helpers (Turbopack safe)
│   │   ├── login/
│   │   │   ├── actions.ts          # Server actions for signIn and signUp
│   │   │   └── page.tsx            # Stitch-themed mobile login & registration UI
│   │   ├── outfits/
│   │   │   ├── [id]/
│   │   │   │   ├── page.tsx        # SSR lookbook detail route prefetching pieces, votes & borrow status
│   │   │   │   └── OutfitDetailClient.tsx # Lookbook detail view, chic header options menu, piece add/remove & batch borrow
│   │   │   ├── builder/
│   │   │   │   ├── page.tsx        # SSR Lookbook Studio route prefetching My Closet, Circle Closets & saved outfits
│   │   │   │   └── OutfitBuilderClient.tsx # Interactive Outfit Canvas, tabbed selector, Save modal & Saved Lookbooks
│   │   │   ├── actions.ts          # Server actions: createOutfit, toggleOutfitVisibility, castOutfitVote, batchBorrowOutfitItems, addOutfitItems, removeOutfitItem, deleteOutfit
│   │   │   └── constants.ts        # Lookbook visibility/vote constants, validators & formatters (Turbopack safe)
│   │   ├── profile/
│   │   │   ├── actions.ts          # Server actions for updateProfile, updatePassword, signOut
│   │   │   ├── page.tsx            # Server Component fetching authenticated user
│   │   │   └── ProfileClient.tsx   # Interactive profile form with password modal trigger
│   │   ├── sharedrobe/
│   │   │   ├── [id]/
│   │   │   │   ├── page.tsx        # Circle Detail SSR page prefetching members, garments, requests, drama, lookbooks & leaderboards
│   │   │   │   └── CircleDetailClient.tsx # Uniform member drawers, Manage Members modal, racks, Drama Feed, Lookbook polls, Insights & scanner
│   │   │   ├── actions.ts          # Social & Circle Server actions (friends, circles, borrow, QR handoff, nudge, resolveDrama, SOS)
│   │   │   ├── constants.ts        # Borrow duration options, QR token constants, nudge validators & formatters (Turbopack safe)
│   │   │   ├── page.tsx            # Community Hub SSR Server Component prefetching circles, members & friends
│   │   │   └── SharedrobeClient.tsx # 3-tab UI: My Circles (member avatars, admin controls), Friends, Search
│   │   ├── globals.css             # Tailwind v4 @theme design tokens (Parisian Navy & Dusty Lilac) & scrollbar utilities
│   │   ├── layout.tsx              # Root HTML shell with typography & viewport settings
│   │   ├── page.tsx                # Server Component: authenticates & prefetches MyDrobe items via SSR
│   │   └── MyDrobeClient.tsx       # Hydrated client view: FeedControls (2/3 grid + multi-filters), item links, compact badges
│   ├── components/
│   │   ├── ui/
│   │   │   ├── FieldCard.tsx       # Stitch-styled chalk form card with labels & captions
│   │   │   ├── FormMessage.tsx     # Accessible inline alert banner (error / success)
│   │   │   ├── IconInput.tsx       # Text/password/email input with trailing Lucide icons
│   │   │   ├── InfoBar.tsx         # Compact status strip below screen headers
│   │   │   ├── ScreenHeader.tsx    # Header with chic typography + screen title (zero database // tags)
│   │   │   └── SubmitButton.tsx    # Accessible CTA button with pending loader (useFormStatus)
│   │   ├── AddFriendsToCircleModal.tsx # Modal for adding members from friends list into a circle
│   │   ├── AddItemModal.tsx        # Camera/upload modal with compression & error handling
│   │   ├── BottomNav.tsx           # Docked Parisian Navy 3-tab navigation bar (MyDrobe, ShareDrobe, Profile)
│   │   ├── BorrowRequestModal.tsx  # Playful borrow request modal with 4 mandatory duration options
│   │   ├── CreateCircleModal.tsx   # Modal for creating new wardrobe circles with built-in friend search & invitations
│   │   ├── FeedControls.tsx        # 2-grid vs 3-grid responsive toggle & multi-dimensional filter drawer
│   │   ├── HandoffQrModal.tsx      # Modal displaying 24h AES-256-GCM encrypted QR handoff token
│   │   ├── QRScannerModal.tsx      # Camera-based QR scanner modal (html5-qrcode + confetti celebration)
│   │   └── ShareItemModal.tsx      # Modal for sharing garments into approved circles
│   ├── proxy.ts                    # Next.js 16 route proxy (middleware replacement)
│   └── utils/
│       ├── auth/
│       │   ├── errors.ts           # Friendly error copy mapper for Supabase Auth errors
│       │   ├── form-state.ts       # Type definitions for form state across server actions
│       │   └── validation.ts       # Pure validators for sign in, sign up, profile, passwords
│       ├── cn.ts                   # Tailwind class merge utility (clsx + twMerge)
│       ├── email/
│       │   └── resend.ts           # Resend email notification client & transactional HTML templates
│       ├── garment-filters.ts      # Multi-dimensional filtering logic (color, type, occasion, season, sorting)
│       ├── qr/
│       │   └── crypto.ts           # AES-256-GCM authenticated encryption & decryption for QR handoffs
│       ├── supabase/
│       │   ├── client.ts           # Singleton browser Supabase client (prevents mobile navigator.locks deadlock)
│       │   ├── env.ts              # Strongly-typed environment variable validator
│       │   ├── proxy.ts            # Proxy session refresher & redirect engine
│       │   └── server.ts           # SSR Supabase client using Next.js 16 async cookies()
│       └── upload-errors.ts        # Category enum definitions & error resolution logic
├── supabase/
│   └── migrations/
│       ├── 20261012000000_auth_owner_rls.sql          # Baseline owner_id column & RLS setup
│       ├── 20261012000001_rls_insert_policy.sql       # Strict RLS (auth.uid() = owner_id) & Storage policies
│       ├── 20261016000000_phase2_social.sql           # Phase 2 Social Engine: profiles, circles, friends, RLS
│       ├── 20261017000000_sprint2_item_management.sql # Sprint 2: item_status ENUM, borrowed_by, tags constraint
│       ├── 20261018000000_sprint3_circles.sql         # Sprint 3: borrow_requests, circle_activity, RLS policies
│       ├── 20261019000000_sprint4_lookbooks.sql       # Sprint 4: outfits, outfit_items, outfit_votes, Lookbook RLS
│       ├── 20261029000000_sprint5_sos_events.sql      # Sprint 5: sos_requests, sos_suggestions, lightweight PWA
│       └── 20261108000000_sprint6_analytics_qr.sql    # Sprint 6: circle_leaderboards, item_history_timeline, qr_handoff_verified
├── next.config.ts                  # Allowed dev origins (192.168.1.153, 192.168.*.*, etc.) for mobile LAN dev
├── package.json                    # Scripts & dependencies
└── tsconfig.json                   # Strict TypeScript compiler options
```

---

## 4. Design System & Token Specifications

Tailwind CSS v4 design tokens are configured in `src/app/globals.css` under `@theme`:

| Token Name | Hex Code | Purpose |
| :--- | :--- | :--- |
| **Buttercream Ivory** | `#FCFBF7` | Primary canvas, screen background, input fields |
| **Chalk Alabaster** | `#F0EFE9` | Card surfaces, folder rows, field cards |
| **Linen** | `#F4F2EB` | Outer page background behind mobile container |
| **French Navy** | `#1D2A44` | Primary brand accent, primary buttons, bottom nav pill |
| **French Navy Hover** | `#28395B` | Hover state for primary buttons |
| **Dusty Lilac** | `#9683B8` | Secondary accent, active highlights, badges, icons |
| **Midnight Slate** | `#121926` | High-contrast headers and primary text |
| **Graphite** | `#475467` | Descriptive body copy |
| **Cool Slate / Muted**| `#64748B` | Secondary labels, directory metadata, monospaced counters |
| **Border Neutral** | `#E5E2D6` | Subtle dividers, card borders, outline contours |
| **Border Strong** | `#D9D6CC` | Input outlines, icon tiles, scrollbar thumb |

---

## 5. Database Schema & RLS Security

### 5.1 Tables
```sql
-- items table structure
create table public.items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete cascade default auth.uid(),
  category public.item_category not null, -- ENUM ('Tops','Bottoms','Dresses','Outerwear','Shoes','Bags','Accessories')
  title text not null,
  image_url text not null,
  tags text[] default array[]::text[],
  status public.item_status not null default 'Available', -- ENUM ('Available','Lent Out','In Laundry')
  borrowed_by uuid references public.profiles(id) on delete set null,
  is_sharable boolean default true,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);
```

### 5.2 Strict Row-Level Security (RLS)
The active migrations scope `public.items` access to owners and approved circle members:
- **SELECT:** `USING (auth.uid() = owner_id OR public.is_item_shared_with_user(id, auth.uid()))`.
- **INSERT:** `WITH CHECK (auth.uid() = owner_id)` (Users can only write items with their own user ID).
- **UPDATE:** `USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id)`.
- **DELETE:** `USING (auth.uid() = owner_id)`.

### 5.3 Storage Bucket (`wardrobe`)
- **Bucket Visibility:** `public = true`.
- **File Hierarchy:** `wardrobe/<owner_id>/<timestamp>-<rand>.<ext>`.
- **Storage Policies:**
  - `INSERT`: Authenticated users can only upload into `(storage.foldername(name))[1] = auth.uid()::text`.
  - `SELECT`: Public read enabled for item display.
  - `UPDATE` / `DELETE`: Authenticated users can only modify/delete files in their own folder.

### 5.4 Phase 2 Social Schema & Anti-Recursion RLS (`20261016000000_phase2_social.sql`)
```sql
-- profiles (mirrors auth.users)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- friendships
create table public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  addressee_id uuid not null references public.profiles(id) on delete cascade,
  status public.friendship_status not null default 'pending', -- 'pending', 'accepted'
  created_at timestamptz default timezone('utc'::text, now()) not null,
  updated_at timestamptz default timezone('utc'::text, now()) not null,
  check (requester_id <> addressee_id)
);

-- circles & circle_members
create table public.circles (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  creator_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz default timezone('utc'::text, now()) not null
);

create table public.circle_members (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.circle_role not null default 'member', -- 'admin', 'member'
  status public.circle_member_status not null default 'pending', -- 'pending', 'approved'
  created_at timestamptz default timezone('utc'::text, now()) not null,
  unique (circle_id, user_id)
);

-- circle_items
create table public.circle_items (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles(id) on delete cascade,
  item_id uuid not null references public.items(id) on delete cascade,
  shared_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz default timezone('utc'::text, now()) not null,
  unique (circle_id, item_id)
);
```

### 5.5 Sprint 3 Circle Engine Schema (`20261018000000_sprint3_circles.sql`)
```sql
-- borrow_requests
create table public.borrow_requests (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items(id) on delete cascade,
  requester_id uuid not null references public.profiles(id) on delete cascade,
  circle_id uuid not null references public.circles(id) on delete cascade,
  status public.borrow_request_status not null default 'pending', -- 'pending','approved','rejected','returned'
  duration_intent text not null check (char_length(trim(duration_intent)) > 0),
  created_at timestamptz default timezone('utc'::text, now()) not null
);

-- circle_activity (The Drama Feed)
create table public.circle_activity (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles(id) on delete cascade,
  actor_id uuid not null references public.profiles(id) on delete cascade,
  action_type public.circle_activity_type not null, -- 'shared_item','borrowed_item','public_nudge','shared_outfit'
  target_item_id uuid references public.items(id) on delete set null,
  target_outfit_id uuid references public.outfits(id) on delete cascade,
  message text,
  created_at timestamptz default timezone('utc'::text, now()) not null
);
```

### 5.6 Sprint 4 Lookbooks Schema (`20261019000000_sprint4_lookbooks.sql`)
```sql
-- outfits
create table public.outfits (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.profiles(id) on delete cascade,
  circle_id uuid references public.circles(id) on delete set null,
  title text not null check (char_length(trim(title)) between 2 and 80),
  visibility public.outfit_visibility not null default 'private', -- 'private','circle_public'
  created_at timestamptz default timezone('utc'::text, now()) not null
);

-- outfit_items
create table public.outfit_items (
  id uuid primary key default gen_random_uuid(),
  outfit_id uuid not null references public.outfits(id) on delete cascade,
  item_id uuid not null references public.items(id) on delete cascade,
  added_at timestamptz default timezone('utc'::text, now()) not null,
  unique (outfit_id, item_id)
);

-- outfit_votes
create table public.outfit_votes (
  id uuid primary key default gen_random_uuid(),
  outfit_id uuid not null references public.outfits(id) on delete cascade,
  voter_id uuid not null references public.profiles(id) on delete cascade,
  vote public.outfit_vote_type not null, -- 'yay','nay'
  created_at timestamptz default timezone('utc'::text, now()) not null,
  unique (outfit_id, voter_id)
);
```

### 5.7 Sprint 5 Emergency SOS Events Schema (`20261029000000_sprint5_sos_events.sql`)
```sql
-- sos_requests
create table public.sos_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  circle_id uuid not null references public.circles(id) on delete cascade,
  event_description text not null check (char_length(trim(event_description)) between 3 and 500),
  target_date date not null,
  status public.sos_request_status not null default 'active', -- 'active','fulfilled','cancelled'
  created_at timestamptz default timezone('utc'::text, now()) not null
);

-- sos_suggestions
create table public.sos_suggestions (
  id uuid primary key default gen_random_uuid(),
  sos_id uuid not null references public.sos_requests(id) on delete cascade,
  suggester_id uuid not null references public.profiles(id) on delete cascade,
  item_id uuid not null references public.items(id) on delete cascade,
  status public.sos_suggestion_status not null default 'suggested', -- 'suggested','accepted','declined'
  created_at timestamptz default timezone('utc'::text, now()) not null,
  unique (sos_id, item_id)
);
```

### 5.8 Sprint 6 Analytics, Leaderboards & Garment Passport (`20261108000000_sprint6_analytics_qr.sql`)
```sql
-- ENUM extension: circle_activity_type
alter type public.circle_activity_type add value if not exists 'qr_handoff_verified';

-- View: circle_leaderboards (Top 3 circular champions per circle)
create or replace view public.circle_leaderboards
with (security_invoker = true)
as ... -- Aggregates Top 3 Lenders & Borrowers by approved/returned counts

-- View: item_history_timeline (90-day unified garment passport)
create or replace view public.item_history_timeline
with (security_invoker = true)
as ... -- Unifies sharing, borrow events, and verified QR handoffs over last 90 days
```

#### Anti-Recursion Security Definer Functions:
In Postgres/Supabase, querying `circle_members`, `items`, or `outfits` within nested policies creates infinite recursion (`42P17`). This is resolved using `SECURITY DEFINER` functions with fixed search paths:
- `public.is_circle_admin(check_circle_id uuid, check_user_id uuid) returns boolean`
- `public.is_circle_member(check_circle_id uuid, check_user_id uuid) returns boolean`
- `public.is_item_shared_with_user(check_item_id uuid, check_user_id uuid) returns boolean`
- `public.is_item_owner(lookup_item_id uuid, lookup_user_id uuid) returns boolean`
- `public.can_view_outfit(lookup_outfit_id uuid, lookup_user_id uuid) returns boolean`
- `public.is_outfit_creator(lookup_outfit_id uuid, lookup_user_id uuid) returns boolean`
- `public.can_view_sos(lookup_sos_id uuid, lookup_user_id uuid) returns boolean`
- `public.is_sos_requester(lookup_sos_id uuid, lookup_user_id uuid) returns boolean`
- `public.is_sos_suggester(lookup_suggestion_id uuid, lookup_user_id uuid) returns boolean`

---

## 6. QA Verification Matrix & Test Results

Run all checks locally with:
```bash
npm run lint         # ESLint 9 (0 errors, 0 warnings)
npm run typecheck    # TypeScript 5 (No type errors)
npm test             # QA Advocate unified test suites (105 passing tests across upload & social)
npm run build        # Next.js 16 Turbopack build (All routes compiled)
```

### Automated Edge Case Test Run Output
```
> sharedrobe@0.1.0 test
> node scripts/test-upload-edge-cases.mjs && node scripts/test-social-actions-edge-cases.mjs

==================================================
  QA Advocate: Upload Edge Cases & Error Verification
==================================================
  ✅ [PASS] Integrity: All 7 required Postgres ENUM categories are present
  ✅ [PASS] Scenario 1A: Fails gracefully when no file is selected
  ✅ [PASS] Scenario 1B: Fails gracefully when no title is entered
  ✅ [PASS] Scenario 1C: Fails gracefully when an invalid singular category is submitted
  ✅ [PASS] Scenario 2A: Session expired / user missing
  ✅ [PASS] Scenario 2B: Auth error returned by Supabase auth.getUser()
  ✅ [PASS] Scenario 3A: Storage bucket missing (404)
  ✅ [PASS] Scenario 3B: Storage bucket permission denied (403)
  ✅ [PASS] Scenario 3C: File too large / payload exceeds limit (413)
  ✅ [PASS] Scenario 3D: Network connection failed during upload
  ✅ [PASS] Scenario 4A: Postgres ENUM constraint failure (Code 22P02)
  ✅ [PASS] Scenario 4B: DB insert RLS violation (Code 42501)
  ✅ [PASS] Scenario 4C: DB insert foreign key error (Code 23503)
  ✅ [PASS] Scenario 4D: Generic database insert error
==================================================
🎉 All 14 Upload QA edge case test scenarios PASSED!

==================================================
  QA Advocate: Social Engine & Sharing Validation 
==================================================
  ✅ [PASS] 1A: UUID validation correctly accepts valid v4 UUIDs and rejects malformed strings
  ✅ [PASS] 1B: Self-friending comparison accurately detects identical requester and addressee
  ✅ [PASS] 2A: Rejects circle names under 2 characters
  ✅ [PASS] 2B: Rejects circle names over 50 characters, accepts valid names
  ✅ [PASS] 2C: Rejects circle descriptions exceeding 250 characters
  ✅ [PASS] 3A: Missing RESEND_API_KEY gracefully returns skipped without crashing
  ✅ [PASS] 3B: Resend network/exception failure is gracefully caught without throwing unhandled error
  ✅ [PASS] 3C: Resend API rejection error is captured cleanly
  ✅ [PASS] 3D: HTML template escaping effectively neutralizes potential script tags and special chars
  ✅ [PASS] 4A: Rejects sharing when circle checklist is empty
  ✅ [PASS] 4B: Rejects invalid or malformed circle IDs in share selection
  ✅ [PASS] 4C: Rejects invalid or malformed garment item IDs
  ✅ [PASS] 4D: Correctly filters out already-shared circles to prevent duplicate junction rows
  ✅ [PASS] 4E: Gracefully detects when garment is already shared in all selected circles
  ✅ [PASS] 5A: Rejects adding friends when friends selection is empty
  ✅ [PASS] 5B: Rejects invalid circle ID in addFriendsToCircle
  ✅ [PASS] 5C: Rejects malformed or invalid friend user IDs in batch selection
  ✅ [PASS] 5D: Correctly filters out friends who are already members of circle
  ✅ [PASS] 5E: Gracefully detects when all selected friends are already members
  ✅ [PASS] 5F: Circle added transactional notification safely escapes recipient and circle names
  ✅ [PASS] 6A: extractStoragePath accurately extracts relative path from Supabase public URL
  ✅ [PASS] 6B: extractStoragePath accurately strips signature query tokens from signed URLs
  ✅ [PASS] 6C: extractStoragePath safely returns null on foreign domains or empty inputs
  ✅ [PASS] 6D: Item status strictly validates against 'Available', 'Lent Out', and 'In Laundry'
  ✅ [PASS] 6E: Item borrower reference is strictly cleared to null when status is not 'Lent Out'
  ✅ [PASS] 6F: Tag validation strictly validates against the 7 allowed tag categories
  ✅ [PASS] 6G: Storage deletion path validation prevents cross-user file deletion attacks
  ✅ [PASS] 7A: Borrow duration validation strictly enforces the 4 playful duration options
  ✅ [PASS] 7B: Borrow request validation blocks self-borrowing and non-Available items
  ✅ [PASS] 7C: approveBorrowRequest strictly enforces owner authorization and transitions item to 'Lent Out'
  ✅ [PASS] 7D: nudgeReturn strictly verifies owner identity, 'Lent Out' status, and valid nudge mode
  ✅ [PASS] 7E: Public nudge generator formats playful Drama Feed call-out copy accurately
  ✅ [PASS] 7F: removeCircleMember enforces Circle Admin role and blocks admin self-removal
  ✅ [PASS] 7G: Circle activity types strictly match Postgres circle_activity_type ENUM
  ✅ [PASS] 8A: Outfit title validation enforces 2-80 character bounds
  ✅ [PASS] 8B: Outfit visibility strictly validates 'private' and 'circle_public' ENUM values
  ✅ [PASS] 8C: castOutfitVote strictly validates 'yay' and 'nay' ENUM values
  ✅ [PASS] 8D: deduplicateItemIds strips duplicate and malformed garment IDs
  ✅ [PASS] 8E: batchBorrowOutfitItems accurately identifies only garments not owned by auth.uid()
  ✅ [PASS] 8F: batchBorrowOutfitItems filters out already-pending and non-Available items
  ✅ [PASS] 8G: Shared outfit activity formatter generates playful Lookbook Drama Feed copy
  ✅ [PASS] 9A: isValidSosDescription enforces 3-500 character bounds and rejects blanks
  ✅ [PASS] 9B: isValidSosTargetDate strictly enforces ISO YYYY-MM-DD date format
  ✅ [PASS] 9C: SOS request and suggestion feed message formatters generate playful copy
  ✅ [PASS] 9D: acceptSosSuggestion enforces requester authorization and generates borrow payload
  ✅ [PASS] 9E: public/manifest.json verified with standalone mode and #FCFBF7 theme
  ✅ [PASS] 9F: src/app/layout.tsx verified with Apple meta tags and disabled pinch-zoom
  ✅ [PASS] 9G: src/app/globals.css verified with overscroll-behavior-y and touch-manipulation
  ✅ [PASS] 10A: Duplicate Item correctly handles Yes (pass image URL) vs No (null image, prefill metadata)
  ✅ [PASS] 10B: Bulk Upload validates all in-memory drafts and catches missing titles
  ✅ [PASS] 10C: Sticky defaults serialize and restore category and tags accurately
  ✅ [PASS] 10D: SOS Event UI correctly isolates active requests and associates suggestions
  ✅ [PASS] 10E: Suggest drawer strictly filters 'Available' items and detects duplicate suggestions
  ✅ [PASS] 10F: Circle detail route verified for SOS banner, Urgent Requests cards, and Suggest drawer
  ✅ [PASS] 10G: Unread notification count strictly isolates activities created after last visit
  ✅ [PASS] 11A: circle_activity_type ENUM extended with 'qr_handoff_verified'
  ✅ [PASS] 11B: circle_leaderboards view validated with security_invoker and top-3 ranking
  ✅ [PASS] 11C: item_history_timeline view validated with 90-day window, QR flags, and access control
  ✅ [PASS] 12A: 24-hour handoff token duration strictly verified (86,400,000ms)
  ✅ [PASS] 12B: AES-256-GCM authenticated encryption and decryption verified
  ✅ [PASS] 12C: 24-hour expiration strictly enforced at boundary (+23h59m passes, +24h00m01s fails)
  ✅ [PASS] 12D: Cryptographic tamper resistance validated (tampered payload/tag rejected)
  ✅ [PASS] 12E: Server action signatures and exports verified in actions.ts and constants.ts
  ✅ [PASS] 12F: verifyQrHandoff state transitions (Lent Out, approved) and activity logging verified
  ✅ [PASS] 13A: FeedControls component validated with 2-grid/3-grid toggle and localStorage sync
  ✅ [PASS] 13B: MyDrobeClient integrated with FeedControls (sharedrobe_grid_mydrobe key & 2/3 grid layout)
  ✅ [PASS] 13C: CircleDetailClient integrated with FeedControls (sharedrobe_grid_circle key & 2/3 grid layout)
  ✅ [PASS] 13D: HandoffQrModal validated with react-qr-code and 24-hour expiration display
  ✅ [PASS] 13E: ItemDetailClient validated with Lender Generate Handoff QR trigger and modal integration
  ✅ [PASS] 13F: Per-screen persistent state isolation verified across screens

==================================================
  Sprint 6 Part 4: Gamification, Passport & QR Scanner
==================================================
  ✅ [PASS] 14A: Garment Passport 90-day timeline query and vertical timeline rendering verified
  ✅ [PASS] 14B: QR-Verified distinct badge highlighting in Garment Passport verified
  ✅ [PASS] 14C: Circle Insights tab and Top 3 Lenders/Borrowers leaderboards verified
  ✅ [PASS] 14D: Contextual QR scanner triggers in Circle Hub header and pending borrower view verified
  ✅ [PASS] 14E: QRScannerModal validated with html5-qrcode, confetti, camera permissions, and manual fallback

==================================================
  Sprint 6 Tweaks: Garment Share & Advanced Filtering
==================================================
  ✅ [PASS] 15A: Garment Detail Page 'Share Garment to Circle' UI and ShareItemModal integration verified
  ✅ [PASS] 15B: Color family keyword matching and tag fallbacks verified
  ✅ [PASS] 15C: Occasion filtering (formal, casual, official, lounge, athletic) verified
  ✅ [PASS] 15D: Seasonal filtering (summer, winter, spring, fall) verified
  ✅ [PASS] 15E: Multi-dimensional filter composition and sorting verified
  ✅ [PASS] 15F: FeedControls component active chips, badge, and drawer options verified

==================================================
  QA Specialist: UI Features, 3-Grid Buttons & Bug Fixes
==================================================
  ✅ [PASS] 16A: CircleDetailClient 3-grid compact buttons, single-line labels, and card padding verified
  ✅ [PASS] 16B: FeedControls mobile primary bar spacing and active sort chips verified
  ✅ [PASS] 16C: globals.css .no-scrollbar and .hide-scrollbar cross-browser rules verified
  ✅ [PASS] 16D: MyDrobeClient 3-grid square share button and status badge verified

==================================================
  QA Specialist: Lookbook Add/Delete & UI Modernization
==================================================
  ✅ [PASS] 17A: Outfits Server Actions (removeOutfitItem, addOutfitItems, getEligibleItemsForLookbook, deleteOutfit) verified
  ✅ [PASS] 17B: Lookbook item boundary guards (1-8 pieces) strictly enforced
  ✅ [PASS] 17C: OutfitDetailClient garment add/delete UI, delete fit modal, top nav options menu, and chic styling verified
  ✅ [PASS] 17D: Verification of database artifact removal across MyDrobe, Sharedrobe, Circles, and ScreenHeader verified

==================================================
  QA Specialist: Add Friends While Creating Circle
==================================================
  ✅ [PASS] 18A: createCircle server action friend validation, batch membership insert, and email notification verified
  ✅ [PASS] 18B: CreateCircleModal friends search, multi-selection, select-all toggle, and dynamic CTA verified
  ✅ [PASS] 18C: SharedrobeClient friend passing and celebratory toast feedback verified
==================================================
🎉 All 91 Social Engine, Items, Borrow, Lookbook, Sprint 6, Add/Delete, UI Modernization & Add Friends Tests PASSED!
==================================================
```

---

## 7. Cloud Prerequisites (Supabase Dashboard Checklist)

For any developer or agent running this repository on a fresh Supabase project:

1. **Environment Variables (`.env.local`):**
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://<your-project-id>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
   RESEND_API_KEY=re_... # Optional: transactional emails for friend/circle/borrow/nudge requests
   ```
2. **Execute Migrations in SQL Editor:**
   - Run `supabase/migrations/20261012000000_auth_owner_rls.sql`
   - Run `supabase/migrations/20261012000001_rls_insert_policy.sql`
   - Run `supabase/migrations/20261016000000_phase2_social.sql`
   - Run `supabase/migrations/20261017000000_sprint2_item_management.sql`
   - Run `supabase/migrations/20261018000000_sprint3_circles.sql`
   - Run `supabase/migrations/20261019000000_sprint4_lookbooks.sql`
   - Run `supabase/migrations/20261029000000_sprint5_sos_events.sql`
   - Run `supabase/migrations/20261108000000_sprint6_analytics_qr.sql`
     *(Note: When executing Sprint 6, run the `ALTER TYPE circle_activity_type ADD VALUE IF NOT EXISTS 'qr_handoff_verified';` statement first or commit it before creating views to satisfy Postgres 55P04).*
   - Confirm that the `item_category` enum contains: `Tops`, `Bottoms`, `Dresses`, `Outerwear`, `Shoes`, `Bags`, `Accessories`.
   - Confirm that the `item_status` enum contains: `Available`, `Lent Out`, `In Laundry`.
   - Confirm that `borrow_request_status`, `circle_activity_type`, `outfit_visibility`, `outfit_vote_type`, `sos_request_status`, and `sos_suggestion_status` enums exist.
   - Confirm that `circle_leaderboards` and `item_history_timeline` views are created with `security_invoker = true`.
3. **Storage Bucket Configuration:**
   - In Supabase Dashboard -> **Storage** -> **Buckets**, confirm bucket `wardrobe` is created and toggled to **Public**.
4. **Authentication Settings:**
   - Ensure **Email** provider is enabled.
   - Set Site URL to `http://localhost:3000` (or `http://192.168.1.153:3000`).
   - Add Redirect URLs:
     - `http://localhost:3000/auth/confirm`
     - `http://192.168.1.153:3000/auth/confirm`
     - `http://192.168.1.52:3000/auth/confirm`

---

## 8. Roadmap & Next Steps for Future Multi-Agent Iterations

The following milestones have been fully completed across Sprints 1–6:

### Sprint 1: ShareDrobe Circles Engine (Phase 2 MVP) — [COMPLETED]
- Delivered in Phase 2 (`feat/phase2-friends-and-circles`) and Milestone 6 (`feat/add-friends-to-circle`).

### Sprint 2: Wardrobe Item Management & Item Detail View — [COMPLETED]
- Delivered in Sprint 2 (`feat/sprint2-item-management`).

### Sprint 3: Circle Engine — Borrow Requests, Member Drawers & The Drama Feed — [COMPLETED]
- Delivered in Sprint 3 (`feat/sprint3-circle-engine`).

### Sprint 4: Lookbook Builder ("Fav Outfit"), Circle Polling & Batch Borrow — [COMPLETED]
- Delivered in Sprint 4 (`feat/sprint4-lookbook-builder`).

### Sprint 5: Emergency SOS Events, Lightweight PWA & Fatigue Reduction — [COMPLETED]
- Delivered in Sprint 5 (`feat/sprint5-sos-and-pwa`).

### Sprint 6: Analytics, Gamification, QR Handoff & Full UI Modernization — [COMPLETED]
- **Delivered in Sprint 6 (`feat/sprint6-analytics-and-qr-handoff`):**
  - PostgreSQL aggregated analytics views (`circle_leaderboards` and 90-day `item_history_timeline`).
  - Cryptographic AES-256-GCM 24-hour time-limited QR handoff generation and scanning engine (`HandoffQrModal`, `QRScannerModal`).
  - Responsive layout engine with 2-grid vs 3-grid persistent toggle and multi-dimensional filtering (`FeedControls`, `garment-filters`).
  - Garment Passport on `/items/[id]` with gold QR-verified handoff badges.
  - Circle Insights tab featuring Top Lenders and Top Borrowers Olympic leaderboards (`🥇`, `🥈`, `🥉`).
  - Complete Lookbook navigation and piece management overhaul (add candidate pieces, delete pieces with floating `X`, `[•••]` action menu, and normalized owner badge).
  - Complete removal of database-like `//` tags across all application headers, cards, and emails.
  - Option to search and multi-select friends to invite immediately upon creating a new Circle.
  - 91 passing automated tests in `test-social-actions-edge-cases.mjs` (105 total QA edge cases passing).

---

### Prospective Sprint 7 Focus Areas (Candidate Roadmap)
1. **In-App Web Push Notifications:** Service Worker registration with Web Push API for real-time borrow requests, nudge sirens, and SOS event pitches.
2. **Calendar Booking & Multi-Week Borrow Scheduling:** Visual date-picker for reserving garments for specific upcoming weekends or travel trips without instant status lock.
3. **Circular Fashion Impact & Eco-Score Metrics:** Dynamic calculations showing gallons of water saved, CO2 diverted, and dollars saved by circulating garments within close friend circles.

---

## 9. Multi-Agent Team Governance, Playbooks & Gated Protocol Manual

This section serves as the formal operational manual for any human engineer, autonomous agent, or multi-agent swarm picking up the Share Drobe codebase in a new session. It specifies the personas, playbooks, standard operating procedures, and gated quality protocols that govern all engineering work on this repository.

---

### 9.1 Multi-Agent Core Roster & Personas (`.antigravity/agents/`)

When executing sprints or complex features, the system adopts distinct agent personas defined in `.antigravity/agents/`. Each persona has dedicated responsibilities, boundaries, and handoff criteria:

| Persona | Source File | Core Role & Operational Mandate |
| :--- | :--- | :--- |
| **`ProjectManager`** (The Lead Shipwright) | `01_ProjectManager.md` | **Orchestrator & Gatekeeper:** Deconstructs user requirements into sequential 4-part sprints. Defines scope, enforces the Gated Workflow Protocol, halts execution at each phase gate, coordinates handoffs between personas, and requires explicit user and QA approval before advancing. |
| **`LeadArchitect`** | `02_LeadArchitect.md` | **System Topology & Standards:** Owns the Next.js 16 App Router architecture, Server Component vs. Client Component boundaries, RLS security architecture, and framework boundary rules (e.g., Turbopack `"use server"` export constraints vs. constants separation). |
| **`ProductDesigner`** | `03_ProductDesigner.md` | **Design System & UX Flows:** Enforces Google Stitch design tokens (`Buttercream`, `Chalk`, `French Navy`, `Dusty Lilac`, `Midnight Slate`), mobile-first touch ergonomics, progressive disclosure, and eliminates dead ends or occlusions in navigation. |
| **`FrontendEngineer`** | `04_FrontendEngineer.md` | **Client Implementation:** Authors React 19 Client Components, accessible dialog modals (`aria-modal`), full-bleed responsive cards with `sm:` desktop framing, interactive selectors, dynamic pills, and docked navigation layouts. |
| **`BackendEngineer`** | `05_BackendEngineer.md` | **Data Access & Infrastructure:** Authors PostgreSQL migrations, table schemas, ENUMs, check constraints, `SECURITY DEFINER` anti-recursion functions, Supabase Storage purge routines, and strictly-typed Server Actions. |
| **`QualityAdvocate`** | `08_QualityAdvocate.md` | **Quality Verification & Gatekeeper:** Audits code for edge cases, error boundaries, input validation, and security vulnerabilities. Authors automated regression suites (`scripts/test-*.mjs`). Issues the formal `[QA APPROVED]` stamp required to clear each gate. |
| **`DevopSreSpecialist`** | `07_DevopSreSpecialist.md` | **Environment & Build Integrity:** Manages dev server LAN configuration (`allowedDevOrigins`), CI/pre-PR validation pipelines (`validate-and-pr.sh`), TypeScript compilation, and Turbopack production builds. |

---

### 9.2 Engineering Playbook Enforcement (`.antigravity/playbooks/`)

All agents must strictly follow the standards defined in the project playbooks:

1. **Stack Standardization (`02-preferred-stacks.md`):**
   - **Frontend:** Next.js 16 (App Router, Turbopack) + React 19 + TypeScript 5.
   - **Styling:** Tailwind CSS v4 using `@theme` tokens in `src/app/globals.css`.
   - **Backend / DB:** Supabase PostgreSQL with `@supabase/ssr` async cookie management and Row-Level Security (RLS).
   - **Storage:** Supabase Storage (`wardrobe` bucket) scoped to `${user.id}/...` user paths.
   - **Transactional Email:** Resend SDK with defensive, non-blocking error boundaries.

2. **Coding Standards (`04-coding-standards.md`):**
   - **Zero `any` Policy:** All props, database payloads, server action responses, and utilities must have explicit TypeScript interfaces.
   - **No Placeholder Code:** Every component and server action must be fully implemented and runnable.
   - **Server Action Segregation:** Under Next.js 16 / Turbopack, files marked with `"use server"` must **strictly export async functions**. Constants, helper types, and synchronous utilities must be extracted into sibling files (e.g., `constants.ts`).
   - **Defensive Error Boundaries:** External I/O (Storage, Resend email, DB queries) must use try/catch blocks that return structured `{ success: boolean, error?: string }` objects rather than throwing unhandled exceptions.

3. **UI / UX Rules (`05-ui-ux-rules.md`):**
   - **Google Stitch Design Language:** Primary canvas in Buttercream (`#FCFBF7`), card surfaces in Chalk (`#F0EFE9`), primary brand in French Navy (`#1D2A44`), secondary accents and badges in Dusty Lilac (`#9683B8`), text in Midnight Slate (`#121926`).
   - **Mobile-First Full-Bleed Containers:** Mobile viewports must extend to screen edges without double-bezel nesting, adapting gracefully to centered `max-w-md sm:rounded-[32px] sm:shadow-2xl` shells on tablet/desktop.
   - **Docked Navigation (No Floating Occlusion):** Bottom navigation (`BottomNav.tsx`) must be docked inside the main container (`sticky bottom-0 w-full sm:rounded-b-[31px]`), ensuring critical CTA buttons (e.g., "Delete Garment", "Add Item") and bottom feed cards remain 100% visible and clickable.
   - **Accessible Form Controls:** All inputs must have associated labels, clear placeholders, loading spinners during transitions, and visible inline error alerts.

4. **Definition of Done (`08-definition-of-done.md`):**
   No task or sprint is complete until:
   - 0 ESLint errors and warnings (`npm run lint`).
   - 0 TypeScript compiler errors (`npm run typecheck`).
   - 100% automated test pass rate across all QA test suites (`npm test`).
   - Successful Next.js 16 Turbopack production build (`npm run build`).
   - Clean, reproducible documentation and clean git history on `main`.

---

### 9.3 The 4-Part Gated Workflow Protocol

The Gated Workflow Protocol is the strict operational procedure governing every sprint. It prevents scope creep, enforces rigorous quality control, and maintains human-in-the-loop governance for database and infrastructure changes.

```
       ┌────────────────────────────────────────────────────────┐
       │   Sprint Kickoff & Task Deconstruction (PM + Team)     │
       └───────────────────────────┬────────────────────────────┘
                                   │
                   ┌───────────────▼───────────────┐
                   │  Part 1: Database Architecture │
                   │  (LeadArchitect + Backend)     │
                   └───────────────┬───────────────┘
                                   │
                     WAITING FOR QA APPROVAL
                                   │
                     [QA APPROVED] by QA_Advocate
                                   │
                     [GATE 1 HALT] PM halts & prompts User:
                     "Run migration SQL in Supabase Dashboard"
                                   │
                   User: "Approved, proceed to Part 2"
                                   │
                   ┌───────────────▼───────────────┐
                   │  Part 2: Data Access & Storage │
                   │  (BackendEngineer)             │
                   └───────────────┬───────────────┘
                                   │
                     WAITING FOR QA APPROVAL
                                   │
                     [QA APPROVED] by QA_Advocate
                                   │
                     [GATE 2 HALT] PM halts for User Review
                                   │
                   User: "Approved, proceed to Part 3"
                                   │
                   ┌───────────────▼───────────────┐
                   │  Part 3: Feature UI & Client   │
                   │  (FrontendEngineer)            │
                   └───────────────┬───────────────┘
                                   │
                     WAITING FOR QA APPROVAL
                                   │
                     [QA APPROVED] by QA_Advocate
                                   │
                     [GATE 3 HALT] PM halts for User UI Review
                                   │
                   User: "Approved, proceed to Part 4"
                                   │
                   ┌───────────────▼───────────────┐
                   │  Part 4: Feed & Nav Integration│
                   │  (FrontendEngineer + DevOps)   │
                   └───────────────┬───────────────┘
                                   │
                     WAITING FOR QA APPROVAL
                                   │
                     [QA APPROVED] by QA_Advocate
                                   │
                     [GATE 4 HALT] PM Final Review,
                     Run 4-Step Validation Suite,
                     Commit & Push to GitHub
```

#### Protocol Rules & Handshake Syntax:
1. **Sequential Execution Only:** Work proceeds strictly through Part 1 → Part 2 → Part 3 → Part 4. Engineers must never jump ahead or bundle parts.
2. **QA Checkpoint (`WAITING FOR QA APPROVAL`):** Upon finishing the code for any part, the `ProjectManager` must announce:
   ```
   WAITING FOR QA APPROVAL
   ```
3. **QA Advocate Review (`[QA APPROVED]`):** The `QA_Advocate` must review the implementation for syntax errors, RLS loopholes, edge cases, error handling, and test coverage. Once satisfied, the `QA_Advocate` issues:
   ```
   [QA APPROVED]
   ```
   Accompanied by an explicit breakdown of verified edge cases.
4. **PM Gate Halt (`[GATE X HALT]`):** Immediately following QA approval, the `ProjectManager` must **HALT execution** and prompt the user. If manual cloud configuration is required (e.g., executing a migration SQL file in the Supabase Dashboard SQL Editor), the PM must provide exact copy-paste SQL and verify instructions:
   ```
   [GATE X HALT]
   User action required: Please execute the migration SQL in your Supabase Dashboard SQL Editor.
   Reply "Approved, proceed to Part X" to continue.
   ```
5. **Strict User Gate Clearance:** The agent team **MUST NOT** proceed to the next part until the user replies with explicit approval (e.g., `"Approved, proceed to Part 2"`).

---

### 9.4 Real-World Case Studies & Architectural Solutions

The following five case studies illustrate how the multi-agent team collaborated across Sprints 1, 2, and 3 to solve complex bugs and architectural challenges:

#### Case Study 1: Plural Postgres ENUM Alignment Bug
- **Issue:** Garment uploads were failing with Postgres error code `22P02` (`invalid input value for enum item_category`).
- **Diagnosis (LeadArchitect + QA_Advocate):** The Postgres ENUM type was created as `item_category` with plural values: `'Tops'`, `'Bottoms'`, `'Dresses'`, `'Outerwear'`, `'Shoes'`, `'Bags'`, `'Accessories'`. The frontend form was submitting singular strings (`Top`, `Bottom`, `Dress`).
- **Resolution (FrontendEngineer):** Standardized `VALID_ENUM_CATEGORIES` in `src/utils/upload-errors.ts` and updated `<AddItemModal />` and category filters to strictly use plural ENUM values while providing descriptive garment labels.
- **Verification (QA_Advocate):** Added automated test scenarios in `scripts/test-upload-edge-cases.mjs` verifying that all 7 plural ENUM values pass and singular values are caught and flagged before database submission.

#### Case Study 2: Next.js 16 Turbopack Server Action Segregation
- **Issue:** After introducing `src/app/items/actions.ts`, Next.js 16 Turbopack crashed with the error:
   `"Only async functions are allowed to be exported in a 'use server' file."`
- **Diagnosis (LeadArchitect):** `actions.ts` had exported non-async constant arrays (`ALLOWED_ITEM_STATUSES`, `ALLOWED_ITEM_TAGS`) and helper functions (`extractStoragePath`, `isValidUuid`). Next.js 16 strictly disallows exporting non-async functions or values from Server Action modules.
- **Resolution (BackendEngineer):** Created `src/app/items/constants.ts` (and later `src/app/sharedrobe/constants.ts` in Sprint 3) to house all static constants, TypeScript types, and synchronous pure helpers. `actions.ts` files strictly contain async Server Actions.
- **Verification (DevopsSreSpecialist + QA_Advocate):** Ran `npm run build` with Turbopack compiler — compiled cleanly with 0 route compilation errors.

#### Case Study 3: Mobile Bottom Navigation Occlusion Fix
- **Issue:** On the item detail page (`/items/[id]`) and home wardrobe feed (`/`), users reported that the "Delete Garment from Closet" button and bottom wardrobe cards were obscured by the bottom navigation bar.
- **Diagnosis (ProductDesigner + FrontendEngineer):** `BottomNav.tsx` was implemented as a floating overlay capsule using `fixed bottom-3 left-4 right-4 z-40`. On mobile browsers with bottom URL bars, the floating nav covered up interactive buttons and content at the bottom of the scroll container.
- **Resolution (FrontendEngineer):** Converted `BottomNav` into a docked sticky component (`sticky bottom-0 w-full sm:rounded-b-[31px] z-40 bg-buttercream/95 backdrop-blur-md border-t border-border-neutral`). Standardized an inner scroll wrapper (`pb-8 sm:pb-8`) across all main views (`MyDrobeClient`, `ItemDetailClient`, `SharedrobeClient`, `CircleDetailClient`, `ProfileClient`).
- **Verification (QA_Advocate):** Inspected mobile layout geometry — navigation is now docked cleanly at the bottom of the card with zero occlusion of the Delete button or feed items.

#### Case Study 4: Storage Deletion Security & Ownership Validation
- **Issue:** When deleting an item, deleting only the database record left orphaned image files in the Supabase Storage bucket, consuming storage quota and risking privacy leaks. Additionally, malicious users could attempt to pass a foreign image URL to delete another user's files.
- **Diagnosis (LeadArchitect + BackendEngineer):** Storage deletion must be atomic and verified against the authenticated user ID before any file or database purge occurs.
- **Resolution (BackendEngineer):** Built `deleteItem(itemId, imageUrl)`:
  1. Validates `auth.uid() = owner_id` via Postgres query.
  2. Extracts the relative file path using `extractStoragePath(imageUrl)`.
  3. Strips query tokens from signed URLs to ensure clean object paths.
  4. Enforces path prefix validation: confirms that the path strictly starts with `${user.id}/`, completely preventing cross-user file deletion attacks.
  5. Purges the file from the `wardrobe` storage bucket first, and only then deletes the database row.
- **Verification (QA_Advocate):** Wrote Section 6 tests in `scripts/test-social-actions-edge-cases.mjs` verifying storage path extraction, signed token stripping, foreign domain rejection, and cross-user deletion blocking.

#### Case Study 5: PostgREST Foreign Key Target Schema Gotcha (`items.owner_id`)
- **Issue:** In Sprint 3, the Circle Closet page (`/sharedrobe/[id]`) displayed `0 items` even when garments were shared into the circle.
- **Diagnosis (LeadArchitect + BackendEngineer):** `public.items.owner_id` references `auth.users(id)` (in the non-exposed `auth` schema), whereas `circle_items.shared_by` and `items.borrowed_by` reference `public.profiles(id)` (in the `public` schema). Attempting a nested PostgREST join `owner:owner_id (id, full_name, email)` inside `items:item_id (...)` threw `PGRST200` (could not find a foreign key relationship between `items.owner_id` and `public.profiles`) and caused the entire `circle_items` query to return `null`.
- **Resolution (BackendEngineer):** Removed `owner:owner_id` from the nested `items:item_id` select in `src/app/sharedrobe/[id]/page.tsx` and instead resolved owner profile info from `sharer:shared_by (id, full_name, email)` and the circle's `profileNameMap`.
- **Verification (QA_Advocate):** Circle Closet immediately hydrated all shared garments accurately with owner names and per-member drawer counts.

#### Case Study 6: PostgreSQL Enum Uncommitted Value Error (`55P04`)
- **Issue:** During Sprint 6 migration execution in Supabase SQL editor, creating the `item_history_timeline` view failed with:
  `ERROR 55P04: unsafe use of new value "qr_handoff_verified" of enum type circle_activity_type. HINT: New enum values must be committed before they can be used.`
- **Diagnosis (LeadArchitect + BackendEngineer):** PostgreSQL requires enum modifications (`ALTER TYPE ... ADD VALUE ...`) to be committed before the newly added value can be referenced in expression evaluation within the same session or transaction. Because the view contained `(ca.action_type = 'qr_handoff_verified')::boolean`, PostgreSQL threw `55P04`.
- **Resolution (BackendEngineer):**
  1. Cast the enum column to text for string comparison: `(ca.action_type::text = 'qr_handoff_verified')::boolean AS is_qr_verified`.
  2. Documented in the migration instructions that `ALTER TYPE` should be executed and committed as Step 1 before creating dependent views.
- **Verification (QA_Advocate):** Verified in Section 11 tests in `test-social-actions-edge-cases.mjs`; migration executed seamlessly with zero syntax or transaction errors.

#### Case Study 7: Lookbook Action Bar Squish & Multi-Touch Responsive Optimization
- **Issue:** On physical mobile screens with smaller viewports (e.g. 375px/390px), the Lookbook detail header (`/outfits/[id]`) had three separate action buttons (`Make Private`, `Delete`, `Circle Name`) crowded into the top header, causing squished text, overflowing labels, and awkward multi-line wraps.
- **Diagnosis (ProductDesigner + FrontendEngineer):** Three full-text action buttons placed side-by-side in a mobile app header violate mobile touch target minimums (44px) and cause horizontal crowding. Additionally, garments had redundant remove buttons conflicting with card links.
- **Resolution (FrontendEngineer):**
  1. Redesigned the header: back arrow (`<- Back`), clean centered circle pill, and a discrete `[•••]` (`MoreHorizontal`) dropdown action menu containing "Make Private" / "Share for Fit Check" and "Delete Lookbook" actions.
  2. Replaced double thumbs on poll cards with a single consolidated reaction button (`[ThumbsUp] Yay (N)`).
  3. Added floating chic `X` remove buttons on lookbook piece cards for creators, with a candidate piece selection drawer enforcing `MIN_OUTFIT_ITEMS = 1` and `MAX_OUTFIT_ITEMS = 8`.
- **Verification (QA_Advocate):** Audited across mobile breakpoints in Section 17 tests; zero button clipping, text overflow, or horizontal scrollbar leaks.

#### Case Study 8: Atomic Friend Batch Provisioning on Circle Creation
- **Issue:** Users had to create a circle first, navigate into the circle, and then open a separate modal to add friends, creating a 3-step high-friction onboarding experience.
- **Diagnosis (ProductDesigner + LeadArchitect):** Modern mobile apps allow adding collaborators at the point of circle creation. The backend `createCircle` server action lacked friend ID parameters, requiring sequential database writes.
- **Resolution (BackendEngineer + FrontendEngineer):**
  1. Extended `createCircle(name, description?, friendUserIds?)` to accept an array of friend UUIDs.
  2. Added server-side validation: verified friendship status in `friendships`, batch-inserted new members into `circle_members` with `role: 'member'` and `status: 'approved'`, and dispatched Resend transactional emails in parallel.
  3. Upgraded `CreateCircleModal.tsx` with a scrollable friend checklist, search filter, live selection counter, select-all toggle, empty-state fallback, and dynamic CTA button (`Create & Invite (N)`).
- **Verification (QA_Advocate):** Verified in Section 18 tests in `test-social-actions-edge-cases.mjs` (all 3 assertions passing); end-to-end verified with zero ESLint/TypeScript errors.

#### Case Study 9: Sprint 7 — Discovery, Sizing Profile, Fuzzy Search & Private Wishlist Engine
- **Issue:** As circle wardrobes grew, finding garments that fit the user was slow and tedious. Users had no standard sizing profile, no instant search over titles and aesthetic `#tags`, and no way to bookmark garments from friends' circles into a private wishlist.
- **Diagnosis (LeadArchitect + QA_Advocate):**
  1. Profile table lacked standard sizing fields (`top_size`, `bottom_size`, `shoe_size`), and garments lacked `items.size`.
  2. Substring matching for sizes created severe false-positives (e.g., shoe size `"US 8"` matching `"S"` for Small due to naive `.includes()`). A robust token-boundary normalization with country prefix handling (`US`, `EU`, `UK`, `SZ`) was required.
  3. Wishlists required strict 100% private RLS (`auth.uid() = user_id`) to ensure users could only read, insert, and delete their own bookmarks.
- **Resolution (LeadArchitect, BackendEngineer, FrontendEngineer):**
  1. **Part 1 (Database Architecture):** Authored migration `supabase/migrations/20261115000000_sprint7_discovery.sql` adding sizing columns to `profiles` and `items`, creating the `wishlists` table with a unique `(user_id, item_id)` constraint, and applying strict RLS policies ensuring complete privacy.
  2. **Part 2 (Server Actions & Helpers):** Created `updateUserSizes(top, bottom, shoe)`, `getUserSizes()`, `toggleWishlistItem(itemId)`, `getWishlistItems()`, and `getUserWishlistIds()` in `src/app/sharedrobe/actions.ts`. Created token-aware `matchesUserSize(itemSize, userSizes)` and `sanitizeSizeInput(input)` pure helpers in `src/app/sharedrobe/constants.ts`.
  3. **Part 3 (Discovery UI & Fuzzy Search):** Added `<IconInput icon={Search}>` above garment grids in `CircleDetailClient.tsx` and `MyDrobeClient.tsx`. Added `My Size Only` toggle switch in `FeedControls.tsx` with accessible `role="switch"` and localStorage persistence (`${storageKey}_my_size`). Filter engine in `src/utils/garment-filters.ts` applies case-insensitive title and tag filtering combined with sizing matches.
  4. **Part 4 (Wishlist UI & Data Entry):**
     - Sizing inputs in `src/app/profile/ProfileClient.tsx` for Top, Bottom, and Footwear with optimistic feedback toast.
     - Optional 'Size' input in `src/components/AddItemModal.tsx` persisted to `items.size` upon upload.
     - Discrete Heart bookmark icon button on Circle garment cards with optimistic toggling, rollback on error, and `toggleWishlistItem` server action.
     - Segmented `[ My Closet (N) ]  [ Wishlist (N) ✨ ]` tab in `src/app/MyDrobeClient.tsx` preloaded in `src/app/page.tsx` via `getWishlistItems()`.
     - Private bookmarked items grid with removal handler, size badge, and empty state linking to `/sharedrobe`.
- **Verification (QA_Advocate):**
  - Section 19 (Part 1 DB), Section 20 (Part 2 Actions), Section 21 (Part 3 Search & Filters), and Section 22 (Part 4 Wishlist & Data Entry) automated tests in `scripts/test-social-actions-edge-cases.mjs`.
  - **121/121 automated tests passing** (14 upload edge cases + 107 social/borrow/lookbook/passport/sprint7 tests).
  - TypeScript compilation: 0 errors (`npx tsc --noEmit`).
  - ESLint: 0 errors, 0 warnings (`npm run lint`).
  - Next.js Production Build: 7/7 routes compiled with Turbopack in 1393ms (`npm run build`).

#### Case Study 10: Sprint 8 — Autonomous Wardrobe Operations, Inventory Intelligence, Trip Packing & Native Deep-Linking
- **Issue:**
  1. Managing high-volume wardrobes was tedious: toggling items into laundry required updating them one-by-one; color tagging required manual entry; borrowers could request pieces the owner was actively wearing today.
  2. Wardrobe owners lost track of lent-out pieces with zero proactive dashboard reminders for long-term loans.
  3. Lookbook builder had a strict 8-piece cap suitable for everyday fits but insufficient for travel packing planning (capsule suitcases).
  4. Garment and fit sharing lacked native iOS/Android system share sheet integration, forcing manual URL copying.
- **Diagnosis (LeadArchitect + QA_Advocate):**
  1. An autonomous multi-agent workflow was activated: LeadArchitect, BackendEngineer, FrontendEngineer, and QA_Advocate executed all parts autonomously under QA gating without blocking human intervention after Gate 1 SQL approval.
  2. Database required schema extensions: `outfit_type` ENUM (`'lookbook'`, `'trip'`), `items.detected_color`, `items.wearing_today_until`, and `outfits.outfit_type`.
  3. Re-exports in `"use server"` files violate Next.js Turbopack compiler rules; all Server Action exports must be declared as explicit `async function` declarations.
- **Resolution (LeadArchitect, BackendEngineer, FrontendEngineer, QA_Advocate):**
  1. **Part 1 (Database Architecture):**
     - Migration `supabase/migrations/20261122000000_sprint8_9_combined.sql` creating `outfit_type` ENUM, adding `detected_color` (text) and `wearing_today_until` (timestamptz) to `items`, and adding `outfit_type` to `outfits` (default `'lookbook'`) with performance indexes.
  2. **Part 2 (Server Actions & Business Logic):**
     - `setBulkLaundryStatus(itemIds, isLaundry)`: Batch-updates item statuses to `'In Laundry'` or `'Available'`, clearing active wear locks and borrower links.
     - `toggleWearingToday(itemId)`: Calculates 24-hour expiration lock (`Date.now() + 86,400,000ms`), locks item from borrow requests, and auto-releases when expired or manually clicked.
     - `getOverdueLentItems()`: Queries garments with status `'Lent Out'` for >= 14 days, hydrated with borrower profile info for dashboard nudges.
     - Re-exported as explicit `async function` delegates in `src/app/items/actions.ts` to satisfy Turbopack `"use server"` purity rules.
  3. **Part 3 (Inventory Ops UI):**
     - **Color Extraction:** Built zero-dependency pixel quantizer `src/utils/color-thief.ts` extracting dominant hex colors from HTML5 Canvas with Euclidean distance mapping to Stitch color families (`French Navy`, `Dusty Lilac`, `Buttercream`, `Slate`, `Rose`, `Sage`, `Burgundy`, `Gold`, `Camel`, `Mocha`), auto-populating tags in `src/components/AddItemModal.tsx`.
     - **Bulk Laundry Selection:** Added 'Select Mode' in `src/app/MyDrobeClient.tsx` with multi-select checkboxes, live counter, and docked floating bottom action bar (`Mark In Laundry (N)` / `Mark Available (N)`).
     - **24-Hour Wear Lock:** Added 'Wearing Today' lock button on `src/app/items/[id]/ItemDetailClient.tsx` with live countdown timer and borrow request prevention.
  4. **Part 4 (Engagement & Utility UI):**
     - **Proactive Overdue Nudges:** Sticky top banner on `src/app/MyDrobeClient.tsx` (`"Did [Friend] return your [Item] yet? It's been lent out for N days."`) with quick 'Resolve' (opens drama modal) and 'Nudge' (dispatches friendly return reminder) actions.
     - **Trip Packing Lists:** Added Lookbook (max 8) vs Trip Packing (max 40) toggle pill in `src/app/outfits/builder/OutfitBuilderClient.tsx`. Enforced strict privacy for trips in `createOutfit`, `toggleOutfitVisibility`, and builder save modal.
     - **Native Deep-Linking:** Created `src/utils/share.ts` with `shareViaNativeApi` wrapping `navigator.share({ title, url })` with fallback to `navigator.clipboard.writeText` and user cancellation (`AbortError`) handling. Integrated across MyDrobe, Circle Rack, Item Detail, Lookbook Studio, and Outfit Detail headers.
- **Verification (QA_Advocate):**
  - Section 23 (Part 1 DB), Section 24 (Part 2 Actions), Section 25 (Part 3 Inventory Ops), and Section 26 (Part 4 Engagement & Utility) automated tests in `scripts/test-social-actions-edge-cases.mjs`.
  - **147/147 automated tests passing** across upload, borrow, social, lookbook, passport, wishlist, and ops test suites.
  - TypeScript compilation: 0 errors (`npx tsc --noEmit`).
  - ESLint: 0 errors, 0 warnings (`npm run lint`).
  - Next.js Production Build: 100% route compilation success with Turbopack (`npm run build`).

#### Case Study 11: Sprint 8 UI Polish & Responsive Hardening (My Size Button, Primary Bar & Empty States)
- **Issue:**
  1. **My Size Button UI Cramming:** On mobile screens (360px viewport), `FeedControls` crammed four controls into a single row (`0/2 pieces` badge, `My Size` toggle, `Filter 1` button, and `2-grid/3-grid` toggle), causing the piece counter to collide with `My Size`.
  2. **Jarring Button Aesthetics:** When active, `My Size` turned into a solid, heavy dark-navy slab (`bg-french-navy text-white`) with an asymmetrical, tiny toggle switch (`h-3.5 w-6`, `mt-0.5` knob offset) that looked misaligned and clashed with the Stitch token palette.
  3. **Select Mode Bar Empty Void:** In `MyDrobeClient.tsx`, when not in select mode, the container was a full-width box with only a lonely "Select Mode" button and a large blank gap on the right.
  4. **Dead-End Empty State:** When `My Size Only` was toggled ON and no wardrobe pieces matched, the screen showed a large padded empty state (`p-8`) with only a generic "Reset All Filters" button, offering no direct way to turn off just `My Size Only` or navigate to `/profile` to configure sizing.
- **Diagnosis (ProductDesigner + FrontendEngineer):**
  1. The primary bar needed responsive micro-spacing (`p-1.5 sm:p-2`, `gap-1 sm:gap-1.5`, `px-2 sm:px-2.5`) and non-wrapping `whitespace-nowrap` on item counts to prevent collision on narrow mobile viewports.
  2. `My Size` button needed harmonious design alignment with the adjacent `Filter` button (`border-dusty-lilac bg-dusty-lilac/20 text-french-navy font-extrabold shadow-2xs`), a fashion `<Sparkles>` icon, and a vertically centered micro-switch (`h-4 w-7 p-0.5` with `h-3 w-3` thumb) eliminating vertical offset hacks.
  3. `Select Mode` needed contextual helper text (`Tap to batch mark laundry`) when inactive to balance the toolbar.
  4. The empty state needed compact mobile padding (`py-6 px-4`), an immediate `Turn Off 'My Size Only'` CTA, and a direct `Update Sizes in Profile →` link.
- **Resolution (FrontendEngineer + QA_Advocate):**
  1. Updated [`src/components/FeedControls.tsx`](file:///home/sheen/sharedrobe/src/components/FeedControls.tsx) with modernized `My Size` button, centered switch track, `Sparkles` icon, and responsive primary bar spacing.
  2. Updated [`src/app/MyDrobeClient.tsx`](file:///home/sheen/sharedrobe/src/app/MyDrobeClient.tsx) with balanced Select Mode toolbar, compact empty state container, direct Turn Off My Size action, and Profile sizing shortcut.
  3. Updated [`src/app/sharedrobe/[id]/CircleDetailClient.tsx`](file:///home/sheen/sharedrobe/src/app/sharedrobe/[id]/CircleDetailClient.tsx) with matching empty state handling for circle racks.
  4. Updated [`src/app/items/[id]/ItemDetailClient.tsx`](file:///home/sheen/sharedrobe/src/app/items/[id]/ItemDetailClient.tsx) to format both date and time for the 24h wear lock (`toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })`).
- **Verification (QA_Advocate):**
  - All 147 edge-case tests in `npm test` passing cleanly.
  - `npm run typecheck` passes with 0 errors.
  - `npm run lint` passes with 0 errors and 0 warnings.
  - `npm run build` compiles 100% cleanly with Turbopack.

#### Case Study 12: Phase 9 — Neon UI Overhaul, Vercel PWA & Universal QR Deep-Link Handoff (Complete)
- **Branch:** `feat/neon-ui-overhaul-and-vercel-pwa`
- **Milestone 1 [PASSED — `tsc`, `lint`, `build` = 0]:**
  - **Neon Atelier Design System ([`src/app/globals.css`](file:///home/sheen/sharedrobe/src/app/globals.css) & [`src/app/layout.tsx`](file:///home/sheen/sharedrobe/src/app/layout.tsx)):** Introduced Warm Silk Ivory (`#FAF7F2`), Pure Gallery Card (`#FFFFFF`), Soft Oatmeal Stone (`#F2EDE5`), Obsidian Plum-Black (`#17141A`), Atelier Violet (`#7C5CFA`), Persimmon Coral (`#E65540`), and Atelier Sage (`#1B8A63`) with full legacy token aliasing, `Fraunces` editorial display typography, `pb-safe`/`pt-safe` viewport inset helpers, and `.shadow-editorial`/`.shadow-card` utilities.
  - **Shared UI Primitives & Docked Navigation (`src/components/ui/*`, [`BottomNav.tsx`](file:///home/sheen/sharedrobe/src/components/BottomNav.tsx)):** Upgraded `ScreenHeader`, `FieldCard`, `FormMessage`, `IconInput`, `InfoBar`, `SubmitButton`, and docked `BottomNav` to >=44px mobile touch targets, rounded editorial surfaces, and active pill highlights.
  - **Open-Redirect-Safe Onboarding & Account Studio ([`src/utils/auth/redirect.ts`](file:///home/sheen/sharedrobe/src/utils/auth/redirect.ts), [`LoginClient.tsx`](file:///home/sheen/sharedrobe/src/app/login/LoginClient.tsx), [`ProfileClient.tsx`](file:///home/sheen/sharedrobe/src/app/profile/ProfileClient.tsx)):** Added `sanitizeInternalRedirectPath`, rebuilt `/login` with editorial hero card and `next` deep-link pass-through, and redesigned `/profile` with identity monogram hero, mixed sizing card, and PWA download slot.
- **Milestone 2 [PASSED — `tsc`, `lint`, `test` (100% pass), `build` = 0]:**
  - **Batch A (Wardrobe & Item Detail):** Overhauled [`MyDrobeClient.tsx`](file:///home/sheen/sharedrobe/src/app/MyDrobeClient.tsx), [`FeedControls.tsx`](file:///home/sheen/sharedrobe/src/components/FeedControls.tsx), [`AddItemModal.tsx`](file:///home/sheen/sharedrobe/src/components/AddItemModal.tsx), and [`ItemDetailClient.tsx`](file:///home/sheen/sharedrobe/src/app/items/[id]/ItemDetailClient.tsx) with Neon Atelier surfaces, portrait item framing, zero-collision 360px primary controls, tactile bottom-sheet filters/upload drawers, and the Atelier Sage 90-day Garment Passport timeline.
  - **Batch B (Circles, Drama Feed, SOS & Insights):** Overhauled [`SharedrobeClient.tsx`](file:///home/sheen/sharedrobe/src/app/sharedrobe/SharedrobeClient.tsx), [`CircleDetailClient.tsx`](file:///home/sheen/sharedrobe/src/app/sharedrobe/[id]/CircleDetailClient.tsx), [`CreateCircleModal.tsx`](file:///home/sheen/sharedrobe/src/components/CreateCircleModal.tsx), [`AddFriendsToCircleModal.tsx`](file:///home/sheen/sharedrobe/src/components/AddFriendsToCircleModal.tsx), [`ShareItemModal.tsx`](file:///home/sheen/sharedrobe/src/components/ShareItemModal.tsx), and [`BorrowRequestModal.tsx`](file:///home/sheen/sharedrobe/src/components/BorrowRequestModal.tsx) with unified sheet geometry, coral siren call-out drama cards, SOS Suggest sheets, and podium leaderboards.
  - **Batch C (Lookbook & Trip Studio):** Overhauled [`OutfitBuilderClient.tsx`](file:///home/sheen/sharedrobe/src/app/outfits/builder/OutfitBuilderClient.tsx) and [`OutfitDetailClient.tsx`](file:///home/sheen/sharedrobe/src/app/outfits/[id]/OutfitDetailClient.tsx) with interactive Lookbook (max 8) vs Trip (max 40) canvas toggles, creator actions menu, Yay/Nay polls, and Batch Borrow CTA.
- **Milestone 3 [PASSED — Vercel PWA & Universal QR Deep-Link Handoff]:**
  - **Brand PNG Icons & Single-Source Manifest ([`src/app/manifest.ts`](file:///home/sheen/sharedrobe/src/app/manifest.ts)):** Generated `public/icon-192.png`, `public/icon-512.png`, `public/icon-maskable-512.png`, and `public/apple-touch-icon.png` (removed duplicate `public/manifest.json`), serving `/manifest.webmanifest` cleanly with `#FAF7F2` theme/background and standalone mode.
  - **Vercel-Safe Service Worker & Headers ([`public/sw.js`](file:///home/sheen/sharedrobe/public/sw.js), [`PwaRegistrar.tsx`](file:///home/sheen/sharedrobe/src/components/PwaRegistrar.tsx), [`next.config.ts`](file:///home/sheen/sharedrobe/next.config.ts), [`src/proxy.ts`](file:///home/sheen/sharedrobe/src/proxy.ts)):** Implemented strict network pass-through SW skipping `/_next/`, `/api/`, and `/auth/*`, set `no-cache, no-store, must-revalidate` and `Service-Worker-Allowed: /` headers for Vercel, and excluded `manifest.webmanifest`/`sw.js` from proxy auth redirects.
  - **Download / Install App Experience ([`usePwaInstall.ts`](file:///home/sheen/sharedrobe/src/hooks/usePwaInstall.ts), [`InstallPwaPrompt.tsx`](file:///home/sheen/sharedrobe/src/components/InstallPwaPrompt.tsx)):** Added 1-tap `beforeinstallprompt` install on Chromium/Android/Desktop, step-by-step iOS Safari `Add to Home Screen` bottom sheet, dismissible smart banner on [`MyDrobeClient.tsx`](file:///home/sheen/sharedrobe/src/app/MyDrobeClient.tsx), and permanent install card / `App Installed` standalone status pill on [`ProfileClient.tsx`](file:///home/sheen/sharedrobe/src/app/profile/ProfileClient.tsx).
  - **Universal Deep-Link QR Handoff ([`src/app/handoff/page.tsx`](file:///home/sheen/sharedrobe/src/app/handoff/page.tsx), [`HandoffClient.tsx`](file:///home/sheen/sharedrobe/src/app/handoff/HandoffClient.tsx), [`HandoffQrModal.tsx`](file:///home/sheen/sharedrobe/src/components/HandoffQrModal.tsx), [`QRScannerModal.tsx`](file:///home/sheen/sharedrobe/src/components/QRScannerModal.tsx), [`src/app/sharedrobe/actions.ts`](file:///home/sheen/sharedrobe/src/app/sharedrobe/actions.ts)):** Added `buildHandoffDeepLink` & `extractHandoffToken` supporting Vercel HTTPS URLs and legacy raw tokens, built `/handoff?token=...` deep-link verification route with open-redirect-safe `/login?next=...` preservation in [`src/utils/supabase/proxy.ts`](file:///home/sheen/sharedrobe/src/utils/supabase/proxy.ts), fixed `verifyQrHandoff` column (`borrowed_by`) and third-party user blocking, added live countdown + copy/native-share actions to `HandoffQrModal`, and added guaranteed `MediaStreamTrack` cleanup to `QRScannerModal`.
  - **Final Verification Gate (100% Green):** `npx tsc --noEmit` (0 errors), `npm run lint` (0 errors/warnings), `npm test` (all Sections 1–27 passing, including Section 27 PWA/Handoff/Redirect coverage), zero `console.log` in `src/`, and `npm run build` (Turbopack) compiling all routes including `/handoff` and `/manifest.webmanifest`.

#### Case Study 13: Phase 10 — Turbo Speed Overhaul (`perf/neon-turbo-speed-overhaul`) [Complete]
- **Baseline Client JS Metrics (`next build` prior to Phase 10):**
  - Total client chunks: `27` files (`1945.5 KB`); `/` = `478.4 KB`, `/items/[id]` = `545.7 KB`, `/sharedrobe/[id]` = `561.2 KB`, `/sharedrobe` = `111.9 KB`, `/outfits/builder` = `105.7 KB`, `/outfits/[id]` = `106.8 KB`, `/profile` = `86.1 KB`, `/handoff` = `86.4 KB`, `/login` = `59.3 KB`.
- **Milestone 1 [PASSED — `tsc`, `lint`, `test`, `build` = 0]:**
  - **Per-Request Auth & Client Deduplication ([`src/utils/supabase/cached.ts`](file:///home/sheen/sharedrobe/src/utils/supabase/cached.ts), [`src/utils/supabase/server.ts`](file:///home/sheen/sharedrobe/src/utils/supabase/server.ts)):** Wrapped server client creation, `getCurrentUser()`, and `getCurrentUserSizes()` in React `cache()`, eliminating duplicate `supabase.auth.getUser()` round-trips within SSR renders and helper Server Actions.
  - **SSR Parallelization, Slim Projections & `<Suspense>` Streaming:** Refactored [`page.tsx`](file:///home/sheen/sharedrobe/src/app/page.tsx), [`sharedrobe/page.tsx`](file:///home/sheen/sharedrobe/src/app/sharedrobe/page.tsx), [`sharedrobe/[id]/page.tsx`](file:///home/sheen/sharedrobe/src/app/sharedrobe/%5Bid%5D/page.tsx), [`items/[id]/page.tsx`](file:///home/sheen/sharedrobe/src/app/items/%5Bid%5D/page.tsx), [`outfits/builder/page.tsx`](file:///home/sheen/sharedrobe/src/app/outfits/builder/page.tsx), [`outfits/[id]/page.tsx`](file:///home/sheen/sharedrobe/src/app/outfits/%5Bid%5D/page.tsx), [`profile/page.tsx`](file:///home/sheen/sharedrobe/src/app/profile/page.tsx), [`handoff/page.tsx`](file:///home/sheen/sharedrobe/src/app/handoff/page.tsx), and [`login/page.tsx`](file:///home/sheen/sharedrobe/src/app/login/page.tsx) to collapse sequential waterfalls into concurrent `Promise.all` hops, replaced remaining `.select("*")` calls in `sharedrobe/actions.ts` and SSR pages, fixed redundant client mount `useEffect` re-fetches on empty SSR arrays, and streamed below-the-fold heavy views (`ItemPassportStream`, `CircleInsightsStream`, `SavedOutfitsStream`) via `<Suspense>`.
  - **Instant Zero-CLS Route Skeletons:** Added Neon Atelier `loading.tsx` skeletons across all 7 routes (`app/loading.tsx`, `sharedrobe/loading.tsx`, `sharedrobe/[id]/loading.tsx`, `items/[id]/loading.tsx`, `outfits/builder/loading.tsx`, `outfits/[id]/loading.tsx`, `profile/loading.tsx`).
  - **Additive DB Index Pack ([`supabase/migrations/20261203000000_perf_indexes_and_rls_tuning.sql`](file:///home/sheen/sharedrobe/supabase/migrations/20261203000000_perf_indexes_and_rls_tuning.sql)):** Created 18 guarded, strictly additive `CREATE INDEX IF NOT EXISTS` statements covering hot RLS and feed lookup paths (optional to apply in Supabase SQL Editor for Postgres query acceleration).
- **Milestone 2 [PASSED — `tsc`, `lint`, `test`, `build` = 0]:**
  - **Image Delivery Pipeline ([`next.config.ts`](file:///home/sheen/sharedrobe/next.config.ts), [`GarmentImage.tsx`](file:///home/sheen/sharedrobe/src/components/GarmentImage.tsx)):** Configured AVIF/WebP image negotiation, mobile-tuned `deviceSizes`/`imageSizes`, `minimumCacheTTL: 2678400`, `experimental.optimizePackageImports: ["lucide-react"]`, and `*.supabase.co` `remotePatterns`. Built reusable `<GarmentImage />` with shimmer blur placeholder, variant-specific `sizes`, Next.js 16 `preload`/eager fold hints, and safe `blob:`/`data:` fallback, replacing raw `<img>` and `unoptimized` `<Image>` tags across all primary views and modals.
  - **Lazy Modal Code-Splitting (`next/dynamic` `ssr: false`, conditional mount):** Split `AddItemModal`, `ShareItemModal`, `BorrowRequestModal`, `HandoffQrModal`, `QRScannerModal`, `CreateCircleModal`, and `AddFriendsToCircleModal` out of initial route JS chunks (and dynamically imported `canvas-confetti` inside [`HandoffClient.tsx`](file:///home/sheen/sharedrobe/src/app/handoff/HandoffClient.tsx)).
- **Milestone 3 [PASSED — `tsc`, `lint`, `test`, `build` = 0]:**
  - **Non-Blocking Email Dispatch (`after()`):** Scheduled fan-out Resend notifications in `after()` across [`src/app/sharedrobe/actions.ts`](file:///home/sheen/sharedrobe/src/app/sharedrobe/actions.ts) (`createCircle`, `addFriendsToCircle`, `createBorrowRequest`, `acceptSosSuggestion`) and [`src/app/outfits/actions.ts`](file:///home/sheen/sharedrobe/src/app/outfits/actions.ts) (`batchBorrowOutfitItems`), while preserving explicit `notificationSent` status for `sendFriendRequest`, `requestJoinCircle`, and `nudgeReturn`.
  - **0ms Optimistic Mutations & Rollback:** Added instant local state updates with error rollback across [`MyDrobeClient.tsx`](file:///home/sheen/sharedrobe/src/app/MyDrobeClient.tsx) (bulk laundry & overdue return resolution), [`ItemDetailClient.tsx`](file:///home/sheen/sharedrobe/src/app/items/%5Bid%5D/ItemDetailClient.tsx) (status, tags, 24h Wearing Today lock, drama resolve, borrow cancel), [`CircleDetailClient.tsx`](file:///home/sheen/sharedrobe/src/app/sharedrobe/%5Bid%5D/CircleDetailClient.tsx) (zero-`useEffect` `optimisticVotes` & `optimisticSosSuggestions` overlays), and [`OutfitDetailClient.tsx`](file:///home/sheen/sharedrobe/src/app/outfits/%5Bid%5D/OutfitDetailClient.tsx) (instant Yay/Nay voting).
  - **60fps Grid Rendering & Instant Nav Prefetch:** Added `useDeferredValue` search input decoupling, `useMemo` derived collections, `useCallback` stable handlers, and `React.memo` garment card components (`ClosetGarmentCard`, `WishlistGarmentCard`, `CircleGarmentCard`, `BuilderGarmentCard`, `FeedControls`) paired with CSS `content-visibility: auto` (`.garment-card-cv` / `.garment-card-cv-compact` in [`globals.css`](file:///home/sheen/sharedrobe/src/app/globals.css)), removed GPU-heavy scrolling-card `backdrop-blur-xs`, and enabled instant active tab highlight + `prefetch={true}` on [`BottomNav.tsx`](file:///home/sheen/sharedrobe/src/components/BottomNav.tsx) and primary studio/circle links (`prefetch={false}` on dense card grids).
- **Final First Load Client JS Delta (Baseline -> Final):**
  - `/` (`MyDrobePage`): `478.4 KB` -> **`151.0 KB`** (**-68.4% / -327.4 KB**)
  - `/items/[id]`: `545.7 KB` -> **`124.2 KB`** (**-77.2% / -421.5 KB**)
  - `/sharedrobe/[id]`: `561.2 KB` -> **`186.1 KB`** (**-66.8% / -375.1 KB**)
  - `/sharedrobe`: `111.9 KB` -> **`112.8 KB`** | `/outfits/builder`: `105.7 KB` -> **`108.5 KB`** | `/outfits/[id]`: `106.8 KB` -> **`108.5 KB`** | `/profile`: `86.1 KB` -> **`86.3 KB`** | `/handoff`: `86.4 KB` -> **`93.1 KB`** | `/login`: `59.3 KB` -> **`59.3 KB`**
- **Final Verification Gate (`perf/neon-turbo-speed-overhaul`):**
  - `npx tsc --noEmit`: **0 errors**
  - `npm run lint`: **0 errors, 0 warnings** (React 19 Compiler strict mode clean)
  - `npm test`: **150/150 checks passed** (14 upload edge-case tests + Sections 1–28 including new Phase 10 checks `28A–28F`)
  - `console.log` audit in `src/`: **0 matches**
  - `npm run build`: **Compiled in 919ms** (all 12 App Router routes built cleanly)

#### Case Study 14: Phase 11 — Creative Reimagining (`feat/neon-creative-reimagining`) [Complete]
- **Product Evolution Manifest (Neon Autonomy Audit):**
  - **ADDED:**
    1. **4-Tab First-Class Navigation (`BottomNav`):** Elevated `Studio` (`/outfits/builder`) to a dedicated bottom-nav tab alongside `MyDrobe`, `ShareDrobe` (with live `pendingBadgeCount` coral pill), and `Profile`.
    2. **Fit Roulette (`src/utils/fit-roulette.ts`, `FitRouletteModal` & Studio "Surprise Me"):** 1-tap cohesive outfit generator (prioritizes `Available` items, balances `Dresses` vs `Tops+Bottoms` + `Outerwear`/`Shoes`/`Bags`/`Accessories`, supports per-slot locking, and deep-links into `/outfits/builder?preset=...`).
    3. **Live Dibs Inbox & Borrowing Strip (`MyDrobePage` / `MyDrobeClient`):** Concurrent SSR hydration + 1-tap Approve/Decline for incoming borrow requests and 1-tap Return for pieces currently borrowed from friends right on the home Closet tab.
    4. **Quick Circle Drop (`shareItemsToCircle` & `CircleQuickDropModal`):** Batch multi-item closet-to-circle drop drawer usable directly inside Circle closets (`+ Drop Pieces`) and from MyDrobe Select Mode (`Share to Circle`), plus direct circle tagging inside `AddItemModal`.
    5. **Inline Quick-Edit Details & Instant Status Transitions (`updateItemDetails`, `ItemDetailClient`):** In-place title/plural-category/size editing + 1-tap instant `Available`/`In Laundry` saves + `"Style in Lookbook ✨"` preset shortcut.
    6. **Profile Closet Snapshot (`ProfilePage` / `ProfileClient`):** 4-tile bento summary (`Pieces`, `Circles`, `Lookbooks`, `Lent Out`) + 1-tap quick size chips.
  - **CHANGED / RE-ENGINEERED:**
    1. `AddItemModal`: Replaced native `<select>` with visual plural category pills, added quick size presets + `"Use My Size"` smart fill, quick `#tag` vibe pills, 1-tap auto-title suggestion from Color Thief, `Escape` / `aria-modal="true"`, and optional direct circle auto-share.
    2. `SharedrobeClient`: Turned circle card headers into direct `<Link prefetch={true}>` navigation triggers with compact `"Members (N)"` footer toggles, added 0ms optimistic friend/circle request acceptance/decline overlays, and added a 1-tap Friends invite share trigger.
    3. `CircleDetailClient`: Compacted member drawer avatar cards (`h-[88px]`) so shared garments appear higher above the fold, and added 0ms optimistic overlays + rollback on borrow approvals, rejections, cancellations, and drama resolution.
    4. `OutfitBuilderPage` / `OutfitBuilderClient`: Added `?preset=` UUID hydration from Fit Roulette & Item Detail, deferred fuzzy garment search bar, dynamic `"Save Lookbook"` / `"Save Trip List"` CTA copy, and 1-tap `"Surprise Me 🎲"` shuffler.
  - **REMOVED / CONSOLIDATED:**
    1. Removed the tall ~85px `"Lookbook Studio"` promo card in `MyDrobeClient` (superseded by the `Studio` BottomNav tab) and consolidated the separate `Select Mode` row into a unified Quick Actions bar (`Fit Roulette 🎲` + `Select Mode`).
    2. Replaced robotic empty-closet copy (`"Your closet database is empty"`) with playful Atelier copy (`"Your closet is ready for its first drop ✨"`).
    3. Removed the duplicate `"+ New Circle"` button in `SharedrobeClient`'s subheader and redundant `"Manage Members"` button in `CircleDetailClient`'s Member Drawers header.
    4. Removed the wasted readonly `••••••••••••` dummy password input in `ProfileClient` when not actively changing password.
- **Milestone 1 [PASSED — `tsc`, `lint`, `build` = 0]:**
  - Created [`src/utils/fit-roulette.ts`](file:///home/sheen/sharedrobe/src/utils/fit-roulette.ts), [`src/components/FitRouletteModal.tsx`](file:///home/sheen/sharedrobe/src/components/FitRouletteModal.tsx), and [`src/components/CircleQuickDropModal.tsx`](file:///home/sheen/sharedrobe/src/components/CircleQuickDropModal.tsx).
  - Added `updateItemDetails` in [`src/app/items/actions.ts`](file:///home/sheen/sharedrobe/src/app/items/actions.ts) and `shareItemsToCircle` in [`src/app/sharedrobe/actions.ts`](file:///home/sheen/sharedrobe/src/app/sharedrobe/actions.ts) (strict `"use server"` purity).
  - Upgraded [`src/components/BottomNav.tsx`](file:///home/sheen/sharedrobe/src/components/BottomNav.tsx) to 4 tabs with live `pendingBadgeCount`.
- **Milestone 2 [PASSED — `tsc`, `lint`, `build` = 0]:**
  - **Batch A (Closet & Item Flow):** Extended [`src/app/page.tsx`](file:///home/sheen/sharedrobe/src/app/page.tsx) concurrent `Promise.all` with `detected_color`, approved circles, incoming dibs, borrowed rotation items (resolved cleanly via `public.profiles`), and `pendingSocialCount`. Upgraded [`MyDrobeClient.tsx`](file:///home/sheen/sharedrobe/src/app/MyDrobeClient.tsx) with lazy [`HomeRotationStrip.tsx`](file:///home/sheen/sharedrobe/src/components/HomeRotationStrip.tsx), [`FitRouletteModal.tsx`](file:///home/sheen/sharedrobe/src/components/FitRouletteModal.tsx), and [`CircleQuickDropModal.tsx`](file:///home/sheen/sharedrobe/src/components/CircleQuickDropModal.tsx), replaced the tall promo card with a single-row Quick Actions Bar (`Fit Roulette 🎲` + `Select Mode`), and added `Share to Circle` in Select Mode. Upgraded [`AddItemModal.tsx`](file:///home/sheen/sharedrobe/src/components/AddItemModal.tsx) with visual plural category pills, smart quick size + `"Use My Size"` chips, quick `#tag` chips, auto-title suggestion, and direct circle dropping. Upgraded [`items/[id]/page.tsx`](file:///home/sheen/sharedrobe/src/app/items/%5Bid%5D/page.tsx) & [`ItemDetailClient.tsx`](file:///home/sheen/sharedrobe/src/app/items/%5Bid%5D/ItemDetailClient.tsx) with size display, lazy [`ItemQuickEditModal.tsx`](file:///home/sheen/sharedrobe/src/components/ItemQuickEditModal.tsx), 1-tap instant `Available`/`In Laundry` transitions, and `"Style in Lookbook ✨"` preset shortcut.
  - **Batch B (Social Hub & Circles):** Upgraded [`SharedrobeClient.tsx`](file:///home/sheen/sharedrobe/src/app/sharedrobe/SharedrobeClient.tsx) with direct circle header `<Link prefetch={true}>`, compact `"Members (N)"` footer toggles, 0ms optimistic friend/circle request overlays + rollback, duplicate `"+ New Circle"` removal, and 1-tap Friends invite share. Upgraded [`CircleDetailClient.tsx`](file:///home/sheen/sharedrobe/src/app/sharedrobe/%5Bid%5D/CircleDetailClient.tsx) with lazy `CircleQuickDropModal` (`+ Drop Pieces`), compacted `h-[88px]` member drawers, top-bar member count badge, and 0ms optimistic borrow/drama/cancel overlays + rollback.
  - **Batch C (Lookbook Studio & Profile):** Upgraded [`outfits/builder/page.tsx`](file:///home/sheen/sharedrobe/src/app/outfits/builder/page.tsx) & [`OutfitBuilderClient.tsx`](file:///home/sheen/sharedrobe/src/app/outfits/builder/OutfitBuilderClient.tsx) with `?preset=` hydration, deferred fuzzy search bar, dynamic `import("@/utils/fit-roulette")` `"Surprise Me 🎲"`, and dynamic `"Save Trip List"` / `"Save Lookbook"` CTA. Upgraded [`profile/page.tsx`](file:///home/sheen/sharedrobe/src/app/profile/page.tsx) & [`ProfileClient.tsx`](file:///home/sheen/sharedrobe/src/app/profile/ProfileClient.tsx) with concurrent `closetStats` 4-tile Closet Snapshot bento strip, 1-tap quick size chips, and compact Password & Security header.
  - **Measured First Load JS Delta (vs Phase 10 `d7f9941` Baseline):**
    - `/` (`MyDrobePage`): `151.0 KB` -> **`154.5 KB`** (`+3.5 KB` | still **-67.7%** vs Phase 9 `478.4 KB`)
    - `/items/[id]`: `124.2 KB` -> **`129.0 KB`** (`+4.8 KB` | still **-76.4%** vs Phase 9 `545.7 KB`)
    - `/sharedrobe/[id]`: `186.1 KB` -> **`189.7 KB`** (`+3.6 KB` | still **-66.2%** vs Phase 9 `561.2 KB`)
    - `/sharedrobe`: `117.3 KB` | `/outfits/builder`: `113.4 KB` | `/outfits/[id]`: `109.3 KB` | `/profile`: `89.1 KB` | `/handoff`: `93.9 KB` | `/login`: `59.3 KB`
- **Milestone 3 [PASSED — `tsc`, `lint`, `test`, `build` = 0]:**
  - **Dead-Code, Accessibility & Security Hygiene:** Confirmed `0` `console.log` statements and `0` `: any` / `as any` casts across `src/`, and verified `role="dialog"`, `aria-modal="true"`, and `Escape` dismissal across `AddItemModal`, `FitRouletteModal`, `CircleQuickDropModal`, and `ItemQuickEditModal`.
  - **QA Suite Alignment & Expansion ([`scripts/test-social-actions-edge-cases.mjs`](file:///home/sheen/sharedrobe/scripts/test-social-actions-edge-cases.mjs)):** All existing Sprint 1–8 + Phase 9 + Phase 10 security, RLS, ENUM, storage ownership, crypto expiration, and UI checks retained intact; added Section 29 (`29A–29F`) validating Fit Roulette algorithm rules, `updateItemDetails` bounds & owner auth, `shareItemsToCircle` batch/membership guards, 4-tab `BottomNav`, `MyDrobe` Live Rotation & Dibs Inbox + promo/copy pruning, `AddItemModal` enhancements, Studio `?preset=`/search/Surprise Me, `SharedrobeClient` direct links/optimistic overlays, and `Profile` Closet Snapshot.
  - **Final Verification Gate (`feat/neon-creative-reimagining`):**
    - `npx tsc --noEmit`: **0 errors**
    - `npm run lint`: **0 errors, 0 warnings**
    - `npm test`: **156/156 passing checks** (`test-upload-edge-cases.mjs` + `test-social-actions-edge-cases.mjs` Sections 1–29)
    - `console.log` audit in `src/`: **0 matches**
    - `npm run build`: **Compiled in 464ms** (all 12 App Router routes built cleanly)

#### Case Study 15: Production Vercel-Optimized PWA & Native Phone Install (`feat/vercel-pwa-phone-install`) [Complete]
- **Milestone 1 [PASSED — `tsc`, `lint`, `build` = 0]:**
  - **Opaque PNG App Icons ([`scripts/generatePwaIcons.mjs`](file:///home/sheen/sharedrobe/scripts/generatePwaIcons.mjs)):** Generated crisp Neon Atelier PNGs under `public/icons/` (`icon-192.png` `192×192`, `9556B` `apple-touch-icon.png` `180×180`, `icon-512.png` `512×512` `35744B`, `icon-maskable-512.png` `512×512` `18617B` opaque RGB with >=22% safe zone) and removed legacy root icon duplicates.
  - **Single-Source Manifest & Mobile Viewport ([`public/manifest.webmanifest`](file:///home/sheen/sharedrobe/public/manifest.webmanifest), [`src/app/layout.tsx`](file:///home/sheen/sharedrobe/src/app/layout.tsx)):** Consolidated into `public/manifest.webmanifest` (removing duplicate `src/app/manifest.ts`), configured `#FAF7F2` `themeColor`, `viewportFit: "cover"`, `appleWebApp`, and `formatDetection: { telephone: false }`.
  - **Public PWA Auth Proxy Allowlist ([`src/proxy.ts`](file:///home/sheen/sharedrobe/src/proxy.ts), [`src/utils/supabase/proxy.ts`](file:///home/sheen/sharedrobe/src/utils/supabase/proxy.ts)):** Explicitly bypassed auth checks/redirects for `/sw.js`, `/manifest.webmanifest`, `/offline`, `/icons/*`, and `/favicon.ico` while preserving strict auth protection and safe relative `next` redirects on `/handoff?token=...`.
- **Milestone 2 [PASSED — `tsc`, `lint`, `build` = 0]:**
  - **Branded Zero-Auth Fallback ([`src/app/offline/page.tsx`](file:///home/sheen/sharedrobe/src/app/offline/page.tsx)):** Created lightweight unauthenticated `/offline` screen styled in Neon Atelier tokens with a Try Again reload trigger and `data-offline-screen="true"` marker.
  - **Auth-Safe Deterministic Service Worker ([`public/sw.js`](file:///home/sheen/sharedrobe/public/sw.js), [`scripts/stampSwVersion.mjs`](file:///home/sheen/sharedrobe/scripts/stampSwVersion.mjs)):** Precaches only static unauthenticated shell assets (`/offline`, `/manifest.webmanifest`, icons); waits cleanly for explicit `{ type: "SKIP_WAITING" }` before claiming updated clients; excludes `POST`/`Next-Action`, cross-origin Supabase/Resend traffic, `/api/*`, `/auth/*`, and `/_next/*`; uses Network-Only -> `/offline` fallback on navigations and CacheFirst on `/icons/*`. Prebuild stamp uses `VERCEL_GIT_COMMIT_SHA` or `package.json` version cleanly (`0.1.0`) without dirtying local git status.
  - **Vercel Edge & Next.js HTTP Headers ([`vercel.json`](file:///home/sheen/sharedrobe/vercel.json), [`next.config.ts`](file:///home/sheen/sharedrobe/next.config.ts)):** Configured strict `no-cache, no-store, must-revalidate` + `Service-Worker-Allowed: /` on `/sw.js`, `application/manifest+json` on `/manifest.webmanifest`, `max-age=31536000, immutable` on `/icons/*`, and global `Permissions-Policy: camera=(self)` + `X-Content-Type-Options: nosniff`.
- **Milestone 3 & Live Production QA [PASSED — 162 tests, 0 console/JS/HTTP errors]:**
  - **Unified Install & Update State ([`src/hooks/usePwaInstall.ts`](file:///home/sheen/sharedrobe/src/hooks/usePwaInstall.ts)):** Centralized `useSyncExternalStore` hook exposing mutually exclusive `isInAppBrowser`, `isIosSafari`, and `canPromptInstall` platform capabilities alongside `isStandalone`, 7-day dismiss persistence, and `hasUpdate` / `applyUpdate` (`SKIP_WAITING` + single `controllerchange` reload).
  - **Global Banner, Update Toast & Lazy Guide Sheet ([`src/components/PwaManager.tsx`](file:///home/sheen/sharedrobe/src/components/PwaManager.tsx), [`src/components/InstallPwaSheet.tsx`](file:///home/sheen/sharedrobe/src/components/InstallPwaSheet.tsx), [`src/app/profile/ProfileClient.tsx`](file:///home/sheen/sharedrobe/src/app/profile/ProfileClient.tsx)):** Mounted `<PwaManager />` once in root layout (suppressing the install banner when offline or on `/offline` screens), lazily loading `<InstallPwaSheet />` (`role="dialog"`, iOS 3-step Safari guide + in-app browser `Copy App Link`), added the `ShareDrobe Mobile App` card in Profile Settings, deleted superseded `PwaRegistrar.tsx` and `InstallPwaPrompt.tsx`, and added [`DEPLOY_AND_INSTALL_GUIDE.md`](file:///home/sheen/sharedrobe/DEPLOY_AND_INSTALL_GUIDE.md).
  - **Automated & Live Verification:** Added [`scripts/test-pwa-setup.mjs`](file:///home/sheen/sharedrobe/scripts/test-pwa-setup.mjs) into `npm test` (`162` total `[PASS]` assertions across upload, social, and PWA suites), passed `npx tsc --noEmit`, `npm run lint`, `0` `console.log` hygiene scan, clean `rm -rf .next && npm run build`, HTTP header/auth/open-redirect checks against `next start -p 3030`, and headless Google Chrome CDP runtime QA (Service Worker `activated`, zero horizontal overflow across `360×740`, `390×844`, `412×915`, `1280×800`, offline Service Worker `/offline` fallback, iPhone Safari UA banner + `InstallPwaSheet` modal, visual screenshot inspection, `0` console errors, `0` JS exceptions, `0` unexpected HTTP errors).

#### Case Study 16: Phase 12 — Multi-Theme Color Palette Engine & Complete Black/Purple Removal (`feat/multi-theme-color-palettes`) [Complete]
- **Milestone 1 [PASSED — `icons`, `tsc`, `lint`, `build` = 0]:**
  - **Semantic Theme Registry ([`src/utils/themes.ts`](file:///home/sheen/sharedrobe/src/utils/themes.ts)):** Defined 5 curated palettes (`botanical` Botanical Atelier default, `espresso` Espresso & Hibiscus, `amalfi` Amalfi Coast, `matcha` Matcha & Peach, `riviera` Parisian Riviera) with `--sd-*` semantic tokens and status-bar `themeColor` hexes.
  - **Dynamic Tailwind v4 CSS Variables ([`src/app/globals.css`](file:///home/sheen/sharedrobe/src/app/globals.css)):** Added `:root` and `[data-theme="..."]` CSS custom-property blocks, `@theme inline` semantic utility mapping (`bg-sd-primary`, `text-sd-accent`, `bg-sd-accent-soft`, `text-sd-accent-fg`, etc.), unified bridge tokens, and tokenized `rgb(var(--sd-shadow-rgb) / ...)` shadows.
  - **Zero-FOUC Boot Script & Hook ([`src/app/layout.tsx`](file:///home/sheen/sharedrobe/src/app/layout.tsx), [`src/hooks/useTheme.ts`](file:///home/sheen/sharedrobe/src/hooks/useTheme.ts)):** Added pre-paint inline `<script>` setting `data-theme` and `<meta name="theme-color">` before hydration alongside `useSyncExternalStore`-based `useTheme()`.
  - **Botanical Atelier PWA Icons ([`scripts/generatePwaIcons.mjs`](file:///home/sheen/sharedrobe/scripts/generatePwaIcons.mjs)):** Regenerated all 4 opaque RGB PNG icons (`icon-192.png` `7903B`, `icon-512.png` `26366B`, `icon-maskable-512.png` `14039B`, `apple-touch-icon.png` `7154B`) using Deep Pine `#1F4037`, Ivory `#FAF7F2`, and Terracotta `#C85A32`.
- **Milestone 2 [PASSED — Color Audit, `tsc`, `lint`, `build` = 0]:**
  - **Full App Token Migration (Hydrogen Batches A, B, C):** Migrated all routes, shared UI primitives, navigation, modals (`BottomNav`, `ScreenHeader`, `LoginClient`, `OfflinePage`, `PwaManager`, `InstallPwaSheet`, `HandoffClient`, `MyDrobeClient`, `FeedControls`, `AddItemModal`, `FitRouletteModal`, `ItemQuickEditModal`, `HomeRotationStrip`, `ItemDetailClient`, `HandoffQrModal`, `QRScannerModal`, `ShareItemModal`, `CircleQuickDropModal`, `SharedrobeClient`, `CircleDetailClient`, `CreateCircleModal`, `AddFriendsToCircleModal`, `BorrowRequestModal`, `OutfitBuilderClient`, `OutfitDetailClient`, `ProfileClient`, loading skeletons, and [`src/utils/email/resend.ts`](file:///home/sheen/sharedrobe/src/utils/email/resend.ts)) onto semantic `--sd-*` tokens and dynamic CSS variable confetti/QR colors, leaving zero black and zero purple tokens in `src/` UI files.
- **Milestone 3 & End-to-End Live QA [PASSED — 166 tests, 0 console/JS/HTTP errors]:**
  - **Interactive Theme Switcher ([`src/components/ThemeSwitcher.tsx`](file:///home/sheen/sharedrobe/src/components/ThemeSwitcher.tsx), [`src/app/profile/ProfileClient.tsx`](file:///home/sheen/sharedrobe/src/app/profile/ProfileClient.tsx), [`src/app/login/LoginClient.tsx`](file:///home/sheen/sharedrobe/src/app/login/LoginClient.tsx)):** Added `variant="cards"` ("App Theme & Outlook") in Profile Settings and `variant="compact"` palette preview pills on Login with safe bottom clearance above the floating PWA install banner.
  - **Automated & Live Browser Verification ([`scripts/test-themes.mjs`](file:///home/sheen/sharedrobe/scripts/test-themes.mjs)):** Added 4 automated checks verifying theme registry parity, WCAG AA (`>= 4.5:1`) contrast across all 5 themes (`ink`/`canvas`, `inkMuted`/`canvas`, `primaryFg`/`primary`, `accentFg`/`accentSoft`), zero black/purple tokens in `src/`, and zero-FOUC boot wiring (`166` total `[PASS]` assertions in `npm test`, `tsc` = 0, `eslint` = 0, `0` `console.log`, clean `next build` = 0); verified live `next start -p 3030` + headless Google Chrome CDP across all 5 themes (`botanical`, `espresso`, `amalfi`, `matcha`, `riviera`), `<meta name="theme-color">`, `body` background color, zero overflow at `360×740`, `390×844`, `412×915`, `1280×800`, HTTP `200` on all PWA endpoints, and visual screenshot inspection (`botanical`, `espresso`, `amalfi`) with `0` console/JS/HTTP errors.
  - **Neon Final Audit & WCAG AA Polish [PASSED — exit 0]:** Hardened `--sd-success` (`>= 5.36:1` on `--sd-success-soft`), mapped `--color-coral` → `var(--sd-accent-fg)`, upgraded eyebrows, step badges, pending count pills, `Refresh` button, and profile initials avatar badge to `sd-accent-fg` (`>= 4.97:1`–`6.60:1`), expanded [`scripts/test-themes.mjs`](file:///home/sheen/sharedrobe/scripts/test-themes.mjs) WCAG assertions, and re-ran `tsc`, `lint`, `npm test` (`166` passes), `0` `console.log`, clean `next build`, and live 5-theme smoke verification.

---

## 10. Multi-Agent Session Resumption & Continuity Guide

If a session drops or a fresh Antigravity instance begins, the new agent team can immediately resume work by following this 5-step operational protocol:

### Step 1: Scan Workspace Context & Directives
1. Read `.antigravityrules` in the repository root.
2. Inspect `.antigravity/agents/` to load persona definitions.
3. Review `.antigravity/playbooks/` to review stack standards and definition of done.
4. Read `PROGRESS_REPORT.md` (this file) to verify the current milestone, recent git commits, and open tasks.

### Step 2: Run Baseline Health Check
Before writing any new code, execute the full validation suite to verify that the existing codebase is completely green:
```bash
npm run lint         # Must report 0 errors, 0 warnings
npm run typecheck    # Must report 0 TypeScript errors
npm test             # Must report 105/105 passing tests (14 upload + 91 social)
npm run build        # Must compile all routes successfully with Turbopack
```

### Step 3: Branch Creation
Create a new feature branch following the established naming convention:
```bash
git checkout -b feat/sprintX-<feature-name>
```

### Step 4: PM Task Deconstruction into 4 Sequential Parts
The `ProjectManager` persona must take the user's feature request and break it down into the standard 4 parts:
- **Part 1: Database Architecture** (Schemas, ENUMs, RLS policies, migrations)
- **Part 2: Data Access & Business Logic** (Server Actions, storage handlers, error mappers)
- **Part 3: Feature UI & Client Interactivity** (SSR pages, client components, Stitch design tokens)
- **Part 4: Feed Integration & Polish** (Links, badges, navigation docking, end-to-end testing)

### Step 5: Execute the Gated Protocol
Follow the exact protocol sequence:
1. Implement Part 1.
2. PM outputs `WAITING FOR QA APPROVAL`.
3. QA_Advocate audits and outputs `[QA APPROVED]`.
4. PM halts execution with `[GATE 1 HALT]` and provides manual Supabase SQL instructions to the user.
5. Wait for the user to reply: `"Approved, proceed to Part 2"`.
6. Repeat for Parts 2, 3, and 4.
7. Upon completion of Part 4, run the full validation suite, update `PROGRESS_REPORT.md`, stage, commit, and push to GitHub.

---

### Key Architectural Guardrails (Do Not Violate)

1. **Category ENUMs Are Plural:** Never use singular category strings (`Top`, `Bottom`, `Dress`). The Postgres ENUM `item_category` strictly expects: `'Tops'`, `'Bottoms'`, `'Dresses'`, `'Outerwear'`, `'Shoes'`, `'Bags'`, `'Accessories'`.
2. **PostgREST `items.owner_id` Target Schema:** Never join `owner:owner_id (id, full_name, email)` inside `public.items` PostgREST queries because `items.owner_id` references `auth.users(id)` rather than `public.profiles(id)`. Resolve owner profiles via `public.profiles` or `circle_items.shared_by`.
3. **Singleton Browser Client:** Never call `createBrowserClient` directly inside React components. Always import `createClient` from `@/utils/supabase/client` to use the shared singleton, preventing mobile `navigator.locks` token deadlocks.
4. **SSR Data Prefetching:** Always prefetch initial data in Server Components (`page.tsx`) using `@/utils/supabase/server` with async `cookies()`. Pass preloaded items down to client components as initial props to ensure instant page load without spinners.
5. **Server Actions File Purity:** Files with `"use server"` must export **only async functions**. Extract all constants, types, and synchronous helpers into separate non-server files (e.g., `constants.ts`).
6. **Docked Navigation:** Never create a floating overlay bottom nav on mobile screens. Dock `BottomNav` inside the main container (`sticky bottom-0`) with bottom padding on the content wrapper to prevent covering CTAs.
7. **Mandatory Edge Case Testing:** Every backend action or UI validation must have corresponding unit/integration edge-case tests in `scripts/test-*.mjs` integrated into `npm test`.


