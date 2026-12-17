// © 2026 AO17 командасы. All Rights Reserved.
// Мұғалім тесттерінің таза функциялары (assets/js/ao-quiz.js): тексеру, мәтіннен импорт, талдау, журнал.
// Бағаны сервер қояды (supabase/platform.sql, supabase/platform_quiz_test.sql); мұнда - интерфейстің есептері.
// node --test tests/academy/quiz.test.js
const test = require("node:test");
const assert = require("node:assert");
const path = require("path");
const Q = require(path.join(__dirname, "../../assets/js/ao-quiz.js"));

const QS = [
  { id: "a", type: "one", q: "2+2?", o: ["3", "4", "5"], a: 1, ex: "2+2=4" },
  { id: "b", type: "many", q: "Жай сандар?", o: ["2", "4", "5", "9"], a: [0, 2], pts: 2 },
  { id: "c", type: "text", q: "Астана?", a: ["Астана", "Astana"] },
  { id: "d", type: "num", q: "pi?", a: { v: 3.14, tol: 0.01 } },
];

test("check: дұрыс тест қатесіз, қателері нөмірімен (дерекқордағыдай)", () => {
  assert.deepStrictEqual(Q.check(QS), []);
  const e = Q.check([{ id: "a", type: "one", q: "x", o: ["1"], a: 0 }, { id: "a", type: "text", q: "y", a: ["z"] }, { id: "c", type: "num", q: "z", a: { v: "1" } }]);
  assert.deepStrictEqual(e.map((x) => [x.i, x.msg]), [[1, "2-8 нұсқа керек"], [2, "id қате не қайталанады"], [3, "дұрыс сан көрсетілмеген"]]);
  assert.strictEqual(Q.errText(e[0]), "1-сұрақ: 2-8 нұсқа керек");
  assert.strictEqual(Q.check([{ id: "a", type: "one", q: "x", o: ["1", "2"], a: 2 }])[0].msg, "дұрыс нұсқа белгіленбеген");
  assert.strictEqual(Q.check([{ id: "a", type: "text", q: "x", a: ["ok"], pts: 20 }])[0].msg, "ұпай 0.5-тен 10-ға дейін");
  assert.strictEqual(Q.check([{ id: "a", type: "many", q: "x", o: ["1", "2"], a: [] }])[0].msg, "дұрыс нұсқалар белгіленбеген");
  assert.strictEqual(Q.check("x")[0].msg, "сұрақтар массив болуы керек");
});

test("blank/newId: жаңа сұрақ бос id алады", () => {
  assert.strictEqual(Q.newId([{ id: "q1" }, { id: "q3" }]), "q2");
  assert.deepStrictEqual(Q.blank("num", []), { id: "q1", type: "num", q: "", a: { v: 0, tol: 0 } });
  assert.strictEqual(Q.blank("many", [{ id: "q1" }]).id, "q2");
});

test("parse: бір, бірнеше, мәтін, сан, ұпай, түсіндірме, көп жолды сұрақ", () => {
  const r = Q.parse(`? 2+2 нешеге тең?
- 3
* 4
- 5
! Түсіндірме: екі мен екі

? (2) Жай сандарды белгілеңіз
* 2
- 4
* 5

? Қазақстанның астанасы
= Астана
= Astana

? π санының
  алғашқы екі таңбасы
# 3,14 ± 0,01`);
  assert.deepStrictEqual(r.errors, []);
  assert.strictEqual(r.questions.length, 4);
  const [a, b, c, d] = r.questions;
  assert.deepStrictEqual(a, { id: "q1", q: "2+2 нешеге тең?", type: "one", o: ["3", "4", "5"], a: 1, ex: "Түсіндірме: екі мен екі" });
  assert.deepStrictEqual([b.type, b.a, b.pts], ["many", [0, 2], 2]);
  assert.deepStrictEqual([c.type, c.a], ["text", ["Астана", "Astana"]]);
  assert.deepStrictEqual([d.type, d.a, d.q], ["num", { v: 3.14, tol: 0.01 }, "π санының\nалғашқы екі таңбасы"]);
  assert.deepStrictEqual(Q.check(r.questions), []);
});

test("parse: қателер жол нөмірімен, дұрысы жоқ сұрақ", () => {
  const r = Q.parse("бос жол емес\n? x\n- a\n- b\n? y\n# abc");
  assert.deepStrictEqual(r.errors.map((e) => e.line), [1, 2, 6, 5]);   // 5-жол: сан жауабы қате болғандықтан сұрақ жауапсыз қалды
  assert.match(r.errors[1].msg, /дұрыс нұсқа белгіленбеген/);
  assert.match(Q.parse("").errors[0].msg, /сұрақ жоқ/);
});

test("serialize → parse: айналым өзгеріссіз", () => {
  const back = Q.parse(Q.serialize(QS)).questions;
  assert.deepStrictEqual(back.map((q) => [q.type, q.q, q.o, q.a, q.pts, q.ex]), QS.map((q) => [q.type, q.q, q.o, q.a, q.pts, q.ex]));
});

test("correct: сервердегі ережемен бірдей", () => {
  assert.ok(Q.correct(QS[0], 1));
  assert.ok(!Q.correct(QS[0], "1"));
  assert.ok(Q.correct(QS[1], [2, 0, 0]));
  assert.ok(!Q.correct(QS[1], [0, 2, 3]));
  assert.ok(Q.correct(QS[2], "  астана. "));
  assert.ok(!Q.correct(QS[2], "Алматы"));
  assert.ok(Q.correct(QS[3], "3,145"));
  assert.ok(Q.correct(QS[3], 3.13));
  assert.ok(!Q.correct(QS[3], "3.2"));
  assert.ok(!Q.correct(QS[3], "pi"));
  assert.strictEqual(Q.maxScore(QS), 5);
  assert.strictEqual(Q.answered(QS, { a: 0, b: [], c: " ", d: "1" }), 2);
});

test("answerText/correctText: оқуға ыңғайлы", () => {
  assert.strictEqual(Q.answerText(QS[1], [0, 3]), "2; 9");
  assert.strictEqual(Q.answerText(QS[0], null), "жауап жоқ");
  assert.strictEqual(Q.correctText(QS[1]), "2; 5");
  assert.strictEqual(Q.correctText(QS[2]), "Астана / Astana");
  assert.strictEqual(Q.correctText(QS[3]), "3.14 ± 0.01");
});

const M = [
  { user_id: "u1", display_name: "Ару", email: "a@x", attempts: [
    { submitted_at: "2026-12-01", score: 2, max: 5, answers: { a: 0, b: [0], c: "Алматы", d: "3" }, detail: { a: { got: 0, pts: 1 }, b: { got: 0, pts: 2 }, c: { got: 0, pts: 1 }, d: { got: 0, pts: 1 } } },
    { submitted_at: "2026-12-02", score: 5, max: 5, answers: { a: 1, b: [0, 2], c: "Астана", d: "3.14" }, detail: { a: { got: 1, pts: 1 }, b: { got: 2, pts: 2 }, c: { got: 1, pts: 1 }, d: { got: 1, pts: 1 } } }] },
  { user_id: "u2", display_name: "Бек", email: "b@x", attempts: [
    { submitted_at: "2026-12-01", score: 1, max: 5, answers: { a: 2, c: "алматы" }, detail: { a: { got: 0, pts: 1 }, b: { got: 0, pts: 2 }, c: { got: 1, pts: 1 }, d: { got: 0, pts: 1 } } }] },
  { user_id: "u3", display_name: "Сая", email: "s@x", attempts: [{ submitted_at: null, score: null }] },
  { user_id: "u4", display_name: "Тоқа", email: "t@x", attempts: [] },
];

test("stats: бастағаны, тапсырғаны, орташа, медиана, өткені", () => {
  const s = Q.stats(M, 70);
  assert.deepStrictEqual(s, { members: 4, started: 3, submitted: 2, avg: 60, median: 60, pass: 1, bins: [0, 1, 0, 0, 1] });
  assert.strictEqual(Q.best(M[0].attempts).score, 5);
});

test("items: дұрыс жауап пайызы және жиі қате (мұғалімнің қолмен ұпайы ескеріледі)", () => {
  const r = Q.items(QS, M);
  assert.deepStrictEqual(r.map((x) => [x.q.id, x.n, x.right, x.pct, x.blank]), [["a", 2, 1, 50, 0], ["b", 2, 1, 50, 1], ["c", 2, 2, 100, 0], ["d", 2, 1, 50, 1]]);
  assert.deepStrictEqual(r[0].wrong, { i: 2, t: "5", n: 1 });
  assert.deepStrictEqual(r[0].picks, [0, 1, 1]);
  assert.strictEqual(r[2].wrong, null);   // «алматы» қолмен қабылданды (got = pts): қате саналмайды
});

test("gradebook: оқушы × тест, басталғаны, орташа", () => {
  const g = Q.gradebook([{ id: 1, title: "Т1" }, { id: 2, title: "Т2" }], M.slice(0, 3),
    [{ assignment_id: 1, user_id: "u1", best: 5, max: 5 }, { assignment_id: 2, user_id: "u1", best: 3, max: 4 },
     { assignment_id: 1, user_id: "u2", best: null, max: null, in_progress: true }]);
  assert.deepStrictEqual(g.head, ["Оқушы", "Email", "Т1", "Т2", "Орташа, %"]);
  assert.deepStrictEqual(g.body, [["Ару", "a@x", 100, 75, 88], ["Бек", "b@x", "басталды", "", ""], ["Сая", "s@x", "", "", ""]]);
});

test("left/clock: сервер уақытымен", () => {
  const ends = "2026-12-15T10:10:00Z", now = Date.parse("2026-12-15T10:00:00Z");
  assert.strictEqual(Q.left(ends, now, 0), 600);
  assert.strictEqual(Q.left(ends, now, 60000), 540);   // клиент сағаты 1 мин артта
  assert.strictEqual(Q.left(ends, now + 3600e3, 0), 0);
  assert.strictEqual(Q.left(null, now, 0), null);
  assert.strictEqual(Q.clock(605), "10:05");
  assert.strictEqual(Q.clock(3725), "1:02:05");
});
