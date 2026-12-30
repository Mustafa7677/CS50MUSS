// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// AO17 Global IT Academy: кәсіби бағдарламалар (tools/academy/programs.py, academy/pro/) және AI & Business Automation академиясы
// (tools/academy/automation.py, assets/js/automation.js). Тексереміз: 10 бағдарлама мен сандар бір дерек көзінен (990 сабақ, 2970 сағат),
// әр бағдарлама өз технология академиясының бетінде; 1-модульдің 10 сабағы 7 кезеңнен тұрады; сегіз құрал нақты нәтиже береді,
// «Автоматтандыру ұсынысы» құралдардың дерегінен белгіленеді («ao17:automation»); басты бет, мәзір, футер; 360px және axe.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { blockFonts, collectErrors } = require("../support/helpers");

const ROOT = path.resolve(__dirname, "../..");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const IDS = Array.from({ length: 10 }, (_, i) => `a${String(i + 1).padStart(2, "0")}`);
const PROGS = ["ai-llm", "fullstack", "automation", "data-eng", "cloud", "cyber", "mobile", "qa", "data-sci", "embedded"];
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const store = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("ao17:automation") || "{}"));
const links = (f, main) => {
  for (const [, h] of main.matchAll(/href="([^"]+)"/g)) {
    if (/^(https?:|mailto:)/.test(h)) continue;
    if (h.startsWith("#")) { expect(main.includes(`id="${h.slice(1)}"`), `${f} ${h}`).toBe(true); continue; }
    expect(fs.existsSync(path.join(ROOT, path.dirname(f), h.split("#")[0].split("?")[0])), `${f} ${h}`).toBe(true);
  }
};

test("кәсіби бағдарламалар: 10 бағдарлама, 990 сабақ, сілтемелер бар файлға апарады; әр бағдарлама өз академиясының бетінде", () => {
  const hub = read("academy/pro/index.html");
  expect(hub).toContain("<li><b>10</b><span>бағдарлама</span></li><li><b>990</b><span>сабақ (жоспар)</span></li><li><b>2970</b><span>сағат (жоспар)</span></li><li><b>30</b><span>ашық сабақ</span></li>");
  expect([...hub.matchAll(/<li class="pro-card"[^>]*><a class="pro-cl" href="\.\.\/\.\.\/academy\/pro\/([a-z-]+)\.html"/g)].map((m) => m[1])).toEqual(PROGS);
  expect(hub.replace(/<\/?span[^>]*>/g, "")).toContain("GitHub Pages");   // «GitHub Pages-та» жолдың соңында бөлінбейді: span.nb
  expect(hub).toMatch(/аккредит/);
  let sum = 0;
  for (const f of ["academy/pro/index.html", ...PROGS.map((p) => `academy/pro/${p}.html`)]) {
    const html = read(f), main = html.slice(html.indexOf("<article"), html.indexOf("</article>"));
    expect(html, f).not.toMatch(/INSIDE TECH|Ұстаз/);
    links(f, main);
    if (f.endsWith("index.html")) continue;
    const n = +(main.match(/<li><b>(\d+)<\/b><span>сабақ<\/span><\/li>/) || [])[1];
    expect(main.match(/<li class="pro-mod/g).length * 10, f).toBe(n);
    sum += n;
  }
  expect(sum).toBe(990);
  // бір тақырып екі жерде жазылмайды: бағдарлама өз академиясының бетінде бөлім ретінде
  for (const [acad, ids] of [["ai", ["ai-llm"]], ["software", ["fullstack"]], ["data", ["data-eng", "data-sci"]], ["cloud", ["cloud"]], ["security", ["cyber"]], ["engineering", ["embedded"]], ["automation", ["automation"]], ["mobile", ["mobile"]], ["qa", ["qa"]]]) {
    const html = read(`academy/${acad}/index.html`);
    for (const id of ids) expect(html, `${acad} ${id}`).toContain(`id="pro-${id}"`);
  }
});

test("1-модуль: 10 сабақ 7 кезеңнен, 5 негізгі + 3 зертхана + тапсырма + жоба; әр сабақта 4 сұрақ, 3 тармақ, бір құрал", () => {
  const tools = new Set(), kinds = [];
  let quiz = 0;
  for (const f of ["index", ...IDS].map((x) => `academy/automation/${x}.html`)) {
    const html = read(f), main = html.slice(html.indexOf("<article"), html.indexOf("</article>"));
    expect(html, f).not.toMatch(/INSIDE TECH|Ұстаз/);
    links(f, main);
    if (f.endsWith("index.html")) continue;
    for (const id of ["mission", "theory", "tool", "practice", "challenge", "debug", "quiz"]) expect(main, `${f} #${id}`).toContain(`id="${id}"`);
    expect(main.match(/<li><a href="#[a-z]+"><b>\d<\/b>/g).length, f).toBe(7);
    expect(main.match(/<small>(\d+) мин<\/small><\/a><\/li>/g).map((x) => +x.match(/\d+/)[0]).reduce((a, b) => a + b), f).toBe(180);
    kinds.push(main.match(/<p class="mk-k">([^·<]+) ·/)[1].trim());
    const qs = main.match(/<fieldset class="mk-q" data-a="\d">/g);
    expect(qs.length, f).toBe(4);
    quiz += qs.length;
    expect(main.match(/data-ck="/g).length, f).toBe(3);
    tools.add(main.match(/data-tool="([a-z]+)"/)[1]);
  }
  expect(kinds).toEqual([...Array(5).fill("Негізгі сабақ"), ...Array(3).fill("Зертхана"), "Күрделі дербес тапсырма", "Модуль жобасы"]);
  expect([...tools].sort()).toEqual(["bottleneck", "matrix", "proposal", "reqs", "roi", "sipoc", "swimlane", "workflow"]);
  const idx = read("academy/automation/index.html");
  expect([...idx.matchAll(/data-mk-lid="(a\d\d)"/g)].map((m) => m[1])).toEqual(IDS);
  expect(idx).toContain(`<li><b>${IDS.length}</b><span>сабақ</span></li><li><b>${quiz}</b><span>тест сұрағы</span></li><li><b>${tools.size}</b><span>интерактив құрал</span></li>`);
  expect(idx.match(/data-pack="/g).length).toBe(7);
  expect(idx).toContain('id="pro-automation"');
});

test("құралдар: SIPOC, as-is картасы, тар жер, матрица, ROI", async ({ page }) => {
  const errors = collectErrors(page);
  // 1. SIPOC: бос пішінде қателер, толтырғанда барлығы ✓
  await page.goto("academy/automation/a01.html");
  const sp = page.locator('[data-tool="sipoc"]');
  await expect(sp.locator("[data-c] li")).toHaveCount(7);
  await expect(sp.locator("[data-c] .is-ok, [data-c] .is-no")).toHaveCount(0);   // бос өріс әлі қате емес: «○»
  await expect(sp.locator("[data-s]")).toContainText("0 / 7");
  await sp.getByRole("button", { name: "Мысалды толтыру" }).click();   // сабақтың мысалы таза өтеді, бірақ пакетке есептелмейді
  await expect(sp.locator("[data-c] .is-ok")).toHaveCount(7);
  expect((await store(page)).sipoc.ok).toBe(false);
  await sp.locator("[name=p]").fill("Хат\nМенеджер\nЖүйеде іздеу, шешім қабылдау, жауап жазу және ақшаны қайтару");
  await expect(sp.locator("[data-c] .is-no")).toHaveCount(3);   // қадам саны, бір сөз, бірнеше әрекет: сабақтың Debug картасы
  await sp.locator("[name=trigger]").fill("Клиент тауар келмегенін хабарлады");
  await sp.locator("[name=s]").fill("Клиент, қойма");
  await sp.locator("[name=i]").fill("Хат, тапсырыс нөмірі");
  await sp.locator("[name=p]").fill("Өтінімді жікте\nТапсырысты тап\nСебебін тексер\nШешім қабылда\nАқшаны қайтар");
  await sp.locator("[name=o]").fill("Ақша 3 жұмыс күні ішінде қайтарылды");
  await sp.locator("[name=c]").fill("Клиент");
  await sp.locator("[name=owner]").fill("Қолдау бөлімінің басшысы");
  await expect(sp.locator("[data-c] .is-no")).toHaveCount(0);
  await expect(sp.locator(".au-sipoc ol li")).toHaveCount(5);
  expect((await store(page)).sipoc.ok).toBe(true);
  // 2. as-is (6-сабақ): бос картадан бастап 6 қадам, шешім мен күту
  await page.goto("academy/automation/a06.html");
  const sw = page.locator('[data-tool="swimlane"]');
  await expect(sw.locator(".au-st")).toHaveCount(0);
  for (const [t, lane, type] of [["Хат жазады", "Клиент", "manual"], ["Нөмірін сұрайды", "Қолдау маманы", "manual"], ["Нөмірді жібереді", "Клиент", "manual"],
    ["Сома шектен көп пе?", "Қолдау маманы", "decision"], ["Растауды күтеді", "Менеджер", "wait"], ["Ақшаны қайтарады", "Бухгалтерия", "manual"]]) {
    await sw.locator("[name=t]").fill(t);
    await sw.locator("[name=lane]").selectOption(lane);
    await sw.locator("[name=type]").selectOption(type);
    await sw.getByRole("button", { name: "Қосу" }).click();
  }
  await expect(sw.locator(".au-st")).toHaveCount(6);
  await expect(sw.locator(".au-st.is-hand")).toHaveCount(5);
  await expect(sw.locator("[data-k]")).toContainText("5 қолдан-қолға беру");
  expect((await store(page)).asis.stats).toMatchObject({ steps: 6, handoffs: 5, waits: 1, decisions: 1 });
  // 3. тар жер (7-сабақ): to-be as-is-тың көшірмесінен; іздеуді автоматтандырғанда қабілет өседі, тар жер көшеді
  await page.goto("academy/automation/a07.html");
  const bn = page.locator('[data-tool="bottleneck"]');
  await expect(bn.locator('[data-tab="to"]')).toHaveAttribute("aria-selected", "true");
  await expect(bn.locator("[data-out] .mk-big")).toContainText("15 өтінім/сағ · тар жер: Тапсырысты үш жүйеден іздеу");
  await expect(bn.locator("[data-out]")).toContainText("кезек ұзара береді: сағатына +22,5 өтінім, 8 сағатта +180 өтінім.");
  await bn.locator('tr[data-i="1"] [name=min]').fill("0.5");
  await expect(bn.locator("[data-out] .mk-big")).toContainText("30 өтінім/сағ · тар жер: Менеджер шешімі, Жауап жазу");
  await expect(bn.locator("[data-out] .mk-tips")).toContainText("15 → 30");
  expect((await store(page)).bn).toMatchObject({ capAs: 15, capTo: 30 });
  await bn.locator('tr[data-i="0"] [name=min]').fill("0");   // 0 минут, бос өріс: Infinity не NaN емес, себебі айтылады
  await expect(bn.locator("[data-w]")).toContainText("0-ден үлкен сан керек");
  await bn.locator('tr[data-i="0"] [name=min]').fill("3");
  await bn.locator('tr[data-i="2"] [name=n]').fill("0");
  await expect(bn.locator("[data-out]")).toContainText("процесс тоқтап тұр");
  await expect(bn.locator("[data-out]")).not.toContainText(/NaN|Infinity|∞/);
  // 4. матрица: үшінші тапсырма қосылады, ұсыныс белгілерден шығады
  await page.goto("academy/automation/a04.html");
  const mx = page.locator('[data-tool="matrix"]');
  await expect(mx.locator("tbody tr").nth(0).locator(".au-dc")).toHaveText("Толық автоматтандыру, ерекше жағдай адамға");
  await expect(mx.locator("tbody tr").nth(1).locator(".au-dc")).toHaveText("Адамның растауымен автоматтандыру");
  await mx.locator("[name=t]").fill("Ашулы клиентке жауап");
  await mx.getByRole("button", { name: "Қосу" }).click();
  await mx.locator("tbody tr").nth(2).locator('[data-k="rule"]').selectOption("2");
  await expect(mx.locator("tbody tr").nth(2).locator(".au-dc")).toHaveText("Тағы 4 баға қой");   // бес баға түгел болмай, ұсыныс шықпайды
  for (const k of ["vol", "data", "stab", "risk"]) await mx.locator("tbody tr").nth(2).locator(`[data-k="${k}"]`).selectOption("4");
  await expect(mx.locator("tbody tr").nth(2).locator(".au-dc")).toHaveText("Автоматтандырма: алдымен процесті стандартта");
  expect((await store(page)).matrix.rows).toHaveLength(3);
  // 5. ROI: мысал сандар сақталмайды; енгізгенде өтелу мерзімі мен нашар сценарий
  await page.goto("academy/automation/a05.html");
  const roi = page.locator('[data-tool="roi"]');
  await expect(roi.locator(".mk-big")).toHaveText("Өтелу мерзімі: 4,3 ай");
  await expect(roi.locator("[data-out]")).toContainText("12 айдағы ROI: 123%");   // 5 460 000 / 4 440 000, сабақтың мысалы
  expect((await store(page)).roi).toBeUndefined();
  await roi.locator("[name=share]").fill("30");
  await expect(roi.locator(".mk-big")).toHaveText("Өтелу мерзімі: 10,3 ай");   // 6600 × 30% × 5 мин = 165 сағ; 412 500 - 120 000 = 292 500 ₸; 3 000 000 / 292 500
  expect((await store(page)).roi.payback).toBeCloseTo(10.26, 1);
  await roi.locator("[name=run]").fill("900000");
  await expect(roi.locator(".mk-big")).toHaveText("Өтелу мерзімі: өтелмейді");
  await expect(roi.locator("p.is-no")).toBeVisible();
  await roi.locator("[name=share]").fill("140");   // шектен тыс мән үнсіз ауыстырылмайды
  await expect(roi.locator("[data-w]")).toContainText("0 - 100 аралығында жаз, есепке 100 алынды");
  expect(errors).toEqual([]);
});

test("Workflow Factory, талаптар және автоматтандыру ұсынысы: пакет құралдардың дерегінен белгіленеді", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("academy/automation/a08.html");
  const wf = page.locator('[data-tool="workflow"]');
  // әдепкі ережеде «жеткізу» кілт сөзі сұрақты жеткізу деп жіктейді: бір қате әрекет
  await wf.getByRole("button", { name: "Іске қосу: 12 өтінім" }).click();
  await expect(wf.locator(".au-log tbody tr")).toHaveCount(12);
  await expect(wf.locator(".mk-kpis li.is-no")).toHaveText("1 қате әрекет");
  await expect(wf.locator(".au-log tr.is-err")).toHaveCount(1);
  await expect(wf.locator(".au-log tr.is-err")).toContainText("Жеткізу ақысы қанша тұрады?");
  const bg = (n) => wf.locator(".au-log tbody tr").nth(n).locator("td").first().evaluate((e) => getComputedStyle(e).backgroundColor);
  expect(await bg(11)).not.toBe(await bg(9));   // «қызыл жол» жұп жолда да қызыл: кестенің ортақ түсі оны басып кетпейді
  // қайталанғанды тексеру өшірулі: №1042 үшін ақша екі рет қайтарылады
  await wf.locator("[name=dedupe]").uncheck();
  await wf.getByRole("button", { name: "Іске қосу: 12 өтінім" }).click();
  await expect(wf.locator(".au-log tr.is-err")).toHaveCount(2);
  await expect(wf.locator(".au-log")).toContainText("ақша екі рет қайтарылды");
  // ереже түзетілді: қате жоқ, 64 000 ₸ растауға кетеді, №1042 қайталанбайды
  await wf.locator("[name=dedupe]").check();
  await wf.locator('[name="kw-delivery"]').fill("курьер, мекенжай, күнін");
  await wf.getByRole("button", { name: "Іске қосу: 12 өтінім" }).click();
  await expect(wf.locator(".mk-kpis li.is-ok")).toHaveText("0 қате әрекет");
  await expect(wf.locator(".mk-kpis li").first()).toHaveText("67% автоматты");
  await expect(wf.locator(".au-log tr.is-skip")).toHaveCount(1);
  await expect(wf.locator(".au-log")).toContainText("64 000 ₸ шектен көп");
  expect((await store(page)).flow).toMatchObject({ errors: 0, auto: 8, human: 3, skip: 1, runs: 3 });
  // талаптар: бұлыңғыр әңгіме өтпейді, үш дұрыс әңгіме сақталады
  await page.goto("academy/automation/a09.html");
  const rq = page.locator('[data-tool="reqs"]');
  await rq.locator("[name=want]").fill("жүйе тез жұмыс істегенін");
  await rq.locator("[name=why]").fill("ыңғайлы болу үшін");
  await rq.locator("[name=crit]").fill("Жүйе жылдам жауап береді");
  await expect(rq.locator("[data-c] .is-no")).toHaveCount(5);   // критерий саны, үлгі, теріс жағдай, өлшем, бұлыңғыр сөз
  await rq.getByRole("button", { name: "Әңгімені сақтау" }).click();
  await expect(rq.locator("[data-l] > li.is-no")).toHaveCount(1);
  for (let i = 1; i <= 3; i++) {
    await rq.locator("[name=role]").selectOption({ index: i % 2 });
    await rq.locator("[name=want]").fill(`өтінімнің тапсырысы автоматты табылғанын (${i})`);
    await rq.locator("[name=why]").fill("үш жүйеде іздеуге 8 минут кетеді");
    await rq.locator("[name=crit]").fill("Берілгені: хатта нөмір бар. Егер нөмір жүйеде болса, онда сомасы 1 минут ішінде қосылады.\nБерілгені: нөмір жүйеде жоқ. Егер іздеу нәтижесіз болса, онда өтінім маманға түседі.");
    await expect(rq.locator("[data-c] .is-no")).toHaveCount(0);
    await rq.getByRole("button", { name: "Әңгімені сақтау" }).click();
  }
  await expect(rq.locator("[data-n]")).toHaveText("Тексеруден өткен әңгіме: 3 / 4. Пакетке кемінде 3 керек.");
  // академия беті: SIPOC, as-is, to-be, матрица, ROI әлі жоқ; flow мен reqs дайын
  await page.goto("academy/automation/index.html");
  await expect(page.locator("[data-mk-pack]")).toHaveText("2 / 7 дайын");
  // ұсыныс жинағы: дайын емес бөлім сабағына сілтейді; JSON жүктеледі
  await page.goto("academy/automation/a10.html");
  const pr = page.locator('[data-tool="proposal"]');
  await expect(pr.locator(".au-parts li.is-ok")).toHaveCount(2);
  await expect(pr.locator('.au-parts li:not(.is-ok) a[href="a01.html#tool"]')).toHaveCount(1);
  await pr.locator("[name=problem]").fill("Клиент өтінімі орта есеппен 8 сағат күтеді");
  await pr.locator("[name=not]").fill("Ашулы клиентпен сөйлесу адамда қалады");
  await pr.locator("[name=risks]").fill("1) аз үлес\n2) қате жіктеу\n3) жүйе тоқтайды");
  await expect(pr.locator("[data-n]")).toHaveText("Толықтығы: 5 / 10");
  const [dl] = await Promise.all([page.waitForEvent("download"), pr.getByRole("button", { name: "JSON-ға жүктеу" }).click()]);
  expect(dl.suggestedFilename()).toBe("ao17-automation-proposal.json");
  const j = JSON.parse(fs.readFileSync(await dl.path(), "utf8"));
  expect(j).toMatchObject({ format: "ao17-automation-proposal", version: 1, workflow: { errors: 0 } });
  expect(j.risks).toHaveLength(3);
  expect(j.parts).toHaveLength(7);
  expect(errors).toEqual([]);
});

test("басты бет, мәзір, футер кәсіби академияға және бағдарламалар картасына апарады", async ({ page }) => {
  // академия карталары каталогта: «Платформа туралы» оларды қайталамайды
  await page.goto("academies.html");
  const card = page.locator('#acat-uni a.acat-card[data-id="automation"]');
  await expect(card).toHaveAttribute("href", "academy/automation/index.html");
  await expect(card.locator(".acat-name")).toHaveText("AI және бизнес автоматтандыру");
  await expect(card.locator(".acat-facts")).toHaveText(/^10\s+сабақ\s*8\s+құрал/);
  // академияның тура сілтемесі енді футерде емес, басты беттің академиялар тізімінде
  expect(await (await page.request.get("index.html")).text()).toMatch(/<a class="hw-ac" href="academy\/automation\/index\.html"[^\n]*<span class="hw-an">AI және бизнес автоматтандыру<\/span>/);
  await page.click(".course-pill");
  await expect(page.locator('.course-menu .cm-ac[href$="academy/automation/index.html"]')).toHaveCount(1);
  await expect(page.locator('.course-menu .cm-more a[href$="academy/pro/index.html"]')).toHaveCount(1);
  // сабақтың «Академиялар» сілтемесі басты беттегі кәсіби академиялар блогына
  await page.goto("academy/automation/a01.html");
  await expect(page.locator(".ac-crumb a").first()).toHaveAttribute("href", "../../academies.html?g=uni");
});

test("360px: хаб, бағдарлама беті, академия мен сабақтар көлденең жылжымайды; axe таза", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, reducedMotion: "reduce" });
  await blockFonts(ctx);
  const page = await ctx.newPage();
  const pages = ["academy/pro/index.html", "academy/pro/automation.html", "academy/pro/mobile.html", "academy/ai/index.html", "academy/automation/index.html", ...IDS.map((x) => `academy/automation/${x}.html`)];
  for (const u of pages) {
    await page.goto(u);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), u).toBe(true);
  }
  for (const u of ["academy/pro/index.html", "academy/pro/automation.html", "academy/automation/index.html", "academy/automation/a02.html", "academy/automation/a07.html", "academy/automation/a08.html", "academy/automation/a10.html"]) {
    await page.goto(u);
    if (u.endsWith("a08.html")) await page.getByRole("button", { name: "Іске қосу: 12 өтінім" }).click();
    await page.addScriptTag({ content: AXE });
    const v = await page.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
      .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
    expect(v, u).toEqual([]);
  }
  await ctx.close();
});
