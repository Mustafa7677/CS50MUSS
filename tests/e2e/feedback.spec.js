const { test, expect } = require("@playwright/test");
const { blockFonts, routeSupabase, collectErrors } = require("../support/helpers");

async function selectText(page, selector) {
  await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    el.scrollIntoView({ block: "center" });
    const r = document.createRange();
    r.selectNodeContents(el);
    const s = getSelection(); s.removeAllRanges(); s.addRange(r);
  }, selector);
}

test("мәтінді белгілегенде «Қатені хабарлау» батырмасы шықпайды; футер арқылы бұлт жоқ болса GitHub issue ұсынылады", async ({ page, context }) => {
  await blockFonts(context);
  await context.route(/supabase\.co/, (r) => r.abort());
  const errs = collectErrors(page);
  await page.goto("lectures/week-1.html");
  await page.waitForFunction(() => window.CS50KZ_FEEDBACK);
  await selectText(page, "#intro ~ p");
  await page.waitForTimeout(300);
  await expect(page.locator(".fb-fab")).toHaveCount(0); // белгілегенде ештеңе шықпайды
  await page.locator(".fb-open").first().click();
  await expect(page.locator(".fb-where")).toContainText("lectures/week-1.html");
  await page.click(".fb-send");
  await expect(page.locator(".fb-result.bad")).toContainText("Хабарламаны жазыңыз");
  await page.fill(".fb-msg", "Бұл жерде «бастапқы код» деген дұрысырақ.");
  await page.click(".fb-send");
  const link = page.locator(".fb-result.bad a");
  await expect(link).toBeVisible();
  const href = decodeURIComponent(await link.getAttribute("href"));
  expect(href).toContain("github.com/Mustafa7677/CS50MUSS/issues/new");
  expect(href).toContain("lectures/week-1.html");
  expect(href).toContain("бастапқы код");
  expect(errs.filter((e) => !/supabase/.test(e))).toEqual([]);
});

test("футердегі «Пікір қалдыру» және бұлтқа жіберу", async ({ page, context }) => {
  test.skip(!process.env.CLOUD_MOCK, "CLOUD_MOCK орнатылмаған");
  await blockFonts(context);
  await routeSupabase(context, process.env.CLOUD_MOCK);
  const errs = collectErrors(page);
  await page.goto("index.html");
  await page.waitForFunction(() => window.CS50KZ_FEEDBACK);
  await page.click(".fb-open");
  await expect(page.locator('.fb-kinds input[value="idea"]')).toBeChecked();
  await page.fill(".fb-msg", "Керемет сайт! Тағы бір детектив қосыңыз.");
  await page.click(".fb-send");
  await expect(page.locator(".fb-result.ok")).toContainText("Рахмет");
  expect(await page.evaluate(() => !!JSON.parse(localStorage.getItem("cs50kz:used")).feedback)).toBe(true);
  expect(errs).toEqual([]);
});

test("сервер шектеуге жеткенде (54000) - «бірнеше минуттан кейін қайталаңыз», GitHub сілтемесі қалады; өтінім формасында да", async ({ page, context }) => {
  await blockFonts(context);
  const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
  let sent = 0;
  await context.route(/supabase\.co\/rest\/v1\/rpc\/cs50kz_feedback_send/, (r) => {
    if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: CORS });
    sent++;
    return r.fulfill({ status: 400, contentType: "application/json", headers: CORS, body: JSON.stringify({ code: "54000", message: "too many messages, try later" }) });
  });
  const errs = collectErrors(page);
  await page.goto("index.html");
  await page.waitForFunction(() => window.CS50KZ_FEEDBACK);
  await page.click(".fb-open");
  await page.fill(".fb-msg", "Тағы бір ұсыныс");
  await page.click(".fb-send");
  await expect(page.locator(".fb-result.bad")).toContainText("Бірнеше минуттан кейін қайталаңыз");
  await expect(page.locator(".fb-result.bad a")).toHaveAttribute("href", /github\.com\/Mustafa7677\/CS50MUSS\/issues\/new/);
  await expect(page.locator(".fb-send")).toHaveText("Қайта жіберу");
  expect(sent).toBe(1);
  // мектеп өтінімі (schools.html): сол түсіндірме
  await page.goto("schools.html");
  const f = page.locator(".inv-form").first();
  await f.locator('input[name="org"]').fill("№ 1 мектеп");
  await f.locator('input[name="contact"]').fill("+7 700 000 00 00");
  await f.locator('button[type="submit"]').click();
  await expect(f.locator(".inv-result.bad")).toContainText("Бірнеше минуттан кейін қайталаңыз");
  expect(errs).toEqual([]);
});
