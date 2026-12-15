// © 2026 AO17 командасы. All Rights Reserved.
// «Барлық академиялар» каталогы (academies.html, tools/academy/registry.py, assets/js/academies.js) және мобильді төменгі мәзір.
// Тексереміз: каталогтағы академия саны басты беттегі санмен бірдей, әр карта бар бетке апарады, іздеу мен сүзгілер
// жұмыс істейді және мекенжайда сақталады, басты беттің «Қайдан бастаймын?» сілтемелері сүзгіні ашады, тар экранда төменгі мәзір бар.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { ROOT, blockFonts, collectErrors, addAxe } = require("../support/helpers");

test("каталог: барлық академия басты беттегідей, әр карта бар бетке апарады", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.goto("index.html");
  const homeCards = await page.locator(".ac-card .ac-name").count();   // басты беттің саны да осыдан (academies.home_marker)
  await page.goto("academies.html");
  const cards = page.locator(".acat-card");
  await expect(cards).toHaveCount(homeCards);
  await expect(page.locator("#acat-shown")).toHaveText(String(homeCards));
  const hrefs = await cards.evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  expect(new Set(hrefs).size).toBe(hrefs.length);
  for (const h of hrefs) expect(fs.existsSync(path.join(ROOT, h.endsWith("/") ? h + "index.html" : h)), h).toBe(true);
  for (const id of ["programming", "en", "math", "ai", "trading", "se", "is", "codeexam", "session"]) await expect(page.locator(`.acat-card[data-id="${id}"]`)).toHaveCount(1);
  await expect(page.locator('.nav a[href="academies.html"]')).toHaveClass(/active/);
  await expect(page.locator('.footer a[href="academies.html"]')).toHaveText("Барлық академиялар");
  expect(errs).toEqual([]);
});

test("каталог: іздеу, санат және «кімге арналған» сүзгісі, мекенжайда сақталады", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.goto("academies.html");
  const visible = page.locator(".acat-card:visible");
  await page.fill("#acat-q", "трейдинг");
  await expect(visible).toHaveCount(1);
  await expect(visible.first()).toHaveAttribute("data-id", "trading");
  await expect(page).toHaveURL(/q=%D1%82/);
  await page.fill("#acat-q", "жоқсөзqwerty");
  await expect(visible).toHaveCount(0);
  await expect(page.locator(".acat-empty")).toBeVisible();
  await page.locator("#acat-q").press("Escape");
  await expect(page.locator(".acat-empty")).toBeHidden();
  await page.click('.acat-chip[data-g="d8"]');
  await expect(visible).toHaveCount(3);
  await expect(page.locator('.acat-chip[data-g="d8"]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".acat-sec:visible")).toHaveCount(1);
  await page.click('.acat-chip[data-g=""]');
  await page.click('.acat-chip[data-for="s"]');
  const n = await visible.count();
  expect(n).toBeGreaterThan(3);
  expect(n).toBeLessThan(await page.locator(".acat-card").count());
  for (const f of await visible.evaluateAll((as) => as.map((a) => a.dataset.for))) expect(f).toContain("s");
  // сүзгі мекенжайда: қайта ашқанда сол күй
  await page.goto("academies.html?g=tech&for=c");
  await expect(page.locator('.acat-chip[data-g="tech"]')).toHaveClass(/on/);
  await expect(page.locator('.acat-chip[data-for="c"]')).toHaveClass(/on/);
  for (const g of await visible.evaluateAll((as) => as.map((a) => a.dataset.g))) expect(g).toBe("tech");
  // жарамсыз параметр елемейді
  await page.goto("academies.html?g=%3Cx%3E&for=zz");
  await expect(page.locator('.acat-chip[data-g=""]')).toHaveClass(/on/);
  await expect(visible).toHaveCount(await page.locator(".acat-card").count());
  await addAxe(page);
  const v = await page.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
    .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
  expect(v).toEqual([]);
  expect(errs).toEqual([]);
});

test("басты бет: «Академияны таңдау» мен «Қайдан бастаймын?» каталогқа сүзгімен апарады", async ({ page }) => {
  await blockFonts(page.context());
  await page.goto("index.html");
  await expect(page.locator('.st-acts a.btn.gold')).toHaveAttribute("href", "academies.html");
  const quick = page.locator(".st-start .st-quick a");
  await expect(quick).toHaveCount(4);
  await quick.nth(1).click();
  await expect(page).toHaveURL(/academies\.html\?for=u/);
  await expect(page.locator('.acat-chip[data-for="u"]')).toHaveAttribute("aria-pressed", "true");
  for (const f of await page.locator(".acat-card:visible").evaluateAll((as) => as.map((a) => a.dataset.for))) expect(f).toContain("u");
});

test.describe("мобильді төменгі мәзір", () => {
  test.use({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });
  test("тар экранда: төрт бөлім, белсендісі белгіленген, іздеуді ашады, мазмұнды жаппайды", async ({ page }) => {
    await blockFonts(page.context());
    const errs = collectErrors(page);
    await page.goto("academies.html");
    const bn = page.locator(".bnav");
    await expect(bn).toBeVisible();
    await expect(bn.locator("a, button")).toHaveCount(4);
    await expect(bn.locator('a[aria-current="page"]')).toHaveText("Академиялар");
    const pad = await page.evaluate(() => parseFloat(getComputedStyle(document.body).paddingBottom));
    const h = await bn.evaluate((e) => e.getBoundingClientRect().height);
    expect(pad).toBeGreaterThanOrEqual(h - 1);
    await bn.locator(".bnav-search").click();
    await expect(page.locator(".search-modal")).toHaveClass(/open/);
    await expect(page.locator(".search-modal input")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.locator(".search-modal")).not.toHaveClass(/open/);
    await bn.locator("a", { hasText: "Басты" }).click();
    await expect(page).toHaveURL(/(\/|index\.html)$/);
    expect(errs).toEqual([]);
  });
  test("кең экранда жоқ", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("academies.html");
    await expect(page.locator(".bnav")).toBeHidden();
  });
});
