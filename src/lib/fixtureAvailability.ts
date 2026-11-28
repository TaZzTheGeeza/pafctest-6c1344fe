export type AvailabilityStatus = "available" | "unavailable" | "maybe" | "pending";

export interface AvailabilityRecord {
  id: string;
  team_slug: string;
  fixture_date: string;
  opponent: string;
  user_id: string;
  status: AvailabilityStatus;
  note: string | null;
  responding_for: string | null;
}

interface ResponseQuery {
  fixtureDate: string;
  opponent: string;
  respondingFor: string | null;
  userId: string;
}

export function normalizeAvailabilityName(name: string | null | undefined) {
  return (name || "").trim().toLowerCase().replace(/\s+/g, " ");
}

export function findAvailabilityResponse(records: AvailabilityRecord[], query: ResponseQuery) {
  const childName = normalizeAvailabilityName(query.respondingFor);

  return records
    .filter((record) => {
      if (record.fixture_date !== query.fixtureDate || record.opponent !== query.opponent) {
        return false;
      }

      if (childName) {
        return normalizeAvailabilityName(record.responding_for) === childName;
      }

      return record.user_id === query.userId && !normalizeAvailabilityName(record.responding_for);
    })
    .sort((a, b) => Number(b.user_id === query.userId) - Number(a.user_id === query.userId))[0];
}
