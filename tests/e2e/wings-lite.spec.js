// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// Сегіз қанаттың жеңіл нұсқасы (tools/academy/winglite.py, assets/js/ao-wings-lite*.js): Математика, English, CS, IELTS/SAT, 3D зертхана.
// Тексереміз: жолақта тек бар бөлімдер; ойын мен дерек басқанша жүктелмейді, бет ашылғанда ештеңе жазылмайды; барлық ойын ашылады,
// формула шикі TeX болып көрінбейді; карточка fmt.srs-ке жазылып, қанатты көтереді; лекция файлдарында белгі біреу ғана; телефон, axe.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { blockFonts, collectErrors } = require("../support/helpers");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const ROOT = path.resolve(__dirname, "../..");
const PAGES = [["math/lectures/week-3.html", "ao17:math"], ["en/lectures/week-6.html", "ao17:en"], ["academy/m05/l03.html", "ao17:cs"], ["academy/sat/lesson-ratios-rates-units.html", "ao17:sat"], ["academy/3d/ai/ai-2-neuron.html", "ao17:ai"]];

test("әр бетте: жолақтың сілтемелері бар бөлімге апарады, дерек файлы бар, белгілер қайталанбайды", async () => {
  const files = [...["math", "en"].flatMap((c) => fs.readdirSync(path.join(ROOT, c, "lectures")).filter((f) => /^week-\d+\.html$/.test(f)).map((f) => `${c}/lectures/${f}`)),
    ...["lectures", "python/lectures", "sql/lectures", "web/lectures", "ai/lectures", "cpp/lectures", "java/lectures"].flatMap((d) => fs.readdirSync(path.join(ROOT, d)).filter((f) => /^week-\d+\.html$/.test(f)).map((f) => `${d}/${f}`)),
    ...["sat", "ielts"].flatMap((c) => fs.readdirSync(path.join(ROOT, "academy", c)).filter((f) => /^lesson-/.test(f)).map((f) => `academy/${c}/${f}`)),
    ...fs.readdirSync(path.join(ROOT, "academy/3d"), { withFileTypes: true }).filter((d) => d.isDirectory() && !/app|shots/.test(d.name)).flatMap((d) => fs.readdirSync(path.join(ROOT, "academy/3d", d.name)).filter((f) => f.endsWith(".html")).map((f) => `academy/3d/${d.name}/${f}`)),
    ...fs.readdirSync(path.join(ROOT, "academy")).filter((d) => /^[msc]\d\d$/.test(d)).flatMap((d) => fs.readdirSync(path.join(ROOT, "academy", d)).filter((f) => /^l\d+\.html$/.test(f)).map((f) => `academy/${d}/${f}`))];
  const bad = [], cache = {};
  let play = 0;
  for (const f of files) {
    const s = fs.readFileSync(path.join(ROOT, f), "utf8"), strip = s.match(/<nav class="wl-strip".*?<\/nav>/gs) || [];
    if (!strip.length && /^(math|en)\//.test(f)) continue;   // дерегі сүзгіден өтпеген лекция: төменде саналады
    if (strip.length !== 1) { bad.push(`${f}: жолақ ${strip.length}`); continue; }
    for (const [, h] of strip[0].matchAll(/href="([^"]+)"/g)) if (h[0] === "#" ? !s.includes(`id="${h.slice(1)}"`) : !fs.existsSync(path.join(ROOT, path.dirname(f), h.split("#")[0]))) bad.push(`${f}: ${h} жоқ`);
    const src = (s.match(/data-wl-src="([^"]+)"/g) || []), id = strip[0].match(/data-wl="([^"]+)"/)[1];
    if (src.length > 1) bad.push(`${f}: екі бөлім`);
    if (/data-wing="[gk]"/.test(strip[0]) !== (src.length === 1)) bad.push(`${f}: жолақ пен бөлім сәйкес емес`);
    if (!src.length) continue;
    const rel = src[0].slice(13, -1);
    if (!cache[rel]) { const w = {}; new Function("window", fs.readFileSync(path.join(ROOT, rel), "utf8"))(w); cache[rel] = w.AO17Lite; }
    if (!cache[rel][id]) bad.push(`${f}: ${rel} ішінде ${id} жоқ`);
    play++;
  }
  expect(bad).toEqual([]);
  expect(play).toBeGreaterThan(560);
  // Бағдарламалау лекциясында жолақ қана (ойынсыз): кемі үш бөлім
  for (const f of files.filter((x) => /^(lectures|python|sql|web|ai|cpp|java)\//.test(x))) expect((fs.readFileSync(path.join(ROOT, f), "utf8").match(/<nav class="wl-strip".*?<\/nav>/s) || [""])[0].split("<li>").length, f).toBeGreaterThan(3);
});

test("ойын мен дерек басқанша жүктелмейді; бет ашылғанда ештеңе жазылмайды; жеңіл бөлігі 3 КБ-тан аспайды", async ({ page }) => {
  test.setTimeout(240_000);   // бес бет, біреуі - ең ауыр математика лекциясы
  const zlib = require("zlib");
  expect(zlib.gzipSync(fs.readFileSync(path.join(ROOT, "assets/js/ao-wings-lite.js"))).length).toBeLessThan(3072);
  await blockFonts(page.context());
  const req = [];
  page.on("request", (r) => req.push(r.url()));
  for (const [u, key] of PAGES) {
    req.length = 0;
    await page.goto(u);
    await expect(page.locator(".wl-strip a").first()).toBeVisible();
    expect(req.filter((x) => /ao-wings-(games|lite-cards)|lite-\w+\.js|\/lite\.js/.test(x)).filter((x) => !/ao-wings-lite\.js/.test(x)), u).toEqual([]);
    expect(await page.evaluate((k) => localStorage.getItem(k), key), u).toBeNull();
  }
});

for (const [u, key] of PAGES) {
  test(`${u}: барлық ойын ашылады, карточка сақталып, қанат көтеріледі`, async ({ page }) => {
    test.setTimeout(240_000);   // математика лекциясында мыңдаған формула бар: жүктеме кезінде беттің өзі 25 секундқа дейін ашылады
    const errs = collectErrors(page);
    await blockFonts(page.context());
    await page.goto(u);
    await page.locator('[data-wl-open="g"]').click();
    const cards = page.locator(".wl .ug-card");
    await expect(cards.first()).toBeVisible();
    const games = await cards.evaluateAll((x) => x.map((e) => e.dataset.game));
    // мәтіндегі ойын аттары шын ашылатын ойындармен бірдей
    const named = await page.locator(".wl-p").textContent();
    for (const t of await page.locator(".wl .ug-card b").allTextContents()) expect(named).toContain(`«${t}»`);
    for (const g of games) {
      await page.locator(`.wl [data-game="${g}"]`).click();
      await expect(page.locator(".wl .ug-q, .wl .ug-hand").first(), g).toBeVisible();
      const raw = await page.locator(".wl .ug").evaluate((n) => { const c = n.cloneNode(true); c.querySelectorAll(".katex").forEach((k) => k.remove()); return c.textContent; });
      expect(raw, g).not.toMatch(/\$|\\[a-z]{2,}|undefined|NaN/);
      expect(await page.locator(".wl .katex-error").count(), g).toBe(0);
      await page.locator(".wl [data-menu]").first().click();
    }
    await page.locator('[data-wl-open="k"]').click();
    const total = +(await page.locator(".wl-n").textContent()).match(/\/ (\d+)/)[1];
    for (let i = 0; i < total + 1; i++) {   // біріншісі - «Білмедім»: сол отырыста қайта келеді
      await page.locator(".wl-c [data-open]").click();
      await expect(page.locator(".wl-c [data-back]")).toBeFocused();
      await page.keyboard.press(i ? "3" : "1");
    }
    await expect(page.locator(".wl-t")).toHaveText("Барлық карточка өтілді");
    await expect(page.locator('.wl-strip [data-wing="k"]')).toHaveClass(/is-on/);
    const f = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).fmt, key), lid = await page.locator("[data-wl]").getAttribute("data-wl");
    expect(Object.keys(f.srs)).toHaveLength(total);
    for (const [k, c] of Object.entries(f.srs)) { expect(k.startsWith(lid + "-")).toBe(true); expect(c.due).toMatch(/^\d{4}-\d\d-\d\d$/); expect(c.box).toBeGreaterThanOrEqual(1); }
    expect(f.w[lid].k).toBeGreaterThan(0);
    // бүгін бәрі өтілді: қайта ашқанда жаңа отырыс емес, келесі күні көрсетіледі
    await page.reload();
    await page.locator('[data-wl-open="k"]').click();
    await expect(page.locator(".wl-t")).toHaveText("Бүгінге карточка жоқ");
    expect(errs).toEqual([]);
  });
}

test("бүлінген жад, баяу желі, екі рет басу, желі үзіліп қайта қосылу бөлімді бұзбайды", async ({ page }) => {
  await blockFonts(page.context());
  const errs = [], u = "academy/m05/l03.html", g = page.locator('[data-wl-open="g"]'), k = page.locator('[data-wl-open="k"]'), wait = { games: 0, off: true };
  page.on("pageerror", (e) => errs.push(e.message));
  await page.route(/ao-wings-games\.js/, async (r) => { await new Promise((ok) => setTimeout(ok, 1200)); wait.games++; await r.continue(); });
  await page.route(/ao-wings-lite-cards\.js/, (r) => (wait.off ? r.abort() : r.continue()));
  await page.goto(u);
  for (const v of ["[]", "{бүлінген", '{"fmt":[]}', '{"fmt":{"srs":[],"g":5,"w":"z"}}']) {
    await page.evaluate((v) => ["ao17:cs", "cs50kz:academy", "cs50kz:progress"].forEach((x) => localStorage.setItem(x, v)), v);
    await page.reload();
    wait.off = v === "[]";
    await k.click();
    if (wait.off) {   // желі жоқ: хабар шығады, түйме қайта басуға дайын
      await expect(page.locator("[data-wl-box] [role=alert]")).toBeVisible();
      await expect(k).toHaveAttribute("aria-expanded", "false");
      wait.off = false;
      await k.click();
    }
    await page.locator(".wl-c [data-open]").click();
    await page.keyboard.press("3");
    await expect(page.locator(".wl-n")).toContainText(/^1 \//);
    expect(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("ao17:cs")).fmt.srs).length), v).toBe(1);
  }
  await k.dblclick();   // ашық тұрған бөлім басынан басталмайды
  await expect(page.locator(".wl-n")).toContainText(/^1 \//);
  await g.click();
  await k.click();   // ойын әлі жүктеліп жатыр: соңғы таңдалғаны ашық қалады
  await expect.poll(() => wait.games).toBe(1);
  await expect.poll(() => page.evaluate(() => !!window.AO17Games)).toBe(true);
  await expect(page.locator(".wl-c")).toBeVisible();
  expect(await page.locator(".wl .ug-card").count()).toBe(0);
  await expect(k).toHaveAttribute("aria-expanded", "true");
  expect(errs).toEqual([]);
});

test("тест белгісі бұрынғы кілттерден оқылады, ескі прогресс өзгермейді", async ({ page }) => {
  test.setTimeout(180_000);
  await blockFonts(page.context());
  await page.goto("math/lectures/week-3.html");
  await expect(page.locator('.wl-strip [data-wing="q"]')).not.toHaveClass(/is-on/);
  await page.evaluate(() => localStorage.setItem("cs50kz:progress", JSON.stringify({ quiz: { "math:week-3": { best: 7, total: 8 } } })));
  await page.reload();
  await expect(page.locator('.wl-strip [data-wing="q"]')).toHaveClass(/is-on/);
  await page.evaluate(() => localStorage.setItem("cs50kz:academy", JSON.stringify({ v: 1, lessons: { "ao17-foundation.m05.l03": { ex: {}, reflect: {}, seen: 5, mastered: 5 } } })));
  await page.goto("academy/m05/l03.html");
  await expect(page.locator('.wl-strip [data-wing="q"]')).toHaveClass(/is-on/);
});

test("фильм соңына жетсе, «Фильм» қанаты көтеріледі", async ({ page }) => {
  await blockFonts(page.context());
  await page.goto("academy/m05/l03.html");
  const film = page.locator("[data-cine]"), w = page.locator('.wl-strip [data-wing="f"]');
  await film.locator("[data-a=start]").click();
  await expect(w).not.toHaveClass(/is-on/);
  for (let i = 0; i < 40 && !(await film.evaluate((f) => f.classList.contains("cn-end"))); i++) await film.locator("[data-a=next]").click();
  await expect(w).toHaveClass(/is-on/);
});

for (const scheme of ["light", "dark"]) for (const [u] of PAGES) {
  test(`${u} (${scheme}): 360 px, axe`, async ({ browser }) => {
    test.setTimeout(180_000);
    const c = await browser.newContext({ viewport: { width: 360, height: 740 }, colorScheme: scheme, reducedMotion: "reduce" });
    await blockFonts(c);
    const p = await c.newPage(), bad = [];
    {
      await p.goto(u);
      await p.addScriptTag({ content: AXE });
      for (const step of ["g", "k"]) {
        await p.locator(`[data-wl-open="${step}"]`).click();
        await expect(p.locator(step === "g" ? ".wl .ug-card" : ".wl-c [data-open]").first()).toBeVisible();
        if (step === "k") await p.locator(".wl-c [data-open]").click();
        bad.push(...await p.evaluate(async (u) => {
          const o = [], out = [...document.querySelectorAll(".wl-strip *, .wl *")].filter((e) => !e.closest(".katex, .ug-pic, svg") && e.getBoundingClientRect().right > innerWidth + 1);
          if (out.length) o.push(`${u}: ${out[0].className} экраннан шықты`);
          for (const s of [".wl-strip", ".wl"]) o.push(...(await axe.run(document.querySelector(s), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations.filter((x) => /serious|critical/.test(x.impact)).map((x) => `${u} ${x.id}: ${x.nodes[0].target.join(" ")}`));
          document.querySelectorAll(".wl-strip a, .wl-acts button, .wl-c button").forEach((b) => { const r = b.getBoundingClientRect(); if (r.height && r.height < 44) o.push(`${u}: ${b.textContent.trim()} ${r.height}px`); });
          return o;
        }, u));
      }
    }
    expect(bad).toEqual([]);
    await c.close();
  });
}
