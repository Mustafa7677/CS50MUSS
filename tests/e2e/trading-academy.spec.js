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
  await expect(a.locator("[data-st] li").first()).toHaveText("Дене: |1 006,00 - 1 000,00| = 6,00 (диапазонның 12%-ы)");
});

test("Нарық ойыны: шорттың көлемі шорттың кіру бағасымен есептеледі, түсініксіз сан мәміле ашпайды, сессия бет жаңарғанда жалғасады", async ({ page }) => {
  await blockFonts(page.context());
  await page.goto("academy/trading/game.html");
  const g = page.locator(".tr-game"), msg = g.locator("[data-msg]"), sl = g.locator("[name=sl]");
  const px = parseFloat((await g.locator("[data-hud] span").nth(1).locator("b").textContent()).replace(/\s/g, "").replace(",", "."));
  const stop = Math.ceil(px * 1.015), ex = px * (1 - 0.0005 / 2), q = Math.floor(10000 / (stop - ex + 0.002 * ex));
  await sl.fill("1o15");   // әріп аралас сан: стопсыз мәміле ашылып кетпейді
  await g.locator("[data-a=short]").click();
  await expect(msg).toContainText("Стоп-лосс бағасы түсініксіз");
  await expect(g.locator("[data-a=close]")).toBeDisabled();
  await sl.fill(String(stop));
  await g.locator("[data-a=size]").click();
  await expect(g.locator("[name=q]")).toHaveValue(String(q));
  await expect(g.locator("[data-risk]")).toContainText(/Жоспарлы тәуекел \(шорт, комиссиямен\): .+ ✓$/);
  await g.locator("[data-a=short]").focus();
  await page.keyboard.press("Enter");
  await expect(msg).toContainText(`Шорт ашылды: ${q} дана`);
  await expect(g.locator("[data-a=next]")).toBeFocused();   // басылған батырма өшті: фокус келесі қадамға өтеді
  await page.keyboard.press("Enter");
  await expect(g.locator("[data-hud] span").last()).toHaveText("Қалған шам: 59");
  const hud = await g.locator("[data-hud]").textContent();
  await page.reload();
  await expect(g.locator("[data-hud]")).toHaveText(hud);
  await expect(msg).toContainText("осы жерден жалғасады");
});

test("Құралдар: шектен шыққан сан үнсіз қысылмайды, әріп есепке кірмейді; сандар қазақша жазылады", async ({ page }) => {
  await blockFonts(page);
  await page.goto("academy/trading/t09.html");
  const a = page.locator('[data-tool="costs"]'), set = async (o) => { for (const k in o) await a.locator(`[name=${k}]`).fill(o[k]); };
  await set({ acc: "1 000 000", sz: "500 000", n: "8", d: "20", c: "0.125" });   // сабақтағы мысал: бір жақ 0,1% + айналымға 0,05%
  await expect(a.locator("[data-s]")).toHaveText("Айына шығын: 200 000 ₸ = шоттың 20%-ы");
  await expect(a.locator("[data-st] li").first()).toHaveText("Бір мәміле (кіру + шығу): 500 000 ₸ × 0,125% × 2 = 1 250 ₸");
  await a.locator("[name=c]").fill("70");
  await expect(a.locator("[data-w]")).toHaveText("Бір жақтың шығыны: ең көбі 5, есепте осы сан алынды.");
  await a.locator("[name=c]").fill("12abc");
  await expect(a.locator("[data-w]")).toHaveText("Мына өрістерге сан жаз: Бір жақтың шығыны.");
  await expect(a.locator("[data-s]")).not.toContainText(/\d/);
  await page.goto("academy/trading/t16.html");
  await page.locator("[data-ex]").click();
  await expect(page.locator("[data-tool] [data-s]")).toHaveText("Күтім: +0,17R бір мәмілеге · 12 мәміле");
  await expect(page.locator("[data-tool] [data-st]")).toContainText("Артықшылығы жоқ ойыншылардың 44%-ы");
});

test("3-сабақ: лимиттік ордердің өз сынақтары (құрал 2-сабақпен ортақ, сондықтан tries.spec.js-те емес, осында)", async ({ page }) => {
  await blockFonts(page);
  await page.goto("academy/trading/t03.html");
  const a = page.locator('[data-tool="book"]'), li = page.locator(".mk-try li"), ok = page.locator(".mk-try li.is-ok"), p = a.locator("[name=p]");
  await expect(a.locator("[data-s]")).toHaveText("Ордер стаканда 980,00 бағасында күтеді");   // сабақтағы мысал: 980-ге лимит
  await a.dispatchEvent("input");
  await expect(li).toHaveCount(3);
  await expect(ok).toHaveCount(0);
  await p.fill("1001");
  await expect(li.nth(0)).toHaveClass("is-ok");
  await p.fill("1000,5");
  await expect(li.nth(1)).toHaveClass("is-ok");
  await p.fill("1000");
  await expect(li.nth(2)).toHaveClass("is-ok");
  await expect(a.locator("[data-st]")).toContainText("кезекте бірінші тұрсың");
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("ao17:trading")).tries)).toEqual({ book3: [1, 1, 1] });
  await page.reload();
  await expect(ok).toHaveCount(3);
});

test("Сынақ жолай не жауапқа қарап орындалмайды: терілген «1000» жолындағы «100» саналмайды, ашылған жауап 1-сынақты бермейді", async ({ page }) => {
  await blockFonts(page);
  await page.goto("academy/trading/t02.html");
  const ok = page.locator(".mk-try li.is-ok"), q = page.locator("[name=q]");
  await q.press("ControlOrMeta+a");
  await q.pressSequentially("1000", { delay: 40 });
  await expect(page.locator("[data-tool] [data-s]")).toContainText("1 000 дана");
  await page.waitForTimeout(900);
  await expect(ok).toHaveCount(0);
  await q.press("Backspace");   // осы жерде тоқтады: 100 дана - 1-сынақтың жауабы
  await expect(ok).toHaveCount(1);
  await page.goto("academy/trading/t06.html");
  const show = page.locator("[data-show]");
  await show.click();
  await expect(page.locator("[data-tool] [data-s]")).toContainText("қолдау ≈ 950,97, кедергі ≈ 1 043,44");
  await show.click();
  await page.locator("[name=s]").fill("951");
  await page.locator("[name=r]").fill("1.043");   // нүктемен жазылған мың
  await expect(page.locator("[data-r] .is-ok")).toHaveCount(2);
  await expect(ok).toHaveCount(0);
  // психология: жауап өзгерсе, ескі белгісі кетеді; бет жаңарса, соңғы тексеру оралады
  await page.goto("academy/trading/t13.html");
  const c0 = page.locator("[data-k='0']");
  await page.locator("input[name=b0][value=fomo]").check();
  await page.locator("[data-tool=bias] button[type=submit]").click();
  await expect(c0).toHaveClass(/is-ok/);
  await page.locator("input[name=b0][value=hold]").check();
  await expect(c0).not.toHaveClass(/is-ok/);
  await page.reload();
  await expect(c0).toHaveClass(/is-ok/);
});

test("Нарық ойыны: миссия ауысса, аяқталмаған сессия күтеді; бүлінген сақтау құралды құлатпайды", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.goto("academy/trading/game.html");
  const g = page.locator(".tr-game"), left = g.locator("[data-hud] span").last(), ms = (k) => g.locator(`.tr-mb[data-m="${k}"]`);
  await g.locator("[data-a=next5]").click();
  await ms(0).click();   // ашық миссияны қайта басу ойынды өшірмейді
  await expect(g.locator("[data-msg]")).toContainText("ашық тұр");
  await expect(left).toHaveText("Қалған шам: 55");
  await ms(3).click();
  await expect(left).toHaveText("Қалған шам: 90");
  await ms(0).click();
  await expect(left).toHaveText("Қалған шам: 55");
  await page.evaluate(() => localStorage.setItem("ao17:trading", JSON.stringify({ game: { mi: 0, passed: "абвгд", cur: { m: "m1", i: 30, cash: 1, peak: 1, dd: 0, trades: [null], pos: {} } }, ruin: { tried: 5 }, candle: { seen: 7, o: {} }, trend: { ans: 3 } })));
  await page.reload();
  await expect(left).toHaveText("Қалған шам: 60");
  await expect(g.locator(".tr-mb.is-done")).toHaveCount(0);
  for (const id of ["t04", "t05", "t12"]) { await page.goto(`academy/trading/${id}.html`); await expect(page.locator(".mk-try li").first()).toBeVisible(); }
  expect(errs).toEqual([]);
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

test("Акциялар құралдары: сабақ мысалдарының сандары шығады, қате сан үнсіз қысылмайды, күй сақталады", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page), a = page.locator(".mk-app[data-tool]"), s = a.locator("[data-s]"), open = (id) => page.goto(`academy/stocks/${id}.html`);
  await open("s01");
  await expect(s).toHaveText("Сенің үлесің: 0,001% · компанияның құны 10 млрд ₸");
  await expect(a.locator("[data-st] li").last()).toHaveText("Компания 10% қымбаттаса, үлесіңнің құны 10 000 ₸ өседі; 10% арзандаса - сонша кемиді");
  await a.locator("[name=p]").fill("12abc");
  await expect(a.locator("[data-w]")).toHaveText("Мына өрістерге сан жаз: Акцияның бағасы.");
  await expect(s).not.toContainText(/\d/);
  await a.locator("[name=p]").fill("5.000");
  await expect(s).toContainText("10 млрд ₸");
  await a.locator("[name=q]").fill("3000000");
  await expect(s).toContainText("Мұндай үлес болмайды");
  await open("s03");
  await expect(s).toHaveText("Құнмен салмақталған индекс: +4% · тең салмақты: +0,4%");
  await a.locator("[name=d0]").fill("−150");
  await expect(a.locator("[data-w]")).toHaveText("Дала Нан, өзгерісі: ең азы −100, есепте осы сан алынды.");
  await expect(s).toContainText("−51%");
  await open("s05");
  await expect(s).toHaveText("Толық баға: 50 901 ₸ · шығынсыздық бағасы 10,36 $");
  await a.locator("[name=c]").fill("0.5");
  await expect(s).toContainText("51 053 ₸");
  await page.reload();
  await expect(s).toContainText("51 053 ₸");
  await open("s06");
  await expect(s).toContainText("1 978 706 ₸");
  await a.locator("[name=t]").fill("1");
  await expect(a.locator("[data-m]")).toContainText("екі жол тең");
  await open("s07");
  await expect(a.locator("[data-pe]")).toHaveText(["10", "50", "20"]);
  await a.locator("[name=e0]").fill("-100");
  await expect(a.locator("[data-pe]").first()).toHaveText("жоқ");
  await expect(a.locator("[data-c] b")).toHaveText(["20", "50"]);   // P/E кестенің астында да көрінеді
  await open("s09");
  await expect(s).toHaveText("Шығынға шығу ықтималдығы: 1 жылда 39%, 10 жылда 18%");
  await a.locator("[name=k]").focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowRight");
  await expect(a.locator("[data-c] b").nth(3)).toHaveText("56%");
  expect(errs).toEqual([]);
});

test("Акциялар: жауап ауысқанда ескі баға кетеді, жоспардың мысалы оқушының мәтіні мен белгілерін өзгертпейді", async ({ page }) => {
  await blockFonts(page.context());
  await page.goto("academy/stocks/s02.html");
  const a = page.locator(".mk-app[data-tool]"), s = a.locator("[data-s]");
  await expect(s).toContainText("Таңдалғаны: 0 / 6");
  for (const [k, v] of ["secondary", "secondary", "primary", "secondary", "secondary", "primary"].entries()) await a.locator(`input[name=c${k}][value=${v}]`).check();
  await a.getByRole("button", { name: "Тексеру" }).press("Enter");
  await expect(s).toContainText("Дұрысы: 5 / 6. Жақсы ✓");
  await expect(a.locator("[data-k='0']")).toHaveClass(/is-bad/);
  await a.locator("input[name=c0][value=primary]").check();
  await expect(a.locator("[data-k='0']")).not.toHaveClass(/is-bad/);
  await page.reload();   // соңғы тексерілген жауап оралады
  await expect(s).toContainText("Дұрысы: 5 / 6");
  await page.goto("academy/stocks/s10.html");
  await expect(a.locator("[data-s]")).toContainText("Жоспар әлі бос");
  await a.locator("[name=goal]").fill("Оқу ақысы");
  await a.locator("[data-ex]").click();
  await expect(a.locator("[name=goal]")).toHaveValue("Оқу ақысы");
  await expect(a.locator("[name=cush]")).not.toBeChecked();
  for (const k of ["cush", "debt", "lic"]) await a.locator(`[name=${k}]`).check();
  await expect(a.locator("[data-s]")).toContainText("7 / 7");
  await expect(a.locator("[data-sum]")).toHaveText("Айына 14 000 ₸ акцияға, 6 000 ₸ тәуекелі төмен құралға. Осы мерзімде өзің салатын ақша: 2 400 000 ₸ (табыс та, шығын да қосылмаған).");
  await a.locator("[name=yrs]").fill("3");
  await expect(a.locator("[data-r] .is-no")).toHaveCount(1);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("ao17:stocks")).iplan.ok)).toBe(false);
  await a.locator("[name=yrs]").fill("300");   // шектен тыс сан белгіленеді, жоспарда жазылған күйі тұрады
  await expect(a.locator("[name=yrs]")).toHaveAttribute("aria-invalid", "true");
  await a.locator("[name=yrs]").fill("10");
  await a.locator("[name=rev]").fill("Кейде");
  await expect(a.locator("[data-r] .is-no")).toHaveText(/қарау уақыты нақты.*Ауыстыр: кейде/);
});

test("Акциялар: «Сынап көр» дұрыс жолды қабылдайды, жақын қатені қабылдамайды; бүлінген жазба құралды тоқтатпайды", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page), a = page.locator(".mk-app[data-tool]"), li = page.locator(".mk-try li");
  const at = async (id, junk) => { await page.goto(`academy/stocks/${id}.html`); await page.evaluate((j) => { localStorage.clear(); if (j) localStorage.setItem("ao17:stocks", j); }, junk || ""); await page.reload(); };
  const set = async (o) => { for (const k in o) await a.locator(`[name=${k}]`).fill(String(o[k])); await a.locator(`[name=${Object.keys(o).pop()}]`).dispatchEvent("change"); };
  for (const [id, n, no, yes] of [
    ["s03", 2, { d0: 2, d1: 2, d2: 2, d3: 2, d4: "2,3", c0: 100, c1: 100, c2: 100, c3: 100, c4: 100 }, { d0: 7 }],
    ["s08", 0, { n: 3 }, { n: 4 }],
    ["s10", 1, { fall: "Нарық 20 пайыз түссе, ештеңе сатпаймын" }, { fall: "Үш ай ештеңе сатпаймын" }],
    ["s10", 1, { fall: "Біраз күтемін, мүмкін 3 ай" }, { fall: "30 күннен кейін ғана шешім қабылдаймын" }],
    ["s10", 0, { mon: 1000, yrs: 100 }, { mon: "5 000", yrs: 17 }],
  ]) {
    await at(id);
    await set(no);
    await page.waitForTimeout(150);
    await expect(li.nth(n), `${id}: ${JSON.stringify(no)}`).not.toHaveClass(/is-ok/);
    await set(yes);
    await expect(li.nth(n), `${id}: ${JSON.stringify(yes)}`).toHaveClass(/is-ok/);
  }
  for (const [id, k] of [["s08", "basket"], ["s06", "div"], ["s02", "market"]]) for (const j of ['"x"', "5", '{"ans":[{},9],"v":{},"n":[1],"tried":"x"}']) {
    await at(id, `{"${k}":${j}}`);
    await expect(a.locator("[data-s]")).toHaveText(/\S/);
    await expect(a).not.toContainText(/object|NaN|undefined/);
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
