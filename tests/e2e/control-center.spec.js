// © 2026 AO17 командасы. All Rights Reserved.
// AO17 2.0, Super Admin басқару орталығы (control.html, assets/js/ao-ui.js renderControl, supabase/platform.sql):
// шолу (ao_admin_stats), пайдаланушылар (іздеу, рөл, бұғаттау, бұғат алу, сессияларды өшіру), аудит журналы,
// мұғалім мен оқушыға жабық, дерекқор жаңартылмаса - түсінікті хабар, телефонда бет көлденең жылжымайды.
// Нақты құқықты дерекқор тексереді: supabase/platform_test.sql. Мұнда Supabase толық моктелген.
const { test, expect } = require("@playwright/test");
const { blockFonts, collectErrors, addAxe } = require("../support/helpers");
const DAY = 86400000;
const iso = (ms) => new Date(ms).toISOString();
const now = Date.now();

const USERS = () => [
  { id: "u-admin", email: "admin@example.com", display_name: "Мұстафа", role: "admin", created_at: iso(now - 90 * DAY), blocked_at: null, blocked_reason: "", classes: 0, owned: 2, last_active: null },
  { id: "u-t1", email: "aigul@school.kz", display_name: "Айгүл", role: "teacher", created_at: iso(now - 40 * DAY), blocked_at: null, blocked_reason: "", classes: 0, owned: 1, last_active: null },
  { id: "u-s1", email: "aru@example.com", display_name: "Ару", role: "student", created_at: iso(now - 3 * DAY), blocked_at: null, blocked_reason: "", classes: 1, owned: 0, last_active: iso(now - DAY) },
  { id: "u-s2", email: "bek@example.com", display_name: "Бекзат", role: "student", created_at: iso(now - 2 * DAY), blocked_at: iso(now - DAY), blocked_reason: "спам", classes: 0, owned: 0, last_active: null },
];
const AUDIT = [
  { id: 7, at: iso(now - 3600e3), actor: "admin@example.com", action: "user.block", target: "bek@example.com", detail: { reason: "спам", sessions: 2 } },
  { id: 6, at: iso(now - DAY), actor: "admin@example.com", action: "access.grant", target: "aru@example.com", detail: { course: "python", days: 30 } },
];

async function mock(context, role, over = {}) {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const user = { id: "u-" + role, aud: "authenticated", role: "authenticated", email: role + "@example.com", app_metadata: {}, user_metadata: {}, created_at: "2026-01-01T00:00:00Z",
    factors: (over.factors || []).map((f) => ({ factor_type: "totp", friendly_name: "AO17", created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z", ...f })) };
  const make = (aal) => ({ access_token: `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: user.id, exp, role: "authenticated", aud: "authenticated", aal })}.sig`,
    token_type: "bearer", expires_in: 3600, expires_at: exp, refresh_token: "r", user });
  let session = make(over.aal || "aal1");
  const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
  const users = USERS();
  const calls = [];
  await context.addInitScript((s) => localStorage.setItem("ao17:auth", s), JSON.stringify(session));
  await context.route(/fuzkjjfpknnpauykzfip\.supabase\.co\/(.*)$/, async (route) => {
    const req = route.request(), p = new URL(req.url()).pathname;
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
    const json = (body, status = 200) => route.fulfill({ status, contentType: "application/json", headers: CORS, body: JSON.stringify(body) });
    if (p.endsWith("/rest/v1/ao_profiles")) return json([{ id: user.id, email: user.email, display_name: "Тест", role, must_change_password: false }]);
    const rpc = (p.match(/\/rest\/v1\/rpc\/([a-z_]+)$/) || [])[1];
    let body = {}; try { body = req.postData() ? JSON.parse(req.postData()) : {}; } catch (e) { /* бос */ }
    if (rpc) calls.push([rpc, body]);
    if (over.missing && rpc && rpc.startsWith("ao_admin_") && rpc !== "ao_admin_overview")
      return json({ code: "PGRST202", message: `Could not find the function public.${rpc} in the schema cache` }, 404);
    if (rpc === "ao_admin_stats") return json({ users: 4, admins: 1, teachers: 1, students: 2, blocked: 1, new7: 2, new30: 2, active7: 1, active30: 1,
      classes: 2, archived: 0, members: 3, assignments: 5, access_valid: 1, pages: 120, at: iso(now) });
    if (rpc === "ao_admin_users") {
      let r = users.filter((u) => (!body.p_q || (u.email + u.display_name).toLowerCase().includes(body.p_q.toLowerCase()))
        && (!body.p_role || u.role === body.p_role) && (body.p_blocked == null || !!u.blocked_at === body.p_blocked));
      const total = r.length;
      r = r.slice(body.p_offset, body.p_offset + body.p_limit);
      return json(r.map((u) => ({ ...u, total })));
    }
    if (rpc === "ao_admin_block") { const u = users.find((x) => x.id === body.p_id); u.blocked_at = iso(Date.now()); u.blocked_reason = body.p_reason; return json(null); }
    if (rpc === "ao_admin_unblock") { const u = users.find((x) => x.id === body.p_id); u.blocked_at = null; u.blocked_reason = ""; return json(null); }
    if (rpc === "ao_admin_end_sessions") return json(2);
    if (rpc === "ao_admin_set_role") { const u = users.find((x) => x.email === body.p_email); u.role = body.p_role; return json({ id: u.id, email: u.email, role: u.role }); }
    if (rpc === "ao_admin_audit") return json(body.p_action ? AUDIT.filter((a) => a.action === body.p_action) : AUDIT);
    if (p.includes("/rest/v1/")) return json([]);
    // Supabase Auth MFA (TOTP): тіркеу, сұрау, тексеру (дұрыс код - 123456)
    const fm = p.match(/\/auth\/v1\/factors(?:\/([^/]+)(?:\/(challenge|verify))?)?$/);
    if (fm) {
      calls.push(["mfa:" + (fm[2] || req.method()), body]);
      if (!fm[1] && req.method() === "POST") return json({ id: "f-new", type: "totp", friendly_name: body.friendly_name,
        totp: { qr_code: '<svg xmlns="http://www.w3.org/2000/svg" width="21" height="21"><rect width="21" height="21" fill="#000"/></svg>', secret: "JBSWY3DPEHPK3PXP", uri: "otpauth://totp/AO17" } });
      if (fm[2] === "challenge") return json({ id: "ch-1", type: "totp", expires_at: Math.floor(Date.now() / 1000) + 300 });
      if (fm[2] === "verify") {
        if (body.code !== "123456") return json({ code: "mfa_verification_failed", error_code: "mfa_verification_failed", msg: "Invalid TOTP code entered" }, 422);
        user.factors = [{ id: fm[1], factor_type: "totp", status: "verified" }];
        session = make("aal2");
        return json(session);
      }
      return json({ id: fm[1] });
    }
    if (p.includes("/auth/v1/token")) return json(session);
    if (p.includes("/auth/v1/")) return json(user);
    return json({ message: "тестте күтілмеген сұраныс: " + p }, 404);
  });
  return calls;
}

async function axeClean(page) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  // кешіккен блоктар (MFA ұсынысы) мен анимациялар орнына келгенше күтеміз: әйтпесе axe аралық түсті өлшейді
  await page.evaluate(() => Promise.race([Promise.all(document.getAnimations().filter((a) => Number.isFinite(a.effect && a.effect.getComputedTiming().endTime)).map((a) => a.finished.catch(() => {}))), new Promise((r) => setTimeout(r, 3000))]));
  await page.waitForTimeout(50);
  // тегіс айналу тоқтағанша күтеміз: әйтпесе axe жабысқақ мәзір астындағы түсті өлшейді
  await page.evaluate(() => new Promise((done) => {
    let last = -1, same = 0; const t0 = performance.now();
    const tick = () => { same = scrollY === last ? same + 1 : 0; last = scrollY; if (same >= 5 || performance.now() - t0 > 3000) done(); else requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }));
  await addAxe(page);
  return page.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
    .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
}

test("басқару орталығы: шолу, пайдаланушылар (іздеу, бұғаттау, бұғат алу, рөл, сессиялар), аудит; axe таза", async ({ page, context }) => {
  await blockFonts(context);
  const errs = collectErrors(page);
  page.removeAllListeners("dialog");   // әр растауды тест өзі жауаптайды (page.once төменде)
  const calls = await mock(context, "admin");
  await page.goto("control.html");
  await expect(page.locator(".ao-top h1")).toHaveText("Басқару орталығы");
  // шолу: дерекқордағы нақты сандар
  const stats = page.locator(".ct-stat");
  await expect(stats).toHaveCount(8);
  await expect(stats.nth(0).locator("b")).toHaveText("4");
  await expect(stats.nth(0)).toContainText("2 оқушы · 1 мұғалім · 1 Super Admin");
  await expect(page.locator(".ct-stat.bad b")).toHaveText("1");
  await expect(page.locator("[data-mfa] h2"), "аутентификатор жоқ - қосу ұсынысы шығады").toHaveText("Екі факторлы қорғаныс қосылмаған");
  expect(await axeClean(page)).toEqual([]);
  // пайдаланушылар: бөлім URL-де сақталады, пернетақтамен ауысады
  await page.locator('[data-ct="stats"]').focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator('[data-ct="users"]')).toHaveAttribute("aria-selected", "true");
  await expect(page.locator('[data-ct="users"]')).toBeFocused();
  await expect(page).toHaveURL(/#users$/);
  const rows = page.locator(".ct-users tbody tr");
  await expect(rows).toHaveCount(4);
  await expect(page.locator("[data-pager]")).toContainText("1-4 / 4");
  // Super Admin-нің өз жолында бұғаттау жоқ, рөлі өзгермейді
  await expect(rows.nth(0).locator("[data-act=block]")).toHaveCount(0);
  await expect(rows.nth(0).locator("select")).toHaveCount(0);
  await expect(rows.nth(3)).toContainText("Бұғатталған");
  await expect(rows.nth(3)).toContainText("спам");
  // іздеу
  await page.locator('[data-form="users"] input[name=q]').fill("aru");
  await page.locator('[data-form="users"] button').click();
  await expect(rows).toHaveCount(1);
  expect(calls.filter(([n]) => n === "ao_admin_users").pop()[1]).toMatchObject({ p_q: "aru", p_role: null, p_blocked: null, p_limit: 50, p_offset: 0 });
  // бұғаттау: себебін сұрайды, сосын тізім жаңарады
  page.once("dialog", (d) => d.accept("тест себебі"));
  await rows.nth(0).locator("[data-act=block]").click();
  await expect(page.locator("[data-umsg]")).toHaveText("aru@example.com бұғатталды ✓");
  await expect(rows.nth(0)).toContainText("тест себебі");
  expect(calls.find(([n]) => n === "ao_admin_block")[1]).toEqual({ p_id: "u-s1", p_reason: "тест себебі" });
  // бас тартса - ештеңе жіберілмейді
  page.once("dialog", (d) => d.dismiss());
  await rows.nth(0).locator("[data-act=unblock]").click();
  expect(calls.filter(([n]) => n === "ao_admin_unblock")).toHaveLength(0);
  page.once("dialog", (d) => d.accept());
  await rows.nth(0).locator("[data-act=unblock]").click();
  await expect(page.locator("[data-umsg]")).toHaveText("aru@example.com: бұғат алынды ✓");
  await expect(rows.nth(0).locator("[data-act=block]")).toBeVisible();
  // рөл: растаудан кейін ғана
  page.once("dialog", (d) => d.accept());
  await rows.nth(0).locator("select[data-role]").selectOption("teacher");
  await expect(page.locator("[data-umsg]")).toHaveText("aru@example.com: рөлі «Мұғалім» ✓");
  expect(calls.find(([n]) => n === "ao_admin_set_role")[1]).toEqual({ p_email: "aru@example.com", p_role: "teacher" });
  // сессиялар
  page.once("dialog", (d) => d.accept());
  await rows.nth(0).locator("[data-act=sessions]").click();
  await expect(page.locator("[data-umsg]")).toHaveText("aru@example.com: сессиялар өшірілді ✓");
  expect(calls.find(([n]) => n === "ao_admin_end_sessions")[1]).toEqual({ p_id: "u-s1" });
  // сүзгі: тек бұғатталғандар
  await page.locator('[data-form="users"] input[name=q]').fill("");
  await page.locator('[data-form="users"] select[name=blocked]').selectOption("1");
  await page.locator('[data-form="users"] button').click();
  await expect(rows).toHaveCount(1);
  await expect(rows.nth(0)).toContainText("bek@example.com");
  // аудит журналы
  await page.locator('[data-ct="audit"]').click();
  const au = page.locator(".ct-audit tbody tr");
  await expect(au).toHaveCount(2);
  await expect(au.nth(0)).toContainText("Бұғатталды");
  await expect(au.nth(0)).toContainText("reason: спам");
  await expect(page.locator("[data-more]")).toBeHidden();
  await page.locator('[data-form="audit"] select').selectOption("access.grant");
  await page.locator('[data-form="audit"] button').click();
  await expect(au).toHaveCount(1);
  await expect(au.nth(0)).toContainText("Доступ ашылды");
  expect(await axeClean(page)).toEqual([]);
  expect(errs).toEqual([]);
});

test("басқару орталығы: сілтеме бөлімді бірден ашады (#audit), мұғалім панелінде тек Super Admin-ге сілтеме бар", async ({ page, context, browser }) => {
  await mock(context, "admin");
  await page.goto("control.html#audit");
  await expect(page.locator('[data-ct="audit"]')).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("#ct-stats")).toBeHidden();
  await expect(page.locator(".ct-audit tbody tr")).toHaveCount(2);
  await page.goto("admin.html");
  await expect(page.locator('.ct-link a[href="control.html"]')).toBeVisible();
  const c2 = await browser.newContext();
  await mock(c2, "teacher");
  const p2 = await c2.newPage();
  await p2.goto("admin.html");
  await expect(p2.locator(".ao-top h1")).toHaveText("Мұғалім панелі");
  await expect(p2.locator(".ct-link")).toHaveCount(0);
  await c2.close();
});

for (const role of ["teacher", "student"]) {
  test(`басқару орталығы: ${role} кірсе - рұқсат жоқ, admin функциялары шақырылмайды`, async ({ page, context }) => {
    const errs = collectErrors(page);
    const calls = await mock(context, role);
    await page.goto("control.html");
    await expect(page.locator(".ao-top h1")).toHaveText("Рұқсат жоқ");
    await expect(page.locator(".ct-tabs")).toHaveCount(0);
    await expect(page.locator(".ao-card a")).toHaveAttribute("href", role === "teacher" ? "admin.html" : "student.html");
    expect(calls.filter(([n]) => n.startsWith("ao_admin_"))).toEqual([]);
    expect(errs).toEqual([]);
  });
}

test("басқару орталығы: дерекқор әлі жаңартылмаса - нені жаңарту керегі айтылады", async ({ page, context }) => {
  await mock(context, "admin", { missing: true });
  await page.goto("control.html");
  await expect(page.locator("[data-stats]")).toContainText("supabase/platform.sql");
  await page.locator('[data-ct="users"]').click();
  await expect(page.locator("[data-users]")).toContainText("supabase/platform.sql");
});

test("басқару орталығы: телефонда бет көлденең жылжымайды, кесте өз ішінде жылжиды", async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  const errs = collectErrors(page);
  await mock(context, "admin");
  await page.goto("control.html#users");
  await expect(page.locator(".ct-users tbody tr")).toHaveCount(4);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  expect(errs).toEqual([]);
});

test("MFA: аутентификатор қосылған Super Admin кодсыз басқара алмайды, қате код - түсінікті хабар, дұрыс код - орталық ашылады", async ({ page, context }) => {
  await blockFonts(context);
  const errs = collectErrors(page);
  const calls = await mock(context, "admin", { factors: [{ id: "f-1", status: "verified" }] });
  await page.goto("control.html");
  await expect(page.locator(".ao-top h1")).toHaveText("Екі факторлы кіру");
  await expect(page.locator(".ct-tabs")).toHaveCount(0);
  expect(calls.filter(([n]) => n.startsWith("ao_admin_")), "кодсыз әкімші функциясы шақырылмайды").toEqual([]);
  expect(await axeClean(page)).toEqual([]);
  const code = page.locator('[data-form="mfa"] input[name=code]');
  await expect(code).toBeFocused();
  await code.fill("000000");
  await page.locator('[data-form="mfa"] button').click();
  await expect(page.locator("[data-mmsg]")).toHaveText("Код қате не мерзімі өтті: қосымшадағы жаңа кодты енгізіңіз");
  await code.fill("123 456");
  await page.locator('[data-form="mfa"] button').click();
  await expect(page.locator(".ao-top h1")).toHaveText("Басқару орталығы");
  await expect(page.locator(".ct-stat")).toHaveCount(8);
  await expect(page.locator("[data-mfa]"), "қосылған қорғанысты қайта ұсынбайды").toBeHidden();
  const ver = calls.filter(([n]) => n === "mfa:verify").map(([, b]) => b.code);
  expect(ver, "алдымен қате код, сосын дұрыс код (бос орынсыз) жіберілді").toEqual(["000000", "123456"]);
  expect(calls.filter(([n]) => n === "mfa:verify").pop()[1]).toMatchObject({ challenge_id: "ch-1" });
  expect(errs).toEqual([]);
});

test("MFA: аутентификатор әлі жоқ болса - орталық ашық, жоғарыда қосу ұсынысы: QR, кілт, бір код", async ({ page, context }) => {
  await blockFonts(context);
  const errs = collectErrors(page);
  const calls = await mock(context, "admin");
  await page.goto("control.html");
  await expect(page.locator(".ct-stat")).toHaveCount(8);
  const box = page.locator("[data-mfa]");
  await expect(box).toBeVisible();
  await expect(box.locator("h2")).toHaveText("Екі факторлы қорғаныс қосылмаған");
  await box.locator("[data-mfa-start]").click();
  await expect(box.locator(".ct-qr")).toBeVisible();
  expect(await box.locator(".ct-qr").evaluate((i) => i.complete && i.naturalWidth > 0), "QR сурет ретінде ашылды (# кодталған)").toBe(true);
  await expect(box.locator(".ct-secret code")).toHaveText("JBSWY3DPEHPK3PXP");
  expect(await axeClean(page)).toEqual([]);
  await box.locator('[data-form="mfa-enroll"] input[name=code]').fill("123456");
  await box.locator('[data-form="mfa-enroll"] button').click();
  await expect(box).toContainText("Екі факторлы қорғаныс қосылды ✓");
  expect(calls.find(([n]) => n === "mfa:POST")[1]).toMatchObject({ factor_type: "totp" });
  expect(calls.find(([n]) => n === "mfa:verify")[1]).toMatchObject({ code: "123456" });
  expect(errs).toEqual([]);
});
