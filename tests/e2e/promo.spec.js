// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// Промо-ролик (film/promo/, бейне: assets/video/ao17-promo.mp4, жинау: tools/make_promo.py). Тексереміз: бетте бейне мен постер,
// файл MP4 болып беріледі, «Қосу» батырмасы бейнені бастайды не (кодек жоқ браузерде) қайта көрінеді, жүктеу сілтемесі,
// басты бет пен Афишадан сілтеме бар, телефонда бет көлденең айналмайды.
const { test, expect } = require("@playwright/test");
const { blockFonts } = require("../support/helpers");

test.beforeEach(async ({ context }) => { await blockFonts(context); });

test("промо беті: бейне, постер, MP4 файл, жүктеу сілтемесі", async ({ page, request }) => {
  await page.goto("film/promo/");
  await expect(page.locator("h1")).toHaveText("AO17: Шақыру жалғасады");
  const v = page.locator("video#promo");
  await expect(v).toBeVisible();
  await expect(v).toHaveAttribute("poster", "../../assets/video/ao17-promo-poster.jpg");
  await expect(v.locator("source")).toHaveAttribute("type", "video/mp4");
  const poster = await request.get("assets/video/ao17-promo-poster.jpg");
  expect(poster.ok()).toBeTruthy();
  const mp4 = await request.get("assets/video/ao17-promo.mp4");
  expect(mp4.ok()).toBeTruthy();
  const body = await mp4.body();
  expect(body.length).toBeGreaterThan(500000);
  expect(body.subarray(4, 8).toString("latin1")).toBe("ftyp");
  await expect(page.locator('a[download="AO17-promo.mp4"]')).toHaveAttribute("href", "../../assets/video/ao17-promo.mp4");
  await expect(page.locator(".pr-acts a.gold")).toHaveAttribute("href", "../../academies.html");
  // роликтегі сандар түсірілген күнге тиесілі: бет күнін айтады, өзі ескі санды қайталамайды
  await expect(page.locator(".pr-date")).toContainText("2026 жылғы 17 желтоқсанда");
  await expect(page.locator('meta[name="description"]')).not.toHaveAttribute("content", /34 академия/);
});

test("«Қосу» батырмасы: басқанда жасырылады, ойнатылмаса қайта шығады", async ({ page }) => {
  await page.goto("film/promo/");
  const btn = page.locator(".pr-play");
  await expect(btn).toBeVisible();
  await page.evaluate(() => {
    const v = document.getElementById("promo");
    const orig = v.play.bind(v);
    v.play = () => { window.__promoPlay = true; return orig(); };
  });
  await btn.click();
  expect(await page.evaluate(() => window.__promoPlay)).toBe(true);
  // H.264 кодегі бар браузерде ролик жүреді (батырма жасырын); кодексіз Chromium-да play() бас тартады - батырма қайта көрінеді.
  await page.waitForTimeout(500);
  const playing = await page.evaluate(() => !document.getElementById("promo").paused);
  if (playing) await expect(btn).toBeHidden();
  else await expect(btn).toBeVisible();
});

test("сілтемелер: AO17 әлемінен, жаңалықтардан және Афишадан промо бетке", async ({ page }) => {
  await page.goto("world.html");
  await expect(page.locator('#cinema a.hh-wcard[href="film/promo/"]')).toBeVisible();
  await page.goto("platform.html");
  await expect(page.locator('.pl-news ol a[href="film/promo/"], .pl-news details a[href="film/promo/"]')).toContainText("Шақыру жалғасады");
  await expect(page.locator('.pl-shows a[href="film/promo/"]')).toContainText("Шақыру жалғасады");
  await page.goto("posters.html");
  const a = page.locator('#promo + .ps-promo a[href="film/promo/"]');
  await expect(a).toBeVisible();
  await expect(a.locator("img")).toHaveAttribute("src", "assets/video/ao17-promo-poster.jpg");
});

test("телефонда (360px) бет көлденең айналмайды", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("film/promo/");
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(over).toBeLessThanOrEqual(0);
  await expect(page.locator("video#promo")).toBeVisible();
});
