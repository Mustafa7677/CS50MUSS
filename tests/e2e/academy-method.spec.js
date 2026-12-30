// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// 20 академияның бірыңғай постері және «Әдіс пен техника» бөлімі (tools/academy/acadmethod.py, tools/make_academy_posters.py, assets/css/amt.css).
// Тексереміз: әр академияның басты бетінде бір #method бөлімі, әдістің қадамдары, 4 техника және олардың сілтемелері (файл мен якорь бар);
// постер, кішірейтілген нұсқа және OG баннер бар, бөлісу суреті - академияның өз баннері; posters.html#academies галереясында 20 постер;
// бетте постер жүктеледі; 360px-те көлденең жылжымайды; axe таза (жарық және қараңғы тақырып).
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { blockFonts, collectErrors } = require("../support/helpers");

const ROOT = path.resolve(__dirname, "../..");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const IDS = Object.keys(JSON.parse(read("docs/academy-posters.json")));
const SECTION = /<section class="amt" id="method"[\s\S]*?<\/section>/g;
const SAMPLE = ["ai", "career", "automation", "examlab", "codeexam", "sat", "ielts"];   // әр әдіс отбасынан кемінде бір академия

test.beforeEach(async ({ context }) => { await blockFonts(context); });

test("20 академия: бір бөлім, әдіс, 4 техника, сілтемелер, постер және бөлісу баннері", () => {
  expect(IDS.length).toBe(20);
  for (const id of IDS) {
    const f = `academy/${id}/index.html`;
    const html = read(f);
    const secs = html.match(SECTION) || [];
    expect(secs.length, f).toBe(1);
    const s = secs[0];
    expect(s, f).toContain('aria-labelledby="h-amt"');
    expect(s, f).toMatch(/<h2 id="h-amt">/);
    expect(s, f).not.toMatch(/INSIDE TECH|Ұстаз/);
    expect((s.match(/class="amt-t"/g) || []).length, f).toBe(4);
    const steps = (s.match(/<ol class="amt-steps">([\s\S]*?)<\/ol>/) || [, ""])[1];
    expect((steps.match(/<li>/g) || []).length, f).toBe(id === "codeexam" ? 5 : 4);
    expect(s, f).toContain(`assets/img/posters/thumb/acad-${id}.jpg`);
    for (const [, h] of s.matchAll(/href="([^"]+)"/g)) {
      const [file, anchor] = h.split("#");
      const target = path.join(ROOT, path.dirname(f), file);
      expect(fs.existsSync(target), `${f} ${h}`).toBe(true);
      if (anchor) expect(fs.readFileSync(target, "utf8").includes(`id="${anchor}"`), `${f} ${h}`).toBe(true);
    }
    expect(html, f).toContain("assets/css/amt.css");
    expect(html, f).toContain(`assets/img/og/acad-${id}.jpg`);   // бөліскенде - академияның өз баннері
    for (const img of [`assets/img/posters/acad-${id}.jpg`, `assets/img/posters/thumb/acad-${id}.jpg`, `assets/img/og/acad-${id}.jpg`]) {
      expect(fs.existsSync(path.join(ROOT, img)), img).toBe(true);
    }
  }
  const gal = read("posters.html");
  for (const id of IDS) expect(gal, id).toContain(`id="acad-${id}"`);
  expect((gal.match(/class="ps-card ps-acad"/g) || []).length).toBe(20);
});

test("бетте постер жүктеледі, галереяға сілтеме жұмыс істейді", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("academy/career/index.html#method");   // бөлім «Толығырақ» бөлігінде жиналып тұрады, зәкірі өзі ашады
  const sec = page.locator("#method");
  await expect(sec.getByRole("heading", { level: 2, name: "Әдіс пен техника" })).toBeVisible();
  const img = sec.locator(".amt-poster img");
  await img.scrollIntoViewIfNeeded();
  await expect.poll(() => img.evaluate((i) => i.complete && i.naturalWidth)).toBe(480);
  await expect(sec.locator(".amt-t")).toHaveCount(4);
  await sec.getByRole("link", { name: "Барлық академиялардың постерлері" }).click();
  await expect(page).toHaveURL(/posters\.html#academies$/);
  await expect(page.locator(".ps-acad")).toHaveCount(20);
  await page.goto("academy/codeexam/index.html");
  await expect(page.locator("#method h2")).toHaveText("Method and technique");
  expect(errors).toEqual([]);
});

test("360px: көлденең жылжымайды; axe таза (жарық және қараңғы тақырып)", async ({ browser }) => {
  for (const scheme of ["light", "dark"]) {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, reducedMotion: "reduce", colorScheme: scheme });
    await blockFonts(ctx);
    const page = await ctx.newPage();
    for (const u of [...SAMPLE.map((id) => `academy/${id}/index.html#method`), "posters.html"]) {
      await page.goto(u);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${scheme} ${u}`).toBe(true);
      await page.addScriptTag({ content: AXE });
      const sel = u === "posters.html" ? ".ps-grid-acad" : "#method";
      const v = await page.evaluate(async (q) => (await axe.run(document.querySelector(q), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
        .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`), sel);
      expect(v, `${scheme} ${u}`).toEqual([]);
    }
    await ctx.close();
  }
});
