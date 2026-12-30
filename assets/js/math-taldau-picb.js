/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* «Есептің суреті», екінші топ: grid, iterate, contour, bars, tree, net, numline, blocks. Автор жағы tools/math_taldau/pic_b.py, нұсқаулық docs/MATH-TALDAU-SURET-B.md.
   1-бөлім (есептеу мен геометрия) DOM-сыз: tests/academy/math_taldau_picb_test.py оны node арқылы іске қосып, sympy-мен салыстырады. */
(function () {
  "use strict";
  const HAS_DOM = typeof window !== "undefined" && typeof document !== "undefined";
  const M = HAS_DOM ? window.CS50KZ_MATH : require("./math-course.js");
  if (!M) return;

  /* =====================================================================
   *  1. Есептеу. Сандар мен жазу
   * ===================================================================== */
  const { abs, max, min, floor, ceil, round, sqrt, exp, log, PI, hypot, sin, cos, atan2 } = Math, INF = Infinity;
  const clamp = (v, a, b) => max(a, min(b, v)), sum = (l) => l.reduce((s, v) => s + v, 0), range = (n, f) => Array.from({ length: n }, (_, i) => (f ? f(i) : i));
  const near = (a, b, e) => abs(a - b) <= (e || 1e-9) * max(1, abs(a), abs(b));
  /** Дерек файлындағы сан: 2.5 не "sqrt(2)/2", "7/3". */
  const val = (s) => (typeof s === "number" ? s : s === "oo" ? INF : s === "-oo" ? -INF : M.evalNumber(s));
  const gcd = (a, b) => { a = abs(a); b = abs(b); while (b) [a, b] = [b, a % b]; return a; };
  /** Экрандағы сан: ондық үтір, минус таңбасы; d - ең көп дегенде неше таңба, fix - нөлдерімен. */
  function fmt(v, d, fix) {
    if (v === INF) return "∞";
    if (v === -INF) return "−∞";
    if (!isFinite(v)) return "-";
    d = d == null ? 2 : d;
    let s = abs(v) >= 1e9 || (v && abs(v) < 1e-9 && d > 8) ? v.toExponential(2) : v.toFixed(d);
    if (!fix && s.includes(".") && !s.includes("e")) s = s.replace(/\.?0+$/, "");
    if (/^-0(\.0+)?$/.test(s)) s = s.slice(1);
    return s.replace("-", "−").replace(".", ",");
  }
  /** Мәні шағын бөлшекке дәл тең болса - бөлшек, әйтпесе ондық. */
  function asFrac(v, big) {
    if (!isFinite(v)) return fmt(v);
    for (let q = 1; q <= (big || 60); q++) { const p = round(v * q); if (abs(v - p / q) < 1e-10 * max(1, abs(v))) return q === 1 ? fmt(p, 0) : fmt(p, 0) + "/" + q; }
    return fmt(v, 4);
  }
  function niceStep(span, count) {
    const raw = span / max(1, count), p = Math.pow(10, floor(Math.log10(raw))), m = raw / p;
    return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
  }
  function ticks(a, b, count) {
    const h = niceStep(b - a, count), out = [], d = max(0, -floor(Math.log10(h) + 1e-9));
    for (let k = ceil(a / h - 1e-9); k * h <= b + 1e-9 * h; k++) out.push(+(k * h).toFixed(d + 2));
    out.step = h; out.d = d;
    return out;
  }

  /* ---------------- 2×2 матрица, сызықтық жүйе ---------------- */
  const mv = (A, v) => [A[0][0] * v[0] + A[0][1] * v[1], A[1][0] * v[0] + A[1][1] * v[1]];
  const mm = (A, B) => A.map((r) => B[0].map((_, j) => sum(r.map((a, k) => a * B[k][j]))));
  const det2 = (A) => A[0][0] * A[1][1] - A[0][1] * A[1][0];
  /** Меншікті мәндер мен бірлік векторлар: { cx, vals: [кіші, үлкен], vecs, all } (all: кез келген бағыт меншікті). */
  function eig2(A) {
    const [[a, b], [c, d]] = A, h = (a + d) / 2, D = (a - d) * (a - d) / 4 + b * c, eps = 1e-12 * max(1, a * a, b * b, c * c, d * d);
    if (D < -eps) return { cx: true, vals: [], vecs: [], re: h, im: sqrt(-D) };
    const s = sqrt(max(0, D)), vals = s < 1e-6 ? [h] : [h - s, h + s];
    if (abs(b) < 1e-12 && abs(c) < 1e-12 && abs(a - d) < 1e-12) return { vals: [h], vecs: [[1, 0]], all: true };
    const vecs = vals.map((l) => { const p = [b, l - a], q = [l - d, c], v = hypot(...p) >= hypot(...q) ? p : q, n = hypot(...v); return v[0] < -1e-12 || (abs(v[0]) < 1e-12 && v[1] < 0) ? [-v[0] / n, -v[1] / n] : [v[0] / n, v[1] / n]; });
    return { vals, vecs };
  }
  /** Бірлік матрицадан A-ға дейінгі жол. det > 0: алдымен бұрылыс пен созу бөлек (полярлық жіктеу), сондықтан бұру шынымен бұрылыс болып көрінеді. */
  function morph(A, t) {
    const lin = [[1 - t + t * A[0][0], t * A[0][1]], [t * A[1][0], 1 - t + t * A[1][1]]];
    if (det2(A) <= 1e-9) return lin;
    const th = atan2(A[1][0] - A[0][1], A[0][0] + A[1][1]), c = cos(th), s = sin(th), S = mm([[c, s], [-s, c]], A), ct = cos(t * th), st = sin(t * th);
    return mm([[ct, -st], [st, ct]], [[1 - t + t * S[0][0], t * S[0][1]], [t * S[1][0], 1 - t + t * S[1][1]]]);
  }
  /** Гаусс әдісі (басты элементті таңдап); шешімі жалғыз болмаса - null. */
  function solve(A, b) {
    const n = A.length, m = A.map((r, i) => r.concat(b[i]));
    for (let i = 0; i < n; i++) {
      let p = i;
      for (let r = i + 1; r < n; r++) if (abs(m[r][i]) > abs(m[p][i])) p = r;
      if (abs(m[p][i]) < 1e-12) return null;
      [m[i], m[p]] = [m[p], m[i]];
      for (let r = 0; r < n; r++) if (r !== i) { const q = m[r][i] / m[i][i]; if (q) for (let k = i; k <= n; k++) m[r][k] -= q * m[i][k]; }
    }
    return m.map((r, i) => r[n] / r[i]);
  }

  /* ---------------- арнайы функциялар мен үлестірімдер ---------------- */
  const LG = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  function lgam(x) {
    if (x < .5) return log(PI / abs(sin(PI * x))) - lgam(1 - x);
    x -= 1;
    let a = LG[0];
    const t = x + 7.5;
    for (let i = 1; i < 9; i++) a += LG[i] / (x + i);
    return .5 * log(2 * PI) + (x + .5) * log(t) - t + log(a);
  }
  const lbin = (n, k) => lgam(n + 1) - lgam(k + 1) - lgam(n - k + 1);
  const binom = (n, k) => { if (k < 0 || k > n) return 0; let r = 1; for (let i = 1; i <= min(k, n - k); i++) r = r * (n - i + 1) / i; return r; };
  /** Толық емес гамма P(a, x). */
  function gamP(a, x) {
    if (x <= 0) return 0;
    if (x === INF) return 1;
    const g = exp(-x + a * log(x) - lgam(a));
    if (x < a + 1) { let s = 1 / a, t = s; for (let n = 1; n < 500; n++) { t *= x / (a + n); s += t; if (t < s * 1e-16) break; } return s * g; }
    let b = x + 1 - a, c = 1e300, d = 1 / b, h = d;
    for (let i = 1; i < 500; i++) { const an = -i * (i - a); b += 2; d = an * d + b; d = 1 / (abs(d) < 1e-300 ? 1e-300 : d); c = b + an / c; c = abs(c) < 1e-300 ? 1e-300 : c; const q = d * c; h *= q; if (abs(q - 1) < 1e-16) break; }
    return 1 - g * h;
  }
  /** Толық емес бета I_x(a, b). */
  function betI(x, a, b) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    if (x > (a + 1) / (a + b + 2)) return 1 - betI(1 - x, b, a);
    const fix = (v) => (abs(v) < 1e-300 ? 1e-300 : v), g = exp(lgam(a + b) - lgam(a) - lgam(b) + a * log(x) + b * log(1 - x));
    let c = 1, d = 1 / fix(1 - (a + b) * x / (a + 1)), h = d;
    for (let m = 1; m < 500; m++) {
      let q = m * (b - m) * x / ((a + 2 * m - 1) * (a + 2 * m));
      d = 1 / fix(1 + q * d); c = fix(1 + q / c); h *= d * c;
      q = -(a + m) * (a + b + m) * x / ((a + 2 * m) * (a + 2 * m + 1));
      d = 1 / fix(1 + q * d); c = fix(1 + q / c); const w = d * c; h *= w;
      if (abs(w - 1) < 1e-16) break;
    }
    return g * h / a;
  }
  const Phi = (z) => (z < 0 ? .5 * (1 - gamP(.5, z * z / 2)) : .5 + .5 * gamP(.5, z * z / 2));
  /** Өспелі функцияның кері мәні: алдымен қамтитын кесінді, сосын екіге бөлу. */
  function invert(F, p, lo, hi) {
    if (lo === -INF) { lo = -1; while (F(lo) > p) lo *= 2; }
    if (hi === INF) { hi = max(1, lo + 1); while (F(hi) < p && hi < 1e12) hi *= 2; }
    for (let i = 0; i < 200 && hi - lo > 1e-14 * max(1, abs(lo)); i++) { const m = (lo + hi) / 2; if (F(m) < p) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }
  const FEW = 1e-7;
  /** Үлестірім: { disc, f (ықтималдық не тығыздық), F, mean, sd, lo, hi (көрсетілетін аралық), draw(rnd) }. */
  const DIST = {
    table(o) { const x = o.x.map(val), p = o.p.map(val), at = (v) => { const i = x.findIndex((q) => near(q, v)); return i < 0 ? 0 : p[i]; }; return disc(x, at); },
    binom({ n, p }) { p = val(p); return disc(range(n + 1), (k) => (p === 0 || p === 1 ? +(k === n * p) : exp(lbin(n, k) + k * log(p) + (n - k) * log(1 - p)))); },
    poisson({ l }) { l = val(l); const f = (k) => exp(-l + k * log(l) - lgam(k + 1)); let K = ceil(l); while (f(K) > FEW || K < l) K++; return disc(range(K + 1), f, l, sqrt(l), true); },
    geom({ p }) { p = val(p); const f = (k) => (k < 1 ? 0 : p * Math.pow(1 - p, k - 1)); let K = 1; while (Math.pow(1 - p, K) > FEW * 10 && K < 400) K++; return disc(range(K, (i) => i + 1), f, 1 / p, sqrt(1 - p) / p, true); },
    hyper({ N, K, n }) { const lo = max(0, n - (N - K)), hi = min(n, K); return disc(range(hi - lo + 1, (i) => lo + i), (k) => binom(K, k) * binom(N - K, n - k) / binom(N, n)); },
    normal({ m, s }) { m = val(m == null ? 0 : m); s = val(s == null ? 1 : s); return { f: (x) => exp(-.5 * ((x - m) / s) ** 2) / (s * sqrt(2 * PI)), F: (x) => Phi((x - m) / s), mean: m, sd: s, lo: m - 4 * s, hi: m + 4 * s, a: -INF, b: INF, draw: (r) => m + s * gauss(r) }; },
    t({ k }) { const c = exp(lgam((k + 1) / 2) - lgam(k / 2)) / sqrt(k * PI), w = k < 3 ? 7 : k < 6 ? 5.5 : 4.4; return { f: (x) => c * Math.pow(1 + x * x / k, -(k + 1) / 2), F: (x) => { const q = betI(k / (k + x * x), k / 2, .5) / 2; return x < 0 ? q : 1 - q; }, mean: 0, sd: k > 2 ? sqrt(k / (k - 2)) : NaN, lo: -w, hi: w, a: -INF, b: INF }; },
    chi2({ k }) { const c = -lgam(k / 2) - k / 2 * log(2); return { f: (x) => (x < 0 ? 0 : x === 0 ? (k === 2 ? .5 : k < 2 ? INF : 0) : exp(c + (k / 2 - 1) * log(x) - x / 2)), F: (x) => gamP(k / 2, x / 2), mean: k, sd: sqrt(2 * k), lo: 0, hi: k + 4.6 * sqrt(2 * k) + 1, a: 0, b: INF }; },
    F({ k, l }) { const c = lgam((k + l) / 2) - lgam(k / 2) - lgam(l / 2) + k / 2 * log(k / l); return { f: (x) => (x < 0 ? 0 : x === 0 ? (k === 2 ? 1 : k < 2 ? INF : 0) : exp(c + (k / 2 - 1) * log(x) - (k + l) / 2 * log(1 + k * x / l))), F: (x) => (x <= 0 ? 0 : betI(k * x / (k * x + l), k / 2, l / 2)), mean: l > 2 ? l / (l - 2) : NaN, sd: NaN, lo: 0, hi: l > 10 ? 6 : 9, a: 0, b: INF }; },
    expo({ l }) { l = val(l); return { f: (x) => (x < 0 ? 0 : l * exp(-l * x)), F: (x) => (x < 0 ? 0 : 1 - exp(-l * x)), mean: 1 / l, sd: 1 / l, lo: 0, hi: 5.5 / l, a: 0, b: INF, draw: (r) => -log(1 - r()) / l }; },
    uniform({ a, b }) { a = val(a); b = val(b); return { f: (x) => (x < a || x > b ? 0 : 1 / (b - a)), F: (x) => clamp((x - a) / (b - a), 0, 1), mean: (a + b) / 2, sd: (b - a) / sqrt(12), lo: a, hi: b, a, b, draw: (r) => a + (b - a) * r() }; },
    /** Автордың тығыздығы: f - бөліктер [[өрнек, a, b], …]. */
    dens({ f }) {
      const ps = f.map(([s, a, b]) => ({ g: fn1(s), a: val(a), b: val(b) })), lo = ps[0].a, hi = ps[ps.length - 1].b, at = (x) => { const p = ps.find((q) => x >= q.a - 1e-12 && x <= q.b + 1e-12); return p ? p.g(x) : 0; };
      const F = (x) => sum(ps.map((q) => (x <= q.a ? 0 : integ(q.g, q.a, min(x, q.b))))), mean = sum(ps.map((q) => integ((x) => x * q.g(x), q.a, q.b))), v = sum(ps.map((q) => integ((x) => (x - mean) ** 2 * q.g(x), q.a, q.b)));
      return { f: at, F, mean, sd: sqrt(v), lo: isFinite(lo) ? lo : -8, hi: isFinite(hi) ? hi : invert(F, .995, isFinite(lo) ? lo : 0, INF), a: lo, b: hi, cuts: ps.slice(1).map((q) => q.a), draw: (r) => invert(F, r(), lo, hi) };
    }
  };
  function disc(xs, f, mean, sd, open) {
    const p = xs.map(f), m = mean == null ? sum(xs.map((x, i) => x * p[i])) : mean, s = sd == null ? sqrt(sum(xs.map((x, i) => (x - m) ** 2 * p[i]))) : sd;
    const cum = []; p.reduce((c, q, i) => (cum[i] = c + q), 0);
    return { disc: true, open: !!open, xs, p, f, mean: m, sd: s, lo: xs[0], hi: xs[xs.length - 1], F: (x) => { let c = 0; for (let i = 0; i < xs.length && xs[i] <= x + 1e-9; i++) c = cum[i]; return c; },
      draw: (r) => { const u = r() * cum[cum.length - 1]; let a = 0, b = xs.length - 1; while (a < b) { const c = (a + b) >> 1; if (cum[c] > u) b = c; else a = c + 1; } return xs[a]; } };
  }
  const dist = (o) => { if (!DIST[o.d]) throw new Error("үлестірім белгісіз: " + o.d); return DIST[o.d](o); };
  const quant = (D, p) => (D.disc ? D.xs.find((x) => D.F(x) >= p - 1e-12) : invert(D.F, p, D.a, D.b));
  const gauss = (r) => sqrt(-2 * log(1 - r())) * cos(2 * PI * r());

  /* ---------------- деректер ---------------- */
  const mean = (l) => sum(l) / l.length;
  const median = (l) => { const s = [...l].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  /** Квартильдер курстағыдай: төменгі және жоғарғы жартының медианасы (n тақ болса, медиананың өзі кірмейді). */
  function five(l) {
    const s = [...l].sort((a, b) => a - b), n = s.length, h = n >> 1, q1 = n < 2 ? s[0] : median(s.slice(0, h)), q3 = n < 2 ? s[0] : median(s.slice(n - h)), iqr = q3 - q1, ok = s.filter((v) => v >= q1 - 1.5 * iqr - 1e-12 && v <= q3 + 1.5 * iqr + 1e-12);
    return { min: s[0], q1, med: median(s), q3, max: s[n - 1], iqr, lo: ok[0], hi: ok[ok.length - 1], out: s.filter((v) => v < q1 - 1.5 * iqr - 1e-12 || v > q3 + 1.5 * iqr + 1e-12) };
  }
  const vari = (l, d) => { const m = mean(l); return sum(l.map((v) => (v - m) ** 2)) / (l.length - (d == null ? 1 : d)); };
  /** Регрессия түзуі y = a + bx, r, SSE. */
  function regress(P) {
    const mx = mean(P.map((p) => p[0])), my = mean(P.map((p) => p[1])), sxx = sum(P.map((p) => (p[0] - mx) ** 2)), syy = sum(P.map((p) => (p[1] - my) ** 2)), sxy = sum(P.map((p) => (p[0] - mx) * (p[1] - my)));
    const b = sxx < 1e-12 ? NaN : sxy / sxx, a = my - b * mx;
    return { a, b, mx, my, sxx, syy, sxy, r: sxx * syy < 1e-18 ? NaN : sxy / sqrt(sxx * syy), sse: syy - (sxx < 1e-12 ? 0 : sxy * sxy / sxx) };
  }
  const sse = (P, a, b) => sum(P.map((p) => (p[1] - a - b * p[0]) ** 2));

  /* ---------------- функциялар, түбір, квадратура, ДТ ---------------- */
  const fn1 = (s, v) => { const f = M.compileSrc(String(s), { vars: [v || "x"], long: true }), e = {}; return (x) => { e[v || "x"] = x; return f(e); }; };
  const fn2 = (s, vs) => { const f = M.compileSrc(String(s), { vars: vs || ["x", "y"], long: true }), e = {}, [p, q] = vs || ["x", "y"]; return (x, y) => { e[p] = x; e[q] = y; return f(e); }; };
  const GX = [.1488743389816312, .4333953941292472, .6794095682990244, .8650633666889845, .9739065285171717], GW = [.2955242247147529, .2692667193099963, .219086362515982, .1494513491505806, .0666713443086881];
  /** Анықталған интеграл: бөліктердегі Гаусс (10 нүкте); шеттегі ерекшелік үшін кесінді шетке қарай ұсақталады. */
  function integ(f, a, b) {
    if (a === b) return 0;
    const inf = !isFinite(a) || !isFinite(b);
    if (inf) { const g = (t) => { const c = 1 - t * t, x = t / c; return f(x) * (1 + t * t) / (c * c); }, T = (x) => (x === INF ? 1 : x === -INF ? -1 : x === 0 ? 0 : (sqrt(1 + 4 * x * x) - 1) / (2 * x)); return integ((t) => { const v = g(t); return isFinite(v) ? v : 0; }, T(a), T(b)); }
    const c = (a + b) / 2, h = (b - a) / 2, seg = (p, q) => { const m = (p + q) / 2, r = (q - p) / 2; let s = 0; for (let i = 0; i < 5; i++) s += GW[i] * (f(m + r * GX[i]) + f(m - r * GX[i])); return s * r; };
    let s = 0, t = 0;
    for (let i = 0; i < 24; i++) { const u = 1 - Math.pow(.5, i + 1), k = 6; for (let j = 0; j < k; j++) { const p = t + (u - t) * j / k, q = t + (u - t) * (j + 1) / k; s += seg(c + h * p, c + h * q) + seg(c - h * q, c - h * p); } t = u; }
    return s;
  }
  /** Квадратура ережелері, n бөлік: сол, оң, орта, трапеция, Симпсон, Дарбу (төменгі, жоғарғы). */
  function quad(f, a, b, n, rule) {
    const h = (b - a) / n;
    let s = 0;
    if (rule === "simpson") { for (let i = 0; i <= n; i++) s += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * f(a + i * h); return s * h / 3; }
    for (let i = 0; i < n; i++) {
      const p = a + i * h, q = p + h;
      s += rule === "left" ? f(p) : rule === "right" ? f(q) : rule === "mid" ? f(p + h / 2) : rule === "trap" ? (f(p) + f(q)) / 2 : ext(f, p, q)[rule === "upper" ? 1 : 0];
    }
    return s * h;
  }
  /** Кесіндідегі ең кіші және ең үлкен мән (Дарбу қосындысына): торда іздеп, алтын қимамен дәлдеу. */
  function ext(f, a, b) {
    const N = 24, v = range(N + 1, (i) => f(a + (b - a) * i / N)), one = (s) => {
      let k = 0; for (let i = 1; i <= N; i++) if (s * v[i] > s * v[k]) k = i;
      if (k === 0 || k === N) return v[k];
      let p = a + (b - a) * (k - 1) / N, q = a + (b - a) * (k + 1) / N;
      for (let i = 0; i < 50; i++) { const c = q - (q - p) * .6180339887, d = p + (q - p) * .6180339887; if (s * f(c) > s * f(d)) q = d; else p = c; }
      return s * max(s * f((p + q) / 2), s * v[k]);
    };
    return [one(-1), one(1)];
  }
  function root(f, a, b) {
    let fa = f(a), fb = f(b);
    if (fa === 0) return a;
    if (fb === 0) return b;
    if (!(fa * fb < 0)) return NaN;
    for (let i = 0; i < 200 && abs(b - a) > 1e-15 * max(1, abs(a)); i++) { const m = (a + b) / 2, w = f(m); if (w === 0) return m; if (fa * w < 0) { b = m; fb = w; } else { a = m; fa = w; } }
    return (a + b) / 2;
  }
  const deriv = (f, x) => { const h = 1e-3 * max(1, abs(x)); return (8 * (f(x + h) - f(x - h)) - (f(x + 2 * h) - f(x - 2 * h))) / (12 * h); };
  const grad = (f, x, y) => [deriv((t) => f(t, y), x), deriv((t) => f(x, t), y)];
  const hess = (f, x, y) => { const h = 1e-3 * max(1, abs(x), abs(y)), c = f(x, y); return [[(f(x + h, y) - 2 * c + f(x - h, y)) / h / h, (f(x + h, y + h) - f(x + h, y - h) - f(x - h, y + h) + f(x - h, y - h)) / 4 / h / h], [0, (f(x, y + h) - 2 * c + f(x, y - h)) / h / h]].map((r, i, m) => (i ? [m[0][1], r[1]] : r)); };
  /** Бір қадам: жаңа y және көлбеуліктер. */
  function stepODE(f, x, y, h, rule) {
    const a = f(x, y);
    if (rule === "euler") return { y: y + h * a, k: [a] };
    if (rule === "heun") { const b = f(x + h, y + h * a); return { y: y + h * (a + b) / 2, k: [a, b] }; }
    if (rule === "mid") { const b = f(x + h / 2, y + h * a / 2); return { y: y + h * b, k: [a, b] }; }
    const b = f(x + h / 2, y + h * a / 2), c = f(x + h / 2, y + h * b / 2), d = f(x + h, y + h * c);
    return { y: y + h * (a + 2 * b + 2 * c + d) / 6, k: [a, b, c, d] };
  }
  /** Сынық: [[x, y], …], әр қадамның көлбеуліктерімен. */
  function walkODE(f, x0, y0, x1, n, rule) {
    const h = (x1 - x0) / n, P = [[x0, y0]], ks = [];
    for (let i = 0; i < n; i++) { const [x, y] = P[i], s = stepODE(f, x, y, h, rule); if (!isFinite(s.y) || abs(s.y) > 1e8) break; ks.push(s.k); P.push([x0 + (i + 1) * h, s.y]); }
    P.k = ks;
    return P;
  }
  /** Шешімнің өзі: RK4 өте ұсақ қадаммен. */
  const trueODE = (f, x0, y0, x1, n) => walkODE(f, x0, y0, x1, n || 1200, "rk4");

  /** Қайталанатын әдістер: әр қадамның толық күйі. */
  const ITER = {
    bisect(f, a, b, n) { const out = []; let fa = f(a), fb = f(b); for (let i = 0; i < n; i++) { const m = (a + b) / 2, w = f(m); out.push({ a, b, m, fa, fb, fm: w }); if (w === 0) break; if (fa * w < 0) { b = m; fb = w; } else { a = m; fa = w; } } return out; },
    newton(f, x, n, df) { const out = [{ x }]; for (let i = 0; i < n; i++) { const y = f(x), k = df ? df(x) : deriv(f, x), w = x - y / k; Object.assign(out[i], { y, k }); if (!isFinite(w) || abs(k) < 1e-12) { out.stop = true; break; } out.push({ x: x = w }); if (abs(w) > 1e9) { out.stop = true; break; } } return out; },
    secant(f, a, b, n) { const out = [{ x: a }, { x: b }]; for (let i = 0; i < n; i++) { const p = out[i].x, q = out[i + 1].x, d = f(q) - f(p); if (abs(d) < 1e-15) break; out.push({ x: q - f(q) * (q - p) / d }); } return out; },
    fixed(g, x, n) { const out = [{ x }]; for (let i = 0; i < n; i++) { x = g(x); if (!isFinite(x) || abs(x) > 1e9) { out.stop = true; break; } out.push({ x }); } return out; },
    /** Ax = b: Якоби не Зейдель; path - жазықтықтағы жол (тек 2 белгісіз). */
    linear(A, b, x0, n, seidel) {
      const m = A.length, out = [x0.slice()], path = [x0.slice()];
      for (let k = 0; k < n; k++) {
        const old = out[k], x = old.slice();
        for (let i = 0; i < m; i++) { let s = b[i]; for (let j = 0; j < m; j++) if (j !== i) s -= A[i][j] * (seidel ? x : old)[j]; x[i] = s / A[i][i]; if (seidel) path.push(x.slice()); }
        if (!seidel) path.push(x.slice());
        out.push(x);
        if (!x.every((v) => isFinite(v) && abs(v) < 1e9)) break;
      }
      out.path = path;
      return out;
    },
    descent(f, x, a, n, how) {
      const out = [{ p: x, f: f(...x) }];
      for (let i = 0; i < n; i++) {
        const p = out[i].p, g = grad(f, ...p); out[i].g = g;
        let d = [-a * g[0], -a * g[1]];
        if (how === "newton") { const s = solve(hess(f, ...p), g); if (!s) { out.stop = true; break; } d = [-s[0], -s[1]]; }
        const q = [p[0] + d[0], p[1] + d[1]];
        if (!q.every((v) => isFinite(v) && abs(v) < 1e7)) { out.stop = true; break; }
        out.push({ p: q, f: f(...q) });
      }
      const last = out[out.length - 1]; if (!last.g) last.g = grad(f, ...last.p);
      return out;
    }
  };
  const lagrange = (P, x) => sum(P.map((p, i) => p[1] * basis(P, i, x))), basis = (P, i, x) => P.reduce((s, q, j) => (j === i ? s : s * (x - q[0]) / (P[i][0] - q[0])), 1);

  /* ---------------- деңгей сызықтары ---------------- */
  /** f мәндерінің торы: win = [x0, x1, y0, y1]. */
  function field(f, win, nx, ny) {
    const [x0, x1, y0, y1] = win, v = [];
    for (let j = 0; j <= ny; j++) { const r = new Float64Array(nx + 1); for (let i = 0; i <= nx; i++) r[i] = f(x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny); v.push(r); }
    return { v, nx, ny, win, f };
  }
  /** Әдемі деңгейлер: терезедегі мәндердің негізгі бөлігіне шамамен count дана. */
  function levels(F, count) {
    const all = []; F.v.forEach((r) => r.forEach((q) => { if (isFinite(q)) all.push(q); }));
    if (!all.length) return [];
    all.sort((a, b) => a - b);
    const lo = all[0], hi = all[floor((all.length - 1) * .93)];
    return hi - lo < 1e-12 ? [] : ticks(lo, hi, count || 10).filter((q) => q > lo + 1e-12);
  }
  /** Маршты квадраттар: f = c сызықтары, буындары жалғанған. closed: f >= c облысының тұйық шекарасы (бояуға). */
  function contour(F, c, closed) {
    const { v, nx, ny, win: [x0, x1, y0, y1], f } = F, pad = closed ? 1 : 0, W = nx + 2 * pad, H = ny + 2 * pad;
    const X = (i) => x0 + (x1 - x0) * clamp(i - pad, 0, nx) / nx, Y = (j) => y0 + (y1 - y0) * clamp(j - pad, 0, ny) / ny;
    const at = (i, j) => { const p = i - pad, q = j - pad; if (p < 0 || q < 0 || p > nx || q > ny) return -INF; const w = v[q][p]; return isFinite(w) ? w : w === INF ? 1e300 : -INF; };
    const cut = (i, j, k, l) => {                            // қабырғадағы қиылысу: сызықтық жуықтау, сосын екі рет дәлдеу
      const a = at(i, j), b = at(k, l), p = [X(i), Y(j)], q = [X(k), Y(l)];
      if (a === -INF || b === -INF) return a === -INF ? q : p;
      let s = clamp((c - a) / (b - a), 0, 1), lo = 0, hi = 1, fa = a - c;
      for (let t = 0; t < 2 && f; t++) { const w = f(p[0] + s * (q[0] - p[0]), p[1] + s * (q[1] - p[1])) - c; if (!isFinite(w) || w === 0) break; if (fa * w < 0) hi = s; else { lo = s; fa = w; } const g = f(p[0] + hi * (q[0] - p[0]), p[1] + hi * (q[1] - p[1])) - c; const d = lo + (hi - lo) * fa / (fa - g); if (!isFinite(d)) break; s = clamp(d, lo, hi); }
      return [p[0] + s * (q[0] - p[0]), p[1] + s * (q[1] - p[1])];
    };
    const key = (e, i, j) => (e ? 1 : 0) + 2 * (i + (W + 1) * j), pts = new Map(), next = new Map();   // e = 0: көлденең қабырға (i,j)-(i+1,j); 1: тік (i,j)-(i,j+1)
    const pt = (e, i, j) => { const k = key(e, i, j); if (!pts.has(k)) pts.set(k, e ? cut(i, j, i, j + 1) : cut(i, j, i + 1, j)); return k; };
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const a = at(i, j), b = at(i + 1, j), d = at(i + 1, j + 1), e = at(i, j + 1);
      if (!closed && (a === -INF || b === -INF || d === -INF || e === -INF)) continue;
      const m = (a >= c ? 1 : 0) | (b >= c ? 2 : 0) | (d >= c ? 4 : 0) | (e >= c ? 8 : 0);
      if (m === 0 || m === 15) continue;
      const B = () => pt(0, i, j), R = () => pt(1, i + 1, j), T = () => pt(0, i, j + 1), L = () => pt(1, i, j), go = (p, q) => next.set(p, q);   // бағыты: f >= c сол жақта
      const mid = m === 5 || m === 10 ? (f && !closed ? f((X(i) + X(i + 1)) / 2, (Y(j) + Y(j + 1)) / 2) : (a + b + d + e) / 4) >= c : false;
      ({ 1: () => go(B(), L()), 2: () => go(R(), B()), 3: () => go(R(), L()), 4: () => go(T(), R()), 6: () => go(T(), B()), 7: () => go(T(), L()), 8: () => go(L(), T()), 9: () => go(B(), T()), 11: () => go(R(), T()), 12: () => go(L(), R()), 13: () => go(B(), R()), 14: () => go(L(), B()),
        5: () => { if (mid) { go(B(), R()); go(T(), L()); } else { go(B(), L()); go(T(), R()); } }, 10: () => { if (mid) { go(L(), B()); go(R(), T()); } else { go(R(), B()); go(L(), T()); } } })[m]();
    }
    const out = [], heads = new Set(next.keys());
    next.forEach((q) => heads.delete(q));
    const trace = (k0) => { const l = [pts.get(k0)]; let k = k0; while (next.has(k)) { const n = next.get(k); next.delete(k); l.push(pts.get(n)); k = n; if (k === k0) break; } return l; };
    [...heads].forEach((k) => out.push(trace(k)));
    while (next.size) out.push(trace(next.keys().next().value));
    return out.filter((l) => l.length > 1);
  }

  /* ---------------- жазықтықтағы көпбұрыш, сызықтық бағдарламалау ---------------- */
  const area = (P) => abs(P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - p[1] * q[0]; }, 0)) / 2;
  /** Көпбұрыштан a·x + b·y <= c бөлігі ғана қалады. */
  function clip(P, a, b, c) {
    const out = [], g = (p) => a * p[0] + b * p[1] - c, e = 1e-9 * max(1, abs(c));
    P.forEach((p, i) => { const q = P[(i + 1) % P.length], u = g(p), w = g(q); if (u <= e) out.push(p); if ((u < -e && w > e) || (u > e && w < -e)) { const t = u / (u - w); out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]); } });
    return out.filter((p, i) => { const q = out[(i + 1) % out.length]; return out.length === 1 || hypot(p[0] - q[0], p[1] - q[1]) > 1e-9; });
  }
  const region = (cons, big) => cons.reduce((P, c) => (P.length ? clip(P, ...c) : P), [[-big, -big], [big, -big], [big, big], [-big, big]]);

  /* ---------------- графтар ---------------- */
  /** Дейкстра: әр қадамда қай төбе бекітілді, белгілер қандай болды. E: [[u, v, w], …]. */
  function dijkstra(n, E, s, directed) {
    const d = Array(n).fill(INF), prev = Array(n).fill(-1), done = Array(n).fill(false), steps = [];
    d[s] = 0;
    for (;;) {
      let u = -1;
      for (let i = 0; i < n; i++) if (!done[i] && d[i] < INF && (u < 0 || d[i] < d[u])) u = i;
      if (u < 0) break;
      done[u] = true;
      const up = [];
      E.forEach(([a, b, w], i) => { const v = a === u ? b : b === u && !directed ? a : -1; if (v >= 0 && !done[v]) { const q = d[u] + w; up.push({ v, e: i, old: d[v], now: q, ok: q < d[v] - 1e-12 }); if (q < d[v] - 1e-12) { d[v] = q; prev[v] = i; } } });
      steps.push({ u, up, d: d.slice(), prev: prev.slice(), done: done.slice() });
    }
    const path = (t) => { const vs = [t], es = []; let v = t; while (prev[v] >= 0) { const e = E[prev[v]]; es.unshift(prev[v]); v = e[0] === v ? e[1] : e[0]; vs.unshift(v); } return { vs, es }; };
    return { d, prev, steps, path };
  }
  const finder = (n) => { const p = range(n), f = (a) => (p[a] === a ? a : (p[a] = f(p[a]))); return { find: f, join: (a, b) => { a = f(a); b = f(b); if (a === b) return false; p[a] = b; return true; } }; };
  /** Крускал: қабырғалар салмағы бойынша, әрқайсысы алынды ма. */
  function kruskal(n, E) {
    const u = finder(n), order = range(E.length).sort((a, b) => E[a][2] - E[b][2] || a - b);
    return order.map((i) => ({ e: i, ok: u.join(E[i][0], E[i][1]) }));
  }
  function parts(n, E, used) { const u = finder(n); E.forEach((e, i) => { if (!used || used(i)) u.join(e[0], e[1]); }); return range(n, (i) => u.find(i)); }
  const degrees = (n, E) => { const d = Array(n).fill(0); E.forEach(([a, b]) => { d[a]++; d[b]++; }); return d; };
  /** Эйлер жолы не циклы (Хирхольцер); жоқ болса - null. Қайтарады: қабырғалар мен төбелер реті. */
  function euler(n, E) {
    const d = degrees(n, E), odd = range(n).filter((i) => d[i] % 2), comp = parts(n, E), live = range(n).filter((i) => d[i]);
    if (!E.length || odd.length > 2 || live.some((i) => comp[i] !== comp[live[0]])) return null;
    const used = E.map(() => false), out = [], ve = [], stack = [[odd.length ? odd[0] : live[0], -1]];
    while (stack.length) { const [v] = stack[stack.length - 1], i = E.findIndex((e, k) => !used[k] && (e[0] === v || e[1] === v)); if (i < 0) { const [w, e] = stack.pop(); ve.push(w); if (e >= 0) out.push(e); } else { used[i] = true; stack.push([E[i][0] === v ? E[i][1] : E[i][0], i]); } }
    return { es: out.reverse(), vs: ve.reverse(), cycle: !odd.length };
  }
  const crossing = (p, q, r, s) => { const o = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); return o(p, q, r) * o(p, q, s) < -1e-12 && o(r, s, p) * o(r, s, q) < -1e-12; };
  const segDist = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
  /** Төбелердің орны: шеңберден басталатын серіппелі модель бірнеше бастамадан; қиылысуы аз, қабырғасы бөтен төбеге жабыспайтыны таңдалады. Нәтиже [-1; 1] квадратында. */
  function layout(n, E, seed) {
    if (n === 1) return [[0, 0]];
    if (n === 2) return [[-1, 0], [1, 0]];
    const pairs = E.filter((e) => e[0] !== e[1]), rnd = M.rng(M.hash("net" + n + JSON.stringify(E.map((e) => [e[0], e[1]])) + (seed || "")));
    let best = null;
    for (let t = 0; t < 26; t++) {
      const ord = range(n); if (t) for (let i = n - 1; i > 0; i--) { const j = floor(rnd() * (i + 1)); [ord[i], ord[j]] = [ord[j], ord[i]]; }
      const P = []; ord.forEach((v, i) => { const a = PI / 2 - 2 * PI * i / n; P[v] = [cos(a), sin(a)]; });
      if (t % 3) for (let it = 0, T = .22; it < 260; it++, T *= .985) {
        const D = P.map(() => [0, 0]), k = 1.25 / sqrt(n);
        for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) { const dx = P[i][0] - P[j][0], dy = P[i][1] - P[j][1], r = max(.01, hypot(dx, dy)), q = k * k / r / r; D[i][0] += dx * q; D[i][1] += dy * q; D[j][0] -= dx * q; D[j][1] -= dy * q; }
        pairs.forEach(([a, b]) => { const dx = P[a][0] - P[b][0], dy = P[a][1] - P[b][1], r = max(.01, hypot(dx, dy)), q = r / k; D[a][0] -= dx * q; D[a][1] -= dy * q; D[b][0] += dx * q; D[b][1] += dy * q; });
        P.forEach((p, i) => { const r = max(1e-9, hypot(...D[i])), s = min(r, T) / r; p[0] += D[i][0] * s; p[1] += D[i][1] * s; });
      }
      const Q = fitBox(P);
      let c = 0;
      for (let i = 0; i < pairs.length; i++) for (let j = 0; j < i; j++) { const [a, b] = pairs[i], [p, q] = pairs[j]; if (new Set([a, b, p, q]).size === 4 && crossing(Q[a], Q[b], Q[p], Q[q])) c += 1; }
      let close = INF; for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) close = min(close, hypot(Q[i][0] - Q[j][0], Q[i][1] - Q[j][1]));
      let thin = INF; pairs.forEach(([a, b]) => { for (let i = 0; i < n; i++) if (i !== a && i !== b) thin = min(thin, segDist(Q[i], Q[a], Q[b])); });
      const len = pairs.map(([a, b]) => hypot(Q[a][0] - Q[b][0], Q[a][1] - Q[b][1])), score = c * 1.2 + max(0, .62 - close) * 5 + max(0, .34 - thin) * 6 + (len.length ? (max(...len) - min(...len)) * .25 : 0);
      if (!best || score < best.score - 1e-9) best = { score, P: Q, c };
    }
    return best.P;
  }
  function fitBox(P) {
    const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), x0 = min(...xs), x1 = max(...xs), y0 = min(...ys), y1 = max(...ys), w = x1 - x0 || 1, h = y1 - y0 || 1;
    return P.map((p) => [w < 1e-6 ? 0 : 2 * (p[0] - x0) / w - 1, h < 1e-6 ? 0 : 2 * (p[1] - y0) / h - 1]);
  }

  /* ---------------- Марков тізбегі ---------------- */
  const vecMat = (v, P) => P[0].map((_, j) => sum(v.map((a, i) => a * P[i][j])));
  /** Күйлердің түбі: шықпайтын топтар (тұйық кластар) және өтпелі күйлер. */
  function classes(P) {
    const n = P.length, R = P.map((r, i) => r.map((p, j) => p > 1e-15 || i === j));
    for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) if (R[i][k]) for (let j = 0; j < n; j++) if (R[k][j]) R[i][j] = true;
    const seen = Array(n).fill(false), closed = [];
    for (let i = 0; i < n; i++) { if (seen[i]) continue; const c = range(n).filter((j) => R[i][j] && R[j][i]); c.forEach((j) => { seen[j] = true; }); if (c.every((a) => range(n).every((b) => !R[a][b] || c.includes(b)))) closed.push(c); }
    return { closed, transient: range(n).filter((i) => !closed.some((c) => c.includes(i))) };
  }
  /** Стационар үлестірім: жалғыз тұйық класс болса ғана; әйтпесе null. */
  function stationary(P) {
    const n = P.length, { closed } = classes(P);
    if (closed.length !== 1) return null;
    const A = range(n, (i) => range(n, (j) => (i === n - 1 ? 1 : P[j][i] - (i === j ? 1 : 0))));
    return solve(A, range(n, (i) => (i === n - 1 ? 1 : 0)));
  }
  /** Жұту ықтималдықтары: h[i][k] - i-ден шыққан жүргінші k-тұйық класта қалады. steps[i] - орташа қадам саны. */
  function absorb(P) {
    const { closed, transient: T } = classes(P), n = P.length;
    if (!T.length) return { closed, h: range(n, (i) => closed.map((c) => +c.includes(i))), steps: Array(n).fill(0) };
    const A = T.map((i) => T.map((j) => (i === j ? 1 : 0) - P[i][j])), cols = closed.map((c) => solve(A, T.map((i) => sum(c.map((j) => P[i][j]))))), s = solve(A, T.map(() => 1));
    return { closed, h: range(n, (i) => { const a = T.indexOf(i); return closed.map((c, k) => (a < 0 ? +c.includes(i) : cols[k][a])); }), steps: range(n, (i) => { const a = T.indexOf(i); return a < 0 ? 0 : s[a]; }) };
  }
  /** Период: күйге қайтудың қадам сандарының ЕҮОБ-ы (жалғыз тұйық класс үшін). */
  function period(P, c) {
    const lev = { [c[0]]: 0 }, q = [c[0]]; let g = 0;
    while (q.length) { const i = q.shift(); c.forEach((j) => { if (P[i][j] <= 1e-15) return; if (lev[j] == null) { lev[j] = lev[i] + 1; q.push(j); } else g = gcd(g, lev[i] + 1 - lev[j]); }); }
    return g || 1;
  }
  const pick = (row, u) => { let c = 0; for (let j = 0; j < row.length; j++) { c += row[j]; if (u < c) return j; } return row.reduce((k, p, j) => (p > 0 ? j : k), 0); };

  /* ---------------- арифметика ---------------- */
  /** Евклид алгоритмі: [[a, b, бөлінді, қалдық], …]. */
  const euclid = (a, b) => { const out = []; while (b) { out.push([a, b, floor(a / b), a % b]); [a, b] = [b, a % b]; } return out; };
  const factors = (n) => { const out = []; for (let p = 2; p * p <= n; p++) while (n % p === 0) { out.push(p); n /= p; } if (n > 1) out.push(n); return out; };
  /** Бағандап есептеу. Сан - цифрлар жолы ("24.7"); қайтарады: торға жазылатын жолдар мен қадамдар. */
  const digits = (s) => { const [a, b] = String(s).split("."); return { int: a, dec: b || "" }; };
  function columnAdd(nums, minus) {
    const D = nums.map(digits), dec = max(...D.map((d) => d.dec.length)), len = max(...D.map((d) => d.int.length)), rows = D.map((d) => (d.int.padStart(len, " ") + d.dec.padEnd(dec, " ")).split("")), W = len + dec, at = (r, i) => (rows[r][i] === " " || rows[r][i] == null ? 0 : +rows[r][i]), res = Array(W).fill(" "), steps = [];
    let c = 0;
    for (let i = W - 1; i >= 0; i--) {
      if (minus) { let d = at(0, i) - c, e = at(1, i), b = 0; if (d < e) { b = 1; d += 10; } res[i] = String(d - e); steps.push({ i, top: at(0, i), down: e, was: c, borrow: b, r: d - e }); c = b; }
      else { const l = rows.map((_, r) => at(r, i)), s = sum(l) + c; res[i] = String(s % 10); steps.push({ i, l, was: c, s, r: s % 10, carry: floor(s / 10) }); c = floor(s / 10); }
    }
    let head = "";
    if (!minus && c) head = String(c);
    let k = 0; while (minus && k < len - 1 && res[k] === "0") res[k++] = " ";
    return { rows, res, head, dec, len, steps };
  }
  /** Көбейту: әр цифрға толық емес көбейтінді, тасымалдарымен. */
  function columnMul(a, b) {
    const A = digits(a), B = digits(b), x = (A.int + A.dec).replace(/^0+(?=\d)/, ""), y = (B.int + B.dec).replace(/^0+(?=\d)/, ""), dec = A.dec.length + B.dec.length, parts = [], steps = [];
    [...y].reverse().forEach((q, s) => { let c = 0; const out = [], car = []; [...x].reverse().forEach((d, i) => { const w = +d * +q + c; car.push(c); out.unshift(w % 10); steps.push({ s, i, d: +d, q: +q, was: c, w, r: w % 10, carry: floor(w / 10) }); c = floor(w / 10); }); if (c) out.unshift(c); parts.push({ s, q: +q, d: out.join("") }); });
    const big = (BigInt(x) * BigInt(y)).toString().padStart(dec + 1, "0");
    return { x, y, dec, parts, steps, res: dec ? big.slice(0, -dec) + "," + big.slice(-dec) : big };
  }
  /** Бұрыштап бөлу: әр қадамда толық емес бөлінгіш, цифр, көбейтінді, қалдық. frac - үтірден кейін неше цифрға дейін. */
  function columnDiv(a, b, frac) {
    const s = String(a), steps = []; let cur = 0, q = "", started = false, i = 0;
    for (; i < s.length; i++) { cur = cur * 10 + +s[i]; const d = floor(cur / b); if (d || started || i === s.length - 1) { steps.push({ at: i, cur, d, prod: d * b, rest: cur - d * b }); q += d; started = true; } cur -= d * b; }
    let r = cur, dec = "";
    for (let k = 0; k < (frac || 0) && r; k++) { r *= 10; const d = floor(r / b); steps.push({ at: s.length + k, cur: r, d, prod: d * b, rest: r - d * b, dec: true }); dec += d; r -= d * b; }
    return { a: s, b, q, dec, rest: r, steps };
  }

  /* ---------------- топтар мен алмастырулар ---------------- */
  const compose = (p, q) => q.map((v) => p[v]);              // (p∘q)(i) = p(q(i))
  function cycles(p) { const seen = [], out = []; p.forEach((_, i) => { if (seen[i]) return; const c = []; let j = i; while (!seen[j]) { seen[j] = true; c.push(j); j = p[j]; } out.push(c); }); return out; }
  const inversions = (p) => { const out = []; for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (p[i] > p[j]) out.push([i, j]); return out; };
  /** Кэли кестесінің қасиеттері; бұзылса, нақты мысалымен. */
  function groupCheck(t) {
    const n = t.length, r = range(n), out = { closed: null, assoc: null, unit: null, inverse: null, comm: null };
    r.some((i) => r.some((j) => (t[i][j] == null || t[i][j] < 0 || t[i][j] >= n) && (out.closed = [i, j])));
    if (!out.closed) r.some((i) => r.some((j) => r.some((k) => t[t[i][j]][k] !== t[i][t[j][k]] && (out.assoc = [i, j, k]))));
    const e = r.find((i) => r.every((j) => t[i][j] === j && t[j][i] === j));
    out.e = e == null ? -1 : e;
    if (e == null) out.unit = [0]; else { const bad = r.find((i) => !r.some((j) => t[i][j] === e && t[j][i] === e)); if (bad != null) out.inverse = [bad]; }
    r.some((i) => r.some((j) => t[i][j] !== t[j][i] && (out.comm = [i, j])));
    return out;
  }
  const orderOf = (t, a, e) => { let k = 1, x = a; while (x !== e && k <= t.length) { x = t[x][a]; k++; } return x === e ? k : 0; };

  const CORE = { val, fmt, asFrac, niceStep, ticks, gcd, mv, mm, det2, eig2, morph, solve, lgam, binom, gamP, betI, Phi, dist, quant, mean, median, five, vari, regress, sse, fn1, fn2, integ, quad, ext, root, deriv, grad, hess, stepODE, walkODE, trueODE, ITER, lagrange,
    field, levels, contour, area, clip, region, dijkstra, kruskal, parts, degrees, euler, layout, vecMat, classes, stationary, absorb, period, pick, euclid, factors, columnAdd, columnMul, columnDiv, compose, cycles, inversions, groupCheck, orderOf, range, rng: M.rng, hash: M.hash };

  /* ---------- Суреттің өлшемі: DOM-сыз бөлігі. Жинаушы node-та әр есеп үшін осыны дәл жауаппен салыстырады ---------- */
  const mat = (A) => A.map((r) => r.map(val)), pt2 = (v) => v.map(val);
  /** Палетка: дөңес көпбұрышқа қабырғасы 1/n торшаның қаншасы толық, қаншасы жартылай түседі. draw(x, y, саны, толық па). */
  function cells(poly, n, draw) {
    const q = 1 / n, e = 1e-9, ys = poly.map((p) => p[1]), S = abs(area(poly)); let full = 0, part = 0;
    if (S < 1e-9) return { full, part, S: 0 };
    const cut = (y) => { let l = Infinity, r = -Infinity; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length]; if (min(a[1], b[1]) - 1e-12 > y || max(a[1], b[1]) + 1e-12 < y) return; const at = abs(b[1] - a[1]) < 1e-12 ? [a[0], b[0]] : [a[0] + (clamp(y, min(a[1], b[1]), max(a[1], b[1])) - a[1]) / (b[1] - a[1]) * (b[0] - a[0])]; at.forEach((x) => { l = min(l, x); r = max(r, x); }); }); return [l, r]; };
    for (let j = floor(min(...ys) * n + e); j < max(...ys) * n - e; j++) {
      const y0 = j * q, y1 = y0 + q, A = cut(y0), B = cut(y1), inside = poly.filter((p) => p[1] > y0 && p[1] < y1).map((p) => p[0]);
      const l = min(A[0], B[0], ...inside), r = max(A[1], B[1], ...inside), fl = max(A[0], B[0]), fr = min(A[1], B[1]), whole = isFinite(A[0]) && isFinite(B[0]) && A[1] >= A[0] && B[1] >= B[0];
      const i0 = floor(l * n + e), i1 = ceil(r * n - e), f0 = whole ? ceil(fl * n - e) : 0, f1 = whole ? floor(fr * n + e) : 0, f = max(0, f1 - f0);
      full += f; part += i1 - i0 - f;
      if (draw) { if (f) { draw(f0 * q, y0, f, true); if (f0 > i0) draw(i0 * q, y0, f0 - i0, false); if (i1 > f1) draw(f1 * q, y0, i1 - f1, false); } else if (i1 > i0) draw(i0 * q, y0, i1 - i0, false); }
    }
    return { full, part, S: (full + part / 2) / n / n };
  }
  /** MS[түрі][суреті](дерек, n): n = 0 - ең дәл мәні. EXS - дерегіндегі өрнектер (жинаушы бәрін оқып көреді). */
  const NAMES = ["grid", "iterate", "contour", "bars", "tree", "net", "numline", "blocks"], KINDS = {}, MS = {}, EXS = {};
  NAMES.forEach((k) => { KINDS[k] = {}; MS[k] = {}; EXS[k] = {}; });
  const PIC = HAS_DOM ? window.AO17Pic : require("./math-taldau-pic.js");
  if (!PIC) return;

  MS.grid.map = (d, n) => { const A = mat(d.A); return cells([[0, 0], [A[0][0], A[1][0]], [A[0][0] + A[0][1], A[1][0] + A[1][1]], [A[0][1], A[1][1]]], n || 256).S; };
  MS.grid.eig = (d) => max(...eig2(mat(d.A)).vals.map(abs), 0);
  MS.grid.proj = (d) => { const a = pt2(d.a), b = pt2(d.b), u = hypot(...a); let l = -99 * u, r = 99 * u; const D = (s) => hypot(b[0] - s * a[0] / u, b[1] - s * a[1] / u); for (let i = 0; i < 200; i++) { const m = l + (r - l) / 3, w = r - (r - l) / 3; if (D(m) < D(w)) r = w; else l = m; } return (l + r) / 2; };
  /** n-қадамдағы үлестірім; n < 0 болса, шектегі орташа (жиілік): (1/T)·Σ p^(t). */
  const stepDist = (P, p0, n) => { let p = p0.slice(); for (let i = 0; i < n; i++) p = vecMat(p, P); return p; };
  const occupancy = (P, p0, T) => { let p = p0.slice(); const s = p.map(() => 0); for (let i = 0; i < T; i++) { p = vecMat(p, P); p.forEach((v, j) => { s[j] += v / T; }); } return s; };
  const start = (p, n) => (Array.isArray(p.s) ? p.s.map(val) : range(n, (i) => (i === (p.s || 0) ? 1 : 0)));

  MS.net.markov = (d) => { const T = mat(d.P), s0 = start(d, T.length), w = d.at || 0; return d.n != null ? stepDist(T, s0, d.n)[w] : occupancy(T, s0, 20000)[w]; };
  MS.net.absorb = (d) => { const T = mat(d.P), n = T.length; let p = start(d, n), s = 0; const a = T.map((r, i) => r[i] === 1); for (let i = 0; i < 20000; i++) { s += p.reduce((q, v, j) => q + (a[j] ? 0 : v), 0); p = vecMat(p, T); } return d.q === "steps" ? s : p[d.at || 0]; };
  MS.net.path = (d) => dijkstra(d.names.length, d.E, d.s, d.dir).d[d.t];

  /** Барлық қаңқалы ағаштың салмағы (саны лимиттен асса - null). */
  function allTrees(n, E, lim) {
    const out = [], root = range(n, (i) => i);
    const go = (i, comp, used, w) => {
      if (out.length > lim) return;
      if (used === n - 1) { out.push(w); return; }
      if (E.length - i < n - 1 - used) return;
      const a = comp[E[i][0]], b = comp[E[i][1]];
      if (a !== b) go(i + 1, comp.map((c) => (c === b ? a : c)), used + 1, w + E[i][2]);
      const left = comp.slice(); let k = new Set(comp).size;                    // қалған қабырғалар бәрін біріктіре ала ма
      for (let j = i + 1; j < E.length && k > 1; j++) { const x = left[E[j][0]], y = left[E[j][1]]; if (x !== y) { left.forEach((c, q) => { if (c === y) left[q] = x; }); k--; } }
      if (k === 1) go(i + 1, comp, used, w);
    };
    if (n > 1) go(0, root, 0, 0);
    return out.length > lim ? null : out;
  }
  MS.net.mst = (d) => { const n = d.names.length, a = d.E.length <= 16 ? allTrees(n, d.E, 30000) : null; return a ? min(...a) : kruskal(n, d.E).filter((q) => q.ok).reduce((s, q) => s + d.E[q.e][2], 0); };

  MS.iterate.bisect = (d) => { const s = ITER.bisect(fn1(d.f, "x"), val(d.a), val(d.b), 60); return s[s.length - 1].m; };
  MS.iterate.newton = (d) => { const s = ITER.newton(fn1(d.f, "x"), val(d.x0), 40, d.g ? fn1(d.g, "x") : null); return s[s.length - 1].x; };
  MS.iterate.secant = (d) => { const s = ITER.secant(fn1(d.f, "x"), val(d.x0), val(d.x1), 40); return s[s.length - 1].x; };
  MS.iterate.fixed = (d) => { const s = ITER.fixed(fn1(d.g, "x"), val(d.x0), 4000); return s.stop ? NaN : s[s.length - 1].x; };
  MS.iterate.linear = (d) => { const s = ITER.linear(mat(d.A), d.b.map(val), d.x0 ? d.x0.map(val) : d.b.map(() => 0), 2000, d.how !== "jacobi"); return s[s.length - 1][d.at || 0]; };
  MS.iterate.quad = (d, n) => quad(fn1(d.f, "x"), val(d.a), val(d.b), n || 4096, d.rule || "trap");
  MS.iterate.ode = (d, n) => { const w = walkODE(fn2(d.f, ["x", "y"]), val(d.x0), val(d.y0), val(d.x1), n || 4000, "rk4"); return w[w.length - 1][1]; };
  MS.iterate.interp = (d) => lagrange(d.pts.map(pt2), val(d.x));
  const one = (...k) => (d) => k.filter((q) => d[q] != null).map((q) => [d[q], ["x"]]);
  EXS.iterate = { bisect: one("f"), newton: one("f", "g"), secant: one("f"), fixed: one("g"), quad: one("f"), ode: (d) => [[d.f, ["x", "y"]], ...(d.y ? [[d.y, ["x"]]] : [])], interp: one("f") };

  const inside = (ev, x) => (ev[0] == null || x >= val(ev[0]) - 1e-9) && (ev[1] == null || x <= val(ev[1]) + 1e-9), overF = (F, ev) => (ev[1] == null ? 1 : F(val(ev[1]))) - (ev[0] == null ? 0 : F(val(ev[0])));
  MS.bars.dist = (d) => { const D = dist(d.D); return D.disc ? sum(D.xs.map((x, i) => ((d.set ? d.set.some((q) => near(val(q), x)) : inside(d.ev || [null, null], x)) ? D.p[i] : 0))) : overF(D.F, d.ev || [null, null]); };
  MS.bars.balance = (d) => { const x = d.x.map(val), w = (d.p || d.x.map(() => 1)).map(val), T = (c) => sum(x.map((v, i) => w[i] * (v - c))); return root(T, min(...x) - 1, max(...x) + 1); };
  MS.bars.test = (d) => { const D = dist(d.D), s = val(d.stat), F = D.F(s); return d.side === "left" ? F : d.side === "right" ? 1 - F : 2 * min(F, 1 - F); };
  MS.bars.box = (d) => { const x = d.x.map(val), f = five(x); return d.q === "mean" ? mean(x) : f[d.q || "med"]; };
  MS.bars.hist = (d) => { if (d.x) { const x = d.x.map(val); return d.q === "med" ? median(x) : d.q === "s" ? sqrt(vari(x)) : mean(x); } const g = d.bins.map((b) => b.map(val)), n = sum(g.map((b) => b[2])), mu = sum(g.map((b) => (b[0] + b[1]) / 2 * b[2])) / n; return d.q === "s" ? sqrt(sum(g.map((b) => ((b[0] + b[1]) / 2 - mu) ** 2 * b[2])) / n) : mu; };
  /** Көлбеуді қалдықтар квадратының қосындысын тікелей кішірейтіп табу: формулаға тәуелсіз тексеру. */
  MS.bars.scatter = (d) => { const P = d.pts.map(pt2), mx = mean(P.map((q) => q[0])), my = mean(P.map((q) => q[1])), S = (b) => sum(P.map((q) => (q[1] - my - b * (q[0] - mx)) ** 2)); let a = -1e3, z = 1e3; const w = max(...P.map((q) => abs(q[1] - my))) / max(1e-9, max(...P.map((q) => abs(q[0] - mx)))); a = -4 * w - 1; z = 4 * w + 1; for (let i = 0; i < 200; i++) { const p = a + (z - a) / 3, q = z - (z - a) / 3; if (S(p) < S(q)) z = q; else a = p; } return (a + z) / 2; };
  MS.bars.ci = (d) => { const lv = val(d.level || .95), D = dist(d.t ? { d: "t", k: d.n - 1 } : { d: "normal" }), c = quant(D, (1 + lv) / 2); return D.F(c) - D.F(-c); };
  MS.bars.clt = (d) => { const D = dist(d.D), n = d.n || 30; return d.q === "sum" ? D.sd * sqrt(n) : D.sd / sqrt(n); };
  MS.bars.paths = (d) => {
    const T = val(d.T || 20), k = d.kind || "walk", p = val(d.p == null ? .5 : d.p), l = val(d.l || 1), s = val(d.s == null ? 1 : d.s), mu = val(d.mu || 0), x0 = val(d.x0 || 0);
    if (d.ev) { if (k === "walk") { const D = dist({ d: "binom", n: T, p }); return sum(D.xs.map((q, i) => (inside(d.ev, x0 + 2 * q - T) ? D.p[i] : 0))); } if (k === "poisson") { const D = dist({ d: "poisson", l: l * T }); return sum(D.xs.map((q, i) => (inside(d.ev, x0 + q) ? D.p[i] : 0))); } return overF((v) => (k === "geo" ? (v <= 0 ? 0 : Phi((log(v / x0) - (mu - s * s / 2) * T) / (s * sqrt(T)))) : Phi((v - x0 - mu * T) / (s * sqrt(T)))), d.ev); }
    const m = k === "walk" ? x0 + T * (2 * p - 1) : k === "poisson" ? x0 + l * T : k === "geo" ? x0 * exp(mu * T) : x0 + mu * T; return d.q === "var" ? (k === "walk" ? 4 * T * p * (1 - p) : k === "poisson" ? l * T : k === "geo" ? m * m * (exp(s * s * T) - 1) : s * s * T) : m;
  };
  MS.bars.mle = (d) => { const X = d.x.map(val), k = d.kind, g = (t) => sum(X.map((x) => (k === "expo" ? log(t) - t * x : k === "normal" ? -((x - t) ** 2) : k === "poisson" ? -t + x * log(t) : k === "bern" ? (x ? log(t) : log(1 - t)) : log(t) + (x - 1) * log(1 - t)))); let a = k === "normal" ? min(...X) : 1e-6, z = k === "bern" || k === "geom" ? 1 - 1e-9 : k === "expo" ? 4 / mean(X) : max(...X) + 1; for (let i = 0; i < 300; i++) { const p = a + (z - a) / 3, q = z - (z - a) / 3; if (g(p) < g(q)) a = p; else z = q; } return (a + z) / 2; };
  EXS.bars = { dist: (d) => (d.D.d === "dens" ? d.D.f.map((q) => [q[0], ["x"]]) : []) };

  const leafP = (t, pr) => t.flatMap(([, q, kids]) => (kids && kids.length ? leafP(kids, pr * val(q)) : [pr * val(q)]));
  MS.tree.prob = (d) => { const L = leafP(d.t, 1), a = sum(d.ev.map((i) => L[i])); return d.of ? sum(d.of.map((i) => L[i])) / a : a; };
  MS.tree.venn = (d) => sum((d.want || []).map((s) => val(d.n[s])));
  MS.tree.cells = (d) => d.ev.length / (d.rows.length * d.cols.length);
  MS.tree.count = (d) => new Set(d.words).size;
  NAMES.forEach((k) => PIC.add(k, {
    mount(box, p, ctx) { const f = KINDS[k][p.m]; if (!f) throw new Error(k + ": «" + p.m + "» суреті жоқ"); return f(p, ctx) || {}; },
    measure(d, n) { const f = MS[k][d.m]; return f ? f(d, n || 0) : NaN; },
    exprs(d) { const f = EXS[k][d.m]; return f ? f(d) : []; }
  }));
  if (!HAS_DOM) { if (typeof module !== "undefined" && module.exports) module.exports = CORE; return; }

  /* =====================================================================
   *  2. Сурет салудың ортақ бөліктері (негізі math-taldau-pic.js: Plane, сырғытпа, өлшем)
   * ===================================================================== */
  const { h, tex, still } = PIC;
  const TAU = 2 * PI, DEG = 180 / PI, ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), mix = (a, b, t) => a + (b - a) * t;
  const flat = (P) => { const o = []; for (const p of P) o.push(p[0], p[1]); return o; };
  /** Сан TeX ішінде: 2{,}5. */
  const tn = (v, d, fix) => fmt(v, d, fix).replace("−", "-").replace(",", "{,}").replace("∞", "\\infty");
  /** Теңдеудің не өрнектің сол жағы: [2, -1] -> 2x-y. */
  const linTex = (cs, vs) => { let s = ""; cs.forEach((c, i) => { if (abs(c) < 1e-12) return; const a = abs(c), n = near(a, 1) ? "" : near(a, round(a)) || asFrac(a).length > 5 ? tn(a, 2) : asFrac(a).replace(/^(\d+)\/(\d+)$/, "\\frac{$1}{$2}"); s += (c < 0 ? "-" : s ? "+" : "") + n + vs[i]; }); return s || "0"; };
  const roman = (i) => "①②③④⑤⑥⑦⑧⑨"[i] || String(i + 1);

  /** Бір реттік қозғалыс: f(0..1), соңында done. Қозғалыс өшірулі болса, бірден соңғы күй. */
  function tween(ctx, ms, f, done) {
    if (ctx._tw) ctx._tw();
    if (ctx.still || !ms) { f(1); ctx.redraw(); if (done) done(); return () => {}; }
    let t0 = 0;
    const stop = ctx.loop((now) => { t0 = t0 || now; const t = clamp((now - t0) / ms, 0, 1); f(ease(t)); ctx.redraw(); if (t < 1) return true; ctx._tw = null; if (done) done(); return false; });
    return (ctx._tw = () => { stop(); ctx._tw = null; });
  }
  /** Қадамдап жүргізу: артқа, «Келесі қадам», басынан. on(i, i-ге дейінгі бағыт). Step(see="s3") сол қадамға апарады. */
  function stepper(ctx, o) {
    let i = o.at || 0;
    const ico = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
    const back = h("button", "mp-btn mb-ico", { type: "button", "aria-label": "Алдыңғы қадам", onclick: () => go(i - 1, true) }), next = h("button", "mp-btn mb-next", { type: "button", onclick: () => go(i >= o.n ? 0 : i + 1, true) }), pos = h("span", "mb-pos");
    back.innerHTML = ico("M15 5l-7 7 7 7");
    const box = h("div", "mb-step", { role: "group", "aria-label": o.aria || "Қадамдар" }, back, next, pos), paint = () => { back.disabled = i <= 0; next.textContent = i >= o.n ? "Басынан" : i ? o.next || "Келесі қадам" : o.first || o.next || "Келесі қадам"; pos.textContent = (o.show || ((q) => (q ? q + "-қадам" : "")))(i, o.n); };
    const go = (j, user) => { j = clamp(j, 0, o.n); if (j === i) return; const was = i; i = j; paint(); o.on(i, was, !!user); ctx.redraw(); };
    (o.into || ctx.ctl).append(box); paint();
    const num = (l) => l.map((q) => (/^s\d+$/.test(q) ? +q.slice(1) : -1)).filter((q) => q >= 0);
    const jump = (now, seen) => { const a = num(now || []); if (a.length || num(seen || []).length) go(max(...(a.length ? a : num(seen)))); };
    ctx.on("see", jump); setTimeout(() => { if (!ctx.dead) jump(ctx.now, ctx.seen); });
    return { el: box, go, paint, get at() { return i; }, get n() { return o.n; }, set n(v) { o.n = v; i = min(i, v); paint(); } };
  }
  /** Суреттің үстіндегі түртілетін орын (төбе, қабырға, жапырақ): көрінбейтін 44 px батырма, пернетақтамен де жетеді. */
  function spots(P) {
    const box = h("div", "mb-spots"), map = new Map();
    P.el.append(box);
    P.ctx.on("draw", () => map.forEach((s) => { if (!s.o.at) return; const [x, y] = s.o.at(); s.el.style.transform = `translate(${P.X(x).toFixed(1)}px,${P.Y(y).toFixed(1)}px)`; }));
    return {
      set(id, o) {
        let s = map.get(id);
        if (!s) { const el = h("button", "mb-spot", { type: "button" }); box.append(el); map.set(id, s = { el }); el.addEventListener("click", (e) => { e.stopPropagation(); if (s.o.tap) { s.o.tap(); P.ctx.redraw(); } }); el.addEventListener("pointerdown", (e) => e.stopPropagation()); }
        s.o = { ...s.o, ...o };
        const at = { "aria-label": s.o.aria, "aria-pressed": s.o.on == null ? null : String(!!s.o.on) };
        for (const k in at) if (at[k] == null) s.el.removeAttribute(k); else if (s.el.getAttribute(k) !== at[k]) s.el.setAttribute(k, at[k]);
        if (s.o.w) s.el.style.setProperty("--w", s.o.w + "px");
        s.el.hidden = !!s.o.off;
        return s.el;
      },
      get: (id) => map.get(id), clear() { map.forEach((s) => s.el.remove()); map.clear(); }
    };
  }
  /** ax + by = c түзуінің терезеден сәл асатын бөлігі: өте үлкен координата кенепте бұрмаланады, сондықтан ұзындығы терезеге қарай. */
  const lineIn = (P, a, b, c) => { const n = hypot(a, b), cx = (P.x0 + P.x1) / 2, cy = (P.y0 + P.y1) / 2, d = (c - a * cx - b * cy) / n, u = [-b / n, a / n], q = [cx + d * a / n, cy + d * b / n], L = 1.2 * hypot(P.x1 - P.x0, P.y1 - P.y0); return { q, u, p: [q[0] - L * u[0], q[1] - L * u[1], q[0] + L * u[0], q[1] + L * u[1]] }; };
  /** Өлшем: мәні әлі жоқ болса, «-» тұрады. */
  function meter(ctx, o) { const m = ctx.meter(o), out = m.el.querySelector(".mp-mv"), set = m.set, ex0 = m.exact, dash = () => { if (!isFinite(m.value)) out.textContent = "-"; }; ctx.on("reveal", dash); m.set = (q, n) => { set(q, n); dash(); }; m.exact = (e) => { ex0(e); dash(); }; dash(); return m; }
  /** Терезе: нүктелер сыятын тіктөртбұрыш, шетінде бос орын. */
  function hull(pts, pad, zero) {
    const xs = pts.map((p) => p[0]).filter(isFinite), ys = pts.map((p) => p[1]).filter(isFinite);
    if (zero !== false) { xs.push(0); ys.push(0); }
    let a = min(...xs), b = max(...xs), c = min(...ys), d = max(...ys);
    if (b - a < 1e-9) { a -= 1; b += 1; } if (d - c < 1e-9) { c -= 1; d += 1; }
    const p = pad == null ? .16 : pad, w = (b - a) * p, q = (d - c) * p;
    return [a - w, b + w, c - q, d + q];
  }
  const mirror = (r) => [-r, r, -r, r];
  /** Дәл мәні бар өлшемге арналған жазу: {v, t}. */
  const ex = (e) => (e == null ? null : Array.isArray(e) ? { v: val(e[0]), t: e[1] } : { v: val(e), t: tn(val(e), 4) });
  /** Бірнеше көрсеткішті қатар жазу: көрсетілім ғана, дәл жауаппен салыстырылмайды. */
  function facts(ctx) {
    const box = h("dl", "mb-facts"); ctx.read.append(box);
    const map = new Map();
    return { set(k, label, v, cls) { let e = map.get(k); if (!e) { e = h("div", "", null, h("dt"), h("dd")); box.append(e); map.set(k, e); tex(e.firstChild, label); e._l = label; } if (e._l !== label) { tex(e.firstChild, label); e._l = label; } if (e._v !== v) { e._v = v; if (String(v).includes("$")) tex(e.lastChild, v); else e.lastChild.textContent = v; } e.className = cls || ""; e.hidden = v == null; }, el: box };
  }
  /** Жазуында формула бар батырма: әріптері бір-бірінен алшақтамайды. */
  const btn = (ctx, label, f, o) => { const b = ctx.button(label, f, o); b.classList.add("mb-b"); return b; };
  /** Алдымен бір рет өзі жүріп көрсетеді (қозғалыс өшірулі болмаса), сосын оқушыға береді. */
  const intro = (ctx, ms, f, done) => tween(ctx, ms, f, done);
  /** Санға септік жалғауы: kz(3, 0) -> 3-ке. Ережесі _lint.py-мен бірдей: соңғы айтылатын сөзге қарай. */
  const ENDS = { 0: "ге ді ден де дің мен", 1: "ге ді ден де дің мен", 2: "ге ні ден де нің мен", 3: "ке ті тен те тің пен", 4: "ке ті тен те тің пен", 5: "ке ті тен те тің пен", 6: "ға ны дан да ның мен", 7: "ге ні ден де нің мен", 8: "ге ді ден де дің бен", 9: "ға ды дан да дың бен",
    10: "ға ды нан да ның мен", 20: "ға ны дан да ның мен", 30: "ға ды дан да дың бен", 40: "қа ты тан та тың пен", 50: "ге ді ден де дің мен", 60: "қа ты тан та тың пен", 70: "ке ті тен те тің пен", 80: "ге ді нен де нің мен", 90: "ға ды нан да ның мен", 100: "ге ді ден де дің бен", 1000: "ға ды нан да ның мен" };
  const tail = (n) => { n = abs(round(n)); if (!n) return 0; if (n % 1000 === 0) return 1000; n %= 1000; if (n % 100 === 0) return 100; n %= 100; return n % 10 || n; };
  /** c: 0 - барыс (ге), 1 - табыс (ді), 2 - шығыс (ден), 3 - жатыс (де), 4 - ілік (дің), 5 - көмектес (мен). */
  const kz = (n, c) => { const s = typeof n === "number" ? fmt(n, 4) : String(n), m = /(\d+)$/.exec(s.replace(/^.*[,.]/, "")) || [0, "0"]; return s + "-" + ENDS[tail(+m[1])].split(" ")[c]; };
  /** Реттік сан: 3-ші, 6-шы, 10-шы. */
  const nth = (n) => n + ([6, 9, 10, 20, 30, 40, 60, 90, 1000].includes(tail(n)) ? "-шы" : "-ші");
  /* ---------- Пиксельмен салу: граф, шеңбер, ұяшық сияқты өлшемі терезеге тәуелсіз бөліктерге ---------- */
  const FONT = "Inter, InterA, InterR, system-ui, sans-serif";
  function pen(P) {
    const c = P.c, col = P.ctx.color, K = () => P.k;
    const style = (s) => { const k = K(); c.strokeStyle = col(s.c || "ink", s.a); c.lineWidth = (s.w || 2) * k; c.lineJoin = c.lineCap = "round"; if (s.dash) { c.lineCap = "butt"; c.setLineDash((s.dash === true ? [6, 5] : s.dash).map((q) => q * k)); } };
    const o = {
      line(p, s) { if (p.length < 2 || s.a === 0) return; style(s); c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); if (s.close) c.closePath(); c.stroke(); c.setLineDash([]); if (!s.free) p.forEach((q, i) => { if (i) P.rub(p[i - 1][0], p[i - 1][1], q[0], q[1], 3); }); },
      area(p, s) { if (s.a === 0) return; c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); c.fillStyle = col(s.c || "ink", s.a == null ? .16 : s.a); c.fill(); },
      rect(x, y, w, hh, s) { const r = min((s.r || 0) * K(), abs(w) / 2, abs(hh) / 2); c.beginPath(); if (r > 0 && c.roundRect) c.roundRect(x, y, w, hh, s.top ? [r, r, 0, 0] : r); else c.rect(x, y, w, hh); if (s.fill) { c.fillStyle = col(s.fill, s.fa == null ? 1 : s.fa); c.fill(); } if (s.c) { style(s); c.stroke(); c.setLineDash([]); } },
      disc(x, y, r, s) { c.beginPath(); c.arc(x, y, r, 0, 7); if (s.fill) { c.fillStyle = col(s.fill, s.fa == null ? 1 : s.fa); c.fill(); } if (s.c) { style(s); c.stroke(); c.setLineDash([]); } if (!s.free) P.block(x - r, y - r, x + r, y + r, 7); },
      head(x, y, a, s) { const z = (s.size || 11) * K(); c.beginPath(); c.moveTo(x, y); c.lineTo(x - z * cos(a - .4), y - z * sin(a - .4)); c.lineTo(x - z * .76 * cos(a), y - z * .76 * sin(a)); c.lineTo(x - z * cos(a + .4), y - z * sin(a + .4)); c.closePath(); c.fillStyle = col(s.c || "ink", s.a); c.fill(); },
      /** Қысқа жазу: «S_1», «x^2» индексімен. al: left | center | right. Қайтарады: ені. */
      text(x, y, s, t) {
        t = t || {};
        const fs = (t.fs || 15) * K(), bits = String(s).match(/[_^](?:\{[^}]*\}|.)|[^_^]+/g) || [], w = t.b || 600, F = (sub) => `${t.it ? "italic " : ""}${w} ${sub ? fs * .72 : fs}px ${t.font || FONT}`;
        const parts = bits.map((b) => { const m = /^[_^]\{?([^}]*)\}?$/.exec(b), sub = m ? (b[0] === "_" ? 1 : -1) : 0, v = m ? m[1] : b; c.font = F(sub); return { v, sub, w: c.measureText(v).width }; }), W = parts.reduce((a, q) => a + q.w, 0);
        let at = x - (t.al === "left" ? 0 : t.al === "right" ? W : W / 2);
        c.textAlign = "left"; c.textBaseline = "middle"; c.lineJoin = "round";
        parts.forEach((q) => { c.font = F(q.sub); const dy = q.sub * fs * .3 + fs * .04; if (t.halo !== false) { c.lineWidth = (t.hw || 4) * K(); c.strokeStyle = col(t.bg || "bg", (t.a == null ? 1 : t.a) * .92); c.strokeText(q.v, at, y + dy); } c.fillStyle = col(t.c || "ink", t.a); c.fillText(q.v, at, y + dy); at += q.w; });
        if (!t.free) P.block(x - (t.al === "left" ? 0 : t.al === "right" ? W : W / 2), y - fs / 2, x + (t.al === "right" ? 0 : t.al === "left" ? W : W / 2), y + fs / 2, 6);
        return W;
      },
      c, col, get k() { return P.k; }
    };
    return o;
  }
  /** Шексіз жүретін тәжірибе: бір батырма (жүргіз/тоқтат). tick(dt, өткен уақыт) false қайтарса, тоқтайды. Қозғалыс өшірулі болса, once() бірден санайды. */
  function runner(ctx, o) {
    const b = h("button", "mp-btn mb-run", { type: "button" }), name = h("span", "", { text: o.label }), ico = h("i", "", { "aria-hidden": "true" });
    b.append(ico, name); (o.into || ctx.ctl).append(b);
    let stop = null, last = 0, sum = 0;
    const paint = () => { b.classList.toggle("is-on", !!stop); b.setAttribute("aria-pressed", String(!!stop)); name.textContent = stop ? o.pause || "Тоқтат" : o.label; };
    const halt = () => { if (stop) { stop(); stop = null; paint(); if (o.end) o.end(); } }, start = () => { if (stop) return; if (ctx.still) { o.once(); ctx.redraw(); return; } last = 0; if (o.begin) o.begin(); stop = ctx.loop((now) => { const dt = last ? min(80, now - last) : 0; last = now; sum += dt; const go = o.tick(dt, sum); ctx.redraw(); if (go === false) { stop = null; paint(); if (o.end) o.end(); return false; } return true; }); paint(); };
    b.addEventListener("click", () => (stop ? halt() : start()));
    return { el: b, start, stop: halt, get on() { return !!stop; }, reset() { halt(); sum = 0; } };
  }
  /** Жазуы бар ойнату: t 0-ден 1-ге дейін dur мс жүреді. */
  function timed(ctx, o) { let t = 0; const r = runner(ctx, { label: o.label, into: o.into, begin: () => { if (t >= 1) t = 0; }, tick: (dt) => { t = min(1, t + dt / o.dur); o.on(t); return t < 1; }, once: () => { t = 1; o.on(1); } }); return { ...r, el: r.el, get on() { return r.on; }, get t() { return t; }, set t(v) { t = v; } }; }
  /** Қабаты ашылмайынша элемент көрінбейді (жауапты айтып қоятын басқару). */
  function gate(ctx, layer, els) { const f = () => { const on = ctx.solved || ctx.opts.open || !ctx.data.late || !ctx.data.late.includes(layer) || (ctx.now || []).includes(layer) || (ctx.seen || []).includes(layer); els.forEach((e) => { e.hidden = !on; }); }; f(); ctx.on("see", f); ctx.on("reveal", f); return f; }

  /* =====================================================================
   *  3. grid: матрицаның жазықтықтағы әрекеті, теңдеулер жүйесі, векторлар
   * ===================================================================== */
  const vtex = (v, d) => `(${tn(v[0], d == null ? 2 : d)};${tn(v[1], d == null ? 2 : d)})`;
  /** M матрицасымен өзгерген координата торы. */
  function netOf(P, m, s, N) {
    N = N || 14;
    for (let i = -N; i <= N; i++) { const a = mv(m, [i, -N]), b = mv(m, [i, N]), c = mv(m, [-N, i]), d = mv(m, [N, i]), w = i ? s : { ...s, a: min(1, s.a * 2) }; P.path([a[0], a[1], b[0], b[1]], { w: 1.1, free: true, ...w }); P.path([c[0], c[1], d[0], d[1]], { w: 1.1, free: true, ...w }); }
  }
  const quadOf = (a, b) => [[0, 0], a, [a[0] + b[0], a[1] + b[1]], b];
  const cols = (m) => [[m[0][0], m[1][0]], [m[0][1], m[1][1]]];
  /** Сызықтық бейнелеу: бірлік шаршы A бағандарына созылған параллелограмға айналады, ауданын оқушы ұсақ тормен өлшейді. */
  KINDS.grid.map = (p, ctx) => {
    const A0 = mat(p.A), chain = p.B ? [mat(p.B), A0] : p.inv ? [A0, [[A0[1][1] / det2(A0), -A0[0][1] / det2(A0)], [-A0[1][0] / det2(A0), A0[0][0] / det2(A0)]]] : [A0], T = chain.length;
    let A = chain[0], t = 0, n = 1, own = false;
    const at = (s) => (own ? morph(A, min(s, 1)) : s <= 1 ? morph(chain[0], s) : mm(morph(chain[1], s - 1), chain[0]));
    const reach = []; for (let i = 0; i <= 12 * T; i++) quadOf(...cols(at(i / 12))).forEach((q) => reach.push(q));
    const P = ctx.plane({ equal: true, win: p.win || hull(reach.concat([[-.6, -.6], [1.4, 1.4]]), .16) }), D = det2(A0) * (p.B ? det2(chain[0]) : 1), dead = abs(D) < 1e-9;
    const tL = p.inv ? ["E", "A", "A^{-1}A"] : p.B ? ["E", "B", "AB"] : ["E", "A"];
    const sl = ctx.slider({ label: "Түрлендіру", min: 0, max: T, step: .01, value: 0, show: (v) => (near(v, 0) ? "басы" : near(v, T) ? "соңы" : fmt(v / T * 100, 0) + "%"), on: (v) => { t = v; stop(); upd(); } });
    const pl = ctx.play({ label: "Жүргіз", dur: 2400 * T, on: (s) => { t = s * T; sl.set(t); upd(); } }), stop = () => pl.stop();
    let m = null, sn = null;
    if (!p.inv && !p.B) {
      sn = ctx.slider({ label: "Торша қабырғасы", list: [1, 2, 4, 8, 16, 32], value: 1, show: (v) => (v === 1 ? "1" : "1/" + v), on: (v) => { n = v; if (t !== T) { stop(); t = T; sl.set(T); } upd(); } });
      m = meter(ctx, { label: "Кескіннің ауданы", nd: 3, trail: true, exact: p.ex ? { v: abs(D), t: `|\\det A|=${p.ex.t || tn(abs(D), 4)}` } : null });
    }
    const f = facts(ctx);
    function upd() {
      const q = at(t), [a, b] = cols(q), d = det2(q);
      f.set("a", "$\\vec e_1\\to$", `$${vtex(a)}$`); f.set("b", "$\\vec e_2\\to$", `$${vtex(b)}$`);
      if (m && t === T) { const c = cells(quadOf(a, b), n); m.set(c.S, n); f.set("c", "Саналған торша", `$${n > 1 ? "(" : ""}${c.full}${c.part ? `+\\frac{${c.part}}{2}` : ""}${n > 1 ? `)\\cdot\\frac{1}{${n * n}}` : ""}$`); } else if (m) { m.set(NaN); f.set("c", "Саналған торша", null); }
      const end = t >= T - 1e-9;
      ctx.note(!end ? (p.inv && t > 1 ? "Енді $A^{-1}$ әрекет етіп, жазықтықты орнына қайтарып жатыр." : p.B && t > 1 ? "Екінші болып $A$ әрекет етеді." : t < 1e-9 ? "Бірлік шаршы мен $\\vec e_1$, $\\vec e_2$ базисі. «Жүргіз» батырмасын бас." : "Тор түзу және параллель күйінде қалады: бейнелеу сызықтық.")
        : p.inv ? "Шаршы өз орнына келді: $A^{-1}A=E$." : p.B ? "Соңғы екі вектор - $AB$ көбейтіндісінің бағандары." : abs(d) < 1e-9 ? "Бүкіл жазықтық бір түзуге жиналды: ауданы нөл, сондықтан кері матрица жоқ." : d < 0 ? "$\\vec e_1$ мен $\\vec e_2$-нің орналасу бағыты ауысты: жазықтық төңкерілді." : "Векторлардың ұштары - матрицаның бағандары. Ауданын торшамен өлшейміз: іштегісі бүтін, шеттегісі жарты болып саналады.");
    }
    P.onDraw(() => {
      const q = at(t), [a, b] = cols(q), Q = quadOf(a, b), k = ctx.lit("grid");
      netOf(P, q, { c: "two", a: .2 + .2 * k });
      P.path(flat(quadOf([1, 0], [0, 1])), { c: "soft", a: .8, dash: true, w: 1.5, close: true, free: true });
      if (sn && t === T) cells(Q, n, (x, y, c, full) => { const w = c / n, q1 = 1 / n; P.fill([x, y, x + w, y, x + w, y + q1, x, y + q1], { c: "main", a: full ? .26 : .07 }); if (P.ux / n > 5) for (let i = 0; i < c; i++) P.path([x + i / n, y, x + (i + 1) / n, y, x + (i + 1) / n, y + q1, x + i / n, y + q1], { c: "main", a: full ? .5 : .28, w: .8, close: true, free: true }); });
      P.fill(flat(Q), { c: "main", a: (sn && t === T ? .05 : .16) + .14 * ctx.lit("area") }); P.path(flat(Q), { c: "main", w: 1.6, a: .8, close: true });
      if (dead && ctx.show("kernel") > 0) { const e = eig2(A0), i = e.vals.findIndex((v) => abs(v) < 1e-6), v = i >= 0 ? e.vecs[i] : [1, 0]; P.path([-20 * v[0], -20 * v[1], 20 * v[0], 20 * v[1]], { c: "three", w: 2, dash: true, a: ctx.show("kernel") }); P.tag("ker", { x: v[0] * 1.6, y: v[1] * 1.6, t: "\\text{өзек}", c: "three", a: ctx.show("kernel") }); }
      P.arrow(0, 0, ...a, { c: "main", w: 3.2 }); P.arrow(0, 0, ...b, { c: "two", w: 3.2 });
      const nm = own ? "A'" : tL[round(clamp(t, 0, T))], mid = abs(t - round(t)) > .02;
      P.tag("a", { x: a[0], y: a[1], t: mid || nm === "E" ? "\\vec e_1" : `${nm.length > 1 ? nm : "A"}\\vec e_1`, c: "main" }); P.tag("b", { x: b[0], y: b[1], t: mid || nm === "E" ? "\\vec e_2" : `${nm.length > 1 ? nm : "A"}\\vec e_2`, c: "two" });
      if (sn && t === T) {
        const drag = (j) => (x, y) => { const g = .25, s = (v) => round(v / g) * g, c = cols(A); c[j] = [s(x), s(y)]; A = [[c[0][0], c[1][0]], [c[0][1], c[1][1]]]; own = true; m.clear(); m.exact({ v: NaN }); home.hidden = false; upd(); };
        P.grip("ga", { x: a[0], y: a[1], c: "main", aria: "Бірінші баған", text: fmt(a[0]) + "; " + fmt(a[1]), step: .25, hint: false, move: drag(0) }); P.grip("gb", { x: b[0], y: b[1], c: "two", aria: "Екінші баған", text: fmt(b[0]) + "; " + fmt(b[1]), step: .25, hint: false, move: drag(1) });
      }
    });
    const home = ctx.button("Есептің матрицасы", () => { own = false; A = chain[0]; home.hidden = true; m.clear(); m.exact({ v: abs(D) }); upd(); ctx.redraw(); });
    home.hidden = true;
    ctx.describe(`Координаталық жазықтық. Бірлік шаршы $A$ матрицасымен параллелограмға айналады.`.replace(/\$/g, ""));
    upd();
    if (!ctx.still && !ctx.opts.now) setTimeout(() => { if (!ctx.dead && t === 0) pl.start(0); }, 250); else { t = T; sl.set(T); upd(); }
    return { measure: () => (m ? m.value : null) };
  };

  /** Меншікті вектор іздеу: бағытты айналдырғанда Av сол түзуге түсетін сәт табылады. */
  KINDS.grid.eig = (p, ctx) => {
    const A = mat(p.A), E = eig2(A), s1 = sqrt(max(...eigS(A))), R = max(1.05, s1 * 1.1), P = ctx.plane({ equal: true, win: p.win || mirror(R) });
    let a = p.a == null ? startAngle(A, E) : p.a, hits = 0, busy = false;
    const found = new Map(), dir = () => [cos(a), sin(a)], img = () => mv(A, dir());
    const cross = (b) => { const v = [cos(b), sin(b)], w = mv(A, v); return v[0] * w[1] - v[1] * w[0]; };
    /** Осы маңда v ∥ Av болатын бағыт бар ма: таңба ауысуынан табылады, сандық түрде дәлденеді. */
    const lock = (b, tol) => { if (E.all) return b; const u = cross(b - tol), w = cross(b + tol); if (u * w < 0) return root(cross, b - tol, b + tol); const c = [b - tol / 2, b, b + tol / 2].find((q) => abs(cross(q)) < 1e-9 * s1); return c == null ? null : c; };
    const angle = () => { const v = dir(), w = img(), l = hypot(...w); if (l < 1e-9) return 0; return Math.acos(clamp((v[0] * w[0] + v[1] * w[1]) / l, -1, 1)) * DEG; };
    const f = facts(ctx), m = meter(ctx, { label: "$|A\\vec v|:|\\vec v|$", nd: 3 });
    const iter = btn(ctx, "$A$-ны қайта қолдан", () => { if (busy) return; const w = img(), b0 = a; if (hypot(...w) < 1e-9) return; let b1 = atan2(w[1], w[0]); while (b1 - b0 > PI) b1 -= TAU; while (b1 - b0 < -PI) b1 += TAU; busy = true; hits++; tween(ctx, 520, (t) => { a = mix(b0, b1, t); upd(); }, () => { busy = false; a = b1; upd(); }); });
    iter.title = "v-ның орнына Av бағыты алынады";
    function upd() {
      const an = angle(), on = lock(a, 1e-4) != null, w = img(), l = hypot(...w), same = w[0] * cos(a) + w[1] * sin(a) >= 0;
      if (on && !busy) { const v = [cos(a), sin(a)], key = ((a % PI) + PI) % PI; if (![...found.keys()].some((k) => min(abs(k - key), PI - abs(k - key)) < .01)) found.set(key, { v, l: same ? l : -l }); }
      m.set(l); f.set("ang", "Арасындағы бұрыш", fmt(an, 1) + "°", on ? "is-ok" : ""); f.set("n", "Табылған бағыт", E.all ? "кез келгені" : found.size + (E.cx ? "" : ""), found.size ? "is-ok" : "");
      ctx.note(on ? (l < 1e-9 ? "$A\\vec v=\\vec0$: бұл бағыттың меншікті мәні нөл." : `Бағыты сақталды: $A\\vec v=${tn(same ? l : -l, 3)}\\,\\vec v$. ${same ? "" : "Таңбасы теріс, себебі $A\\vec v$ қарсы жаққа қарайды. "}Бұл - меншікті вектор.`)
        : E.cx && hits + found.size > 3 ? "Қай бағытты алсаң да, $A\\vec v$ бұрылып кетеді: нақты меншікті вектор жоқ." : hits > 3 ? "$A$-ны қайталап қолданған сайын бағыт модулі ең үлкен меншікті мәннің векторына жақындайды." : "Дөңгелек тұтқаны айналдыр: $A\\vec v$ векторы $\\vec v$-мен бір түзуге түсетін бағытты тап.");
    }
    P.onDraw(() => {
      const v = dir(), w = img(), l = hypot(...w), on = lock(a, 1e-4) != null, K = .5 * min(P.x1 - P.x0, P.y1 - P.y0) * .86, far = 3 * max(P.x1, P.y1), own = ctx.show("own");
      P.circle(0, 0, K, { c: "soft", a: .5, w: 1.2, dash: "dot", free: true });
      const el = []; for (let i = 0; i <= 90; i++) { const q = mv(A, [cos(i / 90 * TAU), sin(i / 90 * TAU)]); el.push(q[0], q[1]); }
      P.path(el, { c: "two", a: .22, w: 1.4, free: true }); P.circle(0, 0, 1, { c: "main", a: .28, w: 1.4, free: true });
      found.forEach((o, k) => { if (own > .5 && !E.all) return; P.path([-far * o.v[0], -far * o.v[1], far * o.v[0], far * o.v[1]], { c: "ok", a: .75, w: 2 }); P.tag("f" + k.toFixed(3), { x: -o.v[0] * K * .78, y: -o.v[1] * K * .78, t: `\\lambda\\approx${tn(o.l, 2)}`, c: "ok", box: true }); });
      if (own > 0 && !E.cx && !E.all) E.vecs.forEach((e, i) => { P.path([-far * e[0], -far * e[1], far * e[0], far * e[1]], { c: "ok", a: .9 * own, w: 2.4 }); P.tag("o" + i, { x: -e[0] * K * .78, y: -e[1] * K * .78, t: `\\lambda=${p.l ? p.l[i] : tn(E.vals[i], 3)}`, c: "ok", box: true, a: own }); });
      P.path([-far * v[0], -far * v[1], far * v[0], far * v[1]], { c: on ? "ok" : "soft", a: on ? 1 : .55, w: on ? 2.4 : 1.2, dash: !on, free: true });
      if (l > 1e-9 && !on) { const b = atan2(w[1], w[0]); let d = b - a; while (d > PI) d -= TAU; while (d < -PI) d += TAU; const r = min(.5, l * .6) * max(.8, R / 4); P.circle(0, 0, r, { c: "ink", a: .7, w: 1.6, free: true }, min(a, a + d), max(a, a + d)); P.tag("an", { x: r * 1.25 * cos(a + d / 2), y: r * 1.25 * sin(a + d / 2), t: fmt(abs(d) * DEG, 0) + "°", c: "ink", gap: 3 }); }
      P.arrow(0, 0, w[0], w[1], { c: "two", w: 3.4 }); P.arrow(0, 0, v[0], v[1], { c: "main", w: 3.8 });
      P.tag("v", { x: v[0], y: v[1], t: "\\vec v", c: "main", p: 2 }); if (l > 1e-9) P.tag("av", { x: w[0], y: w[1], t: "A\\vec v", c: "two", p: 2 });
      P.grip("g", { x: K * v[0], y: K * v[1], c: "main", aria: "v векторының бағыты", text: fmt(((a * DEG) % 360 + 360) % 360, 0) + "°, Av-мен арасы " + fmt(angle(), 0) + "°", step: K * .02, move: (x, y) => { if (hypot(x, y) < 1e-6) return; const q = atan2(y, x), s = lock(q, 1.6 / DEG); a = s == null ? q : s; upd(); } });
    });
    ctx.describe("Бірлік вектор v және оның кескіні Av. Тұтқа v-ның бағытын бұрады; Av сол түзудің бойына түссе, v - меншікті вектор.");
    upd();
    return { measure: () => [...found.values()].map((o) => o.l), reveal: upd, set: (q) => { a = q; const s = lock(a, 1.6 / DEG); if (s != null) a = s; upd(); ctx.redraw(); } };
  };
  /** AᵀA меншікті мәндері: сингуляр сандардың квадраттары. */
  const eigS = (A) => { const S = mm([[A[0][0], A[1][0]], [A[0][1], A[1][1]]], A), e = eig2(S); return e.vals.length ? e.vals : [e.re]; };
  /** Бастапқы бағыт: ешбір меншікті векторға жақын емес. */
  function startAngle(A, E) {
    let best = .6, far = -1;
    for (let i = 0; i < 36; i++) { const b = i * PI / 36 + .04, d = E.cx || E.all ? abs(sin(b - .9)) : min(...E.vecs.map((v) => abs(v[0] * sin(b) - v[1] * cos(b)))); if (d > far) { far = d; best = b; } }
    return best;
  }

  /** Теңдеулер жүйесі - түзулер. Нүктені сүйреп, барлық теңдеуді бірден орындайтын жерді табады; Гаусс қадамында түзулер сол нүктені айнала бұрылады. */
  KINDS.grid.system = (p, ctx) => {
    const S = (p.S || [p.L]).map((l) => l.map((r) => r.map(val))), C = ["main", "two", "three", "four"], L0 = S[0], pairs = [];
    let cur = L0.map((r) => r.slice()), step = 0, W = null;
    L0.forEach((a, i) => L0.slice(i + 1).forEach((b) => { const s = solve([[a[0], a[1]], [b[0], b[1]]], [a[2], b[2]]); if (s) pairs.push(s); }));
    const ok = pairs.find((s) => L0.every((l) => abs(l[0] * s[0] + l[1] * s[1] - l[2]) < 1e-7 * max(1, abs(l[2])))), one = ok && pairs.length > 0;
    const seeds = pairs.slice(0, 4).concat([[0, 0]]);
    L0.forEach(([a, b, c]) => { const q = [[abs(a) > 1e-9 ? c / a : NaN, 0], [0, abs(b) > 1e-9 ? c / b : NaN]].filter((e) => e.every(isFinite)).sort((u, v) => hypot(...u) - hypot(...v)); if (q[0]) seeds.push(q[0]); if (!pairs.length && q[1]) seeds.push(q[1]); });
    const w0 = hull(seeds, .28, true), rx = (w0[1] - w0[0]), ry = (w0[3] - w0[2]), P = ctx.plane({ equal: rx / ry < 3.2 && ry / rx < 3.2, win: p.win || w0 });
    const val2 = (l, q) => l[0] * q[0] + l[1] * q[1];
    let X = p.at ? pt2(p.at) : [mix(w0[0], w0[1], .74), mix(w0[2], w0[3], .74)];
    if (one && hypot((X[0] - ok[0]) / rx, (X[1] - ok[1]) / ry) < .22) X = [mix(w0[0], w0[1], .22), mix(w0[2], w0[3], .78)];
    const f = facts(ctx), mx = one ? meter(ctx, { label: "$x$", nd: 2, exact: { v: ok[0], t: p.x ? p.x[0] : tn(ok[0], 3) } }) : null, my = one ? meter(ctx, { label: "$y$", nd: 2, exact: { v: ok[1], t: p.x ? p.x[1] : tn(ok[1], 3) } }) : null;
    if (mx) { mx.el.parentNode.classList.add("mb-two"); }
    if (S.length > 1) stepper(ctx, { n: S.length - 1, first: "Гаусс қадамы", next: "Келесі қадам", show: (i) => (i ? i + "-қадам" : "Берілген жүйе"), on: (i) => { const from = cur.map((r) => r.slice()), to = S[i].map((r, k) => { const d = r[0] * from[k][0] + r[1] * from[k][1]; return d < 0 && !(near(r[0], 0) && near(r[1], 0)) ? r.map((v) => -v) : r; }); step = i; tween(ctx, 900, (t) => { W = t < 1; cur = from.map((r, k) => { const a = hypot(r[0], r[1]) || 1, b = hypot(to[k][0], to[k][1]) || 1; return r.map((v, j) => mix(v / a, to[k][j] / b, t)); }); if (t >= 1) cur = S[step].map((r) => r.slice()); upd(); }); } });
    const say = () => {
      const hit = L0.map((l) => abs(val2(l, X) - l[2]) < 1e-7 * max(1, abs(l[2]))), k = hit.filter(Boolean).length;
      if (one && k === L0.length) return "Нүкте барлық түзуде бірден жатыр: оның координаталары - жүйенің шешімі.";
      if (step && !W) return "Теңдеулер өзгерді, түзулер бұрылды, ал ортақ нүкте орнында қалды: шешім өзгермейді.";
      if (!pairs.length && L0.every((l) => abs(l[0] * L0[0][1] - l[1] * L0[0][0]) < 1e-9)) return k === L0.length ? "Нүкте екі түзуде де жатыр. Түзу бойымен жүргізіп көр." : k ? "Бір теңдеу ғана орындалды. Екіншісі де орындалатын нүкте бар ма?" : "Нүктені сүйреп, теңдеулер орындалатын жерді ізде.";
      return k ? "Бір теңдеу орындалды. Енді түзу бойымен жүріп, қалғанын да орында." : "Нүктені сүйре: теңдеудің сол жағы оң жағына тең болатын жерді тап.";
    };
    function upd() {
      cur.forEach((l, i) => { const o = S[step][i], v = val2(o, X), y = abs(v - o[2]) < 1e-7 * max(1, abs(o[2])); f.set("e" + i, `$${linTex(o.slice(0, 2), ["x", "y"])}$`, `${fmt(v, 2)}${y ? " = " : " ≠ "}${asFrac(o[2])}`, "c-" + C[i % 4] + (y ? " is-ok" : "")); });
      if (mx) { mx.set(X[0]); my.set(X[1]); }
      ctx.note(say());
    }
    P.onDraw(() => {
      cur.forEach((l, i) => {
        if (hypot(l[0], l[1]) < 1e-9) return;
        const { q, u, p: ln } = lineIn(P, ...l), twin = cur.some((r, k) => k < i && abs(r[0] * l[1] - r[1] * l[0]) < 1e-9 && abs(r[0] * l[2] - r[2] * l[0]) < 1e-9 && abs(r[1] * l[2] - r[2] * l[1]) < 1e-9);
        P.path(ln, { c: C[i % 4], w: 2.8 + ctx.lit("row" + (i + 1)), dash: twin ? [10, 10] : null });
        const e = edgeOf(P, q, u, i); P.tag("l" + i, { x: e[0], y: e[1], t: `${linTex(S[step][i].slice(0, 2), ["x", "y"])}=${asTex(S[step][i][2])}`, c: C[i % 4], a: W ? 0 : 1 });
      });
      const s = one ? ctx.show("point") : 0;
      if (one && s > 0) { P.dot(ok[0], ok[1], { c: "ok", r: 6.5, a: s }); P.tag("s", { x: ok[0], y: ok[1], t: `(${p.x ? p.x.join(";") : vtex(ok, 3).slice(1, -1)})`, c: "ok", box: true, a: s }); }
      if (s < 1) { P.path([X[0], X[1], X[0], 0], { c: "ink", a: .4 * (1 - s), w: 1.2, dash: true, free: true }); P.path([X[0], X[1], 0, X[1]], { c: "ink", a: .4 * (1 - s), w: 1.2, dash: true, free: true }); }
      P.grip("p", { x: X[0], y: X[1], c: "ink", aria: "Нүкте", text: `x = ${fmt(X[0], 2)}, y = ${fmt(X[1], 2)}`, move: (x, y) => { X = magnet(P, cur, ok && one ? ok : null, x, y); upd(); } });
    });
    ctx.describe("Жүйенің әр теңдеуі - түзу: " + L0.length + " түзу. Нүктені сүйреп, теңдеулер бірден орындалатын жерді табуға болады.");
    upd();
    return { measure: () => (one ? [mx.value, my.value] : null), set: (x, y) => { X = magnet(P, cur, ok && one ? ok : null, x, y); upd(); ctx.redraw(); } };
  };
  const asTex = (v) => { const s = asFrac(v); return s.replace("−", "-").replace(/^(-?)(\d+)\/(\d+)$/, "$1\\frac{$2}{$3}").replace(",", "{,}"); };
  /** Түзудің жазуы тұратын жер: терезенің шетіне жақын көрінетін нүкте. */
  function edgeOf(P, q, u, i) {
    const m = .1, in_ = (t) => { const x = P.X(q[0] + t * u[0]) / P.W, y = P.Y(q[1] + t * u[1]) / P.H; return x > m && x < 1 - m * 1.6 && y > m && y < 1 - m; }, far = 1.5 * max(P.x1 - P.x0, P.y1 - P.y0);
    const s = i % 2 ? -1 : 1; for (let k = 60; k > 0; k--) { const t = s * far * k / 60; if (in_(t)) return [q[0] + t * u[0], q[1] + t * u[1]]; if (in_(-t) && k < 20) return [q[0] - t * u[0], q[1] - t * u[1]]; }
    return q;
  }
  /** Нүкте түзуге (6 px) және қиылысуға (11 px) «жабысады». */
  function magnet(P, L, s, x, y) {
    if (s && hypot(P.X(x) - P.X(s[0]), P.Y(y) - P.Y(s[1])) < 11) return s.slice();
    let best = null;
    L.forEach(([a, b, c]) => { const A = a / P.ux, B = b / P.uy, n = A * A + B * B; if (n < 1e-18) return; const d = (c - a * x - b * y) / n, q = [x + d * A / P.ux, y + d * B / P.uy], r = hypot(P.X(q[0]) - P.X(x), P.Y(q[1]) - P.Y(y)); if (r < 7 && (!best || r < best.r)) best = { r, q }; });
    return best ? best.q : [x, y];
  }

  /** Сызықтық комбинация: x·a + y·b қосындысының ұшын нысанаға апарады; basis - жаңа базистің торымен. */
  KINDS.grid.comb = (p, ctx) => {
    const a = pt2(p.a), b = pt2(p.b), c = pt2(p.c), D = a[0] * b[1] - a[1] * b[0], B = [[a[0], b[0]], [a[1], b[1]]], ans = abs(D) > 1e-9 ? solve(B, c) : null, st = p.step || 1, nm = p.n || ["a", "b", "c"], xy = p.v || ["x", "y"];
    let k = [1, 1];
    if (ans && near(ans[0], 1) && near(ans[1], 1)) k = [0, 1];
    const P = ctx.plane({ equal: true, win: p.win || hull([a, b, c, [a[0] + b[0], a[1] + b[1]], ...(ans ? [[ans[0] * a[0], ans[0] * a[1]], [ans[1] * b[0], ans[1] * b[1]]] : [])], .2) });
    const tip = () => [k[0] * a[0] + k[1] * b[0], k[0] * a[1] + k[1] * b[1]], m = meter(ctx, { label: "Нысанаға дейінгі қашықтық", nd: 2 }), f = facts(ctx);
    const R = ans ? max(3, ceil(max(abs(ans[0]), abs(ans[1])) + 1)) : 4, s1 = ctx.slider({ label: `$${xy[0]}$`, min: -R, max: R, step: st, value: k[0], show: asFrac, on: (v) => { k[0] = v; upd(); } }), s2 = ctx.slider({ label: `$${xy[1]}$`, min: -R, max: R, step: st, value: k[1], show: asFrac, on: (v) => { k[1] = v; upd(); } });
    const V = (s) => `\\vec ${s}`;
    function upd() {
      const q = tip(), d = hypot(q[0] - c[0], q[1] - c[1]), on = d < 1e-9; m.set(d);
      f.set("s", `$${asTexCo(k[0])}${V(nm[0])}${k[1] < 0 ? "-" : "+"}${asTexCo(abs(k[1]))}${V(nm[1])}$`, `$${vtex(q, 2)}$`, on ? "is-ok" : "");
      ctx.note(on ? `Дәл түсті: $${V(nm[2])}=${linTex(k, [V(nm[0]), V(nm[1])])}$${p.basis ? `, сондықтан жаңа базистегі координаталары $(${asTex(k[0])};${asTex(k[1])})$` : ""}.` : ans ? `${p.basis ? "Қиғаш тор бойымен санап көр: " : ""}неше $${V(nm[0])}$ мен неше $${V(nm[1])}$ қосса, $${V(nm[2])}$-ның ұшына жетеміз?`.replace(/^./, (x) => x.toUpperCase()) : "Екі вектор бір түзудің бойында жатыр: олардың комбинациясы сол түзуден шықпайды.");
    }
    P.onDraw(() => {
      const q = tip(), u = [k[0] * a[0], k[0] * a[1]], on = hypot(q[0] - c[0], q[1] - c[1]) < 1e-9, g = p.basis ? 1 : ctx.lit("grid");
      if (ans && (p.basis || g > 0)) netOf(P, B, { c: "two", a: p.basis ? .3 : .3 * g });
      P.path([0, 0, c[0], c[1]], { c: "ok", a: .35, w: 2, dash: true, free: true });
      P.circle(c[0], c[1], 9 / P.ux, { c: "ok", w: 2.4, a: 1 }); P.dot(c[0], c[1], { c: "ok", r: 3.5 }); P.tag("c", { x: c[0], y: c[1], t: V(nm[2]), c: "ok", gap: 12 });
      P.arrow(0, 0, ...a, { c: "main", a: .3, w: 2.4 }); P.arrow(0, 0, ...b, { c: "two", a: .3, w: 2.4 });
      if (k[0] !== 1) P.tag("a", { x: a[0], y: a[1], t: V(nm[0]), c: "main", a: .8 }); if (k[1] !== 1 || k[0]) P.tag("b", { x: b[0], y: b[1], t: V(nm[1]), c: "two", a: .8 });
      const N = (from, v, n, col) => { const s = Math.sign(n); for (let i = 0; i < floor(abs(n) + 1e-9); i++) P.arrow(from[0] + s * i * v[0], from[1] + s * i * v[1], from[0] + s * (i + 1) * v[0], from[1] + s * (i + 1) * v[1], { c: col, w: 3.4 }); const r = abs(n) - floor(abs(n) + 1e-9), o = s * floor(abs(n) + 1e-9); if (r > 1e-9) P.arrow(from[0] + o * v[0], from[1] + o * v[1], from[0] + n * v[0], from[1] + n * v[1], { c: col, w: 3.4 }); };
      N([0, 0], a, k[0], "main"); N(u, b, k[1], "two");
      if (k[0]) P.tag("ka", { x: u[0] / 2, y: u[1] / 2, t: `${asTexCo(k[0])}${V(nm[0])}`, c: "main" }); if (k[1]) P.tag("kb", { x: u[0] + k[1] * b[0] / 2, y: u[1] + k[1] * b[1] / 2, t: `${asTexCo(k[1])}${V(nm[1])}`, c: "two" });
      P.grip("q", { x: q[0], y: q[1], c: on ? "three" : "ink", aria: "Қосындының ұшы", text: `${xy[0]} = ${asFrac(k[0])}, ${xy[1]} = ${asFrac(k[1])}`, step: hypot(...a) * st, move: (x, y) => { if (!ans) return; const s = solve(B, [x, y]), g2 = (v) => clamp(round(v / st) * st, -R, R); k = [g2(s[0]), g2(s[1])]; s1.set(k[0]); s2.set(k[1]); upd(); } });
    });
    ctx.describe("Екі вектордың еселіктері тізбектеліп қосылады. Мақсат: қосындының ұшы берілген вектордың ұшына дәл түссін.");
    upd();
    return { measure: () => m.value, set: (x, y) => { k = [x, y]; s1.set(x); s2.set(y); upd(); ctx.redraw(); } };
  };
  const asTexCo = (v) => (near(v, 1) ? "" : near(v, -1) ? "-" : asTex(v));

  /** Проекция: түзудің бойындағы F нүктесін сүйреп, b-ның ұшына ең жақын жерін табады - бұрыш тік болады. */
  KINDS.grid.proj = (p, ctx) => {
    const a = pt2(p.a), b = pt2(p.b), la = hypot(...a), u = [a[0] / la, a[1] / la], pr = b[0] * u[0] + b[1] * u[1], n = [b[0] - pr * u[0], b[1] - pr * u[1]], hgt = hypot(...n), nm = p.n || ["a", "b"];
    let s = pr > la * .4 ? -la * .3 : pr + max(la, hypot(...b)) * .6;
    const P = ctx.plane({ equal: true, win: p.win || hull([a, b, [pr * u[0], pr * u[1]], [s * u[0], s * u[1]]], .2) }), best = { v: hgt, t: p.h };
    const m = meter(ctx, { label: `$\\vec ${nm[1]}$ ұшынан қашықтық`, nd: 3, exact: best.t ? best : null }), m2 = meter(ctx, { label: "$OF$ (бағытымен)", nd: 3, exact: p.ex ? { v: pr, t: p.ex.t || tn(pr, 4) } : null });
    const F = () => [s * u[0], s * u[1]], ang = () => { const f = F(), d = [b[0] - f[0], b[1] - f[1]], l = hypot(...d); return l < 1e-9 ? 90 : Math.acos(clamp((d[0] * u[0] + d[1] * u[1]) / l, -1, 1)) * DEG; };
    const f = facts(ctx);
    function upd() { const q = F(), g = ang(), on = abs(s - pr) < 1e-9; m.set(hypot(b[0] - q[0], b[1] - q[1])); m2.set(s); f.set("g", "$F$ нүктесіндегі бұрыш", fmt(g, 1) + "°", on ? "is-ok" : ""); ctx.note(on ? `Бұрыш тік болғанда қашықтық ең аз: $OF$ - $\\vec ${nm[1]}$ векторының $\\vec ${nm[0]}$ бағытына проекциясы${pr < 0 ? " (теріс, өйткені арасындағы бұрыш доғал)" : ""}.` : `$F$ нүктесін түзу бойымен сүйреп, $\\vec ${nm[1]}$-ның ұшына ең жақын жерін тап.`); }
    P.onDraw(() => {
      const q = F(), on = abs(s - pr) < 1e-9, far = 4 * max(P.x1 - P.x0, P.y1 - P.y0);
      P.path([-far * u[0], -far * u[1], far * u[0], far * u[1]], { c: "main", a: .35, w: 1.4 });
      P.path([q[0], q[1], b[0], b[1]], { c: on ? "ok" : "ink", w: 2.2, dash: !on });
      P.path([0, 0, q[0], q[1]], { c: "three", w: 6, a: .55, free: true });
      P.arrow(0, 0, ...a, { c: "main", w: 3 }); P.arrow(0, 0, ...b, { c: "two", w: 3.2 });
      P.tag("a", { x: a[0], y: a[1], t: `\\vec ${nm[0]}`, c: "main" }); P.tag("b", { x: b[0], y: b[1], t: `\\vec ${nm[1]}`, c: "two" });
      if (on && hgt > 1e-9) { const k = 11 / P.ux, w = [n[0] / hgt, n[1] / hgt], g = pr >= 0 ? -1 : 1; P.path([q[0] + g * k * u[0], q[1] + g * k * u[1], q[0] + g * k * u[0] + k * w[0], q[1] + g * k * u[1] + k * w[1], q[0] + k * w[0], q[1] + k * w[1]], { c: "ok", w: 1.8, free: true }); }
      P.tag("F", { x: q[0], y: q[1], t: "F", c: "ink", gap: 14 });
      P.grip("f", { x: q[0], y: q[1], c: "ink", axis: "xy", aria: "F нүктесі", text: `OF = ${fmt(s, 2)}, бұрыш ${fmt(ang(), 0)}°`, step: la / 20, move: (x, y) => { s = x * u[0] + y * u[1]; if (abs(s - pr) * P.ux < 5) s = pr; upd(); } });
    });
    ctx.describe("Екі вектор О нүктесінен шығады. Бірінші вектор бойындағы F нүктесі екіншісінің ұшына ең жақын болғанда, арасындағы бұрыш тік болады.");
    upd();
    return { measure: () => m2.value, set: (v) => { s = v; if (abs(s - pr) * P.ux < 5) s = pr; upd(); ctx.redraw(); } };
  };

  /** Крамер: параллелограмдардың аудандарының қатынасы. Жылжытқанда (ығыстыру) ауданы өзгермейді. */
  KINDS.grid.cramer = (p, ctx) => {
    const A = mat(p.A), b = pt2(p.b), [a1, a2] = cols(A), D = det2(A), X = [(b[0] * a2[1] - b[1] * a2[0]) / D, (a1[0] * b[1] - a1[1] * b[0]) / D];
    let who = 0, t = 0;
    const P = ctx.plane({ equal: true, win: p.win || hull([a1, a2, b, [a1[0] + a2[0], a1[1] + a2[1]], [b[0] + a2[0], b[1] + a2[1]], [b[0] + a1[0], b[1] + a1[1]], [X[0] * a1[0], X[0] * a1[1]], [X[1] * a2[0], X[1] * a2[1]]], .14) });
    ctx.choice("Белгісіз", [[0, "$x$"], [1, "$y$"]], 0, (v) => { who = v; t = 0; sl.set(0); upd(); });
    const sl = ctx.slider({ label: "Ығыстыру", min: 0, max: 1, step: .01, value: 0, show: (v) => fmt(v * 100, 0) + "%", on: (v) => { t = v; upd(); } });
    const area2 = (u, v) => u[0] * v[1] - u[1] * v[0], m0 = meter(ctx, { label: "Екі ауданның қатынасы", nd: 3, exact: { v: X[0], t: p.x ? p.x[0] : asTex(X[0]) } }), f = facts(ctx);
    const other = () => (who ? a1 : a2), base = () => (who ? a2 : a1), top = () => { const e = [X[who] * base()[0], X[who] * base()[1]]; return [mix(b[0], e[0], t), mix(b[1], e[1], t)]; };
    function upd() {
      const u = top(), S = area2(a1, a2), S1 = who ? area2(a1, u) : area2(u, a2); m0.exact({ v: X[who], t: p.x ? p.x[who] : asTex(X[who]) }); m0.set(S1 / S);
      f.set("s", `$\\Delta$ (бағандары $\\vec a_1,\\vec a_2$)`, fmt(S, 2)); f.set("s1", `$\\Delta_{${who ? "y" : "x"}}$ (${who ? "екінші" : "бірінші"} баған - $\\vec b$)`, fmt(S1, 2));
      ctx.note(t < .99 ? `$\\vec b$-ны $\\vec a_${who ? 1 : 2}$ бағытымен жылжытсақ, табаны мен биіктігі өзгермейді, сондықтан ауданы да сол қалпы.` : `Енді қабырғасы $${who ? "y" : "x"}\\vec a_${who ? 2 : 1}$: ауданы бастапқыдан дәл $${who ? "y" : "x"}$ есе өзгеше.`);
    }
    P.onDraw(() => {
      const u = top(), o = other(), Q0 = quadOf(a1, a2), Q1 = quadOf(u, o);
      P.fill(flat(Q0), { c: "soft", a: .13 }); P.path(flat(Q0), { c: "soft", a: .7, w: 1.4, close: true, dash: true, free: true });
      P.fill(flat(Q1), { c: "three", a: .2 }); P.path(flat(Q1), { c: "three", w: 2, close: true });
      const far = 9; P.path([b[0] - far * o[0], b[1] - far * o[1], b[0] + far * o[0], b[1] + far * o[1]], { c: "three", a: .5, w: 1.2, dash: true, free: true });
      P.arrow(0, 0, ...a1, { c: "main", w: 3 }); P.arrow(0, 0, ...a2, { c: "two", w: 3 }); P.arrow(0, 0, ...b, { c: "ink", w: 3, a: t > .02 ? .35 : 1 });
      if (t > .02) P.arrow(0, 0, ...u, { c: "ink", w: 3 });
      P.tag("a1", { x: a1[0], y: a1[1], t: "\\vec a_1", c: "main" }); P.tag("a2", { x: a2[0], y: a2[1], t: "\\vec a_2", c: "two" }); P.tag("b", { x: b[0], y: b[1], t: "\\vec b", c: "ink" });
    });
    ctx.describe("Жүйенің бағандары a1, a2 және оң жағы b векторлар. Белгісіз - екі параллелограм ауданының қатынасы.");
    upd();
    return { measure: () => m0.value };
  };

  /** Бүтін шешімдер: ax + by = c түзуі және бүтін нүктелер торы. */
  KINDS.grid.integer = (p, ctx) => {
    const [a, b, c] = p.L.map(val), g = gcd(a, b), has = c % g === 0, st = [b / g, -a / g], sols = [];
    for (let x = -60; x <= 60; x++) { const y = (c - a * x) / b; if (b && abs(y - round(y)) < 1e-9 && abs(y) <= 90) sols.push([x, round(y)]); }
    sols.sort((u, v) => hypot(...u) - hypot(...v));
    const near4 = sols.slice(0, 3), P = ctx.plane({ equal: true, win: p.win || hull(near4.concat([[0, 0]], near4.length ? [] : [[c / a, 0], [0, c / b]]), .2) });
    let q = [round(mix(P.x0, P.x1, .3)), round(mix(P.y0, P.y1, .7))];
    const got = new Set(), f = facts(ctx), vv = () => a * q[0] + b * q[1], key = (e) => e.join(";");
    function upd() { const v = vv(), on = v === c; if (on) got.add(key(q)); f.set("v", `$${linTex([a, b], ["x", "y"])}$`, `${fmt(v, 0)}${on ? " = " : " ≠ "}${fmt(c, 0)}`, on ? "is-ok" : ""); f.set("n", "Табылған шешім", String(got.size), got.size ? "is-ok" : ""); ctx.note(on ? (got.size > 1 ? `Көршілес шешімдердің арасы бірдей: $x$ ${fmt(abs(st[0]), 0)}-ге, $y$ ${fmt(abs(st[1]), 0)}-ге өзгереді.`.replace(/(\d+)-ге/g, (_, n) => kz(n, 0)) : `$(${q[0]};${q[1]})$ - бүтін шешім. Түзу бойынан тағы біреуін тап.`) : has ? "Тек бүтін нүктелермен жүресің. Түзудің дәл үстінде жатқанын тап." : `Түзу бірде-бір бүтін нүктеден өтпейді: сол жақ әрқашан ${kz(g, 0)} бөлінеді, ал оң жақ бөлінбейді.`); }
    P.onDraw(() => {
      const sm = P.ux > 11;
      if (sm) for (let i = ceil(P.x0); i <= P.x1; i++) for (let j = ceil(P.y0); j <= P.y1; j++) P.dot(i, j, { c: "soft", r: 1.6, a: .8 });
      P.path(lineIn(P, a, b, c).p, { c: "main", w: 2.6 });
      sols.forEach((s) => { const k = got.has(key(s)) ? 1 : ctx.show("points"); if (k > 0) P.dot(s[0], s[1], { c: "ok", r: 6, a: k }); });
      if (got.size > 1 || ctx.solved) near4.slice(0, 1).forEach((s) => { const e = [s[0] + st[0], s[1] + st[1]]; P.arrow(s[0], s[1], e[0], e[1], { c: "two", w: 2.6 }); P.tag("st", { x: (s[0] + e[0]) / 2, y: (s[1] + e[1]) / 2, t: `(${fmt(st[0], 0).replace("−", "-")};${fmt(st[1], 0).replace("−", "-")})`, c: "two" }); });
      P.grip("q", { x: q[0], y: q[1], c: vv() === c ? "three" : "ink", aria: "Бүтін нүкте", text: `x = ${fmt(q[0], 0)}, y = ${fmt(q[1], 0)}`, step: 1, move: (x, y) => { q = [round(x), round(y)]; upd(); } });
      P.tag("q", { x: q[0], y: q[1], t: `(${q[0]};${q[1]})`, c: "ink", gap: 14 });
    });
    ctx.describe("Бүтін нүктелер торы мен түзу. Түзудің үстіндегі бүтін нүктелер - теңдеудің бүтін шешімдері.");
    upd();
    return { measure: () => got.size, set: (x, y) => { q = [x, y]; upd(); ctx.redraw(); } };
  };

  /* =====================================================================
   *  4. net: граф, қысқа жол, қаңқалы ағаш, Марков тізбегі
   * ===================================================================== */
  /** Графтың геометриясы: төбелердің орны, қабырғалардың сызығы (пиксельмен), түртілетін жерлер. */
  function Graph(ctx, p, o) {
    o = o || {};
    const nm = p.names, n = nm.length, E = p.E, two = (a, b) => E.some((e) => e[0] === b && e[1] === a), cen = [0, 0];
    let pos = p.pos ? p.pos.map(pt2) : o.ring ? ringPos(n) : layout(n, E, M.hash(nm.join() + E.length));
    pos = pos.map((q) => q.slice());
    pos.forEach((q) => { cen[0] += q[0] / n; cen[1] += q[1] / n; });
    const loops = E.some((e) => e[0] === e[1]), P = ctx.plane({ win: p.win || hull(pos, o.pad || (loops ? .26 : .17), false), grid: false, fixed: true, ...o.plane }), pn = pen(P), R = () => (P.phone ? o.rs || 17 : o.r || 20) * P.k, S = spots(P);
    /** Шеттегі төбе мен оның ілмегі қиылмасын: жиегі пиксельмен есептеледі. */
    const side = [0, 0, 0, 0]; E.forEach(([a, b]) => { if (a !== b || o.noLoop && o.noLoop(a)) return; const d = o.loop ? o.loop(a) : atan2(-(pos[a][1] - cen[1]), pos[a][0] - cen[0] || 1e-6), c = cos(d), z = sin(d); if (c < -.5) side[0] = 1; if (c > .5) side[1] = 1; if (z > .5) side[2] = 1; if (z < -.5) side[3] = 1; });
    const refit = () => { if (!P.W || p.win) return; const r = R(), g = (j) => r + (o.gap || 9) * P.k + (side[j] ? r * 1.35 + 20 * P.k : 0), xs = pos.map((q) => q[0]), ys = pos.map((q) => q[1]), one = (lo, hi, size, m0, m1) => { let w = hi - lo; if (w < 1e-9) { const u = 1 / (size - m0 - m1); return [lo - (m0 + (size - m0 - m1) / 2) * u, lo + (m1 + (size - m0 - m1) / 2) * u]; } const u = (size - m0 - m1) / w; return [lo - m0 / u, hi + m1 / u]; }; P.home = [...one(min(...xs), max(...xs), P.W, g(0), g(1)), ...one(min(...ys), max(...ys), P.H, g(2), g(3))]; P.win = P.home.slice(); };
    ctx.on("resize", refit); refit();
    const at = (v) => [P.X(pos[v][0]), P.Y(pos[v][1])];
    /** i-қабырға: төбелердің шетінен басталып, шетінде бітетін қисық. mid - жазудың орны. */
    const line = (i) => {
      const [a, b] = E[i], A = at(a), B = at(b), r = R();
      if (a === b) { const c = [P.X(cen[0]), P.Y(cen[1])], d = o.loop ? o.loop(a) : atan2(A[1] - c[1], A[0] - c[0] || 1e-6), q = r * .82, C = [A[0] + cos(d) * (r + q * .62), A[1] + sin(d) * (r + q * .62)], p0 = []; for (let j = 0; j <= 28; j++) { const t = d + PI + .62 + (TAU - 1.24) * j / 28; p0.push([C[0] + q * cos(t), C[1] + q * sin(t)]); } return { p: p0, mid: [C[0] + cos(d) * (q + 12 * P.k), C[1] + sin(d) * (q + 10 * P.k)], end: atan2(p0[28][1] - p0[26][1], p0[28][0] - p0[26][0]) }; }
      const bend = p.dir && two(a, b) ? .17 : 0, L = hypot(B[0] - A[0], B[1] - A[1]) || 1, N = [(B[1] - A[1]) / L, -(B[0] - A[0]) / L], C = [(A[0] + B[0]) / 2 + N[0] * L * bend, (A[1] + B[1]) / 2 + N[1] * L * bend], q = [];
      for (let j = 0; j <= 28; j++) { const t = j / 28, u = 1 - t; q.push([u * u * A[0] + 2 * u * t * C[0] + t * t * B[0], u * u * A[1] + 2 * u * t * C[1] + t * t * B[1]]); }
      const gap = r + (p.dir ? 3 : 0) * P.k, trim = (l, c, g) => { while (l.length > 2 && hypot(l[1][0] - c[0], l[1][1] - c[1]) < g) l.shift(); const u = l[0], v = l[1], d0 = hypot(u[0] - c[0], u[1] - c[1]), d1 = hypot(v[0] - c[0], v[1] - c[1]), t = d1 > d0 ? clamp((g - d0) / (d1 - d0), 0, 1) : 0; l[0] = [mix(u[0], v[0], t), mix(u[1], v[1], t)]; return l; };
      trim(q, A, r); q.reverse(); trim(q, B, gap); q.reverse();
      const m = o.near && p.dir ? .36 : .5, u = 1 - m; return { p: q, mid: [u * u * A[0] + 2 * u * m * C[0] + m * m * B[0] + N[0] * (bend ? 11 * P.k : 0), u * u * A[1] + 2 * u * m * C[1] + m * m * B[1] + N[1] * (bend ? 11 * P.k : 0)], end: atan2(q[q.length - 1][1] - q[q.length - 2][1], q[q.length - 1][0] - q[q.length - 2][0]) };
    };
    /** Сызықтың t үлесіндегі нүктесі. */
    const along = (l, t) => { const q = clamp(t, 0, 1) * (l.length - 1), i = min(floor(q), l.length - 2), u = q - i; return [mix(l[i][0], l[i + 1][0], u), mix(l[i][1], l[i + 1][1], u)]; };
    const cutLine = (l, a, b) => { const o2 = [along(l, a)]; l.forEach((q, i) => { const t = i / (l.length - 1); if (t > a && t < b) o2.push(q); }); o2.push(along(l, b)); return o2; };
    const g = {
      P, pn, S, n, E, nm, pos, at, line, along, cutLine, R,
      edge(i, s) { const l = line(i); pn.line(l.p, s); if (p.dir && s.a !== 0) pn.head(l.p[l.p.length - 1][0], l.p[l.p.length - 1][1], l.end, { c: s.c, a: s.a, size: 8 + (s.w || 2) * 1.4 }); return l; },
      /** Салмақ: қабырғаның ортасындағы ашық фонды жазу. */
      weight(i, s, t) { const l = line(i), v = typeof s === "number" ? fmt(s, 3) : asLine(s), fs = P.phone ? 14 : 15; pn.text(l.mid[0], l.mid[1], v, { fs, c: "ink", hw: 7, b: 650, ...t }); },
      node(v, s) { const [x, y] = at(v), r = (s.r || 0) * P.k || R(); pn.disc(x, y, r, { fill: s.fill || "bg", fa: s.fa, c: s.c || "ink", w: s.w || 2 }); if (s.text !== false) pn.text(x, y, s.t || nm[v], { fs: s.fs || (P.phone ? 14 : 16), c: s.tc || "ink", halo: false, b: 700 }); },
      /** Нүктеге жақын қабырға (пиксель). */
      near(px, py, lim) { let best = null; E.forEach((e, i) => { const l = line(i).p; for (let j = 0; j + 1 < l.length; j++) { const d = segDist([px, py], l[j], l[j + 1]); if (d < (lim || 16) && (!best || d < best.d)) best = { d, i }; } }); return best ? best.i : -1; }
    };
    return g;
  }
  /** Шеңбер бойымен орналасу; екі төбе көлденең тұрады. */
  const ringPos = (n) => (n === 1 ? [[0, 0]] : n === 2 ? [[-1, 0], [1, 0]] : range(n, (i) => { const a = PI / 2 - TAU * i / n; return [cos(a), sin(a)]; }));
  /** «1/3», «0.25» сияқты санды бір жолға жазу. */
  const asLine = (s) => (typeof s === "number" ? fmt(s, 3) : /^[\d.]+$/.test(s) ? s.replace(".", ",") : s.replace(/\\[dt]?frac\{(\d+)\}\{(\d+)\}/g, "$1/$2"));

  /** Қысқа жол: оқушы маршрутты түртіп құрайды, ұзындығы өлшенеді. Шешімі ашылғанда толқын мен Дейкстра қадамдары көрінеді. */
  KINDS.net.path = (p, ctx) => {
    const G = Graph(ctx, p, { gap: 22 }), { P, pn, E, nm, n } = G, D = dijkstra(n, E, p.s, p.dir), way = D.path(p.t);
    let route = [p.s], via = [], best = Infinity, wave = -1, st = 0, shake = 0;
    const m = meter(ctx, { label: "Тапқан ең қысқа жолың", nd: 0, exact: p.ex || null }), f = facts(ctx), T = D.d[p.t], find = (a, b) => { let r = -1; E.forEach((e, i) => { if ((e[0] === a && e[1] === b || !p.dir && e[0] === b && e[1] === a) && (r < 0 || e[2] < E[r][2])) r = i; }); return r; };
    const len = () => via.reduce((s, i) => s + E[i][2], 0), last = () => route[route.length - 1];
    const tap = (v) => {
      wave = -1; const k = route.indexOf(v);
      if (last() === p.t && v !== p.t) { route = [p.s]; via = []; if (v === p.s) { upd(); return; } }
      if (k >= 0) { route = route.slice(0, k + 1); via = via.slice(0, k); }
      else { const i = find(last(), v); if (i < 0) { shake = 1; ctx.note(`$${nmT(nm[last()])}$ мен $${nmT(nm[v])}$ арасында тікелей қабырға жоқ${p.dir ? " не бағыты кері" : ""}. Көрші төбені таңда.`); tween(ctx, 300, (t) => { shake = 1 - t; }); return; } via.push(i); route.push(v); if (v === p.t) best = min(best, len()); }
      upd();
    };
    const clear = ctx.button("Тазалау", () => { route = [p.s]; via = []; wave = -1; upd(); });
    const wv = timed(ctx, { label: "Толқын жібер", dur: 4200, on: (t) => { wave = t * T; upd(); } });
    const sts = D.steps, sp = stepper(ctx, { n: sts.length, first: "Дейкстра қадамы", show: (i) => (i ? `${i}-қадам` : ""), on: (i) => { st = i; wave = -1; wv.stop(); upd(); } });
    gate(ctx, "wave", [wv.el]); gate(ctx, "steps", [sp.el]);
    function upd() {
      if (wave >= T) best = min(best, T); m.set(best); f.set("r", "Маршрут", via.length ? `${route.map((v) => nm[v].replace("_", "")).join(" - ")}, ұзындығы ${fmt(len(), 2)}` : null);
      const s = st && sts[st - 1];
      ctx.note(wave >= 0 ? (wave >= T ? `Толқын $${nmT(nm[p.t])}$ төбесіне ${fmt(T, 2)} уақытта жетті: бұдан қысқа жол жоқ.` : `Толқын барлық қабырғамен бірдей жылдамдықпен жайылып жатыр: ${fmt(wave, 1)}.`) : s ? `$${nmT(nm[s.u])}$ бекітілді: қашықтығы ${fmt(s.d[s.u], 2)}. ${s.up.some((q) => q.ok) ? "Осы арқылы: " + s.up.filter((q) => q.ok).map((q) => `$${nmT(nm[q.v])}=${tn(s.d[s.u])}+${tn(q.now - s.d[s.u])}=${tn(q.now)}$${isFinite(q.old) ? ` (бұрын ${fmt(q.old, 2)})` : ""}`).join(", ") + "." : "Көршілерінің ешқайсысы қысқармады."}` : last() === p.t ? `Жеттің, ұзындығы ${fmt(len(), 2)}. ${len() > best ? "Бұдан қысқасын таптың ғой." : "Басқа жолмен қысқарта аласың ба?"}` : via.length ? `Енді $${nmT(nm[last()])}$ төбесінің көршісін таңда.` : `$${nmT(nm[p.s])}$ төбесінен баста: көрші төбелерді кезекпен түртіп, $${nmT(nm[p.t])}$ төбесіне жет.`);
    }
    P.onDraw(() => {
      const r = G.R(), own = new Set(via), s = st && wave < 0 ? sts[st - 1] : null, showWay = (ctx.show("path") > .5 && ctx.solved || wave >= T) && way ? way.es : [];
      E.forEach((e, i) => G.edge(i, { c: "soft", a: .55, w: 2 }));
      if (s) s.d.forEach((q, v) => { const e = s.prev[v]; if (e != null && e >= 0 && s.done[v]) G.edge(e, { c: "ok", w: 3.6 }); });
      showWay.forEach((i) => G.edge(i, { c: "ok", w: 7, a: .35 }));
      if (wave >= 0) E.forEach((e, i) => { const l = G.line(i).p, a = clamp((wave - D.d[e[0]]) / e[2], 0, 1), b = p.dir ? 0 : clamp((wave - D.d[e[1]]) / e[2], 0, 1); if (a > 0) pn.line(G.cutLine(l, 0, min(a, 1)), { c: "two", w: 5 }); if (b > 0 && a + b < 1) pn.line(G.cutLine(l, 1 - b, 1), { c: "two", w: 5 }); else if (b > 0) pn.line(l, { c: "two", w: 5 }); if (a > 0 && a + b < 1) { const q = G.along(l, a); pn.disc(q[0], q[1], 5 * P.k, { fill: "two", free: true }); } if (b > 0 && a + b < 1) { const q = G.along(l, 1 - b); pn.disc(q[0], q[1], 5 * P.k, { fill: "two", free: true }); } });
      own.forEach((i) => G.edge(i, { c: "main", w: 5 }));
      E.forEach((e, i) => G.weight(i, e[2], own.has(i) ? { c: "main", b: 800 } : null));
      for (let v = 0; v < n; v++) {
        const on = route.includes(v), wet = wave >= 0 && D.d[v] <= wave + 1e-9, fix = s && s.done[v], cur = s && s.u === v, end = v === p.s || v === p.t, dx = shake && v === last() ? sin(shake * 20) * 4 * shake : 0;
        const c = wave >= 0 ? (wet ? "two" : "ink") : s ? (fix ? "ok" : "ink") : on ? "main" : "ink";
        G.node(v, { c, w: on || wet || fix || end ? 3 : 2, fill: "bg", tc: c }); if (cur || (wave < 0 && !s && v === last() && !ctx.solved)) { const [x, y] = G.at(v); pn.disc(x + dx, y, r + 5 * P.k, { c, a: .5, w: 1.6, free: true }); }
        if (end) { const [x, y] = G.at(v); pn.text(x, y - r - 12 * P.k, v === p.s ? "басы" : "нысана", { fs: 13, c: "soft", b: 600 }); }
        if (wave >= 0 && wet || s && isFinite(s.d[v])) { const [x, y] = G.at(v); pn.text(x + r + 4 * P.k, y + r * .75, fmt(wave >= 0 ? D.d[v] : s.d[v], 2), { fs: 15, c: wave >= 0 ? "two" : fix ? "ok" : "ink", al: "left", b: 800 }); }
        G.S.set("v" + v, { at: () => G.pos[v], aria: `${nm[v].replace("_", "")} төбесі${v === p.s ? ", басы" : v === p.t ? ", нысана" : ""}`, on, tap: () => tap(v) });
      }
    });
    ctx.describe(`Граф: ${n} төбе, ${E.length} қабырға. ${E.map((e) => `${nm[e[0]]}-${nm[e[1]]}: ${fmt(e[2], 2)}`).join(", ")}. ${nm[p.s]} төбесінен ${nm[p.t]} төбесіне жол құрау керек.`);
    upd();
    return { measure: () => m.value, tap, steps: sp };
  };
  /** Төбенің аты TeX үшін. */
  const nmT = (s) => (/^[A-Za-z](_\{?\w+\}?)?$|^\d+$/.test(s) ? s : `\\text{${s}}`);

  /** Ең кіші қаңқалы ағаш: оқушы қабырға таңдайды, цикл тұйықтайтыны қабылданбайды. */
  KINDS.net.mst = (p, ctx) => {
    const G = Graph(ctx, p), { P, pn, E, nm, n } = G, kr = kruskal(n, E), opt = kr.filter((q) => q.ok).reduce((s, q) => s + E[q.e][2], 0), all = E.length <= 16 ? allTrees(n, E, 30000) : null;
    let mine = new Set(), bad = null, st = 0;
    let best = NaN;
    const m = meter(ctx, { label: "Құрастырған ең жеңіл ағашың", nd: 0, exact: p.ex || null }), f = facts(ctx), wt = () => [...mine].reduce((s, i) => s + E[i][2], 0);
    const cycle = (i) => { const L = [...mine], T = dijkstra(n, L.map((j) => [E[j][0], E[j][1], 1]), E[i][0], false); return isFinite(T.d[E[i][1]]) ? T.path(E[i][1]).es.map((k) => L[k]) : null; };
    const tap = (i) => {
      st = 0; bad = null;
      if (mine.has(i)) mine.delete(i);
      else { const c = cycle(i); if (c) { bad = { i, c, a: 1 }; tween(ctx, 1500, (t) => { if (bad) bad.a = 1 - t; }, () => { bad = null; ctx.redraw(); }); upd(); return; } mine.add(i); }
      upd();
    };
    ctx.button("Тазалау", () => { mine = new Set(); st = 0; bad = null; upd(); });
    const sp = stepper(ctx, { n: kr.length, first: "Крускал қадамы", show: (i) => (i ? `${i}-қабырға` : ""), on: (i) => { st = i; bad = null; mine = new Set(kr.slice(0, i).filter((q) => q.ok).map((q) => q.e)); upd(); } });
    gate(ctx, "steps", [sp.el]);
    function upd() {
      const full = mine.size === n - 1, w = wt(); if (full && !(best <= w)) best = w; m.set(best); f.set("n", "Таңдалған қабырға", `${mine.size} / ${n - 1}, салмағы ${fmt(w, 2)}`, full ? "is-ok" : "");
      f.set("all", "Мүмкін ағаш саны", all && ctx.solved ? `${all.length}${full ? `, осыдан жеңілі ${all.filter((q) => q < w - 1e-9).length}` : ""}` : null);
      const q = st && kr[st - 1], nn = (i) => `$${nmT(nm[E[i][0]])}${nmT(nm[E[i][1]])}$`;
      ctx.note(bad ? `${nn(bad.i)} қабырғасы цикл тұйықтайды: екі ұшы онсыз да қосылған.` : q ? (q.ok ? `Салмағы ең кіші келесі қабырға ${nn(q.e)} (${fmt(E[q.e][2], 2)}) екі бөлікті қосты.` : `${nn(q.e)} (${fmt(E[q.e][2], 2)}) цикл тұйықтайды, өткізіп жібереміз.`) + (full ? ` Ағаш дайын: ${fmt(w, 2)}.` : "") : full ? `Барлық төбе қосылды, салмағы ${fmt(w, 2)}. ${w > opt + 1e-9 ? "Бір қабырғаны жеңілірегіне ауыстырып көр." : "Бұдан жеңілін таба аласың ба?"}` : mine.size ? `Тағы ${n - 1 - mine.size} қабырға керек. Цикл болмасын.` : "Қабырғаларды түртіп, барлық төбені қос: циклсіз және салмағы неғұрлым аз болсын.");
    }
    P.onDraw(() => {
      const comp = parts(n, [...mine].map((i) => E[i])), q = st && kr[st - 1], sz = comp.map((c) => comp.filter((d) => d === c).length);
      E.forEach((e, i) => { if (!mine.has(i)) G.edge(i, { c: "soft", a: .5, w: 2, dash: q && !q.ok && q.e === i ? [6, 5] : null }); });
      mine.forEach((i) => G.edge(i, { c: "main", w: 5.5 }));
      if (bad) { bad.c.concat(bad.i).forEach((i) => G.edge(i, { c: "bad", w: 5, a: .35 + .65 * bad.a, dash: i === bad.i ? [7, 6] : null })); }
      E.forEach((e, i) => { G.weight(i, e[2], mine.has(i) ? { c: "main", b: 800 } : null); const l = G.line(i); G.S.set("e" + i, { at: () => [P.ix(l.mid[0]), P.iy(l.mid[1])], aria: `${nm[e[0]]} - ${nm[e[1]]} қабырғасы, салмағы ${fmt(e[2], 2)}`, on: mine.has(i), tap: () => tap(i) }); });
      for (let v = 0; v < n; v++) G.node(v, { c: sz[v] > 1 ? "main" : "ink", w: sz[v] > 1 ? 3 : 2 });
    });
    P.el.addEventListener("click", (e) => { const r = P.el.getBoundingClientRect(), i = G.near(e.clientX - r.left, e.clientY - r.top, 15); if (i >= 0) { tap(i); ctx.redraw(); } });
    ctx.on("reveal", upd);
    ctx.describe(`Салмақты граф: ${E.map((e) => `${nm[e[0]]}-${nm[e[1]]}: ${fmt(e[2], 2)}`).join(", ")}. Барлық төбені циклсіз қосатын қабырғаларды таңдау керек.`);
    upd();
    return { measure: () => m.value, tap, steps: sp };
  };

  /** Шеңбердің s үлесін (ауданы бойынша) толтыратын сұйықтың биіктігі: түбінен бастап, 0..2 радиус. */
  const level = (() => { const T = range(201, (i) => { const y = i / 100 - 1; return (Math.asin(clamp(y, -1, 1)) + y * sqrt(max(0, 1 - y * y)) + PI / 2) / PI; }); return (s) => { s = clamp(s, 0, 1); let a = 0, b = 200; while (b - a > 1) { const m = (a + b) >> 1; if (T[m] <= s) a = m; else b = m; } return (a + (T[b] > T[a] ? (s - T[a]) / (T[b] - T[a]) : 0)) / 100; }; })();

  /** Марков тізбегі. n берілмесе - бір кезбе ұзақ жүріп, әр күйдегі үлесі өлшенеді; n берілсе - мыңдаған кезбе бірге n қадам жасайды; end - жұтатын күйге дейін. */
  function chain(p, ctx) {
    const T = p.P.map((r) => r.map(val)), n = T.length, E = [], who = p.at || 0, absorbing = p.m === "absorb", swarm = absorbing || p.n != null, S0 = start(p, n), rnd = M.rng(p.seed || 7), abs1 = T.map((r, i) => r[i] === 1);
    T.forEach((r, i) => r.forEach((q, j) => { if (q > 0) E.push([i, j, p.P[i][j]]); }));
    const isLine = p.pos == null && n > 2 && E.every((e) => abs(e[0] - e[1]) <= 1), zig = isLine && (n > 5 || ctx.phone && n > 3), up = (v) => zig && v % 2 === 0;
    const G = Graph(ctx, { ...p, E, dir: 1, pos: p.pos || (isLine ? range(n, (i) => [i, zig ? (i % 2 ? .3 : -.3) : 0]) : ringPos(n)) }, { ring: true, r: n > 6 ? 26 : 32, rs: n > 4 ? 21 : 27, loop: isLine ? (v) => (up(v) ? PI / 2 : -PI / 2) : n === 2 ? (v) => (v ? 0 : PI) : null, noLoop: (v) => absorbing && abs1[v], gap: swarm ? 30 : 18, near: zig, plane: isLine || n === 2 ? { ratio: zig ? (ctx.phone ? .72 : .42) : ctx.phone ? .6 : .34, minH: 190 } : {} }), { P, pn, nm } = G;
    const pi = p.pi || null, cnt = new Array(n).fill(0), unit = p.q === "steps";
    let N = 0, cur = pick(S0, rnd()), jump = null, W = [], step = 0, hist = [], sumT = 0, doneN = 0;
    const m = meter(ctx, { label: unit ? "Орташа қадам саны" : swarm ? (absorbing ? `$${nmT(nm[who])}$ күйінде біткендердің үлесі` : `${p.n}-қадамда $${nmT(nm[who])}$ күйіндегілердің үлесі`) : `$${nmT(nm[who])}$ күйінде болған уақыт үлесі`, nd: unit ? 2 : 3, trail: true, exact: p.ex || null }), f = facts(ctx);
    const edge = (a, b) => E.findIndex((e) => e[0] === a && e[1] === b);

    /* ---- бір кезбе: алғашқы қадамдары баяу, сосын жылдамдайды ---- */
    let dur = 900, acc = 0;
    const hop = () => { cur = pick(T[cur], rnd()); N++; cnt[cur]++; };
    const mark = () => { if (N && (N <= 10 || N % max(1, round(N / 12)) === 0)) m.set(cnt[who] / N, N); };
    const go1 = () => runner(ctx, { label: "Жүргіз", tick: (dt) => {
      if (N < 14 || jump) { if (!jump) { const to = pick(T[cur], rnd()); jump = { a: cur, b: to, e: edge(cur, to), t: 0 }; } dur = max(130, 900 * Math.pow(.84, N)); jump.t += dt / dur; if (jump.t >= 1) { cur = jump.b; N++; cnt[cur]++; jump = null; mark(); say1(); } }
      else { acc += dt * min(60, .012 * N) / 16; let k = min(4000, floor(acc)); acc -= k; while (k-- > 0 && N < 200000) { hop(); mark(); } m.set(cnt[who] / N, N > 60 ? null : N); say1(); if (N >= 200000) return false; }
      return true;
    }, once: () => { jump = null; for (let i = 0; i < 20000; i++) { hop(); mark(); } say1(); }, end: () => { if (N) m.set(cnt[who] / N, N); } });
    const say1 = () => { f.set("N", "Қадам", fmt(N, 0)); f.set("pi", "Дәл үлестер", pi && ctx.solved ? pi.map((q, v) => `${nm[v].replace("_", "")}: ${asLine(q)}`).join(", ") : null); ctx.note(!N ? `Кезбе $${nmT(nm[cur])}$ күйінде тұр. Жібер де, қай күйде көбірек болатынын байқа.` : N < 14 ? `$${nmT(nm[cur])}$ күйіне келді. Келесі күй тек осы күйге байланысты.` : N < 2000 ? "Жиілік әлі ауытқып тұр: қадам саны аз." : "Деңгейлер орнықты: қай күйден бастаса да, ұзақ уақытта осы үлеске келеді."); };

    /* ---- топ: барлық кезбе бірден қадам жасайды ---- */
    const M0 = ctx.phone ? 240 : 400, seedW = () => { W = range(M0, () => ({ s: pick(S0, rnd()), to: 0, d: rnd(), j: rnd() })); step = 0; move = null; };
    let move = null;
    const fresh = () => { if (!step && !hist.length) return; seedW(); };
    const alive = () => W.some((w) => !abs1[w.s]);
    const stepOnce = (quick, done) => {
      W.forEach((w) => { w.to = pick(T[w.s], rnd()); w.e = edge(w.s, w.to); }); step++;
      const fin = () => { if (absorbing) W.forEach((w) => { if (!abs1[w.s]) { sumT++; } }); W.forEach((w) => { w.s = w.to; }); move = null; if (done) done(); };
      if (quick || ctx.still) { fin(); return; }
      move = { t: 0 }; const D = absorbing && step > 5 ? 220 : 760; tween(ctx, D, (t) => { if (move) move.t = t; }, fin);
    };
    const tally = () => { W.forEach((w) => { cnt[w.s]++; }); N += W.length; doneN += W.length; m.set(unit ? sumT / N : cnt[who] / N, N); hist.push(1); };
    const isEnd = () => (absorbing ? !alive() : step >= p.n);
    const next = () => { if (move) return; if (isEnd()) seedW(); stepOnce(false, () => { if (isEnd()) tally(); say2(); ctx.redraw(); }); say2(); };
    const say2 = () => { f.set("N", "Санақтан өткен кезбе", N ? fmt(N, 0) : null); f.set("k", "Қадам", absorbing ? String(step) : `${step} / ${p.n}`); const here = W.filter((w) => w.s === who).length; ctx.note(!step ? `${M0} кезбе ${Array.isArray(p.s) ? "бастапқы үлестірім бойынша тұр" : `$${nmT(nm[p.s || 0])}$ күйінде тұр`}. Бәрі бір мезетте қадам жасайды.` : isEnd() && !move ? (absorbing ? `Барлығы жұтатын күйге жетті. Тәжірибені қайталасаң, үлес тұрақтана береді.` : `${kz(p.n, 2)} кейін ${M0} кезбенің ${here}-і $${nmT(nm[who])}$ күйінде. Қайталап, үлесін дәлде.`.replace(/(\d+)-і \$/, (_, q) => `${q}${poss(+q)} $`)) : absorbing ? "Әлі жолдағылар бар: жұтатын күйге жеткен кезбе сонда қалады." : `${step}-қадам жасалды. Әр кезбе келесі күйін өз бетінше таңдады, бірақ үлестері ықтималдыққа жақын.`); };
    if (swarm) {
      seedW();
      const b = h("button", "mp-btn mb-next", { type: "button", text: "1 қадам", onclick: () => { next(); ctx.redraw(); } }); ctx.ctl.append(b);
      ctx.button(absorbing ? "10 000 кезбе" : "Тағы 20 000 кезбе", () => { if (ctx._tw) ctx._tw(); const lim = absorbing ? 25 : 50; for (let r = 0; r < lim; r++) { seedW(); let g = 0; while (!isEnd() && g++ < 4000) stepOnce(true); tally(); } say2(); });
      ctx.button("Басынан", () => { if (ctx._tw) ctx._tw(); cnt.fill(0); N = sumT = 0; hist = []; m.clear(); m.set(NaN); seedW(); say2(); });
    } else {
      const R = go1(); ctx.button("Басынан", () => { R.reset(); jump = null; cnt.fill(0); N = 0; cur = pick(S0, rnd()); m.clear(); m.set(NaN); say1(); });
      ctx._run = R;
    }
    const share = () => (swarm ? (() => { const c = new Array(n).fill(0); W.forEach((w) => { if (!move) c[w.s]++; }); return c.map((v) => v / M0); })() : cnt.map((v) => (N ? v / N : 0)));
    P.onDraw(() => {
      const r = G.R(), sh = share(), ph = P.phone, c = P.c, k = P.k;
      E.forEach((e, i) => { const hot = jump && jump.e === i; if (e[0] === e[1] && abs1[e[0]] && absorbing) return; G.edge(i, { c: hot ? "main" : "soft", a: hot ? 1 : .5 + .3 * ctx.lit("edges"), w: hot ? 3.4 : 1.4 + 1.8 * val(e[2]) }); });
      E.forEach((e, i) => { if (e[0] === e[1] && abs1[e[0]] && absorbing) return; G.weight(i, e[2], { fs: ph ? 13 : 14.5, c: jump && jump.e === i ? "main" : "ink" }); });
      for (let v = 0; v < n; v++) {
        const [x, y] = G.at(v), top = v === who && !unit;
        pn.disc(x, y, r, { fill: "bg", c: null });
        const s = sh[v];
        if (s > 0 && !swarm) { const lv = level(s) * r; c.save(); c.beginPath(); c.arc(x, y, r - 1, 0, 7); c.clip(); c.fillStyle = ctx.color(top ? "main" : "two", .34); c.fillRect(x - r, y + r - lv, 2 * r, lv); c.fillStyle = ctx.color(top ? "main" : "two", .9); c.fillRect(x - r, y + r - lv, 2 * r, 2 * k); c.restore(); }
        pn.disc(x, y, r, { c: top ? "main" : "ink", w: top ? 3 : 2 }); if (absorbing && abs1[v]) pn.disc(x, y, r + 5 * k, { c: top ? "main" : "ink", w: 1.6 });
      }
      if (swarm) dots();
      for (let v = 0; v < n; v++) {
        const [x, y] = G.at(v), top = v === who && !unit, seen = !swarm && N || swarm && !move && step, c0 = top ? "main" : "ink";
        pn.text(x, y - (seen && !swarm ? 7 * k : 0), nm[v], { fs: ph ? 15 : 17, c: c0, b: 750, hw: 5 }); if (seen) pn.text(x, swarm ? y + (up(v) ? -1 : 1) * (r + (absorbing && abs1[v] ? 17 : 13) * k) : y + 11 * k, fmt(sh[v], 3, 3), { fs: ph ? 12 : 13, c: c0, b: 700, hw: 4 });
        if (pi && ctx.solved && !swarm) { const lv = level(val(pi[v])) * r, q = sqrt(max(0, r * r - (r - lv) * (r - lv))); [-1, 1].forEach((e) => pn.line([[x + e * (q - 5 * k), y + r - lv], [x + e * (q + 7 * k), y + r - lv]], { c: "ok", w: 3.4, free: true })); }
      }
      if (!swarm) { let [x, y] = G.at(cur); y -= r + 9 * k; if (jump) { const l = G.line(jump.e).p, q = G.along(l, ease(jump.t)); x = q[0]; y = q[1] - 9 * k; } man(x, y); }
    });
    /** Кезбе: басы мен денесі бар кішкентай белгі. */
    const man = (x, y) => { const c = P.c, k = P.k; c.fillStyle = ctx.color("bg"); c.beginPath(); c.arc(x, y - 1 * k, 11 * k, 0, 7); c.fill(); c.fillStyle = ctx.color("main"); c.beginPath(); c.arc(x, y - 6 * k, 4 * k, 0, 7); c.fill(); c.beginPath(); c.moveTo(x - 6 * k, y + 8 * k); c.quadraticCurveTo(x - 5 * k, y - 1 * k, x, y - 1 * k); c.quadraticCurveTo(x + 5 * k, y - 1 * k, x + 6 * k, y + 8 * k); c.closePath(); c.fill(); };
    const dots = () => {
      const c = P.c, r = G.R() - 5 * P.k, q = max(1.3, r / sqrt(M0) * .74), put = (x, y) => { c.moveTo(x + q, y); c.arc(x, y, q, 0, 7); };
      for (const hot of [false, true]) {
        c.beginPath();
        const at = new Array(n).fill(0);
        W.forEach((w, i) => {
          if ((w.s === who && !unit) !== hot && !move || move && hot !== (w.to === who && !unit)) return;
          if (move && w.s !== w.to || move && w.e >= 0 && w.s === w.to && !abs1[w.s]) { const l = G.line(w.e).p, t = clamp((move.t * 1.35 - w.d * .35), 0, 1), z = G.along(l, t), n0 = (w.j - .5) * 13 * P.k; put(z[0] + n0 * cos(i), z[1] + n0 * sin(i)); return; }
          const [x, y] = G.at(w.s), z = at[w.s]++, a = z * 2.39996, d = r * sqrt((z + .5) / M0); put(x + d * cos(a), y + d * sin(a));
        });
        c.fillStyle = ctx.color(hot ? "main" : "two", .78); c.fill();
      }
    };
    ctx.describe(`Марков тізбегі: күйлері ${nm.join(", ")}. Өту ықтималдықтары: ${E.map((e) => `${nm[e[0]]}-ден ${nm[e[1]]}-ге ${asLine(e[2])}`).join("; ")}.`.replace(/_/g, ""));
    m.set(NaN); if (swarm) say2(); else { say1(); ctx.on("reveal", say1); }
    return { measure: () => m.value, run: (k) => { for (let i = 0; i < k; i++) { hop(); mark(); } m.set(cnt[who] / N, N); say1(); ctx.redraw(); } };
  }
  /** Санға тәуелдік: 118-і, 3-і, 6-сы. */
  const poss = (n) => { const t = tail(n); return "-" + ({ 0: "і", 1: "і", 2: "сі", 3: "і", 4: "і", 5: "і", 6: "сы", 7: "сі", 8: "і", 9: "ы", 10: "ы", 20: "сы", 30: "ы", 40: "ы", 50: "сі", 60: "ы", 70: "і", 80: "і", 90: "ы", 100: "і", 1000: "ы" })[t]; };
  KINDS.net.markov = chain;
  KINDS.net.absorb = chain;

  /** Эйлер жолы: қарындашты қағаздан айырмай, әр қабырғадан бір рет өту. */
  KINDS.net.euler = (p, ctx) => {
    const G = Graph(ctx, p), { P, pn, E, nm, n } = G, deg = degrees(n, E), odd = range(n, (i) => i).filter((v) => deg[v] % 2), sol = euler(n, E);
    let route = [], used = [], play = -1;
    const f = facts(ctx), m = meter(ctx, { label: "Жүрілген қабырға", nd: 0, unit: ` / ${E.length}` });
    const tap = (v) => {
      play = -1;
      if (!route.length) route = [v];
      else { const l = route[route.length - 1]; if (v === l && used.length) { route.pop(); used.pop(); } else { const i = E.findIndex((e, j) => !used.includes(j) && (e[0] === l && e[1] === v || e[1] === l && e[0] === v)); if (i < 0) { if (!used.length) route = [v]; else ctx.note(`$${nmT(nm[l])}$ төбесінен $${nmT(nm[v])}$ төбесіне жүрілмеген қабырға қалмады.`); if (used.length) return; } else { used.push(i); route.push(v); } } }
      upd();
    };
    ctx.button("Басынан", () => { route = []; used = []; play = -1; upd(); });
    const sh = sol ? ctx.play({ label: "Жолды көрсет", dur: 650 * E.length, on: (t) => { play = t * E.length; route = []; used = []; upd(); } }) : null;
    if (sh) gate(ctx, "way", [sh.el]);
    function upd() {
      const k = play >= 0 ? floor(play) : used.length, stuck = used.length < E.length && used.length && !E.some((e, j) => !used.includes(j) && e.includes(route[route.length - 1])); m.set(k);
      f.set("d", "Тақ дәрежелі төбе", ctx.show("degrees") > .5 ? `${odd.length}${odd.length ? ": " + odd.map((v) => nm[v]).join(", ") : ""}` : null);
      ctx.note(k === E.length ? (route.length && route[0] === route[route.length - 1] ? "Барлық қабырғадан бір реттен өтіп, бастаған жеріңе қайттың: бұл - Эйлер циклі." : "Барлық қабырғадан бір реттен өттің: бұл - Эйлер жолы.") : play >= 0 ? "Әр қабырға тура бір рет жүріледі." : stuck ? `Тұйыққа тірелдің: ${E.length - used.length} қабырға қалды. Соңғы төбені қайта түртсең, бір қадам шегінесің.` : route.length ? "Көрші төбені түртіп, әлі жүрілмеген қабырғамен жүр." : "Кез келген төбеден баста: барлық қабырғадан бір реттен өте аласың ба?");
    }
    P.onDraw(() => {
      const r = G.R(), D = ctx.show("degrees");
      E.forEach((e, i) => G.edge(i, { c: "soft", a: .5, w: 2.4 }));
      const list = play >= 0 && sol ? sol.es : used, vs = play >= 0 && sol ? sol.vs : route;
      list.forEach((i, k) => { if (play >= 0 && k >= play) return; const l = G.line(i), fwd = E[i][0] === vs[k], pts = fwd ? l.p : l.p.slice().reverse(), t = play >= 0 ? clamp(play - k, 0, 1) : 1, q = G.cutLine(pts, 0, t); pn.line(q, { c: "main", w: 5 }); if (t === 1) { const z = G.along(pts, .5); pn.disc(z[0], z[1], 11 * P.k, { fill: "main", free: true }); pn.text(z[0], z[1], String(k + 1), { fs: 13, c: "bg", halo: false, b: 750 }); } });
      for (let v = 0; v < n; v++) { const on = route[route.length - 1] === v, od = deg[v] % 2 && D > .5; G.node(v, { c: on ? "main" : od ? "two" : "ink", w: on ? 4 : 2.2 }); if (D > .02) { const [x, y] = G.at(v); pn.text(x + r + 4 * P.k, y - r * .7, String(deg[v]), { al: "left", fs: 14, c: od ? "two" : "soft", b: 750, a: D }); } G.S.set("v" + v, { at: () => G.pos[v], aria: `${nm[v]} төбесі, дәрежесі ${deg[v]}`, on: route.includes(v), tap: () => tap(v) }); }
    });
    ctx.on("see", upd); ctx.on("reveal", upd); ctx.describe(`Граф: ${n} төбе, ${E.length} қабырға. Дәрежелері: ${nm.map((s, v) => s + " " + deg[v]).join(", ")}.`); upd();
    return { measure: () => used.length, tap };
  };

  /** Граф пен оның көршілестік матрицасы: төбені түртсе, көршілері мен дәрежесі шығады. */
  KINDS.net.graph = (p, ctx) => {
    const G = Graph(ctx, { ...p, E: p.E.map((e) => [e[0], e[1], e[2] == null ? 1 : e[2]]) }), { P, pn, E, nm, n } = G, deg = degrees(n, E), comp = parts(n, E), k = new Set(comp).size;
    let sel = -1;
    const f = facts(ctx), A = range(n, (i) => range(n, (j) => E.reduce((s, e) => s + (e[0] === i && e[1] === j || !p.dir && e[0] !== e[1] && e[1] === i && e[0] === j ? 1 : 0), 0))), out = (v) => A[v].reduce((a, b) => a + b, 0);
    const cell = [], tb = h("table", "mb-mat", { "aria-label": "Көршілестік матрицасы" }, h("tr", "", null, h("th"), ...nm.map((s) => h("th", "", { scope: "col", text: s })))); A.forEach((r, i) => { const row = h("tr", "", null, h("th", "", { scope: "row", text: nm[i] })); cell.push(r.map((v, j) => { const c = h("td", v ? "is-1" : "", { text: v }); c.addEventListener("click", () => { sel = sel === i ? -1 : i; upd(); ctx.redraw(); }); row.append(c); return c; })); tb.append(row); });
    if (p.mat !== 0 && n <= 9) ctx.read.append(h("div", "mb-scroll", null, tb));
    function upd() {
      f.set("s", p.dir ? "Доға саны" : "Дәрежелер қосындысы", p.dir ? String(E.length) : `${deg.reduce((a, b) => a + b, 0)} = 2 · ${E.length}`); f.set("k", "Байланысты бөлік", String(k)); f.set("d", sel < 0 ? "Төбе" : `$\\deg ${nmT(nm[sel])}$`, sel < 0 ? null : p.dir ? `шығатыны ${out(sel)}, кіретіні ${A.reduce((s, r) => s + r[sel], 0)}` : String(deg[sel]), "is-on");
      cell.forEach((r, i) => r.forEach((c, j) => c.classList.toggle("is-on", sel >= 0 && (i === sel || !p.dir && j === sel)))); ctx.note(sel < 0 ? "Төбені түрт: көршілері мен матрицадағы жолы белгіленеді." : `$${nmT(nm[sel])}$ төбесінің жолындағы бірліктер - оның көршілері${p.dir ? "" : ", олардың саны дәрежесіне тең"}.`);
    }
    P.onDraw(() => { E.forEach((e, i) => { const on = sel >= 0 && (e[0] === sel || !p.dir && e[1] === sel); G.edge(i, { c: on ? "main" : "soft", a: on ? 1 : .6, w: on ? 4.5 : 2.2 }); if (p.E[i][2] != null) G.weight(i, e[2]); }); for (let v = 0; v < n; v++) { const near = sel >= 0 && (A[sel][v] || !p.dir && A[v][sel]); G.node(v, { c: v === sel ? "main" : near ? "two" : ["ink", "three", "four", "two"][k > 1 ? [...new Set(comp)].indexOf(comp[v]) % 4 : 0], w: v === sel || near ? 4 : 2.2 }); G.S.set("v" + v, { at: () => G.pos[v], aria: `${nm[v]} төбесі, дәрежесі ${deg[v]}`, on: v === sel, tap: () => { sel = sel === v ? -1 : v; upd(); } }); } });
    ctx.describe(`Граф: ${n} төбе, ${E.length} қабырға, ${k} байланысты бөлік.`); upd();
    return { measure: () => E.length };
  };

  /** Қатынас: рефлексивті, симметриялы, транзитивті ме - жетпей тұрған жебе көрсетіледі. */
  KINDS.net.relation = (p, ctx) => {
    const G = Graph(ctx, { ...p, dir: 1, pos: p.pos || ringPos(p.names.length) }, { pad: .26 }), { P, E, nm, n } = G, has = (a, b) => E.some((e) => e[0] === a && e[1] === b), all = range(n, (i) => i);
    const miss = { r: all.filter((a) => !has(a, a)).map((a) => [a, a]), s: E.filter((e) => !has(e[1], e[0])).map((e) => [e[1], e[0], e]), t: [] };
    E.forEach((e) => E.forEach((g) => { if (e[1] === g[0] && !has(e[0], g[1]) && !miss.t.some((m) => m[0] === e[0] && m[1] === g[1])) miss.t.push([e[0], g[1], e, g]); }));
    let q = "r", at = 0;
    const word = { r: "рефлексивті", s: "симметриялы", t: "транзитивті" }, f = facts(ctx);
    const ch = ctx.choice("Қасиет", [["r", "Рефлексивті"], ["s", "Симметриялы"], ["t", "Транзитивті"]], "r", (v) => { q = v; at = 0; upd(); }), nx = ctx.button("Келесі мысал", () => { at = (at + 1) % miss[q].length; upd(); });
    gate(ctx, "check", [ch.el, nx]);
    const on = () => !ch.el.hidden;
    function upd() { const L = miss[q], m0 = L[at]; nx.hidden = !on() || L.length < 2; const s = (e) => `(${nm[e[0]]};${nm[e[1]]})`; f.set("n", "Жұп саны", String(E.length)); f.set("m", "Жетпейтін жебе", on() ? String(L.length) : null, L.length ? "is-bad" : "is-ok"); ctx.note(!on() ? "Жебелерді қарап шық: әр төбенің ілмегі бар ма, жебелер екі жаққа да бара ма?" : !L.length ? `Жетпейтін жебе жоқ: қатынас ${word[q]}.` : q === "r" ? `$${s(m0)}$ жұбы жоқ, сондықтан қатынас рефлексивті емес.` : q === "s" ? `$${s(m0[2])}$ бар, ал $${s(m0)}$ жоқ: симметриялы емес.` : `$${s(m0[2])}$ мен $${s(m0[3])}$ бар, ал $${s(m0)}$ жоқ: транзитивті емес.`); }
    const P2 = G.pn;
    P.onDraw(() => {
      const L = on() ? miss[q] : [], m0 = L[at], hot = m0 ? (q === "s" ? [m0[2]] : q === "t" ? [m0[2], m0[3]] : []) : [];
      E.forEach((e, i) => { const y = hot.includes(e); G.edge(i, { c: y ? "two" : "ink", a: y ? 1 : hot.length || m0 ? .35 : .75, w: y ? 4 : 2 }); });
      L.forEach((m1, k) => { if (k !== at && L.length > 6) return; const [a, b] = m1, w = k === at ? 3.4 : 1.6, al = k === at ? 1 : .35, i = E.length; E.push([a, b]); const l = G.line(i); E.pop(); P2.line(l.p, { c: "bad", w, a: al, dash: [6, 5] }); P2.head(l.p[l.p.length - 1][0], l.p[l.p.length - 1][1], l.end, { c: "bad", a: al }); });
      for (let v = 0; v < n; v++) G.node(v, { c: "ink" });
    });
    ctx.on("see", upd); ctx.on("reveal", upd); ctx.describe(`Қатынастың жебелері: ${E.map((e) => `(${nm[e[0]]}; ${nm[e[1]]})`).join(", ")}.`); upd();
    return { measure: () => miss };
  };


  /* =====================================================================
   *  5. iterate: қадамдап жуықтау (екіге бөлу, Ньютон, хорда, итерация, Зейдель, квадратура, Эйлер, Рунге-Кутта, интерполяция)
   * ===================================================================== */
  /** Жаңа терезеге ұшу: «Бастапқы көрініс» те, өлшем өзгергені де осы терезеге қайтарады. */
  const fly = (P, w, quick) => { P.home = w.slice(); P.moved = false; P.back.hidden = true; P.view(w, quick); };
  /** [x0, x1] бойынша функцияның терезесі, нөл деңгейі әрқашан көрінеді. */
  function frameOf(f, x0, x1, pad, low) {
    let a = 0, b = 0; for (let i = 0; i <= 90; i++) { const y = f(x0 + (x1 - x0) * i / 90); if (isFinite(y)) { a = min(a, y); b = max(b, y); } }
    if (b - a < 1e-12) { a -= 1; b += 1; }
    const w = (b - a) * (pad == null ? .14 : pad); return [x0, x1, a - w - (b - a) * (low || 0), b + w];
  }
  const sub = (s, i) => `${s}_{${i}}`, sgn = (v) => (v > 0 ? "+" : v < 0 ? "−" : "0");
  /** Таңба белгісі: ішінде + не − тұрған дөңгелек (түсі ғана емес, белгісі де айырады). */
  const signDot = (P, q, x, y, v, r) => { const X = P.X(x), Y = P.Y(y), R = (r || 11) * P.k; q.disc(X, Y, R, { fill: v > 0 ? "main" : v < 0 ? "two" : "ok" }); q.text(X, Y, sgn(v), { fs: 17, c: "bg", halo: false, b: 800, free: true }); };

  /** Екіге бөлу: таңбасы ауысатын жартысын оқушы түртеді, терезе сол жартысына үлкейеді. */
  KINDS.iterate.bisect = (p, ctx) => {
    const f = fn1(p.f, "x"), S = ITER.bisect(f, val(p.a), val(p.b), (p.n || 6) + 1), n = S.length - 1, zero = S[n].fm === 0;
    const win = (i) => { const s = S[i], w = s.b - s.a; return frameOf(f, s.a - .32 * w, s.b + .32 * w, .12, .2); };
    let i = 0, miss = 0;
    const P = ctx.plane({ win: win(0) }), q = pen(P), sp = spots(P), m = meter(ctx, { label: "Аралықтың ортасы $m$", nd: 6, trail: true, exact: p.ex || null }), fc = facts(ctx);
    const right = () => S[i + 1] && S[i + 1].a === S[i].m, pick2 = (r) => { if (i >= n) return; if (r === right()) { miss = 0; st.go(i + 1); } else { miss = r ? 1 : -1; upd(); tween(ctx, 700, (t) => { shake = 1 - t; }, () => { shake = 0; }); } };
    let shake = 0;
    const st = stepper(ctx, { n, first: "Екіге бөл", next: "Екіге бөл", show: (k) => (k ? `${k}-қадам` : ""), on: (k) => { i = k; miss = 0; upd(); fly(P, win(i)); } });
    function upd() {
      const s = S[i]; m.set(s.m, i + 1);
      fc.set("i", "Аралық", `$[${tn(s.a, 5)};${tn(s.b, 5)}]$`); fc.set("e", "Қатесі ең көп дегенде", fmt((s.b - s.a) / 2, 6));
      ctx.note(miss ? `${miss > 0 ? "Оң" : "Сол"} жартысының екі ұшында таңба бірдей. Түбір екінші жартысында болуы керек.` : zero && i === n ? "Ортадағы мән дәл нөл: түбір табылды." : i ? `Аралық ${kz(Math.pow(2, i), 0)} бөлінгендей қысқарды. Таңба енді қай жартысында ауысады?` : "Екі ұшында таңба әртүрлі, демек арасында түбір бар. Қай жартысында екенін түртіп көрсет.");
    }
    P.onTap((x) => { const s = S[i]; if (x > s.a - (s.b - s.a) * .3 && x < s.b + (s.b - s.a) * .3) pick2(x > s.m); });
    P.onDraw(() => {
      const s = S[i], H = P.H, k = P.k, yb = H - 16 * k;
      P.fill([s.a, P.y0, s.m, P.y0, s.m, P.y1, s.a, P.y1], { c: miss < 0 ? "bad" : "main", a: miss < 0 ? .1 * shake + .02 : .055 }); P.fill([s.m, P.y0, s.b, P.y0, s.b, P.y1, s.m, P.y1], { c: miss > 0 ? "bad" : "two", a: miss > 0 ? .1 * shake + .02 : .055 });
      for (let j = max(0, i - 4); j <= i; j++) { const y = yb - (4 - min(4, i - j)) * 0 - (j - max(0, i - 4)) * 8 * k, a = j === i ? 1 : .28 + .1 * (j - i + 4); q.line([[P.X(S[j].a), y], [P.X(S[j].b), y]], { c: j === i ? "main" : "soft", a, w: j === i ? 5 : 3, free: true }); }
      P.path(P.graph(f, P.x0, P.x1), { c: "ink", w: 2.6 });
      [[s.a, s.fa, "a"], [s.b, s.fb, "b"], [s.m, s.fm, "m"]].forEach(([x, y, t]) => { P.path([x, 0, x, y], { c: t === "m" ? "main" : "soft", w: t === "m" ? 2 : 1.4, dash: true, a: .8, free: true }); P.dot(x, 0, { c: t === "m" ? "main" : "ink", r: 4 }); signDot(P, q, x, y, y); P.tag(t, { x, y: 0, t, c: t === "m" ? "main" : "ink", at: y > 0 ? "s" : "n", gap: 9 }); });
      if (ctx.show("root") > 0 && p.ex && ctx.solved) P.tag("r", { x: p.ex.v, y: 0, t: "x^*", c: "ok", a: ctx.show("root") }), P.dot(p.ex.v, 0, { c: "ok", r: 5.5 });
      if (i < n) { sp.set("l", { at: () => [(s.a + s.m) / 2, 0], w: max(44, (s.m - s.a) * P.ux * .8), aria: "Сол жартысын таңдау", tap: () => pick2(false) }); sp.set("r", { at: () => [(s.b + s.m) / 2, 0], w: max(44, (s.b - s.m) * P.ux * .8), aria: "Оң жартысын таңдау", tap: () => pick2(true) }); }
      ["l", "r"].forEach((e) => { const o = sp.get(e); if (o) o.el.hidden = i >= n; });
    });
    ctx.describe(`Функция графигі [${fmt(S[0].a, 3)}; ${fmt(S[0].b, 3)}] аралығында x осін қиып өтеді. Аралық әр қадамда екіге бөлініп, таңба ауысатын жартысы қалады.`); upd();
    return { measure: () => m.value, steps: st, pick: pick2 };
  };

  /** Ньютон (жанама) не хорда: келесі жуықтау түзудің x осін қиған жері. */
  function chase(p, ctx) {
    const f = fn1(p.f, "x"), df = p.g ? fn1(p.g, "x") : null, sec = p.m === "secant", n = p.n || 4;
    let X = [val(p.x0), sec ? val(p.x1) : 0], Q = [], i = 0;
    const run = () => { Q = sec ? ITER.secant(f, X[0], X[1], n) : ITER.newton(f, X[0], n, df); }; run();
    const xs = Q.slice(0, 4).map((e) => e.x).filter((v) => abs(v - Q[0].x) < 60), w0 = p.win || (() => { const a = min(...xs, p.ex ? p.ex.v : Infinity), b = max(...xs, p.ex ? p.ex.v : -Infinity), w = max(b - a, .4); return frameOf(f, a - .35 * w, b + .3 * w, .16); })(), W0 = w0[1] - w0[0];
    const at = (k) => k + (sec ? 1 : 0), cur = () => Q[min(at(i), Q.length - 1)].x;
    const win = (k) => { if (k < 2 || !Q[at(k)]) return w0; const a = Q[at(k)].x, b = Q[at(k) - 1].x, w = max(abs(a - b), W0 / 60), lo = min(a, b) - .55 * w, hi = max(a, b) + .55 * w; if (hi - lo > W0) return w0; return frameOf(f, lo, hi, .3); };
    const P = ctx.plane({ win: w0 }), m = meter(ctx, { label: "Жуық мәні $x_k$", nd: 8, trail: true, exact: p.ex || null }), fc = facts(ctx);
    let grow = 1;
    const st = stepper(ctx, { n: max(1, Q.length - 1 - (sec ? 1 : 0)), next: "Келесі қадам", first: sec ? "Хорда жүргіз" : "Жанама жүргіз", show: (k) => (k ? `$x_${k}$`.replace(/\$x_(\d+)\$/, "$1-қадам") : ""), on: (k, was) => { i = k; upd(); if (k > was) { const w = win(k); if (k > 1) fly(P, win(k)); tween(ctx, k > 1 ? 1100 : 900, (t) => { grow = t; }); return w; } grow = 1; fly(P, win(k)); } });
    function upd() {
      const x = cur(), y = f(x), prev = i ? Q[at(i) - 1].x : NaN; m.set(x, i + 1);
      fc.set("f", `$f(x_{${at(i)}})$`, abs(y) < 1e-4 && y ? sci(y) : fmt(y, 5)); fc.set("d", `$|x_{${at(i)}}-x_{${at(i) - 1}}|$`, i ? (abs(x - prev) < 1e-4 && x !== prev ? sci(abs(x - prev)) : fmt(abs(x - prev), 5)) : null);
      const e = p.ex ? abs(x - p.ex.v) : NaN; fc.set("c", "Дұрыс цифр", ctx.solved && p.ex ? String(e < 1e-15 ? "15+" : max(0, floor(-log10(2 * e / max(1e-300, Math.pow(10, floor(log10(abs(p.ex.v) || 1)))))))) : null);
      const stop = Q.stop && i >= Q.length - 1;
      ctx.note(stop ? "Жанама көлденеңге жақын: келесі нүкте алысқа қашып кетеді, бұл бастапқы мәннен әдіс жүрмейді." : !i ? (sec ? "Екі бастапқы нүкте арқылы хорда жүргізіледі: ол $x$ осін қиған жер - келесі жуықтау." : "Бастапқы нүктені сүйреуге болады. Жанама $x$ осін қиған жер - келесі жуықтау.") : i > 1 ? `Терезе ${kz(max(1, round(W0 / (P.home[1] - P.home[0]))), 2)} астам есе үлкейді: осындай жақыннан қисық ${sec ? "хордадан" : "жанамадан"} айырылмайды, сондықтан қате тез кішірейеді.`.replace("1-ден астам есе", "біраз") : `$x_{${at(i)}}=${tn(x, 5)}$. Осы нүктеден тағы ${sec ? "хорда" : "жанама"} жүргіз.`);
    }
    P.onDraw(() => {
      P.path(P.graph(f, P.x0, P.x1), { c: "ink", w: 2.8 });
      if (p.ex && ctx.solved && ctx.show("root") > 0) { P.dot(p.ex.v, 0, { c: "ok", r: 6 }); P.tag("r", { x: p.ex.v, y: 0, t: "x^*", c: "ok" }); }
      for (let k = max(1, i - 1); k <= i; k++) {
        const b = Q[at(k)], a = Q[at(k) - 1], old = k < i, t = old ? 1 : grow, al = old ? .35 : 1; if (!b) break;
        if (sec) { const z = Q[at(k) - 2], y0 = f(z.x), y1 = f(a.x), l = min(z.x, a.x, b.x), r = max(z.x, a.x, b.x), g = (x) => y0 + (y1 - y0) / (a.x - z.x) * (x - z.x), ex2 = (r - l) * .12, R = mix(l - ex2, r + ex2, t); P.path([l - ex2, g(l - ex2), R, g(R)], { c: "main", w: 2.4, a: al }); P.dot(z.x, y0, { c: "main", r: 4.5, a: al }); P.dot(a.x, y1, { c: "main", r: 4.5, a: al }); }
        else { const y = f(a.x), d = b.x - a.x, x2 = a.x + d * t * 1.12, x1 = a.x - d * .22; P.path([x1, y + (x1 - a.x) * (y / -d), x2, y + (x2 - a.x) * (y / -d)], { c: "main", w: 2.4, a: al }); P.dot(a.x, y, { c: "main", r: 5, a: al }); }
        if (t > .95) { P.path([b.x, 0, b.x, f(b.x)], { c: "two", w: 1.8, dash: true, a: al, free: true }); P.dot(b.x, f(b.x), { c: "two", r: 4.5, a: al }); }
      }
      const lab = (k, x) => P.tag("x" + k, { x, y: 0, t: sub("x", k), c: k === at(i) ? "main" : "ink", gap: k === 0 && !i ? 14 : 8 });
      for (let k = max(0, at(i) - 2); k <= at(i); k++) { const e = Q[k]; if (!e || k === at(i) && i && grow < .95) continue; if (e.x < P.x0 || e.x > P.x1) continue; if (i || k > (sec ? 1 : 0)) P.dot(e.x, 0, { c: k === at(i) ? "main" : "ink", r: 5 }); else P.path([e.x, 0, e.x, f(e.x)], { c: "soft", w: 1.5, dash: true, free: true }); lab(k, e.x); }
      if (!i) { const mv2 = (j) => (x) => { X[j] = x; run(); st.n = max(1, Q.length - 1 - (sec ? 1 : 0)); m.clear(); upd(); }; P.grip("a", { x: X[0], y: 0, axis: "x", c: "main", aria: "Бастапқы жуықтау x0", text: fmt(X[0], 3), move: mv2(0) }); if (sec) P.grip("b", { x: X[1], y: 0, axis: "x", c: "main", aria: "Екінші жуықтау x1", text: fmt(X[1], 3), hint: false, move: mv2(1) }); }
    });
    ctx.on("reveal", upd); ctx.describe(`Функция графигі мен ${sec ? "хордалар" : "жанамалар"}. Әр түзудің x осін қиған жері түбірге жаңа жуықтау береді.`); upd();
    return { measure: () => m.value, steps: st };
  }
  /** Өте кіші сан: 3,2·10⁻⁷. */
  const sci = (v) => { const e = floor(log10(abs(v))), a = v / Math.pow(10, e); return `$${tn(a, 1, 1)}\\cdot10^{${e}}$`; };
  KINDS.iterate.newton = chase;
  KINDS.iterate.secant = chase;

  /** Қарапайым итерация x = g(x): өрмек тәрізді жол y = x түзуі мен y = g(x) қисығының арасында жүреді. */
  KINDS.iterate.fixed = (p, ctx) => {
    const g = fn1(p.g, "x"), n = p.n || 12;
    let x0 = val(p.x0), Q = ITER.fixed(g, x0, n), i = 0, part = 1;
    const run = () => { Q = ITER.fixed(g, x0, n); }, near0 = Q.map((e) => e.x).filter((v) => abs(v - x0) < 40 * max(1, abs(x0))).slice(0, 7), pts = near0.flatMap((x) => [[x, x], [x, g(x)]]).concat(p.ex ? [[p.ex.v, p.ex.v]] : []);
    const P = ctx.plane({ equal: true, win: p.win || hull(pts, .3, false) }), m = meter(ctx, { label: "Жуық мәні $x_k$", nd: 6, trail: true, exact: p.ex || null }), fc = facts(ctx);
    const st = stepper(ctx, { n: Q.length - 1, next: "Келесі қадам", first: "Бірінші қадам", on: (k, was) => { i = k; upd(); if (k > was) tween(ctx, 620, (t) => { part = t; }); else part = 1; } });
    const pl = ctx.play({ label: "Соңына дейін", dur: 520 * n, on: (t) => { const k = floor(t * (Q.length - 1) + 1e-9); part = t * (Q.length - 1) - k; if (k !== i) { i = k; st.go(k); } if (t >= 1) part = 1; } });
    function upd() {
      const x = Q[i].x, d = (k) => Q[k].x - Q[k - 1].x, q = i > 1 ? d(i) / d(i - 1) : NaN; m.set(x, i + 1);
      fc.set("q", "Қадамдардың қатынасы", isFinite(q) && abs(d(i)) > 1e-13 ? fmt(q, 3) : null, isFinite(q) ? (abs(q) < 1 ? "is-ok" : "is-bad") : ""); fc.set("d", "Соңғы қадам", i ? fmt(abs(d(i)), 6) : null);
      const go = isFinite(q) ? abs(q) < 1 : null;
      ctx.note(!i ? "Тік жүріп қисыққа, көлденең жүріп $y=x$ түзуіне жетеміз: бір айналымы - бір итерация." : go === null ? "Қисықтан алған $g(x)$ мәні келесі $x$ болады." : go ? `Әр қадам алдыңғысынан шамамен ${fmt(1 / abs(q), 1)} есе қысқа: жол қозғалмайтын нүктеге жиналады.${q < 0 ? " Қатынас теріс, сондықтан екі жағынан кезек жақындайды." : ""}` : "Қадамдар ұзарып барады: жол қозғалмайтын нүктеден қашады. Мұнда $|g'|>1$.");
    }
    P.onDraw(() => {
      const L = [Q[0].x, 0], k = i;
      P.path(lineIn(P, 1, -1, 0).p, { c: "two", w: 2 }); P.path(P.graph(g, P.x0, P.x1), { c: "ink", w: 2.8 });
      P.tagOn("g", g, P.x0, P.x1, false, { t: "y=g(x)", c: "ink" }); P.tagOn("d", (x) => x, P.x0, P.x1, false, { t: "y=x", c: "two" });
      L.length = 0; L.push(Q[0].x, clamp(0, P.y0, P.y1));
      for (let j = 0; j < k; j++) { const a = Q[j].x, b = Q[j + 1].x, last = j === k - 1, t = last ? part : 1; const p1 = min(1, t * 2), p2 = max(0, t * 2 - 1); L.push(a, mix(j ? a : L[1], b, p1)); if (p2 > 0) L.push(mix(a, b, p2), b); }
      if (k) { P.path(L, { c: "main", w: 2.2, a: .9 }); if (part >= 1) P.dot(Q[k].x, Q[k].x, { c: "main", r: 5.5 }); }
      for (let j = max(0, k - 2); j <= k; j++) if (part >= 1 || j < k) { const e = Q[j].x, y = clamp(0, P.y0, P.y1); if (j) P.path([e, e, e, y], { c: "main", w: 1.2, dash: "dot", a: .7, free: true }); P.dot(e, y, { c: "main", r: 3.6 }); P.tag("x" + j, { x: e, y, t: sub("x", j), c: "main", gap: !k && !j ? 14 : 8 }); }
      if (p.ex && ctx.solved && ctx.show("root") > 0) { P.dot(p.ex.v, p.ex.v, { c: "ok", r: 6.5 }); P.tag("r", { x: p.ex.v, y: p.ex.v, t: "x^*", c: "ok" }); }
      if (!k) P.grip("a", { x: x0, y: clamp(0, P.y0, P.y1), axis: "x", c: "main", aria: "Бастапқы жуықтау x0", text: fmt(x0, 3), move: (x) => { x0 = x; run(); st.n = Q.length - 1; m.clear(); upd(); } });
    });
    ctx.describe("y = x түзуі мен y = g(x) қисығы. Итерация жолы екеуінің арасында жүріп, қиылысу нүктесіне жақындайды не одан қашады."); upd();
    return { measure: () => m.value, steps: st, play: pl };
  };

  /** Сызықтық жүйе: Якоби мен Зейдель. Екі белгісізде - жазықтықтағы жол, көп белгісізде - құраушылардың графигі. */
  KINDS.iterate.linear = (p, ctx) => {
    const A = mat(p.A), b = p.b.map(val), d = b.length, n = p.n || 10, X = (p.x || solve(A, b)).map(val), who = p.at || 0;
    let how = p.how === "jacobi" ? "jacobi" : "seidel", x0 = p.x0 ? p.x0.map(val) : b.map(() => 0), i = 0, part = 1, Q;
    const run = () => { Q = ITER.linear(A, b, x0, n, how === "seidel"); }; run();
    const err = (x) => max(...x.map((v, j) => abs(b[j] - sum(A[j].map((a, k) => a * x[k])))));
    const ch = ctx.choice("Әдіс", [["seidel", "Зейдель"], ["jacobi", "Якоби"]], how, (v) => { how = v; run(); m.clear(); st.n = Q.length - 1; part = 1; upd(); });
    const st = stepper(ctx, { n: Q.length - 1, next: "Келесі итерация", first: "Бірінші итерация", show: (k) => (k ? `${k}-итерация` : ""), on: (k, was) => { i = k; upd(); if (k > was) tween(ctx, 800, (t) => { part = t; }); else part = 1; } });
    const m = meter(ctx, { label: `$x_{${who + 1}}$`, nd: 5, trail: true, exact: p.ex || null }), fc = facts(ctx);
    function upd() { const x = Q[i], e = err(x), e1 = i > 1 ? err(Q[i - 1]) : NaN; m.set(x[who], i + 1); fc.set("x", `$\\vec x^{(${i})}$`, `$(${x.map((v) => tn(v, 4)).join(";\\,")})$`); fc.set("r", "Қалдық", e < 1e-4 && e ? sci(e) : fmt(e, 4)); const bad = i > 2 && e > err(Q[i - 2]) * 1.02; ctx.note(!i ? (d === 2 ? "Әр теңдеуден өз белгісізін табамыз. Нүкте бір түзуден екіншісіне жүріп, қиылысуға жақындай ма?" : "Әр теңдеуден өз белгісізін тауып, қайта-қайта орнына қоямыз.") : bad ? "Қалдық өсіп барады: мұнда әдіс жинақталмайды, өйткені диагональ басым емес." : how === "seidel" ? `Зейдель жаңа мәнді бірден қолданады${d === 2 ? ": нүкте көлденең де, тік те жүреді" : ""}.${isFinite(e1) && e > 1e-12 ? ` Қалдық ${fmt(e1 / e, 1)} есе азайды.` : ""}` : `Якоби барлық жаңа мәнді ескілерімен есептейді${d === 2 ? ": нүкте қиғаш секіреді" : ""}.${isFinite(e1) && e > 1e-12 ? ` Қалдық ${fmt(e1 / e, 1)} есе азайды.` : ""}`); }
    const C = ["main", "two", "three", "four"];
    if (d === 2) {
      const all = [X, x0].concat(ITER.linear(A, b, x0, 3, true), ITER.linear(A, b, x0, 3, false)).filter((v) => hypot(v[0] - X[0], v[1] - X[1]) < 6 * (1 + hypot(X[0] - x0[0], X[1] - x0[1]))), P = ctx.plane({ equal: true, win: p.win || hull(all, .22), axes: ["x_1", "x_2"] });
      P.onDraw(() => {
        A.forEach((r, j) => { const { q, u, p: ln } = lineIn(P, ...r, b[j]); P.path(ln, { c: j ? "two" : "ink", w: 2.4 }); const e = edgeOf(P, q, u, j); P.tag("l" + j, { x: e[0], y: e[1], t: `${linTex(r, ["x_1", "x_2"])}=${asTex(b[j])}`, c: j ? "two" : "ink" }); });
        const W = Q.path, per = how === "seidel" ? 2 : 1, K = (i - 1 + part) * per, L = [W[0][0], W[0][1]];
        for (let j = 0; j < i * per; j++) { const t = clamp(K - j, 0, 1); if (t <= 0) break; L.push(mix(W[j][0], W[j + 1][0], t), mix(W[j][1], W[j + 1][1], t)); }
        if (i) P.path(L, { c: "main", w: 2.6 });
        for (let j = 0; j <= i; j++) if (j < i || part >= 1) { const q = Q[j]; P.dot(q[0], q[1], { c: "main", r: j === i ? 6 : 4 }); if (j < 3 || j === i) P.tag("p" + (j === i ? "i" : j), { x: q[0], y: q[1], t: `\\vec x^{(${j})}`, c: "main", gap: !i ? 14 : 8, p: j === i ? 3 : 0 }); }
        if (ctx.solved && ctx.show("root") > 0) P.dot(X[0], X[1], { c: "ok", r: 6.5 });
        if (!i) P.grip("x", { x: x0[0], y: x0[1], c: "main", aria: "Бастапқы жуықтау", text: `${fmt(x0[0], 2)}; ${fmt(x0[1], 2)}`, move: (x, y) => { x0 = [x, y]; run(); m.clear(); upd(); } });
      });
    } else {
      const ys = Q.flat().filter((v) => abs(v) < 60).concat(X), a = min(0, ...ys), z = max(0, ...ys), P = ctx.plane({ win: [-.5, max(4, Q.length - 1) + .9, a - .16 * (z - a), z + .16 * (z - a)], axes: ["k", null], lines: false });
      P.onDraw(() => { for (let j = 0; j < d; j++) { const L = [], c = C[j % 4]; for (let k = 0; k <= i; k++) L.push(k, k === i && k ? mix(Q[k - 1][j], Q[k][j], part) : Q[k][j]); if (ctx.solved && ctx.show("root") > 0) P.path([P.x0, X[j], P.x1, X[j]], { c, w: 1.4, dash: true, a: .7, free: true }); P.path(L, { c, w: 2.4 }); for (let k = 0; k <= i; k++) P.dot(k, L[2 * k + 1], { c, r: 4.2 }); P.tag("n" + j, { x: i, y: L[2 * i + 1], t: `x_{${j + 1}}`, c, at: "e", gap: 9, p: 3 }); } });
    }
    ctx.on("reveal", upd); ctx.describe(`${d} теңдеуден тұратын сызықтық жүйенің итерациялары. Әр итерацияда жаңа жуық шешім шығады.`); upd();
    return { measure: () => m.value, steps: st, choice: ch };
  };

  /** Квадратура: тіктөртбұрыш, трапеция, парабола (Симпсон). Қатенің ауданы көрінеді, n екі еселенгенде неше есе азайғаны өлшенеді. */
  KINDS.iterate.quad = (p, ctx) => {
    const f = fn1(p.f, "x"), a = val(p.a), b = val(p.b), NM = { left: "Сол", right: "Оң", mid: "Орта нүкте", trap: "Трапеция", simpson: "Симпсон", lower: "Төменгі", upper: "Жоғарғы" }, rules = p.rules || [p.rule || "trap"];
    let rule = p.rule || rules[0], n = p.n || 4;
    const evenOnly = () => rule === "simpson", list = [...new Set([1, 2, 4, 8, 16, 32, 64, 128].map((k) => k).concat(n))].sort((x, y) => x - y);
    const w = (b - a), P = ctx.plane({ win: p.win || (() => { const q = frameOf(f, a - .12 * w, b + .12 * w, .12); return q; })() });
    if (rules.length > 1) ctx.choice("Ереже", rules.map((r) => [r, NM[r]]), rule, (v) => { rule = v; m.clear(); fix(); upd(); });
    const sl = ctx.slider({ label: "Бөлік саны $n$", list, value: n, show: (v) => String(v), on: (v) => { n = v; fix(); upd(); } }), m = meter(ctx, { label: rule === "simpson" ? "Симпсон қосындысы" : "Қосынды", nd: 6, trail: true, exact: p.ex || null }), fc = facts(ctx);
    const fix = () => { if (evenOnly() && n % 2) { n = n === 1 ? 2 : n + 1; sl.set(n); } };
    fix();
    function upd() {
      const Q = (k) => quad(f, a, b, k, rule), s = Q(n), r = (Q(n) - Q(2 * n)) / (Q(2 * n) - Q(4 * n)); m.set(s, n);
      fc.set("h", "$h=\\frac{b-a}{n}$", fmt(w / n, 5)); fc.set("e", "Қатесі", ctx.solved && p.ex ? (() => { const e = abs(s - p.ex.v); return e < 1e-4 && e > 1e-15 ? sci(e) : fmt(e, 5); })() : null); fc.set("r", "$n$ екі еселенсе, қате", isFinite(r) && abs(r) < 1e3 && abs(Q(2 * n) - Q(4 * n)) > 1e-13 ? `${fmt(abs(r), 1)} есе кемиді` : null);
      ctx.note({ left: "Әр тіктөртбұрыштың биіктігі - сол ұшындағы мән.", right: "Әр тіктөртбұрыштың биіктігі - оң ұшындағы мән.", mid: "Биіктігі ортасындағы мәнге тең: артығы мен кемі бірін-бірі жояды.", trap: "Көрші нүктелер кесіндімен қосылады. Кесінді мен қисықтың арасындағы саңылау - қатенің ауданы.", simpson: "Әр екі бөліктегі үш нүкте арқылы парабола жүргізіледі: қисықтан айыру қиын.", lower: "Әр бөлікте ең кіші мән алынады: қосынды ауданнан аспайды.", upper: "Әр бөлікте ең үлкен мән алынады: қосынды ауданнан кем болмайды." }[rule]);
    }
    P.onDraw(() => {
      const h2 = w / n, bar = h2 * P.ux, top = [], line = bar > 5 ? .9 : bar > 2.5 ? .35 : 0, eps = (x) => { const v = f(x); return isFinite(v) ? v : f(x + 1e-9 * w) || 0; };
      const wedge = (poly, base) => { if (n <= 64) P.fill(poly.concat(base), { c: "bad", a: .5 }); };
      if (rule === "simpson") for (let i = 0; i + 1 < n; i += 2) { const x0 = a + i * h2, pts = [[x0, eps(x0)], [x0 + h2, eps(x0 + h2)], [x0 + 2 * h2, eps(x0 + 2 * h2)]], L = []; for (let j = 0; j <= 16; j++) { const x = x0 + 2 * h2 * j / 16; L.push(x, lagrange(pts, x)); } P.fill([x0, 0, ...L, x0 + 2 * h2, 0], { c: i / 2 % 2 ? "two" : "main", a: .2 }); P.path(L, { c: i / 2 % 2 ? "two" : "main", w: 2.4 }); if (n <= 64) { const C = []; for (let j = 16; j >= 0; j--) { const x = x0 + 2 * h2 * j / 16; C.push(x, eps(x)); } wedge(L, C); } top.push(...pts); }
      else for (let i = 0; i < n; i++) {
        const x0 = a + i * h2, x1 = x0 + h2, y = rule === "trap" ? null : rule === "left" ? eps(x0) : rule === "right" ? eps(x1) : rule === "mid" ? eps((x0 + x1) / 2) : ext(eps, x0, x1)[rule === "upper" ? 1 : 0], q = y == null ? [x0, 0, x0, eps(x0), x1, eps(x1), x1, 0] : [x0, 0, x0, y, x1, y, x1, 0];
        P.fill(q, { c: "main", a: .2 }); if (line) P.path(q, { c: "main", w: 1.2, a: line, free: true });
        if (bar > 6) { const C = []; for (let j = 12; j >= 0; j--) { const x = x0 + h2 * j / 12; C.push(x, eps(x)); } wedge(q.slice(2, 6), C); }
        if (rule === "trap") { top.push([x0, eps(x0)]); if (i === n - 1) top.push([x1, eps(x1)]); } else if (rule !== "lower" && rule !== "upper") { const x = rule === "left" ? x0 : rule === "right" ? x1 : (x0 + x1) / 2; top.push([x, eps(x)]); }
      }
      P.path(P.graph(f, max(P.x0, a - .5 * w), min(P.x1, b + .5 * w)), { c: "ink", w: 2.6 });
      if (n <= 32) top.forEach((q) => P.dot(q[0], q[1], { c: "ink", r: 3.6 }));
      P.tag("a", { x: a, y: 0, t: "a", c: "ink", at: "s" }); P.tag("b", { x: b, y: 0, t: "b", c: "ink", at: "s" });
    });
    ctx.on("reveal", upd); ctx.describe(`Функция графигінің астындағы аудан ${n} бөлікке бөлініп, ${NM[rule].toLowerCase()} ережесімен есептеледі.`); upd();
    return { measure: () => m.value, set: (k) => { n = k; fix(); sl.set(n); upd(); ctx.redraw(); } };
  };

  /** y' = f(x, y): көлбеулер өрісінде Эйлер, Хойн, Рунге-Кутта қадамдары. */
  KINDS.iterate.ode = (p, ctx) => {
    const f = fn2(p.f, ["x", "y"]), Y = p.y ? fn1(p.y, "x") : null, x0 = val(p.x0), X1 = val(p.x1), NM = { euler: "Эйлер", heun: "Хойн", mid: "Орта нүкте", rk4: "Рунге-Кутта" }, rules = p.rules || [p.rule || "euler"];
    let y0 = val(p.y0), rule = p.rule || rules[0], n = p.n || 4, i = 0, part = 1, W;
    const run = () => { W = walkODE(f, x0, y0, X1, n, rule); }, TR = () => trueODE(f, x0, y0, X1, 800), tr0 = TR(); run();
    const all = tr0.concat(walkODE(f, x0, y0, X1, n, "euler"), W), P = ctx.plane({ win: p.win || hull(all.filter((q) => abs(q[1]) < 1e4), .16) }), sl = ctx.slider({ label: "Қадам саны $n$", list: [...new Set([1, 2, 4, 8, 16, 32, 64].concat(n))].sort((a, b) => a - b), value: n, show: String, on: (v) => { n = v; run(); i = min(i, n); st.n = n; st.go(n); i = n; part = 1; upd(); } });
    if (rules.length > 1) ctx.choice("Әдіс", rules.map((r) => [r, NM[r]]), rule, (v) => { rule = v; run(); m.clear(); upd(); });
    const st = stepper(ctx, { n, next: "Келесі қадам", first: "Бірінші қадам", on: (k, was) => { i = k; upd(); if (k > was) tween(ctx, rule === "euler" ? 700 : 1100, (t) => { part = t; }); else part = 1; } });
    const m = meter(ctx, { label: `$y(${tn(X1, 3)})$ жуық мәні`, nd: 5, trail: true, exact: p.ex || null }), fc = facts(ctx);
    function upd() {
      const e = W[min(i, W.length - 1)], E = (k) => { const w = walkODE(f, x0, y0, X1, k, rule); return w[w.length - 1][1]; }, r = (E(n) - E(2 * n)) / (E(2 * n) - E(4 * n)); if (i === n) m.set(e[1], n); else m.set(NaN);
      fc.set("h", "$h$", fmt((X1 - x0) / n, 5)); fc.set("p", `$(x_{${i}};y_{${i}})$`, `$(${tn(e[0], 3)};${tn(e[1], 4)})$`); fc.set("r", "$n$ екі еселенсе, қате", i === n && isFinite(r) && abs(E(2 * n) - E(4 * n)) > 1e-13 && abs(r) < 1e3 ? `${fmt(abs(r), 1)} есе кемиді` : null);
      ctx.note(!i ? "Қысқа сызықтар - әр нүктедегі көлбеу $y'=f(x,y)$. Жол соларға ілесіп жүреді." : rule === "euler" ? "Нүктедегі көлбеумен түзу жүреміз, келесі нүктеде көлбеуді қайта аламыз." : rule === "heun" ? "Екі көлбеудің ($k_1$ басында, $k_2$ соңында) орташасымен жүреміз." : rule === "mid" ? "Алдымен жарты қадам жасап, ортадағы көлбеуді ($k_2$) аламыз." : "Төрт көлбеуді өлшеп, $\\frac{k_1+2k_2+2k_3+k_4}{6}$ орташасымен жүреміз.");
    }
    let tr = tr0;
    P.onDraw(() => {
      const g = 34 * P.k, c = P.c, dx = g * .32; c.lineCap = "round"; c.lineWidth = 1.3 * P.k; c.strokeStyle = ctx.color("soft", .42 + .4 * ctx.lit("field")); c.beginPath();
      for (let px = g / 2; px < P.W; px += g) for (let py = g / 2; py < P.H; py += g) { const s = f(P.ix(px), P.iy(py)) * P.uy / P.ux; if (!isFinite(s)) continue; const u = dx / hypot(1, s); c.moveTo(px - u, py + u * s); c.lineTo(px + u, py - u * s); } c.stroke();
      const s = ctx.solved || (ctx.data.late || []).includes("true") && ctx.show("true") > .5 ? ctx.show("true") : 0;
      if (s > 0) { P.path(flat(tr), { c: "ok", w: 2.6, a: s }); const e = tr[floor(tr.length * .72)]; P.tag("t", { x: e[0], y: e[1], t: p.yt ? `y=${p.yt}` : "\\text{дәл шешім}", c: "ok", a: s }); }
      const L = []; for (let k = 0; k <= min(i, W.length - 1); k++) { const q = W[k]; if (k === i && k && part < 1) { const o = W[k - 1], t = rule === "euler" ? part : max(0, part * 2 - 1); L.push(mix(o[0], q[0], t), mix(o[1], q[1], t)); } else L.push(q[0], q[1]); }
      if (i) P.path(L, { c: "main", w: 2.8 }); for (let k = 0; k < min(i + (part >= 1 ? 1 : 0), W.length); k++) if (n <= 32) P.dot(W[k][0], W[k][1], { c: "main", r: n <= 16 ? 4.6 : 3 });
      if (i && rule !== "euler" && W.k[i - 1] && n <= 16) { const o = W[i - 1], h = (X1 - x0) / n, k = W.k[i - 1], at = rule === "heun" ? [[0, 0], [1, k[0]]] : rule === "mid" ? [[0, 0], [.5, k[0]]] : [[0, 0], [.5, k[0]], [.5, k[1]], [1, k[2]]], l = h * .3; at.forEach(([t, sl0], j) => { if (part * 2 * at.length < j) return; const x = o[0] + t * h, y = o[1] + t * h * sl0; P.arrow(x, y, x + l, y + l * k[j], { c: "two", w: 2.4 }); if (j) P.dot(x, y, { c: "two", r: 3 }); P.tag("k" + j, { x: x + l, y: y + l * k[j], t: `k_${j + 1}`, c: "two" }); }); }
      P.dot(x0, y0, { c: "ink", r: 5.5 }); if (!i) P.grip("y", { x: x0, y: y0, axis: "y", c: "main", aria: "Бастапқы мән", text: fmt(y0, 2), move: (_, y) => { y0 = y; run(); tr = TR(); m.clear(); m.exact({ v: NaN }); upd(); } });
    });
    ctx.on("reveal", upd); ctx.describe(`Көлбеулер өрісі және (${fmt(x0, 2)}; ${fmt(y0, 2)}) нүктесінен шыққан жуық шешім: ${n} қадам, ${NM[rule]} әдісі.`); if (Y) tr = range(121, (j) => { const x = x0 + (X1 - x0) * j / 120; return [x, Y(x)]; });
    upd();
    return { measure: () => m.value, steps: st, set: (k) => { n = k; run(); sl.set(k); st.n = k; st.go(k); i = k; upd(); } };
  };

  /** Интерполяция: түйіндерді сүйресе, көпмүше бірге иіледі; әр базис көпмүшесі өз түйінінде ғана нөл емес. */
  KINDS.iterate.interp = (p, ctx) => {
    const N0 = p.pts.map(pt2), f = p.f ? fn1(p.f, "x") : null;
    let N = N0.map((q) => q.slice()), x = p.x == null ? (N[0][0] + N[1][0]) / 2 : val(p.x), i = 0, own = false;
    const xs = N.map((q) => q[0]), w = max(...xs) - min(...xs), lo = min(...xs, x) - .16 * w, hi = max(...xs, x) + .16 * w, L = (t) => lagrange(N, t), ys = range(80, (j) => L(lo + (hi - lo) * j / 79)).concat(N.map((q) => q[1])), P = ctx.plane({ win: p.win || hull([[lo, min(...ys)], [hi, max(...ys)]], .1) });
    const st = stepper(ctx, { n: N.length, first: "Базиспен құра", next: "Келесі базис", show: (k) => (k ? `${k} / ${N.length}` : ""), on: (k) => { i = k; upd(); } }), m = meter(ctx, { label: `$P(${tn(x, 3)})$`, nd: 4, exact: p.ex || null }), fc = facts(ctx);
    const part = (t, k) => sum(N.slice(0, k).map((q, j) => q[1] * basis(N, j, t)));
    function upd() { m.set(L(x)); fc.set("x", "$x$", fmt(x, 3)); fc.set("e", "$|f(x)-P(x)|$", f && ctx.solved && !own ? fmt(abs(f(x) - L(x)), 5) : null); ctx.note(i ? `$y_{${i}}\\,\\ell_{${i}}(x)$ қосылды: $\\ell_{${i}}$ тек $x_{${i}}$ түйінінде бірге тең, қалған түйіндерде нөл.` : own ? "Бір түйінді жылжытсаң, бүкіл көпмүше өзгереді: барлық түйін бір формулаға кіреді." : "Көпмүше барлық түйіннен өтеді. Түйінді сүйреп, қисықтың қалай иілетінін көр."); }
    P.onDraw(() => {
      if (f && ctx.show("f") > 0) P.path(P.graph(f, P.x0, P.x1), { c: "two", w: 2.2, dash: true, a: ctx.show("f") });
      if (i) { for (let k = 0; k < i; k++) P.path(P.graph((t) => N[k][1] * basis(N, k, t), P.x0, P.x1), { c: "three", w: k === i - 1 ? 2.4 : 1.3, a: k === i - 1 ? .9 : .4, free: k !== i - 1 }); P.path(P.graph((t) => part(t, i), P.x0, P.x1), { c: "main", w: 3 }); if (i < N.length) P.path(P.graph(L, P.x0, P.x1), { c: "soft", w: 1.4, a: .5, dash: true, free: true }); }
      else P.path(P.graph(L, P.x0, P.x1), { c: "main", w: 3 });
      P.path([x, 0, x, L(x)], { c: "ink", w: 1.4, dash: true, free: true }); P.dot(x, L(x), { c: "ink", r: 5.5 }); P.tag("x", { x, y: L(x), t: `P(${tn(x, 3)})`, c: "ink" });
      N.forEach((q, j) => P.grip("n" + j, { x: q[0], y: q[1], axis: "y", c: "main", aria: `${j + 1}-түйін`, text: `x = ${fmt(q[0], 2)}, y = ${fmt(q[1], 2)}`, hint: j === 1, move: (_, y) => { q[1] = y; own = true; m.exact({ v: NaN }); home.hidden = false; upd(); } }));
    });
    const home = ctx.button("Есептің түйіндері", () => { N = N0.map((q) => q.slice()); own = false; home.hidden = true; if (p.ex) m.exact({ v: p.ex.v }); upd(); ctx.redraw(); }); home.hidden = true;
    ctx.on("reveal", upd); ctx.describe(`${N.length} түйіннен өтетін интерполяция көпмүшесі.`); upd();
    return { measure: () => m.value, steps: st };
  };

  /* =====================================================================
   *  6. bars: үлестірім, болжам тексеру, деректер, регрессия, кездейсоқ процестің траекториялары
   * ===================================================================== */
  const evTeX = (X, ev) => { const [a, b] = ev; return a == null ? `P(${X}\\le ${tn(b, 3)})` : b == null ? `P(${X}\\ge ${tn(a, 3)})` : near(a, b) ? `P(${X}=${tn(a, 3)})` : `P(${tn(a, 3)}\\le ${X}\\le ${tn(b, 3)})`; };
  /** Тәжірибе саны өскен сайын кадрдағы үлесі де өседі: басы көзге көрінеді, соңы тез. */
  const batch = (N, dt) => (N < 24 ? (dt ? 1 : 0) : min(4000, max(1, floor(N * .0016 * dt))));

  /** Үлестірім: оқиға бағандары (не астындағы аудан) таңдалады, тәжірибе жиілігі соған жақындайды. */
  KINDS.bars.dist = (p, ctx) => {
    const D = dist(p.D), X = p.X || "X", rnd = M.rng(p.seed || 11), own0 = p.ev ? p.ev.map((v) => (v == null ? null : val(v))) : null, set0 = p.set ? p.set.map(val) : null;
    const xs = D.xs || [], inEv = (x) => (set ? set.some((q) => near(q, x)) : ev ? (ev[0] == null || x >= ev[0] - 1e-9) && (ev[1] == null || x <= ev[1] + 1e-9) : false);
    let ev = own0 && own0.slice(), set = set0 && set0.slice(), N = 0, hit = 0, own = false;
    const cnt = new Map(), few = D.disc && xs.length <= 14, B = 36, bins = new Array(B).fill(0), drops = [];
    const gap = D.disc ? min(...xs.slice(1).map((x, i) => x - xs[i]), xs.length > 1 ? Infinity : 1) : 0, sd = D.sd || 1;
    let lo = D.disc ? xs[0] - gap * .8 : p.win ? p.win[0] : D.lo, hi = D.disc ? xs[xs.length - 1] + gap * .8 : p.win ? p.win[1] : D.hi;
    if (D.disc && xs.length > 30) { const keep = xs.filter((x) => abs(x - D.mean) < 4.5 * sd); lo = keep[0] - gap; hi = keep[keep.length - 1] + gap; }
    if (!D.disc && isFinite(D.a) && isFinite(D.b)) { const w = D.b - D.a; lo = D.a - .15 * w; hi = D.b + .15 * w; }
    if (!D.disc && isFinite(D.a) && !isFinite(D.b)) lo = D.a - .05 * (hi - D.a);
    const top = D.disc ? max(...D.p) : (() => { let m = 0; for (let i = 1; i < 300; i++) { const v = D.f(lo + (hi - lo) * i / 300); if (isFinite(v)) m = max(m, v); } return m; })(), bin = (hi - lo) / B;
    const P = ctx.plane({ win: [lo, hi, -.13 * top, top * 1.24], axes: [D.disc ? null : "x", null], lines: false, fixed: true, maxH: 400 }), q = pen(P), sp = spots(P);
    const m = meter(ctx, { label: ev || set ? `Тәжірибедегі жиілік` : "Барлық бағанның қосындысы", nd: ev || set ? 4 : 3, trail: !!(ev || set), exact: p.ex || null }), fc = facts(ctx);
    const prob = () => (D.disc ? sum(xs.map((x, i) => (inEv(x) ? D.p[i] : 0))) : ev ? (ev[1] == null ? 1 : D.F(ev[1])) - (ev[0] == null ? 0 : D.F(ev[0])) : 1);
    const one = () => { const x = D.draw(rnd); N++; if (inEv(x)) hit++; if (D.disc) { const k = xs.findIndex((v) => near(v, x)); cnt.set(k, (cnt.get(k) || 0) + 1); return x; } const i = floor((x - lo) / bin); if (i >= 0 && i < B) bins[i]++; return x; };
    const mark = () => { if (N && (N < 10 || N % max(1, round(N / 10)) === 0)) m.set(hit / N, N); };
    const run = runner(ctx, { label: "Тәжірибе жүргіз", tick: (dt, t) => { if (N < 24) { if (t - last > 130) { last = t; const x = one(); drops.push({ x, y: 1.3 * top, v: 0 }); mark(); upd(); } } else { const k = batch(N, dt); for (let i = 0; i < k; i++) { one(); mark(); } if (N < 1500 && drops.length < 40) drops.push({ x: D.draw(rnd), y: 1.3 * top, v: 0 }); m.set(ev || set ? hit / N : 1, null); upd(); } return N < 100000 || drops.length > 0; }, once: () => { for (let i = 0; i < 20000; i++) { one(); mark(); } m.set(hit / N, N); upd(); } });
    let last = -1e9;
    const again = () => { N = hit = 0; cnt.clear(); bins.fill(0); drops.length = 0; m.clear(); m.set(NaN); };
    const zero = ctx.button("Басынан", () => { run.reset(); last = -1e9; again(); upd(); }), home = ctx.button("Есептің оқиғасы", () => { ev = own0 && own0.slice(); set = set0 && set0.slice(); own = false; again(); if (p.ex) m.exact({ v: p.ex.v }); upd(); }); home.hidden = true;
    const moved = () => { own = true; home.hidden = false; again(); m.exact({ v: NaN }); upd(); };
    const flip = (x) => { set = set || xs.filter(inEv); ev = null; const i = set.findIndex((v) => near(v, x)); if (i >= 0) set.splice(i, 1); else set.push(x); moved(); };
    function upd() {
      const seeP = ctx.solved || own || !p.ex; zero.hidden = !N;
      fc.set("N", "Тәжірибе", N ? fmt(N, 0) : null); fc.set("p", D.disc ? "Боялған бағандар" : "Боялған аудан", (ev || set) && seeP ? fmt(prob(), 4) : null); fc.set("mu", "Орташасы $\\mu$", ctx.solved && p.mean !== 0 ? fmt(D.mean, 3) : null);
      if (!(ev || set)) m.set(D.disc ? sum(D.p) : 1);
      ctx.note(!N ? (ev || set ? `${set || own ? "Таңдалған оқиға" : `$${evTeX(X, ev)}$`} ${D.disc ? "- боялған бағандар. " + (few ? "Бағанды түртіп, оқиғаны өзгертуге болады." : "") : "- қисық астындағы боялған аудан. Шекарасын сүйреуге болады."}` : D.disc ? "Әр бағанның биіктігі - ықтималдық, бәрінің қосындысы бірге тең." : "Қисықтың астындағы толық аудан бірге тең.") : N < 400 ? "Жиілік әзірге секіріп тұр. Тәжірибе санын көбейте бер." : `${fmt(N, 0)} тәжірибеден кейін ${D.disc ? "жиілік белгілері бағандардың төбесіне" : "баспалдақ қисыққа"} жақындады.`);
    }
    ctx.on("reveal", upd);
    const mdl = () => (ctx.data.late && ctx.data.late.includes("model") ? ctx.show("model") : 1);
    P.onDraw(() => {
      const A = mdl(), base = P.Y(0), k = P.k, evA = .3 + .35 * ctx.lit("event");
      if (D.disc) {
        const w = min(gap * P.ux * .74, 74 * k), fs = P.phone ? 12.5 : 14; let edge = -1e9;
        q.line([[0, base], [P.W, base]], { c: "soft", w: 1.4, free: true });
        xs.forEach((x) => { const X0 = P.X(x), s = fmt(x, 3); P.c.font = `600 ${fs * k}px ${FONT}`; const h2 = P.c.measureText(s).width / 2; if (X0 - h2 < edge + 8 * k || X0 < h2 || X0 > P.W - h2) return; edge = X0 + h2; q.text(X0, base + 15 * k, s, { fs, c: inEv(x) ? "main" : "ink", b: inEv(x) ? 750 : 600, halo: false }); });
        xs.forEach((x, i) => {
          const X0 = P.X(x), hh = base - P.Y(D.p[i]), on = inEv(x), fr = N ? (cnt.get(i) || 0) / N : 0; if (X0 < -w || X0 > P.W + w) return;
          if (A > 0 && hh > .3) q.rect(X0 - w / 2, base - hh, w, hh, { r: min(5, w / 4), top: true, fill: on ? "main" : "two", fa: (on ? .86 : .34) * A });
          if (A < 1 && fr) q.rect(X0 - w / 2, P.Y(fr), w, base - P.Y(fr), { r: min(5, w / 4), top: true, fill: on ? "main" : "two", fa: (on ? .86 : .4) * (1 - A) });
          if (N && A > 0) { const y = P.Y(fr); q.line([[X0 - w / 2 - 3 * k, y], [X0 + w / 2 + 3 * k, y]], { c: "bg", w: 6, free: true }); q.line([[X0 - w / 2 - 3 * k, y], [X0 + w / 2 + 3 * k, y]], { c: "ink", w: 2.8, free: true }); }
          if (few && A > .5 && (p.lab || ctx.solved || p.D.d === "table") && w > 26) q.text(X0, base - max(hh, N ? base - P.Y(fr) : 0) - 13 * k, p.lab ? asLine(p.lab[i]) : fmt(D.p[i], 3), { fs: P.phone ? 12.5 : 14, c: "ink", b: 700 });
          if (few) sp.set("b" + i, { at: () => [x, D.p[i] / 2], w: max(24, min(w, 90)), aria: `${X} = ${fmt(x, 3)}${ctx.solved || p.D.d === "table" ? ", ықтималдығы " + fmt(D.p[i], 4) : ""}`, on, tap: () => flip(x) });
        });
      } else {
        const g = P.graph(D.f, max(lo, D.a), min(hi, D.b)), a = ev ? (ev[0] == null ? max(lo, D.a) : ev[0]) : lo, b = ev ? (ev[1] == null ? min(hi, D.b) : ev[1]) : hi;
        if (N) { const st = []; bins.forEach((c, i) => { const y = c / N / bin; st.push(lo + i * bin, y, lo + (i + 1) * bin, y); }); P.fill([lo, 0, ...st, hi, 0], { c: "two", a: .2 }); P.path(st, { c: "two", w: 1.6, free: true }); }
        if (A > 0) { g.forEach((l) => P.fill([l[0], 0, ...l, l[l.length - 2], 0], { c: "two", a: .1 * A })); if (ev && b > a) P.graph(D.f, max(a, lo), min(b, hi)).forEach((l) => P.fill([l[0], 0, ...l, l[l.length - 2], 0], { c: "main", a: evA * A })); P.path(g, { c: "ink", w: 2.8, a: A }); }
        if (ev) [[0, a, "Сол жақ шекара"], [1, b, "Оң жақ шекара"]].forEach(([j, x, aria]) => { if (ev[j] == null) return; P.path([x, 0, x, max(D.f(x), top * .06)], { c: "main", w: 2.2, free: true }); P.grip("e" + j, { x, y: 0, axis: "x", c: "main", aria, text: fmt(x, 2), step: (hi - lo) / 120, move: (v) => { v = clamp(v, max(lo, D.a), min(hi, D.b)); ev[j] = j ? max(v, ev[0] == null ? -Infinity : ev[0]) : min(v, ev[1] == null ? Infinity : ev[1]); moved(); } }); q.text(P.X(x), base + 26 * k, fmt(x, 2), { fs: 14, c: "main", b: 750 }); });
      }
      if (ctx.solved && p.mean !== 0 && ctx.show("mean") > 0) { const x = P.X(D.mean); q.area([[x, base + 2 * k], [x - 7 * k, base + 14 * k], [x + 7 * k, base + 14 * k]], { c: "ok", a: ctx.show("mean") }); }
      for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.v += .0016 * top; d.y -= d.v; const floor0 = D.disc ? 0 : 0; if (d.y <= floor0) { drops.splice(i, 1); continue; } if (d.x > lo && d.x < hi) q.disc(P.X(d.x), P.Y(d.y), 4 * k, { fill: inEv(d.x) ? "main" : "two", free: true }); }
    });
    ctx.describe(`${X} шамасының үлестірімі. ${D.disc ? xs.slice(0, 14).map((x, i) => `${fmt(x, 3)}: ${fmt(D.p[i], 4)}`).join("; ") : `Орташасы ${fmt(D.mean, 3)}, стандартты ауытқуы ${fmt(D.sd, 3)}`}.`);
    if (ev || set) m.set(NaN); upd();
    return { measure: () => m.value, run: (n) => { for (let i = 0; i < n; i++) { one(); mark(); } m.set(hit / N, N); upd(); ctx.redraw(); }, prob };
  };

  /** Тепе-теңдік: бағандар - жүк, математикалық күтім - иінтіректің тепе-тең тұратын тірегі. */
  KINDS.bars.balance = (p, ctx) => {
    const x = p.x.map(val), w = (p.p || p.x.map(() => 1)).map(val), W = sum(w), mu = sum(x.map((v, i) => v * w[i])) / W, lo = min(...x), hi = max(...x), s = hi - lo || 1, S = Math.sqrt(sum(x.map((v, i) => w[i] * (v - mu) ** 2)) / W) || s;
    let c = p.at == null ? (abs(mu - (lo + hi) / 2) > .12 * s ? (lo + hi) / 2 : lo + .22 * s) : val(p.at), tilt = 0;
    const dots = p.dots || !p.p, P = ctx.plane({ win: [lo - .16 * s, hi + .16 * s, 0, 1], grid: false, fixed: true, ratio: .42, minH: 230 }), q = pen(P), m = meter(ctx, { label: "Тіректің орны", nd: 2, exact: p.ex || null }), fc = facts(ctx);
    const torque = () => sum(x.map((v, i) => w[i] * (v - c))) / W;
    const aim = () => clamp(torque() / S * .16, -.13, .13);
    let mov = null;
    const settle = () => { if (ctx.still) { tilt = aim(); return; } if (!mov) mov = ctx.loop(() => { const d = aim() - tilt; tilt += d * .14; ctx.redraw(); if (abs(d) < 4e-4) { tilt = aim(); mov = null; return false; } return true; }); };
    function upd() {
      const t = torque(), L = sum(x.map((v, i) => (v < c ? w[i] * (c - v) : 0))), R = sum(x.map((v, i) => (v > c ? w[i] * (v - c) : 0))), on = abs(t) < 1e-9 * max(1, s); m.set(c);
      fc.set("l", "Сол жақ моменті", fmt(L, 3)); fc.set("r", "Оң жақ моменті", fmt(R, 3), on ? "is-ok" : "");
      ctx.note(on ? `Тепе-теңдік: екі жақтың моменті тең. Тіректің осы орны - ${p.p ? "математикалық күтім" : "арифметикалық орташа"}.` : `${t > 0 ? "Оң" : "Сол"} жағы ауыр. Тіректі сүйреп, тақтайды тепе-теңдікке келтір.`); settle();
    }
    const Y0 = () => P.H * .7, un = (px, py) => { const cx = P.X(c), a = tilt, dx = px - cx, dy = py - Y0(); return [cx + dx * cos(a) - dy * sin(a), Y0() + dx * sin(a) + dy * cos(a)]; };
    P.onDraw(() => {
      const k = P.k, C = P.c, y = Y0(), cx = P.X(c), hMax = y - 34 * k, pm = max(...w), gapx = min(...x.map((v, i) => min(...x.filter((_, j) => j !== i).map((u) => abs(u - v) || Infinity)))), bw = min(56 * k, isFinite(gapx) ? gapx * P.ux * .7 : 56 * k), stack = new Map();
      C.save(); C.translate(cx, y); C.rotate(tilt); C.translate(-cx, -y);
      x.forEach((v, i) => {
        const X = P.X(v), left = v < c; if (dots) { const n0 = stack.get(v) || 0, r = min(11 * k, max(5, (isFinite(gapx) ? gapx : 1) * P.ux * .42)); stack.set(v, n0 + 1); q.disc(X, y - 5 * k - r - n0 * 2 * (r + 1), r, { fill: left ? "two" : "main", free: true }); if (!n0) q.text(X, y + 17 * k, fmt(v, 2), { fs: 14, free: true }); return; }
        const hh = w[i] / pm * hMax * .86; q.rect(X - bw / 2, y - 4 * k - hh, bw, hh, { r: 5, top: true, fill: left ? "two" : "main", fa: .82 }); q.text(X, y - hh - 17 * k, p.lab ? asLine(p.lab[i]) : fmt(w[i], 3), { fs: P.phone ? 12.5 : 14, b: 700, free: true }); q.text(X, y + 17 * k, fmt(v, 2), { fs: 14.5, b: 650, free: true });
      });
      q.rect(P.X(P.x0) + 10 * k, y - 4 * k, P.W - 20 * k, 8 * k, { r: 4, fill: "ink", fa: .85 }); C.restore();
      q.area([[cx, y + 4 * k], [cx - 17 * k, y + 32 * k], [cx + 17 * k, y + 32 * k]], { c: abs(torque()) < 1e-9 * max(1, s) ? "ok" : "ink", a: 1 }); q.line([[cx - 40 * k, y + 33 * k], [cx + 40 * k, y + 33 * k]], { c: "soft", w: 2, free: true });
      P.grip("c", { x: c, y: P.iy(y + 22 * k), axis: "x", c: abs(torque()) < 1e-9 * max(1, s) ? "three" : "ink", aria: "Тірек", text: `${fmt(c, 2)}, ${torque() > 0 ? "оң жағы ауыр" : torque() < 0 ? "сол жағы ауыр" : "тепе-теңдік"}`, step: s / 100, move: (v) => { c = clamp(v, lo - .1 * s, hi + .1 * s); if (abs(c - mu) * P.ux < 4) c = mu; upd(); } });
    });
    ctx.describe(`Тақтайдағы жүктер: ${x.map((v, i) => `${fmt(v, 2)} орнында ${fmt(w[i], 3)}`).join(", ")}. Тіректі тепе-теңдік орнына апару керек.`); tilt = aim(); upd();
    return { measure: () => m.value, set: (v) => { c = v; upd(); ctx.redraw(); } };
  };

  /** Болжамды тексеру: статистиканың үлестірімі, сыни облыс, p-мән. Белгіні сүйреп, сыртындағы ауданды оқуға болады. */
  KINDS.bars.test = (p, ctx) => {
    const D = dist(p.D), al = val(p.alpha || .05), side = p.side || "two", s0 = val(p.stat), nm = p.X || (p.D.d === "t" ? "t" : p.D.d === "chi2" ? "\\chi^2" : p.D.d === "F" ? "F" : "z"), sym = p.D.d === "normal" || p.D.d === "t";
    const cr = side === "two" ? [quant(D, al / 2), quant(D, 1 - al / 2)] : side === "left" ? [quant(D, al), null] : [null, quant(D, 1 - al)];
    let s = sym ? (side === "left" ? -1 : 1) * D.sd : D.mean;
    const lo = sym ? min(D.lo, s0 - .6) : 0, hi = max(D.hi, s0 * 1.08 + .3), tail = (v) => (side === "two" ? 2 * min(D.F(v), 1 - D.F(v)) : side === "left" ? D.F(v) : 1 - D.F(v));
    let top = 0; for (let i = 1; i < 200; i++) { const v = D.f(lo + (hi - lo) * i / 200); if (isFinite(v)) top = max(top, v); }
    const P = ctx.plane({ win: p.win || [lo - (sym ? 0 : .04 * hi), hi, -.16 * top, top * 1.2], axes: [nm, null], lines: false, fixed: true, maxH: 380 }), q = pen(P), m = meter(ctx, { label: side === "two" ? "Екі шеткі аудан" : "Шеткі аудан", nd: 4, exact: p.ex || null }), fc = facts(ctx), open = () => ctx.show("region") > .5 && (ctx.solved || (ctx.data.late || []).includes("region"));
    const beyond = (v, w) => { const L = []; if (side !== "right") { const b = side === "two" ? min(v, 2 * D.mean - v) : v; L.push([lo, sym || side === "left" ? b : w && cr[0] != null ? cr[0] : quant(D, min(1, D.F(v), 1 - D.F(v)))]); } if (side !== "left") { const a = side === "two" ? (sym ? max(v, 2 * D.mean - v) : quant(D, 1 - min(D.F(v), 1 - D.F(v)))) : v; L.push([a, hi]); } return L; };
    const go = () => { if (open() && !ctx._jump) { ctx._jump = true; const from = s; tween(ctx, 900, (t) => { s = mix(from, s0, t); upd(); }); } };
    function upd() {
      const pv = tail(s), at = abs(s - s0) < 1e-6; m.set(pv); if (p.ex) m.exact({ v: at ? p.ex.v : NaN });
      const inR = (cr[0] != null && s0 <= cr[0]) || (cr[1] != null && s0 >= cr[1]);
      fc.set("s", `$${nm}$`, fmt(s, 3)); fc.set("c", `$${nm}_{\\text{кр}}$`, open() ? (side === "two" ? (sym ? "±" + fmt(cr[1], 3) : `${fmt(cr[0], 3)}; ${fmt(cr[1], 3)}`) : fmt(cr[0] == null ? cr[1] : cr[0], 3)) : null); fc.set("a", "$\\alpha$", fmt(al, 3));
      ctx.note(!open() ? "Белгіні сүйре: сыртындағы боялған аудан - осыдан да шеткі мән кездесудің ықтималдығы." : `$${nm}=${tn(s0, 3)}$ ${inR ? "сыни облысқа түсті, p-мән $\\alpha$-дан кіші: $H_0$ қабылданбайды." : "сыни облысқа түспеді, p-мән $\\alpha$-дан үлкен: $H_0$-ді жоққа шығаруға негіз жоқ."}`);
    }
    P.onDraw(() => {
      const o = open() ? ctx.show("region") : 0, base = P.Y(0), k = P.k, area2 = (a, b, st) => { a = max(a, lo, D.a); b = min(b, hi); if (b > a) P.graph(D.f, a, b).forEach((l) => P.fill([l[0], 0, ...l, l[l.length - 2], 0], st)); };
      if (o) { [[lo, cr[0]], [cr[1], hi]].forEach(([a, b], j) => { if (a == null || b == null) return; area2(a, b, { c: "bad", a: .3 * o }); const c = j ? a : b; P.path([c, 0, c, top * .62], { c: "bad", w: 2, dash: true, a: o }); P.tag("c" + j, { x: c, y: top * .62, t: `${tn(c, 3)}`, c: "bad", at: j ? "ne" : "nw", a: o }); q.line([[P.X(max(a, lo)), base + 3 * k], [P.X(min(b, hi)), base + 3 * k]], { c: "bad", w: 5, a: .8 * o, free: true }); }); }
      beyond(s).forEach(([a, b]) => area2(a, b, { c: "main", a: .42 }));
      P.path(P.graph(D.f, max(lo, D.a), hi), { c: "ink", w: 2.8 }); P.path([s, 0, s, max(D.f(s), top * .12)], { c: "main", w: 2.6 });
      if (side === "two" && sym) P.path([2 * D.mean - s, 0, 2 * D.mean - s, max(D.f(s), top * .12)], { c: "main", w: 1.6, dash: true });
      P.tag("s", { x: s, y: max(D.f(s), top * .12), t: o ? `${nm}=${tn(s, 2)}` : nm, c: "main", at: "ne", p: 3 }); if (o) P.tag("h", { px: P.W / 2, py: P.H * .1, t: "\\text{сыни облыс боялған}", c: "bad", a: 0 });
      P.grip("s", { x: s, y: 0, axis: "x", c: "main", aria: "Статистиканың мәні", text: `${fmt(s, 2)}, сыртындағы аудан ${fmt(tail(s), 3)}`, step: (hi - lo) / 150, move: (v) => { s = clamp(v, max(lo, D.a === 0 ? 0 : lo), hi); if (open() && abs(s - s0) * P.ux < 5) s = s0; upd(); } });
    });
    ctx.on("reveal", () => { go(); upd(); }); ctx.on("see", () => { go(); upd(); });
    ctx.describe(`Нөлдік болжам дұрыс болғандағы статистиканың үлестірімі. Маңыздылық деңгейі ${fmt(al, 3)}, ${side === "two" ? "екіжақты" : side === "left" ? "солжақты" : "оңжақты"} тексеру.`); upd(); setTimeout(() => { if (!ctx.dead) { go(); upd(); } });
    return { measure: () => m.value, set: (v) => { s = v; upd(); ctx.redraw(); } };
  };

  /** Дерек нүктелерін бағаналап қою: [[x, қатардағы нөмірі], …]. */
  function stack(l, wide) { const s = l.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]), top = [], out = []; s.forEach(([v, i]) => { let k = 0; while (top[k] != null && v - top[k] < wide) k++; top[k] = v; out[i] = k; }); return out; }

  /** Қорап диаграммасы: дерек реттеледі, екіге, төртке бөлінеді; нүктені сүйресе, медиана мен орташаның айырмасы көрінеді. */
  KINDS.bars.box = (p, ctx) => {
    const D0 = p.x.map(val); let X = D0.slice(), i = 0, sel = X.indexOf(max(...X)), own = false;
    const lo = min(...X), hi = max(...X), w = hi - lo || 1, tall = max(...stack(D0, w * 1.32 * (ctx.phone ? 15.4 / 330 : 17.6 / 720))) + 1, P = ctx.plane({ win: p.win || [lo - .12 * w, hi + .2 * w, 0, 1], axes: ["", null], lines: false, grid: true, fixed: true, ratio: .2, minH: 178 + tall * 18 }), q = pen(P), sp = spots(P);
    const what = p.q || "med", NMQ = { med: "Медиана", q1: "$Q_1$", q3: "$Q_3$", iqr: "$IQR=Q_3-Q_1$", mean: "Орташа" }, get = (f) => (what === "mean" ? mean(X) : f[what]), m = meter(ctx, { label: NMQ[what], nd: 2, exact: p.ex || null }), fc = facts(ctx);
    const st = stepper(ctx, { n: 4, first: "Ортасын тап", next: "Келесі қадам", on: (k) => { i = k; upd(); } });
    const home = ctx.button("Есептің дерегі", () => { X = D0.slice(); own = false; home.hidden = true; if (p.ex) m.exact({ v: p.ex.v }); upd(); }); home.hidden = true;
    function upd() {
      const f = five(X), n = X.length, h2 = n >> 1; m.set(i >= (what === "med" ? 1 : what === "mean" ? 0 : 2) || own || ctx.solved ? get(f) : NaN);
      fc.set("m", "Медиана", what !== "med" && i > 0 ? fmt(f.med, 3) : null); fc.set("a", "Орташа", what !== "mean" && (own || i > 3) ? fmt(mean(X), 3) : null); fc.set("q", "$Q_1$, $Q_3$", i > 1 ? `${fmt(f.q1, 3)}; ${fmt(f.q3, 3)}` : null); fc.set("i", "$IQR$", i > 1 && what !== "iqr" ? fmt(f.iqr, 3) : null); fc.set("o", "Шеттен тыс мән", i > 2 ? (f.out.length ? f.out.map((v) => fmt(v, 2)).join("; ") : "жоқ") : null);
      ctx.note([own ? "Белгіленген нүктені сүйре: медиана көршісімен ғана ауысады, ал орташа әр қозғалысқа ілеседі." : `${n} мән өсу ретімен тұр. Нүктені түртіп, сүйреуге болады.`, n % 2 ? `Ортадағы мән - ${(n + 1) / 2}-мән, екі жағында ${h2} мәннен.` : `Ортасында екі мән: ${n / 2}- және ${n / 2 + 1}-мән, медиана - олардың орташасы.`, `$Q_1$ - төменгі ${h2} мәннің медианасы, $Q_3$ - жоғарғы ${h2} мәннің медианасы.`, `Мұртшалар $Q_1-1{,}5\\,IQR$ пен $Q_3+1{,}5\\,IQR$ шегінен шықпайтын соңғы мәндерге жетеді.`, "Қорапта деректің ортаңғы жартысы жатыр. Нүктені сүйреп, қораптың қалай өзгеретінін көр."][i]);
    }
    P.onDraw(() => {
      const f = five(X), k = P.k, axis = P.H - 26 * k, r = P.phone ? 7 : 8, yb = axis - 74 * k, bh = 44 * k, wide = 2.2 * r * k / P.ux, S = stack(X, wide), base = yb - bh / 2 - 26 * k, py = (j) => base - S[j] * 2.15 * r * k;
      q.line([[0, axis - 26 * k], [P.W, axis - 26 * k]], { c: "line", w: 1, free: true });
      if (i > 0) { const x = P.X(f.med); q.line([[x, yb + bh / 2], [x, base - (max(...S) + 1.4) * 2.15 * r * k]], { c: "main", w: 1.6, dash: true, a: .7, free: true }); }
      if (i > 1) { q.rect(P.X(f.q1), yb - bh / 2, P.X(f.q3) - P.X(f.q1), bh, { r: 6, fill: "two", fa: .2, c: "two", w: 2.4 }); [f.q1, f.q3].forEach((v) => q.line([[P.X(v), yb - bh / 2], [P.X(v), base]], { c: "two", w: 1.3, dash: true, a: .6, free: true })); }
      if (i > 0) q.line([[P.X(f.med), yb - bh / 2], [P.X(f.med), yb + bh / 2]], { c: "main", w: 4 });
      if (i > 2) { [[f.q1, f.lo], [f.q3, f.hi]].forEach(([a, b]) => { q.line([[P.X(a), yb], [P.X(b), yb]], { c: "two", w: 2.2 }); q.line([[P.X(b), yb - 9 * k], [P.X(b), yb + 9 * k]], { c: "two", w: 2.4 }); }); f.out.forEach((v) => q.disc(P.X(v), yb, 5 * k, { fill: "bg", c: "bad", w: 2.2 })); }
      if (i > 0) P.tag("m", { px: P.X(f.med), py: yb + bh / 2, t: "\\text{медиана}", c: "main", at: "s", gap: 3 }); if (i > 1) { P.tag("q1", { px: P.X(f.q1), py: yb + bh / 2, t: "Q_1", c: "two", at: "sw", gap: 3 }); P.tag("q3", { px: P.X(f.q3), py: yb + bh / 2, t: "Q_3", c: "two", at: "se", gap: 3 }); }
      if (own || i > 3) { const x = P.X(mean(X)); q.area([[x, axis - 26 * k], [x - 7 * k, axis - 13 * k], [x + 7 * k, axis - 13 * k]], { c: "ink", a: .9 }); P.tag("mean", { px: x, py: axis - 20 * k, t: "\\text{орташа}", c: "ink", at: "e", gap: 9 }); }
      const order = X.map((v, j) => [v, j]).sort((a, b) => a[0] - b[0]), rank = []; order.forEach(([, j], a) => { rank[j] = a; }); const h2 = X.length >> 1;
      X.forEach((v, j) => { const side = rank[j] < h2 ? 0 : rank[j] >= X.length - h2 ? 1 : 2, out = f.out.includes(v) && i > 2; q.disc(P.X(v), py(j), r * k, { fill: i === 0 ? "ink" : side === 2 ? "main" : "two", fa: i === 0 ? .7 : side === 0 ? .85 : side === 1 ? .45 : 1, c: j === sel ? "main" : out ? "bad" : "bg", w: j === sel ? 2.6 : out ? 2.6 : 1.5 }); if (j !== sel) sp.set("d" + j, { at: () => [X[j], P.iy(py(j))], aria: `Мән ${fmt(v, 2)}`, w: 28, off: false, tap: () => { sel = j; upd(); } }); else sp.set("d" + j, { at: () => [X[j], 0], off: true, aria: "" }); });
      P.grip("d", { x: X[sel], y: P.iy(py(sel)), axis: "x", c: "main", aria: "Таңдалған мән", text: fmt(X[sel], 2), step: w / 100, move: (v) => { const g = p.step || niceStep(w, 40); X[sel] = clamp(round(v / g) * g, P.x0 + .03 * w, P.x1 - .03 * w); own = true; home.hidden = false; m.exact({ v: NaN }); upd(); } });
    });
    ctx.on("reveal", upd); ctx.describe(`Деректер: ${D0.slice().sort((a, b) => a - b).map((v) => fmt(v, 2)).join("; ")}.`); upd();
    return { measure: () => m.value, steps: st };
  };

  /** Гистограмма: топ ені өзгерсе, пішіні де өзгереді; орташа, медиана белгіленеді. */
  KINDS.bars.hist = (p, ctx) => {
    const X = p.x ? p.x.map(val) : null, G = p.bins ? p.bins.map((b) => b.map(val)) : null, lo0 = G ? G[0][0] : min(...X), hi0 = G ? G[G.length - 1][1] : max(...X), W = hi0 - lo0 || 1, base = niceStep(W, 8), hs = [base / 2, base, base * 2, base * 4].filter((h) => W / h >= 1.5 && W / h < 40);
    let h = p.h ? val(p.h) : base; if (!hs.includes(h)) hs.push(h); hs.sort((a, b) => a - b);
    const groups = () => { if (G) return G; const a = floor(lo0 / h + 1e-9) * h, n = floor((hi0 - a) / h + 1e-9) + 1; return range(n, (i) => [a + i * h, a + (i + 1) * h, X.filter((x) => x >= a + i * h - 1e-9 && x < a + (i + 1) * h - 1e-9).length]); };
    const tot = G ? sum(G.map((g) => g[2])) : X.length, mu = G ? sum(G.map((g) => (g[0] + g[1]) / 2 * g[2])) / tot : mean(X), sd = G ? sqrt(sum(G.map((g) => ((g[0] + g[1]) / 2 - mu) ** 2 * g[2])) / tot) : sqrt(vari(X)), what = p.q || "mean";
    const need = (g) => max(...g.map((q) => q[2] / (q[1] - q[0]) * (G ? 1 : 1))), T = () => need(groups()), P = ctx.plane({ win: [lo0 - .08 * W, hi0 + .12 * W, 0, 1], axes: [p.X || "x", null], lines: false, fixed: true, maxH: 380 }), q = pen(P);
    const fitY = () => { const t = T(); P.home = [lo0 - .08 * W, hi0 + .12 * W, -.13 * t, 1.18 * t]; P.win = P.home.slice(); }; fitY(); ctx.on("resize", fitY);
    if (!G && hs.length > 1) ctx.slider({ label: "Топ ені", list: hs, value: h, show: (v) => fmt(v, 3), on: (v) => { h = v; fitY(); upd(); } });
    const m = meter(ctx, { label: { mean: "Орташа", med: "Медиана", s: "Стандартты ауытқу" }[what], nd: 3, exact: p.ex || null }), fc = facts(ctx);
    function upd() { const g = groups(), top = g.reduce((a, b) => (b[2] / (b[1] - b[0]) > a[2] / (a[1] - a[0]) ? b : a)); m.set(what === "mean" ? mu : what === "med" ? median(X) : sd); fc.set("n", "$n$", String(tot)); fc.set("t", "Ең биік топ", `[${fmt(top[0], 2)}; ${fmt(top[1], 2)}), ${top[2]}`); ctx.note(G ? "Топтың ішіндегі мәндер белгісіз, сондықтан әр топ ортасындағы нүктемен алмастырылады." : "Баған биіктігі - топқа түскен мәндердің саны. Топ енін өзгертіп, пішіні қалай құбылатынын көр."); }
    P.onDraw(() => {
      const g = groups(), b0 = P.Y(0), k = P.k; g.forEach(([a, b, c]) => { const x = P.X(a) + 1, w = P.X(b) - P.X(a) - 2, y = P.Y(c / (b - a)); if (c) q.rect(x, y, w, b0 - y, { r: min(5, w / 4), top: true, fill: "two", fa: .55 }); if (c && w > 18 * k) q.text(x + w / 2, y - 11 * k, String(c), { fs: 14, b: 700 }); if (G) q.disc(P.X((a + b) / 2), b0, 3.5 * k, { fill: "main" }); });
      const mk = (x, t, c, at) => { P.path([x, 0, x, P.y1 * .92], { c, w: 2.2, dash: true, free: true }); P.tag(t, { x, y: P.y1 * .92, t, c, at }); }; if (ctx.solved || what === "mean") mk(mu, "\\bar x", "main", "ne"); if (X && (ctx.solved || what === "med")) mk(median(X), "\\text{медиана}", "ink", "nw");
      if (ctx.solved && what === "s") P.arrow(mu, P.y1 * .5, mu + sd, P.y1 * .5, { c: "ok", w: 2.4 }), P.tag("s", { x: mu + sd, y: P.y1 * .5, t: "s", c: "ok" });
    });
    ctx.on("reveal", upd); ctx.describe(`Гистограмма, ${tot} мән. Топтары: ${groups().map((g) => `[${fmt(g[0], 2)}; ${fmt(g[1], 2)}): ${g[2]}`).join(", ")}.`); upd();
    return { measure: () => m.value };
  };

  /** Регрессия: түзуді екі тұтқасынан ұстап, шаршылар ауданының қосындысын кішірейтеді; сосын нүктелерді сүйреп, ең кіші квадраттар түзуінің ілесуін көреді. */
  KINDS.bars.scatter = (p, ctx) => {
    const D0 = p.pts.map(pt2), xs = D0.map((q) => q[0]), ys = D0.map((q) => q[1]), x0 = min(...xs), x1 = max(...xs), w = x1 - x0 || 1, my = mean(ys), wy = max(...ys) - min(...ys) || 1;
    let D = D0.map((q) => q.slice()), mode = "line", L = [my, my], own = false;
    const R0 = regress(D0), gx = [x0 - .04 * w, x1 + .04 * w], pad = (a, b, z) => (0 < a && a < (b - a) * .7 ? [0, b] : [a, b]), [wx0, wx1] = pad(x0, x1), [wy0, wy1] = pad(min(...ys), max(...ys)), P = ctx.plane({ win: p.win || hull([[wx0, wy0], [wx1, wy1]], .15, false), axes: [p.X || "x", p.Y || "y"] }), q = pen(P);
    const cur = () => { const b = (L[1] - L[0]) / (gx[1] - gx[0]); return [L[0] - b * gx[0], b]; }, best = () => regress(D), isBest = () => { const [a, b] = cur(), r = best(); return sse(D, a, b) <= r.sse * 1.004 + 1e-9 * wy * wy; };
    const m = meter(ctx, { label: "Түзудің көлбеуі $b$", nd: 3, exact: p.ex || null }), m2 = meter(ctx, { label: "Шаршылардың ауданы, $\\textstyle\\sum e_i^2$", nd: 3 }), fc = facts(ctx);
    const ch = ctx.choice("Не сүйреледі", [["line", "Түзуді сүйре"], ["pts", "Нүктені сүйре"]], "line", (v) => { mode = v; upd(); }), snap = ctx.button("Ең жақсы түзу", () => { const f = L.slice(), r = best(), to = gx.map((x) => r.a + r.b * x); tween(ctx, 900, (t) => { L = [mix(f[0], to[0], t), mix(f[1], to[1], t)]; upd(); }); });
    gate(ctx, "line", [ch.el, snap]);
    const linTx = (a, b, d) => `\\hat y=${tn(a, d == null ? 3 : d)}${b < 0 ? "-" : "+"}${tn(abs(b), d == null ? 3 : d)}\\,x`;
    function upd() {
      if (mode === "pts") { const r = best(); L = gx.map((x) => r.a + r.b * x); }
      const [a, b] = cur(), s = sse(D, a, b), r = best(); m.set(b); m2.set(s); fc.set("l", "Түзуің", `$${linTx(a, b)}$`); fc.set("r", "Корреляция $r$", ctx.solved || mode === "pts" ? fmt(r.r, 3) : null); fc.set("sse", "Ең аз мүмкін ауданы", ctx.solved && !isBest() ? fmt(r.sse, 3) : null);
      ctx.note(mode === "pts" ? "Нүктені сүйресең, түзу бірден қайта есептеледі. Шеткі нүкте түзуді қаттырақ тартады." : isBest() ? "Бұдан аз болмайды: шаршылар ауданының қосындысы ең кіші, түзу $(\\bar x;\\bar y)$ нүктесінен өтті." : "Түзудің екі тұтқасын сүйреп, шаршылардың жалпы ауданын барынша кішірейт.");
    }
    P.onDraw(() => {
      const [a, b] = cur(), sq = 1 - .55 * (D.length > 14 ? 1 : 0);
      D.forEach(([x, y]) => { const h2 = a + b * x, X0 = P.X(x), Y0 = P.Y(y), Y1 = P.Y(h2), s = abs(Y1 - Y0), dir = (b >= 0) === (y >= h2) ? -1 : 1; if (s > 1) { q.rect(dir < 0 ? X0 - s : X0, min(Y0, Y1), s, s, { fill: "main", fa: .13 * sq, c: "main", w: 1, a: .55 }); } P.path([x, y, x, h2], { c: "main", w: 2, free: true }); });
      const dd = 3 * (P.x1 - P.x0), c0 = (P.x0 + P.x1) / 2; P.path([c0 - dd, a + b * (c0 - dd), c0 + dd, a + b * (c0 + dd)], { c: isBest() ? "ok" : "ink", w: 2.8 });
      if (ctx.solved || isBest() || mode === "pts") { const r = best(); P.dot(r.mx, r.my, { c: "ok", r: 5.5, hole: true }); P.tag("m", { x: r.mx, y: r.my, t: "(\\bar x;\\bar y)", c: "ok" }); }
      D.forEach(([x, y], j) => { if (mode === "pts") P.grip("p" + j, { x, y, c: "two", aria: `${j + 1}-нүкте`, text: `${fmt(x, 2)}; ${fmt(y, 2)}`, hint: j === D.length - 1, move: (u, v) => { D[j] = [clamp(u, P.x0, P.x1), clamp(v, P.y0, P.y1)]; own = true; m.exact({ v: NaN }); back.hidden = false; upd(); } }); else P.dot(x, y, { c: "two", r: 6 }); });
      if (mode === "line") [0, 1].forEach((j) => P.grip("l" + j, { x: gx[j], y: L[j], axis: "y", c: "ink", aria: j ? "Түзудің оң ұшы" : "Түзудің сол ұшы", text: `${fmt(L[j], 2)}, шаршылар ауданы ${fmt(sse(D, ...cur()), 2)}`, step: wy / 60, hint: j === 1, move: (_, y) => { L[j] = clamp(y, P.y0 - wy, P.y1 + wy); const r = best(), to = gx.map((x) => r.a + r.b * x); if (abs(P.Y(L[0]) - P.Y(to[0])) < 3 && abs(P.Y(L[1]) - P.Y(to[1])) < 3) L = to; upd(); } }));
    });
    const back = ctx.button("Есептің нүктелері", () => { D = D0.map((z) => z.slice()); own = false; back.hidden = true; if (p.ex) m.exact({ v: p.ex.v }); upd(); }); back.hidden = true;
    ctx.on("reveal", upd); ctx.describe(`${D0.length} нүкте: ${D0.map((z) => `(${fmt(z[0], 2)}; ${fmt(z[1], 2)})`).join(", ")}. Түзуден нүктелерге дейінгі тік ауытқулардың квадраттары шаршымен көрсетілген.`); upd();
    return { measure: () => m.value, best: () => R0, set: (a, b) => { L = gx.map((x) => a + b * x); upd(); ctx.redraw(); } };
  };

  /** Сенімділік интервалы: қайта-қайта таңдама алып, интервалдардың қаншасы шын орташаны қамтитынын санау. */
  KINDS.bars.ci = (p, ctx) => {
    const mu = val(p.mu), s = val(p.s), n = p.n, lv = val(p.level || .95), known = !p.t, crit = known ? quant(dist({ d: "normal" }), (1 + lv) / 2) : quant(dist({ d: "t", k: n - 1 }), (1 + lv) / 2), rnd = M.rng(p.seed || 5), se = s / sqrt(n), H = crit * se;
    let L = [], N = 0, hit = 0; const P = ctx.plane({ win: [mu - 3.1 * H, mu + 3.1 * H, 0, 1], axes: [p.X || "\\mu", null], lines: false, fixed: true, ratio: ctx.phone ? .95 : .56 }), q = pen(P), m = meter(ctx, { label: "$\\mu$-ді қамтыған интервалдардың үлесі", nd: 3, trail: true, exact: p.ex || { v: lv, t: tn(lv, 3) } }), fc = facts(ctx);
    const D = dist({ d: "normal", m: 0, s: 1 }), one = () => { let a = 0, b = 0; for (let i = 0; i < n; i++) { const z = D.draw(rnd); a += z; b += z * z; } const x = mu + s * a / n, h2 = known ? H : crit * s * sqrt(max(0, (b - a * a / n) / (n - 1)) / n), ok = abs(x - mu) <= h2; N++; if (ok) hit++; L.push([x, h2, ok]); if (L.length > 100) L.shift(); };
    const mark = () => { if (N && (N < 10 || N % max(1, round(N / 10)) === 0)) m.set(hit / N, N); };
    let last = -1e9; const run = runner(ctx, { label: "Таңдама ала бер", tick: (dt, t) => { if (N < 12) { if (t - last > 220) { last = t; one(); mark(); } } else { const k = N < 100 ? (t - last > 45 ? (last = t, 1) : 0) : min(200, ceil(N * .02)); for (let i = 0; i < k; i++) { one(); mark(); } } if (N) m.set(hit / N, null); upd(); return N < 20000; }, once: () => { for (let i = 0; i < 2000; i++) { one(); mark(); } upd(); } });
    ctx.button("Басынан", () => { run.reset(); last = -1e9; L = []; N = hit = 0; m.clear(); m.set(NaN); upd(); });
    function upd() { fc.set("N", "Интервал саны", N ? fmt(N, 0) : null); fc.set("b", "Қамтымағаны", N ? fmt(N - hit, 0) : null); fc.set("h", known ? "Дәлдігі $z\\frac{\\sigma}{\\sqrt n}$" : "$t$ коэффициенті", fmt(known ? H : crit, 3)); ctx.note(!N ? `Әр таңдама (${n} мән) өз интервалын береді. Интервал тік сызықты, яғни шын $\\mu$-ді қамти ма?` : `Соңғы ${L.length} интервал. Үзік, іші бос нүктелісі - $\\mu$-ді қамтымағандар: олар шамамен ${fmt((1 - lv) * 100, 1)}% болуы керек.`); }
    P.onDraw(() => { const k = P.k, base = P.H - 30 * k, room = base - 12 * k, d = min(16 * k, room / max(12, L.length)), X = P.X(mu); L.forEach(([x, h2, ok], i) => { const y = 12 * k + d * (i + .5), a = P.X(x - h2), b = P.X(x + h2); q.line([[a, y], [b, y]], { c: ok ? "two" : "bad", w: ok ? min(2.4, d * .4 / k) : 3, a: ok ? .75 : 1, free: true, dash: ok ? null : [5, 4] }); q.disc(P.X(x), y, max(1.6, min(4, d * .32)) * (ok ? 1 : 1.25), ok ? { fill: "two", free: true } : { fill: "bg", c: "bad", w: 1.8, free: true }); }); q.line([[X, 4 * k], [X, base]], { c: "ink", w: 2.4 }); q.line([[0, base], [P.W, base]], { c: "line", w: 1, free: true }); });
    ctx.describe(`Шын орташа ${fmt(mu, 3)}. Әр таңдамадан ${fmt(lv * 100, 1)}% сенімділік интервалы құрылады, қамтыған үлесі саналады.`); m.set(NaN); upd();
    return { measure: () => m.value, run: (k) => { for (let i = 0; i < k; i++) { one(); mark(); } m.set(hit / N, N); upd(); ctx.redraw(); } };
  };

  /** Орталық шектік теорема: n мәннің орташасы (не қосындысы) қалай таралады. */
  KINDS.bars.clt = (p, ctx) => {
    const D = dist(p.D), rnd = M.rng(p.seed || 3), add = p.q === "sum"; let n = p.n || 30, N = 0, hit = 0, C = new Map();
    const ev = p.ev ? p.ev.map((v) => (v == null ? null : val(v))) : null, mu = () => (add ? n * D.mean : D.mean), sd = () => (add ? D.sd * sqrt(n) : D.sd / sqrt(n)), gap0 = D.disc ? D.xs[1] - D.xs[0] : 0;
    const win = () => { const a = mu(), s = max(sd(), 1e-9), z = n < 4 ? 3.2 : 4.2; return [a - z * s, a + z * s, -.06 / s, .52 / s]; }, P = ctx.plane({ win: win(), axes: [add ? "S_n" : "\\bar X", null], lines: false, fixed: true, maxH: 380 }), q = pen(P);
    const cell = () => { const s = sd(), a = s / 4, g = add ? gap0 : gap0 / n; return g ? g * max(1, round(a / g)) : a; }; let w = cell(), off = 0;
    const reset = () => { N = hit = 0; C = new Map(); w = cell(); off = D.disc ? (add ? n * D.xs[0] : D.xs[0]) - w / 2 : mu() - w / 2; m.clear(); m.set(NaN); }, m = meter(ctx, { label: ev ? "Оқиғаның жиілігі" : "Орташалардың ауытқуы", nd: ev ? 3 : 4, trail: true, exact: p.ex || null }), fc = facts(ctx);
    let s1 = 0, s2 = 0; const one = () => { let a = 0; for (let i = 0; i < n; i++) a += D.draw(rnd); if (!add) a /= n; N++; s1 += a; s2 += a * a; const k = floor((a - off) / w + 1e-9); C.set(k, (C.get(k) || 0) + 1); if (ev && (ev[0] == null || a >= ev[0] - 1e-9) && (ev[1] == null || a <= ev[1] + 1e-9)) hit++; }, get = () => (ev ? hit / N : sqrt(max(0, s2 / N - (s1 / N) ** 2)));
    const mark = () => { if (N && (N < 10 || N % max(1, round(N / 10)) === 0)) m.set(get(), N); };
    if (!p.ex || p.free) ctx.slider({ label: "Қосылғыш саны $n$", list: [...new Set([1, 2, 5, 10, 30, 100].concat(n))].sort((a, b) => a - b), value: n, show: String, on: (v) => { n = v; run.reset(); s1 = s2 = 0; fly(P, win(), true); reset(); upd(); } });
    const run = runner(ctx, { label: "Тәжірибе жүргіз", tick: (dt) => { const k = N < 24 ? 1 : min(ceil(6e4 / n), batch(N, dt)); for (let i = 0; i < k; i++) { one(); mark(); } m.set(get(), null); upd(); return N < 50000; }, once: () => { for (let i = 0; i < 8000; i++) { one(); mark(); } upd(); } });
    ctx.button("Басынан", () => { run.reset(); s1 = s2 = 0; reset(); upd(); });
    function upd() { fc.set("N", "Тәжірибе", N ? fmt(N, 0) : null); fc.set("s", add ? "$\\sigma\\sqrt n$" : "$\\frac{\\sigma}{\\sqrt n}$", ctx.solved || !p.ex ? fmt(sd(), 4) : null); ctx.note(n === 1 ? "Бір ғана мән: бұл - бастапқы үлестірімнің өзі." : N < 300 ? `Әр тәжірибеде ${n} мән алып, ${add ? "қосындысын" : "орташасын"} белгілейміз.` : `Бастапқы үлестірім қандай болса да, ${add ? "қосынды" : "орташа"} қалыпты қисыққа жақын таралды.`); }
    P.onDraw(() => { const s = sd(), a = mu(), f = (x) => exp(-.5 * ((x - a) / s) ** 2) / (s * sqrt(TAU)), b0 = P.Y(0), W = w * P.ux; if (N) C.forEach((c, k) => { const x = off + k * w, y = c / N / w, on = ev && (ev[0] == null || x + w / 2 >= ev[0]) && (ev[1] == null || x + w / 2 <= ev[1]); q.rect(P.X(x) + (W > 5 ? 1 : 0), P.Y(y), W - (W > 5 ? 2 : 0), b0 - P.Y(y), { r: min(4, W / 4), top: true, fill: on ? "main" : "two", fa: on ? .8 : .45 }); }); if (n > 1) P.path(P.graph(f, P.x0, P.x1), { c: "ink", w: 2.6, a: ctx.show("normal") }); if (ev) ev.forEach((x, j) => { if (x != null) { P.path([x, 0, x, f(a) * .9], { c: "main", w: 2, dash: true, free: true }); P.tag("e" + j, { x, y: f(a) * .9, t: tn(x, 3), c: "main" }); } }); });
    ctx.on("reveal", upd); ctx.describe(`${n} тәуелсіз мәннің ${add ? "қосындысының" : "орташасының"} үлестірімі тәжірибемен құрылады және қалыпты қисықпен салыстырылады.`); reset(); upd();
    return { measure: () => m.value };
  };

  /** Кездейсоқ процестің траекториялары және соңғы сәттегі үлестірімі. */
  KINDS.bars.paths = (p, ctx) => {
    const kind = p.kind || "walk", T = val(p.T || 20), rnd = M.rng(p.seed || 9), G0 = dist({ d: "normal" }), pr = val(p.p == null ? .5 : p.p), lam = val(p.l || 1), sg = val(p.s == null ? 1 : p.s), dr = val(p.mu || 0), x0 = val(p.x0 || 0), n = kind === "walk" ? T : 90, dt = T / n;
    const mk = () => { const o = [x0]; if (kind === "poisson") { const t = []; let u = 0; while ((u += -log(1 - rnd()) / lam) < T) t.push(u); o.jumps = t; o.end = x0 + t.length; return o; } for (let i = 0; i < n; i++) { const z = o[i]; o.push(kind === "walk" ? z + (rnd() < pr ? 1 : -1) : kind === "geo" ? z * exp((dr - sg * sg / 2) * dt + sg * sqrt(dt) * G0.draw(rnd)) : z + dr * dt + sg * sqrt(dt) * G0.draw(rnd)); } o.end = o[n]; return o; };
    const mu = kind === "walk" ? x0 + T * (2 * pr - 1) : kind === "poisson" ? x0 + lam * T : kind === "geo" ? x0 * exp(dr * T) : x0 + dr * T, sd = kind === "walk" ? 2 * sqrt(T * pr * (1 - pr)) : kind === "poisson" ? sqrt(lam * T) : kind === "geo" ? mu * sqrt(exp(sg * sg * T) - 1) : sg * sqrt(T), lo = kind === "poisson" ? 0 : kind === "geo" ? 0 : min(x0, mu - 3.3 * sd), hi = kind === "poisson" ? mu + 3.6 * sd : max(x0, mu + 3.3 * sd);
    const what = p.q || "mean", ev = p.ev ? p.ev.map((v) => (v == null ? null : val(v))) : null, inE = (v) => ev && (ev[0] == null || v >= ev[0] - 1e-9) && (ev[1] == null || v <= ev[1] + 1e-9), Q = { mean: `$X(${tn(T, 2)})$ орташасы`, var: `$X(${tn(T, 2)})$ дисперсиясы`, prob: "Оқиғаның жиілігі" }, wide = .24;
    const P = ctx.plane({ win: [-.03 * T, T * (1 + wide), lo - .06 * (hi - lo), hi + .13 * (hi - lo)], axes: ["t", kind === "poisson" ? "N(t)" : "X(t)"], fixed: true, lines: false }), q = pen(P), m = meter(ctx, { label: Q[ev ? "prob" : what], nd: 3, trail: true, exact: p.ex || null }), fc = facts(ctx), step = kind === "walk" ? 2 : kind === "poisson" ? max(1, round((hi - lo) / 26)) : (hi - lo) / 26, par = kind === "walk" ? (((x0 + T) % 2) + 2) % 2 : 0;
    let live = [], N = 0, s1 = 0, s2 = 0, hit = 0, C = new Map(), grow = 0;
    const get = () => (ev ? hit / N : what === "var" ? s2 / N - (s1 / N) ** 2 : s1 / N), take = (o) => { N++; s1 += o.end; s2 += o.end * o.end; if (inE(o.end)) hit++; const k = kind === "walk" ? (o.end - par) / 2 : floor((o.end - lo) / step + 1e-9); C.set(k, (C.get(k) || 0) + 1); }, mark = () => { if (N && (N < 10 || N % max(1, round(N / 10)) === 0)) m.set(get(), N); };
    const run = runner(ctx, { label: "Жібер", begin: () => { if (!live.length || grow >= 1) { live = range(ctx.phone ? 14 : 24, mk); grow = 0; } }, tick: (d) => { if (grow < 1) { grow = min(1, grow + d / 2600); if (grow >= 1) { live.forEach(take); mark(); m.set(get(), null); } } else { for (let i = 0, k = min(600, ceil(N * .03)); i < k; i++) { const o = mk(); take(o); mark(); if (i < 1) { live.shift(); live.push(o); } } m.set(get(), null); } upd(); return N < 20000; }, once: () => { live = range(24, mk); grow = 1; for (let i = 0; i < 4000; i++) { take(mk()); mark(); } upd(); } });
    ctx.button("Басынан", () => { run.reset(); live = []; grow = 0; N = s1 = s2 = hit = 0; C = new Map(); m.clear(); m.set(NaN); upd(); });
    function upd() { fc.set("N", "Траектория", N ? fmt(N, 0) : null); fc.set("e", "Соңындағы орташа", N && (ev || what !== "mean") ? fmt(s1 / N, 3) : null); ctx.note(!N ? (grow ? "Әр траектория өз жолымен кетті, бірақ шашырауы ретсіз емес." : `Бір нүктеден шыққан ${ctx.phone ? 14 : 24} траекторияны жібер.`) : `Оң жақтағы бағандар - $t=${tn(T, 2)}$ сәтіндегі орындар. Траектория көбейген сайын пішіні тұрақтайды.`); }
    P.onDraw(() => {
      const k = P.k, xe = P.X(T), room = P.W - xe - 8 * k; live.forEach((o, j) => { const hot = j === live.length - 1, c = hot ? "main" : "two", L = []; if (o.jumps) { let v = x0; L.push(0, v); for (const t of o.jumps) { if (t > grow * T) break; L.push(t, v); v++; L.push(t, v); } L.push(grow * T, v); } else { const e = grow * n, f = floor(e); for (let i = 0; i <= f; i++) L.push(i * dt, o[i]); if (f < n) L.push(e * dt, mix(o[f], o[f + 1], e - f)); } P.path(L, { c, w: hot ? 2.6 : 1.3, a: hot ? 1 : .36, free: true }); });
      q.line([[xe, 0], [xe, P.H]], { c: "soft", w: 1.3, a: .7, free: true }); if (N) { const mx = max(...C.values()); C.forEach((c, i) => { const v = kind === "walk" ? 2 * i + par : lo + (i + .5) * step, y = P.Y(kind === "poisson" && step === 1 ? lo + i : v), hh = max(2, step * P.uy * .8), on = inE(kind === "walk" ? v : kind === "poisson" && step === 1 ? lo + i : v); q.rect(xe + 3 * k, y - hh / 2, c / mx * room, hh, { r: 3, fill: on ? "main" : "two", fa: on ? .85 : .5 }); }); }
      if (ctx.solved && ctx.show("mean") > 0) { P.path(kind === "geo" ? P.graph((t) => x0 * exp(dr * t), 0, T) : [0, x0, T, mu], { c: "ok", w: 2.4, dash: true }); if (kind === "brown" || kind === "walk") [1, -1].forEach((e) => P.path(P.graph((t) => x0 + (mu - x0) * t / T + e * sd * sqrt(t / T), 0, T), { c: "ok", w: 1.4, dash: "dot", a: .8, free: true })); }
    });
    ctx.describe(`Кездейсоқ процестің траекториялары 0-ден ${fmt(T, 2)}-ге дейін және соңғы сәттегі мәндердің үлестірімі.`); m.set(NaN); upd();
    return { measure: () => m.value };
  };

  /** Ең үлкен шындыққа ұқсастық: тығыздықты деректің үстімен жүргізіп, L(θ) қисығын ашады. */
  KINDS.bars.mle = (p, ctx) => {
    const X = p.x.map(val), kind = p.kind, F = { expo: (t) => (x) => (x < 0 ? 0 : t * exp(-t * x)), normal: (t) => (x) => exp(-.5 * ((x - t) / val(p.s || 1)) ** 2) / (val(p.s || 1) * sqrt(TAU)), poisson: (t) => (k) => exp(-t + k * log(t) - lgam(k + 1)), bern: (t) => (k) => (k ? t : 1 - t), geom: (t) => (k) => t * Math.pow(1 - t, k - 1) }[kind], hat = kind === "expo" || kind === "geom" ? 1 / mean(X) : mean(X), nm = p.X || { expo: "\\lambda", poisson: "\\lambda", bern: "p", geom: "p", normal: "\\mu" }[kind];
    const cont = kind === "expo" || kind === "normal", lo = kind === "normal" ? min(...X) - .2 * (max(...X) - min(...X) || 1) : hat * .15, hi = kind === "normal" ? max(...X) + .2 * (max(...X) - min(...X) || 1) : kind === "bern" || kind === "geom" ? min(.985, hat * 2.4) : hat * 2.6, ll = (t) => sum(X.map((x) => log(F(t)(x)))), L = (t) => exp(ll(t) - ll(hat));
    let t = lo + (hi - lo) * .12; const seen = new Map(), xm = max(...X), a = kind === "normal" ? lo - 1.2 * val(p.s || 1) : cont ? 0 : min(...X, 0) - .6, b = kind === "normal" ? hi + 1.2 * val(p.s || 1) : cont ? xm * 1.25 : (kind === "bern" ? 1 : xm + 1) + .6, H = 1.12 * max(...range(41, (i) => max(...X.map((x) => F(lo + (hi - lo) * i / 40)(x)))));
    const P = ctx.plane({ win: [a, b, -.16 * H, H], axes: ["x", null], lines: false, fixed: true, ratio: ctx.phone ? .56 : .32, minH: 170 }), box = h("div", "mb-under"); ctx.stage.append(box); const Q = ctx.plane({ win: [lo, hi, -.16, 1.16], axes: [nm, null], lines: false, fixed: true, ratio: ctx.phone ? .5 : .26, minH: 150, into: box }), q = pen(P), q2 = pen(Q);
    const m = meter(ctx, { label: `$${nm}$`, nd: 3, exact: p.ex || null }), fc = facts(ctx), sl = ctx.slider({ label: `$${nm}$`, min: lo, max: hi, step: (hi - lo) / 400, value: t, show: (v) => fmt(v, 3), on: (v) => { t = abs(v - hat) < (hi - lo) / 90 ? hat : v; upd(); } });
    function upd() { m.set(t); seen.set(round((t - lo) / (hi - lo) * 160), t); fc.set("L", "Ең үлкен $L$-мен салыстырғанда", `${fmt(100 * L(t), L(t) < .01 ? 3 : 1)}%`, abs(t - hat) < 1e-9 ? "is-ok" : ""); ctx.note(abs(t - hat) < 1e-9 ? "Дәл осы мәнде бақыланған деректің ықтималдығы ең үлкен: бұл - бағалау." : "Таяқшалардың биіктіктері көбейтіледі. Параметрді сүйреп, көбейтіндіні ең үлкен мәніне жеткіз."); }
    P.onDraw(() => { const f = F(t), b0 = P.Y(0), k = P.k; if (cont) P.path(P.graph(f, max(a, kind === "expo" ? 0 : a), b), { c: "ink", w: 2.6 }); const n = new Map(); X.forEach((x) => { const z = n.get(x) || 0; n.set(x, z + 1); const X0 = P.X(x) + z * 5 * k; q.line([[X0, b0], [X0, P.Y(f(x))]], { c: "main", w: 3 }); q.disc(X0, P.Y(f(x)), 4.5 * k, { fill: "main" }); q.disc(X0, b0, 3 * k, { fill: "ink" }); }); });
    Q.onDraw(() => { const all = ctx.solved ? 1 : 0; if (all) Q.path(Q.graph(L, lo, hi), { c: "two", w: 2.2, a: .8 }); [...seen.values()].forEach((v) => Q.dot(v, L(v), { c: "two", r: 2.6 })); Q.path([t, 0, t, L(t)], { c: "main", w: 1.8, dash: true, free: true }); Q.tag("L", { px: 6, py: 4, t: `L(${nm})`, c: "two", at: "se", stick: true, gap: 4 }); Q.grip("t", { x: t, y: L(t), axis: "x", c: abs(t - hat) < 1e-9 ? "three" : "main", aria: "Параметр", text: fmt(t, 3), move: (v) => { v = clamp(v, lo, hi); t = abs(v - hat) * Q.ux < 5 ? hat : v; sl.set(t); upd(); } }); });
    ctx.on("reveal", upd); ctx.describe(`Бақыланған мәндер: ${X.map((x) => fmt(x, 3)).join("; ")}. Параметр өзгергенде деректің ықтималдығы өзгереді.`); upd();
    return { measure: () => m.value, set: (v) => { t = v; sl.set(v); upd(); ctx.redraw(); } };
  };

  /* =====================================================================
   *  7. tree: ықтималдық өзені, Эйлер-Венн дөңгелектері, нәтижелер кестесі, санау ағашы
   * ===================================================================== */
  /** Ағашты жапырақтарға жазу: әр жапырақта жолы (түйіндер) мен көбейтіндісі. */
  function leavesOf(t) {
    const out = [], nodes = [];
    const go = (list, path, pr, depth) => list.map(([l, q, kids]) => { const v = val(q), nd = { l, q, v, pr: pr * v, depth, id: nodes.length, from: out.length, kids: [] }; nodes.push(nd); const w = path.concat(nd); if (kids && kids.length) nd.kids = go(kids, w, pr * v, depth + 1); else out.push({ path: w, pr: pr * v }); nd.to = out.length; return nd; });
    const roots = go(t, [], 1, 1);
    return { out, nodes, roots, deep: max(...nodes.map((q) => q.depth)) };
  }
  /** Ықтималдық ағашы өзен сияқты: арнаның ені - ықтималдық. Оқиғаға апаратын арналар бастауынан бастап боялады. */
  KINDS.tree.prob = (p, ctx) => {
    const T = leavesOf(p.t), L = T.out, n = L.length, rnd = M.rng(p.seed || 4), ev0 = p.ev || [], of = p.of || null; let ev = new Set(ev0), own = false, N = 0, A = 0, B = 0, balls = [], last = 0;
    const P = ctx.plane({ win: [0, 1, 0, 1], grid: false, fixed: true, ratio: ctx.phone ? clamp(.5 + n * .09, .8, 1.25) : clamp(.34 + n * .05, .5, .74), minH: 230, maxH: 520 }), q = pen(P), sp = spots(P), cond = !!of;
    const m = meter(ctx, { label: cond ? "Боялғандардың ішіндегі үлесі" : "Оқиғаның жиілігі", nd: 4, trail: true, exact: p.ex || null }), fc = facts(ctx), pe = () => sum(L.map((l, i) => (ev.has(i) ? l.pr : 0))), pa = () => sum(L.map((l, i) => (ev.has(i) && of.includes(i) ? l.pr : 0)));
    const drop = () => { let u = rnd(), i = 0; while (i < n - 1 && u > L[i].pr) u -= L[i++].pr; N++; if (ev.has(i)) { B++; if (cond && of.includes(i)) A++; } return i; }, get = () => (cond ? (B ? A / B : NaN) : B / N), mark = () => { if (N && (N < 10 || N % max(1, round(N / 10)) === 0)) m.set(get(), N); };
    const run = runner(ctx, { label: "Тәжірибе жүргіз", tick: (dt, t) => { if (t - last > (N < 40 ? 90 : 26)) { last = t; const i = drop(); balls.push({ i, t: 0, u: .15 + .7 * rnd() }); mark(); } if (N > 160) for (let j = batch(N, dt); j > 0; j--) { drop(); mark(); } if (N) m.set(get(), null); upd(); return N < 60000; }, once: () => { for (let j = 0; j < 20000; j++) { drop(); mark(); } upd(); } });
    const move = () => { if (!balls.length || ctx._bl) return; ctx._bl = ctx.loop(() => { balls.forEach((b) => { b.t += .011; }); balls = balls.filter((b) => b.t < 1); ctx.redraw(); if (!balls.length) { ctx._bl = null; return false; } return true; }); };
    const clear = () => { N = A = B = 0; m.clear(); m.set(NaN); }, back = ctx.button("Басынан", () => { run.reset(); last = 0; ev = new Set(ev0); own = false; clear(); if (p.ex) m.exact({ v: p.ex.v }); upd(); });
    const flip = (i) => { if (ev.has(i)) ev.delete(i); else ev.add(i); own = [...ev].sort().join() !== ev0.slice().sort().join(); clear(); m.exact({ v: own || !p.ex ? NaN : p.ex.v }); upd(); };
    const seeLeaf = () => ctx.show("leaf") > .5;
    function upd() { back.hidden = !N && !own; fc.set("N", "Тәжірибе", N ? fmt(N, 0) : null); fc.set("s", "Боялған арналар", seeLeaf() && ev.size ? `${[...ev].sort((a, b) => a - b).map((i) => fmt(L[i].pr, 4)).join(" + ")}${ev.size > 1 ? " = " + fmt(pe(), 4) : ""}` : null); fc.set("b", "Үлесі", cond && seeLeaf() && !own ? `${fmt(pa(), 4)} : ${fmt(pe(), 4)}` : null); ctx.note(!ev.size ? "Оқиғаға апаратын арналардың ұшын түрт: олар бастауына дейін боялады." : cond ? (N ? "Әр шар арналардың біріне түседі. Тек боялған арналарға түскендерін санап, ішіндегі үлесін аламыз." : "Арнаның ені - ықтималдық. Боялған судың қанша бөлігі бізге керек арнадан келді?") : N ? "Боялған арнаға түскен шарлардың үлесі оқиғаның ықтималдығына жақындайды." : "Арнаның ені - ықтималдық. Боялған арналардың бастаудағы қосынды ені - оқиғаның ықтималдығы."); move(); }
    /* Орналасуы: жапырақ жіңішке болса да, жазуы сыятын орын алады. */
    const geo = () => {
      const k = P.k, H = P.H - 26 * k - (cond ? 58 * k * ctx.show("share") : 0), slot = min(27 * k, H / n), f = (s) => sum(L.map((l) => max(slot, l.pr * s + 7 * k))); let a = 0, b = H; for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if (f(c) > H) b = c; else a = c; }
      const S = a, used = f(S), y0 = 18 * k + (H - used) / 2, right = (P.phone ? 74 : 104) * k, left = 30 * k, X = (d) => left + (P.W - left - right) * d / T.deep, mid = []; let y = y0;
      L.forEach((l) => { const h2 = max(slot, l.pr * S + 7 * k); mid.push(y + h2 / 2); y += h2; });
      const band = (nd) => { if (nd.to - nd.from === 1 || !nd.kids.length) { const c = mid[nd.from]; return [c - nd.pr * S / 2, c + nd.pr * S / 2]; } const c = (band(nd.kids[0])[0] + band(nd.kids[nd.kids.length - 1])[1]) / 2; return [c - nd.pr * S / 2, c + nd.pr * S / 2]; }, cen = (nd) => { const q2 = band(nd); return (q2[0] + q2[1]) / 2; }, rootMid = (band(T.roots[0])[0] + band(T.roots[T.roots.length - 1])[1]) / 2, iv = [];                                  // әр жапырақтың әр деңгейдегі аралығы
      L.forEach((l, i) => { const o = []; let before = sum(L.slice(0, i).map((q2) => q2.pr)); o.push([left, rootMid - S / 2 + before * S, l.pr * S]); l.path.forEach((nd) => { const c = cen(nd), b2 = sum(L.slice(nd.from, i).map((q2) => q2.pr)); o.push([X(nd.depth), c - nd.pr * S / 2 + b2 * S, l.pr * S]); }); if (l.path.length < T.deep) { const e = o[o.length - 1]; o.push([X(T.deep), e[1], e[2]]); } iv.push(o); });
      return { S, X, mid, iv, cen, left, rootMid };
    };
    const yAt = (a, b, t) => mix(a, b, t * t * (3 - 2 * t)), spine = (o, t, u) => { const d = clamp(t, 0, 1) * (o.length - 1), i = min(o.length - 2, floor(d)), s = d - i; return [mix(o[i][0], o[i + 1][0], s), yAt(o[i][1] + u * o[i][2], o[i + 1][1] + u * o[i + 1][2], s)]; };
    P.onDraw(() => {
      const g = geo(), k = P.k, c = P.c, seen = new Set();
      L.forEach((l, i) => { const o = g.iv[i], top = [], bot = []; for (let j = 0; j + 1 < o.length; j++) for (let s = 0; s <= 14; s++) { const t = s / 14, x = mix(o[j][0], o[j + 1][0], t), y = yAt(o[j][1], o[j + 1][1], t), w = max(1.2, o[j][2]); top.push([x, y]); bot.push([x, y + w]); } const on = ev.has(i), hot = on && cond && of.includes(i); q.area(top.concat(bot.reverse()), { c: on ? "main" : "two", a: on ? (cond ? (hot ? .82 : .34) : .72) : .2 }); });
      balls.forEach((b) => { const [x, y] = spine(g.iv[b.i], b.t, b.u); q.disc(x, y, 3.6 * k, { fill: "ink", c: "bg", w: 1.2, free: true }); });
      q.rect(g.left - 4 * k, g.rootMid - g.S / 2, 5 * k, g.S, { r: 2, fill: "ink" }); q.text(g.left - 16 * k, g.rootMid, "1", { fs: 15, b: 750 });
      T.nodes.forEach((nd) => {
        const y = g.cen(nd), x = g.X(nd.depth), h2 = max(3, nd.pr * g.S), leaf = nd.to - nd.from === 1 && L[nd.from].path[L[nd.from].path.length - 1] === nd, xp = g.X(nd.depth - 1), bx = mix(xp, x, .56), o = g.iv[nd.from]; q.rect(x - 1.5 * k, y - h2 / 2, 4 * k, h2, { r: 2, fill: "ink" });
        const py = yAt(o[nd.depth - 1][1] + nd.pr * g.S / 2, y, .56); q.text(bx, py, asLine(nd.q), { fs: P.phone ? 13.5 : 15, b: 700, hw: 5 });
        P.tag("n" + nd.id, { px: leaf ? x + 4 * k : x - 2 * k, py: leaf ? y : y - h2 / 2, t: nd.l, c: "ink", at: leaf ? "e" : "n", stick: true, gap: leaf ? 4 : 2 });
        if (leaf) { const i = nd.from, on = ev.has(i); if (seeLeaf()) q.text(P.W - 6 * k, y, fmt(L[i].pr, 4), { fs: P.phone ? 12.5 : 14, al: "right", c: on ? "main" : "soft", b: 700 }); sp.set("l" + i, { at: () => [P.ix(g.X(T.deep) + 24 * k), P.iy(g.mid[i])], w: 76, aria: `${L[i].path.map((z) => z.l.replace(/\\bar\s*\{?(\w)\}?/, "$1 емес").replace(/[\\_{}]/g, "")).join(", ")}${seeLeaf() ? ": " + fmt(L[i].pr, 4) : ""}`, on, tap: () => flip(i) }); seen.add(i); }
      });
      if (cond && ctx.show("share") > .02) { const y = P.H - 40 * k, x0 = g.left, w = P.W - g.left - 16 * k, tot = pe(); let x = x0; const a = ctx.show("share"); q.rect(x0, y, w, 24 * k, { r: 6, fill: "soft", fa: .1 }); if (tot > 0 && a > 0) [true, false].forEach((z) => L.forEach((l, i) => { if (!ev.has(i) || of.includes(i) !== z) return; const d = l.pr / tot * w * a; q.rect(x + 1, y, max(0, d - 2), 24 * k, { r: 4, fill: "main", fa: z ? .82 : .34 }); x += d; })); if (tot > 0 && a > .9) q.text(x0 + pa() / tot * w / 2, y + 12 * k, fmt(pa() / tot, 3), { fs: 14.5, b: 750 }); q.text(x0, y - 11 * k, "Боялғандарды жеке алып, бүтінге дейін созсақ", { fs: P.phone ? 12 : 13.5, al: "left", c: "soft" }); }
      void c;
    });
    ctx.on("reveal", upd); ctx.on("see", upd); ctx.describe(`Ықтималдық ағашы. ${L.map((l) => l.path.map((z) => `${z.l} ${asLine(z.q)}`).join(", ")).join("; ")}.`.replace(/[\\{}]/g, "")); m.set(NaN); upd();
    return { measure: () => m.value, flip, run: (j) => { while (j-- > 0) { drop(); mark(); } m.set(get(), N); upd(); ctx.redraw(); } };
  };

  /** Эйлер-Венн: әр нүкте - бір элемент. Аймақты түртіп жинайды; қосу-шығару ережесінде қай элемент неше рет саналғаны көрінеді. */
  KINDS.tree.venn = (p, ctx) => {
    const nm = p.names, d = nm.length, cnt = p.n.map(val), all = 1 << d, want = p.want || null, tot = sum(cnt), rnd = M.rng(p.seed || 21), hasU = cnt[0] > 0 || p.U;
    const C = d === 2 ? [[-.56, 0], [.56, 0]] : [[-.58, .36], [.58, .36], [0, -.62]], R = 1, box = d === 2 ? [-1.95, 1.95, -1.28, 1.28] : [-2.02, 2.02, -1.86, 1.6], inC = (x, y, i, pad) => hypot(x - C[i][0], y - C[i][1]) < R - (pad || 0), maskAt = (x, y) => C.reduce((s, _, i) => s | (inC(x, y, i) ? 1 << i : 0), 0);
    const P = ctx.plane({ win: box, equal: true, grid: false, fixed: true, minH: 260 }), q = pen(P), sp = spots(P), dots = [], whole = cnt.every((v) => near(v, round(v))) && tot <= 160;
    const clearD = (x, y) => C.every((c) => abs(hypot(x - c[0], y - c[1]) - R) > .07) && x > box[0] + .15 && x < box[1] - .15 && y > box[2] + .15 && y < box[3] - .15 && !(x < box[0] + .42 && y < box[2] + .36), mid = {};
    for (let s = 0; s < all; s++) { let a = 0, b = 0, k = 0, far = null; for (let i = 0; i < 1600; i++) { const x = mix(box[0], box[1], rnd()), y = mix(box[2], box[3], rnd()); if (maskAt(x, y) !== s) continue; a += x; b += y; k++; const e = min(...C.map((c) => abs(hypot(x - c[0], y - c[1]) - R)), x - box[0], box[1] - x, y - box[2], box[3] - y); if (!far || e > far[2]) far = [x, y, e]; } mid[s] = s ? [far[0], far[1]] : [box[1] - .3, box[2] + .26]; void a; void b; void k; }
    if (whole) for (let s = 0; s < all; s++) for (let i = 0; i < cnt[s]; i++) { let best = null; for (let t = 0; t < 700 && (!best || best.g < 26); t++) { const x = mix(box[0], box[1], rnd()), y = mix(box[2], box[3], rnd()); if (maskAt(x, y) !== s || !clearD(x, y) || hypot(x - mid[s][0], y - mid[s][1]) < .2) continue; const e = dots.length ? min(...dots.map((o) => hypot(o.x - x, o.y - y))) : 9; if (!best || e > best.e) best = { x, y, e, g: (best ? best.g : 0) + 1 }; else best.g++; } if (best) dots.push({ x: best.x, y: best.y, s }); }
    let sel = new Set(), i = 0;
    const terms = []; for (let k = 1; k <= d; k++) for (let s = 1; s < all; s++) if (range(d, (b) => (s >> b) & 1).reduce((a, b) => a + b, 0) === k) terms.push([s, k % 2 ? 1 : -1]); const size = (s) => sum(cnt.map((v, u) => ((u & s) === s ? v : 0))), times = (u) => sum(terms.slice(0, i).map(([s, e]) => ((u & s) === s ? e : 0))), cap2 = (s) => nm.filter((_, b) => (s >> b) & 1).join("\\cap ");
    const known = (s) => ctx.solved || !p.known || p.known.includes(s), m = meter(ctx, { label: "Саналған элемент", nd: whole ? 0 : 3, exact: p.ex || null }), fc = facts(ctx);
    const st = p.incl === 0 ? null : stepper(ctx, { n: terms.length, first: "Қосу-шығару ережесі", next: "Келесі қосылғыш", show: (k) => (k ? `${k} / ${terms.length}` : ""), on: (k) => { i = k; upd(); } }); if (st) gate(ctx, "rule", [st.el]);
    const get = () => (i ? sum(terms.slice(0, i).map(([s, e]) => e * size(s))) : sum([...sel].map((s) => cnt[s])));
    const tap = (s) => { if (st && i) { st.go(0); } if (sel.has(s)) sel.delete(s); else sel.add(s); upd(); };
    function upd() {
      m.set(i || sel.size ? get() : NaN);
      fc.set("t", "Есебі", i ? `$${terms.slice(0, i).map(([s, e], j) => `${e < 0 ? "-" : j ? "+" : ""}${tn(size(s), 3)}`).join("")}=${tn(get(), 3)}$` : null); fc.set("l", "Соңғы қосылғыш", i ? `$${terms[i - 1][1] < 0 ? "-" : "+"}|${cap2(terms[i - 1][0])}|$` : null);
      const over = i ? range(all, (u) => u).filter((u) => u && times(u) !== 1 && cnt[u]) : []; ctx.note(i ? (over.length ? `Аймақтағы ×${Math.max(...over.map(times))} сияқты белгі - элемент неше рет саналғаны. Бәрі ×1 болуы керек.` : `Енді әр элемент тура бір рет саналды: $|${nm.join("\\cup ")}|=${tn(get(), 3)}$.`) : sel.size ? "Боялған аймақтардағы нүктелерді санап шық: олардың саны жоғарыда." : "Сұралған жиынға кіретін аймақтарды түртіп боя.");
    }
    const P2 = (s) => { const c = P.c; C.forEach((o, j) => { c.beginPath(); if (!((s >> j) & 1)) c.rect(-9, -9, P.W + 18, P.H + 18); c.arc(P.X(o[0]), P.Y(o[1]), R * P.ux, 0, 7); c.clip("evenodd"); }); };
    P.onDraw(() => {
      const c = P.c, k = P.k, t = ctx.solved && want && !i ? new Set(want) : null, col = ["main", "two", "three"];
      if (hasU) q.rect(P.X(box[0]) + 6 * k, P.Y(box[3]) + 6 * k, P.X(box[1]) - P.X(box[0]) - 12 * k, P.Y(box[2]) - P.Y(box[3]) - 12 * k, { r: 12, c: "soft", w: 1.4, a: .8 });
      for (let s = 0; s < all; s++) { const on = i ? times(s) > 0 && s > 0 : sel.has(s), x = i ? times(s) : 1; if (!on && !(t && t.has(s))) continue; c.save(); if (s) P2(s); else { c.beginPath(); c.rect(P.X(box[0]) + 6 * k, P.Y(box[3]) + 6 * k, P.X(box[1]) - P.X(box[0]) - 12 * k, P.Y(box[2]) - P.Y(box[3]) - 12 * k); C.forEach((o) => { c.moveTo(P.X(o[0]) + R * P.ux, P.Y(o[1])); c.arc(P.X(o[0]), P.Y(o[1]), R * P.ux, 0, TAU, true); }); c.clip(); } c.fillStyle = ctx.color(t && t.has(s) && !on ? "ok" : "gold", t && t.has(s) && !on ? .22 : min(.62, .3 * x)); c.fillRect(0, 0, P.W, P.H); c.restore(); }
      C.forEach((o, j) => q.disc(P.X(o[0]), P.Y(o[1]), R * P.ux, { c: col[j], w: 2.8, free: true }));
      if (whole) dots.forEach((o) => { const on = i ? times(o.s) > 0 && o.s > 0 : sel.has(o.s); q.disc(P.X(o.x), P.Y(o.y), (tot > 90 ? 2.8 : 3.8) * k, { fill: on ? "ink" : "soft", fa: on ? 1 : .6, free: true }); });
      for (let s = 0; s < all; s++) { const [x, y] = mid[s], v = i && s ? "×" + times(s) : known(s) ? fmt(cnt[s], 3) : "?"; if (s || cnt[0] || !known(0)) q.text(P.X(x), P.Y(y), v, { fs: P.phone ? 16 : 19, b: 800, hw: 6, c: i && times(s) !== 1 && s ? "bad" : "ink" }); sp.set("r" + s, { at: () => mid[s], w: 60, aria: s ? `${nm.map((z, b) => ((s >> b) & 1 ? z : z + " емес")).join(", ")}: ${known(s) ? fmt(cnt[s], 3) : "белгісіз"}` : "Ешқайсысына кірмейді", on: sel.has(s), off: !s && !hasU, tap: () => tap(s) }); }
      C.forEach((o, j) => { const dx = d === 2 ? (j ? .72 : -.72) : j === 2 ? .82 : (j ? .72 : -.72), dy = j === 2 ? -.72 : .74; P.tag("s" + j, { x: o[0] + dx, y: o[1] + dy, t: nm[j], c: col[j], at: j === 2 ? "se" : j ? "ne" : "nw", gap: 3 }); }); if (hasU && p.U) P.tag("U", { px: P.X(box[0]) + 12 * k, py: P.Y(box[2]) - 10 * k, t: p.U, c: "soft", at: "ne", stick: true, gap: 2 });
    });
    P.el.addEventListener("click", (e) => { const r = P.el.getBoundingClientRect(), s = maskAt(P.ix(e.clientX - r.left), P.iy(e.clientY - r.top)); if (s || hasU) { tap(s); ctx.redraw(); } });
    ctx.on("reveal", upd); ctx.describe(`Эйлер-Венн дөңгелектері: ${nm.join(", ")}. ${range(all, (s) => s).filter((s) => s && known(s)).map((s) => `${nm.filter((_, b) => (s >> b) & 1).join(" және ")} ғана: ${fmt(cnt[s], 3)}`).join("; ")}.`); upd();
    return { measure: () => m.value, tap, steps: st };
  };

  /** Нәтижелер кестесі: екі тәжірибенің барлық жұбы. Оқушы қолайлы ұяшықтарды белгілейді, тәжірибе жиілігі сол үлеске жақындайды. */
  KINDS.tree.cells = (p, ctx) => {
    const Rw = p.rows, Cl = p.cols, nr = Rw.length, nc = Cl.length, good = new Set(p.ev || []), T = p.v, rnd = M.rng(p.seed || 8), all = nr * nc; let sel = new Set(), N = 0, hit = 0, heat = new Array(all).fill(0), lastC = -1, last = 0;
    const box = h("div", "mb-cells", { role: "group", "aria-label": "Нәтижелер кестесі", style: `--n:${nc}` }, h("span", "mb-co", { "aria-hidden": "true" })), B = []; Cl.forEach((s) => box.append(h("span", "mb-ch", { text: asLine(s) })));
    Rw.forEach((r, i) => { box.append(h("span", "mb-ch", { text: asLine(r) })); Cl.forEach((c, j) => { const id = i * nc + j, b = h("button", "", { type: "button", "aria-pressed": "false", "aria-label": `${asLine(r)}; ${asLine(c)}${T ? ": " + asLine(T[id]) : ""}`, onclick: () => { if (sel.has(id)) sel.delete(id); else sel.add(id); clear(); upd(); } }, h("i", "", { "aria-hidden": "true" }), h("b", "", { text: T ? asLine(T[id]) : `${asLine(r)}${asLine(c)}` })); B.push(b); box.append(b); }); });
    ctx.stage.append(box);
    const m0 = meter(ctx, { label: "Белгіленген ұяшықтардың үлесі", nd: 4, exact: p.ex || null }), m = meter(ctx, { label: "Тәжірибедегі жиілік", nd: 4, trail: true }), fc = facts(ctx), one = () => { lastC = min(all - 1, floor(rnd() * all)); heat[lastC]++; N++; if (sel.has(lastC)) hit++; }, mark = () => { if (N && (N < 10 || N % max(1, round(N / 10)) === 0)) m.set(hit / N, N); };
    const run = runner(ctx, { label: "Лақтыр", tick: (dt, t) => { if (N < 14) { if (t - last > 260) { last = t; one(); mark(); } } else for (let k = batch(N, dt); k > 0; k--) { one(); mark(); } if (N) m.set(hit / N, null); upd(); return N < 60000; }, once: () => { for (let i = 0; i < 20000; i++) { one(); mark(); } upd(); } });
    const clear = () => { N = hit = 0; heat.fill(0); lastC = -1; last = 0; m.clear(); m.set(NaN); };
    ctx.button("Тазалау", () => { run.reset(); sel = new Set(); clear(); upd(); });
    function upd() {
      const mx = max(1, ...heat), exact2 = sel.size === good.size && [...sel].every((i) => good.has(i)); m0.set(sel.size / all); m.el.hidden = !N; run.el.disabled = !sel.size;
      B.forEach((b, i) => { b.setAttribute("aria-pressed", String(sel.has(i))); b.classList.toggle("is-good", ctx.solved && good.has(i)); b.classList.toggle("is-now", i === lastC && N < 60); b.firstChild.style.opacity = N ? (.12 + .5 * heat[i] / mx).toFixed(3) : 0; });
      fc.set("k", "Белгіленгені", `${sel.size} / ${all}`, ctx.solved ? (exact2 ? "is-ok" : "") : ""); fc.set("N", "Лақтыру саны", N ? fmt(N, 0) : null); ctx.note(!sel.size ? `Барлық ${all} нәтиже тең мүмкіндікті. Қолайлы ұяшықтарды түртіп белгіле.` : N ? "Әр лақтыру бір ұяшыққа түседі. Жиілік белгіленген ұяшықтардың үлесіне жақындайды." : ctx.solved && !exact2 ? "Жиегі үзік сызықты ұяшықтар - қолайлы нәтижелер. Өзіңдікімен салыстыр." : "Енді лақтырып, жиілікпен салыстыр.");
    }
    ctx.on("reveal", upd); ctx.describe(`${nr} жол, ${nc} баған, барлығы ${all} тең мүмкіндікті нәтиже.`); clear(); upd();
    return { measure: () => m0.value, pick: (l) => { sel = new Set(l); clear(); upd(); } };
  };

  /** Санау ағашы: әр орынға қанша таңдау барын деңгей-деңгеймен ашады. */
  KINDS.tree.count = (p, ctx) => {
    const W = p.words, K = W[0].length, A = p.alpha, nAll = W.length, lv = []; for (let k = 0; k <= K; k++) { const mp = new Map(); W.forEach((w, i) => { const s = w.slice(0, k); if (!mp.has(s)) mp.set(s, [i, i]); mp.get(s)[1] = i; }); lv.push([...mp].map(([s, r]) => ({ s, a: r[0], b: r[1] }))); }
    let i = 0, grow = 1, sel = -1; const P = ctx.plane({ win: [0, 1, 0, 1], grid: false, fixed: true, ratio: ctx.phone ? clamp(.5 + nAll * .016, .8, 1.35) : clamp(.32 + nAll * .008, .44, .78), minH: 230, maxH: 560 }), q = pen(P), m = meter(ctx, { label: "Жапырақ саны", nd: 0, exact: p.ex || null }), fc = facts(ctx), ch = (s) => (A ? A[s.charCodeAt(s.length - 1) - 48] : s[s.length - 1]), word = (s) => (A ? [...s].map((z) => A[z.charCodeAt(0) - 48]).join("") : s);
    const st = stepper(ctx, { n: K, first: "Бірінші орын", next: "Келесі орын", show: (k) => (k ? `${k}-орын` : ""), on: (k, was) => { i = k; sel = -1; upd(); if (k > was) tween(ctx, 900, (t) => { grow = t; }); else grow = 1; } });
    const kids = (k) => { const c = lv[k].map((a) => lv[k + 1].filter((b) => b.a >= a.a && b.b <= a.b).length); return c.every((v) => v === c[0]) ? String(c[0]) : `${min(...c)}-${max(...c)}`; };
    function upd() { m.set(i ? lv[i].length : NaN); const f = range(i, (k) => kids(k)); fc.set("f", "Таңдаулар", i ? (f.every((s) => /^\d+$/.test(s)) ? `${f.join(" · ")} = ${lv[i].length}` : `орын сайын ${f.join(", ")}; барлығы ${lv[i].length}`) : null); fc.set("w", "Белгіленген жол", sel >= 0 ? word(W[sel]) : null); ctx.note(!i ? "Бірінші орынға неше таңдау бар? Ағашты бір-бір деңгейден өсір." : i < K ? `Әр бұтақ келесі орында тағы ${kids(i).replace("-", "-тен ") + (kids(i).includes("-") ? "-ке дейін" : "")} тармақталады.`.replace(/(\d+) тармақталады/, (_, z) => `${kz(+z, 0)} тармақталады`) : "Жапырақтардың әрқайсысы - бір нұсқа. Жапырақты түртсең, оған апаратын жол белгіленеді."); }
    const pos = (k, e) => { const kx = P.k, l = 22 * kx, r = (P.phone ? 40 : 60) * kx, t = 12 * kx, H = P.H - 24 * kx; return [l + (P.W - l - r) * k / K, t + H * ((e.a + e.b + 1) / 2) / nAll]; };
    P.onDraw(() => {
      const k0 = P.k, gap = (P.H - 24 * k0) / nAll, C = ["main", "two", "three", "four"];
      for (let k = 0; k < i; k++) lv[k + 1].forEach((b) => { const a = lv[k].find((e) => e.a <= b.a && e.b >= b.b), A0 = pos(k, a), B0 = pos(k + 1, b), t = k === i - 1 ? grow : 1, on = sel >= 0 && b.a <= sel && b.b >= sel, L = []; for (let j = 0; j <= 10 * t + 1e-9; j++) { const u = j / 10; L.push([mix(A0[0], B0[0], u), mix(A0[1], B0[1], u * u * (3 - 2 * u))]); } q.line(L, { c: on ? "main" : "soft", w: on ? 4 : k === 0 ? 2.2 : 1.4, a: on ? 1 : sel >= 0 ? .3 : .7, free: true }); });
      for (let k = 0; k <= i; k++) { if (k === i && grow < .96 && i) break; const vis = (P.H - 24 * k0) / lv[k].length; lv[k].forEach((e) => { const [x, y] = pos(k, e), on = sel >= 0 && e.a <= sel && e.b >= sel; if (!k) { q.disc(x, y, 6 * k0, { fill: "ink" }); return; } if (vis > 13 * k0) { const r = min(13 * k0, vis * .46); q.disc(x, y, r, { fill: "bg", c: on ? "main" : C[(k - 1) % 4], w: on ? 3 : 1.8 }); q.text(x, y, ch(e.s), { fs: min(15, r / k0 * 1.25), halo: false, b: 700 }); } else q.disc(x, y, max(1.6, min(4, vis * .4)), { fill: on ? "main" : C[(k - 1) % 4] }); if (k === K && gap > 12 * k0) q.text(x + (vis > 13 * k0 ? 18 : 9) * k0, y, word(e.s), { fs: min(14, gap / k0 * .9), al: "left", b: 600, c: on ? "main" : "soft" }); }); }
    });
    P.el.addEventListener("click", (e) => { if (i < K) return; const r = P.el.getBoundingClientRect(), j = clamp(floor((e.clientY - r.top - 12 * P.k) / (P.H - 24 * P.k) * nAll), 0, nAll - 1); sel = sel === j ? -1 : j; upd(); ctx.redraw(); });
    ctx.describe(`Санау ағашы: ${K} орын, ${nAll} нұсқа.`); upd();
    return { measure: () => m.value, steps: st };
  };
})();
