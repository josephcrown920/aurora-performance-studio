import { expect, test } from "@playwright/test";

function toneWav() {
  const rate = 22050;
  const buffer = Buffer.alloc(44 + rate * 2);
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(buffer.length - 8, 4);
  buffer.write("WAVEfmt ", 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(rate, 24);
  buffer.writeUInt32LE(rate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(rate * 2, 40);
  for (let i = 0; i < rate; i++) buffer.writeInt16LE(Math.round(1800 * Math.sin(2 * Math.PI * 440 * i / rate)), 44 + i * 2);
  return buffer;
}

test("PureMix rejects invalid input and keeps the selected original/processed source across edits", async ({ page }) => {
  await page.goto("/puremix");
  const upload = page.locator('input[type="file"]').first();
  await upload.setInputFiles({ name: "invalid.txt", mimeType: "text/plain", buffer: Buffer.from("not audio") });
  await expect(page.getByRole("alert")).toContainText("Choose a supported audio file.");
  await upload.setInputFiles({ name: "tone.wav", mimeType: "audio/wav", buffer: toneWav() });
  await page.getByRole("button", { name: "Mastering", exact: true }).click();
  await page.getByRole("button", { name: "Render Mastering Preview", exact: true }).click();
  await expect(page.getByRole("link", { name: "Export WAV preview" })).toBeVisible();
  await page.getByRole("button", { name: "Original", exact: true }).click();
  const original = await page.locator("audio").getAttribute("src");
  expect(original).toBeTruthy();
  await page.getByRole("button", { name: "Warm", exact: true }).click();
  await expect(page.locator("audio")).toHaveAttribute("src", original ?? "missing-original");
  await page.getByRole("button", { name: "Processed preview", exact: true }).click();
  const processed = await page.locator("audio").getAttribute("src");
  expect(processed).toBeTruthy();
  expect(processed).not.toBe(original);
  await page.getByRole("button", { name: "Neutral", exact: true }).click();
  await expect(page.locator("audio")).toHaveAttribute("src", processed ?? "missing-preview");
});

test("signed-in Soul upload navigation and missing-character recovery do not start training", async ({ browser }) => {
  const storageState = process.env["AURORA_REPAIR_STORAGE_STATE"];
  test.skip(!storageState, "Needs an existing signed-in browser state; this test never creates or trains characters.");
  if (!storageState) return;
  const context = await browser.newContext({ storageState, viewport: { width: 1280, height: 1800 } });
  try {
    const page = await context.newPage();
    await page.goto("http://localhost:8080/soul");
    const upload = page.getByRole("link", { name: "Upload photos", exact: true }).first();
    test.skip(await upload.count() === 0, "This account needs an existing pending Soul to exercise upload navigation.");
    await upload.click();
    await expect(page.getByText("Click to upload photos", { exact: true })).toBeVisible();
    await page.goto("http://localhost:8080/soul/train?soulId=00000000-0000-4000-8000-000000000001");
    await expect(page.getByRole("alert").filter({ hasText: "Soul not found" })).toBeVisible({ timeout: 30000 });
    await page.getByRole("link", { name: "Back to Soul Studio" }).click();
    await expect(upload).toBeVisible();
  } finally {
    await context.close();
  }
});