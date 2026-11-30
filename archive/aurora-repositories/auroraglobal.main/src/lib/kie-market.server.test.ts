import { afterEach, describe, expect, it, mock } from "bun:test";
import { createKieTask, getKieTask, kieResultUrls, omnihumanInput } from "./kie-market.server";

const originalFetch = globalThis.fetch;
const originalKey = process.env.KIE_API_KEY;
const originalPaid = process.env.KIE_ENABLE_PAID_TESTS;
afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalKey === undefined) delete process.env.KIE_API_KEY;
  else process.env.KIE_API_KEY = originalKey;
  if (originalPaid === undefined) delete process.env.KIE_ENABLE_PAID_TESTS;
  else process.env.KIE_ENABLE_PAID_TESTS = originalPaid;
});

describe("Kie Market client — no paid calls", () => {
  it("builds the documented OmniHuman 2.0 payload", () => {
    expect(omnihumanInput("https://example.com/person.png", "https://example.com/voice.wav")).toMatchObject({
      model: "omnihuman-2-0",
      input: { image_urls: ["https://example.com/person.png"], audio_url: "https://example.com/voice.wav" },
    });
  });
  it("rejects unsafe URL schemes", () => {
    expect(() => omnihumanInput("file:///etc/passwd", "https://example.com/a.wav")).toThrow();
  });
  it("extracts completed media URLs", () => {
    expect(kieResultUrls({ taskId: "test", state: "success", resultJson: '{"resultUrls":["https://example.com/out.mp4"]}' }))
      .toEqual(["https://example.com/out.mp4"]);
    expect(kieResultUrls({ taskId: "test", state: "generating" })).toEqual([]);
    expect(kieResultUrls({ taskId: "test", state: "success", resultJson: "invalid" })).toEqual([]);
  });
  it("blocks paid generation by default without calling fetch", async () => {
    process.env.KIE_API_KEY = "test-only";
    process.env.KIE_ENABLE_PAID_TESTS = "false";
    const fakeFetch = mock(async () => { throw new Error("fetch must not run"); });
    globalThis.fetch = fakeFetch as unknown as typeof fetch;
    await expect(createKieTask({ model: "omnihuman-2-0", input: {} }, { allowPaid: true }))
      .rejects.toThrow("disabled");
    expect(fakeFetch).not.toHaveBeenCalled();
  });
  it("handles Kie application errors inside HTTP 200", async () => {
    process.env.KIE_API_KEY = "test-only";
    globalThis.fetch = mock(async () => ({
      ok: true, status: 200, json: async () => ({ code: 401, msg: "invalid key" }),
    })) as unknown as typeof fetch;
    await expect(getKieTask("task_123")).rejects.toThrow("Kie API error 401");
  });
  it("calls the documented status endpoint", async () => {
    process.env.KIE_API_KEY = "test-only";
    const fakeFetch = mock(async () => ({
      ok: true, status: 200, json: async () => ({ code: 200, data: { taskId: "task_123", state: "success" } }),
    }));
    globalThis.fetch = fakeFetch as unknown as typeof fetch;
    expect((await getKieTask("task_123")).state).toBe("success");
    expect(fakeFetch.mock.calls[0][0]).toContain("/api/v1/jobs/recordInfo?taskId=task_123");
  });
});
