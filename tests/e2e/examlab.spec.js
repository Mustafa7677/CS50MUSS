// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// AO17 University Exam Lab (tools/academy/examlab.py, assets/js/xl-*.js, assets/js/ao17-examlab.js). Тексереміз: басты бет (билет-сид,
// 7 деңгей, 5 топ, syllabus, тексеріс есебінің сандары); алгоритмдік есеп (эталон AC, ашкөз шешім WA және қатенің себебі, есте
// сақтаусыз рекурсия TLE); жаттығу карточкасы мен кеңес баспалдағы; Boss нәтижесі деңгейді ашады; Visual Debugger (виртуал деструктор,
// String пулы); паттерндер (8 бөлім, 5 жағдай, пернетақта); емтихан (Midterm құрылымы, аяқтау, диагностика мен қорытынды салыстыру);
// қағаз нұсқа (Final 39 сұрақ, жауап кілті); Skill DNA (тізбек, дағдылар картасы, түп себеп, дәлелдер, JSON) және жоспардағы
// дәріс сілтемелері; 360px, axe.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const ROOT = path.resolve(__dirname, "../..");
const { blockFonts, collectErrors } = require("../support/helpers");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const REPORT = JSON.parse(fs.readFileSync(path.join(ROOT, "docs/examlab-verify.json"), "utf8"));
const B = "academy/examlab/";
const XLB = require(path.join(ROOT, "assets/js/xl-brain.js"));
const EDGES = Object.values(XLB.GRAPH).reduce((a, g) => a + g[0].length, 0);   // картадағы алғышарт сызықтары
// Skill DNA үшін дайын күй: 3 дәлелденген дағды, әлсіз функциялар (рекурсия мен ДБ соған сүйенеді), диагностика, Boss, екі есеп
const NOW = Date.parse("2026-12-01T10:00:00Z");
const SK = (p, n, c, d) => ({ p, n, c, t: NOW - d * 864e5 });
const DNA_STATE = {
  v: 1, lang: "cpp", exam: "final", examDate: "", syllabus: null, misc: {}, seen: {},
  skills: { types: SK(0.96, 6, 6, 3), ops: SK(0.93, 5, 5, 3), cond: SK(0.91, 5, 5, 2), loop: SK(0.78, 6, 5, 2), nested: SK(0.62, 3, 2, 2), arr: SK(0.71, 4, 3, 1), str: SK(0.55, 3, 2, 1),
    func: SK(0.34, 4, 1, 1), rec: SK(0.38, 3, 1, 1), dp: SK(0.3, 2, 0, 1), oop: SK(0.66, 3, 2, 1), ptr: SK(0.5, 3, 1, 1), cx: SK(0.45, 2, 1, 1) },
  boss: { 1: { best: 0.8, tries: 2, passed: true, at: NOW - 3 * 864e5 } },
  history: [{ t: NOW - 864e5, id: "p-dp-coins:5:cpp", kind: "problem", ok: true, h: 1, ex: false, lv: 7 },
    { t: NOW - 2 * 864e5, id: "p-freq-mode:17:cpp", kind: "problem", ok: true, h: 4, ex: false, lv: 6 }],   // толық шешім ашылған: дәлел емес
  exams: [{ type: "final", mode: "diagnostic", lang: "cpp", date: NOW - 4 * 864e5, seedBase: 482117, score: 41.5, max: 100, pct: 42, bySection: [], byGroup: { basics: 70, loops: 50 }, syl: null }],
};
const seed = (ctx) => ctx.addInitScript((st) => { if (!localStorage.getItem("ao17:examlab")) localStorage.setItem("ao17:examlab", st); }, JSON.stringify(DNA_STATE));
const axeMain = (p) => p.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations.map((x) => `${x.id}: ${x.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(", ")}`));

async function open(page, rel) {
  await blockFonts(page.context());
  await page.goto(B + rel);
}

test("басты бет: билет, деңгейлер, профиль, syllabus, тексеріс есебі", async ({ page }) => {
  const errs = collectErrors(page);
  await open(page, "index.html");
  const no = page.locator("[data-tk-no]");
  await expect(no).toHaveText(/^\d{6}$/);
  const first = await no.innerText();
  await page.locator("[data-tk-new]").click();
  await expect(no).not.toHaveText(first);
  await expect(page.locator("[data-tk-sec] li")).toHaveCount(5);
  await expect(page.locator("[data-tk-take]")).toHaveAttribute("href", new RegExp(`seed=${await no.innerText()}`));
  await expect(page.locator("[data-xl-levels] li")).toHaveCount(7);
  await expect(page.locator("[data-xl-levels] li.is-open")).toHaveCount(1);
  await expect(page.locator("[data-xl-profile] li .xl-pf-v")).toHaveText(Array(5).fill("20%"));
  // сандар ойдан емес: docs/examlab-verify.json
  await expect(page.locator(".xl-nums")).toContainText(String(REPORT.templates));
  await expect(page.locator(".xl-nums")).toContainText(String(REPORT.variants).replace(/\B(?=(\d{3})+(?!\d))/g, " "));
  // syllabus: тақырып, тіл және емтихан анықталады
  await page.locator("[data-xl-syl-text]").fill("Java course. Week 4: arrays and strings. Week 6: recursion. Midterm. Week 9: inheritance and polymorphism.");
  await page.locator("[data-xl-syl-go]").click();
  await expect(page.locator("[data-xl-syl-out] li")).toContainText(["Массивтер", "Жолдар", "Рекурсия", "Мұрагерлік және полиморфизм"]);
  await expect(page.locator('input[name="xl-lang"][value="java"]')).toBeChecked();
  await expect(page.locator('input[name="xl-exam"][value="midterm"]')).toBeChecked();
  await expect(page.locator("[data-tk-lang]")).toHaveText("Java");
  await page.locator("[data-xl-syl-clear]").click();
  await expect(page.locator("[data-xl-syl-out] li")).toHaveCount(0);
  expect(errs).toEqual([]);
});

test("алгоритмдік есеп: эталон AC, ашкөз шешім WA + себебі, баяу рекурсия TLE", async ({ page }) => {
  test.setTimeout(150_000);
  const errs = collectErrors(page);
  await open(page, "problems.html");
  await expect(page.locator(".xl-prl > li")).toHaveCount(8);
  await expect(page.locator(".xl-prl ul a")).toHaveCount(24);
  await page.goto(B + "problems.html?seed=5#p-dp-coins");
  const it = await page.evaluate(() => { const x = window.XLG.make("p-dp-coins", 5, window.XLC.load().lang); return { ref: x.ref, prompt: x.prompt, n: x.tests.length, wrong: Object.fromEntries(x.wrong.map((w) => [w.id, w.code])) }; });
  await expect(page.locator(".xl-ptitle")).toHaveText(it.prompt);
  const setCode = (code) => page.evaluate((c) => { const t = document.querySelector(".xl-src"); t.value = c; t.dispatchEvent(new Event("input")); }, code);
  // мысалдарда іске қосу
  await setCode(it.ref);
  await page.getByRole("button", { name: "Мысалдарда іске қосу" }).click();
  await expect(page.locator(".xl-run.ok")).toHaveCount(2);
  // ашкөз шешім: қате жауап және себебі табылады
  await setCode(it.wrong.greedy);
  await page.getByRole("button", { name: "Барлық тестпен тексеру" }).click();
  await expect(page.locator(".xl-pout .xl-v")).toContainText("Қате жауап", { timeout: 60_000 });
  await expect(page.locator(".xl-why")).toContainText("Ашкөз тәсіл", { timeout: 30_000 });
  // жаңа әрекет: эталон барлық тесттен өтеді
  await setCode(it.ref);
  await page.getByRole("button", { name: "Барлық тестпен тексеру" }).click();
  await expect(page.locator(".xl-pout .xl-v")).toHaveText(`Қабылданды: ${it.n} / ${it.n} тест`, { timeout: 60_000 });
  // есте сақтаусыз рекурсия: уақыт шегі
  await page.goto(B + "problems.html?seed=5&run=2#p-dp-coins");   // жаңа құжат: шешілген есептің батырмасы бұғатталған
  await setCode(it.wrong.rec);
  await page.getByRole("button", { name: "Барлық тестпен тексеру" }).click();
  await expect(page.locator(".xl-pout .xl-v")).toContainText("Уақыт шегінен асты", { timeout: 90_000 });
  await expect(page.locator(".xl-vt tbody tr.ok").first()).toBeVisible();
  const ex = await page.evaluate(() => window.XLC.load().misc);
  expect(Object.keys(ex).some((k) => k.startsWith("Ашкөз тәсіл"))).toBe(true);
  expect(errs).toEqual([]);
});

test("жаттығу: дұрыс жауап, кеңес баспалдағы, меңгеру өзгереді", async ({ page }) => {
  const errs = collectErrors(page);
  await open(page, "traps.html");
  await expect(page.locator(".xl-card .xl-opt")).toHaveCount(4);
  // дұрыс нұсқаны интерпретатор біледі: карточканың өзіндегі «дұрыс» белгісін тексерген соң көреміз
  await page.locator(".xl-hb").click();
  await expect(page.locator(".xl-hints li")).toHaveCount(1);
  await page.locator(".xl-opt").first().click();
  await page.locator("button.xl-check").click();
  await expect(page.locator(".xl-fb .xl-v")).toHaveText(/^(Дұрыс|Қате)\./);
  await expect(page.locator(".xl-opt.is-ok")).toHaveCount(1);
  await expect(page.locator(".xl-exp")).toBeVisible();
  const hist = await page.evaluate(() => window.XLC.load().history);
  expect(hist.length).toBe(1);
  expect(hist[0].h).toBe(1);
  await page.locator(".xl-next .btn.gold").click();
  await expect(page.locator(".xl-card .xl-fb .xl-v")).toHaveCount(0);
  // деңгей сүзгісі: 2-деңгей Boss-сыз жабық
  await page.goto(B + "train.html");
  await expect(page.locator('[data-xl-lvls] input[value="2"]')).toBeDisabled();
  await page.locator("[data-xl-kind]").selectOption("problem");
  await expect(page.locator(".xl-stage .xl-v.warn")).toContainText("деңгейден басталады");
  expect(errs).toEqual([]);
});

test("Boss: 80% деңгейді ашады, кеңес жоқ", async ({ page }) => {
  await open(page, "train.html?boss=1");
  await page.locator("[data-go]").click();
  await expect(page.locator(".xl-dots li")).toHaveCount(5);
  await expect(page.locator(".xl-hb")).toHaveCount(0);
  await page.evaluate(() => window.XLC.recordBoss(1, 0.8));
  await page.goto(B + "index.html");
  await expect(page.locator("[data-xl-levels] li").nth(0)).toHaveClass(/is-passed/);
  await expect(page.locator("[data-xl-levels] li").nth(1)).toHaveClass(/is-open/);
  await page.goto(B + "train.html");
  await expect(page.locator('[data-xl-lvls] input[value="2"]')).toBeEnabled();
});

test("Visual Debugger: виртуал деструктор, үйінді, String пулы", async ({ page }) => {
  const errs = collectErrors(page);
  await open(page, "debugger.html");
  await expect(page.locator("[data-dbg-sample] option")).toHaveCount(7);
  await page.locator("[data-dbg-sample]").selectOption({ label: "Виртуал шақыру және деструктор" });
  await page.locator("[data-dbg-run]").click();
  await expect(page.locator("[data-dbg-time]")).toBeVisible();
  for (let i = 0; i < 4; i++) await page.locator('[data-go="next"]').click();
  await expect(page.locator("[data-dbg-pos]")).toContainText("Қадам 5 /");
  await expect(page.locator("[data-dbg-heap] .xl-hobj")).toContainText("Dog");
  await page.locator('[data-go="last"]').click();
  await expect(page.locator("[data-dbg-pos]")).toContainText("бағдарлама аяқталды");
  await expect(page.locator("[data-dbg-out]")).toHaveText("Animal()\nDog()\nWoof\n~Dog()\n~Animal()\n");
  await expect(page.locator("[data-dbg-notes]")).toContainText("деструкторы");
  await page.locator('[data-go="prev"]').click();
  await expect(page.locator("[data-dbg-view] li.is-cur")).toHaveCount(1);
  await page.locator("[data-dbg-lang]").selectOption("java");
  await page.locator("[data-dbg-sample]").selectOption({ label: "String: == және equals" });
  await page.locator("[data-dbg-run]").click();
  await page.locator('[data-go="last"]').click();
  await expect(page.locator("[data-dbg-out]")).toHaveText("true\nfalse\ntrue\n");
  // синтаксис қатесі жолымен
  await page.locator("[data-dbg-src]").fill("public class Main {\n    public static void main(String[] args) {\n        int x = ;\n    }\n}\n");
  await page.locator("[data-dbg-run]").click();
  await expect(page.locator("[data-dbg-status]")).toContainText("3-жол");
  expect(errs).toEqual([]);
});

test("паттерндер: 8 бөлім, 5 жағдай, пернетақта", async ({ page }) => {
  const errs = collectErrors(page);
  await open(page, "patterns.html#window");
  await expect(page.getByRole("tab")).toHaveCount(8);
  await expect(page.getByRole("tab", { selected: true })).toContainText("Жылжымалы терезе");
  await expect(page.locator("[data-d]")).toHaveCount(5);
  const note0 = await page.locator(".xl-dnote").innerText();
  await page.locator('[data-f="next"]').click();
  await expect(page.locator(".xl-dnote")).not.toHaveText(note0);
  await expect(page.locator(".xl-cell.win").first()).toBeVisible();
  await page.getByRole("tab", { selected: true }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { selected: true })).toContainText("Префикс қосынды");
  await expect(page).toHaveURL(/#prefix$/);
  await expect(page.locator(".xl-pt-probs a")).toHaveCount(3);
  expect(errs).toEqual([]);
});

test("емтихан: Midterm құрылымы, аяқтау, диагностика мен қорытынды салыстыру", async ({ page }) => {
  test.setTimeout(150_000);
  const errs = collectErrors(page);
  await open(page, "exam.html?type=midterm");
  await expect(page.locator('input[name="xl-mode"][value="diagnostic"]')).toBeChecked();
  await expect(page.locator('input[name="xl-mode"][value="post"]')).toBeDisabled();
  await expect(page.locator(".xl-ex-t caption")).toContainText("60 минут, 33 тапсырма");
  await page.locator("[data-ex-go]").click();
  await expect(page.locator("[data-q]")).toHaveCount(33);
  await expect(page.locator("[data-timer]")).toHaveText(/^(60:00|59:\d\d)$/);
  await expect(page.locator(".xl-hb")).toHaveCount(0);
  await page.locator(".xl-opt").first().click();
  await expect(page.locator('[data-q="0"]')).toHaveClass(/done/);
  // беттің жаңаруы емтиханды үзбейді
  await page.reload();
  await expect(page.locator(".xl-resume")).toBeVisible();
  await page.getByRole("button", { name: "Жалғастыру" }).click();
  await expect(page.locator('[data-q="0"]')).toHaveClass(/done/);
  await page.locator("[data-finish]").click();
  await expect(page.locator("[data-ex-result] h1")).toHaveText(/^Нәтиже: \d+%$/, { timeout: 90_000 });
  await expect(page.locator("[data-review] .xl-card")).toHaveCount(33);
  // диагностикадан кейін: қорытынды емтихан ашылады, басты бетте салыстыру
  await page.goto(B + "exam.html");
  await expect(page.locator('input[name="xl-mode"][value="post"]')).toBeEnabled();
  await expect(page.locator('input[name="xl-mode"][value="diagnostic"]')).toBeDisabled();
  await page.locator('input[name="xl-mode"][value="post"]').check({ force: true });
  await page.locator("[data-ex-go]").click();
  await page.locator("[data-finish]").click();
  await expect(page.locator("[data-ex-result] h1")).toBeVisible({ timeout: 90_000 });
  await page.goto(B + "index.html");
  await expect(page.locator(".xl-cmp-c")).toHaveCount(3);
  await expect(page.locator(".xl-cmp-gain")).toContainText("нормаланған өсім");
  const ex = await page.evaluate(() => window.XLC.load().exams.map((e) => e.mode));
  expect(ex).toEqual(["diagnostic", "post"]);
  expect(errs).toEqual([]);
});

test("қағаз нұсқа: Final билеті, жауап кілті, сол сид - сол сұрақтар", async ({ page }) => {
  await open(page, "exam.html?paper=1&type=final&seed=482117");
  await expect(page.locator(".pp-q")).toHaveCount(39);
  await expect(page.locator(".pp-key li")).toHaveCount(39);
  await expect(page.locator(".pp-h")).toContainText("№ 482117");
  const q1 = await page.locator(".pp-q").first().innerText();
  await page.reload();
  await expect(page.locator(".pp-q")).toHaveCount(39);
  expect(await page.locator(".pp-q").first().innerText()).toBe(q1);
  await page.locator("[data-withkey]").uncheck();
  await expect(page.locator(".pp-key")).toBeHidden();
  await expect(page.getByRole("link", { name: "Осы билетті экранда тапсыру" })).toHaveAttribute("href", /seed=482117/);
});

test("курс беттерінен кіру: Java курсының сілтемесі тілді бірден таңдайды", async ({ page }) => {
  await blockFonts(page.context());
  await page.goto("java/index.html");
  const a = page.locator(".hero-actions a", { hasText: "Университет емтиханына дайындық" });
  await expect(a).toHaveAttribute("href", "../academy/examlab/index.html?lang=java");
  await a.click();
  await expect(page).toHaveURL(/academy\/examlab\/index\.html\?lang=java$/);
  await expect(page.locator('input[name="xl-lang"][value="java"]')).toBeChecked();
  await expect(page.locator("[data-tk-lang]")).toHaveText("Java");
  await page.goto("programming.html");
  await expect(page.locator("#t-cpp .pa-exam")).toHaveAttribute("href", "academy/examlab/index.html?lang=cpp");
  await expect(page.locator("#t-python .pa-exam")).toHaveCount(0);
});

test("Skill DNA: бос күй - тізбек, келесі қадам, дағдылар картасы, тілге байланысты дағды", async ({ page }) => {
  const errs = collectErrors(page);
  await open(page, "dna.html");
  await expect(page.locator(".xl-gene")).toHaveCount(27);
  await expect(page.locator(".xl-gene.is-untested")).toHaveCount(26);
  await expect(page.locator(".xl-gene.is-na")).toHaveCount(1);   // String-ті салыстыру (== және equals) тапсырмалары тек Java-да
  await expect(page.locator("[data-dna-sum] dd").first()).toHaveText("0 / 26");
  await expect(page.locator("[data-dna-next] .xl-skc")).toHaveText([/^Типтер және бүтін бөлу/]);
  await expect(page.locator("[data-dna-ev] .xl-empty")).toBeVisible();
  await expect(page.locator(".xl-mcol")).toHaveCount(7);
  await expect(page.locator(".xl-node")).toHaveCount(27);
  await expect(page.locator(".xl-edges path")).toHaveCount(EDGES);
  await page.locator('[data-node="rec"]').click();
  const det = page.locator("[data-dna-detail]");
  await expect(det.locator("h3")).toContainText("Рекурсия");
  await expect(det.getByRole("link", { name: "1-апта: Рекурсияға кіріспе" })).toHaveAttribute("href", "../../cpp/lectures/week-1.html#recursion");
  await expect(det.getByRole("link", { name: "Рекурсия: факториал" })).toHaveAttribute("href", "debugger.html?lang=cpp&sample=rec");
  await expect(page.locator('[data-node="func"]')).toHaveClass(/is-pre/);
  await expect(page.locator('[data-node="dp"]')).toHaveClass(/is-post/);
  await expect(page.locator(".xl-edges path.is-on")).toHaveCount(3);   // функциялар → рекурсия → бэктрекинг, ДБ
  await page.locator('input[name="xl-lang"][value="java"]').check();
  await expect(page.locator(".xl-gene.is-na")).toHaveCount(0);
  await expect(det.getByRole("link", { name: "1-апта: Рекурсия", exact: true })).toHaveAttribute("href", "../../java/lectures/week-1.html#recursion");
  await page.locator('[data-node="jstr"]').click();
  await expect(det.getByRole("link", { name: "3-апта: toString, equals, hashCode" })).toHaveAttribute("href", "../../java/lectures/week-3.html#object-methods");
  expect(errs).toEqual([]);
});

test("Skill DNA: дәлелдер, түп себеп, JSON, қайта ашылатын билет; жоспардағы дәріс; debugger ?sample", async ({ page }) => {
  const errs = collectErrors(page);
  await seed(page.context());
  await open(page, "dna.html#sk-dp");
  const det = page.locator("[data-dna-detail]");
  await expect(det.locator("h3")).toContainText("Динамикалық бағдарламалау");
  await expect(page.locator('[data-node="dp"]')).toHaveAttribute("aria-pressed", "true");
  await expect(det.locator(".xl-root .xl-skc")).toHaveText([/^Функциялар/]);   // рекурсия да әлсіз, бірақ ол функцияларға сүйенеді
  await expect(page.locator("[data-dna-sum] dd").first()).toHaveText("3 / 26");
  await expect(page.locator(".xl-gene.is-proven")).toHaveCount(3);
  await expect(page.locator("[data-dna-roots] li").filter({ hasText: "Рекурсия" }).locator(".xl-skc")).toHaveText([/^Функциялар/]);
  const rows = page.locator("[data-dna-ev] tbody tr");
  await expect(rows).toHaveCount(3);   // есеп (1 кеңес), Boss, диагностика; толық шешімі ашылған есеп дәлел емес
  await expect(rows.nth(0)).toContainText("1 кеңес");
  await expect(rows.nth(1)).toContainText("Boss Fight: 1-деңгей");
  await expect(page.getByRole("link", { name: "Нұсқа № 5" })).toHaveAttribute("href", "problems.html?seed=5&lang=cpp#p-dp-coins");
  await expect(page.getByRole("link", { name: "Билет № 482117" })).toHaveAttribute("href", "exam.html?paper=1&seed=482117&type=final&lang=cpp");
  await page.addScriptTag({ content: AXE });
  expect(await axeMain(page)).toEqual([]);
  const [dl] = await Promise.all([page.waitForEvent("download"), page.locator("[data-dna-json]").click()]);
  expect(dl.suggestedFilename()).toBe("ao17-skill-dna.json");
  const j = JSON.parse(fs.readFileSync(await dl.path(), "utf8"));
  expect(j.format).toBe("ao17-skill-dna");
  expect(j.skills).toHaveLength(27);
  expect(j.skills.find((x) => x.id === "jstr").state).toBe("na");
  expect(j.skills.find((x) => x.id === "rec")).toMatchObject({ level: 4, state: "learning", mastery: 0.38, answers: 3, prerequisites: ["func"] });
  expect(j.evidence.map((e) => e.kind)).toEqual(["problem", "boss", "exam"]);
  expect(j.evidence[2]).toMatchObject({ exam: "final", mode: "diagnostic", ticket: 482117, pct: 42 });
  // билет сол сидпен қайта жиналады
  await page.getByRole("link", { name: "Билет № 482117" }).click();
  await expect(page.locator(".pp-h dd").first()).toHaveText("№ 482117");
  await expect(page.locator(".pp-q")).toHaveCount(39);
  // басты беттегі жоспар: түп себеп және AO17 дәрісі
  await page.goto(B + "index.html");
  await expect(page.locator(".xl-pf-more a")).toHaveAttribute("href", "dna.html");
  const step = page.locator(".xl-plan > li").filter({ has: page.locator("p > b", { hasText: /^Рекурсия$/ }) });
  await expect(step.locator(".xl-root a")).toHaveText(["Функциялар"]);
  await expect(step.locator(".xl-plan-a a", { hasText: "Дәріс" })).toHaveAttribute("href", "../../cpp/lectures/week-1.html#recursion");
  // Visual Debugger мысалы сілтемеден бірден таңдалады
  await page.goto(B + "debugger.html?lang=java&sample=str");
  await expect(page.locator("[data-dbg-lang]")).toHaveValue("java");
  await expect(page.locator("[data-dbg-sample] option:checked")).toHaveText("String: == және equals");
  expect(errs).toEqual([]);
});

for (const scheme of ["light", "dark"]) {
  test(`Skill DNA 360px, ${scheme}: деректері бар бет көлденең жылжымайды, axe таза`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, colorScheme: scheme });
    await blockFonts(ctx);
    await seed(ctx);
    const p = await ctx.newPage();
    await p.goto(B + "dna.html#sk-rec");
    await expect(p.locator("[data-dna-detail] h3")).toContainText("Рекурсия");
    expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    await expect(p.locator(".xl-edges")).toBeHidden();   // тар экранда карта деңгей бойынша тізім болады
    await p.addScriptTag({ content: AXE });
    expect(await axeMain(p)).toEqual([]);
    await ctx.close();
  });
}

for (const scheme of ["light", "dark"]) {
  test(`360px, ${scheme}: көлденең жылжымайды, axe таза`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, colorScheme: scheme });
    await blockFonts(ctx);
    const p = await ctx.newPage();
    for (const rel of ["index.html", "train.html", "debugger.html", "patterns.html", "problems.html?seed=3#p-win-maxk", "exam.html", "dna.html"]) {
      await p.goto(B + rel);
      await expect(p.locator("#main")).toBeVisible();
      await p.waitForTimeout(150);
      expect(await p.evaluate(() => document.documentElement.scrollWidth), rel).toBeLessThanOrEqual(360);
      await p.addScriptTag({ content: AXE });
      const v = await p.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations.map((x) => `${x.id}: ${x.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(", ")}`));
      expect(v, rel).toEqual([]);
    }
    await ctx.close();
  });
}
