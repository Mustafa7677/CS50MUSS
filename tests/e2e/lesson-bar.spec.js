// © 2026 AO17 командасы. All Rights Reserved.
// Академия сабағының жолағы (assets/js/main.js initLessonBar): артқа · орны мен прогресі · келесі.
// Тексереміз: жолақ сабақтың өз сілтемелерінен құрылады (жаңа бет ойдан қосылмайды), шапканың астында үнемі көрінеді,
// каталогтағы академияда «N / M» және осы құрылғыда аяқталғаны шығады, басқа академияда жол картасының атауы қалады,
// академияның басты бетінде жолақ жоқ, телефонда көлденең айналу жоқ және батырмалар 44px.
const { test, expect } = require("@playwright/test");
const { blockFonts, collectErrors, addAxe } = require("../support/helpers");

test("мансап академиясы: артқа, 2 / 12, аяқталғаны, келесі; айналдырғанда көрініп тұрады", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("academy/career/c02.html");
  await page.evaluate(() => localStorage.setItem("ao17:career", JSON.stringify({ lessons: { c01: { quiz: true, t: Date.now() } } })));
  await page.reload();
  const bar = page.locator("#main > nav.lbar");
  await expect(bar).toHaveCount(1);
  await expect(bar.locator(".lb-back")).toHaveAttribute("href", /academy\/career\/index\.html$/);
  await expect(bar.locator(".lb-name")).toHaveText("Мансап академиясы");
  await expect(bar.locator(".lb-pos b")).toHaveText("2 / 12");
  await expect(bar.locator(".lb-done")).toHaveText("1 аяқталды");
  await expect(bar.locator(".lb-bar")).toHaveAttribute("aria-valuenow", "8");
  await expect(bar.locator(".lb-next")).toHaveAttribute("href", /academy\/career\/c03\.html$/);
  await expect(bar.locator(".lb-next")).toHaveText("Келесі сабақ →");   // келесі қадам емес, басқа сабақ ашылатыны жазулы
  // беттің соңына айналдырғанда да шапканың астында тұрады
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.6));
  await page.waitForTimeout(200);
  const tb = await page.locator(".topbar").boundingBox();
  const b = await bar.boundingBox();
  expect(b.y).toBeGreaterThanOrEqual(tb.y + tb.height - 1);
  expect(b.y).toBeLessThan(tb.y + tb.height + 4);
  await addAxe(page);
  const v = await page.evaluate(async () => (await axe.run(document.querySelector("nav.lbar"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
    .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
  expect(v).toEqual([]);
  await bar.locator(".lb-next").click();
  await expect(page).toHaveURL(/academy\/career\/c03\.html$/);
  await expect(page.locator("nav.lbar .lb-pos b")).toHaveText("3 / 12");
  expect(errs).toEqual([]);
});

test("3D зертхана, CS Universe, Code Exam: әр түрлі беттегі жолақ", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.goto("academy/3d/ai/ai-2-neuron.html");
  let bar = page.locator("nav.lbar");
  await expect(bar.locator(".lb-back")).toHaveAttribute("href", /academy\/3d\/index\.html#ai$/);
  await expect(bar.locator(".lb-pos b")).toHaveText("2 / 15");
  await expect(bar.locator(".lb-next")).toHaveAttribute("href", /ai-3-network\.html$/);
  // каталогта жоқ CS Universe: прогресс ойдан шықпайды, жол картасының атауы қалады
  await page.goto("academy/m01/l01.html");
  bar = page.locator("nav.lbar");
  await expect(bar.locator(".lb-name")).toHaveText("Модуль картасы");
  await expect(bar.locator(".lb-pos")).toHaveText("1-сабақ");
  await expect(bar.locator(".lb-bar")).toHaveCount(0);
  await expect(bar.locator(".lb-next")).toHaveAttribute("href", /academy\/m01\/l02\.html$/);
  // Code Exam соңғы сабағы: келесі қадам - академияның басты беті
  await page.goto("academy/codeexam/c20.html");
  bar = page.locator("nav.lbar");
  await expect(bar.locator(".lb-pos b")).toHaveText("20 / 20");
  await expect(bar.locator(".lb-next")).toHaveAttribute("href", /academy\/codeexam\/index\.html$/);
  await expect(bar.locator(".lb-next")).toHaveText("Келесі →");   // бұл - сабақ емес, академияның басты беті
  // академияның басты бетінде жолақ жоқ
  await page.goto("academy/career/index.html");
  await expect(page.locator("nav.lbar")).toHaveCount(0);
  expect(errs).toEqual([]);
});

test("телефон: жолақ сыяды, батырмалар 44px, төменгі навигациямен қабаттаспайды", async ({ browser }) => {
  for (const theme of ["light", "dark"]) {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, colorScheme: theme, hasTouch: true, isMobile: true });
    await blockFonts(ctx);
    const page = await ctx.newPage();
    const errs = collectErrors(page);
    await page.goto("academy/career/c02.html");
    const bar = page.locator("nav.lbar");
    await expect(bar.locator(".lb-pos b")).toHaveText("2 / 12");
    const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    expect(m.sw, theme).toBeLessThanOrEqual(m.cw);
    for (const a of await bar.locator("a").all()) {
      const b = await a.boundingBox();
      expect(Math.min(b.width, b.height)).toBeGreaterThanOrEqual(44);
    }
    const b = await bar.boundingBox(), bn = await page.locator(".bnav").boundingBox();
    expect(b.x + b.width).toBeLessThanOrEqual(360);
    expect(b.y + b.height).toBeLessThanOrEqual(bn.y);
    expect(errs).toEqual([]);
    await ctx.close();
  }
});
