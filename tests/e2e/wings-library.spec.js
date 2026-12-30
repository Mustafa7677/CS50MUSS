// «Форматтар» кітапханасы (formats.html, tools/academy/winglib.py, assets/js/ao-wings-lib.js): қойындылар мен мекенжай, JavaScript-сіз бет,
// сүзгілер, «Әлі өтпегенім», дерек файлдарының тек керегінде жүктелуі, күннің топтамасы, ойнатқыш, сілтемелердің шындығы, қолжетімділік.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "../..");
const AXE = require.resolve("axe-core/axe.min.js");
const PAGE = "/formats.html";
const SLUGS = ["koru", "tyndau", "komiks", "jagdaiat", "oiyn", "kartochka", "qural", "oqu"];
const html = fs.readFileSync(path.join(ROOT, "formats.html"), "utf8");
const DATA = JSON.parse(html.match(/<script type="application\/json" id="wlb-data">([\s\S]*?)<\/script>/)[1]);
const dataFiles = () => fs.readdirSync(path.join(ROOT, "assets/data/wings")).filter((f) => f.endsWith(".js"));
/** Барлық дерек файлын оқып, {код: F} қайтарады (браузердегі window.AO17Lib сияқты). */
function lib() {
  const window = {};
  dataFiles().sort((a, b) => a.length - b.length).forEach((f) => vm.runInNewContext(fs.readFileSync(path.join(ROOT, "assets/data/wings", f), "utf8"), { window }));
  return window.AO17Lib;
}
const panel = (page) => page.locator(".wlb-p:visible");
const errors = (page) => { const E = []; page.on("pageerror", (e) => E.push(e.message)); page.on("console", (m) => { if (m.type() === "error") E.push(m.text()); }); return E; };

test.describe("Форматтар: қойындылар", () => {
  test("бір ғана бөлім көрінеді; мекенжай, пернетақта және hashchange жұмыс істейді", async ({ page }) => {
    const E = errors(page);
    await page.goto(PAGE);
    const tabs = page.getByRole("tab");
    const n = Object.keys(DATA.f).length;
    await expect(tabs).toHaveCount(n);
    await expect(panel(page)).toHaveCount(1);
    await expect(panel(page)).toHaveAttribute("id", "koru");
    await tabs.nth(1).click();
    await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
    const second = Object.values(DATA.f)[1].s;
    await expect(page).toHaveURL(new RegExp(`#${second}$`));
    await page.keyboard.press("ArrowRight");
    await expect(tabs.nth(2)).toBeFocused();
    await expect(panel(page)).toHaveAttribute("id", Object.values(DATA.f)[2].s);
    await page.keyboard.press("End");
    await expect(tabs.nth(n - 1)).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("ArrowRight");
    await expect(tabs.nth(0)).toBeFocused();
    await page.evaluate(() => { location.hash = "#kartochka"; });
    await expect(panel(page)).toHaveAttribute("id", "kartochka");
    await page.goto(PAGE + "?1#komiks");
    await expect(panel(page)).toHaveAttribute("id", "komiks");
    await page.goto(PAGE + "?2#s");
    await expect(panel(page)).toHaveAttribute("id", "jagdaiat");
    expect(E).toEqual([]);
  });

  test("JavaScript-сіз барлық бөлім ашық, сілтемелері бар, басқару элементі жоқ", async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto(PAGE);
    const n = Object.keys(DATA.f).length;
    await expect(page.locator(".wlb-p:visible")).toHaveCount(n);
    for (const f of Object.values(DATA.f)) {
      const sec = page.locator("#" + f.s);
      expect(await sec.locator("[data-list] > li").count()).toBeGreaterThan(0);
      expect(await sec.locator("[data-list] a[href]").count()).toBeGreaterThan(0);
    }
    await expect(page.locator(".wlb select")).toHaveCount(0);
    await expect(page.locator(".wlb button:visible")).toHaveCount(0);
    await expect(page.locator("#h-mix")).toHaveText("Шағын топтама");
    await ctx.close();
  });

  test("бет жүктелгенде localStorage-ке ештеңе жазылмайды, дерек файлы мен дыбыс сұралмайды", async ({ page }) => {
    const asked = [];
    page.on("request", (r) => { if (/assets\/(data\/wings|audio)\//.test(r.url())) asked.push(r.url()); });
    await page.goto(PAGE);
    await page.waitForLoadState("networkidle");
    for (const f of Object.values(DATA.f)) { await page.locator(`[data-tab][href="#${f.s}"]`).click(); }
    expect(asked).toEqual([]);
    const keys = await page.evaluate(() => Object.keys(localStorage).filter((k) => /^ao17:(lib|[a-z0-9]+)$/.test(k)));
    expect(keys).toEqual([]);
  });
});

test.describe("Форматтар: бүлінген дерек пен мекенжай", () => {
  test("қате мекенжай мен бүлінген сақтау бетті құлатпайды", async ({ page }) => {
    const E = errors(page);
    await page.addInitScript(() => {
      localStorage.setItem("ao17:lib", '{"p":"x","last":{"src":"javascript:1","u":"javascript:alert(1)","a":"business"},"r":"тез"}');
      localStorage.setItem("ao17:business", "{бүлінген"); localStorage.setItem("ao17:finance", '{"fmt":{"w":[1,2],"srs":"жоқ"}}'); localStorage.setItem("ao17:global", "null");
    });
    for (const u of ["?a=constructor&d=__proto__#%E0%A4%A", "?d=toString#zhok", "?a=%22%3E%3Cimg%3E#k"]) {
      await page.goto(PAGE + u);
      await expect(page.getByRole("tab")).toHaveCount(Object.keys(DATA.f).length);
      await expect(panel(page)).toHaveCount(1);
      await expect(panel(page).locator("[data-list] > li").first()).toBeVisible();
      await expect(panel(page).locator('[data-s="a"]')).toHaveValue("");
    }
    await page.locator('[data-tab="a"]').click();
    await expect(page.locator("[data-resume]")).toBeHidden();
    expect(E).toEqual([]);
  });

  test("баяу желіде «Тағы көрсету» екі рет басылса, элемент қайталанбайды", async ({ page }) => {
    await page.route("**/assets/data/wings/**", async (r) => { await new Promise((ok) => setTimeout(ok, 400)); await r.continue(); });
    await page.goto(PAGE + "#qural");
    await panel(page).locator("[data-more]").evaluate((b) => { b.click(); b.click(); b.disabled = false; b.click(); });
    const items = panel(page).locator("[data-list] > li");
    await expect(items).toHaveCount(DATA.first.t + 12);
    await page.waitForTimeout(700);
    const u = await items.locator(".wlb-tx").evaluateAll((l) => l.map((x) => x.getAttribute("href")));
    expect(u.length).toBe(DATA.first.t + 12);
    expect(new Set(u).size).toBe(u.length);
  });

  test("сабақтан «Артқа» қайтқанда тізім, сүзгі және орны сол қалпында", async ({ page }) => {
    await page.goto(PAGE + "#qural");
    await panel(page).locator("[data-new]").click();
    await panel(page).locator("[data-more]").click();
    const items = panel(page).locator("[data-list] > li");
    await expect(items).toHaveCount(DATA.first.t + 12);
    const y = await items.nth(DATA.first.t + 6).evaluate((x) => { x.scrollIntoView({ block: "center", behavior: "instant" }); return Math.round(scrollY); });
    await items.nth(DATA.first.t + 6).locator(".wlb-tx").click();
    await expect(page).toHaveURL(/academy\//);
    await page.goBack();
    await expect(page).toHaveURL(/formats\.html#qural$/);
    await expect(items).toHaveCount(DATA.first.t + 12);
    await expect(panel(page).locator("[data-new]")).toHaveAttribute("aria-pressed", "true");
    await expect.poll(() => page.evaluate((v) => Math.abs(scrollY - v), y)).toBeLessThan(250);
  });
});

test.describe("Форматтар: мазмұнның шындығы", () => {
  test("санау, дерек файлдары мен сілтемелер сайттағы беттермен дәл сәйкес", async () => {
    const L = lib(), cache = {};
    const exists = (u) => {
      const [p, h] = u.split("#"), f = path.join(ROOT, p.endsWith("/") ? p + "index.html" : p);
      if (!(f in cache)) cache[f] = fs.existsSync(f);
      return cache[f] && (h !== undefined || p.startsWith("film/"));
    };
    const bad = [];
    for (const [c, F] of Object.entries(L)) {
      const rows = F.parts.flat();
      expect(rows.length, c).toBe(F.idx.length);
      expect(rows.length, c).toBe(DATA.f[c].n);
      const u = F.cols.indexOf("u");
      rows.forEach((r) => { if (!exists(r[u])) bad.push(r[u]); });
      const names = [...F.tpl.matchAll(/\{([a-z0-9]+)\}/g)].map((m) => m[1]);
      names.filter((n) => !["aid", "lid", "d", "k", "an", "a", "a2"].includes(n)).forEach((n) => expect(F.cols, `${c}: ${n}`).toContain(n));
      const used = new Set([...(F.tpl + JSON.stringify(rows)).matchAll(/⟦([a-z0-9-]+)⟧/g)].map((m) => m[1]));
      used.forEach((n) => expect(F.ic, `${c}: белгіше ${n}`).toHaveProperty(n));
      if (c === "c") F.idx.forEach((x) => { if (!fs.existsSync(path.join(ROOT, `assets/img/wings/covers/${x[0]}-${x[1]}.svg`))) bad.push(x.join("-")); });
    }
    expect(bad).toEqual([]);
    // беттің өзіндегі сілтемелер
    const block = html.split("build:wing-library -->")[1];
    const local = [...block.matchAll(/(?:href|src|data-src)="(?!#|https?:)([^"#?]+)/g)].map((m) => m[1]);
    expect([...new Set(local)].filter((p) => !fs.existsSync(path.join(ROOT, p.endsWith("/") ? p + "index.html" : p)))).toEqual([]);
    expect(block).not.toContain("⟦");
    expect(block).not.toMatch(/undefined|None|\{[a-z0-9]+\}/);
  });

  test("әр дерек файлы шағын", async () => {
    const zlib = require("zlib");
    for (const f of dataFiles()) expect(zlib.gzipSync(fs.readFileSync(path.join(ROOT, "assets/data/wings", f))).length, f).toBeLessThan(30 * 1024);
  });

  test("фильм мен карточка сілтемесі сабақтың дәл сол форматын ашады", async ({ page }) => {
    for (const [slug, id] of [["koru", "wp-f"], ["kartochka", "wp-k"]]) {
      await page.goto(PAGE + "?t=" + slug + "#" + slug);
      await panel(page).locator("[data-list] a").first().click();
      await expect(page).toHaveURL(new RegExp("#" + id));
      await expect(page.locator("#" + id)).toBeVisible();
    }
  });
});

test.describe("Форматтар: сүзгі", () => {
  test("академия, бағыт және «Тағы көрсету» деректегі санмен сәйкес; таңдау мекенжайда қалады", async ({ page }) => {
    const F = DATA.f.t, first = DATA.first.t;
    await page.goto(PAGE + "#qural");
    const items = panel(page).locator("[data-list] > li");
    await expect(items).toHaveCount(first);
    await panel(page).locator("[data-more]").click();
    await expect(items).toHaveCount(first + 12);
    await expect(items.nth(first).locator("a").first()).toBeFocused();
    const hrefs = await items.locator(".wlb-tx").evaluateAll((a) => a.map((x) => x.getAttribute("href")));
    expect(new Set(hrefs).size).toBe(hrefs.length);
    await panel(page).locator('[data-s="a"]').selectOption("a:robotics");
    await expect(panel(page).locator("[data-n]")).toHaveText(new RegExp(`^${F.c.robotics} сабақ$`));
    await expect(items).toHaveCount(F.c.robotics);
    expect(await items.evaluateAll((l) => l.every((x) => x.dataset.a === "robotics"))).toBe(true);
    await expect(page).toHaveURL(/\?a=robotics#qural$/);
    await page.reload();
    await expect(items).toHaveCount(F.c.robotics);
    await panel(page).locator('[data-s="a"]').selectOption("d:money");
    const money = Object.keys(F.c).filter((a) => DATA.ac[a][1] === "money").reduce((s, a) => s + F.c[a], 0);
    await expect(panel(page).locator("[data-n]")).toContainText(String(money));
  });

  test("ұзақтық пен түр бойынша сүзгі тек сәйкесін қалдырады", async ({ page }) => {
    const F = DATA.f.f;
    test.skip(!F.cut || F.n <= DATA.first.f, "фильм аз: ұзақтық сүзгісі шықпайды");
    await page.goto(PAGE + "#koru");
    await panel(page).locator('[data-s="t"]').selectOption("s");
    const idx = lib().f.idx, want = idx.filter((x) => x[2] <= F.cut).length;
    await expect(panel(page).locator("[data-n]")).toContainText(`${want} фильм`);
    expect(await panel(page).locator("[data-list] > li").evaluateAll((l, c) => l.every((x) => +x.dataset.d <= c), F.cut)).toBe(true);
    await panel(page).locator('[data-s="t"]').selectOption("");
    await panel(page).locator('[data-s="k"]').selectOption("t");
    await expect(panel(page).locator("[data-n]")).toContainText(`${idx.filter((x) => x[3] === "t").length} фильм`);
  });

  test("«Әлі өтпегенім»: өткен сабақ белгіленеді, сүзгіде жасырылады; бәрі өтілсе, бос күй мен тазалау", async ({ page }) => {
    const idx = lib().g ? lib().g.idx : null;
    test.skip(!idx, "ойын дерегі бетте толық тұр");
    const [a, l] = idx[0], own = idx.filter((x) => x[0] === a);
    await page.addInitScript(([id, ls]) => { localStorage.setItem("ao17:" + id, JSON.stringify({ fmt: { w: Object.fromEntries(ls.map((x) => [x, { g: 1 }])) } })); }, [a, [l]]);
    await page.goto(PAGE + "#oiyn");
    const li = panel(page).locator(`[data-list] > li[data-a="${a}"][data-l="${l}"]`);
    await expect(li.locator(".wlb-ok")).toBeVisible();
    await panel(page).locator("[data-new]").click();
    await expect(panel(page).locator("[data-new]")).toHaveAttribute("aria-pressed", "true");
    await expect(li).toHaveCount(0);
    await expect(panel(page).locator("[data-n]")).toContainText(`${idx.length - 1} сабақ`);
    await page.addInitScript(([id, ls]) => { localStorage.setItem("ao17:" + id, JSON.stringify({ fmt: { w: Object.fromEntries(ls.map((x) => [x, { g: 1 }])) } })); }, [a, own.map((x) => x[1])]);
    await page.goto(PAGE + `?a=${a}#oiyn`);
    await panel(page).locator("[data-new]").click();
    await expect(panel(page).locator(".wlb-empty")).toBeVisible();
    await panel(page).locator(".wlb-empty button").click();
    await expect(panel(page).locator("[data-list] > li")).toHaveCount(DATA.first.g);
  });

  test("дерек файлы жүктелмесе, түсінікті хабар шығады, тізім сақталады", async ({ page }) => {
    await page.route("**/assets/data/wings/**", (r) => r.abort());
    await page.goto(PAGE + "#qural");
    await panel(page).locator("[data-more]").click();
    await expect(panel(page).getByRole("alert")).toContainText("Интернетті тексеріп");
    await expect(panel(page).locator("[data-list] > li")).toHaveCount(DATA.first.t);
    await expect(panel(page).locator("[data-more]")).toBeEnabled();
    await page.unroute("**/assets/data/wings/**");
    await panel(page).getByRole("button", { name: "Қайта көру" }).click();
    await expect(panel(page).locator("[data-list] > li")).toHaveCount(DATA.first.t + 12);
    await expect(panel(page).getByRole("alert")).toHaveCount(0);
  });

  test("сүзгінің дерегі жүктелгенше күту белгісі, жүктелмесе ескі тізім нәтиже болып көрінбейді", async ({ page }) => {
    let mode = "slow";
    await page.route("**/assets/data/wings/**", async (r) => { if (mode === "fail") return r.abort(); await new Promise((ok) => setTimeout(ok, 700)); await r.continue(); });
    await page.goto(PAGE + "#qural");
    const P = panel(page), list = P.locator("[data-list]"), n = P.locator("[data-n]"), acad = P.locator('[data-s="a"]');
    await acad.selectOption("a:robotics");
    await expect(n).toHaveText("Жүктеліп жатыр…");
    await expect(list).toHaveAttribute("aria-busy", "true");
    // жүктеліп жатқанда басылған «Тағы көрсету» ескі тізімге ештеңе қоспайды
    await P.locator("[data-more]").evaluate((b) => { b.disabled = false; b.click(); });
    await expect(n).toContainText(`${DATA.f.t.c.robotics} сабақ`);
    await expect(list).toHaveAttribute("aria-busy", "false");
    expect(await list.locator(":scope > li").evaluateAll((l) => l.every((x) => x.dataset.a === "robotics"))).toBe(true);
    mode = "fail";
    await page.goto(PAGE + "?a=robotics#komiks");
    await expect(panel(page).getByRole("alert")).toBeVisible();
    await expect(list).toBeHidden();
    await expect(n).toHaveText("");
    await acad.selectOption("");
    await expect(list).toBeVisible();
    await expect(n).toContainText(`${DATA.f.c.n} комикс`);
    await expect(panel(page).getByRole("alert")).toHaveCount(0);
  });

  test("сабақ басқа бетшеде өтілсе, белгісі осында да бірден шығады", async ({ page, context }) => {
    await page.goto(PAGE + "#komiks");
    const li = panel(page).locator("[data-list] > li").first(), [a, l] = await li.evaluate((x) => [x.dataset.a, x.dataset.l]);
    await expect(li.locator(".wlb-ok")).toBeHidden();
    const other = await context.newPage();
    await other.goto("/privacy.html");
    await other.evaluate(([x, y]) => localStorage.setItem("ao17:" + x, JSON.stringify({ fmt: { w: { [y]: { c: 1 } } } })), [a, l]);
    await expect(li.locator(".wlb-ok")).toBeVisible();
  });
});

test.describe("Форматтар: күн мен қайталау", () => {
  test("бүгінгі топтама күнге қарай, бір күнде әрдайым бірдей; үш түрлі сабақ", async ({ page }) => {
    const at = async (d) => { await page.clock.setFixedTime(new Date(d)); await page.goto(PAGE); await expect(page.locator("#h-mix")).toHaveText("Бүгінгі топтама"); return page.locator(".wlb-mix a").evaluateAll((l) => l.map((x) => x.getAttribute("href"))); };
    const a = await at("2026-12-29T06:00:00"), b = await at("2026-12-29T21:00:00"), c = await at("2026-12-30T06:00:00");
    expect(a).toEqual(b);
    if (DATA.mix.length > 1) expect(c).not.toEqual(a);
    for (const set of DATA.mix) {
      expect(set.map((x) => x[0].split("#")[1])).toEqual(["wp-f", "wp-c", "wp-g"]);
      if (Object.keys(DATA.f.g.c).length > 2) expect(new Set(set.map((x) => x[0].split("/")[1])).size, "үш академиядан").toBe(3);
      if (DATA.mix.length > 2) expect(new Set(set.map((x) => x[0].split("#")[0])).size).toBe(3);
    }
  });

  test("бүгін қайталанатын карточкалар саналады", async ({ page }) => {
    const a = DATA.f.k.rv[0];
    test.skip(!a, "қайталау беті әлі жоқ");
    await page.addInitScript((id) => localStorage.setItem("ao17:" + id, JSON.stringify({ fmt: { srs: { "x1-a": { box: 1, due: "2020-01-01", n: 1 }, "x1-b": { box: 1, due: "2020-01-01", n: 1 }, "x1-c": { box: 5, due: "2999-01-01", n: 1 } } } })), a);
    await page.goto(PAGE + "#kartochka");
    await expect(page.locator(".wlb-dueall")).toContainText("Бүгін 2 карточканың");
    await expect(page.locator(".wlb-dueall a")).toHaveAttribute("href", `academy/${a}/review.html`);
  });
});

test.describe("Форматтар: ойнатқыш", () => {
  test.skip(!DATA.f.a, "аудио әлі жоқ");

  test("бір ғана аудио; келесі, жылдамдық, орнын есте сақтау, соңына дейін тыңдаса қанат", async ({ page }) => {
    await page.goto(PAGE + "#tyndau");
    const play = panel(page).locator("button.wlb-pl"), box = page.getByRole("region", { name: "Ойнатқыш" });
    await expect(box).toHaveCount(0);
    await play.first().click();
    await expect(box).toBeVisible();
    await expect(play.first()).toHaveClass(/is-on/);
    await expect(play.first()).toHaveAttribute("aria-pressed", "true");
    const src1 = await play.first().getAttribute("data-src");
    expect(await page.evaluate(() => AO17FormatLib.audio.preload)).toBe("none");
    await box.getByRole("button", { name: /Жылдамдығы/ }).click();
    expect(await page.evaluate(() => AO17FormatLib.audio.playbackRate)).toBe(1.25);
    // орнын ауыстыру және есте сақтау
    await page.waitForFunction(() => AO17FormatLib.audio.readyState > 0);
    await box.getByRole("slider").fill("20");
    await page.waitForFunction(() => AO17FormatLib.audio.currentTime >= 19.5);
    await page.evaluate(() => AO17FormatLib.audio.pause());
    await expect.poll(() => page.evaluate((s) => (JSON.parse(localStorage.getItem("ao17:lib") || "{}").p || {})[s], src1)).toBeGreaterThanOrEqual(20);
    await box.getByRole("button", { name: "Келесі аудио" }).click();
    await expect(play.nth(1)).toHaveClass(/is-on/);
    await expect(play.first()).not.toHaveClass(/is-on/);
    expect(await page.evaluate(() => AO17FormatLib.audio.playbackRate)).toBe(1.25);
    // қайта кіргенде жалғастыру түймесі
    await play.first().click();
    await page.waitForFunction(() => AO17FormatLib.audio.currentTime >= 19.5);
    await page.evaluate(() => AO17FormatLib.audio.pause());
    await expect(play.first()).toHaveAttribute("aria-pressed", "false");
    await page.reload();
    const go = panel(page).getByRole("button", { name: /Жалғастыру/ });
    await expect(go).toContainText(/0:2\d/);
    await go.click();
    await page.waitForFunction(() => AO17FormatLib.audio.currentTime >= 19.5);
    // басынан қайта тыңдап, соңына жетті: қанат көтеріледі, кезек келесіге өтеді
    await box.getByRole("slider").fill("0");
    await page.waitForFunction(() => AO17FormatLib.audio.currentTime < 15);
    const [a, l] = await play.first().evaluate((b) => [b.closest("li").dataset.a, b.closest("li").dataset.l]);
    expect(await page.evaluate((k) => localStorage.getItem("ao17:" + k), a)).toBeNull();
    await page.evaluate(() => AO17FormatLib.audio.dispatchEvent(new Event("ended")));
    expect(await page.evaluate(([x, y]) => !!JSON.parse(localStorage.getItem("ao17:" + x)).fmt.w[y].a, [a, l])).toBe(true);
    await expect(panel(page).locator("[data-list] > li").first().locator(".wlb-ok")).toBeVisible();
    await expect(play.nth(1)).toHaveClass(/is-on/);
    await box.getByRole("button", { name: "Ойнатқышты жабу" }).click();
    await expect(box).toHaveCount(0);
  });

  test("ортасынан аттап өткен аудио «өттің» болып саналмайды", async ({ page }) => {
    await page.goto(PAGE + "#tyndau");
    const b = panel(page).locator("button.wlb-pl").first(), a = await b.evaluate((x) => x.closest("li").dataset.a);
    await b.click();
    await page.waitForFunction(() => AO17FormatLib.audio.readyState > 0);
    await page.getByRole("slider").fill("40");
    await page.waitForFunction(() => AO17FormatLib.audio.currentTime >= 39.5);
    // жауып, қайта жалғастырса да аттап өткені ұмытылмайды
    await page.getByRole("button", { name: "Ойнатқышты жабу" }).click();
    await panel(page).getByRole("button", { name: /Жалғастыру/ }).click();
    await page.waitForFunction(() => AO17FormatLib.audio.currentTime >= 39.5);
    await page.evaluate(() => AO17FormatLib.audio.dispatchEvent(new Event("ended")));
    expect(await page.evaluate((k) => localStorage.getItem("ao17:" + k), a)).toBeNull();
  });

  test("дыбыс жүктелмесе, түйме «ойнап тұр» деп көрсетпейді; қайта басқанда ойнайды", async ({ page }) => {
    await page.route("**/assets/audio/**", (r) => r.abort());
    await page.goto(PAGE + "#tyndau");
    const b = panel(page).locator("button.wlb-pl").first(), box = page.getByRole("region", { name: "Ойнатқыш" });
    await b.click();
    await expect(box.getByRole("status")).toContainText("Дауыс жүктелмеді");
    await expect(b).toHaveAttribute("aria-pressed", "false");
    await page.unroute("**/assets/audio/**");
    await box.getByRole("button", { name: "Ойнату", exact: true }).click();
    await page.waitForFunction(() => AO17FormatLib.audio.currentTime > 0.2);
    await expect(b).toHaveAttribute("aria-pressed", "true");
    await expect(box.getByRole("status")).not.toContainText("жүктелмеді");
  });
});

test.describe("Форматтар: көрініс пен қолжетімділік", () => {
  for (const [w, theme] of [[360, "light"], [390, "dark"], [768, "light"], [1366, "dark"]]) {
    test(`${w} px, ${theme}: көлденең асу жоқ, axe таза`, async ({ browser }) => {
      test.slow();   // сегіз қойындының әрқайсысында axe
      const ctx = await browser.newContext({ viewport: { width: w, height: 850 }, colorScheme: theme, reducedMotion: "reduce", bypassCSP: true });
      const page = await ctx.newPage();
      await page.goto(PAGE);
      await page.addScriptTag({ path: AXE });
      for (const f of Object.values(DATA.f)) {
        await page.locator(`[data-tab][href="#${f.s}"]`).click();
        if (f.s === "jagdaiat") await panel(page).locator("summary").first().click();
        if (f.s === "tyndau") await panel(page).locator("button.wlb-pl").first().click();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), f.s).toBeLessThanOrEqual(0);
        expect(await panel(page).locator("[data-list]").evaluate((u) => [...u.querySelectorAll(":scope > li")].filter((li) => [...li.children].some((c) => [c, ...c.children].some((x) => x.getBoundingClientRect().right > li.getBoundingClientRect().right + 1))).length), `${f.s}: элемент ұяшығынан шықпайды`).toBe(0);
        // axe түсі фонымен бірдей жазуды «жасырын» деп аттап кетеді: код белгісінің түсін бөлек өлшейміз
        if (f.s === "qural" && await panel(page).locator(".wlb-code").count()) expect(await panel(page).locator(".wlb-code").first().evaluate((x) => { const L = (c) => { const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map((n) => { n /= 255; return n <= .03928 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; }, s = getComputedStyle(x), a = L(s.color), b = L(s.backgroundColor); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); })).toBeGreaterThan(7);
        // бірінші қойындыда бүкіл бет, қалғанында кітапхана мен ойнатқыш қана тексеріледі: беттің қаңқасы өзгермейді
        const v = await page.evaluate((all) => axe.run(all ? document.body : { include: [".wlb", ".wlb-play"].filter((s) => document.querySelector(s)) }, { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] }).then((r) => r.violations.filter((x) => /serious|critical/.test(x.impact)).map((x) => x.id + ": " + x.nodes.slice(0, 3).map((n) => n.target).join(" | "))), f === Object.values(DATA.f)[0]);
        expect(v, f.s).toEqual([]);
      }
      await ctx.close();
    });
  }
});

test("ойынды таңдасаң, сабақ сол ойыннан ашылады; таңдау алынса, ойындар тізімі ашылады", async ({ page }) => {
  await page.goto(PAGE + "#oiyn");
  const pick = page.locator('button[data-gm="baige"]'), les = page.locator('[data-f="g"] [data-list] a').first();
  await expect(page.locator("button[data-gm]")).toHaveCount(6);
  await pick.click();
  await expect(pick).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("[data-gmh]")).toHaveText("Бәйге: қай сабақпен ойнайсың?");
  await expect(les).toHaveAttribute("href", /\?oyin=baige#wp-g$/);
  // кейін жүктелген сабақтарға да қосылады
  await page.locator('[data-f="g"] [data-more]').click();
  await expect.poll(() => page.locator('[data-f="g"] [data-list] a').evaluateAll((L) => [L.length > 8, L.every((a) => a.getAttribute("href").endsWith("?oyin=baige#wp-g"))])).toEqual([true, true]);
  await les.click();
  await expect(page.locator(".ug-bar h4")).toHaveText("Бәйге");
  // тізімге қайту ойынды қайта бастамайды, белгісіз ойын аты бетті бұзбайды
  await page.locator(".ug [data-menu]").first().click();
  await expect(page.locator(".ug-card").first()).toBeVisible();
  await page.goto("academy/business/b01.html?oyin=constructor#wp-g");
  await expect(page.locator(".ug-card").first()).toBeVisible();
  await page.goto(PAGE + "#oiyn");
  await page.locator('button[data-gm="qoi"]').click();
  await page.locator('button[data-gm="qoi"]').click();
  await expect(page.locator("[data-gmh]")).toHaveText("Қай сабақпен ойнайсың?");
  await expect(les).toHaveAttribute("href", /\.html#wp-g$/);
});
