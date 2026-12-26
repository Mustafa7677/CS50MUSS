// Робот полигоны (robot.html): нағыз Pyodide-пен оқушының Python бағдарламасы Web Worker-де орындалады,
// анимация, телеметрия, автобағалау және жұлдыздар. Эталон шешімдер: tests/academy/robot-solutions.js.
const { test, expect } = require("@playwright/test");
const { blockFonts, routePyodide, collectErrors } = require("../support/helpers");
const SOL = require("../academy/robot-solutions.js");

test.beforeEach(async ({ context }) => { await blockFonts(context); await routePyodide(context); });

async function setCode(page, code) {
  await page.locator("[data-rb-code]").fill(code);
}

test("бет ашылады: 12 миссия, полигон суреті, бірінші миссия таңдалған", async ({ page }) => {
  const errs = collectErrors(page);
  await page.goto("robot.html");
  await expect(page.locator(".rb-card")).toHaveCount(12);
  await expect(page.locator('.rb-card[aria-current="true"]')).toContainText("Алғашқы қадам");
  await expect(page.locator("[data-rb-code]")).toHaveValue(/from robot import \*/);
  const box = await page.locator("[data-rb-canvas]").boundingBox();
  expect(box.height).toBeGreaterThan(80);
  await page.click('.rb-card[data-id="m08"]');
  await expect(page.locator("[data-rb-title]")).toHaveText("Лабиринт");
  await expect(page.locator("[data-rb-seeds] button")).toHaveCount(3);
  expect(errs).toEqual([]);
});

test("Python бағдарламасы орындалады: робот жүреді, print консольге шығады, нұсқада өтеді", async ({ page }) => {
  test.setTimeout(120000);
  const errs = collectErrors(page);
  await page.goto("robot.html#m01");
  await setCode(page, "from robot import *\nprint('старт', round(distance()))\nforward(105)\nprint('мәре')\n");
  await page.click("[data-rb-run]");
  await expect(page.locator(".rb-seedres li.ok")).toHaveCount(1, { timeout: 90000 });
  await expect(page.locator("[data-rb-result]")).toContainText("барлық нұсқа");
  // уақыт сызығын соңына апарсақ, консольде екі жол да бар
  await page.locator("[data-rb-scrub]").evaluate((el) => { el.value = el.max; el.dispatchEvent(new Event("input")); });
  await expect(page.locator("[data-rb-console]")).toContainText("мәре");
  await expect(page.locator("[data-rb-console]")).toContainText("старт");
  expect(errs).toEqual([]);
});

test("қате бағдарлама: қазақша түсіндірме және жол нөмірі", async ({ page }) => {
  test.setTimeout(120000);
  await page.goto("robot.html#m01");
  await setCode(page, "from robot import *\n\nfoward(100)\n");
  await page.click("[data-rb-run]");
  await expect(page.locator(".rb-bad").first()).toContainText("3-жол", { timeout: 90000 });
  await expect(page.locator(".rb-bad").first()).toContainText("forward");
});

test("шексіз Python циклі бетті қатырмайды: worker тоқтатылады", async ({ page }) => {
  test.setTimeout(150000);
  await page.goto("robot.html#m01");
  await setCode(page, "from robot import *\nwhile True:\n    pass\n");
  await page.click("[data-rb-run]");
  await expect(page.locator(".rb-bad")).toContainText("шексіз цикл", { timeout: 120000 });
  await expect(page.locator("[data-rb-run]")).toBeEnabled();
});

test("барлық 12 миссияның эталон шешімі нағыз Python-да барлық нұсқада өтеді, жұлдыз сақталады", async ({ page }) => {
  test.setTimeout(400000);
  await page.goto("robot.html");
  for (const id of Object.keys(SOL)) {
    await page.click(`.rb-card[data-id="${id}"]`);
    await setCode(page, SOL[id]);
    await page.click("[data-rb-check]");
    await expect(page.locator(".rb-win"), id).toBeVisible({ timeout: 120000 });
    await expect(page.locator(".rb-seedres li.bad"), id).toHaveCount(0);
  }
  const stars = await page.evaluate(() => JSON.parse(localStorage.getItem("ao17:robot:v1")).stars);
  expect(Object.keys(stars).length).toBe(12);
  await page.reload();
  await expect(page.locator(".rb-card.done")).toHaveCount(12);
});
