// © 2026 AO17 командасы. All Rights Reserved.
// Ықшам басты бет (index.html #today, tools/home_hub.py, assets/js/home-hub.js) және одан көшкен бөлімдер.
// Тексереміз: басты бетте тек бренд, екі нұсқалы сәлем, бес жылдам кіру, «Менің оқуым» және «AO17 әлемі» бар;
// 35 академия, ұзақ тарих пен барлық статистика өз орнына көшті (каталог, «Платформа туралы», «AO17 әлемі», лекциялар,
// зертхана) және ешқайсысы жоғалмады; ескі index.html#… сілтемелері жаңа орнына апарады; телефонда бәрі бір экранда.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { ROOT, blockFonts, collectErrors, addAxe } = require("../support/helpers");

const exists = (href) => {
  const p = href.split("#")[0].split("?")[0];
  return fs.existsSync(path.join(ROOT, p.endsWith("/") ? p + "index.html" : p));
};
const axeOn = async (page, sel) => {
  await addAxe(page);
  return page.evaluate(async (sel) => (await axe.run(document.querySelector(sel), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
    .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`), sel);
};

test("жаңа қолданушы: ықшам басты бет - бренд, сәлем, бес жылдам кіру, «Менің оқуым», «AO17 әлемі»", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("index.html");
  const hub = page.locator("#today");
  expect(await page.evaluate(() => document.querySelector("header.topbar").nextElementSibling.id)).toBe("main");
  await expect(page.locator("main#main")).toHaveAttribute("data-state", "new");
  await expect(hub).toBeInViewport();
  // бренд: AO17 / АЛАШ БАСТАҒАН БІЛІМ ЖОЛЫ / Бір шаңырақ. 35 академия. Білім. Ғылым. Болашақ.
  await expect(hub.locator(".hh-hero .hh-bk")).toHaveText("AO17");
  await expect(hub.locator("h1.hh-h1")).toHaveText("Алаш бастаған білім жолы");
  expect(await hub.locator("h1.hh-h1").evaluate((e) => getComputedStyle(e).textTransform)).toBe("uppercase");
  await expect(hub.locator(".hh-hero .hh-bs")).toHaveText("Бір шаңырақ. 35 академия. Білім. Ғылым. Болашақ.");
  await expect(hub.locator(".hh-about")).toHaveAttribute("href", "platform.html");
  // жаңа қолданушының сәлемі мен екі батырмасы
  await expect(hub.locator(".hh-hi")).toHaveText("Қош келдің!");
  await expect(hub.locator(".hh-q")).toHaveText("Қандай бағытты үйренгің келеді?");
  const acts = hub.locator(".hh-for-new a");
  await expect(acts).toHaveText(["Бағытты таңдау", "Академияларды шолу"]);
  expect(await acts.evaluateAll((as) => as.map((a) => a.getAttribute("href")))).toEqual(["academies.html", "academies.html?g=all"]);
  await expect(hub.locator(".hh-for-back")).toBeHidden();
  await expect(hub.locator(".hh-bell")).toHaveAttribute("href", "student.html");
  // бес жылдам кіру
  const tiles = hub.locator(".hh-tiles a.hh-tile");
  await expect(tiles).toHaveText(["Каталог", "3D/8D", "Код", "Ойындар", "Комикс"]);
  const th = await tiles.evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  expect(th).toEqual(["academies.html", "lab.html#lh-d3", "playground.html", "games.html", "academy/comics.html"]);
  for (const h of th) expect(exists(h), h).toBe(true);
  // «Менің оқуым»: прогресс жоқ кезде «Жалғастыру» жасырын, «Қайдан бастаймын?» көрінеді
  await expect(hub.locator(".hh-learn h3")).toHaveText("Менің оқуым");
  await expect(hub.locator(".hh-resume")).toBeHidden();
  await expect(hub.locator(".my-courses")).toBeHidden();
  await expect(hub.locator(".st-start .st-quick a")).toHaveCount(4);
  // «AO17 әлемі»: AO17 CS мен AO17 Cinema
  const world = hub.locator(".hh-world .hh-wcard");
  await expect(world.locator(".hh-wname")).toHaveText(["AO17 CS", "AO17 Cinema"]);
  expect(await world.evaluateAll((as) => as.map((a) => a.getAttribute("href")))).toEqual(["world.html#ao17cs", "world.html#cinema"]);
  for (const src of await world.locator("img").evaluateAll((is) => is.map((i) => i.getAttribute("src")))) expect(exists(src), src).toBe(true);
  // басты бетте 35 академия, ұзақ тарих, барлық статистика мен құралдар жоқ
  for (const sel of [".ac-card", "#story", ".st-scene", "#teachers", ".hh-dir", ".hh-news", ".route", ".home-games", ".st-proof"]) await expect(page.locator(sel), sel).toHaveCount(0);
  expect(await page.locator("main#main > .hh-in > *").count()).toBe(5);
  expect(await axeOn(page, "#main")).toEqual([]);
  expect(errs).toEqual([]);
});

test("ештеңе жоғалмады: көшкен бөлімдер өз беттерінде", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  // «Платформа туралы»: Алаш оқиғасы, академиялар сахнасы, команда, мұғалімдер, курстар, бағыттар, жаңалықтар
  await page.goto("platform.html");
  await expect(page.locator("#pl-title")).toHaveText("Платформа туралы");
  for (const sel of ["#story", "#academies", "#scene-team", "#teachers", "#courses", ".st-proof"]) await expect(page.locator(sel), sel).toHaveCount(1);
  expect(await page.locator("#academies .ac-card .ac-name").count()).toBeGreaterThanOrEqual(35);
  const links = await page.locator(".pl-links a").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  for (const h of ["#story", "alash.html", "team.html", "partners.html", "metrics.html"]) expect(links).toContain(h);
  for (const h of links) expect(exists(h) || h.startsWith("#"), h).toBe(true);
  await expect(page.locator(".hh-plat .hh-dir")).toHaveCount(6);
  await expect(page.locator(".hh-plat .hh-card")).toHaveCount(6);
  const news = await page.locator(".hh-plat .hh-news:not(.hh-show)").evaluateAll((as) => as.map((a) => [a.getAttribute("href"), a.querySelector("time").getAttribute("datetime")]));
  expect(news.length).toBeGreaterThanOrEqual(4);
  for (const [h] of news) expect(exists(h), h).toBe(true);
  expect(news.map((n) => n[1])).toEqual(news.map((n) => n[1]).sort().reverse());
  await expect(page.locator('.bnav a[data-sec="home"]')).toHaveClass(/\bon\b/);   // «Платформа туралы» басты бет бөлімінде
  // «AO17 әлемі»: комикс пен фильмдер
  await page.goto("world.html");
  await expect(page.locator("h1#wld-title")).toHaveText("AO17 әлемі");
  await expect(page.locator("#ao17cs .csh-shelf a").first()).toBeVisible();
  const films = await page.locator("#cinema .hh-wgrid a.hh-wcard").evaluateAll((as) => as.map((a) => [a.getAttribute("href"), a.querySelector("img").getAttribute("src")]));
  expect(films.length).toBeGreaterThanOrEqual(10);
  for (const [h, img] of films) { expect(exists(h), h).toBe(true); expect(exists(img), img).toBe(true); }
  // CS50x лекциялары өз бетінде
  await page.goto("lectures.html");
  await expect(page.locator("h1")).toContainText("CS50x лекциялары");
  await expect(page.locator('.route[data-route="x"]')).toHaveCount(1);
  await expect(page.locator('.bnav a[data-sec="acad"]')).toHaveClass(/\bon\b/);
  // ойындар зертханада
  await page.goto("lab.html");
  await expect(page.locator(".home-games")).toHaveCount(1);
  expect(errs).toEqual([]);
});

test("ескі index.html#… сілтемелері жаңа орнына апарады", async ({ page }) => {
  await blockFonts(page.context());
  for (const [hash, url] of [
    ["academies", /academies\.html$/],
    ["tech-academies", /academies\.html\?g=tech$/],
    ["market-academies", /academies\.html\?g=money$/],
    ["story", /platform\.html#story$/],
    ["teachers", /platform\.html#teachers$/],
    ["ao17cs", /world\.html#ao17cs$/],
    ["weeks", /lectures\.html#main$/],
  ]) {
    await page.goto(`index.html#${hash}`);
    await expect(page, hash).toHaveURL(url);
  }
  await page.goto("index.html#main");
  await expect(page).toHaveURL(/index\.html#main$/);
});

test("бағыт карточкасы каталогты сол бағытпен ашады", async ({ page }) => {
  await blockFonts(page.context());
  await page.goto("platform.html");
  await page.locator('.hh-plat .hh-dir[href="academies.html?g=uni"]').click();
  await expect(page).toHaveURL(/academies\.html\?g=uni$/);
  await expect(page.locator('.acat-dir[data-g="uni"]')).toHaveAttribute("aria-current", "true");
  expect(await page.locator(".acat-card:visible").evaluateAll((as) => as.map((a) => a.dataset.id))).toEqual(["automation", "mobile", "qa", "codeexam", "session", "se", "is"]);
});

test("тұрақты оқушы: «Қайта қош келдің», соңғы сабақ, прогресс және «Жалғастыру»", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.goto("index.html");
  await page.evaluate(() => {
    localStorage.setItem("ao17:career", JSON.stringify({ lessons: { c01: { quiz: true, t: Date.now() }, c02: { ck: [1] } } }));
    localStorage.setItem("cs50kz:progress", JSON.stringify({ read: { "week-0": 1 }, quiz: {}, last: null, name: "Айгерім Серікқызы" }));
  });
  await page.reload();
  const hub = page.locator("#today");
  await expect(page.locator("main#main")).toHaveAttribute("data-state", "back");
  await expect(hub.locator(".hh-hi")).toHaveText("Қайта қош келдің, Айгерім!");
  await expect(hub.locator(".hh-q")).toHaveText("Бүгінгі оқуыңды жалғастыр.");
  await expect(hub.locator(".hh-for-new")).toBeHidden();
  await expect(hub.locator(".hh-for-back a")).toHaveText(["Соңғы сабақ", "Менің прогресім"]);
  await expect(hub.locator(".hh-for-back a").nth(1)).toHaveAttribute("href", "academy/study.html");
  await expect(hub.locator(".st-start")).toBeHidden();
  const r = hub.locator(".hh-resume");
  await expect(r).toBeVisible();
  await expect(r).toContainText("Басталған сабақ");
  await expect(r).toContainText("1 / 12 сабақ аяқталды");
  await expect(r.locator("a.hh-rgo")).toHaveAttribute("href", /academy\/career\/c02\.html$/);
  await expect(hub.locator(".hh-last")).toHaveAttribute("href", /academy\/career\/c02\.html$/);
  await expect(hub.locator(".my-courses .mc-card")).toHaveCount(1);   // CS50x: 1 лекция оқылды
  await expect(hub.locator(".my-courses .mc-btn")).toHaveAttribute("href", /lectures\/week-1\.html$/);
  await hub.locator(".hh-last").click();
  await expect(page).toHaveURL(/academy\/career\/c02\.html$/);
  expect(errs).toEqual([]);
});

test("тұрақты оқушы тек лекцияда: «Соңғы сабақ» сол лекцияға апарады, жаңа қолданушы атымен сәлемдеседі", async ({ page }) => {
  await blockFonts(page.context());
  await page.goto("index.html");
  await page.evaluate(() => localStorage.setItem("cs50kz:progress", JSON.stringify({ read: {}, quiz: {}, last: null, name: "Дана" })));
  await page.reload();
  await expect(page.locator(".hh-hi")).toHaveText("Қош келдің, Дана!");
  await expect(page.locator("main#main")).toHaveAttribute("data-state", "new");
  await page.evaluate(() => localStorage.setItem("cs50kz:last:python", JSON.stringify({ id: "week-3", title: "x", num: "3", y: 10 })));
  await page.reload();
  await expect(page.locator(".hh-hi")).toHaveText("Қайта қош келдің, Дана!");
  await expect(page.locator(".hh-last")).toHaveAttribute("href", /python\/lectures\/week-3\.html$/);
  expect(exists("python/lectures/week-3.html")).toBe(true);
});

test("телефон: бренд, сәлем, батырмалар мен жылдам кіру бірінші экранда, көлденең айналу жоқ", async ({ browser }) => {
  for (const theme of ["light", "dark"]) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: theme, hasTouch: true, isMobile: true });
    await blockFonts(ctx);
    const page = await ctx.newPage();
    const errs = collectErrors(page);
    await page.goto("index.html");
    const hub = page.locator("#today");
    for (const sel of [".hh-hero", ".hh-greet", ".hh-tiles"]) {
      const b = await hub.locator(sel).boundingBox();
      expect(b.y + b.height, `${sel} бірінші экранда (${theme})`).toBeLessThanOrEqual(844 - 64);
    }
    const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    expect(m.sw, theme).toBeLessThanOrEqual(m.cw);
    // экран шеті 16px
    expect((await hub.locator(".hh-hero").boundingBox()).x).toBe(16);
    expect(await hub.locator(".hh-tiles").evaluate((e) => getComputedStyle(e).gridTemplateColumns.split(" ").length)).toBe(3);
    for (const a of await hub.locator(".hh-for-new a").all()) expect((await a.boundingBox()).height).toBeGreaterThanOrEqual(48);
    for (const a of await hub.locator(".hh-bell, .hh-tile, .st-quick a, .hh-about").all()) {
      const b = await a.boundingBox();
      expect(Math.min(b.width, b.height)).toBeGreaterThanOrEqual(44);
    }
    expect(await axeOn(page, "#main")).toEqual([]);
    expect(errs).toEqual([]);
    await ctx.close();
  }
});

test("дизайн стандарты: батырма 48px, карта бұрышы 16px, бөлімдер арасы 24px (телефон)", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await blockFonts(ctx);
  const page = await ctx.newPage();
  for (const u of ["index.html", "academies.html", "lab.html", "lectures/week-0.html"]) {
    await page.goto(u);
    const s = await page.evaluate(() => {
      const r = getComputedStyle(document.documentElement);
      const b = [...document.querySelectorAll(".btn")].filter((e) => e.offsetParent && !e.closest(".ga-ctl, .ga-explain"));
      return { radius: r.getPropertyValue("--radius").trim(), gap: r.getPropertyValue("--gap").trim(), min: Math.min(...b.map((e) => e.getBoundingClientRect().height)), n: b.length };
    });
    expect(s.radius, u).toBe("16px");
    expect(s.gap, u).toBe("12px");
    if (s.n) expect(s.min, u).toBeGreaterThanOrEqual(48);
  }
  await page.goto("index.html");
  expect(await page.locator("#today").evaluate((e) => getComputedStyle(e).rowGap)).toBe("24px");
  await ctx.close();
});
