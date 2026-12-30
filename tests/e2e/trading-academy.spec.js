// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// AO17 Трейдинг академиясы (16 сабақ, Нарық ойыны) және бонус Акциялар академиясы (10 сабақ): tools/academy/trading.py, stocks.py,
// assets/js/trading.js, stocks.js; қозғалтқыш - skillacad.py мен career.js. Тексереміз: беттер мен сілтемелер, әр сабақта 4 сұрақ пен бір құрал,
// адал ескерту (ойын ақшасы, кеңес емес), Нарық ойыны (позиция ашу, шам, стоп, сессия соңы, нәтиже, сақталуы), журналға жүктеу,
// акциялар құралдары, басты бет картасы, мәзір, футер; 360px.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { blockFonts, collectErrors } = require("../support/helpers");

const ROOT = path.resolve(__dirname, "../..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const T_IDS = Array.from({ length: 16 }, (_, i) => `t${String(i + 1).padStart(2, "0")}`);
const S_IDS = Array.from({ length: 10 }, (_, i) => `s${String(i + 1).padStart(2, "0")}`);

test("екі академияның беттері: сілтемелер бар файлға апарады, әр сабақта 4 сұрақ, 3 тексеру және бір құрал, адал ескерту", () => {
  for (const [dir, ids, key, js] of [["trading", T_IDS, "ao17:trading", "trading.js"], ["stocks", S_IDS, "ao17:stocks", "stocks.js"]]) {
    for (const f of ["index", ...ids].map((x) => `academy/${dir}/${x}.html`)) {
      const html = read(f), main = html.slice(html.indexOf("<article"), html.indexOf("</article>"));
      expect(main, f).toContain(`data-mk-key="${key}"`);
      for (const [, h] of main.matchAll(/href="([^"]+)"/g)) {
        if (/^(https?:|mailto:)/.test(h)) continue;
        if (h.startsWith("#")) { expect(main.includes(`id="${h.slice(1)}"`), `${f} ${h}`).toBe(true); continue; }
        const p = path.join(ROOT, `academy/${dir}`, h.split("#")[0].split("?")[0]);
        expect(fs.existsSync(p.endsWith("/") ? p + "index.html" : p), `${f} ${h}`).toBe(true);
      }
      expect(html.indexOf(`assets/js/${js}`), f).toBeGreaterThan(0);
      expect(html.indexOf(`assets/js/${js}`), f).toBeLessThan(html.indexOf("assets/js/career.js"));
      expect(html, f).toContain("assets/css/trading.css");
      expect(html, f).not.toMatch(/реферал|промокод|тіркел де ұт/i);
      if (f.endsWith("index.html")) { expect(main, f).toContain("кеңес емес"); continue; }
      expect([...main.matchAll(/<fieldset class="mk-q" data-a="(\d)">/g)].length, f).toBe(4);
      expect(main.match(/data-ck="/g).length, f).toBe(3);
      expect(main.match(/data-tool="([a-z0-9]+)"/), f).not.toBeNull();
    }
  }
  expect(read("academy/trading/game.html")).toContain('data-tool="game"');
});

test("Нарық ойыны: позиция ашу, шамдар, жабу, сессия соңы, нәтиже мен «сатып алып ұстау» салыстыруы сақталады", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.goto("academy/trading/game.html");
  const g = page.locator(".tr-game");
  await expect(g.locator(".tr-mb")).toHaveCount(6);
  await expect(g.locator("[data-hud]")).toContainText("Алғашқы мәміле");
  await expect(g.locator("[data-g] svg")).toHaveCount(1);
  await expect(g.locator("[data-a=close]")).toBeDisabled();
  // стопсыз: тәуекел шексіз деген ескерту
  await expect(g.locator("[data-risk]")).toContainText("Стоп жазылмаған");
  // стоп бағадан 3% төмен, көлем тәуекелден
  const px = parseFloat((await g.locator("[data-hud] span").nth(1).locator("b").textContent()).replace(/\s/g, "").replace(",", "."));
  await g.locator("[name=sl]").fill(String(Math.floor(px * 0.97)));
  await g.locator("[data-a=size]").click();
  await expect(g.locator("[data-msg]")).toContainText("Көлем");
  await expect(g.locator("[data-risk]")).toContainText("✓");
  await g.locator("[data-a=long]").click();
  await expect(g.locator("[data-msg]")).toContainText("Лонг ашылды");
  await expect(g.locator("[data-a=long]")).toBeDisabled();
  await g.locator("[data-a=next5]").click();
  if (await g.locator("[data-a=close]").isEnabled()) await g.locator("[data-a=close]").click();
  await expect(g.locator("[data-log] tr")).toHaveCount(1);
  await g.locator("[data-a=end]").click();
  const res = g.locator("[data-res]");
  await expect(res).toBeVisible();
  await expect(res).toContainText("Миссия орындалды ✓");
  await expect(res).toContainText("Жай ұстау");
  await expect(res).toContainText("400 кездейсоқ ойыншының");
  await expect(res).toContainText("нақты нарықтағы нәтижені болжамайды");
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem("ao17:trading") || "{}"));
  expect(JSON.stringify(st)).toContain('"m1":true');
  // 16-сабақ: соңғы сессия журналға жүктеледі
  await page.goto("academy/trading/t16.html");
  await page.locator("[data-load]").click();
  await expect(page.locator("[name=r]")).not.toHaveValue("");
  await expect(page.locator("[data-s]")).toContainText("1 мәміле");
  expect(errs).toEqual([]);
});

test("Нарық ойыны: стоп бағаның дұрыс жағында болуы керек, иін жоқ, миссия ауыстырылады", async ({ page }) => {
  await blockFonts(page.context());
  await page.goto("academy/trading/game.html");
  const g = page.locator(".tr-game");
  const px = parseFloat((await g.locator("[data-hud] span").nth(1).locator("b").textContent()).replace(/\s/g, "").replace(",", "."));
  await g.locator("[name=sl]").fill(String(Math.ceil(px * 1.05)));
  await g.locator("[data-a=long]").click();
  await expect(g.locator("[data-msg]")).toContainText("стоп бағадан төмен");
  await g.locator("[name=sl]").fill("");
  await g.locator("[name=q]").fill("100000000");
  await g.locator("[data-a=long]").click();
  await expect(g.locator("[data-msg]")).toContainText("иін жоқ");
  await g.locator('.tr-mb[data-m="3"]').click();
  await expect(g.locator('.tr-mb[data-m="3"]')).toHaveAttribute("aria-pressed", "true");
  await expect(g.locator("[data-hud]")).toContainText("Құлдырауда аман қал");
});

test("Шам: төрт баға тең болса, пайыз жазылмайды (NaN жоқ); кәдімгі шамда дененің үлесі шығады", async ({ page }) => {
  await blockFonts(page);
  await page.goto("academy/trading/t04.html");
  const a = page.locator('[data-tool="candle"]');
  for (const k of ["o", "hi", "lo", "c"]) await a.locator(`[name=${k}]`).fill("7");
  await expect(a.locator("[data-s]")).toContainText("баға өзгермеген");
  await expect(a.locator("[data-st] li").first()).toHaveText("Дене: |7,00 - 7,00| = 0,00");
  await expect(a).not.toContainText("NaN");
  await a.getByRole("button", { name: "Балға" }).click();
  await expect(a.locator("[data-st] li").first()).toHaveText("Дене: |1006,00 - 1000,00| = 6,00 (диапазонның 12%-ы)");
});

test("Акциялар академиясы: толық баға, себет пен мерзім құралдары нәтиже береді", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.goto("academy/stocks/index.html");
  await expect(page.locator("h1")).toContainText("Акциялар академиясы");
  for (const id of ["s05", "s08", "s09"]) {
    await page.goto(`academy/stocks/${id}.html`);
    const tool = page.locator("[data-tool]");
    await expect(tool).toHaveCount(1);
    await expect(tool.locator("[data-s]").first()).toHaveText(/\S/);
  }
  expect(errs).toEqual([]);
});

test("басты бет, мәзір мен футер екі академияға апарады", async ({ page }) => {
  // академия карталары каталогта: «Платформа туралы» оларды қайталамайды
  await page.goto("academies.html");
  for (const [id, name] of [["trading", "Трейдинг"], ["stocks", "Акциялар"]]) {
    const card = page.locator(`#acat-money a.acat-card[data-id="${id}"]`);
    await expect(card).toHaveAttribute("href", `academy/${id}/index.html`);
    await expect(card.locator(".acat-name")).toHaveText(name);
  }
  // академияның тура сілтемесі енді футерде емес, басты беттің академиялар тізімінде
  expect(await (await page.request.get("index.html")).text()).toMatch(/<a class="hw-ac" href="academy\/trading\/index\.html"[^\n]*<span class="hw-an">Трейдинг<\/span>/);
  // академияның тура сілтемесі енді футерде емес, басты беттің академиялар тізімінде
  expect(await (await page.request.get("index.html")).text()).toMatch(/<a class="hw-ac" href="academy\/stocks\/index\.html"[^\n]*<span class="hw-an">Акциялар<\/span>/);
  await page.click(".course-pill");
  await expect(page.locator('.course-menu .cm-ac[href$="academy/trading/index.html"]')).toContainText("Трейдинг");
});

test("360px: академия беттері мен ойын көлденең жылжымайды", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, reducedMotion: "reduce" });
  await blockFonts(ctx);
  const page = await ctx.newPage();
  for (const f of ["trading/index", "trading/game", "trading/t03", "trading/t11", "stocks/index", "stocks/s08"]) {
    await page.goto(`academy/${f}.html`);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(over, f).toBeLessThanOrEqual(1);
  }
  await ctx.close();
});
