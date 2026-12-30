// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE.md
// Баяу байланыста бет секірмейді: скриптпен қосылатын бөліктердің (сабақ жолағы, ойнатқыш, бүйір мәзір, жол көрсеткіш, кабинет қойындылары)
// орны алдын ала сақталады. Веб-қаріп кеш келсе де мәтін жылжымайды: қосалқы қаріптің ені сол (assets/fonts/fonts.css: InterA, SerifT), ал абзацтың ені em-мен берілген (ch қаріп ауысқанда өзгереді). Белгі - main.js қоятын html.has-js; ao-wings.js мүлде жүктелмесе, барлық формат ашық қалады.
const { test, expect } = require("@playwright/test");
const { blockFonts } = require("../support/helpers");

test.beforeEach(async ({ context }) => { await blockFonts(context); });
const top = (page, q) => page.locator(q).first().evaluate((e) => Math.round(e.getBoundingClientRect().top + scrollY));

for (const [w, h] of [[390, 844], [1366, 768]]) {
  test(`сабақ: форматтар скрипті кешіксе де мәтін орнында тұрады (${w}px)`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    let go;
    const hold = new Promise((r) => { go = r; });
    await page.route(/ao-wings\.js/, async (r) => { await hold; await r.continue(); });
    await page.goto("academy/finance/f07.html", { waitUntil: "commit" });
    await page.waitForSelector("#quiz", { state: "attached" });
    await page.waitForTimeout(500);
    await expect(page.locator(".wg-p:visible")).toHaveCount(1);   // сегіз формат бірінен соң бірі ашық тұрып, кейін жиналып қалмайды
    const was = [await top(page, "#wp-f"), await top(page, "#s1")];
    go();
    await expect(page.locator(".wg.js .wv")).toBeVisible();
    await page.waitForLoadState("load");
    await page.waitForTimeout(500);
    const now = [await top(page, "#wp-f"), await top(page, "#s1")];
    expect(Math.abs(now[0] - was[0]), `формат тақтасы ${was[0]} -> ${now[0]}`).toBeLessThanOrEqual(60);
    expect(Math.abs(now[1] - was[1]), `сабақ мәтіні ${was[1]} -> ${now[1]}`).toBeLessThanOrEqual(80);
  });
}

test("форматтар скрипті жүктелмесе, барлық формат пен фильмнің мәтіні ашық", async ({ page }) => {
  await page.route(/ao-wings\.js/, (r) => r.abort());
  await page.goto("academy/finance/f07.html");
  await expect(page.locator("html")).not.toHaveClass(/has-js/);
  expect(await page.locator(".wg-p:visible").count()).toBeGreaterThan(4);
  await expect(page.locator("[data-film-text] .wv-list")).toBeVisible();
  await expect(page.locator(".wg-time")).toBeHidden();   // маршрут батырмалары скриптсіз жұмыс істемейді
});

for (const [w, h] of [[390, 844], [1366, 768]]) {
  test(`негізгі беттер кеш келген скрипттен секірмейді (${w}px)`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: w, height: h });
    await page.addInitScript(() => {
      window.__shift = 0;
      new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.__shift += e.value; })).observe({ type: "layout-shift", buffered: true });
      try { sessionStorage.setItem("ao17:intro", "1"); } catch (e) { /* жеке режим */ }
    });
    await page.route(/\/assets\/js\/(?!main\.js)[\w-]+\.js/, async (r) => { await new Promise((f) => setTimeout(f, 350)); await r.continue(); });
    for (const u of ["index.html", "academies.html", "yurt.html", "profile.html", "academy/finance/f07.html", "academy/sat/index.html", "academy/study.html", "login.html", "exam.html", "map.html"]) {
      await page.goto(u);
      await page.waitForTimeout(1200);
      expect(await page.evaluate(() => window.__shift), u).toBeLessThan(0.1);
    }
  });
}

test("қайтып келген оқушы: кабинетте «Келесі қадам» кеш келсе де төмендегі тізім секірмейді", async ({ browser }) => {
  for (const [w, h] of [[390, 844], [1366, 768]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    await blockFonts(ctx);
    await ctx.addInitScript(() => {
      window.__shift = 0;
      new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.__shift += e.value; })).observe({ type: "layout-shift", buffered: true });
      try { sessionStorage.setItem("ao17:intro", "1"); localStorage.setItem("ao17:business", JSON.stringify({ lessons: { b01: { ck: [1], t: Date.now() - 864e5 } }, fmt: { r: { b01: 1 } } })); } catch (e) { /* жеке режим */ }
    });
    await ctx.route("**/assets/js/ao-next.js*", async (r) => { await new Promise((f) => setTimeout(f, 500)); await r.continue(); });
    const page = await ctx.newPage();
    await page.goto("profile.html");
    await expect(page.locator("[data-ao-next] .nx")).toBeVisible();
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => window.__shift), `${w}px`).toBeLessThan(0.05);
    await ctx.close();
  }
});
