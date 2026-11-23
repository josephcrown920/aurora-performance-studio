import { expect, test } from "@playwright/test";

test("signed-in Visual Studio keeps timed prompts and rejects invalid shot totals without paid calls", async ({ browser }) => {
  const storageState = process.env["AURORA_REPAIR_STORAGE_STATE"];
  test.skip(!storageState, "Requires a signed-in browser state. Never creates identities or runs providers.");
  if (!storageState) return;
  const context = await browser.newContext({ storageState, viewport: { width: 390, height: 844 } });
  try {
    const page = await context.newPage();
    await page.route("**/api/kie**", route => route.abort());
    await page.route("**/api/guy/**", route => route.abort());
    await page.goto("http://localhost:8080/visual-studio");
    await page.getByLabel("Project title").fill("No-cost Visual Studio check");
    await page.getByRole("tab", { name: "Video", exact: true }).click();
    await page.getByRole("button", { name: "Prompt Studio", exact: true }).click();
    await page.getByRole("tab", { name: "Multi-shot", exact: true }).click();
    await page.getByLabel("Shot 1 description").fill("A person walks across a garden");
    await page.getByLabel("Shot 1 seconds").fill("3");
    await page.getByRole("button", { name: "Use Prompt", exact: true }).click();
    await expect(page.getByRole("alert")).toContainText("Total duration must be");
    await page.getByLabel("Shot 1 seconds").fill("5");
    await page.getByRole("button", { name: "Use Prompt", exact: true }).click();
    await page.reload();
    await expect(page.getByLabel("Project title")).toHaveValue("No-cost Visual Studio check");
    await page.getByRole("button", { name: "Prompt Studio", exact: true }).click();
    await expect(page.getByLabel("Shot 1 description")).toHaveValue("A person walks across a garden");
    await expect(page.getByLabel("Shot 1 seconds")).toHaveValue("5");
  } finally { await context.close(); }
});