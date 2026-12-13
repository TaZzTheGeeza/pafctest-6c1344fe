import { createClient } from "npm:@supabase/supabase-js@2";
import { isFixtureExcluded } from "../_shared/fixtureExclusions.ts";
import { applyFixtureOverrides, type FixtureOverride } from "../_shared/fixtureOverrides.ts";
import {
  type DeliveredFixture,
  type FaBooking,
  type HomeFixture,
  type Occupied,
  type PitchOption,
  durationMinutes,
  homeFixturesFor,
  planReconciliation,
  slugForTeam,
  ukLocalToUtc,
} from "../_shared/pitchReconcile.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Fixtures older than this have not been re-read from the FA, so their bookings are left untouched.
const TRUSTED_CACHE_MS = 1000 * 60 * 60 * 72;
const ADMIN_LINK = "/pitch-bookings-admin";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const ukDateTime = (ms: number) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London", weekday: "short", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).format(new Date(ms));

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const cronSecret = Deno.env.get("CRON_SECRET");
  const authHeader = req.headers.get("Authorization") || "";
  const bearer = authHeader.replace("Bearer ", "").trim();
  if (!bearer) return json({ success: false, error: "Unauthorized" }, 401);

  const admin = createClient(supabaseUrl, serviceKey);
  const scheduled = (!!cronSecret && bearer === cronSecret) || bearer === serviceKey;
  let userId: string | null = null;
  if (!scheduled) {
    const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authHeader } } });
    const { data: claims, error: claimsErr } = await userClient.auth.getClaims(bearer);
    userId = (claims?.claims?.sub as string | undefined) ?? null;
    if (claimsErr || !userId) return json({ success: false, error: "Invalid token" }, 401);
    const { data: roles } = await admin.from("user_roles").select("role").eq("user_id", userId);
    const allowed = (roles || []).some((r: { role: string }) => r.role === "admin" || r.role === "fixture_secretary");
    if (!allowed) return json({ success: false, error: "Forbidden" }, 403);
  }

  try {
    const body = await req.json().catch(() => ({}));
    const dryRun = Boolean(body?.dryRun);

    // Manual booking mode: the secretary picked pitches / times in the panel
    if (body?.action === "book" && Array.isArray(body?.items)) {
      if (!userId) return json({ success: false, error: "Sign in to book pitches" }, 403);
      const booked: unknown[] = [];
      const failed: unknown[] = [];
      for (const it of body.items) {
        if (!it?.pitchId || !it?.startIso || !it?.endIso || typeof it?.faId !== "string") {
          failed.push({ faId: it?.faId, reason: "Missing pitch or time" });
          continue;
        }
        const { error: insErr } = await admin.from("pitch_bookings").insert({
          pitch_id: it.pitchId,
          requested_by: userId,
          start_time: it.startIso,
          end_time: it.endIso,
          purpose: "match",
          age_group: it.team,
          team_slug: it.slug,
          opponent: it.opponent,
          notes: `Auto-synced from FA Full-Time${it.competition ? ` - ${it.competition}` : ""}`,
          fa_fixture_id: it.faId,
        });
        if (insErr) failed.push({ faId: it.faId, team: it.team, opponent: it.opponent, reason: insErr.message });
        else booked.push({ faId: it.faId, team: it.team, opponent: it.opponent });
      }
      return json({ success: true, action: "book", booked, failed });
    }

    const now = Date.now();
    const nowIso = new Date(now).toISOString();
    const [cacheRes, exclusionRes, overrideRes, pitchRes, bookingRes] = await Promise.all([
      admin.from("fa_fixture_cache").select("cache_key, team, fixtures, updated_at").like("cache_key", "%::https://%"),
      admin.from("fa_fixture_exclusions").select("fixture_url, fixture_date, home_team, away_team"),
      admin.from("fa_fixture_overrides").select("*"),
      admin.from("pitches").select("id, number, name, format, active").order("number"),
      admin.from("pitch_bookings")
        .select("id, pitch_id, start_time, end_time, status, fa_fixture_id, age_group, opponent, decline_reason")
        .gte("start_time", nowIso),
    ]);
    for (const res of [cacheRes, exclusionRes, overrideRes, pitchRes, bookingRes]) if (res.error) throw res.error;

    const allPitches = (pitchRes.data || []) as (PitchOption & { active: boolean })[];
    const pitches = allPitches.filter((p) => p.active);
    const pitchById = new Map(allPitches.map((p) => [p.id, p]));

    // The same fixtures every team's Hub shows: latest saved FA copy, minus cancelled games, plus edits.
    const latest = new Map<string, { cache_key: string; team: string; fixtures: DeliveredFixture[]; updated_at: string }>();
    for (const row of cacheRes.data || []) {
      if (!row.team) continue;
      const seen = latest.get(row.team);
      if (!seen || new Date(row.updated_at) > new Date(seen.updated_at)) latest.set(row.team, row as never);
    }

    const fixtures: HomeFixture[] = [];
    const trustedSlugs: string[] = [];
    const skipped: { team: string; reason: string; detail?: string }[] = [];
    for (const row of latest.values()) {
      const slug = slugForTeam(row.team);
      const url = row.cache_key.split("::")[0];
      const visible = ((row.fixtures as DeliveredFixture[] | null) ?? []).filter((f) =>
        !/jack\s*hunt/i.test(`${f.homeTeam} ${f.awayTeam} ${f.venue} ${f.competition}`) &&
        !isFixtureExcluded(f, url, exclusionRes.data ?? []));
      const delivered = applyFixtureOverrides(visible as never[], url, (overrideRes.data ?? []) as FixtureOverride[]) as DeliveredFixture[];
      const home = homeFixturesFor(row.team, slug, delivered, now);
      fixtures.push(...home);
      const age = now - new Date(row.updated_at).getTime();
      if (age > TRUSTED_CACHE_MS) {
        skipped.push({ team: row.team, reason: "Fixtures have not refreshed from the FA recently", detail: "existing bookings left as they are" });
      } else if (delivered.some((f) => (ukLocalToUtc(f.date, f.time)?.getTime() ?? 0) >= now)) {
        // No upcoming fixtures at all reads as "page could not be read", never as "everything cancelled".
        trustedSlugs.push(slug);
      }
    }

    const future = (bookingRes.data || []) as any[];
    const label = (b: any) => `${b.age_group || "Booking"}${b.opponent ? ` vs ${b.opponent}` : ""} (${b.status})`;
    const occupancy: Occupied[] = future
      .filter((b) => b.status === "pending" || b.status === "approved")
      .map((b) => ({
        bookingId: b.id,
        number: pitchById.get(b.pitch_id)?.number ?? -1,
        start: new Date(b.start_time).getTime(),
        end: new Date(b.end_time).getTime(),
        label: label(b),
      }));
    const bookings: FaBooking[] = future
      .filter((b) => b.fa_fixture_id)
      .map((b) => ({
        id: b.id,
        pitchId: b.pitch_id,
        pitchNumber: pitchById.get(b.pitch_id)?.number ?? -1,
        start: new Date(b.start_time).getTime(),
        end: new Date(b.end_time).getTime(),
        status: b.status,
        faId: b.fa_fixture_id,
        opponent: b.opponent,
        declineReason: b.decline_reason,
      }));

    const plan = planReconciliation({ fixtures, bookings, occupancy, pitches, trustedSlugs });
    const iso = (ms: number) => new Date(ms).toISOString();
    const describe = (f: HomeFixture) => ({
      team: f.team, slug: f.slug, opponent: f.opponent, kickOff: iso(f.start), format: f.format,
      faId: f.faId, startIso: iso(f.start), endIso: iso(f.end), durationMins: durationMinutes(f.format), competition: f.competition,
    });
    const pitchName = (id: string) => pitchById.get(id)?.name ?? "Pitch";

    const created: any[] = [];
    const moved: any[] = [];
    const released: any[] = [];
    const reopened: any[] = [];
    const clashes: any[] = plan.clashes.map((c) => ({ ...describe(c.fixture), reason: c.reason, conflictsWith: c.conflictsWith }));

    // 1. Free pitches held for games that are no longer at home.
    for (const b of plan.releases) {
      const item = { team: future.find((x) => x.id === b.id)?.age_group || b.faId.split("|")[0], opponent: b.opponent, kickOff: iso(b.start), pitch: pitchName(b.pitchId) };
      if (!dryRun) {
        const { error } = await admin.from("pitch_bookings").update({
          status: "cancelled",
          decided_at: nowIso,
          decline_reason: "Released automatically: no longer a home fixture at Itter Park on this date",
        }).eq("id", b.id);
        if (error) { skipped.push({ team: item.team, reason: "Could not release booking", detail: error.message }); continue; }
      }
      released.push(item);
    }

    // 2. Follow kick-off, date and opponent changes.
    for (const u of plan.updates) {
      const f = u.fixture;
      const item = {
        ...describe(f), pitch: pitchName(u.booking.pitchId), from: iso(u.booking.start),
        timeChanged: u.timeChanged, conflictsWith: u.conflictsWith,
      };
      if (!dryRun) {
        const patch: Record<string, unknown> = { fa_fixture_id: f.faId, opponent: f.opponent };
        if (u.timeChanged) { patch.start_time = iso(f.start); patch.end_time = iso(f.end); }
        // A new time that collides goes back to the secretary instead of silently double booking.
        if (u.conflictsWith.length > 0) Object.assign(patch, { status: "pending", decided_by: null, decided_at: null });
        let { error } = await admin.from("pitch_bookings").update(patch).eq("id", u.booking.id);
        if (error && u.timeChanged) {
          ({ error } = await admin.from("pitch_bookings")
            .update({ ...patch, status: "pending", decided_by: null, decided_at: null }).eq("id", u.booking.id));
          if (!error) item.conflictsWith = item.conflictsWith.length ? item.conflictsWith : ["another approved booking"];
        }
        if (error) { skipped.push({ team: f.team, reason: "Could not update booking", detail: error.message }); continue; }
      }
      if (u.timeChanged || u.conflictsWith.length > 0 || u.booking.opponent?.replace(/&amp;/g, "&") !== f.opponent) moved.push(item);
    }

    // 3. Requests turned away only because of a clash that has since gone.
    for (const r of plan.reopened) {
      const item = { ...describe(r.fixture), pitch: pitchName(r.booking.pitchId) };
      if (!dryRun) {
        const { error } = await admin.from("pitch_bookings").update({
          status: "pending", decided_at: null, decline_reason: null, fa_fixture_id: r.fixture.faId, opponent: r.fixture.opponent,
          start_time: iso(r.fixture.start), end_time: iso(r.fixture.end),
        }).eq("id", r.booking.id);
        if (error) { skipped.push({ team: r.fixture.team, reason: "Could not reopen booking", detail: error.message }); continue; }
      }
      reopened.push(item);
    }

    // 4. Raise requests for home fixtures that have no pitch yet.
    for (const c of plan.creates) {
      const f = c.fixture;
      const item = { ...describe(f), pitch: c.pitch.name, pitchId: c.pitch.id };
      if (!dryRun) {
        const { error } = await admin.from("pitch_bookings").insert({
          pitch_id: c.pitch.id,
          requested_by: userId,
          start_time: iso(f.start),
          end_time: iso(f.end),
          purpose: "match",
          age_group: f.team,
          team_slug: f.slug,
          opponent: f.opponent,
          notes: `Auto-synced from FA Full-Time${f.competition ? ` - ${f.competition}` : ""}`,
          fa_fixture_id: f.faId,
        });
        if (error) { clashes.push({ ...describe(f), reason: error.message, conflictsWith: [] }); continue; }
      }
      created.push(item);
    }

    // Tell the people who approve pitches about anything they did not do themselves.
    if (!dryRun) {
      const notes: { title: string; message: string }[] = [];
      for (const m of moved.filter((x) => x.timeChanged)) {
        notes.push({
          title: m.conflictsWith.length ? "Pitch booking moved - clash to resolve" : "Pitch booking moved with fixture",
          message: `${m.team} vs ${m.opponent} is now ${ukDateTime(new Date(m.startIso).getTime())} on pitch ${m.pitch}` +
            (m.conflictsWith.length ? `. Clashes with ${m.conflictsWith.join(", ")}` : ""),
        });
      }
      for (const r of released) {
        notes.push({
          title: "Pitch booking released",
          message: `${r.team} vs ${r.opponent ?? "TBC"} on ${ukDateTime(new Date(r.kickOff).getTime())} is no longer a home fixture. Pitch ${r.pitch} is free.`,
        });
      }
      for (const c of clashes) {
        notes.push({
          title: "Home fixture needs a pitch",
          message: `${c.team} vs ${c.opponent} on ${ukDateTime(new Date(c.startIso).getTime())}: ${c.reason}` +
            (c.conflictsWith?.length ? ` (${c.conflictsWith.join(", ")})` : ""),
        });
      }
      if (notes.length > 0) {
        const { data: approvers } = await admin.from("user_roles").select("user_id, role");
        const ids = Array.from(new Set((approvers || [])
          .filter((r: any) => r.role === "admin" || r.role === "fixture_secretary").map((r: any) => r.user_id)));
        const { data: sent } = await admin.from("hub_notifications").select("user_id, title, message")
          .eq("type", "pitch_booking").in("title", Array.from(new Set(notes.map((n) => n.title))));
        const already = new Set((sent || []).map((n: any) => `${n.user_id}|${n.title}|${n.message}`));
        const rows = ids.flatMap((user_id) => notes
          .filter((n) => !already.has(`${user_id}|${n.title}|${n.message}`))
          .map((n) => ({ user_id, title: n.title, message: n.message, type: "pitch_booking", link: ADMIN_LINK })));
        if (rows.length > 0) {
          const { error } = await admin.from("hub_notifications").insert(rows);
          if (error) console.error("Pitch sync notifications failed:", error.message);
        }
      }
    }

    console.log(`Pitch sync${dryRun ? " (preview)" : ""}: ${fixtures.length} home fixtures, ${created.length} new, ${moved.length} changed, ${released.length} released, ${reopened.length} reopened, ${clashes.length} clashes`);

    return json({
      success: true,
      dryRun,
      homeFixturesFound: fixtures.length,
      created,
      moved,
      released,
      reopened,
      alreadySynced: plan.inSync.map((s) => ({ team: s.fixture.team, opponent: s.fixture.opponent, kickOff: iso(s.booking.start) })),
      clashes,
      skipped,
      pitches,
    });
  } catch (error) {
    console.error("sync-fa-pitch-bookings failed:", error);
    return json({ success: false, error: error instanceof Error ? error.message : "Sync failed" }, 500);
  }
});
