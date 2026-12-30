// © 2026 AO17 командасы. All Rights Reserved.
// «Ойын» форматы (assets/js/ao-wings-games.js): алты ойын, қатенің қайта келуі, қанат шегі, пернетақта, сақтау, қолжетімділік.
const { test, expect } = require("@playwright/test");
const { blockFonts, collectErrors, addAxe } = require("../support/helpers");

test.setTimeout(120000);

async function openGames(page, context, url = "academy/business/b01.html") {
  await blockFonts(context);
  const errs = collectErrors(page);
  await page.goto(url + "#wp-g");
  await expect(page.locator(".ug-card").first()).toBeVisible({ timeout: 20000 });
  return errs;
}
const data = (page) => page.evaluate(() => JSON.parse(document.getElementById("wg-data").textContent));
const fmt = (page) => page.evaluate(() => { const k = document.querySelector("[data-mk-key]").getAttribute("data-mk-key"); return (JSON.parse(localStorage.getItem(k) || "{}")).fmt || {}; });
// экрандағы сұраққа дұрыс (не әдейі қате) жауап нөмірі: 1..n
const num = (page, ok = true) => page.evaluate((good) => {
  const D = JSON.parse(document.getElementById("wg-data").textContent), q = document.querySelector(".ug [data-q] p").textContent, bs = [...document.querySelectorAll(".ug [data-j]")];
  const by = (a, i) => a.find((x) => x[i].trim() === q.trim()), t = by(D.terms, 2), f = by(D.facts, 0), s = by(D.sort.items, 0), z = by(D.quiz, 0);
  const a = t ? t[0] : f ? (f[1] ? "Дұрыс" : "Бұрыс") : s ? D.sort.bins[s[1]] : z[1][z[2]];
  return bs.findIndex((b) => ((b.querySelector(".ug-nm") || b.querySelector("span")).textContent.trim() === a) === good) + 1;
}, ok);
const answer = async (page, ok = true) => { await page.keyboard.press(String(await num(page, ok))); await expect(page.locator(".ug [data-nx]")).toBeVisible(); };
const next = async (page) => { await expect(page.locator(".ug [data-nx]")).toBeFocused(); await page.keyboard.press("Enter"); };
// раундтың қалғаны: сол беттің өз батырмаларымен, бірақ бір шақыруда (қозғалтқыштың жүрісі бірдей, тест жылдам)
async function rest(page) {
  await page.evaluate(() => {
    const D = JSON.parse(document.getElementById("wg-data").textContent), by = (a, i, q) => a.find((x) => x[i].trim() === q);
    for (let i = 0; i < 80 && !document.querySelector(".ug-end"); i++) {
      const q = document.querySelector(".ug [data-q] p").textContent.trim(), t = by(D.terms, 2, q), f = by(D.facts, 0, q), s = by(D.sort.items, 0, q), z = by(D.quiz, 0, q);
      const a = t ? t[0] : f ? (f[1] ? "Дұрыс" : "Бұрыс") : s ? D.sort.bins[s[1]] : z[1][z[2]];
      [...document.querySelectorAll(".ug [data-j]")].find((b) => (b.querySelector(".ug-nm") || b.querySelector("span")).textContent.trim() === a).click();
      document.querySelector(".ug [data-nx]").click();
    }
  });
  await expect(page.locator(".ug-end")).toBeVisible();
}

test("бастапқы экран: алты ойын, саны сабақтың дерегінен, ашқанда ештеңе жазылмайды", async ({ page, context }) => {
  const errs = await openGames(page, context), D = await data(page);
  await expect(page.locator(".ug-card b")).toHaveText(["Асық ату", "Бәйге", "Керуен", "Бес тас", "Қой қоралау", "Арқан тарту"]);
  await expect(page.locator('[data-game="asyq"] small')).toHaveText(`${D.terms.length} ұғым`);
  await expect(page.locator('[data-game="baige"] small')).toHaveText(`${D.facts.length} тұжырым`);
  await expect(page.locator('[data-game="keruen"] small')).toHaveText(`${D.order.s.length} қадам`);
  await expect(page.locator('[data-game="qoi"] small')).toHaveText(`${D.sort.items.length} қой`);
  await expect(page.locator('[data-tg="s"]')).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator('[data-tg="t"]')).toHaveAttribute("aria-pressed", "false");
  expect(await fmt(page)).toEqual({});
  expect(await page.evaluate(() => localStorage.getItem("ao17:games"))).toBeNull();
  expect(errs).toEqual([]);
});

test("асық ату: пернетақтамен; қате түсіндіріледі, осы раундта қайта келеді; қанат пен үздік нәтиже сақталады", async ({ page, context }) => {
  const errs = await openGames(page, context), D = await data(page);
  await page.locator('[data-game="asyq"]').focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".ug [data-q]")).toBeFocused();
  await expect(page.locator(".ug [data-j]")).toHaveCount(4);
  const first = await page.locator(".ug [data-q] p").textContent(), right = D.terms.find((t) => t[2] === first)[0];
  await answer(page, false);
  await expect(page.locator('.ug [data-r][role="status"]')).toContainText(`Дұрысы - «${right}»`);
  await expect(page.locator(".ug [data-r]")).toContainText("қайта келеді");
  await expect(page.locator(".ug .is-ok")).toContainText(right);
  await expect(page.locator(".ug [data-n]")).toHaveText(`Білгенің 0 / ${D.terms.length}`);
  await page.keyboard.press("2");                                  // жауаптан кейін қайта басу есепті өзгертпейді
  await expect(page.locator(".ug [data-n]")).toHaveText(`Білгенің 0 / ${D.terms.length}`);
  await next(page);
  for (let i = 0; i < 3; i++) { await expect(page.locator(".ug [data-q] p")).not.toHaveText(first); await answer(page); await next(page); }
  await expect(page.locator(".ug [data-q] p")).toHaveText(first);
  await expect(page.locator(".ug-ag")).toHaveText("Қайта келді");
  await rest(page);
  const n = D.terms.length, pct = Math.round((n - 1) / n * 100);
  await expect(page.locator(".ug-big b")).toHaveText(`${n - 1} / ${n}`);
  await expect(page.locator(".ug-sum")).toContainText(`${pct}%`);
  await expect(page.locator(".ug-sum")).toContainText("«Ойын» қанаты көтерілді");
  await expect(page.locator(".ug-bad li")).toHaveCount(1);
  await expect(page.locator(".ug-bad li b")).toHaveText(right);
  await expect(page.locator('.ug-bad a[href="#wp-k"]')).toBeVisible();
  const f = await fmt(page);
  expect(f.g.b01.asyq).toBe(pct);
  expect(f.w.b01.g).toBeGreaterThan(0);
  await page.locator('.ug-act [data-menu]').click();
  await expect(page.locator('[data-game="asyq"] em')).toHaveText(`үздік ${pct}%`);
  await expect(page.locator('[data-game="asyq"]')).toBeFocused();
  expect(errs).toEqual([]);
});

test("70%-дан төмен раунд қанатты көтермейді, қанша жетпегенін айтады", async ({ page, context }) => {
  await openGames(page, context);
  const D = await data(page), n = D.facts.length, miss = n - Math.ceil(n * 0.7) + 1;
  await page.locator('[data-game="baige"]').click();
  for (let i = 0; i < miss;) { const again = await page.locator(".ug-ag").count(); await answer(page, !!again); if (!again) i++; await next(page); }
  await rest(page);
  await expect(page.locator(".ug-big b")).toHaveText(`${n - miss} / ${n}`);
  await expect(page.locator(".ug-sum")).toContainText("тағы 1 дұрыс жауап жетпеді");
  await expect(page.locator(".ug-bad li")).toHaveCount(miss);
  for (const h of await page.locator(".ug-bad li a").evaluateAll((a) => a.map((x) => x.getAttribute("href")))) await expect(page.locator(h)).toHaveCount(1);
  const f = await fmt(page);
  expect((f.w || {}).b01 || {}).not.toHaveProperty("g");
  expect(f.g.b01.baige).toBe(Math.round((n - miss) / n * 100));     // нәтиже сақталады, қанат көтерілмейді
  await expect(page.locator('[data-wing="g"]')).not.toHaveClass(/is-on/);
});

test("бәйге: елес ат бірінші жарыста жоқ, екіншісінде өзіңнің үздік жүрісің", async ({ page, context }) => {
  await openGames(page, context);
  const D = await data(page), n = D.facts.length;
  await page.locator('[data-game="baige"]').click();
  await expect(page.locator(".ug-h")).toHaveCount(1);
  await answer(page, false); await next(page); await rest(page);
  await expect(page.locator(".ug-facts")).toContainText(`Мәреге ${n + 1} жүріспен жеттің`);
  expect((await fmt(page)).g.b01.baige_run).toBeGreaterThan(0);
  await page.locator('.ug-act [data-game="baige"]').click();
  await expect(page.locator("[data-gh]")).toHaveCount(1);
  const at = (s) => page.locator(s).evaluate((e) => +e.style.getPropertyValue("--p") || 0);
  await answer(page, true);
  expect(await at("[data-me]")).toBeCloseTo(1 / n, 5);             // бұл жолы алда: өткенде бірінші жауап қате болған
  expect(await at("[data-gh]")).toBe(0);
  await next(page); await rest(page);
  await expect(page.locator(".ug-facts")).toContainText("үздік жүрісіңнен 1 жүріс ерте");
});

test("керуен: ауысқан жүк қана түседі, себебі айтылады, қайта артылады", async ({ page, context }) => {
  const errs = await openGames(page, context), D = await data(page), S = D.order.s, n = S.length;
  await page.locator('[data-game="keruen"]').click();
  const put = async (t) => { const i = (await page.locator(".ug [data-on] span").allTextContents()).indexOf(t); await page.locator(".ug [data-on]").nth(i).press(String(i + 1)); };
  for (const t of S.slice(1).concat(S[0])) await put(t);           // бірінші қадам ең соңында
  await expect(page.locator(".ug [data-pile]")).toBeHidden();
  await page.locator('.ug [data-off]').last().press("Backspace");  // соңғысын қайта түсіруге болады
  await expect(page.locator(".ug [data-on]")).toHaveCount(1);
  await put(S[0]);
  await expect(page.locator(".ug [data-nx]")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator(".ug [data-r]")).toContainText(`${n - 1} / ${n}`);
  await expect(page.locator(".ug [data-r] li")).toHaveCount(1);
  await expect(page.locator(".ug [data-r] li")).toContainText(`${S[0]}: ең бірінші қадам.`);
  await expect(page.locator(".ug-car .is-ok")).toHaveCount(n - 1);
  await put(S[0]);
  await page.keyboard.press("Enter");
  await expect(page.locator(".ug-car .ug-lo")).toHaveText(S.map((x) => new RegExp("^" + x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))));
  await page.locator(".ug [data-nx]").click();
  await expect(page.locator(".ug-big b")).toHaveText(`${n - 1} / ${n}`);
  expect((await fmt(page)).g.b01.keruen).toBe(Math.round((n - 1) / n * 100));
  expect(errs).toEqual([]);
});

test("бес тас: ашық жұптау, бір артық анықтама, ағылшынша түрі", async ({ page, context }) => {
  const errs = await openGames(page, context), D = await data(page);
  await page.locator('[data-game="bestas"]').click();
  await expect(page.locator(".ug [data-def]")).toHaveCount(Math.min(6, D.terms.length));
  await expect(page.locator(".ug-stone")).toHaveCount(4);          // бесіншісі қолда
  const hand = () => page.locator(".ug-hand b").textContent();
  const def = async (ok) => { const i = D.terms.findIndex((t) => t[0] === "" || t[0] === ok); return `.ug [data-def="${i}"]`; };
  const held = await hand(), other = (await page.locator(".ug [data-def]:not([disabled])").evaluateAll((a) => a.map((x) => +x.dataset.def))).find((i) => D.terms[i][0] !== held);
  await page.locator(`.ug [data-def="${other}"]`).click();
  await expect(page.locator(".ug-defs .ug-note")).toContainText(`Бұл «${held}» емес`);
  expect(await hand()).not.toBe(held);
  const pick = page.locator(".ug-stone").first(), name = await pick.textContent();
  await pick.click();                                              // басқа тасты қолға алу
  expect(await hand()).toBe(name);
  while (await page.locator(".ug-hand:visible").count()) await page.locator(await def(await hand())).click();
  await expect(page.locator(".ug-defs .is-x em")).toContainText("Артығы:");
  await page.keyboard.press("Enter");
  await expect(page.locator(".ug-big b")).toHaveText("4 / 5");
  await page.locator('.ug-act [data-game="bestas"]').click();
  await page.locator('[data-md="en"]').click();
  await expect(page.locator('.ug-defs [lang="en"]')).toHaveCount(Math.min(6, D.terms.length));
  await page.locator(await def(await hand())).click();
  await expect(page.locator(".ug [data-n]")).toHaveText("Білгенің 1 / 5");
  expect(errs).toEqual([]);
});

test("қой қоралау мен арқан тарту: қой өз қорасына кіреді; топтар кезектеседі, арқан дұрыс жауапқа ғана жылжиды", async ({ page, context }) => {
  const errs = await openGames(page, context), D = await data(page);
  await page.locator('[data-game="qoi"]').click();
  await expect(page.locator(".ug [data-j]")).toHaveCount(D.sort.bins.length);
  await answer(page, true);
  await expect(page.locator(".ug-pen svg")).toHaveCount(1);
  await next(page); await answer(page, false);
  await expect(page.locator(".ug-pen svg")).toHaveCount(1);
  await next(page); await rest(page);
  await expect(page.locator(".ug-big b")).toHaveText(`${D.sort.items.length - 1} / ${D.sort.items.length}`);
  await page.locator(".ug-act [data-menu]").click();
  await page.locator('[data-game="arqan"]').click();
  const pull = () => page.locator("[data-rope]").evaluate((e) => +e.style.getPropertyValue("--d") || 0), team = () => page.locator(".ug-tm .on span").textContent();
  expect(await team()).toBe("Бүркіт");
  await answer(page, true); expect(await pull()).toBe(-1); await next(page);
  expect(await team()).toBe("Барыс");
  await answer(page, false); expect(await pull()).toBe(-1); await next(page);
  expect(await team()).toBe("Бүркіт");
  await rest(page);
  await expect(page.locator(".ug-facts")).toContainText("«Бүркіт» тобы тартып алды: 5 - 4");
  expect(errs).toEqual([]);
});

test("пернелер ойыннан шықпайды: бет айналмайды, фильм өзгермейді; ойын жабылса, сағат тоқтайды", async ({ page, context }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });            // айналу бірден бітеді: орны дәл өлшенеді
  await openGames(page, context);
  await page.evaluate(() => { window.__keys = 0; document.addEventListener("keydown", () => { window.__keys++; }); });
  await page.locator('[data-tg="t"]').click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("ao17:games")).t)).toBe(1);
  await page.locator('[data-game="baige"]').click();
  await expect(page.locator(".ug [data-q]")).toBeFocused();
  await expect.poll(() => page.evaluate(() => new Promise((ok) => { const y = scrollY; setTimeout(() => ok(scrollY === y), 400); })), { timeout: 15000 }).toBe(true);
  const y = await page.evaluate(() => scrollY), film = await page.evaluate(() => AO17Wings.film.__b ? document.querySelectorAll(".wv-s.on").length : 0);
  for (const k of ["ArrowDown", "ArrowDown", "ArrowRight", "ArrowUp", "9"]) await page.keyboard.press(k);
  await expect(page.locator('.ug [data-j]').nth(1)).toBeFocused();
  expect(await page.evaluate(() => [scrollY, window.__keys])).toEqual([y, 0]);
  expect(await page.evaluate(() => AO17Wings.film.__b ? document.querySelectorAll(".wv-s.on").length : 0)).toBe(film);
  await expect(page.locator("[data-clk]")).toHaveText(/0:0[1-9]/, { timeout: 8000 });
  await page.evaluate(() => AO17Wings.open("k", false));
  const t = await page.locator("[data-clk]").textContent();
  await page.waitForTimeout(2300);
  expect(await page.locator("[data-clk]").textContent()).toBe(t);
  await page.keyboard.press("1");                                  // жабық ойын пернені тыңдамайды
  await page.evaluate(() => AO17Wings.open("g", false));
  await expect(page.locator(".ug [data-nx]")).toBeHidden();        // раунд сол қалпында күтіп тұр
  await expect(page.locator("[data-clk]")).not.toHaveText(t, { timeout: 8000 });
});

test("сақтау бүлінсе де ойналады; қос басу келесі сұраққа жауап болып кетпейді; сұрақ жабысқақ жолақтың астында қалмайды", async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("ao17:games", "[1,");
    localStorage.setItem("ao17:business", JSON.stringify({ fmt: { w: "x", g: { b01: { asyq: "<img src=x onerror=window.__xss=1>", baige: 900, baige_run: "zz" } } } }));
  });
  const errs = await openGames(page, context), D = await data(page);
  await expect(page.locator(".ug-card em")).toHaveCount(0);
  await expect(page.locator(".ug-card img")).toHaveCount(0);
  expect(await page.evaluate(() => window.__xss)).toBeUndefined();
  await page.locator('[data-game="baige"]').click();
  await expect(page.locator(".ug-h")).toHaveCount(1);               // бүлінген ізден елес ат шықпайды
  const q = await page.locator(".ug [data-q] p").textContent(), f = D.facts.find((x) => x[0] === q);
  await answer(page, true);
  // жауаптың дұрыстығы мен тұжырымның дұрыс-бұрысы бөлек айтылады
  await expect(page.locator(".ug-note")).toContainText("Таптың. Тұжырым " + (f[1] ? "дұрыс." : "бұрыс."));
  // бет тым төмен жылжыған: келесі сұрақта есептегіш пен сұрақ жабысқақ жолақтан төмен тұрады
  await page.evaluate(() => { const b = document.querySelector(".ug [data-nx]").getBoundingClientRect(); scrollBy({ top: b.top - 300, behavior: "instant" }); });
  await page.locator(".ug [data-nx]").click();
  const y = await page.evaluate(() => [document.querySelector(".wg-nav").getBoundingClientRect().bottom, document.querySelector(".ug-m").getBoundingClientRect().top]);
  expect(y[1]).toBeGreaterThanOrEqual(y[0]);
  // бір жерді тез екі рет басу: бірінші басу жауап болады, екіншісі есепке алынбайды
  const two = await page.evaluate(() => {
    const hit = (n, x, y) => n.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1, clientX: x, clientY: y }));
    const n = () => document.querySelectorAll(".ug-m li:is(.ok, .late, .again)").length, a = document.querySelector(".ug [data-j]"), was = n();
    hit(a, 200, 400); const one = n();
    hit(document.querySelector(".ug [data-nx]"), 202, 401); const skipped = document.querySelector(".ug [data-nx]").hidden;
    hit(document.querySelector(".ug [data-nx]"), 200, 700); const moved = document.querySelector(".ug [data-nx]").hidden;
    hit(document.querySelector(".ug [data-j]"), 200, 700);
    return [one - was, skipped, moved, n() - one];
  });
  expect(two).toEqual([1, false, true, 0]);
  expect(errs).toEqual([]);
});

test("аласа экран (200% масштаб): келесі сұрақ жолақтың дәл астынан басталады; бос жерді басқан соң да пернелер жұмыс істейді; топ есебі экран оқитын құралға айтылады", async ({ page, context }) => {
  await page.setViewportSize({ width: 683, height: 384 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openGames(page, context);
  await page.locator('[data-game="arqan"]').click();
  await answer(page, true);
  await expect(page.locator(".ug [data-r] .sr-only")).toHaveText("Есеп: «Бүркіт» 1, «Барыс» 0.");
  await page.locator(".ug [data-nx]").click();
  const gap = () => page.evaluate(() => document.querySelector(".ug-tm").getBoundingClientRect().top - document.querySelector(".wg-nav").getBoundingClientRect().bottom);
  await expect.poll(gap).toBeGreaterThanOrEqual(0);
  expect(await gap()).toBeLessThan(24);
  await page.locator(".ug-tm p").first().click();
  await page.keyboard.press("1");
  await expect(page.locator(".ug [data-nx]")).toBeVisible();
});

test("толық экран API жоқ телефон: терезе бәрін жабады, Tab ішінде қалады, Escape жабады", async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => { Element.prototype.requestFullscreen = undefined; });
  await openGames(page, context);
  await page.locator('[data-game="arqan"]').click();
  await page.locator(".ug [data-full]").click();
  await expect(page.locator(".ug")).toHaveClass(/is-full/);
  const r = await page.locator(".ug").evaluate((e) => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.width, b.height, innerWidth, innerHeight, e.contains(document.elementFromPoint(innerWidth / 2, 30)), e.contains(document.elementFromPoint(innerWidth / 2, innerHeight - 20))]; });
  expect(r.slice(0, 2)).toEqual([0, 0]);
  expect(Math.abs(r[2] - r[4]) + Math.abs(r[3] - r[5])).toBeLessThan(2);
  expect(r.slice(6)).toEqual([true, true]);
  for (let i = 0; i < 10; i++) { await page.keyboard.press("Tab"); expect(await page.evaluate(() => !!document.activeElement.closest(".ug"))).toBe(true); }
  for (let i = 0; i < 10; i++) { await page.keyboard.press("Shift+Tab"); expect(await page.evaluate(() => !!document.activeElement.closest(".ug"))).toBe(true); }
  await page.keyboard.press("Escape");
  await expect(page.locator(".ug")).not.toHaveClass(/is-full/);
  expect(await page.evaluate(() => document.body.classList.contains("ug-lock"))).toBe(false);
});

for (const url of ["academy/business/b01.html", "academy/finance/f07.html", "academy/agi/a01.html"]) {
  test(`360 px, қозғалыс азайтылған: ${url}: алты ойын экранға сыяды, axe таза`, async ({ page, context }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const errs = await openGames(page, context, url);
    await addAxe(page);
    const check = async (at) => {
      const r = await page.evaluate(async () => {
        const ug = document.querySelector(".ug"), W = ug.getBoundingClientRect(), out = [];
        if (document.documentElement.scrollWidth > innerWidth + 1) out.push("бет асты " + document.documentElement.scrollWidth);
        ug.querySelectorAll("button, p, li, b, h4").forEach((e) => { if (e.closest(".ug-st, .ug-pic, .sr-only") || !e.getClientRects().length) return; const x = e.getBoundingClientRect(); if (x.right > W.right + 2 || x.left < W.left - 2) out.push("шықты: " + e.className + " " + e.textContent.slice(0, 30)); if (e.matches("button") && (x.height < 43.5 || x.width < 43.5)) out.push("кіші: " + e.textContent.slice(0, 30)); });
        const a = await axe.run(ug, { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] });
        a.violations.filter((v) => /serious|critical/.test(v.impact)).forEach((v) => out.push(v.id + " " + v.nodes[0].target.join(" ")));
        if (document.getAnimations().filter((x) => x.effect.target && x.effect.target.closest(".ug")).length) out.push("қозғалыс бар");
        return out;
      });
      expect(r, at).toEqual([]);
    };
    await check("мәзір");
    for (const g of await page.locator(".ug-card").evaluateAll((a) => a.map((x) => x.dataset.game))) {
      await page.locator(`.ug-card[data-game="${g}"]`).click();
      await check(g);
      if (await page.locator(".ug [data-j]").count()) await answer(page, false);
      else if (g === "bestas") await page.locator(".ug [data-def]").first().click();
      else { while (await page.locator(".ug [data-on]").count()) await page.locator(".ug [data-on]").first().click(); await page.locator(".ug [data-nx]").click(); }
      await check(g + ", жауаптан кейін");
      await page.locator(".ug-bar [data-menu]").click();
    }
    expect(errs).toEqual([]);
  });
}
