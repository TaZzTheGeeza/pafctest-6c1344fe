// Pure helper (no Deno imports) so the same rule is unit tested from the app tests.

export interface HandoverInput {
  question: string;
  phone?: string | null;
  page: string;
  topicLabel: string;
  transcript: { role: "user" | "assistant"; content: string }[];
}

const MAX_TURNS = 16;
const MAX_TURN_CHARS = 700;

/** The text the club reads in Messages: the question first, then how to reach the person, then the chat. */
export function buildHandoverMessage(input: HandoverInput): string {
  const lines = [
    "Passed on by Ask Ben",
    "",
    "What they need help with:",
    input.question.trim(),
    "",
    `Topic: ${input.topicLabel}`,
    `Page they were on: ${input.page}`,
  ];
  const phone = input.phone?.trim();
  if (phone) lines.push(`Phone: ${phone}`);
  const turns = input.transcript.slice(-MAX_TURNS);
  if (turns.length) {
    lines.push("", "Chat with Ben:");
    for (const turn of turns) {
      const who = turn.role === "user" ? "Them" : "Ben";
      const text = turn.content.trim().replace(/\n{3,}/g, "\n\n");
      lines.push(`${who}: ${text.length > MAX_TURN_CHARS ? `${text.slice(0, MAX_TURN_CHARS)}...` : text}`);
    }
  }
  return lines.join("\n");
}

export const TOPIC_LABELS: Record<string, string> = {
  cup: "Grassroots Cup",
  subs: "Subs and payments",
  shop: "Club shop",
  registration: "Player registration",
  hub: "PAFC Hub",
  account: "Account and sign in",
  coaching: "Coach tools",
  other: "General",
};
