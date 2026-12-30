// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// AO17 Бизнес мектебі (tools/academy/business.py, assets/js/business.js; қозғалтқыш - skillacad.py мен career.js): академия беті және 12 сабақ.
// Тексереміз: беттер мен сілтемелер, JSON-LD Course, сандар беттің өз тізімінен; прогресс «ao17:business» кілтінде және Мансап академиясының
// кілтіне тимейді; 12 құралдың әрқайсысы нақты сан береді; «Іске қосуға дайын пакет» құралдардың дерегінен белгіленеді;
// каталог, мәзір, футер, бағдарламалар беті; 360px және axe.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { blockFonts, collectErrors } = require("../support/helpers");

const ROOT = path.resolve(__dirname, "../..");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const IDS = Array.from({ length: 12 }, (_, i) => `b${String(i + 1).padStart(2, "0")}`);
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const store = (page, k = "ao17:business") => page.evaluate((key) => JSON.parse(localStorage.getItem(key) || "{}"), k);

test("мектеп беті мен 12 сабақ: сілтемелер бар файлға апарады, әр сабақта 4 сұрақ пен бір құрал, JSON-LD Course", () => {
  let quiz = 0;
  const tools = [];
  for (const f of ["index", ...IDS].map((x) => `academy/business/${x}.html`)) {
    const html = read(f), main = html.slice(html.indexOf("<article"), html.indexOf("</article>"));
    expect(html, f).not.toMatch(/INSIDE TECH|Ұстаз/);
    expect(main, f).toContain('data-mk-key="ao17:business"');
    for (const [, h] of main.matchAll(/href="([^"]+)"/g)) {
      if (/^(https?:|mailto:)/.test(h)) continue;
      if (h.startsWith("#")) { expect(main.includes(`id="${h.slice(1)}"`), `${f} ${h}`).toBe(true); continue; }
      expect(fs.existsSync(path.join(ROOT, "academy/business", h.split("#")[0].split("?")[0])), `${f} ${h}`).toBe(true);
    }
    // құралдар файлы қозғалтқыштан бұрын жүктеледі
    expect(html.indexOf("assets/js/business.js"), f).toBeGreaterThan(0);
    expect(html.indexOf("assets/js/business.js"), f).toBeLessThan(html.indexOf("assets/js/career.js"));
    if (f.endsWith("index.html")) continue;
    const qs = [...main.matchAll(/<fieldset class="mk-q" data-a="(\d)">/g)];
    expect(qs.length, f).toBe(4);
    quiz += qs.length;
    tools.push(main.match(/data-tool="([a-z]+)"/)[1]);
    expect(main.match(/data-ck="/g).length, f).toBe(3);
  }
  expect(tools).toEqual(["problem", "cust", "vp", "canvas", "price", "unit", "mvp", "funnel", "channels", "runway", "pitch", "equity"]);
  const idx = read("academy/business/index.html");
  expect([...idx.matchAll(/data-mk-lid="(b\d\d)"/g)].map((m) => m[1])).toEqual(IDS);
  expect(idx).toContain(`<li><b>${IDS.length}</b><span>сабақ</span></li><li><b>${quiz}</b><span>тест сұрағы</span></li><li><b>${tools.length}</b><span>интерактив құрал</span></li>`);
  expect(idx.match(/data-pack="/g).length).toBe(6);
  const ld = [...idx.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])).find((x) => x["@type"] === "Course");
  expect(ld.name).toBe("AO17 Бизнес мектебі");
  expect(ld.inLanguage).toBe("kk");
  expect(ld.isAccessibleForFree).toBe(true);
});

test("прогресс «ao17:business» кілтінде: тест пен тізім, мектеп бетінде есеп; Мансап академиясының прогресіне тимейді", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("academy/business/b01.html");
  const qs = page.locator(".mk-q");
  const ans = await qs.evaluateAll((fs) => fs.map((f) => f.getAttribute("data-a")));
  await qs.nth(0).locator(`input:not([value="${ans[0]}"])`).first().check();
  await page.getByRole("button", { name: "Тексеру", exact: true }).click();
  await expect(page.locator("[data-mk-qres]")).toHaveText("Жауапсыз сұрақ: 3. Бәріне жауап берсең, бірге тексереміз.");
  for (let i = 0; i < 4; i++) await qs.nth(i).locator(`input[value="${ans[i]}"]`).check();
  await page.getByRole("button", { name: "Тексеру", exact: true }).click();
  await expect(page.locator("[data-mk-qres]")).toHaveText("4 / 4 дұрыс. Сабақ аяқталды ✓");
  await page.goto("academy/business/b02.html");
  await page.locator(".mk-cl input").first().check();
  await page.goto("academy/business/index.html");
  await expect(page.locator("[data-mk-prog]")).toHaveText("Сенің прогресің: 1 / 12 сабақ аяқталды, 1 басталды.");
  await expect(page.locator('[data-mk-lid="b01"]')).toHaveClass(/is-done/);
  await expect(page.locator('[data-mk-lid="b02"]')).toHaveClass(/is-started/);
  await expect(page.locator("[data-mk-pack]")).toHaveText("0 / 6 дайын");
  expect(Object.keys(await store(page, "ao17:career"))).toEqual([]);
  await page.goto("academy/career/index.html");
  await expect(page.locator("[data-mk-prog]")).not.toContainText("1 / 12 сабақ аяқталды");
  expect(errors).toEqual([]);
});

test("құралдар 1-6: мәселе, сұхбат журналы, құндылық, Lean Canvas, баға, бірлік экономикасы", async ({ page }) => {
  const errors = collectErrors(page);
  // 1. мәселе: «барлығы» мен шешім сөзі әлсіз, нақты сипаттама 5 / 5
  await page.goto("academy/business/b01.html");
  let a = page.locator(".mk-app");
  await a.locator("[name=who]").fill("барлығы");
  await a.locator("[name=pain]").fill("оларға мобильді қосымша керек");
  await expect(a.locator("[data-s] b")).toHaveText("0 / 5");
  await expect(a.locator("[data-r] li").nth(2)).toContainText("шешім сөзі");
  // «Мысалды толтыру» тек бос пішінде көрінеді; сабақтың мысалы пакетке есептелмейді
  await expect(a.locator("[data-ex]")).toBeHidden();
  await a.locator("[name=when]").fill("айына бір рет");
  await expect(a.locator("[data-r] li").nth(1)).toHaveClass("is-ok");
  await a.locator("[name=when]").fill("жылына бір рет");
  await expect(a.locator("[data-r] li").nth(1)).toHaveClass("is-no");
  for (const k of ["who", "when", "pain"]) await a.locator(`[name=${k}]`).fill("");
  await a.getByRole("button", { name: "Мысалды толтыру" }).click();
  await expect(a.locator("[data-s]")).toHaveText("5 / 5 Бұл - сабақтың мысалы. Оны өз мәселеңмен ауыстыр. Сөйлемде 25 сөз.");
  await expect(a.locator("[data-o]")).toHaveText("Асханаға баратын оқушылар күн сайын үлкен үзілісте кезекте 10-15 минут тұрады, сондықтан көбі тамақсыз сабаққа қайтады. Бұл оларға түскі ас пен үзілістегі 10-15 минут тұрады.");
  const packed = (k) => page.evaluate((x) => window.AO17SkillPack[x](JSON.parse(localStorage.getItem("ao17:business") || "{}")), k);
  expect(await packed("problem")).toBe(false);
  await a.locator("[name=who]").fill("үлкен үзілісте асханаға баратын оқушылар");
  await a.locator("[name=when]").fill("күн сайын");
  await a.locator("[name=pain]").fill("кезекте 15 минут тұрады");
  await a.locator("[name=now]").fill("тамақсыз сабаққа қайтады");
  await a.locator("[name=cost]").fill("15 минут пен түскі ас");
  await expect(a.locator("[data-s] b")).toHaveText("5 / 5");
  await expect(a.locator("[data-o]")).toHaveText("Үлкен үзілісте асханаға баратын оқушылар күн сайын кезекте 15 минут тұрады, сондықтан тамақсыз сабаққа қайтады. Бұл оларға 15 минут пен түскі ас тұрады.");
  await a.locator("[name=when]").fill("Күн сайын");   // телефон әр өрісті бас әріптен бастайды: сөйлемнің ортасында кіші әріп
  await expect(a.locator("[data-o]")).toContainText("оқушылар күн сайын кезекте");
  expect((await store(page)).problem.score).toBe(5);
  expect(await packed("problem")).toBe(true);

  // 2. сценарий клиентке бейімделеді; журнал: 10 сұхбат, орташа ауырлық, өшіру
  await page.goto("academy/business/b02.html");
  a = page.locator(".mk-app");
  await a.locator("[name=seg]").fill("ата-ана");
  await expect(a.locator("[data-q] .is-no")).toHaveCount(3);   // әдепкі «Мұндай қосымша керек пе?» - жаман сұрақ
  await expect(a.locator("[data-sc] li")).toHaveCount(9);
  await expect(a.locator("[data-sc]")).toContainText("ата-ана");
  await expect(a.locator("[data-sc]")).not.toContainText("{seg}");
  for (let i = 0; i < 10; i++) {
    await a.locator("[data-add] [name=who]").fill(`Оқушы ${i + 1}`);
    await a.locator("[data-add] [name=pain]").selectOption(i < 4 ? "5" : "2");
    await a.getByRole("button", { name: "Қосу" }).click();
  }
  await expect(a.locator("[data-sum]")).toHaveText("10 сұхбат · орташа ауырлық 3,2 · ауыр деп бағалағандар (4-5): 4 (40%) · Он сұхбат бар ✓");
  await a.getByRole("button", { name: "Оқушы 10: өшіру" }).click();
  await expect(a.locator("[data-sum]")).toContainText("9 сұхбат");
  await a.locator("[data-add] [name=who]").fill("Оқушы 10");
  await a.getByRole("button", { name: "Қосу" }).click();
  expect((await store(page)).cust.length).toBe(10);

  // 3. позициялау сөйлемі
  await page.goto("academy/business/b03.html");
  a = page.locator(".mk-app");
  await expect(a.locator("[data-o]")).toHaveText("[...] үшін [...] - [...], ол [...] мүмкіндігін береді. Балама - [...]; айырмашылығымыз: [...].");
  for (const [k, v] of [["seg", "үзілісте кезекте тұратын оқушылар"], ["product", "Асхана-бот"], ["cat", "алдын ала тапсырыс сервисі"], ["benefit", "тамақты кезексіз алу"], ["alt", "кезекте тұру"], ["diff", "тамақ дайын тұрады"]]) await a.locator(`[name=${k}]`).fill(v);
  await expect(a.locator("[data-o]")).toHaveText("Үзілісте кезекте тұратын оқушылар үшін Асхана-бот - алдын ала тапсырыс сервисі, ол тамақты кезексіз алу мүмкіндігін береді. Балама - кезекте тұру; айырмашылығымыз: тамақ дайын тұрады.");
  await expect(a.locator("[data-t]")).toContainText("Кемінде үш ауыртпалық");

  // 4. Lean Canvas: 9 ұяшық, ең қауіпті болжам белгіленеді
  await page.goto("academy/business/b04.html");
  a = page.locator(".mk-app");
  await expect(a.locator(".mk-cvf textarea")).toHaveCount(9);
  await expect(a.locator(".mk-canvas .mk-cv-c")).toHaveCount(9);
  for (let i = 0; i < 8; i++) await a.locator(".mk-cvf textarea").nth(i).fill(`Ұяшықтың мәтіні ${i}`);
  await expect(a.locator("[data-s]")).toContainText("8 / 9");
  await a.locator(".mk-cvf textarea").nth(8).fill("Асханамен келісім");
  await a.locator("[name=risk]").selectOption("revenue");
  await expect(a.locator("[data-s]")).toHaveText("9 / 9 ұяшық толтырылды.");
  await expect(a.locator(".mk-cv-c.is-risk")).toHaveClass(/c-revenue/);
  expect((await store(page)).canvas.filled).toBe(9);

  // 5. баға: маржа, өзіндік құннан төмен баға - ескерту
  await page.goto("academy/business/b05.html");
  a = page.locator(".mk-app");
  await a.locator("[name=cost]").fill("6000"); await a.locator("[name=alt]").fill("0"); await a.locator("[name=value]").fill("30000"); await a.locator("[name=price]").fill("15000");
  await expect(a.locator("[data-m]")).toHaveText("Маржа 60% · пайдадан алатын үлесің 50%");
  await a.locator("[name=price]").fill("5000");
  await expect(a.locator("[data-t]")).toContainText("өзіндік құннан төмен");

  // 6. бірлік экономикасы: сабақтағы мысалдың сандары
  await page.goto("academy/business/b06.html");
  a = page.locator(".mk-app");
  await expect(a.locator("[data-k] b")).toHaveText([/^9\s000\s₸$/, "25 ай", /^225\s000\s₸$/, "6,25", "4 ай"]);   // сабақтың мысалы бірден тұрады
  await a.locator("[name=churn]").fill("0");
  await expect(a.locator("[data-n]")).toContainText("Кету үлесі 0% болса");
  await a.locator("[name=churn]").fill("400");
  await expect(a.locator("[data-w]")).toHaveText("«Айлық кету үлесі, %»: 0 - 100 аралығында жаз, есепке 100 алынды.");
  await a.locator("[name=arpu]").fill("15000"); await a.locator("[name=gm]").fill("80"); await a.locator("[name=churn]").fill("4"); await a.locator("[name=cac]").fill("36000");
  const kp = a.locator("[data-k] p");
  await expect(kp.nth(0)).toContainText(/12\s000\s₸/);
  await expect(kp.nth(1)).toContainText("25 ай");
  await expect(kp.nth(2)).toContainText(/300\s000\s₸/);
  await expect(kp.nth(3)).toContainText("8,33");
  await expect(kp.nth(4)).toContainText("3 ай");
  await a.locator("[name=cac]").fill("400000");
  await expect(a.locator("[data-n]")).toContainText("әр жаңа клиент шығын әкеледі");
  expect(errors).toEqual([]);
});

test("құралдар 7-12: MVP, воронка, арналар, қаржы жоспары, питч, үлес; пакет 6 / 6", async ({ page }) => {
  const errors = collectErrors(page);
  // 7. MVP: Must сағаттары апталарға бөлінеді; Must көп болса ескерту
  await page.goto("academy/business/b07.html");
  let a = page.locator(".mk-app");
  await expect(a.locator("[data-m]")).toHaveText("MVP: 3 мүмкіндік, 26 сағ ≈ 2 апта");
  await a.locator(".mk-task").nth(3).locator("[data-fc]").selectOption("Must");
  await a.locator(".mk-task").nth(4).locator("[data-fc]").selectOption("Must");
  await expect(a.locator("[data-t]")).toContainText("Must тізімі жартысынан көп");

  // 8. воронка: тар жер
  await page.goto("academy/business/b08.html");
  a = page.locator(".mk-app");
  await expect(a.locator(".mk-fun li.is-worst")).toContainText("Бірінші тапсырыс");
  await expect(a.locator("[data-n]")).toHaveText(/^Тар жер - «Бірінші тапсырыс» \(25%\)\. Жалпы конверсия: 12,2%\./);
  await a.locator("[data-sc]").nth(3).fill("0");
  await expect(a.locator("[data-n]")).toHaveText("Тар жер - «Қайта тапсырыс»: бұл кезеңге ешкім жетпеді. Алдымен осы жерді түзет.");
  await a.locator("[data-sc]").nth(3).fill("31");
  await expect(a.locator("[data-w]")).toContainText("«Қайта тапсырыс» кезеңінде алдыңғысынан көп адам тұр.");
  await a.locator("[data-sc]").nth(3).fill("22");
  await a.locator("[data-sc]").nth(2).fill("100");
  await expect(a.locator(".mk-fun li.is-worst")).toContainText("Қайта тапсырыс");

  // 9. арналар: ICE бойынша бірінші арна 30 күндік жоспарды бастайды
  await page.goto("academy/business/b09.html");
  a = page.locator(".mk-app");
  await expect(a.locator("[data-top]")).toHaveText("Алғашқы екеуі: «Мектеп не университет чаты» (8) және «Серіктес ұйыммен кездесу» (7).");   // сабақтың мысалындай
  const last = a.locator("tbody tr").last();
  const name = await last.locator("[data-n]").inputValue();
  for (const k of ["i", "c", "e"]) await last.locator(`[data-${k}]`).fill("9");
  await expect(last.locator("[data-ice]")).toHaveText("9,0");
  await expect(a.locator("[data-o] li").first()).toContainText(`«${name}»`);

  // 10. қаржы жоспары: 24 ай, шығынсыздық айы, runway; шығын көп болса - ескерту
  await page.goto("academy/business/b10.html");
  a = page.locator(".mk-app");
  await a.locator("[name=cash]").fill("400000"); await a.locator("[name=rev]").fill("30000"); await a.locator("[name=g]").fill("15");
  await expect(a.locator("[data-k] p").nth(0)).toContainText(/45\s000\s₸/);
  await expect(a.locator("[data-k] p").nth(3)).toContainText("4-ай");
  await expect(a.locator("[data-t] tr")).toHaveCount(24);
  await a.locator("[name=cash]").fill("50000"); await a.locator("[name=g]").fill("0");
  await expect(a.locator("[data-k] p").nth(2)).toContainText("3 ай");
  await expect(a.locator("[data-sc]")).toContainText("Runway 6 айдан аз");
  await expect(a.locator("[data-t] tr.is-neg").first()).toBeAttached();
  await a.locator("[name=cash]").fill("400000"); await a.locator("[name=g]").fill("-10");
  await expect(a.locator("[data-sc] li").first()).toContainText("Сақ (өсу −15%)");   // табыс азайса да, сақ нұсқа негізгіден нашар
  await a.locator("[name=g]").fill("15");
  await expect(a.locator("[data-n]")).toHaveText(/^Ақша жетеді\. Ең аз қалдық 3-айда: 369\s175\s₸\./);
  const run = () => page.evaluate(() => window.AO17SkillPack.runway(JSON.parse(localStorage.getItem("ao17:business"))));
  expect(await run()).toBe(false);   // сабақтың мысалы
  await a.locator("[name=cash]").fill("500 000");
  expect(await run()).toBe(true);
  const sim = await page.evaluate(() => window.AO17Business.simulate(100, 50, 0, 0, 3));
  expect(sim.runway).toBe(2);
  expect(sim.be).toBeNull();

  // 11. питч: 10 слайд, уақыт 130 сөз/мин
  await page.goto("academy/business/b11.html");
  a = page.locator(".mk-app");
  const ta = a.locator("textarea");
  await expect(ta).toHaveCount(10);
  for (let i = 0; i < 10; i++) await ta.nth(i).fill("бір екі үш төрт бес алты жеті сегіз тоғыз он жүз мың миллион");
  await expect(a.locator("[data-s]")).toContainText("10 / 10 слайд толтырылды · 130 сөз ≈ 1 мин 0 с.");
  await expect(a.locator("[data-s]")).toContainText("«Нәтиже» слайдында сан жоқ.");
  await ta.nth(6).fill("Екі аптада 120 тапсырыс, 40 тұрақты қолданушы");
  await expect(a.locator("[data-s]")).not.toContainText("сан жоқ");
  await expect(a.locator("[data-o]")).toHaveText(/^1\. Мәселе/);

  // 12. үлес: пайыздардың қосындысы 100, ақша салған адамның үлесі өседі
  await page.goto("academy/business/b12.html");
  a = page.locator(".mk-app");
  const pcts = async () => (await a.locator("tbody [data-p]").allInnerTexts()).map((x) => parseFloat(x.replace(",", ".")));
  let p = await pcts();
  expect(Math.abs(p.reduce((s, x) => s + x, 0) - 100)).toBeLessThan(0.3);
  expect(p[0]).toBe(p[2]);
  await a.locator("tbody tr").nth(1).locator("[data-m]").fill("100000");
  await expect(a.locator("tbody [data-p]").nth(1)).not.toHaveText(`${p[1]}%`.replace(".", ","));
  p = await pcts();
  expect(p[1]).toBeGreaterThan(p[0]);
  await expect(a.locator("[data-top]")).toContainText("Ең үлкен үлес: Дәулет");

  // пакет: осы тестте қаржы жоспары мен питч жасалды, қалған төрт тармақ әлі жоқ
  await page.goto("academy/business/index.html");
  await expect(page.locator("[data-mk-pack]")).toHaveText("2 / 6 дайын");
  await expect(page.locator('[data-pack="runway"]')).toHaveClass(/is-done/);
  await expect(page.locator('[data-pack="unit"]')).not.toHaveClass(/is-done/);
  // қалған тармақтардың дерегі: пакет толады
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem("ao17:business") || "{}");
    Object.assign(s, { problem: { score: 5 }, cust: Array.from({ length: 10 }, (_, i) => ({ who: `К${i}`, pain: 4, quote: "", d: "2026-12-01" })), canvas: { filled: 9 }, unit: { ltv: 300000, cac: "36000" } });
    localStorage.setItem("ao17:business", JSON.stringify(s));
  });
  await page.reload();
  await expect(page.locator("[data-mk-pack]")).toHaveText("6 / 6 дайын: жобаны көрсетуге болады ✓");
  await expect(page.locator('[data-pack="unit"]')).toHaveClass(/is-done/);
  // бұзылған дерек: бет құламайды
  await page.evaluate(() => localStorage.setItem("ao17:business", "{oops"));
  await page.reload();
  await expect(page.locator("[data-mk-pack]")).toHaveText("0 / 6 дайын");
  expect(errors).toEqual([]);
});

test("құралдар: бұзылған дерек құралды құлатпайды; сынақ сан теріп жатқанда кездейсоқ шешілмейді", async ({ page }) => {
  const errors = collectErrors(page), done = page.locator(".mk-try li.is-ok");
  await page.goto("academy/business/b01.html");
  await page.evaluate(() => localStorage.setItem("ao17:business", JSON.stringify({ problem: 5, cust: [null, { who: null }], custScript: "x", vp: 7, canvas: true, price: "x", unit: { cac: {} }, mvp: { rows: "x" }, funnel: { st: [null, 1] },
    channels: { rows: 3 }, runway: { cash: {}, costs: [null, ["a", {}]] }, pitch: 1, equity: { rows: [5, null] }, tries: 5 })));
  for (const id of IDS) {
    await page.goto(`academy/business/${id}.html`);
    const a = page.locator(".mk-app").first();
    await expect(a.locator(".mk-nojs"), id).toHaveCount(0);
    await expect(page.locator(".mk-try li"), id).toHaveCount(3);
    expect(await a.innerText(), id).not.toMatch(/NaN|undefined|\[object/);
  }
  await page.evaluate(() => localStorage.clear());
  // «50000»-ның алғашқы «5»-і өтелу мерзімін бір сәтке қысқартады: бұл шешім емес
  await page.goto("academy/business/b06.html");
  const cac = page.locator("[name=cac]");
  await cac.fill("");
  await cac.pressSequentially("50000", { delay: 60 });
  await page.waitForTimeout(1100);
  await expect(done).toHaveCount(0);
  await cac.fill("27000");
  await expect(done).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("басты бет, мәзір, футер және бағдарламалар беті Бизнес мектебіне апарады", async ({ page }) => {
  // академия карталары каталогта: «Платформа туралы» оларды қайталамайды
  await page.goto("academies.html");
  const card = page.locator('#acat-prof a.acat-card[data-id="business"]');
  await expect(card).toHaveAttribute("href", "academy/business/index.html");
  await expect(card.locator(".acat-name")).toHaveText("Бизнес мектебі");
  await expect(card.locator(".acat-facts")).toHaveText(/^12\s+сабақ\s*12\s+құрал/);
  await expect(page.locator("#acat-prof a.acat-card")).toHaveCount(4);   // Мансап, Бизнес мектебі, Әлемдік нарық, Дизайн
  // академияның тура сілтемесі енді футерде емес, басты беттің академиялар тізімінде
  expect(await (await page.request.get("index.html")).text()).toMatch(/<a class="hw-ac" href="academy\/business\/index\.html"[^\n]*<span class="hw-an">Бизнес мектебі<\/span>/);
  await page.click(".course-pill");
  await expect(page.locator('.course-menu .cm-prof .cm-ac[href$="academy/business/index.html"]')).toContainText("Бизнес мектебі");
  await page.goto("programs.html");
  const sec = page.locator(".sch-grid section", { has: page.locator("h3", { hasText: "Бизнес мектебі" }) });
  await expect(sec.locator('a[href="academy/business/index.html"]')).toHaveCount(1);
  await expect(page.locator('select[name="program"] option', { hasText: "Бизнес мектебі" })).toHaveCount(1);
  await expect(page.locator('select[name="program"] option', { hasText: "бизнес және стартап" })).toHaveCount(0);
});

test("360px: мектеп беті мен сабақтар көлденең жылжымайды; axe таза", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, reducedMotion: "reduce" });
  await blockFonts(ctx);
  const page = await ctx.newPage();
  for (const id of ["index", ...IDS]) {
    await page.goto(`academy/business/${id}.html`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), id).toBe(true);
  }
  for (const id of ["index", "b02", "b04", "b10", "b12"]) {
    await page.goto(`academy/business/${id}.html`);
    if (id === "b10") await page.locator(".mk-det summary").click();
    await page.addScriptTag({ content: AXE });
    const v = await page.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
      .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
    expect(v, id).toEqual([]);
  }
  await ctx.close();
});
