import { describe, expect, it } from "vitest";
import { RULE_ACCEPTANCES, RULE_SECTIONS, allRulesAccepted, teamSheetError, teamSheetRequirementsError } from "./grassrootsCupRules";

describe("Grassroots Cup entry rules", () => {
  it("only lets a team register once every rule is accepted", () => {
    expect(allRulesAccepted({})).toBe(false);
    for (const skipped of RULE_ACCEPTANCES) {
      const accepted = Object.fromEntries(RULE_ACCEPTANCES.map(a => [a.id, a.id !== skipped.id]));
      expect(allRulesAccepted(accepted)).toBe(false);
    }
    expect(allRulesAccepted(Object.fromEntries(RULE_ACCEPTANCES.map(a => [a.id, true])))).toBe(true);
  });

  it("requires registered players and bans guest players", () => {
    const eligibility = RULE_SECTIONS.find(s => s.id === "eligibility")!.rules.join(" ");
    expect(eligibility).toContain("Every player must be registered to the entering team");
    expect(eligibility).toContain("No guest players");
    expect(eligibility).not.toMatch(/guest players allowed/i);
  });

  it("requires an FA sheet with player photos as well as a valid file", () => {
    const file = { type: "application/pdf", size: 500_000 };
    expect(teamSheetRequirementsError(file, false)).toMatch(/photo/);
    expect(teamSheetRequirementsError(file, true)).toBeNull();
    expect(teamSheetRequirementsError(null, true)).toMatch(/upload/);
  });

  it("requires a team sheet of an accepted type and size", () => {
    expect(teamSheetError(null)).toMatch(/upload/);
    expect(teamSheetError({ type: "application/msword", size: 1000 })).toMatch(/PDF/);
    expect(teamSheetError({ type: "application/pdf", size: 11 * 1024 * 1024 })).toMatch(/10MB/);
    expect(teamSheetError({ type: "application/pdf", size: 0 })).toMatch(/empty/);
    expect(teamSheetError({ type: "image/jpeg", size: 500_000 })).toBeNull();
  });
});
