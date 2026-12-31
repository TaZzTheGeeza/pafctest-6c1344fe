import { describe, expect, it } from "vitest";
import { benContextForLocation, isBenHiddenOn, turnsForServer } from "./askBen";
import { buildHandoverMessage } from "../../supabase/functions/ask-ben/handover-message";

describe("Ask Ben page-aware help", () => {
  it("offers cup questions on the Grassroots Cup pages", () => {
    const context = benContextForLocation("/tournament/team-sheet");
    expect(context.area).toBe("cup");
    expect(context.suggestions).toContain("How do I enter a team?");
  });

  it("offers availability help on the Hub fixtures tab and subs help on Payments", () => {
    expect(benContextForLocation("/hub", "?tab=availability&team=u9s").area).toBe("hub_fixtures");
    expect(benContextForLocation("/hub", "?tab=payments").area).toBe("hub_payments");
    expect(benContextForLocation("/hub", "?tab=chat").area).toBe("hub");
  });

  it("falls back to general help on any other page", () => {
    expect(benContextForLocation("/sponsors").area).toBe("general");
  });

  it("stays off the full-screen reveal pages only", () => {
    expect(isBenHiddenOn("/lineup-reveal/abc")).toBe(true);
    expect(isBenHiddenOn("/tournament")).toBe(false);
  });

  it("sends only the latest 20 turns to the server", () => {
    const many = Array.from({ length: 30 }, (_, i) => ({ role: "user" as const, content: `q${i}` }));
    const sent = turnsForServer(many);
    expect(sent).toHaveLength(20);
    expect(sent[19].content).toBe("q29");
  });
});

describe("Ask Ben hand-over to the club", () => {
  it("gives the club the question, how to reach the person and the whole chat", () => {
    const message = buildHandoverMessage({
      question: "My upload link has expired",
      phone: "07700 900123",
      page: "/tournament",
      topicLabel: "Grassroots Cup",
      transcript: [
        { role: "user", content: "My link does not work" },
        { role: "assistant", content: "The link lasts 7 days." },
      ],
    });
    expect(message).toContain("My upload link has expired");
    expect(message).toContain("Phone: 07700 900123");
    expect(message).toContain("Page they were on: /tournament");
    expect(message).toContain("Them: My link does not work");
    expect(message).toContain("Ben: The link lasts 7 days.");
  });

  it("leaves out the phone line when none was given", () => {
    const message = buildHandoverMessage({ question: "Need help please", phone: " ", page: "/", topicLabel: "General", transcript: [] });
    expect(message).not.toContain("Phone:");
    expect(message).not.toContain("Chat with Ben:");
  });
});
