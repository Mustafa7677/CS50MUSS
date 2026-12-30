/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* «Есеп талдау» (math/taldau*.html): жауапты тексеру, қадамдап талдау, тақта режимі, «Тәсілді таңда», «Бақылау жұмысы», «Топқа парақ», хаб.
   Есептер assets/data/math-taldau-<тарау>.js файлында (tools/math_taldau_build.py жинайды, CS50KZ.loadScript арқылы жүктеледі). Нұсқаулық: docs/MATH-TALDAU.md.
   1-3 бөлімдер DOM-сыз: tools/math_taldau/_node.js дәл осы тексерушімен әр кілттің дұрыс жауабын қабылдап, қатесін қайтаратынын тексереді. */
(function () {
  "use strict";
  const HAS_DOM = typeof window !== "undefined" && typeof document !== "undefined";
  const M = HAS_DOM ? window.CS50KZ_MATH : require("./math-course.js");
  if (!M) return;

  /* =====================================================================
   *  1. Енгізілген жолды ретке келтіру: кирилл әріптері, ондық үтір, жақшасыз функция, C1
   * ===================================================================== */
  const Err = (m) => { const e = new Error(m); e.isParseError = true; return e; };
  const sen = (m) => String(m || "").replace(/жазыңыз/g, "жаз").replace(/қосыңыз/g, "қос").replace(/көріңіз/g, "көр");   // ортақ парсер «сіз» дейді
  const LOOK = { х: "x", Х: "x", у: "y", У: "y", е: "e", а: "a", о: "o", с: "c", С: "C", і: "i", І: "i", р: "p", к: "k", К: "K", т: "t", А: "A", В: "B" };   // қазақша пернетақтада терілген ұқсас әріптер
  const latin = (s) => String(s).replace(/пи/gi, "pi").replace(/[а-яёәіңғүұқөһ]/gi, (c) => LOOK[c] || c);
  const FN = M.FUNCS.filter((f) => !/^(log|min|max|root|atan2|pow)$/.test(f)).sort((a, b) => b.length - a.length).join("|");
  const FN_RE = new RegExp("(^|[^A-Za-z]|(?<![A-Za-z])[xyzti])(" + FN + ")(\\^\\(?-?\\d+\\)?)?\\s*(?=[^\\s(^])");
  const MONO = new RegExp("^(?:\\d+(?:\\.\\d+)?\\s*)?(?:(?!" + FN + ")(?:pi|[A-Za-z](?:_\\w+\\s)?)(?:\\^\\d+)?(?!\\())*");   // жақшасыз жазылған аргумент: 2x, x^2, pi
  const ATOM = /^(?:\d+(?:\.\d+)?|pi|[A-Za-z])/;           // √3 x: түбірдің астында бір ғана таңба

  /** sinx, ln 2x, ln|x|, sin^2 x -> жақшамен. Танылмағанын парсердің өзі айтады, нәтижесін оқушы алдын ала көруден көреді. */
  function autoParen(s) {
    for (let guard = 0; guard < 24; guard++) {
      let hit = null;
      for (let from = 0; ;) {
        const m = FN_RE.exec(s.slice(from));
        if (!m) break;
        const at = from + m.index + m[0].length, bar = s[at] === "|" ? s.indexOf("|", at + 1) : -1, mono = ((/^(sqrt|cbrt)$/.test(m[2]) ? ATOM : MONO).exec(s.slice(at)) || [""])[0].trimEnd();
        if (bar > 0) { hit = [at, bar + 1]; break; }
        if (mono) { hit = [at, at + mono.length]; break; }
        from = at;
      }
      if (!hit) return s;
      s = s.slice(0, hit[0]).trimEnd() + "(" + s.slice(hit[0], hit[1]) + ")" + s.slice(hit[1]);
    }
    return s;
  }
  function norm(src, vars) {
    let s = M.normalizeInput(latin(src)).replace(/°/g, "*(pi/180)").replace(/%/g, "*0.01").replace(/\[/g, "(").replace(/\]/g, ")").replace(/;/g, ",");
    // log(8; 2), root(3, 8): аргумент үтірі қалады; басқа жердегі «2,5» - ондық бөлшек
    s = s.replace(/(\d),(?=\d)/g, (m, d, i) => (/(?:log|root|min|max|pow|atan2)\([^()]*$/.test(s.slice(0, i)) ? m : d + "."));
    s = s.replace(/([Cc])_?(\d)(?!\d)/g, "$1_$2 ").replace(/pi(?=[a-z])/g, "pi ");
    (vars || []).forEach((v) => { const m = /^([A-Za-z])_(\w)$/.exec(v); if (m) s = s.replace(new RegExp(m[1] + "_?" + m[2] + "(?!\\d)", "g"), v + " "); });
    return autoParen(s).replace(/[A-Za-z]+(?:_\w+)?/g, (w) => word(w, vars || [])).trim();
  }
  /** xy^2, Ce^x: жапсарлас әріптер бөлінеді, әйтпесе дәреже бүкіл көбейтіндіге жатып қалады. */
  function word(w, vars) {
    const known = (p) => vars.indexOf(p) >= 0 || p === "pi" || p === "e" || p === "oo" || M.FUNCS.indexOf(p) >= 0;
    const go = (r) => { if (!r) return []; for (let n = r.length; n; n--) { const p = r.slice(0, n), t = known(p) && go(r.slice(n)); if (t) return [p].concat(t); } return null; };
    return known(w) ? w : (go(w) || [w]).join(" ");
  }
  /** «y = …», «f(x) = …»: сол жағы сұралған атау ғана болса, алып тасталады. */
  function strip(s) {
    const p = String(s).split("=");
    return p.length === 2 && /^\s*[A-Za-zА-Яа-яі](?:'|_?\d)?\s*(?:\(\s*[A-Za-zА-Яа-я](?:\s*[;,]\s*[A-Za-zА-Яа-я])*\s*\))?\s*$/.test(p[0]) ? p[1] : String(s);
  }
  function parse(src, vars) {
    const s = norm(src, vars);
    if (!s) throw Err("Өрнек бос.");
    if (/=/.test(s)) throw Err("Мұнда «=» керек емес: жауаптың өзін ғана жаз.");
    const alien = /[^\x00-\x7F]/.exec(s);
    if (alien) throw Err("Түсініксіз таңба: «" + alien[0] + "». Тек сан, латын әрпі және амал белгілерін жаз.");
    return M.parse(s, { vars: vars || [] });
  }
  const kids = (n) => [n.l, n.r, n.x].concat(n.a || []).filter(Boolean);
  const some = (n, f) => f(n) || kids(n).some((c) => some(c, f));
  const uses = (n, f) => some(n, (c) => c.t === "var" && f(c.n));
  const size = (n) => 1 + kids(n).reduce((s, c) => s + size(c), 0);

  /* =====================================================================
   *  2. Есептеу: комплекс сан және Тейлор коэффициенттері (дәл туынды)
   * ===================================================================== */
  const cAdd = (a, b) => [a[0] + b[0], a[1] + b[1]], cSub = (a, b) => [a[0] - b[0], a[1] - b[1]], cMul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const cAbs = (a) => Math.hypot(a[0], a[1]), cNeg = (a) => [-a[0], -a[1]], J1 = [0, 1];
  const cDiv = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return d ? [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d] : [NaN, NaN]; };
  const cExp = (a) => { const r = Math.exp(a[0]); return [r * Math.cos(a[1]), r * Math.sin(a[1])]; }, cLn = (a) => [Math.log(cAbs(a)), Math.atan2(a[1], a[0])];
  function cPow(a, b) {
    if (b[1] === 0 && Number.isInteger(b[0]) && Math.abs(b[0]) <= 200) {
      let r = [1, 0];
      for (let i = 0; i < Math.abs(b[0]); i++) r = cMul(r, a);
      return b[0] < 0 ? cDiv([1, 0], r) : r;
    }
    return cAbs(a) === 0 ? (b[0] > 0 ? [0, 0] : [NaN, NaN]) : cExp(cMul(b, cLn(a)));
  }
  const half = (f, g) => (a) => { const p = cExp(cMul(f, a)), q = cExp(cNeg(cMul(f, a))); return g(p, q); };
  const cSin = half(J1, (p, q) => cDiv(cSub(p, q), [0, 2])), cCos = half(J1, (p, q) => cMul(cAdd(p, q), [.5, 0]));
  const CF = { exp: cExp, ln: cLn, sin: cSin, cos: cCos, sqrt: (a) => (cAbs(a) ? cPow(a, [.5, 0]) : [0, 0]), abs: (a) => [cAbs(a), 0], tan: (a) => cDiv(cSin(a), cCos(a)), cot: (a) => cDiv(cCos(a), cSin(a)),
    sinh: half([1, 0], (p, q) => cMul(cSub(p, q), [.5, 0])), cosh: half([1, 0], (p, q) => cMul(cAdd(p, q), [.5, 0])) };
  /** AST -> [Re, Im]; i - жорамал бірлік. */
  function evC(n, env) {
    if (n.t === "num" || n.t === "const") return [n.v, 0];
    if (n.t === "var") return env && env[n.n] != null ? [env[n.n], 0] : n.n === "i" ? J1 : [NaN, NaN];
    if (n.t === "neg") return cNeg(evC(n.x, env));
    if (n.t === "bin") { const a = evC(n.l, env), b = evC(n.r, env); return { "+": cAdd, "-": cSub, "*": cMul, "/": cDiv, "^": cPow }[n.op](a, b); }
    const a = (n.a || [n.x]).map((c) => evC(c, env));
    if (CF[n.f]) return CF[n.f](a[0]);
    const lit = a.map((c) => ({ t: "num", v: c[0] }));
    return a.every((c) => c[1] === 0) ? [M.compile(n.t === "fact" ? { t: "fact", x: lit[0] } : { t: "call", f: n.f, a: lit })({}), 0] : [NaN, NaN];
  }

  // Тейлор коэффициенттері [f, f', f''/2, …]: туынды сандық айырыммен емес, ережемен есептеледі, сондықтан қателігі жоқтың қасы
  const konst = (v, K) => { const a = new Array(K + 1).fill(0); a[0] = v; return a; }, flat = (a) => a.slice(1).every((v) => v === 0);
  const jet = (v, K) => { const a = konst(v, K); a[1] = 1; return a; };
  const add = (a, b) => a.map((v, i) => v + b[i]), scale = (a, q) => a.map((v) => v * q), shift = (a, q) => a.map((v, i) => (i ? v : v + q));
  const jMul = (a, b) => a.map((_, k) => { let s = 0; for (let i = 0; i <= k; i++) s += a[i] * b[k - i]; return s; });
  const jDiv = (a, b) => { const c = []; for (let k = 0; k < a.length; k++) { let s = a[k]; for (let i = 1; i <= k; i++) s -= b[i] * c[k - i]; c[k] = s / b[0]; } return c; };
  const inv = (a) => jDiv(konst(1, a.length - 1), a), sq = (a) => jMul(a, a);
  const jD = (a) => a.map((_, i) => (i + 1 < a.length ? (i + 1) * a[i + 1] : 0)), jInt = (d, c0) => d.map((_, i) => (i ? d[i - 1] / i : c0));
  const via = (f, g) => (a) => jInt(jMul(g(a), jD(a)), f(a[0]));   // f(a): туындысы g(a)·a'
  const jExp = (a) => { const c = [Math.exp(a[0])]; for (let k = 1; k < a.length; k++) { let s = 0; for (let i = 1; i <= k; i++) s += i * a[i] * c[k - i]; c[k] = s / k; } return c; };
  const jLn = via((v) => (v > 0 ? Math.log(v) : NaN), inv);
  const jSC = (a) => { const s = [Math.sin(a[0])], c = [Math.cos(a[0])]; for (let k = 1; k < a.length; k++) { let p = 0, q = 0; for (let i = 1; i <= k; i++) { p += i * a[i] * c[k - i]; q -= i * a[i] * s[k - i]; } s[k] = p / k; c[k] = q / k; } return [s, c]; };
  function jPow(a, r) {
    if (Number.isInteger(r) && r >= 0 && r <= 60) { let c = konst(1, a.length - 1); for (let i = 0; i < r; i++) c = jMul(c, a); return c; }
    if (a[0] === 0) return a.map((_, i) => (i ? NaN : r > 0 ? 0 : NaN));
    const c = [Math.pow(a[0], r)];
    for (let k = 1; k < a.length; k++) { let s = 0; for (let i = 1; i <= k; i++) s += (r * i - (k - i)) * a[i] * c[k - i]; c[k] = s / (k * a[0]); }
    return c;
  }
  const jPw = (a, b) => (flat(b) ? jPow(a, b[0]) : jExp(jMul(b, jLn(a))));
  const jRoot = (n, a) => (n % 2 === 1 && a[0] < 0 ? scale(jPow(scale(a, -1), 1 / n), -1) : jPow(a, 1 / n));
  const plus1 = (s, t) => (a) => shift(scale(sq(a), s), t), pw = (g, r, s) => (a) => scale(jPow(g(a), r), s || 1);
  const JF = {
    exp: jExp, ln: jLn, sin: (a) => jSC(a)[0], cos: (a) => jSC(a)[1], tan: (a) => { const [s, c] = jSC(a); return jDiv(s, c); }, cot: (a) => { const [s, c] = jSC(a); return jDiv(c, s); },
    sec: (a) => inv(jSC(a)[1]), csc: (a) => inv(jSC(a)[0]), sqrt: (a) => jPow(a, .5), cbrt: (a) => jRoot(3, a), abs: (a) => (a[0] === 0 ? a.map(() => NaN) : scale(a, Math.sign(a[0]))),
    asin: via(Math.asin, pw(plus1(-1, 1), -.5)), acos: via(Math.acos, pw(plus1(-1, 1), -.5, -1)), atan: via(Math.atan, pw(plus1(1, 1), -1)), acot: via((v) => Math.PI / 2 - Math.atan(v), pw(plus1(1, 1), -1, -1)),
    sinh: (a) => scale(add(jExp(a), scale(jExp(scale(a, -1)), -1)), .5), cosh: (a) => scale(add(jExp(a), jExp(scale(a, -1))), .5), tanh: (a) => jDiv(JF.sinh(a), JF.cosh(a)),
    asinh: via(Math.asinh, pw(plus1(1, 1), -.5)), acosh: via(Math.acosh, pw(plus1(1, -1), -.5)), atanh: via(Math.atanh, pw(plus1(-1, 1), -1)), lg: (a) => scale(jLn(a), 1 / Math.LN10), lb: (a) => scale(jLn(a), 1 / Math.LN2)
  };
  /** AST -> Тейлор коэффициенттері; env: { x: jet(x0, K), C: сан }. */
  function evJ(n, env, K) {
    if (n.t === "num" || n.t === "const") return konst(n.v, K);
    if (n.t === "var") { const v = env[n.n]; return typeof v === "number" ? konst(v, K) : v || konst(NaN, K); }
    if (n.t === "neg") return scale(evJ(n.x, env, K), -1);
    if (n.t === "bin") {
      const a = evJ(n.l, env, K), b = evJ(n.r, env, K);
      return n.op === "+" ? add(a, b) : n.op === "-" ? add(a, scale(b, -1)) : n.op === "*" ? jMul(a, b) : n.op === "/" ? jDiv(a, b) : jPw(a, b);
    }
    const a = (n.a || [n.x]).map((c) => evJ(c, env, K));
    if (JF[n.f]) return JF[n.f](a[0]);
    if (n.f === "log") return a.length === 1 ? jLn(a[0]) : jDiv(jLn(a[0]), jLn(a[1]));
    if (n.f === "root") return jRoot(a[0][0], a[1]);
    if (n.f === "pow") return jPw(a[0], a[1]);
    const lit = a.map((c) => ({ t: "num", v: c[0] }));
    return konst(a.every(flat) ? M.compile(n.t === "fact" ? { t: "fact", x: lit[0] } : { t: "call", f: n.f, a: lit })({}) : NaN, K);
  }

  /* =====================================================================
   *  3. Тексеру. check(key, [жолдар]) -> { ok, msg, note, bad, empty, soft }
   *     soft: мәні дұрыс, бірақ жауап толық емес не керекті түрге келтірілмеген.
   * ===================================================================== */
  const near = (u, r, tol) => Math.abs(u - r) <= (tol || 1e-6) * Math.max(1, Math.abs(r)), ceq = (p, q) => cAbs(cSub(p, q)) <= 1e-6 * Math.max(1, cAbs(q));
  const CON = ["C", "c", "C_1", "C_2", "C_3", "C_4", "c_1", "c_2", "c_3", "c_4", "K", "A", "B"], conOf = (vars) => CON.filter((c) => vars.indexOf(c) < 0);
  const SIGN = "Таңбасын тексер.", COEF = "Тұрақты көбейткішін тексер.", BLIND = "Жауапты тексере алмадым: өрнек бұл аралықта анықталмаған.";
  function points(key, vars, count) {
    const rnd = M.rng(M.hash("taldau" + JSON.stringify(key.a) + vars.join())), d = key.d || [-4, 4], out = [];
    for (let i = 0; i < count; i++) {
      const p = {};
      vars.forEach((v) => { const r = Array.isArray(d) ? d : d[v] || [-4, 4]; p[v] = r[0] + (r[1] - r[0]) * (.01 + .98 * rnd()); });
      out.push(p);
    }
    return out;
  }
  /** Екі тізім мәндерінің қатынасы тұрақты болса, сол сан; әйтпесе null. */
  function ratio(us, rs) {
    let q = null;
    for (let i = 0; i < us.length; i++) {
      if (Math.abs(rs[i]) < 1e-9) { if (Math.abs(us[i]) > 1e-7) return null; continue; }
      const k = us[i] / rs[i];
      if (q === null) q = k; else if (!near(k, q)) return null;
    }
    return q === null || Math.abs(q) < 1e-9 ? null : q;
  }
  const hint = (q) => (q === null || near(q, 1) ? undefined : near(q, -1) ? SIGN : COEF);

  /** Мәні дұрыс жауап сұралған түрде ме: simple - ықшамдалған, factor - көбейтінді, expand - жақшасыз. */
  function shape(ast, ref, form) {
    const top = ast.t === "neg" ? ast.x : ast, sum = (n) => n.t === "bin" && /[+-]/.test(n.op);
    if (form === "simple" && size(ast) > 1.6 * size(ref) + 4) return "Мәні дұрыс, бірақ өрнек әлі ықшамдалмаған.";
    if (form === "factor" && sum(top) && !sum(ref.t === "neg" ? ref.x : ref)) return "Мәні дұрыс, енді көбейтінді түрінде жаз.";
    if (form === "expand" && some(ast, (n) => n.t === "bin" && (n.op === "*" && (sum(n.l) || sum(n.r)) || n.op === "^" && sum(n.l)))) return "Мәні дұрыс, енді жақшаларды аш.";
    return null;
  }
  const formed = (key, ast, ref, r) => { const m = r.ok && key.o ? shape(ast, ref, key.o) : null; return m ? { ok: false, soft: true, msg: m } : r; };

  function cmpExpr(uAst, rAst, key, vars) {
    const uf = M.compile(uAst), rf = M.compile(rAst), us = [], rs = [];
    let miss = 0;
    for (const p of points(key, vars, vars.length ? 60 : 6)) {
      const r = rf(p), u = uf(p);
      if (!isFinite(r)) continue;
      if (!isFinite(u)) { miss++; continue; }
      us.push(u); rs.push(r);
    }
    if (us.length + miss < 5) return { ok: false, msg: BLIND };
    const same = us.every((u, i) => near(u, rs[i], 1e-7));
    if (same && !miss) return { ok: true };
    if (same && us.length > 4) return { ok: false, soft: true, msg: "Өрнек кейбір нүктеде анықталмаған: анықталу облысын тексер (мысалы, ln|x| керек пе)." };
    return { ok: false, msg: miss ? undefined : hint(ratio(us, rs)) };
  }

  const OPEN = "([{", SHUT = ")]}";
  function cut(str, sep) {   // жақша ішіндегі бөлгіш есепке алынбайды
    const out = [""];
    let d = 0;
    for (const c of str) { d += OPEN.includes(c) ? 1 : SHUT.includes(c) ? -1 : 0; if (c === sep && d <= 0) out.push(""); else out[out.length - 1] += c; }
    return out.map((x) => x.trim()).filter(Boolean);
  }
  /** Тізім: «1; 2,5», «{1; 2}», «±3», «x1 = 2; x2 = 5», нүктелер «(1; 2); (3; 4)». */
  function split(src) {
    const s = String(src).trim().replace(/^\{([\s\S]*)\}$/, "$1").replace(/[−–—]/g, "-");
    let a = cut(s, ";");
    if (a.length === 1) { const b = cut(s, ","); if (b.length > 2 || (b.length === 2 && !/\d,\d/.test(s))) a = b; }   // үтірмен бөлінген тізім: «1, 2»; ал «2,5» - бір сан
    const pm = /\+-|-\+|±|∓/;
    return a.map((x) => x.replace(/^[A-Za-zА-Яа-яі]_?\d?\s*=\s*/, "")).flatMap((x) => (pm.test(x) ? [x.replace(pm, "+"), x.replace(pm, "-")] : [x]));
  }
  /** n координата: «1; 2,5» не «1, 2»; үтір саны дәл келсе, «(1,2)» де екі координата. */
  const coords = (t, n) => { const a = cut(t.replace(/[−–—]/g, "-"), ";"), b = cut(t, ","); return a.length === 1 && b.length === n ? b : a; };
  /** Сыртқы жақша бүкіл жолды қамтыса, ішін қайтарады. */
  function inner(s) {
    const t = String(s).trim().replace(/⟨/g, "(").replace(/⟩/g, ")");
    let d = 0;
    if (!OPEN.includes(t[0] || " ")) return null;
    for (let i = 0; i < t.length; i++) { d += OPEN.includes(t[i]) ? 1 : SHUT.includes(t[i]) ? -1 : 0; if (!d) return i === t.length - 1 ? t.slice(1, -1) : null; }
    return null;
  }

  const CK = {
    num(key, [v]) {
      const ast = parse(strip(v), []), u = evC(ast, {}), ref = M.parse(key.a, { vars: [] }), a = evC(ref, {})[0], tol = Math.max(key.t || (key.r != null ? .6 * Math.pow(10, -key.r) : 0), 1e-6 * Math.max(1, Math.abs(a)));
      if (!isFinite(u[0]) || Math.abs(u[1]) > 1e-9) return { ok: false, msg: "Нәтиже нақты сан болуы керек." };
      if (Math.abs(u[0] - a) <= tol) return formed(key, ast, ref, { ok: true });
      if (a && Math.abs(u[0] + a) <= tol) return { ok: false, msg: SIGN };
      return { ok: false, msg: Math.abs(u[0] - a) < .02 * Math.max(.5, Math.abs(a)) && /[.,]\d/.test(v) ? "Жуықтап жазғансың: дәл түрін жаз, мысалы 2/3 не sqrt(2)." : undefined };
    },
    cnum(key, [v]) {
      const ast = parse(strip(v), ["i"]), u = evC(ast, {}), a = evC(M.parse(key.a, { vars: ["i"] }), {}), im = (n) => uses(n, () => true);
      if (!isFinite(cAbs(u))) return { ok: false, msg: "Жауап комплекс сан болуы керек: 3-2i." };
      if (ceq(u, a)) return some(ast, (n) => n.t === "bin" && (n.op === "*" && im(n.l) && im(n.r) || n.op === "/" && im(n.r) || n.op === "^" && im(n.l))) ? { ok: false, soft: true, msg: "Мәні дұрыс, енді амалдарды орындап, a+bi түрінде жаз." } : { ok: true };
      if (ceq([u[0], -u[1]], a)) return { ok: false, msg: "Жорамал бөліктің таңбасын тексер." };
      if (ceq(cNeg(u), a)) return { ok: false, msg: SIGN };
      return { ok: false, msg: near(u[0], a[0]) ? "Нақты бөлігі дұрыс, жорамал бөлігін тексер." : near(u[1], a[1]) ? "Жорамал бөлігі дұрыс, нақты бөлігін тексер." : undefined };
    },
    expr(key, [v]) { const vars = key.v || ["x"], u = parse(strip(v), vars), r = M.parse(key.a, { vars }); return formed(key, u, r, cmpExpr(u, r, key, vars)); },
    anti(key, [v]) {
      const vars = key.v || ["x"], cs = conOf(vars), u = parse(strip(v), vars.concat(cs)), F = M.parse(key.a, { vars }), con = {}, us = [], rs = [];
      cs.forEach((c, i) => { con[c] = .7 + .31 * i; });
      let miss = 0;
      for (const p of points(key, vars, 50)) for (const w of vars) {
        const env = { ...con, ...p, [w]: jet(p[w], 1) }, r = evJ(F, env, 1)[1], d = evJ(u, env, 1);
        if (!isFinite(r)) continue;
        if (!isFinite(d[0]) || !isFinite(d[1])) { miss++; continue; }
        us.push(d[1]); rs.push(r);
      }
      if (us.length + miss < 5) return { ok: false, msg: BLIND };
      const same = us.every((d, i) => near(d, rs[i], 1e-7));
      if (same && !miss) return { ok: true, note: uses(u, (n) => cs.indexOf(n) >= 0) ? undefined : "Жауаптың соңына C тұрақтысын қосуды ұмытпа." };
      if (same && us.length > 4) return { ok: false, soft: true, msg: "Туындысы дұрыс, бірақ жауап кейбір нүктеде анықталмаған: логарифмнің ішін модульге ал, ln|…|." };
      const h = miss ? undefined : hint(ratio(us, rs));
      return { ok: false, msg: h ? "Туындысы интеграл астындағы функциядан тұрақты көбейткішке өзгеше. " + h : "Туындысын алып көр: ол интеграл астындағы функцияға тең болуы керек." };
    },
    eq(key, [v]) {
      const vars = key.v || ["x", "y"], side = (s, own) => { const p = String(s).split("="), f = (q) => (own ? M.parse(q, { vars }) : parse(q, vars)); if (p.length !== 2 || !p[0].trim() || !p[1].trim()) throw Err("Теңдеуді «сол жағы = оң жағы» түрінде жаз."); return M.compile({ t: "bin", op: "-", l: f(p[0]), r: f(p[1]) }); };
      const u = side(v), r = side(key.a, true), us = [], rs = [];
      for (const p of points(key, vars, 40)) { const a = u(p), b = r(p); if (isFinite(a) && isFinite(b)) { us.push(a); rs.push(b); } }
      return { ok: (us.length > 4 && ratio(us, rs) !== null) || (onCurve(r, u, key, vars) && onCurve(u, r, key, vars)) };
    },
    ode(key, vals) {
      const fs = key.f || ["y"], X = key.x || "x", vs = [X], con = conOf(vs.concat(fs)), need = key.n || 1, K = Math.max(1, key.o || need);
      let asts;
      if (fs.length === 1) {
        const p = String(vals[0]).split("=");
        if (p.length > 2) throw Err("Бір ғана «=» болуы керек.");
        const lone = p.length === 1 ? p[0] : new RegExp("^\\s*" + fs[0] + "\\s*(\\(\\s*" + X + "\\s*\\))?\\s*$").test(latin(p[0])) ? p[1] : null, a = lone === null ? null : parse(lone, vs.concat(fs, con));
        if (!a || uses(a, (n) => n === fs[0])) return implicit(key, vals[0], X, fs[0], con);
        asts = [a];
      } else asts = vals.map((v) => parse(strip(v), vs.concat(con)));
      const used = con.filter((c) => asts.some((a) => uses(a, (n) => n === c))), few = need === 1 ? "Жалпы шешімде C тұрақтысы болуы керек." : `Жалпы шешімде ${need} тәуелсіз тұрақты болуы керек: ${need === 2 ? "C1 мен C2" : "C1, C2, C3"}.`;
      const eqs = key.e.map((e) => M.compile(M.parse(e, { vars: vs.concat(...fs.map((f) => [f, f + "_1", f + "_2", f + "_3"])) }))), rnd = M.rng(M.hash(key.a.join())), rows = used.map(() => []);
      let good = 0;
      for (let t = 0; t < 5; t++) {
        const cv = {};
        used.forEach((c) => { cv[c] = (t > 2 ? -1 : 1) * (.4 + 1.9 * rnd()); });
        for (const p of points(key, vs, 14)) {
          const J = asts.map((a) => evJ(a, { ...cv, [X]: jet(p[X], K) }, K)), e = { [X]: p[X] };
          let big = 1 + Math.abs(p[X]);
          fs.forEach((f, i) => { let q = 1; for (let d = 0; d <= K; d++) { if (d) q *= d; e[d ? f + "_" + d : f] = J[i][d] * q; big += Math.abs(J[i][d] * q); } });
          const res = eqs.map((q) => q(e));
          if (!res.every(isFinite) || !isFinite(big)) continue;
          if (res.some((r) => Math.abs(r) > 1e-7 * big)) return { ok: false, msg: used.length ? "Функцияны теңдеуге қойып көр: екі жағы тең шықпайды." : "Функция теңдеуді қанағаттандырмайды, тұрақтысы да жоқ." };
          good++;
          if (t === 0) used.forEach((c, i) => asts.forEach((a) => rows[i].push(evJ(a, { ...cv, [X]: p[X], [c]: jet(cv[c], 1) }, 1)[1])));
        }
      }
      if (good < 6) return { ok: false, msg: BLIND };
      if (used.length < need) return { ok: false, soft: true, msg: (used.length ? "Тұрақтысы жетіспейді. " : "Бұл бір ғана дербес шешім. ") + few };
      return rank(rows) >= need ? { ok: true } : { ok: false, soft: true, msg: "Тұрақтылар тәуелсіз емес: оларды біріктіруге болады. " + few };
    },
    set(key, [v]) { return key.p ? family(key, v) : sets(key, v, false); },
    cset(key, [v]) { return sets(key, v, true); },
    vec(key, [v]) {
      const vars = key.v || [], n = key.a.length, src = strip(v), t = inner(src), basis = ["i", "j", "k"].slice(0, n);
      let parts;
      if (t === null && !/[;,]\s*\S/.test(src) && basis.every((b) => vars.indexOf(b) < 0)) {   // 2i-3j+k
        const ast = parse(src, vars.concat(basis)), sub = (c, i) => (c.t === "var" && basis.indexOf(c.n) >= 0 ? { t: "num", v: basis.indexOf(c.n) === i ? 1 : 0 } : { ...c, l: c.l && sub(c.l, i), r: c.r && sub(c.r, i), x: c.x && sub(c.x, i), a: c.a && c.a.map((q) => sub(q, i)) });
        parts = basis.map((_, i) => sub(ast, i));
      } else parts = coords(t === null ? src : t, n).map((p) => parse(p, vars));
      if (parts.length !== n) return { ok: false, msg: `${n} координата керек, оларды нүктелі үтірмен ажырат: (${["a", "b", "c", "d", "e"].slice(0, n).join("; ")}).` };
      const ref = key.a.map((a) => M.parse(a, { vars }));
      if (key.q) {   // бағыт: кез келген нөл емес көбейткішке дейін
        const p = points(key, vars, 1)[0] || {}, us = parts.map((c) => M.compile(c)(p)), rs = ref.map((c) => M.compile(c)(p)), q = ratio(us, rs);
        return { ok: q !== null && us.every(isFinite) && rs.every((r, i) => Math.abs(r) > 1e-9 || Math.abs(us[i]) < 1e-9) };
      }
      const bad = parts.map((c, i) => (cmpExpr(c, ref[i], { a: key.a[i], d: key.d }, vars).ok ? 0 : i + 1)).filter(Boolean);
      return { ok: !bad.length, msg: bad.length && bad.length < n ? `${bad.length === 1 ? bad[0] + "-координатаны" : bad.join(", ") + "-координаталарды"} тексер.` : undefined };
    },
    matrix(key, vals) {
      const vars = key.v || [], bad = [];
      key.a.flat().forEach((a, i) => { let ok = false; try { ok = cmpExpr(parse(vals[i], vars), M.parse(a, { vars }), { a, d: key.d }, vars).ok; } catch (e) { if (!e.isParseError) throw e; } if (!ok) bad.push(i); });
      return { ok: !bad.length, bad, msg: bad.length ? `Қате элемент саны: ${bad.length}.` : undefined };
    },
    interval(key, [v]) { return { ok: M.sameIntervals(ivs(v), M.parseInterval(key.a)) }; },
    choice(key, [v]) { return { ok: +v === key.a }; }
  };

  /** Аралық: (1; 3], (-oo; 2) U (5; oo), сондай-ақ x > 2, -1 < x <= 3, x != 4 түрі. */
  function ivs(v) {
    const s = M.normalizeInput(latin(v)).replace(/(\d),(\d)/g, "$1.$2").replace(/\+oo/g, "oo").replace(/\s+(?:немесе|or)\s+/g, "U");
    const end = (t) => { if (/^\s*-?\s*oo\s*$/.test(t)) return t.replace(/\s/g, ""); const w = evC(parse(t, []), {}); if (!isFinite(w[0]) || Math.abs(w[1]) > 1e-12) throw Err("Аралықтың ұшы сан болуы керек."); return String(w[0]); };
    let m;
    if ((m = /^\s*([^<>=!]+)(<=?)\s*[a-z]\s*(<=?)([^<>=!]+)$/i.exec(s))) return M.parseInterval((m[2] === "<" ? "(" : "[") + end(m[1]) + ";" + end(m[4]) + (m[3] === "<" ? ")" : "]"));
    if ((m = /^\s*[a-z]\s*(<=?|>=?|!=)([^<>=!]+)$/i.exec(s))) { const a = end(m[2]); return M.parseInterval({ "<": `(-oo;${a})`, "<=": `(-oo;${a}]`, ">": `(${a};oo)`, ">=": `[${a};oo)`, "!=": `(-oo;${a})U(${a};oo)` }[m[1]]); }
    return M.parseInterval(s.replace(/([([\]])\s*([^;()[\]]+(?:\([^()]*\)[^;()[\]]*)*);([^;()[\]]+(?:\([^()]*\)[^;()[\]]*)*)([)\]])/g, (_, a, p, q, b) => a + end(p) + ";" + end(q) + b));
  }
  function sets(key, v, cx) {
    const vars = cx ? ["i"] : [], n = Array.isArray(key.a[0]) ? key.a[0].length : 1;
    const one = (s) => { const t = n > 1 ? inner(s) : null, p = t !== null ? coords(t, n) : [s]; return p.map((q) => { const w = evC(parse(q, vars), {}); if (!isFinite(cAbs(w)) || (!cx && Math.abs(w[1]) > 1e-9)) throw Err("Әр мүшесі сан болуы керек."); return w; }); };
    const eq = (a, b) => a.length === b.length && a.every((p, i) => ceq(p, b[i])), uniq = (l) => l.filter((a, i) => l.findIndex((b) => eq(a, b)) === i);
    const ref = uniq(key.a.map((a) => (Array.isArray(a) ? a : [a]).map((q) => evC(M.parse(q, { vars }), {})))), us = uniq(split(v).map(one)), hit = us.filter((a) => ref.some((b) => eq(a, b))).length;
    if (hit === ref.length && us.length === ref.length) return { ok: true };
    if (hit && hit === us.length) return { ok: false, soft: true, msg: `Жазғаның дұрыс, бірақ толық емес: барлығы ${ref.length} мән бар.` };
    return { ok: false, msg: us.length !== ref.length ? `Сен ${us.length} мән жаздың, ал жауапта ${ref.length} мән бар. Оларды нүктелі үтірмен (;) ажырат.` : hit ? `${ref.length} мәннің ${hit}-${"уі"[0] === "у" && [6, 9, 10].includes(hit) ? "ы" : "і"} дұрыс.` : undefined };
  }
  /** Бүтін n параметрі бар шешімдер: pi/6+2pi*n; 5pi/6+2pi*n. Бір терезеге түсетін мәндер салыстырылады, сондықтан жазылу түрі маңызды емес. */
  function family(key, v) {
    const L = ["n", "k", "m", "l"], W = 13, free = (a) => uses(a, () => true);
    const vals = (list) => {
      const out = [];
      list.forEach((a) => { const f = M.compile(a), N = free(a) ? 90 : 0; for (let q = -N; q <= N; q++) { const w = f({ n: q, k: q, m: q, l: q }); if (isFinite(w) && Math.abs(w) <= W) out.push(w); } });
      return out.sort((a, b) => a - b).filter((w, i, z) => !i || w - z[i - 1] > 1e-7);
    };
    const ast = split(v).map((s) => parse(s, L)), ref = vals(key.a.map((a) => M.parse(a, { vars: L }))), us = vals(ast), all = us.length > 0 && us.every((w) => ref.some((q) => Math.abs(q - w) < 1e-6));
    if (all && us.length === ref.length) return { ok: true };
    if (!ast.some(free)) return { ok: false, soft: all, msg: "Шешім шексіз көп: бүтін n параметрін қос, мысалы pi/6+2pi*n." };
    return { ok: false, soft: all, msg: all ? "Жазғаның дұрыс, бірақ бұл - шешімдердің бір бөлігі ғана." : undefined };
  }
  /** g = 0 қисығының нүктелері f = 0 теңдеуін қанағаттандыра ма: кесінділер бойымен түбір табылып, сол нүктеде тексеріледі. */
  function onCurve(g, f, key, vars) {
    const pts = points(key, vars, 60), N = 40, go = (p, q, s) => { const o = {}; vars.forEach((v) => { o[v] = p[v] + s * (q[v] - p[v]); }); return o; };
    let roots = 0;
    for (let i = 0; i + 1 < pts.length; i += 2) {
      const p = pts[i], q = pts[i + 1];
      let a = g(go(p, q, 0)), big = 0;
      for (let j = 0; j <= N; j++) { const w = Math.abs(f(go(p, q, j / N))); if (isFinite(w)) big = Math.max(big, w); }
      for (let j = 1; j <= N; j++) {
        const b = g(go(p, q, j / N));
        if (isFinite(a) && isFinite(b) && a * b < 0) {
          let lo = (j - 1) / N, hi = j / N, ga = a;
          for (let t = 0; t < 60; t++) { const m = (lo + hi) / 2, w = g(go(p, q, m)); if (ga * w <= 0) hi = m; else { lo = m; ga = w; } }
          const c = go(p, q, (lo + hi) / 2);
          if (Math.abs(g(c)) < 1e-6 * Math.max(Math.abs(a), Math.abs(b))) { const w = f(c); if (!isFinite(w) || Math.abs(w) > 1e-6 * big) return false; roots++; }
        }
        a = b;
      }
    }
    return roots >= 4;
  }
  /** Жалпы интеграл F(x, y) = C: әр нүктеде C табылады, сол нүктедегі көлбеулік теңдеуге қойылады. */
  function implicit(key, v, X, Y, con) {
    const p = String(v).split("=");
    if (p.length !== 2 || !p[0].trim() || !p[1].trim()) throw Err(`Жауапты ${Y} = … не F(${X}, ${Y}) = C түрінде жаз.`);
    if ((key.n || 1) !== 1) return { ok: false, msg: `Жауапты ${Y} = … түрінде жаз.` };
    const all = [X, Y].concat(con), G = { t: "bin", op: "-", l: parse(p[0], all), r: parse(p[1], all) }, used = con.filter((c) => uses(G, (n) => n === c));
    if (used.length !== 1) return { ok: false, soft: !used.length, msg: used.length ? "Бір ғана тұрақты болуы керек." : "Жалпы интегралда C тұрақтысы болуы керек." };
    const c = used[0], g = M.compile(G), eqs = key.e.map((e) => M.compile(M.parse(e, { vars: [X, Y, Y + "_1", Y + "_2", Y + "_3"] })));
    let good = 0;
    for (const q of points(key, [X, Y], 60)) {
      const s = solveC((w) => g({ ...q, [c]: w }));
      if (s === null) continue;
      const k = -evJ(G, { [X]: jet(q[X], 1), [Y]: q[Y], [c]: s }, 1)[1] / evJ(G, { [X]: q[X], [Y]: jet(q[Y], 1), [c]: s }, 1)[1];
      if (!isFinite(k) || Math.abs(k) > 1e4) continue;
      const res = eqs.map((e) => e({ [X]: q[X], [Y]: q[Y], [Y + "_1"]: k })), big = 1 + Math.abs(q[X]) + Math.abs(q[Y]);
      if (!res.every(isFinite)) continue;
      if (res.some((r) => Math.abs(r) > 1e-5 * big * (big + Math.abs(k)))) return { ok: false, msg: "Екі жағын дифференциалдап көр: бастапқы теңдеу шықпайды." };
      good++;
    }
    return good >= 5 ? { ok: true } : { ok: false, msg: BLIND };
  }
  function solveC(f) {
    const a = f(0), b = f(1), c = f(2), root = (lo, hi, g0) => { for (let t = 0; t < 90; t++) { const m = (lo + hi) / 2, w = f(m); if (g0 * w <= 0) hi = m; else { lo = m; g0 = w; } } return (lo + hi) / 2; };
    if ([a, b, c].every(isFinite) && Math.abs(a - 2 * b + c) < 1e-10 * (1 + Math.abs(a) + Math.abs(b)) && Math.abs(b - a) > 1e-12) return a / (a - b);
    for (const s of [1, -1]) {
      let p = s * 1e-7, w0 = f(p);
      for (let e = -6.75; e <= 7; e += .25) { const q = s * Math.pow(10, e), w1 = f(q); if (isFinite(w0) && isFinite(w1) && w0 * w1 <= 0) return root(p, q, w0); p = q; w0 = w1; }
    }
    return null;
  }
  /** Жолдар рангісі (Грам-Шмидт): тұрақтылардың тәуелсіздігі. */
  function rank(rows) {
    const base = [], len = (v) => Math.hypot(...v);
    rows.forEach((r) => {
      const n0 = len(r);
      if (!(n0 > 1e-9)) return;
      let v = r.map((q) => q / n0);
      for (let pass = 0; pass < 2; pass++) base.forEach((b) => { const d = v.reduce((s, q, i) => s + q * b[i], 0); v = v.map((q, i) => q - d * b[i]); });
      const n1 = len(v);
      if (n1 > 1e-6) base.push(v.map((q) => q / n1));
    });
    return base.length;
  }

  /** Кілттің енгізу өрістерінің саны. */
  const fields = (key) => (key.k === "matrix" ? key.a.length * key.a[0].length : key.k === "ode" ? (key.f || ["y"]).length : 1);
  /** Бір кілтті тексеру. vals - жолдар тізімі (choice: таңдалған нұсқаның нөмірі). */
  function check(key, vals) {
    vals = Array.isArray(vals) ? vals : [vals];
    if (vals.length < fields(key) || vals.some((v) => v == null || String(v).trim() === "")) return { ok: false, empty: true };
    let r;
    try { r = CK[key.k](key, vals); } catch (e) { return { ok: false, syntax: true, msg: e.isParseError ? sen(e.message) : "Жауапты оқи алмадым." }; }
    if (!r.ok && !r.soft && key.m) for (const [a, msg] of key.m) { try { if (CK[key.k]({ ...key, a, m: null }, vals).ok) return { ok: false, msg }; } catch (e) { /* бұл кеңес сай келмейді */ } }
    return r;
  }
  /** Алдын ала көру: терілген жолдың TeX-і (қатесі болса, ерекше жағдай лақтырады). */
  function preview(key, v) {
    const cx = key.k === "cnum" || key.k === "cset", s = String(v).trim();
    if (!s) return "";
    const vars = cx ? ["i"] : key.k === "set" ? (key.p ? ["n", "k", "m", "l"] : []) : key.k === "ode" ? [key.x || "x"].concat(key.f || ["y"]) : key.v || { expr: ["x"], anti: ["x"], eq: ["x", "y"] }[key.k] || [];
    const all = /^(anti|ode)$/.test(key.k) ? vars.concat(conOf(vars)) : vars, tex = (q, more) => M.toTeX(parse(q, all.concat(more || []))).replace(/(\d)\.(\d)/g, "$1{,}$2").replace(/(\d)\\cdot (?=[A-Za-z]|\\(?!frac|cdot))/g, "$1"), list = (q, n) => "\\left(" + coords(q, n).map((c) => tex(c)).join(";") + "\\right)", dim = key.k === "vec" ? key.a.length : key.a && Array.isArray(key.a[0]) ? key.a[0].length : 1;
    if (key.k === "interval") {
      const e = (w) => (w === Infinity ? "+\\infty" : w === -Infinity ? "-\\infty" : String(+w.toPrecision(6)).replace(".", "{,}"));
      return ivs(s).map((q) => (q.lc ? "[" : "(") + e(q.lo) + ";" + e(q.hi) + (q.hc ? "]" : ")")).join("\\cup ") || "\\varnothing";
    }
    if (/^c?set$/.test(key.k)) return split(s).map((q) => { const t = inner(q); return t !== null && dim > 1 ? list(t, dim) : tex(q); }).join(";\\ ");
    if (key.k === "vec") { const q = strip(s), t = inner(q); return t !== null || /;/.test(q) ? list(t === null ? q : t, dim) : tex(q, ["i", "j", "k"]); }
    const p = s.split("=");
    return p.length === 2 && (key.k === "eq" || key.k === "ode") ? tex(p[0]) + "=" + tex(p[1]) : tex(strip(s));
  }

  const CORE = { check, preview, fields, norm, parse, split, evC, evJ, jet };
  if (!HAS_DOM) { if (typeof module !== "undefined" && module.exports) module.exports = CORE; return; }
})();
