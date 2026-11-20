import { expect, it } from "bun:test";
import { parseBrowserCommand } from "./cli-browser";
it("parses a real side-effect-free quote request", () => {
  expect(parseBrowserCommand("aurora estimate --kind video --seconds 5")).toEqual({ command: "estimate", kind: "video", seconds: "5", dryRun: false });
});
it("identifies a dry-run image request without executing generation", () => { expect(parseBrowserCommand('aurora generate --prompt "neon street" --dry-run').dryRun).toBe(true); });