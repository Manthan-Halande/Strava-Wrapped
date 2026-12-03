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
    page.getByRole("heading", { name: "Your Grind Mode." }),
  ).toBeVisible();
  await expect(page.locator(".card-tile")).toHaveCount(16);
  await expect(page.locator(".mini-card .story-card").first()).toBeVisible();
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
    `/tmp/your-grind-mode-card-${page.context().browser()?.browserType().name()}.png`,
  );
  const png = await import("node:fs/promises").then((fs) =>
    fs.readFile(
      `/tmp/your-grind-mode-card-${page.context().browser()?.browserType().name()}.png`,
    ),
  );
  expect(png.readUInt32BE(16)).toBe(1080);
  expect(png.readUInt32BE(20)).toBe(1920);
  await page.getByRole("button", { name: "Strength", exact: true }).click();
  await expect(page.locator(".card-tile")).toHaveCount(2);
  await page.getByRole("button", { name: "All cards", exact: true }).click();
  await page.screenshot({
    path: `/tmp/your-grind-mode-desktop-${page.context().browser()?.browserType().name()}.png`,
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: `/tmp/your-grind-mode-mobile-${page.context().browser()?.browserType().name()}.png`,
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
  for (const path of ["/pair", "/api/pair", "/api/device-access"])
    expect((await request.get(path)).status()).toBe(404);
  expect(
    (
      await request.get("/api/status", {
        headers: { host: "192.168.1.22:3001" },
      })
    ).status(),
  ).toBe(403);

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
  await expect(page.locator(".card-tile")).toHaveCount(16);
  await page
    .getByRole("button", { name: "Exclude YOUR GRIND MODE", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Preview THE RUNNING YEAR", exact: true })
    .click();
  for (let step = 0; step < 3; step++)
    await page
      .getByRole("button", { name: "Move card earlier", exact: true })
      .click();
  await page.reload();
  await expect(page.locator(".card-tile").first()).toContainText(
    "running year",
  );
  await expect(
    page.getByRole("button", {
      name: "Include YOUR GRIND MODE",
      exact: true,
    }),
  ).toBeVisible();
  let expectedFiles = 15;
  // Chromium covers the full deck. Keep Firefox's selected-ZIP case small on constrained hosts;
  // single-card export and all card layouts are independently exercised in that browser.
  if (page.context().browser()?.browserType().name() === "firefox") {
    const selected = page.locator(".card-tile .check-button.checked");
    while ((await selected.count()) > 2) await selected.last().click();
    expectedFiles = 2;
  }
  test.setTimeout(90000);
  const downloadPromise = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Export story deck", exact: true })
    .click();
  const download = await downloadPromise;
  await download.saveAs("/tmp/your-grind-mode-deck.zip");
  const { default: JSZip } = await import("jszip");
  const fs = await import("node:fs/promises");
  const zip = await JSZip.loadAsync(
    await fs.readFile("/tmp/your-grind-mode-deck.zip"),
  );
  const files = Object.keys(zip.files);
  expect(files).toHaveLength(expectedFiles);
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
  await page.getByLabel("Strava archive file").setInputFiles({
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
  await expect(page.locator(".card-tile")).toHaveCount(2);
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

test("new yearly cards, large collage and custom-card persistence and deletion", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".card-tile")).toHaveCount(16);
  await expect(page.locator(".mini-card .story-card").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const overlaps = await page
    .locator(".mini-card .story-card")
    .evaluateAll((cards) =>
      cards.flatMap((card) => {
        const footer = card
          .querySelector(".card-footer")!
          .getBoundingClientRect();
        const art = card.querySelector(
          ".card-rankings,.route-art,.card-chart,.heatmap,.strength-art,.sport-medallion,.route-grid",
        );
        if (!art) return [];
        const bottom = Math.max(
          art.getBoundingClientRect().bottom,
          ...Array.from(art.querySelectorAll("*")).map(
            (element) => element.getBoundingClientRect().bottom,
          ),
        );
        return bottom > footer.top + 1
          ? [
              {
                card: card.getAttribute("aria-label"),
                overlap: bottom - footer.top,
              },
            ]
          : [];
      }),
    );
  expect(overlaps).toEqual([]);

  await expect(
    page.getByRole("button", {
      name: "Preview YOUR MOST-DONE SPORT",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: "Preview YOUR TOP FIVE SPORTS",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: "Preview YOUR FIRST ACTIVITY THIS YEAR",
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("button", {
      name: "Preview THE SHAPE OF YOUR YEAR",
      exact: true,
    })
    .click();
  await expect(page.locator(".editor-card .route-grid svg")).toHaveCount(20);
  const collageBounds = await page
    .locator(".editor-card .route-grid")
    .boundingBox();
  const footerBounds = await page
    .locator(".editor-card .card-footer")
    .boundingBox();
  expect(collageBounds!.y + collageBounds!.height).toBeLessThanOrEqual(
    footerBounds!.y + 1,
  );
  await page
    .getByRole("button", { name: "Create custom card", exact: false })
    .click();
  await page
    .getByLabel("Custom card type", { exact: true })
    .selectOption("summary");
  await page
    .getByLabel("Custom card sport", { exact: true })
    .selectOption("Cycling");
  await page
    .getByLabel("Custom card metric", { exact: true })
    .selectOption("distance");
  await page
    .getByLabel("Custom card headline", { exact: true })
    .fill("My saddle year");
  await page
    .getByRole("button", { name: "Add to my deck", exact: true })
    .click();
  await expect(page.locator(".card-tile")).toHaveCount(1);
  await expect(page.locator(".editor-card h2")).toHaveText("My saddle year");
  await expect(page.locator(".editor-card .card-subtitle")).toHaveText(
    "Cycling",
  );
  const downloadPromise = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Download this card", exact: true })
    .click();
  expect((await downloadPromise).suggestedFilename()).toContain("custom-");
  await page.reload();
  await page.getByRole("button", { name: "Custom", exact: true }).click();
  await expect(page.locator(".card-tile")).toHaveCount(1);
  await page.locator(".tile-preview").click();
  await expect(page.locator(".editor-card h2")).toHaveText("My saddle year");
  await page.getByLabel("YOUR WRAPPED", { exact: true }).selectOption("2024");
  await expect(page.locator(".card-tile")).toHaveCount(0);
  await page.getByLabel("YOUR WRAPPED", { exact: true }).selectOption("2025");
  await expect(page.locator(".card-tile")).toHaveCount(1);
  await page.locator(".tile-preview").click();
  await page
    .getByRole("button", { name: "Delete custom card", exact: true })
    .click();
  await expect(page.locator(".card-tile")).toHaveCount(0);
  await page.getByRole("button", { name: "All cards", exact: true }).click();
  await expect(page.locator(".card-tile")).toHaveCount(16);
});

test("custom cards have no app limit and all saved definitions survive reload", async ({
  page,
}) => {
  const definitions = Array.from({ length: 9 }, (_, i) => ({
    id: `custom-unlimited-${i}`,
    template: "summary",
    sport: "all",
    metric: "count",
    title: `My grind ${i + 1}`,
  }));
  await page.addInitScript((value) => {
    if (!localStorage.getItem("yim-deck-demo-2025"))
      localStorage.setItem(
        "yim-deck-demo-2025",
        JSON.stringify({ customCards: value }),
      );
  }, definitions);
  await page.goto("/");
  await page.getByRole("button", { name: "Custom", exact: true }).click();
  await expect(page.locator(".card-tile")).toHaveCount(9);
  await page
    .getByRole("button", { name: "Create custom card", exact: false })
    .click();
  await expect(page.locator(".custom-builder")).not.toContainText(
    "limit reached",
  );
  await expect(
    page.getByRole("button", { name: "Add to my deck", exact: true }),
  ).toBeEnabled();
  await page
    .getByLabel("Custom card activity", { exact: true })
    .selectOption({ index: 1 });
  await page
    .getByLabel("Custom card headline", { exact: true })
    .fill("One more for fun");
  await page
    .getByRole("button", { name: "Add to my deck", exact: true })
    .click();
  await expect(page.locator(".card-tile")).toHaveCount(10);
  await page
    .getByRole("button", { name: "Create custom card", exact: false })
    .click();
  await page
    .getByLabel("Custom card headline", { exact: true })
    .fill("Another version, same activity");
  await page
    .getByRole("button", { name: "Add to my deck", exact: true })
    .click();
  await expect(page.locator(".card-tile")).toHaveCount(11);
  // Initialization only seeds empty storage, so reload must preserve every added card.
  const stored = await page.evaluate(
    () => JSON.parse(localStorage.getItem("yim-deck-demo-2025")!).customCards,
  );
  expect(stored).toHaveLength(11);
  await page.reload();
  await page.getByRole("button", { name: "Custom", exact: true }).click();
  await expect(page.locator(".card-tile")).toHaveCount(11);
});
test("beginner guide explains desktop launch and the two different ZIP files", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Help & setup", exact: true }).click();
  await expect(page.locator(".help-modal")).toBeVisible();
  await expect(page.locator(".help-modal")).toContainText(
    "Start Grind Mode.cmd",
  );
  await expect(page.locator(".help-modal")).toContainText(
    "Leave this Strava ZIP zipped",
  );
  await expect(page.locator(".help-modal")).not.toContainText("QR");
  await expect(page.locator(".help-modal")).toContainText("Downloads folder");
  await page.locator(".help-modal summary").last().focus();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", { name: "Close help", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.locator(".help-modal")).not.toBeVisible();
});
