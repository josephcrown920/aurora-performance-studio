import { describe, expect, it } from "bun:test";
import { deliverLandingContact, landingContactSchema } from "./landing-contact";

const valid = { name: "NBA Josh", email: "creator@example.com", message: "Help me plan a music video." };

describe("landing contact validation and delivery", () => {
  it("rejects blank names before delivery", async () => {
    let calls = 0;
    await expect(deliverLandingContact({ ...valid, name: "   " }, async () => { calls++; return { ok: true }; })).rejects.toThrow();
    expect(calls).toBe(0);
  });
  it("rejects invalid email addresses", () => {
    expect(landingContactSchema.safeParse({ ...valid, email: "not-an-email" }).success).toBe(false);
  });
  it("rejects a short message after trimming", () => {
    expect(landingContactSchema.safeParse({ ...valid, message: "  short  " }).success).toBe(false);
  });
  it("enforces the existing field limits", () => {
    expect(landingContactSchema.safeParse({ ...valid, name: "a".repeat(121) }).success).toBe(false);
    expect(landingContactSchema.safeParse({ ...valid, email: `${"a".repeat(244)}@example.com` }).success).toBe(false);
    expect(landingContactSchema.safeParse({ ...valid, message: "a".repeat(2001) }).success).toBe(false);
    expect(landingContactSchema.safeParse({ ...valid, name: "a".repeat(120), message: "a".repeat(2000) }).success).toBe(true);
  });
  it("delivers trimmed inputs only to the existing general-contact action", async () => {
    const received: unknown[] = [];
    await deliverLandingContact({ name: ` ${valid.name} `, email: ` ${valid.email} `, message: ` ${valid.message} ` }, async data => {
      received.push(data);
      return { ok: true };
    });
    expect(received).toEqual([{ ...valid, topic: "general" }]);
  });
  it("does not confirm an empty or unconfirmed response", async () => {
    for (const result of [undefined, null, {}, { ok: false }]) {
      await expect(deliverLandingContact(valid, async () => result)).rejects.toThrow("not confirmed");
    }
  });
  it("propagates real delivery failure instead of claiming success", async () => {
    await expect(deliverLandingContact(valid, async () => { throw new Error("Contact inbox unavailable"); })).rejects.toThrow("Contact inbox unavailable");
  });
});