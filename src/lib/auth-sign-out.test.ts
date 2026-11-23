import { describe, expect, test } from "bun:test";
import { signOutAndClearSession } from "./auth-sign-out";

describe("signOutAndClearSession", () => {
  test("cancels protected reads and clears cached data before signing out and navigating", async () => {
    const steps: string[] = [];
    await signOutAndClearSession({
      cancelQueries: async () => { steps.push("cancel"); },
      clearQueries: () => { steps.push("clear"); },
      signOut: async () => { steps.push("signOut"); return { error: null }; },
      navigateToAuth: async () => { steps.push("auth"); },
    });
    expect(steps).toEqual(["cancel", "clear", "signOut", "auth"]);
  });

  test("reports a failed sign-out instead of pretending the session ended", async () => {
    let navigated = false;
    await expect(signOutAndClearSession({
      cancelQueries: async () => {},
      clearQueries: () => {},
      signOut: async () => ({ error: { message: "Session could not be ended" } }),
      navigateToAuth: async () => { navigated = true; },
    })).rejects.toThrow("Session could not be ended");
    expect(navigated).toBe(false);
  });
});