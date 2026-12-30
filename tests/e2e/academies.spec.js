// © 2026 AO17 командасы. All Rights Reserved.
// Үш академия: «Платформа туралы» беті, бағдарламалау академиясының маршруттары, ағылшын дағдылар зертханасы, мәзір.
const { test, expect } = require("@playwright/test");
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const { blockFonts, collectErrors, addAxe, ROOT } = require("../support/helpers");

const { site_stats: S } = JSON.parse(execFileSync("python3", [path.join(ROOT, "tools/build.py"), "--stats"], { encoding: "utf8" }));
const CODE = ["x", "python", "sql", "ai", "web", "cpp", "java"];

test("«Платформа туралы»: бір тақырып, бір жол нұсқағыш, алты бағыт; ескі биіктіктің үштен бірінен аспайды", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.goto("platform.html");
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator("h1")).toHaveText("Платформа туралы");
  await expect(page.locator(".crumbs")).toHaveCount(1);
  // мәзір «Басты» бөлімін белгілемейді
  await expect(page.locator('.bnav a[data-sec="home"]')).not.toHaveClass(/\bon\b/);
  // каталог қайталанбайды: алты бағыт сүзгісі ашық каталогқа апарады, сандары каталогпен бірдей
  const dirs = page.locator("#academies li a");
  const hrefs = await dirs.evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  expect(hrefs).toEqual(["edu", "tech", "prof", "uni", "future", "money"].map((g) => `academies.html?g=${g}`));
  const cat = fs.readFileSync(path.join(ROOT, "academies.html"), "utf8");
  for (const [i, g] of ["edu", "tech", "prof", "uni", "future", "money"].entries()) {
    const n = (cat.match(new RegExp(`<a class="acat-card"[^>]*data-g="${g}"`, "g")) || []).length;
    await expect(dirs.nth(i)).toContainText(`${n} академия`);
  }
  // бұрынғы сілтемелер орнынан табылады
  for (const id of ["story", "academies", "courses", "tech-academies", "skill-academies", "pro-academies", "intl-academies", "session-academies", "d8-academies", "future-academies", "market-academies", "scene-team", "teachers", "news"]) await expect(page.locator("#" + id), id).toHaveCount(1);
  // ортақ сипаттама академия санын тізілімнен алады
  for (const m of ['meta[name="description"]', 'meta[property="og:description"]']) expect(await page.locator(m).getAttribute("content")).toContain("35 академия");
  await expect(page.locator("main")).not.toContainText("Қай қақпаны ашасыз");
  for (const [w, max] of [[1366, 5168], [390, 9120], [360, 9500]]) {
    await page.setViewportSize({ width: w, height: 850 });
    const m = await page.evaluate(() => ({ h: document.documentElement.scrollHeight, over: document.documentElement.scrollWidth - innerWidth }));
    expect(m.h, `${w}px: биіктік`).toBeLessThanOrEqual(max);
    expect(m.over, `${w}px: көлденең жылжу`).toBeLessThanOrEqual(0);
  }
  // қағазда: қараңғы тақталардың суреті жиналады, жазуы қара
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".pl-art")).toBeHidden();
  await expect(page.locator(".pl-team h2")).toHaveCSS("color", "rgb(0, 0, 0)");
  expect(errs).toEqual([]);
});

for (const scheme of ["light", "dark"]) {
  test(`«Платформа туралы»: ${scheme} түсте axe таза, батырмалар саусаққа сай, мәтін 12px-тен кіші емес`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: scheme, reducedMotion: "reduce" });
    await blockFonts(ctx);
    const page = await ctx.newPage();
    await page.goto("platform.html");
    await page.locator(".pl-news summary").click();
    // артта қалған оқушының жолағы екі түсте де ескерту түсінде; жол нұсқағыш мазмұнмен бір сызықта
    const bar = await page.locator(".tb-bar i").evaluateAll((els) => els.map((e) => [!!e.closest(".tb-late"), getComputedStyle(e).backgroundColor]));
    expect(new Set(bar.filter((b) => !b[0]).map((b) => b[1])).has(bar.find((b) => b[0])[1])).toBe(false);
    await page.setViewportSize({ width: 1366, height: 850 });
    const x = (s) => page.locator(s).first().evaluate((e) => Math.round(e.getBoundingClientRect().left));
    expect(await x(".pl > .crumbs")).toBe(await x(".pl-hero"));
    await page.setViewportSize({ width: 390, height: 844 });
    await addAxe(page);
    const bad = await page.evaluate(async () => (await axe.run(document.querySelector("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
      .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes[0].html.slice(0, 140)}`));
    expect(bad).toEqual([]);
    const small = await page.evaluate(() => {
      const out = [];
      document.querySelectorAll("main a, main summary").forEach((a) => {
        if (a.closest(".crumbs") || (a.closest("p") && !a.closest(".pl-more"))) return;   // ортақ жол нұсқағыш пен мәтін ішіндегі сілтеме
        const r = a.getBoundingClientRect(); if (r.height && r.height < 44) out.push(`${a.textContent.trim().slice(0, 30)}: ${Math.round(r.height)}px`);
      });
      const w = document.createTreeWalker(document.querySelector("main"), NodeFilter.SHOW_TEXT);
      while (w.nextNode()) {
        const e = w.currentNode.parentElement;
        if (w.currentNode.data.trim() && e.offsetParent && !e.closest("svg") && parseFloat(getComputedStyle(e).fontSize) < 12) out.push("ұсақ: " + w.currentNode.data.trim().slice(0, 30));
      }
      return out;
    });
    expect(small).toEqual([]);
    await ctx.close();
  });
}

test("бағдарламалау академиясы: жеті маршрут, бекеттер лекциялармен сәйкес, прогресс пен мақсат", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.addInitScript(() => { if (!sessionStorage.getItem("s")) { sessionStorage.setItem("s", 1); localStorage.setItem("cs50kz:progress", JSON.stringify({ read: { "week-0": true, "python:week-0": true, "python:week-1": true } })); } });
  await page.goto("programming.html");
  await expect(page.locator(".pa-track")).toHaveCount(7);
  for (const c of CODE) await expect(page.locator(`#t-${c} .pa-line li`)).toHaveCount(S.by_course[c].lect);
  // оқылғандар белгіленеді, келесі бекет - ағымдағы қадам
  await expect(page.locator("#t-x .pa-line li.done")).toHaveCount(1);
  await expect(page.locator("#t-x .pa-line li.cur")).toHaveAttribute("data-id", "week-1");
  await expect(page.locator("#t-python .pa-stat")).toHaveText(`2/${S.by_course.python.lect} оқылды`);
  await expect(page.locator("#t-python .pa-next")).toHaveAttribute("href", "python/lectures/week-2.html");
  await expect(page.locator("#t-python .pa-next")).toContainText("Жалғастыру:");
  await expect(page.locator("#t-sql .pa-next")).toHaveText("Бастау");
  // мақсат: жасанды интеллект -> Python, сосын AI; таңдау сақталады
  await page.click('.pa-goal[data-goal="ai"]');
  await expect(page.locator('.pa-goal[data-goal="ai"]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".pa-steps li")).toHaveCount(2);
  await expect(page.locator(".pa-steps a").first()).toHaveAttribute("href", "#t-python");
  await expect(page.locator(".pa-track.pa-pick")).toHaveCount(2);
  await page.reload();
  await expect(page.locator('.pa-goal[data-goal="ai"]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".pa-track.pa-pick")).toHaveCount(2);
  expect(errs).toEqual([]);
});

test("English Academy: дағдылар зертханасы - диктант, оқу, жазу, жеке прогресс кестесі", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.goto("en/skills.html");
  await expect(page.locator(".sk-cell")).toHaveCount(24);
  await expect(page.locator('.sk-lv[data-lv="A0"]')).toHaveAttribute("aria-pressed", "true");
  // диктант: тыныс белгісі мен бас әріп маңызды емес; қате сөз белгіленеді
  await page.fill("#dict-A0-0", "hello my name is aru");
  await page.click(".sk-item >> nth=0 >> .sk-check");
  await expect(page.locator(".sk-item").first()).toHaveClass(/is-done/);
  await page.fill("#dict-A0-1", "this is my computers");
  await page.press("#dict-A0-1", "Enter");
  await expect(page.locator(".sk-item").nth(1).locator(".sk-miss")).toHaveText("computer");
  await expect(page.locator('.sk-cell[data-lv="A0"][data-sk="listen"] em')).toHaveText("20%");
  // оқу: сөзді басқанда аудармасы, сұрақтар тексеріледі
  await page.click("#tab-read");
  await expect(page.locator("#tab-read")).toHaveAttribute("aria-selected", "true");
  await page.locator(".sk-gl").first().click();
  await expect(page.locator(".sk-tr").first()).toBeVisible();
  for (const [i, v] of [[0, 1], [1, 1], [2, 1], [3, 0]]) await page.check(`input[name="read-A0-${i}"][value="${v}"]`);
  await page.click(".sk-quiz button[type=submit]");
  await expect(page.locator(".sk-quiz .sk-res")).toContainText("4/4");
  // жазу: сөз саны мен тексеру тізімі
  await page.click("#tab-write");
  await page.fill(".sk-ta", "Hello there.");
  await page.click(".sk-submit");
  await expect(page.locator(".sk-panel .sk-res")).toContainText("Тағы");
  await page.fill(".sk-ta", "Hello! My name is Aidos. I am nineteen years old and I am from Taraz. I like music, football and computers. I like Python too.");
  await expect(page.locator(".sk-checks li.ok")).toHaveCount(3);
  await page.click(".sk-submit");
  await expect(page.locator(".sk-panel .sk-res")).toContainText("Барлық талап орындалды");
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem("cs50kz:en:skills")));
  expect(st.A0).toEqual({ dict: [0], read: 100, write: true });
  // кесте ұяшығы деңгей мен дағдыны ашады; деңгей сақталады
  await page.click('.sk-cell[data-lv="B2"][data-sk="speak"]');
  await expect(page.locator("#tab-speak")).toHaveAttribute("aria-selected", "true");
  await expect(page.locator(".sk-phrase").first()).toHaveText("I should have checked the logs earlier.");
  await page.reload();
  await expect(page.locator('.sk-lv[data-lv="B2"]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator('.sk-cell[data-lv="A0"][data-sk="write"] em')).toHaveText("100%");
  expect(errs).toEqual([]);
});

test("English Academy: деңгей тестінің ұсынысы зертхананың әдепкі деңгейі; «Дағдылар» барлық ағылшын беттерінде", async ({ page }) => {
  await blockFonts(page.context());
  await page.addInitScript(() => localStorage.setItem("cs50kz:en:placement", JSON.stringify({ rec: 3 })));
  await page.goto("en/skills.html");
  await expect(page.locator('.sk-lv[data-lv="B1"]')).toHaveAttribute("aria-pressed", "true");
  for (const url of ["en/index.html", "en/vocab.html", "en/lectures/week-5.html"]) {
    await page.goto(url);
    await expect(page.locator('.en-subnav a:text-is("Дағдылар")')).toHaveCount(1);
  }
  await page.goto("en/index.html");
  await expect(page.locator("h1")).toContainText("English Academy");
  await expect(page.locator('a.en-tool-card[href="skills.html"]')).toBeVisible();
});

test("мәзір мен витрина: курстар үш академия бойынша топталған", async ({ page }) => {
  await blockFonts(page.context());
  await page.goto("courses.html");
  await expect(page.locator(".cx-acad")).toHaveCount(3);
  await expect(page.locator(".cx-acad a")).toHaveText(["Бағдарламалау академиясы", "English Academy", "Математика академиясы"]);
  await page.click(".course-pill");
  await expect(page.locator(".course-menu .cm-sep")).toHaveCount(3);
  expect(await page.locator(".course-menu .cm-sep").evaluateAll((as) => as.map((a) => a.getAttribute("href").replace(/^https?:\/\/[^/]+\//, "")))).toEqual(["programming.html", "en/", "math/"]);
  await expect(page.locator(".course-menu .cm-row")).toHaveCount(9);
  // мәзірдің басында алты бағыт, содан кейін ғана курстар; бағытты басқанда оның академиялары ашылады
  await expect(page.locator(".course-menu .cm-head").first()).toHaveText("Академиялар");
  await expect(page.locator(".course-menu .cm-dir b")).toHaveText(["Білім", "Технология", "Кәсіп", "Университет", "Болашақ", "Қаржы"]);
  expect(await page.evaluate(() => !!(document.querySelector(".cm-dirs").compareDocumentPosition(document.querySelector(".cm-row")) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  await expect(page.locator(".course-menu .cm-list .cm-ac")).toHaveCount(35);
  await expect(page.locator(".course-menu .cm-list:visible")).toHaveCount(0);
  await page.click('.cm-dir[data-g="money"]');
  await expect(page.locator('.cm-dir[data-g="money"]')).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator(".course-menu .cm-list:visible .cm-ac b")).toHaveText(["Қаржылық сауаттылық академиясы", "Трейдинг академиясы", "Акциялар академиясы"]);
  await page.click('.cm-dir[data-g="edu"]');
  await expect(page.locator(".course-menu .cm-list:visible .cm-ac")).toHaveCount(9);
  await expect(page.locator('.cm-dir[data-g="money"]')).toHaveAttribute("aria-expanded", "false");
  // біздің курс, зертханалар және жобалар бұрынғыдай қолжетімді
  expect(await page.locator(".course-menu .cm-more a").evaluateAll((as) => as.map((a) => a.getAttribute("href").replace(/^https?:\/\/[^/]+\//, "")))).toEqual(["academy/course.html", "academy/3d/index.html", "academy/3d/app/index.html", "academy/labs/index.html", "academy/pro/index.html", "academy/comics.html", "academy/methods.html", "academy/oyu.html", "academy/bota.html", "academy/xray.html", "academy/morph.html", "academy/study.html"]);
  // академия бетінде мәзір сол академияның бағытымен ашылады
  await page.goto("academy/business/index.html");
  await page.click(".course-pill");
  await expect(page.locator('.cm-dir[data-g="prof"]')).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator('.course-menu .cm-ac[aria-current="true"]')).toContainText("Бизнес мектебі");
  await page.goto("courses.html");
  await expect(page.locator('.footer .ft-col h2:text-is("Академиялар")')).toHaveCount(1);
});
