// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// Технология академияларының емтиханы (tools/academy/techexam.py, assets/js/ao-wings-lab-exam.js; қозғалтқышы - ao-wings-exam.js).
// Тексереміз: қор тек академияның өз зертханаларынан; бет ашылғанда ештеңе жазылмайды; дұрыс жауап 100%; нәтиже ao17:<id>.fmt.x-те;
// зертхана бойынша нәтиже мен әлсіз сабаққа сілтеме нақты бетке апарады; review.html сілтемесі жоқ; телефон, axe.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { blockFonts, collectErrors } = require("../support/helpers");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const ROOT = path.resolve(__dirname, "../..");
const LABS = { ai: ["ai"], software: ["web"], security: ["sec", "net"], data: ["db"], cloud: ["cloud"], gamedev: ["game"], engineering: ["arch", "iot"] };
const SRC = JSON.parse(fs.readFileSync(path.join(ROOT, "tools/academy/data/inside_lessons.json"), "utf8")).lessons;
const bank = (id) => { const w = {}; new Function("window", fs.readFileSync(path.join(ROOT, `academy/${id}/bank.js`), "utf8"))(w); return w.AO17Bank[id]; };

// жауабы тек 3D модельдің экранында тұрған сұрақ емтиханда шешілмейді (winglite.APART)
const APART = /^модельде(?![а-яәғқңөұүһі])|модельде\)|біздің (?!\d)|зертханада|жоғарыда|(?<![а-яәғқңөұүһі])бұл (?:осалдық|шабуыл|арна|сұраныс|жолы)/i;

test("қор: әр академияда өз зертханаларының модельсіз де шешілетін барлық сұрағы, сабақ сілтемелері бар бетке апарады", async () => {
  for (const [id, labs] of Object.entries(LABS)) {
    const qs = SRC.filter((x) => labs.includes(x.labId)).flatMap((x) => x.lesson.steps.flatMap((s) => (s.quiz || []).map((q) => q.question)));
    const b = bank(id), want = qs.filter((q) => !APART.test(q)).length;
    expect(want / qs.length, id).toBeGreaterThan(.9);
    expect(b.lessons.flatMap((L) => L.base.map((q) => q[0])).filter((q) => APART.test(q)), id).toEqual([]);
    expect(b.stages.map((s) => s[0]), id).toEqual(labs);
    expect(b.lessons.reduce((n, L) => n + L.base.length, 0), id).toBe(want);
    expect(want, id).toBeGreaterThanOrEqual(60);
    for (const L of b.lessons) expect(fs.existsSync(path.join(ROOT, "academy", id, L.id + ".html")), L.id).toBe(true);
    const html = fs.readFileSync(path.join(ROOT, `academy/${id}/exam.html`), "utf8");
    expect(html).toContain(`${want} сұрақтық қор`);
    expect(html.match(/<li><a href="\.\.\/3d\//g).length, id).toBe(b.lessons.length);   // JS жоқ кезде де сабақтар қолжетімді
  }
});

test("жылдам емтихан: қате мен дұрыс, зертхана бойынша нәтиже, әлсіз сабақ, сақталуы", async ({ page }) => {
  const errs = collectErrors(page);
  await blockFonts(page.context());
  await page.goto("academy/security/exam.html");
  expect(await page.evaluate(() => localStorage.getItem("ao17:security"))).toBeNull();
  await expect(page.locator('a[href="review.html"]')).toHaveCount(0);
  await expect(page.locator(".wx-opt")).toHaveCount(3);
  await expect(page.locator(".wx-opt b").nth(2)).toHaveText("Зертхана бойынша");
  await page.locator("[data-start] button[type=submit]").click();
  const B = Object.fromEntries(bank("security").lessons.flatMap((L) => L.base.map((q) => [q[0], q[1][q[2]]])));
  for (let i = 0; i < 10; i++) {
    const q = (await page.locator(".wx-qt").textContent()).replace(/\u00a0/g, " "), ok = B[Object.keys(B).find((k) => k === q)];
    expect(ok, q).toBeTruthy();
    const opts = await page.locator(".wx-ans label span").allTextContents(), at = opts.findIndex((o) => o.replace(/\u00a0/g, " ") === ok);
    await page.locator(".wx-ans input").nth(i < 3 ? (at + 1) % opts.length : at).check();
    await page.locator("[data-next]").click();
  }
  await page.locator("[data-end]").click();
  await expect(page.locator(".wx-s1")).toContainText("10 сұрақ, дұрысы 7.");
  await expect(page.locator("#wx-mh")).toHaveText("Зертхана бойынша");
  await expect(page.locator(".wx-mres .wx-bars li")).toHaveCount(2);
  const go = await page.locator(".wx-weak .wx-go").first().locator("a").evaluateAll((a) => a.map((x) => [x.textContent, x.getAttribute("href")]));
  expect(go.map((x) => x[0])).toEqual(["Фильмі", "Ойын мен карточка", "3D моделі"]);
  expect(go[0][1]).toMatch(/^\.\.\/3d\/(sec|net)\/[\w-]+\.html#s-film$/);
  expect(go[2][1]).toMatch(/^\.\.\/3d\/app\/index\.html#(sec|net)-/);
  const lesson = fs.readFileSync(path.join(ROOT, "academy/security", go[1][1].split("#")[0]), "utf8");
  for (const id of ["s-film", "wl-play"]) expect(lesson).toContain(`id="${id}"`);
  await expect(page.locator(".wx-foot a")).toHaveCount(1);
  const x = await page.evaluate(() => JSON.parse(localStorage.getItem("ao17:security")).fmt.x);
  expect([x.last, x.best, x.n]).toEqual([70, 70, 1]);
  expect(errs).toEqual([]);
});

test("таймер мен толық нұсқа; бір зертханалы академияда бөлім таңдауы жоқ", async ({ page }) => {
  await blockFonts(page.context());
  await page.goto("academy/ai/exam.html");
  await expect(page.locator(".wx-opt")).toHaveCount(2);
  await page.locator('input[name="wx-size"][value="f"]').check({ force: true });
  await page.locator("[data-time]").check({ force: true });
  await page.locator("[data-start] button[type=submit]").click();
  await expect(page.locator("[data-no]")).toHaveText("1 / 30");
  await expect(page.locator("[data-clock]")).toHaveText(/^(30:00|29:\d\d)$/);
});

for (const scheme of ["light", "dark"]) {
  test(`емтихан беті (${scheme}): 360 px, axe`, async ({ browser }) => {
    const c = await browser.newContext({ viewport: { width: 360, height: 740 }, colorScheme: scheme, reducedMotion: "reduce" });
    await blockFonts(c);
    const p = await c.newPage(), bad = [];
    const look = async (t) => {
      expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), t).toBe(true);
      await p.addScriptTag({ content: AXE });
      bad.push(...await p.evaluate(async (t) => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations.filter((x) => /serious|critical/.test(x.impact)).map((x) => `${t} ${x.id}: ${x.nodes[0].target.join(" ")}`), t));
    };
    await p.goto("academy/engineering/exam.html");
    await look("бастау");
    await p.locator("[data-start] button[type=submit]").click();
    await look("сұрақ");
    await p.locator("[data-fin]").click();
    await p.locator("[data-end]").click();
    await look("нәтиже");
    expect(bad).toEqual([]);
    await c.close();
  });
}
