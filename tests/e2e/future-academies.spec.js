// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// Болашақ академиялары (tools/academy/world.py, agi.py, robotics.py, quantum.py, futuresys.py; assets/js/world.js, agi.js, robotics.js,
// quantum.js, future.js). Тексереміз: әр академияның үш модулі 8 сабақтан, әр сабақ 7 кезеңнен; басты беттегі «Болашақ академиялары» тобы
// мен мәзір; әр академиядан бір құрал нақты нәтиже береді (Python есебімен бірдей сандар): бағам үстелі, градиенттік түсу, сенсор сүзгісі,
// Гровер итерациясы, бағдаршам мен орбита; 360px және axe.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { blockFonts, collectErrors } = require("../support/helpers");

const ROOT = path.resolve(__dirname, "../..");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const ACAD = {
  world: { p: "w", key: "ao17:world", tools: ["abtest", "bayes", "fraud", "fx", "launch", "ledger", "queue", "unit"] },
  agi: { p: "a", key: "ao17:agi", tools: ["attn", "bandit", "bigram", "claims", "fit", "gd", "mlp", "value"] },
  robotics: { p: "r", key: "ao17:robotics", tools: ["arm", "conv", "detect", "kalman", "odo", "pid", "plan", "sensor"] },
  quantum: { p: "q", key: "ao17:quantum", tools: ["bb84", "circuit", "grover", "lwe", "qubit", "repeater", "shor", "teleport"] },
  future: { p: "f", key: "ao17:future", tools: ["ev", "grid", "lake", "orbit", "route", "sir", "solar", "traffic"] },
};
const store = (page, key) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || "{}"), key);
const links = (f, main) => {
  for (const [, h] of main.matchAll(/href="([^"]+)"/g)) {
    if (/^(https?:|mailto:)/.test(h)) continue;
    if (h.startsWith("#")) { expect(main.includes(`id="${h.slice(1)}"`), `${f} ${h}`).toBe(true); continue; }
    expect(fs.existsSync(path.join(ROOT, path.dirname(f), h.split("#")[0].split("?")[0])), `${f} ${h}`).toBe(true);
  }
};

test("бес академия: әрқайсында 8 сабақ 7 кезеңнен, 4 сұрақ, 3 тармақ, бір құрал; академия беті мен сілтемелер", () => {
  for (const [id, a] of Object.entries(ACAD)) {
    const ids = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => `${a.p}0${i}`), tools = new Set();
    let quiz = 0;
    for (const f of ["index", ...ids].map((x) => `academy/${id}/${x}.html`)) {
      const html = read(f), main = html.slice(html.indexOf("<article"), html.indexOf("</article>"));
      links(f, main);
      if (f.endsWith("index.html")) continue;
      for (const s of ["mission", "theory", "tool", "practice", "challenge", "debug", "quiz"]) expect(main, `${f} #${s}`).toContain(`id="${s}"`);
      const qs = main.match(/<fieldset class="mk-q" data-a="\d">/g);
      expect(qs.length, f).toBe(4);
      quiz += qs.length;
      expect(main.match(/data-ck="/g).length, f).toBe(3);
      tools.add(main.match(/data-tool="([a-z0-9]+)"/)[1]);
      expect(main, f).not.toMatch(/=&amp;gt;|&lt;b&gt;|&amp;amp;/);
    }
    expect([...tools].sort(), id).toEqual(a.tools);
    const idx = read(`academy/${id}/index.html`);
    expect([...idx.matchAll(/data-mk-lid="([a-z]\d\d)"/g)].map((m) => m[1]), id).toEqual(ids);
    expect(idx, id).toContain(`<li><b>8</b><span>сабақ</span></li><li><b>${quiz}</b><span>тест сұрағы</span></li><li><b>8</b><span>интерактив құрал</span></li>`);
  }
});

test("каталог пен мәзір: «Болашақ» бағытында бес академия, әрқайсы өз бетіне апарады", async ({ page }) => {
  await blockFonts(page.context());
  const errors = collectErrors(page);
  // академия карталары каталогта: «Платформа туралы» оларды қайталамайды
  await page.goto("academies.html");
  const cards = page.locator("#acat-future a.acat-card");
  await expect(cards).toHaveCount(5);
  expect(await cards.evaluateAll((as) => as.map((a) => a.getAttribute("href")))).toEqual(Object.keys(ACAD).map((id) => `academy/${id}/index.html`));
  await page.click(".course-pill");
  await expect(page.locator(".course-menu .cm-future .cm-ac")).toHaveCount(5);
  expect(await page.locator(".course-menu .cm-future .cm-ac").evaluateAll((as) => as.map((a) => new URL(a.href).pathname.replace(/^\//, ""))))
    .toEqual(Object.keys(ACAD).map((id) => `academy/${id}/index.html`));
  await page.keyboard.press("Escape");   // мәзір ашық тұрса, ол беттегі карточкаларды жабады
  await expect(page.locator("#course-menu")).toBeHidden();
  await cards.nth(2).scrollIntoViewIfNeeded();
  await cards.nth(2).click();
  await expect(page).toHaveURL(/academy\/robotics\/index\.html$/);
  await expect(page.locator("h1")).toContainText("Robotics");
  expect(errors).toEqual([]);
});

test("World Simulator: бағам үстелінің алты есебі дұрыс болса, миссия орындалады", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("academy/world/w01.html");
  const t = page.locator('[data-tool="fx"]');
  await t.locator("[name=a0]").fill("1");
  await t.locator("[data-check]").click();
  await expect(t.locator("[data-n]")).toContainText("Дұрыс: 0");
  const D = JSON.parse(await page.locator("#mk-data").textContent());
  for (const [i, x] of D.tasks.entries()) await t.locator(`[name=a${i}]`).fill(x.a.replace(".", ","));
  await t.locator("[data-check]").click();
  await expect(t.locator("[data-n]")).toContainText(`${D.tasks.length} / ${D.tasks.length}`);
  expect((await store(page, "ao17:world")).fx.ok).toBe(true);
  expect(errors).toEqual([]);
});

test("World Simulator: құралдардың саны Python есебімен бірдей, шекте NaN не жалған «тұрақты кезек» шықпайды, енгізілгені сақталады", async ({ page }) => {
  await blockFonts(page.context());
  const errors = collectErrors(page), set = async (t, o) => { for (const k of Object.keys(o)) await t.locator(`[name="${k}"]`).fill(String(o[k])); };
  const open = async (lid, tool) => { await page.goto(`academy/world/${lid}.html`); return page.locator(`[data-tool="${tool}"]`); };
  let t = await open("w06", "abtest");
  expect(await store(page, "ao17:world"), "құралға тимей тұрып ештеңе сақталмайды").toEqual({});
  await set(t, { na: "10.000", xa: "500", nb: "10 000", xb: "560" });
  await expect(t.locator("[data-kv]")).toContainText("0,0583");
  await expect(t.locator("[data-kv]")).toContainText("−0,02 ... 1,22");
  await set(t, { xb: "20000" });
  await expect(t.locator("[data-w]")).toContainText("жазылым келушіден көп");
  await page.reload();
  await expect(t.locator("[name=xb]")).toHaveValue("20000");
  t = await open("w01", "fx");
  await t.locator("[name=lcur]").selectOption("EUR");
  await set(t, { ln: "7" });
  await expect(t.locator("[data-trip]")).toContainText(/89\s581,76\s₸.*10\s418,24\s₸ \(10,42%\)/);
  await set(t, { lsum: "abc" });
  await expect(t.locator("[data-w]")).toContainText("санмен жаз");
  t = await open("w02", "ledger");   // теріс қалдық соңында жойылса да, инвариант оны ұстайды
  for (const i of [0, 1, 3, 4]) await t.locator(`[name=d${i}]`).selectOption("ok");
  await t.locator("[data-run]").click();
  await expect(t.locator(".lg-inv .is-no")).toHaveCount(1);
  await expect(t.locator(".lg-inv .is-no")).toContainText(/Данияр, k3.*−30\s400,00\s₸/);
  t = await open("w03", "fraud");   // сабақтың мысалы: сома > 500 000 ₸
  await expect(t.locator("[data-out]")).toContainText(/TP = 1.*FP = 2.*10%.*33,3%/s);
  t = await open("w04", "launch");   // құны мен тәуекелі тізіммен бірге жүреді; қайталанған сөз хабарлама емес
  await t.locator("[name=kyc]").check();
  await expect(t.locator("[data-sum]")).toBeInViewport();
  await expect(t.locator("[data-sum]")).toContainText(/8\s\/\s40.*85/s);
  await set(t, { what: "asdf asdf asdf asdf asdf asdf" });
  await t.locator("[data-check]").click();
  await expect(t.locator("[data-w=what]")).toContainText("бір сөз қайталана береді");
  t = await open("w05", "unit");
  await expect(t.locator("[data-kv]")).toContainText(/3\s920\s₸.*98\s000\s₸.*3,33.*7,5\sай.*17-ай/);
  t = await open("w08", "queue");
  await expect(t.locator("[data-kv]")).toContainText(/10,4\sмин/);
  await set(t, { c: "8" });   // 7 дәрігерде де 3,0 минут: біреуі артық
  await expect(t.locator("[data-msg]")).toContainText("бір дәрігерді басқа ауысымға қойсаң да");
  await set(t, { lam: "1", mu: "1.5", c: "1" });   // күту 80 минут, бірақ дәрігер уақытының үштен бірі бос
  await expect(t.locator("[data-msg]")).toContainText(/Артығы: 70,0/);
  await expect(t.locator("[data-msg]")).not.toContainText("түгел бос емес");
  await set(t, { lam: "16.5", mu: "1.1", c: "15" });   // 16,5 / 1,1 = 14,999...: ρ дәл 1
  await expect(t.locator("[data-kv]")).toContainText("шексіз өседі");
  expect(errors).toEqual([]);
});

test("AI Research: η = 0,5 мақсатқа 31-қадамда жетеді, η = 1 жарылады", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("academy/agi/a01.html");
  const t = page.locator('[data-tool="gd"]');
  await t.locator("[name=lr]").selectOption("1");
  await t.locator("[data-run]").click();
  await expect(t.locator("[data-msg]")).toContainText("жарылды", { timeout: 10000 });
  await t.locator("[name=lr]").selectOption("0.5");
  await t.locator("[data-run]").click();
  await expect(t.locator("[data-msg]")).toContainText("31-қадамда", { timeout: 10000 });
  expect((await store(page, "ao17:agi")).gd.ok).toBe(true);
  // өз мәні: шектен тыс сан үнсіз ауыстырылмайды, соңғы тәжірибе бетті жаңартқанда орнында тұрады
  await t.locator("[name=lr]").selectOption("own");
  await t.locator("[name=own]").fill("5");
  await t.locator("[data-run]").click();
  await expect(t.locator("[data-msg]")).toContainText("Есепке 2,00 кірді. Қате 3 қадамда 1 000-нан асып кетті", { timeout: 10000 });
  await t.locator("[name=own]").fill("0,65");
  await t.locator("[data-run]").click();
  await expect(t.locator("[data-msg]")).toContainText("Мақсатқа 24-қадамда жеттің", { timeout: 10000 });
  await page.reload();
  await expect(t.locator("[data-st]")).toContainText("η = 0,65, 60-қадам: MSE 0,000188");
  await expect(t.locator("[data-runs] tr")).toHaveCount(4);
  expect(errors).toEqual([]);
});

test("AI Research: хабарлар себебін дұрыс айтады, қате салмақ ұпайдың бағасын жаппайды, тест жиыны абайсызда ашылмайды", async ({ page }) => {
  const errors = collectErrors(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("academy/agi/a02.html");
  let t = page.locator('[data-tool="mlp"]');
  await t.locator("[name=h]").selectOption("1");
  await t.locator("[data-run]").click();
  await expect(t.locator("[data-msg]")).toHaveText("Модель оқу нүктелерінің 30%-ын өзі де дұрыс ажырата алмай тұр. Сыйымдылығы аз: бұл - жеткіліксіз үйрену (underfitting).");
  await page.goto("academy/agi/a03.html");
  t = page.locator('[data-tool="attn"]');
  await t.locator("[name=s0]").fill("2,49");
  await t.locator("[name=s1]").fill("көп");
  await t.locator("[name=s3]").fill("1.41");
  await t.locator("[data-check]").click();
  await expect(t.locator(".mk-f small:visible")).toHaveText(["✗ қайта есепте", "✗ сан емес", "✓ дұрыс"]);
  await expect(t.locator('[aria-invalid="true"]')).toHaveCount(1);
  await page.goto("academy/agi/a06.html");
  t = page.locator('[data-tool="fit"]');
  await t.locator("[data-open]").click();
  await expect(t.locator("[data-note]")).toContainText("Қазір 1-дәреже таңдалып тұр");
  expect((await store(page, "ao17:agi")).fit.opened).toBeNull();
  await t.locator("[data-open]").click();
  await expect(t.locator("[data-note]")).toContainText("тексеру қатесі одан аз дәреже бар");
  await t.locator("[data-again]").click();
  await t.locator('[data-d="3"]').click();
  await t.locator("[data-open]").click();
  await t.locator("[data-open]").click();
  await expect(t.locator("[data-tb] tr").nth(1)).toHaveText("30,0740,1470,057");
  expect(errors).toEqual([]);
});

test("Robotics: жылжымалы орташа секірісті жасыра алмайды, медиана (N = 3) мақсатқа жетеді", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("academy/robotics/r01.html");
  const t = page.locator('[data-tool="sensor"]');
  await t.locator("[name=k]").selectOption("avg");
  await t.locator("[name=p]").selectOption("5");
  await expect(t.locator("[data-st]")).toContainText("11,76");
  await expect(t.locator("[data-msg]")).not.toContainText("Мақсатқа жеттің");
  await t.locator("[name=k]").selectOption("med");
  await t.locator("[name=p]").selectOption("3");
  await expect(t.locator("[data-st]")).toContainText("3,58");
  await expect(t.locator("[data-msg]")).toContainText("Мақсатқа жеттің");
  expect((await store(page, "ao17:robotics")).sensor.ok).toBe(true);
  expect(errors).toEqual([]);
});

test("Robotics: PID-тің нәтижесі мен хабары, қолдың бұрышы санмен, калманның бастапқы күйі, детектордың бос жауабы", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("academy/robotics/r02.html");
  let t = page.locator('[data-tool="pid"]');
  const pid = async (kp, ki, kd) => { for (const [k, v] of Object.entries({ kp, ki, kd })) await t.locator(`[name=${k}]`).selectOption(v); await t.locator("[data-run]").click(); };
  await pid("20", "0", "4");
  await expect(t.locator("[data-st]")).toHaveText("асып кету 3,6% · орнығу жоқ · соңғы қате 10,0 см");
  await expect(t.locator("[data-msg]")).toContainText("e = 2 / Kp = 10 см");
  await pid("2", "10", "0");
  await expect(t.locator("[data-st]")).toContainText("асып кету 1 933,7%");
  await pid("10", "10", "2");   // 5,60 с-та орнығады: «әлі тұрақтаған жоқ» деген хабар есепке қайшы болар еді
  await expect(t.locator("[data-msg]")).toContainText("алтыншы секундта ғана сыйды");
  await pid("10", "5", "4");
  await expect(t.locator("[data-msg]")).toHaveText("Мақсатқа жеттің: робот дәл әрі уақытында тоқтайды.");   // 8% асып кетеді: «тербеліссіз» емес
  await page.reload();
  await expect(t.locator("[name=ki]")).toHaveValue("5");
  await expect(t.locator("[data-st]")).toContainText("орнығу 2,70 с");
  await page.goto("academy/robotics/r03.html");
  t = page.locator('[data-tool="arm"]');
  await expect(t.locator("[data-st]")).toHaveText("Ұшы: x = 0,866 м, y = 1,200 м. Иыққа дейін 1,480 м");
  const f = t.locator("[name=t1n]");
  for (const [v, w, m] of [["57,1", "57,1", ""], ["-45.5", "−45,5", ""], ["abc", "−45,5", "санмен жаз"], ["999", "180", "Шеткі мәні алынды"]]) {
    await f.fill(v); await f.press("Tab");
    await expect(f).toHaveValue(w);
    await expect(t.locator("[data-lim]")).toContainText(m);
  }
  await page.goto("academy/robotics/r06.html");
  t = page.locator('[data-tool="kalman"]');
  await expect(t.locator("[data-kv]")).toContainText("әлі емес");
  await t.getByRole("button", { name: "Мысалдағы q мен r" }).click();
  await expect(t.locator("[data-kv]")).toContainText("0,913 м");
  await expect(t.locator("[data-kv]")).toContainText("0,716 → 0,146");
  expect((await store(page, "ao17:robotics")).kalman).toMatchObject({ q: 0.1, r: 4, goal: true });
  await page.goto("academy/robotics/r08.html");
  t = page.locator('[data-tool="detect"]');
  await t.locator("[name=score]").fill("1");
  await expect(t.locator("[data-kv]")).toContainText("есептелмейді (0 / 0)");
  expect(errors).toEqual([]);
});

test("Quantum: Гровер итерациясы ықтималдықты өсіреді; N = 8 үшін 2, N = 16 үшін 3 итерация", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("academy/quantum/q03.html");
  const t = page.locator('[data-tool="grover"]');
  await t.locator("[name=n]").selectOption("3");
  await expect(t.locator("[data-st]")).toContainText("0 итерация: белгіленгенді табу ықтималдығы 12,5%");
  await t.locator("[data-it]").click();
  await t.locator("[data-it]").click();
  await expect(t.locator("[data-st]")).toContainText("2 итерация: белгіленгенді табу ықтималдығы 94,5%");
  await t.locator("[name=a3]").fill("6");
  await t.locator("[name=a4]").fill("3");
  await t.locator("[data-check]").click();
  await expect(t.locator("[data-msg]")).toContainText("Әлі емес");
  await t.locator("[name=a3]").fill("2");
  await t.locator("[data-check]").click();
  await expect(t.locator("[data-msg]")).toContainText("Дұрыс");
  expect((await store(page, "ao17:quantum")).grover.ok).toBe(true);
  expect(errors).toEqual([]);
});

test("Quantum: 40 гейтте күй секірмейді; шатасу мен рет дұрыс айтылады; жүгірткілердің атауы бар, сандар қазақша жазылады", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("academy/quantum/q01.html");
  let t = page.locator('[data-tool="qubit"]');
  for (const g of ["H", "T", "H"]) await t.locator(`[data-g=${g}]`).click();
  await expect(t.locator("[data-amp]")).toContainText("α = 0,854 + 0,354i; β = 0,146 − 0,354i");
  for (let i = 3; i < 40; i++) await t.locator("[data-g=Z]").click();
  await expect(t.locator("[data-seq]")).toContainText("Тізбек толды: ең көбі 40 гейт");
  await expect(t.locator("[data-g=X]")).toBeDisabled();
  expect((await store(page, "ao17:quantum")).qubit.seq.slice(0, 3)).toEqual(["H", "T", "H"]);
  await t.locator("[data-undo]").click();
  await expect(t.locator("[data-g=X]")).toBeEnabled();
  // пернетақтамен: ұяшық қайта салынса да, фокус сол жерде қалады
  await page.goto("academy/quantum/q02.html");
  t = page.locator('[data-tool="circuit"]');
  await t.locator('[data-q="0"][data-k="0"]').focus();
  await page.keyboard.press("Enter");
  await expect(t.locator('[data-q="0"][data-k="0"]')).toBeFocused();
  await expect(t.locator("[data-msg]")).toContainText("Шатасу жоқ");
  for (let i = 0; i < 4; i++) await t.locator('[data-q="0"][data-k="1"]').click();
  await expect(t.locator("[data-msg]")).toContainText("2-бағанда CNOT толық емес");
  for (let i = 0; i < 5; i++) await t.locator('[data-q="1"][data-k="1"]').click();
  await expect(t.locator("[data-msg]")).toContainText("Шатасқан кубиттер: q0, q1");
  // 7⁸ mod 15 = 1, бірақ рет 8 емес, 4
  await page.goto("academy/quantum/q06.html");
  t = page.locator('[data-tool="shor"]');
  await t.locator("[name=y]").fill("32");
  await expect(t.locator("[data-cf]")).toContainText("бұл ең кіші дәреже емес: рет 4, ал 8 - оның еселігі");
  await t.locator("[name=y]").fill("64");
  await expect(t.locator("[data-cf]")).toContainText("рет табылды ✓");
  await expect(t.locator("[data-cf]")).toContainText("64/256 = 1/4");
  await expect(t.locator("[data-cf]")).toContainText("7⁴ mod 15 = 1");
  await t.locator("[name=y]").fill("0");
  await expect(t.locator("[data-cf]")).toContainText("y = 0 рет туралы ештеңе айтпайды");
  // 25 = 5²: ешбір a көбейткіш бермейді, «басқа a таңда» деген кеңес жалған болар еді
  await t.locator("[name=N]").fill("25");
  await expect(t.locator("[data-sum]")).toContainText("N = 25 үшін ешбір a жарамайды");
  await t.locator("[name=N]").fill("46");
  await expect(t.locator("[data-sum]")).toHaveText("N өрісіне 3 пен 45 аралығындағы бүтін сан жаз.");
  // жазылуы өзгеше, бірақ сол күй: −0,707|0⟩ + 0,707|1⟩; таңдалған өлшемнің жолы белгіленген
  await page.goto("academy/quantum/q05.html");
  t = page.locator('[data-tool="teleport"]');
  for (const [n, v] of [["th", "90"], ["ph", "180"]]) await t.locator(`[name=${n}]`).evaluate((r, x) => { r.value = x; r.dispatchEvent(new Event("input", { bubbles: true })); }, v);
  await t.locator('[data-m="1"]').click();
  await expect(t.locator("[data-kv]")).toContainText("күй жетті");
  await expect(t.locator("[data-why]")).toContainText("жаһандық фаза ғана");
  await expect(t.locator("[data-tb] tr.on")).toContainText("01");
  await page.goto("academy/quantum/q08.html");
  t = page.locator('[data-tool="repeater"]');
  await expect(t.getByRole("slider", { name: "Талшықтың шығыны α" })).toHaveAttribute("aria-valuetext", "0,20 дБ/км");
  await expect(t.locator("[data-kv]")).toContainText(/3\s169 жыл/);
  await expect(t.locator("[data-kv]")).toContainText(/1,00\s·\s10⁻¹⁸%/);
  expect(errors).toEqual([]);
});

test("Future Systems: бағдаршам 60 с циклде 31 с жасылмен мақсатқа жетеді; орбитаның төрт есебі", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("academy/future/f01.html");
  const t = page.locator('[data-tool="traffic"]');
  await t.locator("[name=c]").selectOption("60");
  await t.locator("[name=g]").evaluate((r) => { r.value = "31"; r.dispatchEvent(new Event("input", { bubbles: true })); r.dispatchEvent(new Event("change", { bubbles: true })); });
  await expect(t.locator("[data-st]")).toContainText("15,5 с");
  await expect(t.locator("[data-msg]")).toContainText("Мақсатқа жеттің");
  expect((await store(page, "ao17:future")).traffic.ok).toBe(true);
  await page.goto("academy/future/f03.html");
  const o = page.locator('[data-tool="orbit"]');
  for (const [i, v] of ["92,6", "7,5", "35 786", "15,05"].entries()) await o.locator(`[name=a${i}]`).fill(v);
  await o.locator("[data-check]").click();
  await expect(o.locator("[data-msg]")).toContainText("Төрт есеп те дұрыс");
  expect((await store(page, "ao17:future")).orbit.ok).toBe(true);
  expect(errors).toEqual([]);
});

test("Future Systems: әр құралдың сөйлемі күйді дұрыс оқиды, бастапқы сандары сабақпен бірдей, қате сан үнсіз қабылданбайды", async ({ page }) => {
  const errors = collectErrors(page);
  const open = async (lid, tool) => { await page.goto(`academy/future/${lid}.html`); return page.locator(`[data-tool="${tool}"]`); };
  let t = await open("f01", "traffic");
  await expect(t.locator("[data-msg]")).toContainText("Солтүстік-оңтүстік жасылы келетін көлікке жетпейді");
  await t.locator("[name=c]").selectOption("80");   // 40 с жасыл: сыйымдылық дәл жетеді, кезек өспейді, бірақ күту 20,1 с
  await t.locator("[name=g]").fill("40");
  await expect(t.locator("[data-st]")).toContainText("20,1 с");
  await expect(t.locator("[data-msg]")).toHaveText("Кезек өспейді, бірақ көлік орта есеппен мақсаттағыдан ұзақ күтеді.");
  t = await open("f02", "solar");
  await expect(t.locator("[data-st]")).toContainText("40,9% (965 кВт·сағ) · баға 20,0 млн ₸");
  await expect(t.locator("[data-msg]")).toContainText("731 кВт·сағ");
  t = await open("f03", "orbit");
  await expect(t.locator("[data-st]")).toContainText("Период 92,6 мин · жылдамдық 7,67 км/с · тәулігіне 15,56 айналым");
  await t.locator("[name=alt]").fill("35 786");
  await expect(t.locator("[data-st]")).toContainText("23,93 сағ");
  await t.locator("[name=alt]").fill("0");
  await expect(t.locator("[data-lim]")).toContainText("200 км мен 36 000 км аралығында");
  await t.locator("[name=alt]").fill("биік");
  await expect(t.locator("[data-lim]")).toContainText("санмен жаз");
  await t.locator("[name=a0]").fill("92,6 мин");
  await t.locator("[name=a1]").fill("7.5");
  await t.locator("[name=a2]").fill("400");
  await t.locator("[data-check]").click();
  await expect(t.locator("[data-r]")).toHaveText(["Тек сан жаз, бірлігін жазба", "✓ Дұрыс", "✗ Әлі емес", "Жауабы жазылмаған"]);
  await page.reload();
  await expect(t.locator("[name=a1]")).toHaveValue("7.5");
  await expect(t.locator("[data-o=s]")).toHaveText("200 км");
  t = await open("f04", "lake");
  await expect(t.locator("[data-st]")).toContainText("10-жылы 84% (42,2 км³) · 20-жылы 44% (21,9 км³)");
  t = await open("f05", "sir");
  await expect(t.locator("[data-kv]")).toContainText("312 358 адам, 66-күн");
  await t.locator("[name=v]").fill("67");
  await expect(t.locator("[data-msg]")).toContainText("Эпидемия өспейді");
  await t.locator("[name=v]").fill("66");   // R0 · S/N = 1,02: шыңы екі жылға сыймайды
  await expect(t.locator("[data-msg]")).toContainText("шыңына әлі жеткен жоқ");
  t = await open("f06", "route");
  await t.locator('[data-l="1"]').click({ force: true });   // сызбадағы A-C көшесі: батырмамен бірдей
  await expect(t.locator('[data-e="1"]')).toHaveAttribute("aria-pressed", "true");
  await expect(t.locator("[data-msg]")).toContainText("2 мин ұзарды");
  await t.locator("[name=a4]").selectOption("E-F");   // кеңес сол сұрақтың өзіне айтылады
  await t.locator("[data-check]").click();
  await expect(t.locator('li[data-i="4"] [data-r]')).toContainText("кезекпен жауып");   // сұрақтың өз кеңесі (future_m2.py, h)
  t = await open("f07", "grid");
  await t.locator("[data-nobat]").click();
  await expect(t.locator("[data-kv]")).toContainText("803,8 МВт·сағ");
  await expect(t.locator("[data-kv]")).toContainText("1 435,8 МВт·сағ");
  await expect(t.locator("[data-msg]")).toHaveText("Желіден ең көп алынатын сағат - 19:00 (94,0 МВт). Ең көп тасталатын сағат - 12:00 (60,0 МВт).");
  t = await open("f08", "ev");
  await expect(t.locator("[data-kv]")).toContainText("3 200 кВт, 19:00");
  await expect(t.locator("[data-msg]")).toHaveText("Шың сағаты - 19:00: үйлер 1 100 кВт, көліктер 2 100 кВт. Трансформатордан асқаны: 700 кВт.");
  await expect(t.locator("[name=len]")).toHaveAttribute("min", "3");   // 7 кВт зарядтағыш 15 кВт·сағ-ты 3 сағаттан тез бермейді
  expect(errors).toEqual([]);
});

const MODS = {
  2: [["world", "w05", "unit"], ["world", "w06", "abtest"], ["agi", "a05", "bigram"], ["agi", "a06", "fit"], ["robotics", "r05", "odo"],
    ["robotics", "r06", "kalman"], ["quantum", "q05", "teleport"], ["quantum", "q06", "shor"], ["future", "f05", "sir"], ["future", "f06", "route"]],
  3: [["world", "w07", "bayes"], ["world", "w08", "queue"], ["agi", "a07", "value"], ["agi", "a08", "bandit"], ["robotics", "r07", "conv"],
    ["robotics", "r08", "detect"], ["quantum", "q07", "lwe"], ["quantum", "q08", "repeater"], ["future", "f07", "grid"], ["future", "f08", "ev"]],
};
for (const [mod, NEW] of Object.entries(MODS)) test(`${mod}-модуль: он жаңа құралдың тапсырмалары беттегі деректермен шешіледі, қате жауап белгіленеді, нәтиже сақталады`, async ({ page }) => {
  await blockFonts(page.context());
  const errors = collectErrors(page);
  for (const [id, lid, tool] of NEW) {
    await page.goto(`academy/${id}/${lid}.html`);
    const html = read(`academy/${id}/${lid}.html`);
    const tasks = JSON.parse(html.match(/id="mk-data">([\s\S]*?)<\/script>/)[1]).tasks;
    expect(tasks.length, lid).toBeGreaterThanOrEqual(4);
    const box = page.locator(`[data-tool="${tool}"] [data-tasks]`);
    const first = box.locator("[name=a0]");
    if (tasks[0].opts) await first.selectOption(tasks[0].opts.find(([v]) => v !== String(tasks[0].a))[0]);
    else await first.fill(String(Number(tasks[0].a) + 1000));
    await box.locator("[data-check]").click();
    await expect(box.locator('li[data-i="0"]'), lid).toHaveClass(/is-no/);
    for (const [i, t] of tasks.entries()) {
      const el = box.locator(`[name=a${i}]`);
      if (t.opts) await el.selectOption(String(t.a)); else await el.fill(String(t.a).replace(".", ","));
    }
    await box.locator("[data-check]").click();
    await expect(box.locator("[data-n]"), lid).toContainText(`${tasks.length} / ${tasks.length}`);
    expect((await store(page, ACAD[id].key))[tool].ok, lid).toBe(true);
  }
  expect(errors).toEqual([]);
});

test("360px: көлденең жылжу жоқ; академия беттері мен бір сабақ axe тексерісінен өтеді", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  // .reveal тақырыптары кіру анимациясында жартылай мөлдір: axe контрастты анимация ортасында өлшемесін
  await page.emulateMedia({ reducedMotion: "reduce" });
  await blockFonts(page.context());
  for (const u of [...Object.keys(ACAD).map((id) => `academy/${id}/index.html`), "academy/quantum/q02.html", "academy/robotics/r04.html", "academy/future/f06.html", "academy/agi/a06.html"]) {
    await page.goto(u);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), u).toBeLessThanOrEqual(0);
    await page.addScriptTag({ content: AXE });
    const v = await page.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
      .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
    expect(v, u).toEqual([]);
  }
});
