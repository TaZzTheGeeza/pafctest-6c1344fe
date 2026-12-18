import { describe, expect, it } from "vitest";
import { buildAvailabilityShare } from "./availabilityShare";

describe("buildAvailabilityShare", () => {
  it("links a fixture directly to its availability vote", () => {
    const share = buildAvailabilityShare({
      teamSlug: "u9s-gold",
      teamName: "U9 Gold",
      title: "vs Gunthorpe Harriers",
      opponent: "Gunthorpe Harriers",
      date: "20/12/26",
      time: "10:30",
      venue: "Itter Park",
    });

    expect(share.link).toBe(
      "https://www.pa-fc.uk/hub?tab=availability&team=u9s-gold&date=20%2F12%2F26&opponent=Gunthorpe+Harriers",
    );
    expect(share.message).toContain("Availability vote: U9 Gold vs Gunthorpe Harriers");
    expect(share.message).toContain("20 Dec 2026 at 10:30");
    expect(share.message).toContain("Available, Maybe or Unavailable");
    expect(share.message).toContain(share.link);
  });

  it("links custom events by their stable event ID", () => {
    const share = buildAvailabilityShare({
      teamSlug: "u14s-black",
      teamName: "U14 Black",
      title: "Training",
      date: "22/12/26",
      time: "18:00",
      customEventId: "event-123",
    });

    expect(share.link).toBe(
      "https://www.pa-fc.uk/hub?tab=availability&team=u14s-black&event=event-123",
    );
    expect(share.link).not.toContain("date=");
  });
});
