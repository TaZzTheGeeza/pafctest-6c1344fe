import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BadgeCheck, FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { ELIGIBILITY_LABELS, TEAM_SHEET_BUCKET, type EligibilityStatus } from "@/lib/grassrootsCupRules";

/** Admin-only squad check: open the team's registration sheet and record the decision. */
export function TeamEligibilityCard({ teamId }: { teamId: string }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<EligibilityStatus>("awaiting_evidence");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [opening, setOpening] = useState(false);

  const { data: record, isLoading, error } = useQuery({
    queryKey: ["admin-team-eligibility", teamId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tournament_team_eligibility")
        .select("team_sheet_path, team_sheet_name, status, notes, rules_accepted_at, reviewed_at")
        .eq("team_id", teamId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    if (record) {
      setStatus(record.status as EligibilityStatus);
      setNotes(record.notes ?? "");
    }
  }, [record]);

  const openSheet = async () => {
    if (!record?.team_sheet_path) return;
    setOpening(true);
    const { data, error } = await supabase.storage.from(TEAM_SHEET_BUCKET).createSignedUrl(record.team_sheet_path, 300);
    setOpening(false);
    if (error || !data?.signedUrl) { toast.error("Could not open the team sheet"); return; }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  };

  const save = async () => {
    setSaving(true);
    const { data: auth } = await supabase.auth.getUser();
    const { error } = await supabase.from("tournament_team_eligibility").upsert({
      team_id: teamId,
      status,
      notes: notes.trim() || null,
      reviewed_at: new Date().toISOString(),
      reviewed_by: auth.user?.id ?? null,
    }, { onConflict: "team_id" });
    setSaving(false);
    if (error) { toast.error("Could not save the squad check"); return; }
    toast.success("Squad check saved");
    queryClient.invalidateQueries({ queryKey: ["admin-team-eligibility", teamId] });
  };

  if (error) return null; // coaches can open team details but squad checks are admin-only

  const current = (record?.status as EligibilityStatus) ?? null;

  return (
    <Card>
      <CardContent className="pt-4 space-y-3 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-display font-bold uppercase tracking-wider text-muted-foreground">
            <BadgeCheck className="h-3.5 w-3.5" /> Squad Check
          </div>
          {isLoading ? null : current ? (
            <Badge variant={current === "verified" ? "default" : current === "changes_required" ? "destructive" : "secondary"} className="text-[10px]">
              {ELIGIBILITY_LABELS[current]}
            </Badge>
          ) : (
            <Badge variant="outline" className="text-[10px]">No team sheet on file</Badge>
          )}
        </div>

        {record?.team_sheet_path ? (
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline" onClick={openSheet} disabled={opening}>
              {opening ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : <FileText className="h-4 w-4 mr-1.5" />}
              View team sheet
            </Button>
            <span className="text-xs text-muted-foreground break-all">{record.team_sheet_name}</span>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">This team has not uploaded a registration sheet.</p>
        )}
        {record?.rules_accepted_at && (
          <p className="text-xs text-muted-foreground">
            Cup rules accepted {new Date(record.rules_accepted_at).toLocaleString("en-GB")}
          </p>
        )}

        <div className="grid sm:grid-cols-[200px_1fr] gap-2">
          <Select value={status} onValueChange={v => setStatus(v as EligibilityStatus)}>
            <SelectTrigger aria-label="Squad check status"><SelectValue /></SelectTrigger>
            <SelectContent>
              {(Object.keys(ELIGIBILITY_LABELS) as EligibilityStatus[]).map(key => (
                <SelectItem key={key} value={key}>{ELIGIBILITY_LABELS[key]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Textarea
            value={notes}
            onChange={e => setNotes(e.target.value)}
            maxLength={1000}
            rows={2}
            placeholder="Private notes, e.g. which players need checking"
            aria-label="Squad check notes"
          />
        </div>
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">
            {record?.reviewed_at ? `Last checked ${new Date(record.reviewed_at).toLocaleString("en-GB")}` : "Compare the squad below with the sheet, then save."}
          </p>
          <Button size="sm" onClick={save} disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin mr-1.5" />}Save squad check
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
