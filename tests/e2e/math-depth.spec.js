// © 2026 AO17 командасы. All Rights Reserved.
// Тереңдік қабаты (tools/math_depth.py, docs/EXPLANATION-STANDARD.md): 10 деңгей навигаторы, оқу жолдары, «шығу тегі»,
// зертхана (болжа - өлше - бақыла - түсіндір), «ойлау қатесін тап», «шын ба, жалған ба», тар экран мен қолжетімділік.
// Үлгі сабақтар: «Функция ұғымы мен графигі» (week-0, графикті жылжыту), «Матрицалар» (week-10, матрицаның дәрежелері),
// «Туынды» (week-24, айырымдық қатынас), «Анықталған интеграл» (week-30, Риман қосындылары),
// «Ықтималдық және оның қасиеттері» (week-80, де Мере ойынын модельдеу).
const { test, expect } = require("@playwright/test");
const path = require("path");
const { execFileSync } = require("child_process");
const { ROOT, blockFonts, collectErrors, addAxe } = require("../support/helpers");

const LESSONS = ["week-0", "week-10", "week-24", "week-30", "week-80"];
// әр сұрақтың дұрыс жауабының экран оқитын атауы (формуладан: 8/3, Lₙ < I, f⁻¹(x), матрица (0, 1; 1, 0))
const OK_NAMES = {
  "week-0": ["3 бірлік солға жылжыту", "[2;5) ∪ (5;+∞)", "f⁻¹(x) = (x−3)/2", "9"],
  "week-10": ["19", "3×4", "A²+AB+BA+B²", "−I"],
  "week-24": ["6", "3x²", "2x", "жоқ"],
  "week-30": ["8/3", "0", "Lₙ < I", "−1/2"],
  "week-80": ["3/4", "25/216", "5/6", "1/2"],
};
const KEY = "cs50kz:math:depth";
const url = (w) => `math/lectures/${w}.html`;
async function open(page, w) {
  await blockFonts(page.context());
  await page.goto(url(w));
  await page.waitForFunction(() => window.CS50KZ_MATH && window.CS50KZ_MATH.ready);
}
const cells = (row) => row.locator("td").allTextContents();
const visibleRows = (lab, sel) => lab.locator(`${sel} tbody tr`).evaluateAll((tr) => tr.map((r) => [...r.cells].map((c) => c.textContent)));

test("тереңдік: беттер tools/math_depth/ деректерімен сәйкес, деректер sympy-мен тексерілген (math_depth.py --check)", () => {
  const out = execFileSync("python3", [path.join(ROOT, "tools/math_depth.py"), "--check"], { encoding: "utf8" });
  expect(out).toMatch(/5 сабақ сәйкес/);
});

for (const w of LESSONS) {
  test(`тереңдік (${w}): 10 деңгей бар бөлімдерге апарады, бөлімдердің орны стандартқа сай`, async ({ page }) => {
    const errs = collectErrors(page);
    await open(page, w);
    const nav = page.locator("nav.mx-depth");
    await expect(nav).toHaveAttribute("data-key", w);
    await expect(nav.locator("li[data-lv]")).toHaveCount(10);
    expect(await nav.locator(".mx-depth-n").allTextContents()).toEqual(["01", "02", "03", "04", "05", "06", "07", "08", "09", "10"]);
    expect(await nav.locator(".mx-depth-name").allTextContents()).toEqual(["Интуиция", "Неге керек", "Шығу тегі", "Көрнекі бейне", "Механизм", "Формаль теория", "Қорытып шығару", "Тәжірибе", "Қолданыс", "Шеберлік"]);
    // әр деңгей бетте бар бөлімге апарады
    const hrefs = await nav.locator("li[data-lv] a").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
    expect(hrefs).toEqual(["#intuition", "#warmup", "#origin", "#viz", "#explain", "#theory", "#derivations", "#lab", "#apply", "#mastery"]);
    for (const h of hrefs) await expect(page.locator(h)).toHaveCount(1);
    // навигатор «Бір сөйлеммен» блогынан бұрын; шығу тегі - интуициядан кейін, белгілерден бұрын;
    // зертхана - жаттығулардан бұрын; қолданыс пен шеберлік - қорытындыдан бұрын
    expect(await page.evaluate(() => !!(document.querySelector("nav.mx-depth").compareDocumentPosition(document.querySelector(".mx-big")) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
    const ids = await page.locator("article h2[id]").evaluateAll((els) => els.map((e) => e.id));
    const order = ["intuition", "origin", "symbols", "explain", "theory", "viz", "lab", "exercises", "project", "apply", "mastery", "summary"];
    expect(order.map((id) => ids.indexOf(id)).every((v, i, a) => v >= 0 && (i === 0 || v > a[i - 1])), ids.join(" ")).toBe(true);
    // шығу тегі: уақыт сызығы, қолданыс: кемінде 3 сала және сабақтың өз кіріспесі (басқа сабақтың ұғымы емес)
    expect(await page.locator(".mx-timeline > li").count()).toBeGreaterThanOrEqual(5);
    expect(await page.locator(".mx-apply-i").count()).toBeGreaterThanOrEqual(3);
    const lead = await page.locator("#apply + p").textContent();
    expect(lead).toMatch(/^Салалар әртүрлі, сұрақ біреу: /);
    if (w !== "week-24") expect(lead).not.toContain("туынды");
    // формуласы бар сілтеме мен батырманың атауы aria-label-де: KaTeX-тің MathML бөлігі атауға кірмейді,
    // әйтпесе «$3$ бірлік оңға» батырмасы «бірлік оңға» деп оқылады
    const unnamed = await page.locator("nav.mx-depth a, .mx-lab button, .mx-diag button, .mx-diag summary")
      .evaluateAll((els) => els.filter((e) => e.querySelector(".katex") && !e.getAttribute("aria-label")).map((e) => e.textContent.slice(0, 40)));
    expect(unnamed).toEqual([]);
    expect(errs).toEqual([]);
  });
}

test("тереңдік: жол таңдауы мен «қаралды» белгісі сақталады, бүлінген сақтау бетті сындырмайды", async ({ page }) => {
  const errs = collectErrors(page);
  await open(page, "week-24");
  const nav = page.locator("nav.mx-depth");
  // жолдар: әдепкі «Толық жол», «Жылдам түсіну» 4 деңгейден басқасын күңгірттейді, таңдау қайта жүктегенде сақталады
  const btn = (p) => nav.locator(`.mx-depth-paths button[data-path="${p}"]`);
  await expect(nav.locator(".mx-depth-paths")).toBeVisible();
  await expect(btn("full")).toHaveAttribute("aria-pressed", "true");
  await expect(nav.locator("li.is-off")).toHaveCount(0);
  await expect(nav.locator(".mx-depth-prog")).toContainText("Таңдалған жол: 10 деңгей. Қаралғаны:");
  await btn("quick").click();
  await expect(btn("quick")).toHaveAttribute("aria-pressed", "true");
  await expect(btn("full")).toHaveAttribute("aria-pressed", "false");
  expect(await nav.locator("li:not(.is-off)").evaluateAll((li) => li.map((l) => +l.dataset.lv))).toEqual([1, 2, 4, 9]);
  await expect(nav.locator(".mx-depth-prog")).toContainText("Таңдалған жол: 4 деңгей (01, 02, 04, 09). Қаралғаны:");
  // жолдан тыс деңгей күңгірт түспен (мөлдірлікпен емес - контраст сақталады), сипаттамасы жасырылады
  await expect(nav.locator('li[data-lv="3"] .mx-depth-d')).toBeHidden();
  await expect(nav.locator('li[data-lv="4"] .mx-depth-d')).toBeVisible();
  expect(await nav.locator('li[data-lv="3"]').evaluate((li) => getComputedStyle(li).opacity)).toBe("1");
  await btn("uni").click();
  expect(await nav.locator("li:not(.is-off)").evaluateAll((li) => li.map((l) => +l.dataset.lv))).toEqual([5, 6, 7, 8, 10]);
  await btn("quick").click();
  await page.reload();
  await page.waitForFunction(() => window.CS50KZ_MATH && window.CS50KZ_MATH.ready);
  await expect(btn("quick")).toHaveAttribute("aria-pressed", "true");
  expect(JSON.parse(await page.evaluate((k) => localStorage.getItem(k), KEY)).path).toBe("quick");

  // бөлім экранның жоғарғы жартысына жетсе - деңгей «қаралды» және бұл сақталады
  await page.evaluate(() => document.getElementById("origin").scrollIntoView({ block: "start" }));
  await expect(nav.locator('li[data-lv="3"]')).toHaveClass(/is-seen/);
  await expect.poll(async () => JSON.parse(await page.evaluate((k) => localStorage.getItem(k), KEY)).seen["week-24"]).toContain(3);
  await page.reload();
  await page.waitForFunction(() => window.CS50KZ_MATH && window.CS50KZ_MATH.ready);
  await expect(nav.locator('li[data-lv="3"]')).toHaveClass(/is-seen/);
  // басқа сабақтың «қаралды» тізімі бөлек
  await open(page, "week-30");
  await expect(page.locator('nav.mx-depth li[data-lv="3"]')).not.toHaveClass(/is-seen/);
  await expect(page.locator('nav.mx-depth .mx-depth-paths button[data-path="quick"]')).toHaveAttribute("aria-pressed", "true");
  // бүлінген сақтау бетті сындырмайды (беттің басына ораламыз: әйтпесе қайта жүктегенде бөлім қайта «қаралады»)
  await open(page, "week-24");
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.evaluate((k) => localStorage.setItem(k, JSON.stringify({ path: "x", seen: { "week-24": "бұзық" } })), KEY);
  await page.reload();
  await page.waitForFunction(() => window.CS50KZ_MATH && window.CS50KZ_MATH.ready);
  await expect(btn("full")).toHaveAttribute("aria-pressed", "true");
  await expect(nav.locator("li.is-seen")).toHaveCount(0);
  expect(errs).toEqual([]);
});

test("зертхана (туынды): болжам міндетті, өлшеу екі жақтан, қате болжамның себебі, |x| егізі", async ({ page }) => {
  const errs = collectErrors(page);
  await open(page, "week-24");
  const lab = page.locator(".mx-lab");
  const rev = lab.locator("[data-lab-reveal]");
  await expect(rev).toBeDisabled();
  await expect(lab.locator(".mx-lab-need")).toBeVisible();

  // сан емес болжам - нақты нұсқау
  await lab.locator("input[name=p]").fill("көп");
  await lab.locator(".mx-lab-pred button").click();
  await expect(lab.locator(".mx-lab-fb")).toContainText("Сан енгізіңіз");
  await lab.locator("input[name=p]").fill("9");
  await lab.locator(".mx-lab-pred button").click();
  await expect(lab.locator(".mx-lab-fb")).toHaveText("Болжамыңыз бекітілді: 9. Енді өлшеңіз.");
  await expect(rev).toBeDisabled();

  // өлшеу: бір жақтан үш өлшем жетпейді, теріс h керек
  for (const h of ["0.1", "1", "0.01"]) await lab.locator(`[data-h="${h}"]`).click();
  await expect(rev).toBeDisabled();
  await expect(lab.locator('[data-h="0.1"]')).toHaveAttribute("aria-pressed", "true");
  await lab.locator('[data-h="-0.01"]').click();
  await expect(rev).toBeEnabled();
  await expect(lab.locator(".mx-lab-need")).toBeHidden();
  // жолдар h ретімен (басу ретімен емес): оң h кішірейеді, сосын теріс h
  const rows = lab.locator(".mx-lab-table:not([data-twin-table]) tbody tr");
  await expect(rows).toHaveCount(4);
  expect((await visibleRows(lab, ".mx-lab-table:not([data-twin-table])")).map((r) => r[0])).toEqual(["1", "0,1", "0,01", "-0,01"]);
  expect(await cells(rows.nth(1))).toEqual(["0,1", "9,61", "6,1"]);
  expect(await cells(rows.nth(3))).toEqual(["-0,01", "8,9401", "5,99"]);

  // бақыла: өлшеу нәтижесі және қате болжам - сол қатенің түсіндірмесі ғана
  await expect(lab.locator(".mx-lab-truth")).toBeHidden();
  await rev.click();
  await expect(lab.locator(".mx-lab-truth")).toBeVisible();
  await expect(lab.locator(".mx-lab-truth")).toContainText("санына жақындайды");
  await expect(lab.locator(".mx-lab-res")).toHaveClass(/bad/);
  await expect(lab.locator(".mx-lab-res")).toHaveText("Болжамыңыз: 9. Айырманың себебін «Түсіндір» қадамы көрсетеді.");
  await expect(lab.locator('[data-wrong="9"]')).toBeVisible();
  await expect(lab.locator('[data-wrong="9"]')).toContainText("f(3)=9");
  await expect(lab.locator("[data-wrong]:visible")).toHaveCount(1);
  // жаңа болжам ескі салыстыруды өшіреді; дәл болжам - түсіндірме жоқ
  await lab.locator("input[name=p]").fill("6");
  await lab.locator(".mx-lab-pred button").click();
  await expect(lab.locator(".mx-lab-res")).toBeHidden();
  await expect(lab.locator(".mx-lab-truth")).toBeHidden();
  await expect(lab.locator("[data-wrong]:visible")).toHaveCount(0);
  await rev.click();
  await expect(lab.locator(".mx-lab-res")).toHaveClass(/ok/);
  await expect(lab.locator(".mx-lab-res")).toHaveText("Болжамыңыз: 6. Дәл таптыңыз.");
  await expect(lab.locator("[data-wrong]:visible")).toHaveCount(0);
  // үтірлі болжам қабылданады; дерегі жоқ қате болжамға басқа қатенің түсіндірмесі шықпайды
  await lab.locator("input[name=p]").fill("2,5");
  await lab.locator(".mx-lab-pred button").click();
  await expect(lab.locator(".mx-lab-fb")).toHaveText("Болжамыңыз бекітілді: 2,5. Енді өлшеңіз.");
  await rev.click();
  await expect(lab.locator(".mx-lab-res")).toContainText("Болжамыңыз: 2,5.");
  await expect(lab.locator("[data-wrong]:visible")).toHaveCount(0);
  await expect(lab.locator(".mx-lab-explain")).toContainText("6+h");

  // егіз: |x| нөлде - оң жақта 1, сол жақта -1
  const tw = lab.locator("table[data-twin-table]");
  await expect(tw).toBeHidden();
  await lab.locator("[data-lab-twin]").click();
  await expect(tw).toBeVisible();
  await expect(lab.locator("[data-lab-twin]")).toBeDisabled();
  const all = await visibleRows(lab, "table[data-twin-table]");
  expect(all.length).toBe(8);
  for (const [h, q] of all) expect(q, h).toBe(h.startsWith("-") ? "-1" : "1");
  expect(errs).toEqual([]);
});

test("зертхана (функция): f(x-2) төбесі, қате болжамның себебі, рет, шеңбер - функция емес", async ({ page }) => {
  const errs = collectErrors(page);
  await open(page, "week-0");
  const lab = page.locator(".mx-lab");
  const rev = lab.locator("[data-lab-reveal]");
  await expect(rev).toBeDisabled();
  await expect(lab.locator(".mx-lab-need")).toBeVisible();
  // «минус болса, солға» - ең жиі қате болжам
  await lab.locator("input[name=p]").fill("-2");
  await lab.locator(".mx-lab-pred button").click();
  await expect(lab.locator(".mx-lab-fb")).toHaveText("Болжамыңыз бекітілді: -2. Енді өлшеңіз.");
  // үш өлшем жеткілікті; жолдар басу ретімен емес, x өсуімен
  for (const x of ["4", "-2"]) await lab.locator(`[data-x="${x}"]`).click();
  await expect(rev).toBeDisabled();
  await lab.locator('[data-x="2"]').click();
  await expect(rev).toBeEnabled();
  await expect(lab.locator(".mx-lab-need")).toBeHidden();
  expect(await visibleRows(lab, ".mx-lab-table:not([data-twin-table])")).toEqual([["-2", "-4", "16"], ["2", "0", "0"], ["4", "2", "4"]]);
  await lab.locator('[data-x="0"]').click();
  expect((await visibleRows(lab, ".mx-lab-table:not([data-twin-table])")).map((r) => r[0])).toEqual(["-2", "0", "2", "4"]);
  await expect(lab.locator(".mx-lab-truth")).toBeHidden();
  await rev.click();
  await expect(lab.locator(".mx-lab-truth")).toBeVisible();
  await expect(lab.locator(".mx-lab-truth")).toContainText("Өлшеу:");
  await expect(lab.locator(".mx-lab-res")).toHaveText("Болжамыңыз: -2. Айырманың себебін «Түсіндір» қадамы көрсетеді.");
  await expect(lab.locator(".mx-lab-res")).toHaveClass(/bad/);
  await expect(lab.locator('[data-wrong="-2"]')).toBeVisible();
  await expect(lab.locator("[data-wrong]:visible")).toHaveCount(1);
  // жаңа болжам ескі салыстыруды өшіреді; f-тің өз төбесі (0) - басқа қате
  await lab.locator("input[name=p]").fill("0");
  await lab.locator(".mx-lab-pred button").click();
  await expect(lab.locator(".mx-lab-truth")).toBeHidden();
  await expect(lab.locator("[data-wrong]:visible")).toHaveCount(0);
  await rev.click();
  await expect(lab.locator('[data-wrong="0"]')).toBeVisible();
  await expect(lab.locator("[data-wrong]:visible")).toHaveCount(1);
  await lab.locator("input[name=p]").fill("2");
  await lab.locator(".mx-lab-pred button").click();
  await rev.click();
  await expect(lab.locator(".mx-lab-res")).toHaveText("Болжамыңыз: 2. Дәл таптыңыз.");
  await expect(lab.locator(".mx-lab-res")).toHaveClass(/ok/);
  await expect(lab.locator("[data-wrong]:visible")).toHaveCount(0);

  // егіз: x²+y²=25 - әр x-ке екі y, функция емес
  const twin = lab.locator("[data-lab-twin]");
  await expect(twin).toHaveAccessibleName("x²+y² = 25 үшін өлшеу");
  await twin.click();
  await expect(twin).toBeDisabled();
  const tw = await visibleRows(lab, "table[data-twin-table]");
  expect(tw.map((r) => r[0])).toEqual(["-2", "-1", "0", "1", "2", "3", "4"]);
  expect(tw.filter((r) => ["0", "3", "4"].includes(r[0]))).toEqual([["0", "5; -5"], ["3", "4; -4"], ["4", "3; -3"]]);
  expect(tw.every((r) => r[1].split("; ").length === 2)).toBe(true);
  expect(errs).toEqual([]);
});

// матрицаның дәрежелері: көзге 2×2 тор (aria-hidden), экран оқитын құралға жол-жолымен мәтін
const matRows = (lab, sel) => lab.locator(`${sel} tbody tr`).evaluateAll((tr) => tr.map((r) => {
  const c = [...r.cells];
  return [c[0].textContent, [...c[1].querySelectorAll(".mx-lab-mat > span")].map((x) => x.textContent), c[1].querySelector(".sr-only").textContent, c[2] ? c[2].textContent : null];
}));

test("зертхана (матрица): F^n дәрежелері n ретімен, қатынас алтын қимаға жақындайды, қате болжамның себебі, R егізі 4 қадам сайын қайталанады", async ({ page }) => {
  const errs = collectErrors(page);
  await open(page, "week-10");
  const lab = page.locator(".mx-lab");
  const rev = lab.locator("[data-lab-reveal]");
  await expect(rev).toBeDisabled();
  // «екі есе өседі» - ең жиі қате болжам
  await lab.locator("input[name=p]").fill("2");
  await lab.locator(".mx-lab-pred button").click();
  await expect(lab.locator(".mx-lab-fb")).toHaveText("Болжамыңыз бекітілді: 2. Енді өлшеңіз.");
  // үш өлшем керек (таңба шарты жоқ); жолдар басу ретімен емес, n өсуімен
  for (const n of ["20", "1"]) await lab.locator(`.mx-lab-hs [data-n="${n}"]`).click();
  await expect(rev).toBeDisabled();
  await lab.locator('.mx-lab-hs [data-n="4"]').click();
  await expect(rev).toBeEnabled();
  await expect(lab.locator(".mx-lab-need")).toBeHidden();
  expect(await matRows(lab, ".mx-lab-table:not([data-twin-table])")).toEqual([
    ["1", ["1", "1", "1", "0"], "1-жол: 1 және 1; 2-жол: 1 және 0", "1"],
    ["4", ["5", "3", "3", "2"], "1-жол: 5 және 3; 2-жол: 3 және 2", "1,666667"],
    ["20", ["10946", "6765", "6765", "4181"], "1-жол: 10946 және 6765; 2-жол: 6765 және 4181", "1,618034"],
  ]);
  // тор тек көзге: экран оқитын құрал мәтінді бір рет оқиды
  await expect(lab.locator(".mx-lab-mat").first()).toHaveAttribute("aria-hidden", "true");
  await rev.click();
  await expect(lab.locator(".mx-lab-truth")).toBeVisible();
  await expect(lab.locator(".mx-lab-truth")).toContainText("алтын қима");
  await expect(lab.locator(".mx-lab-res")).toHaveClass(/bad/);
  await expect(lab.locator('[data-wrong="2"]')).toBeVisible();
  await expect(lab.locator('[data-wrong="2"]')).toContainText("13=8+5");
  await expect(lab.locator("[data-wrong]:visible")).toHaveCount(1);
  // бөлшек болжам: n = 3 кездегі мәнді шек деп санау
  await lab.locator("input[name=p]").fill("3/2");
  await lab.locator(".mx-lab-pred button").click();
  await expect(lab.locator(".mx-lab-fb")).toHaveText("Болжамыңыз бекітілді: 3/2. Енді өлшеңіз.");
  await rev.click();
  await expect(lab.locator('[data-wrong="1.5"]')).toBeVisible();
  await expect(lab.locator("[data-wrong]:visible")).toHaveCount(1);
  // ондық жуықтау tol ішінде - «өте жақын», түбірмен жазылған дәл жауап - «дәл»
  await lab.locator("input[name=p]").fill("1,62");
  await lab.locator(".mx-lab-pred button").click();
  await rev.click();
  await expect(lab.locator(".mx-lab-res")).toHaveText("Болжамыңыз: 1,62. Өте жақын таптыңыз.");
  await lab.locator("input[name=p]").fill("(1+sqrt(5))/2");
  await lab.locator(".mx-lab-pred button").click();
  await rev.click();
  await expect(lab.locator(".mx-lab-res")).toHaveText("Болжамыңыз: (1+sqrt(5))/2. Дәл таптыңыз.");
  await expect(lab.locator(".mx-lab-res")).toHaveClass(/ok/);
  await expect(lab.locator("[data-wrong]:visible")).toHaveCount(0);
  await expect(lab.locator(".mx-lab-explain")).toContainText("Фибоначчи");

  // егіз: R - 90°-қа бұру, дәрежелері R, -I, -R, I, ... қайталанады, шегі жоқ
  const twin = lab.locator("[data-lab-twin]");
  await expect(twin).toHaveAccessibleName("R = (0, −1; 1, 0) үшін өлшеу");
  await twin.click();
  await expect(twin).toBeDisabled();
  const tw = await matRows(lab, "table[data-twin-table]");
  expect(tw.map((r) => r[0])).toEqual(["1", "2", "3", "4", "5", "6", "10", "20"]);
  const R = ["0", "-1", "1", "0"], mI = ["-1", "0", "0", "-1"], mR = ["0", "1", "-1", "0"], I = ["1", "0", "0", "1"];
  expect(tw.map((r) => r[1])).toEqual([R, mI, mR, I, R, mI, mI, I]);
  expect(tw.every((r) => r[3] === null)).toBe(true);
  expect(errs).toEqual([]);
});

test("зертхана (ықтималдық): де Мере ойыны - бір ұзақ тәжірибе, кесте тұрақты (seed), қате болжам wtol аралығында танылады, екінші ойын 1/2-ден төмен", async ({ page }) => {
  const errs = collectErrors(page);
  await open(page, "week-80");
  const lab = page.locator(".mx-lab");
  const rev = lab.locator("[data-lab-reveal]");
  const main = ".mx-lab-table:not([data-twin-table])";
  const guess = async (v) => { await lab.locator("input[name=p]").fill(v); await lab.locator(".mx-lab-pred button").click(); await rev.click(); };
  await expect(rev).toBeDisabled();
  // «төрт рет 1/6» - де Мере заманынан бергі ең жиі қате
  await lab.locator("input[name=p]").fill("2/3");
  await lab.locator(".mx-lab-pred button").click();
  await expect(lab.locator(".mx-lab-fb")).toHaveText("Болжамыңыз бекітілді: 2/3. Енді өлшеңіз.");
  // үш өлшем; жолдар N өсуімен. Сандар - mulberry32(1654) модельдеуі: tools/math_depth.py оның Python көшірмесімен
  // бірдей мәндерді есептеп, ең үлкен N-де жиіліктің дәл мәннен (671/1296) 3σ-дан алыс еместігін тексереді
  for (const n of ["100000", "10"]) await lab.locator(`.mx-lab-hs [data-n="${n}"]`).click();
  await expect(rev).toBeDisabled();
  await lab.locator('.mx-lab-hs [data-n="1000"]').click();
  await expect(rev).toBeEnabled();
  await expect(lab.locator(".mx-lab-hs [data-n=\"100000\"]")).toHaveText("N = 100\u00a0000");
  expect(await visibleRows(lab, main)).toEqual([["10", "7", "0,7"], ["1000", "523", "0,523"], ["100\u00a0000", "51\u00a0644", "0,5164"]]);
  await rev.click();
  await expect(lab.locator(".mx-lab-truth")).toBeVisible();
  await expect(lab.locator(".mx-lab-truth")).toContainText("тұрақтанады");
  await expect(lab.locator(".mx-lab-res")).toHaveClass(/bad/);
  const why = (k) => lab.locator(`[data-wrong="${k}"]`);
  await expect(why("0.6666666667")).toBeVisible();
  await expect(why("0.6666666667")).toContainText("ортақ бөліктерді бірнеше рет санайды");
  await expect(lab.locator("[data-wrong]:visible")).toHaveCount(1);
  // ондық жуықтау да сол қате ой (wtol = 0,005), ал одан алысы - жай қате
  await guess("0,67");
  await expect(why("0.6666666667")).toBeVisible();
  await guess("0,66");
  await expect(lab.locator("[data-wrong]:visible")).toHaveCount(0);
  await expect(lab.locator(".mx-lab-res")).toHaveText("Болжамыңыз: 0,66. Айырманың себебін «Түсіндір» қадамы көрсетеді.");
  await guess("1/2");
  await expect(why("0.5")).toBeVisible();
  await guess("625/1296");
  await expect(why("0.4822530864")).toBeVisible();
  await expect(why("0.4822530864")).toContainText("қарама-қарсы оқиғаның");
  await expect(lab.locator("[data-wrong]:visible")).toHaveCount(1);
  // tol ішінде - «өте жақын», толықтауыш арқылы жазылған дәл жауап - «дәл»
  await guess("0,52");
  await expect(lab.locator(".mx-lab-res")).toHaveText("Болжамыңыз: 0,52. Өте жақын таптыңыз.");
  await guess("1-(5/6)^4");
  await expect(lab.locator(".mx-lab-res")).toHaveText("Болжамыңыз: 1-(5/6)^4. Дәл таптыңыз.");
  await expect(lab.locator(".mx-lab-res")).toHaveClass(/ok/);
  await expect(lab.locator("[data-wrong]:visible")).toHaveCount(0);
  await expect(lab.locator(".mx-lab-explain")).toContainText("Толықтауыш ережесі");

  // егіз: де Мере «пропорция ережесімен» бірдей тиімді деп санаған екінші ойын (24 лақтыру, екі сүйек)
  const twin = lab.locator("[data-lab-twin]");
  await expect(twin).toHaveAccessibleName("Екінші ойынды модельдеу");
  await expect(lab.locator(".mx-lab-twin-why")).toBeHidden();
  await twin.click();
  await expect(twin).toBeDisabled();
  expect(await visibleRows(lab, "table[data-twin-table]")).toEqual([["10", "0,4"], ["100", "0,53"], ["1000", "0,481"], ["10\u00a0000", "0,4889"], ["100\u00a0000", "0,4918"]]);
  await expect(lab.locator(".mx-lab-twin-why")).toBeVisible();
  await expect(lab.locator(".mx-lab-twin-why")).toContainText("арифметика өзіне-өзі қайшы келеді");
  // қайта ашқанда кесте сол күйі (тұрақты seed)
  await page.reload();
  await page.waitForFunction(() => window.CS50KZ_MATH && window.CS50KZ_MATH.ready);
  await lab.locator('.mx-lab-hs [data-n="10000"]').click();
  expect(await visibleRows(lab, main)).toEqual([["10\u00a0000", "5217", "0,5217"]]);
  expect(errs).toEqual([]);
});

test("зертхана (интеграл): Риман қосындылары n ретімен, бөлшек болжам, жақын болжам, 1/x егізі шексіз өседі", async ({ page }) => {
  const errs = collectErrors(page);
  await open(page, "week-30");
  const lab = page.locator(".mx-lab");
  const rev = lab.locator("[data-lab-reveal]");
  await lab.locator("input[name=p]").fill("4");
  await lab.locator(".mx-lab-pred button").click();
  await expect(lab.locator(".mx-lab-fb")).toHaveText("Болжамыңыз бекітілді: 4. Енді өлшеңіз.");
  // үш өлшем керек (таңба шарты жоқ); жолдар басу ретімен емес, n өсуімен
  for (const n of ["100", "1"]) await lab.locator(`[data-n="${n}"]`).click();
  await expect(rev).toBeDisabled();
  await lab.locator('[data-n="10"]').click();
  await expect(rev).toBeEnabled();
  await lab.locator('[data-n="1000"]').click();
  expect(await visibleRows(lab, ".mx-lab-table:not([data-twin-table])")).toEqual([
    ["1", "0", "8"], ["10", "2,28", "3,08"], ["100", "2,6268", "2,7068"], ["1000", "2,6627", "2,6707"],
  ]);
  await rev.click();
  await expect(lab.locator(".mx-lab-truth")).toBeVisible();
  await expect(lab.locator(".mx-lab-res")).toHaveClass(/bad/);
  await expect(lab.locator('[data-wrong="4"]')).toBeVisible();
  await expect(lab.locator("[data-wrong]:visible")).toHaveCount(1);
  // n = 4 кездегі сол жақ қосынды - жуықтауды дәл мән деп санау
  await lab.locator("input[name=p]").fill("1,75");
  await lab.locator(".mx-lab-pred button").click();
  await rev.click();
  await expect(lab.locator('[data-wrong="1.75"]')).toBeVisible();
  await expect(lab.locator('[data-wrong="1.75"]')).toContainText("L_4");
  // бөлшек болжам оқушы жазғандай көрсетіледі және дәл саналады
  await lab.locator("input[name=p]").fill("8/3");
  await lab.locator(".mx-lab-pred button").click();
  await expect(lab.locator(".mx-lab-fb")).toHaveText("Болжамыңыз бекітілді: 8/3. Енді өлшеңіз.");
  await rev.click();
  await expect(lab.locator(".mx-lab-res")).toHaveText("Болжамыңыз: 8/3. Дәл таптыңыз.");
  // ондық жуықтау: шегі (tol) ішінде - «өте жақын»
  await lab.locator("input[name=p]").fill("2,67");
  await lab.locator(".mx-lab-pred button").click();
  await rev.click();
  await expect(lab.locator(".mx-lab-res")).toHaveClass(/ok/);
  await expect(lab.locator(".mx-lab-res")).toHaveText("Болжамыңыз: 2,67. Өте жақын таптыңыз.");
  await expect(lab.locator("[data-wrong]:visible")).toHaveCount(0);

  // егіз: 1/x [0;1]-де, оң жақ қосынды = гармоникалық қосынды, шексіз өседі
  await lab.locator("[data-lab-twin]").click();
  const tw = await visibleRows(lab, "table[data-twin-table]");
  expect(tw.map((r) => r[0])).toEqual(["1", "2", "4", "10", "100", "1000"]);
  expect(tw.slice(0, 2)).toEqual([["1", "1"], ["2", "1,5"]]);
  const v = tw.map((r) => parseFloat(r[1].replace(",", ".")));
  expect(v.every((x, i) => i === 0 || x > v[i - 1])).toBe(true);
  expect(v[v.length - 1]).toBeGreaterThan(7);
  expect(errs).toEqual([]);
});

for (const w of LESSONS) {
  test(`шеберлік (${w}): әр қате нұсқа өз ойлау қатесін атайды, дұрыс жауап тексеру сұрағын ашады; «шын ба, жалған ба»`, async ({ page }) => {
    // әр сабақта ондаған батырма мен KaTeX: CI-да ~1,6 минут жүреді, әдепкі 90 с жетпейді (тест тексерісі өзгермейді)
    test.slow();
    const errs = collectErrors(page);
    await open(page, w);
    const diags = page.locator(".mx-diag");
    expect(await diags.count()).toBeGreaterThanOrEqual(3);
    // дұрыс жауап әр сұрақта бір орында тұрмайды (деректе ол бірінші жазылады)
    const pos = await diags.evaluateAll((ds) => ds.map((d) => [...d.querySelectorAll(".mx-diag-opts button")].findIndex((b) => b.hasAttribute("data-ok"))));
    expect(new Set(pos).size, pos.join(",")).toBeGreaterThan(1);
    for (let i = 0; i < (await diags.count()); i++) {
      const d = diags.nth(i);
      const opts = d.locator(".mx-diag-opts button");
      await expect(d.locator(".mx-diag-opts button[data-ok]")).toHaveCount(1);
      const n = await opts.count();
      // тек формуладан тұратын батырманың да атауы бар (KaTeX MathML-і батырма атауы болмайды)
      for (let j = 0; j < n; j++) {
        await expect(opts.nth(j)).toHaveAccessibleName(/\S/);
        await expect(opts.nth(j)).not.toHaveAccessibleName(/\\|frac|[{}^_$]/);
      }
      await expect(d.locator(".mx-diag-opts button[data-ok]")).toHaveAccessibleName(OK_NAMES[w][i]);
      for (let j = 0; j < n; j++) {
        const b = opts.nth(j);
        if ((await b.getAttribute("data-ok")) !== null) continue;
        await b.click();
        const o = await b.getAttribute("data-o");
        await expect(d.locator(`.mx-diag-fb[data-fb="${o}"]`)).toBeVisible();
        await expect(d.locator(`.mx-diag-fb[data-fb="${o}"]`)).toContainText("Ойлау қатесі:");
        await expect(d.locator(".mx-diag-fb:visible")).toHaveCount(1);
        await expect(d.locator(".mx-diag-follow")).toBeHidden();
        await expect(b).toHaveClass(/is-bad/);
        await expect(b).toHaveAttribute("aria-pressed", "true");
      }
      const ok = d.locator(".mx-diag-opts button[data-ok]");
      await ok.click();
      await expect(d.locator(".mx-diag-fb.ok")).toBeVisible();
      await expect(d.locator(".mx-diag-fb:visible")).toHaveCount(1);
      // тек ағымдағы таңдау белгіленеді: бұрынғы қате таңдаулар тазарады
      await expect(d.locator(".mx-diag-opts button.is-bad")).toHaveCount(0);
      await expect(ok).toHaveClass(/is-ok/);
      await expect(d.locator(".mx-diag-follow")).toBeVisible();
      await d.locator(".mx-diag-follow summary").click();
      await expect(d.locator(".mx-diag-follow > p")).toBeVisible();
    }

    const claims = page.locator(".mx-claim");
    const vs = await claims.evaluateAll((c) => c.map((x) => x.dataset.v));
    expect(vs.length).toBeGreaterThanOrEqual(3);
    expect(vs).toContain("0");
    expect(vs).toContain("1");
    for (let i = 0; i < vs.length; i++) {
      const c = claims.nth(i);
      const v = vs[i];
      await expect(c.locator(".mx-claim-fb p")).toBeHidden();
      await c.locator(`.mx-claim-btns button:not([data-v="${v}"])`).click();
      await expect(c).toHaveClass(/is-bad/);
      await expect(c.locator(".mx-claim-r")).toHaveText("Қате.");
      await expect(c.locator(".mx-claim-fb p")).toBeVisible();
      await c.locator(`.mx-claim-btns button[data-v="${v}"]`).click();
      await expect(c).toHaveClass(/is-ok/);
      await expect(c).not.toHaveClass(/is-bad/);
      await expect(c.locator(".mx-claim-r")).toHaveText("Дұрыс.");
      await expect(c.locator(`.mx-claim-btns button[data-v="${v}"]`)).toHaveAttribute("aria-pressed", "true");
    }
    expect(errs).toEqual([]);
  });
}

for (const [w, scheme, lesson] of [[360, "light", "week-24"], [390, "dark", "week-24"], [360, "dark", "week-30"], [390, "light", "week-0"], [360, "light", "week-10"], [390, "dark", "week-10"],
  [360, "dark", "week-80"], [390, "light", "week-80"]]) {
  test(`тереңдік (${lesson}): ${w}px (${scheme}) - көлденең айналдыру жоқ, ашылған күйде axe таза`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: 800 }, colorScheme: scheme, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    const errs = collectErrors(page);
    await open(page, lesson);
    await page.locator('.mx-depth-paths button[data-path="uni"]').click();
    const lab = page.locator(".mx-lab");
    await lab.locator("input[name=p]").fill("9");
    await lab.locator(".mx-lab-pred button").click();
    const ps = lab.locator(".mx-lab-hs button");
    for (let i = 0; i < (await ps.count()); i++) await ps.nth(i).click();
    await lab.locator("[data-lab-reveal]").click();
    await lab.locator("[data-lab-twin]").click();
    await page.locator(".mx-diag").first().locator('button[data-o="1"]').click();
    await page.locator(".mx-diag").nth(1).locator("button[data-ok]").click();
    await page.locator(".mx-claim").first().locator('button[data-v="1"]').click();
    await page.locator(".mx-claim").nth(1).locator('button[data-v="1"]').click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    // қабаттың әр блогы экран енінен шықпайды
    const wide = await page.evaluate(() => [...document.querySelectorAll(".mx-depth, .mx-timeline, .mx-lab, .mx-apply, .mx-diag, .mx-claim")]
      .filter((e) => e.getBoundingClientRect().right > document.documentElement.clientWidth + 0.5).map((e) => e.className));
    expect(wide).toEqual([]);
    await addAxe(page);
    const v = await page.evaluate(async () =>
      (await axe.run(document, { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
        .filter((x) => x.impact === "serious" || x.impact === "critical")
        .map((x) => `${x.id} (${x.nodes.length}): ${x.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`));
    expect(v, v.join("\n")).toEqual([]);
    expect(errs).toEqual([]);
    await ctx.close();
  });
}
