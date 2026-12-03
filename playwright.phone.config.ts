import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/phone",
  workers: 1,
  use: { baseURL: process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3002" },
  projects: [
    {
      name: "mobile-chromium",
      use: {
        browserName: "chromium",
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
    { name: "firefox", use: { browserName: "firefox" } },
  ],
});
