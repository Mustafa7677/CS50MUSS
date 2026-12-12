// © 2026 AO17 командасы. All Rights Reserved.
// Misconception Engine (assets/js/ao-miscon.js) браузерде: математика есебінде қате түсінік танылады, түсіндірме, тексеру сұрағы,
// қайталау сабағы, «Қателер дәптері»; Build a Bank кезеңінде шексіз цикл танылады. Ережелердің өзі: tests/academy/miscon.test.js.
const { test, expect } = require("@playwright/test");
const { blockFonts, collectErrors } = require("../support/helpers");

test("математика: 1/2 + 1/3 = 2/5 - «алым+алым» карточкасы, растау сұрағы, дәптерге жазу, дұрыс жауапта жоғалады", async ({ page }) => {
  const errors = collectErrors(page);
  await blockFonts(page.context());
  await page.goto("math/lectures/week-158.html");
  await page.waitForFunction(() => window.CS50KZ_MATH && window.CS50KZ_MATH.ready);
  const b = page.locator('.math-ex[data-id="m25-5-num5"]');
  const inp = b.locator(".mx-input").first();
  await inp.fill("2/5");
  await b.locator(".mx-check").click();
  const card = b.locator(".mc-card");
  await expect(card).toBeVisible();
  await expect(card).toHaveAttribute("data-miscon", "frac-add-across");
  await expect(card).toContainText("1/2 + 1/3 → (1 + 1)/(2 + 3)");
  await expect(card.locator(".mc-l a")).toHaveAttribute("href", /math\/lectures\/week-158\.html#mistakes$/);
  await card.getByRole("button", { name: "2/4" }).click();
  await expect(card.locator(".mc-res")).toContainText("Иә, дәл осы қате түсінік");
  await expect(card.locator(".mc-res")).toContainText("«Қателер дәптеріне» жазылды");
  const nb = await page.evaluate(() => JSON.parse(localStorage.getItem("ao17:tutor:v1")).mistakes);
  expect(nb[0].error).toBe("frac-add-across");
  // дұрыс жауап: карточка алынады
  await inp.fill("5/6");
  await b.locator(".mx-check").click();
  await expect(b.locator(".mc-card")).toHaveCount(0);
  // кездейсоқ қате жауапқа карточка шықпайды
  await inp.fill("1");
  await b.locator(".mx-check").click();
  await expect(b.locator(".mx-fb").first()).toContainText("Қате");
  await page.waitForTimeout(300);
  await expect(b.locator(".mc-card")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("дәптер: расталған қате «Менің оқуым» бетінде сабақ сілтемесімен көрінеді", async ({ page }) => {
  await page.goto("academy/study.html");
  await page.evaluate(() => {
    localStorage.setItem("ao17:tutor:v1", JSON.stringify({ v: 1, skills: {}, review: {}, log: [], mistakes: [
      { skill: "miscon.sqrt-sum", item: "√(9+16)", error: "sqrt-sum", note: "Түбір қосындыға бөлінбейді.", title: "Қосындының түбірін әр қосылғыштан бөлек алу", url: location.origin + "/math/lectures/week-161.html#mistakes", t: Date.now() }
    ] }));
  });
  await page.reload();
  const li = page.locator("#st-notebook li").first();
  await expect(li).toContainText("Қосындының түбірін әр қосылғыштан бөлек алу");
  await expect(li.locator("a")).toHaveAttribute("href", /week-161\.html#mistakes$/);
  await expect(li).toContainText("sqrt-sum");
});

test("Build a Bank: шексіз цикл - «Шексіз цикл» карточкасы және C++ сабағы", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("academy/bank/s1.html");
  await page.waitForFunction(() => !!window.AO17Miscon);
  await page.locator("[data-bk-src]").fill("#include <iostream>\nint main() {\n    int n = 5;\n    while (n != 0) n -= 2;\n    return 0;\n}\n");
  await page.getByRole("button", { name: "Тесттерден өткізу" }).click();
  const card = page.locator(".bnk-fail .mc-card");
  await expect(card).toBeVisible();
  await expect(card).toHaveAttribute("data-miscon", "code-infinite-loop");
  await expect(card).toContainText("Мүмкін себебі");
  await expect(card.locator(".mc-l a")).toHaveAttribute("href", /cpp\/lectures\/week-1\.html#while$/);
  await card.getByRole("button", { name: /^Жоқ/ }).click();
  await expect(card.locator(".mc-res")).toContainText("Дұрыс.");
  expect(errors).toEqual([]);
});
