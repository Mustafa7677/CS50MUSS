// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды.
// AO17 «Олимпиадаға дайындық» (assets/js/ao-olimp.js, assets/data/olimp.js): вердикт, деңгейлердің қорытындысы, есептердің құрылымы.
// Эталон шешімдерді AO17 Judge-пен тексеру - python3 tools/olimp.py --check.
// node --test tests/academy/olimp.test.js
const test = require("node:test");
const assert = require("node:assert");
const path = require("path");
const ROOT = path.join(__dirname, "../..");
globalThis.window = globalThis;
require(path.join(ROOT, "assets/data/olimp.js"));
require(path.join(ROOT, "assets/js/ao-olimp.js"));
const O = globalThis.AO17Olimp, D = globalThis.AO17_OLIMP;

test("12 есеп, үш деңгей, әрқайсында мәтін, екі мысал және кемінде 5 тест", () => {
  assert.strictEqual(D.problems.length, 12);
  assert.deepStrictEqual(D.levels.map((l) => l[0]), ["district", "region", "republic"]);
  for (const lv of ["district", "region", "republic"]) assert.ok(D.problems.filter((p) => p.lvl === lv).length >= 3, lv);
  for (const p of D.problems) {
    for (const k of ["title", "topic", "text", "input", "output", "hint", "idea"]) assert.ok(p[k], `${p.id} ${k}`);
    assert.strictEqual(p.examples.length, 2, p.id);
    assert.deepStrictEqual(p.examples, p.tests.slice(0, 2), p.id);
    assert.ok(p.tests.length >= 5, p.id);
    assert.ok(!/<script|on\w+=/i.test(p.text), p.id);
  }
  assert.ok(!JSON.stringify(D).includes("REF"), "эталон шешім бетке шықпайды");
});

test("вердикт: қабылданды, қате жауап, орындау қатесі, қадам шегі", () => {
  assert.deepStrictEqual(O.verdict({ ok: true, passed: 5, total: 5, results: [] }), { code: "AC", text: "Қабылданды", n: 5 });
  const wa = O.verdict({ ok: false, passed: 2, total: 5, results: [{ i: 0, passed: true }, { i: 1, passed: true }, { i: 2, passed: false, expect: "3", got: "4" }] });
  assert.strictEqual(wa.code, "WA"); assert.strictEqual(wa.test, 3); assert.strictEqual(wa.passed, 2);
  assert.strictEqual(O.verdict({ ok: false, passed: 0, total: 5, results: [{ i: 0, passed: false, error: "NameError" }] }).code, "RE");
  assert.strictEqual(O.verdict({ ok: false, passed: 0, total: 5, results: [{ i: 0, passed: false, error: "StepLimit" }] }).code, "TL");
});

test("деңгейлердің қорытындысы шешілген есептерді санайды", () => {
  const sm = O.summary(D.problems, { solved: { score: 1, pal: 1, maze: 1 } });
  assert.deepStrictEqual(sm.district, { solved: 2, total: 3 });
  assert.strictEqual(sm.republic.solved, 1);
  assert.strictEqual(O.summary(D.problems, {}).region.solved, 0);
});
