import { describe, test } from "node:test";
import { strict as assert } from "node:assert";
import { EDITOR_PROMPT, DIRECTOR_REPLY, isEditorPrompt, isDirectorReply } from "./editor-director-bridge";

describe("GUI editor director messages", () => {
  test("accepts beat and scene prompts", () => {
    for (const prompt of ["Beat sync: cut on the drill snare", "Scene: rain in Port Harcourt"]) {
      assert.equal(isEditorPrompt({ type: EDITOR_PROMPT, id: "shot-1", prompt }), true);
    }
  });
  test("rejects empty and malformed requests", () => {
    assert.equal(isEditorPrompt({ type: EDITOR_PROMPT, id: "1", prompt: " " }), false);
    assert.equal(isEditorPrompt({ type: "other", id: "1", prompt: "scene" }), false);
    assert.equal(isEditorPrompt({ type: EDITOR_PROMPT, id: "1", prompt: "x".repeat(20001) }), false);
  });
  test("accepts streamed and completed director replies", () => {
    assert.equal(isDirectorReply({ type: DIRECTOR_REPLY, id: "1", text: "Cut on", done: false }), true);
    assert.equal(isDirectorReply({ type: DIRECTOR_REPLY, id: "1", text: "Cut on the snare", done: true }), true);
    assert.equal(isDirectorReply({ type: DIRECTOR_REPLY, id: "1", text: 5, done: true }), false);
  });
});