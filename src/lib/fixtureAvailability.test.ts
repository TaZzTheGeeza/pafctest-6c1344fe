import { describe, expect, it } from "vitest";
import { findAvailabilityResponse, loadAllAvailability, type AvailabilityRecord } from "./fixtureAvailability";

const response = (overrides: Partial<AvailabilityRecord> = {}): AvailabilityRecord => ({
  id: "response-1",
  team_slug: "u9s",
  fixture_date: "29/11/26",
  opponent: "Example Rovers",
  user_id: "parent-one",
  status: "available",
  note: null,
  responding_for: "Alex Smith",
  ...overrides,
});

const query = {
  fixtureDate: "29/11/26",
  opponent: "Example Rovers",
  respondingFor: "Alex Smith",
  userId: "parent-two",
};

describe("findAvailabilityResponse", () => {
  it("shows a linked child's existing response to either parent", () => {
    expect(findAvailabilityResponse([response()], query)?.status).toBe("available");
  });

  it("prefers the current parent's row when duplicate child responses exist", () => {
    const records = [
      response(),
      response({ id: "response-2", user_id: "parent-two", status: "maybe" }),
    ];

    expect(findAvailabilityResponse(records, query)?.id).toBe("response-2");
  });

  it("matches child names regardless of capitalisation and extra spaces", () => {
    expect(findAvailabilityResponse([response()], { ...query, respondingFor: "  alex   smith  " })?.id).toBe("response-1");
  });

  it("does not use another user's self-response", () => {
    const records = [response({ responding_for: null })];
    expect(findAvailabilityResponse(records, { ...query, respondingFor: null })).toBeUndefined();
  });
});

describe("loadAllAvailability", () => {
  it("loads all 1,021 U14 responses, including the saved response beyond the API cap", async () => {
    const records = Array.from({ length: 1021 }, (_, index) => response({
      id: `response-${index}`,
      user_id: `parent-${index}`,
      responding_for: null,
    }));
    const ranges: number[][] = [];
    const loaded = await loadAllAvailability(async (from, to) => {
      ranges.push([from, to]);
      return { data: records.slice(from, to + 1), error: null };
    });
    expect(loaded).toHaveLength(1021);
    expect(ranges).toEqual([[0, 499], [500, 999], [1000, 1499]]);
    expect(findAvailabilityResponse(loaded, { ...query, userId: "parent-1020", respondingFor: null })?.status).toBe("available");
  });

  it("fails rather than showing incomplete responses if a later page cannot load", async () => {
    const failure = new Error("Connection interrupted");
    await expect(loadAllAvailability(async (from) => ({
      data: from === 0 ? Array.from({ length: 500 }, () => response()) : null,
      error: from === 0 ? null : failure,
    }))).rejects.toThrow("Connection interrupted");
  });
});
