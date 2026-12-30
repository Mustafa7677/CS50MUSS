// © 2026 AO17 командасы. All Rights Reserved.
// «Тақта режимі» (assets/js/ao-wings-class.js): бүкіл сабақ бір проекторда. Жоспар, слайдтар, пернелер, қол санау, үй тапсырмасының QR-коды,
// соңғы партадан оқылатын көлем, 4:3 проектор мен телефон, бет өз қалпына қайтады, сынып туралы ештеңе сақталмайды.
const { test, expect } = require("@playwright/test");
const fs = require("fs"), path = require("path");
const { blockFonts, collectErrors } = require("../support/helpers");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const axe = (page) => page.evaluate(async () => (await window.axe.run(document.querySelector(".wt"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
  .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes[0].html.slice(0, 140)}`));
/** Мекенжаймен ашылуы: ao-wings.js ?taqta барда файлды өзі жүктейді, тест ештеңе қоспайды. */
async function openClass(page, url) {
  await page.goto(url);
  await expect(page.locator(".wt")).toBeVisible();
  expect(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches)).toBe(true);
}
const step = (page) => page.locator(".wt-rail [aria-current=step]");
test.beforeEach(async ({ context }) => { await blockFonts(context); });
// reducedMotion тек contextOptions арқылы беріледі: онсыз axe слайдты кіру анимациясының ортасында (мөлдір күйінде) өлшейді
test.use({ viewport: { width: 1366, height: 768 }, contextOptions: { reducedMotion: "reduce" } });

test("20 минуттық сабақ пернемен басынан соңына дейін: әр слайд сыяды, жазуы 28px-тен кіші емес, ештеңе сақталмайды", async ({ page }) => {
  test.setTimeout(120_000);
  const errs = collectErrors(page);
  await openClass(page, "academy/business/b01.html?taqta=20");
  const mins = (await page.locator(".wt-pb li:not(.is-off) b").allInnerTexts()).map((t) => parseInt(t, 10));
  expect(mins.reduce((a, b) => a + b, 0)).toBe(20);
  // main.js бірінші кірген күнді бет ашылған соң кідіріп жазады: соны күтіп, сосын ғана салыстырамыз
  await expect.poll(() => page.evaluate(() => localStorage.getItem("cs50kz:first"))).not.toBeNull();
  const before = await page.evaluate(() => JSON.stringify(localStorage));
  await page.keyboard.press("ArrowRight");
  const seen = new Set(), bad = [];
  for (let i = 0; i < 60 && await page.locator(".wt").count(); i++) {
    const r = await page.evaluate(() => {
      const m = document.querySelector(".wt-m"), h = m.querySelector(".wt-s"), k = document.querySelector(".wt-rail [aria-current]").textContent.trim(), out = [];
      if (m.scrollWidth > m.clientWidth + 1) out.push("ені асты");
      if (!h.matches(".is-game, .is-film, .is-tool") && m.scrollHeight > m.clientHeight + 2) out.push(`биіктігі асты: ${m.scrollHeight} > ${m.clientHeight}`);
      // Мазмұн мәтіні: көмекші батырма (+1), сілтеме мен фильмнің басқаруы есепке кірмейді
      if (!h.matches(".is-film, .is-game, .is-fig")) h.querySelectorAll("h2:not(.mk-sr), blockquote, .wt-opt, .wt-ld, .wt-say p, .wt-cap, .wt-cq, .wt-ch, .wt-rv, .wt-sum li, .wt-gl").forEach((e) => { const f = parseFloat(getComputedStyle(e).fontSize); if (e.getClientRects().length && f < 28) out.push(`${f}px: ${e.textContent.slice(0, 40)}`); });
      return { k, out };
    });
    seen.add(r.k.replace(/\s*\d+$/, ""));
    r.out.forEach((x) => bad.push(`${r.k}: ${x}`));
    // Ойынның ішінде көрсеткі ойынға тиесілі: слайдты PageDown ауыстырады
    await page.keyboard.press("PageDown");
  }
  expect(bad).toEqual([]);
  expect([...seen]).toEqual(["Кіріспе", "Фильм", "Жағдаят", "Топтық ойын", "Шығу сұрақтары", "Қорытынды"]);
  await expect(page.locator(".wt")).toHaveCount(0);
  expect(page.url()).not.toContain("taqta");
  // Фильм өз орнына қайтты, бет қайтадан белсенді
  await expect(page.locator("#wp-f .wv")).toHaveCount(1);
  expect(await page.evaluate(() => [...document.body.children].some((x) => x.inert))).toBe(false);
  expect(await page.evaluate(() => JSON.stringify(localStorage))).toBe(before);
  expect(errs).toEqual([]);
});

test("қол санау: жағдаятта ең көп дауыс алған нұсқа ашылады, шығу сұрағының қорытындысы сандармен шығады", async ({ page }) => {
  await openClass(page, "academy/business/b01.html?taqta=20");
  await page.locator('[data-wta="begin"]').click();
  await page.locator('.wt-rail [aria-label^="Жағдаят"]').click();
  await page.keyboard.press("PageDown");
  await expect(page.locator(".wt-h.is-q, .wt-h")).toBeVisible();
  const opt = page.locator(".wt-s .is-pick li"), txt = (await opt.nth(1).innerText()).replace(/\s+/g, " ");
  await page.keyboard.press("2"); await page.keyboard.press("2"); await page.keyboard.press("1");
  await page.keyboard.press("PageDown");
  await expect(page.locator(".wt-ch")).toBeVisible();
  expect(txt).toContain((await page.locator(".wt-ch").innerText()).replace(/\s+/g, " ").slice(0, 20));
  await expect(page.locator(".wt-cq")).not.toBeEmpty();
  await page.locator('.wt-rail [aria-label^="Шығу сұрақтары"]').click();
  for (let i = 0; i < 3; i++) {
    for (const k of ["1", "1", "1", "2"]) await page.keyboard.press(k);
    await expect(page.locator(".wt-rv")).toBeHidden();
    await page.keyboard.press("PageDown");
    await expect(page.locator(".wt-rv")).toBeVisible();       // алдымен себебі, сосын келесі сұрақ
    await expect(page.locator(".wt-s li.is-ok")).toHaveCount(1);
    await page.keyboard.press("PageDown");
  }
  const rows = page.locator(".wt-res li");
  await expect(rows).toHaveCount(3);
  for (const t of await rows.locator("em").allInnerTexts()) expect(t).toMatch(/^[0-4] \/ 4$/);
  await page.locator('.wt-rail [aria-label^="Қорытынды"]').click();
  await page.keyboard.press("PageDown"); await page.keyboard.press("PageDown");
  await expect(page.locator(".wt-qi svg")).toBeVisible();
});

test("сабақ бетіндегі батырма: файл басылғанда ғана жүктеледі, Esc фокусты батырмаға қайтарады; N ескертуді жасырады; Tab терезеден шықпайды; қайта ашқанда сол слайд", async ({ page }) => {
  const got = [];
  page.on("request", (r) => { if (/ao-wings-class\./.test(r.url())) got.push(r.url().split("/").pop()); });
  await page.goto("academy/finance/f07.html");
  const go = page.locator("#synyp [data-taqta]"), box = page.locator(".wt");
  await expect(go).toBeVisible();
  expect(got).toEqual([]);
  await go.click();
  await expect(box).toBeVisible();
  expect(got.length).toBeGreaterThan(0);
  expect(await page.locator(".wt [data-wtm][aria-pressed=true]").innerText()).toBe("45 минут");
  await page.keyboard.press("Escape");
  await expect(box).toHaveCount(0);
  await expect(go).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(box).toBeVisible();
  for (let i = 0; i < 25; i++) { await page.keyboard.press(i % 4 ? "Tab" : "Shift+Tab"); expect(await page.evaluate(() => !!document.activeElement.closest(".wt") || document.activeElement === document.body)).toBe(true); }
  await page.locator('[data-wta="begin"]').click();
  await page.keyboard.press("PageDown"); await page.keyboard.press("PageDown");
  await expect(step(page)).toContainText("Фильм");
  await page.keyboard.press("n");
  await expect(page.locator(".wt-note")).toBeHidden();
  await page.locator('[data-wta="close"]').click();
  await expect(go).toBeFocused();
  await go.click();
  await expect(step(page)).toContainText("Фильм");
  await expect(page.locator(".wt-note")).toBeHidden();
});

test("мекенжай: ?taqta=1 - 45 минут, ?taqta=20 - 20 минут; жапқанда мекенжай тазарады, бет орнында қалады", async ({ page }) => {
  for (const [q, m] of [["1", "45 минут"], ["20", "20 минут"]]) {
    await openClass(page, "academy/finance/f07.html?taqta=" + q);
    expect(await page.locator(".wt [data-wtm][aria-pressed=true]").innerText()).toBe(m);
    await page.keyboard.press("Escape");
    await expect(page.locator(".wt")).toHaveCount(0);
    expect(page.url()).toMatch(/f07\.html$/);
    await expect(page.locator("h1").first()).toBeVisible();
  }
});

test("академия түсімен жазылған мәтін барлық академияда екі тақырыпта да 4,5:1-ден кем емес", async ({ page }) => {
  await openClass(page, "academy/business/b01.html?taqta=20");
  const root = path.join(__dirname, "../.."), cols = new Set();
  for (const d of fs.readdirSync(path.join(root, "academy"))) {
    const f = path.join(root, "academy", d, "index.html");
    if (!fs.existsSync(f)) continue;
    const m = /--a:\s*(#[0-9a-f]{6});\s*--a2:\s*(#[0-9a-f]{6})/i.exec(fs.readFileSync(f, "utf8"));
    if (m) cols.add(m[1] + " " + m[2]);
  }
  expect(cols.size).toBeGreaterThan(12);
  const bad = await page.evaluate((cols) => {
    const box = document.querySelector(".wt"), probe = document.createElement("i"), out = [], cx = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
    box.append(probe);
    // Фон үстіне салынған түстің нақты пикселі: color-mix-ті браузердің өзі есептейді
    const px = (...cs) => { cx.clearRect(0, 0, 1, 1); cs.forEach((c) => { probe.style.color = c; cx.fillStyle = getComputedStyle(probe).color; cx.fillRect(0, 0, 1, 1); }); return cx.getImageData(0, 0, 1, 1).data; };
    const lum = (d) => [.2126, .7152, .0722].reduce((s, k, i) => { const v = d[i] / 255; return s + k * (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); }, 0);
    const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
    for (const th of ["light", "dark"]) {
      document.documentElement.dataset.theme = th;
      for (const c of cols) {
        const [a, a2] = c.split(" "); box.style.setProperty("--a", a); box.style.setProperty("--a2", a2);
        const ink = px("var(--in)");
        for (const [n, ...bg] of [["фон", "var(--bg)"], ["парақ", "var(--surface)"], ["рең", "var(--tint)"], ["дауыс жолағы", "var(--surface)", "color-mix(in srgb, var(--a2) 20%, transparent)"]]) { const r = ratio(ink, px(...bg)); if (r < 4.5) out.push(`${th} ${c} ${n}: ${r.toFixed(2)}`); }
      }
    }
    return out;
  }, [...cols]);
  expect(bad).toEqual([]);
});

for (const [w, h, theme] of [[1366, 768, "light"], [1024, 768, "dark"], [390, 844, "light"], [360, 740, "dark"]]) {
  test(`${w}x${h} ${theme}: көлденең жылжымайды, axe таза, батырмалары 44px`, async ({ page }) => {
    test.setTimeout(240_000);   // тоғыз қадамның әрқайсысында толық axe
    await page.setViewportSize({ width: w, height: h });
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
    await openClass(page, "academy/business/b01.html?taqta=45");
    await page.addScriptTag({ content: AXE });
    const look = async (at) => {
      expect(await axe(page), at).toEqual([]);
      expect(await page.evaluate(() => { const m = document.querySelector(".wt-m"); return [m.scrollWidth - m.clientWidth, document.documentElement.scrollWidth - innerWidth].every((x) => x <= 1); }), at).toBe(true);
      expect(await page.evaluate(() => [...document.querySelectorAll(".wt-ft button, .wt-top > button, .wt-n button, [data-wta=begin]")].filter((b) => b.getClientRects().length).map((b) => b.getBoundingClientRect()).filter((r) => r.height < 43.5 || r.width < 43.5).length), at).toBe(0);
    };
    await look("жоспар");
    await page.locator('[data-wta="begin"]').click();
    for (const s of await page.locator(".wt-rail button").evaluateAll((b) => b.map((x) => x.dataset.wts))) {
      await page.locator(`[data-wts="${s}"]`).evaluate((b) => b.click());
      if (await page.locator(".wt-s.is-game").count()) await expect(page.locator(".wt-game .ug [data-j]").first()).toBeVisible();
      await look(await step(page).innerText());
    }
    // Жауабы ашылғанда түсіндірмесі экранда көрінеді, кіші экранда да
    await page.locator('.wt-rail [aria-label^="Шығу сұрақтары"]').evaluate((b) => b.click());
    await page.keyboard.press("PageDown");
    await expect(page.locator(".wt-rv")).toBeInViewport({ ratio: .9 });
    expect(await axe(page), "жауабы ашылған сұрақ").toEqual([]);
  });
}

// Сызба түсіндірмесі шыққанда кішірейеді, бірақ қиылмайды; екі нұсқалы сұрақта санау батырмасы мәтіннің үстіне шықпайды
test("сызба екі күйде де толық көрінеді, проектор 16:9 және 4:3", async ({ page }) => {
  test.setTimeout(120_000);
  for (const [w, h] of [[1366, 768], [1024, 768]]) for (const u of ["finance/f07", "agi/a01", "agi/a03", "future/f06"]) {
    await page.setViewportSize({ width: w, height: h });
    await openClass(page, `academy/${u}.html?taqta=45`);
    await page.locator('[data-wta="begin"]').click();
    await page.keyboard.press("PageDown");
    const clash = await page.evaluate(() => [...document.querySelectorAll(".wt-o li")].some((li) => { const r = document.createRange(); r.selectNodeContents(li.querySelector(".wt-tx")); return r.getBoundingClientRect().right > li.querySelector(".wt-n").getBoundingClientRect().left; }));
    expect(clash, `${u} ${w}`).toBe(false);
    await page.locator('.wt-rail [aria-label^="Сызба"]').click();
    for (const at of ["алдымен", "түсіндірмесімен"]) {
      await expect.poll(() => page.evaluate(() => {
        const x = document.querySelector(".wt-box"), b = x.getBoundingClientRect(), out = [];
        x.querySelectorAll("svg, li, b, span, p").forEach((e) => { const r = e.getBoundingClientRect(); if (r.width && (r.top < b.top - 2 || r.bottom > b.bottom + 2 || r.left < b.left - 2 || r.right > b.right + 2)) out.push(e.tagName + " " + e.textContent.slice(0, 20)); });
        return out;
      }), { message: `${u} ${w}x${h} ${at}` }).toEqual([]);
      if (at === "алдымен") { await page.keyboard.press("PageDown"); await expect(page.locator(".wt-rv")).toBeVisible(); }
    }
    await page.locator('[data-wta="close"]').click();   // толық экраннан шықпай терезенің өлшемі өзгермейді
    await expect.poll(() => page.evaluate(() => !document.fullscreenElement)).toBe(true);
  }
});

test("артқа қайту мен соңы: браузердің «артқа» батырмасы режимді ғана жабады; бірінші слайдтан жоспарға оралады; аяқталған сабақ қайта ашылғанда жаңадан басталады", async ({ page }) => {
  await page.goto("academy/finance/f07.html");
  await page.locator("[data-taqta]").click();
  const box = page.locator(".wt");
  await expect(box).toBeVisible();
  expect(page.url()).toContain("taqta=1");
  await page.goBack();
  await expect(box).toHaveCount(0);
  expect(page.url()).toMatch(/f07\.html$/);
  await page.locator("[data-taqta]").click();
  await page.locator('[data-wta="begin"]').click();
  await page.locator('[data-wta="prev"]').click();
  await expect(page.locator(".wt.is-prep")).toBeVisible();
  await page.locator('[data-wtm="20"]').click();
  await page.locator('[data-wta="begin"]').click();
  await page.locator('.wt-rail [aria-label^="Шығу сұрақтары"]').click();
  // жауабы ашылған соң басылған сан пернесі қолды көбейтпейді
  await page.keyboard.press("1"); await page.keyboard.press("PageDown"); await page.keyboard.press("1"); await page.keyboard.press("1");
  expect((await page.locator(".wt-n input").evaluateAll((x) => x.map((i) => +i.value))).reduce((a, b) => a + b, 0)).toBe(1);
  await page.locator('.wt-rail [aria-label^="Қорытынды"]').click();
  for (let i = 0; i < 4 && await box.count(); i++) await page.locator('[data-wta="next"]').click();
  await expect(box).toHaveCount(0);
  await page.locator("[data-taqta]").click();
  await expect(page.locator(".wt.is-prep")).toBeVisible();
});

test("бос жерді басқан соң да пернелер жұмыс істейді; ұзын атау 4:3 проекторда қиылмайды; жатқан телефонда слайдқа орын қалады", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await openClass(page, "academy/agi/a01.html?taqta=20");
  await page.locator('[data-wta="begin"]').click();
  const over = () => page.locator(".wt-m").evaluate((m) => m.scrollHeight - m.clientHeight);
  await expect.poll(over).toBeLessThanOrEqual(1);
  expect(await page.locator(".wt-gl").evaluate((x) => parseFloat(getComputedStyle(x).fontSize))).toBeGreaterThanOrEqual(28);
  await page.locator(".wt-note").click();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(".wt-claim")).toBeVisible();
  await page.evaluate(() => document.activeElement.blur());
  await page.keyboard.press("ArrowRight");
  await expect(step(page)).toContainText("Фильм");
  await page.evaluate(() => document.fullscreenElement && document.exitFullscreen());
  await page.setViewportSize({ width: 740, height: 360 });
  await expect.poll(() => page.locator(".wt-m").evaluate((m) => m.clientHeight)).toBeGreaterThan(230);
});

test("пультпен фильм: бастау, сұрақтың жауабы, жалғастыру, сосын ғана келесі слайд; 1-3 нұсқаны таңдайды; артқа - сахна мен қайта қойылған сұрақ", async ({ page }) => {
  await openClass(page, "academy/business/b01.html?taqta=1");
  await page.locator('[data-wta="begin"]').click();
  await page.locator('.wt-rail [aria-label^="Фильм"]').click();
  const v = page.locator(".wt .wv"), key = (k) => page.keyboard.press(k), note = page.locator(".wt-note");
  // Дауысты күтпей, сұрақтың алдына апарамыз
  const toAsk = () => page.evaluate(() => { const f = window.AO17Wings.film, i = JSON.parse(document.getElementById("wg-data").textContent).film.ask[0]; f.go(i); f.seek(f.__b(i) - .3); });
  await expect(v).toHaveAttribute("data-st", "poster");
  await key("PageDown");
  await expect(v).toHaveAttribute("data-st", "play");
  await key("PageDown");                                             // ойнап тұрғанда бір рет басу фильмді тастап кетпейді
  await expect(note).toContainText("тағы бір рет");
  await expect(step(page)).toContainText("Фильм");
  await toAsk();
  await expect(v).toHaveAttribute("data-st", "ask");
  await expect(note).toContainText("1-3");
  expect(await page.locator(".wt .wv-ao button").first().evaluate((b) => getComputedStyle(b, "::before").content)).toContain("counter");   // нөмірі тақтада көрінеді
  await key("PageDown");                                             // жауабын ашу
  await expect(page.locator(".wt .wv-ask .ok")).toHaveCount(1);
  await expect(page.locator(".wt .wv-ask .no")).toHaveCount(0);
  await expect(page.locator(".wt .wv-af")).toContainText("Дұрыс жауабы осы.");
  await key("PageUp");                                               // сұрақтың алдындағы сахна қайта жүреді, сұрақ қайта қойылады
  await expect(v).toHaveAttribute("data-st", "play");
  await toAsk();
  await expect(v).toHaveAttribute("data-st", "ask");
  await key("2");
  await expect(page.locator(".wt .wv-ao button").nth(1)).toHaveClass(/ok|no/);
  await key("PageDown");                                             // жалғасады
  await expect(v).toHaveAttribute("data-st", "play");
  await page.evaluate(() => { const f = window.AO17Wings.film; f.seek(f.total - .1); });
  await expect(v).toHaveAttribute("data-st", "end");
  expect(await page.evaluate(() => /"f":\d/.test(localStorage.getItem("ao17:business") || ""))).toBe(false);   // сыныптың көргені оқушының үлгеріміне кірмейді
  await key("PageDown");
  await expect(step(page)).toContainText("Комикс");
  await key("PageUp");
  await expect(step(page)).toContainText("Фильм");
  await expect(note).toContainText("Фильм бітті");                   // қайтып келгенде де ескерту фильмнің күйіне сай
  await key("PageUp");                                               // біткен фильмнен артқа - алдыңғы слайд
  await expect(step(page)).toContainText("Кіріспе");
});

test("бет жаңарса, сабақ сол жерінен жалғасады; пульттің F5, «.» мен B түймелері; сілтемемен жаңадан ашқанда - жаңа сынып", async ({ page }) => {
  await openClass(page, "academy/business/b01.html?taqta=1");
  await page.keyboard.press("F5");                                   // «көрсетуді бастау»
  await expect(page.locator(".wt.is-prep")).toHaveCount(0);
  await page.locator('.wt-rail [aria-label^="Шығу сұрақтары"]').click();
  for (const k of ["1", "1", "3"]) await page.keyboard.press(k);
  const votes = () => page.locator(".wt-n input").evaluateAll((x) => x.map((i) => +i.value)), before = await votes(), full = () => page.evaluate(() => !!document.fullscreenElement);
  await page.evaluate(() => document.fullscreenElement && document.exitFullscreen());
  await expect.poll(full).toBe(false);
  await page.evaluate(() => { window.__same = 1; });
  await page.keyboard.press("F5");
  await expect.poll(full).toBe(true);
  expect(await page.evaluate(() => window.__same)).toBe(1);          // бет жаңарған жоқ
  const h = await page.locator(".wt-h").innerText(), dark = page.locator(".wt-dark");
  for (const [on, off] of [["b", "b"], [".", "PageDown"], ["b", "Tab"], ["b", "Escape"]]) {
    await page.keyboard.press(on);
    await expect(dark).toBeVisible();
    await page.keyboard.press(off);
    await expect(dark).toHaveCount(0);
    expect(await page.locator(".wt-h").innerText()).toBe(h);
  }
  await page.keyboard.press("PageDown");                             // жауабы ашық күйінде жаңарады
  await page.reload();
  await expect(step(page)).toContainText("Шығу сұрақтары");
  await expect(page.locator(".wt-rv")).toBeVisible();
  expect(await votes()).toEqual(before);
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => /taqta/.test(k)))).toEqual([]);
  // жоспарға қайтып, қайта бастаса - жаңа сынып: алдыңғысының қолы қалмайды
  await page.locator(".wt-rail button").first().click();
  await page.keyboard.press("PageUp");
  await expect(page.locator(".wt.is-prep")).toBeVisible();
  await page.locator('[data-wta="begin"]').click();
  await page.locator('.wt-rail [aria-label^="Шығу сұрақтары"]').click();
  await expect(page.locator(".wt-rv")).toBeHidden();
  expect((await votes()).every((v) => v === 0)).toBe(true);
  // бүлінген күй режимнің ашылуына кедергі болмайды
  await page.evaluate(() => addEventListener("pagehide", () => sessionStorage.setItem("ao17:taqta:" + location.pathname, JSON.stringify({ ms: Date.now(), at: 2, votes: null }))));
  await page.reload();
  await expect(page.locator(".wt.is-prep")).toBeVisible();
  await page.goto("academy/business/index.html");
  await page.goto("academy/business/b01.html?taqta=1");
  await expect(page.locator(".wt.is-prep")).toBeVisible();
});

test("сабақ басталған соң интернет үзілсе де ойын өз түрімен ашылады; ойынның жазуы экранмен бірге өседі; үлгінің жағдаяты слайдта", async ({ page, context }) => {
  test.setTimeout(90_000);
  const lost = [], going = new Set(), art = (r) => /img\/wings\//.test(r.url());
  let taken = 0, last = 0;
  page.on("request", (r) => { if (art(r)) { going.add(r); last = Date.now(); } });
  page.on("requestfinished", (r) => { if (going.delete(r)) taken++; });
  page.on("requestfailed", (r) => { if (art(r)) { going.delete(r); lost.push(r.url().split("/").pop()); } });
  await openClass(page, "academy/business/b01.html?taqta=1");
  // суреттер алынып болғанша күтеміз: «networkidle» бет ашылғанда-ақ, тақта режимі сурет сұрамай тұрып өтіп кетуі мүмкін
  await expect.poll(() => taken > 0 && !going.size && Date.now() - last > 800, { timeout: 30_000 }).toBe(true);
  const cdp = await context.newCDPSession(page);
  for (let i = 0; i < 3; i++) await cdp.send("HeapProfiler.collectGarbage");   // ұзақ сабақта браузер жадын тазалайды: алдын ала алынған суреттер бәрібір қалуы керек
  await context.setOffline(true);
  await page.locator('[data-wta="begin"]').click();
  await page.locator('.wt-rail [aria-label^="Фильм"]').click();
  for (let i = 0, n = await page.locator(".wt .wv-s").count(); i < n; i++) { await page.evaluate((x) => window.AO17Wings.film.go(x), i); await page.waitForTimeout(60); }
  expect(lost).toEqual([]);                                          // фильмнің кейіпкерлері мен көріністері алдын ала алынған
  const note = page.locator(".wt-note"), jump = (t) => page.locator(`.wt-rail [aria-label^="${t}"]`).click();
  await jump("Жағдаят");
  await page.keyboard.press("PageDown");
  await expect(note).toContainText("Топтар бір жарым минут");       // 10 минут, 4 шешім
  await jump("Үлгі");
  await expect(page.locator(".wt-ld")).toBeVisible();
  await jump("Топтық ойын");
  await expect(page.locator(".wt-game .ug [data-j]").first()).toBeVisible();
  expect(await page.evaluate(() => getComputedStyle(document.querySelector(".wt-game .ug-tm")).display)).not.toBe("block");
  await page.evaluate(() => document.fullscreenElement && document.exitFullscreen());
  const share = [];
  for (const [w, h] of [[1280, 720], [1920, 1080]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(400);
    const [px, over] = await page.evaluate(() => { const g = document.querySelector(".wt-game .ug"), m = document.querySelector(".wt-m"); return [parseFloat(getComputedStyle(g.querySelector(".ug-q p")).fontSize) * +getComputedStyle(g).zoom, m.scrollHeight - m.clientHeight]; });
    expect(over).toBeLessThanOrEqual(1);
    share.push(px / h);
  }
  for (const x of share) expect(x).toBeGreaterThan(.034);
});
