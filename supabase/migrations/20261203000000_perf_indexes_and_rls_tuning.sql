-- ==============================================================================
-- Migration: Phase 10 Performance Index Pack (Strictly Additive / Safe Idempotent)
-- File: supabase/migrations/20261203000000_perf_indexes_and_rls_tuning.sql
-- Target: Supabase Postgres
-- Notes: Optional to run manually; zero schema/breaking dependencies.
-- ==============================================================================

DO $$
BEGIN
  IF to_regclass('public.items') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_items_owner_created
      ON public.items (owner_id, created_at DESC);

    CREATE INDEX IF NOT EXISTS idx_items_borrowed_by_active
      ON public.items (borrowed_by)
      WHERE borrowed_by IS NOT NULL;
  END IF;

  IF to_regclass('public.circle_members') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_circle_members_user_status_circle
      ON public.circle_members (user_id, status, circle_id);

    CREATE INDEX IF NOT EXISTS idx_circle_members_circle_status
      ON public.circle_members (circle_id, status);
  END IF;

  IF to_regclass('public.circle_items') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_circle_items_circle_created
      ON public.circle_items (circle_id, created_at DESC);

    CREATE INDEX IF NOT EXISTS idx_circle_items_item_circle
      ON public.circle_items (item_id, circle_id);
  END IF;

  IF to_regclass('public.borrow_requests') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_borrow_requests_item_status
      ON public.borrow_requests (item_id, status);

    CREATE INDEX IF NOT EXISTS idx_borrow_requests_requester_status
      ON public.borrow_requests (requester_id, status);

    CREATE INDEX IF NOT EXISTS idx_borrow_requests_circle_created
      ON public.borrow_requests (circle_id, created_at DESC);
  END IF;

  IF to_regclass('public.circle_activity') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_circle_activity_circle_created
      ON public.circle_activity (circle_id, created_at DESC);

    CREATE INDEX IF NOT EXISTS idx_circle_activity_target_item_created
      ON public.circle_activity (target_item_id, created_at DESC);
  END IF;

  IF to_regclass('public.outfit_items') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_outfit_items_outfit_id
      ON public.outfit_items (outfit_id);
  END IF;

  IF to_regclass('public.outfit_votes') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_outfit_votes_outfit_id
      ON public.outfit_votes (outfit_id);
  END IF;

  IF to_regclass('public.sos_requests') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_sos_requests_circle_status_created
      ON public.sos_requests (circle_id, status, created_at DESC);
  END IF;

  IF to_regclass('public.sos_suggestions') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_sos_suggestions_sos_id
      ON public.sos_suggestions (sos_id);
  END IF;

  IF to_regclass('public.friendships') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_friendships_requester_status
      ON public.friendships (requester_id, status);

    CREATE INDEX IF NOT EXISTS idx_friendships_addressee_status
      ON public.friendships (addressee_id, status);
  END IF;

  IF to_regclass('public.wishlists') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_wishlists_user_created
      ON public.wishlists (user_id, created_at DESC);
  END IF;
END $$;
