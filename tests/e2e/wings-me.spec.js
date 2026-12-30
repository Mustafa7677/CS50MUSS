// © 2026 AO17 командасы. All Rights Reserved.
// Кабинет академияларды біледі (profile.html, assets/js/ao-wings-me.js, cabinet.js, profile.js, ao-next.js).
// Тексереміз: бос, басталған, бүлінген күй; жетістіктер; көшіру (код, QR, файл) мәтінсіз және жоғалтусыз; серверге кететін жинақ өзгермеген; axe мен 360px.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const { blockFonts, collectErrors, addAxe } = require("../support/helpers");

const D = 86400000, WG = "rfactsgk".split("");
const iso = (t) => new Date(t - new Date(t).getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const SECRET = "Менің құпия жазбам";
const seed = () => {
  const now = Date.now(), w = Object.fromEntries(WG.map((k, i) => [k, now - 2 * D + i * 60000]));
  return {
    "ao17:business": { lessons: { b01: { quiz: true, t: now - 2 * D, at: iso(now - 2 * D), ck: [0] }, b03: { ck: [1] } },
      fmt: { w: { b01: w, b03: { r: now - 5000, f: now - 4000, c: now - 3000, g: now - 2000 } }, g: { b01: { asyq: 90 } }, t: { b01: SECRET }, c: { b01: SECRET },
        srs: { "b01-aaaaaa": { box: 1, due: iso(now), n: 1 }, "b01-bbbbbb": { box: 1, due: iso(now - D), n: 1 }, "b01-cccccc": { box: 3, due: iso(now + 5 * D), n: 3 } },
        x: { best: 85, last: 85, n: 1, at: now - D, by: { b01: [3, 4] } } }, note: SECRET },
    "ao17:cert:name": SECRET,
    "ao17:finance": { lessons: { f01: { quiz: true, t: now - 6 * D } } },
  };
};
const put = (page, s) => page.evaluate((o) => Object.keys(o).forEach((k) => localStorage.setItem(k, typeof o[k] === "string" ? o[k] : JSON.stringify(o[k]))), s);
const axe = async (page, sel) => { await addAxe(page); return page.evaluate(async (q) => (await axe.run(document.querySelector(q), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
  .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 160)})`), sel); };

test.beforeEach(async ({ context }) => { await blockFonts(context); });

test("бос кабинет: бір нақты сабақ, нөлдер қабырғасы жоқ, беттің өзі прогресс жазбайды", async ({ page }) => {
  const errs = collectErrors(page);
  await page.goto("profile.html");
  await expect(page.locator(".me-start")).toBeVisible();
  await page.locator('.me-start a[href="academy/business/b01.html"]').waitFor();
  await expect(page.locator('[data-me="wings"]')).toBeHidden();
  await expect(page.locator('[data-me="recent"]')).toBeHidden();
  await expect(page.locator(".pf-cal")).toBeHidden();
  await expect(page.locator(".cab-me li.done")).toHaveCount(0);
  await expect(page.locator("#cabinet")).not.toContainText(/(^|\s)0 \/ \d/);
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("ao17:")))).toEqual([]);
  expect(errs).toEqual([]);
});

test("JavaScript өшірулі: бірінші сабақ пен бөлімдерге сілтеме көрінеді", async ({ browser }) => {
  const c = await browser.newContext({ javaScriptEnabled: false }); await blockFonts(c);
  const p = await c.newPage(); await p.goto("profile.html");
  await expect(p.locator('.me-start a[href="academy/business/b01.html"]')).toBeVisible();
  await expect(p.locator("nav.ph a.ph-item").first()).toBeVisible();
  expect(await (await p.request.get("profile.html")).text()).toMatch(/<div class="profile"><noscript><p>[^<]*JavaScript/);
  await c.close();
});

test("академиялар, сегіз қанат, соңғы сабақтар, келесі қадам, жетістіктер", async ({ page }) => {
  const errs = collectErrors(page);
  await page.goto("profile.html"); await put(page, seed()); await page.reload();
  const rows = page.locator(".me-as > li");
  await expect(rows).toHaveCount(2);
  const b = rows.nth(0);
  await expect(b.locator("h3")).toHaveText("Бизнес мектебі");
  await expect(b.locator(".me-f")).toHaveText("1 / 12 сабақ · 12 қанат · 1 үй толық тігілді · емтихан 85%");
  await expect(b.locator(".me-k")).toHaveText("Басталған сабақ");
  await expect(b.locator("a.btn")).toHaveAttribute("href", /academy\/business\/b03\.html$/);
  await expect(b.locator(".me-due")).toHaveText("2 карточка");
  await expect(b.locator(".me-due")).toHaveAttribute("href", /academy\/business\/review\.html$/);
  await expect(b.locator(".me-w i.on")).toHaveCount(4);
  await expect(rows.nth(1).locator("a.btn")).toHaveAttribute("href", /academy\/finance\/f02\.html$/);
  await expect(page.locator("[data-me-sum]")).toHaveText("2 академия · 2 сабақ · 12 қанат");
  // сегіз қанат: сан мен ұсыныс; оқу стилі туралы сөз жоқ
  const ch = page.locator(".me-ch li");
  await expect(ch).toHaveCount(8);
  await expect(ch.nth(0)).toContainText("Оқу");
  await expect(ch.nth(0).locator("em")).toContainText("2");
  await expect(ch.nth(2).locator("em")).toContainText("1");
  await expect(page.locator('[data-me="wings"]')).not.toContainText(/стил|дарын|бейім/i);
  await expect(page.locator(".me-rs li")).toHaveCount(3);
  await expect(page.locator(".me-rs li").nth(0)).toContainText("бүгін");
  // келесі қадам: карточка, содан кейін тесті қалған сабақ
  await expect(page.locator(".nx")).toHaveAttribute("data-ao-next-first", "cards");
  await expect(page.locator('[data-ao-next-step="test"] a')).toHaveAttribute("href", /academy\/business\/b03\.html#quiz$/);
  await expect(page.locator('[data-ao-next-step="test"]')).toContainText("4 қанат көтерілді, шаңырақ қалды");
  expect(fs.readFileSync(require("path").join(__dirname, "../../academy/business/b03.html"), "utf8")).toContain('id="quiz"');
  // жетістіктер
  await expect(page.locator(".cab-me li.done b")).toHaveText(["Бірінші қанат", "Сегіз жолмен оқыған", "Толық тігілген үй", "Академия емтиханы"]);
  // мұғалімге кететін қорытындыға академия жетістігі қосылмайды
  expect(await page.evaluate(() => CS50KZ.achievements().map((a) => a.id).filter((id) => ["wing", "eight", "house", "academy"].includes(id)))).toEqual([]);
  await expect(page.locator(".cal-kpi")).toContainText("белсенді күн");
  expect(errs).toEqual([]);
});

test("сынап көрмеген форматқа бір ұсыныс: форматы бар нақты сабаққа апарады", async ({ page }) => {
  await page.goto("profile.html");
  const s = seed(); delete s["ao17:business"].fmt.w.b01; delete s["ao17:business"].lessons.b01; await put(page, s); await page.reload();
  const a = page.locator(".me-try a");
  await expect(a).toHaveCount(1);
  const href = await a.getAttribute("href");
  await page.goto(href);
  await expect(page.locator(new URL(href, "http://x/").hash), href).toHaveCount(1);
});

test("бүлінген сақталым: бет құламайды, бос күй қалады", async ({ page }) => {
  const errs = collectErrors(page);
  await page.goto("profile.html");
  await put(page, { "ao17:business": "{бұзық", "ao17:finance": { lessons: [], fmt: 5 }, "ao17:lab3d": "null", "ao17:career": { fmt: { w: { c01: "r" }, srs: { a: 1 }, x: [] } }, "ao17:tutor:v1": "7" });
  for (const u of ["profile.html", "yurt.html", "academy/study.html"]) { await page.goto(u); await expect(page.locator(".nx")).toHaveCount(1); }
  await page.goto("profile.html");
  await expect(page.locator(".me-start")).toBeVisible();
  await expect(page.locator("#cabinet .cab-stats")).toBeVisible();
  await expect(page.locator(".pf-id")).toHaveText(/^KZ-/);
  expect(errs).toEqual([]);
});

test("код пен QR академияларды мәтінсіз апарады, екінші құрылғыда жоғалтусыз біріктіреді", async ({ browser }) => {
  const mk = async () => { const c = await browser.newContext(); await blockFonts(c); const p = await c.newPage(); p.errs = collectErrors(p); await p.goto("profile.html"); return p; };
  const A = await mk(); await put(A, seed()); await A.reload();
  await A.click(".pf-make");
  await expect(A.locator(".pf-code")).toHaveText(/^KZP1\./);
  await expect(A.locator(".pf-qnote")).toHaveText("Кодта академиялардағы прогресің де бар.");
  await expect(A.locator(".pf-qr svg")).toHaveCount(1);
  const code = (await A.locator(".pf-code").innerText()).trim();
  const raw = await A.evaluate(async (c) => JSON.stringify(await CS50KZ_SYNC.decode(c)), code);
  expect(raw).not.toContain(SECRET);
  expect(JSON.parse(raw).w.k.business.w.b01[0]).toBe("rfactsgk");

  const B = await mk(), t = Date.now() - 9 * D;
  await put(B, { "ao17:business": { lessons: { b02: { quiz: true, t } }, fmt: { w: { b01: { r: t }, b02: { k: t } }, t: { b02: "B құрылғысындағы мәтін" }, x: { best: 90, last: 90, n: 1, at: t, by: { b02: [2, 2] } } } } });
  await B.goto("profile.html#import=" + code);   // прогресс сұраусыз біріктіріледі (ID бөлек сұралады: profile.spec.js)
  await expect(B.locator(".pf-result.ok")).toContainText("Академиялардағы қанаттар");
  const s = await B.evaluate(() => JSON.parse(localStorage.getItem("ao17:business")));
  expect(Object.keys(s.lessons).sort()).toEqual(["b01", "b02", "b03"]);
  expect(Object.keys(s.fmt.w.b01)).toHaveLength(8);
  expect(s.fmt.w.b01.r).toBe(t);            // ертерегі
  expect(s.fmt.w.b02.k).toBe(t);
  expect(s.fmt.x.best).toBe(90);
  expect(Object.keys(s.fmt.srs)).toHaveLength(3);
  expect(s.fmt.t).toEqual({ b02: "B құрылғысындағы мәтін" });
  await expect(B.locator(".me-as > li")).toHaveCount(2);   // бет қайта жүктеусіз жаңарды
  expect(A.errs).toEqual([]); expect(B.errs).toEqual([]);
});

test("прогресс QR-ға сыймаса: академиялар тек файлда, бет оны айтады", async ({ browser }) => {
  const c = await browser.newContext({ acceptDownloads: true }); await blockFonts(c);
  const p = await c.newPage(); await p.goto("profile.html");
  const now = Date.now(), srs = {}, w = {}, lessons = {};
  for (let i = 1; i <= 12; i++) { const id = "b" + String(i).padStart(2, "0"); lessons[id] = { quiz: true, t: now - i * D };
    w[id] = Object.fromEntries(WG.map((k, j) => [k, now - i * D + j * 7e5 * (i % 5 + 1)]));
    for (let j = 0; j < 20; j++) srs[`${id}-${((i * 7919 + j * 104729) * 2654435761 % 16777216).toString(16).padStart(6, "0")}`] = { box: j % 5, due: iso(now + (j - 9) * D), n: j }; }
  await put(p, { "ao17:business": { lessons, fmt: { w, srs, t: { b01: SECRET } } } }); await p.reload();
  await p.click(".pf-make");
  await expect(p.locator(".pf-qnote")).toContainText("QR-ға сыймады");
  await expect(p.locator(".pf-qnote")).toContainText("файл");
  await expect(p.locator(".pf-qr svg")).toHaveCount(1);
  const code = (await p.locator(".pf-code").innerText()).trim();
  expect(await p.evaluate(async (x) => "w" in await CS50KZ_SYNC.decode(x), code)).toBe(false);
  const [dl] = await Promise.all([p.waitForEvent("download"), p.click(".pf-file")]);
  const f = await dl.path(), j = JSON.parse(fs.readFileSync(f, "utf8"));
  const full = await p.evaluate(async (x) => CS50KZ_SYNC.decode(x), j.code);
  expect(Object.keys(full.w.k.business.k)).toHaveLength(240);
  expect(JSON.stringify(full)).not.toContain(SECRET);
  // файлды таза құрылғыға қосу
  const c2 = await browser.newContext(); await blockFonts(c2); const q = await c2.newPage(); await q.goto("profile.html");
  await q.setInputFiles(".pf-upload input", { name: "k.json", mimeType: "application/json", buffer: fs.readFileSync(f) });
  await expect(q.locator(".pf-result.ok")).toBeVisible();
  expect(await q.evaluate(() => { const s = JSON.parse(localStorage.getItem("ao17:business")); return [Object.keys(s.lessons).length, Object.keys(s.fmt.srs).length]; })).toEqual([12, 240]);
  await c.close(); await c2.close();
});

test("серверге кететін жинақ бұрынғыдай: академия прогресі snapshot(false)-та да, бұлт сұрауында да жоқ", async ({ browser }) => {
  const c = await browser.newContext(); await blockFonts(c);
  const sent = [];
  await c.route(/\/rpc\/cs50kz_/, (r) => { sent.push([r.request().url(), r.request().postData()]); r.fulfill({ json: { class_code: null, class_title: null } }); });
  const p = await c.newPage(); await p.goto("index.html");
  await put(p, Object.assign(seed(), {
    "cs50kz:progress": { read: { "week-0": 1 }, quiz: {}, name: "Аружан" }, "cs50kz:days": { "2026-12-20": 2 }, "check:/lectures/week-0.html:a": [true],
    "ao17cs:exam": { w1: { best: 80 } }, "ao17:tutor:v1": { v: 1, skills: {} }, "ag:x": SECRET, "cs50kz:cloud": { on: true, secret: "ABCD2345" }, "cs50kz:profile": { id: "KZ-2345-6789" } }));
  await p.goto("profile.html"); await p.waitForFunction(() => window.CS50KZ_SYNC && window.AO17Me);
  const s = await p.evaluate(() => { const x = CS50KZ_SYNC.snapshot(false); return { top: Object.keys(x).sort(), d: Object.keys(x.d).filter((k) => !["cs50kz:ach", "cs50kz:goal-done", "cs50kz:seen"].includes(k)).sort(), all: JSON.stringify(x) }; });
  expect(s.top).toEqual(["d", "id", "n", "t", "v"]);                 // бұрынғы өрістер ғана: w қосылмаған, бұлттың кіру кілті де жоқ
  expect(s.d.filter((k) => !k.startsWith("cs50kz:"))).toEqual(["ao17cs:exam", "check:/lectures/week-0.html:a"]);
  expect(s.d.some((k) => k.startsWith("ao17:"))).toBe(false);
  expect(s.all).not.toContain(SECRET);
  await expect.poll(() => sent.filter((x) => /cs50kz_push/.test(x[0])).length, { timeout: 15000 }).toBeGreaterThan(0).catch(async () => { await p.click(".cl-now"); await expect.poll(() => sent.filter((x) => /cs50kz_push/.test(x[0])).length).toBeGreaterThan(0); });
  const body = JSON.parse(sent.find((x) => /cs50kz_push/.test(x[0]))[1]);
  expect(Object.keys(body).sort()).toEqual(["p_class", "p_data", "p_id", "p_name", "p_secret", "p_summary"]);
  expect(Object.keys(body.p_data).some((k) => k.startsWith("ao17:"))).toBe(false);
  for (const [, b] of sent) { expect(b || "").not.toContain(SECRET); expect(b || "").not.toContain("ao17:business"); expect(b || "").not.toContain("rfactsgk"); }
  await c.close();
});

test("лекция оқып жүрген оқушы: қанаты көрінеді, «бірінші сабағың» делінбейді, карточка сол сабаққа апарады", async ({ page }) => {
  const errs = collectErrors(page), now = Date.now();
  await page.goto("profile.html");
  await put(page, { "cs50kz:progress": { read: { "en:week-0": now - D }, quiz: {} }, "ao17:en": { fmt: { w: { "a0-0": { r: now - D, g: now - D } }, srs: { "a0-0-aa": { box: 1, due: iso(now), n: 1 } } } } });
  await page.reload();
  await expect(page.locator(".me-start h3")).toHaveText("Тағы бір академия ашып көр: «Мәселеден бастау»");
  await expect(page.locator('[data-me="wings"] .me-ch li').nth(6).locator("em")).toContainText("1");
  await expect(page.locator(".nx")).toHaveAttribute("data-ao-next-first", "cards");
  await page.locator(".nx-main .btn").click();
  await expect(page).toHaveURL(/en\/lectures\/week-0\.html#wl-play$/);
  await expect(page.locator("#wl-play")).toBeVisible();
  await page.goto("yurt.html");
  await expect(page.locator("#yurt-eng")).toHaveText("2");      // оқылған лекция мен ойын қанаты; «Оқу» қанаты қайталанбайды
  await expect(page.locator("#yurt-acad")).toHaveText("0");
  expect(errs).toEqual([]);
});

test("«Артқа» басып қайтқанда не басқа қойындыда оқығанда кабинет, оқу беті мен шаңырақ жаңарады", async ({ page }) => {
  const errs = collectErrors(page);
  for (const [u, sel, want] of [["profile.html", ".me-as > li", 2], ["academy/study.html", "#ml-acads .ml-ac", 2], ["yurt.html", null, "14"]]) {
    await page.goto(u); await page.evaluate(() => localStorage.clear()); await page.reload();
    await put(page, seed());
    await page.evaluate(() => dispatchEvent(new StorageEvent("storage", { key: "ao17:business" })));
    if (sel) await expect(page.locator(sel), u).toHaveCount(want); else await expect(page.locator("#yurt-acad")).toHaveText(want);
  }
  expect(errs).toEqual([]);
});

test("браузерде орын жетпесе, біріктіру сәтті болды деп айтылмайды", async ({ page }) => {
  await page.goto("profile.html"); await put(page, seed()); await page.reload();
  await page.click(".pf-make");
  await expect(page.locator(".pf-code")).toHaveText(/^KZP1\./);
  const code = await page.locator(".pf-code").innerText();
  await page.evaluate(() => { localStorage.removeItem("ao17:business"); const f = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (/^ao17:/.test(k)) throw new DOMException("full", "QuotaExceededError"); return f.call(this, k, v); }; });
  await page.fill(".pf-in", code); await page.click(".pf-import");
  await expect(page.locator(".pf-result.bad")).toContainText("орын жетпеді");
});

for (const scheme of ["light", "dark"]) {
  test(`360 px, ${scheme}: жылжу жоқ, 44 px, axe таза`, async ({ browser }) => {
    const c = await browser.newContext({ viewport: { width: 360, height: 780 }, colorScheme: scheme, reducedMotion: "reduce", hasTouch: true, isMobile: true }); await blockFonts(c);
    const p = await c.newPage(); await p.goto("profile.html"); await put(p, seed()); await p.reload();
    await expect(p.locator(".me-as > li")).toHaveCount(2);
    expect(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    for (const a of await p.locator(".me a, .me .btn, .cabinet a, .cabinet summary, .me-learn a, .nx a, .profile button").all()) {
      if (!(await a.isVisible())) continue;
      const b = await a.boundingBox(); expect(b.height, await a.innerText()).toBeGreaterThanOrEqual(24);
    }
    for (const a of await p.locator(".me-go a, .me-all a, .me-rs a, .nx a, .cabinet summary, .cab-go a").all()) expect((await a.boundingBox()).height).toBeGreaterThanOrEqual(43.5);
    expect(await axe(p, "#main")).toEqual([]);
    await c.close();
  });
}
