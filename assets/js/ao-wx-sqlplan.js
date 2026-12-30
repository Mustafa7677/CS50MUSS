/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
// «Сұрау рентгені» (assets/js/ao-wx-query.js) жоспарлаушысы: SELECT-ті логикалық кезеңдерге бөледі, әр кезеңді SQLite-тың өзіне есептетеді.
// DOM жоқ. Браузерде жеке ағында (Worker) жүреді: тоқтамайтын сұрау бетті қатырмайды. Node тесті: tests/academy/wx_sqlplan.test.js
//   parse(мәтін)              -> сөйлемнің синтаксис ағашы, әр түйінде бастапқы мәтіндегі орны (s, e)
//   split(мәтін)              -> сөйлемдер тізімі
//   xray(db, мәтін, баптау)   -> { ok, why, result, steps: [кезең], clauses, inner } - экранға шығатын дайын көріністер
//   change(db, мәтін)         -> INSERT, UPDATE, DELETE: алдымен және кейін
//   indexView(db, сұрақ)      -> «Индекс»: дерекқор файлының нағыз B-ағашы, қаралған бет пен жол саны, EXPLAIN QUERY PLAN
// Негізгі ой: әр көзге (кесте, ішкі сұрау, CTE) жол нөмірі беріледі, кезеңнің сұрауы сол нөмірлерді қайтарады. Сондықтан жол бүкіл жолында өзін жоғалтпайды.
(function (root, make) {
  const api = make();
  if (typeof module === "object" && module.exports) module.exports = api; else root.AO17SqlPlan = api;
  if (typeof importScripts === "function" && typeof document === "undefined") api.serve(root);
})(typeof self !== "undefined" ? self : globalThis, function () {
  "use strict";

  // ---------- Лексемалар ----------
  const LEX = /\s+|--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|[xX]'[0-9a-fA-F]*'|'(?:[^']|'')*'|"(?:[^"]|"")*"|`(?:[^`]|``)*`|\[[^\]]*\]|0[xX][0-9a-fA-F]+|(?:\d[\d_]*(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|\?\d*|[:@$][\w$\u0080-\uffff]+|[A-Za-z_\u0080-\uffff][\w$\u0080-\uffff]*|\|\||->>?|<<|>>|<=|>=|<>|!=|==|[-+*/%&|~<>=(),.;]|[\s\S]/g;
  /** Мәтіннің барлық бөлігі: { t: түрі, v: мәтіні, u: бас әріппен, s, e: орны }. */
  function lex(src) {
    const out = [];
    for (const m of src.matchAll(LEX)) {
      const v = m[0], c = v[0], s = m.index;
      const t = /\s/.test(c) ? "ws" : /^(--|\/\*)/.test(v) ? "cm" : /^[xX]'/.test(v) ? "blob" : c === "'" ? (v.length > 1 ? "str" : "bad") : /^["`[]$/.test(c) ? (v.length > 1 ? "qid" : "bad") : /^[\d.]/.test(v) && /\d/.test(v) ? "num" : /^[?:@$]/.test(c) ? "par" : /^[A-Za-z_\u0080-\uffff]/.test(c) ? "id" : /^[-+*/%&|~<>=(),.;!]/.test(c) && v !== "!" ? "op" : "bad";
      out.push({ t, v, u: t === "id" ? v.toUpperCase() : "", s, e: s + v.length });
    }
    return out;
  }
  const bare = (v) => { const c = v[0], z = v.slice(1, -1); return c === '"' ? z.replace(/""/g, '"') : c === "`" ? z.replace(/``/g, "`") : c === "[" ? z : c === "'" ? z.replace(/''/g, "'") : v; };
  const Q = (n) => '"' + String(n).replace(/"/g, '""') + '"';
  const low = (s) => String(s).replace(/[A-Z]/g, (c) => c.toLowerCase());   // SQLite атауды тек латын әрпінде бас-кішісіне қарамай салыстырады
  const same = (a, b) => low(a) === low(b);

  // AS сөзінсіз бүркеншік ат бола алмайтын сөздер
  const HARD = new Set("ADD ALL ALTER AND AS AUTOINCREMENT BETWEEN CASE CHECK COLLATE COMMIT CONSTRAINT CREATE DEFAULT DEFERRABLE DELETE DISTINCT DROP ELSE ESCAPE EXCEPT EXISTS FOREIGN FROM GROUP HAVING IN INDEX INDEXED INSERT INTERSECT INTO IS ISNULL JOIN LIMIT NOT NOTHING NOTNULL NULL ON OR ORDER PRIMARY REFERENCES RETURNING SELECT SET TABLE THEN TO TRANSACTION UNION UNIQUE UPDATE USING VALUES WHEN WHERE CROSS FULL INNER LEFT NATURAL OUTER RIGHT".split(" "));
  const LIKES = ["LIKE", "GLOB", "REGEXP", "MATCH"];
  const AGG = new Set("avg count group_concat string_agg max min sum total median percentile percentile_cont percentile_disc json_group_array json_group_object jsonb_group_array jsonb_group_object".split(" "));

  // ---------- Талдағыш: рекурсиялы түсу, артықшылығы SQLite грамматикасындағыдай ----------
  function parse(src) {
    const T = lex(src).filter((x) => x.t !== "ws" && x.t !== "cm"), END = { t: "end", v: "", u: "", s: src.length, e: src.length };
    let i = 0;
    const at = (k = 0) => T[i + k] || END, last = () => T[i - 1];
    const fail = (m) => { throw Object.assign(new Error(m || (at().t === "end" ? "сұрау аяқталмай қалған" : `күтпеген жерде тұр: ${at().v}`)), { at: at().s, parse: true }); };
    const kw = (...w) => at().t === "id" && w.includes(at().u), op = (...v) => at().t === "op" && v.includes(at().v);
    const eat = (w) => ((/^[A-Z]/.test(w) ? kw(w) : op(w)) ? T[i++] : null), need = (w) => eat(w) || fail();
    const isName = (x) => x.t === "qid" || (x.t === "id" && !HARD.has(x.u));
    const name = (any) => { const x = at(); if (!(isName(x) || (any && (x.t === "str" || x.t === "id")))) fail(); i++; return { v: x.t === "id" ? x.v : bare(x.v), s: x.s, e: x.e }; };
    const list = (fn) => { const a = [fn()]; while (eat(",")) a.push(fn()); return a; };
    const startsSelect = (k = 0) => at(k).t === "id" && ["SELECT", "WITH", "VALUES"].includes(at(k).u);
    const alias = () => { if (eat("AS")) return name(true); const x = at(); return x.t === "qid" || x.t === "str" || (x.t === "id" && !HARD.has(x.u) && !(x.u === "WINDOW" && isName(at(1)) && at(2).u === "AS")) ? name(true) : null; };

    // --- өрнек
    const mk = (k, s, o) => Object.assign({ k, s, e: last().e }, o);
    const expr = () => {
      const a = and();
      if (!kw("OR")) return a;
      const xs = [a];
      while (eat("OR")) xs.push(and());
      return mk("or", a.s, { xs });
    };
    const and = () => {
      const a = not();
      if (!kw("AND")) return a;
      const xs = [a];
      while (eat("AND")) xs.push(not());
      return mk("and", a.s, { xs });
    };
    const not = () => {
      if (!kw("NOT") || at(1).u === "EXISTS") return equal();
      const s = T[i++].s;
      return mk("not", s, { x: not() });
    };
    function equal() {
      let a = less();
      for (;;) {
        const s = a.s, neg = kw("NOT") && at(1).t === "id" && ["IN", "BETWEEN", "NULL", ...LIKES].includes(at(1).u);
        if (op("=", "==", "<>", "!=")) { const o = T[i++].v; const b = less(); a = mk("bin", s, { op: o === "==" ? "=" : o === "!=" ? "<>" : o, a, b }); continue; }
        if (kw("IS")) {
          i++;
          const no = !!eat("NOT");
          if (kw("DISTINCT")) { i++; need("FROM"); const b = less(); a = mk("bin", s, { op: no ? "IS NOT DISTINCT FROM" : "IS DISTINCT FROM", a, b }); continue; }
          if (eat("NULL")) { a = mk("null", s, { x: a, neg: no }); continue; }
          const b = less();
          a = mk("bin", s, { op: no ? "IS NOT" : "IS", a, b });
          continue;
        }
        if (kw("ISNULL", "NOTNULL")) { const no = T[i++].u === "NOTNULL"; a = mk("null", s, { x: a, neg: no }); continue; }
        if (neg) i++;
        if (neg && eat("NULL")) { a = mk("null", s, { x: a, neg: true }); continue; }
        if (eat("BETWEEN")) { const lo = less(); need("AND"); const hi = less(); a = mk("between", s, { x: a, lo, hi, neg }); continue; }
        if (kw(...LIKES)) { const o = T[i++].u, b = less(); let esc = null; if (eat("ESCAPE")) esc = less(); a = mk("like", s, { op: o, a, b, esc, neg }); continue; }
        if (eat("IN")) {
          if (eat("(")) {
            if (startsSelect()) { const sel = select(); need(")"); a = mk("in", s, { x: a, sel, neg }); } else { const xs = op(")") ? [] : list(expr); need(")"); a = mk("in", s, { x: a, xs, neg }); }
          } else { const t = name(); let args = null; if (eat(".")) t.v = name().v; if (eat("(")) { args = op(")") ? [] : list(expr); need(")"); } a = mk("in", s, { x: a, tbl: t, args, neg }); }
          continue;
        }
        return a;
      }
    }
    const level = (next, ...ops) => () => { let a = next(); while (op(...ops)) { const o = T[i++].v, b = next(); a = mk("bin", a.s, { op: o, a, b }); } return a; };
    const unary = () => { if (!op("-", "+", "~")) return primary(); const x = T[i++]; return mk("un", x.s, { op: x.v, x: unary() }); };
    const coll = () => { let a = unary(); while (eat("COLLATE")) { const c = name(true); a = mk("coll", a.s, { x: a, c: c.v }); } return a; };
    const less = level(level(level(level(level(coll, "||", "->", "->>"), "*", "/", "%"), "+", "-"), "&", "|", "<<", ">>"), "<", "<=", ">", ">=");
    const orders = () => { need("BY"); return list(() => { const x = expr(), t = { x, s: x.s, desc: false, nulls: "" }; if (eat("DESC")) t.desc = true; else eat("ASC"); if (eat("NULLS")) { if (!kw("FIRST", "LAST")) fail(); t.nulls = T[i++].u; } t.e = last().e; return t; }); };
    function win() {   // OVER ( … ) не WINDOW w AS ( … )
      const w = { s: need("(").s, base: null, part: [], order: [], frame: null };
      if (at().t !== "op" && !kw("PARTITION", "ORDER", "ROWS", "RANGE", "GROUPS")) w.base = name().v;
      if (eat("PARTITION")) { need("BY"); w.part = list(expr); }
      if (eat("ORDER")) w.order = orders();
      if (kw("ROWS", "RANGE", "GROUPS")) {
        const s = at().s, unit = T[i++].u, edge = () => { if (eat("UNBOUNDED")) { if (!kw("PRECEDING", "FOLLOWING")) fail(); i++; return; } if (eat("CURRENT")) { need("ROW"); return; } expr(); if (!kw("PRECEDING", "FOLLOWING")) fail(); i++; };
        if (eat("BETWEEN")) { edge(); need("AND"); edge(); } else edge();
        if (eat("EXCLUDE")) while (!op(")")) i++;
        w.frame = { unit, s, e: last().e };
      }
      w.e = need(")").e;
      return w;
    }
    function call(f) {
      const n = { k: "fn", name: low(f.v), s: f.s, args: [], star: false, distinct: false, order: null, filter: null, over: null };
      need("(");
      if (eat("*")) n.star = true; else if (!op(")")) { if (eat("DISTINCT")) n.distinct = true; else eat("ALL"); n.args = list(expr); if (eat("ORDER")) n.order = orders(); }
      need(")");
      if (kw("FILTER") && at(1).v === "(") { i += 2; need("WHERE"); n.filter = expr(); need(")"); }
      if (kw("OVER") && (at(1).v === "(" || isName(at(1)))) { i++; n.over = op("(") ? win() : { ref: name().v, s: last().s, e: last().e }; }
      n.e = last().e;
      return n;
    }
    function primary() {
      const x = at(), s = x.s;
      if (x.t === "num" || x.t === "str" || x.t === "blob") { i++; return mk("lit", s, { v: x.t === "num" ? Number(x.v.replace(/_/g, "")) : x.t === "str" ? bare(x.v) : undefined, t: x.t }); }
      if (x.t === "par") { i++; return mk("par", s, {}); }
      if (eat("(")) {
        if (startsSelect()) { const sel = select(); need(")"); return mk("sub", s, { sel }); }
        const xs = list(expr);
        need(")");
        return xs.length > 1 ? mk("row", s, { xs }) : mk("paren", s, { x: xs[0] });
      }
      if (x.t === "id") {
        if (x.u === "NULL") { i++; return mk("lit", s, { v: null, t: "null" }); }
        if (/^CURRENT_(TIME|DATE|TIMESTAMP)$/.test(x.u)) { i++; return mk("now", s, {}); }
        if (x.u === "EXISTS" || (x.u === "NOT" && at(1).u === "EXISTS")) { const neg = x.u === "NOT"; i += neg ? 2 : 1; need("("); const sel = select(); need(")"); return mk("exists", s, { sel, neg }); }
        if (x.u === "CASE") {
          i++;
          const n = { x: kw("WHEN") ? null : expr(), when: [], other: null };
          while (eat("WHEN")) { const c = expr(); need("THEN"); n.when.push([c, expr()]); }
          if (!n.when.length) fail();
          if (eat("ELSE")) n.other = expr();
          need("END");
          return mk("case", s, n);
        }
        if (x.u === "CAST" && at(1).v === "(") { i += 2; const a = expr(); need("AS"); let d = 0; const t = at().s; while (!(op(")") && !d)) { if (at().t === "end") fail(); if (op("(")) d++; if (op(")")) d--; i++; } const type = src.slice(t, last().e); i++; return mk("cast", s, { x: a, type }); }
        if (at(1).v === "(" && at(1).t === "op" && !HARD.has(x.u)) { i++; return call(x); }
        if ((x.u === "REPLACE" || x.u === "LIKE" || x.u === "GLOB") && at(1).v === "(") { i++; return call(x); }
      }
      if (isName(x)) {
        const p = [name()];
        while (op(".") && p.length < 3) { i++; if (op("*")) fail(); p.push(name(true)); }
        const c = p[p.length - 1], t = p.length > 1 ? p[p.length - 2] : null;
        if (!t && x.t === "id" && /^(TRUE|FALSE)$/.test(x.u)) return mk("col", s, { name: c.v, table: null, bool: x.u === "TRUE" ? 1 : 0 });
        return mk("col", s, { name: c.v, table: t ? t.v : null, q: x.t === "qid" && !t });
      }
      return fail();
    }

    // --- SELECT
    function column() {
      const s = at().s;
      if (eat("*")) return { star: true, table: null, s, e: last().e };
      if (isName(at()) && at(1).v === "." && at(2).v === "*") { const t = name(); i += 2; return { star: true, table: t.v, s, e: last().e }; }
      const x = expr(), a = alias();
      return { x, as: a ? a.v : null, s, e: last().e };
    }
    function source() {
      const s = at().s;
      if (eat("(")) {
        if (startsSelect()) { const sel = select(); need(")"); const a = alias(); return { k: "sub", sel, as: a && a.v, s, e: last().e }; }
        const items = from();
        need(")");
        const a = alias();
        return { k: "group", items, as: a && a.v, s, e: last().e };
      }
      let n = name(true), schema = null;
      if (eat(".")) { schema = n.v; n = name(true); }
      const o = { k: "table", name: n.v, schema, s, args: null };
      if (eat("(")) { o.args = op(")") ? [] : list(expr); need(")"); }
      o.te = last().e;
      const a = alias();
      o.as = a && a.v;
      if (kw("INDEXED")) { i++; need("BY"); name(); o.hint = true; } else if (kw("NOT") && at(1).u === "INDEXED") { i += 2; o.hint = true; }
      o.e = last().e;
      return o;
    }
    function from() {
      const items = [{ type: "", src: source() }];
      items[0].s = items[0].src.s; items[0].e = last().e;
      for (;;) {
        const s = at().s, it = { type: "INNER", natural: false, comma: false, on: null, using: null, s };
        if (eat(",")) { it.type = "CROSS"; it.comma = true; } else if (kw("NATURAL", "LEFT", "RIGHT", "FULL", "INNER", "CROSS", "JOIN")) {
          if (eat("NATURAL")) it.natural = true;
          if (kw("LEFT", "RIGHT", "FULL")) { it.type = T[i++].u; eat("OUTER"); } else if (kw("INNER", "CROSS")) it.type = T[i++].u;
          need("JOIN");
        } else return items;
        it.src = source();
        it.ks = s;
        if (eat("ON")) it.on = expr(); else if (eat("USING")) { need("("); it.using = list(name).map((x) => x.v); need(")"); }
        it.e = last().e;
        items.push(it);
      }
    }
    function core() {
      const s = at().s;
      if (eat("VALUES")) { const rows = list(() => { need("("); const r = list(expr); need(")"); return r; }); return { k: "values", rows, s, e: last().e }; }
      need("SELECT");
      const c = { k: "core", s, distinct: null, from: null, where: null, group: null, having: null, windows: [] };
      if (kw("DISTINCT")) { c.distinct = { s: at().s, e: at().e }; i++; } else eat("ALL");
      c.list = list(column);
      c.se = last().e;
      const part = (fn) => { const a = T[i++].s, x = fn(); return { x, s: a, e: last().e }; };
      if (kw("FROM")) c.from = part(from);
      if (kw("WHERE")) c.where = part(expr);
      if (kw("GROUP")) c.group = part(() => { need("BY"); return list(expr); });
      if (kw("HAVING")) c.having = part(expr);
      if (kw("WINDOW")) c.window = part(() => { c.windows = list(() => { const n = name(); need("AS"); return { name: n.v, w: win() }; }); return null; });
      c.e = last().e;
      return c;
    }
    function select() {
      const n = { k: "select", s: at().s, with: null, cores: [], ops: [], order: null, limit: null };
      if (kw("WITH")) n.with = withs();
      n.cores.push(core());
      while (kw("UNION", "INTERSECT", "EXCEPT")) { const o = T[i++], all = o.u === "UNION" && eat("ALL"); n.ops.push({ op: all ? "UNION ALL" : o.u, s: o.s, e: last().e }); n.cores.push(core()); }
      if (kw("ORDER")) { const s = T[i++].s; n.order = { x: orders(), s, e: last().e }; }
      if (kw("LIMIT")) { const s = T[i++].s; let a = expr(), b = null; if (eat("OFFSET")) b = expr(); else if (eat(",")) { b = a; a = expr(); } n.limit = { n: a, off: b, s, e: last().e }; }
      n.e = last().e;
      return n;
    }
    function withs() {
      const s = need("WITH").s, rec = !!eat("RECURSIVE");
      const list1 = list(() => {
        const a = at().s, n = name(), cols = eat("(") ? list(() => name(true).v) : null;
        if (cols) need(")");
        need("AS");
        if (eat("NOT")) need("MATERIALIZED"); else eat("MATERIALIZED");
        need("(");
        const b = at().s, sel = select(), c = last().e;
        need(")");
        return { name: n.v, cols, sel, s: a, e: last().e, bs: b, be: c };
      });
      return { rec, list: list1, s, e: last().e };
    }

    // --- өзгертетін сөйлемдер
    const target = () => { const s = at().s; let n = name(true), schema = null; if (eat(".")) { schema = n.v; n = name(true); } const e = last().e, a = alias(); return { name: n.v, schema, as: a && a.v, s, e }; };
    const verb = () => { if (eat("OR")) return T[i++].u; return ""; };
    function change(w) {
      const s = at().s, k = T[i++].u, n = { k: k === "REPLACE" ? "insert" : k.toLowerCase(), s: w ? w.s : s, ks: s, with: w, or: k === "REPLACE" ? "REPLACE" : verb() };
      if (n.k === "insert") {
        need("INTO");
        n.t = target();
        if (eat("(")) { n.cols = list(() => name(true).v); need(")"); }
        if (eat("DEFAULT")) { need("VALUES"); n.dflt = true; } else { n.vs = at().s; n.sel = select(); n.ve = last().e; }
        while (at().t !== "end" && !op(";") && !kw("RETURNING")) { n.upsert = true; i++; }
      } else if (n.k === "delete") { need("FROM"); n.t = target(); } else {
        n.t = target();
        need("SET");
        n.set = list(() => { const a = at().s, cols = eat("(") ? list(() => name(true).v) : [name(true).v]; if (last().v !== ")" && cols.length > 1) need(")"); need("="); const x = expr(); return { cols, x, s: a, e: last().e }; });
        n.setS = n.set[0].s;
        if (kw("FROM")) { const a = T[i++].s; n.from = { x: from(), s: a, e: last().e }; }
      }
      if (n.k !== "insert" && kw("WHERE")) { const a = T[i++].s, x = expr(); n.where = { x, s: a, e: last().e }; }
      if (kw("RETURNING")) { n.ret = { s: at().s }; i++; list(column); n.ret.e = last().e; }
      n.e = last().e;
      return n;
    }
    function statement() {
      while (eat(";"));
      if (at().t === "end") return null;
      if (startsSelect() && at().u !== "WITH") return select();
      if (kw("WITH")) { const k = i, w = withs(); if (kw("INSERT", "REPLACE", "UPDATE", "DELETE")) return change(w); i = k; return select(); }
      if (kw("INSERT", "REPLACE", "UPDATE", "DELETE")) return change(null);
      return { k: "other", word: at().u, s: at().s, e: src.trimEnd().length };
    }
    const st = statement();
    if (st && st.k !== "other") { while (eat(";")); if (at().t !== "end") fail(); }
    return st;
  }

  /** Скрипттің сөйлемдері: [{ s, e, sql, word }]. Триггердің ішіндегі «;» бөлінбейді. */
  function split(src) {
    const out = [];
    let a = -1, trig = false, prev = null, first = [];
    for (const t of lex(src)) {
      if (t.t === "ws" || t.t === "cm") continue;
      if (t.v === ";" && t.t === "op" && !(trig && !(prev && prev.u === "END"))) { if (a >= 0) out.push([a, prev.e, first]); a = -1; trig = false; first = []; prev = null; continue; }
      if (a < 0) a = t.s;
      if (first.length < 4) { first.push(t.u); if (first[0] === "CREATE" && t.u === "TRIGGER") trig = true; }
      prev = t;
    }
    if (a >= 0) out.push([a, prev.e, first]);
    return out.map(([s, e, w]) => { const sql = src.slice(s, e); let word = w[0]; if (word === "WITH") { try { const p = parse(sql); word = p.k === "select" ? "SELECT" : p.k.toUpperCase(); } catch (x) { word = "SELECT"; } } return { s, e, sql, word }; });
  }


  // ---------- SQLite-пен сөйлесу ----------
  const CAP = 20000, SHOW = 60;   // бір кезеңде есептелетін және экранға шығатын жолдардың шегі
  /** Нәтиже: { cols, rows }. max-тан асса, қалғаны оқылмайды (more). */
  function ask(db, sql, max = CAP + 1) {
    const st = db.prepare(sql);
    try {
      const cols = st.getColumnNames(), rows = [];
      while (st.step()) { if (rows.length >= max) return { cols, rows, more: true }; rows.push(st.get()); }
      return { cols, rows, more: false };
    } finally { st.free(); }
  }
  const one = (db, sql) => ask(db, sql, 1).rows[0];
  class Stop extends Error { constructor(code, info) { super(code); this.code = code; this.info = info; } }

  // ---------- Мәндер ----------
  const hex = (b) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("").toUpperCase();
  const keyOf = (v) => (v === null || v === undefined ? "z" : typeof v === "number" || typeof v === "bigint" ? "n" + v : typeof v === "string" ? "s" + v : "b" + hex(v));
  const rowKey = (r) => r.map((v) => { const k = keyOf(v); return k.length + ":" + k; }).join("");
  /** Мәннің SQL-дағы жазылуы: 5, 'мәтін', NULL. */
  const lit = (v) => (v === null || v === undefined ? "NULL" : typeof v === "string" ? "'" + v.replace(/'/g, "''") + "'" : typeof v === "object" ? "x'" + hex(v) + "'" : num(v));
  /** Сан SQLite шығаратындай: 15 мәнді цифр. */
  const num = (v) => { if (typeof v !== "number") return String(v); if (Number.isInteger(v)) return Math.abs(v) < 1e21 ? String(v) : v.toExponential(); const s = String(+v.toPrecision(15)); return s; };

  // ---------- Ағашпен жүру ----------
  function kids(n) {
    switch (n.k) {
      case "or": case "and": case "row": return n.xs;
      case "not": case "null": case "paren": case "un": case "coll": case "cast": return [n.x];
      case "bin": return [n.a, n.b];
      case "between": return [n.x, n.lo, n.hi];
      case "like": return n.esc ? [n.a, n.b, n.esc] : [n.a, n.b];
      case "in": return [n.x, ...(n.xs || []), ...(n.args || [])];
      case "case": return [n.x, ...n.when.flat(), n.other].filter(Boolean);
      case "fn": return [...n.args, ...(n.order || []).map((o) => o.x), ...(n.filter ? [n.filter] : []), ...(n.over && n.over.part ? [...n.over.part, ...n.over.order.map((o) => o.x)] : [])];
      default: return [];
    }
  }
  /** Ішкі сұрауларға кірмейді: олар fn-ге sel өрісімен келеді. fn false қайтарса, тереңдемейді. */
  function walk(n, fn) { if (!n || fn(n) === false) return; kids(n).forEach((x) => walk(x, fn)); }
  const plain = (n) => { while (n.k === "paren") n = n.x; return n; };
  const isConst = (n) => { n = plain(n); return n.k === "lit" || (n.k === "un" && isConst(n.x)); };
  const isAgg = (n) => n.k === "fn" && !n.over && AGG.has(n.name) && !(/^(min|max)$/.test(n.name) && n.args.length !== 1);
  /** SELECT ағашындағы барлық өрнек пен ішкі сұрау. */
  function deep(sel, fn) {
    const ex = (n) => walk(n, (x) => { fn(x, sel); if (x.sel) deep(x.sel, fn); });
    if (sel.with) sel.with.list.forEach((c) => deep(c.sel, fn));
    for (const c of sel.cores) {
      if (c.k === "values") { c.rows.flat().forEach(ex); continue; }
      c.list.forEach((x) => x.x && ex(x.x));
      const src = (its) => its.forEach((it) => { fn(it.src, sel); if (it.src.k === "sub") deep(it.src.sel, fn); if (it.src.k === "group") src(it.src.items); (it.src.args || []).forEach(ex); if (it.on) ex(it.on); });
      if (c.from) src(c.from.x);
      for (const p of [c.where, c.having]) if (p) ex(p.x);
      if (c.group) c.group.x.forEach(ex);
      c.windows.forEach((w) => { w.w.part.forEach(ex); w.w.order.forEach((o) => ex(o.x)); });
    }
    if (sel.order) sel.order.x.forEach((o) => ex(o.x));
    if (sel.limit) { ex(sel.limit.n); if (sel.limit.off) ex(sel.limit.off); }
  }
  /** Мәтін бөлігі, ішінде ауыстырулар: [басы, соңы, жаңа мәтін]. */
  function cut(src, s, e, pat) {
    let out = "", i = s;
    for (const [a, b, t] of (pat || []).filter((p) => p[0] >= s && p[1] <= e).sort((x, y) => x[0] - y[0])) { if (a < i) continue; out += src.slice(i, a) + t; i = b; }
    return out + src.slice(i, e);
  }

  // ---------- Көздер: кесте, көрініс, CTE, ішкі сұрау ----------
  const RID = ["rowid", "_rowid_", "oid"];
  /** Уақытша кестеге көшірме: енді оның да жол нөмірі бар. */
  let temps = 0;
  function keep(W, sql) { const t = `temp."_wx_${++temps}"`; W.db.run(`CREATE TEMP TABLE ${t.slice(5)} AS SELECT * FROM (${sql}) LIMIT ${CAP + 1}`); return t; }
  function source(W, it, i) {
    const s = it.src, S = { i, name: s.k === "table" ? s.name : "", al: s.as || (s.k === "table" ? s.name : `_wx_s${i}`), given: !!s.as, kind: "table", ref: "", rid: "rowid", cols: [], pk: [], n: 0, s: s.s, e: s.e, data: new Map() };
    if (s.k === "group") throw new Stop("paren");
    if (s.k === "sub") {
      S.kind = "sub";
      S.sql = W.src.slice(s.sel.s, s.sel.e);
      S.ref = keep(W, S.sql);
    } else {
      const cte = !s.schema && !s.args && W.ctes.get(low(s.name));
      const info = cte ? null : s.args ? null : ask(W.db, `SELECT schema, type, wr FROM pragma_table_list WHERE lower(name) = ${lit(low(s.name))}${s.schema ? ` AND lower(schema) = ${lit(low(s.schema))}` : ""} ORDER BY schema = 'temp' DESC, schema = 'main' DESC`, 1).rows[0];
      if (cte) { S.kind = "cte"; S.ref = "temp." + Q(cte.name); S.name = cte.name; } else if (!info) { S.kind = "fn"; S.ref = keep(W, "SELECT * FROM " + W.src.slice(s.s, s.te)); } else {
        S.ref = Q(info[0]) + "." + Q(s.name);
        if (info[0] === "temp") S.kind = "cte";   // бөлек ашылған сұраудағы дайын CTE
        if (info[1] === "view") { S.kind = "view"; const v = one(W.db, `SELECT sql FROM ${Q(info[0])}.sqlite_schema WHERE type = 'view' AND lower(name) = ${lit(low(s.name))}`); S.sql = v ? viewBody(v[0]) : ""; S.ref = keep(W, "SELECT * FROM " + S.ref); } else if (info[2]) S.ref = keep(W, "SELECT * FROM " + S.ref);
      }
    }
    S.cols = ask(W.db, `SELECT * FROM ${S.ref} LIMIT 0`).cols;
    if (S.kind === "table") S.pk = ask(W.db, `SELECT name FROM pragma_table_info(${lit(S.name)}) WHERE pk > 0`).rows.map((r) => r[0]);
    S.rid = RID.find((r) => !S.cols.some((c) => same(c, r)));
    if (!S.rid) throw new Stop("rowid");
    S.id = Q(S.al) + "." + S.rid;
    S.n = one(W.db, `SELECT count(*) FROM ${S.ref}`)[0];
    if (S.n > CAP) throw new Stop("big", { n: S.n, name: S.name || S.al });
    return S;
  }
  const viewBody = (sql) => { const t = lex(sql).filter((x) => x.t !== "ws" && x.t !== "cm"), i = t.findIndex((x) => x.u === "AS"); return i < 0 ? "" : sql.slice(t[i + 1].s); };
  /** Экранға керек жолдардың мәндері. */
  function load(W, S, ids) {
    const want = [...new Set(ids)].filter((x) => x !== null && !S.data.has(x));
    for (let a = 0; a < want.length; a += 400) for (const r of ask(W.db, `SELECT ${S.rid}, * FROM ${S.ref} WHERE ${S.rid} IN (${want.slice(a, a + 400).join(",")})`).rows) S.data.set(r[0], r.slice(1));
  }
  /** FROM мәтіні: алғашқы k көз, әрқайсысы өз көшірмесімен. Шарттар оқушы жазғандай қалады. */
  function fromText(W, its, S, k = S.length) {
    let t = "";
    for (let i = 0; i < k; i++) {
      const it = its[i], ref = `${S[i].ref} AS ${Q(S[i].al)}`;
      t += i ? ` ${it.natural ? "NATURAL " : ""}${it.type} JOIN ${ref}${it.on ? ` ON ${W.src.slice(it.on.s, it.on.e)}` : it.using ? ` USING (${it.using.map(Q).join(", ")})` : ""}` : ref;
    }
    return t;
  }

  // ---------- Атауды табу ----------
  function names(W, c, its, S) {
    const shared = its.map((it, i) => (it.using ? it.using : it.natural ? S[i].cols.filter((x) => S.slice(0, i).some((p) => p.cols.some((y) => same(x, y)))) : []));
    const list = c.list || [];
    /** Баған сілтемесі -> { i: көз, c: баған нөмірі, name } не null. */
    function find(n) {
      const hit = [];
      S.forEach((s, i) => {
        if (n.table && !same(n.table, s.al)) return;
        const j = s.cols.findIndex((x) => same(x, n.name));
        if (j >= 0) hit.push({ i, c: j, name: s.cols[j] });
      });
      if (hit.length > 1 && !n.table) return hit[0];
      if (!hit.length && RID.includes(low(n.name))) { const i = S.findIndex((s) => !n.table || same(n.table, s.al)); if (i >= 0 && (n.table || S.length === 1)) return { i, c: -1, name: "rowid" }; }
      return hit[0] || null;
    }
    const alias = (n) => (n.k === "col" && !n.table ? list.findIndex((x) => x.as && same(x.as, n.name)) : -1);
    /** Өрнектің мәтіні: SELECT тізіміндегі атау оның өрнегіне ауысады (SQLite-та WHERE ішінде де жүреді). */
    function txt(n) {
      const pat = [];
      walk(n, (x) => { if (x.k === "col" && !x.table && !find(x)) { const j = alias(x); if (j >= 0) pat.push([x.s, x.e, "(" + W.src.slice(list[j].x.s, list[j].x.e) + ")"]); } });
      return cut(W.src, n.s, n.e, pat);
    }
    return { find, alias, txt, shared };
  }

  // ---------- Шарт ағашы: AND мен OR-дың әр бөлігі бөлек есептеледі ----------
  function condition(W, N, root, ex, inner) {
    const add = (sql) => ex.push(sql) - 1;
    const step = (n0) => {
      const n = plain(n0), o = { k: n.k, s: n.s, e: n.e, b: add(`NOT NOT (${N.txt(n)})`) };
      if (n.k === "and" || n.k === "or") { o.xs = n.xs.map(step); return o; }
      if (n.k === "not") { o.xs = [step(n.x)]; return o; }
      o.k = "leaf"; o.t = n.k; o.ops = [];
      const val = (x) => { if (!x || isConst(x)) return; const p = plain(x); if (p.k === "row") { p.xs.forEach(val); return; } o.ops.push({ s: x.s, e: x.e, c: add(`(${N.txt(p)})`), sub: p.k === "sub" ? inner(p, "scalar") : undefined }); };
      if (n.k === "bin") { o.op = n.op; val(n.a); val(n.b); } else if (n.k === "null") { o.neg = n.neg; val(n.x); } else if (n.k === "between") { o.neg = n.neg; val(n.x); val(n.lo); val(n.hi); } else if (n.k === "like") { o.neg = n.neg; o.op = n.op; val(n.a); val(n.b); } else if (n.k === "in") { o.neg = n.neg; val(n.x); if (n.sel) { o.sub = inner(n, "in"); o.q = [n.sel.s, n.sel.e]; } else (n.xs || []).forEach(val); } else if (n.k === "exists") { o.neg = n.neg; o.sub = inner(n, "exists"); o.q = [n.sel.s, n.sel.e]; o.c = add(`(SELECT count(*) FROM (${W.src.slice(n.sel.s, n.sel.e)}))`); } else o.ops.push({ s: n.s, e: n.e, c: add(`(${N.txt(n)})`), all: true });
      return o;
    };
    return step(root);
  }
  /** Қатарды (мәндер тізімі) шарт ағашына салып, жауапты бөліктерін табады. */
  const val = (o, r) => r[o.b];
  function blame(o, r) {
    const v = val(o, r);
    if (o.k === "leaf") return [o];
    if (o.k === "not") return blame(o.xs[0], r);
    if (o.k === "and") { if (v === 1) return o.xs.flatMap((x) => blame(x, r)); const zero = o.xs.filter((x) => val(x, r) === 0), bad = zero.length ? zero : o.xs.filter((x) => val(x, r) === null); return bad.flatMap((x) => blame(x, r)); }
    if (v === 1) return blame(o.xs.find((x) => val(x, r) === 1), r);
    return o.xs.filter((x) => v !== null || val(x, r) === null).flatMap((x) => blame(x, r));
  }

  // ---------- Ішкі сұраулар: әрқайсысы өз рентгенімен ашылады ----------
  /** Сыртқы сұрауға сілтейтін атаулар: SQLite-тың «no such column» жауабымен табылады. null - бөлек ашылмайды. */
  function outerRefs(W, sel) {
    const refs = [], pat = [], cols = [];
    deep(sel, (n) => { if (n.k === "col") cols.push(n); });
    for (let i = 0; i < 60; i++) {
      try { W.db.prepare(cut(W.src, sel.s, sel.e, pat)).free(); return refs; } catch (e) {
        const m = /no such column: (.+)$/.exec(e.message || "");
        if (!m) return null;
        const c = cols.find((n) => !pat.some((p) => p[0] === n.s) && low((n.table ? n.table + "." : "") + n.name) === low(m[1].replace(/["`[\]]/g, "")));
        if (!c) return null;
        pat.push([c.s, c.e, "NULL"]);
        const t = W.src.slice(c.s, c.e);
        refs.push({ s: c.s - sel.s, e: c.e - sel.s, t });
      }
    }
    return null;
  }
  function inside(W, kind, s, e, more) {
    const had = W.inner.find((x) => x.s === s && x.e === e);
    if (had) return had.id;
    const o = Object.assign({ id: W.inner.length, kind, s, e, sql: W.src.slice(s, e), setup: W.setup.slice() }, more);
    W.inner.push(o);
    return o.id;
  }
  /** Өрнек ішіндегі сұрау: дербес пе, әлде әр жол үшін қайта орындала ма. */
  function sub(W, n, kind) {
    const id = inside(W, kind, n.sel.s, n.sel.e), o = W.inner[id];
    if (o.refs === undefined) {
      o.refs = outerRefs(W, n.sel);
      if (o.refs && !o.refs.length) { const r = ask(W.db, o.sql, CAP); o.n = r.rows.length; o.cols = r.cols; if (kind === "scalar" && r.cols.length === 1) o.value = r.rows.length ? r.rows[0][0] : null; }
    }
    return id;
  }
  /** WITH: әр CTE бір рет есептеліп, өз атымен уақытша кестеге жазылады. */
  function withs(W, w) {
    let todo = w.list.slice();
    while (todo.length) {
      const wait = [];
      let err = null;
      for (const c of todo) {
        const self = c.sel.cores.length > 1 && refersTo(c.sel, c.name);
        const head = `${Q(c.name)}${c.cols ? "(" + c.cols.map(Q).join(", ") + ")" : ""}`;
        const sql = `CREATE TEMP TABLE ${Q(c.name)} AS WITH RECURSIVE ${head} AS (${W.src.slice(c.bs, c.be)}) SELECT * FROM ${Q(c.name)} LIMIT ${CAP + 1}`;
        try { W.db.run(`DROP TABLE IF EXISTS temp.${Q(c.name)}`); W.db.run(sql); } catch (e) { err = e; wait.push(c); continue; }
        const n = one(W.db, `SELECT count(*) FROM temp.${Q(c.name)}`)[0];
        const id = inside(W, self ? "rec" : "cte", c.bs, c.be, { name: c.name, cols: c.cols, n, self });
        W.setup.push(`DROP TABLE IF EXISTS temp.${Q(c.name)}`, sql);
        W.ctes.set(low(c.name), { name: c.name, id, n, rec: self });
        W.withs.push({ name: c.name, id, n, rec: self, s: c.s, e: c.e });
      }
      if (wait.length === todo.length) { if (wait.some((c) => refersTo(W.sel, c.name))) throw err; break; }   // еш жерде қолданылмаған CTE қатесі сұрауға әсер етпейді
      todo = wait;
    }
  }
  function refersTo(sel, name) { let hit = false; deep(sel, (n) => { if ((n.k === "table" && !n.schema && same(n.name, name)) || (n.k === "in" && n.tbl && same(n.tbl.v, name))) hit = true; }); return hit; }

  // ---------- Бір SELECT-тің есебі: әр кезеңнің жолдары, кілттері, мәндері ----------
  const tkey = (a) => a.map((x) => (x === null ? "-" : x)).join("|");
  function measure(W, c, sel, D) {
    let its = c.from ? c.from.x : [];
    while (its.length && its[0].src.k === "group" && !its[0].src.as) its = [...its[0].src.items, ...its.slice(1)];
    const S = [];
    its.forEach((it, i) => S.push(source(W, it, i)));
    if (S.some((s, i) => S.some((t, j) => j < i && same(s.al, t.al)))) throw new Stop("alias");
    const N = names(W, c, its, S), n = S.length, db = W.db, full = n ? " FROM " + fromText(W, its, S) : "", idl = n ? S.map((s) => s.id).join(", ") : "0", w0 = Math.max(1, n);
    const M = { its, S, N, c, T: [], refs: [] };
    const inner = (x, kind) => { const id = sub(W, x, kind), o = W.inner[id]; if (o.refs && o.refs.length && !M.refs.some((r) => r.id === id)) M.refs.push({ id, sql: o.refs.map((r) => `(${r.t})`) }); return id; };
    const own = (x) => walk(x, (y) => { if (y.sel) inner(y, y.k === "sub" ? "scalar" : y.k); });
    S.forEach((s) => { if (s.kind === "sub" || s.kind === "view") s.inner = s.kind === "sub" ? inside(W, "from", its[s.i].src.sel.s, its[s.i].src.sel.e, { name: s.given ? s.al : "", n: s.n }) : inside(W, "view", -1 - s.i, -1 - s.i, { name: s.name, n: s.n, sql: s.sql }); if (s.kind === "cte" && W.ctes.has(low(s.name))) s.inner = W.ctes.get(low(s.name)).id; });

    // FROM мен JOIN: әр қадамнан кейін қандай жұптар бар
    for (let k = 1; k <= n; k++) {
      const f = fromText(W, its, S, k), total = one(db, `SELECT count(*) FROM ${f}`)[0];
      if (total > CAP) throw new Stop("big", { n: total, step: k });
      const rows = ask(db, `SELECT ${S.slice(0, k).map((s) => s.id).join(", ")} FROM ${f}${k === 1 ? ` ORDER BY ${S[0].id}` : ""}`).rows;
      if (k > 1) { const pos = new Map(M.T[k - 2].map((t, i) => [t.k, i])), p = (r) => pos.get(tkey(r.slice(0, -1))) ?? 1e9; rows.sort((a, b) => p(a) - p(b) || (a[k - 1] ?? 1e15) - (b[k - 1] ?? 1e15)); }
      M.T.push(rows.map((r) => ({ k: tkey(r), ids: r })));
      if (its[k - 1].on) own(its[k - 1].on);
    }
    const all = M.all = n ? M.T[n - 1] : [{ k: "", ids: [] }];

    // WHERE: барлық жолға, бөлік-бөлікпен
    M.pass = all;
    if (c.where) {
      const ex = [], tree = condition(W, N, c.where.x, ex, inner), m = new Map();
      for (const r of ask(db, `SELECT ${idl}, ${ex.join(", ")}${full}`).rows) m.set(tkey(r.slice(0, n)), r.slice(w0));
      M.where = { tree, m };
      M.pass = all.filter((t) => m.get(t.k)[tree.b] === 1);
    }
    const whereT = c.where ? ` WHERE ${W.src.slice(c.where.x.s, c.where.x.e)}` : "", winT = c.window ? " " + W.src.slice(c.window.s, c.window.e) : "";

    // Шығатын бағандар
    const outs = M.outs = [];
    c.list.forEach((x, li) => {
      if (!x.star) { own(x.x); const p = plain(x.x), f = p.k === "col" ? N.find(p) : null; outs.push({ li, x: x.x, col: f, as: x.as, s: x.s, e: x.e }); return; }
      S.forEach((s, i) => { if (x.table && !same(x.table, s.al)) return; s.cols.forEach((h, j) => { if (!x.table && i && N.shared[i].some((y) => same(y, h))) return; outs.push({ li, star: true, col: { i, c: j, name: h }, s: x.s, e: x.e }); }); });
    });
    M.mapped = outs.length === D.cols.length;

    // ORDER BY: реттейтін мән шығатын баған ба, бөлек өрнек пе
    const text = (x) => W.src.slice(x.s, x.e), flat = (t) => low(t.replace(/\s+/g, ""));
    const term = (x0, order) => {
      let x = plain(x0);
      while (x.k === "coll") x = plain(x.x);
      if (x.k === "lit" && x.t === "num" && Number.isInteger(x.v) && x.v >= 1 && x.v <= outs.length) return x.v - 1;
      const a = N.alias(x);
      if (a >= 0 && (order || !N.find(x))) return outs.findIndex((o) => o.li === a);
      const f = x.k === "col" ? N.find(x) : null;
      return outs.findIndex((o) => (f && o.col ? o.col.i === f.i && o.col.c === f.c : o.x && flat(text(o.x)) === flat(text(x))));
    };
    M.order = sel && sel.order ? sel.order.x.map((o) => { own(o.x); return { x: o.x, t: text(o.x), desc: o.desc, nulls: o.nulls, out: term(o.x, true), s: o.s, e: o.e }; }) : [];

    // Агрегаттар мен терезе функциялары
    const aggs = M.aggs = [], wins = M.wins = [];
    const collect = (x) => walk(x, (y) => {
      if (isAgg(y)) { if (!aggs.some((a) => flat(a.t) === flat(text(y)))) aggs.push({ n: y, t: text(y), sql: N.txt(y), arg: y.args[0] || null }); return false; }
      if (y.k === "fn" && y.over && !wins.some((a) => flat(a.t) === flat(text(y)))) wins.push({ n: y, t: text(y), sql: N.txt(y) });
      return true;
    });
    c.list.forEach((x) => x.x && collect(x.x));
    if (c.having) collect(c.having.x);
    M.order.forEach((o) => collect(o.x));
    c.windows.forEach((w) => { w.w.part.forEach(collect); w.w.order.forEach((o) => collect(o.x)); });
    const spec = (o) => { if (!o.ref && !o.base) return o; const b = c.windows.find((w) => same(w.name, o.ref || o.base)); if (!b) return { part: [], order: [], frame: null }; const p = spec(b.w); return o.ref ? p : { part: p.part, order: o.order.length ? o.order : p.order, frame: o.frame || p.frame, s: o.s, e: o.e }; };
    wins.forEach((w) => { const o = spec(w.n.over); Object.assign(w, { part: o.part, ord: o.order, frame: o.frame, def: text(w.n.over), key: flat(o.part.map(text).join() + ";" + o.order.map((y) => text(y)).join() + ";" + (o.frame ? text(o.frame) : "")) }); });
    M.grouped = !!(c.group || c.having || aggs.length);

    const lst = W.src.slice(c.list[0].s, c.se), nOut = D.cols.length, ex = [], add = (t) => ex.push(t) - 1;
    const orderT = sel && sel.order ? " " + W.src.slice(sel.order.s, sel.order.e) : "";
    M.order.forEach((o) => { if (o.out < 0) o.c = add(`(${N.txt(o.x)})`); });
    const me = M.grouped ? `json_extract(json_group_array(json_array(${idl})), '$[0]')` : `json_array(${idl})`;   // min() болмайды: ол GROUP BY-да жоқ бағандардың мәнін өзгертеді
    wins.forEach((w) => {
      w.c = add(`(${w.sql})`);
      w.pc = w.part.map((x) => add(`(${N.txt(x)})`));
      w.oc = w.ord.map((o) => add(`(${N.txt(o.x)})`));
      w.framed = !/^(row_number|rank|dense_rank|ntile|percent_rank|cume_dist|lag|lead)$/.test(w.n.name);
      if (w.framed) w.fc = add(`json_group_array(${me}) OVER ${w.def}`);
    });

    if (!M.grouped) {
      const r = ask(db, `SELECT ${lst}, ${idl}${ex.length ? ", " + ex.join(", ") : ""}${full}${whereT}${winT}${orderT}`), off = r.cols.length - w0 - ex.length, m = new Map();
      if (off !== nOut) throw new Stop("cols");
      r.rows.forEach((x, i) => m.set(tkey(x.slice(off, off + n)), { v: x.slice(0, off), x: x.slice(off + w0), so: i }));
      M.P = M.pass.map((t) => { const y = m.get(t.k); if (!y) throw new Stop("rows"); return { k: t.k, v: y.v, x: y.x, so: y.so, m: [t.k] }; });
      if (m.size !== M.P.length) throw new Stop("rows");
      M.ex = ex;
      return refs();
    }

    // GROUP BY: топтың мүшелерін SQLite өзі айтады (json_group_array)
    M.keys = (c.group ? c.group.x : []).map((x0) => {
      const j = term(x0, false), x = plain(x0), byOut = j >= 0 && (x.k === "lit" || (N.alias(x) >= 0 && !N.find(x))), y = byOut ? outs[j].x || x0 : x0;
      own(y);
      const p = plain(y), col = byOut && outs[j].col ? outs[j].col : p.k === "col" ? N.find(p) : null;
      return { t: byOut && outs[j].as ? outs[j].as : text(y), full: text(y), sql: byOut && !outs[j].x ? S[outs[j].col.i] && Q(S[outs[j].col.i].al) + "." + Q(outs[j].col.name) : N.txt(y), col, out: j };
    });
    const isKey = (f, t) => M.keys.some((k) => (f && k.col ? k.col.i === f.i && k.col.c === f.c : flat(k.full) === flat(t)));
    const bares = M.bares = [];
    const loose = (x) => walk(x, (y) => {
      if (isAgg(y) || isKey(null, text(y))) return false;
      if (y.k !== "col") return true;
      const f = N.find(y) || null;
      if (f && !isKey(f, text(y)) && !bares.some((b) => b.col.i === f.i && b.col.c === f.c)) bares.push({ col: f, t: text(y), sql: Q(S[f.i].al) + "." + (f.c < 0 ? S[f.i].rid : Q(f.name)) });
      return true;
    });
    outs.forEach((o) => { if (o.star) { if (!isKey(o.col, "") && !bares.some((b) => b.col.i === o.col.i && b.col.c === o.col.c)) bares.push({ col: o.col, t: o.col.name, sql: Q(S[o.col.i].al) + "." + Q(o.col.name) }); } else loose(o.x); });
    if (c.having) loose(c.having.x);
    M.order.forEach((o) => { if (o.out < 0) loose(o.x); });

    const ex1 = [], a1 = (t) => ex1.push(t) - 1;
    M.keys.forEach((k) => { k.c = a1(`(${k.sql})`); });
    aggs.forEach((a) => { if (a.arg) { a.c = a1(`(${N.txt(a.arg)})`); const p = plain(a.arg); a.col = p.k === "col" ? N.find(p) : null; } if (a.n.filter) a.f = a1(`NOT NOT (${N.txt(a.n.filter)})`); });
    M.cells = new Map();
    if (ex1.length) for (const r of ask(db, `SELECT ${idl}, ${ex1.join(", ")}${full}${c.where ? ` WHERE ${N.txt(c.where.x)}` : ""}`).rows) M.cells.set(tkey(r.slice(0, n)), r.slice(w0));

    const ex3 = [], a3 = (t) => ex3.push(t) - 1, mem = `json_group_array(json_array(${n ? idl : ""}))`, groupT = c.group ? " " + W.src.slice(c.group.s, c.group.e) : "";
    M.keys.forEach((k) => { k.g = a3(`(${k.sql})`); });
    aggs.forEach((a) => { a.g = a3(`(${a.sql})`); });
    bares.forEach((b) => { b.g = a3(`(${b.sql})`); });
    const solo = aggs.filter((a) => /^(min|max)$/.test(a.n.name));
    M.top = solo.length === 1 ? solo[0].t : "";
    if (c.having) M.having = { tree: condition(W, N, c.having.x, ex3, inner) };
    const rr = M.refs.filter((r) => !r.done).map((r) => ({ id: r.id, at: r.sql.map(a3) }));
    const g = ask(db, `SELECT ${lst}, ${mem}${ex3.length ? ", " + ex3.join(", ") : ""}${full}${whereT}${groupT}${winT}`), go = g.cols.length - 1 - ex3.length, home = new Map();
    if (go !== nOut) throw new Stop("cols");
    M.groups = g.rows.map((r, i) => { const m = JSON.parse(r[go]).map(tkey), o = { k: "g" + i, m, x: r.slice(go + 1) }; m.forEach((k) => home.set(k, i)); return o; });
    M.home = home;
    if (M.groups.reduce((a, x) => a + x.m.length, 0) !== M.pass.length) throw new Stop("rows");
    M.kept = c.having ? M.groups.filter((x) => x.x[M.having.tree.b] === 1) : M.groups;
    const h = ask(db, `SELECT ${lst}, ${mem}${ex.length ? ", " + ex.join(", ") : ""}${full}${whereT}${groupT}${c.having ? ` HAVING ${W.src.slice(c.having.x.s, c.having.x.e)}` : ""}${winT}${orderT}`);
    const got = new Map();
    h.rows.forEach((r, i) => { const m = JSON.parse(r[go]); got.set(m.length ? home.get(tkey(m[0])) : 0, { v: r.slice(0, go), x: r.slice(go + 1), so: i }); });
    if (got.size !== M.kept.length) throw new Stop("rows");
    M.P = M.kept.map((o) => { const y = got.get(+o.k.slice(1)); if (!y) throw new Stop("rows"); return { k: o.k, v: y.v, x: y.x, so: y.so, m: o.m }; });
    M.ex = ex;
    M.refG = rr;
    return refs();

    /** Сыртқы жолға тәуелді ішкі сұраулар: әр жолдағы мәндері, сол жол үшін бөлек ашуға керек. */
    function refs() {
      M.refT = [];
      const list = M.refs.filter((r) => r.sql.length);
      if (list.length && n) {
        const q = [], pos = list.map((r) => ({ id: r.id, at: r.sql.map((t) => q.push(t) - 1) }));
        try { const m = new Map(); for (const r of ask(db, `SELECT ${idl}, ${q.join(", ")}${full}`).rows) m.set(tkey(r.slice(0, n)), r.slice(w0)); M.refT = pos.map((p) => ({ id: p.id, of: (k) => { const r = m.get(k); return r ? p.at.map((j) => r[j]) : null; } })); } catch (e) { M.refT = []; }
      }
      return M;
    }
  }

  // ---------- Көріністер: әр қадам - экранға шығатын дайын кесте ----------
  /** Көп жолдан көрсетілетіні: алдымен нәтижеге жеткендері, сосын бастапқылары. Реті сақталады, i - жалпы тізімдегі орны. */
  function pick(list, want, share = 0.75, max = SHOW) {
    if (list.length <= max) return list.map((x, i) => [x, i]);
    const yes = new Set();
    if (want) for (let i = 0; i < list.length && yes.size < max * share; i++) if (want.has(list[i].k)) yes.add(i);
    for (let i = 0; i < list.length && yes.size < max; i++) yes.add(i);
    return [...yes].sort((a, b) => a - b).map((i) => [list[i], i]);
  }
  const brief = (v) => (typeof v === "string" && v.length > 26 ? "'" + v.slice(0, 24).replace(/'/g, "''") + "…'" : lit(v));
  /** Шарттың мән қойылған түрі: grade = 7 -> 9 = 7. */
  function filled(W, o, r) {
    if (o.t === "exists") return `${o.neg ? "NOT " : ""}EXISTS (${r[o.c]} жол)`;
    if (o.ops.length === 1 && o.ops[0].all) return brief(r[o.ops[0].c]);
    const pat = o.ops.map((p) => [p.s, p.e, brief(r[p.c])]);
    if (o.q) pat.push([o.q[0], o.q[1], W.inner[o.sub].refs && !W.inner[o.sub].refs.length ? `${W.inner[o.sub].n} мән` : "…"]);
    return cut(W.src, o.s, o.e, pat).replace(/\s+/g, " ");
  }
  function verdict(W, tree, r) {
    const parts = tree.xs ? tree.xs : [tree], v = r[tree.b];
    return { v, parts: parts.map((p) => ({ v: r[p.b], t: p.k === "leaf" ? filled(W, p, r) : "" })), why: blame(tree, r).slice(0, 4).map((l) => ({ s: l.s, e: l.e, t: filled(W, l, r), v: r[l.b], k: l.t, neg: !!l.neg, op: l.op || "" })) };
  }
  const heads = (W, tree) => (tree.xs ? tree.xs : [tree]).map((p) => ({ s: p.s, e: p.e, t: W.src.slice(p.s, p.e) }));
  const tally = (list, f) => { const n = { yes: 0, no: 0, nul: 0 }; list.forEach((x) => { const v = f(x); n[v === 1 ? "yes" : v === 0 ? "no" : "nul"]++; }); return n; };

  /** Есептелген SELECT-ті қадамдарға айналдырады. fin - соңғы реттегі жолдар, lim - { off, n } не null. */
  function scenes(W, M, fin, tail, D) {
    const { S, its, c, N } = M, steps = W.steps, n = S.length, cutTo = tail.lim ? fin.slice(tail.lim.off, tail.lim.n < 0 ? undefined : tail.lim.off + tail.lim.n) : fin;
    const want = new Set(cutTo.slice(0, SHOW).flatMap((r) => (r.all || [r]).flatMap((x) => x.m.slice(0, 12))));
    const text = (x) => W.src.slice(x.s, x.e);
    const put = (o) => { steps.push(o); return o; };

    // Қай баған сұрауда қатысады
    const used = new Set(), use = (x) => walk(x, (y) => { if (y.k === "col") { const f = N.find(y); if (f) used.add(f.i + "." + f.c); } });
    M.outs.forEach((o) => { if (o.star) used.add(o.col.i + "." + o.col.c); else use(o.x); });
    for (const p of [c.where, c.having]) if (p) use(p.x);
    its.forEach((it, i) => { if (it.on) use(it.on); N.shared[i].forEach((h) => S.forEach((s, j) => { if (j <= i) { const q = s.cols.findIndex((y) => same(y, h)); if (q >= 0) used.add(j + "." + q); } })); });
    if (c.group) c.group.x.forEach(use);
    M.order.forEach((o) => use(o.x));
    M.wins.forEach((w) => { w.part.forEach(use); w.ord.forEach((o) => use(o.x)); });
    M.refs.forEach((r) => (W.inner[r.id].refs || []).forEach((x) => { const p = x.t.split(".").map((y) => bare(y.trim())), f = N.find({ k: "col", name: p[p.length - 1], table: p.length > 1 ? p[p.length - 2] : null }); if (f) used.add(f.i + "." + f.c); }));
    S.forEach((s, i) => { if (!s.cols.some((h, j) => used.has(i + "." + j))) used.add(i + "." + Math.max(0, s.cols.findIndex((h) => s.pk.includes(h)))); });

    // Әр деңгейде көрсетілетін жолдар
    const vis = [];
    for (let k = n, w = want; k >= 1; k--) { vis[k] = pick(M.T[k - 1], w, k === n ? 0.75 : 1); w = new Set(vis[k].map(([t]) => tkey(t.ids.slice(0, -1)))); }
    S.forEach((s, i) => load(W, s, vis.slice(i + 1).flatMap((v) => (v || []).map(([t]) => t.ids[i]))));
    const cols = (k) => S.slice(0, k).flatMap((s, i) => s.cols.map((h, j) => ({ id: i + "." + j, h, si: i, pk: s.pk.includes(h), used: used.has(i + "." + j), from: s.kind === "cte" ? "c" + j : s.kind === "sub" ? "o" + j : undefined })));
    const vals = (t, k) => S.slice(0, k).flatMap((s, i) => { const d = t.ids[i] === null || t.ids[i] === undefined ? null : s.data.get(t.ids[i]); return s.cols.map((_, j) => (d ? d[j] : null)); });
    const gone = (t) => { const a = t.ids.map((x, i) => (x === null ? i : -1)).filter((x) => x >= 0); return a.length ? a : undefined; };
    const row = (t, i, k, more) => Object.assign({ k: t.k, i, v: vals(t, k), nul: gone(t) }, more);
    const rel = (k, list, more) => ({ cols: cols(k), rows: list.map(([t, i]) => row(t, i, k, more ? more(t, i) : null)), n: 0 });
    M.src = S.map((s) => ({ al: s.al, name: s.name, kind: s.kind, given: s.given, n: s.n, inner: s.inner }));

    // --- FROM, JOIN. Жақшадағы сұрау алдымен өз қадамдарымен өтеді, жолдары содан шығады
    const born = S.map(() => null), origin = (i, id) => (born[i] ? born[i][id - 1] || [] : []);
    const ready = (i) => { const s = S[i]; if (s.kind === "sub") born[i] = nest(W, s.inner, s.given ? s.al : ""); else if (s.kind === "cte" && W.ctes.has(low(s.name))) { const w = W.ctes.get(low(s.name)), prev = W.steps.find((x) => x.with === w.name); if (prev) born[i] = prev.rel.rows.reduce((a, x) => { a[+x.k.split("w")[1] - 1] = [x.k]; return a; }, []); } };
    if (n) ready(0);
    if (n) { const r = rel(1, vis[1], (t) => ({ p: origin(0, t.ids[0]) })); r.n = S[0].n; put({ ph: "from", cl: "from0", view: "table", rel: r, n: r.n, src: M.src[0], say: { k: "from", src: M.src[0], n: r.n } }); }
    for (let k = 2; k <= n; k++) {
      const it = its[k - 1], s = S[k - 1], T = M.T[k - 1], L = M.T[k - 2], cl = "join" + (k - 1), type = it.type;
      ready(k - 1);
      const deg = new Map(), rdeg = new Map();
      T.forEach((t) => { const a = tkey(t.ids.slice(0, -1)), b = t.ids[k - 1]; const real = t.ids.slice(0, -1).some((x) => x !== null); if (real && b !== null) { deg.set(a, (deg.get(a) || 0) + 1); rdeg.set(b, (rdeg.get(b) || 0) + 1); } });
      const left = rel(k - 1, vis[k - 1], (t) => ({ m: deg.get(t.k) || 0 }));
      left.n = L.length;
      const rid = ask(W.db, `SELECT ${s.rid} FROM ${s.ref} ORDER BY ${s.rid}`).rows.map((r) => ({ k: r[0] })), rv = pick(rid, new Set(vis[k].map(([t]) => t.ids[k - 1])), 1);
      load(W, s, rv.map(([x]) => x.k));
      const right = { cols: cols(k).filter((x) => x.si === k - 1), rows: rv.map(([x, i]) => ({ k: "r" + x.k, i, p: origin(k - 1, x.k), v: s.data.get(x.k), m: rdeg.get(x.k) || 0 })), n: s.n };
      const links = vis[k].filter(([t]) => t.ids[k - 1] !== null && deg.has(tkey(t.ids.slice(0, -1)))).map(([t]) => [tkey(t.ids.slice(0, -1)), "r" + t.ids[k - 1]]);
      const pairs = [...deg.values()].reduce((a, b) => a + b, 0), loneL = L.length - deg.size, loneR = s.n - rdeg.size;
      const on = it.on ? text(it.on) : N.shared[k - 1].length ? N.shared[k - 1].map((h) => `${h} = ${h}`).join(" AND ") : "", many = [...deg.values()].some((x) => x > 1);
      const fact = { type, on, pairs, loneL, loneR, many, l: L.length, r: s.n, n: T.length, src: M.src[k - 1], free: !it.on && !N.shared[k - 1].length };
      const keyCols = new Set();
      if (it.on) walk(it.on, (y) => { if (y.k === "col") { const f = N.find(y); if (f) keyCols.add(f.i + "." + f.c); } });
      N.shared[k - 1].forEach((h) => { S.slice(0, k).forEach((q, i) => { const j = q.cols.findIndex((y) => same(y, h)); if (j >= 0) keyCols.add(i + "." + j); }); });
      put({ ph: "join", cl, view: "pair", left, right, links, keys: [...keyCols], n: T.length, src: M.src[k - 1], join: fact, say: { k: "pair", ...fact } });
      const r = rel(k, vis[k], (t) => { const a = tkey(t.ids.slice(0, -1)), p = []; if (t.ids.slice(0, -1).some((x) => x !== null)) p.push(a); if (t.ids[k - 1] !== null) p.push("r" + t.ids[k - 1]); return { p }; });
      r.n = T.length;
      put({ ph: "join", cl, view: "table", rel: r, n: r.n, join: fact, say: { k: "merge", ...fact } });
    }

    // --- WHERE
    let now = n ? vis[n] : [];
    const subs = (tree) => { const out = []; (function go(o) { if (o.xs) o.xs.forEach(go); else { if (o.sub !== undefined) out.push(o.sub); o.ops.forEach((p) => p.sub !== undefined && out.push(p.sub)); } })(tree); return [...new Set(out)].map((id) => ({ id, once: !!(W.inner[id].refs && !W.inner[id].refs.length), n: W.inner[id].n, value: W.inner[id].value, kind: W.inner[id].kind })); };
    if (M.where) {
      const { tree, m } = M.where, t0 = tally(M.all, (t) => m.get(t.k)[tree.b]), refs = new Map(M.refT.map((r) => [r.id, r.of]));
      const r = rel(n, now, (t) => ({ c: verdict(W, tree, m.get(t.k)) }));
      r.n = M.all.length;
      put({ ph: "where", cl: "where", view: "table", rel: r, cond: { heads: heads(W, tree), or: tree.k === "or" }, n: M.pass.length, say: { k: "test", ...t0, subs: subs(tree), of: "row" } });
      const vk = new Set(now.map(([t]) => t.k));
      now = pick(M.pass, new Set([...want, ...vk]));
      load0(now);
      const q = rel(n, now);
      q.n = M.pass.length;
      put({ ph: "where", cl: "where", view: "table", rel: q, n: q.n, say: { k: "kept", ...t0, of: "row" } });
      void refs;
    }
    function load0(list) { S.forEach((s, i) => load(W, s, list.map(([t]) => t.ids[i]))); }

    // --- GROUP BY, HAVING
    let base = null;   // топталғаннан кейінгі кесте
    if (M.grouped) {
      const gs = pick(M.groups, new Set(cutTo.slice(0, SHOW).flatMap((r) => (r.all || [r]).map((x) => x.k)))), order = new Map(gs.map(([g], i) => [g.k, i]));
      const extra = [];
      M.keys.forEach((k, j) => { if (!(k.col && k.col.c >= 0)) extra.push({ id: "k" + j, h: k.t, kind: "key", c: k.c }); });
      M.aggs.forEach((a, j) => { if (a.arg && !(a.col && a.col.c >= 0) && !isConst(a.arg)) extra.push({ id: "x" + j, h: text(a.arg), kind: "arg", c: a.c }); });
      const keyIds = M.keys.map((k, j) => (k.col && k.col.c >= 0 ? k.col.i + "." + k.col.c : "k" + j));
      if (n && c.group) {
        const mem = M.pass.map((t, i) => [t, i]).filter(([t]) => order.has("g" + M.home.get(t.k)));
        const sorted = mem.sort((a, b) => order.get("g" + M.home.get(a[0].k)) - order.get("g" + M.home.get(b[0].k)) || a[1] - b[1]);
        let show = sorted;
        if (sorted.length > SHOW) {   // әр топтан теңдей: үлкен топ кішісін ығыстырмайды
          let cap = SHOW;
          while (cap > 1 && gs.reduce((a, [g]) => a + Math.min(cap, g.m.length), 0) > SHOW) cap--;
          let spare = SHOW - gs.reduce((a, [g]) => a + Math.min(cap, g.m.length), 0);
          const per = new Map();
          show = sorted.filter(([t]) => { const g = M.home.get(t.k), a = (per.get(g) || 0) + 1; per.set(g, a); return a <= cap || (a === cap + 1 && spare-- > 0); }).slice(0, SHOW);
        }
        load0(show);
        const r = rel(n, show, (t) => ({ g: M.home.get(t.k), x: extra.map((x) => M.cells.get(t.k)[x.c]) }));
        r.cols.push(...extra.map((x) => ({ id: x.id, h: x.h, kind: x.kind, used: true })));
        r.rows.forEach((x) => { x.v.push(...x.x); delete x.x; });
        r.n = M.pass.length;
        put({ ph: "group", cl: "group", view: "table", rel: r, groups: gs.map(([g]) => ({ g: +g.k.slice(1), n: g.m.length, t: M.keys.map((k) => [k.t, g.x[k.g]]) })), marks: keyIds, n: M.groups.length, say: { k: "gather", keys: M.keys.map((k) => k.t), rows: M.pass.length, n: M.groups.length } });
      }
      const bn = M.bares.map((b) => ({ ...b, mixed: false }));
      // Топ ішінде мәні әртүрлі, бірақ GROUP BY-да жоқ баған: SQLite бір жолдың мәнін ғана алады
      if (M.bares.length && n) { const q = `SELECT ${M.bares.map((b) => `max(count(DISTINCT ${b.sql})) OVER ()`).join(", ")} FROM ${fromText(W, its, S)}${c.where ? ` WHERE ${N.txt(c.where.x)}` : ""}${c.group ? ` GROUP BY ${M.keys.map((k) => `(${k.sql})`).join(", ")}` : ""} LIMIT 1`; try { const r = one(W.db, q) || []; bn.forEach((b, j) => { b.mixed = r[j] > 1; }); } catch (e) { bn.forEach((b) => { b.mixed = false; }); } }
      M.P.forEach((x) => { const g = M.groups[+x.k.slice(1)]; M.outs.forEach((o, j) => { const b = o.col && bn.find((y) => y.col.i === o.col.i && y.col.c === o.col.c); if (b) g.x[b.g] = x.v[j]; }); });
      const gcols = [...M.keys.map((k, j) => ({ id: keyIds[j], h: k.col ? k.col.name : k.t, kind: "key", si: k.col ? k.col.i : undefined, used: true, at: k.g })), ...M.aggs.map((a, j) => ({ id: "a" + j, h: a.t, kind: "agg", used: true, at: a.g, from: a.arg ? (a.col && a.col.c >= 0 ? a.col.i + "." + a.col.c : "x" + j) : null })), ...bn.map((b) => ({ id: b.col.i + "." + b.col.c, h: b.col.name, kind: "bare", si: b.col.i, used: true, mixed: b.mixed, top: b.mixed && M.top ? M.top : undefined, at: b.g }))];
      const parts = (g) => M.aggs.map((a) => ({ t: a.t, f: a.n.name, dis: a.n.distinct, star: a.n.star, arg: a.arg ? text(a.arg) : "", vals: a.arg && n ? g.m.slice(0, SHOW).map((k) => { const z = M.cells.get(k); return a.f === undefined || z[a.f] === 1 ? z[a.c] : undefined; }) : null, out: a.f !== undefined }));
      const grow = ([g, i], more) => Object.assign({ k: g.k, i, g: +g.k.slice(1), size: g.m.length, v: gcols.map((x) => g.x[x.at]) }, more);
      const r = { cols: gcols, rows: gs.map((x) => grow(x, { p: x[0].m, parts: parts(x[0]) })), n: M.groups.length };
      const nulls = M.aggs.filter((a) => a.arg && !a.n.star && [...M.cells.values()].some((z) => z[a.c] === null)).map((a) => ({ t: a.t, arg: text(a.arg), n: M.pass.filter((t) => { const z = M.cells.get(t.k); return z && z[a.c] === null; }).length })).filter((x) => x.n);
      put({ ph: "group", cl: c.group ? "group" : "agg", view: "table", rel: r, n: M.groups.length, say: { k: "fold", aggs: M.aggs.map((a) => a.t), keys: M.keys.map((k) => k.t), one: !c.group, rows: M.pass.length, n: M.groups.length, nulls, mixed: bn.filter((b) => b.mixed).map((b) => ({ t: b.t, top: M.top })) } });
      let left = gs;
      if (M.having) {
        const { tree } = M.having, t0 = tally(M.groups, (g) => g.x[tree.b]);
        const q = { cols: gcols, rows: gs.map((x) => grow(x, { c: verdict(W, tree, x[0].x), parts: parts(x[0]) })), n: M.groups.length };
        put({ ph: "having", cl: "having", view: "table", rel: q, cond: { heads: heads(W, tree), or: tree.k === "or" }, n: M.kept.length, say: { k: "test", ...t0, subs: subs(tree), of: "group" } });
        left = pick(M.kept, new Set(gs.map(([g]) => g.k)));
        put({ ph: "having", cl: "having", view: "table", rel: { cols: gcols, rows: left.map((x) => grow(x, { parts: parts(x[0]) })), n: M.kept.length }, n: M.kept.length, say: { k: "kept", ...t0, of: "group" } });
      }
      base = { cols: gcols, rows: new Map(left.map((x) => [x[0].k, grow(x, { parts: parts(x[0]) })])), n: M.kept.length, list: left.map(([g]) => g.k) };
    } else {
      const r = rel(n, now);
      base = { cols: r.cols, rows: new Map(r.rows.map((x) => [x.k, x])), n: M.pass.length, list: r.rows.map((x) => x.k) };
    }

    // --- Терезе функциялары: бөлікке бөлініп, реттеледі, жанына мән жазылады
    const P = new Map(M.P.map((x) => [x.k, x])), groupsOf = [];
    M.wins.forEach((w) => { const g = groupsOf.find((x) => x.key === w.key); if (g) g.list.push(w); else groupsOf.push({ key: w.key, list: [w] }); });
    const wcols = [];
    groupsOf.forEach((G, gi) => {
      const w = G.list[0], plist = M.P.filter((x) => base.rows.has(x.k));
      const parts = new Map();
      M.P.forEach((x) => { const k = rowKey(w.pc.map((j) => x.x[j])); if (!parts.has(k)) parts.set(k, { i: parts.size, t: w.part.map((y, j) => [text(y), x.x[w.pc[j]]]), n: 0 }); parts.get(k).n++; });
      const pi = (x) => parts.get(rowKey(w.pc.map((j) => x.x[j]))).i;
      const rank = winOrder(M, w), sorted = plist.slice().sort((a, b) => pi(a) - pi(b) || rank.get(a.k) - rank.get(b.k));
      const oid = [...w.part.map((y, j) => [y, w.pc[j]]), ...w.ord.map((o, j) => [o.x, w.oc[j]])], add = [];
      const known = [...base.cols, ...wcols];
      const marks = oid.map(([y, at]) => { const id = colId(y, known); if (id) return id; const x = { id: "p" + gi + "." + at, h: text(y), kind: "arg", used: true, at }; add.push(x); return x.id; });
      const cells = (x) => [...base.rows.get(x.k).v, ...wcols.map((q) => x.x[q.at]), ...add.map((q) => x.x[q.at])];
      const label = { ph: "window", cl: G.list.some((x) => x.n.over.ref) && c.window ? "window" : "select" };
      const fns = G.list.map((x) => x.t), facts = { fns, part: w.part.map(text), ord: w.ord.map((o) => ({ t: text(o.x), desc: o.desc })), parts: parts.size, n: M.P.length, frame: w.frame ? text(w.frame) : "", names: G.list.map((x) => x.n.name), framed: G.list.some((x) => x.framed) };
      const plabels = [...parts.values()].map((p) => ({ g: p.i, n: p.n, t: p.t }));
      put({ ...label, view: "table", rel: { cols: [...known, ...add], rows: sorted.map((x, i) => ({ k: x.k, i, g: pi(x), v: cells(x), nul: base.rows.get(x.k).nul })), n: base.n }, groups: w.part.length ? plabels : null, marks, wide: true, n: M.P.length, say: { k: "part", ...facts } });
      const mine = G.list.map((q) => ({ id: "w" + M.wins.indexOf(q), h: q.t, kind: "win", used: true, at: q.c }));
      const fr = G.list.find((q) => q.framed), keyOfMe = (t) => { const z = tkey(JSON.parse(t)); return M.grouped ? (M.home.has(z) ? "g" + M.home.get(z) : "g0") : z; };
      put({ ...label, view: "table", rel: { cols: [...known, ...add, ...mine], rows: sorted.map((x, i) => ({ k: x.k, i, g: pi(x), v: [...cells(x), ...mine.map((q) => x.x[q.at])], nul: base.rows.get(x.k).nul, fr: fr && x.x[fr.fc] !== null ? JSON.parse(x.x[fr.fc]).map((t) => (typeof t === "string" ? keyOfMe(t) : tkeyG(t))) : undefined })), n: base.n }, groups: w.part.length ? plabels : null, marks, wide: true, n: M.P.length, say: { k: "win", ...facts } });
      wcols.push(...mine);
      base.list = sorted.map((x) => x.k);
      function tkeyG(t) { if (t === null) return "g0"; const z = tkey(t); return M.grouped ? "g" + M.home.get(z) : z; }
    });
    function winOrder(MM, w) {   // бөлік ішіндегі рет: SQLite-тың өзі берген мәндер бойынша
      const cmp = (a, b) => { for (let j = 0; j < w.oc.length; j++) { const x = a.x[w.oc[j]], y = b.x[w.oc[j]], o = w.ord[j], z = order2(x, y); if (z) { if ((x === null || y === null) && o.nulls) return (x === null) === (o.nulls === "FIRST") ? -1 : 1; return o.desc ? -z : z; } } return 0; };
      const list = MM.P.slice().sort((a, b) => cmp(a, b) || pos(a) - pos(b)), m = new Map(list.map((x, i) => [x.k, i]));
      function pos(x) { const rn = MM.wins.find((q) => q.key === w.key && q.n.name === "row_number"); return rn ? x.x[rn.c] : x.so; }
      return m;
    }
    /** Өрнек дайын бағанның өзі болса, соның нөмірі. */
    function colId(y, list) {
      const p = plain(y), f = p.k === "col" ? N.find(p) : null, t = low(text(p).replace(/\s+/g, ""));
      if (f && list.some((x) => x.id === f.i + "." + f.c)) return f.i + "." + f.c;
      const k = list.find((x) => x.h !== undefined && x.id[0] !== "p" && !/^\d/.test(x.id) && low(x.h.replace(/\s+/g, "")) === t);
      return k ? k.id : null;
    }

    // --- SELECT
    const known = [...base.cols, ...wcols], ocols = D.cols.map((h, j) => {
      const o = M.mapped ? M.outs[j] : null, id = o ? (o.star ? o.col.i + "." + o.col.c : colId(o.x, known)) : null;
      return { id: "o" + j, h, kind: "out", from: id && known.some((x) => x.id === id) ? id : null, si: o && o.col && !M.grouped ? o.col.i : undefined, used: true, t: o && o.x ? text(o.x) : "", s: o ? o.s : undefined, e: o ? o.e : undefined, as: o ? o.as : null };
    });
    const srcList = base.list.map((k) => P.get(k)), ordn = new Map(M.P.map((x, i) => [x.k, i]));
    const stay = new Set(ocols.map((o) => o.from).filter(Boolean)), lost = known.filter((x) => !stay.has(x.id)).length;
    if (n || M.grouped || !tail.quiet) put({ ph: "select", cl: "select", view: "table", rel: { cols: ocols, rows: srcList.map((x, i) => ({ k: x.k, i: M.wins.length ? i : ordn.get(x.k), v: x.v, p: n || M.grouped ? undefined : [] })), n: M.P.length }, n: M.P.length, say: { k: "select", keep: ocols.length, lost, calc: ocols.filter((o) => !o.from).length, as: ocols.filter((o) => o.as && o.from).length, star: c.list.length === 1 && !!c.list[0].star, empty: !n } });

    // --- DISTINCT
    if (c.distinct) {
      const sh = pick(tail.uniq, new Set(cutTo.slice(0, SHOW).map((x) => x.k)));
      put({ ph: "distinct", cl: "distinct", view: "table", rel: { cols: ocols, rows: sh.map(([x, i]) => ({ k: x.k, i, v: x.v, p: x.all.map((y) => y.k), dup: x.all.length })), n: tail.uniq.length }, n: tail.uniq.length, say: { k: "distinct", rows: M.P.length, n: tail.uniq.length } });
    }
    const keys = M.order.map((o) => ({ ...o, id: o.out >= 0 ? "o" + o.out : null }));
    finish(W, ocols, fin, keys, tail, D, (x) => keys.filter((o) => o.out < 0).map((o) => (x.x ? x.x[o.c] : null)));
  }
  const order2 = (a, b) => { const r = (v) => (v === null ? 0 : typeof v === "number" ? 1 : typeof v === "string" ? 2 : 3), x = r(a), y = r(b); if (x !== y) return x - y; if (x === 0) return 0; if (x === 2) return a < b ? -1 : a > b ? 1 : 0; return a < b ? -1 : a > b ? 1 : 0; };

  /** ORDER BY, LIMIT және дайын нәтиже: жай SELECT-ке де, UNION-ға да ортақ. */
  function finish(W, ocols, fin, keys, tail, D, hidden) {
    const steps = W.steps, lim = tail.lim, a = lim ? lim.off : 0, b = lim ? Math.max(a, lim.n < 0 ? fin.length : Math.min(fin.length, lim.off + lim.n)) : fin.length;
    const extra = keys.filter((o) => o.out < 0).map((o, j) => ({ id: "h" + j, h: o.t, kind: "sort", used: true })), marks = [];
    let h = 0;
    keys.forEach((o) => marks.push(o.out >= 0 ? "o" + o.out : "h" + h++));
    const sh = pick(fin, new Set(fin.slice(a, b).slice(0, SHOW).map((x) => x.k)));
    if (keys.length) steps.push({ ph: "order", cl: "order", view: "table", rel: { cols: [...ocols, ...extra], rows: sh.map(([x, i]) => ({ k: x.k, i, v: [...x.v, ...(extra.length ? hidden(x) : [])] })), n: fin.length }, marks, dirs: keys.map((o) => (o.desc ? "desc" : "asc")), n: fin.length, say: { k: "order", keys: keys.map((o) => ({ t: o.t, desc: o.desc })), n: fin.length, nul: fin.some((x) => keys.some((o, j) => (o.out >= 0 ? x.v[o.out] : hidden(x)[keys.slice(0, j).filter((q) => q.out < 0).length]) === null)) } });
    if (lim) steps.push({ ph: "limit", cl: "limit", view: "table", rel: { cols: ocols, rows: sh.map(([x, i]) => ({ k: x.k, i, v: x.v, out: i < a ? "skip" : i >= b ? "cut" : "" })), n: fin.length }, cut: [a, b], n: b - a, say: { k: "limit", off: a, n: b - a, rest: Math.max(0, fin.length - b), lim: lim.n, sorted: keys.length > 0 } });
    const end = pick(fin.slice(a, b), null);
    steps.push({ ph: "done", cl: "", view: "table", rel: { cols: ocols, rows: end.map(([x, i]) => ({ k: x.k, i, v: x.v })), n: b - a }, n: b - a, say: { k: "done", n: b - a, cols: ocols.length, sorted: keys.length > 0 } });
    void D;
  }

  // ---------- Есепті SQLite-тың тура нәтижесімен салыстыру ----------
  const soft = (r) => rowKey(r.map((v) => (typeof v === "number" && !Number.isInteger(v) ? +v.toPrecision(12) : v)));
  /** Өз жолдарымызды SQLite берген ретке қояды. Мәні не саны сәйкес келмесе - null: ондай сұрауды бөліп көрсетпейміз. */
  function align(R, F, D, lim, free) {
    if (R.length !== F.length) return null;
    const by = R.slice().sort((a, b) => a.so - b.so);
    const go = (key) => { const m = new Map(), out = []; by.forEach((r) => { const k = key(r.v); if (!m.has(k)) m.set(k, []); m.get(k).push(r); }); for (const f of F) { const q = m.get(key(f)); if (!q || !q.length) return null; const r = q.shift(); r.v = f; out.push(r); } return out; };
    const out = go(rowKey) || go(soft) || (free && free.length ? go((v) => soft(v.map((x, j) => (free.includes(j) ? null : x)))) : null);
    if (!out || !lim) return out;
    const a = lim.off, b = lim.n < 0 ? out.length : a + lim.n, mine = out.slice(a, b);
    if (mine.length !== D.length) return null;
    if (mine.every((r, i) => rowKey(r.v) === rowKey(D[i]))) return out;
    // Тең кілтті жолдардың ішінен LIMIT басқасын таңдауы мүмкін: SQLite таңдағаны алынады
    const rest = out.slice(), top = [];
    for (const d of D) { const j = rest.findIndex((r) => rowKey(r.v) === rowKey(d)); if (j < 0) return null; top.push(rest.splice(j, 1)[0]); }
    return [...rest.slice(0, a), ...top, ...rest.slice(a)];
  }

  // ---------- Ішкі сұраудың қадамдары негізгі тізімге кіреді ----------
  /** CTE мен FROM ішіндегі сұрау бөлек рентгеннен өтіп, қадамдары осы жерге қосылады. Қайтатыны: соңғы жолдарының кілттері (ретімен) не null. */
  function nest(W, id, name) {
    const item = W.inner[id], deep1 = W.deep || 0;
    if (deep1 > 2 || W.steps.length > 34 || item.shown || item.kind === "view") return null;
    const r = item.kind === "rec" ? rec(W.db, item) : xray(W.db, item.sql, { setup: item.setup, deep: deep1 + 1 });
    if (!r.ok || r.steps.length > 18 || r.steps.length + W.steps.length > 44) return null;
    item.shown = true;
    const at = W.scopes.length, pre = "n" + at + ":", mark = (x) => pre + x, end = r.steps.pop(), box = (s) => [name || "ішкі сұрау", ...(s || [])];
    W.scopes.push({ name, kind: item.kind, inner: r.inner, refs: r.refs || [], src: r.src }, ...(r.scopes || []));
    const re = (list) => list.forEach((x) => { x.k = pre + x.k; if (x.p) x.p = x.p.map(mark); if (x.fr) x.fr = x.fr.map(mark); });
    r.steps.forEach((s, i) => {
      s.sc = s.sc === undefined ? at : at + 1 + s.sc;
      s.in = box(s.in);
      s.cl = s.cl ? pre + s.cl : "";
      for (const v of [s.rel, s.left, s.right, s.top, s.low]) if (v) { if (!i) v.rows.forEach((x) => { x.p = x.p || []; }); re(v.rows); }
      if (s.links) s.links = s.links.map((l) => l.map(mark));
    });
    if (item.s >= 0) r.clauses.forEach((c) => W.sub.push({ ...c, id: pre + c.id, s: c.s + item.s, e: c.e + item.s, in: box(c.in) }));
    W.steps.push(...r.steps);
    re(end.rel.rows);
    return end.rel.rows.reduce((a, x) => { a[x.i] = [x.k]; return a; }, []);
  }

  // ---------- UNION, INTERSECT, EXCEPT ----------
  function compound(W, sel, F, D, lim) {
    const parts = sel.cores.map((c, i) => { const r = ask(W.db, W.src.slice(c.s, c.e)); if (r.more) throw new Stop("big", { n: CAP }); return { id: inside(W, "part", c.s, c.e, { n: r.rows.length }), cols: r.cols, rows: r.rows.map((v, j) => ({ k: `u${i}.${j}`, v })) }; });
    const ocols = D.cols.map((h, j) => ({ id: "o" + j, h, kind: "out", used: true }));
    const rel = (list, f) => ({ cols: ocols, rows: pick(list, null).map(([x, i]) => Object.assign({ k: x.k, i, v: x.v }, f ? f(x) : null)), n: list.length });
    let acc = parts[0].rows;
    W.steps.push({ ph: "part", cl: "part0", view: "table", rel: rel(acc), n: acc.length, inner: parts[0].id, say: { k: "side", i: 0, n: acc.length } });
    sel.ops.forEach((o, i) => {
      const R = parts[i + 1].rows, a = new Map(), b = new Map();
      acc.forEach((x) => { const k = rowKey(x.v); a.set(k, [...(a.get(k) || []), x]); });
      R.forEach((x) => { const k = rowKey(x.v); b.set(k, [...(b.get(k) || []), x]); });
      const mk = (x, all) => ({ k: `v${i}.${x.k}`, v: x.v, p: all.map((y) => y.k) });
      let out;
      if (o.op === "UNION ALL") out = [...acc, ...R].map((x) => mk(x, [x])); else if (o.op === "UNION") { const m = new Map([...a, ...b].map(([k]) => [k, [...(a.get(k) || []), ...(b.get(k) || [])]])); out = [...m.values()].map((l) => mk(l[0], l)); } else out = [...a].filter(([k]) => b.has(k) === (o.op === "INTERSECT")).map(([k, l]) => mk(l[0], [...l, ...(b.get(k) || [])]));
      const live = new Set(out.map((x) => x.p[0])), st = (x) => ({ st: live.has(x.k) ? "keep" : o.op === "UNION" ? "dup" : a.has(rowKey(x.v)) && b.has(rowKey(x.v)) && o.op === "INTERSECT" ? "dup" : "drop" });
      const fact = { op: o.op, l: acc.length, r: R.length, n: out.length };
      W.steps.push({ ph: "set", cl: "op" + i, view: "stack", top: rel(acc, st), low: rel(R, st), n: out.length, inner: parts[i + 1].id, say: { k: "stack", i: i + 1, ...fact } });
      W.steps.push({ ph: "set", cl: "op" + i, view: "table", rel: rel(out, (x) => ({ p: x.p })), n: out.length, say: { k: "set", ...fact } });
      acc = out;
    });
    acc.forEach((x, i) => { x.so = i; });
    const fin = align(acc, F.rows, D.rows, lim);
    if (!fin) throw new Stop("differs");
    const low1 = (t) => low(t.replace(/\s+/g, ""));
    const keys = (sel.order ? sel.order.x : []).map((o) => {
      let x = plain(o.x);
      while (x.k === "coll") x = plain(x.x);
      const t = W.src.slice(o.x.s, o.x.e);
      let out = x.k === "lit" && Number.isInteger(x.v) ? x.v - 1 : ocols.findIndex((q) => same(q.h, x.k === "col" ? x.name : t));
      if (out < 0) for (const c of sel.cores) if (c.k === "core") { out = c.list.findIndex((q) => (x.k === "col" && q.as && same(q.as, x.name)) || (q.x && low1(W.src.slice(q.x.s, q.x.e)) === low1(t))); if (out >= 0) break; }
      if (out < 0) throw new Stop("order");
      return { t, desc: o.desc, nulls: o.nulls, out };
    });
    finish(W, ocols, fin, keys, { lim }, D, () => []);
  }

  // ---------- Сұраудың бөліктері: жазылу реті мен орындалу реті ----------
  function clauses(W, sel) {
    const L = W.withs.map((w, i) => ({ id: "with" + i, s: i ? w.s : sel.with.s, e: w.e })).sort((a, b) => a.s - b.s).concat(W.sub), add = (id, s, e) => L.push({ id, s, e });
    if (sel.cores.length === 1 && sel.cores[0].k === "core") {
      const c = sel.cores[0];
      add("select", c.s, c.se);
      if (c.distinct) add("distinct", c.distinct.s, c.distinct.e);
      if (c.from) { let its = c.from.x; const g = its[0].src.k === "group"; if (g) its = [...its[0].src.items, ...its.slice(1)]; its.forEach((it, i) => add(i ? "join" + i : "from0", i ? it.ks : c.from.s, i ? it.e : it.src.e)); }
      if (c.where) add("where", c.where.s, c.where.e);
      if (c.group) add("group", c.group.s, c.group.e); else { const a = []; c.list.forEach((x) => x.x && walk(x.x, (y) => { if (isAgg(y)) a.push(y); })); if (a.length) add("agg", a[0].s, a[0].e); }
      if (c.having) add("having", c.having.s, c.having.e);
      if (c.window) add("window", c.window.s, c.window.e);
    } else { sel.cores.forEach((c, i) => add("part" + i, c.s, c.e)); sel.ops.forEach((o, i) => add("op" + i, o.s, o.e)); }
    if (sel.order) add("order", sel.order.s, sel.order.e);
    if (sel.limit) add("limit", sel.limit.s, sel.limit.e);
    const seen = [];
    W.steps.forEach((s) => { if (s.cl && !s.flat && !seen.includes(s.cl)) seen.push(s.cl); });
    L.forEach((x) => { const i = seen.indexOf(x.id); x.no = i < 0 ? 0 : i + 1; });
    return L.sort((a, b) => a.s - b.s || b.e - a.e);
  }

  // ---------- Бір сұраудың рентгені ----------
  function xray(db, src, opt = {}) {
    const W = { db, src, ctes: new Map(), withs: [], inner: [], setup: [...(opt.setup || [])], steps: [], sel: null, scopes: [], sub: [], deep: opt.deep || 0 };
    const out = { ok: false, why: "", sql: src, result: null, steps: [], clauses: [], inner: [], src: [], scopes: W.scopes };
    db.run("SAVEPOINT _wx");
    try {
      W.setup.forEach((s) => db.run(s));
      let D;
      try { D = ask(db, src); } catch (e) { out.error = String(e.message || e); return out; }
      out.result = { cols: D.cols, rows: D.rows.slice(0, 500), n: D.rows.length, more: D.more };
      try {
        const sel = W.sel = parse(src);
        if (!sel || sel.k !== "select") throw new Stop("kind");
        if (D.more) throw new Stop("big", { n: CAP });
        if (sel.with) withs(W, sel.with);
        W.withs.forEach((w, i) => {
          const from = nest(W, w.id, w.name), last = from && W.steps[W.steps.length - 1];
          const r = ask(db, `SELECT * FROM temp.${Q(w.name)}`, SHOW), cols = r.cols.map((h, j) => ({ id: "c" + j, h, kind: "src", used: true, from: last && last.rel && last.rel.cols[j] ? last.rel.cols[j].id : undefined }));
          W.steps.push({ ph: "with", cl: "with" + i, with: w.name, flat: !!from, in: from ? [w.name] : undefined, view: "table", inner: w.id, rel: { cols, rows: r.rows.map((v, j) => ({ k: `${i}w${j + 1}`, i: j, v, p: from ? from[j] || [] : [] })), n: w.n }, n: w.n, say: { k: "with", name: w.name, n: w.n, rec: w.rec } });
        });
        let lim = null, F = D;
        if (sel.limit) {
          const t = (x) => (x ? `CAST((${src.slice(x.s, x.e)}) AS INTEGER)` : "0"), [n, off] = one(db, `SELECT ${t(sel.limit.n)}, ${t(sel.limit.off)}`);
          lim = { n: n === null || n < 0 ? -1 : n, off: Math.max(0, off || 0) };
          F = ask(db, src.slice(0, sel.limit.s));
          if (F.more) throw new Stop("big", { n: CAP });
        }
        if (sel.cores.length > 1 || sel.cores[0].k === "values") compound(W, sel, F, D, lim); else {
          const M = measure(W, sel.cores[0], sel, D), tail = { lim, uniq: null };
          let R = M.P;
          if (sel.cores[0].distinct) { const m = new Map(); M.P.slice().sort((a, b) => a.so - b.so).forEach((r) => { const k = rowKey(r.v); if (!m.has(k)) m.set(k, { k: r.k, v: r.v, x: r.x, so: r.so, m: r.m, all: [] }); m.get(k).all.push(r); }); R = tail.uniq = [...m.values()]; }
          // GROUP BY-да жоқ бағанға SQLite топтың кез келген жолының мәнін береді: ол сұраудың жоспарына қарай өзгереді
          const loose = M.grouped ? M.outs.map((o, j) => (o.col && M.bares.some((b) => b.col.i === o.col.i && b.col.c === o.col.c) ? j : -1)).filter((j) => j >= 0) : [];
          const fin = align(R, F.rows, D.rows, lim, loose);
          if (!fin) throw new Stop("differs");
          scenes(W, M, fin, tail, D);
          out.src = M.src;
          out.refs = M.refT.map((r) => { const o = {}; W.steps.forEach((s) => (s.rel ? s.rel.rows : []).forEach((x) => { if (!(x.k in o)) { const v = r.of(x.k); if (v) o[x.k] = v; } })); return { id: r.id, of: o }; });
        }
        out.steps = W.steps;
        out.clauses = clauses(W, sel);
        out.ok = true;
      } catch (e) { out.why = e.code || (e.parse ? "parse" : "sql"); out.info = e.info; out.detail = String(e.message || e); if (!(e instanceof Stop) && !e.parse) out.trace = e.stack; }
      out.inner = W.inner.map((x) => ({ ...x }));
      return out;
    } finally { db.run("ROLLBACK TO _wx"); db.run("RELEASE _wx"); }
  }

  // ---------- Рекурсиялы CTE: айналым сайын жаңа жолдар ----------
  const LAPS = 9, WALK = 4000;
  function rec(db, item) {
    const src = item.sql, W = { db, src, inner: [], setup: [...item.setup], steps: [], withs: [], scopes: [] }, t = "temp." + Q(item.name);
    const out = { ok: false, why: "", sql: src, result: null, steps: W.steps, clauses: [], inner: W.inner, src: [], rec: item.name };
    db.run("SAVEPOINT _wx");
    try {
      W.setup.forEach((s) => db.run(s));
      const head = `WITH RECURSIVE ${Q(item.name)}${item.cols ? "(" + item.cols.map(Q).join(", ") + ")" : ""} AS (${src}) SELECT * FROM ${Q(item.name)} LIMIT `;
      const D = ask(db, head + (CAP + 1));
      out.result = { cols: D.cols, rows: D.rows.slice(0, 500), n: D.rows.length, more: D.rows.length > CAP };
      try {
        const sel = parse(src), hit = (c) => refersTo({ cores: [c] }, item.name), first = sel.cores.findIndex(hit);
        if (first < 1 || sel.order || !sel.cores.slice(first).every(hit)) throw new Stop("rec");
        const seed = src.slice(sel.cores[0].s, sel.cores[first - 1].e), turns = sel.cores.slice(first).map((c) => src.slice(c.s, c.e)), once = sel.ops[first - 1].op !== "UNION ALL";
        const cols = D.cols.map((h, j) => ({ id: "c" + j, h, kind: "src", used: true })), seen = new Set(), rows = [], laps = [];
        const push = (v, p, g) => { const k = rowKey(v); if (once && seen.has(k)) return; seen.add(k); rows.push({ k: "q" + rows.length, v, p, g }); laps[g].push(rows[rows.length - 1]); };
        laps.push([]);
        ask(db, seed).rows.forEach((v) => push(v, [], 0));
        db.run(`DROP TABLE IF EXISTS ${t}`);
        db.run(`CREATE TEMP TABLE ${Q(item.name)} AS ${head}0`);
        const lim = sel.limit ? one(db, `SELECT ${src.slice(sel.limit.n.s, sel.limit.n.e)}, ${sel.limit.off ? src.slice(sel.limit.off.s, sel.limit.off.e) : 0}`) : null, max = lim && lim[0] >= 0 ? lim[0] + lim[1] : Infinity;
        for (let g = 1; laps[g - 1].length && rows.length < Math.min(max, WALK); g++) {
          laps.push([]);
          for (const r of laps[g - 1]) {
            db.run(`DELETE FROM ${t}`);
            db.run(`INSERT INTO ${t} VALUES (${r.v.map(() => "?").join(", ")})`, r.v);
            for (const q of turns) for (const v of ask(db, q).rows) push(v, [r.k], g);
            if (rows.length >= Math.min(max, WALK)) break;
          }
        }
        if (rows.length > max) { rows.length = max; laps.forEach((l, g) => { laps[g] = l.filter((r) => +r.k.slice(1) < max); }); }
        while (laps.length > 1 && !laps[laps.length - 1].length && !laps[laps.length - 2].length) laps.pop();
        const real = lim ? D.rows : D.rows.slice(0, rows.length), more = rows.length >= WALK;
        if (!lim) {   // бір айналымның ішіндегі рет SQLite-тың жоспарына байланысты: өзінікін аламыз
          let a = 0;
          laps.forEach((l, g) => { const m = new Map(); l.forEach((r) => { const k = rowKey(r.v); if (!m.has(k)) m.set(k, []); m.get(k).push(r); }); laps[g] = real.slice(a, a + l.length).map((v) => (m.get(rowKey(v)) || []).shift()); if (laps[g].some((r) => !r)) throw new Stop("rec"); a += l.length; });
          rows.splice(0, rows.length, ...laps.flat());
        }
        const mine = lim ? rows.slice(lim[1]) : rows;
        if (real.length !== mine.length || (!more && !lim && D.rows.length !== rows.length) || mine.some((r, i) => rowKey(r.v) !== rowKey(real[i]))) throw new Stop("rec");
        const open = (name, sql, setup, n) => { W.inner.push({ id: W.inner.length, kind: "part", s: -1, e: -1, sql, setup, refs: [], n, name }); return W.inner.length - 1; };
        const seedId = open("бастапқы бөлік", seed, W.setup, laps[0].length);
        const shot = (g, upto) => { const list = rows.slice(0, upto), from = Math.max(0, list.length - SHOW); return { cols, rows: list.slice(from).map((r, i) => ({ k: r.k, i: from + i, v: r.v, p: r.g === g ? r.p : undefined, st: r.g === g ? "new" : r.g === g - 1 ? "use" : "", lap: r.g })), n: upto }; };
        let done = laps[0].length;
        W.steps.push({ ph: "seed", cl: "seed", view: "table", rel: shot(0, done), n: done, inner: seedId, say: { k: "seed", n: done } });
        const last = laps.length - 1;
        for (let g = 1; g <= last; g++) {
          const from = laps[g - 1].length, n = laps[g].length;
          done += n;
          if (last > LAPS + 2 && g > LAPS && g < last - 1) { if (g === LAPS + 1) W.steps.push({ ph: "turn", cl: "turn", view: "table", rel: null, n: 0, skip: true, say: { k: "skip", from: g, to: last - 2 } }); continue; }
          const inner = open(`${g}-айналым`, turns.join("\nUNION ALL\n"), [...W.setup, `DROP TABLE IF EXISTS ${t}`, `CREATE TEMP TABLE ${Q(item.name)} AS ${head}0`, ...(from ? [`INSERT INTO ${t} VALUES ${laps[g - 1].slice(0, 200).map((r) => `(${r.v.map(lit).join(", ")})`).join(", ")}`] : [])], n);
          W.steps.push({ ph: "turn", cl: "turn", view: "table", rel: shot(g, done), n: done, inner, say: { k: n ? "turn" : "stop", g, from, n } });
        }
        W.steps.forEach((s, i) => { if (s.skip) { s.rel = { ...W.steps[i + 1].rel, rows: W.steps[i + 1].rel.rows.map((r) => ({ ...r, st: "", p: undefined })) }; s.n = s.rel.n; } });
        const fin = lim ? rows.slice(lim[1]) : rows;
        W.steps.push({ ph: "done", cl: "", view: "table", rel: { cols, rows: fin.slice(0, SHOW).map((r, i) => ({ k: r.k, i, v: r.v, lap: r.g })), n: fin.length }, n: fin.length, say: { k: "recdone", n: fin.length, laps: laps.filter((l) => l.length).length, more } });
        out.clauses = [{ id: "seed", s: sel.cores[0].s, e: sel.cores[first - 1].e, no: 1 }, { id: "turn", s: sel.ops[first - 1].s, e: sel.cores[sel.cores.length - 1].e, no: 2 }];
        out.ok = true;
      } catch (e) { out.why = e.code || (e.parse ? "parse" : "sql"); out.detail = String(e.message || e); W.steps.length = 0; }
      return out;
    } catch (e) { out.error = String(e.message || e); return out; } finally { db.run("ROLLBACK TO _wx"); db.run("RELEASE _wx"); }
  }

  // ---------- INSERT, UPDATE, DELETE: алдымен және кейін ----------
  const tableNames = (db) => ask(db, "SELECT name FROM main.sqlite_schema WHERE type = 'table' AND rootpage > 0 AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\' ORDER BY rowid").rows.map((r) => r[0]);
  function snap(db, t) {
    const info = ask(db, `SELECT name, pk FROM pragma_table_xinfo(${lit(t)}) WHERE hidden IN (0, 2, 3)`).rows, cols = info.map((r) => r[0]), wr = one(db, `SELECT wr FROM pragma_table_list WHERE schema = 'main' AND name = ${lit(t)}`)[0];
    const rid = wr ? null : RID.find((r) => !cols.some((c) => same(c, r)));
    if (!wr && !rid) throw new Stop("rowid");
    const pk = info.filter((r) => r[1]).map((r) => r[0]), key = rid || `json_array(${pk.map(Q).join(", ")})`, r = ask(db, `SELECT ${key}, ${cols.map(Q).join(", ")} FROM main.${Q(t)} ORDER BY 1`);
    if (r.more) throw new Stop("big", { n: CAP, name: t });
    return { cols, pk, rows: new Map(r.rows.map((x) => [x[0], x.slice(1)])) };
  }
  function diff(a, b) {
    const add = [], del = [], upd = new Map();
    for (const [k, v] of b.rows) { const o = a.rows.get(k); if (!o) add.push(k); else { const c = v.map((x, j) => (keyOf(x) === keyOf(o[j]) ? -1 : j)).filter((j) => j >= 0); if (c.length) upd.set(k, c); } }
    for (const k of a.rows.keys()) if (!b.rows.has(k)) del.push(k);
    return { add, del, upd, n: add.length + del.length + upd.size };
  }
  function change(db, src, opt = {}) {
    const W = { db, src, ctes: new Map(), withs: [], inner: [], setup: [...(opt.setup || [])], steps: [], sel: { cores: [] }, scopes: [], sub: [], deep: 0 };
    const out = { ok: false, why: "", sql: src, result: null, steps: W.steps, clauses: [], inner: W.inner, src: [], dml: "", scopes: W.scopes };
    db.run("SAVEPOINT _wx");
    try {
      W.setup.forEach((s) => db.run(s));
      let st;
      try { st = parse(src); } catch (e) { out.why = "parse"; out.detail = e.message; }
      const tabs = tableNames(db), was = new Map();
      try { if (st) tabs.forEach((t) => was.set(t, snap(db, t))); } catch (e) { out.why = e.code || "sql"; st = null; }
      // Шартты жолдарға сөйлем орындалмай тұрғанда қолданып көреміз
      let test = null, from = null;
      const name = st && st.t ? tabs.find((t) => same(t, st.t.name)) : null;
      if (st && st.t) out.dml = st.k;
      if (st && name && !st.from && st.where) try {
        db.run("SAVEPOINT _wy");
        if (st.with) withs(W, st.with);
        const its = [{ src: { k: "table", name, as: st.t.as, s: st.t.s, e: st.t.e }, type: "" }], src1 = source(W, its[0], 0), N = names(W, {}, its, [src1]), ex = [], inner = (x, kind) => sub(W, x, kind);
        const tree = condition(W, N, st.where.x, ex, inner), m = new Map();
        for (const r of ask(db, `SELECT ${src1.id}, ${ex.join(", ")} FROM ${fromText(W, its, [src1])}`).rows) m.set(r[0], r.slice(1));
        test = { tree, m };
      } catch (e) { test = null; } finally { db.run("ROLLBACK TO _wy"); db.run("RELEASE _wy"); }
      let R;
      try { R = ask(db, src); } catch (e) { out.error = String(e.message || e); }
      if (R) out.result = { cols: R.cols, rows: R.rows.slice(0, 500), n: R.rows.length, more: R.more };
      if (!name || !was.has(name)) { if (!out.why) out.why = "kind"; return out; }
      const A = was.get(name), cols = A.cols.map((h, j) => ({ id: "0." + j, h, si: 0, pk: A.pk.includes(h), used: true })), al = (st.t.as || name);
      out.src = [{ al, name, kind: "table", given: !!st.t.as, n: A.rows.size }];
      const rel = (keys, val, more, n, want) => ({ cols, rows: pick(keys.map((k) => ({ k: String(k), id: k })), want).map(([x, i]) => Object.assign({ k: x.k, i, v: val(x.id) }, more ? more(x.id) : null)), n });
      const old = [...A.rows.keys()], B = out.error ? A : snap(db, name), d = diff(A, B), hit = new Set([...d.add, ...d.del, ...d.upd.keys()].map(String)), v0 = (k) => A.rows.get(k);
      const passed = test ? old.filter((k) => test.m.get(k) && test.m.get(k)[test.tree.b] === 1) : null, want = passed ? new Set([...passed.map(String), ...hit]) : hit;
      W.steps.push({ ph: "from", cl: "target", view: "table", rel: rel(old, v0, null, old.length, want), n: old.length, src: out.src[0], say: { k: "before", src: out.src[0], n: old.length } });
      if (test) {
        const t0 = tally(old, (k) => test.m.get(k)[test.tree.b]);
        W.steps.push({ ph: "where", cl: "where", view: "table", rel: rel(old, v0, (k) => ({ c: verdict(W, test.tree, test.m.get(k)) }), old.length, want), cond: { heads: heads(W, test.tree), or: test.tree.k === "or" }, n: passed.length, say: { k: "test", ...t0, subs: [], of: "row", dml: st.k } });
      } else if (st.k !== "insert" && !st.where && old.length) W.steps.push({ ph: "where", cl: "", view: "table", rel: rel(old, v0, () => ({ st: "hit" }), old.length, want), n: old.length, say: { k: "nowhere", dml: st.k, n: old.length } });
      if (out.error) { out.clauses = parts(); out.ok = true; W.steps.push({ ph: "stop", cl: "act", view: "table", rel: rel(old, v0, null, old.length, want), n: 0, say: { k: "error", msg: out.error, dml: st.k } }); return out; }
      const listed = st.cols || (st.k === "insert" ? B.cols : []), auto = B.cols.map((h, j) => (listed.some((c) => same(c, h)) ? -1 : j)).filter((j) => j >= 0), v1 = (k) => B.rows.get(k);
      // INSERT … SELECT: алдымен SELECT-тің өзі, шыққан жолдары кестеге барып қосылады
      if (st.k === "insert" && st.sel && st.sel.cores[0].k === "core" && !st.with) { const id = inside(W, "from", st.vs, st.ve, { name: "" }); W.inner[id].n = d.add.length; from = nest(W, id, "SELECT"); if (from && from.length !== d.add.length) from = null; }
      const union = [...new Set([...old, ...d.add])], more = (k) => (d.upd.has(k) ? { st: "upd", was: Object.fromEntries(d.upd.get(k).map((j) => [j, v0(k)[j]])) } : d.del.includes(k) ? { st: "gone" } : d.add.includes(k) ? { st: "new", auto: st.k === "insert" ? auto : undefined, p: from ? from[d.add.indexOf(k)] || [] : [] } : null);
      W.steps.push({ ph: "act", cl: "act", view: "table", rel: rel(union, (k) => (B.rows.has(k) ? v1(k) : v0(k)), more, union.length, hit), n: d.n, say: { k: "act", dml: st.k, or: st.or, ups: !!st.upsert, add: d.add.length, del: d.del.length, upd: d.upd.size, auto: d.add.length ? auto.map((j) => B.cols[j]) : [], set: st.set ? [...new Set(st.set.flatMap((x) => x.cols))] : [], same: passed ? passed.length - d.n : 0 } });
      const side = [];
      for (const t of tabs) {
        if (t === name) continue;
        const a = was.get(t), b = snap(db, t), x = diff(a, b);
        if (!x.n) continue;
        const cs = a.cols.map((h, j) => ({ id: "0." + j, h, si: 0, pk: a.pk.includes(h), used: true })), keys = [...new Set([...a.rows.keys(), ...x.add])], w = new Set([...x.add, ...x.del, ...x.upd.keys()].map(String));
        side.push(t);
        W.steps.push({ ph: "side", cl: "act", view: "table", src: { al: t, name: t, kind: "table", n: b.rows.size }, rel: { cols: cs, rows: pick(keys.map((k) => ({ k: `${t}:${k}`, id: k, w: String(k) })).map((y) => ({ ...y, k: y.w })), w).map(([y, i]) => { const k = y.id; return Object.assign({ k: `${t}:${k}`, i, v: b.rows.get(k) || a.rows.get(k), p: [] }, x.upd.has(k) ? { st: "upd", was: Object.fromEntries(x.upd.get(k).map((j) => [j, a.rows.get(k)[j]])) } : x.del.includes(k) ? { st: "gone" } : x.add.includes(k) ? { st: "new" } : null); }), n: keys.length }, n: x.n, say: { k: "side", t, add: x.add.length, del: x.del.length, upd: x.upd.size } });
      }
      const now = [...B.rows.keys()];
      W.steps.push({ ph: "done", cl: "", view: "table", src: out.src[0], rel: rel(now, v1, side.length ? () => ({ p: [] }) : null, now.length, hit), n: now.length, say: { k: "after", t: name, from: old.length, n: now.length, d: d.n, side } });
      out.clauses = parts();
      out.ok = true;
      return out;
      function parts() {
        const L = [{ id: "target", s: st.t.s, e: st.t.e }];
        if (st.where) L.push({ id: "where", s: st.where.s, e: st.where.e });
        if (st.k === "delete") L.push({ id: "act", s: st.ks, e: st.ks + 6 }); else if (st.k === "update") L.push({ id: "act", s: st.setS, e: st.set[st.set.length - 1].e }); else if (st.sel) L.push(from ? { id: "act", s: st.ks, e: st.t.s } : { id: "act", s: st.vs, e: st.ve });
        const seen = [];
        W.steps.forEach((s) => { if (s.cl && !seen.includes(s.cl)) seen.push(s.cl); });
        return L.concat(W.sub).map((x) => ({ ...x, no: seen.indexOf(x.id) + 1 })).sort((x, y) => x.s - y.s || y.e - x.e);
      }
    } finally { db.run("ROLLBACK TO _wx"); db.run("RELEASE _wx"); }
  }

  // ---------- Кестелер тізімі ----------
  function tables(db, max = SHOW) {
    const list = tableNames(db).map((name) => {
      const fk = ask(db, `SELECT "from", "table", "to" FROM pragma_foreign_key_list(${lit(name)})`).rows, cols = ask(db, `SELECT name, type, "notnull", dflt_value, pk FROM pragma_table_xinfo(${lit(name)}) WHERE hidden IN (0, 2, 3)`).rows.map((r) => { const f = fk.find((x) => same(x[0], r[0])); return { h: r[0], type: r[1], need: !!r[2], def: r[3], pk: r[4], fk: f ? f[1] + (f[2] ? "." + f[2] : "") : "" }; });
      return { name, n: one(db, `SELECT count(*) FROM ${Q(name)}`)[0], cols, rows: ask(db, `SELECT * FROM ${Q(name)} LIMIT ${max}`).rows };
    });
    const other = ask(db, "SELECT type, name, sql FROM sqlite_schema WHERE type IN ('view', 'index', 'trigger') AND sql IS NOT NULL ORDER BY rowid").rows.map((r) => ({ type: r[0], name: r[1], sql: r[2] }));
    return { list, other };
  }

  // ---------- «Индекс»: дерекқор файлының өз беттері оқылады ----------
  /** SQLite файлының B-ағашы. u - файл байттары, no - түбір бет. Әр бет: { no, lvl, leaf, kids: [бет], cells: [{ key, id }] }. */
  function btree(u, no, isIndex) {
    const P = (u[16] << 8 | u[17]) === 1 ? 65536 : u[16] << 8 | u[17], U = P - u[20], pages = new Map(), dec = new TextDecoder();
    const i2 = (o) => u[o] << 8 | u[o + 1], i4 = (o) => ((u[o] << 24) >>> 0) + (u[o + 1] << 16) + (u[o + 2] << 8) + u[o + 3];
    const vint = (o, b = u) => { let v = 0n, i = 0; for (; i < 8; i++) { v = v << 7n | BigInt(b[o + i] & 127); if (b[o + i] < 128) return [Number(BigInt.asIntN(64, v)), o + i + 1]; } v = v << 8n | BigInt(b[o + 8]); return [Number(BigInt.asIntN(64, v)), o + 9]; };
    function payload(o, n) {   // ұзын мән бірнеше бетке бөлінеді
      const X = isIndex ? ((U - 12) * 64 / 255 | 0) - 23 : U - 35, M = ((U - 12) * 32 / 255 | 0) - 23, K = M + (n - M) % (U - 4), here = n <= X ? n : K <= X ? K : M;
      const b = new Uint8Array(n);
      b.set(u.subarray(o, o + here));
      for (let got = here, p = here < n ? i4(o + here) : 0; p && got < n;) { const a = (p - 1) * P, k = Math.min(U - 4, n - got); b.set(u.subarray(a + 4, a + 4 + k), got); got += k; p = i4(a); }
      return b;
    }
    function record(b) {
      let [hl, o] = vint(0, b), at = hl;
      const out = [];
      while (o < hl) {
        let t;
        [t, o] = vint(o, b);
        const len = t < 5 ? t : t === 5 ? 6 : t === 6 || t === 7 ? 8 : t < 12 ? 0 : (t - 12) >> 1, d = b.subarray(at, at + len);
        at += len;
        if (t === 0) out.push(null); else if (t === 8 || t === 9) out.push(t - 8); else if (t === 7) out.push(new DataView(d.buffer, d.byteOffset, 8).getFloat64(0)); else if (t < 7) { let v = d[0] > 127 ? -1n : 0n; for (const x of d) v = v << 8n | BigInt(x); out.push(Number(BigInt.asIntN(64, v))); } else out.push(t & 1 ? dec.decode(d) : d.slice());
      }
      return out;
    }
    (function read(p, lvl) {
      const o = (p - 1) * P + (p === 1 ? 100 : 0), type = u[o], leaf = type > 8, n = i2(o + 3), g = { no: p, lvl, leaf, kids: [], cells: [] };
      pages.set(p, g);
      for (let i = 0; i < n; i++) {
        let c = (p - 1) * P + i2(o + (leaf ? 8 : 12) + i * 2), len, id;
        if (!leaf) { g.kids.push(i4(c)); c += 4; }
        if (type === 5) { [id] = vint(c); g.cells.push({ id }); continue; }
        [len, c] = vint(c);
        if (type === 13) { [id, c] = vint(c); g.cells.push({ id }); continue; }
        const r = record(payload(c, len));
        g.cells.push({ key: r[0], id: r[r.length - 1] });
      }
      if (!leaf) g.kids.push(i4(o + 8));
      g.kids.forEach((k) => read(k, lvl + 1));
    })(no, 0);
    return { root: no, pages, size: P, depth: 1 + Math.max(...[...pages.values()].map((x) => x.lvl)) };
  }
  /** Кестені толық қарау: беттердің оқылу реті. */
  const inOrder = (T, p = T.root) => { const g = T.pages.get(p); return [p, ...g.kids.flatMap((k) => inOrder(T, k))]; };
  /** Кестеден жол нөмірі бойынша іздеу: түбірден жапыраққа дейінгі беттер. */
  function byId(T, id) { const path = []; for (let p = T.root; ;) { const g = T.pages.get(p); path.push(p); if (g.leaf) return path; const i = g.cells.findIndex((c) => id <= c.id); p = g.kids[i < 0 ? g.kids.length - 1 : i]; } }
  /** Индекстен [lo, hi] аралығын іздеу. Әр қадам: { p: бет, i: табылған ұя }, hits - табылған жол нөмірлері. */
  function lookup(T, R) {
    const steps = [], hits = [], under = (k) => R.lo === undefined || k === null ? k === null && R.lo !== null : order2(k, R.lo) < 0 || (!R.loIn && order2(k, R.lo) === 0), over = (k) => R.hi !== undefined && (order2(k, R.hi) > 0 || (!R.hiIn && order2(k, R.hi) === 0));
    (function go(p) {   // true - аралық аяқталды
      const g = T.pages.get(p);
      let i = 0;
      while (i < g.cells.length && under(g.cells[i].key)) i++;
      steps.push({ p, i });
      for (; i <= g.cells.length; i++) {
        if (!g.leaf && go(g.kids[i])) return true;
        if (i === g.cells.length) return false;
        if (over(g.cells[i].key)) return true;
        hits.push(g.cells[i].id);
        steps.push({ p, i, hit: g.cells[i].id });
      }
      return false;
    })(T.root);
    return { steps, hits };
  }

  /** Сұраудағы индекс көмектесе алатын шарттар. */
  function targets(db, sql) {
    const out = [], real = new Map(tableNames(db).map((t) => [low(t), t])), sel = parse(sql);
    const colsOf = (t) => ask(db, `SELECT name FROM pragma_table_info(${lit(t)})`).rows.map((r) => r[0]);
    const add = (o) => { if (!out.some((x) => x.t === o.t && x.c === o.c && x.text === o.text)) out.push(o); };
    const scope = (its) => its.flatMap((it) => (it.src.k === "group" ? scope(it.src.items) : it.src.k === "table" && real.has(low(it.src.name)) ? [{ al: it.src.as || it.src.name, t: real.get(low(it.src.name)), cols: colsOf(it.src.name) }] : []));
    function look(where, L, how) {
      const col = (x) => { const p = plain(x); if (p.k !== "col") return null; const s = L.find((y) => (p.table ? same(y.al, p.table) : true) && y.cols.some((c) => same(c, p.name))); return s ? { t: s.t, al: s.al, c: s.cols.find((c) => same(c, p.name)) } : null; };
      const value = (x) => { try { const r = one(db, `SELECT ${sql.slice(x.s, x.e)}`); return r ? { v: r[0] } : null; } catch (e) { return null; } };
      const has = (x) => { let c = null; walk(x, (y) => { if (y.k === "col" && !c) c = col(y); }); return c; };
      const leaves = []; (function go(n) { n = plain(n); if (n.k === "and") n.xs.forEach(go); else leaves.push(n); })(where);
      for (const n of leaves) {
        const text = sql.slice(n.s, n.e);
        if (n.k === "bin" && /^(=|==|IS|<|>|<=|>=)$/.test(n.op)) {
          const a = col(n.a), b = col(n.b);
          if (a && b && n.op[0] === "=" && a.al !== b.al) { add({ ...b, how: "join", op: "=", text, other: a }); add({ ...a, how: "join", op: "=", text, other: b }); continue; }
          const [x, y, op] = a && !b ? [a, n.b, n.op] : b && !a ? [b, n.a, { "<": ">", ">": "<", "<=": ">=", ">=": "<=" }[n.op] || n.op] : [null];
          if (x) { const v = value(y); if (v) { add({ ...x, how, op: op === "==" || op === "IS" ? "=" : op, v: v.v, text }); continue; } }
        } else if (n.k === "between" && !n.neg) { const x = col(n.x), a = value(n.lo), b = value(n.hi); if (x && a && b) { add({ ...x, how, op: "between", v: a.v, w: b.v, text }); continue; } } else if (n.k === "null" && !n.neg) { const x = col(n.x); if (x) { add({ ...x, how, op: "=", v: null, text }); continue; } } else if (n.k === "in" && !n.neg && n.xs && n.xs.length) { const x = col(n.x), v = value(n.xs[0]); if (x && v) { add({ ...x, how, op: "=", v: v.v, text, many: n.xs.length }); continue; } }
        const x = has(n);
        if (x) add({ ...x, how, op: "", text, blocked: n.k === "or" ? "or" : n.k === "like" ? "like" : n.k === "not" || n.neg || /^(<>|!=|IS NOT)$/.test(n.op || "") ? "not" : "fn" });
      }
    }
    if (sel && sel.k === "select") deep(sel, (n) => { if (n && n.cores) return; }); 
    const each = (s, fn) => { const seen = new Set(); const go = (q) => { if (seen.has(q)) return; seen.add(q); q.cores.forEach((c) => c.k === "core" && fn(c)); deep(q, (n) => { if (n.k === "sub" && n.sel) go(n.sel); else if (n.sel && n.sel.cores) go(n.sel); }); if (q.with) q.with.list.forEach((c) => go(c.sel)); }; go(s); };
    const all = [];
    if (sel && sel.k === "select") each(sel, (c) => { if (!c.from) return; const L = scope(c.from.x); all.push(...L); c.from.x.forEach((it) => it.on && look(it.on, L, "join")); if (c.where) look(c.where.x, L, "where"); }); else if (sel && sel.t && real.has(low(sel.t.name))) { const L = [{ al: sel.t.as || sel.t.name, t: real.get(low(sel.t.name)), cols: colsOf(sel.t.name) }]; all.push(...L); if (sel.where) look(sel.where.x, L, "where"); }
    const rank = (x) => (x.blocked ? 2 : x.how === "join" ? 1 : 0);
    return { list: out.sort((a, b) => rank(a) - rank(b)), used: [...new Set(all.map((x) => x.t))] };
  }

  const plan = (db, sql) => ask(db, "EXPLAIN QUERY PLAN " + sql).rows.map((r) => ({ id: r[0], up: r[1], t: r[3] }));
  /** o: { sql, t, c, op, v, w, grow } - t берілмесе, бірінші сай шарт алынады. make(байт) - жаңа дерекқор ашады. */
  function indexView(db, make, o) {
    const T = targets(db, o.sql), names1 = tableNames(db);
    const out = { list: T.list, tables: [] };
    const nonkey = (t) => ask(db, `SELECT name, type, pk FROM pragma_table_info(${lit(t)})`).rows;
    out.tables = names1.map((t) => ({ t, cols: nonkey(t).map((r) => r[0]) }));
    let g = o.t ? { t: o.t, c: o.c, al: o.al, op: o.blocked ? "" : o.op || "=", v: o.v, w: o.w, how: o.how || "own", text: o.text, other: o.other, blocked: o.blocked } : T.list.find((x) => !x.blocked) || T.list[0];
    if (!g) { const t = T.used[0] || names1[0]; if (!t) return { ...out, why: "empty" }; const cs = nonkey(t), fk = ask(db, `SELECT "from" FROM pragma_foreign_key_list(${lit(t)})`).rows.map((r) => r[0]), c = cs.find((r) => fk.includes(r[0])) || cs.find((r) => !r[2]) || cs[0]; g = { t, c: c[0], op: "=", how: "own" }; }
    if (!names1.includes(g.t)) return { ...out, why: "empty" };
    const info = nonkey(g.t), create = one(db, `SELECT sql FROM sqlite_schema WHERE type = 'table' AND name = ${lit(g.t)}`)[0], n0 = one(db, `SELECT count(*) FROM ${Q(g.t)}`)[0], wr = one(db, `SELECT wr FROM pragma_table_list WHERE schema = 'main' AND name = ${lit(g.t)}`)[0];
    out.at = g;
    out.vals = ask(db, `SELECT DISTINCT ${Q(g.c)} FROM ${Q(g.t)} ORDER BY 1`, 200).rows.map((r) => r[0]);
    if (!n0 || wr) return { ...out, why: n0 ? "norowid" : "empty" };
    if (g.v === undefined) { const r = g.other ? one(db, `SELECT ${Q(g.other.c)} FROM ${Q(g.other.t)} WHERE ${Q(g.other.c)} IN (SELECT ${Q(g.c)} FROM ${Q(g.t)}) LIMIT 1`) : one(db, `SELECT ${Q(g.c)} FROM ${Q(g.t)} WHERE ${Q(g.c)} IS NOT NULL ORDER BY rowid LIMIT 1 OFFSET ${n0 >> 1}`); g.v = r ? r[0] : null; }
    if (g.other) out.times = one(db, `SELECT count(*) FROM ${Q(g.other.t)}`)[0];
    const pkAuto = info.filter((r) => r[2]).length === 1 && info.find((r) => r[2] && /^integer$/i.test(r[1])), alias = pkAuto ? pkAuto[0] : "";
    // Кестенің үлкейген көшірмесі: байланыстар мен кілттер жаңа мән алады, қалған бағандар қайталанады
    const grow = Math.max(1, Math.min(o.grow || 1, Math.floor(6000 / n0))), m = make();
    try {
      m.run("PRAGMA page_size = 512");
      m.run(create);
      const cs = info.map((r) => r[0]), ins = m.prepare(`INSERT INTO ${Q(g.t)} (rowid, ${cs.filter((c) => c !== alias).map(Q).join(", ")}) VALUES (${["?", ...cs.filter((c) => c !== alias).map(() => "?")].join(", ")})`);
      const fks = ask(db, `SELECT "from" FROM pragma_foreign_key_list(${lit(g.t)})`).rows.map((r) => r[0]), uniq = new Set(ask(db, `SELECT ii.name FROM pragma_index_list(${lit(g.t)}) AS il, pragma_index_info(il.name) AS ii WHERE il."unique"`).rows.map((r) => r[0]));
      const own = one(db, `SELECT ${cs.map((c) => `count(DISTINCT ${Q(c)}) * 10 > count(*) * 9`).join(", ")} FROM ${Q(g.t)}`);
      const list = ask(db, `SELECT rowid, ${cs.map(Q).join(", ")} FROM ${Q(g.t)} ORDER BY rowid`).rows, top = Math.max(...list.map((r) => r[0]));
      const step = cs.map((c, j) => (fks.includes(c) || uniq.has(c) || info[j][2] || own[j] ? Math.max(1, ...list.map((r) => (typeof r[j + 1] === "number" ? Math.ceil(r[j + 1]) : 1))) : 0));
      m.run("BEGIN");
      for (let k = 0; k < grow; k++) for (const r of list) ins.run([r[0] + k * top, ...cs.map((c, j) => [c, r[j + 1], j]).filter((x) => x[0] !== alias).map(([, v, j]) => (!k || !step[j] || v === null ? v : typeof v === "number" ? v + k * step[j] : typeof v === "string" ? `${v} ${k + 1}` : v))]);
      m.run("COMMIT");
      ins.free();
      const R = { "=": { lo: g.v, hi: g.v, loIn: 1, hiIn: 1 }, "<": { hi: g.v }, "<=": { hi: g.v, hiIn: 1 }, ">": { lo: g.v }, ">=": { lo: g.v, loIn: 1 }, between: { lo: g.v, hi: g.w, loIn: 1, hiIn: 1 } }[g.op];
      const cond = g.op === "between" ? `${Q(g.c)} BETWEEN ${lit(g.v)} AND ${lit(g.w)}` : g.op ? (g.v === null ? `${Q(g.c)} IS NULL` : `${Q(g.c)} ${g.op} ${lit(g.v)}`) : "", q = `SELECT * FROM ${Q(g.t)}${cond ? " WHERE " + cond : ""}`;
      out.n = n0 * grow;
      out.grow = grow;
      out.max = Math.floor(6000 / n0);
      out.q = q.replace(/"([a-z_]\w*)"/gi, "$1");
      out.plan0 = plan(m, q);
      const isPk = g.c === alias;
      if (!isPk) m.run(`CREATE INDEX _wx_ix ON ${Q(g.t)} (${Q(g.c)})`);
      out.plan1 = plan(m, q).map((x) => ({ ...x, t: x.t.replace(/_wx_ix/g, `${g.t}_${g.c}`) }));
      out.pk = isPk;
      const roots = Object.fromEntries(ask(m, "SELECT name, rootpage FROM sqlite_schema WHERE rootpage > 0").rows), u = m.export();
      const tab = btree(u, roots[g.t], false), ix = isPk ? null : btree(u, roots._wx_ix, true), used = ix && /USING (COVERING )?INDEX _wx_ix/.test(ask(m, "EXPLAIN QUERY PLAN " + q).rows.map((r) => r[3]).join());
      const page = (T1) => [...T1.pages.values()].map((p) => ({ no: p.no, lvl: p.lvl, leaf: p.leaf, n: p.cells.length, kids: p.kids, cells: p.cells.slice(0, 80).map((c) => (c.key === undefined ? [c.id] : [c.key, c.id])) }));
      const seen = (sql1) => { let k = 0; m.create_function("_wx_seen", (x) => { k += x === null ? 0 : 1; return 1; }); ask(m, sql1); return k; };
      const good = new Set();
      try { if (cond || g.text) ask(m, `SELECT rowid FROM ${Q(g.t)} AS ${Q(cond ? g.t : g.al || g.t)} WHERE ${cond || g.text}`).rows.forEach((r) => good.add(r[0])); } catch (e) { good.clear(); }   // шартта басқа кесте де бар
      out.hits = good.size;
      out.tab = { depth: tab.depth, pages: page(tab), order: inOrder(tab), root: tab.root };
      out.good = [...tab.pages.values()].filter((p) => p.leaf).map((p) => [p.no, p.cells.filter((c) => good.has(c.id)).length]).filter((x) => x[1]);
      out.seen0 = cond ? seen(`SELECT count(*) FROM ${Q(g.t)} WHERE CASE WHEN _wx_seen(rowid) THEN ${cond} END`) : out.n;
      if (cond) {
        const walk1 = [], fresh = new Set(), go = (tree, p, more) => { const k = tree + p; walk1.push({ tree, p, again: fresh.has(k), ...more }); fresh.add(k); };
        if (isPk) { const f = R.lo === undefined ? -Infinity : R.lo, ids = [...good].sort((a, b) => a - b); byId(tab, ids.length ? ids[0] : typeof f === "number" ? f : 0).forEach((p) => go("t", p, {})); ids.forEach((id) => { const p = byId(tab, id).pop(); if (walk1[walk1.length - 1].p !== p) go("t", p, { id }); else walk1[walk1.length - 1].id = id; }); } else {
          const L = lookup(ix, R);
          L.steps.forEach((s) => { if (s.hit === undefined) { go("i", s.p, { i: s.i }); return; } byId(tab, s.hit).forEach((p, j, a) => go("t", p, { id: s.hit, last: j === a.length - 1, from: s.p, i: s.i })); });
          out.ix = { depth: ix.depth, pages: page(ix), root: ix.root, used };
          out.found = L.hits.length;
        }
        out.walk = walk1.slice(0, 3000);
        out.read1 = fresh.size;
        out.seen1 = seen(`SELECT count(*) FROM ${Q(g.t)} WHERE ${cond} AND _wx_seen(rowid)`);
      } else if (ix) out.ix = { depth: ix.depth, pages: page(ix), root: ix.root, used: false };
      out.read0 = tab.pages.size;
      // Оқушының өз сұрауы: индекс қосылғанда жоспар өзгере ме
      db.run("SAVEPOINT _wx");
      try { out.mine0 = plan(db, o.sql); if (!isPk) db.run(`CREATE INDEX "${g.t}_${g.c}_wx" ON ${Q(g.t)} (${Q(g.c)})`); out.mine1 = plan(db, o.sql).map((x) => ({ ...x, t: x.t.replace(/_wx\b/g, "") })); } catch (e) { out.mine0 = out.mine1 = []; } finally { db.run("ROLLBACK TO _wx"); db.run("RELEASE _wx"); }
      out.ok = true;
      return out;
    } finally { m.close(); }
  }

  // ---------- Жеке ағын: ата бет жауап күтпей-ақ тоқтата алады ----------
  function serve(root) {
    const base = new Map();
    let ready = null;
    const sql = () => (ready = ready || (async () => { importScripts("../vendor/sqljs/sql-wasm.js"); return root.initSqlJs({ locateFile: (f) => new URL("../vendor/sqljs/" + f, root.location.href).href }); })());
    async function open(script) {
      const S = await sql();
      if (!base.has(script)) { const d = new S.Database(); d.run(script); if (base.size > 6) base.clear(); base.set(script, d.export()); d.close(); }
      const db = new S.Database(base.get(script));
      db.run("PRAGMA foreign_keys = " + (/^\s*PRAGMA\s+foreign_keys\s*=\s*(?:on|1)/im.test(script) ? "ON" : "OFF"));
      return [db, (b) => new S.Database(b)];
    }
    root.onmessage = async (e) => {
      const m = e.data;
      let db = null;
      try {
        if (m.op === "hello") { await sql(); root.postMessage({ id: m.id, r: true }); return; }
        const [d, make] = await open(m.script || "");
        db = d;
        root.postMessage({ id: m.id, r: answer(db, make, m) });
      } catch (x) { root.postMessage({ id: m.id, err: String((x && x.message) || x), at: x && x.at }); } finally { if (db) db.close(); }
    };
  }
  const quiet = /^(SELECT|VALUES|EXPLAIN|)$/, DML = /^(INSERT|UPDATE|DELETE|REPLACE)$/;
  /** Бір сұраққа жауап. m: { op, script: дерекқор, text: оқушы мәтіні, at: қай нұсқау, item, vals, o }.
      Таңдалған нұсқаудың алдындағылар орындалып қояды, сондықтан ол өз кезегіндегі дерекқорды көреді. */
  function answer(db, make, m) {
    const list = split(m.text || ""), last = (f) => { for (let i = list.length - 1; i >= 0; i--) if (f(list[i].word)) return i; return -1; };
    let at = m.at >= 0 && m.at < list.length ? m.at : last((w) => w === "SELECT" || w === "VALUES");
    if (at < 0) at = last((w) => DML.test(w));
    if (at < 0) at = list.length - 1;
    const head = { list: list.map((x) => ({ s: x.s, e: x.e, word: x.word })), at };
    for (let i = 0; i < at; i++) if (!quiet.test(list[i].word)) try { ask(db, list[i].sql, 1); } catch (e) { return { ...head, r: { ok: false, error: String(e.message || e), stop: i, sql: list[i].sql } }; }
    if (m.op === "tables") return { ...head, r: tables(db) };
    if (at < 0) return { ...head, r: { ok: false, why: "none", sql: "" } };
    const sql = list[at].sql, word = list[at].word;
    if (m.op === "index") return { ...head, r: quiet.test(word) || DML.test(word) ? indexView(db, make, { ...m.o, sql }) : { why: "kind" } };
    if (m.op === "inner") { const it = m.vals ? bind(m.item, m.vals) : m.item; return { r: it.kind === "rec" ? rec(db, it) : xray(db, it.sql, { setup: it.setup }) }; }
    const r = run(db, sql, {});
    if (r.why === "kind" && !DML.test(word)) {   // CREATE, DROP, PRAGMA …: нұсқаудан кейінгі кестелер
      const was = new Set(tableNames(db));
      r.word = word;
      try { const x = ask(db, sql); r.result = x.cols.length ? { cols: x.cols, rows: x.rows.slice(0, 500), n: x.rows.length } : null; const t = tables(db, 8); r.tables = t.list; r.fresh = t.list.filter((y) => !was.has(y.name)).map((y) => y.name); r.gone = [...was].filter((y) => !t.list.some((z) => z.name === y)); } catch (e) { r.error = String(e.message || e); }
    }
    return { ...head, r };
  }
  /** Сөйлемнің түріне қарай: SELECT - кезеңдер, өзгерту - алдымен және кейін. */
  function run(db, sql, opt) {
    let word = "";
    try { const p = parse(sql); word = p ? p.k : ""; } catch (e) { word = /^\s*(insert|update|delete|replace)\b/i.test(sql) ? "insert" : "select"; }
    return word === "insert" || word === "update" || word === "delete" ? change(db, sql, opt) : xray(db, sql, opt);
  }
  /** Сыртқы жолға тәуелді ішкі сұрау: сілтемелердің орнына сол жолдың мәндері жазылады. */
  const bind = (item, vals) => ({ ...item, sql: cut(item.sql, 0, item.sql.length, (item.refs || []).map((r, i) => [r.s, r.e, lit(vals[i])])), refs: [] });

  return { lex, parse, split, xray, rec, change, run, tables, indexView, btree, bind, answer, serve, ask, rowKey, keyOf, lit, num, CAP, SHOW };
});
