// Нағыз офлайн: бөлек сервермен service worker тіркеледі, сосын сервер тоқтатылады.
// (context.setOffline service worker-дің fetch-іне әсер етпейді, сондықтан серверді шынымен өшіреміз.)
const { test, expect } = require("@playwright/test");
const { spawn } = require("child_process");
const path = require("path");

test("офлайн: беттер кэштен қатесіз ашылады, белгісіз бет басты бетке түседі", async ({ browser }) => {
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
    srv.kill();
    await new Promise((r) => setTimeout(r, 500));
    for (const u of ["index.html", "lectures/week-3.html", "lectures/week-6.html", "alash.html", "practice.html", "profile.html", "glossary.html", "cpp/index.html", "java/index.html"]) {
      await p.goto(B + u);
      await expect(p.locator("h1").first()).toBeVisible();
    }
    await p.goto(B + "jok-bet.html");
    await expect(p.locator("h1").first()).toContainText("Алаш бастаған білім жолы");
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
