// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// AO17 Қаржылық сауаттылық академиясы (tools/academy/finance.py, assets/js/finance.js; қозғалтқыш - skillacad.py мен career.js): академия беті және 12 сабақ.
// Тексереміз: беттер мен сілтемелер, JSON-LD Course; формулалар (аннуитет, сараланған төлем, тиімді мөлшерлеме, Фишер, күрделі пайыз, тұқымды модель);
// 12 құрал нақты нәтиже береді (мақсат, бюджет 50/30/20, ағып кететін ақша, жастық, күрделі пайыз, инфляция, несие кестесі, екі ұсыныс, алаяқтық,
// портфель, жалақы парағы, жоспар); «Жеке қаржы жоспары» пакеті; басты бет, мәзір, футер, бағдарламалар беті; 360px және axe.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { blockFonts, collectErrors } = require("../support/helpers");

const ROOT = path.resolve(__dirname, "../..");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const IDS = Array.from({ length: 12 }, (_, i) => `f${String(i + 1).padStart(2, "0")}`);
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const store = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("ao17:finance") || "{}"));
// Intl ru-RU мыңдықты бос орынмен бөледі: «56 736 ₸» сияқты жолды кез келген бос орынмен салыстырамыз
const tg = (s) => new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s"));

test("академия беті мен 12 сабақ: сілтемелер бар файлға апарады, әр сабақта 4 сұрақ пен бір құрал, JSON-LD Course", () => {
  let quiz = 0;
  const tools = [];
  for (const f of ["index", ...IDS].map((x) => `academy/finance/${x}.html`)) {
    const html = read(f), main = html.slice(html.indexOf("<article"), html.indexOf("</article>"));
    expect(html, f).not.toMatch(/INSIDE TECH|Ұстаз/);
    expect(main, f).toContain('data-mk-key="ao17:finance"');
    for (const [, h] of main.matchAll(/href="([^"]+)"/g)) {
      if (/^(https?:|mailto:)/.test(h)) continue;
      if (h.startsWith("#")) { expect(main.includes(`id="${h.slice(1)}"`), `${f} ${h}`).toBe(true); continue; }
      expect(fs.existsSync(path.join(ROOT, "academy/finance", h.split("#")[0].split("?")[0])), `${f} ${h}`).toBe(true);
    }
    expect(html.indexOf("assets/js/finance.js"), f).toBeGreaterThan(0);
    expect(html.indexOf("assets/js/finance.js"), f).toBeLessThan(html.indexOf("assets/js/career.js"));
    expect(html, f).toContain("assets/css/finance.css");
    if (f.endsWith("index.html")) continue;
    const qs = [...main.matchAll(/<fieldset class="mk-q" data-a="(\d)">/g)];
    expect(qs.length, f).toBe(4);
    quiz += qs.length;
    tools.push(main.match(/data-tool="([a-z0-9]+)"/)[1]);
    expect(main.match(/data-ck="/g).length, f).toBe(3);
  }
  expect(tools).toEqual(["goal", "budget", "leak", "cushion", "compound", "inflation", "loan", "apr", "scam", "risk", "payslip", "plan"]);
  const idx = read("academy/finance/index.html");
  expect([...idx.matchAll(/data-mk-lid="(f\d\d)"/g)].map((m) => m[1])).toEqual(IDS);
  expect(idx).toContain(`<li><b>${IDS.length}</b><span>сабақ</span></li><li><b>${quiz}</b><span>тест сұрағы</span></li><li><b>${tools.length}</b><span>интерактив құрал</span></li>`);
  expect(idx.match(/data-pack="/g).length).toBe(6);
  const ld = [...idx.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])).find((x) => x["@type"] === "Course");
  expect(ld.name).toBe("AO17 Қаржылық сауаттылық академиясы");
  expect(ld.alternateName).toBe("Financial Literacy Academy");
});

test("формулалар: аннуитет, сараланған төлем, тиімді мөлшерлеме, Фишер, күрделі пайыз, тұқымды модель", async ({ page }) => {
  await page.goto("academy/finance/f07.html");
  const r = await page.evaluate(() => {
    const F = window.AO17Finance, sum = (x) => x.reduce((s, q) => s + q.pay, 0);
    const a = F.schedule(600000, 0.24, 12, "ann"), d = F.schedule(600000, 0.24, 12, "diff");
    const pay = F.annuity(600000, 0.18, 12) + 1500;
    const m1 = F.simulate([0, 0, 1], [["dep", "", 0.1, 0], ["bond", "", 0.11, 0.05], ["stock", "", 0.14, 0.22]], 10, 100000, 1000, 2026);
    const m2 = F.simulate([0, 0, 1], [["dep", "", 0.1, 0], ["bond", "", 0.11, 0.05], ["stock", "", 0.14, 0.22]], 10, 100000, 1000, 2026);
    const dep = F.simulate([1, 0, 0], [["dep", "", 0.1, 0], ["bond", "", 0.11, 0.05], ["stock", "", 0.14, 0.22]], 10, 100000, 200, 7);
    return {
      ann: F.annuity(600000, 0.24, 12), zero: F.annuity(120000, 0, 12), overA: sum(a) - 600000, overD: sum(d) - 600000, d1: d[0].pay, d12: d[11].pay, rest: a[11].rest,
      earA: F.ear(600000, Array(12).fill(F.annuity(600000, 0.22, 12))), earB: F.ear(570000, Array(12).fill(pay)), earFree: F.ear(100, [50, 50]),
      fisher: F.fisher(0.12, 0.09), grow: F.grow(100000, 10000, 0.1, 10, 12).pop().bal, growY: F.grow(1000, 0, 0.1, 1, 1).pop().bal,
      simple: F.simple(1000, 0, 0.1, 2), same: m1.med === m2.med && m1.p10 === m2.p10, order: m1.p10 < m1.med && m1.med < m1.p90, loss: m1.loss,
      dep: [dep.p10, dep.p90],
    };
  });
  expect(r.ann).toBeCloseTo(56735.8, 0);
  expect(r.zero).toBe(10000);
  expect(r.overA).toBeCloseTo(80829.1, 0);
  expect(r.overD).toBeCloseTo(78000, 6);
  expect(r.d1).toBeCloseTo(62000, 6);
  expect(r.d12).toBeCloseTo(51000, 6);
  expect(r.rest).toBeCloseTo(0, 6);
  expect(r.earA).toBeCloseTo(Math.pow(1 + 0.22 / 12, 12) - 1, 6);   // комиссиясыз: тиімді = (1 + r/12)^12 - 1
  expect(r.earB).toBeCloseTo(0.3894, 3);
  expect(r.earFree).toBe(0);
  expect(r.fisher).toBeCloseTo(0.0275, 4);
  expect(r.grow).toBeCloseTo(2319154, -1);
  expect(r.growY).toBeCloseTo(1100, 6);
  expect(r.simple).toBeCloseTo(1200, 6);
  expect(r.same).toBe(true);
  expect(r.order).toBe(true);
  expect(r.loss).toBeGreaterThan(0);
  expect(r.dep[0]).toBeCloseTo(r.dep[1], 6);   // депозитте ауытқу жоқ: нәтиже біреу
});

test("құралдар 1-6: мақсат, бюджет, ағып кететін ақша, жастық, күрделі пайыз, инфляция", async ({ page }) => {
  const errors = collectErrors(page);
  // 1. мақсат: бос - бағасы мен мерзімі сұралады; Ержанның мысалы - айына 30 000, табыстың 25%-ы
  await page.goto("academy/finance/f01.html");
  let a = page.locator(".mk-app");
  await expect(a.locator("[data-s]")).toHaveText("Бағасы мен мерзімін жаз.");
  await a.getByRole("button", { name: "Ержанның мысалы" }).click();
  await expect(a.locator("[data-s]")).toHaveText(tg("Айына: 30 000 ₸"));
  await expect(a.locator("[data-st]")).toContainText("25%");
  await expect(a.locator("[data-r] .is-no")).toHaveCount(0);
  expect((await store(page)).goal).toMatchObject({ monthly: 30000, share: 0.25, ok: true });
  await a.locator("[name=months]").fill("2");
  await expect(a.locator("[data-r] .is-no")).toContainText("Жарна табыстың 50%-ынан аспайды");
  expect((await store(page)).goal.ok).toBe(false);

  // 2. бюджет: мысал - 8 жол, қалдық 0, жинақ 30%; жол жойылса - тапшылық жоқ, қалдық өседі
  await page.goto("academy/finance/f02.html");
  a = page.locator(".mk-app");
  await expect(a.locator("[data-s]")).toHaveText("Кірісіңді жаз.");
  await a.getByRole("button", { name: "Ержанның мысалы" }).click();
  await expect(a.locator("[data-b] tr")).toHaveCount(8);
  await expect(a.locator("[data-s]")).toHaveText(tg("Қалдық: 0 ₸"));
  await expect(a.locator("[data-o] li").nth(2)).toContainText("30%");
  await expect(a.locator("[data-r] .is-no")).toHaveCount(0);
  expect((await store(page)).budget).toMatchObject({ income: 120000, need: 54000, want: 30000, save: 36000, ok: true });
  await a.locator("[name=income]").fill("100000");
  await expect(a.locator("[data-s]")).toHaveText(tg("Тапшылық: 20 000 ₸"));
  expect((await store(page)).budget.ok).toBe(false);
  await a.getByRole("button", { name: "5-жолды жою" }).click();
  await expect(a.locator("[data-b] tr")).toHaveCount(7);
  await expect(a.locator("[data-s]")).toHaveText(tg("Қалдық: 4 000 ₸"));
  expect((await store(page)).budget.ok).toBe(true);

  // 3. ағып кететін ақша: үш шығын - айына 21 700, жылына 260 400; ең үлкені - сусын
  await page.goto("academy/finance/f03.html");
  a = page.locator(".mk-app");
  await a.locator("[name=d]").fill("Сусын, 600, 20\nЖеткізу, 900, 8\nВидео жазылым, 2500, 1\nбос жол");
  await expect(a.locator("[data-s]")).toHaveText(tg("Жылына: 260 400 ₸"));
  await expect(a.locator("[data-t] tr")).toHaveCount(4);
  await expect(a.locator("[data-r] .is-ok").nth(1)).toContainText(tg("Ең үлкені: Сусын (жылына 144 000 ₸)"));
  expect((await store(page)).leak).toMatchObject({ month: 21700, year: 260400 });

  // 4. жастық: бюджеттен қажеттілік (54 000) × 3 ай; айына 7 000 - 22 ай, ok
  await page.goto("academy/finance/f04.html");
  a = page.locator(".mk-app");
  await a.getByRole("button", { name: "Бюджеттен алу (қажеттілік себеті)" }).click();
  await expect(a.locator("[name=need]")).toHaveValue("54000");
  await expect(a.locator("[data-s]")).toHaveText(tg("Жастық: 162 000 ₸"));
  await a.locator("[name=have]").fill("12000");
  await a.locator("[name=add]").fill("5000");
  await expect(a.locator("[data-r] .is-no")).toContainText("Жинау мерзімі 24 айдан аспайды");
  await a.locator("[name=add]").fill("7000");
  await expect(a.locator("[data-st]")).toContainText("22 ай");
  await expect(a.locator("[data-r] .is-no")).toHaveCount(0);
  expect((await store(page)).cushion).toMatchObject({ target: 162000, months: 22, ok: true });

  // 5. күрделі пайыз: әдепкі 100 000 + 10 000 айына, 10%, 10 жыл; жыл сайын капиталдандыру аз береді
  await page.goto("academy/finance/f05.html");
  a = page.locator(".mk-app");
  await expect(a.locator("[name=P]")).toHaveValue("100000");
  await expect(a.locator("[data-s]")).toHaveText(tg("10 жылда: 2 319 154 ₸"));
  await expect(a.locator("[data-c] rect.fn-int")).toHaveCount(10);
  await expect(a.locator("[data-st]")).toContainText("10,47%");
  await a.locator("[name=m]").selectOption("1");
  await expect(a.locator("[data-st]")).toContainText("= 10%");
  expect((await store(page)).compound.final).toBeLessThan(2319154);
  await a.locator("[name=r]").fill("0");
  await expect(a.locator("[data-s]")).toHaveText(tg("10 жылда: 1 300 000 ₸"));
  await expect(a.locator("[data-st]")).toContainText("Мөлшерлеме 0%");

  // 6. инфляция: депозит 12%, инфляция 9% - нақты 2,75%; инфляция депозиттен жоғары - теріс
  await page.goto("academy/finance/f06.html");
  a = page.locator(".mk-app");
  await expect(a.locator("[data-s]")).toHaveText("Нақты мөлшерлеме: 2,75%");
  await expect(a.locator("[data-t] tr")).toHaveCount(5);
  await a.locator("[name=i]").fill("15");
  await expect(a.locator("[data-s]")).toHaveText("Нақты мөлшерлеме: −2,61%");
  await expect(a.locator("[data-st]")).toContainText("Нақты мөлшерлеме теріс");
  expect((await store(page)).inflation.real).toBeCloseTo(-0.0261, 4);
  expect(errors).toEqual([]);
});

test("құралдар 7-12 және «Жеке қаржы жоспары» пакеті", async ({ page }) => {
  const errors = collectErrors(page);
  // алдыңғы сабақтардың нәтижесі: мақсат (ok емес), бюджет, жастық - жалақы парағы мен жоспар оларды оқиды
  await page.goto("academy/finance/f07.html");
  await page.evaluate(() => localStorage.setItem("ao17:finance", JSON.stringify({
    goal: { name: "Оқуға арналған ноутбук", amount: "270000", months: "8", monthly: 30000, ok: false },
    budget: { income: 120000, rows: [], need: 54000, want: 30000, save: 36000, ok: true }, cushion: { target: 162000, months: 22, ok: true } })));
  // 7. несие: 600 000, 24%, 12 ай - бірінші төлемдер 56 736 мен 62 000, айырма 2 829; кесте 12 жол, сараланғанда соңғысы 51 000
  await page.reload();
  let a = page.locator(".mk-app");
  await expect(a.locator("[data-c] tr").first()).toHaveText(tg("Бірінші төлем56 736 ₸62 000 ₸"));
  await expect(a.locator("[data-c] tr").nth(3)).toHaveText(tg("Артық төлем (пайыз)80 829 ₸78 000 ₸"));
  await expect(a.locator("[data-s]")).toContainText(tg("2 829 ₸"));
  await expect(a.locator("[data-t] tr")).toHaveCount(12);
  await a.locator("[name=type]").selectOption("diff");
  await expect(a.locator("[data-t] tr").last()).toContainText(tg("51 000 ₸"));
  await a.locator("[name=S]").fill("");
  await expect(a.locator("[data-s]")).toHaveText("Несие сомасын жаз.");

  // 8. екі ұсыныс: номиналды 18% + комиссия қымбатқа түседі (38,9% мен 24,4%)
  await page.goto("academy/finance/f08.html");
  a = page.locator(".mk-app");
  await expect(a.locator("[data-s]")).toHaveText("Екі ұсыныстың сомасын, мөлшерлемесін және мерзімін жаз.");
  await a.getByRole("button", { name: "Ағасының мысалы" }).click();
  await expect(a.locator("[data-s]")).toHaveText("Арзаны: А ұсынысы (тиімді мөлшерлеме 24,4%)");
  await expect(a.locator("[data-t] tr").last()).toHaveText("Жылдық тиімді мөлшерлеме24,4%38,9%");
  await expect(a.locator("[data-r] .is-no")).toHaveCount(0);
  expect((await store(page)).apr).toMatchObject({ best: "А", ok: true });

  // 9. алаяқтық: 8 жағдай; біреуі қате - 7 / 8, түсіндірме мен белгілер шығады; хабарламада 2 жалауша
  await page.goto("academy/finance/f09.html");
  a = page.locator(".mk-app");
  await expect(a.locator(".fn-case")).toHaveCount(8);
  for (let k = 0; k < 8; k++) await a.locator(`input[name=c${k}][value="${k === 1 || k === 4 || k === 6 ? 0 : 1}"]`).check();
  await a.getByRole("button", { name: "Тексеру", exact: true }).click();
  await expect(a.locator("[data-s]")).toHaveText("7 / 8 дұрыс. Түсіндірмені оқып, қайта қара.");
  await expect(a.locator(".fn-case.is-bad")).toHaveCount(1);
  await expect(a.locator(".fn-case").first().locator(".mk-why")).toContainText("Белгілері:");
  expect((await store(page)).scam.score).toBe(7);
  await a.locator("[name=msg]").fill("Сіз 50 000 теңге ұтып алдыңыз! SMS-кодты жіберіңіз");
  await expect(a.locator("[data-ms]")).toHaveText("2 қызыл жалауша табылды: тоқта және тексер.");
  await a.locator("[name=msg]").fill("Ертең сабақ 9-да басталады");
  await expect(a.locator("[data-ms]")).toContainText("Белгілі жалауша табылмады");
  expect(JSON.stringify(await store(page))).not.toContain("сабақ 9-да");   // хабарлама сақталмайды

  // 10. портфель: аралас - медиана 282 966, шығын 0; тек акция - шашырау кең, шығын ықтималдығы бар; тек депозит - бір нәтиже
  await page.goto("academy/finance/f10.html");
  a = page.locator(".mk-app");
  await expect(a.locator("[data-s]")).toHaveText(tg("Медиана: 282 966 ₸"));
  await expect(a.locator("[data-w]")).toHaveText("Акция: 20% (қалғаны)");
  await a.getByRole("button", { name: "Тек акция" }).click();
  await expect(a.locator("[data-c] .mk-score")).toHaveText(/\(1\s000 жағдайдың ішінде: \d+\)$/);   // айнымалы санға жалғау тіркелмейді
  await expect(a.locator("[data-w]")).toHaveText("Акция: 100% (қалғаны)");
  let s = (await store(page)).risk;
  expect(s.loss).toBeGreaterThan(0);
  expect(s.p90 - s.p10).toBeGreaterThan(150000);
  await a.getByRole("button", { name: "Тек депозит" }).click();
  s = (await store(page)).risk;
  expect(s.p10).toBe(s.p90);
  await expect(a.locator("[data-r] .is-no")).toContainText("Нәтиженің шашырауын көрдім");

  // 11. жалақы парағы: 120 000 - зейнетақы 12 000, медициналық 2 400, салық 10 560, қолға 95 040
  await page.goto("academy/finance/f11.html");
  a = page.locator(".mk-app");
  await expect(a.locator("[data-s]")).toHaveText(tg("Қолға тиеді: 95 040 ₸"));
  await expect(a.locator("[data-st] li").nth(3)).toHaveText(tg("Табыс салығы: 105 600 ₸ × 10% = 10 560 ₸"));
  await expect(a.locator("[data-n]")).toContainText("Бюджетіңдегі кіріс");
  expect((await store(page)).payslip).toBeUndefined();                  // бет ашылғаны - оқушының жұмысы емес
  await a.locator("[name=gross]").fill("120000");
  await expect.poll(async () => ((await store(page)).payslip || {}).net).toBe(95040);

  // 12. жоспар: бұлыңғыр сөз ұсталады; алдыңғы сабақтар жиналады
  await page.goto("academy/finance/f12.html");
  a = page.locator(".mk-app");
  await expect(a.locator("[data-pj] li")).toHaveCount(6);
  await a.locator("[name=r1]").fill("Табыс түскен күні 25%-ын жинаққа аударамын");
  await a.locator("[name=r2]").fill("Мүмкіндігінше көп жинаймын");
  await a.locator("[name=r3]").fill("SMS-кодты ешкімге айтпаймын");
  await expect(a.locator("[data-r] .is-no")).toHaveCount(2);
  await expect(a.locator("[data-r]")).toContainText("«мүмкіндігінше», «көп»");
  expect((await store(page)).plan.ok).toBe(false);
  await a.locator("[name=r2]").fill("10 000 теңгеден қымбат заттың алдында 24 сағат күтемін");
  await a.locator("[name=day]").fill("5");
  await expect(a.locator("[data-r] .is-no")).toHaveCount(0);
  await expect(a.locator("[data-o] dt")).toHaveText(["Мақсат", "Бюджет", "Қаржы жастығы", "Несие", "Алаяқтық", "Жалақы", "1-ереже", "2-ереже", "3-ереже", "Тексеру"]);
  await expect(a.locator("[data-o]")).toContainText("ай сайын 5-күні, 15 минут");
  expect((await store(page)).plan.ok).toBe(true);

  // пакет: мақсат ok емес - 5 / 6; мақсат түзелсе - 6 / 6; бұзылған дерек - 0 / 6
  await page.goto("academy/finance/index.html");
  await expect(page.locator("[data-mk-pack]")).toHaveText("5 / 6 дайын");
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem("ao17:finance") || "{}");
    s.goal.ok = true;
    localStorage.setItem("ao17:finance", JSON.stringify(s));
  });
  await page.reload();
  await expect(page.locator("[data-mk-pack]")).toHaveText("6 / 6 дайын: отбасыңмен талқылауға болады ✓");
  await page.evaluate(() => localStorage.setItem("ao17:finance", "[broken"));
  await page.reload();
  await expect(page.locator("[data-mk-pack]")).toHaveText("0 / 6 дайын");
  expect(errors).toEqual([]);
});

test("құралдар: қате сан айтылады, мысал оқушының жазғанын жоймайды, белгі сөздің басынан ізделеді, жоспардың үлгісі сабақпен бірдей", async ({ page }) => {
  const errors = collectErrors(page), a = page.locator(".mk-app");
  // шегінен шыққан, бос не сан емес мән үнсіз түзетілмейді
  await page.goto("academy/finance/f05.html");
  await expect(a.locator("[data-lim]")).toBeEmpty();
  for (const [v, msg] of [["90", "ең азы 0, ең көбі 60"], ["-5", "ең азы 0, ең көбі 60"], ["12abc", "тек сан жаз"], ["", "бос тұр"]]) {
    await a.locator("[name=r]").fill(v);
    await expect(a.locator("[data-lim]")).toContainText(msg);
    await expect(a.locator("[name=r]")).toHaveAttribute("aria-invalid", "true");
    await expect(a.locator(".mk-out")).not.toContainText(/NaN|Infinity|undefined/);
  }
  await a.locator("[name=r]").fill("7.5 %");
  await expect(a.locator("[data-lim]")).toBeEmpty();
  await expect(a.locator("[data-st]")).toContainText("(1 + 7,5% / 12)");
  // мысал: екінші рет басқанда өз жазғаны қайтады
  await page.goto("academy/finance/f03.html");
  await a.locator("[name=d]").fill("Нан, 200, 26\nқате жол");
  await expect(a.locator("[data-lim]")).toContainText("«қате жол»");
  await a.getByRole("button", { name: "Ержанның мысалы" }).click();
  await expect(a.locator("[data-s]")).toHaveText(tg("Жылына: 326 400 ₸"));
  await a.getByRole("button", { name: "Өз жазғанымды қайтару" }).click();
  await expect(a.locator("[name=d]")).toHaveValue("Нан, 200, 26\nқате жол");
  // сабақтағы хатта төрт жалауша; «аударма» мен «тезис» - жалауша емес
  await page.goto("academy/finance/f09.html");
  await a.getByRole("button", { name: "Ержанға келген хат" }).click();
  await expect(a.locator("[data-mr] li")).toHaveCount(4);
  await a.locator("[name=msg]").fill("Ертеңге аударма мен тезис дайында");
  await expect(a.locator("[data-ms]")).toContainText("Белгілі жалауша табылмады");
  await page.goto("academy/finance/f11.html");
  await a.locator("[name=deduct]").fill("129 750");
  await expect(a.locator("[data-s]")).toHaveText(tg("Қолға тиеді: 105 600 ₸"));
  await page.goto("academy/finance/f12.html");
  await expect(a.locator("[name=r2]")).toHaveAttribute("placeholder", "10 000 теңгеден қымбат зат алмас бұрын бір тәулік күтемін");
  await a.getByRole("button", { name: "Ержанның ережелері" }).click();
  await expect(a.locator("[data-r] .is-ok")).toHaveCount(3);
  expect(errors).toEqual([]);
});

test("құралдар: бұзылған дерек құралды тоқтатпайды, мысал өз жазғаныңды жаппайды, сынақ жарты терілген санмен орындалмайды", async ({ page }) => {
  const errors = collectErrors(page), a = page.locator(".mk-app"), done = page.locator(".mk-try li.is-ok");
  const KEYS = ["goal", "budget", "leak", "cushion", "compound", "inflation", "loan", "apr", "scam", "risk", "payslip", "plan"];
  for (const bad of ["x", 5, [1], { name: { a: 1 }, rows: [1, null, { n: {}, a: [] }], amount: "zz", monthly: "abc", need: "x", target: "y", ok: true, ans: [{}], score: "z", net: "<i>", k: "9", type: "q" }]) {
    for (const [i, k] of KEYS.entries()) {
      await page.goto("academy/finance/index.html");
      await page.evaluate(([ks, v]) => localStorage.setItem("ao17:finance", JSON.stringify(Object.fromEntries(ks.map((q) => [q, v])))), [KEYS, bad]);
      await page.goto(`academy/finance/${IDS[i]}.html`);
      await expect(page.locator(".mk-try li"), k).toHaveCount(3);
      expect(await a.innerText(), k).not.toMatch(/NaN|undefined|Infinity|\[object/);
    }
  }
  await page.evaluate(() => localStorage.removeItem("ao17:finance"));
  // өз жазғанының орнына мысалды ашып, бетті жаңартса, өз жазғаны тұрады
  await page.goto("academy/finance/f01.html");
  await a.locator("[name=amount]").fill("90000");
  await a.locator("[name=months]").fill("30");
  await a.getByRole("button", { name: "Ержанның мысалы" }).click();
  await expect(a.locator("[data-s]")).toHaveText(tg("Айына: 30 000 ₸"));
  await page.reload();
  await expect(a.locator("[data-s]")).toHaveText(tg("Айына: 3 000 ₸"));
  // «120000» теріліп жатқанда табыс әуелі «1» болады: 3 000 ₸ жарна одан көп, бірақ сынақ есептелмейді
  await a.locator("[name=income]").pressSequentially("120000", { delay: 40 });
  await a.locator("[name=income]").blur();
  await expect(done).toHaveCount(0);
  await a.locator("[name=income]").fill("5000");
  await a.locator("[name=income]").blur();
  await expect(done).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("басты бет, мәзір, футер және бағдарламалар беті Қаржылық сауаттылық академиясына апарады", async ({ page }) => {
  // академия карталары каталогта: «Платформа туралы» оларды қайталамайды
  await page.goto("academies.html");
  const card = page.locator('#acat-money a.acat-card[data-id="finance"]');
  await expect(card).toHaveAttribute("href", "academy/finance/index.html");
  await expect(card.locator(".acat-name")).toHaveText("Қаржылық сауаттылық");
  await expect(card.locator(".acat-facts")).toHaveText(/^12\s+сабақ\s*12\s+құрал/);
  // академияның тура сілтемесі енді футерде емес, басты беттің академиялар тізімінде
  expect(await (await page.request.get("index.html")).text()).toMatch(/<a class="hw-ac" href="academy\/finance\/index\.html"[^\n]*<span class="hw-an">Қаржылық сауаттылық<\/span>/);
  await page.click(".course-pill");
  await expect(page.locator('.course-menu .cm-money .cm-ac[href$="academy/finance/index.html"]')).toContainText("Қаржылық сауаттылық");
  await page.goto("programs.html");
  const sec = page.locator(".sch-grid section", { has: page.locator("h3", { hasText: "Қаржылық сауаттылық академиясы" }) });
  await expect(sec.locator('a[href="academy/finance/index.html"]')).toHaveCount(1);
});

test("360px: академия беті мен сабақтар көлденең жылжымайды; axe таза", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, reducedMotion: "reduce" });
  await blockFonts(ctx);
  const page = await ctx.newPage();
  for (const id of ["index", ...IDS]) {
    await page.goto(`academy/finance/${id}.html`);
    if (id === "f08") await page.locator(".mk-app").getByRole("button", { name: "Ағасының мысалы" }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), id).toBe(true);
  }
  for (const id of ["index", "f02", "f05", "f07", "f08", "f09", "f10", "f11", "f12"]) {
    await page.goto(`academy/finance/${id}.html`);
    const app = page.locator(".mk-app");
    if (id === "f02") await app.getByRole("button", { name: "Ержанның мысалы" }).click();
    if (id === "f08") await app.getByRole("button", { name: "Ағасының мысалы" }).click();
    if (id === "f09") { await app.locator("input[name=c0][value='0']").check(); await app.getByRole("button", { name: "Тексеру", exact: true }).click(); }
    await page.addScriptTag({ content: AXE });
    const v = await page.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
      .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
    expect(v, id).toEqual([]);
  }
  await ctx.close();
});

test("сабақтың көрінісі: кесте жиегін толтырады, блоктардың оң шеті бір сызықта, қате жауап жасыл емес, жалғау дефистен үзілмейді", async ({ page }) => {
  await blockFonts(page.context());
  await page.setViewportSize({ width: 1366, height: 850 });
  await page.goto("academy/finance/f07.html");
  const r = await page.evaluate(() => {
    document.querySelectorAll("#main details").forEach((d) => (d.open = true));
    const right = document.querySelector("#main").getBoundingClientRect().right, w = (e) => e.getBoundingClientRect();
    return {
      row: [...document.querySelectorAll(".mk-sec .wg-tb")].map((b) => Math.round(b.clientWidth - w(b.querySelector("tr")).width)),
      edge: [...document.querySelectorAll(".mk-q, .mk-ex, .wb-l, .wg-dt, .mk-cl label")].filter((e) => e.offsetParent).map((e) => Math.round(right - w(e).right)).filter((x) => x > 1),
      sum: [...document.querySelectorAll(".wg-dt details > summary, .wb details > summary")].map((s) => parseFloat(getComputedStyle(s).paddingLeft)).filter((x) => x < 12),
      nb: [...document.querySelectorAll("#main .nb")].filter((e) => getComputedStyle(e).whiteSpace !== "nowrap" || /flex|grid/.test(getComputedStyle(e.parentElement).display)).length,
      n: document.querySelectorAll("#main .nb").length,
      th: getComputedStyle(document.querySelector(".mk-sec th")).backgroundColor,
    };
  });
  expect(Math.max(...r.row)).toBeLessThanOrEqual(2);
  expect(r.edge).toEqual([]);
  expect(r.sum).toEqual([]);
  expect(r.n).toBeGreaterThan(0);
  expect(r.nb).toBe(0);
  for (const q of await page.locator(".mk-qf .mk-q").all()) await q.locator("input").last().check();
  await page.locator(".mk-qf [type=submit]").click();
  await expect(page.locator(".mk-qf .mk-q.is-bad").first()).toBeVisible();
  const c = await page.evaluate(() => {
    const p = document.createElement("i"); document.querySelector("#main").append(p);
    const col = (v) => { p.style.color = v; return getComputedStyle(p).color; };
    return { res: getComputedStyle(document.querySelector("[data-mk-qres]")).color, text: col("var(--text)"), radio: getComputedStyle(document.querySelector(".mk-q.is-bad input")).accentColor, bad: col("var(--bad)") };
  });
  expect(c.res).toBe(c.text);
  expect(c.radio).toBe(c.bad);
});
