// Ортақ көмекшілер: беттер тізімі, Pyodide-ті жергілікті файлдан беру, Supabase мок-маршруты.
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "../..");
const PAGES = [
  ...fs.readdirSync(ROOT).filter((f) => f.endsWith(".html")),
  ...fs.readdirSync(path.join(ROOT, "lectures")).filter((f) => f.endsWith(".html")).map((f) => "lectures/" + f),
  // Қосымша курстар: <код>/index.html және <код>/lectures/*.html
  ...["python", "sql", "ai", "web", "cpp", "java", "en", "math"].filter((c) => fs.existsSync(path.join(ROOT, c))).flatMap((c) => [
    c + "/index.html",
    ...(c === "en" || c === "math" ? fs.readdirSync(path.join(ROOT, c)).filter((f) => f.endsWith(".html") && f !== "index.html").map((f) => `${c}/${f}`) : []),
    ...(fs.existsSync(path.join(ROOT, c, "lectures")) ? fs.readdirSync(path.join(ROOT, c, "lectures")) : []).filter((f) => f.endsWith(".html"))
      // math: бет-тұғырлар (<!-- soon -->) бірдей құрылымды, оларды math-course.spec.js тексереді; мұнда тек дайын сабақтар
      .filter((f) => c !== "math" || !fs.readFileSync(path.join(ROOT, c, "lectures", f), "utf8").includes("<!-- soon -->")).map((f) => `${c}/lectures/${f}`),
  ]),
].sort();

// Pyodide CDN-і → tests/node_modules/pyodide (желісіз, тұрақты). Бумада жоқ файл болса — желіге жібереміз.
const PYDIR = path.join(__dirname, "../node_modules/pyodide/");
async function routePyodide(context) {
  // Ресми CDN жолы (pyodide/v0.26.4/full/) және npm жолы (npm/pyodide@0.26.4/): екеуі де жергілікті npm бумасынан беріледі
  await context.route(/cdn\.jsdelivr\.net\/(?:npm\/pyodide@0\.26\.4\/(?:full\/)?|pyodide\/v0\.26\.4\/full\/)([^?]*)/, async (route) => {
    const f = route.request().url().match(/(?:full\/|pyodide@0\.26\.4\/)([^?\/]*)(?:\?.*)?$/)[1];
    const file = path.join(PYDIR, f);
    if (!fs.existsSync(file)) return route.continue();
    const type = f.endsWith(".wasm") ? "application/wasm" : /\.m?js$/.test(f) ? "application/javascript" : f.endsWith(".json") ? "application/json" : "application/octet-stream";
    await route.fulfill({ status: 200, body: fs.readFileSync(file), headers: { "content-type": type, "access-control-allow-origin": "*" } });
  });
}

// Сыртқы қаріптерді тоқтатамыз: тест жылдамырақ және желіге тәуелсіз.
// highlight.js (cdnjs) - жергілікті npm бумасынан: тесттер CI-дегідей (код бояуымен) және желісіз жүрсін.
const HLDIR = path.join(__dirname, "../node_modules/@highlightjs/cdn-assets/");
async function blockFonts(context) {
  // «АЛАШ 1917» кіріспесі басты бетті ~5 с жабады: тесттерде әдепкі бойынша «көрілді» (кіріспенің өз тестінде бұл кілт алынады)
  await context.addInitScript(() => { try { if (!sessionStorage.getItem("ao17:test-intro")) sessionStorage.setItem("ao17:intro", "1"); if (!sessionStorage.getItem("ao17:test-gate")) sessionStorage.setItem("ao17:team-pl", "1"); } catch (e) { /* about:blank */ } });
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, body: "", headers: { "content-type": "text/css" } }));
  await context.route(/cdnjs\.cloudflare\.com\/ajax\/libs\/highlight\.js\/11\.9\.0\/(.*)$/, (r) => {
    const f = path.join(HLDIR, r.request().url().match(/11\.9\.0\/([^?]*)/)[1]);
    if (!fs.existsSync(f)) return r.continue();
    return r.fulfill({ status: 200, body: fs.readFileSync(f), headers: { "content-type": f.endsWith(".css") ? "text/css" : "application/javascript", "access-control-allow-origin": "*" } });
  });
}

// Supabase → жергілікті PostgREST-мок (support/rest_mock.py), CLOUD_MOCK орнатылғанда ғана
async function routeSupabase(context, mock) {
  await context.route(/fuzkjjfpknnpauykzfip\.supabase\.co\/(.*)$/, async (route) => {
    const req = route.request();
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" } });
    const url = req.url().replace(/^https:\/\/fuzkjjfpknnpauykzfip\.supabase\.co/, mock);
    const r = await fetch(url, { method: "POST", headers: { apikey: req.headers()["apikey"] || "", "content-type": "application/json" }, body: req.postData() });
    await route.fulfill({ status: r.status, body: await r.text(), headers: { "content-type": "application/json", "access-control-allow-origin": "*" } });
  });
}

// Платформа беттерінде CSP бар (tools/build.py: script-src 'self'): inline скрипт орындалмайды, сондықтан axe-ті
// сайттың өз адресінен жүктейміз (тест сервері репозиторийдің түбін береді: tests/node_modules/axe-core/...).
const AXE_URL = "/" + path.relative(ROOT, require.resolve("axe-core/axe.min.js")).split(path.sep).join("/");
async function addAxe(page) {
  await page.addScriptTag({ url: AXE_URL });
}

function collectErrors(page) {
  const errs = [];
  page.on("pageerror", (e) => errs.push("JS: " + e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/net::|Failed to load resource|ERR_|favicon|Blocked autofocusing|Blocked script execution in 'about:/.test(m.text())) errs.push("console: " + m.text()); });
  page.on("dialog", (d) => d.accept());
  return errs;
}

// Дербес авторлық курстар (cpp, java): бар лекция файлдарының саны (лекцияларды басқа агенттер біртіндеп жазады)
const OWN = ["cpp", "java"];
const ownLectures = (c) => (fs.existsSync(path.join(ROOT, c, "lectures")) ? fs.readdirSync(path.join(ROOT, c, "lectures")).filter((f) => /^week-\d+\.html$/.test(f)) : []);

// Кіруді талап ететін беттер (ao-ui.js requireUser): сессиясыз AO.me() жауабынан кейін login.html-ге өтеді.
// Жауап уақыты әр жүгірісте әртүрлі, сондықтан бетті оқу не келесі бетке өту осы өтуді күтеді
// (әйтпесе evaluate «Execution context was destroyed», ал goto «interrupted by another navigation» береді).
const NEEDS_LOGIN = /(^|\/)(student|admin|control)\.html$/;
async function settleLogin(page, url) {
  if (!NEEDS_LOGIN.test(String(url).split(/[?#]/)[0])) return;
  await page.waitForURL(/login\.html/, { timeout: 15_000 }).catch(() => {});
  await page.waitForLoadState("load").catch(() => {});
}
// Түс пен орын орныққанша күтеді (axe мен өлшеу алдында). Ата элементтің түсі ауысқанда балаларында жаңа transition басталады:
// сондықтан бір рет емес, төрт кадр қатарынан тыныш болғанша қараймыз. Шегі - 4 с.
async function calm(page) {
  await page.evaluate(() => new Promise((done) => {
    const end = performance.now() + 4000;
    let quiet = 0;
    const live = () => document.getAnimations().some((a) => a.playState === "running" && a.timeline === document.timeline && a.effect && Number.isFinite(a.effect.getComputedTiming().endTime));
    const tick = () => { quiet = live() ? 0 : quiet + 1; if (quiet > 3 || performance.now() > end) done(); else requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }));
}

module.exports = { OWN, ownLectures, ROOT, PAGES, routePyodide, blockFonts, routeSupabase, collectErrors, addAxe, calm, settleLogin };
