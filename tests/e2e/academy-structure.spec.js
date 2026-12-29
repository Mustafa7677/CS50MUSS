// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// Академиялардың бірыңғай құрылымы (tools/academy/structure.py, docs/ACADEMY_STRUCTURE.md): ортақ қозғалтқышпен жасалған (skillacad.py)
// 19 академияда «Толығырақ» бөлігінде (маршруттан кейін, #path зәкірі ашады) бір үлгідегі жолақ: Курс → Модуль → Сабақ → Практика → Тест → Нәтиже. Сандар беттің өз тізімінен,
// «Практика» мен «Тест» бірінші сабақтың құралы мен тестіне апарады, «Академиялар» жол сілтемесі академияның бағытын ашады.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { blockFonts, collectErrors } = require("../support/helpers");
const ROOT = path.resolve(__dirname, "../..");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
// академия -> каталогтағы бағыты (tools/academy/registry.py DIRECTION_OF_ID)
const DIR = {
  career: "prof", business: "prof", global: "prof", design: "prof", research: "edu", finance: "money",
  automation: "uni", mobile: "uni", qa: "uni", world: "future", agi: "future", robotics: "future", quantum: "future", future: "future",
  trading: "money", stocks: "money", waves: "edu", se: "uni", is: "uni",
};
const KEYS = ["Курс", "Модуль", "Сабақ", "Практика", "Тест", "Нәтиже"];

test("ортақ қозғалтқыштың 19 академиясы: жолақ бір орында, сандар тізімнен, сілтемелер бар файл мен якорьге апарады", () => {
  for (const [id, g] of Object.entries(DIR)) {
    const f = `academy/${id}/index.html`, html = read(f);
    const main = html.slice(html.indexOf("<article"), html.indexOf("</article>"));
    expect(main, f).toContain(`<p class="ac-crumb"><a href="../../academies.html?g=${g}">Академиялар</a>`);
    const at = main.indexOf('id="path"');
    expect(main.match(/id="path"/g), f).toHaveLength(1);
    expect(at, f).toBeGreaterThan(main.indexOf('id="route"'));   // алдымен маршрут, жолақ - анықтама ретінде «Толығырақ» бөлігінде
    expect(at, f).toBeGreaterThan(main.indexOf('id="more"'));
    const strip = main.slice(at, main.indexOf("</nav>", at));
    expect([...strip.matchAll(/<span class="ap-k">([^<]+)<\/span>/g)].map((m) => m[1]), f).toEqual(KEYS);
    const num = (k) => +(strip.match(new RegExp(`class="ap-${k}"><a [^>]*><span class="ap-k">[^<]*</span><b>(\\d+)</b>`)) || [])[1];
    const lessons = [...main.matchAll(/data-mk-lid="([^"]+)"/g)].map((m) => m[1]);
    expect(num("course"), f).toBe(1);
    expect(num("module"), f).toBe((main.match(/class="acx-stage"/g) || []).length);
    expect(num("lesson"), f).toBe(lessons.length);
    expect(num("result"), f).toBe((main.match(/<li data-pack="/g) || []).length);
    // тест сұрақтары: әр сабақ бетіндегі тесттің сұрақтарының қосындысы
    for (const [, h] of strip.matchAll(/href="([^"]+)"/g)) {
      if (h.startsWith("#")) { expect(main.includes(`id="${h.slice(1)}"`), `${f} ${h}`).toBe(true); continue; }
      const [file, anchor] = h.split("#");
      const target = path.join(ROOT, "academy", id, file);
      expect(fs.existsSync(target), `${f} ${h}`).toBe(true);
      if (anchor) expect(fs.readFileSync(target, "utf8").includes(`id="${anchor}"`), `${f} ${h}`).toBe(true);
    }
    expect(strip, f).toContain(`href="../../academy/${id}/${lessons[0]}.html#quiz"`);
    expect(strip, f).toContain(`href="../../academy/${id}/${lessons[0]}.html#tool"`);
  }
});

test("жолақ телефонда: 360px-те сыяды, әр қадам кемінде 48px, «Тест» сабақтың тестіне апарады, axe", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  // axe түсті тексереді: айналдыру анимациясы (.content h2 біртіндеп көрінеді) тақырыпты жартылай мөлдір ұстап тұрмасын
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("academy/career/index.html#path");
  const steps = page.locator(".ac-path ol > li");
  await expect(steps.locator(".ap-k")).toHaveText(KEYS);
  for (const a of await steps.locator("a").all()) {
    const r = await a.boundingBox();
    expect(r.height).toBeGreaterThanOrEqual(48);
    expect(r.x + r.width).toBeLessThanOrEqual(361);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  await page.addScriptTag({ content: AXE });
  const res = await page.evaluate(async () => (await window.axe.run(".ac-path", { runOnly: ["wcag2a", "wcag2aa"] })).violations.map((v) => v.id + ": " + v.nodes.map((n) => n.target).join(" ")));
  expect(res).toEqual([]);
  await page.locator(".ap-test a").click();
  await expect(page).toHaveURL(/academy\/career\/[a-z0-9-]+\.html#quiz$/);
  await expect(page.locator("#quiz")).toBeVisible();
  await page.goBack();
  await page.locator(".ac-crumb a").click();
  await expect(page).toHaveURL(/academies\.html\?g=prof$/);
  expect(errs).toEqual([]);
});

// Өз құрылымы бар 8 академия (tools/academy/structure_own.py): жолақты build.py беттер жиналған соң қояды.
const OWN = {
  "programming.html": "", "en/index.html": "../", "math/index.html": "../", "academy/index.html": "../",
  "academy/ielts/index.html": "../../", "academy/sat/index.html": "../../", "academy/session/index.html": "../../", "academy/codeexam/index.html": "../../",
};
const KEYS_EN = ["Course", "Module", "Lesson", "Practice", "Test", "Result"];

test("өз құрылымы бар 8 академия: бір жолақ, h1-ден кейін, алты қадам, әр сілтеме бар файл мен якорьге апарады", () => {
  for (const [f, pre] of Object.entries(OWN)) {
    const html = read(f);
    expect(html.match(/id="path"/g), f).toHaveLength(1);
    const main = html.slice(html.indexOf('id="main"'));
    const at = main.indexOf('id="path"');
    expect(at, f).toBeGreaterThan(main.indexOf("</h1>"));
    const strip = main.slice(at, main.indexOf("</nav>", at));
    const keys = [...strip.matchAll(/<span class="ap-k">([^<]+)<\/span>/g)].map((m) => m[1]);
    expect(keys, f).toEqual(f.includes("codeexam") ? KEYS_EN : KEYS);
    for (const [, v] of strip.matchAll(/<b>([^<]*)<\/b>/g)) expect(+v, `${f} ${v}`).toBeGreaterThan(0);
    for (const [, h] of strip.matchAll(/href="([^"]+)"/g)) {
      const [file, anchor] = h.split("#");
      const target = file ? path.join(ROOT, path.dirname(f), file.split("?")[0]) : path.join(ROOT, f);
      expect(fs.existsSync(target), `${f} ${h}`).toBe(true);
      if (anchor) expect(fs.readFileSync(target, "utf8").includes(`id="${anchor}"`), `${f} ${h}`).toBe(true);
    }
    expect(pre === "" || strip.includes(`href="${pre}`), f).toBe(true);
  }
});

test("ағылшын академиясы мен Code Exam: жолақ телефонда сыяды, «Сабақ» бірінші сабақты ашады, axe", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 360, height: 780 });
  for (const [url, keys, lesson] of [["en/index.html", KEYS, /en\/lectures\/week-0\.html$/], ["academy/codeexam/index.html", KEYS_EN, /academy\/codeexam\/c01\.html$/]]) {
    await page.goto(url);
    const steps = page.locator(".ac-path ol > li");
    await expect(steps.locator(".ap-k")).toHaveText(keys);
    for (const a of await steps.locator("a").all()) {
      const r = await a.boundingBox();
      expect(r.height).toBeGreaterThanOrEqual(48);
      expect(r.x + r.width).toBeLessThanOrEqual(361);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    await page.addScriptTag({ content: AXE });
    const res = await page.evaluate(async () => (await window.axe.run(".ac-path", { runOnly: ["wcag2a", "wcag2aa"] })).violations.map((v) => v.id + ": " + v.nodes.map((n) => n.target).join(" ")));
    expect(res).toEqual([]);
    await page.locator(".ap-lesson a").click();
    await expect(page).toHaveURL(lesson);
  }
  expect(errs).toEqual([]);
});
