import { expect, test } from "@playwright/test";
test("mastering submission requires a signed-in account", async ({ request }) => {
  const response = await request.post("/api/audio/master", { data: { inputUri: "https://example.com/track.wav" } });
  expect(response.status()).toBe(401);
});
test("private mastering status requires a signed-in account", async ({ request }) => {
  const response = await request.get("/api/audio/master/not-a-job/status");
  expect(response.status()).toBe(401);
});