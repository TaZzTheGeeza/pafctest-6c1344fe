CREATE OR REPLACE FUNCTION public.sync_linked_registration_child_name()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  linked public.guardians%ROWTYPE;
  corrected_name text;
BEGIN
  IF NEW.guardian_id IS NULL OR NEW.child_name IS NOT DISTINCT FROM OLD.child_name THEN
    RETURN NEW;
  END IF;
  corrected_name := btrim(NEW.child_name);
  IF corrected_name = '' THEN
    RETURN NEW;
  END IF;
  SELECT * INTO linked FROM public.guardians WHERE id = NEW.guardian_id FOR UPDATE;
  IF NOT FOUND OR lower(btrim(linked.player_name)) = lower(corrected_name) THEN
    RETURN NEW;
  END IF;
  UPDATE public.fixture_availability a
  SET responding_for = corrected_name
  WHERE public.club_team_slugs_match(a.team_slug, linked.team_slug)
    AND lower(btrim(a.responding_for)) = lower(btrim(linked.player_name))
    AND NOT EXISTS (
      SELECT 1 FROM public.fixture_availability other
      WHERE other.id <> a.id
        AND other.team_slug = a.team_slug
        AND other.fixture_date = a.fixture_date
        AND other.opponent IS NOT DISTINCT FROM a.opponent
        AND other.responding_for = corrected_name
    );
  UPDATE public.presentation_award_votes v
  SET responding_for = corrected_name
  WHERE public.club_team_slugs_match(v.team_slug, linked.team_slug)
    AND lower(btrim(v.responding_for)) = lower(btrim(linked.player_name))
    AND NOT EXISTS (
      SELECT 1 FROM public.presentation_award_votes other
      WHERE other.id <> v.id AND other.team_slug = v.team_slug
        AND other.responding_for = corrected_name AND other.award_type = v.award_type
    );
  UPDATE public.guardians SET player_name = corrected_name WHERE id = linked.id;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.sync_linked_registration_child_name() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER trg_sync_linked_registration_child_name
AFTER UPDATE OF child_name ON public.player_registrations
FOR EACH ROW EXECUTE FUNCTION public.sync_linked_registration_child_name();