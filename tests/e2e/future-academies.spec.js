// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// Болашақ академиялары (tools/academy/world.py, agi.py, robotics.py, quantum.py, futuresys.py; assets/js/world.js, agi.js, robotics.js,
// quantum.js, future.js). Тексереміз: әр академияның үш модулі 8 сабақтан, әр сабақ 7 кезеңнен; басты беттегі «Болашақ академиялары» тобы
// мен мәзір; әр академиядан бір құрал нақты нәтиже береді (Python есебімен бірдей сандар): бағам үстелі, градиенттік түсу, сенсор сүзгісі,
// Гровер итерациясы, бағдаршам мен орбита; 360px және axe.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { blockFonts, collectErrors } = require("../support/helpers");

const ROOT = path.resolve(__dirname, "../..");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const ACAD = {
  world: { p: "w", key: "ao17:world", tools: ["abtest", "bayes", "fraud", "fx", "launch", "ledger", "queue", "unit"] },
  agi: { p: "a", key: "ao17:agi", tools: ["attn", "bandit", "bigram", "claims", "fit", "gd", "mlp", "value"] },
  robotics: { p: "r", key: "ao17:robotics", tools: ["arm", "conv", "detect", "kalman", "odo", "pid", "plan", "sensor"] },
  quantum: { p: "q", key: "ao17:quantum", tools: ["bb84", "circuit", "grover", "lwe", "qubit", "repeater", "shor", "teleport"] },
  future: { p: "f", key: "ao17:future", tools: ["ev", "grid", "lake", "orbit", "route", "sir", "solar", "traffic"] },
};
const store = (page, key) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || "{}"), key);
const links = (f, main) => {
  for (const [, h] of main.matchAll(/href="([^"]+)"/g)) {
    if (/^(https?:|mailto:)/.test(h)) continue;
    if (h.startsWith("#")) { expect(main.includes(`id="${h.slice(1)}"`), `${f} ${h}`).toBe(true); continue; }
    expect(fs.existsSync(path.join(ROOT, path.dirname(f), h.split("#")[0].split("?")[0])), `${f} ${h}`).toBe(true);
  }
};

test("бес академия: әрқайсында 8 сабақ 7 кезеңнен, 4 сұрақ, 3 тармақ, бір құрал; академия беті мен сілтемелер", () => {
  for (const [id, a] of Object.entries(ACAD)) {
    const ids = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => `${a.p}0${i}`), tools = new Set();
    let quiz = 0;
    for (const f of ["index", ...ids].map((x) => `academy/${id}/${x}.html`)) {
      const html = read(f), main = html.slice(html.indexOf("<article"), html.indexOf("</article>"));
      links(f, main);
      if (f.endsWith("index.html")) continue;
      for (const s of ["mission", "theory", "tool", "practice", "challenge", "debug", "quiz"]) expect(main, `${f} #${s}`).toContain(`id="${s}"`);
      const qs = main.match(/<fieldset class="mk-q" data-a="\d">/g);
      expect(qs.length, f).toBe(4);
      quiz += qs.length;
      expect(main.match(/data-ck="/g).length, f).toBe(3);
      tools.add(main.match(/data-tool="([a-z0-9]+)"/)[1]);
      expect(main, f).not.toMatch(/=&amp;gt;|&lt;b&gt;|&amp;amp;/);
    }
    expect([...tools].sort(), id).toEqual(a.tools);
    const idx = read(`academy/${id}/index.html`);
    expect([...idx.matchAll(/data-mk-lid="([a-z]\d\d)"/g)].map((m) => m[1]), id).toEqual(ids);
    expect(idx, id).toContain(`<li><b>8</b><span>сабақ</span></li><li><b>${quiz}</b><span>тест сұрағы</span></li><li><b>8</b><span>интерактив құрал</span></li>`);
  }
});

test("каталог пен мәзір: «Болашақ» бағытында бес академия, әрқайсы өз бетіне апарады", async ({ page }) => {
  await blockFonts(page.context());
  const errors = collectErrors(page);
  // академия карталары каталогта: «Платформа туралы» оларды қайталамайды
  await page.goto("academies.html");
  const cards = page.locator("#acat-future a.acat-card");
  await expect(cards).toHaveCount(5);
  expect(await cards.evaluateAll((as) => as.map((a) => a.getAttribute("href")))).toEqual(Object.keys(ACAD).map((id) => `academy/${id}/index.html`));
  await page.click(".course-pill");
  await expect(page.locator(".course-menu .cm-future .cm-ac")).toHaveCount(5);
  expect(await page.locator(".course-menu .cm-future .cm-ac").evaluateAll((as) => as.map((a) => new URL(a.href).pathname.replace(/^\//, ""))))
    .toEqual(Object.keys(ACAD).map((id) => `academy/${id}/index.html`));
  await page.keyboard.press("Escape");   // мәзір ашық тұрса, ол беттегі карточкаларды жабады
  await expect(page.locator("#course-menu")).toBeHidden();
  await cards.nth(2).scrollIntoViewIfNeeded();
  await cards.nth(2).click();
  await expect(page).toHaveURL(/academy\/robotics\/index\.html$/);
  await expect(page.locator("h1")).toContainText("Robotics");
  expect(errors).toEqual([]);
});

test("World Simulator: бағам үстелінің алты есебі дұрыс болса, миссия орындалады", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("academy/world/w01.html");
  const t = page.locator('[data-tool="fx"]');
  await t.locator("[name=a0]").fill("1");
  await t.locator("[data-check]").click();
  await expect(t.locator("[data-n]")).toContainText("Дұрыс: 0");
  const D = JSON.parse(await page.locator("#mk-data").textContent());
  for (const [i, x] of D.tasks.entries()) await t.locator(`[name=a${i}]`).fill(x.a.replace(".", ","));
  await t.locator("[data-check]").click();
  await expect(t.locator("[data-n]")).toContainText(`${D.tasks.length} / ${D.tasks.length}`);
  expect((await store(page, "ao17:world")).fx.ok).toBe(true);
  expect(errors).toEqual([]);
});

test("AI Research: η = 0,5 мақсатқа 31-қадамда жетеді, η = 1 жарылады", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("academy/agi/a01.html");
  const t = page.locator('[data-tool="gd"]');
  await t.locator("[name=lr]").selectOption("1");
  await t.locator("[data-run]").click();
  await expect(t.locator("[data-msg]")).toContainText("жарылды", { timeout: 10000 });
  await t.locator("[name=lr]").selectOption("0.5");
  await t.locator("[data-run]").click();
  await expect(t.locator("[data-msg]")).toContainText("31-қадамда", { timeout: 10000 });
  expect((await store(page, "ao17:agi")).gd.ok).toBe(true);
  expect(errors).toEqual([]);
});

test("Robotics: жылжымалы орташа секірісті жасыра алмайды, медиана (N = 3) мақсатқа жетеді", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("academy/robotics/r01.html");
  const t = page.locator('[data-tool="sensor"]');
  await t.locator("[name=k]").selectOption("avg");
  await t.locator("[name=p]").selectOption("5");
  await expect(t.locator("[data-st]")).toContainText("11,76");
  await expect(t.locator("[data-msg]")).not.toContainText("Мақсатқа жеттің");
  await t.locator("[name=k]").selectOption("med");
  await t.locator("[name=p]").selectOption("3");
  await expect(t.locator("[data-st]")).toContainText("3,58");
  await expect(t.locator("[data-msg]")).toContainText("Мақсатқа жеттің");
  expect((await store(page, "ao17:robotics")).sensor.ok).toBe(true);
  expect(errors).toEqual([]);
});

test("Quantum: Гровер итерациясы ықтималдықты өсіреді; N = 8 үшін 2, N = 16 үшін 3 итерация", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("academy/quantum/q03.html");
  const t = page.locator('[data-tool="grover"]');
  await t.locator("[name=n]").selectOption("3");
  await expect(t.locator("[data-st]")).toContainText("0 итерация: белгіленгенді табу ықтималдығы 12,5%");
  await t.locator("[data-it]").click();
  await t.locator("[data-it]").click();
  await expect(t.locator("[data-st]")).toContainText("2 итерация: белгіленгенді табу ықтималдығы 94,5%");
  await t.locator("[name=a3]").fill("6");
  await t.locator("[name=a4]").fill("3");
  await t.locator("[data-check]").click();
  await expect(t.locator("[data-msg]")).toContainText("Әлі емес");
  await t.locator("[name=a3]").fill("2");
  await t.locator("[data-check]").click();
  await expect(t.locator("[data-msg]")).toContainText("Дұрыс");
  expect((await store(page, "ao17:quantum")).grover.ok).toBe(true);
  expect(errors).toEqual([]);
});

test("Future Systems: бағдаршам 60 с циклде 31 с жасылмен мақсатқа жетеді; орбитаның төрт есебі", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("academy/future/f01.html");
  const t = page.locator('[data-tool="traffic"]');
  await t.locator("[name=c]").selectOption("60");
  await t.locator("[name=g]").evaluate((r) => { r.value = "31"; r.dispatchEvent(new Event("input", { bubbles: true })); r.dispatchEvent(new Event("change", { bubbles: true })); });
  await expect(t.locator("[data-st]")).toContainText("15,5 с");
  await expect(t.locator("[data-msg]")).toContainText("Мақсатқа жеттің");
  expect((await store(page, "ao17:future")).traffic.ok).toBe(true);
  await page.goto("academy/future/f03.html");
  const o = page.locator('[data-tool="orbit"]');
  for (const [i, v] of ["92,6", "7,5", "35 786", "15,05"].entries()) await o.locator(`[name=a${i}]`).fill(v);
  await o.locator("[data-check]").click();
  await expect(o.locator("[data-msg]")).toContainText("Төрт есеп те дұрыс");
  expect((await store(page, "ao17:future")).orbit.ok).toBe(true);
  expect(errors).toEqual([]);
});

const MODS = {
  2: [["world", "w05", "unit"], ["world", "w06", "abtest"], ["agi", "a05", "bigram"], ["agi", "a06", "fit"], ["robotics", "r05", "odo"],
    ["robotics", "r06", "kalman"], ["quantum", "q05", "teleport"], ["quantum", "q06", "shor"], ["future", "f05", "sir"], ["future", "f06", "route"]],
  3: [["world", "w07", "bayes"], ["world", "w08", "queue"], ["agi", "a07", "value"], ["agi", "a08", "bandit"], ["robotics", "r07", "conv"],
    ["robotics", "r08", "detect"], ["quantum", "q07", "lwe"], ["quantum", "q08", "repeater"], ["future", "f07", "grid"], ["future", "f08", "ev"]],
};
for (const [mod, NEW] of Object.entries(MODS)) test(`${mod}-модуль: он жаңа құралдың тапсырмалары беттегі деректермен шешіледі, қате жауап белгіленеді, нәтиже сақталады`, async ({ page }) => {
  await blockFonts(page.context());
  const errors = collectErrors(page);
  for (const [id, lid, tool] of NEW) {
    await page.goto(`academy/${id}/${lid}.html`);
    const html = read(`academy/${id}/${lid}.html`);
    const tasks = JSON.parse(html.match(/id="mk-data">([\s\S]*?)<\/script>/)[1]).tasks;
    expect(tasks.length, lid).toBeGreaterThanOrEqual(4);
    const box = page.locator(`[data-tool="${tool}"] [data-tasks]`);
    const first = box.locator("[name=a0]");
    if (tasks[0].opts) await first.selectOption(tasks[0].opts.find(([v]) => v !== String(tasks[0].a))[0]);
    else await first.fill(String(Number(tasks[0].a) + 1000));
    await box.locator("[data-check]").click();
    await expect(box.locator('li[data-i="0"]'), lid).toHaveClass(/is-no/);
    for (const [i, t] of tasks.entries()) {
      const el = box.locator(`[name=a${i}]`);
      if (t.opts) await el.selectOption(String(t.a)); else await el.fill(String(t.a).replace(".", ","));
    }
    await box.locator("[data-check]").click();
    await expect(box.locator("[data-n]"), lid).toContainText(`${tasks.length} / ${tasks.length}`);
    expect((await store(page, ACAD[id].key))[tool].ok, lid).toBe(true);
  }
  expect(errors).toEqual([]);
});

test("360px: көлденең жылжу жоқ; академия беттері мен бір сабақ axe тексерісінен өтеді", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  // .reveal тақырыптары кіру анимациясында жартылай мөлдір: axe контрастты анимация ортасында өлшемесін
  await page.emulateMedia({ reducedMotion: "reduce" });
  await blockFonts(page.context());
  for (const u of [...Object.keys(ACAD).map((id) => `academy/${id}/index.html`), "academy/quantum/q02.html", "academy/robotics/r04.html", "academy/future/f06.html", "academy/agi/a06.html"]) {
    await page.goto(u);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), u).toBeLessThanOrEqual(0);
    await page.addScriptTag({ content: AXE });
    const v = await page.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
      .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
    expect(v, u).toEqual([]);
  }
});
