export interface EditableFixture {
  date: string;
  time: string;
  homeTeam: string;
  awayTeam: string;
  venue: string;
  competition: string;
  homeScore?: number;
  awayScore?: number;
  sourceFixture?: { date: string; homeTeam: string; awayTeam: string };
}

export interface FixtureOverride {
  fixture_url: string | null;
  fixture_date: string;
  opponent: string;
  original_home_team: string | null;
  original_away_team: string | null;
  kickoff_time: string | null;
  venue: string | null;
  changes: Partial<EditableFixture>;
}

const normalize = (value: string) => value.trim().toLowerCase().replace(/\s+/g, " ");

// Apply only on delivery, never to the raw FA cache. The source identity survives repeated edits.
export function applyFixtureOverrides<T extends EditableFixture>(fixtures: T[], url: string, overrides: FixtureOverride[]): (T & Pick<EditableFixture, "sourceFixture">)[] {
  return fixtures.map((fixture) => {
    const source = fixture.sourceFixture ?? { date: fixture.date, homeTeam: fixture.homeTeam, awayTeam: fixture.awayTeam };
    const opponent = source.homeTeam.includes("Peterborough Ath") ? source.awayTeam : source.homeTeam;
    const edit = overrides.find((row) => row.fixture_url === url && row.fixture_date === source.date
      && (row.original_home_team ? normalize(row.original_home_team) === normalize(source.homeTeam)
        && normalize(row.original_away_team ?? "") === normalize(source.awayTeam) : normalize(row.opponent) === normalize(opponent)));
    if (!edit) return fixture;
    const { date, time, homeTeam, awayTeam, venue, competition, homeScore, awayScore } = edit.changes;
    return {
      ...fixture,
      ...(edit.kickoff_time !== null ? { time: edit.kickoff_time } : {}),
      ...(edit.venue !== null ? { venue: edit.venue } : {}),
      ...(date !== undefined ? { date } : {}),
      ...(time !== undefined ? { time } : {}),
      ...(homeTeam !== undefined ? { homeTeam } : {}),
      ...(awayTeam !== undefined ? { awayTeam } : {}),
      ...(venue !== undefined ? { venue } : {}),
      ...(competition !== undefined ? { competition } : {}),
      ...(homeScore !== undefined ? { homeScore } : {}),
      ...(awayScore !== undefined ? { awayScore } : {}),
      sourceFixture: source,
    };
  });
}