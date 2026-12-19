// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// Мұғалім панелі, «Ашылатын мазмұн» (assets/js/ao-groups.js, ao-ui.js): курс бір бірлік ретінде басқарылады, беттер апта/бөлім
// топтарында (әдепкіде жабық), бүкіл топ бір әрекетпен ашылады не жабылады. Тексереміз: топтау ережесі (AO17 CS апта атауымен,
// Senior, құралдар; үлкен тізім ондықтарға), топтың күйі, «Топқа қолдану» сұраныстары, ұялы экранда ауыстырғыш қысылмайды, axe.
// Supabase жауаптары тестте беріледі (желіге шықпайды).
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { blockFonts, collectErrors, addAxe } = require("../support/helpers");
const ROOT = path.resolve(__dirname, "../..");
const JS = ["assets/js/ao17-modules.js", "assets/js/ao-groups.js"].map((f) => fs.readFileSync(path.join(ROOT, f), "utf8"));

const L = (m, n, title) => ({ path: `academy/${m}/l${String(n).padStart(2, "0")}.html`, course: "academy", kind: "lecture", title: title || `${m} сабақ ${n}` });
const PAGES = [
  L("m01", 1, "Пікір және ақиқат мәні"), L("m01", 2, "Терістеу, конъюнкция, дизъюнкция"), L("m01", 3, "Импликация және эквиваленттік"),
  L("m02", 1), L("m02", 2), L("m09", 1), L("m10", 1), L("s01", 1), L("s02", 1),
  { path: "academy/exam.html", course: "academy", kind: "test", title: "AO17 CS емтиханы" },
  ...Array.from({ length: 25 }, (_, i) => ({ path: `math/lectures/week-${i}.html`, course: "math", kind: "lecture", title: `Математика ${i}` })),
  { path: "math/exam.html", course: "math", kind: "test", title: "Математика емтиханы" },
];

test("AOGroups: AO17 CS - апта атауымен, апта ретімен, Senior, құралдар; 20-дан көп бет - ондықтарға", async ({ page }) => {
  await page.goto("about:blank");
  for (const c of JS) await page.addScriptTag({ content: c });
  const r = await page.evaluate((pages) => {
    const G = window.AOGroups;
    const pick = (cid) => G.group(cid, pages.filter((p) => p.course === cid), window.AO17_MODULES).map((g) => [g.key, g.title, g.pages.length]);
    return { academy: pick("academy"), math: pick("math"), noNames: G.group("academy", pages.slice(0, 1)).map((g) => g.title), ov: G.overrides(pages.slice(0, 3), { "page:academy/m01/l01.html": { open: false }, "page:academy/m01/l02.html": { open: true } }) };
  }, PAGES);
  expect(r.academy).toEqual([
    ["m01", "1-апта · Логика және пайымдау", 3], ["m02", "2-апта · Математикалық дәлелдеу", 2], ["m09", expect.stringMatching(/^9-апта · /), 1],
    ["m10", expect.stringMatching(/^10-апта · /), 1], ["s01", "Senior 1 · Бағдарламалық архитектура", 1], ["s02", expect.stringMatching(/^Senior 2 · /), 1],
    ["other", "Құралдар мен бағалау", 1],
  ]);
  expect(r.math).toEqual([["lectures:1", "Лекциялар 1-10", 10], ["lectures:2", "Лекциялар 11-20", 10], ["lectures:3", "Лекциялар 21-25", 5], ["other", "Курс беттері", 1]]);
  expect(r.noNames).toEqual(["1-апта"]);
  expect(r.ov).toEqual({ open: 1, closed: 1 });
});

async function mockAdmin(context, grants) {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const user = { id: "u-t", aud: "authenticated", role: "authenticated", email: "t@example.com", app_metadata: {}, user_metadata: {}, created_at: "2026-01-01T00:00:00Z" };
  const session = { access_token: `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: user.id, exp, role: "authenticated", aud: "authenticated" })}.sig`,
    token_type: "bearer", expires_in: 3600, expires_at: exp, refresh_token: "r", user };
  const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
  const reqs = [];
  await context.addInitScript((s) => localStorage.setItem("ao17:auth", s), JSON.stringify(session));
  // мұғалімнің MFA ұсынысын (teacher-mfa.spec.js тексереді) жасырамыз: бұл тест басқа бөлім туралы
  await context.addInitScript(() => localStorage.setItem("ao17:mfa-later", String(Date.now() + 86400000)));
  await context.route(/fuzkjjfpknnpauykzfip\.supabase\.co\/(.*)$/, async (route) => {
    const req = route.request(), u = new URL(req.url()), p = u.pathname;
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
    const json = (body, status = 200) => route.fulfill({ status, contentType: "application/json", headers: CORS, body: body == null ? "" : JSON.stringify(body) });
    if (p.endsWith("/rest/v1/ao_grants")) {
      if (req.method() === "GET") return json(grants);
      reqs.push({ method: req.method(), query: decodeURIComponent(u.search), body: req.postData() ? JSON.parse(req.postData()) : null });
      return json(null, req.method() === "DELETE" ? 204 : 201);
    }
    if (p.endsWith("/rest/v1/ao_profiles")) return json([{ id: user.id, email: user.email, display_name: "Мұғалім", role: "teacher", must_change_password: false }]);
    if (p.endsWith("/rest/v1/ao_pages")) return json(PAGES);
    const rpc = (p.match(/\/rest\/v1\/rpc\/([a-z_]+)$/) || [])[1];
    if (rpc === "ao_admin_overview") return json([{ id: "c1", title: "7А сынып", join_code: "ABCDEFGH", invite_token: "t".repeat(32), join_open: true, archived: false, members: 0, grants: 1 }]);
    if (rpc) return json([]);
    if (p.endsWith("/rest/v1/ao_progress")) return json([]);
    if (p.includes("/auth/v1/token")) return json(session);
    if (p.includes("/auth/v1/")) return json(user);
    return json({ message: "тестте күтілмеген сұраныс: " + p }, 404);
  });
  return reqs;
}

test("«Ашылатын мазмұн»: курс бір бірлік, беттер топта (әдепкіде жабық); топтың күйі; «Топқа қолдану» бір сұраныспен; axe таза", async ({ page, context }) => {
  await blockFonts(context);
  const errs = collectErrors(page);
  const reqs = await mockAdmin(context, [{ class_id: "c1", scope: "course", target: "academy", open: true }, { class_id: "c1", scope: "page", target: "academy/m01/l01.html", open: false }]);
  await page.goto("admin.html");
  await page.locator('[data-class="c1"]').click();
  const ac = page.locator('.ao-course[data-course="academy"]');
  await ac.locator("> summary").click();
  await expect(ac.locator(".ao-group")).toHaveCount(7);
  await expect(ac.locator(".ao-group > summary b").first()).toHaveText("1-апта · Логика және пайымдау");
  await expect(ac.locator(".ao-group > summary small").first()).toHaveText("3 бет · ерекше: 1 жабық");
  await expect(ac.locator('.ao-group[data-group="m02"] > summary small')).toHaveText("2 бет · курс бойынша");
  await expect(ac.locator('.ao-grant[data-scope="page"]').first()).toBeHidden();   // топ ашылмайынша жеке беттер көрінбейді
  await expect(page.locator('.ao-course[data-course="math"] .ao-group')).toHaveCount(4);
  const g1 = ac.locator('.ao-group[data-group="m01"]');
  await g1.locator("> summary").click();
  await expect(g1.locator('.ao-grant[data-scope="page"]')).toHaveCount(3);
  await g1.locator("[data-gstate]").selectOption("open");
  await g1.locator("[data-gsave]").click();
  await expect(page.locator("[data-cmsg]")).toHaveText("Сақталды ✓ 1-апта · Логика және пайымдау: 3 бет");
  const up = reqs.find((r) => r.method === "POST");
  expect(up.query).toContain("on_conflict=class_id,scope,target");
  expect(up.body.map((x) => [x.target, x.open, x.scope, x.class_id])).toEqual([1, 2, 3].map((n) => [`academy/m01/l0${n}.html`, true, "page", "c1"]));
  // қайта сызғаннан кейін курс пен ашылған топ ашық күйінде қалады
  await expect(page.locator('.ao-course[data-course="academy"]')).toHaveAttribute("open", "");
  await expect(page.locator('.ao-course[data-course="academy"] .ao-group[data-group="m01"]')).toHaveAttribute("open", "");
  await expect(page.locator('.ao-course[data-course="academy"] .ao-group[data-group="m01"] > summary small')).toHaveText("3 бет · ерекше: 1 жабық");
  const g2 = page.locator('.ao-course[data-course="academy"] .ao-group[data-group="m02"]');
  await g2.locator("> summary").click();
  await g2.locator("[data-gstate]").selectOption("inherit");
  await g2.locator("[data-gsave]").click();
  await expect(page.locator("[data-cmsg]")).toHaveText("Сақталды ✓ 2-апта · Математикалық дәлелдеу: 2 бет");
  const del = reqs.find((r) => r.method === "DELETE");
  expect(del.query).toContain("class_id=eq.c1");
  expect(del.query).toContain("scope=eq.page");
  expect(del.query).toContain("target=in.(academy/m02/l01.html,academy/m02/l02.html)");   // postgrest-js тек «,()» бар мәнді тырнақшаға алады
  await page.emulateMedia({ reducedMotion: "reduce" });   // .reveal (main.js) экраннан төменгі тақырыпты біртіндеп көрсетеді: axe өтпелі мөлдірлікті өлшемесін
  await addAxe(page);
  const v = await page.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
    .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
  expect(v).toEqual([]);
  expect(errs).toEqual([]);
});

test("360px: топтағы беттің ауыстырғышы қысылмайды («Курс бойынша» толық), бет көлденең жылжымайды", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 360, height: 740 }, colorScheme: "dark" });
  await blockFonts(context);
  await mockAdmin(context, []);
  const page = await context.newPage();
  await page.goto("admin.html");
  await page.locator('[data-class="c1"]').click();
  await page.locator('.ao-course[data-course="academy"] > summary').click();
  const g1 = page.locator('.ao-group[data-group="m01"]');
  await g1.locator("> summary").click();
  const widths = await g1.locator('.ao-grant[data-scope="page"] select').evaluateAll((ss) => ss.map((s) => {
    const probe = document.createElement("span"); probe.textContent = s.options[s.selectedIndex].text; probe.style.font = getComputedStyle(s).font; probe.style.position = "absolute"; document.body.appendChild(probe);
    const need = probe.getBoundingClientRect().width; probe.remove();
    return s.getBoundingClientRect().width - need;
  }));
  for (const w of widths) expect(w).toBeGreaterThan(8);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await context.close();
});
