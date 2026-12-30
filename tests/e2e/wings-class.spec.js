// © 2026 AO17 командасы. All Rights Reserved.
// «Тақта режимі» (assets/js/ao-wings-class.js): бүкіл сабақ бір проекторда. Жоспар, слайдтар, пернелер, қол санау, үй тапсырмасының QR-коды,
// соңғы партадан оқылатын көлем, 4:3 проектор мен телефон, бет өз қалпына қайтады, сынып туралы ештеңе сақталмайды.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const { blockFonts, collectErrors } = require("../support/helpers");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const axe = (page) => page.evaluate(async () => (await window.axe.run(document.querySelector(".wt"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
  .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes[0].html.slice(0, 140)}`));
/** Беттегі батырма ao-wings.js-ке тәуелді: мұнда скрипттің өзін ғана тексереміз (ол ?taqta барда өзі ашылады). */
async function openClass(page, url) {
  await page.goto(url);
  await page.waitForFunction(() => window.AO17Wings || !document.getElementById("wg-data"));
  if (!(await page.evaluate(() => !!window.AO17Class))) await page.addScriptTag({ url: await page.evaluate(() => document.querySelector('script[src*="assets/js/"]').src.replace(/assets\/js\/.*/, "assets/js/ao-wings-class.js")) });
  await expect(page.locator(".wt")).toBeVisible();
}
const step = (page) => page.locator(".wt-rail [aria-current=step]");
test.beforeEach(async ({ context }) => { await blockFonts(context); });
test.use({ viewport: { width: 1366, height: 768 }, reducedMotion: "reduce" });

test("20 минуттық сабақ пернемен басынан соңына дейін: әр слайд сыяды, жазуы 28px-тен кіші емес, ештеңе сақталмайды", async ({ page }) => {
  test.setTimeout(120_000);
  const errs = collectErrors(page);
  await openClass(page, "academy/business/b01.html?taqta=20");
  const mins = (await page.locator(".wt-pb li:not(.is-off) b").allInnerTexts()).map((t) => parseInt(t, 10));
  expect(mins.reduce((a, b) => a + b, 0)).toBe(20);
  // main.js бірінші кірген күнді бет ашылған соң кідіріп жазады: соны күтіп, сосын ғана салыстырамыз
  await expect.poll(() => page.evaluate(() => localStorage.getItem("cs50kz:first"))).not.toBeNull();
  const before = await page.evaluate(() => JSON.stringify(localStorage));
  await page.keyboard.press("ArrowRight");
  const seen = new Set(), bad = [];
  for (let i = 0; i < 60 && await page.locator(".wt").count(); i++) {
    const r = await page.evaluate(() => {
      const m = document.querySelector(".wt-m"), h = m.querySelector(".wt-s"), k = document.querySelector(".wt-rail [aria-current]").textContent.trim(), out = [];
      if (m.scrollWidth > m.clientWidth + 1) out.push("ені асты");
      if (!h.matches(".is-game, .is-film, .is-tool") && m.scrollHeight > m.clientHeight + 2) out.push(`биіктігі асты: ${m.scrollHeight} > ${m.clientHeight}`);
      // Мазмұн мәтіні: көмекші батырма (+1), сілтеме мен фильмнің басқаруы есепке кірмейді
      if (!h.matches(".is-film, .is-game, .is-fig")) h.querySelectorAll("h2:not(.mk-sr), blockquote, .wt-opt, .wt-say p, .wt-cap, .wt-cq, .wt-ch, .wt-rv, .wt-sum li, .wt-gl").forEach((e) => { const f = parseFloat(getComputedStyle(e).fontSize); if (e.getClientRects().length && f < 28) out.push(`${f}px: ${e.textContent.slice(0, 40)}`); });
      return { k, out };
    });
    seen.add(r.k.replace(/\s*\d+$/, ""));
    r.out.forEach((x) => bad.push(`${r.k}: ${x}`));
    // Ойынның ішінде көрсеткі ойынға тиесілі: слайдты PageDown ауыстырады
    await page.keyboard.press("PageDown");
  }
  expect(bad).toEqual([]);
  expect([...seen]).toEqual(["Кіріспе", "Фильм", "Жағдаят", "Ойын", "Шығу сұрағы", "Қорытынды"]);
  await expect(page.locator(".wt")).toHaveCount(0);
  expect(page.url()).not.toContain("taqta");
  // Фильм өз орнына қайтты, бет қайтадан белсенді
  await expect(page.locator("#wp-f .wv")).toHaveCount(1);
  expect(await page.evaluate(() => [...document.body.children].some((x) => x.inert))).toBe(false);
  expect(await page.evaluate(() => JSON.stringify(localStorage))).toBe(before);
  expect(errs).toEqual([]);
});

test("қол санау: жағдаятта ең көп дауыс алған нұсқа ашылады, шығу сұрағының қорытындысы сандармен шығады", async ({ page }) => {
  await openClass(page, "academy/business/b01.html?taqta=20");
  await page.locator('[data-wta="begin"]').click();
  await page.locator('.wt-rail [aria-label^="Жағдаят"]').click();
  await page.keyboard.press("PageDown");
  await expect(page.locator(".wt-h.is-q, .wt-h")).toBeVisible();
  const opt = page.locator(".wt-s .is-pick li"), txt = (await opt.nth(1).innerText()).replace(/\s+/g, " ");
  await page.keyboard.press("2"); await page.keyboard.press("2"); await page.keyboard.press("1");
  await page.keyboard.press("PageDown");
  await expect(page.locator(".wt-ch")).toBeVisible();
  expect(txt).toContain((await page.locator(".wt-ch").innerText()).replace(/\s+/g, " ").slice(0, 20));
  await expect(page.locator(".wt-cq")).not.toBeEmpty();
  await page.locator('.wt-rail [aria-label^="Шығу сұрағы"]').click();
  for (let i = 0; i < 3; i++) {
    for (const k of ["1", "1", "1", "2"]) await page.keyboard.press(k);
    await expect(page.locator(".wt-rv")).toBeHidden();
    await page.keyboard.press("PageDown");
    await expect(page.locator(".wt-rv")).toBeVisible();       // алдымен себебі, сосын келесі сұрақ
    await expect(page.locator(".wt-s li.is-ok")).toHaveCount(1);
    await page.keyboard.press("PageDown");
  }
  const rows = page.locator(".wt-res li");
  await expect(rows).toHaveCount(3);
  for (const t of await rows.locator("em").allInnerTexts()) expect(t).toMatch(/^[0-4] \/ 4$/);
  await page.locator('.wt-rail [aria-label^="Қорытынды"]').click();
  await page.keyboard.press("PageDown"); await page.keyboard.press("PageDown");
  await expect(page.locator(".wt-qi svg")).toBeVisible();
});

test("пернелер: Esc жауып, фокусты батырмаға қайтарады; N ескертуді жасырады; Tab терезеден шықпайды; қайта ашқанда сол слайд", async ({ page }) => {
  await openClass(page, "academy/finance/f07.html?taqta=1");
  expect(await page.locator(".wt [data-wtm][aria-pressed=true]").innerText()).toBe("45 минут");
  await page.keyboard.press("Escape");
  await expect(page.locator(".wt")).toHaveCount(0);
  const link = page.locator(".topbar a").first();
  await link.focus();
  await page.evaluate(() => { AO17Class.open(); });
  await expect(page.locator(".wt")).toBeVisible();
  for (let i = 0; i < 25; i++) { await page.keyboard.press(i % 4 ? "Tab" : "Shift+Tab"); expect(await page.evaluate(() => !!document.activeElement.closest(".wt") || document.activeElement === document.body)).toBe(true); }
  await page.locator('[data-wta="begin"]').click();
  await page.keyboard.press("PageDown"); await page.keyboard.press("PageDown");
  await expect(step(page)).toContainText("Фильм");
  await page.keyboard.press("n");
  await expect(page.locator(".wt-note")).toBeHidden();
  await page.evaluate(() => AO17Class.close());
  await expect(link).toBeFocused();
  await page.evaluate(() => { AO17Class.open(); });
  await expect(step(page)).toContainText("Фильм");
  await expect(page.locator(".wt-note")).toBeHidden();
});

for (const [w, h, theme] of [[1366, 768, "light"], [1024, 768, "dark"], [390, 844, "light"], [360, 740, "dark"]]) {
  test(`${w}x${h} ${theme}: көлденең жылжымайды, axe таза, батырмалары 44px`, async ({ page }) => {
    test.setTimeout(240_000);   // тоғыз қадамның әрқайсысында толық axe
    await page.setViewportSize({ width: w, height: h });
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
    await openClass(page, "academy/business/b01.html?taqta=45");
    await page.addScriptTag({ content: AXE });
    const look = async (at) => {
      expect(await axe(page), at).toEqual([]);
      expect(await page.evaluate(() => { const m = document.querySelector(".wt-m"); return [m.scrollWidth - m.clientWidth, document.documentElement.scrollWidth - innerWidth].every((x) => x <= 1); }), at).toBe(true);
      expect(await page.evaluate(() => [...document.querySelectorAll(".wt-ft button, .wt-top > button, .wt-n button, [data-wta=begin]")].filter((b) => b.getClientRects().length).map((b) => b.getBoundingClientRect()).filter((r) => r.height < 43.5 || r.width < 43.5).length), at).toBe(0);
    };
    await look("жоспар");
    await page.locator('[data-wta="begin"]').click();
    for (const s of await page.locator(".wt-rail button").evaluateAll((b) => b.map((x) => x.dataset.wts))) {
      await page.locator(`[data-wts="${s}"]`).evaluate((b) => b.click());
      if (await page.locator(".wt-s.is-game").count()) await expect(page.locator(".wt-game .ug [data-j]").first()).toBeVisible();
      await look(await step(page).innerText());
    }
    // Жауабы ашылғанда түсіндірмесі экранда көрінеді, кіші экранда да
    await page.locator('.wt-rail [aria-label^="Шығу сұрағы"]').evaluate((b) => b.click());
    await page.keyboard.press("PageDown");
    await expect(page.locator(".wt-rv")).toBeInViewport({ ratio: .9 });
  });
}
