import { createClient } from "npm:@supabase/supabase-js@2";
import { fetchFaHtml } from "../_shared/faFetch.ts";
import { isFixtureExcluded } from "../_shared/fixtureExclusions.ts";
import { applyFixtureOverrides } from "../_shared/fixtureOverrides.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

interface Fixture {
  date: string;
  time: string;
  homeTeam: string;
  awayTeam: string;
  venue: string;
  competition: string;
  type: 'fixture' | 'result';
  homeScore?: number;
  awayScore?: number;
}

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&#0?39;|&apos;|&rsquo;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}

const notTraining = (list: unknown): Fixture[] =>
  ((list as Fixture[] | null) ?? []).filter(
    (f) => !/jack\s*hunt/i.test(`${f.homeTeam} ${f.awayTeam} ${f.venue} ${f.competition}`),
  );

function parseFixturesPage(html: string): Fixture[] {
  const fixtures: Fixture[] = [];

  // Fixtures page uses <table> inside .fixtures-table
  const tableMatch = html.match(/<div class="fixtures-table[^"]*"[^>]*>[\s\S]*?<tbody>([\s\S]*?)<\/tbody>/);
  if (!tableMatch) return fixtures;

  const tbody = tableMatch[1];
  const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/g;
  let rowMatch;

  while ((rowMatch = rowRegex.exec(tbody)) !== null) {
    const row = rowMatch[1];

    // Extract date/time
    const dateTimeMatch = row.match(/<td class="left cell-divider">[\s\S]*?<span>([^<]+)<\/span>\s*<span[^>]*>([^<]+)<\/span>/);
    if (!dateTimeMatch) continue;

    // Extract home team
    const homeMatch = row.match(/<td class="home-team right">[\s\S]*?<a[^>]*>\s*([\s\S]*?)\s*<\/a>/);
    // Extract away team
    const awayMatch = row.match(/<td class="road-team left cell-divider">[\s\S]*?<a[^>]*>\s*([\s\S]*?)\s*<\/a>/);

    if (homeMatch && awayMatch) {
      const home = decodeEntities(homeMatch[1].replace(/<[^>]+>/g, ''));
      const away = decodeEntities(awayMatch[1].replace(/<[^>]+>/g, ''));

      // Extract all left cell-divider td contents
      const cellDividerRegex = /<td class="left cell-divider">([\s\S]*?)<\/td>/g;
      const cells: string[] = [];
      let cellMatch;
      while ((cellMatch = cellDividerRegex.exec(row)) !== null) {
        cells.push(decodeEntities(cellMatch[1].replace(/<[^>]+>/g, '')));
      }

      // cells[0] = date/time, cells[1] = venue, cells[2] = competition
      const venue = cells.length >= 2 ? cells[1] : '';
      const competition = cells.length >= 3 ? cells[2] : '';

      // Anything involving Jack Hunt is a training session, not a match.
      if (/jack\s*hunt/i.test(`${home} ${away} ${venue} ${competition}`)) continue;

      fixtures.push({
        date: dateTimeMatch[1].trim(),
        time: dateTimeMatch[2].trim(),
        homeTeam: home,
        awayTeam: away,
        venue,
        competition,
        type: 'fixture',
      });
    }
  }

  return fixtures;
}

function parseResultsPage(html: string): Fixture[] {
  const results: Fixture[] = [];

  // Results page uses div-based layout
  const fixtureRegex = /<div id="fixture-[^"]*"[^>]*>[\s\S]*?<div class="flex middle">([\s\S]*?)<\/div>\s*(?:<\/div>\s*){2,4}<\/div>\s*(?=<div id="fixture-|<\/div>\s*<div class="paging)/g;

  // Simpler approach: find each fixture block
  const blockRegex = /<div class="datetime-col">[\s\S]*?<span>([^<]+)<\/span>\s*<span[^>]*>([^<]+)<\/span>[\s\S]*?<div class="home-team-col[\s\S]*?<div class="team-name">[\s\S]*?<a[^>]*>\s*([\s\S]*?)\s*<\/a>[\s\S]*?<div class="score-col">\s*([\s\S]*?)\s*<\/div>[\s\S]*?<div class="road-team-col[\s\S]*?<div class="team-name">[\s\S]*?<a[^>]*>\s*([\s\S]*?)\s*<\/a>[\s\S]*?<div class="fg-col">[\s\S]*?<p[^>]*>([\s\S]*?)<\/p>/g;

  let match;
  while ((match = blockRegex.exec(html)) !== null) {
    const date = match[1].trim();
    const time = match[2].trim();
    const homeTeam = decodeEntities(match[3].replace(/<[^>]+>/g, ''));
    const scoreRaw = match[4].replace(/<[^>]+>/g, '').trim();
    const awayTeam = decodeEntities(match[5].replace(/<[^>]+>/g, ''));
    const competition = decodeEntities(match[6].replace(/<[^>]+>/g, ''));

    if (/jack\s*hunt/i.test(`${homeTeam} ${awayTeam} ${competition}`)) continue;

    const scoreMatch = scoreRaw.match(/(\d+)\s*-\s*(\d+)/);

    results.push({
      date,
      time,
      homeTeam,
      awayTeam,
      venue: '',
      competition,
      type: 'result',
      homeScore: scoreMatch ? parseInt(scoreMatch[1]) : undefined,
      awayScore: scoreMatch ? parseInt(scoreMatch[2]) : undefined,
    });
  }

  return results;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  // Fixtures are public information (they are published on FA Full-Time), so the
  // Teams/Fixtures pages must work for signed-out visitors too. Signed-in users are
  // still identified so only they can trigger a live re-scrape.
  const authHeader = req.headers.get('Authorization') || '';
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
  let isAuthed = false;
  let userId: string | null = null;
  if (authHeader.startsWith('Bearer ')) {
    const token = authHeader.replace('Bearer ', '');
    const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authHeader } } });
    try {
      const { data: claims } = await userClient.auth.getClaims(token);
      userId = (claims?.claims?.sub as string | undefined) ?? null;
    } catch {
      userId = null; // not a user token (e.g. the scheduled job's secret)
    }
    isAuthed = !!userId;
  }


  try {
    const { fixtureUrl, resultUrl, team, force } = await req.json();

    if (!fixtureUrl) {
      return new Response(
        JSON.stringify({ success: false, error: 'fixtureUrl is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // SSRF guard - only allow scraping the FA Full-Time host over HTTPS.
    const ALLOWED_HOST = 'fulltime.thefa.com';
    const isAllowed = (u: string | undefined): boolean => {
      if (!u) return true;
      try {
        const parsed = new URL(u);
        return parsed.protocol === 'https:' && parsed.hostname === ALLOWED_HOST;
      } catch {
        return false;
      }
    };
    if (!isAllowed(fixtureUrl) || !isAllowed(resultUrl)) {
      return new Response(
        JSON.stringify({ success: false, error: `Only https://${ALLOWED_HOST} URLs are allowed` }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const admin = createClient(supabaseUrl, serviceKey);
    const { data: exclusions, error: exclusionsError } = await admin.from('fa_fixture_exclusions')
      .select('fixture_url, fixture_date, home_team, away_team').eq('fixture_url', fixtureUrl);
    if (exclusionsError) throw exclusionsError;
    const { data: overrides, error: overridesError } = await admin.from('fa_fixture_overrides')
      .select('*').eq('fixture_url', fixtureUrl);
    if (overridesError) throw overridesError;
    const visibleFixtures = (list: unknown) => notTraining(list).filter((fixture) =>
      !isFixtureExcluded(fixture, fixtureUrl, exclusions ?? []));
    const deliver = (list: unknown) => applyFixtureOverrides(visibleFixtures(list), fixtureUrl, overrides ?? []);
    const cacheKey = `${fixtureUrl}::${resultUrl ?? ''}`;
    const FRESH_MS = 1000 * 60 * 60 * 6; // 6 hours

    const { data: cached } = await admin
      .from('fa_fixture_cache')
      .select('fixtures, results, updated_at')
      .eq('cache_key', cacheKey)
      .maybeSingle();

    const cacheAge = cached?.updated_at ? Date.now() - new Date(cached.updated_at).getTime() : Infinity;

    const refresh = async (budgetMs: number) => {
      const started = Date.now();
      let fixtures: Fixture[] = [];
      let fixturesFailed = false;
      try {
        fixtures = parseFixturesPage(await fetchFaHtml(fixtureUrl, { budgetMs }));
      } catch (e) {
        fixturesFailed = true;
        console.warn(`Fixtures fetch failed for ${team || 'unknown'}: ${e instanceof Error ? e.message : e}`);
      }

      let results: Fixture[] = [];
      let resultsFailed = false;
      if (resultUrl) {
        const remaining = budgetMs - (Date.now() - started);
        if (remaining > 5_000) {
          try {
            results = parseResultsPage(await fetchFaHtml(resultUrl, { budgetMs: remaining }));
          } catch (e) {
            resultsFailed = true;
            console.warn(`Results fetch failed for ${team || 'unknown'}: ${e instanceof Error ? e.message : e}`);
          }
        } else {
          // Ran out of budget before results - treat as "not fetched", never as empty.
          resultsFailed = true;
        }
      }

      // Never overwrite good cached data with an empty array from a failed/skipped fetch.
      const cachedFixtures = (cached?.fixtures as Fixture[] | null) ?? [];
      const cachedResults = (cached?.results as Fixture[] | null) ?? [];
      let nextFixtures = fixturesFailed && fixtures.length === 0 ? cachedFixtures : fixtures;
      const nextResults = resultsFailed && results.length === 0 ? cachedResults : results;

      // FA removes fixtures from the fixtures page once played, and the result can
      // take days to be published. Keep recently played fixtures (last 60 days) that
      // we previously cached so coaches can still pick them for match reports.
      const parseFaDate = (d: string) => {
        const [dd, mm, yy] = (d || '').split('/');
        if (!dd || !mm || !yy) return null;
        const year = yy.length === 4 ? Number(yy) : 2000 + Number(yy);
        const dt = new Date(Date.UTC(year, Number(mm) - 1, Number(dd)));
        return isNaN(dt.getTime()) ? null : dt;
      };
      const keyOf = (f: Fixture) => `${f.date}|${f.homeTeam}|${f.awayTeam}`;
      const cutoff = Date.now() - 1000 * 60 * 60 * 24 * 60;
      const known = new Set([...nextFixtures, ...nextResults].map(keyOf));
      const carriedOver = cachedFixtures.filter((f) => {
        if (known.has(keyOf(f))) return false;
        const dt = parseFaDate(f.date);
        return !!dt && dt.getTime() <= Date.now() && dt.getTime() >= cutoff;
      });
      if (carriedOver.length > 0) {
        nextFixtures = [...carriedOver, ...nextFixtures];
      }


      // Only stamp the cache as fresh when nothing failed, or when we actually
      // fetched new data - otherwise stale data would look fresh for 6 hours.
      if ((!fixturesFailed && !resultsFailed) || fixtures.length > 0 || results.length > 0) {
        await admin.from('fa_fixture_cache').upsert({
          cache_key: cacheKey,
          team: team ?? null,
          fixtures: nextFixtures,
          results: nextResults,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'cache_key' });
      }

      console.log(`Parsed ${fixtures.length} fixtures and ${results.length} results for ${team || 'unknown'}`);
      return { fixtures: nextFixtures, results: nextResults, fetchFailed: fixturesFailed || resultsFailed };
    };


    // Admins and coaches can ask for an immediate re-read (used when the FA
    // publishes a new batch of fixtures) instead of waiting for the cache to age.
    const cronSecret = Deno.env.get('CRON_SECRET');
    const bearer = authHeader.replace('Bearer ', '').trim();
    const scheduled = !!bearer && ((!!cronSecret && bearer === cronSecret) || bearer === serviceKey);
    if (force === true && (userId || scheduled)) {
      let allowed = scheduled;
      if (!allowed && userId) {
        const { data: roles } = await admin.from('user_roles').select('role').eq('user_id', userId);
        allowed = (roles ?? []).some((r: { role: string }) =>
          ['admin', 'coach', 'fixture_secretary'].includes(r.role));
      }
      if (!allowed) {
        return new Response(
          JSON.stringify({ success: false, error: 'Only admins and coaches can force a refresh' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      const fresh = await refresh(100_000);
      return new Response(
        JSON.stringify({ success: true, team, fixtures: deliver(fresh.fixtures), results: deliver(fresh.results), refreshed: !fresh.fetchFailed }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Any cached copy is served instantly. If it is stale we refresh in the
    // background so the user never waits on the FA site / Firecrawl.
    if (cached) {
      const stale = cacheAge >= FRESH_MS;
      if (stale && isAuthed) {
        // @ts-ignore EdgeRuntime is provided by the edge runtime
        // Teams refresh in the same window, which trips Firecrawl's shared rate limit.
        // Stagger each background refresh, but keep stagger + budget inside the
        // worker's lifetime (about 200s) or the refresh is cut off unfinished.
        const stagger = Math.floor(Math.random() * 45_000);
        EdgeRuntime.waitUntil(
          (async () => {
            await new Promise((r) => setTimeout(r, stagger));
            await refresh(130_000);
          })().catch((e) => console.warn('Background refresh failed:', e)),
        );
      }
      return new Response(
        JSON.stringify({ success: true, team, fixtures: deliver(cached.fixtures), results: deliver(cached.results), cached: true, stale }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // No cache at all - scrape inline with a tight budget so the UI never hangs.
    const { fixtures, results } = await refresh(30_000);

    return new Response(
      JSON.stringify({ success: true, team, fixtures: deliver(fixtures), results: deliver(results) }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error scraping fixtures:', error);
    return new Response(
      JSON.stringify({ success: false, error: error instanceof Error ? error.message : 'Failed to scrape' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

