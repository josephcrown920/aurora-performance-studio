import { describe, expect, test } from "bun:test";
import { createAuthBootstrap } from "./auth-bootstrap";

describe("auth bootstrap", () => {
  test("returning sessions wait 15 seconds", () => {
    expect(createAuthBootstrap(true).timeoutMs).toBe(15_000);
  });
  test("fresh sessions wait 8 seconds", () => {
    expect(createAuthBootstrap(false).timeoutMs).toBe(8_000);
  });
  test("a sign-in event prevents a late empty session overwriting it", () => {
    const guard = createAuthBootstrap(false);
    expect(guard.acceptInitial()).toBe(true);
    expect(guard.event()).toBe(true);
    expect(guard.acceptInitial()).toBe(false);
  });
  test("a sign-out event prevents stale initial session restoration", () => {
    const guard = createAuthBootstrap(true);
    guard.event();
    expect(guard.acceptInitial()).toBe(false);
  });
  test("disposed hooks ignore events and late promises", () => {
    const guard = createAuthBootstrap(true);
    guard.dispose();
    expect(guard.event()).toBe(false);
    expect(guard.acceptInitial()).toBe(false);
    expect(guard.isActive()).toBe(false);
  });
});