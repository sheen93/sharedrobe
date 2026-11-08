-- ==============================================================================
-- Migration: Sprint 7 Discovery, Sizing & Private Wishlists
-- Migration File: supabase/migrations/20261115000000_sprint7_discovery.sql
-- Target: Supabase Postgres
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Profiles Table: Add Sizing Columns (Support Mixed Formats e.g., "M", "6", "US 8", "38")
-- ------------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'profiles' 
      AND column_name = 'top_size'
  ) THEN
    ALTER TABLE public.profiles ADD COLUMN top_size text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'profiles' 
      AND column_name = 'bottom_size'
  ) THEN
    ALTER TABLE public.profiles ADD COLUMN bottom_size text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'profiles' 
      AND column_name = 'shoe_size'
  ) THEN
    ALTER TABLE public.profiles ADD COLUMN shoe_size text;
  END IF;
END $$;

COMMENT ON COLUMN public.profiles.top_size IS 'User preferred top size (e.g., XS, S, M, L, XL, 4, 6, 8, etc.)';
COMMENT ON COLUMN public.profiles.bottom_size IS 'User preferred bottom/waist size (e.g., 26, 28, 30, S, M, 4, 6, etc.)';
COMMENT ON COLUMN public.profiles.shoe_size IS 'User preferred footwear size (e.g., 7, 7.5, 8, 38, 39, US 8, etc.)';

-- ------------------------------------------------------------------------------
-- 2. Items Table: Add Garment Size Column
-- ------------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'items' 
      AND column_name = 'size'
  ) THEN
    ALTER TABLE public.items ADD COLUMN size text;
  END IF;
END $$;

COMMENT ON COLUMN public.items.size IS 'Garment size string (e.g., S, M, L, 4, 28, US 8, One Size, etc.)';

-- ------------------------------------------------------------------------------
-- 3. Wishlists Table: Private Bookmarked Items
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.wishlists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  item_id uuid NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT wishlists_user_item_unique UNIQUE (user_id, item_id)
);

COMMENT ON TABLE public.wishlists IS 'Private bookmarked wardrobe items per user';

-- Performance indexes for wishlist queries
CREATE INDEX IF NOT EXISTS idx_wishlists_user_created 
  ON public.wishlists (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_wishlists_item 
  ON public.wishlists (item_id);

-- ------------------------------------------------------------------------------
-- 4. Row-Level Security (RLS) on Wishlists (100% Private to User)
-- ------------------------------------------------------------------------------
ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS wishlists_select_owner_only ON public.wishlists;
CREATE POLICY wishlists_select_owner_only
  ON public.wishlists
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS wishlists_insert_owner_only ON public.wishlists;
CREATE POLICY wishlists_insert_owner_only
  ON public.wishlists
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS wishlists_delete_owner_only ON public.wishlists;
CREATE POLICY wishlists_delete_owner_only
  ON public.wishlists
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);
