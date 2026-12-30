// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// Дағды академияларының кино-скролы «Академия бес тарауда» (tools/academy/reels.py, assets/js/reel.js, assets/css/reel.css).
// Тексереміз: алты дағды академиясында бір бөлім, бес тарау, сілтемелер бар; кәсіби академияларда жоқ; жылжытқанда сахна тарауға ауысады
// (сахнадағы бөлшек, нөмір, атау); глобус пен 24 нүкте қозғалады; Tab-пен фокус тарауды ауыстырады; қозғалыс азайтылса да жұмыс істейді;
// Бөлім академия бетінің «Толығырақ» бөлігінде жиналып тұрады: #reel зәкірі оны өзі ашады (ao-wings-hub.js), сондықтан тестер сол жолмен кіреді.
// JS жоқ болса тараулар қатар тұрады; телефонда сахна жабысады, ағымдағы тарау сахнаның астында көрінеді; axe таза.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { blockFonts, collectErrors } = require("../support/helpers");

const ROOT = path.resolve(__dirname, "../..");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const IDS = ["career", "business", "global", "design", "research", "finance"];

// k-тараудың ортасын тарау ауысатын сызыққа әкеледі (reel.js: компьютерде 50%, телефонда 64%)
const toStep = (page, k) => page.evaluate((k) => {
  const s = document.querySelectorAll(".reel-step")[k - 1], r = s.getBoundingClientRect();
  scrollTo(0, scrollY + r.top + r.height / 2 - innerHeight * (innerWidth <= 820 ? 0.64 : 0.5));
}, k);
const state = (page) => page.evaluate(() => {
  const st = document.querySelector(".reel-stage");
  return {
    ch: +st.getAttribute("data-ch"), n: document.querySelector("[data-reel-n]").textContent, t: document.querySelector("[data-reel-t]").textContent,
    cur: [...document.querySelectorAll(".reel-step")].findIndex((s) => s.classList.contains("is-cur")) + 1,
    on: [...st.querySelectorAll("[data-in]")].filter((e) => e.classList.contains("on")).map((e) => e.getAttribute("data-in")),
  };
});

test.beforeEach(async ({ context }) => { await blockFonts(context); });

test("алты дағды академиясында бір кино-скрол: бес тарау, сілтемелер бар; кәсіби академияларда жоқ", () => {
  for (const id of IDS) {
    const f = `academy/${id}/index.html`, html = fs.readFileSync(path.join(ROOT, f), "utf8");
    const secs = html.match(/<section class="reel" id="reel"[\s\S]*?<\/section>/g) || [];
    expect(secs.length, f).toBe(1);
    const s = secs[0];
    // маршрутқа кедергі болмай, «Толығырақ» бөлігінде жиналып тұрады
    expect(html.indexOf(s), f).toBeGreaterThan(html.indexOf('id="more"'));
    expect(html.slice(0, html.indexOf(s)), f).toMatch(/<details class="hb-dt"><summary>[^<]+<\/summary><div class="hb-db">\s*$/);
    expect(s, f).toContain(`data-reel="${id}"`);
    expect((s.match(/class="reel-step"/g) || []).length, f).toBe(5);
    expect(s, f).not.toMatch(/INSIDE TECH|Ұстаз/);
    expect(html, f).toContain("assets/js/reel.js");
    expect(html, f).toContain("assets/css/reel.css");
    for (const [, h] of s.matchAll(/<a href="([^"]+)"/g)) {
      if (h === "#pack") expect(html, `${f} #pack`).toContain('id="pack"');
      else expect(fs.existsSync(path.join(ROOT, "academy", id, h)), `${f} ${h}`).toBe(true);
    }
  }
  for (const id of ["automation", "mobile", "qa"]) expect(fs.readFileSync(path.join(ROOT, `academy/${id}/index.html`), "utf8")).not.toContain('class="reel"');
});

test("жылжытқанда сахна тарауға ауысады: нөмір, атау, тек сол тараудың бөлшегі", async ({ page }) => {
  const errors = collectErrors(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("academy/career/index.html#reel");
  await expect(page.locator(".reel")).toHaveClass(/is-live/);
  const titles = await page.locator(".reel-step h3").allTextContents();
  for (const k of [1, 2, 3, 4, 5, 2]) {
    await toStep(page, k);
    await expect.poll(async () => (await state(page)).ch).toBe(k);
    const s = await state(page);
    expect(s).toMatchObject({ n: String(k), t: titles[k - 1], cur: k, on: [String(k)] });
  }
  // жол (draw) бүкіл фильммен бірге сызылады: --p өседі (paint келесі кадрда, сондықтан күтеміз)
  const p = () => page.locator(".reel-stage").evaluate((e) => +e.style.getPropertyValue("--p"));
  await toStep(page, 1);
  await expect.poll(p).toBeLessThan(0.25);
  await toStep(page, 5);
  await expect.poll(p).toBeGreaterThan(0.75);
  // сайттың жалпы «кино» анимациясы (main.js, cine-wait) тарауларға тимейді: reel-дің өз қозғалысы бар
  expect(await page.locator("#reel .cine-wait, #reel .cine-c").count()).toBe(0);
  expect(errors).toEqual([]);
});

test("глобус айналады, доға жаңа бағытқа ұшады; 24 нүкте тарау сайын жаңа пішінге көшеді", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("academy/global/index.html#reel");
  const geo = () => page.evaluate(() => ({ kz: document.querySelector(".reel-kz").getAttribute("transform"), arc: document.querySelector(".reel-arc").getAttribute("d") }));
  await toStep(page, 1);
  await expect.poll(async () => (await state(page)).ch).toBe(1);
  const a = await geo();
  await toStep(page, 4);
  await expect.poll(async () => (await state(page)).ch).toBe(4);
  const b = await geo();
  expect(b.kz).not.toBe(a.kz);
  expect(b.arc).not.toBe(a.arc);
  expect(b.arc).toMatch(/ 334 160$/);   // 4-тараудың бағыты (reels.ENDS)
  await page.goto("academy/research/index.html#reel");
  const dots = () => page.locator(".reel-dot").evaluateAll((d) => d.map((x) => x.style.transform));
  await toStep(page, 1);
  await expect.poll(async () => (await state(page)).ch).toBe(1);
  const d1 = await dots();
  await toStep(page, 3);
  await expect.poll(async () => (await state(page)).ch).toBe(3);
  const d3 = await dots();
  expect(d1).toHaveLength(24);
  expect(d3.filter((t, i) => t !== d1[i]).length).toBeGreaterThan(20);
});

test("Tab: тараудың сілтемесіне фокус түссе, сахна сол тарауға ауысады; қозғалыс азайтылса да жұмыс істейді", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
  await blockFonts(ctx);
  const page = await ctx.newPage();
  await page.goto("academy/design/index.html#reel");
  await expect(page.locator(".reel")).toHaveClass(/is-still/);
  await page.locator(".reel-step").nth(3).locator("a").focus();
  await expect.poll(async () => (await state(page)).ch).toBe(4);
  await toStep(page, 2);
  await expect.poll(async () => (await state(page)).ch).toBe(2);
  expect((await state(page)).on).toEqual(["2"]);
  await ctx.close();
});

test("JS жоқ: тараулар қатар тұрады, сахна соңғы тарауда", async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 800 } });
  await blockFonts(ctx);
  const page = await ctx.newPage();
  await page.goto("academy/business/index.html#reel");
  const r = await page.evaluate(() => ({
    shown: [...document.querySelectorAll(".reel-stage [data-in]")].filter((e) => getComputedStyle(e).display !== "none").map((e) => e.getAttribute("data-in")),
    vis: [...document.querySelectorAll(".reel-step")].map((s) => s.getBoundingClientRect().height > 0 && getComputedStyle(s).visibility === "visible"),
    cur: document.querySelectorAll(".reel-step.is-cur").length,
  }));
  expect(r.shown).toEqual(["5"]);
  expect(r.vis).toEqual([true, true, true, true, true]);
  expect(r.cur).toBe(0);
  await ctx.close();
});

test("телефон: көлденең жылжу жоқ, сахна жабысады, ағымдағы тарау сахнаның астында көрінеді; axe таза (жарық және қараңғы)", async ({ browser }) => {
  for (const scheme of ["light", "dark"]) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: scheme, hasTouch: true, isMobile: true });
    await blockFonts(ctx);
    const page = await ctx.newPage();
    for (const id of IDS) {
      await page.goto(`academy/${id}/index.html#reel`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${scheme} ${id}`).toBe(true);
      await toStep(page, 3);
      await expect.poll(async () => (await state(page)).ch, `${scheme} ${id}`).toBe(3);
      const g = await page.evaluate(() => {
        const st = document.querySelector(".reel-stage").getBoundingClientRect(), h = document.querySelectorAll(".reel-step h3")[2].getBoundingClientRect();
        return { stTop: st.top, stBottom: st.bottom, h3Top: h.top, h3Bottom: h.bottom, H: innerHeight };
      });
      expect(g.stTop, `${scheme} ${id}`).toBeLessThan(80);
      expect(g.h3Top, `${scheme} ${id}`).toBeGreaterThanOrEqual(g.stBottom - 1);
      expect(g.h3Bottom, `${scheme} ${id}`).toBeLessThan(g.H);
      // .reveal.in мөлдірліктен 0,6 с ішінде шығады: axe жарты мөлдір тақырыптың түсін өлшесе, контраст қатесі жалған болады.
      // Сондықтан көрінуге кірген бөліктердің ауысуы біткенін күтеміз (тексерістің өзі өзгермейді).
      await expect.poll(() => page.evaluate(() => [...document.querySelectorAll("#reel .reveal.in")].every((e) => getComputedStyle(e).opacity === "1")), `${scheme} ${id}`).toBe(true);
      await page.addScriptTag({ content: AXE });
      const v = await page.evaluate(async () => (await axe.run(document.querySelector("#reel"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
        .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
      expect(v, `${scheme} ${id}`).toEqual([]);
    }
    await ctx.close();
  }
});
