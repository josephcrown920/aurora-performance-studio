import assert from "node:assert/strict";
import { test } from "node:test";
import { isAllowedKieModel, KIE_MOTION_MODEL, KIE_LIPSYNC_MODEL } from "./kie-models";

test("motion tests are restricted to cheap Kling 2.6", () => {
  assert.equal(KIE_MOTION_MODEL, "kling-2.6/motion-control");
  assert.equal(isAllowedKieModel(KIE_MOTION_MODEL), true);
  assert.equal(isAllowedKieModel("kling-3.0/motion-control"), false);
});
test("lip sync uses OmniHuman 2.0 rather than an expensive alternative", () => {
  assert.equal(KIE_LIPSYNC_MODEL, "omnihuman-2-0");
  assert.equal(isAllowedKieModel(KIE_LIPSYNC_MODEL), true);
});
test("only explicitly routed Seedance, Kling and MAGI Kie endpoints pass the allowlist", () => {
  assert.equal(isAllowedKieModel("bytedance/seedance-2-mini"), true);
  assert.equal(isAllowedKieModel("bytedance/seedance-2-5"), true);
  assert.equal(isAllowedKieModel("kling-4.0/reference-to-video"), true);
  assert.equal(isAllowedKieModel("magi-2/reference-to-video"), true);
  assert.equal(isAllowedKieModel("seedance/2.0"), false);
  assert.equal(isAllowedKieModel("seedream/4.5"), false);
});
