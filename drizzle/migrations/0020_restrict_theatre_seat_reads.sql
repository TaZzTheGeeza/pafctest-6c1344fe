DROP POLICY IF EXISTS "Anyone can view theatre seats" ON public.presentation_theatre_seats;

CREATE POLICY "Signed-in users can view theatre seats of active events"
ON public.presentation_theatre_seats
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.presentation_events e
    WHERE e.id = presentation_theatre_seats.event_id AND e.is_active = true
  )
  OR (select public.has_role((select auth.uid()), 'admin'))
);

REVOKE SELECT ON public.presentation_theatre_seats FROM anon;