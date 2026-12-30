// Қолжетімділік құралдары: код оқушысы (assets/js/ao-a11y.js) және «Аа» панеліндегі жаңа баптаулар (main.js).
const { test, expect } = require("@playwright/test");
const { blockFonts, collectErrors, addAxe } = require("../support/helpers");

test("код оқушысы: пернетақтамен ашылады, жол-жолымен оқиды, Esc жабады", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.goto("accessibility.html");
  const launch = page.locator(".cr-launch");
  await expect(launch).toHaveCount(1);
  await expect(launch).toHaveText(/Бетте \d+ код блогы бар/);
  // «Мазмұнға өту» сілтемесінен кейінгі бірінші Tab тоқтауы
  await page.keyboard.press("Tab");
  await expect(page.locator(".skip-link")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(launch).toBeFocused();
  await page.keyboard.press("Enter");
  const open = page.locator(".cr-open").first();
  await expect(open).toBeFocused();
  await expect(open).toHaveText(/Кодты жол-жолымен оқу \(2 жол\)/);
  await page.keyboard.press("Enter");
  const bar = page.locator(".cr-bar");
  await expect(bar).toBeVisible();
  const say = bar.locator(".cr-say");
  await expect(say).toHaveText("1-жол, барлығы 2. for i in range ашу жақша 3 жабу жақша қос нүкте.");
  await page.keyboard.press("ArrowDown");
  await expect(say).toHaveText("2-жол, барлығы 2. шегініс 4 бос орын. ішке кірді. print ашу жақша тырнақша Сәлем тырнақша үтір i жабу жақша.");
  await page.keyboard.press("ArrowDown");   // соңғы жолда тұрады
  await expect(say).toContainText("2-жол");
  await page.keyboard.press("Home");
  await expect(say).toContainText("1-жол");
  // белгілерді сөзбен айтпау: код өз күйінде
  await bar.getByLabel("Белгілерді сөзбен айту").uncheck();
  await bar.getByRole("button", { name: "Қайталау" }).click();
  await expect(say).toHaveText("1-жол, барлығы 2. for i in range(3):.");
  await page.keyboard.press("Escape");
  await expect(bar).toHaveCount(0);
  await expect(open).toBeFocused();
  await expect(open).toHaveAttribute("aria-expanded", "false");
  // «Көшіру» батырмасы код оқушысының батырмасын көшірмейді
  expect(await page.locator("pre code").first().innerText()).not.toContain("Кодты жол-жолымен");
  expect(errs).toEqual([]);
});

test("баптаулар: жоғары контраст, оқуға жеңіл мәтін, айқын фокус, код батырмалары сақталады", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.goto("lectures/week-1.html");
  await page.locator(".prefs-open").first().click();
  const panel = page.locator(".prefs-panel");
  await expect(panel).toBeVisible();
  for (const name of ["Жоғары контраст", "Оқуға жеңіл мәтін", "Айқын фокус жиегі", "Код оқушысы батырмалары"]) {
    await panel.getByLabel(name).click();
    await expect(panel.getByLabel(name)).toBeChecked();   // панель қайта салынғанда да белгі тұрады
  }
  const html = page.locator("html");
  for (const cls of ["a11y-hc", "a11y-read", "a11y-focus", "a11y-cr"]) await expect(html).toHaveClass(new RegExp(cls));
  await expect(panel.getByRole("link", { name: "Қолжетімділік туралы" })).toHaveAttribute("href", /accessibility\.html$/);
  await page.reload();
  for (const cls of ["a11y-hc", "a11y-read", "a11y-focus", "a11y-cr"]) await expect(html).toHaveClass(new RegExp(cls));
  // код батырмалары бірден көрінеді, іске қосу батырмасы қажет емес
  await expect(page.locator(".cr-open").first()).toBeVisible();
  await expect(page.locator(".cr-launch")).toHaveCount(0);
  // жоғары контрастта фон ақ, мәтін қара
  const colors = await page.evaluate(() => { const s = getComputedStyle(document.body); return [s.backgroundColor, s.color]; });
  expect(colors).toEqual(["rgb(255, 255, 255)", "rgb(0, 0, 0)"]);
  // әдепкіге қайтару бәрін өшіреді
  await page.locator(".prefs-open").first().click();
  await page.locator(".prefs-panel .pp-reset").click();
  for (const cls of ["a11y-hc", "a11y-read", "a11y-focus", "a11y-cr"]) await expect(html).not.toHaveClass(new RegExp(cls));
  expect(errs).toEqual([]);
});

test("«Аа» панелі пернетақтамен: фокус ішке кіреді, өзгерістен кейін орнында қалады, Esc пен Tab шеті батырмаға қайтарады", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await page.goto("lectures/week-1.html");
  const btn = page.locator(".prefs-open"), panel = page.getByRole("dialog", { name: "Оқу баптаулары" });
  await expect(btn).toHaveAttribute("aria-expanded", "false");
  await btn.focus();
  await page.keyboard.press("Enter");
  await expect(btn).toHaveAttribute("aria-expanded", "true");
  await expect(panel.getByRole("button", { name: "A−" })).toBeFocused();
  await page.keyboard.press("Tab");
  const plus = panel.getByRole("button", { name: "A+" });
  await expect(plus).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(plus).toBeFocused();
  await expect(panel.getByRole("status")).toHaveText("18");
  const wide = panel.getByRole("group", { name: "Жол аралығы" }).getByRole("button", { name: "Кең" });
  await expect(wide).toHaveAttribute("aria-pressed", "false");
  await wide.focus();
  await page.keyboard.press("Enter");
  await expect(wide).toHaveAttribute("aria-pressed", "true");
  await expect(wide).toBeFocused();
  await expect(panel.locator('[data-lh][aria-pressed="true"]')).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(btn).toBeFocused();
  await expect(btn).toHaveAttribute("aria-expanded", "false");
  // соңғы элементтен Tab: панель жабылады, фокус шапкадағы келесі батырмаға өтеді
  await page.keyboard.press("Enter");
  await panel.getByRole("link", { name: "Қолжетімділік туралы" }).focus();
  await page.keyboard.press("Tab");
  await expect(panel).toBeHidden();
  await expect(page.locator(".theme-toggle")).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Shift+Tab");
  await expect(panel).toBeHidden();
  await expect(btn).toBeFocused();
  expect(errs).toEqual([]);
});

test("Tab-пен жүргенде фокустағы элемент төменгі мәзірдің астында қалмайды", async ({ browser }) => {
  const c = await browser.newContext({ viewport: { width: 390, height: 700 }, reducedMotion: "reduce" });
  await blockFonts(c);
  const p = await c.newPage();
  await p.goto("exam.html");
  await expect(p.locator(".bnav")).toBeVisible();
  const hidden = [];
  for (let i = 0; i < 60; i++) {
    await p.keyboard.press("Tab");
    const r = await p.evaluate(() => {
      const e = document.activeElement, bar = document.querySelector(".bnav");
      if (!e || e === document.body) return "end";
      const b = e.getBoundingClientRect();
      return !bar.contains(e) && b.top >= bar.getBoundingClientRect().top - 1 ? `${e.tagName} ${e.textContent.trim().slice(0, 30)} y=${Math.round(b.top)}` : "";
    });
    if (r === "end") break;
    if (r) hidden.push(r);
  }
  expect(hidden).toEqual([]);
  await c.close();
});

test("Shift+Tab-пен кері жүргенде фокустағы элемент сабақ пен формат жолағының астында қалмайды", async ({ browser }) => {
  test.slow();
  const c = await browser.newContext({ viewport: { width: 1366, height: 850 }, reducedMotion: "reduce" });
  await blockFonts(c);
  const p = await c.newPage();
  await p.goto("academy/agi/a01.html");
  await expect(p.locator(".lbar.has-fmt")).toBeVisible();
  await p.locator(".footer a").last().focus();
  const hidden = [], seen = new Set();
  for (let i = 0; i < 170; i++) {
    if (await p.evaluate(() => document.activeElement.tagName === "TEXTAREA")) await p.keyboard.press("Escape");   // код редакторынан шығу: Esc, сосын Tab
    await p.keyboard.press("Shift+Tab");
    const r = await p.evaluate(() => {
      const e = document.activeElement, b = e.getBoundingClientRect();
      return [".lbar", ".wg-nav"].map((q) => document.querySelector(q)).filter((n) => !n.contains(e)).map((n) => [n.className, n.getBoundingClientRect()])
        .filter(([, n]) => b.height && b.top >= n.top && b.bottom <= n.bottom && b.left < n.right && b.right > n.left).map(([k]) => `${e.tagName} «${e.textContent.trim().slice(0, 24)}» y=${Math.round(b.top)}: ${k}`)[0];
    });
    if (r) hidden.push(r);
    seen.add(await p.evaluate(() => document.activeElement.className.toString().split(" ")[0]));
  }
  expect(hidden).toEqual([]);
  expect(seen.has("skip-link"), "код редакторы фокусты артқа да жібереді: беттің басына жеттік").toBe(true);
  await c.close();
});

test("жабысқақ жолағы бар беттерде кері жүргенде фокустағы элементті жолақ жаппайды: пән тізімі, 3D зертхана, сөздік", async ({ browser }) => {
  test.slow();
  const c = await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: "reduce" });
  await blockFonts(c);
  const bad = [];
  await Promise.all([["math/index.html", ".mx-filter", 140], ["academy/3d/index.html", ".l3-secnav", 120], ["glossary.html", ".g-search", 60]].map(async ([u, q, n]) => {
    const p = await c.newPage();
    await p.goto(u);
    await expect(p.locator(q)).toBeVisible();
    await p.locator(".footer a").last().focus();
    for (let i = 0; i < n; i++) {
      await p.keyboard.press("Shift+Tab");
      const r = await p.evaluate((sel) => {
        const e = document.activeElement, bar = document.querySelector(sel), b = e.getBoundingClientRect(), s = bar.getBoundingClientRect();
        return b.height && !bar.contains(e) && b.top >= s.top - 1 && b.bottom <= s.bottom + 1 && b.left < s.right && b.right > s.left ? `${e.tagName} «${e.textContent.trim().slice(0, 24)}» y=${Math.round(b.top)}` : "";
      }, q);
      if (r) bad.push(`${u}: ${r}`);
    }
  }));
  expect(bad).toEqual([]);
  await c.close();
});

test("телефонда ішінде айналатын кесте, код пен сызба пернетақтамен де ашылады, тыңдау батырмасының аты жазуынан басталады", async ({ browser }) => {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  await blockFonts(c);
  const p = await c.newPage();
  for (const [u, box] of [["sql/lectures/week-3.html", ".content .sql-table"], ["debug.html", ".bh-code"], ["viz.html", ".bst-svg"], ["academy/ielts/pronunciation.html", ".pr-play"]]) {
    await p.goto(u);
    await expect(p.locator(box).first(), u).toBeVisible();
    await addAxe(p);
    const v = await p.evaluate(async () => (await axe.run("#main", { runOnly: { type: "rule", values: ["scrollable-region-focusable", "label-content-name-mismatch"] }, resultTypes: ["violations"] })).violations
      .map((x) => `${x.id}: ${x.nodes.map((n) => n.target.join(" ")).join(", ")}`));
    expect(v, u).toEqual([]);
  }
  await c.close();
});

test("бет қаңқасы: бір негізгі аймақ, аты бар мәзір, тақырып реті, батырма аты көрінетін мәтінмен бірдей", async ({ page }) => {
  await blockFonts(page.context());
  for (const u of ["exam.html", "platform.html", "lectures/week-1.html", "academy/agi/a01.html", "academy/s01/l02.html", "math/lectures/week-10.html", "academy/codeexam/index.html", "academy/ielts/lesson-writing-task1-change.html", "team.html"]) {
    await page.goto(u);
    await expect(page.getByRole("main"), u).toHaveCount(1);
    await expect(page.locator("#main"), u).toHaveRole("main");   // «Мазмұнға өту» сілтемесінің нысанасы
    await expect(page.getByRole("navigation", { name: "Негізгі мәзір" }), u).toHaveCount(1);
    await addAxe(page);
    const v = await page.evaluate(async () => (await axe.run(document, { runOnly: { type: "rule", values: ["landmark-one-main", "landmark-no-duplicate-main", "landmark-unique"] }, resultTypes: ["violations"] })).violations
      .map((x) => `${x.id}: ${x.nodes.map((n) => n.target.join(" ")).join(", ")}`));
    expect(v, u).toEqual([]);
    await expect(page.locator(".topbar .search-open"), u).toHaveAccessibleName("Іздеу");   // дауыспен басқарғанда көрінетін сөзбен табылады
    await expect(page.locator(".footer").getByRole("heading", { level: 2 }), u).toHaveCount(4);
  }
  // тар экранда сөз жасырылады, батырманың аты қалады
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator(".topbar .search-open")).toHaveAccessibleName("Іздеу");
});

test("Windows жоғары контраст режимі: өріс фокусы мен таңдалған батырма көрінеді", async ({ browser }) => {
  const c = await browser.newContext({ forcedColors: "active", reducedMotion: "reduce" });
  await blockFonts(c);
  const p = await c.newPage();
  await p.goto("glossary.html");
  const field = p.locator("#main input").first();
  await field.focus();
  await expect(field).toHaveCSS("outline-style", "solid");
  await expect(field).toHaveCSS("outline-width", "3px");
  await p.locator(".prefs-open").click();
  const bg = (sel) => p.locator(sel).first().evaluate((e) => getComputedStyle(e).backgroundColor);
  expect(await bg('.prefs-panel [data-lh][aria-pressed="true"]')).not.toBe(await bg('.prefs-panel [data-lh][aria-pressed="false"]'));
  await c.close();
});

for (const scheme of ["light", "dark"]) {
  test(`жоғары контраст режимінде axe бұзушылық таппайды (${scheme})`, async ({ browser }) => {
    test.setTimeout(240_000);
    const c = await browser.newContext({ colorScheme: scheme, reducedMotion: "reduce" });
    await blockFonts(c);
    await c.addInitScript(() => { try { localStorage.setItem("cs50kz:prefs", JSON.stringify({ hc: true, rd: true, fv: true, cr: true })); } catch (e) { /* about:blank */ } });
    const p = await c.newPage();
    const problems = [];
    for (const url of ["index.html", "lectures/week-1.html", "python/lectures/week-2.html", "accessibility.html", "academy/index.html"]) {
      await p.goto(url);
      await p.waitForTimeout(500);
      await addAxe(p);
      const v = await p.evaluate(async () =>
        (await axe.run(document, { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
          .filter((x) => x.impact === "serious" || x.impact === "critical")
          .map((x) => `${x.id} (${x.nodes.length}): ${x.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`));
      v.forEach((x) => problems.push(`${url}: ${x}`));
    }
    await c.close();
    expect(problems, problems.join("\n")).toEqual([]);
  });
}

// Сабақтың форматтары (assets/js/ao-wings.js): әрекеттен кейін фокус беттің басына түспейді, экранда өзгерген нәрсе үнсіз қалмайды
const lesson = async (page, u) => {
  await page.goto(u);
  await page.waitForFunction(() => window.AO17Wings);
};
const formatTab = (page, k) => page.locator(`.wg-nav [data-wing="${k}"]`).press("Enter");

test("сабақ-фильм пернетақтамен: ойнатқанда фокус тоқтату батырмасына көшеді, слайд режимінде сахна айтылады", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  await lesson(page, "academy/agi/a01.html");
  const film = page.locator(".wv"), big = film.getByRole("button", { name: /^Фильмді көру/ });   // аты көрінетін жазуымен бірдей: дауыспен басқаруға болады
  await big.press("Enter");
  await expect(film.locator(".wv-pp")).toBeFocused();
  await expect(film).toHaveAttribute("data-st", "play");
  const y = await page.evaluate(() => new Promise((ok) => { let was = -1, n = 0; const t = setInterval(() => { n = scrollY === was ? n + 1 : 0; was = scrollY; if (n > 4) { clearInterval(t); ok(was); } }, 60); }));   // бірқалыпты жылжу аяқталсын
  await page.keyboard.press("Space");
  await page.waitForTimeout(300);
  await expect(film).toHaveAttribute("data-st", "pause");
  expect(Math.abs((await page.evaluate(() => scrollY)) - y)).toBeLessThan(2);   // бос орын фильмді тоқтатады, бетті жылжытпайды
  const say = film.locator("[data-sr]");
  await expect(say).toHaveAttribute("aria-live", "polite");
  await expect(say).toHaveText("");
  await film.getByRole("button", { name: "Слайд режимі" }).press("Enter");
  await expect(say).toContainText(/^1-слайд, барлығы \d+\. /);
  await film.press("ArrowRight");
  await expect(say).toContainText(/^2-слайд, барлығы \d+\. /);
  await expect(film).toBeFocused();
  expect(errs).toEqual([]);
});

test("жағдаят, код зертханасы, тыңдау: фокус орнында қалады, екі ойнатқыштың батырмалары бөлек аталады", async ({ page }) => {
  await blockFonts(page.context());
  await lesson(page, "academy/agi/a01.html");
  await formatTab(page, "s");
  const box = page.locator("[data-case]"), again = box.getByRole("button", { name: "Басқаша шешіп көру" });
  for (let i = 0; i < 12 && !(await again.isVisible()); i++) {
    await box.locator(".wc-o button:not([disabled])").first().press("Enter");
    await expect(box.locator("[data-n]")).toBeFocused();
    await page.keyboard.press("Enter");
  }
  await again.press("Enter");
  await expect(box.locator(".wc-q")).toBeFocused();
  // карточка мен керуеннің батырмалары көрінетін сөзімен аталады
  await formatTab(page, "k");
  const card = page.locator("[data-flip]");
  await expect(card).toHaveAccessibleName(/Алдымен өзің айт, сосын аудар$/);
  await card.press("Enter");
  await expect(card).toBeFocused();
  await expect(card).toHaveAccessibleName((await card.locator(".wk-bk").innerText()).replace(/\s+/g, " ").trim());
  await formatTab(page, "g");
  await page.locator("[data-game=keruen]").press("Enter");
  await expect(page.getByRole("button", { name: "1-түйе, осында артылады" })).toBeVisible();
  await formatTab(page, "a");
  for (const name of ["Ойнату", "10 с артқа", "Аудионың орны"]) {
    const labels = await page.locator(`#wp-a [aria-label^="${name}"]`).evaluateAll((l) => l.map((e) => e.getAttribute("aria-label")));
    expect(labels.length, name).toBe(2);
    expect(new Set(labels).size, name).toBe(2);
  }
  await page.route("**/pyodide.js", () => {});   // орта жүктеліп жатқан сәт: батырма өшпейді, фокус жоғалмайды
  const run = page.locator("[data-lab] [data-run]");
  // редактор - пернетақта тұзағы емес: шығу жолы жазулы тұр әрі өріспен бірге оқылады
  const code = page.locator("[data-lab] textarea");
  await expect(code).toHaveAccessibleDescription(/Esc, сосын Tab - редактордан шығу/);
  await code.focus();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Tab");
  await expect(run).toBeFocused();
  await run.press("Enter");
  await expect(run).toHaveAttribute("aria-disabled", "true");
  await expect(run).toBeFocused();
});

test("слайдтағы болжау сұрағы мен жауаптан кейінгі батырма аласа телефонда да көрініп тұрады", async ({ browser }) => {
  const c = await browser.newContext({ viewport: { width: 360, height: 640 }, reducedMotion: "reduce" });
  await blockFonts(c);
  const p = await c.newPage();
  await lesson(p, "academy/design/d01.html");
  await p.locator("[data-sl]").press("Enter");
  const ask = p.locator("[data-ask]"), seg = p.locator(".wv-s");
  for (let i = 0; i < await seg.count() && !(await ask.isVisible()); i++) await seg.nth(i).press("Enter");
  await expect(ask.locator(".wv-aq")).toBeFocused();
  await expect(ask.locator(".wv-aq")).toBeInViewport({ ratio: 1 });
  await ask.locator("[data-aj]").first().press("Enter");
  await expect(ask.locator("[data-ago]")).toBeFocused();
  await expect(ask.locator("[data-ago]")).toBeInViewport({ ratio: 1 });
  await c.close();
});

test("«Оқуға жеңіл мәтін»: титрдің сөздері асты сызылмайды; бүлінген сақталған код зертхананы өшірмейді", async ({ page }) => {
  await blockFonts(page.context());
  await page.addInitScript(() => { try { localStorage.setItem("cs50kz:prefs", JSON.stringify({ rd: true })); localStorage.setItem("ao17:agi", JSON.stringify({ fmt: { c: { a01: 5 }, t: { a01: {} } } })); } catch (e) { /* about:blank */ } });
  await lesson(page, "academy/agi/a01.html");
  await expect(page.locator(".wv-cap i").first()).toHaveCSS("text-decoration-line", "none");
  await expect(page.locator("[data-lab] textarea")).toHaveValue(/def /);
  await expect(page.locator("[data-teach]")).toHaveValue("");
});

test("тақта режимі: ашылған жауапты экран оқу құралы да айтады", async ({ page }) => {
  await blockFonts(page.context());
  await lesson(page, "academy/agi/a01.html?taqta=1");
  const wt = page.locator(".wt"), next = wt.locator('[data-wta="next"]'), rv = wt.locator(".wt-rv:not([hidden])");
  await wt.locator('[data-wta="begin"]').press("Enter");
  await expect(next).toBeVisible();
  for (let i = 0; i < 40 && !(await rv.count()); i++) await next.press("Enter");
  await expect(rv).toHaveCount(1);
  await expect(wt.locator('[data-wtsr][aria-live="polite"]')).toHaveText((await rv.innerText()).replace(/\s+/g, " ").trim());
});

test("таңдалған формат пен уақыт батырмасы барлық академияда екі тақырыпта да оқылады (4,5:1)", async ({ browser }) => {
  test.setTimeout(240_000);
  const ACADEMIES = { agi: "a01", ailit: "a01", automation: "a01", business: "b01", career: "c01", design: "d01", finance: "f01", future: "f01", global: "g01", is: "i01", mobile: "m01", qa: "q01", quantum: "q01", research: "r01", robotics: "r01", se: "s01", stocks: "s01", trading: "t01", waves: "w01", world: "w01" };
  const bad = [];
  for (const colorScheme of ["light", "dark"]) {
    const c = await browser.newContext({ colorScheme, reducedMotion: "reduce" });
    await blockFonts(c);
    const p = await c.newPage();
    for (const [a, l] of Object.entries(ACADEMIES)) {
      await p.goto(`academy/${a}/${l}.html`, { waitUntil: "domcontentloaded" });
      await p.waitForFunction(() => window.AO17Wings);
      const r = await p.evaluate(() => {
        const lum = (s) => { const v = s.match(/[\d.]+/g).slice(0, 3).map((x) => { x /= 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
        const ratio = (e, prop, bg) => { const x = lum(getComputedStyle(e)[prop]), y = lum(getComputedStyle(bg).backgroundColor); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
        const q = (s) => document.querySelector(s), out = {};
        q("[data-path='1']").click();
        if (q("[data-wing=a]")) q("[data-wing=a]").click();
        const t = q(".wg-nav a[aria-current]"), b = q("[data-path='1']"), pp = q(".wa-pp");
        out.tab = ratio(t, "color", t); out.icon = ratio(t.querySelector(".wg-ic"), "stroke", t); out.time = ratio(b, "color", b);
        if (pp) out.play = ratio(pp.querySelector("svg"), "fill", pp);
        return out;
      });
      for (const [k, v] of Object.entries(r)) if (!(v >= 4.5)) bad.push(`${a} ${colorScheme} ${k}: ${v}`);
    }
    await c.close();
  }
  expect(bad, bad.join("\n")).toEqual([]);
});

test("«Аа» ең үлкен өлшемі форматтарға, емтихан мен карточкаға да жетеді, 360 px телефонда бет жылжымайды", async ({ browser }) => {
  test.setTimeout(120_000);
  const read = async (fs) => {
    const c = await browser.newContext({ viewport: { width: 360, height: 740 }, reducedMotion: "reduce" });
    await blockFonts(c);
    await c.addInitScript((v) => { try { localStorage.setItem("cs50kz:prefs", JSON.stringify({ fs: v })); } catch (e) { /* about:blank */ } }, fs);
    const p = await c.newPage(), out = {};
    const size = async (k, s) => { out[k] = await p.locator(s).first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize)); };
    const fits = async (k) => expect(await p.evaluate(() => document.documentElement.scrollWidth), `${k}, ${fs}`).toBeLessThanOrEqual(360);
    await lesson(p, "academy/agi/a01.html");
    await size("кесте", ".wg-tb td");
    await size("комикс", ".wg-cx .cx-b");
    await formatTab(p, "s");
    await size("жағдаят", "[data-case] .wc-q");
    await size("нұсқа", "[data-case] .wc-o button");
    await fits("жағдаят");
    await formatTab(p, "k");
    await size("карточка", ".wk-bk");
    await fits("карточка");
    // цикл сызбасы: ортадағы сөз түйіннің астында қалмайды
    expect(await p.evaluate(() => { const g = document.createRange(), o = document.querySelector(".wg-fig .wf-orb"); g.selectNodeContents(o.querySelector(".wf-mid")); const m = g.getBoundingClientRect(); return [...o.querySelectorAll("li")].map((e) => e.getBoundingClientRect()).filter((r) => r.left < m.right && r.right > m.left && r.top < m.bottom && r.bottom > m.top).length; }), `цикл, ${fs}`).toBe(0);
    await formatTab(p, "g");
    await p.locator("[data-game=asyq]").press("Enter");
    await size("ойын", ".ug-q p");
    await fits("ойын");
    // сөз ортасынан бөлінбейді: әр батырмадағы сол сөз нешеуінде бір жолда, нешеуінде екі жолда тұр
    const split = (s, w) => p.locator(s).evaluateAll((l, w) => l.flatMap((e) => [...e.childNodes].filter((t) => t.data && t.data.includes(w))).map((t) => { const g = document.createRange(), i = t.data.indexOf(w); g.setStart(t, i); g.setEnd(t, i + w.length); return g.getClientRects().length; }), w);
    await p.locator("[data-menu]").first().press("Enter");
    await p.locator("[data-game=baige]").press("Enter");
    await expect(p.locator(".ug-o button", { hasText: "Жалған" })).toBeVisible();
    expect(await split(".ug-o button span", "Жалған")).toEqual([1]);
    await p.goto("academy/agi/exam.html");
    await p.getByRole("button", { name: "Емтиханды бастау" }).click();
    await size("емтихан", ".wx-qt");
    await fits("емтихан");
    await p.locator("[data-fin]").first().click();
    await p.locator("dialog[open] button", { hasText: /аяқта/i }).first().click();
    await expect(p.locator(".wx-go a").first()).toBeVisible();
    expect([...new Set(await split(".wx-go a", "Карточкасы"))]).toEqual([1]);
    await fits("нәтиже");
    await p.goto("academy/agi/review.html");
    await p.locator("[data-new]").first().click();
    await size("қайталау", ".wx-def");
    await fits("қайталау");
    await c.close();
    return out;
  };
  const a = await read(17), b = await read(23);
  for (const k of Object.keys(a)) expect(b[k] / a[k], `${k}: ${a[k]} -> ${b[k]}`).toBeGreaterThan(1.25);
});

test("жүйенің жоғары контраст режимі: таңдалған формат, фильм сахнасы мен қадам нүктелері ажыратылады", async ({ browser }) => {
  const c = await browser.newContext({ forcedColors: "active", reducedMotion: "reduce" });
  await blockFonts(c);
  const p = await c.newPage();
  await lesson(p, "academy/agi/a01.html");
  const look = (s) => p.locator(s).first().evaluate((e) => { const x = getComputedStyle(e); return x.backgroundColor + x.backgroundImage + x.borderTopWidth; });
  await p.locator('.wv-s[data-i="2"]').press("Enter");
  expect(await look(".wv-s[aria-current]")).not.toBe(await look(".wv-s:not([aria-current])"));
  expect(await look('.wv-s[data-i="0"] i')).not.toBe("rgba(0, 0, 0, 0)none0px");
  expect(await look(".wg-nav a[aria-current]")).not.toBe(await look(".wg-nav a:not([aria-current]):not(.is-top)"));
  await formatTab(p, "s");
  expect(await look("[data-case] .wc-pr .on")).not.toBe(await look("[data-case] .wc-pr i:not(.on)"));
  await c.close();
});

// Академиялардың құралдары (assets/js/career.js assist()): 20 академияның құралы бір көмекті қолданады
const openTool = async (page, u) => {
  await page.goto(u);
  const t = page.locator(".mk-app[data-tool]").first();
  if (!(await t.isVisible())) await formatTab(page, "t");
  await expect(t).toBeVisible();
  return t;
};

test("құрал тізімін қайта сызғанда фокус жоғалмайды: жылжыған қадам, келесі жол, соңында «қосу»", async ({ page }) => {
  await blockFonts(page.context());
  const errs = collectErrors(page);
  let t = await openTool(page, "academy/automation/a02.html");
  const name = await t.locator("[data-mv]").filter({ hasText: "↓" }).first().evaluate((b) => b.closest("li,tr").textContent.replace(/^\s*\d+\D?/, "").trim().slice(0, 14));
  await t.locator("[data-mv]").filter({ hasText: "↓" }).first().press("Enter");
  const row = () => page.evaluate(() => { const a = document.activeElement, r = a.closest(".mk-app li, .mk-app tr"); return a.textContent.trim() + (r ? r.textContent.replace(/^\s*\d+\D?/, "").trim() : ""); });
  expect(await row()).toContain("↓" + name);
  await page.keyboard.press("Enter");   // сол қадам тағы бір орын төмен: Tab керек емес
  expect(await row()).toContain("↓" + name);
  t = await openTool(page, "academy/business/b07.html");
  const del = t.locator(".mk-x"), n = await del.count();
  await del.first().press("Enter");
  for (let i = 1; i < n; i++) { await expect(del.first()).toBeFocused(); await page.keyboard.press("Enter"); }
  await expect(t.getByRole("button", { name: "Мүмкіндік қосу" })).toBeFocused();
  expect(errs).toEqual([]);
});

test("құралдың нәтижесі әр таңбадан кейін түгел оқылмайды: жазып болған соң бір қысқа жол айтылады", async ({ page }) => {
  await blockFonts(page.context());
  const t = await openTool(page, "academy/trading/t01.html"), say = page.locator(".mk-app[data-tool] + [data-say]");
  await expect(say).toHaveAttribute("role", "status");
  await expect(t.locator('[aria-live="polite"]')).toHaveCount(0);
  await page.evaluate(() => { const s = document.querySelector("[data-say]"); window.said = []; new MutationObserver(() => window.said.push(s.textContent)).observe(s, { childList: true }); });
  const f = t.locator("input[inputmode=decimal], input[type=number]").first();
  await f.press("End");
  await f.pressSequentially("123", { delay: 60 });
  await expect(say).toContainText("Бір мәміленің күтімі");
  await page.waitForTimeout(900);
  const said = await page.evaluate(() => window.said);
  expect(said).toHaveLength(1);
  expect(said[0].length).toBeLessThan(225);
  // «Үйрету»: 60 қадамның тек соңы айтылады, қозғалыс азайтылса, нәтиже бірден шығады
  await page.emulateMedia({ reducedMotion: "reduce" });
  const g = await openTool(page, "academy/agi/a01.html");
  await g.locator("[data-run]").press("Enter");
  expect(await g.locator("[data-st]").textContent()).toMatch(/^60-қадам/);
  await expect(say).toHaveText(/^60-қадам: MSE .*баяу\.$/);
});

test("тар экранда сома мен пайыз ортасынан бөлінбейді", async ({ page }) => {
  await blockFonts(page.context());
  await page.setViewportSize({ width: 360, height: 780 });
  const bad = [];
  for (const u of ["trading/t11", "stocks/s05", "finance/f11", "business/b06"]) {
    const t = await openTool(page, `academy/${u}.html`);
    if (u === "business/b06") for (const [i, v] of ["3000000", "60000", "60", "1", "36000"].entries()) { const x = t.locator("input").nth(i); if (await x.count()) await x.fill(v); }
    bad.push(...await t.evaluate((r, u) => {
      const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT), out = [];
      for (let n; (n = w.nextNode());) for (const m of n.data.matchAll(/\d{1,3}(\s\d{3})+(\s[₸$%])?/g)) {
        if (n.parentElement.closest("pre,code,svg,option,textarea")) continue;
        const g = document.createRange(); g.setStart(n, m.index); g.setEnd(n, m.index + m[0].length);
        const y = [...g.getClientRects()].filter((q) => q.width > 1).map((q) => q.top);
        if (y.length && Math.max(...y) - Math.min(...y) > 5) out.push(`${u}: ${m[0]}`);
      }
      return out;
    }, u));
  }
  expect(bad).toEqual([]);
});

test("құралдардың түсі мен рөлі екі тақырыпта да axe-тен өтеді", async ({ page }) => {
  await blockFonts(page.context());
  const bad = [];
  for (const [u, theme] of [["ailit/a03", "dark"], ["automation/a04", "light"], ["waves/w02", "light"], ["business/b11", "light"], ["qa/q02", "dark"], ["se/s02", "light"]]) {
    const t = await openTool(page, `academy/${u}.html`);
    await page.evaluate((x) => { document.documentElement.dataset.theme = x; }, theme);
    if (u === "business/b11") for (const x of await t.locator("textarea").all()) await x.fill("Бірінші жол\nекінші жол\nүшінші жол");
    if (u === "qa/q02") await t.locator(".qa-seg").first().click();
    if (u === "waves/w02") await t.locator("[data-goal]").evaluate((e) => { e.textContent = "Мақсатқа жеттің ✓"; });
    await page.evaluate(() => Promise.race([Promise.all(document.getAnimations().filter((a) => a.playState === "running" && a.timeline === document.timeline && Number.isFinite(a.effect && a.effect.getComputedTiming().endTime)).map((a) => a.finished.catch(() => {}))), new Promise((r) => setTimeout(r, 3000))]));   // түс ауысып жатқанда емес, орныққанда өлшенеді
    await addAxe(page);
    const v = await page.evaluate(async () => (await window.axe.run(".mk-app", { resultTypes: ["violations"] })).violations.filter((x) => /serious|critical/.test(x.impact)).map((x) => `${x.id}: ${x.nodes[0].target}`));
    bad.push(...v.map((x) => `${u} ${theme} ${x}`));
  }
  expect(bad).toEqual([]);
});
