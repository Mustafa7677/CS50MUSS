/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* «Есептің суреті», кеңістік (kind "space"): дене, айналу денесі, бет, ағын, қисық, жазықтық. Дерегін tools/math_taldau/pic3d.py жасайды, нұсқаулық: docs/MATH-TALDAU-SURET-3D.md.
   1-4 бөлімдер DOM-сыз таза геометрия: tests/academy/math_taldau_pic3d_test.py дәл осы кодпен дененің көлемін өлшеп, sympy-дің дәл жауабымен салыстырады. */
(function () {
  "use strict";
  const HAS_DOM = typeof window !== "undefined" && typeof document !== "undefined";
  const M = HAS_DOM ? window.CS50KZ_MATH : require("./math-course.js");
  if (!M) return;

  /* =====================================================================
   *  1. Өрнек: жолдан (a, b, c) => сан функциясы
   * ===================================================================== */
  const PI2 = 2 * Math.PI, abs = Math.abs, max = Math.max, min = Math.min, hyp = Math.hypot;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const sqrt0 = (v) => (v > 0 ? Math.sqrt(v) : v > -1e-9 ? 0 : NaN);              // шекарада 4-x² = -1e-16 болып кетсе де, түбірі бар
  const unit1 = (f) => (v) => f(abs(v) > 1 && abs(v) < 1 + 1e-9 ? Math.sign(v) : v);
  const FN1 = { sin: Math.sin, cos: Math.cos, tan: Math.tan, exp: Math.exp, ln: Math.log, abs: Math.abs, atan: Math.atan, asin: unit1(Math.asin), acos: unit1(Math.acos), sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, sqrt: sqrt0 };
  const kids = (n) => [n.l, n.r, n.x].concat(n.a || []).filter(Boolean), some = (n, f) => f(n) || kids(n).some((c) => some(c, f));
  const fixed = (n) => !some(n, (c) => c.t === "var"), pw = (b, p) => (b < 0 && b > -1e-9 && p > 0 ? 0 : Math.pow(b, p));
  function comp(n, vars) {
    if (n.t === "num" || n.t === "const") { const v = n.v; return () => v; }
    if (n.t === "var") { const i = vars.indexOf(n.n); return [(a) => a, (a, b) => b, (a, b, c) => c][i]; }
    if (fixed(n)) { const v = raw(n, vars)(0, 0, 0); return () => v; }
    return raw(n, vars);
  }
  function raw(n, vars) {
    const of = (c) => comp(c, vars);
    if (n.t === "neg") { const f = of(n.x); return (a, b, c) => -f(a, b, c); }
    if (n.t === "bin") {
      const f = of(n.l), g = of(n.r), p = n.op === "^" && fixed(n.r) ? g(0, 0, 0) : null;
      if (n.op === "+") return (a, b, c) => f(a, b, c) + g(a, b, c);
      if (n.op === "-") return (a, b, c) => f(a, b, c) - g(a, b, c);
      if (n.op === "*") return (a, b, c) => f(a, b, c) * g(a, b, c);
      if (n.op === "/") return (a, b, c) => f(a, b, c) / g(a, b, c);
      if (p === 2) return (a, b, c) => { const v = f(a, b, c); return v * v; };
      if (p === .5) return (a, b, c) => sqrt0(f(a, b, c));
      return (a, b, c) => pw(f(a, b, c), g(a, b, c));
    }
    const as = (n.a || [n.x]).map(of), f0 = as[0], F1 = FN1[n.f];
    if (F1) return (a, b, c) => F1(f0(a, b, c));
    const env = {}, F = M.compile(n.t === "fact" ? { t: "fact", x: { t: "var", n: "q0" } } : { t: "call", f: n.f, a: as.map((_, i) => ({ t: "var", n: "q" + i })) });
    return (a, b, c) => { for (let i = 0; i < as.length; i++) env["q" + i] = as[i](a, b, c); return F(env); };
  }
  const tree = (src, vars) => M.parse(String(src), { vars, long: true });
  /** fn("4-x^2-y^2", ["x", "y"]) -> (x, y) => сан. bent - ішінде сынық функция бар (|x|, min, max): тор сол жерден бөлінеді. */
  function fn(src, vars) {
    if (typeof src === "number") return Object.assign(() => src, { bent: false });
    const t = tree(src, vars), f = comp(t, vars);
    return Object.assign((a, b, c) => f(a, b, c), { bent: some(t, (n) => n.t === "call" && /^(abs|min|max|sign|floor|ceil|round|trunc)$/.test(n.f)) });
  }
  const num = (src) => (typeof src === "number" ? src : comp(tree(src, []), [])(0, 0, 0));

  /* Комплекс мән: |f(z)| беті мен шегерім үшін */
  const cx = {
    "+": (a, b) => [a[0] + b[0], a[1] + b[1]], "-": (a, b) => [a[0] - b[0], a[1] - b[1]], "*": (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]],
    "/": (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; },
    exp: (a) => { const r = Math.exp(a[0]); return [r * Math.cos(a[1]), r * Math.sin(a[1])]; }, ln: (a) => [Math.log(hyp(a[0], a[1])), Math.atan2(a[1], a[0])],
    sin: (a) => [Math.sin(a[0]) * Math.cosh(a[1]), Math.cos(a[0]) * Math.sinh(a[1])], cos: (a) => [Math.cos(a[0]) * Math.cosh(a[1]), -Math.sin(a[0]) * Math.sinh(a[1])],
    sinh: (a) => [Math.sinh(a[0]) * Math.cos(a[1]), Math.cosh(a[0]) * Math.sin(a[1])], cosh: (a) => [Math.cosh(a[0]) * Math.cos(a[1]), Math.sinh(a[0]) * Math.sin(a[1])]
  };
  cx.tan = (a) => cx["/"](cx.sin(a), cx.cos(a)); cx.cot = (a) => cx["/"](cx.cos(a), cx.sin(a)); cx.sqrt = (a) => cx["^"](a, [.5, 0]);
  cx["^"] = (a, b) => {
    if (b[1] === 0 && Number.isInteger(b[0]) && abs(b[0]) < 40) { let r = [1, 0]; for (let i = 0; i < abs(b[0]); i++) r = cx["*"](r, a); return b[0] < 0 ? cx["/"]([1, 0], r) : r; }
    return a[0] || a[1] ? cx.exp(cx["*"](b, cx.ln(a))) : [0, 0];
  };
  function cfn(src) {
    const go = (n) => {
      if (n.t === "num" || n.t === "const") { const v = [n.v, 0]; return () => v; }
      if (n.t === "var") return n.n === "i" ? () => [0, 1] : (z) => z;
      if (n.t === "neg") { const f = go(n.x); return (z) => { const a = f(z); return [-a[0], -a[1]]; }; }
      if (n.t === "bin") { const f = go(n.l), g = go(n.r), op = cx[n.op]; return (z) => op(f(z), g(z)); }
      const f = go(n.a[0]), op = cx[n.f];
      if (!op) throw new Error("Комплекс функция белгісіз: " + n.f);
      return (z) => op(f(z));
    };
    return go(tree(src, ["z", "i"]));
  }

  /* =====================================================================
   *  2. Облыс: интегралдың дәл сол шектері. Тізім ішкісінен сыртқысына қарай: [["z","0","4-x^2-y^2"], ["y",…], ["x",…]]
   * ===================================================================== */
  /** (сыртқы a, ортаңғы b, ішкі c) -> кеңістік нүктесі. xyz: декарт; cyl: r, бұрыш, ось; sph: rho, phi (Oz-тен), theta; aff: o + u·e1 + v·e2 + w·e3 */
  function placer(d, vs) {
    const at = (n) => vs.indexOf(n), get = (i) => (i === 2 ? (a) => a : i === 1 ? (a, b) => b : (a, b, c) => c);
    if (d.c === "aff") { const [o, e1, e2, e3] = d.e; return (a, b, c, q) => { for (let i = 0; i < 3; i++) q[i] = o[i] + a * e1[i] + b * e2[i] + c * e3[i]; return q; }; }
    if (d.c === "cyl") {
      const ax = d.ax || "z", r = get(at("r")), h = get(at(ax)), t = get(vs.findIndex((v) => v !== "r" && v !== ax)), k = { z: [0, 1, 2], x: [1, 2, 0], y: [0, 2, 1] }[ax], o = d.o || [0, 0, 0];
      return (a, b, c, q) => { const R = r(a, b, c), T = t(a, b, c); q[k[0]] = R * Math.cos(T) + o[k[0]]; q[k[1]] = R * Math.sin(T) + o[k[1]]; q[k[2]] = h(a, b, c); return q; };
    }
    if (d.c === "sph") {
      const R = get(at("rho")), F = get(at("phi")), T = get(at("theta")), o = d.o || [0, 0, 0];
      return (a, b, c, q) => { const r = R(a, b, c), f = F(a, b, c), t = T(a, b, c), s = r * Math.sin(f); q[0] = o[0] + s * Math.cos(t); q[1] = o[1] + s * Math.sin(t); q[2] = o[2] + r * Math.cos(f); return q; };
    }
    const X = get(at("x")), Y = get(at("y")), Z = get(at("z"));
    return (a, b, c, q) => { q[0] = X(a, b, c); q[1] = Y(a, b, c); q[2] = Z(a, b, c); return q; };
  }
  const ANGLE = (d, v) => d.c === "sph" ? v !== "rho" : d.c === "cyl" ? v !== "r" && v !== (d.ax || "z") : false;
  function region(d, part) {
    const vs = part.map((l) => l[0]), [v0, v1, v2] = vs, B = [1, 2].map((i) => fn(part[1][i], [v2])), C = [1, 2].map((i) => fn(part[0][i], [v2, v1]));
    return { d, vs, a0: num(part[2][1]), a1: num(part[2][2]), b0: B[0], b1: B[1], c0: C[0], c1: C[1], P: placer(d, vs), round: vs.map((v) => ANGLE(d, v)), bentB: B[0].bent || B[1].bent, bentC: C[0].bent || C[1].bent };
  }

  /* ---------- Түйіндер: доға ұзындығы бойынша біркелкі, сынық нүктелерде міндетті ---------- */
  /** g(t) функциясының сынатын жерлері (|x|, min, max). Тегіс жерде көлбеу айырымы қадаммен бірге кемиді, сынықта кемімейді. */
  function kinks(g, a, b) {
    const N = 192, h = (b - a) / N, out = [], v = [];
    for (let i = 0; i <= N; i++) v.push(g(a + i * h));
    const top = max(...v.filter(isFinite).map(abs), 1e-9), tilt = (t, e) => (g(t + e) - g(t)) / e;
    for (let i = 1; i < N; i++) {
      const jump = abs(v[i + 1] - 2 * v[i] + v[i - 1]);
      if (!(jump > 1e-6 * top) || jump < abs(v[i + 2 > N ? N : i + 2] - 2 * v[i + 1] + v[i]) || jump <= abs(v[i] - 2 * v[i - 1] + v[max(0, i - 2)])) continue;
      let lo = a + (i - 1) * h, hi = a + (i + 1) * h;
      for (let k = 0; k < 40 && hi - lo > 1e-12 * (b - a); k++) {                 // екі жақтағы жанаманың қиылысуы
        const e = (hi - lo) / 8, s0 = tilt(lo, e), s1 = tilt(hi, -e), t = abs(s0 - s1) < 1e-12 ? NaN : (g(hi) - g(lo) - s1 * hi + s0 * lo) / (s0 - s1);
        if (!(t > lo && t < hi)) break;
        const w = (hi - lo) / 6; lo = max(lo, t - w); hi = min(hi, t + w);
      }
      const t = (lo + hi) / 2, e = h / 64, J = abs(tilt(t, e) - tilt(t, -e)), big = abs(tilt(t, h) - tilt(t, -h));
      if (hi - lo < 1e-7 * (b - a) && J > .35 * big && J > 1e-6 * top / (b - a) && t - a > 1e-6 * (b - a) && b - t > 1e-6 * (b - a)) out.push(t);
    }
    return out.filter((t, i) => !i || t - out[i - 1] > 1e-6 * (b - a));
  }
  /** track(t, q) - q-ға нүктелер жазады (3 саннан); [a;b] кесіндісін N бөлікке сол нүктелердің ең ұзын жолы бойынша бөледі.
      even - сынықтар арасы тең санға бөлінеді (барлық қатарда сынық бір нөмірде тұруы керек болса). */
  function nodes(track, a, b, N, cuts, even) {
    const edge = [a].concat(cuts || [], [b]), Q = 48, segs = [], cur = [], prev = [];
    let total = 0;
    for (let s = 0; s + 1 < edge.length; s++) {
      const s0 = edge[s], s1 = edge[s + 1], T = [s0], L = [0];
      prev.length = 0; track(s0, prev);
      for (let q = 1; q <= Q; q++) {                                              // шетінде түбір болса, туынды шексіз: сынақ нүктелері шетке жиі түседі
        const t = q === Q ? s1 : s0 + (s1 - s0) * (1 - Math.cos(Math.PI * q / Q)) / 2;
        cur.length = 0; track(t, cur);
        let d = 0;
        for (let k = 0; k < cur.length; k += 3) { const w = hyp(cur[k] - prev[k], cur[k + 1] - prev[k + 1], cur[k + 2] - prev[k + 2]); if (w > d) d = w; }
        T.push(t); L.push(L[q - 1] + d);
        for (let k = 0; k < cur.length; k++) prev[k] = cur[k];
      }
      const len = L[Q];
      for (let q = 0; q <= Q; q++) L[q] = len > 0 ? .8 * L[q] / len + .2 * (T[q] - s0) / (s1 - s0 || 1) : q / Q;
      segs.push({ T, L, len }); total += len;
    }
    const left = N - 2 * segs.length, out = [a], cut = [];
    let used = 0, acc = 0;
    segs.forEach((g, s) => {
      acc += total > 0 && !even ? g.len / total : 1 / segs.length;
      const n = s === segs.length - 1 ? N - used : 2 + max(0, Math.round(left * acc) - (used - 2 * s));
      used += n;
      for (let i = 1, q = 1; i <= n; i++) {
        const w = i / n;
        while (q < Q && g.L[q] < w) q++;
        const d = g.L[q] - g.L[q - 1];
        out.push(i === n ? g.T[Q] : g.T[q - 1] + (g.T[q] - g.T[q - 1]) * (d > 0 ? (w - g.L[q - 1]) / d : 0));
      }
      if (s < segs.length - 1) cut.push(used);
    });
    return { t: out, cut };
  }

  const FR = [.18, .5, .82];
  /** Облыстың түйіндері: сыртқы a[i], әр a үшін ортаңғы b[i][j]. Ішкі шектері freeze берілсе, сол a мәнінде қатырылады (бір қабат). */
  function lattice(R, NU, NV) {
    const q = [0, 0, 0], put = (a, b, c, o) => { R.P(a, b, c, q); o.push(q[0], q[1], q[2]); };
    const line = (a, o) => { const b0 = R.b0(a), b1 = R.b1(a); for (const b of [b0, (b0 + b1) / 2, b1]) { put(a, b, R.c0(a, b), o); put(a, b, R.c1(a, b), o); } };
    let cutsA = [];
    if (R.bentB) cutsA = cutsA.concat(kinks(R.b0, R.a0, R.a1), kinks(R.b1, R.a0, R.a1));
    if (R.bentC) for (const C of [R.c0, R.c1]) {                                   // z = |x| сияқты: сынық барлық b-да бір a-да тұрса, сыртқы түйін
      const ks = FR.map((f) => kinks((a) => C(a, R.b0(a) + f * (R.b1(a) - R.b0(a))), R.a0, R.a1));
      ks[0].forEach((t) => { if (ks.every((k) => k.some((u) => abs(u - t) < 1e-4 * (R.a1 - R.a0)))) cutsA.push(t); });
    }
    cutsA = cutsA.sort((p, r) => p - r).filter((t, i, s) => !i || t - s[i - 1] > 1e-5 * (R.a1 - R.a0)).slice(0, 6);
    const A = nodes(line, R.a0, R.a1, NU, cutsA), rows = [];
    const near = 1e-6, inner = A.t.map((a) => {
      if (!R.bentC) return [];
      const b0 = R.b0(a), b1 = R.b1(a), w = b1 - b0;
      return abs(w) < 1e-9 ? [] : kinks((b) => R.c1(a, b), b0, b1).concat(kinks((b) => R.c0(a, b), b0, b1)).sort((p, r) => p - r).filter((t, i, k) => !i || t - k[i - 1] > near * abs(w));
    });
    const cnt = {}; inner.forEach((k) => { cnt[k.length] = (cnt[k.length] || 0) + 1; });
    const mode = +Object.keys(cnt).sort((p, r) => cnt[r] - cnt[p])[0] || 0, use = mode > 0 && mode < 4;
    if (use) inner.forEach((k, i) => {                                             // екі сынық қосылған не шетке шыққан қатар көршісінің жылжыған сынықтарын алады
      if (k.length === mode) return;
      let j = -1;
      for (let d = 1; d < inner.length && j < 0; d++) for (const t of [i - d, i + d]) if (inner[t] && inner[t].length === mode && cnt[mode]) { j = t; break; }
      inner[i] = Object.assign(inner[j].slice(), { borrowed: true });
    });
    A.t.forEach((a, i) => {
      const b0 = R.b0(a), b1 = R.b1(a);
      if (abs(b1 - b0) < 1e-12) { rows.push(new Array(NV + 1).fill(b0)); return; }
      const cuts = use ? inner[i].map((t) => clamp(t, min(b0, b1), max(b0, b1))) : [];
      rows.push(nodes((b, o) => { put(a, b, R.c0(a, b), o); put(a, b, R.c1(a, b), o); }, b0, b1, NV, cuts, use).t);
    });
    return { a: A.t, cutA: A.cut, rows, cutB: use ? Array.from({ length: mode }, (_, i) => Math.round(NV * (i + 1) / (mode + 1))) : [] };
  }

  /* =====================================================================
   *  3. Тұйық тор: облыстың алты жағы дәнекерленеді, тігістері жойылады, қырлары табылады
   * ===================================================================== */
  const bins = (n, cut) => { const g = []; for (let i = 0, k = 0; i < n; i++) { while (k < cut.length && cut[k] <= i) k++; g.push(k); } return g; };
  function sheet(nu, nv, at, flip, id, gu, gv) {
    const p = new Float64Array((nu + 1) * (nv + 1) * 3), q = [0, 0, 0];
    for (let i = 0, k = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { at(i, j, q); p[k++] = q[0]; p[k++] = q[1]; p[k++] = q[2]; }
    return { nu, nv, p, flip, id, gu: gu || bins(nu, []), gv: gv || bins(nv, []) };
  }
  /** Облыс шекарасының алты жағы (кейбірі нүктеге не сызыққа жиналуы мүмкін: оларды weave өзі тастайды). */
  function shell(R, NU, NV, NW, base) {
    const G = lattice(R, NU, NV), nw = R.round[0] ? NW : 1, A = G.a, B = G.rows, gu = bins(NU, G.cutA), gv = bins(NV, G.cutB), P = R.P, c = (a, b, w) => { const lo = R.c0(a, b), hi = R.c1(a, b); return w === 0 ? lo : w === 1 ? hi : lo + w * (hi - lo); };
    return [
      sheet(NU, NV, (i, j, q) => P(A[i], B[i][j], c(A[i], B[i][j], 0), q), true, base, gu, gv),
      sheet(NU, NV, (i, j, q) => P(A[i], B[i][j], c(A[i], B[i][j], 1), q), false, base + 1, gu, gv),
      sheet(NU, nw, (i, k, q) => P(A[i], B[i][0], c(A[i], B[i][0], k / nw), q), false, base + 2, gu),
      sheet(NU, nw, (i, k, q) => P(A[i], B[i][NV], c(A[i], B[i][NV], k / nw), q), true, base + 3, gu),
      sheet(NV, nw, (j, k, q) => P(A[0], B[0][j], c(A[0], B[0][j], k / nw), q), true, base + 4, gv),
      sheet(NV, nw, (j, k, q) => P(A[NU], B[NU][j], c(A[NU], B[NU][j], k / nw), q), false, base + 5, gv)
    ];
  }
  /** Жақтардың оң бағыты сыртқа қарай ма: (a, b, c) үштігінің Якобиан таңбасы. */
  function hand(R) {
    const s = (R.a0 + R.a1) / 2 + .013 * (R.a1 - R.a0), b0 = R.b0(s), b1 = R.b1(s), t = b0 + .47 * (b1 - b0), w0 = R.c0(s, t), w1 = R.c1(s, t), w = w0 + .53 * (w1 - w0), e = 1e-5, d = [];
    [[e, 0, 0], [0, e, 0], [0, 0, e]].forEach(([p, r, u]) => { const x = R.P(s + p, t + r, w + u, []), y = R.P(s - p, t - r, w - u, []); d.push([x[0] - y[0], x[1] - y[1], x[2] - y[2]]); });
    return det(d[0], d[1], d[2]) < 0;
  }
  const det = (a, b, c) => a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);

  const W17 = 131072;
  /** Жақтарды бір торға тігу. Қайтарады: { p, tri (өлшеуге), pos, nor, uv, idx (салуға), cells, lines (қырлар), rim (ашық шеттер), closed, lo, hi } */
  function weave(faces, o) {
    const lo = [1 / 0, 1 / 0, 1 / 0], hi = [-1 / 0, -1 / 0, -1 / 0];
    faces.forEach((f) => { for (let i = 0; i < f.p.length; i++) { const v = f.p[i], k = i % 3; if (v !== v) continue; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; } });
    const size = max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2], 1e-9), e = size * 1.0173e-5, seen = new Map(), p = [];
    const weld = (x, y, z) => {
      const key = (Math.round((x - lo[0]) / e) * W17 + Math.round((y - lo[1]) / e)) * W17 + Math.round((z - lo[2]) / e);
      let id = seen.get(key);
      if (id === undefined) { id = p.length / 3; p.push(x, y, z); seen.set(key, id); }
      return id;
    };
    // үшбұрыштар: ta, tb, tc - түйін, tg - тегіс топ, tq - ұяшығы
    let ta = [], tb = [], tc = [], tg = [], tq = [];
    const cells = [], uvOf = new Map(), d2 = (i, j) => { const x = p[3 * i] - p[3 * j], y = p[3 * i + 1] - p[3 * j + 1], z = p[3 * i + 2] - p[3 * j + 2]; return x * x + y * y + z * z; };
    faces.forEach((f) => {
      const { nu, nv } = f, id = new Int32Array((nu + 1) * (nv + 1));
      for (let i = 0; i < id.length; i++) { const x = f.p[3 * i]; id[i] = x === x && f.p[3 * i + 1] === f.p[3 * i + 1] && f.p[3 * i + 2] === f.p[3 * i + 2] ? weld(x, f.p[3 * i + 1], f.p[3 * i + 2]) : -1; }
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        const k = i * (nv + 1) + j, a = id[k], b = id[k + nv + 1], c = id[k + nv + 2], d = id[k + 1];
        if (a < 0 || b < 0 || c < 0 || d < 0) continue;
        const g = f.id * 64 + f.gu[i] * 8 + f.gv[j], q = cells.length, tri = (x, y, z) => { if (x === y || y === z || x === z) return; ta.push(x); if (f.flip) { tb.push(z); tc.push(y); } else { tb.push(y); tc.push(z); } tg.push(g); tq.push(q); };
        if (a === c || b === d) continue;                                          // нүктеге не сызыққа жиналған ұяшық
        const x = d2(a, c), y = d2(b, d), ac = abs(x - y) > 1e-6 * (x + y) ? x < y : min(a, c) < min(b, d);   // көшірме жақтарда диагональ бірдей шығады
        if (ac) { tri(a, b, c); tri(a, c, d); } else { tri(a, b, d); tri(b, c, d); }
        cells.push(f.flip ? [a, d, c, b] : [a, b, c, d]);
        if (o && o.uv) { const uv = (n, x, y) => { if (!uvOf.has(n)) uvOf.set(n, [x, y]); }; uv(a, i / nu, j / nv); uv(b, (i + 1) / nu, j / nv); uv(c, (i + 1) / nu, (j + 1) / nv); uv(d, i / nu, (j + 1) / nv); }
      }
    });
    // тігіс: беттескен қарама-қарсы үшбұрыштар (phi = 0 мен 2π, екі бөліктің ортақ қабырғасы) бірін-бірі жояды
    const twin = new Map(), dead = new Uint8Array(ta.length);
    let cut = 0;
    for (let i = 0; i < ta.length; i++) {
      const a = ta[i], b = tb[i], c = tc[i], x = min(a, b, c), z = max(a, b, c), y = a + b + c - x - z, key = (x * W17 + y) * W17 + z, odd = (a === x && b === y) || (b === x && c === y) || (c === x && a === y) ? 1 : -1, w = twin.get(key);
      if (w !== undefined && w.s === -odd) { dead[i] = dead[w.i] = 1; cut += 2; twin.delete(key); } else twin.set(key, { i, s: odd });
    }
    if (cut) { const keep = (s) => s.filter((_, i) => !dead[i]); ta = keep(ta); tb = keep(tb); tc = keep(tc); tg = keep(tg); tq = keep(tq); }
    const n = ta.length, tri = new Int32Array(3 * n), N = new Float64Array(3 * n), live = new Set(tq);
    for (let i = 0; i < n; i++) {
      const a = 3 * ta[i], b = 3 * tb[i], c = 3 * tc[i], ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = hyp(x, y, z) || 1;
      tri[3 * i] = ta[i]; tri[3 * i + 1] = tb[i]; tri[3 * i + 2] = tc[i]; N[3 * i] = x / l; N[3 * i + 1] = y / l; N[3 * i + 2] = z / l;
    }
    const geo = { p: Float64Array.from(p), tri, lo, hi, size };
    if (o && o.bare) return geo;
    // қабырғалар: екі жағындағы үшбұрыштары
    const ed = new Map(), dirs = new Map();
    let odd = 0;
    for (let i = 0; i < 3 * n; i++) {
      const a = tri[i], b = tri[i % 3 === 2 ? i - 2 : i + 1], key = a < b ? a * W17 + b : b * W17 + a, w = ed.get(key), t = (i / 3) | 0;
      if (w) w.push(t); else ed.set(key, [t]);
      dirs.set(key, (dirs.get(key) || 0) + (a < b ? 1 : -1));
    }
    dirs.forEach((v) => { if (v) odd++; });
    // нормаль: бір топтың көршілері және жазыққа жуық қиылысқандары бірге тегістеледі, өткір қыр бөлек қалады
    const start = new Int32Array(p.length / 3 + 1), list = new Int32Array(3 * n);
    for (let i = 0; i < 3 * n; i++) start[tri[i] + 1]++;
    for (let i = 1; i < start.length; i++) start[i] += start[i - 1];
    const fill = start.slice();
    for (let i = 0; i < 3 * n; i++) list[fill[tri[i]]++] = i;
    const pos = [], nor = [], uv = [], src = [], idx = new Uint32Array(3 * n), made = new Array(start.length - 1);
    const corner = (i) => { const t = 3 * ((i / 3) | 0), a = 3 * tri[i], b = 3 * tri[t + (i + 1) % 3], c = 3 * tri[t + (i + 2) % 3], ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2]; return Math.acos(clamp((ux * vx + uy * vy + uz * vz) / (hyp(ux, uy, uz) * hyp(vx, vy, vz) || 1), -1, 1)); };
    const ang = new Float64Array(3 * n);
    for (let i = 0; i < 3 * n; i++) ang[i] = corner(i);
    for (let i = 0; i < 3 * n; i++) {
      const v = tri[i], t = 3 * ((i / 3) | 0), g = tg[t / 3];
      let x = 0, y = 0, z = 0;
      for (let k = start[v]; k < start[v + 1]; k++) {
        const s = (list[k] / 3) | 0, dt = N[t] * N[3 * s] + N[t + 1] * N[3 * s + 1] + N[t + 2] * N[3 * s + 2];
        if (tg[s] === g ? dt > .35 : dt > .9) { const w = ang[list[k]]; x += w * N[3 * s]; y += w * N[3 * s + 1]; z += w * N[3 * s + 2]; }
      }
      const l = hyp(x, y, z) || 1; x /= l; y /= l; z /= l;
      const had = made[v] || (made[v] = []);
      let w = had.find((k) => nor[3 * k] * x + nor[3 * k + 1] * y + nor[3 * k + 2] * z > .9995);
      if (w === undefined) { w = pos.length / 3; had.push(w); pos.push(p[3 * v], p[3 * v + 1], p[3 * v + 2]); nor.push(x, y, z); src.push(v); if (o && o.uv) { const q = uvOf.get(v) || [0, 0]; uv.push(q[0], q[1]); } }
      idx[i] = w;
    }
    // қыр: екі топтың шекарасында бүгілген жер; rim: ашық беттің шеті
    const crease = [], rim = [];
    ed.forEach((w, key) => {
      const a = Math.floor(key / W17), b = key % W17;
      if (w.length === 1) { rim.push(dirs.get(key) > 0 ? [a, b] : [b, a]); return; }
      if (w.length === 2) { const s = 3 * w[0], t = 3 * w[1]; if (tg[w[0]] !== tg[w[1]] && N[s] * N[t] + N[s + 1] * N[t + 1] + N[s + 2] * N[t + 2] < .94) crease.push([a, b]); return; }
      crease.push([a, b]);
    });
    return Object.assign(geo, { pos: Float32Array.from(pos), nor: Float32Array.from(nor), uv: Float32Array.from(uv), idx, src: Int32Array.from(src), cells: cells.filter((_, i) => live.has(i)), lines: chain(crease, p), rim: chain(rim, p), closed: odd === 0 });
  }
  /** Кесінділерді үзіліссіз сызыққа тізу: штрих үзілмейді, контурдың бағыты сақталады. */
  function chain(segs, p) {
    const at = new Map(), used = new Uint8Array(segs.length), out = [];
    segs.forEach(([a, b], i) => { [a, b].forEach((v) => { const l = at.get(v); if (l) l.push(i); else at.set(v, [i]); }); });
    const walk = (v, i) => {
      const line = [v], back = segs[i][0] !== v;
      for (;;) {
        used[i] = 1; v = segs[i][0] === v ? segs[i][1] : segs[i][0]; line.push(v);
        const next = at.get(v);
        if (next.length !== 2) break;
        i = used[next[0]] ? next[1] : next[0];
        if (used[i]) break;
      }
      if (back) line.reverse();
      const f = new Float64Array(3 * line.length);
      line.forEach((w, k) => { f[3 * k] = p[3 * w]; f[3 * k + 1] = p[3 * w + 1]; f[3 * k + 2] = p[3 * w + 2]; });
      out.push(f);
    };
    at.forEach((l, v) => { if (l.length !== 2) l.forEach((i) => { if (!used[i]) walk(v, i); }); });
    segs.forEach((s, i) => { if (!used[i]) walk(s[0], i); });
    return out;
  }
  /** Денені салу: d.p - бөліктер. N - бір бағыттағы бөлік саны. */
  function solid(d, N, o) {
    let faces = [];
    d.p.forEach((part, k) => {
      const R = region(d, part), NV = R.round[1] ? Math.round(N * 1.25 / 2) * 2 : N, NU = R.round[2] ? Math.round(N * 1.25 / 2) * 2 : N, f = shell(R, NU, NV, max(8, Math.round(N * 1.25 / 2) * 2), 8 * k);
      if (hand(R)) f.forEach((s) => { s.flip = !s.flip; });
      faces = faces.concat(f);
    });
    return weave(faces, o);
  }

  /* =====================================================================
   *  4. Өлшеу: көлем, аудан, қима. Бәрі салынған тордың өзінен
   * ===================================================================== */
  function volume(g) {
    const { p, tri } = g, o = [(g.lo[0] + g.hi[0]) / 2, (g.lo[1] + g.hi[1]) / 2, (g.lo[2] + g.hi[2]) / 2];
    let s = 0;
    for (let i = 0; i < tri.length; i += 3) {
      const a = 3 * tri[i], b = 3 * tri[i + 1], c = 3 * tri[i + 2], ax = p[a] - o[0], ay = p[a + 1] - o[1], az = p[a + 2] - o[2], bx = p[b] - o[0], by = p[b + 1] - o[1], bz = p[b + 2] - o[2], qx = p[c] - o[0], qy = p[c + 1] - o[1], qz = p[c + 2] - o[2];
      s += ax * (by * qz - bz * qy) - ay * (bx * qz - bz * qx) + az * (bx * qy - by * qx);
    }
    return s / 6;
  }
  function area(g) {
    const { p, tri } = g;
    let s = 0;
    for (let i = 0; i < tri.length; i += 3) {
      const a = 3 * tri[i], b = 3 * tri[i + 1], c = 3 * tri[i + 2], ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
      s += hyp(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
    }
    return s / 2;
  }
  const PLANE = [[1, 2], [2, 0], [0, 1]];                                          // x = c қимасында (y, z), y = c-да (z, x), z = c-да (x, y)
  /** ax осіне перпендикуляр n қима: [from; to] кесіндісі n тең бөлікке бөлініп, әрқайсысының ортасынан. -> [{ at, area, loops: [[u0,v0,u1,v1,…], …] }] */
  function slices(g, ax, from, to, n, onlyArea) {
    const { p, tri } = g, h = (to - from) / n, [U, V] = PLANE[ax], next = Array.from({ length: n }, () => new Map()), out = [];
    for (let i = 0; i < tri.length; i += 3) {
      const t = [tri[i], tri[i + 1], tri[i + 2]], d = [p[3 * t[0] + ax], p[3 * t[1] + ax], p[3 * t[2] + ax]], lo = min(d[0], d[1], d[2]), hi = max(d[0], d[1], d[2]);
      for (let k = max(0, Math.floor((lo - from) / h - .5)); k < n; k++) {
        const c = from + (k + .5) * h;
        if (c > hi) break;
        const s = [d[0] >= c, d[1] >= c, d[2] >= c];                               // төбе дәл жазықтықта жатса да, жоғары жаққа жатады: тұйық сызық үзілмейді
        if (s[0] === s[1] && s[1] === s[2]) continue;
        let a = -1, b = -1;
        for (let e = 0; e < 3; e++) { const f = (e + 1) % 3; if (s[e] !== s[f]) { const key = t[e] < t[f] ? t[e] * W17 + t[f] : t[f] * W17 + t[e]; if (s[e]) a = key; else b = key; } }
        const m = next[k], w = m.get(a);
        if (w) w.push(b); else m.set(a, [b]);
      }
    }
    const pt = (key, c) => { const a = 3 * Math.floor(key / W17), b = 3 * (key % W17), w = (c - p[a + ax]) / (p[b + ax] - p[a + ax]); return [p[a + U] + w * (p[b + U] - p[a + U]), p[a + V] + w * (p[b + V] - p[a + V])]; };
    for (let k = 0; k < n; k++) {
      const c = from + (k + .5) * h, m = next[k], loops = [];
      let s = 0;
      for (const first of m.keys()) {
        while (m.get(first).length) {
          const loop = [];
          let cur = first, sum = 0, guard = 0, q0 = pt(first, c), q = q0;
          loop.push(q0[0], q0[1]);
          while (guard++ < 1e5) {
            const w = m.get(cur);
            if (!w || !w.length) break;                                            // ашық бет: сызық үзілді
            cur = w.pop();
            const r = pt(cur, c);
            sum += q[0] * r[1] - r[0] * q[1]; q = r;
            if (cur === first) break;
            loop.push(r[0], r[1]);
          }
          s += sum / 2;
          if (!onlyArea && loop.length > 4) loops.push(Float64Array.from(loop));
        }
      }
      out.push({ at: c, area: s, loops });
    }
    return out;
  }

  /* ---------- Дәл интеграл: шектердің өзі бойынша Гаусс квадратурасы (тригонометриялық алмастыру түбір шектегі ерекшелікті жояды) ---------- */
  const GAUSS = (() => {
    const m = 20, x = [], w = [];
    for (let i = 0; i < m; i++) {
      let c = Math.cos(Math.PI * (i + .75) / (m + .5)), d = 1;
      for (let k = 0; k < 50; k++) { let p0 = 1, p1 = c; for (let j = 2; j <= m; j++) { const t = ((2 * j - 1) * c * p1 - (j - 1) * p0) / j; p0 = p1; p1 = t; } d = m * (c * p1 - p0) / (c * c - 1); c -= p1 / d; }
      x.push((1 - c) / 2); w.push(1 / ((1 - c * c) * d * d));
    }
    return x.map((t, i) => [(1 - Math.cos(Math.PI * t)) / 2, w[i] * Math.PI / 2 * Math.sin(Math.PI * t)]);
  })();
  function quad(f, a, b, cuts) {
    const e = [a].concat(cuts || [], [b]);
    let s = 0;
    for (let k = 0; k + 1 < e.length; k++) { const h = e[k + 1] - e[k]; if (h) for (const [t, w] of GAUSS) s += w * h * f(e[k] + t * h); }
    return s;
  }
  /** Көлем элементі: (a, b, c) -> |Якобиан| */
  function jacob(d, vs) {
    const at = (n) => vs.indexOf(n), get = (i) => (i === 2 ? (a) => a : i === 1 ? (a, b) => b : (a, b, c) => c);
    if (d.c === "cyl") return get(at("r"));
    if (d.c === "sph") { const R = get(at("rho")), F = get(at("phi")); return (a, b, c) => { const r = R(a, b, c); return r * r * Math.sin(F(a, b, c)); }; }
    if (d.c === "aff") { const v = abs(det(d.e[1], d.e[2], d.e[3])); return () => v; }
    return () => 1;
  }
  /** Сыртқы айнымалысы a болатын қабат: S(a) = ∬ f dA. f берілмесе - қиманың ауданы (r не rho қабаты болса, сол беттің ауданы). */
  function layer(R, f) {
    const J = jacob(R.d, R.vs), q = [0, 0, 0], g = f ? (a, b, c) => { R.P(a, b, c, q); return f(q[0], q[1], q[2]) * J(a, b, c); } : J;
    return (a) => { const b0 = R.b0(a), b1 = R.b1(a); return quad((b) => { const c0 = R.c0(a, b), c1 = R.c1(a, b); return quad((c) => g(a, b, c), c0, c1); }, b0, b1, R.bentC ? kinks((b) => R.c1(a, b) - R.c0(a, b), b0, b1) : null); };
  }
  /** Бүкіл дене бойынша интеграл: екі еселік дәлдікке жуық; экрандағы «дәл жауап» осымен де тексеріледі. */
  function exact(d, f) {
    return d.p.reduce((s, part) => { const R = region(d, part), S = layer(R, f), cuts = R.bentB || R.bentC ? kinks(S, R.a0, R.a1).slice(0, 6) : null; return s + quad(S, R.a0, R.a1, cuts); }, 0);
  }
  /** Табиғи қабат (r, rho, бұрыш бойынша): шектері ортасында қатырылған жұқа тұйық дене. */
  function ply(d, part, a0, a1, N) {
    const R = region(d, part), m = (a0 + a1) / 2, F = Object.assign({}, R, { a0, a1, b0: () => R.b0(m), b1: () => R.b1(m), c0: (a, b) => R.c0(m, b), c1: (a, b) => R.c1(m, b), bentB: false }), NV = R.round[1] ? Math.round(N * 1.25 / 2) * 2 : N;
    const f = shell(F, R.round[2] ? max(2, Math.ceil(abs(a1 - a0) / .14)) : 2, NV, max(8, Math.round(N * 1.25 / 2) * 2), 0);
    if (hand(R)) f.forEach((s) => { s.flip = !s.flip; });
    return weave(f);
  }

  /* ---------- Вектор ---------- */
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const add = (a, b, k) => { const q = k == null ? 1 : k; return [a[0] + q * b[0], a[1] + q * b[1], a[2] + q * b[2]]; }, len = (a) => hyp(a[0], a[1], a[2]), unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

  /* ---------- Бет: екі айнымалының шектері бойынша тор. d.v - [[ішкі, төменгі, жоғарғы], [сыртқы, …]] ---------- */
  function surface(d) {
    const [vi, vo] = d.v.map((l) => l[0]), a0 = num(d.v[1][1]), a1 = num(d.v[1][2]), B = [1, 2].map((i) => fn(d.v[0][i], [vo])), pol = vi === "r" || vo === "r", top = d.top;
    let P;
    if (d.r) { const [X, Y, Z] = d.r.map((e) => fn(e, [vo, vi])); P = (a, b, q) => { q[0] = X(a, b); q[1] = Y(a, b); q[2] = Z(a, b); return q; }; }
    else {   // z = f(x, y); h = "x" не "y" болса, сол осьтің бойымен. Облысы полярлық та бола алады
      const h = "xyz".indexOf(d.h || "z"), us = ["x", "y", "z"].filter((c, i) => i !== h), u = "xyz".indexOf(us[0]), v = "xyz".indexOf(us[1]), F = fn(d.z, us);
      if (pol) { const inR = vi === "r"; P = (a, b, q) => { const r = inR ? b : a, t = inR ? a : b, x = r * Math.cos(t), y = r * Math.sin(t); q[u] = x; q[v] = y; q[h] = F(x, y); return q; }; }
      else { const first = vo === us[0]; P = (a, b, q) => { const x = first ? a : b, y = first ? b : a; q[u] = x; q[v] = y; q[h] = F(x, y); return q; }; }
    }
    const S = { d, a0, a1, b0: B[0], b1: B[1], P, vs: [vi, vo], sign: 1 };
    if (top != null) { const Q = P, bot = d.low == null ? -top : d.low; S.raw = Q; S.P = (a, b, q) => { Q(a, b, q); if (q[2] !== q[2] || q[2] > top) q[2] = top; else if (q[2] < bot) q[2] = bot; return q; }; }
    if (d.side) {   // нормаль жағы: up - жоғары, down - төмен, out - центрден сырт, in - ішке
      const m = tileAt(S, (a0 + a1) / 2 + .07 * (a1 - a0), .57), o = d.o || [0, 0, 0], k = d.side === "up" || d.side === "down" ? m.N[2] : dot(sub(m.M, o), m.N);
      S.sign = (k < 0 ? -1 : 1) * (d.side === "down" || d.side === "in" ? -1 : 1);
    }
    return S;
  }
  /** Беттегі нүкте M мен N = r_a × r_t; t - ішкі айнымалының [0; 1] үлесі, сондықтан |N| da dt - ауданның элементі. */
  function tileAt(S, a, t) {
    const h = 1e-5 * (S.a1 - S.a0), k = 1e-5, B = (s, w) => { const b = S.b0(s); return b + w * (S.b1(s) - b); }, D = (p, q, e) => [(p[0] - q[0]) / e, (p[1] - q[1]) / e, (p[2] - q[2]) / e];
    const a2 = min(a + h, S.a1), a1 = max(a - h, S.a0), t2 = min(t + k, 1), t1 = max(t - k, 0);
    return { M: S.P(a, B(a, t), []), N: cross(D(S.P(a2, B(a2, t), []), S.P(a1, B(a1, t), []), a2 - a1), D(S.P(a, B(a, t2), []), S.P(a, B(a, t1), []), t2 - t1)) };
  }
  /** Беттік интеграл: f(M, N) -> сан, N - бағыты ескерілген r_a × r_t. */
  const onSurface = (S, f) => quad((a) => quad((t) => { const m = tileAt(S, a, t); return f(m.M, S.sign < 0 ? m.N.map((v) => -v) : m.N); }, 0, 1), S.a0, S.a1);
  /** Беттің түйін торы: сыртқы айнымалы na, ішкі nb бөлік. */
  function mesh2(S, na, nb) {
    const q = [0, 0, 0], line = (a, o) => { for (const t of [0, .25, .5, .75, 1]) { S.P(a, S.b0(a) + t * (S.b1(a) - S.b0(a)), q); o.push(q[0], q[1], q[2]); } }, A = nodes(line, S.a0, S.a1, na).t;
    const rows = A.map((a) => { const b0 = S.b0(a), b1 = S.b1(a); return abs(b1 - b0) < 1e-12 ? new Array(nb + 1).fill(b0) : nodes((b, o) => { S.P(a, b, q); o.push(q[0], q[1], q[2]); }, b0, b1, nb).t; });
    return { A, rows, at: (i, j, o) => S.P(A[i], rows[i][j], o), mid: (i, j) => S.P((A[i] + A[i + 1]) / 2, (rows[i][j] + rows[i + 1][j] + rows[i][j + 1] + rows[i + 1][j + 1]) / 4, []) };
  }
  function skin(S, na, nb, o) { const G = mesh2(S, na, nb); return weave([sheet(na, nb, G.at, S.sign < 0, 0)], Object.assign({ uv: true }, o)); }
  /** n × m тақташа: ортасы M, аудан векторы N = ½·(диагональдардың векторлық көбейтіндісі), val = F(M, N, S) - сол тақташаның үлесі. */
  function tiles(at, mid, n, m, sign, F) {
    const out = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const a = at(i, j, []), b = at(i + 1, j, []), c = at(i + 1, j + 1, []), d = at(i, j + 1, []), N = cross(sub(c, a), sub(d, b)).map((v) => v / 2 * sign), M = mid ? mid(i, j) : [0, 1, 2].map((k) => (a[k] + b[k] + c[k] + d[k]) / 4), S = len(N);
      out.push({ i, j, q: sign < 0 ? [a, d, c, b] : [a, b, c, d], M, N, S, val: F ? F(M, N, S) : S });
    }
    return out;
  }
  /** Өріс (P, Q, R), оның роторы мен дивергенциясы (орталық айырым). */
  function field(F) { const [P, Q, R] = F.map((e) => fn(e, ["x", "y", "z"])); return (p) => [P(p[0], p[1], p[2]), Q(p[0], p[1], p[2]), R(p[0], p[1], p[2])]; }
  const slope = (F, p, k) => { const h = 1e-4, a = p.slice(), b = p.slice(); a[k] += h; b[k] -= h; return sub(F(a), F(b)).map((v) => v / (2 * h)); };
  const rotor = (F) => (p) => { const x = slope(F, p, 0), y = slope(F, p, 1), z = slope(F, p, 2); return [y[2] - z[1], z[0] - x[2], x[1] - y[0]]; };
  const diver = (F) => (p) => slope(F, p, 0)[0] + slope(F, p, 1)[1] + slope(F, p, 2)[2];

  /* ---------- Қисық: нүкте, жылдамдық, Френе репері ---------- */
  function curve(d) {
    const [t, a, b] = d.v[0], R = d.r.map((e) => fn(e, [t])), t0 = num(a), t1 = num(b), at = (s) => [R[0](s), R[1](s), R[2](s)], h = (t1 - t0) * 2e-3;
    const D = (s) => {   // 7 нүктелік орталық айырымдар: бірінші, екінші, үшінші туынды
      const p = [-3, -2, -1, 0, 1, 2, 3].map((k) => at(s + k * h)), c = (w, q) => [0, 1, 2].map((k) => w.reduce((u, v, i) => u + v * p[i][k], 0) / q);
      return [c([-1, 9, -45, 0, 45, -9, 1], 60 * h), c([2, -27, 270, -490, 270, -27, 2], 180 * h * h), c([1, -8, 13, 0, -13, 8, -1], 8 * h * h * h)];
    };
    const frame = (s) => { const [v, w, j] = D(s), sp = len(v), c = cross(v, w), lc = len(c), T = unit(v), B = lc > 1e-9 * sp ? unit(c) : [0, 0, 1]; return { p: at(s), v, w, sp, T, B, N: cross(B, T), k: lc / (sp * sp * sp), tau: lc > 1e-9 ? dot(c, j) / (lc * lc) : 0 }; };
    const line = (n) => { const T = nodes((s, o) => { const p = at(s); o.push(p[0], p[1], p[2]); }, t0, t1, n).t, f = new Float64Array(3 * T.length); T.forEach((s, i) => { const p = at(s); f[3 * i] = p[0]; f[3 * i + 1] = p[1]; f[3 * i + 2] = p[2]; }); return { t: T, p: f }; };
    return { t0, t1, at, frame, line, len: quad((s) => len(D(s)[0]), t0, t1) };
  }
  const pathLen = (p) => { let s = 0; for (let i = 3; i < p.length; i += 3) s += hyp(p[i] - p[i - 3], p[i + 1] - p[i - 2], p[i + 2] - p[i - 1]); return s; };
  /** Сынық сызық бойымен жұмыс: Σ F(орта)·Δr */
  const work = (p, F) => { let s = 0; for (let i = 3; i < p.length; i += 3) { const f = F([(p[i] + p[i - 3]) / 2, (p[i + 1] + p[i - 2]) / 2, (p[i + 2] + p[i - 1]) / 2]); s += f[0] * (p[i] - p[i - 3]) + f[1] * (p[i + 1] - p[i - 2]) + f[2] * (p[i + 2] - p[i - 1]); } return s; };

  /* ---------- Жазықтық пен түзу: қорапқа сыятын бөлігі. Деңгей сызығы ---------- */
  function clipPlane(n, d, lo, hi) {   // n·x = d
    const out = [];
    for (let k = 0; k < 3; k++) {
      const [u, v] = PLANE[k];
      if (abs(n[k]) < 1e-12) continue;
      for (const a of [lo[u], hi[u]]) for (const b of [lo[v], hi[v]]) { const c = (d - n[u] * a - n[v] * b) / n[k]; if (c >= lo[k] - 1e-9 && c <= hi[k] + 1e-9) { const p = [0, 0, 0]; p[u] = a; p[v] = b; p[k] = c; if (!out.some((q) => len(sub(p, q)) < 1e-7)) out.push(p); } }
    }
    if (out.length < 3) return [];
    const c = out.reduce((s, p) => add(s, p, 1 / out.length), [0, 0, 0]), e1 = unit(sub(out[0], c)), e2 = unit(cross(n, e1));
    return out.map((p) => [Math.atan2(dot(sub(p, c), e2), dot(sub(p, c), e1)), p]).sort((p, q) => p[0] - q[0]).map((q) => q[1]);
  }
  function clipLine(p, d, lo, hi) {
    let a = -1 / 0, b = 1 / 0;
    for (let k = 0; k < 3; k++) { if (abs(d[k]) < 1e-12) { if (p[k] < lo[k] - 1e-9 || p[k] > hi[k] + 1e-9) return null; continue; } const s = (lo[k] - p[k]) / d[k], t = (hi[k] - p[k]) / d[k]; a = max(a, min(s, t)); b = min(b, max(s, t)); }
    return a < b ? [add(p, d, a), add(p, d, b)] : null;
  }
  /** cell(i, j) -> [a, b, мән]; мәні c болатын кесінділер: [[[a, b], [a, b]], …] */
  function levels(n, m, cell, c) {
    const out = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const q = [cell(i, j), cell(i + 1, j), cell(i + 1, j + 1), cell(i, j + 1)], hit = [];
      if (q.some((p) => !isFinite(p[2]))) continue;
      for (let k = 0; k < 4; k++) { const p = q[k], r = q[(k + 1) % 4]; if ((p[2] >= c) !== (r[2] >= c)) { const t = (c - p[2]) / (r[2] - p[2]); hit.push([p[0] + t * (r[0] - p[0]), p[1] + t * (r[1] - p[1])]); } }
      if (hit.length === 2) out.push(hit);
      else if (hit.length === 4) { const up = (q[0][2] + q[1][2] + q[2][2] + q[3][2]) / 4 >= c, w = (q[0][2] >= c) === up ? [[0, 1], [2, 3]] : [[0, 3], [1, 2]]; w.forEach(([x, y]) => out.push([hit[x], hit[y]])); }
    }
    return out;
  }

  /* =====================================================================
   *  5. Көрініс есебі (DOM-сыз): камера, силуэт, қабат, жебе
   * ===================================================================== */
  /** Камера: az - бұрылу, el - биіктік бұрышы (радиан), k - үлкейту. c - нысананың ортасы, s - осьтердің масштабы (әдетте 1, 1, 1). */
  class Cam {
    constructor() { Object.assign(this, { az: .56, el: .4, k: 1, c: [0, 0, 0], s: [1, 1, 1], R: 1, W: 300, H: 200, ox: 150, oy: 100, u: 60 }); this.set(); }
    set() {
      const ca = Math.cos(this.az), sa = Math.sin(this.az), ce = Math.cos(this.el), se = Math.sin(this.el);
      this.d = [ce * ca, ce * sa, se]; this.r = [-sa, ca, 0]; this.v = [-se * ca, -se * sa, ce];
      this.D = 5.2 * this.R; this.f = this.u * this.k * this.D;
      this.eye = [0, 1, 2].map((i) => this.c[i] + this.D * this.d[i] / this.s[i]);
      return this;
    }
    /** Нүктенің экрандағы орны: o[0], o[1] - px, o[2] - көзден қашықтығы. */
    P(x, y, z, o) {
      const c = this.c, s = this.s, d = this.d, r = this.r, v = this.v, a = (x - c[0]) * s[0], b = (y - c[1]) * s[1], h = (z - c[2]) * s[2], w = this.D - a * d[0] - b * d[1] - h * d[2], q = this.f / w;
      o[0] = this.ox + q * (a * r[0] + b * r[1]); o[1] = this.oy - q * (a * v[0] + b * v[1] + h * v[2]); o[2] = w;
      return o;
    }
    at(p) { return this.P(p[0], p[1], p[2], [0, 0, 0]); }
    /** WebGL матрицасы (баған бойынша): ортасы мен масштабы ескерілген координатадан clip кеңістігіне. */
    mat() {
      const { d, r, v, D, f, W, H } = this, n = D - 2.4 * this.R, g = D + 2.4 * this.R, X = 2 * this.ox / W - 1, Y = 1 - 2 * this.oy / H, A = (g + n) / (g - n), B = -2 * g * n / (g - n), m = [];
      for (let i = 0; i < 3; i++) m.push(-X * d[i] + 2 * f / W * r[i], -Y * d[i] + 2 * f / H * v[i], -A * d[i], -d[i]);
      m.push(X * D, Y * D, A * D + B, D);
      return m;
    }
    /** Сыйдыру: homes - [az, el] жұптары, сол көріністерде all (осьтерімен) толық сыяды; body нүктелері қай жағынан қараса да кадрдан шықпайды. */
    fit(all, body, homes, m) {
      const old = [this.az, this.el, this.k], q = [0, 0, 0], ext = (pts, r) => { for (let j = 0; j < pts.length; j += 3) { this.P(pts[j], pts[j + 1], pts[j + 2], q); if (q[0] < r[0]) r[0] = q[0]; if (q[0] > r[1]) r[1] = q[0]; if (q[1] < r[2]) r[2] = q[1]; if (q[1] > r[3]) r[3] = q[1]; } return r; }, none = () => [1 / 0, -1 / 0, 1 / 0, -1 / 0];
      Object.assign(this, { k: 1, u: 1, ox: 0, oy: 0 });
      const see = homes.map(([a, e]) => { this.az = a; this.el = e; this.set(); return ext(all, none()); }), ring = none();
      this.el = homes[0][1]; for (let i = 0; i < 16; i++) { this.az = i * Math.PI / 8; this.set(); ext(body, ring); }
      const w = max(...see.map((r) => r[1] - r[0])), h = max(...see.map((r) => r[3] - r[2]));
      this.need = [w, h]; this.home = [homes[0][1], -(see[0][0] + see[0][1]) / 2, -(see[0][2] + see[0][3]) / 2];
      this.u = min((this.W - 2 * m) / w, (this.H - 2 * m) / h, 1.12 * (this.W - 12) / (2 * max(-ring[0], ring[1])), 1.12 * (this.H - 12) / (ring[3] - ring[2]));
      this.ring = [0, 0]; for (let j = 0; j < body.length; j += 3) { const z = (body[j + 2] - this.c[2]) * this.s[2], p = hyp((body[j] - this.c[0]) * this.s[0], (body[j + 1] - this.c[1]) * this.s[1]); (this.prof = j ? this.prof : []).push(p, z); }
      [this.az, this.el, this.k] = old;
      return this.set();
    }
    /** Еңкейткенде дене кадрдың ортасында қалады. */
    hold() {
      const mid = (e) => { const c = Math.cos(e), s = Math.sin(e); let a = -1 / 0, b = 1 / 0; for (let i = 0; i < this.prof.length; i += 2) { a = max(a, this.prof[i + 1] * c + this.prof[i] * abs(s)); b = min(b, this.prof[i + 1] * c - this.prof[i] * abs(s)); } return (a + b) / 2; };
      this.ox = this.W / 2 + clamp(this.home[1] * this.u * this.k, -.07 * this.W, .07 * this.W); this.oy = this.H / 2 + this.u * this.k * (this.home[2] + mid(this.el) - mid(this.home[0]));
      return this.set();
    }
  }

  /** Тегіс беттің осы жақтан көрінетін жиегі (силуэт): нормаль көзге перпендикуляр болатын сызықтар. */
  function rimOf(g, eye) {
    const { pos, nor, idx } = g, n = pos.length / 3, s = new Float32Array(n), out = [];
    for (let i = 0, k = 0; i < n; i++, k += 3) s[i] = nor[k] * (eye[0] - pos[k]) + nor[k + 1] * (eye[1] - pos[k + 1]) + nor[k + 2] * (eye[2] - pos[k + 2]);
    const at = new Map(), link = [];
    const cross1 = (u, v) => { const a = min(u, v), b = max(u, v), key = a * W17 + b; let k = at.get(key); if (k === undefined) { const t = s[a] / (s[a] - s[b]); k = link.length; link.push([]); at.set(key, k); for (let q = 0; q < 3; q++) out.push(pos[3 * a + q] + t * (pos[3 * b + q] - pos[3 * a + q])); } return k; };
    for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i], b = idx[i + 1], c = idx[i + 2], p = s[a] > 0, q = s[b] > 0, r = s[c] > 0;
      if (p === q && q === r) continue;
      const e = p !== q ? cross1(a, b) : cross1(b, c), f = p !== q ? q !== r ? cross1(b, c) : cross1(c, a) : cross1(c, a);
      if (e !== f) { link[e].push(f); link[f].push(e); }
    }
    const used = new Uint8Array(link.length), lines = [], walk = (k) => { const l = [k]; used[k] = 1; for (let c = k; ;) { const n = link[c].find((w) => !used[w]); if (n === undefined) { if (l.length > 2 && link[c].includes(k)) l.push(k); break; } used[n] = 1; l.push(n); c = n; } if (l.length > 1) { const f = new Float64Array(3 * l.length); l.forEach((w, i) => { f[3 * i] = out[3 * w]; f[3 * i + 1] = out[3 * w + 1]; f[3 * i + 2] = out[3 * w + 2]; }); lines.push(f); } };
    link.forEach((l, k) => { if (l.length === 1 && !used[k]) walk(k); }); link.forEach((l, k) => { if (!used[k]) walk(k); });
    return lines;
  }
  /** Артық нүктелерді алып тастау: контур eps-тен аспай өзгереді. l - [u, v, …], тұйық. */
  function thin(l, eps) {
    const n = l.length / 2;
    if (n < 24) return l;
    const keep = new Uint8Array(n), go = (a, b) => {
      let w = eps, k = -1; const x = l[2 * a], y = l[2 * a + 1], dx = l[2 * (b % n)] - x, dy = l[2 * (b % n) + 1] - y, L = hyp(dx, dy);
      for (let i = a + 1; i < b; i++) { const px = l[2 * i] - x, py = l[2 * i + 1] - y, e = L > 1e-12 ? abs(px * dy - py * dx) / L : hyp(px, py); if (e > w) { w = e; k = i; } }
      if (k > 0) { keep[k] = 1; go(a, k); go(k, b); }
    };
    const h = n >> 1; keep[0] = keep[h] = 1; go(0, h); go(h, n);
    const o = []; for (let i = 0; i < n; i++) if (keep[i]) o.push(l[2 * i], l[2 * i + 1]);
    return o.length > 5 ? Float64Array.from(o) : l;
  }
  const lift = (ax, u, v, c) => { const p = [0, 0, 0]; p[PLANE[ax][0]] = u; p[PLANE[ax][1]] = v; p[ax] = c; return p; };
  const spin = (l) => { let s = 0; for (let i = 0, n = l.length; i < n; i += 2) s += l[i] * l[(i + 3) % n] - l[(i + 2) % n] * l[i + 1]; return s / 2; };
  /** Жазық қабат: қима контурлары ax осі бойымен c0-ден c1-ге дейін созылады. caps - екі беті (салушы өзі үшбұрыштайды). */
  function slab(loops, ax, c0, c1) {
    const pos = [], nor = [], idx = [], lines = [], q = [];
    loops.forEach((l) => {
      const n = l.length / 2, N = [];
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, x = l[2 * j + 1] - l[2 * i + 1], y = l[2 * i] - l[2 * j], w = hyp(x, y) || 1; N.push([x / w, y / w]); }
      const soft = (i, j) => { const a = N[i], b = N[j]; if (a[0] * b[0] + a[1] * b[1] < .75) return a; const x = a[0] + b[0], y = a[1] + b[1], w = hyp(x, y); return [x / w, y / w]; };
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, k = pos.length / 3, A = soft(i, (i + n - 1) % n), B = soft(i, j);
        for (const [m, c, M] of [[i, c0, A], [j, c0, B], [j, c1, B], [i, c1, A]]) { const p = lift(ax, l[2 * m], l[2 * m + 1], c), r = lift(ax, M[0], M[1], 0); pos.push(p[0], p[1], p[2]); nor.push(r[0], r[1], r[2]); }
        idx.push(k, k + 1, k + 2, k, k + 2, k + 3); q.push([k, k + 1, k + 2, k + 3]);
      }
      for (const c of [c0, c1]) { const f = new Float64Array(3 * n + 3); for (let i = 0; i <= n; i++) f.set(lift(ax, l[2 * (i % n)], l[2 * (i % n) + 1], c), 3 * i); lines.push(f); }
    });
    return { pos, nor, idx, cells: q, lines, caps: loops.length ? [{ ax, at: c0, s: -1, loops }, { ax, at: c1, s: 1, loops }] : [] };
  }
  /** Жебелер бір торда: сабы - призма, ұшы - конус. list: [[a, b], …]; r - сабының радиусы. */
  function darts(list, r, sides) {
    const pos = [], nor = [], idx = [], m = sides || 7;
    list.forEach(([a, b]) => {
      const L = len(sub(b, a)); if (!(L > 1e-9)) return;
      const t = unit(sub(b, a)), e = unit(cross(t, abs(t[2]) < .9 ? [0, 0, 1] : [1, 0, 0])), g = cross(t, e), hd = min(r * 7.5, L * .5), rr = r * min(1, L / (r * 9)), R = rr * 2.7, base = add(b, t, -hd), sl = R / hyp(R, hd), cl = hd / hyp(R, hd);
      const ring = (c, q, nt, nr) => { const k = pos.length / 3; for (let i = 0; i <= m; i++) { const w = i / m * PI2, d = add([0, 0, 0], e, Math.cos(w)), n = add(d, g, Math.sin(w)), p = add(c, n, q); pos.push(p[0], p[1], p[2]); const v = add(add([0, 0, 0], n, nr), t, nt); nor.push(v[0], v[1], v[2]); } return k; };
      const band = (p, q) => { for (let i = 0; i < m; i++) idx.push(p + i, p + i + 1, q + i + 1, p + i, q + i + 1, q + i); };
      band(ring(a, rr, 0, 1), ring(base, rr, 0, 1)); band(ring(base, rr, -1, 0), ring(base, R, -1, 0)); band(ring(base, R, sl, cl), ring(b, 0, sl, cl));
    });
    return { pos: Float32Array.from(pos), nor: Float32Array.from(nor), idx: Uint32Array.from(idx), cells: null };
  }
  /** Шар (нүкте не заряд): экранда дөңгелек болып көрінетін кіші тор. */
  function niceStep(range, count) { const raw = range / max(1, count), p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; }

  const CORE = { fn, num, cfn, region, kinks, nodes, lattice, solid, weave, sheet, volume, area, slices, layer, exact, ply, jacob, surface, skin, mesh2, tiles, tileAt, field, rotor, diver, onSurface, curve, pathLen, work, clipPlane, clipLine, levels, cross, dot, unit, len, Cam, rimOf, thin, slab, darts, niceStep };
  if (!HAS_DOM) { module.exports = CORE; return; }

  /* =====================================================================
   *  6. WebGL суретшісі: бүкіл бетке бір ғана контекст. Кадр ортақ кенепте салынып, суреттің өз кенебіне бірден көшіріледі,
   *     сондықтан бетте қанша сурет тұрса да контекст біреу, ал басып шығару мен скриншот өз кенептен алынады.
   * ===================================================================== */
  const SELF = document.currentScript && document.currentScript.src, P2 = window.AO17Pic;
  const GL = { T: null, r: null, cv: null, wait: null, off: false, lost: false, views: new Set(), bye: 0 };
  function context() {
    const cv = document.createElement("canvas"), o = { alpha: false, antialias: true, depth: true, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: "low-power" };
    cv.width = cv.height = 16;
    const x = cv.getContext("webgl2", o) || cv.getContext("webgl", o);
    return x ? [cv, x] : null;
  }
  /** Бірінші көрінген суретте ғана жүктеледі. WebGL жоқ болса, сурет 2D суретшісімен салынады. */
  function boot() {
    if (GL.off) return Promise.reject(new Error("WebGL жоқ"));
    if (GL.wait) return GL.wait;
    const got = context();
    if (!got) { GL.off = true; return Promise.reject(new Error("WebGL жоқ")); }
    return (GL.wait = import(new URL("../vendor/three/three.module.min.js", SELF || location.href).href).then((T) => {
      GL.T = T; GL.cv = got[0]; GL.lost = false;
      GL.cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); GL.lost = true; GL.views.forEach((v) => v.ctx.redraw()); });
      GL.cv.addEventListener("webglcontextrestored", () => { GL.lost = false; GL.views.forEach((v) => v.ctx.redraw()); });
      GL.r = new T.WebGLRenderer({ canvas: GL.cv, context: got[1], antialias: true });
      GL.r.setPixelRatio(1); GL.r.outputColorSpace = T.LinearSRGBColorSpace;   // түстер CSS-тегі күйінде шығады
      return GL;
    }).catch((e) => { GL.off = true; GL.wait = null; throw e; }));
  }
  /** Соңғы сурет жойылғаннан кейін контекст те босатылады. */
  function leave(v) {
    GL.views.delete(v);
    clearTimeout(GL.bye);
    GL.bye = setTimeout(() => { if (GL.views.size || !GL.r) return; GL.r.dispose(); GL.r.forceContextLoss(); Object.assign(GL, { r: null, cv: null, wait: null }); }, 4000);
  }

  const VS = `attribute vec3 aK; uniform mat4 uPV; uniform vec3 uC, uS; uniform float uGap; varying vec3 vN, vP, vH; varying vec2 vUv;
    void main(){ vH = position; vec3 p = (position + aK * uGap - uC) * uS; vP = p; vN = normal / uS; vUv = uv; gl_Position = uPV * vec4(p, 1.); }`;
  const FS = `uniform vec3 uCol, uBack, uLo, uHi, uEye, uSun, uLine; uniform float uA, uGhost, uDark, uFlat, uStripe; uniform vec4 uClip, uGrid; varying vec3 vN, vP, vH; varying vec2 vUv;
    float rule(float t){ float w = fwidth(t); return 1. - smoothstep(.6 * w, 1.7 * w, abs(fract(t - .5) - .5)); }
    void main(){
      if (dot(vH, uClip.xyz) < uClip.w) discard;
      vec3 n = normalize(vN), v = normalize(uEye - vP); float s = dot(n, v);
      vec3 c = gl_FrontFacing ? uCol : uBack; if (s < 0.) n = -n;
      float f = 1. - abs(s), l = .5 + .5 * dot(n, uSun), a = uA;
      vec3 q = l < .5 ? mix(mix(c, uLo, .5), c, l * 2.) : mix(c, mix(c, uHi, uDark > .5 ? .26 : .4), l * 2. - 1.);
      q += uHi * pow(max(dot(normalize(uSun + v), n), 0.), 42.) * (uDark > .5 ? .10 : .13);
      q = mix(q, c, uFlat); q = mix(q, uLo, uStripe * vUv.x);
      if (uGrid.w > 0.) { float g = uGrid.w * (uGrid.z > 0. ? rule(vH.z / uGrid.z) : max(rule(vUv.x * uGrid.x), rule(vUv.y * uGrid.y))); q = mix(q, uLine, g); }
      if (uGhost > 0.) a = min(1., uA + (1. - uA) * uGhost * pow(f, 2.4));
      gl_FragColor = vec4(q, a);
    }`;
  const LV = `attribute vec3 aA, aB, aP, aN, aK, aQ; uniform mat4 uPV; uniform vec3 uC, uS; uniform vec2 uRes; uniform float uW, uGap, uBias, uPx; varying float vD, vT;
    vec4 clip(vec3 p){ return uPV * vec4((p + aK * uGap - uC) * uS, 1.); }
    void main(){
      vec4 a = clip(aA), b = clip(aB), q = aQ.y < .5 ? a : b, o = aQ.y < .5 ? clip(aP) : clip(aN);
      vec2 A = a.xy / a.w * uRes * .5, B = b.xy / b.w * uRes * .5, O = o.xy / o.w * uRes * .5, d = B - A, e = aQ.y < .5 ? A - O : O - B;
      float L = length(d), M = length(e), h = uW * .5 + 1.; d = L > 1e-3 ? d / L : vec2(1., 0.);
      vec2 n = vec2(-d.y, d.x), k = n * h, m = M > 1e-3 ? e / M : d;
      if (M > 1e-3 && dot(d, m) > .2) { vec2 s = normalize(n + vec2(-m.y, m.x)); k = s * h / max(dot(s, n), .5); } else if (M > 1e-3) k += d * (aQ.y * 2. - 1.) * uW * .4 * aQ.x;
      q.xy += k * aQ.x * 2. / uRes * q.w; q.z -= uBias * q.w; vT = aQ.x * h; vD = aQ.z * uPx; gl_Position = q;
    }`;
  const LF = `uniform vec3 uCol; uniform float uA, uW, uDash; varying float vD, vT;
    void main(){ if (uDash > 0. && mod(vD, uDash) > uDash * .56) discard; gl_FragColor = vec4(uCol, uA * clamp(uW * .5 + .5 - abs(vT), 0., 1.)); }`;

  /** Бір суреттің WebGL жағы: әр бөлікке тор мен материал сақталады, өзгермеген нәрсе қайта жіберілмейді. */
  class Glass {
    constructor(view) {
      const T = GL.T; this.v = view; this.scene = new T.Scene(); this.cam = new T.Camera(); this.scene.matrixAutoUpdate = false; this.cam.matrixAutoUpdate = false;
      this.u = { uPV: { value: this.cam.projectionMatrix }, uC: { value: new T.Vector3() }, uS: { value: new T.Vector3(1, 1, 1) }, uEye: { value: new T.Vector3() }, uSun: { value: new T.Vector3() }, uRes: { value: new T.Vector2() }, uPx: { value: 1 }, uDark: { value: 0 }, uLo: { value: new T.Vector3() }, uHi: { value: new T.Vector3() } };
      this.cam.projectionMatrix = new T.Matrix4(); this.held = new Map();
    }
    mat(line, extra, o) {
      const T = GL.T, u = this.u, own = {};
      for (const k in extra) own[k] = { value: extra[k] };
      const m = new T.ShaderMaterial(Object.assign({ vertexShader: line ? LV : VS, fragmentShader: line ? LF : FS, transparent: true, side: T.DoubleSide, extensions: { derivatives: true },
        uniforms: Object.assign({ uC: u.uC, uS: u.uS }, line ? { uRes: u.uRes, uPx: u.uPx } : { uEye: u.uEye, uSun: u.uSun, uDark: u.uDark, uLo: u.uLo, uHi: u.uHi }, { uPV: { value: this.cam.projectionMatrix } }, own) }, o));
      return m;
    }
    drop(p) { const h = this.held.get(p); if (!h) return; h.objs.forEach((o) => { this.scene.remove(o); o.material.dispose(); }); if (h.geo) h.geo.dispose(); this.held.delete(p); }
    /** Тор деректерін бір жиымға жинау; қабаттар реттелген: алғашқы m қабатты салу үшін setDrawRange жетеді. */
    buffer(p) {
      const T = GL.T, G = new T.BufferGeometry(), g = p.g, set = (n, a, k) => G.setAttribute(n, new T.BufferAttribute(a, k));
      if (p.k === "line") {
        let n = 0; const L = g.lines; L.forEach((l) => { n += max(0, l.length / 3 - 1); });
        const A = new Float32Array(12 * n), B = new Float32Array(12 * n), P = new Float32Array(12 * n), N = new Float32Array(12 * n), Q = new Float32Array(12 * n), K = new Float32Array(12 * n), I = new Uint32Array(6 * n), off = [0];
        let s = 0;
        L.forEach((l, li) => {
          const lay = g.lay ? g.lay[li] : 0, go = g.o && g.o[lay] || [0, 0, 0], m = l.length, ring = m > 9 && abs(l[0] - l[m - 3]) + abs(l[1] - l[m - 2]) + abs(l[2] - l[m - 1]) < 1e-12; let d = 0;
          for (let i = 3; i < l.length; i += 3, s++) {
            const w = hyp(l[i] - l[i - 3], l[i + 1] - l[i - 2], l[i + 2] - l[i - 1]), p = i > 3 ? i - 6 : ring ? m - 6 : i - 3, u = i + 3 < m ? i + 3 : ring ? 3 : i;
            for (let v = 0; v < 4; v++) { const k = 4 * s + v, e = v > 1 ? 1 : 0; for (let c = 0; c < 3; c++) { A[3 * k + c] = l[i - 3 + c]; B[3 * k + c] = l[i + c]; P[3 * k + c] = l[p + c]; N[3 * k + c] = l[u + c]; } K.set(go, 3 * k); Q[3 * k] = v % 2 ? 1 : -1; Q[3 * k + 1] = e; Q[3 * k + 2] = d + e * w; }
            I.set([4 * s, 4 * s + 1, 4 * s + 2, 4 * s + 2, 4 * s + 1, 4 * s + 3], 6 * s); d += w;
          }
          while (off.length <= lay + 1) off.push(0); off[lay + 1] = 6 * s;
        });
        set("position", A, 3); set("aA", G.attributes.position.array, 3); set("aB", B, 3); set("aP", P, 3); set("aN", N, 3); set("aQ", Q, 3); set("aK", K, 3); G.setIndex(new T.BufferAttribute(I, 1));
        return [G, off];
      }
      const pos = [], nor = [], lay = [], uv = [], idx = [], off = [0], list = g.layers || [g];
      if (!g.layers && g.pos instanceof Float32Array) { set("position", g.pos, 3); set("normal", g.nor, 3); if (g.uv && g.uv.length) set("uv", g.uv, 2); set("aK", new Float32Array(g.pos.length), 3); G.setIndex(new T.BufferAttribute(g.idx, 1)); return [G, [0, g.idx.length]]; }
      list.forEach((q, k) => {
        const b = pos.length / 3; for (const v of q.pos) pos.push(v); for (const v of q.nor) nor.push(v); for (const v of q.idx) idx.push(v + b);
        (q.caps || []).forEach((c) => panes(c.loops).forEach(([out, holes]) => {
          const all = [out, ...holes].map((l) => { const r = []; for (let i = 0; i < l.length; i += 2) r.push(new T.Vector2(l[i], l[i + 1])); return r; }), base = pos.length / 3, pts = all.flat();
          const no = lift(c.ax, 0, 0, c.s); pts.forEach((v) => { const w = lift(c.ax, v.x, v.y, c.at); pos.push(w[0], w[1], w[2]); nor.push(no[0], no[1], no[2]); });
          T.ShapeUtils.triangulateShape(all[0], all.slice(1)).forEach((f) => { const [x, y, z] = f, up = (pts[y].x - pts[x].x) * (pts[z].y - pts[x].y) - (pts[y].y - pts[x].y) * (pts[z].x - pts[x].x) > 0; if (up === c.s > 0) idx.push(base + x, base + y, base + z); else idx.push(base + x, base + z, base + y); });
        }));
        const go = q.o || [0, 0, 0]; while (lay.length < pos.length) { lay.push(go[0], go[1], go[2]); uv.push(k % 2, 0); }
        off.push(idx.length);
      });
      set("position", Float32Array.from(pos), 3); set("normal", Float32Array.from(nor), 3); set("aK", Float32Array.from(lay), 3); set("uv", Float32Array.from(uv), 2); G.setIndex(new T.BufferAttribute(Uint32Array.from(idx), 1));
      return [G, off];
    }
    make(p) {
      const T = GL.T, [geo, off] = this.buffer(p), h = { g: p.g, geo, off, objs: [], look: p.look, hide: p.hide }, put = (m, order, sub) => { const o = new T.Mesh(geo, m); o.renderOrder = order; o.frustumCulled = false; o.matrixAutoUpdate = false; o._sub = sub; this.scene.add(o); h.objs.push(o); };
      if (p.k === "line") {
        const base = () => ({ uCol: new T.Vector3(), uA: 1, uW: 2, uDash: 0, uGap: 0, uBias: 0 });
        if (p.look === "floor") put(this.mat(1, base(), { depthTest: false, depthWrite: false }), 0, "floor");
        else if (p.look === "in") put(this.mat(1, base(), { depthWrite: false }), 2, "see");
        else if (p.look === "top") put(this.mat(1, base(), { depthTest: false, depthWrite: false }), 9, "see");
        else { if (p.hide !== 0) put(this.mat(1, base(), { depthWrite: false, depthFunc: T.GreaterDepth }), 6, "hid"); put(this.mat(1, base(), { depthWrite: false }), 7, "see"); }
      } else {
        const base = () => ({ uCol: new T.Vector3(), uBack: new T.Vector3(), uLine: new T.Vector3(), uA: 1, uGhost: 0, uFlat: 0, uStripe: 0, uGap: 0, uClip: new T.Vector4(0, 0, 0, -1), uGrid: new T.Vector4(0, 0, 0, 0) }), po = { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 4 };
        if (p.look === "ghost") { put(this.mat(0, base(), { side: T.BackSide, depthWrite: false }), 3, "back"); put(this.mat(0, base(), { side: T.FrontSide, depthWrite: false }), 4, "front"); if (!p.open) put(this.mat(0, base(), { colorWrite: false, ...po }), 5, "depth"); }
        else put(this.mat(0, base(), po), 1, "body");
      }
      this.held.set(p, h);
      return h;
    }
    render(c, W, H, d) {
      const T = GL.T, r = GL.r, V = this.v, cam = V.cam, w = Math.round(W * d), hh = Math.round(H * d), u = this.u, rgb = (k, t) => V.rgb(k, t);
      if (GL.cv.width < w || GL.cv.height < hh) r.setSize(max(GL.cv.width, w), max(GL.cv.height, hh), false);
      this.cam.projectionMatrix.fromArray(cam.mat());
      u.uC.value.set(...cam.c); u.uS.value.set(...cam.s); u.uEye.value.set(cam.D * cam.d[0], cam.D * cam.d[1], cam.D * cam.d[2]); u.uRes.value.set(W, H); u.uPx.value = cam.f / cam.D;
      const sun = unit(add(add(add([0, 0, 0], cam.d, .55), cam.r, -.5), [0, 0, 1], .75)), dark = V.dark; u.uSun.value.set(...sun); u.uDark.value = dark ? 1 : 0;
      const lo = V.rgb(dark ? "bg" : "ink"), hi = dark ? V.rgb("ink") : [1, 1, 1]; u.uLo.value.set(...lo); u.uHi.value.set(...hi);
      const live = new Set(V.prims);
      this.held.forEach((h, p) => { if (!live.has(p) || h.g !== p.g || h.look !== p.look || h.hide !== p.hide) this.drop(p); });
      for (const p of V.prims) {
        const a = V.alpha(p), h = a > 0 && p.g ? this.held.get(p) || this.make(p) : this.held.get(p);
        if (!h) continue;
        const n = p.n == null ? h.off[h.off.length - 1] : h.off[clamp(p.n, 0, h.off.length - 1)] || 0, from = p.from ? h.off[clamp(p.from, 0, h.off.length - 1)] || 0 : 0;
        h.geo.setDrawRange(from, max(0, n - from));
        h.objs.forEach((o) => {
          const m = o.material.uniforms, q = o._sub; o.visible = a > 0 && n > from;
          if (!o.visible) return;
          m.uGap.value = p.gap || 0;
          if (p.k === "line") {
            const lit = p.lit ? V.lit(p) : 0, hid = q === "hid";
            m.uCol.value.set(...rgb(p.c, hid ? p.hide || .34 : p.t)); m.uA.value = a; m.uW.value = (p.w || 2) * (hid ? .72 : 1) * V.k * (1 + .35 * lit); m.uDash.value = p.dash ? (p.dash === true ? 11 : p.dash) * V.k : hid && !p.solid ? 8 * V.k : 0; m.uBias.value = p.bias != null ? p.bias * (hid ? -1 : 1) : q === "see" ? .0035 : -.0045;
          } else {
            m.uCol.value.set(...rgb(p.c, p.t)); m.uBack.value.set(...rgb(p.c2 || p.c, p.t2 || (p.look === "ghost" ? p.t : p.c2 ? p.t : (p.t == null ? 1 : p.t) * .72))); m.uLine.value.set(...rgb(p.lc || p.c, p.lt == null ? 1 : p.lt));
            const ga = p.a == null ? .2 : p.a, ghost = p.look === "ghost"; m.uA.value = ghost ? (q === "back" ? ga * .55 : ga) * a : a; m.uGhost.value = ghost ? .42 * a : 0; m.uFlat.value = p.flat || 0; m.uStripe.value = p.stripe || 0;
            m.uClip.value.set(...(p.clip || [0, 0, 0, -1])); m.uGrid.value.set(...(p.grid || [0, 0, 0, 0])); o.material.depthWrite = q === "depth" || !ghost && a > .95;
          }
        });
      }
      const bg = V.rgb("bg"); r.setClearColor(new T.Color().setRGB(bg[0], bg[1], bg[2], r.outputColorSpace), 1);
      r.setViewport(0, 0, w, hh); r.setScissor(0, 0, w, hh); r.setScissorTest(true);
      r.render(this.scene, this.cam);
      c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(GL.cv, 0, GL.cv.height - hh, w, hh, 0, 0, w, hh);
    }
    free() { [...this.held.keys()].forEach((p) => this.drop(p)); }
  }
  /** Контурларды сыртқысы мен ішіндегі тесіктеріне бөлу. */
  function panes(loops) {
    const a = loops.map((l) => [l, spin(l)]), big = a.reduce((m, q) => max(m, abs(q[1])), 0), outs = a.filter((q) => q[1] > 1e-7 * big).map(([l, s]) => ({ l, s, holes: [] }));
    a.filter((q) => q[1] < -1e-7 * big).forEach(([l]) => { const o = outs.filter((w) => within(w.l, l[0], l[1])).sort((p, q) => p.s - q.s)[0]; if (o) o.holes.push(l); else outs.push({ l: back(l), s: -spin(l), holes: [] }); });
    return outs.map((o) => [o.l, o.holes]);
  }
  const back = (l) => { const o = []; for (let i = l.length - 2; i >= 0; i -= 2) o.push(l[i], l[i + 1]); return o; };
  function within(l, x, y) { let s = false; for (let i = 0, n = l.length; i < n; i += 2) { const j = (i + 2) % n; if ((l[i + 1] > y) !== (l[j + 1] > y) && x < (l[j] - l[i]) * (y - l[i + 1]) / (l[j + 1] - l[i + 1]) + l[i]) s = !s; } return s; }

  /* =====================================================================
   *  7. 2D суретшісі: WebGL жоқ кезде сол бөліктерді проекцияда салады (алыстан жақынға қарай)
   * ===================================================================== */
  function paint2d(V, c, W, H, d) {
    const cam = V.cam, k = V.k, sun = unit(add(add(add([0, 0, 0], cam.d, .55), cam.r, -.5), [0, 0, 1], .75)), dark = V.dark, lo = V.rgb(dark ? "bg" : "ink"), hi = dark ? V.rgb("ink") : [1, 1, 1];
    const zw = Math.ceil(W / 3), zh = Math.ceil(H / 3), Z = new Float32Array(zw * zh).fill(1e9), items = [], css = (v, a) => `rgba(${Math.round(v[0] * 255)},${Math.round(v[1] * 255)},${Math.round(v[2] * 255)},${a.toFixed(3)})`, mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    c.setTransform(d, 0, 0, d, 0, 0); c.fillStyle = css(V.rgb("bg"), 1); c.fillRect(0, 0, W, H);
    const tri = (a, b, e) => {   // шағын тереңдік картасы: сызықтың қай бөлігі көрінбейтінін анықтайды
      const x0 = max(0, Math.floor(min(a[0], b[0], e[0]) / 3)), x1 = min(zw - 1, Math.ceil(max(a[0], b[0], e[0]) / 3)), y0 = max(0, Math.floor(min(a[1], b[1], e[1]) / 3)), y1 = min(zh - 1, Math.ceil(max(a[1], b[1], e[1]) / 3)), D = (b[0] - a[0]) * (e[1] - a[1]) - (b[1] - a[1]) * (e[0] - a[0]);
      if (abs(D) < 1e-6) return;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const px = 3 * x + 1.5, py = 3 * y + 1.5, u = ((px - a[0]) * (e[1] - a[1]) - (py - a[1]) * (e[0] - a[0])) / D, v = ((b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0])) / D; if (u < 0 || v < 0 || u + v > 1) continue; const z = a[2] + u * (b[2] - a[2]) + v * (e[2] - a[2]), i = y * zw + x; if (z < Z[i]) Z[i] = z; }
    };
    const hue = (p, n, front) => { if (p.flat) return V.rgb(p.c, p.t); const l = .5 + .5 * dot(n, sun), q = front ? V.rgb(p.c, p.t) : V.rgb(p.c2 || p.c, p.t2 || (p.look === "ghost" || p.c2 ? p.t : (p.t == null ? 1 : p.t) * .72)); return l < .5 ? mix(mix(q, lo, .5), q, l * 2) : mix(q, mix(q, hi, dark ? .26 : .4), l * 2 - 1); };
    for (const p of V.prims) {
      const al = V.alpha(p); if (!(al > 0) || p.k === "line" || !p.g) continue;
      const list = p.g.layers || [p.g], ghost = p.look === "ghost";
      list.forEach((g, li) => {
        const tone = (v) => (p.stripe && li % 2 ? mix(v, lo, p.stripe) : v);
        if (p.n != null && li >= p.n || p.from && li < p.from) return;
        const sh = (g.o || [0, 0, 0]).map((v) => v * (p.gap || 0)), n = g.pos.length / 3, S = new Array(n);
        for (let i = 0; i < n; i++) S[i] = cam.P(g.pos[3 * i] + sh[0], g.pos[3 * i + 1] + sh[1], g.pos[3 * i + 2] + sh[2], [0, 0, 0]);
        const cell = (q) => {
          if (p.clip) { const m = q.reduce((s, i) => s + g.pos[3 * i] * p.clip[0] + g.pos[3 * i + 1] * p.clip[1] + g.pos[3 * i + 2] * p.clip[2], 0) / q.length; if (m < p.clip[3]) return; }
          const a = S[q[0]]; let A = 0, z = 0, x = 0, y = 0, w = 0;
          for (let i = 0; i < q.length; i++) { const u = S[q[i]], v = S[q[(i + 1) % q.length]]; A += u[0] * v[1] - v[0] * u[1]; z += u[2]; x += g.nor[3 * q[i]]; y += g.nor[3 * q[i] + 1]; w += g.nor[3 * q[i] + 2]; }
          if (abs(A) < .02) return;
          const front = A < 0; let N = unit([x / cam.s[0], y / cam.s[1], w / cam.s[2]]); if (dot(N, cam.d) < 0) N = [-N[0], -N[1], -N[2]];
          items.push({ z: z / q.length, pts: q.map((i) => S[i]), col: tone(hue(p, N, front)), a: ghost ? (front ? (p.a == null ? .2 : p.a) : (p.a == null ? .2 : p.a) * .55) * al : al, g: ghost });
          for (let i = 2; i < q.length; i++) tri(a, S[q[i - 1]], S[q[i]]);
        };
        if (g.quads) g.quads.forEach(cell); else if (g.cells && !g.src) g.cells.forEach(cell); else for (let i = 0; i < g.idx.length; i += 3) cell([g.idx[i], g.idx[i + 1], g.idx[i + 2]]);
        (g.caps || []).forEach((q) => { const no = lift(q.ax, 0, 0, q.s), front = dot([no[0] / cam.s[0], no[1] / cam.s[1], no[2] / cam.s[2]], cam.d) > 0; if (!front && !ghost && li > (p.from || 0) && !p.gap) return; const L = q.loops.map((l) => { const o = []; for (let i = 0; i < l.length; i += 2) { const w = lift(q.ax, l[i], l[i + 1], q.at); o.push(cam.P(w[0] + sh[0], w[1] + sh[1], w[2] + sh[2], [0, 0, 0])); } return o; }); let z = 0, m = 0; L.forEach((l) => l.forEach((w) => { z += w[2]; m++; })); items.push({ z: z / m + (front ? -.002 : .002) * cam.R, loops: L, col: tone(hue(p, front ? unit([no[0] / cam.s[0], no[1] / cam.s[1], no[2] / cam.s[2]]) : cam.d, front)), a: al }); L.forEach((l) => { for (let i = 2; i < l.length; i++) tri(l[0], l[i - 1], l[i]); }); });
      });
    }
    const line = (pts, p, st) => { c.strokeStyle = css(st.col, st.a); c.lineWidth = st.w; c.lineCap = st.dash ? "butt" : "round"; c.lineJoin = "round"; c.setLineDash(st.dash ? [st.dash * .56, st.dash * .44] : []); c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.stroke(); };
    const lines = [];
    for (const p of V.prims) {
      const al = V.alpha(p); if (!(al > 0) || p.k !== "line" || !p.g) continue;
      p.g.lines.forEach((l, li) => { const lay = p.g.lay ? p.g.lay[li] : 0; if (p.n != null && lay >= p.n || p.from && lay < p.from) return; const q = [], sh = (p.g.o && p.g.o[lay] || [0, 0, 0]).map((v) => v * (p.gap || 0)); for (let i = 0; i < l.length; i += 3) q.push(cam.P(l[i] + sh[0], l[i + 1] + sh[1], l[i + 2] + sh[2], [0, 0, 0])); lines.push([p, q, al]); });
    }
    const w0 = (p) => (p.w || 2) * k, dash = (p) => (p.dash ? (p.dash === true ? 11 : p.dash) * k : 0), seen = (q, eps) => { const x = Math.floor(q[0] / 3), y = Math.floor(q[1] / 3); let m = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (x + i >= 0 && y + j >= 0 && x + i < zw && y + j < zh && q[2] <= Z[(y + j) * zw + x + i] + eps) m++; else if (x + i < 0 || y + j < 0 || x + i >= zw || y + j >= zh) m++; return m > 2; };
    lines.forEach(([p, q, al]) => { if (p.look === "floor") line(q, p, { col: V.rgb(p.c, p.t), a: al, w: w0(p), dash: dash(p) }); else if (p.look !== "top" && p.look !== "in" && p.hide !== 0) line(q, p, { col: V.rgb(p.c, p.hide || .34), a: al, w: w0(p) * .72, dash: 8 * k }); });
    items.sort((a, b) => b.z - a.z);
    for (const t of items) { const s = css(t.col, t.a); c.fillStyle = s; c.beginPath(); (t.loops || [t.pts]).forEach((l) => { l.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); }); c.fill("evenodd"); if (!t.g && t.a > .95) { c.strokeStyle = s; c.lineWidth = .8; c.setLineDash([]); c.stroke(); } }
    const eps = .02 * cam.R;
    lines.forEach(([p, q, al]) => {
      if (p.look === "floor") return;
      const st = { col: V.rgb(p.c, p.t), a: al, w: w0(p) * (p.half ? .55 : 1), dash: dash(p) };
      if (p.look === "top" || p.look === "in") { line(q, p, st); return; }
      let run = [];
      for (let i = 1; i < q.length; i++) { const a = q[i - 1], b = q[i], n = max(1, Math.ceil(hyp(b[0] - a[0], b[1] - a[1]) / 9)); for (let j = 0; j < n; j++) { const m = (w) => [0, 1, 2].map((t) => a[t] + (b[t] - a[t]) * w), u = m(j / n), v = m((j + 1) / n); if (seen(m((j + .5) / n), eps)) { if (!run.length) run.push(u); run.push(v); } else { if (run.length) line(run, p, st); run = []; } } }
      if (run.length) line(run, p, st);
    });
    c.setLineDash([]);
  }

  /* =====================================================================
   *  8. Көрініс: кенеп, осьтер, белгілер, бұру, тұтқа
   * ===================================================================== */
  const FONT = "Inter, InterA, InterR, system-ui, sans-serif", ICON = { back: '<path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v4.5h4.5"/>', free: '<path d="M12 3v18M3 12h18"/><path d="m9 6 3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>' };
  let moved3d = false;                                      // «Бұр» кеңесі бірінші бұрғанға дейін ғана көрінеді
  const TURN = "Саусақпен бұр", TURNM = "Тінтуірмен бұр";
  class View {
    constructor(ctx, o) {
      const h = ctx.h; this.ctx = ctx; this.o = o || {}; this.cam = new Cam(); this.prims = []; this.tagsOf = new Map(); this.gripsOf = new Map(); this.marks = []; this.over = []; this.before = []; this.home = [.56, .4]; this.free = false; this.W = 0;
      this.el = h("div", "mp-view m3", { tabindex: 0, role: "group", "aria-label": "Кеңістіктегі сурет: жебе пернелерімен бұр, + және − пернелерімен үлкейт, 0 бастапқы көрініс" });
      this.cv = h("canvas", "", { "aria-hidden": "true" }); this.c = this.cv.getContext("2d");
      this.tags = h("div", "mp-tags", { "aria-hidden": "true" }); this.grips = h("div", "mp-grips"); this.tip = h("span", "m3-tip", { "aria-hidden": "true" });
      const but = (cls, name, ico, f) => { const b = h("button", "mp-reset " + cls, { type: "button", "aria-label": name, title: name, onclick: f }); b.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[ico]}</svg>`; return b; };
      this.bBack = but("", "Бастапқы көрініс", "back", () => this.reset()); this.bBack.hidden = true;
      this.bFree = but("m3-free", "Еркін бұру: жоғары-төмен сүйрегенде бет айналмайды, сурет бұрылады", "free", () => this.setFree(!this.free)); this.bFree.setAttribute("aria-pressed", "false"); this.bFree.hidden = !matchMedia("(any-pointer: coarse)").matches;
      this.el.append(this.cv, this.tags, this.grips, this.tip, this.bBack, this.bFree); ctx.stage.append(this.el);
      this.gestures();
      ctx.on("resize", () => this.size()); ctx.on("theme", () => { this.pal = {}; }); ctx.on("draw", () => this.frame());
      ctx.onEnd(() => this.free3d());
      this.pal = {}; this.fall = 0;
      GL.views.add(this); clearTimeout(GL.bye);
      this.start();
    }
    /** Three.js сурет экранға жақындағанда ғана сұралады; ол келгенше 2D суретшісі салып тұрады. */
    start() { const go = this.ctx.loop(() => { boot().then(() => { if (!this.dead) { this.gl = new Glass(this); this.ctx.redraw(); } }, () => { this.fall = 1; this.el.classList.add("is-flat"); this.ctx.redraw(); }); return false; }); return go; }
    free3d() { this.dead = true; if (this.gl) this.gl.free(); this.gl = null; this.prims.length = 0; leave(this); }

    /* ---- түс ---- */
    get k() { return this.ctx.big ? clamp(this.W / 760, 1, 2) : 1; }
    /** Рөлдік түс [0..1]; t - фонға араластыру үлесі (1 - таза түс). */
    rgb(role, t) {
      const id = role + (t == null ? 1 : t); if (this.pal[id]) return this.pal[id];
      const m = (r) => (this.ctx.color(r).match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map((v) => +v / 255), a = m(role || "main");
      if (t == null || t === 1) return (this.pal[id] = a);
      const b = m("bg"), c = a.map((v, i) => b[i] + (v - b[i]) * t), g = (c[0] + c[1] + c[2]) / 3; return (this.pal[id] = t < 0 || role === "line" || role === "soft" ? c : c.map((v) => clamp(g + (v - g) * 1.28, 0, 1)));   // ашық реңк бозарып кетпейді
    }
    get dark() { const b = this.rgb("bg"); return b[0] + b[1] + b[2] < 1.2; }
    alpha(p) { return p.on === false ? 0 : (p.o == null ? 1 : p.o) * (p.name ? this.ctx.show(p.name) : 1); }
    lit(p) { return p.name ? this.ctx.lit(p.name) : 0; }

    /* ---- бөліктер ---- */
    /** {k: "mesh" | "line", g: тор не {lines}, look, c: рөл, t: түстің қанықтығы, a: мөлдірлігі, name: қабаты …} */
    add(p) { this.prims.push(p); return p; }
    drop(p) { const i = this.prims.indexOf(p); if (i >= 0) this.prims.splice(i, 1); }
    /** Тордың толық жиыны: өзі, қырлары, силуэті. */
    body(g, o) {
      o = o || {};
      const m = this.add(Object.assign({ k: "mesh", g, look: "ghost", c: "main", a: .2 }, o)), out = { mesh: m, all: [m] };
      const e = { c: o.lc || o.c || "main", w: 2.2, name: o.name };
      if (g.lines && g.lines.length) out.all.push(out.edge = this.add(Object.assign({ k: "line", g: { lines: g.lines }, lit: true }, e)));
      if (g.rim && g.rim.length) out.all.push(out.rim = this.add(Object.assign({ k: "line", g: { lines: g.rim }, lit: true }, e)));
      if (o.sil !== false) { out.sil = this.add(Object.assign({ k: "line", g: null, half: true, bias: .004, solid: true, hide: .3 }, e, { w: 4 })); out.all.push(out.sil); this.before.push(() => { if (!m.g || !m.g.nor || m.on === false) { out.sil.g = null; return; } const l = rimOf(m.g, this.cam.eye); out.sil.g = l.length ? { lines: l } : null; }); }
      return out;
    }

    /* ---- көрініс терезесі ---- */
    /** Нысананың шегі. pts - бейнеге сыюы тиіс нүктелер; o: {az, el, q: z масштабы, axes: false} */
    frameBox(lo, hi, pts, o) {
      o = o || {};
      this.lo = lo; this.hi = hi; this.pts = pts; this.fr = o;
      const w = [0, 1, 2].map((i) => hi[i] - lo[i]), s = this.cam.s = o.s || [1, 1, 1];
      const S = this.S = max(w[0] * s[0], w[1] * s[1], w[2] * s[2]) || 1, O = this.O = [0, 0, 0], A = this.A = [];
      for (let i = 0; i < 3; i++) {
        const W = max(w[i], S / s[i] * .25); O[i] = lo[i] > 0 ? (lo[i] <= 1.05 * W ? 0 : lo[i]) : hi[i] < 0 ? (-hi[i] <= 1.05 * W ? 0 : lo[i]) : 0;
        const e = S / s[i], a = min(lo[i], O[i]), b = max(hi[i], O[i]); A.push([a - (a < O[i] ? .1 : .02) * e, b + .17 * e]);
      }
      const all = pts.slice(), axes = o.axes !== false; this.homes = o.homes || [[o.az == null ? .56 : o.az, o.el == null ? .4 : o.el]];
      if (axes) A.forEach((r, i) => r.forEach((v) => { const p = O.slice(); p[i] = v; all.push(p[0], p[1], p[2]); }));
      const c = [0, 1, 2].map((i) => (lo[i] + hi[i]) / 2);
      let R = 0; for (let j = 0; j < all.length; j += 3) R = max(R, hyp((all[j] - c[0]) * s[0], (all[j + 1] - c[1]) * s[1], (all[j + 2] - c[2]) * s[2]));
      this.cam.c = c; this.cam.R = R || 1; this.all = all;
      if (o.az != null && !this.turned) { this.home = [o.az, o.el]; this.cam.az = o.az; this.cam.el = o.el; }
      if (axes) this.floor();
      this.size(true);
    }
    /** Осьтер, табан жазықтықтағы тор, сандар. */
    floor() {
      (this.axis || []).forEach((p) => this.drop(p));
      const { O, A, lo, hi, S } = this, s = this.cam.s, st = this.step = [0, 1, 2].map((i) => niceStep(max(hi[i] - lo[i], .25 * S / s[i]), 4)), eq = s[0] === s[1] && s[1] === s[2];
      if (eq) { const m = niceStep(S, 5); [0, 1, 2].forEach((i) => { st[i] = (hi[i] - lo[i]) / m >= .99 ? m : st[i]; }); }
      const grid = [], a = [0, 1].map((i) => { const g = eq ? max(st[0], st[1]) : st[i]; return [Math.floor(min(lo[i], O[i]) / g + 1e-6) * g, Math.ceil(max(hi[i], O[i]) / g - 1e-6) * g, g]; });
      for (let i = 0; i < 2; i++) for (let v = a[i][0]; v <= a[i][1] + 1e-9; v += a[i][2]) { const p = [0, 0, O[2]], q = [0, 0, O[2]]; p[i] = q[i] = v; p[1 - i] = a[1 - i][0]; q[1 - i] = a[1 - i][1]; grid.push([...p, ...q]); }
      const ax = A.map((r, i) => { const p = O.slice(), q = O.slice(); p[i] = r[0]; q[i] = r[1]; return [...p, ...q]; });
      this.axis = [this.fr.grid === false ? null : this.add({ k: "line", look: "floor", g: { lines: grid }, c: "line", t: .85, w: 1 }), this.add({ k: "line", g: { lines: ax }, c: "soft", w: 1.7, hide: .5 })].filter(Boolean);
      this.ticks = [];
      for (let i = 0; i < 3; i++) for (let v = Math.ceil(A[i][0] / st[i] - 1e-9) * st[i]; v <= max(hi[i], O[i]) + .02 * S / s[i]; v += st[i]) { if (abs(v - O[i]) < 1e-9 * st[i] + 1e-12 && O[i] === 0 || v < lo[i] - .02 * S / s[i] && v < O[i]) continue; this.ticks.push([i, v]); }
    }
    size(force) {
      const w = Math.floor(this.ctx.stage.clientWidth || 300), d = clamp(window.devicePixelRatio || 1, 1, 2), big = this.ctx.big, phone = w < 480;
      if (!this.all) return;
      if (w !== this.W || d !== this.d || force) {
        this.W = w; this.d = d; this.cam.W = w; this.cam.H = 1000; this.pad = 25 * this.k; this.cam.fit(this.all, this.pts, this.homes, this.pad);
        const [X, Y] = this.cam.need, r = clamp(Y / X, phone ? .8 : .5, phone ? 1.02 : .64), hh = Math.round(clamp(w * r, min(240, w), big ? max(320, innerHeight * .66) : 470));
        this.H = this.cam.H = hh; this.cv.width = Math.round(w * d); this.cv.height = Math.round(hh * d); this.el.style.height = hh + "px"; this.el.style.setProperty("--mp-k", this.k);
        this.cam.fit(this.all, this.pts, this.homes, this.pad);
      }
      this.ctx.redraw();
    }
    /** Камераны жайлап апару. */
    fly(az, el, k, quick) {
      if (this._fly) this._fly();
      const c = this.cam, a = [c.az, c.el, c.k], b = [a[0] + ((az - a[0] + 3 * Math.PI) % PI2 + PI2) % PI2 - Math.PI, el, k == null ? c.k : k];
      if (quick || this.ctx.still || !this.ctx.visible) { [c.az, c.el, c.k] = b; this.ctx.redraw(); return; }
      let t0 = 0;
      this._fly = this.ctx.loop((now) => { t0 = t0 || now; const t = clamp((now - t0) / 650, 0, 1), e = t < .5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2; [c.az, c.el, c.k] = a.map((v, i) => v + (b[i] - v) * e); this.ctx.redraw(); return t < 1; });
    }
    /** Программаның қалаған жағы: оқушы өзі бұрмаған болса ғана бұрылады. */
    look(az, el, quick) { this.home = [az, el]; if (!this.turned) this.fly(az, el, null, quick); }
    reset() { this.turned = false; this.bBack.hidden = true; this.fly(this.home[0], this.home[1], 1); this.el.focus({ preventScroll: true }); }
    turn(da, de) { const c = this.cam; if (this._fly) this._fly(); c.az = (c.az + da) % PI2; c.el = clamp(c.el + de, -1.45, 1.55); this.touched(); }
    zoom(f) { const c = this.cam; c.k = clamp(c.k * f, .5, 6); this.touched(); }
    touched() { this.turned = true; this.bBack.hidden = false; if (!moved3d) { moved3d = true; GL.views.forEach((v) => v.ctx.redraw()); } this.ctx.redraw(); }
    setFree(on) { this.free = on; this.el.classList.toggle("is-free", on); this.bFree.setAttribute("aria-pressed", String(on)); this.ctx.say(on ? "Еркін бұру қосылды: сурет барлық жаққа бұрылады" : "Еркін бұру өшірілді"); }
    gestures() {
      const el = this.el, pts = new Map(), at = (e) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      let live = false, start = null, vel = [0, 0], last = 0, stop = null;
      el.addEventListener("pointerdown", (e) => { if (e.button) return; if (e.pointerType === "touch") this.bFree.hidden = false; if (stop) stop(); stop = null; pts.set(e.pointerId, at(e)); start = at(e); live = pts.size > 1; vel = [0, 0]; });
      el.addEventListener("pointermove", (e) => {
        const p = pts.get(e.pointerId), q = at(e); if (!p) return;
        if (pts.size === 2) { const o = [...pts].find(([id]) => id !== e.pointerId)[1], a = hyp(p[0] - o[0], p[1] - o[1]), b = hyp(q[0] - o[0], q[1] - o[1]); pts.set(e.pointerId, q); if (a > 8 && b > 8) this.zoom(b / a); return; }
        if (!live && hyp(q[0] - start[0], q[1] - start[1]) < 5) return;
        if (!live) { live = true; el.classList.add("is-moving"); try { el.setPointerCapture(e.pointerId); } catch (x) { /* меңзер кетіп қалды */ } }
        pts.set(e.pointerId, q);
        const v = e.pointerType !== "touch" || this.free, s = 2.6 / max(260, min(this.W, 620)), a = -(q[0] - p[0]) * s, b = v ? (q[1] - p[1]) * s : 0, dt = max(1, e.timeStamp - last); last = e.timeStamp;
        vel = [a / dt, b / dt]; this.turn(a, b);
      });
      const up = (e) => { if (!pts.delete(e.pointerId)) return; el.classList.remove("is-moving"); if (e.type === "pointerup" && live && e.timeStamp - last < 60 && !this.ctx.still && hyp(vel[0], vel[1]) > 3e-4) { let t0 = 0; stop = this.ctx.loop((now) => { const dt = t0 ? min(50, now - t0) : 16; t0 = now; const g = Math.exp(-dt / 170); vel = [vel[0] * g, vel[1] * g]; this.turn(clamp(vel[0], -.006, .006) * dt, clamp(vel[1], -.006, .006) * dt); return hyp(vel[0], vel[1]) > 6e-5; }); } live = false; };
      el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
      const two = (e) => { if (e.touches.length > 1 || this.free && e.target.closest(".mp-reset") == null) e.preventDefault(); };
      el.addEventListener("touchstart", (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false }); el.addEventListener("touchmove", two, { passive: false });
      el.addEventListener("wheel", (e) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); this.zoom(Math.exp(-clamp(e.deltaY, -60, 60) * .005)); }, { passive: false });
      el.addEventListener("keydown", (e) => {
        if (e.target !== el || e.altKey || e.ctrlKey || e.metaKey) return;
        const s = e.shiftKey ? .035 : .14, f = { ArrowLeft: () => this.turn(-s, 0), ArrowRight: () => this.turn(s, 0), ArrowUp: () => this.turn(0, s), ArrowDown: () => this.turn(0, -s), "+": () => this.zoom(1.2), "=": () => this.zoom(1.2), "-": () => this.zoom(1 / 1.2), 0: () => this.reset(), Home: () => this.reset(), " ": this.space }[e.key];
        if (f) { e.preventDefault(); e.stopPropagation(); f(); }
      });
    }

    /* ---- бір кадр ---- */
    frame() {
      const c = this.c, d = this.d; if (!this.W || this.dead) return;
      this.cam.hold();
      this.before.forEach((f) => f());
      if (this.gl && !GL.lost) { try { this.gl.render(c, this.W, this.H, d); } catch (e) { GL.off = true; this.gl = null; paint2d(this, c, this.W, this.H, d); } } else paint2d(this, c, this.W, this.H, d);
      c.setTransform(d, 0, 0, d, 0, 0); c.setLineDash([]);
      this.busy = []; this.tagsOf.forEach((t) => { t.on = false; }); this.gripsOf.forEach((g) => { g.on = false; });
      if (this.axis && this.axis.length) this.numbers(c);
      this.over.forEach((f) => f(c, this));
      this.place(); this.gripsOf.forEach((g) => { g.el.hidden = !g.on; });
      const tip = !moved3d && !this.o.still; if (this.tip.hidden === tip) this.tip.hidden = !tip; if (tip) { const s = matchMedia("(pointer: coarse)").matches ? TURN : TURNM; if (this.tip.textContent !== s) this.tip.textContent = s; }
    }
    numbers(c) {
      const k = this.k, cam = this.cam, soft = this.ctx.color("soft"), O = cam.at(this.O), fs = 12.5 * k, names = this.fr.names || ["x", "y", "z"];
      c.lineCap = "round"; c.lineJoin = "round"; c.font = `500 ${fs}px ${FONT}`;
      const dir = [0, 1, 2].map((i) => { const p = this.O.slice(); p[i] = this.A[i][1]; const e = cam.at(p), l = hyp(e[0] - O[0], e[1] - O[1]); return { e, l, x: (e[0] - O[0]) / (l || 1), y: (e[1] - O[1]) / (l || 1) }; });
      dir.forEach((q, i) => {
        if (q.l < 14 * k) return;
        c.fillStyle = soft; c.beginPath(); c.moveTo(q.e[0] + 4 * k * q.x, q.e[1] + 4 * k * q.y); for (const s of [-1, 1]) c.lineTo(q.e[0] - 7 * k * q.x + s * 3.6 * k * q.y, q.e[1] - 7 * k * q.y - s * 3.6 * k * q.x); c.closePath(); c.fill();
        this.tag("ax" + i, { px: q.e[0] + 13 * k * q.x, py: q.e[1] + 13 * k * q.y, t: names[i], c: "soft", dir: [0, 0], fix: true });
      });
      const side = dir.map((q, i) => { let n = [-q.y, q.x]; const w = i === 2 ? n[0] > 0 : n[1] < 0; if (w) n = [-n[0], -n[1]]; return n; });
      const put = [];
      this.ticks.forEach(([i, v]) => {
        if (dir[i].l < 50 * k) return;
        const p = this.O.slice(); p[i] = v; const q = cam.at(p), n = side[i], s = this.ctx.fmt(v, max(0, -Math.floor(Math.log10(this.step[i]) + 1e-9))), w = c.measureText(s).width, x = q[0] + n[0] * (7 * k + w / 2), y = q[1] + n[1] * (6 * k + fs / 2);
        c.strokeStyle = soft; c.lineWidth = 1.4 * k; c.beginPath(); c.moveTo(q[0] - n[0] * 3 * k, q[1] - n[1] * 3 * k); c.lineTo(q[0] + n[0] * 3 * k, q[1] + n[1] * 3 * k); c.stroke();
        if (put.some((b) => abs(b[0] - x) < (b[2] + w) / 2 + 3 * k && abs(b[1] - y) < fs + 1)) return;
        put.push([x, y, w]); this.busy.push([x - w / 2 - 2, y - fs / 2, x + w / 2 + 2, y + fs / 2, 1]);
        c.textAlign = "center"; c.textBaseline = "middle"; c.lineWidth = 3.4 * k; c.strokeStyle = this.ctx.color("bg", .82); c.strokeText(s, x, y); c.fillStyle = soft; c.fillText(s, x, y);
      });
    }
    /** Экрандағы нүкте: іші боялған дөңгелек. */
    dot(p, o) {
      o = o || {}; const q = this.cam.at(p), c = this.c, r = (o.r || 5) * this.k, a = o.a == null ? 1 : o.a; if (!(a > 0)) return q;
      c.setLineDash([]); c.beginPath(); c.arc(q[0], q[1], r, 0, 7); c.fillStyle = this.ctx.color(o.hole ? "bg" : o.c || "main", a); c.lineWidth = 2.2 * this.k; c.strokeStyle = this.ctx.color(o.hole ? o.c || "main" : "bg", a); if (o.hole) { c.fill(); c.stroke(); } else { c.stroke(); c.fill(); }
      this.busy.push([q[0] - r, q[1] - r, q[0] + r, q[1] + r, 3]); return q;
    }
    /** Белгі: {p: [x, y, z] не px, py; t: TeX не мәтін; c, a, box, dir: [dx, dy] - қай жаққа шығарылады, fix} */
    tag(id, o) {
      let t = this.tagsOf.get(id); if (!t) { const e = this.ctx.h("span", "mp-tag"); this.tags.append(e); this.tagsOf.set(id, t = { el: e, w: 0 }); }
      if (t.s !== o.t) { this.ctx.tex(t.el, o.t); t.s = o.t; t.w = 0; } t.o = o; t.on = o.a !== 0;
    }
    place() {
      const k = this.k, live = [], cen = this.cam.at(this.cam.c);
      this.tagsOf.forEach((t) => { if (!t.on) { if (!t.el.hidden) t.el.hidden = true; return; } if (t.el.hidden) t.el.hidden = false; const cl = "mp-tag c-" + (t.o.c || "main") + (t.o.box ? " is-box" : ""); if (t.el.className !== cl) { t.el.className = cl; t.w = 0; } if (!t.w || t.k !== k) { t.w = t.el.offsetWidth; t.h = t.el.offsetHeight; t.k = k; } live.push(t); });
      live.sort((a, b) => (b.o.fix ? 9 : b.o.z || 0) - (a.o.fix ? 9 : a.o.z || 0));
      const hit = (x, y, w, h) => { let s = 0; for (const b of this.busy) { const u = min(x + w, b[2]) - max(x, b[0]), v = min(y + h, b[3]) - max(y, b[1]); if (u > 0 && v > 0) s += u * v * b[4]; } return s; };
      for (const t of live) {
        const o = t.o, q = o.p ? this.cam.at(o.p) : [o.px, o.py], w = t.w, h = t.h, out = unit([q[0] - cen[0], q[1] - cen[1] - 1e-3, 0]), want = o.dir || [out[0], out[1]]; let best = null;
        for (let i = 0; i < (o.fix ? 1 : 16); i++) {
          const g = (o.gap == null ? 9 : o.gap) * k * (i < 8 ? 1 : 2.4), a = Math.atan2(want[1], want[0]) + [0, 1, -1, 2, -2, 3, -3, 4][i % 8] * Math.PI / 4, ux = o.fix ? want[0] : Math.cos(a), uy = o.fix ? want[1] : Math.sin(a);
          const x = clamp(q[0] + ux * (g + w / 2) - w / 2, 2, this.W - w - 2), y = clamp(q[1] + uy * (g + h / 2) - h / 2, 2, this.H - h - 2), s = o.fix ? 0 : hit(x, y, w, h) + i * 26 - (t.i === i ? 30 : 0);
          if (!best || s < best.s) best = { s, x, y, i };
        }
        t.i = best.i; t.el.style.transform = `translate(${best.x.toFixed(1)}px,${best.y.toFixed(1)}px)`; t.el.style.opacity = o.a == null ? 1 : o.a; this.busy.push([best.x, best.y, best.x + w, best.y + h, 4]);
      }
    }
    /** Сүйрейтін тұтқа. o: {p, dirs: [[1, 0, 0], …] - қозғалатын бағыттары, aria, text, step, move(q - жаңа орны), c} */
    grip(id, o) {
      let g = this.gripsOf.get(id); const h = this.ctx.h;
      if (!g) {
        const e = h("button", "mp-grip", { type: "button", role: "slider", "aria-valuemin": 0, "aria-valuemax": 100 }, h("i")), tip = h("span", "mp-hint", { "aria-hidden": "true", text: "Сүйре" });
        this.grips.append(e); this.gripsOf.set(id, g = { el: e }); if (o.hint) e.append(tip);
        const act = (p) => { if (tip.isConnected) tip.remove(); g.o.move(p); this.ctx.redraw(); };
        e.addEventListener("pointerdown", (ev) => { if (ev.button) return; ev.stopPropagation(); const r = this.el.getBoundingClientRect(), q = this.cam.at(g.o.p); g.dx = ev.clientX - r.left - q[0]; g.dy = ev.clientY - r.top - q[1]; g.held = true; e.classList.add("is-held"); try { e.setPointerCapture(ev.pointerId); } catch (x) { /* меңзер кетіп қалды */ } });
        e.addEventListener("pointermove", (ev) => { if (!g.held) return; ev.stopPropagation(); const r = this.el.getBoundingClientRect(); act(this.pick(g.o.p, g.o.dirs, ev.clientX - r.left - g.dx, ev.clientY - r.top - g.dy)); });
        const up = (ev) => { if (g.held) { ev.stopPropagation(); g.held = false; e.classList.remove("is-held"); } };
        e.addEventListener("pointerup", up); e.addEventListener("pointercancel", up); e.addEventListener("lostpointercapture", up);
        e.addEventListener("keydown", (ev) => { const s = (g.o.step || .1) * (ev.shiftKey ? 10 : 1), D = g.o.dirs, m = { ArrowRight: [D.length - 1, s], ArrowLeft: [D.length - 1, -s], ArrowUp: [0, D.length > 1 ? -s : s], ArrowDown: [0, D.length > 1 ? s : -s] }[ev.key]; if (!m) return; ev.preventDefault(); ev.stopPropagation(); act(add(g.o.p, D[m[0]], m[1])); });
      }
      g.o = o; g.on = o.a !== 0; if (!g.on) return;
      const q = this.cam.at(o.p); g.el.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px)`; g.el.dataset.c = o.c || "main"; g.el.classList.toggle("tip-l", q[0] > this.W - 90);
      if (g.text !== o.text) { g.text = o.text; g.el.setAttribute("aria-valuetext", o.text); g.el.setAttribute("aria-valuenow", String(Math.round((o.at || 0) * 100))); } if (g.aria !== o.aria) { g.aria = o.aria; g.el.setAttribute("aria-label", o.aria); }
      this.busy.push([q[0] - 11, q[1] - 11, q[0] + 11, q[1] + 11, 6]);
    }
    /** Экрандағы (px, py) нүктесіне сәйкес p + Σ t·dirs орны (Ньютон, 1 не 2 бағыт). */
    pick(p, dirs, px, py) {
      let q = p.slice(); const h = this.S * 1e-3;
      for (let i = 0; i < 6; i++) {
        const a = this.cam.at(q), ex = px - a[0], ey = py - a[1], J = dirs.map((d) => { const b = this.cam.at(add(q, d, h)); return [(b[0] - a[0]) / h, (b[1] - a[1]) / h]; });
        if (J.length === 1) { const n = J[0][0] * J[0][0] + J[0][1] * J[0][1]; if (n < 1) break; q = add(q, dirs[0], (ex * J[0][0] + ey * J[0][1]) / n); }
        else { const D = J[0][0] * J[1][1] - J[0][1] * J[1][0]; if (abs(D) < 4) break; q = add(add(q, dirs[0], (ex * J[1][1] - ey * J[1][0]) / D), dirs[1], (J[0][0] * ey - J[0][1] * ex) / D); }
      }
      return q;
    }
  }

  /* =====================================================================
   *  9. Сырғытпа-график: тұтқаны S(t) графигінің өз бойымен жүргіземіз, артындағы бағаналар - қосылған қабаттар
   * ===================================================================== */
  class Strip {
    /** o: {a, b, f(t), n, done, xl: "x", yl: "S(x)", what: "қима ауданы", aria, text(t), on(t), bars: [биіктіктер] } */
    constructor(ctx, o) {
      const h = ctx.h; this.ctx = ctx; this.o = o; this.t = o.t == null ? o.a : o.t;
      this.el = h("div", "m3-strip", { role: "slider", tabindex: 0, "aria-label": o.aria || "Қиманың орны", "aria-valuemin": 0, "aria-valuemax": 100 });
      this.cv = h("canvas", "", { "aria-hidden": "true" }); this.lab = h("span", "m3-yl"); this.head = h("div", "m3-head", null, this.lab); this.xl = h("span", "m3-xl", { "aria-hidden": "true" }); this.el.append(this.cv, this.xl); this.box = h("div", "m3-graph", null, this.head, this.el); (o.into || ctx.stage).after(this.box);
      const at = (e) => { const r = this.cv.getBoundingClientRect(); return clamp((e.clientX - r.left - this.x0) / (this.x1 - this.x0), 0, 1); }, put = (u) => { this.used = true; const O = this.o; this.move(O.a + u * (O.b - O.a), true); };
      let id = null, sx = 0, live = false;
      this.el.addEventListener("pointerdown", (e) => { if (e.button) return; id = e.pointerId; sx = e.clientX; live = e.pointerType !== "touch"; if (live) { try { this.el.setPointerCapture(id); } catch (x) { /* меңзер кетіп қалды */ } put(at(e)); } });
      this.el.addEventListener("pointermove", (e) => { if (e.pointerId !== id) return; if (!live && abs(e.clientX - sx) < 4) return; if (!live) { live = true; try { this.el.setPointerCapture(id); } catch (x) { /* меңзер кетіп қалды */ } } put(at(e)); });
      const up = (e) => { if (e.pointerId !== id) return; if (e.type === "pointerup" && !live) put(at(e)); id = null; };
      this.el.addEventListener("pointerup", up); this.el.addEventListener("pointercancel", up);
      this.el.addEventListener("keydown", (e) => { const O = this.o, w = O.b - O.a, s = w / 50, m = { ArrowLeft: -s, ArrowDown: -s, ArrowRight: s, ArrowUp: s, PageDown: -5 * s, PageUp: 5 * s, Home: -2 * w, End: 2 * w }[e.key]; if (m == null || e.altKey || e.ctrlKey || e.metaKey) return; e.preventDefault(); e.stopPropagation(); this.used = true; this.move(clamp(this.t + m, min(O.a, O.b), max(O.a, O.b)), true); });
      ctx.on("draw", () => this.draw()); ctx.on("resize", () => { this.W = 0; });
      this.set(o);
    }
    set(o) {
      Object.assign(this.o, o); const O = this.o, N = 160, v = [];
      for (let i = 0; i <= N; i++) { const e = i === 0 ? 1e-7 : i === N ? 1 - 1e-7 : i / N, y = O.f(O.a + (O.b - O.a) * e); v.push(isFinite(y) ? y : 0); }
      this.v = v; this.hi = max(...v, 0); this.lo = min(...v, 0); if (this.hi - this.lo < 1e-12) this.hi = this.lo + 1;
      this.ctx.tex(this.lab, O.yl); this.ctx.tex(this.xl, O.xl); this.W = 0;
      if (o.aria) this.el.setAttribute("aria-label", o.aria);
      this.say(); this.ctx.redraw();
    }
    say() { const O = this.o, s = O.text(this.t); if (s !== this.s) { this.s = s; this.el.setAttribute("aria-valuetext", s); this.el.setAttribute("aria-valuenow", String(Math.round((this.t - O.a) / (O.b - O.a) * 100))); } }
    move(t, tell) { this.t = t; if (tell) this.o.on(t); this.say(); this.ctx.redraw(); }
    draw() {
      const O = this.o, ctx = this.ctx, big = ctx.big, w = this.cv.clientWidth, hh = this.cv.clientHeight, d = clamp(window.devicePixelRatio || 1, 1, 2), k = big ? 1.5 : 1, c = this.cv.getContext("2d"), col = ctx.color; if (!w) return;
      if (this.cv.width !== Math.round(w * d) || this.cv.height !== Math.round(hh * d)) { this.cv.width = Math.round(w * d); this.cv.height = Math.round(hh * d); }
      const L = this.x0 = 16 * k, R = this.x1 = w - 24 * k, T = 12 * k, B = hh - 21 * k, X = (t) => L + (t - O.a) / (O.b - O.a) * (R - L), Y = (v) => B - (v - this.lo) / (this.hi - this.lo) * (B - T), N = this.v.length - 1;
      c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, hh); c.lineJoin = "round";
      const zero = Y(0), trace = (n0, n1) => { for (let i = n0; i <= n1; i++) c.lineTo(L + i / N * (R - L), Y(this.v[i])); };
      c.fillStyle = col("two", .1); c.beginPath(); c.moveTo(L, zero); trace(0, N); c.lineTo(R, zero); c.closePath(); c.fill();
      if (O.bars) { const n = O.bars.length, bw = (R - L) / n, gap = bw > 9 ? 1.6 : bw > 5 ? .8 : 0; O.bars.forEach((v, i) => { const y = Y(v), x = L + i * bw + gap / 2, on = i < O.done; c.fillStyle = col("main", on ? .62 : .1); c.fillRect(x, min(y, zero), bw - gap, abs(zero - y)); if (bw > 7) { c.strokeStyle = col("main", on ? .95 : .4); c.lineWidth = 1; c.strokeRect(x + .5, min(y, zero) + .5, bw - gap - 1, max(0, abs(zero - y) - 1)); } }); }
      c.strokeStyle = col("two"); c.lineWidth = 2.6 * k; c.beginPath(); trace(0, N); c.stroke();
      c.strokeStyle = col("soft", .9); c.lineWidth = 1.3 * k; c.beginPath(); c.moveTo(L - 6 * k, zero); c.lineTo(R + 12 * k, zero); c.stroke();
      c.font = `500 ${12.5 * k}px ${FONT}`; c.textBaseline = "top"; c.fillStyle = col("soft");
      const pi = O.pi, step = pi ? Math.PI / ((O.b - O.a) > 4 ? 1 : (O.b - O.a) > 2 ? 2 : 4) * ((O.b - O.a) > 10 ? 2 : 1) : niceStep(abs(O.b - O.a), w < 420 ? 5 : 9), nd = pi ? 0 : max(0, -Math.floor(Math.log10(step) + 1e-9));
      let last = -99; for (let i = Math.ceil(min(O.a, O.b) / step - 1e-9); i * step <= max(O.a, O.b) + 1e-9 * step; i++) { const x = X(i * step), s = pi ? P2.piText(i * step / Math.PI) : ctx.fmt(i * step, nd), m = c.measureText(s).width; c.beginPath(); c.moveTo(x, zero - 2.5 * k); c.lineTo(x, zero + 2.5 * k); c.stroke(); if (x - m / 2 < last + 6 || x + m / 2 > w - 20 * k) continue; c.textAlign = "center"; c.fillText(s, x, B + 6 * k); last = x + m / 2; }
      const x = X(this.t), v = O.f(clamp(this.t, min(O.a, O.b) + 1e-7 * abs(O.b - O.a), max(O.a, O.b) - 1e-7 * abs(O.b - O.a))), y = Y(isFinite(v) ? clamp(v, this.lo, this.hi) : 0);
      c.strokeStyle = col("two"); c.lineWidth = 2 * k; c.beginPath(); c.moveTo(x, zero); c.lineTo(x, y); c.stroke();
      c.beginPath(); c.arc(x, y, 8.5 * k, 0, 7); c.fillStyle = col("bg"); c.fill(); c.beginPath(); c.arc(x, y, 6.6 * k, 0, 7); c.fillStyle = col("two"); c.fill();
      if (!this.used && !ctx.solved) { const s = "Сүйре", m = c.measureText(s).width + 18 * k, r = x + 16 * k + m < w; c.font = `600 ${12.5 * k}px ${FONT}`; const bx = r ? x + 14 * k : x - 14 * k - m, by = clamp(y - 11 * k, 2, B - 24 * k); c.fillStyle = col("ink"); c.beginPath(); if (c.roundRect) c.roundRect(bx, by, m, 22 * k, 11 * k); else c.rect(bx, by, m, 22 * k); c.fill(); c.fillStyle = col("bg"); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(s, bx + m / 2, by + 11.5 * k); }
    }
  }

  /* =====================================================================
   * 10. Дене: қималар, қабаттар, қосынды
   * ===================================================================== */
  const AX = { x: 0, y: 1, z: 2 }, GREEK = { theta: "\\theta", phi: "\\varphi", rho: "\\rho" }, letter = (v) => GREEK[v] || v;
  const DIRNAME = { x: ["S", "қима ауданы"], y: ["S", "қима ауданы"], z: ["S", "қима ауданы"], r: ["S", "қабықшаның ауданы"], rho: ["S", "сфералық қабаттың ауданы"], theta: ["I", "ішкі екі интегралдың мәні"], phi: ["I", "ішкі екі интегралдың мәні"] };
  /** Қай бағытпен қабаттауға болады: сыртқы айнымалы бірінші, содан кейін координата осьтері. */
  function ways(d) {
    const out = d.p.every((p) => p[2][0] === d.p[0][2][0]) && d.c !== "aff" ? d.p[0][2][0] : null, flat = d.c === "xyz" || d.c === "aff" ? ["x", "y", "z"] : d.c === "cyl" ? [d.ax || "z", (d.ax || "z") === "z" ? "x" : "z"] : ["z", "x"], l = out ? [out] : [];
    flat.forEach((v) => { if (!l.includes(v)) l.push(v); });
    return l;
  }
  /** by бағытымен қабаттау: шектері мен S(t). Сыртқы айнымалы бойынша S - интегралдың дәл өзі; басқа ось бойынша - тордың қимасы (екі торды салыстырып түзетілген). */
  function profile(d, by, g, f) {
    const outer = d.c !== "aff" && d.p.every((p) => p[2][0] === by), i = AX[by];
    if (outer) {
      const S = d.p.map((p) => { const R = region(d, p); return [R.a0, R.a1, layer(R, f)]; }), a = min(...S.map((s) => s[0])), b = max(...S.map((s) => s[1])), memo = new Map();
      return { a, b, S: (t) => { if (memo.has(t)) return memo.get(t); const v = S.reduce((s, [p, q, h]) => s + (t >= p && t <= q ? h(t) : 0), 0); if (memo.size > 900) memo.clear(); memo.set(t, v); return v; } };
    }
    if (f) return null;
    const M = 240, a = g.lo[i], b = g.hi[i], one = (N) => { const G = solid(d, N, { bare: true }); return slices(G, i, a, b, M, true).map((s) => s.area); }, p = one(32), q = one(64), v = q.map((w, k) => { const e = (w - p[k]) / 3; return abs(e) < .02 * (abs(w) + 1e-12) ? w + e : w; });
    return { a, b, S: (t) => { const u = clamp((t - a) / (b - a) * M - .5, 0, M - 1), k = min(M - 2, Math.floor(u)); return v[k] + (u - k) * (v[k + 1] - v[k]); } };
  }
  /** n қабаттың торы. Жазық бағытта - қима контуры, қисық бағытта (r, rho, бұрыш) - шектері ортасында қатырылған жұқа дене. */
  function stack(d, by, P, g, n) {
    const h = (P.b - P.a) / n, layers = [], lines = [], lay = [], o = [], mid = (n - 1) / 2;
    if (AX[by] != null) {
      const ax = AX[by];
      slices(g, ax, P.a, P.b, n).forEach((s, k) => { const q = slab(s.loops.map((l) => thin(l, g.size * .0016)), ax, s.at - h / 2, s.at + h / 2); q.o = [0, 0, 0]; q.o[ax] = k - mid; o.push(q.o); layers.push(q); q.lines.forEach((l) => { lines.push(l); lay.push(k); }); });
    } else for (let k = 0; k < n; k++) {
      const a = P.a + k * h, m = a + h / 2, c = []; o.push(by === "r" ? [0, 0, (k - mid) * (d.ax && d.ax !== "z" ? 0 : 1)] : by === "rho" ? [0, 0, k - mid] : by === "theta" || d.c === "cyl" ? [Math.cos(m), Math.sin(m), 0] : [0, 0, mid - k]);
      if (by === "r" && d.ax && d.ax !== "z") o[k][AX[d.ax]] = k - mid;
      d.p.forEach((p) => { const R = region(d, p), a0 = max(a, R.a0), a1 = min(a + h, R.a1); if (a1 - a0 > 1e-9 * abs(P.b - P.a)) c.push(ply(d, p, a0, a1, n > 20 ? 16 : 24)); });
      const q = { pos: [], nor: [], idx: [], o: o[k] }; c.forEach((w) => { const s = q.pos.length / 3; for (const v of w.pos) q.pos.push(v); for (const v of w.nor) q.nor.push(v); for (const v of w.idx) q.idx.push(v + s); w.lines.forEach((l) => { lines.push(l); lay.push(k); }); });
      layers.push(q);
    }
    return { h, mesh: { layers }, edge: { lines, lay, o }, S: Array.from({ length: n }, (_, k) => P.S(P.a + (k + .5) * h)) };
  }
  /** t мәніндегі қима: торы мен контуры. */
  function cutAt(d, by, g, t, P) {
    const e = 1e-6 * (P.b - P.a), u = clamp(t, P.a + e, P.b - e);
    if (AX[by] != null) {
      const ax = AX[by], s = slices(g, ax, u - e, u + e, 1)[0], lines = s.loops.map((l) => { const n = l.length / 2, f = new Float64Array(3 * n + 3); for (let i = 0; i <= n; i++) f.set(lift(ax, l[2 * (i % n)], l[2 * (i % n) + 1], u), 3 * i); return f; });
      let c = [0, 0, 0], w = 0; s.loops.forEach((l) => { for (let i = 0; i < l.length; i += 2) { c = add(c, lift(ax, l[i], l[i + 1], u)); w++; } });
      return { mesh: { layers: [{ pos: [], nor: [], idx: [], caps: s.loops.length ? [{ ax, at: u, s: 1, loops: s.loops }] : [] }] }, edge: { lines }, mid: w ? c.map((v) => v / w) : null };
    }
    const faces = [], q = [0, 0, 0];
    d.p.forEach((p, k) => { const R = region(d, p); if (u < R.a0 || u > R.a1) return; const b0 = R.b0(u), b1 = R.b1(u), nb = R.round[1] ? 48 : 24, nc = R.round[0] ? 48 : 12; faces.push(sheet(nb, nc, (i, j, o) => { const b = b0 + (b1 - b0) * (1 - Math.cos(Math.PI * i / nb)) / 2, c0 = R.c0(u, b); return R.P(u, b, c0 + (R.c1(u, b) - c0) * j / nc, o); }, false, 8 * k)); });
    if (!faces.length) return { mesh: null, edge: null, mid: null };
    const m = weave(faces); let c = [0, 0, 0]; const n = m.pos.length / 3; for (let i = 0; i < n; i++) c = add(c, [m.pos[3 * i], m.pos[3 * i + 1], m.pos[3 * i + 2]], 1 / n);
    return { mesh: m, edge: { lines: m.rim }, mid: by === "theta" || by === "phi" && d.c === "cyl" ? c : null, q };
  }
  /** Осьтердің масштабы: дене тым ұзын не тым жалпақ болса, z (xyz-те кез келген ось) сығылады не созылады; ол туралы суретте жазылады. */
  function balance(w, round) {
    const s = [1, 1, 1], top = max(w[0], w[1]), nice = (v) => { const p = Math.pow(10, Math.floor(Math.log10(v))), m = v / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; };
    if (round !== true) { if (w[2] > 1.9 * top) s[2] = 1 / nice(w[2] / (1.25 * top)); else if (w[2] < .2 * top && w[2] > 0) s[2] = nice(.42 * top / w[2]); if (s[2] > 1 && s[2] * w[2] > 1.3 * top || s[2] < 1 && s[2] * w[2] < .3 * top) s[2] = 1; }
    if (!round && w[0] > 0 && w[1] > 0) { if (w[0] > 4 * w[1]) s[1] = nice(w[0] / w[1] / 2); else if (w[1] > 4 * w[0]) s[0] = nice(w[1] / w[0] / 2); }
    return s;
  }
  const scaleNote = (ctx, s) => { const n = ["x", "y", "z"].map((v, i) => (s[i] === 1 ? "" : s[i] < 1 ? `$${v}$ осі ${ctx.fmt(1 / s[i], 1)} есе сығылған` : `$${v}$ осі ${ctx.fmt(s[i], 1)} есе созылған`)).filter(Boolean); return n.length ? " Анық көрінуі үшін " + n.join(", ") + "." : ""; };
  const hull = (g, m) => { const n = g.pos.length / 3, st = max(1, Math.floor(n / (m || 240))), o = []; for (let i = 0; i < n; i += st) o.push(g.pos[3 * i], g.pos[3 * i + 1], g.pos[3 * i + 2]); for (const l of g.lines || []) for (let i = 0; i < l.length; i += 3 * max(1, Math.floor(l.length / 60))) o.push(l[i], l[i + 1], l[i + 2]); return o; };
  const VIEWS = { x: [.52, .36], y: [1.08, .36], z: [.62, .6], r: [.6, .62], theta: [.6, .7], phi: [.6, .62], rho: [.6, .45] }, LISTN = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 64];

  const ITEM = {};
  ITEM.solid = function (d, V, ctx) {
    const f = d.f ? fn(d.f, ["x", "y", "z"]) : null, g = solid(d, 40), all = ways(d).filter((w) => !f || d.p.every((p) => p[2][0] === w)), name = d.n;
    let by = d.by || all[0], n = 8, t, P, L, K = 0, open = 0, full = false;
    const box = V.body(g, { look: "ghost", a: V.dark ? .2 : .17, name }), slabs = V.add({ k: "mesh", look: "solid", c: "main", t: .74, stripe: .09, g: null, name }), rims = V.add({ k: "line", look: "in", c: "main", w: 1.3, g: null, name }), cut = V.add({ k: "mesh", look: "solid", c: "two", t: .8, flat: .55, g: null, name }), edge = V.add({ k: "line", look: "in", c: "two", w: 3, g: null, name });
    const meter = ctx.meter({ label: f ? "Қабаттардың қосындысы" : "Қабаттардың көлемі", exact: ctx.data.ex, nd: 3, trail: true });
    const val = (s) => { const [q, w] = f ? ["I", "қимадағы қосынды"] : DIRNAME[by]; return `${plain(by)} = ${ctx.fix(s, 2)}, ${w} ${ctx.fix(P.S(s), 2)}`; }, plain = (v) => ({ theta: "θ", phi: "φ", rho: "ρ" })[v] || v;
    const strip = new Strip(ctx, { a: 0, b: 1, f: () => 1, xl: "x", yl: "S", text: () => "", on(v) { play.stop(); move(v); } });
    const play = ctx.play({ label: "Қабаттап жина", dur: 3600, on(q) { move(P.a + q * (P.b - P.a)); } });
    let pick = null;
    if (all.length > 1) { pick = ctx.choice("Кесу бағыты", all.map((v) => [v, `$${letter(v)}$`]), by, (v) => { by = v; aim(); }); strip.head.append(ctx.h("span", "m3-by", { text: "Кесу бағыты" }), pick.el); }
    const more = ctx.slider({ label: "Қабат саны $n$", list: LISTN, value: n, show: String, on(v) { n = v; build(); finish(); } });
    const gapB = ctx.button("Ашып көру", () => { spread(open < .5 ? 1 : 0); }, { on: false });
    /** Бағыт ауысты: S(t), графигі, камера. */
    function aim(quick) {
      P = profile(d, by, g, f); const pie = AX[by] == null && by !== "r" && by !== "rho", u0 = full ? 1 : pie ? .8 : .62; t = P.a + (P.b - P.a) * u0; play.t = u0; meter.clear();
      const [q, w] = f ? ["I", "қимадағы қосынды"] : DIRNAME[by];
      strip.set({ a: P.a, b: P.b, f: P.S, xl: `$${letter(by)}$`, yl: `$${q}(${letter(by)})$ - ${w}`, pi: /theta|phi/.test(by), aria: "Қиманың орны, " + w, text: val });
      strip.t = t;
      const w0 = pie && P.b - P.a < 4 ? [clamp(t + .75, .5, 1.45), .5] : VIEWS[by] || VIEWS.x; V.look(w0[0], w0[1], quick); build(); if (full) finish(); else move(t);
    }
    function build() { L = stack(d, by, P, g, n); slabs.g = L.mesh; rims.g = L.edge; strip.o.bars = L.S; gap(); }
    function gap() { const e = open * (AX[by] != null ? .9 * (P.b - P.a) / max(1, n - 1) : by === "theta" || by === "phi" && d.c === "cyl" ? .34 * V.S : .9 * V.S / max(1, n - 1)); slabs.gap = rims.gap = e; }
    function finish() { move(P.b); play.t = 1; }
    function move(v) {
      t = v; strip.t = v; strip.say(); const u = (v - P.a) / (P.b - P.a); play.t = u; full = u > .999;
      K = Math.min(n, Math.floor(u * n + 1e-6)); strip.o.done = K; slabs.n = rims.n = K;
      const c = cutAt(d, by, g, v, P); cut.g = c.mesh; edge.g = c.edge; V.cutMid = c.mid; cut.on = edge.on = !full && open < .01;
      const i = AX[by]; box.mesh.on = !full && open < .01; box.mesh.clip = i != null ? [i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0, P.a + K * L.h - 1e-6] : null;
      const wide = L.h * V.cam.s[i == null ? 0 : i] * V.cam.u; rims.o = clamp((wide - 2.5) / 6, 0, 1); rims.on = rims.o > .02;
      box.edge && (box.edge.on = open < .5); box.sil && (box.sil.on = open < .5);
      let s = 0; for (let k = 0; k < K; k++) s += L.S[k] * L.h; meter.set(s, full ? n : null);
      ctx.note(full ? `${f ? "Әр қабаттың үлесі - қимадағы қосынды × қалыңдық" : AX[by] != null || by === "r" || by === "rho" ? "Әр қабаттың көлемі - аудан × қалыңдық" : "Әр сынаның көлемі - ішкі интегралдар мәні × бұрыш"}: $${f || by === "theta" || by === "phi" ? "I" : "S"}(${letter(by)}_i)\\cdot\\Delta ${letter(by)}$. $n$ үлкейген сайын қосынды дәл мәнге жақындайды.${scaleNote(ctx, V.cam.s)}` : `Қойылған қабаттар: ${K} / ${n}. Қиманы графиктің бойымен оңға сүйре, дене толық жиналады.`);
      ctx.redraw();
    }
    function spread(to) { gapB.setAttribute("aria-pressed", String(to > .5)); if (to && !full) finish(); if (ctx.still) { open = to; gap(); move(t); return; } const from = open; let t0 = 0; ctx.loop((now) => { t0 = t0 || now; const q = clamp((now - t0) / 520, 0, 1), e = 1 - Math.pow(1 - q, 3); open = from + (to - from) * e; gap(); if (from < .02 || q === 1) move(t); ctx.redraw(); return q < 1; }); V.fly(V.cam.az, V.cam.el, V.turned ? V.cam.k : to ? .74 : 1); }
    ctx.on("reveal", (on) => { if (on && !full) { if (ctx.still || !ctx.visible) finish(); else play.start(play.t); } });
    V.over.push(() => { if (cut.on && V.cutMid && ctx.show(name) > .5) V.tag("cut", { p: V.cutMid, t: `$${f ? "I" : DIRNAME[by][0]}=${tnum(P.S(t), 2)}$`, c: "two", box: true, dir: [.7, -.7], gap: 16, z: 3 }); });
    V.space = () => play.el.click();
    return { lo: g.lo, hi: g.hi, pts: hull(g), homes: all.map((v) => VIEWS[v] || VIEWS.x), round: d.c === "xyz" || d.c === "aff" ? (d.c === "aff" ? true : false) : d.c === "sph" ? true : "z", start() { if (ctx.solved) full = true; aim(true); }, measure: () => meter.value };
  };
  const tnum = (v, nd) => P2.fix(v, nd).replace("−", "-").replace(",", "{,}");

  /* =====================================================================
   * 11. Сурет: бөліктерді жинау
   * ===================================================================== */
  function mount(box, data, ctx) {
    const V = new View(ctx), parts = [];
    data.it.forEach((d, i) => { const p = ITEM[d.t](Object.assign({ i }, d), V, ctx, data); if (p) parts.push(p); });
    const lo = [1 / 0, 1 / 0, 1 / 0], hi = [-1 / 0, -1 / 0, -1 / 0], pts = [];
    parts.forEach((p) => { if (!p.lo) return; for (let i = 0; i < 3; i++) { lo[i] = min(lo[i], p.lo[i]); hi[i] = max(hi[i], p.hi[i]); } for (const v of p.pts || []) pts.push(v); });
    const round = parts.some((p) => p.round === true) ? true : parts.find((p) => p.round) ? "z" : false, w = [0, 1, 2].map((i) => hi[i] - lo[i]);
    V.frameBox(lo, hi, pts, { az: V.home[0], el: V.home[1], s: data.s || balance(w, round), homes: parts.flatMap((p) => p.homes || []).concat([V.home]) });
    parts.forEach((p) => p.start && p.start());
    ctx.describe("Кеңістіктегі сурет. " + parts.map((p) => p.say || "").filter(Boolean).join(" "));
    V.size(true);
    return { measure: () => { const p = parts.find((q) => q.measure); return p ? p.measure() : null; }, see() {}, destroy() { V.free3d(); }, view: V };
  }
  P2.add("space", { mount });
})();
