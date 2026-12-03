// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// Жеке доступ (supabase/platform.sql: ao_access_grants, ao_audit; docs/PLATFORM.md). Құқықты дерекқор шешеді - оны
// supabase/platform_test.sql тексереді. Мұнда интерфейс: Super Admin доступ ашады (дұрыс сұраныс), тізімде күйі (ашық, мерзімі
// бітті, жабылды), себебімен жабады; мұғалімде бұл бөлім жоқ; оқушы кабинетінде «Менің доступым»; дерекқор жаңартылмаса - түсінікті хабар.
// Supabase жауаптары тестте беріледі (желіге шықпайды).
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const { blockFonts, collectErrors } = require("../support/helpers");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const DAY = 86400000, now = Date.now(), iso = (ms) => new Date(ms).toISOString();

const LIST = [
  { id: 3, email: "aru@x.kz", display_name: "Ару", course: "academy", source: "purchase", status: "active", starts_at: iso(now - DAY), expires_at: iso(now + 29 * DAY), valid: true, reason: "Kaspi №1042", granted_by: "admin@ao17.kz", created_at: iso(now - DAY) },
  { id: 2, email: "bek@x.kz", display_name: "Бекзат", course: "en", source: "trial", status: "active", starts_at: iso(now - 9 * DAY), expires_at: iso(now - 2 * DAY), valid: false, reason: "", granted_by: "admin@ao17.kz", created_at: iso(now - 9 * DAY) },
  { id: 1, email: "dana@x.kz", display_name: "Дана", course: "math", source: "scholarship", status: "revoked", starts_at: iso(now - 30 * DAY), expires_at: null, valid: false, reason: "грант · жабылды: оқудан шықты", granted_by: "admin@ao17.kz", created_at: iso(now - 30 * DAY) },
];
const PAGES = [
  { path: "academy/m01/l01.html", course: "academy", kind: "lecture", title: "Пікір", sort: 101 },
  { path: "en/lectures/week-1.html", course: "en", kind: "lecture", title: "English 1", sort: 1 },
  { path: "math/lectures/week-1.html", course: "math", kind: "lecture", title: "Математика 1", sort: 1 },
  { path: "academy/teach/m01.html", course: "teach", kind: "page", title: "Мұғалімге: 1-апта", sort: 1000 },
];

async function mock(context, role, over = {}) {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const exp = Math.floor(now / 1000) + 3600;
  const user = { id: "u-" + role, aud: "authenticated", role: "authenticated", email: role + "@example.com", app_metadata: {}, user_metadata: {}, created_at: "2026-01-01T00:00:00Z" };
  const session = { access_token: `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: user.id, exp, role: "authenticated", aud: "authenticated" })}.sig`,
    token_type: "bearer", expires_in: 3600, expires_at: exp, refresh_token: "r", user };
  const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
  const calls = [];
  await context.addInitScript((s) => localStorage.setItem("ao17:auth", s), JSON.stringify(session));
  await context.route(/fuzkjjfpknnpauykzfip\.supabase\.co\/(.*)$/, async (route) => {
    const req = route.request(), p = new URL(req.url()).pathname;
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
    const json = (body, status = 200) => route.fulfill({ status, contentType: "application/json", headers: CORS, body: JSON.stringify(body) });
    const rpc = (p.match(/\/rest\/v1\/rpc\/([a-z_]+)$/) || [])[1];
    if (rpc) calls.push([rpc, JSON.parse(req.postData() || "{}")]);
    if (p.endsWith("/rest/v1/ao_profiles")) return json([{ id: user.id, email: user.email, display_name: "Тест", role, must_change_password: false }]);
    if (p.endsWith("/rest/v1/ao_pages")) return json(PAGES);
    if (p.endsWith("/rest/v1/ao_grants") || p.endsWith("/rest/v1/ao_progress")) return json([]);
    if (rpc === "ao_admin_overview") return json([]);
    if (rpc === "ao_admin_access_list") return over.listMissing ? json({ code: "PGRST202", message: "Could not find the function public.ao_admin_access_list(p_email) in the schema cache" }, 404) : json(LIST);
    if (rpc === "ao_admin_grant_access") return over.grantError ? json(over.grantError, 400) : json({ id: 9 });
    if (rpc === "ao_admin_revoke_access") return json(null);
    if (rpc === "ao_my_classes" || rpc === "ao_my_access" || rpc === "ao_my_assignments" || rpc === "ao_admin_teachers") return json([]);
    if (rpc === "ao_my_access_grants") return json(over.myGrants || []);
    if (rpc) return json([]);
    if (p.includes("/auth/v1/token")) return json(session);
    if (p.includes("/auth/v1/")) return json(user);
    return json({ message: "тестте күтілмеген сұраныс: " + p }, 404);
  });
  return calls;
}

test("Super Admin: жеке доступ ашады (сұраныс дұрыс), тізімде күйі, себебімен жабады; мұғалім жоспарлары курс тізімінде жоқ; axe таза", async ({ page, context }) => {
  await blockFonts(context);
  const errs = collectErrors(page);
  const calls = await mock(context, "admin");
  await page.goto("admin.html");
  const rows = page.locator(".ao-access-table tbody tr");
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(0).locator(".ao-badge")).toHaveText("Ашық");
  await expect(rows.nth(1).locator(".ao-badge")).toHaveText("Мерзімі бітті");
  await expect(rows.nth(2).locator(".ao-badge")).toHaveText("Жабылды");
  await expect(rows.nth(2).locator("[data-revoke]")).toHaveCount(0);
  await expect(rows.nth(0)).toContainText("Kaspi №1042");
  const courses = await page.locator('[data-form="access"] select[name="course"] option').evaluateAll((os) => os.map((o) => o.value));
  expect(courses.sort()).toEqual(["academy", "en", "math"]);
  const f = page.locator('[data-form="access"]');
  await f.locator('input[name="email"]').fill(" new@x.kz ");
  await f.locator('select[name="course"]').selectOption("academy");
  await f.locator('select[name="source"]').selectOption("trial");
  await f.locator('select[name="days"]').selectOption("7");
  await f.locator('input[name="reason"]').fill("7 күндік сынақ");
  await f.locator('button[type="submit"]').click();
  await expect(page.locator("[data-gmsg]")).toHaveText("new@x.kz: «AO17 CS Universe» ашылды ✓");
  expect(calls).toContainEqual(["ao_admin_grant_access", { p_email: "new@x.kz", p_course: "academy", p_source: "trial", p_days: 7, p_reason: "7 күндік сынақ" }]);
  await f.locator('select[name="days"]').selectOption("");
  await f.locator('input[name="email"]').fill("forever@x.kz");
  await f.locator('button[type="submit"]').click();
  await expect.poll(() => calls.filter(([n]) => n === "ao_admin_grant_access").length).toBe(2);
  expect(calls.filter(([n]) => n === "ao_admin_grant_access")[1][1].p_days).toBe(null);
  await rows.nth(0).locator("[data-revoke]").click();   // prompt-ты collectErrors қабылдайды (бос себеп)
  await expect(page.locator("[data-gmsg]")).toHaveText("Доступ жабылды ✓");
  expect(calls).toContainEqual(["ao_admin_revoke_access", { p_id: 3, p_reason: "" }]);
  await page.locator('[data-form="access-find"] input').fill("aru");
  await page.locator('[data-form="access-find"] button').click();
  await expect.poll(() => calls.filter(([n, a]) => n === "ao_admin_access_list" && a.p_email === "aru").length).toBe(1);
  await page.emulateMedia({ reducedMotion: "reduce" });   // .reveal (main.js) экраннан төменгі тақырыпты біртіндеп көрсетеді: axe өтпелі мөлдірлікті өлшемесін
  await page.addScriptTag({ content: AXE });
  const v = await page.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
    .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
  expect(v).toEqual([]);
  expect(errs).toEqual([]);
});

test("Super Admin: тіркелмеген email - түсінікті хабар; дерекқор жаңартылмаса - «жаңарту керек»", async ({ page, context }) => {
  await mock(context, "admin", { listMissing: true, grantError: { code: "P0002", message: "пайдаланушы жоқ" } });
  await page.goto("admin.html");
  await expect(page.locator("[data-access-list]")).toContainText("дерекқорды жаңарту керек");
  await page.locator('[data-form="access"] input[name="email"]').fill("ghost@x.kz");
  await page.locator('[data-form="access"] button[type="submit"]').click();
  await expect(page.locator("[data-gmsg]")).toHaveText("Бұл email-мен тіркелген адам жоқ: алдымен оқушы өзі тіркелуі керек");
});

test("мұғалімде «Жеке доступ» бөлімі жоқ; оқушы кабинетінде «Менің доступым» күйімен, доступ жоқ болса бөлім жасырын", async ({ browser }) => {
  const c1 = await browser.newContext();
  const calls = await mock(c1, "teacher");
  const p1 = await c1.newPage();
  await p1.goto("admin.html");
  await expect(p1.locator(".ao-top h1")).toHaveText("Мұғалім панелі");
  await expect(p1.locator(".ao-access")).toHaveCount(0);
  expect(calls.some(([n]) => n === "ao_admin_access_list")).toBe(false);
  await c1.close();
  const c2 = await browser.newContext();
  await mock(c2, "student", { myGrants: [
    { course: "academy", source: "purchase", status: "active", starts_at: iso(now - DAY), expires_at: iso(now + 29 * DAY), valid: true },
    { course: "en", source: "trial", status: "active", starts_at: iso(now - 9 * DAY), expires_at: iso(now - 2 * DAY), valid: false },
  ] });
  const p2 = await c2.newPage();
  await p2.goto("student.html");
  const li = p2.locator("[data-mygrants] li");
  await expect(li).toHaveCount(2);
  await expect(li.nth(0)).toContainText("AO17 CS Universe");
  await expect(li.nth(0)).toContainText("Сатып алу · мерзімі");
  await expect(li.nth(0).locator(".ao-badge")).toHaveText("Ашық");
  await expect(li.nth(1).locator(".ao-badge")).toHaveText("Мерзімі бітті");
  await c2.close();
  const c3 = await browser.newContext();
  await mock(c3, "student");
  const p3 = await c3.newPage();
  await p3.goto("student.html");
  await expect(p3.locator("[data-my]")).toBeVisible();
  await expect(p3.locator("[data-mygrants-card]")).toBeHidden();
  await c3.close();
});
