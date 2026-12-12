// © 2026 AO17 командасы. All Rights Reserved.
// «Бір ұғым, бес түсіндіру» (tools/math_lens.py, assets/js/ao-lens.js, docs/EXPLANATION-STANDARD.md, 8-бөлім):
// бес қойынды, таңдау есте қалады және сабақтан сабаққа ауысады, пернетақта, «Келесі түсіндіру», JS-сіз бет, тар экран мен axe.
const { test, expect } = require("@playwright/test");
const path = require("path");
const { execFileSync } = require("child_process");
const { ROOT, blockFonts, collectErrors, addAxe } = require("../support/helpers");

const LESSONS = ["week-0", "week-10", "week-24", "week-30", "week-80"];
const IDS = ["simple", "analogy", "engineer", "math", "uni"];
const NAMES = ["Өте қарапайым", "Ұқсастық", "Инженерлік", "Математикалық", "Университеттік"];
const KEY = "ao17:lens";
const url = (w) => `math/lectures/${w}.html`;
async function open(page, w) {
  await blockFonts(page.context());
  await page.goto(url(w));
  await page.waitForFunction(() => window.CS50KZ_MATH && window.CS50KZ_MATH.ready);
  await expect(page.locator(".ao-lens.is-on")).toHaveCount(1);
}
const selected = (page) => page.locator('.ao-lens [role="tab"][aria-selected="true"]').getAttribute("data-lens");
const visiblePanels = (page) => page.locator(".ao-lens-panel").evaluateAll((ps) => ps.filter((p) => !p.hidden).map((p) => p.getAttribute("data-lens")));

test("түсіндіру тәсілдері: беттер tools/math_lens/ деректерімен сәйкес, формулалар sympy-мен, код шығысы іске қосып тексерілген (math_lens.py --check)", () => {
  const out = execFileSync("python3", [path.join(ROOT, "tools/math_lens.py"), "--check"], { encoding: "utf8" });
  const m = out.match(/(\d+) сабақ сәйкес/);
  expect(m, out).not.toBeNull();
  expect(Number(m[1])).toBeGreaterThanOrEqual(LESSONS.length);
});

for (const w of LESSONS) {
  test(`түсіндіру тәсілдері (${w}): бес қойынды, бір панель көрінеді, орны - мақсаттар мен еске салудың арасы`, async ({ page }) => {
    const errs = collectErrors(page);
    await open(page, w);
    const box = page.locator(".ao-lens");
    await expect(box).toHaveAttribute("data-key", w);
    await expect(box.locator('[role="tablist"]')).toBeVisible();
    const tabs = box.locator('[role="tab"]');
    expect(await tabs.evaluateAll((ts) => ts.map((t) => t.getAttribute("data-lens")))).toEqual(IDS);
    expect(await box.locator(".ao-lens-name").allTextContents()).toEqual(NAMES);
    // әдепкі - бірінші тәсіл, тек оның панелі көрінеді
    expect(await selected(page)).toBe("simple");
    expect(await visiblePanels(page)).toEqual(["simple"]);
    // әр панельде мазмұн, өзін-өзі тексеру; инженерлік панельде код пен оның шығысы
    for (const id of IDS) {
      const p = box.locator(`.ao-lens-panel[data-lens="${id}"]`);
      expect(await p.locator(":scope > p").count()).toBeGreaterThanOrEqual(2);
      await expect(p.locator("details.ao-lens-try summary")).toContainText("Өзіңізді тексеріңіз");
      await expect(p).toHaveAttribute("aria-labelledby", `lens-${id}-tab`);
    }
    const eng = box.locator('.ao-lens-panel[data-lens="engineer"]');
    await expect(eng.locator("pre.ao-lens-code code")).toHaveCount(1);
    expect((await eng.locator("pre.ao-lens-out").textContent()).trim().length).toBeGreaterThan(0);
    await expect(box.locator(".ao-lens-same")).toContainText("Бесеуі");
    // орны: «Сабақ мақсаттары» мен «Қысқаша еске салу» арасы
    const ids = await page.locator("article h2[id]").evaluateAll((els) => els.map((e) => e.id));
    expect(ids.indexOf("goals")).toBeLessThan(ids.indexOf("lens"));
    expect(ids.indexOf("lens") + 1).toBe(ids.indexOf("prereq"));
    // формулалар KaTeX-пен көрсетілді, қате жоқ; код блогындағы мәтін формулаға айналмайды
    for (const id of IDS) await tabs.nth(IDS.indexOf(id)).click();
    expect(await box.locator(".katex").count()).toBeGreaterThan(5);
    expect(await box.locator(".katex-error").count()).toBe(0);
    expect(await box.locator("pre .katex").count()).toBe(0);
    expect(errs).toEqual([]);
  });
}

test("түсіндіру тәсілдері: таңдау есте қалады және келесі сабақта да сол тәсіл ашылады", async ({ page }) => {
  const errs = collectErrors(page);
  await open(page, "week-24");
  await page.locator('.ao-lens [role="tab"][data-lens="analogy"]').click();
  expect(await selected(page)).toBe("analogy");
  expect(await visiblePanels(page)).toEqual(["analogy"]);
  await expect(page.locator('.ao-lens [role="tab"][data-lens="analogy"]')).toBeFocused();
  expect(await page.evaluate((k) => localStorage.getItem(k), KEY)).toBe("analogy");
  await page.reload();
  await page.waitForFunction(() => window.CS50KZ_MATH && window.CS50KZ_MATH.ready);
  expect(await selected(page)).toBe("analogy");
  await open(page, "week-80");
  expect(await selected(page)).toBe("analogy");
  expect(await visiblePanels(page)).toEqual(["analogy"]);
  // таңдалмаған қойындылар Tab ретінен шығады (roving tabindex)
  expect(await page.locator('.ao-lens [role="tab"]').evaluateAll((ts) => ts.map((t) => t.tabIndex))).toEqual([-1, 0, -1, -1, -1]);
  expect(errs).toEqual([]);
});

test("түсіндіру тәсілдері: пернетақта (← → Home End) және «Келесі түсіндіру» батырмасы", async ({ page }) => {
  const errs = collectErrors(page);
  await open(page, "week-30");
  const tab = (id) => page.locator(`.ao-lens [role="tab"][data-lens="${id}"]`);
  await tab("simple").focus();
  await page.keyboard.press("ArrowRight");
  await expect(tab("analogy")).toBeFocused();
  expect(await selected(page)).toBe("analogy");
  await page.keyboard.press("End");
  await expect(tab("uni")).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(tab("simple")).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  expect(await selected(page)).toBe("uni");
  await page.keyboard.press("Home");
  expect(await selected(page)).toBe("simple");
  // «Келесі түсіндіру»: simple -> analogy -> ... -> uni -> simple
  for (const next of ["analogy", "engineer", "math", "uni", "simple"]) {
    await page.locator(".ao-lens-panel:not([hidden]) [data-lens-next]").click();
    expect(await selected(page)).toBe(next);
    await expect(tab(next)).toBeFocused();
  }
  expect(await page.evaluate((k) => localStorage.getItem(k), KEY)).toBe("simple");
  expect(errs).toEqual([]);
});

test("түсіндіру тәсілдері: бүлінген не белгісіз сақталған мән бетті сындырмайды", async ({ page }) => {
  const errs = collectErrors(page);
  await page.addInitScript((k) => localStorage.setItem(k, '{"x":<b>'), KEY);
  await open(page, "week-0");
  expect(await selected(page)).toBe("simple");
  await page.addInitScript((k) => localStorage.setItem(k, "quantum"), KEY);
  await page.reload();
  await page.waitForFunction(() => window.CS50KZ_MATH && window.CS50KZ_MATH.ready);
  expect(await selected(page)).toBe("simple");
  expect(await visiblePanels(page)).toEqual(["simple"]);
  expect(errs).toEqual([]);
});

test("түсіндіру тәсілдері: JS-сіз бетте бес түсіндіру де қатар көрінеді, қойындылар жасырын", async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(url("week-10"));
  await expect(page.locator(".ao-lens [role='tablist']")).toBeHidden();
  for (const id of IDS) await expect(page.locator(`.ao-lens-panel[data-lens="${id}"]`)).toBeVisible();
  await expect(page.locator(".ao-lens-h")).toHaveCount(5);
  await expect(page.locator(".ao-lens-h").first()).toBeVisible();
  await ctx.close();
});

for (const [w, scheme, lesson] of [[360, "dark", "week-10"], [390, "light", "week-24"], [360, "light", "week-80"]]) {
  test(`түсіндіру тәсілдері (${lesson}): ${w}px (${scheme}) - көлденең айналдыру жоқ, axe таза`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: 800 }, colorScheme: scheme, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    const errs = collectErrors(page);
    await open(page, lesson);
    await page.locator('.ao-lens [role="tab"][data-lens="engineer"]').click();
    await page.locator(".ao-lens-panel:not([hidden]) details.ao-lens-try summary").click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    const wide = await page.evaluate(() => [...document.querySelectorAll(".ao-lens, .ao-lens-tabs, .ao-lens-panel:not([hidden])")]
      .filter((e) => e.getBoundingClientRect().right > document.documentElement.clientWidth + 0.5).map((e) => e.className));
    expect(wide).toEqual([]);
    await addAxe(page);
    const v = await page.evaluate(async () =>
      (await axe.run({ include: [[".ao-lens"]] }, { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
        .filter((x) => x.impact === "serious" || x.impact === "critical")
        .map((x) => `${x.id} (${x.nodes.length}): ${x.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`));
    expect(v, v.join("\n")).toEqual([]);
    expect(errs).toEqual([]);
    await ctx.close();
  });
}
