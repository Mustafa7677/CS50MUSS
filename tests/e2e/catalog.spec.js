// © 2026 AO17 командасы. All Rights Reserved.
// «Барлық академиялар» каталогы (academies.html, tools/academy/registry.py, assets/js/academies.js) және мобильді төменгі мәзір.
// Тексереміз: каталогтағы академия саны басты беттегі санмен бірдей, әр карта бар бетке апарады, іздеу мен сүзгілер
// жұмыс істейді және мекенжайда сақталады, басты беттің «Қайдан бастаймын?» сілтемелері сүзгіні ашады; бес бөлімді негізгі
// навигация (телефонда төменде, компьютерде сол жақта) және «Зертхана» беті (lab.html, tools/lab_hub.py).
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { ROOT, blockFonts, collectErrors, addAxe } = require("../support/helpers");

test("каталог: барлық академия басты беттегідей, әр карта бар бетке апарады", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.goto("platform.html");
  const homeCards = await page.locator(".ac-card .ac-name").count();   // басты беттің саны да осыдан (academies.home_marker)
  await page.goto("academies.html");
  const cards = page.locator(".acat-card");
  await expect(cards).toHaveCount(homeCards);
  await expect(page.locator("#acat-shown")).toHaveText(String(homeCards));
  // алғашқы көрініс: тек алты бағыт, академиялар бағытты басқанда ашылады
  await expect(page.locator(".acat-card:visible")).toHaveCount(0);
  await expect(page.locator(".acat-dir")).toHaveCount(6);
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
  await expect(visible).toHaveCount(0);   // іздеу бос - қайтадан тек бағыттар
  await page.click('.acat-dir[data-g="money"]');
  await expect(visible).toHaveCount(3);
  await expect(page.locator('.acat-dir[data-g="money"]')).toHaveAttribute("aria-current", "true");
  await expect(page.locator(".acat-sec:visible")).toHaveCount(1);
  await expect(page).toHaveURL(/g=money/);
  await page.click('.acat-dir[data-g="money"]');   // қайта басса - жабылады
  await expect(visible).toHaveCount(0);
  await page.click('.acat-chip[data-for="s"]');
  const n = await visible.count();
  expect(n).toBeGreaterThan(3);
  expect(n).toBeLessThan(await page.locator(".acat-card").count());
  for (const f of await visible.evaluateAll((as) => as.map((a) => a.dataset.for))) expect(f).toContain("s");
  // сүзгі мекенжайда: қайта ашқанда сол күй
  await page.goto("academies.html?g=tech&for=c");
  await expect(page.locator('.acat-dir[data-g="tech"]')).toHaveClass(/on/);
  await expect(page.locator('.acat-chip[data-for="c"]')).toHaveClass(/on/);
  for (const g of await visible.evaluateAll((as) => as.map((a) => a.dataset.g))) expect(g).toBe("tech");
  // жарамсыз параметр елемейді
  await page.goto("academies.html?g=%3Cx%3E&for=zz");
  await expect(page.locator(".acat-dir.on")).toHaveCount(0);
  await expect(visible).toHaveCount(0);
  await page.click(".acat-all");
  await expect(visible).toHaveCount(await page.locator(".acat-card").count());
  await expect(page.locator(".acat-all")).toHaveAttribute("aria-pressed", "true");
  // бағыт таңдалғанда бағыт карталары қысқарады, карталар жабысқақ іздеу жолағының астына түседі: axe беттің басынан тексереді
  await page.mouse.move(0, 0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await addAxe(page);
  const v = await page.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
    .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
  expect(v).toEqual([]);
  expect(errs).toEqual([]);
});

test("басты бет пен «Платформа туралы»: каталогқа апаратын батырмалар мен «Қайдан бастаймын?» сүзгісі", async ({ page }) => {
  await blockFonts(page.context());
  await page.goto("platform.html");
  await expect(page.locator('.st-acts a.btn.gold')).toHaveAttribute("href", "academies.html");
  await page.goto("index.html");
  await expect(page.locator('.hh-for-new a[href="academies.html?g=all"]')).toBeVisible();
  const quick = page.locator(".st-start .st-quick a");
  await expect(quick).toHaveCount(4);
  await quick.nth(1).click();
  await expect(page).toHaveURL(/academies\.html\?for=u/);
  await expect(page.locator('.acat-chip[data-for="u"]')).toHaveAttribute("aria-pressed", "true");
  for (const f of await page.locator(".acat-card:visible").evaluateAll((as) => as.map((a) => a.dataset.for))) expect(f).toContain("u");
});

test("каталог: алты бағыт, 35 академия бәрі бір бағытта, ескі сілтемелер жаңа бағытқа", async ({ page }) => {
  await blockFonts(page.context());
  await page.goto("academies.html");
  const names = await page.locator(".acat-dir .acat-dname").allInnerTexts();
  expect(names).toEqual(["Білім", "Технология", "Кәсіп", "Университет", "Болашақ", "Қаржы"]);
  const ids = async () => page.locator(".acat-card:visible").evaluateAll((as) => as.map((a) => a.dataset.id));
  const want = {
    edu: ["programming", "en", "math", "cs", "ielts", "sat", "research", "waves", "ailit"],
    tech: ["ai", "software", "security", "data", "cloud", "gamedev", "engineering"],
    prof: ["career", "business", "global", "design"],
    uni: ["automation", "mobile", "qa", "codeexam", "session", "se", "is"],
    future: ["world", "agi", "robotics", "quantum", "future"],
    money: ["finance", "trading", "stocks"],
  };
  let sum = 0;
  for (const [g, list] of Object.entries(want)) {
    await page.click(`.acat-dir[data-g="${g}"]`);
    expect((await ids()).sort(), g).toEqual([...list].sort());
    await expect(page.locator(`.acat-dir[data-g="${g}"] .acat-dn`)).toHaveText(`${list.length} академия`);
    sum += list.length;
  }
  expect(sum).toBe(await page.locator(".acat-card").count());
  // ескі сегіз бағыттың сілтемелері (?g=core, ?g=intl, ?g=d8) жаңа бағытты ашады
  for (const [old, g] of [["core", "edu"], ["intl", "uni"], ["d8", "uni"], ["market", "money"], ["skill", "prof"], ["pro", "uni"]]) {
    await page.goto(`academies.html?g=${old}`);
    await expect(page.locator(`.acat-dir[data-g="${g}"]`), old).toHaveClass(/on/);
    expect((await ids()).sort(), old).toEqual([...want[g]].sort());
  }
});

test("каталог: іздеу кез келген академияға тікелей апарады", async ({ page }) => {
  await blockFonts(page.context());
  await page.goto("academies.html?g=edu");
  await page.fill("#acat-q", "кванттық");   // «Білім» бағыты ашық тұрса да, іздеу бәрінен табады
  await expect(page.locator(".acat-card:visible")).toHaveCount(1);
  await expect(page.locator(".acat-card:visible")).toHaveAttribute("data-id", "quantum");
  await expect(page.locator(".acat-dir.on")).toHaveCount(0);
  const href = await page.locator(".acat-card:visible").getAttribute("href");
  await page.locator("#acat-q").press("Enter");
  await page.waitForURL("**/" + href);
});

test("каталог: оқу прогресі тек басталған академияда, нақты сандармен", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.addInitScript(() => {
    localStorage.setItem("ao17:career", JSON.stringify({ lessons: { c01: { quiz: true, t: Date.now() }, c02: { ck: [1] } } }));
  });
  await page.goto("academies.html?g=prof");
  const card = page.locator('.acat-card[data-id="career"]');
  await expect(card.locator(".acat-prog")).toBeVisible();
  await expect(card.locator(".acat-pt")).toHaveText("1 / 12 сабақ аяқталды, 1 басталды");
  await expect(page.locator(".acat-card.has-prog")).toHaveCount(1);
  await expect(page.locator('.acat-card[data-id="business"] .acat-prog')).toBeHidden();
  expect(errs).toEqual([]);
});

test.describe("негізгі навигация: телефон", () => {
  // 412px: толық атаулар (400px-ке дейін қысқа атаулар көрсетіледі, оны төмендегі 320px тесті тексереді)
  test.use({ viewport: { width: 412, height: 780 }, hasTouch: true, isMobile: true });
  test("төрт бөлім төменде, профиль сол жақ жоғарыда, іздеу оң жақта, мазмұнды жаппайды", async ({ page }) => {
    await blockFonts(page.context());
    const errs = collectErrors(page);
    await page.goto("academies.html");
    const bn = page.locator(".bnav");
    await expect(bn).toBeVisible();
    await expect(bn.locator("a")).toHaveText(["Басты бет", "Академиялар", "Зертхана", "Менің оқуым"], { useInnerText: true });
    await expect(bn.locator('a[aria-current="page"]')).toHaveText("Академиялар", { useInnerText: true });
    // профиль - шапканың сол жақ жоғарғы бұрышында (брендтің алдында), іздеу - оң жағында
    const me = page.locator(".topbar-inner > a.profile-open");
    await expect(me).toBeVisible();
    expect(await page.evaluate(() => document.querySelector(".topbar-inner").firstElementChild.matches("a.profile-open"))).toBe(true);
    const meBox = await me.boundingBox(), brand = await page.locator(".topbar .brand").boundingBox(), search = await page.locator(".topbar .search-open").boundingBox();
    expect(meBox.x + meBox.width).toBeLessThanOrEqual(brand.x + 0.5);
    expect(search.x).toBeGreaterThan(brand.x + brand.width);
    expect(Math.min(meBox.width, meBox.height)).toBeGreaterThanOrEqual(44);
    await expect(page.locator(".topbar .nav a.profile-open")).toHaveCount(0);
    const box = await bn.boundingBox();
    expect(box.y + box.height).toBeLessThanOrEqual(781);
    expect(box.y).toBeGreaterThan(600);
    const pad = await page.evaluate(() => parseFloat(getComputedStyle(document.body).paddingBottom));
    expect(pad).toBeGreaterThanOrEqual(box.height - 1);
    for (const a of await bn.locator("a").all()) {
      const r = await a.boundingBox();
      expect(r.height).toBeGreaterThanOrEqual(44);
      expect(r.x).toBeGreaterThanOrEqual(0);
      expect(r.x + r.width).toBeLessThanOrEqual(413);
    }
    await bn.locator("a", { hasText: "Зертхана" }).click();
    await expect(page).toHaveURL(/lab\.html$/);
    await expect(page.locator('.bnav a[aria-current="page"]')).toHaveText("Зертхана", { useInnerText: true });
    await page.locator(".bnav a", { hasText: "Басты бет" }).click();
    await expect(page).toHaveURL(/(\/|index\.html)$/);
    expect(errs).toEqual([]);
  });
  test("ішкі беттерде бөлімі белгіленеді", async ({ page }) => {
    await blockFonts(page.context());
    const cases = [["academy/career/index.html", "Академиялар"], ["academy/3d/index.html", "Зертхана"], ["detective.html", "Зертхана"],
      ["flashcards.html", "Менің оқуым"], ["academy/study.html", "Менің оқуым"], ["lectures/week-0.html", "Академиялар"]];
    for (const [url, sec] of cases) {
      await page.goto(url);
      await expect(page.locator(".bnav a.on"), url).toHaveText(sec, { useInnerText: true });
      await expect(page.locator(".bnav a.on"), url).toHaveAttribute("aria-current", /^(page|true)$/);
    }
    // жеке кабинет беттерінде төменгі мәзірде белгі жоқ, шапкадағы профиль белгіленеді
    for (const [url, cur] of [["yurt.html", "true"], ["profile.html", "page"]]) {
      await page.goto(url);
      await expect(page.locator(".bnav a.on"), url).toHaveCount(0);
      await expect(page.locator(".topbar a.profile-open"), url).toHaveAttribute("aria-current", cur);
    }
  });
  test("320px-те қысқа атаулар сыяды", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("lab.html");
    await expect(page.locator(".bnav a")).toHaveText(["Басты", "Академия", "Зертхана", "Оқуым"], { useInnerText: true });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    for (const a of await page.locator(".bnav a span:visible").all()) {
      const ok = await a.evaluate((e) => e.scrollWidth <= e.clientWidth + 1);
      expect(ok).toBe(true);
    }
  });
});

test.describe("негізгі навигация: компьютер", () => {
  test.use({ viewport: { width: 1280, height: 800 } });
  test("сол жақтағы ықшам панель: төрт бөлім, мазмұнды жаппайды", async ({ page }) => {
    await blockFonts(page.context());
    const errs = collectErrors(page);
    await page.goto("lab.html");
    const bn = page.locator(".bnav");
    await expect(bn).toBeVisible();
    const box = await bn.boundingBox();
    expect(box.x).toBe(0);
    expect(box.height).toBeGreaterThanOrEqual(700);
    expect(box.width).toBeLessThanOrEqual(96);
    await expect(bn.locator("a")).toHaveCount(4);
    // профиль шапканың сол жақ бұрышында, панельдің оң жағында
    const me = await page.locator(".topbar-inner > a.profile-open").boundingBox();
    expect(me.x).toBeGreaterThanOrEqual(box.width);
    expect(me.x).toBeLessThan((await page.locator(".topbar .brand").boundingBox()).x);
    await expect(bn.locator('a[aria-current="page"]')).toHaveText("Зертхана", { useInnerText: true });
    const top = await page.locator(".topbar").boundingBox();
    expect(top.x).toBeGreaterThanOrEqual(box.width - 1);
    const main = await page.locator("#main").boundingBox();
    expect(main.x).toBeGreaterThanOrEqual(box.width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    await expect(page.locator(".topbar .nav > a[href$='academies.html']")).toBeHidden();
    // шапкада ескі мәтінді сілтемелер жоқ: тек курс ауыстырғышы, іздеу, баптаулар және түс
    for (const a of await page.locator(".topbar .nav > a").all()) await expect(a).toBeHidden();
    for (const sel of [".course-pill", ".search-open", ".prefs-open", ".theme-toggle"]) await expect(page.locator(`.topbar .nav ${sel}`)).toBeVisible();
    // жасырылған беттер жойылған жоқ: курс мәзірінде тұр
    await page.locator(".topbar .course-pill").click();
    const site = page.locator(".cm-site");
    await expect(site).toBeVisible();
    for (const h of ["lectures.html#main", "practice.html", "games.html", "playground.html", "glossary.html"])
      await expect(site.locator(`a[href$="${h}"]`)).toBeVisible();
    await page.keyboard.press("Escape");
    expect(errs).toEqual([]);
  });
});

test("Зертхана: барлық құрал бар бетке апарады, сипаттамасы беттің өзінен", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.goto("lab.html");
  await expect(page.locator("h1")).toHaveText("Қолмен істеп үйрен");
  const cards = page.locator(".lh-card");
  const n = await cards.count();
  expect(n).toBeGreaterThanOrEqual(20);
  await expect(page.locator(".lh-count b").first()).toHaveText(String(n));
  const items = await cards.evaluateAll((as) => as.map((a) => ({ href: a.getAttribute("href"), d: a.querySelector(".lh-desc").textContent })));
  expect(new Set(items.map((x) => x.href)).size).toBe(n);
  for (const { href, d } of items) {
    expect(fs.existsSync(path.join(ROOT, href)), href).toBe(true);
    expect(d.length, href).toBeGreaterThan(20);
  }
  for (const h of ["academy/3d/index.html", "playground.html", "viz.html", "games.html", "detective.html", "flask.html", "debug.html", "projects.html", "academy/waves/index.html"])
    await expect(page.locator(`.lh-card[href="${h}"]`), h).toHaveCount(1);
  const chips = page.locator(".lh-chip");
  await expect(chips).toHaveCount(await page.locator(".lh-sec").count());
  await chips.nth(1).click();
  await expect(page).toHaveURL(/#lh-code$/);
  await addAxe(page);
  const v = await page.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
    .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
  expect(v).toEqual([]);
  expect(errs).toEqual([]);
});
