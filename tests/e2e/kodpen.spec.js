// «Кодпен қазақша» (kodpen.html, assets/js/ao-kodpen.js): лекциядағы орысша аударма, сөздік, жаттығу.
const { test, expect } = require("@playwright/test");
const { blockFonts, collectErrors } = require("../support/helpers");

test.beforeEach(async ({ context }) => { await blockFonts(context); });

test("лекцияда RU батырмасы терминдерге орысша аударма қосады және өшіреді", async ({ page }) => {
  const errs = collectErrors(page);
  await page.goto("python/lectures/week-0.html");
  const chip = page.locator('[data-kp-lang="ru"]');
  await expect(chip).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator(".kp-t")).toHaveCount(0);
  await chip.click();
  await expect(page.locator(".kp-t").first()).toBeVisible();
  expect(await page.locator("pre .kp-t, code .kp-t, h1 .kp-t, a .kp-t").count()).toBe(0);
  await page.reload();
  await expect(page.locator(".kp-t").first()).toBeVisible();
  await expect(page.locator(".kp-ru").first()).toHaveAttribute("lang", "ru");
  await page.locator('[data-kp-lang="en"]').click();
  await expect(page.locator('[data-kp-lang="ru"]')).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator(".kp-ru").first()).toHaveAttribute("lang", "en");
  await page.locator('[data-kp-lang="en"]').click();
  await expect(page.locator(".kp-t")).toHaveCount(0);
  expect(errs).toEqual([]);
});

test("kodpen.html: сөздікте іздеу және жаттығудың бір сұрағы", async ({ page }) => {
  const errs = collectErrors(page);
  await page.goto("kodpen.html");
  await page.fill("[data-kp-search]", "переменная");
  await expect(page.locator("[data-kp-rows] tr").first()).toContainText("айнымалы");
  await page.click('[data-kp-start="en"]');
  await expect(page.locator(".kp-q b")).toHaveAttribute("lang", "en");
  await expect(page.locator(".kp-opt")).toHaveCount(4);
  await page.locator(".kp-opt").first().click();
  await expect(page.locator(".kp-fb")).not.toHaveText("");
  expect(errs).toEqual([]);
});
