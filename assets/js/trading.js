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
  /* Сан жазу: үтір, мыңдық арасында бос орын, «−» таңбасы; «−0» болмайды. nf0(x, d) - ең көбі d таңба, p2 - баға (екі таңба), pct - пайыз,
     sg, ps - таңбасы ашық жазылған сан мен пайыз */
  const NF = {};
  const nfx = (x, lo, hi) => { const y = Math.sign(x) * Math.round(Math.abs(x) * 10 ** hi + 1e-9) / 10 ** hi || 0, k = `${lo}|${hi}`; return (NF[k] = NF[k] || new Intl.NumberFormat("ru-RU", { minimumFractionDigits: lo, maximumFractionDigits: hi })).format(y).replace("-", "−"); };
  const nf0 = (x, d) => nfx(x, 0, d == null ? 1 : d);
  const p2 = (x) => nfx(x, 2, 2);
  const pct = (x, d) => nf0(x * 100, d) + "%";
  const sg = (x, d) => { const t = nf0(x, d); return /^[−0]/.test(t) && !/^0,\d/.test(t) ? t : "+" + t; };
  const ps = (x, d) => sg(x * 100, d == null ? 1 : d) + "%";
  // Өрістегі сан: «1 000 000», «1,5», «1.5», «1.000.000», «1,000.50». Сан емес мәтін - NaN («12abc» 12 болып кетпейді).
  // th: ақша, баға не дана өрісінде «1.000» пен «1,000» - мың (мұнда үш таңбалы бөлшек болмайды)
  function strict(v, th) {
    let t = String(v == null ? "" : v).replace(/[\s₸%×]/g, "").replace(/[−–]/g, "-");
    const a = t.lastIndexOf(","), b = t.lastIndexOf(".");
    if (a >= 0 && b >= 0) t = a > b ? t.replace(/\./g, "") : t.replace(/,/g, "");
    if (/^[-+]?\d{1,3}([.,]\d{3}){2,}$/.test(t)) t = t.replace(/[.,]/g, "");
    if (th && /^[-+]?[1-9]\d{0,2}[.,]\d{3}$/.test(t)) t = t.replace(/[.,]/, "");
    t = t.replace(",", ".");
    return /^[-+]?(\d+\.?\d*|\.\d+)$/.test(t) ? parseFloat(t) : NaN;
  }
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
    const own = side === "buy" ? book.bids : book.asks, ahead = own.filter(([p]) => p === price).reduce((s, [, q]) => s + q, 0);
    const before = own.filter(([p]) => (side === "buy" ? p > price : p < price)).reduce((s, [, q]) => s + q, 0);
    return { filled: qty - left, avg: qty - left ? cost / (qty - left) : 0, used, rest: left, queue: ahead, before };
  }

  // ================================================================ шам
  function candleShape(o, h, l, c) {
    const rg = h - l, body = Math.abs(c - o), up = h - Math.max(o, c), dn = Math.min(o, c) - l;
    if (!(rg > 0)) return { k: "none", t: "Диапазон жоқ: баға өзгермеген" };
    const dir = c > o ? "өсу шамы" : "түсу шамы";
    if (body <= rg * 0.1) return { k: "doji", t: "Доджи: ашылу мен жабылу дерлік тең, нарық екіұшты" };
    if (body >= rg * 0.9) return { k: "maru", t: `Марубозу (${dir}): көлеңкесі жоқ дерлік үлкен дене, бір жақ басым болды` };
    if (dn >= body * 2 && up <= body) return { k: "hammer", t: "Балға: ұзын төменгі көлеңке - төменде сатып алушылар бағаны қайтарды" };
    if (up >= body * 2 && dn <= body) return { k: "star", t: "Құлаған жұлдыз: ұзын жоғарғы көлеңке - жоғарыда сатушылар бағаны түсірді" };
    return { k: c > o ? "bull" : "bear", t: `Қарапайым ${dir}` };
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
    let qty = Math.floor(risk / d * (1 + 1e-9)), cap = false;   // 10 000 / 0,1 = 99 999,99... болып кетпесін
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
      m5: [n <= 6 && eq >= 970000, `Мәміле: ${n} (керек ≤ 6), шот: ${nf0(eq, 0)}\u00a0₸ (керек ≥ 970\u00a0000\u00a0₸)`],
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
  const R_NUM = /[-+−–]?\d+(?:[.,]\d+)?/g;
  const joinMinus = (s) => String(s || "").replace(/(^|[\s;])([-−–])\s+(?=\d)/g, "$1$2");   // «- 1» да шығын: минустан кейінгі бос орын оны ұтысқа айналдырмайды
  const parseR = (s) => (joinMinus(s).match(R_NUM) || []).map((x) => parseFloat(x.replace(/[−–]/, "-").replace(",", "."))).filter(isFinite).slice(0, 500);
  function journal(rs) {
    const W = rs.filter((x) => x > 0), L = rs.filter((x) => x <= 0), n = rs.length;
    let c = 0, pk = 0, dd = 0; rs.forEach((x) => { c += x; pk = Math.max(pk, c); dd = Math.max(dd, pk - c); });
    const aw = W.length ? W.reduce((a, b) => a + b, 0) / W.length : 0, al = L.length ? -L.reduce((a, b) => a + b, 0) / L.length : 0;
    return { n, win: n ? W.length / n : 0, aw, al, exp: n ? rs.reduce((a, b) => a + b, 0) / n : 0, dd, sum: c };
  }
  // Ойындағы көлем: тәуекел = дана × (стопқа дейінгі қашықтық + екі жақтың комиссиясы), иінсіз
  // Кіру бағасы: стоп бағадан жоғары болса - шорт (bid-тен сатады), әйтпесе лонг (ask-тан алады)
  const entryPx = (g, stop) => g.bars[g.i].c * (stop > g.bars[g.i].c ? 1 - g.spread / 2 : 1 + g.spread / 2);
  function sizeQty(g, riskPct, stop) {
    const ex = entryPx(g, stop), per = Math.abs(ex - stop) + 2 * g.fee * ex, eq = g.pos ? 0 : g.cash;
    if (!(per > 0) || !(stop > 0)) return 0;
    return Math.max(0, Math.min(Math.floor(eq * riskPct / 100 / per), Math.floor(eq / (ex * (1 + g.fee)))));
  }
  G.AO17Trading = { rng, series, agg, sma, rsi, atr, fillMarket, limitOrder, candleShape, expectancy, edgeSim, ruinSim, posSize, zeroEdgeShare,
    newGame, openPos, closePos, step, finish, equity, missionCheck, randomTraders, buyHold, maCross, journal, parseR, sizeQty, strict, fmt: { nf0, p2, pct, sg, ps }, HIST };
  if (!G.document) return;   // Node: тек таза функциялар

  // ================================================================ сурет
  // Графиктің ені көрінетін енінен есептеледі: телефонда шкаланың жазуы кішірейіп кетпейді (кемінде ~11px)
  const wide = (el) => clamp(Math.round((el && el.clientWidth || G.innerWidth - 60) * 0.88), 260, 640);
  // Шамдар графигі (SVG): lines = [{y, c: класс, t: белгі}], over = [{ys, c}] - сызықтар (MA). Бағадан тым алыс сызық салынбайды: шамдар жаншылмайды
  function chart(bars, opt) {
    const o = opt || {}, W = o.w || 640, H = o.h || 240, pad = 6, rt = 54, n = bars.length;
    if (!n) return "";
    const bl = Math.min(...bars.map((b) => b.l)), bh = Math.max(...bars.map((b) => b.h)), far = Math.max(bh - bl, bh * 0.05) * 1.5;
    const lines = (o.lines || []).filter((l) => l.y > 0 && l.y >= bl - far && l.y <= bh + far), ys = [bl, bh].concat(lines.map((l) => l.y));
    let lo = Math.min(...ys), hi = Math.max(...ys); if (hi - lo < 1e-6) { hi += 1; lo -= 1; }
    const m = (hi - lo) * 0.06; lo -= m; hi += m;
    const cw = (W - rt - pad) / n, X = (i) => pad + cw * (i + 0.5), Y = (p) => pad + (H - 2 * pad) * (1 - (p - lo) / (hi - lo));
    // Шкала дөңгелек сандармен: 960, 980, 1 000. Оқушы деңгейді сол шкаладан оқиды
    const raw = (hi - lo) / (H < 200 ? 5 : 8), mag = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 5, 10].find((k) => k * mag >= raw * 0.999) * mag, dg = clamp(-Math.floor(Math.log10(st) + 1e-9), 0, 2);
    // Сызықтардың атауы бір-бірін баспайды: ең азы 11 бірлік аралық; шкаланың басылып қалатын саны жазылмайды
    const lt = lines.map((l) => ({ l, y: clamp(Y(l.y) - 4, 10, H - 4) })).sort((a, b) => a.y - b.y);
    lt.forEach((x, i) => { if (i && x.y - lt[i - 1].y < 11) x.y = lt[i - 1].y + 11; });
    let s = `<svg class="tr-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${o.label || "Бағаның шам графигі"}">`;
    for (let k = Math.ceil(lo / st); k * st <= hi; k++) {
      const p = k * st, y = Y(p) + 4;
      if (y < 12 || y > H - 3) continue;
      s += `<line class="tr-grid" x1="${pad}" x2="${W - rt}" y1="${Y(p).toFixed(1)}" y2="${Y(p).toFixed(1)}"/>`;
      if (!lt.some((x) => Math.abs(x.y - y) < 10)) s += `<text class="tr-tk" x="${W - rt + 4}" y="${y.toFixed(1)}">${nf0(p, dg)}</text>`;
    }
    bars.forEach((b, i) => {
      const cl = b.c >= b.o ? "tr-up" : "tr-dn", x = X(i), bw = Math.max(1, cw * 0.62), yt = Y(Math.max(b.o, b.c)), yb = Y(Math.min(b.o, b.c));
      s += `<line class="${cl}" x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${Y(b.h).toFixed(1)}" y2="${Y(b.l).toFixed(1)}"/><rect class="${cl}" x="${(x - bw / 2).toFixed(1)}" y="${yt.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1, yb - yt).toFixed(1)}"/>`;
    });
    (o.over || []).forEach((ln) => { const pts = ln.ys.map((y, i) => y == null ? null : `${X(i).toFixed(1)},${Y(y).toFixed(1)}`).filter(Boolean).join(" "); if (pts) s += `<polyline class="tr-ma ${ln.c}" points="${pts}"/>`; });
    lt.forEach(({ l, y }) => { const at = Y(l.y).toFixed(1); s += `<line class="tr-ln ${l.c}" x1="${pad}" x2="${W - rt}" y1="${at}" y2="${at}"/><text class="tr-lt ${l.c}" x="${W - rt + 4}" y="${y.toFixed(1)}">${l.t}</text>`; });
    (o.marks || []).forEach((k) => { if (k.i < 0 || k.i >= n) return; s += `<path class="tr-mk ${k.c}" d="M${X(k.i).toFixed(1)} ${Y(k.y).toFixed(1)}l-5 ${k.c === "tr-sell" ? -9 : 9}h10z"/>`; });
    return s + "</svg>";
  }
  const lineChart = (ys, lo, hi, opt) => {
    const o = opt || {}, W = o.w || 640, H = o.h || 90, n = ys.length, X = (i) => 6 + (W - 60) * i / Math.max(1, n - 1), Y = (v) => 6 + (H - 12) * (1 - (v - lo) / (hi - lo));
    const pts = ys.map((y, i) => y == null ? null : `${X(i).toFixed(1)},${Y(y).toFixed(1)}`).filter(Boolean).join(" ");
    return `<svg class="tr-svg tr-sub" viewBox="0 0 ${W} ${H}" role="img" aria-label="${o.label || ""}">${(o.ref || []).map((r) => `<line class="tr-grid" x1="6" x2="${W - 54}" y1="${Y(r).toFixed(1)}" y2="${Y(r).toFixed(1)}"/><text class="tr-tk" x="${W - 50}" y="${(Y(r) + 4).toFixed(1)}">${r}</text>`).join("")}<polyline class="tr-ma ${o.c || "tr-m1"}" points="${pts}"/></svg>`;
  };

  const T = G.AO17SkillTools = G.AO17SkillTools || {};
  // Сақталған күй бүлінсе де (жол, сан, тізім), құрал ашылады
  const obj = (x) => x && typeof x === "object" && !Array.isArray(x) ? x : {};
  const arr = (x) => Array.isArray(x) ? x : [];
  const saved = (root, h, key) => { const v = obj(h.get(key, null)); h.fillForm(root, Object.fromEntries(Object.entries(v).filter(([, x]) => x !== null && typeof x !== "object"))); root.querySelectorAll("select").forEach((e) => { if (e.selectedIndex < 0) e.selectedIndex = 0; }); return v; };
  /* «Сынап көр» жолай орындалмасын: «1000» деп жазып жатқанда өріс бір сәт «100» болады. Әріптеп терілген мән 0,7 секунд тұрса ғана
     есептеледі; батырма, тізім, сырғытпа, қойылған мәтін мен өрістен шығу - бірден. */
  function calm(root, tried) {
    let typing = false, wait = null, t = 0;
    const flush = () => { clearTimeout(t); const x = wait; wait = null; if (x) tried(x); };
    root.addEventListener("input", (e) => {
      const k = e.inputType || "";
      typing = /^(insertCompositionText|deleteContent)/.test(k) || (k === "insertText" && (e.data || "").length < 2);
      if (!typing) flush();
    }, true);
    ["change", "click"].forEach((k) => root.addEventListener(k, () => { typing = false; }, true));
    return (x) => { clearTimeout(t); wait = null; if (!typing) { tried(x); return; } wait = x; t = setTimeout(flush, 700); };
  }
  const checks = (h, list) => list.map(([t, ok, tip]) => `<li class="${ok ? "is-ok" : "is-no"}"><b>${ok ? "✓" : "✗"} ${h.esc(t)}</b>${ok || !tip ? "" : `<small>${h.esc(tip)}</small>`}</li>`).join("");
  const tg = (h, x) => `${nf0(x, Math.abs(x) < 10 ? 2 : 0)}\u00a0₸`;
  const tgs = (h, x) => `${sg(x, Math.abs(x) < 10 ? 2 : 0)}\u00a0₸`;   // таңбасымен
  // Сан өрісі: мәтін түрінде, «2,5» пен «2.5» бірдей оқылады
  const nf = (h, name, label, v, small) => `<label class="mk-f${small ? " mk-f-s" : ""}"><span>${h.esc(label)}</span><input name="${name}" type="text" inputmode="decimal" value="${v}" autocomplete="off"></label>`;
  const WARN = '<p class="mk-note" data-w role="status"></p>';   // қате енгізу мен шектелген сан осында айтылады
  const live = (root, f) => { root.addEventListener("input", f); root.addEventListener("change", f); f(); };
  const rngIn = (h, name, label, min, max, st, v, unit) => `<label class="mk-rng"><span>${h.esc(label)}</span><input type="range" name="${name}" min="${min}" max="${max}" step="${st}" value="${v}"><output data-u="${unit || ""}">${v}${unit || ""}</output></label>`;
  const outs = (root) => root.querySelectorAll(".mk-rng").forEach((r) => { const i = r.querySelector("input"), u = r.querySelector("output").dataset.u || ""; const t = (u === "×" ? u : "") + String(i.value).replace(".", ",") + (u === "×" ? "" : u); r.querySelector("output").textContent = t; i.setAttribute("aria-valuetext", t); });
  const bar = (h, t, x, max, fmtx) => `<li><span>${t}</span><b>${fmtx ? fmtx(x) : tg(h, x)}</b><span class="mk-bar" aria-hidden="true"><i style="width:${clamp(x / (max || 1) * 100, 0, 100).toFixed(1)}%"></i></span></li>`;
  const lis = (xs) => xs.map((x) => `<li>${x}</li>`).join("");
  const setT = (el, t, html) => { if (html ? el.innerHTML !== t : el.textContent !== t) { if (html) el.innerHTML = t; else el.textContent = t; } };
  /* Өрістерді оқу: spec = {name: [атауы, ең азы, ең көбі, {int, step, th}]}. Қайтаратыны: {v: пішіннің өзі, n: сандар, miss: сан жазылмаған өрістер}.
     Шектен шыққан сан үнсіз қысылмайды: не алынғаны [data-w] жолында жазылады, өріс aria-invalid белгісін алады. */
  function reader(root, h, tool, spec) {
    const w = root.querySelector("[data-w]"); w.id = `tr-w-${tool}`;
    return () => {
      const v = h.readForm(root), n = {}, miss = [], note = [];
      for (const k in spec) {
        const [label, lo, hi, o] = spec[k], f = root.querySelector(`[name=${k}]`), hid = f.closest("[hidden]");
        let x = strict(v[k], o && o.th), bad = false;
        if (hid) { n[k] = Number.isNaN(x) ? 0 : x; continue; }
        if (Number.isNaN(x)) { miss.push(label); bad = String(v[k]).trim() !== ""; }
        else {
          let y = x;
          if (o && o.int && y !== Math.floor(y)) { y = Math.floor(y); if (y >= lo && y <= hi) note.push(`${label}: бүтін сан керек, есепте ${nf0(clamp(y, lo, hi), 0)} алынды.`); }
          if (o && o.step && Math.abs(y / o.step - Math.round(y / o.step)) > 1e-6) { y = Math.round(y / o.step) * o.step; note.push(`${label}: баға қадамы ${nf0(o.step, 2)}, есепте ${nf0(clamp(y, lo, hi), 2)} алынды.`); }
          if (y < lo) { y = lo; note.push(`${label}: ең азы ${nf0(lo, 3)}, есепте осы сан алынды.`); }
          if (y > hi) { y = hi; note.push(`${label}: ең көбі ${nf0(hi, 3)}, есепте осы сан алынды.`); }
          bad = y !== x; x = y;
        }
        n[k] = x;
        if (bad) { f.setAttribute("aria-invalid", "true"); f.setAttribute("aria-describedby", w.id); } else { f.removeAttribute("aria-invalid"); f.removeAttribute("aria-describedby"); }
      }
      setT(w, (miss.length ? [`Мына өрістерге сан жаз: ${miss.join("; ")}.`] : []).concat(note).join(" "));
      return { v, n, miss };
    };
  }
  const WAIT = "Барлық өріске сан жазылса, есеп шығады.";
  const blank = (root, sels) => sels.forEach((s) => { root.querySelector(s).innerHTML = ""; });

  // Белгі қоятын жаттығу (тренд, психология): жауап өзгерсе, оның ескі белгісі кетеді; бет жаңарса, соңғы тексерудің нәтижесі оралады
  function graded(form, cls, grade, old) {
    form.addEventListener("submit", (e) => { e.preventDefault(); grade(false); });
    form.addEventListener("change", (e) => {
      const fs = e.target.closest("fieldset"), s = form.querySelector("[data-s]");
      if (!fs || !s.textContent) return;
      fs.classList.remove(...cls.split(" ")); fs.querySelector(".mk-why").hidden = true;
      fs.querySelectorAll(".is-right").forEach((x) => x.classList.remove("is-right"));
      s.textContent = "Жауап өзгерді: «Тексеру» батырмасын қайта бас.";
    });
    if (form.querySelector("input:checked") && old.length) grade(true);
  }

  // ================================================================ 1. Артықшылық
  T.edge = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div>${rngIn(h, "p", "Ұту ықтималдығы", 20, 80, 1, 50, "%")}
      <div class="mk-row">${nf(h, "w", "Ұтса, қосылады, ₸", 1000)}${nf(h, "l", "Ұтылса, кемиді, ₸", 1000)}${nf(h, "c", "Бір мәміленің шығыны (комиссия, спред), ₸", 60)}</div>${WARN}
      <div class="mk-row"><button type="button" class="btn secondary" data-p="50,1000,1000,0">Тиын (шығынсыз)</button><button type="button" class="btn secondary" data-p="50,1000,1000,60">Тиын + шығын</button><button type="button" class="btn secondary" data-p="40,2000,1000,60">40% ұту, 2:1</button></div>
      <p class="mk-note">Әр ойыншының шоты 100 000 ₸ (ойын ақшасы), 100 мәміле, 1000 ойыншы. Кездейсоқ сандардың бастапқы саны (seed) бекітілген: нәтиже қайталанады.</p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p data-n></p><ol class="mk-bars" data-c></ol><ul class="mk-res" data-r></ul></div></div>`;
    saved(root, h, "edge");
    const tried = calm(root, h.tries(root, "edge", [
      ["Комиссия мен спредті 60 ₸ күйінде қалдырып, шығынға шыққан ойыншыларды 15%-дан азайт.", (x) => x.c === 60 && x.loss < 0.15, "Шығынды жабуға жетпейтін ереже топты құтқармайды: күтім едәуір оң болғанда ғана шығынға шыққандар сирейді."],
      ["Ұту ықтималдығын 30%-дан асырмай, күтімі оң ереже құр. Комиссия мен спред 0 болмасын.", (x) => x.p <= 0.3 && x.exp > 0 && x.c > 0, "Сирек ұтатын ереже де орта есеппен өсе алады: ұтыстың мөлшері жиі ұтылудың орнын толтырса болғаны."],
      ["Күтімі оң, бірақ ойыншылардың кемінде 40%-ы шығында қалатын ереже құр.", (x) => x.exp > 0 && x.loss >= 0.4, "Артықшылық аз болса, 100 мәміле оны көрсетуге жетпейді: жақсы ережемен де жүздеген ойыншы шығында қалды."],
    ]));
    root.addEventListener("click", (e) => { const b = e.target.closest("[data-p]"); if (!b) return; const [p, w, l, c] = b.dataset.p.split(","); h.fillForm(root, { p, w, l, c }); draw(); });
    const read = reader(root, h, "edge", { w: ["Ұтса, қосылады", 0, 1e6, { th: 1 }], l: ["Ұтылса, кемиді", 0, 1e6, { th: 1 }], c: ["Бір мәміленің шығыны", 0, 1e6, { th: 1 }] });
    const draw = () => {
      outs(root);
      const { v, n, miss } = read(), p = clamp(num(v.p, 50), 1, 99) / 100, { w, l, c } = n, old = obj(h.get("edge", null));
      if (miss.length) { root.querySelector("[data-s]").textContent = WAIT; blank(root, ["[data-n]", "[data-c]", "[data-r]"]); h.put("edge", Object.assign({}, old, v)); return; }
      const S = edgeSim(p, w, l, c, 100000, 1000, 100, 17), ex = Math.abs(S.exp) < 1e-6 ? 0 : S.exp, sum = tg(h, Math.abs(ex) * 100);
      root.querySelector("[data-s]").innerHTML = `Бір мәміленің күтімі: <b>${tgs(h, ex)}</b>. Шығынға шыққан ойыншылар: <b>${pct(S.loss, 1)}</b>`;
      root.querySelector("[data-n]").textContent = ex === 0 ? "Күтім нөл: кім ұтып, кім ұтылатынын тек кездейсоқтық шешеді."
        : ex < 0 ? `100 мәміледе орта есеппен ${sum} кемиді. ` + (S.loss > 0.5 ? "Жеке ойыншы ұтуы мүмкін, бірақ топтың көбі шығында." : "Топтың көбі әзірге пайдада: кездейсоқтық бұл кемуді жасырып тұр.")
        : `100 мәміледе орта есеппен ${sum} қосылады` + (S.loss >= 0.1 ? `, бірақ ойыншылардың ${pct(S.loss, 1)}-ы бәрібір шығында: бұл ереже де кепіл емес.` : ". Нақты нарықта мұндай артықшылықты алдын ала дәлелдеу керек.");
      const mx = Math.max(S.p90, 100000);
      root.querySelector("[data-c]").innerHTML = bar(h, "Нашар 10% ойыншыда қалғаны: көп дегенде", S.p10, mx) + bar(h, "Ортадағы ойыншы (медиана)", S.med, mx) + bar(h, "Жақсы 10% ойыншыда: кемінде", S.p90, mx) + bar(h, "Бастапқы шот", 100000, mx);
      root.querySelector("[data-r]").innerHTML = checks(h, [
        ["Комиссия мен спредсіз есептегенде артықшылық бар", p * w - (1 - p) * l > 1e-6, "Ұтыс пен ұтылыс бірін-бірі өтейді не ұтылыс басым: ереже жоқ, кездейсоқтық қана."],
        ["Шығынды төлегеннен кейін де күтім оң", ex > 0, "Күтім ≤ 0: мәміле көбейген сайын шот орта есеппен кеми береді."],
      ]);
      h.put("edge", Object.assign({}, v, { done: true, exp: Math.round(S.exp), loss: +S.loss.toFixed(3) }));
      tried({ p, w, l, c, exp: ex, loss: S.loss });
    };
    live(root, draw);
  };

  // ================================================================ 2-3. Стакан
  T.book = (root, h) => {
    const B = { bids: h.DATA.bids || [], asks: h.DATA.asks || [] };
    if (!B.bids.length || !B.asks.length) { root.innerHTML = '<p class="mk-nojs">Стаканның дерегі жоқ.</p>'; return; }
    const mid = (B.bids[0][0] + B.asks[0][0]) / 2, L3 = !!document.querySelector('[data-mk-lesson="t03"]');   // 3-сабақ: ордер түрлері, лимиттік ордерден басталады
    root.innerHTML = `<div class="mk-grid2"><div>
      <div class="mk-row"><label class="mk-f mk-f-s"><span>Ордердің түрі</span><select name="t"><option value="mkt">Нарықтық</option><option value="lim">Лимиттік</option></select></label>
      <label class="mk-f mk-f-s"><span>Бағыты</span><select name="s"><option value="buy">Сатып алу</option><option value="sell">Сату</option></select></label></div>
      <div class="mk-row">${nf(h, "q", "Көлемі, дана", 250)}${nf(h, "p", "Лимит бағасы, ₸", "980").replace("<label", "<label data-lp")}</div>${WARN}
      <div class="mk-tw" tabindex="0" role="region" aria-label="Стакан"><table class="mk-tab tr-book"><caption class="sr-only">SIM-1 стаканы: жоғарыда сатушылар, төменде сатып алушылар</caption>
      <thead><tr><th scope="col">Сатушылар (ask), дана</th><th scope="col">Баға</th><th scope="col">Сатып алушылар (bid), дана</th></tr></thead><tbody data-b></tbody></table></div>
      <p class="mk-note">Спред: ${p2(B.asks[0][0] - B.bids[0][0])} ₸ · ортаңғы баға ${p2(mid)}. Актив пен стакан жасанды.</p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p data-n></p><ol class="mk-tips" data-st></ol><ul class="mk-res" data-r></ul></div></div>`;
    const was = saved(root, h, "book");
    if (L3 && !was.lim) h.fillForm(root, { t: "lim" });
    const tried = calm(root, L3 ? h.tries(root, "book3", [
      ["Сатып алуға лимиттік ордер қой: ол күтпей, бірден толық орындалсын.", (x) => x.lim && x.side === "buy" && x.R.filled > 0 && !x.R.rest, "Лимит - ең нашар рұқсат етілген баға. Стаканда одан жақсы өтінім тұрса, ордер сол жақсы бағамен орындалады."],
      ["Лимиттік ордердің бір бөлігі бірден орындалып, қалғаны стаканда күтіп қалсын.", (x) => x.lim && x.R.filled > 0 && x.R.rest > 0, "Рұқсат етілген бағадағы өтінім таусылған соң, қалған дана сенің бағаңда кезекке тұрады."],
      ["Бірден орындалмай, өз жағындағы бүкіл кезекте бәрінен бірінші тұратын ордер қой.", (x) => x.lim && !x.R.filled && x.R.rest > 0 && !x.R.queue && !x.R.before, "Спредтің ішіне тұрдың: ең жақсы баға енді сенікі, сол сәтте спредтің өзі де тарылды."],
    ]) : h.tries(root, "book", [
      ["Нарықтық сатып алуда бір ғана бағадан толық орындалатын ең үлкен көлемді тап.", (x) => !x.lim && x.side === "buy" && !x.R.left && x.R.used.length === 1 && x.R.filled === B.asks[0][1], "Ең жақсы бағада қанша дана тұрса, соншасы ғана сол бағамен өтеді. Келесі дана қымбат деңгейден алынады."],
      ["Нарықтық ордермен кемінде 350 дана сатып ал, бірақ орташа баға 1 001 ₸-ден аспасын.", (x) => !x.lim && x.side === "buy" && x.R.filled >= 350 && x.R.avg <= 1001 + 1e-9, "Алдыңғы арзан даналар кейінгі қымбат даналардың әсерін біраз жабады, бірақ әр жаңа дана орташаны көтере береді."],
      ["Дұрыс жазылған, бірақ толық орындалмайтын нарықтық сату ордерін бер.", (x) => !x.lim && x.side === "sell" && x.R.filled > 0 && x.R.left > 0, "Сатып алушылардың өтінімі таусылды. Нарықтық ордер де шексіз емес: стакандағы көлемнен артығы орындалмайды."],
    ]));
    const lvN = Math.max(...[B.bids, B.asks].map((s) => s.reduce((a, [, q]) => a + q, 0)));
    const read = reader(root, h, "book", { q: ["Көлемі", 1, lvN * 100, { int: true, th: 1 }], p: ["Лимит бағасы", 0.5, 100000, { step: 0.5, th: 1 }] });
    const draw = () => {
      const f = root.querySelector("[name=t]").value === "lim";
      root.querySelector("[data-lp]").hidden = !f;
      const { v, n, miss } = read(), lim = v.t === "lim", side = v.s === "sell" ? "sell" : "buy", q = miss.length ? 0 : n.q, P = n.p;
      const R = lim ? limitOrder(B, side, P, q) : fillMarket(B, side, q), used = new Set(R.used.map(([p]) => p));
      const row = (cls, p, q2, l) => `<tr class="${cls}${used.has(p) ? " is-hit" : ""}"><td>${l ? nf0(q2, 0) : ""}</td><th scope="row">${p2(p)}</th><td>${l ? "" : nf0(q2, 0)}</td></tr>`;
      root.querySelector("[data-b]").innerHTML = B.asks.slice().reverse().map(([p, k]) => row("tr-ask", p, k, true)).join("") + B.bids.map(([p, k]) => row("tr-bid", p, k, false)).join("");
      const best = side === "buy" ? B.asks[0][0] : B.bids[0][0], prev = obj(h.get("book", null)), N = (x) => nf0(x, 0);
      if (miss.length) { root.querySelector("[data-s]").textContent = WAIT; blank(root, ["[data-n]", "[data-st]", "[data-r]"]); h.put("book", Object.assign({}, prev, v)); return; }
      let s, say, st = R.used.map(([p, t]) => `${N(t)} дана × ${p2(p)}`);
      if (!lim) {
        s = `Орындалды: <b>${N(R.filled)} дана</b>, орташа баға <b>${p2(R.avg)}</b>`;
        if (R.left) st.push(`Стаканда жетпеді: ${N(R.left)} дана орындалмады`);
        st.push(`Сырғу: ең жақсы баға ${p2(best)}, орташа ${p2(R.avg)} - айырма ${p2(R.slip)} (${pct(R.slip / best, 2)}), бүкіл ордерге ≈ ${tg(h, R.slip * R.filled)}`);
        say = R.used.length < 2 ? "Ордер бір деңгейге сыйып тұр: әр дана ең жақсы бағадан өтті, сырғу жоқ." : `Ордер бірнеше деңгейді жеді: әр дана ең жақсы бағадан орта есеппен ${p2(R.slip)} ₸ ${side === "buy" ? "қымбатқа түсті" : "арзанға кетті"}.`;
      } else {
        s = R.filled ? `Бірден орындалды: <b>${N(R.filled)} дана</b>` + (R.rest ? `, ${N(R.rest)} дана ${p2(P)} бағасында күтеді` : `, орташа баға <b>${p2(R.avg)}</b>`) : `Ордер стаканда <b>${p2(P)}</b> бағасында күтеді`;
        if (R.rest) st.push(R.before || R.queue ? `Кезекте сенен бұрын: бағасы жақсырақ ${N(R.before)} дана, дәл осы бағада ${N(R.queue)} дана` : "Өз жағыңдағы кезекте бірінші тұрсың: бағаң бәрінен жақсы");
        say = !R.rest ? `Лимит ${p2(P)} болса да, ордер стакандағы ${side === "buy" ? "одан қымбат емес" : "одан арзан емес"} бағалармен өтті: бағасы бақылауда, күту жоқ.`
          : `Баға осы деңгейге дейін ${side === "buy" ? "түспесе" : "өспесе"}, ${R.filled ? "қалған дана" : "ордер"} орындалмайды: бағаны таңдадың, бірақ уақытты таңдай алмайсың.`;
      }
      root.querySelector("[data-s]").innerHTML = s;
      root.querySelector("[data-n]").textContent = say;
      root.querySelector("[data-st]").innerHTML = lis(st);
      root.querySelector("[data-r]").innerHTML = checks(h, lim ? [
        ["Ордер бірден толық орындалды", !R.rest, "Лимиттік ордер баға жетпесе, күте береді: орындалуына кепіл жоқ."],
      ] : [
        ["Ордер толық орындалды", !R.left, "Стакандағы өтінім таусылды: ордерді бөліп бер не лимиттік ордер қолдан."],
        ["Сырғу 0,1%-дан аспайды", R.slip / best <= 0.001, "Көлем үлкен: бірнеше деңгейді жедің. Көлемді азайт не лимиттік ордер қолдан."],
      ]);
      h.put("book", Object.assign({}, v, { done: true, mkt: !!prev.mkt || !lim, lim: !!prev.lim || lim }));
      tried({ lim, side, q, P, R });
    };
    live(root, draw);
  };

  // ================================================================ 4. Шам
  T.candle = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row">${nf(h, "o", "Ашылу", 1000)}${nf(h, "hi", "Ең жоғары", 1012)}</div>
      <div class="mk-row">${nf(h, "lo", "Ең төмен", 960)}${nf(h, "c", "Жабылу", 1006)}</div>${WARN}
      <div class="mk-row"><button type="button" class="btn secondary" data-p="1000,1012,960,1006">Балға</button><button type="button" class="btn secondary" data-p="1000,1001,980,999,6">Доджи</button><button type="button" class="btn secondary" data-p="1000,1040,999,1039">Марубозу</button><button type="button" class="btn secondary" data-p="1000,1045,980,987">Жұлдыз</button></div>
      <p class="mk-note">Бір шам - сигнал емес: оны тренд пен деңгейдің контексінде оқиды.</p></div>
      <div class="mk-out" aria-live="polite"><div class="tr-candle" data-g></div><p class="mk-big" data-s></p><p data-n></p><ol class="mk-tips" data-st></ol></div></div>`;
    saved(root, h, "candle");
    const tried = calm(root, h.tries(root, "candle", [
      ["Ең жоғары 1012, ең төмен 960 болып тұрсын: төменгі көлеңкесі мүлде жоқ шам құр.", (x) => x.hi === 1012 && x.lo === 960 && x.dn < 0.005, "Ашылу не жабылу дәл ең төмен бағада тұрса, төменгі көлеңке жоқ: баға одан әрі түсіп, қайтып келген емес."],
      ["Балғаның түсін қызылға айналдыр, бірақ ол балға болып қалсын.", (x) => x.c < x.o && x.k === "hammer", "Балғаны түсі емес, ұзын төменгі көлеңкесі анықтайды: баға төменнен қайтып келген."],
      ["Диапазоны 100 ₸-ден кең, ал денесі 5 ₸-ден аспайтын шам құр.", (x) => x.rg > 100 + 1e-9 && x.body <= 5 + 1e-9, "Баға ұзақ жол жүріп, бастаған жеріне дерлік оралды: ашылу мен жабылудың өзі кезеңдегі тербелісті көрсетпейді."],
    ]));
    root.addEventListener("click", (e) => { const b = e.target.closest("[data-p]"); if (!b) return; const [o, hi, lo, ...c] = b.dataset.p.split(","); h.fillForm(root, { o, hi, lo, c: c.join(",") }); draw(); });
    const P = ["Ашылу", "Ең жоғары", "Ең төмен", "Жабылу"], read = reader(root, h, "candle", { o: [P[0], 0.01, 1e6, { th: 1 }], hi: [P[1], 0.01, 1e6, { th: 1 }], lo: [P[2], 0.01, 1e6, { th: 1 }], c: [P[3], 0.01, 1e6, { th: 1 }] });
    const draw = () => {
      const { v, n, miss } = read(), { o, hi, lo, c } = n, keep = arr(obj(h.get("candle", null)).seen);
      const no = miss.length ? WAIT : hi < Math.max(o, c) ? "Мұндай шам болмайды: ең жоғары баға ашылудан да, жабылудан да төмен болмайды." : lo > Math.min(o, c) ? "Мұндай шам болмайды: ең төмен баға ашылудан да, жабылудан да жоғары болмайды." : "";
      if (no) { blank(root, ["[data-g]", "[data-n]", "[data-st]"]); root.querySelector("[data-s]").textContent = no; h.put("candle", Object.assign({}, v, { seen: keep })); return; }
      const sh = candleShape(o, hi, lo, c), rg = hi - lo, body = Math.abs(c - o), up = hi - Math.max(o, c), dn = Math.min(o, c) - lo;
      root.querySelector("[data-g]").innerHTML = chart([{ o, h: hi, l: lo, c }], { w: 220, h: 220, label: "Шам" });
      root.querySelector("[data-s]").innerHTML = `<b>${h.esc(sh.t)}</b>`;
      root.querySelector("[data-n]").textContent = !rg ? "" : `Баға кезең ішінде ${p2(lo)} мен ${p2(hi)} арасында жүріп, ${c === o ? "ашылған бағасымен" : `ашылудан ${p2(body)} ₸ ${c > o ? "жоғары" : "төмен"}`} жабылды.`;
      root.querySelector("[data-st]").innerHTML = lis([`Дене: |${p2(c)} - ${p2(o)}| = ${p2(body)}${rg ? ` (диапазонның ${pct(body / rg, 0)}-ы)` : ""}`, `Жоғарғы көлеңке: ${p2(up)}`,
        `Төменгі көлеңке: ${p2(dn)}`, `Түсі: ${c > o ? "жасыл (жабылу > ашылу)" : c < o ? "қызыл (жабылу < ашылу)" : "бейтарап"}`]);
      h.put("candle", Object.assign({}, v, { seen: keep.includes(sh.k) ? keep : keep.concat(sh.k) }));
      tried({ o, hi, lo, c, k: sh.k, rg, body, up, dn });
    };
    live(root, draw);
  };

  // ================================================================ 5. Тренд
  const RG = { up: "Өсу", down: "Түсу", flat: "Бүйір (флэт)" };
  T.trend = (root, h) => {
    const rounds = h.DATA.rounds || [];
    const st = obj(h.get("trend", null));
    root.innerHTML = `<div class="mk-row"><label class="mk-f"><span>Таймфрейм</span><select name="tf"><option value="1">Кіші: 1 шам = 1 кезең</option><option value="5">Үлкен: 5 кезең бір шамда</option></select></label></div>
      <form class="tr-rounds" data-f novalidate>${rounds.map((_, k) => `<fieldset class="mk-q tr-round" data-k="${k}"><legend><span class="mk-qn">${k + 1}</span> Тренд қандай?</legend><div data-g></div>
      <div class="tr-opts">${Object.keys(RG).map((r) => `<label class="mk-opt"><input type="radio" name="r${k}" value="${r}"> <span>${RG[r]}</span></label>`).join("")}</div><p class="mk-why" hidden></p></fieldset>`).join("")}
      <p class="mk-qa"><button class="btn gold" type="submit">Тексеру</button> <span class="mk-qres" data-s aria-live="polite"></span></p></form>`;
    const tried = h.tries(root, "trend", [
      ["Үлкен таймфреймге ауысып, бүйір нарықтардың бәрін тап. Басқа графикке «Бүйір» деп белгі қойма.", (x) => x.tf > 1 && x.flat, "Бес кезең бір шамға біріккенде ұсақ тербеліс жоғалады: басы мен соңының айырмасы болмашы болса, бағыт жоқ."],
      ["Сегіз графиктің кемінде жетеуін дұрыс таны.", (x) => x.ok >= 7, "Өзгерісі аз графикті көз оңай «тренд» деп қабылдайды: әр шың мен шұңқырды жұптап қарасаң, мұндай қате азаяды."],
    ]);
    const S = rounds.map(([seed, rg]) => series(seed, rg, 80)), TF = root.querySelector("[name=tf]");
    const paint = () => {
      const tf = +TF.value || 1;
      root.querySelectorAll(".tr-round").forEach((fs, k) => { const b = fs.querySelector("[data-g]"); b.innerHTML = chart(tf > 1 ? agg(S[k], tf) : S[k], { w: wide(b), h: 150, label: `${k + 1}-график: бағаның шамдары` }); });
    };
    TF.addEventListener("change", paint);
    paint();
    const form = root.querySelector("[data-f]");
    const old = arr(st.ans);
    form.querySelectorAll("input").forEach((i) => { if (old[+i.name.slice(1)] === i.value) i.checked = true; });
    const grade = (first) => {
      let ok = 0;
      const ans = rounds.map(([, rg], k) => {
        const fs = form.querySelector(`[data-k="${k}"]`), p = fs.querySelector("input:checked"), good = p && p.value === rg, b = S[k];
        fs.classList.toggle("is-ok", !!good); fs.classList.toggle("is-bad", !!p && !good);
        const w = fs.querySelector(".mk-why"), ch = b[b.length - 1].c / b[0].o - 1;
        w.hidden = !p; w.textContent = `${good ? "Дұрыс" : "Дұрыс жауап"}: ${RG[rg]}. Барлық кезеңдегі өзгеріс: ${ps(ch)}.`;
        if (good) ok++;
        return p ? p.value : null;
      }), empty = ans.filter((a) => !a).length;
      root.querySelector("[data-s]").textContent = `${ok} / ${rounds.length} дұрыс.` + (empty ? ` Жауапсыз: ${empty}.` : ok >= 6 ? " Жақсы ✓" : " Үлкен таймфреймге ауысып, шыңдар мен шұңқырларға қара.");
      if (first) return;
      h.put("trend", { ans, score: ok });
      tried({ ok, tf: +TF.value || 1, flat: rounds.every(([, rg], k) => (rg === "flat") === (ans[k] === "flat")) });
    };
    graded(form, "is-ok is-bad", grade, old);
  };

  // ================================================================ 6. Деңгейлер
  T.levels = (root, h) => {
    const bars = series(3030, "flat", 120, { vol: 0.009 }), bl = Math.min(...bars.map((b) => b.l)), bh = Math.max(...bars.map((b) => b.h));
    const q = (xs, x) => { const s = xs.slice().sort((a, b) => a - b); return s[clamp(Math.floor(x * s.length), 0, s.length - 1)]; };
    const sup = q(bars.map((b) => b.l), 0.08), res = q(bars.map((b) => b.h), 0.92);
    root.innerHTML = `<div data-g></div><div class="mk-grid2"><div><div class="mk-row">${nf(h, "s", "Қолдау (төменгі деңгей), ₸", "")}${nf(h, "r", "Кедергі (жоғарғы деңгей), ₸", "")}</div>${WARN}
      <p class="mk-note">Графиктің оң жағындағы шкаламен бағала. Деңгей - сызық емес, аймақ: ±1% жеткілікті.</p>
      <p class="mk-f mk-f-b"><button type="button" class="btn secondary" data-show aria-pressed="false">Жауапты көрсету</button></p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p data-n></p><ul class="mk-res" data-r></ul></div></div>`;
    saved(root, h, "levels");
    const tried = calm(root, h.tries(root, "levels", [
      ["Жауапты ашпай, екі деңгейді де графиктен тап.", (x) => !x.peek && x.okS && x.okR, "Баға екі жиектен бірнеше рет кері бұрылған: деңгейді ең соңғы бір шың емес, осындай қайталану көрсетеді."],
      ["Қолдау ретінде қабылданбайтын, бірақ 25-тен көп рет тиген баға тап.", (x) => x.s > 0 && !x.okS && x.tS > 25, "Диапазонның ортасында да тию көп. Деңгейді тиюдің саны емес, бағаның сол жерден кері бұрылғаны жасайды."],
      ["Екі белгі де ✓ болып тұрғанда, екі деңгейдің арасын 70 ₸-ден тарылт.", (x) => x.okS && x.okR && x.r - x.s < 70, "Дұрыс жауап біреу емес: деңгей - аймақ. Сондықтан стопты аймақтың ішіне емес, сыртына қояды."],
    ]));
    let show = false, peek = false;   // жауапты бір рет ашып, жасырып қойса да, 1-сынақ өз күшімен табылды деп саналмайды
    const B = root.querySelector("[data-show]");
    B.addEventListener("click", () => { show = !show; peek = true; B.textContent = show ? "Жауапты жасыру" : "Жауапты көрсету"; B.setAttribute("aria-pressed", String(show)); draw(); });
    const touches = (y, side) => bars.filter((b) => side === "s" ? Math.abs(b.l - y) / y <= 0.01 : Math.abs(b.h - y) / y <= 0.01).length;
    const read = reader(root, h, "levels", { s: ["Қолдау", 1, 1e6, { th: 1 }], r: ["Кедергі", 1, 1e6, { th: 1 }] });
    const draw = () => {
      const { v, n, miss } = read(), s = n.s || 0, r = n.r || 0, away = (y) => y > 0 && (y < bl * 0.97 || y > bh * 1.03);
      const lines = [{ y: s, c: "tr-sup", t: "қолдау" }, { y: r, c: "tr-res", t: "кедергі" }];
      if (show) lines.push({ y: sup, c: "tr-ans", t: "жауап" }, { y: res, c: "tr-ans", t: "жауап" });
      const g = root.querySelector("[data-g]"); g.innerHTML = chart(bars, { lines, w: wide(g), label: `Диапазондағы баға: ең төменгі нүктесі ${p2(bl)}, ең жоғарғысы ${p2(bh)}` });
      const okS = s > 0 && Math.abs(s - sup) / sup <= 0.015, okR = r > 0 && Math.abs(r - res) / res <= 0.015, tS = s > 0 ? touches(s, "s") : 0, tR = r > 0 ? touches(r, "r") : 0, ans = show ? ` · жауап: қолдау ≈ ${p2(sup)}, кедергі ≈ ${p2(res)}` : "";
      root.querySelector("[data-s]").innerHTML = (s > 0 || r > 0 ? `Тиюлер (±1%): қолдауға <b>${tS}</b>, кедергіге <b>${tR}</b>` : "Баға екі жиектен бірнеше рет кері бұрылған: сол екі деңгейді жаз.") + ans;
      root.querySelector("[data-n]").textContent = away(s) || away(r) ? "Жазған деңгейің графиктен тыс: баға ол жерге жеткен жоқ." : s > 0 && r > 0 && r <= s ? "Екі деңгейдің орны ауысып кеткен: қолдау төменде, кедергі жоғарыда болады."
        : okS && okR ? `Диапазонның ені ≈ ${pct((r - s) / s)}: осы аймақтан тыс жабылған шам ғана бұзылуға ұқсайды.` : "";
      root.querySelector("[data-r]").innerHTML = s > 0 || r > 0 ? checks(h, [
        ["Қолдау баға түсіп тоқтаған аймақта", okS, "Баға бірнеше рет төмендеп, кері бұрылған аймақты ізде."],
        ["Кедергі баға өсіп тоқтаған аймақта", okR, "Баға бірнеше рет өсіп, кері түскен аймақты ізде."],
      ]) : "";
      if (miss.length === 2 && !String(v.s + v.r).trim()) root.querySelector("[data-w]").textContent = "";   // ашылған кезде бос өріс - қате емес
      h.put("levels", Object.assign({}, v, { ok: okS && okR }));
      tried({ s, r, okS, okR, tS, tR, peek });
    };
    live(root, draw);
  };

  // ================================================================ 7. Индикаторлар
  T.ind = (root, h) => {
    const NG = 5;
    root.innerHTML = `<div class="mk-row"><label class="mk-f mk-f-s"><span>Нарық</span><select name="m"><option value="up">Тренд (өсу)</option><option value="flat">Бүйір (флэт)</option><option value="down">Тренд (түсу)</option></select></label>
      ${nf(h, "f", "Жылдам MA, шам", 10, 1)}${nf(h, "s", "Баяу MA, шам", 30, 1)}
      <p class="mk-f mk-f-b"><button type="button" class="btn secondary" data-n>Басқа график</button></p></div>${WARN}
      <div data-g></div><div data-rsi></div><div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p data-say></p><ol class="mk-tips" data-st></ol><ul class="mk-res" data-r></ul></div>`;
    const st = saved(root, h, "ind"), seen = {};
    const tried = calm(root, h.tries(root, "ind", [
      ["Өсу нарығындағы 1-графикте мәміле санын 1-ден 10-ға не одан көпке жеткіз.", (x) => x.m === "up" && x.k === 0 && x.n >= 10, "Кезең қысқарған сайын орташа шуға да бұрылады: сигнал да, комиссия да көбейеді."],
      ["Өсу нарығындағы 1-графикте жай ұстаудан асып түсетін MA жұбын тап.", (x) => x.m === "up" && x.k === 0 && x.ret > x.hold, "Жұпты дайын графикке қарап таңдадың. Енді соны «Басқа график» арқылы тексер: өткенге жөндеу оңай, болашаққа қиын."],
      ["Бүйір нарықта бір графикте пайда, ал басқасында шығын беретін бір MA жұбын тап.", (x) => x.m === "flat" && x.seen[0] && x.seen[1], "Бір ереже, бір нарық түрі, бірақ нәтижесі қарама-қарсы: бір графиктегі пайда ережені дәлелдемейді."],
    ]));
    let k = clamp(Math.floor(num(st.g, 0)), 0, NG - 1);
    root.querySelector("[data-n]").addEventListener("click", () => { k = (k + 1) % NG; draw(); });
    const read = reader(root, h, "ind", { f: ["Жылдам MA", 2, 50, { int: true }], s: ["Баяу MA", 3, 150, { int: true }] });
    const draw = () => {
      const { v, n, miss } = read(), m = ["up", "flat", "down"].includes(v.m) ? v.m : "up", f = miss.length ? 10 : n.f, s0 = miss.length ? 30 : n.s, s = Math.max(s0, f + 1);
      const W = root.querySelector("[data-w]");
      if (miss.length) W.textContent += " Әзірге MA(10) мен MA(30) тұр."; else if (s !== s0) W.textContent += ` Баяу орташа жылдамнан ұзын болуы керек: есепте MA(${s}) алынды.`;
      const bars = series({ up: 707, flat: 303, down: 606 }[m] + k * 97, m, 160), X = maCross(bars, f, s, 0.001), R = rsi(bars.map((b) => b.c), 14);
      const marks = [].concat(...X.tr.map((t) => [{ i: t.a, y: bars[t.a].l, c: "tr-buy" }, { i: t.b, y: bars[t.b].h, c: "tr-sell" }])), g = root.querySelector("[data-g]"), w = wide(g);
      g.innerHTML = chart(bars, { over: [{ ys: X.A, c: "tr-m1" }, { ys: X.B, c: "tr-m2" }], marks, w, label: "Баға, жылдам және баяу MA" })
        + `<p class="tr-leg"><b>График ${k + 1} / ${NG}</b> <span class="tr-k tr-m1"></span> MA(${f}) <span class="tr-k tr-m2"></span> MA(${s}) <span>▲ кіру</span> <span>▼ шығу</span></p>`;
      root.querySelector("[data-rsi]").innerHTML = lineChart(R, 0, 100, { ref: [30, 70], c: "tr-m3", w, label: "RSI(14) сызығы, 0 мен 100 аралығында" }) + `<p class="tr-leg">RSI(14): 70-тен жоғары - «қатты өскен», 30-дан төмен - «қатты түскен». Күшті трендте RSI сол аймақта ұзақ тұра алады.</p>`;
      const win = X.tr.filter((t) => t.r > 0).length, N = X.tr.length;
      root.querySelector("[data-s]").innerHTML = `Қиылыс ережесі: <b>${ps(X.ret)}</b> · жай ұстау: <b>${ps(X.hold)}</b>`;
      root.querySelector("[data-say]").textContent = !N ? "Кіру сигналы болған жоқ: ереже бүкіл кезеңді нарықтан тыс өткізді." : X.ret > X.hold
        ? (X.hold < 0 ? "Мұнда ереженің пайдасы - нарықтан тыс тұрған уақытында: баға түскенде ол көбіне сатып алмаған." : "Бұл графикте ереже жай ұстаудан озды. Бір график ештеңені дәлелдемейді: басқасында қайтала.")
        : X.ret > 0 ? "Ереже пайда берді, бірақ сигнал кешіккендіктен қозғалыстың бір бөлігін өткізіп алды." : "Ереже шығында: сигналдар қозғалыстың соңына не жалған бұрылысқа түскен.";
      root.querySelector("[data-st]").innerHTML = lis([`Мәміле: ${N}, ұтысты: ${win}`, `Комиссия әр жаққа 0,1%: барлығы ≈ ${pct(N * 0.002)}`]);
      root.querySelector("[data-r]").innerHTML = checks(h, [
        ["Ереже бұл графикте жай ұстаудан жақсы", X.ret > X.hold, m === "flat" ? "Флэтте MA жиі қиылысады: көп жалған сигнал және шығын." : "Индикатор кешігеді: трендтің басы мен соңын жоғалтады."],
      ]);
      const was = arr(st.tried);
      st.tried = was.includes(m) ? was : was.concat(m);
      h.put("ind", Object.assign({}, v, { tried: st.tried, g: k }));
      const z = seen[`${m}|${f}|${s}`] = seen[`${m}|${f}|${s}`] || [0, 0];
      if (X.ret > 0) z[0] = 1; if (X.ret < 0) z[1] = 1;
      if (!miss.length) tried({ m, f, s, k, ret: X.ret, hold: X.hold, n: N, seen: z });
    };
    live(root, draw);
  };

  // ================================================================ 8. ATR
  T.vol = (root, h) => {
    root.innerHTML = `<div class="mk-row"><label class="mk-f mk-f-s"><span>Нарық</span><select name="m"><option value="calm">Тыныш</option><option value="news">Жаңалықты (құбылмалы)</option></select></label>
      ${nf(h, "acc", "Шот, ₸ (ойын)", 1000000)}${nf(h, "rk", "Тәуекел, %", 1, 1)}${nf(h, "k", "Стоп = ATR ×", 2, 1)}</div>${WARN}
      <div data-g></div><div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p data-n></p><ol class="mk-tips" data-st></ol><ul class="mk-res" data-r></ul></div>`;
    saved(root, h, "vol");
    const tried = calm(root, h.tries(root, "vol", [
      ["Тыныш нарық, шот 1 000 000 ₸, тәуекел 1%: көлемді 300 данадан азайт.", (x) => !x.news && x.acc === 1e6 && Math.abs(x.rk - 1) < 1e-9 && x.qty > 0 && x.qty < 300, "Стоп алыстаған сайын бір данаға түсетін шығын өсті, ал шоттың тәуекелі сол 1% болып қалды."],
      ["Жаңалықты нарықта стопты 1,5 ATR-дан жақындатпай, 300 данадан көп шығар.", (x) => x.news && x.k >= 1.5 && x.qty > 300, "Құбылмалы нарықта мұндай көлем тек үлкенірек шотпен не жоғары тәуекелмен шығады: оның тегін жолы жоқ."],
      ["Тәуекел рұқсат еткен көлемге шоттың ақшасы жетпейтін жағдай құр.", (x) => x.cap, "Стоп тым жақын болса, тәуекел есебі шоттан үлкен позиция сұрайды. Иінсіз шотта мұндай мәміле сыймайды."],
    ]));
    const M = (news) => { const bars = series(news ? 8080 : 8081, "flat", 100, { vol: news ? 0.024 : 0.006 }), A = atr(bars, 14); return { bars, a: A[A.length - 1], c: bars[bars.length - 1].c }; }, MM = [M(false), M(true)];
    const read = reader(root, h, "vol", { acc: ["Шот", 1000, 1e9, { th: 1 }], rk: ["Тәуекел", 0.1, 5], k: ["ATR көбейткіші", 0.5, 4] });
    const draw = () => {
      const { v, n, miss } = read(), news = v.m === "news", { bars, a, c } = MM[+news], { acc, rk, k } = n, stopD = a * k, g = root.querySelector("[data-g]");
      g.innerHTML = chart(bars, { lines: miss.length ? [] : [{ y: c - stopD, c: "tr-sup", t: "стоп" }], w: wide(g), label: "Баға және ATR бойынша стоп" });
      root.querySelector("[data-s]").innerHTML = `ATR(14) = <b>${p2(a)}</b> (бағаның ${pct(a / c, 2)}-ы)`;
      if (miss.length) { root.querySelector("[data-n]").textContent = WAIT; blank(root, ["[data-st]", "[data-r]"]); h.put("vol", Object.assign({}, obj(h.get("vol", null)), v)); return; }
      const P = posSize(acc, rk, c, c - stopD), Q = MM.map((x) => posSize(acc, rk, x.c, x.c - x.a * k).qty), kx = nf0(k, 2);
      root.querySelector("[data-n]").textContent = `Стоп (${kx} ATR) пен тәуекел (${nf0(rk, 2)}%) екі нарықта бірдей болса, көлем ${Q[0] === Q[1] ? "де бірдей" : "әр түрлі"} шығады: тыныш нарықта ${nf0(Q[0], 0)} дана, жаңалықты нарықта ${nf0(Q[1], 0)} дана.`;
      root.querySelector("[data-st]").innerHTML = lis([`Бір шамның қалыпты тербелісі ≈ ${p2(a)} ₸`, `Стоптың қашықтығы: ${p2(a)} × ${kx} = ${p2(stopD)} ₸`,
        `Лонгта стоп: ${p2(c)} - ${p2(stopD)} = ${p2(c - stopD)}`, `${nf0(rk, 2)}% тәуекелге көлем: ${nf0(P.qty, 0)} дана (${tg(h, P.value)})${P.cap ? ", шоттың ақшасымен шектелді" : ""}`]);
      root.querySelector("[data-r]").innerHTML = checks(h, [
        ["Стоп қалыпты тербелістен алыс (≥ 1,5 ATR)", k >= 1.5, "Стоп тым жақын: кездейсоқ тербеліс шығарып жібереді."],
        ["Көлемге шоттың ақшасы жетеді", P.qty > 0 && !P.cap, P.qty ? "Тәуекел рұқсат еткен көлем шотқа сыймады: иін жоқ." : "Бұл шот пен стопқа 1 дана да сыймайды."],
      ]);
      h.put("vol", Object.assign({}, v, { done: true }));
      tried({ news, acc, rk, k, qty: P.qty, cap: P.cap });
    };
    live(root, draw);
  };

  // ================================================================ 9. Шығындар
  T.costs = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row">${nf(h, "acc", "Шот, ₸", 500000)}${nf(h, "sz", "Бір мәміленің көлемі, ₸", 250000)}</div>
      <div class="mk-row">${nf(h, "n", "Күніне мәміле", 6)}${nf(h, "d", "Айына сауда күндері", 21)}</div>
      <div class="mk-row">${nf(h, "c", "Бір жақтың шығыны (комиссия, спред, сырғу), %", "0,15")}</div>${WARN}</div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p data-n></p><ol class="mk-tips" data-st></ol><ul class="mk-res" data-r></ul></div></div>`;
    saved(root, h, "costs");
    const tried = calm(root, h.tries(root, "costs", [
      ["Шот 500 000 ₸, мәміле 250 000 ₸, 0,15%, 21 күн: тек мәміле санын өзгертіп, шығынды 5%-дан төмен түсір.", (x) => x.acc === 5e5 && x.sz === 25e4 && x.d === 21 && Math.abs(x.c - 0.0015) < 1e-9 && x.n > 0 && x.sh < 0.05, "Айлық шығын мәміле санына тура пропорционал: сан алты есе азайса, шығын да алты есе азаяды."],
      ["Күніне 10 мәміледен кем жасамай, айлық шығынды шоттың 2%-ынан асырма. Шығын 0 болмасын.", (x) => x.n >= 10 && x.mo > 0 && x.sh <= 0.02, "Жиі сауда өте ұсақ позициямен не өте арзан тарифпен ғана сыяды: екеуі де болмаса, ереженің пайдасын шығын жейді."],
      ["Айлық шығын бүкіл шоттан асып кететін жағдай құр.", (x) => x.sh > 1, "Бағаны дұрыс болжасаң да, мұндай жиі сауданы шот көтермейді: комиссия мен спред ұтысты мәміледен де, ұтылған мәміледен де алынады."],
    ]));
    const read = reader(root, h, "costs", { acc: ["Шот", 1000, 1e9, { th: 1 }], sz: ["Бір мәміленің көлемі", 0, 1e9, { th: 1 }], n: ["Күніне мәміле", 0, 500], d: ["Сауда күндері", 1, 31, { int: true }], c: ["Бір жақтың шығыны", 0, 5] });
    live(root, () => {
      const { v, n: x, miss } = read(), { acc, sz, n, d } = x, c = (x.c || 0) / 100;
      if (miss.length) { root.querySelector("[data-s]").textContent = WAIT; blank(root, ["[data-n]", "[data-st]", "[data-r]"]); h.put("costs", Object.assign({}, obj(h.get("costs", null)), v)); return; }
      const one = sz * c * 2, mo = one * n * d, sh = mo / acc;
      root.querySelector("[data-s]").innerHTML = `Айына шығын: <b>${tg(h, mo)}</b> = шоттың <b>${pct(sh, sh < 0.001 ? 3 : 1)}</b>-ы`;
      root.querySelector("[data-n]").textContent = !mo ? "Мәміле не шығын жоқ: төлейтін ештеңе де жоқ." : sh > 1 ? "Шығынның өзі бір айда бүкіл шоттан асады: мәмілелердің нәтижесіне дейін де жетпейсің."
        : `Мәмілелер шығынға дейін кемінде ${tg(h, mo)} пайда әкелсе ғана, ай соңында шот орнында қалады.`;
      root.querySelector("[data-st]").innerHTML = lis([`Бір мәміле (кіру + шығу): ${tg(h, sz)} × ${pct(c, 3)} × 2 = ${nf0(one, one < 100 ? 2 : 0)}\u00a0₸`, `Айына: ${nf0(one, one < 100 ? 2 : 0)}\u00a0₸ × ${nf0(n, 2)} × ${nf0(d, 0)} күн = ${tg(h, mo)}`]);
      root.querySelector("[data-r]").innerHTML = checks(h, [
        ["Айлық шығын шоттың 2%-ынан аспайды", sh <= 0.02, "Мәміле санын азайт: жиі сауда - тұрақты шығын."],
        ["Бір мәміле шоттың жартысынан аспайды", sz <= acc * 0.5, "Үлкен позиция - үлкен шығын және үлкен тәуекел."],
      ]);
      h.put("costs", Object.assign({}, v, { month: Math.round(mo), share: +sh.toFixed(4) }));
      tried({ acc, sz, n, d, c, mo, sh });
    });
  };

  // ================================================================ 10. R:R және күтім
  T.rr = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row">${nf(h, "e", "Кіру, ₸", 1000)}${nf(h, "s", "Стоп, ₸", 980)}${nf(h, "t", "Мақсат, ₸", 1040)}</div>${WARN}
      ${rngIn(h, "p", "Күтілетін ұту үлесі", 10, 90, 1, 40, "%")}<p class="mk-note">Мақсат кіруден жоғары болса - лонг, төмен болса - шорт. Комиссия бұл есепте жоқ.</p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p data-n></p><ol class="mk-tips" data-st></ol><ul class="mk-res" data-r></ul></div></div>`;
    saved(root, h, "rr");
    const tried = calm(root, h.tries(root, "rr", [
      ["Кіру 1000, стоп 980 тұрсын: шығынсыздыққа керек ұту үлесін 20%-ға не одан төмен түсір.", (x) => x.e === 1000 && x.s === 980 && x.be <= 0.2 + 1e-9, "Қағаздағы талап жеңілдеді, бірақ баға сонша алыс мақсатқа жете ме? Ұту үлесінің өзі енді бұрынғыдай қалмайды."],
      ["Ұту үлесін 60%-дан асырып, күтімі теріс мәміле құр.", (x) => x.p > 0.6 && x.ex < -1e-9, "Жиі ұту аз: бір ұтылыс бірнеше ұтыстың пайдасын жеп қойса, ереже бәрібір шығында."],
      ["Шорт құр: R:R кемінде 1:3, ал күтімі −0,05R мен +0,05R аралығында болсын.", (x) => !x.L && x.rr >= 3 - 1e-9 && Math.abs(x.ex) < 0.055, "Үлкен арақатынас сирек ұтудың орнын әрең толтырды: екі санның біріне ғана қарап, ереже туралы ештеңе айта алмайсың."],
    ]));
    const read = reader(root, h, "rr", { e: ["Кіру", 0.01, 1e6, { th: 1 }], s: ["Стоп", 0.01, 1e6, { th: 1 }], t: ["Мақсат", 0.01, 1e6, { th: 1 }] });
    live(root, () => {
      outs(root);
      const { v, n, miss } = read(), { e, s, t } = n, p = clamp(num(v.p, 40), 1, 99) / 100, L = t > e;
      const ok = !miss.length && (L ? s < e : s > e) && t !== e, risk = Math.abs(e - s), rew = Math.abs(t - e), rr = ok ? rew / risk : 0, be = 1 / (1 + rr), ex = expectancy(p, rr), q = nf0(rr, rr < 0.1 ? 4 : 2);
      root.querySelector("[data-s]").innerHTML = ok ? `R:R = <b>1:${q}</b> · күтім <b>${sg(ex, 2)}R</b>` : miss.length ? WAIT : "Стоп кірудің бір жағында, мақсат екінші жағында болуы керек.";
      root.querySelector("[data-n]").textContent = !ok ? "" : Math.abs(ex) < 0.005 ? "Ереже шығынсыздық шегінде тұр: комиссия мен спред қосылса, шығынға шығады."
        : `Осы ұту үлесі шынымен сақталса, тәуекел еткен әр 100 ₸ орта есеппен ${nf0(Math.abs(ex) * 100, 0)} ₸ ${ex > 0 ? "қосады (комиссиясыз)" : "жоғалтады"}.`;
      root.querySelector("[data-st]").innerHTML = ok ? lis([`${L ? "Лонг" : "Шорт"}: тәуекел ${p2(risk)} ₸, мақсат ${p2(rew)} ₸`, `Шығынсыздық үшін ұту үлесі: 1 / (1 + ${q}) = ${pct(be)}`,
        `Күтім: ${pct(p, 0)} × ${q} - ${pct(1 - p, 0)} × 1 = ${sg(ex, 2)}R`]) : "";
      root.querySelector("[data-r]").innerHTML = ok ? checks(h, [
        ["Күтім оң", ex > 1e-9, `Ұту үлесі ${pct(be)}-дан жоғары болсын не R:R үлкейсін.`],
        ["Ұту үлесі шынайы (≤ 60%)", p <= 0.6, "Жоғары ұту үлесін дәлелдеу үшін жүздеген мәміленің журналы керек."],
      ]) : "";
      h.put("rr", Object.assign({}, v, { ok: ok && ex > 1e-9 }));
      if (ok) tried({ e, s, t, p, L, rr, be, ex });
    });
  };

  // ================================================================ 11. Позиция көлемі
  T.size = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row">${nf(h, "acc", "Шот, ₸", 1000000)}${nf(h, "rk", "Тәуекел, шоттың %", 1)}</div>
      <div class="mk-row">${nf(h, "e", "Кіру бағасы, ₸", 1000)}${nf(h, "s", "Стоп бағасы, ₸", 975)}</div>${WARN}<p class="mk-note">Иін жоқ: позицияның құны шоттан аспайды. Комиссия бұл есепте жоқ.</p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p data-n></p><ol class="mk-tips" data-st></ol><ul class="mk-res" data-r></ul></div></div>`;
    saved(root, h, "size");
    const one = (x) => Math.abs(x.rk - 1) < 1e-9;
    const tried = calm(root, h.tries(root, "size", [
      ["Шот 1 000 000 ₸, тәуекел 1%, кіру 1000 тұрсын: тек стопты жылжытып, көлемді 200 данадан азайт.", (x) => x.acc === 1e6 && one(x) && x.e === 1000 && x.qty > 0 && x.qty < 200, "Көлем кішірейді, ал стоп соғылғандағы шығын баяғы 10 000 ₸ шамасында қалды: екеуі бірін-бірі теңестіреді."],
      ["Шот 300 000 ₸, тәуекел 1%, кіру 1000: дәл 150 дана шығатын стоп қой.", (x) => x.acc === 3e5 && one(x) && x.e === 1000 && x.qty === 150, "Формуланы кері бұрдың: стопқа дейінгі қашықтық = тәуекел сомасы / дана саны."],
      ["Тәуекелді 1%-дан асырмай, шоттың 95%-ынан астамын бір позицияға жұмсат.", (x) => x.rk <= 1 && x.share > 0.95, "Есеп бойынша тәуекел 1%-дан аспайды, бірақ баға стоптан секіріп өтсе (гэп), бүкіл шотқа ашылған позиция әлдеқайда көп жоғалтады."],
    ]));
    const read = reader(root, h, "size", { acc: ["Шот", 1000, 1e9, { th: 1 }], rk: ["Тәуекел", 0.1, 10], e: ["Кіру бағасы", 0.01, 1e6, { th: 1 }], s: ["Стоп бағасы", 0.01, 1e6, { th: 1 }] });
    live(root, () => {
      const { v, n, miss } = read(), { acc, rk, e, s } = n, P = miss.length ? { qty: 0 } : posSize(acc, rk, e, s), d = Math.abs(e - s), sum = acc * rk / 100, N = nf0(P.qty, 0);
      root.querySelector("[data-s]").innerHTML = P.qty ? `Көлем: <b>${N} дана</b> (${tg(h, P.value)}, шоттың ${pct(P.share, 0)}-ы)` : miss.length ? WAIT : e === s ? "Стоп кіру бағасына тең: олардың арасы болмаса, көлем есептелмейді." : "Бұл шартпен 1 дана да алуға болмайды.";
      root.querySelector("[data-n]").textContent = P.qty ? (P.cap ? `Тәуекел бұдан көп данаға рұқсат етеді, бірақ шоттың ақшасы ${N} данаға ғана жетеді.` : `${s < e ? "Лонг: баға стопқа дейін түссе" : "Шорт: баға стопқа дейін өссе"}, шамамен ${tg(h, P.risk)} жоғалтасың, яғни шоттың ${pct(P.risk / acc, 2)}-ы.`)
        : miss.length || e === s ? "" : `Бір дананың тәуекелі ${p2(d)} ₸, бағасы ${p2(e)} ₸, ал бұл мәміледе жоғалтуға болатыны ${tg(h, sum)}.`;
      root.querySelector("[data-st]").innerHTML = P.qty ? lis([`Тәуекел: ${tg(h, acc)} × ${nf0(rk, 2)}% = ${tg(h, sum)}`, `Бір дананың тәуекелі: |${p2(e)} - ${p2(s)}| = ${p2(d)} ₸`,
        `Көлем: ${tg(h, sum)} / ${p2(d)} = ${nf0(Math.floor(sum / d * (1 + 1e-9)), 0)} дана` + (P.cap ? `, бірақ шотқа ${N} дана сыяды` : ""), `Стоп тиген кездегі шығын ≈ ${tg(h, P.risk)}`]) : "";
      root.querySelector("[data-r]").innerHTML = miss.length ? "" : checks(h, [
        ["Тәуекел шоттың 1%-ынан аспайды", rk <= 1, "1% ережесі: бір мәміле шотты қатты зақымдамасын."],
        ["Көлемді шоттың ақшасы емес, тәуекел шектеп тұр", P.qty >= 1 && !P.cap, P.qty ? "Стоп тым тар: иінсіз шотқа есептелген көлем сыймайды." : "Стопты кіруден алшақтат не шот пен тәуекелді қайта қара."],
      ]);
      h.put("size", Object.assign({}, v, { qty: P.qty, ok: !miss.length && rk <= 1 && P.qty >= 1 }));
      if (!miss.length) tried({ acc, rk, e, s, qty: P.qty, share: P.share, cap: P.cap });
    });
  };

  // ================================================================ 12. Құлдырау және иін
  T.ruin = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div>${rngIn(h, "rk", "Бір мәміледегі тәуекел", 0.5, 20, 0.5, 1, "%")}${rngIn(h, "p", "Ұту үлесі", 20, 70, 1, 45, "%")}${rngIn(h, "rr", "R:R (ұтыс / шығын)", 0.5, 4, 0.1, 1.5, "")}
      <div class="mk-row"><button type="button" class="btn secondary" data-rk="1">1%</button><button type="button" class="btn secondary" data-rk="5">5%</button><button type="button" class="btn secondary" data-rk="10">10%</button></div>
      ${rngIn(h, "lev", "Иін (тек есеп үшін, ойында жоқ)", 1, 50, 1, 1, "×")}</div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p data-n></p><ol class="mk-bars" data-c></ol><p class="mk-note" data-l></p><ul class="mk-res" data-r></ul></div></div>`;
    const st = saved(root, h, "ruin");
    const tried = calm(root, h.tries(root, "ruin", [
      ["Ұту үлесі 45%, R:R 1,5 тұрсын: ортадағы шоттың (медиана) құлдырауы 20%-дан аспайтын ең үлкен тәуекелді тап.", (x) => Math.abs(x.p - 0.45) < 1e-9 && Math.abs(x.rr - 1.5) < 1e-9 && x.med <= 0.2 && x.next > 0.2, "Шек небәрі 2%. Оның үстіне бұл - медиана: шоттардың жартысы бұдан да тереңірек құлдырады."],
      ["Тәуекелді 10% қалдырып, шотының жартысын жоғалтқандарды 10%-дан азайт.", (x) => Math.abs(x.rk - 0.1) < 1e-9 && x.half < 0.1, "Мұндай тәуекелді өте күшті ереже ғана көтереді, ал оның күшін алдын ала ешкім білмейді. Тәуекелді азайту әлдеқайда оңай."],
      ["Бағаның 3%-дан аз қарсы қозғалысы бүкіл шотты жоятын иін таңда.", (x) => x.lev > 1 && 1 / x.lev < 0.03, "Мұнда ереже де, ұту үлесі де құтқармайды: құбылмалы актив мұндай жолды бір күнде жүріп өтуі мүмкін."],
    ]));
    root.addEventListener("click", (e) => { const b = e.target.closest("[data-rk]"); if (b) { root.querySelector("[name=rk]").value = b.dataset.rk; draw(); } });
    const draw = () => {
      outs(root);
      const v = h.readForm(root), rk = clamp(num(v.rk, 1), 0.5, 20) / 100, p = clamp(num(v.p, 45), 1, 99) / 100, rr = clamp(num(v.rr, 1.5), 0.1, 10), lev = clamp(num(v.lev, 1), 1, 100);
      const S = ruinSim(rk, p, rr, 1000, 100, 29), B = ruinSim(0.01, p, rr, 1000, 100, 29), fp = (x) => pct(x, 0), same = Math.abs(rk - 0.01) < 1e-9, up = S.med / (1 - S.med);
      root.querySelector("[data-s]").innerHTML = `Шотының жартысын не одан көбін жоғалтқандар: <b>${pct(S.half, 1)}</b>${same ? "" : ` (1% тәуекелде: ${pct(B.half, 1)})`}`;
      root.querySelector("[data-n]").textContent = `Ортадағы шот (медиана: шоттардың жартысы одан жақсы, жартысы нашар) бір кезде ${S.med < 0.99 ? `өз шыңынан ${fp(S.med)}-ға кеміген. Сол шыңға қайту үшін қалған ақшаны ${fp(up)}-ға өсіру керек.` : "дерлік толық таусылған: қалған тиын-тебенмен бұрынғы шыңға қайта алмайсың."}`;
      root.querySelector("[data-c]").innerHTML = bar(h, `Тәуекел ${pct(rk, 1)}: ортадағы шоттың құлдырауы`, S.med, 1, fp) + bar(h, `Тәуекел ${pct(rk, 1)}: нашар 10% шотта кемінде`, S.p90, 1, fp) + (same ? "" : bar(h, "Тәуекел 1%: ортадағы шоттың құлдырауы", B.med, 1, fp) + bar(h, "Тәуекел 1%: нашар 10% шотта кемінде", B.p90, 1, fp));
      root.querySelector("[data-l]").textContent = lev > 1 ? `Иін ×${nf0(lev, 0)}: баға қарсы бағытта ${pct(1 / lev, 1)} жүрсе, бүкіл шот жойылады. Иін шығынды да сонша есе үлкейтеді.` : "Иінсіз: шот толық жойылуы үшін баға қарсы бағытта 100% жүруі керек.";
      root.querySelector("[data-r]").innerHTML = checks(h, [
        ["Тәуекел 2%-дан аспайды", rk <= 0.02, "Үлкен тәуекелде қатарынан бірнеше шығын шотты терең құлдыратады."],
        ["10 шоттың 9-ында құлдырау 30%-дан аспайды", S.p90 <= 0.3, S.p90 < 0.99 ? `Әр оныншы шот ${fp(S.p90)}-ға не одан да терең құлдырады: қалпына келу үшін қалған ақшаны ${fp(S.p90 / (1 - S.p90))}-ға не одан көп өсіру керек.` : "Әр оныншы шот дерлік толық таусылды."],
      ]);
      const was = arr(st.tried), k = String(Math.round(rk * 1000) / 10);
      st.tried = was.includes(k) ? was : was.concat(k).slice(-20);
      st.done = !!st.done || (st.tried.some((x) => +x <= 1) && st.tried.some((x) => +x > 1));   // сырғытпа көп мәннен өтсе де, бір рет орындалған салыстыру өшпейді
      h.put("ruin", Object.assign({}, v, { tried: st.tried, done: st.done }));
      tried({ rk, p, rr, lev, half: S.half, med: S.med, next: ruinSim(rk + 0.005, p, rr, 1000, 100, 29).med });
    };
    live(root, draw);
  };

  // ================================================================ 13. Психология
  T.bias = (root, h) => {
    const C = h.DATA.cases || [], BI = h.DATA.biases || {}, st = obj(h.get("bias", null));
    root.innerHTML = `<form class="tr-cases" data-f novalidate>${C.map(([t], k) => `<fieldset class="mk-q tr-case" data-k="${k}"><legend><span class="mk-qn">${k + 1}</span> «${h.esc(t)}»</legend>
      <div class="tr-opts">${Object.keys(BI).map((b) => `<label class="mk-opt"><input type="radio" name="b${k}" value="${b}"> <span>${h.esc(BI[b])}</span></label>`).join("")}</div><p class="mk-why" hidden></p></fieldset>`).join("")}
      <p class="mk-qa"><button class="btn gold" type="submit">Тексеру</button> <span class="mk-qres" data-s aria-live="polite"></span></p></form>`;
    const tried = h.tries(root, "bias", [
      ["Жоспарға сай ойлардың бәрін тап, бірақ бірде-бір қатені олардың қатарына қоспа.", (x) => x.only("ok"), "Жоспарға сай ой да ұтысқа кепіл емес. Оны қатеден нәтижесі емес, алдын ала жазылған ереже ажыратады: сигнал, стоп, тәуекел не тоқтау."],
      ["«Артық сенім» мен «Бәрін бір мәмілеге» қатесін бір-бірінен ажыратып, екеуін де тап.", (x) => x.only("over") && x.only("allin"), "Бірінде тәуекелді соңғы ұтыстар өсірді, екіншісінде бір идеяға сену. Екеуінің де емі бір: тәуекелдің алдын ала жазылған шегі."],
      ["Сегіз ойдың кемінде жетеуін дұрыс таны.", (x) => x.ok >= 7, "Өзгенің ойынан қатені табу оңай. Қызу сәтте өз ойыңды тану қиын, сондықтан ереже мәміледен бұрын жазылады."],
    ]);
    const form = root.querySelector("[data-f]");
    const old = arr(st.ans);
    form.querySelectorAll("input").forEach((i) => { if (old[+i.name.slice(1)] === i.value) i.checked = true; });
    const grade = (first) => {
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
      if (first) return;
      h.put("bias", { ans, score: ok });
      tried({ ok, only: (key) => C.some((c) => c[1] === key) && C.every((c, k) => (c[1] === key) === (ans[k] === key)) });
    };
    graded(form, "is-ok is-bad", grade, old);
  };

  // ================================================================ 14. Сауда жоспары
  const PL = [["mk", "Нарық және уақыт", "SIM-1, тек ойын; таймфрейм 1 сағат", "text"], ["set", "Кіру сигналы", "Өсу трендінде баға MA20-ға оралып, өсу шамымен жабылса", "area"],
    ["stp", "Стоп ережесі", "Соңғы шұңқырдың астына", "area"], ["tgt", "Мақсат және шығу", "Мақсат 2R", "area"],
    ["rk", "Бір мәміледегі тәуекел, %", "1", "number"], ["dl", "Күндік шек: неше шығыннан кейін тоқтаймын", "2", "number"],
    ["no", "Қашан сауда жасамаймын", "Жаңалық сәтінде; бір күнде 3 мәміле болып қойса", "area"], ["jr", "Журнал", "Әр мәміледен кейін: кіру, стоп, нәтиже R-мен, ережені сақтадым ба", "area"]];
  T.plan = (root, h) => {
    const vague = h.DATA.vague || [];
    root.innerHTML = `<div class="mk-grid2"><div class="tr-plan-f"><p class="mk-f mk-f-b"><button type="button" class="btn secondary" data-ex>Мысалды толтыру (Әлияның жоспары)</button></p><p class="mk-note" data-m role="status">Мысал тек бос өрістерге жазылады: өз мәтінің өшпейді.</p>
      ${PL.map(([k, t, ph, ty]) => h.field(k, t, ph, ty)).join("")}</div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><ul class="mk-res" data-r></ul><div class="tr-plan" data-o style="overflow-wrap:anywhere"></div>
      <p class="mk-qa"><button type="button" class="btn secondary" data-copy>Көшіру</button> <button type="button" class="btn secondary" data-print>Басып шығару</button></p></div></div>`;
    saved(root, h, "plan");
    const nums = (s) => (String(s || "").match(/\d+(?:[.,]\d+)?/g) || []).length, parts = (s) => String(s || "").split(/[,;.\n]+/).filter((x) => h.words(x) >= 1 && x.trim().length >= 4).length;
    const tried = calm(root, h.tries(root, "plan", [
      ["Кіру сигналына кемінде екі сан жаз және бірде-бір бұлыңғыр сөз қолданба.", (x) => nums(x.v.set) >= 2 && h.words(x.v.set) >= 3 && !x.vg(x.v.set).length, "Екі сан бар ережені басқа адам да дәл сен сияқты тексере алады: дауласатын ештеңе қалмайды."],
      ["Стопты да, мақсатты да санмен жаз: мәміленің R:R-ы ордер бермей тұрып белгілі болсын.", (x) => nums(x.v.stp) >= 1 && nums(x.v.tgt) >= 1 && h.words(x.v.stp) >= 2 && !x.vg(`${x.v.stp} ${x.v.tgt}`).length, "Екі сан да алдын ала белгілі болса, шығынсыздыққа керек ұту үлесін де мәміледен бұрын есептеп қоясың."],
      ["Бес белгінің бәрін ✓ қылып, сауда жасамайтын кемінде үш жағдайды үтірмен бөліп жаз.", (x) => x.all && parts(x.v.no) >= 3, "Жоспардың жартысы - не істемеу. Тыйым алдын ала жазылса, қызу сәтте онымен келіспейсің, орындайсың."],
    ]));
    root.querySelector("[data-ex]").addEventListener("click", () => {
      const v = h.readForm(root), o = {}; let had = 0;
      PL.forEach(([k, , ph]) => { if (String(v[k] || "").trim()) had++; else o[k] = ph; });
      h.fillForm(root, o);
      root.querySelector("[data-m]").textContent = had === PL.length ? "Барлық өріс толы: мысал ештеңені өзгертпеді." : had ? "Мысал тек бос өрістерге жазылды." : "Мысал толтырылды. Енді әр тармақты өз ережеңе ауыстыр.";
      draw();
    });
    let text = "";
    // «жақсырақ», «сезімге», «азырақ» та бұлыңғыр; «2 ATR-дан көп», «30-дан аз» - нақты: саны бар салыстыру
    const vg = (s) => { const w = String(s || "").toLowerCase().replace(/\d[^,.;\n]{0,20}?[дтн][ае]н\s+(?:аз|көп)(?!\p{L})/gu, "0").match(/\p{L}+/gu) || []; return vague.filter((x) => w.some((y) => y === x || y === `${x}ырақ` || y === `${x}ірек` || (x.length > 4 && y.startsWith(x)))); };
    const draw = () => {
      const v = h.readForm(root), rk = strict(v.rk), dl = strict(v.dl), filled = PL.filter(([k]) => String(v[k] || "").trim()).length;
      const bad = [...new Set([].concat(vg(v.set), vg(v.stp), vg(v.tgt)))], digits = /\d/.test(String(v.stp || "")) || /atr|шұңқыр|шың|деңгей|қолдау|кедергі/i.test(String(v.stp || ""));
      const res = [
        ["Барлық 8 тармақ толтырылды", filled === PL.length, "Бос тармақ - шешімді сезім қабылдайтын жер."],
        ["Тәуекел 0,1-2%", rk >= 0.1 && rk <= 2, "Бір мәміледегі тәуекелді 0,1 мен 2 арасындағы санмен жаз: жиі қолданылатыны - 1%."],
        ["Күндік шек: 1-5 шығын", dl >= 1 && dl <= 5 && dl === Math.floor(dl), "Бүтін сан жаз. Мысалы: 2 шығыннан кейін тоқтаймын."],
        ["Кіру сигналы толық жазылған, стоп нақты (сан не деңгей)", digits && h.words(v.set) >= 3, digits ? "Кіру сигналын толық жаз: баға не істегенде кіресің?" : "Стопты қайда қоятыныңды өлшенетін түрде жаз."],
        ["Бұлыңғыр сөз жоқ", !bad.length && !!`${v.set}${v.stp}${v.tgt}`.trim(), bad.length ? `Ауыстыр: ${bad.join(", ")}. Ереже басқа адам орындай алатындай нақты болсын.` : "Кіру, стоп және мақсат ережесін жазсаң, бұлыңғыр сөзі тексеріледі."],
      ], good = res.filter((x) => x[1]).length;
      root.querySelector("[data-s]").innerHTML = !filled ? "Жоспар әлі бос. Мысалды толтырып көр не бірден өз ережеңді жаз." : `Белгілер: <b>${good} / ${res.length}</b>. ` + (good === res.length ? "Бұл жоспарды журналдан тексеруге болады: әр ереженің сақталғаны көрінеді." : "✗ тұрған тармақтарды нақтыла: қазір оларды әркім әр түрлі түсінеді.");
      root.querySelector("[data-r]").innerHTML = filled ? checks(h, res) : "";
      const lines = PL.filter(([k]) => String(v[k] || "").trim()).map(([k, t]) => [t.replace(/, %$/, ""), String(v[k]).trim().replace(k === "rk" ? /\s*%$/ : /$^/, "") + (k === "rk" ? "%" : "")]);
      root.querySelector("[data-o]").innerHTML = `<h3>Сауда жоспары</h3>` + (lines.length ? `<dl>${lines.map(([k, x]) => `<dt>${h.esc(k)}</dt><dd>${h.esc(x)}</dd>`).join("")}</dl>` : "<p>Жоспар осында құрастырылады.</p>")
        + `<p class="mk-note">Ойынға арналған жоспар. Бұл - білім беру, қаржылық кеңес емес.</p>`;
      text = "Сауда жоспары (ойын)\n" + lines.map(([k, x]) => `${k}: ${x}`).join("\n");
      h.put("plan", Object.assign({}, v, { ok: good === res.length }));
      tried({ v, vg, all: good === res.length });
    };
    live(root, draw);
    h.copyBtn(root.querySelector("[data-copy]"), () => text);
    root.querySelector("[data-print]").addEventListener("click", () => h.printOnly(root.querySelector("[data-o]")));
  };

  // ================================================================ 15. Нарық ойыны
  T.game = (root, h) => {
    const MS = h.DATA.missions || [], CFG = h.DATA.game || {};
    if (!MS.length) { root.innerHTML = '<p class="mk-nojs">Ойынның дерегі жоқ.</p>'; return; }
    const old = obj(h.get("game", null)), passed = {}, bag = {};
    MS.forEach((m) => { if (obj(old.passed)[m.id]) passed[m.id] = true; });
    root.innerHTML = `<div class="tr-game">
      <div class="tr-ms" role="group" aria-label="Миссиялар">${MS.map((m, k) => `<button type="button" class="tr-mb" data-m="${k}" aria-pressed="false"><b>${k + 1}. ${h.esc(m.kk)}</b><small>${h.esc(m.rule)}</small><span class="tr-pass" data-pass="${m.id}"></span></button>`).join("")}</div>
      <div class="tr-hud" aria-live="polite" data-hud></div>
      <div data-g></div>
      <div class="tr-ctl">
        <div class="mk-row">${nf(h, "q", "Көлем, дана", 100)}${nf(h, "sl", "Стоп-лосс бағасы, ₸", "")}${nf(h, "tp", "Мақсат (тейк-профит) бағасы, ₸", "")}${nf(h, "rk", "Тәуекел, %", 1, 1)}</div>
        <p class="mk-note" data-risk></p>
        <div class="mk-row tr-btns"><button type="button" class="btn secondary" data-a="size">Көлемді тәуекелден есепте</button>
        <button type="button" class="btn gold" data-a="long">Сатып алу (лонг)</button><button type="button" class="btn gold" data-a="short">Сату (шорт)</button>
        <button type="button" class="btn secondary" data-a="close">Позицияны жабу</button></div>
        <div class="mk-row tr-btns"><button type="button" class="btn secondary" data-a="next">Келесі шам</button><button type="button" class="btn secondary" data-a="next5">+5 шам</button>
        <button type="button" class="btn secondary" data-a="end">Сессияны аяқтау</button><button type="button" class="btn secondary" data-a="reset">Қайта бастау</button></div>
        <p class="tr-msg" data-msg role="status"></p></div>
      <div class="mk-out" data-res tabindex="-1" hidden></div>
      <details class="tr-log"><summary>Мәмілелер журналы</summary><div class="mk-tw" tabindex="0" role="region" aria-label="Журнал"><table class="mk-tab"><caption class="sr-only">Мәмілелер</caption>
        <thead><tr><th scope="col">#</th><th scope="col">Бағыт</th><th scope="col">Дана</th><th scope="col">Кіру</th><th scope="col">Шығу</th><th scope="col">Себеп</th><th scope="col">Нәтиже</th><th scope="col">R</th></tr></thead><tbody data-log></tbody></table></div></details>
      <p class="mk-note">Баға - жасанды (компьютерлік модель), ақша - ойын ақшасы ${tg(h, CFG.cash || 1000000)}, иін жоқ. Комиссия әр жаққа ${pct(CFG.fee == null ? 0.001 : CFG.fee, 2)}, спред ${pct(CFG.spread == null ? 0.0005 : CFG.spread, 2)}.
      Стоп пен мақсат шамның ішінде тексеріледі; екеуі бір шамда тисе, алдымен стоп есептеледі. Бұл - білім беру, қаржылық кеңес емес.</p></div>`;
    const tried = h.tries(root, "game", [
      ["Бірде-бір жаңа шам ашпай, шотыңды кеміт.", (g) => g.trades.some((t) => t.bars === 0 && t.pnl < 0), "Баға қозғалған жоқ, бірақ екі комиссия мен спред төленді: әр мәміле осындай минустан басталады."],
      ["Стопы бар, тәуекелі шоттың 0,8% мен 1% аралығына түсетін позиция аш.", (g) => [g.pos].concat(g.trades).some((t) => t && t.riskPct >= 0.008 && t.riskPct <= 0.01 + 1e-9), "Алдымен стоп, сосын көлем: тәртіп осындай болса, шығынның шегін нарық емес, өзің белгілейсің."],
      ["Шорт ашып, оны пайдамен жап.", (g) => g.trades.some((t) => t.side === "short" && t.pnl > 0), "Шорт баға түскенде ұтады. Бірақ бағаның өсуіне шек жоқ, сондықтан стопсыз шорттың шығыны бүкіл шоттан да асып кетуі мүмкін."],
    ]);
    let mi = clamp(Math.floor(num(old.mi, 0)), 0, MS.length - 1), g;
    const $ = (s) => root.querySelector(s), msg = (t) => { $("[data-msg]").textContent = t || ""; };
    const WHY = { stop: "стоп", gap: "стоп (гэп)", take: "мақсат", hand: "қолмен", end: "сессия соңы" };
    const val = (name) => { const f = $(`[name=${name}]`), t = f.value.trim(), x = strict(t, name !== "rk"), bad = t !== "" && !(x > 0); if (bad) f.setAttribute("aria-invalid", "true"); else f.removeAttribute("aria-invalid"); return { x: bad || t === "" ? 0 : x, bad }; };
    const paintMissions = () => root.querySelectorAll(".tr-mb").forEach((b, k) => { b.setAttribute("aria-pressed", String(k === mi)); b.classList.toggle("is-on", k === mi); const id = MS[k].id; b.querySelector("[data-pass]").textContent = passed[id] ? "✓ орындалды" : ""; b.classList.toggle("is-done", !!passed[id]); });
    // Аяқталмаған сессия сақталады: бетті жаңартсаң, сол шамнан жалғасады
    const snap = () => ({ m: g.m.id, i: g.i, cash: g.cash, peak: g.peak, dd: g.dd, pos: g.pos, trades: g.trades }), going = () => !g.done && (g.i > HIST - 1 || !!g.pos || g.trades.length > 0);
    const keep = () => h.put("game", Object.assign({}, obj(h.get("game", null)), { mi, passed, cur: snap() }));
    const resume = (c) => {
      const fin = (o, ks) => ks.every((k) => Number.isFinite(o[k])), opt = (o, ks) => ks.every((k) => o[k] == null || Number.isFinite(o[k])), way = (o) => o.side === "long" || o.side === "short";
      if (!c || c.m !== MS[mi].id || !Array.isArray(c.trades) || !fin(c, ["cash", "peak", "dd"]) || !Number.isInteger(c.i) || c.i < HIST - 1 || c.i >= g.bars.length - 1) return false;
      if (!c.trades.every((t) => t && way(t) && fin(t, ["qty", "entry", "exit", "pnl", "bars"]) && opt(t, ["stop", "take", "riskPct", "R"]))) return false;
      if (c.pos && !(way(c.pos) && fin(c.pos, ["qty", "ex", "px", "eq", "fee"]) && opt(c.pos, ["stop", "take", "risk", "riskPct"]) && Number.isInteger(c.pos.at) && c.pos.at >= 0 && c.pos.at <= c.i)) return false;
      Object.assign(g, { i: c.i, cash: c.cash, peak: c.peak, dd: c.dd, pos: c.pos || null, trades: c.trades });
      return going();
    };
    const start = (cur) => {
      g = newGame(MS[mi], CFG); $("[data-res]").hidden = true;
      $("[name=sl]").value = ""; $("[name=tp]").value = "";
      msg(resume(cur) ? "Аяқталмаған сессияң осы жерден жалғасады." : "Алдымен стоп бағасын жаз, сосын көлемді тәуекелден есепте.");
      paintMissions(); draw();
    };
    const farAway = (y) => y > 0 && (y > last(g) * 5 || y < last(g) / 5);   // артық не кем жазылған цифр
    const planned = () => {
      if (g.pos) return g.pos.risk == null ? "Ашық позицияда стоп жоқ: шығынның шегі белгісіз." : `Ашық позицияның тәуекелі (комиссиямен): ${tg(h, g.pos.risk)} = шоттың ${pct(g.pos.riskPct, 2)}-ы`;
      const q = Math.floor(val("q").x), S = val("sl"), px = last(g), eq = equity(g);
      if (val("tp").bad) return "Мақсат бағасы түсініксіз: сан жаз не өрісті бос қалдыр.";
      if (S.bad) return "Стоп-лосс бағасы түсініксіз: сан жаз не өрісті бос қалдыр.";
      if (!S.x) return "Стоп жазылмаған: шығынның шегі белгісіз. Стоп-лосс бағасын жаз.";
      if (S.x === px) return "Стоп қазіргі бағаға тең: оны бағадан алшақтат.";
      if (!(q > 0)) return "Көлемді бүтін санмен жаз не тәуекелден есептет.";
      if (farAway(S.x)) return "Стоп бағадан тым алыс: санды тексер.";
      const ex = entryPx(g, S.x), rr = q * (Math.abs(ex - S.x) + 2 * g.fee * ex), r = rr / eq;
      return `Жоспарлы тәуекел (${S.x < px ? "лонг" : "шорт"}, комиссиямен): ${tg(h, rr)} = шоттың ${pct(r, 2)}-ы` + (r > 0.02 ? " · 2%-дан жоғары!" : r > 0.01 + 1e-9 ? " · 1%-дан жоғары" : " ✓") + (q * ex * (1 + g.fee) > eq ? " · Бірақ позицияның құны шоттан асады: иін жоқ." : "");
    };
    const draw = () => {
      const vis = g.bars.slice(Math.max(0, g.i - 59), g.i + 1), off = Math.max(0, g.i - 59), p = g.pos, eq = equity(g), sl = val("sl"), tp = val("tp");
      const lines = p ? [{ y: p.px, c: "tr-ent", t: "кіру" }, { y: p.stop || 0, c: "tr-sup", t: "стоп" }, { y: p.take || 0, c: "tr-res", t: "мақсат" }] : [{ y: sl.x, c: "tr-sup", t: "стоп" }, { y: tp.x, c: "tr-res", t: "мақсат" }];
      const marks = p && p.at >= off ? [{ i: p.at - off, y: p.side === "long" ? g.bars[p.at].l : g.bars[p.at].h, c: p.side === "long" ? "tr-buy" : "tr-sell" }] : [];
      $("[name=sl]").placeholder = `мысалы, ${Math.round(last(g) * 0.97)}`;
      $("[data-g]").innerHTML = chart(vis, { lines, marks, w: wide($("[data-g]")), h: 280, label: `SIM-1 графигі, соңғы баға ${p2(last(g))}` });
      const left = g.bars.length - 1 - g.i, upl = p ? eq - p.eq : 0;
      setT($("[data-hud]"), `<span>Миссия: <b>${h.esc(g.m.kk)}</b></span><span>Баға: <b>${p2(last(g))}</b></span><span>Шот: <b>${tg(h, eq)}</b> (${ps(eq / g.start - 1, 2)})</span><span>Позиция: <b>${p ? `${p.side === "long" ? "лонг" : "шорт"} ${nf0(p.qty, 0)} дана, ${tgs(h, upl)}` : "жоқ"}</b></span><span>Құлдырау: <b>${pct(g.dd, 1)}</b></span><span>Мәміле: <b>${g.trades.length}</b></span><span>Қалған шам: <b>${left}</b></span>`, true);
      setT($("[data-risk]"), g.done ? "" : planned());
      $("[data-log]").innerHTML = g.trades.map((t, k) => `<tr><td>${k + 1}</td><td>${t.side === "long" ? "лонг" : "шорт"}</td><td>${nf0(t.qty, 0)}</td><td>${p2(t.entry)}</td><td>${p2(t.exit)}</td><td>${WHY[t.why] || h.esc(t.why)}</td><td class="${t.pnl >= 0 ? "tr-pos" : "tr-neg"}">${tgs(h, t.pnl)}</td><td>${t.R == null ? "стопсыз" : sg(t.R, 2)}</td></tr>`).join("") || `<tr><td colspan="8">Әзірге мәміле жоқ.</td></tr>`;
      root.querySelectorAll("[data-a=long],[data-a=short],[data-a=size]").forEach((b) => { b.disabled = g.done || !!g.pos; });
      root.querySelectorAll("[data-a=close]").forEach((b) => { b.disabled = g.done || !g.pos; });
      root.querySelectorAll("[data-a=next],[data-a=next5],[data-a=end]").forEach((b) => { b.disabled = g.done; });
      if (g.done) result();
      tried(g);
    };
    const result = () => {
      const C = missionCheck(g.m.id, g), eq = equity(g), bh = buyHold(g), RT = randomTraders(g, 400, 53), below = RT.filter((x) => x < eq).length / RT.length;
      const wins = g.trades.filter((t) => t.pnl > 0).length, rest = g.bars.length - 1 - g.i;
      if (C.ok && !passed[g.m.id]) passed[g.m.id] = true;
      const box = $("[data-res]"); box.hidden = false;
      box.innerHTML = `<p class="mk-big">${C.ok ? "Миссия орындалды ✓" : "Миссия орындалмады"}: ${h.esc(g.m.kk)}</p><ul class="mk-res">${checks(h, [[C.msg, C.ok, g.m.rule]])}</ul>
        <ol class="mk-tips"><li>Нәтиже: ${tg(h, eq)} (${ps(eq / g.start - 1, 2)}), мәміле ${g.trades.length}, ұтысты ${wins}</li>
        <li>Жай ұстау (графиктің басында сатып алып, ең соңында сату): ${tg(h, bh)} (${ps(bh / g.start - 1, 2)})</li>
        <li>Осы графиктегі 400 кездейсоқ ойыншының ${pct(below, 0)}-ынан нәтижең жоғары</li><li>Ең терең құлдырау: ${pct(g.dd, 1)}</li>${rest > 0 ? `<li>Сессияны ${rest} шам қалғанда аяқтадың, ал жай ұстау мен кездейсоқ ойыншылар графиктің соңына дейін саналды: салыстыру толық тең емес</li>` : ""}</ol>
        <p class="mk-note">Бір сессия ештеңені дәлелдемейді: кездейсоқтық тым үлкен. Ойындағы нәтиже нақты нарықтағы нәтижені болжамайды. Мәмілелерді 16-сабақтағы журналда талда.</p>`;
      paintMissions();
      h.put("game", { mi, passed, last: { m: g.m.id, eq: Math.round(eq), dd: +g.dd.toFixed(4), trades: g.trades.map((t) => ({ side: t.side, pnl: t.pnl, R: t.R, riskPct: t.riskPct == null ? null : +t.riskPct.toFixed(4) })) } });
    };
    root.addEventListener("click", (e) => {
      const mb = e.target.closest("[data-m]");
      if (mb) {   // миссия ауысса, аяқталмаған сессия күте тұрады; ашық миссияны қайта басу ойынды өшірмейді
        const to = +mb.dataset.m;
        if (to === mi && going()) { msg("Бұл миссия ашық тұр. Басынан бастау үшін «Қайта бастау» батырмасын бас."); return; }
        bag[mi] = going() ? snap() : null; mi = to; start(bag[mi]); keep(); return;
      }
      const b = e.target.closest("[data-a]"); if (!b || b.disabled) return;
      const a = b.dataset.a, sl = val("sl"), tp = val("tp"), q = Math.floor(val("q").x);
      if (a === "size") {
        if (!sl.x) { msg(sl.bad ? "Стоп-лосс бағасы түсініксіз: сан жаз." : "Алдымен стоп-лосс бағасын жаз."); return; }
        if (farAway(sl.x)) { msg("Стоп бағадан тым алыс: санды тексер."); return; }
        const rk0 = strict($("[name=rk]").value), rk = Number.isNaN(rk0) ? 1 : clamp(rk0, 0.1, 5), k = sizeQty(g, rk, sl.x);
        if (rk !== rk0) $("[name=rk]").value = nf0(rk, 2);
        const lim = rk !== rk0 ? `Тәуекел 0,1 мен 5 аралығында болады: ${nf0(rk, 2)}% алынды. ` : "";
        if (k) $("[name=q]").value = k;
        msg(lim + (k ? `Көлем: ${nf0(k, 0)} дана (${sl.x < last(g) ? "лонг" : "шорт"}). Стопқа дейінгі қашықтық, спред және екі жақтың комиссиясы ескерілді.` : "Бұл стоп пен тәуекелге 1 дана да сыймайды."));
      } else if (a === "long" || a === "short") {
        const er = sl.bad ? "Стоп-лосс бағасы түсініксіз: сан жаз не өрісті бос қалдыр." : tp.bad ? "Мақсат бағасы түсініксіз: сан жаз не өрісті бос қалдыр." : farAway(sl.x) ? "Стоп бағадан тым алыс: санды тексер." : farAway(tp.x) ? "Мақсат бағадан тым алыс: санды тексер." : openPos(g, a, q, sl.x, tp.x);
        msg(er || `${a === "long" ? "Лонг" : "Шорт"} ашылды: ${nf0(q, 0)} дана, ${p2(g.pos.ex)} бағасымен.`);
      } else if (a === "close") { const t = closePos(g, last(g), "hand"); if (t) msg(`Жабылды: ${tgs(h, t.pnl)}.`); }
      else if (a === "next" || a === "next5") {
        let t = null; for (let k = 0; k < (a === "next5" ? 5 : 1) && !g.done && !t; k++) t = step(g);
        msg((t ? `${t.why === "take" ? "Мақсатқа" : "Стопқа"} тиді: ${tgs(h, t.pnl)}. ` : "") + (g.done ? "Сессия аяқталды: нәтижесі төменде." : ""));
      } else if (a === "end") { finish(g); msg("Сессия аяқталды: нәтижесі төменде."); }
      else if (a === "reset") { start(); keep(); return; }
      draw();
      if (!g.done) keep();
      // Басылған батырма өшсе, пернетақтаның фокусы жоғалмасын
      if (b.disabled) (g.done ? $("[data-res]") : a === "close" || !g.pos ? $("[data-a=long]") : $("[data-a=next]")).focus({ preventScroll: !g.done });
    });
    root.querySelector(".tr-ctl").addEventListener("input", () => { if (!g.done) draw(); });
    start(old.cur);
  };

  // ================================================================ 16. Журналдың талдауы
  T.review = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div>${h.field("r", "Мәмілелердің нәтижесі R-мен (бос орын не нүктелі үтір арқылы)", "2 -1 -1 1,5 -1 2,4 -1", "area")}
      <p class="mk-f mk-f-b"><button type="button" class="btn secondary" data-ex>Мысалды толтыру (Әлияның 12 мәмілесі)</button> <button type="button" class="btn secondary" data-load>Ойыннан соңғы сессияны жүктеу</button> <button type="button" class="btn secondary" data-undo hidden>Алдыңғы жазбамды қайтару</button></p><p class="mk-note" data-m role="status"></p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-s></p><p data-n></p><ol class="mk-tips" data-st></ol><ul class="mk-res" data-r></ul></div></div>`;
    saved(root, h, "review");
    const tried = calm(root, h.tries(root, "review", [
      ["Мәмілелердің 40%-ынан азын ұтып, күтімі оң болатын кемінде 5 мәміле жаз.", (x) => x.n >= 5 && x.win < 0.4 && x.exp > 1e-9, "Ұту үлесі төмен болса да, журнал пайдада: сирек, бірақ үлкен ұтыс шағын шығындарды жауып тұр."],
      ["Барлығы пайдада аяқталатын, бірақ жолында 5R-дан терең құлдырайтын журнал жаз.", (x) => x.sum > 1e-9 && x.dd > 5, "Соңғы сан жолды жасырады: мұндай құлдырауда көп адам ережесін дәл бұрылар алдында тастап кетер еді."],
      ["30-дан аз мәмілемен кездейсоқтық белгісін ✓ қыл.", (x) => x.n > 0 && x.n < 30 && x.exp > 0 && x.z <= 0.05, "Қысқа журналда сәттілік те осылай көрінуі мүмкін: шектен өткен бір нәтиже дәлел емес, ережені тағы тексеруге себеп."],
    ]));
    const F = root.querySelector("[name=r]"), U = root.querySelector("[data-undo]"), m = root.querySelector("[data-m]");
    let back = null;
    const put = (t, say) => { if (F.value.trim() && F.value !== t && back === null) back = F.value; F.value = t; U.hidden = back === null; m.textContent = say; draw(); };
    U.addEventListener("click", () => { F.value = back; back = null; U.hidden = true; m.textContent = "Алдыңғы жазбаң қайтарылды."; draw(); F.focus(); });
    root.querySelector("[data-ex]").addEventListener("click", () => put("1,8 -1 -1 2 -1 1,6 -1 -1 1,9 -1 1,7 -1", "Бұл - мысал. Өз мәмілелеріңді осы түрде жаз."));
    root.querySelector("[data-load]").addEventListener("click", () => {
      const L = arr(obj(obj(h.get("game", null)).last).trades).filter((t) => t && (t.R == null || Number.isFinite(t.R)));
      if (!L.length) { m.textContent = "Ойында мәмілесі бар аяқталған сессия жоқ: алдымен Нарық ойынын ойна."; return; }
      const rs = L.map((t) => t.R == null ? null : t.R).filter((x) => x != null);
      if (!rs.length) { m.textContent = "Соңғы сессияның мәмілелері стопсыз болды: оларды R-мен өлшеу мүмкін емес."; return; }
      put(rs.map((x) => String(x).replace(".", ",")).join(" "), rs.length < L.length ? `Стопсыз ашылған мәміле алынбады (${L.length - rs.length}): оны R-мен өлшеу мүмкін емес.` : "Соңғы сессия жүктелді.");
    });
    const f = (x) => `${sg(x, 2)}R`, pz = (z) => pct(z, z < 0.1 ? 1 : 0);   // 5% шегінің қай жағында екені көрінсін
    const draw = () => {
      const v = h.readForm(root), rs = parseR(v.r), J = journal(rs), z = zeroEdgeShare(J.n, J.aw || 1, J.al || 1, J.exp);
      const rest = joinMinus(v.r).replace(R_NUM, " ").match(/[^\s;,.:|/+rRрРxх]+/g) || [], big = rs.some((x) => Math.abs(x) > 50), warn = [];
      if (rest.length) warn.push(`Сан емес бөліктер есепке кірмеді: ${rest.slice(0, 3).map((x) => x.slice(0, 20)).join(", ")}${rest.length > 3 ? " және тағы басқа" : ""}.`);
      if (big) warn.push("Нәтиже 50R-дан асып тұр: теңгемен емес, R-мен (пайда / тәуекел) жаздың ба?");
      if (rs.length >= 500) warn.push("Алғашқы 500 мәміле ғана есептеледі.");
      root.querySelector("[data-s]").innerHTML = J.n ? `Күтім: <b>${f(J.exp)}</b> бір мәмілеге · ${J.n} мәміле` : "Нәтижелерді жаз, мысалды толтыр не ойыннан жүкте.";
      root.querySelector("[data-n]").textContent = warn.concat(!J.n ? [] : Math.abs(J.exp) < 1e-9 ? "Ұтыс пен шығын бірін-бірі өтеді: ереже әзірге ештеңе қосқан жоқ." : J.exp < 0 ? "Журнал бойынша ереже орта есеппен ақша жоғалтты: ережені өзгертпей, көлемді өсіру шығынды ғана үлкейтеді."
        : z > 0.05 ? `Нәтиже оң, бірақ артықшылығы жоқ ойыншылардың ${pz(z)}-ы да осыған жетеді: сәттілік пен шеберлікті бұл журнал әлі ажырата алмайды.`
          : J.n < 30 ? "Нәтиже кездейсоқтыққа сирек ұқсайды, бірақ мәміле аз: ережені өзгертпей, жинай бер." : "Нәтиже кездейсоқтыққа сирек ұқсайды. Енді сол ережені жаңа, бұрын көрмеген деректе тексер.").join(" ");
      root.querySelector("[data-st]").innerHTML = J.n ? lis([`Ұту үлесі: ${pct(J.win, 0)} (орта ұтыс ${J.aw ? f(J.aw) : "жоқ"}, орта шығын ${J.al ? f(-J.al) : "жоқ"})`, `Барлығы: ${f(J.sum)}, ең терең құлдырау: ${nf0(J.dd, 2)}R`,
        `Артықшылығы жоқ ойыншылардың ${z > 0 && z < 0.001 ? "0,1%-ынан азы" : `${pz(z)}-ы`} осындай не жақсы нәтиже көрсетеді (ұтыс пен шығынның мөлшері сол, күтім 0)`]) : "";
      root.querySelector("[data-r]").innerHTML = J.n ? checks(h, [
        ["Кемінде 30 мәміле: алғашқы қорытындының ең төменгі шегі", J.n >= 30, "Үлгі тым аз: кездейсоқтық басым. Ережені ойында тағы тексер."],
        ["Нәтиже кездейсоқтықтан анық жақсы (кездейсоқ ойыншылардың ≤ 5%-ы)", J.exp > 0 && z <= 0.05, "Нәтижені кездейсоқтықпен түсіндіруге болады."],
        ["Құлдырау 10R-дан аспайды", J.dd <= 10, "Тәуекелді азайт не ережені қайта қара."],
      ]) : "";
      h.put("review", Object.assign({}, v, { n: J.n, exp: +J.exp.toFixed(3) }));
      tried({ n: J.n, win: J.win, exp: J.exp, sum: J.sum, dd: J.dd, z });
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
