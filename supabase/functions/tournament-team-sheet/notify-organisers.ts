/** Called only after the single-use replacement has been saved successfully. */
export async function notifySheetOrganisers(admin: any, teamId: string, sendEmail: any) {
  const { data: team, error: teamError } = await admin.from("tournament_teams")
    .select("team_name, tournament_age_groups(tournament_id)").eq("id", teamId).single();
  if (teamError || !team) throw new Error("Could not load the amended team");
  const ageGroup = Array.isArray(team.tournament_age_groups) ? team.tournament_age_groups[0] : team.tournament_age_groups;
  if (!ageGroup?.tournament_id) throw new Error("Could not locate the cup");
  const { data: roles, error: roleError } = await admin.from("user_roles").select("user_id").eq("role", "admin");
  if (roleError) throw new Error("Could not load cup organisers");
  const userIds = [...new Set<string>((roles || []).map((row: any) => row.user_id))];
  if (!userIds.length) return;
  const title = `Team sheet updated: ${team.team_name}`;
  const message = `${team.team_name} has uploaded a replacement FA registration sheet for the Grassroots Cup. The squad is ready for you to check again.`;
  const link = `/tournament-admin?tournament=${encodeURIComponent(ageGroup.tournament_id)}&team=${encodeURIComponent(teamId)}`;
  const rows = userIds.map(user_id => ({ user_id, title, message, type: "tournament_team_sheet", link }));
  const { data: notifications, error: insertError } = await admin.from("hub_notifications").insert(rows).select("id, user_id");
  if (insertError) throw new Error("Could not save organiser alerts");
  const work = [admin.functions.invoke("send-push-notification", {
    body: { userIds, title, message, link, tag: `team-sheet-${teamId}` },
  }).then(({ error }: any) => { if (error) throw new Error("Sheet push alert failed"); })];
  for (const notification of notifications || []) {
    work.push((async () => {
      const { data, error } = await admin.auth.admin.getUserById(notification.user_id);
      if (error) throw new Error("Could not load organiser email");
      if (!data?.user?.email) return;
      await sendEmail("admin-broadcast", data.user.email, {
        templateData: { title, message, actionUrl: `https://www.pa-fc.uk${link}`, ctaLabel: "Check amended team sheet" },
        idempotencyKey: `team-sheet-updated-${notification.id}`,
      });
    })());
  }
  const results = await Promise.allSettled(work);
  if (results.some(result => result.status === "rejected")) {
    console.error("Some team-sheet email or push alerts failed; in-app alerts are saved");
  }
}