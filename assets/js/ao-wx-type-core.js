/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
// «Тип рентгені»: TypeScript ағынының ішінде жұмыс істейтін бөлік. ao-weblab-ts.js оны "xray" сұрауы алғаш келгенде жүктейді.
// Бір сұрау - бір файл туралы бәрі: { op: "xray", files: [{ n, c }], file, react } ->
//   types  - типтер кестесі { s: мәтіні, k: түрі, of, props, sig … } (бір-біріне нөмірмен сілтейді)
//   names  - кодтағы әр атау [басы, соңы, атау нөмірі, тип нөмірі, рөлі]; syms - атаулардың өзі: қайда жарияланған, типі қайдан белгілі
//   bands  - «Тарылу»: айнымалының типі жол бойымен қалай өзгереді; lanes - типтің бөліктері, st - жол шектеріндегі күй, ev - оқиғалар
//   calls  - жалпы функция шақырулары: әр тип параметрі не болды және қай аргументтен
//   errs   - қателер; сыймаған мән үшін fit - қай жолмен, қай өрісте сыймағаны; erase - іске қосылғанда жоғалатын бөліктер
// Тарылу қалай есептеледі: кодтың көшірмесіне әр сөйлемнің алдына айнымалының өзі ғана тұратын сөйлем қосылады (`;x;`),
// сол жердегі типін TypeScript-тің өзі айтады. Көшірмедегі бастапқы атаулардың типі түпнұсқамен сай келмесе, жолақ көрсетілмейді.
(function (root) {
  "use strict";
  root.AO17TSX = function (ts, program) {
    const K = ts.SyntaxKind, F = ts.SymbolFlags, TF = ts.TypeFlags;
    const raw = (x) => String(x ?? "").replace(/^___/, "__"), nm = (s) => raw(s.escapedName), idt = (n) => raw(n.escapedText ?? n.text);
    const start = (n) => ts.getTokenPosOfNode(n);
    const kids = (n) => { const out = []; ts.forEachChild(n, (c) => { out.push(c); }); return out; };
    const isLib = (f) => /^\/(?:lib\.|node_modules\/|env\.d\.ts|test\.d\.ts)/.test(f);
    const FNS = new Set([K.FunctionDeclaration, K.FunctionExpression, K.ArrowFunction, K.MethodDeclaration, K.Constructor, K.GetAccessor, K.SetAccessor]);
    const inner = (e) => { while (e && (e.kind === K.ParenthesizedExpression || e.kind === K.NonNullExpression || e.kind === K.AsExpression || e.kind === K.SatisfiesExpression)) e = e.expression; return e; };
    const bare = (e) => { while (e && e.kind === K.ParenthesizedExpression) e = e.expression; return e; };
    const MAXT = 2600, DEEP = 6;

    // ---------- Типтер кестесі ----------
    /** ck типтерін out кестесіне жазады. Алдымен таязы, сосын тереңі толтырылады: шексіз өрбитін тип те тоқтайды. */
    function writer(ck, sf, out, spot) {
      const ids = new Map(), dep = [], wait = Array.from({ length: DEEP + 1 }, () => []);
      const str = (t, fl) => { try { return ck.typeToString(t, sf, fl); } catch (e) { return "…"; } };
      function T(t, d = 0) {
        if (!t) return -1;
        let i = ids.get(t);
        if (i === undefined) {
          i = out.length;
          ids.set(t, i);
          out.push({ s: str(t), k: "obj" });
          dep[i] = 99;
        }
        if (d < dep[i] && d <= DEEP) { if (dep[i] !== -1) { dep[i] = d; wait[d].push([t, i]); } }
        return i;
      }
      function flush() {
        for (let d = 0; d <= DEEP; d++) while (wait[d].length) {
          const [t, i] = wait[d].pop();
          if (dep[i] !== d) continue;
          dep[i] = -1;
          if (out.length > MAXT) { out[i].cut = 1; continue; }
          fill(t, out[i], d + 1);
          d = Math.max(-1, wait.findIndex((q) => q.length) - 1);
          if (d < -1) d = -1;
          break;
        }
      }
      const known = (s) => s && (s.declarations || []).length && s.declarations.every((x) => isLib(ts.getSourceFileOfNode(x).fileName));
      const members = (t) => {   // біріктірудің мүшелері: true мен false қайта boolean болады, null мен undefined соңында тұрады
        const list = t.types.filter((x) => !(x.flags & TF.BooleanLiteral)), b = t.types.filter((x) => x.flags & TF.BooleanLiteral);
        const all = [...list, ...(b.length > 1 ? [ck.getBooleanType()] : b)], low = (x) => (x.flags & TF.Undefined ? 2 : x.flags & TF.Null ? 1 : 0);
        return all.sort((x, y) => low(x) - low(y));
      };
      function sign(g, d) {
        const ps = g.parameters.map((p) => {
          const x = p.valueDeclaration, t = ck.getTypeOfSymbol(p), rest = !!(x && x.dotDotDotToken), o = !!(x && (x.questionToken || x.initializer)) || !!(p.flags & F.Optional);
          return { n: x && x.name && x.name.kind !== K.Identifier ? "{…}" : nm(p), t: T(o ? ck.getNonNullableType(t) === t ? t : dropUndef(t) : t, d), ...(o ? { o: 1 } : {}), ...(rest ? { r: 1 } : {}) };
        });
        const pr = ck.getTypePredicateOfSignature(g), e = { ps, r: T(ck.getReturnTypeOfSignature(g), d) };
        if (g.typeParameters && g.typeParameters.length) e.tp = g.typeParameters.map((x) => ({ n: str(x), c: ck.getBaseConstraintOfType(x) && x.symbol && conOf(x) }));
        if (pr) e.pr = { n: pr.parameterName || "this", as: pr.kind > 1 ? 1 : 0, t: pr.type ? T(pr.type, d) : -1 };
        return e;
      }
      const conOf = (x) => { const c = ((x.symbol && x.symbol.declarations) || []).map((q) => q.constraint).find(Boolean); return c ? ts.getSourceFileOfNode(c).text.slice(start(c), c.end) : ""; };
      const dropUndef = (t) => { if (!(t.flags & TF.Union)) return t; const l = t.types.filter((x) => !(x.flags & TF.Undefined)); return l.length === t.types.length ? t : ck.getUnionType(l); };
      function fields(t, e, d) {
        const all = ck.getPropertiesOfType(t);
        e.props = all.slice(0, 40).map((p) => {
          const o = !!(p.flags & F.Optional), pt = ck.getTypeOfSymbol(p), x = (p.declarations || [])[0];
          const ro = !!((p.links && p.links.checkFlags & 8) || (x && x.modifiers && x.modifiers.some((m) => m.kind === K.ReadonlyKeyword)));
          return { n: nm(p).replace(/^__@(\w+).*$/, "[Symbol.$1]"), t: T(o ? dropUndef(pt) : pt, d), ...(o ? { o: 1 } : {}), ...(ro ? { r: 1 } : {}), ...(p.flags & F.Method ? { m: 1 } : {}), ...(x && x.modifiers && x.modifiers.some((m) => m.kind === K.PrivateKeyword) ? { pv: 1 } : {}) };
        });
        if (all.length > 40) e.more = all.length - 40;
        const ix = ck.getIndexInfosOfType(t);
        if (ix.length) e.idx = ix.map((x) => ({ k: T(x.keyType, d), v: T(x.type, d) }));
      }
      function fill(t, e, d) {
        const f = t.flags, al = t.aliasSymbol;
        if (al) { e.al = nm(al); if (t.aliasTypeArguments) e.aa = t.aliasTypeArguments.map((x) => T(x, d)); const p = spot(al); if (p) e.d = p; else e.all = 1; }
        if (f & TF.Any) { e.k = "any"; if (t.intrinsicName === "error" || t.intrinsicName === "unresolved") e.bad = 1; return; }
        if (f & TF.Unknown) { e.k = "unknown"; return; }
        if (f & TF.Never) { e.k = "never"; return; }
        if (f & TF.BooleanLiteral) { e.k = "lit"; e.v = t.intrinsicName === "true"; return; }
        if (f & TF.Boolean) { e.k = "bool"; return; }
        if (f & TF.EnumLiteral && !(f & TF.Union)) { e.k = "lit"; e.v = t.value; e.en = 1; return; }
        if (f & (TF.Enum | TF.EnumLiteral)) { e.k = "enum"; e.n = t.symbol ? nm(t.symbol) : e.s; const p = t.symbol && spot(t.symbol); if (p) e.d = p; if (t.types) e.of = t.types.map((x) => T(x, d)); return; }
        if (f & TF.BigIntLiteral) { e.k = "lit"; e.v = (t.value.negative ? "-" : "") + t.value.base10Value; e.big = 1; return; }
        if (f & (TF.StringLiteral | TF.NumberLiteral)) { e.k = "lit"; e.v = t.value; return; }
        for (const [m, k] of [[TF.String, "str"], [TF.Number, "num"], [TF.BigInt, "big"], [TF.ESSymbol | TF.UniqueESSymbol, "sym"], [TF.Void, "void"], [TF.Undefined, "undef"], [TF.Null, "null"], [TF.NonPrimitive, "nonprim"]]) if (f & m) { e.k = k; return; }
        if (f & TF.Union) { const l = members(t); e.k = "union"; e.of = l.slice(0, 40).map((x) => T(x, d)); if (l.length > 40) e.more = l.length - 40; return; }
        if (f & TF.TypeParameter) {
          e.k = "param"; e.n = t.symbol ? nm(t.symbol) : e.s;
          if (t.isThisType) { e.k = "this"; const c = ck.getBaseConstraintOfType(t); if (c && c !== t) e.of = [T(c, d)]; return; }
          const c = conOf(t);
          if (c) { e.c = c; const b = ck.getBaseConstraintOfType(t); if (b && b !== t) e.of = [T(b, d)]; }
          return;
        }
        if (f & TF.Index) { e.k = "keyof"; e.of = [T(t.type, d)]; return; }
        if (f & TF.IndexedAccess) { e.k = "idx"; e.of = [T(t.objectType, d), T(t.indexType, d)]; return; }
        if (f & TF.Conditional) { e.k = "cond"; return; }
        if (f & (TF.TemplateLiteral | TF.StringMapping)) { e.k = "tmpl"; return; }
        if (f & TF.Intersection) { e.k = "inter"; e.of = t.types.map((x) => T(x, d)); if (t.types.every((x) => x.flags & TF.Object && !known(x.symbol))) fields(t, e, d); return; }
        if (f & TF.Object) object(t, e, d); else e.k = "other";
      }
      function object(t, e, d) {
        const of = t.objectFlags, sym = t.symbol, named = sym && sym.flags & (F.Interface | F.Class);
        if (ck.isArrayType(t)) { e.k = "arr"; e.of = ck.getTypeArguments(t).map((x) => T(x, d)); if (sym && nm(sym) === "ReadonlyArray") e.ro = 1; return; }
        if (ck.isTupleType(t)) {
          const g = t.target;
          e.k = "tup"; e.of = ck.getTypeArguments(t).map((x, i) => T(g.elementFlags[i] & 2 ? dropUndef(x) : x, d)); e.ef = [...g.elementFlags];
          if (g.readonly) e.ro = 1;
          const l = (g.labeledElementDeclarations || []).map((x) => (x && x.name ? idt(x.name) : ""));
          if (l.some(Boolean)) e.lb = l;
          return;
        }
        const calls = ck.getSignaturesOfType(t, 0), news = ck.getSignaturesOfType(t, 1), lib = known(sym);
        if (sym && sym.flags & (F.Interface | F.Class | F.Enum | F.ValueModule | F.NamespaceModule)) { e.n = nm(sym); if (spot(sym)) e.d = spot(sym); }
        if (news.length && !calls.length && sym && sym.flags & F.Class) { e.k = "cls"; e.n = nm(sym); e.sig = news.slice(0, 2).map((g) => sign(g, d)); return; }
        if (calls.length && (!named || !lib)) {
          e.k = "fn"; e.sig = calls.slice(0, 4).map((g) => sign(g, d));
          if (calls.length > 4) e.more = calls.length - 4;
          if (sym && sym.flags & F.Class) e.k = "cls";
          return;
        }
        if (news.length && lib) { e.k = "cls"; e.lib = 1; return; }
        if (of & 4 && t.target && t.target.typeParameters) { const a = ck.getTypeArguments(t).slice(0, t.target.typeParameters.length); if (a.length) e.args = a.map((x) => T(x, d)); }
        if (sym && sym.flags & F.Class) e.cl = 1;
        if (calls.length) { e.k = "fn"; e.sig = calls.slice(0, 2).map((g) => sign(g, d)); if (lib) e.lib = 1; return; }
        if (named && lib) { e.lib = 1; return; }
        if (sym && sym.flags & (F.ValueModule | F.NamespaceModule)) { e.k = "ns"; return; }
        fields(t, e, d);
      }
      return { T, flush, str };
    }

    // ---------- Негізгі сұрау ----------
    function xray(req) {
      const t0 = Date.now(), files = req.files.map((f) => ({ n: f.n, c: f.c }));
      const pr = program({ files, react: req.react }), sf = pr.getSourceFile("/" + req.file), ck = pr.getTypeChecker();
      if (!sf) return { types: [], names: [], syms: [], bands: [], calls: [], errs: [], erase: [] };
      const X = { ck, sf, text: sf.text, files, file: req.file, react: req.react, types: [] };
      const at = (n, f = sf) => { const a = start(n), p = ts.getLineAndCharacterOfPosition(f, a); return { a, b: n.end, l: p.line + 1 }; };
      X.line = (pos) => ts.getLineAndCharacterOfPosition(sf, pos).line + 1;
      X.at = at;
      /** Атаудың оқушы файлындағы жарияланған жері. */
      X.spot = (s) => {
        for (const d of (s && s.declarations) || []) { const f = ts.getSourceFileOfNode(d); if (isLib(f.fileName)) continue; const n = d.name && d.name.kind !== K.ComputedPropertyName ? d.name : d; return { f: f.fileName.slice(1), ...at(n, f) }; }
        return null;
      };
      X.libSym = (s) => !!s && (s.declarations || []).length > 0 && s.declarations.every((d) => isLib(ts.getSourceFileOfNode(d).fileName));
      X.W = writer(ck, sf, X.types, X.spot);
      const N = names(X);
      const out = { names: N.names, syms: N.syms, ghosts: ghosts(X), bands: bands(X, N), calls: calls(X), errs: errors(X, pr), erase: erase(X) };
      X.W.flush();
      if (X.W2) X.W2.flush();
      out.types = X.types;
      out.ms = Date.now() - t0;
      return out;
    }

    // ---------- 1. Атаулар ----------
    const ROLE = { use: 0, def: 1, write: 2, type: 3, prop: 4, key: 5, tag: 6, attr: 7, imp: 8, self: 9 };
    const typeSym = (s) => s.flags & (F.Interface | F.TypeAlias | F.TypeParameter | F.Enum | F.Class);
    function inType(n) { for (let p = n.parent; p; p = p.parent) { if (p.kind === K.TypeQuery) return false; if (p.kind === K.ExpressionWithTypeArguments) return p.parent.token === K.ImplementsKeyword || p.parent.parent.kind === K.InterfaceDeclaration; if ((p.kind >= K.FirstTypeNode && p.kind <= K.LastTypeNode) || p.kind === K.TypeParameter || p.kind === K.TypeAliasDeclaration || p.kind === K.InterfaceDeclaration) return true; if (p.kind >= K.FirstStatement && p.kind <= K.LastStatement) return false; if (FNS.has(p.kind) || p.kind === K.VariableDeclaration || p.kind === K.Parameter || p.kind === K.CallExpression) return false; } return false; }
    const isWrite = (n) => { let e = n; while (e.parent && (e.parent.kind === K.ParenthesizedExpression || e.parent.kind === K.NonNullExpression || (e.parent.kind === K.PropertyAccessExpression && e.parent.name === e))) e = e.parent; const p = e.parent; return !!p && ((p.kind === K.BinaryExpression && p.left === e && p.operatorToken.kind >= K.FirstAssignment && p.operatorToken.kind <= K.LastAssignment) || ((p.kind === K.PrefixUnaryExpression || p.kind === K.PostfixUnaryExpression) && (p.operator === K.PlusPlusToken || p.operator === K.MinusMinusToken))); };
    function names(X) {
      const { ck, sf, W } = X, out = [], syms = [], ids = new Map(), refs = [];
      const KIND = (s, d) => {
        if (!d) return s.flags & F.Property ? "prop" : s.flags & F.Function ? "fn" : "var";
        switch (d.kind) {
          case K.Parameter: return "param";
          case K.VariableDeclaration: return d.parent.kind === K.CatchClause ? "catch" : d.parent.flags & 2 ? "const" : d.parent.flags & 1 ? "let" : "var";
          case K.BindingElement: { let r = d; while (r.kind === K.BindingElement) r = r.parent.parent; return KIND(s, r); }
          case K.FunctionDeclaration: case K.FunctionExpression: case K.ArrowFunction: return "fn";
          case K.ClassDeclaration: case K.ClassExpression: return "class";
          case K.InterfaceDeclaration: return "interface";
          case K.TypeAliasDeclaration: return "alias";
          case K.TypeParameter: return "tparam";
          case K.EnumDeclaration: return "enum";
          case K.EnumMember: return "member";
          case K.MethodDeclaration: case K.MethodSignature: return "method";
          case K.ModuleDeclaration: case K.SourceFile: return "ns";
          default: return "prop";
        }
      };
      /** Типі қайдан белгілі: жазылған ба, мәнінен шығарылған ба, қай жерден келген. */
      function how(s, d) {
        const src = (n, k) => { const f = ts.getSourceFileOfNode(n); return isLib(f.fileName) ? { h: k } : { h: k, hf: f.fileName.slice(1), ha: start(n), hb: n.end }; };
        if (!d) return {};
        if (d.kind === K.BindingElement) { let r = d; while (r.kind === K.BindingElement) r = r.parent.parent; const x = r.type || r.initializer; return x ? src(x, r.type ? "des" : "desi") : r.parent.kind === K.VariableDeclarationList && r.parent.parent.kind === K.ForOfStatement ? src(r.parent.parent.expression, "of") : ctxOf(r, src); }
        if (d.kind === K.FunctionDeclaration || d.kind === K.MethodDeclaration || d.kind === K.GetAccessor) return d.type ? src(d.type, "ret") : { h: "reti" };
        if (d.type) return src(d.type, "ann");
        if (d.kind === K.Parameter) return d.initializer ? src(d.initializer, "def") : ctxOf(d, src);
        if (d.kind === K.VariableDeclaration) {
          if (d.parent.kind === K.CatchClause) return { h: "catch" };
          const g = d.parent.parent;
          if (g.kind === K.ForOfStatement) return src(g.expression, "of");
          if (g.kind === K.ForInStatement) return { h: "forin" };
          return d.initializer ? src(d.initializer, d.parent.flags & 2 && lit(d.initializer) ? "initc" : "init") : { h: "auto" };
        }
        if (d.initializer) return src(d.initializer, "init");
        return {};
      }
      const lit = (e) => { e = bare(e); return [K.StringLiteral, K.NumericLiteral, K.TrueKeyword, K.FalseKeyword, K.NoSubstitutionTemplateLiteral].includes(e.kind); };
      function ctxOf(d, src) {   // names.map((n) => …): n типі шақырылған функциядан келеді
        const fn = d.parent;
        let c = fn && fn.parent;
        while (c && c.kind === K.ParenthesizedExpression) c = c.parent;
        if (c && (c.kind === K.CallExpression || c.kind === K.NewExpression)) return { ...src(c.expression, "ctx") };
        if (c && c.kind === K.JsxExpression) return { ...src(c.parent.name || c, "ctxj") };
        if (c && c.kind === K.VariableDeclaration && c.type) return src(c.type, "ctxt");
        return ck.getContextualType && fn && FNS.has(fn.kind) && fn.kind !== K.FunctionDeclaration && ck.getContextualType(fn) ? { h: "ctxt" } : { h: "none" };
      }
      function sym(s) {
        let i = ids.get(s);
        if (i !== undefined) return i;
        const d = s.valueDeclaration || (s.declarations || [])[0], own = X.spot(s), e = { n: nm(s), k: KIND(s, d), d: own };
        i = syms.length; ids.set(s, i); syms.push(e);
        if (!own) e.lib = 1;
        if (d && d.kind === K.BindingElement) e.des = 1;
        if (s.flags & F.Interface && s.flags & F.Value && e.k !== "class") e.ik = "interface";   // Date, Promise: мән де, тип те
        if (own) Object.assign(e, how(s, d));
        if (d && d.kind === K.Parameter && (d.questionToken || d.initializer)) e.o = 1;
        if (d && d.kind === K.Parameter && d.dotDotDotToken) e.rest = 1;
        if (s.flags & F.Optional) e.o = 1;
        const par = s.parent || (d && d.parent && d.parent.symbol);
        if (/^(prop|method|member)$/.test(e.k) && par && !/^__/.test(raw(par.escapedName))) e.of = nm(par);
        try { e.t = W.T(typeSym(s) && !(s.flags & (F.Class | F.Enum | F.Function | F.Variable)) ? ck.getDeclaredTypeOfSymbol(s) : ck.getTypeOfSymbol(s)); } catch (x) { e.t = -1; }
        if (typeSym(s) && s.flags & (F.Class | F.Enum | F.Interface | F.TypeAlias)) { const dt = ck.getDeclaredTypeOfSymbol(s); e.dt = W.T(dt); e.str = W.str(dt, 8388608); const tp = d && d.typeParameters; if (tp) e.tp = tp.map((x) => X.textOf ? "" : ts.getSourceFileOfNode(x).text.slice(start(x), x.end)); }
        return i;
      }
      const tags = new Map();   // HTML тегі: оның түрі React сипаттамасындағы жүздеген атрибут, кестеге салынбайды
      const tagSym = (t) => { if (!tags.has(t)) { tags.set(t, syms.length); syms.push({ n: t, k: "tag", d: null, lib: 1, t: -1 }); } return tags.get(t); };
      X.sym = sym;
      function put(n, s, t, r, more) { if (!t || !s) return; const row = [start(n), n.end, sym(s), W.T(t), ROLE[r]]; out.push(row); if (more) row.push(more); return row; }
      function name(n) {
        const P = n.parent, pk = P.kind;
        if (n.kind === K.ThisKeyword) { if (pk === K.ThisType || pk === K.TypePredicate) return; const t = ck.getTypeAtLocation(n), s = t.symbol || (t.isThisType && t.symbol); if (s && !(t.flags & TF.Any)) put(n, s, t, "self"); refs.push({ n, t }); return; }
        const txt = idt(n);
        if (txt === "" || (txt === "undefined" && P.name !== n) || (txt === "const" && pk === K.TypeReference)) return;
        if (pk === K.LabeledStatement || pk === K.BreakStatement || pk === K.ContinueStatement || pk === K.MetaProperty) return;
        if (pk === K.JsxAttribute && P.name === n) return attr(n, P);
        if ((pk === K.JsxOpeningElement || pk === K.JsxSelfClosingElement || pk === K.JsxClosingElement) && P.tagName === n && /^[a-z]/.test(txt)) { const s = ck.getSymbolAtLocation(n); if (s) out.push([start(n), n.end, tagSym(txt), -1, ROLE.tag]); return; }
        if (pk === K.TypePredicate) { const s = ck.getSymbolAtLocation(n); if (s) put(n, s, ck.getTypeOfSymbol(s), "use"); return; }
        let s = pk === K.ShorthandPropertyAssignment && P.name === n ? ck.getShorthandAssignmentValueSymbol(P) : ck.getSymbolAtLocation(n), role = "use";
        if (!s) return bareName(n, P, txt);
        if (s.flags & F.Alias) { const a = ck.getAliasedSymbol(s); if (a && a.escapedName !== "unknown") s = a; }
        if (pk === K.ImportSpecifier || pk === K.ImportClause || pk === K.NamespaceImport || pk === K.ExportSpecifier) { const ty = typeSym(s) && !(s.flags & F.Class); return void put(n, s, ty ? ck.getDeclaredTypeOfSymbol(s) : ck.getTypeOfSymbol(s), "imp"); }
        if (typeSym(s) && (inType(n) || (P.name === n && pk !== K.PropertyAccessExpression) || !(s.flags & F.Value))) {
          let t = ck.getDeclaredTypeOfSymbol(s);
          if (pk === K.TypeReference && P.typeArguments) t = ck.getTypeAtLocation(P) || t;
          return void put(n, s, t, P.name === n ? "def" : "type");
        }
        if (P.name === n && (pk === K.PropertyAssignment || (pk === K.MethodDeclaration && P.parent.kind === K.ObjectLiteralExpression))) {   // объектінің өрісі: күтілген өріс болса, соның типі
          const q = wanted(ck.getContextualType(P.parent), P.parent, s.escapedName);
          return void put(n, q || s, ck.getTypeOfSymbol(q || s), "key");
        }
        const isProp = (pk === K.PropertyAccessExpression || pk === K.QualifiedName) && (P.name || P.right) === n;
        if (isProp) role = isWrite(n) ? "write" : "prop"; else if (P.name === n && pk !== K.ShorthandPropertyAssignment && pk !== K.ExportAssignment) role = "def"; else if (isWrite(n)) role = "write";
        const t = pk === K.ShorthandPropertyAssignment ? ck.getTypeAtLocation(n) : role === "write" ? (isProp ? ck.getTypeOfSymbol(s) : ck.getTypeOfSymbol(s)) : ck.getTypeOfSymbolAtLocation(s, n);
        const row = put(n, s, t, role);
        refs.push({ n, s, t, role, row });
      }
      /** Күтілген типтің өрісі. Біріктіруде объектінің белгісіне сай мүшесі алынады: kind: "circle" болса, шеңбердікі. */
      function wanted(c, box, name) {
        if (!c) return null;
        c = ck.getNonNullableType(c);
        if (c.flags & TF.Union && ck.isTypeInvalidDueToUnionDiscriminant) { const l = c.types.filter((t) => t.flags & (TF.Object | TF.Intersection) && !ck.isTypeInvalidDueToUnionDiscriminant(t, box)).map((t) => ck.getPropertyOfType(t, name)).filter(Boolean); if (l.length === 1) return l[0]; }
        return ck.getPropertyOfType(ck.getApparentType(c), name);
      }
      /** TypeScript-те жарияланбаған атау: any-дің өрісі, индекспен алынған өріс, жоқ өріс не жоқ айнымалы. */
      function bareName(n, P, txt) {
        const prop = P.kind === K.PropertyAccessExpression && P.name === n, on = prop ? ck.getTypeAtLocation(P.expression) : null, t = P.kind === K.NamedTupleMember ? ck.getTypeAtLocation(P.type) : ck.getTypeAtLocation(prop ? P : n);
        const k = P.kind === K.NamedTupleMember ? "label" : !prop ? "none" : on.flags & TF.Any ? "anyprop" : t.flags & TF.Any && t.intrinsicName === "error" ? "noprop" : "idxprop";
        syms.push({ n: txt, k, d: null, t: W.T(t), ...(on ? { on: W.T(on) } : {}) });
        out.push([start(n), n.end, syms.length - 1, W.T(t), prop ? ROLE.prop : ROLE.use]);
      }
      function attr(n, P) {
        const own = ck.getSymbolAtLocation(n), q = wanted(ck.getContextualType(P.parent), P.parent, own ? own.escapedName : n.escapedText), s = q || own;
        if (s) put(n, s, q ? ck.getTypeOfSymbolAtLocation(q, n) : ck.getTypeOfSymbol(s), "attr");
      }
      (function walk(n) { if (n.kind === K.Identifier || n.kind === K.PrivateIdentifier || n.kind === K.ThisKeyword) try { name(n); } catch (e) { /* толық жазылмаған код: бұл атаудың типі шықпайды */ } ts.forEachChild(n, walk); })(sf);
      return { names: out.sort((a, b) => a[0] - b[0]), syms, refs };
    }

    /** Жазылмаған, бірақ TypeScript өзі шығарған типтер: [орны, тип нөмірі, r - функцияның қайтаратыны]. */
    function ghosts(X) {
      const { ck, sf, text, W } = X, out = [];
      const plain = (e) => { e = bare(e); return [K.StringLiteral, K.NumericLiteral, K.TrueKeyword, K.FalseKeyword, K.NoSubstitutionTemplateLiteral].includes(e.kind); };
      const own = (e) => { e = bare(e); return FNS.has(e.kind) || e.kind === K.ClassExpression; };
      (function walk(n) {
        ts.forEachChild(n, walk);
        if (n.type) return;
        const name = n.name && n.name.kind === K.Identifier;
        if (name && ((n.kind === K.VariableDeclaration && !(n.initializer && (own(n.initializer) || (n.parent.flags & 2 && plain(n.initializer))))) || (n.kind === K.Parameter && idt(n.name) !== "this") || (n.kind === K.PropertyDeclaration && n.initializer && !own(n.initializer)))) { const q = n.questionToken; if (n.kind === K.VariableDeclaration && !n.initializer && n.parent.parent.kind === K.VariableStatement) return; out.push([q ? q.end : n.name.end, W.T(ck.getTypeOfSymbol(n.symbol))]); return; }
        const held = (n.kind === K.ArrowFunction || n.kind === K.FunctionExpression) && [K.VariableDeclaration, K.PropertyAssignment, K.PropertyDeclaration].includes(n.parent.kind) && !n.parent.type;
        if (!n.body || !(n.kind === K.FunctionDeclaration || n.kind === K.MethodDeclaration || n.kind === K.GetAccessor || held)) return;
        const last = n.parameters.length ? n.parameters[n.parameters.length - 1].end : n.parameters.pos;
        const m = /^(?:\s|,|\/\*[\s\S]*?\*\/|\/\/[^\n]*\n)*\)/.exec(text.slice(last)), g = m && ck.getSignatureFromDeclaration(n);
        if (g) out.push([last + m[0].length, W.T(ck.getReturnTypeOfSignature(g)), "r"]);
      })(sf);
      return out.sort((a, b) => a[0] - b[0]);
    }

    // ---------- 2. Тарылу ----------
    /** Ағын қаңқасы. Блок: { kind, up, con, a, b, list }; тармақ (con): { kind, up, a, b, node, br: [блоктар] }. */
    function skeleton(X) {
      const { sf, text, line } = X, blocks = [], cons = [], E = [];
      const END = 0, HEAD = 1;   // бір орынға түскен қосымшалар: алдымен біткен бөліктердің соңы, сосын келесі бөліктің басы
      const ins = (at, s, o) => { E.push({ at, s, o, i: E.length }); };
      const block = (kind, up, con, a, b, list, node) => { const B = { id: blocks.length, kind, up, con, a, b, list: list || [], node, pts: [] }; blocks.push(B); return B; };
      const con = (kind, up, node, i) => { const C = { id: cons.length, kind, up, node, i, a: start(node), b: node.end, br: [] }; cons.push(C); return C; };
      /** Нүкте: осы жерде айнымалының типі сұралады. */
      const point = (B, at, o) => { const p = { B, at, i: B.pts.length }; B.pts.push(p); ins(at, p, o); return p; };
      function list(B, st, open) {
        B.list = st;
        if (!st.length) { point(B, open, HEAD); return B; }
        point(B, start(st[0]), HEAD);
        st.forEach((s, i) => { stmt(s, B, i); point(B, s.end, END); });
        return B;
      }
      function body(kind, s, up, C) {   // { … } не жақшасыз бір сөйлем
        if (s.kind === K.Block) { const B = block(kind, up, C, start(s) + 1, s.end - 1, null, s); return list(B, [...s.statements], start(s) + 1); }
        const B = block(kind, up, C, s.pos, s.end, null, s);
        B.one = 1;
        ins(start(s), "{", HEAD);
        list(B, [s]);
        ins(s.end, "}", END);
        return B;
      }
      function stmt(s, B, i) {
        const k = s.kind;
        if (k === K.LabeledStatement) return stmt(s.statement, B, i);
        if (k === K.IfStatement) {
          const C = con("if", B, s, i);
          expr(s.expression, B, i);
          C.br.push(body("then", s.thenStatement, B, C));
          if (s.elseStatement) C.br.push(body("else", s.elseStatement, B, C)); else { const S = C.skip = block("skip", B, C, -1, -1), e = s.thenStatement.end; ins(e, "else{", END); point(S, e, END); ins(e, "}", END); }
        } else if (k === K.SwitchStatement) {
          const C = con("switch", B, s, i), cl = [...s.caseBlock.clauses], open = start(s.caseBlock) + 1, end = s.caseBlock.end - 1;
          expr(s.expression, B, i);
          if (!cl.some((c) => c.kind === K.DefaultClause)) { const S = C.skip = block("skip", B, C, -1, -1); ins(open, "default:", HEAD); point(S, open, HEAD); ins(open, "break;", HEAD); }
          cl.forEach((c, j) => {
            let colon = c.kind === K.DefaultClause ? start(c) + 7 : c.expression.end;
            while (text[colon] !== ":" && colon < c.end) colon += text.startsWith("//", colon) ? Math.max(1, text.indexOf("\n", colon) - colon) : text.startsWith("/*", colon) ? Math.max(1, text.indexOf("*/", colon) + 2 - colon) : 1;
            if (c.expression) expr(c.expression, B, i);
            const D = block("case", B, C, colon + 1, j + 1 < cl.length ? start(cl[j + 1]) - 1 : end, null, c);
            const st = c.statements.length === 1 && c.statements[0].kind === K.Block ? null : [...c.statements];
            C.br.push(D);
            if (st) list(D, st, colon + 1); else { D.list = [c.statements[0]]; const q = c.statements[0]; D.a = colon + 1; list(D, [...q.statements], start(q) + 1); D.fold = 1; }
          });
        } else if (k === K.WhileStatement || k === K.DoStatement || k === K.ForStatement || k === K.ForOfStatement || k === K.ForInStatement) {
          const C = con("loop", B, s, i);
          for (const c of kids(s)) if (c !== s.statement) expr(c, B, i);
          C.br.push(body("loop", s.statement, B, C));
        } else if (k === K.TryStatement) {
          const C = con("try", B, s, i);
          C.br.push(body("try", s.tryBlock, B, C));
          if (s.catchClause) C.br.push(body("catch", s.catchClause.block, B, C));
          if (s.finallyBlock) C.br.push(body("finally", s.finallyBlock, B, C));
        } else if (k === K.Block) { const C = con("block", B, s, i); C.br.push(body("block", s, B, C)); } else if (k === K.FunctionDeclaration) { if (s.body) fn(s, B, i); } else expr(s, B, i);
      }
      function fn(n, B, i) {
        for (const p of n.parameters) if (p.initializer) expr(p.initializer, B, i);
        const C = con("fn", B, n, i);
        if (n.body.kind === K.Block) C.br.push(body("fn", n.body, B, C)); else {
          const D = block("lam", B, C, n.body.pos, n.body.end, null, n.body);
          C.br.push(D);
          comma(D, n.body);
        }
      }
      /** Өрнек ішіндегі нүкте: `a` орнына `(x,(a))`. */
      function comma(D, e) { const at = start(e); ins(at, "(", HEAD); point(D, at, HEAD).c = 1; ins(at, "(", HEAD); expr(e, D, 0); ins(e.end, "))", END); }
      const tested = (n) => { let e = n; for (let p = n.parent; p; e = p, p = p.parent) { if (p.kind === K.ParenthesizedExpression || (p.kind === K.PrefixUnaryExpression && p.operator === K.ExclamationToken) || (p.kind === K.BinaryExpression && [K.AmpersandAmpersandToken, K.BarBarToken].includes(p.operatorToken.kind))) continue; return (p.kind === K.IfStatement || p.kind === K.WhileStatement || p.kind === K.DoStatement ? p.expression === e : p.kind === K.ForStatement ? p.condition === e : p.kind === K.ConditionalExpression ? p.condition === e : false); } return false; };
      const long = (n) => line(start(n)) !== line(n.end);
      function expr(n, B, i) {
        if (FNS.has(n.kind)) { if (n.body) fn(n, B, i); return; }
        if (n.kind === K.ConditionalExpression && long(n) && !tested(n)) {
          const C = con("cond", B, n, i);
          expr(n.condition, B, i);
          for (const [kind, e] of [["then", n.whenTrue], ["else", n.whenFalse]]) { const D = block(kind, B, C, e.pos, e.end, null, e); D.ex = 1; C.br.push(D); comma(D, e); }
          return;
        }
        if (n.kind === K.BinaryExpression && [K.AmpersandAmpersandToken, K.BarBarToken, K.QuestionQuestionToken].includes(n.operatorToken.kind) && long(n.right) && !tested(n)) {
          const C = con({ [K.AmpersandAmpersandToken]: "and", [K.BarBarToken]: "or", [K.QuestionQuestionToken]: "nn" }[n.operatorToken.kind], B, n, i);
          expr(n.left, B, i);
          const D = block("right", B, C, n.right.pos, n.right.end, null, n.right);
          D.ex = 1;
          C.br.push(D);
          const r = bare(n.right);
          if (r.kind === K.BinaryExpression && [K.AmpersandAmpersandToken, K.BarBarToken].includes(r.operatorToken.kind)) { D.mute = 1; D.pts.push({ B: D, at: start(n.right), i: 0, off: 1 }); expr(n.right, D, 0); } else comma(D, n.right);
          return;
        }
        if (n.kind >= K.FirstTypeNode && n.kind <= K.LastTypeNode) return;
        ts.forEachChild(n, (c) => { expr(c, B, i); });
      }
      const top = block("top", null, null, 0, text.length + 1);
      list(top, [...sf.statements], 0);
      return { blocks, cons, E, top };
    }

    /** Тип тарылатын сілтеме: айнымалы не a.b.c түріндегі өріс. */
    function pathOf(e) {
      const names = [];
      for (e = inner1(e); e && e.kind === K.PropertyAccessExpression && e.name.kind === K.Identifier; e = inner1(e.expression)) names.unshift(idt(e.name));
      if (!e || (e.kind !== K.Identifier && e.kind !== K.ThisKeyword)) return null;
      return { root: e, names };
    }
    const inner1 = (e) => { while (e && (e.kind === K.ParenthesizedExpression || e.kind === K.NonNullExpression)) e = e.expression; return e; };

    function bands(X, N) {
      const { ck, sf, text, line } = X;
      if (!N.refs.length || text.length > 60000) return [];
      const S = skeleton(X);
      // --- Кімнің типі өзгеруі мүмкін ---
      const cand = new Map(), rootId = new Map();
      const loose = (t) => !!t && (!!(t.flags & (TF.Union | TF.Unknown | TF.Any | TF.TypeParameter | TF.Enum | TF.Boolean | TF.NonPrimitive)));
      const scopeOf = (d) => {   // атау көрінетін аймақ
        let r = d;
        while (r.kind === K.BindingElement || r.kind === K.ObjectBindingPattern || r.kind === K.ArrayBindingPattern) r = r.parent;
        if (r.kind === K.Parameter) { const f = r.parent; return f.body ? { a: start(f), b: f.end, from: start(r), fn: f } : null; }
        if (r.kind !== K.VariableDeclaration) return null;
        if (r.parent.kind === K.CatchClause) return { a: start(r), b: r.parent.end, from: start(r), fn: r.parent };
        const isVar = !(r.parent.flags & 7);
        let p = r.parent.parent;
        if (p.kind === K.ForOfStatement || p.kind === K.ForInStatement || p.kind === K.ForStatement) return { a: start(p), b: p.end, from: start(r), loop: p };
        for (p = p.parent; p; p = p.parent) if (p.kind === K.SourceFile || p.kind === K.ModuleBlock || (isVar ? FNS.has(p.kind) : p.kind === K.Block || p.kind === K.CaseBlock)) break;
        return { a: p.kind === K.SourceFile ? 0 : start(p), b: p.end, from: r.parent.parent.kind === K.VariableStatement ? r.parent.parent.end : r.end, top: p.kind === K.SourceFile, decl: start(r) };
      };
      function want(e, s, row, n) {
        const p = pathOf(e);
        if (!p) return;
        let r = s;
        if (p.names.length) { if (p.root.kind === K.ThisKeyword) r = "this"; else r = ck.getSymbolAtLocation(p.root); }
        if (!r) return;
        if (r !== "this" && !(r.flags & F.Variable)) return;
        if (!rootId.has(r)) rootId.set(r, rootId.size);
        const key = rootId.get(r) + "." + p.names.join(".");
        let c = cand.get(key);
        if (!c) {
          const d = r === "this" ? null : r.valueDeclaration;
          if (d && isLib(ts.getSourceFileOfNode(d).fileName)) return;
          if (d && ts.getSourceFileOfNode(d) !== sf) return;
          const sc = d ? scopeOf(d) : (() => { let f = p.root; while (f && !((f.kind === K.MethodDeclaration || f.kind === K.Constructor || f.kind === K.GetAccessor || f.kind === K.SetAccessor) && f.body)) f = f.parent; return f ? { a: start(f), b: f.end, from: start(f), fn: f } : null; })();
          if (!sc) return;
          c = { key, r, names: p.names, txt: [r === "this" ? "this" : nm(r), ...p.names].join("."), sc, occ: [], decl: d ? (p.names.length ? ck.getTypeOfSymbol(s) : ck.getTypeOfSymbol(r)) : ck.getTypeOfSymbol(s) };
          cand.set(key, c);
        }
        c.occ.push({ n, e: p.names.length ? e : n, row, t: null });
      }
      for (const x of N.refs) {
        if (!x.row || x.role === "def" || !x.s) continue;
        const P = x.n.parent;
        if (x.role === "prop" || (x.role === "write" && P.kind === K.PropertyAccessExpression && P.name === x.n)) { if (x.s.flags & (F.Property | F.Accessor)) want(P, x.s, x.row, x.n); } else if (x.s.flags & F.Variable && P.kind !== K.ShorthandPropertyAssignment) want(x.n, x.s, x.row, x.n);
      }
      let list = [...cand.values()].filter((c) => c.names.length ? c.occ.some((o) => o.row && o.row[3] !== c.occ[0].row[3]) || (loose(c.decl) && c.occ.length > 1) : loose(c.decl) || c.occ.some((o) => ck.getTypeAtLocation(o.n) !== c.decl));
      if (!list.length) return [];
      list = list.sort((a, b) => b.occ.length - a.occ.length).slice(0, 70);

      // --- Сұрақ қойылған көшірме ---
      const visible = (c, at) => at >= c.sc.from && at >= c.sc.a && (at < c.sc.b || c.sc.top);
      const ed = S.E.sort((a, b) => a.at - b.at || a.o - b.o || a.i - b.i), asks = [];
      let out = "", i = 0;
      const shift = [];   // [бастапқы орын, осы орыннан кейінгі ығысу]
      for (const e of ed) {
        if (e.at > i) { out += text.slice(i, e.at); i = e.at; }
        if (typeof e.s === "string") out += e.s; else {
          const p = e.s, vis = list.filter((c) => visible(c, p.at));
          p.ask = new Map();
          if (!p.c) out += ";";
          for (const c of vis) { p.ask.set(c, out.length); asks.push({ p, c, a: out.length, b: out.length + c.txt.length }); out += c.txt + (p.c ? "," : ";"); }
          if (p.c && !vis.length) out += "0,";
          const prev = !p.c && p.i > 0 && p.B.list[p.i - 1];
          if (prev && prev.kind === K.ExpressionStatement && prev.expression.kind === K.CallExpression) { p.live = out.length + 1; out += "{let $q:1|2=1;$q;}"; p.live = out.length - 4; }
        }
        shift.push([e.at, out.length - e.at]);
      }
      out += text.slice(i);
      const pr2 = program({ files: X.files.map((f) => (f.n === X.file ? { n: f.n, c: out } : f)), react: X.react }), sf2 = pr2.getSourceFile("/" + X.file), ck2 = pr2.getTypeChecker();
      const wantAt = new Map();   // басталатын орны -> [соңы, өрнек]
      asks.forEach((q) => wantAt.set(q.a, q));
      const lives = new Map(S.blocks.flatMap((B) => B.pts).filter((p) => p.live).map((p) => [p.live, p]));
      const moved = (at) => { let lo = 0, hi = shift.length; while (lo < hi) { const m = (lo + hi) >> 1; if (shift[m][0] <= at) lo = m + 1; else hi = m; } return at + (lo ? shift[lo - 1][1] : 0); };
      const olds = new Map();
      list.forEach((c) => c.occ.forEach((o) => { olds.set(moved(start(o.e)) + ":" + (o.e.end - start(o.e)), o); }));
      const reach = (n) => { for (; n; n = n.parent) if (n.kind >= K.FirstStatement && n.kind <= K.LastStatement) return !!(n.flowNode && !(n.flowNode.flags & 1)); return true; };
      (function walk(n) {
        const a = n.kind === K.Identifier || n.kind === K.PropertyAccessExpression ? start(n) : -1;
        if (a >= 0) {
          const q = wantAt.get(a);
          if (q && q.b === n.end) { q.n = n; q.ok = reach(n); return; }
          const l = lives.get(a);
          if (l && n.kind === K.Identifier && idt(n) === "$q") { l.dead = ck2.typeToString(ck2.getTypeAtLocation(n)) !== "1"; return; }
        }
        const o = (n.kind === K.Identifier || n.kind === K.PropertyAccessExpression) && olds.get(start(n) + ":" + (n.end - start(n)));
        if (o && !o.n2) o.n2 = n;
        ts.forEachChild(n, walk);
      })(sf2);
      for (const q of asks) { if (!q.n) { q.c.bad = 1; continue; } if (q.p.dead) q.ok = false; q.t = q.ok ? ck2.getTypeAtLocation(q.n) : null; (q.c.at || (q.c.at = new Map())).set(q.p, q); }
      const W2 = X.W2 = writer(ck2, sf2, X.types, (s) => { for (const d of (s && s.declarations) || []) { const f = ts.getSourceFileOfNode(d); if (isLib(f.fileName)) continue; if (f === sf2) { const o = back(start(d.name || d)); return o === null ? null : { f: X.file, a: o, b: o + ((d.name || d).end - start(d.name || d)), l: line(o) }; } return null; } return null; });
      function back(p) { for (let k = shift.length - 1; k >= 0; k--) { const a = p - shift[k][1]; if (a >= shift[k][0]) return a; } return p; }
      // Өзін-өзі тексеру: бастапқы атаулардың типі екі көшірмеде бірдей болуы керек
      for (const c of list) for (const o of c.occ) {
        if (!o.n2) { c.bad = 1; break; }
        const w = isWrite(o.e);
        o.w = w;
        o.t = ck2.getTypeAtLocation(o.n2);
        if (!w && ck2.typeToString(o.t) !== ck.typeToString(ck.getTypeAtLocation(o.e))) { c.bad = 1; break; }
      }
      const res = [];
      for (const c of list) if (!c.bad && c.at) for (const b of draw(X, S, c, ck2, W2, reach)) res.push(b);
      // state.status жолағы state жолағын қайталаса, біреуі ғана қалады
      const twin = (a, b) => a !== b && a.v.startsWith(b.v + ".") && a.l0 === b.l0 && a.l1 === b.l1 && a.st.every((r, i) => (!r && !b.st[i]) || (r && b.st[i] && r[2] === b.st[i][2] && r[0] === b.st[i][0] && r[1] === b.st[i][1]));
      return res.filter((a) => !res.some((b) => twin(a, b))).sort((a, b) => a.l0 - b.l0 || b.rank - a.rank);
    }

    const partsOf = (t) => (t.flags & TF.Union && !(t.flags & TF.Boolean && 0) ? t.types : [t]);
    /** Бір сілтеменің жолағын салады: әр функция үшін бөлек. */
    function draw(X, S, c, ck2, W2, reach) {
      const { text, line } = X, out = [];
      const zones = [];
      if (c.sc.top) {   // модуль деңгейіндегі айнымалы: ол тарылатын әр функция бөлек көрсетіледі
        const fnOf = (n) => { let r = null; for (let p = n; p; p = p.parent) if (FNS.has(p.kind) && p.body) r = p; return r; };
        const seen = new Set(c.occ.map((o) => fnOf(o.n)));
        for (const f of seen) zones.push(f ? { a: start(f), b: f.end, from: start(f), node: f } : { a: 0, b: text.length, from: c.sc.from, node: null, flat: 1 });
      } else zones.push({ a: c.sc.a, b: c.sc.b, from: c.sc.from, node: c.sc.fn || c.sc.loop || null, decl: c.sc.decl });
      for (const z of zones) { const b = band(z); if (b) out.push(b); }
      return out;

      function band(z) {
        const inZone = (p) => p >= z.a && p <= z.b, topFn = (B) => { let r = null; for (let x = B; x; x = x.up) if (x.con && x.con.kind === "fn") r = x; return r; };
        const Q = [...c.at.values()].filter((q) => inZone(q.p.at) && !(z.flat && topFn(q.p.B)));
        const occ = c.occ.filter((o) => inZone(start(o.e)) && !(z.flat && (() => { for (let p = o.n; p; p = p.parent) if (FNS.has(p.kind) && p.body) return true; return false; })()));
        if (!Q.length) return null;
        // --- жолдары: типтің бірге жүретін бөліктері ---
        const parts = new Map();
        const add = (t, i) => { for (const x of partsOf(t)) { if (x.flags & TF.Never) continue; let e = parts.get(x); if (!e) parts.set(x, e = { t: x, sig: new Set() }); e.sig.add(i); } };
        let k = 0;
        for (const q of Q) if (q.t) add(q.t, "p" + q.p.B.id + "_" + q.p.i);
        for (const o of occ) { k++; if (!o.w && reach(o.n2)) add(o.t, "o" + k); }
        const groups = new Map();
        for (const e of parts.values()) { const s = [...e.sig].sort().join(); const kind = e.t.flags & (TF.Null | TF.Undefined) ? "0" : e.t.flags & TF.Object ? "1" : "1"; const g = groups.get(s + kind) || groups.set(s + kind, []).get(s + kind); g.push(e.t); }
        let lanes = [...groups.values()];
        if (lanes.length > 1) { const low = (g) => (g.every((t) => t.flags & (TF.Null | TF.Undefined)) ? 1 : 0); lanes.sort((a, b) => low(a) - low(b)); }
        if (lanes.length > 12) return null;
        const bit = new Map();
        lanes.forEach((g, i) => g.forEach((t) => bit.set(t, 1 << i)));
        const mask = (t) => { let m = 0; for (const x of partsOf(t)) m |= bit.get(x) || 0; return m; };
        const full = (1 << lanes.length) - 1;
        const home = z.node && FNS.has(z.node.kind) ? z.node : (() => { for (let p = c.occ[0].n; p; p = p.parent) if (FNS.has(p.kind) && p.body && start(p) <= z.from && p.end >= z.b) return p; return null; })();
        // --- күйлер ---
        const st = (B, i) => { const p = B.pts[Math.min(i, B.pts.length - 1)], q = p && c.at.get(p); if (!q) return null; return q.ok && q.t ? { m: mask(q.t), t: q.t, nv: !!(q.t.flags & TF.Never) } : { m: 0, un: 1 }; };
        const kidsOf = new Map();
        for (const C of S.cons) { if (!C.up) continue; const l = kidsOf.get(C.up) || kidsOf.set(C.up, []).get(C.up); l.push(C); }
        const entry = (B) => { if (B.mute) return null; return st(B, 0); };
        const last = (B) => st(B, B.pts.length - 1);
        const breaks = (B, C) => {   // switch ішіндегі break: түр блоктан кейінге өтеді
          let m = 0;
          const go = (b) => { b.list.forEach((s, i) => { if (s.kind === K.BreakStatement && !s.label) { const x = st(b, i); if (x) m |= x.m; } }); for (const q of kidsOf.get(b) || []) if (q.kind === "if" || q.kind === "block" || q.kind === "try") q.br.forEach(go); };
          if (C.kind === "switch") go(B);
          return m;
        };
        const flows = (B, C) => { const e = last(B); return (e && !B.ex ? e.m : e ? e.m : 0) | breaks(B, C); };
        const span = (C) => ({ pre: st(C.up, C.i), post: st(C.up, C.i + 1) });
        /** Орынның күйі: осында (m), айналып өтіп жатыр (by), жету мүмкін емес (un), мән қалмады (nv). */
        function state(pos) {
          let B = S.top, i = 0, by = 0, gap = false;
          for (;;) {
            i = 0;
            for (let j = 1; j < B.pts.length; j++) if (B.list[j - 1] && B.list[j - 1].end <= pos && !(B.fold)) i = j; else if (B.fold && B.pts[j].at <= pos) i = j;
            let next = null;
            for (const C of kidsOf.get(B) || []) {
              if (pos < C.a || pos >= C.b) continue;
              let k = C.br.findIndex((b) => pos >= b.a && (b.one || b.kind === "lam" ? pos < b.b : pos <= b.b || (b.ex && /^[ \t]*(?:\/\/.*)?$/.test(text.slice(b.b, pos)))));
              const between = k < 0;
              if (between) { k = C.br.findIndex((b) => pos < b.a); if (k < 0) k = C.br.length; }
              if (between && (k === 0 && C.kind !== "switch" || C.kind === "fn" || C.kind === "loop" || (k === 0 && pos < start(C.node.caseBlock) + 1))) continue;
              if (C.kind !== "fn") {
                const from = between ? k : k + 1;
                for (let j = 0; j < C.br.length; j++) { const e = j >= from ? entry(C.br[j]) : j < k ? { m: flows(C.br[j], C) } : null; if (e) by |= e.m; }
                if (C.skip) { const e = entry(C.skip); if (e) by |= e.m; }
                if (C.kind === "loop" || C.kind === "and" || C.kind === "or" || C.kind === "nn") { const e = span(C); by |= C.kind === "loop" ? (e.post ? e.post.m : 0) : e.pre ? e.pre.m : 0; }
              } else if (C.node !== home) { const e = st(C.up, C.i); if (e) by |= e.m; }   // сыртқы код ішкі функцияны айналып өтеді
              if (between) { gap = true; break; }
              next = C.br[k];
              break;
            }
            if (gap || !next || next.mute) break;
            B = next;
          }
          const x = gap ? { m: 0 } : st(B, i) || { m: 0, un: 1 };
          return { ...x, by: by & ~x.m, gap, B, i };
        }
        // --- жол шектері ---
        const l0 = z.node && !z.decl && !z.flat ? line(z.from) : line(z.decl !== undefined ? z.decl : z.from), l1 = Math.min(line(z.b), z.flat ? line(text.replace(/\s+$/, "").length) : 1e9);
        const lineEnd = (l) => { let p = ends[l - 1]; return p === undefined ? text.length : p; };
        const ends = []; for (let p = text.indexOf("\n"); p >= 0; p = text.indexOf("\n", p + 1)) ends.push(p);
        const rows = [], T0 = (t) => (t ? W2.T(t) : -1);
        let first = null;
        for (let l = l0; l <= l1; l++) {
          const pos = lineEnd(l);
          let s;
          if (pos < z.from || (z.node && FNS.has(z.node.kind) && z.node.body.kind === K.Block && pos < start(z.node.body) + 1)) s = null; else s = l === l1 && pos >= z.b ? { m: 0, by: 0, end: 1 } : state(pos);
          if (s && !first && s.m) first = s;
          rows.push(s ? [s.m, s.by, (s.un ? 1 : 0) | (s.nv ? 2 : 0) | (s.gap ? 4 : 0) | (s.end ? 8 : 0), s.t ? T0(s.t) : -1] : null);
        }
        const o2 = occ.map((o) => { const m = o.w ? 0 : mask(o.t), s = state(start(o.e)); return { a: start(o.e), b: o.e.end, m, t: T0(o.t), w: o.w ? 1 : 0, s }; });
        // --- жолдың ішінде ғана тірі болған бөліктер: case "new": …; break; ---
        const touch = (at, m) => { const r = rows[line(at) - l0]; if (r) r[4] |= m; };
        rows.forEach((r) => { if (r) r[4] = 0; });
        for (const q of Q) if (q.t && !(q.t.flags & TF.Never)) touch(q.p.at, mask(q.t));
        // --- өзгеріс бар ма ---
        const full0 = first ? first.m : 0, uses = o2.filter((o) => !o.w);
        for (const o of o2) touch(o.a, o.m);
        const varied = rows.some((r) => r && !(r[2] & 13) && r[0] !== full0) || uses.some((o) => o.m !== full0) || rows.some((r) => r && r[2] & 2);
        if (!varied || !first) return null;
        const ev = events(z, home, st, entry, last, flows, span, kidsOf, mask, o2, rows, l0, l1, T0);
        const D = c.decl, all = lanes.map((g) => laneOf(g)), whole = lanes.map((g) => (g.length > 1 ? ck2.getUnionType(g) : g[0]));
        all.forEach((e, i) => {   // string бөлігі unknown-нан бөлініп шыққан: суретте сол арнадан тарайды
          if (first.m >> i & 1) return;
          const sub = (a, b) => a !== b && !!(b.flags & TF.Any || (ck2.isTypeAssignableTo(a, b) && !ck2.isTypeAssignableTo(b, a)));
          const up = whole.map((t, j) => j).filter((j) => j !== i && sub(whole[i], whole[j]));
          const p = up.find((j) => !up.some((q) => q !== j && sub(whole[q], whole[j]))) ?? up[0];
          if (p !== undefined) e.up = p;
        });
        const deep = new Set([...rows.filter(Boolean).map((r) => r[0]), ...uses.map((o) => o.m)]).size;
        const bool = lanes.every((g) => g.every((t) => t.flags & (TF.BooleanLiteral | TF.Boolean)));
        const fname = home ? fnName(home) : "";
        return {
          v: c.txt, sym: c.names.length || c.r === "this" ? -1 : X.sym(c.r), l0, l1, a: z.decl !== undefined ? z.decl : z.from, fn: fname, lanes: all, full: full0, st: rows, ev,
          occ: o2.map((o) => [o.a, o.b, o.m, o.t, o.w]), t: W2.T(first.t), low: bool ? 1 : 0, rank: deep * 2 + ev.length + (D.flags & (TF.Unknown | TF.Any) ? 3 : 0) + (c.names.length ? -2 : 0) - (bool ? 40 : 0),
        };
      }
      function laneOf(g) {
        const all = g.length > 1 ? ck2.getUnionType(g) : g[0], e = { t: W2.T(all), n: g.length };
        const label = g.every((t) => t.flags & TF.Object && !t.aliasSymbol && /^__(?:type|object)$/.test(raw((t.symbol || {}).escapedName))) ? tagOf(g) : "";
        if (label) e.tag = label;
        return e;
      }
      function tagOf(g) {   // атсыз объектілерді айырып тұрған өріс: kind: "circle"
        const one = (t) => { for (const p of ck2.getPropertiesOfType(t)) { const x = ck2.getTypeOfSymbol(p); if (x.flags & (TF.StringLiteral | TF.NumberLiteral | TF.BooleanLiteral)) return `${nm(p)}: ${ck2.typeToString(x)}`; } return ""; };
        const l = g.map(one);
        return l.every(Boolean) ? l.join(" | ") : "";
      }
      // ---------- Оқиғалар: жолақ қай жерде, неге өзгерді ----------
      function events(z, home, st, entry, last, flows, span, kidsOf, mask, occ, rows, l0, l1, T0) {
        const mine = (n) => { for (let p = n.parent; p; p = p.parent) if (FNS.has(p.kind)) return p === home; return !home; };
        const ev = [], push = (k, a, b, x) => { ev.push({ k, l: line(a), a, b, ...x }); };
        const tx = (n) => text.slice(start(n), n.end);
        const atoms = (e, neg) => atomsOf(e, neg, c, X);
        const inZone = (p) => p >= z.a && p <= z.b;
        const s0 = (() => { for (const q of [...c.at.values()].sort((a, b) => a.p.at - b.p.at)) if (inZone(q.p.at) && q.ok && q.t && !(z.flat && q.p.B !== S.top)) return q; return null; })();
        if (!s0) return ev;
        const from = z.decl !== undefined ? z.decl : z.from, root = c.txt.split(".")[0];
        push("start", from, from + (text.startsWith(root, from) ? root.length : 0), { m: mask(s0.t), t: T0(s0.t) });
        const walk = (B) => {
          const inside = kidsOf.get(B) || [], at = (i) => inside.filter((C) => C.i === i);
          const n = Math.max(1, B.list.length);
          for (let i = 0; i < n; i++) {
            const s = B.list[i], pre = st(B, i), post = st(B, i + 1);
            const Cs = at(i);
            let split = false;
            for (const C of Cs) if (con(C, pre, post)) split = true;
            if (!s || !inZone(start(s)) || !pre || pre.un) continue;
            const k = s.kind;
            if (k === K.ReturnStatement || k === K.ThrowStatement || k === K.BreakStatement || k === K.ContinueStatement) {
              inline(s, pre);
              const how = { [K.ReturnStatement]: "return", [K.ThrowStatement]: "throw", [K.BreakStatement]: "break", [K.ContinueStatement]: "continue" }[k];
              if (pre.m && mine(s)) push("exit", start(s), start(s) + how.length, { m: pre.m, how, t: pre.t ? T0(pre.t) : -1, in: depth(B) });
              continue;
            }
            if (!Cs.some((C) => C.kind !== "fn")) inline(s, pre);
            if (split || !post) continue;
            if (post.un) { if (k === K.ExpressionStatement && s.expression.kind === K.CallExpression && mine(s)) push("exit", start(s), s.end, { m: pre.m, how: "call", fn: tx(s.expression.expression), t: pre.t ? T0(pre.t) : -1, in: depth(B) }); continue; }
            if (post.m !== pre.m || post.nv !== pre.nv) {
              const e = assignIn(s);
              push(e ? "set" : "check", start(e || s), (e || s).end, { m: post.m, was: pre.m, t: T0(post.t), ...(e ? { x: tx(e.right || e.initializer || e) } : { fn: k === K.ExpressionStatement && s.expression.kind === K.CallExpression ? tx(s.expression.expression) : "" }) });
            }
          }
        };
        const depth = (B) => { let d = 0; for (let x = B; x && x.con; x = x.up) if (x.con.kind !== "fn") d++; return d; };
        const assignIn = (s) => { let r = null; const go = (n) => { if (FNS.has(n.kind)) return; if (n.kind === K.BinaryExpression && n.operatorToken.kind >= K.FirstAssignment && n.operatorToken.kind <= K.LastAssignment) { const p = pathOf(n.left); if (p && [idt(p.root) || "this", ...p.names].join(".") === c.txt || c.txt.startsWith(tx(n.left) + ".")) r = n; } ts.forEachChild(n, go); }; go(s); return r; };
        function con(C, pre, post) {
          if (!inZone(C.a) && !C.br.some((b) => inZone(b.a))) return false;
          if (C.kind === "fn" && pre && !pre.un) { const e = entry(C.br[0]); if (e && !e.un && e.m !== pre.m) push("reset", C.a, C.a + (text.startsWith("function", C.a) ? 8 : 1), { m: e.m, was: pre.m, t: T0(e.t), fn: fnName(C.node) }); }   // ішкі функция кейін шақырылады: тарылу оған өтпейді
          if (C.kind === "fn" || C.kind === "block") { C.br.forEach((b) => { if (b.kind === "lam") { const s = entry(b); if (s && !s.un) inline(b.node, s, b); (kidsOf.get(b) || []).forEach((q) => con(q, s, s)); } else walk(b); }); return false; }
          const node = C.node, base = pre && !pre.un ? pre.m : 0;
          const ent = C.br.map(entry), sk = C.skip ? entry(C.skip) : null;
          const cond = node.expression && C.kind !== "loop" || C.kind === "loop" && (node.kind === K.WhileStatement || node.kind === K.DoStatement) ? node.expression : node.condition || node.left;
          if (cond && pre && !pre.un && C.kind !== "try") inline(cond, pre);
          const moved = !!pre && !pre.un && ([...ent, sk].some((e) => e && !e.un && (e.m !== base || e.nv)));
          C.br.forEach((b, j) => {
            const e = ent[j];
            if (moved && e && !e.un && !(C.kind === "loop" && e.m === base)) {
              const x = { m: e.m, t: T0(e.t), nv: e.nv ? 1 : 0, c: C.kind, j, n: C.br.length, was: base };
              x.by = [...ent.slice(j + 1), sk].reduce((m, q) => m | (q && !q.un ? q.m : 0), 0) & ~e.m;
              if (C.kind === "and" || C.kind === "or" || C.kind === "nn") x.by = base & ~e.m;
              if (C.kind === "loop") x.by = (post && !post.un ? post.m : 0) & ~e.m;
              let a = C.a, z2 = C.a;
              if (C.kind === "switch") { const cl = b.node; a = start(cl); z2 = b.fold ? b.a : b.a; x.x = cl.expression ? tx(cl.expression) : ""; x.at = swAtoms(node, cl); x.sw = tx(node.expression); } else if (cond) {
                a = start(cond); z2 = cond.end; x.x = tx(cond);
                x.neg = b.kind === "else" || C.kind === "or" || C.kind === "nn" ? 1 : 0;
                x.at = C.kind === "nn" ? [{ k: "nn", a: start(cond), b: cond.end }] : atoms(cond, !!x.neg);
                if (b.kind === "else" && C.kind === "if") { a = elseAt(node); z2 = a + 4; } else if (b.kind === "else") { a = start(node.whenFalse); z2 = a + 1; }
              }
              push(e.nv ? "never" : "in", a, z2, x);
            }
            if (b.ex) { if (e && !e.un) inline(b.node, e, b); (kidsOf.get(b) || []).forEach((q) => con(q, e, e)); } else walk(b);
          });
          if (!moved) { if (post && pre && !pre.un && !post.un && post.m !== pre.m) { push("join", Math.max(C.a, C.b - 1), C.b, { m: post.m, was: pre.m, t: T0(post.t), c: C.kind }); return true; } return !!post && !!pre && post.m === pre.m; }
          if (C.kind === "if" || C.kind === "switch" || C.kind === "loop" || C.kind === "try") {
            if (post && !post.un) {
              if (post.nv) push("never", Math.max(C.a, C.b - 1), C.b, { m: 0, nv: 1, c: C.kind, j: -1, was: base, end: 1, x: C.kind === "switch" ? tx(node.expression) : "" });
              else push("join", Math.max(C.a, C.b - 1), C.b, { m: post.m, was: base, t: T0(post.t), c: C.kind, gone: base & ~post.m, late: post.m & ~base, one: C.br.filter((b) => flows(b, C)).length });
            }
          }
          return true;
        }
        const elseAt = (n) => { let p = n.thenStatement.end; while (p < n.elseStatement.pos && !text.startsWith("else", p)) p += text.startsWith("//", p) ? Math.max(1, text.indexOf("\n", p) - p) : 1; return p; };
        const swAtoms = (sw, cl) => {
          if (!cl.expression) return [{ k: "rest" }];
          const e = bare(sw.expression), v = tx(cl.expression);
          if (e.kind === K.TrueKeyword) return atoms(cl.expression, false);
          if (e.kind === K.TypeOfExpression) return [{ k: "typeof", v, a: start(cl.expression), b: cl.expression.end }];
          const p = pathOf(e), full = p ? [p.root.kind === K.ThisKeyword ? "this" : idt(p.root), ...p.names].join(".") : tx(e);
          return [full === c.txt ? { k: "eq", v, a: start(cl.expression), b: cl.expression.end } : { k: "tag", p: full.slice(c.txt.length + 1) || full, v, a: start(cl.expression), b: cl.expression.end }];
        };
        /** Бір сөйлемнің ішінде тарылу: `x ? x.length : 0`, `x && x.trim()`. */
        const done = new Set();
        function inline(node, pre, B) {
          for (const o of occ) {
            if (o.w || done.has(o.a) || o.a < start(node) || o.b > node.end || o.m === pre.m || !o.m) continue;
            const r = why(o, node);
            if (!r) continue;
            done.add(o.a);
            push("inline", o.a, o.b, { m: o.m, was: pre.m, t: o.t, ...r });
          }
        }
        function why(o, stop) {
          const node = nodeAt(X.sf, o.a);
          for (let n = node, p = n.parent; p && n !== stop; n = p, p = p.parent) {
            if (FNS.has(p.kind) && p !== stop) return null;
            if (p.kind === K.ConditionalExpression && n !== p.condition) { const at = atoms(p.condition, n === p.whenFalse); if (at.length) return { c: "cond", neg: n === p.whenFalse ? 1 : 0, x: tx(p.condition), at, ca: start(p.condition), cb: p.condition.end }; }
            if (p.kind === K.BinaryExpression && n === p.right) {
              const op = { [K.AmpersandAmpersandToken]: "and", [K.BarBarToken]: "or", [K.QuestionQuestionToken]: "nn" }[p.operatorToken.kind], at = op ? atoms(p.left, op === "or") : [];
              if (op && at.length) return { c: op, neg: op === "or" ? 1 : 0, x: tx(p.left), at, ca: start(p.left), cb: p.left.end };
            }
          }
          return null;
        }
        const top = [...S.blocks].filter((B) => (B.con ? inZone(B.con.a) || inZone(B.a) : z.flat || z.a === 0) && c.at && B.pts.some((p) => c.at.has(p) && inZone(p.at)));
        const heads = top.filter((B) => !top.some((x) => x !== B && isUp(x, B)));
        for (const B of heads) {
          if (z.flat && B.con) continue;
          const lam = B.kind === "lam";
          if (lam) { const e = entry(B); if (e) { inline(B.node, e, B); (kidsOf.get(B) || []).forEach((q) => con(q, e, e)); } } else if (B.con && B.con.kind === "loop" && z.node === B.con.node) walk(B); else walk(B);
        }
        function isUp(x, B) { for (let p = B.up; p; p = p.up) if (p === x) return true; return false; }
        const seen = new Set();
        return ev.filter((e) => { const k = e.k + e.a + "_" + (e.j ?? "") + e.m; if (seen.has(k)) return false; seen.add(k); return true; }).sort((a, b) => a.a - b.a || (a.k === "start" ? -1 : b.k === "start" ? 1 : 0));
      }
    }
    function nodeAt(sf, pos) { let n = sf; for (;;) { let q = null; ts.forEachChild(n, (c) => { if (!q && c.pos <= pos && pos < c.end) q = c; }); if (!q) return n; n = q; } }
    function fnName(f) {
      if (f.name) return idt(f.name) || "";
      if (f.kind === K.Constructor) return "constructor";
      const p = f.parent;
      if (p && (p.kind === K.VariableDeclaration || p.kind === K.PropertyAssignment || p.kind === K.PropertyDeclaration) && p.name) return idt(p.name) || "";
      return "";
    }
    /** Шарттың осы айнымалыға қатысты бөліктері. */
    function atomsOf(e, neg, c, X) {
      const out = [], { text, ck } = X, tx = (n) => text.slice(start(n), n.end);
      const key = (n) => { const p = pathOf(n); return p ? [p.root.kind === K.ThisKeyword ? "this" : idt(p.root), ...p.names].join(".") : ""; };
      const has = (n) => { let r = false; (function go(x) { if (r) return; const k = x.kind === K.Identifier || x.kind === K.PropertyAccessExpression || x.kind === K.ThisKeyword ? key(x) : ""; if (k && (k === c.txt || k.startsWith(c.txt + "."))) { r = true; return; } ts.forEachChild(x, go); })(n); return r; };
      (function go(n, neg) {
        n = bare(n);
        const at = { a: start(n), b: n.end, ...(neg ? { neg: 1 } : {}) };
        if (n.kind === K.PrefixUnaryExpression && n.operator === K.ExclamationToken) return go(n.operand, !neg);
        if (n.kind === K.BinaryExpression) {
          const op = n.operatorToken.kind;
          if (op === K.AmpersandAmpersandToken || op === K.BarBarToken) { go(n.left, neg); go(n.right, neg); return; }
          if (op === K.CommaToken) return go(n.right, neg);
          if ([K.EqualsEqualsEqualsToken, K.EqualsEqualsToken, K.ExclamationEqualsEqualsToken, K.ExclamationEqualsToken].includes(op)) {
            const not = op === K.ExclamationEqualsEqualsToken || op === K.ExclamationEqualsToken, L = bare(n.left), R = bare(n.right);
            const no = neg !== not ? { neg: 1 } : { neg: 0 }, soft = op === K.EqualsEqualsToken || op === K.ExclamationEqualsToken ? { soft: 1 } : {};
            for (const [x, y] of [[L, R], [R, L]]) {
              if (x.kind === K.TypeOfExpression && has(x.expression)) { const p = key(x.expression); out.push({ ...at, ...no, k: "typeof", v: tx(y), ...(p !== c.txt ? { p: p.slice(c.txt.length + 1) } : {}) }); return; }
              const p = key(x);
              if (p === c.txt) { out.push({ ...at, ...no, ...soft, k: "eq", v: tx(y) }); return; }
              if (p && p.startsWith(c.txt + ".")) { out.push({ ...at, ...no, ...soft, k: "tag", p: p.slice(c.txt.length + 1), v: tx(y) }); return; }
            }
            if (has(n)) out.push({ ...at, k: "other" });
            return;
          }
          if (op === K.InKeyword && has(n.right)) { out.push({ ...at, k: "in", v: tx(n.left) }); return; }
          if (op === K.InstanceOfKeyword && has(n.left)) { out.push({ ...at, k: "inst", v: tx(n.right) }); return; }
          if (has(n)) out.push({ ...at, k: "other" });
          return;
        }
        if (n.kind === K.CallExpression) {
          const g = ck.getResolvedSignature(n), pr = g && ck.getTypePredicateOfSignature(g);
          if (pr && pr.type && n.arguments.some(has)) { out.push({ ...at, k: "guard", fn: tx(n.expression), v: ck.typeToString(pr.type) }); return; }
          if (has(n)) out.push({ ...at, k: "other" });
          return;
        }
        const p = key(n);
        if (p === c.txt) out.push({ ...at, k: "truth" }); else if (p && p.startsWith(c.txt + ".")) out.push({ ...at, k: "truth", p: p.slice(c.txt.length + 1) }); else if (has(n)) out.push({ ...at, k: "other" });
      })(e, !!neg);
      return out;
    }

    // ---------- 3. Жалпы функция шақырулары ----------
    function calls(X) {
      const { ck, sf, text, W } = X, out = [];
      const tx = (n) => text.slice(start(n), n.end);
      (function walk(n) {
        ts.forEachChild(n, walk);
        if (![K.CallExpression, K.NewExpression, K.JsxOpeningElement, K.JsxSelfClosingElement, K.TaggedTemplateExpression].includes(n.kind) || out.length > 120) return;
        try { one(n); } catch (e) { /* толық жазылмаған шақыру */ }
      })(sf);
      return out.sort((a, b) => a.a - b.a);
      function one(n) {
        const g = ck.getResolvedSignature(n), G = g && g.target;
        const jsx = n.kind === K.JsxOpeningElement || n.kind === K.JsxSelfClosingElement, callee = jsx ? n.tagName : n.expression || n.tag;
        if (jsx && callee.kind === K.Identifier && /^[a-z]/.test(idt(callee))) return;
        if (!G || !G.typeParameters || !G.typeParameters.length || !g.mapper) return;
        const tps = G.typeParameters, got = ck.getTypeArgumentsForResolvedSignature(g);
        const args = jsx ? [] : [...(n.arguments || [])], list = [];
        const find = (pt, at, path, hit, d = 0) => {   // параметр типінің ішінен T-ны табады: at - дәл сол жердегі нақты тип
          if (!pt || !at || d > 6) return;
          const i = tps.indexOf(pt);
          if (i >= 0) { hit(i, at, path); return; }
          if (pt.flags & (TF.Index | TF.IndexedAccess | TF.Conditional)) return;
          if (pt.flags & TF.Union) { const rest = at.flags & TF.Union ? at.types : [at], own = pt.types.filter((x) => tps.includes(x)), other = pt.types.filter((x) => !tps.includes(x)); for (const x of other) if (x.flags & TF.Object) rest.forEach((y) => { if (y.flags & TF.Object) find(x, y, path, hit, d + 1); }); if (own.length) { const left = rest.filter((y) => !other.some((x) => !(x.flags & TF.Object && mentions(x)) && ck.isTypeAssignableTo(y, x)) && !(ck.getSignaturesOfType(y, 0).length && other.some((x) => ck.getSignaturesOfType(x, 0).length))); if (left.length) hit(tps.indexOf(own[0]), left.length === rest.length ? at : ck.getUnionType(left), path); } return; }
          if (!(pt.flags & TF.Object) || !(at.flags & TF.Object)) return;
          if (ck.isArrayType(pt) || ck.isTupleType(pt)) {
            const a = ck.getTypeArguments(pt), b = ck.isArrayType(at) || ck.isTupleType(at) ? ck.getTypeArguments(at) : [];
            if (!b.length) return;
            if (ck.isArrayType(pt)) find(a[0], b.length === 1 ? b[0] : ck.getUnionType([...b]), [...path, "el"], hit, d + 1); else a.forEach((x, k) => find(x, b[k], [...path, "#" + (k + 1)], hit, d + 1));
            return;
          }
          const ta = pt.target && pt.target.typeParameters ? ck.getTypeArguments(pt) : null;
          if (ta && at.target === pt.target) { const tb = ck.getTypeArguments(at); ta.slice(0, pt.target.typeParameters.length).forEach((x, k) => find(x, tb[k], [...path, nm(pt.symbol) + "<" + nm(pt.target.typeParameters[k].symbol)], hit, d + 1)); return; }
          const sa = ck.getSignaturesOfType(pt, 0), sb = ck.getSignaturesOfType(at, 0);
          if (sa.length && sb.length) {
            const ga = ck.getTypePredicateOfSignature(sa[0]), gb = ck.getTypePredicateOfSignature(sb[0]);
            if (ga && ga.type && gb && gb.type) find(ga.type, gb.type, [...path, "is"], hit, d + 1); else find(ck.getReturnTypeOfSignature(sa[0]), ck.getReturnTypeOfSignature(sb[0]), [...path, "ret"], hit, d + 1);
            sa[0].parameters.forEach((p, k) => { const q = sb[0].parameters[k], pd = p.valueDeclaration, r = pd && pd.dotDotDotToken ? tps.indexOf(ck.getTypeOfSymbol(p)) : -1; if (r >= 0) { if (q) hit(r, got[r], [...path, "pars"]); return; } if (q && q.valueDeclaration && q.valueDeclaration.type) find(ck.getTypeOfSymbol(p), ck.getTypeOfSymbol(q), [...path, "par" + (k + 1)], hit, d + 1); });
            return;
          }
          if (ta && X.libSym(pt.symbol)) { const el = ck.getTypeArguments(at); if (/^(Iterable|ArrayLike|PromiseLike|ReadonlyArray|Array)$/.test(nm(pt.symbol)) && el.length) find(ta[0], el[0], [...path, nm(pt.symbol) === "PromiseLike" ? "Promise<T" : "el"], hit, d + 1); return; }
          if (pt.objectFlags & 32) { const src = pt.declaration && pt.constraintType; const cons = src || (ck.getApparentType(pt), pt.constraintType); if (cons && cons.flags & TF.Index) find(cons.type, at, [...path, "map"], hit, d + 1); return; }
          const ia = ck.getIndexInfosOfType(pt);
          if (ia.length) { const ib = ck.getIndexInfosOfType(at), l = ib.length ? [ib[0].type] : ck.getPropertiesOfType(at).map((p) => ck.getTypeOfSymbol(p)); if (l.length) find(ia[0].type, l.length > 1 ? ck.getUnionType(l) : l[0], [...path, "map"], hit, d + 1); }
          for (const p of ck.getPropertiesOfType(pt)) { const q = ck.getPropertyOfType(at, p.escapedName); if (q) find(ck.getTypeOfSymbol(p), ck.getTypeOfSymbol(q), [...path, "." + nm(p)], hit, d + 1); }
        };
        const mentions = (t, d = 0) => { let r = false; find(t, t, [], () => { r = true; }, d); return r || deepHas(t); };
        const deepHas = (t) => { const s = ck.typeToString(t, sf, 1); return tps.some((x) => new RegExp("(^|[^\\w$.])" + ck.typeToString(x).replace(/\$/g, "\\$") + "(?![\\w$])").test(s)); };
        const ps = G.parameters.map((p, i) => { const d = p.valueDeclaration, t = ck.getTypeOfSymbol(p), rest = !!(d && d.dotDotDotToken); return { n: d && d.name && d.name.kind !== K.Identifier ? "{…}" : nm(p), s: W.str(t), has: deepHas(t) ? 1 : 0, rest, o: !!(d && (d.questionToken || d.initializer)), t, i }; });
        const src = tps.map(() => []);
        const act = [];
        const use = (arg, p, k) => {
          const el = p.rest ? ck.getTypeArguments(p.t)[0] || p.t : p.t, at = ck.getTypeAtLocation(arg);
          act.push({ a: start(arg), b: arg.end, p: p.i, t: W.T(at) });
          find(el, at, [], (i, t, path) => src[i].push({ j: act.length - 1, path, raw: t }));
        };
        if (jsx) {
          const props = ps[0] && ps[0].t;
          for (const at of n.attributes.properties) {
            if (at.kind !== K.JsxAttribute) continue;
            const q = props && ck.getPropertyOfType(props, at.name.escapedText), e = at.initializer && (at.initializer.kind === K.JsxExpression ? at.initializer.expression : at.initializer);
            if (!q || !e) continue;
            const t = ck.getTypeAtLocation(e), pt = ck.getTypeOfSymbol(q);
            act.push({ a: start(at), b: at.end, p: -1, n: idt(at.name), s: W.str(pt), has: deepHas(pt) ? 1 : 0, t: W.T(t) });
            find(pt, t, [], (i, x, path) => src[i].push({ j: act.length - 1, path, raw: x }));
          }
        } else args.forEach((a, i) => { const p = ps[Math.min(i, ps.length - 1)]; if (p && (i < ps.length || p.rest) && a.kind !== K.SpreadElement) use(a, p, i); });
        if (G.thisParameter && callee.kind === K.PropertyAccessExpression) find(ck.getTypeOfSymbol(G.thisParameter), ck.getTypeAtLocation(callee.expression), [], (i, t, path) => src[i].push({ j: -1, path, raw: t }));   // flat(this: A)
        const ta = n.typeArguments ? [...n.typeArguments] : null, ctx = !ta && !jsx && !(n.parent.kind === K.VariableDeclaration && !n.parent.type) ? ck.getContextualType(n) : null;
        const wide = (raw, t) => (ck.isTypeAssignableTo(raw, t) && !(t.flags & TF.Union && !(raw.flags & TF.Union)) ? t : isLit(t) ? raw : ck.getWidenedType(ck.getWidenedLiteralType(raw)));   // аргументтің T-ға қосқан үлесі
        const isLit = (t) => (t.flags & TF.Union ? t.types : [t]).some((q) => q.flags & (TF.StringLiteral | TF.NumberLiteral));
        const tp = tps.map((x, i) => {
          const d = ((x.symbol || {}).declarations || [])[0] || {}, t = got[i], e = { n: ck.typeToString(x), t: W.T(t), c: d.constraint ? ts.getSourceFileOfNode(d).text.slice(start(d.constraint), d.constraint.end) : "", d: d.default ? ts.getSourceFileOfNode(d).text.slice(start(d.default), d.default.end) : "" };
          if (d.constraint) e.ct = W.T(ck.getBaseConstraintOfType(x));
          const ok = src[i].filter((s) => ck.isTypeAssignableTo(s.raw, t) || t === s.raw);
          if (ta && ta[i]) Object.assign(e, { by: "own", a: start(ta[i]), b: ta[i].end }); else if (ok.length && !(t.flags & TF.Unknown && !ok.some((s) => s.raw.flags & TF.Unknown))) { e.by = "arg"; e.from = src[i].map((s) => ({ j: s.j, path: s.path, t: W.T(wide(s.raw, t)), ...(ok.includes(s) ? {} : { bad: 1 }) })); } else if (ctx && !(t.flags & TF.Unknown)) Object.assign(e, { by: "ctx", ctx: W.str(ctx) }); else if (d.default && ck.typeToString(t) === ck.typeToString(ck.getDefaultFromTypeParameter(x) || t)) e.by = "def"; else if (t.flags & TF.Unknown) e.by = "none"; else e.by = d.constraint ? "con" : "none";
          if (e.by !== "own" && src[i].length && !e.from) e.from = src[i].map((s) => ({ j: s.j, path: s.path, t: W.T(wide(s.raw, t)), bad: 1 }));
          return e;
        });
        const nameN = callee.kind === K.PropertyAccessExpression ? callee.name : callee, sy = ck.getSymbolAtLocation(nameN), real = sy && sy.flags & F.Alias ? ck.getAliasedSymbol(sy) : sy, d = real && X.spot(real);
        const c = { a: start(n), b: n.end, na: start(nameN), nb: nameN.end, l: X.line(start(nameN)), n: tx(nameN), k: jsx ? "jsx" : n.kind === K.NewExpression ? "new" : "call", own: d ? 1 : 0, d, tp, ps: ps.map(({ n, s, has, rest, o }) => ({ n, s, ...(has ? { has } : {}), ...(rest ? { r: 1 } : {}), ...(o ? { o: 1 } : {}) })), args: act, r0: W.str(ck.getReturnTypeOfSignature(G)), r1: W.T(ck.getReturnTypeOfSignature(g)), ps1: g.parameters.map((p) => W.str(ck.getTypeOfSymbol(p))), rh: deepHas(ck.getReturnTypeOfSignature(G)) ? 1 : 0 };
        if (callee.kind === K.PropertyAccessExpression) {   // names.map(…): T массивтің өзінен белгілі
          const rt = ck.getTypeAtLocation(callee.expression), at = ck.getApparentType(ck.getNonNullableType(rt));
          if (at.target && at.target.typeParameters) { const a = ck.getTypeArguments(at); c.recv = { a: start(callee.expression), b: callee.expression.end, t: W.T(rt), ps: at.target.typeParameters.map((p, i) => ({ n: ck.typeToString(p), t: W.T(a[i]) })) }; }
        }
        out.push(c);
      }
    }

    // ---------- 4. Қателер және «неге сыймайды» ----------
    function errors(X, pr) {
      const { ck, sf, text, W } = X, out = [];
      function nodeOf(a, b) { let n = nodeAt(sf, a), best = n; for (let p = n; p && start(p) >= a && p.end <= b; p = p.parent) best = p; for (let p = n; p && start(p) === a; p = p.parent) if (p.end === b) best = p; return best; }
      function explain(code, a, b, d) {
        const n = nodeOf(a, b);
        if (code === 2339 || code === 2551 || code === 2550) return member(n);
        if (code === 18046 || code === 2571) { const e = n.kind === K.PropertyAccessExpression ? n : n; return { un: W.T(ck.getTypeAtLocation(e)), x: text.slice(start(e), e.end) }; }
        if ([18047, 18048, 18049, 2531, 2532, 2533, 2721, 2722, 2723].includes(code)) { const e = inner1(n); return { nul: W.T(ck.getTypeAtLocation(e)), x: text.slice(start(e), e.end) }; }
        if (code === 2367) { const p = up(n, K.BinaryExpression); return p ? { cmp: [W.T(ck.getTypeAtLocation(p.left)), W.T(ck.getTypeAtLocation(p.right))], x: text.slice(start(p), p.end) } : null; }
        if (code === 2344) { const s = ck.getTypeAtLocation(n), c = ck.getTypeArgumentConstraint(n); return c ? { fit: tree(s, c, null, { p: text.slice(start(n), n.end), k: "targ" }) } : null; }
        if (![2322, 2345, 2353, 2739, 2740, 2741, 2559, 2769, 2820, 2561, 2375, 2379, 2420, 2416, 2415, 1360, 2352, 2684, 2413, 2411].includes(code)) return null;
        if (code === 2420 || code === 2415) { const cl = up(n, K.ClassDeclaration) || up(n, K.ClassExpression), h = cl && (cl.heritageClauses || []).flatMap((x) => [...x.types]).find((t) => !ck.isTypeAssignableTo(ck.getDeclaredTypeOfSymbol(cl.symbol), ck.getTypeAtLocation(t))); return h ? { fit: tree(ck.getDeclaredTypeOfSymbol(cl.symbol), ck.getTypeAtLocation(h), null, { p: idt(cl.name), k: "class" }) } : null; }
        const R = rootOf(n);
        if (!R || !R.want) return null;
        const got = R.got || ck.getTypeAtLocation(R.e), fit = tree(got, R.want, R.e, R.at);
        return fit && !fit.ok ? { fit, ...(R.want.flags & TF.Never ? { nv: 1 } : {}) } : null;
      }
      function up(n, k) { for (; n; n = n.parent) if (n.kind === k) return n; return null; }
      function member(n) {   // біріктірудің кей мүшесінде жоқ өріс
        const p = n.parent;
        if (!p || p.kind !== K.PropertyAccessExpression || p.name !== n) return null;
        const t = ck.getTypeAtLocation(p.expression), list = t.flags & TF.Union ? t.types : [t], name = n.escapedText;
        const sug = ck.getSuggestedSymbolForNonexistentProperty && ck.getSuggestedSymbolForNonexistentProperty(n, t);
        const x = { prop: idt(n), of: text.slice(start(p.expression), p.expression.end), mem: [], on: W.T(t) }, bool = list.filter((y) => y.flags & TF.BooleanLiteral).length > 1;
        for (const y of list) { if (bool && y.flags & TF.BooleanLiteral) { if (y.intrinsicName !== "true") continue; x.mem.push([W.T(ck.getBooleanType()), 0]); continue; } x.mem.push([W.T(y), ck.getPropertyOfType(ck.getApparentType(y), name) ? 1 : 0]); }
        if (sug && list.length === 1) x.sug = nm(sug);
        return x;
      }
      /** Қате тұрған түйіннен мәннің ең сыртқы орнына дейін көтеріледі: айнымалы, аргумент, return, JSX атрибуты. */
      function rootOf(n) {
        let e = n;
        const P0 = n.parent;
        if (n.kind === K.ReturnStatement) return ret(n.expression, fnOf(n));
        if (P0 && P0.name === n && (P0.kind === K.VariableDeclaration || P0.kind === K.PropertyDeclaration || P0.kind === K.Parameter) && P0.initializer) return decl(P0);
        if (P0 && (P0.kind === K.PropertyAssignment || P0.kind === K.ShorthandPropertyAssignment) && P0.name === n) e = P0;
        if (P0 && P0.kind === K.JsxAttribute && P0.name === n) return attr(P0);
        if (P0 && (P0.kind === K.JsxOpeningElement || P0.kind === K.JsxSelfClosingElement) && P0.tagName === n) { const w = ck.getContextualType(P0.attributes); return w ? { e: P0.attributes, want: w, at: { p: text.slice(start(n), n.end), k: "props" } } : null; }
        for (let p = e.parent; p; e = p, p = p.parent) {
          switch (p.kind) {
            case K.PropertyAssignment: case K.ShorthandPropertyAssignment: case K.ObjectLiteralExpression: case K.ArrayLiteralExpression: case K.ParenthesizedExpression: case K.SpreadAssignment: case K.SpreadElement: continue;
            case K.ConditionalExpression: if (e === p.condition) return null; continue;
            case K.BinaryExpression: if (p.operatorToken.kind === K.EqualsToken) { if (e === p.left) e = p.right; return { e: p.right, want: ck.getTypeAtLocation(p.left), at: { p: text.slice(start(p.left), p.left.end), k: "set" } }; } if ([K.BarBarToken, K.QuestionQuestionToken, K.AmpersandAmpersandToken, K.CommaToken].includes(p.operatorToken.kind)) continue; return null;
            case K.VariableDeclaration: case K.PropertyDeclaration: case K.Parameter: case K.BindingElement: return decl(p);
            case K.SatisfiesExpression: return { e: p.expression, want: ck.getTypeAtLocation(p.type), at: { p: "", k: "sat" } };
            case K.ReturnStatement: { const f = fnOf(p); return ret(p.expression, f); }
            case K.ArrowFunction: return e === p.body ? ret(p.body, p) : null;
            case K.CallExpression: case K.NewExpression: {
              const i = (p.arguments || []).indexOf(e);
              if (i < 0) return null;
              const g = ck.getResolvedSignature(p), q = g && g.parameters[Math.min(i, g.parameters.length - 1)];
              if (!q) return null;
              let w = ck.getTypeOfSymbol(q);
              const d = q.valueDeclaration;
              if (d && d.dotDotDotToken) w = ck.getTypeArguments(w)[Math.min(i - g.parameters.length + 1, Math.max(0, ck.getTypeArguments(w).length - 1))] || w;
              return { e, want: w, at: { p: nm(q), k: "arg", i, fn: text.slice(start(p.expression), p.expression.end) } };
            }
            case K.JsxExpression: if (p.parent.kind === K.JsxAttribute) return attr(p.parent); return null;
            case K.JsxAttribute: return attr(p);
            default: return null;
          }
        }
        return null;
      }
      const decl = (p) => { const f = p.type ? ck.getTypeAtLocation(p.type) : ck.getContextualType(p.initializer); return p.initializer && f ? { e: p.initializer, want: f, at: { p: p.name.kind === K.Identifier ? idt(p.name) : text.slice(start(p.name), p.name.end), k: "var" } } : null; };
      const fnOf = (n) => { for (n = n.parent; n; n = n.parent) if (FNS.has(n.kind)) return n; return null; };
      function ret(e, f) { if (!f || !e) return null; let w = null; if (f.type) w = ck.getTypeAtLocation(f.type); if (!w) w = ck.getContextualType(e); if (w && f.modifiers && f.modifiers.some((m) => m.kind === K.AsyncKeyword) && ck.getAwaitedType) w = f.type ? ck.getAwaitedType(w) || w : w; return w ? { e, want: w, at: { p: fnName(f), k: "ret" } } : null; }
      function attr(p) {
        const e = p.initializer ? (p.initializer.kind === K.JsxExpression ? p.initializer.expression : p.initializer) : null, c = ck.getContextualType(p.parent), q = c && ck.getPropertyOfType(ck.getApparentType(c), p.name.escapedText);
        const el = p.parent.parent, tag = text.slice(start(el.tagName), el.tagName.end);
        if (!q) return c && { e: p.parent, want: c, at: { p: tag, k: "props" } };
        if (!e && !p.initializer) return { e: null, got: ck.getTypeOfSymbol(ck.getSymbolAtLocation(p.name)), want: ck.getTypeOfSymbol(q), at: { p: idt(p.name), k: "attr", fn: tag } };
        return e ? { e, got: e.kind === K.StringLiteral ? ck.getTypeOfSymbol(ck.getSymbolAtLocation(p.name)) : null, want: ck.getTypeOfSymbol(q), at: { p: idt(p.name), k: "attr", fn: tag } } : null;
      }

      // --- Сәйкестік ағашы: { p: жол бөлігі, w: керегі, g: бары, ok, y: себебі, kids, a, b } ---
      function tree(S, T0, e, at) { const n = fit(S, T0, e, 0); return Object.assign(n, { root: at }); }
      const far = new Set();   // басқа жерде const-пен жазылған мәндер: олардың типі кеңейіп кеткен ("new" емес, string)
      const typeOf = (e) => { const t = ck.getTypeAtLocation(e); for (let p = e; p; p = p.parent) if (far.has(p)) return ck.getWidenedType(ck.getBaseTypeOfLiteralType(t)); return t; };
      function lit(e) {
        e = e && inner(e);
        if (!e || e.kind !== K.Identifier) return e;
        const s = ck.getSymbolAtLocation(e), d = s && s.valueDeclaration;
        if (!d || d.kind !== K.VariableDeclaration || d.type || !d.initializer || ts.getSourceFileOfNode(d) !== sf) return e;
        const i = inner(d.initializer);
        if (i.kind !== K.ObjectLiteralExpression && i.kind !== K.ArrayLiteralExpression) return e;
        if (i === d.initializer) far.add(i);
        return i;
      }
      const val = (e) => { const s = text.slice(start(e), e.end); return s.length > 46 ? s.slice(0, 45) + "…" : s; };
      const prim = (t) => !!(t.flags & (TF.StringLike | TF.NumberLike | TF.BooleanLike | TF.BigIntLike | TF.ESSymbolLike | TF.Null | TF.Undefined | TF.Void));
      const only = (t, f) => { const l = (t.flags & TF.Union ? t.types : [t]).filter(f); return l.length ? (l.length > 1 ? ck.getUnionType(l) : l[0]) : null; };
      const nullish = (t) => !!(t.flags & (TF.Null | TF.Undefined | TF.Void));
      const ok = (a, b) => ck.isTypeAssignableTo(a, b);
      function fit(S, T1, e, d) {
        const n = { w: W.T(T1), g: W.T(S), ok: ok(S, T1) ? 1 : 0 };
        if (e) { n.a = start(e); n.b = e.end; const i = inner(e); if (![K.ObjectLiteralExpression, K.ArrayLiteralExpression, K.ArrowFunction, K.FunctionExpression, K.JsxAttributes].includes(i.kind)) n.v = val(e); }
        const L = lit(e), obj = L && (L.kind === K.ObjectLiteralExpression || L.kind === K.JsxAttributes) ? L : null, arr = L && L.kind === K.ArrayLiteralExpression ? L : null;
        if (n.ok && !obj) return n;
        if (d > 7) return Object.assign(n, { y: "deep" });
        if (T1.flags & TF.Never) return Object.assign(n, { y: "never" });
        const Tn = only(T1, (x) => !nullish(x)) || T1;
        if (S.flags & TF.Union && !(S.flags & TF.Boolean) && !(S.flags & TF.EnumLiteral && !(Tn.flags & TF.EnumLike))) {   // мәннің кей түрі сыймайды
          const bad = S.types.filter((x) => !ok(x, T1));
          if (bad.length && bad.length < S.types.length) { n.y = bad.every(nullish) ? "maybe" : "part"; n.bad = bad.map((x) => W.T(x)); const o = bad.find((x) => x.flags & TF.Object); if (n.y === "part" && bad.length === 1 && o && Tn.flags & TF.Object) n.kids = props(o, Tn, null, d); return n; }
        }
        if (nullish(S)) return Object.assign(n, { y: "null" });
        if (Tn.flags & TF.Union && !(Tn.flags & TF.Boolean)) {
          const units = Tn.types.every((x) => x.flags & (TF.StringLiteral | TF.NumberLiteral | TF.BooleanLiteral | TF.EnumLiteral));
          if (units) return Object.assign(n, { y: "list" }, S.flags & TF.StringLiteral ? { sug: near(S.value, Tn.types.map((x) => x.value)) } : {});
          if (n.ok) { const best = Tn.types.find((x) => ok(S, x)); return best && obj ? Object.assign(n, extras(S, Tn, obj)) : n; }
          const pick = choose(S, Tn, obj);
          if (pick) { const k = fit(S, pick, e, d + 1); return Object.assign(k, { w: n.w, one: W.T(pick) }); }
          return Object.assign(n, { y: "none" });
        }
        const fs = ck.getSignaturesOfType(S, 0), ft = ck.getSignaturesOfType(Tn, 0);
        if (ft.length) {
          if (!fs.length) return Object.assign(n, { y: "nofn" });
          const a = fs[0], b = ft[0], kids = [];
          if (a.minArgumentCount > b.parameters.length) return Object.assign(n, { y: "argc", c: [a.minArgumentCount, b.parameters.length] });
          a.parameters.forEach((p, i) => { const q = b.parameters[i]; if (!q) return; const x = ck.getTypeOfSymbol(p), y = ck.getTypeOfSymbol(q); if (!ok(y, x)) kids.push({ p: `(${nm(p)})`, ...fit(y, x, null, d + 1), y: "param", w: W.T(y), g: W.T(x) }); });
          const ra = ck.getReturnTypeOfSignature(a), rb = ck.getReturnTypeOfSignature(b);
          if (!(rb.flags & TF.Void) && !ok(ra, rb)) kids.push({ p: "=>", ...fit(ra, rb, retExpr(e), d + 1) });
          return Object.assign(n, kids.length ? { y: "fn", kids } : { y: "fn" });
        }
        if (ck.isTupleType(Tn) || ck.isArrayType(Tn)) return Object.assign(n, list(S, Tn, arr, d));
        if (Tn.flags & (TF.Object | TF.Intersection)) {
          if (prim(S) || S.flags & TF.Unknown) return Object.assign(n, { y: S.flags & TF.Unknown ? "unknown" : ck.getPropertiesOfType(Tn).length || ck.getIndexInfosOfType(Tn).length ? "prim" : "kind" });
          const kids = props(S, Tn, obj, d), x = kids.filter((k) => !k.ok);
          if (x.length) return Object.assign(n, { ok: 0, y: x.every((k) => k.y === "extra") ? "extra" : "obj", kids });
          if (!n.ok && ck.isArrayType(S)) return Object.assign(n, { y: "isarr" });
          return Object.assign(n, n.ok ? {} : { y: "kind", kids: kids.length ? kids : undefined });
        }
        if (S.flags & TF.Unknown) return Object.assign(n, { y: "unknown" });
        return Object.assign(n, { y: Tn.flags & (TF.StringLiteral | TF.NumberLiteral | TF.BooleanLiteral) ? "exact" : Tn.flags & TF.TypeParameter ? "tparam" : "kind" });
      }
      const retExpr = (e) => { e = e && inner(e); return e && e.kind === K.ArrowFunction && e.body.kind !== K.Block ? e.body : null; };
      function extras(S, T1, obj) { const kids = props(S, T1, obj, 7).filter((k) => k.y === "extra"); return kids.length ? { ok: 0, y: "extra", kids } : {}; }
      function props(S, T1, obj, d) {
        const out = [], lits = new Map(), rows = ck.getPropertiesOfType(T1), jsx = obj && obj.kind === K.JsxAttributes;
        const attrT = (L) => ck.getTypeOfSymbol(ck.getSymbolAtLocation(L.name));
        const spread = jsx ? obj.properties.filter((p) => p.kind === K.JsxSpreadAttribute).map((p) => ck.getTypeAtLocation(p.expression)) : [];
        const kidsIn = jsx && obj.parent.kind === K.JsxOpeningElement && obj.parent.parent.children.some((c) => c.kind !== K.JsxText || c.text.trim());
        if (obj) for (const p of obj.properties) if (p.name && p.name.kind !== K.ComputedPropertyName) lits.set(raw(p.name.escapedText ?? p.name.text), p);
        for (const p of rows.slice(0, 40)) {
          const w = ck.getTypeOfSymbol(p), name = nm(p), q = jsx ? lits.has(name) || spread.map((t) => ck.getPropertyOfType(t, p.escapedName)).find(Boolean) : ck.getPropertyOfType(S, p.escapedName), o = !!(p.flags & F.Optional);
          if (jsx && !q && (name === "children" && kidsIn || X.libSym(p))) continue;
          if (!q) { if (!o) out.push({ p: "." + name, w: W.T(w), g: -1, ok: 0, y: "miss", ...(obj ? { sug: near(name, [...lits.keys()].filter((k) => !ck.getPropertyOfType(T1, k))) } : {}) }); else if (rows.length < 12) out.push({ p: "." + name, w: W.T(w), g: -1, ok: 1, y: "opt" }); continue; }
          const L = lits.get(name), e = L && (L.kind === K.PropertyAssignment ? L.initializer : L.kind === K.ShorthandPropertyAssignment ? L.name : L.kind === K.JsxAttribute && L.initializer ? L.initializer.expression || L.initializer : null);
          const g = L && L.kind === K.JsxAttribute && (!e || e.kind === K.StringLiteral) ? attrT(L) : e ? typeOf(e) : ck.getTypeOfSymbol(q), k = { p: "." + name, ...fit(g, w, e, d + 1) };
          if (!k.ok && e && k.y === "list" && ok(ck.getTypeAtLocation(e), w)) k.y = "wide";
          out.push(k);
        }
        if (obj && !ck.getIndexInfosOfType(T1).length) for (const [k, L] of lits) { if (jsx && k.includes("-")) continue; const known = T1.flags & TF.Union ? T1.types.some((t) => ck.getPropertyOfType(t, k)) : ck.getPropertyOfType(T1, k); if (!known && !(T1.flags & TF.NonPrimitive)) out.push({ p: "." + k, w: -1, g: W.T(jsx ? attrT(L) : ck.getTypeAtLocation(L.initializer || L.name)), ok: 0, y: "extra", a: start(L.name), b: L.name.end, sug: near(k, rows.map(nm).filter((x) => !lits.has(x))) }); }
        const ix = ck.getIndexInfosOfType(T1);
        if (ix.length && obj) for (const [k, L] of lits) { if (ck.getPropertyOfType(T1, k) || !L.initializer) continue; out.push({ p: "." + k, ...fit(typeOf(L.initializer), ix[0].type, L.initializer, d + 1) }); }
        const miss = out.filter((k) => k.y === "miss"), more = out.filter((k) => k.y === "extra");
        if (miss.length === 1 && more.length === 1 && !miss[0].sug) { const L = lits.get(more[0].p.slice(1)), q = ck.getPropertyOfType(T1, miss[0].p.slice(1)); if (L && q && ok(typeOf(L.initializer || L.name), ck.getTypeOfSymbol(q))) { miss[0].sug = more[0].p.slice(1); more[0].sug = miss[0].p.slice(1); } }
        return out;
      }
      function list(S, T1, arr, d) {
        const tup = ck.isTupleType(T1), ta = ck.getTypeArguments(T1);
        if (!ck.isArrayType(S) && !ck.isTupleType(S)) return { y: "noarr" };
        const kids = [];
        if (arr) {
          const els = [...arr.elements];
          if (tup && els.length !== ta.length && !T1.target.elementFlags.some((x) => x & 12)) { const min = T1.target.minLength ?? ta.length; if (els.length < min || els.length > ta.length) return { ok: 0, y: "len", c: [ta.length, els.length] }; }
          els.slice(0, 60).forEach((x, i) => { if (x.kind === K.SpreadElement || x.kind === K.OmittedExpression) return; const w = tup ? ta[Math.min(i, ta.length - 1)] : ta[0]; kids.push({ p: `[${i}]`, ...fit(typeOf(x), w, x, d + 1) }); });
          if (kids.some((k) => !k.ok)) { const bad = kids.filter((k) => !k.ok), good = kids.length - bad.length; return { ok: 0, y: "list0", kids: bad.slice(0, 6), good }; }
          return ok(S, T1) ? {} : { y: "kind" };
        }
        const sa = ck.getTypeArguments(S);
        if (ok(S, T1)) return {};
        if (tup) { if (ck.isTupleType(S) && sa.length !== ta.length) return { y: "len", c: [ta.length, sa.length] }; if (ck.isTupleType(S)) { ta.forEach((w, i) => { if (!ok(sa[i], w)) kids.push({ p: `[${i}]`, ...fit(sa[i], w, null, d + 1) }); }); return { y: "list0", kids }; } return { y: "tup" }; }
        if (S.symbol && nm(S.symbol) === "ReadonlyArray" && ok(sa[0], ta[0])) return { y: "ro" };
        return { y: "list0", kids: [{ p: "[]", ...fit(sa.length > 1 ? ck.getUnionType([...sa]) : sa[0], ta[0], null, d + 1) }] };
      }
      function choose(S, U, obj) {   // біріктіруден мәнге ең жақын мүше
        const objs = U.types.filter((x) => x.flags & (TF.Object | TF.Intersection));
        if (ck.isArrayType(S) || ck.isTupleType(S)) return U.types.find((x) => ck.isArrayType(x) || ck.isTupleType(x)) || null;
        if (!(S.flags & TF.Object) || !objs.length) return null;
        let best = null, top = -1;
        for (const x of objs) { let s = 0; for (const p of ck.getPropertiesOfType(x)) { const q = ck.getPropertyOfType(S, p.escapedName); if (!q) { if (!(p.flags & F.Optional)) s -= 1; continue; } const pt = ck.getTypeOfSymbol(p); s += ok(litOf(obj, nm(p)) || ck.getTypeOfSymbol(q), pt) ? (pt.flags & (TF.StringLiteral | TF.NumberLiteral | TF.BooleanLiteral) ? 20 : 2) : 0.5; } if (s > top) { top = s; best = x; } }
        return best || objs[0];
      }
      function litOf(obj, name) { if (!obj) return null; const p = obj.properties.find((x) => x.name && raw(x.name.escapedText ?? x.name.text) === name); return p && p.initializer ? ck.getTypeAtLocation(p.initializer) : null; }
      function near(s, list) { s = String(s); let best = "", d = Math.max(1, Math.floor(s.length * 0.4)) + 1; for (const x of list) { const k = dist(s.toLowerCase(), String(x).toLowerCase()); if (k < d) { d = k; best = x; } } return best; }
      function dist(a, b) { const r = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { let p = r[0]; r[0] = i; for (let j = 1; j <= b.length; j++) { const q = r[j]; r[j] = Math.min(r[j] + 1, r[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } } return r[b.length]; }

      const syn = pr.getSyntacticDiagnostics(sf), all = [...syn, ...(syn.length ? [] : pr.getSemanticDiagnostics(sf))];
      for (const d of all.slice(0, 40)) {
        const a = d.start || 0, b = a + (d.length || 0), e = { code: d.code, a, b, l: X.line(a), msg: ts.flattenDiagnosticMessageText(d.messageText, "\n"), ...(syn.length ? { syn: 1 } : {}) };
        out.push(e);
        if (syn.length) continue;
        try { const x = explain(d.code, a, b, d); if (x) Object.assign(e, x); } catch (err) { /* түсіндіру шықпаса, хабардың өзі қалады */ }
      }
      return out;
    }

    // ---------- 5. Іске қосылғанда жоғалатын бөліктер ----------
    /** [басы, соңы, түрі]: ann - типтік белгі, decl - interface не type, as - түрлендіру, tp - тип параметрі, mod - сөз (private, readonly), imp - тип импорты, sig - денесіз функция. */
    function erase(X) {
      const { sf, text, ck } = X, out = [];
      const cut = (a, b, k) => { if (b > a) out.push([a, b, k]); };
      const skipWs = (p) => { while (/\s/.test(text[p] || "")) p++; return p; };
      const angle = (list, k) => { const a = list.pos - 1; let b = list.end; while (text[b] !== ">" && b < text.length) b++; cut(a, b + 1, k); };
      const has = (n, k) => !!(n.modifiers && n.modifiers.some((m) => m.kind === k));
      const MOD = [K.PublicKeyword, K.PrivateKeyword, K.ProtectedKeyword, K.ReadonlyKeyword, K.AbstractKeyword, K.OverrideKeyword, K.DeclareKeyword];
      const mods = (n) => { for (const m of n.modifiers || []) if (MOD.includes(m.kind)) { const a = start(m); cut(a, skipWs(m.end), "mod"); } };
      const note = (n) => { if (n.type) cut(n.type.pos - 1, n.type.end, "ann"); };   // «: тип»
      const whole = (n, k) => cut(start(n), n.end, k);
      const asType = (s) => { const id = s.propertyName || s.name, y = ck.getSymbolAtLocation(s.name), a = y && y.flags & F.Alias ? ck.getAliasedSymbol(y) : y; if (s.isTypeOnly) return true; if (a && a.escapedName !== "unknown" && !(a.flags & F.Value)) return true; return !used(s.name, id); };
      const usedNames = new Map();
      (function scan(n) {   // импорт мән ретінде қолданыла ма
        if (n.kind === K.ImportDeclaration) return;
        if (n.kind === K.Identifier && !inType(n)) usedNames.set(idt(n), 1);
        ts.forEachChild(n, scan);
      })(sf);
      const used = (nm1) => usedNames.has(idt(nm1));
      (function walk(n) {
        switch (n.kind) {
          case K.InterfaceDeclaration: case K.TypeAliasDeclaration: return whole(n, "decl");
          case K.EnumDeclaration: if (has(n, K.DeclareKeyword)) return whole(n, "decl"); out.push([start(n), n.end, "enum"]); return;
          case K.ModuleDeclaration: if (has(n, K.DeclareKeyword)) return whole(n, "decl"); break;
          case K.ImportDeclaration: {
            const c = n.importClause;
            if (!c) return;
            if (c.isTypeOnly || c.phaseModifier === K.TypeKeyword) return whole(n, "imp");
            const el = c.namedBindings && c.namedBindings.elements ? [...c.namedBindings.elements] : [], bad = el.filter(asType), dflt = c.name && !used(c.name);
            if (el.length && bad.length === el.length && (!c.name || dflt)) return whole(n, "imp");
            if (dflt && !c.namedBindings) return whole(n, "imp");
            for (const s of bad) { let b = s.end; const m = /^\s*,\s*/.exec(text.slice(b)); if (m) b += m[0].length; let a = start(s); if (!m) { const q = /,\s*$/.exec(text.slice(0, a)); if (q && !out.some((x) => x[1] > a - q[0].length)) a -= q[0].length; } cut(a, b, "imp"); }
            return;
          }
          case K.ExportDeclaration: if (n.isTypeOnly) return whole(n, "imp"); break;
          case K.VariableStatement: if (has(n, K.DeclareKeyword)) return whole(n, "decl"); break;
          case K.FunctionDeclaration: if (!n.body) return whole(n, has(n, K.DeclareKeyword) ? "decl" : "sig"); break;
          case K.ClassDeclaration: if (has(n, K.DeclareKeyword)) return whole(n, "decl"); break;
          case K.MethodDeclaration: case K.Constructor: if (!n.body) return whole(n, "sig"); break;
          case K.IndexSignature: return whole(n, "sig");
          case K.HeritageClause: if (n.token === K.ImplementsKeyword) { let a = start(n); cut(a, n.end, "ann"); return; } break;
          default:
        }
        if (n.kind >= K.FirstTypeNode && n.kind <= K.LastTypeNode && n.kind !== K.ExpressionWithTypeArguments) return;
        if (n.kind === K.AsExpression || n.kind === K.SatisfiesExpression) { walk(n.expression); if (!(n.type.kind === K.TypeReference && idt(n.type.typeName) === "const" && 0)) cut(n.expression.end, n.end, "as"); return; }
        if (n.kind === K.TypeAssertionExpression) { cut(start(n), start(n.expression), "as"); walk(n.expression); return; }
        if (n.kind === K.NonNullExpression) { walk(n.expression); cut(n.expression.end, n.end, "bang"); return; }
        if (n.kind === K.PropertyDeclaration && (has(n, K.AbstractKeyword) || has(n, K.DeclareKeyword))) return whole(n, "sig");
        if (n.kind === K.Parameter && n.name.kind === K.Identifier && idt(n.name) === "this") { let b = n.end; const m = /^\s*,\s*/.exec(text.slice(b)); if (m) b += m[0].length; return cut(start(n), b, "ann"); }
        if (n.modifiers && n.kind !== K.VariableStatement) { mods(n); if (n.kind === K.Parameter && n.modifiers.some((m) => MOD.includes(m.kind))) out.push([start(n.name), n.name.end, "pprop"]); }
        if (n.typeParameters) angle(n.typeParameters, "tp");
        if (n.typeArguments) angle(n.typeArguments, "tp");
        if ([K.Parameter, K.PropertyDeclaration, K.VariableDeclaration, K.MethodDeclaration].includes(n.kind)) {
          const q = n.questionToken || n.exclamationToken;
          if (q && n.type && n.kind !== K.MethodDeclaration) cut(start(q), n.type.end, "ann"); else { if (q) cut(start(q), q.end, "ann"); note(n); }
        } else if (FNS.has(n.kind)) note(n);
        ts.forEachChild(n, walk);
      })(sf);
      return out.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
    }

    return { xray };
  };
})(typeof self !== "undefined" ? self : globalThis);
