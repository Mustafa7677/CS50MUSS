/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* «Есептің суреті»: әр нұсқаның өз сандарымен салынатын, қозғалатын және өлшейтін сурет. Дерегін tools/math_taldau/pic.py береді, нұсқаулық: docs/MATH-TALDAU-SURET.md.
   1-2 бөлім: DOM-сыз есептеу (node тесттері осыны шақырады). 3-5 бөлім: негіз (түс, жазықтық, белгі, тұтқа, сырғытпа, өлшем). Одан кейін plane, field, ode, sums, approx түрлері.
   Басқа түрлер бөлек файлда: math-taldau-picb.js, math-taldau-pic3d.js; олар алғаш керек болғанда өзі жүктеледі. */
(function () {
  "use strict";
  const HAS_DOM = typeof window !== "undefined" && typeof document !== "undefined";
  if (HAS_DOM && window.AO17Pic) return;
  const M = () => (HAS_DOM ? window.CS50KZ_MATH : require("./math-course.js"));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ok = Number.isFinite;

  /* =====================================================================
   *  1. Сандар мен өрнектер
   * ===================================================================== */
  /** Қазақша жазылған сан: ондық үтір, «−»; nd таңбадан артық емес, соңындағы нөлдер түсіп қалады. */
  function fmt(v, nd) {
    if (!ok(v)) return v === Infinity ? "∞" : v === -Infinity ? "−∞" : "мәні жоқ";
    nd = nd == null ? 3 : nd;
    if (v !== 0 && Math.abs(v) >= 1e7) { const e = Math.floor(Math.log10(Math.abs(v))); return fmt(v / Math.pow(10, e), 2) + " · 10^" + e; }
    let s = v.toFixed(nd);
    if (nd) s = s.replace(/\.?0+$/, "");
    return s === "-0" ? "0" : s.replace("-", "−").replace(".", ",");
  }
  /** Таңба саны тұрақты сан: өлшеп жатқанда цифрлар секірмейді. */
  const fix = (v, nd) => (ok(v) ? (Math.abs(v) < .5 * Math.pow(10, -nd) ? 0 : v).toFixed(nd).replace("-", "−").replace(".", ",") : "мәні жоқ");
  /** Осьтің бөлігі: 1, 2, 5 · 10^k. */
  function niceStep(range, count) {
    const raw = range / Math.max(1, count), p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p;
    return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
  }
  /** Өрнек жолы -> функция: fn("x^2+a", ["x", "a"])(2, 3). Сан берілсе - тұрақты функция. */
  function fn(src, vars) {
    vars = vars || ["x"];
    if (typeof src === "number") return () => src;
    if (Array.isArray(src)) {   // бөлікті функция: [["x^2", "x<1"], ["2-x", ""]]
      const p = src.map(([e, c]) => [fn(e, vars), c ? fn("?" + c, vars) : null]);
      return (...a) => { for (const [f, c] of p) if (!c || c(...a)) return f(...a); return NaN; };
    }
    const cmp = src[0] === "?";
    if (cmp) src = src.slice(1);
    const f = M().compileSrc(String(src), { vars, long: true, allowInf: true, cmp }), e = {}, [a, b, c, d] = vars;
    if (!vars.length) return () => f(e);
    if (vars.length === 1) return (p) => { e[a] = p; return f(e); };
    if (vars.length === 2) return (p, q) => { e[a] = p; e[b] = q; return f(e); };
    if (vars.length === 3) return (p, q, r) => { e[a] = p; e[b] = q; e[c] = r; return f(e); };
    return (p, q, r, s) => { e[a] = p; e[b] = q; e[c] = r; e[d] = s; return f(e); };
  }
  /** Сан не «pi/3» сияқты тұрақты жол -> сан. */
  const num = (s) => (typeof s === "number" ? s : s == null ? NaN : fn(s, [])());

  /* =====================================================================
   *  2. Геометрия: қисықты үлгілеу, деңгей сызығы
   * ===================================================================== */
  /** y = f(x), a <= x <= b. X, Y: пиксельге көшіру. Қайтарады: үзіксіз бөліктер [[x0, y0, x1, y1, …], …] (дүниелік координаталар).
      Үзіліс, вертикаль асимптота және анықталу облысының шеті бөлу арқылы табылады, сондықтан жалған тік сызық шықпайды. */
  function sample(f, a, b, X, Y, H) {
    const out = [], lo = -.5 * H, hi = 1.5 * H, side = (y) => { const p = Y(y); return p < lo ? -1 : p > hi ? 1 : 0; };
    let cur = [];
    const flush = () => { if (cur.length > 3) out.push(cur); cur = []; };
    const far = (y) => (Y(y) < lo ? Y.inv(lo * 3 - H) : Y(y) > hi ? Y.inv(hi * 3) : y);
    const push = (x, y) => { cur.push(x, far(y)); };
    const edge = (x0, x1, on) => {   // анықталу облысының шеті: x0 жағында мәні бар (on) не жоқ
      for (let i = 0; i < 44; i++) { const m = (x0 + x1) / 2; if (ok(f(m)) === on) x0 = m; else x1 = m; }
      return on ? x0 : x1;
    };
    const go = (x0, y0, x1, y1, d) => {
      const s0 = side(y0), s1 = side(y1);
      if (s0 && s0 === s1 && d > 2) { push(x1, y1); return; }
      const xm = (x0 + x1) / 2, ym = f(xm), dy = Math.abs(Y(y1) - Y(y0));
      if (!ok(ym)) { if (d < 12) { gap(x0, y0, xm, ym, d + 1); gap(xm, ym, x1, y1, d + 1); } else { flush(); push(x1, y1); } return; }
      if (s0 * s1 < 0 && d > 11 || d > 15) { if (dy > 6) flush(); push(x1, y1); return; }
      if (d < 1 || Math.abs(Y(ym) - (Y(y0) + Y(y1)) / 2) > .3 || dy > 18) { go(x0, y0, xm, ym, d + 1); go(xm, ym, x1, y1, d + 1); return; }
      push(x1, y1);
    };
    const gap = (x0, y0, x1, y1, d) => {
      const p = ok(y0), q = ok(y1);
      if (p && q) return go(x0, y0, x1, y1, d);
      if (p) { const e = edge(x0, x1, true); if (e > x0) go(x0, y0, e, f(e), d); flush(); }
      else if (q) { const e = edge(x0, x1, false), v = f(e); flush(); if (ok(v) && e < x1) { push(e, v); go(e, v, x1, y1, d); } else push(x1, y1); }
    };
    const N = clamp(Math.ceil(Math.abs(X(b) - X(a)) / 3), 16, 700);
    let x0 = a, y0 = f(a);
    if (!ok(y0)) { const e = a + (b - a) * 1e-9, v = f(e); if (ok(v)) { x0 = e; y0 = v; } }
    if (ok(y0)) push(x0, y0);
    for (let i = 1; i <= N; i++) {
      let x1 = a + (b - a) * i / N, y1 = f(x1);
      if (i === N && !ok(y1)) { const e = b - (b - a) * 1e-9, v = f(e); if (ok(v)) { x1 = e; y1 = v; } }
      gap(x0, y0, x1, y1, 0);
      x0 = x1; y0 = y1;
    }
    flush();
    return out;
  }
  /** Параметрлік қисық: нүктелер иілген жерде жиірек. p(t) -> [x, y]. */
  function sampleParam(p, a, b, X, Y, n0) {
    const out = [], N = n0 || 160;
    let cur = [], q0 = p(a), t0 = a;
    const good = (q) => ok(q[0]) && ok(q[1]), flush = () => { if (cur.length > 3) out.push(cur); cur = []; };
    const go = (t0, q0, t1, q1, d) => {
      const tm = (t0 + t1) / 2, m = p(tm);
      if (!good(m)) { flush(); cur.push(q1[0], q1[1]); return; }
      const ax = X(q0[0]), ay = Y(q0[1]), bx = X(q1[0]), by = Y(q1[1]), dev = Math.hypot(X(m[0]) - (ax + bx) / 2, Y(m[1]) - (ay + by) / 2);
      if (d < 9 && (dev > .3 || Math.hypot(bx - ax, by - ay) > 24)) { go(t0, q0, tm, m, d + 1); go(tm, m, t1, q1, d + 1); return; }
      if (d >= 9 && dev > 40) flush();
      cur.push(q1[0], q1[1]);
    };
    if (good(q0)) cur.push(q0[0], q0[1]);
    for (let i = 1; i <= N; i++) {
      const t1 = a + (b - a) * i / N, q1 = p(t1);
      if (good(q0) && good(q1)) go(t0, q0, t1, q1, 0); else { flush(); if (good(q1)) cur.push(q1[0], q1[1]); }
      t0 = t1; q0 = q1;
    }
    flush();
    return out;
  }
  /** Торша ішіндегі қос нүкте: градиент нөл, F де нөл (Ньютон). Жоқ болса null. */
  function node(F, L, x, y, dx, dy, scale) {
    const cx = x, cy = y, h = dx * .05, k = dy * .05;
    for (let i = 0; i < 8; i++) {
      const o = F(x, y), a = F(x + h, y), b = F(x - h, y), c = F(x, y + k), d = F(x, y - k), e = F(x + h, y + k), gx = (a - b) / 2 / h, gy = (c - d) / 2 / k, A = (a + b - 2 * o) / h / h, C = (c + d - 2 * o) / k / k, B = (e - a - c + o) / h / k, D = A * C - B * B;
      if (!ok(D) || Math.abs(D) < 1e-300) return null;
      const u = (C * gx - B * gy) / D, w = (A * gy - B * gx) / D;
      x -= u; y -= w;
      if (Math.abs(x - cx) > dx || Math.abs(y - cy) > dy) return null;
      if (Math.abs(u) < 1e-9 * dx && Math.abs(w) < 1e-9 * dy) break;
    }
    return Math.abs(F(x, y) - L) < .02 * scale ? [x, y, 0] : null;
  }
  /** F(x, y) = 0 сызықтары (marching squares): [[x, y, …], …]. win = [x0, x1, y0, y1]. */
  function contour(F, win, nx, ny, level) {
    const [x0, x1, y0, y1] = win, L = level || 0, dx = (x1 - x0) / nx, dy = (y1 - y0) / ny, v = new Float64Array((nx + 1) * (ny + 1)), at = (i, j) => v[j * (nx + 1) + i];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const w = F(x0 + i * dx, y0 + j * dy) - L; v[j * (nx + 1) + i] = w === 0 ? 1e-300 : w; }
    const pts = new Map(), next = new Map(), key = (h, i, j) => (h ? 1 : 0) + 2 * (j * (nx + 2) + i);
    const cut = (h, i, j) => {   // торша қабырғасындағы нүкте: екі рет дәлденеді
      const k = key(h, i, j);
      if (!pts.has(k)) {
        const ax = x0 + i * dx, ay = y0 + j * dy, bx = h ? ax + dx : ax, by = h ? ay : ay + dy, b = h ? at(i + 1, j) : at(i, j + 1);
        let lo = 0, hi = 1, fa = at(i, j), fb = b, t = .5;
        for (let q = 0; q < 6; q++) { t = lo + (hi - lo) * clamp(fa / (fa - fb), .05, .95); const w = F(ax + (bx - ax) * t, ay + (by - ay) * t) - L; if (!ok(w)) break; if (Math.sign(w) === Math.sign(fa)) { lo = t; fa = w; } else { hi = t; fb = w; } }
        pts.set(k, [ax + (bx - ax) * t, ay + (by - ay) * t, Math.abs(fa) + Math.abs(fb)]);
      }
      return k;
    };
    const link = (a, b) => { if (!next.has(a)) next.set(a, []); if (!next.has(b)) next.set(b, []); next.get(a).push(b); next.get(b).push(a); };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
      if (!ok(a) || !ok(b) || !ok(c) || !ok(d)) continue;
      const s = (a > 0 ? 1 : 0) | (b > 0 ? 2 : 0) | (c > 0 ? 4 : 0) | (d > 0 ? 8 : 0);
      if (s === 0 || s === 15) continue;
      const e = [];
      if (a > 0 !== b > 0) e.push(cut(true, i, j));
      if (b > 0 !== c > 0) e.push(cut(false, i + 1, j));
      if (d > 0 !== c > 0) e.push(cut(true, i, j + 1));
      if (a > 0 !== d > 0) e.push(cut(false, i, j));
      if (e.length === 2) link(e[0], e[1]);
      else if (e.length === 4) {
        const q = node(F, L, x0 + (i + .5) * dx, y0 + (j + .5) * dy, dx, dy, Math.max(Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d)));
        if (q) { [[e[0], e[2]], [e[1], e[3]]].forEach(([u, w], g) => { const k = -1 - g - 2 * (j * nx + i); pts.set(k, q); link(u, k); link(k, w); }); continue; }   // қисық өзін қиып өтетін нүкте
        const m = F(x0 + (i + .5) * dx, y0 + (j + .5) * dy) - L > 0; if (m === a > 0) { link(e[0], e[1]); link(e[2], e[3]); } else { link(e[0], e[3]); link(e[1], e[2]); } }
    }
    const used = new Set(), out = [];
    const walk = (s) => {
      const line = [], go = (k) => { for (let c = k; c != null;) { used.add(c); const p = pts.get(c); line.push(p[0], p[1]); const n = next.get(c).find((q) => !used.has(q)); if (n == null) { if (line.length > 4 && next.get(c).includes(s) && c !== s) { const q = pts.get(s); line.push(q[0], q[1]); } break; } c = n; } };
      go(s);
      return line;
    };
    for (const [k, n] of next) if (n.length === 1 && !used.has(k)) out.push(walk(k));   // алдымен ашық сызықтар
    for (const k of next.keys()) if (!used.has(k)) out.push(walk(k));
    return out.filter((l) => l.length > 3);
  }
  /** g(x, y) >= 0 облысының тұйық контурлары (терезе сыртында «жоқ» деп саналады). */
  function loops(g, w, nx, ny) { const ex = (w[1] - w[0]) * 1e-9, ey = (w[3] - w[2]) * 1e-9, dx = (w[1] - w[0]) / nx, dy = (w[3] - w[2]) / ny; return contour((x, y) => (x < w[0] - ex || x > w[1] + ex || y < w[2] - ey || y > w[3] + ey ? -1e-3 : g(x, y)), [w[0] - dx, w[1] + dx, w[2] - dy, w[3] + dy], nx + 2, ny + 2); }
  /** Сынықтың test орындалатын бөліктері; қиылған жері бөліп дәлденеді. */
  function split(l, test) {
    const out = []; let cur = [], on = test(l[0], l[1]);
    if (on) cur.push(l[0], l[1]);
    for (let i = 2; i < l.length; i += 2) {
      const now = test(l[i], l[i + 1]);
      if (now !== on) { let a = [l[i - 2], l[i - 1]], b = [l[i], l[i + 1]]; for (let j = 0; j < 30; j++) { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (test(m[0], m[1]) === on) a = m; else b = m; } cur.push(a[0], a[1]); if (on) { out.push(cur); cur = []; } else cur = [a[0], a[1]]; }
      if (now) cur.push(l[i], l[i + 1]);
      on = now;
    }
    if (cur.length > 2) out.push(cur);
    return out.filter((p) => p.length > 3);
  }
  /** Облыстың белгі қоятын ортасы: шекарадан ең алыс тор нүктесі. */
  function middle(G, w) {
    let best = null, m = 0;
    const N = 36, hx = (w[1] - w[0]) / N, hy = (w[3] - w[2]) / N;
    for (let i = 5; i <= N - 5; i++) for (let j = 5; j <= N - 5; j++) { const x = w[0] + i * hx, y = w[2] + j * hy; let d = Math.min(i - 4, N - 4 - i, j - 4, N - 4 - j) * .5; for (const g of G) { const v = g(x, y); if (!(v > 0)) { d = -1; break; } const s = Math.hypot(g(x + hx, y) - v, g(x, y + hy) - v) || 1; d = Math.min(d, v / s); } if (d > m) { m = d; best = [x, y]; } }
    return best;
  }
  /** Интегралдың дәл дерлік мәні (tanh-sinh): шеттегі ерекшелік пен шексіз шек те жарайды. */
  function quad(f, a, b) {
    if (a === b) return 0;
    if (a > b) return -quad(f, b, a);
    if (a === -Infinity && b === Infinity) return quad(f, a, 0) + quad(f, 0, b);
    if (b === Infinity) return quad((u) => f(a + u / (1 - u)) / ((1 - u) * (1 - u)), 0, 1);
    if (a === -Infinity) return quad((u) => f(b - u / (1 - u)) / ((1 - u) * (1 - u)), 0, 1);
    const c = (b - a) / 2, H = Math.PI / 2, at = (u) => { const s = H * Math.sinh(Math.abs(u)), q = 2 / (1 + Math.exp(2 * s)), w = H * Math.cosh(u) / Math.pow(Math.cosh(s), 2), v = f(u < 0 ? a + c * q : b - c * q); return ok(v) && q > 0 ? v * w : 0; };
    let h = 1, sum = f((a + b) / 2) * H, val = NaN;
    if (!ok(sum)) sum = 0;
    for (let i = 1; i <= 4; i++) sum += at(i) + at(-i);
    for (let lv = 0; lv < 6; lv++) {
      h /= 2;
      for (let i = 1; i * h <= 4.2; i += 2) sum += at(i * h) + at(-i * h);
      const v = sum * h * c;
      if (lv > 1 && Math.abs(v - val) <= 1e-11 * (1 + Math.abs(v))) return v;
      val = v;
    }
    return val;
  }
  /** f таңбасы ауысатын жерлер (a, b) ішінде. */
  function signs(f, a, b, n) {
    const out = [], N = n || 240, w = (b - a) / N;
    let x0 = a + w * 1e-6, y0 = f(x0);
    for (let i = 1; i <= N; i++) {
      const x1 = i === N ? b - w * 1e-6 : a + i * w, y1 = f(x1);
      if (ok(y0) && ok(y1) && y0 * y1 < 0) { let p = x0, q = x1; for (let j = 0; j < 50; j++) { const m = (p + q) / 2, v = f(m); if (v * y0 > 0) p = m; else q = m; } out.push((p + q) / 2); }
      if (y1 !== 0 || !ok(y0)) { x0 = x1; y0 = y1; }
    }
    return out;
  }
  /** |f| интегралы: таңба ауысқан жерде бөлінеді. */
  const quadAbs = (f, a, b) => [a, ...signs(f, a, b), b].reduce((s, x, i, all) => (i ? s + Math.abs(quad(f, all[i - 1], x)) : 0), 0);
  /** Сандық туынды (орталық айырым, Ричардсон түзетуі). */
  function deriv(f, x, h) { h = h || 1e-3 * Math.max(1, Math.abs(x)); const d = (q) => (f(x + q) - f(x - q)) / (2 * q); return (4 * d(h / 2) - d(h)) / 3; }
  /** Көпбұрыштың таңбалы ауданы. */
  function shoe(p) { let s = 0; for (let i = 0, n = p.length; i < n; i += 2) s += p[i] * p[(i + 3) % n] - p[(i + 2) % n] * p[i + 1]; return s / 2; }
  /** Сырғытпаға арналған бүтін n тізімі: 1, 2, 3, … 10, 12, 16, 20, 25, 32, 40, 50, 64, 80, 100 … max. */
  function nSteps(max, min) {
    const out = [];
    for (let d = 1; d <= max; d *= 10) for (const m of d === 1 ? [1, 2, 3, 4, 5, 6, 7, 8, 9] : [10, 12, 16, 20, 25, 32, 40, 50, 64, 80].map((q) => q / 10)) { const v = Math.round(m * d); if (v >= (min || 1) && v <= max && out[out.length - 1] !== v) out.push(v); }
    if (out[out.length - 1] !== max) out.push(max);
    return out;
  }

  /** Сурет түрін тіркеу. def: {mount(box, data, ctx) -> {see(now, seen), measure(), destroy()}, measure(data, n) -> сан, exprs(data) -> [[өрнек, айнымалылар]]}.
      Соңғы екеуі DOM-сыз болуы керек: жинаушы солармен әр суреттің өлшемі дәл жауапқа жинақталатынын node-та тексереді. */
  const KIND = new Map();
  function add(kind, def) { KIND.set(kind, typeof def === "function" ? { mount: def } : def); }
  /** Дерекпен бірге келген суретті тексеру (node): қатенің тізімі, бәрі дұрыс болса - бос. */
  function lint(d) {
    const def = KIND.get(d.k), out = [];
    if (!def) return [`«${d.k}» түрі браузер жағында тіркелмеген`];
    try { (def.exprs ? def.exprs(d) : []).forEach(([s, v]) => { try { fn(s, v); } catch (e) { out.push(`«${JSON.stringify(s)}» өрнегі оқылмады: ${e.message}`); } }); } catch (e) { out.push("exprs: " + e.message); }
    if (!out.length && def.measure && d.ex && ok(d.ex.v)) {
      let m = NaN;
      try { m = def.measure(d, 0); } catch (e) { out.push("өлшеу мүмкін емес: " + e.message); }
      const tol = (d.ex.tol || 2e-3) * Math.max(1, Math.abs(d.ex.v));
      if (!out.length && !(Math.abs(m - d.ex.v) <= tol)) out.push(`суреттен өлшенген мән ${m}, ал дәл жауап ${d.ex.v}`);
    }
    return out;
  }

  const CORE = { fmt, fix, niceStep, fn, num, sample, sampleParam, contour, nSteps, clamp, quad, quadAbs, signs, deriv, shoe, add, lint, kinds: () => [...KIND.keys()], def: (k) => KIND.get(k) };
  if (!HAS_DOM && typeof module !== "undefined" && module.exports) module.exports = CORE;

  /* =====================================================================
   *  3. Негіз: элемент, түс, формула, көріну, тақырып (жарық/қараңғы)
   * ===================================================================== */
  if (HAS_DOM) browser();
  function browser() {
  const h = (tag, cls, attrs, ...kids) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    for (const k in attrs || {}) { const v = attrs[k]; if (v == null || v === false) continue; if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), v); else if (k === "text") e.textContent = v; else e.setAttribute(k, v === true ? "" : v); }
    e.append(...kids.filter((c) => c != null));
    return e;
  };
  const still = () => document.documentElement.classList.contains("reduce-motion") || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const KZ = /[а-яёәіңғүұқөһ]/i;
  /** TeX не «мәтін $формула$ мәтін» жолын элементке салу. */
  function tex(el, s) {
    s = String(s);
    const put = (e, t) => { try { window.katex.render(t, e, { throwOnError: false, strict: "ignore", errorColor: "currentColor", trust: false }); } catch (x) { e.textContent = t; } };
    if (s.indexOf("$") < 0 && !KZ.test(s.replace(/\\text\{[^}]*\}/g, ""))) { put(el, s); return el; }
    el.textContent = "";
    s.split("$").forEach((p, i) => { if (!p) return; if (i % 2) { const q = h("span"); put(q, p); el.append(q); } else el.append(p); });
    return el;
  }
  const ROLE = { main: "--mp-main", two: "--mp-two", three: "--mp-three", four: "--mp-four", ink: "--mp-ink", soft: "--mp-soft", line: "--mp-line", bg: "--mp-bg", ok: "--ok", bad: "--bad", gold: "--gold" };
  /** Түстер CSS айнымалыларынан алынады: color("main", .2) -> rgba(…). */
  function palette(el) {
    const got = {}, probe = h("i", "", { style: "display:none", "aria-hidden": "true" });
    return {
      reset() { for (const k in got) delete got[k]; },
      color(role, a) {
        if (paper && INK[role]) return `rgba(${INK[role].join(",")},${a == null ? 1 : +a.toFixed(3)})`;
        if (!got[role]) {
          if (!ROLE[role]) return role;
          if (!probe.isConnected) el.append(probe);
          probe.style.color = `var(${ROLE[role]})`;
          const s = getComputedStyle(probe).color, m = s.match(/[\d.]+/g) || [0, 0, 0];
          got[role] = /^color/.test(s) ? m.slice(0, 3).map((q) => Math.round(q * 255)) : m.slice(0, 3).map(Number);
        }
        return `rgba(${got[role].join(",")},${a == null ? 1 : +a.toFixed(3)})`;
      }
    };
  }
  const INK = { main: [122, 31, 43], two: [30, 90, 120], three: [31, 122, 77], four: [138, 90, 0], ink: [0, 0, 0], soft: [70, 70, 70], line: [185, 185, 185], bg: [255, 255, 255], ok: [31, 122, 77], bad: [179, 38, 30], gold: [150, 110, 30] };
  let paper = false;                                        // басып шығарғанда тақырып қараңғы болса да, ақ қағаздың түстері алынады
  [["beforeprint", true], ["afterprint", false]].forEach(([ev, on]) => window.addEventListener(ev, () => { paper = on; LIVE.forEach((p) => p._print()); }));
  const LIVE = new Set();                                   // беттегі барлық тірі сурет
  const rethemed = () => LIVE.forEach((p) => p._theme());
  new MutationObserver(rethemed).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class"] });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", rethemed);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) LIVE.forEach((p) => p._wake()); });
  let used = false;                                         // «Сүйре» кеңесі бірінші сүйрегенге дейін ғана көрінеді

  /* =====================================================================
   *  4. Жазықтық: осьтер, тор, қисық, белгі, тұтқа, жылжыту мен масштаб
   * ===================================================================== */
  const CELL = 4;                                           // белгі орналастыруға арналған торша (px)
  class Plane {
    /** o: {win: [x0, x1, y0, y1], equal, ratio, xt: "pi", yt, axes: ["x", "y"], grid: false, fixed, minH, maxH} */
    constructor(ctx, o) {
      this.ctx = ctx; this.o = o = o || {};
      this.el = h("div", "mp-view", { tabindex: o.fixed ? null : 0, role: "group", "aria-label": o.fixed ? null : "Сурет: жебе пернелерімен жылжыт, + және − пернелерімен үлкейт" });
      this.cv = h("canvas", "", { "aria-hidden": "true" });
      this.tags = h("div", "mp-tags", { "aria-hidden": "true" });
      this.grips = h("div", "mp-grips");
      this.back = h("button", "mp-reset", { type: "button", "aria-label": "Бастапқы көрініс", title: "Бастапқы көрініс", hidden: true, onclick: () => this.reset(true) });
      this.back.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v4.5h4.5"/></svg>';
      this.el.append(this.cv, this.tags, this.grips, this.back);
      (o.into || ctx.stage).append(this.el);
      this.c = this.cv.getContext("2d");
      this.home = (o.win || [-5, 5, -5, 5]).slice(); this.win = this.home.slice();
      this.W = 0; this.H = 0; this.k = 1; this._tags = new Map(); this._grips = new Map(); this._draw = []; this._tap = []; this._hover = []; this._memo = new Map(); this.occ = new Float32Array(1);
      if (!o.fixed) this._gestures(); else this.el.classList.add("is-fixed");
      ctx._planes.push(this);
    }
    get x0() { return this.win[0]; } get x1() { return this.win[1]; } get y0() { return this.win[2]; } get y1() { return this.win[3]; }
    X(x) { return (x - this.win[0]) / (this.win[1] - this.win[0]) * this.W; }
    Y(y) { return this.H - (y - this.win[2]) / (this.win[3] - this.win[2]) * this.H; }
    ix(p) { return this.win[0] + p / this.W * (this.win[1] - this.win[0]); }
    iy(p) { return this.win[2] + (this.H - p) / this.H * (this.win[3] - this.win[2]); }
    /** Бір бірлікке келетін пиксель. */
    get ux() { return this.W / (this.win[1] - this.win[0]); } get uy() { return this.H / (this.win[3] - this.win[2]); }

    fit() {
      const w = Math.floor(this.el.parentNode.clientWidth || 300), o = this.o, big = this.ctx.big, d = Math.max(1, window.devicePixelRatio || 1);
      const data = (this.home[3] - this.home[2]) / (this.home[1] - this.home[0]), phone = w < 480;
      const r = o.ratio || (o.equal ? clamp(data, phone ? .72 : .5, phone ? 1.05 : .74) : phone ? .82 : .58);
      const hh = Math.round(clamp(w * r, Math.min(o.minH || 210, w), big ? Math.max(300, innerHeight * .62) : o.maxH || 460));
      this.phone = phone;
      if (w === this.W && hh === this.H && d === this.d) return false;
      this.W = w; this.H = hh; this.d = d; this.k = big ? clamp(w / 760, 1, 2) : 1;
      this.cv.width = Math.round(w * d); this.cv.height = Math.round(hh * d);
      this.el.style.height = hh + "px"; this.el.style.setProperty("--mp-k", this.k);
      this.cw = Math.ceil(w / CELL); this.ch = Math.ceil(hh / CELL); this.occ = new Float32Array(this.cw * this.ch);
      this.win = this._frame(this.moved ? this.win : this.home);
      return true;
    }
    /** equal: екі осьтің масштабы бірдей болатындай терезені кеңейту. */
    _frame(w) {
      if (!this.o.equal) return w.slice();
      const cx = (w[0] + w[1]) / 2, cy = (w[2] + w[3]) / 2, s = Math.min(this.W / (w[1] - w[0]), this.H / (w[3] - w[2]));
      return [cx - this.W / s / 2, cx + this.W / s / 2, cy - this.H / s / 2, cy + this.H / s / 2];
    }
    /** Терезені ауыстыру (анимациямен). */
    view(win, quick) {
      const from = this.win.slice(), to = this._frame(win);
      this._fly && this._fly();
      if (quick || still() || !this.W) { this.win = to; this.ctx.redraw(); return; }
      const t0 = performance.now();
      this._fly = this.ctx.loop((now) => { const t = clamp((now - t0) / 420, 0, 1), e = 1 - Math.pow(1 - t, 3); this.win = from.map((v, i) => v + (to[i] - v) * e); this.ctx.redraw(); return t < 1; });
    }
    reset(user) { this.moved = false; this.back.hidden = true; this.view(this.home); if (user) this.el.focus({ preventScroll: true }); }
    _touched() { this.moved = true; this.back.hidden = false; this.ctx.redraw(); }
    pan(px, py) { const dx = px / this.ux, dy = py / this.uy; this.win = [this.win[0] - dx, this.win[1] - dx, this.win[2] + dy, this.win[3] + dy]; this._touched(); }
    zoom(f, px, py) {
      const x = this.ix(px == null ? this.W / 2 : px), y = this.iy(py == null ? this.H / 2 : py), w = this.win, s = (w[1] - w[0]) * f / (this.home[1] - this.home[0]);
      if (s > 40 || s < .005) return;
      this.win = [x + (w[0] - x) * f, x + (w[1] - x) * f, y + (w[2] - y) * f, y + (w[3] - y) * f]; this._touched();
    }
    _gestures() {
      const pts = new Map(), el = this.el, at = (e) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      let start = null, moved = false;
      el.addEventListener("pointerdown", (e) => { if (e.button) return; pts.set(e.pointerId, at(e)); start = at(e); start.t = e.timeStamp; if (pts.size > 1) moved = true; else moved = false; });
      el.addEventListener("pointermove", (e) => {
        const p = pts.get(e.pointerId), q = at(e);
        if (!p) { if (e.pointerType === "mouse") this._hover.forEach((f) => f(this.ix(q[0]), this.iy(q[1]), q)); return; }
        if (pts.size === 2) {
          const o = [...pts].find(([id]) => id !== e.pointerId)[1], d0 = Math.hypot(p[0] - o[0], p[1] - o[1]), d1 = Math.hypot(q[0] - o[0], q[1] - o[1]);
          pts.set(e.pointerId, q);
          if (d0 > 8 && d1 > 8) { this.zoom(d0 / d1, (q[0] + o[0]) / 2, (q[1] + o[1]) / 2); this.pan((q[0] - p[0]) / 2, (q[1] - p[1]) / 2); }
          return;
        }
        if (!moved && Math.hypot(q[0] - start[0], q[1] - start[1]) < 5) return;
        if (!moved) { moved = true; el.classList.add("is-moving"); try { el.setPointerCapture(e.pointerId); } catch (x) { /* меңзер кетіп қалды */ } }
        pts.set(e.pointerId, q);
        this.pan(q[0] - p[0], e.pointerType === "touch" ? 0 : q[1] - p[1]);   // саусақпен тік қозғалыс бетті айналдырады
      });
      const up = (e) => {
        if (!pts.delete(e.pointerId)) return;
        el.classList.remove("is-moving");
        if (e.type === "pointerup" && !moved && start && e.timeStamp - start.t < 700) { const q = at(e); this._tap.forEach((f) => f(this.ix(q[0]), this.iy(q[1]), q)); }
      };
      el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
      el.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") this._hover.forEach((f) => f(null)); });
      el.addEventListener("touchstart", (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
      el.addEventListener("touchmove", (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
      el.addEventListener("wheel", (e) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); const q = at(e); this.zoom(Math.exp(clamp(e.deltaY, -60, 60) * .006), q[0], q[1]); }, { passive: false });
      el.addEventListener("keydown", (e) => {
        if (e.target !== el || e.altKey || e.ctrlKey || e.metaKey) return;
        const s = 40, a = { ArrowLeft: () => this.pan(s, 0), ArrowRight: () => this.pan(-s, 0), ArrowUp: () => this.pan(0, s), ArrowDown: () => this.pan(0, -s), "+": () => this.zoom(.8), "=": () => this.zoom(.8), "-": () => this.zoom(1.25), 0: () => this.reset(), Home: () => this.reset() }[e.key];
        if (a) { e.preventDefault(); e.stopPropagation(); a(); }
      });
    }
    onDraw(f) { this._draw.push(f); return this; }
    onTap(f) { this._tap.push(f); this.el.classList.add("is-tap"); return this; }
    onHover(f) { this._hover.push(f); return this; }

    /* ---- бір кадр ---- */
    frame() {
      const c = this.c, d = this.d;
      if (!this.W) return;
      c.setTransform(d, 0, 0, d, 0, 0);
      c.clearRect(0, 0, this.W, this.H);
      this.occ.fill(0);
      this._tags.forEach((t) => { t.on = false; }); this._grips.forEach((t) => { t.on = false; });
      this._nums = [];
      if (this.o.grid !== false) this.axes();
      this._draw.forEach((f) => f(this));
      c.font = `500 ${12.5 * this.k}px ${FONT}`; c.lineJoin = "round"; c.lineWidth = 3.5 * this.k; c.strokeStyle = this.ctx.color("bg", .85); c.fillStyle = this.ctx.color("soft");   // ось сандары қисықтың үстінде оқылып тұрсын
      this._nums.forEach(([t, x, y, al, base]) => { c.textAlign = al; c.textBaseline = base; c.strokeText(t, x, y); c.fillText(t, x, y); });
      this._layout();
      this._grips.forEach((g) => { g.el.hidden = !g.on; });
    }
    ticks(a, b, px, kind) {   // [[мәні, жазуы], …]
      const n = Math.max(2, Math.floor(px)), pi = kind === "pi";
      let step = niceStep((b - a) / (pi ? Math.PI : 1), n);
      if (pi) step = ([1 / 6, 1 / 4, 1 / 3, 1 / 2, 1, 2, 4, 5, 10, 20, 50].find((s) => (b - a) / Math.PI / s <= n) || step) * Math.PI;
      const out = [], nd = pi ? 0 : Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
      for (let i = Math.ceil(a / step - 1e-9); i <= Math.floor(b / step + 1e-9) && out.length < 200; i++) out.push([i * step, pi ? piText(i * step / Math.PI) : fmt(i * step, nd)]);
      return out;
    }
    axes() {
      const c = this.c, k = this.k, col = this.ctx.color, o = this.o, W = this.W, H = this.H, ax = o.axes || ["x", "y"], fs = 12.5 * k;
      const tx = this.ticks(this.x0, this.x1, W / ((o.xt === "pi" ? 56 : 64) * k), o.xt), ty = this.ticks(this.y0, this.y1, H / (56 * k), o.yt);
      if (o.equal && !o.xt && tx.length > 1 && ty.length > 1) { const s = Math.max(tx[1][0] - tx[0][0], ty[1][0] - ty[0][0]), nd = Math.max(0, -Math.floor(Math.log10(s) + 1e-9)), all = (a, b) => { const r = []; for (let i = Math.ceil(a / s - 1e-9); i <= Math.floor(b / s + 1e-9); i++) r.push([i * s, fmt(i * s, nd)]); return r; }; tx.splice(0, tx.length, ...all(this.x0, this.x1)); ty.splice(0, ty.length, ...all(this.y0, this.y1)); }
      c.lineWidth = 1; c.strokeStyle = col("line", .55);
      c.beginPath();
      if (o.lines !== false) { tx.forEach(([v]) => { const p = Math.round(this.X(v)) + .5; if (Math.abs(v) > 1e-9) { c.moveTo(p, 0); c.lineTo(p, H); } }); ty.forEach(([v]) => { const p = Math.round(this.Y(v)) + .5; if (Math.abs(v) > 1e-9) { c.moveTo(0, p); c.lineTo(W, p); } }); }
      c.stroke();
      const px = this.X(0), py = this.Y(0), inX = px >= 0 && px <= W, inY = py >= 0 && py <= H;
      c.strokeStyle = c.fillStyle = col("soft", .9); c.lineWidth = 1.3 * k;
      const head = (x, y, a) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x - 9 * k * Math.cos(a - .32), y - 9 * k * Math.sin(a - .32)); c.lineTo(x - 9 * k * Math.cos(a + .32), y - 9 * k * Math.sin(a + .32)); c.closePath(); c.fill(); };
      if (inY && ax[0] != null) { c.beginPath(); c.moveTo(0, py); c.lineTo(W - 4, py); c.stroke(); head(W - 1, py, 0); this.block(0, py - 1, W, py + 1, 1); }
      if (inX && ax[1] != null) { c.beginPath(); c.moveTo(px, H); c.lineTo(px, 4); c.stroke(); head(px, 1, -Math.PI / 2); this.block(px - 1, 0, px + 1, H, 1); }
      c.font = `500 ${fs}px ${FONT}`;
      const ly = clamp(py + 5 * k, 3, H - fs - 5), lx = clamp(px - 6 * k, 0, W - 4), R = px > 26 * k, yx = R ? lx : clamp(px + 7 * k, 4, W), put = (s, x, y, al, base) => { this._nums.push([s, x, y, al, base]); };
      if (ax[0] != null) tx.forEach(([v, s]) => { const x = this.X(v), w = c.measureText(s).width; if (Math.abs(v) < 1e-9 && inX || x < w / 2 + 2 || x > W - w / 2 - 14 * k) return; put(s, x, ly, "center", "top"); this.block(x - w / 2, ly, x + w / 2, ly + fs, 1); });
      if (ax[1] != null) ty.forEach(([v, s]) => { const y = this.Y(v), w = c.measureText(s).width; if (Math.abs(v) < 1e-9 && (inX || inY) || y < fs + 6 || y > H - fs / 2 - 2 || inY && Math.abs(y - ly - fs / 2) < fs * .9 && !inX) return; put(s, yx, y, R ? "right" : "left", "middle"); this.block(R ? yx - w : yx, y - fs / 2, R ? yx : yx + w, y + fs / 2, 1); });
      if (inX && inY && ax[0] != null && ax[1] != null && px > 14 * k && py < H - fs - 5) put("0", px - 5 * k, py + 5 * k, "right", "top");
      if (ax[0]) this.tag("ax:x", { px: W - 4, py: clamp(inY ? py : H, 0, H), t: ax[0], at: inY && py < 26 * k ? "sw" : inY && py < H - 26 * k ? ["nw", "sw"] : "nw", c: "soft", stick: true, gap: 5 });
      if (ax[1]) this.tag("ax:y", { px: clamp(inX ? px : 0, 0, W), py: 3, t: ax[1], at: inX && px > W - 30 * k ? "sw" : inX && px > 30 * k ? ["se", "sw"] : "se", c: "soft", stick: true, gap: 6 });
    }

    /* ---- салу ---- */
    _style(s) {
      const c = this.c, k = this.k;
      c.strokeStyle = this.ctx.color(s.c || "main", s.a); c.lineWidth = (s.w || 2) * k; c.lineJoin = "round"; c.lineCap = s.dash ? "butt" : "round";
      c.setLineDash(!s.dash ? [] : s.dash === "dot" ? [1.5 * k, 5 * k] : Array.isArray(s.dash) ? s.dash.map((q) => q * k) : [7 * k, 5 * k]);
      if (s.dash === "dot") c.lineCap = "round";
    }
    _trace(poly, close) { const c = this.c; for (let i = 0; i < poly.length; i += 2) { const x = clamp(this.X(poly[i]), -2e4, 2e4), y = clamp(this.Y(poly[i + 1]), -2e4, 2e4); if (i) c.lineTo(x, y); else c.moveTo(x, y); } if (close) c.closePath(); }
    /** Сынық: poly = [x, y, x, y, …] не осындай бөліктердің тізімі. s: {c: рөл, a, w, dash: true | "dot" | [..], close, free: белгілер бұл сызықтан қашпайды} */
    path(poly, s) {
      s = s || {};
      const list = Array.isArray(poly[0]) ? poly : [poly], c = this.c;
      if (s.a === 0) return;
      this._style(s); c.beginPath(); list.forEach((p) => this._trace(p, s.close)); c.stroke(); c.setLineDash([]);
      if (!s.free) list.forEach((p) => { for (let i = 2; i < p.length; i += 2) this.rub(this.X(p[i - 2]), this.Y(p[i - 1]), this.X(p[i]), this.Y(p[i + 1]), 3); });
    }
    seg(x0, y0, x1, y1, s) { this.path([x0, y0, x1, y1], s); }
    /** y = f(x) (up болса, x = f(y)) қисығының бөліктері, терезенің қазіргі масштабына сай үлгіленген. */
    graph(f, a, b, up) {
      const X = up ? (y) => this.H - this.Y(y) : (x) => this.X(x), Y = up ? (x) => this.W - this.X(x) : (y) => this.Y(y), H = up ? this.W : this.H;
      Y.inv = up ? (p) => this.ix(this.W - p) : (p) => this.iy(p);
      const r = sample(f, a, b, X, Y, H);
      return up ? r.map((l) => l.map((_, i) => l[i ^ 1])) : r;
    }
    /** Параметрлік жол бойымен сызық; key берілсе, терезе өзгермегенше есте сақталады. */
    trackPath(p, a, b, key) {
      const sig = key && [this.win.join(), this.W, this.H, a, b].join("|"), old = key && this._memo.get(key);
      if (old && old.sig === sig) return old.line;
      const line = sampleParam(p, a, b, (x) => this.X(x), (y) => this.Y(y));
      if (key) this._memo.set(key, { sig, line });
      return line;
    }
    /** Меңзерге ең жақын t: қисық өзін қиса, қазіргі орнына жақыны таңдалады. */
    hit(p, a, b, x, y, cur) {
      const px = this.X(x), py = this.Y(y), N = 400, cost = (t) => { const q = p(t), d = Math.hypot(this.X(q[0]) - px, this.Y(q[1]) - py); return ok(d) ? d + 26 * Math.min(1, Math.abs(t - cur) / (b - a) * 4) : Infinity; };
      let best = cur, m = cost(cur);
      for (let i = 0; i <= N; i++) { const t = a + (b - a) * i / N, v = cost(t); if (v < m) { m = v; best = t; } }
      let l = Math.max(a, best - (b - a) / N), r = Math.min(b, best + (b - a) / N);
      for (let i = 0; i < 40; i++) { const u = l + (r - l) / 3, w = r - (r - l) / 3; if (cost(u) < cost(w)) r = w; else l = u; }
      return (l + r) / 2;
    }
    /** Қисықтың бағыты: жолдың екі жеріндегі жебе. */
    along(p, a, b, s) {
      [.3, .7].forEach((q) => { const t = a + (b - a) * q, u = p(t), w = p(t + (b - a) * 1e-3), dx = this.X(w[0]) - this.X(u[0]), dy = this.Y(w[1]) - this.Y(u[1]), L = Math.hypot(dx, dy); if (!L || !ok(L)) return; const c = this.c, k = 11 * this.k, A = Math.atan2(dy, dx), x = this.X(u[0]) + dx / L * k / 2, y = this.Y(u[1]) + dy / L * k / 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x - k * Math.cos(A - .45), y - k * Math.sin(A - .45)); c.lineTo(x - k * Math.cos(A + .45), y - k * Math.sin(A + .45)); c.closePath(); c.fillStyle = this.ctx.color(s.c || "main", s.a); c.fill(); });
    }
    /** Есептеуі қымбат геометрия (дүниелік координатада): терезе сәл жылжығанда қайта есептелмейді. */
    world(make, B) {
      let box = null, got = null, key = "";
      return { get: () => {
        const w = this.win, k = B ? B.vals.join() : "", dx = w[1] - w[0], dy = w[3] - w[2], fresh = box && k === key && w[0] >= box[0] && w[1] <= box[1] && w[2] >= box[2] && w[3] <= box[3] && (box[1] - box[0]) / dx < 2.6;
        if (!fresh) { box = [w[0] - dx * .2, w[1] + dx * .2, w[2] - dy * .2, w[3] + dy * .2]; key = k; got = make(box); }
        return got;
      } };
    }
    /** Бірнеше тұйық облыстың қиылысуын бояу. */
    blob(list, s) {
      const c = this.c;
      c.save();
      list.forEach((ls) => { c.beginPath(); ls.forEach((p) => this._trace(p, true)); c.clip("evenodd"); });
      c.fillStyle = this.ctx.color(s.c || "main", s.a); c.fillRect(0, 0, this.W, this.H); c.restore();
    }
    inside(x, y, m) { const a = this.X(x), b = this.Y(y); return a > m && a < this.W - m && b > m && b < this.H - m; }
    /** Сызықтың белгі қоюға ыңғайлы нүктесі: жоғарғы оң жақ. */
    spot(lines) { let best = null, m = -Infinity; lines.forEach((l) => { for (let i = 0; i < l.length; i += 6) { if (!this.inside(l[i], l[i + 1], 30)) continue; const v = this.X(l[i]) - this.Y(l[i + 1]) * .8; if (v > m) { m = v; best = [l[i], l[i + 1]]; } } }); return best; }
    /** Қисықтың белгісі: терезе ішіндегі бос орынға, қисықтың өз бойына қойылады. */
    tagOn(id, f, a, b, up, o) {
      const old = this._tags.get(id), at = (q) => { const s = a + (b - a) * q, v = f(s); return up ? [v, s] : [s, v]; }, fits = (p) => ok(p[0]) && ok(p[1]) && this.X(p[0]) > 26 && this.X(p[0]) < this.W - 26 && this.Y(p[1]) > 22 && this.Y(p[1]) < this.H - 22;
      const near = old && old.q != null && fits(at(old.q)) ? old.q : [.86, .78, .92, .7, .62, .14, .22, .3, .5, .4, .96, .05].find((q) => fits(at(q)));
      if (near == null) return;
      const p = at(near);
      this.tag(id, { ...o, x: p[0], y: p[1] }); this._tags.get(id).q = near;
    }
    /** Боялған фигура (бірнеше контур болса, жұп-тақ ережесімен). */
    fill(poly, s) {
      s = s || {};
      const list = Array.isArray(poly[0]) ? poly : [poly], c = this.c;
      if (s.a === 0) return;
      c.beginPath(); list.forEach((p) => this._trace(p, true)); c.fillStyle = this.ctx.color(s.c || "main", s.a == null ? .16 : s.a); c.fill("evenodd");
    }
    /** Көлбеу штрих: түске ғана сүйенбеу үшін (теріс бөлік, кірмейтін жақ). */
    hatch(poly, s) {
      s = s || {};
      const list = Array.isArray(poly[0]) ? poly : [poly], c = this.c, g = (s.step || 9) * this.k;
      let a = Infinity, b = -Infinity, t = Infinity, u = -Infinity;
      list.forEach((p) => { for (let i = 0; i < p.length; i += 2) { const x = clamp(this.X(p[i]), 0, this.W), y = clamp(this.Y(p[i + 1]), 0, this.H); a = Math.min(a, x); b = Math.max(b, x); t = Math.min(t, y); u = Math.max(u, y); } });
      if (!(b > a) || !(u > t)) return;
      c.save(); c.beginPath(); list.forEach((p) => this._trace(p, true)); c.clip("evenodd");
      c.beginPath(); for (let d = Math.floor((a - u) / g) * g; d < b - t; d += g) { c.moveTo(d + t, t); c.lineTo(d + u, u); }
      c.strokeStyle = this.ctx.color(s.c || "main", s.a == null ? .5 : s.a); c.lineWidth = this.k; c.stroke(); c.restore();
    }
    /** Екі қисықтың арасы: y = f(x) пен y = g(x) (up болса, x = f(y), x = g(y)). */
    band(f, g, a, b, up) {
      const r = this.graph(f, a, b, up).flat(), q = this.graph(g, a, b, up).flat();
      for (let i = q.length - 2; i >= 0; i -= 2) r.push(q[i], q[i + 1]);
      if (up ? a < this.y1 && b > this.y0 : a < this.x1 && b > this.x0) for (let i = 0; i < 40; i++) { const s = a + (b - a) * (i + .5) / 40, u = f(s), v = g(s), w = (b - a) / 80; if (ok(u) && ok(v)) this.block(...(up ? [this.X(Math.min(u, v)), this.Y(s + w), this.X(Math.max(u, v)), this.Y(s - w)] : [this.X(s - w), this.Y(Math.max(u, v)), this.X(s + w), this.Y(Math.min(u, v))]), .4); }
      return r;
    }
    /** Вектор: ұшында жебесі бар кесінді. */
    arrow(x0, y0, x1, y1, s) {
      s = s || {};
      const c = this.c, k = this.k, ax = this.X(x0), ay = this.Y(y0), bx = this.X(x1), by = this.Y(y1), L = Math.hypot(bx - ax, by - ay), w = s.w || 2.6;
      if (L < 1.5 || s.a === 0) return;
      const a = Math.atan2(by - ay, bx - ax), hd = Math.min((s.head || 6 + 2.6 * w) * k, L * .6);
      this._style({ ...s, w }); c.lineCap = "butt"; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx - hd * .8 * Math.cos(a), by - hd * .8 * Math.sin(a)); c.stroke(); c.setLineDash([]);
      c.fillStyle = this.ctx.color(s.c || "main", s.a); c.beginPath(); c.moveTo(bx, by); c.lineTo(bx - hd * Math.cos(a - .38), by - hd * Math.sin(a - .38)); c.lineTo(bx - hd * .78 * Math.cos(a), by - hd * .78 * Math.sin(a)); c.lineTo(bx - hd * Math.cos(a + .38), by - hd * Math.sin(a + .38)); c.closePath(); c.fill();
      if (!s.free) this.rub(ax, ay, bx, by, 3);
    }
    /** Нүкте: hole - ішінде бос (кірмейтін) нүкте. */
    dot(x, y, s) {
      s = s || {};
      const c = this.c, r = (s.r || 5) * this.k, px = this.X(x), py = this.Y(y);
      if (s.a === 0 || px < -20 || px > this.W + 20 || py < -20 || py > this.H + 20) return;
      c.beginPath(); c.arc(px, py, r, 0, 7); c.fillStyle = this.ctx.color("bg", s.a); c.lineWidth = 2.2 * this.k; c.strokeStyle = s.hole ? this.ctx.color(s.c || "main", s.a) : this.ctx.color("bg", s.a);
      if (s.hole) { c.fill(); c.stroke(); } else { c.stroke(); c.fillStyle = this.ctx.color(s.c || "main", s.a); c.fill(); }
      this.block(px - r - 1, py - r - 1, px + r + 1, py + r + 1, 6);
    }
    /** Радиусы дүниелік бірлікпен берілген шеңбер (доға: a0, a1 радианмен). */
    circle(x, y, r, s, a0, a1) {
      s = s || {};
      const n = clamp(Math.round(r * this.ux / 2), 24, 160), p = [], A = a0 == null ? 0 : a0, B = a1 == null ? 2 * Math.PI : a1;
      for (let i = 0; i <= n; i++) { const t = A + (B - A) * i / n; p.push(x + r * Math.cos(t), y + r * Math.sin(t)); }
      if (s.fill) this.fill(p, { c: s.c, a: s.fill === true ? .16 : s.fill });
      this.path(p, s);
    }
    /* ---- белгілерге бос емес орын ---- */
    block(x0, y0, x1, y1, w) {
      const a = clamp(Math.floor(x0 / CELL), 0, this.cw - 1), b = clamp(Math.floor(x1 / CELL), 0, this.cw - 1), c = clamp(Math.floor(y0 / CELL), 0, this.ch - 1), d = clamp(Math.floor(y1 / CELL), 0, this.ch - 1);
      if (x1 < 0 || y1 < 0 || x0 > this.W || y0 > this.H) return;
      for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) { const q = j * this.cw + i; if (this.occ[q] < w) this.occ[q] = w; }
    }
    rub(x0, y0, x1, y1, w) {
      const L = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      if (!ok(L) || Math.max(x0, x1) < 0 || Math.min(x0, x1) > this.W || Math.max(y0, y1) < 0 || Math.min(y0, y1) > this.H) return;
      const n = Math.min(600, Math.ceil(L / CELL));
      for (let i = 0; i <= n; i++) { const x = Math.floor((x0 + (x1 - x0) * i / (n || 1)) / CELL), y = Math.floor((y0 + (y1 - y0) * i / (n || 1)) / CELL); if (x >= 0 && y >= 0 && x < this.cw && y < this.ch) { const q = y * this.cw + x; if (this.occ[q] < w) this.occ[q] = w; } }
    }
    /** Белгі (KaTeX не мәтін). Әр кадрда қайта шақырылады: id бойынша танылады, орны өзі таңдалады.
        o: {x, y (дүниелік) не px, py; t: жазуы; at: "ne" сияқты қалаған жағы; c: рөл; a: көрінуі; gap; stick: орны өзгермейді; box: фоны бар} */
    tag(id, o) {
      let t = this._tags.get(id);
      if (!t) { const e = h("span", "mp-tag"); this.tags.append(e); this._tags.set(id, t = { el: e, s: null, dir: null }); }
      if (t.s !== o.t) { tex(t.el, o.t); t.s = o.t; t.w = 0; }
      t.o = o; t.on = o.a !== 0;
    }
    _layout() {
      const DIR = { e: [1, 0], ne: [1, -1], n: [0, -1], nw: [-1, -1], w: [-1, 0], sw: [-1, 1], s: [0, 1], se: [1, 1] }, live = [], k = this.k;
      this._tags.forEach((t) => { if (!t.on) { if (!t.el.hidden) t.el.hidden = true; return; } if (t.el.hidden) t.el.hidden = false; const cl = "mp-tag c-" + (t.o.c || "main") + (t.o.box ? " is-box" : ""); if (t.el.className !== cl) { t.el.className = cl; t.w = 0; } if (!t.w || t.k !== k) { t.w = t.el.offsetWidth; t.h = t.el.offsetHeight; t.k = k; } live.push(t); });
      live.sort((a, b) => (b.o.stick ? 9 : b.o.p || 0) - (a.o.stick ? 9 : a.o.p || 0));
      for (const t of live) {
        const o = t.o, px = o.px != null ? o.px : this.X(o.x), py = o.py != null ? o.py : this.Y(o.y), w = t.w, hh = t.h, some = Array.isArray(o.at) ? o.at : null, first = some ? some[0] : o.at || t.dir || "ne";
        if (px < -40 || px > this.W + 40 || py < -40 || py > this.H + 40) { t.el.style.opacity = 0; continue; }
        let best = null;
        for (const name of some || (o.stick ? [first] : Object.keys(DIR))) for (const far of o.stick ? [0] : [0, 1, 2.4]) {
          const [ux, uy] = DIR[name], g = ((o.gap == null ? 7 : o.gap) + far * 11) * k, x = clamp(px + ux * g + (ux - 1) / 2 * w, 2, this.W - w - 2), y = clamp(py + uy * g + (uy - 1) / 2 * hh, 2, this.H - hh - 2);
          let cost = o.stick && !some ? 0 : this._busy(x, y, w, hh) + far * 5 + (name === first ? 0 : 7) + (name === t.dir && far === t.far ? -9 : 0);
          const ex = Math.max(0, x - px, px - x - w), ey = Math.max(0, y - py, py - y - hh);
          if (ex + ey < 2 && !o.stick) cost += 30;           // шетке тірелген белгі нүктенің үстіне түспесін
          if (!best || cost < best.cost) best = { cost, x, y, name, far };
        }
        t.dir = best.name; t.far = best.far;
        t.el.style.transform = `translate(${best.x.toFixed(1)}px,${best.y.toFixed(1)}px)`; t.el.style.opacity = o.a == null ? 1 : o.a;
        this.block(best.x, best.y, best.x + w, best.y + hh, 9);
      }
    }
    _busy(x, y, w, hh) {
      const a = clamp(Math.floor(x / CELL), 0, this.cw - 1), b = clamp(Math.floor((x + w) / CELL), 0, this.cw - 1), c = clamp(Math.floor(y / CELL), 0, this.ch - 1), d = clamp(Math.floor((y + hh) / CELL), 0, this.ch - 1);
      let s = 0;
      for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) s += this.occ[j * this.cw + i];
      return s * 2;
    }
    /** Сүйрейтін тұтқа. o: {x, y, c, aria, text (айтылатын мәні), axis: "x" | "y" | "xy", step, move(x, y), hint: false, end()} */
    grip(id, o) {
      let g = this._grips.get(id);
      if (!g) {
        const e = h("button", "mp-grip", { type: "button", role: "slider", "aria-valuemin": 0, "aria-valuemax": 100 }, h("i")), tip = h("span", "mp-hint", { "aria-hidden": "true", text: "Сүйре" });
        this.grips.append(e); this._grips.set(id, g = { el: e, tip });
        if (o.hint !== false && !used && !this._tip) { this._tip = true; e.append(tip); }
        const at = (ev) => { const r = this.el.getBoundingClientRect(); return [this.ix(ev.clientX - r.left - g.dx), this.iy(ev.clientY - r.top - g.dy)]; };
        const act = (x, y) => { used = true; if (tip.isConnected) tip.remove(); g.o.move(x, y); this.ctx.redraw(); };
        e.addEventListener("pointerdown", (ev) => { if (ev.button) return; ev.stopPropagation(); const r = this.el.getBoundingClientRect(); g.dx = ev.clientX - r.left - this.X(g.o.x); g.dy = ev.clientY - r.top - this.Y(g.o.y); g.held = true; e.classList.add("is-held"); try { e.setPointerCapture(ev.pointerId); } catch (x) { /* меңзер кетіп қалды */ } });
        e.addEventListener("pointermove", (ev) => { if (g.held) { ev.stopPropagation(); const [x, y] = at(ev); act(x, y); } });
        const up = (ev) => { if (g.held) { ev.stopPropagation(); g.held = false; e.classList.remove("is-held"); if (g.o.end) g.o.end(); } };
        e.addEventListener("pointerup", up); e.addEventListener("pointercancel", up); e.addEventListener("lostpointercapture", up);
        e.addEventListener("keydown", (ev) => {
          const s = (g.o.step || niceStep((this.x1 - this.x0), 50)) * (ev.shiftKey ? 10 : 1), d = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, s], ArrowDown: [0, -s] }[ev.key];
          if (!d) return;
          ev.preventDefault(); ev.stopPropagation();
          const only = g.o.axis === "x" ? [d[0] + d[1], 0] : g.o.axis === "y" ? [0, d[0] + d[1]] : d;
          act(g.o.x + only[0], g.o.y + only[1]); if (g.o.end) g.o.end();
        });
      }
      g.o = o; g.on = o.a !== 0;
      if (!g.on) return;
      const px = this.X(o.x), py = this.Y(o.y), e = g.el, out = px < -4 || px > this.W + 4 || py < -4 || py > this.H + 4;
      if (out) { g.on = false; return; }
      e.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`; e.dataset.c = o.c || "main"; e.dataset.axis = o.axis || "xy";
      if (px > this.W - 90) e.classList.add("tip-l"); else e.classList.remove("tip-l");
      const text = o.text || fmt(o.x, 2) + "; " + fmt(o.y, 2);
      if (g.text !== text) { g.text = text; e.setAttribute("aria-valuetext", text); e.setAttribute("aria-valuenow", Math.round(clamp(px / this.W, 0, 1) * 100)); }
      if (g.aria !== o.aria) { g.aria = o.aria; e.setAttribute("aria-label", o.aria || "Тұтқа"); }
      this.block(px - 11, py - 11, px + 11, py + 11, 7);
    }
  }
  const FONT = "Inter, InterA, InterR, system-ui, sans-serif";
  /** 0.5 -> «π/2», −1.5 -> «−3π/2». */
  function piText(q) {
    const s = q < 0 ? "−" : "", a = Math.abs(q);
    if (a < 1e-9) return "0";
    for (const d of [1, 2, 3, 4, 6]) { const n = a * d; if (Math.abs(n - Math.round(n)) < 1e-6) return s + (Math.round(n) === 1 ? "" : Math.round(n)) + "π" + (d === 1 ? "" : "/" + d); }
    return fmt(q, 2) + "π";
  }

  /* =====================================================================
   *  5. Тіркеу, орнату, ортақ бөліктер (сырғытпа, ойнату, өлшем)
   * ===================================================================== */
  const FILE = { grid: "picb", iterate: "picb", contour: "picb", bars: "picb", tree: "picb", net: "picb", numline: "picb", blocks: "picb", space: "pic3d" };
  const SELF = document.currentScript && document.currentScript.src, asked = {};
  /** Түрі бөлек файлда болса, сол файл бір рет жүктеледі. */
  function need(kind) {
    if (KIND.has(kind)) return Promise.resolve(KIND.get(kind));
    const f = FILE[kind];
    if (!f || !SELF) return Promise.reject(new Error("түрі жоқ"));
    asked[f] = asked[f] || new Promise((yes, no) => { const s = h("script", "", { src: SELF.replace(/math-taldau-pic\.js/, `math-taldau-${f}.js`) }); s.onload = yes; s.onerror = () => { delete asked[f]; s.remove(); no(new Error("жүктелмеді")); }; document.head.append(s); });
    return asked[f].then(() => { if (!KIND.has(kind)) throw new Error("түрі жоқ"); return KIND.get(kind); });
  }

  class Ctx {
    constructor(box, pic, opts) {
      this.data = pic; this.opts = opts; this.big = !!opts.big;
      this.el = h("figure", "mp" + (this.big ? " is-big" : ""), { "data-kind": pic.k });
      this.stage = h("div", "mp-stage");
      this.ctl = h("div", "mp-ctl"); this.read = h("div", "mp-read"); this.line = h("p", "mp-note"); this.line.hidden = true;
      this.info = h("p", "sr-only"); this.live = h("p", "sr-only", { "aria-live": "polite" });
      this.cap = h("figcaption", "mp-cap");
      if (pic.cap) tex(this.cap, pic.cap); else this.cap.hidden = true;
      this.el.append(this.cap, this.info, this.stage, this.ctl, this.read, this.line, this.live);
      box.append(this.el);
      const pal = palette(this.el);
      this.color = pal.color; this._pal = pal; this._planes = []; this._on = {}; this._loops = new Set(); this._end = []; this.root = this; this._gear = {}; this._notes = {}; this._lay = {}; this._late = new Set(pic.late || []);
      this.visible = false; this._dirty = true; this._raf = 0; this._solved = !!opts.solved;
      this.fmt = fmt; this.fix = fix; this.fn = fn; this.num = num; this.tex = tex; this.h = h;
      this._io = new IntersectionObserver((es) => { this.visible = es[es.length - 1].isIntersecting; if (this.visible) this._wake(); }, { rootMargin: "160px" });
      this._io.observe(this.el);
      this._ro = new ResizeObserver(() => this._resize()); this._ro.observe(this.stage);
      this.see(opts.now, opts.seen, true);
      LIVE.add(this);
    }
    /** Қабаттың өз контексті: қабат көрінгенше басқаруы мен хабарлары да жасырын тұрады. */
    sub(name) { if (!name) return this; const c = Object.create(this); c.root = this; c._layer = name; return c; }
    _own(el, play) { const n = this._layer; if (n) { const r = this.root; (r._gear[n] = r._gear[n] || []).push({ el, play }); el.hidden = !r._seen(n); } return el; }
    _seen(n) { const l = this._lay[n]; return l ? l.ta > 0 : !this._late.has(n); }
    _gears(fresh) { for (const n in this._gear) this._gear[n].forEach((g) => { const was = g.el.hidden; g.el.hidden = !this._seen(n); if (g.play && fresh.includes(n) && (was || this.now.includes(n)) && !g.el.hidden) g.play(); }); if (this._late.size) this.note(this._notes[[...this._late].reverse().find((n) => this._seen(n) && this._notes[n])] || this._notes[""] || ""); }
    /* ---- қабаттар: Step(see="…") ---- */
    /** now - осы қадамда белгіленетін қабаттар, seen - осыған дейін ашылғандары. opts.open болса, бәрі көрінеді. */
    see(now, seen, quick) {
      const before = this.now || [], list = (v) => (v == null ? [] : Array.isArray(v) ? v : String(v).split(/[\s,]+/).filter(Boolean)), a = list(now), b = list(seen);
      this.now = a; this.seen = b;
      const names = new Set([...this._late, ...Object.keys(this._lay), ...a, ...b]);
      names.forEach((n) => { const l = this._lay[n] || (this._lay[n] = { a: 0, h: 0 }); l.ta = this.opts.open || this._solved || !this._late.has(n) || a.includes(n) || b.includes(n) ? 1 : 0; l.th = a.includes(n) ? 1 : 0; if (quick || still()) { l.a = l.ta; l.h = l.th; } });
      if (!this._lit) this._lit = this.loop(() => { let go = false; for (const n in this._lay) { const l = this._lay[n], s = (v, t) => (Math.abs(t - v) < .02 ? t : v + (t - v) * .16); if (l.a !== l.ta || l.h !== l.th) { l.a = s(l.a, l.ta); l.h = s(l.h, l.th); go = true; } } if (go) this.redraw(); else this._lit = null; return go; });
      this._gears(quick ? [] : a.filter((n) => !before.includes(n)));
      this._emit("see", a, b);
      this.redraw();
    }
    /** Қабаттың көрінуі 0..1 (аты жоқ элемент әрқашан көрінеді); lit - осы қадамда белгіленгені 0..1. */
    show(name) { return name && this._lay[name] ? this._lay[name].a : name && this._late.has(name) ? 0 : 1; }
    lit(name) { return name && this._lay[name] ? this._lay[name].h : 0; }
    /** Осы қадамда бірдеңе белгіленген бе (0..1): белгіленбегендер сол кезде солғындайды. */
    get focus() { let m = 0; for (const n in this._lay) m = Math.max(m, this._lay[n].h); return m; }
    get solved() { return this._solved; }
    /** Есеп шығарылды не шешімі ашылды: дәл жауап көрсетіледі. */
    reveal(on) { this._solved = on !== false; this.see(this.now, this.seen); this._emit("reveal", this._solved); this.redraw(); }

    on(ev, f) { const o = this.root._on; (o[ev] = o[ev] || []).push(f); return this; }
    _emit(ev, ...a) { (this._on[ev] || []).forEach((f) => f(...a)); }
    plane(o) { const p = new Plane(this, { win: this.data.win, equal: this.data.eq, xt: this.data.xt, yt: this.data.yt, axes: this.data.ax, ...o }); p.fit(); this.redraw(); return p; }
    get phone() { return this.stage.clientWidth < 480; }
    get still() { return still(); }

    /* ---- кадрлар: көрінбей тұрғанда жұмыс жоқ ---- */
    redraw() { this.root._dirty = true; this.root._kick(); }
    _kick() { if (!this._raf && this.visible && !document.hidden && !this.dead) this._raf = requestAnimationFrame((t) => this._tick(t)); }
    _wake() { this._kick(); }
    _tick(t) {
      this._raf = 0;
      this._loops.forEach((f) => { if (f(t) === false) this._loops.delete(f); });
      if (this._dirty) { this._dirty = false; this._planes.forEach((p) => p.frame()); this._emit("draw", t); }
      if (this._loops.size || this._dirty) this._kick();
    }
    /** Қозғалыс: f(уақыт, мс) false қайтарғанша әр кадрда шақырылады. Қайтарады: тоқтату функциясы. */
    loop(f) { this._loops.add(f); this.root._kick(); return () => this._loops.delete(f); }
    _resize() { let go = false; this._planes.forEach((p) => { if (p.fit()) go = true; }); this._emit("resize"); if (go || !this._planes.length) this.redraw(); }
    _theme() { this._pal.reset(); this._emit("theme"); this.redraw(); }
    _print() { this._planes.forEach((p) => { p.fit(); p.frame(); }); this._emit("theme"); this._emit("draw", 0); }

    /* ---- мәтін ---- */
    /** Экран оқитын құралға арналған тұрақты сипаттама. */
    describe(s) { this.info.textContent = s; }
    /** Қазір не болып тұрғаны: көрінетін бір сөйлем ($…$ бола алады). */
    note(s) { const r = this.root, n = this._layer || ""; r._notes[n] = s; if (n && !r._seen(n) || r._note === s) return; r._note = s; r.line.hidden = !s; if (s) tex(r.line, s); }
    /** Экран оқитын құралға хабар (жиі өзгерсе, соңғысы ғана айтылады). */
    say(s) { const r = this.root; clearTimeout(r._say); r._say = setTimeout(() => { if (this.live.textContent !== s) this.live.textContent = s; }, 600); }

    /* ---- басқару ---- */
    /** Сырғытпа. o: {label, min, max, step, value} не {label, list: [мәндер], value}; on(v); show(v) -> жазуы. */
    slider(o) {
      const L = o.list, id = "mp" + (++UID), inp = h("input", "", { type: "range", id, min: L ? 0 : o.min, max: L ? L.length - 1 : o.max, step: L ? 1 : o.step || "any" }), out = h("output", "mp-val", { for: id }), lab = h("label", "mp-lab", { for: id });
      const near = (v) => L.reduce((b, q, i) => (Math.abs(q - v) < Math.abs(L[b] - v) ? i : b), 0), get = () => (L ? L[+inp.value] : +inp.value), show = o.show || ((v) => fmt(v, 2));
      const put = () => { const s = show(get()); out.textContent = s; inp.setAttribute("aria-valuetext", s); };
      tex(lab, o.label); inp.value = L ? near(o.value) : o.value; put();
      inp.addEventListener("input", () => { put(); o.on(get(), true); this.redraw(); });
      const el = h("div", "mp-sl", null, lab, inp, out);
      this.ctl.append(this._own(el));
      return { el, input: inp, get value() { return get(); }, set(v) { inp.value = L ? near(v) : v; put(); } };
    }
    /** Батырма. o: {on: басулы ма (аударғыш)} */
    button(label, f, o) {
      const b = h("button", "mp-btn", { type: "button", "aria-pressed": o && "on" in o ? String(!!o.on) : null });
      tex(b, label); b.addEventListener("click", () => f(b)); this.ctl.append(this._own(b));
      return b;
    }
    /** Бірнеше нұсқаның бірі: [[мәні, жазуы], …]. */
    choice(label, list, value, on) {
      const box = h("div", "mp-seg", { role: "radiogroup", "aria-label": label }), bs = list.map(([v, t]) => { const b = h("button", "", { type: "button", role: "radio" }); tex(b, t); b.addEventListener("click", () => set(v, true)); box.append(b); return b; });
      const set = (v, tell) => { bs.forEach((b, i) => { const y = list[i][0] === v; b.setAttribute("aria-checked", String(y)); b.tabIndex = y ? 0 : -1; }); value = v; if (tell) { on(v); this.redraw(); } };
      box.addEventListener("keydown", (e) => { const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); const i = (list.findIndex((l) => l[0] === value) + d + list.length) % list.length; set(list[i][0], true); bs[i].focus(); });
      set(value); this.ctl.append(this._own(box));
      return { el: box, set };
    }
    /** Ойнату батырмасы: t 0-ден 1-ге дейін dur мс жүреді, on(t). Қозғалыс өшірілген болса, бірден соңына өтеді. */
    play(o) {
      const b = h("button", "mp-play", { type: "button", "aria-label": o.label || "Жүргіз", title: o.label || "Жүргіз" }), ico = h("i", "", { "aria-hidden": "true" });
      b.append(ico); (o.into || this.ctl).append(this._own(b, () => start(0)));
      let t = o.t || 0, stop = null, last = 0;
      const paint = () => { b.classList.toggle("is-on", !!stop); b.setAttribute("aria-pressed", String(!!stop)); }, halt = () => { if (stop) { stop(); stop = null; paint(); } };
      const start = (from) => {
        halt(); t = from == null ? (t >= 1 ? 0 : t) : from;
        if (still()) { t = 1; o.on(t); this.redraw(); return; }
        last = 0;
        stop = this.loop((now) => { if (last) t = Math.min(1, t + (now - last) / (o.dur || 3000)); last = now; o.on(t); this.redraw(); if (t >= 1) { stop = null; paint(); if (o.end) o.end(); return false; } });
        paint();
      };
      b.addEventListener("click", () => { used = true; if (stop) halt(); else start(); });
      return { el: b, start, stop: halt, get on() { return !!stop; }, get t() { return t; }, set t(v) { t = v; } };
    }
    /** Өлшем: суреттен алынған сан. o: {label, exact: {v, t (TeX)}, nd, trail: true, unit}. set(мәні, n): n берілсе, мәндер ізі сызылады.
        Дәл жауап есеп шығарылғаннан кейін ғана шығады. */
    meter(o) {
      const lab = h("span", "mp-ml"), val = h("b", "mp-mv"), ex = h("span", "mp-mx"), cv = o.trail ? h("canvas", "mp-trail", { "aria-hidden": "true" }) : null, el = h("div", "mp-m", null, h("div", "mp-mt", null, lab, val, ex), cv), pts = new Map(), self = this;
      tex(lab, o.label); this.read.append(this._own(el));
      let v = NaN, key = null;
      const nd = o.nd == null ? 4 : o.nd, X = o.exact || null, unit = o.unit || "";
      const paint = () => {
        val.textContent = fix(v, nd) + unit;
        const known = X && self.root._solved && ok(X.v);
        ex.hidden = !known;
        if (known) { const d = Math.abs(v - X.v), s = `Дәл мәні $${X.t || fmt(X.v, nd).replace("−", "-").replace(",", "{,}")}$` + (ok(v) ? d < .5 * Math.pow(10, -nd) ? ", сәйкес келді" : `, айырмасы ${fix(d, nd)}` : ""); if (ex._s !== s) { ex._s = s; tex(ex, s); } el.classList.toggle("is-near", d < .5 * Math.pow(10, -nd)); }
        if (cv) trail();
        self.say(plain(o.label) + ": " + val.textContent + (known ? ". " + plain(ex.textContent.replace(/\s+/g, " ")) : ""));
      };
      const trail = () => {
        const w = cv.clientWidth, hh = cv.clientHeight, d = Math.max(1, devicePixelRatio || 1);
        if (!w || pts.size < 2) { cv.classList.toggle("is-empty", pts.size < 2); return; }
        cv.classList.remove("is-empty");
        if (cv.width !== Math.round(w * d)) { cv.width = Math.round(w * d); cv.height = Math.round(hh * d); }
        const c = cv.getContext("2d"), all = [...pts].sort((a, b) => a[0] - b[0]), ks = all.map((p) => (o.trail === "lin" ? p[0] : Math.log(p[0] + 1))), known = X && self.root._solved && ok(X.v), lin = o.trail === "lin", vs = all.map((p) => p[1]).filter(ok).concat(known ? [X.v] : []);
        const k0 = lin && o.range ? o.range[0] : ks[0], k1 = lin && o.range ? o.range[1] : ks[ks.length - 1], tail = all.slice(-Math.ceil(all.length / 2)).map((p) => p[1]), mid = known ? X.v : tail[tail.length - 1], R = Math.max(...vs.map((q) => Math.abs(q - mid)), 1e-9), px = (q) => 8 + (k1 > k0 ? (q - k0) / (k1 - k0) : .5) * (w - 16), lo = Math.min(...vs), hi = Math.max(...vs), py = lin ? (q) => hh - 7 - (q - lo) / (hi - lo || 1) * (hh - 14) : (q) => hh / 2 - (q - mid) / R * (hh / 2 - 7);
        c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, hh);
        if (known) { c.strokeStyle = self.color("ok", .9); c.lineWidth = 1.5; c.beginPath(); c.moveTo(2, py(X.v)); c.lineTo(w - 2, py(X.v)); c.stroke(); }
        c.strokeStyle = self.color("main", .35); c.lineWidth = 1.5; c.beginPath(); all.forEach((p, i) => { if (i) c.lineTo(px(ks[i]), py(p[1])); else c.moveTo(px(ks[i]), py(p[1])); }); c.stroke();
        all.forEach((p, i) => { c.beginPath(); c.arc(px(ks[i]), py(p[1]), p[0] === key ? 4.5 : 2.4, 0, 7); c.fillStyle = self.color("main", p[0] === key ? 1 : .6); c.fill(); });
      };
      this.on("reveal", paint); this.on("theme", () => cv && trail()); this.on("resize", () => cv && trail());
      return { el, set(q, n) { v = q; if (n != null) { key = n; if (ok(q)) pts.set(n, q); } paint(); }, seed(n, q) { if (ok(q)) pts.set(n, q); }, clear() { pts.clear(); }, get value() { return v; }, exact(e) { Object.assign(X || {}, e); paint(); } };
    }
    /** Түстердің түсіндірмесі: [{c, t, dash}]. */
    legend(list) { const u = h("ul", "mp-leg"); list.forEach((l) => u.append(h("li", "c-" + (l.c || "main"), null, h("i", l.dash ? "is-dash" : l.fill ? "is-fill" : ""), tex(h("span"), l.t)))); this.stage.after(u); return u; }
    /** Өшірілгенде орындалатын іс. */
    onEnd(f) { this._end.push(f); }
    destroy() { if (this.dead) return; this.dead = true; LIVE.delete(this); this._end.forEach((f) => { try { f(); } catch (e) { /* бәрібір өшіріледі */ } }); this._io.disconnect(); this._ro.disconnect(); cancelAnimationFrame(this._raf); clearTimeout(this._say); this._loops.clear(); this._planes.length = 0; this.el.remove(); }
  }
  let UID = 0;
  const plain = (s) => String(s).replace(/\$([^$]*)\$/g, (_, t) => t.replace(/\\[a-z]+/gi, " ").replace(/[{}]/g, "")).replace(/\s+/g, " ").trim();

  /** Суретті орнату. opts: {open: бәрі ашық, solved: дәл жауап ашық, now, seen: қабаттар, big: тақта}. Қайтарады: тұтқа (бірден), түрі кейін жүктелсе де жұмыс істейді. */
  function mount(box, pic, opts) {
    const ctx = new Ctx(box, pic, opts || {});
    let kind = null;
    const run = (def) => {
      if (ctx.dead) return;
      try { kind = def.mount(ctx.stage, pic, ctx) || {}; ctx.el.classList.remove("is-wait"); ctx.redraw(); }
      catch (e) { fail(e); }
    };
    const fail = (e) => {
      ctx.el.classList.remove("is-wait"); ctx.el.classList.add("is-fail"); ctx.stage.textContent = "";
      const net = /жүктелмеді/.test(e.message);
      ctx.stage.append(h("p", "mp-err", { text: net ? "Сурет жүктелмеді: интернетті тексеріп, қайта көр." : "Бұл сурет көрсетілмейді. Есептің шешімі төменде толық жазылған." }));
      if (net) ctx.stage.append(h("button", "mp-btn", { type: "button", text: "Қайта көр", onclick: () => { ctx.stage.textContent = ""; go(); } }));
      if (!net && window.console) console.error("AO17Pic", pic.k, e);
    };
    const go = () => { if (KIND.has(pic.k)) run(KIND.get(pic.k)); else { ctx.el.classList.add("is-wait"); need(pic.k).then(run, fail); } };
    go();
    return {
      el: ctx.el, kind: pic.k, ctx,
      see(now, seen) { ctx.see(now, seen); if (kind && kind.see) kind.see(ctx.now, ctx.seen); },
      reveal(on) { ctx.reveal(on); if (kind && kind.reveal) kind.reveal(ctx.solved); },
      measure() { return kind && kind.measure ? kind.measure() : null; },
      destroy() { if (!ctx.dead) { if (kind && kind.destroy) kind.destroy(); ctx.destroy(); } }
    };
  }

  window.AO17Pic = { ...CORE, mount, need, Plane, h, still, tex, piText };
  }

  /* =====================================================================
   *  6. plane: қисықтар, фигуралар, аудан, комплекс сандар
   *  Әр бөліктің (item) екі жағы бар: GAUGE - таза есебі (node), PART - сызуы мен басқаруы
   * ===================================================================== */
  /** Параметрлі (knob) сурет: өрнектерді параметрдің қазіргі мәнімен есептейтін функциялар. */
  function bind(data) {
    const kn = (data.it || []).filter((i) => i.t === "knob"), names = kn.map((k) => k.v), vals = kn.map((k) => k.s);
    const F = (s, ...v) => { const f = fn(s, [...v, ...names]); return names.length ? (...a) => f(...a, ...vals) : f; };
    const N = (s) => (typeof s === "number" ? () => s : F(s));
    return { names, vals, F, N, XY: (p) => { const x = N(p[0]), y = N(p[1]); return () => [x(), y()]; } };
  }
  /** Қисықтың жолы t -> [x, y]: {v, f} айқын, {v, x, y} параметрлік, {v, r} полярлық. */
  function track(d, B) {
    if (d.r != null) { const r = B.F(d.r, d.v); return (t) => { const q = r(t); return [q * Math.cos(t), q * Math.sin(t)]; }; }
    if (d.x != null) { const x = B.F(d.x, d.v), y = B.F(d.y, d.v); return (t) => [x(t), y(t)]; }
    const f = B.F(d.f, d.v);
    return d.v === "y" ? (t) => [f(t), t] : (t) => [t, f(t)];
  }
  const WAYS = { left: (f, a, b) => f(a) * (b - a), right: (f, a, b) => f(b) * (b - a), mid: (f, a, b) => f((a + b) / 2) * (b - a), trap: (f, a, b) => (f(a) + f(b)) / 2 * (b - a), lower: (f, a, b) => ends(f, a, b)[0] * (b - a), upper: (f, a, b) => ends(f, a, b)[1] * (b - a) };
  /** Кесіндідегі ең кіші және ең үлкен мән (Дарбу қосындысына). */
  function ends(f, a, b) {
    let lo = Infinity, hi = -Infinity, il = 0, ih = 0;
    const N = 24, at = (i) => a + (b - a) * i / N;
    for (let i = 0; i <= N; i++) { const v = f(at(i)); if (v < lo) { lo = v; il = i; } if (v > hi) { hi = v; ih = i; } }
    const best = (i, s) => { let p = at(Math.max(0, i - 1)), q = at(Math.min(N, i + 1)); for (let j = 0; j < 40; j++) { const u = p + (q - p) / 3, w = q - (q - p) / 3; if (s * f(u) < s * f(w)) q = w; else p = u; } return f((p + q) / 2); };
    return [Math.min(lo, best(il, 1)), Math.max(hi, best(ih, -1))];
  }
  /** Риман қосындысы: n тең бөлік, алғашқы k бөлігі. */
  function riemann(f, a, b, n, way, k) {
    let s = 0;
    const w = (b - a) / n;
    if (way === "simp") { for (let i = 0; i + 1 < n && i < (k == null ? n : k); i += 2) s += w / 3 * (f(a + i * w) + 4 * f(a + (i + 1) * w) + f(a + (i + 2) * w)); return s; }
    for (let i = 0; i < (k == null ? n : k); i++) { const v = WAYS[way || "mid"](f, a + i * w, a + (i + 1) * w); if (ok(v)) s += v; }
    return s;
  }
  /** Қос интеграл: (u, v) торының бейнесі, әр ұяшықтың ауданы суреттің өзінен (төбелерінен) өлшенеді. */
  function cells(d, B, n, each, k) {
    const f = d.f === 1 ? null : B.F(d.f, "x", "y"), lo = B.F(d.lo, d.u), hi = B.F(d.hi, d.u), X = d.X ? B.F(d.X, d.u, d.v) : d.u === "x" ? (u) => u : (u, v) => v, Y = d.Y ? B.F(d.Y, d.u, d.v) : d.u === "x" ? (u, v) => v : (u) => u, du = (d.b - d.a) / n;
    const m = !d.X ? 1 : n <= 14 ? 6 : n <= 30 ? 3 : 1;      // алмастыруда қабырға қисық: бірнеше нүктемен
    let sum = 0;
    for (let i = 0; i < (k == null ? n : k); i++) {
      const u0 = d.a + i * du, u1 = u0 + du, l0 = lo(u0), h0 = hi(u0), l1 = lo(u1), h1 = hi(u1);
      for (let j = 0; j < n; j++) {
        const p = j / n, q = (j + 1) / n, a = [u0, l0 + (h0 - l0) * p], b = [u1, l1 + (h1 - l1) * p], c = [u1, l1 + (h1 - l1) * q], e = [u0, l0 + (h0 - l0) * q], um = (u0 + u1) / 2, vm = (a[1] + b[1] + c[1] + e[1]) / 4;
        const poly = [], side = (q, w) => { for (let g = 0; g < m; g++) { const s = g / m, uu = q[0] + (w[0] - q[0]) * s, vv = q[1] + (w[1] - q[1]) * s; poly.push(X(uu, vv), Y(uu, vv)); } }; side(a, b); side(b, c); side(c, e); side(e, a); const S = Math.abs(shoe(poly)), val = f ? f(X(um, vm), Y(um, vm)) : 1;
        if (ok(S) && ok(val)) sum += S * val;
        if (each) each(poly, val, i, j);
      }
    }
    return sum;
  }
  /** Түзу немесе қисық бойынан P нүктесіне ең жақын жер. */
  function nearest(p, tr, a, b) {
    let best = a, m = Infinity;
    const d = (t) => { const q = tr(t); return Math.hypot(q[0] - p[0], q[1] - p[1]); }, N = 600;
    for (let i = 0; i <= N; i++) { const t = a + (b - a) * i / N, v = d(t); if (v < m) { m = v; best = t; } }
    let l = Math.max(a, best - (b - a) / N), r = Math.min(b, best + (b - a) / N);
    for (let i = 0; i < 60; i++) { const u = l + (r - l) / 3, w = r - (r - l) / 3; if (d(u) < d(w)) r = w; else l = u; }
    return [(l + r) / 2, d((l + r) / 2)];
  }
  /** Үш нүкте арқылы өтетін шеңбер: [cx, cy, r]. */
  function circum(a, b, c) {
    const x = b[0] - a[0], y = b[1] - a[1], u = c[0] - a[0], v = c[1] - a[1], D = 2 * (x * v - y * u);
    if (Math.abs(D) < 1e-14) return [NaN, NaN, Infinity];
    const p = (v * (x * x + y * y) - y * (u * u + v * v)) / D, q = (x * (u * u + v * v) - u * (x * x + y * y)) / D;
    return [a[0] + p, a[1] + q, Math.hypot(p, q)];
  }
  const cis = (r, t) => [r * Math.cos(t), r * Math.sin(t)], mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], arg = (z) => Math.atan2(z[1], z[0]);
  /** Анықталмаған (меншіксіз) интегралдың кесілген бөлігі: s - шекке жақындау реті 0, 1, 2 … */
  const CUT = { inf: [2, 3, 5, 8, 12, 20, 50, 100, 1000, 1e4, 1e6], sing: [.5, .3, .2, .1, .05, .02, .01, 1e-3, 1e-4, 1e-6, 1e-9] };
  const cutEnds = (d, i) => [d.ca === "inf" ? Math.min(d.b, 0) - CUT.inf[i] * d.sc : d.ca ? d.a + (d.b - d.a) * CUT.sing[i] : d.a, d.cb === "inf" ? Math.max(d.a === -Infinity || d.ca === "inf" ? 0 : d.a, 0) + CUT.inf[i] * d.sc : d.cb ? d.b - (d.b - d.a) * CUT.sing[i] : d.b];

  /** Суреттен өлшенетін шамалар: (бөлік, n, B) -> сан; n = 0 - ең дәл мәні. */
  const GAUGE = {
    area(d, n, B) { const f = B.F(d.f, d.v), g = B.F(d.g || 0, d.v), D = (x) => f(x) - g(x); return n ? riemann((x) => Math.abs(D(x)), d.a, d.b, n) : quadAbs(D, d.a, d.b); },
    int(d, n, B) {
      const f = B.F(d.f, d.v), s = d.neg ? -1 : 1;
      if (d.ca || d.cb) { const [a, b] = n ? cutEnds(d, n - 1) : [d.ca === "inf" ? -Infinity : d.a, d.cb === "inf" ? Infinity : d.b]; return s * quad(f, a, b); }
      return s * (n ? riemann(f, d.a, d.b, n, d.how) : d.how === "simp" || d.how === "trap" ? riemann(f, d.a, d.b, 4096, d.how) : [d.a, ...(d.br || []), d.b].reduce((m, x, i, all) => (i ? m + quad(f, all[i - 1], x) : 0), 0));
    },
    dbl(d, n, B) {
      if (n) return cells(d, B, n);
      const f = d.f === 1 ? () => 1 : B.F(d.f, "x", "y"), lo = B.F(d.lo, d.u), hi = B.F(d.hi, d.u), X = d.X ? B.F(d.X, d.u, d.v) : null, Y = d.Y ? B.F(d.Y, d.u, d.v) : null, J = (u, v) => { const h = 1e-5, a = (g) => [(g(u + h, v) - g(u - h, v)) / 2 / h, (g(u, v + h) - g(u, v - h)) / 2 / h], [p, q] = a(X), [r, s] = a(Y); return Math.abs(p * s - q * r); };
      return quad((u) => quad((v) => (X ? f(X(u, v), Y(u, v)) * J(u, v) : d.u === "x" ? f(u, v) : f(v, u)), lo(u), hi(u)), d.a, d.b);
    },
    sect(d, n, B) { const r = B.F(d.r, d.v), q = B.F(d.q || 0, d.v), g = (t) => (r(t) * r(t) - q(t) * q(t)) / 2; return n ? riemann(g, d.a, d.b, n) : quad(g, d.a, d.b); },
    len(d, n, B) { const p = track(d, B), N = n || 6000; let s = 0, a = p(d.a); for (let i = 1; i <= N; i++) { const b = p(d.a + (d.b - d.a) * i / N), h = Math.hypot(b[0] - a[0], b[1] - a[1]); if (ok(h)) s += h; a = b; } return s; },
    tan(d, n, B) { const p = tanTrack(d, B), o = d.v ? p(d.p) : p(0), h = n ? d.h / n : 1e-5, q = p((d.v ? d.p : 0) + h), w = n ? null : p((d.v ? d.p : 0) - h); return w ? (q[1] - w[1]) / (q[0] - w[0]) : (q[1] - o[1]) / (q[0] - o[0]); },
    osc(d, n, B) { const p = track(d, B), h = n ? d.h / n : 1e-3 * d.h, r = circum(p(d.p - h), p(d.p), p(d.p + h))[2]; return n ? r : (4 * r - circum(p(d.p - 2 * h), p(d.p), p(d.p + 2 * h))[2]) / 3; },
    near(d, n, B) { return nearest(B.XY(d.p)(), track(d, B), d.a, d.b)[1]; },
    con(d) { return d.k === "pa" ? NaN : 2 * d.A; },
    mean(d, n, B) { const f = B.F(d.f, d.v), m = (f(d.b) - f(d.a)) / (d.b - d.a), z = signs((x) => deriv(f, x) - m, d.a, d.b); return z.length ? z[0] : NaN; },
    gauge(d, n, B) {
      const f = B.N(d.f), k = d.kn;
      if (!d.best) return f();
      const keep = B.vals[0], s = d.best === "max" ? -1 : 1, g = (p) => { B.vals[0] = p; return s * f(); };
      let m = Infinity, at = k[0];
      for (let i = 0; i <= 400; i++) { const p = k[0] + (k[1] - k[0]) * i / 400, v = g(p); if (v < m) { m = v; at = p; } }
      let l = Math.max(k[0], at - (k[1] - k[0]) / 400), r = Math.min(k[1], at + (k[1] - k[0]) / 400);
      for (let i = 0; i < 60; i++) { const u = l + (r - l) / 3, w = r - (r - l) / 3; if (g(u) < g(w)) r = w; else l = u; }
      m = Math.min(m, g((l + r) / 2)); B.vals[0] = keep;
      return s * m;
    },
    push: (d) => d.best,
    turn: (d) => Math.hypot(...d.a) * Math.hypot(...d.b),
    pow: (d) => Math.pow(Math.hypot(...d.a), d.m),
    cx: (d) => Math.hypot(num(d.p[0]), num(d.p[1]))
  };
  /** Жанамаға арналған жол: айқын емес қисықта (F = 0) t - доға ұзындығы, градиентке перпендикуляр қадам + Ньютон түзетуі. */
  function tanTrack(d, B) {
    if (d.v) return track(d, B);
    const F = B.F(d.F, "x", "y"), g = (x, y) => { const h = 1e-6 * (1 + Math.abs(x) + Math.abs(y)); return [(F(x + h, y) - F(x - h, y)) / 2 / h, (F(x, y + h) - F(x, y - h)) / 2 / h]; };
    return (s) => {
      let [x, y] = d.p;
      const n = Math.max(1, Math.ceil(Math.abs(s) / (d.h / 60))), h = s / n;
      for (let i = 0; i < n && s; i++) {
        const [a, b] = g(x, y), L = Math.hypot(a, b) || 1, u = x - b / L * h / 2, w = y + a / L * h / 2, [p, q] = g(u, w), M = Math.hypot(p, q) || 1;
        x -= q / M * h; y += p / M * h;
        for (let j = 0; j < 3; j++) { const v = F(x, y), [e, k] = g(x, y), Q = e * e + k * k || 1; x -= v * e / Q; y -= v * k / Q; }
      }
      return [x, y];
    };
  }
  /** Экран оқитын құралға: 4-x^2 -> «4 − x²». */
  const human = (s) => (Array.isArray(s) ? "бөліктерімен берілген функция" : String(s).replace(/\^2\b/g, "²").replace(/\^3\b/g, "³").replace(/sqrt/g, "√").replace(/\*/g, "·").replace(/\bpi\b/g, "π").replace(/(\d)\.(\d)/g, "$1,$2").replace(/-/g, "−"));
  const VARS = ["x", "y", "z", "t", "r", "u", "v", "s", "p", "q", "a", "b", "c", "k", "n", "h", "phi", "theta", "rho"];
  const tidy = (t) => t.replace(/\\left\(([a-z0-9]|\\varphi|\\theta|\\rho|[0-9]+ ?[a-z])\\right\)/g, " $1").replace(/\\cdot (?=\\left|\(|[a-z]|\\(?:sin|cos|tan|ln|sqrt|varphi|theta|mathrm))/g, "").replace(/\\mathrm\{(phi|theta|rho)\}|\b(phi|theta|rho)\b(?!\})/g, (_, u, w) => "\\" + ((u || w) === "phi" ? "varphi" : u || w));
  const formula = (s) => { if (typeof s === "number") return fmt(s, 3).replace(",", "{,}").replace("−", "-"); if (Array.isArray(s)) return null; try { return tidy(M().toTeX(M().parse(s, { vars: VARS, long: true }))); } catch (e) { return null; } };

  const LAB = { left: "Сол жақ шетімен алынған қосынды", right: "Оң жақ шетімен алынған қосынды", mid: "Ортасымен алынған қосынды", trap: "Трапециялар қосындысы", simp: "Симпсон қосындысы", lower: "Төменгі қосынды", upper: "Жоғарғы қосынды" };
  const COLS = ["main", "two", "three", "four"];
  /** Бөліктің барлық өрнегі: [[өрнек, айнымалылары], …]. */
  function exprsOf(d) {
    const v = d.v, out = [], put = (vars, ...ks) => ks.forEach((s) => { if (typeof s === "string" || Array.isArray(s) && Array.isArray(s[0])) out.push([s, vars]); }), xy = (p) => Array.isArray(p) && put([], ...p);
    switch (d.t) {
      case "imp": put(["x", "y"], d.f); break;
      case "reg": put(["x", "y"], ...d.g); break;
      case "dbl": put(["x", "y"], d.f); [d, ...(d.sw ? d.sw.parts || [d.sw] : [])].forEach((o) => { put([o.u], o.lo, o.hi); put([o.u, o.v], o.X, o.Y); }); break;
      case "line": put([], ...d.e); break;
      case "poly": d.p.forEach(xy); break;
      case "gauge": put([], d.f); break;
      case "fill": put([v], d.f, d.g); put([], d.a, d.b); break;
      case "eps": put([v], d.f); put(["e"], d.d); break;
      case "tan": put(["x", "y"], d.F); put([v], d.f, d.x, d.y, d.r); break;
      default: if (v) put([v], d.f, d.g, d.x, d.y, d.r, d.q); (d.dots || []).forEach(xy); [d.p, d.a, d.b, d.o, d.at].forEach(xy); if (!v) put([], d.r);
    }
    return out;
  }
  add("plane", {
    exprs(data) { const names = (data.it || []).filter((i) => i.t === "knob").map((k) => k.v); return data.it.flatMap((d) => exprsOf(d).map(([s, v]) => [s, [...v, ...names]])); },
    measure(data, n) { const d = data.it.find((q) => GAUGE[q.t] && (q.t !== "gauge" || q.main)); return d ? GAUGE[d.t](d, n, bind(data)) : NaN; }
  });

  if (HAS_DOM) plane();
  function plane() {
  const { h } = window.AO17Pic;
  /** n сырғытпасы + ойнату + өлшем: аудан, қосынды, ұзындық сияқты бөліктердің ортақ басқаруы.
      o: {label, unit: сырғытпа жазуы, max, n, sum(n, t) -> сан, on()} */
  function counter(ctx, d, o) {
    const S = { n: o.n || 8, t: 1 }, list = o.list || nSteps(o.max || 200, o.min || 1), m = ctx.meter({ label: o.label, exact: ctx.data.ex, trail: true, nd: o.nd });
    const upd = () => { m.set(o.sum(S.n, S.t), S.t === 1 ? S.n : null); };
    list.filter((q) => q <= S.n).forEach((q) => m.seed(q, o.sum(q, 1)));
    const pl = ctx.play({ label: o.play || "Бірінен соң бірін қос", dur: o.dur || 2800, t: 1, on(t) { S.t = t; if (o.on) o.on(t); upd(); } });
    S.stop = () => { pl.stop(); S.t = 1; };
    S.sl = ctx.slider({ label: o.unit, list, value: S.n, show: (v) => String(v), on(v) { S.stop(); S.n = v; upd(); } });
    S.meter = m; S.upd = upd;
    upd();
    return S;
  }
  const seg2 = (up, s, p, q) => (up ? [p, s, q, s] : [s, p, s, q]);
  /** Айқын қисық екі түсті: [a, b] ішінде қанық, сыртында солғын. */
  function curveIn(P, f, d, a, c, w) {
    const up = d.v === "y", [w0, w1] = up ? [P.y0, P.y1] : [P.x0, P.x1], A = Math.max(w0, d.a), Z = Math.min(w1, d.b);
    if (w0 < A) P.path(P.graph(f, w0, A, up), { c, a: .38 * a, w: 1.8 });
    if (Z < w1) P.path(P.graph(f, Z, w1, up), { c, a: .38 * a, w: 1.8 });
    if (A < Z) P.path(P.graph(f, A, Z, up), { c, a, w: w || 3.2 });
  }
  const named = (d, k) => (d.l ? d.l : (() => { const t = formula(d[k]); return t && t.length < 46 ? (d.v === "y" ? "x=" : d.v === "x" ? "y=" : "") + t : null; })());

  const PART = {
    /* ---- қисықтар мен фигуралар ---- */
    curve(d, ctx, P, B) {
      const f = B.F(d.f, d.v), up = d.v === "y", A0 = d.a == null ? -Infinity : d.a, B0 = d.b == null ? Infinity : d.b, lab = named(d, "f"), dots = (d.dots || []).map((q) => [B.XY(q), q[2]]);
      return {
        tell: (up ? "x = " : "y = ") + human(d.f) + " қисығы", way: { p: (t) => (up ? [f(t), t] : [t, f(t)]), v: d.v, r: () => (up ? [Math.max(A0, P.y0), Math.min(B0, P.y1)] : [Math.max(A0, P.x0), Math.min(B0, P.x1)]) },
        draw(a, lit, s) {
          const [w0, w1] = up ? [P.y0, P.y1] : [P.x0, P.x1], A = Math.max(w0, A0), Z = Math.min(w1, B0);
          if (A < Z) P.path(P.graph(f, A, Z, up), { c: d.c, a, w: 3.1 + 1.2 * lit, dash: d.dash });
          dots.forEach(([p, o]) => { const q = p(); P.dot(q[0], q[1], { c: d.c, a, hole: !!o, r: 4.6 }); });
          if (lab) P.tagOn("l" + d.i, f, A, Z, up, { t: lab, c: d.c, a: s });
        }
      };
    },
    par(d, ctx, P, B) {   // параметрлік не полярлық қисық; run: бойымен нүкте жүреді
      const p = track(d, B); let t = d.a + (d.b - d.a) * (d.run ? .16 : 0);
      if (d.run) ctx.play({ label: "Нүктені жүргіз", dur: 5200, t: .16, on(q) { t = d.a + (d.b - d.a) * q; tell(); } });
      const tell = () => { const q = p(t); ctx.note(`$${d.v === "phi" ? "\\varphi" : d.v}=${num2(t)}$ болғанда нүкте $(${num2(q[0])};\\ ${num2(q[1])})$ орнында`); };
      if (d.run) { ctx.slider({ label: "$" + (d.v === "phi" ? "\\varphi" : d.v) + "$", min: d.a, max: d.b, value: t, show: (v) => fmt(v, 2), on(v) { t = v; tell(); } }); tell(); }
      return {
        tell: d.r != null ? "полярлық қисық r = " + human(d.r) : `параметрлік қисық x = ${human(d.x)}, y = ${human(d.y)}`, way: { p, v: d.v, r: () => [d.a, d.b] },
        draw(a, lit, s) {
          const line = P.trackPath(p, d.a, d.run ? t : d.b, B.names.length ? null : d);
          if (d.run) P.path(P.trackPath(p, d.a, d.b, d), { c: d.c, a: .32 * a, w: 2 });
          P.path(line, { c: d.c, a, w: 3.1 + 1.2 * lit, dash: d.dash });
          if (d.dir || d.run) P.along(p, d.a, d.b, { c: d.c, a: d.run ? .5 * a : a });
          if (d.run) { const q = p(t), e = (d.b - d.a) * 1e-4, u = p(t + e), w = p(t - e), vx = (u[0] - w[0]) / 2 / e, vy = (u[1] - w[1]) / 2 / e, L = Math.hypot(vx * P.ux, vy * P.uy); if (d.r != null) P.seg(0, 0, q[0], q[1], { c: "ink", a: .7 * a, w: 1.6, dash: true }); if (L > 1) { const z = Math.min(90, .28 * P.W) * P.k / L; P.arrow(q[0], q[1], q[0] + vx * z, q[1] + vy * z, { c: "two", a, w: 2.6 }); } P.grip("run" + d.i, { x: q[0], y: q[1], c: "ink", a: s, aria: "Қисық бойындағы нүкте", text: d.v + " = " + fmt(t, 2), step: (P.x1 - P.x0) / 60, move(x, y) { t = P.hit(p, d.a, d.b, x, y, t); tell(); } }); }
          if (d.l) { const q = p(d.a + (d.b - d.a) * .3); P.tag("l" + d.i, { x: q[0], y: q[1], t: d.l, c: d.c, a: s }); }
        }
      };
    },
    imp(d, ctx, P, B) {   // F(x, y) = 0
      const F = B.F(d.f, "x", "y"), C = P.world((w) => contour(F, w, P.phone ? 90 : 130, P.phone ? 78 : 84), B);
      return { tell: human(d.f) + " = 0 қисығы", draw(a, lit, s) { const L = C.get(); P.path(L, { c: d.c, a, w: 3.1 + 1.2 * lit, dash: d.dash }); if (d.l && L.length) { const q = P.spot(L); if (q) P.tag("l" + d.i, { x: q[0], y: q[1], t: d.l, c: d.c, a: s }); } } };
    },
    line(d, ctx, P, B) {   // ax + by + c = 0
      const e = d.e.map(B.N);
      return {
        tell: d.l ? null : "түзу", draw(a, lit, s) {
          const [p, q, r] = e.map((f) => f()), v = Math.abs(p) * P.uy > Math.abs(q) * P.ux, A = v ? [-(q * P.y0 + r) / p, P.y0] : [P.x0, -(p * P.x0 + r) / q], Z = v ? [-(q * P.y1 + r) / p, P.y1] : [P.x1, -(p * P.x1 + r) / q];
          P.seg(A[0], A[1], Z[0], Z[1], { c: d.c, a: a * (d.as ? .8 : 1), w: (d.as ? 1.8 : 2.8) + 1.2 * lit, dash: d.dash || d.as });
          if (d.l) for (const m of [.84, .16, .7, .3, .5]) { const x = A[0] + (Z[0] - A[0]) * m, y = A[1] + (Z[1] - A[1]) * m; if (P.inside(x, y, 24)) { P.tag("l" + d.i, { x, y, t: d.l, c: d.c, a: s }); break; } }
        }
      };
    },
    pt(d, ctx, P, B) {
      const p = B.XY(d.p);
      return { tell: (d.l ? speak(d.l) + " " : "") + "нүктесі", draw(a, lit, s) { const [x, y] = p(); P.dot(x, y, { c: d.c, a, r: 5.6 + 2 * lit, hole: d.hole }); if (d.l) P.tag("l" + d.i, { x, y, t: d.l, c: d.c, a: s, gap: 9, p: 2 }); } };
    },
    vec(d, ctx, P, B) {
      const A = B.XY(d.a), Z = B.XY(d.b);
      return { tell: (d.l ? speak(d.l) + " " : "") + "векторы", draw(a, lit, s) { const [x, y] = A(), [u, w] = Z(); P.arrow(x, y, u, w, { c: d.c, a, w: 2.8 + 1.2 * lit, dash: d.dash }); if (d.l) P.tag("l" + d.i, { x: x + (u - x) * .62, y: y + (w - y) * .62, t: d.l, c: d.c, a: s, gap: 7, p: 2 }); } };
    },
    seg(d, ctx, P, B) {
      const A = B.XY(d.a), Z = B.XY(d.b);
      return { draw(a, lit, s) { const [x, y] = A(), [u, w] = Z(); P.seg(x, y, u, w, { c: d.c, a, w: 2.4 + 1.2 * lit, dash: d.dash }); if (d.l) P.tag("l" + d.i, { x: (x + u) / 2, y: (y + w) / 2, t: d.l, c: d.c, a: s, gap: 6, p: 1 }); } };
    },
    poly(d, ctx, P, B) {
      const p = d.p.map(B.XY);
      return { tell: ["", "", "", "үшбұрыш", "төртбұрыш"][p.length] || "көпбұрыш", draw(a, lit, s) { const q = p.map((f) => f()).flat(); if (d.fill) P.fill(q, { c: d.c, a: (.15 + .07 * lit) * a }); P.path(q, { c: d.c, a, w: 2.6 + 1.2 * lit, close: !d.open, dash: d.dash }); if (d.l) { let x = 0, y = 0; for (let i = 0; i < q.length; i += 2) { x += q[i]; y += q[i + 1]; } P.tag("l" + d.i, { x: x / p.length, y: y / p.length, t: d.l, c: d.c, a: s, gap: 0 }); } } };
    },
    circ(d, ctx, P, B) {
      const p = B.XY(d.p), r = B.N(d.r);
      return { tell: "шеңбер", draw(a, lit, s) { const [x, y] = p(), q = r(); P.circle(x, y, q, { c: d.c, a, w: 2.8 + 1.2 * lit, dash: d.dash, fill: d.fill ? .15 * a : 0 }); if (d.l) P.tag("l" + d.i, { x: x + q * Math.SQRT1_2, y: y + q * Math.SQRT1_2, t: d.l, c: d.c, a: s }); } };
    },
    ang(d, ctx, P, B) {   // AOB бұрышы
      const A = B.XY(d.a), O = B.XY(d.o), Z = B.XY(d.b);
      return { draw(a, lit, s) {
        const [ox, oy] = O(), p = A(), q = Z(), t0 = arg([p[0] - ox, p[1] - oy]); let w = arg([q[0] - ox, q[1] - oy]) - t0;
        if (d.full) { while (w <= 0) w += 2 * Math.PI; } else { while (w <= -Math.PI) w += 2 * Math.PI; while (w > Math.PI) w -= 2 * Math.PI; }
        const R = (d.rad || 30) * P.k / P.ux, m = t0 + w / 2;
        if (Math.abs(Math.abs(w) - Math.PI / 2) < 1e-6 && !d.full) { const k = R * .55, u = cis(k, t0), v = cis(k, t0 + w); P.path([ox + u[0], oy + u[1], ox + u[0] + v[0], oy + u[1] + v[1], ox + v[0], oy + v[1]], { c: d.c, a, w: 2 }); }
        else { P.circle(ox, oy, R, { c: d.c, a, w: 2.2 + lit, fill: 0 }, t0, t0 + w); P.fill([ox, oy, ...arcPts(ox, oy, R, t0, t0 + w)], { c: d.c, a: .14 * a }); }
        if (d.l) P.tag("l" + d.i, { x: ox + R * 1.12 * Math.cos(m), y: oy + R * 1.12 * Math.sin(m), t: d.l, c: d.c, a: s, gap: 4, p: 2, at: side8(m) });
      } };
    },
    fill(d, ctx, P, B) {
      const f = B.F(d.f, d.v), g = B.F(d.g || 0, d.v), up = d.v === "y", a0 = B.N(d.a), b0 = B.N(d.b);
      return { draw(a, lit, s) { const A = a0(), Z = b0(); if (!(A < Z)) return; P.fill(P.band(f, g, A, Z, up), { c: d.c, a: (.16 + .08 * lit) * a }); if (d.l) { const m = (A + Z) / 2, q = (f(m) + g(m)) / 2; P.tag("l" + d.i, { x: up ? q : m, y: up ? m : q, t: d.l, c: d.c, a: s, gap: 0 }); } } };
    },
    reg(d, ctx, P, B) {   // теңсіздіктер жүйесі: бәрі орындалатын облыс
      const G = d.g.map((g) => { const f = B.F(g, "x", "y"); return (x, y) => { const v = f(x, y); return ok(v) ? v : -1e-9; }; }), C = P.world((w) => { const nx = P.phone ? 90 : 140, ny = P.phone ? 80 : 90; return { fill: G.map((g) => loops(g, w, nx, ny)), line: G.map((g, i) => contour(g, w, nx, ny).flatMap((l) => split(l, (x, y) => G.every((q, j) => j === i || q(x, y) >= 0)))), mid: middle(G, w) }; }, B);
      return { tell: "облыс: " + (d.s || d.g.map((g) => human(g) + " ≥ 0").join(", ")), draw(a, lit, s) { const r = C.get(); P.blob(r.fill, { c: d.c, a: (.17 + .08 * lit) * a }); r.line.forEach((l, i) => P.path(l, { c: d.c, a, w: 2.7 + 1.2 * lit, dash: d.strict && d.strict[i] })); if (d.l) { const q = r.mid; if (q) P.tag("l" + d.i, { x: q[0], y: q[1], t: d.l, c: d.c, a: s, gap: 0 }); } } };
    },

    /* ---- өлшейтін бөліктер ---- */
    area(d, ctx, P, B) {
      const f = B.F(d.f, d.v), g = B.F(d.g || 0, d.v), up = d.v === "y", D = (x) => Math.abs(f(x) - g(x));
      let x = d.a + (d.b - d.a) * .38;
      const S = counter(ctx, d, { label: "Жолақтардың қосындысы", unit: "Жолақ саны $n$", play: "Жолақтарды бірінен соң бірін қос", sum: (n, t) => riemann(D, d.a, d.b, n, "mid", Math.round(n * t)), on(t) { x = d.a + (d.b - d.a) * clamp(t, 0, 1); } });
      return {
        tell: `${up ? "x" : "y"} = ${human(d.f)} және ${up ? "x" : "y"} = ${human(d.g || 0)} қисықтарының арасындағы фигура, ${d.v} аралығы: ${fmt(d.a)}; ${fmt(d.b)}`,
        measure: () => S.meter.value,
        draw(a, lit, s) {
          const n = S.n, w = (d.b - d.a) / n, N = Math.round(n * S.t), px = w * (up ? P.uy : P.ux), edge = clamp((px - 3) / 9, 0, 1);
          P.fill(P.band(f, g, d.a, d.b, up), { c: d.c, a: (.12 + .08 * lit) * a });
          for (let i = 0; i < N; i++) { const m = d.a + (i + .5) * w, p = g(m), q = f(m), r = up ? [p, m - w / 2, q, m - w / 2, q, m + w / 2, p, m + w / 2] : [m - w / 2, p, m - w / 2, q, m + w / 2, q, m + w / 2, p]; if (!ok(p) || !ok(q)) continue; P.fill(r, { c: d.c, a: .2 * a }); if (edge) P.path(r, { c: d.c, a: .6 * a * edge, w: 1.2, close: true, free: true }); }
          if (d.g) curveIn(P, g, d, a, "two", 3.2 + lit);
          curveIn(P, f, d, a, d.c, 3.2 + lit);
          [d.a, d.b].forEach((q) => { const u = f(q), v = g(q); if (ok(u) && ok(v)) { P.path(seg2(up, q, 0, Math.abs(u) < Math.abs(v) ? u : v), { c: "ink", a: .45 * a, w: 1.3, dash: true, free: true }); P.path(seg2(up, q, v, u), { c: d.c, a: .9 * a, w: 2 }); } });
          const p = g(x), q = f(x);
          if (ok(p) && ok(q)) {
            P.path(seg2(up, x, p, q), { c: "ink", a, w: 3 });
            P.grip("g" + d.i, { x: up ? q : x, y: up ? x : q, c: "ink", axis: up ? "y" : "x", a: s, aria: "Жолақтың орны", text: `${d.v} = ${fmt(x, 2)}, жолақтың ұзындығы ${fmt(D(x), 2)}`, step: (d.b - d.a) / 40, move(X, Y) { x = clamp(up ? Y : X, d.a, d.b); S.stop(); S.upd(); } });
            P.tag("h" + d.i, { x: up ? (p + q) / 2 : x, y: up ? x : (p + q) / 2, t: fmt(D(x), 2).replace(",", "{,}"), c: "ink", at: up ? "n" : "e", a: s, box: true, p: 3 });
          }
          const L = named(d, "f"), G = d.g ? named({ v: d.v, g: d.g, l: d.lg }, "g") : null;
          if (L) P.tagOn("l" + d.i, f, d.a, d.b, up, { t: L, c: d.c, a: s });
          if (G) P.tagOn("m" + d.i, g, d.a, d.b, up, { t: G, c: "two", a: s, at: up ? "w" : "se" }, true);
        }
      };
    },
    int(d, ctx, P, B) {
      const f = B.F(d.f, d.v), up = d.v === "y", cut = d.ca || d.cb, F = (x) => { const v = f(x); return ok(v) ? v : 0; };
      if (cut) return improper(d, ctx, P, B, f);
      const simp = d.how === "simp", ways = d.ways || [d.how || "mid"]; let way = ways[0];
      const two = d.how === "darb", sg = d.neg ? -1 : 1;
      if (ways.length > 1) ctx.choice("Нүктені таңдау", ways.map((w) => [w, { left: "Сол шеті", right: "Оң шеті", mid: "Ортасы", trap: "Трапеция", simp: "Симпсон" }[w]]), way, (w) => { way = w; S.stop(); S.meter.clear(); S.upd(); });
      const m2 = two ? ctx.meter({ label: LAB.lower, exact: null, trail: false }) : null;
      const S = counter(ctx, d, { label: two ? LAB.upper : d.how || ways.length > 1 ? "Қосынды" : "Таңбалы ауданы", unit: "Бөлік саны $n$", play: "Бөліктерді бірінен соң бірін қос", min: simp ? 2 : 1, list: simp ? nSteps(200, 1).filter((q) => q % 2 === 0) : null, n: d.n0 || (simp ? 4 : 8),
        sum: (n, t) => { const k = Math.round(n * t); if (m2) m2.set(sg * riemann(F, d.a, d.b, n, "lower", k)); return sg * riemann(F, d.a, d.b, n, two ? "upper" : simp ? "simp" : way, k); } });
      return {
        tell: `${human(d.f)} функциясының графигі, ${d.v} аралығы: ${fmt(d.a)}; ${fmt(d.b)}`, measure: () => S.meter.value,
        draw(a, lit, s) {
          const n = S.n, w = (d.b - d.a) / n, N = Math.round(n * S.t), edge = clamp((w * (up ? P.uy : P.ux) - 3) / 9, 0, 1), cuts = [d.a, ...signs(f, d.a, d.b), d.b];
          cuts.slice(1).forEach((z, i) => { const y0 = cuts[i], neg = F((y0 + z) / 2) < 0, b = P.band(f, () => 0, y0, z, up); P.fill(b, { c: neg ? "two" : "main", a: (.13 + .08 * lit) * a }); if (neg) P.hatch(b, { c: "two", a: .3 * a }); });
          for (let i = 0; i < N; i++) {
            const x0 = d.a + i * w, x1 = x0 + w, put = (v, k, line) => { if (!ok(v)) return; const c = v < 0 ? "two" : "main", r = up ? [0, x0, v, x0, v, x1, 0, x1] : [x0, 0, x0, v, x1, v, x1, 0]; P.fill(r, { c, a: k * a }); if (line && edge) P.path(r, { c, a: .65 * a * edge, w: 1.25, close: true, free: true }); };
            if (simp) { if (i % 2 || i + 1 >= n) continue; const p = [F(x0), F(x1), F(x1 + w)], q = [x0, 0]; for (let j = 0; j <= 16; j++) { const e = j / 8 - 1; q.push(x1 + e * w, p[1] + (p[2] - p[0]) / 2 * e + (p[0] + p[2] - 2 * p[1]) / 2 * e * e); } q.push(x1 + w, 0); P.fill(q, { c: "main", a: .2 * a }); P.path(q, { c: "main", a: .7 * a * edge, w: 1.4, close: true, free: true }); continue; }
            if (two) { const [lo, hi] = ends(F, x0, x1); put(hi, .13, true); put(lo, .22, true); continue; }
            if (way === "trap") { const p = F(x0), q = F(x1), r = [x0, 0, x0, p, x1, q, x1, 0]; P.fill(r, { c: p + q < 0 ? "two" : "main", a: .2 * a }); if (edge) P.path(r, { c: p + q < 0 ? "two" : "main", a: .65 * a * edge, w: 1.25, close: true, free: true }); continue; }
            put(F(way === "left" ? x0 : way === "right" ? x1 : (x0 + x1) / 2), .2, true);
          }
          curveIn(P, f, d, a, "main", 3.2 + lit);
          if (n <= 40 && !two && edge) for (let i = 0; i < N; i++) (simp || way === "trap" ? [0, 1] : [way === "left" ? 0 : way === "right" ? 1 : .5]).forEach((q) => { const x = d.a + (i + q) * w; P.dot(up ? F(x) : x, up ? x : F(x), { c: "main", a, r: 3 }); });
          const L = named(d, "f"); if (L) P.tagOn("l" + d.i, f, d.a, d.b, up, { t: L, c: "main", a: s });
          if (cuts.length > 2) cuts.slice(1).forEach((z, i) => { if (i > 5) return; const y0 = cuts[i], v = quad(F, y0, z), m = (y0 + z) / 2, q = F(m) * .45; P.tag("s" + d.i + i, { x: up ? q : m, y: up ? m : q, t: ctx.solved ? (v < 0 ? "-" : "+") + num2(Math.abs(v)) : v < 0 ? "-" : "+", c: v < 0 ? "two" : "main", gap: -9, at: "n", stick: true, box: true, a: s }); });
        }
      };
    },
    dbl(d, ctx, P, B) { return double([d], ctx, P, B); },
    sect(d, ctx, P, B) {
      const r = B.F(d.r, d.v), q = B.F(d.q || 0, d.v), g = (t) => (r(t) * r(t) - q(t) * q(t)) / 2; let t = d.a + (d.b - d.a) * .3;
      const S = counter(ctx, d, { label: "Секторлардың қосындысы", unit: "Сектор саны $n$", play: "Секторларды бірінен соң бірін қос", n: 12, sum: (n, k) => riemann(g, d.a, d.b, n, "mid", Math.round(n * k)), on(k) { t = d.a + (d.b - d.a) * k; } });
      return {
        tell: "r = " + human(d.r) + " полярлық қисығымен шектелген сектор", measure: () => S.meter.value,
        draw(a, lit, s) {
          const n = S.n, w = (d.b - d.a) / n, N = Math.round(n * S.t), out = track(d, B), inn = track({ v: d.v, r: d.q || 0 }, B), ring = (t0, t1, A, C) => { const k = Math.max(3, Math.ceil((t1 - t0) * 24)), p = []; for (let i = 0; i <= k; i++) { const u = t0 + (t1 - t0) * i / k, R = A(u); p.push(R * Math.cos(u), R * Math.sin(u)); } for (let i = k; i >= 0; i--) { const u = t0 + (t1 - t0) * i / k, R = C(u); p.push(R * Math.cos(u), R * Math.sin(u)); } return p; };
          P.fill(ring(d.a, d.b, r, q), { a: (.12 + .08 * lit) * a });
          const big = Math.max(...[.1, .3, .5, .7, .9].map((e) => Math.abs(r(d.a + (d.b - d.a) * e)) || 0)), edge = clamp((big * w * P.ux - 1) / 7, 0, 1);
          for (let i = 0; i < N; i++) { const m = d.a + (i + .5) * w, R = r(m), Q = q(m), p = ring(m - w / 2, m + w / 2, () => R, () => Q); P.fill(p, { a: .2 * a }); if (edge) P.path(p, { a: .6 * a * edge, w: 1.2, close: true, free: true }); }
          if (d.q) P.path(P.trackPath(inn, d.a, d.b, null), { c: "two", a, w: 3 + lit });
          P.path(P.trackPath(out, d.a, d.b, null), { a, w: 3.2 + lit });
          const R = r(t), Q = q(t), c = Math.cos(t), e = Math.sin(t);
          P.seg(Q * c, Q * e, R * c, R * e, { c: "ink", a, w: 3 }); if (d.q) P.seg(0, 0, Q * c, Q * e, { c: "ink", a: .5 * a, w: 1.4, dash: true });
          P.grip("g" + d.i, { x: R * c, y: R * e, c: "ink", a: s, aria: "Полярлық радиус", text: `бұрышы ${fmt(t, 2)}, радиусы ${fmt(R, 2)}`, step: (P.x1 - P.x0) / 60, move(x, y) { t = P.hit(out, d.a, d.b, x, y, t); S.stop(); S.upd(); } });
          P.tag("h" + d.i, { x: (R + Q) / 2 * c, y: (R + Q) / 2 * e, t: "r=" + fmt(R, 2).replace(",", "{,}").replace("−", "-"), c: "ink", box: true, a: s, p: 3 });
          const L = d.l || (formula(d.r) ? "r=" + formula(d.r) : null); if (L) { const z = out(d.a + (d.b - d.a) * .72); P.tag("l" + d.i, { x: z[0], y: z[1], t: L, c: "main", a: s }); }
        }
      };
    },
    len(d, ctx, P, B) {
      const p = track(d, B), up = d.v === "y" && d.f != null;
      const S = counter(ctx, d, { label: "Сынықтың ұзындығы", unit: "Буын саны $n$", play: "Буындарды бірінен соң бірін қос", n: 4, sum: (n, t) => { let s = 0, a = p(d.a); for (let i = 1; i <= Math.round(n * t); i++) { const b = p(d.a + (d.b - d.a) * i / n), l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (ok(l)) s += l; a = b; } return s; } });
      return {
        tell: "қисық доғасы және оған іштей сызылған сынық", measure: () => S.meter.value,
        draw(a, lit, s) {
          if (d.f != null) { const f = B.F(d.f, d.v); curveIn(P, f, d, a, "main", 5 + lit); } else P.path(P.trackPath(p, d.a, d.b, d), { a: .9 * a, w: 5 + lit });
          const N = Math.round(S.n * S.t), q = []; for (let i = 0; i <= N; i++) q.push(...p(d.a + (d.b - d.a) * i / S.n));
          if (q.length > 3) P.path(q, { c: "ink", a, w: 2 });
          if (S.n <= 50) for (let i = 0; i < q.length; i += 2) P.dot(q[i], q[i + 1], { c: "ink", a, r: S.n > 20 ? 2.4 : 3.8 });
          const L = d.f != null ? named(d, "f") : d.l; if (L) { if (d.f != null) P.tagOn("l" + d.i, B.F(d.f, d.v), d.a, d.b, up, { t: L, c: "main", a: s }); else { const z = p(d.a + (d.b - d.a) * .3); P.tag("l" + d.i, { x: z[0], y: z[1], t: L, c: "main", a: s }); } }
        }
      };
    },
    tan(d, ctx, P, B) {
      const p = tanTrack(d, B), t0 = d.v ? d.p : 0, O = p(t0), H = d.h; let q = 1, sl = null;   // q: екінші нүктенің қашықтығы, H-тың үлесі
      const m = ctx.meter({ label: "Қиюшының бұрыштық коэффициенті", exact: ctx.data.ex, trail: true }), k = () => { const z = p(t0 + H * q); return (z[1] - O[1]) / (z[0] - O[0]); }, set = (v) => { q = Math.abs(v) < .002 ? (v < 0 ? -.002 : .002) : v; if (sl) sl.set(Math.abs(q)); m.set(k(), Math.round(1 / Math.abs(q) * 10) / 10); };
      ctx.play({ label: "Екінші нүктені жақындат", dur: 3200, on(t) { set(Math.max(.002, Math.pow(1 - t, 2.2))); } });
      sl = ctx.slider({ label: "Нүктелердің арасы", list: [1, .8, .6, .45, .3, .2, .12, .07, .04, .02, .01, .005, .002], value: 1, show: () => fmt(Math.abs(p(t0 + H * q)[0] - O[0]), 3), on(v) { set(v * (q < 0 ? -1 : 1)); } });
      set(1);
      const base = d.v ? PART[d.f != null ? "curve" : "par"]({ ...d, a: d.f != null ? d.A : d.A, b: d.B, i: "t" + d.i, c: "main" }, { slider() {}, play() {}, note() {} }, P, B) : PART.imp({ f: d.F, c: "main", i: "t" + d.i, l: d.l }, ctx, P, B);
      return {
        tell: "қисық, оның берілген нүктесі және сол нүкте арқылы өтетін қиюшы", measure: () => m.value,
        draw(a, lit, s) {
          const Z = p(t0 + H * q), dx = Z[0] - O[0], dy = Z[1] - O[1], far = (P.x1 - P.x0 + (P.y1 - P.y0)) * 2, L = Math.hypot(dx, dy) || 1, near = Math.abs(q) < .03, u = [dx / L * far, dy / L * far], big = Math.abs(dx) * P.ux > 34;
          base.draw(a, lit, s);
          if (big) { P.path([O[0], O[1], Z[0], O[1], Z[0], Z[1]], { c: "two", a: .9 * a, w: 1.8, dash: true }); P.tag("dx" + d.i, { x: (O[0] + Z[0]) / 2, y: O[1], t: "\\Delta x=" + num2(dx), c: "two", a: s, at: dy > 0 ? "s" : "n" }); P.tag("dy" + d.i, { x: Z[0], y: (O[1] + Z[1]) / 2, t: "\\Delta y=" + num2(dy), c: "two", a: s, at: dx > 0 ? "e" : "w" }); }
          if (dx || dy) P.seg(O[0] - u[0], O[1] - u[1], O[0] + u[0], O[1] + u[1], { c: near ? "three" : "ink", a, w: near ? 3 : 2.2 });
          if (d.nrm && (near || ctx.solved) && ctx.data.ex) { const g = GAUGE.tan(d, 0, B), w = Math.hypot(1, g); P.seg(O[0] + g / w * far, O[1] - far / w, O[0] - g / w * far, O[1] + far / w, { c: "four", a, w: 2.4, dash: true }); }
          P.dot(O[0], O[1], { c: "main", a, r: 6 }); if (d.pl) P.tag("p" + d.i, { x: O[0], y: O[1], t: d.pl, c: "main", a: s, p: 2 });
          P.grip("g" + d.i, { x: Z[0], y: Z[1], c: "two", a: s, aria: "Қиюшының екінші нүктесі", text: "қашықтығы " + fmt(Math.abs(dx), 3), step: (P.x1 - P.x0) / 80, move(x, y) { let v = (P.hit(p, t0 - H * 1.6, t0 + H * 1.6, x, y, t0 + H * q) - t0) / H; set(v); } });
        }
      };
    },
    osc(d, ctx, P, B) {
      const p = track(d, B), O = p(d.p); let q = 1, sl = null;
      const m = ctx.meter({ label: "Үш нүктеден өтетін шеңбердің радиусы", exact: ctx.data.ex, trail: true }), C = () => circum(p(d.p - d.h * q), O, p(d.p + d.h * q)), set = (v) => { q = clamp(Math.abs(v), .02, 1.6); if (sl) sl.set(q); m.set(C()[2], Math.round(10 / q) / 10); };
      ctx.play({ label: "Үш нүктені жақындат", dur: 3200, on(t) { set(Math.max(.02, Math.pow(1 - t, 2))); } });
      sl = ctx.slider({ label: "Нүктелердің арасы", list: [1, .8, .6, .45, .3, .2, .12, .07, .04, .02], value: 1, show: () => fmt(d.h * q, 3), on: set });
      set(1);
      return { tell: "қисық және оның үш нүктесі арқылы өтетін шеңбер", measure: () => m.value, draw(a, lit, s) {
        const [x, y, r] = C(), A = p(d.p - d.h * q), Z = p(d.p + d.h * q);
        P.path(P.trackPath(p, d.a, d.b, d), { a, w: 3.4 + lit });
        if (ok(r) && r < 1e4) { P.circle(x, y, r, { c: "two", a, w: 2.6, fill: .1 * a }); P.seg(x, y, O[0], O[1], { c: "two", a: .8 * a, w: 1.6, dash: true }); P.dot(x, y, { c: "two", a, r: 4 }); P.tag("r" + d.i, { x: (x + O[0]) / 2, y: (y + O[1]) / 2, t: "R=" + num2(r), c: "two", a: s, box: true, p: 2 }); }
        [A, Z].forEach((w) => P.dot(w[0], w[1], { c: "ink", a, r: 4 })); P.dot(O[0], O[1], { a, r: 6 });
        P.grip("g" + d.i, { x: Z[0], y: Z[1], c: "ink", a: s, aria: "Шеткі нүкте", text: "қашықтығы " + fmt(d.h * q, 3), step: (P.x1 - P.x0) / 80, move(X, Y) { set((P.hit(p, d.p, d.p + d.h * 1.6, X, Y, d.p + d.h * q) - d.p) / d.h); } });
      } };
    },
    near(d, ctx, P, B) {
      const c = B.XY(d.p), p = track(d, B); let t = d.a + (d.b - d.a) * .2, best = Infinity;
      const m = ctx.meter({ label: "Қашықтығы", exact: ctx.data.ex, trail: false }), D = () => { const [x, y] = c(), q = p(t); return Math.hypot(q[0] - x, q[1] - y); }, upd = () => { const v = D(); best = Math.min(best, v); m.set(v); ctx.note(`Осыған дейінгі ең қысқасы: ${fix(best, 4)}`); };
      upd();
      return { tell: "нүкте және қисық бойымен жылжитын екінші нүкте", measure: () => best, draw(a, lit, s) {
        const [x, y] = c(), q = p(t);
        if (d.draw) P.path(P.trackPath(p, d.a, d.b, d), { c: "main", a, w: 3 + lit });
        P.circle(x, y, D(), { c: "two", a: .55 * a, w: 1.5, dash: true }); P.seg(x, y, q[0], q[1], { c: "two", a, w: 3 });
        P.dot(x, y, { c: "two", a, r: 6 }); if (d.l) P.tag("p" + d.i, { x, y, t: d.l, c: "two", a: s, p: 2 });
        P.tag("h" + d.i, { x: (x + q[0]) / 2, y: (y + q[1]) / 2, t: fmt(D(), 2).replace(",", "{,}"), c: "two", a: s, box: true, p: 3 });
        P.grip("g" + d.i, { x: q[0], y: q[1], c: "main", a: s, aria: "Қисықтағы нүкте", text: "қашықтығы " + fmt(D(), 3), step: (P.x1 - P.x0) / 80, move(X, Y) { t = P.hit(p, d.a, d.b, X, Y, t); upd(); } });
      } };
    },
    mean(d, ctx, P, B) {   // Лагранж теоремасы: хордаға параллель жанама
      const f = B.F(d.f, d.v), k = (f(d.b) - f(d.a)) / (d.b - d.a); let c = d.a + (d.b - d.a) * .2;
      const m = ctx.meter({ label: "Нүктенің абсциссасы $c$", exact: ctx.data.ex, nd: 3 }), upd = () => { m.set(c); const g = deriv(f, c); ctx.note(`Жанаманың көлбеуі ${fix(g, 3)}, хорданың көлбеуі ${fix(k, 3)}` + (Math.abs(g - k) < .02 * (1 + Math.abs(k)) ? ": параллель" : "")); };
      upd();
      return { tell: "қисық, оның хордасы және жылжымалы жанама", measure: () => c, draw(a, lit, s) {
        const g = deriv(f, c), y = f(c), w = (P.x1 - P.x0) * .22, same = Math.abs(g - k) < .02 * (1 + Math.abs(k));
        curveIn(P, f, d, a, "main", 3.2 + lit); P.seg(d.a, f(d.a), d.b, f(d.b), { c: "two", a, w: 2.6 }); P.dot(d.a, f(d.a), { c: "two", a }); P.dot(d.b, f(d.b), { c: "two", a });
        P.seg(c - w, y - g * w, c + w, y + g * w, { c: same ? "three" : "ink", a, w: same ? 3.4 : 2.4 }); P.seg(c, 0, c, y, { c: "ink", a: .5 * a, w: 1.4, dash: true });
        P.grip("g" + d.i, { x: c, y, c: "ink", axis: "x", a: s, aria: "Жанасу нүктесі", text: "c = " + fmt(c, 3), step: (d.b - d.a) / 100, move(x) { c = clamp(x, d.a, d.b); upd(); } });
        const L = named(d, "f"); if (L) P.tagOn("l" + d.i, f, d.a, d.b, false, { t: L, c: "main", a: s });
      } };
    },
    eps(d, ctx, P, B) {
      const f = B.F(d.f, d.v), D = d.d ? B.F(d.d, "e") : null, inf = d.p === "oo", dir = inf ? 1 : d.side || 0; let e = d.e;
      const good = (x) => { const v = f(x); return ok(v) && Math.abs(v - d.L) < e; };
      const find = () => {   // ең үлкен δ (не ең кіші N): торшамен аралау, сосын бөліп дәлдеу
        const reach = d.w, scan = (g) => { const N = 1500; let u = 0; for (let i = 1; i <= N; i++) { const r = reach * Math.pow(i / N, 2); if (!g(r)) { let lo = u, hi = r; for (let j = 0; j < 40; j++) { const m = (lo + hi) / 2; if (g(m)) lo = m; else hi = m; } return lo; } u = r; } return reach; };
        if (inf) { let lo = d.x0, last = d.x0; for (let i = 0; i <= 4000; i++) { const x = d.x0 + i / 4000 * (d.x1 * 40 - d.x0); if (!good(x)) last = x; } lo = last; let hi = last + (d.x1 * 40 - d.x0) / 4000; if (last === d.x0 && good(d.x0)) return d.x0; for (let j = 0; j < 40; j++) { const m = (lo + hi) / 2; if (good(m)) hi = m; else lo = m; } return hi; }
        return Math.min(dir >= 0 ? scan((r) => good(d.p + r)) : Infinity, dir <= 0 ? scan((r) => good(d.p - r)) : Infinity);
      };
      let best = find();
      const val = () => (D ? D(e) : best), upd = () => { best = find(); const b = val(), bad = inf ? false : best < 1e-7; ctx.note(bad ? `$\\varepsilon=${num2(e, 3)}$ үшін жарайтын $\\delta$ жоқ` : inf ? `$x>${num2(b, 2)}$ болса, $|f(x)-${brace(d.L)}|<${num2(e, 3)}$` : `$0<|x-${brace(d.p)}|<${num2(b, 4)}$ болса, $|f(x)-${brace(d.L)}|<${num2(e, 3)}$`); m.set(b); };
      const m = ctx.meter({ label: inf ? "Табылған $N$" : D ? "Формула берген $\\delta$" : "Жарайтын ең үлкен $\\delta$", nd: inf ? 2 : 4 });
      const L = [1, .8, .6, .5, .4, .3, .2, .15, .1, .07, .05, .03, .02, .01].map((q) => +(q * d.e).toPrecision(3)), sl = ctx.slider({ label: "$\\varepsilon$", list: L, value: e, show: () => fmt(e, 3), on(v) { e = v; upd(); } });
      upd();
      return {
        tell: `${human(d.f)} функциясының графигі, шегі ${fmt(d.L)}`, measure: val,
        draw(a, lit, s) {
          const b = val(), X0 = inf ? b : dir > 0 ? d.p : d.p - b, X1 = inf ? P.x1 : dir < 0 ? d.p : d.p + b;
          P.fill([P.x0, d.L - e, P.x1, d.L - e, P.x1, d.L + e, P.x0, d.L + e], { c: "two", a: .13 * a }); [d.L - e, d.L + e].forEach((y) => P.seg(P.x0, y, P.x1, y, { c: "two", a, w: 1.7, dash: true, free: true })); P.seg(P.x0, d.L, P.x1, d.L, { c: "two", a: .7 * a, w: 1.2 });
          if (b > 1e-7) { P.fill([X0, P.y0, X1, P.y0, X1, P.y1, X0, P.y1], { c: "three", a: .13 * a }); [X0, X1].forEach((x) => { if (x > P.x0 && x < P.x1) P.seg(x, P.y0, x, P.y1, { c: "three", a, w: 1.7, dash: true, free: true }); }); }
          const [lo, hi] = [P.x0, P.x1], R = P.graph(f, lo, hi); P.path(R, { a: .55 * a, w: 2.4 }); if (b > 1e-7) P.path(P.graph(f, Math.max(lo, X0), Math.min(hi, X1)), { a, w: 5 });
          if (!inf) { const v = f(d.p); P.dot(d.p, d.L, { c: "main", a, hole: !(ok(v) && Math.abs(v - d.L) < 1e-9), r: 5 }); if (ok(v) && Math.abs(v - d.L) > 1e-9) P.dot(d.p, v, { c: "main", a, r: 5 }); }
          const gx = P.ix(P.W * .1);
          P.tag("eb", { px: P.W - 8, py: P.Y(d.L + e), t: "L+\\varepsilon", c: "two", at: "nw", stick: true, gap: 3, a: s }); P.tag("ec", { px: P.W - 8, py: P.Y(d.L - e), t: "L-\\varepsilon", c: "two", at: "sw", stick: true, gap: 3, a: s });
          if (b > 1e-7) P.tag("dd", { x: inf ? b : X1 > d.p ? X1 : X0, py: P.H - 26 * P.k, t: inf ? "N" : X1 > d.p ? "a+\\delta" : "a-\\delta", c: "three", at: "e", a: s, gap: 5 });
          const Lb = named(d, "f"); if (Lb) P.tagOn("l" + d.i, f, lo, hi, false, { t: Lb, c: "main", a: s });
          P.grip("g" + d.i, { x: gx, y: d.L + e, c: "two", axis: "y", a: s, aria: "Эпсилон жолағы", text: "эпсилон " + fmt(e, 3), step: d.e / 50, move(x, y) { e = clamp(Math.abs(y - d.L), d.e * .004, d.e * 1.6); sl.set(e); upd(); } });
        }
      };
    },

    /* ---- конус қималары ---- */
    con(d, ctx, P, B) {
      const R = (x, y) => [d.o[0] + x * Math.cos(d.q) - y * Math.sin(d.q), d.o[1] + x * Math.sin(d.q) + y * Math.cos(d.q)], el = d.k === "el", hy = d.k === "hy", pa = d.k === "pa", A = d.A, b = d.B, c = el ? Math.sqrt(Math.max(0, A * A - b * b)) : hy ? Math.hypot(A, b) : A / 2;   // парабола: y² = 2Ax
      const T = el ? [0, 2 * Math.PI] : pa ? [-d.w, d.w] : [-d.w, d.w], p = el ? (t) => R(A * Math.cos(t), b * Math.sin(t)) : hy ? (t) => R(A * Math.cosh(t), b * Math.sinh(t)) : (t) => R(t * t / 2 / A, t), p2 = hy ? (t) => R(-A * Math.cosh(t), b * Math.sinh(t)) : null;
      const F1 = pa ? R(c, 0) : R(-c, 0), F2 = pa ? null : R(c, 0); let t = el ? 1.05 : .55 * d.w;
      const len = (u, v) => Math.hypot(u[0] - v[0], u[1] - v[1]), foot = () => R(-c, t), upd = () => { const M = p(t); if (pa) { m.set(len(M, F1)); ctx.note(`Директрисаға дейінгі қашықтық та ${fix(len(M, foot()), 4)}`); } else { m.set(el ? len(M, F1) + len(M, F2) : Math.abs(len(M, F1) - len(M, F2))); ctx.note(`$MF_1=${num2(len(M, F1), 3)}$, $MF_2=${num2(len(M, F2), 3)}$`); } };
      const m = ctx.meter({ label: pa ? "$MF$" : el ? "$MF_1+MF_2$" : "$|MF_1-MF_2|$", exact: ctx.data.ex, nd: 4 });
      upd();
      return { tell: el ? "эллипс, оның екі фокусы және жылжымалы нүкте" : hy ? "гипербола, оның екі фокусы, асимптоталары және жылжымалы нүкте" : "парабола, оның фокусы, директрисасы және жылжымалы нүкте", measure: () => m.value, draw(a, lit, s) {
        const M = p(t), far = 4 * (P.x1 - P.x0 + P.y1 - P.y0), fa = a * ctx.show(d.fl), fs = s * ctx.show(d.fl);
        if (hy) [1, -1].forEach((q) => { const u = R(far * A, q * far * b), w = R(-far * A, -q * far * b); P.seg(u[0], u[1], w[0], w[1], { c: "soft", a: .8 * a, w: 1.5, dash: true }); });
        if (pa) { const u = R(-c, far), w = R(-c, -far); P.seg(u[0], u[1], w[0], w[1], { c: "four", a: fa, w: 2, dash: true }); const g = R(-c, d.w * .8); P.tag("dir", { x: g[0], y: g[1], t: "директриса", c: "four", a: fs }); }
        P.path(P.trackPath(p, T[0], T[1], d), { a, w: 3.4 + lit, close: false }); if (p2) P.path(P.trackPath(p2, T[0], T[1], null), { a, w: 3.4 + lit });
        if (fa > 0) { P.seg(M[0], M[1], F1[0], F1[1], { c: "two", a: fa, w: 2.4 }); if (F2) P.seg(M[0], M[1], F2[0], F2[1], { c: "three", a: fa, w: 2.4 }); else { const g = foot(); P.seg(M[0], M[1], g[0], g[1], { c: "four", a: fa, w: 2.4 }); }
          P.dot(F1[0], F1[1], { c: "two", a: fa }); P.tag("f1", { x: F1[0], y: F1[1], t: pa ? "F" : "F_1", c: "two", a: fs, p: 2 }); if (F2) { P.dot(F2[0], F2[1], { c: "three", a: fa }); P.tag("f2", { x: F2[0], y: F2[1], t: "F_2", c: "three", a: fs, p: 2 }); } }
        P.grip("g" + d.i, { x: M[0], y: M[1], c: "ink", a: s, aria: "Қисықтағы М нүктесі", text: `(${fmt(M[0], 2)}; ${fmt(M[1], 2)})`, step: (P.x1 - P.x0) / 80, move(x, y) { t = P.hit(p, T[0], T[1], x, y, t); upd(); } }); P.tag("M", { x: M[0], y: M[1], t: "M", c: "ink", a: s, gap: 12, p: 1 });
        if (d.l) { const z = p(el ? 2.5 : -.7 * d.w); P.tag("l" + d.i, { x: z[0], y: z[1], t: d.l, c: "main", a: s }); }
      } };
    },

    /* ---- комплекс сандар ---- */
    cx(d, ctx, P, B) {   // санның модулі, аргументі, проекциялары; жалғыз болса, өлшейтін M нүктесі бар
      const z = B.XY(d.p), [zx, zy] = z(), R0 = Math.hypot(zx, zy), probe = B.free; B.free = false; let M = [R0 * .62, 0], on = false;
      const m = probe ? ctx.meter({ label: "$|OM|$", exact: ctx.data.ex, nd: 3 }) : null, upd = () => { if (!m) return; const t = arg(M); m.set(Math.hypot(...M)); ctx.note(on ? `$M$ нүктесі $${d.l || "z"}$ санының үстінде: бұрышы $${num2(t * 180 / Math.PI, 1)}^\\circ$` : `$OM$ бұрышы: $${num2(t * 180 / Math.PI, 1)}^\\circ$. $M$ нүктесін $${d.l || "z"}$ санына апар`); };
      upd();
      const arc = (t, r, c, a, lab, s) => { P.circle(0, 0, r, { c, a, w: 2.2 }, 0, t); P.fill([0, 0, ...arcPts(0, 0, r, 0, t)], { c, a: .16 * a }); if (lab) P.tag("a" + d.i, { x: r * 1.1 * Math.cos(t / 2), y: r * 1.1 * Math.sin(t / 2), t: lab, c, a: s, at: side8(t / 2), gap: 4, p: 2 }); };
      return { tell: (d.l ? speak(d.l) + " = " : "") + `комплекс сан, нақты бөлігі ${fmt(zx)}, жорамал бөлігі ${fmt(zy)}`, measure: () => (m ? m.value : R0), draw(a, lit, s) {
        const [x, y] = z(), r = Math.hypot(x, y), t = arg([x, y]), R = Math.min(36 * P.k / P.ux, r * .55);
        P.path([x, 0, x, y, 0, y], { c: "soft", a: .8 * a, w: 1.4, dash: true, free: true }); P.arrow(0, 0, x, y, { c: d.c, a, w: 2.8 + 1.2 * lit });
        if (!probe && d.arg !== 0) arc(t, R, "two", a, d.al, s);
        if (d.rl) P.tag("r" + d.i, { x: x * .56, y: y * .56, t: d.rl, c: d.c, a: s, gap: 6, p: 1 });
        P.dot(x, y, { c: d.c, a, r: 5.6 + 2 * lit }); if (d.l) P.tag("l" + d.i, { x, y, t: d.l, c: d.c, a: s, gap: 11, p: 2 });
        if (probe) {
          arc(arg(M), R, "two", a, d.al, s); P.seg(0, 0, M[0], M[1], { c: "two", a, w: 2.6 }); if (!on) P.tag("M", { x: M[0], y: M[1], t: "M", c: "two", a: s, gap: 12 });
          P.grip("g" + d.i, { x: M[0], y: M[1], c: "two", a: s, aria: "Өлшейтін M нүктесі", text: `қашықтығы ${fmt(Math.hypot(...M), 2)}, бұрышы ${fmt(arg(M) * 180 / Math.PI, 1)} градус`, step: (P.x1 - P.x0) / 60, move(u, w) { on = Math.hypot((u - x) * P.ux, (w - y) * P.uy) < 12 * P.k; M = on ? [x, y] : [u, w]; upd(); } });
        }
      } };
    },
    roots(d, ctx, P, B) {   // n-дәрежелі түбірлер: дұрыс көпбұрыш; дәрежелегенде бәрі w нүктесіне түседі
      const w = d.w, n = d.m, R = Math.hypot(...w), r = Math.pow(R, 1 / n), t0 = arg(w) / n, home = P.home.slice(), Z = Array.from({ length: n }, (_, k) => t0 + 2 * Math.PI * k / n); let e = 1;
      const wide = Math.max(R, r) * 1.25, all = [Math.min(home[0], -wide), Math.max(home[1], wide), Math.min(home[2], -wide), Math.max(home[3], wide)];
      const pl = ctx.play({ label: "Түбірлерді дәрежеге шығар", dur: 3600, on(t) { e = 1 + (n - 1) * (t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t)); sl.set(e); tell(); }, end() {} }), sl = ctx.slider({ label: "Дәреже", min: 1, max: n, value: 1, show: (v) => fmt(v, 1), on(v) { pl.stop(); e = v; tell(); } }), tell = () => { P.win = P._frame(home.map((v, i) => v + (all[i] - v) * (e - 1) / (n - 1))); ctx.note(e > n - .01 ? `$${n}$ нүктенің бәрі бір нүктеге түсті: әрқайсысының $${n}$-дәрежесі $w$ санына тең` : e < 1.01 ? `Көрші түбірлердің арасындағы бұрыш: $360^\\circ:${n}=${num2(360 / n, 2)}^\\circ$` : `Дәрежелегенде бұрыш көбейіп, радиус өзгереді`); };
      tell();
      return { tell: `${n} нүкте, бәрі координаталар басынан бірдей қашықтықта, дұрыс көпбұрыштың төбелерінде`, draw(a, lit, s) {
        const q = Math.pow(r, e), pts = Z.map((t) => cis(q, t * e));
        P.circle(0, 0, r, { c: "two", a: .6 * a * (e > 1.01 ? .5 : 1), w: 1.8, dash: true }); if (e < 1.2) P.path(pts.flat(), { c: d.c, a: a * clamp(1 - (e - 1) * 5, 0, 1) * .9, w: 2.2, close: true });
        Z.forEach((t, k) => { const [x, y] = pts[k]; if (e > 1.01) { const tr = []; for (let i = 0; i <= 60; i++) { const u = 1 + (e - 1) * i / 60; tr.push(...cis(Math.pow(r, u), t * u)); } P.path(tr, { c: COLS[k % 4], a: .45 * a, w: 1.8, free: true }); } P.seg(0, 0, x, y, { c: "soft", a: .7 * a, w: 1.3 }); });
        if (e < 1.01) { const m = t0 + Math.PI / n, g = Math.min(30 * P.k / P.ux, r * .4); P.circle(0, 0, g, { c: "two", a, w: 2 }, t0, t0 + 2 * Math.PI / n); P.tag("an" + d.i, { x: g * 1.1 * Math.cos(m), y: g * 1.1 * Math.sin(m), t: num2(360 / n, 1) + "^\\circ", c: "two", a: s, at: side8(m), gap: 4, p: 1 }); }
        pts.forEach(([x, y], k) => { P.dot(x, y, { c: d.c, a, r: 6 + 2 * lit }); if (e < 1.01) P.tag("z" + d.i + "_" + k, { x, y, t: (d.z || "z") + "_{" + k + "}", c: d.c, a: s, gap: 9, p: 2, at: side8(Z[k]) }); });
        if (e > 1.01) { P.dot(w[0], w[1], { c: "four", a, r: 5, hole: true }); P.tag("w" + d.i, { x: w[0], y: w[1], t: d.wl || "w", c: "four", a: s, gap: 11 }); }
      } };
    },
    turn(d, ctx, P, B) {   // көбейту = бұру + созу
      const [z, w] = [d.a, d.b], R = Math.hypot(...w), T = arg(w), a0 = arg(z), r0 = Math.hypot(...z), out = mul(z, w); let q = 0;
      const show = () => { const u = clamp(q * 2, 0, 1), v = clamp(q * 2 - 1, 0, 1); ctx.note(q < .5 ? `Бұру: $${num2(u * T * 180 / Math.PI, 1)}^\\circ$` : `${R >= 1 ? "Созу" : "Сығу"}: ұзындығы $${num2(r0, 3)}\\cdot ${num2(Math.pow(R, v), 3)}=${num2(r0 * Math.pow(R, v), 3)}$`); };
      const pl = ctx.play({ label: "Алдымен бұр, сосын соз", dur: 3200, on(t) { q = t; sl.set(t); show(); } }), sl = ctx.slider({ label: "Бұру, созу", min: 0, max: 1, value: 0, show: (v) => Math.round(v * 100) + "%", on(v) { pl.stop(); q = v; show(); } });
      show();
      return { tell: `${speak(d.la)} векторы ${speak(d.lb)} санына көбейтілгенде ${fmt(T * 180 / Math.PI, 1)} градусқа бұрылып, ${fmt(R, 3)} есе созылады`, measure: () => r0 * R, draw(a, lit, s) {
        const u = clamp(q * 2, 0, 1), v = clamp(q * 2 - 1, 0, 1), k = Math.pow(R, v), cur = cis(r0 * k, a0 + T * u), one = cis(k, T * u), arc = Math.min(r0, 1e9) * .5;
        P.fill([0, 0, 1, 0, ...z], { c: "two", a: .1 * a }); P.path([0, 0, 1, 0, ...z], { c: "two", a: .5 * a, w: 1.4, close: true, dash: true });
        if (q > 0) { P.fill([0, 0, ...one, ...cur], { c: "main", a: .14 * a }); P.path([0, 0, ...one, ...cur], { c: "main", a: .55 * a, w: 1.6, close: true }); const pts = arcPts(0, 0, arc, a0, a0 + T * u); P.path(pts, { c: "three", a, w: 2.4 }); }
        P.arrow(0, 0, z[0], z[1], { c: "two", a, w: 2.8 }); P.tag("za", { x: z[0], y: z[1], t: d.la, c: "two", a: s, gap: 8, p: 2 });
        const ra = Math.min(30 * P.k / P.ux, R * .5); P.circle(0, 0, ra, { c: "three", a, w: 2.2 }, 0, T); P.fill([0, 0, ...arcPts(0, 0, ra, 0, T)], { c: "three", a: .16 * a });
        P.arrow(0, 0, w[0], w[1], { c: "three", a, w: 2.8 }); P.tag("zb", { x: w[0], y: w[1], t: d.lb, c: "three", a: s, gap: 8, p: 2 });
        if (q > 0) P.arrow(0, 0, cur[0], cur[1], { c: "main", a, w: 3.6 + lit }); if (q > .985) { P.dot(out[0], out[1], { a, r: 5 }); P.tag("zc", { x: out[0], y: out[1], t: d.lc, c: "main", a: s, gap: 9, p: 3 }); }
      } };
    },
    pow(d, ctx, P, B) {   // дәрежелер спиралі
      const r = Math.hypot(...d.a), t = arg(d.a), n = d.m, at = (k) => cis(Math.pow(r, k), t * k), home = P.home.slice(); let k = 1;
      const fly = () => { const pts = []; for (let i = 0; i <= Math.ceil(k); i++) pts.push(at(Math.min(i, k))); const m = Math.max(...pts.map((p) => Math.max(Math.abs(p[0]), Math.abs(p[1]))), .2) * 1.3; P.win = P._frame([-m, m, -m, m]); P.moved = false; };
      const m = ctx.meter({ label: "Модулі", nd: 3 }), upd = () => { fly(); const K = Math.round(k), whole = Math.abs(k - K) < 1e-6; m.set(Math.pow(r, k)); if (whole) ctx.note(`Аргументі: $${K}\\cdot ${num2(t * 180 / Math.PI, 1)}^\\circ=${num2(K * t * 180 / Math.PI, 1)}^\\circ$`); };
      const pl = ctx.play({ label: "Дәрежеге шығар", dur: 900 * n, on(q) { k = 1 + (n - 1) * q; sl.set(k); upd(); } }), sl = ctx.slider({ label: "Дәреже көрсеткіші", min: 1, max: n, step: 1, value: 1, show: (v) => String(Math.round(v)), on(v) { pl.stop(); k = v; upd(); } });
      P.home = [-Math.max(r, 1) * 1.4, Math.max(r, 1) * 1.4, -Math.max(r, 1) * 1.4, Math.max(r, 1) * 1.4]; upd();
      return { tell: `санның дәрежелері: әр қадамда ${fmt(t * 180 / Math.PI, 1)} градусқа бұрылып, модулі ${fmt(r, 3)} есе өзгереді`, measure: () => m.value, draw(a, lit, s) {
        const p = []; for (let i = 0; i <= 200; i++) p.push(...at(k * i / 200)); P.path(p, { c: "main", a: .5 * a, w: 2, free: true }); P.circle(0, 0, 1, { c: "soft", a: .7 * a, w: 1.3, dash: true });
        for (let i = 0; i <= Math.floor(k + 1e-9); i++) { const q = at(i), last = i === Math.floor(k + 1e-9); if (i) P.seg(0, 0, q[0], q[1], { c: last ? "main" : "soft", a: (last ? 1 : .55) * a, w: last ? 3 : 1.3 }); P.dot(q[0], q[1], { c: last ? "main" : "two", a, r: last ? 7 : 4.6 }); P.tag("p" + i, { x: q[0], y: q[1], t: i ? (d.l || "z") + (i > 1 ? "^{" + i + "}" : "") : "1", c: last ? "main" : "two", a: s, gap: 8, p: last ? 3 : 1 }); }
      } };
    },

    /* ---- параметр ---- */
    knob(d, ctx, P, B) {   // {v, a, b, s, l, at: [x, y] - тұтқаның орны}
      const j = B.names.indexOf(d.v), lab = "$" + (d.l || d.v) + "$", at = d.at ? B.XY(d.at) : null; let pl = null;
      const set = (v, src) => { v = d.st ? d.a + Math.round((v - d.a) / d.st) * d.st : v; B.vals[j] = clamp(v, d.a, d.b); if (src !== "s") sl.set(B.vals[j]); B.turned(); };
      if (d.play) pl = ctx.play({ label: "Параметрді жүргіз", dur: d.dur || 5000, t: (d.s - d.a) / (d.b - d.a), on(t) { set(d.a + (d.b - d.a) * t); } });
      const sl = ctx.slider({ label: lab, min: d.a, max: d.b, step: d.st, value: d.s, show: (v) => fmt(v, d.st && d.st >= 1 ? 0 : 2), on(v) { if (pl) pl.stop(); set(v, "s"); } });
      return { draw(a, lit, s) { if (!at) return; const [x, y] = at(); P.grip("k" + d.i, { x, y, c: "ink", a: s, aria: "Параметр " + d.v, text: d.v + " = " + fmt(B.vals[j], 2), step: (P.x1 - P.x0) / 80, move(X, Y) { if (pl) pl.stop(); const keep = B.vals[j], t = P.hit((q) => { B.vals[j] = q; return at(); }, d.a, d.b, X, Y, keep); B.vals[j] = keep; set(t); } }); } };
    },
    gauge(d, ctx, P, B) {   // параметрге тәуелді шама: S(p) графигі сүйреген сайын ашылады
      const f = B.N(d.f), k = d.kn, big = d.best === "max"; let best = big ? -Infinity : Infinity, at = 0;
      const m = ctx.meter({ label: d.l, exact: d.main ? ctx.data.ex : null, trail: "lin", range: k });
      B.watch(() => { const v = f(); m.set(v, B.vals[0]); if (d.best && ok(v) && (big ? v > best : v < best)) { best = v; at = B.vals[0]; } if (d.best) ctx.note(`Осыған дейінгі ең ${big ? "үлкені" : "кішісі"}: ${fix(best, 4)} ($${d.pl || B.names[0]}=${num2(at, 2)}$)`); });
      return { measure: () => (d.best ? best : m.value), draw() {} };
    },
    push(d, ctx, P, B) {   // сызықтық бағдарлама: деңгей түзуі облысқа тиіп тұрғанша жылжиды
      let v = d.s; const hit = (q) => d.V.some((p, i) => { const r = d.V[(i + 1) % d.V.length], u = d.g[0] * p[0] + d.g[1] * p[1] - q, w = d.g[0] * r[0] + d.g[1] * r[1] - q; return u * w <= 1e-9 * (1 + q * q); });
      const m = ctx.meter({ label: "Мақсат функциясының мәні", exact: ctx.data.ex, nd: 3 }), upd = () => { m.set(v); ctx.note(hit(v) ? "Түзу облысқа тиіп тұр: бұл мәнге жетуге болады" : "Түзу облыстан шығып кетті: бұл мәнге жету мүмкін емес"); }, G = Math.hypot(...d.g), n = [d.g[0] / G, d.g[1] / G];
      const pl = ctx.play({ label: "Деңгей түзуін жылжыт", dur: 4200, on(t) { v = d.lo + (d.best - d.lo) * t; sl.set(v); upd(); } }), sl = ctx.slider({ label: "Деңгейі", min: Math.min(d.lo, d.hi), max: Math.max(d.lo, d.hi), value: v, show: (q) => fmt(q, 2), on(q) { pl.stop(); v = q; upd(); } });
      upd();
      return { tell: "мақсат функциясының деңгей түзуі", measure: () => v, draw(a, lit, s) {
        const on = hit(v), c = d.c0, t = (v - d.g[0] * c[0] - d.g[1] * c[1]) / G, x = c[0] + n[0] * t, y = c[1] + n[1] * t, far = 2 * (P.x1 - P.x0 + P.y1 - P.y0), L = 46 * P.k;
        P.seg(x - n[1] * far, y + n[0] * far, x + n[1] * far, y - n[0] * far, { c: on ? "two" : "bad", a, w: 3, dash: !on }); P.arrow(x, y, x + n[0] * L / P.ux, y + n[1] * L / P.uy, { c: on ? "two" : "bad", a, w: 2.6 });
        if (on && Math.abs(v - d.best) < 1e-3 * (1 + Math.abs(d.best))) d.V.forEach((p) => { if (Math.abs(d.g[0] * p[0] + d.g[1] * p[1] - d.best) < 1e-6 * (1 + Math.abs(d.best))) P.dot(p[0], p[1], { c: "three", a, r: 8 }); });
        P.grip("g" + d.i, { x, y, c: "two", a: s, aria: "Деңгей түзуі", text: "деңгейі " + fmt(v, 2), step: (P.x1 - P.x0) / 80, move(X, Y) { pl.stop(); v = clamp(d.g[0] * X + d.g[1] * Y, Math.min(d.lo, d.hi), Math.max(d.lo, d.hi)); sl.set(v); upd(); } });
      } };
    },
    move(d, ctx, P, B) {   // графикті көшіру: алдымен горизонталь, сосын созу, сосын вертикаль
      const f = B.F(d.f, d.v), S = d.s; let q = 0;
      const mix = (t, i) => clamp(t * S.length - i, 0, 1), map = (x, y, t) => { S.forEach(([k, v], i) => { const u = mix(t, i); if (k === "x") x += v * u; else if (k === "y") y += v * u; else if (k === "ky") y *= 1 + (v - 1) * u; else x *= 1 + (1 / v - 1) * u; }); return [x, y]; };
      const say = () => { const i = Math.min(S.length - 1, Math.floor(q * S.length - 1e-9)), [k, v] = S[Math.max(0, i)]; ctx.note(q <= 0 ? "Бастапқы график" : k === "x" ? `${v > 0 ? "Оңға" : "Солға"} $${num2(Math.abs(v))}$ бірлікке жылжыту` : k === "y" ? `${v > 0 ? "Жоғары" : "Төмен"} $${num2(Math.abs(v))}$ бірлікке жылжыту` : k === "ky" ? (v === -1 ? "$Ox$ осінен айна арқылы көшіру" : `$Oy$ бойымен $${num2(v)}$ есе созу`) : v === -1 ? "$Oy$ осінен айна арқылы көшіру" : `$Ox$ бойымен $${num2(v)}$ есе сығу`); };
      const pl = ctx.play({ label: "Графикті қадамдап көшір", dur: 1500 * S.length, on(t) { q = t; sl.set(t); say(); } }), sl = ctx.slider({ label: "Қадам", min: 0, max: 1, value: 0, show: (v) => fmt(v * S.length, 1), on(v) { pl.stop(); q = v; say(); } });
      say();
      return { tell: "бастапқы график және оның қадамдап көшкен түрі", draw(a, lit, s) {
        const base = P.graph(f, ...d.r), go = base.map((l) => { const o = []; for (let i = 0; i < l.length; i += 2) o.push(...map(l[i], l[i + 1], q)); return o; });
        P.path(P.graph(f, P.x0, P.x1), { c: "two", a: .8 * a, w: 2, dash: true }); P.path(go, { a, w: 3.6 + lit });
        d.m.forEach((x, i) => { const y = f(x), [u, w] = map(x, y, q); if (!ok(y)) return; if (q > 0) P.arrow(x, y, u, w, { c: "soft", a: .8 * a, w: 1.4 }); P.dot(x, y, { c: "two", a, r: 3.6 }); P.dot(u, w, { a, r: 5 }); });
        const b = named(d, "f"); if (b) P.tagOn("l" + d.i, f, P.x0, P.x1, false, { t: b, c: "two", a: s }); if (d.lc && q > .99) { const x = d.m[d.m.length - 1], [u, w] = map(x, f(x), 1); P.tag("lc", { x: u, y: w, t: d.lc, a: s, p: 2 }); }
      } };
    }
  };
  const arcPts = (x, y, r, a, b) => { const n = Math.max(6, Math.ceil(Math.abs(b - a) * 16)), p = []; for (let i = 0; i <= n; i++) { const t = a + (b - a) * i / n; p.push(x + r * Math.cos(t), y + r * Math.sin(t)); } return p; };
  const side8 = (t) => ["e", "ne", "n", "nw", "w", "sw", "s", "se"][((Math.round(t / (Math.PI / 4)) % 8) + 8) % 8];
  const num2 = (v, nd) => fmt(v, nd == null ? 2 : nd).replace(",", "{,}").replace("−", "-").replace("∞", "\\infty").replace(" · 10^", "\\cdot 10^");
  const brace = (v) => (v < 0 ? "(" + num2(v, 3) + ")" : num2(v, 3));
  const speak = (s) => String(s || "").replace(/\$|\\[,;! ]/g, "").replace(/\\(?:frac|dfrac)\{([^{}]*)\}\{([^{}]*)\}/g, "$1/$2").replace(/\\sqrt\{([^{}]*)\}/g, "√$1").replace(/\\([a-zA-Z]+)/g, "$1").replace(/[{}_]/g, "").replace(/\^/g, "").trim();

  /** Меншіксіз интеграл: шекке жылжитын кесу нүктесі. */
  function improper(d, ctx, P, B, f) {
    const sg = d.neg ? -1 : 1, inf = d.ca === "inf" || d.cb === "inf", N = CUT.inf.length, two = d.ca && d.cb, name = two ? "Кесу нүктелері" : d.cb ? "$b$" : inf ? "$a$" : "$a$"; let i = 2;
    const m = ctx.meter({ label: "Боялған бөліктің ауданы", exact: ctx.data.ex, trail: true }), at = (j) => cutEnds(d, j), val = (j) => sg * quad(f, ...at(j)), move = d.cb ? 1 : 0;
    for (let j = 0; j <= 2; j++) m.seed(j + 1, val(j));
    const set = (j) => { i = clamp(j, 0, N - 1); m.set(val(i), i + 1); };
    const pl = ctx.play({ label: "Шекке жақындат", dur: 4200, on(t) { set(Math.round(t * (N - 1))); sl.set(i); } }), sl = ctx.slider({ label: name, min: 0, max: N - 1, step: 1, value: 2, show: (j) => fmt(at(j)[move], 9), on(j) { pl.stop(); set(j); } });
    set(2);
    return { tell: `${human(d.f)} функциясының графигі; ${inf ? "аралық шексіз" : "шетінде функция шексіздікке ұмтылады"}`, measure: () => m.value, draw(a, lit, s) {
      const [p, q] = at(i), lo = Math.max(P.x0, p), hi = Math.min(P.x1, q);
      if (lo < hi) { const cuts = [lo, ...signs(f, lo, hi), hi]; cuts.slice(1).forEach((z, j) => { const y0 = cuts[j], neg = f((y0 + z) / 2) < 0, b = P.band(f, () => 0, y0, z); P.fill(b, { c: neg ? "two" : "main", a: (.24 + .08 * lit) * a }); if (neg) P.hatch(b, { c: "two", a: .35 * a }); }); }
      P.path(P.graph(f, P.x0, P.x1), { a, w: 3.2 + lit });
      const L = named(d, "f"); if (L) P.tagOn("l" + d.i, f, Math.max(P.x0, d.a === -Infinity ? P.x0 : d.a), Math.min(P.x1, d.b === Infinity ? P.x1 : d.b), false, { t: L, c: "main", a: s });
      [[p, d.ca], [q, d.cb]].forEach(([x, k], j) => { if (x < P.x0 || x > P.x1) { if (k) P.tag("far" + j, { px: x > P.x1 ? P.W - 10 : 10, py: P.Y(0) - 26 * P.k, t: (x > P.x1 ? "b=" + num2(x) + "\\ \\rightarrow" : "\\leftarrow\\ a=" + num2(x)), c: "ink", at: x > P.x1 ? "nw" : "ne", box: true, stick: true, a: s }); return; } const v = f(x); P.seg(x, 0, x, ok(v) ? clamp(v, P.y0 * 2, P.y1 * 2) : 0, { c: "ink", a, w: k ? 2.8 : 1.6, dash: !k });
        if (k) P.grip("g" + d.i + j, { x, y: 0, c: "ink", axis: "x", a: s, aria: "Кесу нүктесі", text: "мәні " + fmt(x, 6), step: (P.x1 - P.x0) / 30, move(X) { pl.stop(); let b = 0, best = Infinity; for (let r = 0; r < N; r++) { const e = Math.abs(P.X(at(r)[j]) - P.X(X)); if (e < best) { best = e; b = r; } } set(b); sl.set(b); } }); });
    } };
  }
  /** Қос интеграл: облысты ұяшықтарға бөлу; екі ретпен берілсе, ауыстырғышы бар. */
  function double(list, ctx, P, B) {
    const d = list[0], K = d.f === 1 ? null : B.F(d.f, "x", "y"), ord = [d, d.sw].filter(Boolean).map((o) => (Array.isArray(o.parts) ? o.parts : [o])), nm = (o) => (o.X ? null : "$d" + o.v + "\\,d" + o.u + "$"); let w = 0, u = .4;
    if (ord.length > 1) ctx.choice("Интегралдау реті", ord.map((o, i) => [i, nm(o[0])]), 0, (i) => { w = i; S.meter.clear(); S.stop(); S.upd(); });
    const S = counter(ctx, d, { label: K ? "Ұяшықтар бойынша қосынды" : "Ұяшықтардың жалпы ауданы", unit: "Бөлік саны $n$", play: "Жолақты жүргіз", n: d.X ? 10 : 6, max: 64, dur: 3000, sum: (n, t) => ord[w].reduce((q, p) => q + cells({ ...p, f: d.f }, B, n, null, Math.round(n * t)), 0), on(t) { u = t; } });
    const edge = (p, side) => { const X = p.X ? B.F(p.X, p.u, p.v) : null, Y = p.Y ? B.F(p.Y, p.u, p.v) : null, q = B.F(p[side], p.u); return (s) => { const v = q(s); return X ? [X(s, v), Y(s, v)] : p.u === "x" ? [s, v] : [v, s]; }; };
    return {
      tell: "интегралдау облысы, ұсақ ұяшықтарға бөлінген", measure: () => S.meter.value, draw(a, lit, s) {
        const n = S.n, N = Math.round(n * S.t); let mx = 1e-9;
        if (K) ord[w].forEach((p) => cells({ ...p, f: d.f }, B, 12, (q, v) => { if (ok(v)) mx = Math.max(mx, Math.abs(v)); }));
        ord[w].forEach((p, i) => {
          const c = i % 2 ? "three" : "main";
          cells({ ...p, f: d.f }, B, n, (q, v) => { const t = K ? Math.abs(v) / mx : .5; P.fill(q, { c: v < 0 ? "two" : c, a: (.07 + .4 * t) * a }); if (n <= 24) P.path(q, { c, a: .4 * a, w: 1, close: true, free: true }); }, N);
          const lo = edge(p, "lo"), hi = edge(p, "hi"), st = p.a + (p.b - p.a) * clamp(u, 0, 1), side = (e, col, wd) => P.path(P.trackPath(e, p.a, p.b, null), { c: col, a, w: wd });
          side(lo, "two", 3.2 + lit); side(hi, c, 3.2 + lit); [p.a, p.b].forEach((q) => { const x = lo(q), y = hi(q); if (Math.hypot(x[0] - y[0], x[1] - y[1]) > 1e-6) P.path([...x, ...y], { c: "ink", a: .8 * a, w: 1.8 }); });
          if (i) return;                                      // жылжымалы жолақ бірінші бөлікте ғана
          const e0 = lo(st), e1 = hi(st), X = p.X ? B.F(p.X, p.u, p.v) : null, Y = X && B.F(p.Y, p.u, p.v), ray = X ? P.trackPath((q) => [X(st, q), Y(st, q)], B.F(p.lo, p.u)(st), B.F(p.hi, p.u)(st), null) : [...e0, ...e1];
          P.path(ray, { c: "ink", a, w: 3.6 }); P.dot(e0[0], e0[1], { c: "two", a, r: 4.6 });
          P.grip("g" + d.i, { x: e1[0], y: e1[1], c: "ink", a: s, axis: X ? "xy" : p.u === "x" ? "x" : "y", aria: "Ішкі интегралдың жолағы", text: `${p.u} = ${fmt(st, 2)}`, step: (P.x1 - P.x0) / 60, move(x, y) { const q = X ? P.hit(hi, p.a, p.b, x, y, st) : p.u === "x" ? x : y; u = clamp((q - p.a) / (p.b - p.a), 0, 1); S.stop(); S.upd(); } });
          const vn = (z) => (z === "phi" || z === "t" && X ? "\\varphi" : z), Lb = (k) => { const t = formula(p[k]); return t && t.length < 40 ? vn(p.v) + "=" + t.replace(/\\mathrm\{phi\}|phi/g, "\\varphi") : null; }, A = Lb("lo"), Z = Lb("hi");
          if (A && !same(lo, p)) P.tag("lo", { x: lo(p.a + (p.b - p.a) * .7)[0], y: lo(p.a + (p.b - p.a) * .7)[1], t: A, c: "two", a: s, at: "s" }); if (Z) P.tag("hi", { x: hi(p.a + (p.b - p.a) * .7)[0], y: hi(p.a + (p.b - p.a) * .7)[1], t: Z, c, a: s });
        });
      }
    };
    function same(e, p) { const x = e(p.a), y = e(p.b); return Math.hypot(x[0] - y[0], x[1] - y[1]) < 1e-9; }
  }

  add("plane", {
    ...KIND.get("plane"),
    mount(box, data, ctx) {
      const B = bind(data), P = ctx.plane(), eye = [], act = (d) => ACT.includes(d.t) || d.run; let nc = 0;
      B.free = !data.it.some(act);
      B.watch = (f) => { eye.push(f); f(); }; B.turned = () => eye.forEach((f) => f());
      const parts = data.it.map((d, i) => { d = { ...d, i, c: d.c || (["curve", "par", "imp", "line"].includes(d.t) && !d.as ? COLS[nc++ % 4] : d.as ? "soft" : "main") }; return [d, PART[d.t](d, ctx.sub(d.n), P, B)]; });
      if (!data.it.some((d) => act(d) || d.t === "cx")) walker(ctx, P, parts);
      P.onDraw(() => { const foc = ctx.focus; parts.forEach(([d, p]) => { const s = ctx.show(d.n); if (s > 0) { const l = ctx.lit(d.n); p.draw(s * (1 - .5 * foc * (1 - l)), l, s); } }); });
      ctx.describe("Сурет. " + parts.map(([d, p]) => (d.n && ctx.show(d.n) < 1 ? null : p.tell)).filter(Boolean).join("; ") + ".");
      return { measure: () => { const p = parts.find((q) => q[1].measure); return p ? p[1].measure() : null; } };
    }
  });
  const ACT = ["area", "int", "dbl", "sect", "len", "tan", "osc", "near", "mean", "eps", "con", "roots", "turn", "pow", "knob", "push", "move"];
  /** Қозғалатын бөлігі жоқ суретте: бірінші қисық бойымен жылжып, координатасын көрсететін нүкте. */
  function walker(ctx, P, parts) {
    const it = parts.find(([d, p]) => p.way && !d.n); if (!it) return;
    const [d, p] = it, W = p.way, r0 = W.r(); let t = r0[0] + (r0[1] - r0[0]) * .7;
    parts.push([{ i: "w" }, { draw(a, lit, s) { const [A, Z] = W.r(), q = W.p(t = clamp(t, A, Z)); if (!ok(q[0]) || !ok(q[1])) return; P.path([q[0], 0, q[0], q[1], 0, q[1]], { c: "soft", a: .7, w: 1.2, dash: true, free: true }); P.grip("w", { x: q[0], y: q[1], c: d.c, a: 1, aria: "Қисықтағы нүкте", text: `x = ${fmt(q[0], 2)}, y = ${fmt(q[1], 2)}`, step: (P.x1 - P.x0) / 80, move(x, y) { t = P.hit(W.p, ...W.r(), x, y, t); } }); P.tag("w", { x: q[0], y: q[1], t: `(${num2(q[0])};\\ ${num2(q[1])})`, c: "ink", box: true, gap: 13, p: 1 }); } }]);
  }
  }
})();
