// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды.
// AO17 «Олимпиадаға дайындық» (olimp.html, assets/js/ao-olimp.js): есептер тізімі үш деңгейде, мысалдармен тексеру күтілген мен шығысты көрсетеді,
// «Жіберу» олимпиададағыдай жасырын тесттің кірісін көрсетпейді, дұрыс шешім қабылданып, есеп белгіленеді; 360px; axe таза.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const { blockFonts, collectErrors, routePyodide } = require("../support/helpers");

const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
test.beforeEach(async ({ context }) => { await blockFonts(context); });

test("тізім: үш деңгей, 12 есеп; сілтеме есепті ашады", async ({ page }) => {
  const errs = collectErrors(page);
  await page.goto("olimp.html");
  await expect(page.locator(".ol-lv h2")).toHaveCount(3);
  await expect(page.locator(".ol-p")).toHaveCount(12);
  await page.locator('.ol-p[data-id="maze"]').click();
  await expect(page.locator(".ol-view h2")).toHaveText("Лабиринт");
  await expect(page).toHaveURL(/#maze$/);
  await expect(page.locator(".ol-view .ol-ex")).toHaveCount(2);
  expect(errs).toEqual([]);
});

test("шешім: қате жауап мысалда көрінеді, дұрыс шешім барлық тесттен өтіп, белгіленеді", async ({ page }) => {
  test.setTimeout(180_000);
  await routePyodide(page.context());
  await page.goto("olimp.html#score");
  const v = page.locator(".ol-view");
  await v.locator("textarea").fill("n = int(input())\na = input()\nprint(n)");   // мысалда 2 керек, бұл 5 шығарады
  await v.getByRole("button", { name: "Мысалдармен тексеру" }).click();
  await expect(v.locator(".ol-v")).toContainText("Қате жауап", { timeout: 120_000 });
  await expect(v.locator(".ol-res")).toContainText("Күтілген");
  await v.locator("textarea").fill("n = int(input())\na = list(map(int, input().split()))\ns = sum(a)\nprint(sum(1 for x in a if x * n > s))");
  await v.getByRole("button", { name: /Жіберу/ }).click();
  await expect(v.locator(".ol-v")).toContainText("Қабылданды", { timeout: 60_000 });
  await expect(page.locator('.ol-p[data-id="score"]')).toHaveClass(/is-done/);
  await expect(v.locator(".ol-idea")).toBeVisible();
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem("ao17:olimp")));
  expect(st.solved.score).toBeGreaterThan(0);
  await page.reload();
  await expect(page.locator(".ol-view textarea")).toHaveValue(/x \* n > s/);
  // қате жауапта жасырын тесттің кірісі көрсетілмейді
  await page.locator('.ol-p[data-id="pal"]').click();
  await v.locator("textarea").fill('print("YES")');
  await v.getByRole("button", { name: /Жіберу/ }).click();
  await expect(v.locator(".ol-v")).toContainText("Қате жауап", { timeout: 60_000 });
  await expect(v.locator(".ol-res")).not.toContainText("Күтілген");
});

test("360px көлденең жылжымайды; axe таза", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, reducedMotion: "reduce" });
  await blockFonts(ctx);
  const page = await ctx.newPage();
  await page.goto("olimp.html#roads");
  await expect(page.locator(".ol-view h2")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.addScriptTag({ content: AXE });
  const v = await page.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
    .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
  expect(v).toEqual([]);
  await ctx.close();
});

test("код өрісінен пернетақтамен шығады: Tab - шегініс, Esc, сосын Tab - келесі батырма (екі жаққа да)", async ({ page }) => {
  await page.goto("olimp.html");
  const ta = page.locator(".ol-ed textarea");
  await ta.focus();
  const before = await ta.inputValue();
  await page.keyboard.press("Tab");
  await expect(ta).toBeFocused();
  expect(await ta.inputValue()).not.toBe(before);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Tab");
  await expect(ta).not.toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(ta).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(ta).not.toBeFocused();
});
