import { test } from "node:test";
import { strict as assert } from "node:assert";
import { directorEdits } from "./director-edits";
const parse = (actions: unknown[]) => directorEdits('```json\n' + JSON.stringify({ actions }) + '\n```', [{ id: "clip1", dur: 4 }], [{ id: "asset1", dur: 6 }], ["none"]);
test("accepts editor operations only for existing media and clips", () => {
  assert.equal(parse([{ op: "trim", clipId: "clip1", dur: 2 }]).length, 1);
  assert.equal(parse([{ type: "trim", clipId: "clip1", dur: 2 }]).length, 1);
  assert.equal(parse([{ op: "remove", clipId: "unknown" }]).length, 0);
  assert.equal(parse([{ op: "add", assetId: "unknown", track: "V1", start: 0, dur: 2 }]).length, 0);
});
test("rejects out-of-range edits and unknown effects", () => {
  assert.equal(parse([{ op: "split", clipId: "clip1", at: 5 }]).length, 0);
  assert.equal(parse([{ op: "set", clipId: "clip1", speed: 3 }]).length, 0);
  assert.equal(parse([{ op: "set", clipId: "clip1", filter: "unknown" }]).length, 0);
});