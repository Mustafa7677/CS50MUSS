// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды.
// AO17 ЖИ сауаттылығы академиясы, 1-11 сынып (tools/academy/ailit.py, assets/js/ailit.js; қозғалтқыш - skillacad.py мен career.js).
// Тексереміз: академия беті мен 9 сабақ (үш жас кезеңі, әр сабақта мұғалімге 45 минуттық жоспар), сілтемелер; құралдар нақты нәтиже береді
// (ЖИ ме, жоқ па; машинаны үйрету; промпт; нейронның оқуы; жақын көрші; Цезарь және оны бұзу); паспорт пакеті; каталог; 360px және axe.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { blockFonts, collectErrors } = require("../support/helpers");

const ROOT = path.resolve(__dirname, "../..");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const IDS = Array.from({ length: 9 }, (_, i) => `a${String(i + 1).padStart(2, "0")}`);
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const store = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("ao17:ailit") || "{}"));

test.beforeEach(async ({ context }) => { await blockFonts(context); });

test("академия беті мен 9 сабақ: сілтемелер бар файлға апарады, 4 сұрақ, бір құрал, мұғалімнің жоспары", () => {
  const tools = [];
  for (const f of ["index", ...IDS].map((x) => `academy/ailit/${x}.html`)) {
    const html = read(f), main = html.slice(html.indexOf("<article"), html.indexOf("</article>"));
    expect(main, f).toContain('data-mk-key="ao17:ailit"');
    for (const [, h] of main.matchAll(/href="([^"]+)"/g)) {
      if (/^(https?:|mailto:)/.test(h)) continue;
      if (h.startsWith("#")) { expect(main.includes(`id="${h.slice(1)}"`), `${f} ${h}`).toBe(true); continue; }
      expect(fs.existsSync(path.join(ROOT, "academy/ailit", h.split("#")[0].split("?")[0])), `${f} ${h}`).toBe(true);
    }
    expect(html.indexOf("assets/js/ailit.js"), f).toBeGreaterThan(0);
    expect(html.indexOf("assets/js/ailit.js"), f).toBeLessThan(html.indexOf("assets/js/career.js"));
    if (f.endsWith("index.html")) { for (const g of ["1-4 сынып", "5-9 сынып", "10-11 сынып"]) expect(main, g).toContain(g); continue; }
    expect([...main.matchAll(/<fieldset class="mk-q" data-a="(\d)">/g)].length, f).toBe(4);
    expect(main, f).toContain("Мұғалімге: 45 минуттық сабақ жоспары");
    tools.push(main.match(/data-tool="([a-z0-9]+)"/)[1]);
  }
  expect(tools).toEqual(["spot", "safe", "teach", "prompt", "verify", "honest", "neuron", "knn", "cipher"]);
});

test("ЖИ ме, жоқ па: барлығы дұрыс болса 8 / 8, түсіндірме шығады, паспорттың тармағы белгіленеді", async ({ page }) => {
  const errs = collectErrors(page);
  await page.goto("academy/ailit/a01.html");
  const app = page.locator(".mk-app");
  const yes = [1, 0, 1, 0, 1, 0, 1, 1];
  for (let k = 0; k < 8; k++) await app.locator(`input[name=c${k}][value='${yes[k]}']`).check();
  await app.getByRole("button", { name: "Тексеру", exact: true }).click();
  await expect(app.locator("[data-s]")).toContainText("8 / 8 дұрыс");
  await expect(app.locator(".mk-why").first()).toBeVisible();
  expect((await store(page)).spot.score).toBe(8);
  // жауап өзгерсе, ескі белгі өшеді; әдейі қате жауап паспорттағы үздік нәтижені түсірмейді; бет жаңарса, соңғы тексеріс орнында
  await app.locator("input[name=c0][value='0']").check();
  await expect(app.locator('[data-k="0"]')).not.toHaveClass(/is-ok|is-bad/);
  await expect(app.locator("[data-s]")).toContainText("Жауап берілгені: 8 / 8");
  await app.getByRole("button", { name: "Тексеру", exact: true }).click();
  await expect(app.locator("[data-s]")).toContainText("7 / 8 дұрыс");
  await expect(app.locator('[data-k="0"] .mk-why')).toContainText("Қате.");
  expect((await store(page)).spot.score).toBe(8);
  await page.reload();
  await expect(app.locator("[data-s]")).toContainText("7 / 8 дұрыс");
  await page.goto("academy/ailit/index.html");
  await expect(page.locator('[data-pack="spot"]')).toHaveClass(/is-done/);
  expect(errs).toEqual([]);
});

test("машинаны үйрету: 2 мысал мен біржақты мысал әлсіз, аралас мысал 80%-дан жоғары", async ({ page }) => {
  await page.goto("academy/ailit/a03.html");
  const app = page.locator(".mk-app");
  await app.getByRole("button", { name: "Тек жемістер (біржақты)" }).click();
  await expect(app.locator(".mk-res li").nth(1)).toHaveClass(/is-no/);
  await app.getByRole("button", { name: "Аралас 6 мысал" }).click();
  await expect(app.locator(".mk-res li.is-no")).toHaveCount(0);
  expect((await store(page)).teach.ok).toBe(true);
  for (const c of await app.locator(".al-items input").all()) await c.check();
  await expect(app.locator("[data-s]")).toHaveText("Сынайтын зат қалмады.");
  // сабақтағы Нұрдың мысалы: сәбізге екі түрдің мысалы бірдей жақын, құрал оны жасырмайды
  for (const [k, c] of (await app.locator(".al-items input").all()).entries()) await c.setChecked([0, 2, 5, 6].includes(k));
  await expect(app.locator("[data-s]")).toContainText("7 / 8");
  await expect(app.locator("[data-m]")).toContainText("Жаңылғаны: Сәбіз. Оған екі түрдің мысалы бірдей жақын тұр.");
});

test("промпт: бұлыңғыр промпт 0 / 5, мысал промпт 5 / 5, бірақ өз мәтінді өшірмейді және паспортқа саналмайды", async ({ page }) => {
  await page.goto("academy/ailit/a04.html");
  const app = page.locator(".mk-app"), ta = app.locator("[name=p]"), s = app.locator("[data-s]");
  await ta.fill("Тарих туралы айт");
  await expect(s).toContainText("0 / 5");
  await app.getByRole("button", { name: "Мысал промпт" }).click();
  await expect(s).toContainText("5 / 5");
  expect((await store(page)).prompt).toEqual({ p: "Тарих туралы айт", n: 0, ok: false });
  await app.getByRole("button", { name: "Өз мәтініме қайту" }).click();
  await expect(ta).toHaveValue("Тарих туралы айт");
  await ta.fill("Сен химия мұғалімісің. 9-сынып оқушысына тотығуды 3 мысалмен түсіндір. Білмесең, айт.");
  await expect(s).toContainText("5 / 5");
  expect((await store(page)).prompt.ok).toBe(true);
});

test("нейрон: перцептрон ЖӘНЕ амалын бірнеше дәуірде үйренеді", async ({ page }) => {
  await page.goto("academy/ailit/a07.html");
  const app = page.locator(".mk-app");
  await app.getByRole("button", { name: "Нөлден бастау" }).click();
  for (let i = 0; i < 12; i++) await app.getByRole("button", { name: /Оқыт/ }).click();
  await expect(app.locator("[data-s]")).toContainText("4 / 4");
  expect((await store(page)).neuron.ok).toBe(true);
  // 0,7 + 0,1 − 0,8: жылжымалы нүктенің қатесі z-ті нөлден төмен түсірмейді; шектен тыс мән хабармен ауысады
  for (const [k, v] of [["w1", "0,7"], ["w2", "0.1"], ["b", "-0,8"]]) await app.locator(`[name=${k}]`).fill(v);
  await expect(app.locator("[data-t] tr").last()).toHaveText(/^1\s*1\s*0\s*1\s*1 ✓$/);
  await expect(app.locator("[data-t] tr").first()).toContainText("−0,8");
  await app.locator("[name=w1]").fill("5000");
  await expect(app.locator("[data-w]")).toHaveText("w₁ үшін −100 мен 100 аралығындағы сан жаз. Әзірге есепте: 100.");
  await expect(app.locator("[name=w1]")).toHaveAttribute("aria-invalid", "true");
  await app.locator("[name=target]").selectOption("xor");
  await expect(app.locator("[data-s]")).toContainText("XOR");
});

test("жақын көрші: k өзгергенде көршілер саны өзгереді", async ({ page }) => {
  await page.goto("academy/ailit/a08.html");
  const app = page.locator(".mk-app");
  await expect(app.locator("[data-n] li")).toHaveCount(3);
  await app.locator("[name=k]").selectOption("5");
  await expect(app.locator("[data-n] li")).toHaveCount(5);
  await expect(app.locator("[data-s]")).toContainText("Болжам");
  expect((await store(page)).knn.tried).toEqual([3, 5]);
  // мұғалімнің жоспарындағы шекара: x = 4,5, y = 6 болғанда k = 1 «жоқ», k = 3 «иә»
  await app.locator("[name=x]").fill("4,5");
  await app.locator("[name=k]").selectOption("1");
  await expect(app.locator("[data-s]")).toHaveText("Болжам: өтпейді (иә: 0, жоқ: 1)");
  await app.locator("[name=k]").selectOption("3");
  await expect(app.locator("[data-s]")).toHaveText("Болжам: өтеді (иә: 2, жоқ: 1)");
  await app.locator("svg.al-click").scrollIntoViewIfNeeded();
  const b = await app.locator("svg.al-click").boundingBox();
  await app.locator("svg.al-click").click({ position: { x: b.width * 106 / 232, y: b.height * 96 / 232 } });
  await expect(app.locator("[name=x]")).toHaveValue("4,5");
  await expect(app.locator("[name=y]")).toHaveValue("6");
});

test("шифр: Цезарь шифрлайды, ашады және кілтсіз бұзады; мәтін сақталмайды", async ({ page }) => {
  await page.goto("academy/ailit/a09.html");
  const app = page.locator(".mk-app");
  await app.locator("[name=t]").fill("Ана мен бала қалаға барады");
  await app.getByRole("button", { name: "Шифрла" }).click();
  const enc = await app.locator("[data-o]").innerText();
  expect(enc).not.toBe("Ана мен бала қалаға барады");
  await app.locator("[name=t]").fill(enc);
  await app.getByRole("button", { name: "Шифрын аш" }).click();
  await expect(app.locator("[data-o]")).toHaveText("Ана мен бала қалаға барады");
  await app.getByRole("button", { name: "Кілтсіз бұз" }).click();
  await expect(app.locator("[data-b]")).toContainText("кілт = 3");
  // «Шифрла» мен «Кілтсіз бұз» қатар басылса, өрістегі ашық мәтін емес, шығарылған шифр бұзылады
  await app.locator("[name=t]").fill("Ана мен бала қалаға барады");
  await app.getByRole("button", { name: "Шифрла" }).click();
  await app.getByRole("button", { name: "Кілтсіз бұз" }).click();
  await expect(app.locator("[data-b] li").first()).toHaveText("Ең жиісі «а» болса, кілт = 3: Ана мен бала қалаға барады");
  await app.locator("[name=k]").fill("99");
  await expect(app.locator("[data-w]")).toHaveText("k үшін 1 мен 41 аралығындағы сан жаз. Әзірге есепте: 41.");
  const st = await store(page);
  expect(st.cipher.ok).toBe(true);
  expect(JSON.stringify(st)).not.toContain("бала");
  await expect(app.locator("[data-x]")).toContainText("41 4f 31 37");
  await page.goto("academy/ailit/index.html");
  await expect(page.locator('[data-pack="cipher"]')).toHaveClass(/is-done/);   // паспорттың жетінші тармағы
  await expect(page.locator("[data-pack]")).toHaveCount(7);
});

test("бүлінген жазба: тоғыз құрал да ашылады, өріске бөтен мән түспейді", async ({ page }) => {
  const errs = collectErrors(page), bad = { spot: { ans: ['"]', {}, 5] }, safe: "x", verify: [1], honest: { note: { u1: true, tool: { a: 1 } } }, teach: { train: [1.5, 1e21, "a]", null] }, prompt: { p: {} },
    neuron: { v: { w1: {}, target: "z" } }, knn: { v: "x", tried: { a: 1 } }, cipher: "x", tries: "x" };
  await page.addInitScript((v) => localStorage.setItem("ao17:ailit", v), JSON.stringify(bad));
  for (const id of IDS) {
    await page.goto(`academy/ailit/${id}.html`);
    await expect(page.locator(".mk-try li"), id).toHaveCount(3);
    await expect(page.locator(".mk-app"), id).not.toContainText(/ашылмады|undefined|NaN|\[object/);
  }
  expect(errs).toEqual([]);
});

test("«Сынап көр» жалған жолмен орындалмайды: мысалдың көшірмесі, орысша мәтін, қате сан; шифрды көшіріп бұзу саналады", async ({ page }) => {
  const ok = page.locator(".mk-try li.is-ok"), app = page.locator(".mk-app");
  await page.goto("academy/ailit/a04.html");
  await app.locator("[name=p]").fill(await app.locator("[name=p]").getAttribute("placeholder"));
  await expect(app.locator("[data-s]")).toContainText("5 / 5");
  await app.locator("[name=p]").fill("Объясни мне пожалуйста что такое фотосинтез и как он работает в клетках растений а также почему листья зелёные летом и жёлтые осенью каждый год снова");
  await app.locator("[name=p]").blur();
  await page.goto("academy/ailit/a08.html");
  await app.locator("[name=y]").fill("0");
  await app.locator("[name=x]").fill("7x");
  await page.waitForTimeout(1000);
  await expect(ok).toHaveCount(0);
  await app.locator("[name=x]").fill("7");
  await expect(ok).toHaveCount(1);
  await page.goto("academy/ailit/a04.html");
  await expect(ok).toHaveCount(0);
  await page.goto("academy/ailit/a09.html");
  await app.locator("[name=t]").fill("мұз, тұз, құм");
  await app.getByRole("button", { name: "Шифрла", exact: true }).click();
  await app.getByRole("button", { name: "Нәтижені өріске қой" }).click();
  await app.getByRole("button", { name: "Кілтсіз бұз" }).click();
  await expect(ok).toHaveCount(1);
});

test("каталог пен футер ЖИ сауаттылығы академиясына апарады", async ({ page }) => {
  await page.goto("academies.html");
  const card = page.locator('.acat-card[data-id="ailit"]');
  await expect(card).toHaveAttribute("href", "academy/ailit/index.html");
  await expect(card).toHaveAttribute("data-g", "edu");
  // академияның тура сілтемесі енді футерде емес, басты беттің академиялар тізімінде
  expect(await (await page.request.get("index.html")).text()).toMatch(/<a class="hw-ac" href="academy\/ailit\/index\.html"[^\n]*<span class="hw-an">ЖИ сауаттылығы<\/span>/);
});

test("360px: академия беті мен сабақтар көлденең жылжымайды; axe таза", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, reducedMotion: "reduce" });
  await blockFonts(ctx);
  const page = await ctx.newPage();
  for (const id of ["index", ...IDS]) {
    await page.goto(`academy/ailit/${id}.html`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), id).toBe(true);
    if (!["index", "a01", "a03", "a07", "a08", "a09"].includes(id)) continue;
    await page.addScriptTag({ content: AXE });
    const v = await page.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
      .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
    expect(v, id).toEqual([]);
  }
  await ctx.close();
});
