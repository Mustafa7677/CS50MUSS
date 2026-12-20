// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// Мұғалім тесттері (supabase/platform.sql: ao_tests, ao_quiz_*; assets/js/ao-quiz.js; docs/PLATFORM.md). Бағаны, уақытты, құқықты дерекқор
// шешеді - оны supabase/platform_quiz_test.sql тексереді. Мұнда интерфейс:
//  * тест банкі: құру, мәтіннен импорт, тексеру қатесі, сақтау (дұрыс сұраныс);
//  * класс: «Тесттер» - беру (ашылу/жабылу уақыты), нәтижелер, сұрақ талдауы, қосымша әрекет, қолмен ұпай; «Хабарландыру»;
//  * оқушы: тест беті (бастау, автосақтау, тапсыру, талдау), кабинеттегі күйі мен хабарландыру.
// Supabase жауаптары тестте беріледі (желіге шықпайды).
const { test, expect } = require("@playwright/test");
const { blockFonts, collectErrors, addAxe } = require("../support/helpers");
const DAY = 86400000;
const iso = (ms) => new Date(ms).toISOString();
const now = Date.now();

const QS = [
  { id: "q1", type: "one", q: "2+2 нешеге тең?", o: ["3", "4", "5"], a: 1, ex: "Екі мен екі - төрт" },
  { id: "q2", type: "text", q: "Қазақстанның астанасы", a: ["Астана"] },
];
const TEST = { id: 5, title: "Бақылау 1", intro: "", questions: QS, time_limit: 10, attempts: 1, shuffle: true, reveal: "after_submit", pass_pct: 70, updated_at: iso(now - DAY), created_at: iso(now - DAY) };

async function mock(context, role, over = {}) {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const user = { id: "u-" + role, aud: "authenticated", role: "authenticated", email: role + "@example.com", app_metadata: {}, user_metadata: {}, created_at: "2026-01-01T00:00:00Z" };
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
    const body = req.postData() ? JSON.parse(req.postData()) : null;
    const tbl = (p.match(/\/rest\/v1\/([a-z_]+)$/) || [])[1], rpc = (p.match(/\/rest\/v1\/rpc\/([a-z_]+)$/) || [])[1];
    if (tbl || rpc) reqs.push({ tbl, rpc, method: req.method(), query: u.search, body });
    const one = /object/.test(req.headers()["accept"] || "");
    if (tbl === "ao_tests") {
      if (req.method() === "GET" && one) { const id = +((u.search.match(/id=eq\.(\d+)/) || [])[1]); return json((over.tests || []).find((x) => x.id === id) || null); }
      if (req.method() === "GET") return json(over.tests || []);
      if (req.method() === "POST") return json(Object.assign({}, TEST, { id: 9, questions: [], title: body.title }), 201);
      if (req.method() === "PATCH") return json(Object.assign({}, TEST, { id: 9 }, body));
      return json(null, 204);
    }
    if (tbl === "ao_assignments") {
      if (req.method() === "GET") return json(over.assignments || []);
      return json(null, req.method() === "POST" ? 201 : 204);
    }
    if (tbl === "ao_test_versions") return json((over.versions || []).filter((v) => (/reason=eq\.delete/.test(u.search) ? v.reason === "delete" : u.search.includes("test_id=eq." + v.test_id))));
    if (tbl === "ao_notices") return req.method() === "GET" ? json(over.notices || []) : json(null, 201);
    if (tbl === "ao_profiles") return json(one ? { id: user.id, email: user.email, display_name: "Тест", role, must_change_password: false }
      : [{ id: user.id, email: user.email, display_name: "Тест", role, must_change_password: false }]);
    if (tbl === "ao_pages" || tbl === "ao_grants" || tbl === "ao_progress") return json([]);
    if (rpc === "ao_admin_overview") return json([{ id: "c1", title: "7А сынып", join_code: "ABCDEFGH", invite_token: "t".repeat(32), join_open: true, archived: false, members: 2, grants: 0 }]);
    if (rpc && over[rpc] !== undefined) return json(typeof over[rpc] === "function" ? over[rpc](body) : over[rpc]);
    if (rpc) return json([]);
    if (p.includes("/auth/v1/token")) return json(session);
    if (p.includes("/auth/v1/")) return json(user);
    return json({ message: "тестте күтілмеген сұраныс: " + p }, 404);
  });
  return reqs;
}
async function axeClean(page) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await addAxe(page);
  const v = await page.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
    .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
  expect(v).toEqual([]);
}

test("тест банкі: құру, мәтіннен импорт, тексеру қатесі, сақтау", async ({ page, context }) => {
  await blockFonts(context);
  const errs = collectErrors(page);
  const reqs = await mock(context, "teacher", { tests: [TEST] });
  await page.goto("admin.html");
  await page.locator("[data-bank]").click();
  await expect(page.locator(".qz-test")).toHaveCount(1);
  await expect(page.locator(".qz-test")).toContainText("Бақылау 1");
  await expect(page.locator(".qz-test")).toContainText("2 сұрақ · 2 ұпай · 10 мин · 1 әрекет");
  await page.locator('[data-form="tnew"] input').fill("Жаңа тест");
  await page.locator('[data-form="tnew"] button').click();
  await expect(page.locator("[data-ttitle]")).toHaveText("Жаңа тест");
  expect(reqs.find((r) => r.tbl === "ao_tests" && r.method === "POST").body).toEqual({ title: "Жаңа тест" });
  // импорт
  await page.locator(".qz-import summary").click();
  await page.locator("[data-imp]").fill("? 2+2 нешеге тең?\n- 3\n* 4\n- 5\n! Екі мен екі - төрт\n\n? (2) Жай сандар\n* 2\n- 4\n* 5\n\n? π\n# 3,14 ± 0,01");
  await page.locator("[data-impgo]").click();
  await expect(page.locator(".qz-q")).toHaveCount(3);
  await expect(page.locator("[data-qcount]")).toHaveText("3 сұрақ · 4 ұпай");
  await expect(page.locator(".qz-q").nth(1).locator("[data-type]")).toHaveValue("many");
  // бос сұрақ қосып сақтау - қате көрсетіледі, сұраныс кетпейді
  await page.locator('[data-qadd="text"]').click();
  await page.locator("[data-tsave]").click();
  await expect(page.locator("[data-emsg]")).toHaveText("4-сұрақ: сұрақ мәтіні бос не тым ұзын");
  await expect(page.locator(".qz-q.qz-bad")).toHaveCount(1);
  expect(reqs.filter((r) => r.tbl === "ao_tests" && r.method === "PATCH")).toHaveLength(0);
  await page.locator(".qz-q").nth(3).locator("[data-del]").click();
  // баптау және сақтау
  await page.locator('[name="time_limit"]').fill("15");
  await page.locator('[name="reveal"]').selectOption("after_submit");
  await page.locator("[data-tsave]").click();
  await expect(page.locator("[data-emsg]")).toHaveText("Сақталды ✓");
  const patch = reqs.find((r) => r.tbl === "ao_tests" && r.method === "PATCH");
  expect(patch.query).toContain("id=eq.9");
  expect(patch.body).toMatchObject({ title: "Жаңа тест", time_limit: 15, attempts: 1, reveal: "after_submit", shuffle: true });
  expect(patch.body.questions.map((q) => [q.type, q.a])).toEqual([["one", 1], ["many", [0, 2]], ["num", { v: 3.14, tol: 0.01 }]]);
  // оқушы көзімен: дұрыс жауап белгісі жоқ
  await page.locator("[data-tprev]").click();
  await expect(page.locator("[data-prev] .qz-item")).toHaveCount(3);
  await expect(page.locator("[data-prev] .qz-opt").first()).toHaveText("3");
  await axeClean(page);
  expect(errs).toEqual([]);
});

const MEM = [
  { user_id: "s1", email: "aru@x.kz", display_name: "Ару", extra: 0, attempts: [
    { id: 101, n: 1, started_at: iso(now - 2 * DAY), submitted_at: iso(now - 2 * DAY + 600e3), score: 2, max: 2, answers: { q1: 1, q2: "Астана" }, detail: { q1: { ok: true, got: 1, pts: 1 }, q2: { ok: true, got: 1, pts: 1 } }, manual: {} }] },
  { user_id: "s2", email: "bek@x.kz", display_name: "Бекзат", extra: 0, attempts: [
    { id: 102, n: 1, started_at: iso(now - DAY), submitted_at: iso(now - DAY + 600e3), score: 0, max: 2, answers: { q1: 2, q2: "Алматы" }, detail: { q1: { ok: false, got: 0, pts: 1 }, q2: { ok: false, got: 0, pts: 1 } }, manual: {} }] },
];

test("класс: «Тесттер» - беру, нәтижелер, сұрақ талдауы, қосымша әрекет, қолмен ұпай; «Хабарландыру»", async ({ page, context }) => {
  await blockFonts(context);
  const errs = collectErrors(page);
  const reqs = await mock(context, "teacher", {
    tests: [TEST],
    assignments: [{ id: 7, kind: "quiz", target: "t5", title: "Бақылау 1", opens_at: null, due_at: iso(now + DAY), created_at: iso(now - 3 * DAY) }],
    ao_admin_members: [{ user_id: "s1", email: "aru@x.kz", display_name: "Ару", summary: {}, snapshot: {} }, { user_id: "s2", email: "bek@x.kz", display_name: "Бекзат", summary: {}, snapshot: {} }],
    ao_quiz_class: [{ assignment_id: 7, user_id: "s1", attempts: 1, best: 2, max: 2, in_progress: false }, { assignment_id: 7, user_id: "s2", attempts: 1, best: 0, max: 2, in_progress: false }],
    ao_quiz_results: { assignment: { id: 7, title: "Бақылау 1", due_at: iso(now + DAY) }, test: { id: 5, title: "Бақылау 1", questions: QS, attempts: 1, time_limit: 10, reveal: "after_submit", pass: 70 }, members: MEM },
    ao_quiz_override: { score: 1, max: 2 },
    notices: [{ id: 1, body: "Ертең бақылау", pinned: true, created_at: iso(now - DAY) }],
  });
  await page.goto("admin.html");
  await page.locator('[data-class="c1"]').click();
  await page.locator('[data-t="tests"]').click();
  const it = page.locator("[data-qa]");
  await expect(it).toHaveCount(1);
  await expect(it.locator(".ao-assign-sum")).toHaveText("Тапсырды: 2 / 2 · орташа 50%");
  await expect(it).toContainText("ашық");
  expect(reqs.find((r) => r.tbl === "ao_assignments" && r.method === "GET").query).toContain("kind=eq.quiz");
  // беру: ашылу уақыты жабылудан кейін - қате
  const f = page.locator('[data-form="qassign"]');
  await f.locator('[name="opens"]').fill("2027-01-10T10:00");
  await f.locator('[name="due"]').fill("2027-01-09T10:00");
  await f.locator("button").click();
  await expect(page.locator("[data-cmsg]")).toHaveText("Ашылу уақыты жабылу уақытынан ерте болуы керек");
  await f.locator('[name="due"]').fill("2027-01-11T10:00");
  await f.locator("button").click();
  await expect(page.locator("[data-cmsg]")).toHaveText("Тест берілді ✓");
  const post = reqs.find((r) => r.tbl === "ao_assignments" && r.method === "POST").body;
  expect(post).toMatchObject({ class_id: "c1", kind: "quiz", target: "t5", title: "Бақылау 1" });
  expect(Date.parse(post.due_at) - Date.parse(post.opens_at)).toBe(DAY);
  // нәтижелер
  await page.locator("[data-qres]").click();
  const res = page.locator(".qz-res");
  await expect(res.locator(".qz-tiles span").first()).toHaveText("2 / 2тапсырды");
  await expect(res.locator(".qz-tiles")).toContainText("50%орташа");
  await expect(res.locator(".qz-items tbody tr")).toHaveCount(2);
  await expect(res.locator(".qz-items tbody tr").first()).toContainText("5");   // жиі қате нұсқа
  await expect(res.locator(".qz-items tbody tr").nth(1)).toContainText("Алматы");
  await res.locator('[data-extra="1"]').click();
  await expect(page.locator("[data-cmsg]")).toHaveText("Қосымша әрекет берілді ✓");
  expect(reqs.find((r) => r.rpc === "ao_quiz_extra").body).toEqual({ p_assignment: 7, p_user: "s2", p_extra: 1 });
  await page.locator('.qz-res [data-mopen="1"]').click();
  const ov = page.locator(".qz-member .qz-ov").nth(1);
  await ov.locator("input").fill("1");
  await ov.locator("[data-ov]").click();
  await expect(page.locator("[data-cmsg]")).toHaveText("Ұпай сақталды ✓");
  expect(reqs.find((r) => r.rpc === "ao_quiz_override").body).toEqual({ p_attempt: 102, p_qid: "q2", p_pts: 1 });
  await axeClean(page);
  // хабарландыру
  await page.locator('[data-t="notices"]').click();
  await expect(page.locator(".qz-notices li")).toHaveCount(1);
  await expect(page.locator(".qz-notices li")).toContainText("бекітілген");
  await page.locator('[data-form="notice"] textarea').fill("Жұма күні тест");
  await page.locator('[data-form="notice"] button').click();
  await expect(page.locator("[data-cmsg]")).toHaveText("Жарияланды ✓");
  expect(reqs.find((r) => r.tbl === "ao_notices" && r.method === "POST").body).toEqual({ class_id: "c1", body: "Жұма күні тест", pinned: false });
  expect(errs).toEqual([]);
});

test("оқушы: тест беті - бастау, автосақтау, тапсыру, талдау", async ({ page, context }) => {
  await blockFonts(context);
  const errs = collectErrors(page);
  const TAKE = QS.map((q) => ({ id: q.id, type: q.type, q: q.q, pts: 1, o: q.o ? [{ i: 2, t: "5" }, { i: 0, t: "3" }, { i: 1, t: "4" }] : [] }));
  let started = false;
  const reqs = await mock(context, "student", {
    ao_quiz_open: () => ({ id: 7, title: "Бақылау 1", intro: "Сәттілік!", count: 2, max: 2, time_limit: 10, attempts: 1, used: started ? 1 : 0, due_at: iso(now + DAY), reveal: "after_submit",
      pass: 70, open_attempt: null, can_start: !started, why: started ? "no_attempts" : null, past: [], review: false, now: iso(Date.now()) }),
    ao_quiz_start: () => { started = true; return { attempt: 55, n: 1, title: "Бақылау 1", ends: iso(Date.now() + 600e3), questions: TAKE, answers: {}, now: iso(Date.now()) }; },
    ao_quiz_save: { saved: iso(now) },
    ao_quiz_submit: { attempt: 55, score: 1, max: 2, pct: 50, pass: false, left: 0, review: true },
    ao_quiz_review: { attempt: 55, title: "Бақылау 1", score: 1, max: 2, questions: QS, answers: { q1: 1, q2: "Алматы" }, detail: { q1: { got: 1, pts: 1 }, q2: { got: 0, pts: 1 } } },
  });
  await page.goto("student.html?quiz=7");
  await expect(page.locator(".qz-intro h2")).toHaveText("Бақылау 1");
  await expect(page.locator(".qz-facts")).toContainText("10 мин");
  await page.locator("[data-go]").click();
  await expect(page.locator(".qz-item")).toHaveCount(2);
  await expect(page.locator("[data-left]")).toHaveText(/Қалды: (10:00|9:5\d)/);
  await expect(page.locator(".qz-item").first().locator(".qz-opt")).toHaveText(["5", "3", "4"]);   // сервер араластырған рет
  await page.locator(".qz-item").first().getByText("4", { exact: true }).click();
  await page.locator(".qz-item").nth(1).locator("input").fill("Алматы");
  await expect(page.locator("[data-count]")).toHaveText("Жауап: 2 / 2");
  await expect(page.locator("[data-save]")).toHaveText("Сақталды ✓");
  expect(reqs.filter((r) => r.rpc === "ao_quiz_save").pop().body).toEqual({ p_attempt: 55, p_answers: { q1: 1, q2: "Алматы" } });
  await axeClean(page);
  await page.locator("[data-submit]").first().click();   // растау терезесін collectErrors қабылдайды
  await expect(page.locator(".qz-result h2")).toHaveText("Тест тапсырылды ✓");
  await expect(page.locator(".qz-score")).toContainText("50%");
  await expect(page.locator(".qz-score .ao-badge")).toHaveText("Өтпеді");
  expect(reqs.find((r) => r.rpc === "ao_quiz_submit").body).toEqual({ p_attempt: 55, p_answers: { q1: 1, q2: "Алматы" } });
  await page.locator(".qz-result [data-rev]").click();
  await expect(page.locator(".qz-rev")).toHaveCount(2);
  await expect(page.locator(".qz-rev.bad")).toContainText("Дұрыс жауап: Астана");
  await expect(page.locator(".qz-rev.ok")).toContainText("Екі мен екі - төрт");
  await page.locator("[data-back]").click();
  await expect(page.locator(".qz-intro .ao-msg")).toHaveText("Барлық әрекет пайдаланылды.");
  expect(errs).toEqual([]);
});

test("оқушы кабинеті: тест тапсырмасының күйі серверден, хабарландыру", async ({ page, context }) => {
  await blockFonts(context);
  const errs = collectErrors(page);
  await mock(context, "student", {
    ao_my_classes: [{ class_id: "c1", title: "7А сынып", joined_at: "2026-09-01T08:00:00Z" }],
    ao_my_assignments: [
      { id: 7, class_id: "c1", class_title: "7А сынып", kind: "quiz", target: "t5", title: "Бақылау 1", due_at: iso(now + DAY), created_at: iso(now - DAY) },
      { id: 8, class_id: "c1", class_title: "7А сынып", kind: "quiz", target: "t6", title: "Бақылау 2", due_at: iso(now + 2 * DAY), created_at: iso(now - DAY) }],
    ao_my_quiz_results: [{ assignment_id: 7, submitted: true, best_pct: 80, last_at: iso(now - 3600e3), in_progress: false, used: 1, allowed: 1 }],
    ao_my_notices: [{ id: 1, class_id: "c1", class_title: "7А сынып", body: "Ертең бақылау", pinned: true, created_at: iso(now - 3600e3) }],
  });
  await page.goto("student.html");
  const rows = page.locator(".ao-assign-row");
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0).locator(".ao-badge")).toHaveText("Орындады · 80%");
  await expect(rows.nth(0).locator("a")).toHaveAttribute("href", /student\.html\?quiz=7$/);
  await expect(rows.nth(1).locator(".ao-badge")).toHaveText("Орындалмаған");
  await expect(page.locator("[data-cnotes]")).toBeVisible();
  await expect(page.locator("[data-cnlist] li")).toContainText("Ертең бақылау");
  await expect(page.locator("[data-next] .stu-step").first()).toContainText("Бақылау 2");
  expect(errs).toEqual([]);
});

test("тест банкі: нұсқалар тарихы - ескі нұсқаға қайту; өшірілген тестті қайтару", async ({ page, context }) => {
  await blockFonts(context);
  const errs = collectErrors(page);
  const OLD = { ...TEST, title: "Бақылау 1 (ескі)", questions: [QS[0]], pass_pct: 50 };
  const tests = [Object.assign({}, TEST)];
  const versions = [
    { id: 31, test_id: 5, reason: "edit", title: "Бақылау 1 (ескі)", questions: [QS[0]], time_limit: null, attempts: 1, pass_pct: 50, saved_at: iso(now - 3600e3) },
    { id: 30, test_id: 5, reason: "edit", title: "Бақылау 1 (алғашқы)", questions: [], time_limit: null, attempts: 1, pass_pct: 70, saved_at: iso(now - DAY) },
    { id: 40, test_id: 8, reason: "delete", title: "Өшірілген бақылау", questions: QS, time_limit: 20, attempts: 2, pass_pct: 60, saved_at: iso(now - 2 * DAY) },
  ];
  const reqs = await mock(context, "teacher", { tests, versions,
    ao_test_restore: (b) => {
      if (b.p_version === 31) { Object.assign(tests[0], OLD, { id: 5 }); return 5; }
      tests.unshift({ ...TEST, id: 12, title: "Өшірілген бақылау", questions: QS, time_limit: 20, attempts: 2, pass_pct: 60 });
      return 12;
    } });
  await page.goto("admin.html");
  await page.locator("[data-bank]").click();
  // өшірілген тесттер: тізімде жоқ тест (8) ғана
  const trash = page.locator(".qz-trash");
  await expect(trash.locator("summary")).toHaveText("Өшірілген тесттер (1)");
  await trash.locator("summary").click();
  await expect(trash.locator("li")).toHaveCount(1);
  await expect(trash.locator("li")).toContainText("Өшірілген бақылау");
  await expect(trash.locator("li")).toContainText("2 сұрақ · өшірілді");
  // тарих: редакторда
  await page.locator('[data-tedit="5"]').click();
  await expect(page.locator("[data-ttitle]")).toHaveText("Бақылау 1");
  await page.locator("[data-thist]").click();
  const hist = page.locator(".qz-hist");
  await expect(hist.locator("li")).toHaveCount(2);
  await expect(hist.locator("li").first()).toContainText("Бақылау 1 (ескі) · 1 сұрақ · 1 ұпай · уақыт шексіз · өту шегі 50%");
  expect(reqs.find((r) => r.tbl === "ao_test_versions" && /test_id=eq\.5/.test(r.query)).query).toContain("order=saved_at.desc");
  await axeClean(page);
  await hist.locator('[data-hver="31"]').click();   // растауды collectErrors қабылдайды
  await expect(page.locator("[data-emsg]")).toHaveText("Нұсқа қалпына келді ✓");
  await expect(page.locator("[data-ttitle]")).toHaveText("Бақылау 1 (ескі)");
  await expect(page.locator(".qz-q")).toHaveCount(1);
  await expect(page.locator('[name="pass_pct"]')).toHaveValue("50");
  expect(reqs.filter((r) => r.rpc === "ao_test_restore").map((r) => r.body)).toEqual([{ p_version: 31 }]);
  // банкке қайтып, өшірілген тестті қайтару: жаңа тест болып ашылады
  await page.locator("[data-back]").click();
  await page.locator(".qz-trash summary").click();
  await page.locator('[data-tback="40"]').click();
  await expect(page.locator("[data-ttitle]")).toHaveText("Өшірілген бақылау");
  await expect(page.locator(".qz-q")).toHaveCount(2);
  expect(reqs.filter((r) => r.rpc === "ao_test_restore").pop().body).toEqual({ p_version: 40 });
  expect(errs).toEqual([]);
});
