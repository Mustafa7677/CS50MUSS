// © 2026 AO17 командасы. AO17 Кино-түсіндіру: әр сабақтың басындағы мультфильм.
// Тексереміз: постер -> ойнату, Болжа кезінде фильм өзі тоқтап, жауап күтеді (Predict-Observe-Explain),
// тараулар мен ← → кез келген көрініске апарады, соңы Түйін картасы; телефонда жылжу жоқ, a11y екі режимде.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const { blockFonts, collectErrors } = require("../support/helpers");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");

test("авторлық фильм: Болжада тоқтайды, жауаптан кейін жалғасады, Түйінмен аяқталады", async ({ page }) => {
  test.setTimeout(90_000);
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.goto("academy/m05/l01.html");
  const film = page.locator("[data-cine]");
  await expect(film.locator(".cn-poster h3")).toHaveText("Ақпарат және бит");
  await expect(film.locator(".cn-tabs button")).toHaveText([/Сұрақ/, /Бейне/, /Болжа/, /Көр/, /Түйін/]);
  await film.locator("[data-a=start]").click();
  await expect(film).toHaveClass(/cn-started/);
  // Болжа: автоплей өзі жетеді де тоқтайды
  const opts = film.locator(".cn-opts button");
  await expect(opts).toHaveCount(3, { timeout: 30_000 });
  await expect(film).not.toHaveClass(/cn-playing/);
  await expect(film.locator(".cn-say")).toHaveText("Ең тиімді сұрақтармен неше сұрақ жеткілікті?");
  await opts.nth(1).click();
  await expect(opts.nth(0)).toHaveClass(/ok/);
  await expect(opts.nth(1)).toHaveClass(/no/);
  await expect(film.locator(".cn-why")).toContainText("2⁴ = 16");
  await film.locator("[data-a=cont]").click();
  await expect(film.locator(".cn-tabs button.on")).toContainText("Көр");
  await expect(film.locator('.cp[data-id="bit"]')).toHaveClass(/cn-in/);
  // Түйін тарауы: сахна тазарады, негізгі ой картасы
  await film.locator(".cn-tabs button").nth(4).click();
  await expect(film.locator('.cp[data-id="_key"]')).toHaveClass(/cn-in/);
  await expect(film.locator('.cp[data-id="c"]')).not.toHaveClass(/cn-in/);
  await film.locator("[data-a=next]").click();
  await expect(film.locator('.cp[data-id="_good"]')).toHaveClass(/cn-in/);
  await expect(film).toHaveClass(/cn-end/);
  // ← бір көрініс артқа
  await film.locator("[data-a=prev]").click();
  await expect(film.locator('.cp[data-id="_key"]')).toHaveClass(/cn-in/);
  // мәтін нұсқасы (JS-сіз де бар)
  await expect(page.locator(".cn-tr li")).not.toHaveCount(0);
  expect(errs).toEqual([]);
});

test("авто-фильм: қадамдар жолы барлық сабақта бар", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.goto("academy/m02/l03.html");
  const film = page.locator("[data-cine]");
  await film.locator("[data-a=start]").click();
  await film.locator("[data-a=play]").click();
  await expect(film.locator(".cn-tabs button")).toHaveText([/Сұрақ/, /Жол/, /Тексер/, /Түйін/]);
  await film.locator(".cn-tabs button").nth(1).click();
  await expect(film.locator('.cp[data-id="n0"]')).toHaveClass(/cn-in/);
  await expect(film.locator(".cn-say")).toContainText("1-қадам.");
  await film.locator("[data-a=next]").click();
  await expect(film.locator(".cn-say")).toContainText("2-қадам.");
  expect(errs).toEqual([]);
});

for (const scheme of ["light", "dark"]) {
  test(`кино (${scheme}): телефонда жылжу жоқ, a11y`, async ({ browser }) => {
    const c = await browser.newContext({ viewport: { width: 360, height: 740 }, colorScheme: scheme, reducedMotion: "reduce" });
    await blockFonts(c);
    const p = await c.newPage();
    const problems = [];
    for (const url of ["academy/m01/l01.html", "academy/s02/l01.html"]) {
      await p.goto(url);
      await p.locator("[data-cine] [data-a=start]").click();
      for (let i = 0; i < 10 && !(await p.locator(".cn-opts button").count()); i++) await p.locator("[data-cine] [data-a=next]").click();
      await expect(p.locator(".cn-opts button").first()).toBeVisible();
      expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), url).toBe(true);
      await p.addScriptTag({ content: AXE });
      const v = await p.evaluate(async () => (await axe.run(document.querySelector("[data-cine]"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
        .filter((x) => x.impact === "serious" || x.impact === "critical").map((x) => `${x.id} (${x.nodes.length}): ${x.nodes[0].target.join(" ")}`));
      v.forEach((x) => problems.push(`${url}: ${x}`));
    }
    expect(problems, problems.join("\n")).toEqual([]);
    await c.close();
  });
}

test("фильмнің мәтіні телефонда сахнаға сыяды: бір-бірінің үстіне шықпайды, ұзын көрініс қысқармайды", async ({ browser }) => {
  test.setTimeout(120_000);
  const c = await browser.newContext({ viewport: { width: 360, height: 740 }, reducedMotion: "reduce" });
  await blockFonts(c);
  const p = await c.newPage(), problems = [];
  for (const url of ["academy/sat/lesson-ratios-rates-units.html", "academy/ielts/lesson-writing-criteria.html", "academy/3d/sec/sec-8-injection.html", "academy/m05/l01.html"]) {
    await p.goto(url);
    const film = p.locator("[data-cine]");
    await film.locator("[data-a=start]").click();
    for (let i = 0; i < 40; i++) {
      const cont = film.locator(".cn-opts button");
      if (await cont.count()) { await cont.first().click(); await film.locator("[data-a=cont]").click(); }
      (await p.evaluate(() => {
        const svg = document.querySelector("[data-cine] .cn-stage svg"), V = svg.getBoundingClientRect(), out = [];
        const T = [...svg.querySelectorAll(".cn-in text")].map((t) => [t.textContent.trim(), t.getBoundingClientRect()]).filter(([t, r]) => t && r.width > 2);
        T.forEach(([t, r]) => { if (r.left < V.left - 1 || r.right > V.right + 1 || r.top < V.top - 1 || r.bottom > V.bottom + 1) out.push(`сахнадан шықты: «${t.slice(0, 30)}»`); });
        T.forEach(([a, x], i) => T.slice(i + 1).forEach(([b, y]) => { if (Math.min(x.right, y.right) - Math.max(x.left, y.left) > 4 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > Math.min(x.height, y.height) * .5) out.push(`үстіне шықты: «${a.slice(0, 24)}» мен «${b.slice(0, 24)}»`); }));
        return out;
      })).forEach((x) => problems.push(`${url} ${i}: ${x}`));
      if (await film.evaluate((f) => f.classList.contains("cn-end"))) break;
      await film.locator("[data-a=next]").click();
    }
    await expect(film).toHaveClass(/cn-end/);
  }
  expect([...new Set(problems)]).toEqual([]);
  await c.close();
});
