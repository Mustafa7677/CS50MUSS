// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE, COPYRIGHT.md қараңыз.
// Модельдердің ортақ бөлігі: assets/js/fsim.js (сан оқу мен жазу, сызбаның осьтері, легенда).
// node --test tests/academy/fsim.test.js
const test = require("node:test");
const assert = require("node:assert");
const path = require("path");
globalThis.window = globalThis;
require(path.join(__dirname, "../..", "assets/js/fsim.js"));
const S = globalThis.AO17Sim, NB = "\u00a0";
const plain = (t) => t.replace(/[\u00a0\u202f]/g, " ");
const D = (n) => (v) => S.dec(v, n);
// сызбадағы жазулар: алдымен тік ось, сосын көлденең ось
const marks = (x0, x1, y0, y1, fx, fy, xt) => [...S.chart([{ d: [[x0, y0], [x1, y1]], cls: "a" }], { x0, x1, y0, y1, fx, fy, xt }, "сынақ").matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => plain(m[1]));

test("сан жазу: мыңдық бос орынмен, ондық үтірмен, нөл таңбасыз", () => {
  assert.strictEqual(plain(S.dec(3169, 0)), "3 169");
  assert.strictEqual(plain(S.dec(98000.5, 1)), "98 000,5");
  assert.strictEqual(plain(S.dec(999, 0)), "999");
  assert.strictEqual(S.dec(-0.004, 2), "0,00");
  assert.ok(!S.dec(3169, 0).includes(" ") || S.dec(3169, 0).includes(NB), "мыңдық жолдан жолға үзілмейді");
});

test("сан оқу: үтір де, нүкте де, бос орын да", () => {
  assert.strictEqual(S.num("1 234,5"), 1234.5);
  assert.strictEqual(S.num("0.25"), 0.25);
  assert.strictEqual(S.num("−3,5"), -3.5);
  assert.strictEqual(S.num("бес"), null);
  assert.strictEqual(S.num("1,2,3"), null);
});

test("сызбаның осьтері: белгінің жазуы тұрған орнымен тең", () => {
  assert.deepStrictEqual(marks(0, 256, 0, 0.25, D(0), D(2)), ["0,00", "0,10", "0,20", "0", "100", "200"], "0,06 / 0,13 / 0,19 деген жуықталған белгі шықпайды");
  assert.deepStrictEqual(marks(0, 1, 0, 1, D(0), D(2)).slice(-2), ["0", "1"], "бүтін санмен жазылатын ось қайталанбайды");
  assert.deepStrictEqual(marks(0, 13, 0, 0.02, D(0), (v) => `${S.dec(v * 100, 0)}%`).slice(0, 3), ["0%", "1%", "2%"]);
  assert.deepStrictEqual(marks(0, 3, 0, 4, (v) => ["қаң", "ақп", "нау", "сәу"][v], undefined, [0, 1, 2, 3]).slice(-4), ["қаң", "ақп", "нау", "сәу"], "дайын белгілер тізімі");
  for (const [a, b] of [[0, 7], [0, 0.4], [-3, 3], [10, 11.5], [0, 98000], [0, 0.0007]]) {
    const t = marks(a, b, 0, 1).slice(5).map((x) => parseFloat(x.replace(/ /g, "").replace("−", "-").replace(",", ".")));
    assert.ok(t.length >= 3 && t.length <= 8, `${a}..${b}: белгі саны ${t.length}`);
    const st = t[1] - t[0];
    t.forEach((v, i) => assert.ok(v >= a - st * 1e-6 && v <= b + st * 1e-6 && (!i || Math.abs(v - t[i - 1] - st) < st * 1e-3), `${a}..${b}: ${t}`));
  }
});

test("легенда: сызық пен нүкте бөлек көрсетіледі", () => {
  const h = S.legend([["a", "Қисық"], ["b", "Өлшем", "dot"]]);
  assert.match(h, /<i class="a"><\/i>Қисық/);
  assert.match(h, /<i class="b dot"><\/i>Өлшем/);
});
