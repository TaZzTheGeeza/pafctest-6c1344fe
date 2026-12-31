CREATE TABLE public.tournament_team_eligibility (
  team_id uuid PRIMARY KEY REFERENCES public.tournament_teams(id) ON DELETE CASCADE,
  team_sheet_path text UNIQUE,
  team_sheet_name text,
  status text NOT NULL DEFAULT 'awaiting_evidence'
    CHECK (status IN ('awaiting_evidence','under_review','changes_required','verified')),
  notes text,
  rules_accepted_at timestamptz,
  reviewed_at timestamptz,
  reviewed_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.tournament_team_eligibility TO authenticated;
GRANT ALL ON public.tournament_team_eligibility TO service_role;

ALTER TABLE public.tournament_team_eligibility ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view team eligibility" ON public.tournament_team_eligibility
  FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins can add team eligibility" ON public.tournament_team_eligibility
  FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins can update team eligibility" ON public.tournament_team_eligibility
  FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins can delete team eligibility" ON public.tournament_team_eligibility
  FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE TRIGGER trg_tournament_team_eligibility_updated_at
  BEFORE UPDATE ON public.tournament_team_eligibility
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE POLICY "Admins can view tournament team sheets" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'tournament-team-sheets' AND (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins can delete tournament team sheets" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'tournament-team-sheets' AND (select public.has_role((select auth.uid()), 'admin')));