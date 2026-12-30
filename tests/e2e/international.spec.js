// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// AO17 in English (international.html): халықаралық оқушы мен университетке кіру беті. Тексереміз: мазмұн блогы lang="en",
// schema.org inLanguage "en", футерде сілтеме; ерте тіркелу формасының жауаптары ағылшынша, түрі waitlist (Supabase сұранысы ұсталады).
const { test, expect } = require("@playwright/test");
const { blockFonts } = require("../support/helpers");
const RPC = /supabase\.co\/rest\/v1\/rpc\/cs50kz_feedback_send/;

test.beforeEach(async ({ context }) => { await blockFonts(context); });

test("ағылшынша кіру беті: lang, inLanguage, Code Exam Academy сілтемесі, футерде бар", async ({ page }) => {
  await page.goto("international.html");
  await expect(page.locator("#main")).toHaveAttribute("lang", "en");
  await expect(page.locator("h1")).toHaveText("Learn to code by running it, in your browser");
  await expect(page.locator('.lecture-head a[href="academy/codeexam/index.html"]')).toBeVisible();
  await expect(page.locator("#main")).not.toContainText("No account is needed to learn");   // лекциялар мен құралдарға аккаунт керек (tools/gate.py)
  const ld = JSON.parse(await page.locator('script[type="application/ld+json"]').first().textContent());
  expect(ld.inLanguage).toBe("en");
  await expect(page.locator('footer a[href="international.html"]')).toHaveText("AO17 in English");
  await page.goto("index.html");
  await expect(page.locator('footer a[href="international.html"]')).toHaveText("AO17 in English");
});

test("ерте тіркелу (ағылшынша): бос өріс, сосын жіберу; жауаптар ағылшынша, хабарда таңдаулар", async ({ page }) => {
  const sent = [];
  await page.route(RPC, async (route) => { sent.push(JSON.parse(route.request().postData())); await route.fulfill({ status: 200, contentType: "application/json", body: '{"id":1}' }); });
  await page.goto("international.html");
  const f = page.locator("#early .inv-form");
  await f.locator('button[type="submit"]').click();
  await expect(f.locator(".inv-result")).toHaveText("Please fill in your name and contact.");
  expect(sent).toHaveLength(0);
  await f.locator('input[name="org"]').fill("Dilnoza");
  await f.locator('input[name="contact"]').fill("@dilnoza");
  await f.locator('select[name="program"]').selectOption({ label: "University instructor: pilot" });
  await f.locator('select[name="lang"]').selectOption({ label: "Uzbek" });
  await f.locator('select[name="country"]').selectOption({ label: "Uzbekistan" });
  await f.locator('button[type="submit"]').click();
  await expect(f.locator(".inv-result")).toHaveText("Thank you. We will write to you when it opens.");
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({ p_kind: "waitlist", p_page: "international.html", p_section: "University instructor: pilot", p_quote: "Dilnoza", p_student: null });
  expect(sent[0].p_message).toContain("Тіл: Uzbek");
  expect(sent[0].p_message).toContain("Ел: Uzbekistan");
});
