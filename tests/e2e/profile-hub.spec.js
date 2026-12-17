// © 2026 AO17 командасы. All Rights Reserved.
// «Профиль» бөлімдер орталығы (profile.html .ph, tools/profile_hub.py).
// Тексереміз: төрт топ бар беттерге апарады, «Түс пен қаріп» шапкадағы сол баптаулар панелін ашып, түнгі режимді қосады,
// «Пікір қалдыру» футердегі сол форманы ашады, мектеп/серіктес беттері жабық тізімде, бұрынғы кабинет пен көшіру орнында,
// телефонда көлденең айналу жоқ.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { ROOT, blockFonts, collectErrors, addAxe } = require("../support/helpers");

test("профиль: бөлімдер орталығы, баптаулар мен пікір батырмалары жұмыс істейді", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.goto("profile.html");
  const ph = page.locator("nav.ph");
  await expect(ph.locator(".ph-g h2")).toHaveText(["Менің жетістіктерім", "Оқушы және мұғалім", "Баптаулар", "AO17 туралы"]);
  for (const h of await ph.locator("a.ph-item:not(.fb-open), .ph-more a").evaluateAll((as) => as.map((a) => a.getAttribute("href")))) {
    if (h.startsWith("#")) await expect(page.locator(h), h).toHaveCount(1);
    else expect(fs.existsSync(path.join(ROOT, h)), h).toBe(true);
  }
  await expect(ph.locator('a[href="yurt.html"]')).toHaveCount(1);
  await expect(ph.locator('a[href="alash.html"]')).toHaveCount(1);
  // мектеп, серіктес, инвестор - екінші қатарда, жабық
  await expect(ph.locator(".ph-more")).not.toHaveAttribute("open", "");
  await expect(ph.locator('.ph-more a[href="partners.html"]')).toBeHidden();
  // кабинет пен көшіру бұрынғыдай
  await expect(page.locator("#cabinet .cab-stats")).toBeVisible();
  await expect(page.locator("#profile-h")).toHaveCount(1);
  // «Түс пен қаріп» шапкадағы панельді ашады, түнгі режим сақталады
  await ph.locator(".ph-prefs").click();
  const panel = page.locator(".prefs-panel.open");
  await expect(panel).toBeVisible();
  await panel.locator('button[data-th="dark"]').click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(await page.evaluate(() => localStorage.getItem("theme"))).toBe("dark");
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  // «Пікір қалдыру» - сол кері байланыс формасы
  // feedback.js бет бос тұрғанда жүктеледі (main.js), сондықтан жүктелгенше қайталап басамыз
  const fb = page.locator(".fb-modal .fb-box h3");
  await expect(async () => {
    await ph.locator(".fb-open").click();
    await expect(fb).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 15000 });
  await expect(fb).toHaveText("💬 Пікір қалдыру");
  await page.keyboard.press("Escape");
  await expect(page.locator(".fb-modal")).toHaveCount(0);
  await addAxe(page);
  const v = await page.evaluate(async () => (await axe.run(document.querySelector("nav.ph"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
    .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
  expect(v).toEqual([]);
  expect(errs).toEqual([]);
});

test("профиль: телефонда көлденең айналу жоқ, батырмалар 44px", async ({ browser }) => {
  for (const theme of ["light", "dark"]) {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, colorScheme: theme, hasTouch: true, isMobile: true });
    await blockFonts(ctx);
    const page = await ctx.newPage();
    const errs = collectErrors(page);
    await page.goto("profile.html");
    await page.locator(".ph-more summary").tap();
    await expect(page.locator('.ph-more a[href="partners.html"]')).toBeVisible();
    const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    expect(m.sw, theme).toBeLessThanOrEqual(m.cw);
    for (const a of await page.locator("nav.ph .ph-item, nav.ph .ph-more a, nav.ph summary").all()) {
      const b = await a.boundingBox();
      expect(Math.min(b.width, b.height)).toBeGreaterThanOrEqual(44);
    }
    expect(errs).toEqual([]);
    await ctx.close();
  }
});
