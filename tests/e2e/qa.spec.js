// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// AO17 QA & Test Automation академиясы (tools/academy/qa.py, assets/js/qa.js). Тексереміз: 1-модульдің 10 сабағы 7 кезеңнен тұрады;
// он құрал нақты нәтиже береді (сапа картасы, талап сүзгісі, шекаралық мәндер мен мутанттар, шешім кестесі, тест пирамидасының уақыты мен
// ықтималдығы, Bug Arena стендіндегі 8 ақау мен баг-репорт, тәуекелге негізделген релиз, трассаланым матрицасы, промокод валидаторы);
// стратегия мен пакет құралдардың дерегінен («ao17:qa»); каталог, мәзір, футер; 360px және axe.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { blockFonts, collectErrors } = require("../support/helpers");

const ROOT = path.resolve(__dirname, "../..");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const IDS = Array.from({ length: 10 }, (_, i) => `q${String(i + 1).padStart(2, "0")}`);
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const store = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("ao17:qa") || "{}"));
const links = (f, main) => {
  for (const [, h] of main.matchAll(/href="([^"]+)"/g)) {
    if (/^(https?:|mailto:)/.test(h)) continue;
    if (h.startsWith("#")) { expect(main.includes(`id="${h.slice(1)}"`), `${f} ${h}`).toBe(true); continue; }
    expect(fs.existsSync(path.join(ROOT, path.dirname(f), h.split("#")[0].split("?")[0])), `${f} ${h}`).toBe(true);
  }
};

test("1-модуль: 10 сабақ 7 кезеңнен, 5 негізгі + 3 зертхана + тапсырма + жоба; әр сабақта 4 сұрақ, 3 тармақ, бір құрал; академия беті", () => {
  const tools = new Set(), kinds = [];
  let quiz = 0;
  for (const f of ["index", ...IDS].map((x) => `academy/qa/${x}.html`)) {
    const html = read(f), main = html.slice(html.indexOf("<article"), html.indexOf("</article>"));
    expect(html, f).not.toMatch(/INSIDE TECH|Ұстаз/);
    links(f, main);
    if (f.endsWith("index.html")) continue;
    for (const id of ["mission", "theory", "tool", "practice", "challenge", "debug", "quiz"]) expect(main, `${f} #${id}`).toContain(`id="${id}"`);
    expect(main.match(/<small>(\d+) мин<\/small><\/a><\/li>/g).map((x) => +x.match(/\d+/)[0]).reduce((a, b) => a + b), f).toBe(180);
    kinds.push(main.match(/<p class="mk-k">([^·<]+) ·/)[1].trim());
    const qs = main.match(/<fieldset class="mk-q" data-a="\d">/g);
    expect(qs.length, f).toBe(4);
    quiz += qs.length;
    expect(main.match(/data-ck="/g).length, f).toBe(3);
    tools.add(main.match(/data-tool="([a-z]+)"/)[1]);
    expect(main, f).not.toMatch(/=&amp;gt;|&lt;b&gt;|&amp;amp;/);   // шикі HTML екі рет экрандалмаған
  }
  expect(kinds).toEqual([...Array(5).fill("Негізгі сабақ"), ...Array(3).fill("Зертхана"), "Күрделі дербес тапсырма", "Модуль жобасы"]);
  expect([...tools].sort()).toEqual(["arena", "bva", "cases", "dtable", "plan", "promo", "pyramid", "quality", "release", "reqs"]);
  const idx = read("academy/qa/index.html");
  expect([...idx.matchAll(/data-mk-lid="(q\d\d)"/g)].map((m) => m[1])).toEqual(IDS);
  expect(idx).toContain(`<li><b>${IDS.length}</b><span>сабақ</span></li><li><b>${quiz}</b><span>тест сұрағы</span></li><li><b>${tools.size}</b><span>интерактив құрал</span></li>`);
  expect(idx.match(/data-pack="/g).length).toBe(8);
  expect(idx).toContain('id="pro-qa"');
  expect(idx).toMatch(/Bug Arena - тек браузерде жұмыс істейтін оқу стенді/);
  const prog = read("academy/pro/qa.html");
  expect(prog).toContain("<li><b>10</b><span>ашық сабақ</span></li>");
  for (const id of IDS) expect(prog).toContain(`href="../../academy/qa/${id}.html"`);
});

test("құралдар: сапа картасы, талап сүзгісі, шекара аңшысы, шешім кестесі, тест пирамидасы", async ({ page }) => {
  const errors = collectErrors(page);
  // 1. сапа картасы: бірінші жауап бекітіледі
  await page.goto("academy/qa/q01.html");
  const ql = page.locator('[data-tool="quality"]');
  await ql.locator("[name=q0]").selectOption("0");
  await expect(ql.locator(".qa-card").first()).toHaveClass(/is-ok/);
  await expect(ql.locator("[name=q0]")).toBeDisabled();
  await ql.locator("[name=q1]").selectOption("2");
  await expect(ql.locator(".qa-card").nth(1)).toContainText("✗ Жоқ: Өнімділік.");
  await expect(ql.locator("[data-n]")).toContainText("Дұрыс: 1 / 12, жауап берілді: 2 / 12");
  expect((await store(page)).quality).toMatchObject({ score: 1, answered: 2 });
  // пернетақта: көрсеткі перне жауапты бекітпейді, Enter бекітеді
  await ql.locator("[name=q2]").focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowDown");
  await expect(ql.locator("[name=q2]")).toBeEnabled();
  await page.keyboard.press("Enter");
  await expect(ql.locator("[name=q2]")).toBeDisabled();
  await expect(ql.locator(".qa-card").nth(2)).toHaveClass(/is-ok/);

  // 2. талап сүзгісі: 10 екі мағыналы бөлік және бір артық белгі
  await page.goto("academy/qa/q02.html");
  const rq = page.locator('[data-tool="reqs"]');
  for (const w of ["тез", "барлық қажетті", "оңай", "бірден", "көп", "жылдам", "тиісті", "әдетте", "болуы мүмкін", "қажет болса", "5 минут ішінде"]) {
    await rq.getByRole("button", { name: w, exact: true }).click();
  }
  await expect(rq.getByRole("button", { name: "тез", exact: true })).toHaveAttribute("aria-pressed", "true");
  await rq.getByRole("button", { name: "Тексеру", exact: true }).click();
  await expect(rq.locator("[data-n]")).toContainText("Табылды: 10 / 10, артық белгі: 1. Талап сүзгісінен өттің ✓");
  await expect(rq.locator(".qa-seg.is-fp")).toHaveCount(1);
  await expect(rq.locator(".qa-fix").first()).toContainText("2 секундтан аз");
  expect((await store(page)).reqs).toMatchObject({ tp: 10, fp: 1, ok: true });
  await rq.getByRole("button", { name: "Белгілерді тазалау" }).click();   // тазаланса да, пакетте өткен кездегі нәтиже қалады
  expect((await store(page)).reqs).toMatchObject({ tp: 10, fp: 1, ok: true, sel: [] });

  // 3. шекара аңшысы: 0, 1, 20, 21 және « 5» (parseInt пен Number бос орынды кешіреді) - 5 тестпен 6 мутант
  await page.goto("academy/qa/q03.html");
  const bv = page.locator('[data-tool="bva"]');
  const add = async (v, exp) => { await bv.locator("[name=v]").fill(v); await bv.locator("[name=exp]").selectOption(exp ? "1" : "0"); await bv.getByRole("button", { name: "Тест қосу" }).click(); };
  await add("5", false);
  await expect(bv.locator(".mb-tests li").first()).toContainText("✗ Қате тест");
  await bv.locator(".mb-tests li").first().getByRole("button", { name: "Өшіру" }).click();
  await add("0", false); await add("1", true); await add("20", true); await add("21", false);
  await expect(bv.locator("[data-n]")).toContainText("Ұсталды: 4 / 6");
  await add(" 5", false);
  await expect(bv.locator("[data-n]")).toContainText("Ұсталды: 6 / 6, тест: 5, қате тест: 0. Тапсырма орындалды ✓");
  await expect(bv.locator(".qa-line circle")).toHaveCount(4);
  await expect(bv.locator(".qa-off")).toContainText("« 5»");
  await expect(bv.locator("[data-code]")).toContainText('("21", False),');
  expect((await store(page)).bva).toMatchObject({ killed: 6, invalid: 0, count: 5, ok: true });

  // 4. шешім кестесі: бір қате баған, сосын 8 / 8 және Given / When / Then
  await page.goto("academy/qa/q04.html");
  const dt = page.locator('[data-tool="dtable"]');
  const ans = [0, 0, 2, 0, 0, 0, 3, 1];
  for (let i = 0; i < 8; i++) await dt.locator(`[name=dt${i}]`).selectOption(String(ans[i]));
  await dt.getByRole("button", { name: "Тексеру", exact: true }).click();
  await expect(dt.locator("[data-n]")).toContainText("Дұрыс: 7 / 8");
  await expect(dt.locator("td.is-no")).toHaveCount(1);
  await dt.locator("[name=dt4]").selectOption("3");
  await dt.getByRole("button", { name: "Тексеру", exact: true }).click();
  await expect(dt.locator("[data-n]")).toContainText("Дұрыс: 8 / 8. Кесте дайын ✓");
  await expect(dt.locator(".qa-gwt li")).toHaveCount(8);
  await expect(dt.locator(".qa-gwt li").first()).toHaveText("TC-DT-1. Given: клиент - клуб мүшесі, тауарлар сомасы 15 000 ₸ не көп. When: экспресс жеткізу таңдалды. Then: жеткізу құны 0 ₸.");
  await expect(dt.locator("[data-gwt]")).toContainText("Нәтиже 4 түрлі, ал қысқартылған кестеде 6 ереже қалады");
  expect((await store(page)).dtable).toMatchObject({ right: 8, ok: true });
  await dt.getByRole("button", { name: "Кестені тазалау" }).click();   // тазаланса да, толық шыққан кесте пакетте қалады
  await expect(dt.locator("[data-n]")).toContainText("Толтырылды: 0 / 8");
  expect((await store(page)).dtable).toMatchObject({ right: 8, ok: true, ans: {} });

  // 5. тест пирамидасы: бастапқыда «балмұздақ» (10 × 25 с, 1 − 0,96¹⁰), сосын 4 / 3 / 3
  await page.goto("academy/qa/q05.html");
  const py = page.locator('[data-tool="pyramid"]');
  await expect(py.locator("[data-k]")).toContainText("250 с");
  await expect(py.locator("[data-k]")).toContainText("33,5%");
  await expect(py.locator("[data-k]")).toContainText("балмұздақ");
  for (const c of ["c1", "c2", "c3", "c4"]) await py.locator(`[name=lv-${c}][value="0"]`).check();
  for (const c of ["c5", "c6", "c7"]) await py.locator(`[name=lv-${c}][value="1"]`).check();
  await expect(py.locator("[data-k]")).toContainText("84,2 с");
  await expect(py.locator("[data-k]")).toContainText("12,8%");
  await expect(py.locator("[data-n]")).toContainText("✓");
  await py.locator('[name=lv-c5][value="0"]').check();
  await expect(py.locator('[data-id="c5"]')).toHaveClass(/is-no/);
  await expect(py.locator("[data-k]")).toContainText("9 / 10");
  await py.locator('[name=lv-c5][value="1"]').check();
  expect((await store(page)).pyramid).toMatchObject({ ok: true, verified: 10, counts: [4, 3, 3] });
  expect(errors).toEqual([]);
});

test("құралдар: Bug Arena, релиз бөлмесі, Test Case Studio, промокод валидаторы", async ({ page }) => {
  const errors = collectErrors(page);
  // 6. Bug Arena: ақау көрінбей тұрып репорт қабылданбайды; сегіз ақауды стендте қайталау; 6 репорт
  await page.goto("academy/qa/q06.html");
  const ar = page.locator('[data-tool="arena"]');
  const rf = ar.locator("[data-rf]");
  const report = async (area, title, steps, ex, ac, sev) => {
    await rf.locator("[name=area]").selectOption(area);
    await rf.locator("[name=title]").fill(title);
    await rf.locator("[name=steps]").fill(steps);
    await rf.locator("[name=expected]").fill(ex);
    await rf.locator("[name=actual]").fill(ac);
    await rf.locator("[name=sev]").selectOption(sev);
    await rf.getByRole("button", { name: "Репортты жіберу" }).click();
  };
  const S3 = "1. Себетті тазала\n2. Әрекетті орында\n3. Нәтижені қара";
  await report("promo", "Промокод екі рет шегеріледі", S3, "Жеңілдік бір рет", "Жеңілдік екі рет", "1");
  await expect(rf.locator("[data-rm]")).toContainText("стендте әлі көрінген жоқ");
  const app = ar.locator(".qa-app");
  await app.locator("[data-q]").fill("кесе");
  await expect(app.locator("[data-cat]")).toContainText("Ештеңе табылмады.");
  await app.locator("[data-q]").fill("");
  const addP = (name) => app.locator(".qa-prods li", { hasText: name }).getByRole("button", { name: "Себетке" }).click();
  for (let i = 0; i < 3; i++) await addP("Киіз сырмақ");
  await expect(app.locator("[data-sum]")).toContainText("Тауарлар15 000 ₸Жеңілдік0 ₸Жеткізу1 200 ₸");
  await app.getByRole("button", { name: "Киіз сырмақ: көбейту" }).click();   // қалдығы 3
  await app.locator("[data-pc]").fill("sheber10");
  await app.getByRole("button", { name: "Қолдану" }).click();
  await app.getByRole("button", { name: "Қолдану" }).click();
  await expect(app.locator("[data-sum]")).toContainText("Жеңілдік−4 000 ₸");
  await addP("Ағаш қасық");
  await app.getByRole("button", { name: "Ағаш қасық: азайту" }).click();
  await expect(app.locator(".qa-cart tr", { hasText: "Ағаш қасық" })).toContainText("0");
  await addP("Тері әмиян");
  await expect(app.locator("dd.qa-tot")).toHaveText("18 400 ₸");
  await app.locator(".qa-cart tr", { hasText: "Тері әмиян" }).getByRole("button", { name: "Өшіру" }).click();
  await expect(app.locator("dd.qa-tot")).toHaveText("18 400 ₸");   // ескі сома: тауарлар 20 000, жеңілдік 4 000
  await app.locator("[data-on]").fill("Айгүл");
  await app.locator("[data-op]").fill("+7 701 123 45 67");
  await app.locator("[data-oe]").fill("a@b");
  await app.getByRole("button", { name: "Тапсырыс беру" }).click();
  await expect(app.locator("[data-om]")).toContainText("Тапсырыс №1001 қабылданды");
  expect((await store(page)).arena.seen).toContain("double");   // бірінші тапсырыстан кейін-ақ себет босамағаны көрініп тұр (R8)
  await app.getByRole("button", { name: "Тапсырыс беру" }).click();
  await expect(app.locator("[data-om]")).toContainText("Барлық тапсырыс: №1001, №1002");
  expect((await store(page)).arena.seen.sort()).toEqual(["delivery", "double", "email", "promo", "qty", "search", "stock", "total"]);
  await report("promo", "SHEBER10 екі рет басылса жеңілдік қайталанады", "1. Сырмақ қос\n2. SHEBER10 енгіз", "Жеңілдік 2 000 ₸ бір рет", "Жеңілдік 4 000 ₸", "1");
  await expect(rf.locator("[data-rm]")).toContainText("Кемінде 3 қадам");
  await report("promo", "SHEBER10 екі рет басылса жеңілдік қайталанады", S3, "Жеңілдік 2 000 ₸ бір рет", "Жеңілдік 4 000 ₸", "1");
  await expect(rf.locator("[data-rm]")).toContainText("✓ Репорт қабылданды. Команданың ауырлық бағасы: Жоғары.");
  await report("delivery", "Дәл 15 000 ₸ себетте жеткізу ақысы алынады", S3, "Жеткізу 0 ₸ (R5)", "Жеткізу 1 200 ₸", "2");
  await report("stock", "Сырмақ қалдығынан көп қосылады", S3, "Ең көбі 3 дана (R2)", "Себетте 4 дана", "1");
  await report("qty", "Минус батырмасы санды нөлге түсіреді", S3, "Саны 1-ден төмен түспейді", "Саны 0 болды", "2");
  await report("search", "Кіші әріппен іздегенде кесе табылмайды", S3, "Кесе жиынтығы табылады", "Ештеңе табылмады деп шығады", "2");
  await expect(ar.locator("[data-n]")).toContainText("Қабылданды: 5 / 8");
  await report("double", "Тапсырыс беру екі рет басылса екі тапсырыс жасалады", S3, "Бір себеттен бір тапсырыс", "Екі тапсырыс №1001 мен №1002", "3");
  await expect(ar.locator(".qa-reps li").last()).toContainText("айырма үлкен");
  await expect(ar.locator("[data-n]")).toContainText("Қабылданды: 6 / 8. Bug Arena-дан өттің ✓");
  expect((await store(page)).arena).toMatchObject({ count: 6, ok: true });

  // 7. релиз бөлмесі: команданың бағасы бойынша 110 минутта D1-D4 ұсталады
  await page.goto("academy/qa/q07.html");
  const rl = page.locator('[data-tool="release"]');
  const sc = { pay: [3, 3], promo: [3, 2], search: [1, 2], cart: [2, 3], profile: [1, 1], ship: [3, 2], reviews: [1, 1] };
  for (const [a, [l, i]] of Object.entries(sc)) { await rl.locator(`[name=L-${a}]`).selectOption(String(l)); await rl.locator(`[name=I-${a}]`).selectOption(String(i)); }
  await expect(rl.locator(".qa-tests li").first()).toContainText("T01");
  for (const t of ["T01", "T02", "T03", "T04", "T05", "T06", "T09", "T10", "T07", "T08", "T14"]) await rl.locator(`[data-t="${t}"]`).check();
  await expect(rl.locator("[data-b]")).toContainText("140 / 120 минут");
  await expect(rl.locator("[data-bb]")).toHaveClass(/is-over/);
  await rl.getByRole("button", { name: "Релизді шығару" }).click();
  await expect(rl.locator("[data-res]")).toContainText("бюджеттен 20 минут асты");
  await rl.locator('[data-t="T14"]').focus();
  await page.keyboard.press("Space");   // тізім қайта сызылса да, пернетақтаның фокусы сол тестте қалады
  await expect(rl.locator('[data-t="T14"]')).toBeFocused();
  await expect(rl.locator('[data-t="T14"]')).not.toBeChecked();
  await expect(rl.locator("[data-res]")).toHaveText("");
  await rl.getByRole("button", { name: "Релизді шығару" }).click();
  await expect(rl.locator("[data-res]")).toContainText("✓ Критикалық және жоғары ақаудың бәрі релизге дейін ұсталды.");
  await expect(rl.locator("[data-res] .au-parts li.is-no")).toHaveCount(1);
  await expect(rl.locator("[data-res]")).toContainText("Тексерілмеген аймақтар: Іздеу, Профиль, Пікірлер.");
  expect((await store(page)).release).toMatchObject({ minutes: 110, ok: true, caught: ["D1", "D2", "D3", "D4"] });

  // 8. Test Case Studio: өлшенбейтін нәтиже мен шекарасыз дерек қабылданбайды; 12 тест жағдайы
  await page.goto("academy/qa/q08.html");
  const cs = page.locator('[data-tool="cases"]');
  const tc = async (req, type, tech, data, expected) => {
    await cs.locator("[name=req]").selectOption(req);
    await cs.locator("[name=type]").selectOption(type);
    await cs.locator("[name=tech]").selectOption(tech);
    await cs.locator("[name=title]").fill(`${req} ${type === "pos" ? "дұрыс мән" : "қате мән"} тексерісі`);
    await cs.locator("[name=steps]").fill("1. Тапсырыс бетін аш\n2. Деректі енгізіп, жібер");
    await cs.locator("[name=data]").fill(data);
    await cs.locator("[name=expected]").fill(expected);
    await cs.getByRole("button", { name: "Тест жағдайын қосу" }).click();
  };
  await tc("R1", "pos", "Эквиваленттік класс", "Айгүл", "Дұрыс жұмыс істейді деп көрінеді");
  await expect(cs.locator("[data-msg]")).toContainText("«дұрыс жұмыс» - өлшенбейтін тіркес");
  await tc("R4", "neg", "Шекаралық мән", "5", "«Ең көбі 20 дана» хабары шығады");
  await expect(cs.locator("[data-msg]")).toContainText("R4 шекаралары: 0, 1, 20, 21");
  await tc("R4", "neg", "Шекаралық мән", "20,5", "«Ең көбі 20 дана» хабары шығады");   // бөлшек сан шекара емес
  await expect(cs.locator("[data-msg]")).toContainText("R4 шекаралары: 0, 1, 20, 21");
  const E = "Өріс астында қатенің себебі жазылған хабар шығады, тапсырыс жіберілмейді";
  await tc("R1", "pos", "Эквиваленттік класс", "Айгүл", "Келесі өріске өтеді, хабар шықпайды");
  await tc("R1", "neg", "Шекаралық мән", "А", E);
  await tc("R2", "pos", "Эквиваленттік класс", "+7 701 123 45 67", "Келесі өріске өтеді, хабар шықпайды");
  await tc("R2", "neg", "Эквиваленттік класс", "+7 701 123 45", E);
  await tc("R3", "pos", "Эквиваленттік класс", "aigul@mail.kz", "Келесі өріске өтеді, хабар шықпайды");
  await tc("R3", "neg", "Қате болжау", "a@b", E);
  await tc("R4", "pos", "Шекаралық мән", "20", "Себетте 20 дана, хабар шықпайды");
  await expect(cs.locator("[data-n]")).toContainText("Қамтылған талап: 3 / 6, тест жағдайы: 7");
  await tc("R4", "neg", "Шекаралық мән", "21", "«Ең көбі 20 дана» хабары шығады, себетте 20 дана қалады");
  await tc("R5", "pos", "Эквиваленттік класс", "SHEBER10, 10 000 ₸", "Жеңілдік 1 000 ₸ болып көрінеді");
  await tc("R5", "neg", "Қате болжау", "SHEBER10 екі рет", "Жеңілдік 1 000 ₸ күйінде қалады");
  await tc("R6", "pos", "Шекаралық мән", "15 000 ₸", "Жеткізу 0 ₸ болып көрінеді");
  await tc("R6", "neg", "Шекаралық мән", "14 999 ₸", "Жеткізу 1 200 ₸ болып көрінеді");
  await expect(cs.locator("[data-n]")).toContainText("Қамтылған талап: 6 / 6, тест жағдайы: 12. Матрица толық ✓");
  await expect(cs.locator("[data-rtm] tr").nth(3)).toContainText("TC-07, TC-08");
  expect((await store(page)).cases.ok).toBe(true);

  // 9. промокод валидаторы: 8 тестпен 8 мутант
  await page.goto("academy/qa/q09.html");
  const pr = page.locator('[data-tool="promo"]');
  const pt = async (c, s, d, exp) => {
    await pr.locator("[name=c]").fill(c); await pr.locator("[name=s]").fill(String(s)); await pr.locator("[name=d]").fill(String(d));
    await pr.locator("[name=exp]").selectOption(exp ? "1" : "0"); await pr.getByRole("button", { name: "Тест қосу" }).click();
  };
  await pt("SHEBER10", 3000, 5, true);
  await expect(pr.locator(".mb-tests li").first()).toContainText("✗ Қате тест");
  await pr.locator(".mb-tests li").first().getByRole("button", { name: "Өшіру" }).click();
  await pt("SHEBER10", 8000, 5, true);
  await expect(pr.locator("[data-n]")).toContainText("Ұсталды: 0 / 8");
  await pt("ABCDEFGHIJKL", 8000, 5, true); await pt("ABC123", 8000, 5, true); await pt("sheber10", 8000, 5, false);
  await pt("SHEBER10", 5000, 5, true); await pt("SHEBER10", 4999, 5, false); await pt("SHEBER10", 8000, 0, true);
  await expect(pr.locator("[data-n]")).toContainText("Ұсталды: 7 / 8");
  await pt("SHEBER10", 8000, -1, false);
  await expect(pr.locator("[data-n]")).toContainText("Ұсталды: 8 / 8, тест: 8, қате тест: 0. Тапсырма орындалды ✓");
  await expect(pr.locator("[data-code]")).toContainText('("SHEBER10", 8000, -1, False),');
  await expect(pr.locator(".mb-tests li").last()).toContainText("8 000 ₸, −1 күн");
  await pt("SHEBER10", "8 000", 5, true);   // мыңдықты бос орынмен жазса да - сол сан: қайталанған кіріс қосылмайды
  await expect(pr.locator("[data-msg]")).toContainText("Мұндай кіріс тізімде бар (1-тест)");
  await pt("SHEBER10", "8000,5", 5, true);
  await expect(pr.locator("[data-msg]")).toContainText("Соманы бүтін санмен жаз");
  expect((await store(page)).promo).toMatchObject({ killed: 8, count: 8, ok: true });
  expect(errors).toEqual([]);
});

test("стратегия мен пакет құралдардың дерегінен: академия беті, дайындық, JSON", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("academy/qa/index.html");
  await expect(page.locator("[data-mk-pack]")).toHaveText("0 / 8 дайын");
  await page.evaluate(() => localStorage.setItem("ao17:qa", JSON.stringify({
    quality: { score: 11, answered: 12, ans: {} }, reqs: { ok: true, checked: true, tp: 10, fp: 0, sel: [] },
    bva: { ok: true, count: 5, killed: 6, tests: [] }, dtable: { ok: true, right: 8, ans: {}, gwt: ["TC-DT-1. Given: клиент - клуб мүшесі."] },
    pyramid: { ok: true, counts: [4, 3, 3], runtime: 84.2, flaky: 0.12846, verified: 10, lv: { c1: 0, c8: 2 } },
    arena: { ok: true, count: 6, seen: [], reports: Array.from({ length: 6 }, (_, i) => ({ area: "promo", title: `Репорт ${i + 1}`, steps: ["1", "2", "3"], expected: "Бір рет", actual: "Екі рет", sev: 1 })) },
    release: { ok: true, released: true, minutes: 110, caught: ["D1", "D2", "D3", "D4"], L: { pay: 3 }, I: { pay: 3 }, sel: [] },
    cases: { ok: true, list: [], rtm: [{ req: "R1", text: "Аты", pos: 1, neg: 1, b: 0, needB: false, ok: true }] }, promo: { ok: true, count: 8, killed: 8, tests: [] },
  })));
  await page.reload();
  await expect(page.locator("[data-mk-pack]")).toHaveText("8 / 8 дайын: стратегияны қорғауға болады ✓");
  await page.goto("academy/qa/q10.html");
  const pl = page.locator('[data-tool="plan"]');
  await expect(pl.locator(".au-parts li.is-ok")).toHaveCount(9);
  await expect(pl).toContainText("Оқу жобасы, компания шартты");
  await expect(pl).not.toContainText("Simulated Industry Project");
  await expect(pl.locator(".au-parts li").nth(4)).toContainText("Unit 4, интеграция 3, E2E 3; 84,2 с, жалған қызыл 12,8%.");
  await pl.locator("[name=scope]").fill("Себет 1.5: себет, промокод, жеткізу, тапсырыс формасы");
  await pl.locator("[name=notInScope]").fill("Пікірлер: тәуекел төмен\nЖүктеме тесті жоқ\niOS Safari: тек смоук");
  await pl.locator("[name=exit]").fill("Тәуекелі 6 және жоғары аймақтар тексерілді\nАшық критикалық ақау жоқ");
  await expect(pl.locator("[data-n]")).toContainText("Дайындығы: 12 / 12. Стратегияны қорғауға болады ✓");
  const [dl] = await Promise.all([page.waitForEvent("download"), pl.getByRole("button", { name: "JSON-ға жүктеу" }).click()]);
  expect(dl.suggestedFilename()).toBe("ao17-qa-test-strategy.json");
  const j = JSON.parse(fs.readFileSync(await dl.path(), "utf8"));
  expect(j).toMatchObject({ format: "ao17-qa-test-strategy", version: 1, simulated: true, promo: { killed: 8 } });
  expect(j.exit).toHaveLength(2);
  expect(j.arena.reports).toHaveLength(6);
  expect(j.parts.every((p) => p.ready)).toBe(true);
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem("ao17:qa")); s.reqs.ok = false; localStorage.setItem("ao17:qa", JSON.stringify(s)); });
  await page.reload();
  await expect(pl.locator('.au-parts li.is-no a[href="q02.html#tool"]')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("басты бет, мәзір, футер QA академиясына апарады", async ({ page }) => {
  // академия карталары каталогта: «Платформа туралы» оларды қайталамайды
  await page.goto("academies.html");
  const card = page.locator('#acat-uni a.acat-card[data-id="qa"]');
  await expect(card).toHaveAttribute("href", "academy/qa/index.html");
  await expect(card.locator(".acat-name")).toHaveText("QA және тестілеуді автоматтандыру");
  // академияның тура сілтемесі енді футерде емес, басты беттің академиялар тізімінде
  expect(await (await page.request.get("index.html")).text()).toMatch(/<a class="hw-ac" href="academy\/qa\/index\.html"[^\n]*<span class="hw-an">QA және тестілеуді автоматтандыру<\/span>/);
  await page.click(".course-pill");
  await expect(page.locator('.course-menu .cm-ac[href$="academy/qa/index.html"]')).toHaveCount(1);
  await page.goto("academy/qa/q01.html");
  await expect(page.locator(".ac-crumb a").first()).toHaveAttribute("href", "../../academies.html?g=uni");
});

test("360px: академия мен сабақтар көлденең жылжымайды, Bug Arena экранға сыяды; axe таза", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, reducedMotion: "reduce" });
  await blockFonts(ctx);
  const page = await ctx.newPage();
  for (const u of ["academy/qa/index.html", ...IDS.map((x) => `academy/qa/${x}.html`)]) {
    await page.goto(u);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), u).toBe(true);
  }
  for (const u of ["academy/qa/index.html", ...IDS.map((x) => `academy/qa/${x}.html`)]) {
    await page.goto(u);
    if (u.endsWith("q01.html")) await page.locator('[data-tool="quality"] [name=q0]').selectOption("0");
    const tool = page.locator(".mk-tool [data-tool]");
    if (u.endsWith("q02.html")) { await tool.getByRole("button", { name: "тез", exact: true }).click(); await tool.getByRole("button", { name: "Тексеру", exact: true }).click(); }
    if (u.endsWith("q04.html")) await tool.getByRole("button", { name: "Тексеру", exact: true }).click();
    if (u.endsWith("q06.html")) {
      await page.locator(".qa-prods li", { hasText: "Кесе жиынтығы" }).getByRole("button", { name: "Себетке" }).click();
      const box = await page.locator(".qa-app").boundingBox();
      expect(box.x >= 0 && box.x + box.width <= 360).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
    await page.addScriptTag({ content: AXE });
    const v = await page.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
      .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
    expect(v, u).toEqual([]);
  }
  await ctx.close();
});
