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
