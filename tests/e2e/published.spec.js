// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md
// Жарияланған нұсқа (tools/gate.py build). Қалған тесттер репозиторийдің өзін тексереді, ал оқушы көретіні - dist/ пен жабық қойма.
// Тексереміз: қонаққа ашық беттің дерегі түгел; жабық бет кіруге апарады; кірген оқушыға жабық сабақ, оның ойыны, SQL мысалы мен
// тапсырмасы ашылады; рұқсатсыз оқушы түсінікті жауап көреді. Сұралған әр жолды сервердің өз ережесі (ao-content/handler.ts) қабылдауы керек.
const { test, expect } = require("@playwright/test");
const { execFileSync } = require("child_process");
const fs = require("fs");
const http = require("http");
const path = require("path");
const { blockFonts } = require("../support/helpers");

const ROOT = path.resolve(__dirname, "../.."), DIST = path.join(ROOT, "dist"), PRIV = path.join(ROOT, "dist-private");
const PATH_RE = new RegExp(fs.readFileSync(path.join(ROOT, "supabase/functions/ao-content/handler.ts"), "utf8").match(/const PATH_RE = \/(.*)\/;/)[1]);
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".json": "application/json", ".wasm": "application/wasm", ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };

test.describe.configure({ mode: "serial" });   // жинақ бір рет жасалады
let server, BASE, closed;

test.beforeAll(async () => {
  test.setTimeout(180_000);
  execFileSync("python3", ["tools/gate.py", "build"], { cwd: ROOT, stdio: "pipe" });
  const cat = JSON.parse(fs.readFileSync(path.join(PRIV, "catalog.json"), "utf8"));
  closed = new Set([...cat.pages.map((p) => p.path), ...cat.assets.map((a) => a.asset)]);
  server = http.createServer((q, s) => {
    let f = path.join(DIST, path.normalize(decodeURIComponent(new URL(q.url, "http://x").pathname)));
    if (f.startsWith(DIST) && fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
    if (!f.startsWith(DIST) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
    s.writeHead(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" });
    fs.createReadStream(f).pipe(s);
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  BASE = `http://127.0.0.1:${server.address().port}/`;
});
test.afterAll(() => server && server.close());

// Желі: тек dist/ пен (кірген болса) сервердің орнындағы жауап. Қайтаратыны - байқалған қателер.
async function open(context, { allow = null } = {}) {
  const bad = [], CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
  await blockFonts(context);
  if (allow) {
    const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url"), exp = Math.floor(Date.now() / 1000) + 3600;
    const user = { id: "u-p", aud: "authenticated", role: "authenticated", email: "p@example.com", app_metadata: {}, user_metadata: {}, created_at: "2026-01-01T00:00:00Z" };
    const s = { access_token: `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: user.id, exp, role: "authenticated", aud: "authenticated" })}.sig`, token_type: "bearer", expires_in: 3600, expires_at: exp, refresh_token: "r", user };
    await context.addInitScript((v) => { try { localStorage.setItem("ao17:auth", v); sessionStorage.setItem("ao17:pulled", "1"); } catch (e) { /* sandbox iframe */ } }, JSON.stringify(s));
  }
  await context.route(/supabase\.co\//, (r) => {
    const q = r.request(), u = new URL(q.url()), json = (o, status = 200) => r.fulfill({ status, contentType: "application/json", headers: CORS, body: JSON.stringify(o) });
    if (q.method() === "OPTIONS") return r.fulfill({ status: 204, headers: CORS });
    if (!u.pathname.endsWith("/functions/v1/ao-content")) return json(u.pathname.endsWith("/ao_profiles") ? { id: "u-p", email: "p@example.com", display_name: "Оқушы", role: "student", must_change_password: false } : []);
    const p = u.searchParams.get("path");
    if (!PATH_RE.test(p) || !closed.has(p)) { bad.push("сервер қабылдамайды: " + p); return json({ error: "path" }, 400); }
    if (!allow || !allow(p)) return json({ error: "closed" }, 403);
    return r.fulfill({ status: 200, headers: { ...CORS, "content-type": MIME[path.extname(p)] }, body: fs.readFileSync(path.join(PRIV, p)) });
  });
  const page = await context.newPage();
  page.on("pageerror", (e) => bad.push(`${new URL(page.url()).pathname}: ${e.message.slice(0, 160)}`));
  page.on("response", (r) => { if (r.status() === 404 && r.url().startsWith(BASE)) bad.push(`${new URL(page.url()).pathname}: 404 ${r.url().slice(BASE.length)}`); });
  return { page, bad };
}

test("қонақ: дерегі бөлек файлда тұрған ашық беттер толық ашылады", async ({ context }) => {
  test.setTimeout(240_000);
  const { page, bad } = await open(context);
  const data = [];   // IELTS, SAT, зертханалар: дерек файлын тікелей қосатын ашық беттер
  for (const d of ["academy/ielts", "academy/sat"]) for (const f of fs.readdirSync(path.join(DIST, d)).filter((x) => x.endsWith(".html")).sort()) if (/assets\/data\/(ielts|sat|rl)-/.test(fs.readFileSync(path.join(DIST, d, f), "utf8"))) data.push(`${d}/${f}`);
  expect(data.length).toBeGreaterThan(15);
  for (const u of ["index.html", "academies.html", "formats.html", "lab.html", "lectures.html", "komekshi.html", "academy/index.html", "academy/finance/f07.html", ...data]) {
    await page.goto(BASE + u);
    await page.evaluate(async () => { for (let y = 0; y < 6000; y += 1200) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } });   // көрінгенде жүктелетін бөліктер
    await page.waitForLoadState("networkidle");
    expect(page.url(), u).not.toContain("login.html");
    const t = await page.evaluate(() => (document.querySelector("main, #main") || document.body).innerText);
    expect(t.length, u).toBeGreaterThan(200);
    const say = t.replace(/[^\n]*дауыс тізімі[^\n]*/gi, "").match(/[^\n]*(жүктелмеді|ашылмады)[^\n]*/i);   // «дауыс тізімі» - браузердің өз дауыстары, тест машинасында жоқ
    expect(say && say[0].slice(0, 160), u).toBeNull();
  }
  expect(bad).toEqual([]);
});

test("қонақ: жабық сабақ кіру бетіне апарады, қайтар мекенжайы сақталады", async ({ context }) => {
  const { page, bad } = await open(context);
  await page.goto(BASE + "sql/lectures/week-0.html");
  await page.waitForURL(/login\.html\?next=/);
  expect(decodeURIComponent(page.url())).toContain("next=sql/lectures/week-0.html");
  expect(bad).toEqual([]);
});

// Екі беттің өзі жария, ал мазмұны жабық (gate.py, PUBLIC_DATA): бос кесте мен үнсіз батырма емес, себебі мен кіру сілтемесі көрінуі керек
test("олимпиада мен КодПен: қонақ пен рұқсатсыз оқушыға себебі жазылады, рұқсаты бар оқушыға есептер мен сөздік ашылады", async ({ browser }) => {
  const WHY = "мұғалімнің сыныбына қосылған аккаунтпен ашылады";
  for (const allow of [null, () => false]) {
    const ctx = await browser.newContext(), { page, bad } = await open(ctx, { allow });
    await page.goto(BASE + "olimp.html");
    await expect(page.locator(".ol-msg")).toContainText(WHY);
    await expect(page.locator(".ol-msg a")).toHaveAttribute("href", /login\.html\?next=olimp\.html$/);
    await expect(page.locator(".ol-p")).toHaveCount(0);
    await page.goto(BASE + "kodpen.html");
    await expect(page.locator("[data-kp-quiz]")).toContainText(WHY);
    await expect(page.locator("[data-kp-quiz] a")).toHaveAttribute("href", /login\.html\?next=kodpen\.html$/);
    await expect(page.locator("[data-kp-start]")).toHaveCount(0);
    await expect(page.locator("#kp-search")).toBeHidden();
    await page.locator('[data-kp-toggle="ru"]').click();   // лекциядағы аударманың баптауы дерексіз де жұмыс істейді
    await expect(page.locator('[data-kp-toggle="ru"]')).toHaveAttribute("aria-pressed", "true");
    expect(bad).toEqual([]);
    await ctx.close();
  }
  const ctx = await browser.newContext(), { page, bad } = await open(ctx, { allow: () => true });
  await page.goto(BASE + "olimp.html");
  await expect(page.locator(".ol-p")).toHaveCount(12);
  await expect(page.locator(".ol-msg")).toHaveText("");
  await page.goto(BASE + "kodpen.html");
  await expect(page.locator("[data-kp-rows] tr")).toHaveCount(108);
  await expect(page.locator('[data-kp-start="ru"]')).toBeVisible();
  expect(bad).toEqual([]);
  await ctx.close();
});

test("кірген оқушы: жабық сабақтар, формат ойыны, SQL мысалы мен тапсырмасы жұмыс істейді", async ({ context }) => {
  test.setTimeout(240_000);
  const { page, bad } = await open(context, { allow: () => true });
  await page.goto(BASE + "sql/lectures/week-0.html");
  await expect(page.locator("#main h1").first()).toBeVisible({ timeout: 20_000 });
  const pre = page.locator("pre[data-dbsrc]").first();
  await pre.locator(".run-btn", { hasText: "Іске қосу" }).click({ timeout: 30_000 });
  await expect(page.locator(".sql-output table").first()).toBeVisible({ timeout: 20_000 });   // курстың өз базасы жабық қоймадан келеді
  for (const u of ["academy/m01/l01.html", "math/lectures/week-1.html", "en/lectures/week-1.html"]) {
    await page.goto(BASE + u);
    await expect(page.locator("#main h1").first(), u).toBeVisible({ timeout: 20_000 });
    await page.locator("[data-wl-src] [data-wl-open]").first().click();
    await expect(page.locator("[data-wl-box]"), u).toHaveText(/\S[\s\S]{30,}/, { timeout: 20_000 });
    await expect(page.locator("[data-wl-box] [role=alert]"), u).toHaveCount(0);
  }
  for (const [u, n] of [["math/formulas.html", 800], ["math/glossary.html", 900]]) {   // дерегі скриптпен, пәні бойынша бөлек файлдардан келетін беттер
    await page.goto(BASE + u);
    await expect(page.locator(".mx-count"), u).toHaveText(/: [1-9]\d{2,}/, { timeout: 30_000 });
    expect(+(await page.locator(".mx-count").textContent()).replace(/\D/g, ""), u).toBeGreaterThan(n);
  }
  await page.goto(BASE + "games.html#enmatch");
  await page.locator(".ga-go").click({ timeout: 20_000 });
  await expect.poll(() => page.evaluate(() => Object.keys(window.CS50KZ_EN_VOCAB || {}).length), { timeout: 20_000 }).toBe(6);   // деңгейлердің сөздігі, қосалқы шағын қор емес
  for (const u of ["python/lectures/week-1.html", "lectures/week-1.html", "practice.html", "exam.html", "glossary.html", "flashcards.html"]) {
    await page.goto(BASE + u);
    await expect(page.locator("h1").first(), u).toBeVisible({ timeout: 20_000 });
    await expect(page.locator(".ao-gate-msg"), u).toHaveCount(0);
  }
  expect(bad).toEqual([]);
});

test("кірген, бірақ рұқсаты жоқ оқушы: бет ашылмайды, себебі түсіндіріледі", async ({ context }) => {
  const { page } = await open(context, { allow: () => false });
  await page.goto(BASE + "math/lectures/week-1.html");
  await expect(page.locator(".ao-gate-msg h1")).toHaveText("Бұл бет әлі ашылмаған");
});
