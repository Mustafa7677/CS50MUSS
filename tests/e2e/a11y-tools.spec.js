// Қолжетімділік құралдары: код оқушысы (assets/js/ao-a11y.js) және «Аа» панеліндегі жаңа баптаулар (main.js).
const { test, expect } = require("@playwright/test");
const { blockFonts, collectErrors, addAxe } = require("../support/helpers");

test("код оқушысы: пернетақтамен ашылады, жол-жолымен оқиды, Esc жабады", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.goto("accessibility.html");
  const launch = page.locator(".cr-launch");
  await expect(launch).toHaveCount(1);
  await expect(launch).toHaveText(/Бетте \d+ код блогы бар/);
  // «Мазмұнға өту» сілтемесінен кейінгі бірінші Tab тоқтауы
  await page.keyboard.press("Tab");
  await expect(page.locator(".skip-link")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(launch).toBeFocused();
  await page.keyboard.press("Enter");
  const open = page.locator(".cr-open").first();
  await expect(open).toBeFocused();
  await expect(open).toHaveText(/Кодты жол-жолымен оқу \(2 жол\)/);
  await page.keyboard.press("Enter");
  const bar = page.locator(".cr-bar");
  await expect(bar).toBeVisible();
  const say = bar.locator(".cr-say");
  await expect(say).toHaveText("1-жол, барлығы 2. for i in range ашу жақша 3 жабу жақша қос нүкте.");
  await page.keyboard.press("ArrowDown");
  await expect(say).toHaveText("2-жол, барлығы 2. шегініс 4 бос орын. ішке кірді. print ашу жақша тырнақша Сәлем тырнақша үтір i жабу жақша.");
  await page.keyboard.press("ArrowDown");   // соңғы жолда тұрады
  await expect(say).toContainText("2-жол");
  await page.keyboard.press("Home");
  await expect(say).toContainText("1-жол");
  // белгілерді сөзбен айтпау: код өз күйінде
  await bar.getByLabel("Белгілерді сөзбен айту").uncheck();
  await bar.getByRole("button", { name: "Қайталау" }).click();
  await expect(say).toHaveText("1-жол, барлығы 2. for i in range(3):.");
  await page.keyboard.press("Escape");
  await expect(bar).toHaveCount(0);
  await expect(open).toBeFocused();
  await expect(open).toHaveAttribute("aria-expanded", "false");
  // «Көшіру» батырмасы код оқушысының батырмасын көшірмейді
  expect(await page.locator("pre code").first().innerText()).not.toContain("Кодты жол-жолымен");
  expect(errs).toEqual([]);
});

test("баптаулар: жоғары контраст, оқуға жеңіл мәтін, айқын фокус, код батырмалары сақталады", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.goto("lectures/week-1.html");
  await page.locator(".prefs-open").first().click();
  const panel = page.locator(".prefs-panel");
  await expect(panel).toBeVisible();
  for (const name of ["Жоғары контраст", "Оқуға жеңіл мәтін", "Айқын фокус жиегі", "Код оқушысы батырмалары"]) {
    await panel.getByLabel(name).click();
    await expect(panel.getByLabel(name)).toBeChecked();   // панель қайта салынғанда да белгі тұрады
  }
  const html = page.locator("html");
  for (const cls of ["a11y-hc", "a11y-read", "a11y-focus", "a11y-cr"]) await expect(html).toHaveClass(new RegExp(cls));
  await expect(panel.getByRole("link", { name: "Қолжетімділік туралы" })).toHaveAttribute("href", /accessibility\.html$/);
  await page.reload();
  for (const cls of ["a11y-hc", "a11y-read", "a11y-focus", "a11y-cr"]) await expect(html).toHaveClass(new RegExp(cls));
  // код батырмалары бірден көрінеді, іске қосу батырмасы қажет емес
  await expect(page.locator(".cr-open").first()).toBeVisible();
  await expect(page.locator(".cr-launch")).toHaveCount(0);
  // жоғары контрастта фон ақ, мәтін қара
  const colors = await page.evaluate(() => { const s = getComputedStyle(document.body); return [s.backgroundColor, s.color]; });
  expect(colors).toEqual(["rgb(255, 255, 255)", "rgb(0, 0, 0)"]);
  // әдепкіге қайтару бәрін өшіреді
  await page.locator(".prefs-open").first().click();
  await page.locator(".prefs-panel .pp-reset").click();
  for (const cls of ["a11y-hc", "a11y-read", "a11y-focus", "a11y-cr"]) await expect(html).not.toHaveClass(new RegExp(cls));
  expect(errs).toEqual([]);
});

for (const scheme of ["light", "dark"]) {
  test(`жоғары контраст режимінде axe бұзушылық таппайды (${scheme})`, async ({ browser }) => {
    test.setTimeout(240_000);
    const c = await browser.newContext({ colorScheme: scheme, reducedMotion: "reduce" });
    await blockFonts(c);
    await c.addInitScript(() => { try { localStorage.setItem("cs50kz:prefs", JSON.stringify({ hc: true, rd: true, fv: true, cr: true })); } catch (e) { /* about:blank */ } });
    const p = await c.newPage();
    const problems = [];
    for (const url of ["index.html", "lectures/week-1.html", "python/lectures/week-2.html", "accessibility.html", "academy/index.html"]) {
      await p.goto(url);
      await p.waitForTimeout(500);
      await addAxe(p);
      const v = await p.evaluate(async () =>
        (await axe.run(document, { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
          .filter((x) => x.impact === "serious" || x.impact === "critical")
          .map((x) => `${x.id} (${x.nodes.length}): ${x.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`));
      v.forEach((x) => problems.push(`${url}: ${x}`));
    }
    await c.close();
    expect(problems, problems.join("\n")).toEqual([]);
  });
}
