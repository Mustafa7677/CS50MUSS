// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// Бағдарламалар және ерте тіркелу (programs.html, docs/BUSINESS-PLAN.md): қазір бар авторлық бағдарламалар, әзірленіп жатқан форматтар
// (баға белгіленбеген, төлем алынбайды) және сұранысты өлшейтін ерте тіркелу формасы. Тексереміз: мазмұн мен сілтемелер; форма түрі
// waitlist, бөлімі - бағдарлама, хабарда формат/тіл/баға/кім жолдары (Supabase сұранысы ұсталады, желіге шықпайды); академия саны
// басты бетпен бірдей (серіктестер, метрика); басты беттен кіру; 360px, axe.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { blockFonts, collectErrors } = require("../support/helpers");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const ROOT = path.resolve(__dirname, "../..");
const RPC = /supabase\.co\/rest\/v1\/rpc\/cs50kz_feedback_send/;
const ACADEMIES = (fs.readFileSync(path.join(ROOT, "academies.html"), "utf8").match(/<a class="acat-card"/g) || []).length;

test("бағдарламалар: қазір бар бағдарламалар, форматтар (баға жоқ), ағылшынша бөлім; сілтемелер бар бетке апарады", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("programs.html");
  await expect(page.locator("h1")).toHaveText("Нені оқисың: AO17 бағдарламалары");
  await expect(page.locator(".inv-stats b").first()).toHaveText(String(ACADEMIES));
  await expect(page.locator(".sch-grid section")).toHaveCount(13);
  await expect(page.locator(".prg-formats tbody tr")).toHaveCount(4);
  await expect(page.locator(".prg-formats")).not.toContainText("₸");   // баға жарияланбайды - ерте тіркелгендердің жауабы бойынша
  await expect(page.locator("#main")).toContainText("CC BY-NC-SA 4.0");
  await expect(page.locator('.prg-en[lang="en"] h2')).toHaveText("For international learners");
  for (const h of await page.locator("#main a[href]").evaluateAll((as) => as.map((a) => a.getAttribute("href")))) {
    if (/^https?:/.test(h)) continue;
    if (h.startsWith("#")) { await expect(page.locator(h), h).toHaveCount(1); continue; }
    const f = h.split("#")[0].split("?")[0];
    expect(fs.existsSync(path.join(ROOT, f.endsWith("/") ? f + "index.html" : f)), h).toBe(true);
  }
  expect(errors).toEqual([]);
});

test("ерте тіркелу: бос өріс тексеріледі; түрі waitlist, бөлімі - бағдарлама, хабарда таңдаулар", async ({ page }) => {
  const sent = [];
  await page.route(RPC, async (route) => { sent.push(JSON.parse(route.request().postData())); await route.fulfill({ status: 200, contentType: "application/json", body: '{"id":1}' }); });
  await page.goto("programs.html");
  const f = page.locator("#early .inv-form");
  await f.locator('button[type="submit"]').click();
  await expect(f.locator(".inv-result")).toHaveText("Атыңыз бен байланысты толтырыңыз.");
  await expect(f.locator('input[name="org"]')).toHaveAttribute("aria-invalid", "true");
  expect(sent).toHaveLength(0);
  await f.locator('input[name="org"]').fill("Айгүл");
  await f.locator('input[name="contact"]').fill("@aigul");
  await f.locator('select[name="program"]').selectOption({ label: "Global Engineer: код пен ағылшын" });
  await f.locator('select[name="format"]').selectOption({ label: "Топпен, куратормен" });
  await f.locator('select[name="lang"]').selectOption({ label: "Екі тілде" });
  await f.locator('select[name="price"]').selectOption({ label: "3 000-6 000 ₸" });
  await f.locator('select[name="who"]').selectOption({ label: "Студент" });
  await f.locator('textarea[name="note"]').fill("Бэкенд пен ағылшынша сұхбат");
  await f.locator('button[type="submit"]').click();
  await expect(f.locator(".inv-result")).toHaveText("Өтінім жіберілді. Жақын арада хабарласамыз.");
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({ p_kind: "waitlist", p_page: "programs.html", p_section: "Global Engineer: код пен ағылшын", p_quote: "Айгүл", p_student: null });
  expect(sent[0].p_message).toBe(["Байланыс: @aigul", "Бағдарлама: Global Engineer: код пен ағылшын", "Формат: Топпен, куратормен", "Тіл: Екі тілде",
    "Баға: 3 000-6 000 ₸", "Кім: Студент", "Бэкенд пен ағылшынша сұхбат"].join("\n"));
});

test("академия саны бір дерек көзінен: басты беттегі карталар саны серіктестер, метрика және бағдарламалар беттерінде бірдей; басты беттен кіру", async ({ page }) => {
  expect(ACADEMIES).toBe(35);   // 6 негізгі + 7 технология академиясы (tools/academy/academies.py) + 7 дағды академиясы: Мансап, Бизнес мектебі, Әлемдік нарық, Дизайн, Ғылыми зерттеу, Қаржылық сауаттылық, ЖИ сауаттылығы (skill_academies) + 3 кәсіби: AI және бизнес автоматтандыру, Мобильді қосымша инженериясы, QA және тестілеуді автоматтандыру (pro_academies) + 5 болашақ: World Simulator, AI Research, Robotics, Quantum, Future Systems (future_academies) + 1 ағылшын тіліндегі: Code Exam Academy (intl_cards_html) + 3 8D: Толқын мен дыбыс, SE, IS (d8_academies)
  for (const [u, sel] of [["partners.html", ".inv-stats div"], ["metrics.html", ".inv-stats div"], ["programs.html", ".inv-stats div"]]) {
    await page.goto(u);
    await expect(page.locator(sel, { hasText: "академия" }).locator("b"), u).toHaveText(String(ACADEMIES));
  }
  await page.goto("partners.html");
  await expect(page.locator("#main")).not.toContainText(/(?<!(?:он|жиырма|отыз) )(үш|төрт|бес|алты) академия/);   // «отыз төрт академия» - дұрыс сан, ал жалғыз «төрт академия» ескі сан
  await page.goto("platform.html");
  await expect(page.locator('.pl-nums b').first()).toHaveText(String(ACADEMIES));
  await expect(page.locator('.pl-links a[href="programs.html"]')).toContainText("Бағдарламалар");
  await expect(page.locator('footer a[href="programs.html"]')).toHaveText("Бағдарламалар");
});

test("hero-дағы қосымша батырма күңгірт фонда оқылады (бағдарламалар мен мектептер беті): ашық фон + ақ мәтін болмауы керек", async ({ page }) => {
  for (const u of ["programs.html", "schools.html"]) {
    await page.goto(u);
    const [bg, color] = await page.locator(".lecture-head .btn.secondary").first().evaluate((b) => [getComputedStyle(b).backgroundColor, getComputedStyle(b).color]);
    expect(color, u).toBe("rgb(255, 255, 255)");
    const a = /rgba\([^)]*,\s*([\d.]+)\)/.exec(bg);
    expect(a && Number(a[1]) < 0.5, `${u}: ${bg}`).toBe(true);   // жартылай мөлдір: астындағы күңгірт hero көрінеді
  }
});

for (const scheme of ["light", "dark"]) {
  test(`360px, ${scheme}: бағдарламалар беті көлденең жылжымайды; axe таза`, async ({ browser }) => {
    const c = await browser.newContext({ viewport: { width: 360, height: 740 }, colorScheme: scheme, reducedMotion: "reduce" });
    await blockFonts(c);
    const p = await c.newPage();
    await p.goto("programs.html");
    expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await p.addScriptTag({ content: AXE });
    const v = await p.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
      .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
    expect(v).toEqual([]);
    await c.close();
  });
}
