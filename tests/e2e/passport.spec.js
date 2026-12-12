// © 2026 AO17 командасы. All Rights Reserved.
// «Дағдылар паспорты» (academy/passport.html): бос браузерде адал ескерту, прогрестен деңгей мен дәлел, «Менің оқуым»-нан сілтеме,
// бөлісу сілтемесі (тек деңгейлер), жарық және түнгі режимде қолжетімділік. Ережелердің өзі: tests/academy/passport.test.js.
const { test, expect } = require("@playwright/test");
const { blockFonts, collectErrors, addAxe } = require("../support/helpers");

const SEED = {
  "cs50kz:progress": { read: { "week-0": 1, "week-1": 1 }, quiz: { "week-1": { best: 9, total: 10 }, "python:week-2": { best: 8, total: 10 } }, name: "Айгерім" },
  "cs50kz:exam:cpp": { best: 85 },
  "ao17cs:exam": { p1: { best: 80, runs: 1 } },
  "ao17:career": { lessons: { c01: { quiz: true, t: 1765400000000 } } },
};

async function axeViolations(page) {
  await addAxe(page);
  return page.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
    .filter((x) => x.impact === "serious" || x.impact === "critical").map((x) => `${x.id}: ${x.nodes[0].target.join(" ")}`));
}

test("паспорт: бос браузер - «Дерек жоқ» және адал ескерту; «Менің оқуым»-нан сілтеме бар", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.goto("academy/study.html");
  await expect(page.locator('#main a[href="passport.html"]')).toHaveCount(1);
  await page.goto("academy/passport.html");
  await expect(page.locator(".pp-skill")).toHaveCount(7);
  await expect(page.locator("#pp-thin .pp-warn")).toContainText("прогресс жоқ");
  await expect(page.locator(".pp-skill.pp-l0")).toHaveCount(7);
  expect(errs).toEqual([]);
});

for (const scheme of ["light", "dark"]) {
  test(`паспорт: прогрестен деңгей, дәлел және бөлісу сілтемесі (${scheme})`, async ({ browser }) => {
    const ctx = await browser.newContext({ colorScheme: scheme, reducedMotion: "reduce" });
    await blockFonts(ctx);
    await ctx.addInitScript((seed) => { try { if (!sessionStorage.getItem("pp-seeded")) { Object.entries(seed).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v))); sessionStorage.setItem("pp-seeded", "1"); } } catch (e) { /* about:blank */ } }, SEED);
    const page = await ctx.newPage();
    const errs = collectErrors(page);
    await page.goto("academy/passport.html");
    const prog = page.locator(".pp-skill").filter({ has: page.locator("h3", { hasText: "Бағдарламалау" }) });
    await expect(prog.locator(".pp-level")).toContainText("12 ұпай");   // C++ емтиханы 8 + екі тест 2 + 2
    await expect(prog.locator(".pp-level")).toContainText("емтихан ✓");
    await expect(prog.locator(".pp-self")).toContainText("CS50x: 2 лекция");
    const algo = page.locator(".pp-skill").filter({ has: page.locator("h3", { hasText: "Алгоритмдік ойлау" }) });
    await expect(algo.locator(".pp-level")).toContainText("8 ұпай");
    await expect(page.locator("#pp-thin .pp-warn")).toContainText("Дәлел әзірге аз");
    await expect(page.locator("#pp-name")).toHaveValue("Айгерім");
    await expect(page.locator("#pp-print-name")).toHaveText("Айгерім");
    expect(await axeViolations(page)).toEqual([]);

    await page.locator("#pp-share").click();
    await expect(page.locator("#pp-link-row")).toBeVisible();
    const url = await page.locator("#pp-link").inputValue();
    expect(url).toMatch(/academy\/passport\.html#v1\./);
    const shared = await ctx.newPage();
    await shared.goto("academy/passport.html#" + url.split("#")[1]);
    await expect(shared.locator("#pp-shared")).toBeVisible();
    await expect(shared.locator("#pp-own")).toBeHidden();
    await expect(shared.locator("#pp-shared .pp-who")).toContainText("Айгерім");
    await expect(shared.locator("#pp-shared .pp-skill")).toHaveCount(7);
    await expect(shared.locator("#pp-shared .pp-warn")).toContainText("серверінде тексерілмеген");
    expect(await axeViolations(shared)).toEqual([]);
    expect(errs).toEqual([]);
    await ctx.close();
  });
}
