export interface AvailabilityShareDetails {
  teamSlug: string;
  teamName: string;
  title: string;
  date: string;
  time: string;
  venue?: string;
  opponent?: string;
  customEventId?: string;
}

const PUBLIC_SITE_URL = "https://www.pa-fc.uk";

function friendlyDate(date: string) {
  const [dd, mm, yy] = date.split("/").map(Number);
  if (!dd || !mm || !yy) return date;

  return new Date(Date.UTC(2000 + yy, mm - 1, dd)).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function buildAvailabilityShare(
  details: AvailabilityShareDetails,
  baseUrl = PUBLIC_SITE_URL,
) {
  const url = new URL("/hub", baseUrl);
  url.searchParams.set("tab", "availability");
  url.searchParams.set("team", details.teamSlug);

  if (details.customEventId) {
    url.searchParams.set("event", details.customEventId);
  } else {
    url.searchParams.set("date", details.date);
    url.searchParams.set("opponent", details.opponent || "");
  }

  const lines = [
    `Availability vote: ${details.teamName} ${details.title}`,
    `${friendlyDate(details.date)} at ${details.time || "TBC"}`,
    details.venue ? `Venue: ${details.venue}` : null,
    "",
    "Please open the link and choose Available, Maybe or Unavailable:",
    url.toString(),
  ].filter((line): line is string => line !== null);

  return { link: url.toString(), message: lines.join("\n") };
}
