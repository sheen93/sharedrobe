-- ==============================================================================
-- Migration: Sprint 6 Analytics, Leaderboards, Timeline & QR Handoff
-- File: supabase/migrations/20261108000000_sprint6_analytics_qr.sql
-- Target: Supabase Postgres
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Custom Types & ENUMs
-- ------------------------------------------------------------------------------
-- Extend circle_activity_type ENUM to support verified in-person QR handoffs
ALTER TYPE public.circle_activity_type ADD VALUE IF NOT EXISTS 'qr_handoff_verified';

-- ------------------------------------------------------------------------------
-- 2. View: circle_leaderboards
-- Aggregates top 3 lenders and top 3 borrowers per circle_id.
-- Strictly secured to approved circle members via security_invoker & is_circle_member.
-- ------------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.circle_leaderboards
WITH (security_invoker = true)
AS
WITH lender_counts AS (
  SELECT
    br.circle_id,
    i.owner_id AS user_id,
    'lender'::text AS role_type,
    COUNT(br.id)::bigint AS activity_count
  FROM public.borrow_requests br
  JOIN public.items i ON i.id = br.item_id
  JOIN public.circle_members cm ON cm.circle_id = br.circle_id AND cm.user_id = i.owner_id AND cm.status = 'approved'
  WHERE br.status IN ('approved', 'returned')
  GROUP BY br.circle_id, i.owner_id
),
borrower_counts AS (
  SELECT
    br.circle_id,
    br.requester_id AS user_id,
    'borrower'::text AS role_type,
    COUNT(br.id)::bigint AS activity_count
  FROM public.borrow_requests br
  JOIN public.circle_members cm ON cm.circle_id = br.circle_id AND cm.user_id = br.requester_id AND cm.status = 'approved'
  WHERE br.status IN ('approved', 'returned')
  GROUP BY br.circle_id, br.requester_id
),
combined AS (
  SELECT * FROM lender_counts
  UNION ALL
  SELECT * FROM borrower_counts
),
ranked AS (
  SELECT
    c.circle_id,
    c.user_id,
    c.role_type,
    c.activity_count,
    ROW_NUMBER() OVER (
      PARTITION BY c.circle_id, c.role_type
      ORDER BY c.activity_count DESC, c.user_id ASC
    )::integer AS rank
  FROM combined c
)
SELECT
  r.circle_id,
  r.user_id,
  r.role_type,
  p.full_name,
  p.email,
  p.avatar_url,
  r.activity_count,
  r.rank
FROM ranked r
JOIN public.profiles p ON p.id = r.user_id
WHERE r.rank <= 3
  AND public.is_circle_member(r.circle_id, auth.uid());

COMMENT ON VIEW public.circle_leaderboards IS 'Aggregates top 3 lenders and top 3 borrowers per circle_id with circle membership security.';

-- ------------------------------------------------------------------------------
-- 3. View: item_history_timeline
-- Unifies circle_activity and borrow_requests for a given item_id over the last 90 days.
-- Strictly accessible only to approved circle members and the garment owner.
-- ------------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.item_history_timeline
WITH (security_invoker = true)
AS
WITH activity_events AS (
  SELECT
    ca.id AS event_id,
    ca.target_item_id AS item_id,
    ca.circle_id,
    c.name AS circle_name,
    'circle_activity'::text AS event_source,
    ca.action_type::text AS event_type,
    ca.actor_id,
    p.full_name AS actor_name,
    p.email AS actor_email,
    p.avatar_url AS actor_avatar_url,
    ca.message,
    (ca.action_type::text = 'qr_handoff_verified')::boolean AS is_qr_verified,
    ca.created_at
  FROM public.circle_activity ca
  JOIN public.circles c ON c.id = ca.circle_id
  JOIN public.profiles p ON p.id = ca.actor_id
  WHERE ca.target_item_id IS NOT NULL
    AND ca.created_at >= (timezone('utc'::text, now()) - INTERVAL '90 days')
),
borrow_events AS (
  SELECT
    br.id AS event_id,
    br.item_id,
    br.circle_id,
    c.name AS circle_name,
    'borrow_requests'::text AS event_source,
    ('borrow_' || br.status::text)::text AS event_type,
    br.requester_id AS actor_id,
    p.full_name AS actor_name,
    p.email AS actor_email,
    p.avatar_url AS actor_avatar_url,
    CASE
      WHEN br.status = 'pending' THEN 'Requested to borrow for ' || br.duration_intent
      WHEN br.status = 'approved' THEN 'Borrow request approved (' || br.duration_intent || ')'
      WHEN br.status = 'returned' THEN 'Garment returned to owner'
      WHEN br.status = 'rejected' THEN 'Borrow request declined'
      ELSE 'Borrow request ' || br.status::text
    END AS message,
    false::boolean AS is_qr_verified,
    COALESCE(br.updated_at, br.created_at) AS created_at
  FROM public.borrow_requests br
  JOIN public.circles c ON c.id = br.circle_id
  JOIN public.profiles p ON p.id = br.requester_id
  WHERE br.created_at >= (timezone('utc'::text, now()) - INTERVAL '90 days')
),
unified AS (
  SELECT * FROM activity_events
  UNION ALL
  SELECT * FROM borrow_events
)
SELECT
  u.event_id,
  u.item_id,
  u.circle_id,
  u.circle_name,
  u.event_source,
  u.event_type,
  u.actor_id,
  u.actor_name,
  u.actor_email,
  u.actor_avatar_url,
  u.message,
  u.is_qr_verified,
  u.created_at
FROM unified u
WHERE (
  public.is_circle_member(u.circle_id, auth.uid())
  OR public.is_item_owner(u.item_id, auth.uid())
);

COMMENT ON VIEW public.item_history_timeline IS 'Unifies circle_activity and borrow_requests for items over the last 90 days with circle membership security.';

-- ------------------------------------------------------------------------------
-- 4. Permissions
-- ------------------------------------------------------------------------------
GRANT SELECT ON public.circle_leaderboards TO authenticated;
GRANT SELECT ON public.item_history_timeline TO authenticated;
