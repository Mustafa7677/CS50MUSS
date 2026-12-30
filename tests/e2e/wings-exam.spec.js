// Академия емтиханы мен карточкаларды қайталау (tools/academy/wingexam.py, assets/js/ao-wings-exam.js): academy/<академия>/exam.html, review.html, bank.js.
// Таза функциялары - tests/academy/wings-exam.test.js. Мұнда: бет, сақтау, жаңарту, ескерту, нәтиже, сертификат, қайталау сеансы, қолжетімділік.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { ROOT, blockFonts, collectErrors, addAxe } = require("../support/helpers");

// жасанды қор: 12 сабақ, 4 модуль (wingkit.bank() пішімі). Мазмұны дайын болмаса да, үлкен қорды тексеруге керек
const NAMES = ["Мәселеден бастау", "Клиентпен сөйлесу", "Құндылық ұсынысы", "Бизнес модель", "Баға қою", "Бірлік экономикасы", "Алғашқы нұсқа", "Сынақ пен өлшем", "Дизайн және сенім", "Сату әңгімесі", "Жарнама мен арна", "Серіктестік және заң"];
const STAGES = [["idea", "Идея"], ["model", "Модель"], ["product", "Өнім"], ["launch", "Іске қосу"]];
const lesson = (kk, i) => {
  const id = "b" + String(i + 1).padStart(2, "0"), n = i + 1;
  return {
    id, kk, st: STAGES[Math.floor(i / 3)][0],
    terms: [0, 1, 2, 3, 4, 5].map((k) => [`ұғым ${n}.${k}`, `term ${n}.${k}`, `${n}-сабақтың ${k + 1}-ұғымына берілген сынақ анықтамасы.`, `${n}.${k} мысалы.`, `${(i * 16 + k).toString(16).padStart(6, "0")}`]),
    quiz: [0, 1, 2, 3].map((k) => [`${n}-сабақ, ${k + 1}-қолдану сұрағы: қай шешім дұрыс?`, ["Бірінші нұсқа", "Екінші нұсқа", "Үшінші нұсқа", "Төртінші нұсқа"], (i + k) % 4, ["Бірінші нұсқаның себебі.", "Екінші нұсқаның себебі.", "Үшінші нұсқаның себебі.", "Төртінші нұсқаның себебі."]]),
    base: [0, 1, 2].map((k) => [`${n}-сабақ, ${k + 1}-негізгі сұрақ қандай?`, ["Алғашқы жауап", "Ортаңғы жауап", "Соңғы жауап"], (i + k) % 3, "Негізгі сұрақтың түсіндірмесі."]),
    facts: [0, 1, 2, 3, 4, 5, 6, 7].map((k) => [`${n}-сабақтың ${k + 1}-тұжырымы.`, k % 2, `${k + 1}-тұжырымның себебі.`]),
    num: [0, 1].map((k) => [`${n} × ${k + 2},5 неге тең?`, n * (k + 2.5), 0.01, "градус", `${n} рет ${k + 2},5.`]),
  };
};
const BIG = ({ id: "business", kk: "Бизнес мектебі", a: "#fcd34d", a2: "#b45309", stages: STAGES, lessons: NAMES.map(lesson) });

const KEY = "ao17:business", RUN = "ao17:exam:business", U = "academy/business/";
const store = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || "null"), KEY);
const run = (page) => page.evaluate((k) => JSON.parse(sessionStorage.getItem(k) || "null"), RUN);
async function open(page, context, file, bank = BIG) {
  await blockFonts(context);
  if (bank) await context.route("**/academy/business/bank.js", (r) => r.fulfill({ contentType: "application/javascript", body: `window.AO17Bank={business:${JSON.stringify(bank)}}` }));
  await page.goto(U + file);
  await expect(page.locator(".wx-panel, .wx-run, .wx-res").first()).toBeVisible();
}
async function start(page, size = "q", timed = false) {
  await page.check(`input[name=wx-size][value=${size}]`, { force: true });
  if (timed) await page.check("[data-time]");
  await page.click("[data-start] button[type=submit]");
  await expect(page.locator(".wx-run")).toBeVisible();
}
// wrong - әдейі қате жауап берілетін сұрақтардың реті, skip - жауапсыз қалатыны; hand - шын басу мен теру (бірінші тестте),
// әйтпесе сол оқиғалар беттің ішінде бірден жіберіледі: 30 сұрақтық емтихан бос емес машинада да уақытына сыяды
async function solve(page, wrong = [], skip = [], hand = false) {
  const s = await run(page), P = await page.evaluate(() => AO17Exam.pool(AO17Bank.business).by);
  const plan = s.items.map((x, i) => { const it = P[x.k], bad = wrong.includes(i), r = x.o.indexOf(it.t === "t" ? it.term : it.r); return it.t === "n" ? { i, text: bad ? "-7" : String(it.v).replace(".", ",") } : { i, pick: bad ? (r + 1) % x.o.length : r }; }).filter((x) => !skip.includes(x.i));
  if (hand) for (const a of plan) {
    await page.click(`[data-go="${a.i}"]`);
    if (a.text !== undefined) await page.fill("#wx-n", a.text); else await page.check(`input[name=wx-a][value="${a.pick}"]`);
  } else await page.evaluate((l) => l.forEach((a) => {
    document.querySelector(`[data-go="${a.i}"]`).click();
    if (a.text === undefined) return document.querySelector(`input[name=wx-a][value="${a.pick}"]`).click();
    const n = document.getElementById("wx-n"); n.value = a.text; n.dispatchEvent(new Event("input", { bubbles: true }));
  }), plan);
  return s.items.map((x) => P[x.k]);
}
async function finish(page) { await page.click("[data-fin]"); await page.click(".wx-dlg [data-end]"); await expect(page.locator(".wx-res")).toBeVisible(); }

test("мазмұны бар әр академияда екі бет пен қор бар; бет жүктелгенде ештеңе жазылмайды", async ({ page, context }) => {
  test.setTimeout(600_000);   // 20 академияға дейін, әрқайсысына екі бет
  await blockFonts(context);
  const errs = collectErrors(page), W = path.join(ROOT, "tools/academy/wings");
  const ids = fs.readdirSync(W).filter((d) => fs.statSync(path.join(W, d)).isDirectory() && fs.existsSync(path.join(ROOT, "academy", d, "bank.js")));
  expect(ids).toEqual(expect.arrayContaining(["business", "finance", "agi"]));
  for (const id of ids) for (const f of ["exam.html", "review.html"]) {
    await page.goto(`academy/${id}/${f}`, { waitUntil: "domcontentloaded" });   // defer скрипттері осыған дейін орындалады
    await expect(page.locator(".wx-app .wx-panel")).toBeVisible();
    const st = await page.evaluate((k) => { const m = document.getElementById("main"); return { ls: localStorage.getItem(k), run: Object.keys(sessionStorage).filter((x) => x.startsWith("ao17:exam:") || x.startsWith("ao17:review")), key: m.dataset.mkKey, aid: m.dataset.academy, h1: document.querySelectorAll("h1").length, crumb: document.querySelectorAll("p.ac-crumb a").length, a: m.style.getPropertyValue("--a2") }; }, "ao17:" + id);
    expect(st, id).toMatchObject({ ls: null, run: [], key: "ao17:" + id, aid: id, h1: 1, crumb: 2 });
    expect(st.a).not.toBe("");
  }
  expect(errs).toEqual([]);
});

test("JavaScript-сіз екі бет те сабақтарға жол көрсетеді", async ({ browser }) => {
  const c = await browser.newContext({ javaScriptEnabled: false }), p = await c.newPage();
  for (const [f, a] of [["exam.html", ".html"], ["review.html", ".html#wp-k"]]) {
    await p.goto(`${U}${f}`);
    await expect(p.locator(".wx-nojs")).toContainText("JavaScript");
    const l = await p.locator(".wx-nojs a").evaluateAll((e) => e.map((x) => x.getAttribute("href")));
    expect(l.length).toBeGreaterThan(0);
    for (const h of l) { expect(h.endsWith(a)).toBe(true); expect(fs.existsSync(path.join(ROOT, U, h.split("#")[0]))).toBe(true); }
  }
  await c.close();
});

test("жылдам емтихан: нәтиже, сақтау пішімі, қате түсіндірмесі, әлсіз сабаққа сілтеме; сабақ тесті өзгермейді", async ({ page, context }) => {
  const errs = collectErrors(page);
  await open(page, context, "exam.html");
  await page.evaluate((k) => localStorage.setItem(k, JSON.stringify({ lessons: { b02: { quiz: 111 } }, fmt: { w: { b01: { f: 1 } }, srs: { "b01-000000": { box: 2, due: "2099-01-01", n: 1 } } } })), KEY);
  await page.reload();
  await expect(page.locator(".wx-clock")).toHaveCount(0);
  await start(page);
  await expect(page.locator(".wx-map li")).toHaveCount(10);
  const items = await solve(page, [1, 4, 6], [], true);
  await finish(page);
  await expect(page.locator(".wx-sum h2")).toBeFocused();
  await expect(page.locator(".wx-pc")).toHaveText("70%");
  await expect(page.locator(".wx-s1")).toContainText("10 сұрақ, дұрысы 7.");
  await expect(page.locator(".wx-cc")).toHaveCount(0);
  await expect(page.locator(".wx-mres li")).toHaveCount(4);
  const wrong = page.locator(".wx-rev").first().locator("li");
  await expect(wrong).toHaveCount(3);
  for (const [n, i] of [1, 4, 6].entries()) {
    const it = items[i], w = await wrong.nth(n).innerText();
    if (it.t === "t") expect(w).toContain("Мысалы:");
    else expect(w).toContain((Array.isArray(it.w) ? it.w[it.r] : it.w).replace(/[\u00a0]/g, " ").slice(0, 12));
    await expect(wrong.nth(n).locator("dt")).toHaveText(["Сенің жауабың", "Дұрысы"]);
  }
  const weak = page.locator(".wx-weak li");
  expect(await weak.count()).toBe(new Set([1, 4, 6].map((i) => items[i].L)).size);
  const id = (await weak.first().locator("a").first().getAttribute("href")).replace(".html", "");
  expect(await weak.first().locator(".wx-go a").evaluateAll((l) => l.map((a) => a.getAttribute("href")))).toEqual([`${id}.html#wp-f`, `${id}.html#wp-k`, `${id}.html#tool`]);
  const s = await store(page);
  expect(s.lessons).toEqual({ b02: { quiz: 111 } });
  expect(s.fmt.w).toEqual({ b01: { f: 1 } });
  expect(Object.keys(s.fmt.srs)).toHaveLength(1);
  expect(s.fmt.x).toMatchObject({ best: 70, last: 70, n: 1 });
  expect(Date.now() - s.fmt.x.at).toBeLessThan(60000);
  expect(Object.values(s.fmt.x.by).reduce((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0])).toEqual([7, 10]);
  // қате кеткен сұрақтың кілті ғана сақталады, ертең қайталауда қайта келеді
  const tomorrow = await page.evaluate(() => AO17Exam.day(1));
  expect(s.fmt.m).toEqual(Object.fromEntries([1, 4, 6].map((i) => [s.fmt.x.q[i], { box: 1, due: tomorrow, n: 1 }])));
  await expect(page.locator('.wx-rev a[href="review.html"]')).toBeVisible();
  // келесі емтихан: бірде-бір сұрақ қайталанбайды, үздік нәтиже төмендемейді
  const before = s.fmt.x.q;
  await page.click("[data-new]");
  await expect(page.locator(".wx-last")).toContainText("70%");
  await start(page);
  expect((await run(page)).items.filter((x) => before.includes(x.k))).toEqual([]);
  await solve(page, [0, 1, 2, 3, 4, 5, 6, 7]);
  await finish(page);
  expect((await store(page)).fmt.x).toMatchObject({ best: 70, last: 20, n: 2 });
  expect(errs).toEqual([]);
});

test("жаңартқанда жауап, белгі, орын сақталады; жауапсыз сұрақ туралы ескерту сол сұраққа апарады", async ({ page, context }) => {
  await open(page, context, "exam.html");
  await start(page, "f");
  await expect(page.locator(".wx-map li")).toHaveCount(30);
  await solve(page, [], [2, 9, ...Array.from({ length: 18 }, (_, i) => i + 12)]);
  await page.click('[data-go="4"]');
  await page.click("[data-flag]");
  await expect(page.locator("[data-flag]")).toHaveAttribute("aria-pressed", "true");
  const a = await run(page);
  await page.reload();
  await expect(page.locator(".wx-run [data-no]")).toHaveText("5 / 30");
  await expect(page.locator(".wx-map .is-a")).toHaveCount(10);
  await expect(page.locator(".wx-map .is-f")).toHaveCount(1);
  expect(await run(page)).toEqual(a);
  await page.click("[data-fin]");
  const d = page.locator(".wx-dlg");
  await expect(d.locator("h2")).toHaveText("20 сұрақ жауапсыз тұр");
  await expect(d.locator("[data-back]")).toBeFocused();
  await expect(d.locator('.wx-jump [data-to="4"]')).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(d).toHaveCount(0);
  await expect(page.locator("[data-no]")).toHaveText("5 / 30");
  await page.click("[data-fin]");
  await d.locator('[data-to="9"]').click();
  await expect(page.locator("[data-no]")).toHaveText("10 / 30");
  await expect(page.locator(".wx-q legend")).toBeFocused();
  await page.click("[data-fin]");
  await d.locator("[data-end]").click();
  await expect(page.locator(".wx-pc")).toHaveText("33%");
  await expect(page.locator(".wx-rev").first()).toContainText("Жауап берілмеген.");
  // нәтиже беті де жаңартудан кейін қалады, бірақ екінші рет саналмайды
  await page.reload();
  await expect(page.locator(".wx-pc")).toHaveText("33%");
  expect((await store(page)).fmt.x.n).toBe(1);
});

test("қателерді қайта шешу емтихан нәтижесін өзгертпейді", async ({ page, context }) => {
  await open(page, context, "exam.html");
  await start(page);
  await solve(page, [0, 5]);
  const q = (await run(page)).items;
  await finish(page);
  const x = (await store(page)).fmt.x;
  await page.click("[data-retry]");
  await expect(page.locator(".wx-map li")).toHaveCount(2);
  expect((await run(page)).items.map((i) => i.k).sort()).toEqual([q[0].k, q[5].k].sort());
  await solve(page);
  await finish(page);
  await expect(page.locator(".wx-sum")).toContainText("Барлық қатеңді түзеттің");
  await expect(page.locator(".wx-cc")).toHaveCount(0);
  expect((await store(page)).fmt.x).toEqual(x);
});

test("модуль бойынша: таңдамай бастауға болмайды, сұрақ тек сол модульден", async ({ page, context }) => {
  await open(page, context, "exam.html");
  await page.check("input[name=wx-size][value=m]", { force: true });
  await page.click("[data-start] button[type=submit]");
  await expect(page.locator(".wx-err")).toHaveText("Кемінде бір модульді белгіле.");
  await page.locator(".wx-mods label", { hasText: "Модель" }).locator("input").check();
  await expect(page.locator("[data-mn]")).toHaveText("30 сұрақ");
  await page.click("[data-start] button[type=submit]");
  expect(new Set((await run(page)).items.map((x) => x.k.slice(0, 3)))).toEqual(new Set(["b04", "b05", "b06"]));
});

test("уақытпен: сағат жүреді, уақыт біткенде берген жауаппен аяқталады; бет жабық тұрғанда бітсе, өздігінен жазылмайды", async ({ page, context }) => {
  test.setTimeout(120_000);
  await open(page, context, "exam.html");
  await start(page, "q", true);
  await expect(page.locator("[data-clock]")).toHaveText(/^(10:00|9:5\d)$/);
  await page.click('[data-go="0"]');
  await page.evaluate((k) => { const s = JSON.parse(sessionStorage.getItem(k)); s.end = Date.now() + 15000; sessionStorage.setItem(k, JSON.stringify(s)); }, RUN);
  await page.reload();
  await expect(page.locator(".wx-clock")).toHaveClass(/is-low/);
  await expect(page.locator(".wx-res")).toBeVisible({ timeout: 25_000 });
  await expect(page.locator(".wx-s1")).toContainText("Уақыт бітті");
  await page.click("[data-new]");
  await start(page, "q", true);
  await page.evaluate((k) => { const s = JSON.parse(sessionStorage.getItem(k)); s.end = Date.now() - 1000; sessionStorage.setItem(k, JSON.stringify(s)); }, RUN);
  await page.reload();
  await expect(page.locator(".wx-panel h2")).toHaveText("Уақыт бітті");
  expect((await store(page)).fmt.x.n).toBe(1);
  await page.click("[data-late]");
  expect((await store(page)).fmt.x.n).toBe(2);
});

test("есеп: ондық үтір қабылданады, сан емес жазуды ескертеді", async ({ page, context }) => {
  await open(page, context, "exam.html");
  await start(page, "f");
  const s = await run(page), i = s.items.findIndex((x) => x.k.includes(".n"));
  await page.click(`[data-go="${i}"]`);
  await expect(page.locator("#wx-n")).toHaveAttribute("inputmode", "decimal");
  await page.fill("#wx-n", "көп");
  await expect(page.locator("#wx-nh")).toContainText("Тек санмен жаз");
  await expect(page.locator(`[data-go="${i}"]`)).not.toHaveClass(/is-a/);
  await page.fill("#wx-n", "12,5");
  await expect(page.locator(`[data-go="${i}"]`)).toHaveClass(/is-a/);
});

test("сертификат 80%-дан: адал мәтін, ат тек құрылғыда, сурет болып сақталады", async ({ page, context }) => {
  const out = [];
  page.on("request", (r) => { if (r.method() !== "GET") out.push(r.postData() || ""); });
  await open(page, context, "exam.html");
  await start(page);
  await solve(page, [3, 8]);
  await finish(page);
  await expect(page.locator(".wx-pc")).toHaveText("80%");
  await page.click(".wx-cc [data-cert]");
  const cv = page.locator(".wx-cert canvas");
  await expect(cv).toHaveAttribute("aria-label", /AO17 курсының нәтижесі, мемлекеттік үлгідегі құжат емес/);
  await page.click("[data-png]");
  await expect(page.locator("#wx-name")).toBeFocused();
  await expect(page.locator("#wx-name")).toHaveAttribute("aria-invalid", "true");
  await page.fill("#wx-name", "Әлихан Құрманғазыұлы");
  await expect(cv).toHaveAttribute("aria-label", /Әлихан Құрманғазыұлы.*нәтиже 80%, дұрыс жауап 8 \/ 10, қамтылған сабақ 10 \/ 12/);
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click("[data-png]")]);
  expect(dl.suggestedFilename()).toBe("ao17-business-sertifikat.png");
  expect(fs.readFileSync(await dl.path()).subarray(1, 4).toString()).toBe("PNG");
  expect(await page.evaluate(() => localStorage.getItem("ao17:cert:name"))).toBe("Әлихан Құрманғазыұлы");
  expect(JSON.stringify((await store(page)).fmt)).not.toContain("Әлихан");
  expect(out.join("")).not.toContain("Әлихан");
  // кейін де ашылады: үздік нәтиже сақталған
  await page.evaluate(() => sessionStorage.removeItem("ao17:exam:business"));
  await page.reload();
  await page.click(".wx-last [data-cert]");
  await expect(cv).toHaveAttribute("aria-label", /нәтиже 80%/);
});

test("қайталау: карточка жоқта сабақ ұсынады, анықтама бірінші, кестесі сабақтағыдай", async ({ page, context }) => {
  const errs = collectErrors(page);
  await open(page, context, "review.html");
  await expect(page.locator(".wx-panel h2")).toHaveText("Карточка әлі жиналмаған");
  await expect(page.locator(".wx-ov")).toHaveCount(0);
  await page.click(".wx-panel [data-new]");
  const t = BIG.lessons[0].terms;
  await expect(page.locator(".wx-def")).toHaveText(t[0][2]);
  await expect(page.locator(".wx-term")).toHaveCount(0);
  await expect(page.locator("[data-g]")).toHaveCount(0);
  await page.click("[data-open]");
  await expect(page.locator(".wx-term")).toHaveText(t[0][0]);
  await expect(page.locator("[data-g] b")).toHaveText(["Білмедім", "Қиналдым", "Білдім"]);
  await page.keyboard.press("1");   // бірінші карточка: білмедім, сеанс соңында қайта келеді
  await expect(page.locator(".wx-def")).toHaveText(t[1][2]);
  for (const g of [1, 2, 2, 2, 2, 2]) { await page.click("[data-open]"); await page.click(`[data-g="${g}"]`); }
  await expect(page.locator(".wx-ses h2")).toHaveText("6 карточка өтілді");
  await expect(page.locator(".wx-tally b")).toHaveText(["4", "1", "1"]);
  await expect(page.locator(".wx-hard a")).toHaveAttribute("href", "b01.html#wp-k");
  const srs = (await store(page)).fmt.srs, d = [await page.evaluate(() => AO17Exam.day(1))];
  expect(srs[`b01-${t[0][4]}`]).toEqual({ box: 1, due: d[0], n: 2 });   // білмеген карточка сол күні алға жылжымайды: ертең қайта сұралады
  expect(srs[`b01-${t[1][4]}`]).toEqual({ box: 1, due: d[0], n: 1 });
  await page.click("[data-home]");
  await expect(page.locator(".wx-panel h2")).toHaveText("Бүгінге бәрі қайталанды");
  await expect(page.locator(".wx-panel")).toContainText("Келесі қайталау ертең: 6 карточка");
  await expect(page.locator(".wx-panel [data-new]")).toContainText("Клиентпен сөйлесу");
  await expect(page.locator(".is-box b")).toHaveText(["6", "0", "0", "0", "0"]);
  expect(errs).toEqual([]);
});

test("қайталау: бүгінгі карточка 20-дан бөлінеді, теріп жазу режимі, ескі srs өзгермейді", async ({ page, context }) => {
  await open(page, context, "review.html");
  const old = { "8d": { box: 1, due: "2020-01-01", n: 1 } };
  await page.evaluate(([k, o]) => { const srs = {}; Object.keys(AO17Exam.pool(AO17Bank.business).terms).slice(0, 25).forEach((id) => { srs[id] = { box: 2, due: AO17Exam.day(-1), n: 3 }; }); localStorage.setItem(k, JSON.stringify({ srs: o, fmt: { srs } })); }, [KEY, old]);
  await page.reload();
  await expect(page.locator(".wx-panel h2")).toHaveText("Бүгін 25 карточка күтіп тұр");
  await expect(page.locator(".wx-week b").first()).toContainText("25");
  await page.check("[data-type]");
  await page.click("[data-start]");
  await expect(page.locator(".wx-cnt b")).toHaveText("0 / 20");
  await page.fill("#wx-t", "Ұғым 1.0");
  await page.keyboard.press("Enter");
  await expect(page.locator(".wx-typed")).toContainText("Дәл жаздың");
  await expect(page.locator('[data-g="2"]')).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator(".wx-cnt b")).toHaveText("1 / 20");
  await page.fill("#wx-t", "мүлде басқа");
  await page.keyboard.press("Enter");
  await expect(page.locator(".wx-typed")).toContainText("Сен жазғаның: «мүлде басқа»");
  await expect(page.locator('[data-g="0"]')).toBeFocused();
  const s = await store(page);
  expect(s.srs).toEqual(old);
  expect(Object.values(s.fmt.srs).filter((c) => c.box === 3)).toHaveLength(1);
});

test("қайталау: қате кеткен сұрақ карточкадан кейін нақты сұрақ болып келеді, екі рет дұрыс жауаптан соң жабылады", async ({ page, context }) => {
  const errs = collectErrors(page);
  await open(page, context, "review.html");
  // бір карточка; есеп (екінші рет дұрыс болса жабылады), таңдау сұрағы (қате кетеді), қордан кеткен сұрақ
  const [num, pick] = await page.evaluate((k) => {
    const P = AO17Exam.pool(AO17Bank.business), n = P.items.find((x) => x.t === "n").k, q = P.items.find((x) => x.t === "q").k;
    localStorage.setItem(k, JSON.stringify({ fmt: { srs: { "b01-000000": { box: 1, due: AO17Exam.day(0), n: 1 } }, m: { [n]: { box: 2, due: AO17Exam.day(-1), n: 2 }, [q]: { box: 1, due: AO17Exam.day(0), n: 1 }, "b01.qeski": { box: 1, due: AO17Exam.day(-9), n: 1 } } } }));
    return [n, q];
  }, KEY);
  await page.reload();
  await expect(page.locator(".wx-panel h2")).toHaveText("Бүгін 1 карточка мен 2 сұрақ күтіп тұр");
  await page.click("[data-start]");
  await expect(page.locator(".wx-cnt b")).toHaveText("0 / 3");
  await page.click("[data-open]"); await page.click('[data-g="2"]');
  await expect(page.locator(".wx-q legend")).toBeFocused();
  await expect(page.locator(".wx-kind")).toHaveText("Есеп");
  await page.click(".wx-q [type=submit]");
  await expect(page.locator(".wx-err")).toHaveText("Жауабыңды санмен жаз: мысалы 12,5.");
  const P = await page.evaluate(() => AO17Exam.pool(AO17Bank.business).by);
  await page.fill("#wx-n", String(P[num].v).replace(".", ","));
  await page.keyboard.press("Enter");
  await expect(page.locator(".wx-q h2")).toHaveText("Дұрыс!");
  await expect(page.locator(".wx-q")).toContainText("бұл сұрақ енді келмейді");
  await page.click("[data-go]");
  await page.locator(".wx-ans label", { hasNotText: P[pick].o[P[pick].r] }).first().click();
  await page.click(".wx-q [type=submit]");
  await expect(page.locator(".wx-q h2")).toHaveText("Бұл жолы қате");
  await expect(page.locator(".wx-q dt")).toHaveText(["Сенің жауабың", "Дұрысы"]);
  await page.click("[data-go]");
  await expect(page.locator(".wx-ses h2")).toHaveText("1 карточка, 2 сұрақ өтілді");
  await expect(page.locator(".wx-ses")).toContainText("Қате кеткен сұрақтардан 1 / 2 дұрыс. Кезегін күтіп тұрғаны: 1, ең жақыны ертең.");
  const d = await page.evaluate(() => [AO17Exam.day(0), AO17Exam.day(1)]);
  expect((await store(page)).fmt.m).toEqual({ [num]: { box: 3, due: d[0], n: 3 }, [pick]: { box: 1, due: d[1], n: 2 }, "b01.qeski": { box: 3, due: d[0], n: 2 } });
  await page.click("[data-home]");
  await expect(page.locator(".wx-panel")).toContainText("Қате кеткен 1 сұрақ кезегін күтіп тұр: ең жақыны ертең.");
  expect(errs).toEqual([]);
});

test("бүлінген сақтау бетті құлатпайды, бөтен HTML орындалмайды", async ({ page, context }) => {
  test.setTimeout(180_000);   // әр бүлінген жазбаға екі бет
  const errs = collectErrors(page), x = "<img src=x onerror=window.__xss=1>";
  await open(page, context, "exam.html");
  const bad = ["{", "[]", "7", JSON.stringify({ fmt: [] }), JSON.stringify({ lessons: 5, srs: [1], fmt: { w: 3, x: 5, srs: [] } }), JSON.stringify({ srs: { a: null }, fmt: { x: { n: x, best: x, last: x, by: { b01: [x, x], b02: x }, q: {}, c: x }, srs: { "b01-000000": { box: x, due: 5 }, "b01-000001": null } } }), JSON.stringify({ fmt: { x: { n: 3, best: x, last: x, by: { b01: [x, 2], b02: null }, q: 9, c: { p: 95, d: x } } } })];
  const runs = ["{", "[]", "5", JSON.stringify({ v: 1, items: [null] }), JSON.stringify({ v: 1, items: [{ k: "b01.q0", o: [] }], a: {}, fl: [], i: 0 })];
  for (const [i, v] of bad.entries()) {
    await page.evaluate(([k, a, r, b]) => { localStorage.setItem(k, a); sessionStorage.setItem(r, b); }, [KEY, v, RUN, runs[i % runs.length]]);
    await page.goto(U + "review.html");
    await expect(page.locator(".wx-panel h2")).toBeVisible();
    await page.goto(U + "exam.html");
    await expect(page.locator("form.wx-panel")).toBeVisible();
    await start(page);
    await finish(page);
    expect((await store(page)).fmt.x, v).toMatchObject({ last: 0, best: 0 });
    expect(await page.evaluate(() => window.__xss)).toBeUndefined();
    await page.evaluate(() => sessionStorage.clear());
  }
  // аяқталмаған емтиханның жауабы бүлінсе: сеанс ашылады, нұсқада жоқ жауап жауапсыз болып есептеледі
  await page.reload();
  await start(page);
  await page.evaluate(([k, x]) => { const s = JSON.parse(sessionStorage.getItem(k)); s.items.forEach((_, i) => { s.a[i] = i % 2 ? x : { z: 1 }; }); s.fl = [x, 99, -1]; sessionStorage.setItem(k, JSON.stringify(s)); }, [RUN, x]);
  await page.reload();
  await expect(page.locator(".wx-run [data-an]")).toHaveText("жауап: 0");
  await finish(page);
  await expect(page.locator(".wx-rev > ol > li")).toHaveCount(10);
  expect(await page.evaluate(() => window.__xss)).toBeUndefined();
  expect(errs).toEqual([]);
});

test("қаріп екі есе үлкейтілгенде қайталау бағасының сөзі бөлінбейді, бет жанына жылжымайды", async ({ page, context }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await open(page, context, "review.html");
  await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
  await page.click(".wx-panel [data-new]");
  await page.click("[data-open]");
  const lines = await page.evaluate(() => [...document.querySelectorAll(".wx-grade b")].map((b) => { const r = document.createRange(); r.selectNodeContents(b); return r.getClientRects().length; }));
  expect(lines).toEqual([1, 1, 1]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test("қос басу мен басулы Enter жаңа экрандағы нәрсені баспайды", async ({ page, context }) => {
  await open(page, context, "exam.html");
  await page.dblclick("[data-start] button[type=submit]");
  await expect(page.locator(".wx-run [data-an]")).toHaveText("жауап: 0");
  await page.dblclick("[data-next]");
  await expect(page.locator("[data-no]")).toHaveText("2 / 10");
  await page.dblclick("[data-fin]");
  await expect(page.locator(".wx-dlg")).toHaveCount(1);
  await page.goto(U + "review.html");
  await page.dblclick(".wx-panel [data-new]");
  await expect(page.locator("[data-open]")).toBeVisible();
  await expect(page.locator(".wx-term")).toHaveCount(0);
  await page.focus("[data-open]");
  await page.keyboard.down("Enter"); await page.keyboard.down("Enter"); await page.keyboard.down("Enter");   // қайталанған басу
  await page.keyboard.up("Enter");
  await expect(page.locator("[data-g]")).toHaveCount(3);
  await expect(page.locator(".wx-cnt b")).toHaveText("0 / 6");
  expect(await store(page)).toBeNull();
  // жауаптың өзі экран оқу құралына да айтылады
  await expect(page.locator("[data-live]")).toContainText(`Жауабы: ${BIG.lessons[0].terms[0][0]}.`);
});

test("дерек жүктелмесе, себебі айтылады, сабақ сілтемелері қалады", async ({ page, context }) => {
  await blockFonts(context);
  await context.route("**/academy/business/bank.js", (r) => r.abort());
  for (const f of ["exam.html", "review.html"]) {
    await page.goto(U + f);
    await expect(page.locator(".wx-nojs h2")).toHaveText("Сұрақтар жүктелмеді");
    await expect(page.locator(".wx-nojs h2")).toBeVisible({ timeout: 1500 });
    await expect(page.locator(".wx-nojs a").first()).toBeVisible();
  }
});

test("рас-жалған сұрағының талдауы екіұшты емес; сертификат бір бетке басылады", async ({ page, context, browserName }) => {
  await open(page, context, "exam.html");
  await start(page);
  const s = await run(page), P = await page.evaluate(() => AO17Exam.pool(AO17Bank.business).by), i = s.items.findIndex((x) => P[x.k].t === "f");
  await solve(page, [i]);
  await finish(page);
  const no = P[s.items[i].k].r === 0;
  await expect(page.locator(".wx-rev").first().locator(".wx-rk")).toContainText("Рас-жалған");
  await expect(page.locator(".wx-rev").first().locator("dd").nth(0)).toHaveText(no ? "Тұжырым рас" : "Тұжырым жалған");
  await expect(page.locator(".wx-rev").first().locator("dd").nth(1)).toContainText(no ? "Тұжырым жалған" : "Тұжырым рас");
  await page.click(".wx-cc [data-cert]");
  await page.fill("#wx-name", "Әлихан");
  test.skip(browserName !== "chromium", "PDF тек Chromium-да");
  const pdf = (await page.pdf({ preferCSSPageSize: true })).toString("latin1");
  expect((pdf.match(/\/Type\s*\/Page\b(?!s)/g) || []).length).toBe(1);
});

// Барлық күй: 360-1366 px-те көлденең айналу мен бөлінген сөз жоқ, батырма ≥ 44 px, жазу ≥ 12 px, axe таза
const audit = (page) => page.evaluate(() => {
  const o = [], root = document.querySelector("dialog[open]") || document.getElementById("main"), vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && getComputedStyle(e).visibility !== "hidden"; };
  if (document.documentElement.scrollWidth > innerWidth + 1) o.push(`бет ені ${document.documentElement.scrollWidth} > ${innerWidth}`);
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = tw.nextNode())) {
    const e = n.parentElement;
    if (!n.data.trim() || e.closest("svg, script, [hidden], .mk-sr") || !vis(e)) continue;
    if (parseFloat(getComputedStyle(e).fontSize) < 12) o.push(`ұсақ жазу: ${n.data.trim().slice(0, 30)}`);
    for (const m of n.data.matchAll(/[\p{L}\p{N}]{3,}/gu)) { const g = document.createRange(); g.setStart(n, m.index); g.setEnd(n, m.index + m[0].length); if (new Set([...g.getClientRects()].filter((r) => r.width > 0.5).map((r) => Math.round(r.top))).size > 1) o.push(`сөз бөлінді: ${m[0]}`); }
  }
  root.querySelectorAll("button, a.btn, .wx-go a, input[type=text], summary").forEach((e) => { const r = e.getBoundingClientRect(); if (vis(e) && (r.height < 43.5 || r.width < 43.5)) o.push(`кіші батырма: ${e.textContent.trim().slice(0, 24)} ${Math.round(r.width)}x${Math.round(r.height)}`); });
  return o;
});
const VIEWS = [[360, "light"], [390, "dark"], [768, "dark"], [1366, "light"]];
async function auditor(browser, w, scheme) {
  const context = await browser.newContext({ viewport: { width: w, height: 844 }, reducedMotion: "reduce" }), page = await context.newPage(), bad = [];
  await context.addInitScript((t) => { try { localStorage.setItem("theme", t); } catch (e) { /* about:blank */ } }, scheme);
  const look = async (name) => {
    bad.push(...(await audit(page)).map((x) => `${name}: ${x}`));
    if (!(await page.evaluate(() => typeof axe === "object"))) await addAxe(page);
    bad.push(...(await page.evaluate(async () => (await axe.run(document.querySelector("dialog[open]") || document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations.filter((x) => /serious|critical/.test(x.impact)).map((x) => `${x.id}: ${x.nodes.slice(0, 2).map((n) => n.target.join(" ")).join("; ")}`))).map((x) => `${name}: axe ${x}`));
  };
  return { context, page, bad, look };
}
for (const [w, scheme] of VIEWS) {
  test(`емтиханның көрінісі мен қолжетімділігі: ${w} px, ${scheme}`, async ({ browser }) => {
    test.setTimeout(180_000);
    const { context, page, bad, look } = await auditor(browser, w, scheme);
    await open(page, context, "exam.html");
    await page.check("input[name=wx-size][value=m]", { force: true });
    await look("бастау");
    await start(page, "f", true);
    const s = await run(page);
    for (const k of ["q", "t", "f", "n"]) { await page.click(`[data-go="${s.items.findIndex((x) => x.k[4] === k)}"]`); await look(`сұрақ ${k}`); }
    await page.click("[data-fin]");
    await look("ескерту");
    await page.click("[data-back]");
    await solve(page, [0, 3, 6, 9, 12]);
    await finish(page);
    await page.locator("details.wx-rev summary").click();
    await look("нәтиже");
    await page.click(".wx-cc [data-cert]");
    await look("сертификат");
    await page.evaluate(() => sessionStorage.clear());
    await page.reload();
    await expect(page.locator(".wx-last")).toBeVisible();
    await look("бастау, нәтижесі бар");
    expect(bad).toEqual([]);
    await context.close();
  });
  test(`қайталаудың көрінісі мен қолжетімділігі: ${w} px, ${scheme}`, async ({ browser }) => {
    test.setTimeout(120_000);
    const { context, page, bad, look } = await auditor(browser, w, scheme);
    await open(page, context, "review.html");
    await look("бос");
    await page.evaluate((k) => { const srs = {}; Object.keys(AO17Exam.pool(AO17Bank.business).terms).slice(0, 40).forEach((id, i) => { srs[id] = { box: 1 + (i % 5), due: AO17Exam.day((i % 9) - 1), n: 1 }; }); localStorage.setItem(k, JSON.stringify({ fmt: { srs } })); }, KEY);
    await page.reload();
    await page.locator(".wx-new summary").click();
    await look("қайталау");
    await page.click("[data-start]");
    await look("карточка");
    await page.click("[data-stop]");
    await page.check("[data-type]");
    await page.click("[data-start]");
    await page.fill("#wx-t", "басқа");
    await look("теру");
    await page.keyboard.press("Enter");
    await look("жауабы");
    expect(bad).toEqual([]);
    await context.close();
  });
}
