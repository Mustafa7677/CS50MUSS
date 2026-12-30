/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
 * «Математика» курсының қозғалтқышы. Vanilla JS; формула көрсету - жергілікті KaTeX (assets/vendor/katex, MIT); басқа кітапхана жоқ, сыртқы қызмет жоқ.
 *
 * 1) KaTeX: бет жүктелгенде $...$ және $$...$$ автоматты рендерленеді; қате болса бет бұзылмайды (мәтін қалады).
 * 2) Қауіпсіз өрнек парсері (eval / Function ЖОҚ): токенайзер + рекурсивті түсу + AST. Сандық нүктелерде эквиваленттікті тексереді.
 * 3) Интерактив есептер: num, expr, interval, choice, tf, matrix, match, order, reveal, param (docs/MATH-COURSE-GUIDE.md).
 *    Әр есепте hint -> қадамдар -> жауап ("sol") біртіндеп ашылады. Параметрлік есептер: seeded RNG, "Жаңа нұсқа".
 * 4) Ортақ беттер (курс беті, формулалар, сөздік, жаттықтырғыш): [data-math-app].
 * Сақтау: cs50kz:math:ex (нәтиже), cs50kz:math:seed, cs50kz:math:known, cs50kz:math:practice; check:<бет жолы>:<id> = [true].
 * Node-та да жүктеледі (tools/math_verify.py парсерді sympy-мен салыстырады): module.exports.
 */
(function (root) {
  "use strict";
  var HAS_DOM = typeof document !== "undefined" && typeof window !== "undefined";
  if (HAS_DOM && window.CS50KZ_MATH) return;

  /* =====================================================================
   *  Көмекшілер
   * ===================================================================== */
  var LS = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* жеке режим */ } }
  };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  /* Мәтінде тек осы теңдерге рұқсат; қалғаны экрандалады. Формулалар ($...$) экрандалмайды-ақ қауіпсіз: auto-render мәтін түйінінен оқиды. */
  var plainText = function (s) { return String(s).replace(/<[^>]+>/g, "").replace(/\$/g, "").replace(/\s+/g, " ").trim() || "нұсқа"; };
  /* Дерек мәтінінде HTML мнемоникасы (&lt; &gt; &amp;) жазылса, оны таңбаға қайтарамыз: әйтпесе esc() оны екі рет экрандап, KaTeX «&lt;»-ды қате деп көрсетеді */
  var unent = function (s) { return String(s).replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&"); };
  var rich = function (s) { return esc(unent(s)).replace(/&lt;(\/?)(b|i|em|strong|code|sub|sup|u|small)&gt;/g, "<$1$2>").replace(/&lt;br\s*\/?&gt;/g, "<br>"); };
  function h(tag, attrs) {
    var e = document.createElement(tag), k, kids = Array.prototype.slice.call(arguments, 2);
    for (k in attrs || {}) {
      var v = attrs[k];
      if (v === false || v == null) continue;
      if (k === "class") e.className = v;
      else if (k === "html") e.innerHTML = v;
      else if (k === "text") e.textContent = v;
      else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? "" : v);
    }
    (function add(list) {
      for (var n = 0; n < list.length; n++) {
        var c = list[n];
        if (c == null || c === false) continue;
        if (Array.isArray(c)) add(c); else e.append(c.nodeType ? c : document.createTextNode(c));
      }
    })(kids);
    return e;
  }
  var K = function () { return (HAS_DOM && window.CS50KZ) || {}; };
  var UID = 0;
  var cls = function (el, c, on) { el.classList.toggle(c, !!on); };

  /* mulberry32: seeded RNG */
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash(str) {
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57, i, c;
    for (i = 0; i < str.length; i++) { c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    return (h1 >>> 0);
  }
  function shuffle(a, rnd) {
    var r = a.slice(), i, j, t;
    rnd = rnd || Math.random;
    for (i = r.length - 1; i > 0; i--) { j = Math.floor(rnd() * (i + 1)); t = r[i]; r[i] = r[j]; r[j] = t; }
    return r;
  }

  /* =====================================================================
   *  KaTeX
   * ===================================================================== */
  var DELIMS = [
    { left: "$$", right: "$$", display: true }, { left: "\\[", right: "\\]", display: true },
    { left: "$", right: "$", display: false }, { left: "\\(", right: "\\)", display: false }
  ];
  var katexMissing = false;
  function renderMath(el) {
    if (!HAS_DOM || !el) return;
    try {
      if (window.renderMathInElement && window.katex) {
        window.renderMathInElement(el, {
          delimiters: DELIMS, throwOnError: false, strict: "ignore", errorColor: "currentColor", trust: false,
          ignoredClasses: ["no-math"], output: "htmlAndMathml"
        });
      } else if (!katexMissing && document.querySelector('script[src*="katex"]')) {
        katexMissing = true; // KaTeX бетте күтіледі, бірақ жүктелмеді (желі/кэш қатесі)
        document.body.classList.add("math-no-katex");
      }
    } catch (e) { /* формула көрсетілмесе - мәтін қалады, бет бұзылмайды */ }
    fitInline(el);
    markScrollable(el);
    if (window.ResizeObserver && el.querySelectorAll) {
      if (!renderMath.ro) renderMath.ro = new ResizeObserver(function (es) { es.forEach(function (e) { markScrollable(e.target.parentNode || e.target); }); });
      el.querySelectorAll(".katex-display").forEach(function (d) { renderMath.ro.observe(d); });
    }
  }
  /* Мәтін ішіндегі бөлінбейтін формула қатардан ұзын болса (360px телефон), беттің өзі емес, сол формула ғана айналады */
  function fitInline(root) {
    if (!HAS_DOM || !root || !root.querySelectorAll) return;
    var all = [].slice.call(root.querySelectorAll(".katex")).filter(function (k) { return !k.closest(".katex-display"); });
    all.forEach(function (k) { k.classList.remove("mx-wide"); });
    all.filter(function (k) {   /* алдымен бәрін өлшейміз, сосын бір-ақ жазамыз: бет бір рет қана есептеледі */
      var box = k.closest("li, p, td, dd, div, summary"), r = box && box.getBoundingClientRect();
      return r && r.width && [].some.call(k.querySelectorAll(".base"), function (b) { return b.getBoundingClientRect().right > r.right + 1; }) && !k.closest(".math-table, .table-wrap, .mx-otxt");
    }).forEach(function (k) { k.classList.add("mx-wide"); });
  }
  if (HAS_DOM) {
    var refit = function () { fitInline(document); markScrollable(document); }, refitT = 0;
    window.addEventListener("resize", function () { clearTimeout(refitT); refitT = setTimeout(refit, 200); });
    document.addEventListener("toggle", function (e) { if (e.target && e.target.open) { fitInline(e.target); markScrollable(e.target); } }, true);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (document.querySelector(".katex")) refit(); });
  }
  /* Ұзын display-формула өз ішінде айналады: пернетақтамен де айналдыруға болсын (WCAG: scrollable-region-focusable) */
  function markScrollable(root) {
    if (!HAS_DOM || !root || !root.querySelectorAll) return;
    root.querySelectorAll(".katex-display, .mx-otxt, .katex.mx-wide").forEach(function (d) {
      var lbl = d.classList.contains("mx-otxt") ? "Қадам мәтіні (көлденең айналады)" : "Формула (көлденең айналады)";
      if (d.scrollWidth > d.clientWidth + 1) {
        if (!d.hasAttribute("tabindex")) { d.setAttribute("tabindex", "0"); d.setAttribute("role", "group"); d.setAttribute("aria-label", lbl); }
      } else if (d.getAttribute("aria-label") === lbl) { d.removeAttribute("tabindex"); d.removeAttribute("role"); d.removeAttribute("aria-label"); }
    });
  }
  if (HAS_DOM) {
    var msT = 0;
    var remark = function () { clearTimeout(msT); msT = setTimeout(function () { markScrollable(document); }, 200); };
    window.addEventListener("resize", remark);
    // KaTeX қаріптері кейін жүктеледі не жабық блок ашылады: формула енді ғана кеңейуі мүмкін, сондықтан қайта тексереміз
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(remark);
    document.addEventListener("toggle", remark, true);
  }
  /* Бір TeX жолын элементке рендерлеу (алдын ала көру үшін) */
  function renderTeX(el, tex, display) {
    try {
      if (window.katex) { window.katex.render(tex, el, { throwOnError: false, strict: "ignore", displayMode: !!display, errorColor: "currentColor", trust: false }); return true; }
    } catch (e) { /* ештеңе */ }
    el.textContent = tex;
    return false;
  }

  /* =====================================================================
   *  Қауіпсіз өрнек парсері
   * ===================================================================== */
  function PErr(msg) { this.message = msg; this.isParseError = true; }
  PErr.prototype = Object.create(Error.prototype);

  var MAX_LEN = 240, MAX_TOKENS = 400, MAX_DEPTH = 60;
  var CONSTS = { pi: Math.PI, e: Math.E, oo: Infinity };
  var FUNC1 = {
    sin: Math.sin, cos: Math.cos, tan: Math.tan, cot: function (x) { return 1 / Math.tan(x); },
    sec: function (x) { return 1 / Math.cos(x); }, csc: function (x) { return 1 / Math.sin(x); },
    asin: Math.asin, acos: Math.acos, atan: Math.atan, acot: function (x) { return Math.PI / 2 - Math.atan(x); },
    sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, asinh: Math.asinh, acosh: Math.acosh, atanh: Math.atanh,
    exp: Math.exp, ln: Math.log, lg: Math.log10, lb: Math.log2, sqrt: Math.sqrt, cbrt: Math.cbrt,
    abs: Math.abs, sign: Math.sign, floor: Math.floor, ceil: Math.ceil, round: Math.round, trunc: Math.trunc,
    erf: erf, Phi: function (z) { return 0.5 * (1 + erf(z / Math.SQRT2)); }
  };
  /* Қате функциясы erf(x): |x| < 3 үшін Тейлор қатары, 3 ≤ |x| ≤ 6 үшін erfc-тің тізбекті бөлшегі; салыстырмалы қателігі ~1e-14 */
  function erf(x) {
    var s = x < 0 ? -1 : 1, sum, term, n, f, k;
    x = Math.abs(x);
    if (!(x === x)) return NaN;
    if (x < 3) {
      sum = x; term = x; n = 0;
      while (Math.abs(term) > 1e-17 * Math.abs(sum) && n < 200) { n++; term *= -x * x / n; sum += term / (2 * n + 1); }
      return s * 2 / Math.sqrt(Math.PI) * sum;
    }
    if (x > 6) return s;
    f = 0;
    for (k = 80; k >= 1; k--) f = (k / 2) / (x + f);
    return s * (1 - Math.exp(-x * x) / Math.sqrt(Math.PI) / (x + f));
  }
  var ALIAS = { tg: "tan", ctg: "cot", arcsin: "asin", arccos: "acos", arctg: "atan", arctan: "atan", arcctg: "acot", arccot: "acot", sh: "sinh", ch: "cosh", th: "tanh" };
  var FUNCN = { log: 1, min: 1, max: 1, root: 1, atan2: 1, pow: 1 };
  function isFunc(n) { return Object.prototype.hasOwnProperty.call(FUNC1, n) || Object.prototype.hasOwnProperty.call(ALIAS, n) || Object.prototype.hasOwnProperty.call(FUNCN, n); }
  function canon(n) { return Object.prototype.hasOwnProperty.call(ALIAS, n) ? ALIAS[n] : n; }

  function normalizeInput(src) {
    return String(src)
      .replace(/[−‒–—]/g, "-").replace(/[×⋅·∙]/g, "*").replace(/[÷∕]/g, "/")
      .replace(/²/g, "^2").replace(/³/g, "^3").replace(/¹/g, "^1").replace(/√/g, "sqrt").replace(/π/g, "pi")
      .replace(/∞/g, "oo").replace(/\*\*/g, "^").replace(/[{]/g, "(").replace(/[}]/g, ")")
      .replace(/≤/g, "<=").replace(/≥/g, ">=").replace(/≠/g, "!=");
  }

  function tokenize(src, opts) {
    var s = normalizeInput(src), toks = [], i = 0, m, c;
    /* opts.long: автор жазған визуализация өрнегі (сенімді мазмұн, мысалы Фурье дербес қосындысы); оқушы енгізуіне шек сол күйі */
    var long = !!(opts && opts.long);
    if (s.length > (long ? 4000 : MAX_LEN)) throw new PErr("Өрнек тым ұзын.");
    while (i < s.length) {
      c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(s[i + 1] || ""))) {
        m = /^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+(?![A-Za-z]))?/.exec(s.slice(i));
        toks.push({ t: "num", v: parseFloat(m[0]) }); i += m[0].length; continue;
      }
      if (/[A-Za-z]/.test(c)) {
        m = /^[A-Za-z]+(?:_[A-Za-z0-9]+)?/.exec(s.slice(i));
        var md = /^[A-Za-z]+\d+/.exec(s.slice(i)); /* atan2 сияқты атауында сан бар функция: әйтпесе «atan·2» болып бөлінеді */
        if (md && (FUNCN.hasOwnProperty(md[0]) || FUNC1.hasOwnProperty(md[0]))) m = md;
        toks.push({ t: "id", v: m[0] }); i += m[0].length; continue;
      }
      m = /^(<=|>=|==|!=|&&|\|\||[-+*\/^()!,|<>])/.exec(s.slice(i));
      if (m) {
        if (!(opts && opts.cmp) && /^(<=|>=|==|!=|&&|\|\||<|>)$/.test(m[0])) throw new PErr("Салыстыру белгісі мұнда қолданылмайды: " + m[0]);
        toks.push({ t: "op", v: m[0] }); i += m[0].length; continue;
      }
      if (c === "=") throw new PErr("«=» белгісі мұнда керек емес (тек өрнектің өзін жазыңыз).");
      throw new PErr("Түсініксіз таңба: «" + c + "».");
    }
    if (toks.length > (long ? 4000 : MAX_TOKENS)) throw new PErr("Өрнек тым күрделі.");
    return toks;
  }

  /* Белгісіз сөзді білінетін бөліктерге бөлу: "xsin" -> x, sin(...); "pix" -> pi, x */
  function splitIdent(name, vars) {
    var memo = {};
    function known(p) { return vars.indexOf(p) >= 0 || Object.prototype.hasOwnProperty.call(CONSTS, p) || isFunc(p); }
    function go(from) {
      if (from === name.length) return [];
      if (memo[from] !== undefined) return memo[from];
      var best = null, len;
      for (len = name.length - from; len >= 1; len--) {
        var piece = name.slice(from, from + len);
        if (!known(piece)) continue;
        if (isFunc(piece) && from + len !== name.length) continue; // функция тек соңғы бөлік (одан кейін жақша келеді)
        var rest = go(from + len);
        if (rest) { best = [piece].concat(rest); break; }
      }
      memo[from] = best;
      return best;
    }
    return go(0);
  }

  function parse(src, opts) {
    opts = opts || {};
    var vars = opts.vars || ["x"];
    var toks = tokenize(src, opts), p = 0, depth = 0, absDepth = 0;
    var peek = function () { return toks[p]; };
    var isOp = function (v) { var t = toks[p]; return t && t.t === "op" && t.v === v; };
    var eat = function (v) { if (!isOp(v)) throw new PErr("Күтілген белгі: «" + v + "»."); p++; };
    var guard = function () { if (++depth > MAX_DEPTH) throw new PErr("Жақша тым терең."); };

    function parseOr() {
      var l = parseAnd();
      while (isOp("||")) { p++; l = { t: "bin", op: "||", l: l, r: parseAnd() }; }
      return l;
    }
    function parseAnd() {
      var l = parseEq();
      while (isOp("&&")) { p++; l = { t: "bin", op: "&&", l: l, r: parseEq() }; }
      return l;
    }
    function parseEq() {
      var l = parseRel();
      while (isOp("==") || isOp("!=")) { var op = toks[p++].v; l = { t: "bin", op: op, l: l, r: parseRel() }; }
      return l;
    }
    function parseRel() {
      var l = parseAdd();
      while (isOp("<") || isOp(">") || isOp("<=") || isOp(">=")) { var op = toks[p++].v; l = { t: "bin", op: op, l: l, r: parseAdd() }; }
      return l;
    }
    function parseAdd() {
      var l = parseMul();
      while (isOp("+") || isOp("-")) { var op = toks[p++].v; l = { t: "bin", op: op, l: l, r: parseMul() }; }
      return l;
    }
    function startsPrimary() {
      var t = peek();
      if (!t) return false;
      if (t.t === "num" || t.t === "id") return true;
      if (t.t === "op" && t.v === "(") return true;
      if (t.t === "op" && t.v === "|" && absDepth === 0) return true;
      return false;
    }
    function parseMul() {
      var l = parseUnary();
      for (;;) {
        if (isOp("*") || isOp("/")) { var op = toks[p++].v; l = { t: "bin", op: op, l: l, r: parseUnary() }; }
        else if (startsPrimary()) {
          if (l.t === "num" && peek().t === "num") throw new PErr("Екі санның арасында амал белгісі жоқ.");
          l = { t: "bin", op: "*", l: l, r: parsePow(), imp: true };
        } else break;
      }
      return l;
    }
    function parseUnary() {
      if (isOp("-")) { p++; guard(); var x = parseUnary(); depth--; return { t: "neg", x: x }; }
      if (isOp("+")) { p++; return parseUnary(); }
      return parsePow();
    }
    function parsePow() {
      var base = parsePostfix();
      if (isOp("^")) {
        p++; guard();
        var ex = parseExpUnary();
        depth--;
        return { t: "bin", op: "^", l: base, r: ex };
      }
      return base;
    }
    function parseExpUnary() {
      if (isOp("-")) { p++; return { t: "neg", x: parseExpUnary() }; }
      if (isOp("+")) { p++; return parseExpUnary(); }
      return parsePow();
    }
    function parsePostfix() {
      var x = parsePrimary();
      while (isOp("!")) { p++; x = { t: "fact", x: x }; }
      return x;
    }
    function callArgs() {
      eat("(");
      guard();
      var args = [parseOrTop()];
      while (isOp(",")) { p++; args.push(parseOrTop()); }
      eat(")");
      depth--;
      return args;
    }
    function parseOrTop() { return opts.cmp ? parseOr() : parseAdd(); }
    function makeCall(name, powExp) {
      var f = canon(name), args;
      if (!isOp("(")) throw new PErr("Функция аргументін жақшамен жазыңыз: " + name + "(...).");
      args = callArgs();
      if (Object.prototype.hasOwnProperty.call(FUNC1, f)) { if (args.length !== 1) throw new PErr(name + " функциясы бір аргумент алады."); }
      else if (f === "log") { if (args.length > 2) throw new PErr("log(x) не log(x, негіз)."); }
      else if (f === "atan2" || f === "root" || f === "pow") { if (args.length !== 2) throw new PErr(name + " екі аргумент алады."); }
      var node = { t: "call", f: f, a: args };
      if (powExp) node = { t: "bin", op: "^", l: node, r: powExp };
      return node;
    }
    function resolveIdent(name) {
      // 1) функция; 2) айнымалы; 3) тұрақты; 4) бөліктеу
      var powExp = null;
      if (isFunc(name)) {
        if (isOp("^")) { // sin^2(x)
          p++; powExp = parseExpUnaryAtom();
        }
        return makeCall(name, powExp);
      }
      if (vars.indexOf(name) >= 0) return { t: "var", n: name };
      if (Object.prototype.hasOwnProperty.call(CONSTS, name) && !(name === "oo" && !opts.allowInf)) return { t: "const", n: name, v: CONSTS[name] };
      var parts = splitIdent(name, vars);
      if (parts && parts.length > 1) {
        var node = null;
        for (var i = 0; i < parts.length; i++) {
          var pc = parts[i], nd;
          if (isFunc(pc)) nd = makeCall(pc, null);
          else if (vars.indexOf(pc) >= 0) nd = { t: "var", n: pc };
          else nd = { t: "const", n: pc, v: CONSTS[pc] };
          node = node ? { t: "bin", op: "*", l: node, r: nd, imp: true } : nd;
        }
        return node;
      }
      throw new PErr(/^[a-z]$/i.test(name) ? "Белгісіз айнымалы «" + name + "». Рұқсат етілген: " + (vars.join(", ") || "-") + "." : "Белгісіз сөз «" + name + "».");
    }
    function parseExpUnaryAtom() { // sin^2(x): дәреже көрсеткіші - сан не жақшалы өрнек
      var neg = false;
      if (isOp("-")) { p++; neg = true; }
      var t = peek(), node;
      if (t && t.t === "num") { p++; node = { t: "num", v: t.v }; }
      else if (isOp("(")) { p++; guard(); node = parseOrTop(); eat(")"); depth--; }
      else throw new PErr("Дәреже көрсеткішін санмен не жақшамен жазыңыз.");
      return neg ? { t: "neg", x: node } : node;
    }
    function parsePrimary() {
      var t = peek();
      if (!t) throw new PErr("Өрнек аяқталмады.");
      if (t.t === "num") { p++; return { t: "num", v: t.v }; }
      if (t.t === "id") { p++; return resolveIdent(t.v); }
      if (t.t === "op" && t.v === "(") { p++; guard(); var e = parseOrTop(); eat(")"); depth--; return e; }
      if (t.t === "op" && t.v === "|") {
        p++; absDepth++; guard();
        var inner = parseAdd();
        if (!isOp("|")) throw new PErr("Модуль белгісі жабылмады: |...|.");
        p++; absDepth--; depth--;
        return { t: "call", f: "abs", a: [inner] };
      }
      throw new PErr("Күтпеген белгі: «" + t.v + "».");
    }

    if (!toks.length) throw new PErr("Өрнек бос.");
    var ast = opts.cmp ? parseOr() : parseAdd();
    if (p < toks.length) throw new PErr("Артық белгі: «" + toks[p].v + "».");
    return ast;
  }

  function factorial(n) {
    if (!(n >= 0) || n !== Math.floor(n) || n > 170) return NaN;
    var r = 1, i;
    for (i = 2; i <= n; i++) r *= i;
    return r;
  }
  /* AST -> JS closure (eval жоқ). env: {x:..., a:...} */
  function compile(ast) {
    switch (ast.t) {
      case "num": return function () { return ast.v; };
      case "const": return function () { return ast.v; };
      case "var": return function (e) { var v = e[ast.n]; return v === undefined ? NaN : v; };
      case "neg": { var cx = compile(ast.x); return function (e) { return -cx(e); }; }
      case "fact": { var fx = compile(ast.x); return function (e) { return factorial(fx(e)); }; }
      case "bin": {
        var l = compile(ast.l), r = compile(ast.r);
        switch (ast.op) {
          case "+": return function (e) { return l(e) + r(e); };
          case "-": return function (e) { return l(e) - r(e); };
          case "*": return function (e) { return l(e) * r(e); };
          case "/": return function (e) { return l(e) / r(e); };
          case "^": return function (e) { return Math.pow(l(e), r(e)); };
          case "<": return function (e) { return l(e) < r(e) ? 1 : 0; };
          case ">": return function (e) { return l(e) > r(e) ? 1 : 0; };
          case "<=": return function (e) { return l(e) <= r(e) + 1e-12 ? 1 : 0; };
          case ">=": return function (e) { return l(e) >= r(e) - 1e-12 ? 1 : 0; };
          case "==": return function (e) { return Math.abs(l(e) - r(e)) <= 1e-9 * Math.max(1, Math.abs(l(e))) ? 1 : 0; };
          case "!=": return function (e) { return Math.abs(l(e) - r(e)) > 1e-9 * Math.max(1, Math.abs(l(e))) ? 1 : 0; };
          case "&&": return function (e) { return l(e) && r(e) ? 1 : 0; };
          case "||": return function (e) { return l(e) || r(e) ? 1 : 0; };
        }
        throw new PErr("Белгісіз амал.");
      }
      case "call": {
        var args = ast.a.map(compile), f = ast.f;
        if (Object.prototype.hasOwnProperty.call(FUNC1, f)) { var fn = FUNC1[f], a0 = args[0]; return function (e) { return fn(a0(e)); }; }
        if (f === "log") return args.length === 1 ? function (e) { return Math.log(args[0](e)); } : function (e) { return Math.log(args[0](e)) / Math.log(args[1](e)); };
        if (f === "min") return function (e) { return Math.min.apply(null, args.map(function (a) { return a(e); })); };
        if (f === "max") return function (e) { return Math.max.apply(null, args.map(function (a) { return a(e); })); };
        if (f === "atan2") return function (e) { return Math.atan2(args[0](e), args[1](e)); };
        if (f === "pow") return function (e) { return Math.pow(args[0](e), args[1](e)); };
        if (f === "root") return function (e) { var n = args[0](e), v = args[1](e); return n % 2 === 1 && v < 0 ? -Math.pow(-v, 1 / n) : Math.pow(v, 1 / n); };
        throw new PErr("Белгісіз функция: " + f);
      }
    }
    throw new PErr("Белгісіз түйін.");
  }
  function compileSrc(src, opts) {
    var ast = parse(src, opts), fn = compile(ast);
    fn.ast = ast;
    return fn;
  }

  /* AST -> TeX (алдын ала көру үшін) */
  var TEXF = { asin: "\\arcsin", acos: "\\arccos", atan: "\\arctan", acot: "\\operatorname{arccot}", sinh: "\\sinh", cosh: "\\cosh", tanh: "\\tanh", ln: "\\ln", lg: "\\lg", lb: "\\operatorname{lb}", sin: "\\sin", cos: "\\cos", tan: "\\tan", cot: "\\cot", sec: "\\sec", csc: "\\csc", exp: "\\exp", sign: "\\operatorname{sgn}" };
  function numTex(v) {
    if (v === Infinity) return "\\infty";
    var s = String(v);
    if (/e/.test(s)) { var m = /^(-?[\d.]+)e([+-]?\d+)$/.exec(s); if (m) return m[1] + "\\cdot 10^{" + parseInt(m[2], 10) + "}"; }
    return s;
  }
  function toTeX(n, prec) {
    prec = prec || 0;
    var s, par = function (str, my) { return my < prec ? "\\left(" + str + "\\right)" : str; };
    switch (n.t) {
      case "num": return numTex(n.v);
      case "const": return n.n === "pi" ? "\\pi" : n.n === "e" ? "e" : n.n === "oo" ? "\\infty" : n.n;
      case "var": return n.n.replace(/_(.+)/, "_{$1}");
      case "neg": return par("-" + toTeX(n.x, 3), 2);
      case "fact": return toTeX(n.x, 6) + "!";
      case "bin":
        switch (n.op) {
          case "+": return par(toTeX(n.l, 1) + "+" + toTeX(n.r, 1), 1);
          case "-": return par(toTeX(n.l, 1) + "-" + toTeX(n.r, 2), 1);
          case "*": return par(toTeX(n.l, 2) + (n.imp && (n.r.t === "var" || n.r.t === "const" || n.r.t === "call" || n.r.t === "bin" && n.r.op === "^") && n.l.t !== "num" ? " " : "\\cdot ") + toTeX(n.r, 3), 2);
          case "/": return "\\frac{" + toTeX(n.l, 0) + "}{" + toTeX(n.r, 0) + "}";
          case "^": return par(toTeX(n.l, 5) + "^{" + toTeX(n.r, 0) + "}", 4);
          default: return toTeX(n.l, 0) + " " + n.op + " " + toTeX(n.r, 0);
        }
      case "call":
        if (n.f === "sqrt") return "\\sqrt{" + toTeX(n.a[0], 0) + "}";
        if (n.f === "cbrt") return "\\sqrt[3]{" + toTeX(n.a[0], 0) + "}";
        if (n.f === "abs") return "\\left|" + toTeX(n.a[0], 0) + "\\right|";
        if (n.f === "log") return n.a.length === 1 ? "\\ln\\left(" + toTeX(n.a[0], 0) + "\\right)" : "\\log_{" + toTeX(n.a[1], 0) + "}\\left(" + toTeX(n.a[0], 0) + "\\right)";
        s = TEXF[n.f] || ("\\operatorname{" + n.f + "}");
        return s + "\\left(" + n.a.map(function (a) { return toTeX(a, 0); }).join(", ") + "\\right)";
    }
    return "";
  }

  /* ---------- Сандық нүктелерде эквиваленттік ---------- */
  function closeNum(u, r, tol) {
    if (!isFinite(u) || !isFinite(r)) return u === r;
    return Math.abs(u - r) <= (tol || 1e-7) * Math.max(1, Math.abs(r));
  }
  /* o: {vars:["x"], dom:[lo,hi] немесе {x:[lo,hi]}, scope:{a:2}, seed} */
  function samplePoints(vars, dom, seedStr, count) {
    var rnd = rng(hash(seedStr)), pts = [], i, v;
    var rangeOf = function (name) { var d = dom && !Array.isArray(dom) ? dom[name] : dom; return d && d.length === 2 ? d : [-4, 4]; };
    for (i = 0; i < count; i++) {
      var pt = {};
      for (v = 0; v < vars.length; v++) {
        var r = rangeOf(vars[v]);
        pt[vars[v]] = i < 3 ? [0.5, 1.5, 2][i] * (r[0] < 0 && r[1] > 0 && v % 2 ? -1 : 1) : r[0] + rnd() * (r[1] - r[0]);
        if (i < 3 && (pt[vars[v]] < r[0] || pt[vars[v]] > r[1])) pt[vars[v]] = r[0] + rnd() * (r[1] - r[0]);
      }
      pts.push(pt);
    }
    return pts;
  }
  function withScope(pt, scope) { if (!scope) return pt; var o = {}, k; for (k in scope) o[k] = scope[k]; for (k in pt) o[k] = pt[k]; return o; }
  function equivalent(userSrc, refSrc, o) {
    o = o || {};
    var vars = o.vars || ["x"], allVars = vars.concat(o.scope ? Object.keys(o.scope) : []);
    var uf = compileSrc(userSrc, { vars: vars }); // айнымалылар тек рұқсат етілгендер
    var rf = compileSrc(refSrc, { vars: allVars });
    var pts = samplePoints(vars, o.dom, String(refSrc), 48), valid = 0, i;
    for (i = 0; i < pts.length; i++) {
      var env = withScope(pts[i], o.scope), r = rf(env);
      if (!isFinite(r)) continue;
      var u = uf(env);
      if (!closeNum(u, r, o.tol)) return false;
      valid++;
    }
    return valid >= 5;
  }
  /* Теңдеу: "2x-y+1=0" ~ "y=2x+1" (F_user = k * F_ref, k != 0) */
  function parseEquation(src, vars) {
    var parts = normalizeInput(src).split("=");
    if (parts.length !== 2 || !parts[0].trim() || !parts[1].trim()) throw new PErr("Теңдеуді «сол жағы = оң жағы» түрінде жазыңыз.");
    var l = compileSrc(parts[0], { vars: vars }), r = compileSrc(parts[1], { vars: vars });
    var fn = function (e) { return l(e) - r(e); };
    fn.ast = { t: "eq", l: l.ast, r: r.ast };
    return fn;
  }
  function equivalentEq(userSrc, refSrc, o) {
    o = o || {};
    var vars = o.vars || ["x", "y"];
    var uf = parseEquation(userSrc, vars), rf = parseEquation(refSrc, vars);
    var pts = samplePoints(vars, o.dom, String(refSrc), 40), k = null, i, used = 0;
    for (i = 0; i < pts.length; i++) {
      var fr = rf(pts[i]), fu = uf(pts[i]);
      if (!isFinite(fr) || !isFinite(fu)) continue;
      if (Math.abs(fr) < 1e-9) { if (Math.abs(fu) > 1e-6) return false; continue; }
      var q = fu / fr;
      if (k === null) k = q; else if (Math.abs(q - k) > 1e-6 * Math.max(1, Math.abs(k))) return false;
      used++;
    }
    return used >= 5 && k !== null && Math.abs(k) > 1e-9;
  }
  function evalNumber(src, scope) {
    var vars = scope ? Object.keys(scope) : [];
    var f = compileSrc(src, { vars: vars, allowInf: true });
    return f(scope || {});
  }

  /* ---------- Аралықтар ---------- */
  function parseInterval(src) {
    var s = normalizeInput(src).replace(/\s+/g, "").replace(/\binf\b/gi, "oo").replace(/[Uu∪]/g, "U");
    if (/^[Rr]$/.test(s) || s === "(-oo;oo)" || s === "(-oo,oo)") return [{ lo: -Infinity, hi: Infinity, lc: false, hc: false }];
    if (s === "∅" || /^(empty|\{\})$/i.test(s)) return [];
    var sepRe = s.indexOf(";") >= 0 ? ";" : ",";
    var chunks = s.split("U"), out = [];
    chunks.forEach(function (ch) {
      var m = /^([\(\[\]])(.+?)([\)\]\[])$/.exec(ch);
      if (!m) throw new PErr("Аралықты (a; b] түрінде жазыңыз, бірнешеуін U (бірігу) белгісімен қосыңыз.");
      var body = m[2], idx = body.split(sepRe);
      if (idx.length !== 2) throw new PErr("Аралықтың екі ұшы болуы керек: (a; b).");
      var ends = idx.map(function (e) {
        var sg = 1, t = e;
        if (/^\+?oo$/.test(t)) return Infinity;
        if (/^-oo$/.test(t)) return -Infinity;
        var v = evalNumber(t.replace(/(\d),(\d)/g, "$1.$2"));
        if (!isFinite(v)) throw new PErr("Аралықтың ұшы сан болуы керек.");
        return sg * v;
      });
      var lc = m[1] === "[", hc = m[3] === "]";
      if (ends[0] === -Infinity) lc = false;
      if (ends[1] === Infinity) hc = false;
      if (ends[0] > ends[1] || (ends[0] === ends[1] && !(lc && hc))) throw new PErr("Аралықтың сол ұшы оң ұшынан үлкен болмауы керек.");
      out.push({ lo: ends[0], hi: ends[1], lc: lc, hc: hc });
    });
    return mergeIntervals(out);
  }
  function mergeIntervals(list) {
    var a = list.slice().sort(function (p, q) { return p.lo - q.lo || (q.lc ? 1 : 0) - (p.lc ? 1 : 0); }), out = [];
    a.forEach(function (iv) {
      var last = out[out.length - 1];
      if (last && (iv.lo < last.hi || (Math.abs(iv.lo - last.hi) < 1e-12 && (iv.lc || last.hc)))) {
        if (iv.hi > last.hi || (Math.abs(iv.hi - last.hi) < 1e-12 && iv.hc)) { last.hi = iv.hi; last.hc = iv.hc; }
      } else out.push({ lo: iv.lo, hi: iv.hi, lc: iv.lc, hc: iv.hc });
    });
    return out;
  }
  function sameIntervals(a, b) {
    if (a.length !== b.length) return false;
    return a.every(function (x, i) {
      var y = b[i];
      var same = function (p, q) { return p === q || Math.abs(p - q) <= 1e-9 * Math.max(1, Math.abs(q)); };
      return same(x.lo, y.lo) && same(x.hi, y.hi) && x.lc === y.lc && x.hc === y.hc;
    });
  }

  /* =====================================================================
   *  Параметрлік есептер
   * ===================================================================== */
  function genParams(spec, seed) {
    var tries, name, def, P, ok;
    var r = rng(seed);
    var defs = spec.params || {};
    for (tries = 0; tries < 400; tries++) {
      P = {}; ok = true;
      for (name in defs) {
        def = defs[name];
        var v;
        if (def.int) {
          v = def.int[0] + Math.floor(r() * (def.int[1] - def.int[0] + 1));
          if (def.nz && v === 0) v = (r() < 0.5 ? -1 : 1) * (1 + Math.floor(r() * Math.max(1, Math.max(Math.abs(def.int[0]), Math.abs(def.int[1])))));
          if (def.nz && v === 0) { ok = false; break; }
          if (def.int && (v < def.int[0] || v > def.int[1])) { ok = false; break; }
          if (def.not && def.not.indexOf(v) >= 0) { ok = false; break; }
        } else if (def.pick) {
          v = def.pick[Math.floor(r() * def.pick.length)];
        } else if (def.dec) {
          var dp = def.dec[2] == null ? 1 : def.dec[2], f = Math.pow(10, dp);
          v = Math.round((def.dec[0] + r() * (def.dec[1] - def.dec[0])) * f) / f;
          if (def.nz && v === 0) { ok = false; break; }
        } else if (def.calc) {
          v = evalNumber(def.calc, P);
        } else { throw new Error("Параметр анықтамасы жарамсыз: " + name); }
        P[name] = v;
      }
      if (!ok) continue;
      if (spec.require && spec.require.some(function (cond) { var f = compileSrc(cond, { vars: Object.keys(P), cmp: true, allowInf: true }); return !f(P); })) continue;
      return P;
    }
    throw new Error("Параметр шарттарын қанағаттандыратын мән табылмады (require тым қатаң).");
  }
  function fmtNum(v) {
    if (!isFinite(v)) return String(v);
    if (Math.abs(v - Math.round(v)) < 1e-9) return String(Math.round(v));
    return String(parseFloat(v.toPrecision(10)));
  }
  function toFraction(v, maxDen) {
    maxDen = maxDen || 1000;
    if (Math.abs(v - Math.round(v)) < 1e-9) return [Math.round(v), 1];
    var best = null, d;
    for (d = 2; d <= maxDen; d++) {
      var nm = Math.round(v * d);
      if (Math.abs(v - nm / d) < 1e-9) { best = [nm, d]; break; }
    }
    return best;
  }
  function fracTeX(v) {
    var fr = toFraction(v);
    if (!fr) return fmtNum(v);
    if (fr[1] === 1) return String(fr[0]);
    return (fr[0] < 0 ? "-" : "") + "\\frac{" + Math.abs(fr[0]) + "}{" + fr[1] + "}";
  }
  /* Үлгі: #{a}, #{+b}, #{p:b}, #{f:a/b}, #{expr} */
  function interpolate(tpl, P) {
    return String(tpl).replace(/#\{([^}]*)\}/g, function (_, body) {
      var mode = "", ex = body.trim(), m = /^(f|p):(.*)$/.exec(ex);
      if (m) { mode = m[1]; ex = m[2]; } else if (/^\+/.test(ex)) { mode = "+"; ex = ex.slice(1); }
      var v = evalNumber(ex, P);
      if (mode === "f") return fracTeX(v);
      if (mode === "+") return (v < 0 ? "-" : "+") + fmtNum(Math.abs(v));
      if (mode === "p") return v < 0 ? "(" + fmtNum(v) + ")" : fmtNum(v);
      return fmtNum(v);
    });
  }

  /* =====================================================================
   *  Жауапты тексеру (бір есеп элементі үшін, DOM-сыз)
   *  Қайтарады: { ok: bool, msg?: string, empty?: bool }
   * ===================================================================== */
  function checkNumeric(user, ans, tol) {
    var u;
    try { u = evalNumber(String(user).replace(/(\d),(\d)/g, "$1.$2")); } catch (e) { return { ok: false, msg: e.isParseError ? e.message : "Санды оқи алмадым." }; }
    if (!isFinite(u)) return { ok: false, msg: "Нәтиже сан болуы керек." };
    var a = typeof ans === "number" ? ans : evalNumber(ans);
    var t = tol == null ? 1e-6 : tol;
    return { ok: Math.abs(u - a) <= Math.max(t, 1e-9 * Math.abs(a)) };
  }
  function checkExpr(user, item, scope) {
    var vars = item.vars || (item.eq ? ["x", "y"] : ["x"]);
    var src = String(user);
    try {
      if (item.req) {
        var flat = normalizeInput(src).replace(/\s+/g, "");
        for (var i = 0; i < item.req.length; i++) if (!new RegExp(item.req[i]).test(flat)) return { ok: false, msg: item.reqMsg || "Өрнек сұралған түрде жазылмаған." };
      }
      if (item.forbid) {
        var flat2 = normalizeInput(src).replace(/\s+/g, "");
        for (var j = 0; j < item.forbid.length; j++) if (new RegExp(item.forbid[j]).test(flat2)) return { ok: false, msg: item.forbidMsg || "Жауапты қарапайым түрде жазыңыз." };
      }
      var ok = item.eq ? equivalentEq(src, item.a, { vars: vars, dom: item.dom }) : equivalent(src, item.a, { vars: vars, dom: item.dom, scope: scope });
      return { ok: ok };
    } catch (e) {
      if (e.isParseError) return { ok: false, msg: e.message };
      return { ok: false, msg: "Өрнекті оқи алмадым." };
    }
  }
  function checkMatrix(grid, item, scope) {
    var a = item.a, flat = Array.isArray(a[0]) ? a : a.map(function (x) { return [x]; });
    var tol = item.tol == null ? 1e-6 : item.tol;
    for (var r = 0; r < flat.length; r++) for (var c = 0; c < flat[r].length; c++) {
      var u = grid[r][c];
      if (u == null || String(u).trim() === "") return { ok: false, empty: true };
      var uv;
      try { uv = evalNumber(String(u).replace(/(\d),(\d)/g, "$1.$2")); } catch (e) { return { ok: false, msg: e.isParseError ? e.message : "Санды оқи алмадым." }; }
      var av = typeof flat[r][c] === "number" ? flat[r][c] : evalNumber(flat[r][c], scope);
      if (!(Math.abs(uv - av) <= Math.max(tol, 1e-9 * Math.abs(av)))) return { ok: false };
    }
    return { ok: true };
  }
  function answerText(item, scope) {
    switch (item.type) {
      case "num": {
        var v = typeof item.a === "number" ? item.a : evalNumber(item.a, scope);
        var fr = !item.dec && toFraction(v, 200);
        return item.dec || !fr || fr[1] === 1 ? fmtNum(v) : fr[0] + "/" + fr[1];
      }
      case "matrix": {
        var rows = Array.isArray(item.a[0]) ? item.a : item.a.map(function (x) { return [x]; });
        return rows.map(function (r) { return r.map(function (c) { return typeof c === "number" ? fmtNum(c) : fmtNum(evalNumber(c, scope)); }).join(", "); }).join(" ; ");
      }
      case "choice": return (Array.isArray(item.a) ? item.a : [item.a]).map(function (i) { return item.o[i]; }).join("; ");
      case "tf": return item.a ? "Ақиқат" : "Жалған";
      default: return String(item.a);
    }
  }

  /* =====================================================================
   *  Браузер бөлігі
   * ===================================================================== */
  var API = {
    version: 1, parse: parse, compile: compile, compileSrc: compileSrc, toTeX: toTeX, equivalent: equivalent, equivalentEq: equivalentEq,
    evalNumber: evalNumber, parseInterval: parseInterval, sameIntervals: sameIntervals, genParams: genParams, interpolate: interpolate,
    checkNumeric: checkNumeric, checkExpr: checkExpr, checkMatrix: checkMatrix, answerText: answerText, rng: rng, hash: hash, renderMath: renderMath,
    fmtNum: fmtNum, normalizeInput: normalizeInput, FUNCS: Object.keys(FUNC1).concat(Object.keys(ALIAS), Object.keys(FUNCN)), blocks: {}, ready: false
  };
  if (!HAS_DOM) { if (typeof module !== "undefined" && module.exports) module.exports = API; return; }
  window.CS50KZ_MATH = API;

  var pageKey = (location.pathname.match(/([\w-]+)\.html$/) || [, "page"])[1];
  var EXKEY = "cs50kz:math:ex", SEEDKEY = "cs50kz:math:seed";
  function exState(key) { var all = LS.get(EXKEY, {}); return (all && all[key]) || null; }
  function exSave(key, rec) { var all = LS.get(EXKEY, {}); if (!all || typeof all !== "object" || Array.isArray(all)) all = {}; all[key] = rec; LS.set(EXKEY, all); }

  /* ---------- Тексеру нәтижесі мен прогресс ---------- */
  function finish(ctx, got, total) {
    var ok = got === total && total > 0;
    var prev = exState(ctx.key) || {};
    var rec = { best: Math.max(prev.best || 0, got), total: total, ok: !!(ok || prev.ok), t: Date.now() };
    exSave(ctx.key, rec);
    ctx.result.className = "mx-result " + (ok ? "ok" : "bad");
    ctx.result.textContent = (ok ? "✓ Керемет! " : "Қайта көріңіз. ") + "Нәтиже: " + got + " / " + total + (ok ? "" : ". Қателерді түзетіп, қайта тексеріңіз.");
    if (ok) markDone(ctx.el, true, !prev.ok);
    return ok;
  }
  function markDone(el, on, first) {
    el.classList.toggle("is-done", !!on);
    var badge = el.querySelector(".mx-badge");
    if (on && !badge) {
      var hd = el.querySelector(".task-head") || el.firstElementChild;
      if (hd) hd.append(h("span", { class: "mx-badge", text: "✓ Орындалды" }));
    }
    if (on) {
      LS.set("check:" + location.pathname + ":" + el.dataset.id, [true]);
      if (first) {
        if (K().logDay) K().logDay();
        if (K().check) K().check();
        if (K().toast) K().toast("Есеп орындалды ✓");
      }
    }
    updateSummary();
  }
  function updateSummary() {
    var all = document.querySelectorAll(".math-ex"), box = document.querySelector(".mx-sum");
    if (!box) return;
    var done = document.querySelectorAll(".math-ex.is-done").length;
    box.textContent = "Есептер: " + done + " / " + all.length + " орындалды" + (done === all.length && all.length ? " ✓" : "");
  }

  /* ---------- Элемент виджеттері ---------- */
  var W = {};
  function field(label, attrs) {
    return h("input", Object.assign({ type: "text", class: "mx-input", autocomplete: "off", autocapitalize: "none", spellcheck: "false", "aria-label": label }, attrs || {}));
  }
  function previewBox() { return h("div", { class: "mx-preview", "aria-live": "polite" }); }
  function wirePreview(input, box, vars, eq) {
    var t;
    var upd = function () {
      var v = input.value.trim();
      box.className = "mx-preview";
      if (!v) { box.textContent = ""; return; }
      try {
        var tex;
        if (eq) { var ps = normalizeInput(v).split("="); if (ps.length !== 2) { box.textContent = ""; return; } tex = toTeX(parse(ps[0], { vars: vars })) + "=" + toTeX(parse(ps[1], { vars: vars })); }
        else tex = toTeX(parse(v, { vars: vars }));
        box.textContent = ""; box.append(h("span", { class: "mx-pv-lbl", text: "Сіз жаздыңыз: " }));
        var sp = h("span"); renderTeX(sp, tex, false); box.append(sp);
      } catch (e) { box.className = "mx-preview err"; box.textContent = e.isParseError ? e.message : ""; }
    };
    input.addEventListener("input", function () { clearTimeout(t); t = setTimeout(upd, 160); });
  }

  /* Әр виджет: { el, check() -> {ok,msg,empty}, reveal() -> html, reset() } */
  W.num = function (item, ctx) {
    var inp = field("Жауап (сан не өрнек)", { inputmode: "text", size: 14 }), u = item.unit ? h("span", { class: "mx-unit", text: " " + item.unit }) : null;
    var el = h("div", { class: "mx-in" }, inp, u, h("small", { class: "mx-note", text: item.round ? "Дөңгелектеңіз: " + item.round : "Бөлшекті 3/4 түрінде жаза аласыз." }));
    return {
      el: el, inp: inp,
      check: function () { var v = inp.value.trim(); if (!v) return { empty: true }; var r = checkNumeric(v, item.a, item.tol); inp.classList.toggle("ok", r.ok); inp.classList.toggle("bad", !r.ok); return r; },
      reveal: function () { return "<code>" + esc(answerText(item, ctx.scope)) + "</code>" + (item.unit ? " " + esc(item.unit) : ""); },
      reset: function () { inp.value = ""; inp.classList.remove("ok", "bad"); },
      fill: function () { inp.value = answerText(item, ctx.scope); }
    };
  };
  W.expr = function (item, ctx) {
    var vars = item.vars || (item.eq ? ["x", "y"] : ["x"]);
    var inp = field(item.eq ? "Теңдеу" : "Өрнек", { size: 24, placeholder: item.eq ? "мысалы: y = 2x + 1" : "мысалы: (x+1)^2" }), pv = previewBox();
    wirePreview(inp, pv, vars, !!item.eq);
    var el = h("div", { class: "mx-in wide" }, inp, pv, h("small", { class: "mx-note", text: "Көбейту: 2x не 2*x; дәреже: x^2; түбір: sqrt(x); бөлшек: (x+1)/(x-1); π: pi." }));
    return {
      el: el, inp: inp,
      check: function () {
        var v = inp.value.trim(); if (!v) return { empty: true };
        var r = checkExpr(v, item, ctx.scope); inp.classList.toggle("ok", r.ok); inp.classList.toggle("bad", !r.ok); return r;
      },
      reveal: function () { return "<code>" + esc(item.ad || item.a) + "</code>"; },
      reset: function () { inp.value = ""; pv.textContent = ""; inp.classList.remove("ok", "bad"); },
      fill: function () { inp.value = item.a; inp.dispatchEvent(new Event("input")); }
    };
  };
  W.interval = function (item, ctx) {
    var inp = field("Аралық", { size: 26, placeholder: "мысалы: (-oo; 3] U [5; oo)" });
    var el = h("div", { class: "mx-in wide" }, inp, h("small", { class: "mx-note", text: "Шексіздік: oo не ∞; бірігу: U не ∪; ұштарды «;» не «,» бөледі. R - барлық нақты сандар." }));
    var ans = null;
    try { ans = parseInterval(ctx.scope ? interpolate(item.a, ctx.scope) : item.a); } catch (e) { ans = null; }
    return {
      el: el, inp: inp,
      check: function () {
        var v = inp.value.trim(); if (!v) return { empty: true };
        var r;
        try { r = { ok: !!ans && sameIntervals(parseInterval(v), ans) }; } catch (e) { r = { ok: false, msg: e.isParseError ? e.message : "Аралықты оқи алмадым." }; }
        inp.classList.toggle("ok", r.ok); inp.classList.toggle("bad", !r.ok); return r;
      },
      reveal: function () { return "<code>" + esc(ctx.scope ? interpolate(item.ad || item.a, ctx.scope) : (item.ad || item.a)) + "</code>"; },
      reset: function () { inp.value = ""; inp.classList.remove("ok", "bad"); },
      fill: function () { inp.value = ctx.scope ? interpolate(item.a, ctx.scope) : item.a; }
    };
  };
  W.choice = function (item, ctx) {
    var name = "mx" + (++UID), multi = Array.isArray(item.a), order = item.o.map(function (_, i) { return i; });
    if (item.shuffle) order = shuffle(order, rng(hash(ctx.key + item.q)));
    var opts = order.map(function (k) {
      return h("label", { class: "mx-opt" }, h("input", { type: multi ? "checkbox" : "radio", name: name, value: String(k), "aria-label": plainText(item.o[k]) }), h("span", { html: rich(item.o[k]) }));
    });
    var el = h("div", { class: "mx-opts", role: multi ? "group" : "radiogroup" }, opts);
    if (multi) el.prepend(h("small", { class: "mx-note", text: "Бірнеше жауап дұрыс болуы мүмкін." }));
    var good = multi ? item.a : [item.a];
    return {
      el: el,
      check: function () {
        var sel = []; el.querySelectorAll("input:checked").forEach(function (i) { sel.push(+i.value); });
        if (!sel.length) return { empty: true };
        var ok = sel.length === good.length && good.every(function (g) { return sel.indexOf(g) >= 0; });
        opts.forEach(function (lab, idx) {
          var k = order[idx], chosen = sel.indexOf(k) >= 0, isGood = good.indexOf(k) >= 0;
          cls(lab, "correct", isGood && (ok || chosen)); cls(lab, "wrong", chosen && !isGood);
        });
        return { ok: ok };
      },
      reveal: function () { return good.map(function (g) { return rich(item.o[g]); }).join("; "); },
      reset: function () { el.querySelectorAll("input").forEach(function (i) { i.checked = false; }); opts.forEach(function (l) { l.classList.remove("correct", "wrong"); }); },
      fill: function () { el.querySelectorAll("input").forEach(function (i) { i.checked = good.indexOf(+i.value) >= 0; }); }
    };
  };
  W.tf = function (item) {
    var name = "mx" + (++UID);
    var mk = function (val, text) { return h("label", { class: "mx-opt" }, h("input", { type: "radio", name: name, value: val }), h("span", { text: text })); };
    var yes = mk("1", "Ақиқат"), no = mk("0", "Жалған"), el = h("div", { class: "mx-opts tf", role: "radiogroup" }, yes, no);
    return {
      el: el,
      check: function () {
        var s = el.querySelector("input:checked"); if (!s) return { empty: true };
        var ok = (s.value === "1") === !!item.a;
        cls(yes, "correct", item.a && (ok || s.value === "1")); cls(no, "correct", !item.a && (ok || s.value === "0"));
        cls(yes, "wrong", s.value === "1" && !item.a); cls(no, "wrong", s.value === "0" && !!item.a);
        return { ok: ok };
      },
      reveal: function () { return item.a ? "Ақиқат" : "Жалған"; },
      reset: function () { el.querySelectorAll("input").forEach(function (i) { i.checked = false; }); yes.classList.remove("correct", "wrong"); no.classList.remove("correct", "wrong"); },
      fill: function () { el.querySelector('input[value="' + (item.a ? 1 : 0) + '"]').checked = true; }
    };
  };
  W.matrix = function (item, ctx) {
    var a = item.a, two = Array.isArray(a[0]), rows = two ? a.length : (item.orient === "row" ? 1 : a.length), cols = two ? a[0].length : (item.orient === "row" ? a.length : 1);
    var norm = two ? a : (item.orient === "row" ? [a] : a.map(function (x) { return [x]; }));
    var item2 = Object.assign({}, item, { a: norm });
    var cells = [], grid = h("div", { class: "mx-matrix", style: "--cols:" + cols, role: "group", "aria-label": item.label || "Матрица" });
    for (var r = 0; r < rows; r++) { cells.push([]); for (var c = 0; c < cols; c++) { var inp = field("Элемент " + (r + 1) + "," + (c + 1), { size: 5, inputmode: "text" }); inp.classList.add("mx-cell"); cells[r].push(inp); grid.append(inp); } }
    var wrap = h("div", { class: "mx-in" }, item.name ? h("span", { class: "mx-mname", html: rich(item.name) }) : null, h("div", { class: "mx-mbrk" }, grid));
    return {
      el: wrap,
      check: function () {
        var g = cells.map(function (row) { return row.map(function (i) { return i.value; }); });
        var r = checkMatrix(g, item2, ctx.scope);
        if (r.empty) return r;
        cells.forEach(function (row, ri) { row.forEach(function (i, ci) {
          var one = checkMatrix([[g[ri][ci]]], { a: [[norm[ri][ci]]], tol: item.tol }, ctx.scope); i.classList.toggle("ok", one.ok); i.classList.toggle("bad", !one.ok);
        }); });
        return r;
      },
      reveal: function () { return "<code>" + esc(answerText(item2, ctx.scope)) + "</code>"; },
      reset: function () { cells.forEach(function (row) { row.forEach(function (i) { i.value = ""; i.classList.remove("ok", "bad"); }); }); },
      fill: function () { cells.forEach(function (row, ri) { row.forEach(function (i, ci) { var v = norm[ri][ci]; i.value = typeof v === "number" ? fmtNum(v) : fmtNum(evalNumber(v, ctx.scope)); }); }); }
    };
  };
  /* <option> ішінде KaTeX жұмыс істемейді: TeX-ті оқылатын Unicode мәтінге айналдырамыз ($\frac{a}{b}$ → a/b, \cup → ∪ ...) */
  var TEX_SYM = { cup: "∪", cap: "∩", setminus: "∖", in: "∈", notin: "∉", subset: "⊂", subseteq: "⊆", emptyset: "∅", varnothing: "∅", infty: "∞", pi: "π", alpha: "α", beta: "β",
    gamma: "γ", delta: "δ", varepsilon: "ε", epsilon: "ε", lambda: "λ", mu: "μ", sigma: "σ", theta: "θ", varphi: "φ", phi: "φ", omega: "ω", Omega: "Ω", Delta: "Δ", Sigma: "Σ",
    le: "≤", leq: "≤", ge: "≥", geq: "≥", ne: "≠", neq: "≠", approx: "≈", equiv: "≡", cdot: "·", times: "×", pm: "±", to: "→", Rightarrow: "⇒", iff: "⇔", infty_: "∞",
    sum: "Σ", prod: "Π", int: "∫", partial: "∂", nabla: "∇", circ: "∘", neg: "¬", land: "∧", lor: "∨", forall: "∀", exists: "∃", mid: "|", ldots: "…", dots: "…", cdots: "⋯",
    sqrt: "√", lfloor: "⌊", rfloor: "⌋", lceil: "⌈", rceil: "⌉", langle: "⟨", rangle: "⟩", oplus: "⊕", mathbb: "", quad: " ", qquad: " " };
  var SUP = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "n": "ⁿ", "-": "⁻", "+": "⁺", "k": "ᵏ", "T": "ᵀ" };
  var SUB = { "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉", "n": "ₙ", "k": "ₖ", "i": "ᵢ", "j": "ⱼ" };
  function texPlain(src) {
    var s = String(src);
    if (s.indexOf("$") < 0 && s.indexOf("\\") < 0) return s;
    var wrap = function (a) { return /[+\-−\s·]/.test(a) ? "(" + a + ")" : a; };
    var supsub = function (t) {
      return t.replace(/\^\{([^{}]*)\}/g, function (m, a) { return /^[0-9n+\-kT]+$/.test(a) ? a.split("").map(function (c) { return SUP[c]; }).join("") : "^(" + a + ")"; })
        .replace(/\^([0-9nkT])/g, function (m, c) { return SUP[c]; })
        .replace(/_\{([^{}]*)\}/g, function (m, a) { return /^[0-9nkij]+$/.test(a) ? a.split("").map(function (c) { return SUB[c]; }).join("") : "_(" + a + ")"; })
        .replace(/_([0-9nkij])/g, function (m, c) { return SUB[c]; });
    };
    s = s.replace(/\\\{/g, "\u0001").replace(/\\\}/g, "\u0002").replace(/\$/g, "").replace(/\\(?:left|right|displaystyle|textstyle|,|;|!|:)/g, "").replace(/\\(?:text|mathrm|mathbf|operatorname)\{([^{}]*)\}/g, "$1");
    s = s.replace(/\\mathbb\{?([A-Z])\}?/g, function (m, c) { return { R: "ℝ", N: "ℕ", Z: "ℤ", Q: "ℚ", C: "ℂ" }[c] || c; });
    s = s.replace(/\\(?:bar|overline)\s*([A-Za-z])/g, " $1̅");
    s = s.replace(/\\([A-Za-z]+)/g, function (m, w) { return Object.prototype.hasOwnProperty.call(TEX_SYM, w) ? TEX_SYM[w] + " " : (/^(frac|dfrac|tfrac|binom|sqrt|bar|overline|vec|hat)$/.test(w) ? m : w + " "); });
    for (var g = 0; g < 5; g++) {
      s = supsub(s);
      s = s.replace(/\\[dt]?frac\s*\{([^{}]*)\}\{([^{}]*)\}/g, function (m, a, b) { return wrap(a.trim()) + "/" + wrap(b.trim()); })
        .replace(/\\binom\s*\{([^{}]*)\}\{([^{}]*)\}/g, "C($1,$2)").replace(/√ ?\{([^{}]*)\}/g, "√($1)").replace(/\\sqrt\s*\{([^{}]*)\}/g, "√($1)")
        .replace(/\\(?:bar|overline)\s*\{([^{}]*)\}/g, "$1̅").replace(/\\(?:vec|hat)\s*\{([^{}]*)\}/g, "$1");
    }
    return s.replace(/[{}]/g, "").replace(/\u0001/g, "{").replace(/\u0002/g, "}").replace(/\s+/g, " ").replace(/ ([)\],.;:!?²³⁰¹⁴-⁹ⁿ₀-₉/])/g, "$1").replace(/([(\[/]) /g, "$1").trim();
  }
  W.match = function (item, ctx) {
    var pairs = item.pairs, rights = [];
    pairs.forEach(function (p) { if (rights.indexOf(p[1]) < 0) rights.push(p[1]); });
    rights = shuffle(rights, rng(hash(ctx.key + pairs.length)));
    var rows = pairs.map(function (p, i) {
      var sel = h("select", { class: "mx-sel", "aria-label": "Сәйкестік " + (i + 1) }, h("option", { value: "", text: "- таңдаңыз -" }),
        rights.map(function (r) { return h("option", { value: r, text: texPlain(r) }); }));
      var left = h("span", { class: "mx-left", html: rich(p[0]) });
      return { sel: sel, row: h("li", null, left, h("span", { class: "mx-arrow", "aria-hidden": "true", text: "→" }), sel), ans: p[1] };
    });
    var el = h("ul", { class: "mx-match" }, rows.map(function (r) { return r.row; }));
    return {
      el: el,
      check: function () {
        var empty = rows.every(function (r) { return !r.sel.value; });
        if (empty) return { empty: true };
        var ok = true;
        rows.forEach(function (r) { var good = r.sel.value === r.ans; if (!good) ok = false; r.sel.classList.toggle("ok", good); r.sel.classList.toggle("bad", !good); });
        return { ok: ok };
      },
      reveal: function () { return "<ul>" + pairs.map(function (p) { return "<li>" + rich(p[0]) + " → " + rich(p[1]) + "</li>"; }).join("") + "</ul>"; },
      reset: function () { rows.forEach(function (r) { r.sel.value = ""; r.sel.classList.remove("ok", "bad"); }); },
      fill: function () { rows.forEach(function (r) { r.sel.value = r.ans; }); }
    };
  };
  W.order = function (item, ctx) {
    var steps = item.steps, n = steps.length, idx = steps.map(function (_, i) { return i; });
    var rnd = rng(hash(ctx.key + (item.q || "")));
    var cur = shuffle(idx, rnd), tries = 0;
    while (cur.every(function (v, i) { return v === i; }) && tries++ < 10) cur = shuffle(idx, rnd);
    var list = h("ol", { class: "mx-order" });
    function paint() {
      list.textContent = "";
      cur.forEach(function (k, pos) {
        var li = h("li", { class: "mx-ostep", "data-k": k },
          h("span", { class: "mx-otxt", html: rich(steps[k]) }),
          h("span", { class: "mx-octl" },
            h("button", { type: "button", class: "mx-mv", "aria-label": "Жоғары жылжыту", disabled: pos === 0, text: "↑", onclick: function () { move(pos, -1); } }),
            h("button", { type: "button", class: "mx-mv", "aria-label": "Төмен жылжыту", disabled: pos === n - 1, text: "↓", onclick: function () { move(pos, 1); } })));
        list.append(li);
      });
      renderMath(list);
    }
    function move(pos, d) { var t = cur[pos]; cur[pos] = cur[pos + d]; cur[pos + d] = t; paint(); var b = list.children[pos + d] && list.children[pos + d].querySelector(d < 0 ? ".mx-mv" : ".mx-mv:last-child"); if (b && !b.disabled) b.focus(); }
    paint();
    var touched = false;
    list.addEventListener("click", function () { touched = true; });
    return {
      el: list,
      check: function () {
        var ok = cur.every(function (v, i) { return v === i; });
        Array.prototype.forEach.call(list.children, function (li, pos) { li.classList.toggle("ok", cur[pos] === pos); li.classList.toggle("bad", cur[pos] !== pos); });
        return { ok: ok, empty: false };
      },
      reveal: function () { return "<ol>" + steps.map(function (s) { return "<li>" + rich(s) + "</li>"; }).join("") + "</ol>"; },
      reset: function () { cur = shuffle(idx, rnd); paint(); },
      fill: function () { cur = idx.slice(); paint(); }
    };
  };
  W.reveal = function (item) { /* «қадамдық шешім»: тек оқу, тексеру жоқ */
    var el = h("div", { class: "mx-reveal-mark" });
    return { el: el, noCheck: true, check: function () { return { ok: true }; }, reveal: function () { return rich(item.ans || ""); }, reset: function () {}, fill: function () {} };
  };

  /* ---------- Қадамдық шешім: hint -> 1-қадам -> ... -> жауап ---------- */
  function solUI(item, ctx, widget) {
    var sol = item.sol || {}, hint = item.hint || sol.hint, steps = sol.steps || item.steps || [];
    if (item.type === "order") steps = [];
    var ans = sol.ans || (item.type === "reveal" ? item.ans : null);
    var seq = [];
    if (hint) seq.push({ k: "hint", html: rich(ctx.fmt(hint)) });
    steps.forEach(function (s, i) { seq.push({ k: "step", n: i + 1, html: rich(ctx.fmt(s)) }); });
    if (ans) seq.push({ k: "ans", html: rich(ctx.fmt(ans)) });
    if (!seq.length) return null;
    var shown = 0, box = h("ol", { class: "mx-sol", "aria-live": "polite", hidden: true });
    var btn = h("button", { type: "button", class: "btn secondary mx-solbtn" });
    var label = function () {
      if (shown >= seq.length) return "Шешім толық ашылды";
      var nxt = seq[shown];
      return nxt.k === "hint" ? "Кеңес" : nxt.k === "step" ? "Келесі қадам (" + nxt.n + "/" + steps.length + ")" : "Жауабын көрсету";
    };
    var upd = function () { btn.textContent = label(); btn.disabled = shown >= seq.length; };
    upd();
    btn.addEventListener("click", function () {
      if (shown >= seq.length) return;
      var s = seq[shown++];
      box.hidden = false;
      var li = h("li", { class: "mx-solstep " + s.k },
        h("b", { class: "mx-solk", text: s.k === "hint" ? "Кеңес: " : s.k === "step" ? s.n + "-қадам: " : "Жауабы: " }), h("span", { html: s.html }));
      box.append(li);
      renderMath(li);
      upd();
      ctx.helped = true;
      if (item.type === "reveal" && shown >= seq.length) ctx.onRevealDone && ctx.onRevealDone();
    });
    return { btn: btn, box: box, reset: function () { shown = 0; box.textContent = ""; box.hidden = true; upd(); } };
  }

  /* ---------- Блок: бір .math-ex ---------- */
  /* Misconception Engine (ao-miscon.js): қате жауап белгілі қате түсінікке (мыс. 1/2 + 1/3 = 2/5) сәйкес келсе, жауаптың
     астына себебін түсіндіретін, растайтын сұрақ қоятын және қайталау сабағын көрсететін карточка шығады.
     Модуль бірінші қате жауапта ғана жүктеледі. */
  var MC_SRC = (function () { var s = document.currentScript; return s && s.src ? s.src.replace(/math-course\.js(\?.*)?$/, "ao-miscon.js") : ""; })();
  var mcWait = null;
  function withMiscon(cb) {
    if (window.AO17Miscon) return cb(window.AO17Miscon);
    if (!MC_SRC) return;
    if (!mcWait) {
      mcWait = [];
      var sc = document.createElement("script");
      sc.src = MC_SRC; sc.async = true;
      sc.onload = function () { var q = mcWait; mcWait = []; q.forEach(function (f) { try { f(window.AO17Miscon); } catch (e) { /* карточкасыз жалғасады */ } }); };
      document.head.appendChild(sc);
    }
    mcWait.push(cb);
  }
  function miscon(fb, it, r, wd, bctx) {
    if (r.ok || r.empty) { if (window.AO17Miscon) window.AO17Miscon.clear(fb); return; }
    var t = it.type, user, correct, sel;
    if ((t === "num" || t === "expr") && wd.inp && !it.eq) { user = wd.inp.value.trim(); correct = it.a; }
    else if (t === "tf") { sel = wd.el.querySelector("input:checked"); if (!sel) return; user = sel.value; correct = !!it.a; }
    else if (t === "choice" && !Array.isArray(it.a)) { sel = wd.el.querySelector("input:checked"); if (!sel) return; user = it.o[+sel.value]; correct = it.o[it.a]; }
    else return;
    var q = it.q ? bctx.fmt(it.q) : "";
    var input = { M: API, type: t, q: q, user: user, correct: correct, vars: it.vars, dom: it.dom, scope: bctx.scope, mis: it.mis };
    withMiscon(function (MC) {
      if (!MC || (wd.inp && wd.inp.value.trim() !== user && t !== "tf" && t !== "choice")) return;
      var d = MC.diagnoseMath(input);
      if (d) MC.mount(fb, d, { item: plainText(q) }); else MC.clear(fb);
    });
  }

  function buildItem(item, bctx, idx) {
    var type = item.type || bctx.type;
    var ctx = { key: bctx.key + ":" + idx, scope: bctx.scope, fmt: bctx.fmt };
    var it = Object.assign({}, item, { type: type });
    if (!W[type]) throw new Error("Белгісіз есеп түрі: " + type);
    var wd = W[type](it, ctx);
    var fb = h("div", { class: "mx-fb", "aria-live": "polite", hidden: true });
    var ex = h("div", { class: "mx-expl", hidden: true });
    var prompt = it.q ? h("div", { class: "mx-q", html: rich(bctx.fmt(it.q)) }) : null;
    var sol = solUI(it, ctx, wd);
    var tools = h("div", { class: "mx-tools" }, sol ? sol.btn : null);
    var li = h("div", { class: "mx-item" }, prompt, wd.el, fb, ex, tools, sol ? sol.box : null);
    return {
      el: li, wd: wd, item: it, sol: sol, fb: fb, ex: ex, ctx: ctx,
      check: function () {
        var r = wd.check();
        if (r.empty) { fb.hidden = false; fb.textContent = "Жауабын жазыңыз не таңдаңыз."; fb.className = "mx-fb warn"; cls(li, "bad", true); cls(li, "ok", false); return { ok: false, empty: true }; }
        cls(li, "ok", r.ok); cls(li, "bad", !r.ok);
        fb.hidden = false; fb.className = "mx-fb " + (r.ok ? "ok" : "bad");
        fb.textContent = r.ok ? "✓ Дұрыс" : (r.msg ? "✗ " + r.msg : "✗ Қате");
        var e = it.e ? bctx.fmt(it.e) : "";
        ex.hidden = !e || (!r.ok && !it.eAlways);
        ex.innerHTML = e && (r.ok || it.eAlways) ? rich(e) : "";
        renderMath(li);
        try { miscon(fb, it, r, wd, bctx); } catch (err) { /* диагнозсыз жалғасады */ }
        return r;
      },
      showAnswer: function () {
        var html = wd.reveal ? wd.reveal() : "";
        fb.hidden = false; fb.className = "mx-fb info"; fb.innerHTML = "<b>Жауабы:</b> " + html;
        if (it.e) { ex.hidden = false; ex.innerHTML = rich(bctx.fmt(it.e)); }
        renderMath(li);
      },
      reset: function () { wd.reset(); fb.hidden = true; ex.hidden = true; cls(li, "ok", false); cls(li, "bad", false); if (sol) sol.reset(); if (window.AO17Miscon) window.AO17Miscon.clear(fb); }
    };
  }

  function buildBlock(el) {
    var node = el.querySelector("script.math-ex-data");
    if (!node) return;
    var data;
    try { data = JSON.parse(node.textContent); } catch (e) { el.append(h("p", { class: "mx-err", text: "Есеп дерегі оқылмады (JSON қатесі)." })); return; }
    var type = el.dataset.type, id = el.dataset.id;
    var key = pageKey + ":" + id;
    var body = h("div", { class: "mx-body" });
    var result = h("p", { class: "mx-result", "aria-live": "polite", role: "status" });
    var ctx = { el: el, key: key, result: result, type: type };
    var items = [], fmt = function (s) { return s; };
    var api = { id: id, el: el, key: key, type: type, items: items };
    API.blocks[id] = api;

    function normalizeItems() {
      if (type === "match") return [{ q: data.q, pairs: data.pairs, sol: data.sol, hint: data.hint, e: data.e }];
      if (type === "reveal") return [data];
      return data.items || [];
    }

    function mountAll(scope, list) {
      body.textContent = "";
      items.length = 0;
      var bctx = { key: key, type: type, scope: scope || null, fmt: fmt };
      list.forEach(function (it, i) { var b = buildItem(it, bctx, i); items.push(b); body.append(b.el); });
      if (items.length > 1 || type === "param") items.forEach(function (b, i) { if (items.length > 1) b.el.insertBefore(h("span", { class: "mx-num", text: (i + 1) + ")" }), b.el.firstChild); });
      renderMath(body);
    }

    if (type === "param") {
      var spec = data.spec || data;
      var seeds = LS.get(SEEDKEY, {}); if (!seeds || typeof seeds !== "object" || Array.isArray(seeds)) seeds = {};
      var seed = seeds[key] || Math.floor(Math.random() * 2147483646) + 1;
      var P = null;
      var newVariant = function (s) {
        seed = s || Math.floor(Math.random() * 2147483646) + 1;
        seeds[key] = seed; LS.set(SEEDKEY, seeds);
        P = genParams(spec, seed);
        api.params = P; api.seed = seed;
        fmt = function (t) { return interpolate(t, P); };
        var itemType = spec.type || "num";
        var it = Object.assign({}, spec, { type: itemType, q: spec.q });
        if (itemType === "expr" || itemType === "num" || itemType === "matrix") { /* a: параметрлермен есептеледі */ }
        if (itemType === "num") it.a = evalNumber(spec.a, P);
        if (itemType === "matrix") it.a = (Array.isArray(spec.a[0]) ? spec.a : spec.a.map(function (x) { return [x]; })).map(function (r) { return r.map(function (c) { return typeof c === "number" ? c : evalNumber(c, P); }); });
        if (itemType === "expr") {
          // параметрлер тұрақты ретінде кіреді: a = "a*x+b" -> сандық мәнмен ауыстырылған мәтін
          it.a = Object.keys(P).reduce(function (s, k) { return s.replace(new RegExp("\\b" + k + "\\b", "g"), "(" + fmtNum(P[k]) + ")"); }, spec.a);
          it.ad = it.a;
        }
        if (itemType === "choice" && spec.o) it.o = spec.o.map(fmt);
        mountAll(P, [it]);
        result.textContent = ""; result.className = "mx-result";
        el.classList.remove("is-done");
        var bd = el.querySelector(".mx-badge"); if (bd) bd.remove();
      };
      try { newVariant(seeds[key]); } catch (e) { el.append(h("p", { class: "mx-err", text: "Параметрлік есепті құру мүмкін болмады: " + e.message })); return; }
      var btnNew = h("button", { type: "button", class: "btn secondary mx-new", text: "Жаңа нұсқа", onclick: function () { newVariant(); } });
      api.newVariant = newVariant; api.getAnswerText = function () { var it = items[0].item; return it.type === "interval" ? interpolate(it.a, P) : answerText(it, P); };
      api.fillCorrect = function () { items.forEach(function (b) { b.wd.fill && b.wd.fill(); }); };
      var ctrl = h("div", { class: "mx-ctrl" },
        h("button", { type: "button", class: "btn mx-check", text: "Тексеру", onclick: function () { var r = items[0].check(); if (r.empty) { result.textContent = ""; return; } finish(ctx, r.ok ? 1 : 0, 1); } }),
        btnNew,
        h("button", { type: "button", class: "btn secondary mx-show", text: "Жауабын көрсету", onclick: function () { items[0].showAnswer(); } }));
      el.append(body, ctrl, result);
    } else {
      mountAll(null, normalizeItems());
      api.fillCorrect = function () { items.forEach(function (b) { b.wd.fill && b.wd.fill(); }); };
      var isReveal = type === "reveal";
      if (isReveal) {
        items[0].ctx.onRevealDone = function () { var prev = exState(key) || {}; exSave(key, { best: 1, total: 1, ok: true, t: Date.now() }); markDone(el, true, !prev.ok); result.className = "mx-result ok"; result.textContent = "✓ Шешім толық қаралды."; };
        el.append(body, result);
      } else {
        var c = h("div", { class: "mx-ctrl" },
          h("button", { type: "button", class: "btn mx-check", text: "Тексеру", onclick: function () {
            var got = 0, empty = 0;
            items.forEach(function (b) { var r = b.check(); if (r.ok) got++; if (r.empty) empty++; });
            if (empty === items.length) { result.className = "mx-result bad"; result.textContent = "Алдымен жауап жазыңыз."; return; }
            finish(ctx, got, items.length);
          } }),
          h("button", { type: "button", class: "btn secondary mx-show", text: "Жауаптарды көрсету", onclick: function () { items.forEach(function (b) { b.showAnswer(); }); } }),
          h("button", { type: "button", class: "btn secondary mx-reset", text: "Қайта бастау", onclick: function () { items.forEach(function (b) { b.reset(); }); result.textContent = ""; result.className = "mx-result"; } }));
        el.append(body, c, result);
      }
    }
    /* Бұрын орындалған болса */
    var st = exState(key);
    if (st && st.ok) { el.classList.add("is-done"); var hd = el.querySelector(".task-head"); if (hd && !hd.querySelector(".mx-badge")) hd.append(h("span", { class: "mx-badge", text: "✓ Орындалды" })); }
  }

  function initExercises() {
    var blocks = document.querySelectorAll(".math-ex");
    if (!blocks.length) return;
    blocks.forEach(function (el) { try { buildBlock(el); } catch (e) { if (window.console) console.warn("math-ex:", e); el.append(h("p", { class: "mx-err", text: "Есеп көрсетілмеді: " + e.message })); } });
    var first = blocks[0], sum = document.querySelector(".mx-sum");
    if (!sum && first && first.parentNode) { sum = h("p", { class: "mx-sum", "aria-live": "polite" }); first.parentNode.insertBefore(sum, first); }
    updateSummary();
  }

  /* ---------- Қорытып шығару блоктары ---------- */
  function initDerive() {
    var ds = document.querySelectorAll("details.math-derive");
    if (!ds.length) return;
    var anchor = document.querySelector(".mx-derive-tools");
    if (!anchor) { anchor = h("div", { class: "mx-derive-tools" }); ds[0].parentNode.insertBefore(anchor, ds[0]); }
    var all = h("button", { type: "button", class: "btn secondary", text: "Барлық қорытуды жасыру", onclick: function () {
      var open = all.dataset.open !== "0";
      ds.forEach(function (d) { d.open = !open; });
      all.dataset.open = open ? "0" : "1";
      all.textContent = open ? "Барлық қорытуды ашу" : "Барлық қорытуды жасыру";
    } });
    all.dataset.open = "1";
    anchor.append(all);
    var anyClosed = Array.prototype.some.call(ds, function (d) { return !d.open; });
    if (anyClosed) { all.dataset.open = "0"; all.textContent = "Барлық қорытуды ашу"; }
    /* бет басып шығарылғанда барлығы ашық */
    window.addEventListener("beforeprint", function () { ds.forEach(function (d) { d.open = true; }); });
  }

  /* =====================================================================
   *  Ортақ беттер: [data-math-app]
   * ===================================================================== */
  var PLAN = function () { return window.CS50KZ_MATH_PLAN || null; };
  var DATA_LOADED = {};
  /* main.js ортақ жүктегішін DOMContentLoaded кезінде жариялайды, ал бұл файл (defer) одан сәл бұрын іске қосылады: соны күтеміз */
  function shared() {
    return new Promise(function (ok) {
      var done = function () { ok(K().loadScript || null); };
      if (K().loadScript || document.readyState === "complete") return done();
      document.addEventListener("DOMContentLoaded", done); window.addEventListener("load", done);
    });
  }
  function loadData(kind, slug) { /* kind: formulas | terms | problems | exam */
    var k = kind + ":" + slug;
    if (DATA_LOADED[k]) return DATA_LOADED[k];
    var rel = "assets/data/math-" + kind + "-" + slug + ".js";
    /* жарияланған сайтта бұл файлдар жабық: ортақ жүктегіш (main.js) оларды кірген аккаунттың рұқсатымен алады */
    DATA_LOADED[k] = shared().then(function (load) {
      if (load) return load(rel).then(function () { return true; }, function () { return false; });
      return new Promise(function (resolve) {
        var s = document.createElement("script");
        s.src = ROOT() + rel;
        s.onload = function () { resolve(true); };
        s.onerror = function () { resolve(false); };
        document.head.appendChild(s);
      });
    }).then(function (ok) { if (!ok) delete DATA_LOADED[k]; return ok; });   /* желі үзілсе, келесі сұрауда қайта жүктеледі */
    return DATA_LOADED[k];
  }
  var _root = null;
  function ROOT() {
    if (_root) return _root;
    var el = document.querySelector('script[src*="math-course.js"]');
    _root = el ? new URL("../../", el.src).href : "/";
    return _root;
  }
  var GLOBAL = { formulas: "CS50KZ_MATH_FORMULAS", terms: "CS50KZ_MATH_TERMS", problems: "CS50KZ_MATH_PROBLEMS", exam: "CS50KZ_MATH_EXAM" };
  function dataOf(kind, slug) { var g = window[GLOBAL[kind]]; return g && Array.isArray(g[slug]) ? g[slug] : []; }
  function lessonHref(plan, subjNo, lesson) {
    var s = plan.subjects[subjNo - 1];
    return ROOT() + "math/lectures/week-" + (s.start + lesson - 1) + ".html";
  }
  function emptyState(msg) { return h("div", { class: "mx-empty", role: "status" }, h("p", { text: msg || "Бұл бөлімнің мазмұны жақында қосылады." })); }

  function subjOptions(plan, withAll) {
    var opts = withAll ? [h("option", { value: "all", text: "Барлық пәндер" })] : [];
    plan.subjects.forEach(function (s) { opts.push(h("option", { value: s.slug, text: s.no + ". " + s.en })); });
    return opts;
  }
  function loadSubjects(kind, plan, which) {
    var list = which === "all" ? plan.subjects.map(function (s) { return s.slug; }) : [which];
    return Promise.all(list.map(function (sl) { return loadData(kind, sl); })).then(function () { return list; });
  }

  /* --- Формулалар анықтамалығы --- */
  function appFormulas(box, plan) {
    var sel = h("select", { class: "mx-sel", "aria-label": "Пән" }, subjOptions(plan, true));
    var q = h("input", { type: "search", class: "mx-search", placeholder: "Формуланы іздеу: квадрат, туынды, Байес...", "aria-label": "Формуланы іздеу", autocomplete: "off" });
    var out = h("div", { class: "mx-flist", "aria-live": "polite" }), info = h("p", { class: "mx-count" });
    box.append(h("div", { class: "mx-filters" }, h("label", null, "Пән ", sel), q, info), out);
    var hash0 = decodeURIComponent((location.hash || "").slice(1));
    if (hash0 && plan.subjects.some(function (s) { return s.slug === hash0; })) sel.value = hash0;
    var run = function () {
      loadSubjects("formulas", plan, sel.value).then(function (list) {
        var needle = q.value.trim().toLowerCase(), n = 0;
        out.textContent = "";
        list.forEach(function (sl) {
          var s = plan.subjects.filter(function (x) { return x.slug === sl; })[0];
          var rows = dataOf("formulas", sl).filter(function (f) { return !needle || (f.name + " " + (f.tags || []).join(" ") + " " + (f.note || "") + " " + (f.cond || "")).toLowerCase().indexOf(needle) >= 0 || (f.tex || "").toLowerCase().indexOf(needle) >= 0; });
          if (!rows.length) return;
          var sec = h("section", { class: "mx-fsec", id: "fs-" + sl }, h("h2", { class: "mx-fh", id: "f-" + sl, text: s.no + ". " + s.en }));
          rows.forEach(function (f) {
            n++;
            sec.append(h("article", { class: "mx-fitem", id: f.id }, h("h3", { text: f.name }), h("div", { class: "mx-ftex", html: esc("$$" + f.tex + "$$") }),
              f.cond ? h("p", { class: "mx-fcond", html: "Шарты: " + esc("$" + f.cond + "$") }) : null, f.note ? h("p", { class: "mx-fnote", html: rich(f.note) }) : null,
              f.lesson ? h("a", { class: "mx-flink", href: lessonHref(plan, s.no, f.lesson) + (f.anchor ? "#" + f.anchor : ""), text: "Сабақ: " + s.no + "." + f.lesson + " →" }) : null));
          });
          out.append(sec);
        });
        info.textContent = n ? "Табылған формула: " + n : "";
        if (!n) out.append(emptyState(needle ? "Ештеңе табылмады. Басқа сөзбен іздеп көріңіз." : "Бұл пәннің формулалары жақында қосылады."));
        renderMath(out);
      });
    };
    sel.addEventListener("change", run); q.addEventListener("input", run);
    run();
  }

  /* --- Терминдер сөздігі --- */
  function appGlossary(box, plan) {
    var sel = h("select", { class: "mx-sel", "aria-label": "Пән" }, subjOptions(plan, true));
    var q = h("input", { type: "search", class: "mx-search", placeholder: "Терминді іздеу: туынды, derivative...", "aria-label": "Терминді іздеу", autocomplete: "off" });
    var out = h("div", { class: "mx-tlist" }), info = h("p", { class: "mx-count" });
    box.append(h("div", { class: "mx-filters" }, h("label", null, "Пән ", sel), q, info), out);
    var run = function () {
      loadSubjects("terms", plan, sel.value).then(function (list) {
        var needle = q.value.trim().toLowerCase(), rows = [];
        list.forEach(function (sl) { var s = plan.subjects.filter(function (x) { return x.slug === sl; })[0]; dataOf("terms", sl).forEach(function (t) { rows.push({ t: t, s: s }); }); });
        rows = rows.filter(function (r) { return !needle || (r.t.kz + " " + r.t.en + " " + (r.t.def || "")).toLowerCase().indexOf(needle) >= 0; });
        rows.sort(function (a, b) { return a.t.kz.localeCompare(b.t.kz, "kk"); });
        out.textContent = "";
        rows.forEach(function (r) {
          out.append(h("article", { class: "mx-term", id: r.t.id }, h("h3", null, r.t.kz, " ", h("span", { class: "mx-ten", text: "(" + r.t.en + ")" })),
            r.t.def ? h("p", { html: rich(r.t.def) }) : null,
            h("p", { class: "mx-tmeta" }, h("span", { class: "mx-chip", text: r.s.no + ". " + r.s.en }), r.t.lesson ? h("a", { href: lessonHref(plan, r.s.no, r.t.lesson), text: " " + r.s.no + "." + r.t.lesson + "-сабақ →" }) : null)));
        });
        info.textContent = rows.length ? "Термин: " + rows.length : "";
        if (!rows.length) out.append(emptyState(needle ? "Ештеңе табылмады." : "Бұл пәннің терминдері жақында қосылады."));
        renderMath(out);
      });
    };
    sel.addEventListener("change", run); q.addEventListener("input", run);
    run();
  }

  /* --- Жаттықтырғыш: кездейсоқ параметрлік есептер --- */
  function appPractice(box, plan) {
    var LV = [["all", "Барлық деңгей"], ["easy", "Жеңіл"], ["medium", "Орташа"], ["hard", "Күрделі"]];
    var sel = h("select", { class: "mx-sel", "aria-label": "Пән" }, subjOptions(plan, true));
    var lv = h("select", { class: "mx-sel", "aria-label": "Қиындық" }, LV.map(function (x) { return h("option", { value: x[0], text: x[1] }); }));
    var cnt = h("select", { class: "mx-sel", "aria-label": "Сериядағы есеп саны" }, [5, 10, 15].map(function (n) { return h("option", { value: n, text: "Серия: " + n }); }));
    var start = h("button", { type: "button", class: "btn", text: "Серияны бастау" });
    var stage = h("div", { class: "mx-pstage", "aria-live": "polite" }), best = h("p", { class: "mx-count" });
    box.append(h("div", { class: "mx-filters" }, h("label", null, "Пән ", sel), h("label", null, "Қиындық ", lv), cnt, start, best), stage);
    var st = LS.get("cs50kz:math:practice", {}); if (!st || typeof st !== "object") st = {};
    var paint = function () { best.textContent = st.best != null ? "Үздік серия: " + st.best + "%" : ""; };
    paint();
    var pool = [];
    var run = function () {
      stage.textContent = "";
      loadSubjects("problems", plan, sel.value).then(function (list) {
        pool = [];
        list.forEach(function (sl) { dataOf("problems", sl).forEach(function (p) { if (lv.value === "all" || p.lvl === lv.value) pool.push(Object.assign({ _s: sl }, p)); }); });
        if (!pool.length) { stage.append(emptyState("Таңдалған сүзгі бойынша есеп жоқ. Есептер банкі жақында толықтырылады.")); return; }
        var n = Math.min(+cnt.value, pool.length * 3), seq = [], r = Math.random, i;
        for (i = 0; i < n; i++) seq.push(pool[Math.floor(r() * pool.length)]);
        var idx = 0, score = 0;
        var ask = function () {
          stage.textContent = "";
          var p = seq[idx], spec = p, seed = Math.floor(Math.random() * 2147483646) + 1, P;
          try { P = genParams(spec, seed); } catch (e) { idx++; if (idx < seq.length) ask(); return; }
          var fmt = function (t) { return interpolate(t, P); };
          var it = Object.assign({}, spec, { type: spec.type || "num", q: spec.q });
          if (it.type === "num") it.a = evalNumber(spec.a, P);
          if (it.type === "expr") { it.a = Object.keys(P).reduce(function (s, k) { return s.replace(new RegExp("\\b" + k + "\\b", "g"), "(" + fmtNum(P[k]) + ")"); }, spec.a); }
          if (it.type === "matrix") it.a = (Array.isArray(spec.a[0]) ? spec.a : spec.a.map(function (x) { return [x]; })).map(function (r2) { return r2.map(function (c) { return typeof c === "number" ? c : evalNumber(c, P); }); });
          if (it.type === "choice" && spec.o) it.o = spec.o.map(fmt);
          var b = buildItem(it, { key: "practice:" + p.id, type: it.type, scope: P, fmt: fmt }, 0);
          var res = h("p", { class: "mx-result", role: "status" });
          var ok1 = false, locked = false;
          var next = h("button", { type: "button", class: "btn", text: idx + 1 < seq.length ? "Келесі есеп →" : "Нәтижені көру", hidden: true, onclick: function () { idx++; if (idx < seq.length) ask(); else done(); } });
          var chk = h("button", { type: "button", class: "btn", text: "Тексеру", onclick: function () {
            if (locked) return;
            var r2 = b.check(); if (r2.empty) return;
            locked = true; ok1 = !!r2.ok; if (ok1) score++;
            res.className = "mx-result " + (ok1 ? "ok" : "bad"); res.textContent = ok1 ? "✓ Дұрыс!" : "Қате. Дұрыс жауап төменде.";
            if (!ok1) b.showAnswer();
            chk.disabled = true; next.hidden = false; next.focus();
          } });
          var bar = h("div", { class: "mx-pbar" }, h("span", { style: "width:" + Math.round(idx / seq.length * 100) + "%" }));
          var s = plan.subjects.filter(function (x) { return x.slug === p._s; })[0];
          stage.append(h("div", { class: "mx-phead" }, h("span", { class: "mx-chip", text: (s ? s.no + ". " + s.en : "") }), h("span", { class: "mx-chip lv-" + (p.lvl || ""), text: (LV.filter(function (x) { return x[0] === p.lvl; })[0] || ["", ""])[1] }), h("b", { text: "Есеп " + (idx + 1) + " / " + seq.length })), bar, b.el, h("div", { class: "mx-ctrl" }, chk, next), res);
          renderMath(stage);
          var focus = stage.querySelector("input,select"); if (focus && window.matchMedia && !matchMedia("(pointer: coarse)").matches) focus.focus();
        };
        var done = function () {
          var pct = Math.round(score / seq.length * 100);
          if (st.best == null || pct > st.best) st.best = pct;
          st.n = (st.n || 0) + 1; st.last = pct; LS.set("cs50kz:math:practice", st); paint();
          if (K().logDay) K().logDay();
          stage.textContent = "";
          stage.append(h("div", { class: "mx-pdone" }, h("h3", { text: "Серия аяқталды" }), h("p", { text: "Нәтиже: " + score + " / " + seq.length + " (" + pct + "%)" }), h("button", { type: "button", class: "btn", text: "Тағы бір серия", onclick: run })));
        };
        ask();
      });
    };
    start.addEventListener("click", run);
    stage.append(h("p", { class: "mx-hint0", text: "Пән мен қиындықты таңдап, «Серияны бастау» батырмасын басыңыз. Әр есептің сандары кездейсоқ өзгереді." }));
  }

  /* --- Курс беті: пән карточкаларының оқу барысы (пәндер тәуелсіз, граф/алғышарт жоқ) --- */
  function readSet() {
    var p = (K().readJson ? K().readJson("cs50kz:progress", {}) : LS.get("cs50kz:progress", {})) || {};
    return p.read && typeof p.read === "object" ? p.read : {};
  }
  function appHome(box, plan) {
    var read = readSet();
    var stat = {};
    plan.subjects.forEach(function (s) {
      var ready = 0, rd = 0, i;
      var sec = document.getElementById("subj-" + s.no);
      for (i = 0; i < s.count; i++) {
        var id = "week-" + (s.start + i);
        var card = sec && sec.querySelector('.week-card[data-id="' + id + '"]');
        if (card && !card.classList.contains("soon")) { ready++; if (read["math:" + id]) { rd++; card.classList.add("is-read"); var stt = card.querySelector(".status"); if (stt) stt.textContent = "Оқылды ✓"; } }
      }
      stat[s.no] = { ready: ready, read: rd, plan: s.count };
      if (sec) {
        var bar = sec.querySelector(".mx-sbar i"); if (bar) bar.style.width = (s.count ? Math.round(rd / s.count * 100) : 0) + "%";
        var rdEl = sec.querySelector(".mx-sread"); if (rdEl) rdEl.textContent = rd;
      }
    });
    homeFilter();
  }

  /* Курс беті: пәндерді оқу жолының кезеңі бойынша сүзу (батырмалар: tools/math_pedagogy.py, «mfilter») */
  function homeFilter() {
    var bar = document.querySelector(".mx-filter");
    if (!bar) return;
    var KEY = "cs50kz:math:stage";
    function apply(stage) {
      bar.querySelectorAll(".mx-fchip").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.stage === stage)); });
      document.querySelectorAll(".mx-subj").forEach(function (sec) { sec.classList.toggle("is-hidden", stage !== "" && sec.dataset.stage !== stage); });
      document.querySelectorAll(".mx-group-h").forEach(function (hd) {
        var any = false, el = hd.nextElementSibling;
        while (el && !el.classList.contains("mx-group-h")) { if (el.classList.contains("mx-subj") && !el.classList.contains("is-hidden")) any = true; el = el.nextElementSibling; }
        hd.classList.toggle("is-hidden", !any);
      });
      try { if (stage) sessionStorage.setItem(KEY, stage); else sessionStorage.removeItem(KEY); } catch (e) { /* жад жоқ */ }
    }
    bar.addEventListener("click", function (e) {
      var b = e.target.closest(".mx-fchip");
      if (b) apply(b.dataset.stage);
    });
    // жасырылған пәнге сілтеме («Пәндерге өту», «Алдымен: ...») басылса, сүзгі алынады
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#subj-"]');
      var sec = a && document.getElementById(a.getAttribute("href").slice(1));
      if (sec && sec.classList.contains("is-hidden")) apply("");
    }, true);
    var saved = "";
    try { saved = sessionStorage.getItem(KEY) || ""; } catch (e) { /* жад жоқ */ }
    if (saved && bar.querySelector('.mx-fchip[data-stage="' + saved + '"]') && !location.hash) apply(saved);
  }

  /* --- Оқу жолы: оқылған сабақтарды белгілеу және келесі қадам (math/route.html, tools/math_pedagogy.py) --- */
  function appRoute(box, plan) {
    var read = readSet(), next = null, total = 0, done = 0;
    document.querySelectorAll(".mx-rsubj").forEach(function (sec) {
      var all = 0, rd = 0;
      sec.querySelectorAll("li[data-id]").forEach(function (li) {
        var a = li.querySelector("a");
        if (!a) return;
        all++; total++;
        if (read["math:" + li.dataset.id]) { rd++; done++; li.classList.add("is-read"); li.insertBefore(h("span", { class: "mx-rok", "aria-label": "оқылды", text: "✓ " }), li.firstChild); }
        else if (!next) next = { a: a, sec: sec };
      });
      if (all && rd === all) sec.classList.add("is-done");
    });
    var pct = total ? Math.round(done / total * 100) : 0;
    box.append(h("div", { class: "mx-rnow" },
      h("p", null, "Оқылды: ", h("b", { text: done + " / " + total }), " дайын сабақ (" + pct + "%)"),
      h("div", { class: "mx-pbar", "aria-hidden": "true" }, h("span", { style: "width:" + pct + "%" })),
      next ? h("p", null, done ? "Келесі қадам: " : "Бастау: ", h("a", { class: "btn", href: next.a.getAttribute("href"), text: next.sec.querySelector("h3").textContent.replace(/^\d+/, "") + " · " + next.a.textContent + " →" }))
           : h("p", { text: total ? "Барлық дайын сабақ оқылды. Пән емтихандарын тапсырыңыз." : "" })));
  }

  /* --- Пән емтиханы: әр сабақтан тест сұрағы + орташа + күрделі есеп; соңында бір рет тексеру (math/exam.html) --- */
  function appExam(box, plan) {
    var have = (box.getAttribute("data-subjects") || "").split(",").filter(Boolean);
    var subs = plan.subjects.filter(function (s) { return have.indexOf(s.slug) >= 0; });
    if (!subs.length) { box.append(emptyState("Емтихан үшін дайын пән әлі жоқ.")); return; }
    var LVN = { quiz: "Тест", easy: "Жеңіл", medium: "Орташа", hard: "Күрделі" }, MIN = { quiz: 1.5, easy: 2, medium: 4, hard: 6 };
    var sel = h("select", { class: "mx-sel", "aria-label": "Пән" }, subs.map(function (s) { return h("option", { value: s.slug, text: s.no + ". " + s.en }); }));
    var start = h("button", { type: "button", class: "btn", text: "Емтиханды бастау" });
    var best = h("p", { class: "mx-count" }), stage = h("div", { class: "mx-estage" });
    box.append(h("div", { class: "mx-filters" }, h("label", null, "Пән ", sel), start, best), stage);
    var st = LS.get("cs50kz:math:exam", {}); if (!st || typeof st !== "object") st = {};
    var paint = function () {
      var r = st[sel.value], cur = subs.filter(function (x) { return x.slug === sel.value; })[0];
      best.textContent = r ? "Үздік нәтиже: " + r.best + "% · соңғысы: " + r.last + "%" : "";
      /* пәннің өз түсі мен белгісі (курс бетіндегідей) */
      box.classList.add("mx-exam");
      if (cur && cur.color) { box.style.setProperty("--sc", cur.color); box.setAttribute("data-glyph", cur.glyph || ""); }
    };
    var hs = ""; try { hs = new URLSearchParams(location.search).get("s") || ""; } catch (e) { /* ескі браузер */ }
    if (have.indexOf(hs) >= 0) sel.value = hs;
    paint();
    sel.addEventListener("change", function () { paint(); stage.textContent = ""; stage.append(h("p", { class: "mx-hint0", text: "«Емтиханды бастау» батырмасын басыңыз." })); try { history.replaceState(null, "", "?s=" + sel.value); } catch (e) { /* */ } });
    var pick = function (arr) { return arr.length ? arr[Math.floor(Math.random() * arr.length)] : null; };
    var run = function () {
      var slug = sel.value, s = subs.filter(function (x) { return x.slug === slug; })[0];
      stage.textContent = "";
      loadData("exam", slug).then(function () {
        var bank = dataOf("exam", slug);
        if (!bank.length) { stage.append(emptyState("Бұл пәннің емтихан банкі жүктелмеді.")); return; }
        var seq = [], l, used = {};
        for (l = 1; l <= s.count; l++) {
          var lb = bank.filter(function (x) { return x.l === l; });
          if (!lb.length) continue;
          ["quiz", "medium", "hard"].forEach(function (lv) {
            var c = pick(lb.filter(function (x) { return x.lvl === lv && !used[x.id]; })) || pick(lb.filter(function (x) { return x.lvl !== "quiz" && !used[x.id]; }));
            if (c) { used[c.id] = 1; seq.push(c); }
          });
        }
        var mins = Math.round(seq.reduce(function (m, x) { return m + (MIN[x.lvl] || 3); }, 0) / 5) * 5, t0 = Date.now();
        var clock = h("span", { class: "mx-chip", text: "0:00" });
        var tick = setInterval(function () { var t = Math.floor((Date.now() - t0) / 1000); clock.textContent = Math.floor(t / 60) + ":" + ("0" + t % 60).slice(-2); }, 1000);
        var fs = h("fieldset", { class: "mx-exam" }, h("legend", { class: "sr-only", text: s.en + " емтиханы" }));
        var built = seq.map(function (it, i) {
          var b = buildItem(Object.assign({}, it), { key: "exam:" + slug + ":" + it.id, type: it.type, scope: {}, fmt: function (x) { return x; } }, 0);
          var card = h("section", { class: "mx-eitem", "aria-label": "Сұрақ " + (i + 1) },
            h("div", { class: "mx-phead" }, h("b", { text: (i + 1) + "." }), h("span", { class: "mx-chip", text: it.l + "-сабақ" }), h("span", { class: "mx-chip lv-" + it.lvl, text: LVN[it.lvl] || "" })),
            it.ctx ? h("p", { class: "mx-ectx", html: rich(it.ctx) }) : null, b.el);
          fs.append(card);
          return { b: b, it: it, card: card };
        });
        var res = h("div", { class: "mx-eres", role: "status", "aria-live": "polite" });
        var submit = h("button", { type: "button", class: "btn gold", text: "Тапсыру және тексеру" });
        stage.append(h("div", { class: "mx-phead" }, h("b", { text: s.no + ". " + s.en }), h("span", { class: "mx-chip", text: seq.length + " сұрақ" }), h("span", { class: "mx-chip", text: "ұсынылған уақыт ≈ " + mins + " мин" }), clock),
          h("p", { class: "mx-hint0", text: "Барлық сұраққа жауап беріп, соңында «Тапсыру» батырмасын басыңыз. Жауаптар тек сонда тексеріледі; бос сұрақ қате саналады. Өту шегі - 70%." }),
          fs, h("div", { class: "mx-ctrl" }, submit), res);
        renderMath(stage);
        submit.addEventListener("click", function () {
          var empty = built.filter(function (x) { return x.b.wd.check().empty; }).length;
          if (empty && !submit.dataset.armed) { /* бос сұрақ болса, бір рет ескертіп, екінші басуды күтеміз */
            submit.dataset.armed = "1"; submit.textContent = "Бәрібір тапсыру";
            res.textContent = ""; res.append(h("p", { class: "mx-fail", text: empty + " сұраққа жауап берілмеген: олар қате саналады. Тапсыру үшін батырманы тағы бір рет басыңыз." }));
            return;
          }
          clearInterval(tick);
          var score = 0, per = {};
          built.forEach(function (x) {
            var r = x.b.check(), ok = !!(r && r.ok && !r.empty);
            if (!ok) x.b.showAnswer();
            x.card.classList.add(ok ? "ok" : "bad");
            per[x.it.l] = per[x.it.l] || [0, 0]; per[x.it.l][1]++; if (ok) { per[x.it.l][0]++; score++; }
          });
          fs.disabled = true; submit.disabled = true;
          var pct = Math.round(score / built.length * 100);
          var r0 = st[slug] || { best: 0, n: 0 };
          st[slug] = { best: Math.max(r0.best || 0, pct), last: pct, n: (r0.n || 0) + 1, ts: Date.now() };
          LS.set("cs50kz:math:exam", st); paint();
          if (K().logDay) K().logDay();
          var verdict = pct >= 85 ? "Өте жақсы: емтихан тапсырылды." : pct >= 70 ? "Емтихан тапсырылды." : "Емтихан тапсырылмады: 70%-ға жетпеді. Әлсіз сабақтарды қайталап, қайта тапсырыңыз.";
          var rows = Object.keys(per).map(function (k) {
            var p = per[k], weak = p[0] < p[1];
            return h("tr", { class: weak ? "weak" : "" }, h("td", null, h("a", { href: lessonHref(plan, s.no, +k), text: k + ". " + s.lessons[k - 1] })), h("td", { text: p[0] + " / " + p[1] }), h("td", { text: weak ? "қайталаңыз" : "✓" }));
          });
          res.textContent = "";
          res.append(h("h3", { text: "Нәтиже: " + score + " / " + built.length + " (" + pct + "%)" }), h("p", { class: pct >= 70 ? "mx-pass" : "mx-fail", text: verdict }),
            h("div", { class: "math-table" }, h("table", null, h("thead", null, h("tr", null, h("th", { text: "Сабақ" }), h("th", { text: "Дұрыс" }), h("th", { text: "" }))), h("tbody", null, rows))),
            h("p", { class: "mx-hint0", text: "Қате жауаптардың астында дұрыс жауап пен түсіндірме көрсетілді." }),
            h("button", { type: "button", class: "btn", text: "Жаңа нұсқа", onclick: run }));
          res.scrollIntoView({ block: "start" });
        });
      });
    };
    start.addEventListener("click", run);
    stage.append(h("p", { class: "mx-hint0", text: "Пәнді таңдап, «Емтиханды бастау» батырмасын басыңыз. Әр сабақтан бір тест сұрағы, бір орташа және бір күрделі есеп алынады; әр жолы сұрақтар өзгереді." }));
  }

  /* --- ҰБТ-ға дайындық (math/ubt.html): мектеп математикасының алты блогы, уақытпен, блок пен сабақ бойынша талдау ---
   * Блоктар мектеп бағдарламасына сай сабақтардан құралады (slug: [сабақ нөмірлері]); қиын деңгей алынбайды.
   * Сұрақтар ресми ҰБТ банкінен емес: AO17 өз емтихан банкінен (assets/data/math-exam-*.js) кездейсоқ құрастырады. */
  var UBT_BLOCKS = [
    { id: "arith", name: "Арифметика", parts: { arith: [5, 6, 7, 8] }, n: 6 },
    { id: "alg", name: "Алгебра", parts: { precalc: [1, 2, 3, 4, 7] }, n: 12 },
    { id: "trig", name: "Тригонометрия", parts: { precalc: [5, 6] }, n: 6 },
    { id: "geo", name: "Координаталық геометрия", parts: { analgeo: [1, 2, 3] }, n: 5 },
    { id: "calc", name: "Анализ бастамалары", parts: { diffcalc: [4, 5, 8], intcalc: [1, 3] }, n: 7 },
    { id: "prob", name: "Ықтималдық және статистика", parts: { prob: [1, 2], stats: [1] }, n: 4 }
  ];
  var UBT_MODES = { full: { q: 40, min: 80, name: "Толық сынақ" }, short: { q: 20, min: 40, name: "Жылдам сынақ" } };
  function appUbt(box, plan) {
    var slugs = [];
    UBT_BLOCKS.forEach(function (b) { Object.keys(b.parts).forEach(function (sl) { if (slugs.indexOf(sl) < 0) slugs.push(sl); }); });
    var subjOf = function (sl) { return plan.subjects.filter(function (x) { return x.slug === sl; })[0]; };
    var st = LS.get("cs50kz:math:ubt", {}); if (!st || typeof st !== "object" || !Array.isArray(st.hist)) st = { hist: [] };
    var mode = "full";
    var modeBox = h("div", { class: "seg ubt-modes", role: "group", "aria-label": "Сынақ түрі" });
    Object.keys(UBT_MODES).forEach(function (k) {
      var m = UBT_MODES[k];
      modeBox.append(h("button", { type: "button", "data-mode": k, "aria-pressed": k === mode ? "true" : "false", class: k === mode ? "on" : "", text: m.name + ": " + m.q + " сұрақ, " + m.min + " мин" }));
    });
    var start = h("button", { type: "button", class: "btn gold", text: "Сынақты бастау" });
    var hist = h("div", { class: "ubt-hist" }), stage = h("div", { class: "mx-estage ubt-stage" });
    box.append(h("div", { class: "mx-filters ubt-top" }, modeBox, start), hist, stage);
    modeBox.addEventListener("click", function (e) {
      var b = e.target.closest("[data-mode]"); if (!b) return;
      mode = b.dataset.mode;
      modeBox.querySelectorAll("[data-mode]").forEach(function (x) { var on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
    });
    var paintHist = function () {
      hist.textContent = "";
      if (!st.hist.length) return;
      var best = st.hist.reduce(function (m, x) { return Math.max(m, x.pct); }, 0);
      var last = st.hist.slice(-6);
      hist.append(h("p", { class: "mx-count", text: "Әрекеттер: " + st.hist.length + " · үздік нәтиже: " + best + "% · соңғысы: " + st.hist[st.hist.length - 1].pct + "%" }),
        h("ol", { class: "ubt-trend", "aria-label": "Соңғы нәтижелер" }, last.map(function (x) {
          var d = new Date(x.ts);
          return h("li", { style: "--p:" + x.pct + "%", title: d.toLocaleDateString("kk-KZ") + ": " + x.pct + "%" }, h("i", null), h("span", { text: x.pct + "%" }));
        })));
    };
    paintHist();
    var shuffle = function (a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
    var run = function () {
      var M = UBT_MODES[mode];
      stage.textContent = "";
      stage.append(h("p", { class: "mx-loading", text: "Сұрақтар құрастырылуда..." }));
      Promise.all(slugs.map(function (sl) { return loadData("exam", sl); })).then(function () {
        var seq = [], used = {};
        /* блок үлестері: жалпы саны дәл M.q болатындай (ең үлкен қалдық әдісі) */
        var share = UBT_BLOCKS.map(function (bl) { var x = bl.n * M.q / 40; return { bl: bl, n: Math.floor(x), r: x - Math.floor(x) }; });
        var rest = M.q - share.reduce(function (m, x) { return m + x.n; }, 0);
        share.slice().sort(function (a, b) { return b.r - a.r; }).slice(0, rest).forEach(function (x) { x.n++; });
        UBT_BLOCKS.forEach(function (bl, bi) {
          var need = share[bi].n, pool = [];
          Object.keys(bl.parts).forEach(function (sl) {
            dataOf("exam", sl).forEach(function (x) { if (bl.parts[sl].indexOf(x.l) >= 0 && x.lvl !== "hard") pool.push({ sl: sl, it: x }); });
          });
          shuffle(pool);
          /* деңгейлер араласады: шамамен 40% тест, 30% жеңіл, 30% орташа */
          var want = { quiz: Math.round(need * 0.4), easy: Math.round(need * 0.3) }; want.medium = need - want.quiz - want.easy;
          ["quiz", "easy", "medium"].forEach(function (lv) {
            pool.filter(function (p) { return p.it.lvl === lv; }).slice(0, want[lv]).forEach(function (p) { used[p.sl + p.it.id] = 1; seq.push({ bl: bl, sl: p.sl, it: p.it }); });
          });
          var have = seq.filter(function (x) { return x.bl === bl; }).length;
          pool.forEach(function (p) { if (have < need && !used[p.sl + p.it.id]) { used[p.sl + p.it.id] = 1; seq.push({ bl: bl, sl: p.sl, it: p.it }); have++; } });
        });
        stage.textContent = "";
        if (!seq.length) { stage.append(emptyState("Сұрақтар банкі жүктелмеді. Интернетті тексеріп, қайталап көріңіз.")); return; }
        var left = M.min * 60, ended = false;
        var clock = h("span", { class: "mx-chip ubt-clock", role: "timer", "aria-live": "off", text: M.min + ":00" });
        var fs = h("fieldset", { class: "mx-exam" }, h("legend", { class: "sr-only", text: "ҰБТ сынағы" }));
        var built = seq.map(function (x, i) {
          var s = subjOf(x.sl);
          var b = buildItem(Object.assign({}, x.it), { key: "ubt:" + x.sl + ":" + x.it.id, type: x.it.type, scope: {}, fmt: function (v) { return v; } }, 0);
          var card = h("section", { class: "mx-eitem", "aria-label": "Сұрақ " + (i + 1) },
            h("div", { class: "mx-phead" }, h("b", { text: (i + 1) + "." }), h("span", { class: "mx-chip", text: x.bl.name })),
            x.it.ctx ? h("p", { class: "mx-ectx", html: rich(x.it.ctx) }) : null, b.el);
          fs.append(card);
          return { b: b, x: x, s: s, card: card };
        });
        var res = h("div", { class: "mx-eres", role: "status", "aria-live": "polite" });
        var submit = h("button", { type: "button", class: "btn gold", text: "Тапсыру және тексеру" });
        stage.append(h("div", { class: "mx-phead ubt-bar" }, h("b", { text: M.name }), h("span", { class: "mx-chip", text: built.length + " сұрақ" }), clock),
          h("p", { class: "mx-hint0", text: "Уақыт біткенде сынақ өзі тапсырылады. Жауаптар тек соңында тексеріледі; бос сұрақ қате саналады." }),
          fs, h("div", { class: "mx-ctrl" }, submit), res);
        renderMath(stage);
        var finish = function () {
          if (ended) return; ended = true;
          clearInterval(tick);
          var score = 0, perB = {}, perL = {};
          built.forEach(function (y) {
            var r = y.b.check(), ok = !!(r && r.ok && !r.empty);
            if (!ok) y.b.showAnswer();
            y.card.classList.add(ok ? "ok" : "bad");
            var bk = y.x.bl.id; perB[bk] = perB[bk] || [0, 0]; perB[bk][1]++;
            var lk = y.x.sl + ":" + y.x.it.l; perL[lk] = perL[lk] || { s: y.s, l: y.x.it.l, ok: 0, n: 0 }; perL[lk].n++;
            if (ok) { score++; perB[bk][0]++; perL[lk].ok++; }
          });
          fs.disabled = true; submit.disabled = true;
          var pct = Math.round(score / built.length * 100), used0 = M.min * 60 - Math.max(left, 0);
          var blocks = {}; Object.keys(perB).forEach(function (k) { blocks[k] = Math.round(perB[k][0] / perB[k][1] * 100); });
          st.hist.push({ pct: pct, ts: Date.now(), mode: mode, blocks: blocks }); if (st.hist.length > 30) st.hist = st.hist.slice(-30);
          LS.set("cs50kz:math:ubt", st); paintHist();
          if (K().logDay) K().logDay();
          var weak = Object.keys(perL).map(function (k) { return perL[k]; }).filter(function (p) { return p.ok < p.n; })
            .sort(function (a, b) { return (a.ok / a.n) - (b.ok / b.n); });
          res.textContent = "";
          res.append(h("h3", { text: "Нәтиже: " + score + " / " + built.length + " (" + pct + "%)" }),
            h("p", { class: "mx-hint0", text: "Жұмсалған уақыт: " + Math.floor(used0 / 60) + " мин " + used0 % 60 + " с." }),
            h("ul", { class: "ubt-blocks", "aria-label": "Блоктар бойынша нәтиже" }, UBT_BLOCKS.filter(function (bl) { return perB[bl.id]; }).map(function (bl) {
              var p = perB[bl.id], q = Math.round(p[0] / p[1] * 100);
              return h("li", { class: q < 60 ? "weak" : "" }, h("span", { class: "ubt-bn", text: bl.name }), h("span", { class: "ubt-bt" }, h("i", { style: "--w:" + q + "%" })), h("b", { text: p[0] + "/" + p[1] }));
            })),
            weak.length ? h("h4", { text: "Қайталау жоспары: әлсіз тақырыптар" }) : h("p", { class: "mx-pass", text: "Барлық тақырып бойынша қате жоқ." }),
            weak.length ? h("ol", { class: "ubt-plan" }, weak.slice(0, 8).map(function (p) {
              return h("li", null, h("a", { href: lessonHref(plan, p.s.no, p.l), text: p.s.lessons[p.l - 1] }), h("span", { text: " · " + p.s.en + " · дұрыс " + p.ok + "/" + p.n }));
            })) : null,
            h("p", { class: "mx-hint0", text: "Қате жауаптардың астында дұрыс жауап пен түсіндірме көрсетілді." }),
            h("button", { type: "button", class: "btn", text: "Жаңа нұсқа", onclick: run }));
          res.scrollIntoView({ block: "start" });
        };
        var tick = setInterval(function () {
          left--;
          if (left <= 0) { clock.textContent = "0:00"; finish(); return; }
          clock.textContent = Math.floor(left / 60) + ":" + ("0" + left % 60).slice(-2);
          if (left === 300) { clock.classList.add("ubt-late"); clock.setAttribute("aria-live", "assertive"); clock.setAttribute("aria-label", "5 минут қалды"); }
        }, 1000);
        submit.addEventListener("click", function () {
          var empty = built.filter(function (y) { return y.b.wd.check().empty; }).length;
          if (empty && !submit.dataset.armed) {
            submit.dataset.armed = "1"; submit.textContent = "Бәрібір тапсыру";
            res.textContent = ""; res.append(h("p", { class: "mx-fail", text: empty + " сұраққа жауап берілмеген: олар қате саналады. Тапсыру үшін батырманы тағы бір рет басыңыз." }));
            return;
          }
          finish();
        });
      });
    };
    start.addEventListener("click", run);
    stage.append(h("p", { class: "mx-hint0", text: "Сынақ түрін таңдап, «Сынақты бастау» батырмасын басыңыз. Әр жолы сұрақтар өзгереді. Сұрақтар ресми ҰБТ банкінен алынбаған: олар AO17 математика курсының мектеп бағдарламасына сай тақырыптарынан құрастырылады." }));
  }

  /* --- Сессия академиясы (academy/session/math.html): университет пәнінің 1-, 2-рубежкасы және сессия емтиханы ---
   * Рубежка пәннің сабақтарын екіге бөледі: 1-рубежка - бірінші жартысы, 2-рубежка - қалғаны, сессия - барлық сабақ.
   * Сұрақтар пәннің емтихан банкінен (assets/data/math-exam-*.js) кездейсоқ алынады; уақыт өлшенеді, шешім батырмасы тапсырғанша жасырын.
   * Нәтиже 100 балдық шкала мен әріптік бағада; дерек assets/js/session.js-тің API-імен (window.AO17_SESSION) «ao17:session»-ға жазылады. */
  var SESSION_MODE = { rk1: ["quiz", "easy", "medium"], rk2: ["quiz", "easy", "medium"], final: ["quiz", "medium", "hard"] };
  function appSession(box, plan) {
    var S = window.AO17_SESSION;
    if (!S) { box.append(emptyState("Сессия академиясының модулі жүктелмеді.")); return; }
    var subs = plan.subjects.filter(function (s) { return s.slug !== "arith"; });
    var LVN = { quiz: "Тест", easy: "Жеңіл", medium: "Орташа", hard: "Күрделі" }, MIN = { quiz: 1.5, easy: 2.5, medium: 4, hard: 6 };
    var qp = function (n) { try { return new URLSearchParams(location.search).get(n) || ""; } catch (e) { return ""; } };
    var sel = h("select", { class: "mx-sel", "aria-label": "Пән", "data-ss-subj": "" }, subs.map(function (s) { return h("option", { value: s.slug, text: s.no + ". " + s.en }); }));
    if (subs.some(function (s) { return s.slug === qp("s"); })) sel.value = qp("s");
    var kind = S.KINDS[qp("k")] ? qp("k") : "rk1";
    var kindBox = h("div", { class: "seg ss-kinds", role: "group", "aria-label": "Бақылау түрі" });
    Object.keys(S.KINDS).forEach(function (k) { kindBox.append(h("button", { type: "button", "data-kind": k, "aria-pressed": k === kind ? "true" : "false", class: k === kind ? "on" : "", text: S.KINDS[k].name })); });
    var start = h("button", { type: "button", class: "btn gold", "data-ss-start": "", text: "Сынақты бастау" });
    var info = h("div", { class: "ss-info", "data-ss-info": "" }), hist = h("p", { class: "mx-count", "data-ss-hist": "" }), stage = h("div", { class: "mx-estage ss-stage" });
    box.append(h("div", { class: "mx-filters" }, h("label", null, "Пән ", sel), kindBox, start), info, hist, stage);
    var cur = function () { return subs.filter(function (x) { return x.slug === sel.value; })[0]; };
    var pick = function (arr) { return arr.length ? arr[Math.floor(Math.random() * arr.length)] : null; };
    var paint = function () {
      var s = cur(), nums = S.range(s.count, kind), r = S.readiness(S.load(), "math", s.slug, kind);
      box.classList.add("mx-exam");
      if (s.color) { box.style.setProperty("--sc", s.color); box.setAttribute("data-glyph", s.glyph || ""); }
      info.textContent = "";
      info.append(h("p", { class: "mx-hint0", text: S.KINDS[kind].full + ": " + nums.length + " сабақ, әр сабақтан " + SESSION_MODE[kind].length + " сұрақ." }),
        h("ol", { class: "ss-topics", start: String(nums[0]) }, nums.map(function (n) { return h("li", null, h("a", { href: lessonHref(plan, s.no, n), text: s.lessons[n - 1] })); })));
      hist.textContent = r ? "Сынақ саны: " + r.n + " · үздігі: " + r.best + " · соңғысы: " + r.last + " · дайындық: " + r.p + "/100" : "";
      try { history.replaceState(null, "", "?s=" + s.slug + "&k=" + kind); } catch (e) { /* */ }
    };
    sel.addEventListener("change", function () { stage.textContent = ""; paint(); });
    kindBox.addEventListener("click", function (e) {
      var b = e.target.closest("[data-kind]"); if (!b) return;
      kind = b.getAttribute("data-kind");
      kindBox.querySelectorAll("[data-kind]").forEach(function (x) { var on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
      stage.textContent = ""; paint();
    });
    paint();
    var fetchBank = function (slug) {
      var rel = "assets/data/math-exam-" + slug + ".js";
      if (K().loadScript) return K().loadScript(rel).then(function () { return true; }, function () { return false; });
      return loadData("exam", slug);
    };
    var run = function () {
      var s = cur(), k = kind, nums = S.range(s.count, k);
      stage.textContent = "";
      stage.append(h("p", { class: "mx-loading", text: "Сұрақтар құрастырылуда..." }));
      fetchBank(s.slug).then(function () {
        var bank = dataOf("exam", s.slug);
        stage.textContent = "";
        if (!bank.length) { stage.append(emptyState("Бұл пәннің сұрақтар банкі жүктелмеді. Интернетті тексеріп, қайталап көріңіз.")); return; }
        var seq = [], used = {};
        nums.forEach(function (l) {
          var lb = bank.filter(function (x) { return x.l === l; });
          SESSION_MODE[k].forEach(function (lv) {
            var c = pick(lb.filter(function (x) { return x.lvl === lv && !used[x.id]; }))
              || pick(lb.filter(function (x) { return x.lvl !== "quiz" && x.lvl !== "hard" && !used[x.id]; }))
              || pick(lb.filter(function (x) { return !used[x.id]; }));
            if (c) { used[c.id] = 1; seq.push(c); }
          });
        });
        if (!seq.length) { stage.append(emptyState("Бұл бақылауға сұрақ табылмады.")); return; }
        var mins = Math.max(10, Math.round(seq.reduce(function (m, x) { return m + (MIN[x.lvl] || 3); }, 0) / 5) * 5);
        var left = mins * 60, ended = false;
        var clock = h("span", { class: "mx-chip ss-clock", role: "timer", "aria-live": "off", text: S.fmtClock(left) });
        var fs = h("fieldset", { class: "mx-exam ss-run" }, h("legend", { class: "sr-only", text: s.en + ", " + S.KINDS[k].name }));
        var built = seq.map(function (it, i) {
          var b = buildItem(Object.assign({}, it), { key: "session:" + s.slug + ":" + it.id, type: it.type, scope: {}, fmt: function (x) { return x; } }, 0);
          var card = h("section", { class: "mx-eitem", "aria-label": "Сұрақ " + (i + 1) },
            h("div", { class: "mx-phead" }, h("b", { text: (i + 1) + "." }), h("span", { class: "mx-chip", text: it.l + "-сабақ" }), h("span", { class: "mx-chip lv-" + it.lvl, text: LVN[it.lvl] || "" })),
            it.ctx ? h("p", { class: "mx-ectx", html: rich(it.ctx) }) : null, b.el);
          fs.append(card);
          return { b: b, it: it, card: card };
        });
        var res = h("div", { class: "mx-eres", role: "status", "aria-live": "polite" });
        var submit = h("button", { type: "button", class: "btn gold", "data-ss-submit": "", text: "Тапсыру және тексеру" });
        stage.append(h("div", { class: "mx-phead ss-bar" }, h("b", { text: s.en + " · " + S.KINDS[k].name }), h("span", { class: "mx-chip", text: built.length + " сұрақ" }), clock),
          h("p", { class: "mx-hint0", text: "Уақыт біткенде сынақ өзі тапсырылады. Кеңес пен шешім тапсырғаннан кейін ашылады; бос сұрақ қате саналады. Өту шегі - " + S.PASS + " балл." }),
          fs, h("div", { class: "mx-ctrl" }, submit), res);
        renderMath(stage);
        var finish = function () {
          if (ended) return; ended = true; clearInterval(tick);
          var score = 0, per = {};
          built.forEach(function (x) {
            var r = x.b.check(), ok = !!(r && r.ok && !r.empty);
            if (!ok) x.b.showAnswer();
            x.card.classList.add(ok ? "ok" : "bad");
            per[x.it.l] = per[x.it.l] || { ok: 0, n: 0 }; per[x.it.l].n++; if (ok) { per[x.it.l].ok++; score++; }
          });
          fs.disabled = true; submit.disabled = true; fs.classList.add("ss-done");
          var pct = Math.round(score / built.length * 100), g = S.grade(pct), sec = mins * 60 - Math.max(0, left);
          var topics = Object.keys(per).map(function (l) { return { key: "math:" + s.slug + ":" + l, title: s.lessons[l - 1], href: lessonHref(plan, s.no, +l), ok: per[l].ok, n: per[l].n, no: +l }; });
          S.record("math", s.slug, k, pct, topics, sec);
          paint();
          S.result(res, pct, g, score, built.length, sec, topics, run);
        };
        var tick = setInterval(function () {
          left--;
          clock.textContent = S.fmtClock(left);
          if (left === 300) { clock.classList.add("ss-late"); clock.setAttribute("aria-label", "5 минут қалды"); }
          if (left <= 0) finish();
        }, 1000);
        submit.addEventListener("click", function () {
          var empty = built.filter(function (x) { return x.b.wd.check().empty; }).length;
          if (empty && !submit.dataset.armed) {
            submit.dataset.armed = "1"; submit.textContent = "Бәрібір тапсыру";
            res.textContent = ""; res.append(h("p", { class: "mx-fail", text: empty + " сұраққа жауап берілмеген: олар қате саналады. Тапсыру үшін батырманы тағы бір рет басыңыз." }));
            return;
          }
          finish();
        });
      });
    };
    start.addEventListener("click", run);
    stage.append(h("p", { class: "mx-hint0", text: "Пән мен бақылауды таңдап, «Сынақты бастау» батырмасын басыңыз. Әр жолы сұрақтар өзгереді." }));
  }

  function initApps() {
    var box = document.querySelector("[data-math-app]");
    if (!box) return;
    var kind = box.getAttribute("data-math-app");
    var go = function () {
      var plan = PLAN();
      if (!plan) { box.append(emptyState("Курс жоспары жүктелмеді.")); return; }
      box.querySelectorAll(".mx-loading").forEach(function (n) { n.remove(); });
      try {
        if (kind === "formulas") appFormulas(box, plan);
        else if (kind === "glossary") appGlossary(box, plan);
        else if (kind === "practice") appPractice(box, plan);
        else if (kind === "home") appHome(box, plan);
        else if (kind === "route") appRoute(box, plan);
        else if (kind === "exam") appExam(box, plan);
        else if (kind === "ubt") appUbt(box, plan);
        else if (kind === "session") appSession(box, plan);
      } catch (e) { if (window.console) console.warn("math-app:", e); box.append(emptyState("Бет жүктелмеді: " + e.message)); }
    };
    go();
  }

  // «Сызбамен түсіндіру»: басты беттегі оқиғамен бір тілде (math-course.css). Алтын жол кезеңдерді байланыстырады:
  // скролл жолды толтырады, Бота жолдың ұшымен жүреді, ол жеткен кезең мен тақтадағы шоқжұлдыз жұлдызы жанады,
  // жол соңында шаңырақ жанады. Сызба экранға кіргенде өзі салынады. Қозғалыс азайтылса ештеңе қоспаймыз.
  function initExplain() {
    var sec = document.querySelector(".mx-explain");
    if (!sec || !("IntersectionObserver" in window)) return;
    var root = document.documentElement;
    if (root.classList.contains("reduce-motion") || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
    var trail = sec.querySelector(".mx-xtrail");
    if (!trail) return;
    var steps = [].slice.call(trail.querySelectorAll(".mx-xstep"));
    var stars = [].slice.call(sec.querySelectorAll(".mx-xmap li"));
    var roads = [].slice.call(sec.querySelectorAll(".mx-xroad path"));
    var end = trail.querySelector(".mx-xend");
    var bota = trail.querySelector(".mx-xbota");
    sec.querySelectorAll(".mx-fig svg.mf").forEach(function (svg) {
      var i = 0, j = 0;
      svg.querySelectorAll("[pathLength], .mf-fn, .mf-line").forEach(function (el) { el.style.setProperty("--i", Math.min(i++, 5)); });
      svg.querySelectorAll(".mf-pt, .mf-node").forEach(function (el) { el.style.setProperty("--j", Math.min(j++, 8)); });
    });
    sec.classList.add("mx-anim");
    var on = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-on"); on.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -18% 0px" });
    sec.querySelectorAll(".mx-fig, .mx-xformula, .mx-xtry").forEach(function (el) {
      if (el.getBoundingClientRect().bottom < 0) el.classList.add("is-on"); else on.observe(el);
    });
    // Жолдың басы - 1-кезең белгісінің ортасы, соңы - шаңырақтың ортасы (өлшемі өзгерсе қайта есептейміз)
    var t0 = 0, len = 0;
    var measure = function () {
      var r = trail.getBoundingClientRect();
      var a = steps.length ? steps[0].getBoundingClientRect().top - r.top + 15 : 14;
      var e = end ? end.querySelector(".mx-xshan") : null;
      var b = e ? e.getBoundingClientRect() : null;
      var z = b ? b.top + b.height / 2 - r.top : r.height - 40;
      t0 = a; len = Math.max(0, z - a);
      trail.style.setProperty("--t0", t0.toFixed(1) + "px");
      trail.style.setProperty("--len", len.toFixed(1) + "px");
    };
    var raf = 0, idle = 0, last = -1;
    var mark = function (el, v) { if (el) el.classList.toggle("is-on", v); };
    var paint = function () {
      raf = 0;
      var r = trail.getBoundingClientRect(), eye = innerHeight * 0.6;
      var p = len ? Math.max(0, Math.min(1, (eye - r.top - t0) / len)) : 0;
      trail.style.setProperty("--p", p.toFixed(4));
      var y = r.top + t0 + p * len;
      var n = 0;
      steps.forEach(function (st, i) {
        var hit = st.classList.contains("is-on") || st.getBoundingClientRect().top + 15 <= y + 1;
        if (hit) { st.classList.add("is-on"); n = i + 1; }
      });
      stars.forEach(function (li, i) { mark(li, i < n); });
      roads.forEach(function (rd, i) { mark(rd, i + 1 < n); });
      if (end && p > 0.995) end.classList.add("is-on");
      if (bota && last >= 0 && Math.abs(p - last) > 0.0005) {
        bota.classList.add("is-walk");
        clearTimeout(idle);
        idle = setTimeout(function () { bota.classList.remove("is-walk"); }, 260);
      }
      last = p;
    };
    var ask = function () { if (!raf) raf = requestAnimationFrame(paint); };
    var resize = function () { measure(); ask(); };
    var vis = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { window.addEventListener("scroll", ask, { passive: true }); window.addEventListener("resize", resize); resize(); }
        else { window.removeEventListener("scroll", ask); window.removeEventListener("resize", resize); ask(); }
      });
    });
    vis.observe(trail);
    // Сызбалар мен KaTeX биіктікті өзгертеді: бет толық жүктелгенде жолды қайта өлшейміз
    window.addEventListener("load", resize);
    if (window.ResizeObserver) new ResizeObserver(resize).observe(trail);
    measure();
    paint();
  }

  /* =====================================================================
   *  Тереңдік қабаты (tools/math_depth.py, docs/EXPLANATION-STANDARD.md): 10 деңгей навигаторы,
   *  зертхана (болжа - өлше - бақыла - түсіндір), ойлау қатесін табу, «шын ба, жалған ба».
   *  Сақтау: cs50kz:math:depth = { path: "quick|full|uni", seen: { "week-N": [қаралған деңгейлер] } }
   * ===================================================================== */
  var DEPTHKEY = "cs50kz:math:depth";
  function depthState() { var s = LS.get(DEPTHKEY, {}); return s && typeof s === "object" && !Array.isArray(s) ? s : {}; }
  var depthNum = function (v) { return fmtNum(Math.round(v * 1e9) / 1e9).replace(".", ","); };

  function depthNav(nav) {
    var paths;
    try { paths = JSON.parse(nav.getAttribute("data-paths")); } catch (e) { return; }
    var key = nav.getAttribute("data-key"), st = depthState();
    var seen = (st.seen && Array.isArray(st.seen[key]) ? st.seen[key] : []).filter(function (n) { return n >= 1 && n <= 10; });
    var cur = paths[st.path] ? st.path : "full";
    var items = [].slice.call(nav.querySelectorAll("li[data-lv]")), box = nav.querySelector(".mx-depth-paths"), prog = nav.querySelector(".mx-depth-prog");
    var btns = [].slice.call(box.querySelectorAll("button[data-path]"));
    function paint() {
      var on = paths[cur];
      btns.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-path") === cur)); });
      items.forEach(function (li) {
        var n = +li.getAttribute("data-lv");
        li.classList.toggle("is-off", on.indexOf(n) < 0);
        li.classList.toggle("is-seen", seen.indexOf(n) >= 0);
      });
      var done = on.filter(function (n) { return seen.indexOf(n) >= 0; }).length;
      var nn = function (n) { return (n < 10 ? "0" : "") + n; };
      prog.textContent = "Таңдалған жол: " + on.length + " деңгей" + (on.length < 10 ? " (" + on.map(nn).join(", ") + ")" : "") + ". Қаралғаны: " + done + ".";
    }
    function save() {
      var s = depthState();
      s.path = cur;
      s.seen = s.seen && typeof s.seen === "object" && !Array.isArray(s.seen) ? s.seen : {};
      s.seen[key] = seen;
      LS.set(DEPTHKEY, s);
    }
    btns.forEach(function (b) { b.addEventListener("click", function () { cur = b.getAttribute("data-path"); paint(); save(); }); });
    box.hidden = false;
    // Деңгейдің бөлімі экранның жоғарғы бөлігіне жетсе - «қаралды»
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          var n = +e.target.getAttribute("data-depth-lv");
          io.unobserve(e.target);
          if (seen.indexOf(n) < 0) { seen.push(n); seen.sort(function (x, y) { return x - y; }); paint(); save(); }
        });
      }, { rootMargin: "0px 0px -55% 0px" });
      items.forEach(function (li) {
        var a = li.querySelector("a[href^='#']"), t = a && document.getElementById(a.getAttribute("href").slice(1));
        if (t && seen.indexOf(+li.getAttribute("data-lv")) < 0) { t.setAttribute("data-depth-lv", li.getAttribute("data-lv")); io.observe(t); }
      });
    }
    paint();
  }

  function depthLab(el) {
    var cfg;
    try { cfg = JSON.parse(el.getAttribute("data-lab")); } catch (e) { return; }
    var riem = cfg.kind === "riemann", shift = cfg.kind === "shift", power = cfg.kind === "power", dice = cfg.kind === "dice";
    var diff = !riem && !shift && !power && !dice;
    var fn = function (src) { var c = compile(parse(src)); return function (x) { return c({ x: x }); }; };
    var F = cfg.f ? fn(cfg.f) : null, a = +cfg.a, b = +cfg.b, ratio = function (G, at, h) { return (G(at + h) - G(at)) / h; };
    // power: 2×2 бүтін матрицаның дәрежесі қайталап көбейтумен (элементтер 2^53-тен кіші - tools/math_depth.py тексереді)
    var mmul = function (A, B) {
      return [[A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]],
        [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]]];
    };
    var mpow = function (M, n) { var P = [[1, 0], [0, 1]], k; for (k = 0; k < n; k++) P = mmul(P, M); return P; };
    // кестедегі матрица: көзге 2×2 тор (жақшамен), экран оқитын құралға жол-жолымен мәтін
    var mat = function (P) {
      var e = [P[0][0], P[0][1], P[1][0], P[1][1]].map(depthNum);
      return '<span class="sr-only">1-жол: ' + e[0] + " және " + e[1] + "; 2-жол: " + e[2] + " және " + e[3] + "</span>" +
        '<span class="mx-lab-mat" aria-hidden="true">' + e.map(function (v) { return "<span>" + v + "</span>"; }).join("") + "</span>";
    };
    // Риман қосындысы: сол жақ (k = 0..n-1) не оң жақ (k = 1..n) ұштардағы мәндер
    var rsum = function (G, lo, hi, n, right) { var dx = (hi - lo) / n, s = 0, k; for (k = right ? 1 : 0; k < (right ? n + 1 : n); k++) s += G(lo + k * dx); return s * dx; };
    var r4 = function (v) { return depthNum(Math.round(v * 1e4) / 1e4); };
    var r6 = function (v) { return depthNum(Math.round(v * 1e6) / 1e6); };
    var pars = (riem || power || dice ? cfg.ns : shift ? cfg.xs : cfg.hs).map(Number);
    // dice: сүйек ойынын модельдеу. Кездейсоқ сандар - mulberry32(seed): кесте әр ашылғанда бірдей, ал tools/math_depth.py
    // осы кодтың Python көшірмесімен жиіліктің дәл мәннен алыс еместігін тексереді. Бір ұзақ тәжірибе: N жолы - алғашқы N ойын.
    var rng = function (seed) {
      var s = seed >>> 0;
      return function () {
        s = (s + 0x6D2B79F5) >>> 0;
        var t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    };
    var play = function (G) {
      if (G.hits) return G.hits;
      var R = rng(G.seed), top = Math.max.apply(null, pars), hits = 0, out = {}, i, r, k, all, won;
      for (i = 1; i <= top; i++) {
        won = false;
        // ерте тоқтамаймыз: әр ойын rolls · dice кездейсоқ сан алады (Python көшірмесімен бірдей)
        for (r = 0; r < G.rolls; r++) {
          all = true;
          for (k = 0; k < G.dice; k++) if (1 + Math.floor(R() * 6) !== G.face) all = false;
          if (all) won = true;
        }
        if (won) hits++;
        if (pars.indexOf(i) >= 0) out[i] = hits;
      }
      G.hits = out;
      return out;
    };
    // 10 000 және одан үлкен сан топтап жазылады (бөлінбейтін бос орынмен), төрт таңбалы сан топталмайды
    var grp = function (n) { var t = String(n); return t.length <= 4 ? t : t.replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0"); };
    var row = riem
      ? function (n) { return [String(n), r4(rsum(F, a, b, n, false)), r4(rsum(F, a, b, n, true))]; }
      : shift
        ? function (x) { return [depthNum(x), depthNum(x - a), depthNum(F(x - a))]; }
        : power
          ? function (n) { var P = mpow(cfg.m, n); return [String(n), mat(P), r6(P[0][0] / P[0][1])]; }
          : dice
            ? function (n) { var h = play(cfg)[n]; return [grp(n), grp(h), r4(h / n)]; }
            : function (h) { return [depthNum(h), depthNum(F(a + h)), depthNum(ratio(F, a, h))]; };
    var tds = function (cells) { return cells.map(function (c) { return "<td>" + c + "</td>"; }).join(""); };
    var form = el.querySelector(".mx-lab-pred"), fb = el.querySelector(".mx-lab-fb"), tb = el.querySelector(".mx-lab-table tbody");
    var rev = el.querySelector("[data-lab-reveal]"), res = el.querySelector(".mx-lab-res"), need = el.querySelector(".mx-lab-need"), truth = el.querySelector(".mx-lab-truth");
    var whys = el.querySelectorAll("[data-wrong]");
    var guess = null, said = "", got = [];
    function ready() {
      var ok = guess !== null && got.length >= 3 && (!diff || (got.some(function (h) { return h > 0; }) && got.some(function (h) { return h < 0; })));
      rev.disabled = !ok;
      if (need) need.hidden = ok;
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var raw = String(form.p.value).trim(), v = NaN;
      try { v = evalNumber(normalizeInput(raw.replace(/(\d),(\d)/g, "$1.$2"))); } catch (err) { v = NaN; }
      if (typeof v !== "number" || !isFinite(v)) { fb.className = "mx-lab-fb bad"; fb.textContent = "Сан енгізіңіз, мысалы 4, 2,5 не 7/3."; return; }
      guess = v;
      // қарапайым санды үтірмен көрсетеміз, бөлшек не өрнек - оқушы жазғандай
      said = /^-?\d+(?:[.,]\d+)?$/.test(raw) ? depthNum(v) : raw;
      fb.className = "mx-lab-fb";
      fb.textContent = "Болжамыңыз бекітілді: " + said + ". Енді өлшеңіз.";
      // жаңа болжам - ескі салыстыру жарамсыз
      res.textContent = "";
      res.className = "mx-lab-res";
      if (truth) truth.hidden = true;
      [].forEach.call(whys, function (p) { p.hidden = true; });
      ready();
    });
    [].forEach.call(el.querySelectorAll(".mx-lab-hs [data-h], .mx-lab-hs [data-n], .mx-lab-hs [data-x]"), function (btn) {
      btn.setAttribute("aria-pressed", "false");
      btn.addEventListener("click", function () {
        var p = +(btn.getAttribute("data-h") || btn.getAttribute("data-n") || btn.getAttribute("data-x"));
        if (got.indexOf(p) >= 0) return;
        got.push(p);
        btn.setAttribute("aria-pressed", "true");
        btn.disabled = true;
        // жолдар деректегі ретпен: h кішірейеді (оң, сосын теріс), n не x өседі - заңдылық көрінеді
        var i = pars.indexOf(p), tr = document.createElement("tr"), after = null;
        tr.setAttribute("data-i", i);
        tr.innerHTML = tds(row(p));
        [].some.call(tb.children, function (r) { if (+r.getAttribute("data-i") > i) { after = r; return true; } return false; });
        tb.insertBefore(tr, after);
        ready();
      });
    });
    rev.addEventListener("click", function () {
      var ans = +cfg.answer, d = Math.abs(guess - ans), exact = d < 1e-9, hit = d <= Math.max(1e-9, +cfg.tol || 0);
      // қате болжам деректегі мәннен wtol-дан алыс болмаса танылады (әдепкі - сол сан: 2/3 пен 4/6 бірдей, 0,67 - басқа)
      var wt = Math.max(1e-9, +cfg.wtol || 0);
      [].forEach.call(whys, function (p) { p.hidden = hit || !(Math.abs(guess - parseFloat(p.getAttribute("data-wrong"))) <= wt); });
      if (truth) truth.hidden = false;
      res.className = "mx-lab-res " + (hit ? "ok" : "bad");
      res.textContent = "Болжамыңыз: " + said + "." + (exact ? " Дәл таптыңыз." : hit ? " Өте жақын таптыңыз." : " Айырманың себебін «Түсіндір» қадамы көрсетеді.");
    });
    var tw = el.querySelector("[data-lab-twin]"), T = cfg.twin;
    if (tw && T) tw.addEventListener("click", function () {
      var t = el.querySelector("[data-twin-table]"), body = t.querySelector("tbody");
      var G = T.f ? fn(T.f) : null, Ys = (T.ys || []).map(fn);
      // shift: сәйкестіктің әр тармағындағы нақты y мәндері (бірдей мән бір рет), нақты мән жоқ болса - «жоқ»
      var ys = function (x) {
        var vs = [];
        Ys.forEach(function (g) { var v = g(x); if (isFinite(v) && !vs.some(function (u) { return Math.abs(u - v) < 1e-9; })) vs.push(v); });
        return vs.length ? vs.map(r4).join("; ") : "жоқ";
      };
      body.innerHTML = pars.map(function (p) {
        return "<tr>" + tds(riem ? [String(p), r4(rsum(G, +T.a, +T.b, p, true))] : shift ? [depthNum(p), ys(p)]
          : power ? [String(p), mat(mpow(T.m, p))] : dice ? [grp(p), r4(play(T)[p] / p)] : [depthNum(p), depthNum(ratio(G, +T.a, p))]) + "</tr>";
      }).join("");
      t.hidden = false;
      tw.disabled = true;
      var why = el.querySelector(".mx-lab-twin-why");
      if (why) why.hidden = false;
    });
  }

  function depthDiag(el) {
    var btns = [].slice.call(el.querySelectorAll(".mx-diag-opts button")), fol = el.querySelector(".mx-diag-follow");
    btns.forEach(function (b) {
      b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", function () {
        var j = b.getAttribute("data-o"), ok = b.hasAttribute("data-ok");
        btns.forEach(function (x) {
          x.setAttribute("aria-pressed", String(x === b));
          x.classList.remove("is-ok", "is-bad");
        });
        b.classList.add(ok ? "is-ok" : "is-bad");
        [].forEach.call(el.querySelectorAll(".mx-diag-fb"), function (d) { d.hidden = d.getAttribute("data-fb") !== j; });
        if (ok) fol.hidden = false;
      });
    });
  }

  function depthClaim(el) {
    var v = el.getAttribute("data-v"), p = el.querySelector(".mx-claim-fb p"), r = el.querySelector(".mx-claim-r");
    var btns = [].slice.call(el.querySelectorAll(".mx-claim-btns button"));
    btns.forEach(function (b) {
      b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", function () {
        var ok = b.getAttribute("data-v") === v;
        btns.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        el.classList.toggle("is-ok", ok);
        el.classList.toggle("is-bad", !ok);
        r.textContent = ok ? "Дұрыс." : "Қате.";
        p.hidden = false;
      });
    });
  }

  function initDepth() {
    var nav = document.querySelector(".mx-depth[data-paths]");
    if (nav) depthNav(nav);
    [].forEach.call(document.querySelectorAll(".mx-lab[data-lab]"), depthLab);
    [].forEach.call(document.querySelectorAll(".mx-diag"), depthDiag);
    [].forEach.call(document.querySelectorAll(".mx-claim[data-v]"), depthClaim);
  }

  function init() {
    renderMath(document.querySelector("main, .content, article") || document.body);
    initDerive();
    initExercises();
    initApps();
    initExplain();
    initDepth();
    API.ready = true;
    document.dispatchEvent(new CustomEvent("math:ready"));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})(typeof window !== "undefined" ? window : globalThis);
