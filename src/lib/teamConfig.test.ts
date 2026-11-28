import { describe, expect, it } from "vitest";
import { clubTeamQuerySlugs, normalizeClubTeamSlugs } from "./teamConfig";

describe("Hub team links", () => {
  it("keeps a legacy U9 child link available in both current U9 teams", () => {
    expect(normalizeClubTeamSlugs(["u9s"])).toEqual(["u9s-black", "u9s-gold"]);
  });

  it("recognises an old U11 Gold child link as the current U11 team", () => {
    expect(normalizeClubTeamSlugs(["u11s-gold"])).toEqual(["u11s"]);
  });

  it("includes legacy U8 responses when reading U8 Black availability", () => {
    expect(clubTeamQuerySlugs("u8s-black")).toEqual(expect.arrayContaining(["u8s", "u8s-black"]));
  });
});
