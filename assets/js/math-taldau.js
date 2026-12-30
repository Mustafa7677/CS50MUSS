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
    return { ok: false, msg: us.length !== ref.length ? `Сен ${us.length} мән жаздың, ал жауапта ${ref.length} мән бар. Оларды нүктелі үтірмен (;) ажырат.` : hit ? `${ref.length} мәннің ${hit}-${[6, 9, 10].includes(hit) ? "ы" : "і"} дұрыс.` : undefined };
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

  /* =====================================================================
   *  4. Бет: ортақ бөліктер (элемент, формула, сақтау, дерек)
   * ===================================================================== */
  const KEY = "cs50kz:math:taldau", TEST = "cs50kz:math:taldau-test", VARS = 30, LV = { 1: "Негізгі", 2: "Орта", 3: "Күрделі" };
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s)), K = () => window.CS50KZ || {};
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("reduce-motion");
  /** Элемент жасау: h("button", { class: "btn", onclick: f }, "мәтін", бала…). Мәтін әрқашан textContent болып түседі. */
  function h(tag, at, ...kids) {
    const e = document.createElement(tag);
    Object.entries(at || {}).forEach(([k, v]) => {
      if (v === null || v === undefined || v === false) return;
      if (typeof v === "function") e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? "" : v);
    });
    e.append(...kids.flat(9).filter((c) => c !== null && c !== undefined && c !== false));
    return e;
  }
  /** Ішін ауыстыру; null, false түйін емес. */
  const fill = (el, ...kids) => { el.replaceChildren(...kids.flat(9).filter((c) => c !== null && c !== undefined && c !== false)); return el; };
  const btn = (cls, text, on, more) => h("button", { type: "button", class: cls, onclick: on, ...more }, text);
  const isText = (s) => s.includes("$") || /[а-яәғқңөұүһіё]/i.test(s.replace(/\\text\{[^{}]*\}/g, ""));
  const isWords = (o) => isText(o) || !/[\\^_=]|^[-+\d]/.test(o), bare = (s) => String(s).replace(/\$/g, "");   // таңдау нұсқасы сөз бе, формула ма; атрибутқа түсетін атау
  function tex(s, block) {
    const e = h("span", { class: block ? "mt-tex" : null });
    try { window.katex.render(s, e, { displayMode: !!block, throwOnError: false, strict: "ignore", errorColor: "currentColor", trust: false }); } catch (x) { e.textContent = s; }   // KaTeX жүктелмесе, TeX мәтіні қалады
    return e;
  }
  /** «мәтін $x^2$ мәтін» -> түйіндер. Қысқа формула жанындағы жақшадан, тыныс белгісінен, жалғаудан ажырап, келесі жолға түспейді: «$n$-ге». */
  function rich(s) {
    const p = String(s).split("$"), out = [];
    for (let i = 1; i < p.length; i += 2) {
      const pre = p[i].length < 30 ? /\S*$/.exec(p[i - 1])[0] : "", post = p[i].length < 30 ? /^\S*/.exec(p[i + 1] || "")[0] : "";
      out.push(p[i - 1].slice(0, p[i - 1].length - pre.length), pre || post ? h("span", { class: "mt-nb" }, pre, tex(p[i]), post) : tex(p[i]));
      p[i + 1] = (p[i + 1] || "").slice(post.length);
    }
    out.push(p.length % 2 ? p[p.length - 1] : "");
    return out.filter((x) => x !== "");
  }
  /** Қадамның жолы: сөйлем не жеке тұрған формула. */
  const line = (s, tag) => (isText(s) ? h(tag || "p", { class: "mt-l" }, rich(s)) : tex(s, true));
  const settle = (el) => { M.renderMath(el); return el; };   // ұзын формула өз ішінде айналады, пернетақтамен де
  const say = (t) => { let r = $("#mt-sr"); if (!r) document.body.append(r = h("div", { id: "mt-sr", class: "sr-only", "aria-live": "polite" })); r.textContent = ""; setTimeout(() => { r.textContent = t; }, 60); };
  const load = (k) => { try { const v = JSON.parse(localStorage.getItem(k) || "{}"); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch (e) { return {}; } };
  const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { if (K().unsaved) K().unsaved(); } };
  const rec = (id) => { const r = load(KEY)[id] || {}; return { ok: Array.isArray(r.ok) ? r.ok : [], v: +r.v || 0, t: +r.t || 0 }; };
  function note(id, f) { const all = load(KEY), r = { ...rec(id) }; f(r); all[id] = { ok: r.ok, v: r.v, t: Date.now() }; store(KEY, all); }
  function solved(id, v) {
    if (rec(id).ok.includes(v)) return;
    note(id, (r) => { r.ok = r.ok.concat(v).sort((a, b) => a - b); r.v = v; });
    if (K().logDay) K().logDay();
  }
  const shuffle = (list, seed) => { const r = M.rng(M.hash(String(seed))), a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const range = (n, from) => Array.from({ length: n }, (_, i) => i + (from || 0));

  /** Дерек: жолдың орнында сан - ортақ кестенің нөмірі, тізім - [үлгі, толтырғыштар…]. */
  function chapter(slug, D) {
    const un = (v) => (typeof v === "number" ? D.s[v] : Array.isArray(v) ? D.s[v[0]].split("\u0001").reduce((a, p, i) => a + v[i] + p) : v === null || v === undefined ? "" : v);
    const key = (k) => ({ ...k, l: un(k.l), u: k.u && k.u.map(un), m: k.m && k.m.map(([a, m]) => [a, un(m)]) });
    const ask = (a) => (a ? { q: un(a[0]), opts: Array.isArray(a[1]) ? a[1].map(un) : null, key: Array.isArray(a[1]) ? null : key(a[1]), why: un(a[2]) } : null);
    const types = D.t.map((t, i) => ({
      ...t, i, no: i + 1, key: slug + "." + t.id, count: t.v.length,
      task(n) {
        const [q, tx, st, ans, keys] = t.v[n - 1];
        return { n, q: un(q), tex: un(tx), steps: st.map(([hd, ls, why, a]) => ({ h: un(hd), lines: ls.map(un), why: un(why), ask: ask(a) })), ans: ans.map(un), keys: keys.map(key) };
      }
    }));
    return { slug, title: D.title, types, find: (id) => types.find((t) => t.id === id) };
  }

  /* =====================================================================
   *  5. Жауап өрістері: енгізу, алдын ала көру, хабар
   * ===================================================================== */
  const NAMES = { num: "Жауабы", cnum: "Жауабы", expr: "Жауабы", anti: "Интегралы", eq: "Теңдеуі", ode: "Жалпы шешімі", set: "Барлық мәндері", cset: "Барлық мәндері", vec: "Координаталары", matrix: "Матрицаның элементтері", interval: "Аралық", choice: "Дұрысын таңда" };
  const HELP = {
    base: ["Бөлшек, дәреже, түбір", ["2/3", "x^2", "sqrt(5)", "root(3, 7)"]], pi: ["π саны мен бұрыш", ["pi/6", "-3pi/4"]], cnum: ["Комплекс сан", ["3-2i", "1/2+sqrt(3)/2 i"]], set: ["Бірнеше мән: арасында ;", ["1; -2,5", "-1; 1/2; 3"]],
    cset: ["Бірнеше сан: арасында ;", ["1+2i; 1-2i", "2; -1+sqrt(3)i; -1-sqrt(3)i"]], fn: ["Функциялар", ["ln(x)", "ln|x+1|", "sin(2x)", "arctan(x)", "e^(-x)"]], anti: ["Интегралдың соңына C қос", ["x^2/2+C"]],
    ode: ["Тұрақтылар", ["C*e^(2x)", "C1*cos(x)+C2*sin(x)"]], vec: ["Нүкте мен вектор", ["(1; -2; 3)", "(1/2; 0)"]], interval: ["Аралық", ["(-oo; 2]", "[0; 1) U (3; oo)", "x > 2"]], eq: ["Теңдеу", ["2x-y=3", "x^2+y^2=4"]]
  };
  const WANT = { num: ["base", "pi"], cnum: ["cnum", "base"], expr: ["base", "fn"], anti: ["anti", "base", "fn"], eq: ["eq", "base"], ode: ["ode", "base", "fn"], set: ["set", "base"], cset: ["cset", "base"], vec: ["vec", "base"], matrix: ["base"], interval: ["interval", "base"], choice: [] };
  const CAPS = { num: "√ π ^ / ( )", cnum: "i √ ^ / ( )", expr: "x √ ^ / ( ) ln |", anti: "x √ ^ / ( ) ln |", eq: "x y ^ = / ( )", ode: "x C √ ^ / ( ) e", set: "; √ π ^ / ( )", cset: "; i √ / ( )", vec: "( ; ) √ /", matrix: "√ / ^ ( )", interval: "( [ ; ] ) ∞ ∪", choice: "" };
  const TYPED = { "√": ["sqrt(", ")"], "π": ["pi", ""], "∞": ["oo", ""], "∪": [" U ", ""], "|": ["|", "|"], ln: ["ln(", ")"], ";": ["; ", ""] };

  function helpBox(keys) {
    const need = [...new Set(keys.flatMap((k) => WANT[k.k]))];
    if (!need.length) return null;
    return h("details", { class: "mt-help" }, h("summary", null, "Жауапты қалай жазамын?"), h("dl", null, need.map((n) => [h("dt", null, HELP[n][0]), h("dd", null, HELP[n][1].map((c) => h("code", { class: "no-math" }, c)))])));
  }
  /** Телефонға арналған таңбалар: соңғы фокус тұрған өріске жазады. */
  function palette(keys, form) {
    const list = [...new Set(keys.flatMap((k) => CAPS[k.k].split(" ").filter(Boolean)))];
    let last = null;
    form.addEventListener("focusin", (e) => { if (e.target.matches("input.mt-i")) last = e.target; });
    return list.length ? h("div", { class: "mt-caps", role: "group", "aria-label": "Таңба енгізу" }, list.map((c) => btn("mt-cap", c, () => {
      const inp = last || $("input.mt-i", form), [a, b] = TYPED[c] || [c, ""];
      if (!inp) return;
      const s = inp.selectionStart, e = inp.selectionEnd, mid = inp.value.slice(s, e);
      inp.setRangeText(a + mid + b, s, e, "end");
      inp.focus(); inp.setSelectionRange(s + a.length + mid.length + (mid ? b.length : 0), s + a.length + mid.length + (mid ? b.length : 0));
      inp.dispatchEvent(new Event("input", { bubbles: true }));
    }))) : null;
  }

  let uid = 0;
  /** Бір кілттің өрісі: { el, vals(), show(нәтиже), focus(), lock() }. */
  function field(key, opts) {
    const id = "mt-k" + (++uid), msg = h("p", { class: "mt-msg", id: id + "-m" }), name = key.l || NAMES[key.k], o = opts || {};
    let el, inputs = [], first;
    const reset = () => { el.removeAttribute("data-st"); msg.textContent = ""; inputs.forEach((i) => i.removeAttribute("aria-invalid")); };
    const input = (label, more) => h("input", { class: "mt-i", type: "text", id: null, autocomplete: "off", autocapitalize: "off", autocorrect: "off", spellcheck: "false", "aria-describedby": id + "-m", "aria-label": label || null, oninput: reset, ...more });
    if (key.k === "choice") {
      const order = shuffle(range(key.u.length), key.u.join() + key.a);
      el = h("fieldset", { class: "mt-f mt-f-choice" }, h("legend", null, rich(name)), order.map((i) => h("label", { class: "mt-opt" }, h("input", { type: "radio", name: id, value: i, onchange: reset }), h("span", null, isText(key.u[i]) ? rich(key.u[i]) : tex(key.u[i])))), msg);
      inputs = $$("input", el); first = inputs[0];
    } else if (key.k === "matrix") {
      const cols = key.a[0].length;
      el = h("div", { class: "mt-f mt-f-matrix", role: "group", "aria-labelledby": id + "-n" }, h("p", { class: "mt-n", id: id + "-n" }, rich(name)), h("div", { class: "mt-grid", style: `--n:${cols}` }, key.a.flatMap((r, i) => r.map((_, j) => input(`${i + 1}-жол, ${j + 1}-баған`, { class: "mt-i mt-i-s" })))), msg);
      inputs = $$("input", el); first = inputs[0];
    } else {
      const many = key.k === "ode" && (key.f || ["y"]).length > 1 ? key.f : [null];
      el = h("div", { class: "mt-f" }, many.map((f, i) => {
        const pv = h("div", { class: "mt-pv", "aria-hidden": "true" }), inp = input(null, { id: id + "-" + i });
        inp.addEventListener("input", () => {
          pv.textContent = ""; pv.removeAttribute("data-bad");
          if (!inp.value.trim() || /^[-−]?\d*$/.test(inp.value.trim())) return;   // бүтін санның алдын ала көрінісі артық
          try { pv.append(tex(preview(many.length > 1 ? { ...key, k: "expr", v: [key.x || "x", "C", "C_1", "C_2", "C_3"] } : key, inp.value))); } catch (e) { pv.setAttribute("data-bad", ""); pv.textContent = "…"; }
        });
        inputs.push(inp);
        return [h("label", { for: id + "-" + i, class: "mt-n" }, f ? tex(`${f}(${key.x || "x"})`) : rich(name)), h("div", { class: "mt-row" }, inp, pv)];
      }), msg);
      first = inputs[0];
    }
    return {
      el, key,
      vals: () => (key.k === "choice" ? [(inputs.find((i) => i.checked) || {}).value] : inputs.map((i) => i.value)),
      fill(v) { inputs.forEach((i, j) => { if (key.k === "choice") i.checked = i.value === String(v[0]); else i.value = v[j] || ""; }); },
      focus: () => first.focus({ preventScroll: !!o.still }),
      lock: () => inputs.forEach((i) => { if (i.type === "radio") i.disabled = true; else i.readOnly = true; }),
      show(r) {
        el.dataset.st = r.ok ? "ok" : r.soft || r.syntax || r.empty ? "soft" : "bad";
        fill(msg, ...rich(r.ok ? "Дұрыс." + (r.note ? " " + r.note : "") : r.empty ? "Жауабын жаз." : r.msg || (key.k === "choice" ? "Бұл емес, тағы ойлан." : "Әзірге дұрыс емес.")));
        if (key.k === "matrix" && r.bad) inputs.forEach((i, j) => i.toggleAttribute("data-bad", r.bad.includes(j)));
        if (key.k !== "choice") inputs.forEach((i) => i.setAttribute("aria-invalid", r.ok ? "false" : "true"));
      }
    };
  }

  /* =====================================================================
   *  6. Есептің беті: шарты, өз шешімі, қадамдар
   * ===================================================================== */
  /** Көрініп тұрса, бет қозғалмайды. Телефонда астыңғы мәзір мен «Көмекші» батырмасы жаппайтын жерге дейін жылжиды (scroll-margin-bottom). */
  function goto(el, block) {
    const r = el.getBoundingClientRect(), below = parseFloat(getComputedStyle(el).scrollMarginBottom) || 12;
    if (block === "start" || r.bottom > innerHeight - below || r.top < 84) el.scrollIntoView({ block: block || "nearest", behavior: still() ? "auto" : "smooth" });
  }
  const askOptions = (a, seed) => shuffle(a.opts.map((o, i) => [o, i]), seed);

  /** Қадам алдындағы сұрақ. Жауап беру міндетті емес: астындағы батырма қадамды бәрібір ашады. */
  function askCard(a, seed) {
    const out = h("p", { class: "mt-msg", role: "status" }), card = h("div", { class: "mt-ask" }, h("p", { class: "mt-askq" }, rich(a.q)));
    const done = () => { card.dataset.st = "ok"; fill(out, "Дұрыс. ", ...rich(a.why)); settle(out); };
    if (a.key) {
      const f = field({ ...a.key, l: a.key.l || "Жауабың" });
      card.append(h("form", { onsubmit: (e) => { e.preventDefault(); const r = check(f.key, f.vals()); f.show(r); settle(f.el); if (r.ok) done(); } }, f.el, h("button", { class: "btn secondary", type: "submit" }, "Тексеру")), out);
    } else {
      card.append(h("div", { class: "mt-opts" }, askOptions(a, seed).map(([o, i]) => btn("mt-pick", isWords(o) ? rich(o) : tex(o), (e) => {
        const b = e.currentTarget;
        if (card.dataset.st === "ok") return;
        b.dataset.st = i === 0 ? "ok" : "bad"; b.setAttribute("aria-pressed", "true");
        if (i === 0) { $$(".mt-pick", card).forEach((x) => { if (x !== b) x.disabled = true; }); done(); } else { b.disabled = true; out.textContent = "Олай емес. Тағы ойланып көр не қадамды аш."; }
      }, { "aria-pressed": "false" }))), out);
    }
    return card;
  }
  function stepNode(s, i) {
    return h("li", { class: "mt-step" + (s.check ? " is-check" : ""), tabindex: "-1" }, h("h4", null, h("span", { class: "sr-only" }, `${i + 1}-қадам. `), rich(s.h)), h("div", { class: "mt-lines" }, s.lines.map((l) => line(l))), s.why ? h("p", { class: "mt-why" }, h("b", null, "Неге? "), rich(s.why)) : null);
  }
  const ansNode = (t, tag) => h(tag || "li", { class: "mt-ans" }, h("p", { class: "mt-ans-h" }, "Жауабы"), t.ans.map((l) => line(l)));

  /** Есеп + өз шешімі + талдау. on.next - келесі нұсқа, on.board - тақта, on.solved - дұрыс шешілді. */
  function solver(ch, type, n, on) {
    const t = type.task(n), root = h("div", { class: "mt-solve" }), list = h("ol", { class: "mt-steps" }), id = type.key;
    t.steps[t.steps.length - 1].check = true;
    let open = 0, asked = -1, fields = [];
    const nextB = btn("btn", "Келесі қадам", () => step()), allB = btn("mt-quiet", "Барлығын ашу", () => { while (open < t.steps.length) push(); done(); goto(end, "nearest"); }), bar = h("div", { class: "mt-next" }, nextB, allB);
    const walk = h("section", { class: "mt-walk", "aria-label": "Талдауы", hidden: true }, h("h3", { class: "sr-only" }, "Талдауы"), list, bar);
    const own = h("form", { class: "mt-own", hidden: true, novalidate: true, onsubmit: (e) => { e.preventDefault(); grade(); } });
    const say1 = h("div", { class: "mt-verdict", role: "status" });
    const bWalk = btn("btn", "Қадамдап талдау", () => { walk.hidden = false; bWalk.hidden = true; if (!open && asked < 0) step(); }), bOwn = btn("btn secondary", "Өзім шығарамын", () => openOwn());
    const acts = h("div", { class: "mt-acts" }, bWalk, bOwn);
    const end = h("div", { class: "mt-end", hidden: true }, h("p", null, "Енді осындай есепті өзің шығарып көр."), btn("btn", `${n % type.count + 1}-нұсқаны шығару`, () => on.next(true)));

    const push = () => {
      const i = open++, s = t.steps[i], li = stepNode(s, i);
      if (s.check) list.append(settle(ansNode(t)));           // жауабы тексеру қадамынан бұрын көрінеді
      list.append(settle(li));
      return li;
    };
    const done = () => { bar.hidden = true; if (!end.isConnected) walk.append(end); end.hidden = false; };
    function step() {
      const s = t.steps[open];
      if (!s) return;
      if (s.ask && asked < open) {
        asked = open;
        const li = h("li", { class: "mt-askli" }, askCard(s.ask, id + n + open));
        list.append(settle(li)); nextB.textContent = "Қадамды ашу"; goto(bar); say(bare(s.ask.q));
        return;
      }
      const li = push();
      say(`${open}-қадам: ${bare(s.h)}`);
      if (open >= t.steps.length) { done(); goto(end); } else { nextB.textContent = "Келесі қадам"; goto(bar); }
      if (li.getBoundingClientRect().top < 84) goto(li, "start");
    }
    function openOwn() {
      if (!own.firstChild) {
        fields = t.keys.map((k) => field(k));
        own.append(palette(t.keys, own) || "", h("div", { class: "mt-fs" }, fields.map((f) => f.el)), h("div", { class: "mt-acts" }, h("button", { class: "btn", type: "submit" }, "Тексеру"), helpBox(t.keys)), say1);
      }
      own.hidden = false; settle(own); bOwn.hidden = true; bWalk.className = "btn secondary";
      fields[0].focus();
    }
    function grade() {
      const rs = fields.map((f) => check(f.key, f.vals())), ok = rs.every((r) => r.ok), empty = rs.findIndex((r) => r.empty);
      fields.forEach((f, i) => f.show(rs[i]));
      settle(own);
      if (ok) {
        solved(id, n); on.solved();
        fill(say1, h("p", { class: "mt-good" }, h("b", null, "Дұрыс шығардың!"), ` ${n}-нұсқа шешілді деп белгіленді.`), h("div", { class: "mt-acts" }, btn("btn", "Келесі нұсқа", () => on.next(true)), walk.hidden ? btn("mt-quiet", "Шешуімен салыстыру", () => bWalk.click()) : null));
        return;
      }
      const bad = fields.filter((_, i) => !rs[i].ok), left = open < t.steps.length;
      bad[0].focus();
      if (empty >= 0 && rs.every((r) => r.ok || r.empty)) { say1.textContent = ""; return; }
      const names = bad.map((f) => f.key.l || NAMES[f.key.k]);
      fill(say1, bad.length < fields.length ? h("p", null, rich(`Қалғаны дұрыс, мынаны қайта қара: ${names.join(", ")}.`)) : null, left ? btn("mt-quiet", open ? "Келесі қадамын ашып көру" : "Бірінші қадамын ашып көру", () => { walk.hidden = false; bWalk.hidden = true; step(); }) : "");
      settle(say1);
    }
    root.append(h("div", { class: "mt-q" }, line(t.q), t.tex ? tex(t.tex, true) : null), acts, own, walk);
    settle(root);
    return { el: root, own: openOwn, walk: () => bWalk.click(), at: () => open };
  }

  /** «Қатесін тап»: бір жолы қате, одан кейінгілер сол қатені жалғастырады. */
  function trapBox(type) {
    const [q, lines, bad, why] = type.trap, out = h("div", { class: "mt-msg", role: "status" });
    const list = h("ol", { class: "mt-trap" }, lines.map((l, i) => h("li", null, btn("mt-trapl", isText(l) ? rich(l) : tex(l, true), (e) => {
      const b = e.currentTarget;
      if (list.dataset.done) return;
      if (i === bad) {
        list.dataset.done = "1"; b.dataset.st = "bad"; $$("button", list).forEach((x, j) => { if (j !== bad) x.disabled = true; });
        fill(out, h("p", null, h("b", null, "Таптың. "), rich(why)));
      } else { b.dataset.st = "seen"; fill(out, i > bad ? "Бұл жолда жаңа қате жоқ: ол алдыңғы қатені жалғастырып тұр. Қате одан бұрын кеткен." : "Бұл жол дұрыс. Басқасын қара."); }
      settle(out);
    }))));
    return h("section", { class: "mt-trapbox", "aria-labelledby": "mt-trap-h" }, h("h3", { id: "mt-trap-h" }, "Қатесін тап"), h("p", null, rich(q ? q + " " : ""), "Бір жолында қате бар. Сол жолды бас."), list, out);
  }

  /** Түрдің беті. */
  function typeView(ch, type, want) {
    const last = rec(type.key).v, main = h("div", { class: "mt-main" });
    let n = want.v || last || 1, sv = null;
    const sel = h("select", { class: "mt-sel", id: "mt-v", onchange: () => go(+sel.value) }), badge = h("span", { class: "mt-badge" }), holder = h("div", null);
    const paint = () => {
      const ok = rec(type.key).ok;
      fill(sel, ...range(type.count, 1).map((v) => h("option", { value: v, selected: v === n }, `${v}-нұсқа${ok.includes(v) ? " (шешілген)" : ""}`)));
      sel.value = String(n);
      badge.textContent = ok.length ? `${ok.length} / ${type.count} шешілді` : "";
      side.update();
    };
    const url = () => { try { history.replaceState(history.state, "", `#${type.id}-${n}`); } catch (e) { /* file:// */ } };
    function go(v, own) {
      n = v; note(type.key, (r) => { r.v = v; });
      sv = solver(ch, type, n, { next: (o) => { go(n % type.count + 1, o); goto(task, "start"); }, solved: paint });
      fill(holder, sv.el); paint(); url();
      if (own) sv.own();
    }
    const random = () => { const ok = rec(type.key).ok, free = range(type.count, 1).filter((v) => v !== n && !ok.includes(v)), pool = free.length ? free : range(type.count, 1).filter((v) => v !== n); go(pool[Math.floor(Math.random() * pool.length)]); say(`${n}-нұсқа`); };
    const task = h("section", { class: "mt-task", "aria-labelledby": "mt-task-h" },
      h("h3", { id: "mt-task-h", class: "sr-only" }, "Есептің шарты"),
      h("div", { class: "mt-bar" }, h("label", { for: "mt-v", class: "sr-only" }, "Нұсқа"), sel, btn("mt-quiet", "Кездейсоқ", random), badge, btn("mt-quiet mt-tob", "Тақтаға", (e) => board(ch, type, n, e.currentTarget, sv.at(), (v) => go(v)))), holder);
    const side = sideList(ch, type), prev = ch.types[type.i - 1], next = ch.types[type.i + 1];
    main.append(
      h("header", { class: "mt-head" }, h("p", { class: "mt-over" }, `${type.no}-түр · ${LV[type.lv]}`), h("h2", { tabindex: "-1" }, rich(type.title)), h("p", { class: "mt-when" }, h("b", { class: "sr-only" }, "Қалай танимыз. "), rich(type.when))),
      h("details", { class: "mt-method", open: true }, h("summary", null, "Тәсілі"), h("ol", { class: "mt-plan" }, type.plan.map((p) => h("li", null, rich(p)))), h("div", { class: "mt-fm" }, type.fm.map((f) => tex(f, true)))),
      task, trapBox(type),
      h("nav", { class: "mt-pn", "aria-label": "Көрші түрлер" }, prev ? h("a", { href: "#" + prev.id, rel: "prev" }, h("small", null, "Алдыңғы түр"), h("span", null, rich(prev.title))) : h("a", { href: "#turler" }, h("small", null, "Тарау"), h("span", null, "Барлық түр")),
        next ? h("a", { href: "#" + next.id, rel: "next" }, h("small", null, "Келесі түр"), h("span", null, rich(next.title))) : h("a", { href: "#bakylau", rel: "next" }, h("small", null, "Енді"), h("span", null, "Бақылау жұмысы"))));
    go(Math.min(Math.max(n, 1), type.count));
    return h("div", { class: "mt-two" }, side.el, main);
  }
  function sideList(ch, type) {
    const marks = ch.types.map((t) => h("span", { class: "mt-cnt" })), el = h("aside", { class: "mt-side", "aria-label": "Тараудың есеп түрлері" }, h("a", { class: "mt-back", href: "#turler" }, "Барлық түр"),
      h("ol", null, ch.types.map((t, i) => h("li", null, h("a", { href: "#" + t.id, "aria-current": t === type ? "true" : null }, h("span", { class: "mt-no", "aria-hidden": "true" }, String(t.no)), h("span", { class: "mt-st" }, rich(t.title)), marks[i])))));
    return { el, update: () => ch.types.forEach((t, i) => { const k = rec(t.key).ok.length; marks[i].textContent = k ? String(k) : ""; marks[i].title = k ? `${k} нұсқа шешілді` : ""; }) };
  }

  /* =====================================================================
   *  7. Тақта режимі: толық экран, ірі қаріп, бір басқанда бір кадр (сұрақ -> қадам -> «Неге?»)
   * ===================================================================== */
  function board(ch, type, n, back, at, turn) {
    const t = type.task(n), root = document.documentElement, frames = [], done = t.steps.length - 1;
    const hint = h("p", { class: "mb-hint" }, "Алдымен өздерің ойланыңдар. Келесі қадамды ашу үшін экранды не ", h("kbd", null, "→"), " пернесін бас, артқа қайту - ", h("kbd", null, "←"), ", қара экран - ", h("kbd", null, "B"), ", жабу - ", h("kbd", null, "Esc"), ".");
    const right = h("ol", { class: "mb-steps" });
    t.steps.forEach((s, i) => {
      const li = h("li", { class: "mb-step" }, h("h3", null, h("span", { class: "mb-no", "aria-hidden": "true" }, String(i + 1)), h("span", null, rich(s.h))), s.lines.map((l) => line(l))), why = s.why ? h("p", { class: "mb-why" }, h("b", null, "Неге? "), rich(s.why)) : null;
      if (s.ask) { const q = h("li", { class: "mb-ask" }, h("p", null, rich(s.ask.q)), s.ask.opts ? h("ul", null, askOptions(s.ask, type.key + n + i).map(([o]) => h("li", null, isWords(o) ? rich(o) : tex(o)))) : null); right.append(q); frames.push({ el: q, step: i, ask: true }); }
      if (i === done) { const a = ansNode(t); a.className = "mb-ans"; right.append(a); frames.push({ el: a, step: i }); }
      right.append(li); frames.push({ el: li, step: i, body: true });
      if (why) { li.append(why); frames.push({ el: why, step: i }); }
    });
    let pos = frames.filter((f) => f.step < at).length - 1, dark = false, own = false;
    const last = frames.length - 1, count = h("span", { class: "mb-count", "aria-live": "polite" }), prevB = btn("mb-b", "Артқа", () => move(-1), { "aria-label": "Артқа (←)" });
    const nextB = btn("mb-b mb-go", "Келесі", () => (pos < last ? move(1) : again()));
    const box = h("div", { class: "mt-board", role: "dialog", "aria-modal": "true", "aria-label": `Тақта режимі: ${bare(type.title)}, ${n}-нұсқа` },
      h("header", { class: "mb-top" }, h("p", null, rich(type.title), h("span", null, ` ${n}-нұсқа`)), h("div", null, btn("mb-q", "Толық экран", () => full()), btn("mb-q", "Жабу", () => close()))),
      h("div", { class: "mb-main" }, h("section", { class: "mb-left", "aria-label": "Шарты" }, line(t.q), t.tex ? tex(t.tex, true) : null, h("div", { class: "mb-fm" }, type.fm.map((f) => tex(f, true)))),
        h("section", { class: "mb-right", "aria-label": "Талдауы", tabindex: "-1", onclick: (e) => { if (!e.target.closest("button, a") && !String(getSelection())) move(1); } }, hint, right)),
      h("footer", { class: "mb-foot" }, prevB, count, nextB), h("button", { type: "button", class: "mb-black", hidden: true, "aria-label": "Экранды қайтару", onclick: () => black() }));
    const pane = $(".mb-right", box);
    /** Енінен асқан формула кішірейеді: проекторда айналдыру болмайды. */
    const fit = () => $$(".katex-display", box).forEach((d) => { d.style.fontSize = ""; if (d.clientWidth && d.scrollWidth > d.clientWidth + 1) d.style.fontSize = Math.max(.5, d.clientWidth / d.scrollWidth * .97).toFixed(3) + "em"; });
    function draw(first) {
      const cur = frames[pos];
      frames.forEach((f, j) => { f.el.hidden = j > pos || (f.ask && pos > j); if (f.body) f.el.toggleAttribute("data-on", !!cur && f.step === cur.step); });
      hint.hidden = !!cur; prevB.disabled = pos < 0;
      count.textContent = `${pos + 1} / ${frames.length}`;
      nextB.textContent = pos < last ? "Келесі" : `${n % type.count + 1}-нұсқа`;
      fit();
      if (!cur) { pane.scrollTo(0, 0); return; }
      const top = pane.getBoundingClientRect().top - pane.scrollTop, r = cur.el.getBoundingClientRect(), s = (cur.el.closest(".mb-step") || cur.el).getBoundingClientRect();
      pane.scrollTo({ top: Math.max(0, Math.min(r.bottom - top - pane.clientHeight + 28, s.top - top - 16)), behavior: first || still() ? "auto" : "smooth" });
    }
    function move(d) { if (dark) { black(); return; } const p = Math.max(-1, Math.min(last, pos + d)); if (p !== pos) { pos = p; draw(); } }
    function again() { const v = n % type.count + 1; drop(); if (turn) turn(v); board(ch, type, v, back, 0, turn); }
    function black() { dark = !dark; $(".mb-black", box).hidden = !dark; (dark ? $(".mb-black", box) : nextB).focus(); }
    function full() { own = true; if (document.fullscreenElement) document.exitFullscreen(); else if (root.requestFullscreen) root.requestFullscreen().catch(() => {}); }
    function onFull() { if (!document.fullscreenElement && !own) close(); own = false; setTimeout(draw, 60, true); }   // Esc толық экраннан шығарса, тақта да жабылады
    function drop() { document.removeEventListener("keydown", keys, true); document.removeEventListener("fullscreenchange", onFull); removeEventListener("resize", refit); box.remove(); }
    function close() { drop(); root.classList.remove("mt-lock"); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); if (back && back.isConnected) back.focus(); }
    const refit = () => draw(true);
    function keys(e) {
      const k = e.key, on = e.target.closest && e.target.closest("button");
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const act = k === "Escape" ? close : /^(b|и|\.)$/i.test(k) ? black : /^(f|а)$/i.test(k) ? full : /^(ArrowRight|ArrowDown|PageDown)$/.test(k) || ((k === " " || k === "Enter") && !on) ? () => move(1) : /^(ArrowLeft|ArrowUp|PageUp|Backspace)$/.test(k) ? () => move(-1) : k === "Home" ? () => { pos = -1; draw(); } : k === "End" ? () => { pos = last; draw(); } : null;
      if (act) { e.preventDefault(); e.stopPropagation(); act(); return; }
      if (k === "Tab") {
        const f = $$("button", box).filter((b) => !b.disabled && b.offsetParent), i = f.indexOf(document.activeElement);
        e.preventDefault(); if (f.length) f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    }
    document.body.append(box); root.classList.add("mt-lock");
    document.addEventListener("keydown", keys, true); addEventListener("resize", refit);
    draw(true); nextB.focus({ preventScroll: true });
    if (root.requestFullscreen && !document.fullscreenElement && !navigator.webdriver) { own = true; root.requestFullscreen().catch(() => { own = false; }); }
    document.addEventListener("fullscreenchange", onFull);
    if (document.fonts) document.fonts.ready.then(() => { if (box.isConnected) draw(true); });
  }

  /* =====================================================================
   *  8. «Тәсілді таңда»: шартына қарап шешу жолын тану
   * ===================================================================== */
  const toolHead = (title, text) => h("header", { class: "mt-head" }, h("a", { class: "mt-back", href: "#turler" }, "Барлық түр"), h("h2", { tabindex: "-1" }, title), text ? h("p", { class: "mt-when" }, text) : null);
  const stmt = (t) => h("div", { class: "mt-q" }, line(t.q), t.tex ? tex(t.tex, true) : null);

  function trainer(ch) {
    const N = 10, root = h("div", { class: "mt-tool" }), holder = h("div", { class: "mt-quizbox" });
    root.append(toolHead("Тәсілді таңда", "Есепті шығармайсың: шартына қарап, қай тәсіл керегін ғана айтасың. Дұрыс басталған есептің жартысы бітті деуге болады."), holder);
    const start = () => {
      const seq = [];
      while (seq.length < N) { const s = shuffle(ch.types, Math.random()); if (ch.types.length > 1 && seq.length && s[0] === seq[seq.length - 1]) s.push(s.shift()); seq.push(...s); }
      const items = seq.slice(0, N).map((type) => ({ type, n: 1 + Math.floor(Math.random() * type.count), right: null }));
      ask(items, 0);
    };
    function ask(items, i) {
      const it = items[i], t = it.type.task(it.n), out = h("div", { class: "mt-msg", role: "status" }), next = btn("btn", i + 1 < N ? "Келесі есеп" : "Нәтижесін көру", () => (i + 1 < N ? ask(items, i + 1) : result(items)));
      const opts = shuffle(it.type.me.map((m, j) => [m, j]), it.type.key + it.n + i), pick = (b, j) => {
        if (it.right !== null) return;
        it.right = j === 0;
        $$(".mt-pick", list).forEach((x, q) => { if (opts[q][1] === 0) x.dataset.st = "ok"; else if (x === b) x.dataset.st = "bad"; x.disabled = true; });
        fill(out, h("p", null, h("b", null, it.right ? "Дұрыс. " : "Бұл жолы олай емес. "), rich(it.type.when)), h("p", null, h("a", { href: `#${it.type.id}-${it.n}` }, "Осы есептің талдауын ашу")));
        next.hidden = false; settle(out); next.focus({ preventScroll: true }); goto(next);
      };
      const list = h("div", { class: "mt-opts is-col", role: "group", "aria-label": "Тәсілдер" }, opts.map(([m, j], q) => btn("mt-pick", [h("kbd", { "aria-hidden": "true" }, String(q + 1)), h("span", null, rich(m))], (e) => pick(e.currentTarget, j))));
      next.hidden = true;
      fill(holder, h("p", { class: "mt-prog" }, `${i + 1} / ${N}`), h("div", { class: "mt-dots", "aria-hidden": "true" }, items.map((x, q) => h("i", { "data-st": x.right === null ? (q === i ? "on" : null) : x.right ? "ok" : "bad" }))), stmt(t), h("h3", null, "Қай тәсілмен шығарасың?"), list, out, next);
      settle(holder);
      holder.onkeydown = (e) => { const q = +e.key - 1; if (!e.ctrlKey && !e.metaKey && !e.altKey && opts[q] && it.right === null) { e.preventDefault(); $$(".mt-pick", list)[q].click(); } };
      if (i) { list.firstChild.focus({ preventScroll: true }); goto(holder); }
    }
    function result(items) {
      const ok = items.filter((x) => x.right).length, miss = [...new Set(items.filter((x) => !x.right).map((x) => x.type))];
      holder.onkeydown = null;
      fill(holder, h("p", { class: "mt-score", tabindex: "-1" }, `${ok} / ${N}`), h("p", null, miss.length ? "Мына түрлердің «қалай танимыз» бөлігін қайта қара:" : "Бәрін дұрыс таныдың. Енді бақылау жұмысын шығарып көр."),
        miss.length ? h("ul", { class: "mt-links" }, miss.map((t) => h("li", null, h("a", { href: "#" + t.id }, rich(t.title))))) : null, h("div", { class: "mt-acts" }, btn("btn", "Тағы он есеп", start), miss.length ? null : h("a", { class: "btn secondary", href: "#bakylau" }, "Бақылау жұмысы")));
      settle(holder); $(".mt-score", holder).focus({ preventScroll: true }); if (K().logDay) K().logDay();
    }
    start();
    return root;
  }

  /* =====================================================================
   *  9. «Бақылау жұмысы»: жауаптар соңында бір-ақ тексеріледі
   * ===================================================================== */
  /** Есеп түрлерін таңдау тізімі. */
  function typePicker(ch, on, legend) {
    const boxes = ch.types.map((t) => h("input", { type: "checkbox", value: t.i, checked: on.includes(t.i) })), sync = () => { boxes.forEach((b, i) => { b.checked = on.includes(i); }); };
    const all = btn("mt-quiet", "Бәрін белгілеу", () => { const full = boxes.every((b) => b.checked); boxes.forEach((b) => { b.checked = !full; }); boxes[0].dispatchEvent(new Event("change", { bubbles: true })); });
    return { el: h("fieldset", { class: "mt-types" }, h("legend", null, legend), h("div", null, boxes.map((b, i) => h("label", null, b, h("span", null, `${i + 1}. `, rich(ch.types[i].title))))), all), get: () => boxes.filter((b) => b.checked).map((b) => +b.value), sync };
  }
  const selField = (label, id, list, val, more) => h("p", { class: "mt-sf" }, h("label", { for: id }, label), h("select", { class: "mt-sel", id, ...more }, list.map(([v, t]) => h("option", { value: v, selected: v === val }, t))));

  function control(ch, arg) {
    const root = h("div", { class: "mt-tool" }), DRAFT = "taldau-bk:" + ch.slug, first = range(Math.min(6, ch.types.length));
    const mins = [[0, "Шектеусіз"], [20, "20 минут"], [40, "40 минут"], [60, "60 минут"]];
    const pre = (() => { const m = /^(\d+)-([\d.]+)$/.exec(arg || ""); if (!m) return null; const ty = [...new Set(m[2].split(".").map((q) => +q - 1))].filter((i) => ch.types[i]); return +m[1] >= 1 && +m[1] <= VARS && ty.length ? { v: +m[1], ty } : null; })();
    const draft = { get: () => { try { const d = JSON.parse(sessionStorage.getItem(DRAFT)); return d && Array.isArray(d.ty) && d.ty.every((i) => ch.types[i]) ? d : null; } catch (e) { return null; } }, set: (d) => { try { d ? sessionStorage.setItem(DRAFT, JSON.stringify(d)) : sessionStorage.removeItem(DRAFT); } catch (e) { /* жеке режим */ } } };
    let timer = 0;
    const stop = () => { clearInterval(timer); timer = 0; };

    function setup() {
      stop();
      const hist = (load(TEST)[ch.slug] || []).filter((r) => r && Array.isArray(r.ty)), used = hist.map((r) => r.v), v0 = pre ? pre.v : range(VARS, 1).find((v) => !used.includes(v)) || 1, pick = typePicker(ch, pre ? pre.ty : first, "Есеп түрлері"), msg = h("p", { class: "mt-msg", role: "status" }), d = draft.get();
      const vs = selField("Нұсқа", "mt-bv", range(VARS, 1).map((v) => [v, `${v}-нұсқа`]), v0), ts = selField("Уақыты", "mt-bt", mins, 0);
      fill(root, toolHead("Бақылау жұмысы", "Есептерді қағазға шығарып, жауаптарын енгіз. Дұрыс-бұрысы соңында бір-ақ көрінеді."),
        d ? h("p", { class: "mt-resume" }, `Аяқталмаған жұмысың бар: ${d.v}-нұсқа, ${d.ty.length} есеп. `, btn("mt-quiet", "Жалғастыру", () => work(d))) : null,
        h("form", { class: "mt-setup", onsubmit: (e) => { e.preventDefault(); const ty = pick.get(); if (!ty.length) { msg.textContent = "Кемінде бір есеп түрін белгіле."; return; } const m = +$("#mt-bt", root).value; work({ v: +$("#mt-bv", root).value, ty, end: m ? Date.now() + m * 6e4 : 0, from: Date.now(), vals: {} }); } },
          pick.el, h("div", { class: "mt-sfs" }, vs, ts), msg, h("button", { class: "btn", type: "submit" }, "Бастау")),
        hist.length ? h("section", { class: "mt-hist", "aria-labelledby": "mt-hist-h" }, h("h3", { id: "mt-hist-h" }, "Соңғы нәтижелерің"), h("ul", null, hist.slice(-5).reverse().map((r) => h("li", null, h("b", null, `${r.r} / ${r.n}`), ` ${r.v}-нұсқа, ${new Date(r.t).toLocaleDateString("kk-KZ")}${r.s ? `, ${Math.max(1, Math.round(r.s / 60))} минут` : ""}`)))) : null);
      settle(root);
    }
    function work(d) {
      stop(); draft.set(d);
      const tasks = d.ty.map((i) => ({ type: ch.types[i], t: ch.types[i].task(d.v) })), clock = h("span", { class: "mt-clock", role: "timer" }), warn = h("p", { class: "mt-msg", role: "status" });
      let sure = false;
      tasks.forEach((x, i) => { x.f = x.t.keys.map((k) => field(k, { still: true })); (d.vals[i] || []).forEach((v, j) => x.f[j] && x.f[j].fill(v)); });
      const keep = () => { d.vals = tasks.map((x) => x.f.map((f) => f.vals().map((v) => v || ""))); draft.set(d); sure = false; send.textContent = "Тексеру"; warn.textContent = ""; };
      const send = h("button", { class: "btn", type: "submit" }, "Тексеру");
      const form = h("form", { class: "mt-work", novalidate: true, oninput: keep, onsubmit: (e) => {
        e.preventDefault();
        const miss = tasks.filter((x) => x.f.some((f) => f.vals().some((v) => !String(v || "").trim()))).length;
        if (miss && !sure) { sure = true; warn.textContent = `${miss} есептің жауабы толық емес. Тексере берсең, олар қате саналады.`; send.textContent = "Бәрібір тексеру"; return; }
        finish();
      } }, h("ol", { class: "mt-list" }, tasks.map((x) => h("li", null, stmt(x.t), h("div", { class: "mt-fs" }, x.f.map((f) => f.el))))), helpBox(tasks.flatMap((x) => x.t.keys)), warn, h("div", { class: "mt-acts" }, send, btn("mt-quiet", "Тоқтату", () => { draft.set(null); setup(); goto(root, "start"); })));
      const finish = () => { stop(); draft.set(null); done(d, tasks); };
      fill(root, h("div", { class: "mt-strip" }, h("h2", { tabindex: "-1" }, `Бақылау жұмысы, ${d.v}-нұсқа`), h("span", null, `${tasks.length} есеп`), clock), form);
      settle(root); $("h2", root).focus({ preventScroll: true }); goto(root, "start");
      if (d.end) {
        const tick = () => { const s = Math.max(0, Math.round((d.end - Date.now()) / 1000)); clock.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; clock.toggleAttribute("data-low", s < 180); if (!s) { finish(); if (K().toast) K().toast("Уақыт бітті: жұмыс тексерілді."); } else if (!root.isConnected) stop(); };
        timer = setInterval(tick, 1000); tick();
      }
    }
    function done(d, tasks) {
      const res = tasks.map((x) => { const rs = x.f.map((f) => check(f.key, f.vals())); return { x, rs, ok: rs.every((r) => r.ok) }; }), good = res.filter((r) => r.ok).length, all = load(TEST), sec = Math.round((Date.now() - (d.from || Date.now())) / 1000);
      all[ch.slug] = (Array.isArray(all[ch.slug]) ? all[ch.slug] : []).concat({ v: d.v, r: good, n: res.length, s: Math.min(sec, 86400), t: Date.now(), ty: d.ty }).slice(-10); store(TEST, all);
      res.forEach((r) => { if (r.ok) solved(r.x.type.key, d.v); });
      if (K().logDay) K().logDay();
      const wrote = (f) => { const v = f.vals(); return f.key.k === "choice" ? (v[0] === undefined ? "" : f.key.u[+v[0]]) : v.filter((q) => String(q).trim()).join("; "); };
      fill(root, h("header", { class: "mt-head" }, h("h2", { tabindex: "-1" }, "Нәтижесі"), h("p", { class: "mt-score" }, `${good} / ${res.length}`), h("p", { class: "mt-when" }, good === res.length ? "Бәрі дұрыс. Келесі нұсқаны алып көр не күрделірек түрлерді қос." : "Қатесі бар есептердің талдауын аш: сол нұсқаның өз сандарымен шығарылған.")),
        h("ol", { class: "mt-res" }, res.map((r) => h("li", { "data-st": r.ok ? "ok" : "bad" }, h("p", { class: "mt-res-h" }, h("b", null, r.ok ? "Дұрыс" : "Қате"), " ", rich(r.x.type.title)),
          r.ok ? null : h("div", { class: "mt-res-b" }, h("p", null, "Сенің жауабың: ", r.x.f.map((f, j) => [j ? ", " : "", f.key.l ? [rich(f.key.l), " "] : "", wrote(f) ? (isText(wrote(f)) ? rich(wrote(f)) : h("code", { class: "no-math" }, wrote(f))) : "жазылмаған", r.rs[j].ok ? " (дұрыс)" : ""])), h("div", null, h("span", null, "Дұрысы: "), answers(r.x.t)), h("p", null, h("a", { href: `#${r.x.type.id}-${d.v}` }, "Талдауын ашу")))))),
        h("div", { class: "mt-acts" }, btn("btn", "Жаңа нұсқа", () => { setup(); goto(root, "start"); }), h("a", { class: "btn secondary", href: "#turler" }, "Барлық түр")));
      settle(root); $("h2", root).focus({ preventScroll: true }); goto(root, "start");
    }
    if (pre && !draft.get()) work({ v: pre.v, ty: pre.ty, end: 0, from: Date.now(), vals: {} }); else setup();
    root.leave = stop;
    return root;
  }

  /* =====================================================================
   *  10. «Топқа парақ»: әр оқушыға бөлек нұсқа, жауап кестесі, CSV
   * ===================================================================== */
  /** «a,\quad b» не «a;\ b» - жақшадан тыс жерінен бөліктерге: кесте ұяшығында қатарға сыймаса, жаңа жолға түседі. */
  function pieces(s) {
    const out = [""];
    let d = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s[i], sep = d === 0 && (/^,\\quad /.exec(s.slice(i, i + 7)) || /^;\\ /.exec(s.slice(i, i + 3)));
      if (sep) { out[out.length - 1] += sep[0][0]; out.push(""); i += sep[0].length - 1; continue; }
      d += c === "{" ? 1 : c === "}" ? -1 : 0; out[out.length - 1] += c;
    }
    return out;
  }
  const answers = (t) => t.ans.map((l) => (isText(l) ? h("span", { class: "mt-an" }, rich(l)) : pieces(l).map((p) => h("span", { class: "mt-an" }, tex(p)))));
  /** Кілттің мәні кәдімгі мәтінмен (CSV): 2−3i; √(5)/2. */
  const nice = (s) => String(s).replace(/sqrt\(([^()]*)\)/g, (_, a) => (/^\d+$/.test(a) ? "√" + a : `√(${a})`)).replace(/\bpi\b/g, "π").replace(/\boo\b/g, "∞").replace(/(\d)\.(\d)/g, "$1,$2").replace(/([\dπ)])\*(?=[a-zπ√(])/g, "$1").replace(/([a-z])\*(?=[a-zπ√(])/g, "$1·").replace(/\*/g, "·").replace(/-/g, "−");
  const label = (s) => s.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, "$1/$2").replace(/\\(alpha|beta|varphi|lambda|vec|operatorname|arg|quad|,|;)/g, (_, w) => ({ alpha: "α", beta: "β", varphi: "φ", lambda: "λ", arg: "arg" }[w] || "")).replace(/[$\\{}]/g, "").trim();
  function plain(key) {
    const list = (a) => (Array.isArray(a) ? "(" + a.map(nice).join("; ") + ")" : nice(a));
    if (key.k === "choice") return label(key.u[key.a]);
    if (key.k === "anti") return nice(key.a) + "+C";
    if (key.k === "matrix") return "[" + key.a.map((r) => r.map(nice).join("; ")).join(" | ") + "]";
    if (key.k === "set" || key.k === "cset") return key.a.map(list).join("; ");
    if (key.k === "vec") return list(key.a);
    if (key.k === "num" && key.r != null) return evC(M.parse(key.a, { vars: [] }), {})[0].toFixed(key.r).replace(".", ",").replace("-", "−");
    return Array.isArray(key.a) ? key.a.map(nice).join("; ") : nice(key.a);
  }
  const plainAll = (t) => t.keys.map((k) => (k.l ? label(k.l) + ": " : "") + plain(k)).join(", ");

  function sheet(ch, types, v, room) {
    return h("article", { class: "ms-sheet", "data-room": room },
      h("header", null, h("div", null, h("p", { class: "ms-t" }, ch.title), h("p", { class: "ms-name" }, h("span", null, "Аты-жөні"), h("i"), h("span", null, "Сыныбы, тобы"), h("i", { class: "s" }), h("span", null, "Күні"), h("i", { class: "s" }))), h("p", { class: "ms-v" }, h("b", null, String(v)), h("span", null, "нұсқа"))),
      h("ol", null, types.map((type) => { const t = type.task(v), ch2 = t.keys.filter((k) => k.k === "choice"); return h("li", null, h("div", { class: "ms-q" }, line(t.q), t.tex ? tex(t.tex, true) : null, ch2.map((k) => h("p", { class: "ms-o" }, rich(k.l || "Таңда"), ": ", k.u.map((o, i) => [i ? " / " : "", rich(o)])))), h("p", { class: "ms-a" }, "Жауабы:", h("i"))); })));
  }
  function answerTable(ch, types, vs) {
    return h("div", { class: "ms-key" }, h("p", { class: "ms-t" }, `${ch.title}: жауап кестесі`), h("p", { class: "ms-leg" }, types.map((t, i) => [i ? "; " : "", `${i + 1} - `, rich(t.title)])),
      h("table", null, h("thead", null, h("tr", null, h("th", { scope: "col" }, "Нұсқа"), types.map((_, i) => h("th", { scope: "col" }, String(i + 1))))), h("tbody", null, vs.map((v) => h("tr", null, h("th", { scope: "row" }, String(v)), types.map((t) => h("td", null, answers(t.task(v)))))))));
  }
  function printOut(nodes, kind) {
    const root = document.documentElement, theme = root.getAttribute("data-theme");
    let box = $("#mt-print");
    if (!box) document.body.append(box = h("div", { id: "mt-print" }));
    box.className = kind; fill(box, ...nodes);
    root.classList.add("mt-printing"); root.setAttribute("data-theme", "light");   // қараңғы режимде де ақ қағазға қара мәтін
    const off = () => { removeEventListener("afterprint", off); root.classList.remove("mt-printing"); if (theme === null) root.removeAttribute("data-theme"); else root.setAttribute("data-theme", theme); };
    addEventListener("afterprint", off);
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(() => window.print(), 60));
  }
  function sheets(ch) {
    const root = h("div", { class: "mt-tool" }), pick = typePicker(ch, range(Math.min(6, ch.types.length)), "Есеп түрлері"), msg = h("p", { class: "mt-msg", role: "status" }), view = h("div", { class: "mt-paper" }), key = h("div", { class: "mt-keybox" });
    const num = (id, lab, v) => h("p", { class: "mt-sf" }, h("label", { for: id }, lab), h("input", { class: "mt-i mt-num", id, type: "number", min: 1, max: VARS, value: v, inputmode: "numeric" }));
    const get = () => {
      const lim = (id, d) => Math.min(VARS, Math.max(1, Math.round(+$(id, root).value) || d)), a = lim("#mt-pa", 1), b = lim("#mt-pb", 25);
      return { types: pick.get().map((i) => ch.types[i]), vs: range(Math.abs(b - a) + 1, Math.min(a, b)), room: +$("#mt-pr", root).value, one: $("#mt-po", root).checked };
    };
    const ready = (f) => () => { const o = get(); if (!o.types.length) { msg.textContent = "Кемінде бір есеп түрін белгіле."; return; } msg.textContent = ""; f(o); };
    const draw = () => {
      const o = get();
      fill(view, o.types.length ? sheet(ch, o.types, o.vs[0], o.room) : h("p", null, "Есеп түрін белгіле, парақтың үлгісі осында шығады."));
      const body = h("div", null), det = h("details", null, h("summary", null, `Жауап кестесі (${o.vs[0]}-${o.vs[o.vs.length - 1]} нұсқалар)`), body);
      det.addEventListener("toggle", () => { if (det.open && !body.firstChild && o.types.length) { body.append(answerTable(ch, o.types, o.vs)); settle(body); } });
      fill(key, det); settle(view);
    };
    const csv = ({ types, vs }) => {
      const cell = (s) => { const q = /^[=+\-@\t\r]/.test(s) ? "'" + s : s; return /[";\n]/.test(q) ? '"' + q.replace(/"/g, '""') + '"' : q; };   // Excel формула деп оқымасын
      const rows = [["Нұсқа"].concat(types.map((t, i) => `${i + 1}. ${label(t.title)}`))].concat(vs.map((v) => [String(v)].concat(types.map((t) => plainAll(t.task(v))))));
      const a = h("a", { href: URL.createObjectURL(new Blob(["\ufeff" + rows.map((r) => r.map(cell).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" })), download: `jauaptar-${ch.slug}.csv` });
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    };
    root.append(toolHead("Топқа парақ", "Әр оқушыға бөлек нұсқа. Парақтарды басып шығар, жауап кестесі өзіңде қалады."),
      h("form", { class: "mt-setup", onsubmit: (e) => { e.preventDefault(); ready((o) => printOut(o.vs.map((v) => sheet(ch, o.types, v, o.room)), o.one ? "is-one" : "is-many"))(); }, onchange: draw }, pick.el,
        h("div", { class: "mt-sfs" }, num("mt-pa", "Бірінші нұсқа", 1), num("mt-pb", "Соңғы нұсқа", 25), selField("Шешуге орын", "mt-pr", [[0, "Дәптерге шығарады"], [1, "Қысқа орын"], [2, "Кең орын"]], 0)),
        h("label", { class: "mt-chk" }, h("input", { type: "checkbox", id: "mt-po", checked: true }), h("span", null, "Әр нұсқа жаңа беттен басталсын")), msg,
        h("div", { class: "mt-acts" }, h("button", { class: "btn", type: "submit" }, "Парақтарды басып шығару"), btn("btn secondary", "Жауап кестесін басып шығару", ready((o) => printOut([answerTable(ch, o.types, o.vs)], "is-key"))), btn("mt-quiet", "Жауаптар, CSV", ready(csv)))),
      h("h3", null, "Парақтың үлгісі"), view, key);
    draw();
    return root;
  }

  /* =====================================================================
   *  11. Тараудың беті: мазмұны, көріністер, мекенжай (#түр-нұсқа, #tasil, #bakylau-7-1.2.5, #paraq)
   * ===================================================================== */
  /** Алдын ала салынған MathML орнына KaTeX: сол формуланың TeX-і annotation ішінде. */
  function upgrade(root) { $$("math", root).forEach((m) => { const a = $("annotation", m), box = m.closest(".katex-display, .katex"); if (a && box) box.replaceWith(tex(a.textContent, box.classList.contains("katex-display"))); }); }

  function chapterPage(art, ch) {
    const app = $("#mt-app"), toc = $("#turler"), resume = h("p", { class: "mt-resume" });
    let now = null;
    upgrade(toc); $$(".mt-static", art).forEach((e) => e.remove());
    const marks = {};
    $$("a[data-type]", toc).forEach((a) => a.append(marks[a.dataset.type] = h("span", { class: "mt-cnt" })));
    toc.before(resume); app.hidden = false;
    const tools = () => h("section", { class: "mt-tools", "aria-label": "Тараудың құралдары" }, [["#tasil", "Тәсілді таңда", "Он есептің шешу жолын шартынан ғана таны."], ["#bakylau", "Бақылау жұмысы", "Түрлері мен нұсқаны таңдап шығар, жауаптары соңында тексеріледі."], ["#paraq", "Топқа парақ", "Мұғалімге: әр оқушыға бөлек нұсқа және жауап кестесі."]].map(([u, t, s]) => h("a", { href: u }, h("b", null, t), h("span", null, s))));
    function home() {
      const all = ch.types.map((t) => [t, rec(t.key)]), last = all.filter(([, r]) => r.t).sort((a, b) => b[1].t - a[1].t)[0];
      all.forEach(([t, r]) => { if (marks[t.id]) marks[t.id].textContent = r.ok.length ? `${r.ok.length} / ${t.count}` : ""; });
      fill(resume, ...(last ? ["Соңғы ашқаның: ", h("a", { href: `#${last[0].id}-${last[1].v || 1}` }, rich(last[0].title), `, ${last[1].v || 1}-нұсқа`)] : []));
      resume.hidden = !last;
      return tools();
    }
    function route(first) {
      let raw = ""; try { raw = decodeURIComponent(location.hash.slice(1)); } catch (e) { /* бұзық мекенжай */ }
      const m = /^([a-z][a-z0-9]*)(?:-(.+))?$/.exec(raw), id = m ? m[1] : "", type = ch.find(id);
      const view = type ? "type" : { tasil: "tool", bakylau: "tool", paraq: "tool" }[id] || "home";
      if (view === "home" && !first && raw && raw !== "turler" && document.getElementById(raw)) return;   // бөтен зәкір («мазмұнға өту» сілтемесі): ашық көрініс ауыспайды
      if (now && now.leave) now.leave();
      now = type ? typeView(ch, type, { v: Math.min(+(m[2] || 0) || 0, type.count) }) : id === "tasil" ? trainer(ch) : id === "bakylau" ? control(ch, m[2]) : id === "paraq" ? sheets(ch) : home();
      art.dataset.view = view; toc.hidden = resume.hidden = view !== "home"; if (view === "home") home();
      fill(app, now); settle(app);
      document.title = (type ? type.title.replace(/\$/g, "") + " - " : "") + title;
      if (first && view === "home") return;
      const hd = $("h2", app), at = type && m[2] ? $(".mt-task", app) : app;   // мекенжайда нұсқа тұрса, бірден есебіне
      scrollTo({ top: view === "home" ? 0 : Math.max(0, at.getBoundingClientRect().top + scrollY - 92), behavior: "auto" });
      if (!first && hd && view !== "home") hd.focus({ preventScroll: true });
    }
    const title = document.title;
    addEventListener("hashchange", () => route(false));
    route(true);
  }

  /* =====================================================================
   *  12. Хаб: іздеу және ілгерілеу
   * ===================================================================== */
  function hubPage() {
    const cards = $$(".mt-card"), all = load(KEY), box = $("#mt-find"), low = (s) => s.toLowerCase().replace(/ё/g, "е");
    cards.forEach((c) => {
      const k = Object.keys(all).filter((id) => id.startsWith(c.dataset.slug + ".")).reduce((s, id) => s + rec(id).ok.length, 0), n = +c.dataset.n;
      if (k) $(".mt-csub", c).append(" · ", h("b", null, `${k} / ${n} шешілді`));
      c.dataset.low = low(c.dataset.w || "") + " " + low($(".mt-ct", c).textContent);
    });
    const last = Object.keys(all).map((id) => [id, rec(id)]).filter(([, r]) => r.t).sort((a, b) => b[1].t - a[1].t)[0], link = last && $$(".mt-card details a").find((a) => a.getAttribute("href") === "taldau-" + last[0].replace(".", ".html#"));
    if (!box) return;
    const inp = h("input", { class: "mt-i", type: "search", id: "mt-s", placeholder: "Мысалы: интеграл, түбір, матрица", autocomplete: "off", spellcheck: "false" }), out = h("div", { class: "mt-found" }), cnt = h("p", { class: "mt-msg", role: "status" }), grid = $(".mt-all");
    const search = () => {
      const q = low(inp.value).split(/\s+/).filter((w) => w.length > 1), hits = [];
      if (q.length) cards.forEach((c) => $$("details a", c).forEach((a) => { const own = low(a.textContent), near2 = low(a.dataset.w || "") + " " + c.dataset.low, score = q.reduce((s, w) => (s < 0 ? s : own.includes(w) ? s + 3 : near2.includes(w) ? s + 1 : -1), 0); if (score > 0) hits.push([score, a, c]); }));
      hits.sort((a, b) => b[0] - a[0]);
      grid.hidden = q.length > 0; out.hidden = !q.length;
      cnt.textContent = !q.length ? "" : hits.length ? `${hits.length} есеп түрі табылды` : "Ештеңе табылмады: қысқарақ жазып көр, мысалы «интеграл».";
      fill(out, h("ul", null, hits.slice(0, 40).map(([, a, c]) => h("li", null, h("a", { href: a.getAttribute("href") }, [...a.childNodes].map((x) => x.cloneNode(true))), h("span", null, $(".mt-ct", c).textContent)))));
    };
    inp.addEventListener("input", search);
    box.hidden = false; box.append(h("label", { for: "mt-s" }, "Есеп түрін ізде"), inp, cnt);
    if (link) box.after(h("p", { class: "mt-resume" }, "Соңғы ашқаның: ", h("a", { href: `${link.getAttribute("href")}-${last[1].v || 1}` }, [...link.childNodes].map((x) => x.cloneNode(true)))));
    grid.before(out); out.hidden = true;
    const teach = $(".mt-teach-l");   // мұғалімге: тарауын таңдап, бірден парақ бөліміне өтеді
    if (teach && cards.length) {
      const sel = h("select", { class: "mt-sel", id: "mt-tc" }, cards.map((c) => h("option", { value: c.dataset.slug }, $(".mt-ct", c).textContent)));
      fill(teach, h("label", { for: "mt-tc" }, "Тарауы"), sel, btn("btn secondary", "Топқа парақ дайындау", () => { location.href = `taldau-${sel.value}.html#paraq`; }));
    }
    const q0 = new URLSearchParams(location.search).get("q"); if (q0) { inp.value = q0; search(); }
  }

  /* ---------- іске қосу: main.js ортақ жүктегішін DOMContentLoaded кезінде жариялайды ---------- */
  function boot() {
    const art = $("article[data-taldau]");
    if (!art) { if ($("article[data-taldau-hub]")) hubPage(); return; }
    const slug = art.dataset.taldau, file = `assets/data/math-taldau-${slug}.js`;
    const ready = K().loadScript ? K().loadScript(file) : Promise.reject(new Error("CS50KZ.loadScript жоқ"));
    ready.then(() => chapterPage(art, chapter(slug, window.CS50KZ_TALDAU[slug]))).catch((e) => {
      $$(".mt-static", art).forEach((x) => { x.style.display = "block"; });
      $("#mt-app").before(h("p", { class: "callout warn" }, "Есептер жүктелмеді: интернетті тексеріп, бетті жаңарт. Әзірге әр түрдің 1-нұсқасы төменде толық шешілген."));
      if (window.console) console.warn("taldau:", e);
    });
  }
  window.CS50KZ_TALDAU_UI = { check, preview, chapter, board, rich, tex, settle };
  if (K().loadScript) boot(); else document.addEventListener("DOMContentLoaded", boot);
})();
