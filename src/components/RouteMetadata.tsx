import { useLocation } from "react-router-dom";
import { SEO } from "@/components/SEO";

// These public pages do not yet provide their own page-specific SEO component.
const PUBLIC_METADATA: Record<string, { title: string; description: string }> = {
  "/events": { title: "Events & Calendar", description: "View upcoming Peterborough Athletic FC fixtures and club events, including dates, venues and match information." },
  "/raffle": { title: "Club Raffle", description: "See the latest Peterborough Athletic FC raffle and support fundraising for our grassroots football club." },
  "/player-of-the-match": { title: "Player of the Match", description: "Celebrate Player of the Match awards and outstanding performances from Peterborough Athletic FC teams." },
  "/install": { title: "Get the PAFC App", description: "Get the Peterborough Athletic FC app for access to club news, team updates and the PAFC Hub on your phone." },
  "/wildcats": { title: "Wildcats Girls Football", description: "Find out about Wildcats girls football at Peterborough Athletic FC and contact the club about getting involved." },
  "/presentation": { title: "Presentation Evening", description: "Find Peterborough Athletic FC presentation evening information and celebrate the season with our players and families." },
};

const PAGE_OWNED_METADATA = new Set([
  "/", "/shop", "/shop/checkout", "/shop/complete", "/nicu-christmas", "/teams", "/whats-on",
  "/news", "/sponsors", "/club-info", "/contact", "/safeguarding", "/register", "/tournament", "/tournament/team-sheet",
  "/results", "/gallery", "/pafc-tv", "/homework/scenarios", "/kit", "/parent-home",
]);

export function RouteMetadata() {
  const { pathname } = useLocation();
  if (PAGE_OWNED_METADATA.has(pathname) || pathname.startsWith("/teams/") ||
    (pathname.startsWith("/news/") && !pathname.startsWith("/news/editor"))) return null;

  const metadata = PUBLIC_METADATA[pathname];
  const label = metadata?.title ?? pathname.split("/").filter(Boolean).map((part) =>
    part.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase())
  ).join(" - ");

  return <SEO
    title={`${label || "Page Not Found"} | Peterborough Athletic FC`}
    description={metadata?.description ?? `Peterborough Athletic FC ${label || "page"}. Sign in to access your club account and team information.`}
    path={pathname}
    noindex={!metadata}
  />;
}