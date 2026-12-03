import { test, expect } from "@playwright/test";
import { zipFixture } from "../archive-fixtures";
const token = "synthetic-phone-pairing-token-12345678901234567890";
test("phone mode pairs via fragment, protects all library APIs, and exposes QR links only to paired devices", async ({
  page,
  request,
}) => {
  const denied = await request.get("/api/status");
  expect(denied.status()).toBe(401);
  expect((await request.get("/api/device-access")).status()).toBe(401);
  expect((await request.get("/api/activities?year=2025")).status()).toBe(401);
  expect((await request.post("/api/disconnect")).status()).toBe(401);
  const wrong = await request.post("/api/pair", { data: { token: "wrong" } });
  expect(wrong.status()).toBe(401);
  const malicious = await request.post("/api/pair", {
    data: { token },
    headers: { origin: "https://example.com" },
  });
  expect(malicious.status()).toBe(400);
  await page.goto(`/pair#${token}`);
  await expect(page).toHaveURL("/");
  await expect(
    page.getByRole("heading", { name: "Your Grind Mode." }),
  ).toBeVisible();
  expect(page.url()).not.toContain(token);
  const cookie = (await page.context().cookies()).find(
    (c) => c.name === "grind_device",
  );
  expect(cookie?.httpOnly).toBe(true);
  expect(cookie?.sameSite).toBe("Strict");
  await page.getByRole("button", { name: "Help & phone", exact: true }).click();
  await expect(
    page.getByAltText("Scan to pair your phone with Your Grind Mode"),
  ).toBeVisible();
  expect(await page.getByLabel("Phone pairing link").inputValue()).toContain(
    `/pair#${token}`,
  );
  const response = await page.request.get("/api/status");
  expect(response.ok()).toBe(true);
  expect(await response.text()).not.toContain(token);
  await page.getByRole("button", { name: "Close help", exact: true }).click();
  await page.locator(".connection-button").click();
  const dialog = page.getByRole("dialog");
  await page.getByLabel("Name on your cards").fill("Phone Athlete");
  await page.getByLabel("Time zone for your year").selectOption("UTC");
  await page
    .getByLabel("Strava archive file")
    .setInputFiles({
      name: "phone-strava.zip",
      mimeType: "application/zip",
      buffer: await zipFixture(),
    });
  await dialog
    .getByRole("button", { name: "Import archive", exact: true })
    .click();
  await expect(dialog).not.toBeVisible({ timeout: 30000 });
  await expect(page.locator(".data-banner")).toContainText("5 activities");
  // Browsers on HTTP Wi-Fi origins may not expose randomUUID; custom cards must still work.
  await page.evaluate(() => {
    Object.defineProperty(crypto, "randomUUID", {
      value: undefined,
      configurable: true,
    });
  });
  await page
    .getByRole("button", { name: "Create custom card", exact: false })
    .click();
  await page
    .getByRole("button", { name: "Add to my deck", exact: true })
    .click();
  await expect(page.locator(".card-tile")).toHaveCount(1);
  const download = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Download this card", exact: true })
    .click();
  expect((await download).suggestedFilename()).toMatch(
    /^your-grind-mode-.*\.png$/,
  );
});
