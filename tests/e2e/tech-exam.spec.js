// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// Технология академияларының емтиханы мен қайталауы (tools/academy/techexam.py, assets/js/ao-wings-lab-exam.js; қозғалтқышы - ao-wings-exam.js).
// Тексереміз: қор тек академияның өз зертханаларынан; бет ашылғанда ештеңе жазылмайды; дұрыс жауап 100%; нәтиже ao17:<id>.fmt.x-те;
// зертхана бойынша нәтиже мен әлсіз сабаққа сілтеме нақты бетке апарады; қате кеткен сұрақ пен сабақтың карточкасы review.html-де қайта келеді; телефон, axe.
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
  await expect(page.locator('a[href="review.html"]')).toHaveText("Алдымен карточкаларды қайталап алу");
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
  expect(await page.locator(".wx-foot a").evaluateAll((a) => a.map((x) => x.getAttribute("href")))).toEqual(["index.html", "review.html"]);
  const { x, m } = await page.evaluate(() => JSON.parse(localStorage.getItem("ao17:security")).fmt);
  expect([x.last, x.best, x.n]).toEqual([70, 70, 1]);
  expect(Object.keys(m)).toHaveLength(3);   // қате кеткен үш сұрақ қайталауға түсті
  for (const k of Object.keys(m)) expect(k).toMatch(/^(sec|net)-[a-z0-9-]+\.b[a-z0-9]+$/);   // «Менің оқуым» беті танитын пішін
  expect(errs).toEqual([]);
});

const today = (page, d = 0) => page.evaluate((d) => AO17Exam.day(d), d);
const fmt = (page, id) => page.evaluate((k) => (JSON.parse(localStorage.getItem(k) || "{}").fmt || {}), "ao17:" + id);

test("карточка қоры: зертхана бетіндегі карточканың кілтімен; моделі керек сұрақ жаңа болып ұсынылмайды", async () => {
  for (const [id, labs] of Object.entries(LABS)) {
    const b = bank(id), html = fs.readFileSync(path.join(ROOT, `academy/${id}/review.html`), "utf8");
    const own = b.lessons.flatMap((L) => L.cards).filter((c) => c.length > 2), all = b.lessons.flatMap((L) => L.cards);
    expect(own.map((c) => c[1]).filter((q) => !APART.test(q)), id).toEqual([]);
    expect(html).toContain(`<li>${all.length - own.length} карточка</li>`);
    expect(fs.readFileSync(path.join(ROOT, `academy/${id}/index.html`), "utf8")).toMatch(new RegExp(`<a href="review\\.html">.*?${all.length - own.length} карточка: ұмыта`));
    // сабақ бетінің дерегімен салыстыру: кілті, сұрағы мен жауабы бір
    const w = {};
    for (const l of labs) new Function("window", fs.readFileSync(path.join(ROOT, `academy/3d/${l}/lite.js`), "utf8"))(w);
    for (const L of b.lessons) expect(L.cards.map((c) => c[0]), L.sid).toEqual(w.AO17Lite[L.sid].cards.map((c) => c[0]));
  }
});

test("сабақта қате кеткен сұрақ ертең академияның қайталау бетінде сұралады, екі рет дұрыс жауаптан соң жабылады", async ({ page }) => {
  const errs = collectErrors(page), L = bank("software").lessons[0], file = L.id.replace("../", "academy/") + ".html";
  await blockFonts(page.context());
  await page.goto(file);
  const q = page.locator(".l3-quiz .l3-q").first(), ans = +(await q.getAttribute("data-answer")), key = await q.getAttribute("data-xk");
  await q.locator(".l3-opt").nth(ans === 0 ? 1 : 0).click();
  await expect(q.locator(".l3-fb")).toContainText("Бұл сұрақ ертең «Карточкаларды қайталау» бетінде қайта келеді.");
  await q.locator(".l3-opt").nth(ans === 2 ? 1 : 2).click();   // екінші қате қайта жазылмайды
  await expect(q.locator(".l3-fb")).not.toContainText("ертең");
  await expect(page.locator('.l3-exam a[href$="software/review.html"]')).toHaveText("Карточкаларды қайталау");
  await page.goto("academy/software/review.html");
  expect((await fmt(page, "software")).m).toEqual({ [key]: { box: 1, due: await today(page, 1), n: 1 } });
  await expect(page.locator(".wx-panel h2")).toHaveText("Карточка әлі жиналмаған");
  await expect(page.locator(".wx-panel")).toContainText("Қате кеткен 1 сұрақ кезегін күтіп тұр: ең жақыны ертең.");
  await expect(page.locator("[data-type]")).toHaveCount(0);   // сұрақ-карточкада теріп жазу режимі жоқ
  // ертеңі: сұрақ емтихандағы қалыбымен келеді
  const B = Object.fromEntries(bank("software").lessons.flatMap((x) => x.base.map((b) => [b[0], b[1][b[2]]])));
  for (const [box, say, next] of [[1, "Тағы бір рет дұрыс жауап берсең, жабылады", 2], [2, "Екі рет дұрыс жауап бердің", 3]]) {
    await page.evaluate(([k, x, b]) => { const s = JSON.parse(localStorage.getItem(k)); s.fmt.m[x] = { box: b, due: AO17Exam.day(-1), n: b }; localStorage.setItem(k, JSON.stringify(s)); }, ["ao17:software", key, box]);
    await page.reload();
    await expect(page.locator(".wx-panel h2")).toHaveText("Бүгін 1 сұрақ күтіп тұр");
    await page.locator("[data-start]").click();
    const ok = B[(await page.locator(".wx-qt").textContent()).replace(/\u00a0/g, " ")];
    await page.locator(".wx-ans label", { hasText: ok }).filter({ has: page.locator("span", { hasText: ok }) }).first().click();
    await page.locator("[data-ans] button[type=submit]").click();
    await expect(page.locator(".wx-ses h2")).toHaveText("Дұрыс!");
    await expect(page.locator(".wx-ses")).toContainText(say);
    expect((await fmt(page, "software")).m[key].box).toBe(next);
  }
  expect(errs).toEqual([]);
});

test("карточка: сұрақ бірінші, жауабы мен түсіндірмесі ашқанда; кестесі сабақ бетімен ортақ", async ({ page }) => {
  const errs = collectErrors(page), b = bank("engineering"), [L, M] = b.lessons, own = b.lessons.find((x) => x.cards.some((c) => c.length > 2)), oc = own.cards.find((c) => c.length > 2);
  await blockFonts(page.context());
  await page.goto("academy/engineering/review.html");
  await page.locator(".wx-panel [data-new]").click();
  const n = L.cards.filter((c) => c.length === 2).length, q = L.base[L.cards.find((c) => c.length === 2)[1]], same = (s) => s.replace(/\u00a0/g, " ");
  await expect(page.locator(".wx-cnt b")).toHaveText(`0 / ${n}`);
  await expect(page.locator(".wx-ck")).toHaveText(L.kk);
  expect(same(await page.locator(".wx-def").textContent())).toBe(q[0]);
  await expect(page.locator(".wx-term")).toHaveCount(0);
  await page.locator("[data-open]").click();
  expect(same(await page.locator(".wx-term").textContent())).toBe(q[1][q[2]]);
  expect(same(await page.locator(".wx-exm").textContent())).toBe(q[3]);
  await page.keyboard.press("1");
  for (let i = 0; i < n; i++) { await page.locator("[data-open]").click(); await page.locator('[data-g="2"]').click(); }
  await expect(page.locator(".wx-ses h2")).toHaveText(`${n} карточка өтілді`);
  await expect(page.locator(".wx-hard a")).toHaveAttribute("href", `${L.id}.html#wl-play`);
  expect(fs.readFileSync(path.join(ROOT, "academy/engineering", L.id + ".html"), "utf8")).toContain('id="wl-play"');
  const srs = (await fmt(page, "engineering")).srs;
  expect(Object.keys(srs).sort()).toEqual(L.cards.filter((c) => c.length === 2).map((c) => `${L.sid}-${c[0]}`).sort());
  // сабақта басталған, моделі керек карточка да кезегі келсе осында шығады; басқа сабақтан жаңа карточка ұсынылады
  await page.evaluate(([k, id]) => localStorage.setItem(k, JSON.stringify({ fmt: { srs: { [id]: { box: 2, due: AO17Exam.day(-1), n: 3 } } } })), ["ao17:engineering", `${own.sid}-${oc[0]}`]);
  await page.reload();
  await expect(page.locator(".wx-panel h2")).toHaveText("Бүгін 1 карточка күтіп тұр");
  await page.locator(".wx-new summary").click();
  await expect(page.locator(`.wx-new [data-new="${M.id}"]`)).toHaveText(`Бастау: ${M.cards.filter((c) => c.length === 2).length}`);
  await page.locator("[data-start]").click();
  expect(same(await page.locator(".wx-def").textContent())).toBe(oc[1]);
  await page.locator("[data-open]").click();
  expect(same(await page.locator(".wx-term").textContent())).toBe(oc[2]);
  // академия беті мен «Менің оқуым» осы бетке апарады
  await page.goto("academy/engineering/index.html");
  await expect(page.locator('a[href="review.html"] strong')).toHaveText("Бүгін 1 карточка күтіп тұр.");
  await page.goto("academy/study.html");
  await expect(page.locator('#main a[href$="academy/engineering/review.html"]').first()).toBeVisible();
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
    await p.goto("academy/engineering/review.html");
    await look("қайталау: бастау");
    await p.locator(".wx-panel [data-new]").click();
    await look("қайталау: сұрақ");
    await p.locator("[data-open]").click();
    await look("қайталау: жауап");
    expect(bad).toEqual([]);
    await c.close();
  });
}
