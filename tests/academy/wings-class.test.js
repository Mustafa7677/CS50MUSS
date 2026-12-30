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

test("жағдаяттың минуты шешім санынан шығады: әдепкі жоспарда бес шешімге де талқылауға кемінде 30 секунд қалады", () => {
  for (const total of [45, 20]) for (const n of [3, 4, 5]) for (const sec of [51, 72, 110]) for (const no of [[], ["fig"], ["model"], ["game"]]) {
    const have = C.ORDER.filter((k) => !no.includes(k)), on = C.picks(have, total, n), p = C.schedule(on, total, sec, n), m = Object.fromEntries(p).case, t = C.talk(m, n);
    assert.strictEqual(sum(p), total);
    assert.ok(t >= (total > 30 ? 60 : 30), `${total} мин, ${n} шешім: ${m} мин, талқылауға ${t} с`);
    assert.ok(60 + n * (t + 30) <= m * 60, `${total} мин, ${n} шешім: ${m} минутқа сыймайды`);   // рөл, талқылау, қол санау мен салдары
  }
  assert.strictEqual(C.talk(Object.fromEntries(C.schedule(C.picks(C.ORDER, 20, 5), 20, 72, 5)).case, 5), 60);   // ойынсыз қалған уақыт талқылауға кетеді
  assert.ok(!C.picks(C.ORDER, 20, 5).includes("game"));
  assert.ok(C.picks(C.ORDER, 45, 5).includes("game"));
  assert.strictEqual(C.talk(3, 5), 0);
});

test("академия бетіндегі «Сыныпта қолдану» жоспары (tools/academy/structure.py, schedule) тақта режимінікімен бірдей", () => {
  const free = C.ORDER.filter((k) => !C.FIXED.includes(k)), all = [], mine = [];
  for (let mask = 0; mask < 1 << free.length; mask++) for (const [sec, n] of [[60, 4], [72, 5], [181, 3]]) {
    const have = C.ORDER.filter((k) => C.FIXED.includes(k) || mask >> free.indexOf(k) & 1);
    all.push([have, sec, n]); mine.push(C.schedule(C.picks(have, 45, n), 45, sec, n).map(([k, m]) => [k, C.STEPS[k][0], m]));
  }
  const py = "import json, sys\nsys.path.insert(0, 'tools/academy')\nimport structure as ST\nprint(json.dumps([ST.schedule(*x) for x in json.load(sys.stdin)]))";
  assert.deepStrictEqual(JSON.parse(require("child_process").execFileSync("python3", ["-B", "-c", py], { cwd: ROOT, input: JSON.stringify(all), maxBuffer: 1 << 24 })), mine);
  // жасалған беттің өзінде де: әр академияның үлгі сабағы
  const cat = read("assets/js/ao-catalog.js").AO_CATALOG;
  let seen = 0;
  for (const a of cat.academies) {
    const f = path.join(ROOT, "academy", a.id, "index.html"), h = fs.existsSync(f) ? fs.readFileSync(f, "utf8") : "", t = h.match(/href="([a-z]\d+)\.html\?taqta=1"/);
    if (!t) continue;
    const L = read(`academy/${a.id}/plan.js`).AO17Plan[a.id].lessons.find((x) => x.id === t[1]), have = C.ORDER.filter((k) => (k === "fig" ? L.w.fig : k === "tool" ? L.tool[0] : true));
    assert.deepStrictEqual([...h.matchAll(/<p class="hb-mn"><b>(\d+)<\/b> мин<\/p><h3><a [^>]*>([^<]+)</g)].map((m) => [m[2], +m[1]]), C.schedule(C.picks(have, 45, L.w.s[2]), 45, L.w.f[1], L.w.s[2]).map(([k, m]) => [C.STEPS[k][0], m]), a.id);
    seen++;
  }
  assert.ok(seen > 15);
});

test("әдепкі қадамдар: 45 минутта үлгі болса, құрал өшулі; 20 минутта фильм, жағдаят, ойын; жоқ бөлім қосылмайды", () => {
  assert.ok(!C.picks(C.ORDER, 45).includes("tool"));
  assert.ok(C.picks(C.ORDER.filter((k) => k !== "model"), 45).includes("tool"));
  assert.deepStrictEqual(C.picks(C.ORDER, 20), ["start", "film", "case", "game", "exit", "end"]);
  assert.deepStrictEqual(C.picks(C.ORDER.filter((k) => k !== "game"), 20), ["start", "film", "comic", "case", "exit", "end"]);
  assert.deepStrictEqual(C.picks(["start", "tool", "exit", "end"], 45), ["start", "tool", "exit", "end"]);
});

test("бет жаңарғанда оқылған күй: дұрысы сол қалпында, бүлінгені не ескіргені алынбайды", () => {
  const K = { steps: [{ o: [["а", 2, ""], ["ә", 0, "", 2]] }, { o: [["б", 2, ""]] }, { o: [["в", 2, "", -1]] }] }, base = { on: ["start", "case", "exit", "end"], total: 45, at: 3, st: [5, 6], votes: { exit0: [1, 2] }, exit: { 0: true }, claim: true, quiet: false };
  const get = (x) => C.sane({ ...base, ...x }, C.ORDER, K);
  assert.deepStrictEqual(get({ case: { log: [{ i: 0, j: 1 }], show: "q" } }), { ...base, case: { log: [{ i: 0, j: 1 }], show: "q" } });
  assert.deepStrictEqual(get({ case: { log: [{ i: 0, j: 1 }, { i: 2, j: 0 }], show: "end" } }).case.show, "end");
  for (const c of [null, 5, { log: 5 }, { log: [], show: "r" }, { log: [{ i: 7, j: 0 }], show: "r" }, { log: [{ i: 0, j: 1 }, { i: 1, j: 0 }], show: "q" }, { log: [{ i: 0, j: 0 }], show: "end" }]) assert.strictEqual(get({ case: c }).case, null);
  for (const x of [null, 5, [], {}, { ...base, on: null }, { ...base, total: "x" }]) assert.strictEqual(C.sane(x, C.ORDER, K), null);
  assert.deepStrictEqual(get({ on: ["film", "жоқ"], at: -4, st: null, votes: { a: "abc", b: ["<b>", -3, 5000] } }), { ...base, on: ["start", "film", "exit", "end"], at: 0, st: [], votes: { b: [0, 0, 999] }, case: null });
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
  // ұпайы шектен асса да, 0 ұпайлық таңдау не оқиғаны ерте үзген әлсіз жол үздік соңын жабады; сабақ беті де (ao-wings.js) дәл осылай есептейді
  const Z = { steps: [{ o: [o(0), o(2)] }, { o: [o(1, -1), o(2)] }, { o: [o(1), o(2)] }, { o: [o(1), o(2)] }], end: [[6, "жақсы", ""], [3, "орташа", ""], [0, "нашар", ""]] };
  const src = require("fs").readFileSync(require("path").join(__dirname, "../../assets/js/ao-wings.js"), "utf8"), at = src.indexOf("  function ending(C, log) {"), page = new Function(`${src.slice(at, src.indexOf("\n  }\n", at) + 4)}\nreturn ending;`)();
  for (const [js, want] of [[[0, 1, 1, 1], "орташа"], [[1, 1, 1, 0], "жақсы"], [[1, 1, 1, 1], "жақсы"], [[1, 0], "орташа"], [[0, 0], "нашар"]]) {
    assert.strictEqual(C.ending(Z, js.map((j, i) => ({ i, j }))).end[1], want, js.join());
    assert.strictEqual(page(Z, js.map((j, i) => [i, j])).end[1], want, js.join());
  }
});

test("тармақталған жағдаят: ауыр қателіктің қадамы үздік жолдағы шешім санына кірмейді", () => {
  const s = (...o) => ({ o: o.map(([p, n]) => (n === undefined ? ["x", p, "y"] : ["x", p, "y", n])) });
  assert.strictEqual(C.way({ steps: [s([0], [2]), s([1], [2]), s([2], [0])] }), 3);
  assert.strictEqual(C.way({ steps: [s([0], [2, 2]), s([0], [2]), s([1], [2])] }), 2);            // ортадағы тармақ
  assert.strictEqual(C.way({ steps: [s([0], [2]), s([0], [2, 3]), s([1], [2])] }), 2);            // соңғы қадамнан кейінгі тармақ
  assert.strictEqual(C.way({ steps: [s([0, -1], [2]), s([1], [2])] }), 2);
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
