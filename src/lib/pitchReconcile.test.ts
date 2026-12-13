import { describe, it, expect } from "vitest";
import {
  homeFixturesFor,
  planReconciliation,
  type FaBooking,
  type Occupied,
} from "../../supabase/functions/_shared/pitchReconcile";

const now = Date.UTC(2026, 11, 1);
const pitches = [
  { id: "p1", number: 7, name: "1", format: "11v11" },
  { id: "p2", number: 8, name: "2", format: "9v9" },
  { id: "p4", number: 10, name: "4", format: "7v7" },
];
const home = (team: string, slug: string, date: string, time: string, away: string, venue = "ITTER PARK") =>
  homeFixturesFor(team, slug, [{ date, time, homeTeam: `Peterborough Athletic ${team}`, awayTeam: away, venue }], now);
const booking = (id: string, faId: string, pitchNumber: number, start: number, mins = 90, extra: Partial<FaBooking> = {}): FaBooking => ({
  id, pitchId: pitchNumber === 7 ? "p1" : "p2", pitchNumber, start, end: start + mins * 60000,
  status: "approved", faId, opponent: faId.split("|")[3], declineReason: null, ...extra,
});
const live = (list: FaBooking[]): Occupied[] => list.filter((b) => b.status !== "declined")
  .map((b) => ({ bookingId: b.id, number: b.pitchNumber, start: b.start, end: b.end, label: b.faId }));
const plan = (fixtures: ReturnType<typeof home>, bookings: FaBooking[], trustedSlugs = ["u13s", "u14s-black", "u12s-gold", "u12s-white", "u15s"]) =>
  planReconciliation({ fixtures, bookings, occupancy: live(bookings), pitches, trustedSlugs });

describe("pitch bookings follow the fixtures", () => {
  it("only books home games played at the club ground", () => {
    expect(home("U15", "u15s", "13/12/26", "12:30", "Deeping", "QUEENS PARK (YAXLEY)")).toHaveLength(0);
    expect(home("U15", "u15s", "13/12/26", "12:30", "Deeping", "ITTER PARK #3")).toHaveLength(1);
    expect(homeFixturesFor("U15", "u15s", [{ date: "13/12/26", time: "12:30", homeTeam: "Deeping", awayTeam: "Peterborough Athletic U15" }], now)).toHaveLength(0);
    expect(home("U7", "u7s", "13/12/26", "09:00", "Lions")).toHaveLength(0);
  });

  it("uses the pitch size for the age group", () => {
    expect(home("U13", "u13s", "17/01/27", "12:00", "Glinton")[0]).toMatchObject({ format: "9v9", end: Date.UTC(2027, 0, 17, 13, 30) });
    expect(home("U10", "u10s", "17/01/27", "09:30", "Arrows")[0]).toMatchObject({ format: "7v7", end: Date.UTC(2027, 0, 17, 10, 30) });
  });

  it("leaves a matching booking alone", () => {
    const fx = home("U13", "u13s", "17/01/27", "12:00", "Glinton");
    const result = plan(fx, [booking("b1", fx[0].faId, 8, fx[0].start)]);
    expect(result.inSync).toHaveLength(1);
    expect(result.updates.concat(result.creates as never, result.releases as never)).toHaveLength(0);
  });

  it("moves a booking when the kick-off changes", () => {
    const fx = home("U14 Black", "u14s-black", "24/01/27", "12:00", "South Lincs");
    const old = booking("b1", "u14s-black|24/01/27|14:00|South Lincs", 7, Date.UTC(2027, 0, 24, 14));
    const result = plan(fx, [old]);
    expect(result.updates).toHaveLength(1);
    expect(result.updates[0]).toMatchObject({ timeChanged: true, conflictsWith: [] });
    expect(result.updates[0].fixture.start).toBe(Date.UTC(2027, 0, 24, 12));
  });

  it("follows a fixture moved to another date", () => {
    const fx = home("U13", "u13s", "14/03/27", "12:00", "Bourne Town");
    const result = plan(fx, [booking("b1", "u13s|14/02/27|12:00|Bourne Town", 8, Date.UTC(2027, 1, 14, 12))]);
    expect(result.updates[0].fixture.date).toBe("14/03/27");
    expect(result.releases).toHaveLength(0);
    expect(result.creates).toHaveLength(0);
  });

  it("keeps the booking when only the opponent changes", () => {
    const fx = home("U12 Gold", "u12s-gold", "20/12/26", "10:00", "Gunthorpe Harriers");
    const result = plan(fx, [booking("b1", "u12s-gold|20/12/26|10:00|Clenchwarton", 8, fx[0].start)]);
    expect(result.updates[0]).toMatchObject({ timeChanged: false });
    expect(result.updates[0].fixture.opponent).toBe("Gunthorpe Harriers");
  });

  it("keeps a time the secretary chose while the fixture itself is unchanged", () => {
    const fx = home("U13", "u13s", "17/01/27", "12:00", "Glinton");
    const result = plan(fx, [booking("b1", fx[0].faId, 8, Date.UTC(2027, 0, 17, 15))]);
    expect(result.inSync).toHaveLength(1);
  });

  it("frees the pitch when a fixture is cancelled", () => {
    const other = home("U12 Gold", "u12s-gold", "10/01/27", "10:00", "Lions");
    const gone = booking("b1", "u12s-gold|13/12/26|10:00|Bourne Town", 8, Date.UTC(2026, 11, 13, 10));
    const result = plan(other, [gone]);
    expect(result.releases.map((b) => b.id)).toEqual(["b1"]);
    expect(result.creates).toHaveLength(1);
  });

  it("never frees pitches for a team whose fixtures could not be read", () => {
    const gone = booking("b1", "u12s-gold|13/12/26|10:00|Bourne Town", 8, Date.UTC(2026, 11, 13, 10));
    expect(plan([], [gone], []).releases).toHaveLength(0);
  });

  it("flags two home games at the same time on shared ground instead of double booking", () => {
    const fx = [...home("U12 Gold", "u12s-gold", "14/02/27", "10:00", "Netherton"), ...home("U12 White", "u12s-white", "14/02/27", "10:00", "Stanground")];
    const result = plan(fx, []);
    expect(result.creates).toHaveLength(1);
    expect(result.clashes).toHaveLength(1);
    expect(result.clashes[0].conflictsWith[0]).toContain("U12 Gold");
  });

  it("treats 11v11 and 9v9 as the same ground", () => {
    const fx = home("U14 Black", "u14s-black", "21/02/27", "14:00", "Wisbech");
    const u13 = booking("b1", "u13s|21/02/27|14:00|Hampton", 8, Date.UTC(2027, 1, 21, 14));
    const result = planReconciliation({ fixtures: fx, bookings: [], occupancy: live([u13]), pitches, trustedSlugs: ["u14s-black"] });
    expect(result.clashes).toHaveLength(1);
  });

  it("reopens a request that was turned away once the other game moves", () => {
    const fx = [...home("U13", "u13s", "21/02/27", "12:00", "Hampton"), ...home("U14 Black", "u14s-black", "21/02/27", "14:00", "Wisbech")];
    const u13 = booking("b1", "u13s|21/02/27|14:00|Hampton", 8, Date.UTC(2027, 1, 21, 14));
    const declined = booking("b2", fx[1].faId, 7, fx[1].start, 90, { status: "declined", declineReason: "Automatically declined: clashes with an approved booking on 2" });
    const result = plan(fx, [u13, declined]);
    expect(result.updates.map((u) => u.booking.id)).toEqual(["b1"]);
    expect(result.reopened.map((r) => r.booking.id)).toEqual(["b2"]);
    expect(result.creates).toHaveLength(0);
  });

  it("does not book again a fixture the secretary declined", () => {
    const fx = home("U13", "u13s", "17/01/27", "12:00", "Glinton");
    const declined = booking("b1", fx[0].faId, 8, fx[0].start, 90, { status: "declined", declineReason: "Pitch waterlogged" });
    const result = plan(fx, [declined]);
    expect(result.creates).toHaveLength(0);
    expect(result.reopened).toHaveLength(0);
  });

  it("reads team names with an ampersand the same way the Hub shows them", () => {
    const fx = home("U13", "u13s", "17/01/27", "12:00", "Glinton & Northborough U13 Navy");
    const result = plan(fx, [booking("b1", "u13s|17/01/27|12:00|Glinton &amp; Northborough U13 Navy", 8, fx[0].start)]);
    expect(result.updates[0]).toMatchObject({ timeChanged: false });
    expect(result.creates).toHaveLength(0);
  });
});
