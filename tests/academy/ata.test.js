// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды.
// AO17 «Ата-анаға апталық есеп» (assets/js/ao-ata.js): деректі жинау, сілтеменің коды, келген кодты қатаң тексеру, кеңестер.
// node --test tests/academy/ata.test.js
const test = require("node:test");
const assert = require("node:assert");
const path = require("path");
require(path.join(__dirname, "../../assets/js/ao-ata.js"));
const A = globalThis.AO17Ata;
const META = [{ id: "x", total: 12 }, { id: "python", total: 10 }, { id: "math", total: 162 }];

test("жинау: соңғы 7 күн, мақсат, курстар (тек басталғандары)", () => {
  const d = A.collect({ name: " Айгерім ", today: "2026-12-26", goal: 5,
    days: { "2026-12-20": 2, "2026-12-22": 6, "2026-12-26": 9, "2026-12-10": 50 },
    sum: { r: "111000000000", c: { python: { r: "1000000000" } }, s: 4, e: 75, a: 3 }, meta: META });
  assert.deepStrictEqual(d.w, [2, 0, 6, 0, 0, 0, 9]);
  assert.strictEqual(d.n, "Айгерім");
  assert.strictEqual(d.g, 5);
  assert.deepStrictEqual(d.c, [["x", 3, 12], ["python", 1, 10]]);
  assert.strictEqual(d.e, 75);
  assert.strictEqual(A.collect({ goal: 7, meta: META, today: "2026-12-26" }).g, 3);
});

test("код: кодтау мен ашу бірдей, бүлінген не жалған дерек өтпейді", () => {
  const d = A.collect({ name: "Ерасыл", today: "2026-12-26", days: { "2026-12-25": 3 }, goal: 3, sum: { r: "1", s: 2 }, meta: META });
  const code = A.encode(d);
  assert.match(code, /^KZP1\.[A-Za-z0-9_-]+$/);
  assert.deepStrictEqual(A.decode("https://x/ata-ana.html#" + code), d);
  assert.strictEqual(A.decode("KZP1.@@@@@@@@@@"), null);
  assert.strictEqual(A.decode("nothing"), null);
  const evil = "KZP1." + Buffer.from(JSON.stringify({ v: 1, d: "2026-12-26", w: [1e9, -5, "x", 2, 2, 2, 2], g: 99, s: -1, c: [["hack", 1, 1], ["x", 99, 12]], n: "<script>" + "a".repeat(100) })).toString("base64url");
  const e = A.decode(evil);
  assert.deepStrictEqual(e.w, [999, 0, 0, 2, 2, 2, 2]);
  assert.strictEqual(e.g, 3);
  assert.deepStrictEqual(e.c, [["x", 12, 12]]);
  assert.strictEqual(e.n.length, 40);
  assert.ok(!A.reportHtml(e, "2026-12-26").includes("<script>"));
});

test("есеп: белсенділікке қарай кеңес, ескі есеп туралы ескерту", () => {
  const base = { v: 1, n: "", d: "2026-12-26", g: 3, s: 0, c: [], e: null, a: 0 };
  assert.match(A.report(Object.assign({}, base, { w: [0, 0, 0, 0, 0, 0, 1] }), "2026-12-26").tips[0], /кесте құрыңыз/);
  assert.match(A.report(Object.assign({}, base, { w: [3, 3, 3, 0, 0, 0, 0] }), "2026-12-26").tips[0], /3 күн оқыды/);
  const good = A.report(Object.assign({}, base, { w: [3, 3, 3, 3, 3, 3, 3], s: 10, c: [["python", 5, 10]], e: 40 }), "2026-12-26");
  assert.match(good.tips[0], /7 күн оқыды/);
  assert.ok(good.tips.some((t) => /10 күн қатарынан/.test(t)) && good.tips.some((t) => /Python курсында/.test(t)) && good.tips.some((t) => /40%/.test(t)));
  assert.strictEqual(good.goalDays, 7);
  assert.strictEqual(good.span, "20 желтоқсан - 26 желтоқсан");
  assert.match(A.reportHtml(Object.assign({}, base, { w: [1, 0, 0, 0, 0, 0, 0] }), "2027-01-10"), /15 күн бұрын жасалған/);
});
