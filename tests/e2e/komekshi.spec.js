// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды.
// AO17 «Мұғалімнің көмекшісі» (komekshi.html, assets/js/ao-komekshi.js): төрт құжат тест банкінен жасалады, нөмір бірдей болса құжат бірдей,
// мұғалімнің деректері тек осы құрылғыда сақталады, Мұғалім беті сілтеме береді, 360px-те көлденең жылжымайды, axe таза.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const { blockFonts, collectErrors } = require("../support/helpers");

const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
test.beforeEach(async ({ context }) => { await blockFonts(context); });

test("жұмыс парағы: 5 сұрақ, жауап кілті; бір нөмір - бір құжат; деректер сақталады", async ({ page }) => {
  const errs = collectErrors(page);
  await page.goto("komekshi.html");
  const km = page.locator(".km");
  await expect(km.locator("[name=topic] option").first()).toBeAttached();
  await km.locator("[name=course]").selectOption("python");
  await km.locator("[name=n]").fill("5");
  await km.locator("[name=seed]").fill("123");
  await km.locator("[name=school]").fill("№5 мектеп");
  await km.getByRole("button", { name: "Дайындау" }).click();
  await expect(km.locator(".km-out .km-qs").first().locator(":scope > li")).toHaveCount(5);
  await expect(km.locator(".km-key .km-k")).toContainText("1");
  await expect(km.locator(".km-school").first()).toContainText("№5 мектеп");
  await expect(km.locator(".km-print")).toBeVisible();
  const first = await km.locator(".km-q").first().innerText();
  await km.getByRole("button", { name: "Дайындау" }).click();
  await expect(km.locator(".km-q").first()).toHaveText(first);
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem("ao17:komekshi"))).school).toBe("№5 мектеп");
  await page.reload();
  await expect(km.locator("[name=school]")).toHaveValue("№5 мектеп");
  await expect(km.locator("[name=course]")).toHaveValue("python");
  expect(errs).toEqual([]);
});

test("шығу парағы екеу, бақылау жұмысы A мен B, ҚМЖ кезеңдерімен", async ({ page }) => {
  await page.goto("komekshi.html");
  const km = page.locator(".km");
  await expect(km.locator("[name=topic] option").first()).toBeAttached();
  await km.locator("input[name=kind][value=exit]").check();
  await km.getByRole("button", { name: "Дайындау" }).click();
  await expect(km.locator(".km-exit")).toHaveCount(2);
  await expect(km.locator(".km-exit").first().locator(".km-qs > li")).toHaveCount(3);
  await km.locator("input[name=kind][value=test]").check();
  await km.getByRole("button", { name: "Дайындау" }).click();
  await expect(km.locator(".km-dh h2")).toHaveText(["Бақылау жұмысы · A нұсқа", "Бақылау жұмысы · B нұсқа"]);
  await expect(km.locator(".km-key")).toHaveCount(2);
  await km.locator("input[name=kind][value=plan]").check();
  await km.locator("[name=minutes]").fill("40");
  await km.getByRole("button", { name: "Дайындау" }).click();
  await expect(km.locator(".km-steps tbody tr")).toHaveCount(6);
  await expect(km.locator(".km-plan h3").first()).toContainText("40 минут");
  const mins = await km.locator(".km-steps tbody th small").allInnerTexts();
  expect(mins.reduce((s, t) => s + parseInt(t, 10), 0)).toBe(40);
});

test("Мұғалім беті көмекшіге апарады; 360px; axe таза", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, reducedMotion: "reduce" });
  await blockFonts(ctx);
  const page = await ctx.newPage();
  await page.goto("teacher.html");
  await expect(page.locator('.t-km a[href="komekshi.html"]')).toBeVisible();
  await page.goto("komekshi.html");
  const km = page.locator(".km");
  await expect(km.locator("[name=topic] option").first()).toBeAttached();
  await km.locator("input[name=kind][value=plan]").check();
  await km.getByRole("button", { name: "Дайындау" }).click();
  await expect(km.locator(".km-plan")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.addScriptTag({ content: AXE });
  const v = await page.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
    .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
  expect(v).toEqual([]);
  await ctx.close();
});
