// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// Жабық платформа беттерінің қорғанысы (tools/build.py: platform_csp; assets/js/ao-ui.js; docs/SECURITY.md):
//  * login.html, admin.html, student.html: Content-Security-Policy <head>-тің басында, кез келген стиль мен скрипттен бұрын;
//  * саясат қатаң: inline скрипт пен eval жоқ, object-src 'none', сұраныс тек өз сайтымызға және Supabase жобасына
//    (адресі assets/js/ao.js-тен);
//  * браузер оны шынымен қолданады: бетке кіріп кеткен <script> пен onerror="..." орындалмайды, ал беттің өз жұмысы бұзушылықсыз;
//  * бет басқа беттің iframe-інде ашылса, панель салынбайды (clickjacking).
// Беттердің толық жұмысын CSP-мен ao17-*.spec.js пен ao-content.spec.js тексереді: консольдағы кез келген бұзушылық - қате.
// Supabase жауаптары тестте беріледі (желіге шықпайды).
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { blockFonts, collectErrors, ROOT } = require("../support/helpers");
const PLATFORM = ["login.html", "admin.html", "control.html", "student.html"];
const API = fs.readFileSync(path.join(ROOT, "assets/js/ao.js"), "utf8").match(/url: "(https:\/\/[a-z0-9]+\.supabase\.co)"/)[1];
const policyOf = (html) => (html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/) || [])[1];
const directives = (p) => Object.fromEntries(p.split(";").map((d) => d.trim().split(/\s+/)).map(([k, ...v]) => [k, v]));

test("CSP: үш платформа бетінде, <head>-тің басында; саясат қатаң; Supabase адресі ao.js-пен бірдей", () => {
  for (const f of PLATFORM) {
    const html = fs.readFileSync(path.join(ROOT, f), "utf8");
    const head = html.slice(0, html.indexOf("</head>"));
    const p = policyOf(head);
    expect(p, f).toBeTruthy();
    const at = head.indexOf('http-equiv="Content-Security-Policy"');
    for (const tag of ["<script", "<link", "<style"]) {   // <meta> CSP одан кейінгі жүктеулерге ғана әсер етеді
      const i = head.indexOf(tag);
      if (i >= 0) expect(at, `${f}: CSP ${tag}-тен бұрын тұруы керек`).toBeLessThan(i);
    }
    const d = directives(p);
    expect(d["default-src"], f).toEqual(["'self'"]);
    expect(d["script-src"], f).toEqual(["'self'", "blob:", "'inline-speculation-rules'"]);
    expect(p, f).not.toContain("unsafe-eval");
    expect(d["style-src"], f).toEqual(["'self'", "'unsafe-inline'"]);
    expect(d["img-src"], f).toEqual(["'self'", "data:"]);
    expect(d["connect-src"], f).toEqual(["'self'", API, API.replace("https://", "wss://")]);
    expect(d["object-src"], f).toEqual(["'none'"]);
    expect(d["base-uri"], f).toEqual(["'self'"]);
    expect(d["form-action"], f).toEqual(["'self'"]);
  }
});

// Ең аз мок: кірген пайдаланушы (admin.html - Super Admin, student.html - оқушы), қалған сұраныстың бәрі бос тізім
async function mockSession(context, role) {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const user = { id: "u-" + role, aud: "authenticated", role: "authenticated", email: role + "@example.com", app_metadata: {}, user_metadata: {}, created_at: "2026-01-01T00:00:00Z" };
  const session = { access_token: `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: user.id, exp, role: "authenticated", aud: "authenticated" })}.sig`,
    token_type: "bearer", expires_in: 3600, expires_at: exp, refresh_token: "r", user };
  const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
  await context.addInitScript((s) => localStorage.setItem("ao17:auth", s), JSON.stringify(session));
  await context.route(/fuzkjjfpknnpauykzfip\.supabase\.co\/(.*)$/, async (route) => {
    const req = route.request(), p = new URL(req.url()).pathname;
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
    const json = (body, status = 200) => route.fulfill({ status, contentType: "application/json", headers: CORS, body: JSON.stringify(body) });
    if (p.endsWith("/rest/v1/ao_profiles")) return json([{ id: user.id, email: user.email, display_name: "Тест", role, must_change_password: false }]);
    if (p.includes("/rest/v1/")) return json([]);
    if (p.includes("/auth/v1/token")) return json(session);
    if (p.includes("/auth/v1/")) return json(user);
    return json({ message: "тестте күтілмеген сұраныс: " + p }, 404);
  });
}

const READY = { "login.html": '[data-tab="in"]', "admin.html": ".ao-admin", "control.html": ".ct-tabs", "student.html": '[data-form="join"]' };

for (const f of PLATFORM) {
  test(`${f}: браузер CSP-ді қолданады - беттің өз жұмысында бұзушылық жоқ, кіріп кеткен скрипт орындалмайды`, async ({ page, context }) => {
    await blockFonts(context);
    const errs = collectErrors(page);
    if (f !== "login.html") await mockSession(context, f === "admin.html" || f === "control.html" ? "admin" : "student");
    await page.addInitScript(() => {
      window.__csp = [];
      document.addEventListener("securitypolicyviolation", (e) => window.__csp.push(e.effectiveDirective));
    });
    await page.goto(f);
    await expect(page.locator(READY[f])).toBeVisible();
    expect(new URL(page.url()).pathname.endsWith("/" + f), "бет басқа бетке бұрылмады").toBe(true);
    await page.waitForTimeout(500);   // кейінге қалған жүктеулер (feedback.js, синхрондау) аяқталсын
    expect(await page.evaluate(() => window.__csp)).toEqual([]);
    expect(errs).toEqual([]);
    // Бетке HTML кіріп кетті делік (мысалы, қате экрандалған мән): ол кодты іске қоса алмауы керек
    const r = await page.evaluate(async () => {
      const s = document.createElement("script");
      s.textContent = "window.__pwned = 'script'";
      document.head.appendChild(s);
      const d = document.createElement("div");
      d.innerHTML = '<img src="data:," onerror="window.__pwned2 = \'onerror\'">';
      document.body.appendChild(d);
      const x = document.createElement("script");
      x.src = "https://csp-test.invalid/x.js";   // .invalid - ешқашан желіге шықпайды
      document.head.appendChild(x);
      await new Promise((ok) => setTimeout(ok, 300));
      return { a: window.__pwned, b: window.__pwned2, csp: window.__csp.slice().sort() };
    });
    expect(r.a).toBeUndefined();
    expect(r.b).toBeUndefined();
    expect(r.csp).toEqual(["script-src-attr", "script-src-elem", "script-src-elem"]);
  });
}

test("iframe ішінде платформа беті салынбайды: басатын батырма жоқ, «Бөлек ашу» сілтемесі (clickjacking)", async ({ page, context, baseURL }) => {
  await blockFonts(context);
  // Жоғарғы бет те жергілікті серверден: Chromium жария беттен (about:blank) жергілікті серверге iframe ашуды өзі бұғаттайды
  await page.goto("privacy.html");
  for (const f of PLATFORM) {
    await page.evaluate((src) => {
      document.getElementById("frame-test")?.remove();
      const fr = document.createElement("iframe");
      Object.assign(fr, { id: "frame-test", src, title: "тест" });
      fr.style.cssText = "width:900px;height:600px";
      document.body.appendChild(fr);
    }, baseURL + f);
    const fr = page.frameLocator("#frame-test");
    await expect(fr.locator(".ao-page [role=alert]")).toHaveText("Бұл бетті басқа сайттың ішінде ашуға болмайды. Бөлек ашу");
    await expect(fr.locator(".ao-page a[target=_top]")).toHaveAttribute("href", `${baseURL}${f}`);
    await expect(fr.locator(".ao-page form, .ao-page button, .ao-page input")).toHaveCount(0);
  }
});
