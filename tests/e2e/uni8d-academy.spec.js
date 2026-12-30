// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// AO17 8D университеті: SE (бағдарламалық инженерия) және IS (ақпараттық жүйелер): tools/academy/uni_se.py, uni_is.py, uni8d_common.py,
// assets/js/uni8d.js, uni8d-se.js, uni8d-is.js, assets/css/uni8d.css. Тексереміз: беттер мен сілтемелер, әр дәрісте код, есептер жинағы (шешімі жасырын),
// 4 сұрақ, 3 тексеру және бір 8D студия; SE 1-сабағының сегіз өлшемі ретімен (3D сахна, рөлдік диалог, формула, код, бейімделетін есептер, түсіндіру),
// 3D сахна айналады; барлық студия қатесіз ашылады; академия картасы мен 8D жады; басты бет, мәзір, футер; 360px.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { blockFonts, collectErrors } = require("../support/helpers");

const ROOT = path.resolve(__dirname, "../..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const COURSES = { se: { ids: ["s01", "s02", "s03", "s04", "s05", "s06"], js: "uni8d-se.js" }, is: { ids: ["i01", "i02", "i03", "i04", "i05", "i06"], js: "uni8d-is.js" } };
const painted = (loc) => loc.evaluate((c) => { const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i]) return true; return false; });
const pixels = (loc) => loc.evaluate((c) => { const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i += 97) h = (h * 31 + d[i]) | 0; return h; });

test("8D университетінің беттері: сілтемелер бар файлға апарады, әр дәрісте код, 3 есеп (шешімі жасырын), 4 сұрақ, 3 тексеру және бір студия", () => {
  for (const [ns, C] of Object.entries(COURSES)) {
    for (const f of ["index", ...C.ids].map((x) => `academy/${ns}/${x}.html`)) {
      const html = read(f), main = html.slice(html.indexOf("<article"), html.indexOf("</article>"));
      expect(main, f).toContain(`data-mk-key="ao17:${ns}"`);
      for (const [, h] of main.matchAll(/href="([^"]+)"/g)) {
        if (/^(https?:|mailto:)/.test(h)) continue;
        if (h.startsWith("#")) { expect(main.includes(`id="${h.slice(1)}"`), `${f} ${h}`).toBe(true); continue; }
        const p = path.join(ROOT, `academy/${ns}`, h.split("#")[0].split("?")[0]);
        expect(fs.existsSync(p.endsWith("/") ? p + "index.html" : p), `${f} ${h}`).toBe(true);
      }
      const core = html.indexOf("assets/js/uni8d.js"), own = html.indexOf(`assets/js/${C.js}`);
      expect(core, f).toBeGreaterThan(0);
      expect(own, f).toBeGreaterThan(core);
      expect(own, f).toBeLessThan(html.indexOf("assets/js/career.js"));
      expect(html, f).toContain("assets/css/uni8d.css");
      if (f.endsWith("index.html")) {
        expect(main, f).toContain('data-tool="map8d"');
        expect(main, f).toContain('data-tool="review"');
        continue;
      }
      expect(main.match(/<pre><code class="u8-src">/g).length, f).toBeGreaterThanOrEqual(1);
      expect(main.match(/<div class="u8-ps">/g).length, f).toBe(3);
      expect(main.match(/<details>/g).length, f).toBeGreaterThanOrEqual(3);
      expect(main, f).toContain("Жиі қателер");
      expect([...main.matchAll(/<fieldset class="mk-q" data-a="(\d)">/g)].length, f).toBe(4);
      expect(main.match(/data-ck="/g).length, f).toBe(3);
      expect(main.match(/data-tool="([a-z0-9]+)"/g).length, f).toBe(1);
    }
  }
});

test("SE 1-сабақ: сегіз өлшем ретімен орындалады, 3D сахна айналады, прогресс сақталады, 8D жадына карта қосылады", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.goto("academy/se/s01.html");
  const s = page.locator(".u8");
  await expect(s.locator("[data-count]")).toHaveText("0 / 8 өлшем орындалды");
  await expect(s.locator(".w8-d")).toHaveCount(8);
  // есептер жинағының шешімі басында жасырын
  await expect(page.locator(".u8-ps .u8-sol").first()).toBeHidden();
  await page.locator(".u8-ps summary").first().click();
  await expect(page.locator(".u8-ps .u8-sol").first()).toBeVisible();
  // 1D оқиға
  await s.locator("[data-accept]").click();
  await expect(s.locator("[data-count]")).toHaveText("1 / 8 өлшем орындалды");
  // 2D: болжамға дейін жүгірткі құлыпталған
  const k = s.locator('.w8-sls input[name="k"]');
  await expect(k).toBeDisabled();
  await s.locator('input[name="u8-s01-pr"][value="1"]').check();
  await s.locator("[data-predict]").click();
  await expect(s.locator("[data-why]")).toContainText("Дұрыс болжадың");
  await expect(k).toBeEnabled();
  // 3D: сахна салынған, батырмамен және пернемен айналады; n = 1024-ке жеткізу
  const cv = s.locator("canvas");
  await expect.poll(() => painted(cv)).toBe(true);
  await s.locator('[data-rot="1"]').click();
  const a = await pixels(cv);
  await s.locator('[data-rot="1"]').click();
  await expect.poll(() => pixels(cv)).not.toBe(a);
  await cv.focus();
  await page.keyboard.press("ArrowLeft");
  await k.fill("10");
  await expect(s.locator("[data-goal]")).toContainText("Мақсатқа жеттің");
  await expect(s.locator("[data-read]")).toContainText("бинар іздеу 11 қадам");
  // 4D: тапсырыс берушімен диалог
  await s.locator("[data-role]").click();
  await expect(s.locator("[data-rfb]")).toHaveText("Алдымен бір жауапты таңда.");
  await s.locator('input[name="u8-s01-ro"][value="1"]').check();
  await s.locator("[data-role]").click();
  await expect(s.locator("[data-rfb]")).toContainText("қиындық");
  await s.locator('input[name="u8-s01-ro"][value="0"]').check();
  await s.locator("[data-role]").click();
  await expect(s.locator("[data-rfb]")).toContainText("Кәсіби жауап");
  await expect(s.locator("[data-count]")).toHaveText("4 / 8 өлшем орындалды");
  // 5D: тірі формула 3D-дегі санмен
  await expect(s.locator("[data-fshow]")).toContainText("1024");
  await s.locator('[name="fa"]').fill("10");
  await s.locator("[data-fcheck]").click();
  await expect(s.locator("[data-fmsg]")).toContainText("Әлі емес");
  await s.locator('[name="fa"]').fill("11");
  await s.locator("[data-fcheck]").click();
  await expect(s.locator("[data-fmsg]")).toContainText("Дұрыс");
  // 6D: код (дұрыс өрнек тізімде бірінші емес)
  const opts = await s.locator('[name="code"] option').evaluateAll((o) => o.map((x) => x.value));
  expect(opts[1]).not.toBe("0");
  await s.locator('[name="code"]').selectOption(opts[1]);
  await s.locator("[data-run]").click();
  await expect(s.locator("[data-cout] .w8-bad")).toBeVisible();
  await s.locator('[name="code"]').selectOption("0");
  await s.locator("[data-run]").click();
  await expect(s.locator("[data-cout] .w8-good")).toBeVisible();
  await expect(s.locator("[data-count]")).toHaveText("6 / 8 өлшем орындалды");
  // 7D: бейімделетін есептер - 3-деңгейдегі дұрыс жауап өлшемді жағады
  for (let i = 0; i < 8; i++) {
    const q = s.locator("[data-real] .w8-q");
    const [seed, level] = [Number(await q.getAttribute("data-seed")), Number(await q.getAttribute("data-level"))];
    const ans = await page.evaluate(([sd, lv]) => window.AO17Uni8D.gen("se", "s01", lv, sd).ans.toFixed(6), [seed, level]);
    await s.locator('[data-real] [name="ra"]').fill(ans);
    await s.locator("[data-rcheck]").click();
    await expect(s.locator("[data-rmsg]")).toContainText("Дұрыс");
    if (level === 3) break;
    await s.locator("[data-rnext]").click();
  }
  await expect(s.locator("[data-count]")).toHaveText("7 / 8 өлшем орындалды");
  // 8D: досыңа түсіндіру
  await s.locator('[name="teach"]').fill("қысқа");
  await s.locator("[data-teach]").click();
  await expect(s.locator("[data-tmsg]")).toContainText("Кемінде 30 сөз");
  const text = "Бинар іздеу тек сұрыпталған тізімде жұмыс істейді. Әр қадамда ортадағы элементті қарап, тізімнің жартысын лақтырамыз, сондықтан қадам саны логарифм сияқты өседі. Мың элементке он қадам, миллион элементке жиырма қадам жетеді. Сызықтық іздеу әр элементті тексереді, оның күрделілігі n, ал бинар іздеудің күрделілігі log n.";
  await s.locator('[name="teach"]').fill(text);
  await s.locator("[data-teach]").click();
  await expect(s.locator("[data-tmsg]")).toContainText("8D жадына қосылды");
  await expect(s.locator("[data-count]")).toHaveText("8D толық: сегіз өлшемнің бәрі орындалды ✓");
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem("ao17:se") || "{}"));
  expect(st.d8.s01).toEqual([true, true, true, true, true, true, true, true]);
  expect(st.srs.s01.box).toBe(1);
  // қайта ашқанда бәрі сақталған
  await page.reload();
  await expect(page.locator(".u8 [data-count]")).toHaveText("8D толық: сегіз өлшемнің бәрі орындалды ✓");
  await expect(page.locator('.u8 .w8-sls input[name="k"]')).toHaveValue("10");
  // курс беті: 8D картасы мен бүгінгі қайталау
  await page.goto("academy/se/index.html");
  await expect(page.locator('[data-tool="map8d"] .w8-map li')).toHaveCount(6);
  await expect(page.locator('[data-tool="map8d"] .w8-map li').first().locator(".w8-seg.is-on")).toHaveCount(8);
  await expect(page.locator('[data-tool="review"]')).toContainText("1-қорап");
  expect(errs).toEqual([]);
});

test("IS 8D жады: мерзімі келген карта қайталанады, дұрыс жауап келесі қорапқа жылжытады", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.addInitScript(() => {
    if (!localStorage.getItem("ao17:is")) localStorage.setItem("ao17:is", JSON.stringify({ srs: { i04: { box: 1, due: "2020-01-01", n: 0 } } }));
  });
  await page.goto("academy/is/index.html");
  const rv = page.locator('[data-tool="review"]');
  const q = rv.locator(".w8-q");
  await expect(q).toHaveAttribute("data-lesson", "i04");
  const [seed, level] = [Number(await q.getAttribute("data-seed")), Number(await q.getAttribute("data-level"))];
  const ans = await page.evaluate(([sd, lv]) => window.AO17Uni8D.gen("is", "i04", lv, sd).ans.toFixed(6), [seed, level]);
  await rv.locator("input").first().fill(ans);
  await rv.locator("[data-rv]").click();
  await expect(rv.locator("[data-rvmsg]").first()).toContainText("Дұрыс");
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem("ao17:is")));
  expect(st.srs.i04.box).toBe(2);
  expect(st.srs.i04.due > "2020-01-01").toBe(true);
  expect(errs).toEqual([]);
});

test("барлық 12 студия қатесіз ашылады: 3D сахна салынады, рөлдік диалог пен есеп бар, жүгірткі болжамсыз құлыпталған", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  for (const [ns, C] of Object.entries(COURSES)) for (const id of C.ids) {
    await page.goto(`academy/${ns}/${id}.html`);
    const s = page.locator(".u8");
    await expect(s.locator(".w8-d"), id).toHaveCount(8);
    await expect(s.locator("[data-read]"), id).toHaveText(/\S/);
    await expect(s.locator("[data-fshow]"), id).toHaveText(/\S/);
    await expect(s.locator(".u8-say"), id).toHaveText(/\S/);
    await expect(s.locator(".w8-sls input").first(), id).toBeDisabled();
    await expect(s.locator("[data-real] .w8-q"), id).toHaveText(/\S/);
    await expect.poll(() => painted(s.locator("canvas")), { message: id }).toBe(true);
  }
  expect(errs).toEqual([]);
});

test("SE 4-сабақ: дөңгелектелмеген жауап қабылданбайды, жүгірткі жылжыса ескі жауап өшеді, «+» бір қадам қосады, жазып үлгерген мәтін жоғалмайды", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.goto("academy/se/s04.html");
  const s = page.locator(".u8"), fa = s.locator('[name="fa"]'), msg = s.locator("[data-fmsg]"), plus = s.getByRole("button", { name: "Velocity (бір спринтте): бір қадам арттыру" });
  await expect(s.locator("[data-read]")).toHaveText("7 спринт × 2 апта = 14 апта. Соңғы спринтке 10 SP қалады. Инвестор күткен 12 аптадан 2 апта кеш.");
  await fa.fill("6,5");
  await fa.press("Enter");
  await expect(msg).toHaveText("Әлі емес. Жарты спринт болмайды: жоғары қарай дөңгелекте.");
  await fa.fill("он");
  await fa.press("Enter");
  await expect(msg).toContainText("Тек санмен жаз");
  await fa.fill("7 спринт");
  await fa.press("Enter");
  await expect(msg).toHaveText("Дұрыс: 7 ✓");
  await expect(plus).toBeDisabled();
  await s.locator('input[name="u8-s04-pr"][value="1"]').check();
  await s.locator("[data-predict]").click();
  await plus.click();
  await expect(s.locator('[data-v="v"]')).toHaveText("21");
  await expect(msg).toHaveText("");
  // сынақ жүгірткінің қасында көрінеді, орындалғаны төмендегі тізімде белгіленеді
  await plus.click();
  await expect(s.locator("[data-tr]")).toContainText("2-сынақ орындалды ✓ v = 21 болғанда да 7 спринт керек еді");
  await expect(page.locator(".mk-try li.is-ok")).toHaveCount(1);
  await s.locator('[name="teach"]').fill("Velocity - бір спринтте бітетін жұмыс");
  await page.reload();
  await expect(page.locator('.u8 [name="teach"]')).toHaveValue("Velocity - бір спринтте бітетін жұмыс");
  await expect(page.locator('.u8 [data-v="v"]')).toHaveText("22");
  expect(errs).toEqual([]);
});

test("8D студиясы: пернемен жүріп өткен мән сынақ деп саналмайды, бүлінген жазбамен де студия мен 8D жады ашылады", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.goto("academy/se/s06.html");
  const s = page.locator(".u8"), n = s.locator('.w8-sls input[name="n"]');
  await s.locator('input[name="u8-s06-pr"][value="1"]').check();
  await s.locator("[data-predict]").click();
  await n.focus();
  for (let i = 0; i < 6; i++) await page.keyboard.press("ArrowRight");   // 9 -> 15, жолда 12 (2-сынақ)
  await page.waitForTimeout(900);
  await expect(page.locator(".mk-try li.is-ok")).toHaveCount(0);
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowLeft");
  await expect(s.locator("[data-tr]")).toContainText("2-сынақ орындалды ✓");
  for (const bad of [{ srs: { s01: null, s02: 5, s03: { box: "x", due: 7 }, s04: { box: 2, due: "2020-01-01" } }, real: { s06: { lvl: "x", seed: -1, streak: null } }, params: { s06: { n: 5.5 } }, pred: { s06: 99 }, teach: { s06: {} }, d8: { s06: "x" }, tries: 5 }, { srs: "x", real: 5, params: [], pred: null, d8: 7 }, 5]) {
    await page.evaluate((v) => localStorage.setItem("ao17:se", JSON.stringify(v)), bad);
    await page.goto("academy/se/s06.html");
    await expect(s.locator("[data-count]")).toHaveText("0 / 8 өлшем орындалды");
    await expect(s.locator("[data-real] .w8-lvl")).toContainText("Деңгей 1 / 3");
    await expect(s.locator('[data-v="n"]')).toHaveText("9");
    await expect(n).toBeDisabled();
    await page.goto("academy/se/index.html");
    await expect(page.locator('[data-tool="map8d"] .w8-map li')).toHaveCount(6);
    await expect(page.locator('[data-tool="review"]')).toContainText(bad.srs && bad.srs.s04 ? "Бүгін: 1 карта" : "Бүгін қайталайтын карта жоқ");
  }
  expect(errs).toEqual([]);
});

test("басты бет, мәзір мен футер 8D университетіне апарады", async ({ page }) => {
  // академия карталары каталогта: «Платформа туралы» оларды қайталамайды
  await page.goto("academies.html");
  for (const [id, name] of [["se", "8D университеті: бағдарламалық инженерия (SE)"], ["is", "8D университеті: ақпараттық жүйелер (IS)"]]) {
    const card = page.locator(`#acat-uni a.acat-card[data-id="${id}"]`);
    await expect(card).toHaveAttribute("href", `academy/${id}/index.html`);
    await expect(card.locator(".acat-name")).toHaveText(name);
  }
  // академияның тура сілтемесі енді футерде емес, басты беттің академиялар тізімінде
  expect(await (await page.request.get("index.html")).text()).toMatch(/<a class="hw-ac" href="academy\/se\/index\.html"[^\n]*<span class="hw-an">8D университеті: бағдарламалық инженерия \(SE\)<\/span>/);
  // академияның тура сілтемесі енді футерде емес, басты беттің академиялар тізімінде
  expect(await (await page.request.get("index.html")).text()).toMatch(/<a class="hw-ac" href="academy\/is\/index\.html"[^\n]*<span class="hw-an">8D университеті: ақпараттық жүйелер \(IS\)<\/span>/);
  await page.click(".course-pill");
  await expect(page.locator('.course-menu .cm-ac[href$="academy/se/index.html"]')).toContainText("SE");
  await expect(page.locator('.course-menu .cm-ac[href$="academy/is/index.html"]')).toContainText("IS");
});

test("360px: 8D университетінің беттері көлденең жылжымайды", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, reducedMotion: "reduce" });
  await blockFonts(ctx);
  const page = await ctx.newPage();
  for (const f of ["se/index", "se/s01", "se/s05", "is/index", "is/i01", "is/i04"]) {
    await page.goto(`academy/${f}.html`);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(over, f).toBeLessThanOrEqual(1);
  }
  await ctx.close();
});
