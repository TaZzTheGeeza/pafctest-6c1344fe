import { describe, expect, it } from "vitest";
import { findAvailabilityResponse, type AvailabilityRecord } from "./fixtureAvailability";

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
