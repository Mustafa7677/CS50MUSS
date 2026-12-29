// © 2026 AO17 командасы. All Rights Reserved.
// Үш академия: басты беттегі анимациялық оқиға, бағдарламалау академиясының маршруттары, ағылшын дағдылар зертханасы, мәзір.
const { test, expect } = require("@playwright/test");
const { execFileSync } = require("child_process");
const path = require("path");
const { blockFonts, collectErrors, ROOT } = require("../support/helpers");

const { site_stats: S } = JSON.parse(execFileSync("python3", [path.join(ROOT, "tools/build.py"), "--stats"], { encoding: "utf8" }));
const CODE = ["x", "python", "sql", "ai", "web", "cpp", "java"];

test("оқиға: 1-сахна бірден ойналады, келесі сахналар скролл жеткенде; шаңырақ арқылы өту, үш академия сахнасы", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("platform.html");
  await expect(page.locator("html")).toHaveClass(/st-js/);
  await expect(page.locator(".st-scene")).toHaveCount(8);
  await expect(page.locator(".st-s1")).toHaveClass(/is-on/);
  await expect(page.locator(".ax17")).toHaveCount(0);  // тесттерде кіріспе «көрілген» (helpers.js)
  await expect(page.locator("#scene-2")).not.toHaveClass(/is-on/);
  await expect(page.locator("#academies")).not.toHaveClass(/is-on/);
  await expect(page.locator(".st-s1 h1")).toHaveText("Бір шаңырақ отыз бес академия");
  // скролл сахнаны тек бастайды: экранға кіргенде is-on, анимация өздігінен соңына дейін ойналады
  await page.locator("#scene-2").scrollIntoViewIfNeeded();
  await expect(page.locator("#scene-2")).toHaveClass(/is-on/);
  // шаңырақ арқылы өту: скролл тек іске қосады, шаңырақ өзі үлкейіп жоғалады, үш қақпа өзі ашылады
  await page.locator("#academies").scrollIntoViewIfNeeded();
  await expect(page.locator("#academies")).toHaveClass(/is-on/);
  await page.locator("#academies .ac-grid:not(.ac-grid-t)").scrollIntoViewIfNeeded();
  // алты қақпа: үш негізгі академия + CS Universe, IELTS, Digital SAT; астында жеті технология академиясы (tools/academy/academies.py)
  const main6 = page.locator("#academies .ac-grid:not(.ac-grid-t) .ac-card"), tech = page.locator("#tech-academies .ac-card");
  await expect(page.locator(".ac-card")).toHaveCount(35);   // 6 негізгі + 7 технология + 7 дағды академиясы (Мансап, Бизнес мектебі, Әлемдік нарық, Дизайн, Ғылыми зерттеу, Қаржылық сауаттылық, ЖИ сауаттылығы) + 3 кәсіби (AI және бизнес автоматтандыру, Мобильді қосымша инженериясы, QA және тестілеуді автоматтандыру) + 5 болашақ (World Simulator, AI Research, Robotics, Quantum, Future Systems) + 1 ағылшын тіліндегі (Code Exam Academy) + 3 8D академиясы (Толқын мен дыбыс, 8D университеті: SE, 8D университеті: IS)
  await expect(main6).toHaveCount(6);
  await expect(page.locator("#academies .ac-grid:not(.ac-grid-t) .ac-card.is-open")).toHaveCount(6, { timeout: 10000 });
  await expect(main6.nth(5)).toHaveCSS("opacity", "1", { timeout: 8000 });
  expect(await main6.evaluateAll((as) => as.map((a) => a.getAttribute("href")))).toEqual(["programming.html", "en/", "math/", "academy/index.html", "academy/ielts/index.html", "academy/sat/index.html"]);
  expect(await tech.evaluateAll((as) => as.map((a) => a.getAttribute("href")))).toEqual(["ai", "software", "security", "data", "cloud", "gamedev", "engineering"].map((a) => `academy/${a}/index.html`));
  await tech.last().scrollIntoViewIfNeeded();
  await expect(page.locator("#tech-academies .ac-card.is-open")).toHaveCount(7, { timeout: 10000 });
  await expect(page.locator('.ac-more-f a[href="academy/study.html"]')).toHaveCount(1);
  await expect(page.locator('.ac-card[href="programming.html"] .ac-facts')).toContainText(`${S.by_course.x.lect + CODE.slice(1).reduce((n, c) => n + S.by_course[c].lect, 0)} лекция`);
  // Дизайн 6.0: мультфильм кейіпкері жоқ; сахна деректі фильмдегідей ара-жазумен (intertitle) сөйлейді
  await expect(page.locator(".st-s3 .st-intertitle")).toHaveText("Қай қақпаны ашасыз?");
  await expect(page.locator(".bota, .bt-actor, .walker")).toHaveCount(0);
  // үш академия сахнасы: бағдарламалау (7 курс), English (6 деңгей), математика (25 пән)
  for (const id of ["scene-code", "scene-en", "scene-math", "scene-journey"]) {
    await page.locator("#" + id).scrollIntoViewIfNeeded();
    await expect(page.locator("#" + id)).toHaveClass(/is-on/);
  }
  await expect(page.locator(".axc-langs a")).toHaveCount(7);
  await expect(page.locator(".axe-levels a")).toHaveCount(6);
  await expect(page.locator(".axm-map a")).toHaveCount(25);
  await expect(page.locator(".axm-map a").first()).toHaveAttribute("href", "math/index.html#subj-25");
  await expect(page.locator(".axc-code .copy-btn")).toHaveCount(0);
  await expect(page.locator(".jr-legend li")).toHaveCount(3);
  // безендірілген код - көшіру батырмасы жоқ
  expect(errs).toEqual([]);
});

test("оқиға: қозғалыс азайтылса (жүйе не «Аа» баптауы) бәрі бірден соңғы күйінде көрінеді", async ({ browser }) => {
  for (const ctxOpts of [{ reducedMotion: "reduce" }, {}]) {
    const ctx = await browser.newContext(ctxOpts);
    await blockFonts(ctx);
    if (!ctxOpts.reducedMotion) await ctx.addInitScript(() => localStorage.setItem("cs50kz:prefs", JSON.stringify({ rm: true })));
    const page = await ctx.newPage();
    await page.goto("platform.html");
    await expect(page.locator("html")).not.toHaveClass(/st-js/);
    // скроллсыз да 2 мен 3-сахна мәтіні мен карточкалары көрінеді
    for (const sel of [".st-pillars li >> nth=3", ".ac-card >> nth=2", ".st-s1 .st-acts", ".axc-langs li >> nth=6", ".axe-levels li >> nth=5", ".axm-map li >> nth=24", ".axc-page .w >> nth=5"]) await expect(page.locator(sel)).toHaveCSS("opacity", "1");
    await expect(page.locator(".ax17")).toBeHidden();  // «АЛАШ 1917» кіріспесі де жоқ
    expect(await page.locator(".st-s1 .s17-eye").evaluate((e) => getComputedStyle(e).animationName)).toBe("none");  // шаңырақ жарығы да тыныш
    await ctx.close();
  }
});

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
  await expect(page.locator('.footer .ft-col h4:text-is("Академиялар")')).toHaveCount(1);
});
