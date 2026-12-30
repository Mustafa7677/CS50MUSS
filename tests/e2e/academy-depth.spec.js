// © 2026 AO17 командасы. All Rights Reserved.
// AO17 CS Universe: тереңдік қабаты (tools/academy/ldepth.py, docs/EXPLANATION-STANDARD.md, 7-бөлім) - 10 деңгей
// навигаторы, оқу жолдары, жаңа бөлімдердің орны мен мазмұн тізімі, зертхана (болжа - өлше - бақыла - түсіндір - тексер),
// «ойлау қатесін тап», «шын ба, жалған ба», тар экран мен қолжетімділік. Үлгі сабақ: «Екілік іздеу» (m09.l02); жаңа зертхана
// түрлері: «Позициялық санау жүйелері» (m05.l02, bits), «Рекурсия» (m07.l05, fib), «Көрсеткіштер» (m11.l02, ptr).
const { test, expect } = require("@playwright/test");
const path = require("path");
const { execFileSync } = require("child_process");
const { ROOT, blockFonts, collectErrors, addAxe } = require("../support/helpers");

const URL = "academy/m09/l02.html";
const KEY = "cs50kz:academy:depth";
const NB = "\u00a0";
const g = (s) => s.replace(/ /g, NB);  // беттегі сандар бөлінбейтін бос орынмен топталады
async function open(page, url = URL) {
  await blockFonts(page.context());
  await page.context().route(/cdn\.jsdelivr\.net|unpkg\.com|supabase\.co/, (r) => r.abort());
  await page.goto(url);
  await expect(page.locator(".ad-paths")).toBeVisible();
}
const rows = (loc) => loc.locator("tbody tr").evaluateAll((tr) => tr.map((r) => [...r.cells].map((c) => c.textContent)));

test("тереңдік (CS): деректер тексерістен өтеді, бет дерекпен сәйкес (ldepth.py)", () => {
  const out = execFileSync("python3", [path.join(ROOT, "tools/academy/ldepth.py")], { encoding: "utf8" });
  expect(out).toMatch(/тереңдік \(CS\): \d+ сабақ сәйкес/);
});

test("навигатор: 10 деңгей бар бөлімдерге апарады, жаңа бөлімдер стандарттағы орнында, мазмұн тізімі бөлім әрпімен", async ({ page }) => {
  const errs = collectErrors(page);
  await open(page);
  const nav = page.locator("nav.ad-depth");
  await expect(nav).toHaveAttribute("data-key", "m09.l02");
  expect(await nav.locator(".ad-n").allTextContents()).toEqual(["01", "02", "03", "04", "05", "06", "07", "08", "09", "10"]);
  expect(await nav.locator(".ad-name").allTextContents()).toEqual(["Интуиция", "Неге керек", "Шығу тегі", "Көрнекі бейне", "Механизм", "Формаль теория", "Қорытып шығару", "Тәжірибе", "Қолданыс", "Шеберлік"]);
  const hrefs = await nav.locator("li[data-lv] a").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  expect(hrefs).toEqual(["#s-c", "#warmup", "#origin", "#s-e", "#s-f", "#s-d", "#s-j", "#lab", "#apply", "#mastery"]);
  for (const h of hrefs) await expect(page.locator(h)).toHaveCount(1);
  // навигатор - тақырыптан кейін, фильмнен бұрын; жаңа бөлімдер - бар бөлімдердің арасында (ldepth.AFTER)
  expect(await page.evaluate(() => !!(document.querySelector("nav.ad-depth").compareDocumentPosition(document.getElementById("s-film")) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  const ids = await page.locator("article section[id]").evaluateAll((els) => els.map((e) => e.id).filter((id) => id !== "s-film" && id !== "s-comic"));
  expect(ids).toEqual(["s-a", "s-b", "warmup", "s-c", "origin", "s-d", "s-e", "s-f", "s-g", "lab", "s-h", "s-i", "s-j", "apply", "s-k", "mastery", "s-l", "s-m", "s-n", "wl-play"]);
  // мазмұн тізімі беттегі ретпен; белгісі - бөлімнің өз әрпі не деңгей нөмірі, бөлім тақырыбындағы белгімен бірдей
  const toc = await page.locator(".ac-toc li a").evaluateAll((as) => as.map((a) => [a.getAttribute("href"), a.dataset.k, getComputedStyle(a, "::before").content]));
  expect(toc.map((t) => t[0])).toEqual(["#s-film", ...ids.map((id) => "#" + id)]);
  for (const [h, k, before] of toc.slice(1)) {
    expect(before, h).toBe(`"${k}"`);
    if (h === "#wl-play") { expect(k).toBe("•"); continue; }   // «Ойын мен карточка» (winglite.py): комикс сияқты әріпсіз, соңында
    expect(await page.locator(`${h} > h2 > .ac-n`).textContent(), h).toBe(k);
  }
  await expect(page.locator("#lab > h2 > .ad-lv")).toHaveText("08");
  // «Алдымен қолмен»: шешім әдепкіде жабық, қорытындысы зертхананың жауабын (10⁶ → 20) алдын ала айтпайды
  await expect(page.locator("#warmup details.ad-wsol")).not.toHaveAttribute("open", "");
  await expect(page.locator("#warmup details.ad-wsol ol li").first()).toBeHidden();
  expect(await page.locator("#warmup .ad-take").textContent()).not.toMatch(/1 000 000|20 тексеру|20 сұрақ/);
  await page.locator("#warmup summary").click();
  await expect(page.locator("#warmup details.ad-wsol ol li")).toHaveCount(4);
  // шығу тегі - уақыт сызығы, қолданыс - кемінде 3 сала және сабақтың өз кіріспесі
  expect(await page.locator(".ad-timeline > li").count()).toBeGreaterThanOrEqual(5);
  expect(await page.locator(".ad-apply-i").count()).toBeGreaterThanOrEqual(3);
  await expect(page.locator("#apply > h2 + p")).toHaveText(/^Салалар әртүрлі, сұрақ біреу: /);
  expect(errs).toEqual([]);
});

test("мазмұн тізімі: фильм мен комикс әріптерді жылжытпайды (бұрын A фильмге тиіп, бөлімдер бір әріп жылжитын)", async ({ page }) => {
  await blockFonts(page.context());
  await page.goto("academy/m01/l01.html");
  await expect(page.locator(".ac-toc a[href='#s-comic']")).toHaveCount(1);
  const marks = await page.locator(".ac-toc li a").evaluateAll((as) => as.map((a) => getComputedStyle(a, "::before").content));
  expect(marks.slice(0, 4)).toEqual(['"▶"', '"•"', '"A"', '"B"']);
  for (const k of "abcdefghijklmn") expect(await page.locator(`.ac-toc a[href="#s-${k}"]`).getAttribute("data-k")).toBe(k.toUpperCase());
  // тереңдігі жоқ сабақта қабат жоқ, оның файлдары жүктелмейді
  await expect(page.locator("nav.ad-depth")).toHaveCount(0);
  await expect(page.locator('script[src$="ao-depth.js"], link[href$="ao-depth.css"]')).toHaveCount(0);
});

test("оқу жолы мен «қаралды» белгісі сақталады, бүлінген сақтау бетті сындырмайды", async ({ page }) => {
  const errs = collectErrors(page);
  await open(page);
  const nav = page.locator("nav.ad-depth");
  const btn = (p) => nav.locator(`.ad-paths button[data-path="${p}"]`);
  await expect(btn("full")).toHaveAttribute("aria-pressed", "true");
  await expect(nav.locator("li.is-off")).toHaveCount(0);
  await expect(nav.locator(".ad-prog")).toContainText("Таңдалған жол: 10 деңгей. Қаралғаны:");
  await btn("quick").click();
  await expect(btn("quick")).toHaveAttribute("aria-pressed", "true");
  await expect(btn("full")).toHaveAttribute("aria-pressed", "false");
  expect(await nav.locator("li:not(.is-off)").evaluateAll((li) => li.map((l) => +l.dataset.lv))).toEqual([1, 2, 4, 9]);
  await expect(nav.locator(".ad-prog")).toContainText("Таңдалған жол: 4 деңгей (01, 02, 04, 09). Қаралғаны:");
  // жолдан тыс деңгей күңгірт түспен (мөлдірлікпен емес - контраст сақталады), сипаттамасы жасырылады
  await expect(nav.locator('li[data-lv="3"] .ad-d')).toBeHidden();
  await expect(nav.locator('li[data-lv="4"] .ad-d')).toBeVisible();
  expect(await nav.locator('li[data-lv="3"]').evaluate((li) => getComputedStyle(li).opacity)).toBe("1");
  await btn("uni").click();
  expect(await nav.locator("li:not(.is-off)").evaluateAll((li) => li.map((l) => +l.dataset.lv))).toEqual([5, 6, 7, 8, 10]);
  await btn("quick").click();
  await page.reload();
  await expect(btn("quick")).toHaveAttribute("aria-pressed", "true");
  expect(JSON.parse(await page.evaluate((k) => localStorage.getItem(k), KEY)).path).toBe("quick");
  // бөлім экранның жоғарғы жартысына жетсе - деңгей «қаралды», бұл сабақтың кілтімен сақталады
  await page.evaluate(() => document.getElementById("origin").scrollIntoView({ block: "start" }));
  await expect(nav.locator('li[data-lv="3"]')).toHaveClass(/is-seen/);
  await expect.poll(async () => JSON.parse(await page.evaluate((k) => localStorage.getItem(k), KEY)).seen["m09.l02"]).toContain(3);
  await page.reload();
  await expect(nav.locator('li[data-lv="3"]')).toHaveClass(/is-seen/);
  // бүлінген сақтау: әдепкі жол, «қаралды» жоқ, қате жоқ (беттің басына ораламыз - әйтпесе бөлім қайта «қаралады»)
  // html { scroll-behavior: smooth }: жай scrollTo анимациямен жүреді, ал reload жолдағы аралық орынды сақтап қалпына келтіреді
  // (сонда бөлімдер қайта «қаралады»). Сондықтан бірден ораламыз және басына жеткенін күтеміз.
  // reload-тан кейін браузер сақталған орынды біраз уақыт ақырын түзетіп тұрады (бірнеше пиксель): бір рет scrollTo
  // соған ұтылып қалады, сондықтан басына жеткенше қайталаймыз.
  await expect.poll(() => page.evaluate(() => new Promise((ok) => {
    window.scrollTo({ top: 0, behavior: "instant" });
    requestAnimationFrame(() => requestAnimationFrame(() => ok(window.scrollY)));
  }))).toBe(0);
  await page.evaluate((k) => localStorage.setItem(k, JSON.stringify({ path: "x", seen: { "m09.l02": "бұзық" } })), KEY);
  await page.reload();
  await expect(btn("full")).toHaveAttribute("aria-pressed", "true");
  await expect(nav.locator("li.is-seen")).toHaveCount(0);
  await page.evaluate((k) => localStorage.setItem(k, "{бұзық json"), KEY);
  await page.reload();
  await expect(btn("full")).toHaveAttribute("aria-pressed", "true");
  expect(errs).toEqual([]);
});

test("зертхана: болжам міндетті, өлшеу n ретімен, қате болжамның себебі, дәл болжам, сұрыпталмаған тізім егізі", async ({ page }) => {
  const errs = collectErrors(page);
  await open(page);
  const lab = page.locator(".ad-lab");
  const rev = lab.locator("[data-lab-reveal]");
  const guess = async (v) => { await lab.locator("input[name=p]").fill(v); await lab.locator(".ad-lab-pred button").click(); };
  await expect(rev).toBeDisabled();
  await expect(lab.locator(".ad-lab-need")).toBeVisible();

  // сан емес болжам - нақты нұсқау; бос орынмен топталған сан да қабылданады
  await guess("көп");
  await expect(lab.locator(".ad-lab-fb")).toContainText("Сан енгізіңіз");
  await expect(lab.locator(".ad-lab-fb")).toHaveClass(/bad/);
  await guess("1 000 000");
  await expect(lab.locator(".ad-lab-fb")).toHaveText("Болжамыңыз бекітілді: 1 000 000. Енді өлшеңіз.");

  // өлшеу: әр n бір рет, жолдар n-нің өсу ретімен; батырма басылған күйде (фокуста) қалады
  const ns = lab.locator(".ad-lab-ns button");
  await expect(ns).toHaveCount(6);
  const table = lab.locator(".ad-lab-table").first();
  for (const n of ["1000000", "10", "1000"]) await lab.locator(`.ad-lab-ns [data-n="${n}"]`).click();
  await lab.locator('.ad-lab-ns [data-n="10"]').click();
  await expect(lab.locator('.ad-lab-ns [data-n="10"]')).toHaveAttribute("aria-pressed", "true");
  await expect(lab.locator('.ad-lab-ns [data-n="10"]')).toBeEnabled();
  expect(await rows(table)).toEqual([["10", "10", "4"], ["1000", "1000", "10"], [g("1 000 000"), g("1 000 000"), "20"]]);
  await expect(rev).toBeEnabled();
  await expect(lab.locator(".ad-lab-need")).toBeHidden();

  // қате болжам: деректегі себеп (сызықтық іздеу), өлшеу нәтижесі ашылады
  await rev.click();
  await expect(lab.locator(".ad-lab-truth")).toBeVisible();
  await expect(lab.locator(".ad-lab-res")).toHaveClass(/bad/);
  await expect(lab.locator(".ad-lab-res")).toContainText("Айырманың себебін «Түсіндір» қадамы көрсетеді.");
  expect(await lab.locator("[data-wrong]:visible").evaluateAll((ps) => ps.map((p) => p.dataset.wrong))).toEqual(["1000000"]);
  // жаңа болжам ескі салыстыруды жасырады
  await guess("19");
  await expect(lab.locator(".ad-lab-truth")).toBeHidden();
  await expect(lab.locator("[data-wrong]:visible")).toHaveCount(0);
  await expect(lab.locator(".ad-lab-res")).toBeHidden();
  await rev.click();
  expect(await lab.locator("[data-wrong]:visible").evaluateAll((ps) => ps.map((p) => p.dataset.wrong))).toEqual(["19"]);
  await expect(lab.locator('[data-wrong="19"]')).toContainText("соңғы тексеруді ұмыттыңыз");
  // деректе жоқ қате болжам - тек жалпы түсіндіру
  await guess("7");
  await rev.click();
  await expect(lab.locator("[data-wrong]:visible")).toHaveCount(0);
  await expect(lab.locator(".ad-lab-res")).toHaveClass(/bad/);
  // дәл болжам (үтірмен жазылса да)
  await guess("20,0");
  await rev.click();
  await expect(lab.locator(".ad-lab-res")).toHaveClass(/ok/);
  await expect(lab.locator(".ad-lab-res")).toHaveText("Болжамыңыз: 20. Дәл таптыңыз.");
  await expect(lab.locator("[data-wrong]:visible")).toHaveCount(0);

  // барлық n: n он есе өскенде сызықтық іздеу он есе, екілік іздеу 3 не 4 тексеруге өседі
  for (let i = 0; i < 6; i++) await ns.nth(i).click();
  const all = await rows(table);
  expect(all).toEqual([["10", "10", "4"], ["100", "100", "7"], ["1000", "1000", "10"], [g("10 000"), g("10 000"), "14"],
    [g("100 000"), g("100 000"), "17"], [g("1 000 000"), g("1 000 000"), "20"]]);
  const bin = all.map((r) => +r[2]);
  expect(bin.slice(1).map((v, i) => v - bin[i])).toEqual([3, 3, 4, 3, 3]);

  // егізі: араластырылған тізім - табылғаны аз, үлесі n өскенде кемиді; кесте тұрақты (seed), қайта басу сол нәтиже
  const tw = lab.locator("[data-twin-table]");
  await expect(tw).toBeHidden();
  await expect(lab.locator(".ad-lab-twin-why")).toBeHidden();
  await lab.locator("[data-lab-twin]").click();
  const twin = [["10", "5", "50%"], ["100", "7", "7%"], ["1000", "11", "1,1%"], [g("10 000"), "13", "0,13%"], [g("100 000"), "22", "0,022%"]];
  expect(await rows(tw)).toEqual(twin);
  await expect(lab.locator(".ad-lab-twin-why")).toBeVisible();
  await lab.locator("[data-lab-twin]").click();
  expect(await rows(tw)).toEqual(twin);
  expect(errs).toEqual([]);
});

test("шеберлік: әр қате нұсқа өз ойлау қатесін атайды, тексеру сұрағы дұрыс жауаптан кейін; тұжырымдар", async ({ page }) => {
  const errs = collectErrors(page);
  await open(page);
  const qs = page.locator(".ad-diag");
  await expect(qs).toHaveCount(4);
  for (let i = 0; i < 4; i++) {
    const q = qs.nth(i);
    await expect(q.locator("button[data-ok]")).toHaveCount(1);
    const wrong = q.locator("button:not([data-ok])");
    await expect(wrong).toHaveCount(3);
    await expect(q.locator(".ad-diag-follow")).toBeHidden();
    for (let j = 0; j < 3; j++) {
      const b = wrong.nth(j);
      await b.click();
      await expect(b).toHaveAttribute("aria-pressed", "true");
      await expect(b).toHaveClass(/is-bad/);
      const fb = q.locator(`.ad-diag-fb[data-fb="${await b.getAttribute("data-o")}"]`);
      await expect(fb).toBeVisible();
      await expect(fb).toContainText("Ойлау қатесі:");
      await expect(q.locator(".ad-diag-fb:visible")).toHaveCount(1);
      await expect(q.locator(".ad-diag-follow")).toBeHidden();
    }
    await q.locator("button[data-ok]").click();
    await expect(q.locator(".ad-diag-fb.ok")).toBeVisible();
    await expect(q.locator(".ad-diag-fb:visible")).toHaveCount(1);
    await expect(q.locator("button.is-bad")).toHaveCount(0);
    await expect(q.locator(".ad-diag-follow")).toBeVisible();
  }
  // дұрыс жауаптың орны сұрақтан сұраққа жылжиды (бәрі бір орында болса, оқушы орнын жаттап алар еді)
  const pos = await qs.evaluateAll((d) => d.map((q) => [...q.querySelectorAll(".ad-diag-opts button")].findIndex((b) => b.hasAttribute("data-ok"))));
  expect(new Set(pos).size).toBeGreaterThan(1);
  // тұжырымдар: 2 шын, 2 жалған; қате таңдау - «Қате.», дұрысы - «Дұрыс.», түсіндірме екі жағдайда да ашылады
  const cl = page.locator(".ad-claim");
  expect(await cl.evaluateAll((c) => c.map((x) => x.dataset.v))).toEqual(["1", "0", "0", "1"]);
  for (let i = 0; i < 4; i++) {
    const c = cl.nth(i), v = await c.getAttribute("data-v");
    await expect(c.locator(".ad-claim-fb p")).toBeHidden();
    await c.locator(`button[data-v="${v === "1" ? "0" : "1"}"]`).click();
    await expect(c).toHaveClass(/is-bad/);
    await expect(c.locator(".ad-claim-r")).toHaveText("Қате.");
    await expect(c.locator(".ad-claim-fb p")).toBeVisible();
    await c.locator(`button[data-v="${v}"]`).click();
    await expect(c).toHaveClass(/is-ok/);
    await expect(c.locator(".ad-claim-r")).toHaveText("Дұрыс.");
  }
  expect(errs).toEqual([]);
});

// жаңа зертхана түрлері (ldepth.KINDS): bits, fib, ptr - сандар Python көшірмесімен бірдей (ldepth.py тексереді)
const NEWLABS = [
  { url: "academy/m05/l02.html", key: "m05.l02", wrong: ["19", "Разрядтар 2⁰-ден басталады"], right: "20",
    rows: [["10", "2", "4", "1"], ["100", "3", "7", "2"], ["1000", "4", "10", "3"], [g("10 000"), "5", "14", "4"], [g("100 000"), "6", "17", "5"], [g("1 000 000"), "7", "20", "5"]],
    twin: [["4", "15", "0"], ["8", "255", "0"], ["16", g("65 535"), "0"], ["32", g("4 294 967 295"), "0"]] },
  { url: "academy/m07/l05.html", key: "m07.l05", wrong: ["49", "мемоизациямен"], right: "240000", near: true,
    rows: [["5", "5", "15"], ["10", "55", "177"], ["15", "610", "1973"], ["20", "6765", g("21 891")], ["25", g("75 025"), g("242 785")], ["30", g("832 040"), g("2 692 537")]],
    twin: [["10", "177", "19"], ["20", g("21 891"), "39"], ["30", g("2 692 537"), "59"], ["40", g("331 160 281"), "79"], ["50", g("40 730 022 147"), "99"]] },
  { url: "academy/m11/l02.html", key: "m11.l02", wrong: ["1005", "5 байт қостыңыз"], right: "1020",
    rows: [["1", "1001", "1004", "1008"], ["2", "1002", "1008", "1016"], ["3", "1003", "1012", "1024"], ["5", "1005", "1020", "1040"], ["10", "1010", "1040", "1080"]],
    twin: [["1", "01 00 00 00", "1"], ["258", "02 01 00 00", "2"], [g("65 536"), "00 00 01 00", "0"], [g("1 000 000"), "40 42 0F 00", "64"]] },
  { url: "academy/c08/l01.html", key: "c08.l01", wrong: ["250", "10-ға көбейттіңіз"], right: "205",
    rows: [["1", "1", "9"], ["2", "2", "13"], ["5", "5", "25"], ["10", "10", "45"], ["20", "20", "85"], ["50", "50", "205"]],
    twin: [["10", "55", "55"], ["20", "210", "210"], ["22", "253", "253"], ["23", "276", "20"], ["30", "465", "209"]] },
];
for (const L of NEWLABS) {
  test(`жаңа зертхана (${L.key}): өлшеу кестесі, қате болжамның себебі, дұрыс болжам, егіз кесте; 360px`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 760 } });
    const page = await ctx.newPage();
    const errs = collectErrors(page);
    await open(page, L.url);
    await expect(page.locator("nav.ad-depth")).toHaveAttribute("data-key", L.key);
    await expect(page.locator("nav.ad-depth li[data-lv]")).toHaveCount(10);
    for (const id of ["warmup", "origin", "lab", "apply", "mastery"]) await expect(page.locator(`#${id}`)).toHaveCount(1);
    const lab = page.locator(".ad-lab");
    const guess = async (v) => { await lab.locator("input[name=p]").fill(v); await lab.locator(".ad-lab-pred button").click(); };
    const ns = lab.locator(".ad-lab-ns button");
    await expect(ns).toHaveCount(L.rows.length);
    await guess(L.wrong[0]);
    for (let i = L.rows.length - 1; i >= 0; i--) await ns.nth(i).click();
    expect(await rows(lab.locator(".ad-lab-table").first())).toEqual(L.rows);
    await lab.locator("[data-lab-reveal]").click();
    await expect(lab.locator(".ad-lab-res")).toHaveClass(/bad/);
    await expect(lab.locator(`[data-wrong="${L.wrong[0]}"]`)).toBeVisible();
    await expect(lab.locator(`[data-wrong="${L.wrong[0]}"]`)).toContainText(L.wrong[1]);
    await guess(L.right);
    await lab.locator("[data-lab-reveal]").click();
    await expect(lab.locator(".ad-lab-res")).toHaveClass(/ok/);
    await expect(lab.locator(".ad-lab-res")).toContainText(L.near ? "Өте жақын таптыңыз." : "Дәл таптыңыз.");
    await lab.locator("[data-lab-twin]").click();
    expect(await rows(lab.locator("[data-twin-table]"))).toEqual(L.twin);
    await expect(lab.locator(".ad-lab-twin-why")).toBeVisible();
    // ойлау қатесі: әр сұрақта бір дұрыс жауап, тексеру сұрағы тек содан кейін
    const qs = page.locator(".ad-diag");
    expect(await qs.count()).toBeGreaterThanOrEqual(3);
    await qs.first().locator("button:not([data-ok])").first().click();
    await expect(qs.first().locator(".ad-diag-fb.bad:visible")).toContainText("Ойлау қатесі:");
    await qs.first().locator("button[data-ok]").click();
    await expect(qs.first().locator(".ad-diag-follow")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    const tables = await lab.locator(".ad-lab-table").evaluateAll((ts) => ts.map((t) => t.scrollWidth - t.clientWidth));
    expect(tables.every((d) => d <= 0), tables.join(",")).toBe(true);
    expect(errs).toEqual([]);
    await ctx.close();
  });
}

for (const [w, scheme] of [[360, "dark"], [390, "light"]]) {
  test(`тар экран (${w}px, ${scheme}): көлденең жылжу жоқ, қабаттың блоктары экранда, қолжетімділік (axe)`, async ({ browser }) => {
    test.setTimeout(120_000);
    const ctx = await browser.newContext({ viewport: { width: w, height: 760 }, colorScheme: scheme, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    const errs = collectErrors(page);
    await open(page);
    await page.locator('.ad-paths button[data-path="uni"]').click();
    await page.locator("#warmup summary").click();
    const lab = page.locator(".ad-lab");
    await lab.locator("input[name=p]").fill("19");
    await lab.locator(".ad-lab-pred button").click();
    const ns = lab.locator(".ad-lab-ns button");
    for (let i = 0; i < 6; i++) await ns.nth(i).click();
    await lab.locator("[data-lab-reveal]").click();
    await lab.locator("[data-lab-twin]").click();
    await page.locator(".ad-diag").first().locator("button:not([data-ok])").first().click();
    await page.locator(".ad-diag").nth(1).locator("button[data-ok]").click();
    await page.locator(".ad-claim").first().locator('button[data-v="1"]').click();
    await page.locator(".ad-claim").nth(1).locator('button[data-v="1"]').click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    const wide = await page.evaluate(() => [...document.querySelectorAll(".ad-depth, .ad-sec, .ad-timeline, .ad-lab, .ad-lab-table, .ad-apply, .ad-diag, .ad-claim")]
      .filter((e) => e.getBoundingClientRect().right > document.documentElement.clientWidth + 0.5).map((e) => e.className));
    expect(wide).toEqual([]);
    // кестелер өз ішінде де жылжымайды: 1 000 000 жолы толық көрінеді
    const tables = await lab.locator(".ad-lab-table").evaluateAll((ts) => ts.map((t) => t.scrollWidth - t.clientWidth));
    expect(tables.every((d) => d <= 0), tables.join(",")).toBe(true);
    // деңгей белгісі бір жолда (тақырып екі жолға бөлінсе де «08» сығылмайды)
    const badge = await page.locator("#lab .ad-lv").evaluate((b) => b.getBoundingClientRect().height);
    expect(badge).toBeLessThan(32);
    await addAxe(page);
    const v = await page.evaluate(async () =>
      (await axe.run(document.querySelector(".ac-lesson"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
        .filter((x) => x.impact === "serious" || x.impact === "critical")
        .map((x) => `${x.id} (${x.nodes.length}): ${x.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`));
    expect(v, v.join("\n")).toEqual([]);
    expect(errs).toEqual([]);
    await ctx.close();
  });
}
