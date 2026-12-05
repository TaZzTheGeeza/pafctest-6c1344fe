ALTER TABLE public.fa_fixture_overrides ADD COLUMN IF NOT EXISTS fixture_url text, ADD COLUMN IF NOT EXISTS original_home_team text, ADD COLUMN IF NOT EXISTS original_away_team text, ADD COLUMN IF NOT EXISTS changes jsonb NOT NULL DEFAULT '{}'::jsonb;
CREATE OR REPLACE FUNCTION public.can_edit_fa_fixture(_team text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT public.has_role(auth.uid(), 'admin') OR (public.has_role(auth.uid(), 'coach') AND public.is_team_member(auth.uid(), public.canonical_team_slug(_team))) $$;
REVOKE ALL ON FUNCTION public.can_edit_fa_fixture(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_edit_fa_fixture(text) TO authenticated, service_role;
DROP POLICY IF EXISTS "Coaches and admins can add fixture changes" ON public.fa_fixture_overrides;
DROP POLICY IF EXISTS "Coaches and admins can edit fixture changes" ON public.fa_fixture_overrides;
DROP POLICY IF EXISTS "Coaches and admins can remove fixture changes" ON public.fa_fixture_overrides;
CREATE POLICY "Team coaches and admins insert fixture edits" ON public.fa_fixture_overrides FOR INSERT TO authenticated WITH CHECK (public.can_edit_fa_fixture(team_slug));
CREATE POLICY "Team coaches and admins update fixture edits" ON public.fa_fixture_overrides FOR UPDATE TO authenticated USING (public.can_edit_fa_fixture(team_slug)) WITH CHECK (public.can_edit_fa_fixture(team_slug));
CREATE POLICY "Team coaches and admins delete fixture edits" ON public.fa_fixture_overrides FOR DELETE TO authenticated USING (public.can_edit_fa_fixture(team_slug));
GRANT SELECT ON public.fa_fixture_overrides TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.fa_fixture_overrides TO authenticated;
GRANT ALL ON public.fa_fixture_overrides TO service_role;
CREATE OR REPLACE FUNCTION public.save_fa_fixture_edit(_team text, _url text, _original jsonb, _changes jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE old_row public.fa_fixture_overrides%ROWTYPE; saved_id uuid; original_opponent text; previous_date text; previous_opponent text; next_opponent text;
BEGIN
 IF auth.uid() IS NULL OR NOT public.can_edit_fa_fixture(_team) THEN RAISE EXCEPTION 'You cannot edit fixtures for this team' USING ERRCODE='42501'; END IF;
 IF _url NOT LIKE 'https://fulltime.thefa.com/%' OR length(_url)>3000 OR jsonb_typeof(_changes)<>'object' OR _changes->>'date' !~ '^\d{2}/\d{2}/\d{2}$' OR coalesce(_changes->>'homeTeam','')='' OR coalesce(_changes->>'awayTeam','')='' OR coalesce(_original->>'date','')='' THEN RAISE EXCEPTION 'Invalid fixture details'; END IF;
 IF coalesce(_changes->>'time','TBC') <> 'TBC' AND _changes->>'time' !~ '^([01]\d|2[0-3]):[0-5]\d$' THEN RAISE EXCEPTION 'Invalid kick-off time'; END IF;
 IF (_changes->>'homeTeam') NOT ILIKE '%Peterborough Ath%' AND (_changes->>'awayTeam') NOT ILIKE '%Peterborough Ath%' THEN RAISE EXCEPTION 'One team must be Peterborough Athletic'; END IF;
 original_opponent := CASE WHEN _original->>'homeTeam' ILIKE '%Peterborough Ath%' THEN _original->>'awayTeam' ELSE _original->>'homeTeam' END;
 PERFORM pg_advisory_xact_lock(hashtextextended(_team || _original->>'date' || original_opponent,0));
 SELECT * INTO old_row FROM public.fa_fixture_overrides WHERE team_slug=public.canonical_team_slug(_team) AND fixture_date=_original->>'date' AND opponent=original_opponent FOR UPDATE;
 previous_date := coalesce(old_row.changes->>'date', _original->>'date');
 previous_opponent := CASE WHEN coalesce(old_row.changes->>'homeTeam',_original->>'homeTeam') ILIKE '%Peterborough Ath%' THEN coalesce(old_row.changes->>'awayTeam',_original->>'awayTeam') ELSE coalesce(old_row.changes->>'homeTeam',_original->>'homeTeam') END;
 next_opponent := CASE WHEN _changes->>'homeTeam' ILIKE '%Peterborough Ath%' THEN _changes->>'awayTeam' ELSE _changes->>'homeTeam' END;
 INSERT INTO public.fa_fixture_overrides(team_slug,fixture_date,opponent,fixture_url,original_home_team,original_away_team,changes,kickoff_time,venue,created_by)
 VALUES(public.canonical_team_slug(_team),_original->>'date',original_opponent,_url,_original->>'homeTeam',_original->>'awayTeam',_changes,_changes->>'time',_changes->>'venue',auth.uid())
 ON CONFLICT(team_slug,fixture_date,opponent) DO UPDATE SET fixture_url=excluded.fixture_url,original_home_team=excluded.original_home_team,original_away_team=excluded.original_away_team,changes=excluded.changes,kickoff_time=excluded.kickoff_time,venue=excluded.venue,updated_at=now() RETURNING id INTO saved_id;
 UPDATE public.fixture_availability SET fixture_date=_changes->>'date', opponent=next_opponent WHERE public.club_team_slugs_match(team_slug,_team) AND fixture_date=previous_date AND opponent=previous_opponent;
 RETURN saved_id;
END $$;
REVOKE ALL ON FUNCTION public.save_fa_fixture_edit(text,text,jsonb,jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_fa_fixture_edit(text,text,jsonb,jsonb) TO authenticated;