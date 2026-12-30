const { test, expect } = require("@playwright/test");
const fs = require("fs");
const { blockFonts, collectErrors } = require("../support/helpers");
const RICH = require("../support/rich-progress");

const BAD = `'"><img src=x onerror="(window.__x=window.__x||[]).push(1)">`;   // бөтен код арқылы келетін скрипт
const codeOf = (o) => "KZP1.j" + Buffer.from(JSON.stringify(o)).toString("base64url");
const put = (page, d) => page.evaluate((o) => Object.entries(o).forEach(([k, v]) => localStorage.setItem(k, v)), d);
const dump = (page) => page.evaluate(() => JSON.stringify(Object.entries(localStorage)));
/** Беттің ешбір жерінде уланған сурет те, орындалған скрипт те жоқ. */
const clean = async (page, urls) => {
  for (const u of urls) {
    await page.goto(u);
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => [window.__x ? "СКРИПТ ОРЫНДАЛДЫ" : "", document.querySelectorAll('img[src="x"]').length, document.querySelectorAll("[onerror]").length]), u).toEqual(["", 0, 0]);
  }
};

test("профиль: код арқылы басқа құрылғыға көшіру және біріктіру, мұғалімде бір жол", async ({ browser }) => {
  const mk = async (opts) => { const c = await browser.newContext(opts); await blockFonts(c); const p = await c.newPage(); p.errs = collectErrors(p); return p; };
  const A = await mk({ viewport: { width: 1280, height: 900 } });
  await A.goto("index.html");
  await A.evaluate(() => {
    localStorage.setItem("cs50kz:progress", JSON.stringify({ read: { "week-0": 1, "week-1": 1 }, quiz: { "week-1": { best: 3, total: 7 } }, name: "Аружан" }));
    localStorage.setItem("cs50kz:exam", JSON.stringify({ best: 83, tries: [{ p: 83, d: "5.10.2026", s: 900 }] }));
  });
  await A.goto("profile.html");
  const idA = (await A.locator(".pf-id").innerText()).trim();
  await A.click(".pf-make");
  await expect(A.locator(".pf-code")).toHaveText(/^KZP1\./);
  const code = (await A.locator(".pf-code").innerText()).trim();

  const B = await mk({ viewport: { width: 390, height: 844 }, colorScheme: "dark" });
  await B.goto("index.html");
  await B.evaluate(() => localStorage.setItem("cs50kz:progress", JSON.stringify({ read: { "week-3": 1 }, quiz: { "week-1": { best: 5, total: 7 } } })));
  await B.goto("profile.html#import=" + code);
  await expect(B.locator(".pf-result.ok")).toBeVisible();
  // Прогресс бірден біріктірілді, ал ID бөлек сұралады: әдепкісі - «Жоқ», екінші құрылғы өзіңдікі болса - «Иә»
  await expect(B.locator(".pf-ask")).toContainText(idA);
  await expect(B.locator(".pf-no")).toBeFocused();
  expect(await B.evaluate(() => CS50KZ.profile().id)).not.toBe(idA);
  await B.click(".pf-yes");
  await expect(B.locator(".pf-ask")).toBeHidden();
  await expect(B.locator(".pf-id")).toHaveText(idA);
  const st = await B.evaluate(() => ({ id: CS50KZ.profile().id, p: JSON.parse(localStorage.getItem("cs50kz:progress")), e: JSON.parse(localStorage.getItem("cs50kz:exam")) }));
  expect(st.id).toBe(idA);
  expect(Object.keys(st.p.read).sort()).toEqual(["week-0", "week-1", "week-3"]);
  expect(st.p.quiz["week-1"].best).toBe(5); // ең жақсысы сақталады
  expect(st.e.best).toBe(83);

  await B.fill(".pf-in", "KZP1.zbroken!!"); await B.click(".pf-import");
  await expect(B.locator(".pf-result.bad")).toContainText("бүлінген");

  // Мұғалім: екі құрылғыдан келген код → бір жол (ID бойынша)
  const codeOf = (p) => p.evaluate(async () => { const b = document.createElement("button"); b.className = "share-progress"; document.body.appendChild(b); b.click(); await new Promise((r) => setTimeout(r, 500)); return document.querySelector(".share-code code").textContent; });
  await A.goto("index.html"); await B.goto("index.html");
  const [cA, cB] = [await codeOf(A), await codeOf(B)];
  const T = await mk({ viewport: { width: 1280, height: 900 } });
  await T.goto("teacher.html");
  await T.fill(".t-input", cA + " " + cB); await T.click(".t-add");
  await expect(T.locator(".teacher tbody tr")).toHaveCount(1);
  await expect(T.locator(".teacher tbody")).toContainText(idA);
  for (const p of [A, B, T]) expect(p.errs).toEqual([]);
});

test("белсенділік күнтізбесі: тест күнді белгілейді, серия саналады, синхрондағанда біріктіріледі", async ({ page }) => {
  const errs = collectErrors(page);
  await blockFonts(page.context());
  await page.goto("index.html");
  // Кеше мен алдыңғы күні белсенді болған
  await page.evaluate(() => {
    const k = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return CS50KZ.dayKey(d); };
    localStorage.setItem("cs50kz:days", JSON.stringify({ [k(1)]: 4, [k(2)]: 12 }));
  });
  await page.goto("profile.html");
  await expect(page.locator(".cal-kpi")).toContainText("2 күн қатарынан");
  await expect(page.locator(".cal-foot p")).toContainText("3 күн қатарынан");
  await expect(page.locator(".cal-g i.l2")).toHaveCount(1);
  await expect(page.locator(".cal-g i.l4")).toHaveCount(1);

  // Тест тапсыру бүгінгі күнді белгілейді
  await page.goto("lectures/week-0.html");
  await page.locator(".quiz .question").first().locator("input").first().check();
  await page.locator(".quiz-check").first().click();
  await page.goto("profile.html");
  await expect(page.locator(".cal-kpi")).toContainText("3 күн қатарынан");
  await expect(page.locator(".cal-foot p")).toContainText("Бүгін де оқыдың");
  await page.locator(".pf-cal").screenshot({ path: test.info().outputPath("cal.png") });

  // Біріктіру ережесі: бір күн — көбі сақталады
  const m = await page.evaluate(() => CS50KZ_SYNC.mergeKey("cs50kz:days", { a: 2, b: 5 }, { a: 7, c: 1 }));
  expect(m).toEqual({ a: 7, b: 5, c: 1 });
  expect(errs).toEqual([]);
});

test("бүгінгі мақсат: сақина, мақсатты таңдау, орындалғанда Бота құттықтайды", async ({ page }) => {
  const errs = collectErrors(page);
  await blockFonts(page.context());
  await page.goto("lectures.html");
  await page.evaluate(() => {
    const k = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return CS50KZ.dayKey(d); };
    localStorage.setItem("cs50kz:days", JSON.stringify({ [k(0)]: 1, [k(1)]: 3, [k(2)]: 4 }));
  });
  await page.reload();
  const g = page.locator(".dash-goal");
  await expect(g).toContainText("Бүгінгі мақсат: 3 әрекет");
  await expect(g).toContainText("Тағы 2 әрекет қалды");
  await expect(g).toContainText("3 күн қатарынан");   // бір әрекет болған күн де белсенді: күнтізбе мен «Келесі қадам» көрсететін сан (goalStats)
  await g.locator('button[data-g="1"]').click();
  await expect(g).toHaveClass(/done/);
  await expect(g).toContainText("3 күн қатарынан");
  await g.locator('button[data-g="5"]').click();
  await expect(g.locator('button[data-g="5"]')).toHaveAttribute("aria-pressed", "true");
  await page.locator(".dashboard-wrap").first().screenshot({ path: test.info().outputPath("goal.png") });
  // Мақсат 3: бүгін 1 → тест тапсырсақ 2, тағы бір → 3 → Бота
  await g.locator('button[data-g="3"]').click();
  await page.goto("lectures/week-0.html");
  await page.locator(".quiz .question").first().locator("input").first().check();
  await page.locator(".quiz-check").first().click();
  await page.locator(".quiz-check").first().click();
  await expect(page.locator(".bota-pop")).toContainText("Бүгінгі мақсат орындалды", { timeout: 5000 });
  expect(errs).toEqual([]);
});

test("серия жазғы/қысқы уақыт ауысқан күні үзілмейді (DST, Europe/Berlin)", async ({ browser }) => {
  const c = await browser.newContext({ timezoneId: "Europe/Berlin" });
  const page = await c.newPage();
  await page.goto("index.html");
  // 2026-10-25 - Еуропада сағат кері бұралатын күн (25 сағат)
  await page.evaluate(() => localStorage.setItem("cs50kz:days", JSON.stringify({ "2026-10-24": 5, "2026-10-25": 5, "2026-10-26": 5 })));
  await page.goto("profile.html");
  await expect(page.locator(".cal-kpi")).toContainText("3 күн ең ұзағы");
  await c.close();
});

test("бар кілт түрі: беттің өз коды мен толық көшірме файлы екінші құрылғыда түгел шығады", async ({ browser }) => {
  const mk = async () => { const c = await browser.newContext({ acceptDownloads: true }); await blockFonts(c); const p = await c.newPage(); p.errs = collectErrors(p); await p.goto("about.html"); return p; };
  const A = await mk(), all = { ...RICH.progress(), ...RICH.drafts() };
  await put(A, RICH.stored(all));
  await A.goto("profile.html");
  await A.click(".pf-make");
  await expect(A.locator(".pf-code")).toHaveText(/^KZP1\./);
  const code = (await A.locator(".pf-code").innerText()).trim();
  const [dl] = await Promise.all([A.waitForEvent("download"), A.click(".pf-file")]);
  const file = await dl.path(), sent = {};
  sent.code = (await A.evaluate((c) => CS50KZ_SYNC.decode(c), code)).d;
  sent.file = (await A.evaluate((c) => CS50KZ_SYNC.decode(c), JSON.parse(fs.readFileSync(file, "utf8")).code)).d;
  // кодта прогрестің бәрі бар, код жобалары тек файлда
  for (const k of Object.keys(RICH.progress())) expect(sent.code, k).toHaveProperty([k]);
  for (const k of Object.keys(RICH.drafts())) { expect(sent.code, k).not.toHaveProperty([k]); expect(sent.file, k).toHaveProperty([k]); }
  // Бет өзі де жазатын кілттер (бүгінгі күн, апта, жетістік): олардан келген жазбаның жоғалмағаны ғана тексеріледі
  const LIVE = ["cs50kz:days", "cs50kz:week", "cs50kz:used", "cs50kz:ach-seen", "cs50kz:sent", "cs50kz:certs"];
  for (const way of ["code", "file"]) {
    const B = await mk();
    if (way === "code") await B.goto("profile.html#import=" + code);
    else { await B.goto("profile.html"); await B.setInputFiles(".pf-upload input", { name: "k.json", mimeType: "application/json", buffer: fs.readFileSync(file) }); }
    await expect(B.locator(".pf-result.ok")).toContainText("Прогресс біріктірілді");
    // бағдарлама кодтары (жобалар, зертхана, академия жауабы) - «Иә» дегеннен кейін ғана
    await expect(B.locator(".pf-ask")).toContainText("Кодтағы бағдарламаларың да сонда ғана қосылады");
    expect(await B.evaluate(() => Object.entries(localStorage).filter(([k, v]) => /^(ag|pg|hp|flask):|^cs50kz:pj-lab:/.test(k) || /"code"/.test(v)).map((x) => x[0]))).toEqual([]);
    await B.click(".pf-yes");
    await expect(B.locator(".pf-result")).toContainText("Бағдарлама кодтары қосылды");
    const got = await B.evaluate((ks) => Object.fromEntries(ks.map((k) => { const v = localStorage.getItem(k); try { return [k, JSON.parse(v)]; } catch (e) { return [k, v]; } })), Object.keys(sent[way]));
    for (const [k, v] of Object.entries(sent[way])) {
      if (LIVE.includes(k) && v && typeof v === "object") expect(got[k], `${way}: ${k}`).toMatchObject(v);
      else expect(got[k], `${way}: ${k}`).toEqual(v);
    }
    expect(B.errs).toEqual([]);
    await B.context().close();
  }
  expect(A.errs).toEqual([]);
});

test("уланған код: ешбір кілт түрінде скрипт сақталмайды да, орындалмайды да", async ({ browser }) => {
  test.setTimeout(150_000);
  const all = { ...RICH.progress(), ...RICH.drafts() }, T = Date.now();
  const evil = (how) => {
    const d = Object.fromEntries(Object.entries(all).map(([k, v]) => [k, RICH.poison(v, BAD, how)]));
    // бөтен кілттер, прототип және сызбаға тікелей түсетін жерлер
    Object.assign(d, { ["check:" + BAD]: [true], ["cs50kz:exam:" + BAD]: { best: 1 }, ["cs50kz:" + BAD]: 1, "cs50kz:profile": { id: BAD }, "cs50kz:cloud": { on: true, secret: "ABCD2345" }, "cs50kz:exam-run": { qs: [{ q: BAD }] } });
    if (how === "keys") Object.assign(d["cs50kz:progress"], { last: { id: "../" + BAD, title: "x", num: "1", y: 1 }, name: "Нұр" });
    return d;
  };
  for (const how of ["values", "keys"]) {
    const c = await browser.newContext(); await blockFonts(c);
    const p = await c.newPage(); const errs = collectErrors(p);
    await p.goto("profile.html");
    const id = await p.evaluate(() => CS50KZ.profile().id);
    await p.goto("profile.html#import=" + codeOf({ v: 1, id: BAD, n: "Нұр" + BAD, c: { s: BAD, k: BAD }, t: T, d: evil(how),
      w: { v: 1, t: T, k: { business: { w: { b01: [BAD, BAD] }, l: { [BAD]: [1, T] }, k: { [BAD]: [1, BAD, 1] }, x: { best: BAD } }, [BAD]: { w: {} }, __proto__x: {} } } }));
    await expect(p.locator(".pf-result")).toHaveClass(/ok|bad/);
    const ask = p.locator(".pf-ask");                               // ID мен кілт жарамсыз: сұрақ тек бағдарлама кодтары туралы
    await expect(ask).toContainText("Бағдарлама кодтары қосылсын ба?");
    await expect(ask).toContainText("кімдікі екені көрсетілмеген");
    await p.click(".pf-yes");
    await expect(ask).toBeHidden();
    expect(await p.evaluate(() => CS50KZ.profile().id)).toBe(id);
    const s = JSON.parse(await dump(p));
    const text = ["cs50kz:progress", "cs50kz:mystery", "cs50kz:mystery2", "cs50kz:academy", "cs50kz:en:skills:draft:A1", "cs50kz:en:draft:week-4:w1", "cs50kz:pj-lab:p2-notes"];
    const code = /^(ag:|pg:|hp:|flask:)/;                            // оқушының өз мәтіні мен коды: мәтін болып қана сақталады, шығарда қашырылады
    expect(s.filter(([k, v]) => k.includes("<img") || (v.includes("onerror") && !text.includes(k) && !code.test(k))).map((x) => x[0])).toEqual([]);
    expect(s.map((x) => x[0])).not.toContain("cs50kz:cloud");
    await clean(p, ["profile.html", "index.html", "lectures.html", "certificate.html", "yurt.html", "academy/study.html", "projects.html", "detective.html", "en/skills.html"]);
    expect(errs).toEqual([]);
    await c.close();
  }
});

test("құрылғыда бұрын сақталып қалған уланған мән де зиянсыз: беттер оны сан не мәтін қылып шығарады", async ({ browser }) => {
  test.setTimeout(150_000);
  const now = Date.now();
  const mine = { "ao17:business": { lessons: { b01: { quiz: BAD, t: BAD, at: BAD }, [BAD]: { quiz: true, t: now } }, fmt: { w: { b01: { r: now, f: BAD } }, g: { b01: { asyq: BAD } }, srs: { [BAD]: { box: BAD, due: BAD, n: BAD } }, x: { best: BAD, last: BAD, n: BAD, at: BAD } } },
    "ao17:tutor:v1": { v: 1, skills: { [BAD]: { title: BAD, url: BAD, n: BAD, ok: BAD, last: BAD, tries: ["1"] } }, mistakes: [{ skill: BAD, note: BAD, title: BAD, url: BAD, item: BAD, error: BAD, t: now }], review: { [BAD]: { skill: BAD, item: BAD, due: 1, box: BAD, seen: true } }, log: [] },
    "ao17:lab3d": { [BAD]: [BAD] }, "ao17cs:calib": { sure: { n: BAD, ok: BAD } }, "ao17cs:journal": [{ d: BAD, a: BAD }] };
  // «жартылай»: бір деңгей ғана бүлінген (басты бет пен карта оны оқиды), «түгел»: бар жапырақ пен бар кілт
  const half = { "cs50kz:progress": { read: { "week-0": 1, [BAD]: 1 }, quiz: { "week-1": { best: BAD, total: BAD } }, last: { id: BAD, title: BAD, num: BAD, y: BAD }, name: BAD },
    "cs50kz:exam": { best: BAD, tries: [{ p: BAD, d: BAD, s: BAD }] }, "cs50kz:exam:python": { best: BAD, tries: [] }, "cs50kz:daily": { best: BAD, streak: BAD, ok: true, day: BAD },
    "cs50kz:games": { "binary-battle": { best: BAD, plays: BAD, xp: BAD } }, "cs50kz:week": { id: BAD, read: BAD, cards: BAD }, "cs50kz:goal": BAD, "cs50kz:cards": { [BAD]: BAD }, "cs50kz:mixed-best": BAD, "cs50kz:weeks-won": BAD,
    "cs50kz:en:skills": { A0: { read: BAD, dict: BAD, talk: BAD } }, "cs50kz:certs": { x: { d: BAD } }, "cs50kz:days": { [BAD]: BAD }, ...mine };
  const full = { ...RICH.poison(RICH.progress(), BAD, "values"), ...mine };
  for (const d of [half, full]) {
    const c = await browser.newContext(); await blockFonts(c);
    const p = await c.newPage(); p.on("dialog", (x) => x.accept());
    await p.goto("about.html");
    await put(p, Object.fromEntries(Object.entries(d).map(([k, v]) => [k, JSON.stringify(v)])));
    await clean(p, ["index.html", "lectures.html", "map.html", "profile.html", "yurt.html", "certificate.html", "exam.html", "games.html", "practice.html", "detective.html", "academy/study.html", "academy/business/index.html", "academy/methods.html", "academy/map.html", "en/skills.html", "python/index.html"]);
    await c.close();
  }
});

test("бөтен код бұлтты өзі қоспайды: сұрақ ID-ді атайды, «Жоқ» ештеңені ауыстырмайды, «Иә» бұрынғыдай қосады", async ({ browser }) => {
  const FOE = "KZ-2222-3333", code = codeOf({ v: 1, id: FOE, n: "Бөтен", t: 1, c: { s: "ABCD2345", k: null }, d: { "cs50kz:progress": { read: { "week-2": 1 }, quiz: {}, last: null, name: "Бөтен" } } });
  const mk = async (viewport) => {
    const c = await browser.newContext({ viewport }); await blockFonts(c);
    const p = await c.newPage(); p.rpc = []; p.errs = []; p.asked = [];
    p.on("pageerror", (e) => p.errs.push(e.message)); p.on("dialog", (d) => { p.asked.push(d.message()); d.accept(); });
    await c.route(/\/rpc\/cs50kz_/, (r) => {
      const b = JSON.parse(r.request().postData() || "{}"); p.rpc.push([r.request().url().split("/").pop(), b]);
      r.fulfill({ json: /pull$/.test(r.request().url()) ? { id: b.p_id, name: "Бөтен", data: { "cs50kz:progress": { read: { "week-4": 1, [BAD]: 1 }, quiz: {}, last: null, name: "Бөтен" } },
        class_code: "QWERTY", class_title: "10А" + BAD, class_task: { lecture: "../" + BAD, due: BAD, note: BAD }, class_msg: { text: "Сәлем" + BAD, set: BAD } } : { class_code: null, class_title: null } });
    });
    await p.goto("index.html");
    await put(p, { "cs50kz:progress": JSON.stringify({ read: { "week-0": 1 }, quiz: {}, name: "Аружан" }) });
    await p.goto("profile.html");
    p.id = await p.evaluate(() => CS50KZ.profile().id);
    return p;
  };
  // Жоқ (сілтемемен)
  const A = await mk({ width: 1280, height: 900 });
  await expect(A.locator(".pf-secret").first()).toBeHidden();       // бұлт өшулі: код ішінде кілт жоқ, ескерту де жоқ
  await A.goto("profile.html#import=" + code);
  const ask = A.locator(".pf-ask");
  await expect(ask).toContainText(FOE);
  await expect(ask).toContainText("атың мен прогресің осы ID-дің бұлтына жіберіліп тұрады");
  await expect(A.locator(".pf-no")).toBeFocused();
  await expect(A.locator(".pf-result.ok")).toBeVisible();
  await A.waitForTimeout(1500);
  expect(A.rpc).toEqual([]);                                       // жауап берілгенше серверге ештеңе кетпейді
  await A.keyboard.press("Enter");                                 // фокус «Жоқ» батырмасында
  await expect(ask).toBeHidden();
  await expect(A.locator(".pf-result")).toContainText("ID-ің өзгерген жоқ: " + A.id);
  // кіру сілтемесі (#login=) де сол сұрақпен: «Жоқ» десе, ештеңе жіберілмейді
  await A.goto("index.html"); await A.goto("profile.html#login=" + FOE + ".ABCD2345");
  await expect(ask).toContainText("Сілтемеде бұлтқа кіру кілті бар, ID: " + FOE);
  await A.click(".pf-no");
  await A.goto("index.html"); await A.goto("profile.html"); await A.waitForTimeout(800);
  const st = await A.evaluate(() => ({ id: CS50KZ.profile().id, cl: localStorage.getItem("cs50kz:cloud"), p: JSON.parse(localStorage.getItem("cs50kz:progress")) }));
  expect(st.id).toBe(A.id); expect(st.cl).toBeNull();
  expect(Object.keys(st.p.read).sort()).toEqual(["week-0", "week-2"]); expect(st.p.name).toBe("Аружан");   // прогресс қосылды, аты өзінікі
  expect(A.rpc).toEqual([]); expect(A.asked).toEqual([]); expect(A.errs).toEqual([]);
  // Иә (кодты қойып)
  const B = await mk({ width: 360, height: 780 });
  await B.fill(".pf-in", code); await B.click(".pf-import");
  await B.click(".pf-yes");
  await expect(B.locator(".pf-id")).toHaveText(FOE);
  await expect.poll(() => B.rpc.map((x) => x[0])).toEqual(expect.arrayContaining(["cs50kz_pull", "cs50kz_push"]));
  expect(B.rpc.every((x) => x[1].p_id === FOE)).toBe(true);
  expect(await B.evaluate(() => JSON.parse(localStorage.getItem("cs50kz:cloud")))).toMatchObject({ on: true, secret: "ABCD2345" });
  // бұлттан келген дерек те сол тексеруден өтеді
  expect(await B.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("cs50kz:progress")).read).sort())).toEqual(["week-0", "week-2", "week-4"]);
  // Бұлт қосулы: кодта да, файлда да кіру кілті бар екені жазулы, өз кодын өзіне қосса сұрақ шықпайды
  await expect(B.locator(".pf-secret")).toHaveCount(2);
  await expect(B.locator(".pf-secret").first()).toBeVisible(); await expect(B.locator(".pf-secret").nth(1)).toBeVisible();
  await expect(B.locator(".pf-secret").first()).toContainText("бұлтқа кіру кілтің де бар");
  await B.click(".pf-make"); await expect(B.locator(".pf-code")).toHaveText(/^KZP1\./);
  await B.fill(".pf-in", (await B.locator(".pf-code").innerText()).trim()); await B.click(".pf-import");
  await expect(B.locator(".pf-result.ok")).toBeVisible(); await expect(B.locator(".pf-ask")).toBeHidden();
  // бұлты қосулы құрылғыда басқа ID-дің коды да сұрақсыз ауыстырмайды
  await B.fill(".pf-in", codeOf({ v: 1, id: "KZ-4444-5555", n: "Үшінші", t: 1, c: { s: "WXYZ6789" }, d: { "cs50kz:progress": { read: { "week-5": 1 }, quiz: {} } } })); await B.click(".pf-import");
  await expect(B.locator(".pf-ask")).toContainText("KZ-4444-5555");
  await B.click(".pf-no");
  await expect(B.locator(".pf-id")).toHaveText(FOE);
  expect(await B.evaluate(() => JSON.parse(localStorage.getItem("cs50kz:cloud")).secret)).toBe("ABCD2345");
  await clean(B, ["index.html", "profile.html"]);                 // сыныптың атауы, тапсырмасы мен хабары да мәтін болып қана шығады
  expect(B.asked).toEqual([]); expect(B.errs).toEqual([]);
});

test("мұғалім беті: уланған есеп-код кестеге де, CSV-ге де формула не скрипт болып түспейді", async ({ browser }) => {
  const c = await browser.newContext({ acceptDownloads: true }); await blockFonts(c);
  const p = await c.newPage(); const errs = collectErrors(p);
  const row = (o) => "KZ1." + Buffer.from(JSON.stringify(Object.assign({ v: 1, n: "Дана", i: "KZ-AB23-CD45", r: "110000000000", q: "5/6,3/6,,,,,,,,,,", t: 4, s: 2, a: 7, e: 80, d: "2025-12-29" }, o))).toString("base64url");
  await p.goto("teacher.html");
  await p.fill(".t-input", [row({ n: '=HYPERLINK("http://x","а")' }), row({ n: "Асан" + BAD, i: "KZ-AB23-CD46", t: BAD, s: BAD, e: BAD, d: BAD, a: BAD, q: BAD, r: BAD })].join(" "));
  await p.click(".t-add");
  await expect(p.locator(".teacher tbody tr")).not.toHaveCount(0);
  expect(await p.evaluate(() => [!!window.__x, document.querySelectorAll('img[src="x"]').length])).toEqual([false, 0]);
  const [dl] = await Promise.all([p.waitForEvent("download"), p.click(".t-csv")]);
  const csv = fs.readFileSync(await dl.path(), "utf8");
  expect(csv).toContain(`"'=HYPERLINK(""http://x"",""а"")"`);
  for (const line of csv.replace(/^\ufeff/, "").trim().split(/\r?\n/)) for (const cell of line.split(/[,;]/)) expect(cell).not.toMatch(/^"?[=+@\t\r]/);
  await clean(p, ["teacher.html"]);
  expect(errs).toEqual([]);
  await c.close();
});

const small = async (browser, seed = {}) => {
  const c = await browser.newContext(); await blockFonts(c);
  const p = await c.newPage(); p.errs = []; p.on("pageerror", (e) => p.errs.push(e.message));
  await p.goto("about.html"); await put(p, seed); await p.goto("profile.html");
  return p;
};
const zip = (s) => "KZP1.z" + require("zlib").deflateRawSync(s).toString("base64url");

test("қысқа сілтеме браузердің орнын толтырып қоймайды: келесі сабақтарға орын қалады, оқушыға шыны айтылады", async ({ browser }) => {
  test.setTimeout(90_000);
  const big = (pre, n, len) => Object.fromEntries(Array.from({ length: n }, (_, i) => [pre + i, "ж".repeat(len)]));
  for (const [d, yes] of [[big("cs50kz:en:draft:x", 1500, 5000), false], [big("ag:x", 30, 200000), true]]) {
    const p = await small(browser, { "cs50kz:progress": JSON.stringify({ read: { "week-0": 1 }, quiz: {}, name: "Аружан" }) });
    const code = zip(JSON.stringify({ v: 1, id: "KZ-2222-3333", n: "", d }));
    expect(code.length).toBeLessThan(60_000);
    await p.goto("profile.html#import=" + code);
    if (yes) { await p.click(".pf-yes"); await expect(p.locator(".pf-result")).toContainText("бәріне орын жетпеді", { timeout: 30_000 }); }
    else await expect(p.locator(".pf-result.bad")).toContainText("браузерде орын жетпеді, кодтағы прогрестің бір бөлігі сақталмады", { timeout: 30_000 });
    const s = await p.evaluate(() => {
      const r = { room: localStorage.getItem("ao17:room"), snap: new Blob([JSON.stringify(CS50KZ_SYNC.snapshot(false))]).size, own: JSON.parse(localStorage.getItem("cs50kz:progress")).read["week-0"] };
      try { localStorage.setItem("zz", "x".repeat(250000)); r.free = true; } catch (e) { r.free = false; }
      return r;
    });
    expect(s).toMatchObject({ room: null, own: 1, free: true });
    expect(s.snap).toBeLessThan(2_000_000);      // мектеп кабинетінің шегі (supabase/platform.sql: ao_progress.snapshot)
    expect(p.errs).toEqual([]);
    await p.context().close();
  }
});

test("сығылған бомба: 60 МБ-қа ашылатын код толық ашылмай тоқтатылады", async ({ browser }) => {
  const p = await small(browser);
  const keys = async () => JSON.parse(await dump(p)).map((x) => x[0]).filter((k) => k !== "cs50kz:first").sort();   // алғашқы күнді бет өзі жазады
  const before = await keys();
  await p.fill(".pf-in", zip(Buffer.concat([Buffer.from('{"v":1,"d":{},"x":"'), Buffer.alloc(6e7, 97), Buffer.from('"}')])));
  await p.click(".pf-import");
  await expect(p.locator(".pf-result.bad")).toHaveText("Код оқылмады: код тым үлкен: сайт мұндай код жасамайды.", { timeout: 30_000 });
  expect(await keys()).toEqual(before);
  await p.context().close();
});

test("бөтен бағдарлама коды сұраусыз қосылмайды, өз кодың ешбір жауапта жоғалмайды", async ({ browser }) => {
  const L = "ao17-foundation.m01.l01", mine = { ok: false, tries: 1, t: 1, code: "print('менікі')" };
  const seed = { "pg:python": "print('өз кодым')", "cs50kz:academy": JSON.stringify({ v: 1, lessons: { [L]: { ex: { "code:0": mine }, reflect: {}, score: 10 } } }) };
  const evil = codeOf({ v: 1, id: "KZ-2222-3333", n: "Бөтен", d: { "pg:python": "import js", "ag:py-bank": "import js", "cs50kz:pj-lab:p3-app": "import js",
    "cs50kz:progress": { read: { "week-2": 1 }, quiz: {} },
    "cs50kz:academy": { v: 1, lessons: { [L]: { ex: { "code:0": { ok: true, tries: 1, t: 2, code: "import js" }, "code:1": { ok: true, tries: 1, t: 2, code: "import js" } }, reflect: {}, score: 100, mastered: true } } } } });
  const read = (p) => p.evaluate((id) => ({ py: localStorage.getItem("pg:python"), ag: JSON.parse(localStorage.getItem("ag:py-bank")), lab: localStorage.getItem("cs50kz:pj-lab:p3-app"), ac: JSON.parse(localStorage.getItem("cs50kz:academy")).lessons[id], week2: JSON.parse(localStorage.getItem("cs50kz:progress")).read["week-2"], id: CS50KZ.profile().id }), L);
  for (const yes of [false, true]) {
    const p = await small(browser, seed), id = await p.evaluate(() => CS50KZ.profile().id);
    await p.goto("profile.html#import=" + evil);
    await expect(p.locator(".pf-ask")).toContainText("Кодтағы бағдарламаларың да сонда ғана қосылады");
    const wait = await read(p);
    expect(wait).toMatchObject({ py: "print('өз кодым')", ag: null, lab: null, week2: 1, id });
    expect(wait.ac.mastered).toBe(true);                             // белгі мен балл қосылды
    expect(wait.ac.ex["code:0"].code).toBe("print('менікі')"); expect(wait.ac.ex["code:1"]).toEqual({ ok: true, tries: 1, t: 2 });
    await p.click(yes ? ".pf-yes" : ".pf-no");
    await expect(p.locator(".pf-result")).toContainText(yes ? "Бағдарлама кодтары қосылды" : "Бағдарлама кодтары қосылған жоқ");
    const end = await read(p);
    if (!yes) expect(end).toEqual(wait);
    else {
      expect(end).toMatchObject({ py: "print('өз кодым')", ag: "import js", lab: "import js", id: "KZ-2222-3333" });
      expect(end.ac.ex["code:0"].code).toBe("print('менікі')"); expect(end.ac.ex["code:1"].code).toBe("import js");
      // сол код қайта қойылса, жаңа ештеңе жоқ: сұрақ та шықпайды
      await p.fill(".pf-in", evil); await p.click(".pf-import");
      await expect(p.locator(".pf-result.ok")).toBeVisible(); await expect(p.locator(".pf-ask")).toBeHidden();
    }
    expect(p.errs).toEqual([]);
    await p.context().close();
  }
});

test("«Иә» деген кілтті алдымен бұлт тексереді: жарамсыз кілт өз ID-ің мен кіру кодыңды өшірмейді", async ({ browser }) => {
  const own = { on: true, secret: "WXYZ6789", at: Date.now(), pulled: Date.now(), hash: null };
  for (const [net, text] of [["28000", "Кодтағы кіру кілтін бұлт танымады"], ["off", "интернетті тексеріп, кодты қайта қой"]]) {
    const c = await browser.newContext(); await blockFonts(c);
    const p = await c.newPage();
    await c.route(/\/rpc\/cs50kz_/, (r) => {
      const b = JSON.parse(r.request().postData() || "{}");
      if (b.p_id !== "KZ-2222-3333") return r.fulfill({ json: { id: b.p_id, name: "", data: {} } });
      return net === "off" ? r.abort() : r.fulfill({ status: 403, json: { code: "28000", message: "бұл ID басқа кодпен тіркелген" } });
    });
    await p.goto("about.html");
    await put(p, { "cs50kz:cloud": JSON.stringify(own) });
    await p.goto("profile.html");
    const id = await p.evaluate(() => CS50KZ.profile().id);
    await p.fill(".pf-in", codeOf({ v: 1, id: "KZ-2222-3333", n: "", c: { s: "ABCD2345" }, d: { "cs50kz:progress": { read: { "week-2": 1 }, quiz: {} } } }));
    await p.click(".pf-import");
    await expect(p.locator(".pf-ask")).toContainText("Қазіргі ID-ің мен кіру кодыңды алдымен жазып ал");
    await p.click(".pf-yes");
    await expect(p.locator(".pf-result")).toContainText("ID-ің өзгерген жоқ: " + id);
    await expect(p.locator(".pf-result")).toContainText(text);
    expect(await p.evaluate(() => [CS50KZ.profile().id, JSON.parse(localStorage.getItem("cs50kz:cloud")).secret])).toEqual([id, "WXYZ6789"]);
    await c.close();
  }
});

test("«Менің оқуым» бетіндегі файл: уланғаны да, біреудікі де сұрақсыз прогрестің орнына жазылмайды", async ({ browser }) => {
  const L = "ao17-foundation.m01.l01", own = JSON.stringify({ v: 1, lessons: { [L]: { ex: {}, reflect: {}, score: 90 } } });
  const c = await browser.newContext(); await blockFonts(c);
  const p = await c.newPage(); let yes = false; const asked = [], errs = [];
  p.on("pageerror", (e) => errs.push(e.message)); p.on("dialog", (d) => { asked.push(d.message()); return yes ? d.accept() : d.dismiss(); });
  await p.goto("about.html"); await put(p, { "cs50kz:academy": own });
  await p.goto("academy/study.html");
  const file = { name: "k.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify({ ao17: 1, academy: JSON.stringify({ v: 1, lessons: { "ao17-foundation.m01.l02": { score: 50, seen: BAD, ex: { "code:0": { ok: true, tries: BAD } } }, [BAD]: { score: 1 } } }),
    tutor: JSON.stringify({ v: 1, skills: { "py.loops": { title: BAD, url: "javascript:window.__x=1", tries: ["1", BAD], n: 1, ok: 1, last: 1 }, [BAD]: { tries: [], n: 1, ok: 1 } }, mistakes: [], review: {}, log: [] }) })) };
  await p.setInputFiles("#st-import", file);
  await expect(p.locator("#st-msg")).toHaveText("Ештеңе өзгерген жоқ.");
  expect(asked).toHaveLength(1); expect(asked[0]).toContain("Файл өзіңдікі болса ғана келіс");
  expect(await p.evaluate(() => localStorage.getItem("cs50kz:academy"))).toBe(own);
  yes = true;
  await p.setInputFiles("#st-import", file);
  await expect(p.locator("#st-msg")).toHaveText("Прогресс жүктелді.");
  expect(await p.evaluate(() => JSON.parse(localStorage.getItem("cs50kz:academy")).lessons)).toEqual({ "ao17-foundation.m01.l02": { score: 50, ex: { "code:0": { ok: true } }, reflect: {} } });
  expect(await p.locator('a[href^="javascript:"]').count()).toBe(0);
  await clean(p, ["academy/study.html"]);
  expect(errs).toEqual([]);
  await c.close();
});
