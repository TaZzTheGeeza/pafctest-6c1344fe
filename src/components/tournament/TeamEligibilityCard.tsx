import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BadgeCheck, FileText, Loader2, Mail, Send } from "lucide-react";
import { toast } from "sonner";
import { ELIGIBILITY_LABELS, TEAM_SHEET_BUCKET, type EligibilityStatus } from "@/lib/grassrootsCupRules";

interface TeamEligibilityCardProps {
  teamId: string;
  teamName: string;
  managerName?: string | null;
  managerEmail?: string | null;
}

/** Admin-only squad check: open the team's registration sheet and record the decision. */
export function TeamEligibilityCard({ teamId, teamName, managerName, managerEmail }: TeamEligibilityCardProps) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<EligibilityStatus>("awaiting_evidence");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [opening, setOpening] = useState(false);
  const [messageOpen, setMessageOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [messageId, setMessageId] = useState<string | null>(null);
  const [includeUploadLink, setIncludeUploadLink] = useState(true);
  const [sendingMessage, setSendingMessage] = useState(false);

  const { data: record, isLoading, error } = useQuery({
    queryKey: ["admin-team-eligibility", teamId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tournament_team_eligibility")
        .select("team_sheet_path, team_sheet_name, team_sheet_has_photos, status, notes, rules_accepted_at, reviewed_at, replacement_requested_at, replacement_uploaded_at, manager_message_sent_at")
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

  const openMessage = () => {
    setMessage(`Thanks for entering ${teamName} in the PAFC Grassroots Cup. Please upload your official FA registration sheet showing a clear photo and name for every player in your tournament squad. Use the secure link in this email to replace the sheet on your existing entry. You do not need to submit another entry or pay again.`);
    setIncludeUploadLink(true);
    setMessageId(crypto.randomUUID());
    setMessageOpen(true);
  };

  const sendMessage = async () => {
    if (!message.trim()) { toast.error("Please enter a message"); return; }
    if (!messageId) { toast.error("Please close and reopen the message box"); return; }
    setSendingMessage(true);
    const { data, error } = await supabase.functions.invoke("tournament-team-sheet", {
      body: {
        action: "email-manager",
        team_id: teamId,
        message_id: messageId,
        message: message.trim(),
        include_upload_link: includeUploadLink,
      },
    });
    setSendingMessage(false);
    if (error || data?.error) {
      toast.error(data?.error || error?.message || "Could not send the manager email");
      return;
    }
    if (data?.sent === false) {
      toast.error(data?.reason === "recipient_suppressed"
        ? "This manager has opted out of club emails, so the message was not sent"
        : "The manager email was not sent");
      return;
    }
    toast.success(includeUploadLink ? "Email sent with a secure re-upload link" : "Email sent to the team manager");
    setMessageOpen(false);
    setMessageId(null);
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
            <Button size="sm" variant="outline" onClick={openMessage}>
              <Mail className="h-4 w-4 mr-1.5" /> Send a message
            </Button>
            <span className="text-xs text-muted-foreground break-all">{record.team_sheet_name}</span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs text-muted-foreground">This team has not uploaded a registration sheet.</p>
            <Button size="sm" variant="outline" onClick={openMessage}>
              <Mail className="h-4 w-4 mr-1.5" /> Send a message
            </Button>
          </div>
        )}
        {record && (
          <div className="flex flex-wrap gap-2">
            <Badge variant={record.team_sheet_has_photos ? "default" : "secondary"} className="text-[10px]">
              {record.team_sheet_has_photos ? "Player photos confirmed" : "Player photos not confirmed"}
            </Badge>
            {record.replacement_uploaded_at && (
              <Badge variant="outline" className="text-[10px]">Replacement received</Badge>
            )}
          </div>
        )}
        {record?.rules_accepted_at && (
          <p className="text-xs text-muted-foreground">
            Cup rules accepted {new Date(record.rules_accepted_at).toLocaleString("en-GB")}
          </p>
        )}
        {record?.replacement_requested_at && !record?.replacement_uploaded_at && (
          <p className="text-xs text-muted-foreground">
            Replacement requested {new Date(record.replacement_requested_at).toLocaleString("en-GB")}
          </p>
        )}
        {record?.replacement_uploaded_at && (
          <p className="text-xs text-muted-foreground">
            Replacement uploaded {new Date(record.replacement_uploaded_at).toLocaleString("en-GB")}
          </p>
        )}
        {record?.manager_message_sent_at && (
          <p className="text-xs text-muted-foreground">
            Last manager email {new Date(record.manager_message_sent_at).toLocaleString("en-GB")}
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

        <Dialog open={messageOpen} onOpenChange={(open) => { setMessageOpen(open); if (!open) setMessageId(null); }}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Email the team manager</DialogTitle>
              <DialogDescription>
                To {managerName || "the team manager"}{managerEmail ? ` (${managerEmail})` : ""}. The email goes to the manager address saved on this entry.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
              <Label htmlFor="manager-message">Message</Label>
              <Textarea
                id="manager-message"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                maxLength={2000}
                rows={7}
                placeholder="Write your message to the team manager"
              />
              <p className="text-xs text-muted-foreground text-right">{message.length}/2000</p>
            </div>
            <div className="flex items-start gap-2 rounded-lg border border-border p-3">
              <Checkbox
                id="include-team-sheet-link"
                checked={includeUploadLink}
                onCheckedChange={(value) => setIncludeUploadLink(value === true)}
              />
              <Label htmlFor="include-team-sheet-link" className="text-sm leading-relaxed cursor-pointer">
                Include a secure link to replace the team sheet. The link expires after 7 days and no second payment is needed.
              </Label>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setMessageOpen(false)} disabled={sendingMessage}>Cancel</Button>
              <Button onClick={sendMessage} disabled={sendingMessage || !message.trim()}>
                {sendingMessage ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
                {sendingMessage ? "Sending..." : "Send email"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
