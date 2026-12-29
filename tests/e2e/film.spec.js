// © 2026 AO17 командасы. All Rights Reserved.
// «Шақыру» интерактивті тарихи фильмі (film/index.html): бір уақыт ойнатқышы, скролл/перне/шкала, қозғалыс азайту,
// архив пен реконструкцияның белгісі, телефон композициясы, финалда басты беттегі барлық академия (үш постер-есік және қақпалар).
const { test, expect } = require("@playwright/test");
const { blockFonts, collectErrors } = require("../support/helpers");

const T = (page) => page.evaluate(() => window.AO17Film.t);
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..", "..");
// басты беттің «Шаңырақтан өтсең - N қақпа» сахнасындағы академиялар (tools/make_film.py финалды осыдан құрады)
const HOME = (() => {
  const t = fs.readFileSync(path.join(ROOT, "platform.html"), "utf8");
  const s = t.slice(t.indexOf('id="academies"'), t.indexOf('id="scene-code"'));
  return [...s.matchAll(/<a class="ac-card[^"]*"(?: id="[^"]*")? href="([^"]+)"/g)].map((m) => "../" + m[1]);
})();

test("фильм өзі жүреді; скролл алға-артқа жүргізеді, тоқтаған соң сол жерден жалғасады; перне мен «Өткізу»", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("film/index.html");
  await page.waitForFunction(() => window.AO17Film);
  await expect.poll(() => T(page)).toBeGreaterThan(0.5);                       // autoplay
  await page.mouse.move(640, 360);
  for (let i = 0; i < 10; i++) await page.mouse.wheel(0, 200);
  await expect.poll(() => T(page)).toBeGreaterThan(10);                         // скролл алға
  const held = await T(page);
  await expect.poll(() => T(page), { timeout: 5000 }).toBeGreaterThan(held + 0.8); // скролл біткен соң фильм жалғасады
  for (let i = 0; i < 12; i++) await page.mouse.wheel(0, -250);
  await expect.poll(() => T(page)).toBeLessThan(3);                             // кері скролл - алдыңғы сахна
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => T(page)).toBeGreaterThan(6);                          // келесі тарау
  await expect(page.locator("#capCh")).toHaveText("Үш сұрақ");
  await page.click("#skip");
  await expect.poll(() => T(page)).toBeGreaterThan(70);                         // финал
  const worlds = page.locator("#s8 .world");
  await expect(worlds).toHaveCount(3);
  expect(await worlds.evaluateAll((a) => a.map((n) => n.getAttribute("href")))).toEqual(["../programming.html", "../math/", "../en/"]);
  expect(errs).toEqual([]);
});

test("финал: басты беттегі әр академия бар (үш есік + қақпалар), сан сөзбен, сілтемелер жұмыс істейді, қақпалар бір-бірлеп жанады", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("film/index.html");
  await page.waitForFunction(() => window.AO17Film);
  expect(HOME.length).toBeGreaterThanOrEqual(22);
  const hrefs = await page.locator("#s8 .fin a").evaluateAll((a) => a.map((n) => n.getAttribute("href")));
  expect([...hrefs].sort()).toEqual([...HOME].sort());                        // басты беттегідей: артық та, кем де емес
  const gates = page.locator("#s8 .gate");
  await expect(gates).toHaveCount(HOME.length - 3);
  for (const h of hrefs) expect(fs.existsSync(path.join(ROOT, "film", h, h.endsWith("/") ? "index.html" : "")), h).toBe(true);
  // әр қақпаның атауы (aria-label), бейнесі және тобы бар; топтар басты беттегідей
  const info = await gates.evaluateAll((a) => a.map((g) => ({ name: g.getAttribute("aria-label"), svg: !!g.querySelector(".em svg *"), grp: g.closest(".grp").getAttribute("aria-label") })));
  info.forEach((x) => { expect(x.name.length, JSON.stringify(x)).toBeGreaterThan(2); expect(x.svg, x.name).toBe(true); });
  expect([...new Set(info.map((x) => x.grp))].sort()).toEqual(["8D академиясы", "Ағылшын тіліндегі академия", "Болашақ академиялары", "Дағды академиялары", "Информатика және емтихан", "Кәсіби IT академиялары", "Нарық: трейдинг және акциялар", "Технология академиялары", "Университет студентіне"]);
  const words = { 22: "жиырма екі", 23: "жиырма үш", 28: "жиырма сегіз", 29: "жиырма тоғыз", 30: "отыз", 31: "отыз бір", 32: "отыз екі", 33: "отыз үш", 34: "отыз төрт", 35: "отыз бес" };
  await expect(page.locator("#s8 .lead")).toContainText(`Бір шаңырақ - ${words[HOME.length]} академия`);
  // финалдың басында қақпалар әлі жанбаған, соңында бәрі көрінеді
  const s8a = await page.evaluate(() => window.AO17Film.END - 8.9);
  await page.evaluate((v) => window.AO17Film.seek(v, false), s8a + 0.3);
  await expect.poll(() => gates.last().evaluate((g) => +getComputedStyle(g).opacity)).toBeLessThan(0.2);
  await page.evaluate(() => window.AO17Film.seek(window.AO17Film.END - 0.01, false));
  await expect.poll(() => gates.evaluateAll((a) => Math.min(...a.map((g) => +getComputedStyle(g).opacity)))).toBe(1);
  // финалда бәрі экранда, панель жылжымайды (1280×720)
  const r = await page.evaluate(() => {
    const f = document.querySelector("#s8 .fin"), b = [...f.querySelectorAll("a")].map((a) => a.getBoundingClientRect());
    return { scroll: f.scrollHeight - f.clientHeight, top: Math.min(...b.map((x) => x.top)), bottom: Math.max(...b.map((x) => x.bottom)), enter: document.querySelector("#s8 .enter").getBoundingClientRect().top };
  });
  expect(r.scroll).toBeLessThanOrEqual(1);
  expect(r.bottom).toBeLessThan(r.enter);
  // Tab: қақпаға фокус түседі, ол көрінеді
  await page.locator("#s8 .gate").first().focus();
  await expect(page.locator("#s8 .gate").first()).toBeFocused();
  expect(errs).toEqual([]);
});

test("тарих адал: әр тарауда дерек көзі; архив пен реконструкция бөлек белгіленген; әр архив суретінің дерек көзі жазылған", async ({ page }) => {
  await blockFonts(page.context());
  await page.goto("film/index.html");
  const src = await page.locator("#stage .sc").evaluateAll((s) => s.map((n) => n.dataset.src));
  expect(src.length).toBe(9);
  src.forEach((v) => expect(v && v.length).toBeGreaterThan(3));
  for (const id of ["s2", "s3", "s4", "s6"]) expect(await page.locator(`#${id}`).getAttribute("data-src")).toContain("архив");
  await expect(page.locator("#s2 .tag")).toContainText("РЕКОНСТРУКЦИЯ");   // петиция беті - қайта жасалған
  await expect(page.locator("#s3 .tag")).toContainText("АРХИВ");           // «Оян, қазақ!» мұқабасы - түпнұсқа көшірме
  await expect(page.locator("#s4 .tag")).toContainText("22 наурыз 1913");  // «Қазақ» газетінің нақты нөмірі
  // әр сурет сипатталған; үш тұлғаның портреті бар
  const alts = await page.locator("#stage img").evaluateAll((im) => im.map((i) => i.alt));
  alts.forEach((a) => expect(a.length).toBeGreaterThan(10));
  for (const n of ["Әлихан Бөкейхан", "Ахмет Байтұрсынұлы", "Міржақып Дулатұлы"]) expect(alts.some((a) => a.startsWith(n))).toBe(true);
  // фильмдегі әр архив файлының дерек көзі мен лицензиясы бар
  const fs = require("fs"), path = require("path");
  const root = path.join(__dirname, "..", "..");
  const credits = JSON.parse(fs.readFileSync(path.join(root, "assets/data/film-media.json"), "utf8"));
  for (const f of fs.readdirSync(path.join(root, "assets/img/film"))) {
    const c = credits[f.replace(/\.jpg$/, "")];
    expect(c, f).toBeTruthy();
    expect(c.license).toMatch(/Public domain|CC|рұқсатымен/);
    expect(c.file).toBe(`assets/img/film/${f}`);
  }
  await expect(page.locator("#s2 .lead")).toContainText("14 500");
  await expect(page.locator("#s6 .lead")).toContainText("5-13 желтоқсан 1917");
});

test("қозғалыс азайтылса: фильм өзі жүрмейді, камера қозғалмайды, тараулар шкаладан ауысады", async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  await blockFonts(ctx);
  const page = await ctx.newPage();
  await page.goto("film/index.html");
  await page.waitForFunction(() => window.AO17Film);
  await expect(page.locator("html")).toHaveClass(/still/);
  await page.waitForTimeout(1200);
  expect(await T(page)).toBe(0);
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => T(page)).toBeGreaterThan(6);
  expect(await page.locator("#s1 .cam").evaluate((n) => getComputedStyle(n).transform)).toBe("none");
  await ctx.close();
});

test("телефон: тігінен композиция, көлденең жылжу жоқ, басқару батырмалары ≥44px, финал экранға сыяды", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await blockFonts(ctx);
  const page = await ctx.newPage();
  const errs = collectErrors(page);
  await page.goto("film/index.html");
  await page.waitForFunction(() => window.AO17Film);
  await expect(page.locator("html")).toHaveClass(/portrait/);
  for (const sel of ["#play", "#skip", "#snd"]) {
    const b = await page.locator(sel).boundingBox();
    expect(Math.min(b.width, b.height), sel).toBeGreaterThanOrEqual(44);
  }
  await page.evaluate(() => window.AO17Film.seek(window.AO17Film.END - 0.01));
  await page.waitForTimeout(300);
  const r = await page.evaluate(() => {
    const ws = [...document.querySelectorAll("#s8 .world, #s8 .gate")].map((w) => w.getBoundingClientRect());
    return { over: document.documentElement.scrollWidth - innerWidth, left: Math.min(...ws.map((w) => w.left)), right: Math.max(...ws.map((w) => w.right)), bottom: Math.max(...ws.map((w) => w.bottom)), h: innerHeight };
  });
  expect(r.over).toBe(0);
  expect(r.left).toBeGreaterThanOrEqual(0);
  expect(r.right).toBeLessThanOrEqual(390);
  expect(r.bottom).toBeLessThan(r.h);
  expect(errs).toEqual([]);
  await ctx.close();
});

test("кіріспе фильм өз еркіңмен: басты бет фильмге мәжбүрлеп апармайды, фильмге сілтеме бар, «Өткізу» сайтқа қайтарады", async ({ page }) => {
  await blockFonts(page.context());
  await page.addInitScript(() => Object.defineProperty(navigator, "webdriver", { get: () => false }));
  await page.goto("index.html");
  await page.waitForTimeout(800);
  expect(page.url()).toMatch(/\/index\.html$/);
  await page.goto("platform.html");
  await expect(page.locator('a[href="film/"]').first()).toBeAttached();
  await page.goto("film/?intro=1");
  await page.waitForFunction(() => window.AO17Film);
  await page.click("#skip");
  await page.waitForURL(/\/index\.html$/);
  await page.waitForTimeout(500);
  expect(page.url()).not.toContain("film/");
});

test("фильм кезінде тек «Өткізу» көрінеді, дерек көздері соңында", async ({ page }) => {
  await blockFonts(page.context());
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("film/index.html");
  await page.waitForFunction(() => window.AO17Film);
  await expect(page.locator("html")).toHaveClass(/idle/, { timeout: 6000 });   // басқару өзі жасырылады
  await expect.poll(() => page.locator("#ui").evaluate((n) => +getComputedStyle(n).opacity)).toBeLessThan(.01);   // 0.7 с біртіндеп сөнеді
  await expect(page.locator("#skip")).toBeVisible();
  await expect(page.locator("#capSrc")).toBeHidden();
  await expect(page.locator(".tag").first()).toBeHidden();
  await page.mouse.move(400, 300);
  await expect(page.locator("html")).not.toHaveClass(/idle/);
  await page.evaluate(() => window.AO17Film.seek(window.AO17Film.END - 0.01));
  await expect(page.locator("#skip")).toBeHidden();
  await page.click(".credits summary");
  const box = page.locator(".credits .box");
  await expect(box).toBeVisible();
  expect(await box.locator("li").count()).toBeGreaterThanOrEqual(12);
  await expect(box).toContainText("Сағид Мұстафа");
  await expect(box).toContainText("реконструкция");
});
