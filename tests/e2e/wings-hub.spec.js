// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// Академияның басты беті (tools/academy/structure.py, skillacad.index_html, academies.page_html; assets/js/ao-wings-hub.js):
// 27 академияда бір рет: кіріспе, форматтар, маршрут, бекіту, қорытынды жоба, сынып, толығырақ, ұқсас академиялар. Тексереміз: бөлімдердің реті мен
// сандары мазмұннан, фильмге мәжбүрлі бағыттау жоқ, «Жоспарда» жоқ, аккордеон мен зәкір, «Жалғастыру», қанаттар, бүгінгі қайталау, аудио ойнатқыш,
// жүктелгенде құрылғыға ештеңе жазылмайды, JavaScript-сіз бәрі ашық, 360px, axe.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { blockFonts, collectErrors } = require("../support/helpers");
const ROOT = path.resolve(__dirname, "../..");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const SKILL = ["career", "business", "global", "design", "research", "finance", "ailit", "automation", "mobile", "qa", "world", "agi", "robotics", "quantum", "future", "trading", "stocks", "waves", "se", "is"];
const TECH = ["ai", "software", "security", "data", "cloud", "gamedev", "engineering"];
const hub = (id) => `academy/${id}/index.html`;
const article = (id) => { const h = read(hub(id)); return h.slice(h.indexOf("<article"), h.indexOf("</article>")); };
const uniq = (xs) => [...new Set(xs)];

test.beforeEach(async ({ context }) => { await blockFonts(context); });

test("27 академия: бөлімдер бір ретпен, сабақ пен модуль біреу ғана, жоспар тізімі мен фильмге бағыттау жоқ", () => {
  for (const id of [...SKILL, ...TECH]) {
    const html = read(hub(id)), main = article(id);
    expect(html, id).not.toMatch(/ao17:intro|location\.replace\([^)]*film/);
    expect(main, id).not.toMatch(/>Жоспарда<|acx-plan|class="pro-sec|wc-plan/);
    const at = ["ac-crumb", "acx-hero", 'id="route"', TECH.includes(id) ? 'id="project"' : 'id="pack"', 'id="more"', 'class="acx-others"'].map((x) => main.indexOf(x));
    expect(at.every((x) => x > 0), `${id} ${at}`).toBe(true);
    expect([...at].sort((a, b) => a - b), id).toEqual(at);
    expect(main.match(/<h1>/g), id).toHaveLength(1);
    // кіріспе: уәдесі ең көбі екі сөйлем, төрт дерекке дейін, бір негізгі батырма, бір фильм
    const hero = main.slice(at[1], main.indexOf("</header>"));
    const lede = hero.match(/<p class="acx-lede">(.+?)<\/p>/)[1].replace(/<[^>]+>/g, "");
    expect((lede.match(/[.!?](?=\s|$)/g) || []).length, `${id}: ${lede}`).toBeLessThanOrEqual(2);
    expect((hero.match(/<li><b>/g) || []).length, id).toBeLessThanOrEqual(4);
    expect(hero.match(/class="btn gold"/g), id).toHaveLength(1);
    expect(hero.match(/class="ac-film"/g), id).toHaveLength(1);
    // әр сабақ маршрутта бір рет, ретімен
    const ls = [...main.matchAll(/data-(?:mk-)?lid="([^"]+)"/g)].map((m) => m[1]);
    expect(uniq(ls), id).toEqual(ls);
    expect(ls.length, id).toBe(+hero.match(/<li><b>(\d+)<\/b><span>(?:3D )?сабақ</)[1]);
    if (TECH.includes(id)) {   // технология академиясының емтиханы: есіктегі сан - bank.js қорының саны, ол тест сұрақтарынан аспайды
      const w = {}, q = +hero.match(/<li><b>(\d+)<\/b><span>тест сұрағы</)[1];
      new Function("window", fs.readFileSync(path.join(ROOT, "academy", id, "bank.js"), "utf8"))(w);
      const pool = w.AO17Bank[id].lessons.reduce((n, l) => n + l.base.length, 0);
      expect(pool, id).toBeGreaterThan(q * 0.8);
      expect(pool, id).toBeLessThanOrEqual(q);
      expect(main, id).toMatch(new RegExp(`<a href="exam\\.html">.*?Қорында ${pool} сұрақ`));
      const deck = w.AO17Bank[id].lessons.reduce((n, l) => n + l.cards.filter((c) => c.length === 2).length, 0);
      expect(main, id).toMatch(new RegExp(`<a href="review\\.html">.*?${deck} карточка: ұмыта`));
    }
    // ұқсас академиялар: үштен төртке дейін, өзі жоқ, файлы бар
    const oth = [...main.slice(at[5], main.indexOf("</ul>", at[5])).matchAll(/<li><a href="([^"]+)" style=/g)].map((m) => m[1]);
    expect(oth.length, id).toBeGreaterThanOrEqual(3);
    expect(oth.length, id).toBeLessThanOrEqual(4);
    expect(oth.some((h) => h.includes(`/${id}/`)), id).toBe(false);
    for (const h of oth) expect(fs.existsSync(path.join(ROOT, "academy", id, h.split("#")[0])), `${id} ${h}`).toBe(true);
    // сыныптағы жоспар 45 минутқа тең
    const plan = [...main.matchAll(/<p class="hb-mn"><b>(\d+)<\/b>/g)].map((m) => +m[1]);
    if (plan.length) expect(plan.reduce((a, b) => a + b, 0), id).toBe(45);
  }
});

test("сегіз қанат: қатар мазмұны бар академияда ғана, сілтемесі сабақтың сол форматын ашады, бекіту беттері бар", () => {
  let seen = 0;
  for (const id of SKILL) {
    const main = article(id), rows = [...main.matchAll(/data-mk-lid="([^"]+)" data-w="([a-z]*)"/g)], ready = rows.filter((r) => r[2]);
    const wall = [...main.matchAll(/<a href="([^"#]+)#([^"]+)" data-f="([a-z])"/g)];
    expect(wall.length > 0, id).toBe(ready.length > 0);
    expect(main.includes('id="class"'), id).toBe(ready.length > 0);
    if (!ready.length) { expect(main, id).not.toMatch(/exam\.html|review\.html|id="audio"/); continue; }
    seen++;
    // сынып: тақта режимі мен дайын жоспар дәл осы академияның форматы бар сабағынан ашылады
    const cls = main.slice(main.indexOf('id="class"')), t = cls.match(/href="([a-z]\d+)\.html\?taqta=1"/);
    expect(ready.map((r) => r[1]), id).toContain(t && t[1]);
    expect(cls, id).toContain(`komekshi.html?lesson=${id}/${t[1]}"`);
    // модуль атауы өз нөмірімен қайшы келмейді («3. 2-модуль: ...» болмайды)
    expect(main, id).not.toMatch(/<h3>\d+-модуль/);
    expect(uniq(wall.map((m) => m[3])).length, id).toBe(wall.length);
    for (const [, f, a, k] of wall) {
      const p = path.join(ROOT, "academy", id, f);
      expect(fs.existsSync(p), `${id} ${f}`).toBe(true);
      expect(rows.find((r) => r[1] + ".html" === f)[2], `${id} ${f} ${k}`).toContain(k);
      const les = fs.readFileSync(p, "utf8");
      expect(les.includes(`id="${a}"`), `${id} ${f}#${a}`).toBe(true);
    }
    // аудио: әр бөлімнің файлы бар, ұзақтықтың қосындысы айтылған минутқа тең
    const tr = [...main.matchAll(/<a href="([^"]+)" data-tr="([^"]+)" data-d="([\d.]+)"/g)];
    if (tr.length) {
      expect(+main.match(/(\d+) бөлім, (\d+) минут/)[1], id).toBe(tr.length);
      for (const [, src] of tr) expect(fs.existsSync(path.join(ROOT, "academy", id, src.split("?")[0])), `${id} ${src}`).toBe(true);
      expect(main, id).toContain("Дауыс жасанды");
    }
  }
  expect(seen).toBeGreaterThan(0);
});

test("жаңа оқушы: фильмге бағыттамайды, ештеңе жазбайды, бірінші модуль ашық, қалғаны бір басу жерде, зәкір керегін ашады", async ({ page }) => {
  const errs = collectErrors(page);
  await page.setViewportSize({ width: 1366, height: 850 });
  await page.goto(hub("career"));
  await expect(page).toHaveURL(/academy\/career\/index\.html$/);
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("ao17:career")))).toEqual([]);
  expect((await page.locator(".acx-hero").boundingBox()).height).toBeLessThanOrEqual(520);
  await expect(page.locator("[data-go]")).toHaveText("Бірінші сабақтан бастау");
  await expect(page.locator("[data-bar]")).toBeHidden();
  const mods = page.locator(".acx-stage > details");
  expect(await mods.evaluateAll((d) => d.map((x) => x.open))).toEqual([true, false, false, false]);
  // пернетақта: модуль summary арқылы ашылады
  await page.locator(".acx-stage summary").nth(1).focus();
  await page.keyboard.press("Enter");
  await expect(mods.nth(1)).toHaveJSProperty("open", true);
  const all = page.locator("[data-all]");
  await all.click();
  expect(await mods.evaluateAll((d) => d.every((x) => x.open))).toBe(true);
  await expect(all).toHaveText("Бәрін жинау");
  await all.click();
  expect(await mods.evaluateAll((d) => d.some((x) => x.open))).toBe(false);
  // зәкір: жиналған бөлікті ашып, көрсетеді
  await page.evaluate(() => { location.hash = "#path"; });
  await expect(page.locator(".ac-path")).toBeInViewport();
  const st = await page.locator(".acx-stage").nth(2).getAttribute("id");
  await page.evaluate((h) => { location.hash = "#" + h; }, st);
  await expect(mods.nth(2)).toHaveJSProperty("open", true);
  await expect(page.locator(".acx-stage").nth(2)).toBeInViewport();
  expect(errs).toEqual([]);
});

test("оралған оқушы: «Жалғастыру», прогресс, жанған қанаттар, ашық модуль, форматтар мен бүгінгі карточкалар", async ({ page }) => {
  const errs = collectErrors(page);
  const main = article("business"), rows = [...main.matchAll(/data-mk-lid="([^"]+)" data-w="([a-z]*)"/g)].map((m) => [m[1], m[2]]);
  await page.goto("404.html");
  await page.evaluate(() => {
    const day = (d) => new Date(Date.now() + d * 864e5 - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
    localStorage.setItem("ao17:business", JSON.stringify({ lessons: { b01: { quiz: true, t: 5 }, b04: { ck: ["x"], at: 9 } },
      fmt: { w: { b01: { r: 1, c: 2 } }, srs: { "b01-a": { box: 1, due: day(0), n: 1 }, "b01-b": { box: 2, due: day(-3), n: 2 }, "b01-c": { box: 3, due: day(4), n: 3 } } } }));
  });
  const before = await page.evaluate(() => localStorage.getItem("ao17:business"));
  await page.goto(hub("business"));
  const b04 = page.locator('[data-mk-lid="b04"]'), b01 = page.locator('[data-mk-lid="b01"]');
  await expect(page.locator("[data-go]")).toHaveText("Жалғастыру: " + await b04.locator("b").textContent());
  await expect(page.locator("[data-go]")).toHaveAttribute("href", "b04.html");
  await expect(page.locator("[data-mk-prog]")).toHaveText("Сенің прогресің: 1 / 12 сабақ аяқталды, 1 басталды.");
  await expect(page.locator("[data-bar]")).toBeVisible();
  await expect(b04).toBeVisible();               // ағымдағы модуль ашық
  await expect(b01).toBeHidden();                // алдыңғысы жиналған
  await expect(b04).toHaveClass(/is-cur/);
  expect(await b01.locator("[data-seg].on").evaluateAll((x) => x.map((e) => e.getAttribute("data-seg")))).toEqual(["r", "c"]);
  await expect(b01.locator(".hb-top")).toHaveClass(/on/);
  await expect(b01.locator("[data-sr]")).toHaveText(new RegExp(`2 / ${rows[0][1].length} қанат`));
  await expect(page.locator(".hb-rose [data-c].on")).toHaveCount(2);
  await expect(page.locator("[data-due]")).toHaveText("Бүгін 2 карточка күтіп тұр.");
  // «Оқу» оқылған b01-ді қайта ашпайды (басқа дайын сабақ болса), «Көру» ағымдағы сабақта болмаса, алғашқы көрілмегенінен ашылады
  const ready = (k) => rows.filter((r) => r[1].includes(k)).map((r) => r[0]);
  const want = (k, done) => (ready(k).includes("b04") ? "b04" : ready(k).find((x) => !done.includes(x)) || ready(k)[0]);
  await expect(page.locator('[data-f="r"]')).toHaveAttribute("href", new RegExp(`^${want("r", ["b01"])}\\.html#`));
  await expect(page.locator('[data-f="f"]')).toHaveAttribute("href", `${want("f", [])}.html#wp-f`);
  expect(await page.evaluate(() => localStorage.getItem("ao17:business"))).toBe(before);   // бет дерекке тимейді
  expect(errs).toEqual([]);
});

test("«Жолда тыңда»: басқанша жүктелмейді, ойнайды, жылдамдығы мен орны сақталады, тізім мен түрі ауысады", async ({ page }) => {
  const errs = collectErrors(page), mp3 = [];
  page.on("request", (r) => { if (/\.mp3(\?|$)/.test(r.url())) mp3.push(r.url()); });
  await page.goto(hub("business") + "#audio");
  const pl = page.locator(".hb-pl"), saved = () => page.evaluate(() => ((JSON.parse(localStorage.getItem("ao17:business") || "{}").fmt || {}).pl) || null);
  await expect(pl).toBeVisible();
  expect(mp3).toEqual([]);
  expect(await saved()).toBeNull();
  await expect(pl.locator("[data-t]")).toHaveText(await page.locator("[data-tr] b").first().textContent());
  await pl.locator("[data-sp]").click();
  await expect(pl.locator("[data-sp]")).toHaveText("1,25×");
  await pl.getByRole("button", { name: "Ойнату" }).click();
  await expect(pl.locator("[data-er]")).toHaveText("");
  await expect.poll(() => mp3.length).toBeGreaterThan(0);
  await pl.locator('[data-md="q"]').click();
  await expect(pl.locator("[data-s]")).toHaveText("сұрақ-жауап");
  await expect(page.locator(".hb-tl li:not([hidden])")).toHaveCount(await page.locator('[data-tr$=".q"]').count());
  expect(await saved()).toMatchObject({ m: "q", r: 1.25 });
  expect((await saved()).k).toMatch(/\.q$/);
  await page.reload();
  await expect(page.locator(".hb-pl [data-s]")).toHaveText("сұрақ-жауап");
  await expect(page.locator(".hb-pl [data-sp]")).toHaveText("1,25×");
  expect(errs).toEqual([]);
});

test("«Жолда тыңда»: дауыс жүктелмесе, орны сақталады, интернет қайтқанда сол батырма ойнатады; бүлінген жазба ойнатқышты бұзбайды", async ({ page, context }) => {
  let off = true, asked = 0;
  await context.route(/\.mp3(\?|$)/, (r) => { asked++; return off ? r.abort() : r.continue(); });
  await page.addInitScript(() => { if (!localStorage.getItem("ao17:business")) localStorage.setItem("ao17:business", JSON.stringify({ lessons: [1], fmt: { w: { b01: null }, srs: { x: null }, pl: { k: "b01.f", t: 99999, r: 0, m: "zz" } } })); });
  const errors = collectErrors(page);
  await page.goto(hub("business"));
  const pp = page.locator("[data-pp]"), er = page.locator("[data-er]");
  await expect(page.locator(".hb-tm [data-c]")).toHaveText("0:00");   // ұзақтығынан асқан орын еленбейді
  await expect(page.locator("[data-sp]")).toHaveText("1×");
  await page.locator("[data-r]").evaluate((e) => { e.value = 20; e.dispatchEvent(new Event("input")); e.dispatchEvent(new Event("change")); });
  await pp.click();
  await expect(er).toContainText("Дауыс жүктелмеді");
  await expect(pp).toHaveAttribute("aria-label", "Ойнату");   // ойнамай тұрып «Тоқтату» демейді
  await expect(page.locator(".hb-tm [data-c]")).toHaveText("0:20");
  off = false;
  const n = asked;
  await pp.click();
  await expect.poll(() => asked).toBeGreaterThan(n);
  await expect(er).toBeEmpty();
  await expect(pp).toHaveAttribute("aria-label", "Тоқтату");
  await expect.poll(() => page.locator(".hb-tm [data-c]").textContent(), { timeout: 15000 }).toMatch(/^0:2[1-9]$/);
  expect(errors.filter((e) => !/ERR_FAILED|Failed to load/.test(String(e)))).toEqual([]);
});

test("сабақтан «Артқа» қайтқанда (bfcache) прогресс ескі күйінде қалмайды; өзгеріс болмаса, бет қайта жүктелмейді", async ({ page }) => {
  await page.goto(hub("business"));
  const back = (write) => page.evaluate((w) => {
    window.__same = 1;
    dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true }));
    if (w) localStorage.setItem("ao17:business", JSON.stringify({ lessons: { b01: { quiz: 4, at: 1 } } }));
    dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
  }, write);
  await back(false);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.__same)).toBe(1);
  await Promise.all([page.waitForEvent("load"), back(true)]);
  await expect(page.locator("[data-mk-prog]")).toContainText("1 / 12");
  await expect(page.locator("[data-rose]")).toContainText("1 / 12 тест");
});

test("технология академиясы: келесі сабақ, шешілген сұрақтың үлесі, симуляция сол сабақтан ашылады", async ({ page }) => {
  const errs = collectErrors(page);
  await page.goto("404.html");
  await page.evaluate(() => localStorage.setItem("ao17:lab3d", JSON.stringify({ "net-1-packets": ["x"], "sec-1-caesar": ["a", "b", "c"] })));
  await page.goto(hub("security"));
  const a = page.locator('[data-lid="sec-1-caesar"]');
  await expect(page.locator("[data-go]")).toContainText("Жалғастыру: ");
  const go = await page.locator("[data-go]").getAttribute("href"), lid = go.match(/([a-z0-9-]+)\.html$/)[1];
  await expect(page.locator(`[data-lid="${lid}"]`)).toHaveClass(/is-cur/);
  await expect(page.locator(`[data-lid="${lid}"]`)).toBeVisible();
  await expect(page.locator('[data-f="t"]')).toHaveAttribute("href", `../../academy/3d/app/index.html#${lid}`);
  await expect(page.locator('[data-f="f"]')).toHaveAttribute("href", go + "#s-film");
  expect(await a.locator(".hb-arc .on").evaluate((e) => parseFloat(e.style.strokeDasharray))).toBeCloseTo(3 / +(await a.getAttribute("data-q")) * 100, 1);
  await page.evaluate(() => { location.hash = "#lab-net"; });
  await expect(page.locator("#lab-net > details")).toHaveJSProperty("open", true);
  await expect(page.locator("#lab-net")).toBeInViewport();
  expect(errs).toEqual([]);
});

test("JavaScript-сіз: барлық модуль ашық, аудио - файлдарға сілтеме", async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  await blockFonts(ctx);
  const page = await ctx.newPage();
  await page.goto(hub("business"));
  expect(await page.locator("[data-mk-lid]").evaluateAll((as) => as.every((a) => a.getBoundingClientRect().height >= 44))).toBe(true);
  await expect(page.locator("[data-all]")).toBeHidden();
  await expect(page.locator(".hb-tl summary")).toBeVisible();
  await ctx.close();
});

test("360px: бірінші экранда батырма, көлденең жылжу жоқ, нысандар ≥ 44px; axe таза (жарық және қараңғы)", async ({ browser }) => {
  for (const scheme of ["light", "dark"]) {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, reducedMotion: "reduce", colorScheme: scheme });
    await blockFonts(ctx);
    const page = await ctx.newPage();
    for (const id of ["business", "se", "trading", "security"]) {
      await page.goto(hub(id));
      const b = await page.locator("[data-go]").boundingBox();
      expect(b.y + b.height, `${scheme} ${id}`).toBeLessThan(680);   // төменгі мәзірдің үстінде
      await page.evaluate(() => document.querySelectorAll("#main details").forEach((d) => { d.open = true; }));
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${scheme} ${id}`).toBe(true);
      expect(await page.evaluate(() => [...document.querySelectorAll("#main :is(.acx-list a, .hb-cells a, .hb-doors a, .hb-pl button, .mk-pack-l a, .hb summary, .acx-refs a)")]
        .filter((e) => { const r = e.getBoundingClientRect(); return r.height && r.height < 43.5; }).map((e) => e.textContent.trim().slice(0, 40))), `${scheme} ${id}`).toEqual([]);
      await page.addScriptTag({ content: AXE });
      const v = await page.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
        .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
      expect(v, `${scheme} ${id}`).toEqual([]);
    }
    await ctx.close();
  }
});
