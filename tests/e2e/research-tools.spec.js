// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// Ғылыми зерттеу академиясының 12 құралы (assets/js/research.js). Күтілетін сандар Python-да (numpy, t үлестірімін сандық интегралдау) бөлек есептелді
// және сабақтағы мысалмен бірдей. Қосымша: қате енгізу, мысал мен оқушының өз жазбасы, «Зерттеу паспорты», 390 px. «Сынап көр» - tries.spec.js.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const { blockFonts, collectErrors } = require("../support/helpers");

const KEY = "ao17:research", AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const open = async (page, lid, tool) => { await page.goto(`/academy/research/${lid}.html`); return page.locator(`.mk-app[data-tool="${tool}"]`); };
const store = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || "{}"), KEY);
const fill = async (a, o) => { for (const [k, v] of Object.entries(o)) { const f = a.locator(`[name="${k}"]`); if ((await f.evaluate((e) => e.tagName)) === "SELECT") await f.selectOption(v); else await f.fill(v); } };
const TOOLS = [["r01", "rq"], ["r02", "search"], ["r03", "craap"], ["r04", "hypo"], ["r05", "groups"], ["r06", "sample"], ["r07", "survey"], ["r08", "stats"], ["r09", "ttest"], ["r10", "chart"], ["r11", "cite"], ["r12", "abstract"]];
test.beforeEach(async ({ page }) => { await blockFonts(page); });

test("формулалар: Python-мен бөлек есептелген сандарға тең", async ({ page }) => {
  await open(page, "r09", "ttest");
  const r = await page.evaluate(() => {
    const R = window.AO17Research, A = [12, 14, 15, 15, 16, 17, 17, 18, 19, 20, 21], B = [11, 12, 13, 13, 14, 14, 14, 15, 15, 16, 16, 17];
    const w = (a, b) => { const x = R.welch(a, b); return [x.t, x.df, x.p, x.d]; };
    return { w1: w(A, B), w2: w([...A, 35], B), w3: w([5.5, 9.1, 7.2, 6], [8, 9.9, 12.1]), d: R.describe([...A, 35]), flat: [R.welch([5, 5], [7, 7]), R.welch([1], [2, 3]), R.describe([0.1, 0.1, 0.1]).sd],
      s: [[95, 0.05, 0.5, 600, 0.7], [95, 0.025, 0.5, 0, 1], [99, 0.03, 0.3, 1200, 0.62], [95, 0.05, 0.5, 60000, 0.7]].map((q) => { const x = R.sampleSize(...q); return [x.n, x.inv]; }),
      nums: ["16,7 14,2", "12, 15, 18", "12,15,18", "16.7;14.2", "−5 +3 .5", "5e3 abc 12a"].map(R.parseNums), fp: [0.01577, 0.0004, 0.0498, 0.99999].map(R.fp), show: [-1234.567, 0.00123, 1e-17, 2500000].map((x) => R.show(x, 2)) };
  });
  const near = (a, b) => a.forEach((x, i) => expect(x).toBeCloseTo(b[i], 8));
  near(r.w1, [2.682404518168925, 16.95564560302419, 0.015767617093927266, 1.1405388772805818]);
  near(r.w2, [2.3115171361611715, 12.942749828720261, 0.03792174507798407, 0.9436729192157226]);
  near(r.w3, [-2.133249675625633, 3.7257145039002957, 0.1049059812324531, -1.699170937431559]);
  near([r.d.mean, r.d.sd, r.d.med, r.d.q1, r.d.q3, r.d.lo, r.d.hi], [18.25, 5.863988713867348, 17, 15, 19.25, 8.625, 25.625]);
  expect(r.d.out).toEqual([35]);
  expect(r.flat).toEqual([null, null, 0]);
  expect(r.s).toEqual([[235, 336], [1537, 1537], [677, 1092], [382, 546]]);
  expect(r.nums).toEqual([[16.7, 14.2], [12, 15, 18], [12, 15, 18], [16.7, 14.2], [-5, 3, 0.5], []]);
  expect(r.fp).toEqual(["p = 0,016", "p < 0,001", "p = 0,0498", "p > 0,999"]);
  expect(r.show).toEqual(["−1\u00a0234,57", "0,00123", "0", "2\u00a0500\u00a0000"]);
});

test("ашылған бойда сабақтағы мысалдың өзі: сұрау, іріктеме, статистика, t-тест, график", async ({ page }) => {
  let a = await open(page, "r02", "search");
  await expect(a.locator("[data-q]")).toHaveText('(ventilation OR "air quality" OR CO2) AND (attention OR concentration) AND (school OR classroom)');
  a = await open(page, "r06", "sample");
  await expect(a.locator("[data-s]")).toHaveText("Керек жауап: 235");
  await expect(a.locator("[data-st]")).toContainText("1,96² × 0,5 × 0,5 / 0,05² = 384,16");
  await expect(a.locator("[data-st]")).toContainText(/235 \/ 0,7 → сауалнаманы 336 адамға жібер/);
  a = await open(page, "r08", "stats");
  await expect(a.locator("[data-s]")).toHaveText("n = 12, орта = 18,25, SD = 5,86");
  await expect(a.locator("[data-t]")).toContainText("8,625 … 25,625");
  await expect(a.locator("[data-i]")).toContainText("онсыз 16,73");
  await a.locator("[name=rm]").check();
  await expect(a.locator("[data-s]")).toHaveText("n = 11, орта = 16,73, SD = 2,69");
  a = await open(page, "r09", "ttest");
  await expect(a.locator("[data-s]")).toHaveText("t = 2,68, p = 0,016");
  await expect(a.locator("[data-p]")).toContainText("Коэннің d = 1,14 (үлкен әсер)");
  await fill(a, { a: "12 14 15 15 16 17 17 18 19 20 21 35" });
  await expect(a.locator("[data-s]")).toHaveText("t = 2,31, p = 0,038");
  a = await open(page, "r10", "chart");
  await expect(a.locator("[data-s]")).toHaveText("5 / 5 ереже орындалды.");
  await a.locator("[name=y0]").uncheck();   // сабақта: ось 14-тен басталса, бағана он еседен де биік
  await expect(a.locator("[data-n]")).toContainText("16,1 есе биік, ал мәні 1,18 есе ғана үлкен");
  await expect(a.locator("[data-s]")).toHaveText("4 / 5 ереже орындалды.");
});

test("ескерту көрінеді: шектен шыққан, сан емес, оқылмаған жазба үнсіз түзетілмейді; NaN жоқ", async ({ page }) => {
  const errs = collectErrors(page);
  let a = await open(page, "r06", "sample");
  await fill(a, { e: "0", p: "abc", N: "-3", rr: "500" });
  for (const t of ["«Қателік шегі» 0,5-50 аралығында", "«Күтілетін үлес» өрісіне сан жаз", "«Бас жиынтық» 1-10", "«Жауап беру үлесі» 1-100 аралығында болсын: әзірге 100 деп алдық."]) await expect(a.locator("[data-w]")).toContainText(t);
  await fill(a, { e: "2,5", p: "33.3", N: "100", rr: "50" });
  await expect(a.locator("[data-w]")).toBeHidden();
  await expect(a.locator("[data-st]")).toContainText("0,333 × 0,667 / 0,025²");   // бөлшек 0,03-ке дөңгелектелмейді
  await expect(a.locator("[data-r] .is-no")).toContainText("Сауалнама жіберетін адам жетеді");
  a = await open(page, "r08", "stats");
  await fill(a, { x: "5 12а 7,5 xyz 6 5 9" });
  await expect(a.locator("[data-w]")).toHaveText("Есепке кірмегені (сан емес не тым үлкен): 12а; xyz.");
  await expect(a.locator("[data-s]")).toHaveText("n = 5, орта = 6,5, SD = 1,73");
  await fill(a, { x: "7" });
  await expect(a.locator("[data-s]")).toHaveText("n = 1, орта = 7, SD = -");
  a = await open(page, "r10", "chart");
  await fill(a, { d: "Желдетілген 16,7\nЖабық: 14.2\nқате жол" });
  await expect(a.locator("[data-w]")).toContainText("«қате жол»");
  await expect(a.locator("svg")).toHaveAttribute("aria-label", /Желдетілген: 16,7; Жабық: 14,2$/);
  a = await open(page, "r05", "groups");
  await fill(a, { ids: "Қ1\nҚ1\nҚ2\nҚ3\nҚ4", seed: "0" });
  await expect(a.locator("[data-n]")).toContainText("«Бастапқы сан» 1-999999 аралығында");
  await expect(a.locator("[data-n]")).toContainText("Қайталанған код бір рет саналды, артығы: 1.");
  for (const [lid, tool] of TOOLS) {
    a = await open(page, lid, tool);
    for (const v of ["", "0", "-5", "99999999999999999999", "Ә".repeat(1500)]) {
      await a.evaluate((r, v) => r.querySelectorAll("input:not([type=checkbox]), textarea").forEach((f) => { f.value = v; f.dispatchEvent(new Event("input", { bubbles: true })); }), v);
      expect(await a.evaluate((r) => /NaN|Infinity|undefined/.test(r.innerHTML)), `${lid} «${v.slice(0, 9)}»`).toBe(false);
    }
  }
  expect(errs).toEqual([]);
});

test("сөз тексерістері: бүтін сөз ретінде оқылады, жалған белгі жоқ", async ({ page }) => {
  let a = await open(page, "r01", "rq");
  await fill(a, { q: "Ұйқы ұзақтығы мен тест балы арасында байланыс бар ма екен осы сыныпта?" });
  await expect(a.locator("[data-t]")).toHaveText("Сұрақтың түрі: Байланыс");
  const m = await page.evaluate(() => ["оқушының санасы", "балық аулау", "космос", "10-сынып", "дұрыс жауап саны", "тест балына", "уақытын", "3 минуттық"].map((t) => window.AO17Research.MEASURE.test(t)));
  expect(m).toEqual([false, false, false, false, true, true, true, true]);
  expect(await page.evaluate(() => ["зейін тестінің нәтижесіне", "ұйқы ұзақтығы", "CO2 деңгейі", "метро", "көңіл күй"].map((t) => window.AO17Research.MEASURE.test(t)))).toEqual([true, true, true, false, false]);
  expect(await page.evaluate(() => ["Үзілісте 10 минут желдеткеннен кейін оқушылар", "10 сынып оқушылары", "24 10-сынып оқушысы"].map((t) => window.AO17Research.PEOPLE.test(t)))).toEqual([false, false, true]);
  expect(await page.evaluate(() => ["10-сынып жақсарды", "CO2 азайды", "балл 16,73-ке жетті"].map((t) => window.AO17Research.resNum(t)))).toEqual([false, false, true]);
  expect(await page.evaluate(() => ["Кабинет таза ма?", "Кабинет жиі желдетіледі", "Қаншалықты жиі желдетіледі?", "Ауаны қалай бағалайсыз?", ""].map((t) => window.AO17Research.scaleFor(t)))).toEqual([["q", "f"], ["5", "7"], ["f"], ["q"], null]);
  expect(await page.evaluate(() => ["Ақтөбе, 1 200,5", "Ақтөбе 1 000,5", "2024 100,5"].map((t) => window.AO17Research.parseRows(t)[0]))).toEqual([["Ақтөбе", 1200.5], ["Ақтөбе", 1000.5], ["2024", 100.5]]);
  const n = await page.evaluate(() => ["10-сынып оқушылары", "24 оқушы кездейсоқ", "24 оныншы сынып оқушысы", "n = 24", "Қатысушылар саны - 24", "CO2 деңгейі"].map((t) => window.AO17Research.PEOPLE.test(t)));
  expect(n).toEqual([false, true, true, true, true, false]);
  a = await open(page, "r04", "hypo");
  await fill(a, { iv: "Егер желдету.", dv: "дұрыс жауап саны", why: "себебі ауа тазарады" });
  await expect(a.locator("[data-h1]")).toHaveText("H1: Егер желдету болса, онда дұрыс жауап саны артады, себебі ауа тазарады.");
  a = await open(page, "r07", "survey");
  await expect(a.locator("[data-lk] li")).toHaveText(["Өте нашар", "Нашар", "Орташа", "Жақсы", "Өте жақсы"]);
  await expect(a.locator("[data-r] .is-no")).toHaveCount(0);
  await fill(a, { sc: "5" });   // «қалай бағалайсыз?» сұрағына келісу шкаласы сай емес
  await expect(a.locator("[data-r] .is-no")).toHaveText(/Шкала сұраққа сай.*сапа/);
  a = await open(page, "r12", "abstract");
  await fill(a, { disc: "The score improved." });
  await expect(a.locator("[data-r] li").nth(4)).toHaveClass("is-ok");
  await fill(a, { disc: "This proved it." });
  await expect(a.locator("[data-r] li").nth(4)).toHaveClass("is-no");
  a = await open(page, "r03", "craap");
  await fill(a, { c: "5", r: "5", a: "5", ac: "5", p: "1" });
  await expect(a.locator("[data-v]")).toHaveText("Сақтықпен: басқа дереккөзбен тексер.");
});

test("APA 7: баспасы жоқ ұйым кітабы сабақтағыдай, инициал, нөмір, DOI, әліпби реті", async ({ page }) => {
  const a = await open(page, "r11", "cite");
  await a.locator("[data-exm]").click();
  await expect(a.locator("[data-o]")).toHaveText("American Psychological Association. (2020). Publication manual of the American Psychological Association (7th ed.).");
  await expect(a.locator("[data-in]")).toHaveText("Мәтін ішінде: (American Psychological Association, 2020)");
  await expect(a.locator("[data-r] .is-no")).toHaveCount(0);
  await a.locator("[data-add]").click();
  const t = (o) => page.evaluate((o) => { const r = window.AO17Research.apa(o); return [r.text, r.intext]; }, o);
  expect(await t({ ty: "journal", au: "Lee, M.-J.\nKing, M.L., Jr.", yr: "2021", ti: "Is it true?", jn: "Sample Journal", vol: "4", iss: "2", pg: "12 - 15", doi: "doi:10.1000/ab" }))
    .toEqual(["Lee, M.-J., & King, M. L., Jr. (2021). Is it true? Sample Journal, 4(2), 12–15. https://doi.org/10.1000/ab", "(Lee & King, 2021)"]);
  expect(await t({ ty: "book", au: "Pub Co", yr: "2020", ti: "T", ed: "3", pub: "Pub Co" })).toEqual(["Pub Co. (2020). T (3rd ed.).", "(Pub Co, 2020)"]);
  expect((await t({ ty: "journal", au: "A, B\nC, D\nE, F", yr: "2020, May", ti: "T", jn: "J", vol: "1" }))[1]).toBe("(A et al., 2020)");
  await fill(a, { au: "Абай, Б.", pub: "" });   // адам автор болса, баспа керек
  await expect(a.locator("[data-r] .is-no")).toHaveText(/Баспасы бар/);
  await fill(a, { pub: "Мектеп", yr: "9999" });
  await expect(a.locator("[data-r] .is-no")).toHaveText(/Бұл жыл әлі келген жоқ/);
  await fill(a, { yr: "2019" });
  await a.locator("[data-add]").click();
  await a.locator("[data-add]").click();
  await expect(a.locator("[data-m]")).toHaveText("Бұл дереккөз тізімде бар.");
  await expect(a.locator("[data-l] li")).toHaveCount(2);
  await page.reload();
  await expect(a.locator("[data-l] li")).toHaveCount(2);
  await a.locator("[data-del]").first().focus();
  await page.keyboard.press("Enter");
  await expect(a.locator("[data-l] li")).toHaveCount(1);
});

test("«Сынап көр» жазу кезінде кездейсоқ орындалмайды, шалағай шешім өтпейді, дұрысы өтеді", async ({ page }) => {
  const type = async (a, n, v) => { await a.locator(`[name=${n}]`).click(); await page.keyboard.press("ControlOrMeta+A"); await page.keyboard.type(v, { delay: 25 }); await page.keyboard.press("Tab"); await page.waitForTimeout(60); };   // сынақ өрістен шыққан соң, келесі кезекте қаралады
  const got = () => page.locator(".mk-try li").evaluateAll((x) => x.map((e) => +e.classList.contains("is-ok")).join(""));
  let a = await open(page, "r06", "sample");
  await type(a, "N", "2000");   // жолдағы «2», «20» саны есепке алынбайды
  expect(await got()).toBe("000");
  await type(a, "N", "600000");
  expect(await got()).toBe("000");
  await type(a, "N", "60.000");   // нүктемен бөлінген мыңдық та 60 000 деп оқылады
  await expect(a.locator("[data-s]")).toHaveText("Керек жауап: 382");
  await expect.poll(got).toBe("010");
  a = await open(page, "r04", "hypo");
  await a.locator("[data-exm]").click();
  await type(a, "dv", "диктанттағы қате саны");
  expect(await got()).toBe("000");
  a = await open(page, "r09", "ttest");
  await type(a, "a", "12 15 14 13 16 17 15 14 12 13 15");
  expect(await got()).toBe("000");
  a = await open(page, "r02", "search");
  await type(a, "ex", "CO2");
  await expect(a.locator("[data-n]")).toContainText("әрі ізделіп, әрі алып тасталып тұр: CO2");
  expect(await got()).toBe("000");
  a = await open(page, "r12", "abstract");
  await a.locator("[data-exm]").click();
  await type(a, "res", "Орташа балл 16,73 және 14,17, р-мән 0,016, Коэннің d-сы - 1,14.");   // сабақтағы жазылуы, кирилше «р»
  await expect.poll(got).toBe("010");
});

[["мәтін", "abc"], ["бөтен тізім", { list: [null, 3, {}], draft: "x", own: "y" }], ["бөтен өрістер", { list: "zz", draft: [1], own: { q: 1 }, p: "x", t: "y", n: "k" }]].forEach(([name, v]) => test(`бүлінген сақтау құралды тоқтатпайды: ${name}`, async ({ page }) => {
  const errs = collectErrors(page);
  await open(page, "r01", "rq");
  await page.evaluate(([k, v, T]) => localStorage.setItem(k, JSON.stringify(Object.fromEntries([...T.map((x) => x[1]), "tries"].map((t) => [t, v])))), [KEY, v, TOOLS]);
  for (const [lid, tool] of TOOLS) {
    await page.goto(`/academy/research/${lid}.html`, { waitUntil: "domcontentloaded" });
    expect(await page.locator(`.mk-app[data-tool="${tool}"]`).evaluate((r) => [!!r.querySelector(".mk-grid2"), /ашылмады|NaN|undefined/.test(r.innerHTML)]), lid).toEqual([true, false]);
  }
  expect(errs).toEqual([]);
}));

test("өзгертілген мысал оқушының сақталған жазбасын баспайды", async ({ page }) => {
  const a = await open(page, "r04", "hypo");
  await fill(a, { iv: "ерте ұйықтаса" });
  await a.locator("[data-exm]").click();
  await fill(a, { dv: "балл" });
  await page.reload();
  await expect(a.locator("[data-exm]")).toHaveText("Өз жазбамды қайтару");
  await a.locator("[data-exm]").click();
  await expect(a.locator("[name=iv]")).toHaveValue("ерте ұйықтаса");
});

test("мысал оқушының жазбасын жоймайды және «Зерттеу паспортына» есептелмейді", async ({ page }) => {
  const pack = async () => { await page.goto("/academy/research/index.html"); return page.locator("[data-pack].is-done").evaluateAll((x) => x.map((e) => e.dataset.pack)); };
  let a = await open(page, "r04", "hypo");
  await fill(a, { iv: "ерте ұйықтаса", dv: "диктант балы", why: "ми демалады", ctrl: "мәтін, сынып" });
  await a.locator("[data-exm]").click();
  await expect(a.locator("[name=iv]")).toHaveValue("үзілісте 10 минут желдетсе");
  await page.reload();
  await expect(a.locator("[data-exm]")).toHaveText("Өз жазбамды қайтару");
  expect(await pack()).toEqual([]);
  a = await open(page, "r04", "hypo");
  await a.locator("[data-exm]").click();
  await expect(a.locator("[name=iv]")).toHaveValue("ерте ұйықтаса");
  await expect(a.locator("[data-h1]")).toHaveText("H1: Егер ерте ұйықтаса, онда диктант балы артады, себебі ми демалады.");
  expect((await store(page)).hypo.own).toBeUndefined();
  for (const [lid, tool] of [["r06", "sample"], ["r08", "stats"], ["r09", "ttest"]]) { a = await open(page, lid, tool); await a.locator("[data-s]").click(); }
  expect(await pack()).toEqual(["hypo"]);
  a = await open(page, "r12", "abstract");   // Әсемнің сандары оқушының нәтижесі болып көрсетілмейді
  await expect(a.locator("[data-pj]")).toContainText("Гипотеза: Егер ерте ұйықтаса");
  await expect(a.locator("[data-pj]")).not.toContainText("t-тест");
  a = await open(page, "r08", "stats");
  await a.locator("[data-exm]").click();
  await expect(a.locator("[name=x]")).toHaveValue("");
  await fill(a, { x: "3 4 5,5 6 7" });
  await page.reload();
  await expect(a.locator("[data-s]")).toHaveText("n = 5, орта = 5,1, SD = 1,6");
  expect(await pack()).toEqual(["hypo", "stats"]);
});

test("390 px: құралдар көлденең жылжымайды, сызба мәтіні шеттен шықпайды, өрістердің атауы бар, axe таза", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [lid, tool] of TOOLS) {
    const a = await open(page, lid, tool);
    if (tool === "chart" || tool === "stats") {   // сан атауға да, орта мен медиана сызығына да соқпайды
      await fill(a, tool === "chart" ? { d: "Қаңтар, −14\nАқпан, −9,5\nНаурыз, 2\nСәуір, 11" } : { x: "12 14 15 15 16 17 17 18 19 20 21 35 28 30 32 33 40 41,5" });
      const hit = await a.evaluate((root) => {
        const hard = [...root.querySelectorAll('svg text, svg line[stroke="var(--text)"]')].map((e) => [e.textContent || "|", e.getBoundingClientRect()]);
        return hard.flatMap(([t, p], i) => hard.slice(i + 1).filter(([u, q]) => !(t === "|" && u === "|") && p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 3 && q.top < p.bottom - 3).map(([u]) => t + "/" + u));
      });
      expect(hit, tool).toEqual([]);
    }
    if (tool === "chart") await fill(a, { d: "Қаңтар, -14\nАқпан, -9,5\nНаурыз, 2\nСәуір, 11\nМамыр, 1800000" });
    const r = await a.evaluate((root) => ({
      page: document.documentElement.scrollWidth,
      bare: [...root.querySelectorAll("input, select, textarea")].filter((f) => !(f.labels || []).length).length,
      number: root.querySelectorAll("input[type=number]").length,
      svg: [...root.querySelectorAll("svg text")].filter((t) => { const q = t.getBoundingClientRect(), s = t.closest("svg").getBoundingClientRect(); return q.left < s.left - 1 || q.right > s.right + 1 || q.height < 11; }).map((t) => t.textContent),
    }));
    expect(r, lid).toEqual({ page: 390, bare: 0, number: 0, svg: [] });
    await page.addScriptTag({ content: AXE });
    const v = await page.evaluate(async () => (await axe.run(document.getElementById("tool"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations.map((x) => `${x.id}: ${x.nodes[0].html.slice(0, 140)}`));
    expect(v, lid).toEqual([]);
  }
});
