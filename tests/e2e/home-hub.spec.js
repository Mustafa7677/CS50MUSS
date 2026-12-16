// © 2026 AO17 командасы. All Rights Reserved.
// Басты беттің күнделікті оқу орталығы (index.html #today, tools/home_hub.py, assets/js/home-hub.js).
// Тексереміз: бет осы блоктан басталады (оқиға астында), бағыттар каталогтың сүзгісін ашады, әр карта мен жаңалық бар бетке
// апарады, «Жалғастыру» тек нақты прогресте көрінеді және дұрыс сабаққа апарады, телефонда көлденең айналу жоқ.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { ROOT, blockFonts, collectErrors, addAxe } = require("../support/helpers");

const exists = (href) => {
  const p = href.split("#")[0].split("?")[0];
  return fs.existsSync(path.join(ROOT, p.endsWith("/") ? p + "index.html" : p));
};

test("басты бет оқу орталығынан басталады: сәлем, баннер, қайдан бастау, бағыттар, академиялар, комикс, жаңалықтар", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("index.html");
  const hub = page.locator("#today");
  // шапкадан кейінгі бірінші бөлім және оқиғадан (#story) бұрын
  expect(await page.evaluate(() => document.querySelector("header.topbar").nextElementSibling.id)).toBe("today");
  expect(await page.evaluate(() => !!(document.getElementById("today").compareDocumentPosition(document.getElementById("story")) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  await expect(hub).toBeInViewport();
  await expect(hub.locator("h2#hh-title")).toContainText("Бүгін немен айналысамыз?");
  await expect(hub.locator(".hh-bell")).toHaveAttribute("href", "student.html");
  await expect(hub.locator(".hh-brand")).toHaveAttribute("href", "#story");
  await expect(hub.locator(".hh-brand")).toContainText(`${await page.locator(".ac-card").count()} академия`);
  await expect(hub.locator(".ac-card")).toHaveCount(0);   // барлық 34 академия мұнда емес, каталогта
  // «Жалғастыру» мен курстар тек прогресс болса
  await expect(hub.locator(".hh-resume")).toBeHidden();
  await expect(hub.locator(".my-courses")).toBeHidden();
  await expect(hub.locator(".st-start .st-quick a")).toHaveCount(4);
  // алты бағыт - каталогтың бағыттары
  const dirs = hub.locator(".hh-dir");
  expect(await dirs.evaluateAll((as) => as.map((a) => a.getAttribute("href")))).toEqual(
    ["edu", "tech", "prof", "uni", "future", "money"].map((g) => `academies.html?g=${g}`));
  // ұсынылатын академиялар мен жаңалықтар: бар бетке апарады, суреттері бар
  const recs = await hub.locator(".hh-card").evaluateAll((as) => as.map((a) => [a.getAttribute("href"), a.querySelector("img").getAttribute("src")]));
  expect(recs.length).toBe(6);
  for (const [h, img] of recs) { expect(exists(h), h).toBe(true); expect(exists(img), img).toBe(true); }
  const news = await hub.locator(".hh-news:not(.hh-show)").evaluateAll((as) => as.map((a) => [a.getAttribute("href"), a.querySelector("time").getAttribute("datetime")]));
  expect(news.length).toBeGreaterThanOrEqual(4);
  for (const [h] of news) expect(exists(h), h).toBe(true);
  const dates = news.map((n) => n[1]);
  expect(dates).toEqual([...dates].sort().reverse());   // жаңасы бірінші
  for (const h of await hub.locator(".hh-show").evaluateAll((as) => as.map((a) => a.getAttribute("href")))) expect(exists(h), h).toBe(true);
  await expect(hub.locator('.hh-comic[href="academy/course.html"]')).toHaveCount(1);
  // оқиға сақталды: «АЛАШ 1917» 1-сахнасы мен академиялар оның астында
  await expect(page.locator(".st-s1 h1")).toContainText("академия");
  await addAxe(page);
  const v = await page.evaluate(async () => (await axe.run(document.getElementById("today"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
    .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
  expect(v).toEqual([]);
  expect(errs).toEqual([]);
});

test("бағыт карточкасы каталогты сол бағытпен ашады", async ({ page }) => {
  await blockFonts(page.context());
  await page.goto("index.html");
  await page.locator('#today .hh-dir[href="academies.html?g=uni"]').click();
  await expect(page).toHaveURL(/academies\.html\?g=uni$/);
  await expect(page.locator('.acat-dir[data-g="uni"]')).toHaveAttribute("aria-current", "true");
  expect(await page.locator(".acat-card:visible").evaluateAll((as) => as.map((a) => a.dataset.id))).toEqual(["automation", "mobile", "qa", "codeexam", "session", "se", "is"]);
});

test("«Жалғастыру»: академиядағы нақты прогресс, курстар және атымен сәлемдесу", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.goto("index.html");
  await page.evaluate(() => {
    localStorage.setItem("ao17:career", JSON.stringify({ lessons: { c01: { quiz: true, t: Date.now() }, c02: { ck: [1] } } }));
    localStorage.setItem("cs50kz:progress", JSON.stringify({ read: { "week-0": 1 }, quiz: {}, last: null, name: "Айгерім Серікқызы" }));
  });
  await page.reload();
  const hub = page.locator("#today");
  await expect(hub.locator(".hh-hi")).toHaveText("Сәлем, Айгерім!");
  const r = hub.locator(".hh-resume");
  await expect(r).toBeVisible();
  await expect(r).toContainText("Басталған сабақ");
  await expect(r).toContainText("1 / 12 сабақ аяқталды");
  await expect(r.locator("a.hh-rgo")).toHaveAttribute("href", /academy\/career\/c02\.html$/);
  await expect(hub.locator(".my-courses .mc-card")).toHaveCount(1);   // CS50x: 1 лекция оқылды
  await expect(hub.locator(".my-courses .mc-btn")).toHaveAttribute("href", /lectures\/week-1\.html$/);
  await r.locator("a.hh-rgo").click();
  await expect(page).toHaveURL(/academy\/career\/c02\.html$/);
  expect(errs).toEqual([]);
});

test("телефон: оқу орталығы бірінші экранда, көлденең айналу жоқ, карталар қатары өз ішінде айналады", async ({ browser }) => {
  for (const theme of ["light", "dark"]) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: theme, hasTouch: true, isMobile: true });
    await blockFonts(ctx);
    const page = await ctx.newPage();
    const errs = collectErrors(page);
    await page.goto("index.html");
    const hub = page.locator("#today");
    for (const sel of [".hh-head h2", ".hh-brand", ".st-start"]) {
      const b = await hub.locator(sel).boundingBox();
      expect(b.y + b.height, `${sel} бірінші экранда (${theme})`).toBeLessThanOrEqual(844 - 64);
    }
    const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    expect(m.sw, theme).toBeLessThanOrEqual(m.cw);
    const row = await hub.locator(".hh-recs").evaluate((e) => ({ sw: e.scrollWidth, cw: e.clientWidth, ox: getComputedStyle(e).overflowX }));
    expect(row.ox).toBe("auto");
    expect(row.sw).toBeGreaterThan(row.cw);
    const dirW = await hub.locator(".hh-dirs").evaluate((e) => getComputedStyle(e).gridTemplateColumns.split(" ").length);
    expect(dirW).toBe(2);
    for (const a of await hub.locator(".hh-bell, .st-quick a").all()) {
      const b = await a.boundingBox();
      expect(Math.min(b.width, b.height)).toBeGreaterThanOrEqual(44);
    }
    expect(errs).toEqual([]);
    await ctx.close();
  }
});
