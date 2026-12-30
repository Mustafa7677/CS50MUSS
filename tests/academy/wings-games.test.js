// © 2026 AO17 командасы. All Rights Reserved.
// «Ойын» форматы (assets/js/ao-wings-games.js): таза логика - кезек, есеп, рет, топтар, елес ат, бөлім табу.
// node --test tests/academy/wings-games.test.js
const test = require("node:test");
const assert = require("node:assert");
const path = require("path");
const G = require(path.join(__dirname, "../..", "assets/js/ao-wings-games.js")).logic;

const seeded = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

test("кезек: қате сұрақ үш сұрақтан кейін қайта келеді, есепке бірінші жауап қана кіреді", () => {
  const R = G.round([0, 1, 2, 3, 4], 3);
  assert.strictEqual(R.cur(), 0);
  R.answer(false);
  assert.deepStrictEqual(R.queue, [1, 2, 3, 0, 4]);
  assert.strictEqual(R.state(0), "again");
  [1, 2, 3].forEach((id) => { assert.strictEqual(R.cur(), id); assert.ok(!R.again()); R.answer(true); });
  assert.strictEqual(R.cur(), 0);
  assert.ok(R.again());
  R.answer(false); R.answer(true); R.answer(true);
  assert.ok(R.done());
  assert.deepStrictEqual([R.score(), R.solved(), R.total], [4, 5, 5]);
  assert.strictEqual(R.first[0], false);
  assert.strictEqual(R.state(0), "late");
  assert.strictEqual(R.turns.length, 7);
  assert.strictEqual(R.answer(true), null);
});

test("кезек: соңғы сұрақ қате болса да раунд дұрыс жауапсыз бітпейді; тасты қолға алу ретті ғана өзгертеді", () => {
  const R = G.round(["a", "b"]);
  R.answer(true); R.answer(false);
  assert.ok(!R.done());
  assert.strictEqual(R.cur(), "b");
  R.answer(true);
  assert.ok(R.done());
  assert.strictEqual(R.score(), 1);
  const S = G.round([1, 2, 3]);
  assert.ok(S.take(3));
  assert.deepStrictEqual(S.queue, [3, 1, 2]);
  assert.ok(!S.take(9));
  assert.deepStrictEqual(S.first, {});
});

test("нәтиже: қанат шегі дәл 70%, дөңгелектелген пайыз емес", () => {
  assert.deepStrictEqual(G.result(7, 10), { ok: 7, total: 10, pct: 70, pass: true, need: 0 });
  assert.deepStrictEqual(G.result(16, 23), { ok: 16, total: 23, pct: 70, pass: false, need: 1 });   // 69,6%
  assert.deepStrictEqual(G.result(3, 5), { ok: 3, total: 5, pct: 60, pass: false, need: 1 });
  assert.deepStrictEqual(G.result(0, 0), { ok: 0, total: 0, pct: 0, pass: false, need: 0 });
  for (let n = 1; n < 15; n++) for (let k = 0; k <= n; k++) { const r = G.result(k, n); assert.strictEqual(r.pass, k * 10 >= n * 7); assert.strictEqual(r.pass, r.need === 0); if (!r.pass) assert.ok(G.result(k + r.need, n).pass && !G.result(k + r.need - 1, n).pass); }
});

test("керуен: бір қадам ауысса, қалғаны орнында саналады", () => {
  assert.deepStrictEqual(G.checkOrder([0, 1, 2, 3, 4]), { keep: [0, 1, 2, 3, 4], moved: [], ok: true });
  assert.deepStrictEqual(G.checkOrder([4, 0, 1, 2, 3]), { keep: [0, 1, 2, 3], moved: [4], ok: false });
  assert.deepStrictEqual(G.checkOrder([1, 2, 3, 0, 4]), { keep: [1, 2, 3, 4], moved: [0], ok: false });
  assert.strictEqual(G.checkOrder([4, 3, 2, 1, 0]).keep.length, 1);
  assert.strictEqual(G.checkOrder([1, 0, 3, 2]).keep.length, 2);
  // тексеру кез келген ретте аяқталады: ауысқанын орнына қойса, толық дұрыс
  const r = seeded(5);
  for (let k = 0; k < 50; k++) {
    const seq = G.shuffle([0, 1, 2, 3, 4, 5], r), c = G.checkOrder(seq);
    assert.deepStrictEqual(c.keep.concat(c.moved).sort(), [0, 1, 2, 3, 4, 5]);
    assert.ok(c.keep.every((x, i) => !i || c.keep[i - 1] < x));
  }
});

test("керуен: түсіндірме көрші қадамды айтады", () => {
  const s = ["А", "Ә", "Б"];
  assert.equal(G.place(s, 0), "ең бірінші қадам");
  assert.equal(G.place(s, 1), "«А» дегеннен кейін");
  assert.equal(G.place(s, 2), "ең соңғы қадам, «Ә» дегеннен кейін");
});

test("асық пен бес тас: дұрыс нұсқа әрқашан бар, қайталанбайды, бір артық анықтама", () => {
  const r = seeded(11), at = new Set();
  for (let k = 0; k < 60; k++) {
    const c = G.choices(7, k % 7, 4, r);
    assert.strictEqual(new Set(c).size, 4);
    assert.ok(c.includes(k % 7));
    at.add(c.indexOf(k % 7));
  }
  assert.strictEqual(at.size, 4);
  const p = G.pairs(7, 5, r);
  assert.strictEqual(p.stones.length, 5);
  assert.strictEqual(p.defs.length, 6);
  assert.ok(p.defs.includes(p.extra) && !p.stones.includes(p.extra));
  assert.deepStrictEqual(G.pairs(5, 5, r).extra, -1);
});

test("арқан: топтар алма-кезек, қайта келген сұрақ сол топта, арқанды тек бірінші жауап жылжытады", () => {
  const M = G.duel(["a1", "a2"], ["b1", "b2"], 3);
  assert.strictEqual(M.team, 0);
  M.answer(false);                       // a1 қате
  assert.strictEqual(M.team, 1);
  M.answer(true);                        // b1
  assert.strictEqual(M.pull(), 1);
  assert.strictEqual(M.cur(), "a2");
  M.answer(true); M.answer(true);        // a2, b2: екінші топ бітті
  assert.strictEqual(M.team, 0);
  assert.ok(M.again());
  assert.strictEqual(M.cur(), "a1");
  M.answer(true);
  assert.ok(M.done());
  assert.strictEqual(M.pull(), 1);
  assert.deepStrictEqual([M.score(), M.solved(), M.total], [3, 4, 4]);
  assert.strictEqual(M.answer(true), null);
});

test("арқан: сұрақтар екі топқа тең және бір түрден; сабақ тестінің сұрағы алынбайды", () => {
  const D = { quiz: Array(5).fill(["q", ["1", "2"], 0, []]), terms: Array(7).fill(["t", "t", "d", ""]), facts: Array(8).fill(["f", 1, "w"]), base: Array(4).fill(["base"]) };
  for (let s = 1; s < 20; s++) {
    const [a, b] = G.duelPool(D, 10, seeded(s));
    assert.strictEqual(a.length, 5);
    assert.strictEqual(b.length, 5);
    assert.deepStrictEqual(a.map((x) => x[0]), b.map((x) => x[0]));
    assert.strictEqual(new Set(a.concat(b)).size, 10);
    assert.ok(a.every((x) => /^[qt]/.test(x)));
  }
  const few = G.duelPool({ facts: D.facts }, 10, seeded(3));
  assert.deepStrictEqual(few.map((x) => x.length), [4, 4]);
  assert.deepStrictEqual(G.duelPool({}, 10), [[], []]);
});

test("бәйге: жүрістің ізі бір санға сыяды, аз жүріс әрқашан кіші сан", () => {
  const a = [true, false, true, true], b = [true, true, true], c = [true, true, false, true];
  [a, b, c].forEach((x) => assert.deepStrictEqual(G.unpackRun(G.packRun(x)), x));
  assert.ok(G.packRun(b) < G.packRun(a));
  assert.ok(G.packRun(c) < G.packRun(a), "жүріс саны тең болса, қатесі кеш болғаны озық");
  assert.strictEqual(G.packRun([]), null);
  assert.strictEqual(G.packRun(Array(27).fill(true)), null);
  assert.deepStrictEqual(G.unpackRun(G.packRun(Array(26).fill(false))), Array(26).fill(false));
  assert.ok(Number.isSafeInteger(G.packRun(Array(26).fill(false))));
  assert.strictEqual(G.unpackRun(90), null);   // кездейсоқ басқа сан бұзбайды
  assert.strictEqual(G.steps(a, 3), 2);
});

test("сақталған мән: бүлінген жазба жоқ деп саналады", () => {
  for (const v of [0, 55, 100]) assert.ok(G.valid("asyq", v));
  for (const v of [undefined, null, "90", "<b>", {}, [], NaN, -1, 101, 1e9]) assert.ok(!G.valid("asyq", v), String(v));
  assert.ok(G.valid("baige_run", G.packRun([true, false, true])));
  for (const v of [undefined, "x", 90, -5, {}, NaN]) assert.ok(!G.valid("baige_run", v), String(v));
});

test("қайталау сілтемесі: сирек сөзі сәйкес бөлім, ұқсастық болмаса ештеңе", () => {
  const S = [{ id: "s1", t: "Шешім емес, мәселе. Адамдар неден шаршайды, соны байқа" }, { id: "s2", t: "Мәселенің бес белгісі: нақты адам, жиі, ауыр, қазіргі амал" }, { id: "s3", t: "Мәселенің сөйлемі: кім, қашан, неден қиналады. Симптом мен себеп" }];
  assert.strictEqual(G.nearest("Симптом ба, себеп пе", S).id, "s3");
  assert.strictEqual(G.nearest("Қазіргі амалы бар ма, жиі ме, ауыр ма", S).id, "s2");
  assert.strictEqual(G.nearest("Квант кубиті", S), null);
  assert.strictEqual(G.nearest("", S), null);
});
