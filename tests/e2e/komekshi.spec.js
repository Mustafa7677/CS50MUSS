// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды.
// AO17 «Мұғалімнің көмекшісі» (komekshi.html, assets/js/ao-komekshi.js): төрт құжат тест банкінен жасалады, нөмір бірдей болса құжат бірдей,
// мұғалімнің деректері тек осы құрылғыда сақталады, Мұғалім беті сілтеме береді, 360px-те көлденең жылжымайды, axe таза.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const { blockFonts, collectErrors } = require("../support/helpers");

const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
test.beforeEach(async ({ context }) => { await blockFonts(context); });

test("жұмыс парағы: 5 сұрақ, жауап кілті; бір нөмір - бір құжат; деректер сақталады", async ({ page }) => {
  const errs = collectErrors(page);
  await page.goto("komekshi.html");
  const km = page.locator(".km");
  await expect(km.locator("[name=topic] option").first()).toBeAttached();
  await km.locator("[name=course]").selectOption("python");
  await km.locator("[name=n]").fill("5");
  await km.locator("[name=seed]").fill("123");
  await km.locator("[name=school]").fill("№5 мектеп");
  await km.getByRole("button", { name: "Дайындау" }).click();
  await expect(km.locator(".km-out .km-qs").first().locator(":scope > li")).toHaveCount(5);
  await expect(km.locator(".km-key .km-k")).toContainText("1");
  await expect(km.locator(".km-school").first()).toContainText("№5 мектеп");
  await expect(km.locator(".km-print")).toBeVisible();
  const first = await km.locator(".km-q").first().innerText();
  await km.getByRole("button", { name: "Дайындау" }).click();
  await expect(km.locator(".km-q").first()).toHaveText(first);
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem("ao17:komekshi"))).school).toBe("№5 мектеп");
  await page.reload();
  await expect(km.locator("[name=school]")).toHaveValue("№5 мектеп");
  await expect(km.locator("[name=course]")).toHaveValue("python");
  expect(errs).toEqual([]);
});

test("шығу парағы екеу, бақылау жұмысы A мен B, ҚМЖ кезеңдерімен", async ({ page }) => {
  await page.goto("komekshi.html");
  const km = page.locator(".km");
  await expect(km.locator("[name=topic] option").first()).toBeAttached();
  await km.locator("input[name=kind][value=exit]").check();
  await km.getByRole("button", { name: "Дайындау" }).click();
  await expect(km.locator(".km-exit")).toHaveCount(2);
  await expect(km.locator(".km-exit").first().locator(".km-qs > li")).toHaveCount(3);
  const sheets = async () => (await page.pdf({ preferCSSPageSize: true })).toString("latin1");
  expect(((await sheets()).match(/\/Type\s*\/Page[^s]/g) || []).length).toBe(2);   // екі парақша бір А4-те, екінші бет - жауап кілті
  await km.locator("input[name=kind][value=test]").check();
  await km.getByRole("button", { name: "Дайындау" }).click();
  await expect(km.locator(".km-dh h2")).toHaveText(["Бақылау жұмысы · A нұсқа", "Бақылау жұмысы · B нұсқа"]);
  await expect(km.locator(".km-key")).toHaveCount(2);
  await km.locator("input[name=kind][value=plan]").check();
  await km.locator("[name=minutes]").fill("40");
  await km.getByRole("button", { name: "Дайындау" }).click();
  await expect(km.locator(".km-steps tbody tr")).toHaveCount(6);
  await expect(km.locator(".km-plan h3").first()).toContainText("40 минут");
  const mins = await km.locator(".km-steps tbody th small").allInnerTexts();
  expect(mins.reduce((s, t) => s + parseInt(t, 10), 0)).toBe(40);
});

test("Мұғалім беті көмекшіге апарады; 360px; axe таза", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, reducedMotion: "reduce" });
  await blockFonts(ctx);
  const page = await ctx.newPage();
  await page.goto("teacher.html");
  await expect(page.locator('.t-km a[href="komekshi.html"]')).toBeVisible();
  await expect(page.locator('.t-km a[href="komekshi.html?lesson=business/b01"], .t-km a[href="academy/business/b01.html?taqta=1"]')).toHaveCount(2);
  await page.goto("komekshi.html");
  const km = page.locator(".km");
  await expect(km.locator("[name=topic] option").first()).toBeAttached();
  await km.locator("input[name=kind][value=plan]").check();
  await km.getByRole("button", { name: "Дайындау" }).click();
  await expect(km.locator(".km-plan")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.addScriptTag({ content: AXE });
  const v = await page.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
    .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
  expect(v).toEqual([]);
  await ctx.close();
});

test("академия сабағы: ?lesson= бірден жоспар ашады, 20 минутқа ауысады, түзетіледі, 1-2 бетке сыяды; ештеңе сұратпай сақталмайды", async ({ page }) => {
  test.setTimeout(90_000);
  const errs = collectErrors(page);
  await page.goto("komekshi.html?lesson=business/b01");
  const km = page.locator(".km"), sheet = km.locator("[data-km-sheet]");
  await expect(sheet.locator("h2")).toHaveText("Мәселеден бастау");
  await expect(km.locator("[name=course]")).toHaveValue("a:business");
  await expect(km.locator("[name=topic]")).toHaveValue("b01");
  const sum = async () => (await sheet.locator("tbody th small").allInnerTexts()).reduce((s, t) => s + parseInt(t, 10), 0);
  expect(await sum()).toBe(45);
  for (const t of ["Жеңілірек", "Күрделірек", "Үй тапсырмасы", "Шығу сұрақтары және кілті"]) await expect(sheet.getByRole("heading", { name: t })).toBeVisible();
  await expect(sheet.locator(".km-qr svg")).toBeVisible();
  await expect(km.locator('.km-links a[href$="academy/business/b01.html?taqta=45"]')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("ao17:komekshi"))).toBeNull();
  // ҚМЖ: бағалау мен ресурстар бағаны бар; бөлім мен мақсаттың коды бос, түзету батырмасынсыз да жазылады
  await expect(sheet.locator("thead th")).toHaveText(["Кезең, уақыт", "Педагогтің әрекеті", "Оқушының әрекеті", "Бағалау", "Ресурстар"]);
  const goal = sheet.getByRole("textbox", { name: "Оқу бағдарламасына сәйкес оқыту мақсаты (коды)" });
  await expect(goal).toHaveText("");
  await goal.click(); await page.keyboard.type("9.1.2.3");
  await expect(goal).toHaveText("9.1.2.3");
  // Түзету баспаға сол күйі шығады
  await km.getByRole("button", { name: "Мәтінін түзету" }).click();
  await sheet.locator("h2").click();
  await page.keyboard.press("End"); await page.keyboard.type(" (9 Ә)");
  await expect(sheet.locator("h2")).toHaveText("Мәселеден бастау (9 Ә)");
  await km.getByRole("button", { name: "Түзетіп болдым" }).click();
  expect(await sheet.getAttribute("contenteditable")).toBeNull();
  const pages = async () => ((await page.pdf({ preferCSSPageSize: true })).toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
  expect(await pages()).toBeLessThanOrEqual(2);
  await km.locator("[name=len][value='20']").check();
  await km.getByRole("button", { name: "Дайындау" }).click();
  await expect(sheet.locator(".km-sub")).toContainText("20 минуттық");
  await expect(goal).toHaveText("9.1.2.3");   // сол сабақ қайта құрылды: мұғалім жазған жол жоғалмайды
  expect(await sum()).toBe(20);
  expect(await pages()).toBeLessThanOrEqual(2);
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem("ao17:komekshi"))).topic).toBe("b01");
  expect(errs).toEqual([]);
});

test("форматы жоқ сабаққа да жоспар бар; академия тестінен жұмыс парағы; жат мекенжай елеусіз қалады", async ({ page }) => {
  await page.goto("komekshi.html?lesson=security/sec-1-caesar&min=20");
  const km = page.locator(".km");
  await expect(km.locator("[data-km-sheet] .km-sub")).toContainText("20 минуттық");
  await expect(km.locator("[data-km-sheet] tbody")).not.toContainText("Комикс");
  await expect(km.locator(".km-links a", { hasText: "Тақта режимі" })).toHaveCount(0);
  await km.locator("input[name=kind][value=work]").check();
  await km.locator("[name=n]").fill("4");
  await km.getByRole("button", { name: "Дайындау" }).click();
  await expect(km.locator(".km-out .km-qs").first().locator(":scope > li")).toHaveCount(4);
  await page.goto("komekshi.html?lesson=business/../../x");
  await expect(page.locator(".km[data-ready], .km [data-ready], [data-ready]").first()).toBeAttached();
  await expect(km.locator(".km-out")).toBeHidden();
  await expect(km.locator("[name=course]")).toHaveValue("a:security");   // соңғы таңдау есте, жат мекенжай оны өзгертпейді
});

test("академия жоспары 360px-те, қараңғы түсте: жылжымайды, axe таза", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, reducedMotion: "reduce" });
  await blockFonts(ctx);
  await ctx.addInitScript(() => localStorage.setItem("theme", "dark"));
  const page = await ctx.newPage();
  await page.goto("komekshi.html?lesson=trading/t01");
  await expect(page.locator("[data-km-sheet] .km-qr svg")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.addScriptTag({ content: AXE });
  expect(await page.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
    .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes[0].html.slice(0, 140)}`))).toEqual([]);
  await ctx.close();
});

test("жоспардағы кілттің әрпі тақтадағы дұрыс нұсқаның әрпімен бірдей; табылмаған сабақ туралы айтылады", async ({ page }) => {
  await page.goto("komekshi.html?lesson=business/b01");
  const keys = (await page.locator(".km-keys li p").allInnerTexts()).map((t) => /Кілті: ([A-E])\./.exec(t)[1]);
  expect(keys.length).toBe(3);
  await page.goto("academy/business/b01.html?taqta=20");
  await page.locator('[data-wta="begin"]').click();
  await page.locator('.wt-rail [aria-label^="Шығу сұрақтары"]').click();
  for (const k of keys) {
    await page.keyboard.press("PageDown");
    await expect(page.locator(".wt-s li.is-ok .wt-l")).toHaveText(k);
    await page.keyboard.press("PageDown");
  }
  await page.goto("komekshi.html?lesson=foo/bar");
  await expect(page.locator(".km-msg")).toContainText("табылмады");
  // Тесті жоқ сабақ: алдыңғы құжат экранда да, баспада да қалмайды
  const form = page.locator(".km-form");
  await form.locator("[name=course]").selectOption("a:business");
  await form.locator("[type=submit]").click();
  await expect(page.locator(".km-out")).toBeVisible();
  await form.locator("[name=course]").selectOption("a:codeexam");
  await expect(form.locator("[name=topic] option").first()).not.toHaveText(/Мәселеден бастау|Жүктеліп/);
  await form.locator("[name=topic]").selectOption({ index: 4 });
  await form.locator("[type=submit]").click();
  await expect(page.locator(".km-msg")).toContainText("дайын тест сұрағы жоқ");
  await expect(page.locator(".km-out")).toBeHidden();
  await expect(page.locator(".km-print")).toBeHidden();
});

test("жарияланған сайт, кірмеген мұғалім: курстар жабық, себебі мен кіру сілтемесі айтылады, академиядан бәрі жасалады", async ({ page }) => {
  await page.addInitScript(() => { window.AO_GATED = ["assets/data/quiz.js"]; });   // tools/gate.py dist-те осылай қояды
  await page.route("**/assets/data/quiz.js", (r) => r.fulfill({ status: 404, body: "" }));
  await page.goto("komekshi.html");
  const km = page.locator(".km");
  await expect(page.locator("[data-ready]")).toBeAttached();
  await expect(km.locator("[name=course]")).toHaveValue(/^a:/);
  expect(await km.locator("optgroup").last().evaluate((g) => [g.label, g.disabled])).toEqual(["Курстар - кіру керек", true]);
  await expect(km.locator(".km-lock")).toContainText("мұғалімнің сыныбына қосылған аккаунтпен ашылады");
  await expect(km.locator('.km-lock a[href*="login.html"]')).toBeVisible();
  await km.getByRole("button", { name: "Дайындау" }).click();
  await expect(km.locator(".km-out .km-qs > li").first()).toBeVisible();
  await expect(km.locator(".km-msg")).not.toContainText("сұрақ жоқ");
});

test("қағаз: атаулы бет тек сертификатта - жатық, жиексіз, бір парақ; сабақ пен үй тапсырмасының QR-парағы тік А4", async ({ page }) => {
  const print = async () => { const s = (await page.pdf({ preferCSSPageSize: true })).toString("latin1"); return [...s.matchAll(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)/g)].map((m) => (+m[1] > +m[2] ? "жатық" : "тік")); };
  await page.goto("certificate.html");
  expect(await print()).toEqual(["жатық"]);
  await page.goto("academy/certificate.html");   // сертификат әлі ашылмаған: ақ жатық парақ емес, түсіндірмесі бар тік бет
  expect(new Set(await print())).toEqual(new Set(["тік"]));
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("[data-cert-gate]")).toBeVisible();
  // Қараңғы бас бөлік қағазда: өрнек қабаты мәтінді жаппайды, ақ жазуы қара болады
  const ink = (s) => page.locator(s).first().evaluate((h) => [getComputedStyle(h, "::before").display, getComputedStyle(h, "::after").display, getComputedStyle(h.querySelector("h1")).color]);
  await page.goto("lectures/week-1.html");
  expect(await ink(".lecture-head")).toEqual(["none", "none", "rgb(0, 0, 0)"]);
  await page.goto("academy/business/index.html");
  expect(await ink(".acx-hero")).toEqual(["none", "none", "rgb(0, 0, 0)"]);
  await page.emulateMedia({ media: null });
  await page.goto("academy/business/b01.html");
  expect(new Set(await print())).toEqual(new Set(["тік"]));
  await page.goto("auyl.html?lesson=business/b01#give");
  await page.evaluate(() => { window.print = () => {}; });
  await page.locator("[data-au-form] [name=m]").fill("Дәптерге үш мысал жаз");
  await page.locator("[data-au-form] [type=submit]").click();
  await expect(page.locator(".au-qrimg svg")).toBeVisible();
  await expect(page.locator("[data-au-qr] .au-qn")).toHaveText("Дәптерге үш мысал жаз");
  await page.evaluate(() => document.body.classList.add("au-printing"));
  expect(await print()).toEqual(["тік"]);
});
