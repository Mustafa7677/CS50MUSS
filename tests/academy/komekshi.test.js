// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды.
// AO17 «Мұғалімнің көмекшісі» (assets/js/ao-komekshi.js): тест банкінен таңдау, екі нұсқа, жауап кілті, ҚМЖ, банктің HTML-ін тазарту.
// node --test tests/academy/komekshi.test.js
const test = require("node:test");
const assert = require("node:assert");
const path = require("path");
const ROOT = path.join(__dirname, "../..");
globalThis.window = globalThis;
require(path.join(ROOT, "assets/data/quiz.js"));
require(path.join(ROOT, "assets/js/ao-komekshi.js"));
const K = globalThis.AO17Komekshi, BANK = globalThis.CS50KZ_QUIZ;

test("тақырыптар: әр курстың лекциялары, сұрақ саны", () => {
  const x = K.topics(BANK, "x");
  assert.ok(x.length >= 10);
  assert.strictEqual(x[0].url, "lectures/week-0.html");
  const py = K.topics(BANK, "python");
  assert.ok(py.every((t) => t.url.startsWith("python/lectures/") && t.n > 0));
  assert.strictEqual(K.topics(BANK, "nope").length, 0);
});

test("таңдау: бір нөмір - бір құжат, қайталанбайды, дұрыс жауап араластырғаннан кейін де дұрыс", () => {
  const a = K.pick(BANK, "x", ["lectures/week-1.html"], 5, 42), b = K.pick(BANK, "x", ["lectures/week-1.html"], 5, 42);
  assert.deepStrictEqual(a, b);
  assert.notDeepStrictEqual(K.pick(BANK, "x", ["lectures/week-1.html"], 5, 43), a);
  assert.strictEqual(a.length, 5);
  assert.strictEqual(new Set(a.map((q) => q.q)).size, 5);
  for (const q of a) {
    const src = BANK.find((s) => s.q === q.q && s.u === q.u);
    assert.strictEqual(q.o[q.a], src.o[src.a], q.q);
    assert.deepStrictEqual([...q.o].sort(), [...src.o].sort());
  }
  const all = K.pick(BANK, "x", ["lectures/week-0.html"], 999, 1);
  assert.strictEqual(all.length, BANK.filter((q) => !q.c && q.u.startsWith("lectures/week-0.html")).length);   // бар сұрақтан артық емес
});

test("екі нұсқа: сұрақтар бірдей, реті басқа, кілттер өз нұсқасына сай", () => {
  const qs = K.pick(BANK, "python", ["python/lectures/week-2.html"], 8, 7), v = K.variants(qs, 7);
  assert.deepStrictEqual(v.A, qs);
  assert.deepStrictEqual(v.B.map((q) => q.q).sort(), qs.map((q) => q.q).sort());
  assert.notDeepStrictEqual(v.B.map((q) => q.q), qs.map((q) => q.q));
  for (const q of v.B) { const s = qs.find((x) => x.q === q.q); assert.strictEqual(q.o[q.a], s.o[s.a]); }
  assert.match(K.keyOf(v.A), /^1[A-F]  2[A-F]/);
});

test("ҚМЖ: кезеңдердің уақыты сабақтың ұзақтығына тең, мақсат пен критерий бар", () => {
  const qs = K.pick(BANK, "x", ["lectures/week-2.html"], 6, 3);
  for (const m of [40, 45, 80]) {
    const p = K.lessonPlan({ title: "2-апта: Массивтер", topics: [{ t: "Массив" }, { t: "Жол" }] }, qs, m);
    assert.strictEqual(p.stages.reduce((s, x) => s + x[1], 0), m);
    assert.strictEqual(p.stages.length, 6);
    assert.ok(p.goals.length === 3 && p.criteria.length === 3 && p.diff.length === 2);
    assert.deepStrictEqual(p.terms, ["Массив", "Жол"]);
  }
  assert.strictEqual(K.lessonPlan({ title: "t" }, qs, 5).minutes, 30);
});

test("банктің HTML-і: code қалады, скрипт пен атрибут мәтінге айналады", () => {
  assert.strictEqual(K.safe("<code>x</code> <b>y</b>"), "<code>x</code> <b>y</b>");
  assert.strictEqual(K.safe('<span class="k">z</span>'), "<span>z</span>");
  assert.strictEqual(K.safe("<script>alert(1)</script>"), "&lt;script&gt;alert(1)&lt;/script&gt;");
  assert.strictEqual(K.safe('<img src=x onerror=a>'), "&lt;img src=x onerror=a&gt;");
  for (const kind of ["work", "exit", "test", "plan"]) {
    const qs = K.pick(BANK, "x", ["lectures/week-0.html"], 5, 9);
    const h = K.render(kind, { school: "<b>Мектеп</b>", cls: "7А" }, qs, { label: "0-апта", title: "0-апта: Scratch" }, 9);
    assert.ok(!h.includes("<b>Мектеп</b>"), kind);
    assert.ok(h.includes("km-key"), kind);
  }
});

// ---------------------------------------------------------------- академия сабағының жоспары
const fs = require("fs");
const C = require(path.join(ROOT, "assets/js/ao-wings-class.js"));
const IDS = fs.readdirSync(path.join(ROOT, "academy")).filter((d) => fs.existsSync(path.join(ROOT, "academy", d, "plan.js")));
IDS.forEach((d) => require(path.join(ROOT, "academy", d, "plan.js")));
const PLAN = globalThis.AO17Plan;

test("сабақ жоспары: әр академияның әр сабағына 45 және 20 минут, бос орын мен «undefined» жоқ", () => {
  let wings = 0, plain = 0;
  for (const aid of IDS) for (const L of PLAN[aid].lessons) for (const min of [45, 20]) {
    const P = K.wingPlan(aid, L, min, C), at = `${aid}/${L.id} ${min}`;
    assert.strictEqual(P.rows.reduce((s, r) => s + r[1], 0), min, at);
    assert.ok(P.rows.length >= (min === 45 ? 5 : 4) && P.rows.every((r) => r.every((x) => x !== "" && x !== undefined)), at);
    assert.ok(P.goal && P.mat.length && P.easy.length && P.hard.length && P.home.length, at);
    assert.ok(fs.existsSync(path.join(ROOT, P.url)), at + ": " + P.url);
    assert.ok(P.exit.length <= 3 && P.exit.every((q) => q[1][q[2]]), at);
    assert.ok(P.rows.every((r) => r.length === 8 && r[7].startsWith(P.url)), at + ": бағалау, ресурс және мекенжайы");
    // Тізбектегі нүктелер қосарланбайды («time.; Only», «for one..»); мұғалімге «сіз» деп айтылады; сан мен бірлік арасы таза
    const say = [...P.rows.map((r) => r[2]), ...P.easy, ...P.hard, ...P.mat].join("\n");
    assert.ok(!/\.;|[^.]\.\.(?![.\d])|;\.(?!\.)/.test(say), at + ": " + (say.match(/.{20}(?:\.;|[^.]\.\.(?![.\d])|;\.).{0,20}/) || [""])[0]);
    assert.ok(/^Мақсатты оқытыңыз/.test(P.rows[0][2]) && P.mat[0].endsWith("жүктеп алыңыз"), at);
    assert.ok(!/жауабы \d{4,}| \)/.test(say), at);
    const h = K.sheetHtml(P, {}, PLAN[aid].kk);
    assert.ok(!/undefined|\[object|[—–]|:\d\d\.\d/.test(h), at + ": " + (h.match(/.{30}(?:undefined|\[object|[—–]).{30}/) || [""])[0]);
    if (L.w) wings++; else plain++;
  }
  assert.ok(wings > 0 && plain > 0);
});

test("жоспар қадамдары «Тақта режимімен» бір: аты, реті, минуты; форматы жоқ сабақта фильм де, комикс те аталмайды", () => {
  const L = PLAN.business.lessons[0], P = K.wingPlan("business", L, 45, C), have = C.ORDER.filter((k) => k !== "fig" || L.w.fig);
  assert.deepStrictEqual(P.rows.map((r) => [r[0], r[1]]), C.schedule(C.picks(have, 45, L.w.s[2]), 45, L.w.f[1], L.w.s[2]).map(([k, m]) => [C.STEPS[k][0], m]));
  assert.ok(P.rows.some((r) => r[2].includes(L.w.f[0])) && P.rows.some((r) => r[4] === L.w.s[3]));
  const N = PLAN.security.lessons[0], S = K.wingPlan("security", N, 45, C);
  assert.ok(!/фильм|комикс|жағдаят/i.test(JSON.stringify(S.rows)));
});

test("ҚМЖ пішіні: бағандардың реті, мұғалім толтыратын бос жолдар ештеңе ойдан қоспайды", () => {
  const cols = (h) => [...h.matchAll(/<th scope="col">([^<]+)/g)].map((x) => x[1]), want = ["Кезең, уақыт", "Педагогтің әрекеті", "Оқушының әрекеті", "Бағалау", "Ресурстар"];
  const sheet = K.sheetHtml(K.wingPlan("business", PLAN.business.lessons[0], 45, C), { teacher: "А. <b>", date: "2027-01-15" }, "Бизнес");
  const course = K.render("plan", { cls: "7А" }, K.pick(BANK, "x", ["lectures/week-0.html"], 5, 9), { label: "0-апта", title: "0-апта" }, 9);
  for (const h of [sheet, course]) {
    assert.deepStrictEqual(cols(h), want);
    for (const l of ["Бөлім", "Қатысқандар / қатыспағандар", "Оқу бағдарламасына сәйкес оқыту мақсаты (коды)"]) assert.ok(h.includes(`contenteditable="true" role="textbox" spellcheck="false" aria-label="${l}"></span>`), l);
  }
  assert.ok(sheet.includes("15.01.2027") && sheet.includes("А. &lt;b&gt;"));
  assert.ok(K.lessonPlan({ title: "t" }, new Array(6).fill({ q: "" }), 45).criteria.some((x) => x === "Кемінде 5 тест сұрағына дұрыс жауап береді"));
  // Лекцияның тұрақты бөлімі, қадамы, сұрағы - ұғым емес; тесттің сұрақ саны критерийге сай; лекцияның мекенжайы жазылмай, сілтеме болады
  const M = K.lessonPlan({ title: "t", url: "math/lectures/a.html", topics: ["Сабақ мақсаттары", "1-қадам. Тыңда: таныстық", "Неге керек?", "Туынды", "Жиі қателер"].map((t) => ({ t })) }, new Array(3).fill({ q: "" }), 45);
  assert.deepStrictEqual(M.terms, ["Туынды"]);
  assert.ok(M.stages[4][2].startsWith("3 сұрақтан") && M.criteria[2].startsWith("Кемінде 3 ") && !M.stages[2][2].includes("Жиі қателер"));
  assert.ok(!/Алдыңғы сабақ бойынша/.test(M.stages[1][2]));
  const link = K.render("plan", {}, K.pick(BANK, "x", ["lectures/week-0.html"], 5, 9), { title: "0", url: "lectures/week-0.html" }, 9);
  assert.ok(link.includes('<a href="lectures/week-0.html">AO17 лекциясы</a>'));
  // Мектебі жазылмаған парақта жалаң «Мектеп» сөзі тұрмайды, сынып жолы бос қалады
  const none = K.render("work", {}, K.pick(BANK, "x", ["lectures/week-0.html"], 3, 9), { label: "x" }, 9);
  assert.ok(!none.includes(">Мектеп<") && none.includes("Сыныбы:"));
  assert.match(K.render("work", { cls: "7А" }, K.pick(BANK, "x", ["lectures/week-0.html"], 3, 9), { label: "x" }, 9), /7А сыныбы/);
});

test("академия тесті жұмыс парағына жарайды: дұрыс жауабы сақталады, HTML мәтінге айналады", () => {
  const L = PLAN.business.lessons[0], b = K.bankOf(L, "b01").map((q) => Object.assign(q, { c: "x" })), qs = K.pick(b, "x", ["b01"], 30, 5);
  assert.strictEqual(qs.length, L.q.length + L.w.q.length);
  for (const q of qs) { const s = b.find((x) => x.q === q.q); assert.strictEqual(q.o[q.a], s.o[s.a]); }
  assert.strictEqual(K.bankOf({ t: "x", q: [["<b>a</b>", ["<i>1", "2"], 0, ""]] }, "u")[0].q, "&lt;b&gt;a&lt;/b&gt;");
  assert.ok(!K.sheetHtml(K.wingPlan("business", L, 20, C), { school: "<b>М</b>" }, "x").includes("<b>М</b>"));
  assert.deepStrictEqual(K.split([["a", 1], ["b", 1], ["c", 1]], 20).reduce((s, x) => s + x[1], 0), 20);
});
