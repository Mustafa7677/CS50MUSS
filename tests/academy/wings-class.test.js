// © 2026 AO17 командасы. All Rights Reserved.
// «Тақта режимі» (assets/js/ao-wings-class.js) және сабақ жоспарының дерегі (tools/academy/wingplan.py): уақыт жоспары, қол санау,
// жағдаяттың қорытындысы, форматтар индексі каталогпен сәйкес.
// node --test tests/academy/wings-class.test.js
const test = require("node:test");
const assert = require("node:assert");
const path = require("path");
const fs = require("fs");
const ROOT = path.join(__dirname, "../..");
const C = require(path.join(ROOT, "assets/js/ao-wings-class.js"));
const sum = (p) => p.reduce((s, x) => s + x[1], 0);
const read = (rel) => { const W = {}; new Function("window", fs.readFileSync(path.join(ROOT, rel), "utf8"))(W); return W; };

test("уақыт жоспары: қадамдардың кез келген жиынында қосындысы дәл 45 не 20, әр қадам кемінде 1 минут", () => {
  const free = C.ORDER.filter((k) => !C.FIXED.includes(k));
  for (const total of [45, 20]) for (let mask = 0; mask < 1 << free.length; mask++) for (const sec of [0, 51, 72, 240]) {
    const kinds = C.FIXED.concat(free.filter((_, i) => mask >> i & 1)), p = C.schedule(kinds, total, sec);
    assert.strictEqual(sum(p), total, `${kinds} ${sec}`);
    assert.ok(p.every((x) => Number.isInteger(x[1]) && x[1] >= 1), `${kinds}: ${p}`);
    assert.deepStrictEqual(p.map((x) => x[0]), C.ORDER.filter((k) => kinds.includes(k)));
  }
});

test("фильмнің уақыты өз ұзақтығынан шығады, сабақтың үштен бірінен аспайды", () => {
  const m = (sec, total) => Object.fromEntries(C.schedule(C.ORDER, total, sec)).film;
  assert.strictEqual(m(72, 45), 4);    // 1:12 фильм: 2 минут және сұрағына 2 минут
  assert.strictEqual(m(72, 20), 3);
  assert.ok(m(3600, 45) <= 15 && m(3600, 20) <= 6);
});

test("әдепкі қадамдар: 45 минутта үлгі болса, құрал өшулі; 20 минутта фильм, жағдаят, ойын; жоқ бөлім қосылмайды", () => {
  assert.ok(!C.picks(C.ORDER, 45).includes("tool"));
  assert.ok(C.picks(C.ORDER.filter((k) => k !== "model"), 45).includes("tool"));
  assert.deepStrictEqual(C.picks(C.ORDER, 20), ["start", "film", "case", "game", "exit", "end"]);
  assert.deepStrictEqual(C.picks(C.ORDER.filter((k) => k !== "game"), 20), ["start", "film", "comic", "case", "exit", "end"]);
  assert.deepStrictEqual(C.picks(["start", "tool", "exit", "end"], 45), ["start", "tool", "exit", "end"]);
});

test("қол санау: ең көп дауыс, үлесі, қай сұраққа қайта оралу керек", () => {
  assert.strictEqual(C.top([0, 0, 0]), -1);
  assert.strictEqual(C.top([3, 9, 9]), 1);
  assert.strictEqual(C.share(7, 21), 33);
  assert.strictEqual(C.share(0, 0), 0);
  const t = C.tally([[[20, 5], 0], [[10, 14], 0], [[4, 20], 0], [[], 1]]);
  assert.deepStrictEqual(t.rows, [[20, 25, 80], [10, 24, 42], [4, 24, 17], [0, 0, 0]]);
  assert.deepStrictEqual(t.low, [1, 2]);        // ешкім қол көтермеген сұрақ «ең қиын» болып саналмайды
  assert.deepStrictEqual(C.tally([[[9, 1], 0]]).low, []);
  assert.strictEqual(C.tally([[[0, 0], 0]]).any, false);
});

test("нұсқалардың реті сабақ бетіндегімен бірдей (ao-wings.js), санды нұсқалар өз ретін сақтайды; «10-15» жол соңында бөлінбейді", () => {
  const src = require("fs").readFileSync(require("path").join(__dirname, "../../assets/js/ao-wings.js"), "utf8"), pick = (n) => src.match(new RegExp(`^ {2}const ${n} = .*$`, "m"))[0];
  const page = new Function("D", "LID", `${pick("hash")}\n${pick("order")}\nreturn order;`)({ aid: "business" }, "b01");
  for (const opts of [["бір", "екі", "үш"], ["а", "ә", "б", "в"], ["1,7", "2,3", "0,3"]]) for (const k of ["deep0", "deep1", "case2"]) assert.deepStrictEqual(C.order(opts, k, "business", "b01"), page(opts, k));
  assert.deepStrictEqual(C.order(["5 000 ₸", "1 ₸"], "deep0", "business", "b01"), [0, 1]);
  assert.strictEqual(C.glue("10-15 минут, QR-код, -5"), "10\u2060-\u206015 минут, QR-код, -5");
});

test("жағдаяттың қорытындысы: ұпайға сай соңы, тармақталған жолда да", () => {
  const o = (p, n) => ["x", p, "y"].concat(n === undefined ? [] : [n]);
  const K = { steps: [{ o: [o(0), o(2, -1)] }, { o: [o(1), o(2)] }], end: [[4, "жақсы", ""], [2, "орташа", ""], [0, "нашар", ""]] };
  assert.strictEqual(C.ending(K, [{ i: 0, j: 0 }, { i: 1, j: 0 }]).end[1], "нашар");
  assert.strictEqual(C.ending(K, [{ i: 0, j: 0 }, { i: 1, j: 1 }]).end[1], "орташа");
  const cut = C.ending(K, [{ i: 0, j: 1 }]);   // бір қадамда аяқталған жол: 2 / 2 ұпай
  assert.deepStrictEqual([cut.got, cut.max, cut.end[1]], [2, 2, "жақсы"]);
});

test("форматтар индексі мен жоспар дерегі каталогтағы әр академия мен сабаққа бар, реті бірдей", () => {
  const cat = read("assets/js/ao-catalog.js").AO_CATALOG, idx = read("academy/plan-index.js").AO17Formats;
  assert.deepStrictEqual(Object.keys(idx), cat.academies.map((a) => a.id));
  for (const a of cat.academies) {
    const P = read(`academy/${a.id}/plan.js`).AO17Plan[a.id], ids = a.lessons.map((L) => L.id);
    assert.deepStrictEqual(P.lessons.map((L) => L.id), ids, a.id);
    assert.deepStrictEqual(Object.keys(idx[a.id]), ids, a.id);
    for (const L of P.lessons) {
      assert.ok(L.t && L.goal, `${a.id}/${L.id}: атауы, мақсаты`);
      assert.ok(L.q.every((q) => q[1].length > 1 && q[2] >= 0 && q[2] < q[1].length && !/<\/?(?:p|b|div|span)\b/.test(q[0] + q[1].join(""))), `${a.id}/${L.id}: тест`);
      assert.strictEqual(!!L.w, idx[a.id][L.id].includes("c"), `${a.id}/${L.id}: форматы индексте`);
      if (L.w) assert.ok(L.w.f[1] > 5 && L.w.q.length >= 3 && L.w.s[3].length > 5 && L.w.t[0] && L.w.x.length >= 1 && L.w.k.length >= 3, `${a.id}/${L.id}: қанаттар`);
    }
  }
});
