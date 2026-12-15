// © 2026 AO17 командасы. All Rights Reserved.
// AO17 2.0, оқушы кабинеті (student.html, assets/js/ao-ui.js renderStudent, assets/js/ao-student.js):
// келесі қадам (ең шұғыл тапсырма + «Жалғастыру»), жиынтық, хабарламалар, 14 күндік күнтізбе, нәтижелер мен сертификат,
// бөлімдер мәзірі, бос кабинет, мобильді экран. Supabase толық моктелген: нақты дерекқорға сұраныс жоқ.
const { test, expect } = require("@playwright/test");
const { blockFonts, collectErrors, addAxe } = require("../support/helpers");
const DAY = 86400000;
const iso = (ms) => new Date(ms).toISOString();
const now = Date.now();

async function mockStudent(context, over = {}) {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const user = { id: "u-student", aud: "authenticated", role: "authenticated", email: "student@example.com", app_metadata: {}, user_metadata: {}, created_at: "2026-01-01T00:00:00Z" };
  const session = { access_token: `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: user.id, exp, role: "authenticated", aud: "authenticated" })}.sig`,
    token_type: "bearer", expires_in: 3600, expires_at: exp, refresh_token: "r", user };
  const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
  await context.addInitScript((s) => localStorage.setItem("ao17:auth", s), JSON.stringify(session));
  await context.route(/fuzkjjfpknnpauykzfip\.supabase\.co\/(.*)$/, async (route) => {
    const req = route.request(), u = new URL(req.url()), p = u.pathname;
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
    const json = (body, status = 200) => route.fulfill({ status, contentType: "application/json", headers: CORS, body: body == null ? "" : JSON.stringify(body) });
    if (p.endsWith("/rest/v1/ao_profiles")) return json([{ id: user.id, email: user.email, display_name: "Ару", role: "student", must_change_password: false }]);
    if (p.endsWith("/rest/v1/ao_progress")) return json([]);
    const rpc = (p.match(/\/rest\/v1\/rpc\/([a-z_]+)$/) || [])[1];
    if (rpc === "ao_my_classes") return json(over.classes || []);
    if (rpc === "ao_my_access") return json([]);
    if (rpc === "ao_my_assignments") return json(over.assignments || []);
    if (rpc) return json([]);
    if (p.includes("/auth/v1/token")) return json(session);
    if (p.includes("/auth/v1/")) return json(user);
    return json({ message: "тестте күтілмеген сұраныс: " + p }, 404);
  });
}

async function axeClean(page) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  // #сілтемеден кейін жоғарғы блоктар жабысқақ мәзір астында қалады: axe оларды мәзір түсімен өлшеп қате береді.
  // Сондықтан бетті басына бірден қайтарып, айналу тоқтағанша күтеміз.
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await page.evaluate(() => new Promise((done) => {
    let last = -1, same = 0; const t0 = performance.now();
    const tick = () => { same = scrollY === last ? same + 1 : 0; last = scrollY; if (same >= 5 || performance.now() - t0 > 3000) done(); else requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }));
  // жылжығанда блоктар біртіндеп көрінеді (.reveal): ауысу біткенше күтеміз, әйтпесе axe жартылай мөлдір мәтінді өлшейді
  await page.evaluate(() => Promise.race([Promise.all(document.getAnimations().filter((a) => Number.isFinite(a.effect && a.effect.getComputedTiming().endTime)).map((a) => a.finished.catch(() => {}))), new Promise((r) => setTimeout(r, 3000))]));
  await addAxe(page);
  return page.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
    .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => {
      // түс қатесінде өлшенген түстер мен үстіндегі элемент жазылады: кездейсоқ құлауды талдау үшін
      const n = x.nodes[0], d = (n.any[0] || {}).data || {};
      const el = document.querySelector(n.target[0]), r = el && el.getBoundingClientRect();
      const top = r && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      const info = x.id === "color-contrast" ? ` [fg ${d.fgColor} bg ${d.bgColor} ${d.contrastRatio}; ${n.any[0] && n.any[0].message}; y=${r && Math.round(r.top)} top=${top && (top.tagName + "." + top.className)}]` : "";
      return `${x.id}: ${x.nodes.length} (${n.html.slice(0, 140)})${info}`;
    }));
}

const CLASS = [{ class_id: "c1", title: "7А сынып", joined_at: "2026-09-01T08:00:00Z" }];
const ASSIGNMENTS = [
  { id: 1, class_id: "c1", class_title: "7А сынып", kind: "test", target: "w2", title: "2-апта сынағы", due_at: iso(now - DAY), created_at: iso(now - 9 * DAY) },
  { id: 2, class_id: "c1", class_title: "7А сынып", kind: "acad", target: "career/c02", title: "Түйіндеме", due_at: iso(now + DAY), created_at: iso(now - 5 * DAY) },
  { id: 3, class_id: "c1", class_title: "7А сынып", kind: "acad", target: "design/d01", title: "Дизайн негіздері", due_at: iso(now + 6 * DAY), created_at: iso(now - 3600e3) },
  { id: 4, class_id: "c1", class_title: "7А сынып", kind: "test", target: "w1", title: "1-апта сынағы", due_at: iso(now - 3 * DAY), created_at: iso(now - 12 * DAY) },
];

test("оқушы кабинеті: келесі қадам, жиынтық, хабарламалар, күнтізбе, нәтижелер мен сертификат; axe таза", async ({ page, context }) => {
  await blockFonts(context);
  const errs = collectErrors(page);
  await context.addInitScript(([now, DAY]) => {
    if (sessionStorage.getItem("t:seeded")) return;
    sessionStorage.setItem("t:seeded", "1");
    localStorage.setItem("ao17cs:exam", JSON.stringify({ w1: { best: 75, bestAt: now - 4 * DAY }, final: { best: 82, bestAt: now - DAY } }));
    localStorage.setItem("ao17:career", JSON.stringify({ lessons: { c01: { quiz: true, t: now - 3 * DAY } } }));
    localStorage.setItem("ao17:finance", JSON.stringify({ lessons: { f02: { ck: [1] } } }));
    localStorage.setItem("ao17:stu-seen", String(now - 2 * DAY));
  }, [now, DAY]);
  await mockStudent(context, { classes: CLASS, assignments: ASSIGNMENTS });
  await page.goto("student.html");
  // жиынтық: 3 ашық (w2 мерзімі өтті, career/c02, design/d01), 1 мерзімі өткен; 1 сабақ аяқталды, 2 академия басталды
  const tiles = page.locator(".stu-tile b");
  await expect(tiles).toHaveText(["3", "1", "1", "2"]);
  await expect(page.locator(".stu-tile.bad")).toHaveCount(1);
  // келесі қадам: мерзімі өткен тапсырма бірінші, содан басталған сабақты жалғастыру
  const steps = page.locator(".stu-step");
  await expect(steps).toHaveCount(2);
  await expect(steps.nth(0)).toContainText("Мерзімі өткен тапсырма");
  await expect(steps.nth(0)).toContainText("2-апта сынағы");
  await expect(steps.nth(0).locator("a")).toHaveAttribute("href", /academy\/exam\.html\?w=2$/);
  await expect(steps.nth(1)).toContainText("Басталған сабақ");
  await expect(steps.nth(1).locator("a")).toHaveText("Жалғастыру");
  await expect(steps.nth(1).locator("a")).toHaveAttribute("href", /academy\/finance\/f02\.html$/);
  // хабарламалар: мерзімі өтті, 48 сағатта бітеді, соңғы кіргеннен кейін берілген жаңа тапсырма
  const notes = page.locator("[data-notes] li");
  await expect(notes).toHaveCount(3);
  await expect(notes.nth(0)).toContainText("Мерзімі өтті");
  await expect(notes.nth(1)).toContainText("Мерзімі жақында бітеді");
  await expect(notes.nth(2)).toContainText("Жаңа тапсырма");
  await expect(notes.nth(2)).toContainText("Дизайн негіздері");
  // күнтізбе: 14 күн, бүгін белгіленген, екі күнде мерзім бар
  await expect(page.locator(".stu-day")).toHaveCount(14);
  await expect(page.locator(".stu-day.today")).toHaveCount(1);
  await expect(page.locator(".stu-day.has")).toHaveCount(2);
  // тапсырмалар тізімі бұрынғыдай: сервердің реті, күйі
  await expect(page.locator(".ao-assign-row")).toHaveCount(4);
  await expect(page.locator(".ao-assign-row").nth(3).locator(".ao-badge")).toHaveText("Орындады · 75%");
  // академиялар: прогресс жолағы және академия бетіне сілтеме
  await expect(page.locator(".ao-myacad li")).toHaveCount(2);
  await expect(page.locator(".ao-myacad progress").first()).toHaveAttribute("max", /\d+/);
  await expect(page.locator(".ao-myacad li a").first()).toHaveAttribute("href", /academy\/career\/index\.html$/);
  // нәтижелер: сертификат (қорытынды 82%), сынақтар ретімен
  await expect(page.locator(".stu-cert a")).toHaveAttribute("href", /academy\/certificate\.html$/);
  await expect(page.locator("#stu-res .stu-exams").first().locator("li")).toHaveCount(2);
  await expect(page.locator("#stu-res")).toContainText("1-апта сынағы");
  await expect(page.locator("#stu-res")).toContainText("Қорытынды емтихан");
  // соңғы кіру уақыты жаңарды: келесі жолы бұл тапсырма «жаңа» болмайды
  expect(Number(await page.evaluate(() => localStorage.getItem("ao17:stu-seen")))).toBeGreaterThan(now - 60000);
  await page.reload();
  await expect(page.locator(".stu-step")).toHaveCount(2);
  await expect(page.locator("[data-notes] li")).toHaveCount(2);
  // бөлімдер мәзірі: бір басумен бөлімге жетеді
  await page.locator(".stu-nav a", { hasText: "Нәтижелер" }).click();
  await expect(page).toHaveURL(/#stu-res$/);
  await expect(page.locator("#stu-res")).toBeInViewport();
  expect(await axeClean(page)).toEqual([]);
  expect(errs).toEqual([]);
});

test("оқушы кабинеті: бос кабинет - қайдан бастау керегін көрсетеді, хабарлама мен күнтізбе жоқ", async ({ page, context }) => {
  await blockFonts(context);
  const errs = collectErrors(page);
  await mockStudent(context);
  await page.goto("student.html");
  await expect(page.locator(".stu-step")).toHaveCount(1);
  await expect(page.locator(".stu-step")).toContainText("класқа қосылыңыз");
  await expect(page.locator(".stu-step a")).toHaveAttribute("href", /academies\.html$/);
  await expect(page.locator(".stu-tile b")).toHaveText(["0", "0", "0", "0"]);
  await expect(page.locator("[data-notes-card]")).toBeHidden();
  await expect(page.locator(".stu-cal")).toHaveCount(0);
  await expect(page.locator("[data-assign]")).toHaveText("Әзірге тапсырма жоқ.");
  await expect(page.locator("[data-results] a")).toHaveAttribute("href", /academy\/exam\.html$/);
  await expect(page.locator("[data-myacad] a")).toHaveAttribute("href", /academies\.html$/);
  expect(await axeClean(page)).toEqual([]);
  expect(errs).toEqual([]);
});

test("оқушы кабинеті: телефонда көлденең айналдыру жоқ, жиынтық екі бағанда, төменгі мәзір бар", async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await blockFonts(context);
  const errs = collectErrors(page);
  await mockStudent(context, { classes: CLASS, assignments: ASSIGNMENTS });
  await page.goto("student.html");
  await expect(page.locator(".stu-day")).toHaveCount(14);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  const boxes = await page.locator(".stu-tile").evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
  expect(boxes[0]).toBe(boxes[1]);
  expect(boxes[2]).toBeGreaterThan(boxes[0]);
  await expect(page.locator("nav.bnav")).toBeVisible();
  await expect(page.locator(".stu-nav")).toBeVisible();
  expect(errs).toEqual([]);
});
