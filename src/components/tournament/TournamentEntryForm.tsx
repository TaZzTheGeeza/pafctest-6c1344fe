import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Shield, Loader2, ChevronRight, ChevronLeft, Users, ClipboardList, UserPlus, BadgeCheck, FileUp, FileCheck2, X } from "lucide-react";
import {
  CUP_NAME, CUP_TAGLINE, KEY_RULE, KEY_RULE_DETAIL, RULE_SECTIONS, RULE_ACCEPTANCES,
  TEAM_SHEET_BUCKET, TEAM_SHEET_TYPES, TEAM_SHEET_PHOTO_CONFIRMATION, allRulesAccepted, teamSheetError, teamSheetRequirementsError,
} from "@/lib/grassrootsCupRules";
import { DateInput } from "@/components/ui/date-input";
import { toast } from "sonner";
import { z } from "zod";

interface AgeGroup {
  id: string;
  age_group: string;
  max_teams?: number | null;
  entered_count?: number;
}

interface TournamentEntryFormProps {
  ageGroups: AgeGroup[];
  entryFeeCents: number;
  onSuccess: () => void;
}

interface PlayerEntry {
  player_name: string;
  date_of_birth: string;
}

const EMPTY_PLAYER = (): PlayerEntry => ({ player_name: "", date_of_birth: "" });

const stepLabels = ["Cup Rules", "Club Details", "Team Details", "Squad & Team Sheet", "Review & Pay"];
const LAST_STEP = stepLabels.length - 1;

export function TournamentEntryForm({ ageGroups, entryFeeCents, onSuccess }: TournamentEntryFormProps) {
  const entryFee = (entryFeeCents / 100).toLocaleString("en-GB", { style: "currency", currency: "GBP", minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  // Step 1: Cup rules - all must be accepted before the form opens
  const [accepted, setAccepted] = useState<Record<string, boolean>>({});

  // Step 2: Club Details
  const [clubName, setClubName] = useState("");
  const [county, setCounty] = useState("");
  const [clubOrgId, setClubOrgId] = useState("");
  const [secretaryName, setSecretaryName] = useState("");
  const [secretaryEmail, setSecretaryEmail] = useState("");
  const [secretaryPhone, setSecretaryPhone] = useState("");
  const [leagueDivision, setLeagueDivision] = useState("");

  // Step 2: Team Sheet
  const [ageGroupId, setAgeGroupId] = useState("");
  const [teamName, setTeamName] = useState("");
  const [teamCategory, setTeamCategory] = useState("mixed");
  const [managerName, setManagerName] = useState("");
  const [managerEmail, setManagerEmail] = useState("");
  const [managerPhone, setManagerPhone] = useState("");
  const [whatsappName1, setWhatsappName1] = useState("");
  const [whatsappNumber1, setWhatsappNumber1] = useState("");
  const [whatsappName2, setWhatsappName2] = useState("");
  const [whatsappNumber2, setWhatsappNumber2] = useState("");

  // Step 3: Squad
  const [players, setPlayers] = useState<PlayerEntry[]>(
    Array.from({ length: 10 }, () => EMPTY_PLAYER())
  );

  const [teamSheet, setTeamSheet] = useState<File | null>(null);
  const [teamSheetHasPhotos, setTeamSheetHasPhotos] = useState(false);

  // Final step: Consent
  const consentRules = allRulesAccepted(accepted);
  const [consentPhotography, setConsentPhotography] = useState(false);

  const updatePlayer = (index: number, field: keyof PlayerEntry, value: string) => {
    setPlayers(prev => prev.map((p, i) => i === index ? { ...p, [field]: value } : p));
  };

  const filledPlayers = players.filter(p => p.player_name.trim() && p.date_of_birth);
  const selectedAgeGroup = ageGroups.find(ag => ag.id === ageGroupId);

  const validateStep = (s: number): string | null => {
    if (s === 0) {
      if (!allRulesAccepted(accepted)) return "Please accept every rule before entering your team";
    }
    if (s === 1) {
      if (!clubName.trim()) return "Club name is required";
      if (!county.trim()) return "County is required";
    }
    if (s === 2) {
      if (!ageGroupId) return "Please select an age group";
      const ag = ageGroups.find(a => a.id === ageGroupId);
      const max = ag?.max_teams ?? 12;
      if ((ag?.entered_count ?? 0) >= max) return `${ag?.age_group} is full (${max} teams). Please choose another age group.`;
      if (!teamName.trim()) return "Team name is required";
      if (!managerName.trim()) return "Manager name is required";
      if (!managerEmail.trim()) return "Manager email is required";
      const emailResult = z.string().email().safeParse(managerEmail);
      if (!emailResult.success) return "Invalid manager email";
    }
    if (s === 3) {
      if (filledPlayers.length < 5) return "You need at least 5 players in your squad";
      if (filledPlayers.length > 10) return "Maximum 10 players per team";
      const sheetError = teamSheetRequirementsError(teamSheet, teamSheetHasPhotos);
      if (sheetError) return sheetError;
    }
    if (s === LAST_STEP) {
      if (!consentPhotography) return "You must acknowledge the photography notice";
    }
    return null;
  };

  const nextStep = () => {
    const error = validateStep(step);
    if (error) { toast.error(error); return; }
    setStep(s => s + 1);
  };

  const prevStep = () => setStep(s => s - 1);

  const handleSubmit = async () => {
    for (let s = 0; s <= LAST_STEP; s++) {
      const error = validateStep(s);
      if (error) { toast.error(error); setStep(s); return; }
    }

    setSubmitting(true);

    try {
      // Store the team sheet privately first, so no entry is saved without one
      const { data: upload, error: uploadUrlError } = await supabase.functions.invoke(
        "register-tournament-team",
        { body: { action: "team-sheet-upload-url", content_type: teamSheet!.type } },
      );
      if (uploadUrlError || !upload?.path || !upload?.token) {
        throw new Error(upload?.error || "We couldn't upload your team sheet. Please try again.");
      }
      const { error: uploadError } = await supabase.storage
        .from(TEAM_SHEET_BUCKET)
        .uploadToSignedUrl(upload.path, upload.token, teamSheet!, { contentType: teamSheet!.type });
      if (uploadError) throw new Error("We couldn't upload your team sheet. Please try again.");

      // Register team & players via secure backend endpoint
      const { data: regData, error: regError } = await supabase.functions.invoke(
        "register-tournament-team",
        {
          body: {
            age_group_id: ageGroupId,
            team_name: teamName.trim(),
            manager_name: managerName.trim(),
            manager_email: managerEmail.trim(),
            manager_phone: managerPhone.trim() || null,
            club_name: clubName.trim(),
            county: county.trim(),
            club_org_id: clubOrgId.trim() || null,
            secretary_name: secretaryName.trim() || null,
            secretary_email: secretaryEmail.trim() || null,
            secretary_phone: secretaryPhone.trim() || null,
            league_division: leagueDivision.trim() || null,
            team_category: teamCategory,
            whatsapp_contacts: [
              ...(whatsappName1 ? [{ name: whatsappName1.trim(), number: whatsappNumber1.trim() }] : []),
              ...(whatsappName2 ? [{ name: whatsappName2.trim(), number: whatsappNumber2.trim() }] : []),
            ],
            consent_rules: consentRules,
            rules_accepted: consentRules,
            team_sheet_path: upload.path,
            team_sheet_name: teamSheet!.name.slice(0, 200),
            team_sheet_has_photos: teamSheetHasPhotos,
            consent_photography: consentPhotography,
            players: filledPlayers.map(p => ({
              player_name: p.player_name.trim(),
              date_of_birth: p.date_of_birth,
            })),
          },
        }
      );

      if (regError || !regData?.success || !regData?.team_id) {
        throw new Error(regData?.error || regError?.message || "Failed to register team");
      }

      // Create checkout
      const { data, error: fnError } = await supabase.functions.invoke("create-tournament-checkout", {
        body: { team_id: regData.team_id },
      });

      if (fnError) throw fnError;
      if (data?.url) {
        window.location.href = data.url;
      } else {
        throw new Error("No checkout URL received");
      }
    } catch (err: any) {
      toast.error(err.message || "Registration failed. Please try again.");
      setSubmitting(false);
    }
  };


  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-primary" />
          Enter Your Team - {CUP_NAME}
        </CardTitle>
        <CardDescription>
          Accept the cup rules first, then complete each section. Your squad list and team registration sheet are submitted here - no need to email anything.{" "}
          <button type="button" className="text-primary underline underline-offset-2" onClick={() => window.dispatchEvent(new Event("ask-ben:open"))}>
            Stuck? Ask Ben
          </button>
        </CardDescription>

        {/* Step Indicator */}
        <div className="flex items-center gap-1 mt-4">
          {stepLabels.map((label, i) => (
            <div key={i} className="flex items-center gap-1 flex-1">
              <div className={`flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold shrink-0 ${
                i < step ? "bg-primary text-primary-foreground" :
                i === step ? "bg-primary text-primary-foreground ring-2 ring-primary/30" :
                "bg-muted text-muted-foreground"
              }`}>
                {i + 1}
              </div>
              <span className="hidden sm:block text-xs text-muted-foreground truncate">{label}</span>
              {i < stepLabels.length - 1 && <div className="flex-1 h-px bg-border mx-1" />}
            </div>
          ))}
        </div>
      </CardHeader>

      <CardContent>
        {/* Cup Rules */}
        {step === 0 && (
          <div className="space-y-5">
            <div className="rounded-lg border-2 border-primary bg-primary/10 p-4 text-center">
              <p className="text-xs font-display tracking-widest uppercase text-primary">{CUP_TAGLINE}</p>
              <p className="font-display font-bold text-xl sm:text-2xl uppercase leading-tight mt-1">{KEY_RULE}</p>
              <p className="text-sm text-muted-foreground mt-2">{KEY_RULE_DETAIL}</p>
            </div>

            <div className="space-y-4" aria-label="Grassroots Cup rules">
              {RULE_SECTIONS.map(section => (
                <div key={section.id}>
                  <h3 className="font-display font-bold text-sm mb-1.5">{section.title}</h3>
                  <ul className="space-y-1 text-sm text-muted-foreground">
                    {section.rules.map(rule => <li key={rule}>• {rule}</li>)}
                  </ul>
                </div>
              ))}
            </div>

            <div className="space-y-3 border-t border-border pt-4">
              <p className="text-sm font-semibold">Tick all three to continue</p>
              {RULE_ACCEPTANCES.map(item => (
                <div key={item.id} className="flex items-start gap-2">
                  <Checkbox
                    id={`rule-${item.id}`}
                    checked={accepted[item.id] === true}
                    onCheckedChange={v => setAccepted(prev => ({ ...prev, [item.id]: v === true }))}
                  />
                  <Label htmlFor={`rule-${item.id}`} className="text-sm leading-relaxed cursor-pointer">{item.label} *</Label>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Club Details */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <Users className="h-4 w-4 text-primary" />
              <h3 className="font-display font-bold text-sm">Club Details</h3>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label>Club Name *</Label>
                <Input value={clubName} onChange={e => setClubName(e.target.value)} maxLength={100} placeholder="e.g. Peterborough Athletic FC" required />
              </div>
              <div>
                <Label>County *</Label>
                <Input value={county} onChange={e => setCounty(e.target.value)} maxLength={100} placeholder="e.g. Cambridgeshire" required />
              </div>
            </div>
            <div>
              <Label>Club Organisation ID</Label>
              <Input value={clubOrgId} onChange={e => setClubOrgId(e.target.value)} maxLength={50} placeholder="FA Organisation ID" />
            </div>

            <div className="border-t border-border pt-4 mt-4">
              <p className="text-xs text-muted-foreground font-display tracking-wider uppercase mb-3">Club Secretary Details</p>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <Label>Secretary Name</Label>
                  <Input value={secretaryName} onChange={e => setSecretaryName(e.target.value)} maxLength={100} />
                </div>
                <div>
                  <Label>Secretary Email</Label>
                  <Input type="email" value={secretaryEmail} onChange={e => setSecretaryEmail(e.target.value)} maxLength={255} />
                </div>
                <div>
                  <Label>Secretary Phone</Label>
                  <Input value={secretaryPhone} onChange={e => setSecretaryPhone(e.target.value)} maxLength={20} />
                </div>
                <div>
                  <Label>League & Division</Label>
                  <Input value={leagueDivision} onChange={e => setLeagueDivision(e.target.value)} maxLength={100} placeholder="e.g. PDFL Division 1" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Team Details */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <ClipboardList className="h-4 w-4 text-primary" />
              <h3 className="font-display font-bold text-sm">Team Details</h3>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label>Age Group *</Label>
                <Select value={ageGroupId} onValueChange={setAgeGroupId}>
                  <SelectTrigger><SelectValue placeholder="Select age group" /></SelectTrigger>
                  <SelectContent>
                    {ageGroups.map(ag => {
                      const max = ag.max_teams ?? 12;
                      const isFull = (ag.entered_count ?? 0) >= max;
                      return (
                        <SelectItem key={ag.id} value={ag.id} disabled={isFull}>
                          {ag.age_group} {isFull ? " - FULL" : `(${ag.entered_count ?? 0}/${max})`}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Team Category</Label>
                <Select value={teamCategory} onValueChange={setTeamCategory}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="boys">Boys</SelectItem>
                    <SelectItem value="girls">Girls</SelectItem>
                    <SelectItem value="mixed">Mixed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Team Name *</Label>
              <Input value={teamName} onChange={e => setTeamName(e.target.value)} maxLength={100} placeholder="e.g. PAFC U10 Gold" required />
            </div>

            <div className="border-t border-border pt-4 mt-2">
              <p className="text-xs text-muted-foreground font-display tracking-wider uppercase mb-3">Manager / Coach</p>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <Label>Manager Name *</Label>
                  <Input value={managerName} onChange={e => setManagerName(e.target.value)} maxLength={100} required />
                </div>
                <div>
                  <Label>Manager Email *</Label>
                  <Input type="email" value={managerEmail} onChange={e => setManagerEmail(e.target.value)} maxLength={255} required />
                </div>
                <div className="sm:col-span-2">
                  <Label>Manager Phone</Label>
                  <Input value={managerPhone} onChange={e => setManagerPhone(e.target.value)} maxLength={20} />
                </div>
              </div>
            </div>

            <div className="border-t border-border pt-4 mt-2">
              <p className="text-xs text-muted-foreground font-display tracking-wider uppercase mb-1">WhatsApp Contacts</p>
              <p className="text-xs text-muted-foreground mb-3">For live results & league table updates on the day</p>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <Label>Contact 1 Name</Label>
                  <Input value={whatsappName1} onChange={e => setWhatsappName1(e.target.value)} maxLength={100} />
                </div>
                <div>
                  <Label>Contact 1 Number</Label>
                  <Input value={whatsappNumber1} onChange={e => setWhatsappNumber1(e.target.value)} maxLength={20} placeholder="07..." />
                </div>
                <div>
                  <Label>Contact 2 Name</Label>
                  <Input value={whatsappName2} onChange={e => setWhatsappName2(e.target.value)} maxLength={100} />
                </div>
                <div>
                  <Label>Contact 2 Number</Label>
                  <Input value={whatsappNumber2} onChange={e => setWhatsappNumber2(e.target.value)} maxLength={20} placeholder="07..." />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Squad List & Team Sheet */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <UserPlus className="h-4 w-4 text-primary" />
                <h3 className="font-display font-bold text-sm">Squad List</h3>
              </div>
              <Badge variant="secondary" className="text-xs">
                {filledPlayers.length}/10 players
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">Enter at least 5 players (max 10). All players must have a name and date of birth, and every name must appear on your team registration sheet.</p>

            <div className="space-y-3">
              {players.map((player, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground w-5 shrink-0 text-right">{i + 1}.</span>
                  <Input
                    value={player.player_name}
                    onChange={e => updatePlayer(i, "player_name", e.target.value)}
                    placeholder="Player name"
                    maxLength={100}
                    className="flex-1"
                  />
                  <DateInput
                    value={player.date_of_birth}
                    onChange={val => updatePlayer(i, "date_of_birth", val)}
                    placeholder="DOB"
                    className="w-[160px]"
                    fromYear={new Date().getFullYear() - 18}
                    toYear={new Date().getFullYear() - 4}
                  />
                </div>
              ))}
            </div>

            <div className="border-t border-border pt-4 space-y-2">
              <div className="flex items-center gap-2">
                <FileUp className="h-4 w-4 text-primary" />
                <h3 className="font-display font-bold text-sm">Team Registration Sheet *</h3>
              </div>
              <p className="text-xs text-muted-foreground">
                Upload your official FA registration sheet for this team. It must show a clear photo and name for every player in your tournament squad. A PDF, screenshot or clear photo is fine (max 10MB). You can cover up addresses and other details we don't need. Only club organisers can see this file.
              </p>
              <div className="flex items-start gap-2 rounded-lg border border-primary/30 bg-primary/5 p-3">
                <Checkbox
                  id="team-sheet-photos"
                  checked={teamSheetHasPhotos}
                  onCheckedChange={v => setTeamSheetHasPhotos(v === true)}
                />
                <Label htmlFor="team-sheet-photos" className="text-sm leading-relaxed cursor-pointer">
                  {TEAM_SHEET_PHOTO_CONFIRMATION} *
                </Label>
              </div>
              {teamSheet ? (
                <div className="flex items-center gap-2 rounded-lg border border-primary/40 bg-primary/5 px-3 py-2 text-sm">
                  <FileCheck2 className="h-4 w-4 text-primary shrink-0" />
                  <span className="flex-1 truncate">{teamSheet.name}</span>
                  <Button type="button" size="icon" variant="ghost" className="h-7 w-7" aria-label="Remove team sheet" onClick={() => setTeamSheet(null)}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <Input
                  type="file"
                  aria-label="Team registration sheet"
                  accept={TEAM_SHEET_TYPES.join(",")}
                  onChange={e => {
                    const file = e.target.files?.[0] ?? null;
                    const error = teamSheetError(file);
                    if (error) { toast.error(error); e.target.value = ""; return; }
                    setTeamSheet(file);
                  }}
                />
              )}
            </div>
          </div>
        )}

        {/* Review & Pay */}
        {step === LAST_STEP && (
          <div className="space-y-4">
            <h3 className="font-display font-bold text-sm">Review Your Entry</h3>

            <div className="rounded-lg border border-border p-4 space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <p className="text-muted-foreground text-xs">Club</p>
                  <p className="font-medium">{clubName}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">County</p>
                  <p className="font-medium">{county}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Team</p>
                  <p className="font-medium">{teamName}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Age Group</p>
                  <p className="font-medium">{selectedAgeGroup?.age_group} · {teamCategory}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Manager</p>
                  <p className="font-medium">{managerName}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Squad Size</p>
                  <p className="font-medium">{filledPlayers.length} players</p>
                </div>
              </div>

              <div className="border-t border-border pt-3">
                <p className="text-muted-foreground text-xs mb-1">Squad</p>
                <div className="flex flex-wrap gap-1.5">
                  {filledPlayers.map((p, i) => (
                    <Badge key={i} variant="outline" className="text-xs">{p.player_name}</Badge>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <div className="flex items-start gap-2 text-xs">
                <BadgeCheck className="h-4 w-4 text-primary shrink-0" />
                <p>Cup rules accepted, including that every player is registered to this team. Team sheet: <span className="font-medium">{teamSheet?.name}</span></p>
              </div>
              <div className="flex items-start gap-2">
                <Checkbox
                  id="consent-photography"
                  checked={consentPhotography}
                  onCheckedChange={v => setConsentPhotography(v === true)}
                />
                <Label htmlFor="consent-photography" className="text-xs leading-relaxed cursor-pointer">
                  I confirm that I have obtained consent from the parents/guardians of all players listed in this entry for photography and video to be taken during the PAFC Grassroots Cup. I understand that images may be used by PAFC for promotional purposes including social media, the club website, and printed materials. *
                </Label>
              </div>
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="flex items-center justify-between mt-6 pt-4 border-t border-border">
          {step > 0 ? (
            <Button variant="outline" onClick={prevStep} type="button">
              <ChevronLeft className="h-4 w-4 mr-1" /> Back
            </Button>
          ) : <div />}

          {step < LAST_STEP ? (
            <Button onClick={nextStep} type="button">
              Next <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          ) : (
            <Button onClick={handleSubmit} disabled={submitting} className="min-w-[180px]">
              {submitting ? (
                <><Loader2 className="h-4 w-4 animate-spin mr-2" />Processing...</>
              ) : (
                <>Submit &amp; Pay {entryFee}</>
              )}
            </Button>
          )}
        </div>

        {step === LAST_STEP && (
          <p className="text-xs text-muted-foreground text-center mt-3">You'll be redirected to GoCardless to pay securely from your bank.</p>
        )}
      </CardContent>
    </Card>
  );
}
