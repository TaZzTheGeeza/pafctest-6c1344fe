import { describe, expect, it } from "vitest";
import { registeredGuardianIds } from "./parentChildren";

describe("registeredGuardianIds", () => {
  it("recognises Jason's parent link after the registration is renamed Jayson", () => {
    const registrations = [{ child_name: "Jayson", guardian_id: "child-one" }];
    const guardians = [{ id: "child-one", player_name: "Jason" }];
    const linked = registeredGuardianIds(registrations);
    expect(guardians.filter((guardian) => !linked.has(guardian.id))).toEqual([]);
    expect(linked.has("child-one")).toBe(true);
  });

  it("does not hide a different sibling's link", () => {
    const linked = registeredGuardianIds([{ guardian_id: "child-one" }, { guardian_id: null }]);
    expect(linked.has("child-two")).toBe(false);
    expect(linked.size).toBe(1);
  });
});