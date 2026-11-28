DROP POLICY IF EXISTS "Users can update availability" ON public.fixture_availability;
CREATE POLICY "Users can update availability"
ON public.fixture_availability
FOR UPDATE
TO public
USING (
  auth.uid() = user_id
  OR (
    responding_for IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.guardians g
      WHERE g.parent_user_id = auth.uid()
        AND public.club_team_slugs_match(g.team_slug, fixture_availability.team_slug)
        AND lower(trim(g.player_name)) = lower(trim(fixture_availability.responding_for))
        AND g.status = 'active'
    )
  )
);

DROP POLICY IF EXISTS "Users can delete availability" ON public.fixture_availability;
CREATE POLICY "Users can delete availability"
ON public.fixture_availability
FOR DELETE
TO public
USING (
  auth.uid() = user_id
  OR (
    responding_for IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.guardians g
      WHERE g.parent_user_id = auth.uid()
        AND public.club_team_slugs_match(g.team_slug, fixture_availability.team_slug)
        AND lower(trim(g.player_name)) = lower(trim(fixture_availability.responding_for))
        AND g.status = 'active'
    )
  )
);