CREATE OR REPLACE FUNCTION public.club_team_slugs_match(_left text, _right text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  WITH pair AS (
    SELECT public.canonical_team_slug(_left) AS left_slug,
           public.canonical_team_slug(_right) AS right_slug
  )
  SELECT left_slug = right_slug
    OR (left_slug = 'u8s' AND right_slug IN ('u8s-black', 'u8s-gold'))
    OR (right_slug = 'u8s' AND left_slug IN ('u8s-black', 'u8s-gold'))
    OR (left_slug = 'u9s' AND right_slug IN ('u9s-black', 'u9s-gold'))
    OR (right_slug = 'u9s' AND left_slug IN ('u9s-black', 'u9s-gold'))
    OR (left_slug = 'u12s' AND right_slug IN ('u12s-black', 'u12s-gold', 'u12s-white'))
    OR (right_slug = 'u12s' AND left_slug IN ('u12s-black', 'u12s-gold', 'u12s-white'))
    OR (left_slug = 'u14s' AND right_slug IN ('u14s-black', 'u14s-gold'))
    OR (right_slug = 'u14s' AND left_slug IN ('u14s-black', 'u14s-gold'))
    OR (left_slug = 'u11s' AND right_slug IN ('u11s-black', 'u11s-gold'))
    OR (right_slug = 'u11s' AND left_slug IN ('u11s-black', 'u11s-gold'))
  FROM pair;
$$;

REVOKE ALL ON FUNCTION public.club_team_slugs_match(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.club_team_slugs_match(text, text) TO authenticated;

DROP POLICY IF EXISTS "Parents can view linked child availability" ON public.fixture_availability;
CREATE POLICY "Parents can view linked child availability"
ON public.fixture_availability
FOR SELECT
TO authenticated
USING (
  responding_for IS NOT NULL
  AND EXISTS (
    SELECT 1
    FROM public.guardians g
    WHERE g.parent_user_id = auth.uid()
      AND g.status = 'active'
      AND public.club_team_slugs_match(g.team_slug, fixture_availability.team_slug)
      AND lower(trim(g.player_name)) = lower(trim(fixture_availability.responding_for))
  )
);

DROP POLICY IF EXISTS "Parents can view linked team availability events" ON public.hub_availability_events;
CREATE POLICY "Parents can view linked team availability events"
ON public.hub_availability_events
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.guardians g
    WHERE g.parent_user_id = auth.uid()
      AND g.status = 'active'
      AND public.club_team_slugs_match(g.team_slug, hub_availability_events.team_slug)
  )
);