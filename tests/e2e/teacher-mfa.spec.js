// © 2026 AO17 командасы. All Rights Reserved.
// Мұғалімнің екі факторлы кіруі (MFA, TOTP; assets/js/ao-ui.js mfaGate, mfaOffer; supabase/platform.sql ao_is_teacher):
//  * аутентификатор қосқан мұғалім кодсыз мұғалім панеліне кірмейді: код сұралады, қате код - түсінікті хабар, дұрыс код - панель;
//  * аутентификатор жоқ мұғалім панельді бірден көреді, жоғарыда қосу ұсынысы: QR, кілт, бір код;
//  * ұсынысты «Кейінірек» батырмасымен 30 күнге жасыруға болады (Super Admin-де бұл батырма жоқ).
// Нақты құқықты дерекқор шешеді: supabase/platform_test.sql («Мұғалім екі факторлы кіру»). Мұнда Supabase толық моктелген.
const { test, expect } = require("@playwright/test");
const { blockFonts, collectErrors, addAxe } = require("../support/helpers");

async function mock(context, role, over = {}) {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const user = { id: "u-" + role, aud: "authenticated", role: "authenticated", email: role + "@example.com", app_metadata: {}, user_metadata: {}, created_at: "2026-01-01T00:00:00Z",
    factors: (over.factors || []).map((f) => ({ factor_type: "totp", friendly_name: "AO17", created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z", ...f })) };
  const make = (aal) => ({ access_token: `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: user.id, exp, role: "authenticated", aud: "authenticated", aal })}.sig`,
    token_type: "bearer", expires_in: 3600, expires_at: exp, refresh_token: "r", user });
  let session = make("aal1");
  const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
  const calls = [];
  await context.addInitScript((s) => localStorage.setItem("ao17:auth", s), JSON.stringify(session));
  await context.route(/fuzkjjfpknnpauykzfip\.supabase\.co\/(.*)$/, async (route) => {
    const req = route.request(), p = new URL(req.url()).pathname;
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
    const json = (body, status = 200) => route.fulfill({ status, contentType: "application/json", headers: CORS, body: JSON.stringify(body) });
    const one = /object/.test(req.headers()["accept"] || "");
    if (p.endsWith("/rest/v1/ao_profiles")) {
      const me = { id: user.id, email: user.email, display_name: "Тест", role, must_change_password: false };
      return json(one ? me : [me]);
    }
    const rpc = (p.match(/\/rest\/v1\/rpc\/([a-z_]+)$/) || [])[1];
    let body = {}; try { body = req.postData() ? JSON.parse(req.postData()) : {}; } catch (e) { /* бос */ }
    if (rpc) calls.push([rpc, body]);
    if (rpc === "ao_admin_stats") return json({ users: 2, admins: 1, teachers: 1, students: 0, blocked: 0, new7: 0, new30: 0, active7: 0, active30: 0,
      classes: 1, archived: 0, members: 2, assignments: 0, access_valid: 0, pages: 10, at: new Date().toISOString() });
    if (rpc === "ao_admin_overview") return json([{ id: "c1", title: "7А сынып", join_code: "ABCDEFGH", invite_token: "t".repeat(32), join_open: true, archived: false, members: 2, grants: 0 }]);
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
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForTimeout(50);
  await addAxe(page);
  return page.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
    .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
}

test("мұғалім MFA: аутентификатор қосылған мұғалім кодсыз панельге кірмейді, қате код - хабар, дұрыс код - панель ашылады", async ({ page, context }) => {
  await blockFonts(context);
  const errs = collectErrors(page);
  const calls = await mock(context, "teacher", { factors: [{ id: "f-1", status: "verified" }] });
  await page.goto("admin.html");
  await expect(page.locator(".ao-top h1")).toHaveText("Екі факторлы кіру");
  await expect(page.locator(".ct-mfa")).toContainText("Мұғалім аккаунтына кіру үшін");
  await expect(page.locator('[data-list="classes"]')).toHaveCount(0);
  expect(calls.filter(([n]) => n.startsWith("ao_admin_")), "кодсыз мұғалім функциясы шақырылмайды").toEqual([]);
  expect(await axeClean(page)).toEqual([]);
  const code = page.locator('[data-form="mfa"] input[name=code]');
  await expect(code).toBeFocused();
  await code.fill("000000");
  await page.locator('[data-form="mfa"] button').click();
  await expect(page.locator("[data-mmsg]")).toHaveText("Код қате не мерзімі өтті: қосымшадағы жаңа кодты енгізіңіз");
  await code.fill("123 456");
  await page.locator('[data-form="mfa"] button').click();
  await expect(page.locator(".ao-top h1")).toHaveText("Мұғалім панелі");
  await expect(page.locator('[data-list="classes"] li')).toHaveCount(1);
  await expect(page.locator("[data-mfa]"), "қосылған қорғанысты қайта ұсынбайды").toBeHidden();
  const ver = calls.filter(([n]) => n === "mfa:verify").map(([, b]) => b.code);
  expect(ver, "алдымен қате код, сосын дұрыс код (бос орынсыз)").toEqual(["000000", "123456"]);
  expect(errs).toEqual([]);
});

test("мұғалім MFA: аутентификатор жоқ - панель ашық, жоғарыда қосу ұсынысы (QR, кілт, бір код)", async ({ page, context }) => {
  await blockFonts(context);
  const errs = collectErrors(page);
  const calls = await mock(context, "teacher");
  await page.goto("admin.html");
  await expect(page.locator(".ao-top h1")).toHaveText("Мұғалім панелі");
  await expect(page.locator('[data-list="classes"] li')).toHaveCount(1);
  const box = page.locator("[data-mfa]");
  await expect(box).toBeVisible();
  await expect(box.locator("h2")).toHaveText("Екі факторлы қорғаныс қосылмаған");
  await expect(box).toContainText("оқушылардың бағаларын");
  expect(await axeClean(page)).toEqual([]);
  await box.locator("[data-mfa-start]").click();
  await expect(box.locator(".ct-qr")).toBeVisible();
  await expect(box.locator(".ct-secret code")).toHaveText("JBSWY3DPEHPK3PXP");
  await box.locator('[data-form="mfa-enroll"] input[name=code]').fill("123456");
  await box.locator('[data-form="mfa-enroll"] button').click();
  await expect(box).toContainText("Екі факторлы қорғаныс қосылды ✓");
  expect(calls.find(([n]) => n === "mfa:POST")[1]).toMatchObject({ factor_type: "totp" });
  expect(calls.find(([n]) => n === "mfa:verify")[1]).toMatchObject({ code: "123456" });
  expect(errs).toEqual([]);
});

test("мұғалім MFA: «Кейінірек» ұсынысты 30 күнге жасырады; Super Admin-де бұл батырма жоқ", async ({ page, context }) => {
  await blockFonts(context);
  const errs = collectErrors(page);
  await mock(context, "teacher");
  await page.goto("admin.html");
  const box = page.locator("[data-mfa]");
  await expect(box.locator("[data-mfa-later]")).toBeVisible();
  await box.locator("[data-mfa-later]").click();
  await expect(box).toBeHidden();
  const until = await page.evaluate(() => +localStorage.getItem("ao17:mfa-later"));
  expect(until - Date.now()).toBeGreaterThan(29 * 86400000);
  expect(until - Date.now()).toBeLessThanOrEqual(30 * 86400000);
  await page.reload();
  await expect(page.locator('[data-list="classes"] li')).toHaveCount(1);
  await expect(box, "қайта жүктегенде ұсыныс шықпайды").toBeHidden();
  expect(errs).toEqual([]);
});

test("Super Admin басқару орталығында MFA ұсынысын жасыра алмайды", async ({ page, context }) => {
  await blockFonts(context);
  await context.addInitScript(() => localStorage.setItem("ao17:mfa-later", String(Date.now() + 86400000)));
  await mock(context, "admin");
  await page.goto("control.html");
  const box = page.locator("[data-mfa]");
  await expect(box.locator("h2")).toHaveText("Екі факторлы қорғаныс қосылмаған");
  await expect(box.locator("[data-mfa-later]")).toHaveCount(0);
});
