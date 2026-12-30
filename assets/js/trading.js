/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 Трейдинг академиясының 15 құралы және Нарық ойыны (tools/academy/trading.py). Қозғалтқыш - assets/js/career.js: ол осы файлдан кейін жүктеліп,
   window.AO17SkillTools-тағы құралдарды (root, h) деп шақырады, ал window.AO17SkillPack ережелерімен «Трейдердің дайындық паспортын» белгілейді.
   Баға - жасанды: тұқымды модель (mulberry32, Бокс-Мюллер), режимдері up, down, flat, crash, mixed, сондықтан әр миссия қайталанады.
   Ақша - ойын ақшасы, иін жоқ, нақты сауда, брокер және желіге сұраныс жоқ. Барлық дерек осы құрылғыда: localStorage «ao17:trading».
   Таза функциялар window.AO17Trading арқылы тесттерге ашық (tests/academy/trading.test.js). Бұл - білім беру, қаржылық кеңес емес. */
(function (G) {
  "use strict";
  const num = (v, d) => { const x = parseFloat(String(v == null ? "" : v).replace(",", ".").replace(/[\s ₸]/g, "")); return isFinite(x) ? x : d; };
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const pct = (x, d) => (x * 100).toFixed(d == null ? 1 : d).replace(".", ",") + "%";
  const p2 = (x) => (Math.round(x * 100) / 100).toFixed(2).replace(".", ",");
  const r2 = (x) => Math.round(x * 100) / 100;

  // ================================================================ модель
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const gaussOf = (R) => () => { let u = 0; while (u === 0) u = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * R()); };
  // Режимдердің кестесі: әр шамға [дрейф, тербеліс]
  function plan(R, regime, n, vol) {
    const v = vol || 0.012, out = [];
    const seg = (k, mu, sd) => { for (let i = 0; i < k && out.length < n; i++) out.push([mu, sd]); };
    if (regime === "up") seg(n, 0.004, v);
    else if (regime === "down") seg(n, -0.004, v);
    else if (regime === "flat") seg(n, "rev", v);
    else if (regime === "crash") { const a = Math.round(n * 0.4); seg(a, 0.0015, v * 0.8); seg(Math.round(n * 0.2), -0.014, v * 2.2); seg(n, "rev", v * 1.6); }
    else {   // mixed: 25-45 шамдық кесінділер
      while (out.length < n) { const r = ["up", "down", "flat"][Math.floor(R() * 3)]; seg(25 + Math.floor(R() * 21), r === "up" ? 0.003 : r === "down" ? -0.003 : "rev", v); }
    }
    return out;
  }
  // OHLC шамдары: open = алдыңғы close; flat режимі бастапқы деңгейге оралады
  function series(seed, regime, n, opt) {
    const o = opt || {}, R = rng(seed), g = gaussOf(R), P = plan(R, regime, n, o.vol), out = [];
    let c = o.start || 1000, anchor = c;
    for (let i = 0; i < n; i++) {
      const [mu0, sd] = P[i], mu = mu0 === "rev" ? -0.08 * Math.log(c / anchor) : mu0;
      if (mu0 !== "rev") anchor = c;
      const op = c, cl = Math.max(1, op * Math.exp(mu + sd * g()));
      const hi = Math.max(op, cl) * (1 + Math.abs(g()) * sd * 0.5), lo = Math.min(op, cl) * (1 - Math.abs(g()) * sd * 0.5);
      out.push({ o: r2(op), h: r2(hi), l: r2(Math.max(0.01, lo)), c: r2(cl) });
      c = r2(cl);
    }
    return out;
  }
  // Таймфреймді үлкейту: k шамды біреуге біріктіру
  const agg = (bars, k) => { const out = []; for (let i = 0; i + k <= bars.length; i += k) { const s = bars.slice(i, i + k); out.push({ o: s[0].o, c: s[k - 1].c, h: Math.max(...s.map((b) => b.h)), l: Math.min(...s.map((b) => b.l)) }); } return out; };
  function sma(xs, n) { const out = []; let s = 0; xs.forEach((x, i) => { s += x; if (i >= n) s -= xs[i - n]; out.push(i >= n - 1 ? s / n : null); }); return out; }
  function rsi(xs, n) {
    const out = xs.map(() => null); let ag = 0, al = 0;
    for (let i = 1; i < xs.length; i++) {
      const d = xs[i] - xs[i - 1], gn = Math.max(0, d), ls = Math.max(0, -d);
      if (i <= n) { ag += gn / n; al += ls / n; if (i === n) out[i] = al === 0 ? 100 : 100 - 100 / (1 + ag / al); continue; }
      ag = (ag * (n - 1) + gn) / n; al = (al * (n - 1) + ls) / n;
      out[i] = al === 0 ? 100 : 100 - 100 / (1 + ag / al);
    }
    return out;
  }
  function atr(bars, n) {
    const tr = bars.map((b, i) => i ? Math.max(b.h - b.l, Math.abs(b.h - bars[i - 1].c), Math.abs(b.l - bars[i - 1].c)) : b.h - b.l);
    const out = bars.map(() => null); let a = 0;
    tr.forEach((t, i) => { if (i < n) { a += t / n; if (i === n - 1) out[i] = a; } else { a = (a * (n - 1) + t) / n; out[i] = a; } });
    return out;
  }

  // ================================================================ стакан
  // Нарықтық ордер: деңгейлерді кезекпен жейді. side "buy" - ask-тан, "sell" - bid-тен.
  function fillMarket(book, side, qty) {
    const lv = side === "buy" ? book.asks : book.bids, used = [];
    let left = qty, cost = 0;
    for (const [p, q] of lv) { if (left <= 0) break; const t = Math.min(left, q); used.push([p, t]); cost += p * t; left -= t; }
    const filled = qty - left, avg = filled ? cost / filled : 0, best = lv[0][0];
    return { filled, left, avg, used, slip: filled ? Math.abs(avg - best) : 0 };
  }
  // Лимиттік ордер: бағасы қарсы жақтың ең жақсы бағасына жетсе - бірден (сол бағаға дейін), қалғаны стаканда күтеді
  function limitOrder(book, side, price, qty) {
    const lv = side === "buy" ? book.asks : book.bids, ok = side === "buy" ? (p) => p <= price : (p) => p >= price, used = [];
    let left = qty, cost = 0;
    for (const [p, q] of lv) { if (left <= 0 || !ok(p)) break; const t = Math.min(left, q); used.push([p, t]); cost += p * t; left -= t; }
    const own = side === "buy" ? book.bids : book.asks, ahead = own.filter(([p]) => (side === "buy" ? p > price : p < price) || p === price)
      .filter(([p]) => p === price).reduce((s, [, q]) => s + q, 0);
    return { filled: qty - left, avg: qty - left ? cost / (qty - left) : 0, used, rest: left, queue: ahead };
  }

  // ================================================================ шам
  function candleShape(o, h, l, c) {
    const rg = h - l, body = Math.abs(c - o), up = h - Math.max(o, c), dn = Math.min(o, c) - l;
    if (!(rg > 0)) return { k: "none", t: "Диапазон жоқ: баға өзгермеген" };
    const dir = c > o ? "өспелі" : c < o ? "кемімелі" : "бейтарап";
    if (body <= rg * 0.1) return { k: "doji", t: "Доджи: ашылу мен жабылу дерлік тең, нарық екіұшты" };
    if (body >= rg * 0.9) return { k: "maru", t: `Марубозу (${dir}): көлеңкесіз толық дене, бір жақ толық басым болды` };
    if (dn >= body * 2 && up <= body) return { k: "hammer", t: "Балға: ұзын төменгі көлеңке - төменде сатып алушылар бағаны қайтарды" };
    if (up >= body * 2 && dn <= body) return { k: "star", t: "Құлаған жұлдыз: ұзын жоғарғы көлеңке - жоғарыда сатушылар бағаны түсірді" };
    return { k: c > o ? "bull" : "bear", t: `Қарапайым ${dir} шам` };
  }

  // ================================================================ тәуекелдің модельдері
  const expectancy = (p, rr) => p * rr - (1 - p);
  // Артықшылық: N ойыншы × trades мәміле, ұтыс +win, шығын -loss, әр мәміленің шығыны cost (теңгемен)
  function edgeSim(p, win, loss, cost, start, N, trades, seed) {
    const R = rng(seed == null ? 17 : seed), fin = [];
    for (let k = 0; k < N; k++) { let b = start; for (let t = 0; t < trades && b > 0; t++) b += (R() < p ? win : -loss) - cost; fin.push(Math.max(0, b)); }
    fin.sort((a, b) => a - b);
    const q = (x) => fin[clamp(Math.floor(x * N), 0, N - 1)];
    return { loss: fin.filter((v) => v < start).length / N, p10: q(0.1), med: q(0.5), p90: q(0.9), exp: p * win - (1 - p) * loss - cost };
  }
  // Құлдырау: әр мәміледе ағымдағы шоттың risk үлесі тәуекелде (тіркелген бөлшек)
  function ruinSim(risk, p, rr, N, trades, seed) {
    const R = rng(seed == null ? 29 : seed), dds = [];
    let half = 0;
    for (let k = 0; k < N; k++) {
      let e = 1, pk = 1, dd = 0;
      for (let t = 0; t < trades; t++) { e *= R() < p ? 1 + risk * rr : 1 - risk; pk = Math.max(pk, e); dd = Math.max(dd, 1 - e / pk); }
      dds.push(dd); if (dd >= 0.5) half++;
    }
    dds.sort((a, b) => a - b);
    return { med: dds[Math.floor(N / 2)], p90: dds[Math.floor(N * 0.9)], half: half / N };
  }
  function posSize(acc, riskPct, entry, stop) {
    const d = Math.abs(entry - stop), risk = acc * riskPct / 100;
    if (!(d > 0) || !(entry > 0) || !(acc > 0)) return { qty: 0, value: 0, share: 0, risk: 0, cap: false };
    let qty = Math.floor(risk / d), cap = false;
    if (qty * entry > acc) { qty = Math.floor(acc / entry); cap = true; }
    return { qty, value: qty * entry, share: qty * entry / acc, risk: qty * d, cap };
  }
  // Нөлдік артықшылық: ұтыс пен шығынның мөлшері сақталып, күтім 0 болатын ойыншылардың қаншасы observed-тен кем емес нәтиже көрсетеді
  function zeroEdgeShare(n, avgW, avgL, observed) {
    if (!(n > 0) || !(avgW > 0) || !(avgL > 0)) return 0;
    const p = avgL / (avgW + avgL), q = 1 - p;
    let sum = 0, lg = n * Math.log(q);   // ln P(0 ұтыс), әрі қарай биномдық үлестірімнің келесі мүшесі
    for (let k = 0; k <= n; k++) {
      if ((k * avgW - (n - k) * avgL) / n >= observed - 1e-9) sum += Math.exp(lg);
      lg += Math.log((n - k) / (k + 1)) + Math.log(p / q);
    }
    return Math.min(1, sum);
  }

  // ================================================================ нарық ойыны
  const HIST = 20;   // ойын басталғанда көрінетін тарих
  function newGame(m, cfg) {
    const c = cfg || {}, bars = series(m.seed, m.regime, HIST + m.bars);
    return { m, bars, i: HIST - 1, cash: c.cash || 1000000, start: c.cash || 1000000, fee: c.fee == null ? 0.001 : c.fee, spread: c.spread == null ? 0.0005 : c.spread,
      pos: null, trades: [], peak: c.cash || 1000000, dd: 0, done: false };
  }
  const last = (g) => g.bars[g.i].c;
  const equity = (g, px) => { const p = px == null ? last(g) : px; return !g.pos ? g.cash : g.pos.side === "long" ? g.cash + g.pos.qty * p : g.cash - g.pos.qty * p; };
  const mark = (g, px) => { const e = equity(g, px); g.peak = Math.max(g.peak, e); g.dd = Math.max(g.dd, 1 - e / g.peak); return e; };
  // Позиция ашу: соңғы шамның жабылу бағасымен, спред пен комиссия қосылады. Иін жоқ: позицияның құны шоттан аспайды.
  function openPos(g, side, qty, stop, take) {
    if (g.done) return "Сессия аяқталды.";
    if (g.pos) return "Алдымен ашық позицияны жап.";
    qty = Math.floor(qty);
    if (!(qty >= 1)) return "Көлемі кемінде 1 дана болуы керек.";
    const px = last(g), ex = side === "long" ? px * (1 + g.spread / 2) : px * (1 - g.spread / 2), fee = qty * ex * g.fee, eq = equity(g);
    if (qty * ex + fee > eq) return "Ақша жетпейді: ойында иін жоқ, позицияның құны шоттан аспайды.";
    stop = num(stop, 0) > 0 ? num(stop, 0) : null; take = num(take, 0) > 0 ? num(take, 0) : null;
    if (stop && (side === "long" ? stop >= px : stop <= px)) return side === "long" ? "Лонгта стоп бағадан төмен болуы керек." : "Шортта стоп бағадан жоғары болуы керек.";
    if (take && (side === "long" ? take <= px : take >= px)) return side === "long" ? "Лонгта мақсат бағадан жоғары болуы керек." : "Шортта мақсат бағадан төмен болуы керек.";
    const risk = stop ? qty * Math.abs(ex - stop) + fee * 2 : null;
    g.cash += side === "long" ? -(qty * ex + fee) : qty * ex - fee;
    g.pos = { side, qty, ex, px, stop, take, fee, risk, riskPct: risk == null ? null : risk / eq, eq, at: g.i };
    return "";
  }
  function closePos(g, px, why) {
    const p = g.pos; if (!p) return null;
    const ex = p.side === "long" ? px * (1 - g.spread / 2) : px * (1 + g.spread / 2), fee = p.qty * ex * g.fee;
    g.cash += p.side === "long" ? p.qty * ex - fee : -(p.qty * ex + fee);
    const pnl = p.side === "long" ? (ex - p.ex) * p.qty - p.fee - fee : (p.ex - ex) * p.qty - p.fee - fee;
    const t = { side: p.side, qty: p.qty, entry: r2(p.ex), exit: r2(ex), stop: p.stop, take: p.take, pnl: Math.round(pnl), riskPct: p.riskPct, R: p.risk ? +(pnl / p.risk).toFixed(2) : null, why, bars: g.i - p.at };
    g.trades.push(t); g.pos = null; mark(g, px);
    return t;
  }
  // Келесі шам: стоп пен мақсат шамның ішінде тексеріледі; екеуі бір шамда тисе - сақ болжам: алдымен стоп
  function step(g) {
    if (g.done) return null;
    if (g.i >= g.bars.length - 1) { finish(g); return null; }
    g.i++;
    const b = g.bars[g.i], p = g.pos;
    let hit = null;
    if (p) {
      const L = p.side === "long";
      if (p.stop != null && (L ? b.o <= p.stop : b.o >= p.stop)) hit = closePos(g, b.o, "gap");
      else if (p.stop != null && (L ? b.l <= p.stop : b.h >= p.stop)) hit = closePos(g, p.stop, "stop");
      else if (p.take != null && (L ? b.o >= p.take : b.o <= p.take)) hit = closePos(g, b.o, "take");
      else if (p.take != null && (L ? b.h >= p.take : b.l <= p.take)) hit = closePos(g, p.take, "take");
    }
    mark(g);
    if (g.i >= g.bars.length - 1) finish(g);
    return hit;
  }
  function finish(g) { if (g.done) return; if (g.pos) closePos(g, last(g), "end"); mark(g); g.done = true; }
  // Миссияның ережесі (trading_content.py MISSIONS-пен сәйкес)
  function missionCheck(id, g) {
    const T = g.trades, n = T.length, st = T.every((t) => t.stop != null), eq = equity(g), rk = (x) => T.every((t) => t.riskPct != null && t.riskPct <= x + 1e-9);
    const R = {
      m1: [n >= 1, `Жабылған мәміле: ${n}`],
      m2: [n >= 3 && st, `Мәміле: ${n} (керек ≥ 3), барлығында стоп: ${st ? "иә" : "жоқ"}`],
      m3: [n >= 5 && rk(0.01), `Мәміле: ${n} (керек ≥ 5), әр тәуекел ≤ 1%: ${rk(0.01) ? "иә" : "жоқ"}`],
      m4: [g.dd <= 0.1, `Ең терең құлдырау: ${pct(g.dd)} (керек ≤ 10%)`],
      m5: [n <= 6 && eq >= 970000, `Мәміле: ${n} (керек ≤ 6), шот: ${Math.round(eq)} (керек ≥ 970 000)`],
      m6: [n >= 5 && st && rk(0.02), `Мәміле: ${n} (керек ≥ 5), барлығында стоп: ${st ? "иә" : "жоқ"}, әр тәуекел ≤ 2%: ${rk(0.02) ? "иә" : "жоқ"}`],
    }[id] || [false, ""];
    return { ok: !!(g.done && R[0]), msg: R[1] };
  }
  // Кездейсоқ ойыншылар: сол графикте кездейсоқ бағытпен және мерзіммен, шоттың 30%-ымен, сол шығынмен сауда жасайды
  function randomTraders(g, N, seed) {
    const R = rng(seed == null ? 53 : seed), fin = [];
    for (let k = 0; k < N; k++) {
      const s = newGame(g.m, { cash: g.start, fee: g.fee, spread: g.spread }); s.bars = g.bars;
      let hold = 0;
      while (!s.done) {
        if (!s.pos && R() < 0.12 && s.i < s.bars.length - 2) { const q = Math.floor(equity(s) * 0.3 / last(s)); if (q >= 1) { openPos(s, R() < 0.5 ? "long" : "short", q); hold = 3 + Math.floor(R() * 13); } }
        else if (s.pos && --hold <= 0) closePos(s, last(s), "hand");
        step(s);
      }
      fin.push(equity(s));
    }
    return fin.sort((a, b) => a - b);
  }
  function buyHold(g) {
    const p0 = g.bars[HIST - 1].c * (1 + g.spread / 2), q = Math.floor(g.start / (p0 * (1 + g.fee))), cost = q * p0 * (1 + g.fee);
    const p1 = g.bars[g.bars.length - 1].c * (1 - g.spread / 2);
    return g.start - cost + q * p1 * (1 - g.fee);
  }

  // MA қиылысы: жылдам баяудан жоғары қиса - лонг, төмен қиса - шығу (тек лонг). Комиссия әр жаққа fee.
  function maCross(bars, f, s, fee) {
    const C = bars.map((b) => b.c), A = sma(C, f), B = sma(C, s), tr = [];
    let inP = null, eq = 1;
    for (let i = 1; i < C.length; i++) {
      if (A[i] == null || B[i] == null || A[i - 1] == null || B[i - 1] == null) continue;
      if (inP == null && A[i - 1] <= B[i - 1] && A[i] > B[i]) inP = { i, p: C[i] };
      else if (inP != null && A[i - 1] >= B[i - 1] && A[i] < B[i]) { const r = C[i] / inP.p * (1 - fee) * (1 - fee) - 1; eq *= 1 + r; tr.push({ a: inP.i, b: i, r }); inP = null; }
    }
    if (inP) { const r = C[C.length - 1] / inP.p * (1 - fee) * (1 - fee) - 1; eq *= 1 + r; tr.push({ a: inP.i, b: C.length - 1, r }); }
    return { A, B, tr, ret: eq - 1, hold: C[C.length - 1] / C[0] - 1 };
  }
  const parseR = (s) => (String(s || "").match(/[-+−]?\d+(?:[.,]\d+)?/g) || []).map((x) => parseFloat(x.replace("−", "-").replace(",", "."))).filter(isFinite).slice(0, 500);
  function journal(rs) {
    const W = rs.filter((x) => x > 0), L = rs.filter((x) => x <= 0), n = rs.length;
    let c = 0, pk = 0, dd = 0; rs.forEach((x) => { c += x; pk = Math.max(pk, c); dd = Math.max(dd, pk - c); });
    const aw = W.length ? W.reduce((a, b) => a + b, 0) / W.length : 0, al = L.length ? -L.reduce((a, b) => a + b, 0) / L.length : 0;
    return { n, win: n ? W.length / n : 0, aw, al, exp: n ? rs.reduce((a, b) => a + b, 0) / n : 0, dd, sum: c };
  }
  // Ойындағы көлем: тәуекел = дана × (стопқа дейінгі қашықтық + екі жақтың комиссиясы), иінсіз
  function sizeQty(g, riskPct, stop) {
    const px = g.bars[g.i].c, ex = px * (1 + g.spread / 2), per = Math.abs(ex - stop) + 2 * g.fee * ex, eq = g.pos ? 0 : g.cash;
    if (!(per > 0) || !(stop > 0)) return 0;
    return Math.max(0, Math.min(Math.floor(eq * riskPct / 100 / per), Math.floor(eq / (ex * (1 + g.fee)))));
  }
  G.AO17Trading = { rng, series, agg, sma, rsi, atr, fillMarket, limitOrder, candleShape, expectancy, edgeSim, ruinSim, posSize, zeroEdgeShare,
    newGame, openPos, closePos, step, finish, equity, missionCheck, randomTraders, buyHold, maCross, journal, parseR, sizeQty, HIST };
  if (!G.document) return;   // Node: тек таза функциялар

  // ================================================================ сурет
  // Шамдар графигі (SVG): lines = [{y, c: класс, t: белгі}], over = [{ys, c}] - сызықтар (MA)
  function chart(bars, opt) {
    const o = opt || {}, W = o.w || 640, H = o.h || 240, pad = 6, rt = 54, n = bars.length;
    if (!n) return "";
    const ys = [].concat(...bars.map((b) => [b.h, b.l]), (o.lines || []).map((l) => l.y).filter((y) => y > 0));
    let lo = Math.min(...ys), hi = Math.max(...ys); if (hi - lo < 1e-6) { hi += 1; lo -= 1; }
    const m = (hi - lo) * 0.06; lo -= m; hi += m;
    const cw = (W - rt - pad) / n, X = (i) => pad + cw * (i + 0.5), Y = (p) => pad + (H - 2 * pad) * (1 - (p - lo) / (hi - lo));
    let s = `<svg class="tr-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${o.label || "Бағаның шам графигі"}">`;
    for (let k = 0; k <= 3; k++) { const p = lo + (hi - lo) * (k + 0.5) / 4; s += `<line class="tr-grid" x1="${pad}" x2="${W - rt}" y1="${Y(p).toFixed(1)}" y2="${Y(p).toFixed(1)}"/><text class="tr-tk" x="${W - rt + 4}" y="${(Y(p) + 4).toFixed(1)}">${p2(p)}</text>`; }
    bars.forEach((b, i) => {
      const cl = b.c >= b.o ? "tr-up" : "tr-dn", x = X(i), bw = Math.max(1, cw * 0.62), yt = Y(Math.max(b.o, b.c)), yb = Y(Math.min(b.o, b.c));
      s += `<line class="${cl}" x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${Y(b.h).toFixed(1)}" y2="${Y(b.l).toFixed(1)}"/><rect class="${cl}" x="${(x - bw / 2).toFixed(1)}" y="${yt.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1, yb - yt).toFixed(1)}"/>`;
    });
    (o.over || []).forEach((ln) => { const pts = ln.ys.map((y, i) => y == null ? null : `${X(i).toFixed(1)},${Y(y).toFixed(1)}`).filter(Boolean).join(" "); if (pts) s += `<polyline class="tr-ma ${ln.c}" points="${pts}"/>`; });
    (o.lines || []).forEach((l) => { if (!(l.y > 0)) return; const y = Y(l.y).toFixed(1); s += `<line class="tr-ln ${l.c}" x1="${pad}" x2="${W - rt}" y1="${y}" y2="${y}"/><text class="tr-lt ${l.c}" x="${W - rt + 4}" y="${(+y - 4).toFixed(1)}">${l.t}</text>`; });
    (o.marks || []).forEach((k) => { if (k.i < 0 || k.i >= n) return; s += `<path class="tr-mk ${k.c}" d="M${X(k.i).toFixed(1)} ${Y(k.y).toFixed(1)}l-5 ${k.c === "tr-sell" ? -9 : 9}h10z"/>`; });
    return s + "</svg>";
  }
  const lineChart = (ys, lo, hi, opt) => {
    const o = opt || {}, W = o.w || 640, H = o.h || 90, n = ys.length, X = (i) => 6 + (W - 60) * i / Math.max(1, n - 1), Y = (v) => 6 + (H - 12) * (1 - (v - lo) / (hi - lo));
    const pts = ys.map((y, i) => y == null ? null : `${X(i).toFixed(1)},${Y(y).toFixed(1)}`).filter(Boolean).join(" ");
    return `<svg class="tr-svg tr-sub" viewBox="0 0 ${W} ${H}" role="img" aria-label="${o.label || ""}">${(o.ref || []).map((r) => `<line class="tr-grid" x1="6" x2="${W - 54}" y1="${Y(r).toFixed(1)}" y2="${Y(r).toFixed(1)}"/><text class="tr-tk" x="${W - 50}" y="${(Y(r) + 4).toFixed(1)}">${r}</text>`).join("")}<polyline class="tr-ma ${o.c || "tr-m1"}" points="${pts}"/></svg>`;
  };

  const T = G.AO17SkillTools = G.AO17SkillTools || {};
  const checks = (h, list) => list.map(([t, ok, tip]) => `<li class="${ok ? "is-ok" : "is-no"}"><b>${ok ? "✓" : "✗"} ${h.esc(t)}</b>${ok || !tip ? "" : `<small>${h.esc(tip)}</small>`}</li>`).join("");
  const tg = (h, x) => `${h.fmt(x)} ₸`;
  const nf = (h, name, label, v, step) => `<label class="mk-f"><span>${h.esc(label)}</span><input name="${name}" type="number" min="0" step="${step || "any"}" value="${v}" autocomplete="off"></label>`;
  const live = (root, f) => { root.addEventListener("input", f); root.addEventListener("change", f); f(); };
  const rngIn = (h, name, label, min, max, st, v, unit) => `<label class="mk-rng"><span>${h.esc(label)}</span><input type="range" name="${name}" min="${min}" max="${max}" step="${st}" value="${v}"><output data-u="${unit || ""}">${v}${unit || ""}</output></label>`;
  const outs = (root) => root.querySelectorAll(".mk-rng").forEach((r) => { const i = r.querySelector("input"), u = r.querySelector("output").dataset.u || ""; const t = String(i.value).replace(".", ",") + u; r.querySelector("output").textContent = t; i.setAttribute("aria-valuetext", t); });
  const bar = (h, t, x, max, fmtx) => `<li><span>${t}</span><b>${fmtx ? fmtx(x) : tg(h, x)}</b><span class="mk-bar" aria-hidden="true"><i style="width:${clamp(x / (max || 1) * 100, 0, 100).toFixed(1)}%"></i></span></li>`;

  // ================================================================ 1. Артықшылық
  T.edge = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div>${rngIn(h, "p", "Ұту ықтималдығы", 20, 80, 1, 50, "%")}
      <div class="mk-row">${nf(h, "w", "Ұтыс, ₸", 1000)}${nf(h, "l", "Шығын, ₸", 1000)}${nf(h, "c", "Бір мәміленің шығыны, ₸", 60)}</div>
      <div class="mk-row"><button type="button" class="btn secondary" data-p="50,1000,1000,0">Тиын (шығынсыз)</button><button type="button" class="btn secondary" data-p="50,1000,1000,60">Тиын + шығын</button><button type="button" class="btn secondary" data-p="40,2000,1000,60">40% ұту, 2:1</button></div>
      <p class="mk-note">Әр ойыншының шоты 100 000 ₸ (ойын ақшасы), 100 мәміле, 1000 ойыншы. Кездейсоқ сандардың бастапқы саны (seed) бекітілген: нәтиже қайталанады.</p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><ol class="mk-bars" data-c></ol><ul class="mk-res" data-r></ul></div></div>`;
    h.fillForm(root, h.get("edge", null));
    root.addEventListener("click", (e) => { const b = e.target.closest("[data-p]"); if (!b) return; const [p, w, l, c] = b.dataset.p.split(","); h.fillForm(root, { p, w, l, c }); draw(); });
    const draw = () => {
      outs(root);
      const v = h.readForm(root), p = clamp(num(v.p, 50), 1, 99) / 100, w = Math.max(0, num(v.w, 0)), l = Math.max(0, num(v.l, 0)), c = Math.max(0, num(v.c, 0));
      const S = edgeSim(p, w, l, c, 100000, 1000, 100, 17);
      root.querySelector("[data-s]").innerHTML = `Бір мәміленің күтімі: <b>${S.exp >= 0 ? "+" : ""}${tg(h, S.exp)}</b>. Шығынға шыққан ойыншылар: <b>${pct(S.loss, 0)}</b>`;
      const mx = Math.max(S.p90, 100000);
      root.querySelector("[data-c]").innerHTML = bar(h, "Нашар 10% ойыншы", S.p10, mx) + bar(h, "Медиана", S.med, mx) + bar(h, "Жақсы 10% ойыншы", S.p90, mx) + bar(h, "Бастапқы шот", 100000, mx);
      root.querySelector("[data-r]").innerHTML = checks(h, [
        ["Күтім оң: ұзақ мерзімде шот өседі", S.exp > 0, "Күтім ≤ 0: ереже жоқ, кездейсоқтық пен шығын ғана. Ойыншылардың көбі уақыт өте ақша жоғалтады."],
        ["Бір мәміленің шығыны артықшылықтан кіші", c < p * w - (1 - p) * l, "Шығын артықшылықтан үлкен не артықшылық жоқ: жиі сауда - тұрақты шығын."],
      ]);
      h.put("edge", Object.assign({}, v, { done: true, exp: Math.round(S.exp), loss: +S.loss.toFixed(3) }));
    };
    live(root, draw);
  };

  // ================================================================ 2-3. Стакан
  T.book = (root, h) => {
    const B = { bids: h.DATA.bids || [], asks: h.DATA.asks || [] };
    if (!B.bids.length || !B.asks.length) { root.innerHTML = '<p class="mk-nojs">Стаканның дерегі жоқ.</p>'; return; }
    const mid = (B.bids[0][0] + B.asks[0][0]) / 2;
    root.innerHTML = `<div class="mk-grid2"><div>
      <div class="mk-row"><label class="mk-f mk-f-s"><span>Ордердің түрі</span><select name="t"><option value="mkt">Нарықтық</option><option value="lim">Лимиттік</option></select></label>
      <label class="mk-f mk-f-s"><span>Бағыты</span><select name="s"><option value="buy">Сатып алу</option><option value="sell">Сату</option></select></label></div>
      <div class="mk-row">${nf(h, "q", "Көлемі, дана", 250, 1)}<label class="mk-f" data-lp><span>Лимит бағасы</span><input name="p" type="number" step="0.5" min="0" value="999.5"></label></div>
      <div class="mk-tw" tabindex="0" role="region" aria-label="Стакан"><table class="mk-tab tr-book"><caption class="sr-only">SIM-1 стаканы: жоғарыда сатушылар, төменде сатып алушылар</caption>
      <thead><tr><th scope="col">Сатушылар (ask), дана</th><th scope="col">Баға</th><th scope="col">Сатып алушылар (bid), дана</th></tr></thead><tbody data-b></tbody></table></div>
      <p class="mk-note">Спред: ${p2(B.asks[0][0] - B.bids[0][0])} · ортаңғы баға ${p2(mid)}. Актив пен стакан жасанды.</p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><ol class="mk-tips" data-st></ol><ul class="mk-res" data-r></ul></div></div>`;
    h.fillForm(root, h.get("book", null));
    const draw = () => {
      const v = h.readForm(root), lim = v.t === "lim", side = v.s === "sell" ? "sell" : "buy", q = Math.max(0, Math.floor(num(v.q, 0))), P = num(v.p, 0);
      root.querySelector("[data-lp]").hidden = !lim;
      const R = lim ? limitOrder(B, side, P, q) : fillMarket(B, side, q), used = new Set(R.used.map(([p]) => p));
      root.querySelector("[data-b]").innerHTML = B.asks.slice().reverse().map(([p, n]) => `<tr class="tr-ask${used.has(p) ? " is-hit" : ""}"><td>${n}</td><th scope="row">${p2(p)}</th><td></td></tr>`).join("")
        + B.bids.map(([p, n]) => `<tr class="tr-bid${used.has(p) ? " is-hit" : ""}"><td></td><th scope="row">${p2(p)}</th><td>${n}</td></tr>`).join("");
      const best = side === "buy" ? B.asks[0][0] : B.bids[0][0];
      let s, st = [];
      if (!q) s = "Көлемді жаз.";
      else if (!lim) {
        s = R.filled ? `Орындалды: <b>${R.filled} дана</b>, орташа баға <b>${p2(R.avg)}</b>` : "Орындалмады.";
        st = R.used.map(([p, t]) => `${t} дана × ${p2(p)}`);
        if (R.left) st.push(`Стаканда жетпеді: ${R.left} дана орындалмады`);
        if (R.filled) st.push(`Сырғу: ең жақсы баға ${p2(best)}, орташа ${p2(R.avg)} - айырма ${p2(R.slip)} (${pct(R.slip / best, 2)}), бүкіл ордерге ≈ ${tg(h, R.slip * R.filled)}`);
      } else if (!(P > 0)) s = "Лимит бағасын жаз.";
      else {
        s = R.filled ? `Бірден орындалды: <b>${R.filled} дана</b>` + (R.rest ? `, ${R.rest} дана ${p2(P)} бағасында күтеді` : "") : `Ордер стаканда <b>${p2(P)}</b> бағасында күтеді`;
        st = R.used.map(([p, t]) => `${t} дана × ${p2(p)}`);
        if (R.rest) st.push(R.queue ? `Сенің алдыңда осы бағада ${R.queue} дана тұр: олар бірінші орындалады` : "Бұл бағада сен бірінші тұрсың");
        if (R.rest) st.push(side === "buy" ? "Баға осы деңгейге дейін түспесе, ордер орындалмайды" : "Баға осы деңгейге дейін өспесе, ордер орындалмайды");
      }
      root.querySelector("[data-s]").innerHTML = s;
      root.querySelector("[data-st]").innerHTML = st.map((x) => `<li>${x}</li>`).join("");
      root.querySelector("[data-r]").innerHTML = checks(h, lim ? [
        ["Лимит бағаны бақылайды", true],
        ["Бірақ орындалуға кепіл жоқ", !!R.filled && !R.rest, "Лимиттік ордер баға жетпесе, күте береді."],
      ] : [
        ["Нарықтық ордер бірден орындалады", R.filled > 0],
        ["Сырғу 0,1%-дан аспайды", q > 0 && R.filled > 0 && R.slip / best <= 0.001, "Көлем үлкен: бірнеше деңгейді жедің. Көлемді азайт не лимиттік ордер қолдан."],
      ]);
      const prev = h.get("book", {}) || {};
      h.put("book", Object.assign({}, v, { done: true, mkt: prev.mkt || !lim, lim: prev.lim || lim }));
    };
    live(root, draw);
  };

  // ================================================================ 4. Шам
  T.candle = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row">${nf(h, "o", "Ашылу", 1000)}${nf(h, "hi", "Ең жоғары", 1012)}</div>
      <div class="mk-row">${nf(h, "lo", "Ең төмен", 960)}${nf(h, "c", "Жабылу", 1006)}</div>
      <div class="mk-row"><button type="button" class="btn secondary" data-p="1000,1012,960,1006">Балға</button><button type="button" class="btn secondary" data-p="1000,1001,980,999.6">Доджи</button><button type="button" class="btn secondary" data-p="1000,1040,999,1039">Марубозу</button><button type="button" class="btn secondary" data-p="1000,1045,980,987">Жұлдыз</button></div></div>
      <div class="mk-out" aria-live="polite"><div class="tr-candle" data-g></div><p class="mk-big" data-s></p><ol class="mk-tips" data-st></ol><ul class="mk-res" data-r></ul></div></div>`;
    h.fillForm(root, h.get("candle", null));
    root.addEventListener("click", (e) => { const b = e.target.closest("[data-p]"); if (!b) return; const [o, hi, lo, c] = b.dataset.p.split(","); h.fillForm(root, { o, hi, lo, c }); draw(); });
    const draw = () => {
      const v = h.readForm(root), o = num(v.o, 0), hi = num(v.hi, 0), lo = num(v.lo, 0), c = num(v.c, 0);
      const ok = hi >= Math.max(o, c) && lo <= Math.min(o, c) && lo > 0;
      if (!ok) {
        root.querySelector("[data-g]").innerHTML = ""; root.querySelector("[data-st]").innerHTML = "";
        root.querySelector("[data-s]").innerHTML = "Мұндай шам болмайды: ең жоғары баға ашылу мен жабылудан төмен, ал ең төмен баға олардан жоғары бола алмайды.";
        root.querySelector("[data-r]").innerHTML = ""; return;
      }
      const sh = candleShape(o, hi, lo, c), rg = hi - lo, body = Math.abs(c - o);
      root.querySelector("[data-g]").innerHTML = chart([{ o, h: hi, l: lo, c }], { w: 220, h: 220, label: "Шам" });
      root.querySelector("[data-s]").innerHTML = `<b>${h.esc(sh.t)}</b>`;
      root.querySelector("[data-st]").innerHTML = [`Дене: |${p2(c)} - ${p2(o)}| = ${p2(body)}${rg ? ` (диапазонның ${pct(body / rg, 0)}-ы)` : ""}`, `Жоғарғы көлеңке: ${p2(hi - Math.max(o, c))}`,
        `Төменгі көлеңке: ${p2(Math.min(o, c) - lo)}`, `Түсі: ${c > o ? "жасыл (жабылу > ашылу)" : c < o ? "қызыл (жабылу < ашылу)" : "бейтарап"}`].map((x) => `<li>${x}</li>`).join("");
      root.querySelector("[data-r]").innerHTML = checks(h, [["Бір шам - сигнал емес: оны тренд пен деңгейдің контексінде оқы", true]]);
      const seen = (h.get("candle", {}) || {}).seen || [];
      h.put("candle", Object.assign({}, v, { seen: seen.includes(sh.k) ? seen : seen.concat(sh.k) }));
    };
    live(root, draw);
  };

  // ================================================================ 5. Тренд
  const RG = { up: "Өсу", down: "Түсу", flat: "Бүйір (флэт)" };
  T.trend = (root, h) => {
    const rounds = h.DATA.rounds || [];
    const st = h.get("trend", null) || {};
    root.innerHTML = `<div class="mk-row"><label class="mk-f mk-f-s"><span>Таймфрейм</span><select name="tf"><option value="1">Кіші: 1 шам = 1 кезең</option><option value="5">Үлкен: 5 кезең бір шамда</option></select></label></div>
      <form class="tr-rounds" data-f novalidate>${rounds.map(([seed], k) => `<fieldset class="mk-q tr-round" data-k="${k}"><legend><span class="mk-qn">${k + 1}</span> График ${k + 1}</legend><div data-g></div>
      <div class="tr-opts">${Object.keys(RG).map((r) => `<label class="mk-opt"><input type="radio" name="r${k}" value="${r}"> <span>${RG[r]}</span></label>`).join("")}</div><p class="mk-why" hidden></p></fieldset>`).join("")}
      <p class="mk-qa"><button class="btn gold" type="submit">Тексеру</button> <span class="mk-qres" data-s aria-live="polite"></span></p></form>`;
    const S = rounds.map(([seed, rg]) => series(seed, rg, 80));
    const paint = () => {
      const tf = +root.querySelector("[name=tf]").value || 1;
      root.querySelectorAll(".tr-round").forEach((fs, k) => { fs.querySelector("[data-g]").innerHTML = chart(tf > 1 ? agg(S[k], tf) : S[k], { h: 150, label: `${k + 1}-график` }); });
    };
    root.querySelector("[name=tf]").addEventListener("change", paint);
    paint();
    const form = root.querySelector("[data-f]");
    (st.ans || []).forEach((a, k) => { const i = a && form.querySelector(`input[name=r${k}][value="${a}"]`); if (i) i.checked = true; });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      let ok = 0;
      const ans = rounds.map(([, rg], k) => {
        const fs = form.querySelector(`[data-k="${k}"]`), p = fs.querySelector("input:checked"), good = p && p.value === rg, b = S[k];
        fs.classList.toggle("is-ok", !!good); fs.classList.toggle("is-bad", !!p && !good);
        const w = fs.querySelector(".mk-why"), ch = b[b.length - 1].c / b[0].o - 1;
        w.hidden = !p; w.textContent = `Дұрыс жауап: ${RG[rg]}. Барлық кезеңдегі өзгеріс: ${ch >= 0 ? "+" : ""}${pct(ch)}.`;
        if (good) ok++;
        return p ? p.value : null;
      });
      root.querySelector("[data-s]").textContent = `${ok} / ${rounds.length} дұрыс.` + (ok >= 6 ? " Жақсы ✓" : " Үлкен таймфреймге ауысып, шыңдар мен шұңқырларға қара.");
      h.put("trend", { ans, score: ok });
    });
  };

  // ================================================================ 6. Деңгейлер
  T.levels = (root, h) => {
    const bars = series(3030, "flat", 120, { vol: 0.009 });
    const q = (xs, x) => { const s = xs.slice().sort((a, b) => a - b); return s[clamp(Math.floor(x * s.length), 0, s.length - 1)]; };
    const sup = q(bars.map((b) => b.l), 0.08), res = q(bars.map((b) => b.h), 0.92);
    root.innerHTML = `<div data-g></div><div class="mk-grid2"><div><div class="mk-row">${nf(h, "s", "Қолдау (төменгі деңгей)", "")}${nf(h, "r", "Кедергі (жоғарғы деңгей)", "")}</div>
      <p class="mk-note">Графиктің оң жағындағы шкаламен бағала. Деңгей - сызық емес, аймақ: ±1% жеткілікті.</p>
      <p class="mk-f mk-f-b"><button type="button" class="btn secondary" data-show>Жауапты көрсету</button></p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><ul class="mk-res" data-r></ul></div></div>`;
    h.fillForm(root, h.get("levels", null));
    let show = false;
    root.querySelector("[data-show]").addEventListener("click", () => { show = true; draw(); });
    const touches = (y, side) => bars.filter((b) => side === "s" ? Math.abs(b.l - y) / y <= 0.01 : Math.abs(b.h - y) / y <= 0.01).length;
    const draw = () => {
      const v = h.readForm(root), s = num(v.s, 0), r = num(v.r, 0);
      const lines = [{ y: s, c: "tr-sup", t: "қолдау" }, { y: r, c: "tr-res", t: "кедергі" }];
      if (show) lines.push({ y: sup, c: "tr-ans", t: "Q" }, { y: res, c: "tr-ans", t: "K" });
      root.querySelector("[data-g]").innerHTML = chart(bars, { lines, label: "Диапазондағы баға" });
      const okS = s > 0 && Math.abs(s - sup) / sup <= 0.015, okR = r > 0 && Math.abs(r - res) / res <= 0.015;
      root.querySelector("[data-s]").innerHTML = s > 0 || r > 0 ? `Тиюлер: қолдауға <b>${s > 0 ? touches(s, "s") : 0}</b>, кедергіге <b>${r > 0 ? touches(r, "r") : 0}</b>` + (show ? ` · жауап: қолдау ≈ ${p2(sup)}, кедергі ≈ ${p2(res)}` : "") : "Екі деңгейді жаз.";
      root.querySelector("[data-r]").innerHTML = checks(h, [
        ["Қолдау бағаның бірнеше рет тоқтаған аймағында", okS, "Баға бірнеше рет төмендеп, кері бұрылған аймақты ізде."],
        ["Кедергі бағаның бірнеше рет тоқтаған аймағында", okR, "Баға бірнеше рет өсіп, кері түскен аймақты ізде."],
        ["Қолдау кедергіден төмен", s > 0 && r > s],
      ]);
      h.put("levels", Object.assign({}, v, { ok: okS && okR }));
    };
    live(root, draw);
  };

  // ================================================================ 7. Индикаторлар
  T.ind = (root, h) => {
    root.innerHTML = `<div class="mk-row"><label class="mk-f mk-f-s"><span>Нарық</span><select name="m"><option value="up">Тренд (өсу)</option><option value="flat">Бүйір (флэт)</option><option value="down">Тренд (түсу)</option></select></label>
      <label class="mk-f mk-f-s"><span>Жылдам MA</span><input type="number" name="f" min="2" max="50" value="10"></label><label class="mk-f mk-f-s"><span>Баяу MA</span><input type="number" name="s" min="3" max="150" value="30"></label>
      <p class="mk-f mk-f-b"><button type="button" class="btn secondary" data-n>Басқа график</button></p></div>
      <div data-g></div><div data-rsi></div><div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><ol class="mk-tips" data-st></ol><ul class="mk-res" data-r></ul></div>`;
    const st = h.get("ind", null) || {};
    h.fillForm(root, st);
    let k = 0;
    root.querySelector("[data-n]").addEventListener("click", () => { k++; draw(); });
    const draw = () => {
      const v = h.readForm(root), m = ["up", "flat", "down"].includes(v.m) ? v.m : "up", f = clamp(Math.round(num(v.f, 10)), 2, 50), s = clamp(Math.round(num(v.s, 30)), f + 1, 150);
      const bars = series({ up: 707, flat: 303, down: 606 }[m] + k * 97, m, 160), X = maCross(bars, f, s, 0.001), R = rsi(bars.map((b) => b.c), 14);
      const marks = [].concat(...X.tr.map((t) => [{ i: t.a, y: bars[t.a].l, c: "tr-buy" }, { i: t.b, y: bars[t.b].h, c: "tr-sell" }]));
      root.querySelector("[data-g]").innerHTML = chart(bars, { over: [{ ys: X.A, c: "tr-m1" }, { ys: X.B, c: "tr-m2" }], marks, label: "Баға, жылдам және баяу MA" })
        + `<p class="tr-leg"><span class="tr-k tr-m1"></span> MA(${f}) <span class="tr-k tr-m2"></span> MA(${s}) ▲ кіру ▼ шығу</p>`;
      root.querySelector("[data-rsi]").innerHTML = lineChart(R, 0, 100, { ref: [30, 70], c: "tr-m3", label: "RSI(14)" }) + `<p class="tr-leg">RSI(14): 70-тен жоғары - «қызған», 30-дан төмен - «суыған». Трендте ұзақ сол аймақта тұра алады.</p>`;
      const win = X.tr.filter((t) => t.r > 0).length;
      root.querySelector("[data-s]").innerHTML = `Қиылыс ережесі: <b>${X.ret >= 0 ? "+" : ""}${pct(X.ret)}</b> · жай ұстау: <b>${X.hold >= 0 ? "+" : ""}${pct(X.hold)}</b>`;
      root.querySelector("[data-st]").innerHTML = [`Мәміле: ${X.tr.length}, ұтысты: ${win}`, `Комиссия әр жаққа 0,1%: барлығы ≈ ${pct(X.tr.length * 0.002)}`].map((x) => `<li>${x}</li>`).join("");
      root.querySelector("[data-r]").innerHTML = checks(h, [
        ["Ереже бұл графикте жай ұстаудан жақсы", X.ret > X.hold, m === "flat" ? "Флэтте MA жиі қиылысады: көп жалған сигнал және шығын." : "Индикатор кешігеді: трендтің басы мен соңын жоғалтады."],
        ["Индикатор бағадан кешігеді (MA - өткеннің орташасы)", true],
      ]);
      const tried = st.tried || [];
      st.tried = tried.includes(m) ? tried : tried.concat(m);
      h.put("ind", Object.assign({}, v, { tried: st.tried }));
    };
    live(root, draw);
  };

  // ================================================================ 8. ATR
  T.vol = (root, h) => {
    root.innerHTML = `<div class="mk-row"><label class="mk-f mk-f-s"><span>Нарық</span><select name="m"><option value="calm">Тыныш</option><option value="news">Жаңалықты (құбылмалы)</option></select></label>
      ${nf(h, "acc", "Шот, ₸ (ойын)", 1000000)}<label class="mk-f mk-f-s"><span>Тәуекел, %</span><input type="number" name="rk" min="0.1" max="5" step="0.1" value="1"></label>
      <label class="mk-f mk-f-s"><span>Стоп = ATR ×</span><input type="number" name="k" min="0.5" max="4" step="0.5" value="2"></label></div>
      <div data-g></div><div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><ol class="mk-tips" data-st></ol><ul class="mk-res" data-r></ul></div>`;
    h.fillForm(root, h.get("vol", null));
    const draw = () => {
      const v = h.readForm(root), news = v.m === "news", bars = series(news ? 8080 : 8081, "flat", 100, { vol: news ? 0.024 : 0.006 }), A = atr(bars, 14), a = A[A.length - 1], c = bars[bars.length - 1].c;
      const k = clamp(num(v.k, 2), 0.5, 4), acc = Math.max(0, num(v.acc, 1000000)), rk = clamp(num(v.rk, 1), 0.1, 5), stopD = a * k, P = posSize(acc, rk, c, c - stopD);
      root.querySelector("[data-g]").innerHTML = chart(bars, { lines: [{ y: c - stopD, c: "tr-sup", t: "стоп" }], label: "Баға және ATR бойынша стоп" });
      root.querySelector("[data-s]").innerHTML = `ATR(14) = <b>${p2(a)}</b> (${pct(a / c, 2)} бағадан)`;
      root.querySelector("[data-st]").innerHTML = [`Бір шамның қалыпты тербелісі ≈ ${p2(a)}`, `Стоптың қашықтығы: ${p2(a)} × ${String(k).replace(".", ",")} = ${p2(stopD)}`,
        `Лонгта стоп: ${p2(c)} - ${p2(stopD)} = ${p2(c - stopD)}`, `${String(rk).replace(".", ",")}% тәуекелге көлем: ${h.fmt(P.qty)} дана (${tg(h, P.value)})${P.cap ? ", шот жетпейді" : ""}`].map((x) => `<li>${x}</li>`).join("");
      root.querySelector("[data-r]").innerHTML = checks(h, [
        ["Стоп қалыпты тербелістен алыс (≥ 1,5 ATR)", k >= 1.5, "Стоп тым жақын: кездейсоқ тербеліс шығарып жібереді."],
        ["Құбылмалы нарықта көлем кішірейді", true],
      ]);
      h.put("vol", Object.assign({}, v, { done: true }));
    };
    live(root, draw);
  };

  // ================================================================ 9. Шығындар
  T.costs = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row">${nf(h, "acc", "Шот, ₸", 500000)}${nf(h, "sz", "Бір мәміленің көлемі, ₸", 250000)}</div>
      <div class="mk-row">${nf(h, "n", "Күніне мәміле", 6)}<label class="mk-f mk-f-s"><span>Бір жақтың шығыны (комиссия + спред), %</span><input type="number" name="c" min="0" max="2" step="0.01" value="0.15"></label></div>
      <label class="mk-f mk-f-s"><span>Айына сауда күндері</span><input type="number" name="d" min="1" max="31" value="21"></label></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><ol class="mk-tips" data-st></ol><ul class="mk-res" data-r></ul></div></div>`;
    h.fillForm(root, h.get("costs", null));
    live(root, () => {
      const v = h.readForm(root), acc = num(v.acc, 0), sz = num(v.sz, 0), n = Math.max(0, num(v.n, 0)), c = Math.max(0, num(v.c, 0)) / 100, d = clamp(num(v.d, 21), 1, 31);
      const one = sz * c * 2, mo = one * n * d, sh = acc > 0 ? mo / acc : 0;
      root.querySelector("[data-s]").innerHTML = acc > 0 ? `Айына шығын: <b>${tg(h, mo)}</b> = шоттың <b>${pct(sh)}</b>` : "Шотты жаз.";
      root.querySelector("[data-st]").innerHTML = [`Бір мәміле (кіру + шығу): ${tg(h, sz)} × ${pct(c, 2)} × 2 = ${tg(h, one)}`, `Айына: ${tg(h, one)} × ${n} × ${d} күн = ${tg(h, mo)}`,
        `Шығынсыз қалу үшін айына шотты ${pct(sh)} өсіру керек: бұл тек шығынды жабады`].map((x) => `<li>${x}</li>`).join("");
      root.querySelector("[data-r]").innerHTML = checks(h, [
        ["Айлық шығын шоттың 2%-ынан аспайды", acc > 0 && sh <= 0.02, "Мәміле санын азайт: жиі сауда - тұрақты шығын."],
        ["Бір мәміле шоттың жартысынан аспайды", acc > 0 && sz <= acc * 0.5, "Үлкен позиция - үлкен шығын және үлкен тәуекел."],
      ]);
      h.put("costs", Object.assign({}, v, { month: Math.round(mo), share: +sh.toFixed(4) }));
    });
  };

  // ================================================================ 10. R:R және күтім
  T.rr = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row">${nf(h, "e", "Кіру", 1000)}${nf(h, "s", "Стоп", 980)}${nf(h, "t", "Мақсат", 1040)}</div>
      ${rngIn(h, "p", "Күтілетін ұту үлесі", 10, 90, 1, 40, "%")}<p class="mk-note">Мақсат кіруден жоғары болса - лонг, төмен болса - шорт. Комиссия бұл есепте жоқ.</p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><ol class="mk-tips" data-st></ol><ul class="mk-res" data-r></ul></div></div>`;
    h.fillForm(root, h.get("rr", null));
    live(root, () => {
      outs(root);
      const v = h.readForm(root), e = num(v.e, 0), s = num(v.s, 0), t = num(v.t, 0), p = clamp(num(v.p, 40), 1, 99) / 100, L = t > e;
      const ok = e > 0 && s > 0 && t > 0 && (L ? s < e : s > e) && t !== e, risk = Math.abs(e - s), rew = Math.abs(t - e), rr = risk ? rew / risk : 0, be = 1 / (1 + rr), ex = expectancy(p, rr);
      root.querySelector("[data-s]").innerHTML = ok ? `R:R = <b>1 : ${rr.toFixed(2).replace(".", ",")}</b> · күтім <b>${ex >= 0 ? "+" : ""}${ex.toFixed(2).replace(".", ",")}R</b>` : "Стоп кірудің бір жағында, мақсат екінші жағында болуы керек.";
      root.querySelector("[data-st]").innerHTML = ok ? [`${L ? "Лонг" : "Шорт"}: тәуекел ${p2(risk)}, мақсат ${p2(rew)}`, `Шығынсыздық үшін ұту үлесі: 1 / (1 + ${rr.toFixed(2).replace(".", ",")}) = ${pct(be)}`,
        `Күтім: ${pct(p, 0)} × ${rr.toFixed(2).replace(".", ",")} - ${pct(1 - p, 0)} × 1 = ${ex.toFixed(2).replace(".", ",")}R`].map((x) => `<li>${x}</li>`).join("") : "";
      root.querySelector("[data-r]").innerHTML = ok ? checks(h, [
        ["Күтім оң", ex > 0, `Ұту үлесі ${pct(be)}-дан жоғары болуы керек не R:R үлкейсін.`],
        ["Ұту үлесі шынайы (≤ 60%)", p <= 0.6, "Жоғары ұту үлесін дәлелдеу үшін жүздеген мәміленің журналы керек."],
      ]) : "";
      h.put("rr", Object.assign({}, v, { ok: ok && ex > 0 }));
    });
  };

  // ================================================================ 11. Позиция көлемі
  T.size = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row">${nf(h, "acc", "Шот, ₸", 1000000)}<label class="mk-f mk-f-s"><span>Тәуекел, шоттың %</span><input type="number" name="rk" min="0.1" max="10" step="0.1" value="1"></label></div>
      <div class="mk-row">${nf(h, "e", "Кіру бағасы", 1000)}${nf(h, "s", "Стоп бағасы", 975)}</div><p class="mk-note">Иін жоқ: позицияның құны шоттан аспайды. Комиссия бұл есепте жоқ.</p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><ol class="mk-tips" data-st></ol><ul class="mk-res" data-r></ul></div></div>`;
    h.fillForm(root, h.get("size", null));
    live(root, () => {
      const v = h.readForm(root), acc = num(v.acc, 0), rk = clamp(num(v.rk, 1), 0.01, 100), e = num(v.e, 0), s = num(v.s, 0), P = posSize(acc, rk, e, s), d = Math.abs(e - s);
      root.querySelector("[data-s]").innerHTML = P.qty ? `Көлем: <b>${h.fmt(P.qty)} дана</b> (${tg(h, P.value)}, шоттың ${pct(P.share, 0)})` : "Шот, кіру және стоп бағасын жаз.";
      root.querySelector("[data-st]").innerHTML = P.qty ? [`Тәуекел: ${tg(h, acc)} × ${String(rk).replace(".", ",")}% = ${tg(h, acc * rk / 100)}`, `Бір дананың тәуекелі: |${p2(e)} - ${p2(s)}| = ${p2(d)}`,
        `Көлем: ${tg(h, acc * rk / 100)} / ${p2(d)} = ${h.fmt(P.qty)} дана` + (P.cap ? " (шот жетпейді: көлем шотпен шектелді)" : ""), `Стоп тиген кездегі шығын ≈ ${tg(h, P.risk)}`].map((x) => `<li>${x}</li>`).join("") : "";
      root.querySelector("[data-r]").innerHTML = checks(h, [
        ["Тәуекел шоттың 1%-ынан аспайды", rk <= 1, "1% ережесі: бір мәміле шотты ешқашан қатты зақымдамайды."],
        ["Көлем дұрыс есептелді", P.qty >= 1, "Стоп кіру бағасынан өзгеше болуы керек."],
      ]);
      h.put("size", Object.assign({}, v, { qty: P.qty, ok: rk <= 1 && P.qty >= 1 }));
    });
  };

  // ================================================================ 12. Құлдырау және иін
  T.ruin = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div>${rngIn(h, "rk", "Бір мәміледегі тәуекел", 0.5, 20, 0.5, 1, "%")}${rngIn(h, "p", "Ұту үлесі", 20, 70, 1, 45, "%")}${rngIn(h, "rr", "R:R (ұтыс / шығын)", 0.5, 4, 0.1, 1.5, "")}
      <div class="mk-row"><button type="button" class="btn secondary" data-rk="1">1%</button><button type="button" class="btn secondary" data-rk="5">5%</button><button type="button" class="btn secondary" data-rk="10">10%</button></div>
      ${rngIn(h, "lev", "Иін (тек есеп үшін, ойында жоқ)", 1, 50, 1, 1, "×")}</div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><ol class="mk-bars" data-c></ol><p class="mk-note" data-l></p><ul class="mk-res" data-r></ul></div></div>`;
    const st = h.get("ruin", null) || {};
    h.fillForm(root, st);
    root.addEventListener("click", (e) => { const b = e.target.closest("[data-rk]"); if (b) { root.querySelector("[name=rk]").value = b.dataset.rk; draw(); } });
    const draw = () => {
      outs(root);
      const v = h.readForm(root), rk = clamp(num(v.rk, 1), 0.5, 20) / 100, p = clamp(num(v.p, 45), 1, 99) / 100, rr = clamp(num(v.rr, 1.5), 0.1, 10), lev = clamp(num(v.lev, 1), 1, 100);
      const S = ruinSim(rk, p, rr, 1000, 100, 29), B = ruinSim(0.01, p, rr, 1000, 100, 29), fp = (x) => pct(x, 0);
      root.querySelector("[data-s]").innerHTML = `Шоттың жартысын жоғалтқандар: <b>${pct(S.half, 1)}</b> (1% тәуекелде: ${pct(B.half, 1)})`;
      root.querySelector("[data-c]").innerHTML = bar(h, `Медиана құлдырау, ${pct(rk, 1)}`, S.med, 1, fp) + bar(h, `Нашар 10% құлдырау, ${pct(rk, 1)}`, S.p90, 1, fp) + bar(h, "Медиана құлдырау, 1%", B.med, 1, fp) + bar(h, "Нашар 10% құлдырау, 1%", B.p90, 1, fp);
      root.querySelector("[data-l]").textContent = `Иін ×${lev}: бағаның ${pct(1 / lev, 1)} қарсы қозғалысы бүкіл шотты жояды.` + (lev > 1 ? " Иінмен шығын салымнан тезірек өседі." : "");
      root.querySelector("[data-r]").innerHTML = checks(h, [
        ["Тәуекел 2%-дан аспайды", rk <= 0.02, "Үлкен тәуекелде қатарынан бірнеше шығын шотты терең құлдыратады."],
        [`Құлдыраудан қалпына келу: -${pct(S.p90, 0)} түскен шот +${pct(S.p90 < 1 ? S.p90 / (1 - S.p90) : 99, 0)} өсуі керек`, S.p90 <= 0.3, "Құлдырау тереңдеген сайын қалпына келтіру қиындайды."],
      ]);
      const tried = st.tried || [], k = String(Math.round(rk * 1000) / 10);
      st.tried = tried.includes(k) ? tried : tried.concat(k).slice(-20);
      h.put("ruin", Object.assign({}, v, { tried: st.tried, done: st.tried.some((x) => +x <= 1) && st.tried.some((x) => +x > 1) }));
    };
    live(root, draw);
  };

  // ================================================================ 13. Психология
  T.bias = (root, h) => {
    const C = h.DATA.cases || [], BI = h.DATA.biases || {}, st = h.get("bias", null) || {};
    root.innerHTML = `<form class="tr-cases" data-f novalidate>${C.map(([t], k) => `<fieldset class="mk-q tr-case" data-k="${k}"><legend><span class="mk-qn">${k + 1}</span> «${h.esc(t)}»</legend>
      <div class="tr-opts">${Object.keys(BI).map((b) => `<label class="mk-opt"><input type="radio" name="b${k}" value="${b}"> <span>${h.esc(BI[b])}</span></label>`).join("")}</div><p class="mk-why" hidden></p></fieldset>`).join("")}
      <p class="mk-qa"><button class="btn gold" type="submit">Тексеру</button> <span class="mk-qres" data-s aria-live="polite"></span></p></form>`;
    const form = root.querySelector("[data-f]");
    (st.ans || []).forEach((a, k) => { const i = a && form.querySelector(`input[name=b${k}][value="${a}"]`); if (i) i.checked = true; });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      let ok = 0, empty = 0;
      const ans = C.map(([, key, why], k) => {
        const fs = form.querySelector(`[data-k="${k}"]`), p = fs.querySelector("input:checked"), good = p && p.value === key;
        fs.classList.toggle("is-ok", !!good); fs.classList.toggle("is-bad", !!p && !good);
        fs.querySelectorAll(".mk-opt").forEach((o) => o.classList.toggle("is-right", !!p && o.querySelector("input").value === key));
        const w = fs.querySelector(".mk-why"); w.hidden = !p; w.textContent = `${BI[key] || key}. ${why}`;
        if (good) ok++; if (!p) empty++;
        return p ? p.value : null;
      });
      root.querySelector("[data-s]").textContent = `${ok} / ${C.length} дұрыс.` + (empty ? ` Жауапсыз: ${empty}.` : ok >= 7 ? " Тамаша ✓" : " Түсіндірмені оқып, қайта қара.");
      h.put("bias", { ans, score: ok });
    });
  };

  // ================================================================ 14. Сауда жоспары
  const PL = [["mk", "Нарық және уақыт", "SIM-1, тек ойын; аптасына 3 сессия, 30 минуттан", "text"], ["set", "Кіру сигналы", "Баға қолдауға тиіп, балға шамы шықса және MA(30) өсіп тұрса", "area"],
    ["stp", "Стоп ережесі", "Соңғы шұңқырдың астында, кемінде 2 ATR", "area"], ["tgt", "Мақсат және шығу", "2R-да мақсат; MA(10) MA(30)-дан төмен қиса, шығамын", "area"],
    ["rk", "Бір мәміледегі тәуекел, %", "1", "number"], ["dl", "Күндік шек: неше шығыннан кейін тоқтаймын", "2", "number"],
    ["no", "Қашан сауда жасамаймын", "Ашулы не шаршаған кезде, жаңалықтан 30 минут бұрын, 2 шығыннан кейін", "area"], ["jr", "Журнал", "Әр мәміледен кейін: себебі, R, қатем", "text"]];
  T.plan = (root, h) => {
    const vague = h.DATA.vague || [];
    root.innerHTML = `<div class="mk-grid2"><div class="tr-plan-f">${PL.map(([k, t, ph, ty]) => h.field(k, t, ph, ty)).join("")}
      <p class="mk-f mk-f-b"><button type="button" class="btn secondary" data-ex>Әлияның мысалы</button></p></div>
      <div class="mk-out" aria-live="polite"><ul class="mk-res" data-r></ul><div class="tr-plan" data-o></div>
      <p class="mk-qa"><button type="button" class="btn secondary" data-copy>Көшіру</button> <button type="button" class="btn secondary" data-print>Басып шығару</button></p></div></div>`;
    h.fillForm(root, h.get("plan", null));
    root.querySelector("[data-ex]").addEventListener("click", () => { const o = {}; PL.forEach(([k, , ph]) => { o[k] = ph; }); h.fillForm(root, o); draw(); });
    let text = "";
    const vg = (s) => { const w = String(s || "").toLowerCase().match(/[\p{L}]+/gu) || []; return vague.filter((x) => w.includes(x)); };
    const draw = () => {
      const v = h.readForm(root), rk = num(v.rk, NaN), dl = num(v.dl, NaN), filled = PL.filter(([k]) => String(v[k] || "").trim()).length;
      const bad = [].concat(vg(v.set), vg(v.stp), vg(v.tgt)), digits = /\d/.test(String(v.stp || "")) || /atr|шұңқыр|шың|деңгей|қолдау|кедергі/i.test(String(v.stp || ""));
      const res = [
        ["Барлық 8 тармақ толтырылды", filled === PL.length, "Бос тармақ - шешімді сезім қабылдайтын жер."],
        ["Тәуекел 0,1-2%", rk > 0 && rk <= 2, "Бір мәміледегі тәуекелді санмен жаз: 1% ұсынылады."],
        ["Күндік шек санмен", dl >= 1 && dl <= 5, "Мысалы: 2 шығыннан кейін тоқтаймын."],
        ["Стоп нақты ереже (сан не деңгей)", digits, "Стопты қайда қоятыныңды өлшенетін түрде жаз."],
        ["Бұлыңғыр сөз жоқ", !bad.length, bad.length ? `Ауыстыр: ${bad.join(", ")}. Ереже басқа адам орындай алатындай нақты болсын.` : ""],
      ];
      root.querySelector("[data-r]").innerHTML = checks(h, res);
      const lines = PL.filter(([k]) => String(v[k] || "").trim()).map(([k, t]) => [t, String(v[k]).trim() + (k === "rk" ? "%" : "")]);
      root.querySelector("[data-o]").innerHTML = `<h3>Сауда жоспары</h3>` + (lines.length ? `<dl>${lines.map(([k, x]) => `<dt>${h.esc(k)}</dt><dd>${h.esc(x)}</dd>`).join("")}</dl>` : "<p>Жоспар осында құрастырылады.</p>")
        + `<p class="mk-note">Ойынға арналған жоспар. Бұл - білім беру, қаржылық кеңес емес.</p>`;
      text = "Сауда жоспары (ойын)\n" + lines.map(([k, x]) => `${k}: ${x}`).join("\n");
      h.put("plan", Object.assign({}, v, { ok: res.every((x) => x[1]) }));
    };
    live(root, draw);
    h.copyBtn(root.querySelector("[data-copy]"), () => text);
    root.querySelector("[data-print]").addEventListener("click", () => h.printOnly(root.querySelector("[data-o]")));
  };

  // ================================================================ 15. Нарық ойыны
  T.game = (root, h) => {
    const MS = h.DATA.missions || [], CFG = h.DATA.game || {};
    if (!MS.length) { root.innerHTML = '<p class="mk-nojs">Ойынның дерегі жоқ.</p>'; return; }
    const saved = h.get("game", null) || {}, passed = Object.assign({}, saved.passed || {});
    root.innerHTML = `<div class="tr-game">
      <div class="tr-ms" role="group" aria-label="Миссиялар">${MS.map((m, k) => `<button type="button" class="tr-mb" data-m="${k}" aria-pressed="false"><b>${k + 1}. ${h.esc(m.kk)}</b><small>${h.esc(m.rule)}</small><span class="tr-pass" data-pass="${m.id}"></span></button>`).join("")}</div>
      <div class="tr-hud" aria-live="polite" data-hud></div>
      <div data-g></div>
      <div class="tr-ctl">
        <div class="mk-row"><label class="mk-f"><span>Көлем, дана</span><input name="q" type="number" min="1" step="1" value="100"></label>
        <label class="mk-f"><span>Стоп-лосс бағасы</span><input name="sl" type="number" min="0" step="0.5"></label>
        <label class="mk-f"><span>Мақсат (тейк-профит) бағасы</span><input name="tp" type="number" min="0" step="0.5"></label>
        <label class="mk-f mk-f-s"><span>Тәуекел, %</span><input name="rk" type="number" min="0.1" max="5" step="0.1" value="1"></label></div>
        <p class="mk-note" data-risk></p>
        <div class="mk-row tr-btns"><button type="button" class="btn secondary" data-a="size">Көлемді тәуекелден есепте</button>
        <button type="button" class="btn gold" data-a="long">Сатып алу (лонг)</button><button type="button" class="btn gold" data-a="short">Сату (шорт)</button>
        <button type="button" class="btn secondary" data-a="close">Позицияны жабу</button></div>
        <div class="mk-row tr-btns"><button type="button" class="btn secondary" data-a="next">Келесі шам</button><button type="button" class="btn secondary" data-a="next5">+5 шам</button>
        <button type="button" class="btn secondary" data-a="end">Сессияны аяқтау</button><button type="button" class="btn secondary" data-a="reset">Қайта бастау</button></div>
        <p class="tr-msg" data-msg role="status"></p></div>
      <div class="mk-out" data-res hidden></div>
      <details class="tr-log"><summary>Мәмілелер журналы</summary><div class="mk-tw" tabindex="0" role="region" aria-label="Журнал"><table class="mk-tab"><caption class="sr-only">Мәмілелер</caption>
        <thead><tr><th scope="col">#</th><th scope="col">Бағыт</th><th scope="col">Дана</th><th scope="col">Кіру</th><th scope="col">Шығу</th><th scope="col">Себеп</th><th scope="col">Нәтиже</th><th scope="col">R</th></tr></thead><tbody data-log></tbody></table></div></details>
      <p class="mk-note">Баға - жасанды (компьютерлік модель), ақша - ойын ақшасы ${h.fmt(CFG.cash || 1000000)} ₸, иін жоқ. Комиссия әр жаққа ${pct(CFG.fee == null ? 0.001 : CFG.fee, 1)}, спред ${pct(CFG.spread == null ? 0.0005 : CFG.spread, 2)}.
      Стоп пен мақсат шамның ішінде тексеріледі; екеуі бір шамда тисе, алдымен стоп есептеледі. Бұл - білім беру, қаржылық кеңес емес.</p></div>`;
    let mi = clamp(+(saved.mi || 0), 0, MS.length - 1), g;
    const $ = (s) => root.querySelector(s), msg = (t) => { $("[data-msg]").textContent = t || ""; };
    const WHY = { stop: "стоп", gap: "стоп (гэп)", take: "мақсат", hand: "қолмен", end: "сессия соңы" };
    const paintMissions = () => root.querySelectorAll(".tr-mb").forEach((b, k) => { b.setAttribute("aria-pressed", String(k === mi)); b.classList.toggle("is-on", k === mi); const id = MS[k].id; b.querySelector("[data-pass]").textContent = passed[id] ? "✓ орындалды" : ""; b.classList.toggle("is-done", !!passed[id]); });
    const start = () => { g = newGame(MS[mi], CFG); $("[data-res]").hidden = true; msg(""); $("[name=sl]").value = ""; $("[name=tp]").value = ""; paintMissions(); draw(); };
    const planned = () => {
      const v = h.readForm($(".tr-ctl")), q = Math.floor(num(v.q, 0)), sl = num(v.sl, 0), px = last(g), eq = equity(g);
      if (!(sl > 0) || !(q > 0)) return { q, txt: "Стоп жазылмаған: тәуекел шексіз. Стоп-лосс бағасын жаз." };
      const ex = px * (1 + g.spread / 2), rr = q * (Math.abs(ex - sl) + 2 * g.fee * ex), r = rr / eq;
      return { q, r, txt: `Жоспарлы тәуекел (комиссиямен): ${h.fmt(rr)} ₸ = шоттың ${pct(r, 2)}` + (r > 0.02 ? " · 2%-дан жоғары!" : r > 0.01 ? " · 1%-дан жоғары" : " ✓") };
    };
    const draw = () => {
      const vis = g.bars.slice(Math.max(0, g.i - 59), g.i + 1), off = Math.max(0, g.i - 59), p = g.pos, eq = equity(g);
      const lines = p ? [{ y: p.px, c: "tr-ent", t: "кіру" }, { y: p.stop || 0, c: "tr-sup", t: "стоп" }, { y: p.take || 0, c: "tr-res", t: "мақсат" }] : [{ y: num($("[name=sl]").value, 0), c: "tr-sup", t: "стоп" }, { y: num($("[name=tp]").value, 0), c: "tr-res", t: "мақсат" }];
      const marks = p && p.at >= off ? [{ i: p.at - off, y: p.side === "long" ? g.bars[p.at].l : g.bars[p.at].h, c: p.side === "long" ? "tr-buy" : "tr-sell" }] : [];
      $("[data-g]").innerHTML = chart(vis, { lines, marks, h: 280, label: `SIM-1 графигі, соңғы баға ${p2(last(g))}` });
      const left = g.bars.length - 1 - g.i, upl = p ? eq - p.eq : 0;
      $("[data-hud]").innerHTML = `<span>Миссия: <b>${h.esc(g.m.kk)}</b></span><span>Баға: <b>${p2(last(g))}</b></span><span>Шот: <b>${tg(h, eq)}</b> (${eq >= g.start ? "+" : ""}${pct(eq / g.start - 1, 2)})</span>
        <span>Позиция: <b>${p ? `${p.side === "long" ? "лонг" : "шорт"} ${p.qty} дана, ${upl >= 0 ? "+" : ""}${tg(h, upl)}` : "жоқ"}</b></span><span>Құлдырау: <b>${pct(g.dd, 1)}</b></span><span>Мәміле: <b>${g.trades.length}</b></span><span>Қалған шам: <b>${left}</b></span>`;
      $("[data-risk]").textContent = g.done ? "" : planned().txt;
      $("[data-log]").innerHTML = g.trades.map((t, k) => `<tr><td>${k + 1}</td><td>${t.side === "long" ? "лонг" : "шорт"}</td><td>${t.qty}</td><td>${p2(t.entry)}</td><td>${p2(t.exit)}</td><td>${WHY[t.why] || t.why}</td><td class="${t.pnl >= 0 ? "tr-pos" : "tr-neg"}">${t.pnl >= 0 ? "+" : ""}${tg(h, t.pnl)}</td><td>${t.R == null ? "стопсыз" : (t.R >= 0 ? "+" : "") + String(t.R).replace(".", ",")}</td></tr>`).join("") || `<tr><td colspan="8">Әзірге мәміле жоқ.</td></tr>`;
      root.querySelectorAll("[data-a=long],[data-a=short],[data-a=size]").forEach((b) => { b.disabled = g.done || !!g.pos; });
      root.querySelectorAll("[data-a=close]").forEach((b) => { b.disabled = g.done || !g.pos; });
      root.querySelectorAll("[data-a=next],[data-a=next5],[data-a=end]").forEach((b) => { b.disabled = g.done; });
      if (g.done) result();
    };
    const result = () => {
      const C = missionCheck(g.m.id, g), eq = equity(g), bh = buyHold(g), RT = randomTraders(g, 400, 53), below = RT.filter((x) => x < eq).length / RT.length;
      const wins = g.trades.filter((t) => t.pnl > 0).length;
      if (C.ok && !passed[g.m.id]) passed[g.m.id] = true;
      const box = $("[data-res]"); box.hidden = false;
      box.innerHTML = `<p class="mk-big">${C.ok ? "Миссия орындалды ✓" : "Миссия орындалмады"}: ${h.esc(g.m.kk)}</p><ul class="mk-res">${checks(h, [[C.msg, C.ok, g.m.rule]])}</ul>
        <ol class="mk-tips"><li>Нәтиже: ${tg(h, eq)} (${eq >= g.start ? "+" : ""}${pct(eq / g.start - 1, 2)}), мәміле ${g.trades.length}, ұтысты ${wins}</li>
        <li>Жай ұстау (басында сатып алып, соңында сату): ${tg(h, bh)} (${bh >= g.start ? "+" : ""}${pct(bh / g.start - 1, 2)})</li>
        <li>Осы графиктегі 400 кездейсоқ ойыншының ${pct(below, 0)}-ынан нәтижең жоғары</li><li>Ең терең құлдырау: ${pct(g.dd, 1)}</li></ol>
        <p class="mk-note">Бір сессия ештеңені дәлелдемейді: кездейсоқтық тым үлкен. Ойындағы нәтиже нақты нарықтағы нәтижені болжамайды. Мәмілелерді 16-сабақтағы журналда талда.</p>`;
      paintMissions();
      h.put("game", { mi, passed, last: { m: g.m.id, eq: Math.round(eq), dd: +g.dd.toFixed(4), trades: g.trades.map((t) => ({ side: t.side, pnl: t.pnl, R: t.R, riskPct: t.riskPct == null ? null : +t.riskPct.toFixed(4) })) } });
    };
    root.addEventListener("click", (e) => {
      const mb = e.target.closest("[data-m]");
      if (mb) { mi = +mb.dataset.m; h.put("game", Object.assign({}, h.get("game", {}) || {}, { mi, passed })); start(); return; }
      const b = e.target.closest("[data-a]"); if (!b || b.disabled) return;
      const a = b.dataset.a, v = h.readForm($(".tr-ctl"));
      if (a === "size") {
        const sl = num(v.sl, 0); if (!(sl > 0)) { msg("Алдымен стоп-лосс бағасын жаз."); return; }
        const q = sizeQty(g, clamp(num(v.rk, 1), 0.1, 5), sl);
        $("[name=q]").value = q; msg(q ? `Көлем ${q} дана: стопқа дейінгі қашықтық, спред және екі жақтың комиссиясы ескерілді.` : "Стоп бағаға тым жақын не шот жетпейді.");
      } else if (a === "long" || a === "short") { const er = openPos(g, a, num(v.q, 0), v.sl, v.tp); msg(er || `${a === "long" ? "Лонг" : "Шорт"} ашылды: ${Math.floor(num(v.q, 0))} дана, ${p2(g.pos.ex)}.`); }
      else if (a === "close") { const t = closePos(g, last(g), "hand"); if (t) msg(`Жабылды: ${t.pnl >= 0 ? "+" : ""}${tg(h, t.pnl)}.`); }
      else if (a === "next" || a === "next5") { let t = null; for (let k = 0; k < (a === "next5" ? 5 : 1) && !g.done && !t; k++) t = step(g); msg(t ? `${WHY[t.why] === "мақсат" ? "Мақсатқа" : "Стопқа"} тиді: ${t.pnl >= 0 ? "+" : ""}${tg(h, t.pnl)}.` : ""); }
      else if (a === "end") { finish(g); msg("Сессия аяқталды."); }
      else if (a === "reset") { start(); return; }
      draw();
    });
    root.querySelector(".tr-ctl").addEventListener("input", () => { if (!g.done) draw(); });
    start();
  };

  // ================================================================ 16. Журналдың талдауы
  T.review = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div>${h.field("r", "Мәмілелердің нәтижесі R-мен (бос орын не үтірлі нүкте арқылы)", "2 -1 -1 1,5 -1 2,4 -1", "area")}
      <p class="mk-f mk-f-b"><button type="button" class="btn secondary" data-load>Ойыннан соңғы сессияны жүктеу</button> <button type="button" class="btn secondary" data-ex>Әлияның 12 мәмілесі</button></p><p class="mk-note" data-m></p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><ol class="mk-tips" data-st></ol><ul class="mk-res" data-r></ul></div></div>`;
    h.fillForm(root, h.get("review", null));
    root.querySelector("[data-ex]").addEventListener("click", () => { root.querySelector("[name=r]").value = "1,8 -1 -1 2 -1 1,6 -1 -1 1,9 -1 1,7 -1"; draw(); });
    root.querySelector("[data-load]").addEventListener("click", () => {
      const L = ((h.get("game", null) || {}).last || {}).trades || [], m = root.querySelector("[data-m]");
      if (!L.length) { m.textContent = "Ойында аяқталған сессия жоқ: алдымен Нарық ойынын ойна."; return; }
      const rs = L.map((t) => t.R == null ? null : t.R).filter((x) => x != null);
      m.textContent = rs.length < L.length ? `${L.length - rs.length} мәміле стопсыз болды: оларды R-мен өлшеу мүмкін емес, сондықтан алынбады.` : "";
      root.querySelector("[name=r]").value = rs.map((x) => String(x).replace(".", ",")).join(" "); draw();
    });
    const draw = () => {
      const v = h.readForm(root), rs = parseR(v.r), J = journal(rs), z = zeroEdgeShare(J.n, J.aw || 1, J.al || 1, J.exp), f = (x) => (x >= 0 ? "+" : "") + x.toFixed(2).replace(".", ",") + "R";
      root.querySelector("[data-s]").innerHTML = J.n ? `Күтім: <b>${f(J.exp)}</b> бір мәмілеге · ${J.n} мәміле` : "Нәтижелерді жаз не ойыннан жүкте.";
      root.querySelector("[data-st]").innerHTML = J.n ? [`Ұту үлесі: ${pct(J.win, 0)} (орта ұтыс ${f(J.aw)}, орта шығын ${f(-J.al)})`, `Барлығы: ${f(J.sum)}, ең терең құлдырау: ${J.dd.toFixed(2).replace(".", ",")}R`,
        `Артықшылығы жоқ ойыншылардың ${pct(z, 0)}-ы осындай не жақсы нәтиже көрсетеді (ұтыс пен шығынның мөлшері сол, күтім 0)`].map((x) => `<li>${x}</li>`).join("") : "";
      root.querySelector("[data-r]").innerHTML = J.n ? checks(h, [
        ["Кемінде 30 мәміле: қорытынды жасауға болады", J.n >= 30, "Үлгі тым аз: кездейсоқтық басым. Ережені ойында тағы тексер."],
        ["Нәтиже кездейсоқтықтан анық жақсы (кездейсоқ ойыншылардың ≤ 5%-ы)", J.exp > 0 && z <= 0.05, "Нәтижені кездейсоқтықпен түсіндіруге болады."],
        ["Құлдырау 10R-дан аспайды", J.dd <= 10, "Тәуекелді азайт не ережені қайта қара."],
      ]) : "";
      h.put("review", Object.assign({}, v, { n: J.n, exp: +J.exp.toFixed(3) }));
    };
    live(root, draw);
  };

  // ================================================================ «Трейдердің дайындық паспорты»
  G.AO17SkillPack = Object.assign(G.AO17SkillPack || {}, {
    edge: (s) => !!(s.edge || {}).done,
    size: (s) => !!(s.size || {}).ok,
    ruin: (s) => !!(s.ruin || {}).done,
    bias: (s) => ((s.bias || {}).score || 0) >= 7,
    plan: (s) => !!(s.plan || {}).ok,
    game: (s) => Object.keys(((s.game || {}).passed) || {}).length >= 4,
  });
})(typeof window !== "undefined" ? window : globalThis);
