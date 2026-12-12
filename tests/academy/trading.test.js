// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// AO17 Трейдинг академиясы мен Акциялар академиясының таза функциялары (assets/js/trading.js, assets/js/stocks.js).
// Тексеріледі: жасанды бағалар қайталанады және оң, стакан мен ордерлер, шамның пішіні, тәуекел модельдері, позиция көлемі,
// Нарық ойынының ережелері (иін жоқ, стоп алдымен, гэп, комиссия тәуекелде), миссиялар орындалатыны, кездейсоқ ойыншылар,
// акцияның толық бағасы, дивиденд, индекс, себет пен мерзімнің модельдері.
// node --test tests/academy/trading.test.js
const test = require("node:test");
const assert = require("node:assert");
const path = require("path");
const ROOT = path.join(__dirname, "../..");
require(path.join(ROOT, "assets/js/trading.js"));
require(path.join(ROOT, "assets/js/stocks.js"));
const T = globalThis.AO17Trading, S = globalThis.AO17Stocks;
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m || ""} ${a} ≉ ${b}`);

test("жасанды баға: бір seed - бір қатар, бағалар оң, OHLC дұрыс", () => {
  for (const reg of ["up", "down", "flat", "crash", "mixed"]) {
    const a = T.series(7, reg, 150), b = T.series(7, reg, 150);
    assert.deepStrictEqual(a, b, reg);
    assert.strictEqual(a.length, 150);
    for (const x of a) { assert.ok(x.l > 0, reg); assert.ok(x.h >= Math.max(x.o, x.c) && x.l <= Math.min(x.o, x.c), reg); }
  }
  assert.notDeepStrictEqual(T.series(1, "mixed", 50), T.series(2, "mixed", 50));
});

test("стакан: нарықтық ордер деңгейлерді жейді, лимиттік ордер бағадан асып толмайды", () => {
  const book = { asks: [[101, 10], [102, 20], [105, 50]], bids: [[100, 15], [99, 30]] };
  const m = T.fillMarket(book, "buy", 25);
  assert.strictEqual(m.filled, 25);
  near(m.avg, (101 * 10 + 102 * 15) / 25, 1e-9);
  assert.ok(m.slip > 0);
  const l = T.limitOrder(book, "buy", 101, 25);
  assert.strictEqual(l.filled, 10);
  assert.strictEqual(l.rest, 15);
});

test("шам: доджи, марубозу, балға, құлаған жұлдыз", () => {
  assert.strictEqual(T.candleShape(100, 105, 95, 100.2).k, "doji");
  assert.strictEqual(T.candleShape(100, 110, 100, 110).k, "maru");
  assert.strictEqual(T.candleShape(100, 101, 94, 100.9).k, "hammer");
  assert.strictEqual(T.candleShape(1000, 1045, 980, 987).k, "star");
});

test("тәуекел: күтім, артықшылықсыз ойыншылардың көбі ұтылады, үлкен тәуекел терең құлдыратады", () => {
  near(T.expectancy(0.4, 2), 0.2, 1e-12);
  near(T.expectancy(0.5, 1), 0, 1e-12);
  const e = T.edgeSim(0.5, 10000, 10000, 500, 1000000, 1000, 200);
  assert.ok(e.exp < 0);
  assert.ok(e.loss > 0.6, `шығынмен ${e.loss}`);
  assert.ok(e.med < 1000000, "медиана ойыншы шығынмен");
  const lo = T.ruinSim(0.01, 0.45, 2, 500, 200), hi = T.ruinSim(0.1, 0.45, 2, 500, 200);
  assert.ok(hi.med > lo.med * 3, `${hi.med} vs ${lo.med}`);
  assert.ok(hi.half > lo.half);
});

test("позиция көлемі: тәуекел шоттың пайызынан аспайды, иінсіз шектеледі", () => {
  const p = T.posSize(1000000, 1, 500, 490);
  assert.strictEqual(p.qty, 1000);
  assert.ok(p.risk <= 10000);
  const c = T.posSize(1000000, 5, 500, 499);
  assert.ok(c.cap);
  assert.ok(c.value <= 1000000);
  assert.strictEqual(T.posSize(1000000, 1, 500, 500).qty, 0);
});

test("Нарық ойыны: иін жоқ, стоп бағаның дұрыс жағында, комиссия ақшадан алынады", () => {
  const m = { id: "m1", regime: "up", seed: 11, bars: 60 };
  const g = T.newGame(m);
  const px = g.bars[g.i].c;
  assert.match(T.openPos(g, "long", 1e9), /иін жоқ/);
  assert.match(T.openPos(g, "long", 10, px * 1.01), /стоп бағадан төмен/);
  assert.strictEqual(T.openPos(g, "long", 100, px * 0.95, px * 1.1), "");
  assert.ok(g.cash < 1000000 - 100 * px);
  assert.match(T.openPos(g, "long", 1), /ашық позицияны жап/);
  const t = T.closePos(g, px, "hand");
  assert.ok(t.pnl < 0, "сол бағада жапсаң - спред пен комиссия шығын");
  assert.ok(t.R < 0);
});

test("Нарық ойыны: бір шамда стоп та, мақсат та болса - алдымен стоп; гэпте ашылу бағасымен", () => {
  const g = T.newGame({ id: "x", regime: "flat", seed: 5, bars: 10 });
  const px = g.bars[g.i].c;
  g.bars[g.i + 1] = { o: px, h: px * 1.2, l: px * 0.8, c: px };
  T.openPos(g, "long", 10, px * 0.9, px * 1.1);
  const hit = T.step(g);
  assert.strictEqual(hit.why, "stop");
  near(hit.exit, px * 0.9 * (1 - g.spread / 2), 0.01);
  const h = T.newGame({ id: "y", regime: "flat", seed: 5, bars: 10 });
  const p2 = h.bars[h.i].c;
  h.bars[h.i + 1] = { o: p2 * 0.8, h: p2 * 0.85, l: p2 * 0.75, c: p2 * 0.8 };
  T.openPos(h, "long", 10, p2 * 0.9);
  assert.strictEqual(T.step(h).why, "gap");
});

test("Нарық ойыны: тәуекелден есептелген көлеммен 1% миссиясы орындалады, тәуекел комиссияны қамтиды", () => {
  const m = { id: "m3", regime: "mixed", seed: 33, bars: 120 };
  const g = T.newGame(m);
  while (!g.done) {
    if (!g.pos && g.i < g.bars.length - 3) {
      const stop = g.bars[g.i].c * 0.97, q = T.sizeQty(g, 1, stop);
      assert.strictEqual(T.openPos(g, "long", q, stop), "");
      assert.ok(g.pos.riskPct <= 0.01 + 1e-9, `тәуекел ${g.pos.riskPct}`);
    }
    T.step(g);
    if (g.pos && g.i - g.pos.at >= 8) T.closePos(g, g.bars[g.i].c, "hand");
  }
  assert.ok(g.trades.length >= 5);
  assert.ok(T.missionCheck("m3", g).ok, T.missionCheck("m3", g).msg);
  // аяқталмаған ойын миссияны орындамайды
  assert.strictEqual(T.missionCheck("m1", T.newGame(m)).ok, false);
});

test("Нарық ойыны: сауда жасамау құлдырау миссиясын орындайды; кездейсоқ ойыншылар мен «сатып алып ұстау»", () => {
  const g = T.newGame({ id: "m4", regime: "crash", seed: 44, bars: 90 });
  while (!g.done) T.step(g);
  assert.strictEqual(g.dd, 0);
  assert.ok(T.missionCheck("m4", g).ok);
  assert.ok(T.missionCheck("m5", g).ok);
  const r = T.randomTraders(g, 200);
  assert.strictEqual(r.length, 200);
  for (let i = 1; i < r.length; i++) assert.ok(r[i] >= r[i - 1]);
  assert.ok(T.buyHold(g) < g.start, "құлдырауда сатып алып ұстау шығынмен");
});

test("журнал мен R талдауы", () => {
  assert.deepStrictEqual(T.parseR("+2, -1 −1 1,5 abc"), [2, -1, -1, 1.5]);
  const j = T.journal([2, -1, -1, 1.5]);
  assert.strictEqual(j.n, 4);
  near(j.win, 0.5, 1e-12);
  near(j.exp, 0.375, 1e-12);
  near(j.dd, 2, 1e-12);
});

test("Акциялар: толық баға мен шығынсыздық, дивиденд, индекс", () => {
  const c = S.fullCost(10, 10, 500, 0.01, 0.002, 0);
  near(c.gross, 50500, 1e-9);
  assert.ok(c.be > 10, "шығынсыздық бағасы сатып алу бағасынан жоғары");
  const d = S.divPaths(1000000, 0.04, 0.05, 20);
  assert.strictEqual(d.length, 21);
  assert.ok(d[20].re > d[20].spend + d[20].paid, "қайта салу ұтады");
  const ix = S.indexMove([["A", 900, 10], ["B", 100, -10]]);
  near(ix.cap, 8, 1e-9);
  near(ix.eq, 0, 1e-9);
});

test("Акциялар: себет тәуекелді азайтады, ұзақ мерзім шығын ықтималдығын азайтады", () => {
  const one = S.basketSim(1, 10, 1500), many = S.basketSim(20, 10, 1500);
  assert.ok(one.loss > many.loss, `${one.loss} vs ${many.loss}`);
  assert.ok(many.p10 > one.p10);
  const h = S.horizonLoss(0.07, 0.18, 0, 0, [1, 10, 20], 3000);
  assert.ok(h[1] > h[10] && h[10] > h[20], JSON.stringify(h));
  const busy = S.horizonLoss(0.07, 0.18, 50, 0.002, [10], 3000);
  assert.ok(busy[10] > h[10], "жиі сауда шығынды көбейтеді");
});
