// Keeps FA-linked pitch bookings in step with the fixtures every team sees.
// Pure logic only (no Deno APIs) so it is covered by the project's Vitest suite.

export const CLUB_NAME = "Peterborough Ath";
const HOME_GROUND = /itter\s*park/i;
const AUTO_DECLINED = /^Automatically declined/i;

export type PitchFormat = "5v5" | "7v7" | "9v9" | "11v11";

export interface DeliveredFixture {
  date: string; // dd/mm/yy
  time: string; // HH:MM or TBC
  homeTeam: string;
  awayTeam: string;
  venue?: string;
  competition?: string;
}

export interface HomeFixture {
  team: string;
  slug: string;
  date: string;
  time: string;
  opponent: string;
  competition: string;
  format: PitchFormat;
  start: number;
  end: number;
  faId: string;
}

export interface FaBooking {
  id: string;
  pitchId: string;
  pitchNumber: number;
  start: number;
  end: number;
  status: string; // pending | approved | declined | cancelled
  faId: string;
  opponent: string | null;
  declineReason: string | null;
}

export interface Occupied {
  bookingId?: string;
  number: number;
  start: number;
  end: number;
  label: string;
}

export interface PitchOption {
  id: string;
  number: number;
  name: string;
  format: string;
}

export const decodeEntities = (value: string) =>
  (value ?? "").replace(/&amp;/g, "&").replace(/&#0?39;|&apos;|&rsquo;/g, "'").replace(/&quot;/g, '"');

export const normalizeName = (value: string) => decodeEntities(value).trim().toLowerCase().replace(/\s+/g, " ");

export function slugForTeam(team: string): string {
  return team.trim().toLowerCase().replace(/^u(\d+)s?/, "u$1s").replace(/\s+/g, "-");
}

export function formatForAge(slug: string): PitchFormat | null {
  const age = Number(slug.toLowerCase().match(/^u(\d+)/)?.[1]);
  if (age === 8 || age === 9) return "5v5";
  if (age === 10 || age === 11) return "7v7";
  if (age === 12 || age === 13) return "9v9";
  if (age === 14 || age === 15) return "11v11";
  return null; // U6 / U7 are not part of pitch bookings
}

export function durationMinutes(format: string): number {
  return format === "9v9" || format === "11v11" ? 90 : 60;
}

/** Mirrors public.pitch_numbers_overlap */
export function numbersOverlap(a: number, b: number): boolean {
  if (a === b) return true;
  const nested = [7, 8, 9];
  if (nested.includes(a) && nested.includes(b)) return true;
  const legacyBig = [5, 6];
  const legacyAll = [1, 2, 3, 4, 5, 6];
  if (legacyBig.includes(a) && legacyAll.includes(b)) return true;
  if (legacyBig.includes(b) && legacyAll.includes(a)) return true;
  return false;
}

/** Convert a UK local date/time (dd/mm/yy + HH:MM) into a UTC Date. */
export function ukLocalToUtc(date: string, time: string): Date | null {
  const dm = date?.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  if (!dm) return null;
  const dd = Number(dm[1]);
  const mm = Number(dm[2]);
  const yy = Number(dm[3]) < 100 ? 2000 + Number(dm[3]) : Number(dm[3]);
  let hh = 10, mi = 30;
  const tm = time?.match(/(\d{1,2}):(\d{2})/);
  if (tm) {
    hh = Number(tm[1]);
    mi = Number(tm[2]);
  }
  const naive = Date.UTC(yy, mm - 1, dd, hh, mi, 0);
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    hour: "2-digit",
    hourCycle: "h23",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  const parts = Object.fromEntries(
    fmt.formatToParts(new Date(naive)).filter((p) => p.type !== "literal").map((p) => [p.type, Number(p.value)]),
  ) as Record<string, number>;
  const asLondon = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
  return new Date(naive - (asLondon - naive));
}

/** Home games at the club ground that still need a pitch, built from the fixtures teams see. */
export function homeFixturesFor(team: string, slug: string, fixtures: DeliveredFixture[], now: number): HomeFixture[] {
  const format = formatForAge(slug);
  if (!format) return [];
  const list: HomeFixture[] = [];
  for (const f of fixtures) {
    if (!f.homeTeam?.includes(CLUB_NAME)) continue;
    const venue = (f.venue ?? "").trim();
    // A home game moved to another ground does not need one of our pitches.
    if (venue && !/^tbc$/i.test(venue) && !HOME_GROUND.test(venue)) continue;
    const start = ukLocalToUtc(f.date, f.time);
    if (!start || start.getTime() < now) continue;
    const opponent = decodeEntities(f.awayTeam).trim();
    list.push({
      team,
      slug,
      date: f.date,
      time: f.time,
      opponent,
      competition: f.competition ?? "",
      format,
      start: start.getTime(),
      end: start.getTime() + durationMinutes(format) * 60000,
      faId: `${slug}|${f.date}|${f.time}|${opponent}`.slice(0, 200),
    });
  }
  return list;
}

const idParts = (faId: string) => {
  const [slug = "", date = "", time = "", ...rest] = (faId ?? "").split("|");
  return { slug, date, time, opponent: rest.join("|") };
};

export interface PlanInput {
  fixtures: HomeFixture[];
  /** Future bookings created from FA fixtures, any status. */
  bookings: FaBooking[];
  /** Every live (pending or approved) future booking, FA-linked or not. */
  occupancy: Occupied[];
  pitches: PitchOption[];
  /** Teams whose fixture list is fresh and not empty. Bookings of other teams are left alone,
   * so an unreadable FA page is never mistaken for "everything cancelled". */
  trustedSlugs: string[];
}

export interface PlannedChange {
  booking: FaBooking;
  fixture: HomeFixture;
  timeChanged: boolean;
  /** Set when the new time collides with another booking and needs the secretary. */
  conflictsWith: string[];
}

export interface Plan {
  inSync: { booking: FaBooking; fixture: HomeFixture }[];
  updates: PlannedChange[];
  reopened: { booking: FaBooking; fixture: HomeFixture }[];
  releases: FaBooking[];
  creates: { fixture: HomeFixture; pitch: PitchOption }[];
  clashes: { fixture: HomeFixture; reason: string; conflictsWith: string[] }[];
}

export function planReconciliation(input: PlanInput): Plan {
  const plan: Plan = { inSync: [], updates: [], reopened: [], releases: [], creates: [], clashes: [] };
  const trusted = new Set(input.trustedSlugs);
  const occupancy = input.occupancy.map((o) => ({ ...o }));
  const overlapping = (number: number, start: number, end: number, ignoreId?: string) =>
    occupancy.filter((o) => (!ignoreId || o.bookingId !== ignoreId) && numbersOverlap(number, o.number) && o.start < end && o.end > start);

  const rank = (b: FaBooking) => (b.status === "approved" ? 0 : b.status === "pending" ? 1 : 2);
  const isLive = (b: FaBooking) => b.status === "approved" || b.status === "pending";
  const autoDeclined = (b: FaBooking) => b.status === "declined" && AUTO_DECLINED.test(b.declineReason ?? "");

  const matched = new Map<string, HomeFixture>(); // booking id -> fixture
  const handledFixtures = new Set<string>(); // fixtures a booking (or a secretary's decision) already covers
  const slugs = Array.from(new Set(input.fixtures.map((f) => f.slug).concat(input.bookings.map((b) => idParts(b.faId).slug))));

  for (const slug of slugs) {
    if (!trusted.has(slug)) continue;
    const fixtures = input.fixtures.filter((f) => f.slug === slug);
    const bookings = input.bookings.filter((b) => idParts(b.faId).slug === slug).sort((a, b) => rank(a) - rank(b));
    const free = () => fixtures.filter((f) => !handledFixtures.has(f.faId));
    const pair = (b: FaBooking, f: HomeFixture) => {
      handledFixtures.add(f.faId);
      if (isLive(b) || autoDeclined(b)) matched.set(b.id, f);
    };

    // 1. Same date and opponent (covers kick-off changes and a secretary's earlier decision).
    for (const b of bookings) {
      const id = idParts(b.faId);
      const f = free().find((x) => x.date === id.date && normalizeName(x.opponent) === normalizeName(id.opponent));
      if (f) pair(b, f);
    }
    const loose = () => bookings.filter((b) => isLive(b) && !matched.has(b.id));
    // 2. Same date, different opponent.
    for (const b of loose()) {
      const sameDay = free().filter((x) => x.date === idParts(b.faId).date);
      const rivals = loose().filter((x) => idParts(x.faId).date === idParts(b.faId).date);
      if (sameDay.length === 1 && rivals.length === 1) pair(b, sameDay[0]);
    }
    // 3. Same opponent, new date.
    for (const b of loose()) {
      const opp = normalizeName(idParts(b.faId).opponent);
      const sameOpp = free().filter((x) => normalizeName(x.opponent) === opp);
      const rivals = loose().filter((x) => normalizeName(idParts(x.faId).opponent) === opp);
      if (sameOpp.length === 1 && rivals.length === 1) pair(b, sameOpp[0]);
    }

    // Bookings whose fixture is no longer a home game here free their pitch.
    for (const b of loose()) {
      plan.releases.push(b);
      const i = occupancy.findIndex((o) => o.bookingId === b.id);
      if (i >= 0) occupancy.splice(i, 1);
    }
  }

  // Live bookings: follow the fixture when the FA (or an edit) changed it.
  const live = input.bookings.filter((b) => matched.has(b.id) && isLive(b));
  const pending: PlannedChange[] = [];
  for (const b of live) {
    const f = matched.get(b.id)!;
    const id = idParts(b.faId);
    const timeChanged = id.date !== f.date || id.time !== f.time;
    const sameText = b.faId === f.faId && (b.opponent ?? "") === f.opponent;
    if (!timeChanged && sameText) {
      plan.inSync.push({ booking: b, fixture: f });
      continue;
    }
    const change: PlannedChange = { booking: b, fixture: f, timeChanged, conflictsWith: [] };
    if (timeChanged) {
      // Vacate the old slot first so two bookings can swap times.
      const slot = occupancy.find((o) => o.bookingId === b.id);
      if (slot) { slot.start = -1; slot.end = -1; }
      pending.push(change);
    }
    plan.updates.push(change);
  }
  for (const change of pending.sort((a, b) => a.fixture.start - b.fixture.start)) {
    const { booking: b, fixture: f } = change;
    change.conflictsWith = Array.from(new Set(overlapping(b.pitchNumber, f.start, f.end, b.id).map((o) => o.label)));
    const slot = occupancy.find((o) => o.bookingId === b.id);
    if (slot) { slot.start = f.start; slot.end = f.end; slot.label = `${f.team} vs ${f.opponent}`; }
  }

  // Requests that were turned away only because of a clash get another look once the slot is free.
  for (const b of input.bookings.filter((x) => matched.has(x.id) && autoDeclined(x))) {
    const f = matched.get(b.id)!;
    const blockers = overlapping(b.pitchNumber, f.start, f.end, b.id);
    if (blockers.length === 0) {
      plan.reopened.push({ booking: b, fixture: f });
      occupancy.push({ bookingId: b.id, number: b.pitchNumber, start: f.start, end: f.end, label: `${f.team} vs ${f.opponent}` });
    } else {
      plan.clashes.push({
        fixture: f,
        reason: "No free pitch of the required size at this kick-off time",
        conflictsWith: Array.from(new Set(blockers.map((o) => o.label))),
      });
    }
  }

  // Home fixtures with no booking yet.
  const candidatesFor = (format: string) =>
    input.pitches
      .filter((p) => p.format.toLowerCase() === format.toLowerCase())
      .sort((a, b) => {
        const nested = (n: number) => ([7, 8, 9].includes(n) ? 1 : 0);
        return nested(a.number) - nested(b.number) || a.number - b.number;
      });
  const missing = input.fixtures
    .filter((f) => trusted.has(f.slug) && !handledFixtures.has(f.faId))
    .sort((a, b) => a.start - b.start);
  for (const f of missing) {
    const options = candidatesFor(f.format);
    if (options.length === 0) {
      plan.clashes.push({ fixture: f, reason: `No active ${f.format} pitch configured`, conflictsWith: [] });
      continue;
    }
    const labels: string[] = [];
    const chosen = options.find((p) => {
      const blockers = overlapping(p.number, f.start, f.end);
      labels.push(...blockers.map((o) => o.label));
      return blockers.length === 0;
    });
    if (!chosen) {
      plan.clashes.push({
        fixture: f,
        reason: "No free pitch of the required size at this kick-off time",
        conflictsWith: Array.from(new Set(labels)),
      });
      continue;
    }
    plan.creates.push({ fixture: f, pitch: chosen });
    occupancy.push({ number: chosen.number, start: f.start, end: f.end, label: `${f.team} vs ${f.opponent} (planned)` });
  }

  return plan;
}
