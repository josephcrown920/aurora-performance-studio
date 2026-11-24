/** Auth events are newer than the initial session read, even when it resolves last. */
export function createAuthBootstrap(hasSession: boolean) {
  let active = true;
  let authEventSeen = false;
  return {
    timeoutMs: hasSession ? 15_000 : 8_000,
    acceptInitial: () => active && !authEventSeen,
    isActive: () => active,
    event: () => { if (active) authEventSeen = true; return active; },
    dispose: () => { active = false; },
  };
}