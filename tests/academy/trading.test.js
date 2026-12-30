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
  // атаулары 4-сабақтағыдай; мысалдың шамы (1000, 1012, 985, 1009) - балға емес, өсу шамы
  assert.strictEqual(T.candleShape(1000, 1012, 985, 1009).t, "Қарапайым өсу шамы");
  assert.match(T.candleShape(1000, 1001, 960, 961).t, /^Марубозу \(түсу шамы\)/);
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

test("Нарық ойыны: стоп бағадан жоғары болса, көлем шорттың кіру бағасымен есептеледі; 1% миссиясы шортпен де орындалады", () => {
  const g = T.newGame({ id: "m3", regime: "mixed", seed: 33, bars: 120 }, { cash: 1000000, fee: 0.001, spread: 0.0005 });
  g.bars[g.i].c = 1000;
  // шорт 1000 * 0,99975 = 999,75-тен ашылады: бір данаға 15,25 + 1,9995 = 17,2495 ₸, яғни 579 дана (596 дана 1,03% тәуекел берер еді)
  assert.strictEqual(T.sizeQty(g, 1, 1015), 579);
  assert.strictEqual(T.sizeQty(g, 1, 985), 579);
  while (!g.done) {
    if (!g.pos && g.i < g.bars.length - 3) {
      const stop = g.bars[g.i].c * 1.02, q = T.sizeQty(g, 1, stop);
      assert.strictEqual(T.openPos(g, "short", q, stop), "");
      assert.ok(g.pos.riskPct <= 0.01 + 1e-9 && g.pos.riskPct > 0.0095, `тәуекел ${g.pos.riskPct}`);
    }
    T.step(g);
    if (g.pos && g.i - g.pos.at >= 8) T.closePos(g, g.bars[g.i].c, "hand");
  }
  assert.ok(T.missionCheck("m3", g).ok, T.missionCheck("m3", g).msg);
});

test("Өрістегі сан мен сан жазу: үтір, нүкте, мыңдық; әріп - сан емес; «−» таңбасы", () => {
  for (const [t, x] of [["1 000 000", 1e6], ["1.000.000", 1e6], ["1,5", 1.5], ["1.5", 1.5], ["1,000.50", 1000.5], ["1.000,50", 1000.5], ["−3", -3], ["5%", 5], ["0", 0]]) assert.strictEqual(T.strict(t), x, t);
  for (const t of ["", " ", "abc", "12abc", "1e9", "-", "1,2,3"]) assert.ok(Number.isNaN(T.strict(t)), t);
  // ақша мен баға өрісінде (th) «1.000» - мың, пайызда - бір
  assert.deepStrictEqual([T.strict("1.000", true), T.strict("250,000", true), T.strict("1.000"), T.strict("0,125", true), T.strict("1000,5", true)], [1000, 250000, 1, 0.125, 1000.5]);
  const F = T.fmt;
  assert.strictEqual(F.p2(1012), "1\u00a0012,00");
  assert.strictEqual(F.nf0(-1234.5, 1), "−1\u00a0234,5");
  assert.strictEqual(F.nf0(-0.001, 2), "0");
  assert.strictEqual(F.pct(0.00125, 3), "0,125%");
  assert.deepStrictEqual([F.nf0(0.125, 2), F.nf0(-0.125, 2), F.p2(1.005), F.p2(1001.025 - 1000.5)], ["0,13", "−0,13", "1,01", "0,53"]);   // теріс сан да оң сан сияқты дөңгелектенеді
  assert.deepStrictEqual([F.sg(0.2, 2), F.sg(-0.2, 2), F.sg(0, 2), F.ps(0.278)], ["+0,2", "−0,2", "0", "+27,8%"]);
});

test("Стакан: лимиттік ордердің алдындағы кезек; көлем бөлшек қатесінен 1 данаға кемімейді", () => {
  const book = { asks: [[101, 10]], bids: [[100, 15], [99, 30]] };
  const l = T.limitOrder(book, "buy", 99, 5), top = T.limitOrder(book, "buy", 100.5, 5);
  assert.deepStrictEqual([l.filled, l.queue, l.before], [0, 30, 15]);
  assert.deepStrictEqual([top.filled, top.queue, top.before], [0, 0, 0]);
  assert.strictEqual(T.posSize(100000000, 1, 1000, 999.9).qty, 100000);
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
  assert.deepStrictEqual(T.parseR("2 - 1 -1; 0.5"), [2, -1, -1, 0.5]);   // минустан кейін бос орын қалса да, шығын шығын болып қалады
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
  near(d[1].re, d[1].spend + d[1].paid, 1e-6, "бір жылда екі жол тең");
  // 6-сабақтың мысалы, қолмен: 500 000 × 1,03^t × 4% қосындысы; қайта салса (1,03 × 1,04)^20
  const e = S.divPaths(500000, 0.04, 0.03, 20)[20];
  near(e.spend, 500000 * 1.03 ** 20, 1e-3);
  near(e.paid, 500000 * 0.04 * 1.03 * (1.03 ** 20 - 1) / 0.03, 1e-3);
  near(e.re, 500000 * (1.03 * 1.04) ** 20, 1e-3);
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

test("Акциялар: өрістегі сан мен сан жазу", () => {
  for (const [t, x, th] of [["1 000 000", 1e6], ["1.000.000", 1e6], ["2,5", 2.5], ["2.5", 2.5], ["10,125", 10.125], ["5.000", 5000, true], ["5,000", 5000, true], ["0,125", 0.125, true], ["−3", -3], ["10 жыл", 10], ["20 000 ₸", 20000], ["70%", 70]]) assert.strictEqual(S.strict(t, th), x, t);
  for (const t of ["", " ", "abc", "12abc", "1e9", "-", "1,2,3"]) assert.ok(Number.isNaN(S.strict(t)), t);
  const F = S.fmt;
  assert.deepStrictEqual([F.ps(4), F.ps(-2), F.ps(0), F.ps(-0.001, 2)], ["+4%", "−2%", "0%", "0%"]);
  assert.deepStrictEqual([F.big(1e10), F.big(15000), F.big(2.5e12), F.big(999999999)], ["10\u00a0млрд", "15\u00a0000", "2,5\u00a0трлн", "1\u00a0млрд"]);
  assert.deepStrictEqual([F.share(1e-5), F.share(3e-11), F.share(0.075), F.share(1999999 / 2e6), F.share(1)], ["0,001%", "0,000000003%", "7,5%", "99,99%", "100%"]);
});
