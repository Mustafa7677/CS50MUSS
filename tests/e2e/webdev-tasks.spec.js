// © 2026 AO17 командасы. All Rights Reserved.
// «Веб-әзірлеу» сабақтарын өзін-өзі тексеру (AO17WebLab.selftest): бастапқы код өтпейді, үлгі шешім өтеді, мысалдар қатесіз ашылады,
// болжаудың белгіленген жауабы шын нәтижемен бірдей. Әр сабақ - жеке тест, сондықтан CI оларды бөліктерге тең бөледі.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { ROOT, blockFonts } = require("../support/helpers");

// Тек дайын сабақтар, кезең бойынша: «HTML · 1-сабақ» белгісі webdev/data/lectures.js ішінен алынады
const box = {};
new Function("window", fs.readFileSync(path.join(ROOT, "webdev/data/lectures.js"), "utf8"))(box);
const stages = new Map();
for (const l of box.CS50KZ_COURSE_LECTURES.webdev) {
  const s = l.num.includes(" · ") ? l.num.split(" · ")[0] : "Қорытынды";
  stages.set(s, [...(stages.get(s) || []), l]);
}

for (const [stage, lessons] of stages) {
  test.describe(`webdev тапсырмалары: ${stage}`, () => {
    for (const l of lessons) {
      test(`${l.num}: ${l.title}`, async ({ page }) => {
        test.setTimeout(150_000);
        await blockFonts(page.context());
        await page.goto(l.url);
        const w = "w" + l.id.replace("week-", "");
        const rows = await page.evaluate(async (id) => { await window.AO17WebLab.ready; return window.AO17WebLab.selftest(id); }, w);
        // Беттегі әр мысал, болжау және тапсырма шынымен тексерілген
        const ids = await page.locator(".wd-live, .wd-predict, .wd-task").evaluateAll((xs) => xs.map((x) => x.dataset.wd).sort());
        expect(rows.map((r) => r.id).sort()).toEqual(ids);
        expect(rows.filter((r) => r.type === "task")).toHaveLength(l.tasks);
        expect(rows.filter((r) => !r.ok).map((r) => `${r.id}: ${r.msg || ""} ${(r.tests || []).filter((t) => !t.ref).map((t) => `✗ ${t.n} (${t.refMsg})`).join("; ")}`)).toEqual([]);
      });
    }
  });
}

test("webdev: тізімдегі сабақ саны дискідегі беттермен бірдей", () => {
  const files = fs.readdirSync(path.join(ROOT, "webdev/lectures")).filter((f) => /^week-\d+\.html$/.test(f));
  expect([...stages.values()].flat().map((l) => path.basename(l.url)).sort()).toEqual(files.sort());
  expect(files.length).toBeGreaterThan(0);
});
