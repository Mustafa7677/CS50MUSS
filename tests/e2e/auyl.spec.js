// Ауыл режимі (auyl.html, assets/js/ao-auyl.js): мұғалім тапсырманы QR-кодпен береді, оқушының құрылғысына жазылады.
const { test, expect } = require("@playwright/test");
const { blockFonts, collectErrors } = require("../support/helpers");

test.beforeEach(async ({ context }) => { await blockFonts(context); });

test("мұғалім тапсырма QR-кодын жасайды, оқушы сілтемемен қабылдайды және орындалуын көреді", async ({ page }) => {
  const errs = collectErrors(page);
  await page.goto("auyl.html");
  await page.fill('[data-au-form] [name="t"]', "Циклдер");
  await page.fill('[data-au-form] [name="c"]', "9 Ә");
  await page.selectOption("[data-au-course]", "x");
  await page.check('[data-au-items] input[value="x:week-1"]');
  await page.check('[data-au-items] input[value="x:week-2"]');
  await page.click('[data-au-form] button[type="submit"]');
  await expect(page.locator(".au-qrimg svg")).toBeVisible();
  const link = await page.inputValue(".au-link");
  expect(link).toMatch(/index\.html#task=KZT1\./);

  await page.evaluate(() => localStorage.setItem("cs50kz:progress", JSON.stringify({ read: { "week-1": true }, quiz: {} })));
  await page.goto(link.replace(/^.*index\.html/, "index.html"));
  await expect.poll(() => page.evaluate(() => (JSON.parse(localStorage.getItem("ao17:auyl:tasks") || "[]")).length)).toBe(1);
  expect(page.url()).not.toContain("task=");
  await page.goto("auyl.html#my");
  const task = page.locator(".au-task");
  await expect(task).toContainText("Циклдер");
  await expect(task.locator(".au-progress")).toContainText("1/2");
  expect(errs).toEqual([]);
});

test("жарамсыз тапсырма коды сақталмайды", async ({ page }) => {
  await page.goto("index.html#task=KZT1.bm90LWpzb24");
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => localStorage.getItem("ao17:auyl:tasks"))).toBeNull();
});
