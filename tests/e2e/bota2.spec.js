// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды.
// AO17 «Бота 2» (bota2.html, assets/js/ao-bota2.js): функция кілтсіз (503) не жоқ болса - адал хабар, сөйлесу жасырын;
// функция дайын болса - сөйлесу ашылады, кірмеген пайдаланушыға «Кіру» сілтемесі; 360px; axe таза. Сыртқы сұрау жоқ (route).
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const { blockFonts, collectErrors } = require("../support/helpers");

const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const FN = /supabase\.co\/functions\/v1\/bota-ai/;
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "authorization, apikey, content-type", "access-control-allow-methods": "GET, POST, OPTIONS" };
test.beforeEach(async ({ context }) => { await blockFonts(context); });

test("кілт жоқ: адал хабар, сөйлесу жасырын, кілтсіз көмекшілер бар", async ({ page }) => {
  const errs = collectErrors(page);
  await page.route(FN, (r) => r.fulfill({ status: 503, contentType: "application/json", body: '{"error":"no_key"}', headers: CORS }));
  await page.goto("bota2.html");
  await expect(page.locator(".b2-state")).toContainText("әлі қосылмаған");
  await expect(page.locator(".b2-chat")).toBeHidden();
  await expect(page.locator('.bota2 a[href="playground.html"]')).toBeVisible();
  expect(errs.filter((e) => !/503|Failed to load resource/.test(e))).toEqual([]);
});

test("функция дайын: сөйлесу ашылады, кірмеген пайдаланушыға кіру сілтемесі", async ({ page }) => {
  await page.route(FN, (r) => r.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true,"model":"m"}', headers: CORS }));
  await page.goto("bota2.html");
  await expect(page.locator(".b2-chat")).toBeVisible();
  await expect(page.locator(".b2-note a[href$='login.html']")).toBeVisible();
  await page.getByRole("button", { name: "Сұрау" }).click();
  await expect(page.locator(".b2-note")).toContainText("Сұрақты жаз");
});

test("360px; axe таза", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, reducedMotion: "reduce" });
  await blockFonts(ctx);
  const page = await ctx.newPage();
  await page.route(FN, (r) => r.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true,"model":"m"}', headers: CORS }));
  await page.goto("bota2.html");
  await expect(page.locator(".b2-chat")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.addScriptTag({ content: AXE });
  const v = await page.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
    .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
  expect(v).toEqual([]);
  await ctx.close();
});
