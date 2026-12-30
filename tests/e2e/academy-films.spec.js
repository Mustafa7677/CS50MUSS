// © 2026 AO17 командасы. All Rights Reserved.
// Академия фильмдері (film/code/, film/math/, film/en/, film/cs/, film/ielts/, film/sat/ және tools/film_kit.py жинайтын 30 фильм): ортақ қозғалтқыш, финалдағы академияға кіру, телефон композициясы,
// қозғалыс азайту, академия бетінен фильмге сілтеме.
const { test, expect } = require("@playwright/test");
const { blockFonts, collectErrors } = require("../support/helpers");

// соңғы 12 фильм (tools/academy/film_more.py): жазуларының телефондағы өлшемі мен шеті де тексеріледі
const MORE = ["ailit", "session", "world", "agi", "robotics", "quantum", "future", "trading", "stocks", "waves", "se", "is"];
const FILMS = [
  { dir: "code", page: "programming.html", go: "../../programming.html", fin: "#c4" },
  { dir: "math", page: "math/index.html", go: "../../math/", fin: "#m4" },
  { dir: "en", page: "en/index.html", go: "../../en/", fin: "#e4" },
  { dir: "cs", page: "academy/index.html", go: "../../academy/index.html", fin: "#u4" },
  { dir: "ielts", page: "academy/ielts/index.html", go: "../../academy/ielts/index.html", fin: "#i4" },
  { dir: "sat", page: "academy/sat/index.html", go: "../../academy/sat/index.html", fin: "#t4" },
  // фильмі деректі жинақпен жиналатын 30 академия (tools/film_kit.py): бәрінің финалы #f4
  ...["ai", "software", "security", "data", "cloud", "gamedev", "engineering", "career", "business", "global", "design", "research", "finance",
    "automation", "mobile", "qa", "examlab", "codeexam", ...MORE].map((d) => ({ dir: d, page: `academy/${d}/index.html`, go: `../../academy/${d}/index.html`, fin: "#f4" })),
];
const T = (page) => page.evaluate(() => window.AO17Film.t);

for (const f of FILMS) {
  test(`${f.dir}: өзі жүреді, перне келесі тарауға апарады, финалда академияға кіру`, async ({ page }) => {
    await blockFonts(page.context());
    const errs = collectErrors(page);
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto(`film/${f.dir}/index.html`);
    await page.waitForFunction(() => window.AO17Film);
    await expect.poll(() => T(page), { timeout: 15000 }).toBeGreaterThan(.4);   // бір кадр ең көбі 0,05 с қосады: баяу машинада ұзағырақ күтеміз
    const n = await page.evaluate(() => window.AO17Film.scenes.length);
    expect(n).toBe(5);
    const end = await page.evaluate(() => window.AO17Film.END);
    expect(end).toBeGreaterThan(25);
    expect(end).toBeLessThan(45);
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => T(page)).toBeGreaterThan(5);
    await page.click("#skip");
    await expect.poll(() => T(page)).toBeGreaterThan(end - 10);
    await expect(page.locator(`${f.fin} .cta a.go`)).toHaveAttribute("href", f.go);
    await expect(page.locator(`${f.fin} .cta a.go`)).toBeVisible();
    // әр сахнада дерек көзі не «көркем кадр» белгісі бар
    const src = await page.locator("#stage .sc").evaluateAll((s) => s.map((n) => n.dataset.src));
    src.forEach((v) => expect(v && v.length).toBeGreaterThan(3));
    expect(errs).toEqual([]);
  });

  test(`${f.dir}: телефон - тігінен, финал экранға сыяды, батырмалар ≥44px`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    await blockFonts(ctx);
    const page = await ctx.newPage();
    await page.goto(`film/${f.dir}/index.html`);
    await page.waitForFunction(() => window.AO17Film);
    await expect(page.locator("html")).toHaveClass(/portrait/);
    await page.evaluate(() => window.AO17Film.seek(window.AO17Film.END - .01));
    await page.waitForTimeout(300);
    const r = await page.evaluate((fin) => {
      const b = [...document.querySelectorAll(`${fin} .cta a`)].map((a) => a.getBoundingClientRect());
      return { over: document.documentElement.scrollWidth - innerWidth, left: Math.min(...b.map((x) => x.left)), right: Math.max(...b.map((x) => x.right)), bottom: Math.max(...b.map((x) => x.bottom)), minH: Math.min(...b.map((x) => x.height)), h: innerHeight };
    }, f.fin);
    expect(r.over).toBe(0);
    expect(r.left).toBeGreaterThanOrEqual(0);
    expect(r.right).toBeLessThanOrEqual(390);
    expect(r.bottom).toBeLessThan(r.h - 120);   // төменгі басқару жолағының үстінде
    expect(r.minH).toBeGreaterThanOrEqual(44);
    await ctx.close();
  });

  test(`${f.dir}: академия бетінде фильмге сілтеме бар`, async ({ page }) => {
    await blockFonts(page.context());
    await page.goto(f.page);
    const a = page.locator("a.ac-film");
    await expect(a).toHaveCount(1);
    await a.click();
    await page.waitForFunction(() => window.AO17Film);
    expect(page.url()).toContain(`/film/${f.dir}/`);
  });
}

test("35 академияның бәрінің өз фильмі бар (тізім «Платформа туралы» бетінен)", async ({ page }) => {
  await blockFonts(page.context());
  await page.goto("platform.html");
  const pages = (await page.locator("#academies a.ac-card").evaluateAll((a) => a.map((n) => n.getAttribute("href")))).map((h) => h.replace(/\/$/, "/index.html"));
  expect(pages).toHaveLength(35);
  const own = FILMS.filter((f) => f.dir !== "examlab");   // Exam Lab академия емес, емтихан зертханасы, бірақ оның да фильмі бар
  expect(own.map((f) => f.page).sort()).toEqual([...pages].sort());
});

for (const d of MORE) test(`${d}: 360 px телефонда әр сахнаның жазуы экранға сыяды, 12 px-тен ірі, бірін-бірі баспайды`, async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, hasTouch: true, isMobile: true, reducedMotion: "reduce" });
  await blockFonts(ctx);
  const page = await ctx.newPage();
  await page.goto(`film/${d}/index.html`);
  await page.waitForFunction(() => window.AO17Film);
  await page.evaluate(() => document.fonts.ready);
  for (let k = 0; k < 4; k++) {
    await page.evaluate((i) => { const F = window.AO17Film; F.seek(F.CH[i] + .82 * (F.CH[i + 1] - F.CH[i])); }, k);
    await page.waitForTimeout(150);
    const bad = await page.evaluate((i) => {
      const out = [], T = [...document.querySelectorAll("#stage .sc")][i].querySelectorAll("svg text"), seen = [];
      for (const n of T) {
        let o = 1;
        for (let e = n; e && e.id !== "stage"; e = e.parentElement) o *= +getComputedStyle(e).opacity;
        if (o < .3 || !n.textContent.trim()) continue;
        const r = n.getBoundingClientRect(), px = parseFloat(getComputedStyle(n).fontSize) * n.getScreenCTM().a, s = n.textContent.trim();
        if (px < 12) out.push(`ұсақ ${px.toFixed(1)}: ${s}`);
        if (r.left < 0 || r.right > innerWidth) out.push(`шеттен шықты: ${s}`);
        for (const q of seen) if (Math.min(r.right, q.r.right) - Math.max(r.left, q.r.left) > 4 && Math.min(r.bottom, q.r.bottom) - Math.max(r.top, q.r.top) > .45 * Math.min(r.height, q.r.height)) out.push(`басып тұр: ${s} / ${q.s}`);
        seen.push({ r, s });
      }
      return out;
    }, k);
    expect(bad, `${k}-сахна`).toEqual([]);
  }
  // «500 000» жолдың соңында екіге бөлінбейді: мыңдықтың бос орны үзілмейді
  const split = await page.locator(".txt .lead, .txt h2, .fin .lead").evaluateAll((a) => a.map((n) => n.textContent).filter((t) => /\d \d{3}(?!\d)/.test(t)));
  expect(split).toEqual([]);
  await ctx.close();
});

for (const d of MORE) test(`${d}: көлденең телефон мен 200% масштаб - мәтін «Өткізу» мен шкаланың арасына сыяды, сызбаны баспайды`, async ({ browser }) => {
  for (const [width, height] of [[844, 390], [683, 384]]) {
    const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce" });
    await blockFonts(ctx);
    const page = await ctx.newPage();
    await page.goto(`film/${d}/index.html`);
    await page.waitForFunction(() => window.AO17Film);
    await page.evaluate(() => document.fonts.ready);
    for (let k = 0; k < 5; k++) {
      await page.evaluate((i) => { const F = window.AO17Film, C = F.CH.concat([F.END]); F.seek(C[i] + .8 * (C[i + 1] - C[i])); }, k);
      await page.waitForTimeout(150);
      const bad = await page.evaluate((i) => {
        const out = [], sc = [...document.querySelectorAll("#stage .sc")][i], box = (e) => e.getBoundingClientRect();
        const hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3;
        const txt = [...sc.querySelectorAll(".txt > *, .hd > *")].map((e) => { const g = document.createRange(); g.selectNodeContents(e); return { r: g.getBoundingClientRect(), s: e.textContent.trim().slice(0, 30) }; });
        const skip = document.querySelector("#skip"), bar = box(document.querySelector("#ui .bar")), art = [...sc.querySelectorAll(".art text")].map(box).filter((r) => r.width);
        if (!txt.length) out.push("мәтін жоқ");
        for (const { r, s } of txt) {
          if (r.top < 0 || r.bottom > bar.top || r.left < 0 || r.right > innerWidth) out.push(`экраннан шықты: ${s}`);
          if (hit(r, box(document.querySelector(".brand"))) || (!skip.hidden && hit(r, box(skip)))) out.push(`батырманың астында: ${s}`);
          if (art.some((a) => hit(a, r))) out.push(`сызбаның үстінде: ${s}`);
        }
        return out;
      }, k);
      expect(bad, `${width}x${height}, ${k}-сахна`).toEqual([]);
    }
    await ctx.close();
  }
});

test("JavaScript жоқ болса: фильмнің бүкіл мәтіні мен академияға сілтеме бетте тұрады", async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  await blockFonts(ctx);
  const page = await ctx.newPage();
  for (const f of FILMS) {
    await page.goto(`film/${f.dir}/index.html`);
    await expect(page.locator(`${f.fin} .cta a.go`), f.dir).toBeVisible();
    await expect(page.locator(`${f.fin} .cta a.go`), f.dir).toHaveAttribute("href", f.go);
    await expect(page.locator("#ui"), f.dir).toBeHidden();        // істемейтін батырма көрінбейді
    await expect(page.locator("#skip"), f.dir).toBeHidden();
    if (f.fin !== "#f4") continue;                                // алғашқы алты фильмде тек финал көрінеді
    for (let k = 0; k < 4; k++) {
      await expect(page.locator(`#f${k} h2`), `${f.dir}, ${k}-сахна`).toBeVisible();
      await expect(page.locator(`#f${k} .lead`), `${f.dir}, ${k}-сахна`).toBeVisible();
    }
  }
  await page.locator("#f4 .cta a.go").click();                    // бетті айналдырып, сілтемені басуға болады
  await expect(page).toHaveURL(/academy\/is\/index\.html$/);
  await ctx.close();
});

test("трейдинг пен акция фильмдері: ақша шартты екені мен тәуекел ашық айтылады", async ({ page }) => {
  await blockFonts(page.context());
  for (const [d, words] of [["trading", ["Нақты ақша мен нақты сауда жоқ", "қаржылық кеңес емес", "жоғалтуға болады"]], ["stocks", ["нақты ақша керек емес", "қаржылық кеңес емес", "түсуі мүмкін"]]]) {
    await page.goto(`film/${d}/index.html`);
    const s = (await page.locator("#stage").textContent()).replace(/\s+/g, " ");
    for (const w of words) expect(s, d).toContain(w);
  }
});

test("қозғалыс азайтылса: академия фильмі өзі жүрмейді, камера қозғалмайды", async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  await blockFonts(ctx);
  const page = await ctx.newPage();
  await page.goto("film/math/index.html");
  await page.waitForFunction(() => window.AO17Film);
  await expect(page.locator("html")).toHaveClass(/still/);
  await page.waitForTimeout(1000);
  expect(await T(page)).toBe(0);
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => T(page)).toBeGreaterThan(5);
  expect(await page.locator("#m1 .cam").evaluate((n) => getComputedStyle(n).transform)).toBe("none");
  await ctx.close();
});

test("«Әріптен кодқа»: Ә әрпінің коды мен байттары дұрыс", async ({ page }) => {
  await blockFonts(page.context());
  await page.goto("film/code/index.html");
  await expect(page.locator("#c1 .u")).toHaveText("Ә = U+04D8");
  const cp = "Ә".codePointAt(0);
  expect(cp).toBe(0x04D8);
  expect(await page.locator("#c1 .d").textContent()).toContain(String(cp));
  const bytes = [...new TextEncoder().encode("Ә")].map((b) => b.toString(2).padStart(8, "0")).join(" ");
  await expect(page.locator("#c1 .bits")).toHaveAttribute("aria-label", bytes);
  expect((await page.locator("#c1 .bits").textContent()).replace(/\s/g, "")).toBe(bytes.replace(/ /g, ""));
});

test("бүкіл жол: «Шақыру» → академия бірден ашылады; прологы сілтемемен, біткен соң академияға қайтады", async ({ page }) => {
  test.setTimeout(90000);
  await blockFonts(page.context());
  await page.addInitScript(() => Object.defineProperty(navigator, "webdriver", { get: () => false }));
  await page.goto("film/?intro=1");   // басты бет фильмге мәжбүрлеп апармайды: «Шақыру» фильмі сілтемемен ашылады
  await page.waitForFunction(() => window.AO17Film);
  await page.evaluate(() => window.AO17Film.seek(window.AO17Film.END - .01));
  await page.click("#s8 .w-math");
  await page.waitForURL(/\/math\/(index\.html)?$/, { waitUntil: "domcontentloaded" });                     // академия беті де фильмге мәжбүрлеп апармайды
  await page.waitForTimeout(600);
  expect(page.url()).not.toContain("film/");
  await expect(page.locator("a.ac-film")).toHaveAttribute("href", "../film/math/");
  await page.goto("film/math/?intro=1");                                 // пролог күйі: өзі ойнайды, соңында академия өзі ашылады
  await page.waitForFunction(() => window.AO17Film);
  await expect.poll(() => page.evaluate(() => window.AO17Film.t)).toBeGreaterThan(.3);
  await page.evaluate(() => window.AO17Film.seek(window.AO17Film.END - .2));
  await page.waitForURL(/\/math\/(index\.html)?$/, { timeout: 15000, waitUntil: "domcontentloaded" });   // ауысудың өзі тексеріледі, суреттердің жүктелуі емес
  await page.waitForTimeout(400);
  expect(page.url()).not.toContain("film/");
});

test("академия прологы: «Өткізу» бірден академияға; финалда әрекет етсе - өзі ауыспайды", async ({ page }) => {
  await blockFonts(page.context());
  await page.goto("film/code/index.html?intro=1");
  await page.waitForFunction(() => window.AO17Film);
  await page.click("#skip");
  await page.waitForURL(/programming\.html$/);
  await page.goto("film/en/index.html?intro=1");
  await page.waitForFunction(() => window.AO17Film);
  await page.evaluate(() => window.AO17Film.seek(window.AO17Film.END - .2));
  await expect(page.locator("html")).toHaveClass(/auto/, { timeout: 5000 });
  await page.mouse.click(30, 300);                                       // адам әрекет етті - таңдау соның қолында
  await expect(page.locator("html")).not.toHaveClass(/auto/);
  await page.waitForTimeout(4500);
  expect(page.url()).toContain("film/en/");
});
