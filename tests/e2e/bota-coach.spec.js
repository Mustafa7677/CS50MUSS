// Бота тәлімгер (assets/js/ao-bota-coach.js): сынақ алаңындағы Python мен SQL қатесіне үш баспалдақты көмек.
const { test, expect } = require("@playwright/test");
const { routePyodide, blockFonts, collectErrors } = require("../support/helpers");

test.beforeEach(async ({ context }) => { await routePyodide(context); await blockFonts(context); });

test("сынақ алаңы: Python қатесінде Бота сұрақ қояды, сосын жол мен айнымалыларды көрсетеді @slow", async ({ page }) => {
  const errs = collectErrors(page);
  await page.goto("playground.html");
  await page.fill(".pg-editor", "count = 0\nfor ch in 'banana':\n    if ch == 'a':\n        cnt += 1\nprint(count)");
  await page.click(".pg-run");
  const bc = page.locator(".pg-output .bc");
  await expect(bc).toBeVisible({ timeout: 60_000 });
  await expect(bc).toHaveAttribute("data-coach", "NameError");
  await expect(bc.locator("[data-step]")).toHaveCount(1);
  await expect(bc.locator('[data-step="q"]')).toContainText("cnt");
  await expect(bc.locator('[data-step="q"]')).not.toContainText("count");
  await bc.locator("[data-more]").click();
  await expect(bc.locator('[data-step="look"]')).toContainText("count");
  await expect(bc.locator(".bc-vars")).toContainText("ch");
  const sel = await page.$eval(".pg-editor", (t) => t.value.slice(t.selectionStart, t.selectionEnd));
  expect(sel.trim()).toBe("cnt += 1");
  await bc.locator("[data-more]").click();
  await expect(bc.locator('[data-step="why"]')).toBeVisible();
  await expect(bc.locator("[data-more]")).toHaveCount(0);
  await bc.locator("[data-close]").click();
  await expect(bc).toHaveCount(0);
  expect(errs).toEqual([]);
});

test("сынақ алаңы: SQL-дағы қате кесте атауына ұқсас кестені ұсынады", async ({ page }) => {
  const errs = collectErrors(page);
  await page.goto("playground.html#sql");
  await page.selectOption(".pg-db", "shows");
  await page.fill(".pg-editor", "SELECT title FROM show LIMIT 3;");
  await page.click(".pg-run");
  const bc = page.locator(".pg-output .bc");
  await expect(bc).toBeVisible({ timeout: 30_000 });
  await bc.locator("[data-more]").click();
  await expect(bc.locator('[data-step="look"]')).toContainText("shows");
  expect(errs).toEqual([]);
});
