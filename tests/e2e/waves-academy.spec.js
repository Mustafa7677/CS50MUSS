// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// AO17 8D академиясы: толқын мен дыбыс (8 сабақ × 8 өлшем): tools/academy/waves.py, waves_content.py, assets/js/waves.js, assets/css/waves.css;
// қозғалтқыш - skillacad.py мен career.js. Тексереміз: беттер мен сілтемелер, әр сабақта 4 сұрақ, 3 тексеру және бір 8D студия;
// 1-сабақтың сегіз өлшемі ретімен (болжамсыз жүгірткі құлыпталған), сақталуы, 8D жады (аралықты қайталау) мен академия картасы,
// басты бет картасы, мәзір, футер; 360px.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { blockFonts, collectErrors } = require("../support/helpers");

const ROOT = path.resolve(__dirname, "../..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const IDS = Array.from({ length: 8 }, (_, i) => `w0${i + 1}`);

test("8D академиясының беттері: сілтемелер бар файлға апарады, әр сабақта 4 сұрақ, 3 тексеру және бір 8D студия", () => {
  for (const f of ["index", ...IDS].map((x) => `academy/waves/${x}.html`)) {
    const html = read(f), main = html.slice(html.indexOf("<article"), html.indexOf("</article>"));
    expect(main, f).toContain('data-mk-key="ao17:waves"');
    for (const [, h] of main.matchAll(/href="([^"]+)"/g)) {
      if (/^(https?:|mailto:)/.test(h)) continue;
      if (h.startsWith("#")) { expect(main.includes(`id="${h.slice(1)}"`), `${f} ${h}`).toBe(true); continue; }
      const p = path.join(ROOT, "academy/waves", h.split("#")[0].split("?")[0]);
      expect(fs.existsSync(p.endsWith("/") ? p + "index.html" : p), `${f} ${h}`).toBe(true);
    }
    expect(html.indexOf("assets/js/waves.js"), f).toBeGreaterThan(0);
    expect(html.indexOf("assets/js/waves.js"), f).toBeLessThan(html.indexOf("assets/js/career.js"));
    expect(html, f).toContain("assets/css/waves.css");
    if (f.endsWith("index.html")) {
      expect(main, f).toContain('data-tool="map8d"');
      expect(main, f).toContain('data-tool="review"');
      continue;
    }
    expect([...main.matchAll(/<fieldset class="mk-q" data-a="(\d)">/g)].length, f).toBe(4);
    expect(main.match(/data-ck="/g).length, f).toBe(3);
    expect(main.match(/data-tool="([a-z0-9]+)"/g).length, f).toBe(1);
  }
});

test("1-сабақ: сегіз өлшем ретімен орындалады, сегіз бұрыш толады, прогресс сақталады, 8D жадына карта қосылады", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.goto("academy/waves/w01.html");
  const s = page.locator(".w8");
  await expect(s.locator("[data-count]")).toHaveText("0 / 8 өлшем орындалды");
  await expect(s.locator(".w8-d")).toHaveCount(8);
  // 1D оқиға
  await s.locator("[data-accept]").click();
  await expect(s.locator("[data-count]")).toHaveText("1 / 8 өлшем орындалды");
  // 2D: болжамға дейін жүгірткілер құлыпталған
  const f = s.locator('.w8-sls input[name="f"]');
  await expect(f).toBeDisabled();
  await s.locator("[data-predict]").click();
  await expect(s.locator("[data-why]")).toHaveText("Алдымен бір нұсқаны таңда.");
  await s.locator('input[name="w8-w01-pr"][value="1"]').check();
  await s.locator("[data-predict]").click();
  await expect(s.locator("[data-why]")).toContainText("T = 1 / f");
  await expect(f).toBeEnabled();
  // 3D: жиілікті 440 Гц-ке келтіру
  await f.fill("440");
  await expect(s.locator("[data-goal]")).toContainText("Мақсатқа жеттің");
  await expect(s.locator("[data-read]")).toContainText("f = 440 Гц");
  // 4D: дыбыссыз режим (көзбен «тыңдау»)
  await s.locator("[data-deaf]").click();
  await expect(s.locator("[data-eyetxt]")).toContainText("Құлақ осыны естиді");
  // 5D: тірі формула 3D-дегі санмен
  await expect(s.locator("[data-fshow]")).toHaveText("T = 1 / f = 1 / 440 Гц");
  await s.locator('[name="fa"]').fill("5");
  await s.locator("[data-fcheck]").click();
  await expect(s.locator("[data-fmsg]")).toContainText("Әлі емес");
  await s.locator('[name="fa"]').fill("2,27");
  await s.locator("[data-fcheck]").click();
  await expect(s.locator("[data-fmsg]")).toContainText("Дұрыс");
  // 6D: код (дұрыс өрнек тізімде бірінші емес)
  const opts = await s.locator('[name="code"] option').evaluateAll((a) => a.map((o) => o.value));
  expect(opts[1]).not.toBe("0");
  await s.locator('[name="code"]').selectOption("1");
  await s.locator("[data-run]").click();
  await expect(s.locator("[data-cout] .w8-bad")).toBeVisible();
  await s.locator('[name="code"]').selectOption("0");
  await s.locator("[data-run]").click();
  await expect(s.locator("[data-cout] .w8-good")).toBeVisible();
  await expect(s.locator("[data-count]")).toHaveText("6 / 8 өлшем орындалды");
  // 7D: бейімделетін есептер - дұрыс жауап деңгейді көтереді, 3-деңгейде дұрыс жауап өлшемді жағады
  for (let i = 0; i < 8; i++) {
    const q = s.locator("[data-real] .w8-q");
    const [seed, level] = [Number(await q.getAttribute("data-seed")), Number(await q.getAttribute("data-level"))];
    const ans = await page.evaluate(([sd, lv]) => window.AO17Waves.gen("w01", lv, sd).ans.toFixed(6), [seed, level]);
    await s.locator('[data-real] [name="ra"]').fill(ans);
    await s.locator("[data-rcheck]").click();
    await expect(s.locator("[data-rmsg]")).toContainText("Дұрыс");
    if (level === 3) break;
    await s.locator("[data-rnext]").click();
  }
  await expect(s.locator("[data-count]")).toHaveText("7 / 8 өлшем орындалды");
  // 8D: досыңа түсіндіру (30 сөз, 2 термин)
  await s.locator('[name="teach"]').fill("қысқа");
  await s.locator("[data-teach]").click();
  await expect(s.locator("[data-tmsg]")).toContainText("Кемінде 30 сөз");
  const text = "Дыбыс дегеніміз ауаның тербелісі. Жиілік секундына неше тербеліс болатынын көрсетеді, ол герцпен өлшенеді. Период бір тербелістің уақыты, ол жиілікке кері: T бір бөлу f. Жиілік екі есе артса, период екі есе қысқарады, сондықтан дыбыс жіңішкерек естіледі. Амплитуда дыбыстың қаттылығын береді.";
  await s.locator('[name="teach"]').fill(text);
  await s.locator("[data-teach]").click();
  await expect(s.locator("[data-tmsg]")).toContainText("8D жадына қосылды");
  await expect(s.locator("[data-count]")).toHaveText("8D толық: сегіз өлшемнің бәрі орындалды ✓");
  await expect(s.locator(".w8-oct .w8-seg.is-on")).toHaveCount(8);
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem("ao17:waves") || "{}"));
  expect(st.d8.w01).toEqual([true, true, true, true, true, true, true, true]);
  expect(st.srs.w01.box).toBe(1);
  // қайта ашқанда бәрі сақталған
  await page.reload();
  await expect(page.locator(".w8 [data-count]")).toHaveText("8D толық: сегіз өлшемнің бәрі орындалды ✓");
  await expect(page.locator('.w8 .w8-sls input[name="f"]')).toHaveValue("440");
  // академия беті: 8D картасы мен бүгінгі қайталау
  await page.goto("academy/waves/index.html");
  await expect(page.locator('[data-tool="map8d"] .w8-map li')).toHaveCount(8);
  await expect(page.locator('[data-tool="map8d"] .w8-map li').first().locator(".w8-seg.is-on")).toHaveCount(8);
  await expect(page.locator('[data-tool="review"]')).toContainText("1-қорап");
  expect(errs).toEqual([]);
});

test("8D жады: мерзімі келген карта қайталанады, дұрыс жауап келесі қорапқа жылжытады", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.addInitScript(() => {
    if (!localStorage.getItem("ao17:waves")) localStorage.setItem("ao17:waves", JSON.stringify({ srs: { w02: { box: 1, due: "2020-01-01", n: 0 } } }));
  });
  await page.goto("academy/waves/index.html");
  const rv = page.locator('[data-tool="review"]');
  const q = rv.locator(".w8-q");
  await expect(q).toHaveAttribute("data-lesson", "w02");
  const [seed, level] = [Number(await q.getAttribute("data-seed")), Number(await q.getAttribute("data-level"))];
  const ans = await page.evaluate(([sd, lv]) => window.AO17Waves.gen("w02", lv, sd).ans.toFixed(6), [seed, level]);
  await rv.locator("input").first().fill(ans);
  await rv.locator("[data-rv]").click();
  await expect(rv.locator("[data-rvmsg]").first()).toContainText("Дұрыс");
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem("ao17:waves")));
  expect(st.srs.w02.box).toBe(2);
  expect(st.srs.w02.due > "2020-01-01").toBe(true);
  expect(errs).toEqual([]);
});

test("барлық сабақтың 8D студиясы қатесіз ашылады, сурет салынады, жүгірткі болжамсыз құлыпталған", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  for (const id of IDS) {
    await page.goto(`academy/waves/${id}.html`);
    const s = page.locator(".w8");
    await expect(s.locator(".w8-d"), id).toHaveCount(8);
    await expect(s.locator("[data-read]"), id).toHaveText(/\S/);
    await expect(s.locator("[data-fshow]"), id).toHaveText(/\S/);
    await expect(s.locator(".w8-sls input").first(), id).toBeDisabled();
    await expect(s.locator("[data-real] .w8-q"), id).toHaveText(/\S/);
    await expect.poll(() => s.locator("canvas").evaluate((c) => { const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i]) return true; return false; }), { message: id }).toBe(true);
  }
  expect(errs).toEqual([]);
});

test("8D студиясы: дәл қадам батырмасы, бірлік қатесі, кездейсоқ сәйкес код, нөл спектр, үнсіз жазба", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page), s = page.locator(".w8");
  const open = async (id) => {
    await page.goto(`academy/waves/${id}.html`);
    await expect(s.locator("[data-goal]"), `${id}: мақсат ашыла сала орындалып тұр`).toHaveText("");
    await s.locator('[data-d="2"] input[type=radio]').first().check();
    await s.locator("[data-predict]").click();
  };
  await open("w02");
  await s.locator('.w8-sls input[name="T"]').fill("-20");
  await expect(s.locator('[data-v="T"]')).toHaveText("−20");
  await expect(s.locator("[data-fshow]")).toContainText("0,606 · (−20)");
  // 331,3 + 0,606 · (−20) = 319,18; 319,18 / 440 = 0,7254 м = 72,54 см
  await s.locator('[name="fa"]').fill("0,725");
  await s.locator('[name="fa"]').press("Enter");
  await expect(s.locator("[data-fmsg]")).toHaveText("Әлі емес. Цифрлары дұрыс, бірақ бірлігі басқа: керегі - см.");
  await s.locator('[name="fa"]').fill("72.5");
  await s.locator('[name="fa"]').press("Enter");
  await expect(s.locator("[data-fmsg]")).toHaveText("Дұрыс: 72,541 см ✓");
  await s.getByRole("button", { name: "Жиілік f: бір қадам арттыру" }).click();
  await expect(s.locator("[data-read]")).toContainText("f = 441 Гц");
  await expect(s.locator("[data-fmsg]")).toHaveText("");
  // көлік тұрғанда v − vₛ пен v + vₛ бірдей: қате өрнек «өзгеше» делінбейді, бірақ өлшем де жанбайды
  await open("w07");
  await s.locator('.w8-sls input[name="vs"]').fill("0");
  await s.locator('[name="code"]').selectOption({ label: "v + vs" });
  await s.locator("[data-run]").click();
  await expect(s.locator("[data-cout] .w8-bad")).toContainText("сәйкес келіп қалды");
  await s.locator('[name="code"]').selectOption({ label: "v * vs" });
  await s.locator("[data-run]").click();
  await expect(s.locator("[data-cout] tbody td").nth(1)).toHaveText("∞");
  await expect(s.locator('[data-ok="6"]')).toHaveText("");
  await open("w05");
  await s.locator('.w8-sls input[name="a1"]').fill("0");
  await expect(s.locator("[data-mean]")).toContainText("Барлық гармоника нөлде");
  await s.locator('[name="fa"]').fill("220");
  await s.locator("[data-fcheck]").click();
  await expect(s.locator("[data-fmsg]")).toContainText("біреуін көтер");
  await open("w08");
  await s.locator('.w8-sls input[name="fs"]').fill("880");
  await expect(s.locator("[data-read]")).toContainText("жазбада тон жоқ");
  await expect(s.locator("[data-goal]")).toHaveText("");
  await s.getByRole("button", { name: "Дискретизация fₛ: бір қадам арттыру" }).click();
  await expect(s.locator("[data-goal]")).toContainText("Мақсатқа жеттің");
  expect(errs).toEqual([]);
});

test("8D студиясы: жолай өткен мән саналмайды, жазылып жатқан мәтін сақталады, тең гармоникалар, бүлінген жазба", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page), s = page.locator(".w8"), f = s.locator('.w8-sls input[name="f"]');
  const put = (el, v) => el.evaluate((e, x) => { e.value = x; e.dispatchEvent(new Event("input", { bubbles: true })); }, v);
  await page.goto("academy/waves/w01.html");
  await s.locator('[data-d="2"] input[type=radio]').first().check();
  await s.locator("[data-predict]").click();
  await put(f, "440");   // саусақ 440 арқылы өтіп барады
  await put(f, "700");
  await f.dispatchEvent("change");
  await expect(s.locator("[data-read]")).toContainText("f = 700 Гц");
  await expect(s.locator('[data-ok="3"]')).toHaveText("");
  await f.fill("440");
  await expect(s.locator('[data-ok="3"]')).toHaveText("✓");
  await s.locator('[name="teach"]').fill("Дыбыс - тербеліс");
  await page.reload();
  await expect(s.locator('[name="teach"]')).toHaveValue("Дыбыс - тербеліс");
  // екі гармоника тең күшті: екеуінің жиілігі де дұрыс жауап
  await page.goto("academy/waves/w05.html");
  await s.locator('[data-d="2"] input[type=radio]').first().check();
  await s.locator("[data-predict]").click();
  await s.locator('.w8-sls input[name="a3"]').fill("1");
  for (const v of ["660", "220"]) { await s.locator('[name="fa"]').fill(v); await s.locator("[data-fcheck]").click(); await expect(s.locator("[data-fmsg]")).toHaveText(`Дұрыс: ${v} Гц ✓`); }
  await s.locator('[name="fa"]').fill("440"); await s.locator("[data-fcheck]").click();
  await expect(s.locator("[data-fmsg]")).toContainText("Әлі емес");
  // бүлінген жазба: құрал бәрібір ашылады
  await page.evaluate(() => localStorage.setItem("ao17:waves", JSON.stringify({ d8: { w01: 5 }, params: { w01: { f: "x" } }, pred: { w01: 99 }, real: { w01: { lvl: "x", streak: "<b>", seed: null } }, srs: { w01: null, w02: { box: "x", due: "x" } }, teach: { w01: 7 }, tries: 3 })));
  await page.goto("academy/waves/w01.html");
  await expect(s.locator("[data-count]")).toHaveText("0 / 8 өлшем орындалды");
  await expect(s.locator("[data-real] .w8-lvl")).toContainText("қатарынан дұрыс жауап: 0");
  await expect(f).toBeDisabled();
  await page.goto("academy/waves/index.html");
  await expect(page.locator('[data-tool="review"] .w8-q')).toHaveAttribute("data-lesson", "w02");
  expect(errs).toEqual([]);
});

test("басты бет, мәзір мен футер 8D академиясына апарады", async ({ page }) => {
  // академия карталары каталогта: «Платформа туралы» оларды қайталамайды
  await page.goto("academies.html");
  const card = page.locator('#acat-edu a.acat-card[data-id="waves"]');
  await expect(card).toHaveAttribute("href", "academy/waves/index.html");
  await expect(card.locator(".acat-name")).toHaveText("8D: толқын мен дыбыс");
  // академияның тура сілтемесі енді футерде емес, басты беттің академиялар тізімінде
  expect(await (await page.request.get("index.html")).text()).toMatch(/<a class="hw-ac" href="academy\/waves\/index\.html"[^\n]*<span class="hw-an">8D: толқын мен дыбыс<\/span>/);
  await page.click(".course-pill");
  await expect(page.locator('.course-menu .cm-ac[href$="academy/waves/index.html"]')).toContainText("8D академиясы");
});

test("360px: 8D академиясының беттері көлденең жылжымайды", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, reducedMotion: "reduce" });
  await blockFonts(ctx);
  const page = await ctx.newPage();
  for (const f of ["index", "w01", "w03", "w05", "w08"]) {
    await page.goto(`academy/waves/${f}.html`);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(over, f).toBeLessThanOrEqual(1);
  }
  await ctx.close();
});
