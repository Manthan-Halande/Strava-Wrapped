import { test, expect } from "@playwright/test";
import { zipFixture, csvFixture } from "../archive-fixtures";
test.beforeEach(async ({ page }) => {
  await page.route("**/api/status", (route) =>
    route.fulfill({ json: { archive: null } }),
  );
});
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
  expect(cardBox!.height).toBeCloseTo(box!.height, 0);
  const footer = await page
    .locator(".mini-card .card-signoff")
    .first()
    .boundingBox();
  expect(footer!.y + footer!.height).toBeLessThanOrEqual(box!.y + box!.height);
  const hierarchy = await page.locator(".editor-card").evaluate((node) => {
    const size = (selector: string) =>
      parseFloat(getComputedStyle(node.querySelector(selector)!).fontSize);
    return {
      headline: size("h2"),
      primary: size(".card-primary strong"),
      support: size(".card-stats strong"),
      color: getComputedStyle(node.querySelector(".card-stats strong")!).color,
    };
  });
  expect(hierarchy.primary).toBeGreaterThan(hierarchy.headline * 2);
  expect(hierarchy.support).toBeGreaterThan(hierarchy.headline);
  expect(hierarchy.color).toBe("rgb(251, 133, 74)");
  await page.getByLabel("YOUR HEADLINE").fill("Every mile.\nAll mine.");
  await expect(page.locator(".editor-card h2")).toContainText("Every mile.");
  await page.getByLabel("Hide my name").check();
  await expect(page.locator(".editor-card .card-signoff")).not.toContainText(
    "ALEX MORGAN",
  );
  await page
    .getByRole("button", { name: "View full card", exact: true })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Full card preview" }),
  ).toBeVisible();
  const previewFrame = await page
    .locator(".preview-dialog .card-preview-frame")
    .boundingBox();
  const previewCard = await page
    .locator(".preview-dialog .story-card")
    .boundingBox();
  expect(previewCard!.width).toBeCloseTo(previewFrame!.width, 0);
  expect(previewFrame!.y + previewFrame!.height).toBeLessThanOrEqual(
    page.viewportSize()!.height,
  );
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  const dl = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download this card" }).click();
  const download = await dl;
  await download.saveAs(
    `/tmp/year-in-motion-card-${page.context().browser()?.browserType().name()}.png`,
  );
  const png = await import("node:fs/promises").then((fs) =>
    fs.readFile(
      `/tmp/year-in-motion-card-${page.context().browser()?.browserType().name()}.png`,
    ),
  );
  expect(png.readUInt32BE(16)).toBe(1080);
  expect(png.readUInt32BE(20)).toBe(1920);
  await page.getByRole("button", { name: "Strength", exact: true }).click();
  await expect(page.locator(".card-tile")).toHaveCount(3);
  await page.getByRole("button", { name: "All cards", exact: true }).click();
  await page.screenshot({
    path: `/tmp/year-in-motion-desktop-${page.context().browser()?.browserType().name()}.png`,
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: `/tmp/year-in-motion-mobile-${page.context().browser()?.browserType().name()}.png`,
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
    .getByRole("button", { name: "Import Strava archive", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  const status = await request.get("/api/status");
  expect(status.ok()).toBe(true);
  const data = await status.json();
  expect(data).not.toHaveProperty("access_token");
  expect((await request.get("/api/activities?year=abc")).status()).toBe(400);
  const sync = await request.post("/api/import", {
    data: "not-a-zip",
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

test("archive picker imports ZIP summaries, descriptions and routes with no API connection", async ({
  page,
  request,
}) => {
  test.skip(
    !process.env.WRAPPED_TEST_ISOLATED,
    "Requires an isolated data directory",
  );
  await page.unroute("**/api/status");
  const remote: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).hostname.endsWith("strava.com"))
      remote.push(request.url());
  });
  await page.goto("/");
  await page.locator(".connection-button").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).not.toContainText("Client secret");
  await expect(dialog).not.toContainText(".env");
  await page.getByLabel("Name on your cards").fill("Test Athlete");
  await page.getByLabel("Time zone for your year").selectOption("UTC");
  await page
    .getByLabel("Strava archive file")
    .setInputFiles({
      name: "strava-export.zip",
      mimeType: "application/zip",
      buffer: await zipFixture(),
    });
  await dialog
    .getByRole("button", { name: "Import archive", exact: true })
    .click();
  await expect(dialog).not.toBeVisible({ timeout: 30000 });
  await expect(page.locator(".profile")).toContainText("Test Athlete");
  await expect(page.locator("#year")).toHaveValue("2025");
  await expect(page.locator(".data-banner")).toContainText("5 activities");
  await expect(page.locator(".archive-notes")).toBeVisible();
  await page.getByRole("button", { name: "Strength", exact: true }).click();
  await expect(page.locator(".card-tile")).toHaveCount(3);
  const response = await request.get("/api/activities?year=2025");
  const library = await response.json();
  expect(library.activities).toHaveLength(5);
  expect(library.archive.routeCount).toBe(3);
  expect(
    library.activities.find((a: { id: number }) => a.id === 103).description,
  ).toContain("80 kg x 8");
  await page.reload();
  await expect(page.locator(".profile")).toContainText("Test Athlete");
  const bad = await request.post("/api/import", {
    headers: { "x-archive-name": "bad.zip" },
    data: "not-a-zip",
  });
  expect(bad.status()).toBe(400);
  expect(
    (await (await request.get("/api/activities?year=2025")).json()).activities,
  ).toHaveLength(5);
  const repeated = await request.post("/api/import", {
    headers: { "x-archive-name": "strava-export.zip", "x-time-zone": "UTC" },
    data: await zipFixture(),
  });
  expect(repeated.ok()).toBe(true);
  expect((await repeated.json()).archive.activityCount).toBe(5);
  const csv = await request.post("/api/import", {
    headers: { "x-archive-name": "activities.csv", "x-time-zone": "UTC" },
    data: csvFixture(),
  });
  expect(csv.ok()).toBe(true);
  const result = await csv.json();
  expect(result.archive.routeCount).toBe(0);
  expect(
    result.archive.warnings.some((w: string) => w.includes("CSV-only")),
  ).toBe(true);
  expect(remote).toEqual([]);
});
