/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
// «Код рентгені»: оқушының JavaScript кодына датчик қою (weave) және құмсалғыш ішіндегі жазғыш (recorder).
//   weave(файлдар)  - синтаксис ағашымен (Lezer) жүріп, мәтінге тек шақырулар қосады: __wx.w(орын, орта, өрнек).
//                     Орындалу реті, тұйықталу, this, генератор, await, жеке өрістер сол қалпында қалады, жол нөмірлері өзгермейді.
//   recorder(api,M) - құмсалғышта бәрінен бұрын орындалады: әр қадамды, айнымалыны, объектіні, кезекті жазып алады. Уақыт виртуал:
//                     таймер мен оқу серверінің жауабын күтпейміз, реті браузердегідей.
// Таза бөлігі node-та да жұмыс істейді: tests/academy/wx_trace.test.js.
(function (root) {
  "use strict";
  const A = "/*<x*/", Z = "/*x>*/";   // қосылған бөліктің шектері: функцияның toString() мәтінінен осы арқылы алынады
  const ext = (f) => (/\.([a-z]+)$/i.exec(f) || ["", ""])[1].toLowerCase();
  const isCode = (f) => /^(js|mjs|jsx|ts|tsx)$/.test(ext(f));

  // ---------- Мәтінге енгізу: бір орынға түскендері қосылған ретімен тұрады ----------
  function edits(code) {
    const list = [];
    return {
      add(at, ins) { list.push({ at, ins, o: list.length }); },
      put(at, ins, del) { list.push({ at, ins, o: list.length, del, raw: true }); },
      done() {
        list.sort((a, b) => a.at - b.at || a.o - b.o);
        let out = "", i = 0;
        for (const e of list) { if (e.at > i) { out += code.slice(i, e.at); i = e.at; } out += e.raw ? e.ins : A + e.ins + Z; if (e.del) i = Math.max(i, e.at + e.del); }
        return out + code.slice(i);
      },
    };
  }

  // ---------- Синтаксис ағашы: Lezer түйіндерінің жеңіл көшірмесі ----------
  const parsers = {};
  const noAttrs = (c) => c.replace(/(\bfrom\s*(["'])[^"'\n]+\2|\bimport\s*(["'])[^"'\n]+\3)(\s+(?:with|assert)\s*\{[^{}]*\})/g, (m, a, _1, _2, b) => a + b.replace(/[^\n]/g, " "));
  function ast(code, file) {
    const e = ext(file), d = e === "ts" ? "ts" : e === "tsx" ? "ts jsx" : "jsx";
    const P = parsers[d] || (parsers[d] = root.AO17LZ.js.parser.configure({ dialect: d }));
    let text = noAttrs(code), t = null;
    const swaps = new Map(), find = (n) => {   // [a[i], a[j]] = […]: сол жағын Lezer оқи алмайды, сондықтан талдағышқа орнына [$$$] беріледі
      for (let i = 1; i < n.c.length; i++) { const x = n.c[i], l = n.c[i - 1]; if (x.err && x.c[0] && x.c[0].k === "Equals" && /^(Array|Object)Expression$/.test(l.k) && !swaps.has(l.a)) { swaps.set(l.a, l); return true; } }
      return n.c.some(find);
    };
    for (let i = 0; i < 200; i++) {
      t = tree(P.parse(text).topNode, text);
      if (!t.bad || !find(t)) break;
      for (const l of swaps.values()) if (text[l.a + 1] !== "$" || l.b - l.a < 4) text = text.slice(0, l.a) + text[l.a] + "$".repeat(l.b - l.a - 2) + text.slice(l.b - 1);
    }
    if (swaps.size) (function put(n) { if (n.k === "AssignmentExpression" && swaps.has(n.c[0].a)) n.c[0] = { ...swaps.get(n.c[0].a), swap: true }; n.c.forEach(put); })(t);
    return t;
  }
  function tree(top, text) {
    const conv = (n) => {
      const o = { k: n.name, a: n.from, b: n.to, c: [], err: n.type.isError };
      for (let x = n.firstChild; x; x = x.nextSibling) { if (/Comment$/.test(x.name)) continue; const y = conv(x); o.c.push(y); if (y.err || y.bad) o.bad = true; }
      return order(o);
    }, op = (n) => (n.k === "BinaryExpression" && n.c[1] ? text.slice(n.c[1].a, n.c[1].b) : "");
    /** Lezer-дің басымдығы JavaScript-тен өзгеше екі орын: a ** b ** c оңнан оқылады, yield a + b - бүкіл өрнекті алады. */
    const order = (n) => {
      if (op(n) === "**" && op(n.c[0]) === "**" && n.c[2]) { const l = n.c[0], r = order({ ...n, a: l.c[2].a, c: [l.c[2], n.c[1], n.c[2]] }); return order({ ...n, c: [l.c[0], l.c[1], r] }); }
      if (/^(BinaryExpression|ConditionalExpression)$/.test(n.k) && n.c[0] && n.c[0].k === "YieldExpression" && n.c[0].c.length > 1) { const y = n.c[0], x = y.c[y.c.length - 1]; return { ...y, b: n.b, bad: n.bad, c: [...y.c.slice(0, -1), order({ ...n, a: x.a, c: [x, ...n.c.slice(1)] })] }; }
      if (n.k === "YieldExpression" && n.c[1] && text.slice(n.c[0].b, n.c[1].a).includes("\n")) n.bad = true;
      return n;
    };
    return conv(top);
  }
  const TYPES = /^(TypeAnnotation|TypeArgList|TypeParamList|TypePredicate|TypeAliasDeclaration|InterfaceDeclaration|AmbientDeclaration|NamespaceDeclaration|ObjectType|UnionType|IntersectionType|TypeName|FunctionSignature|Decorator|ArrayType|LiteralType|TupleType|VoidType|NullType|KeyofType|TypeofType|IndexedType|ParameterizedType|ConditionalType|ParenthesizedType|ThisType|TemplateType|ReadonlyType|UniqueType|InferredType|ImportType)$/;
  const FUN = /^(FunctionDeclaration|FunctionExpression|ArrowFunction|MethodDeclaration)$/;
  const isFn = (n) => FUN.test(n.k) || (n.k === "Property" && n.c.some((x) => x.k === "ParamList"));
  const kid = (n, k) => n.c.find((x) => x.k === k);
  const EXPR = /^(VariableName|Number|String|TemplateString|BooleanLiteral|RegExp|null|this|super|ArrayExpression|ObjectExpression|FunctionExpression|ArrowFunction|ClassExpression|ParenthesizedExpression|SequenceExpression|BinaryExpression|UnaryExpression|PostfixExpression|ConditionalExpression|AssignmentExpression|CallExpression|NewExpression|MemberExpression|TaggedTemplateExpression|AwaitExpression|YieldExpression|DynamicImport|ImportMeta|NewTarget|JSXElement|InstantiationExpression|PrefixCast)$/;
  /** Үлгідегі (pattern) атаулар мен әдепкі мәндер: {a, b: [c = 1, ...d]}. */
  function pattern(n, name, value) {
    if (n.k === "VariableDefinition") return name(n);
    const c = n.c;
    for (let i = 0; i < c.length; i++) {
      const x = c[i];
      if (TYPES.test(x.k)) continue;
      if (x.k === "Equals") { if (c[i + 1]) { const l = c[i - 1]; value(c[++i], l && /^(VariableDefinition|PropertyName|PropertyDefinition)$/.test(l.k) ? l : null); } } else if (n.k === "PatternProperty" && x.k === "[" && i === 0) { if (c[1]) value(c[1]); i = 2; } else if (/^(VariableDefinition|ObjectPattern|ArrayPattern|PatternProperty)$/.test(x.k)) pattern(x, name, value);
    }
  }

  // ---------- V8 қате хабарларындағы өрнек мәтіні: «getUser(...).name is not a function» ----------
  // Датчик қойылған кодта хабарда __wx.v(...) тұрар еді, сондықтан бастапқы өрнектің мәтіні алдын ала дайындалады.
  function spell(n, code) {
    const t = code.slice(n.a, n.b), IV = "(intermediate value)", c = n.c.filter((x) => !TYPES.test(x.k)), go = (x) => spell(x, code);
    switch (n.k) {
      case "VariableName": case "this": case "Number": return t;
      case "null": return "null";
      case "BooleanLiteral": return t;
      case "String": return '"' + t.slice(1, -1) + '"';
      case "ParenthesizedExpression": return c[1] ? go(c[1]) : IV;
      case "InstantiationExpression": return go(c[0]);
      case "MemberExpression": {
        const o = c[0].k === "super" ? IV : go(c[0]), q = c.some((x) => x.k === "?.") ? "?." : "", i = c.findIndex((x) => x.k === "[");
        if (i > 0) return o + q + "[" + (c[i + 1] ? go(c[i + 1]) : IV) + "]";
        const p = c[c.length - 1];
        return o + (q || ".") + code.slice(p.a, p.b);
      }
      case "CallExpression": case "TaggedTemplateExpression": return (c[0].k === "super" ? "super" : go(c[0])) + "(...)";
      case "NewExpression": return IV;
      case "BinaryExpression": return /^(as|satisfies)$/.test(c[1].k) ? go(c[0]) : `(${go(c[0])} ${code.slice(c[1].a, c[1].b)} ${go(c[2])})`;
      case "UnaryExpression": { const op = code.slice(c[0].a, c[0].b); return "(" + op + (/\w$/.test(op) ? " " : "") + go(c[1]) + ")"; }
      case "PostfixExpression": return code.slice(c[1].a, c[1].b) === "!" ? go(c[0]) : IV;
      case "AwaitExpression": return IV;
      default: return IV;
    }
  }

  // ==================================================================================================
  // Датчик қою
  // ==================================================================================================
  /** weave([{n, s}], {page}) -> { files, meta, units }. meta: орындар, функциялар, ауқымдар; units: синтаксисті түпнұсқада тексеруге. */
  function weave(files, o = {}) {
    const M = { files: files.map((f) => f.n), sites: [], fns: [], scopes: [], refs: [], units: [] };
    const G = scope(M, "top", null, null, 0, 0, -1);   // классикалық скрипттердің ортақ ауқымы
    const out = files.map((f) => ({ ...f })), todo = [], raw = [];
    let html = files.findIndex((f) => ext(f.n) === "html" && (!o.page || f.n === o.page));
    if (html < 0) html = files.findIndex((f) => ext(f.n) === "html");
    const used = new Map();   // бет қосқан скрипттер: файл -> модуль ме
    const plan = [];
    if (html >= 0) {
      const h = files[html].s, B = root.AO17WebLabBuild;
      for (const t of B.scan(h)) {
        if (t.close) continue;
        if (t.n === "script") {
          const at = (n) => { const x = t.attrs.find((y) => y.n === n); return x ? x.v : null; }, type = (at("type") || "").trim().toLowerCase(), src = at("src");
          if (type && type !== "module" && !/^((text|application)\/(x-)?(java|ecma)script)$/.test(type)) continue;
          if (src !== null) { const f = src.replace(/[?#].*$/, "").replace(/^\.?\//, ""), i = files.findIndex((x) => x.n === f); if (i >= 0) used.set(i, type === "module"); } else if (h.slice(t.cs, t.ce).trim()) plan.push({ f: html, a: t.cs, b: t.ce, mod: type === "module", as: "x.js" });
        } else for (const a of t.attrs) if (/^on[a-z]+$/.test(a.n) && a.v.trim()) plan.push({ f: html, a: a.s, b: a.e, on: a.n, v: a.v, tag: t.n });
      }
    }
    files.forEach((f, i) => { if (isCode(f.n) && f.n !== "server.js") plan.push({ f: i, a: 0, b: f.s.length, mod: used.get(i), file: true, as: f.n }); });
    for (const p of plan) {
      const code = p.on ? p.v : files[p.f].s.slice(p.a, p.b);
      todo.push(unit(M, G, p, code));
    }
    for (const u of todo) resolve(M, u);
    G.names.length = 0; G.kinds.length = 0;
    for (const n of G.map.keys()) { G.map.set(n, G.names.length); G.names.push(n); G.kinds.push(G.how.get(n)); }
    for (const r of M.refs) if (r.S === G) r.i = G.map.get(r.n);
    for (const u of todo) { u.G = G; generate(M, u); }
    // ---------- мәтінді орнына салу ----------
    files.forEach((f, i) => {
      const mine = todo.filter((u) => u.p.f === i);
      if (!mine.length) return;
      if (mine[0].p.file) out[i].s = mine[0].text; else { const E = edits(f.s); for (const u of mine) E.put(u.p.a, u.p.on ? `${u.p.on}="${u.text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;")}"` : u.text, u.p.b - u.p.a); out[i].s = E.done(); }
    });
    for (const u of todo) if (!u.p.on) raw.push({ f: files[u.p.f].n, file: !!u.p.file, mod: u.mod, code: u.check, line: u.p.file ? 0 : files[u.p.f].s.slice(0, u.p.a).split("\n").length - 1, woven: u.text });
    finish(M, G);
    return { files: out, meta: M, units: raw, unread: todo.filter((u) => u.lost).map((u) => files[u.p.f].n) };
  }

  // ---------- Ауқымдар ----------
  function scope(M, k, up, fn, a, b, f) {
    const S = { id: M.scopes.length, k, up, fn, a, b, f, names: [], kinds: [], map: new Map(), how: new Map(), hoist: [] };
    S.vs = /^(top|fn|static)$/.test(k) ? S : up.vs;
    M.scopes.push(S);
    return S;
  }
  function declare(S, name, how) {
    const old = S.how.get(name);
    if (old === undefined || (how === "fn" && old === "var")) S.how.set(name, how);
    if (!S.map.has(name)) { S.map.set(name, S.names.length); S.names.push(name); S.kinds.push(how); } else if (how === "fn") S.kinds[S.map.get(name)] = "fn";
  }
  const lookup = (S, name) => { for (let x = S; x; x = x.up) if (x.map.has(name)) return x; return null; };

  /** Бір код бөлігі: файл, <script> ішіндегі мәтін не onclick="…". Бірінші жүріс: атаулар мен ауқымдар. */
  function unit(M, G, p, code) {
    const pre = p.on ? "function " + p.on + "(event){" : "", text = pre + code + (p.on ? "\n}" : ""), t = ast(text, p.as || "x.js");
    const U = { p, code: text, tree: t, off: p.on ? p.a - pre.length : p.a, pre: pre.length, f: p.f, on: p.on, refs: [], fn: null };
    const esm = t.c.some((x) => /^(ImportDeclaration|ExportDeclaration)$/.test(x.k)) || p.mod === true || (/^tsx?$/.test(ext(M.files[p.f])) && p.file);
    const tla = !p.on && (function find(n) { return n.c.some((x) => x.k === "AwaitExpression" || (x.k === "ForStatement" && x.c[1] && x.c[1].k === "await") || (!isFn(x) && find(x))); })(t);
    U.mod = esm || tla;
    U.S = U.mod ? scope(M, "top", G, null, p.a, p.b, p.f) : G;
    U.strict = U.mod || /^\s*(["'])use strict\1/.test(code);
    U.id = M.units.length;
    M.units.push({ f: p.f, a: p.a, b: p.b, mod: U.mod, on: p.on || "", sc: U.S.id });
    const at = (n) => text.slice(n.a, n.b);
    const ref = (n, S, w) => { const r = { n: at(n), a: n.a, b: n.b, S0: S, w, F: cur, U }; U.refs.push(r); };
    let cur = null;   // қазіргі функция

    function names(n, S, how) { pattern(n, (x) => { declare(S, at(x), how); const r = { n: at(x), a: x.a, b: x.b, S0: S, w: 2, F: cur, U }; U.refs.push(r); }, (v) => bind(v, S0)); }
    let S0 = null;
    function funcs(n, S) {
      const f = { id: M.fns.length, f: p.f, a: n.a, b: n.b, up: cur, S: null, names: [], how: "", th: false, caps: new Map(), n: "" }, tok = n.c.map((x) => x.k);
      const pi = n.c.findIndex((x) => x.k === "ParamList"), head = tok.slice(0, pi < 0 ? tok.length : pi);
      f.async = head.includes("async"); f.gen = head.includes("Star");
      f.arrow = n.k === "ArrowFunction";
      f.how = f.arrow ? "arrow" : head.includes("get") && head.length > 1 ? "get" : head.includes("set") && head.length > 1 ? "set" : n.k === "MethodDeclaration" || n.k === "Property" ? "method" : "fn";
      const nm = n.k === "MethodDeclaration" || n.k === "Property" ? n.c.slice(0, pi).filter((x) => /Definition$|^String$|^Number$/.test(x.k)).pop() : f.arrow ? null : kid(n, "VariableDefinition");
      f.n = nm ? at(nm).replace(/^(["'])(.*)\1$/, "$2") : "";
      f.nm = nm;
      if (n.k === "MethodDeclaration" && f.n === "constructor" && !head.includes("static")) f.how = "ctor";
      M.fns.push(f);
      n.fn = f;
      if (n.k === "FunctionDeclaration" && nm) { declare(S, f.n, "fn"); S.hoist = S.hoist.filter((x) => x.n !== f.n); S.hoist.push(f); U.refs.push({ n: f.n, a: nm.a, b: nm.b, S0: S, w: 2, F: cur, U }); }
      const was = cur, s0 = S0, F = scope(M, "fn", S, f, n.a, n.b, p.f);
      cur = f; f.S = F; f.upS = S;
      const pl = n.c[pi];
      if (pl) { S0 = S; for (let i = 0; i < pl.c.length; i++) { const x = pl.c[i]; if (/^(VariableDefinition|ObjectPattern|ArrayPattern)$/.test(x.k)) names(x, F, "param"); else if (x.k === "Equals") { cur = was; if (pl.c[i + 1]) bind(pl.c[++i], S); cur = f; } } }
      f.params = [...F.names];
      const body = n.c[n.c.length - 1];
      f.body = body && body.k === "Block" ? body : f.arrow && body && EXPR.test(body.k) ? body : null;
      if (f.body) { if (f.body.k === "Block") { hoistVars(f.body, F); f.body.c.forEach((x) => bind(x, F)); } else bind(f.body, F); }
      if (n.k === "Property" || n.k === "MethodDeclaration") { cur = was; const i = tok.indexOf("["); if (i >= 0 && i < pi) bind(n.c[i + 1], S); }
      cur = was; S0 = s0;
      return f;
    }
    function hoistVars() { /* var атаулары bind кезінде өзінің функция ауқымына түседі */ }
    function each(list, S) { list.forEach((x) => bind(x, S)); }
    function bind(n, S) {
      const k = n.k;
      if (TYPES.test(k)) return;
      if (isFn(n)) { funcs(n, S); return; }
      if (k === "VariableName") { if (cur && cur.gen && at(n) === "yield") { n.k = "YieldExpression"; n.c = [{ k: "yield", a: n.a, b: n.b, c: [] }]; } else ref(n, S, 0); return; }
      if (k === "this") { for (let f = cur; f; f = f.up) { f.th = true; if (!f.arrow) break; } return; }
      if (k === "VariableDeclaration") {
        const how = n.c[0].k, T = how === "var" ? S.vs : S, old = S0;
        S0 = S;
        for (let i = 1; i < n.c.length; i++) { const x = n.c[i]; if (/^(VariableDefinition|ObjectPattern|ArrayPattern)$/.test(x.k)) names(x, T, how); else if (x.k === "Equals") { if (n.c[i + 1]) bind(n.c[++i], S); } }
        S0 = old;
        return;
      }
      if (k === "ClassDeclaration" || k === "ClassExpression") {
        const v = kid(n, "VariableDefinition");
        if (v && k === "ClassDeclaration") { declare(S, at(v), "class"); U.refs.push({ n: at(v), a: v.a, b: v.b, S0: S, w: 2, F: cur, U }); }
        n.c.forEach((x) => {
          if (x.k !== "ClassBody") { if (x !== v && EXPR.test(x.k)) bind(x, S); return; }
          x.c.forEach((m) => {
            if (m.k === "MethodDeclaration") funcs(m, S); else if (m.k === "StaticBlock") { const B = scope(M, "static", S, cur, m.a, m.b, p.f); m.S = B; const b = kid(m, "Block"); if (b) each(b.c, B); } else if (m.k === "PropertyDeclaration") { const i = m.c.findIndex((y) => y.k === "Equals"), j = m.c.findIndex((y) => y.k === "["); if (j >= 0 && m.c[j + 1]) bind(m.c[j + 1], S); if (i >= 0 && m.c[i + 1]) { const was = cur; bind(m.c[i + 1], S); cur = was; } }
          });
        });
        return;
      }
      if (k === "ImportDeclaration") { if (n.c[1] && n.c[1].k === "type" && n.c[2] && n.c[2].k !== "from" && n.c[2].k !== ",") return; const go = (x) => { for (let i = 0; i < x.c.length; i++) { const y = x.c[i]; if (y.k === "type" && x.k === "ImportGroup") { while (x.c[i + 1] && x.c[i + 1].k !== ",") i++; } else if (y.k === "VariableDefinition") { declare(S, at(y), "import"); U.refs.push({ n: at(y), a: y.a, b: y.b, S0: S, w: 2, F: cur, U }); } else go(y); } }; go(n); return; }
      if (k === "ExportDeclaration") { if (n.c.some((x) => x.k === "from") || (n.c[1] && n.c[1].k === "type")) return; n.c.forEach((x) => { if (x.k === "ExportGroup") x.c.forEach((y, i) => { if (y.k === "VariableName" && (!i || x.c[i - 1].k !== "as")) ref(y, S, 0); }); else bind(x, S); }); return; }
      if (k === "EnumDeclaration") { const v = kid(n, "TypeDefinition"); if (v) declare(S, at(v), "enum"); return; }
      if (k === "Block") { n.S = scope(M, "block", S, cur, n.a, n.b, p.f); each(n.c, n.S); return; }
      if (k === "ForStatement") {
        const h = n.c.find((x) => /^For(Of|In)?Spec$/.test(x.k)), body = n.c[n.c.length - 1];
        if (!h) return each(n.c, S);
        const plain = h.k === "ForSpec", d = plain ? kid(h, "VariableDeclaration") : null, kw = plain ? (d ? d.c[0].k : "") : (h.c.find((x) => /^(let|const|var)$/.test(x.k)) || { k: "" }).k;
        const F = kw === "let" || kw === "const" ? (n.S = scope(M, plain ? "for" : "each", S, cur, n.a, n.b, p.f)) : S;
        if (F !== S) F.kw = kw;
        if (plain) h.c.forEach((x) => bind(x, F)); else {
          let of = false;
          for (const x of h.c) { if (x.k === "of" || x.k === "in") { of = true; continue; } if (of) { if (EXPR.test(x.k)) bind(x, S); } else if (/^(VariableDefinition|ObjectPattern|ArrayPattern)$/.test(x.k)) { S0 = S; if (kw) names(x, kw === "var" ? S.vs : F, kw); else assigned(x, S); } else if (EXPR.test(x.k)) target(x, S); }
        }
        if (body !== h) bind(body, F);
        return;
      }
      if (k === "CatchClause") {
        n.S = scope(M, "catch", S, cur, n.a, n.b, p.f);
        const v = n.c.find((x) => /^(VariableDefinition|ObjectPattern|ArrayPattern)$/.test(x.k)), b = kid(n, "Block");
        S0 = S;
        if (v) names(v, n.S, "catch");
        if (b) bind(b, n.S);
        return;
      }
      if (k === "SwitchStatement") { n.c.forEach((x) => { if (x.k !== "SwitchBody") bind(x, S); else { n.S = scope(M, "switch", S, cur, x.a, x.b, p.f); x.c.forEach((y) => bind(y, n.S)); } }); return; }
      if (k === "AssignmentExpression") {
        const l = n.c[0];
        if (l.k === "VariableName") ref(l, S, 1); else if (/Pattern$/.test(l.k)) assigned(l, S); else bind(l, S);
        if (l.swap) (function put(x) { if (x.k === "VariableName") ref(x, S, 1); else if (/^(ArrayExpression|ObjectExpression|Property)$/.test(x.k)) x.c.forEach(put); })(l);
        if (n.c[2]) bind(n.c[2], S);
        return;
      }
      if (k === "PostfixExpression" || (k === "UnaryExpression" && /^(\+\+|--)$/.test(at(n.c[0])))) { n.c.forEach((x) => { if (x.k === "VariableName") ref(x, S, at(n).includes("!") ? 0 : 1); else bind(x, S); }); return; }
      if (k === "Property") { const s = n.c.length === 1 && n.c[0].k === "PropertyDefinition" ? n.c[0] : null; if (s) { ref(s, S, 0); return; } }
      if (k === "Label" || k === "PropertyName" || k === "PropertyDefinition") return;
      each(n.c, S);
    }
    /** [a, b] = …: атаулар жаңа емес, бұрынғы айнымалыларға жазылады. */
    function assigned(n, S) { pattern(n, (x) => ref(x, S, 1), (v) => bind(v, S)); }
    function target(n, S) { if (n.k === "VariableName") ref(n, S, 1); else bind(n, S); }
    if (p.on) { U.fn = funcs(t.c[0], G); G.map.delete(p.on); G.how.delete(p.on); G.names.length = 0; G.kinds.length = 0; let i = 0; for (const n of G.map.keys()) { G.map.set(n, i++); G.names.push(n); G.kinds.push(G.how.get(n)); } G.hoist = G.hoist.filter((x) => x !== U.fn); U.fn.n = p.on; U.refs = U.refs.filter((r) => r.a >= U.pre); } else each(t.c, U.S);
    return U;
  }
  /** Атауды ауқымға байлау, тұйықталу ұстап қалатын айнымалылар. */
  function resolve(M, U) {
    for (const r of U.refs) {
      let S = lookup(r.S0, r.n);
      if (!S && r.w === 1 && !U.strict && !U.on) { declare(U.S, r.n, "implicit"); S = U.S; }   // let жазылмаған меншіктеу: window қасиеті
      if (!S) continue;
      r.S = S; r.i = S.map.get(r.n);
      if (S.k !== "top") for (let f = r.F; f && f !== S.fn; f = f.up) f.caps.set(S.id + ":" + r.n, [S, r.n]);
      M.refs.push(r);
    }
  }
  /** Қажетсіз сілтемелерді алып, мәліметті жинақы түрге келтіру. */
  function finish(M, G) {
    M.scopes = M.scopes.map((S) => ({ k: S.k, up: S.up ? S.up.id : -1, fn: S.fn ? S.fn.id : -1, names: S.names, kinds: S.kinds, a: S.a, b: S.b, f: S.f }));
    M.refs = M.refs.map((r) => [r.U.f, r.a + r.U.off, r.b + r.U.off, r.S.id, r.S === G ? G.map.get(r.n) : r.i, r.w]);
    M.fns = M.fns.map((f) => ({ n: f.n, k: f.how, as: f.async ? 1 : 0, g: f.gen ? 1 : 0, f: f.f, a: f.a + (f.off || 0), b: f.b + (f.off || 0), p: f.params, sc: f.S.id, up: f.upS.id, th: f.th ? 1 : 0, caps: [...f.caps.values()].map(([S, n]) => [S.id, S.map.get(n)]), s: f.site }));
  }

  // ---------- Екінші жүріс: шақыруларды енгізу ----------
  function generate(M, U) {
    const { code, off, f: fi } = U, E = edits(code), lim = U.pre;
    const at = (n) => code.slice(n.a, n.b), X = "__wx.";
    let stm = -1;   // қазіргі нұсқаудың орны
    const site = (k, n, x) => { M.sites.push(Object.assign({ f: fi, a: n.a + off, b: n.b + off, k, t: stm }, x)); return M.sites.length - 1; };
    const reader = (S) => (S.names.length ? S.names.length === 1 ? `()=>${S.names[0]}` : `(__k)=>{switch(__k){${S.names.map((n, i) => `case ${i}:return ${n}`).join(";")}}}` : "0");
    const hoisted = (S, all) => { const l = (all || S.hoist).filter((f) => f.body && f.n); return l.length ? `,[${l.map((f) => f.id + "," + f.n).join(",")}]` : ""; };
    const where = (n, S) => { const T = lookup(S, at(n)); return T ? [T.id, T.map.get(at(n))] : null; };

    // ---------- нұсқаулар ----------
    const SILENT = /^(FunctionDeclaration|ImportDeclaration|Block|;|EnumDeclaration|LabeledStatement|⚠)$/;
    function list(nodes, S, env) {
      for (const n of nodes) {
        if (n.err || TYPES.test(n.k) || /^[{}]$/.test(n.k)) continue;
        stmt(n, S, env);
      }
    }
    const mark = (n, k, env) => { const s = site("s", n, { w: k }); stm = s; M.sites[s].t = s; E.add(n.a, `${X}s(${s},${env});`); return s; };
    const KIND = { VariableDeclaration: "decl", ExpressionStatement: "expr", ReturnStatement: "return", IfStatement: "if", ForStatement: "for", WhileStatement: "while", DoStatement: "do", SwitchStatement: "switch", ThrowStatement: "throw", TryStatement: "try", BreakStatement: "break", ContinueStatement: "continue", ClassDeclaration: "class", DebuggerStatement: "debugger", ExportDeclaration: "export" };
    function directives(nodes) { let i = 0; while (nodes[i] && nodes[i].k === "ExpressionStatement" && nodes[i].c[0] && nodes[i].c[0].k === "String" && nodes[i].c.every((x) => /^(String|;)$/.test(x.k))) i++; return i; }
    function stmt(n, S, env, quiet) {
      const k = n.k;
      if (k === "LabeledStatement") { let b = n.c[n.c.length - 1]; while (b && b.k === "LabeledStatement") b = b.c[b.c.length - 1]; if (b && KIND[b.k]) { const s = site("s", n, { w: KIND[b.k] }); stm = s; M.sites[s].t = s; E.add(n.a, `${X}s(${s},${env});`); } if (b) stmt(b, S, env, true); return; }
      if (k === "ExportDeclaration" && (n.c.some((x) => /^(from|ExportGroup)$/.test(x.k)) || (n.c[1] && n.c[1].k === "type") || n.c.some((x) => /^(FunctionDeclaration|InterfaceDeclaration|TypeAliasDeclaration|EnumDeclaration|AmbientDeclaration)$/.test(x.k)))) { const f = n.c.find((x) => x.k === "FunctionDeclaration"); if (f) func(f, S, env); return; }
      if (!SILENT.test(k) && !quiet) mark(n, KIND[k] || k, env);
      const own = stm;
      switch (k) {
        case "VariableDeclaration": decl(n, S, env, n.b); break;
        case "ExpressionStatement": {
          const x = n.c[0];
          if (!x) break;
          if (n.bad) { E.add(n.b, `;${X}a(${site("raw", n)},${env});`); break; }   // талдағыш түсінбеген нұсқау: [a[i], a[j]] = [a[j], a[i]]
          expr(x, S, env, { top: 1 });
          break;
        }
        case "FunctionDeclaration": func(n, S, env); break;
        case "ClassDeclaration": { klass(n, S, env); const v = kid(n, "VariableDefinition"); if (v) E.add(n.b, `;${X}d(${site("d", n, { v: [where(v, S)], w: "class" })},${env});`); break; }
        case "ReturnStatement": {
          const x = n.c.find((y) => EXPR.test(y.k)), s = site("r", n);
          if (n.bad) break;
          if (x) { E.add(x.a, `${X}r(${s},${env},` + par(x)); expr(x, S, env, {}); E.add(x.b, rap(x) + ")"); } else E.add(n.c[0].b, ` ${X}r(${s},${env})`);
          break;
        }
        case "ThrowStatement": { const x = n.c.find((y) => EXPR.test(y.k)); if (x && !n.bad) { E.add(x.a, `${X}h(${site("h", n)},${env},` + par(x)); expr(x, S, env, {}); E.add(x.b, rap(x) + ")"); } break; }
        case "IfStatement": {
          let i = 1;
          cond(n.c[1], S, env, "if");
          for (i = 2; i < n.c.length; i++) if (n.c[i].k !== "else") { stm = own; body(n.c[i], S, env, n.c[i - 1].k === "else"); }
          break;
        }
        case "WhileStatement": cond(n.c[1], S, env, "while"); body(n.c[2], S, env); break;
        case "DoStatement": { const w = n.c.findIndex((x) => x.k === "while"); body(n.c[1], S, env); stm = own; if (w > 0 && n.c[w + 1]) cond(n.c[w + 1], S, env, "do"); break; }
        case "ForStatement": loop(n, S, env); break;
        case "SwitchStatement": choose(n, S, env, own); break;
        case "TryStatement": for (const x of n.c) { if (x.k === "Block") block(x, S, env); else if (x.k === "CatchClause") caught(x, S, env); else if (x.k === "FinallyClause") { const b = kid(x, "Block"); if (b) block(b, S, env, () => `${X}e(${site("e", x)},${env});`); } } break;
        case "Block": block(n, S, env); break;
        case "ExportDeclaration": {
          const d = n.c.find((x) => x.k === "VariableDeclaration"), c = n.c.find((x) => x.k === "ClassDeclaration"), df = n.c.findIndex((x) => x.k === "default");
          if (d) decl(d, S, env, n.b); else if (c) { klass(c, S, env); const v = kid(c, "VariableDefinition"); if (v) E.add(n.b, `;${X}d(${site("d", n, { v: [where(v, S)], w: "class" })},${env});`); } else if (df >= 0) { const x = n.c[df + 1]; if (x && isFn(x)) func(x, S, env, { n: "default" }); else if (x && EXPR.test(x.k)) expr(x, S, env, {}); }
          break;
        }
        default:
      }
    }
    const par = (x) => (x.k === "SequenceExpression" ? "(" : ""), rap = (x) => (x.k === "SequenceExpression" ? ")" : "");
    /** let x = …, {y} = …: мәндері, сосын «жарияланды» белгісі. */
    function decl(n, S, env, end) {
      const v = [];
      let init = false;
      if (n.bad) { E.add(end, `;${X}a(${site("raw", n)},${env});`); return; }
      for (let i = 1; i < n.c.length; i++) {
        const x = n.c[i];
        if (/^(VariableDefinition|ObjectPattern|ArrayPattern)$/.test(x.k)) {
          let j = i + 1;
          while (n.c[j] && (TYPES.test(n.c[j].k) || n.c[j].k === "Optional" || n.c[j].k === "LogicOp")) j++;
          pattern(x, (y) => v.push(where(y, S)), (y, l) => expr(y, S, env, { name: l ? at(l) : null }));
          if (n.c[j] && n.c[j].k === "Equals" && n.c[j + 1]) { init = true; expr(n.c[j + 1], S, env, { name: x.k === "VariableDefinition" ? at(x) : null, src: x.k !== "VariableDefinition" }); i = j + 1; } else i = j - 1;
        }
      }
      if (end && (init || n.c[0].k !== "var")) E.add(end, `;${X}d(${site("d", n, { v, w: n.c[0].k, i: init ? 1 : 0 })},${env});`);
      return v;
    }
    function cond(p, S, env, w) {   // (шарт)
      const x = p && p.k === "ParenthesizedExpression" ? p.c[1] : p;
      if (!x || x.err || p.bad) return;
      E.add(x.a, `${X}q(${site("q", x, { w })},${env},` + par(x)); expr(x, S, env, { cond: 1 }); E.add(x.b, rap(x) + ")");
    }
    function body(n, S, env, els) {
      if (!n || n.err) return;
      if (n.k === "Block") return block(n, S, env);
      if (n.k === ";" || n.k === "FunctionDeclaration") return n.k === ";" ? undefined : func(n, S, env);
      if (els && n.k === "IfStatement") return stmt(n, S, env, true);
      E.add(n.a, "{"); stmt(n, S, env); E.add(n.b, "}");
    }
    function block(n, S, env, first) {
      const own = n.S && n.S.names.length ? n.S : null, e = own ? "__e" + own.id : env;
      const t = (first ? first() : "") + (own ? `const ${e}=${X}b(${own.id},${env},${reader(own)}${hoisted(own)});` : "");
      if (t) E.add(n.a + 1, t);
      list(n.c, own || S, e);
    }
    function loop(n, S, env) {
      const h = n.c.find((x) => /^For(Of|In)?Spec$/.test(x.k)), b = n.c[n.c.length - 1];
      if (!h || h === b) return;
      const own = stm;
      if (h.k === "ForSpec") {
        const F = n.S, e = F ? "__e" + F.id : env, semis = [], P = [[], [], []];
        let i = 0;
        for (const x of h.c) { if (x.k === "(" || x.k === ")") continue; if (x.k === ";") { semis.push(x); i = semis.length; continue; } P[i].push(x); if (x.k === "VariableDeclaration") { const q = x.c[x.c.length - 1]; if (q.k === ";") { semis.push(q); i = 1; } } }
        const [d] = P[0], [t] = P[1], [u] = P[2], T = F || S;
        if (h.bad) return body(b, T, env);
        const now = (fresh) => (F && F.kw === "let" ? `${e}=${X}l(${F.id},${env},${e},${reader(F)},${fresh}),` : "");
        if (d) { if (d.k === "VariableDeclaration") { const v = decl(d, T, env, 0); if (F) { const s = site("d", d, { v, w: F.kw, i: 1, loop: 1 }); E.add(semis[0].a, `,${e}=${X}l(${F.id},${env},0,${reader(F)},0,${s})`); } } else { stm = own; expr(d, T, env, { top: 1 }); } }
        if (t) { const s = site("q", t, { w: "for" }); E.add(t.a, `(${now(0)}${X}q(${s},${e},` + par(t)); expr(t, T, e, { cond: 1 }); E.add(t.b, rap(t) + "))"); } else if (F && F.kw === "let" && semis[1]) E.add(semis[1].a, `(${now(0)}true)`);
        if (u) { E.add(u.a, "(" + now(1)); expr(u, T, e, { top: 1, step: 1 }); E.add(u.b, ")"); }
        stm = own;
        return body(b, T, e);
      }
      // for…of, for…in: әр айналымның өз ортасы бар
      const F = n.S, e = F ? "__e" + F.id : env, w = h.k === "ForInSpec" ? "in" : "of", k = h.c.findIndex((x) => x.k === w), src = h.c.slice(k + 1).find((x) => EXPR.test(x.k)), left = h.c.slice(0, k).filter((x) => !/^(\(|let|const|var)$/.test(x.k))[0], wait = n.c[1].k === "await";
      if (!src || h.bad) return body(b, F || S, env);
      const v = [];
      if (left) { if (/^(VariableDefinition|ObjectPattern|ArrayPattern)$/.test(left.k)) pattern(left, (y) => v.push(where(y, F || S)), (y) => inner(y, S, env)); else if (left.k === "VariableName") v.push(where(left, S)); }
      if (wait) E.add(src.a, `${X}y(${site("n", src, { w: "each" })},${env},` + par(src));
      expr(src, S, env, { src: 1 });
      if (wait) E.add(src.b, rap(src) + ",2)");
      const s = site("p", { a: (h.c[1] || h).a, b: src.b }, { v, w });
      E.add(b.k === ";" ? b.b : b.a, `{${F ? `const ${e}=${X}b(${F.id},${env},${reader(F)});` : ""}${X}p(${s},${e});`);
      if (b.k !== ";") { if (b.k === "Block") block(b, F || S, e); else stmt(b, F || S, e); }
      E.add(b.b, "}");
    }
    function choose(n, S, env, own) {
      const p = n.c[1], B = kid(n, "SwitchBody"), F = n.S && n.S.names.length ? n.S : null, e = F ? "__e" + F.id : env;
      if (!B) return;
      if (F) E.add(n.a, `{const ${e}=${X}b(${F.id},${env},0);`);
      cond(p, S, env, "switch");
      for (let i = 0; i < B.c.length; i++) {
        const x = B.c[i];
        if (x.k === "CaseLabel" || x.k === "DefaultLabel") {
          stm = own;
          const v = x.c.find((y) => EXPR.test(y.k));
          if (v && x.k === "CaseLabel") expr(v, F || S, e, {});
          E.add(x.b, `${F ? `${e}.r=${reader(F)};` : ""}${X}j(${site("j", x, { w: x.k === "CaseLabel" ? "case" : "default" })},${e});`);
        } else if (!/^[{}]$/.test(x.k)) list([x], F || S, e);
      }
      if (F) E.add(n.b, "}");
    }
    function caught(n, S, env) {
      const v = n.c.find((x) => /^(VariableDefinition|ObjectPattern|ArrayPattern)$/.test(x.k)), b = kid(n, "Block"), F = n.S && n.S.names.length ? n.S : null, e = F ? "__e" + F.id : env;
      if (!b) return;
      const s = site("k", { a: n.a, b: b.a }, { v: v && v.k === "VariableDefinition" ? [where(v, F)] : [] });
      block(b, F || S, e, () => `${F ? `const ${e}=${X}b(${F.id},${env},${reader(F)});` : ""}${X}k(${s},${e}${v && v.k === "VariableDefinition" ? "," + at(v) : ""});`);
    }

    // ---------- функциялар мен кластар ----------
    /** Денесінің басы мен соңына белгі. o.wrap болса, функция мәні де тіркеледі: тұйықталу ортасы содан белгілі болады. */
    function func(n, S, env, o = {}) {
      const f = n.fn, F = f.S, b = f.body, was = stm, e = "__e" + F.id;
      f.off = off;
      if (o.n && !f.n) f.n = o.n;
      n.c.forEach((x) => { if (x.k === "ParamList") params(x, S, env); });
      const i = n.c.findIndex((x) => x.k === "["), pi = n.c.findIndex((x) => x.k === "ParamList");
      if (i >= 0 && i < pi && n.c[i + 1]) expr(n.c[i + 1], S, env, {});
      if (!b) { stm = was; return; }   // TypeScript: тек қолтаңбасы
      const head = site("i", { a: n.a, b: b.k === "Block" ? b.a : b.a }, { fn: f.id });
      f.site = head;
      const self = f.arrow && !o.field ? "0" : "()=>this";
      const open = `const ${e}=${X}i(${f.id},${env},${self},${reader(F)}${hoisted(F)});`;
      if (b.k === "Block") {
        const st = b.c.filter((x) => !/^[{}]$/.test(x.k)), d = directives(st), end = { a: b.b - 1, b: b.b };
        E.add(d ? st[d - 1].b : b.a + 1, (d ? ";" : "") + open);
        list(st.slice(d), F, e);
        E.add(b.b - 1, `;${X}z(${site("z", end)},${e});`);
      } else {
        stm = site("r", b, { arrow: 1 });
        M.sites[stm].t = stm;
        E.add(b.a, `{${open}return ${X}r(${stm},${e},`);
        expr(b, F, e, {});
        E.add(b.b, ")}");
      }
      stm = was;
    }
    function params(pl, S, env) { for (let i = 0; i < pl.c.length; i++) { const x = pl.c[i]; if (x.k === "Equals") { if (pl.c[i + 1]) inner(pl.c[++i], S, env); } else if (/Pattern$/.test(x.k)) pattern(x, () => {}, (v) => inner(v, S, env)); } }
    /** Өзі қадам болмайтын өрнектің ішінен тек функциялар мен кластарды табу (әдепкі мәндер, класс өрістері). */
    function inner(n, S, env, field) { if (TYPES.test(n.k) || n.bad) return; if (isFn(n)) func(n, S, env, { field }); else if (/^Class(Expression|Declaration)$/.test(n.k)) klass(n, S, env); else if (n.k !== "JSXElement") n.c.forEach((x) => inner(x, S, env, field)); }
    function klass(n, S, env) {
      const B = kid(n, "ClassBody"), i = n.c.findIndex((x) => x.k === "extends"), up = i >= 0 ? n.c[i + 1] : null;
      if (up && EXPR.test(up.k)) expr(up, S, env, { whole: 1 });
      if (!B || B.err) return;
      const priv = [], nm = kid(n, "VariableDefinition");
      for (const m of B.c) {
        if (m.k === "MethodDeclaration") func(m, S, env); else if (m.k === "PropertyDeclaration") {
          const q = kid(m, "PrivatePropertyDefinition"), j = m.c.findIndex((x) => x.k === "Equals"), c = m.c.findIndex((x) => x.k === "[");
          if (q && !kid(m, "static")) priv.push(at(q));
          if (c >= 0 && c < 3 && m.c[c + 1]) inner(m.c[c + 1], S, env);
          if (j >= 0 && m.c[j + 1]) inner(m.c[j + 1], S, env, 1);
        } else if (m.k === "StaticBlock") { const b = kid(m, "Block"); if (b) { b.S = m.S; block(b, S, env); } }
      }
      if (priv.length) E.add(B.a + 1, `static{${X}o(this,${JSON.stringify(priv)},[${priv.map((p) => `(o)=>${p} in o?[o.${p}]:0`).join(",")}])}`);
      if (nm) M.sites.push({ f: fi, a: n.a + off, b: n.b + off, k: "class", t: stm, w: at(nm) });
    }

    // ---------- өрнектер ----------
    const opt = (n) => { for (let x = n; x && /^(MemberExpression|CallExpression|PostfixExpression)$/.test(x.k); x = x.c[0]) if (x.c.some((y) => y.k === "?.")) return true; return false; };   // ?. тізбегі: ортасынан бөлуге болмайды
    const bare = (n) => { let x = n; while (x.k === "ParenthesizedExpression" && x.c[1]) x = x.c[1]; return x; };   // (o.f)() да this-ті сақтайды
    const wrap = (hook, k, n, env, x) => { const s = site(k, n, x); E.add(n.a, `${X}${hook}(${s},${env},`); return () => E.add(n.b, ")"); };
    const callish = (k, n, env, x) => { const s = site(k, n, x); E.add(n.a, `${X}v(${X}c(${s},${env}),`); return () => E.add(n.b, ")"); };
    /** o: top - нұсқаудың өзі, whole - орамай тек ішін қарау, name - функцияға берілетін атау, src - қайталанатын не бөлшектелетін мән. */
    function expr(n, S, env, o) {
      const k = n.k, keep = o.whole;
      if (TYPES.test(k) || n.err || n.bad) return;
      const lit = o.src ? { m: spell(n, code) } : {};
      let end = null;
      switch (k) {
        case "ParenthesizedExpression": case "SequenceExpression": n.c.forEach((x) => { if (EXPR.test(x.k)) expr(x, S, env, k === "ParenthesizedExpression" ? { name: o.name, top: o.top, src: o.src } : { top: o.top, step: o.step }); }); return;
        case "FunctionExpression": case "ArrowFunction": {
          const nm = o.name && !(k === "FunctionExpression" && kid(n, "VariableDefinition")) ? "," + JSON.stringify(o.name) : "";
          n.fn.n = n.fn.n || o.name || "";
          if (o.raw) return func(n, S, env);
          E.add(n.a, `${X}f(${n.fn.id},${env},`); func(n, S, env); E.add(n.b, nm + ")");
          return;
        }
        case "ClassExpression": klass(n, S, env); return;
        case "TemplateString": {
          const p = n.c.filter((x) => x.k === "Interpolation");
          if (!p.length) return;
          end = keep ? null : wrap("w", "w", n, env, { w: "tpl" });
          p.forEach((i) => i.c.forEach((x) => { if (EXPR.test(x.k)) expr(x, S, env, {}); }));
          break;
        }
        case "ArrayExpression": end = keep ? null : wrap("w", "w", n, env, { w: "arr" }); n.c.forEach((x) => { if (EXPR.test(x.k)) expr(x, S, env, {}); }); break;
        case "ObjectExpression":
          end = keep ? null : wrap("w", "w", n, env, { w: "obj" });
          n.c.forEach((p) => {
            if (p.k !== "Property") return;
            if (isFn(p)) return func(p, S, env);
            const i = p.c.findIndex((x) => x.k === ":"), key = p.c[0];
            if (key.k === "[" && p.c[1]) expr(p.c[1], S, env, {});
            if (key.k === "Spread") { if (p.c[1]) expr(p.c[1], S, env, {}); return; }
            const v = i > 0 ? p.c[i + 1] : null, nm = key.k === "[" ? null : key.k === "Number" ? String(Number(at(key))) : at(key).replace(/^(["'])([\s\S]*)\1$/, "$2");
            if (v && isFn(v) && (key.k === "[" || nm === "__proto__")) return func(v, S, env);
            if (v) expr(v, S, env, { name: nm });
          });
          break;
        case "BinaryExpression": {
          const op = n.c[1];
          if (/^(as|satisfies)$/.test(op.k)) { expr(n.c[0], S, env, o); return; }
          end = keep ? null : wrap("w", "w", n, env, { w: /^(&&|\|\||\?\?)$/.test(at(op)) ? "log" : "bin", ...lit });
          if (n.c[0].k !== "PrivatePropertyName") expr(n.c[0], S, env, {});
          if (n.c[2]) expr(n.c[2], S, env, {});
          break;
        }
        case "UnaryExpression": {
          const op = at(n.c[0]), x = n.c[1];
          if (!x) return;
          if (op === "++" || op === "--") { const v = x.k === "VariableName" ? where(x, S) : null; end = wrap("a", "a", n, env, { w: op, v: v ? [v] : [], top: o.top, step: o.step }); if (!v) expr(x, S, env, { whole: 1 }); break; }
          if (op === "delete") { end = wrap("a", "a", n, env, { w: "delete", v: [], top: o.top }); if (bare(x).k !== "VariableName") expr(bare(x), S, env, { whole: 1 }); break; }
          if (/^[-+]$/.test(op) && x.k === "Number") return;
          end = keep ? null : wrap("w", "w", n, env, { w: op });
          if (!(op === "typeof" && bare(x).k === "VariableName")) expr(x, S, env, {});
          break;
        }
        case "PostfixExpression": {
          const x = n.c[0], op = at(n.c[1]);
          if (op === "!") { expr(x, S, env, o); return; }
          const v = x.k === "VariableName" ? where(x, S) : null;
          end = wrap("a", "a", n, env, { w: op, v: v ? [v] : [], top: o.top, step: o.step, post: 1 });
          if (!v) expr(x, S, env, { whole: 1 });
          break;
        }
        case "ConditionalExpression": {
          const [c, , a, , b] = n.c;
          end = keep ? null : wrap("w", "w", n, env, { w: "cond" });
          E.add(c.a, `${X}q(${site("q", c, { w: "cond" })},${env},`); expr(c, S, env, { cond: 1 }); E.add(c.b, ")");
          if (a) expr(a, S, env, {});
          if (b) expr(b, S, env, {});
          break;
        }
        case "AssignmentExpression": {
          const [l, op, r] = n.c, t = at(op), v = [];
          if (l.k === "VariableName") v.push(where(l, S)); else if (/Pattern$/.test(l.k)) pattern(l, (y) => v.push(where(y, S)), (y) => inner(y, S, env));
          end = wrap("a", "a", n, env, { w: t, v, top: o.top, step: o.step, l: [l.a + off, l.b + off] });
          if (l.swap) (function put(x) { if (x.k === "VariableName") v.push(where(x, S)); else if (/^(ArrayExpression|ObjectExpression|Property)$/.test(x.k)) x.c.forEach(put); })(l); else if (!/^(VariableName|ObjectPattern|ArrayPattern)$/.test(l.k)) expr(l, S, env, { whole: 1 });
          if (r) expr(r, S, env, { name: l.k === "VariableName" && /^(=|&&=|\|\|=|\?\?=)$/.test(t) ? at(l) : null, src: l.swap || /Pattern$/.test(l.k) });
          break;
        }
        case "MemberExpression": {
          const ob = n.c[0], i = n.c.findIndex((x) => x.k === "[");
          end = keep ? null : wrap("w", "w", n, env, { w: i > 0 ? "at" : "mem", ...lit });
          if (ob.k !== "super" && ob.k !== "ImportMeta") expr(ob, S, env, { whole: ob.k === "MemberExpression" || opt(ob) });
          if (i > 0 && n.c[i + 1]) expr(n.c[i + 1], S, env, {});
          break;
        }
        case "CallExpression": case "NewExpression": {
          const isNew = k === "NewExpression", fn = n.c[isNew ? 1 : 0], ar = kid(n, "ArgList"), sup = fn.k === "super", nm = at(fn).replace(/\s+/g, "");
          const x = { w: isNew ? "new" : "call", top: o.top, fn: [fn.a + off, fn.b + off], m: sup ? "" : spell(fn, code), ...(o.src ? { m2: spell(n, code) } : {}) };
          if (!keep && !sup) end = callish("v", n, env, x);
          if (!sup) { const f = bare(fn); if (f.k === "VariableName") { /* атауы сол қалпында: eval, V8 хабары */ } else expr(f, S, env, { whole: f.k === "MemberExpression" || opt(f) }); }
          if (ar) args(ar, S, env, isNew && nm === "Promise" && !lookup(S, "Promise") ? n : null);
          if (sup) { /* super(...) сол қалпында қалады */ }
          break;
        }
        case "TaggedTemplateExpression": {
          const fn = n.c[0], q = kid(n, "TemplateString");
          end = keep ? null : callish("v", n, env, { w: "tag", top: o.top, fn: [fn.a + off, fn.b + off], m: spell(fn, code) });
          const f = bare(fn);
          if (f.k === "MemberExpression") expr(f, S, env, { whole: 1 }); else if (f.k !== "VariableName") expr(f, S, env, {});
          if (q) expr(q, S, env, { whole: 1 });
          break;
        }
        case "AwaitExpression": {
          const x = n.c[1];
          if (!x) return;
          const s = site("n", n, { top: o.top });
          E.add(n.a, `${X}m(${s},${env},`); E.add(x.a, `${X}n(${s},${env},`);
          expr(x, S, env, {});
          E.add(x.b, ")"); E.add(n.b, ")");
          return;
        }
        case "YieldExpression": {
          const star = kid(n, "Star"), x = n.c.find((y) => EXPR.test(y.k)), s = site("y", n, { top: o.top, star: star ? 1 : 0 });
          E.add(n.a, `${X}g(${s},${env},`);
          if (x) { E.add(x.a, `${X}y(${s},${env},`); expr(x, S, env, {}); E.add(x.b, star ? ",1)" : ")"); } else E.add(n.b, ` ${X}y(${s},${env})`);
          E.add(n.b, ")");
          return;
        }
        case "InstantiationExpression": case "PrefixCast": { const x = k === "PrefixCast" ? n.c[n.c.length - 1] : n.c[0]; if (x) expr(x, S, env, { ...o, whole: 1 }); return; }
        case "DynamicImport": n.c.forEach((x) => { if (EXPR.test(x.k) && x.k !== "String") expr(x, S, env, {}); }); return;
        default: return;
      }
      if (end) end();
    }
    function args(ar, S, env, prom) {
      let first = true;
      for (const x of ar.c) {
        if (!EXPR.test(x.k)) continue;
        if (first && prom) { E.add(x.a, `${X}x(${site("x", x)},${env},`); expr(x, S, env, {}); E.add(x.b, ")"); } else expr(x, S, env, {});
        first = false;
      }
    }

    // ---------- бастау ----------
    if (U.on) {
      const n = U.tree.c[0], b = U.fn.body;
      U.fn.off = off;
      const F = U.fn.S, e = "__e" + F.id, st = b.c.filter((x) => !/^[{}]$/.test(x.k));
      U.fn.site = site("i", { a: lim, b: lim + U.p.v.length }, { fn: U.fn.id, on: U.p.on });
      E.add(lim, `const ${e}=${X}i(${U.fn.id},${X}top,()=>this,${reader(F)}${hoisted(F)});`);
      if (!n.bad) { list(st, F, e); E.add(b.b - 2, `;${X}z(${site("z", { a: b.b - 2, b: b.b - 2 })},${e});`); }
      U.text = E.done().slice(lim).replace(/\n\}$/, "");
      return;
    }
    const st = U.tree.c, d = directives(st), e = "__u" + U.id, first = st[d], last = st[st.length - 1];
    const seat = d ? st[d - 1].b : 0, S = U.S;
    U.lost = !!U.tree.bad;
    E.add(seat, `${d ? ";" : ""}${U.mod ? "var" : "const"} ${e}=${X}t(${U.id},${S.id},${reader(S)}${hoisted(S, S.hoist)});`);
    if (first) list(st.slice(d), S, e);
    if (last) E.add(last.b, `;${X}z(${site("z", { a: last.b, b: last.b }, { w: "top" })},${e});`);
    U.text = E.done();
    U.check = plain(U);
  }
  /** Түпнұсқаны new Function арқылы тексеруге болатын түрі: import мен export сөздері бос орынға айналады. */
  function plain(U) {
    if (!U.mod) return U.code;
    let s = U.code;
    const gap = (a, b, x = "") => { s = s.slice(0, a) + x + s.slice(a, b).replace(/[^\n]/g, " ").slice(x.length) + s.slice(b); };
    for (const n of U.tree.c) {
      if (n.k === "ImportDeclaration") gap(n.a, n.b); else if (n.k === "ExportDeclaration") {
        if (n.c.some((x) => /^(from|ExportGroup)$/.test(x.k))) gap(n.a, n.b); else { const d = kid(n, "default"); if (d) { const x = n.c[n.c.indexOf(d) + 1]; gap(n.a, d.b, x && /Declaration$/.test(x.k) && kid(x, "VariableDefinition") ? "" : "void "); } else gap(n.c[0].a, n.c[0].b); }
      }
    }
    return s;
  }
  // ==================================================================================================
  // Жазғыш: құмсалғыш ішінде бәрінен бұрын орындалады. Мәтін күйінде жіберіледі, сондықтан сырттағы ештеңеге сүйенбейді.
  // ==================================================================================================
  function recorder(api, M, o) {
    "use strict";
    const W = globalThis, D = W.document, own = Object.getOwnPropertyDescriptor, proto = Object.getPrototypeOf, is = Object.is, has = Object.prototype.hasOwnProperty, call = Reflect.apply, keysOf = Reflect.ownKeys;
    const nText = Function.prototype.toString, nThen = Promise.prototype.then, NP = Promise, PP = Promise.prototype, NDate = Date, nQM = W.queueMicrotask, nSet = W.setTimeout, nClear = W.clearTimeout, NMC = W.MessageChannel;
    const nNow = W.performance.now.bind(W.performance), mapEach = Map.prototype.forEach, setEach = Set.prototype.forEach, mapSize = own(Map.prototype, "size").get, setSize = own(Set.prototype, "size").get, listen = D && W.addEventListener;
    const MAX = o.max || 5000, SHOW = 200, WIDE = 100, TIME = o.time || 2000, STOP = { wx: "stop" }, TDZ = { u: 1 }, HOLE = {}, GONE = { e: 1 };
    const hide = (x, k, v) => Object.defineProperty(x, k, { value: v, configurable: true, writable: true, enumerable: false });

    // ---------- функцияның мәтіні датчиксіз көрінеді ----------
    const clean = (s) => (s.includes("/*<x*/") ? s.replace(/\/\*<x\*\/[\s\S]*?(?:\/\*x>\*\/|$)/g, "") : s), native = new WeakMap();
    hide(Function.prototype, "toString", new Proxy(nText, { apply: (f, self, a) => clean(call(f, native.get(self) || self, a)) }));
    /** Кірістірілген функцияны орап ауыстыру: аты, ұзындығы, мәтіні сол қалпында. */
    function patch(x, k, make) { const d = own(x, k); if (!d || typeof d.value !== "function") return; const f = d.value, g = new Proxy(f, { apply: make(f) }); native.set(g, f); Object.defineProperty(x, k, { ...d, value: g }); }

    // ---------- жазба ----------
    let n = 0, dead = "", mute = 0, armed = false, clock = 0, job = null, top = null, t0 = nNow();
    let part = null, beating = false, envs = 0, nodes = 0, items = 0, pass = 0;
    const fresh = () => ({ t: "part", at: n, ev: [], env: [], node: [], slot: [], obj: [], clock: [], line: [], dom: [] });
    const dirty = new Set();
    part = fresh();
    const beat = new NMC(), pump = new NMC();
    beat.port1.onmessage = () => { beating = false; if (job && job.open !== 0) endJob(); flush(); };
    pump.port1.onmessage = () => { pumping = false; fire(); };
    if (o.ref) o.ref([beat.port1, pump.port1]);
    function soon() { if (!beating) { beating = true; beat.port2.postMessage(0); } }
    function flush() {
      for (const it of dirty) { const { T: _t, evt: _e, open: _o, ...x } = it; (part.item || (part.item = [])).push(x); }
      dirty.clear();
      if (part.ev.length || part.item || part.line.length) { part.n = n; const p = part; part = fresh(); api.post(p); }
      rest();
    }
    function stop(why) { if (!dead) { dead = why; timers.length = 0; let depth = 0; for (let x = top; x; x = x.up) depth++; flush(); api.post({ t: "stop", why, n, depth, s: lastSite }); } throw STOP; }
    let lastSite = -1;
    /** Бір қадам: түрі, орны, ортасы, стек түйіні, мәні. Реттік нөмірі қайтады. */
    function ev(k, s, e, v, x) {
      if (dead) throw STOP;
      const t = n++, a = [k, s, e ? e.id : -1, top ? top.id : -1];
      if (v !== undefined || x !== undefined) a[4] = v;
      if (arguments.length > 3 && v === undefined) a[4] = undefined;
      if (x !== undefined) a[5] = x;
      part.ev[part.ev.length] = a;
      if (s >= 0) lastSite = s;
      soon();
      if (n >= MAX) { drain(t); stop("steps"); }
      if (!(t & 31) && nNow() - t0 > TIME) { drain(t); stop("time"); }
      return t;
    }

    // ---------- ортаның айнымалылары ----------
    const LATE = /^(let|const|class|enum)$/;
    const NOFR = { done: 0, calls: [], fn: -1 }, NOENV = { id: -1, no: true, up: null, raw: [], fr: NOFR };
    NOFR.env = NOFR.cur = NOENV;
    function mkEnv(sc, up, fr, r, all) {
      const e = { id: envs++, sc, up, fr, r, raw: [], ok: null }, S = M.scopes[sc];
      e.ok = S.kinds.map((k) => (all || !LATE.test(k) ? 1 : 0));
      part.env.push([e.id, sc, up ? up.id : -1, fr ? fr.id : e.id, n]);
      return e;
    }
    function read(e, t) {
      const c = M.scopes[e.sc].names.length, raw = e.raw;
      if (!e.r) return;
      for (let i = 0; i < c; i++) {
        let v = TDZ;
        if (e.ok[i]) try { v = e.r(i); } catch (x) { v = TDZ; }
        if (i in raw && is(raw[i], v)) continue;
        raw[i] = v;
        if (v !== TDZ || e.ok[i]) part.slot.push([t, e.id, i, v === TDZ ? TDZ : enc(v)]);
      }
    }
    function mark(s, e) { const v = M.sites[s].v; if (v) for (const w of v) if (w) for (let x = e; x; x = x.up) if (x.sc === w[0]) { x.ok[w[1]] = 1; break; } }

    // ---------- объектілер: тұрақты нөмір, өзгерсе ғана жаңа нұсқа ----------
    const ids = new WeakMap(), list = [], proxies = new WeakMap(), fns = new WeakMap(), priv = new Map(), gens = new WeakMap();
    let look0 = [];
    const isObj = (v) => (typeof v === "object" && v !== null) || typeof v === "function";
    const ACC = [{ acc: "get" }, { acc: "set" }, { acc: "get/set" }], OWN = new Set([TDZ, HOLE, GONE, ...ACC]);   // өз белгілеріміз: оқушының мәнінен қасиет оқылмайды, тек теңдігі тексеріледі
    function enc(v) {
      switch (typeof v) {
        case "string": return v.length > 400 ? { s: v.slice(0, 400), n: v.length } : v;
        case "symbol": return { y: String(v) };
        case "object": return v === null ? null : reg(v).ref;
        case "function": return reg(v).ref;
        default: return v;
      }
    }
    const FULL = { ref: { r: -1 }, V: [] };
    function reg(v) {
      let R = ids.get(v);
      if (R) return R;
      if (list.length >= 4000) return FULL;
      R = { id: list.length, o: v, ref: { r: list.length }, k: "", V: null, K: null, len: -1, h: "", d: 0, pass: 0 };
      ids.set(v, R); list.push(R); look0.push(R);
      return R;
    }
    /** Жаңадан көрінген объектілерді сипаттау: балаларымен бірге, шегі бар. */
    function drain(t) { for (let i = 0; i < look0.length && i < SHOW * 2; i++) look(look0[i], t); look0 = []; }
    const elName = (e) => { try { return e.localName + (e.id ? "#" + e.id : "") + [...(e.classList || [])].map((c) => "." + c).join(""); } catch (x) { return "element"; } };
    function clsName(v) {
      for (let p = proto(v), i = 0; p && i < 9; p = proto(p), i++) { if (proxies.has(p)) return ""; const d = own(p, "constructor"); if (d) { const f = d.value, m = typeof f === "function" && !proxies.has(f) && own(f, "name"); return (m && typeof m.value === "string" && m.value) || ""; } }
      return null;
    }
    const natives = ["Response", "Request", "Headers", "URL", "URLSearchParams", "FormData", "Blob", "File", "AbortController", "AbortSignal", "WeakMap", "WeakSet", "WeakRef", "ArrayBuffer", "DataView", "Storage", "CSSStyleDeclaration", "DOMRect", "CanvasRenderingContext2D", "MediaQueryList", "XMLHttpRequest", "WebSocket", "MessageChannel", "MessagePort", "IntersectionObserver", "MutationObserver", "ResizeObserver", "Location", "History", "Navigator", "Screen", "Performance", "Crypto"];
    const inst = (v, k) => { const C = W[k]; return typeof C === "function" && v instanceof C; };
    function kind(R) {
      const v = R.o;
      if (proxies.has(v)) return "proxy";
      if (typeof v === "function") return "fn";
      if (v === W) { R.n = "window"; return "host"; }
      if (Array.isArray(v)) return "arr";
      if (gens.has(v)) return "gen";
      R.n = clsName(v);
      if (v instanceof Map) return "map";
      if (v instanceof Set) return "set";
      if (v instanceof NP) return "prom";
      if (v instanceof NDate) return "date";
      if (v instanceof RegExp) return "re";
      if (v instanceof Error) return "err";
      if (ArrayBuffer.isView(v) && !(v instanceof DataView)) return "arr";
      if (D && v instanceof W.Node) return "node";
      if (D && v instanceof W.Event) return "event";
      if (D && (v instanceof W.NodeList || v instanceof W.HTMLCollection || v instanceof W.DOMTokenList)) return "arr";
      if (v instanceof String || v instanceof Number || v instanceof Boolean) return "box";
      for (const k of natives) if (inst(v, k)) { R.n = R.n || k; return "host"; }
      if (v === W.console || v === W.localStorage || v === W.sessionStorage) { R.n = v === W.console ? "console" : "Storage"; return "host"; }
      if (own(v, "$$typeof")) return "react";
      return "obj";
    }
    /** Объектіні соңғы нұсқасымен салыстыру; өзгерсе, жазбаға түседі. Getter мен Proxy қақпаны ешқашан шақырылмайды. */
    function look(R, t) {
      const v = R.o, first = !R.k;
      if (first) { try { R.k = kind(R); } catch (x) { R.k = "host"; } R.V = []; R.K = []; }
      if (R.k === "arr") return lookArr(R, t, first);
      const K = [], V = [], h = {};
      try {
        switch (R.k) {
          case "map": mapEach.call(v, (b, a) => { if (K.length < WIDE) { K.push(a); V.push(b); } }); h.len = mapSize.call(v); break;
          case "set": setEach.call(v, (b) => { if (K.length < WIDE) { K.push(K.length); V.push(b); } }); h.len = setSize.call(v); break;
          case "prom": { const p = P.get(v); h.st = p ? (p.st === 3 ? 0 : p.st) : -1; if (p && (p.st === 1 || p.st === 2) && !p.unk) { K.push("мәні"); V.push(p.v); } break; }
          case "date": { const x = NDate.prototype.getTime.call(v); h.txt = is(x, NaN) ? "Invalid Date" : NDate.prototype.toISOString.call(v).slice(0, 19).replace("T", " "); break; }
          case "re": h.txt = String(v); if (v.global || v.sticky) { K.push("lastIndex"); V.push(v.lastIndex); } break;
          case "err": for (const k of ["message", "cause"]) { const d = own(v, k); if (d && "value" in d) { K.push(k); V.push(d.value); } } fields(v, K, V, h, 1); break;
          case "fn": { const f = fns.get(v), s = own(v, "name"); h.nm = s && typeof s.value === "string" ? s.value : ""; if (f) { h.fn = f.id; h.env = f.e.id; } h.cls = first ? (/^class\b/.test(call(nText, native.get(v) || v, [])) ? 1 : 0) : R.cls; R.cls = h.cls; fields(v, K, V, h, 1); break; }
          case "node": h.txt = v.nodeType === 1 ? elName(v) : v.nodeType === 9 ? "document" : v.nodeType === 3 ? JSON.stringify(String(v.data).slice(0, 40)) : v.nodeName; break;
          case "event": if (first) { K.push("type"); V.push(v.type); K.push("target"); V.push(v.target); if ("key" in v) { K.push("key"); V.push(v.key); } } else return; break;
          case "box": h.txt = String(v.valueOf()); break;
          case "gen": { const g = gens.get(v); h.nm = g.n; h.st = g.fr ? g.fr.done : 0; h.env = g.fr ? g.fr.cur.id : -1; break; }
          case "proxy": K.push("target"); V.push(proxies.get(v)); break;
          case "react": { const ty = own(v, "type"), p = own(v, "props"), x = ty && ty.value; h.txt = "<" + (typeof x === "string" ? x : (typeof x === "function" && x.name) || "…") + ">"; if (p && isObj(p.value)) fields(p.value, K, V, h, 1); break; }
          case "obj": fields(v, K, V, h, 0); if (!Object.isExtensible(v)) h.z = Object.isFrozen(v) ? 2 : Object.isSealed(v) ? 1 : 0; break;
          default:
        }
      } catch (x) { /* ерекше объект: атауы ғана көрінеді */ }
      const hs = JSON.stringify(h);
      let same = !first && hs === R.h && K.length === R.K.length;
      for (let i = 0; same && i < K.length; i++) if (!is(K[i], R.K[i]) || !is(V[i], R.V[i])) same = false;
      if (same) return;
      R.h = hs; R.K = K; R.V = V;
      const f = [];
      for (let i = 0; i < K.length; i++) f.push(R.k === "map" ? enc(K[i]) : typeof K[i] === "symbol" ? String(K[i]) : K[i], OWN.has(V[i]) ? V[i] : enc(V[i]));
      part.obj.push([t, R.id, 1, Object.assign(h, { k: R.k, n: R.n || "", f })]);
    }
    function fields(v, K, V, h, light) {
      const all = keysOf(v);
      let more = 0;
      for (const k of all) {
        const d = own(v, k);
        if (!d || (light && !d.enumerable)) continue;
        if (K.length >= WIDE) { more++; continue; }
        K.push(k);
        V.push("value" in d ? d.value : d.get && d.set ? ACC[2] : d.get ? ACC[0] : ACC[1]);
      }
      if (more) h.more = more;
      for (let p = proto(v), i = 0; p && i < 6 && priv.size; p = proto(p), i++) { const x = priv.get(p); if (x) x.forEach(([k, f]) => { const y = f(v); if (y) { K.push(k); V.push(y[0]); } }); }
    }
    function lookArr(R, t, first) {
      const v = R.o, len = v.length, m = len < WIDE ? len : WIDE, V = R.V;
      let dif = null;
      for (let i = 0; i < m; i++) { let x = v[i]; if (x === undefined && !(i in v)) x = HOLE; if (i >= V.length || !is(V[i], x)) { (dif || (dif = [])).push(i, x === HOLE ? GONE : enc(x)); V[i] = x; } }
      if (V.length > m) V.length = m;
      const z = Object.isExtensible(v) ? 0 : Object.isFrozen(v) ? 2 : 1, was = R.len;
      if (!first && !dif && was === len && z === R.z) return;
      R.len = len; R.z = z;
      const f = [];
      if (first || m <= 12 || ++R.d % 24 === 0) {
        for (let i = 0; i < m; i++) f.push(i, V[i] === HOLE ? GONE : enc(V[i]));
        if (first && !ArrayBuffer.isView(v) && len < 1000) { let c = 0; for (const k of Object.keys(v)) if (!/^\d+$/.test(k) && c++ < 8) { const d = own(v, k); if (d && "value" in d) f.push(k, enc(d.value)); } }
        part.obj.push([t, R.id, 1, { k: "arr", n: Array.isArray(v) ? "" : R.n || clsName(v) || "", len, z, f }]);
      } else part.obj.push([t, R.id, 0, { len, z, f: dif || [] }]);
    }
    const bfs = [];
    function visit(v) { if (!isObj(v) || OWN.has(v)) return; const R = ids.get(v); if (R && R.pass !== pass && bfs.length < SHOW) { R.pass = pass; bfs.push(R); } }
    /** Күй өзгеруі мүмкін сәт: көрініп тұрған айнымалылар мен олар жететін объектілер қайта қаралады. */
    function scan(e, t) {
      for (let x = e; x; x = x.up) read(x, t);
      drain(t);
      pass++; bfs.length = 0;
      let deep = 0;
      for (let x = top; x && deep < 14; x = x.up, deep++) for (let y = x.fr.cur; y; y = y.up) if (y.pass !== pass) { y.pass = pass; y.raw.forEach(visit); }
      for (let i = 0; i < bfs.length; i++) {
        const R = bfs[i];
        look(R, t);
        R.V.forEach(visit);
        if (R.k === "map") R.K.forEach(visit);
        if (R.k === "fn") { const f = fns.get(R.o); if (f) for (let y = f.e; y; y = y.up) if (y.pass !== pass) { y.pass = pass; y.raw.forEach(visit); } }
      }
      drain(t);
      if (watch) paper(t);
    }

    // ---------- стек ----------
    /** Аяқталған кадрды түсіру. async функцияның Promise-і осы сәтте аяқталады. */
    function finish(fr) { const p = fr.rec; if (!p || p.st) return; if (fr.done === 1) resolveRec(p, fr.ret); else if (!fr.done) { p.unk = true; settle(p, 2, undefined); } }
    function trim() { while (top && top.fr.done) { finish(top.fr); top = top.up; } }
    function push(fr) {
      trim();
      const up = top, C = up && up.fr.calls[up.fr.calls.length - 1];
      top = { id: nodes++, up, fr };
      fr.done = 0;
      part.node.push([top.id, up ? up.id : -1, fr.id, fr.fn, up ? up.fr.cur.id : -1, C ? C.site : -1, n]);
      if (C) C.kids.push(fr);
    }
    /** Оқиға қай кадрдан келсе, стек соған сай түзеледі: лақтырылған қате, генератор, await өздігінен дұрысталады. */
    function sync(e) {
      const fr = e.fr;
      if (top && top.fr === fr) { fr.done = 0; fr.cur = e; return; }
      for (let x = top; x; x = x.up) if (x.fr === fr) { while (top !== x) { finish(top.fr); top = top.up; } fr.done = 0; fr.cur = e; return; }
      if (idle()) begin(fr.aw || item("await", { s: lastSite, f: fr.fn }), -1);
      push(fr);
      fr.cur = e;
    }
    const idle = () => { trim(); return !top && (!job || job.open !== 0); };

    // ---------- тапсырмалар мен микротапсырмалар ----------
    const MICRO = /^(then|catch|finally|await|qm|adopt|adopted|all|race|any|allSettled|thenable)$/;
    function item(k, x) { const it = Object.assign({ i: items++, k, s: -1, f: -1, n: "", t: -1, r: -1, e: -1 }, x); dirty.add(it); return it; }
    const site = () => { const C = top && top.fr.calls[top.fr.calls.length - 1]; return C ? C.site : lastSite; };
    const info = (f) => { const x = typeof f === "function" && fns.get(f); return x ? { f: x.id } : { n: named.get(f) || (typeof f === "function" && own(f, "name") ? String(own(f, "name").value || "") : "") }; };
    const named = new WeakMap();
    let reads = 0;
    /** open: 0 - соңын өзіміз білеміз, -1 - келесі жұмыс басталғанда аяқталады. */
    function begin(it, open) {
      endJob();
      job = it; it.open = open; it.r = n; if (it.t < 0) it.t = n;
      dirty.add(it); reads = 0;
      if (open) { t0 = nNow(); const me = it; nQM(() => { if (job === me) endJob(); }); }
      ev(MICRO.test(it.k) ? "M" : "T", it.s, null, it.i);
    }
    function endJob() { if (!job) return; while (top) { finish(top.fr); top = top.up; } job.e = n; dirty.add(job); job = null; }
    function guess() {   // функцияны браузердің өзі шақырды
      const x = D && W.event;
      if (x) return { ...item("event", { n: x.type, el: x.target === W ? "window" : x.target && x.target.nodeType ? (x.target.nodeType === 9 ? "document" : elName(x.target)) : "", key: typeof x.key === "string" ? x.key : undefined }), evt: x };
      if (thenables.length) return thenables.shift();
      return item("other", {});
    }
    const thenables = [];

    // ---------- Promise: күйі мен кезекке түсу сәті ----------
    const P = new WeakMap(), adopts = [];
    const newRec = () => ({ st: 0, v: undefined, wait: [] });
    const isP = (v) => typeof v === "object" && v !== null && !proxies.has(v) && v instanceof NP;
    const thenOf = (v) => { if (!isObj(v) || proxies.has(v)) return null; for (let x = v, i = 0; x && i < 9; x = proto(x), i++) { if (proxies.has(x)) return null; const d = own(x, "then"); if (d) return typeof d.value === "function" ? d.value : null; } return null; };
    function recOf(p) { let x = P.get(p); if (!x) { x = newRec(); x.st = -1; P.set(p, x); } return x; }
    function settle(p, st, v) { if (p.st === 1 || p.st === 2) return; p.st = st; p.v = v; for (const it of p.wait) { it.t = n; dirty.add(it); } p.wait = []; }
    function resolveRec(p, v) {
      if (p.st > 0) return;
      if (isP(v)) { p.st = 3; const it = item("adopt", { s: lastSite, t: n }); adopts.push({ p, v, it }); } else if (thenOf(v)) { p.st = 3; thenables.push(item("thenable", { s: lastSite, t: n })); } else settle(p, 1, v);
    }
    const queue = (it, p) => { if (p.st === 1 || p.st === 2) it.t = n; else if (p.st >= 0) p.wait.push(it); };
    let via = "", shown = null;
    /** Реакция: нағыз кезекте өзі орындалады, біз тек басы мен соңын белгілейміз. Бос орынға мәнді не қатені ары өткізетін функция тұрады, жүріс саны өзгермейді. */
    function react(it, h, ok, d) {
      return (v) => {
        if (dead) { if (ok) return v; throw v; }
        const src = it.src;
        if (src && src.st !== 1 && src.st !== 2) { src.st = ok ? 1 : 2; src.v = v; src.unk = false; } else if (src && src.unk) { src.v = v; src.unk = false; }
        if (!ok) fix(v);
        it.v = enc(v); it.ok = ok ? 1 : 0; if (!h) it.skip = 1; drain(n);
        begin(it, 0);
        try {
          if (!h) { if (ok) { resolveRec(d, v); return v; } settle(d, 2, v); throw v; }
          const r = call(h, undefined, [v]);
          trim();
          resolveRec(d, r);
          return r;
        } catch (e) { if (h) settle(d, 2, e); throw e; } finally { if (job === it) endJob(); }
      };
    }
    function then(f, self, a) {
      if (dead || mute || !armed || !isP(self)) return call(f, self, a);
      if (idle()) {   // қозғалтқыштың ішкі қадамы: Promise ішіндегі Promise-тің жауабын алу
        const i = adopts.findIndex((x) => x.v === self);
        if (i < 0) return call(f, self, a);
        const { p, it } = adopts.splice(i, 1)[0], two = item("adopted", { s: it.s }), src = recOf(self);
        begin(it, 0); two.src = src; queue(two, src); it.src = undefined;
        endJob();
        const go = (h, st) => (v) => { if (!dead) { it.ok = st === 1 ? 1 : 0; two.ok = it.ok; two.v = enc(v); drain(n); if (src.st < 1 || src.st === 3 || src.unk) { src.st = st; src.v = v; src.unk = false; } begin(two, 0); settle(p, st, v); endJob(); } return h(v); };
        two.src = undefined;
        return call(f, self, [go(a[0], 1), go(a[1], 2)]);
      }
      const k = via || "then", h = shown || (typeof a[0] === "function" ? a[0] : a[1]), inner = !via && job && job.k === "finally" && !top;
      if (inner) return call(f, self, a);
      const it = item(k, { s: site(), ...info(h) }), src = recOf(self), d = newRec();
      if (a[1] && typeof a[0] === "function" && k === "then" && typeof a[1] === "function") it.two = 1;
      Object.defineProperty(it, "src", { value: src, writable: true, enumerable: false });
      queue(it, src);
      const q = call(f, self, [react(it, typeof a[0] === "function" ? a[0] : null, true, d), react(it, typeof a[1] === "function" ? a[1] : null, false, d)]);
      if (isP(q)) P.set(q, d);
      return q;
    }
    const during = (k, f, self, a, h) => { const w = via, s = shown; via = k; shown = h || null; try { return call(f, self, a); } finally { via = w; shown = s; } };
    /** resolve мен reject-ті бақылау. */
    const track = (f, p, st) => { const g = (v) => { if (!dead) { if (st === 1) resolveRec(p, v); else if (p.st === 0) settle(p, 2, v); } return f(v); }; named.set(g, st === 1 ? "resolve" : "reject"); native.set(g, f); return g; };

    // ---------- V8 хабарындағы датчик атауын бастапқы өрнекке қайтару ----------
    function fix(e) {
      if (!isObj(e) || proxies.has(e) || !(e instanceof Error)) return;
      const d = own(e, "message");
      if (!d || typeof d.value !== "string" || !d.value.includes("__wx.")) return;
      const C = top && top.fr.calls[top.fr.calls.length - 1], c = C && M.sites[C.site], s = M.sites[lastSite] || {}, was = d.value, IV = "(intermediate value)";
      let now = was;
      if (/ is not a function or its return value is not iterable/.test(was)) now = s.k === "v" ? (s.m || IV) + " is not a function or its return value is not iterable" : (s.m || IV) + " is not iterable";
      else if (/ is not (a function|a constructor)/.test(was)) now = was.replace(/^[\s\S]*? is not /, ((c && c.m) || IV) + " is not ");
      else if (/ is not (async )?iterable/.test(was)) now = was.replace(/^[\s\S]*? is not /, (s.m || IV) + " is not ");
      hide(e, "message", now.replace(/'__wx\.\w+\(\.\.\.\)'/, () => "'" + (s.m2 || s.m || IV) + "'").replace(/__wx\.\w+\(\.\.\.\)/g, IV));
      const k = own(e, "stack");
      if (k && typeof k.value === "string") hide(e, "stack", k.value.replace(was, own(e, "message").value));
    }

    // ---------- уақыт: таймерлер виртуал сағатпен жүреді ----------
    const timers = [];
    let seq = 0, tid = 0, pumping = false, hold = 0, loaded = !D || D.readyState === "complete", level = 0, flown = 0, burst = 0, paused = false, told = false;
    const ms = (x) => { let v = +x; if (!(v > 0)) v = 0; return Math.min(v, 2147483647) | 0; };
    function kick() { told = false; if (!pumping && !dead && loaded && !hold && !paused && timers.length) { pumping = true; pump.port2.postMessage(0); } }
    function rest() { if (!told && !dead && loaded && !hold && !pumping && !beating && (!timers.length || paused)) { told = true; api.post({ t: "idle", n, wait: timers.length, paused }); } }
    const first = () => timers.reduce((a, b) => (!a || b.due < a.due || (b.due === a.due && b.seq < a.seq) ? b : a), null);
    function timer(k, f, wait, a, x) {
      const T = { id: ++tid, k, f, a, ms: wait, due: clock + wait, seq: ++seq, nest: level + 1, it: null };
      Object.assign(T, x);
      T.it = item(k, { t: n, d: T.due, ms: wait, s: site(), ...info(f), ...(x && x.n ? { n: x.n } : {}) });
      timers.push(T);
      kick();
      return T.id;
    }
    function fire() {
      if (dead || hold || paused || !loaded) return rest();
      const T = first();
      if (!T) return rest();
      if (T.k !== "net" && !o.all && ++T.runs > (T.k === "interval" ? 12 : 1e9)) { T.runs = 0; paused = true; return rest(); }
      if (!o.all && T.k !== "net" && ++burst > (T.k === "raf" ? 30 : 60)) { burst = 0; paused = true; return rest(); }
      if (T.due > clock) { clock = T.due; part.clock.push([n, clock]); }
      const it = T.it;
      if (T.k === "interval") { T.due += Math.max(T.ms, ++T.nest > 5 ? 4 : 1); if (T.due < clock) T.due = clock; T.it = item("interval", { t: n, d: T.due, ms: T.ms, s: it.s, f: it.f, n: it.n }); } else timers.splice(timers.indexOf(T), 1);
      kick();
      level = T.nest;
      t0 = nNow();
      begin(it, 0);
      try { call(T.f, W, T.k === "raf" ? [clock + p0] : T.a); } finally { if (job === it) endJob(); level = 0; soon(); }
    }
    function clear(id) { const i = timers.findIndex((T) => T.id === id); if (i < 0) return false; timers[i].it.x = n; dirty.add(timers[i].it); timers.splice(i, 1); soon(); return true; }
    const p0 = nNow(), d0 = NDate.now();
    /** Date.now() айналып күткен цикл да аяқталуы керек: көп оқылса, сағат аздап жылжиды. */
    function vnow() { if (++reads > 12) { clock += Math.min(8, 1 + (reads >> 5)); part.clock.push([n, clock]); } return clock; }
    const flying = [];
    if (nSet) {   // оқу серверінің күту уақыты да виртуал
      W.setTimeout = function (f, wait, ...a) { if (flying.length && wait > 0 && typeof f === "function" && !fns.has(f) && /\[native code\]/.test(call(nText, f, []))) { const x = flying.shift(); return 1e9 + timer("net", f, Math.ceil(wait), [], { n: x.n, runs: 0 }); } return call(nSet, W, [f, wait, ...a]); };
      W.clearTimeout = function (id) { if (id > 1e9 && clear(id - 1e9)) return; call(nClear, W, [id]); };
    }
    if (D) {
      if (!loaded) call(listen, W, ["load", () => { nSet(() => { loaded = true; kick(); rest(); }, 0); }, true]);
      call(listen, W, ["error", (e) => {
        if (e.target && e.target !== W && e.target.nodeType) return;
        if (e.error === STOP || dead) { e.stopImmediatePropagation(); e.preventDefault(); return; }
        fix(e.error);
        try { const t = ev("X", site(), null, e.error === null || e.error === undefined ? e.message : enc(e.error)); scan(top ? top.fr.cur : null, t); } catch (x) { /* шек */ }
      }, true]);
      call(listen, W, ["unhandledrejection", (e) => {
        if (e.reason === STOP || dead) { e.stopImmediatePropagation(); e.preventDefault(); return; }
        fix(e.reason);
        endJob();
        try { drain(ev("X", -1, null, enc(e.reason), 1)); } catch (x) { /* шек */ }
      }, true]);
    }

    // ---------- бет: DOM өзгерсе, суреті сақталады; өткен қадамда бет те сол күйінде тұрады ----------
    let watch = null, paperWas = "", live = null;
    function paper(t) {
      if (!watch.takeRecords().length && paperWas) return;
      const b = live || D.body;
      if (!b) return;
      let h = b.innerHTML;
      if (h.length > 60000) h = h.slice(0, 60000);
      if (h !== paperWas) { paperWas = h; part.dom.push([t, h, b.getAttribute("class") || "", b.getAttribute("style") || ""]); }
    }

    // ---------- оқушы коды басталар алдында ----------
    function arm() {
      if (armed) return;
      armed = true;
      patch(PP, "then", (f) => then);
      patch(PP, "catch", () => (f, self, a) => (dead || !isP(self) ? call(f, self, a) : during("catch", f, self, a, a[0])));
      patch(PP, "finally", () => (f, self, a) => (dead || !isP(self) ? call(f, self, a) : during("finally", f, self, a, a[0])));
      for (const k of ["all", "race", "any", "allSettled"]) patch(NP, k, () => (f, self, a) => { const q = dead ? call(f, self, a) : during(k, f, self, a, f); if (isP(q) && !P.has(q)) P.set(q, Object.assign(newRec(), { st: -1 })); return q; });
      for (const k of ["resolve", "reject"]) patch(NP, k, () => (f, self, a) => { const q = call(f, self, a); if (!dead && isP(q) && !P.has(q)) { const p = newRec(); P.set(q, p); if (k === "resolve") resolveRec(p, a[0]); else settle(p, 2, a[0]); } return q; });
      if (NP.withResolvers) patch(NP, "withResolvers", () => (f, self, a) => { const r = call(f, self, a); if (!dead && isP(r.promise)) { const p = newRec(); P.set(r.promise, p); r.resolve = track(r.resolve, p, 1); r.reject = track(r.reject, p, 2); } return r; });
      if (nQM) patch(W, "queueMicrotask", () => (f, self, a) => {
        const h = a[0];
        if (dead || mute || typeof h !== "function") return call(f, self, a);
        const it = item("qm", { s: site(), t: n, ...info(h) });
        return call(nQM, W, [() => { if (dead) return; begin(it, 0); try { call(h, undefined, []); } finally { if (job === it) endJob(); } }]);
      });
      // таймерлер
      for (const k of ["setTimeout", "setInterval"]) patch(W, k, () => (f, self, a) => {
        if (dead) return 0;
        if (mute || typeof a[0] !== "function") return call(f, self, a);
        const every = k === "setInterval", w = Math.max(ms(a[1]), level >= 5 ? 4 : every ? 1 : 0);
        return timer(every ? "interval" : "timer", a[0], w, a.slice(2), { runs: 0 });
      });
      for (const k of ["clearTimeout", "clearInterval", "cancelAnimationFrame"]) patch(W, k, () => (f, self, a) => { if (!clear(+a[0])) call(f, self, a); });
      if (W.requestAnimationFrame) patch(W, "requestAnimationFrame", () => (f, self, a) => (dead ? 0 : typeof a[0] !== "function" ? call(f, self, a) : timer("raf", a[0], 0, [], { due: (Math.floor(clock / (50 / 3) + 1e-6) + 1) * (50 / 3), runs: 0 })));
      // сағат
      const VD = new Proxy(NDate, { construct: (f, a, nt) => Reflect.construct(f, a.length ? a : [Math.floor(d0 + vnow())], nt === VD ? f : nt), apply: () => new NDate(Math.floor(d0 + vnow())).toString() });
      native.set(VD, NDate);
      hide(W, "Date", VD); hide(NDate.prototype, "constructor", VD);
      patch(NDate, "now", () => () => Math.floor(d0 + vnow()));
      if (W.Performance) patch(W.Performance.prototype, "now", () => () => p0 + vnow());
      // Proxy: қақпандары шақырылмас үшін есте сақталады
      const nPx = W.Proxy;
      hide(W, "Proxy", new nPx(nPx, { construct: (f, a, nt) => { const p = Reflect.construct(f, a, nt === W.Proxy ? f : nt); proxies.set(p, a[0]); return p; }, get: (f, k) => (k === "revocable" ? (t, h) => { const r = nPx.revocable(t, h); proxies.set(r.proxy, t); return r; } : f[k]) }));
      native.set(W.Proxy, nPx);
      // консоль: жолдың қай қадамда шыққаны
      const C = W.console, QUIET = /^(groupEnd|time|countReset|clear|timeStamp|profile|profileEnd|createTask)$/;
      if (C) for (const k of Object.keys(C)) if (typeof C[k] === "function") {
        const f = C[k];
        hide(C, k, function (...a) {
          if (dead) throw STOP;
          if (k === "clear") part.line.push([n, -1]); else if (k === "groupEnd") part.line.push([n, -2]); else if (!QUIET.test(k) && !(k === "assert" && a[0]) && !(/^group/.test(k) && !a.length)) part.line.push([n, k, site()]);
          soon();
          mute++;
          try { return call(f, C, a); } finally { mute--; }
        });
        Object.defineProperty(C, k, { enumerable: true });
      }
      if (!D) return;
      // оқу сервері
      patch(W, "fetch", () => (f, self, a) => {
        if (dead) return new NP(() => {});
        const r = a[0], u = typeof r === "string" ? r : r && r.url ? r.url : String(r), m = String((a[1] && a[1].method) || (r && r.method) || "GET").toUpperCase(), x = { n: `${m} ${u.replace(/^https?:\/\/[^/]+(?=\/api)/, "")}`, s: site() };
        flying.push(x);
        const q = call(f, self, a);
        nSet(() => { const i = flying.indexOf(x); if (i >= 0) flying.splice(i, 1); }, 60);
        return q;
      });
      if (W.Response) for (const k of ["json", "text", "blob", "arrayBuffer", "formData"]) patch(W.Response.prototype, k, () => (f, self, a) => { if (dead || self.bodyUsed) return call(f, self, a); return held(call(f, self, a)); });
      // DOM
      watch = new W.MutationObserver(() => {});
      watch.observe(D, { childList: true, subtree: true, attributes: true, characterData: true });
      patch(W.EventTarget.prototype, "addEventListener", () => (f, self, a) => { if (!dead && top) api.post({ t: "hears", on: String(a[0]) }); return call(f, self, a); });
    }
    /** Браузердің нағыз асинхронды жұмысы: бітпейінше виртуал сағат күтеді. */
    function held(p) {
      hold++;
      const r = newRec(), off = () => { hold--; kick(); soon(); }, q = new NP((ok, no) => { call(nThen, p, [(v) => { off(); settle(r, 1, v); ok(v); }, (e) => { off(); settle(r, 2, e); no(e); }]); });
      P.set(q, r);
      return q;
    }

    // ---------- датчиктер ----------
    const regFn = (f, id, e) => { if (typeof f === "function" && !fns.has(f)) fns.set(f, { id, e }); };
    const hoist = (hs, e) => { if (hs) for (let i = 0; i < hs.length; i += 2) regFn(hs[i + 1], hs[i], e); };
    let G = null;
    const base = () => G || (G = mkEnv(0, null, null, 0));
    const H = {
      t(u, sc, r, hs) {
        arm();
        const mod = sc !== 0, g = base();
        const fr = { id: g.id, fn: -1, unit: u, env: null, cur: null, done: 0, calls: [], rec: null, aw: null, ret: undefined };
        const e = mod ? mkEnv(sc, g, null, r) : g;
        if (!mod) e.r = r;
        fr.id = e.id; fr.env = fr.cur = e; e.fr = fr;
        begin(item("script", { u }), -1);
        push(fr);
        hoist(hs, e);
        scan(e, n - 1);
        return e;
      },
      top: null,
      i(fn, up, self, r, hs) {
        if (mute || up.no) return NOENV;
        if (dead) throw STOP;
        arm();
        const x = D && W.event;
        if (idle() && !(job && x && job.evt === x)) begin(guess(), -1);
        const F = M.fns[fn], e = mkEnv(F.sc, up, null, r), fr = { id: e.id, fn, self, env: e, cur: e, done: 0, calls: [], rec: F.as && !F.g ? newRec() : null, aw: null, ret: undefined };
        e.fr = fr;
        push(fr);
        hoist(hs, e);
        let me;
        if (self && F.th) try { me = self(); } catch (y) { me = undefined; }
        scan(e, ev("i", F.s, e, me === undefined ? undefined : enc(me)));
        return e;
      },
      b(sc, up, r, hs) { if (mute || up.no) return NOENV; const e = mkEnv(sc, up, up.fr, r, /^(each|catch)$/.test(M.scopes[sc].k)); hoist(hs, e); return e; },
      l(sc, up, old, r, more, s) {
        if (mute || up.no) return NOENV;
        if (old && !more) { old.r = r; return old; }
        const e = mkEnv(sc, up, up.fr, r, true);
        if (s !== undefined) { sync(e); scan(e, ev("d", s, e)); }
        return e;
      },
      s(s, e) { if (mute || e.no) return; sync(e); e.fr.calls.length = 0; ev("s", s, e); },
      w(s, e, v) { if (mute || e.no) return v; sync(e); drain(ev("w", s, e, enc(v))); return v; },
      q(s, e, v) { if (mute || e.no) return v; sync(e); drain(ev("q", s, e, enc(v))); return v; },
      c(s, e) { if (mute || e.no) return null; sync(e); const C = { site: s, e, kids: [], rec: null }; e.fr.calls.push(C); if (dead) throw STOP; return C; },
      v(C, v) {
        if (!C || mute) return v;
        const e = C.e, c = e.fr.calls;
        sync(e);
        while (c.length && c.pop() !== C) { /* аяқталмай қалған шақырулар */ }
        if (isP(v)) { if (C.rec && !P.has(v)) P.set(v, C.rec); else if (C.kids.length === 1 && C.kids[0].rec && !P.has(v)) P.set(v, C.kids[0].rec); } else if (C.kids.length && Array.isArray(v) && v.length === C.kids.length) C.kids.forEach((k, i) => { if (k.rec && isP(v[i]) && !P.has(v[i])) P.set(v[i], k.rec); });
        scan(e, ev("v", C.site, e, enc(v)));
        return v;
      },
      a(s, e, v) { if (mute || e.no) return v; sync(e); if (arguments.length < 3) { mark(s, e); scan(e, ev("a", s, e)); } else scan(e, ev("a", s, e, enc(v))); return v; },
      d(s, e) { if (mute || e.no) return; sync(e); mark(s, e); scan(e, ev("d", s, e)); },
      r(s, e, v) { if (mute || e.no) return v; sync(e); const t = ev("r", s, e, enc(v)); drain(t); e.fr.done = 1; e.fr.ret = v; return v; },
      z(s, e) { if (mute || e.no) return; sync(e); ev("z", s, e); e.fr.done = 1; e.fr.ret = undefined; if (e.fr.fn < 0) endJob(); },
      h(s, e, v) { if (mute || e.no) return v; sync(e); drain(ev("h", s, e, enc(v))); return v; },
      k(s, e, x) {
        if (dead || x === STOP || (isObj(x) && !proxies.has(x) && own(x, "wd") && x.wd === "stop")) { dead = dead || "loop"; throw STOP; }
        if (mute || e.no) return;
        fix(x);
        const at = site();
        sync(e);
        e.fr.calls.length = 0;
        scan(e, ev("k", s, e, arguments.length > 2 ? enc(x) : undefined, at));
      },
      e(s, e) { if (dead) throw STOP; if (mute || e.no) return; sync(e); ev("e", s, e); },
      n(s, e, v) {
        if (mute || e.no) return v;
        sync(e);
        const fr = e.fr, it = item("await", { s, f: fr.fn });
        if (isP(v)) {
          const p = recOf(v);
          queue(it, p);
          if (proto(v) === PP && !has.call(v, "constructor")) call(nThen, v, [undefined, (x) => { if (dead) return; if (p.st < 1 || p.st === 3 || p.unk) { p.st = 2; p.v = x; p.unk = false; } fix(x); it.v = enc(x); it.ok = 0; begin(it, -1); fr.aw = null; push(fr); drain(ev("m", s, e, enc(x), 1)); }]);
        } else if (thenOf(v)) thenables.push(item("thenable", { s, t: n })); else it.t = n;
        drain(ev("n", s, e, enc(v)));
        fr.done = 2; fr.aw = it;
        return v;
      },
      m(s, e, v) {
        if (mute || e.no) return v;
        const fr = e.fr, it = fr.aw || item("await", { s, f: fr.fn });
        if (dead) throw STOP;
        it.v = enc(v); it.ok = 1;
        fr.aw = null;
        begin(it, -1);
        push(fr); fr.cur = e;
        scan(e, ev("m", s, e, enc(v)));
        return v;
      },
      y(s, e, v, star) { if (mute || e.no) return v; sync(e); if (star === 2) { e.fr.done = 2; return v; } drain(ev("y", s, e, enc(v), star)); e.fr.done = 3; return v; },
      g(s, e, v) { if (mute || e.no) return v; sync(e); scan(e, ev("g", s, e, enc(v))); return v; },
      p(s, e) { if (mute || e.no) return; sync(e); mark(s, e); scan(e, ev("p", s, e)); },
      j(s, e) { if (mute || e.no) return; sync(e); ev("j", s, e); },
      f(id, e, f, nm) { regFn(f, id, e); if (nm && own(f, "name") && own(f, "name").value === "") Object.defineProperty(f, "name", { value: nm, configurable: true, writable: false, enumerable: false }); return f; },
      o(C, names, f) { priv.set(C.prototype, names.map((k, i) => [k, f[i]])); },
      x(s, e, f) {
        if (mute || e.no || typeof f !== "function") return f;
        const C = e.fr.calls[e.fr.calls.length - 1], p = newRec();
        if (C) C.rec = p;
        return (ok, no) => { try { return f(track(ok, p, 1), track(no, p, 2)); } catch (x) { settle(p, 2, x); throw x; } };
      },
      u(s, e, p) { return dead ? p : held(p); },
      /** Объект әдістері мен класс әдістерін тіркеу: тұйықталуы осы ортадан белгілі. */
      z2(e, v, l) { if (!mute && !e.no && isObj(v)) for (const [k, id, st] of l) { const x = st ? (typeof v === "function" ? v.prototype : null) : v, d = x && own(x, k); if (d) { regFn(d.value, id, e); regFn(d.get, id, e); regFn(d.set, id, e); } } return v; },
    };
    Object.defineProperty(H, "top", { get: () => { arm(); return base(); } });
    hide(W, "__wx", H);
    api.on((m) => {
      if (m.t === "more") { burst = 0; paused = false; timers.forEach((T) => { T.runs = 0; }); told = false; kick(); rest(); }
      if (m.t === "all") { o.all = true; }
      if (m.t === "show" && D) show(m);
    });
    function show(m) {   // өткен қадамдағы бет: нағыз денесі уақытша алынады, орнына сол сәттің суреті тұрады
      const R = D.documentElement, now = D.body;
      if (m.h === null) { if (live) { R.replaceChild(live, now); live = null; watch && watch.takeRecords(); } return; }
      const b = D.createElement("body");
      b.innerHTML = m.h;
      if (m.c) b.className = m.c;
      if (m.s) b.setAttribute("style", m.s);
      b.inert = true;
      if (!live) live = now;
      R.replaceChild(b, now);
    }
    api.post({ t: "hello" });
  }

  root.AO17WXTrace = { weave, ast, spell, recorder };
})(typeof window !== "undefined" ? window : globalThis);
