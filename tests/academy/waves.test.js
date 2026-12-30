// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// AO17 8D академиясының (толқын мен дыбыс) таза функциялары: assets/js/waves.js.
// Тексеріледі: физиканың формулалары, 7D-дің бейімделетін есептері (әр сабақ, әр деңгей, көп тұқым: жауап шекті, шешімі бар, қайталанады),
// деңгейдің бейімделуі, 8D жадының Лейтнер қораптары, сандарды оқу мен жазу, «8D куәлігінің» ережелері.
// node --test tests/academy/waves.test.js
const test = require("node:test");
const assert = require("node:assert");
const path = require("path");
require(path.join(__dirname, "../..", "assets/js/waves.js"));
const W = globalThis.AO17Waves;
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m || ""} ${a} ≉ ${b}`);

test("физика: период, дыбыс жылдамдығы, ішек, соғу, резонанс", () => {
  const P = W.P;
  near(P.period(440) * 1000, 2.2727, 1e-3);
  near(P.soundSpeed(20), 343.42, 1e-9);
  near(P.wavelength(343, 343), 1, 1e-12);
  near(P.stringF(1, 0.7, 60, 0.0006), 225.88, 0.01, "ішектің мысалы");
  near(P.stringF(3, 0.7, 60, 0.0006), 3 * P.stringF(1, 0.7, 60, 0.0006), 1e-9, "n-мода n еселік");
  near(P.stringF(1, 0.7, 240, 0.0006) / P.stringF(1, 0.7, 60, 0.0006), 2, 1e-12, "F 4 есе - f 2 есе");
  near(P.fretL(0.7, 12), 0.35, 1e-12, "12 перне - жарты ұзындық");
  assert.strictEqual(P.beat(220, 223), 3);
  assert.strictEqual(P.squareA(2), 0);
  near(P.squareA(5), 0.2, 1e-12);
  near(P.gain(1, 0.05), 10, 1e-9);
  near(P.gain(0, 0.3), 1, 1e-12);
  const z = 0.1, rp = P.peakR(z);
  for (const r of [0.5, 0.9, 1, 1.1, 2]) assert.ok(P.gain(rp, z) >= P.gain(r, z) - 1e-12, `шың r=${rp} ең үлкен (r=${r})`);
  near(P.pendulumT(2.5), 3.172, 1e-3);
});

test("физика: Доплер, алиасинг, бит, файлдың көлемі", () => {
  const P = W.P;
  near(P.dopplerApproach(700, 25), 755.03, 0.01);
  near(P.dopplerRecede(700, 25), 652.45, 0.01);
  near(P.dopplerSpeed(P.dopplerApproach(700, 25), P.dopplerRecede(700, 25)), 25, 1e-9, "екі жиіліктен жылдамдық");
  near(P.dopplerApproach(1, 343 * (1 - Math.pow(2, -1 / 12))), Math.pow(2, 1 / 12), 1e-12, "бір жарты тон");
  assert.strictEqual(P.alias(5000, 8000), 3000);
  assert.strictEqual(P.alias(3000, 8000), 3000);
  assert.strictEqual(P.alias(9000, 8000), 1000);
  near(P.snr(16), 98.08, 1e-9);
  assert.strictEqual(P.wavBytes(44100, 16, 2, 180), 31752000);
  assert.strictEqual(P.oddHarmonicsBelow(1000, 20000), 10);
  assert.strictEqual(P.oddHarmonicsBelow(2500, 20000), 4);
});

test("физика: кванттау, үнсіз жазба, өтіп бара жатқан көздің естілетін жиілігі", () => {
  const P = W.P;
  for (const b of [2, 3, 8]) {
    const seen = new Set();
    for (let i = 0; i <= 5000; i++) { const x = -1 + i / 2500, q = P.quant(x, b); assert.ok(Math.abs(q) < 1 && Math.abs(q - x) <= 1 / 2 ** b + 1e-6, `${b} бит, x=${x}: ${q}`); seen.add(q); }
    assert.strictEqual(seen.size, 2 ** b, `${b} бит: деңгей саны`);
  }
  assert.ok(P.silent(440, 880) && P.silent(440, 440) && P.silent(1500, 1000));
  assert.ok(!P.silent(440, 890) && !P.silent(440, 4000) && !P.silent(100, 8000));
  near(P.dopplerPass(700, 25, 1e7, 100), P.dopplerApproach(700, 25), 1e-3, "алыстан жақындап келеді");
  near(P.dopplerPass(700, 25, -1e7, 100), P.dopplerRecede(700, 25), 1e-3, "алыстап барады");
  near(P.dopplerPass(700, 0, 50, 100), 700, 1e-9, "көз тұр");
  // дәл тұсында шыққан дыбыс (r = d) көз M·d жол жүріп үлгергенде жетеді: ығысу жоқ
  near(P.dopplerPass(700, 25, -100 * 25 / 343, 100), 700, 1e-6, "тұсында шыққан дыбыс");
});

test("7D: әр сабақтың үш деңгейлі есептері шекті, шешімді және қайталанады", () => {
  assert.deepStrictEqual(W.LESSONS, ["w01", "w02", "w03", "w04", "w05", "w06", "w07", "w08"]);
  for (const id of W.LESSONS) {
    assert.strictEqual(W.GEN[id].length, 3, id);
    for (let lv = 1; lv <= 3; lv++) {
      for (let seed = 1; seed <= 60; seed++) {
        const g = W.gen(id, lv, seed);
        assert.strictEqual(g.level, lv);
        assert.ok(Number.isFinite(g.ans) && g.ans >= 0, `${id} L${lv} s${seed}: жауап ${g.ans}`);
        assert.ok(g.q.length > 20 && g.how.length > 10, `${id} L${lv}: сұрақ пен шешім`);
        assert.ok(!/NaN|undefined|Infinity/.test(g.q + g.how), `${id} L${lv} s${seed}: ${g.q} | ${g.how}`);
        assert.deepStrictEqual(W.gen(id, lv, seed), g, "бір тұқым - бір есеп");
        // дөңгелектелген дұрыс жауап қабылданады, 20 %-ға қате жауап қабылданбайды
        const shown = Number(W.dec(g.ans, 3).replace(/\s/g, "").replace("−", "-").replace(",", "."));
        assert.ok(W.close(shown, g.ans, g.tol, g.abs), `${id} L${lv}: ${shown} қабылдануы керек (${g.ans})`);
        if (g.ans > 0.5) assert.ok(!W.close(g.ans * 1.2, g.ans, g.tol, g.abs), `${id} L${lv}: 20 % қате қабылданбауы керек`);
      }
    }
  }
  assert.strictEqual(W.gen("w01", 9, 1).level, 3, "деңгей 3-тен аспайды");
  assert.strictEqual(W.gen("w01", 0, 1).level, 1);
});

test("7D: жиі қате формуланың жауабы қабылданбайды", () => {
  for (let seed = 1; seed <= 60; seed++) for (const lv of [1, 2]) {
    const g = W.gen("w07", lv, seed), f = Number(g.q.match(/(\d+) Гц/)[1]), vs = Number(g.q.match(/(\d+) м\/с/)[1]);
    assert.ok(!W.close(f * (343 + (lv === 1 ? vs : -vs)) / 343, g.ans, g.tol, g.abs), g.q);   // f · (v ± vₛ) / v - қозғалған тыңдаушының формуласы
    assert.ok(W.close(Math.round(g.ans), g.ans, g.tol, g.abs), "бүтінге дөңгелектеген жауап дұрыс");
  }
});

test("7D бейімделу: екі дұрыс - деңгей жоғары, қате - төмен, 3-деңгейдегі дұрыс жауап өлшемді орындайды", () => {
  let s = { lvl: 1, streak: 0 };
  s = W.adapt(s, true); assert.deepStrictEqual([s.lvl, s.streak], [1, 1]);
  s = W.adapt(s, true); assert.deepStrictEqual([s.lvl, s.streak], [2, 0]);
  s = W.adapt(s, false); assert.deepStrictEqual([s.lvl, s.streak], [1, 0]);
  s = W.adapt(W.adapt(W.adapt(W.adapt(s, true), true), true), true);
  assert.strictEqual(s.lvl, 3);
  assert.ok(!s.top, "3-деңгейге жету әлі орындау емес");
  s = W.adapt(s, true);
  assert.strictEqual(s.top, 1);
  s = W.adapt({ lvl: 1, streak: 0 }, false);
  assert.strictEqual(s.lvl, 1, "1-деңгейден төмен түспейді");
});

test("8D жады: Лейтнер қораптары және қайталау күні", () => {
  const day = "2026-12-14";
  let c = { box: 1, due: day };
  c = W.srsAnswer(c, true, day); assert.deepStrictEqual([c.box, c.due], [2, "2026-12-17"], "2-қорап: 3 күн");
  c = W.srsAnswer(c, true, "2026-12-17"); assert.deepStrictEqual([c.box, c.due], [3, "2026-12-24"], "3-қорап: 7 күн");
  c = W.srsAnswer(c, true, "2026-12-24"); assert.deepStrictEqual([c.box, c.due], [4, "2027-01-07"], "4-қорап: 14 күн");
  c = W.srsAnswer(c, true, "2027-01-07"); assert.deepStrictEqual([c.box, c.due], [5, "2027-02-06"], "5-қорап: 30 күн");
  c = W.srsAnswer(c, true, "2027-02-06"); assert.deepStrictEqual([c.box, c.due], [5, "2027-03-08"], "5-қораптан асмайды");
  c = W.srsAnswer(c, false, "2027-03-08"); assert.deepStrictEqual([c.box, c.due], [1, "2027-03-09"], "қате - бірінші қорап");
  const srs = { w02: { box: 1, due: "2026-12-14" }, w01: { box: 2, due: "2026-12-13" }, w03: { box: 1, due: "2026-12-15" } };
  assert.deepStrictEqual(W.srsDue(srs, day), ["w01", "w02"]);
  // бүлінген жазба: карта емес мән алынады, қорап пен күн қалпына келеді
  assert.deepStrictEqual(W.srsClean({ w01: null, w02: 5, w03: { box: "x", due: "ертең" }, w04: { box: 3, due: day, n: 2 } }, day), { w03: { box: 1, due: day, n: 0 }, w04: { box: 3, due: day, n: 2 } });
  for (const bad of [null, "abc", [1], 7]) assert.deepStrictEqual(W.srsClean(bad, day), {});
});

test("сандар: үтірмен де, нүктемен де оқылады, қазақша жазылады", () => {
  assert.strictEqual(W.num("2,27"), 2.27);
  assert.strictEqual(W.num(" 1 029 "), 1029);
  assert.strictEqual(W.num("−3.5"), -3.5);
  assert.strictEqual(W.num("abc"), null);
  for (const bad of ["1,2,3", "2 мс", "1e5", "-", ",", "12abc"]) assert.strictEqual(W.num(bad), null, bad);
  assert.strictEqual(W.num(",5"), 0.5);
  assert.strictEqual(W.num("+4."), 4);
  assert.strictEqual(W.dec(1 / 0), "∞");
  assert.strictEqual(W.dec(-1234567.5, 1), "−1 234 567,5");
  assert.strictEqual(W.dec(-0.001, 1), "0");
  assert.strictEqual(W.num(""), null);
  assert.strictEqual(W.dec(2.2727, 2), "2,27");
  assert.strictEqual(W.dec(31752000, 0), "31 752 000");
  assert.strictEqual(W.dec(220, 2), "220");
});

test("8D куәлігі және студиялар тіркелген", () => {
  const T = globalThis.AO17SkillTools, K = globalThis.AO17SkillPack;
  for (const t of ["tone", "wave", "string", "beats", "timbre", "resonance", "doppler", "sample", "map8d", "review"]) assert.strictEqual(typeof T[t], "function", t);
  const full = [true, true, true, true, true, true, true, true], part = [true, false, true, true, true, true, true, true];
  assert.ok(!K.d8one({}));
  assert.ok(K.d8one({ d8: { w01: full, w02: part } }));
  assert.ok(!K.d8half({ d8: { w01: full, w02: full, w03: full, w04: part } }));
  assert.ok(K.d8half({ d8: { w01: full, w02: full, w03: full, w04: full } }));
  assert.ok(!K.srs3({ srs: { w01: { box: 2 }, w02: { box: 2 }, w03: { box: 1 } } }));
  assert.ok(!K.srs3({ srs: { w01: null, w02: "x" } }));
  assert.ok(K.srs3({ srs: { w01: { box: 2 }, w02: { box: 3 }, w03: { box: 5 } } }));
  const all = {}; W.LESSONS.forEach((id) => { all[id] = full; });
  assert.ok(K.d8all({ d8: all }));
});
