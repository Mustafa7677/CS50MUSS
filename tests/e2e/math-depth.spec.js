// © 2026 AO17 командасы. All Rights Reserved.
// Тереңдік қабаты (tools/math_depth.py, docs/EXPLANATION-STANDARD.md): 10 деңгей навигаторы, оқу жолдары, «шығу тегі»,
// зертхана (болжа - өлше - бақыла - түсіндір), «ойлау қатесін тап», «шын ба, жалған ба», тар экран мен қолжетімділік.
// Үлгі сабақ: «Туынды» (math/lectures/week-24.html, tools/math_depth/diffcalc/d4.py).
const { test, expect } = require("@playwright/test");
const path = require("path");
const { execFileSync } = require("child_process");
const { ROOT, blockFonts, collectErrors, addAxe } = require("../support/helpers");

const URL = "math/lectures/week-24.html";
const KEY = "cs50kz:math:depth";
async function open(page) {
  await blockFonts(page.context());
  await page.goto(URL);
  await page.waitForFunction(() => window.CS50KZ_MATH && window.CS50KZ_MATH.ready);
}
const cells = (row) => row.locator("td").allTextContents();

test("тереңдік: бет tools/math_depth/ деректерімен сәйкес, деректер sympy-мен тексерілген (math_depth.py --check)", () => {
  const out = execFileSync("python3", [path.join(ROOT, "tools/math_depth.py"), "--check"], { encoding: "utf8" });
  expect(out).toMatch(/1 сабақ сәйкес/);
});

test("тереңдік: 10 деңгей бар бөлімдерге апарады, бөлімдердің орны, жол таңдауы мен «қаралды» белгісі сақталады", async ({ page }) => {
  const errs = collectErrors(page);
  await open(page);
  const nav = page.locator("nav.mx-depth");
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
  // бүлінген сақтау бетті сындырмайды (беттің басына ораламыз: әйтпесе қайта жүктегенде шығу тегі қайта «қаралады»)
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.evaluate((k) => localStorage.setItem(k, JSON.stringify({ path: "x", seen: { "week-24": "бұзық" } })), KEY);
  await page.reload();
  await page.waitForFunction(() => window.CS50KZ_MATH && window.CS50KZ_MATH.ready);
  await expect(btn("full")).toHaveAttribute("aria-pressed", "true");
  await expect(nav.locator("li.is-seen")).toHaveCount(0);

  // шығу тегі: уақыт сызығы
  await expect(page.locator(".mx-timeline > li")).toHaveCount(6);
  await expect(page.locator(".mx-timeline")).toContainText("Коши");
  expect(errs).toEqual([]);
});

test("зертхана: болжам міндетті, өлшеу екі жақтан, қате болжамның себебі, |x| егізі", async ({ page }) => {
  const errs = collectErrors(page);
  await open(page);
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
  expect(await rows.evaluateAll((tr) => tr.map((r) => r.cells[0].textContent))).toEqual(["1", "0,1", "0,01", "-0,01"]);
  expect(await cells(rows.nth(1))).toEqual(["0,1", "9,61", "6,1"]);
  expect(await cells(rows.nth(3))).toEqual(["-0,01", "8,9401", "5,99"]);

  // бақыла: қате болжам - сол қатенің түсіндірмесі ғана
  await rev.click();
  await expect(lab.locator(".mx-lab-res")).toHaveClass(/bad/);
  await expect(lab.locator(".mx-lab-res")).toContainText("6 санына жақындайды. Болжамыңыз: 9.");
  await expect(lab.locator('[data-wrong="9"]')).toBeVisible();
  await expect(lab.locator('[data-wrong="9"]')).toContainText("f(3)=9");
  await expect(lab.locator('[data-wrong]:visible')).toHaveCount(1);
  // жаңа болжам ескі салыстыруды өшіреді; дәл болжам - түсіндірме жоқ
  await lab.locator("input[name=p]").fill("6");
  await lab.locator(".mx-lab-pred button").click();
  await expect(lab.locator(".mx-lab-res")).toBeHidden();
  await expect(lab.locator('[data-wrong]:visible')).toHaveCount(0);
  await rev.click();
  await expect(lab.locator(".mx-lab-res")).toHaveClass(/ok/);
  await expect(lab.locator(".mx-lab-res")).toContainText("Дәл таптыңыз.");
  await expect(lab.locator('[data-wrong]:visible')).toHaveCount(0);
  // үтірлі болжам қабылданады; дерегі жоқ қате болжамға басқа қатенің түсіндірмесі шықпайды
  await lab.locator("input[name=p]").fill("2,5");
  await lab.locator(".mx-lab-pred button").click();
  await expect(lab.locator(".mx-lab-fb")).toHaveText("Болжамыңыз бекітілді: 2,5. Енді өлшеңіз.");
  await rev.click();
  await expect(lab.locator(".mx-lab-res")).toContainText("Болжамыңыз: 2,5.");
  await expect(lab.locator('[data-wrong]:visible')).toHaveCount(0);
  await expect(lab.locator(".mx-lab-explain")).toContainText("6+h");

  // егіз: |x| нөлде - оң жақта 1, сол жақта -1
  const tw = lab.locator("table[data-twin-table]");
  await expect(tw).toBeHidden();
  await lab.locator("[data-lab-twin]").click();
  await expect(tw).toBeVisible();
  await expect(lab.locator("[data-lab-twin]")).toBeDisabled();
  const trs = tw.locator("tbody tr");
  await expect(trs).toHaveCount(8);
  const all = await trs.evaluateAll((tr) => tr.map((r) => [r.cells[0].textContent, r.cells[1].textContent]));
  for (const [h, q] of all) expect(q, h).toBe(h.startsWith("-") ? "-1" : "1");
  expect(errs).toEqual([]);
});

test("шеберлік: әр қате нұсқа өз ойлау қатесін атайды, дұрыс жауап тексеру сұрағын ашады; «шын ба, жалған ба»", async ({ page }) => {
  const errs = collectErrors(page);
  await open(page);
  await expect(page.locator(".mx-apply-i")).toHaveCount(4);
  const diags = page.locator(".mx-diag");
  await expect(diags).toHaveCount(4);
  for (let i = 0; i < 4; i++) {
    const d = diags.nth(i);
    const opts = d.locator(".mx-diag-opts button");
    await expect(d.locator(".mx-diag-opts button[data-ok]")).toHaveCount(1);
    const n = await opts.count();
    // тек формуладан тұратын батырманың да атауы бар (KaTeX MathML-і батырма атауы болмайды)
    for (let j = 0; j < n; j++) await expect(opts.nth(j)).toHaveAccessibleName(/\S/);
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
  await expect(claims).toHaveCount(4);
  expect(await claims.evaluateAll((c) => c.map((x) => x.dataset.v))).toEqual(["0", "1", "0", "1"]);
  for (let i = 0; i < 4; i++) {
    const c = claims.nth(i);
    const v = await c.getAttribute("data-v");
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

for (const [w, scheme] of [[360, "light"], [390, "dark"]]) {
  test(`тереңдік: ${w}px (${scheme}) - көлденең айналдыру жоқ, ашылған күйде axe таза`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: 800 }, colorScheme: scheme, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    const errs = collectErrors(page);
    await open(page);
    await page.locator('.mx-depth-paths button[data-path="uni"]').click();
    const lab = page.locator(".mx-lab");
    await lab.locator("input[name=p]").fill("9");
    await lab.locator(".mx-lab-pred button").click();
    for (const h of ["1", "0.1", "0.01", "0.001", "-0.001", "-0.01", "-0.1", "-1"]) await lab.locator(`[data-h="${h}"]`).click();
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
