// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// AO17 8D университетінің (SE және IS) таза функциялары: assets/js/uni8d.js, uni8d-se.js, uni8d-is.js.
// Тексеріледі: SE мен IS формулалары, әр сабақтың 3D студиясы (параметрдің шеттерінде сынбайды, мақсатқа жетуге болады, бірақ бастапқы күйде орындалмаған),
// 6D кодтың қате нұсқалары дұрысынан өзгеше нәтиже береді, 7D генераторлары (шекті, шешімді, қайталанады), бейімделу, аралықты қайталау, 3D камера.
// node --test tests/academy/uni8d.test.js
const test = require("node:test");
const assert = require("node:assert");
const path = require("path");
for (const f of ["uni8d.js", "uni8d-se.js", "uni8d-is.js"]) require(path.join(__dirname, "../..", "assets/js", f));
const U = globalThis.AO17Uni8D;
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m || ""} ${a} ≉ ${b}`);
const SE = U.COURSES.se, IS = U.COURSES.is;

test("SE формулалары: Big-O, хэш, Маккейб, спринт, COCOMO, Брукс", () => {
  const P = SE.P;
  assert.strictEqual(P.binSteps(1024), 11);
  assert.strictEqual(P.binSteps(1000000), 20);
  assert.strictEqual(P.bubble(1000), 499500);
  near(P.load(12, 16), 0.75, 1e-12);
  assert.strictEqual(P.mccabe(9, 8), 3, "E − N + 2");
  for (let d = 0; d <= 8; d++) { const f = P.flow(d); assert.strictEqual(P.mccabe(f.E, f.N), d + 1, `d=${d}: шешім саны + 1`); }
  assert.strictEqual(P.sprints(130, 20), 7);
  assert.strictEqual(P.sprints(120, 20), 6);
  const c = P.cocomo(32, 1);
  near(c.E, 91.33, 0.01, "COCOMO 32 KLOC органикалық E");
  near(c.T, 13.9, 0.02, "T");
  near(c.P, c.E / c.T, 1e-12);
  assert.ok(P.cocomo(32, 3).E > P.cocomo(32, 2).E && P.cocomo(32, 2).E > c.E, "ендірілген жоба ең қымбат");
  assert.strictEqual(P.channels(5), 10);
  assert.strictEqual(P.channels(6), 15);
  assert.strictEqual(P.channels(10), 45);
});

test("IS формулалары: JOIN, B-ағаш, нормализация, ішкі желі, энтропия, кезек", () => {
  const P = IS.P;
  assert.strictEqual(P.cross(5, 8), 40);
  assert.strictEqual(P.inner(8), 8);
  assert.strictEqual(P.btree(1e6, 100), 3);
  assert.strictEqual(P.btree(1e6, 2), 20);
  assert.strictEqual(P.btree(1, 50), 1);
  assert.strictEqual(P.flat(5, 8, 3), 40);
  assert.strictEqual(P.norm(5, 8, 3), 44);
  assert.ok(P.norm(5, 100, 6) < P.flat(5, 100, 6), "көп тапсырыста нормализация үнемдейді");
  assert.strictEqual(P.hosts(24), 254);
  assert.strictEqual(P.hosts(30), 2);
  assert.strictEqual(P.hosts(20), 4094);
  near(P.entropy(8, 94), 52.44, 0.01);
  near(P.entropy(12, 62), 71.45, 0.01);
  near(P.rho(60, 2, 3), 2 / 3, 1e-12);
  near(P.little(30, 4), 2, 1e-12, "L = λW");
});

for (const [ns, C] of [["se", SE], ["is", IS]]) {
  test(`${ns.toUpperCase()}: 3D студиялары шеттерде сынбайды, мақсатқа жетуге болады`, () => {
    const pal = { fg: "#000", a: "#00f", a1: "#0f0", mute: "#999", ok: "#0f0", bad: "#f00", warn: "#fa0", gray: "#888" };
    const ids = Object.values(C.lessons).map((L) => L.id).sort();
    assert.deepStrictEqual(ids, [1, 2, 3, 4, 5, 6].map((i) => `${ns[0]}0${i}`));
    for (const [k, L] of Object.entries(C.lessons)) {
      const p0 = {}; L.params.forEach((q) => { p0[q.k] = q.v; assert.ok(q.v >= q.min && q.v <= q.max, `${k}.${q.k} бастапқы мәні аралықта`); });
      assert.ok(!L.goal(p0), `${k}: мақсат бастапқы күйде орындалмауы керек`);
      assert.strictEqual(L.code.opts.length >= 3, true, `${k}: кемі үш код нұсқасы`);
      for (const q of L.params) for (const v of [q.min, q.max]) {
        const p = { ...p0, [q.k]: v };
        assert.ok(L.read(p).length > 10 && !/NaN|undefined/.test(L.read(p)), `${k} ${q.k}=${v}: оқылым`);
        assert.ok(Number.isFinite(L.formula.ans(p)), `${k} ${q.k}=${v}: формула`);
        assert.ok(!/NaN|undefined/.test(L.formula.show(p)), `${k}: формуланың мәтіні`);
        const right = JSON.stringify(L.code.probe(p, L.code.opts[0][1]));
        L.code.opts.slice(1).forEach((o, i) => assert.notStrictEqual(JSON.stringify(L.code.probe(p, o[1])), right, `${k} ${q.k}=${v}: қате нұсқа ${i + 1} дұрысымен бірдей`));
        const sc = U.scene();
        L.draw3d(sc, p, 0, pal, () => {});
        assert.ok(sc.prims.length > 3, `${k}: 3D сахна бос емес`);
        sc.prims.forEach((pr) => { const pts = pr.t === "box" ? [pr.x, pr.y, pr.z, pr.w, pr.h, pr.d] : pr.t === "line" ? [...pr.a, ...pr.b] : pr.p; pts.forEach((x) => assert.ok(Number.isFinite(x), `${k}: 3D координата ${x}`)); });
      }
      // мақсатқа тормен жетуге бола ма
      const grid = L.params.map((q) => { const a = []; for (let v = q.min; v <= q.max + 1e-9; v += q.step) a.push(Math.round(v * 1e6) / 1e6); return a; });
      let found = false;
      const rec = (i, p) => { if (found) return; if (i === grid.length) { found = L.goal(p); return; } for (const v of grid[i]) rec(i + 1, { ...p, [L.params[i].k]: v }); };
      rec(0, {});
      assert.ok(found, `${k}: мақсатқа жетуге болады`);
    }
  });

  test(`${ns.toUpperCase()}: 7D есептері шекті, шешімді және қайталанады`, () => {
    for (const id of Object.keys(C.gen)) {
      assert.strictEqual(C.gen[id].length, 3, id);
      for (let lv = 1; lv <= 3; lv++) for (let seed = 1; seed <= 120; seed++) {
        const g = U.gen(ns, id, lv, seed * 7919);
        assert.strictEqual(g.level, lv);
        assert.ok(Number.isFinite(g.ans) && g.ans >= 0, `${id} L${lv} s${seed}: жауап ${g.ans}`);
        assert.ok(g.q.length > 20 && g.how.length > 5, `${id} L${lv}: сұрақ пен шешім`);
        assert.ok(!/NaN|undefined|Infinity/.test(g.q + g.how), `${id} L${lv}: ${g.q} | ${g.how}`);
        assert.deepStrictEqual(U.gen(ns, id, lv, seed * 7919), g, "бір тұқым - бір есеп");
        assert.ok(U.close(g.ans, g.ans, g.tol, g.abs));
        if (g.ans >= 3) assert.ok(!U.close(g.ans * 1.25, g.ans, g.tol, g.abs), `${id} L${lv}: 25 % қате қабылданбауы керек (${g.q})`);
      }
    }
    assert.strictEqual(U.gen(ns, Object.keys(C.gen)[0], 9, 1).level, 3);
    assert.strictEqual(U.gen(ns, "x99", 1, 1), null);
  });
}

test("бейімделу мен аралықты қайталау", () => {
  let s = U.adapt({}, true); s = U.adapt(s, true);
  assert.strictEqual(s.lvl, 2);
  s = U.adapt(s, false);
  assert.deepStrictEqual([s.lvl, s.streak], [1, 0]);
  let c = { box: 1 };
  c = U.srsAnswer(c, true, "2026-12-14");
  assert.deepStrictEqual(c, { box: 2, due: "2026-12-17", n: 1 }, "2-қорап: 3 күннен кейін");
  c = U.srsAnswer(c, true, "2026-12-17");
  assert.deepStrictEqual([c.box, c.due], [3, "2026-12-24"], "3-қорап: 7 күннен кейін");
  c = U.srsAnswer(c, false, "2026-12-24");
  assert.deepStrictEqual([c.box, c.due, c.n], [1, "2026-12-25", 3], "қате: 1-қорапқа, ертең");
  assert.deepStrictEqual(U.srsDue({ b: { due: "2026-12-10" }, a: { due: "2026-12-14" }, z: { due: "2027-01-01" } }, "2026-12-14"), ["a", "b"]);
});

test("3D камера: нысана экран ортасына түседі, жақын нүкте үлкенірек", () => {
  const pr = U.camera({ target: [1, 2, 3], yaw: 0.7, pitch: 0.4 }, 600, 400);
  const c = pr([1, 2, 3]);
  near(c[0], 300, 1e-9); near(c[1], 400 * 0.56, 1e-9); near(c[2], 0, 1e-9);
  const flat = U.camera({ target: [0, 0, 0], yaw: 0, pitch: 0 }, 600, 400);
  const near1 = flat([1, 0, 4]), far1 = flat([1, 0, -4]);
  assert.ok(near1[0] - 300 > far1[0] - 300, "перспектива");
});
