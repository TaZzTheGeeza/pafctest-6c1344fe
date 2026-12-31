// Rules for the PAFC Grassroots Cup. One source for the entry form, the public
// rules list and the admin view, so teams always accept the rules they are shown.

export const CUP_NAME = "PAFC Grassroots Cup 2027";
export const CUP_TAGLINE = "Your club. Your team. Your players.";
export const KEY_RULE = "Every player must be registered to the team they play for.";
export const KEY_RULE_DETAIL =
  "The Grassroots Cup is for established club teams. No guest players, no borrowed players and no squads put together for the day.";

export interface RuleSection {
  id: string;
  title: string;
  rules: string[];
}

export const RULE_SECTIONS: RuleSection[] = [
  {
    id: "eligibility",
    title: "📋 Player Eligibility",
    rules: [
      "Every player must be registered to the entering team for the current season",
      "No guest players, borrowed players or squads put together for the cup",
      "An official FA registration sheet with each player's name and photo must be uploaded with every entry, and each squad is checked against it before the entry is approved",
      "Only players on the approved squad list can play on the day",
      "Squad changes after approval need the organiser's permission and registration evidence for the new player",
      "Players must play in their own age group for the current season",
      "No player may play for more than one team on the day",
      "Max squad size: 10 players per team",
      "A child who has not reached age 6 shall not play",
    ],
  },
  {
    id: "match-rules",
    title: "⚽ Match Day Rules",
    rules: [
      "Kit clashes: Away team must wear bibs",
      "Home team supplies match ball (Size 3 for U7-U10, Size 4 for U11-U14)",
      "Shin pads are mandatory",
      "Roll-on, roll-off substitutions (unlimited)",
      "No offside rule for any age group",
      "All free kicks are direct",
      "Goalkeepers CAN kick from hands",
      "Back pass rule in place for all age groups",
      "Kick-off decided by Rock-Paper-Scissors",
    ],
  },
  {
    id: "younger-rules",
    title: "👦 U7-U10 Specific Rules",
    rules: [
      "Must take kick ins or dribble ins",
      "No shooting direct from a kick in",
      "No deliberate heading",
      "Must retreat to halfway line on opposition goal kicks",
    ],
  },
  {
    id: "discipline",
    title: "🟨 Discipline & Conduct",
    rules: [
      "Yellow and red card system in place",
      "Red card (straight or 2 yellows) = suspended for rest of tournament",
      "Zero-tolerance approach to abusive, aggressive, or threatening behaviour",
      "Referee decisions are final and must be respected",
      "FA Respect and Safeguarding Codes of Conduct apply",
      "Serious incidents reported to authorities including police if necessary",
    ],
  },
  {
    id: "results",
    title: "📊 Results & Updates",
    rules: [
      "Referees bring result slips to Registration Gazebo after each match",
      "Results entered and league tables updated live",
      "Each age group will have a WhatsApp group for results & table updates",
    ],
  },
];

/** Every one of these must be ticked before the entry form opens. */
export const RULE_ACCEPTANCES = [
  {
    id: "registered",
    label:
      "Every player I bring is registered to this team. I will not bring guest players, borrowed players or anyone brought in for the day.",
  },
  {
    id: "team-sheet",
    label:
      "I will upload my team's official FA registration sheet with a clear photo and name for every player, and I understand only players on the approved squad list can play.",
  },
  {
    id: "all-rules",
    label:
      "I have read and accept all of the Grassroots Cup rules above on behalf of my team, players and their parents/guardians.",
  },
] as const;

export function allRulesAccepted(accepted: Record<string, boolean>): boolean {
  return RULE_ACCEPTANCES.every(a => accepted[a.id] === true);
}

export const TEAM_SHEET_BUCKET = "tournament-team-sheets";
export const TEAM_SHEET_MAX_BYTES = 10 * 1024 * 1024;
export const TEAM_SHEET_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
export const TEAM_SHEET_PHOTO_CONFIRMATION = "This official FA registration sheet includes a clear photo and name for every player in the tournament squad.";

export function teamSheetError(file: { type: string; size: number } | null | undefined): string | null {
  if (!file) return "Please upload your team's registration sheet";
  if (!TEAM_SHEET_TYPES.includes(file.type)) return "The team sheet must be a PDF, JPG, PNG or WebP file";
  if (file.size === 0) return "That file is empty - please choose another";
  if (file.size > TEAM_SHEET_MAX_BYTES) return "The team sheet must be 10MB or smaller";
  return null;
}

export function teamSheetRequirementsError(
  file: { type: string; size: number } | null | undefined,
  photosConfirmed: boolean,
): string | null {
  const fileError = teamSheetError(file);
  if (fileError) return fileError;
  if (!photosConfirmed) return "Please confirm that the FA sheet includes a clear photo and name for every player";
  return null;
}

export type EligibilityStatus = "awaiting_evidence" | "under_review" | "changes_required" | "verified";

export const ELIGIBILITY_LABELS: Record<EligibilityStatus, string> = {
  awaiting_evidence: "Awaiting evidence",
  under_review: "Under review",
  changes_required: "Changes required",
  verified: "Verified",
};
