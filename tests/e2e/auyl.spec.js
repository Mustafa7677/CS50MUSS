// Ауыл режимі (auyl.html, assets/js/ao-auyl.js): мұғалім тапсырманы QR-кодпен береді, оқушының құрылғысына жазылады.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const { blockFonts, collectErrors } = require("../support/helpers");

test.beforeEach(async ({ context }) => { await blockFonts(context); });

test("мұғалім тапсырма QR-кодын жасайды, оқушы сілтемемен қабылдайды және орындалуын көреді", async ({ page }) => {
  const errs = collectErrors(page);
  await page.goto("auyl.html");
  await page.fill('[data-au-form] [name="t"]', "Циклдер");
  await page.fill('[data-au-form] [name="c"]', "9 Ә");
  await page.selectOption("[data-au-course]", "x");
  await page.check('[data-au-items] input[value="x:week-1"]');
  await page.check('[data-au-items] input[value="x:week-2"]');
  await page.click('[data-au-form] button[type="submit"]');
  await expect(page.locator(".au-qrimg svg")).toBeVisible();
  const link = await page.inputValue(".au-link");
  expect(link).toMatch(/\/auyl\.html#task=KZT1\./);   // оқушы бірден өз тапсырмаларының бетіне түседі

  await page.evaluate(() => localStorage.setItem("cs50kz:progress", JSON.stringify({ read: { "week-1": true }, quiz: {} })));
  await page.goto("index.html" + link.slice(link.indexOf("#")));   // бұрын басылған кодтар басты бетке апарады: олар да жұмыс істейді
  await expect.poll(() => page.evaluate(() => (JSON.parse(localStorage.getItem("ao17:auyl:tasks") || "[]")).length)).toBe(1);
  expect(page.url()).not.toContain("task=");
  await page.goto("auyl.html#my");
  const task = page.locator(".au-task");
  await expect(task).toContainText("Циклдер");
  await expect(task.locator(".au-progress")).toContainText("1/2");
  expect(errs).toEqual([]);
});

test("жарамсыз тапсырма коды сақталмайды", async ({ page }) => {
  await page.goto("index.html#task=KZT1.bm90LWpzb24");
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => localStorage.getItem("ao17:auyl:tasks"))).toBeNull();
});

test("академия сабағы тапсырмада: форматтары көрінеді, «фильм + тест» екеуі біткенде ғана орындалады, өшіруді қайтаруға болады", async ({ page }) => {
  const errs = collectErrors(page);
  await page.goto("auyl.html?lesson=business/b01#give");
  await expect(page.locator("[data-au-chosen]")).toContainText("Мәселеден бастау");
  await page.selectOption("[data-au-course]", "python");
  await page.check('[data-au-items] input[value="python:week-2"]');
  await page.check("[data-au-film] input");
  await page.click('[data-au-form] button[type="submit"]');
  await expect(page.locator(".au-qrimg svg")).toBeVisible();
  const link = await page.inputValue(".au-link");
  await page.evaluate(() => localStorage.setItem("ao17:business", JSON.stringify({ lessons: { b01: { quiz: true } } })));
  await page.goto("academy/business/b01.html"); await page.goto(link);
  const task = page.locator(".au-task");
  await expect(task.locator(".au-progress")).toContainText("0/2");
  await expect(task.locator('.au-fm a[href*="academy/business/b01.html#"]').first()).toBeVisible();
  await page.evaluate(() => localStorage.setItem("ao17:business", JSON.stringify({ lessons: { b01: { quiz: true } }, fmt: { w: { b01: { f: 1 } } } })));
  await page.reload();
  await expect(task.locator(".au-progress")).toContainText("1/2");
  await task.locator(".au-del").click();
  await expect(task).toHaveCount(0);
  await page.locator("[data-au-undo]").click();
  await expect(task).toHaveCount(1);
  expect(errs).toEqual([]);
});

test("каталогта жоқ сабағы бар код қабылданбайды", async ({ page }) => {
  await page.goto("auyl.html#task=KZT1." + Buffer.from(JSON.stringify({ v: 1, t: "<img src=x>", k: ["business:b99", "nope:x"] })).toString("base64url"));
  await expect(page.locator("[data-ready]").first()).toBeAttached();
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => localStorage.getItem("ao17:auyl:tasks"))).toBeNull();
  await expect(page.locator(".au-task")).toHaveCount(0);
});

test("академия бумасы: көлемі алдымен, сосын жүктеу; сервер өшкенде сабақ, оның ойыны мен дауысы ашылады; өшірсе, орны босайды", async ({ browser }) => {
  test.setTimeout(150_000);
  const port = 5400 + Math.floor(Math.random() * 500);
  const srv = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1", "--directory", path.resolve(__dirname, "../..")], { stdio: "ignore" });
  try {
    const B = `http://127.0.0.1:${port}/`;
    for (let i = 0; i < 40; i++) { try { await fetch(B + "sw.js"); break; } catch (e) { await new Promise((r) => setTimeout(r, 150)); } }
    const c = await browser.newContext(); await blockFonts(c);
    const p = await c.newPage(), keys = () => p.evaluate(async () => (await caches.keys()).filter((k) => k.startsWith("ao17-pack")).sort());
    await p.goto(B + "auyl.html#pack");
    await expect(p.locator("[data-ready]").first()).toBeAttached();
    await p.selectOption("[data-au-ac]", "business");
    await p.click("[data-au-size]");
    await expect(p.locator("[data-au-go]")).toHaveText(/^Жүктеу, \d+(,\d)? (КБ|МБ)$/, { timeout: 60_000 });
    expect(await keys()).toEqual([]);                      // көлемін көру ештеңе сақтамайды
    await p.click("[data-au-go]");
    await expect(p.locator(".au-have")).toContainText("Бизнес мектебі", { timeout: 90_000 });
    expect(await keys()).toEqual(["ao17-pack-a-business", "ao17-pack-au-business", "ao17-pack-base"]);
    await p.evaluate(async () => { await navigator.serviceWorker.register("sw.js"); await navigator.serviceWorker.ready; for (let i = 0; i < 100 && !navigator.serviceWorker.controller; i++) await new Promise((r) => setTimeout(r, 100)); });
    srv.kill();
    await new Promise((r) => setTimeout(r, 500));
    await p.goto(B + "academy/business/b05.html");
    await expect(p.locator("h1").first()).toBeVisible();
    await p.goto(B + "academy/business/b01.html");
    expect(await p.evaluate(async () => { const r = []; for (const u of ["ao-wings-games.js", "ao-wings-class.js"]) r.push((await fetch("../../assets/js/" + u)).ok); return r; })).toEqual([true, true]);
    expect(await p.evaluate(() => new Promise((ok) => { const a = new Audio(document.querySelector("#wp-a audio").src); a.addEventListener("canplaythrough", () => ok(a.duration > 10), { once: true }); a.addEventListener("error", () => ok(false), { once: true }); a.load(); }))).toBe(true);
    await p.goto(B + "auyl.html#pack");
    await expect(p.locator(".au-have")).toBeVisible();
    await p.locator(".au-have [data-del]").click();
    await expect.poll(keys).not.toContain("ao17-pack-a-business");
    expect(await keys()).not.toContain("ao17-pack-au-business");
    await c.close();
  } finally { srv.kill(); }
});

test("бума: байланыс үзілсе, жүктелгені қалады, қайта басқанда жалғасады", async ({ page, context }) => {
  test.setTimeout(120_000);
  let cut = false;
  await context.route(/academy\/business\/b0[5-9]\.html/, (r) => (cut ? r.abort() : r.continue()));
  await page.goto("auyl.html#pack");
  await expect(page.locator("[data-ready]").first()).toBeAttached();
  await page.selectOption("[data-au-ac]", "business");
  await page.click("[data-au-size]");
  await expect(page.locator("[data-au-go]")).toBeVisible({ timeout: 60_000 });
  const n = async () => page.evaluate(async () => (await (await caches.open("ao17-pack-a-business")).keys()).length);
  cut = true;
  await page.click("[data-au-go]");
  await expect(page.locator("[data-au-run]")).toBeHidden({ timeout: 60_000 });
  await expect(page.locator("[data-au-packinfo]")).toContainText("5 файл алынбады");
  const got = await n();
  cut = false;
  await page.locator("#pack").getByRole("button", { name: "Жалғастыру" }).click();
  await expect(page.locator("[data-au-packinfo]")).toContainText("Бизнес мектебі сақталды", { timeout: 60_000 });
  expect(await n()).toBe(got + 5);
  for (const f of ["b05", "b09"]) expect(await page.evaluate(async (f) => !!(await caches.match(new URL(`academy/business/${f}.html`, location.href).href)), f)).toBe(true);
});

test("360px: көлденең жылжымайды, axe таза (ашық, қараңғы)", async ({ browser }) => {
  const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
  for (const theme of ["light", "dark"]) {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, reducedMotion: "reduce" });
    await blockFonts(ctx);
    await ctx.addInitScript((t) => localStorage.setItem("theme", t), theme);
    const page = await ctx.newPage();
    await page.goto("auyl.html?lesson=business/b01#give");
    await expect(page.locator("[data-au-chosen]")).toContainText("Мәселеден бастау");
    await page.click('[data-au-form] button[type="submit"]');
    await expect(page.locator(".au-qrimg svg")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.addScriptTag({ content: AXE });
    expect(await page.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
      .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes[0].html.slice(0, 140)}`)), theme).toEqual([]);
    await ctx.close();
  }
});

test("бүлінген жад: тапсырма тізімі, прогресс, бума жазбасы бөгде болса да, бет толық ашылады", async ({ page }) => {
  const errs = collectErrors(page);
  await page.addInitScript(() => { localStorage.setItem("ao17:packs", '{"business":null,"x":3}'); localStorage.setItem("cs50kz:progress", "[1]"); localStorage.setItem("ao17:business", '"q"'); });
  for (const bad of ["{}", '"x"', "5", '[null,1,"a",{}]', "{бұзық"]) {
    await page.addInitScript((v) => localStorage.setItem("ao17:auyl:tasks", v), bad);
    await page.goto("auyl.html");
    await expect(page.locator(".auyl[data-ready]"), bad).toBeVisible();
    await expect(page.locator("[data-au-mine] .au-empty")).toBeVisible();
    expect(await page.locator("[data-au-course] option").count()).toBeGreaterThan(30);
  }
  expect(errs).toEqual([]);
});

test("бума: тексеру кезінде бір файл жауап бермесе, толық емес көлем көрсетілмейді, жүктеу ұсынылмайды", async ({ page, context }) => {
  let down = true;
  await context.route("**/academy/business/b05.html", (r) => (down ? r.fulfill({ status: 503, body: "" }) : r.continue()));
  await page.goto("auyl.html?lesson=business/b01");
  await expect(page.locator(".auyl[data-ready]")).toBeVisible();
  await expect(page.locator("[data-au-ac]")).toHaveValue("business");
  await page.locator("[data-au-size]").click();
  await expect(page.locator("[data-au-packinfo]")).toContainText("байланыс үзілді", { timeout: 30_000 });
  await expect(page.locator("[data-au-plan]")).toBeHidden();
  down = false;
  await page.locator("[data-au-size]").click();
  await expect(page.locator("[data-au-go]")).toContainText("Жүктеу, ", { timeout: 30_000 });
});
