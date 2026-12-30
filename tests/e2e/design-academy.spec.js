// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// AO17 Дизайн академиясы (tools/academy/design.py, assets/js/design.js; қозғалтқыш - skillacad.py мен career.js): академия беті және 12 сабақ.
// Тексереміз: беттер мен сілтемелер, JSON-LD Course; прогресс «ao17:design» кілтінде; 12 құрал нақты нәтиже береді (WCAG контрасты, палитра,
// қаріп шкаласы, тор, wireframe ережелері, job story, жол, аудит, эвристика, SUS, токендер); «Портфолиоға дайын дизайн пакеті»;
// басты бет, мәзір, футер, бағдарламалар беті; 360px және axe.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { blockFonts, collectErrors } = require("../support/helpers");

const ROOT = path.resolve(__dirname, "../..");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const IDS = Array.from({ length: 12 }, (_, i) => `d${String(i + 1).padStart(2, "0")}`);
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const store = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("ao17:design") || "{}"));

test("академия беті мен 12 сабақ: сілтемелер бар файлға апарады, әр сабақта 4 сұрақ пен бір құрал, JSON-LD Course", () => {
  let quiz = 0;
  const tools = [];
  for (const f of ["index", ...IDS].map((x) => `academy/design/${x}.html`)) {
    const html = read(f), main = html.slice(html.indexOf("<article"), html.indexOf("</article>"));
    expect(html, f).not.toMatch(/INSIDE TECH|Ұстаз/);
    expect(main, f).toContain('data-mk-key="ao17:design"');
    for (const [, h] of main.matchAll(/href="([^"]+)"/g)) {
      if (/^(https?:|mailto:)/.test(h)) continue;
      if (h.startsWith("#")) { expect(main.includes(`id="${h.slice(1)}"`), `${f} ${h}`).toBe(true); continue; }
      expect(fs.existsSync(path.join(ROOT, "academy/design", h.split("#")[0].split("?")[0])), `${f} ${h}`).toBe(true);
    }
    expect(html.indexOf("assets/js/design.js"), f).toBeGreaterThan(0);
    expect(html.indexOf("assets/js/design.js"), f).toBeLessThan(html.indexOf("assets/js/career.js"));
    if (f.endsWith("index.html")) continue;
    const qs = [...main.matchAll(/<fieldset class="mk-q" data-a="(\d)">/g)];
    expect(qs.length, f).toBe(4);
    quiz += qs.length;
    tools.push(main.match(/data-tool="([a-z0-9]+)"/)[1]);
    expect(main.match(/data-ck="/g).length, f).toBe(3);
  }
  expect(tools).toEqual(["ornament", "contrast", "palette", "type", "grid", "wire", "jobs", "flow", "a11y", "heur", "sus", "tokens"]);
  const idx = read("academy/design/index.html");
  expect([...idx.matchAll(/data-mk-lid="(d\d\d)"/g)].map((m) => m[1])).toEqual(IDS);
  expect(idx).toContain(`<li><b>${IDS.length}</b><span>сабақ</span></li><li><b>${quiz}</b><span>тест сұрағы</span></li><li><b>${tools.length}</b><span>интерактив құрал</span></li>`);
  expect(idx.match(/data-pack="/g).length).toBe(6);
  const ld = [...idx.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])).find((x) => x["@type"] === "Course");
  expect(ld.name).toBe("AO17 Дизайн академиясы");
  expect(ld.alternateName).toBe("Design Academy");
});

test("WCAG контрасты мен HSL: белгілі мәндер", async ({ page }) => {
  await page.goto("academy/design/d02.html");
  const r = await page.evaluate(() => {
    const D = window.AO17Design;
    return [D.ratio("#ffffff", "#000000"), D.ratio("#ffffff", "#ffffff"), D.ratio("#ffffff", "#38bdf8"), D.ratio("#ffffff", "#0369a1"), D.fromHsl(...D.toHsl("#0369a1")),
      D.susScore([3, 3, 3, 3, 3, 3, 3, 3, 3, 3]), D.susScore([5, 1, 5, 1, 5, 1, 5, 1, 5, 1]), D.susScore([1, 5, 1, 5, 1, 5, 1, 5, 1, 5]), D.susScore([3, 3])];
  });
  expect(r[0]).toBeCloseTo(21, 5);
  expect(r[1]).toBeCloseTo(1, 5);
  expect(r[2]).toBeCloseTo(2.14, 2);
  expect(r[3]).toBeCloseTo(5.93, 2);
  expect(r[4]).toBe("#0369a1");
  expect(r.slice(5)).toEqual([50, 100, 0, null]);
});

test("құралдар 1-6: ою, контраст, палитра, қаріп шкаласы, тор, wireframe", async ({ page }) => {
  const errors = collectErrors(page);
  // 1. ою: 4 рет айналу + айна = 8 пішін; 6 рет айналу, айнасыз = 6
  await page.goto("academy/design/d01.html");
  let a = page.locator(".mk-app");
  await expect(a.locator("[data-s]")).toHaveText("Айналмалы симметрия: 4 рет, әр бұрылыс 90°. Элемент саны: 8.");
  await expect(a.locator("[data-o] path")).toHaveCount(8);
  await expect(a.locator("[data-r]")).toContainText("(5,68:1)");
  await a.locator("[name=n]").fill("6");
  await a.locator("[name=mir]").uncheck();
  await expect(a.locator("[data-s]")).toHaveText("Айналмалы симметрия: 6 рет, әр бұрылыс 60°. Элемент саны: 6.");
  await expect(a.locator("[data-o] path")).toHaveCount(6);
  await a.locator("[name=sw]").fill("2");
  await expect(a.locator("[data-r] .is-no")).toContainText("Сызық 32 пиксельде жоғалмайды");
  expect((await store(page)).ornament).toMatchObject({ n: 6, mir: false, sw: 2 });
  await a.locator("[name=n]").fill("99");   // шектен шыққан сан үнсіз түзетілмейді
  await expect(a.locator("[data-w]")).toContainText("Есепке алынған мән: 12.");
  await a.locator("[name=n]").fill("5");
  await a.locator("[name=n]").press("ArrowUp");
  await expect(a.locator("[name=n]")).toHaveValue("6");
  await expect(a.locator("[data-w] li")).toHaveCount(0);
  await a.locator("[name=mir]").check();
  await a.locator("[name=shape]").selectOption("romb");   // ромбтың айнадағы жұбы өзінің үстіне түседі: элемент қосылмайды
  await expect(a.locator("[data-s]")).toContainText("Элемент саны: 6.");
  await expect(a.locator("[data-o] path")).toHaveCount(6);

  // 2. контраст: ақ мәтін ашық көкте 2.14:1 - AA-дан өтпейді; ұсынылған фон өтеді
  await page.goto("academy/design/d02.html");
  a = page.locator(".mk-app");
  await expect(a.locator("[data-s]")).toHaveText("Контраст: 2,14:1");
  await expect(a.locator("[data-t] tr").first()).toContainText("✗ өтпейді");
  expect((await store(page)).contrast).toBeUndefined();                     // оқушы құралға тимейінше ештеңе сақталмайды
  await a.locator('[data-use="bg"]').click();
  await expect(a.locator("[data-t] tr").first()).toContainText("✓ өтеді");
  expect((await store(page)).contrast.pass).toBe(true);
  await a.locator("[name=bg]").fill("#0369a1");
  await expect(a.locator("[data-s]")).toHaveText("Контраст: 5,93:1");
  await expect(a.locator("[data-t] tr").nth(2)).toContainText("✗ өтпейді");   // AAA 7:1

  await a.locator("[data-hex=bg]").fill("38bdf8");                          // HEX кодын теруге де болады
  await expect(a.locator("[data-s]")).toHaveText("Контраст: 2,14:1");
  await a.locator("[data-hex=bg]").fill("#38b");
  await expect(a.locator("[name=bg]")).toHaveValue("#3388bb");
  await a.locator("[data-hex=bg]").fill("көк");
  await expect(a.locator("[data-w]")).toContainText("HEX коды толық емес");

  // 3. палитра: көк + комплементар - бес рөл, бес жұп AA
  await page.goto("academy/design/d03.html");
  a = page.locator(".mk-app");
  await a.locator("[name=harm]").selectOption("comp");
  await expect(a.locator("[data-s]")).toHaveText("5 / 5 жұп AA-дан өтеді.");
  await expect(a.locator(".mk-tones")).toHaveCount(2);
  await expect(a.locator(".mk-tones").first().locator("li")).toHaveCount(10);
  let s = (await store(page)).palette;
  expect(s.ok).toBe(true);
  expect(Object.keys(s.roles)).toEqual(["primary", "bg", "surface", "text", "accent"]);
  expect(s.roles.primary).toBe("#0369a1");   // ақ мәтінді көтеретін түс өзгеріссіз алынады
  await a.locator("[data-hex=base]").fill("#808080");
  await expect(a.locator(".mk-tone-h").first()).toHaveText("Негізгі түс: реңксіз");   // сұрдан қызғылт шкала шықпайды
  s = (await store(page)).palette;
  expect(s.roles.accent).toMatch(/^#(..)\1\1$/);

  await a.locator("[data-hex=base]").fill("#dc2626");   // кеңес жүзеге асады: ұсынылған тон бес жұптан да өтеді
  const deep = (await a.locator("[data-r] .is-no small").textContent()).match(/тоны жарайды: (#[0-9a-f]{6})/)[1];
  await a.locator("[data-hex=base]").fill(deep);
  await expect(a.locator("[data-s]")).toHaveText("5 / 5 жұп AA-дан өтеді.");

  // 4. қаріп шкаласы: 16 × 1.25; 720 px блокта 90 таңба - ұзын; 600 px - 75
  await page.goto("academy/design/d04.html");
  a = page.locator(".mk-app");
  await expect(a.locator("[data-t] tr").first()).toHaveText("Басты тақырып39 px1,2");
  await expect(a.locator("[data-s]")).toHaveText("Жолға шамамен 90 таңба сыяды.");
  await expect(a.locator("[data-r] .is-no").first()).toContainText("Жол ұзындығы 45-75 таңба");
  await expect(a.locator("[data-r]")).toContainText("Блокты 600 px-ке дейін тарылт");
  await a.locator("[name=width]").fill("600");
  await expect(a.locator("[data-s]")).toHaveText("Жолға шамамен 75 таңба сыяды.");
  await expect(a.locator("[data-css]")).toContainText("--font-h2: 31px;");
  await expect(a.locator("[data-css]")).toContainText("--measure: 37.5em;");   // 600 px / 16
  s = (await store(page)).type;
  expect(s).toMatchObject({ ok: true, cpl: 75, sizes: { small: 13, body: 16, h4: 20, h3: 25, h2: 31, h1: 39 } });

  // 5. тор: 1200 px, 12 баған, 24 px аралық -> 78 px; карточка 3 баған = 282 px, қатарға 4
  await page.goto("academy/design/d05.html");
  a = page.locator(".mk-app");
  await expect(a.locator("[data-s]")).toHaveText("Бағанның ені: 78 px");
  await expect(a.locator("[data-c]")).toHaveText("Карточка 3 баған: 282 px, қатарға 4 карточка сыяды.");
  await a.locator("[name=k]").fill("5");
  await expect(a.locator("[data-r] .is-no")).toContainText("Карточка қатарды тең толтырады");
  await expect(a.locator("[data-r] .is-no")).toContainText("12 баған 5 бағандық карточкаға тең бөлінбейді");
  await a.locator("[name=w]").fill("1210");   // бөлшек оқырманға үтірмен шығады
  await expect(a.locator("[data-s]")).toHaveText("Бағанның ені: 78,8 px");
  await a.locator("[name=g]").fill("1000");
  await expect(a.locator("[data-s]")).toHaveText("Баған сыймайды");

  // 6. wireframe: іздеу төменде - 4 / 5; үш рет жоғары - 5 / 5
  await page.goto("academy/design/d06.html");
  a = page.locator(".mk-app");
  await expect(a.locator("[data-s]")).toHaveText("4 / 5 ереже орындалды.");
  await expect(a.locator("[data-r] .is-no")).toContainText("Басты әрекет экранның жоғарғы бөлігінде");
  for (let i = 0; i < 3; i++) await a.getByRole("button", { name: "Іздеу өрісі: жоғары" }).click();
  await expect(a.locator("[data-s]")).toHaveText("5 / 5 ереже орындалды.");
  expect((await store(page)).wire.blocks).toEqual(["header", "search", "hero", "text", "list", "footer"]);
  await a.locator("[name=add]").selectOption("cta");
  await a.getByRole("button", { name: "Қосу" }).click();
  await expect(a.locator("[data-r] .is-no")).toContainText("Басты әрекет біреу");
  await a.getByRole("button", { name: "Басты батырма: алып тастау" }).click();
  await expect(a.locator("[data-s]")).toHaveText("5 / 5 ереже орындалды.");
  await expect(a.locator("[data-p] .mk-wb")).toHaveCount(6);
  expect(errors).toEqual([]);
});

test("құралдар 7-12 және «Портфолиоға дайын дизайн пакеті»", async ({ page }) => {
  const errors = collectErrors(page);
  // 7. job story: шешім сөзі болса қосылмайды
  await page.goto("academy/design/d07.html");
  let a = page.locator(".mk-app");
  await a.locator("[name=w]").fill("сабаққа реферат жазып отырғанда");
  await a.locator("[name=q]").fill("кітапты батырма арқылы тапқым келеді");
  await a.locator("[name=s]").fill("үзілісте барып алып үлгеремін");
  await expect(a.locator("[data-r] .is-no")).toContainText("Шешім сөзі жоқ");
  await a.getByRole("button", { name: "Тізімге қосу" }).click();
  await expect(a.locator("[data-l] li")).toHaveCount(0);
  for (const [q, no] of [["экрандағы тізімді көргім келеді", 1], ["қосымшада кітап тапқым келеді", 1], ["қосымша сабаққа кітап тапқым келеді", 0], ["ешкім хабарламады деп уайымдамасам", 0]]) {
    await a.locator("[name=q]").fill(q);     // жалғау жалғанған шешім сөзі де табылады, ал сын есім мен етістік қате саналмайды
    await expect(a.locator("[data-r] .is-no"), q).toHaveCount(no);
  }
  await a.locator("[name=q]").fill("мен тақырыпқа сай кітаптың бар-жоғын білгім келеді.");
  await expect(a.locator("[data-r] .is-no")).toHaveCount(0);
  await a.getByRole("button", { name: "Тізімге қосу" }).click();
  await expect(a.locator("[data-l] li")).toHaveCount(1);
  await expect(a.locator("[data-l] li")).toContainText("Қашан сабаққа реферат жазып отырғанда, мен тақырыпқа сай кітаптың бар-жоғын білгім келеді, сонда үзілісте барып алып үлгеремін.");
  await expect(a.locator("[name=w]")).toHaveValue("");

  // 8. жол: Дананың алғашқы жолы - 9 қадам, қысқартылғаны - 5 (сабақтың мысалындағы сандар); оқушының мәтіні үлгіден кейін қайтады
  await page.goto("academy/design/d08.html");
  a = page.locator(".mk-app");
  await a.getByRole("button", { name: "Дананың алғашқы жолы" }).click();
  await expect(a.locator("[data-s]")).toHaveText("9 қадам, 1 шешім, 1 тұйық тармақ.");
  await expect(a.locator("[data-o] .dead")).toHaveCount(1);
  await expect(a.locator("[data-n]")).toContainText("«Жоқ» деген адам әрі қарай не істерін білмейді");
  const short = "Кіру\nІздеу\nНәтиже\n? Кітап бар ма?\n- Иә -> Кітап беті\n- Жоқ → Кезекке тұру\nКітап беті\nХабар";
  await a.locator("[name=t]").fill(short);
  await expect(a.locator("[data-s]")).toHaveText("5 қадам, 1 шешім, 0 тұйық тармақ.");
  await expect(a.locator("[data-r] .is-no")).toHaveCount(0);
  await a.getByRole("button", { name: "Дананың алғашқы жолы" }).click();
  await a.getByRole("button", { name: "Өз мәтініме қайту" }).click();
  await expect(a.locator("[name=t]")).toHaveValue(short);
  await a.locator("[name=t]").fill("Іздеу\n- Иә → Брондау");
  await expect(a.locator("[data-w]")).toContainText("Сұрақсыз қалған тармақ саны: 1");

  // 9. қолжетімділік: 0 / 10, 32 px нысана; бәрі белгіленсе 10 / 10
  await page.goto("academy/design/d09.html");
  a = page.locator(".mk-app");
  await expect(a.locator("[data-s]")).toHaveText("Аудит: 0 / 10");
  await expect(a.locator("[data-t]")).toContainText("WCAG 2.2 AA шегінен (24 px) өтеді");
  for (const c of await a.locator(".mk-a11 input").all()) await c.check();
  await expect(a.locator("[data-s]")).toHaveText("Аудит: 10 / 10");
  await expect(a.locator("[data-f]")).toHaveText("Он тармақ та орындалды ✓");
  await a.locator("[name=tw]").fill("20");
  await expect(a.locator("[data-t]")).toContainText("24 px-тен кіші");
  await a.locator("[name=tw]").fill("48"); await a.locator("[name=th]").fill("48");
  await expect(a.locator("[data-t]")).toContainText("ыңғайлы");

  // 10. эвристика: бес мәселе, ауырлығы бойынша реттеледі; 0 ауырлық саналмайды
  await page.goto("academy/design/d10.html");
  a = page.locator(".mk-app");
  for (const [k, n, sv] of [["match", "«Брон» сөзі түсініксіз", "2"], ["status", "Брондаудан кейін хабар жоқ", "4"], ["prevention", "Жою мен тоқтату батырмасы қатар", "3"],
    ["consistency", "Бір жерде «кітап», бір жерде «басылым»", "1"], ["help", "Мерзімді ұзарту жолы жазылмаған", "2"], ["minimal", "Баннер үлкен", "0"]]) {
    await a.locator(`[name="n_${k}"]`).fill(n);
    await a.locator(`[name="s_${k}"]`).selectOption(sv);
  }
  await expect(a.locator("[data-s]")).toHaveText("5 мәселе: апат 1, үлкен 1, кіші 2, косметика 1.");
  await expect(a.locator("[data-t] tr").first()).toContainText("Брондаудан кейін хабар жоқ");
  await expect(a.locator("[data-n]")).toContainText("Алдымен ауырлығы 3-4 мәселені түзет (2)");

  // 11. SUS: 50, 100 және 75 -> орташа 75; тапсырма 2 / 3
  await page.goto("academy/design/d11.html");
  a = page.locator(".mk-app");
  const ans = [[3, 3, 3, 3, 3, 3, 3, 3, 3, 3], [5, 1, 5, 1, 5, 1, 5, 1, 5, 1], [4, 2, 4, 2, 4, 2, 4, 2, 4, 2]];
  for (let p = 0; p < 3; p++) for (let q = 0; q < 10; q++) await a.locator(`[data-a="${p}-${q}"]`).selectOption(String(ans[p][q]));
  await expect(a.locator('[data-sc="0"]')).toHaveText("50");
  await expect(a.locator('[data-sc="1"]')).toHaveText("100");
  await expect(a.locator('[data-sc="2"]')).toHaveText("75");
  await expect(a.locator("[data-s]")).toHaveText("Орташа SUS: 75 (3 адам)");
  await expect(a.locator("[data-n]")).toContainText("орташа деңгейден (шамамен 68) жоғары");
  await a.locator('[data-ok="0-0"]').check(); await a.locator('[data-ok="2-0"]').check();
  await expect(a.locator('[data-tr="0"]')).toHaveText("2 / 3");
  await a.locator("[name=np]").fill("4"); await a.locator("[name=np]").dispatchEvent("change");
  await expect(a.locator('[data-sc="3"]')).toHaveText("-");
  await expect(a.locator('[data-tr="0"]')).toHaveText("2 / 4");
  await expect(a.locator("[data-s]")).toHaveText("Орташа SUS: 75 (3 адам)");
  expect((await store(page)).sus).toMatchObject({ n: 3, avg: 75, np: 4 });

  // 12. токендер: алдыңғы сабақтардың дерегі жоқ - әдепкі; бар болса - CSS пен JSON соны береді
  await page.goto("academy/design/d12.html");
  a = page.locator(".mk-app");
  await expect(a.locator("[data-src] .is-no")).toHaveCount(3);
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem("ao17:design") || "{}");
    Object.assign(s, { palette: { ok: false, roles: { primary: "#0369a1", bg: "#f0f9ff", surface: "#ffffff", text: "#0c4a6e", accent: "#fdba74" } },
      type: { ok: false, sizes: { small: 13, body: 16, h4: 20, h3: 25, h2: 31, h1: 39 } }, grid: { w: 1200, c: 12, g: 24 } });
    localStorage.setItem("ao17:design", JSON.stringify(s));
  });
  await page.reload();
  a = page.locator(".mk-app");
  await expect(a.locator("[data-src] .is-ok")).toHaveCount(3);
  await a.locator("[name=pre]").fill("Lib Shelf!");
  await expect(a.locator("[data-css]")).toContainText("--libshelf-color-primary: #0369a1;");
  await expect(a.locator("[data-css]")).toContainText("--libshelf-font-h1: 39px;");
  await expect(a.locator("[data-css]")).toContainText("--libshelf-gutter: 24px;");
  expect(JSON.parse(await a.locator("[data-json]").textContent()).color.accent).toEqual({ $type: "color", $value: "#fdba74" });
  await expect(a.locator(".mk-tk-b")).toHaveCSS("background-color", "rgb(3, 105, 161)");

  // пакет: эвристика (5), SUS (3), токендер - 3 / 6; контраст, палитра, шкала қосылса - 6 / 6
  await page.goto("academy/design/index.html");
  await expect(page.locator("[data-mk-pack]")).toHaveText("3 / 6 дайын");
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem("ao17:design") || "{}");
    s.contrast = { pass: true }; s.palette.ok = true; s.type.ok = true;
    localStorage.setItem("ao17:design", JSON.stringify(s));
  });
  await page.reload();
  await expect(page.locator("[data-mk-pack]")).toHaveText("6 / 6 дайын: портфолиоға қосуға болады ✓");
  await page.evaluate(() => localStorage.setItem("ao17:design", "[broken"));
  await page.reload();
  await expect(page.locator("[data-mk-pack]")).toHaveText("0 / 6 дайын");
  expect(errors).toEqual([]);
});

test("«Сынап көр» жартылай терілген санды да, бірдей ниетті де санамайды; бүлінген дерекпен құрал ашылады", async ({ page }) => {
  const errors = collectErrors(page), li = page.locator(".mk-try li");
  await page.goto("academy/design/d09.html");
  let a = page.locator(".mk-app");
  await a.locator("[name=tw]").fill("100");
  await a.locator("[name=th]").fill("");
  await a.locator("[name=th]").pressSequentially("44", { delay: 100 });   // «4» деген аралық мән сынақты орындамауы керек
  await a.locator("[name=th]").blur();
  await expect(li.nth(0)).not.toHaveClass(/is-ok/);
  await a.locator("[name=th]").fill("20");
  await expect(li.nth(0)).toHaveClass(/is-ok/);

  await page.goto("academy/design/d07.html");
  a = page.locator(".mk-app");
  const add = async (q, s) => { for (const [k, v] of [["w", "автобус күтіп тұрғанда"], ["q", q], ["s", s]]) await a.locator(`[name=${k}]`).fill(v); await a.locator("[data-add]").click(); };
  await add("келесі рейсті білгім келеді", "суықта тұрмай шығамын");
  await add("келесі рейсті білгім келеді", "сабаққа кешікпей барамын");
  await expect(a.locator("[data-l] li")).toHaveCount(2);
  await expect(li.nth(2)).not.toHaveClass(/is-ok/);                       // нәтижесі ғана бөлек: ниет біреу
  await add("досыма хабар бергім келеді", "ол алаңдамай күтеді");
  await expect(li.nth(2)).toHaveClass(/is-ok/);

  const tools = ["ornament", "contrast", "palette", "type", "grid", "wire", "jobs", "flow", "a11y", "heur", "sus", "tokens"];
  for (const bad of ["abc", 5, { base: {}, f: "x", tasks: [1, {}], pre: {}, roles: "x", sizes: "x", blocks: ["constructor"], draft: "x", list: [null] }]) for (const [i, id] of IDS.entries()) {
    await page.evaluate(([t, v]) => localStorage.setItem("ao17:design", JSON.stringify(Object.fromEntries(t.map((k) => [k, v])))), [tools, bad]);
    await page.goto(`academy/design/${id}.html`);
    await expect(li, `${tools[i]} ${JSON.stringify(bad)}`).toHaveCount(3);
    expect(await page.locator(".mk-app").first().evaluate((x) => x.innerText + [...x.querySelectorAll("input, textarea")].map((f) => f.value).join(" ")), tools[i]).not.toMatch(/NaN|undefined|\[object/);
  }
  expect(errors).toEqual([]);
});

test("басты бет, мәзір, футер және бағдарламалар беті Дизайн академиясына апарады", async ({ page }) => {
  // академия карталары каталогта: «Платформа туралы» оларды қайталамайды
  await page.goto("academies.html");
  const card = page.locator('#acat-prof a.acat-card[data-id="design"]');
  await expect(card).toHaveAttribute("href", "academy/design/index.html");
  await expect(card.locator(".acat-name")).toHaveText("Дизайн");
  await expect(card.locator(".acat-facts")).toHaveText(/^12\s+сабақ\s*12\s+құрал/);
  // академияның тура сілтемесі енді футерде емес, басты беттің академиялар тізімінде
  expect(await (await page.request.get("index.html")).text()).toMatch(/<a class="hw-ac" href="academy\/design\/index\.html"[^\n]*<span class="hw-an">Дизайн<\/span>/);
  await page.click(".course-pill");
  await expect(page.locator('.course-menu .cm-prof .cm-ac[href$="academy/design/index.html"]')).toContainText("Дизайн академиясы");
  await page.goto("programs.html");
  const sec = page.locator(".sch-grid section", { has: page.locator("h3", { hasText: "Дизайн академиясы" }) });
  await expect(sec.locator('a[href="academy/design/index.html"]')).toHaveCount(1);
  await expect(page.locator('select[name="program"] option', { hasText: "Жаңа академия: дизайн" })).toHaveCount(0);
});

test("360px: академия беті мен сабақтар көлденең жылжымайды; axe таза", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, reducedMotion: "reduce" });
  await blockFonts(ctx);
  const page = await ctx.newPage();
  for (const id of ["index", ...IDS]) {
    await page.goto(`academy/design/${id}.html`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), id).toBe(true);
  }
  for (const id of ["index", "d01", "d02", "d03", "d06", "d08", "d10", "d11", "d12"]) {
    await page.goto(`academy/design/${id}.html`);
    if (id === "d08") await page.getByRole("button", { name: "Дананың алғашқы жолы" }).click();
    await page.addScriptTag({ content: AXE });
    const v = await page.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
      .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
    expect(v, id).toEqual([]);
  }
  await ctx.close();
});
