// Нағыз офлайн: бөлек сервермен service worker тіркеледі, сосын сервер тоқтатылады.
// (context.setOffline service worker-дің fetch-іне әсер етпейді, сондықтан серверді шынымен өшіреміз.)
const { test, expect } = require("@playwright/test");
const { spawn } = require("child_process");
const path = require("path");
const http = require("http");
const fs = require("fs");
const { blockFonts } = require("../support/helpers");

const ROOT = path.resolve(__dirname, "../..");
const MIME = { html: "text/html; charset=utf-8", js: "text/javascript", css: "text/css", svg: "image/svg+xml", json: "application/json", webmanifest: "application/manifest+json", wasm: "application/wasm", xml: "text/xml", mp3: "audio/mpeg", woff2: "font/woff2", png: "image/png", jpg: "image/jpeg", webp: "image/webp" };
/** Мінезін сынақ басқаратын сервер: off - байланыс үзіледі, bad - бәріне 502, delay - әр жауап кешігеді, swap - файлдың орнына басқа мәтін. */
async function site() {
  const S = { off: false, bad: false, delay: 0, swap: {}, hits: {}, open: 0 };
  const srv = http.createServer(async (q, a) => {
    if (S.off) return q.socket.destroy();
    const u = decodeURIComponent(q.url.split("?")[0]).slice(1), f = path.join(ROOT, u.endsWith("/") || !u ? u + "index.html" : u);
    S.hits[u] = (S.hits[u] || 0) + 1;
    S.open++; a.on("close", () => S.open--);
    if (S.delay) await new Promise((r) => setTimeout(r, S.delay));
    if (S.off) return q.socket.destroy();
    if (S.bad) { a.writeHead(502, { "Content-Type": "text/html" }); return a.end("Bad Gateway"); }
    const body = u in S.swap ? S.swap[u] : f.startsWith(ROOT) && fs.existsSync(f) && fs.statSync(f).isFile() ? fs.readFileSync(f) : null;
    if (body === null) { a.writeHead(404); return a.end(); }
    a.writeHead(200, { "Content-Type": MIME[f.split(".").pop()] || "application/octet-stream", "Content-Length": Buffer.byteLength(body) });
    a.end(q.method === "HEAD" ? undefined : body);
  });
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  S.B = `http://127.0.0.1:${srv.address().port}/`;
  S.stop = () => { srv.closeAllConnections(); srv.close(); };
  return S;
}
/** localhost-та main.js service worker-ді тіркемейді (тек https): өзіміз тіркеп, бетті басқаруға алғанын күтеміз. */
const worker = (p, B) => p.evaluate(async (b) => { await navigator.serviceWorker.register(b + "sw.js"); await navigator.serviceWorker.ready; for (let i = 0; i < 300 && !navigator.serviceWorker.controller; i++) await new Promise((r) => setTimeout(r, 100)); }, B);
/** Белгі тек сынақ сұрауында: осы файл кэштің қайсысында жатқанына қарамай, қолданушыға не берілетінін қайтарады. */
const served = (p, u) => p.evaluate((x) => fetch(x).then((r) => r.text()), u);

test("офлайн: беттер кэштен қатесіз ашылады, сақталмаған бет өзінің офлайн бетін көрсетеді", async ({ browser }) => {
  test.setTimeout(120_000);
  const port = 4300 + Math.floor(Math.random() * 500);
  const srv = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1", "--directory", path.resolve(__dirname, "../..")], { stdio: "ignore" });
  try {
    const B = `http://127.0.0.1:${port}/`;
    for (let i = 0; i < 40; i++) { try { await fetch(B + "sw.js"); break; } catch (e) { await new Promise((r) => setTimeout(r, 150)); } }
    const c = await browser.newContext();
    await c.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, body: "" }));
    const p = await c.newPage();
    const errs = [];
    p.on("pageerror", (e) => errs.push(`${p.url()}: ${e.message}`));
    await p.goto(B + "index.html");
    // localhost http-де main.js SW тіркемейді (тек https), сондықтан мұнда өзіміз тіркейміз
    await p.evaluate(async () => { await navigator.serviceWorker.register("sw.js"); await navigator.serviceWorker.ready; });
    await expect.poll(() => p.evaluate(async () => (await caches.keys()).length && (await (await caches.open((await caches.keys())[0])).keys()).length), { timeout: 30_000 }).toBeGreaterThan(40);
    // тақырып қарпінің қазақ әріптері (cyrillic-ext) мен скрипт шақыратын файлдар да кэште
    await expect.poll(() => p.evaluate(async () => (await Promise.all(["assets/fonts/pt-serif-700-cyrillic-ext.woff2", "assets/js/ao-a11y.js", "academy/plan-index.js", "offline.html"].map((u) => caches.match(u)))).every(Boolean)), { timeout: 30_000 }).toBe(true);
    srv.kill();
    await new Promise((r) => setTimeout(r, 500));
    for (const u of ["index.html", "lectures/week-3.html", "lectures/week-6.html", "alash.html", "practice.html", "profile.html", "glossary.html", "cpp/index.html", "java/index.html"]) {
      await p.goto(B + u);
      await expect(p.locator("h1").first()).toBeVisible();
    }
    await p.goto(B + "jok-bet.html");
    await expect(p.locator("h1").first()).toHaveText("Бұл бет сақталмаған");
    expect(errs).toEqual([]);
    await c.close();
  } finally { srv.kill(); }
});

test("сақталған дыбыс: сервер өшкенде де ойнайды, ортасына айналдыруға болады; сақталмағаны қате береді", async ({ browser }) => {
  test.setTimeout(90_000);
  const port = 4800 + Math.floor(Math.random() * 500);
  const srv = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1", "--directory", path.resolve(__dirname, "../..")], { stdio: "ignore" });
  try {
    const B = `http://127.0.0.1:${port}/`;
    for (let i = 0; i < 40; i++) { try { await fetch(B + "sw.js"); break; } catch (e) { await new Promise((r) => setTimeout(r, 150)); } }
    const c = await browser.newContext(), p = await c.newPage();
    await p.goto(B + "academy/business/b01.html");
    await p.evaluate(async (b) => {
      await navigator.serviceWorker.register(b + "sw.js"); await navigator.serviceWorker.ready;
      for (let i = 0; i < 100 && !navigator.serviceWorker.controller; i++) await new Promise((r) => setTimeout(r, 100));
      const u = document.querySelector("#wp-a audio").src;
      await (await caches.open("ao17-pack-audio")).put(u, await fetch(u, { cache: "no-store" }));
    }, B);
    srv.kill();
    await new Promise((r) => setTimeout(r, 500));
    const r = await p.evaluate(async () => {
      const load = (src) => new Promise((ok) => { const a = new Audio(src); a.preload = "auto"; a.addEventListener("canplaythrough", () => ok(a), { once: true }); a.addEventListener("error", () => ok(null), { once: true }); a.load(); });
      const [f, q] = [...document.querySelectorAll("#wp-a audio")].map((x) => x.src), a = await load(f), none = await load(q);
      const at = await new Promise((ok) => { a.addEventListener("seeked", () => ok(a.currentTime), { once: true }); a.currentTime = a.duration * .6; });
      const part = await fetch(f, { headers: { Range: "bytes=1000-1999" } }), n = (await (await caches.match(f)).arrayBuffer()).byteLength;
      return { d: a.duration, at, none, st: part.status, len: (await part.arrayBuffer()).byteLength, cr: part.headers.get("content-range"), n };
    });
    expect(r.d).toBeGreaterThan(20);
    expect(r.at).toBeGreaterThan(r.d * .55);
    expect(r.none).toBeNull();
    expect([r.st, r.len, r.cr]).toEqual([206, 1000, `bytes 1000-1999/${r.n}`]);
    await c.close();
  } finally { srv.kill(); }
});

test("ішкі бумадағы сақталмаған бет: стилі орнында, сілтемелері сайттың түбірінен, кіру беті сақталмайды; қос тақырыпта оқылады", async ({ browser }) => {
  test.setTimeout(120_000);
  const S = await site();
  try {
    const c = await browser.newContext({ viewport: { width: 360, height: 740 } }); await blockFonts(c);
    const p = await c.newPage();
    await p.goto(S.B + "index.html"); await worker(p, S.B);
    await p.goto(S.B + "login.html");
    await p.goto(S.B + "komekshi.html?lesson=business/b05");
    await expect.poll(() => p.evaluate((b) => caches.match(b + "komekshi.html").then((r) => !!r), S.B)).toBe(true);   // бет сұрақ белгісінен кейінгі бөлігінсіз сақталады
    await p.evaluate(async () => { await (await caches.open("ao17-pack-a-business")).put("academy/business/index.html", new Response("")); await caches.open("ao17-pack-a-stocks"); localStorage.setItem("ao17:packs", JSON.stringify({ business: { at: "2026-01-01", ok: 1, t: "Бизнес мектебі", h: "academy/business/index.html" }, finance: { at: "2026-01-01", ok: 1, t: "Кэші жоқ", h: "x.html" }, stocks: { at: "2026-01-01", ok: 0, t: "Беттері әлі түспеген", h: "academy/stocks/index.html" } })); });
    S.off = true;
    const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
    for (const theme of ["light", "dark"]) {
      await p.evaluate((t) => localStorage.setItem("theme", t), theme);
      await p.goto(S.B + "academy/finance/f05.html");
      await expect(p.locator("h1")).toHaveText("Бұл бет сақталмаған");
      expect(p.url()).toBe(S.B + "academy/finance/f05.html");
      expect(await p.locator(".go a").evaluateAll((l) => l.map((a) => a.href))).toEqual([S.B + "index.html", S.B + "auyl.html#pack"]);
      await expect(p.locator("#have a")).toHaveText(["Бизнес мектебі"]);   // тек кэші бар академия
      expect(await p.locator("#have a").evaluate((a) => a.href)).toBe(S.B + "academy/business/index.html");
      expect(await p.evaluate(() => [document.documentElement.scrollWidth <= innerWidth, [...document.querySelectorAll("a, button")].every((x) => x.getBoundingClientRect().height >= 44)])).toEqual([true, true]);
      await p.evaluate(AXE);
      expect(await p.evaluate(async () => (await axe.run(document, { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations.map((x) => x.id)), theme).toEqual([]);
    }
    await p.goto(S.B + "login.html");
    await expect(p.locator("h1")).toHaveText("Бұл бет сақталмаған");
    await p.getByRole("link", { name: "Басты бет" }).click();
    await expect(p.locator("h1").first()).toHaveText("Бір сабақ - сегіз қанат");
    await p.goto(S.B + "academy/finance/f05.html");
    S.off = false;
    await p.getByRole("button", { name: "Қайта ашып көру" }).click();
    await expect(p.locator("h1").first()).not.toHaveText("Бұл бет сақталмаған");
    await c.close();
  } finally { S.stop(); }
});

test("әлсіз байланыс: сақталған бет сервердің кешіккен жауабын күтпей ашылады, ал жауап кэшті бәрібір жаңартады", async ({ browser }) => {
  test.setTimeout(120_000);
  const S = await site();
  try {
    const c = await browser.newContext(); await blockFonts(c);
    const p = await c.newPage(), u = S.B + "glossary.html";
    await p.goto(S.B + "index.html"); await worker(p, S.B);
    await p.goto(u);
    S.delay = 9000; S.swap["glossary.html"] = fs.readFileSync(path.join(ROOT, "glossary.html"), "utf8").replace("</body>", "<!--жаңа--></body>");
    const t = Date.now();
    await p.goto(u, { waitUntil: "domcontentloaded" });
    await expect(p.locator("h1").first()).toBeVisible();
    expect(Date.now() - t).toBeLessThan(8500);   // желіні күтсе, тек бірінші жауаптың өзі 9 секунд
    await expect.poll(() => p.evaluate((x) => caches.match(x).then((r) => r.text()).then((h) => h.includes("<!--жаңа-->")), u), { timeout: 20_000 }).toBe(true);
    // көшірмесі жоқ бет те шексіз күттірмейді, ал сервер жауап бере бастаса, өзі ашылады («online» оқиғасы болмаса да)
    S.delay = 0; await expect.poll(() => S.open, { timeout: 30_000 }).toBe(0);   // алдыңғы беттің кешіккен файлдары қосылымдарды босатсын
    S.delay = 60_000;
    await p.goto(S.B + "academy/finance/f05.html", { timeout: 30_000 });
    await expect(p.locator("h1")).toHaveText("Бұл бет сақталмаған");
    S.delay = 0;
    await expect(p.locator("h1").first()).toHaveText("Күрделі пайыз және 72 ережесі", { timeout: 40_000 });
    await c.close();
  } finally { S.stop(); }
});

test("бұрынғы шығарылымның бумасы: ескі беттер жоғалмайды, өз стилімен ашылады, жаңа бетке араласпайды; жаңарту не өшіру ұсынылады", async ({ browser }) => {
  test.setTimeout(120_000);
  const S = await site();
  try {
    const c = await browser.newContext(); await blockFonts(c);
    const p = await c.newPage(), css = S.B + "assets/css/style.css", now = fs.readFileSync(path.join(ROOT, "assets/css/style.css"), "utf8");
    await p.goto(S.B + "index.html");
    await p.evaluate(async ([b, x]) => {
      const page = (t) => new Response(`<!DOCTYPE html><html lang="kk"><title>Ескі</title><h1>${t}</h1></html>`, { headers: { "Content-Type": "text/html; charset=utf-8" } });
      for (const k of ["ao17-pack-v1", "cs50kz-v158"]) {
        const q = await caches.open(k);
        await q.put(x, new Response("/*ескі*/")); await q.put(b + "assets/js/old-only.js", new Response("/*тек ескіде*/")); await q.put(b + "academy/business/b01.html", page("Ескі сабақ"));
        await q.put(b + "academy/m01/l01.html", new Response('<!DOCTYPE html><script src="../../assets/js/ao-gate.js"></script>', { headers: { "Content-Type": "text/html" } }));
      }
    }, [S.B, css]);
    await worker(p, S.B);
    await expect.poll(() => p.evaluate(async () => (await caches.keys()).filter((k) => /-v1$|v158/.test(k)))).toEqual(["ao17-pack-v1"]);
    S.off = true;
    await p.goto(S.B + "auyl.html#pack");
    const box = p.locator("[data-au-saved]");
    await expect(box).toContainText("интернетсіз әлі ашылады");
    expect(await served(p, css)).toBe(now);                       // жаңа бетке - жаңа стиль
    expect(await served(p, S.B + "assets/js/old-only.js").catch(() => "жоқ")).toBe("жоқ");   // жаңасы табылмаса да, ескісі берілмейді
    await p.goto(S.B + "academy/business/b01.html");
    await expect(p.locator("h1")).toHaveText("Ескі сабақ");
    expect(await served(p, css)).toBe("/*ескі*/");                // ескі бетке - өз стилі
    S.off = false; expect(await served(p, css)).toBe("/*ескі*/"); S.off = true;   // бет ашық тұрғанда байланыс оралса да
    await p.goto(S.B + "academy/m01/l01.html");              // бумаға түсіп қалған жабық қабық - бет емес
    await expect(p.locator("h1")).toHaveText("Бұл бет сақталмаған");
    await p.goto(S.B + "auyl.html#pack");
    await box.getByRole("button", { name: "Ескісін өшіру" }).click();
    await expect(box).not.toContainText("ескі нұсқа");
    expect(await p.evaluate(() => caches.has("ao17-pack-v1"))).toBe(false);
    await p.goto(S.B + "academy/business/b01.html");
    await expect(p.locator("h1")).toHaveText("Бұл бет сақталмаған");
    await c.close();
  } finally { S.stop(); }
});

test("сервер қате қайтарса (5xx): бет те, стилі де сақталған көшірмеден ашылады", async ({ browser }) => {
  test.setTimeout(120_000);
  const S = await site();
  try {
    const c = await browser.newContext(); await blockFonts(c);
    const p = await c.newPage(), css = S.B + "assets/css/style.css";
    await p.goto(S.B + "index.html");
    await worker(p, S.B);
    S.bad = true;
    await p.goto(S.B + "academies.html");
    await expect(p.locator("h1")).toBeVisible();
    expect(await served(p, css)).toBe(fs.readFileSync(path.join(ROOT, "assets/css/style.css"), "utf8"));
    await c.close();
  } finally { S.stop(); }
});

test("академия бумасы: фильмнің кейіпкерлері мен көріністері, мұғалімнің көмекшісі интернетсіз ашылады; жаңа шығарылымнан кейін бума өз файлдарымен қалады, жаңарту тек өзгергенін алады", async ({ browser }) => {
  test.setTimeout(240_000);
  const S = await site();
  try {
    const c = await browser.newContext(); await blockFonts(c);
    const p = await c.newPage(), js = "assets/js/ao-wings.js";
    await p.goto(S.B + "auyl.html#pack"); await worker(p, S.B);
    await expect(p.locator(".auyl[data-ready]")).toBeVisible();
    await p.selectOption("[data-au-ac]", "business");
    await p.click("[data-au-size]");
    await expect(p.locator("[data-au-go]")).toHaveText(/^Жүктеу, /, { timeout: 90_000 });
    await p.uncheck("[data-au-withaudio]");
    const was = await p.locator("[data-au-go]").textContent();
    await p.click("[data-au-go]");
    await expect(p.locator("[data-au-packinfo]")).toContainText("Бизнес мектебі сақталды", { timeout: 120_000 });
    // көрсетілген сан мен көлем - нақты сақталғаны; буманың файлдары сайттың өз кэшіне қосарланбайды
    const real = await p.evaluate(async () => { let n = 0, b = 0; for (const k of ["ao17-pack-a-business", "ao17-pack-base"]) for (const r of await (await caches.open(k)).matchAll()) { n++; b += (await r.blob()).size; } return { n, text: AO17Auyl.size(b), twice: !!(await (await caches.open((await caches.keys()).find((k) => /^cs50kz/.test(k)))).match("academy/business/b05.html")) }; });
    await expect(p.locator("[data-au-packinfo]")).toContainText(`${real.n} файл, ${real.text}`);
    expect(was).toBe(`Жүктеу, ${real.text}`);
    expect(real.twice).toBe(false);

    S.off = true;
    const lost = [];
    p.on("requestfailed", (r) => { if (r.url().startsWith(S.B) && !/\.mp3/.test(r.url())) lost.push(r.url()); });
    await p.goto(S.B + "academy/business/b05.html");
    await p.locator("#wp-f [data-big]").click();
    await expect(p.locator("#wp-f .wv-bg.on")).toHaveCount(1);
    await expect.poll(() => p.locator("#wp-f .wv-ac[data-f]").count()).toBeGreaterThan(0);
    const art = await p.evaluate(() => [...document.querySelectorAll("#wp-f .wv-ac, #wp-f .wv-bg")].map((x) => (x.style.backgroundImage.match(/url\("([^"]+)"/) || [])[1]).filter(Boolean));
    expect(art.length).toBeGreaterThan(1);
    expect(await p.evaluate((l) => Promise.all(l.map((s) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i.naturalWidth > 0); i.onerror = () => ok(false); i.src = s; }))), art)).toEqual(art.map(() => true));
    await p.goto(S.B + "komekshi.html?lesson=business/b05");
    await expect(p.locator("h1").first()).toHaveText("Мұғалімнің көмекшісі");
    await expect(p.locator(".km-msg")).toContainText("Жоспар дайын", { timeout: 15_000 });
    expect(lost).toEqual([]);

    // жаңа шығарылым: сайттың кэшінде жаңа скрипт, ал бумадан ашылған ескі бет өз бумасының скриптін алады
    await p.goto(S.B + "academy/business/b06.html");
    await p.evaluate(async (x) => { const k = (await caches.keys()).find((n) => /^cs50kz/.test(n)); await (await caches.open(k)).put(x, new Response("/*жаңа шығарылым*/")); }, S.B + js);
    expect(await served(p, S.B + js)).toBe(fs.readFileSync(path.join(ROOT, js), "utf8"));
    await p.goto(S.B + "index.html");
    expect(await served(p, S.B + js)).toBe("/*жаңа шығарылым*/");

    S.off = false; S.swap["academy/business/b06.html"] = fs.readFileSync(path.join(ROOT, "academy/business/b06.html"), "utf8").replace("</body>", "<!--жаңа--></body>");
    await p.goto(S.B + "auyl.html#pack");
    await expect(p.locator(".auyl[data-ready]")).toBeVisible();
    await p.locator("[data-au-ac]").selectOption("business");
    await p.click("[data-au-size]");
    await expect(p.locator("[data-au-go]")).toHaveText(`Жүктеу, ${await p.evaluate((n) => AO17Auyl.size(n), Buffer.byteLength(S.swap["academy/business/b06.html"]))}`, { timeout: 90_000 });
    await p.locator('[data-re="business"]').click();
    await expect(p.locator("[data-au-packinfo]")).toContainText("Бизнес мектебі сақталды", { timeout: 90_000 });
    S.off = true;
    await p.goto(S.B + "academy/business/b06.html");
    expect(await p.content()).toContain("<!--жаңа-->");
    await c.close();
  } finally { S.stop(); }
});

test("бүкіл сайт: тізім sitemap-тан, жабық беттің қабығы кірмейді, үзілгені жалғасады, қайта жүктегенде бәрі жаңарады", async ({ browser }) => {
  test.setTimeout(240_000);
  const S = await site();
  try {
    const loc = (u) => `<url><loc>https://example.org/s/${u}</loc></url>`, info = (p) => p.locator("[data-au-packinfo]");
    S.swap["sitemap.xml"] = `<urlset>${["", "komekshi.html", "academy/business/b01.html", "lectures/week-0.html"].map(loc).join("")}</urlset>`;
    S.swap["lectures/week-0.html"] = '<!DOCTYPE html><script src="../assets/js/ao-gate.js" data-path="lectures/week-0.html"></script>';
    const c = await browser.newContext(); await blockFonts(c);
    const p = await c.newPage(), get = p.locator("[data-au-get]");
    await p.goto(S.B + "auyl.html#pack"); await worker(p, S.B);
    await expect(p.locator(".auyl[data-ready]")).toBeVisible();
    await p.locator(".au-all summary").click();
    await get.click();
    await expect(info(p)).toContainText(/^[2-9]\d \/ /, { timeout: 30_000 });
    S.off = true;
    await expect(info(p)).toContainText("файл алынбады", { timeout: 60_000 });
    await expect(p.locator(".au-have")).toContainText("толық емес");
    S.off = false; S.hits = {};
    await p.locator('[data-re="*"]').click();
    await expect(info(p)).toContainText("Сайт сақталды", { timeout: 120_000 });
    const real = () => p.evaluate(async () => { let n = 0, b = 0, shell = 0; for (const q of await (await caches.open("ao17-pack-v2")).keys()) { n++; b += (await (await (await caches.open("ao17-pack-v2")).match(q)).blob()).size; if (/week-0/.test(q.url)) shell++; } return { t: `${n} файл, ${AO17Auyl.size(b)}`, n, shell }; });
    const a = await real();
    await expect(info(p)).toHaveText(`Сайт сақталды: ${a.t}.`);
    expect(a.shell).toBe(0);
    expect(S.hits["assets/img/wings/bg-night.svg"] || 0).toBeLessThanOrEqual(1);
    expect(Object.keys(S.hits).length).toBeLessThan(a.n);   // бұрын алынғаны қайта сұралмайды
    // толық сақталған бума қайта басылса, жаңа мәтін келеді
    S.swap["academy/business/b01.html"] = "<!DOCTYPE html><title>x</title><h1>Жаңа сабақ</h1>";
    S.hits = {};
    await get.click();
    await expect.poll(() => S.hits["academy/business/b01.html"] || 0).toBe(1);
    await expect(info(p)).toContainText("Сайт сақталды", { timeout: 120_000 });
    S.off = true;
    await p.goto(S.B + "academy/business/b01.html");
    await expect(p.locator("h1")).toHaveText("Жаңа сабақ");
    await p.goto(S.B + "auyl.html#pack");
    await p.locator('[data-del="*"]').click();
    await expect(p.locator("[data-del]")).toHaveCount(0);
    expect(await p.evaluate(() => caches.has("ao17-pack-v2"))).toBe(false);
    // құрылғыда орын бітсе, жүктеу тоқтап, себебі экранда қалады
    S.off = false;
    const cdp = await c.newCDPSession(p), origin = S.B.slice(0, -1), quotaSize = await p.evaluate(async () => (await navigator.storage.estimate()).usage + 300_000);
    await cdp.send("Storage.overrideQuotaForOrigin", { origin, quotaSize });
    await p.locator(".au-all summary").click();
    await get.click();
    await expect(p.locator("[data-au-run]")).toBeHidden({ timeout: 60_000 });
    await p.waitForTimeout(700);
    await expect(info(p)).toContainText("орын жетпеді");
    await c.close();
  } finally { S.stop(); }
});
