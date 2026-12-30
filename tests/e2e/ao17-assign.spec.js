// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// Тапсырмалар (supabase/platform.sql: ao_assignments; assets/js/ao17-assign.js; docs/PLATFORM.md). Құқықты дерекқор шешеді -
// оны supabase/platform_test.sql тексереді. Мұнда:
//  * орындалу ережесі: сабақ меңгерілсе, сынақ 70%-дан; мерзімнен кейін - «кешікті», мерзімі өтсе - «мерзімі өтті»;
//  * мұғалім панелі: «Тапсырмалар» - беру (дұрыс сұраныс), оқушылар бойынша күйі, өшіру, қайталанған тапсырма туралы хабар;
//  * оқушы кабинеті: «Менің тапсырмаларым» - күйі осы құрылғыдағы прогрестен; дерекқор жаңартылмаса - қалған бөлімдер жұмыс істейді;
//  * академия сабағы (kind "acad", assets/js/ao-acad.js): беру, күйі оқушы жиынтығынан (snapshot.a), «Академия журналы» мен CSV,
//    оқушы кабинеті және бұлтқа жіберілетін жиынтық (тек id мен сан, басқа құрылғыдағы прогреспен біріктірілген).
// Supabase жауаптары тестте беріледі (желіге шықпайды).
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { blockFonts, collectErrors, addAxe } = require("../support/helpers");
const ROOT = path.resolve(__dirname, "../..");
const ASSIGN_JS = fs.readFileSync(path.join(ROOT, "assets/js/ao17-assign.js"), "utf8");
const CATALOG = JSON.parse(fs.readFileSync(path.join(ROOT, "assets/js/ao-catalog.js"), "utf8").match(/window\.AO_CATALOG = (.*);\s*$/s)[1]);
const GROUPS = CATALOG.groups.filter(([g]) => CATALOG.academies.some((a) => a.g === g)).length;
const lessonT = (aid, lid) => CATALOG.academies.find((a) => a.id === aid).lessons.find((L) => L.id === lid).t;
const DAY = 86400000;
const iso = (ms) => new Date(ms).toISOString();

test("AO17Assign: сабақ меңгерілсе, сынақ 70%-дан орындалды; мерзімнен кейін - кешікті; сілтемелер; жарамсыз нысана", async ({ page }) => {
  await page.goto("about:blank");
  await page.emulateMedia({ reducedMotion: "reduce" });   // .reveal (main.js) экраннан төменгі тақырыпты біртіндеп көрсетеді: axe өтпелі мөлдірлікті өлшемесін
  await page.addScriptTag({ content: ASSIGN_JS });
  const now = Date.now();
  const r = await page.evaluate(([now, DAY]) => {
    const T = window.AO17Assign;
    const iso = (ms) => new Date(ms).toISOString();
    const data = T.fromData({
      "cs50kz:academy": { v: 1, lessons: { "ao17-foundation.m01.l02": { mastered: now - 5 * DAY, score: 90 }, "ao17-foundation.m01.l03": { score: 40 } } },
      "ao17cs:exam": { w1: { best: 80, bestAt: now - 2 * DAY, at: now - DAY, runs: 2 }, w2: { best: 60, at: now - DAY, runs: 1 } },
    });
    const L = (t, due) => ({ kind: "lesson", target: t, due_at: due });
    const X = (t, due) => ({ kind: "test", target: t, due_at: due });
    return {
      lessonDone: T.status(L("ao17-foundation.m01.l02", iso(now + DAY)), data, now),
      lessonLate: T.status(L("ao17-foundation.m01.l02", iso(now - 7 * DAY)), data, now).state,
      lessonPending: T.status(L("ao17-foundation.m01.l03", iso(now + DAY)), data, now),
      testDone: T.status(X("w1", iso(now - DAY)), data, now).state,
      testLate: T.status(X("w1", iso(now - 3 * DAY)), data, now).state,
      testOverdue: T.status(X("w2", iso(now - DAY)), data, now),
      noDue: T.status(X("w5", null), data, now).state,
      hrefs: [T.href(L("ao17-foundation.m10.l10")), T.href(X("w12")), T.href(X("p1")), T.href(X("p2")), T.href(X("final")), T.planHref(L("ao17-foundation.m03.l07")), T.planHref(X("w1"))],
      lessonOf: [T.lessonOf("academy/m04/l09.html"), T.lessonOf("academy/teach/m04.html"), T.lessonOf("academy/m13/l01.html")],
      invalid: [T.valid(X("w13")), T.valid(L("ao17-senior.s01.l01")), T.valid({ kind: "page", target: "x" }), T.href(X("../x"))],
      sum: T.summary(X("w1", iso(now - 3 * DAY)), [{ snapshot: { d: { "ao17cs:exam": { w1: { best: 100, bestAt: now - 4 * DAY } } } } }, { snapshot: { d: { "ao17cs:exam": { w1: { best: 90, bestAt: now - DAY } } } } }, { snapshot: null }], now),
    };
  }, [now, DAY]);
  expect(r.lessonDone).toMatchObject({ state: "done", label: "Орындады", score: 90 });
  expect(r.lessonLate).toBe("late");
  expect(r.lessonPending).toMatchObject({ state: "pending", label: "Орындалмаған", score: 40 });
  expect(r.testDone).toBe("done");
  expect(r.testLate).toBe("late");
  expect(r.testOverdue).toMatchObject({ state: "overdue", label: "Мерзімі өтті", score: 60 });
  expect(r.noDue).toBe("pending");
  expect(r.hrefs).toEqual(["academy/m10/l10.html", "academy/exam.html?w=12", "academy/exam.html?part=1", "academy/exam.html?part=2", "academy/exam.html", "academy/teach/m03.html#l07", ""]);
  expect(r.lessonOf).toEqual(["ao17-foundation.m04.l09", null, null]);
  expect(r.invalid).toEqual([false, false, false, ""]);
  expect(r.sum).toEqual({ total: 3, done: 1, late: 1, pending: 0, overdue: 1 });
});

async function mockPlatform(context, role, over = {}) {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const user = { id: "u-" + role, aud: "authenticated", role: "authenticated", email: role + "@example.com", app_metadata: {}, user_metadata: {}, created_at: "2026-01-01T00:00:00Z" };
  const session = { access_token: `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: user.id, exp, role: "authenticated", aud: "authenticated" })}.sig`,
    token_type: "bearer", expires_in: 3600, expires_at: exp, refresh_token: "r", user };
  const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
  const reqs = [];
  reqs.progress = [];   // ao_progress: оқушының жиынтығы бұлтқа (жүктеу мен жіберу)
  await context.addInitScript((s) => localStorage.setItem("ao17:auth", s), JSON.stringify(session));
  await context.route(/fuzkjjfpknnpauykzfip\.supabase\.co\/(.*)$/, async (route) => {
    const req = route.request(), u = new URL(req.url()), p = u.pathname;
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
    const json = (body, status = 200) => route.fulfill({ status, contentType: "application/json", headers: CORS, body: body == null ? "" : JSON.stringify(body) });
    if (p.endsWith("/rest/v1/ao_assignments")) {
      reqs.push({ method: req.method(), query: u.search, body: req.postData() ? JSON.parse(req.postData()) : null, prefer: req.headers()["prefer"] || "" });
      if (req.method() === "GET") return json(over.assignments || []);
      if (req.method() === "POST") return over.insertError ? json(over.insertError, 409) : json(null, 201);
      if (req.method() === "DELETE") return json(null, 204);
    }
    if (p.endsWith("/rest/v1/ao_profiles")) return json([{ id: user.id, email: user.email, display_name: "Тест", role, must_change_password: false }]);
    if (p.endsWith("/rest/v1/ao_pages")) return json(over.pages || []);
    if (p.endsWith("/rest/v1/ao_progress")) {
      const sel = u.searchParams.get("select");
      reqs.progress.push({ method: req.method(), select: sel, body: req.postData() ? JSON.parse(req.postData()) : null });
      if (req.method() === "GET" && over.cloudA) return json([sel === "snapshot" ? { snapshot: { v: 1, d: {}, a: over.cloudA } } : { a: over.cloudA }]);
      return json([]);
    }
    if (p.endsWith("/rest/v1/ao_grants")) return json([]);
    const rpc = (p.match(/\/rest\/v1\/rpc\/([a-z_]+)$/) || [])[1];
    if (rpc === "ao_admin_overview") return json([{ id: "c1", title: "7А сынып", join_code: "ABCDEFGH", invite_token: "t".repeat(32), join_open: true, archived: false, members: 3, grants: 1 }]);
    if (rpc === "ao_admin_members") return json(over.members || []);
    if (rpc === "ao_admin_teachers") return json([]);
    if (rpc === "ao_my_classes") return json([{ class_id: "c1", title: "7А сынып", joined_at: "2026-09-01T08:00:00Z" }]);
    if (rpc === "ao_my_access") return json([{ path: "academy/m01/l02.html", course: "academy", kind: "lecture", title: "Терістеу", sort: 102 }]);
    if (rpc === "ao_my_assignments") return over.myAssignments === "missing" ? json({ code: "PGRST202", message: "Could not find the function public.ao_my_assignments without parameters in the schema cache" }, 404) : json(over.myAssignments || []);
    if (rpc) return json([]);
    if (p.includes("/auth/v1/token")) return json(session);
    if (p.includes("/auth/v1/")) return json(user);
    return json({ message: "тестте күтілмеген сұраныс: " + p }, 404);
  });
  return reqs;
}

const now = Date.now();
const MEMBERS = [
  { user_id: "s1", email: "aru@x.kz", display_name: "Ару", joined_at: "2026-09-01T08:00:00Z", updated_at: iso(now), summary: {},
    snapshot: { v: 1, d: { "ao17cs:exam": { w1: { best: 85, bestAt: now - 9 * DAY, at: now - 9 * DAY, runs: 1 } }, "cs50kz:academy": { v: 1, lessons: { "ao17-foundation.m01.l02": { mastered: now - DAY } } } } } },
  { user_id: "s2", email: "bek@x.kz", display_name: "Бекзат", joined_at: "2026-09-01T08:00:00Z", updated_at: iso(now), summary: {},
    snapshot: { v: 1, d: { "ao17cs:exam": { w1: { best: 90, bestAt: now - 2 * DAY, at: now - 2 * DAY, runs: 2 } } } } },
  { user_id: "s3", email: "dana@x.kz", display_name: "Дана", joined_at: "2026-09-01T08:00:00Z", updated_at: iso(now), summary: {}, snapshot: { v: 1, d: {} } },
];
const ASSIGNMENTS = [
  { id: 11, kind: "test", target: "w1", title: "1-апта сынағы", due_at: iso(now - 5 * DAY), created_at: iso(now - 12 * DAY) },
  { id: 12, kind: "lesson", target: "ao17-foundation.m01.l02", title: "Терістеу, конъюнкция, дизъюнкция", due_at: iso(now + 3 * DAY), created_at: iso(now - DAY) },
];
const PAGES = [
  { path: "academy/m01/l01.html", course: "academy", kind: "lecture", title: "Пікір және ақиқат мәні", sort: 101 },
  { path: "academy/m01/l02.html", course: "academy", kind: "lecture", title: "Терістеу, конъюнкция, дизъюнкция", sort: 102 },
  { path: "academy/teach/m01.html", course: "teach", kind: "page", title: "Мұғалімге: 1-апта", sort: 1000 },
];

test("мұғалім панелі: «Тапсырмалар» - тізім мен оқушылар бойынша күйі, беру, қайталауға хабар, өшіру; axe таза", async ({ page, context }) => {
  await blockFonts(context);
  const errs = collectErrors(page);
  const reqs = await mockPlatform(context, "teacher", { members: MEMBERS, assignments: ASSIGNMENTS, pages: PAGES });
  await page.goto("admin.html");
  await page.locator('[data-class="c1"]').click();
  await page.locator('[data-t="assign"]').click();
  const items = page.locator(".ao-assign");
  await expect(items).toHaveCount(2);
  await expect(items.nth(0).locator(".ao-assign-sum")).toHaveText("Орындады: 2 / 3 · кешікті: 1 · мерзімінде орындамады: 1");
  await expect(items.nth(0)).toContainText("мерзімі өтті");
  await items.nth(0).locator("summary").click();
  await expect(items.nth(0).locator(".ao-assign-st li")).toHaveText(["АруОрындады · 85%", "БекзатКешігіп орындады · 90%", "ДанаМерзімі өтті"]);
  await expect(items.nth(1).locator(".ao-assign-sum")).toHaveText("Орындады: 1 / 3");
  await expect(items.nth(1).locator('a[href$="academy/m01/l02.html"]')).toHaveText("Ашу");
  await expect(items.nth(1).locator('a[href$="academy/teach/m01.html#l02"]')).toHaveText("Сабақ жоспары (ҚМЖ)");
  const opts = await page.locator('[data-form="assign"] select[name="what"] option').evaluateAll((os) => os.map((o) => o.value));
  expect(opts).toEqual([...Array.from({ length: 12 }, (_, i) => `test|w${i + 1}`), "test|p1", "test|p2", "test|final", "lesson|ao17-foundation.m01.l01", "lesson|ao17-foundation.m01.l02"]);
  await expect(page.locator('[data-form="assign"] select[name="src"]')).toHaveValue("ao17");
  await page.locator('[data-form="assign"] select[name="what"]').selectOption("test|w2");
  await page.locator('[data-form="assign"] input[name="due"]').fill("2026-12-10T09:00");
  await page.locator('[data-form="assign"] button[type="submit"]').click();
  await expect(page.locator("[data-cmsg]")).toHaveText("Тапсырма берілді ✓");
  const post = reqs.find((r) => r.method === "POST");
  expect(post.body).toEqual({ class_id: "c1", kind: "test", target: "w2", title: "2-апта сынағы", due_at: new Date("2026-12-10T09:00").toISOString() });
  expect(reqs.find((r) => r.method === "GET").query).toContain("order=due_at.asc.nullslast");
  await page.locator('[data-adel="12"]').click();   // растау терезесін collectErrors қабылдайды
  await expect(page.locator("[data-cmsg]")).toHaveText("Тапсырма өшірілді ✓");
  expect(reqs.find((r) => r.method === "DELETE").query).toContain("id=eq.12");
  await page.emulateMedia({ reducedMotion: "reduce" });   // .reveal (main.js) экраннан төменгі тақырыпты біртіндеп көрсетеді: axe өтпелі мөлдірлікті өлшемесін
  await addAxe(page);
  const v = await page.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
    .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
  expect(v).toEqual([]);
  expect(errs).toEqual([]);
});

test("мұғалім панелі: бұрын берілген тапсырманы қайта берсе - түсінікті хабар", async ({ page, context }) => {
  await mockPlatform(context, "teacher", { members: MEMBERS, assignments: [], pages: PAGES, insertError: { code: "23505", message: "duplicate key value violates unique constraint" } });
  await page.goto("admin.html");
  await page.locator('[data-class="c1"]').click();
  await page.locator('[data-t="assign"]').click();
  await expect(page.locator(".ao-assign-list")).toContainText("Әзірге тапсырма жоқ.");
  await page.locator('[data-form="assign"] button[type="submit"]').click();
  await expect(page.locator("[data-cmsg]")).toHaveText("Бұл тапсырма бұл сыныпқа бұрын берілген");
});

test("оқушы кабинеті: «Менің тапсырмаларым» - күйі осы құрылғыдағы прогрестен, сілтемелер; axe таза", async ({ page, context }) => {
  await blockFonts(context);
  const errs = collectErrors(page);
  await context.addInitScript(([now, DAY]) => {
    localStorage.setItem("ao17cs:exam", JSON.stringify({ w1: { best: 75, bestAt: now - 6 * DAY, at: now - 6 * DAY, runs: 1 } }));
    localStorage.setItem("cs50kz:academy", JSON.stringify({ v: 1, lessons: {} }));
  }, [now, DAY]);
  await mockPlatform(context, "student", { myAssignments: [
    { id: 11, class_id: "c1", class_title: "7А сынып", kind: "test", target: "w1", title: "1-апта сынағы", due_at: iso(now - 5 * DAY), created_at: iso(now - 12 * DAY) },
    { id: 13, class_id: "c1", class_title: "7А сынып", kind: "test", target: "p1", title: "1-бөлім емтиханы", due_at: iso(now - DAY), created_at: iso(now - 9 * DAY) },
    { id: 12, class_id: "c1", class_title: "7А сынып", kind: "lesson", target: "ao17-foundation.m01.l02", title: "Терістеу, конъюнкция, дизъюнкция", due_at: iso(now + 3 * DAY), created_at: iso(now - DAY) },
  ] });
  await page.goto("student.html");
  const rows = page.locator(".ao-assign-row");
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(0).locator(".ao-badge")).toHaveText("Орындады · 75%");
  await expect(rows.nth(1).locator(".ao-badge")).toHaveText("Мерзімі өтті");
  await expect(rows.nth(2).locator(".ao-badge")).toHaveText("Орындалмаған");
  await expect(rows.nth(0)).toContainText("7А сынып · мерзімі");
  await expect(rows.nth(1).locator("a")).toHaveAttribute("href", /academy\/exam\.html\?part=1$/);
  await expect(rows.nth(2).locator("a")).toHaveAttribute("href", /academy\/m01\/l02\.html$/);
  await expect(page.locator("[data-my] li")).toHaveCount(1);
  await page.emulateMedia({ reducedMotion: "reduce" });   // .reveal (main.js) экраннан төменгі тақырыпты біртіндеп көрсетеді: axe өтпелі мөлдірлікті өлшемесін
  await addAxe(page);
  const v = await page.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
    .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
  expect(v).toEqual([]);
  expect(errs).toEqual([]);
});

test("оқушы кабинеті: дерекқор әлі жаңартылмаса (ao_my_assignments жоқ) - кластар мен мазмұн бұрынғыдай көрінеді", async ({ page, context }) => {
  await mockPlatform(context, "student", { myAssignments: "missing" });
  await page.goto("student.html");
  await expect(page.locator("[data-assign]")).toHaveText("Тапсырмалар әзірге қолжетімсіз.");
  await expect(page.locator("[data-my] li")).toHaveCount(1);
  await expect(page.locator("[data-access] a")).toHaveText("Терістеу");
  await expect(page.locator("[data-jmsg]")).toHaveText("");
});

// ---------- академия сабағы (kind "acad"): каталог (assets/js/ao-catalog.js) мен жиынтық (assets/js/ao-acad.js) ----------
const MEMBERS_A = [
  { user_id: "s1", email: "aru@x.kz", display_name: "Ару", joined_at: "2026-09-01T08:00:00Z", updated_at: iso(now), summary: {},
    snapshot: { v: 1, d: {}, a: { v: 1, l: { "sec-1-caesar": [6, now - 2 * DAY] }, k: { career: { c03: [1, now - 6 * DAY] } }, c: { c01: [1, 1, 1, 4, 5, 1, now - DAY] } } } },
  { user_id: "s2", email: "bek@x.kz", display_name: "Бекзат", joined_at: "2026-09-01T08:00:00Z", updated_at: iso(now - 3 * DAY), summary: {},
    snapshot: { v: 1, d: {}, a: { v: 1, l: { "sec-1-caesar": [3, 0] }, k: { career: { c03: [0, 0] } }, c: {} } } },
  { user_id: "s3", email: "dana@x.kz", display_name: "Дана", joined_at: "2026-09-01T08:00:00Z", updated_at: null, summary: {}, snapshot: { v: 1, d: {} } },
];
const ASSIGNMENTS_A = [
  { id: 21, kind: "acad", target: "career/c03", title: `${lessonT("career", "c03")} (Мансап академиясы)`, due_at: iso(now - 5 * DAY), created_at: iso(now - 9 * DAY) },
  { id: 22, kind: "acad", target: "security/sec-1-caesar", title: "Цезарь шифры (Киберқауіпсіздік академиясы)", due_at: iso(now + DAY), created_at: iso(now - DAY) },
];
async function axeClean(page) {
  await page.emulateMedia({ reducedMotion: "reduce" });   // .reveal (main.js) өтпелі мөлдірлігін axe өлшемесін
  // emulateMedia басталып қойған CSS өтуін тоқтатпайды: жартылай мөлдір мәтін axe-та color-contrast болып шығады, сондықтан шекті анимациялардың аяқталуын күтеміз
  await page.evaluate(() => Promise.race([Promise.all(document.getAnimations().filter((a) => a.playState === "running" && a.timeline === document.timeline && Number.isFinite(a.effect && a.effect.getComputedTiming().endTime)).map((a) => a.finished.catch(() => {}))), new Promise((r) => setTimeout(r, 3000))]));
  await addAxe(page);
  return page.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
    .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
}

test("мұғалім панелі: академия сабағын беру (бағыт → сабақ), күйі оқушы жиынтығынан; axe таза", async ({ page, context }) => {
  await blockFonts(context);
  const errs = collectErrors(page);
  const reqs = await mockPlatform(context, "teacher", { members: MEMBERS_A, assignments: ASSIGNMENTS_A, pages: PAGES });
  await page.goto("admin.html");
  await page.locator('[data-class="c1"]').click();
  await page.locator('[data-t="assign"]').click();
  const items = page.locator(".ao-assign");
  await expect(items).toHaveCount(2);
  await expect(items.nth(0).locator(".ao-assign-sum")).toHaveText("Орындады: 1 / 3 · мерзімінде орындамады: 2");
  await items.nth(0).locator("summary").click();
  await expect(items.nth(0).locator(".ao-assign-st li")).toHaveText(["АруОрындады", "БекзатМерзімі өтті", "ДанаМерзімі өтті"]);
  await expect(items.nth(1).locator(".ao-assign-sum")).toHaveText("Орындады: 1 / 3");
  await items.nth(1).locator("summary").click();
  await expect(items.nth(1).locator(".ao-assign-st li")).toHaveText(["АруОрындады · 100%", "БекзатОрындалмаған · 50%", "ДанаОрындалмаған"]);
  await expect(items.nth(1).locator('a[href$="academy/3d/sec/sec-1-caesar.html"]')).toHaveText("Ашу");
  await expect(items.nth(0).locator('a[href$="academy/career/c03.html"]')).toHaveText("Ашу");
  await expect(items.nth(0)).not.toContainText("ҚМЖ");
  // бағыт: академияны таңдағанда - оның сабақтары, кеңес те өзгереді
  const f = page.locator('[data-form="assign"]');
  // каталогтың әр тобы (технология, дағды, кәсіби, ағылшынша, болашақ, нарық, 8D), академиясы бар болса
  await expect(f.locator("[name=src] optgroup")).toHaveCount(GROUPS);
  await f.locator("[name=src]").selectOption("security");
  await expect(f.locator("[name=what] optgroup")).toHaveCount(2);
  await expect(f.locator("[name=what] optgroup").first()).toHaveAttribute("label", "Киберқауіпсіздік");
  await f.locator("[name=src]").selectOption("career");
  const opts = await f.locator("[name=what] option").evaluateAll((os) => os.map((o) => o.value));
  expect(opts).toEqual(Array.from({ length: 12 }, (_, i) => `acad|career/c${String(i + 1).padStart(2, "0")}`));
  await expect(page.locator("[data-ahint]")).toContainText("Академия сабақтары бәріне ашық");
  await f.locator("[name=what]").selectOption("acad|career/c05");
  await f.locator("[name=due]").fill("2026-12-20T18:00");
  await f.locator('button[type="submit"]').click();
  await expect(page.locator("[data-cmsg]")).toHaveText("Тапсырма берілді ✓");
  expect(reqs.find((r) => r.method === "POST").body).toEqual({ class_id: "c1", kind: "acad", target: "career/c05", title: `${lessonT("career", "c05")} (Мансап академиясы)`, due_at: new Date("2026-12-20T18:00").toISOString() });
  // AO17 CS-ке қайтса - бұрынғы тізім мен кеңес
  await page.locator('[data-form="assign"] [name=src]').selectOption("ao17");
  await expect(page.locator('[data-form="assign"] [name=what] option').first()).toHaveAttribute("value", "test|w1");
  await expect(page.locator("[data-ahint]")).toContainText("«Ашылатын мазмұн» қойындысында ашық болуы керек");
  expect(await axeClean(page)).toEqual([]);
  expect(errs).toEqual([]);
});

test("мұғалім панелі: бүкіл академияны курс ретінде беру - кесте, бұрын берілгені өткізіледі, бір сұраныс; академияның тапсырмаларын өшіру; 390px, axe таза", async ({ page, context }) => {
  await blockFonts(context);
  const errs = collectErrors(page);
  const reqs = await mockPlatform(context, "teacher", { members: MEMBERS_A, assignments: ASSIGNMENTS_A, pages: PAGES });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("admin.html");
  await page.locator('[data-class="c1"]').click();
  await page.locator('[data-t="assign"]').click();
  const box = page.locator("[data-cplan]");
  await box.locator("summary").click();
  const cf = box.locator('[data-form="course"]');
  await expect(cf.locator("[name=acad] optgroup")).toHaveCount(GROUPS);
  const car = CATALOG.academies.find((a) => a.id === "career"), n = car.lessons.length, weeks = Math.ceil(n / 3);
  await cf.locator("[name=acad]").selectOption("career");
  await expect(cf.locator("[name=from] option")).toHaveCount(n);
  await cf.locator("[name=start]").fill("2026-09-07");   // дүйсенбі
  await cf.locator("[name=per]").fill("3");
  const sum = box.locator(".ao-cplan-sum");
  await expect(sum).toContainText(`Мансап академиясы: ${n} сабақ, ${weeks} апта, соңғы мерзімі 2026 ж. 04 қаз., 23:59.`);   // 4-апта: жексенбі (ICU-ге тәуелсіз, «M10» емес)
  await expect(sum).toContainText("Бұрын берілген 1 сабақ өткізіледі.");   // ASSIGNMENTS_A: career/c03
  const rows = box.locator(".ao-cplan-weeks > li");
  await expect(rows).toHaveCount(weeks);
  await expect(rows.nth(0).locator(".ao-cplan-wk")).toHaveText("1-апта мерзімі 13.09.2026");   // 1-апта: жексенбі
  await expect(rows.nth(0)).toContainText(lessonT("career", "c01"));
  await expect(rows.nth(0).locator("s")).toHaveText(lessonT("career", "c03"));
  await expect(rows.nth(1).locator(".ao-cplan-ls li")).toHaveCount(3);
  await expect(rows.nth(1).locator(".ao-cplan-ls li").first()).toHaveText(lessonT("career", "c04"));
  await expect(rows.nth(1).locator(".ao-cplan-ls li").first()).toHaveAttribute("value", "4");   // академиядағы реті
  // 390px: апта карточкалары да, бет те көлденең жылжымайды
  expect(await rows.evaluateAll((xs) => Math.max(...xs.map((x) => x.scrollWidth - x.clientWidth)))).toBeLessThanOrEqual(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  expect(await axeClean(page)).toEqual([]);
  // ең ұзын сөзі бар академия («автоматтандырылмайды») да 390px-ке сыяды
  await cf.locator("[name=acad]").selectOption("automation");
  await expect(sum).toContainText("AI және бизнес автоматтандыру академиясы: 10 сабақ");
  expect(await rows.evaluateAll((xs) => Math.max(...xs.map((x) => x.scrollWidth - x.clientWidth)))).toBeLessThanOrEqual(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  await cf.locator("[name=acad]").selectOption("career");
  // жарамсыз сан - кесте жоқ, кеңес бар
  await cf.locator("[name=per]").fill("9");
  await expect(box.locator("[data-cprev] .ao-empty")).toContainText("1-ден 7-ге дейін");
  await cf.locator("[name=per]").fill("3");
  await cf.locator('button[type="submit"]').click();
  await expect(page.locator("[data-cmsg]")).toHaveText(`Курс берілді: ${n - 1} сабақ ✓`);
  const post = reqs.find((r) => r.method === "POST");
  expect(new URLSearchParams(post.query).get("on_conflict")).toBe("class_id,kind,target");
  expect(post.prefer).toContain("resolution=ignore-duplicates");
  expect(post.body.map((r) => r.target)).toEqual(car.lessons.filter((L) => L.id !== "c03").map((L) => "career/" + L.id));
  expect(post.body[0]).toEqual({ class_id: "c1", kind: "acad", target: "career/c01", title: `${lessonT("career", "c01")} (Мансап академиясы)`, due_at: new Date(2026, 8, 13, 23, 59).toISOString() });
  expect(post.body[2].due_at).toBe(new Date(2026, 8, 20, 23, 59).toISOString());   // c04: 2-апта (c03 өткізілді, кесте сабақ ретімен)
  // «Қай сабақтан» және академияның барлық тапсырмасын өшіру (тек осы академияның, тек осы класта)
  await box.locator("summary").click();
  await cf.locator("[name=acad]").selectOption("career");
  await cf.locator("[name=per]").fill("3");   // қайта салынған форма: әдепкі мәндер
  await cf.locator("[name=from]").selectOption("10");
  await expect(sum).toContainText(`Мансап академиясы: ${n - 9} сабақ, 1 апта`);
  await box.locator("[data-cdel]").click();   // collectErrors: confirm - «иә»
  await expect(page.locator("[data-cmsg]")).toHaveText("1 тапсырма өшірілді ✓");
  const del = reqs.find((r) => r.method === "DELETE");
  const dq = new URLSearchParams(del.query);
  expect([dq.get("class_id"), dq.get("id")]).toEqual(["eq.c1", "in.(21)"]);
  expect(errs).toEqual([]);
});

test("мұғалім панелі: «Академия журналы» - жиынтық, бір академияның сабақтары, CSV; axe таза", async ({ page, context }) => {
  await blockFonts(context);
  const errs = collectErrors(page);
  await mockPlatform(context, "teacher", { members: MEMBERS_A, assignments: [], pages: PAGES });
  await page.goto("admin.html");
  await page.locator('[data-class="c1"]').click();
  await page.locator('[data-t="journal"]').click();
  const tbl = page.locator(".ao-journal");
  await expect(tbl.locator("thead th")).toHaveCount(5);   // оқушы + прогресі бар үш академия + синхрондау
  await expect(tbl.locator("thead th").nth(1)).toContainText("Киберқауіпсіздік академиясы");
  await expect(tbl.locator("thead th").nth(2)).toContainText("Мансап академиясы");
  await expect(tbl.locator("thead th").nth(3)).toContainText("Code Exam Academy");
  const rows = tbl.locator("tbody tr");
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(0).locator("td.ao-j")).toHaveText(["1 / 30", "1 / 12", "1 / 20"]);
  await expect(rows.nth(1).locator("td.ao-j")).toHaveText(["0 / 30басталды: 1", "0 / 12басталды: 1", "-"]);
  await expect(rows.nth(2).locator("td.ao-j")).toHaveText(["-", "-", "-"]);
  await expect(rows.nth(2).locator("td").last()).toHaveText("әлі жоқ");
  // бір академия: оқушы × сабақ
  await page.locator("[data-jsel]").selectOption("security");
  const l = page.locator(".ao-journal-l");
  await expect(l.locator("thead th.ao-jl")).toHaveCount(30);
  await expect(l.locator("thead th.ao-jl abbr").first()).toHaveAttribute("title", "Цезарь шифры");
  await expect(l.locator("tbody tr").nth(0).locator("td.ao-jl").first()).toHaveText("✓");
  await expect(l.locator("tbody tr").nth(1).locator("td.ao-jl").first()).toHaveText("3 / 6");
  await expect(l.locator("tbody tr").nth(2).locator("td.ao-jl.done, td.ao-jl.started")).toHaveCount(0);
  await expect(page.locator(".ao-jlist li a").first()).toHaveAttribute("href", /academy\/3d\/sec\/sec-1-caesar\.html$/);
  const [dl] = await Promise.all([page.waitForEvent("download"), page.locator("[data-jcsv]").click()]);
  expect(dl.suggestedFilename()).toBe("ao17-akademiya-zhurnaly-security.csv");
  const csv = fs.readFileSync(await dl.path(), "utf8");
  const lines = csv.replace(/^﻿/, "").trim().split("\r\n");
  expect(csv.charCodeAt(0)).toBe(0xfeff);
  expect(lines).toHaveLength(4);
  expect(lines[0].split(";").slice(0, 4)).toEqual(["Оқушы", "Аяқталды", "Басталды", "1. Цезарь шифры"]);
  expect(lines[1].split(";").slice(0, 4)).toEqual(["Ару", "1", "0", "аяқталды"]);
  expect(lines[2].split(";").slice(0, 4)).toEqual(["Бекзат", "0", "1", "басталды, шешілген сұрақ 3 / 6"]);
  // жиынтыққа қайту: CSV - академиялар бойынша
  await page.locator("[data-jsel]").selectOption("");
  const [dl2] = await Promise.all([page.waitForEvent("download"), page.locator("[data-jcsv]").click()]);
  expect(dl2.suggestedFilename()).toBe("ao17-akademiya-zhurnaly.csv");
  const head = fs.readFileSync(await dl2.path(), "utf8").replace(/^﻿/, "").split("\r\n")[0].split(";");
  expect(head.slice(0, 3)).toEqual(["Оқушы", "Киберқауіпсіздік академиясы (30 сабақ): аяқталды", "Киберқауіпсіздік академиясы: басталды"]);
  expect(await axeClean(page)).toEqual([]);
  expect(errs).toEqual([]);
});

test("мұғалім панелі: «Академия журналы» - ешкім бастамаса, түсінікті хабар, CSV өшік", async ({ page, context }) => {
  await mockPlatform(context, "teacher", { members: MEMBERS, assignments: [], pages: PAGES });
  await page.goto("admin.html");
  await page.locator('[data-class="c1"]').click();
  await page.locator('[data-t="journal"]').click();
  await expect(page.locator("[data-jempty]")).toContainText("Әзірге ешбір оқушы академия сабағын бастамаған");
  await expect(page.locator("[data-jcsv]")).toBeDisabled();
  await expect(page.locator("[data-jsel] option").nth(1)).toContainText("(әлі бос)");
});

test("оқушы кабинеті: академия тапсырмасы мен «Академиялардағы прогресім» - құрылғы + басқа құрылғы; бұлтқа тек id мен сан", async ({ page, context }) => {
  await blockFonts(context);
  const errs = collectErrors(page);
  const cloudA = { v: 1, l: { "sec-1-caesar": [6, now - DAY] }, k: {}, c: {} };   // басқа құрылғыда аяқталған
  await context.addInitScript(([now, DAY, cloudA]) => {
    localStorage.setItem("ao17:career", JSON.stringify({ lessons: { c03: { quiz: true, ck: [0, 1], at: "2026-12-01", t: now - 2 * DAY } }, cv: { name: "Ару Сапарова", phone: "+7 700 111 22 33" } }));
    localStorage.setItem("ao17:lab3d", JSON.stringify({ "sec-1-caesar": ["a:q1", "a:q2"] }));
    localStorage.setItem("ao17:acad-cloud", JSON.stringify(cloudA));   // бұрынғы сессияда бұлттан тартылған
  }, [now, DAY, cloudA]);
  const reqs = await mockPlatform(context, "student", { cloudA, myAssignments: [
    { id: 21, class_id: "c1", class_title: "7А сынып", kind: "acad", target: "career/c03", title: "Жоба идеясы", due_at: iso(now + DAY), created_at: iso(now - 9 * DAY) },
    { id: 22, class_id: "c1", class_title: "7А сынып", kind: "acad", target: "security/sec-1-caesar", title: "Цезарь шифры", due_at: iso(now - 3 * DAY), created_at: iso(now - 9 * DAY) },
    { id: 23, class_id: "c1", class_title: "7А сынып", kind: "acad", target: "codeexam/c01", title: "Programs run top to bottom", due_at: null, created_at: iso(now - DAY) },
    { id: 24, class_id: "c1", class_title: "7А сынып", kind: "acad", target: "career/c99", title: "Каталогта жоқ сабақ", due_at: null, created_at: iso(now - DAY) },
  ] });
  await page.goto("student.html");
  const rows = page.locator(".ao-assign-row");
  await expect(rows).toHaveCount(3);   // каталогта жоқ сабақ көрсетілмейді
  await expect(rows.nth(0).locator(".ao-badge")).toHaveText("Орындады");
  await expect(rows.nth(1).locator(".ao-badge")).toHaveText("Кешігіп орындады · 100%");
  await expect(rows.nth(2).locator(".ao-badge")).toHaveText("Орындалмаған");
  await expect(rows.nth(0).locator("a")).toHaveAttribute("href", /academy\/career\/c03\.html$/);
  await expect(rows.nth(1).locator("a")).toHaveAttribute("href", /academy\/3d\/sec\/sec-1-caesar\.html$/);
  await expect(rows.nth(2).locator("a")).toHaveAttribute("href", /academy\/codeexam\/c01\.html$/);
  await expect(page.locator(".ao-myacad li")).toHaveText(["Киберқауіпсіздік академиясыаяқталды: 1 / 30", "Мансап академиясыаяқталды: 1 / 12"]);
  // бұлтқа: бұлттағы соңғы жиынтықпен біріктіріліп, тек id мен сан жіберіледі
  await expect.poll(async () => { await page.evaluate(() => window.AO.pushProgress()); return reqs.progress.filter((r) => r.method === "POST").length; }, { timeout: 15000 }).toBeGreaterThan(0);
  const post = reqs.progress.find((r) => r.method === "POST");
  expect(reqs.progress.some((r) => r.method === "GET" && r.select === "a:snapshot->a")).toBe(true);
  expect(post.body.snapshot.a).toEqual({ v: 1, l: { "sec-1-caesar": [6, now - DAY] }, k: { career: { c03: [1, now - 2 * DAY] } }, c: {} });
  expect(JSON.stringify(post.body.snapshot.a)).not.toMatch(/Ару|(?<!\d)700(?!\d)|cv|ck/);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("ao17:acad-cloud")))).toEqual(post.body.snapshot.a);
  expect(await axeClean(page)).toEqual([]);
  expect(errs).toEqual([]);
});

test("шығу: академия жиынтығының бұлттағы көшірмесі құрылғыдан өшеді (ортақ компьютер)", async ({ page, context }) => {
  await context.addInitScript(() => { if (!sessionStorage.getItem("t:seeded")) { sessionStorage.setItem("t:seeded", "1"); localStorage.setItem("ao17:acad-cloud", JSON.stringify({ v: 1, l: { "ai-1-data": [8, 1] }, k: {}, c: {} })); } });
  await mockPlatform(context, "student", { myAssignments: [] });
  await page.goto("student.html");
  await expect(page.locator("[data-my] li")).toHaveCount(1);
  await page.evaluate(() => window.AO.signOut());
  expect(await page.evaluate(() => localStorage.getItem("ao17:acad-cloud"))).toBeNull();
});
