// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды.
/* Автордың көзі: жиналған тараудың есептерін барлық қадамы ашық күйде суретке түсіреді, көлденең асқан формулаларды айтады. Нұсқаулық: docs/MATH-TALDAU.md.

   node tools/math_taldau/_look.js kompleks.muavr:7 kompleks.tubir:3          # 1280 және 360 px, жарық тема
   node tools/math_taldau/_look.js kompleks --w 360 --dark --out /tmp/k       # тараудың мазмұны мен әр түрінің 1-нұсқасы
   node tools/math_taldau/_look.js kompleks.muavr:7 --board                    # тақта режимінің соңғы кадры, 1920 x 1080
   Алдымен бетті жина: python3 tools/math_taldau_build.py --only kompleks. Сервер керек емес: өзі ашып, өзі жабады. */
const fs = require("fs"), http = require("http"), os = require("os"), path = require("path");
const ROOT = path.resolve(__dirname, "../.."), args = process.argv.slice(2), opt = (name, def) => { const i = args.indexOf("--" + name); return i < 0 ? def : args.splice(i, 2)[1]; }, flag = (name) => { const i = args.indexOf("--" + name); return i >= 0 && !!args.splice(i, 1); };
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg" };

function browser() {
  for (const p of ["playwright", path.join(ROOT, "tests/node_modules/playwright")]) { try { return require(p).chromium; } catch (e) { /* келесісі */ } }
  console.error("playwright табылмады: cd tests && npm ci"); process.exit(1);
}
const serve = () => new Promise((done) => {
  const s = http.createServer((q, r) => {
    const f = path.normalize(path.join(ROOT, decodeURIComponent(q.url.split(/[?#]/)[0])));
    if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { "Content-Type": MIME[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
  }).listen(0, "127.0.0.1", () => done(s));
});

(async () => {
  const widths = opt("w", "1280,360").split(",").map(Number), dir = opt("out", path.join(os.tmpdir(), "taldau")), dark = flag("dark"), wall = flag("board"), list = [];
  for (const a of args) {
    const m = /^([a-z0-9]+)(?:\.([a-z0-9]+))?(?::(\d+))?$/.exec(a), page = m && path.join(ROOT, `math/taldau-${m[1]}.html`);
    if (!m || !fs.existsSync(page)) { console.error(`${a}: пішімі тарау.түр:нұсқа, беті жиналған болуы керек (math_taldau_build.py --only …)`); process.exit(1); }
    if (m[2]) list.push([m[1], m[2], +(m[3] || 1)]);
    else list.push([m[1], "", 0], ...[...fs.readFileSync(page, "utf8").matchAll(/data-type="([a-z0-9]+)"/g)].map((t) => [m[1], t[1], 1]));
  }
  if (!list.length) { console.error("Қай есепті көрсетейін? Мысалы: kompleks.muavr:7"); process.exit(1); }
  fs.mkdirSync(dir, { recursive: true });
  const s = await serve(), b = await browser().launch(), base = `http://127.0.0.1:${s.address().port}/math/`;
  let bad = 0;
  for (const w of wall ? [1920] : widths) {
    const p = await b.newPage({ viewport: { width: w, height: wall ? 1080 : w < 700 ? 780 : 900 }, colorScheme: dark ? "dark" : "light", reducedMotion: "reduce" });
    p.on("pageerror", (e) => { bad++; console.log("  БЕТ ҚАТЕСІ:", e.message); });
    await p.addInitScript((t) => { try { localStorage.setItem("theme", t); } catch (e) { /* болмаса да болады */ } }, dark ? "dark" : "light");
    for (const [slug, type, v] of list) {
      const name = [slug, type || "mazmun", v || "", wall ? "taqta" : w, dark ? "d" : ""].filter(Boolean).join("-") + ".png", file = path.join(dir, name);
      await p.goto("about:blank"); await p.goto(`${base}taldau-${slug}.html${type ? `#${type}-${v}` : ""}`);
      await p.waitForSelector(type ? ".mt-task" : ".mt-tools", { timeout: 20000 });
      await p.evaluate(() => document.fonts.ready);
      if (!type) { await p.screenshot({ path: file, fullPage: true }); console.log(file); continue; }
      if (wall) { await p.click(".mt-tob"); await p.keyboard.press("End"); await p.waitForTimeout(250); await p.screenshot({ path: file }); console.log(file); continue; }
      await p.click(".mt-solve .mt-acts .btn"); await p.click(".mt-next .mt-quiet");
      await p.waitForTimeout(250);
      await p.evaluate(() => document.body.querySelectorAll("*").forEach((e) => { if (/fixed|sticky/.test(getComputedStyle(e).position)) e.style.visibility = "hidden"; }));   // қалқып тұратын мәзір суретті жаппасын
      const wide = await p.evaluate(() => [...document.querySelectorAll(".mt-main .katex-display")].filter((d) => d.scrollWidth > d.clientWidth + 2).map((d) => (d.querySelector("annotation") || d).textContent + `  (${d.scrollWidth} > ${d.clientWidth} px)`));
      const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      await (await p.$(".mt-main")).screenshot({ path: file });
      console.log(file);
      if (over > 0) { bad++; console.log(`  ҚАТЕ: бет ${over} px көлденең асып тұр`); }
      wide.forEach((t) => console.log(`  ${w} px: формула өз ішінде айналады: ${t}`));
    }
    await p.close();
  }
  await b.close(); s.close();
  process.exit(bad ? 1 : 0);
})();
