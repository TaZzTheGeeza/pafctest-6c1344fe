export type AvailabilityStatus = "available" | "unavailable" | "maybe" | "pending";

// Keep pages below the Data API cap; older responses must not hide new ones.
export async function loadAllAvailability<T>(
  fetchPage: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const pageSize = 500;
  const records: T[] = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await fetchPage(from, from + pageSize - 1);
    if (error) throw error;
    const page = data ?? [];
    records.push(...page);
    if (page.length < pageSize) return records;
  }
}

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
