ALTER TABLE public.tournament_team_eligibility
  ADD COLUMN team_sheet_has_photos boolean,
  ADD COLUMN replacement_token_hash text,
  ADD COLUMN replacement_token_expires_at timestamptz,
  ADD COLUMN replacement_requested_at timestamptz,
  ADD COLUMN replacement_uploaded_at timestamptz,
  ADD COLUMN manager_message text,
  ADD COLUMN manager_message_sent_at timestamptz,
  ADD COLUMN manager_message_sent_by uuid;

CREATE UNIQUE INDEX tournament_team_eligibility_replacement_token_idx
  ON public.tournament_team_eligibility (replacement_token_hash)
  WHERE replacement_token_hash IS NOT NULL;

COMMENT ON COLUMN public.tournament_team_eligibility.team_sheet_has_photos IS 'Manager confirmed the FA registration sheet shows a clear photo and name for every squad player.';
COMMENT ON COLUMN public.tournament_team_eligibility.replacement_token_hash IS 'SHA-256 hash of a single-use team-sheet replacement link; raw tokens are never stored.';