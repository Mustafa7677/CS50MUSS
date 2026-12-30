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
  await page.goto("index.html");
  const homeCards = await page.locator(".hw-ac").count();
  expect(homeCards).toBeGreaterThan(30);
  await page.goto("academies.html");
  const cards = page.locator(".acat-card");
  await expect(cards).toHaveCount(homeCards);
  await expect(page.locator("#acat-shown")).toHaveText(String(homeCards));
  // алғашқы көрініс: барлық академия алты бағыт бойынша бірден көрінеді, ештеңе басудың керегі жоқ
  await expect(page.locator(".acat-card:visible")).toHaveCount(homeCards);
  await expect(page.locator(".acat-sec:visible")).toHaveCount(6);
  await expect(page.locator(".acat-dir")).toHaveCount(6);
  await expect(page.locator(".acat-all")).toHaveAttribute("aria-pressed", "true");
  // әр картада нақты дерек бар, ал жабысқақ жолақ 64 px-тен биік емес
  for (const t of await page.locator(".acat-card .acat-facts").allInnerTexts()) expect(t).toMatch(/\d+\s\S+/);
  expect((await page.locator(".acat-tools").boundingBox()).height).toBeLessThanOrEqual(64.5);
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
  const visible = page.locator(".acat-card:visible"), all = await page.locator(".acat-card").count();
  await page.fill("#acat-q", "трейдинг");
  await expect(visible).toHaveCount(1);
  await expect(visible.first()).toHaveAttribute("data-id", "trading");
  await expect(page).toHaveURL(/q=%D1%82/);
  await page.fill("#acat-q", "жоқсөзqwerty");
  await expect(visible).toHaveCount(0);
  await expect(page.locator(".acat-empty")).toBeVisible();
  await page.locator("#acat-q").press("Escape");
  await expect(page.locator(".acat-empty")).toBeHidden();
  await expect(visible).toHaveCount(all);   // іздеу бос - қайтадан барлық академия
  await page.click('.acat-dir[data-g="money"]');
  await expect(visible).toHaveCount(3);
  await expect(page.locator('.acat-dir[data-g="money"]')).toHaveAttribute("aria-current", "true");
  await expect(page.locator(".acat-sec:visible")).toHaveCount(1);
  await expect(page).toHaveURL(/g=money/);
  await page.click('.acat-dir[data-g="money"]');   // қайта басса - барлық бағыт
  await expect(visible).toHaveCount(all);
  await expect(page).not.toHaveURL(/g=/);
  await page.selectOption("#acat-for", "s");
  await expect(page).toHaveURL(/for=s/);
  const n = await visible.count();
  expect(n).toBeGreaterThan(3);
  expect(n).toBeLessThan(await page.locator(".acat-card").count());
  for (const f of await visible.evaluateAll((as) => as.map((a) => a.dataset.for))) expect(f).toContain("s");
  // сүзгі мекенжайда: қайта ашқанда сол күй
  await page.goto("academies.html?g=tech&for=c");
  await expect(page.locator('.acat-dir[data-g="tech"]')).toHaveClass(/on/);
  await expect(page.locator("#acat-for")).toHaveValue("c");
  expect(await visible.count()).toBeGreaterThan(0);
  for (const g of await visible.evaluateAll((as) => as.map((a) => a.dataset.g))) expect(g).toBe("tech");
  // жарамсыз параметр елемейді
  await page.goto("academies.html?g=%3Cx%3E&for=zz");
  await expect(page.locator(".acat-dir.on")).toHaveCount(0);
  await expect(page.locator("#acat-for")).toHaveValue("");
  await expect(visible).toHaveCount(all);
  await page.click('.acat-dir[data-g="tech"]');
  await expect(page.locator(".acat-all")).toHaveAttribute("aria-pressed", "false");
  await page.click(".acat-all");
  await expect(visible).toHaveCount(all);
  await expect(page.locator(".acat-all")).toHaveAttribute("aria-pressed", "true");
  // карталар жабысқақ жолақтың астына түседі: axe беттің басынан тексереді
  await page.mouse.move(0, 0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await addAxe(page);
  const v = await page.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
    .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
  expect(v).toEqual([]);
  expect(errs).toEqual([]);
});

test("басты бет пен «Платформа туралы»: каталогқа апаратын сілтемелер сүзгіні ашады, академия саны бірдей", async ({ page }) => {
  await blockFonts(page.context());
  await page.goto("platform.html");
  await expect(page.locator('main a[href="academies.html"]').first()).toBeAttached();
  await page.goto("index.html");
  await expect(page.locator('main a[href="academies.html"]').first()).toBeAttached();
  for (const g of ["edu", "tech", "prof", "uni", "future", "money"]) await expect(page.locator(`a[href="academies.html?g=${g}"]`).first(), g).toBeAttached();
  // «кімге» сілтемелері: сүзгі ашылады, көрінген карта саны сілтемеде жазылған санмен бірдей
  for (const f of ["s", "u"]) {
    await page.goto("index.html");
    const link = page.locator(`main a[href="academies.html?for=${f}"]`).first(), n = parseInt((await link.innerText()).match(/\d+/)[0], 10);
    await link.click();
    await expect(page).toHaveURL(new RegExp(`academies\\.html\\?for=${f}`));
    await expect(page.locator("#acat-for")).toHaveValue(f);
    await expect(page.locator(".acat-card:visible")).toHaveCount(n);
    for (const x of await page.locator(".acat-card:visible").evaluateAll((as) => as.map((a) => a.dataset.for))) expect(x).toContain(f);
  }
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
    await expect(page.locator(`#acat-${g} .acat-n`)).toHaveText(`${list.length} академия`);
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

test("каталог: сүзгілер бірге жұмыс істейді, бос нәтижеден шығу жолы бар, Enter академияға тікелей апарады", async ({ page }) => {
  await blockFonts(page.context());
  await page.goto("academies.html?g=edu");
  await page.fill("#acat-q", "кванттық");   // «Білім» бағытында жоқ: бос нәтиже басқа бағытта бар екенін айтады
  await expect(page).toHaveURL(/g=edu&q=/);
  await expect(page.locator(".acat-card:visible")).toHaveCount(0);
  await expect(page.locator("#acat-shown")).toHaveText("0");
  await page.locator(".acat-empty button", { hasText: "Барлық бағыттан көрсету: 1" }).click();
  await expect(page.locator(".acat-card:visible")).toHaveCount(1);
  await expect(page.locator(".acat-card:visible")).toHaveAttribute("data-id", "quantum");
  await expect(page.locator(".acat-dir.on")).toHaveCount(0);
  const href = await page.locator(".acat-card:visible").getAttribute("href");
  await page.locator("#acat-q").press("Enter");
  await page.waitForURL("**/" + href);
});

test("каталог: бағыт пен «кімге» бірге бос болса, біреуін ғана алуға болады; қысқа сөз басқа сөздің ішінен табылмайды", async ({ page }) => {
  await blockFonts(page.context());
  await page.goto("academies.html?g=prof&for=s");
  await expect(page.locator(".acat-card:visible")).toHaveCount(0);
  const n = await page.locator('.acat-card[data-for*="s"]').count();
  await expect(page.locator(".acat-empty button")).toHaveText([`Оқушыға: ${n} академия`, "Кәсіп: 4 академия"]);
  await page.locator(".acat-empty button").first().click();
  await expect(page.locator(".acat-card:visible")).toHaveCount(n);
  await expect(page.locator("#acat-for")).toHaveValue("s");
  await expect(page).toHaveURL(/academies\.html\?for=s$/);
  await page.goto("academies.html?q=" + encodeURIComponent("it"));   // «security», «digital» емес
  for (const q of await page.locator(".acat-card:visible").evaluateAll((as) => as.map((x) => x.dataset.q))) expect(q).toMatch(/(^|[^\p{L}\p{N}])it/u);
  await expect(page.locator('.acat-card[data-id="security"]')).toBeHidden();
});

test("каталог: орысша пернетақтамен терілген сөз табылады, сабақ іздеуіне өтуге болады", async ({ page }) => {
  await blockFonts(page.context());
  await page.goto("academies.html");
  const visible = page.locator(".acat-card:visible");
  for (const [q, id] of [["каржылык сауаттылык", "finance"], ["киберкауипсиздик", "security"], ["гылыми зерттеу", "research"], ["КВАНТТЫК", "quantum"]]) {
    await page.fill("#acat-q", q);
    await expect(visible, q).toHaveCount(1);
    await expect(visible.first(), q).toHaveAttribute("data-id", id);
  }
  // академия атауында жоқ сөз: сол сөзбен сайт іздеуі ашылады
  await page.fill("#acat-q", "рекурсия");
  await expect(visible).toHaveCount(0);
  await page.locator(".acat-empty button", { hasText: "сабақтардан іздеу" }).click();
  await expect(page.locator(".search-modal input")).toHaveValue("рекурсия");
  await expect(page.locator(".search-results [role=option]").first()).toBeVisible();
});

test("каталог: ?g= бағыттың басына апарады, телефонда бір қатарда бір карта, жолақ жабысып тұрады", async ({ page }) => {
  await blockFonts(page.context());
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto("academies.html?g=uni");
  await expect(page.locator(".acat-card:visible")).toHaveCount(7);
  const head = page.locator("#acat-uni h2");
  await expect(head).toBeInViewport();
  const bar = await page.locator(".acat-tools").boundingBox();
  expect(bar.height).toBeLessThanOrEqual(64.5);
  await expect.poll(async () => (await head.boundingBox()).y).toBeGreaterThanOrEqual(bar.y + bar.height - 1);   // тақырып жолақтың астында қалмайды
  await expect.poll(async () => { const b = await page.locator(".acat-tools").boundingBox(), c = await page.locator(".acat-more").boundingBox(); return Math.abs(c.y - b.y - b.height); }).toBeLessThanOrEqual(12);   // нәтиже жолақтың тура астынан басталады
  await expect.poll(async () => Math.round((await page.locator(".acat-tools").boundingBox()).y)).toBeLessThanOrEqual(62);
  await page.click(".acat-all");
  await page.evaluate(() => document.querySelector("#acat-future").scrollIntoView());
  await expect.poll(async () => Math.round((await page.locator(".acat-tools").boundingBox()).y)).toBeLessThanOrEqual(62);
  const xs = await page.locator("#acat-future .acat-card").evaluateAll((as) => as.map((a) => a.getBoundingClientRect()).map((r) => [Math.round(r.left), Math.round(r.width)]));
  expect(new Set(xs.map(String)).size).toBe(1);   // бәрі бірдей енде: жарты жолдық жалғыз карта қалмайды
  // сүзгі басылғанда батырма саусақ астынан жылжымайды (телефон мен планшет)
  for (const width of [390, 768]) {
    await page.setViewportSize({ width, height: 780 });
    await page.goto("academies.html");
    const at = () => page.locator(".acat-full").boundingBox(), was = await at();
    await page.click(".acat-full");
    await expect(page.locator("#acat-lbl")).toContainText("барлық форматы бар");
    const now = await at();
    expect([Math.round(now.x), Math.round(now.y)], `${width}`).toEqual([Math.round(was.x), Math.round(was.y)]);
  }
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto("academies.html");
  // телефонда сүзгілердің атауы жазылған, бір қатарда тұр
  await page.evaluate(() => window.scrollTo(0, 0));
  const f = [await page.locator(".acat-aud").boundingBox(), await page.locator(".acat-full").boundingBox()];
  await expect(page.locator(".acat-more")).toContainText(/Кімге:[\s\S]*Барлық форматы бар/, { useInnerText: true });
  expect(Math.abs(f[0].y - f[1].y)).toBeLessThanOrEqual(1);
  for (const b of f) expect(b.height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});

test("каталог JavaScript-сіз: барлық академия көрінеді, жұмыс істемейтін сүзгі көрсетілмейді", async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await ctx.newPage();
  await page.goto("academies.html");
  expect(await page.locator(".acat-card:visible").count()).toBeGreaterThan(30);
  await expect(page.locator(".acat-dir:visible")).toHaveCount(6);
  for (const s of [".acat-search", ".acat-all", ".acat-more"]) await expect(page.locator(s)).toBeHidden();
  await ctx.close();
});

test("каталог: әр картада «не істей аласың» мен кімге; «кіру керек» қақпаның ережесінен; форматы түгел сүзгісі", async ({ page }) => {
  await blockFonts(page.context());
  await page.goto("academies.html");
  const rows = await page.locator(".acat-card").evaluateAll((as) => as.map((a) => ({ id: a.dataset.id, f: a.dataset.for, can: a.querySelector(".acat-can").textContent,
    tags: [...a.querySelectorAll(".acat-tags > span:not(.sr-only)")].map((x) => x.textContent), lock: !!a.querySelector(".acat-lock"), full: !!a.dataset.full })));
  expect(new Set(rows.map((r) => r.can)).size).toBe(rows.length);
  const T = { s: "Мектеп", u: "Студент", c: "Маман" };
  for (const r of rows) { expect(r.can, r.id).toMatch(/сың|сің/); expect(r.tags, r.id).toEqual([..."suc"].filter((k) => r.f.includes(k)).map((k) => T[k])); }
  const { execFileSync } = require("child_process");   // бірінші сабағы қақпада жабық академиялар ғана белгіленген
  const first = { programming: "lectures/week-0.html", en: "en/lectures/week-0.html", math: "math/lectures/week-0.html", cs: "academy/m01/l01.html", ielts: "academy/ielts/lesson-how-ielts-works.html", sat: "academy/sat/lesson-percentages.html", session: "academy/session/index.html", codeexam: "academy/codeexam/c01.html", finance: "academy/finance/f01.html" };
  const shut = JSON.parse(execFileSync("python3", ["-B", "-c", "import sys,json;sys.path.insert(0,'tools');import gate;print(json.dumps({k:bool(gate.page_rule(v)) for k,v in json.loads(sys.argv[1]).items()}))", JSON.stringify(first)], { cwd: ROOT, encoding: "utf8" }));
  for (const [id, v] of Object.entries(shut)) expect(rows.find((r) => r.id === id).lock, id).toBe(v);
  await expect(page.locator(".acat-hero")).not.toContainText("тіркелу керек емес");
  // «Барлық форматы бар»: саны батырмадағыдай, мекенжайда сақталады, басқа сүзгімен бірге жүреді
  const full = page.locator(".acat-full"), visible = page.locator(".acat-card:visible"), n = rows.filter((r) => r.full).length;
  await expect(full.locator("b")).toHaveText(String(n));
  await full.click();
  await expect(full).toHaveAttribute("aria-pressed", "true");
  await expect(visible).toHaveCount(n);
  await expect(page).toHaveURL(/full=1/);
  for (const t of await visible.locator(".acat-fmt").allInnerTexts()) expect(t).toBe("8 формат");
  await expect(page.locator("#acat-edu .acat-n")).toHaveText("3 / 9 академия");
  await page.goto("academies.html?full=1&g=tech");   // бос нәтиже: формат сүзгісін алуды ұсынады
  await expect(visible).toHaveCount(0);
  await page.locator(".acat-empty button", { hasText: "Форматына қарамай көрсету: 7" }).click();
  await expect(visible).toHaveCount(7);
  await expect(full).toHaveAttribute("aria-pressed", "false");
  // кірген адамға белгі көрінбейді
  await page.evaluate(() => localStorage.setItem("ao17:auth", "{}"));
  await page.goto("academies.html");
  await expect(page.locator(".acat-lock").first()).toBeHidden();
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
    // шапка панельді қайталамайды: онда панельде жоқ үш бөлім ғана, курс ауыстырғышы, іздеу, баптаулар және түс
    await expect(page.locator(".topbar .nav > a:visible")).toHaveText(["Форматтар", "Жаттығу", "Лекциялар"]);
    expect(await page.locator(".topbar .nav > a:visible").evaluateAll((as) => as.map((a) => a.getAttribute("href")))).toEqual(["formats.html", "practice.html", "lectures.html#main"]);
    await expect(page.locator(".topbar .nav > a.nv-r")).toHaveCount(2);
    // панельдегі атау 84px-ке сыяды
    for (const a of await bn.locator("a").all()) expect(await a.evaluate((e) => e.scrollWidth <= e.clientWidth), await a.textContent()).toBe(true);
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

test("бет ені бір: жоғарғы жолақ, футер, басты бет, каталог, форматтар мен академия беті бір сызықтан басталады", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 850 });
  for (const [url, sel] of [["index.html", ".hw-in"], ["academies.html", "main.acat"], ["formats.html", "main.wlb"], ["academy/finance/index.html", "#main"], ["lab.html", ".lhub"]]) {
    await page.goto(url);
    const x = await page.evaluate((s) => [".topbar-inner", ".footer-inner", s].map((q) => { const e = document.querySelector(q), r = e.getBoundingClientRect(), c = getComputedStyle(e); return [Math.round(r.left + parseFloat(c.paddingLeft)), Math.round(r.right - parseFloat(c.paddingRight))].join("-"); }), sel);
    expect(new Set(x).size, `${url}: ${x.join(" | ")}`).toBe(1);
  }
  // тақырып пен іздеу белгілері - сызба, қаріптің таңбасы емес
  await expect(page.locator(".topbar .search-open .ico svg")).toHaveCount(1);
  await expect(page.locator(".topbar .theme-toggle svg")).toHaveCount(1);
  await page.click(".theme-toggle");
  await expect(page.locator(".topbar .theme-toggle svg circle")).toHaveCount(1);   // қараңғыда - күн
});
