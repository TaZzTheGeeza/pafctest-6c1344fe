import { describe, expect, it, vi } from "vitest";
import { notifySheetOrganisers } from "../../supabase/functions/tournament-team-sheet/notify-organisers";

function fixture(insertFails = false) {
  const insert = vi.fn(() => ({ select: async () => ({ data: [{ id: "notice-1", user_id: "ben" }], error: insertFails ? {} : null }) }));
  const invoke = vi.fn(async () => ({ error: null }));
  const send = vi.fn(async () => ({ sent: true }));
  const admin = {
    from: (table: string) => table === "tournament_teams"
      ? { select: () => ({ eq: () => ({ single: async () => ({ data: { team_name: "PAFC U9 GOLD", tournament_age_groups: { tournament_id: "cup-2027" } } }) }) }) }
      : table === "user_roles" ? { select: () => ({ eq: async () => ({ data: [{ user_id: "ben" }, { user_id: "ben" }] }) }) }
      : { insert },
    functions: { invoke },
    auth: { admin: { getUserById: async () => ({ data: { user: { email: "organiser@example.com" } } }) } },
  };
  return { admin, insert, invoke, send };
}

describe("replacement sheet organiser alerts", () => {
  it("alerts each admin once and links all channels to the amended team's squad check", async () => {
    const { admin, insert, invoke, send } = fixture();
    await notifySheetOrganisers(admin, "team-9", send);
    const link = "/tournament-admin?tournament=cup-2027&team=team-9";
    expect(insert).toHaveBeenCalledWith([expect.objectContaining({ user_id: "ben", title: "Team sheet updated: PAFC U9 GOLD", link })]);
    expect(invoke).toHaveBeenCalledWith("send-push-notification", { body: expect.objectContaining({ userIds: ["ben"], link }) });
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith("admin-broadcast", "organiser@example.com", expect.objectContaining({ templateData: expect.objectContaining({ actionUrl: `https://www.pa-fc.uk${link}` }), idempotencyKey: "team-sheet-updated-notice-1" }));
  });
  it("does not dispatch further alerts if saving the in-app alert fails", async () => {
    const { admin, invoke, send } = fixture(true);
    await expect(notifySheetOrganisers(admin, "team-9", send)).rejects.toThrow("Could not save organiser alerts");
    expect(invoke).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });
});