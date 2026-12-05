CREATE OR REPLACE FUNCTION public.save_fa_fixture_edit(_team text, _url text, _original jsonb, _changes jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE old_row public.fa_fixture_overrides%ROWTYPE; saved_id uuid; original_opponent text; previous_date text; previous_opponent text; next_opponent text; field text;
BEGIN
 IF auth.uid() IS NULL OR NOT public.can_edit_fa_fixture(_team) THEN RAISE EXCEPTION 'You cannot edit fixtures for this team' USING ERRCODE='42501'; END IF;
 IF coalesce(_url,'') NOT LIKE 'https://fulltime.thefa.com/%' OR length(_url)>3000 OR coalesce(jsonb_typeof(_changes),'')<>'object' OR coalesce(_changes->>'date','') !~ '^\d{2}/\d{2}/\d{2}$' OR coalesce(_original->>'date','') !~ '^\d{2}/\d{2}/\d{2}$' OR coalesce(_original->>'homeTeam','')='' OR coalesce(_original->>'awayTeam','')='' THEN RAISE EXCEPTION 'Invalid fixture details'; END IF;
 IF to_char(to_date(_changes->>'date','DD/MM/YY'),'DD/MM/YY') <> _changes->>'date' THEN RAISE EXCEPTION 'Invalid fixture date'; END IF;
 FOREACH field IN ARRAY ARRAY['homeTeam','awayTeam','venue','competition','time'] LOOP
  IF jsonb_typeof(_changes->field) IS DISTINCT FROM 'string' OR length(_changes->>field)>250 THEN RAISE EXCEPTION 'Invalid fixture field: %',field; END IF;
 END LOOP;
 IF trim(_changes->>'homeTeam')='' OR trim(_changes->>'awayTeam')='' THEN RAISE EXCEPTION 'Both team names are required'; END IF;
 IF _changes->>'time' <> 'TBC' AND _changes->>'time' !~ '^([01]\d|2[0-3]):[0-5]\d$' THEN RAISE EXCEPTION 'Invalid kick-off time'; END IF;
 FOREACH field IN ARRAY ARRAY['homeScore','awayScore'] LOOP
  IF _changes ? field AND (jsonb_typeof(_changes->field)<>'number' OR _changes->>field !~ '^\d{1,2}$') THEN RAISE EXCEPTION 'Invalid score'; END IF;
 END LOOP;
 IF (_changes->>'homeTeam') NOT ILIKE '%Peterborough Ath%' AND (_changes->>'awayTeam') NOT ILIKE '%Peterborough Ath%' THEN RAISE EXCEPTION 'One team must be Peterborough Athletic'; END IF;
 original_opponent := CASE WHEN _original->>'homeTeam' ILIKE '%Peterborough Ath%' THEN _original->>'awayTeam' ELSE _original->>'homeTeam' END;
 PERFORM pg_advisory_xact_lock(hashtextextended(_team || (_original->>'date') || original_opponent,0));
 SELECT * INTO old_row FROM public.fa_fixture_overrides WHERE team_slug=public.canonical_team_slug(_team) AND fixture_date=(_original->>'date') AND opponent=original_opponent FOR UPDATE;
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