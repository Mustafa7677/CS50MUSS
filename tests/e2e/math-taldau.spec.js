// © 2026 AO17 командасы. All Rights Reserved.
// «Есеп талдау» (math/taldau.html, math/taldau-<тарау>.html): хаб, қадамдап талдау, өз жауабын тексеру, қатесін тап, тәсілді таңда, бақылау жұмысы,
// топқа парақ (басып шығару, CSV), тақта режимі, JavaScript-сіз мәтін, телефон, қолжетімділік. Нұсқаулық: docs/MATH-TALDAU.md.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { ROOT, blockFonts, collectErrors, addAxe } = require("../support/helpers");

const PAGE = "math/taldau-kompleks.html", KEY = "cs50kz:math:taldau", TEST = "cs50kz:math:taldau-test";
const DATA = Object.fromEntries(fs.readdirSync(path.join(ROOT, "assets/data")).filter((f) => /^math-taldau-\w+\.js$/.test(f) && fs.existsSync(path.join(ROOT, "math", f.replace("math-", "").replace(".js", ".html")))).map((f) => {
  const s = fs.readFileSync(path.join(ROOT, "assets/data", f), "utf8");
  return [f.slice(12, -3), JSON.parse(s.slice(s.indexOf('"] = ') + 5, s.lastIndexOf(";")))];
}));
const D = DATA.kompleks, TYPES = D.t.map((t) => t.id);

async function open(page, hash, url) {
  await blockFonts(page.context());
  await page.goto((url || PAGE) + (hash || ""));
  await page.waitForFunction(() => window.CS50KZ_MATH && window.CS50KZ_MATH.ready && !document.querySelector("#mt-app[hidden]"));
}
/** Есептің браузердегі дерегі: шарты, қадамдары, кілттерінің дұрыс жазылуы. */
const task = (page, type, n) => page.evaluate(([type, n]) => {
  const ch = window.CS50KZ_TALDAU_UI.chapter("kompleks", window.CS50KZ_TALDAU.kompleks), t = ch.find(type).task(n);
  const show = (k) => { const w = (e) => (Array.isArray(e) ? `(${e.join("; ")})` : e); return k.k === "choice" ? k.a : k.k === "vec" ? w(k.a) : Array.isArray(k.a) ? k.a.map(w).join("; ") : k.a; };
  return { q: t.q, steps: t.steps.map((s) => ({ h: s.h, ask: !!s.ask, why: !!s.why })), keys: t.keys.map((k) => ({ k: k.k, v: show(k) })), bad: ch.find(type).trap[2] };
}, [type, n]);
/** Жауап өрістерін толтыру (таңдау кілтінде - дұрыс нұсқасын белгілеу). */
async function answer(scope, keys, wrong) {
  for (let i = 0; i < keys.length; i++) {
    const f = scope.locator(".mt-f").nth(i);
    if (keys[i].k === "choice") await f.locator(`input[value="${wrong ? (keys[i].v ? 0 : 1) : keys[i].v}"]`).check();
    else await f.locator("input.mt-i").fill(wrong ? "777" : String(keys[i].v));
  }
}
const saved = (page, k) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || "null"), k);
const wide = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

// ------------------------------------------------------------------ хаб және кіру жолдары
test("хаб: санақ деректен, карточкалар, іздеу, ілгерілеу, мұғалімге өту", async ({ page }) => {
  await page.addInitScript(([k]) => localStorage.setItem(k, JSON.stringify({ "kompleks.muavr": { ok: [1, 7], v: 8, t: 5 } })), [KEY]);
  const errs = collectErrors(page), slugs = Object.keys(DATA), types = slugs.reduce((n, s) => n + DATA[s].t.length, 0);
  await blockFonts(page.context());
  await page.goto("math/taldau.html");
  await expect(page.locator("#mt-s")).toBeVisible();
  await expect(page.locator(".mt-meta")).toContainText(`${slugs.length} тарау, ${types} есеп түрі, ${types * 30} есеп`);
  await expect(page.locator(".mt-card")).toHaveCount(slugs.length);
  await expect(page.locator('.mt-card[data-slug="kompleks"] .mt-csub')).toContainText("2 / 270 шешілді");
  await expect(page.locator(".mt-resume a")).toHaveAttribute("href", "taldau-kompleks.html#muavr-8");
  await page.fill("#mt-s", "муавр");
  await expect(page.locator(".mt-all")).toBeHidden();
  await expect(page.locator(".mt-found li a").first()).toHaveAttribute("href", "taldau-kompleks.html#muavr");
  await page.fill("#mt-s", "қққ");
  await expect(page.locator("#mt-find [role=status]")).toContainText("Ештеңе табылмады");
  await page.fill("#mt-s", "");
  await expect(page.locator(".mt-all")).toBeVisible();
  await page.selectOption("#mt-tc", "kompleks");
  await page.click("text=Топқа парақ дайындау");
  await expect(page).toHaveURL(/taldau-kompleks\.html#paraq$/);
  await expect(page.locator(".ms-sheet")).toBeVisible();
  expect(errs).toEqual([]);
});

test("кіру жолдары: бөлім мәзірі, математика беті, жаттықтырғыш, сабақтағы сілтемелер дерекпен бірдей, сайт іздеуі", async () => {
  const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
  for (const f of ["index", "formulas", "glossary", "practice", "route", "exam", "ubt", "taldau", "taldau-kompleks"]) expect(read(`math/${f}.html`).match(/<nav class="math-subnav".*?<\/nav>/s)[0], f).toContain('href="taldau.html"');
  expect(read("math/practice.html")).toContain('<p class="mx-tallink">');
  expect(read("math/exam.html") + read("math/route.html")).not.toContain("mx-tallink");
  expect(read("math/index.html")).toContain(`<p>${Object.keys(DATA).length} тарау,`);
  for (const f of fs.readdirSync(path.join(ROOT, "math/lectures"))) {
    const n = +f.slice(5, -5), s = read("math/lectures/" + f), want = Object.entries(DATA).flatMap(([slug, d]) => d.t.filter((t) => t.w.includes(n)).map((t) => `../taldau-${slug}.html#${t.id}`));
    const block = (s.match(/<!-- build:mtaldau -->.*?<!-- \/build:mtaldau -->/s) || [""])[0], got = [...block.matchAll(/href="([^"]*#[^"]*)"/g)].map((m) => m[1]);
    expect(got.slice().sort(), f).toEqual(s.includes("<!-- soon -->") ? [] : want.length > 8 ? got.slice().sort() : want.sort());
    expect(got.length, f).toBe(s.includes("<!-- soon -->") ? 0 : Math.min(8, want.length));
  }
  expect(read("assets/data/search-index.js")).toContain("math/taldau-kompleks.html#muavr");
});

// ------------------------------------------------------------------ тарау
test("тарау: мазмұны, түрдің беті, қадамдар бірден емес, біртіндеп ашылады; сұрақ, «Неге?», жауабы, келесі нұсқа", async ({ page }) => {
  const errs = collectErrors(page);
  await open(page);
  await expect(page.locator(".mt-toc li")).toHaveCount(TYPES.length);
  await expect(page.locator(".mt-static")).toHaveCount(0);
  await expect(page.locator(".mt-tools a")).toHaveCount(3);
  await page.locator('.mt-toc a[data-type="tubir"]').click();
  await expect(page).toHaveURL(/#tubir-1$/);
  await expect(page.locator(".mt-head h2")).toBeFocused();
  await expect(page.locator(".mt-plan li").first()).toBeVisible();
  await expect(page.locator(".mt-task .katex").first()).toBeVisible();
  await expect(page.locator(".mt-walk")).toBeHidden();
  const t = await task(page, "tubir", 1);
  await page.click("text=Қадамдап талдау");
  const next = page.locator(".mt-next .btn"), steps = page.locator(".mt-steps > .mt-step");
  let asked = 0;
  for (let i = 0; i < t.steps.length; i++) {                 // бір басқанда бір ғана нәрсе ашылады: сұрағы болса, алдымен сұрақ
    if (t.steps[i].ask) { await expect(page.locator(".mt-ask")).toHaveCount(++asked); await expect(steps).toHaveCount(i); await next.click(); }
    await expect(steps).toHaveCount(i + 1);
    await expect(steps.nth(i).locator("h4")).toContainText(`${i + 1}-қадам.`);
    if (i + 1 < t.steps.length) await next.click();
  }
  await expect(page.locator(".mt-next")).toBeHidden();
  await expect(page.locator(".mt-step .mt-why")).toHaveCount(t.steps.filter((s) => s.why).length);
  await expect(page.locator(".mt-ans + .mt-step.is-check")).toHaveCount(1);
  await page.click("text=2-нұсқаны шығару");
  await expect(page).toHaveURL(/#tubir-2$/);
  await expect(page.locator(".mt-own")).toBeVisible();
  expect(errs).toEqual([]);
});

test("қадам алдындағы сұрақ: қатесі айтылады, дұрысы түсіндіріледі, жауап бермей де ашуға болады", async ({ page }) => {
  await open(page);
  const at = await page.evaluate(() => { const ch = window.CS50KZ_TALDAU_UI.chapter("kompleks", window.CS50KZ_TALDAU.kompleks); for (const t of ch.types) { const s = t.task(1).steps, i = s.findIndex((q) => q.ask && q.ask.opts); if (i >= 0) return { id: t.id, i, opts: s[i].ask.opts, why: s[i].ask.why }; } return null; });
  await page.goto(PAGE + "#" + at.id + "-1");
  await page.click("text=Қадамдап талдау");
  while (!(await page.locator(".mt-ask").count())) await page.locator(".mt-next .btn").click();
  const pick = page.locator(".mt-ask .mt-pick"), right = await page.evaluate((o) => { const box = document.createElement("div"); box.append(...(/[$а-яәғқңөұүһі]/i.test(o) ? window.CS50KZ_TALDAU_UI.rich(o) : [window.CS50KZ_TALDAU_UI.tex(o)])); return box.textContent; }, at.opts[0]);
  const texts = await pick.allTextContents(), good = texts.indexOf(right);
  expect(good).toBeGreaterThanOrEqual(0);
  await pick.nth(good ? 0 : 1).click();
  await expect(page.locator(".mt-ask .mt-msg")).toContainText("Олай емес");
  await pick.nth(good).click();
  await expect(page.locator(".mt-ask .mt-msg")).toContainText("Дұрыс.");
  await page.click("text=Қадамды ашу");
  await expect(page.locator(".mt-steps > .mt-step")).toHaveCount(at.i + 1);
});

test("өзім шығарамын: бос, қате, дұрыс жауап; кеңес бірінші қадамды ашады; шешілген нұсқа есте қалады", async ({ page }) => {
  await open(page, "#modul-3");
  const t = await task(page, "modul", 3);
  await page.click("text=Өзім шығарамын");
  const own = page.locator(".mt-own");
  await expect(own.locator("input.mt-i").first()).toBeFocused();
  await own.locator("button[type=submit]").click();
  await expect(own.locator(".mt-msg").first()).toHaveText("Жауабын жаз.");
  expect((await saved(page, KEY))["kompleks.modul"].ok).toEqual([]);
  await answer(own, t.keys, true);
  await own.locator("button[type=submit]").click();
  await expect(own.locator('.mt-f[data-st="ok"]')).toHaveCount(0);
  await own.locator("text=Бірінші қадамын ашып көру").click();
  await expect(page.locator(".mt-walk")).toBeVisible();
  await expect(page.locator(".mt-steps > li").first()).toBeVisible();
  await answer(own, t.keys);
  if (t.keys.length > 1) {                                   // бір өрісі ғана қате болса, соның аты айтылады
    await answer(own, [t.keys[0]], true);
    await own.locator("button[type=submit]").click();
    await expect(own.locator(".mt-verdict")).toContainText("Қалғаны дұрыс, мынаны қайта қара");
    await answer(own, t.keys);
  }
  await own.locator("input.mt-i").first().press("Enter");
  await expect(own.locator(".mt-good")).toContainText("Дұрыс шығардың!");
  await expect(page.locator(".mt-badge")).toHaveText("1 / 30 шешілді");
  const r = (await saved(page, KEY))["kompleks.modul"];
  expect([r.ok, r.v]).toEqual([[3], 3]);
  expect(r.t).toBeGreaterThan(1.7e12);
  await page.reload();
  await expect(page.locator("#mt-v option:checked")).toHaveText("3-нұсқа (шешілген)");
  await page.goto(PAGE + "#turler");
  await expect(page.locator('.mt-toc a[data-type="modul"] .mt-cnt')).toHaveText("1 / 30");
  await expect(page.locator(".mt-resume a")).toHaveAttribute("href", "#modul-3");
  const kept = await page.evaluate(([k]) => { const S = window.AO17Shape, v = localStorage.getItem(k); return S && S.clean ? JSON.stringify(S.clean(k, JSON.parse(v))) === v : true; }, [KEY]).catch(() => true);
  expect(kept).toBe(true);
});

test("барлық 270 есеп: формулалары қатесіз, дұрыс жауабы қабылданады, көрсетілген жауап пен шарты бос емес", async ({ page }) => {
  test.setTimeout(120_000);
  await open(page);
  const bad = await page.evaluate((all) => {
    const U = window.CS50KZ_TALDAU_UI, out = [], isText = (s) => s.includes("$") || /[а-яәғқңөұүһі]/i.test(s.replace(/\\text\{[^{}]*\}/g, ""));
    const tex = (where, s, block) => { try { window.katex.renderToString(s, { displayMode: block, throwOnError: true, strict: "ignore" }); } catch (e) { out.push(`${where}: ${e.message}`); } };
    const line = (w, s) => { if (!s || /undefined|NaN|\[object/.test(s)) out.push(`${w}: «${s}»`); else if (isText(s)) s.split("$").forEach((p, i) => { if (i % 2) tex(w, p, false); }); else tex(w, s, true); };
    let n = 0;
    all.forEach((slug) => {
      const ch = U.chapter(slug, window.CS50KZ_TALDAU[slug]);
      ch.types.forEach((t) => { const seen = new Set(); for (let v = 1; v <= t.count; v++) {
        const x = t.task(v), w = `${t.key} ${v}`;
        n++; seen.add(x.q + x.tex);
        line(w, x.q); if (x.tex) line(w, x.tex);
        x.steps.forEach((s) => { line(w, s.h); s.lines.forEach((l) => line(w, l)); if (s.why) line(w, s.why); });
        x.ans.forEach((l) => line(w, l));
        x.keys.forEach((k) => { const one = (e) => (Array.isArray(e) ? `(${e.join(";")})` : e), a = k.k === "choice" ? [k.a] : k.k === "matrix" ? k.a.flat() : k.k === "ode" ? (k.f ? k.a : [k.a[0]]) : k.k === "vec" ? [one(k.a)] : Array.isArray(k.a) ? [k.a.map(one).join(";")] : [k.a], r = U.check(k, a); if (!r.ok) out.push(`${w}: ${a} ${r.msg}`); });
      } if (seen.size !== t.count) out.push(`${t.key}: қайталанған шарт`); });
    });
    return { n, out: out.slice(0, 5) };
  }, ["kompleks"]);
  expect(bad).toEqual({ n: TYPES.length * 30, out: [] });
});

test("қатесін тап: дұрыс жол, кейінгі жол, қате жол", async ({ page }) => {
  await open(page, "#muavr");
  const { bad } = await task(page, "muavr", 1), box = page.locator(".mt-trapbox"), lines = box.locator(".mt-trapl"), n = await lines.count();
  if (bad > 0) { await lines.nth(bad - 1).click(); await expect(box.locator(".mt-msg")).toContainText("Бұл жол дұрыс"); }
  if (bad + 1 < n) { await lines.nth(bad + 1).click(); await expect(box.locator(".mt-msg")).toContainText("жаңа қате жоқ"); }
  await lines.nth(bad).click();
  await expect(box.locator(".mt-msg")).toContainText("Таптың.");
  await expect(lines.nth(bad ? 0 : 1)).toBeDisabled();
});

// ------------------------------------------------------------------ тараудың құралдары
test("тәсілді таңда: он есеп, пернемен таңдау, нәтижесі және қайталайтын түрлер", async ({ page }) => {
  await open(page, "#tasil");
  const rights = await page.evaluate(() => { const U = window.CS50KZ_TALDAU_UI; return U.chapter("kompleks", window.CS50KZ_TALDAU.kompleks).types.map((t) => { const b = document.createElement("div"); b.append(...U.rich(t.me[0])); return b.textContent; }); });
  for (let i = 0; i < 10; i++) {
    await expect(page.locator(".mt-prog")).toHaveText(`${i + 1} / 10`);
    const texts = await page.locator(".mt-pick > span").allTextContents(), good = texts.findIndex((s) => rights.includes(s));
    expect(good, texts.join(" | ")).toBeGreaterThanOrEqual(0);
    const pick = i === 4 ? (good + 1) % texts.length : good;
    await page.locator(".mt-pick").first().focus();
    await page.keyboard.press(String(pick + 1));
    await expect(page.locator(".mt-quizbox .mt-msg")).toContainText(i === 4 ? "Бұл жолы олай емес" : "Дұрыс.");
    await expect(page.locator(".mt-pick").nth(good)).toHaveAttribute("data-st", "ok");
    await page.keyboard.press("Enter");
  }
  await expect(page.locator(".mt-score")).toHaveText("9 / 10");
  await expect(page.locator(".mt-links a")).toHaveCount(1);
});

test("бақылау жұмысы: мұғалімнің сілтемесі, толық емес ескертуі, бет жаңарғанда сақталады, нәтижесі мен тарихы", async ({ page }) => {
  await open(page, "#bakylau-7-1.4");
  await expect(page.locator(".mt-strip h2")).toHaveText("Бақылау жұмысы, 7-нұсқа");
  await expect(page.locator(".mt-list > li")).toHaveCount(2);
  const a = await task(page, TYPES[0], 7), b = await task(page, TYPES[3], 7), li = page.locator(".mt-list > li");
  await answer(li.nth(0), a.keys);
  await page.reload();                                       // жауап осы сеанста сақталған
  await expect(page.locator(".mt-resume")).toContainText("Аяқталмаған жұмысың бар: 7-нұсқа, 2 есеп");
  await page.click("text=Жалғастыру");
  await page.click(".mt-work button[type=submit]");
  await expect(page.locator(".mt-work > .mt-msg")).toContainText("1 есептің жауабы толық емес");
  await answer(li.nth(1), b.keys, true);
  await page.click(".mt-work button[type=submit]");
  await expect(page.locator(".mt-score")).toHaveText("1 / 2");
  await expect(page.locator('.mt-res li[data-st="bad"] a')).toHaveAttribute("href", `#${TYPES[3]}-7`);
  await expect(page.locator('.mt-res li[data-st="bad"]')).toContainText("Дұрысы:");
  const all = await saved(page, KEY), test1 = await saved(page, TEST);
  expect(all[`kompleks.${TYPES[0]}`].ok).toEqual([7]);
  expect(all[`kompleks.${TYPES[3]}`]).toBeUndefined();
  expect(test1.kompleks.map(({ v, r, n, ty }) => ({ v, r, n, ty }))).toEqual([{ v: 7, r: 1, n: 2, ty: [0, 3] }]);
  expect(await page.evaluate(() => sessionStorage.getItem("taldau-bk:kompleks"))).toBeNull();
  await page.click("text=Жаңа нұсқа");
  await expect(page.locator(".mt-hist li")).toContainText("1 / 2");
});

test("бақылау жұмысы: уақыты бітсе, өзі тексеріледі", async ({ page }) => {
  await blockFonts(page.context());
  await page.clock.install();
  await page.goto(PAGE + "#bakylau");
  await page.clock.runFor(1500);
  await expect(page.locator(".mt-types input:checked")).toHaveCount(6);
  await page.selectOption("#mt-bv", "5");
  await page.selectOption("#mt-bt", "20");
  await page.click("text=Бастау");
  await expect(page.locator(".mt-clock")).toHaveText(/^(20:00|19:59)$/);
  await page.clock.runFor(18 * 60_000);
  await expect(page.locator(".mt-clock")).toHaveAttribute("data-low", "");
  await page.clock.runFor(2.1 * 60_000);
  await expect(page.locator(".mt-score")).toHaveText("0 / 6");
  await expect(page.locator(".mt-res")).toContainText("жазылмаған");
});

test("топқа парақ: 25 парақ, әрқайсысы жаңа беттен, жауап кестесі, ақ қағаз; CSV", async ({ page }) => {
  test.setTimeout(120_000);
  await page.addInitScript(() => { window.print = () => { window.__printed = (window.__printed || 0) + 1; }; localStorage.setItem("theme", "dark"); });
  await open(page, "#paraq");
  await expect(page.locator(".mt-paper .ms-sheet")).toHaveCount(1);
  await expect(page.locator(".ms-sheet .ms-q")).toHaveCount(6);
  await page.click("text=Парақтарды басып шығару");
  await page.waitForFunction(() => window.__printed === 1);
  await expect(page.locator("#mt-print .ms-sheet")).toHaveCount(25);
  expect(await page.locator("#mt-print .ms-v b").allTextContents()).toEqual(Array.from({ length: 25 }, (_, i) => String(i + 1)));
  await page.emulateMedia({ media: "print" });
  const look = await page.evaluate(() => { const s = getComputedStyle(document.querySelector("#mt-print .ms-sheet")), lum = (c) => c.match(/[\d.]+/g).slice(0, 3).reduce((a, b) => a + +b, 0); return { ink: lum(s.color), page: getComputedStyle(document.body).backgroundColor, header: [...document.querySelectorAll("header.site-header, .ms-key, main, .content")].filter((e) => !e.closest("#mt-print") && e.getClientRects().length).length }; });
  expect(look.ink).toBeLessThan(120);
  expect(look.header).toBe(0);
  const pages = (buf) => (buf.toString("latin1").match(/\/Type\s*\/Page(?![s\w])/g) || []).length, pdf = await page.pdf({ format: "A4", preferCSSPageSize: true });
  expect(pages(pdf)).toBeGreaterThanOrEqual(25);
  expect(pages(pdf)).toBeLessThanOrEqual(50);
  await page.evaluate(() => dispatchEvent(new Event("afterprint")));
  await page.emulateMedia({ media: "screen" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.click("text=Жауап кестесін басып шығару");
  await page.waitForFunction(() => window.__printed === 2);
  await expect(page.locator("#mt-print .ms-key tbody tr")).toHaveCount(25);
  await expect(page.locator("#mt-print .ms-key tbody tr").first().locator("td")).toHaveCount(6);
  await page.evaluate(() => dispatchEvent(new Event("afterprint")));
  await page.fill("#mt-pa", "3"); await page.fill("#mt-pb", "4");
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click("text=Жауаптар, CSV")]);
  const csv = fs.readFileSync(await dl.path(), "utf8"), rows = csv.replace("\ufeff", "").split("\r\n");
  expect(dl.suggestedFilename()).toBe("jauaptar-kompleks.csv");
  expect(csv.startsWith("\ufeffНұсқа;1. ")).toBe(true);
  expect(rows.map((r) => r.split(";")[0])).toEqual(["Нұсқа", "3", "4"]);
  expect(csv).not.toMatch(/undefined|NaN|sqrt|\\/);
  await page.click("text=Бәрін белгілеу"); await page.click("text=Бәрін белгілеу");
  await page.click("text=Парақтарды басып шығару");
  await expect(page.locator(".mt-setup .mt-msg")).toHaveText("Кемінде бір есеп түрін белгіле.");
});

test("тақта режимі: пернелер, қара экран, келесі нұсқа, жабылғанда фокус қайтады", async ({ page }) => {
  await open(page, "#kvadrat-4");
  await page.click("text=Тақтаға");
  const box = page.locator(".mt-board"), shown = () => box.locator(".mb-right li:visible, .mb-why:visible").count();
  await expect(box).toHaveAttribute("aria-label", /4-нұсқа$/);
  await expect(box.locator(".mb-hint")).toBeVisible();
  expect(await box.locator(".mb-step:visible").count()).toBe(0);
  await page.keyboard.press("ArrowRight");
  const one = await shown();
  expect(one).toBeGreaterThan(0);
  await page.keyboard.press("PageDown"); await page.keyboard.press(" ");
  expect(await shown()).toBeGreaterThan(0);
  await page.keyboard.press("b");
  await expect(box.locator(".mb-black")).toBeVisible();
  await page.keyboard.press("b");
  await expect(box.locator(".mb-black")).toBeHidden();
  await page.keyboard.press("End");
  await expect(box.locator(".mb-step").last()).toBeVisible();
  await expect(box.locator(".mb-ans")).toBeVisible();
  expect(await page.evaluate(() => [...document.querySelectorAll(".mt-board .katex-display")].filter((d) => d.getClientRects().length && d.scrollWidth > d.clientWidth + 2).length)).toBe(0);
  await expect(box.locator(".mb-go")).toHaveText("5-нұсқа");
  await box.locator(".mb-go").click();
  await expect(box).toHaveAttribute("aria-label", /5-нұсқа$/);
  await page.keyboard.press("Escape");
  await expect(box).toHaveCount(0);
  await expect(page).toHaveURL(/#kvadrat-5$/);
  await expect(page.locator(".mt-tob")).toBeVisible();
});

test("пернетақта ғана: мазмұннан түрге, жауап енгізіп тексеруге дейін", async ({ page }) => {
  await open(page);
  await page.locator('.mt-toc a[data-type="amaldar"]').focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".mt-head h2")).toBeFocused();
  const reach = async (sel) => { for (let i = 0; i < 40; i++) { if (await page.evaluate((s) => document.activeElement.matches(s), sel)) return true; await page.keyboard.press("Tab"); } return false; };
  expect(await reach("#mt-v")).toBe(true);
  expect(await reach(".mt-solve .mt-acts .btn")).toBe(true);
  await page.keyboard.press("Tab");                          // «Өзім шығарамын»
  await page.keyboard.press("Enter");
  await expect(page.locator(".mt-own input.mt-i").first()).toBeFocused();
  const t = await task(page, "amaldar", 1);
  for (let i = 0; i < t.keys.length; i++) { await page.keyboard.type(String(t.keys[i].v)); await page.keyboard.press(i + 1 < t.keys.length ? "Tab" : "Enter"); }
  await expect(page.locator(".mt-good")).toBeVisible();
  await expect(page.locator(".mt-pv .katex").first()).toBeVisible();
});

// ------------------------------------------------------------------ JavaScript-сіз, желісіз, телефон, қолжетімділік
test("JavaScript-сіз: әр түрдің 1-нұсқасы толық шешілген күйде оқылады", async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false }), page = await ctx.newPage();
  await blockFonts(ctx);
  await page.goto(PAGE);
  await expect(page.locator(".mt-type")).toHaveCount(TYPES.length);
  await expect(page.locator(".mt-type h3", { hasText: "1-нұсқаның шешімі" })).toHaveCount(TYPES.length);
  await expect(page.locator(`#${TYPES[8]} .mt-steps`)).toBeVisible();
  await expect(page.locator(".mt-type math").first()).toBeVisible();
  await expect(page.locator('.mt-toc a[href="#muavr"]')).toBeVisible();
  await page.goto("math/taldau.html");
  await expect(page.locator(".mt-card")).toHaveCount(Object.keys(DATA).length);
  await ctx.close();
});

test("дерек жүктелмесе: хабарлама және дайын мәтін", async ({ page }) => {
  await blockFonts(page.context());
  await page.route(/math-taldau-kompleks\.js/, (r) => r.abort());
  await page.goto(PAGE);
  await expect(page.locator(".callout.warn")).toContainText("Есептер жүктелмеді");
  await expect(page.locator(".mt-static").first()).toBeVisible();
});

test("360 px: бет көлденең жылжымайды, ұзын формула өз ішінде айналады, батырмалары 44 px-тен кем емес", async ({ browser }) => {
  test.setTimeout(150_000);
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true }), page = await ctx.newPage();
  await blockFonts(ctx);
  await page.goto("math/taldau.html");
  await expect(page.locator("#mt-s")).toBeVisible();
  expect(await wide(page), "хаб").toBeLessThanOrEqual(0);
  await open(page);
  expect(await wide(page), "мазмұны").toBeLessThanOrEqual(0);
  for (const id of TYPES) {
    await page.goto(`${PAGE}#${id}-2`);
    await expect(page.locator(".mt-task")).toBeVisible();
    await page.click("text=Өзім шығарамын");
    await page.click("text=Қадамдап талдау");
    if (await page.locator(".mt-next .mt-quiet").isVisible()) await page.click(".mt-next .mt-quiet");
    expect(await wide(page), id).toBeLessThanOrEqual(0);
    const small = await page.evaluate(() => [...document.querySelectorAll("#mt-app button, #mt-app select, #mt-app input.mt-i, #mt-app summary, .mt-pn a")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height < 43.5; }).map((e) => `${e.className} ${e.textContent.slice(0, 20)} ${Math.round(e.getBoundingClientRect().height)}`));
    expect(small, id).toEqual([]);
    const cut = await page.evaluate(() => [...document.querySelectorAll("#mt-app .katex-display")].filter((d) => d.scrollWidth > d.clientWidth + 2 && !/auto|scroll/.test(getComputedStyle(d).overflowX)).length);
    expect(cut, id).toBe(0);
  }
  for (const v of ["tasil", "bakylau", "bakylau-2-1.2.3.4.5.6.7.8.9", "paraq"]) {
    await page.goto(`${PAGE}#${v}`);
    await expect(page.locator(".mt-tool")).toBeVisible();
    expect(await wide(page), v).toBeLessThanOrEqual(0);
    await page.evaluate(() => sessionStorage.clear());
  }
  await page.goto(`${PAGE}#muavr-2`);
  await page.click("text=Тақтаға");
  await page.keyboard.press("End");
  expect(await wide(page), "тақта").toBeLessThanOrEqual(0);
  await ctx.close();
});

for (const theme of ["light", "dark"]) test(`қолжетімділік (axe), ${theme === "dark" ? "қараңғы" : "жарық"} тема: хаб, мазмұны, талдау, бақылау, парақ, тақта`, async ({ page }) => {
  test.setTimeout(150_000);
  await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: theme });
  const axe = async (name, sel) => {
    await addAxe(page);
    const v = await page.evaluate(async (sel) => (await window.axe.run(sel, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"], rules: { region: { enabled: false } } })).violations.map((x) => `${x.id}: ${x.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`), sel);
    expect(v, name).toEqual([]);
  };
  await blockFonts(page.context());
  await page.goto("math/taldau.html");
  await page.fill("#mt-s", "түбір");
  await axe("хаб", "article");
  await open(page);
  await axe("мазмұны", "article");
  await page.goto(`${PAGE}#tubir-3`);
  await page.click("text=Өзім шығарамын");
  await page.locator(".mt-own input.mt-i").first().fill("1+");
  await page.locator(".mt-own button[type=submit]").click();
  await page.locator(".mt-help summary").click();
  await page.click("text=Қадамдап талдау");
  await page.click(".mt-next .mt-quiet");
  await axe("талдау", "article");
  await page.click("text=Тақтаға");
  await page.keyboard.press("End");
  await axe("тақта", ".mt-board");
  await page.keyboard.press("Escape");
  await page.goto(`${PAGE}#bakylau`);
  await axe("бақылау: баптау", "article");
  await page.click("text=Бастау");
  await axe("бақылау: жұмыс", "article");
  await page.goto(`${PAGE}#paraq`);
  await page.locator(".mt-keybox summary").click();
  await axe("парақ", "article");
  await page.goto(`${PAGE}#tasil`);
  await axe("тәсіл", "article");
});
