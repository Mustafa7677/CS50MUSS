// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// Code Exam Academy (tools/academy/codeexam.py, assets/js/codeexam.js): ағылшын тіліндегі жеке C++/Java академиясы, Machine Method.
// Тексереміз: екі модульдің 20 беті бес бекеттен (10- және 20-сабақ - модуль емтиханы) және компилятор есебі; 2-модульдің массиві
// жадта нөмірлі қораптар қатары болып көрінеді, трассада массивтің мәні бірнеше жазылуда қабылданады, for-each-тің соңы көрсетіледі; машина қадаммен жүреді, жад пен
// шығыс көрінеді, тіл ауыстырылады және сақталады; трасса бірінші алшақтықты белгілейді және түсіндіреді; сөнетін мысалдың раундтары
// ретімен ашылады, бос жолдың қабылданатын нұсқасы мен Parsons-тың дұрыс реті қабылданады; емтихан балмен және схемамен бағаланады,
// ең жақсы баға сақталады; Лейтнер карталары; басты бет, мәзір, футер; 360px және axe. Дұрыс жауаптар беттің өз дерегінен (#ce-data) алынады.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { blockFonts, collectErrors } = require("../support/helpers");

const ROOT = path.resolve(__dirname, "../..");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const IDS = Array.from({ length: 20 }, (_, i) => `c${String(i + 1).padStart(2, "0")}`);
const PAGES = ["index", ...IDS].map((x) => `academy/codeexam/${x}.html`);
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const dataOf = (f) => JSON.parse(read(f).match(/<script type="application\/json" id="ce-data">([\s\S]*?)<\/script>/)[1].replace(/<\\\//g, "</"));
const store = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("ao17:codeexam") || "{}"));

test.beforeEach(async ({ context }) => { await blockFonts(context); });

test("екі модуль: 20 бет, бес бекет (емтиханда үшеу), ағылшынша мақала, дерек пен компилятор есебі, сілтемелер", () => {
  const rep = JSON.parse(read("docs/codeexam-verify.json"));
  expect(rep.fail).toBe(0);
  expect(rep.programs).toBeGreaterThan(100);
  expect(rep.runs).toBe(rep.programs * 2);
  let questions = 0, cards = 0;
  for (const f of PAGES) {
    const html = read(f), main = html.slice(html.indexOf("<article"), html.indexOf("</article>"));
    expect(html, f).not.toMatch(/INSIDE TECH|Ұстаз/);
    expect(main, f).toMatch(/^<article class="content ce" id="main" lang="en"/);
    for (const [, h] of main.matchAll(/href="([^"]+)"/g)) {
      if (h.startsWith("#")) { expect(main.includes(`id="${h.slice(1)}"`), `${f} ${h}`).toBe(true); continue; }
      expect(fs.existsSync(path.join(ROOT, path.dirname(f), h.split("#")[0].split("?")[0])), `${f} ${h}`).toBe(true);
    }
    const d = dataOf(f);
    if (f.endsWith("index.html")) { expect(d.home).toBe(true); expect(d.lessons.map((x) => x.id)).toEqual(IDS); continue; }
    const exam = d.kind === "exam";
    const st = exam ? ["rule", "exam", "recall"] : ["rule", "trace", "fade", "exam", "recall"];
    expect([...main.matchAll(/data-ce-st="([a-z]+)"/g)].map((m) => m[1]), f).toEqual(st);
    for (const id of st) expect(main, `${f} #${id}`).toContain(`id="${id}"`);
    if (!exam) {
      expect(d.exam.map((q) => q.type), f).toEqual(["output", "bug", "fill"]);
      for (const lang of ["cpp", "java"]) {
        expect(d.machine.steps[lang].length, f).toBeGreaterThan(2);
        expect(d.machine.code[lang].length, f).toBe(d.machine.code.cpp.length);   // бір жол - бір нұсқау, екі тілде де
        expect(d.trace.steps[lang].at(-1).out, f).toBe(d.trace.out[lang]);
        expect(d.parsons.ok.length, f).toBeGreaterThanOrEqual(1);
        expect(d.parsons.ok.map((o) => o.join()), f).not.toContain(d.parsons.start.join());   // бастапқы рет дұрыс емес
      }
      expect(d.machine.code.java.join("\n"), f).toContain("System.out");
      expect(d.machine.code.cpp.join("\n"), f).toContain("cout");
      if (d.n > 10) {   // 2-модуль: массив C++-та vector, Java-да T[]
        expect(d.machine.code.cpp.join("\n"), f).toMatch(/vector<(int|double|bool|string)>/);
        expect(d.machine.code.java.join("\n"), f).toMatch(/(int|double|boolean|String)\[\]/);
        expect(d.machine.code.java.join("\n"), f).not.toContain("vector<");
      }
    } else expect(d.exam.length).toBe(6);
    questions += d.exam.length;
    cards += d.cards.length;
  }
  const home = read("academy/codeexam/index.html");
  expect(home).toContain(`<dt>exam questions</dt><dd>${questions}</dd>`);
  expect(home).toContain(`<dt>recall cards</dt><dd>${cards}</dd>`);
  expect(home).toContain(`<dt>programs checked</dt><dd>${rep.programs}</dd>`);
  expect(read("academy/codeexam/c03.html")).toContain(`"java":"10.0\\ntrue\\n"`);   // C++ мен Java шығысы әр түрлі жерде екеуі де көрсетіледі
});

test("машина: қадам, артқа, соңына дейін; жад қорабы мен шығыс таспасы; ереже бекеті белгіленеді; тіл ауыстыру сақталады", async ({ page }) => {
  const errors = collectErrors(page);
  const d = dataOf("academy/codeexam/c02.html");
  const n = d.machine.steps.cpp.length;
  await page.goto("academy/codeexam/c02.html");
  const m = page.locator("[data-ce-machine]");
  await expect(m.locator(".ce-pos")).toHaveText(`Step 0 of ${n}`);
  await expect(m.locator(".ce-note")).toHaveText("Press Step to run the first line.");
  await expect(m.locator('[data-m="back"]')).toBeDisabled();
  await m.getByRole("button", { name: "Step", exact: true }).click();
  await expect(m.locator(".ce-pos")).toHaveText(`Step 1 of ${n}`);
  const s0 = d.machine.steps.cpp[0];
  await expect(m.locator(".ce-box")).toHaveCount(s0.vars.length);
  await expect(m.locator(".ce-box.is-ch .ce-bn")).toHaveText(s0.ch);
  await expect(m.locator(".ce-box.is-ch .ce-bv")).toHaveText(s0.vars[0][2]);
  await expect(m.locator("li.is-cur")).toHaveAttribute("data-ln", String(s0.ln));
  await expect(m.locator(".ce-note")).toHaveText(`Line ${s0.ln + 1}: ${s0.note}`);
  await m.getByRole("button", { name: "Back" }).click();
  await expect(m.locator(".ce-pos")).toHaveText(`Step 0 of ${n}`);
  await expect(page.locator('[data-ce-ss="rule"]')).toHaveText("");
  await m.getByRole("button", { name: "Run to end" }).click();
  await expect(m.locator(".ce-pos")).toHaveText(`Step ${n} of ${n}`);
  await expect(m.locator(".ce-tape pre")).toHaveText(d.machine.out.cpp);
  await expect(m.locator('[data-m="step"]')).toBeDisabled();
  await expect(page.locator('[data-ce-ss="rule"]')).toHaveText("✓");
  expect((await store(page)).lessons.c02.rule).toBe(1);
  // тіл: Java коды, қадам саны сақталады; қайта жүктегенде де Java
  await page.locator('.ce-head [data-ce-lang="java"]').click();
  await expect(page.locator('.ce-head [data-ce-lang="java"]')).toHaveAttribute("aria-pressed", "true");
  await expect(m.locator(".ce-code")).toContainText("System.out.println");
  await expect(page.locator("[data-ce-trace] .ce-code")).toContainText("System.out");
  await page.reload();
  await expect(page.locator('.ce-head [data-ce-lang="java"]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("[data-ce-exam] .ce-q").first()).toContainText("System.out");
  expect((await store(page)).lang).toBe("java");
  expect(errors).toEqual([]);
});

test("трасса: бірінші алшақтық белгіленіп, машинаның түсіндірмесі шығады; дұрыс кесте мен шығыс бекетті аяқтайды; Java шығысы бөлек", async ({ page }) => {
  const errors = collectErrors(page);
  const d = dataOf("academy/codeexam/c08.html");
  const steps = d.trace.steps.cpp;
  await page.goto("academy/codeexam/c08.html");
  const t = page.locator("[data-ce-trace]");
  const inputs = t.locator("input[data-tr]");
  const asked = steps.map((s, i) => [s, i]).filter(([s]) => s.ans !== null);
  await expect(inputs).toHaveCount(asked.length);
  await expect(t.locator("td.ce-tr-info")).toHaveText(steps.filter((s) => s.ans === null).map((s) => s.k === "else" ? "else block runs" : "box made, no value yet"));
  // 1-3 қадам дұрыс, 4-қадам қате
  for (const [s, i] of asked.slice(0, 3)) await t.locator(`#tr-${i}`).fill(s.ans);
  const [bad, bi] = asked[3];
  await t.locator(`#tr-${bi}`).fill("2");
  await t.getByRole("button", { name: "Check" }).click();
  await expect(t.locator("tr.is-first")).toHaveAttribute("data-row", String(bi));
  await expect(t.locator(".ce-why")).toContainText("Your model split from the machine here.");
  await expect(t.locator(".ce-why")).toContainText(bad.note);
  await expect(t.locator("[data-tr-fb]")).toContainText(`Rows correct: 3 / ${asked.length}. Output: not yet. First split: step ${bi + 1} (line ${bad.ln + 1}).`);
  // бос жолдар қызыл емес, бірақ дұрыс саналмайды
  await expect(t.locator("tr.is-no")).toHaveCount(1);
  // барлығы дұрыс: true орнына 1 те, бос орын да қабылданады
  for (const [s, i] of asked) await t.locator(`#tr-${i}`).fill(s.ans === "true" ? " 1 " : s.ans);
  await t.locator("[data-tr-out]").fill(d.trace.out.cpp.trimEnd() + "   \n\n");
  await t.getByRole("button", { name: "Check" }).click();
  await expect(t.locator("[data-tr-fb]")).toContainText("Trace complete ✓");
  await expect(t.locator(".ce-why")).toHaveCount(0);
  await expect(page.locator('[data-ce-ss="trace"]')).toHaveText("✓");
  expect((await store(page)).lessons.c08.trace).toBe(1);
  // c06: C++ шығысы Java-да дұрыс емес (2 мен 2.0); «машинаның жауабы» бекетті аяқтамайды
  const d6 = dataOf("academy/codeexam/c06.html");
  await page.goto("academy/codeexam/c06.html");
  await page.locator('.ce-head [data-ce-lang="java"]').click();
  const t6 = page.locator("[data-ce-trace]");
  await t6.getByRole("button", { name: "Show the machine's answers" }).click();
  await expect(t6.locator("[data-tr-out]")).toHaveValue(d6.trace.out.java);
  await expect(t6.locator("[data-tr-fb]")).toContainText("Output: correct");
  expect((await store(page)).lessons.c06.trace).toBe("seen");
  await t6.locator("[data-tr-out]").fill(d6.trace.out.cpp);
  await t6.getByRole("button", { name: "Check" }).click();
  await expect(t6.locator("[data-tr-fb]")).toContainText("Output: not yet");
  expect(errors).toEqual([]);
});

test("сөнетін мысал: раундтар ретімен ашылады; бос жолдың нұсқалары (бос орынсыз да) қабылданады; Parsons батырмалармен ретке келтіріледі", async ({ page }) => {
  const errors = collectErrors(page);
  const d = dataOf("academy/codeexam/c01.html");
  await page.goto("academy/codeexam/c01.html");
  const f = page.locator("[data-ce-fade]");
  const rounds = f.locator(".ce-round");
  await expect(rounds.nth(1)).toHaveClass(/is-locked/);
  await expect(rounds.nth(1).locator(".ce-lockmsg")).toHaveText("Finish the round above to open this one.");
  await expect(rounds.nth(1).locator("[data-hole]").first()).toBeHidden();
  await expect(rounds.nth(0).locator(".ce-wk-n li")).toHaveCount(Object.keys(d.worked.explain).length);
  await f.getByRole("button", { name: "I have read it: next round" }).click();
  await expect(rounds.nth(1)).not.toHaveClass(/is-locked/);
  await expect(rounds.nth(2)).toHaveClass(/is-locked/);
  const r2 = rounds.nth(1);
  // қате: жауапты қолмен жазу (Almaty жоқ) және println орнына print
  await r2.locator('[data-hole="1"]').fill('cout << "Almaty";');
  await r2.locator('[data-hole="3"]').fill("cout<<2027<<endl;");
  await r2.getByRole("button", { name: "Check" }).click();
  await expect(r2.locator("[data-r2-fb]")).toContainText("Not accepted yet: line 2.");
  await expect(r2.locator("li.is-no")).toHaveCount(1);
  await r2.locator('[data-hole="1"]').fill('  cout   <<   "Almaty"   << endl  ');
  await r2.locator('[data-hole="3"]').fill('cout << "2027" << endl;');
  await r2.getByRole("button", { name: "Check" }).click();
  await expect(r2.locator("[data-r2-fb]")).toContainText("Both lines are accepted ✓");
  await expect(rounds.nth(2)).not.toHaveClass(/is-locked/);
  const r3 = rounds.nth(2);
  await r3.getByRole("button", { name: "Check order" }).click();
  await expect(r3.locator("li.is-no")).toHaveCount(1);
  await expect(r3.locator("[data-r3-fb]")).toContainText("The marked line cannot come here yet");
  // мақсатты рет: ok[0]; әр элементті «жоғары» батырмасымен орнына жылжытамыз
  const target = d.parsons.ok[0];
  for (let pos = 0; pos < target.length; pos++) {
    const cur = await r3.locator("li[data-ix]").evaluateAll((xs) => xs.map((x) => +x.dataset.ix));
    for (let j = cur.indexOf(target[pos]); j > pos; j--) await r3.locator(`li[data-ix="${target[pos]}"] [data-mv="up"]`).click();
  }
  await r3.getByRole("button", { name: "Check order" }).click();
  await expect(r3.locator("[data-r3-fb]")).toContainText("The machine runs this order and prints the expected result ✓");
  await expect(page.locator('[data-ce-ss="fade"]')).toHaveText("✓");
  const s = (await store(page)).lessons.c01.fade;
  expect([s.r1, s.r2, s.r3]).toEqual([1, 1, 1]);
  expect(s.order).toEqual(target);
  // Java тілінде бос жол Java нұсқауымен тексеріледі
  await page.locator('.ce-head [data-ce-lang="java"]').click();
  const j2 = page.locator("[data-ce-fade] .ce-round").nth(1);
  await j2.locator('[data-hole="1"]').fill('cout << "Almaty" << endl;');
  await j2.locator('[data-hole="3"]').fill("System.out.println(2027);");
  await j2.getByRole("button", { name: "Check" }).click();
  await expect(j2.locator("[data-r2-fb]")).toContainText("Not accepted yet: line 2. Write a full Java statement");
  expect(errors).toEqual([]);
});

test("емтихан: бос қағаз 0, дұрыс жауаптар толық балл; «қатені тап» жол 1 + түзету; схема шығады; ең жақсы баға сақталады", async ({ page }) => {
  const errors = collectErrors(page);
  const d = dataOf("academy/codeexam/c05.html");
  const max = d.exam.reduce((a, q) => a + q.marks, 0);
  await page.goto("academy/codeexam/c05.html");
  const e = page.locator("[data-ce-exam]");
  await expect(e.locator(".ce-q")).toHaveCount(3);
  await e.getByRole("button", { name: "Hand in" }).click();
  await expect(e.locator("[data-total]")).toContainText(`Score: 0 / ${max} (0%). Pass mark is ${Math.ceil(max * 0.6)}.`);
  await expect(e.locator(".ce-scheme")).toHaveCount(3);
  await expect(e.locator(".ce-scheme").nth(1)).toContainText(d.exam[1].scheme);
  await expect(e.locator("textarea").first()).toBeDisabled();
  await e.getByRole("button", { name: "Sit again" }).click();
  // жартылай: «қатені тап»-та тек жол
  const qs = e.locator(".ce-q");
  const [q1, q2, q3] = d.exam;
  await qs.nth(0).locator("textarea").fill(q1.out.cpp);
  await qs.nth(1).locator(`input[name="q1-l"][value="${q2.bug}"]`).check();
  await qs.nth(1).locator(`input[name="q1-f"][value="${(q2.fix + 1) % 3}"]`).check();
  await qs.nth(2).locator("[data-hole]").fill(q3.code.cpp[q3.hole].trim());
  await e.getByRole("button", { name: "Hand in" }).click();
  await expect(qs.nth(1)).toHaveClass(/is-part/);
  await expect(qs.nth(1).locator(".ce-qs-m")).toHaveText(`1 / ${q2.marks}`);
  await expect(e.locator("[data-total]")).toContainText(`Score: ${max - q2.marks + 1} / ${max}`);
  await e.getByRole("button", { name: "Sit again" }).click();
  await expect(e.locator(".ce-best")).toContainText(`Best mark so far: ${max - q2.marks + 1} / ${max}`);
  await qs.nth(0).locator("textarea").fill(q1.out.cpp);
  await qs.nth(1).locator(`input[name="q1-l"][value="${q2.bug}"]`).check();
  await qs.nth(1).locator(`input[name="q1-f"][value="${q2.fix}"]`).check();
  await qs.nth(2).locator("[data-hole]").fill(q3.code.cpp[q3.hole].trim().replace(/\s*([=+*/()-])\s*/g, "$1"));   // «int century=year/100+1»: операторлардың маңындағы бос орын маңызды емес
  await e.getByRole("button", { name: "Hand in" }).click();
  await expect(e.locator("[data-total]")).toContainText(`Score: ${max} / ${max} (100%). Pass ✓`);
  await expect(page.locator('[data-ce-ss="exam"]')).toHaveText("✓");
  // нашар нәтиже ең жақсы бағаны түсірмейді
  await e.getByRole("button", { name: "Sit again" }).click();
  await e.getByRole("button", { name: "Hand in" }).click();
  expect((await store(page)).lessons.c05.exam).toMatchObject({ best: max, max, last: 0 });
  // модуль емтиханы: 6 сұрақ, сағат
  await page.goto("academy/codeexam/c10.html");
  await expect(page.locator("[data-ce-exam] .ce-q")).toHaveCount(6);
  await expect(page.locator("[data-ce-ss=rule]")).toHaveText("✓");
  await page.getByRole("button", { name: "Start the clock" }).click();
  await expect(page.locator("[data-clock-t]")).toContainText("of 30:00");
  expect(errors).toEqual([]);
});

test("қайталау карталары: жаңа карта, «білдім» → 1-қорап ертең; бекет аяқталады; басты бетте мерзімі келгені, күйлер және жалғастыру", async ({ page }) => {
  const errors = collectErrors(page);
  const d = dataOf("academy/codeexam/c01.html");
  await page.goto("academy/codeexam/c01.html");
  const r = page.locator("#recall [data-ce-recall]");
  await expect(r.locator(".ce-card-k")).toContainText(`New card · lesson 1 · ${d.cards.length} left`);
  await expect(r.locator(".ce-card-q")).toHaveText(d.cards[0].q);
  await expect(r.locator(".ce-card-a")).toBeHidden();
  await r.getByRole("button", { name: "Show answer" }).click();
  await expect(r.locator(".ce-card-a")).toHaveText(d.cards[0].a);
  await r.getByRole("button", { name: "I knew it" }).click();
  await r.getByRole("button", { name: "Show answer" }).click();
  await r.getByRole("button", { name: "Not yet" }).click();
  await r.getByRole("button", { name: "Show answer" }).click();
  await r.getByRole("button", { name: "I knew it" }).click();
  await expect(r).toContainText("Nothing due right now. Next card due on");
  await expect(page.locator('[data-ce-ss="recall"]')).toHaveText("✓");
  const s = await store(page);
  const tomorrow = await page.evaluate(() => { const x = new Date(); x.setDate(x.getDate() + 1); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); });
  expect(s.cards["c01-1"]).toEqual({ box: 1, due: tomorrow });
  expect(s.cards["c01-2"]).toEqual({ box: 1, due: tomorrow });
  // басты бет: бүгін ештеңе жоқ; 1-сабақ 1/5; жалғастыру сілтемесі
  await page.goto("academy/codeexam/index.html");
  await expect(page.locator("[data-ce-due]")).toHaveText("0");
  await expect(page.locator('[data-ce-lp="c01"]')).toHaveText("1 of 5 stations");
  await expect(page.locator('[data-ce-lp="c02"]')).toHaveText("Not started");
  await expect(page.locator("[data-ce-continue]")).toHaveText("Continue: lesson 1");
  await expect(page.locator("[data-ce-continue]")).toHaveAttribute("href", "c01.html");
  // мерзімі өткен карта басты бетте қайталанады
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem("ao17:codeexam")); s.cards["c01-2"].due = "2000-01-01"; localStorage.setItem("ao17:codeexam", JSON.stringify(s)); });
  await page.reload();
  await expect(page.locator("[data-ce-due]")).toHaveText("1");
  const h = page.locator("#recall [data-ce-recall]");
  await expect(h.locator(".ce-card-k")).toContainText("Review · box 1 · lesson 1 · 1 left");
  await h.getByRole("button", { name: "Show answer" }).click();
  await h.getByRole("button", { name: "I knew it" }).click();
  await expect(page.locator("[data-ce-due]")).toHaveText("0");
  expect((await store(page)).cards["c01-2"].box).toBe(2);
  // прогресті өшіру (растау терезесін collectErrors қабылдайды)
  await page.getByRole("button", { name: "Delete my progress" }).click();
  await expect(page.locator('[data-ce-lp="c01"]')).toHaveText("Not started");
  expect(await page.evaluate(() => localStorage.getItem("ao17:codeexam"))).toBeNull();
  expect(errors).toEqual([]);
});

test("басты бет: #intl-academies картасы, мәзір, футер; академия беттерінде «Көшіру» батырмасы жоқ", async ({ page }) => {
  await page.goto("platform.html");
  const card = page.locator('#intl-academies a#codeexam-academy[data-skill="codeexam"]');
  await expect(card).toHaveAttribute("href", "academy/codeexam/index.html");
  await expect(card.locator(".ac-name")).toHaveText("Code Exam Academy");
  await expect(card.locator(".ac-facts")).toContainText("20 сабақ");
  await expect(page.locator("#intl-academies .ac-tech-h")).toHaveText("Ағылшын тіліндегі академия");
  await expect(page.locator('footer a[href="academy/codeexam/index.html"]')).toHaveText("Code Exam Academy (English)");
  await page.click(".course-pill");
  await expect(page.locator('.course-menu .cm-ac[href$="academy/codeexam/index.html"]')).toContainText("Code Exam Academy");
  await page.goto("academy/codeexam/c03.html");
  await expect(page.locator(".ac-crumb a").first()).toHaveAttribute("href", "../../academies.html?g=uni");
  await expect(page.locator(".ac-crumb a").first()).toHaveText("Академиялар");
  await expect(page.locator(".ce .copy-btn")).toHaveCount(0);
  await expect(page.locator(".ce-full")).toHaveCount(0);
  await page.goto("academy/codeexam/c01.html");
  await expect(page.locator(".ce-full pre")).toHaveCount(2);
  await expect(page.locator(".ce-full")).toContainText("public class Main");
  await page.goto("academy/codeexam/c11.html");   // 2-модульдің толық бағдарламасы: C++-та #include <vector>
  await expect(page.locator(".ce-full pre").first()).toContainText("#include <vector>");
  await expect(page.locator(".ce-full pre").first()).toContainText("vector<int> marks = {70, 85, 62};");
  await expect(page.locator(".ce-full pre").nth(1)).toContainText("int[] marks = {70, 85, 62};");
  await expect(page.locator(".ce-kicker")).toHaveText("Module 2 · Rows of boxes · Lesson 11");
  await page.goto("academy/codeexam/index.html");
  await expect(page.locator("#h-map1")).toHaveText("Module 1 · The Machine");
  await expect(page.locator("#h-map2")).toHaveText("Module 2 · Rows of boxes");
  await expect(page.locator('[data-ce-row^="c"]')).toHaveCount(20);
});

test("2-модуль: массив жадта нөмірлі қораптар, өзгерген қорап жанады; трассада массивтің мәні; for-each-тің соңы; Java-да int[]", async ({ page }) => {
  const errors = collectErrors(page);
  const d = dataOf("academy/codeexam/c18.html");
  await page.goto("academy/codeexam/c18.html");
  const m = page.locator("[data-ce-machine]");
  await m.getByRole("button", { name: "Step", exact: true }).click();
  const arr = m.locator(".ce-arr");
  await expect(arr.locator(".ce-bt")).toHaveText("vector<int>");
  await expect(arr.locator(".ce-cv")).toHaveText(["1", "2", "3", "4", "5"]);
  await expect(arr.locator(".ce-ci")).toHaveText(["0", "1", "2", "3", "4"]);
  await expect(arr).toHaveClass(/is-ch/);
  // 6-қадам: a[left] = a[right] → тек 0-қорап өзгереді және жанады
  const i = d.machine.steps.cpp.findIndex((s) => s.ch === "a[0]");
  for (let k = 1; k <= i; k++) await m.getByRole("button", { name: "Step", exact: true }).click();
  await expect(arr.locator(".ce-cell.is-ch .ce-ci")).toHaveText("0");
  await expect(arr.locator(".ce-cell.is-ch .ce-cv")).toHaveText("5");
  await expect(m.locator(".ce-note")).toContainText("the box at index 0 changes from 1 to 5");
  await m.getByRole("button", { name: "Run to end" }).click();
  await expect(m.locator(".ce-tape pre")).toHaveText(d.machine.out.cpp);
  await page.locator('.ce-head [data-ce-lang="java"]').click();
  await expect(m.locator(".ce-arr .ce-bt")).toHaveText("int[]");
  await expect(m.locator(".ce-code")).toContainText("a.length - 1");
  // трасса: массивтің мәні {..}, [..] не жақшасыз жазылса да қабылданады; бір сан қате болса - бірінші алшақтық
  await page.goto("academy/codeexam/c11.html");
  const t = page.locator("[data-ce-trace]");
  await expect(t.locator("td.ce-tr-ask").first()).toHaveText("all values of a, like {1, 2}");
  for (const [v, ok] of [["{4, 7, 1, 9}", true], ["[4,7,1,9]", true], ["4, 7, 1, 9", true], ["{4, 7, 1, 8}", false], ["{4, 7, 1}", false]]) {
    await t.locator("#tr-0").fill(v);
    await t.getByRole("button", { name: "Check" }).click();
    await expect(t.locator('tr[data-row="0"]'), v).toHaveClass(ok ? /is-ok/ : /is-no/);
  }
  // for-each: әр айналымда x-тің көшірмесі, соңында «no boxes left» жолы
  const d19 = dataOf("academy/codeexam/c19.html");
  await page.goto("academy/codeexam/c19.html");
  const t19 = page.locator("[data-ce-trace]");
  await expect(t19.locator("td.ce-tr-info")).toHaveText(["no boxes left: loop ends"]);
  expect(d19.trace.steps.cpp.filter((s) => s.k === "each").map((s) => s.ans)).toEqual(["1.5", "2.0", "4.5"]);
  expect(d19.trace.out).toEqual({ cpp: "1 8\n", java: "1 8.0\n" });
  expect(errors).toEqual([]);
});

test("360px: академия мен сабақтар көлденең жылжымайды; axe таза (жарық және қараңғы тақырып)", async ({ browser }) => {
  // екі тақырып × барлық сабақ + axe: CI-да 1,1-1,5 минут, әдепкі 90 с жетпейді (тексерістер өзгермейді)
  test.slow();
  for (const scheme of ["light", "dark"]) {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, reducedMotion: "reduce", colorScheme: scheme });
    await blockFonts(ctx);
    const page = await ctx.newPage();
    for (const u of PAGES) {
      await page.goto(u);
      if (!u.endsWith("index.html") && dataOf(u).kind !== "exam") {
        await page.locator("[data-ce-machine]").getByRole("button", { name: "Step", exact: true }).click();
        await page.locator("[data-ce-machine]").getByRole("button", { name: "Step", exact: true }).click();
        await page.locator("[data-ce-trace]").getByRole("button", { name: "Check" }).click();
        await page.locator("[data-ce-fade]").getByRole("button", { name: "I have read it: next round" }).click();
      }
      if (!u.endsWith("index.html")) await page.locator("[data-ce-exam]").getByRole("button", { name: "Hand in" }).click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${scheme} ${u}`).toBe(true);
      await page.addScriptTag({ content: AXE });
      const v = await page.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
        .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
      expect(v, `${scheme} ${u}`).toEqual([]);
    }
    await ctx.close();
  }
});
