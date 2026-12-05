import { describe, it, expect } from "vitest";
import { applyFixtureOverrides } from "../../supabase/functions/_shared/fixtureOverrides";

const url = "https://fulltime.thefa.com/fixtures.html?team=14";
const fixture = { date: "06/12/26", time: "10:00", homeTeam: "Peterborough Athletic U14 Black", awayTeam: "City", venue: "Old ground", competition: "League" };
const edit = { fixture_url: url, fixture_date: fixture.date, opponent: "City", original_home_team: fixture.homeTeam, original_away_team: fixture.awayTeam, kickoff_time: null, venue: null,
  changes: { date: "13/12/26", time: "12:30", homeTeam: "United", awayTeam: fixture.homeTeam, venue: "New ground", competition: "Cup" } };

describe("full FA fixture edits", () => {
  it("retains every editable field when the FA copy refreshes", () => {
    const [updated] = applyFixtureOverrides([fixture], url, [edit]);
    expect(updated).toMatchObject(edit.changes);
    expect(fixture.date).toBe("06/12/26");
  });
  it("keeps the original identity through repeated edits", () => {
    const once = applyFixtureOverrides([fixture], url, [edit]);
    const twice = applyFixtureOverrides(once, url, [{ ...edit, changes: { ...edit.changes, time: "14:00" } }]);
    expect(twice[0].time).toBe("14:00");
    expect(twice[0].sourceFixture?.date).toBe("06/12/26");
  });
  it("never applies another team's edits", () => {
    expect(applyFixtureOverrides([fixture], `${url}other`, [edit])[0]).toEqual(fixture);
  });
});