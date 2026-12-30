// © 2026 AO17 командасы. All Rights Reserved.
// Сайт іздеуі (assets/js/main.js initSearch, assets/js/ao-catalog.js): алдымен академиялар, сосын сабақтар, лекциялар, ұғымдар.
// Тексереміз: топтардың реті, қазақ әрпінсіз терілген сөз, жалғау мен бір әріптік қате, пернетақта, тірі есеп, соңғы іздеулер тек
// осы құрылғыда, үлкен индекс сөз жазылғанша жүктелмейді, AO17Search.open(мәтін) және ?search=, бос іздеудің алғашқы экраны, axe.
const { test, expect } = require("@playwright/test");
const { blockFonts, collectErrors, addAxe } = require("../support/helpers");

const groups = (page) => page.locator(".search-results [role=group]").evaluateAll((gs) => gs.map((g) => g.getAttribute("aria-label")));
const first = (page, g) => page.locator(`.search-results [role=group][aria-label="${g}"] [role=option]`).first();
const settled = (page) => expect(page.locator(".sr-live")).toHaveText(/^(?!.*жатыр).*(\d+ (академия|сабақ|лекция бөлімі|ұғым)|табылмады)/, { timeout: 20_000 });   // лекциялар да ізделіп болды
async function start(page, url = "about.html") {
  await blockFonts(page.context());
  await page.goto(url);
}
async function ask(page, q) {
  await page.evaluate((t) => window.AO17Search.open(t), q);
  await expect(page.locator(".search-modal input")).toHaveValue(q);
  await settled(page);
}

test("іздеу: академия бірінші, сосын сабақ, лекция, ұғым; әр топтың атауы бар", async ({ page }) => {
  await start(page);
  const errs = collectErrors(page);
  const want = [["бизнес", "business", /academy\/business\//], ["несие", "finance", /academy\/finance\//], ["кубит", "quantum", /academy\/quantum\//], ["Python", null, /week-|academy\//], ["сұхбат", "career", /academy\/|en\/lectures/]];
  for (const [q, id, lesson] of want) {
    await ask(page, q);
    const g = await groups(page);
    expect(g.slice(0, 2), q).toEqual(["Академиялар", "Сабақтар"]);
    expect(g, q).toEqual(["Академиялар", "Сабақтар", "Лекциялар", "Ұғымдар"].filter((x) => g.includes(x)));
    await expect(first(page, "Академиялар"), q).toHaveAttribute("href", id ? new RegExp(`academy/${id}/`) : /programming\.html$/);
    await expect(first(page, "Сабақтар"), q).toHaveAttribute("href", lesson);
  }
  await ask(page, "рекурсия");
  expect(await groups(page)).toEqual(["Академиялар", "Сабақтар", "Лекциялар", "Ұғымдар"]);
  await expect(page.locator(".sr-live")).toHaveText(/^\d+ академия, \d+ сабақ, \d+ лекция бөлімі, \d+ ұғым$/);
  expect(errs).toEqual([]);
});

test("іздеу: орысша пернетақта, жалғау, бір әріптік қате, орысша сөз", async ({ page }) => {
  await start(page);
  for (const [q, id] of [["каржылык сауаттылык", "finance"], ["сухбат", "career"], ["киберкауипсиздик", "security"], ["бизнесті", "business"], ["кваннтық", "quantum"], ["кредит", "finance"]]) {
    await ask(page, q);
    await expect(first(page, "Академиялар"), q).toHaveAttribute("href", new RegExp(`/${id}/`));
  }
  await expect(page.locator(".sr-live")).toContainText("«несие» бойынша");   // не ізделгені айтылады
  await ask(page, "сухбат");
  await expect(page.locator('.search-results [aria-label="Сабақтар"] mark').first()).toHaveText("сұхбат");   // түпнұсқа жазылуы белгіленеді
});

test("іздеу: пернетақтамен таңдау, Enter ашады, Esc жауып фокусты қайтарады, фокус терезеден шықпайды", async ({ page }) => {
  await start(page);
  await page.locator(".search-open").focus();
  await page.keyboard.press("Enter");
  const input = page.locator(".search-modal input");
  await expect(input).toBeFocused();
  await expect(input).toHaveAttribute("role", "combobox");
  await page.keyboard.type("сұхбат");
  await settled(page);
  const active = page.locator(".search-results [role=option][aria-selected=true]");
  await expect(active).toHaveCount(1);
  await expect(input).toHaveAttribute("aria-activedescendant", await active.getAttribute("id"));
  const one = await active.getAttribute("href");
  await page.keyboard.press("ArrowDown");
  await expect(active).toHaveCount(1);
  const two = await active.getAttribute("href");
  expect(two).not.toBe(one);
  await page.keyboard.press("ArrowUp");
  expect(await active.getAttribute("href")).toBe(one);
  await page.keyboard.press("ArrowUp");   // басынан соңына айналады
  await expect(page.locator(".search-results [role=option]").last()).toHaveAttribute("aria-selected", "true");
  for (let i = 0; i < 16; i++) { await page.keyboard.press("Tab"); expect(await page.evaluate(() => !!document.activeElement.closest(".search-box"))).toBe(true); }
  await page.keyboard.press("Escape");
  await expect(page.locator(".search-modal")).toBeHidden();
  await expect(page.locator(".search-open")).toBeFocused();
  await page.keyboard.press("Control+k");
  await page.keyboard.type("несие");
  await expect(active).toHaveAttribute("href", /academy\/finance\//);
  await page.keyboard.press("Enter");
  await page.waitForURL(/academy\/finance\/(index\.html)?$/);
});

test("іздеу: академия тізімі ашылғанда, үлкен индекс тек сөз жазылғанда жүктеледі", async ({ page }) => {
  const got = [];
  page.on("request", (r) => { const m = r.url().match(/(ao-catalog|search-index|glossary)\.js/); if (m) got.push(m[1]); });
  await start(page);
  await page.waitForTimeout(300);
  expect(got).toEqual([]);
  await page.keyboard.press("Control+k");
  await expect(page.locator(".sr-dirs [role=option]")).toHaveCount(6);
  await page.keyboard.type("к");
  await page.waitForTimeout(600);
  expect(got).toEqual(["ao-catalog"]);
  await page.keyboard.type("убит");
  await settled(page);
  expect([...got].sort()).toEqual(["ao-catalog", "glossary", "search-index"]);
});

test("іздеу: бос экран бағыттар мен жалғастыруды ұсынады; соңғы іздеулер тек таңдағанда сақталады, тазаланады", async ({ page }) => {
  await start(page);
  await page.evaluate(() => {
    localStorage.setItem("ao17:finance", JSON.stringify({ lessons: { f01: { quiz: true, t: 1 }, f03: { ck: [1], t: 2 } } }));
    localStorage.setItem("cs50kz:progress", JSON.stringify({ read: { "python:week-0": 1 } }));
  });
  await page.reload();
  await page.keyboard.press("Control+k");
  await expect.poll(() => groups(page)).toEqual(["Жалғастыру", "Мысалы", "Алты бағыт"]);
  await expect(page.locator('.search-results [aria-label="Жалғастыру"] a')).toHaveCount(2);
  await expect(page.locator('.search-results [aria-label="Жалғастыру"] a').first()).toHaveAttribute("href", /academy\/finance\/f03\.html$/);
  await expect(page.locator(".sr-dirs a").first()).toHaveAttribute("href", /academies\.html\?g=edu$/);
  // мысалды басса, сол сөзбен ізделеді; іздеудің өзі ештеңе сақтамайды
  await page.locator(".sr-chip", { hasText: "кубит" }).click();
  await expect(page.locator(".search-modal input")).toHaveValue("кубит");
  await settled(page);
  expect(await page.evaluate(() => localStorage.getItem("aosearch:recent"))).toBeNull();
  await page.keyboard.press("Enter");
  await page.waitForURL(/academy\/quantum\//);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("aosearch:recent")))).toEqual(["кубит"]);
  await page.keyboard.press("Control+k");
  await expect(page.locator('.search-results [aria-label="Соңғы іздеулер"] .sr-chip').first()).toHaveText("кубит");
  await page.locator(".sr-chip", { hasText: "Тізімді тазалау" }).click();
  expect(await page.evaluate(() => localStorage.getItem("aosearch:recent"))).toBeNull();
  await expect(page.locator('.search-results [aria-label="Мысалы"]')).toHaveCount(1);
});

test("іздеу: ?search= мәтінмен ашылады және бет ашылғанда ештеңе сақталмайды; табылмаса бағыттар ұсынылады", async ({ page }) => {
  await blockFonts(page.context());
  await page.goto("about.html");
  // main.js алғашқы кіру күнін кідіріспен жазады: «дейінгі» күй содан кейін алынады
  await expect.poll(() => page.evaluate(() => localStorage.getItem("cs50kz:first"))).not.toBeNull();
  const before = await page.evaluate(() => Object.keys(localStorage).sort());
  await page.goto("about.html?search=" + encodeURIComponent("трейдинг"));
  await expect(page.locator(".search-modal input")).toHaveValue("трейдинг");
  await expect(first(page, "Академиялар")).toHaveAttribute("href", /academy\/trading\//);
  await settled(page);
  expect(await page.evaluate(() => Object.keys(localStorage).sort())).toEqual(before);
  await page.fill(".search-modal input", "<img src=x onerror=alert(1)>zzqq");
  await expect(page.locator(".search-hint")).toContainText("табылмады");
  await expect(page.locator(".search-results img")).toHaveCount(0);
  await expect(page.locator(".sr-dirs a")).toHaveCount(6);
  await expect(page.locator(".sr-live")).toHaveText("Ештеңе табылмады");
});

test("іздеу: қысқа сөз басқа сөздің ішінен табылмайды, қате сөздің түзетілгені қазақша жазылуымен айтылады", async ({ page }) => {
  await start(page);
  await ask(page, "ЖИ");   // «жиын», «жиынтық» емес
  await expect(first(page, "Академиялар")).toHaveAttribute("href", /academy\/ailit\//);
  await expect(first(page, "Сабақтар").locator(".sr-h")).toHaveText(/(^|[^\p{L}])ЖИ($|[^\p{L}])/u);
  for (const g of ["Академиялар", "Сабақтар", "Лекциялар"]) for (const t of await page.locator(`.search-results [aria-label="${g}"] mark`).allTextContents()) expect(t).toMatch(/^жи$/i);
  for (const t of await page.locator('.search-results [aria-label="Лекциялар"] .sr-t').allTextContents()) expect(t).toMatch(/(^|[^\p{L}])ЖИ($|[^\p{L}])/iu);   // үзінді табылған сөздің өзін көрсетеді
  await ask(page, "ҰБТ");   // «кубты» емес
  await expect(page.locator(".sr-live")).toContainText("«математика» бойынша");
  await ask(page, "хакер");
  await expect(page.locator(".sr-live")).toContainText("«киберқауіпсіздік» бойынша");
  await ask(page, "constructor");
  await ask(page, "3×3 анықтауыш");   // формула нәтижеде оқылатын мәтін: «$» пен «\\times» көрінбейді
  await ask(page, "анықтауыш");
  await expect(first(page, "Академиялар")).toHaveAttribute("href", /\/math\//);   // сабақ саны тең болса, атауы дәлірек сәйкес келгені бірінші
  expect(await page.locator(".search-results").innerText()).not.toMatch(/\$|\\times/);
});

test("іздеу: тізім келгенше басылған Enter жоғалмайды; Ctrl+K қайта басылса жазылғаны қалады; жетістік терезе жабылғанда ғана белгіленеді", async ({ page }) => {
  await page.route(/ao-catalog\.js/, async (r) => { await new Promise((s) => setTimeout(s, 900)); await r.continue(); });
  await start(page);
  const used = () => page.evaluate(() => (JSON.parse(localStorage.getItem("cs50kz:used") || "{}").search ? 1 : 0));
  await page.keyboard.press("Control+k");
  await page.keyboard.type("бизнес", { delay: 60 });
  await expect(page.locator(".search-modal input")).toHaveValue("бизнес");
  await page.keyboard.press("Control+k");
  await expect(page.locator(".search-modal input")).toHaveValue("бизнес");
  expect(await used()).toBe(0);
  await page.keyboard.press("Escape");
  expect(await used()).toBe(1);
  await page.reload();
  await page.keyboard.press("Control+k");
  await page.keyboard.type("несие", { delay: 60 });
  await page.keyboard.press("Enter");
  await page.waitForURL(/academy\/finance\//);
});

test("іздеу: лекция индексі жүктелмесе, ол туралы айтылады да, келесі іздеуде қайта көреді; бүлінген жазба бөгемейді", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("aosearch:recent", JSON.stringify([null, {}, "<img src=x>", "кубит"])));
  await page.route(/search-index\.js/, (r) => r.abort());
  await start(page);
  await page.evaluate(() => window.AO17Search.open());
  await expect(page.locator('.search-results [aria-label="Соңғы іздеулер"] .sr-chip')).toHaveText(["<img src=x>", "кубит", "Тізімді тазалау"]);
  await page.fill(".search-modal input", "рекурсия");
  await expect(page.locator(".sr-live")).toContainText("лекциялар жүктелмеді", { timeout: 15_000 });
  await page.fill(".search-modal input", "Cyberchase");
  await expect(page.locator(".search-hint")).toContainText("Лекциялар жүктелмеді");
  await page.unroute(/search-index\.js/);
  await page.fill(".search-modal input", "рекурсия");
  await expect(page.locator(".sr-live")).toContainText(/\d+ лекция бөлімі/, { timeout: 20_000 });
});

test("іздеу: жабық платформада қонаққа «жүктелмеді» емес, кіру сілтемесі шығады", async ({ page }) => {
  await page.addInitScript(() => { window.AO_GATED = ["assets/data/search-index.js"]; });
  await page.route(/supabase|assets\/js\/ao\.js/, (r) => r.abort());
  await start(page);
  await page.evaluate(() => window.AO17Search.open());
  await page.fill(".search-modal input", "рекурсия");
  await expect(page.locator(".sr-live")).toContainText("лекциялардан іздеу үшін сайтқа кір", { timeout: 15_000 });
  await expect(page.locator('.search-results a[href$="login.html"]')).toContainText("Сайтқа кірсең");
  await page.fill(".search-modal input", "Cyberchase");
  await expect(page.locator(".search-hint")).toContainText("Академиялар мен олардың сабақтарынан ізделді");
  await expect(page.locator('.search-results a[href$="login.html"]')).toBeVisible();
  await expect(page.locator(".search-modal")).not.toContainText("жүктелмеді");
});

test("мәзір: Tab мәзірден шықса, ол жабылады; компас басталмаған академияның өз бетінде өзіне сілтемейді", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 800 });
  await start(page, "academy/finance/index.html");
  await page.click(".course-pill");
  await expect(page.locator('.cm-dir[aria-expanded="true"]')).toHaveAttribute("data-g", "money");
  await page.locator("#course-menu a:visible").last().focus();
  await expect(page.locator("#course-menu")).toBeVisible();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(page.locator("#course-menu")).toBeHidden();
  await page.click(".compass");
  await expect(page.locator(".compass-panel .cp-here")).toContainText("Қаржылық сауаттылық академиясы");
  await expect(page.locator('.compass-panel a[href*="academy/finance/"]')).toHaveCount(0);
});

for (const [w, h, theme] of [[390, 780, "dark"], [1366, 800, "light"]]) test(`іздеу мен мәзір: axe таза, терезе экранға сыяды (${w}px, ${theme})`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
  await start(page);
  await addAxe(page);
  const scan = (sel) => page.evaluate(async (s) => (await axe.run(document.querySelector(s), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
    .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`), sel);
  const fits = async (sel) => {
    const b = await page.locator(sel).boundingBox();
    expect(b.x).toBeGreaterThanOrEqual(0);
    expect(b.x + b.width).toBeLessThanOrEqual(w + 0.5);
    expect(b.y + b.height).toBeLessThanOrEqual(h + 0.5);
    const small = await page.locator(`${sel} :is(a, button, [role=option])`).evaluateAll((as) => as.map((a) => [a.textContent.trim().slice(0, 30), a.getBoundingClientRect()]).filter(([, r]) => r.width && (r.height < 43.5 || r.width < 43.5)).map(([t]) => t));
    expect(small).toEqual([]);
  };
  await page.evaluate(() => window.AO17Search.open());
  await expect(page.locator(".sr-dirs [role=option]")).toHaveCount(6);
  await page.waitForTimeout(300);
  expect(await scan(".search-modal")).toEqual([]);
  await fits(".search-box");
  await ask(page, "Python");
  expect(await scan(".search-modal")).toEqual([]);
  await fits(".search-box");
  await page.keyboard.press("Escape");
  await page.click(".course-pill");
  await page.click('.cm-dir[data-g="tech"]');
  await expect(page.locator(".cm-tech .cm-ac").first()).toBeVisible();
  await page.waitForTimeout(300);
  expect(await scan("#course-menu")).toEqual([]);
  await fits("#course-menu");
});
