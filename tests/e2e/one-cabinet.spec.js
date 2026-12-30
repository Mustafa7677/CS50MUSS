// Бір кабинет (assets/js/ao-next.js): төрт кабинет бетінде ортақ қойындылар және «Келесі қадам».
const { test, expect } = require("@playwright/test");
const { blockFonts, collectErrors } = require("../support/helpers");

test.beforeEach(async ({ context }) => { await blockFonts(context); });

test("кабинет беттері бір қойындылар қатарымен байланысқан, ағымдағы бет белгіленген", async ({ page }) => {
  const errs = collectErrors(page);
  for (const [url, name] of [["profile.html", "Менің кабинетім"], ["yurt.html", "Менің шаңырағым"], ["academy/study.html", "Менің оқуым"]]) {
    await page.goto(url);
    const tabs = page.locator(".nx-tabs a");
    await expect(tabs).toHaveCount(4);
    await expect(page.locator('.nx-tabs a[aria-current="page"]')).toHaveText(name);
  }
  expect(errs).toEqual([]);
});

test("жаңа оқушыға бір нақты бірінші сабақ, курсты бастаған оқушыға «Жалғастыру»", async ({ page }) => {
  await page.goto("profile.html");
  await expect(page.locator(".nx")).toHaveAttribute("data-ao-next-first", "start");
  // бос кабинетте бастау ұсынысы біреу ғана: «Менің академияларым» блогындағы сабақ, «Келесі қадам» оны қайталамайды
  await expect(page.locator(".nx")).toBeHidden();
  await expect(page.locator('.me-start a[href="academy/business/b01.html"]')).toBeVisible();
  await page.goto("yurt.html");
  await expect(page.locator(".nx")).toBeVisible();
  await expect(page.locator(".nx-main a")).toHaveAttribute("href", /academy\/business\/b01\.html$/);
  await page.goto("profile.html");
  // лекцияны ашып, әлі оқып бітірмеген оқушы да жаңа емес: кабинет сол лекцияға апарады
  await page.evaluate(() => localStorage.setItem("cs50kz:last:python", JSON.stringify({ id: "python:week-3", y: 40 })));
  await page.reload();
  await expect(page.locator(".nx")).toBeVisible();
  await expect(page.locator(".nx-main a")).toHaveAttribute("href", /python\/lectures\/week-3\.html$/);
  await page.evaluate(() => localStorage.removeItem("cs50kz:last:python"));
  await page.evaluate(() => localStorage.setItem("cs50kz:progress", JSON.stringify({ read: { "week-0": true }, quiz: {}, tasks: {} })));
  await page.reload();
  await expect(page.locator(".nx")).toHaveAttribute("data-ao-next-first", "continue");
  await expect(page.locator(".nx")).toBeVisible();
  await expect(page.locator(".nx-main a")).toHaveAttribute("href", /lectures\/week-1\.html$/);
});
