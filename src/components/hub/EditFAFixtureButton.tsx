import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Save, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import type { FAFixture } from "@/hooks/useTeamFixtures";
import { faTeamConfigs } from "@/lib/faFixtureConfig";
import { notifyTeamMembers } from "@/lib/notifyTeamMembers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { DateInput } from "@/components/ui/date-input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";

function inputDate(value: string) {
  const [d, m, y] = value.split("/");
  return `${y?.length === 2 ? `20${y}` : y}-${m}-${d}`;
}

export function EditFAFixtureButton({ fixture, teamSlug }: { fixture: FAFixture; teamSlug: string }) {
  const { user } = useAuth();
  const { data: canEdit } = useQuery({
    queryKey: ["can-edit-fa-fixture", teamSlug, user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("can_edit_fa_fixture", { _team: teamSlug });
      if (error) throw error;
      return data;
    },
  });
  const [open, setOpen] = useState(false);
  if (!canEdit) return null;
  return <>
    <Button variant="outline" size="sm" onClick={() => setOpen(true)}><Pencil />Edit fixture</Button>
    {open && <EditFAFixtureDialog fixture={fixture} teamSlug={teamSlug} onClose={() => setOpen(false)} />}
  </>;
}

function EditFAFixtureDialog({ fixture, teamSlug, onClose }: { fixture: FAFixture; teamSlug: string; onClose: () => void }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [details, setDetails] = useState({ ...fixture });
  const [date, setDate] = useState(inputDate(fixture.date));
  const [saving, setSaving] = useState(false);
  const [notify, setNotify] = useState(true);
  const config = faTeamConfigs.find((team) => team.slug === teamSlug);
  const field = (key: "homeTeam" | "awayTeam" | "venue" | "competition", label: string) => <div className="space-y-1.5">
    <Label htmlFor={`fixture-${key}`}>{label}</Label>
    <Input id={`fixture-${key}`} required={key === "homeTeam" || key === "awayTeam"} maxLength={250} value={details[key]} onChange={(e) => setDetails((current) => ({ ...current, [key]: e.target.value }))} disabled={saving} />
  </div>;

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user || !config?.fixtureUrl || !date) return;
    setSaving(true);
    try {
      const [y, m, d] = date.split("-");
      const changes = { date: `${d}/${m}/${y.slice(-2)}`, time: details.time || "TBC", homeTeam: details.homeTeam.trim(), awayTeam: details.awayTeam.trim(), venue: details.venue.trim(), competition: details.competition.trim(),
        ...(details.homeScore !== undefined ? { homeScore: details.homeScore } : {}),
        ...(details.awayScore !== undefined ? { awayScore: details.awayScore } : {}),
      };
      const source = fixture.sourceFixture ?? { date: fixture.date, homeTeam: fixture.homeTeam, awayTeam: fixture.awayTeam };
      const { error } = await supabase.rpc("save_fa_fixture_edit", { _team: teamSlug, _url: config.fixtureUrl, _original: source, _changes: changes });
      if (error) throw error;
      const opponent = changes.homeTeam.includes("Peterborough Ath") ? changes.awayTeam : changes.homeTeam;
      const changed = Object.entries(changes).filter(([key, value]) => value !== fixture[key as keyof FAFixture]);
      if (notify && changed.length) {
        const labels: Record<string, string> = { date: "Date", time: "Kick-off", homeTeam: "Home team", awayTeam: "Away team", venue: "Venue", competition: "Competition", homeScore: "Home score", awayScore: "Away score" };
        const summary = changed.map(([key, value]) => `${labels[key]}: ${fixture[key as keyof FAFixture] || "TBC"} to ${value || "TBC"}`).join(". ");
        await notifyTeamMembers({ teamSlug, notification: { title: "Fixture updated", message: `${changes.homeTeam} vs ${changes.awayTeam}. ${summary}`, type: "event", link: `/hub?tab=availability&team=${encodeURIComponent(teamSlug)}&date=${encodeURIComponent(changes.date)}&opponent=${encodeURIComponent(opponent)}` }, email: { templateName: "availability-event-added", templateData: { eventTitle: `Fixture updated: ${changes.homeTeam} vs ${changes.awayTeam}. ${summary}`, eventDate: changes.date, eventTime: changes.time, venue: changes.venue, teamName: config.team }, idempotencyPrefix: `fixture-edit-${teamSlug}-${Date.now()}` } });
      }
      await Promise.all([queryClient.invalidateQueries({ queryKey: ["fa-fixtures"] }), queryClient.invalidateQueries({ queryKey: ["fixture-availability"] }), queryClient.invalidateQueries({ queryKey: ["report-tracker"] })]);
      toast.success("Fixture updated");
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : (error as { message?: string })?.message || "Could not save the fixture");
    } finally { setSaving(false); }
  };

  return <Dialog open onOpenChange={(value) => { if (!value && !saving) onClose(); }}>
    <DialogContent className="max-h-[90dvh] overflow-y-auto w-[calc(100%-2rem)] max-w-lg" onInteractOutside={(e) => e.preventDefault()}>
      <DialogHeader><DialogTitle>Edit fixture</DialogTitle><DialogDescription>Changes are saved on the club website, not FA Full-Time. Existing pitch bookings must be updated separately.</DialogDescription></DialogHeader>
      <form onSubmit={save} className="space-y-4">
        {field("homeTeam", "Home team")}{field("awayTeam", "Away team")}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5"><Label htmlFor="fixture-date">Date</Label><DateInput id="fixture-date" value={date} onChange={setDate} disabled={saving} required /></div>
          <div className="space-y-1.5"><Label htmlFor="fixture-time">Kick-off</Label><Input id="fixture-time" type="time" value={details.time === "TBC" ? "" : details.time} onChange={(e) => setDetails((current) => ({ ...current, time: e.target.value }))} disabled={saving} /></div>
        </div>
        {field("venue", "Venue and address")}{field("competition", "Competition")}
        {fixture.type === "result" && <div className="grid grid-cols-2 gap-3">{(["homeScore", "awayScore"] as const).map((key) => <div className="space-y-1.5" key={key}><Label htmlFor={`fixture-${key}`}>{key === "homeScore" ? "Home score" : "Away score"}</Label><Input id={`fixture-${key}`} type="number" min={0} max={99} value={details[key] ?? ""} disabled={saving} onChange={(e) => setDetails((current) => ({ ...current, [key]: e.target.value === "" ? undefined : Number(e.target.value) }))} /></div>)}</div>}
        <div className="flex items-center gap-2"><Checkbox id="fixture-notify" checked={notify} onCheckedChange={(value) => setNotify(value === true)} disabled={saving} /><Label htmlFor="fixture-notify">Notify the team about these changes</Label></div>
        <DialogFooter><Button type="button" variant="outline" disabled={saving} onClick={onClose}>Cancel</Button><Button type="submit" disabled={saving || !date}>{saving ? <Loader2 className="animate-spin" /> : <Save />}Save changes</Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}