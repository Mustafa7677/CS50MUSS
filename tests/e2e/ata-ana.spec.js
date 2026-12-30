// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды.
// AO17 «Ата-анаға апталық есеп» (ata-ana.html, assets/js/ao-ata.js): оқушы сілтеме мен QR жасайды, ата-ана сол сілтемені басқа құрылғыда
// (бос localStorage) ашып, сол есепті көреді; бүлінген сілтеме - адал хабар; кабинеттен сілтеме бар; 360px; axe таза.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const { blockFonts, collectErrors } = require("../support/helpers");

const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
test.beforeEach(async ({ context }) => { await blockFonts(context); });

test("оқушы есеп жасайды, ата-ана басқа құрылғыда ашады", async ({ page, browser }) => {
  const errs = collectErrors(page);
  await page.goto("ata-ana.html");
  await page.evaluate(() => {
    const d = new Date(), key = (k) => { const x = new Date(d); x.setDate(x.getDate() - k); return new Date(x.getTime() - x.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
    localStorage.setItem("cs50kz:days", JSON.stringify({ [key(0)]: 4, [key(1)]: 2, [key(3)]: 5 }));
    localStorage.setItem("cs50kz:goal", "3");
    localStorage.setItem("ao17:finance", JSON.stringify({ lessons: { f01: { quiz: true, t: Date.now() } } }));
  });
  await page.reload();
  await page.locator(".aa-make [name=name]").fill("Айгерім");
  await page.getByRole("button", { name: "Есеп жасау" }).click();
  const link = await page.locator(".aa-link").inputValue();
  expect(link).toMatch(/ata-ana\.html#KZP1\./);
  await expect(page.locator(".aa-qr svg")).toBeVisible();
  await expect(page.locator(".aa-wa")).toHaveAttribute("href", /^https:\/\/wa\.me\/\?text=/);
  await expect(page.locator(".aa-preview h2")).toHaveText("Айгерім: апталық есеп");
  await expect(page.locator(".aa-preview .aa-cols p").first()).toContainText("3");
  const parent = await browser.newContext();
  await blockFonts(parent);
  const pp = await parent.newPage();
  await pp.goto(link);
  await expect(pp.locator(".aa-report h2")).toHaveText("Айгерім: апталық есеп");
  await expect(pp.locator(".aa-report .aa-day")).toHaveCount(7);
  await expect(pp.locator(".aa-report .aa-day.is-goal")).toHaveCount(2);
  await expect(pp.locator(".aa-report .aa-tips li").first()).toContainText("3 күн оқыды");
  await expect(pp.locator(".aa-report .aa-courses li").first()).toContainText(/Қаржылық сауаттылық академиясы\s*1 \/ 12/);   // академиядағы прогресс те жетеді
  await pp.goto("ata-ana.html#KZP1.bro");
  await pp.reload();
  await expect(pp.locator(".aa-report")).toContainText("Сілтеме бүлінген");
  await parent.close();
  expect(errs).toEqual([]);
});

test("кабинеттен сілтеме; 360px; axe таза", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, reducedMotion: "reduce" });
  await blockFonts(ctx);
  const page = await ctx.newPage();
  await page.goto("profile.html");
  await expect(page.locator('.aa-cta a[href="ata-ana.html"]')).toBeVisible();
  await page.goto("ata-ana.html");
  await page.getByRole("button", { name: "Есеп жасау" }).click();
  await expect(page.locator(".aa-preview h2")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.addScriptTag({ content: AXE });
  const v = await page.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
    .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
  expect(v).toEqual([]);
  await ctx.close();
});
