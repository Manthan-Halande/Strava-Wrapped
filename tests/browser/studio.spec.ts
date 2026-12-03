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

test("credentials form saves locally without exposing secrets and preserves the OAuth hostname", async ({
  page,
  request,
}) => {
  // Run against a server with an isolated WRAPPED_DATA_DIR; never replace real user credentials.
  test.skip(
    !process.env.WRAPPED_TEST_ISOLATED,
    "Requires an isolated data directory",
  );
  const secret = "testsecret01234567890123456789012345678901";
  await page.goto("/");
  await page
    .getByRole("button", { name: "Connect Strava", exact: true })
    .click();
  await expect(page.getByRole("dialog")).not.toContainText(".env");
  await expect(page.getByLabel("Client ID", { exact: true })).toBeVisible();
  await expect(
    page.getByLabel("Client secret", { exact: true }),
  ).toHaveAttribute("type", "password");
  const rejected = await request.post("/api/config", {
    data: { clientId: "123456", secret },
    headers: { origin: "https://example.com" },
  });
  expect(rejected.status()).toBe(400);
  const invalid = await request.post("/api/config", {
    data: { clientId: "wrong", secret: "short" },
  });
  expect(invalid.status()).toBe(400);
  await page.getByLabel("Client ID", { exact: true }).fill("123456");
  await page.getByLabel("Client secret", { exact: true }).fill(secret);
  // Intercept only navigation to avoid contacting Strava during the test.
  await page.route("**/api/auth/connect", (route) =>
    route.fulfill({
      status: 200,
      contentType: "text/html",
      body: "Saved credentials; OAuth navigation reached.",
    }),
  );
  await page
    .getByRole("button", { name: "Save & connect Strava", exact: true })
    .click();
  await expect(page).toHaveURL(/api\/auth\/connect/);
  const status = await request.get("/api/status");
  const text = await status.text();
  expect(text).not.toContain(secret);
  expect(text).not.toContain("clientId");
  expect(JSON.parse(text).configured).toBe(true);
  for (const host of ["localhost", "127.0.0.1"]) {
    const response = await request.get(
      `http://${host}:${new URL(process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000").port}/api/auth/connect`,
      {
        maxRedirects: 0,
      },
    );
    expect(response.status()).toBe(307);
    const target = new URL(response.headers().location);
    expect(target.hostname).toBe("www.strava.com");
    expect(target.searchParams.get("client_id")).toBe("123456");
    expect(target.searchParams.get("redirect_uri")).toBe(
      `http://${host}:${new URL(process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000").port}/api/auth/callback`,
    );
    expect(target.searchParams.get("state")).toBeTruthy();
  }
});
