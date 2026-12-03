import { test, expect } from "@playwright/test";
test("demo cards, editing, privacy, filtering and full-resolution export", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Your year. In motion." }),
  ).toBeVisible();
  await expect(page.locator(".card-tile")).toHaveCount(15);
  const box = await page.locator(".mini-card").first().boundingBox();
  const cardBox = await page
    .locator(".mini-card .story-card")
    .first()
    .boundingBox();
  expect(cardBox!.width).toBeCloseTo(box!.width, 0);
  await page.getByLabel("YOUR HEADLINE").fill("Every mile.\nAll mine.");
  await expect(page.locator(".editor-card h2")).toContainText("Every mile.");
  await page.getByLabel("Hide my name").check();
  await expect(page.locator(".editor-card .card-signoff")).not.toContainText(
    "ALEX MORGAN",
  );
  const dl = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download this card" }).click();
  const download = await dl;
  await download.saveAs("/tmp/year-in-motion-card.png");
  const png = await import("node:fs/promises").then((fs) =>
    fs.readFile("/tmp/year-in-motion-card.png"),
  );
  expect(png.readUInt32BE(16)).toBe(1080);
  expect(png.readUInt32BE(20)).toBe(1920);
  await page.getByRole("button", { name: "Strength", exact: true }).click();
  await expect(page.locator(".card-tile")).toHaveCount(3);
  await page.getByRole("button", { name: "All cards", exact: true }).click();
  await page.screenshot({
    path: "/tmp/year-in-motion-desktop.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: "/tmp/year-in-motion-mobile.png",
    fullPage: true,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect(errors).toEqual([]);
});
test("connection guide and local API validation", async ({ page, request }) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Connect Strava", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  const status = await request.get("/api/status");
  expect(status.ok()).toBe(true);
  const data = await status.json();
  expect(data).not.toHaveProperty("access_token");
  expect((await request.get("/api/activities?year=abc")).status()).toBe(400);
  const sync = await request.post("/api/sync", {
    data: { year: 2025 },
    headers: { origin: "https://example.com" },
  });
  expect(sync.status()).toBe(400);
});

test("selection and order persist; selected deck exports as a ZIP", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".card-tile")).toHaveCount(15);
  await page
    .getByRole("button", { name: "Exclude YOUR YEAR IN MOTION", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Preview THE RUNNING YEAR", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Move card earlier", exact: true })
    .click();
  await page.reload();
  await expect(page.locator(".card-tile").first()).toContainText(
    "running year",
  );
  await expect(
    page.getByRole("button", {
      name: "Include YOUR YEAR IN MOTION",
      exact: true,
    }),
  ).toBeVisible();
  const downloadPromise = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Export story deck", exact: true })
    .click();
  const download = await downloadPromise;
  await download.saveAs("/tmp/year-in-motion-deck.zip");
  const { default: JSZip } = await import("jszip");
  const fs = await import("node:fs/promises");
  const zip = await JSZip.loadAsync(
    await fs.readFile("/tmp/year-in-motion-deck.zip"),
  );
  const files = Object.keys(zip.files);
  expect(files).toHaveLength(14);
  expect(files[0]).toBe("01-running.png");
});
