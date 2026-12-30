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
  // 0,7 + 0,1 − 0,8 жылжымалы нүктеде −1,1e-16: сабақтағы ереже бойынша z = 0 болса, жауап - 1
  const edge = A.neuronRows(0.7, 0.1, -0.8)[3];
  assert.deepStrictEqual([edge.z, edge.y], [0, 1]);
  assert.strictEqual(A.epoch([0.7, 0.1, -0.8], "and", 0.1).errs, 0);
  assert.deepStrictEqual(A.epoch([0.125, 0.2, -0.4], "and", 0.1), { w: [0.225, 0.3, -0.3], errs: 1 });   // үшінші таңба жоғалмайды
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

test("промпт: екі мағыналы сөздер алдамайды", () => {
  const C = [["role", "", ["ретінде", "сен ", "мұғалім", "сарапшы"]], ["task", "", ["түсіндір", "жаз", "тексер", "шығар", "тізім"]], ["context", "", ["сынып", "оқушы", "жас", "үшін"]],
    ["format", "", ["тізім", "тармақ"]], ["check", "", ["білмесең", "тексер", "ойдан шығарма", "дәлел"]]];
  const got = (t) => A.promptParts(t, C).filter((p) => p[1]).map((p) => p[0]);
  assert.deepStrictEqual(got("Жасанды интеллект деген не"), []);            // «жасанды» - жас емес
  assert.deepStrictEqual(got("Мұғаліміме хат жаз"), ["task"]);               // хат иесі - рөл емес
  assert.deepStrictEqual(got("Ойдан шығарма"), ["check"]);                   // «шығар» деген тапсырма емес
  assert.deepStrictEqual(got("Эссемді тексер"), ["task"]);                   // жалғыз «тексер» - шарт емес
  assert.deepStrictEqual(got("Мәтін жаз, фактісін тексер"), ["task", "check"]);
  assert.deepStrictEqual(got("5 қадамдық тізіммен"), ["format"]);
  assert.deepStrictEqual(got("Сен дәрігерсің"), ["role"]);
  assert.deepStrictEqual(got("Тарихшы ретінде 15 жасар балаға жаз"), ["role", "task", "context"]);
  assert.deepStrictEqual(got("Сенімсіз Түсіндірме Кесене"), []);
  assert.deepStrictEqual(got("Жасушаның құрылысын түсіндір"), ["task"]);     // «жасуша» - жас емес
  assert.deepStrictEqual(got("Сіз тарих мұғалімісіз. Маған кеңес беріңіз"), ["role", "task"]);
  assert.deepStrictEqual(got("Эссе жазыңыз"), ["task"]);
  assert.deepStrictEqual(got("Эссе жоспарын құр"), ["task"]);
});

test("промпт: пішім - жауаптың түрі, тақырыптың сөзі емес", () => {
  const C = [["format", "", ["кесте", "тізім", "тармақ", "сөйлем", "сөз", "абзац", "қадам", "мысал"]]], ok = (t) => A.promptParts(t, C)[0][1];
  for (const t of ["Абайдың қара сөздерін түсіндір", "Менделеев кестесін түсіндір", "Сөйлемнің мүшелерін түсіндір", "Металдарды, мысалы темірді түсіндір"]) assert.ok(!ok(t), t);
  for (const t of ["100 сөзден аспасын", "үш сөйлеммен айт", "кестемен көрсет", "3 мысалмен", "екі мысал қос", "қарапайым сөзбен", "диалог түрінде", "5 қадамдық тізім"]) assert.ok(ok(t), t);
});

test("сан өрісі: үтір де, нүкте де, «−» де оқылады; қате мән хабармен ауысады", () => {
  const h = { dec: (x) => String(x).replace(".", ",") }, run = (v, whole) => { const out = []; return [A.lim(h, v, 1, 41, 3, "k", out, whole), out.length]; };
  assert.deepStrictEqual(run("2,5"), [2.5, 0]);
  assert.deepStrictEqual(run(" 2.5 "), [2.5, 0]);
  assert.deepStrictEqual(run("−2"), [1, 1]);
  assert.deepStrictEqual(run("99"), [41, 1]);
  assert.deepStrictEqual(run("2,4", true), [2, 1]);
  for (const v of ["", "abc", "1e5", "-", ",", null]) assert.deepStrictEqual(run(v), [3, 1], String(v));
});

test("тең қашықтық: таңдалмай қалған нүкте болжамды өзгерте ме", () => {
  const one = [[1, 0, "а"], [-1, 0, "ә"]], r1 = A.knn(one, [0, 0], 1);
  assert.deepStrictEqual(A.ties(one, [0, 0], r1), { rest: [1], sure: false });
  const three = [[1, 0, "а"], [0, 1, "а"], [2, 0, "ә"], [0, 2, "а"]], r3 = A.knn(three, [0, 0], 3);
  assert.deepStrictEqual(A.ties(three, [0, 0], r3), { rest: [3], sure: true });
  assert.deepStrictEqual(A.ties(three, [0, 0], A.knn(three, [0, 0], 1)).rest, [1]);
});
