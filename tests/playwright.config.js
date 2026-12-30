// AO17 — браузерлік тесттер. Іске қосу: cd tests && npm ci && npx playwright test
const { defineConfig } = require("@playwright/test");

const PORT = process.env.PW_PORT || 4173;
// CI екі топты бөлек жүргізеді: pages - барлық бетті аралайтын екі ұзақ тест, rest - қалғаны. Айнымалы берілмесе, бәрі жүреді
const ALL_PAGES = /(^|[\\/])(a11y|robustness)\.spec\.js$/, PART = process.env.E2E_PART;

module.exports = defineConfig({
  testDir: "./e2e",
  ...(PART === "pages" ? { testMatch: ALL_PAGES } : PART === "rest" ? { testIgnore: ALL_PAGES } : {}),
  timeout: 90_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  retries: 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://127.0.0.1:${PORT}/`,
    trace: "retain-on-failure",
  },
  webServer: {
    command: `python3 -m http.server ${PORT} --bind 127.0.0.1 --directory ..`,
    url: `http://127.0.0.1:${PORT}/index.html`,
    reuseExistingServer: !process.env.CI,
    stdout: "ignore",
    stderr: "pipe",
  },
});
