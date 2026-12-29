// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// Технология академиялары (tools/academy/academies.py): 3D зертханалар бөлек сайт емес, жеті академияның өзегі.
// Тексереміз: әр академия беті бар, әр сілтемесі бар файлға апарады, сандар беттің өз тізімінен шығады; әр зертхана (algo мен
// math-тен басқа) дәл бір академияда; прогресс ортақ кілттен («ao17:lab3d») академия бетінде жиналады; басты бетте 14 қақпа,
// мәзірде технология тобы; 3D қолданбаның «оралу» батырмасы сабақтың академиясына апарады; бумада бұрынғы атау қалмаған
// (хэш-жұмбақ та «AO17 v1.0»); бағдарламалар бетінде бөлім мен ерте тіркелу; 360px, axe.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { blockFonts, collectErrors } = require("../support/helpers");
const ROOT = path.resolve(__dirname, "../..");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, "tools/academy/data/inside_lessons.json"), "utf8"));
const IDS = ["ai", "software", "security", "data", "cloud", "gamedev", "engineering"];
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const LAB_OF = Object.fromEntries(DATA.lessons.map((x) => [x.lesson.id, x.labId]));

test("жеті академия беті: сілтемелер бар файлға апарады, сандар тізімнен, әр зертхана дәл бір академияда", () => {
  const owner = {};
  for (const id of IDS) {
    const f = `academy/${id}/index.html`, html = read(f);
    expect(html, f).toContain(`data-academy="${id}"`);
    // ішкі сілтемелер: бар файл не беттегі якорь
    const main = html.slice(html.indexOf('<article'), html.indexOf("</article>"));
    for (const [, h] of main.matchAll(/href="([^"]+)"/g)) {
      if (/^(https?:|mailto:)/.test(h)) continue;
      if (h.startsWith("#")) { expect(main.includes(`id="${h.slice(1)}"`), `${f} ${h}`).toBe(true); continue; }
      expect(fs.existsSync(path.join(ROOT, "academy", id, h.split("#")[0].split("?")[0])), `${f} ${h}`).toBe(true);
    }
    // 3D сабақтары: data-lid деректе бар және өз зертханасында; «3D сабақ» мен «тест сұрағы» - осы тізімнің қосындысы
    const lessons = [...main.matchAll(/data-lid="([^"]+)" data-q="(\d+)"/g)];
    expect(lessons.length, f).toBeGreaterThan(0);
    const labs = [...main.matchAll(/class="l3-lab acx-lab" id="lab-([a-z]+)"/g)].map((m) => m[1]);
    for (const [, lid] of lessons) expect(labs, `${f} ${lid}`).toContain(LAB_OF[lid]);
    const stat = (label) => +(main.match(new RegExp(`<li><b>≈?(\\d+)</b><span>${label}</span></li>`)) || [])[1];
    expect(stat("3D сабақ"), f).toBe(lessons.length);
    expect(stat("тест сұрағы"), f).toBe(lessons.reduce((n, m) => n + +m[2], 0));
    for (const lab of labs) {
      expect(owner[lab], `${lab}: ${owner[lab]} және ${id}`).toBeUndefined();
      owner[lab] = id;
    }
  }
  const all = [...new Set(DATA.lessons.map((x) => x.labId))].filter((l) => l !== "algo" && l !== "math").sort();
  expect(Object.keys(owner).sort()).toEqual(all);
});

test("академия беті: маршрут: негіз, зертхана, тереңдету, соңында жоба, прогресс ортақ кілттен жиналады, жоба қадамдары сабаққа сілтейді", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.goto("academy/ai/index.html");
  await expect(page.locator("h1")).toHaveText("Жасанды интеллект академиясы");
  await expect(page.locator(".ac-crumb a")).toHaveAttribute("href", "../../academies.html?g=tech");
  expect(await page.locator(".acx-stage summary h3").allTextContents()).toEqual(["Негіз", "Жасанды интеллект", "Тереңдету"]);
  await expect(page.locator("#project h2")).toHaveText("Өз классификаторың: деректен адал есепке дейін");
  await expect(page.locator(".acx-steps > li")).toHaveCount(4);
  await expect(page.locator('#project .acx-refs a[href$="ai-1-data.html"]')).toHaveCount(1);
  await expect(page.locator('#pro-ai-llm a[href="../../academy/pro/ai-llm.html"]')).toHaveCount(1);   // кәсіби бағдарламаның ұзын жоспары бетте қайталанбайды: өз бетіне сілтеме
  await expect(page.locator(".pro-sec, .acx-plan")).toHaveCount(0);
  await expect(page.locator("[data-acx-prog]")).toBeHidden();   // прогресс жоқ - жол жасырын
  const a1 = page.locator('.l3-lessons a[data-lid="ai-1-data"]');
  const q = +(await a1.getAttribute("data-q"));
  await page.evaluate((q) => localStorage.setItem("ao17:lab3d", JSON.stringify({
    "ai-1-data": Array.from({ length: q }, (_, i) => "ai-1-data:s:q" + i).concat(["ai-1-data:s1:predict"]),
    "ai-2-neuron": ["ai-2-neuron:s1:q1"],
    "sec-1-caesar": ["sec-1-caesar:s1:q1"],   // басқа академияның сабағы бұл бетте саналмайды
  })), q);
  await page.reload();
  await expect(a1).toHaveClass(/is-done/);
  await expect(page.locator('.l3-lessons a[data-lid="ai-2-neuron"]')).toHaveClass(/is-started/);
  await expect(page.locator("#lab-ai .l3-labp")).toHaveText(" · аяқталды: 1 / 15");
  await expect(page.locator("[data-acx-prog]")).toHaveText("Сенің прогресің: 1 / 15 сабақ аяқталды, 1 басталды.");
  // екі зертханалы академия: жиынтық екеуін қосады
  await page.goto("academy/security/index.html");
  await expect(page.locator(".acx-lab")).toHaveCount(2);
  await expect(page.locator("[data-acx-prog]")).toHaveText("Сенің прогресің: 0 / 30 сабақ аяқталды, 1 басталды.");
  expect(errs).toEqual([]);
});

test("басты бет пен мәзір: 13 қақпа, жеті технология академиясы өз бетіне апарады, сандар академия бетімен бірдей", async ({ page }) => {
  await blockFonts(page.context());
  await page.goto("platform.html");
  await expect(page.locator(".st-s1 h1")).toContainText("отыз бес академия");
  const cards = page.locator("#tech-academies .ac-card");
  await expect(cards).toHaveCount(IDS.length);
  for (const [i, id] of IDS.entries()) {
    const c = cards.nth(i);
    await expect(c).toHaveAttribute("href", `academy/${id}/index.html`);
    const html = read(`academy/${id}/index.html`);
    const n = (label) => (html.match(new RegExp(`<li><b>(\\d+)</b><span>${label}</span></li>`)) || [])[1];
    await expect(c.locator(".ac-facts")).toHaveText(`${n("3D сабақ")} 3D сабақ ${n("тест сұрағы")} тест сұрағы`);
    expect(html).toContain(`<h1>${await c.locator(".ac-name").textContent()}</h1>`);
  }
  // жоспардағы академиялардың бәрі ашылды (Дизайн мен Ғылыми зерттеу соңғылары): тізім жоқ, келесі академияны ұсынуға шақырады
  await expect(page.locator(".ac-soon-l")).toHaveCount(0);
  await expect(page.locator('.ac-soon-f a[href="programs.html#early"]')).toHaveText("Келесі академияны ұсыну");
  await page.click(".course-pill");
  await expect(page.locator(".course-menu .cm-tech .cm-ac")).toHaveCount(7);
  expect(await page.locator(".course-menu .cm-tech .cm-ac").evaluateAll((as) => as.map((a) => new URL(a.href).pathname.replace(/^\//, ""))))
    .toEqual(IDS.map((id) => `academy/${id}/index.html`));
  await expect(page.locator('.footer a[href="academies.html?g=tech"]')).toHaveText("Технология");
});

test("3D хаб пен сабақ: әр зертхана өз академиясына сілтейді", async ({ page }) => {
  await page.goto("academy/3d/index.html");
  for (const [lab, href] of [["ai", "../../academy/ai/index.html"], ["net", "../../academy/security/index.html"], ["iot", "../../academy/engineering/index.html"], ["math", "../../math/index.html"]])
    await expect(page.locator(`#${lab} .l3-home`), lab).toHaveAttribute("href", href);
  await expect(page.locator(".l3-tac")).toHaveCount(11);
  await page.goto("academy/3d/db/db-1-select.html");
  await expect(page.locator(".ac-crumb a").first()).toHaveAttribute("href", "../../../academy/data/index.html");
  await page.goto("academy/3d/math/la-1-vectors.html");
  await expect(page.locator(".ac-crumb a").first()).toHaveText("Математика академиясы");
});

test("3D қолданба: «оралу» батырмасы сабақтың академиясына апарады; бумада бұрынғы атау тек хэш-жұмбақта", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const back = page.locator("a.ao17-back");
  await page.goto("academy/3d/app/index.html#ai-1-data");
  await expect(back).toHaveText("← Жасанды интеллект академиясы");
  await expect(back).toHaveAttribute("href", "../../ai/index.html");
  await page.evaluate(() => { location.hash = "#sec-1-caesar"; });
  await expect(back).toHaveText("← Киберқауіпсіздік академиясы");
  await page.evaluate(() => { location.hash = "#la-1-vectors"; });
  await expect(back).toHaveAttribute("href", "../../../math/index.html");
  await page.evaluate(() => { location.hash = "#mission"; });
  await expect(back).toHaveText("AO17 · 3D зертханалар");
  await expect(back).toHaveAttribute("href", "../index.html");
  await expect(page).toHaveTitle(/AO17/, { timeout: 20000 });
  for (const f of ["academy/3d/app/app.js", "academy/3d/app/ai-lab-worker.js", "academy/3d/app/index.html"])
    expect(read(f).match(/INSIDE/g), f).toBeNull();   // бұрынғы атау мүлде жоқ: хэш-жұмбақ та «AO17 v1.0»
  expect(errors).toEqual([]);
});

test("бағдарламалар беті: технология академиялары бөлімі мен жоспардағы академияларға ерте тіркелу", async ({ page }) => {
  await page.goto("programs.html");
  const sec = page.locator(".sch-grid section", { has: page.locator("h3", { hasText: "Технология академиялары" }) });
  await expect(sec).toContainText(`${IDS.length} академия`);
  await expect(sec.locator('a[href="academies.html?g=tech"]')).toHaveCount(1);
  // Жоспардағы академиялар енді ашық: орнына әр дағды академиясының өз жазылу нұсқасы бар
  await expect(page.locator('select[name="program"] option', { hasText: "Жаңа академия" })).toHaveCount(0);
  for (const a of ["Дизайн академиясы", "Ғылыми зерттеу академиясы"]) await expect(page.locator('select[name="program"] option', { hasText: a })).toHaveCount(1);
});

test("360px: академия беті көлденең жылжымайды; axe таза", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, reducedMotion: "reduce" });
  await blockFonts(ctx);
  const page = await ctx.newPage();
  for (const id of ["security", "engineering"]) {
    await page.goto(`academy/${id}/index.html`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), id).toBe(true);
  }
  await page.goto("academy/ai/index.html");
  await page.addScriptTag({ content: AXE });
  const v = await page.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
    .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
  expect(v).toEqual([]);
  await ctx.close();
});

// Бірыңғай құрылым (tools/academy/structure.py): әр технология академиясында бір орында («Толығырақ» бөлігінде) бір үлгідегі алты қадам.
test("бірыңғай құрылым: Курс → Модуль → Сабақ → Практика → Тест → Нәтиже, сандар беттің өз тізімінен, сілтемелер жұмыс істейді", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  for (const id of IDS) {
    const f = `academy/${id}/index.html`, html = read(f);
    const main = html.slice(html.indexOf("<article"), html.indexOf("</article>"));
    // алдымен маршрут; жолақ - «Толығырақ» бөлігінде, біреу ғана
    expect(main.match(/id="path"/g), f).toHaveLength(1);
    expect(main.indexOf('id="path"'), f).toBeGreaterThan(main.indexOf('id="route"'));
    expect(main.indexOf('id="path"'), f).toBeGreaterThan(main.indexOf('id="more"'));
    const lessons = [...main.matchAll(/data-lid="([^"]+)" data-q="(\d+)"/g)];
    const num = (k) => +(main.match(new RegExp(`class="ap-${k}"><a [^>]*><span class="ap-k">[^<]*</span><b>(\\d+)</b>`)) || [])[1];
    expect(num("lesson"), f).toBe(lessons.length);
    expect(num("practice"), f).toBe(lessons.length);
    expect(num("test"), f).toBe(lessons.reduce((n, m) => n + +m[2], 0));
    expect(num("course"), f).toBe([...main.matchAll(/class="l3-lab acx-lab"/g)].length);
    expect(num("module"), f).toBe([...main.matchAll(/class="acx-stage"/g)].length);
    expect(num("result"), f).toBe([...main.matchAll(/<ol class="acx-steps">/g)].length && (main.split('<ol class="acx-steps">')[1].split("</ol>")[0].match(/<li><p>/g) || []).length);
  }
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("academy/data/index.html#path");
  const steps = page.locator(".ac-path ol > li");
  await expect(steps.locator(".ap-k")).toHaveText(["Курс", "Модуль", "Сабақ", "Практика", "Тест", "Нәтиже"]);
  for (const a of await steps.locator("a").all()) {
    const r = await a.boundingBox();
    expect(r.height).toBeGreaterThanOrEqual(48);
    expect(r.x + r.width).toBeLessThanOrEqual(361);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  await page.locator(".ap-module a").click();
  await expect(page).toHaveURL(/#route$/);
  await page.locator(".ap-lesson a").click();
  await expect(page).toHaveURL(/academy\/3d\/[a-z]+\/[a-z0-9-]+\.html$/);
  // axe түсті тексереді: айналдыру анимациясы (.content h2 біртіндеп көрінеді) тақырыпты жартылай мөлдір ұстап тұрмасын
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("academy/data/index.html#path");
  await page.addScriptTag({ content: AXE });
  const res = await page.evaluate(async () => (await window.axe.run(".ac-path", { runOnly: ["wcag2a", "wcag2aa"] })).violations.map((v) => v.id + ": " + v.nodes.map((n) => n.target).join(" ")));
  expect(res).toEqual([]);
  expect(errs).toEqual([]);
});
