-- ==============================================================================
-- Migration: Sprint 8 & 9 Combined - Autonomous Ops, Wearing Today & Trip Packing
-- Migration File: supabase/migrations/20261122000000_sprint8_9_combined.sql
-- Target: Supabase Postgres
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Custom Types & ENUMs: outfit_type ('lookbook', 'trip')
-- ------------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'outfit_type') THEN
    CREATE TYPE public.outfit_type AS ENUM (
      'lookbook',
      'trip'
    );
  END IF;
END $$;

COMMENT ON TYPE public.outfit_type IS 'Type of curated collection: lookbook (styled capsule) or trip (packing list)';

-- ------------------------------------------------------------------------------
-- 2. Items Table: Add detected_color and wearing_today_until
-- ------------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'items' 
      AND column_name = 'detected_color'
  ) THEN
    ALTER TABLE public.items ADD COLUMN detected_color text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'items' 
      AND column_name = 'wearing_today_until'
  ) THEN
    ALTER TABLE public.items ADD COLUMN wearing_today_until timestamptz;
  END IF;
END $$;

COMMENT ON COLUMN public.items.detected_color IS 'Hex color code or primary color extracted from garment photo';
COMMENT ON COLUMN public.items.wearing_today_until IS 'Active 24-hour timestamp lock when the owner is wearing the garment today';

-- Performance index for checking active wearing_today locks
CREATE INDEX IF NOT EXISTS idx_items_wearing_today_until 
  ON public.items (wearing_today_until);

-- ------------------------------------------------------------------------------
-- 3. Outfits Table: Add outfit_type Column with Default 'lookbook'
-- ------------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'outfits' 
      AND column_name = 'outfit_type'
  ) THEN
    ALTER TABLE public.outfits ADD COLUMN outfit_type public.outfit_type NOT NULL DEFAULT 'lookbook';
  END IF;
END $$;

COMMENT ON COLUMN public.outfits.outfit_type IS 'Type of outfit collection: lookbook (max 8 garments) or trip packing list (max 40 garments)';

-- Performance index for outfit queries filtered by type
CREATE INDEX IF NOT EXISTS idx_outfits_outfit_type 
  ON public.outfits (outfit_type);
