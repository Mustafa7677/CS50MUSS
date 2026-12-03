/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 Exam Lab интерпретаторы (window.XLI): C++ және Java тілдерінің оқу ішкі жиынын браузерде орындайды.
   Екі міндеті бар: (1) Visual Debugger үшін әр қадамның суреті: шақыру стегі, айнымалылар, массивтер, көрсеткіштер мен сілтемелер,
   үйіндідегі нысандар, шығыс және «не болды» жазбалары (конструктор, деструктор, виртуал шақыру); (2) студенттің кодын тесттермен
   тексеру: операция шегі - уақыт шегінің баламасы. Толық компилятор емес: қолдау көрсетілмейтін құрылымда «unsupported» қатесі
   шығады, ал C++-тағы анықталмаған әрекет (шекарадан шығу, nullptr, нөлге бөлу) «ub» қатесімен тоқтайды. Генераторлардың әр
   нұсқасы g++ мен javac-тың нәтижесімен салыстырылады (tools/examlab_verify.js). Node-та да жұмыс істейді (module.exports). */
(function (G) {
  "use strict";

  class XErr extends Error {
    constructor(kind, msg, line) { super(msg); this.kind = kind; this.line = line; }
  }
  class XThrow {   // тілдің өз ерекшелігі (throw): C++ мәні не Java нысаны
    constructor(t, v, line) { this.t = t; this.v = v; this.line = line; }
  }

  // ================================================================ Лексер
  const OPS = [">>>=", "<<=", ">>=", ">>>", "->", "::", "++", "--", "<<", ">>", "<=", ">=", "==", "!=", "&&", "||", "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=",
    "+", "-", "*", "/", "%", "<", ">", "=", "!", "~", "&", "|", "^", "?", ":", ";", ",", ".", "(", ")", "[", "]", "{", "}", "@"];
  const ESC = { n: 10, t: 9, r: 13, 0: 0, "\\": 92, "'": 39, '"': 34, a: 7, b: 8, f: 12, v: 11 };

  function lex(src) {
    const T = []; let i = 0, line = 1; const n = src.length;
    const push = (k, v, x) => T.push(Object.assign({ k, v, line }, x || {}));
    const esc = (j) => {   // [код, келесі орын]
      if (src[j] !== "\\") return [src.charCodeAt(j), j + 1];
      const e = src[j + 1];
      if (e in ESC) return [ESC[e], j + 2];
      if (e === "u") return [parseInt(src.substr(j + 2, 4), 16), j + 6];
      throw new XErr("syntax", `Белгісіз escape-тізбек: \\${e}`, line);
    };
    while (i < n) {
      const c = src[i];
      if (c === "\n") { line++; i++; continue; }
      if (c === " " || c === "\t" || c === "\r" || c === "\f") { i++; continue; }
      if (c === "/" && src[i + 1] === "/") { while (i < n && src[i] !== "\n") i++; continue; }
      if (c === "/" && src[i + 1] === "*") { i += 2; while (i < n && !(src[i] === "*" && src[i + 1] === "/")) { if (src[i] === "\n") line++; i++; } i += 2; continue; }
      if (c === "#") { while (i < n && src[i] !== "\n") i++; continue; }
      if (/[A-Za-z_$]/.test(c)) { let j = i + 1; while (j < n && /[\w$]/.test(src[j])) j++; push("id", src.slice(i, j)); i = j; continue; }
      if (/\d/.test(c) || (c === "." && /\d/.test(src[i + 1] || ""))) {
        let j = i, t = "int", txt;
        if (c === "0" && /[xX]/.test(src[i + 1] || "")) { j += 2; while (/[\da-fA-F_]/.test(src[j] || "")) j++; }
        else {
          while (/[\d_]/.test(src[j] || "")) j++;
          if (src[j] === "." && !/[A-Za-z_]/.test(src[j + 1] || "")) { t = "double"; j++; while (/[\d_]/.test(src[j] || "")) j++; }
          if (/[eE]/.test(src[j] || "") && /[\d+-]/.test(src[j + 1] || "")) { t = "double"; j += 2; while (/\d/.test(src[j] || "")) j++; }
        }
        txt = src.slice(i, j).replace(/_/g, "");
        let suf = "";
        while (/[lLfFdDuU]/.test(src[j] || "")) suf += src[j++];
        if (/[fF]/.test(suf)) t = t === "int" && !txt.startsWith("0x") ? "float" : (t === "double" ? "float" : t);
        if (/[dD]/.test(suf) && !txt.startsWith("0x")) t = "double";
        if (t === "float") t = "double";
        if (/[lL]/.test(suf) && t === "int") t = "long";
        let v;
        if (t === "double") v = parseFloat(txt);
        else { const b = BigInt(txt); if (t === "int" && (b > 2147483647n || b < -2147483648n)) t = "long"; v = t === "long" ? b : Number(b); }
        push("num", v, { t }); i = j; continue;
      }
      if (c === "'") { const [code, j] = esc(i + 1); if (src[j] !== "'") throw new XErr("syntax", "Таңба литералы жабылмаған", line); push("chr", code); i = j + 1; continue; }
      if (c === '"') {
        let j = i + 1, s = "";
        while (j < n && src[j] !== '"') { if (src[j] === "\n") throw new XErr("syntax", "Жол литералы жабылмаған", line); const [code, k] = esc(j); s += String.fromCharCode(code); j = k; }
        push("str", s); i = j + 1; continue;
      }
      const op = OPS.find((o) => src.startsWith(o, i));
      if (!op) throw new XErr("syntax", `Белгісіз таңба: ${c}`, line);
      push("op", op); i += op.length;
    }
    T.push({ k: "eof", v: "", line });
    return T;
  }

  // ================================================================ Типтер
  const PRIMS = new Set(["int", "long", "short", "byte", "double", "float", "char", "bool", "boolean", "void", "auto", "var", "unsigned", "signed", "size_t"]);
  const MODS = new Set(["const", "final", "static", "unsigned", "signed", "constexpr", "volatile", "mutable", "inline", "public", "private", "protected", "abstract", "virtual", "explicit", "synchronized", "transient", "native", "strictfp", "default"]);
  const SEQ = { vector: "vector", ArrayList: "list", List: "list", LinkedList: "deque", stack: "cstack", Stack: "jstack", queue: "cqueue", Queue: "deque", Deque: "deque", ArrayDeque: "deque", deque: "cdeque" };
  const MAPS = { map: true, TreeMap: true, unordered_map: false, HashMap: false, Map: false };
  const SETS = { set: true, TreeSet: true, unordered_set: false, HashSet: false, Set: false };
  const BOX = { Integer: "int", Long: "long", Double: "double", Character: "char", Boolean: "bool", Short: "short", Byte: "byte", Float: "double" };
  const JEXC = { Throwable: null, Exception: "Throwable", Error: "Throwable", RuntimeException: "Exception", ArithmeticException: "RuntimeException",
    IndexOutOfBoundsException: "RuntimeException", ArrayIndexOutOfBoundsException: "IndexOutOfBoundsException", StringIndexOutOfBoundsException: "IndexOutOfBoundsException",
    NullPointerException: "RuntimeException", IllegalArgumentException: "RuntimeException", IllegalStateException: "RuntimeException",
    NumberFormatException: "IllegalArgumentException", ClassCastException: "RuntimeException", UnsupportedOperationException: "RuntimeException",
    StackOverflowError: "Error", IOException: "Exception", InputMismatchException: "RuntimeException", NegativeArraySizeException: "RuntimeException" };
  const CEXC = { exception: null, runtime_error: "exception", logic_error: "exception", invalid_argument: "logic_error", out_of_range: "logic_error", overflow_error: "runtime_error" };
  const LIBT = new Set(["string", "String", "pair", "Scanner", "Object", "StringBuilder", ...Object.keys(SEQ), ...Object.keys(MAPS), ...Object.keys(SETS), ...Object.keys(BOX), ...Object.keys(JEXC), ...Object.keys(CEXC)]);

  const tStr = (t) => {   // типтің көрінісі (debugger)
    if (!t) return "?";
    if (typeof t === "string") return t;
    switch (t.k) {
      case "arr": return tStr(t.el) + "[]";
      case "ptr": return tStr(t.to) + "*";
      case "cls": return t.name;
      case "seq": return `${t.flavor}<${tStr(t.el)}>`;
      case "map": return `map<${tStr(t.key)}, ${tStr(t.val)}>`;
      case "set": return `set<${tStr(t.el)}>`;
      case "pair": return `pair<${tStr(t.a)}, ${tStr(t.b)}>`;
      default: return t.k;
    }
  };
  const isInt = (t) => t === "int" || t === "short" || t === "byte" || t === "char" || t === "long";
  const isNumT = (t) => isInt(t) || t === "double" || t === "bool";

  // ================================================================ Парсер
  function parse(src, lang) {
    const T = lex(src);
    let p = 0;
    const known = new Set();   // класс атаулары: алдын ала жиналады
    for (let i = 0; i < T.length - 1; i++) if (T[i].k === "id" && /^(class|struct|interface|enum)$/.test(T[i].v) && T[i + 1].k === "id") known.add(T[i + 1].v);
    const peek = (o = 0) => T[Math.min(p + o, T.length - 1)];
    const next = () => T[p++];
    const is = (v, o = 0) => { const t = peek(o); return (t.k === "op" || t.k === "id") && t.v === v; };
    const eat = (v) => { if (is(v)) { p++; return true; } return false; };
    const fail = (msg, t) => { throw new XErr("syntax", msg, (t || peek()).line); };
    const expect = (v) => { if (!eat(v)) fail(`«${v}» күтілді, бірақ «${peek().v || "файл соңы"}» тұр`); };
    const ident = () => { const t = next(); if (t.k !== "id") fail(`Атау күтілді, бірақ «${t.v}» тұр`, t); return t.v; };
    const closeAngle = () => {   // generic жабылуы: >> не >>> бөлінеді
      const t = peek();
      if (t.k === "op" && t.v.startsWith(">")) { if (t.v === ">") p++; else T[p] = Object.assign({}, t, { v: t.v.slice(1) }); return; }
      fail("«>» күтілді");
    };

    const isTypeName = (v) => PRIMS.has(v) || LIBT.has(v) || known.has(v);
    let lastBox = null;
    const constStr = new Map();   // Java: final String X = "..." (компиляция кезіндегі тұрақты)   // Java: соңғы тип орауыш (Integer, Long ...) ма
    let lastFinal = false;
    function parseType(noArr) {
      lastFinal = false;
      while (peek().k === "id" && MODS.has(peek().v) && !(peek().v === "unsigned" || peek().v === "signed")) { if (peek().v === "final") lastFinal = true; p++; }
      let t0 = peek();
      if (t0.k !== "id") fail("Тип күтілді");
      if (t0.v === "std" && is("::", 1)) { p += 2; t0 = peek(); }
      let name = next().v, t;
      if (name === "unsigned" || name === "signed") { name = (peek().k === "id" && PRIMS.has(peek().v)) ? next().v : "int"; }
      if (name === "long" && is("long")) p++;
      if ((name === "long" || name === "short") && is("int")) p++;
      if (name === "long" && is("double")) { p++; name = "double"; }
      const args = [];
      let diamond = false;
      if (is("<")) { p++; if (!is(">")) { do { args.push(parseType()); } while (eat(",")); } else diamond = true; closeAngle(); }
      while (is(".") && peek(1).k === "id" && (peek(1).v === "Entry")) { p += 2; if (is("<")) { p++; do { args.push(parseType()); } while (eat(",")); closeAngle(); } name = "Entry"; }
      if (name === "boolean") t = "bool";
      else if (name === "float") t = "double";
      else if (name === "size_t") t = "long";
      else if (PRIMS.has(name)) t = name;
      else if (name in BOX) t = BOX[name];
      else if (name === "string") t = "string";
      else if (name === "String") t = "String";
      else if (name in SEQ) t = { k: "seq", flavor: SEQ[name], el: args[0] || "int" };
      else if (name in MAPS) t = { k: "map", key: args[0] || "int", val: args[1] || "int", sorted: MAPS[name] };
      else if (name in SETS) t = { k: "set", el: args[0] || "int", sorted: SETS[name] };
      else if (name === "pair" || name === "Entry") t = { k: "pair", a: args[0] || "int", b: args[1] || "int" };
      else if (name === "Scanner") t = { k: "scanner" };
      else if (name === "StringBuilder") t = { k: "sb" };
      else if ((name === "ostream" || name === "istream") && lang === "cpp") t = "stream";
      else t = { k: "cls", name };
      if (diamond && typeof t === "object") t.diamond = true;
      if (t === "auto" || t === "var") t = "auto";
      while (peek().k === "id" && (peek().v === "const")) p++;
      while (is("*")) { p++; t = { k: "ptr", to: t }; while (peek().k === "id" && peek().v === "const") p++; }
      while (!noArr && is("[") && is("]", 1)) { p += 2; t = { k: "arr", el: t }; }
      lastBox = lang === "java" && name in BOX && typeof t === "string" ? name : null;
      return t;
    }
    function opName() {   // C++: operator+ , operator[] , operator()
      const tk = next();
      if (tk.v === "(") { expect(")"); return "operator()"; }
      if (tk.v === "[") { expect("]"); return "operator[]"; }
      if (tk.k !== "op") fail("Оператор күтілді", tk);
      return "operator" + tk.v;
    }
    function tryType() {   // тип пен атау тұрса - [тип, сілтеме ме]; әйтпесе null (орын қалпына келеді)
      const save = p;
      try {
        let j = 0;
        while (peek(j).k === "id" && MODS.has(peek(j).v) && !(peek(j).v === "unsigned" || peek(j).v === "signed")) j++;
        const h = peek(j);
        if (h.k !== "id" || !(isTypeName(h.v) || (h.v === "std" && is("::", j + 1)))) return null;
        const t = parseType();
        let ref = false;
        if (is("&")) { p++; ref = true; }
        if (is("&&")) { p++; ref = true; }
        if (peek().k === "id" && !MODS.has(peek().v)) return [t, ref];
        if (t === "auto" && is("[")) return [t, ref];   // auto [a, b]
        if (is("*")) return [t, ref];
        p = save; return null;
      } catch (e) { p = save; return null; }
    }

    // ---------------------------------------------------------- Өрнектер
    const BIN = [["||"], ["&&"], ["|"], ["^"], ["&"], ["==", "!="], ["<", "<=", ">", ">=", "instanceof"], ["<<", ">>", ">>>"], ["+", "-"], ["*", "/", "%"]];
    const ASSIGN = new Set(["=", "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=", "<<=", ">>=", ">>>="]);
    function expr() { return assign(); }
    function assign() {
      const l = cond();
      const t = peek();
      if (t.k === "op" && ASSIGN.has(t.v)) {
        p++;
        const r = is("{") ? initList() : assign();
        return { k: "assign", op: t.v, l, r, line: t.line };
      }
      return l;
    }
    function cond() {
      const c = binary(0);
      if (is("?")) { const line = next().line; const a = assign(); expect(":"); const b = assign(); return { k: "cond", c, a, b, line }; }
      return c;
    }
    function binary(lv) {
      if (lv >= BIN.length) return unary();
      let l = binary(lv + 1);
      for (;;) {
        const t = peek();
        if (!((t.k === "op" || (t.k === "id" && t.v === "instanceof")) && BIN[lv].includes(t.v))) return l;
        p++;
        if (t.v === "instanceof") { const ty = parseType(); l = { k: "instof", e: l, ty, line: t.line }; continue; }
        const r = binary(lv + 1);
        if (lang === "java" && t.v === "+") {   // компиляция кезіндегі тұрақты: литералдар мен final String тұрақтылары бүктеледі (пулға түседі)
          const cv = (x) => (x.k === "str" ? x.v : x.k === "name" && constStr.has(x.name) ? constStr.get(x.name) : null);
          const lit = (x) => (x.k === "num" && x.t !== "double" ? String(x.v) : x.k === "chr" ? String.fromCharCode(x.v) : x.k === "bool" ? String(x.v) : null);
          const a = cv(l), b2 = cv(r);
          if (a !== null && (b2 !== null || lit(r) !== null)) { l = { k: "str", v: a + (b2 !== null ? b2 : lit(r)), line: t.line }; continue; }
          if (b2 !== null && lit(l) !== null) { l = { k: "str", v: lit(l) + b2, line: t.line }; continue; }
        }
        l = { k: "bin", op: t.v, l, r, line: t.line };
      }
    }
    function unary() {
      const t = peek();
      if (t.k === "op") {
        if (t.v === "++" || t.v === "--") { p++; return { k: "pre", op: t.v, e: unary(), line: t.line }; }
        if (t.v === "-" || t.v === "+" || t.v === "!" || t.v === "~") { p++; const e = unary(); if (t.v === "-" && e.k === "num") return { k: "num", t: e.t, v: e.t === "long" ? -e.v : -e.v, line: t.line }; return { k: "un", op: t.v, e, line: t.line }; }
        if (t.v === "*" && lang === "cpp") { p++; return { k: "deref", e: unary(), line: t.line }; }
        if (t.v === "&" && lang === "cpp") { p++; return { k: "addr", e: unary(), line: t.line }; }
        if (t.v === "(") {   // түрлендіру: (int) x
          const save = p; p++;
          const h = peek();
          if (h.k === "id" && (PRIMS.has(h.v) || h.v in BOX || h.v === "String" || h.v === "string" || known.has(h.v))) {
            try {
              const ty = parseType();
              if (eat(")") && !(peek().k === "op" && /^[+\-*\/%<>=!&|^?:;,.)\]]/.test(peek().v) && !["(", "-", "!", "~", "++", "--", "*", "&"].includes(peek().v)) && peek().k !== "eof") {
                return { k: "cast", ty, e: unary(), line: t.line };
              }
            } catch (e) { /* түрлендіру емес */ }
          }
          p = save;
        }
      }
      if (t.k === "id" && t.v === "new") { p++; return postfix(newExpr(t.line)); }
      if (t.k === "id" && t.v === "delete") { p++; let arr = false; if (is("[") && is("]", 1)) { p += 2; arr = true; } return { k: "delete", e: unary(), arr, line: t.line }; }
      if (t.k === "id" && t.v === "sizeof") { p++; expect("("); const ty = tryType() ? null : null; const save = p; let node; try { const tt = parseType(); if (is(")")) node = { k: "sizeofT", ty: tt }; else { p = save; node = { k: "sizeofE", e: expr() }; } } catch (e) { p = save; node = { k: "sizeofE", e: expr() }; } expect(")"); node.line = t.line; return node; }
      return postfix(primary());
    }
    function newExpr(line) {
      let t0 = peek();
      const base = parseType(true);
      if (is("[")) {   // new int[n] / new int[n][m] / new int[]{...}
        const dims = [];
        while (is("[")) { p++; if (is("]")) { p++; dims.push(null); } else { dims.push(expr()); expect("]"); } }
        let init = null;
        if (is("{")) init = initList();
        return { k: "newarr", el: base, dims, init, line };
      }
      let args = [];
      if (is("(")) { p++; args = argList(")"); }
      else if (is("{")) { p++; args = argList("}"); }
      if (is("{") && lang === "java") fail("Анонимді класс қолдау көрсетілмейді", t0);
      return { k: "new", ty: base, args, line };
    }
    function argList(close) {
      const a = [];
      if (eat(close)) return a;
      do { a.push(is("{") ? initList() : expr()); } while (eat(","));
      expect(close);
      return a;
    }
    function initList() {
      const line = next().line;   // {
      const items = [];
      if (!is("}")) { do { if (is("}")) break; items.push(is("{") ? initList() : expr()); } while (eat(",")); }
      expect("}");
      return { k: "init", items, line };
    }
    function primary() {
      const t = next();
      if (t.k === "num") return { k: "num", t: t.t, v: t.v, line: t.line };
      if (t.k === "str") return { k: "str", v: t.v, line: t.line };
      if (t.k === "chr") return { k: "chr", v: t.v, line: t.line };
      if (t.k === "op" && t.v === "(") { const e = expr(); expect(")"); return e; }
      if (t.k === "op" && t.v === "[") {   // C++ lambda: [&](...) { ... } - қолдау жоқ
        fail("Лямбда өрнектері қолдау көрсетілмейді", t);
      }
      if (t.k === "id") {
        if (t.v === "true" || t.v === "false") return { k: "bool", v: t.v === "true", line: t.line };
        if (t.v === "null" || t.v === "nullptr" || t.v === "NULL") return { k: "null", line: t.line };
        if (t.v === "this") return { k: "this", line: t.line };
        if (t.v === "super") return { k: "super", line: t.line };
        let name = t.v;
        if (name === "std" && is("::")) { p++; name = ident(); }
        if (is("::") && peek(1).k === "id") { p++; const m = ident(); return { k: "scope", cls: name, name: m, line: t.line }; }
        if (is("<") && (name in SEQ || name in MAPS || name in SETS || name === "pair")) {   // make_pair емес, vector<int>(n) сияқты
          p--; const ty = parseType(); expect("("); const args = argList(")"); return { k: "ctor", ty, args, line: t.line };
        }
        return { k: "name", name, line: t.line };
      }
      fail(`Күтілмеген «${t.v || "файл соңы"}»`, t);
    }
    function postfix(e) {
      for (;;) {
        const t = peek();
        if (t.k !== "op") return e;
        if (t.v === "(") { p++; const args = argList(")"); e = { k: "call", f: e, args, line: t.line }; continue; }
        if (t.v === "[") { p++; const i = expr(); expect("]"); e = { k: "index", e, i, line: t.line }; continue; }
        if (t.v === "." || t.v === "->") {
          p++;
          if (is("<")) { p++; while (!is(">")) p++; p++; }   // Collections.<Integer>emptyList()
          const name = ident(); e = { k: "member", e, name, arrow: t.v === "->", line: t.line }; continue;
        }
        if (t.v === "++" || t.v === "--") { p++; e = { k: "post", op: t.v, e, line: t.line }; continue; }
        if (t.v === "::" && e.k === "name") { p++; const m = ident(); e = { k: "scope", cls: e.name, name: m, line: t.line }; continue; }
        return e;
      }
    }

    // ---------------------------------------------------------- Нұсқаулар
    function block() {
      const line = peek().line;
      expect("{");
      const body = [];
      while (!is("}")) { if (peek().k === "eof") fail("«}» жетіспейді"); body.push(stmt()); }
      p++;
      return { k: "block", body, line };
    }
    function declarators(ty, ref0, line, mods) {
      const decls = [];
      const boxed = lastBox;
      const finalDecl = (mods && mods.includes("final")) || lastFinal;
      do {
        let t = ty, ref = ref0;
        while (is("*")) { p++; t = { k: "ptr", to: t }; }
        if (is("&")) { p++; ref = true; }
        if (t === "auto" && is("[")) {   // auto [a, b] = ...
          p++; const names = []; do { names.push(ident()); } while (eat(",")); expect("]");
          expect("="); const init = expr();
          decls.push({ bind: names, ref, init, t, line: peek().line });
          continue;
        }
        const nameTok = peek();
        const name = ident();
        const dims = [];
        while (is("[")) { p++; if (is("]")) { p++; dims.push(null); } else { dims.push(expr()); expect("]"); } }
        if (dims.length && lang === "java") { for (let i = 0; i < dims.length; i++) t = { k: "arr", el: t }; dims.length = 0; }
        let init = null, ctor = null;
        if (eat("=")) init = is("{") ? initList() : expr();
        else if (is("(")) { p++; ctor = argList(")"); }
        else if (is("{")) { const il = initList(); if (dims.length) init = il; else ctor = il.items; }
        decls.push({ name, t, ref, dims, init, ctor, line: nameTok.line, mods, boxed: dims.length ? null : boxed });
        if (lang === "java" && t === "String" && init && init.k === "str" && finalDecl) constStr.set(name, init.v);
      } while (eat(","));
      return { k: "decl", decls, line };
    }
    function stmt() {
      const t = peek();
      if (t.k === "op" && t.v === "{") return block();
      if (t.k === "op" && t.v === ";") { p++; return { k: "empty", line: t.line }; }
      if (t.k === "op" && t.v === "@") { p++; ident(); return stmt(); }
      if (t.k === "id") {
        switch (t.v) {
          case "if": {
            p++; expect("("); const c = expr(); expect(")");
            const a = stmt(); let b = null;
            if (is("else")) { p++; b = stmt(); }
            return { k: "if", c, a, b, line: t.line };
          }
          case "while": { p++; expect("("); const c = expr(); expect(")"); return { k: "while", c, body: stmt(), line: t.line }; }
          case "do": { p++; const body = stmt(); if (!is("while")) fail("do-дан кейін while күтілді"); p++; expect("("); const c = expr(); expect(")"); expect(";"); return { k: "do", c, body, line: t.line, cline: t.line }; }
          case "for": {
            p++; expect("(");
            const save = p;
            const ft = tryType();
            if (ft) {   // for-each?
              const s2 = p;
              let bind = null, name = null;
              if (ft[0] === "auto" && is("[")) { p++; bind = []; do { bind.push(ident()); } while (eat(",")); expect("]"); }
              else name = ident();
              if (is(":")) { p++; const coll = is("{") ? initList() : expr(); expect(")"); return { k: "foreach", t: ft[0], ref: ft[1], name, bind, coll, body: stmt(), line: t.line }; }
              p = s2;
              const init = declarators(ft[0], ft[1], t.line); expect(";");
              const c = is(";") ? null : expr(); expect(";");
              const upd = []; if (!is(")")) { do { upd.push(expr()); } while (eat(",")); } expect(")");
              return { k: "for", init, c, upd, body: stmt(), line: t.line };
            }
            p = save;
            let init = null;
            if (!is(";")) { const es = []; do { es.push(expr()); } while (eat(",")); init = { k: "exprs", es, line: t.line }; }
            expect(";");
            const c = is(";") ? null : expr(); expect(";");
            const upd = []; if (!is(")")) { do { upd.push(expr()); } while (eat(",")); } expect(")");
            return { k: "for", init, c, upd, body: stmt(), line: t.line };
          }
          case "return": { p++; const e = is(";") ? null : (is("{") ? initList() : expr()); expect(";"); return { k: "return", e, line: t.line }; }
          case "break": { p++; expect(";"); return { k: "break", line: t.line }; }
          case "continue": { p++; expect(";"); return { k: "continue", line: t.line }; }
          case "throw": { p++; const e = expr(); expect(";"); return { k: "throw", e, line: t.line }; }
          case "try": {
            p++; const body = block(); const catches = []; let fin = null;
            while (is("catch")) {
              const cl = next().line; expect("(");
              if (is("...")) { p++; expect(")"); catches.push({ all: true, body: block(), line: cl }); continue; }
              if (is(".")) { p += 3; expect(")"); catches.push({ all: true, body: block(), line: cl }); continue; }
              const types = [parseType()];
              while (eat("|")) types.push(parseType());
              if (is("&")) p++;
              const name = peek().k === "id" ? ident() : null;
              expect(")");
              catches.push({ types, name, body: block(), line: cl });
            }
            if (is("finally")) { p++; fin = block(); }
            return { k: "try", body, catches, fin, line: t.line };
          }
          case "switch": {
            p++; expect("("); const e = expr(); expect(")"); expect("{");
            const cases = [];
            while (!is("}")) {
              if (is("case")) { const cl = next().line; const v = expr(); expect(":"); cases.push({ v, body: [], line: cl }); continue; }
              if (is("default")) { const cl = next().line; expect(":"); cases.push({ v: null, body: [], line: cl }); continue; }
              if (!cases.length) fail("case күтілді");
              cases[cases.length - 1].body.push(stmt());
            }
            p++;
            return { k: "switch", e, cases, line: t.line };
          }
          case "using": case "import": case "package": { while (!is(";")) p++; p++; return { k: "empty", line: t.line }; }
          case "class": case "struct": case "interface": fail("Функция ішіндегі класс қолдау көрсетілмейді");
        }
        const save = p;
        const mods = [];
        while (peek().k === "id" && (peek().v === "final" || peek().v === "const" || peek().v === "static")) mods.push(next().v);
        const ft = tryType();
        if (ft) { const d = declarators(ft[0], ft[1], t.line, mods); expect(";"); return d; }
        p = save;
      }
      const e = expr();
      expect(";");
      return { k: "expr", e, line: t.line };
    }

    // ---------------------------------------------------------- Жоғарғы деңгей
    function params() {
      expect("(");
      const ps = [];
      if (is("void") && is(")", 1)) p++;
      if (!is(")")) {
        do {
          if (is("...")) fail("Айнымалы аргументтер қолдау көрсетілмейді");
          while (peek().k === "id" && (peek().v === "final" || peek().v === "const")) p++;
          let t = parseType(); let ref = false; const boxed = lastBox;
          if (is("&")) { p++; ref = true; }
          if (is("&&")) { p++; ref = true; }
          const name = peek().k === "id" ? ident() : "_";
          let arr = false;
          while (is("[")) { p++; while (!is("]")) p++; p++; arr = true; }
          if (arr) t = lang === "cpp" ? { k: "ptr", to: t } : { k: "arr", el: t };
          let def = null;
          if (eat("=")) def = expr();
          ps.push({ t, ref, name, def, boxed: arr ? null : boxed });
        } while (eat(","));
      }
      expect(")");
      return ps;
    }
    function funcRest(ret, name, line, mods, cls) {
      const ps = params();
      const f = { k: "func", ret, name, params: ps, line, isStatic: mods.includes("static"), isVirtual: mods.includes("virtual"), isPrivate: mods.includes("private"), cls, isAbstract: mods.includes("abstract"), isConst: false };
      while (peek().k === "id" && (peek().v === "const" || peek().v === "override" || peek().v === "final" || peek().v === "noexcept")) { if (next().v === "const") f.isConst = true; }
      if (is("throws")) { p++; do { parseType(); } while (eat(",")); }
      if (is("=") && peek(1).k === "num") { p += 2; expect(";"); f.isAbstract = true; f.body = null; return f; }
      if (is("=") && (is("default", 1) || is("delete", 1))) { p += 2; expect(";"); f.body = null; f.isDefault = true; return f; }
      if (is(":") && cls) {   // C++ инициализация тізімі
        p++; f.initList = [];
        do { const n = ident(); let args; if (is("(")) { p++; args = argList(")"); } else { p++; args = argList("}"); } f.initList.push({ name: n, args }); } while (eat(","));
      }
      if (eat(";")) { f.body = null; return f; }
      f.body = block();
      return f;
    }
    function classDecl(kw, line) {
      const name = ident();
      known.add(name);
      const c = { k: "class", name, base: null, ifaces: [], isIface: kw === "interface", isStruct: kw === "struct", fields: [], methods: [], ctors: [], dtor: null, statics: [], line, inits: [] };
      if (kw === "enum") fail("enum қолдау көрсетілмейді");
      if (is("<")) fail("Шаблон класстар қолдау көрсетілмейді");
      if (is(":")) { p++; do { while (peek().k === "id" && /^(public|private|protected|virtual)$/.test(peek().v)) p++; const b = ident(); if (!c.base) c.base = b; else c.ifaces.push(b); } while (eat(",")); }
      if (is("extends")) { p++; const b = ident(); if (is("<")) { p++; while (!is(">")) p++; p++; } if (c.isIface) c.ifaces.push(b); else c.base = b; while (eat(",")) c.ifaces.push(ident()); }
      if (is("implements")) { p++; do { c.ifaces.push(ident()); if (is("<")) { p++; while (!is(">")) p++; p++; } } while (eat(",")); }
      expect("{");
      let access = kw === "struct" || lang === "java" ? "public" : "private";
      while (!is("}")) {
        if (peek().k === "eof") fail("Класс жабылмаған");
        if (eat(";")) continue;
        if (is("@")) { p++; ident(); continue; }
        if (peek().k === "id" && /^(public|private|protected)$/.test(peek().v) && is(":", 1)) { access = next().v; p++; continue; }
        if (lang === "java" && is("static") && is("{", 1)) { p++; c.statics.push(block()); continue; }
        if (lang === "java" && is("{")) { c.inits.push(block()); continue; }
        if (lang === "cpp" && is("friend")) {   // friend функция: класстан тыс еркін функция ретінде
          const fl = peek().line; p++;
          if (is("class") || is("struct")) { while (!is(";")) p++; p++; continue; }
          const ft = parseType(); let fref = false;
          if (is("&")) { p++; fref = true; }
          const fname = is("operator") ? (p++, opName()) : ident();
          const f = funcRest(ft, fname, fl, [], null); f.retRef = fref;
          if (f.body) prog.funcs.push(f);
          continue;
        }
        const mods = [];
        while (peek().k === "id" && MODS.has(peek().v) && !(peek().v === "unsigned" || peek().v === "signed")) mods.push(next().v);
        if (lang === "cpp" && access === "private") mods.push("private");
        const ml = peek().line;
        if (peek().k === "id" && /^(class|struct|interface|enum)$/.test(peek().v)) { const kk = next().v; nested.push(classDecl(kk, ml)); if (lang === "cpp") eat(";"); continue; }
        if (is("~")) { p++; ident(); const f = funcRest(null, "~" + name, ml, mods, name); c.dtor = f; continue; }
        if (peek().k === "id" && peek().v === name && is("(", 1)) { p++; const f = funcRest(null, name, ml, mods, name); f.isCtor = true; c.ctors.push(f); continue; }
        if (is("<")) fail("Шаблон әдістер қолдау көрсетілмейді");
        const t = parseType();
        let ref = false;
        if (is("&")) { p++; ref = true; }
        if (is("operator")) { p++; const f = funcRest(t, opName(), ml, mods, name); f.retRef = ref; c.methods.push(f); continue; }
        const nm = peek();
        const n = ident();
        if (is("(")) { const f = funcRest(t, n, ml, mods, name); f.retRef = ref; if (c.isIface && !f.body && !f.isStatic) f.isAbstract = true; c.methods.push(f); continue; }
        p--;
        const d = declarators(t, ref, nm.line, mods); expect(";");
        for (const x of d.decls) c.fields.push(Object.assign(x, { isStatic: mods.includes("static"), isFinal: mods.includes("final") || mods.includes("const") }));
      }
      p++;
      if (lang === "cpp") expect(";");
      return c;
    }
    const nested = [], outside = [], statDefs = [];
    const prog = { classes: [], funcs: [], globals: [], lang };
    while (peek().k !== "eof") {
      if (eat(";")) continue;
      if (is("@")) { p++; ident(); continue; }
      if (peek().k === "id" && /^(using|import|package)$/.test(peek().v)) { while (!is(";")) p++; p++; continue; }
      if (is("template")) fail("Шаблондар (template) қолдау көрсетілмейді");
      const mods = [];
      while (peek().k === "id" && MODS.has(peek().v) && !(peek().v === "unsigned" || peek().v === "signed")) mods.push(next().v);
      const line = peek().line;
      if (peek().k === "id" && /^(class|struct|interface|enum)$/.test(peek().v)) { const kw = next().v; prog.classes.push(classDecl(kw, line)); continue; }
      if (lang === "java") fail("Java-да класстан тыс код болмайды");
      if (peek().k === "id" && known.has(peek().v) && is("::", 1) && (is("~", 2) || (peek(2).k === "id" && peek(2).v === peek().v && is("(", 3)))) {
        const cn = next().v; p++;
        const dtor = eat("~"); const mn = ident();
        const f = funcRest(null, (dtor ? "~" : "") + mn, line, mods, cn);
        if (!dtor) f.isCtor = true;
        outside.push({ cls: cn, f, dtor, ctor: !dtor });
        continue;
      }
      const t = parseType(); let ref = false;
      if (is("&")) { p++; ref = true; }
      if (is("operator")) { p++; const f = funcRest(t, opName(), line, mods, null); f.retRef = ref; if (f.body) prog.funcs.push(f); continue; }
      const n = ident();
      if (is("::") && known.has(n)) {
        p++;
        const mn = is("operator") ? (p++, opName()) : ident();
        if (is("(")) { const f = funcRest(t, mn, line, mods, n); f.retRef = ref; outside.push({ cls: n, f }); continue; }
        p--;
        const d = declarators(t, ref, line, mods); expect(";");
        statDefs.push({ cls: n, d });
        continue;
      }
      if (is("(")) { const f = funcRest(t, n, line, mods, null); f.retRef = ref; prog.funcs.push(f); continue; }
      p--;
      const d = declarators(t, ref, line, mods); expect(";");
      prog.globals.push(d);
    }
    prog.classes.push(...nested);
    const byName = new Map(prog.classes.map((c) => [c.name, c]));
    for (const o of outside) {   // класстан тыс анықтамалар: A::f() { ... }
      const c = byName.get(o.cls);
      if (!c) fail(`Белгісіз класс: ${o.cls}`);
      if (o.dtor) { c.dtor = Object.assign(c.dtor || {}, o.f, { isVirtual: c.dtor ? c.dtor.isVirtual : false }); continue; }
      const list = o.ctor ? c.ctors : c.methods;
      const decl = list.find((m) => m.name === o.f.name && m.params.length === o.f.params.length && !m.body);
      if (decl) { decl.body = o.f.body; decl.initList = o.f.initList || decl.initList; decl.params = o.f.params; }
      else list.push(o.f);
    }
    for (const sd of statDefs) {   // int A::count = 0;
      const c = byName.get(sd.cls);
      for (const x of sd.d.decls) { const f = c && c.fields.find((ff) => ff.name === x.name && ff.isStatic); if (f) { f.init = x.init; if (x.dims && x.dims.length) f.dims = x.dims; } }
    }
    return prog;
  }

  // ================================================================ Орындау
  let OID = 0;
  class Cell { constructor(t, v, name) { this.t = t; this.v = v; this.name = name; } }
  class Arr { constructor(el, n, mk, label) { this.id = ++OID; this.el = el; this.cells = []; for (let i = 0; i < n; i++) this.cells.push(new Cell(el, mk(i))); this.label = label || ""; } }
  class Obj { constructor(cls) { this.id = ++OID; this.cls = cls; this.vcls = cls; this.f = new Map(); this.heap = false; this.alive = true; this.label = ""; } }
  class JStr { constructor(s) { this.s = s; this.id = ++OID; } }
  class Seq { constructor(flavor, el) { this.id = ++OID; this.flavor = flavor; this.el = el; this.cells = []; this.label = ""; } }
  class MapO { constructor(sorted, key, val, hash) { this.id = ++OID; this.sorted = sorted; this.key = key; this.val = val; this.m = new Map(); this.hash = hash; this.cap = 16; this.label = ""; } }
  class SetO { constructor(sorted, el, hash) { this.id = ++OID; this.sorted = sorted; this.el = el; this.m = new Map(); this.hash = hash; this.cap = 16; this.label = ""; } }
  class Pair { constructor(ta, a, tb, b) { this.first = new Cell(ta, a, "first"); this.second = new Cell(tb, b, "second"); } }
  class SB { constructor(s) { this.id = ++OID; this.s = s; } }
  const V = (t, v) => ({ t, v });
  function alias(base, t, name) {   // C++ сілтеме: өз статикалық типі бар екінші ат
    while (base && base.isAlias) base = base.base;
    return { isAlias: true, base, name, t: t === "auto" || !t ? base.t : t, get v() { return base.v; }, set v(x) { base.v = x; } };
  }

  function jHash(v) {   // Java hashCode: Integer, Long, String, Character
    if (typeof v === "number") return v | 0;
    if (typeof v === "bigint") return Number(BigInt.asIntN(32, v ^ (v >> 32n)));
    if (typeof v === "string") { let h = 0; for (let i = 0; i < v.length; i++) h = (Math.imul(h, 31) + v.charCodeAt(i)) | 0; return h; }
    if (typeof v === "boolean") return v ? 1231 : 1237;
    return 0;
  }

  // C++ cout: double %g (6 мәнді цифр) не fixed
  function fmtG(x, prec) {
    if (Number.isNaN(x)) return x < 0 ? "-nan" : "nan";
    if (!Number.isFinite(x)) return x < 0 ? "-inf" : "inf";
    if (x === 0) return Object.is(x, -0) ? "-0" : "0";
    const P = prec === 0 ? 1 : prec;
    const [m, e] = x.toExponential(P - 1).split("e");
    const X = parseInt(e, 10);
    if (X < -4 || X >= P) {
      let mm = m.includes(".") ? m.replace(/0+$/, "").replace(/\.$/, "") : m;
      return mm + "e" + (X < 0 ? "-" : "+") + String(Math.abs(X)).padStart(2, "0");
    }
    let s = x.toFixed(Math.max(0, P - 1 - X));
    if (s.includes(".")) s = s.replace(/0+$/, "").replace(/\.$/, "");
    return s;
  }
  function jDouble(x) {
    if (Number.isNaN(x)) return "NaN";
    if (x === Infinity) return "Infinity";
    if (x === -Infinity) return "-Infinity";
    if (x === 0) return Object.is(x, -0) ? "-0.0" : "0.0";
    const a = Math.abs(x);
    if (a >= 1e-3 && a < 1e7) { let s = String(x); if (s.includes("e")) s = x.toFixed(20).replace(/0+$/, ""); if (!s.includes(".")) s += ".0"; return s; }
    let [m, e] = x.toExponential().split("e");
    if (!m.includes(".")) m += ".0";
    return m + "E" + parseInt(e, 10);
  }
  function jFormat(fmt, args, lang) {   // printf / String.format: %d %s %f %c %b %x %n %%
    let ai = 0, out = "";
    for (let i = 0; i < fmt.length; i++) {
      const c = fmt[i];
      if (c !== "%") { out += c; continue; }
      const m = /^%([-+ 0#,]*)(\d+)?(?:\.(\d+))?(l{0,2}|h)?([dsfcbxXneEgi%])/.exec(fmt.slice(i));
      if (!m) throw new XErr("unsupported", `Пішім қолдау көрсетілмейді: ${fmt.slice(i, i + 4)}`);
      i += m[0].length - 1;
      const [, flags, w, pr, , conv] = m;
      if (conv === "%") { out += "%"; continue; }
      if (conv === "n") { out += "\n"; continue; }
      const a = args[ai++];
      let s;
      switch (conv) {
        case "d": case "i": s = String(a.v); if (flags.includes(",")) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ","); if (flags.includes("+") && !s.startsWith("-")) s = "+" + s; break;
        case "f": s = Number(a.v).toFixed(pr === undefined ? 6 : +pr); if (flags.includes("+") && Number(a.v) >= 0) s = "+" + s; break;
        case "e": case "E": s = Number(a.v).toExponential(pr === undefined ? 6 : +pr).replace(/e([+-])(\d)$/, "e$10$2"); if (conv === "E") s = s.toUpperCase(); break;
        case "c": s = String.fromCharCode(Number(a.v)); break;
        case "b": s = String(!!a.v); break;
        case "x": case "X": s = (Number(a.v) >>> 0).toString(16); if (conv === "X") s = s.toUpperCase(); break;
        case "s": s = a.t === "String" ? (a.v ? a.v.s : "null") : a.t === "string" ? a.v : (a.str !== undefined ? a.str : String(a.v)); if (pr !== undefined) s = s.slice(0, +pr); break;
        case "g": s = fmtG(Number(a.v), pr === undefined ? 6 : +pr); break;
      }
      if (w) { const W = +w; if (flags.includes("-")) s = s.padEnd(W); else if (flags.includes("0") && conv !== "s") { const neg = s.startsWith("-"); s = (neg ? "-" : "") + s.replace("-", "").padStart(W - (neg ? 1 : 0), "0"); } else s = s.padStart(W); }
      out += s;
    }
    return out;
  }

  function Machine(prog, opts) {
    const lang = prog.lang, J = lang === "java";
    const M = this;
    const maxSteps = opts.maxSteps || 2e6, traceCap = opts.traceCap || 3000;
    const input = opts.input || "";
    let inPos = 0;
    let outBuf = "", steps = 0, ops = 0;
    const trace = opts.trace ? [] : null;
    let notes = [];
    const frames = [];
    const classes = new Map();
    const funcs = new Map();
    const globals = new Map();
    const heap = new Set();   // C++ new-мен жасалған (тірі) нысандар мен массивтер
    const internPool = new Map();
    let cfmt = { prec: 6, fixed: false, boolalpha: false, width: 0 };
    const MAXDEPTH = opts.maxDepth || 3000;

    for (const c of prog.classes) classes.set(c.name, Object.assign(c, { st: new Map(), inited: false }));
    for (const f of prog.funcs) { if (!funcs.has(f.name)) funcs.set(f.name, []); funcs.get(f.name).push(f); }

    const err = (kind, msg, line) => new XErr(kind, msg, line);
    const ub = (msg, line) => err("ub", msg, line);

    // ------------------------------------------------------------ Мәндер
    const zero = (t) => {
      if (t === "int" || t === "short" || t === "byte" || t === "char") return 0;
      if (t === "long") return 0n;
      if (t === "double") return 0;
      if (t === "bool") return false;
      if (t === "string") return "";
      if (t === "String") return null;
      if (typeof t === "object") {
        if (t.k === "ptr" || t.k === "arr" || t.k === "cls" || t.k === "sb" || t.k === "scanner") return null;
        if (J) return null;
        if (t.k === "seq") return new Seq(t.flavor, t.el);
        if (t.k === "map") return new MapO(t.sorted, t.key, t.val, false);
        if (t.k === "set") return new SetO(t.sorted, t.el, false);
        if (t.k === "pair") return new Pair(t.a, zero(t.a), t.b, zero(t.b));
      }
      return null;
    };
    const jstr = (s) => new JStr(s);
    const intern = (s) => { if (!internPool.has(s)) internPool.set(s, new JStr(s)); return internPool.get(s); };
    function promote(a, b) {
      if (a === "double" || b === "double") return "double";
      if (a === "long" || b === "long") return "long";
      return "int";
    }
    function num(x) {   // мәнді JS санына
      if (typeof x === "bigint") return Number(x);
      if (typeof x === "boolean") return x ? 1 : 0;
      return x;
    }
    function conv(v, from, to, line) {
      if (from === to) return v;
      switch (to) {
        case "int": case "short": case "byte": case "char": {
          let n;
          if (typeof v === "bigint") n = Number(BigInt.asIntN(32, v));
          else if (typeof v === "boolean") n = v ? 1 : 0;
          else if (from === "double") { if (Number.isNaN(v)) n = 0; else if (J) n = v >= 2147483647 ? 2147483647 : v <= -2147483648 ? -2147483648 : Math.trunc(v); else n = Math.trunc(v) | 0; }
          else if (typeof v === "number") n = v;
          else throw err("runtime", `${tStr(from)} мәнін ${to} типіне түрлендіру мүмкін емес`, line);
          n = n | 0;
          if (to === "short") n = (n << 16) >> 16;
          if (to === "byte") n = (n << 24) >> 24;
          if (to === "char") n = J ? n & 0xffff : (n << 24) >> 24;
          return n;
        }
        case "long":
          if (typeof v === "bigint") return v;
          if (typeof v === "boolean") return v ? 1n : 0n;
          if (from === "double") { if (Number.isNaN(v)) return 0n; if (J) { if (v >= 9223372036854775807) return 9223372036854775807n; if (v <= -9223372036854775808) return -9223372036854775808n; } return BigInt.asIntN(64, BigInt(Math.trunc(v))); }
          return BigInt(v);
        case "double": return num(v);
        case "bool": if (typeof v === "boolean") return v; if (typeof v === "number" || typeof v === "bigint") return v != 0; if (v && v.base) return true; return v !== null && v !== undefined;
        case "string": if (typeof v === "string") return v; if (typeof v === "number" && from === "char") return String.fromCharCode(v); if (v instanceof JStr) return v.s; return v;
        case "String": if (typeof v === "string") return intern(v); return v;
        case "auto": return v;
      }
      if (to && to.k === "ptr" && v === 0) return null;
      return v;
    }
    const cloneVal = (t, v) => {   // C++ мәндік көшіру
      if (J || v === null || v === undefined) return v;
      if (v instanceof Seq) { const s = new Seq(v.flavor, v.el); s.cells = v.cells.map((c) => new Cell(c.t, cloneVal(c.t, c.v))); return s; }
      if (v instanceof MapO) { const m = new MapO(v.sorted, v.key, v.val, false); for (const [k, c] of v.m) m.m.set(k, new Cell(c.t, cloneVal(c.t, c.v))); m.keys = v.keys; return m; }
      if (v instanceof SetO) { const m = new SetO(v.sorted, v.el, false); for (const [k, x] of v.m) m.m.set(k, x); return m; }
      if (v instanceof Pair) return new Pair(v.first.t, cloneVal(v.first.t, v.first.v), v.second.t, cloneVal(v.second.t, v.second.v));
      return v;
    };

    // ------------------------------------------------------------ Шығыс
    function show(val, forCout) {   // тіл басатындай мәтін
      const { t, v } = val;
      if (J) {
        if (t === "String") return v === null ? "null" : v.s;
        if (t === "char") return String.fromCharCode(v);
        if (t === "bool") return String(v);
        if (t === "double") return jDouble(v);
        if (t === "int" || t === "short" || t === "byte" || t === "long") return String(v);
        if (v === null) return "null";
        if (v instanceof SB) return v.s;
        if (v instanceof Seq) return "[" + v.cells.map((c) => show(V(c.t, c.v))).join(", ") + "]";
        if (v instanceof MapO) return "{" + mapEntries(v).map(([k, c]) => show(V(v.key, k)) + "=" + show(V(c.t, c.v))).join(", ") + "}";
        if (v instanceof SetO) return "[" + setItems(v).map((k) => show(V(v.el, k))).join(", ") + "]";
        if (v instanceof Pair) return show(V(v.first.t, v.first.v)) + "=" + show(V(v.second.t, v.second.v));
        if (v instanceof Obj) {
          const m = findMethod(v.cls, "toString", 0, true);
          if (m) return show(callMethod(m.f, m.cls, v, [], frames.length ? frames[frames.length - 1].line : 0));
          if (v.msg !== undefined) return v.cls + (v.msg === null ? "" : ": " + v.msg.s);
          throw err("unsupported", `${v.cls} нысанын басу: toString() анықталмаған (нақты Java «${v.cls}@...» хэш-код басады)`);
        }
        if (v instanceof Arr) throw err("unsupported", "Массивті тікелей басу: Java «[I@...» сияқты адрес басады. Arrays.toString қолдан");
        return String(v);
      }
      if (t === "string") return v;
      if (t === "String") return v ? v.s : "";
      if (t === "char") return String.fromCharCode(v & 0xff);
      if (t === "bool") return cfmt.boolalpha ? String(v) : v ? "1" : "0";
      if (t === "double") return cfmt.fixed ? Number(v).toFixed(cfmt.prec) : fmtG(v, cfmt.prec);
      if (t === "int" || t === "short" || t === "byte" || t === "long") return String(v);
      if (t && t.k === "ptr") {
        if (t.to === "char" && v && v.base instanceof Arr) { let s = ""; for (let i = v.i; i < v.base.cells.length && v.base.cells[i].v !== 0; i++) s += String.fromCharCode(v.base.cells[i].v); return s; }
        throw err("unsupported", "Көрсеткішті басу: нақты бағдарлама жад адресін (0x7ff...) басады, ол әр іске қосуда әртүрлі");
      }
      return String(v);
    }
    const write = (s) => { outBuf += s; if (outBuf.length > 200000) throw err("limit", "Шығыс тым ұзын (200 000 таңбадан көп)"); };

    // ------------------------------------------------------------ Қадам және трасса
    function dval(t, v, depth) {   // debugger үшін мән сипаттамасы
      depth = depth || 0;
      if (v === undefined) return { s: "?" };
      if (t === "char") return { s: v === 0 && !J ? "'\\0'" : `'${String.fromCharCode(J ? v : v & 0xff)}'` };
      if (t === "bool") return { s: String(v) };
      if (t === "double") return { s: J ? jDouble(v) : fmtG(v, 6) };
      if (t === "string") return { s: JSON.stringify(v) };
      if (t === "String") return v === null ? { s: "null" } : { s: JSON.stringify(v.s), ref: J ? v.id : 0, kind: "str" };
      if (typeof t === "string") return { s: String(v) };
      if (v === null) return { s: J ? "null" : "nullptr", kind: "null" };
      if (t.k === "ptr") {
        if (v.base instanceof Arr) return { s: `&${v.base.label || "#" + v.base.id}[${v.i}]`, kind: "ptr", to: v.base.id, idx: v.i };
        if (v.base instanceof Cell) {
          if (v.base.v instanceof Obj) return { s: `→ ${v.base.v.label || v.base.v.cls + "#" + v.base.v.id}`, kind: "ptr", to: v.base.v.id };
          return { s: `&${v.base.name || "?"}`, kind: "ptr", toCell: v.base.name };
        }
        return { s: "?" };
      }
      if (v instanceof Arr) {
        if (depth > 1) return { s: `#${v.id}`, ref: v.id };
        const items = v.cells.map((c) => dval(c.t, c.v, depth + 1).s);
        return J || depth ? { s: `[${items.join(", ")}]`, kind: "arr", ref: v.id, items } : { s: `[${items.join(", ")}]`, kind: "arr", items, id: v.id };
      }
      if (v instanceof Seq) { const items = v.cells.map((c) => dval(c.t, c.v, depth + 1).s); return { s: `[${items.join(", ")}]`, kind: "arr", items, ref: J ? v.id : 0, id: v.id }; }
      if (v instanceof MapO) { const items = mapEntries(v).map(([k, c]) => `${dval(v.key, k).s}: ${dval(c.t, c.v, depth + 1).s}`); return { s: `{${items.join(", ")}}`, kind: "map", items, ref: J ? v.id : 0 }; }
      if (v instanceof SetO) { const items = setItems(v).map((k) => dval(v.el, k).s); return { s: `{${items.join(", ")}}`, kind: "map", items, ref: J ? v.id : 0 }; }
      if (v instanceof Pair) return { s: `(${dval(v.first.t, v.first.v).s}, ${dval(v.second.t, v.second.v).s})` };
      if (v instanceof SB) return { s: JSON.stringify(v.s), ref: v.id, kind: "str" };
      if (v instanceof Obj) {
        if (J || v.heap || depth) return { s: `${v.cls}#${v.id}`, ref: v.id, kind: "obj" };
        return { s: `${v.cls} {${[...v.f].map(([k, c]) => `${k.split(".").pop()}: ${dval(c.t, c.v, depth + 1).s}`).join(", ")}}`, kind: "obj", fields: fieldsOf(v, depth), id: v.id, cls: v.cls };
      }
      return { s: String(v) };
    }
    function fieldsOf(o, depth) { return [...o.f].map(([k, c]) => Object.assign({ n: k.split(".").pop(), owner: k.split(".")[0], t: tStr(c.t) }, dval(c.t, c.v, (depth || 0) + 1))); }
    function snapshot(line) {
      const fr = frames.map((f) => {
        const vars = [];
        const chain = [];
        for (let s = f.cur || f.scope; s && s.frame === f; s = s.parent) chain.unshift(s);
        for (const s of chain) for (const [n, c] of s.vars) {
          const d = dval(c.t, c.v);
          vars.push(Object.assign({ n, t: tStr(c.t) + (s.refs && s.refs.has(n) ? "&" : ""), alias: s.refs && s.refs.has(n) ? s.refs.get(n) : undefined }, d));
        }
        return { fn: f.name, line: f.line, vars, self: f.self ? f.self.id : 0, cls: f.self ? f.self.cls : "" };
      });
      // үйінді: Java - кадрлардан жететін нысандар; C++ - new-мен жасалған тірі нысандар
      const hp = [];
      const seen = new Set();
      const visit = (v) => {
        if (!v || typeof v !== "object" || seen.has(v.id)) return;
        if (v instanceof Obj || v instanceof Arr || v instanceof Seq || v instanceof JStr || v instanceof SB || v instanceof MapO || v instanceof SetO) {
          if (!(J || v.heap)) return;
          seen.add(v.id);
          if (v instanceof Obj) { hp.push({ id: v.id, kind: "obj", cls: v.cls, fields: fieldsOf(v), alive: v.alive }); for (const c of v.f.values()) visit(c.v); }
          else if (v instanceof Arr) { hp.push({ id: v.id, kind: "arr", t: tStr(v.el) + "[" + v.cells.length + "]", items: v.cells.map((c) => dval(c.t, c.v, 2).s) }); for (const c of v.cells) visit(c.v); }
          else if (v instanceof Seq) { hp.push({ id: v.id, kind: "arr", t: v.flavor + "<" + tStr(v.el) + ">", items: v.cells.map((c) => dval(c.t, c.v, 2).s) }); for (const c of v.cells) visit(c.v); }
          else if (v instanceof JStr) hp.push({ id: v.id, kind: "str", s: JSON.stringify(v.s), pool: internPool.get(v.s) === v });
          else if (v instanceof SB) hp.push({ id: v.id, kind: "str", s: JSON.stringify(v.s), cls: "StringBuilder" });
          else hp.push({ id: v.id, kind: "map", items: dval(v instanceof MapO ? { k: "map", key: v.key, val: v.val } : { k: "set", el: v.el }, v).items });
        }
      };
      if (J) {
        for (const f of frames) { for (let s = f.cur || f.scope; s && s.frame === f; s = s.parent) for (const c of s.vars.values()) visit(c.v); if (f.self) visit(f.self); }
        for (const c of classes.values()) for (const cell of c.st.values()) visit(cell.v);
      } else for (const o of heap) { o.alive !== false && visit(o); }
      const snap = { line, fr, heap: hp, out: outBuf, notes };
      notes = [];
      return snap;
    }
    function tick(line, scope) {
      steps++;
      if (steps > maxSteps) throw err("limit", `Операция шегі асты (${maxSteps}): шексіз цикл не тым баяу алгоритм`, line);
      if (frames.length) { const f = frames[frames.length - 1]; f.line = line; if (scope && scope.frame === f) f.cur = scope; }
      if (trace && trace.length < traceCap) trace.push(snapshot(line));
    }
    const note = (s) => { if (trace) notes.push(s); };

    // ------------------------------------------------------------ Аймақтар
    class Scope {
      constructor(parent, frame) { this.parent = parent; this.frame = frame; this.vars = new Map(); this.owned = null; this.refs = null; }
    }
    function lookup(scope, name) {
      for (let s = scope; s; s = s.parent) { const c = s.vars.get(name); if (c) return c; }
      return null;
    }
    function declare(scope, name, cell, line) {
      if (scope.vars.has(name) && scope.parent !== null) throw err("runtime", `«${name}» бұл аймақта бұрын жарияланған`, line);
      scope.vars.set(name, cell);
      cell.name = name;
      if (cell.v && typeof cell.v === "object" && "label" in cell.v && !cell.v.label) cell.v.label = name;
      return cell;
    }
    function exitScope(scope) {   // C++: жергілікті нысандардың деструкторлары кері ретпен; жергілікті ұяшықтар «өледі»
      if (scope.owned) for (let i = scope.owned.length - 1; i >= 0; i--) destroy(scope.owned[i], 0);
      if (!J) for (const c of scope.vars.values()) if (c instanceof Cell && !c.keep && !c.dead) c.dead = "stack";
    }

    // ------------------------------------------------------------ Класстар
    const cls = (n) => classes.get(n);
    function chain(n) { const r = []; for (let c = cls(n); c; c = c.base ? cls(c.base) : null) r.push(c); return r; }
    function isSub(a, b) {   // a класы b-ның ұрпағы ма (интерфейстер де)
      if (a === b) return true;
      if (J && JEXC[a] !== undefined) { for (let x = a; x; x = JEXC[x]) if (x === b) return true; return b === "Object"; }
      if (!J && CEXC[a] !== undefined) { for (let x = a; x; x = CEXC[x]) if (x === b) return true; return false; }
      const c = cls(a);
      if (!c) return b === "Object";
      if (c.base && isSub(c.base, b)) return true;
      for (const i of c.ifaces) if (isSub(i, b)) return true;
      if (J && !c.base && c.isIface === false && JEXC[b] === undefined && b === "Object") return true;
      if (c.base && JEXC[c.base] !== undefined) { for (let x = c.base; x; x = JEXC[x]) if (x === b) return true; }
      return b === "Object";
    }
    function ensureInit(n, line) {
      const c = cls(n);
      if (!c || c.inited) return;
      c.inited = true;
      if (c.base) ensureInit(c.base, line);
      const fr = pushFrame(`<clinit> ${n}`, null, n, line);
      try {
        for (const f of c.fields) if (f.isStatic) {
          const cell = new Cell(f.t, zero(f.t), f.name);
          c.st.set(f.name, cell);
        }
        for (const f of c.fields) if (f.isStatic) {
          const cell = c.st.get(f.name);
          if (f.init) cell.v = initValue(f.t, f.init, fr.scope, f.line, f.dims);
          else if (f.dims && f.dims.length && !J) cell.v = mkCArr(f.t, f.dims, null, fr.scope, f.line).v, cell.t = mkCArr(f.t, f.dims, null, fr.scope, f.line).t;
        }
        for (const b of c.statics) execBlock(b, fr.scope);
      } finally { popFrame(); }
    }
    function sameSig(a, b) {
      if (a.params.length !== b.params.length) return false;
      return a.params.every((x, i) => tStr(x.t) === tStr(b.params[i].t));
    }
    function score(params, args) {   // overload: аргумент типтеріне сәйкестік ұпайы (-1 = сәйкес емес)
      if (params.length !== args.length) { if (params.length > args.length && params.slice(args.length).every((q) => q.def)) { /* әдепкі мәндер */ } else return -1; }
      let s = 0;
      for (let i = 0; i < args.length; i++) {
        const pt = params[i].t, at = args[i].t;
        const ps = tStr(pt), as = tStr(at);
        if (J && typeof pt === "string" && (!!params[i].boxed) !== (args[i].box !== undefined)) {   // орау/ашу - 2-кезең: тек 1-кезеңде (кеңейту) нұсқа болмаса
          if (ps === as) { s += 0.5; continue; }
          if (params[i].boxed) return -1;   // int → Long орауға болмайды
          const o2 = { byte: 1, short: 2, char: 2, int: 3, long: 4, double: 6 };
          if (pt in o2 && at in o2 && o2[at] < o2[pt]) { s += 0.4; continue; }
          return -1;
        }
        if (ps === as) { s += 10; continue; }
        if (typeof pt === "string" && typeof at === "string") {
          const ord = { byte: 1, short: 2, char: 2, int: 3, long: 4, double: 6 };
          if (pt === "bool" || at === "bool") { if (!J && isNumT(pt) && isNumT(at)) { s += 1; continue; } return -1; }
          if (pt in ord && at in ord) {
            if (J) { if (ord[at] < ord[pt] && !(at === "char" && pt === "short")) { s += 8 - (ord[pt] - ord[at]); continue; } return -1; }
            s += ord[at] <= ord[pt] ? (at === "char" || at === "short" ? (pt === "int" ? 9 : 4) : 5) : 2; continue;
          }
          if ((pt === "String" || pt === "string") && (at === "String" || at === "string")) { s += 9; continue; }
          return -1;
        }
        if (pt && pt.k === "cls" && (at === "String" || at === "null")) { if (pt.name === "Object" || at === "null") { s += 1; continue; } }
        if (pt && pt.k === "cls" && at && at.k === "cls") { if (isSub(at.name, pt.name)) { s += 9 - Math.min(5, depthTo(at.name, pt.name)); continue; } return -1; }
        if (pt && pt.k === "ptr" && at && at.k === "ptr" && pt.to.k === "cls" && at.to && at.to.k === "cls") { if (isSub(at.to.name, pt.to.name)) { s += 8; continue; } return -1; }
        if (pt && typeof pt === "object" && at === "null") { s += 5; continue; }
        if (pt && pt.k === "ptr" && at && at.k === "arr") { s += 9; continue; }
        if (pt && pt.k === "cls" && pt.name === "Object") { s += J && typeof at === "string" && args[i].box === undefined ? 0.3 : 1; continue; }   // қарапайым мән → Object: орау керек (2-кезең)
        s += 3;
      }
      return s;
    }
    const depthTo = (a, b) => { let d = 0; for (let x = a; x && x !== b; x = cls(x) ? cls(x).base : null) d++; return d; };
    function pick(cands, args, what, line) {
      let best = null, bs = -1, tie = false;
      for (const c of cands) { const s = score(c.f.params, args); if (s > bs) { best = c; bs = s; tie = false; } else if (s === bs && s >= 0) tie = true; }
      if (!best || bs < 0) throw err("runtime", `${what}: сәйкес нұсқа табылмады (${args.map((a) => tStr(a.t)).join(", ")})`, line);
      return best;
    }
    function findMethod(cn, name, nargs, quiet) {
      for (const c of chain(cn)) for (const f of c.methods) if (f.name === name && (nargs < 0 || f.params.length === nargs)) return { f, cls: c.name };
      if (!quiet) return null;
      return null;
    }
    function methodsNamed(cn, name) {   // статикалық түрден жоғары: ең жақын класс жеңеді (C++ жасыру ережесі)
      const out = [];
      for (const c of chain(cn)) {
        const here = c.methods.filter((f) => f.name === name).map((f) => ({ f, cls: c.name }));
        if (here.length) { out.push(...here); if (!J) return out; }
        if (J) for (const i of c.ifaces) for (const ic of chain(i)) for (const f of ic.methods) if (f.name === name && f.body) out.push({ f, cls: ic.name });
      }
      if (J) { for (const c of chain(cn)) for (const i of c.ifaces) for (const ic of chain(i)) for (const f of ic.methods) if (f.name === name && !f.body && !out.some((o) => sameSig(o.f, f))) out.push({ f, cls: ic.name }); }
      return out;
    }
    function isVirtual(clsName, f) {   // C++: базада virtual деп жарияланған ба
      if (f.isVirtual) return true;
      for (const c of chain(clsName)) for (const g of c.methods) if (g.name === f.name && g.isVirtual && sameSig(g, f)) return true;
      return false;
    }
    function dispatch(dyn, m) {   // динамикалық класс бойынша қайта анықталған нұсқа
      for (const c of chain(dyn)) for (const f of c.methods) if (f.name === m.f.name && f.body && sameSig(f, m.f)) return { f, cls: c.name };
      if (J) for (const c of chain(dyn)) for (const i of c.ifaces) for (const ic of chain(i)) for (const f of ic.methods) if (f.name === m.f.name && f.body && sameSig(f, m.f)) return { f, cls: ic.name };
      return m;
    }

    // ------------------------------------------------------------ Фреймдер мен шақырулар
    function pushFrame(name, self, clsName, line) {
      if (frames.length >= MAXDEPTH) {
        if (J) throw new XThrow({ k: "cls", name: "StackOverflowError" }, mkExc("StackOverflowError", null), line);
        throw err("ub", "Стек толып кетті (stack overflow): рекурсия тоқтамайды не тым терең", line);
      }
      const f = { name, self, cls: clsName, line, scope: null };
      f.scope = new Scope(null, f);
      frames.push(f);
      return f;
    }
    function popFrame() { const f = frames.pop(); return f; }
    function mkExc(cn, msg) { const o = new Obj(cn); o.msg = msg === null || msg === undefined ? null : (msg instanceof JStr ? msg : jstr(String(msg))); o.heap = true; return o; }
    function jthrow(cn, msg, line) { return new XThrow({ k: "cls", name: cn }, mkExc(cn, msg), line); }

    function callFunc(f, ownerCls, self, args, line, label) {
      const fr = pushFrame(label || (ownerCls ? `${ownerCls}${J ? "." : "::"}${f.name}` : f.name), self, ownerCls, line);
      fr.retRef = !!f.retRef;
      try {
        bindParams(f, args, fr.scope, line);
        if (!f.body) throw err("runtime", `${f.name} әдісінің денесі жоқ (абстракт)`, line);
        const r = execList(f.body.body, fr.scope);   // execBlock(..., true) - бір стек қабаты аз
        exitScope(fr.scope);
        if (r && r.k === "ret") {
          if (f.retRef && r.cell) return Object.assign(V(r.cell.t, r.cell.v), { cell: r.cell });
          if (f.ret === "void" || f.ret === null) return V("void", undefined);
          return V(f.ret === "auto" ? r.v.t : f.ret, f.ret === "auto" ? r.v.v : adopt(f.ret, conv(r.v.v, r.v.t, f.ret, line)));
        }
        if (f.ret && f.ret !== "void" && f.name !== "main") {
          if (J) throw err("runtime", `${f.name}: return жетпейді`, line);
          throw ub(`${f.name} функциясы мән қайтармай аяқталды (undefined behavior)`, line);
        }
        return V("void", undefined);
      } finally { popFrame(); }
    }
    function bindParams(f, args, scope, line) {
      f.params.forEach((pp, i) => {
        let a = args[i];
        if (!a) { if (pp.def) a = evalE(pp.def, scope); else throw err("runtime", `${f.name}: аргумент жетіспейді`, line); }
        if (pp.ref) {
          if (!a.cell) {   // const T& уақытша мәнге
            const c = new Cell(pp.t, a.t === pp.t ? a.v : conv(a.v, a.t, pp.t, line), pp.name);
            scope.vars.set(pp.name, c);
          } else { scope.vars.set(pp.name, alias(a.cell, pp.t, pp.name)); }
          if (!scope.refs) scope.refs = new Map();
          scope.refs.set(pp.name, a.cell ? a.cell.name || "?" : "уақытша");
          return;
        }
        let v = a.v, t = pp.t;
        if (!J && t && t.k === "cls") { v = copyObj(a.v, t.name, line); if (!scope.owned) scope.owned = []; scope.owned.push(v); }
        else if (!J && t && t.k === "ptr" && a.t && a.t.k === "arr") v = { base: a.v, i: 0 };
        else if (!J && a.t === "String" && t === "string") v = a.v.s;
        else v = cloneVal(t, conv(v, a.t, t, line));
        const pc = new Cell(t === "auto" ? a.t : t, v, pp.name);
        if (J && pp.boxed) { pc.boxed = pp.boxed; pc.box = a.box !== undefined && a.t === t ? a.box : boxId(pp.boxed, v); }
        declare(scope, pp.name, pc, line);
      });
    }

    // ------------------------------------------------------------ Нысан жасау (конструкторлар)
    function newObj(cn, args, line, heapAlloc) {
      const c = cls(cn);
      if (!c) {
        if (J && JEXC[cn] !== undefined) return mkExc(cn, args[0] ? args[0].v : null);
        if (!J && CEXC[cn] !== undefined) { const o = mkExc(cn, args[0] ? (args[0].t === "string" ? args[0].v : args[0].v.s) : ""); o.heap = !!heapAlloc; return o; }
        throw err("runtime", `Белгісіз класс: ${cn}`, line);
      }
      if (c.isIface || (J && c.methods.some((m) => m.isAbstract) && c.isAbstract !== false && hasAbstractMod(c))) throw err("runtime", `${cn} абстракт: нысанын жасауға болмайды`, line);
      if (J) ensureInit(cn, line);
      const o = new Obj(cn);
      o.heap = J || !!heapAlloc;
      if (J) for (const k of chain(cn).reverse()) for (const f of k.fields) if (!f.isStatic) { const fc = new Cell(f.t, f.boxed ? null : zero(f.t), f.name); if (f.boxed) { fc.boxed = f.boxed; fc.box = null; } o.f.set(`${k.name}.${f.name}`, fc); }
      construct(cn, o, args, line);
      if (!J) o.vcls = cn;
      return o;
    }
    const hasAbstractMod = (c) => c.abstractMod;
    function construct(cn, o, args, line) {
      const c = cls(cn);
      if (!J) o.vcls = cn;
      let ctor = null;
      if (c.ctors.length) ctor = pick(c.ctors.map((f) => ({ f, cls: cn })), args, `${cn} конструкторы`, line).f;
      else if (args.length) {
        if (!J && args.length === 1 && args[0].t && args[0].t.k === "cls" && isSub(args[0].t.name, cn)) { copyInto(o, args[0].v, cn, line); return; }
        if (!J && c.isStruct) {   // агрегат: Point p{1, 2}
          const fs = c.fields.filter((f) => !f.isStatic);
          fs.forEach((f, i) => o.f.set(`${cn}.${f.name}`, new Cell(f.t, i < args.length ? conv(args[i].v, args[i].t, f.t, line) : zero(f.t), f.name)));
          return;
        }
        throw err("runtime", `${cn}: мұндай конструктор жоқ`, line);
      }
      if (ctor && ctor.isDefault) ctor = null;
      // C++ көшіру конструкторы (жарияланбаған): мүшелерді көшіру
      if (!J && !ctor && args.length === 1) { copyInto(o, args[0].v, cn, line); return; }
      const fr = pushFrame(`${cn}${J ? "." : "::"}${cn}`, o, cn, line);
      note(`${cn}(${args.map((a) => dval(a.t, a.v).s).join(", ")}) конструкторы басталды`);
      try {
        if (ctor) bindParams(ctor, args, fr.scope, line);
        let body = ctor && ctor.body ? ctor.body.body : [];
        if (J) {
          const first = body[0];
          const isCall = (n) => first && first.k === "expr" && first.e.k === "call" && first.e.f.k === n;
          if (isCall("this")) {
            tick(first.line, fr.scope);
            construct(cn, o, first.e.args.map((a) => evalArg(a, fr.scope)), first.line);
            body = body.slice(1);
            return runBody(body, fr);
          }
          if (c.base) {
            const sup = isCall("super");
            const sa = sup ? first.e.args.map((a) => evalArg(a, fr.scope)) : [];
            if (sup) { tick(first.line, fr.scope); body = body.slice(1); }
            if (cls(c.base)) construct(c.base, o, sa, line);
            else if (JEXC[c.base] !== undefined) o.msg = sa[0] ? sa[0].v : (o.msg === undefined ? null : o.msg);
          }
          for (const f of c.fields) if (!f.isStatic && f.init) { tick(f.line, fr.scope); o.f.get(`${cn}.${f.name}`).v = initValue(f.t, f.init, fr.scope, f.line, null); }
          for (const b of c.inits) execBlock(b, fr.scope);
        } else {
          const il = (ctor && ctor.initList) || [];
          if (c.base) {
            const bi = il.find((x) => x.name === c.base);
            const ba = bi ? bi.args.map((a) => evalArg(a, fr.scope)) : [];
            if (cls(c.base)) construct(c.base, o, ba, line);
            else if (CEXC[c.base] !== undefined) o.msg = ba[0] ? (ba[0].t === "string" ? ba[0].v : ba[0].v.s) : "";
            o.vcls = cn;
          }
          for (const f of c.fields) {
            if (f.isStatic) continue;
            const mi = il.find((x) => x.name === f.name);
            let cell;
            if (f.t && f.t.k === "cls" && !f.ref) {
              const a = mi ? mi.args.map((x) => evalArg(x, fr.scope)) : (f.ctor ? f.ctor.map((x) => evalArg(x, fr.scope)) : []);
              const sub = new Obj(f.t.name); construct(f.t.name, sub, a, f.line); o.vcls = cn;
              cell = new Cell(f.t, sub, f.name);
            } else if (mi) {
              if (f.ref) { const a = evalArg(mi.args[0], fr.scope); cell = a.cell; }
              else { const a = mi.args.length ? evalE(mi.args[0], fr.scope) : V(f.t, zero(f.t)); cell = new Cell(f.t, conv(cloneVal(a.t, a.v), a.t, f.t, line), f.name); }
            } else if (f.init) { const a = initValue(f.t, f.init, fr.scope, f.line, f.dims); cell = new Cell(f.dims && f.dims.length ? arrT(f.t, f.dims) : f.t, a, f.name); }
            else if (f.dims && f.dims.length) { const r = mkCArr(f.t, f.dims, null, fr.scope, f.line); cell = new Cell(r.t, r.v, f.name); }
            else cell = new Cell(f.t, zero(f.t), f.name);
            o.f.set(`${cn}.${f.name}`, cell);
          }
        }
        return runBody(body, fr);
      } finally { popFrame(); }
    }
    function runBody(body, fr) {
      const r = execList(body, fr.scope);
      exitScope(fr.scope);
      return r;
    }
    const arrT = (t, dims) => { let r = t; for (let i = 0; i < dims.length; i++) r = { k: "arr", el: r }; return r; };
    function copyInto(o, src, cn, line) {   // әдепкі көшіру: мүшелер бойынша (кесу: тек cn класының бөлігі)
      if (!(src instanceof Obj)) throw err("runtime", "Нысан күтілді", line);
      for (const k of chain(cn)) for (const f of k.fields) if (!f.isStatic) {
        const sc = src.f.get(`${k.name}.${f.name}`);
        const v = sc ? (sc.v instanceof Obj && !sc.v.heap ? copyObj(sc.v, f.t.name, line) : cloneVal(sc.t, sc.v)) : zero(f.t);
        o.f.set(`${k.name}.${f.name}`, new Cell(f.t, v, f.name));
      }
    }
    function copyObj(src, cn, line) {   // C++: T b = a; не мәнмен беру - көшіру конструкторы
      if (!(src instanceof Obj)) return src;
      const target = cn || src.cls;
      const c = cls(target);
      const o = new Obj(target);
      const cc = c && c.ctors.find((f) => f.params.length === 1 && f.params[0].t && f.params[0].t.k === "cls" && f.params[0].t.name === target);
      if (cc && !cc.isDefault) { construct(target, o, [Object.assign(V({ k: "cls", name: src.cls }, src), { cell: new Cell({ k: "cls", name: src.cls }, src, "other") })], line); o.vcls = target; return o; }
      if (c && c.base) {   // база бөлігі өз көшіру конструкторымен
        const tmp = copyObj(src, c.base, line);
        for (const [k, cell] of tmp.f) o.f.set(k, cell);
        for (const f of c.fields) if (!f.isStatic) { const sc = src.f.get(`${target}.${f.name}`); o.f.set(`${target}.${f.name}`, new Cell(f.t, sc ? (sc.v instanceof Obj && !sc.v.heap ? copyObj(sc.v, f.t.name, line) : cloneVal(sc.t, sc.v)) : zero(f.t), f.name)); }
      } else copyInto(o, src, target, line);
      o.vcls = target;
      return o;
    }
    function destroy(o, line, staticCls) {   // C++ деструкторлар: туынды -> мүшелер -> база
      if (!(o instanceof Obj) || !o.alive) return;
      const start = staticCls && !isVirtualDtor(staticCls) ? staticCls : o.cls;
      for (const c of chain(start)) {
        o.vcls = c.name;
        if (c.dtor && c.dtor.body) {
          note(`~${c.name}() деструкторы`);
          const fr = pushFrame(`${c.name}::~${c.name}`, o, c.name, line);
          try { execBlock(c.dtor.body, fr.scope, true); exitScope(fr.scope); } finally { popFrame(); }
        }
        for (let i = c.fields.length - 1; i >= 0; i--) {
          const f = c.fields[i];
          if (!f.isStatic && f.t && f.t.k === "cls" && !f.ref) { const cell = o.f.get(`${c.name}.${f.name}`); if (cell) destroy(cell.v, line); }
        }
      }
      o.alive = false;
    }
    const isVirtualDtor = (cn) => chain(cn).some((c) => c.dtor && c.dtor.isVirtual);

    // ------------------------------------------------------------ Массивтер
    function mkCArr(el, dims, init, scope, line) {   // C++: int a[3][4] = {...}
      const ns = dims.map((d) => (d === null ? null : num(evalE(d, scope).v)));
      if (ns[0] === null) { if (!init) throw err("runtime", "Массив өлшемі жоқ", line); ns[0] = init.k === "str" ? init.v.length + 1 : init.items.length; }
      const build = (lvl, it) => {
        const n = ns[lvl];
        if (n < 0) throw ub("Массив өлшемі теріс", line);
        const t = lvl === ns.length - 1 ? el : arrT(el, ns.slice(lvl + 1));
        const a = new Arr(t, n, (i) => {
          if (lvl < ns.length - 1) return build(lvl + 1, it && it.items ? it.items[i] : null);
          if (it && it.k === "str") return i < it.v.length ? it.v.charCodeAt(i) : 0;
          if (it && it.items && i < it.items.length) { const x = evalE(it.items[i], scope); return conv(x.v, x.t, el, line); }
          return zero(el);
        });
        if (it && it.items && it.items.length > n) throw err("runtime", "Инициализатор тым ұзын", line);
        return a;
      };
      return { t: arrT(el, ns), v: build(0, init) };
    }
    function jArr(el, init, scope, line) {   // Java: {1, 2, 3}
      const a = new Arr(el, init.items.length, (i) => {
        const it = init.items[i];
        if (it.k === "init") return jArr(el.el, it, scope, line);
        const x = evalE(it, scope); return conv(x.v, x.t, el, line);
      });
      return a;
    }
    function newArr(el, dims, scope, line) {
      const ns = dims.map((d) => (d === null ? null : num(evalE(d, scope).v)));
      const build = (lvl) => {
        const n = ns[lvl];
        if (n < 0) throw J ? jthrow("NegativeArraySizeException", String(n), line) : ub("Массив өлшемі теріс", line);
        let t = el; for (let i = lvl + 1; i < ns.length; i++) t = { k: "arr", el: t };
        const a = new Arr(t, n, () => (lvl + 1 < ns.length && ns[lvl + 1] !== null ? build(lvl + 1) : zero(t)));
        if (!J) a.heap = true;
        return a;
      };
      const a = build(0);
      if (!J) heap.add(a);
      return a;
    }
    function idxCell(base, i, line, len) {
      if (base === null) throw J ? jthrow("NullPointerException", "Cannot load from array because it is null", line) : ub("nullptr арқылы массивке қатынау", line);
      const n = base.cells.length;
      if (i < 0 || i >= n) {
        if (J) throw jthrow("ArrayIndexOutOfBoundsException", `Index ${i} out of bounds for length ${n}`, line);
        throw ub(`Массив шекарасынан шығу: ${base.label || "массив"}[${i}], ал өлшемі ${n} (undefined behavior)`, line);
      }
      return base.cells[i];
    }

    // ------------------------------------------------------------ Контейнерлер
    function keyOf(t, v) { if (v instanceof JStr) return "s:" + v.s; if (typeof v === "string") return "s:" + v; if (typeof v === "bigint") return "n:" + v; return (typeof v) [0] + ":" + v; }
    function cmpKey(a, b) {
      const x = a instanceof JStr ? a.s : a, y = b instanceof JStr ? b.s : b;
      if (typeof x === "string") return x < y ? -1 : x > y ? 1 : 0;
      return x < y ? -1 : x > y ? 1 : 0;
    }
    function bucketOrder(entries, cap) {   // Java HashMap/HashSet: қоржын ретімен (енгізу реті қоржын ішінде)
      const h = (k) => { const x = jHash(k instanceof JStr ? k.s : k); return (x ^ (x >>> 16)) & (cap - 1); };
      return entries.map((e, i) => [h(e[0]), i, e]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]);
    }
    function mapEntries(m) {
      const es = [...m.m.values()].map((c) => [c.key, c]);
      if (m.sorted) return es.sort((a, b) => cmpKey(a[0], b[0]));
      if (J) return bucketOrder(es, m.cap);
      return es;
    }
    function setItems(s) {
      const ks = [...s.m.values()];
      if (s.sorted) return ks.sort(cmpKey);
      if (J) return bucketOrder(ks.map((k) => [k]), s.cap).map((e) => e[0]);
      return ks;
    }
    const grow = (o) => { while (o.m.size > o.cap * 0.75) o.cap *= 2; };
    function mapCell(m, k, create, line) {
      const kk = keyOf(m.key, k);
      let c = m.m.get(kk);
      if (!c && create) { c = new Cell(m.val, zero(m.val)); c.key = k; c.name = dval(m.key, k).s; m.m.set(kk, c); grow(m); }
      return c;
    }

    // ------------------------------------------------------------ Енгізу
    function readTok() {
      while (inPos < input.length && /\s/.test(input[inPos])) inPos++;
      if (inPos >= input.length) return null;
      const s = inPos;
      while (inPos < input.length && !/\s/.test(input[inPos])) inPos++;
      return input.slice(s, inPos);
    }
    function readLine() {
      if (inPos >= input.length) return null;
      const e = input.indexOf("\n", inPos);
      const s = input.slice(inPos, e < 0 ? input.length : e);
      inPos = e < 0 ? input.length : e + 1;
      return s.replace(/\r$/, "");
    }
    function parseTok(tok, t, line) {
      if (tok === null) return null;
      if (t === "int" || t === "short" || t === "long" || t === "byte") {
        if (!/^[+-]?\d+$/.test(tok)) { if (J) throw jthrow("InputMismatchException", `For input string: "${tok}"`, line); return null; }
        return t === "long" ? BigInt(tok) : conv(Number(tok), "int", t, line);
      }
      if (t === "double") { const x = Number(tok); if (Number.isNaN(x)) return null; return x; }
      if (t === "char") return tok.charCodeAt(0);
      if (t === "bool") return tok === "true" || tok === "1";
      return tok;
    }

    // ------------------------------------------------------------ Lvalue
    function lval(e, scope) {   // ұяшық (оқу/жазу)
      switch (e.k) {
        case "name": {
          const c = lookup(scope, e.name);
          if (c) return c;
          const f = frames[frames.length - 1];
          if (f && (f.self || f.cls)) {
            const fc = fieldCell(f.self, f.cls, e.name, e.line, true);
            if (fc) return fc;
          }
          if (globals.has(e.name)) return globals.get(e.name);
          throw err("runtime", `«${e.name}» жарияланбаған`, e.line);
        }
        case "index": {
          const b = evalE(e.e, scope);
          if (!J && b.v instanceof Obj && b.t && b.t.k === "cls") { const u = userOp("[]", [b, evalE(e.i, scope)], e.line); if (u) return u.cell || new Cell(u.t, u.v, "[]"); }
          const i = num(evalE(e.i, scope).v);
          if (b.t === "string") {   // C++ s[i]
            const cellS = lval(e.e, scope);
            if (i < 0 || i > cellS.v.length) throw ub(`Жол шекарасынан шығу: [${i}], ұзындығы ${cellS.v.length}`, e.line);
            return { t: "char", get v() { return i < cellS.v.length ? cellS.v.charCodeAt(i) : 0; }, set v(x) { cellS.v = cellS.v.slice(0, i) + String.fromCharCode(x & 0xff) + cellS.v.slice(i + 1); }, name: `${cellS.name}[${i}]` };
          }
          if (b.v instanceof Seq) {
            if (i < 0 || i >= b.v.cells.length) throw ub(`vector шекарасынан шығу: [${i}], өлшемі ${b.v.cells.length} (undefined behavior)`, e.line);
            return b.v.cells[i];
          }
          if (b.v instanceof MapO) { const k = evalE(e.i, scope); return mapCell(b.v, conv(k.v, k.t, b.v.key, e.line), true, e.line); }
          if (b.t && b.t.k === "ptr") { if (!b.v) throw ub("nullptr-ге индекс", e.line); return idxCell(b.v.base, b.v.i + i, e.line); }
          return idxCell(b.v, i, e.line);
        }
        case "deref": {
          const pv = evalE(e.e, scope);
          if (!pv.v) throw ub("nullptr-ді ашу (dereference): анықталмаған әрекет", e.line);
          if (pv.v.base instanceof Arr) return idxCell(pv.v.base, pv.v.i, e.line);
          if (pv.v.base instanceof Cell) { if (pv.v.base.dead) throw ub(pv.v.base.dead === "stack" ? `«${pv.v.base.name}» жергілікті айнымалысы жойылған (оның блогы не функциясы аяқталды), ал көрсеткіш әлі соны көрсетеді: dangling pointer` : "Босатылған (delete) жадқа қатынау: dangling pointer", e.line); if (pv.v.i !== 0) throw ub("Көрсеткіш айнымалының шекарасынан шықты", e.line); if (pv.v.base.v instanceof Obj && !pv.v.base.v.alive) throw ub("Жойылған (delete) нысанға қатынау: dangling pointer", e.line); return pv.v.base; }
          throw ub("Көрсеткіш жарамсыз", e.line);
        }
        case "member": return memberCell(e, scope);
        case "scope": { const c = cls(e.cls); if (c) { ensureInit(e.cls, e.line); const sc = staticCell(e.cls, e.name); if (sc) return sc; } throw err("runtime", `${e.cls}::${e.name} табылмады`, e.line); }
        case "pre": { evalE(e, scope); return lval(e.e, scope); }
        case "assign": { evalE(e, scope); return lval(e.l, scope); }
        case "call": { const r = evalE(e, scope); if (r.cell) return r.cell; break; }
        case "cond": { return truthy(evalE(e.c, scope)) ? lval(e.a, scope) : lval(e.b, scope); }
      }
      throw err("runtime", "Бұл өрнекке мән меншіктеуге болмайды", e.line);
    }
    function staticCell(cn, name) { for (const c of chain(cn)) if (c.st.has(name)) return c.st.get(name); return null; }
    function fieldCell(o, cn, name, line, quiet) {
      if (o) {
        for (const c of chain(cn)) { const cell = o.f.get(`${c.name}.${name}`); if (cell) return cell; }
      }
      for (const c of chain(cn)) { ensureInit(c.name, line); if (c.st.has(name)) return c.st.get(name); }
      if (!o && !quiet) throw err("runtime", `${cn}.${name}: өріс табылмады`, line);
      if (quiet) return null;
      throw err("runtime", `${name} өрісі табылмады`, line);
    }
    function memberCell(e, scope) {
      if (e.e.k === "name" && cls(e.e.name) && !lookup(scope, e.e.name)) { ensureInit(e.e.name, e.line); const sc = staticCell(e.e.name, e.name); if (sc) return sc; }
      if (e.e.k === "this") { const f = frames[frames.length - 1]; return fieldCell(f.self, f.cls, e.name, e.line); }
      if (e.e.k === "super") { const f = frames[frames.length - 1]; return fieldCell(f.self, cls(f.cls).base, e.name, e.line); }
      const b = evalE(e.e, scope);
      let o = b.v, st = b.t;
      if (e.arrow) { if (!o) throw ub("nullptr->: нөлдік көрсеткіш арқылы мүшеге қатынау", e.line); if (o.base) { o = o.base.v; if (o instanceof Obj && !o.alive) throw ub("Жойылған нысанға қатынау (dangling pointer)", e.line); } st = b.t.to; }
      if (o instanceof Pair) { if (e.name === "first" || e.name === "second") return o[e.name]; }
      if (o === null) throw J ? jthrow("NullPointerException", `Cannot read field "${e.name}" because value is null`, e.line) : ub("Нөлдік нысан", e.line);
      if (!(o instanceof Obj)) throw err("runtime", `.${e.name} өрісі жоқ`, e.line);
      return fieldCell(o, st && st.k === "cls" ? st.name : o.cls, e.name, e.line);
    }

    // ------------------------------------------------------------ Өрнектер
    function truthy(x) {
      if (typeof x.v === "boolean") return x.v;
      if (J) throw err("runtime", "Шартта boolean керек", 0);
      if (x.v && x.v.isStream) return x.v.ok;
      return conv(x.v, x.t, "bool");
    }
    function evalArg(e, scope) {   // аргумент: lvalue болса ұяшығымен (сілтеме параметрлері үшін)
      if (e.k === "name" || e.k === "index" || e.k === "member" || e.k === "deref" || e.k === "scope") {
        try {
          if (e.k === "name" && !lookup(scope, e.name) && !globals.has(e.name)) {
            const f = frames[frames.length - 1];
            if (!(f && (f.self || f.cls) && fieldCell(f.self, f.cls, e.name, e.line, true))) return evalE(e, scope);
          }
          if (e.k === "member" && e.e.k === "name" && !lookup(scope, e.e.name) && !cls(e.e.name) && !globals.has(e.e.name)) return evalE(e, scope);
          if (e.k === "index") { const b = evalE(e.e, scope); if (b.t === "string" || b.t === "String" || (b.v instanceof MapO)) return evalE(e, scope); }
          const c = lval(e, scope);
          const r = Object.assign(V(c.t, c.v), { cell: c });
          if (c.box !== undefined) r.box = c.box;
          return r;
        } catch (x) { if (x instanceof XErr && x.kind === "runtime" && /өрісі жоқ|табылмады/.test(x.message)) return evalE(e, scope); throw x; }
      }
      return evalE(e, scope);
    }
    function assignTo(cell, val, line) {
      const t = cell.t;
      if (!J && t && t.k === "cls") {   // C++ нысанды меншіктеу: мүшелер көшіріледі (кесу)
        if (!(val.v instanceof Obj)) throw err("runtime", "Нысан күтілді", line);
        const src = val.v;
        for (const c of chain(t.name)) for (const f of c.fields) if (!f.isStatic) { const sc = src.f.get(`${c.name}.${f.name}`); const dc = cell.v.f.get(`${c.name}.${f.name}`); if (sc && dc) dc.v = cloneVal(sc.t, sc.v instanceof Obj && !sc.v.heap ? copyObj(sc.v, f.t.name, line) : sc.v); }
        return;
      }
      if (!J && t && t.k === "arr") throw err("runtime", "C++-та массивті тұтас меншіктеуге болмайды", line);
      if (t === "auto") { cell.t = val.t; cell.v = cloneVal(val.t, val.v); return; }
      if (!J && val.t === "String" && t === "string") { cell.v = val.v.s; return; }
      cell.v = adopt(t, cloneVal(t, val.v === null && cell.boxed ? null : conv(val.v, val.t, t, line)));
      if (cell.boxed) cell.box = val.box !== undefined && val.t === t ? val.box : boxId(cell.boxed, cell.v);
    }
    function arith(op, a, b, line) {
      if (op === "+" && J && (a.t === "String" || b.t === "String" || (a.v instanceof SB) || (b.v instanceof SB))) return V("String", jstr(show(a) + show(b)));
      if (!J && (a.t === "string" || b.t === "string" || a.t === "String" || b.t === "String")) {
        if (op === "+") {
          const sa = a.t === "string" ? a.v : a.t === "String" ? a.v.s : a.t === "char" ? String.fromCharCode(a.v) : null;
          const sb = b.t === "string" ? b.v : b.t === "String" ? b.v.s : b.t === "char" ? String.fromCharCode(b.v) : null;
          if (sa === null || sb === null || (a.t === "String" && b.t === "String")) throw err("unsupported", "C++: жол мен санды + арқылы қосуға болмайды (\"abc\" + 1 - көрсеткіш арифметикасы)", line);
          return V("string", sa + sb);
        }
        const sa = a.t === "String" ? a.v.s : a.v, sb = b.t === "String" ? b.v.s : b.v;
        switch (op) { case "==": return V("bool", sa === sb); case "!=": return V("bool", sa !== sb); case "<": return V("bool", sa < sb); case ">": return V("bool", sa > sb); case "<=": return V("bool", sa <= sb); case ">=": return V("bool", sa >= sb); }
      }
      if (a.t && a.t.k === "ptr" || b.t && b.t.k === "ptr" || (!J && ((a.t && a.t.k === "arr") || (b.t && b.t.k === "arr")))) return ptrArith(op, a, b, line);
      if (op === "==" || op === "!=") {
        if (J && (!isNumT(a.t) || !isNumT(b.t))) { const eq = a.v === b.v || (a.v === null && b.v === null); return V("bool", op === "==" ? eq : !eq); }
      }
      if (!isNumT(a.t) || !isNumT(b.t)) throw err("runtime", `«${op}» амалы ${tStr(a.t)} және ${tStr(b.t)} үшін қолдау көрсетілмейді`, line);
      if (a.t === "bool" && b.t === "bool" && J) {
        switch (op) { case "&": return V("bool", a.v && b.v); case "|": return V("bool", a.v || b.v); case "^": return V("bool", a.v !== b.v); case "==": return V("bool", a.v === b.v); case "!=": return V("bool", a.v !== b.v); }
      }
      if (op === "<<" || op === ">>" || op === ">>>") {
        const lt = promote(a.t, "int");
        if (lt === "long") { const s = BigInt(num(b.v) & 63); const x = conv(a.v, a.t, "long"); return V("long", op === "<<" ? BigInt.asIntN(64, x << s) : op === ">>" ? x >> s : BigInt.asIntN(64, BigInt.asUintN(64, x) >> s)); }
        const x = conv(a.v, a.t, "int"), s = num(b.v) & 31;
        return V("int", op === "<<" ? x << s : op === ">>" ? x >> s : (x >>> s) | 0);
      }
      const rt = promote(a.t, b.t);
      if (rt === "double") {
        const x = num(a.v), y = num(b.v);
        switch (op) {
          case "+": return V("double", x + y); case "-": return V("double", x - y); case "*": return V("double", x * y);
          case "/": return V("double", x / y); case "%": return V("double", x % y);
          case "<": return V("bool", x < y); case ">": return V("bool", x > y); case "<=": return V("bool", x <= y); case ">=": return V("bool", x >= y);
          case "==": return V("bool", x === y); case "!=": return V("bool", x !== y);
        }
      }
      if (rt === "long") {
        const x = conv(a.v, a.t, "long"), y = conv(b.v, b.t, "long"), W = (z) => V("long", BigInt.asIntN(64, z));
        switch (op) {
          case "+": return W(x + y); case "-": return W(x - y); case "*": return W(x * y);
          case "/": if (y === 0n) throw divz(line); return W(x / y);
          case "%": if (y === 0n) throw divz(line); return W(x % y);
          case "&": return W(x & y); case "|": return W(x | y); case "^": return W(x ^ y);
          case "<": return V("bool", x < y); case ">": return V("bool", x > y); case "<=": return V("bool", x <= y); case ">=": return V("bool", x >= y);
          case "==": return V("bool", x === y); case "!=": return V("bool", x !== y);
        }
      }
      const x = conv(a.v, a.t, "int"), y = conv(b.v, b.t, "int");
      switch (op) {
        case "+": return V("int", (x + y) | 0); case "-": return V("int", (x - y) | 0); case "*": return V("int", Math.imul(x, y));
        case "/": if (y === 0) throw divz(line); return V("int", Math.trunc(x / y) | 0);
        case "%": if (y === 0) throw divz(line); return V("int", (x % y) | 0);
        case "&": return V("int", x & y); case "|": return V("int", x | y); case "^": return V("int", x ^ y);
        case "<": return V("bool", x < y); case ">": return V("bool", x > y); case "<=": return V("bool", x <= y); case ">=": return V("bool", x >= y);
        case "==": return V("bool", x === y); case "!=": return V("bool", x !== y);
      }
      throw err("unsupported", `«${op}» амалы`, line);
    }
    const divz = (line) => J ? jthrow("ArithmeticException", "/ by zero", line) : ub("Бүтін санды нөлге бөлу (undefined behavior)", line);
    function ptrArith(op, a, b, line) {
      const P = (x) => (x.t && x.t.k === "arr" ? { t: { k: "ptr", to: x.t.el }, v: { base: x.v, i: 0 } } : x);
      a = P(a); b = P(b);
      const ap = a.t && a.t.k === "ptr", bp = b.t && b.t.k === "ptr";
      if (op === "+" && ap && !bp) return V(a.t, a.v ? { base: a.v.base, i: a.v.i + num(b.v) } : ub("nullptr арифметикасы", line));
      if (op === "+" && bp && !ap) return V(b.t, { base: b.v.base, i: b.v.i + num(a.v) });
      if (op === "-" && ap && !bp) return V(a.t, { base: a.v.base, i: a.v.i - num(b.v) });
      if (op === "-" && ap && bp) return V("long", BigInt(a.v.i - b.v.i));
      const same = (x, y) => (x.v === null || y.v === null) ? x.v === y.v : x.v.base === y.v.base && x.v.i === y.v.i;
      if (op === "==") return V("bool", ap && bp ? same(a, b) : (a.v === null && (b.v === null || b.v === 0)) || (b.v === null && (a.v === null || a.v === 0)));
      if (op === "!=") return V("bool", !(ap && bp ? same(a, b) : (a.v === null && (b.v === null || b.v === 0)) || (b.v === null && (a.v === null || a.v === 0))));
      if (ap && bp && a.v.base === b.v.base) { const x = a.v.i, y = b.v.i; switch (op) { case "<": return V("bool", x < y); case ">": return V("bool", x > y); case "<=": return V("bool", x <= y); case ">=": return V("bool", x >= y); } }
      throw err("unsupported", `Көрсеткішпен «${op}» амалы`, line);
    }
    function userOp(op, args, line) {   // C++: қайта анықталған оператор (мүше не еркін функция); жоқ болса null
      if (J) return null;
      const nm = "operator" + op, a0 = args[0];
      if (a0 && a0.v instanceof Obj && a0.t && a0.t.k === "cls") {
        const ms = methodsNamed(a0.t.name, nm).filter((m) => m.f.params.length === args.length - 1);
        if (ms.length) { const m = pick(ms, args.slice(1), nm, line); note(`${m.cls}::${nm} шақырылды`); return callMethod(m.f, m.cls, a0.v, args.slice(1), line); }
      }
      if (funcs.has(nm) && args.some((a) => a.v instanceof Obj)) {
        const cs = funcs.get(nm).filter((f) => f.params.length === args.length).map((f) => ({ f, cls: null }));
        if (cs.length) { const m = pick(cs, args, nm, line); return callFunc(m.f, null, null, args, line); }
      }
      return null;
    }
    const BOXN = { int: "Integer", long: "Long", double: "Double", char: "Character", bool: "Boolean", short: "Short", byte: "Byte" };
    function boxId(bn, v) {   // Java автоорау: -128..127 аралығы кэштен (бір нысан), қалғаны - жаңа нысан
      if (v === null || v === undefined) return null;
      const n = num(v);
      if ((bn === "Integer" || bn === "Long" || bn === "Short" || bn === "Byte") && n >= -128 && n <= 127) return bn + ":" + n;
      if (bn === "Character" && n <= 127) return "C:" + n;
      if (bn === "Boolean") return "B:" + v;
      return "n" + (++OID);
    }
    const boxed = (c) => { const r = V(c.t, c.v); if (c.box !== undefined) r.box = c.box; return r; };
    function uninit(c, line) {   // мәні берілмеген жергілікті айнымалыны оқу
      if (J) return err("syntax", `«${c.name}» айнымалысына мән берілмеген: Java мұны компиляция кезінде қате деп табады (variable might not have been initialized)`, line);
      return ub(`«${c.name}» айнымалысына мән берілмей оқылды: мәні анықталмаған (жадта кездейсоқ «қоқыс» тұр)`, line);
    }
    function incdec(cell, op, line) {
      if (cell.v === undefined && typeof cell.t === "string") throw uninit(cell, line);
      const d = op === "++" ? 1 : -1;
      const t = cell.t;
      if (t && t.k === "ptr") { cell.v = { base: cell.v.base, i: cell.v.i + d }; return; }
      if (t === "long") { cell.v = BigInt.asIntN(64, cell.v + BigInt(d)); return; }
      if (t === "double") { cell.v = cell.v + d; return; }
      if (t === "bool") throw err("runtime", "bool-ды ++ етуге болмайды", line);
      cell.v = conv((cell.v + d) | 0, "int", t, line);
      if (cell.boxed) cell.box = boxId(cell.boxed, cell.v);
    }

    function ev_name(e, scope) {
      const c = lookupName(e, scope);
      if (c && c.v === undefined && !c.isStream && typeof c.t === "string") throw uninit(c, e.line);
      if (c) return c.isStream ? V("stream", c) : c.boxed ? boxed(c) : V(c.t, c.v);
      throw err("runtime", `«${e.name}» жарияланбаған`, e.line);
    }
    function ev_scope(e, scope) {
      if (e.cls === "std" || e.cls === "") return evalE({ k: "name", name: e.name, line: e.line }, scope);
      const c = cls(e.cls); if (c) { ensureInit(e.cls, e.line); const sc = staticCell(e.cls, e.name); if (sc) return V(sc.t, sc.v); }
      if (e.cls === "Integer" || e.cls === "INT") return builtinConst(e.cls + "." + e.name, e.line);
      throw err("runtime", `${e.cls}::${e.name} табылмады`, e.line);
    }
    function ev_index(e, scope) {
      const b = evalE(e.e, scope);
      if (b.t === "string") { const i = num(evalE(e.i, scope).v); if (i < 0 || i > b.v.length) throw ub(`Жол шекарасынан шығу: [${i}], ұзындығы ${b.v.length} (undefined behavior)`, e.line); return V("char", i < b.v.length ? b.v.charCodeAt(i) : 0); }
      if (b.t === "String") { const i = num(evalE(e.i, scope).v); if (i < 0 || i > b.v.s.length) throw ub(`Жол шекарасынан шығу [${i}]`, e.line); return V("char", i < b.v.s.length ? b.v.s.charCodeAt(i) : 0); }
      if (b.v instanceof MapO) { const k = evalE(e.i, scope); const c = mapCell(b.v, conv(k.v, k.t, b.v.key, e.line), true, e.line); return V(c.t, c.v); }
      const c = lval(e, scope); return V(c.t, c.v);
    }
    function ev_addr(e, scope) {
      if (e.e.k === "index") { const b = evalE(e.e.e, scope); const i = num(evalE(e.e.i, scope).v); if (b.v instanceof Seq) return V({ k: "ptr", to: b.v.el }, { base: b.v, i }); const base = b.t.k === "ptr" ? b.v.base : b.v; const off = b.t.k === "ptr" ? b.v.i : 0; if (i + off < 0 || i + off > base.cells.length) throw ub("Шекарадан тыс адрес", e.line); return V({ k: "ptr", to: base.el }, { base, i: i + off }); }
      if (e.e.k === "deref") return evalE(e.e.e, scope);
      let c = lval(e.e, scope);
      const st = c.t;
      while (c.isAlias) c = c.base;
      return V({ k: "ptr", to: st }, { base: c, i: 0 });
    }
    function ev_bin(e, scope) {
      if (e.op === "&&") { const l = evalE(e.l, scope); if (!truthy(l)) return V("bool", false); return V("bool", truthy(evalE(e.r, scope))); }
      if (e.op === "||") { const l = evalE(e.l, scope); if (truthy(l)) return V("bool", true); return V("bool", truthy(evalE(e.r, scope))); }
      if (!J && e.op === "<<") { const l = evalE(e.l, scope); if (l.t === "stream" && l.v.isOut) { coutWrite(e.r, scope); return l; } return arith("<<", l, evalE(e.r, scope), e.line); }
      if (!J && e.op === ">>") { const l = evalE(e.l, scope); if (l.t === "stream" && l.v.isIn) { cinRead(l.v, e.r, scope); return l; } return arith(">>", l, evalE(e.r, scope), e.line); }
      const l = evalE(e.l, scope), r = evalE(e.r, scope);
      if (J && (e.op === "==" || e.op === "!=") && l.box && r.box) {   // екі Integer нысаны: адрестер салыстырылады
        if (num(l.v) === num(r.v) && l.box !== r.box) note("== екі орауыш нысанның адресін салыстырады: мәндері тең, бірақ нысандар әртүрлі (кэш тек -128..127)");
        return V("bool", (l.box === r.box) === (e.op === "=="));
      }
      if (!J && (l.v instanceof Obj || r.v instanceof Obj)) { const u = userOp(e.op, [l, r], e.line); if (u) return u; }
      return arith(e.op, l, r, e.line);
    }
    function ev_un(e, scope) {
      const x = evalE(e.e, scope);
      if (!J && x.v instanceof Obj) { const u = userOp(e.op, [x], e.line); if (u) return u; }
      if (e.op === "!") return V("bool", !truthy(x));
      if (e.op === "-") { if (x.t === "double") return V("double", -x.v); if (x.t === "long") return V("long", BigInt.asIntN(64, -x.v)); return V("int", (-conv(x.v, x.t, "int")) | 0); }
      if (e.op === "+") { if (x.t === "double" || x.t === "long") return x; return V("int", conv(x.v, x.t, "int")); }
      if (e.op === "~") { if (x.t === "long") return V("long", ~x.v); return V("int", ~conv(x.v, x.t, "int")); }
      return undefined;
    }
    function ev_cast(e, scope) {
      const x = evalE(e.e, scope);
      const t = e.ty;
      if (typeof t === "string") { if (t === "String" && J) return x; return V(t, conv(x.v, x.t, t, e.line)); }
      if (t.k === "cls" && x.v instanceof Obj) { if (J && !isSub(x.v.cls, t.name)) throw jthrow("ClassCastException", `class ${x.v.cls} cannot be cast to class ${t.name}`, e.line); return V(t, x.v); }
      if (t.k === "ptr") return V(t, x.v);
      return V(t, x.v);
    }
    function ev_new(e, scope) {
      const t = e.ty;
      const args = e.args.map((a) => evalArg(a, scope));
      if (t === "String" && J) return V("String", jstr(args.length ? (args[0].t === "String" ? args[0].v.s : args[0].v instanceof Arr ? args[0].v.cells.map((c) => String.fromCharCode(c.v)).join("") : show(args[0])) : ""));
      if (typeof t === "string") { const c = new Cell(t, args.length ? conv(args[0].v, args[0].t, t, e.line) : zero(t), "*"); heap.add(c); return V({ k: "ptr", to: t }, { base: c, i: 0 }); }
      if (t.k === "cls") {
        const o = newObj(t.name, args, e.line, true);
        if (J) return V({ k: "cls", name: t.name }, o);
        heap.add(o);
        const cell = new Cell(t, o, `#${o.id}`);
        return V({ k: "ptr", to: t }, { base: cell, i: 0 });
      }
      if (t.k === "seq") { const s = new Seq(J ? jFlavor(e.line, t) : t.flavor, t.el); s.diamond = t.diamond; if (args.length && args[0].v instanceof Seq) s.cells = args[0].v.cells.map((c) => new Cell(c.t, c.v)); return V(t, s); }
      if (t.k === "map") return V(t, Object.assign(new MapO(t.sorted, t.key, t.val, true), { diamond: t.diamond }));
      if (t.k === "set") return V(t, Object.assign(new SetO(t.sorted, t.el, true), { diamond: t.diamond }));
      if (t.k === "scanner") return V(t, { scanner: true, id: ++OID });
      if (t.k === "sb") return V(t, new SB(args.length ? (args[0].t === "String" ? args[0].v.s : "") : ""));
      throw err("unsupported", `new ${tStr(t)}`, e.line);
    }
    function ev_ctor(e, scope) {   // vector<int>(n, x)
      const t = e.ty, args = e.args.map((a) => evalE(a, scope));
      if (t.k === "seq") { const s = new Seq(t.flavor, t.el); const n = args.length ? num(args[0].v) : 0; for (let i = 0; i < n; i++) s.cells.push(new Cell(t.el, args.length > 1 ? cloneVal(t.el, conv(args[1].v, args[1].t, t.el)) : zero(t.el))); return V(t, s); }
      if (t.k === "pair") return V(t, new Pair(t.a, conv(args[0].v, args[0].t, t.a), t.b, conv(args[1].v, args[1].t, t.b)));
      throw err("unsupported", `${tStr(t)}(...)`, e.line);
    }
    function ev_newarr(e, scope) {
      if (e.init) { const a = jArr(arrT(e.el, e.dims.slice(1)), e.init, scope, e.line); if (!J) { a.heap = true; heap.add(a); } return V(arrT(e.el, e.dims), a); }
      const a = newArr(e.el, e.dims, scope, e.line);
      return J ? V(arrT(e.el, e.dims), a) : V({ k: "ptr", to: arrT(e.el, e.dims.slice(1)) }, { base: a, i: 0 });
    }
    function ev_delete(e, scope) {
      const x = evalE(e.e, scope);
      if (x.v === null) return V("void");
      if (!x.v || !x.v.base) throw ub("delete: new-мен жасалмаған мән", e.line);
      const target = x.v.base instanceof Cell ? x.v.base.v : x.v.base;
      if (target instanceof Obj) { if (!target.alive) throw ub("Екі рет delete (double free)", e.line); destroy(target, e.line, x.t.to && x.t.to.k === "cls" ? x.t.to.name : null); heap.delete(target); }
      else if (target instanceof Arr) { if (target.dead) throw ub("Екі рет delete (double free)", e.line); target.dead = true; heap.delete(target); }
      else { if (x.v.base.dead) throw ub("Екі рет delete (double free)", e.line); x.v.base.dead = true; heap.delete(x.v.base); }
      note("delete: жад босатылды");
      return V("void");
    }
    function ev_this(e, scope) { const f = frames[frames.length - 1]; if (!f.self) throw err("runtime", "this статикалық әдісте жоқ", e.line); return J ? V({ k: "cls", name: f.cls }, f.self) : V({ k: "ptr", to: { k: "cls", name: f.cls } }, { base: new Cell({ k: "cls", name: f.self.cls }, f.self, "this"), i: 0 }); }
    function ev_deref(e, scope) { const c = lval(e, scope); return V(c.t, c.v); }
    function ev_instof(e, scope) { const v = evalE(e.e, scope); return V("bool", v.v instanceof Obj && isSub(v.v.cls, e.ty.name)); }
    function ev_pre(e, scope) { const c = lval(e.e, scope); if (!J && c.v instanceof Obj) { const u = userOp(e.op, [Object.assign(V(c.t, c.v), { cell: c })], e.line); if (u) return u; } incdec(c, e.op, e.line); return Object.assign(V(c.t, c.v), { cell: c }); }
    function ev_post(e, scope) { const c = lval(e.e, scope); if (!J && c.v instanceof Obj) { const u = userOp(e.op, [Object.assign(V(c.t, c.v), { cell: c }), V("int", 0)], e.line); if (u) return u; } const old = V(c.t, c.v); incdec(c, e.op, e.line); return old; }
    function ev_sizeofE(e, scope) { const x = evalE(e.e, scope); if (x.t && x.t.k === "arr") return V("long", BigInt(sizeOfT(x.t) * 0 + x.v.cells.length * sizeOfT(x.t.el))); return V("long", BigInt(sizeOfT(x.t))); }
    function evalE(e, scope) {
      ops++;
      switch (e.k) {
        case "num": return V(e.t, e.v);
        case "str": return J ? V("String", intern(e.v)) : V("String", intern(e.v));
        case "chr": return V("char", e.v);
        case "bool": return V("bool", e.v);
        case "null": return V("null", null);
        case "this": return ev_this(e, scope);
        case "init": return V("init", e);
        case "name": return ev_name(e, scope);
        case "scope": return ev_scope(e, scope);
        case "index": return ev_index(e, scope);
        case "member": return memberVal(e, scope);
        case "deref": return ev_deref(e, scope);
        case "addr": return ev_addr(e, scope);
        case "assign": return evalAssign(e, scope);
        case "cond": return truthy(evalE(e.c, scope)) ? evalE(e.a, scope) : evalE(e.b, scope);
        case "bin": return ev_bin(e, scope);
        case "instof": return ev_instof(e, scope);
        case "un": { const r = ev_un(e, scope); if (r !== undefined) return r; break; }
        case "pre": return ev_pre(e, scope);
        case "post": return ev_post(e, scope);
        case "cast": return ev_cast(e, scope);
        case "call": return evalCall(e, scope);
        case "new": return ev_new(e, scope);
        case "ctor": return ev_ctor(e, scope);
        case "newarr": return ev_newarr(e, scope);
        case "delete": return ev_delete(e, scope);
        case "sizeofT": return V("long", BigInt(sizeOfT(e.ty)));
        case "sizeofE": return ev_sizeofE(e, scope);
        case "super": throw err("runtime", "super тек әдіс шақыруда", e.line);
      }
      throw err("unsupported", `Өрнек түрі: ${e.k}`, e.line);
    }
    function sizeOfT(t) {
      if (t === "int" || t === "float") return 4; if (t === "long" || t === "double") return 8; if (t === "char" || t === "bool" || t === "byte") return 1; if (t === "short") return 2;
      if (t && t.k === "ptr") return 8;
      if (t && t.k === "arr") return 0;
      throw err("unsupported", `sizeof(${tStr(t)})`);
    }
    function jFlavor(line, t) { return t.flavor; }
    function lookupName(e, scope) {
      const c = lookup(scope, e.name);
      if (c) return c;
      const f = frames[frames.length - 1];
      if (f && (f.self || f.cls)) { const fc = fieldCell(f.self, f.cls, e.name, e.line, true); if (fc) return fc; }
      if (globals.has(e.name)) return globals.get(e.name);
      if (!J) {
        if (e.name === "cout" || e.name === "cerr") return { isStream: true, isOut: true, err: e.name === "cerr" };
        if (e.name === "cin") return M.cin || (M.cin = { isStream: true, isIn: true, ok: true });
        if (e.name === "endl") return new Cell("manip", "endl");
        const k = builtinConst(e.name, e.line, true); if (k) return new Cell(k.t, k.v);
      }
      return null;
    }
    function builtinConst(n, line, quiet) {
      const T = { INT_MAX: V("int", 2147483647), INT_MIN: V("int", -2147483648), LLONG_MAX: V("long", 9223372036854775807n), LLONG_MIN: V("long", -9223372036854775808n),
        "Integer.MAX_VALUE": V("int", 2147483647), "Integer.MIN_VALUE": V("int", -2147483648), "Long.MAX_VALUE": V("long", 9223372036854775807n), "Long.MIN_VALUE": V("long", -9223372036854775808n),
        "Double.MAX_VALUE": V("double", Number.MAX_VALUE), "Math.PI": V("double", Math.PI), M_PI: V("double", Math.PI), "Math.E": V("double", Math.E), "INT.MAX": V("int", 2147483647) };
      if (n in T) return T[n];
      if (quiet) return null;
      throw err("runtime", `«${n}» белгісіз`, line);
    }
    function memberVal(e, scope) {
      if (e.e.k === "name" && !lookup(scope, e.e.name)) {
        const q = e.e.name + "." + e.name;
        const k = builtinConst(q, e.line, true); if (k) return k;
        if (q === "System.out" || q === "System.err") return V("stream", { isOut: true, jerr: q === "System.err" });
        if (q === "System.in") return V("stream", { isIn: true });
      }
      if (e.e.k === "member" && e.e.e.k === "name" && e.e.e.name === "System") return V("stream", { isOut: true });
      if (e.e.k === "name" && cls(e.e.name) && !lookup(scope, e.e.name)) { const c = memberCell(e, scope); return V(c.t, c.v); }
      const b = evalE(e.e, scope);
      if (b.t && b.t.k === "arr" && e.name === "length" && J) { if (b.v === null) throw jthrow("NullPointerException", "Cannot read the array length because value is null", e.line); return V("int", b.v.cells.length); }
      const c = memberCell(e, scope);
      return V(c.t, c.v);
    }
    function coutWrite(r, scope) {
      if (r.k === "name" && r.name === "endl" && !lookup(scope, "endl")) { write("\n"); return; }
      if (r.k === "name" && (r.name === "fixed" || r.name === "boolalpha" || r.name === "noboolalpha") && !lookup(scope, r.name)) { if (r.name === "fixed") cfmt.fixed = true; else cfmt.boolalpha = r.name === "boolalpha"; return; }
      if (r.k === "call" && r.f.k === "name" && r.f.name === "setprecision") { cfmt.prec = num(evalE(r.args[0], scope).v); return; }
      if (r.k === "call" && r.f.k === "name" && r.f.name === "setw") { cfmt.width = num(evalE(r.args[0], scope).v); return; }
      const v = evalE(r, scope);
      if (v.v instanceof Obj && userOp("<<", [V("stream", { isOut: true }), v], r.line)) return;
      let s = show(v, true);
      if (cfmt.width) { s = s.padStart(cfmt.width); cfmt.width = 0; }
      write(s);
    }
    function cinRead(st, r, scope) {
      const c = lval(r, scope);
      if (!st.ok) return;
      if (c.t === "string") { const tk = readTok(); if (tk === null) { st.ok = false; return; } c.v = tk; return; }
      const tk = readTok();
      if (tk === null) { st.ok = false; if (isInt(c.t) && c.t !== "char") c.v = c.t === "long" ? 0n : 0; return; }
      if (c.t === "char") { c.v = tk.charCodeAt(0); inPos -= tk.length - 1; return; }
      const v = parseTok(tk, c.t, r.line);
      if (v === null) { st.ok = false; c.v = zero(c.t); return; }
      c.v = v;
    }
    function evalAssign(e, scope) {
      if (e.r.k === "init") {   // v = {1,2,3}
        const c = lval(e.l, scope);
        c.v = initValue(c.t, e.r, scope, e.line, null);
        return V(c.t, c.v);
      }
      if (e.l.k === "index") {   // map[k] = v: алдымен кілт
        const b = evalE(e.l.e, scope);
        if (b.v instanceof MapO) {
          const k = evalE(e.l.i, scope);
          const c = mapCell(b.v, conv(k.v, k.t, b.v.key, e.line), true, e.line);
          const r = evalE(e.r, scope);
          if (e.op === "=") assignTo(c, r, e.line); else assignTo(c, arith(e.op.slice(0, -1), V(c.t, c.v), r, e.line), e.line);
          return V(c.t, c.v);
        }
      }
      const c = lval(e.l, scope);
      const r = evalE(e.r, scope);
      if (!J && c.v instanceof Obj && c.t && c.t.k === "cls") {   // operator= , operator+=
        const self = Object.assign(V(c.t, c.v), { cell: c });
        const u = userOp(e.op, [self, r], e.line);
        if (u) return u;
        if (e.op !== "=") { const u2 = userOp(e.op.slice(0, -1), [self, r], e.line); if (u2) { assignTo(c, u2, e.line); return Object.assign(V(c.t, c.v), { cell: c }); } }
      }
      if (e.op === "=") {
        if (J && c.t === "String" && r.t !== "String" && r.t !== "null") throw err("runtime", "String-ке сан меншіктелмейді", e.line);
        assignTo(c, r, e.line);
      } else {
        const op = e.op.slice(0, -1);
        if (c.v === undefined && typeof c.t === "string") throw uninit(c, e.line);
        const cur = V(c.t, c.v);
        let res;
        if (op === "+" && (c.t === "string") && !J) res = V("string", c.v + (r.t === "char" ? String.fromCharCode(r.v) : r.t === "String" ? r.v.s : r.v));
        else if (c.t && c.t.k === "ptr") res = ptrArith(op, cur, r, e.line);
        else res = arith(op, cur, r, e.line);
        if (J && c.t === "String") { c.v = res.v; }
        else c.v = cloneVal(c.t, conv(res.v, res.t, c.t, e.line));
        if (c.boxed) c.box = boxId(c.boxed, c.v);
      }
      return Object.assign(V(c.t, c.v), { cell: c });
    }

    // ------------------------------------------------------------ Шақырулар
    function evalArgsFor(cands, argsE, scope) { return argsE.map((a) => evalArg(a, scope)); }
    class Pending { constructor(f, cls, self, args, line) { this.f = f; this.cls = cls; this.self = self; this.args = args; this.line = line; } }
    function evalCall(e, scope) {   // шақыруды табу бөлек (evalCall0), ал орындау - кіші фреймнен: рекурсия тереңірек жетеді
      const r = evalCall0(e, scope);
      if (!(r instanceof Pending)) return r;
      if (J && r.cls) ensureInit(r.cls, r.line);
      return callFunc(r.f, r.cls, r.self, r.args, r.line);
    }
    function evalCall0(e, scope) {
      const f = e.f;
      if (f.k === "name") {
        const name = f.name;
        const fr = frames[frames.length - 1];
        if (fr && fr.cls) {   // класс ішіндегі әдіс
          const ms = methodsNamed(fr.cls, name);
          if (ms.length) {
            const args = evalArgsFor(ms, e.args, scope);
            let m = pick(ms, args, name, e.line);
            if (m.f.isStatic) return new Pending(m.f, m.cls, null, args, e.line);
            if (!fr.self) throw err("runtime", `${name}: статикалық емес әдіс статикалық контексттен`, e.line);
            if (J ? !m.f.isPrivate : isVirtual(m.cls, m.f)) { const d = dispatch(J ? fr.self.cls : fr.self.vcls, m); if (d.cls !== m.cls) note(`виртуал шақыру: ${d.cls}.${name}() (нысанның нақты типі ${J ? fr.self.cls : fr.self.vcls})`); m = d; }
            return new Pending(m.f, m.cls, fr.self, args, e.line);
          }
        }
        if (funcs.has(name)) {
          const cs = funcs.get(name).map((x) => ({ f: x, cls: null }));
          const args = evalArgsFor(cs, e.args, scope);
          const m = pick(cs, args, name, e.line);
          return new Pending(m.f, null, null, args, e.line);
        }
        if (cls(name) && !J) {   // Point(1, 2) уақытша нысан
          const args = e.args.map((a) => evalArg(a, scope));
          const o = new Obj(name); construct(name, o, args, e.line);
          return V({ k: "cls", name }, o);
        }
        if (!J && CEXC[name] !== undefined) { const a = evalE(e.args[0], scope); return V({ k: "cls", name }, mkExc(name, a.t === "string" ? a.v : a.v.s)); }
        return cppBuiltin(name, e, scope);
      }
      if (f.k === "scope") {
        if (f.cls === "std") return evalCall(Object.assign({}, e, { f: { k: "name", name: f.name, line: f.line } }), scope);
        const c = cls(f.cls);
        if (c) {   // Base::method() не Class::static()
          const ms = methodsNamed(f.cls, f.name);
          const args = evalArgsFor(ms, e.args, scope);
          const m = pick(ms, args, f.name, e.line);
          const fr = frames[frames.length - 1];
          return callMethod(m.f, m.cls, m.f.isStatic ? null : fr.self, args, e.line);
        }
        throw err("unsupported", `${f.cls}::${f.name}`, e.line);
      }
      if (f.k === "member") return callMemberFn(f, e, scope);
      throw err("unsupported", "Шақыру түрі", e.line);
    }
    function callMethod(fn, clsName, self, args, line) {
      if (J && clsName) ensureInit(clsName, line);
      return callFunc(fn, clsName, self, args, line);
    }
    function callMemberFn(f, e, scope) {
      const name = f.name;
      // статикалық: ClassName.method(...) не кітапхана (Math.max ...)
      if (f.e.k === "name" && !lookup(scope, f.e.name) && !fieldOf(f.e.name)) {
        const cn = f.e.name;
        if (cls(cn)) {
          ensureInit(cn, e.line);
          const ms = methodsNamed(cn, name).filter((m) => m.f.isStatic);
          if (ms.length) { const args = e.args.map((a) => evalArg(a, scope)); const m = pick(ms, args, name, e.line); return callMethod(m.f, m.cls, null, args, e.line); }
        }
        const lib = javaLib(cn, name, e, scope);
        if (lib) return lib;
      }
      if (f.e.k === "super") {
        const fr = frames[frames.length - 1];
        const base = cls(fr.cls).base;
        const ms = methodsNamed(base, name);
        const args = e.args.map((a) => evalArg(a, scope));
        const m = pick(ms, args, name, e.line);
        return callMethod(m.f, m.cls, fr.self, args, e.line);
      }
      if (f.e.k === "member" && f.e.e.k === "name" && f.e.e.name === "System" && !lookup(scope, "System")) return printCall(f.e.name, name, e, scope);
      const recv = f.e.k === "this" ? (() => { const fr = frames[frames.length - 1]; return V(J ? { k: "cls", name: fr.cls } : { k: "ptr", to: { k: "cls", name: fr.cls } }, J ? fr.self : { base: new Cell({ k: "cls", name: fr.cls }, fr.self), i: 0 }); })() : evalArg(f.e, scope);
      let o = recv.v, st = recv.t, viaRef = !J && (f.arrow || f.e.k === "this");
      if (!J && recv.cell && recv.cell.name && scopeIsRef(scope, f.e)) viaRef = true;
      if (f.arrow) { if (!o) throw ub(`nullptr->${name}(): нөлдік көрсеткіш`, e.line); if (o.base) { o = o.base.v; if (o instanceof Obj && !o.alive) throw ub("Жойылған нысанның әдісі (dangling pointer)", e.line); } st = recv.t.to; }
      if (o instanceof Obj && cls(o.cls)) {
        const sname = st && st.k === "cls" ? st.name : o.cls;
        const ms = methodsNamed(sname, name);
        if (!ms.length) {
          if (J && (name === "equals" || name === "hashCode" || name === "toString" || name === "getClass")) return objectMethod(o, name, e, scope);
          if (o.msg !== undefined && (name === "getMessage" || name === "what")) return J ? V("String", o.msg) : V("String", intern(o.msg || ""));
          throw err("runtime", `${sname} класында ${name} әдісі жоқ`, e.line);
        }
        const args = e.args.map((a) => evalArg(a, scope));
        let m = pick(ms, args, name, e.line);
        if (m.f.isStatic) return callMethod(m.f, m.cls, null, args, e.line);
        const virt = J ? !m.f.isPrivate : isVirtual(m.cls, m.f) && viaRef;
        if (virt) { const d = dispatch(J ? o.cls : o.vcls, m); if (d.cls !== m.cls) note(`${J ? "" : "virtual: "}${d.cls}${J ? "." : "::"}${name}() шақырылды - айнымалының типі ${sname}, ал нысан ${o.cls}`); else if (sname !== o.cls) note(`${m.cls}${J ? "." : "::"}${name}() шақырылды (${J ? "қайта анықталмаған" : "virtual емес: айнымалы типі бойынша"})`); m = d; }
        else if (!J && sname !== o.cls) note(`${m.cls}::${name}() шақырылды: virtual емес, сондықтан көрсеткіштің/айнымалының типі (${sname}) шешеді`);
        return callMethod(m.f, m.cls, o, args, e.line);
      }
      if (o === null && J) throw jthrow("NullPointerException", `Cannot invoke "${name}()" because value is null`, e.line);
      if (o instanceof Obj && o.msg !== undefined) { if (name === "getMessage" || name === "what" || name === "toString") return name === "toString" ? V("String", jstr(o.cls + (o.msg ? ": " + o.msg.s : ""))) : (J ? V("String", o.msg) : V("String", intern(typeof o.msg === "string" ? o.msg : o.msg.s))); }
      return libMethod(recv, o, st, name, e, scope);
    }
    function scopeIsRef(scope, e) {
      if (e.k !== "name") return false;
      for (let s = scope; s; s = s.parent) if (s.vars.has(e.name)) return !!(s.refs && s.refs.has(e.name));
      return false;
    }
    function fieldOf(n) { const f = frames[frames.length - 1]; return f && (f.self || f.cls) ? fieldCell(f.self, f.cls, n, 0, true) : null; }
    function objectMethod(o, name, e, scope) {
      if (name === "equals") { const a = evalE(e.args[0], scope); return V("bool", o === a.v); }
      if (name === "hashCode") return V("int", o.id);
      if (name === "toString") return V("String", jstr(show(V({ k: "cls", name: o.cls }, o))));
      if (name === "getClass") return V("String", jstr(o.cls));
      throw err("unsupported", name, e.line);
    }
    function printCall(stream, name, e, scope) {
      const args = e.args.map((a) => evalE(a, scope));
      const toS = (a) => (a.t === "char" && J ? String.fromCharCode(a.v) : show(a));
      if (name === "println") { write((args.length ? toS(args[0]) : "") + "\n"); return V("void"); }
      if (name === "print") { write(toS(args[0])); return V("void"); }
      if (name === "printf" || name === "format") { write(jFormat(args[0].v.s, args.slice(1), lang)); return V("void"); }
      throw err("unsupported", `System.out.${name}`, e.line);
    }
    function arrOf(v, line) { if (v === null) throw jthrow("NullPointerException", null, line); return v; }
    function sortCells(cells, cmp) { const vals = cells.map((c) => c.v).sort(cmp || ((a, b) => (typeof a === "bigint" || typeof a === "number") ? (a < b ? -1 : a > b ? 1 : 0) : cmpKey(a, b))); cells.forEach((c, i) => { c.v = vals[i]; }); }
    function javaLib(cn, name, e, scope) {
      const A = () => e.args.map((a) => evalE(a, scope));
      const d = (x) => num(x.v);
      switch (cn) {
        case "Math": {
          const a = A();
          const T = a.length ? (a.length > 1 ? promote(a[0].t, a[1].t) : promote(a[0].t, "int")) : "double";
          switch (name) {
            case "max": return T === "double" ? V("double", Math.max(d(a[0]), d(a[1]))) : V(T, a[0].v > a[1].v || (a[0].v == a[1].v) ? conv(a[0].v, a[0].t, T) : conv(a[1].v, a[1].t, T));
            case "min": return T === "double" ? V("double", Math.min(d(a[0]), d(a[1]))) : V(T, a[0].v < a[1].v || (a[0].v == a[1].v) ? conv(a[0].v, a[0].t, T) : conv(a[1].v, a[1].t, T));
            case "abs": return T === "double" ? V("double", Math.abs(d(a[0]))) : T === "long" ? V("long", a[0].v < 0n ? BigInt.asIntN(64, -a[0].v) : a[0].v) : V("int", Math.abs(conv(a[0].v, a[0].t, "int")) | 0);
            case "pow": return V("double", Math.pow(d(a[0]), d(a[1])));
            case "sqrt": return V("double", Math.sqrt(d(a[0])));
            case "cbrt": return V("double", Math.cbrt(d(a[0])));
            case "floor": return V("double", Math.floor(d(a[0])));
            case "ceil": return V("double", Math.ceil(d(a[0])));
            case "round": return a[0].t === "double" ? V("long", BigInt(Math.floor(d(a[0]) + 0.5))) : V("int", d(a[0]));
            case "random": throw err("unsupported", "Math.random: нәтижесі әр іске қосуда әртүрлі", e.line);
            case "floorDiv": return V(T, T === "long" ? (() => { const x = a[0].v, y = a[1].v; let q = x / y; if ((x % y !== 0n) && ((x < 0n) !== (y < 0n))) q -= 1n; return q; })() : Math.floor(d(a[0]) / d(a[1])));
            case "floorMod": { const x = d(a[0]), y = d(a[1]); return V(T, ((x % y) + y) % y); }
            case "log": return V("double", Math.log(d(a[0])));
            case "log10": return V("double", Math.log10(d(a[0])));
          }
          break;
        }
        case "Integer": case "Long": case "Double": case "String": case "Character": case "Boolean": {
          const a = A();
          const s0 = () => (a[0].t === "String" ? a[0].v.s : String(a[0].v));
          if (name === "parseInt" || (cn === "Integer" && name === "valueOf" && a[0].t === "String")) { const s = s0(); if (!/^[+-]?\d+$/.test(s)) throw jthrow("NumberFormatException", `For input string: "${s}"`, e.line); return V("int", conv(Number(s), "int", "int")); }
          if (name === "parseLong") return V("long", BigInt(s0()));
          if (name === "parseDouble") return V("double", parseFloat(s0()));
          if (cn === "String" && (name === "valueOf" || name === "copyValueOf")) return V("String", jstr(a[0].t === "char" ? String.fromCharCode(a[0].v) : a[0].t && a[0].t.k === "arr" ? a[0].v.cells.map((c) => String.fromCharCode(c.v)).join("") : show(a[0])));
          if (cn === "String" && name === "format") return V("String", jstr(jFormat(a[0].v.s, a.slice(1), lang)));
          if (cn === "String" && name === "join") { const items = a[1].v instanceof Seq ? a[1].v.cells.map((c) => show(V(c.t, c.v))) : a.slice(1).map(show); return V("String", jstr(items.join(a[0].v.s))); }
          if (name === "toString") return V("String", jstr(show(a[0])));
          if (name === "valueOf") return a[0];
          if (cn === "Integer" && (name === "max" || name === "min")) return V("int", Math[name](a[0].v, a[1].v));
          if (cn === "Integer" && name === "compare") return V("int", Math.sign(a[0].v - a[1].v));
          if (cn === "Integer" && name === "toBinaryString") return V("String", jstr((a[0].v >>> 0).toString(2)));
          if (cn === "Integer" && name === "bitCount") { let x = a[0].v >>> 0, c = 0; while (x) { c += x & 1; x >>>= 1; } return V("int", c); }
          if (cn === "Character") {
            const c = String.fromCharCode(a[0].v);
            switch (name) {
              case "isDigit": return V("bool", /\d/.test(c)); case "isLetter": return V("bool", /\p{L}/u.test(c)); case "isLetterOrDigit": return V("bool", /[\p{L}\d]/u.test(c));
              case "isUpperCase": return V("bool", c !== c.toLowerCase()); case "isLowerCase": return V("bool", c !== c.toUpperCase()); case "isWhitespace": return V("bool", /\s/.test(c));
              case "toUpperCase": return V("char", c.toUpperCase().charCodeAt(0)); case "toLowerCase": return V("char", c.toLowerCase().charCodeAt(0));
              case "getNumericValue": return V("int", parseInt(c, 36));
            }
          }
          break;
        }
        case "Arrays": {
          const a = A();
          const arr = arrOf(a[0].v, e.line);
          if (name === "sort") { const lo = a.length > 2 ? d(a[1]) : 0, hi = a.length > 2 ? d(a[2]) : arr.cells.length; const part = arr.cells.slice(lo, hi); sortCells(part); return V("void"); }
          if (name === "toString") return V("String", jstr("[" + arr.cells.map((c) => show(V(c.t, c.v))).join(", ") + "]"));
          if (name === "fill") { for (const c of arr.cells) c.v = conv(a[1].v, a[1].t, c.t); return V("void"); }
          if (name === "copyOf") { const n = d(a[1]); const b = new Arr(arr.el, n, (i) => (i < arr.cells.length ? arr.cells[i].v : zero(arr.el))); return V(a[0].t, b); }
          if (name === "copyOfRange") { const lo = d(a[1]), hi = d(a[2]); const b = new Arr(arr.el, hi - lo, (i) => (lo + i < arr.cells.length ? arr.cells[lo + i].v : zero(arr.el))); return V(a[0].t, b); }
          if (name === "equals") { const b = a[1].v; return V("bool", arr.cells.length === b.cells.length && arr.cells.every((c, i) => c.v === b.cells[i].v)); }
          if (name === "stream") throw err("unsupported", "Stream API тренажерде қолдау көрсетілмейді", e.line);
          break;
        }
        case "Collections": {
          const a = A();
          const s = a[0].v;
          if (name === "sort") { sortCells(s.cells); return V("void"); }
          if (name === "reverse") { const vals = s.cells.map((c) => c.v).reverse(); s.cells.forEach((c, i) => { c.v = vals[i]; }); return V("void"); }
          if (name === "max" || name === "min") { const vals = s.cells.map((c) => c.v); let b = vals[0]; for (const x of vals) if (name === "max" ? x > b : x < b) b = x; return V(s.el, b); }
          if (name === "swap") { const i = d(a[1]), j = d(a[2]); const t = s.cells[i].v; s.cells[i].v = s.cells[j].v; s.cells[j].v = t; return V("void"); }
          break;
        }
        case "System": if (name === "exit") throw new ExitSig(); if (name === "currentTimeMillis" || name === "nanoTime") throw err("unsupported", "Уақыт функциялары", e.line); break;
        case "Objects": { const a = A(); if (name === "equals") return V("bool", a[0].v === a[1].v || (a[0].v instanceof JStr && a[1].v instanceof JStr && a[0].v.s === a[1].v.s)); break; }
      }
      return null;
    }
    function cppBuiltin(name, e, scope) {
      const A = () => e.args.map((a) => evalE(a, scope));
      const d = (x) => num(x.v);
      switch (name) {
        case "swap": { const a = lval(e.args[0], scope), b = lval(e.args[1], scope); const t = a.v; a.v = b.v; b.v = t; return V("void"); }
        case "max": case "min": { const a = A(); if (a.length === 1 && a[0].t === "init") { const xs = a[0].v.items.map((x) => evalE(x, scope)); let b = xs[0]; for (const x of xs) if (name === "max" ? x.v > b.v : x.v < b.v) b = x; return b; } if (tStr(a[0].t) !== tStr(a[1].t) && !(isInt(a[0].t) && isInt(a[1].t) && promote(a[0].t, a[1].t) === promote(a[1].t, a[0].t) && a[0].t === a[1].t)) { if (a[0].t !== a[1].t) throw err("runtime", `${name}: аргумент типтері бірдей болуы керек (${tStr(a[0].t)} және ${tStr(a[1].t)})`, e.line); } return name === "max" ? (a[1].v > a[0].v ? a[1] : a[0]) : (a[1].v < a[0].v ? a[1] : a[0]); }
        case "abs": { const a = A()[0]; if (a.t === "double") return V("double", Math.abs(a.v)); if (a.t === "long") return V("long", a.v < 0n ? -a.v : a.v); return V("int", Math.abs(a.v) | 0); }
        case "fabs": return V("double", Math.abs(d(A()[0])));
        case "pow": { const a = A(); return V("double", Math.pow(d(a[0]), d(a[1]))); }
        case "sqrt": return V("double", Math.sqrt(d(A()[0])));
        case "cbrt": return V("double", Math.cbrt(d(A()[0])));
        case "floor": return V("double", Math.floor(d(A()[0])));
        case "ceil": return V("double", Math.ceil(d(A()[0])));
        case "round": return V("double", Math.sign(d(A()[0])) * Math.round(Math.abs(d(A()[0]))));
        case "log": return V("double", Math.log(d(A()[0])));
        case "log2": return V("double", Math.log2(d(A()[0])));
        case "log10": return V("double", Math.log10(d(A()[0])));
        case "__gcd": case "gcd": { let [a, b] = A().map((x) => Math.abs(d(x))); while (b) [a, b] = [b, a % b]; return V("int", a); }
        case "to_string": { const a = A()[0]; return V("string", a.t === "double" ? a.v.toFixed(6) : String(a.v)); }
        case "stoi": { const a = A()[0]; return V("int", parseInt(a.t === "string" ? a.v : a.v.s, 10) | 0); }
        case "stoll": { const a = A()[0]; return V("long", BigInt(parseInt(a.t === "string" ? a.v : a.v.s, 10))); }
        case "make_pair": { const a = A(); return V({ k: "pair", a: a[0].t, b: a[1].t }, new Pair(a[0].t, a[0].v, a[1].t, a[1].v)); }
        case "sort": case "reverse": case "accumulate": case "min_element": case "max_element": case "fill": case "count": case "find": {
          const a = A();
          const R = (x) => (x.t && x.t.k === "arr" ? { base: x.v, i: 0 } : x.v);
          const lo = R(a[0]), hi = R(a[1]);
          if (!lo || !hi || lo.base !== hi.base) throw ub(`${name}: диапазон дұрыс емес`, e.line);
          const cells = lo.base.cells.slice(lo.i, hi.i);
          if (hi.i > lo.base.cells.length || lo.i < 0) throw ub(`${name}: диапазон шекарадан тыс`, e.line);
          if (name === "sort") { if (a.length > 2) { const g = a[2]; if (g.t === "fnref") { sortCells(cells, (x, y) => (truthy(callFunc(g.v, null, null, [V(cells[0].t, x), V(cells[0].t, y)], e.line)) ? -1 : truthy(callFunc(g.v, null, null, [V(cells[0].t, y), V(cells[0].t, x)], e.line)) ? 1 : 0)); return V("void"); } if (g.t === "greater") { sortCells(cells, (x, y) => (x > y ? -1 : x < y ? 1 : 0)); return V("void"); } } sortCells(cells); return V("void"); }
          if (name === "reverse") { const vals = cells.map((c) => c.v).reverse(); cells.forEach((c, i) => { c.v = vals[i]; }); return V("void"); }
          if (name === "fill") { for (const c of cells) c.v = conv(a[2].v, a[2].t, c.t); return V("void"); }
          if (name === "accumulate") { let s = a[2]; for (const c of cells) s = arith("+", s, V(c.t, c.v), e.line); return s; }
          if (name === "count") { let n = 0; for (const c of cells) if (c.v == a[2].v) n++; return V("long", BigInt(n)); }
          if (name === "find") { const k = cells.findIndex((c) => c.v == a[2].v); return V(a[0].t.k === "arr" ? { k: "ptr", to: a[0].t.el } : a[0].t, { base: lo.base, i: k < 0 ? hi.i : lo.i + k }); }
          let bi = 0; cells.forEach((c, i) => { if (name === "max_element" ? c.v > cells[bi].v : c.v < cells[bi].v) bi = i; });
          return V(a[0].t.k === "arr" ? { k: "ptr", to: a[0].t.el } : a[0].t, { base: lo.base, i: lo.i + bi });
        }
        case "greater": return V("greater", null);
        case "printf": { const a = A(); write(jFormat(a[0].t === "String" ? a[0].v.s : a[0].v, a.slice(1).map((x) => (x.t === "String" ? Object.assign({}, x, { str: x.v.s }) : x)), lang)); return V("int", 0); }
        case "getline": { const c = lval(e.args[1], scope); const s = readLine(); if (s === null) { M.cin && (M.cin.ok = false); } else c.v = s; return V("stream", M.cin || (M.cin = { isStream: true, isIn: true, ok: true })); }
        case "exit": throw new ExitSig();
        case "rand": case "srand": case "time": throw err("unsupported", "Кездейсоқ сандар: нәтижесі әр іске қосуда әртүрлі", e.line);
        case "isdigit": return V("int", /\d/.test(String.fromCharCode(d(A()[0]))) ? 1 : 0);
        case "isalpha": return V("int", /[A-Za-z]/.test(String.fromCharCode(d(A()[0]))) ? 1 : 0);
        case "toupper": return V("int", String.fromCharCode(d(A()[0])).toUpperCase().charCodeAt(0));
        case "tolower": return V("int", String.fromCharCode(d(A()[0])).toLowerCase().charCodeAt(0));
      }
      if (funcs.has(name)) return null;
      throw err("unsupported", `«${name}» функциясы тренажерде қолдау көрсетілмейді`, e.line);
    }
    function libMethod(recv, o, st, name, e, scope) {
      const A = () => e.args.map((a) => evalE(a, scope));
      const d = (x) => num(x.v);
      // жолдар
      if (recv.t === "String" || o instanceof JStr) {
        if (o === null) throw jthrow("NullPointerException", `Cannot invoke "String.${name}()" because value is null`, e.line);
        const s = o.s, a = A();
        const chk = (i, n) => { if (i < 0 || i > n) throw jthrow("StringIndexOutOfBoundsException", `index ${i}, length ${s.length}`, e.line); };
        switch (name) {
          case "length": return V("int", s.length);
          case "charAt": { const i = d(a[0]); if (i < 0 || i >= s.length) throw jthrow("StringIndexOutOfBoundsException", `Index ${i} out of bounds for length ${s.length}`, e.line); return V("char", s.charCodeAt(i)); }
          case "substring": { const i = d(a[0]), j = a.length > 1 ? d(a[1]) : s.length; if (i < 0 || j > s.length || i > j) throw jthrow("StringIndexOutOfBoundsException", `begin ${i}, end ${j}, length ${s.length}`, e.line); return V("String", jstr(s.slice(i, j))); }
          case "equals": return V("bool", a[0].v instanceof JStr && a[0].v.s === s);
          case "equalsIgnoreCase": return V("bool", a[0].v instanceof JStr && a[0].v.s.toLowerCase() === s.toLowerCase());
          case "compareTo": { const t = a[0].v.s; for (let i = 0; i < Math.min(s.length, t.length); i++) if (s[i] !== t[i]) return V("int", s.charCodeAt(i) - t.charCodeAt(i)); return V("int", s.length - t.length); }
          case "indexOf": { const x = a[0].t === "char" ? String.fromCharCode(a[0].v) : a[0].v.s; return V("int", s.indexOf(x, a.length > 1 ? d(a[1]) : 0)); }
          case "lastIndexOf": { const x = a[0].t === "char" ? String.fromCharCode(a[0].v) : a[0].v.s; return V("int", s.lastIndexOf(x)); }
          case "contains": return V("bool", s.includes(a[0].v.s));
          case "startsWith": return V("bool", s.startsWith(a[0].v.s));
          case "endsWith": return V("bool", s.endsWith(a[0].v.s));
          case "isEmpty": return V("bool", s.length === 0);
          case "toUpperCase": return V("String", jstr(s.toUpperCase()));
          case "toLowerCase": return V("String", jstr(s.toLowerCase()));
          case "trim": return V("String", jstr(s.trim()));
          case "concat": return V("String", jstr(s + a[0].v.s));
          case "replace": { const x = a[0].t === "char" ? String.fromCharCode(a[0].v) : a[0].v.s, y = a[1].t === "char" ? String.fromCharCode(a[1].v) : a[1].v.s; return V("String", jstr(s.split(x).join(y))); }
          case "toCharArray": return V({ k: "arr", el: "char" }, new Arr("char", s.length, (i) => s.charCodeAt(i)));
          case "split": { const parts = s.split(new RegExp(a[0].v.s)); while (parts.length && parts[parts.length - 1] === "") parts.pop(); return V({ k: "arr", el: "String" }, new Arr("String", parts.length, (i) => jstr(parts[i]))); }
          case "intern": return V("String", intern(s));
          case "hashCode": return V("int", jHash(s));
          case "repeat": return V("String", jstr(s.repeat(d(a[0]))));
          case "chars": throw err("unsupported", "Stream API", e.line);
        }
        throw err("unsupported", `String.${name}`, e.line);
      }
      if (recv.t === "string") {
        const cell = recv.cell, s = recv.v, a = A();
        switch (name) {
          case "length": case "size": return V("long", BigInt(s.length));
          case "substr": { const i = d(a[0]); if (i > s.length) throw ub("substr: басы жолдан тыс (std::out_of_range)", e.line); return V("string", s.substr(i, a.length > 1 ? d(a[1]) : undefined)); }
          case "push_back": cell.v = s + String.fromCharCode(d(a[0])); return V("void");
          case "pop_back": cell.v = s.slice(0, -1); return V("void");
          case "empty": return V("bool", s.length === 0);
          case "find": { const x = a[0].t === "char" ? String.fromCharCode(a[0].v) : a[0].t === "String" ? a[0].v.s : a[0].v; const k = s.indexOf(x, a.length > 1 ? d(a[1]) : 0); return V("long", k < 0 ? -1n : BigInt(k)); }
          case "at": { const i = d(a[0]); if (i < 0 || i >= s.length) throw err("runtime", `std::out_of_range: at(${i}), ұзындығы ${s.length}`, e.line); return V("char", s.charCodeAt(i)); }
          case "back": return V("char", s.charCodeAt(s.length - 1));
          case "front": return V("char", s.charCodeAt(0));
          case "append": cell.v = s + (a[0].t === "String" ? a[0].v.s : a[0].v); return V("void");
          case "insert": { const i = d(a[0]); cell.v = s.slice(0, i) + (a[1].t === "String" ? a[1].v.s : a[1].v) + s.slice(i); return V("void"); }
          case "erase": { const i = d(a[0]); cell.v = s.slice(0, i) + (a.length > 1 ? s.slice(i + d(a[1])) : ""); return V("void"); }
          case "c_str": return V("string", s);
          case "begin": return V({ k: "ptr", to: "char" }, { base: strArr(cell), i: 0 });
          case "end": return V({ k: "ptr", to: "char" }, { base: strArr(cell), i: s.length });
          case "compare": return V("int", s < a[0].v.s ? -1 : s > a[0].v.s ? 1 : 0);
        }
        throw err("unsupported", `string::${name}`, e.line);
      }
      if (o instanceof SB) {
        const a = A();
        switch (name) {
          case "append": o.s += a[0].t === "char" ? String.fromCharCode(a[0].v) : show(a[0]); return recv;
          case "toString": return V("String", jstr(o.s));
          case "length": return V("int", o.s.length);
          case "reverse": o.s = [...o.s].reverse().join(""); return recv;
          case "charAt": return V("char", o.s.charCodeAt(d(a[0])));
          case "setCharAt": o.s = o.s.slice(0, d(a[0])) + String.fromCharCode(d(a[1])) + o.s.slice(d(a[0]) + 1); return V("void");
          case "insert": o.s = o.s.slice(0, d(a[0])) + show(a[1]) + o.s.slice(d(a[0])); return recv;
          case "deleteCharAt": o.s = o.s.slice(0, d(a[0])) + o.s.slice(d(a[0]) + 1); return recv;
          case "setLength": { const n = d(a[0]); o.s = n <= o.s.length ? o.s.slice(0, n) : o.s + "\0".repeat(n - o.s.length); return V("void"); }
          case "delete": o.s = o.s.slice(0, d(a[0])) + o.s.slice(Math.min(d(a[1]), o.s.length)); return recv;
          case "indexOf": return V("int", o.s.indexOf(a[0].v.s));
          case "isEmpty": return V("boolean", o.s.length === 0);
        }
        throw err("unsupported", `StringBuilder.${name}`, e.line);
      }
      if (o && o.scanner) {
        const ln = e.line;
        const tk = (t) => { const x = readTok(); if (x === null) throw jthrow("NoSuchElementException", null, ln); return V(t, parseTok(x, t, ln)); };
        switch (name) {
          case "nextInt": return tk("int"); case "nextLong": return tk("long"); case "nextDouble": return tk("double");
          case "next": { const x = readTok(); if (x === null) throw jthrow("NoSuchElementException", null, ln); return V("String", jstr(x)); }
          case "nextLine": { const x = readLine(); if (x === null) throw jthrow("NoSuchElementException", "No line found", ln); return V("String", jstr(x)); }
          case "hasNext": case "hasNextInt": { const save = inPos; const x = readTok(); inPos = save; return V("bool", x !== null && (name === "hasNext" || /^[+-]?\d+$/.test(x))); }
          case "hasNextLine": return V("bool", inPos < input.length);
          case "close": return V("void");
        }
      }
      if (o instanceof Seq) return seqMethod(recv, o, name, e, scope);
      if (o instanceof MapO) {
        const a = A(), k = a.length ? conv(a[0].v, a[0].t, o.key, e.line) : null;
        switch (name) {
          case "count": case "containsKey": { const has = o.m.has(keyOf(o.key, k)); return name === "count" ? V("long", has ? 1n : 0n) : V("bool", has); }
          case "put": { const c = mapCell(o, k, true); const old = c.v; c.v = conv(a[1].v, a[1].t, o.val); if (J && BOXN[o.val]) c.box = a[1].box !== undefined && a[1].t === o.val ? a[1].box : boxId(BOXN[o.val], c.v); return V(o.val, old); }
          case "get": { const c = o.m.get(keyOf(o.key, k)); if (!c) return V(o.val, J ? null : zero(o.val)); return boxed(c); }
          case "getOrDefault": { const c = o.m.get(keyOf(o.key, k)); return c ? boxed(c) : (J && BOXN[o.val] && a[1].box === undefined ? Object.assign(V(a[1].t, a[1].v), { box: boxId(BOXN[o.val], a[1].v) }) : a[1]); }
          case "at": { const c = o.m.get(keyOf(o.key, k)); if (!c) throw err("runtime", "std::out_of_range: map::at - кілт жоқ", e.line); return Object.assign(V(c.t, c.v), { cell: c }); }
          case "size": return J ? V("int", o.m.size) : V("long", BigInt(o.m.size));
          case "isEmpty": case "empty": return V("bool", o.m.size === 0);
          case "erase": case "remove": { const had = o.m.delete(keyOf(o.key, k)); return V(J ? "bool" : "long", J ? had : had ? 1n : 0n); }
          case "clear": o.m.clear(); return V("void");
          case "keySet": { const s = new SetO(o.sorted, o.key, J); for (const [kk] of mapEntries(o)) s.m.set(keyOf(o.key, kk), kk); s.cap = o.cap; s.ordered = mapEntries(o).map((x) => x[0]); return V({ k: "set", el: o.key }, s); }
          case "values": { const s = new Seq("list", o.val); s.cells = mapEntries(o).map(([, c]) => new Cell(c.t, c.v)); return V({ k: "seq", flavor: "list", el: o.val }, s); }
          case "entrySet": { const s = new Seq("list", "pair"); s.cells = mapEntries(o).map(([kk, c]) => new Cell({ k: "pair" }, Object.assign(new Pair(o.key, kk, c.t, c.v), { live: c }))); return V({ k: "seq", flavor: "list", el: { k: "pair", a: o.key, b: o.val } }, s); }
          case "merge": { const c = mapCell(o, k, true); c.v = conv(c.v + num(a[1].v), o.val, o.val); if (J && BOXN[o.val]) c.box = boxId(BOXN[o.val], c.v); return boxed(c); }
          case "putIfAbsent": { const has = o.m.has(keyOf(o.key, k)); if (!has) mapCell(o, k, true).v = conv(a[1].v, a[1].t, o.val); return V("void"); }
        }
        throw err("unsupported", `map.${name}`, e.line);
      }
      if (o instanceof SetO) {
        const a = A(), k = a.length ? conv(a[0].v, a[0].t, o.el, e.line) : null;
        switch (name) {
          case "insert": case "add": { const kk = keyOf(o.el, k); const had = o.m.has(kk); if (!had) { o.m.set(kk, k); grow(o); } return V("bool", !had); }
          case "count": case "contains": { const has = o.m.has(keyOf(o.el, k)); return name === "count" ? V("long", has ? 1n : 0n) : V("bool", has); }
          case "erase": case "remove": { const had = o.m.delete(keyOf(o.el, k)); return V("bool", had); }
          case "size": return J ? V("int", o.m.size) : V("long", BigInt(o.m.size));
          case "empty": case "isEmpty": return V("bool", o.m.size === 0);
          case "clear": o.m.clear(); return V("void");
        }
        throw err("unsupported", `set.${name}`, e.line);
      }
      if (o instanceof Pair) {
        if (name === "getKey") return o.live ? V(o.first.t, o.first.v) : V(o.first.t, o.first.v);
        if (name === "getValue") return o.live ? V(o.live.t, o.live.v) : V(o.second.t, o.second.v);
        if (name === "setValue") { const a = A(); if (o.live) o.live.v = conv(a[0].v, a[0].t, o.live.t); o.second.v = o.live ? o.live.v : a[0].v; return V("void"); }
      }
      if (recv.t && recv.t.k === "arr" && J) { if (name === "clone") { const b = new Arr(o.el, o.cells.length, (i) => o.cells[i].v); return V(recv.t, b); } }
      if (recv.t === "stream" && o.isIn === undefined) { /* */ }
      if (J && recv.box) {   // Integer, Long ... әдістері
        const a = e.args.map((x) => evalE(x, scope));
        switch (name) {
          case "equals": return V("bool", !!a[0] && a[0].v !== null && a[0].t === recv.t && num(a[0].v) === num(recv.v));
          case "intValue": return V("int", conv(recv.v, recv.t, "int", e.line));
          case "longValue": return V("long", conv(recv.v, recv.t, "long", e.line));
          case "doubleValue": return V("double", num(recv.v));
          case "compareTo": return V("int", Math.sign(num(recv.v) - num(a[0].v)));
          case "hashCode": if (recv.t === "int" || recv.t === "short" || recv.t === "byte" || recv.t === "char") return V("int", conv(recv.v, recv.t, "int", e.line)); break;
          case "toString": return V("String", jstr(show(recv)));
        }
      }
      if (J && o && isNumT(recv.t)) throw err("runtime", `${tStr(recv.t)} қарапайым типінің әдісі жоқ`, e.line);
      throw err("unsupported", `.${name}() әдісі тренажерде қолдау көрсетілмейді`, e.line);
    }
    function strArr(cell) { const s = cell.v; const a = new Arr("char", s.length, (i) => s.charCodeAt(i)); a.label = cell.name; a.strCell = cell; return a; }
    function seqMethod(recv, o, name, e, scope) {
      const a = e.args.map((x) => evalE(x, scope));
      const d = (x) => num(x.v);
      const C = o.cells, f = o.flavor;
      const sz = () => (J ? V("int", C.length) : V("long", BigInt(C.length)));
      const empty = () => { if (!C.length) { if (J) throw jthrow(f === "jstack" ? "EmptyStackException" : "NoSuchElementException", null, e.line); throw ub(`Бос контейнерден алу (${name})`, e.line); } };
      const mk = (x) => { const c = new Cell(o.el, cloneVal(o.el, conv(x.v, x.t, o.el, e.line))); if (J && BOXN[o.el]) c.box = x.box !== undefined && x.t === o.el ? x.box : boxId(BOXN[o.el], c.v); return c; };
      switch (name) {
        case "size": return sz();
        case "empty": case "isEmpty": return V("bool", C.length === 0);
        case "clear": C.length = 0; return V("void");
        case "push_back": case "addLast": case "offerLast": C.push(mk(a[0])); return V("void");
        case "add": if (a.length === 2) { C.splice(d(a[0]), 0, mk(a[1])); return V("void"); } C.push(mk(a[0])); return V("bool", true);
        case "offer": C.push(mk(a[0])); return V("bool", true);
        case "push": if (f === "deque") C.unshift(mk(a[0])); else C.push(mk(a[0])); return J ? a[0] : V("void");
        case "addFirst": case "offerFirst": case "push_front": C.unshift(mk(a[0])); return V("void");
        case "pop_back": empty(); C.pop(); return V("void");
        case "pop_front": empty(); C.shift(); return V("void");
        case "pop": empty(); if (f === "cqueue") { C.shift(); return V("void"); } if (f === "deque") { const c = C.shift(); return V(c.t, c.v); } { const c = C.pop(); return f === "cstack" ? V("void") : V(c.t, c.v); }
        case "poll": case "pollFirst": { if (!C.length) return V(o.el, null); const c = C.shift(); return V(c.t, c.v); }
        case "pollLast": { if (!C.length) return V(o.el, null); const c = C.pop(); return V(c.t, c.v); }
        case "remove": if (f === "deque" && !a.length) { empty(); const c = C.shift(); return V(c.t, c.v); } { const i = d(a[0]); if (i < 0 || i >= C.length) throw jthrow("IndexOutOfBoundsException", `Index ${i} out of bounds for length ${C.length}`, e.line); const c = C.splice(i, 1)[0]; return V(c.t, c.v); }
        case "removeFirst": { empty(); const c = C.shift(); return V(c.t, c.v); }
        case "removeLast": { empty(); const c = C.pop(); return V(c.t, c.v); }
        case "top": empty(); return Object.assign(V(C[C.length - 1].t, C[C.length - 1].v), { cell: C[C.length - 1] });
        case "peek": case "peekFirst": if (!C.length) { if (f === "jstack") throw jthrow("EmptyStackException", null, e.line); return V(o.el, null); } { const c = f === "jstack" ? C[C.length - 1] : C[0]; return V(c.t, c.v); }
        case "peekLast": if (!C.length) return V(o.el, null); return V(C[C.length - 1].t, C[C.length - 1].v);
        case "front": case "getFirst": case "element": empty(); return Object.assign(V(C[0].t, C[0].v), { cell: C[0] });
        case "back": case "getLast": empty(); return Object.assign(V(C[C.length - 1].t, C[C.length - 1].v), { cell: C[C.length - 1] });
        case "get": { const i = d(a[0]); if (i < 0 || i >= C.length) throw jthrow("IndexOutOfBoundsException", `Index ${i} out of bounds for length ${C.length}`, e.line); return boxed(C[i]); }
        case "at": { const i = d(a[0]); if (i < 0 || i >= C.length) throw err("runtime", `std::out_of_range: vector::at(${i}), өлшемі ${C.length}`, e.line); return Object.assign(V(C[i].t, C[i].v), { cell: C[i] }); }
        case "set": { const i = d(a[0]); if (i < 0 || i >= C.length) throw jthrow("IndexOutOfBoundsException", `Index ${i} out of bounds for length ${C.length}`, e.line); const old = C[i].v; C[i].v = conv(a[1].v, a[1].t, o.el); if (J && BOXN[o.el]) C[i].box = a[1].box !== undefined && a[1].t === o.el ? a[1].box : boxId(BOXN[o.el], C[i].v); return V(o.el, old); }
        case "contains": return V("bool", C.some((c) => c.v === a[0].v || (c.v instanceof JStr && a[0].v instanceof JStr && c.v.s === a[0].v.s)));
        case "indexOf": return V("int", C.findIndex((c) => c.v === a[0].v || (c.v instanceof JStr && a[0].v instanceof JStr && c.v.s === a[0].v.s)));
        case "begin": return V({ k: "ptr", to: o.el }, { base: o, i: 0 });
        case "end": return V({ k: "ptr", to: o.el }, { base: o, i: C.length });
        case "resize": { const n = d(a[0]); while (C.length > n) C.pop(); while (C.length < n) C.push(new Cell(o.el, a.length > 1 ? conv(a[1].v, a[1].t, o.el) : zero(o.el))); return V("void"); }
        case "assign": { const n = d(a[0]); C.length = 0; for (let i = 0; i < n; i++) C.push(new Cell(o.el, conv(a[1].v, a[1].t, o.el))); return V("void"); }
        case "insert": { const pos = a[0].v; C.splice(pos.i, 0, mk(a[1])); return V("void"); }
        case "erase": { const pos = a[0].v; C.splice(pos.i, a.length > 1 ? a[1].v.i - pos.i : 1); return V("void"); }
        case "toString": return V("String", jstr(show(recv)));
      }
      throw err("unsupported", `${f}.${name}`, e.line);
    }

    // ------------------------------------------------------------ Инициализация
    function initValue(t, init, scope, line, dims) {
      if (dims && dims.length && !J) return mkCArr(t, dims, init, scope, line).v;
      if (init.k === "init") {
        if (t && t.k === "arr") return jArr(t.el, init, scope, line);
        if (t && t.k === "seq") { const s = new Seq(t.flavor, t.el); s.cells = init.items.map((it) => new Cell(t.el, it.k === "init" ? initValue(t.el, it, scope, line) : (() => { const x = evalE(it, scope); return cloneVal(t.el, conv(x.v, x.t, t.el, line)); })())); return s; }
        if (t && t.k === "pair") { const x = evalE(init.items[0], scope), y = evalE(init.items[1], scope); return new Pair(t.a, conv(x.v, x.t, t.a), t.b, conv(y.v, y.t, t.b)); }
        if (t && t.k === "cls") { const o = new Obj(t.name); construct(t.name, o, init.items.map((x) => evalArg(x, scope)), line); return o; }
        if (t && t.k === "set") { const s = new SetO(t.sorted, t.el, false); for (const it of init.items) { const x = evalE(it, scope); const k = conv(x.v, x.t, t.el); s.m.set(keyOf(t.el, k), k); } return s; }
        if (t && t.k === "map") { const m = new MapO(t.sorted, t.key, t.val, false); for (const it of init.items) { const k = evalE(it.items[0], scope), v = evalE(it.items[1], scope); mapCell(m, conv(k.v, k.t, t.key), true).v = conv(v.v, v.t, t.val); } return m; }
        if (init.items.length === 0) return zero(t);
        const x = evalE(init.items[0], scope); return conv(x.v, x.t, t, line);
      }
      const x = evalE(init, scope);
      if (!J && t && t.k === "cls") return x.v instanceof Obj ? (x.cell || x.v.heap ? copyObj(x.v, t.name, line) : sliceTo(x.v, t.name, line)) : x.v;
      if (!J && t === "string" && x.t === "String") return x.v.s;
      if (t === "auto") return cloneVal(x.t, x.v);
      if (J && t === "String" && x.t !== "String" && x.t !== "null") throw err("runtime", "String-ке сан меншіктелмейді", line);
      if (!J && t && t.k === "ptr" && x.t && x.t.k === "arr") return { base: x.v, i: 0 };
      if (x.t === "char" && t && t.k === "cls") return x.v;
      return adopt(t, cloneVal(t, conv(x.v, x.t, t, line)));
    }
    function adopt(t, v) {   // new HashMap<>(): элемент типтерін айнымалының типінен алады
      if (v && v.diamond && t && typeof t === "object") {
        if (v instanceof MapO && t.k === "map") { v.key = t.key; v.val = t.val; }
        else if (v instanceof SetO && t.k === "set") v.el = t.el;
        else if (v instanceof Seq && t.k === "seq") v.el = t.el;
        v.diamond = false;
      }
      return v;
    }
    function sliceTo(o, cn, line) { return o.cls === cn ? o : copyObj(o, cn, line); }

    // ------------------------------------------------------------ Нұсқаулар
    function execBlock(b, scope, noNew) {
      const s = noNew ? scope : new Scope(scope, scope.frame);
      const r = execList(b.body, s);
      if (!noNew) exitScope(s);
      return r;
    }
    function execList(list, scope) {
      for (let i = 0; i < list.length; i++) { const r = exec(list[i], scope); if (r) return r; }
      return undefined;
    }
    function declVar(d, scope, isGlobal) {
      if (d.bind) {   // auto [a, b] = pair
        const x = evalE(d.init, scope);
        const pr = x.v;
        if (!(pr instanceof Pair)) throw err("unsupported", "Құрылымдық байланыс тек pair үшін", d.line);
        const cells = [pr.first, pr.second];
        d.bind.forEach((n, i) => scope.vars.set(n, d.ref && x.cell ? cells[i] : new Cell(cells[i].t, cloneVal(cells[i].t, cells[i].v), n)));
        return;
      }
      let t = d.t;
      if (d.ref) {
        if (!d.init) throw err("runtime", "Сілтеме (&) бірден инициализациялануы керек", d.line);
        const a = evalArg(d.init, scope);
        let cell = a.cell;
        if (!cell) cell = new Cell(a.t, a.v, d.name);
        else cell = alias(cell, t, d.name);
        scope.vars.set(d.name, cell);
        if (!scope.refs) scope.refs = new Map();
        scope.refs.set(d.name, cell.name || "?");
        note(`${d.name} - ${cell.name || "мән"} айнымалысының екінші аты (сілтеме)`);
        return;
      }
      if (!isGlobal && d.mods && d.mods.includes("static") && !J) {   // функция ішіндегі static: бір рет жасалады
        if (!d._st) { d._st = new Cell(t, d.init ? initValue(t, d.init, scope, d.line, d.dims) : zero(t), d.name); d._st.keep = true; }
        scope.vars.set(d.name, d._st);
        return;
      }
      let cell;
      if (J && d.boxed && !isGlobal) {   // Integer x = ...: мән + нысан белгісі
        cell = new Cell(t, undefined, d.name); cell.boxed = d.boxed;
        if (d.init) { const x = evalE(d.init, scope); assignTo(cell, x, d.line); }
        declare(scope, d.name, cell, d.line);
        return;
      }
      if (!J && d.dims && d.dims.length) { const r = mkCArr(t, d.dims, d.init, scope, d.line); cell = new Cell(r.t, r.v, d.name); }
      else if (!J && t && t.k === "cls") {
        let o;
        if (d.init) {
          const x = evalE(d.init, scope);
          if (x.t === "init") { o = new Obj(t.name); construct(t.name, o, x.v.items.map((it) => evalArg(it, scope)), d.line); }
          else if (!(x.v instanceof Obj)) { o = new Obj(t.name); construct(t.name, o, [x], d.line); }
          else if (d.init.k === "call" && !x.cell && x.v.cls === t.name && !x.v.heap) o = x.v;   // уақытша нысан: көшіру жоқ (C++17)
          else o = copyObj(x.v, t.name, d.line);
        } else { o = new Obj(t.name); construct(t.name, o, (d.ctor || []).map((x) => evalArg(x, scope)), d.line); }
        o.vcls = t.name;
        cell = new Cell(t, o, d.name);
        if (!scope.owned) scope.owned = [];
        scope.owned.push(o);
      } else if (d.ctor && !J) {   // vector<int> v(5, 1); string s(3, 'a'); int x(5);
        const args = d.ctor.map((x) => evalE(x, scope));
        if (t && t.k === "seq") { const s = new Seq(t.flavor, t.el); const n = args.length ? num(args[0].v) : 0; if (args.length && args[0].v instanceof Seq) s.cells = args[0].v.cells.map((c) => new Cell(c.t, cloneVal(c.t, c.v))); else for (let i = 0; i < n; i++) s.cells.push(new Cell(t.el, args.length > 1 ? cloneVal(t.el, conv(args[1].v, args[1].t, t.el)) : zero(t.el))); cell = new Cell(t, s, d.name); }
        else if (t === "string" && args.length === 2) cell = new Cell(t, String.fromCharCode(num(args[1].v)).repeat(num(args[0].v)), d.name);
        else if (t && t.k === "pair") cell = new Cell(t, new Pair(t.a, conv(args[0].v, args[0].t, t.a), t.b, conv(args[1].v, args[1].t, t.b)), d.name);
        else cell = new Cell(t, args.length ? conv(args[0].v, args[0].t, t) : zero(t), d.name);
      } else if (d.init) {
        const v = initValue(t, d.init, scope, d.line, null);
        if (t === "auto") { const x = evalE(d.init, scope); t = x.t; }
        cell = new Cell(t, v, d.name);
        if (J && t && t.k === "seq" && v instanceof Seq) { /* ok */ }
      } else {
        if (!isGlobal && (J || (typeof t === "string" && t !== "string" && t !== "auto"))) cell = new Cell(t, undefined, d.name);   // инициализацияланбаған жергілікті: Java - компиляция қатесі, C++ - оқу UB
        else cell = new Cell(t, zero(t), d.name);
      }
      if (isGlobal) { globals.set(d.name, cell); cell.name = d.name; if (cell.v && typeof cell.v === "object" && "label" in cell.v) cell.v.label = d.name; }
      else declare(scope, d.name, cell, d.line);
    }
    class BrkSig { constructor() { this.k = "brk"; } }
    class ExitSig { }
    const BRK = { k: "brk" }, CONT = { k: "cont" };

    function ex_while(s, scope) {
      for (;;) {
        tick(s.line, scope);
        if (!truthy(evalE(s.c, scope))) return undefined;
        const r = execSub(s.body, scope);
        if (r === BRK) return undefined;
        if (r && r !== CONT) return r;
      }
    }
    function ex_do(s, scope) {
      for (;;) {
        const r = execSub(s.body, scope);
        if (r === BRK) return undefined;
        if (r && r !== CONT) return r;
        tick(s.line, scope);
        if (!truthy(evalE(s.c, scope))) return undefined;
      }
    }
    function ex_for(s, scope) {
      const fs = new Scope(scope, scope.frame);
      tick(s.line, fs);
      if (s.init) { if (s.init.k === "decl") for (const d of s.init.decls) declVar(d, fs, false); else for (const x of s.init.es) evalE(x, fs); }
      try {
        for (let first = true; ; first = false) {
          if (!first) { tick(s.line, fs); for (const u of s.upd) evalE(u, fs); }
          if (s.c && !truthy(evalE(s.c, fs))) return undefined;
          const r = execSub(s.body, fs);
          if (r === BRK) return undefined;
          if (r && r !== CONT) return r;
        }
      } finally { exitScope(fs); }
    }
    function ex_foreach(s, scope) {
      tick(s.line, scope);
      const coll = evalArg(s.coll, scope);
      let items;
      const v = coll.v;
      if (v === null) throw J ? jthrow("NullPointerException", null, s.line) : ub("nullptr", s.line);
      if (coll.t === "init") items = v.items.map((it) => { const x = evalE(it, scope); return new Cell(x.t, x.v); });
      else if (v instanceof Arr || v instanceof Seq) items = v.cells;
      else if (coll.t === "string") items = [...v].map((ch, i) => (s.ref ? { t: "char", get v() { return coll.cell.v.charCodeAt(i); }, set v(x) { coll.cell.v = coll.cell.v.slice(0, i) + String.fromCharCode(x) + coll.cell.v.slice(i + 1); } } : new Cell("char", ch.charCodeAt(0))));
      else if (v instanceof MapO) items = mapEntries(v).map(([k, c]) => new Cell({ k: "pair", a: v.key, b: v.val }, Object.assign(new Pair(v.key, k, c.t, c.v), { live: c })));
      else if (v instanceof SetO) items = (v.ordered || setItems(v)).map((k) => new Cell(v.el, k));
      else throw err("unsupported", "Бұл жиынды аралау қолдау көрсетілмейді", s.line);
      if (v instanceof MapO && s.ref) items.forEach((c) => { c.v.second = c.v.live; });
      for (const it of items) {
        const fs = new Scope(scope, scope.frame);
        if (s.bind) {
          const pr = it.v;
          fs.vars.set(s.bind[0], new Cell(pr.first.t, pr.first.v, s.bind[0]));
          fs.vars.set(s.bind[1], s.ref && pr.live ? pr.live : new Cell(pr.second.t, pr.second.v, s.bind[1]));
        } else if (s.ref) { fs.vars.set(s.name, it); if (!fs.refs) fs.refs = new Map(); fs.refs.set(s.name, "элемент"); }
        else { const t = s.t === "auto" ? it.t : s.t; fs.vars.set(s.name, new Cell(t, t && t.k === "cls" && !J ? copyObj(it.v, t.name, s.line) : cloneVal(t, conv(it.v, it.t, t, s.line)), s.name)); }
        const r = execSub(s.body, fs);
        exitScope(fs);
        if (r === BRK) return undefined;
        if (r && r !== CONT) return r;
        tick(s.line, scope);
      }
      return undefined;
    }
    function ex_return(s, scope) {
      tick(s.line, scope);
      if (!s.e) return { k: "ret", v: V("void") };
      const fr = frames[frames.length - 1];
      if (s.e.k === "init") return { k: "ret", v: V("init", s.e) };
      const k = s.e.k;
      const x = k === "name" || k === "index" || k === "member" || k === "deref" || k === "scope" ? evalArg(s.e, scope) : evalE(s.e, scope);
      let v = x;
      if (!J && x.v instanceof Obj && !x.v.heap && !fr.retRef) {   // сілтеме қайтарылса (A& f) көшірме жоқ
        const isLocal = s.e.k === "name" && lookup(scope, s.e.name) && !scopeIsRef(scope, s.e);
        if (isLocal) { for (let sc = scope; sc; sc = sc.parent) if (sc.owned) { const i = sc.owned.indexOf(x.v); if (i >= 0) sc.owned.splice(i, 1); } }   // NRVO: көшірілмейді
        else if (x.cell) v = V(x.t, copyObj(x.v, x.v.cls, s.line));
      }
      return { k: "ret", v: x.cell && !J ? Object.assign(V(v.t, cloneVal(v.t, v.v)), {}) : v, cell: x.cell };
    }
    function ex_throw(s, scope) {
      tick(s.line, scope);
      const x = evalE(s.e, scope);
      if (J && x.v === null) throw jthrow("NullPointerException", null, s.line);
      throw new XThrow(x.t, x.v, s.line);
    }
    function ex_switch(s, scope) {
      tick(s.line, scope);
      const x = evalE(s.e, scope);
      let i = s.cases.findIndex((c) => c.v && (() => { const y = evalE(c.v, scope); return x.t === "String" ? y.v.s === x.v.s : num(y.v) === num(x.v); })());
      if (i < 0) i = s.cases.findIndex((c) => !c.v);
      if (i < 0) return undefined;
      const sc = new Scope(scope, scope.frame);
      for (let k = i; k < s.cases.length; k++) {
        const r = execList(s.cases[k].body, sc);
        if (r === BRK) { exitScope(sc); return undefined; }
        if (r) { exitScope(sc); return r; }
      }
      exitScope(sc);
      return undefined;
    }
    function ex_decl(s, scope) { tick(s.line, scope); for (let i = 0; i < s.decls.length; i++) declVar(s.decls[i], scope, false); return undefined; }
    function ex_if(s, scope) { tick(s.line, scope); const c = truthy(evalE(s.c, scope)); if (c) return execSub(s.a, scope); if (s.b) return execSub(s.b, scope); return undefined; }
    function exec(s, scope) {
      switch (s.k) {
        case "block": return execBlock(s, scope);
        case "empty": return undefined;
        case "decl": return ex_decl(s, scope);
        case "expr": tick(s.line, scope); evalE(s.e, scope); return undefined;
        case "if": return ex_if(s, scope);
        case "while": return ex_while(s, scope);
        case "do": return ex_do(s, scope);
        case "for": return ex_for(s, scope);
        case "foreach": return ex_foreach(s, scope);
        case "return": return ex_return(s, scope);
        case "break": tick(s.line, scope); return BRK;
        case "continue": tick(s.line, scope); return CONT;
        case "throw": return ex_throw(s, scope);
        case "try": return execTry(s, scope);
        case "switch": return ex_switch(s, scope);
      }
      throw err("unsupported", `Нұсқау: ${s.k}`, s.line);
    }
    function execSub(s, scope) {   // if/цикл денесі: блок болмаса да жеке аймақ
      if (s.k === "block") return execBlock(s, scope);
      const sc = new Scope(scope, scope.frame);
      const r = exec(s, sc);
      exitScope(sc);
      return r;
    }
    function catches(c, x) {
      if (c.all) return true;
      for (const t of c.types) {
        if (typeof t === "string") { if (tStr(x.t) === t || (t === "string" && x.t === "String") || (isInt(t) && isInt(x.t) && t === x.t)) return true; if (t === "int" && x.t === "int") return true; continue; }
        if (t.k === "cls") { const xn = x.v instanceof Obj ? x.v.cls : (x.t && x.t.k === "cls" ? x.t.name : null); if (xn && isSub(xn, t.name)) return true; }
        if (t.k === "ptr" && t.to === "char" && x.t === "String") return true;
      }
      return false;
    }
    function execTry(s, scope) {
      tick(s.line, scope);
      let res, pending = null;
      const depth = frames.length;
      try {
        res = execBlock(s.body, scope);
      } catch (x) {
        if (!(x instanceof XThrow)) throw x;
        while (frames.length > depth) frames.pop();
        const c = s.catches.find((cc) => catches(cc, x));
        if (!c) pending = x;
        else {
          note(`ерекшелік ұсталды: ${x.v instanceof Obj ? x.v.cls : dval(x.t, x.v).s}`);
          const cs = new Scope(scope, scope.frame);
          if (c.name) cs.vars.set(c.name, new Cell(x.t, x.v, c.name));
          try { res = execBlock(c.body, cs, true); exitScope(cs); }
          catch (y) { if (!s.fin) throw y; pending = y; }
        }
      }
      if (s.fin) {
        note("finally блогы орындалады");
        const r = execBlock(s.fin, scope);
        if (r) return r;   // finally ішіндегі return/break алдыңғыны басады
      }
      if (pending) throw pending;
      return res;
    }

    // ------------------------------------------------------------ Іске қосу
    this.run = function () {
      let main = null, mainCls = null;
      if (J) {
        for (const c of classes.values()) { const m = c.methods.find((f) => f.name === "main" && f.isStatic); if (m) { main = m; mainCls = c.name; break; } }
        if (!main) throw err("runtime", "public static void main(String[] args) табылмады", 1);
        ensureInit(mainCls, main.line);
        callFunc(main, mainCls, null, [V({ k: "arr", el: "String" }, new Arr("String", 0, () => null))], main.line, `${mainCls}.main`);
      } else {
        const fr = pushFrame("<global>", null, null, 1);
        for (const c of classes.keys()) ensureInit(c, 1);
        for (const g of prog.globals) for (const d of g.decls) declVar(d, fr.scope, true);
        popFrame();
        const ms = funcs.get("main");
        if (!ms) throw err("runtime", "int main() табылмады", 1);
        const r = callFunc(ms[0], null, null, [], ms[0].line, "main");
        for (const o of [...heap]) if (o instanceof Obj && o.alive) note(`ескерту: ${o.cls}#${o.id} delete етілмеді (жад ағуы)`);
        return r;
      }
    };
    this.res = () => ({ out: outBuf, steps, ops, trace, leaks: [...heap].filter((o) => o instanceof Obj && o.alive).length });
    this.snap = (line) => snapshot(line);
    this.ExitSig = ExitSig;
    this.cfmt = cfmt;
    this.showThrow = (x) => {
      if (x.v instanceof Obj && J) return `Exception in thread "main" ${javaExcName(x.v.cls)}${x.v.msg ? ": " + x.v.msg.s : ""}`;
      if (x.v instanceof Obj) return `terminate called after throwing an instance of '${CEXC[x.v.cls] !== undefined ? "std::" + x.v.cls : x.v.cls}'${x.v.msg ? "\n  what():  " + x.v.msg : ""}`;
      return `terminate called after throwing an instance of '${tStr(x.t)}'`;
    };
  }
  const javaExcName = (n) => (JEXC[n] !== undefined ? (n === "InputMismatchException" || n === "NoSuchElementException" ? "java.util." + n : n === "IOException" ? "java.io.IOException" : "java.lang." + n) : n);

  function run(src, opts) {
    opts = opts || {};
    const lang = opts.lang === "java" ? "java" : "cpp";
    let prog;
    try { prog = parse(src, lang); }
    catch (e) { if (e instanceof XErr) return { ok: false, out: "", error: { kind: e.kind, msg: e.message, line: e.line }, trace: opts.trace ? [] : null, steps: 0, ops: 0 }; throw e; }
    const m = new Machine(prog, opts);
    let error = null;
    try { m.run(); }
    catch (e) {
      if (e instanceof m.ExitSig) { /* exit() */ }
      else if (e instanceof XThrow) error = { kind: "throw", msg: m.showThrow(e), line: e.line, exc: e.v && e.v.cls ? e.v.cls : tStr(e.t) };
      else if (e instanceof XErr) error = { kind: e.kind, msg: e.message, line: e.line };
      else if (e instanceof RangeError) error = { kind: "limit", msg: "Рекурсия тым терең: браузердегі тренажер шамамен 1000 деңгейге дейін жетеді (нақты компиляторда стек әлдеқайда үлкен). Рекурсияның тоқтайтынын тексер не кіріс өлшемін азайт.", line: 0 };
      else throw e;
    }
    const r = m.res();
    if (error && r.trace) { const s = m.snap(error.line || 0); s.error = error; r.trace.push(s); }
    // соңғы снимок соңғы операторды орындау АЛДЫНДА алынады: аяқталу күйін бөлек қадам етіп қосамыз
    else if (r.trace && r.trace.length && r.trace.length < (opts.traceCap || 3000)) { const s = m.snap(r.trace[r.trace.length - 1].line); s.end = true; r.trace.push(s); }
    return Object.assign({ ok: !error, error }, r);
  }

  const XLI = { run, parse, lex, fmtG, jDouble, XErr, version: 1 };
  if (typeof module !== "undefined" && module.exports) module.exports = XLI;
  else G.XLI = XLI;
})(typeof window !== "undefined" ? window : globalThis);
