// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды.
// AO17 ЖИ сауаттылығы академиясының таза функциялары (assets/js/ailit.js): жақын көрші, перцептрон, Цезарь, жиілік талдауы, XOR, промпт.
// node --test tests/academy/ailit.test.js
const test = require("node:test");
const assert = require("node:assert");
const path = require("path");
const ROOT = path.join(__dirname, "../..");
require(path.join(ROOT, "assets/js/ailit.js"));
const A = globalThis.AO17AiLit, P = globalThis.AO17SkillPack;
const ABC = "аәбвгғдеёжзийкқлмнңоөпрстуұүфхһцчшщъыіьэюя";

test("жақын көрші: қашықтық, көпшілік дауыс, k-ның әсері", () => {
  assert.strictEqual(A.dist([0, 0], [3, 4]), 5);
  const pts = [[1, 1, "a"], [2, 1, "a"], [8, 8, "b"], [9, 8, "b"], [8, 9, "b"]];
  assert.strictEqual(A.knn(pts, [1.5, 1.2], 1).label, "a");
  assert.strictEqual(A.knn(pts, [7, 7], 3).label, "b");
  assert.strictEqual(A.knn(pts, [3, 3], 5).label, "b");   // үлкен k: алыстағы көпшілік жеңеді
  assert.strictEqual(A.knn(pts, [3, 3], 1).label, "a");
  assert.deepStrictEqual(A.knn(pts, [7, 7], 3).votes, { b: 3 });
});

test("перцептрон: ЖӘНЕ мен НЕМЕСЕ үйренеді, XOR үйренбейді", () => {
  const fit = (target) => {
    let w = [0, 0, 0];
    for (let e = 0; e < 50; e++) { const r = A.epoch(w, target, 0.1); w = r.w; if (!r.errs) return true; }
    return false;
  };
  assert.ok(fit("and"));
  assert.ok(fit("or"));
  assert.ok(!fit("xor"));
  const rows = A.neuronRows(0.6, 0.6, -1);
  assert.deepStrictEqual(rows.map((r) => r.y), A.GATES.and);   // сабақтағы Ақмаралдың мысалы
  assert.ok(Math.abs(rows[3].z - 0.2) < 1e-9);
});

test("Цезарь: шифр мен ашу, бас әріп пен белгілер сақталады, жиілік кілтті табады", () => {
  const msg = "Сәлем, ертең кітапханада кездесеміз! Ана мен бала қалаға барады.";
  const c = A.caesar(msg, 3, ABC);
  assert.notStrictEqual(c, msg);
  assert.strictEqual(A.caesar(c, -3, ABC), msg);
  assert.strictEqual(A.caesar("Аа!", 1, ABC), "Әә!");
  assert.strictEqual(A.caesar("я", 1, ABC), "а");
  assert.ok(A.guesses(c, ABC).includes(3));
  assert.strictEqual(A.freq(msg, ABC)[0][0], "а");
});

test("XOR: сол кілт қайта ашады, байттар он алтылық түрде", () => {
  const b = A.bytes("AO17"), c = A.xor(b, "кілт");
  assert.notDeepStrictEqual(c, b);
  assert.deepStrictEqual(A.xor(c, "кілт"), b);
  assert.strictEqual(A.hex(b), "41 4f 31 37");
});

test("промпт: бес бөлік танылады, пакеттің ережелері", () => {
  const parts = [["role", "", ["ретінде", "мұғалім"]], ["task", "", ["түсіндір"]], ["context", "", ["сынып"]], ["format", "", ["тармақ"]], ["check", "", ["білмесең"]]];
  const all = A.promptParts("Сен мұғалімсің. 7-сынып оқушысына 5 тармақпен түсіндір. Білмесең, айт.", parts);
  assert.ok(all.every((p) => p[1]));
  assert.strictEqual(A.promptParts("Тарих туралы айт", parts).filter((p) => p[1]).length, 0);
  assert.strictEqual(P.spot({ spot: { score: 7 } }), true);
  assert.strictEqual(P.spot({ spot: { score: 6 } }), false);
  assert.strictEqual(P.honest({ honest: { score: 8 } }), false);   // ашықтық жазбасы да керек
  assert.strictEqual(P.honest({ honest: { score: 8, noteOk: true } }), true);
});
