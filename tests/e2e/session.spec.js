// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// AO17 Сессия академиясы (tools/academy/session.py, assets/js/session.js, math-course.js appSession). Тексереміз: жоспарлаушы (қосу,
// қалған күн, бүгінгі жоспар, алып тастау), баға калькуляторы, бағдарламалау рубежкасы (сұрақ саны, Exam Lab сілтемесі, бос жауапқа
// ескерту, дұрыс жауаптар - 100 балл және A), математика рубежкасы (сұрақтар, бос тапсыру - F, әлсіз тақырыптар), басты бет картасы, 360px.
const { test, expect } = require("@playwright/test");
const { blockFonts, collectErrors } = require("../support/helpers");
const B = "academy/session/";

async function open(page, rel) {
  await blockFonts(page.context());
  await page.goto(B + rel);
}
const isoIn = (days) => { const d = new Date(); d.setDate(d.getDate() + days); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

test("жоспарлаушы: бақылау қосылады, қалған күн мен бүгінгі жоспар шығады, алып тасталады", async ({ page }) => {
  const errors = collectErrors(page);
  await open(page, "index.html");
  await expect(page.locator("h1")).toHaveText("Сессия академиясы");
  await expect(page.locator("[data-ss-exams] .ss-empty")).toBeVisible();
  await page.selectOption("[data-ss-track]", "code");
  await page.selectOption("[data-ss-subj]", "cpp");
  await page.selectOption("[data-ss-kind]", "rk1");
  await page.fill("[data-ss-date]", isoIn(5));
  await page.click("[data-ss-form] button[type=submit]");
  const card = page.locator('[data-ss-exam="code:cpp:rk1"]');
  await expect(card).toContainText("5 күн қалды");
  await expect(card.locator("a.btn")).toHaveAttribute("href", "code.html?lang=cpp&k=rk1");
  await expect(page.locator("[data-ss-today] h3")).toContainText("Бүгінгі жоспар");
  await expect(page.locator("[data-ss-today] .ss-plan li")).toHaveCount(1);   // 1-рубежка: 4 апта, 4 оқу күні - күніне бір тақырып
  await page.reload();
  await expect(card).toBeVisible();   // localStorage-та сақталды
  await card.locator(".ss-x").click();
  await expect(page.locator("[data-ss-exams] .ss-empty")).toBeVisible();
  expect(errors).toEqual([]);
});

test("калькулятор: рейтинг, допуск және әр бағаға керек емтихан балы", async ({ page }) => {
  await open(page, "index.html");
  await page.fill("#ss-r1", "70");
  await page.fill("#ss-r2", "80");
  const out = page.locator("[data-ss-calc]");
  await expect(out.locator(".ss-ord b")).toHaveText("75");
  await expect(out).toContainText("допуск бар");
  await page.fill("#ss-r1", "30");
  await page.fill("#ss-r2", "40");
  await expect(out).toContainText("допуск жоқ");
});

test("бағдарламалау рубежкасы: 16 сұрақ, Exam Lab сілтемесі, бос жауапқа ескерту, дұрыс жауаптар - 100 балл", async ({ page }) => {
  const errors = collectErrors(page);
  await open(page, "code.html?lang=java&k=rk2");
  await expect(page.locator("[data-ss-info]")).toContainText("Java");
  await expect(page.locator("[data-ss-xl]")).toHaveAttribute("href", /academy\/examlab\/exam\.html\?lang=java&type=endterm$/);
  await page.click("[data-ss-start]");
  await expect(page.locator(".ss-q")).toHaveCount(16);
  await page.click("[data-ss-submit]");
  await expect(page.locator(".ss-res .ss-fail")).toContainText("16 сұраққа жауап берілмеген");
  // «Мына код не шығарады?» сұрақтарында код үзіндісі көрінеді
  const withCode = await page.evaluate(() => window.CS50KZ_QUIZ.filter((x) => x.u.indexOf("java/lectures/week-") === 0 && x.k && +x.u.match(/week-(\d+)/)[1] >= 4).length);
  expect(withCode).toBeGreaterThan(0);
  // Әр сұрақтың дұрыс нұсқасын банктен табамыз: сұрақ, код және нұсқалар бойынша (бір мәтінді сұрақтар бар)
  const missed = await page.evaluate(() => {
    const txt = (html) => { const d = document.createElement("div"); d.innerHTML = html || ""; return d.textContent.trim(); };
    const sig = (q, k, o) => [q, k, o.slice().sort().join("|")].join("#");
    const bank = window.CS50KZ_QUIZ.filter((x) => x.u.indexOf("java/lectures/") === 0);
    let n = 0;
    document.querySelectorAll(".ss-q").forEach((card) => {
      const code = card.querySelector(".ss-code");
      const s = sig(card.querySelector(".ss-qt").textContent.trim(), code ? code.textContent.trim() : "", [...card.querySelectorAll(".ss-opts label span")].map((e) => e.textContent.trim()));
      const x = bank.find((y) => sig(txt(y.q), txt(y.k), y.o.map(txt)) === s);
      if (!x) { n++; return; }
      card.querySelector(`input[value="${x.a}"]`).click();
    });
    return n;
  });
  expect(missed).toBe(0);
  await page.click("[data-ss-submit]");
  await expect(page.locator("[data-ss-score]")).toHaveText("100");
  await expect(page.locator("[data-ss-letter]")).toHaveText("A");
  await expect(page.locator("[data-ss-hist]")).toContainText("Сынақ саны: 1");
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("ao17:session")));
  expect(saved.res["code:java:rk2"][0].p).toBe(100);
  expect(errors).toEqual([]);
});

test("математика рубежкасы: сұрақтар құралады, бос тапсыру - F, әлсіз тақырыптар басты бетте", async ({ page }) => {
  const errors = collectErrors(page);
  await open(page, "math.html?s=linalg&k=rk1");
  await expect(page.locator("[data-ss-subj]")).toHaveValue("linalg");
  await expect(page.locator("[data-ss-info] .ss-topics li")).toHaveCount(4);   // 8 сабақтың бірінші жартысы
  await page.click("[data-ss-start]");
  await expect(page.locator(".ss-run .ss-clock, .ss-bar .ss-clock")).toBeVisible();
  expect(await page.locator(".ss-run > *").count()).toBeGreaterThan(4);
  await page.click("[data-ss-submit]");
  await page.click("[data-ss-submit]");   // бос жауаптарға ескертуден кейін екінші рет
  await expect(page.locator("[data-ss-score]")).toHaveText("0");
  await expect(page.locator("[data-ss-letter]")).toHaveText("F");
  await expect(page.locator(".ss-run")).toHaveClass(/ss-done/);
  await page.goto(B + "index.html");
  await expect(page.locator("[data-ss-weak]").first()).toBeVisible();
  await page.locator("[data-ss-weak] button").first().click();
  expect(errors).toEqual([]);
});

test("басты бет картасы, мәзір мен футер; 360px-те көлденең айналдыру жоқ", async ({ page }) => {
  await blockFonts(page.context());
  // академия карталары каталогта: «Платформа туралы» оларды қайталамайды
  await page.goto("academies.html");
  const card = page.locator('#acat-uni a.acat-card[data-id="session"]');
  await expect(card).toHaveAttribute("href", "academy/session/index.html");
  await expect(card.locator(".acat-name")).toHaveText("Сессия");
  // академияның тура сілтемесі енді футерде емес, басты беттің академиялар тізімінде
  expect(await (await page.request.get("index.html")).text()).toMatch(/<a class="hw-ac" href="academy\/session\/index\.html"[^\n]*<span class="hw-an">Сессия<\/span>/);
  await page.setViewportSize({ width: 360, height: 760 });
  for (const rel of ["index.html", "code.html", "math.html"]) {
    await page.goto(B + rel);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(over, rel).toBeLessThanOrEqual(1);
  }
});
