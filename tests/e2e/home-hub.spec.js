// © 2026 AO17 командасы. All Rights Reserved.
// Басты бет (index.html, tools/home_hub.py, assets/js/home-hub.js, assets/css/ao-wings-home.css) және одан көшкен бөлімдер.
// Тексереміз: бірінші экранда «Бір сабақ - сегіз қанат», іздеу, бірінші сабақ және киіз үй; киіз үй мен сегіз қойынды бірге жүреді,
// әр қойындыда business/b01 сабағының нақты бөлігі мен сол сабаққа апаратын зәкір бар; 35 академия алты бағытта; прогрессі бар
// оқушыға «Жалғастыру» жолағы; бетті ашу мен үлгіні қолдану прогрес жазбайды; JavaScript-сіз де бәрі оқылады.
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

const WINGS = ["r", "f", "a", "c", "t", "s", "g", "k"];
const NAMES = ["Оқу", "Көру", "Тыңдау", "Комикс", "Құрал", "Жағдаят", "Ойын", "Карточка"];
const ANCHOR = { r: "s1", f: "wp-f", a: "wp-a", c: "wp-c", t: "tool", s: "wp-s", g: "wp-g", k: "wp-k" };

test("жаңа қолданушы: ұран, іздеу, бірінші сабақ, киіз үй, 35 академия алты бағытта", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("index.html");
  const hub = page.locator("#today");
  expect(await page.evaluate(() => document.querySelector("header.topbar").nextElementSibling.id)).toBe("main");
  await expect(page.locator("main#main")).toHaveAttribute("data-state", "new");
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator("h1")).toHaveText("Бір сабақ - сегіз қанат");
  await expect(hub.locator(".hw-k")).toHaveText("AO17 · Алаш бастаған білім жолы");
  await expect(hub.locator(".hw-s")).toContainText("35 академия қазақ тілінде");
  const main = hub.locator("[data-main]");
  await expect(main).toHaveText("Бірінші сабақты бастау");
  await expect(main).toHaveAttribute("href", "academy/business/b01.html");
  await expect(hub.locator(".hw-ghost")).toHaveAttribute("href", "academies.html");
  // мақсат бойынша алты нақты жол; сабағы жабық бөлім белгіленген, ашық сабақта белгі жоқ; уәде шындыққа сай
  expect(await hub.locator(".hw-goals a").evaluateAll((as) => as.map((a) => [a.getAttribute("href"), !!a.querySelector(".hw-lock")]))).toEqual([["academy/bota.html", false], ["academy/finance/f01.html", false],
    ["academy/ailit/a01.html", false], ["academy/session/index.html", false], ["math/", true], ["en/", true]]);
  await expect(hub.locator(".hw-s")).toContainText("Бәрі тегін, көбі тіркелусіз ашылады");
  expect(await hub.locator(".hw-ac:has(.hw-lock)").evaluateAll((as) => as.map((a) => a.dataset.id))).toEqual(["programming", "en", "math", "cs"]);
  await expect(hub.locator('.hw-prac a[href="exam.html"] .hw-lock')).toHaveText("кіру керек");
  await expect(hub.locator('.hw-prac a[href="lab.html"] .hw-lock')).toHaveCount(0);
  // «Ойындар» мен «Карточкалар» қонаққа ашық бетке, форматтың өз қойындысына апарады
  expect(await hub.locator('.hw-prac a[href^="formats.html#"]').evaluateAll((as) => as.map((a) => [a.getAttribute("href"), !!a.querySelector(".hw-lock")]))).toEqual([["formats.html#oiyn", false], ["formats.html#kartochka", false]]);
  for (const h of ["https://github.com/IS2AI/Kazakh_TTS", "https://creativecommons.org/licenses/by/4.0/"]) await expect(hub.locator(`#dm-a a[href="${h}"]`)).toHaveCount(1);
  for (const sel of ["h1", ".hw-q", "[data-main]", ".yurt"]) {
    const b = await hub.locator(sel).boundingBox();
    expect(b.y + b.height, `${sel} бірінші экранда`).toBeLessThanOrEqual(768);
  }
  // киіз үйдің сегіз қанаты - сегіз қойынды, шаңырақ - тест
  expect(await hub.locator(".yurt .yw").evaluateAll((as) => as.map((a) => a.dataset.w).sort())).toEqual([...WINGS].sort());
  await expect(hub.locator(".yurt .ys")).toHaveAttribute("href", "academy/business/b01.html#quiz");
  await expect(hub.locator(".hw-tabs b")).toHaveText(NAMES);
  // прогресс жоқ кезде жалғастыру жолағы мен «Менің курстарым» көрінбейді
  await expect(hub.locator("[data-back]")).toBeHidden();
  await expect(hub.locator(".my-courses")).toBeHidden();
  // академиялар: каталогтағы 35 академия, бағыттың саны чиптегі санмен бірдей
  await expect(hub.locator(".hw-ac")).toHaveCount(35);
  const hrefs = await hub.locator(".hw-ac").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  expect(new Set(hrefs).size).toBe(35);
  for (const h of hrefs) expect(exists(h), h).toBe(true);
  for (const t of await hub.locator(".hw-ac .hw-af").allInnerTexts()) expect(t).toMatch(/\d+\s\S+/);
  const chips = await hub.locator(".hw-chips a").evaluateAll((as) => as.map((a) => [a.getAttribute("href"), +a.querySelector("span").textContent]));
  expect(chips).toHaveLength(6);
  for (const [h, n] of chips) await expect(hub.locator(`${h} .hw-ac`), h).toHaveCount(n);
  // барлық ішкі сілтеменің беті бар
  for (const h of await hub.locator("a[href]").evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute("href")))])) {
    if (h.startsWith("#")) await expect(page.locator(h), h).toHaveCount(1); else if (!h.startsWith("https:")) expect(exists(h), h).toBe(true);
  }
  // басты бетте жоқ: мәжбүр фильм, кіріспе қабат, қоңырау, афиша, ұзақ тарих
  for (const sel of [".ax17", ".hh-bell", ".hh-tile", ".hh-wcard", "#story", ".st-scene", "#teachers", ".hh-news", ".fm-finale"]) await expect(page.locator(sel), sel).toHaveCount(0);
  expect(await axeOn(page, "#main")).toEqual([]);
  expect(await axeOn(page, ".footer")).toEqual([]);
  expect(errs).toEqual([]);
});

test("үлгі сабақ: сегіз қойындының әрқайсысында сабақтың нақты бөлігі, зәкірі сабақта бар; прогрес жазылмайды", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  const audio = [];
  page.on("request", (r) => { if (/\.mp3(\?|$)/.test(r.url())) audio.push(r.url()); });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("index.html");
  // cs50kz:first мен ach-seen - main.js-тің сайт бойынша ортақ белгілері (алғашқы кіру), оқу прогресі емес
  const keys = () => page.evaluate(() => Object.keys(localStorage).filter((k) => /^(ao17|cs50kz):/.test(k) && k !== "cs50kz:first" && k !== "cs50kz:ach-seen").sort());
  const before = await keys();
  const lesson = fs.readFileSync(path.join(ROOT, "academy/business/b01.html"), "utf8").replace(/<!--.*?-->/g, "");
  await expect(page.locator(".hw-p:visible")).toHaveCount(1);
  for (const k of WINGS) {
    await page.click(`.hw-tabs a[data-w="${k}"]`);
    await expect(page.locator(`.hw-tabs a[data-w="${k}"]`)).toHaveAttribute("aria-current", "true");
    await expect(page.locator(".hw-tabs a[aria-current]")).toHaveCount(1);
    await expect(page.locator(".hw-p:visible")).toHaveCount(1);
    const p = page.locator(`#dm-${k}`);
    await expect(p).toBeVisible();
    await expect(page.locator(`.yurt .yw[data-w="${k}"]`)).toHaveClass(/\bcur\b/);   // киіз үйдегі сол қанат жанады
    await expect(p.locator("[data-open]")).toHaveAttribute("href", `academy/business/b01.html#${ANCHOR[k]}`);
    expect(lesson, ANCHOR[k]).toContain(`id="${ANCHOR[k]}"`);
    expect(await axeOn(page, "#demo"), k).toEqual([]);
  }
  // Оқу: абзац сабақтың өз мәтіні
  const para = (await page.locator("#dm-r > p").first().textContent()).slice(0, 60);
  expect(lesson.replace(/&nbsp;|\u00a0/g, " ")).toContain(para.replace(/\u00a0/g, " "));
  // Тыңдау: файл басқанға дейін жүктелмейді, басқанда нақты файл сұралады
  await page.click('.hw-tabs a[data-w="a"]');
  await expect(page.locator("#dm-a audio")).toHaveAttribute("preload", "none");
  expect(audio).toEqual([]);
  expect(exists(await page.locator("#dm-a audio").getAttribute("src"))).toBe(true);
  await page.click('#dm-a .hw-pl button');
  await expect.poll(() => audio.length).toBeGreaterThan(0);
  // Құрал: шешімнің аты бар сөйлем өтпейді, мәселе өтеді
  await page.click('.hw-tabs a[data-w="t"]');
  const chk = page.locator("[data-chk] li");
  await page.locator(".hw-try button").nth(0).click();
  await expect(chk.nth(2)).toHaveClass("no");
  await page.locator(".hw-try button").nth(1).click();
  await expect(chk.nth(2)).toHaveClass("ok");
  await page.fill("#hw-prob", "Кезек");
  await expect(chk.nth(0)).toHaveClass("no");
  // Жағдаят: әр таңдаудың өз салдары
  await page.click('.hw-tabs a[data-w="s"]');
  for (const o of await page.locator("#dm-s .hw-o").all()) { await o.locator("summary").click(); await expect(o.locator("p")).toBeVisible(); }
  await expect(page.locator("#dm-s .hw-o[open]")).toHaveCount(1);
  // Ойын: бес тұжырым, соңында нақты ұпай
  await page.click('.hw-tabs a[data-w="g"]');
  for (let i = 0; i < 5; i++) { await page.click('#dm-g button[data-v="1"]'); await page.click("#dm-g [data-n]"); }
  await expect(page.locator("#dm-g .hw-st")).toHaveText(/^\d \/ 5 дұрыс\./);
  // Карточка: аударылады, келесісі басқа
  await page.click('.hw-tabs a[data-w="k"]');
  const front = await page.locator(".hw-fc").textContent();
  await page.click(".hw-fc");
  expect(await page.locator(".hw-fc").textContent()).not.toBe(front);
  await page.click("#dm-k .hw-kn button");
  await expect(page.locator("#dm-k .hw-kn span")).toHaveText(/^2 \/ \d+$/);
  expect(await keys()).toEqual(before);   // үлгі прогрес жазбайды, жазған сөйлем де сақталмайды
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain("Кезек");
  expect(errs).toEqual([]);
});

test("киіз үй: тінтуір, пернетақта және саусақпен қанат таңдау", async ({ page, browser }) => {
  await blockFonts(page.context());
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("index.html");
  const cap = page.locator("[data-cap]");
  await page.hover('.yw[data-w="f"] .yw-r');
  await expect(cap).toContainText("Көру");
  await page.hover("h1");
  await expect(cap).toContainText("Қанатты таңда");
  await page.focus('.yw[data-w="s"]');
  await expect(cap).toContainText("Жағдаят");
  await page.keyboard.press("Enter");
  await expect(page.locator("#dm-s")).toBeVisible();
  await expect(page.locator("#dm-s h3")).toBeFocused();
  await expect(page.locator("#demo")).toBeInViewport();
  // телефон: бірінші түрту қанатты жағып, атын айтады, сілтемесі үлгіге түсіреді
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await blockFonts(ctx);
  const m = await ctx.newPage();
  await m.goto("index.html");
  await m.tap('.yw[data-w="g"] .yw-r');
  await expect(m.locator("[data-cap]")).toContainText("Ойын");
  await expect(m.locator('.yw[data-w="g"]')).toHaveClass(/\bcur\b/);
  expect(await m.evaluate(() => scrollY)).toBe(0);
  await m.tap("[data-go]");
  await expect(m.locator("#dm-g h3")).toBeFocused();
  await expect(m.locator("#dm-g h3")).toBeInViewport();
  await ctx.close();
});

test("іздеу өрісі сайттың іздеуін жазылған сөзбен ашады", async ({ page }) => {
  await blockFonts(page.context());
  await page.goto("index.html");
  await page.fill("#hw-q", "трейдинг");
  await page.press("#hw-q", "Enter");
  await expect(page.locator(".search-modal input").first()).toHaveValue("трейдинг");
  await expect(page.locator(".search-results").first()).toContainText(/трейдинг/i);
  expect(page.url()).toMatch(/\/index\.html$/);
});

test("JavaScript-сіз: сегіз үлгі, 35 академия мен футер сілтемелері түгел оқылады, іздеу каталогты ашады", async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  await blockFonts(ctx);
  const page = await ctx.newPage();
  await page.goto("index.html");
  for (const k of WINGS) await expect(page.locator(`#dm-${k}`)).toBeVisible();
  await expect(page.locator("#dm-a audio")).toBeVisible();
  await expect(page.locator("#dm-g details").first()).toBeVisible();
  await expect(page.locator("#dm-k dt").first()).toBeVisible();
  await expect(page.locator(".hw-ac:visible")).toHaveCount(35);
  await expect(page.locator(".footer .ft-col a:visible")).toHaveCount(30);
  await expect(page.locator(".hw-q")).toHaveAttribute("action", "academies.html");
  await ctx.close();
});

test("футер: төрт баған, телефонда жиналады; ешбір бет қолжетімсіз қалмады", async ({ page }) => {
  await blockFonts(page.context());
  await page.setViewportSize({ width: 1366, height: 800 });
  await page.goto("index.html");
  await expect(page.locator(".footer .ft-col h2")).toHaveText(["Академиялар", "Оқу", "Жаттығу", "Көмек"]);
  expect((await page.locator(".footer").boundingBox()).height).toBeLessThanOrEqual(500);
  const foot = await page.locator(".footer a[href]").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  for (const h of foot.filter((x) => !/^(#|https:)/.test(x))) expect(exists(h), h).toBe(true);
  for (const h of ["academy/bank/index.html", "academy/codeexam/index.html", "courses.html", "team.html", "partners.html", "copyright.html", "privacy.html", "accessibility.html", "terms.html", "schools.html", "programs.html", "login.html", "international.html", "formats.html", "world.html", "platform.html"]) expect(foot, h).toContain(h);
  // бұрын футерде тұрған қалған беттер: «Платформа туралы», «Менің кабинетім» немесе «Зертхана» арқылы
  const next = ["platform.html", "profile.html", "lab.html", "academies.html"].flatMap((f) => [...fs.readFileSync(path.join(ROOT, f), "utf8").matchAll(/href="([^"]+)"/g)].map((m) => m[1]));
  for (const h of ["posters.html", "metrics.html", "about.html", "alash.html", "certificate.html", "map.html", "viz.html", "debug.html", "detective.html", "flask.html", "projects.html", "academy/pro/index.html", "academy/study.html"]) expect(next, h).toContain(h);
  // жабық беттің сілтемесінде құлып бар; кірген адамға жоқ
  const locks = () => page.locator(".footer .ft-lk").evaluateAll((as) => as.map((a) => [a.getAttribute("href"), getComputedStyle(a, "::after").display !== "none"]));
  expect(await locks()).toEqual(["glossary.html", "cheatsheet.html", "practice.html", "games.html", "flashcards.html", "exam.html", "playground.html"].map((h) => [h, true]));
  await page.evaluate(() => document.documentElement.classList.add("is-in"));
  expect((await locks()).every((x) => !x[1])).toBe(true);
  await page.evaluate(() => document.documentElement.classList.remove("is-in"));
  // телефон
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator(".footer .ft-col a:visible")).toHaveCount(0);
  const b = page.locator(".footer .ft-col button", { hasText: "Көмек" });
  await expect(b).toHaveAttribute("aria-expanded", "false");
  expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await b.click();
  await expect(b).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator('.footer a[href="schools.html"]')).toBeVisible();
  await expect(page.locator(".footer .fb-open")).toBeVisible();
  // құқықтық мәтін: © жолы мен сілтемелер ашық, толық мәтін бір батырманың астында
  await expect(page.locator(".footer .ft-copy")).toBeVisible();
  await expect(page.locator('.footer .ft-links a[href="copyright.html"]')).toBeVisible();
  await expect(page.locator(".footer .ft-lic")).toBeHidden();
  const more = page.locator(".footer .ft-more");
  await expect(more).toHaveAttribute("aria-expanded", "false");
  expect((await more.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await more.click();
  await expect(more).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator(".footer .ft-lic")).toContainText("AO17 - Гарвард университетінен тәуелсіз жоба.");
  await expect(page.locator(".footer .ft-lic")).toBeVisible();
  expect(await axeOn(page, ".footer")).toEqual([]);
  await page.setViewportSize({ width: 1366, height: 800 });
  await expect(page.locator(".footer .ft-more")).toHaveCount(0);
  await expect(page.locator(".footer .ft-lic")).toBeVisible();
  await expect(page.locator(".footer .ft-col a:visible")).toHaveCount(30);
});

test("ештеңе жоғалмады: көшкен бөлімдер өз беттерінде", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  // «Платформа туралы»: Алаш оқиғасы, академиялар сахнасы, команда, мұғалімдер, курстар, бағыттар, жаңалықтар
  await page.goto("platform.html");
  await expect(page.locator("#pl-title")).toHaveText("Платформа туралы");
  for (const sel of ["#story", "#philosophy", "#academies", "#scene-team", "#teachers", "#news", ".pl-nums"]) await expect(page.locator(sel), sel).toHaveCount(1);
  const links = await page.locator(".pl-links a, .pl-story a, .pl-team a").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  for (const h of ["alash.html", "team.html", "partners.html", "metrics.html", "schools.html", "programs.html"]) expect(links).toContain(h);
  for (const h of links) expect(exists(h) || h.startsWith("#"), h).toBe(true);
  // каталогты қайталамайды: академия карточкалары каталогта, мұнда тек алты бағыт
  await expect(page.locator("main .ac-card, main .acat-card")).toHaveCount(0);
  await expect(page.locator('main a[href="academies.html"]').first()).toBeVisible();
  const news = await page.locator(".pl-news ol li, .pl-news details li").evaluateAll((ls) => ls.map((l) => [l.querySelector("a").getAttribute("href"), l.querySelector("time").getAttribute("datetime")]));
  expect(news.length).toBeGreaterThanOrEqual(4);
  for (const [h] of news) expect(exists(h), h).toBe(true);
  expect(news.map((n) => n[1])).toEqual(news.map((n) => n[1]).sort().reverse());
  await expect(page.locator('.bnav a[data-sec="home"]')).not.toHaveClass(/\bon\b/);   // бұл бет «Басты» емес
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

test("бағыт чипі басты беттегі бөлімге, футердегі бағыт сүзілген каталогқа апарады", async ({ page }) => {
  await blockFonts(page.context());
  await page.goto("index.html");
  await page.click('.hw-chips a[href="#dir-uni"]');
  await expect(page.locator("#dir-uni h3")).toBeInViewport();
  const ids = ["automation", "mobile", "qa", "codeexam", "session", "se", "is"];
  expect(await page.locator("#dir-uni .hw-ac").evaluateAll((as) => as.map((a) => a.dataset.id))).toEqual(ids);
  await page.click('.footer a[href="academies.html?g=uni"]');
  await expect(page).toHaveURL(/academies\.html\?g=uni$/);
  await expect(page.locator('.acat-dir[data-g="uni"]')).toHaveAttribute("aria-current", "true");
  expect(await page.locator(".acat-card:visible").evaluateAll((as) => as.map((a) => a.dataset.id))).toEqual(ids);
});

test("тұрақты оқушы: «Қайта қош келдің», басталған сабақ, прогресс және «Жалғастыру»", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.goto("index.html");
  await page.evaluate(() => {
    localStorage.setItem("ao17:career", JSON.stringify({ lessons: { c01: { quiz: true, t: Date.now() }, c02: { ck: [1] } } }));
    localStorage.setItem("cs50kz:progress", JSON.stringify({ read: { "week-0": 1 }, quiz: {}, last: null, name: "Айгерім Серікқызы" }));
  });
  await page.reload();
  const hub = page.locator("#today"), r = hub.locator("[data-back]");
  await expect(page.locator("main#main")).toHaveAttribute("data-state", "back");
  await expect(page.locator(".hw-goals")).toBeHidden();   // оралған адамға мақсат емес, өз сабағы
  await expect(r).toBeVisible();
  await expect(r).toContainText("Қайта қош келдің, Айгерім!");
  await expect(r.locator("h2")).toHaveText(/сабағын жалғастыру$/);
  await expect(r).toContainText("Мансап академиясы. Сабақ басталған");
  await expect(r.locator('a[href$="academy/study.html"]')).toHaveText("Менің оқуым");
  await expect(r.locator("a.btn")).toHaveAttribute("href", /academy\/career\/c02\.html$/);
  await expect(hub.locator("[data-main]")).toHaveText("Жалғастыру");
  await expect(hub.locator("[data-main]")).toHaveAttribute("href", /academy\/career\/c02\.html$/);
  await expect(hub.locator('.hw-ac[data-id="career"] .hw-ap')).toHaveText("1 / 12 сабақ аяқталды");
  await expect(hub.locator(".hw-ap")).toHaveCount(1);
  await expect(hub.locator(".my-courses .mc-card")).toHaveCount(1);   // CS50x: 1 лекция оқылды
  await expect(hub.locator(".my-courses .mc-btn")).toHaveAttribute("href", /lectures\/week-1\.html$/);
  await hub.locator("[data-main]").click();
  await expect(page).toHaveURL(/academy\/career\/c02\.html$/);
  expect(errs).toEqual([]);
});

test("форматпен оқыған оқушы: бүгінгі карточка бірінші, сабағы екінші; көтерілген қанаттар киіз үйде жанады", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.goto("index.html");
  await page.evaluate(() => {
    const t = Date.now();
    localStorage.setItem("ao17:business", JSON.stringify({ lessons: {}, fmt: { w: { b01: { r: t - 3000, f: t - 2000, k: t - 1000 } }, srs: { "b01-x": { box: 1, due: "2026-01-01", n: 1 }, "b01-y": { box: 2, due: "2999-01-01", n: 1 } } } }));
  });
  await page.reload();
  const r = page.locator("[data-back]");
  await expect(r).toBeVisible();
  await expect(r.locator("h2")).toHaveText("1 карточканы қайталау");
  await expect(r.locator("a.btn")).toHaveAttribute("href", /academy\/business\/review\.html$/);
  await expect(page.locator("[data-main]")).toHaveAttribute("href", /academy\/business\/review\.html$/);
  await expect(r.locator('.hw-bm a[href$="academy/business/b01.html#quiz"]')).toHaveText("«Мәселеден бастау»: 3 қанат көтерілді, шаңырақ қалды");
  expect(await page.locator(".yurt .yw.on").evaluateAll((as) => as.map((a) => a.dataset.w).sort())).toEqual(["f", "k", "r"]);
  await expect(page.locator(".yurt .ys")).not.toHaveClass(/\bon\b/);
  await expect(page.locator("[data-cap]")).toContainText("3 / 8 қанат");
  expect(await axeOn(page, "#main")).toEqual([]);
  expect(errs).toEqual([]);
});

// Бетті берілген прогреспен ашады
async function withState(page, state) {
  await page.addInitScript((s) => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v)); }, state);
  await page.goto("index.html");
}

test("дауысы жоқ сабақта жеті қанат саналады, «Тыңдау» қадамы ұсынылмайды; сабақ бетіндегі санмен бірдей", async ({ page }) => {
  await blockFonts(page.context());
  await page.goto("index.html");
  const voiced = (await page.locator("main#main").getAttribute("data-voiced")).split(" ").map((x) => x.split(":"));
  const html = (l) => fs.readFileSync(path.join(ROOT, `academy/business/${l}.html`), "utf-8");
  const ids = fs.readdirSync(path.join(ROOT, "academy/business")).filter((f) => /^b\d\d\.html$/.test(f)).map((f) => f.slice(0, 3));
  const has = (l) => voiced.some(([a, x]) => a === "business" && (!x || x.split(",").includes(l)));
  expect(ids.length).toBeGreaterThan(5);
  for (const l of ids) expect(has(l), `${l}: басты бет пен сабақ бетінің аудиосы туралы дерегі бірдей`).toBe(html(l).includes('id="wp-a"'));
  const mute = ids.find((l) => !has(l)), t = Date.now(), w = Object.fromEntries("rfctsgk".split("").map((k, i) => [k, t - 9000 + i]));
  test.skip(!mute, "Бизнес мектебінің барлық сабағының аудиосы дайын");
  await withState(page, { "ao17:business": { lessons: {}, fmt: { w: { [mute]: w } } } });
  const r = page.locator("[data-back]");
  await expect(r).toContainText("7 / 7 қанат");
  await expect(r.locator(".hw-bw i")).toHaveCount(7);
  await expect(r.locator("h2")).toContainText("7 қанат көтерілді, шаңырақ қалды");
  await expect(r.locator("a.btn")).toHaveAttribute("href", new RegExp(`${mute}\\.html#quiz$`));
});

test("жалғастыру жолағы ең соңғы әрекетке қарайды; бірнеше сабақтың карточкасы қайталау бетіне апарады", async ({ page }) => {
  await blockFonts(page.context());
  const t = Date.now();
  await withState(page, {
    "ao17:agi": { lessons: {}, fmt: { w: { a02: { f: t - 9e8 } }, srs: { "a01-1": { due: "2026-01-01" }, "a02-1": { due: "2026-01-01" }, "a02-2": { due: "2026-01-01" } } } },
    "ao17:career": { lessons: { c01: { quiz: true, t } } },
    "ao17:nosuch": { fmt: { w: { a01: { f: t } } } },
  });
  const r = page.locator("[data-back]");
  await expect(r.locator("a.btn")).toHaveAttribute("href", /academy\/agi\/review\.html$/);
  await expect(r.locator("h2")).toHaveText("3 карточканы қайталау");
  await expect(r.locator(".hw-bm a").nth(0)).toHaveAttribute("href", /academy\/career\/c02\.html$/);
  await expect(r.locator(".hw-bm a").nth(1)).toHaveAttribute("href", /academy\/agi\/a02\.html$/);
  expect(exists("academy/agi/review.html")).toBe(true);
});

test("бүлінген дерек пен өте ұзын мәтін бетті сындырмайды", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page), t = Date.now();
  await page.setViewportSize({ width: 390, height: 844 });
  await withState(page, {
    "cs50kz:progress": { name: "<img/src=x/onerror=alert(1)>" + "Ұзын".repeat(30), read: { "week-0": 1 }, last: { id: "zzz:week-9" } },
    "ao17:business": { lessons: null, fmt: { w: { b01: { 'x"]': t, f: t, r: "abc" }, b02: null, b03: [1] }, srs: { "b01-1": null, "b01-2": { due: "9999-99-99" } } } },
    "ao17:finance": "{bad", "ao17:agi": "[1]",
    "cs50kz:cloud": { on: true, cls: "ABC234", clsTitle: "Ы".repeat(80), task: { lecture: "week-1", due: "2027-01-01", note: "Ж".repeat(300) }, msg: { text: "https://example.kz/" + "a".repeat(300), set: t } },
  });
  const r = page.locator("[data-back]");
  await expect(r).toContainText("2 / 8 қанат");   // сан кабинеттегімен бірдей: белгісі бар қанат саналады, уақыты бұзық болса да
  await expect(r.locator("img")).toHaveCount(0);
  await expect(page.locator(".hh-learn .tk-banner")).toBeVisible();
  await expect(page.locator("[data-main]")).toHaveAttribute("href", /academy\/business\/b01\.html$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  expect(errs).toEqual([]);
});

test("аласа және жатық экран: негізгі батырма төменгі жолақтан жоғары", async ({ page }) => {
  await blockFonts(page.context());
  for (const [w, h] of [[360, 640], [375, 667], [844, 390], [900, 700]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto("index.html");
    const b = await page.locator("[data-main]").boundingBox();
    expect(b.y + b.height, `${w}x${h}`).toBeLessThanOrEqual(h - 61);
  }
});

test("тұрақты оқушы тек лекцияда: «Жалғастыру» сол лекцияға апарады; аты ғана бар қолданушы - жаңа", async ({ page }) => {
  await blockFonts(page.context());
  await page.goto("index.html");
  await page.evaluate(() => localStorage.setItem("cs50kz:progress", JSON.stringify({ read: {}, quiz: {}, last: null, name: "Дана" })));
  await page.reload();
  await expect(page.locator("main#main")).toHaveAttribute("data-state", "new");
  await expect(page.locator("[data-main]")).toHaveText("Бірінші сабақты бастау");
  await page.evaluate(() => localStorage.setItem("cs50kz:last:python", JSON.stringify({ id: "python:week-3", title: "x", num: "3", y: 10 })));   // main.js жазатын пішім
  await page.reload();
  await expect(page.locator("main#main")).toHaveAttribute("data-state", "back");
  await expect(page.locator("[data-main]")).toHaveText("Жалғастыру");
  await expect(page.locator("[data-main]")).toHaveAttribute("href", /python\/lectures\/week-3\.html$/);
  expect(exists("python/lectures/week-3.html")).toBe(true);
});

test("тест өтілген: негізгі батырма келесі сабаққа, қалған қанаттар қосымша сілтеме; мақсат пен қатарынан күн кабинеттегімен бірдей", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page), t = Date.now(), iso = (d) => new Date(t - d * 864e5 - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  await withState(page, { "ao17:quantum": { lessons: { q01: { quiz: true, t } }, fmt: { w: { q01: { r: t } } } }, "cs50kz:days": { [iso(1)]: 1, [iso(2)]: 4 } });
  const r = page.locator("[data-back]");
  await expect(r.locator("a.btn")).toHaveAttribute("href", /academy\/quantum\/q02\.html$/);
  await expect(page.locator("[data-main]")).toHaveAttribute("href", /academy\/quantum\/q02\.html$/);
  await expect(page.locator("[data-main]")).toHaveAttribute("aria-label", /^Жалғастыру: Келесі сабақ/);
  await expect(r.locator('.hw-bm a[href*="academy/quantum/q01.html#"]')).toHaveText(/ сабағында [67] қанат қалды$/);
  await expect(r.locator(".hw-day")).toContainText("Бүгінгі мақсат: 2 / 3 әрекет");
  await expect(r.locator(".hw-day")).toContainText("3 күн қатарынан");
  await expect(page.locator(".yurt .ys")).toHaveClass(/\bon\b/);
  for (const a of await r.locator("a").all()) expect((await a.boundingBox()).height).toBeGreaterThanOrEqual(44);
  expect(await axeOn(page, "#main")).toEqual([]);
  // кабинетте де сол қадам, сол сан
  await page.goto("profile.html");
  await expect(page.locator(".nx-main a")).toHaveAttribute("href", /academy\/quantum\/q02\.html$/);
  await expect(page.locator('[data-ao-next-step="goal"]')).toContainText("тағы 1 әрекет");
  await expect(page.locator('[data-ao-next-step="goal"]')).toContainText("3 күн қатарынан");
  await page.goto("academy/study.html");
  await expect(page.locator("#ml-resume a.ml-go")).toHaveAttribute("href", /academy\/quantum\/q02\.html$/);
  await expect(page.locator("#ml-streak .ml-sn")).toHaveText("3");
  expect(errs).toEqual([]);
});

test("прогресі тек IELTS, SAT, CS Universe-те не толық бітірілген академияда: жаңа қолданушының батырмасы шықпайды", async ({ browser }) => {
  const t = Date.now(), tutor = (url) => ({ "ao17:tutor:v1": { v: 1, skills: { x: { title: "Дағды", url, n: 3, ok: 2, tries: ["1", "0", "1"], last: t - 864e5 } }, mistakes: [], review: {}, log: [] } });
  const world = fs.readdirSync(path.join(ROOT, "academy/world")).filter((f) => /^w\d\d\.html$/.test(f)).map((f) => f.slice(0, 3));
  for (const [st, href] of [
    [tutor("ielts/lesson-form-completion-spelling-numbers.html"), /academy\/ielts\/lesson-form-completion-spelling-numbers\.html$/],
    [tutor("sat/lesson-exponents-radicals.html"), /academy\/sat\/lesson-exponents-radicals\.html$/],
    [{ "cs50kz:academy": { lessons: { "academy.m01.l01": { ex: { a: 1 } } } } }, /academy\/m01\/l01\.html$/],
    [{ "cs50kz:en:vstats": { days: { [new Date(t - 864e5).toISOString().slice(0, 10)]: { n: 12 } } } }, /academies\.html$/],
    [{ "ao17:world": { lessons: Object.fromEntries(world.map((id) => [id, { quiz: true, t: t - 1000 }])) } }, /academies\.html$/],
  ]) {
    const ctx = await browser.newContext(), page = await ctx.newPage();
    await blockFonts(ctx);
    await withState(page, st);
    await expect(page.locator("[data-main]"), JSON.stringify(st).slice(0, 80)).toHaveAttribute("href", href);
    await expect(page.locator("[data-main]")).toHaveText("Жалғастыру");
    await expect(page.locator("[data-back]")).toContainText("Қайта қош келдің!");
    await ctx.close();
  }
  // есептейтін файлдар жүктелмесе де (желі жоқ) батырма «Менің оқуым» бетіне апарады
  const ctx = await browser.newContext(), page = await ctx.newPage();
  await blockFonts(ctx);
  await page.route(/ao-catalog\.js/, (r) => r.abort());
  await withState(page, tutor("ielts/lesson-form-completion-spelling-numbers.html"));
  await expect(page.locator("[data-main]")).toHaveAttribute("href", /academy\/study\.html$/);
  await expect(page.locator("[data-back] a.btn")).toHaveAttribute("href", /academy\/study\.html$/);
  await ctx.close();
});

test("телефон: ұран, киіз үй, іздеу мен негізгі батырма бірінші экранда, көлденең айналу жоқ", async ({ browser }) => {
  for (const [width, height, theme] of [[390, 844, "light"], [390, 844, "dark"], [360, 740, "light"]]) {
    const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: theme, hasTouch: true, isMobile: true });
    await blockFonts(ctx);
    const page = await ctx.newPage();
    const errs = collectErrors(page);
    await page.goto("index.html");
    const hub = page.locator("#today");
    for (const sel of ["h1", ".yurt", ".hw-q", "[data-main]"]) {
      const b = await hub.locator(sel).boundingBox();
      expect(b.y + b.height, `${sel} бірінші экранда (${width}, ${theme})`).toBeLessThanOrEqual(height - 64);
    }
    const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    expect(m.sw, theme).toBeLessThanOrEqual(m.cw);
    expect((await hub.locator(".hw-hero").boundingBox()).x).toBe(16);   // экран шеті 16px
    expect(await hub.locator(".hw-acs").first().evaluate((e) => getComputedStyle(e).gridTemplateColumns.split(" ").length)).toBe(2);
    for (const a of await hub.locator(".hw-acts a").all()) expect((await a.boundingBox()).height).toBeGreaterThanOrEqual(48);
    for (const a of await hub.locator(".hw-tabs a, .hw-chips a, .hw-ac, .hw-prac a, .hw-who a, .hw-open a:visible").all()) expect((await a.boundingBox()).height).toBeGreaterThanOrEqual(44);
    expect(await axeOn(page, "#main")).toEqual([]);
    expect(errs).toEqual([]);
    await ctx.close();
  }
});

test("дизайн стандарты: батырма 48px, карта бұрышы 16px, бөлімдер арасы 32px (телефон)", async ({ browser }) => {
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
  expect(await page.locator("#today").evaluate((e) => getComputedStyle(e).rowGap)).toBe("32px");
  await ctx.close();
});

// Бұлттағы сынып: тапсырма мен хабарлама cs50kz:cloud күйінен келеді (assets/js/cloud.js homeBanner)
test("мұғалімнің тапсырмасы мен хабарламасы: басты бетте жалғастыру жолағының үстінде, мерзімі мен батырмасы бар; оқылса белгіленеді", async ({ browser }) => {
  const due = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
  const cloud = { on: true, cls: "ABC234", clsTitle: "9-А сыныбы", task: { lecture: "week-1", due, note: "Жұмаға дейін" }, msg: { text: "Ноутбук ала кел.", set: Date.now() } };
  for (const viewport of [{ width: 390, height: 844 }, { width: 1366, height: 800 }]) {
    const ctx = await browser.newContext({ viewport });
    await blockFonts(ctx);
    await ctx.route(/supabase\.co/, (r) => r.abort());
    const page = await ctx.newPage();
    await page.goto("index.html");
    // тапсырма жоқ кезде орны бос көрінбейді
    await expect(page.locator(".hh-learn")).toBeHidden();
    await expect(page.locator(".tk-home")).toHaveCount(0);
    await page.evaluate((c) => { localStorage.setItem("cs50kz:cloud", JSON.stringify(c)); localStorage.setItem("cs50kz:progress", JSON.stringify({ read: { "week-0": 1 }, quiz: {} })); }, cloud);
    await page.reload();
    const task = page.locator(".tk-home .tk-banner");
    await expect(task).toHaveCount(1);
    await expect(task).toBeVisible();
    await expect(task).toContainText("9-А сыныбы");
    await expect(task).toContainText("1-апта");
    await expect(task).toContainText("Жұмаға дейін");
    await expect(task).toContainText("ертең соңғы күн");
    await expect(task.locator("a.btn")).toHaveAttribute("href", /lectures\/week-1\.html$/);
    expect((await task.locator("a.btn").boundingBox()).height).toBeGreaterThanOrEqual(44);
    await expect(page.locator(".tk-home .ms-banner")).toContainText("Ноутбук ала кел.");
    // кіріспеден кейін, бағыттардан бұрын
    expect(await page.evaluate(() => { const y = (q) => document.querySelector(q).getBoundingClientRect().top; return y(".hw-hero") < y(".tk-home") && y(".tk-home") < y(".hw-chips"); })).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    expect(await axeOn(page, ".hh-learn")).toEqual([]);
    // лекция оқылған соң: белгі бар, батырма жоқ
    await page.evaluate(() => { localStorage.setItem("cs50kz:progress", JSON.stringify({ read: { "week-0": 1, "week-1": 1 }, quiz: {} })); });
    await page.reload();
    await expect(page.locator(".tk-home .tk-banner.done")).toContainText("Орындалды");
    await expect(page.locator(".tk-home .tk-banner a.btn")).toHaveCount(0);
    await ctx.close();
  }
});

test("шапка: бағыттар батырмасы 360 px-те де жазуымен сыяды, атауы жазуынан басталады; курс бетінде курс аты қалады", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });
  await blockFonts(ctx);
  const page = await ctx.newPage();
  await page.goto("index.html");
  const pill = page.locator(".course-pill");
  await expect(pill.locator(".cp-label")).toBeVisible();
  await expect(pill.locator(".cp-label")).toHaveText("Бағыттар");
  await expect(pill).toHaveAttribute("aria-label", /^Бағыттар/);
  const gap = await page.evaluate(() => document.querySelector(".course-pill").getBoundingClientRect().left - document.querySelector(".topbar .brand").getBoundingClientRect().right);
  expect(gap).toBeGreaterThanOrEqual(4);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  await pill.click();
  await expect(page.locator(".course-menu .cm-dir")).toHaveCount(6);
  await page.goto("sql/index.html");
  await expect(page.locator(".course-pill .cp-label")).toHaveText("SQL");
  await ctx.close();
});
