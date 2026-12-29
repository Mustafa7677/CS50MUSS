// © 2026 AO17 командасы. All Rights Reserved.
// «Менің оқуым» бетінің жоғарғы шолуы (academy/study.html #ml, tools/academy_build.py my_learning_html, assets/js/my-learning.js).
// Тексереміз: дерек жоқта ештеңе ойдан қосылмайды (тек бос күй мен сілтемелер), нақты прогресте «Жалғастыру», серия,
// курстар және басталған академиялар дұрыс сан мен дұрыс сабаққа сілтемемен шығады; құралдар бар беттерге апарады;
// бұрынғы бөлімдер (Бүгін, Қайталау, Қателер дәптері…) орнында; телефонда көлденең айналу жоқ.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { ROOT, blockFonts, collectErrors, addAxe } = require("../support/helpers");

const exists = (href) => fs.existsSync(path.join(ROOT, "academy", href.split("#")[0]));
const dayKey = (off) => { const d = new Date(Date.now() - off * 86400000); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };

test("«Менің оқуым»: прогресс жоқта тек бос күй, құралдар мен бөлімдерге сілтеме", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.goto("academy/study.html");
  const ml = page.locator("#ml");
  await expect(ml.locator("h2#ml-h")).toHaveText("Қай жерде тоқтадың");
  await expect(ml.locator(".ml-empty")).toBeVisible();
  await expect(ml.locator('.ml-resume a[href="../academies.html"]')).toBeVisible();
  await expect(ml.locator("#ml-streak")).toBeHidden();
  await expect(ml.locator("#ml-acads")).toBeHidden();
  await expect(ml.locator(".my-courses")).toBeHidden();
  const tools = await ml.locator(".ml-tools a").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  expect(tools).toEqual(["cards.html", "problems.html", "exam.html", "plan.html", "map.html", "../student.html"]);
  for (const h of tools) expect(exists(h), h).toBe(true);
  const jump = await ml.locator(".ml-jump a").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  expect(jump).toEqual(["#st-today", "#st-review", "#st-skills", "#st-notebook", "#st-history"]);
  for (const h of jump) await expect(page.locator(h)).toHaveCount(1);
  // шолу кабинеттің бұрынғы бөлімдерінен жоғары
  expect(await page.evaluate(() => !!(document.getElementById("ml").compareDocumentPosition(document.getElementById("st-today")) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  await expect(page.locator("#st-export")).toHaveCount(1);
  await addAxe(page);
  const v = await page.evaluate(async () => (await axe.run(document.getElementById("ml"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
    .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
  expect(v).toEqual([]);
  expect(errs).toEqual([]);
});

test("«Менің оқуым»: нақты прогресс - жалғастыру, серия, курстар, басталған академиялар", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.goto("academy/study.html");
  const now = Date.now();
  await page.evaluate(({ now, d0, d1, d5 }) => {
    localStorage.setItem("ao17:career", JSON.stringify({ lessons: { c01: { quiz: true, t: now - 3600000 }, c02: { ck: [1] } } }));
    localStorage.setItem("ao17:finance", JSON.stringify({ lessons: { f01: { quiz: true, t: now - 5 * 86400000 } } }));
    localStorage.setItem("cs50kz:progress", JSON.stringify({ read: { "week-0": 1 }, quiz: {}, last: null }));
    localStorage.setItem("cs50kz:days", JSON.stringify({ [d0]: 2, [d1]: 1, [d5]: 3 }));
  }, { now, d0: dayKey(0), d1: dayKey(1), d5: dayKey(5) });
  await page.reload();
  const ml = page.locator("#ml");
  const r = ml.locator("#ml-resume");
  await expect(r).toContainText("Басталған сабақ");
  await expect(r).toContainText("Мансап академиясы · 1 / 12 сабақ аяқталды");
  await expect(r.locator(".ml-empty")).toHaveCount(0);
  await expect(r.locator("a.ml-go")).toHaveAttribute("href", /academy\/career\/c02\.html$/);
  // кабинетпен бір сан: AO17Me есептейді
  expect(await page.evaluate(() => { const a = AO17Me.local().list.find((x) => x.id === "career"); return [a.done, a.begun, a.total, a.cur.id]; })).toEqual([1, 1, 12, "c02"]);
  const s = ml.locator("#ml-streak");
  await expect(s).toBeVisible();
  await expect(s.locator(".ml-sn")).toHaveText("2");
  await expect(s.locator(".ml-sb")).toHaveText("Ең ұзын серия: 2 күн · белсенді күн: 3");
  await expect(s).toHaveAttribute("href", "../yurt.html");
  await expect(ml.locator(".my-courses .mc-card")).toHaveCount(1);
  // басталған академиялар: соңғы оқылғаны бірінші, әрқайсысында келесі сабақ
  const acs = ml.locator("#ml-acads .ml-ac");
  await expect(acs).toHaveCount(2);
  await expect(acs.nth(0)).toContainText("Мансап академиясы");
  await expect(acs.nth(0)).toContainText("1 / 12 сабақ аяқталды · 1 басталған");
  await expect(acs.nth(0).locator(".ml-acgo")).toHaveAttribute("href", /academy\/career\/c02\.html$/);
  await expect(acs.nth(1)).toContainText("Қаржылық сауаттылық академиясы");
  await expect(acs.nth(1).locator(".ml-acgo")).toHaveAttribute("href", /academy\/finance\/f02\.html$/);
  await r.locator("a.ml-go").click();
  await expect(page).toHaveURL(/academy\/career\/c02\.html$/);
  expect(errs).toEqual([]);
});

test("«Менің оқуым»: телефонда көлденең айналу жоқ, батырмалар 44px", async ({ browser }) => {
  for (const theme of ["light", "dark"]) {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, colorScheme: theme, hasTouch: true, isMobile: true });
    await blockFonts(ctx);
    const page = await ctx.newPage();
    const errs = collectErrors(page);
    await page.goto("academy/study.html");
    await page.evaluate(() => localStorage.setItem("ao17:career", JSON.stringify({ lessons: { c01: { quiz: true, t: Date.now() } } })));
    await page.reload();
    await expect(page.locator("#ml-acads")).toBeVisible();
    const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    expect(m.sw, theme).toBeLessThanOrEqual(m.cw);
    for (const a of await page.locator("#ml .ml-tools a, #ml .ml-jump a, #ml .ml-acgo, #ml .ml-go").all()) {
      const b = await a.boundingBox();
      expect(Math.min(b.width, b.height)).toBeGreaterThanOrEqual(44);
    }
    expect(errs).toEqual([]);
    await ctx.close();
  }
});
