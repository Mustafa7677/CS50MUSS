// «Сынап көр» (assets/js/career.js, h.tries): құралдардың шағын сынақтары. Шешімдері tests/support/tries/<академия>.js: [[сабақ, құрал, async (a, page) => {...}], ...].
// Әр сынақ: бастапқы күйде және жай тиіп кеткенде орындалмайды; шешімімен орындалады; бетті жаңартқанда сақталады; құрылғыға тек 1/0 жазылады.
const { test, expect } = require("@playwright/test");
const fs = require("fs"), path = require("path"), DIR = path.join(__dirname, "../support/tries");

for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith(".js"))) {
  const id = f.slice(0, -3), LIST = require(path.join(DIR, f));
  test(`${id}: «Сынап көр» сынақтарының бәрі орындалады`, async ({ page }) => {
    test.setTimeout(30_000 + LIST.length * 12_000);
    const errs = [];
    page.on("pageerror", (e) => errs.push(e.message));
    for (const [lid, tool, solve] of LIST) {
      const at = `${lid}, ${tool}`;
      await page.goto(`/academy/${id}/${lid}.html`);
      const a = page.locator(`.mk-app[data-tool="${tool}"]`).first(), li = a.locator("xpath=following-sibling::section[contains(@class, 'mk-try')][1]//li");
      const n = await li.count();
      expect(n, `${at}: сынақ саны`).toBeGreaterThanOrEqual(2);
      await a.dispatchEvent("click");
      await a.dispatchEvent("input");
      await expect(li.and(page.locator(".is-ok")), `${at}: бастапқы күйде орындалып тұр`).toHaveCount(0);
      await solve(a, page);
      await expect(li.and(page.locator(".is-ok")), `${at}: шешіммен орындалмады`).toHaveCount(n);
      const kept = await page.evaluate(([k, t]) => JSON.parse(localStorage.getItem(k)).tries[t], [`ao17:${id}`, tool]);
      expect(kept, at).toEqual(Array(n).fill(1));
      await page.reload();
      await expect(li.and(page.locator(".is-ok")), `${at}: сақталмады`).toHaveCount(n);
    }
    expect(errs).toEqual([]);
  });
}

test("бағыттауышпен жүргізгенде жүгірткінің жолдағы мәні саналмайды, тоқтаған мәні саналады", async ({ page }) => {
  await page.goto("/academy/future/f01.html");
  const g = page.locator(".mk-app input[type=range]").first(), third = page.locator(".mk-try li").nth(2);
  await expect(g).toHaveValue("26");
  await g.focus();
  for (let i = 0; i < 6; i++) await page.keyboard.press("ArrowRight");   // 29 с жолда қалды
  await expect(g).toHaveValue("32");
  await page.waitForTimeout(1200);   // модуль 0,9 секунд тоқтауды күтеді
  await expect(third).not.toHaveClass(/is-ok/);
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowLeft");
  await expect(g).toHaveValue("29");
  await expect(third).toHaveClass(/is-ok/);
});
