CREATE POLICY "Users can view own availability responses"
ON public.fixture_availability
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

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
      AND public.canonical_team_slug(g.team_slug) = public.canonical_team_slug(fixture_availability.team_slug)
      AND lower(trim(g.player_name)) = lower(trim(fixture_availability.responding_for))
  )
);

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
      AND public.canonical_team_slug(g.team_slug) = public.canonical_team_slug(hub_availability_events.team_slug)
  )
);