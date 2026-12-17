// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// «Build a Bank» миссиясы (tools/academy/bank.py, bank_pages.py, assets/js/bank.js): банк жүйесінің моделін C++ / Java-да құратын 6 кезең.
// Тексереміз: 7 бет, тексеріс есебі (эталон, типтік қателер, мысалдар) және сілтемелер; бастапқы код тесттен өтпейді, бірінші құлаған тест
// айырмасымен көрсетіледі; эталон барлық тесттен өтеді, «Өткен соң» бөлімі ашылады, прогресс сақталады; келесі кезең құлыпталған,
// өз кодынан не эталоннан басталады; тіл ауыстыру; өз кірісіңмен іске қосу және компиляция қатесі; Exam Lab пен футердегі сілтеме; 360px және axe.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { blockFonts, collectErrors } = require("../support/helpers");

const ROOT = path.resolve(__dirname, "../..");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const IDS = ["s1", "s2", "s3", "s4", "s5", "s6"];
const PAGES = ["index", ...IDS].map((x) => `academy/bank/${x}.html`);
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const dataOf = (f) => JSON.parse(read(f).match(/<script type="application\/json" id="bnk-data">([\s\S]*?)<\/script>/)[1].replace(/<\\\//g, "</"));
const store = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("ao17:bank") || "{}"));

test.beforeEach(async ({ context }) => { await blockFonts(context); });

test("7 бет, тексеріс есебі, дерек және сілтемелер", () => {
  const rep = JSON.parse(read("docs/bank-verify.json"));
  expect(rep.fail).toBe(0);
  expect(rep.stages).toBe(6);
  expect(rep.demos).toBe(10);
  expect(Object.keys(rep.wrongs).length).toBeGreaterThanOrEqual(18);
  for (const [id, w] of Object.entries(rep.wrongs)) for (const [lang, r] of Object.entries(w)) {
    expect(r.native, `${id} ${lang}`).not.toBeNull();
    expect(r.xli, `${id} ${lang}`).toBe(r.native);   // браузер тексерушісі нақты компилятордағы тестте ұстайды
  }
  let tests = 0;
  for (const f of PAGES) {
    const html = read(f), main = html.slice(html.indexOf("<article"), html.indexOf("</article>"));
    expect(html, f).not.toMatch(/INSIDE TECH|Ұстаз/);
    expect(main, f).toMatch(/^<article class="content bnk" id="main"/);
    for (const [, h] of main.matchAll(/href="([^"]+)"/g)) {
      if (h.startsWith("#")) { expect(main.includes(`id="${h.slice(1)}"`), `${f} ${h}`).toBe(true); continue; }
      expect(fs.existsSync(path.join(ROOT, path.dirname(f), h.split("#")[0].split("?")[0])), `${f} ${h}`).toBe(true);
    }
    const d = dataOf(f);
    if (d.home) { expect(d.ids).toEqual(IDS); continue; }
    tests += d.tests.length;
    for (const lang of ["cpp", "java"]) expect(d.ref[lang]).not.toBe(d.start[lang]);
    expect(main).toContain('id="code"');
    expect((main.match(/class="bnk-hint"/g) || []).length, f).toBe(3);
  }
  expect(tests).toBe(rep.tests);
  expect(read("academy/examlab/index.html")).toContain('href="../../academy/bank/index.html"');
  expect(read("index.html")).toContain('href="academy/bank/index.html"');   // футер
});

test("1-кезең: бастапқы код құлайды, айырма көрсетіледі; эталон өтеді, «Өткен соң» ашылады, прогресс сақталады", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("academy/bank/s1.html");
  const d = dataOf("academy/bank/s1.html");
  await expect(page.locator("[data-bk-src]")).toHaveValue(d.start.cpp);
  await expect(page.locator("[data-bk-after]")).toBeHidden();
  await page.getByRole("button", { name: "Тесттерден өткізу" }).click();
  await expect(page.locator(".bnk-verdict")).toHaveText(`0 / ${d.tests.length} тест өтті`);
  await expect(page.locator(".bnk-tests li")).toHaveCount(d.tests.length);
  await expect(page.locator(".bnk-fail h3")).toContainText("1-тест, «мысал»: Қате жауап");
  // бір сөзі қате эталон: айырма бірінші жолда
  await page.locator("[data-bk-src]").fill(d.ref.cpp.replace('"OK "', '"Ok "'));
  await page.getByRole("button", { name: "Тесттерден өткізу" }).click();
  await expect(page.locator(".bnk-fail")).toContainText("Шығыстың 1-жолы басқаша.");
  await expect(page.locator(".bnk-dx").first()).toContainText("OK 1");
  await expect(page.locator(".bnk-dx").nth(1)).toContainText("Ok 1");
  await page.getByRole("button", { name: "Осы кірісті «Іске қосу» өрісіне қою" }).click();
  await expect(page.locator("[data-bk-in]")).toHaveValue(d.tests[0].input);
  // эталон
  await page.locator("[data-bk-src]").fill(d.ref.cpp);
  await page.getByRole("button", { name: "Тесттерден өткізу" }).click();
  await expect(page.locator(".bnk-verdict")).toHaveText(`${d.tests.length} / ${d.tests.length} тест өтті`);
  await expect(page.locator("[data-bk-status]")).toContainText("Кезең өтті");
  await expect(page.locator("[data-bk-after]")).toBeVisible();
  await expect(page.locator("[data-bk-ref]")).toContainText("long long parseMoney");
  await expect(page.locator(".bnk-wrongs > li:visible")).toHaveCount(4);   // C++: 4 типтік қате (біреуі тек C++)
  await expect(page.locator(".bnk-wrongs")).toContainText("Ұстайтын тест: 1-тест, «мысал».");
  await page.locator("[data-bk-rv]").first().check();
  const s = await store(page);
  expect(s.stages.s1.passed.cpp).toBe(true);
  expect(s.stages.s1.code.cpp).toBe(d.ref.cpp);
  expect(s.stages.s1.review.cpp[0]).toBe(true);
  // басты бет: күй және жалғастыру
  await page.goto("academy/bank/index.html");
  await expect(page.locator('.bnk-rows [data-bk-ss="s1"]')).toHaveText("өтті");
  await expect(page.locator("[data-bk-go]")).toHaveText("Жалғастыру: 2-кезең");
  await expect(page.locator("[data-bk-total]")).toContainText("өткен кезең (C++): 1, барлығы 6");
  // 2-кезең өз кодынан басталады
  await page.goto("academy/bank/s2.html");
  await expect(page.locator("[data-bk-lock]")).toBeHidden();
  await expect(page.locator("[data-bk-src]")).toHaveValue(d.ref.cpp);
  await expect(page.locator('[data-bk-start="own"]')).toBeVisible();
  expect(errors).toEqual([]);
});

test("Құлып, тіл ауыстыру, өз кірісіңмен іске қосу, компиляция қатесі, Java эталоны", async ({ page }) => {
  const errors = collectErrors(page);
  const d3 = dataOf("academy/bank/s3.html");
  await page.goto("academy/bank/s3.html");
  await expect(page.locator("[data-bk-lock]")).toBeVisible();
  await expect(page.locator("[data-bk-ide]")).toBeHidden();
  await page.getByRole("button", { name: /Бәрібір ашу/ }).click();
  await expect(page.locator("[data-bk-ide]")).toBeVisible();
  await expect(page.locator("[data-bk-src]")).toHaveValue(d3.start.cpp);
  // Java
  await page.getByRole("button", { name: "Java", exact: true }).first().click();
  await expect(page.locator("[data-bk-src]")).toHaveValue(d3.start.java);
  // өз кірісің: 2-кезеңнің эталоны TRANSFER-ді білмейді
  await page.getByText("Кіріс: өз тексеруің үшін").click();
  await page.locator("[data-bk-in]").fill("OPEN Aru 10.00\nTRANSFER 1 1 1.00\nBALANCE 1\n");
  await page.getByRole("button", { name: "Іске қосу" }).click();
  await expect(page.locator("[data-bk-out]")).toHaveText("OK 1\nERROR unknown command\n10.00\n");
  // компиляция қатесі
  await page.locator("[data-bk-src]").fill(d3.start.java.replace("long v = 0;", "long v = 0"));
  await page.getByRole("button", { name: "Іске қосу" }).click();
  await expect(page.locator("[data-bk-status]")).toContainText("Компиляция қатесі");
  await expect(page.locator(".ae-hl.bad")).toBeVisible();
  // Java эталоны барлық тесттен өтеді
  await page.locator("[data-bk-src]").fill(d3.ref.java);
  await page.getByRole("button", { name: "Тесттерден өткізу" }).click();
  await expect(page.locator(".bnk-verdict")).toHaveText(`${d3.tests.length} / ${d3.tests.length} тест өтті`);
  const s = await store(page);
  expect(s.lang).toBe("java");
  expect(s.stages.s3.passed.java).toBe(true);
  expect(s.stages.s3.passed.cpp).toBeFalsy();
  // басқа тілде күйі бөлек
  await page.getByRole("button", { name: "C++", exact: true }).first().click();
  await expect(page.locator("[data-bk-after]")).toBeHidden();
  await page.goto("academy/bank/index.html");
  await expect(page.locator('.bnk-rows [data-bk-ss="s3"]')).toHaveText("Java-да өтті");
  // теориядағы бағдарлама таңдалған тілде (5-кезең: object slicing)
  await page.goto("academy/bank/s5.html");
  await expect(page.locator('#learn [data-bk-only="cpp"]')).toBeVisible();
  await expect(page.locator('#learn [data-bk-only="java"]')).toBeHidden();
  await expect(page.locator('#learn [data-bk-only="cpp"]')).toContainText("vector<Account*> byPointer;");
  expect(errors).toEqual([]);
});

test("360px: көлденең жылжымайды; axe таза (жарық және қараңғы тақырып)", async ({ browser }) => {
  for (const scheme of ["light", "dark"]) {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, reducedMotion: "reduce", colorScheme: scheme });
    await blockFonts(ctx);
    const page = await ctx.newPage();
    for (const u of PAGES) {
      await page.goto(u);
      if (u.endsWith("s1.html")) {
        await page.getByRole("button", { name: "Тесттерден өткізу" }).click();
        await expect(page.locator(".bnk-fail")).toBeVisible();
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${scheme} ${u}`).toBe(true);
      await page.addScriptTag({ content: AXE });
      const v = await page.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
        .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
      expect(v, `${scheme} ${u}`).toEqual([]);
    }
    await ctx.close();
  }
});
