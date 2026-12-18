DROP POLICY IF EXISTS "Anyone can read settings" ON public.site_settings;
CREATE POLICY "Public can read public settings" ON public.site_settings
  FOR SELECT TO anon, authenticated
  USING (key IN ('seasonal_theme','registration_open','tournament_enabled','presentation_evening_enabled','shop_open','shop_closes_at','shop_ready_days'));

DROP POLICY IF EXISTS "Anyone can view presentation tables" ON public.presentation_tables;
CREATE POLICY "Signed-in users can view tables of active events" ON public.presentation_tables
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.presentation_events e WHERE e.id = presentation_tables.event_id AND e.is_active = true));

DROP POLICY IF EXISTS "Anyone can submit safeguarding reports" ON public.safeguarding_reports;
CREATE POLICY "Anyone can submit a new safeguarding report" ON public.safeguarding_reports
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    status = 'new'
    AND admin_notes IS NULL
    AND (user_id IS NULL OR user_id = (select auth.uid()))
    AND char_length(btrim(description)) BETWEEN 1 AND 5000
    AND char_length(category) BETWEEN 1 AND 50
    AND (people_involved IS NULL OR char_length(people_involved) <= 2000)
    AND (reporter_name IS NULL OR char_length(reporter_name) <= 200)
    AND (reporter_email IS NULL OR char_length(reporter_email) <= 320)
    AND (reporter_phone IS NULL OR char_length(reporter_phone) <= 50)
  );

DROP POLICY IF EXISTS "Anyone can submit contact form" ON public.contact_submissions;