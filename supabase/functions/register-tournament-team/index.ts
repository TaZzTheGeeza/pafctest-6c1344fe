import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";
import { z } from "npm:zod@3.23.8";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SHEET_BUCKET = "tournament-team-sheets";
const SHEET_EXT: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const SHEET_PATH = /^pending\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|jpg|png|webp)$/;
const json200 = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const playerSchema = z.object({
  player_name: z.string().trim().min(1).max(100),
  date_of_birth: z.string().trim().min(4).max(20),
});

const bodySchema = z.object({
  age_group_id: z.string().uuid(),
  team_name: z.string().trim().min(1).max(120),
  manager_name: z.string().trim().min(1).max(120),
  manager_email: z.string().trim().email().max(255),
  manager_phone: z.string().trim().max(40).nullable().optional(),
  club_name: z.string().trim().min(1).max(160),
  county: z.string().trim().min(1).max(80),
  club_org_id: z.string().trim().max(80).nullable().optional(),
  secretary_name: z.string().trim().max(120).nullable().optional(),
  secretary_email: z.string().trim().email().max(255).nullable().optional().or(z.literal("")),
  secretary_phone: z.string().trim().max(40).nullable().optional(),
  league_division: z.string().trim().max(120).nullable().optional(),
  team_category: z.string().trim().max(40).nullable().optional(),
  whatsapp_contacts: z
    .array(z.object({ name: z.string().trim().max(120), number: z.string().trim().max(40) }))
    .max(5)
    .optional(),
  consent_rules: z.boolean(),
  // Grassroots Cup: every rule accepted and a team registration sheet uploaded
  rules_accepted: z.literal(true),
  team_sheet_path: z.string().regex(SHEET_PATH),
  team_sheet_name: z.string().trim().max(200).nullable().optional(),
  team_sheet_has_photos: z.literal(true),
  consent_photography: z.boolean(),
  players: z.array(playerSchema).max(25),
});

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const json = await req.json();

    // Step 1 of an entry: a one-off upload link for the team registration sheet
    if (json?.action === "team-sheet-upload-url") {
      const ext = SHEET_EXT[String(json.content_type ?? "")];
      if (!ext) return json200({ error: "The team sheet must be a PDF, JPG, PNG or WebP file" }, 400);
      const storageClient = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      );
      const path = `pending/${crypto.randomUUID()}.${ext}`;
      const { data: signed, error: signErr } = await storageClient.storage.from(SHEET_BUCKET).createSignedUploadUrl(path);
      if (signErr || !signed?.token) {
        console.error("team sheet upload url failed:", signErr);
        return json200({ error: "Could not prepare the team sheet upload" }, 500);
      }
      return json200({ path, token: signed.token });
    }

    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
      return new Response(
        JSON.stringify({ error: "Invalid input", details: parsed.error.flatten() }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    const data = parsed.data;
    if (!data.consent_rules || !data.consent_photography) {
      return new Response(JSON.stringify({ error: "Consent required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    // Verify age group exists & tournament is accepting entries
    const { data: ageGroup, error: agErr } = await admin
      .from("tournament_age_groups")
      .select("id, tournament_id, tournaments(status, entries_open)")
      .eq("id", data.age_group_id)
      .maybeSingle();
    if (agErr || !ageGroup) {
      return new Response(JSON.stringify({ error: "Invalid age group" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const tournamentRow: any = (ageGroup as any).tournaments;
    if (tournamentRow && tournamentRow.entries_open === false) {
      return new Response(JSON.stringify({ error: "Tournament entries are closed" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const players = data.players.filter((p) => p.player_name && p.date_of_birth);

    // The team sheet must really have been uploaded and not belong to another entry
    const sheetFile = data.team_sheet_path.split("/")[1];
    const { data: found } = await admin.storage.from(SHEET_BUCKET).list("pending", { search: sheetFile, limit: 5 });
    if (!found?.some((f) => f.name === sheetFile)) {
      return json200({ error: "Your team registration sheet did not upload. Please add it again." }, 400);
    }
    const { data: usedSheet } = await admin
      .from("tournament_team_eligibility")
      .select("team_id")
      .eq("team_sheet_path", data.team_sheet_path)
      .maybeSingle();
    if (usedSheet) return json200({ error: "That team sheet is already attached to another entry." }, 400);

    const { data: team, error: teamErr } = await admin
      .from("tournament_teams")
      .insert({
        age_group_id: data.age_group_id,
        team_name: data.team_name,
        manager_name: data.manager_name,
        manager_email: data.manager_email,
        manager_phone: data.manager_phone || null,
        player_count: players.length,
        status: "pending",
        club_name: data.club_name,
        county: data.county,
        club_org_id: data.club_org_id || null,
        secretary_name: data.secretary_name || null,
        secretary_email: data.secretary_email || null,
        secretary_phone: data.secretary_phone || null,
        league_division: data.league_division || null,
        team_category: data.team_category || null,
        whatsapp_contacts: data.whatsapp_contacts ?? [],
        consent_rules: data.consent_rules,
        consent_photography: data.consent_photography,
      })
      .select("id")
      .single();

    if (teamErr || !team) {
      return new Response(JSON.stringify({ error: teamErr?.message || "Failed to register team" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { error: eligErr } = await admin.from("tournament_team_eligibility").insert({
      team_id: team.id,
      team_sheet_path: data.team_sheet_path,
      team_sheet_name: data.team_sheet_name || null,
      team_sheet_has_photos: data.team_sheet_has_photos,
      status: "under_review",
      rules_accepted_at: new Date().toISOString(),
    });
    if (eligErr) {
      console.error("eligibility insert failed:", eligErr);
      await admin.from("tournament_teams").delete().eq("id", team.id);
      return json200({ error: "We couldn't save your team sheet. Please try again." }, 500);
    }

    if (players.length > 0) {
      const { error: playerErr } = await admin
        .from("tournament_team_players")
        .insert(players.map((p) => ({ team_id: team.id, player_name: p.player_name, date_of_birth: p.date_of_birth })));
      if (playerErr) console.error("player insert failed:", playerErr);
    }

    return new Response(JSON.stringify({ success: true, team_id: team.id }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("register-tournament-team error", err);
    return new Response(JSON.stringify({ error: (err as Error).message || "Internal error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
