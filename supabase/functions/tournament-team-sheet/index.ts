import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";
import { z } from "npm:zod@3.23.8";
import { sendTemplateEmail } from "../_shared/transactional-email-templates/send-email.ts";
import { notifySheetOrganisers } from "./notify-organisers.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SHEET_BUCKET = "tournament-team-sheets";
const SITE_URL = "https://www.pa-fc.uk";
const SHEET_EXT: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}";
const REPLACEMENT_PATH = new RegExp(`^replacement\\/(${UUID})\\/(${UUID})\\.(pdf|jpg|png|webp)$`);

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function joinedTeam(row: any): { team_name: string } | null {
  const team = Array.isArray(row?.tournament_teams) ? row.tournament_teams[0] : row?.tournament_teams;
  return team?.team_name ? team : null;
}

async function findReplacement(admin: any, token: string) {
  const hash = await hashToken(token);
  const { data, error } = await admin
    .from("tournament_team_eligibility")
    .select("team_id, replacement_token_expires_at, tournament_teams(team_name)")
    .eq("replacement_token_hash", hash)
    .maybeSingle();
  if (error) {
    console.error("replacement lookup failed:", error);
    return null;
  }
  const team = joinedTeam(data);
  if (!data || !team || !data.replacement_token_expires_at) return null;
  if (new Date(data.replacement_token_expires_at).getTime() <= Date.now()) return null;
  return { ...data, hash, team };
}

const emailSchema = z.object({
  action: z.literal("email-manager"),
  team_id: z.string().uuid(),
  message_id: z.string().uuid(),
  message: z.string().trim().min(1).max(2000),
  include_upload_link: z.boolean().optional(),
});
const tokenSchema = z.object({ action: z.string(), token: z.string().uuid() });
const uploadUrlSchema = tokenSchema.extend({
  action: z.literal("replacement-upload-url"),
  content_type: z.enum(["application/pdf", "image/jpeg", "image/png", "image/webp"]),
});
const completeSchema = z.object({
  action: z.literal("complete-replacement"),
  token: z.string().uuid(),
  team_sheet_path: z.string().regex(REPLACEMENT_PATH),
  team_sheet_name: z.string().trim().max(200).nullable().optional(),
  team_sheet_has_photos: z.literal(true),
});

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const admin = createClient(supabaseUrl, serviceKey);

  try {
    const json = await req.json().catch(() => ({}));
    const action = String(json?.action ?? "");

    if (action === "email-manager") {
      const parsed = emailSchema.safeParse(json);
      if (!parsed.success) return jsonResponse({ error: "Please enter a valid message", details: parsed.error.flatten() }, 400);

      const authHeader = req.headers.get("Authorization") ?? "";
      if (!authHeader.startsWith("Bearer ")) return jsonResponse({ error: "Unauthorized" }, 401);
      const userClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY") ?? "");
      const { data: auth, error: authError } = await userClient.auth.getUser(authHeader.replace("Bearer ", ""));
      if (authError || !auth.user) return jsonResponse({ error: "Unauthorized" }, 401);
      const { data: isAdmin, error: roleError } = await admin.rpc("has_role", {
        _user_id: auth.user.id,
        _role: "admin",
      });
      if (roleError) {
        console.error("admin role check failed:", roleError);
        return jsonResponse({ error: "Could not check permissions" }, 500);
      }
      if (!isAdmin) return jsonResponse({ error: "Forbidden" }, 403);

      const { team_id, message_id, message } = parsed.data;
      const includeUploadLink = parsed.data.include_upload_link !== false;
      const { data: team, error: teamError } = await admin
        .from("tournament_teams")
        .select("id, team_name, manager_name, manager_email")
        .eq("id", team_id)
        .maybeSingle();
      if (teamError || !team) return jsonResponse({ error: "Team not found" }, 404);

      // The message id is also the high-entropy upload token. Retrying the same
      // message therefore keeps the same link and email idempotency key.
      const uploadUrl = includeUploadLink
        ? `${SITE_URL}/tournament/team-sheet?token=${message_id}`
        : null;
      const expiresAt = includeUploadLink
        ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        : null;

      // Keep what was there before, so an email that is not sent leaves the
      // squad check exactly as the organiser last saw it.
      const { data: previous } = await admin
        .from("tournament_team_eligibility")
        .select("status, replacement_token_hash, replacement_token_expires_at, replacement_requested_at, replacement_uploaded_at")
        .eq("team_id", team_id)
        .maybeSingle();
      const undoRequest = async () => {
        if (!includeUploadLink) return;
        const { error: undoError } = previous
          ? await admin.from("tournament_team_eligibility").update(previous).eq("team_id", team_id)
          : await admin.from("tournament_team_eligibility").delete().eq("team_id", team_id);
        if (undoError) console.error("replacement request undo failed:", undoError);
      };

      if (includeUploadLink && expiresAt) {
        const { error: requestError } = await admin.from("tournament_team_eligibility").upsert({
          team_id,
          replacement_token_hash: await hashToken(message_id),
          replacement_token_expires_at: expiresAt.toISOString(),
          replacement_requested_at: new Date().toISOString(),
          replacement_uploaded_at: null,
          status: "changes_required",
        }, { onConflict: "team_id" });
        if (requestError) {
          console.error("replacement request failed:", requestError);
          return jsonResponse({ error: "Could not prepare the replacement link" }, 500);
        }
      }

      let result;
      try {
        result = await sendTemplateEmail("tournament-team-sheet-message", team.manager_email, {
        templateData: {
          managerName: team.manager_name,
          teamName: team.team_name,
          message,
          uploadUrl,
          uploadExpiresAt: expiresAt?.toLocaleDateString("en-GB", {
            day: "numeric", month: "long", year: "numeric", timeZone: "Europe/London",
          }),
        },
        idempotencyKey: `tournament-team-sheet-message-${message_id}`,
        });
      } catch (sendError) {
        await undoRequest();
        throw sendError;
      }

      if (!result.sent) {
        await undoRequest();
        return jsonResponse({ success: false, sent: false, reason: result.reason });
      }

      const { error: messageError } = await admin.from("tournament_team_eligibility").upsert({
        team_id,
        manager_message: message,
        manager_message_sent_at: new Date().toISOString(),
        manager_message_sent_by: auth.user.id,
      }, { onConflict: "team_id" });
      if (messageError) console.error("message record failed:", messageError);

      return jsonResponse({ success: true, sent: true, upload_expires_at: expiresAt?.toISOString() ?? null });
    }

    if (action === "replacement-details") {
      const parsed = tokenSchema.safeParse(json);
      if (!parsed.success) return jsonResponse({ error: "Invalid replacement link" }, 400);
      const replacement = await findReplacement(admin, parsed.data.token);
      if (!replacement) return jsonResponse({ error: "This replacement link has expired or has already been used. Please ask the organisers for a new one." });
      return jsonResponse({
        teamName: replacement.team.team_name,
        expiresAt: replacement.replacement_token_expires_at,
      });
    }

    if (action === "replacement-upload-url") {
      const parsed = uploadUrlSchema.safeParse(json);
      if (!parsed.success) return jsonResponse({ error: "The team sheet must be a PDF, JPG, PNG or WebP file" }, 400);
      const replacement = await findReplacement(admin, parsed.data.token);
      if (!replacement) return jsonResponse({ error: "This replacement link has expired or has already been used. Please ask the organisers for a new one." });
      const path = `replacement/${replacement.team_id}/${crypto.randomUUID()}.${SHEET_EXT[parsed.data.content_type]}`;
      const { data: signed, error: signError } = await admin.storage
        .from(SHEET_BUCKET)
        .createSignedUploadUrl(path);
      if (signError || !signed?.token) {
        console.error("replacement upload url failed:", signError);
        return jsonResponse({ error: "Could not prepare the replacement upload" }, 500);
      }
      return jsonResponse({ path, token: signed.token });
    }

    if (action === "complete-replacement") {
      const parsed = completeSchema.safeParse(json);
      if (!parsed.success) return jsonResponse({ error: "Please confirm that the FA sheet includes every player's name and photo" }, 400);
      const replacement = await findReplacement(admin, parsed.data.token);
      if (!replacement) return jsonResponse({ error: "This replacement link has expired or has already been used. Please ask the organisers for a new one." });
      if (!parsed.data.team_sheet_path.startsWith(`replacement/${replacement.team_id}/`)) {
        return jsonResponse({ error: "That upload does not belong to this team" }, 400);
      }

      const fileName = parsed.data.team_sheet_path.split("/").pop() ?? "";
      const folder = `replacement/${replacement.team_id}`;
      const { data: files, error: listError } = await admin.storage.from(SHEET_BUCKET).list(folder, {
        search: fileName,
        limit: 5,
      });
      if (listError || !files?.some((file) => file.name === fileName)) {
        return jsonResponse({ error: "The replacement sheet did not upload. Please try again." }, 400);
      }

      const { data: updated, error: updateError } = await admin
        .from("tournament_team_eligibility")
        .update({
          team_sheet_path: parsed.data.team_sheet_path,
          team_sheet_name: parsed.data.team_sheet_name || null,
          team_sheet_has_photos: true,
          status: "under_review",
          replacement_uploaded_at: new Date().toISOString(),
          replacement_token_hash: null,
          replacement_token_expires_at: null,
          reviewed_at: null,
          reviewed_by: null,
        })
        .eq("team_id", replacement.team_id)
        .eq("replacement_token_hash", replacement.hash)
        .select("team_id")
        .maybeSingle();
      if (updateError || !updated) {
        console.error("replacement completion failed:", updateError);
        return jsonResponse({ error: "Could not save the replacement sheet. Please try again." }, 500);
      }
      try {
        await notifySheetOrganisers(admin, replacement.team_id, sendTemplateEmail);
      } catch {
        // A saved sheet must not appear to fail, or prompt another upload.
        console.error("Could not send team-sheet organiser alerts");
      }
      return jsonResponse({ success: true });
    }

    return jsonResponse({ error: "Unknown action" }, 400);
  } catch (error) {
    console.error("tournament-team-sheet error", error);
    return jsonResponse({ error: "Could not complete that request. Please try again." }, 500);
  }
});
