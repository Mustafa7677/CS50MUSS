/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* «Есеп талдау»: «Шешім фильмі» (бір жол келесі жолға айналады) және «Ретке келтір» (араласқан жолдарды жинау). Нұсқаулық: docs/MATH-TALDAU-FILM.md.
   1-4 бөлімдер DOM-сыз жұмыс істейді, оларды tests/academy/math_film.test.js тексереді:
   1 - KaTeX нәтижесінен формуланың ағашын құру; 2 - өрнекті санмен есептеу; 3 - екі жолдың таңбаларын сәйкестендіру; 4 - жолдардың тәуелділігі мен бөтен жол. */
(function () {
  "use strict";
  const HAS_DOM = typeof window !== "undefined" && typeof document !== "undefined";
  const KX = () => (HAS_DOM ? window.katex : require("../vendor/katex/katex.min.js"));

  /* =====================================================================
   *  1. Формуланың ағашы. KaTeX-тің екі нәтижесі де (браузердегі DOM, node-тағы виртуал ағаш) алдымен бір қарапайым пішінге келеді:
   *     { c: кластар, t: мәтін | null, k: балалары, n: түпкі түйін, top, h, mr: em өлшемдері }
   * ===================================================================== */
  const em = (s) => parseFloat(s) || 0;
  function fromDom(e) {
    if (e.nodeType === 3) return { c: "", t: e.data, k: [], n: e };
    if (e.nodeType !== 1) return null;
    const c = e.getAttribute("class") || "", st = e.style;
    if (e.localName === "svg") { const p = e.querySelector("path"); return { c: "svg", t: null, k: [], n: e, d: p ? p.getAttribute("d") : "" }; }
    const k = Array.from(e.childNodes, fromDom).filter(Boolean), one = k.length === 1 && k[0].t != null && !k[0].c;
    return { c, t: one ? k[0].t : null, k: one ? [] : k, n: one ? k[0].n : e, top: em(st.top), h: em(st.height), mr: em(st.marginRight) };
  }
  function fromTree(v) {
    const c = (v.classes || []).filter(Boolean).join(" "), st = v.style || {};
    if (v.children === undefined) return v.text === undefined ? null : { c, t: v.text, k: [], n: v, mr: em(st.marginRight) };
    if (v.children[0] && v.children[0].pathName !== undefined) return { c: "svg", t: null, k: [], n: v, d: v.children[0].alternate || v.children[0].pathName };
    const k = v.children.map(fromTree).filter(Boolean), one = k.length === 1 && k[0].t != null && !k[0].c;
    return { c, t: one ? k[0].t : null, k: one ? [] : k, n: one ? k[0].n : v, top: em(st.top), h: em(st.height), mr: em(st.marginRight) };
  }

  const has = (n, c) => (" " + n.c + " ").indexOf(" " + c + " ") >= 0;
  const SKIP = /(^| )(strut|vlist-s|nulldelimiter|fix|arraycolsep|pstrut)( |$)/;
  const find = (n, c) => { if (has(n, c)) return n; for (const q of n.k) { const r = find(q, c); if (r) return r; } return null; };
  const texts = (n, out) => { if (SKIP.test(n.c)) return out; if (n.t != null) out.push(n); else n.k.forEach((q) => texts(q, out)); return out; };
  /** Жапырақ: k - түрі, s - таңбасы, src - [{n, a, b}] осы таңбаны сызатын түйіндер (мәтін түйінінің a..b бөлігі). */
  const leaf = (k, s, nodes) => ({ k, s, c: [], src: nodes.map((n) => (n.src ? n : { n: n.n, a: 0, b: n.t == null ? -1 : n.t.length })) });

  /* Биік жақша - бір SVG қисық: таңбасын қисықтың басынан танимыз (KaTeX tallDelim) */
  const TALL = [[/^(M863,9|lparen)/, "("], [/^(M76,0|rparen)/, ")"], [/^(M403 1759|lbrack|lceil)/, "["], [/^(M347 1759|rbrack|rceil)/, "]"], [/^(M145 15|vert|doublevert)/, "∣"], [/^(M319 602|lfloor|rfloor)/, "⌊"]];
  const BRACE = { "⎧": "{", "⎨": "{", "⎩": "{", "⎫": "}", "⎬": "}", "⎭": "}", "⎪": "{", "⟨": "⟨", "⟩": "⟩" };
  const svgs = (n, out) => { if (n.c === "svg") out.push(n); else n.k.forEach((q) => svgs(q, out)); return out; };
  function delim(n) {
    const t = texts(n, []), g = svgs(n, []), all = t.concat(g), ch = t.length ? t.map((q) => BRACE[q.t] || q.t).find((q) => q !== "\u200b") : (TALL.find((r) => r[0].test(g[0] ? g[0].d : "")) || [0, "∣"])[1];
    return { s: ch, all: all.filter((q) => q.t !== "\u200b") };
  }

  /** vlist ұяшықтары: y - базалық сызықтан биіктігі (em). */
  function cells(n) {
    const t = has(n, "vlist-t") ? n : n.k.find((q) => has(q, "vlist-t")) || find(n, "vlist-t"), l = t && t.k[0] && t.k[0].k[0];
    if (!l) return [];
    return l.k.filter((q) => q.t != null || q.k.length).map((q) => { const p = q.k.find((r) => has(r, "pstrut")); return { y: -(q.top || 0) - (p ? p.h : 0), n: q }; });
  }

  const items = (n) => { const out = []; walk(n, out); return out; };
  const DIGIT = /[0-9]/, OPS = "+−±∓·⋅×÷:/∗∘∪∩∖⊕⊗∧∨";
  function symbol(n, out) {
    const s = n.t, put = (k, ch, a, b) => out.push(leaf(k, ch, [{ n: n.n, a, b, src: 1 }]));
    if (!s || s === "\u200b") return;
    if (has(n, "mspace") || /^[\s\u00a0]+$/.test(s)) { out.push({ k: "sp", w: .25 }); return; }
    const all = (k, q) => put(k, q || s, 0, s.length);
    if (has(n, "mop")) { all(has(n, "op-symbol") ? "big" : "fn"); return; }
    if (has(n, "mrel")) { all(s === ":" ? "op" : "rel"); return; }
    if (has(n, "mbin")) { all("op"); return; }
    if (/(^| )(mopen|mclose|mpunct)( |$)/.test(n.c)) {           // KaTeX көрші жақшаларды бір түйінге қосады: «{(»
      let a = 0;
      for (const ch of s) { put(ch === "!" ? "post" : ch === "?" ? "var" : has(n, "mpunct") ? "sep" : has(n, "mopen") ? "open" : "close", ch, a, a + ch.length); a += ch.length; }
      return;
    }
    if (/^[′‵]+$/.test(s)) { all("prime"); return; }
    const bold = /(^| )(mathbf|boldsymbol|textbf)( |$)/.test(n.c) ? "*" : "", chars = Array.from(s);
    for (let i = 0, a = 0; i < chars.length; i++) {
      let ch = chars[i], b = a + ch.length;
      if (DIGIT.test(ch)) while (i + 1 < chars.length && DIGIT.test(chars[i + 1])) { ch += chars[++i]; b++; }
      put(DIGIT.test(ch) ? "num" : OPS.includes(ch) ? "op" : /[∣∥|]/.test(ch) ? "vb" : /[%°!]/.test(ch) ? "post" : /[=<>≤≥≈≠∈→]/.test(ch) ? "rel" : /[,;]/.test(ch) ? "sep" : /[([{]/.test(ch) ? "open" : /[)\]}]/.test(ch) ? "close" : "var", bold + ch, a, b);
      a = b;
    }
  }

  function walk(n, out) {
    if (!n || SKIP.test(n.c)) return;
    if (n.t != null) { symbol(n, out); return; }
    if (n.c === "svg") { out.push(leaf("mark", "svg", [n])); return; }
    if (has(n, "mspace")) { out.push({ k: "sp", w: n.mr || 0 }); return; }
    if (has(n, "text")) {                                     // \text{…}: әр сөз - бір таңба
      let w = [];
      const flush = () => { if (w.length) out.push(leaf("txt", w.map((q) => q.t).join(""), w)); w = []; };
      texts(n, []).forEach((q) => { if (/^[\s\u00a0]+$/.test(q.t)) { flush(); out.push({ k: "sp", w: .25 }); } else w.push(q); });
      flush();
      return;
    }
    if (has(n, "mfrac")) {
      const cs = cells(n), bar = cs.find((q) => find(q.n, "frac-line")), rest = cs.filter((q) => q !== bar);
      out.push({ k: "frac", b: items(rest[0].n), a: rest[1] ? items(rest[1].n) : [], bar: bar ? leaf("bar", "—", [find(bar.n, "frac-line")]) : null });
      return;
    }
    if (has(n, "sqrt")) {
      const idx = n.k.find((q) => has(q, "root")), cs = cells(n.k.find((q) => has(q, "vlist-t"))), sign = cs.find((q) => find(q.n, "hide-tail")), body = cs.find((q) => q !== sign);
      out.push({ k: "root", idx: idx ? items(cells(idx)[0].n) : null, sign: leaf("surd", "√", svgs(sign.n, [])), body: items(body.n) });
      return;
    }
    if (has(n, "msupsub")) {
      const cs = cells(n), scr = { k: "scr", sup: null, sub: null };
      cs.forEach((q) => { const it = items(q.n); if (it.length) scr[cs.length > 1 ? (q === cs[0] ? "sub" : "sup") : q.y > 0 ? "sup" : "sub"] = it; });
      if (scr.sup || scr.sub) out.push(scr);
      return;
    }
    if (has(n, "op-limits")) {
      const cs = cells(n), i = cs.findIndex((q) => find(q.n, "mop")), it = items(cs[i].n);
      out.push({ k: "lim", op: it[0], rest: it.slice(1), lo: i > 0 ? items(cs[0].n) : null, hi: i + 1 < cs.length ? items(cs[i + 1].n) : null });
      return;
    }
    if (has(n, "mtable")) {
      const cols = n.k.filter((q) => /(^| )col-align/.test(q.c)).map((q) => cells(q).map((r) => items(r.n))), rows = [];
      cols.forEach((col, j) => col.forEach((cell, i) => { (rows[i] = rows[i] || [])[j] = cell; }));
      out.push({ k: "mat", rows, lines: n.k.filter((q) => has(q, "vertical-separator")).map((q) => leaf("mark", "|", [q])) });
      return;
    }
    if (has(n, "accent") || has(n, "accentunder")) {
      const cs = cells(n), m = cs.find((q) => find(q.n, "accent-body") || svgs(q.n, []).length) || cs[1], g = svgs(m.n, []), t = texts(m.n, []);
      out.push({ k: "acc", mark: leaf("mark", g.length ? "→" : t.map((q) => q.t).join(""), g.concat(t)), body: items(cs.find((q) => q !== m).n) });
      return;
    }
    if (has(n, "overline") || has(n, "underline")) {
      const cs = cells(n), l = cs.find((q) => find(q.n, "overline-line") || find(q.n, "underline-line"));
      out.push({ k: "acc", mark: leaf("mark", has(n, "overline") ? "‾" : "_", [find(l.n, "overline-line") || find(l.n, "underline-line")]), body: items(cs.find((q) => q !== l).n) });
      return;
    }
    if (/(^| )(hline|hdashline|vertical-separator|rule|fbox)( |$)/.test(n.c)) { out.push(leaf("mark", "|", [n])); return; }
    if (has(n, "rlap") || has(n, "vbox")) { const t = texts(n, []); if (t.length) out.push(leaf("rel", "/", t)); return; }   // \neq: сызықшасы бөлек таңба
    if (has(n, "delimsizing")) { const d = delim(n); out.push(leaf(/[([{⟨⌊]/.test(d.s) ? "open" : /[)\]}⟩]/.test(d.s) ? "close" : "vb", d.s, d.all)); return; }
    if (has(n, "minner") && n.k.length > 1 && has(n.k[0], "mopen") && has(n.k[n.k.length - 1], "mclose")) {   // \left … \right
      const edge = (q, k) => { if (has(q, "nulldelimiter")) return null; const d = delim(q); return leaf(k, d.s, d.all); }, body = [];
      n.k.slice(1, -1).forEach((q) => walk(q, body));
      out.push({ k: "lr", o: edge(n.k[0], "open"), z: edge(n.k[n.k.length - 1], "close"), body });
      return;
    }
    if (has(n, "mop") && !find(n, "msupsub") && !find(n, "op-symbol")) { const t = texts(n, []); out.push(leaf("fn", t.map((q) => q.t).join(""), t)); return; }
    if (has(n, "mrel") && find(n, "rlap")) {                  // ≠, ∉: сызықша мен белгі бірге қозғалады
      const t = texts(n, []);
      out.push(leaf("rel", t.length > 1 && t[1].t === "=" ? "≠" : t.map((q) => q.t).join(""), t));
      return;
    }
    n.k.forEach((q) => walk(q, out));
  }

  /* ---------- тізімді мағыналы ағашқа жинау: жақша, дәреже, функция, көбейтінді, қосынды, теңдік ---------- */
  const node = (k, o, c) => Object.assign({ k, c: c.filter(Boolean) }, o);
  const NIL = () => node("nil", {}, []);
  /** Жұп жақшаларды бір түйінге жинау; |x| - қабырғасы бірдей, сондықтан ашылуы мен жабылуы көршісінен танылады. */
  function fences(list) {
    const st = [[]], open = [], ends = (l) => { const q = l.filter((r) => r.k !== "sp"), p = q[q.length - 1]; return !!p && p.k !== "op" && p.k !== "rel" && p.k !== "sep"; };
    list.forEach((it) => {
      const cur = st[st.length - 1], o = open[open.length - 1], bar = it.k === "vb";
      if (it.k === "open" || (bar && !(o && o.s === it.s && ends(cur)))) { open.push(it); st.push([]); return; }
      if ((it.k === "close" || bar) && o) { st.pop(); open.pop(); st[st.length - 1].push({ k: "lr", o, z: it, body: cur }); return; }
      cur.push(it);
    });
    while (open.length) { const body = st.pop(), o = open.pop(); st[st.length - 1].push(o, ...body); }
    return st[0];
  }
  /** Ондық үтір: 2{,}5 - бір сан; 12\,000 - мыңдық топтар. */
  function numbers(list) {
    const out = [];
    for (let i = 0; i < list.length; i++) {
      const a = list[i], b = list[i + 1], c = list[i + 2], p = out[out.length - 1];
      if (a.k === "sep" && a.s === "," && p && p.k === "num" && b && b.k === "num" && !p.dec) { out[out.length - 1] = { k: "num", s: p.s + "," + b.s, c: [], src: p.src.concat(a.src, b.src), dec: 1 }; i++; continue; }
      if (a.k === "num" && b && b.k === "sp" && b.w > 0 && b.w < .2 && c && c.k === "num" && /^\d{3}$/.test(c.s) && /^\d{1,3}( \d{3})*$/.test(a.s)) { list = list.slice(); list[i + 2] = { k: "num", s: a.s + " " + c.s, c: [], src: a.src.concat(c.src) }; i++; continue; }
      out.push(a);
    }
    return out;
  }
  function scripts(list) {
    const out = [];
    list.forEach((it) => {
      const p = out[out.length - 1];
      if (it.k === "scr" && p && p.k !== "op" && p.k !== "rel" && p.k !== "sp" && p.k !== "sep") {
        const sup = it.sup && row(it.sup), sub = it.sub && row(it.sub), bar = p.k === "vb" ? p : p.k === "fence" && !p.o && p.z && /[∣\]]/.test(p.z.s) ? p.z : null;
        if (bar) {                                            // F(x)|_a^b: сызық алдындағы өрнекке қойылады
          const from = p.k === "vb" ? out.length - 1 : -1;
          let i = from;
          while (i > 0 && !/^(rel|sep)$/.test(out[i - 1].k) && !(isOp(out[i - 1], SIGN) && out[i - 2] && out[i - 2].k !== "op")) i--;
          const body = from < 0 ? p.body : from > 0 ? product(out.slice(i, from)) : NIL();
          out.length = from < 0 ? out.length - 1 : i;
          out.push(node("at", { body, bar, lo: sub, hi: sup }, [body.k === "nil" ? null : body, bar, sub, sup]));
          return;
        }
        out[out.length - 1] = p.k === "big" || p.k === "fn" ? { k: p.k + "s", op: p, lo: sub, hi: sup } : p.k === "bigs" || p.k === "fns" ? { k: p.k, op: p.op, lo: p.lo || sub, hi: p.hi || sup } : node("pow", { base: p, sup, sub }, [p, sub, sup]);
      } else if (it.k === "scr") { const sup = it.sup && row(it.sup), sub = it.sub && row(it.sub); out.push(node("pow", { base: NIL(), sup, sub }, [sub, sup])); }
      else if (it.k === "post" && p && p.c && p.k !== "op" && p.k !== "rel") out[out.length - 1] = node("post", { base: p, op: it }, [p, it]);
      else out.push(it);
    });
    return out;
  }
  /** Құрамдас бөліктерді (бөлшек, түбір, жақша…) түйінге айналдыру. */
  function solid(it) {
    if (it.k === "frac") { const a = row(it.a), b = row(it.b); return node("frac", { a, b, bar: it.bar }, [a, it.bar, b]); }
    if (it.k === "root") { const body = row(it.body), idx = it.idx && row(it.idx); return node("root", { body, idx, sign: it.sign }, [idx, it.sign, body]); }
    if (it.k === "lr") { const body = row(it.body); return node("fence", { o: it.o, z: it.z, body }, [it.o, body, it.z]); }
    if (it.k === "mat") { const rows = it.rows.map((r) => r.map((q) => row(q))); return node("mat", { rows }, rows.flat().concat(it.lines)); }
    if (it.k === "acc") { const body = row(it.body); return node("acc", { mark: it.mark, body }, [it.mark, body]); }
    if (it.k === "lim") { const lo = it.lo && row(it.lo), hi = it.hi && row(it.hi); return { k: it.op.k === "big" ? "bigs" : "fns", op: it.op, lo, hi }; }
    return it;
  }
  const SIGN = /^[+−±∓]$/, isOp = (it, re) => it.k === "op" && re.test(it.s), INT = /^[∫∬∭∮∯]$/;
  const isBig = (it) => it.k === "big" || it.k === "bigs", bigOf = (it) => (it.k === "big" ? it : it.op);
  const row = (list) => clauses(scripts(fences(numbers(list)).map(solid)));

  function clauses(list) {                                    // бөлгіштер: үтір, \quad, ⇒, сөз
    const parts = [];
    let cur = [];
    const cut = (s) => { if (cur.some((q) => q.k !== "sp")) parts.push(equation(cur)); cur = []; if (s) parts.push(s); };
    list.forEach((it) => { if (it.k === "sep" || it.k === "txt" || (it.k === "rel" && /^[⇒⇔⟹⟺⟸]$/.test(it.s))) cut(it); else if (it.k === "sp" && it.w >= .9) cut(); else cur.push(it); });
    cut();
    return !parts.length ? NIL() : parts.length === 1 ? parts[0] : node("list", {}, parts);
  }
  function equation(list) {
    const c = [];
    let cur = [];
    const side = () => c.push(cur.some((q) => q.k !== "sp") ? sum(cur) : NIL());
    list.forEach((it) => { if (it.k === "rel") { const p = c[c.length - 1]; if (!cur.some((q) => q.k !== "sp") && p && p.k === "rel") { p.s += it.s; p.src = p.src.concat(it.src); return; } side(); c.push(it); cur = []; } else cur.push(it); });
    side();
    return c.length === 1 ? c[0] : node("eq", {}, c);
  }
  /** Интегралдың әсер ету аймағы dx-ке дейін созылады: ішіндегі «+» қосындыны бөлмейді. Қайтарады: соңғы индекс не -1. */
  const isD = (it, nx) => it.k === "var" && /^\*?[d∂]$/.test(it.s) && nx && (nx.k === "var" || nx.k === "pow");
  const topD = (it) => it.k === "frac" && it.a.c.some((q, i, l) => q.k === "diff" || isD(q, l[i + 1]) || (q.c && q.c.some((r, j, m) => r.k === "diff" || isD(r, m[j + 1]))));
  function scope(list, i) {
    let need = 0;
    for (let j = i; j < list.length; j++) {
      const it = list[j];
      if (isBig(it) && INT.test(bigOf(it).s)) need += { "∬": 2, "∭": 3 }[bigOf(it).s] || 1;
      else if (it.k === "rel" || it.k === "sep") return -1;
      else if (isD(it, list[j + 1])) { need--; j++; if (need <= 0) return j; }
      else if (topD(it)) { need--; if (need <= 0) return j; }
    }
    return -1;
  }
  function sum(list) {
    const terms = [];
    let sg = null, cur = [], end = -1;
    const flush = () => {
      const body = cur.some((q) => q.k !== "sp") ? product(cur) : null;
      if (sg) terms.push(node("term", { sg, body: body || NIL() }, [sg, body])); else if (body) terms.push(body);
      sg = null; cur = [];
    };
    list.forEach((it, i) => {
      if (i > end && isBig(it) && INT.test(bigOf(it).s)) end = Math.max(end, scope(list, i));
      const last = cur.filter((q) => q.k !== "sp").pop();
      if (i > end && isOp(it, SIGN) && !(last && last.k === "op")) { flush(); sg = it; } else cur.push(it);
    });
    flush();
    return !terms.length ? NIL() : terms.length === 1 ? terms[0] : node("sum", {}, terms);
  }
  function product(list) {
    const c = [], eat = [];
    let i = 0;
    const push = (it) => c.push(it);
    while (i < list.length) {
      const it = list[i];
      if (it.k === "sp") { i++; continue; }
      if (it.k === "op" && SIGN.test(it.s)) {                 // «2·−3»: таңба келесі көбейткішке тиесілі
        const rest = product(list.slice(i + 1));
        push(node("term", { sg: it, body: rest }, [it, rest]));
        break;
      }
      if (isBig(it) || it.k === "fns" || it.k === "fn") {
        const op = it.op || it, name = op.s, lo = it.lo || null, hi = it.hi || null;
        if (INT.test(name)) {
          const e = scope(list, i), inner = list.slice(i + 1, e < 0 ? list.length : e + 1), dv = [];
          let m = inner.length;
          const own = { "∬": 2, "∭": 3 }[name] || 1;
          if (e >= 0) while (dv.length < own && m >= 2 && isD(inner[m - 2], inner[m - 1])) { dv.unshift(node("diff", { v: inner[m - 1] }, [inner[m - 2], inner[m - 1]])); m -= 2; while (m && inner[m - 1].k === "sp") m--; }
          const core = inner.slice(0, m), body = core.some((q) => q.k !== "sp") ? sum(core) : NIL();
          push(node("int", { op, lo, hi, body, dv }, [op, lo, hi, body.k === "nil" ? null : body].concat(dv)));
          i = e < 0 ? list.length : e + 1;
          continue;
        }
        if (isBig(it) || /^(lim|max|min|sup|inf)$/.test(name)) {
          const rest = list.slice(i + 1), body = rest.some((q) => q.k !== "sp") ? product(rest) : NIL();
          push(node("big", { op, lo, hi, body }, [op, lo, hi, body.k === "nil" ? null : body]));
          break;
        }
        let j = i + 1;                                        // функцияның аргументі: жақша не қатар тұрған қарапайым көбейткіштер
        const arg = [];
        while (j < list.length && list[j].k === "sp") j++;
        const neg = list[j] && isOp(list[j], SIGN) ? list[j++] : null;
        for (; j < list.length; j++) {
          const q = list[j], fen = q.k === "fence" || (q.k === "pow" && q.base.k === "fence");
          if (q.k === "sp") { if (q.w > .15 && arg.length) break; continue; }
          if (q.k === "op" || q.k === "fn" || q.k === "fns" || isBig(q) || (fen && arg.length) || (isD(q, list[j + 1]) && arg.length)) break;
          arg.push(q);
          if (fen) { j++; break; }
        }
        let a = !arg.length ? null : arg.length === 1 ? arg[0] : node("prod", {}, arg);
        if (neg && a) a = node("term", { sg: neg, body: a }, [neg, a]);
        push(a ? node("fnc", { f: op, sup: hi, sub: lo, arg: a }, [op, lo, hi, a]) : op);
        i = j;
        continue;
      }
      push(it);
      i++;
    }
    return !c.length ? NIL() : c.length === 1 ? c[0] : node("prod", {}, c);
  }

  /* ---------- таңбалардың реті, салмағы, өрнектің ізі (hash) ---------- */
  const WEIGHT = { num: .8, var: 1, fn: 1.2, big: 1.2, txt: .6, op: .15, rel: .5, open: .2, close: .2, vb: .2, bar: .3, surd: .5, post: .4, prime: .5, mark: .4, sep: .15 };
  const weigh = (l) => (l.k === "num" && l.s.length > 1 ? 1.1 : l.k === "op" && SIGN.test(l.s) ? .3 : WEIGHT[l.k] || .3);
  const IDENT = (n) => /^(num|var|fn|big|txt)$/.test(n.k), ABC = (n) => (n.k === "var" && n.s !== "∞") || n.k === "fn";   // «айтатыны бар» таңба; әріп не функция аты
  IDENT.key = "ids"; ABC.key = "abc";
  const hash = (n) => n.k + "(" + n.c.map((q) => (q === n.sup || q === n.hi ? "^" : q === n.sub || q === n.lo || q === n.idx ? "_" : "") + q.h).join(" ") + ")";
  function build(root) {
    const T = [], N = [];
    (function go(n, p, d) {
      n.id = N.length; n.p = p; n.d = d; n.from = T.length;
      N.push(n);
      if (n.src) { n.i = T.length; n.w = weigh(n); n.h = n.k === "op" && n.s === "⋅" ? "·" : n.s; T.push(n); }
      else { n.w = 0; n.c.forEach((q) => { go(q, n, d + 1); n.w += q.w; }); n.h = hash(n); }
      n.to = T.length;
      const count = (f) => (n.src ? (f(n) ? 1 : 0) : n.c.reduce((s, q) => s + q[f.key], 0));
      n.ids = count(IDENT); n.abc = count(ABC);
    })(root, null, 0);
    return { root, T, N };
  }
  /** TeX -> ағаш. Браузерде el берілсе, сол элементтегі дайын KaTeX оқылады (таңбалардың орнын кейін өлшеу үшін). */
  function tree(tex, el) {
    const src = el ? fromDom(el.querySelector(".katex-html") || el) : fromTree(KX().__renderToHTMLTree(tex, { displayMode: true, throwOnError: true, strict: "ignore", trust: false }));
    const t = build(row(items(src)));
    t.tex = tex;
    return t;
  }

  /* =====================================================================
   *  2. Есептеу. Мән: комплекс сан және бір X айнымалысы бойынша туындысы, [re, im, re', im']; матрица - { m: жолдар }.
   *     null - бұл өрнекті есептей алмаймыз (мұндайда ештеңе тұжырымдалмайды). NaN мән + белгілі туынды - анықталмаған интеграл.
   * ===================================================================== */
  const mu = (a, b) => (a === 0 || b === 0 ? 0 : a * b);      // 0·NaN = 0: белгісіз тұрақты туындыны бұзбасын
  const cMul = (a, b) => [mu(a[0], b[0]) - mu(a[1], b[1]), mu(a[0], b[1]) + mu(a[1], b[0])], cAdd = (a, b) => [a[0] + b[0], a[1] + b[1]], cSc = (a, q) => [mu(a[0], q), mu(a[1], q)];
  const cDiv = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return d ? [(mu(a[0], b[0]) + mu(a[1], b[1])) / d, (mu(a[1], b[0]) - mu(a[0], b[1])) / d] : [NaN, NaN]; };
  const cAbs = (a) => Math.hypot(a[0], a[1]), cExp = (a) => { const r = Math.exp(a[0]); return a[1] === 0 ? [r, 0] : [r * Math.cos(a[1]), r * Math.sin(a[1])]; }, cLn = (a) => [Math.log(cAbs(a)), Math.atan2(a[1], a[0])];
  const cSqrt = (a) => { if (a[1] === 0) return a[0] >= 0 ? [Math.sqrt(a[0]), 0] : [0, Math.sqrt(-a[0])]; const r = cAbs(a), p = Math.sqrt((r + a[0]) / 2); return [p, Math.sign(a[1]) * Math.sqrt((r - a[0]) / 2)]; };
  const I1 = [0, 1], ONE = [1, 0], sub1 = (a) => cAdd(ONE, cSc(a, -1)), sq = (a) => cMul(a, a);
  const cSin = (a) => [Math.sin(a[0]) * Math.cosh(a[1]), Math.cos(a[0]) * Math.sinh(a[1])], cCos = (a) => [Math.cos(a[0]) * Math.cosh(a[1]), -Math.sin(a[0]) * Math.sinh(a[1])];
  const cAsin = (a) => cMul([0, -1], cLn(cAdd(cMul(I1, a), cSqrt(sub1(sq(a)))))), cAtan = (a) => { const z = cMul(I1, a); return cMul([0, .5], cAdd(cLn(sub1(z)), cSc(cLn(cAdd(ONE, z)), -1))); };
  const cSinh = (a) => cSc(cAdd(cExp(a), cSc(cExp(cSc(a, -1)), -1)), .5), cCosh = (a) => cSc(cAdd(cExp(a), cExp(cSc(a, -1))), .5), neg2 = (a) => cSc(a, -1);
  const FX = {                                                // атауы: [функция, туындысы]
    sin: [cSin, cCos], cos: [cCos, (a) => neg2(cSin(a))], tan: [(a) => cDiv(cSin(a), cCos(a)), (a) => cDiv(ONE, sq(cCos(a)))], cot: [(a) => cDiv(cCos(a), cSin(a)), (a) => cDiv([-1, 0], sq(cSin(a)))],
    sec: [(a) => cDiv(ONE, cCos(a)), (a) => cDiv(cSin(a), sq(cCos(a)))], csc: [(a) => cDiv(ONE, cSin(a)), (a) => cDiv(neg2(cCos(a)), sq(cSin(a)))], exp: [cExp, cExp], ln: [cLn, (a) => cDiv(ONE, a)],
    arcsin: [cAsin, (a) => cDiv(ONE, cSqrt(sub1(sq(a))))], arccos: [(a) => cAdd([Math.PI / 2, 0], neg2(cAsin(a))), (a) => cDiv([-1, 0], cSqrt(sub1(sq(a))))], arctan: [cAtan, (a) => cDiv(ONE, cAdd(ONE, sq(a)))],
    arccot: [(a) => cAdd([Math.PI / 2, 0], neg2(cAtan(a))), (a) => cDiv([-1, 0], cAdd(ONE, sq(a)))], sinh: [cSinh, cCosh], cosh: [cCosh, cSinh], tanh: [(a) => cDiv(cSinh(a), cCosh(a)), (a) => cDiv(ONE, sq(cCosh(a)))]
  };
  const ALIAS = { tg: "tan", ctg: "cot", cotg: "cot", cosec: "csc", arctg: "arctan", arcctg: "arccot", sh: "sinh", ch: "cosh", th: "tanh", log: "ln" };
  const num = (v) => [v, 0, 0, 0], lift = (f, a) => { const v = f[0](a), d = a[2] === 0 && a[3] === 0 ? [0, 0] : cMul(f[1](a), [a[2], a[3]]); return [v[0], v[1], d[0], d[1]]; };
  const isM = (a) => !!a && !Array.isArray(a), map = (a, f) => (isM(a) ? wrapM(a.m.map((r) => r.map(f))) : f(a)), wrapM = (m) => (m.every((r) => r.every(Boolean)) ? { m } : null);
  const plus = (a, b) => (isM(a) !== isM(b) ? null : isM(a) ? (a.m.length === b.m.length && a.m[0].length === b.m[0].length ? wrapM(a.m.map((r, i) => r.map((q, j) => plus(q, b.m[i][j])))) : null) : a.map((v, i) => v + b[i]));
  const minus = (a) => map(a, (q) => q.map((v) => -v));
  function times(a, b) {
    if (isM(a) && isM(b)) return a.m[0].length === b.m.length ? wrapM(a.m.map((r) => b.m[0].map((_, j) => r.reduce((s, q, k) => plus(s, times(q, b.m[k][j])), num(0))))) : null;
    if (isM(a) || isM(b)) return isM(a) ? map(a, (q) => times(q, b)) : map(b, (q) => times(a, q));
    const v = cMul(a, b), d = cAdd(cMul([a[2], a[3]], b), cMul(a, [b[2], b[3]]));
    return [v[0], v[1], d[0], d[1]];
  }
  const inv1 = (a) => { const v = cDiv(ONE, a), d = a[2] === 0 && a[3] === 0 ? [0, 0] : cMul(neg2(sq(v)), [a[2], a[3]]); return [v[0], v[1], d[0], d[1]]; };
  const over = (a, b) => (isM(b) ? null : times(a, inv1(b)));
  function det(m) {
    if (m.some((r) => r.length !== m.length)) return null;
    if (m.length === 1) return m[0][0];
    return m[0].reduce((s, q, j) => { const d = det(m.slice(1).map((r) => r.filter((_, k) => k !== j))); return s && d ? plus(s, times(j % 2 ? minus(q) : q, d)) : null; }, num(0));
  }
  function inverse(a) {
    const n = a.m.length, d = det(a.m);
    if (!d || cAbs(d) < 1e-12) return null;
    return n === 1 ? wrapM([[inv1(d)]]) : wrapM(a.m.map((_, i) => a.m.map((_, j) => { const c = det(a.m.filter((_, r) => r !== j).map((r) => r.filter((_, k) => k !== i))); return c && over((i + j) % 2 ? minus(c) : c, d); })));
  }
  function power(a, b) {
    if (isM(b)) return null;
    const n = b[0], whole = b[1] === 0 && Number.isInteger(n) && Math.abs(n) <= 400 && b[2] === 0 && b[3] === 0;
    if (isM(a) && !whole) return null;
    if (isM(a) && n < 0) a = inverse(a);
    if (!a) return null;
    if (whole) {
      if (n === 0) return isM(a) ? wrapM(a.m.map((r, i) => r.map((_, j) => num(i === j ? 1 : 0)))) : num(1);
      let r = null, p = a, e = Math.abs(n);
      while (e) { if (e & 1) r = r ? times(r, p) : p; e >>= 1; if (e) p = times(p, p); if (!p) return null; }
      return n < 0 && !isM(r) ? inv1(r) : r;
    }
    if (cAbs(a) === 0) return b[0] > 0 ? num(0) : null;
    return lift(FX.exp, times(b, lift(FX.ln, a)));
  }
  const rootN = (a, n) => { const odd = n % 2 === 1 && a[1] === 0 && a[0] < 0, r = power(odd ? minus(a) : a, num(1 / n)); return r && odd ? minus(r) : r; };

  const HASH = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) / 4294967296; };
  const CONST = { e: Math.E, π: Math.PI };
  function letter(name, E) {
    if (E.v && E.v[name]) return name === E.X ? [E.v[name][0], E.v[name][1], 1, 0] : E.v[name];
    if (name === "i") return [0, 1, 0, 0];
    if (CONST[name]) return num(CONST[name]);
    if (/^(\*?[∂∇…⋯⋮∅ℝℕℤℂℚRNZQ]|∞)$/.test(name) && !/^[RNZQ]$/.test(name)) return name === "∞" ? num(Infinity) : null;
    const r = HASH(name + "|" + E.t), lo = [.35, 1.15, .6][E.t] || .4, hi = [.95, 2.7, 3.1][E.t] || 2;
    return [lo + (hi - lo) * r, 0, name === E.X ? 1 : 0, 0];
  }
  /** Айнымалының аты: x, x_1, y', \vec a. Атау емес түйінде - null. */
  function nameOf(n) {
    if (n.k === "var") return n.s;
    if (n.k === "acc" && n.body.k === "var") return n.mark.s + n.body.s;
    if (n.k === "pow" && n.base.k !== "nil" && (!n.sup || n.sup.k === "prime")) { const b = nameOf(n.base); return b && (n.sub ? b + "_" + n.sub.h : b) + (n.sup ? n.sup.s : ""); }
    return null;
  }
  const free = (n, out) => { const s = nameOf(n); if (s) { if (s !== "i" && !CONST[s] && s !== "∞") out.add(s); } else n.c.forEach((q) => free(q, out)); return out; };
  const GAUSS = (() => { const m = 16, xs = []; for (let i = 0; i < m; i++) { let c = Math.cos(Math.PI * (i + .75) / (m + .5)), d = 1; for (let t = 0; t < 50; t++) { let p0 = 1, p1 = c; for (let j = 2; j <= m; j++) [p0, p1] = [p1, ((2 * j - 1) * c * p1 - (j - 1) * p0) / j]; d = m * (c * p1 - p0) / (c * c - 1); c -= p1 / d; } xs.push([(1 - c) / 2, 1 / ((1 - c * c) * d * d)]); } return xs; })();
  function quad(f, a, b, deep) {                              // Гаусс квадратурасы; шексіз шек x = t/(1-t²) алмастыруымен
    const inf = !isFinite(a) || !isFinite(b), g = inf ? (t) => { const w = 1 - t * t, v = f(t / w); return v && v.map((q) => q * (1 + t * t) / (w * w)); } : f, p = deep ? 1 : inf ? 24 : 6;
    const back = (x) => (isFinite(x) ? (x === 0 ? 0 : (Math.sqrt(1 + 4 * x * x) - 1) / (2 * x)) : Math.sign(x)), lo = inf ? back(a) : a, hi = inf ? back(b) : b, s = [0, 0, 0, 0], step = (hi - lo) / p;
    for (let k = 0; k < p; k++) for (const [x, w] of GAUSS) { const v = g(lo + step * (k + x)); if (!v || isM(v)) return null; for (let j = 0; j < 4; j++) s[j] += w * step * v[j]; }
    return s;
  }
  const with_ = (E, name, val) => Object.assign({}, E, { v: Object.assign({}, E.v, { [name]: val }) });
  function limit(n, E) {
    const lo = n.lo;
    if (!lo || lo.k !== "eq" || lo.c.length !== 3 || lo.c[1].s !== "→") return null;
    const x = nameOf(lo.c[0]), t = lo.c[2], side = t.k === "pow" && t.sup ? (/−/.test(t.sup.h) ? -1 : 1) : 0, to = ev(side ? t.base : t, E);
    if (!x || !to || isM(to) || to[1]) return null;
    const at = (h) => { const p = (q) => ev(n.body, with_(E, x, num(q))); if (!isFinite(to[0])) return p(Math.sign(to[0]) / h); if (side) return p(to[0] + side * h); const a = p(to[0] + h), b = p(to[0] - h); return a && b && !isM(a) && !isM(b) ? a.map((v, i) => (v + b[i]) / 2) : null; };
    let r = [];
    for (let i = 0; i < 9; i++) { const v = at(.05 / 2 ** i); if (!v || isM(v) || !isFinite(v[0]) || !isFinite(v[1])) return null; r.push([v[0], v[1]]); }
    let last = r[r.length - 1], err = Infinity;
    for (let p = 1; r.length > 2; p++) { const q = 2 ** p; r = r.slice(1).map((v, i) => [(q * v[0] - r[i][0]) / (q - 1), (q * v[1] - r[i][1]) / (q - 1)]); const w = r[r.length - 1], d = Math.hypot(w[0] - last[0], w[1] - last[1]); if (d < err) { err = d; last = w; } else break; }
    return err < 1e-5 * Math.max(1, cAbs(last)) ? [last[0], last[1], 0, 0] : null;
  }
  function bigOp(n, E) {
    const s = n.op.s;
    if (s === "lim") return limit(n, E);
    if ((s !== "∑" && s !== "∏") || !n.lo || !n.hi || n.lo.k !== "eq" || n.lo.c.length !== 3) return null;
    const x = nameOf(n.lo.c[0]), a = ev(n.lo.c[2], E), b = ev(n.hi, E);
    if (!x || !a || !b || isM(a) || isM(b) || a[1] || !Number.isInteger(a[0])) return null;
    const inf = b[0] === Infinity, N = inf ? 600 : b[0];
    if (!inf && (!Number.isInteger(N) || N - a[0] > 2000)) return null;
    let r = num(s === "∑" ? 0 : 1), last = null;
    for (let q = a[0]; q <= N; q++) { const v = ev(n.body, with_(E, x, num(q))); if (!v || isM(v)) return null; r = s === "∑" ? plus(r, v) : times(r, v); last = v; }
    return inf && !(last && cAbs(last) < 1e-12) ? null : r;   // баяу жинақталатын қатарды санамаймыз
  }
  function integral(n, E) {
    const x = n.dv.length === 1 && n.dv[0].v && nameOf(n.dv[0].v), f = n.body.k === "nil" ? null : n.body;
    if (!x || n.op.s !== "∫") {
      if (n.op.s === "∫" && !n.dv.length && f && f.k === "frac") return dFrac(n, E);
      return null;
    }
    if (n.lo && n.hi) {
      const a = ev(n.lo, E), b = ev(n.hi, E);
      if (!a || !b || isM(a) || isM(b) || a[1] || b[1]) return null;
      const deep = (E.deep || 0) + 1, r = deep > 3 ? null : quad((q) => { const v = f ? ev(f, with_(Object.assign({}, E, { deep }), x, num(q))) : num(1); return v; }, a[0], b[0], deep > 1);
      return r && [r[0], r[1], 0, 0];
    }
    if (n.lo || n.hi) return null;
    const v = f ? ev(f, E) : num(1);
    return !v || isM(v) || E.X !== x ? null : [NaN, 0, v[0], v[1]];
  }
  /** ∫ dx/(x²+1): дифференциал алымында тұр. Алымынан dx алынып, қалғаны қайта есептеледі. */
  function dFrac(n, E) {
    const f = n.body, c = f.a.k === "prod" ? f.a.c : f.a.c, i = c.findIndex((q, j) => isD(q, c[j + 1]));
    if (i < 0) return null;
    const rest = c.filter((_, j) => j !== i && j !== i + 1), a = rest.length === 0 ? { k: "num", s: "1", c: [] } : rest.length === 1 ? rest[0] : node("prod", {}, rest);
    return integral({ op: n.op, lo: n.lo, hi: n.hi, body: node("frac", { a, b: f.b, bar: f.bar || 1 }, [a, f.b]), dv: [{ v: c[i + 1] }] }, E);
  }

  function ev(n, E) {
    switch (n.k) {
      case "num": return num(parseFloat(n.s.replace(/ /g, "").replace(",", ".")));
      case "var": return letter(n.s, E);
      case "term": { const a = ev(n.body, E), s = n.sg.s; return a && (s === "−" || (s === "±" && E.pm < 0) || (s === "∓" && !(E.pm < 0)) ? minus(a) : a); }
      case "sum": return sumUp(n.c, E);
      case "prod": return mulUp(n.c, E);
      case "frac": {
        if (!n.bar || [n.a, n.b].every((q) => q.c.length > 1 && /^[d∂]$/.test(q.c[0].s || ""))) return null;
        const a = ev(n.a, E), b = a && ev(n.b, E);
        return b && over(a, b);
      }
      case "pow": return powEv(n, E);
      case "root": {
        const a = ev(n.body, E), m = n.idx ? ev(n.idx, E) : num(2);
        if (!a || !m || isM(a)) return null;
        return n.idx ? rootN(a, m[0]) : lift([cSqrt, (q) => cDiv([.5, 0], cSqrt(q))], a);
      }
      case "fence": return fenceEv(n, E);
      case "mat": return wrapM(n.rows.map((r) => r.map((q) => ev(q, E))));
      case "acc": {
        const s = nameOf(n);
        if (n.mark.s === "‾" && !free(n.body, new Set()).size) { const v = ev(n.body, E); return v && !isM(v) ? [v[0], -v[1], v[2], -v[3]] : null; }
        return s ? letter(s, E) : null;
      }
      case "fnc": return fnEv(n, E);
      case "int": return integral(n, E);
      case "big": return n.op ? bigOp(n, E) : null;
      case "at": return atEv(n, E);
      case "post": {
        const a = ev(n.base, E);
        if (!a || isM(a)) return null;
        if (n.op.s === "%") return times(a, num(.01));
        if (n.op.s === "°") return times(a, num(Math.PI / 180));
        if (a[1] || !Number.isInteger(a[0]) || a[0] < 0 || a[0] > 170) return null;
        let r = 1;
        for (let q = 2; q <= a[0]; q++) r *= q;
        return num(r);
      }
      default: return null;
    }
  }
  /** F(x)|_a^b = F(b) - F(a); айнымалысы не жазылған (x = 0), не өрнектегі жалғыз әріп. */
  function atEv(n, E) {
    const named = [n.lo, n.hi].find((q) => q && q.k === "eq" && q.c.length === 3), vs = [...free(n.body, new Set())], x = named ? nameOf(named.c[0]) : vs.length === 1 ? vs[0] : vs.indexOf(E.X) >= 0 ? E.X : null;
    if (!x) return vs.length || !n.hi || !n.lo ? null : num(0);
    const at = (q) => { const p = q && ev(q.k === "eq" ? q.c[2] : q, E); return p && !isM(p) ? ev(n.body, with_(E, x, [p[0], p[1], 0, 0])) : null; }, a = at(n.lo), b = n.hi ? at(n.hi) : null;
    const flat = (v) => v && !isM(v) ? [v[0], v[1], 0, 0] : v;
    return n.hi ? a && b && plus(flat(b), minus(flat(a))) : flat(a);
  }
  const sumUp = (c, E) => { let s = null; for (const q of c) { const v = ev(q, E); if (!v) return null; s = s ? plus(s, v) : v; if (!s) return null; } return s; };
  function mulUp(c, E) {
    let r = null, op = "·";
    if (c.length > 1 && c[0].k === "frac" && c[0].a.s === "d" && c[0].b.k === "prod" && c[0].b.c.length === 2 && c[0].b.c[0].s === "d") {   // d/dx (…)
      const x = nameOf(c[0].b.c[1]), v = x && ev(c.length === 2 ? c[1] : node("prod", {}, c.slice(1)), Object.assign({}, E, { X: x }));
      return v && !isM(v) ? [v[2], v[3], NaN, NaN] : null;
    }
    for (const q of c) {
      if (q.k === "op") { op = q.s; continue; }
      const v = ev(q, E);
      if (!v) return null;
      if (/[:/÷]/.test(op)) r = r && over(r, v); else if (/[·⋅×∗]/.test(op) && !(op === "×" && isM(r) && isM(v))) r = r ? times(r, v) : v; else return null;
      if (!r) return null;
      op = "·";
    }
    return r;
  }
  function powEv(n, E) {
    const name = nameOf(n);
    if (name) return letter(name, E);
    if (n.base.k === "nil") return null;
    if (n.sup && n.sup.k === "prime") {                      // (x³ - 3x)': жақшаның туындысы
      const vs = [...free(n.base, new Set())].filter((s) => !/^[CK](_|$)/.test(s)), X = vs.length === 1 ? vs[0] : vs.indexOf("x") >= 0 ? "x" : null;
      if (n.sup.s.length > 1 || n.base.k !== "fence" || (!X && vs.length)) return null;
      const v = ev(n.base, Object.assign({}, E, { X: X || "x" }));
      return v && !isM(v) ? [v[2], v[3], NaN, NaN] : null;
    }
    const core = n.sub ? { k: "pow", base: n.base, sub: n.sub, sup: null, c: [] } : n.base, a = nameOf(core) ? letter(nameOf(core), E) : n.sub ? null : ev(core, E);
    if (!a) return null;
    if (!n.sup) return a;
    if (n.sup.s === "∘") return isM(a) ? null : times(a, num(Math.PI / 180));
    if (n.sup.s === "T") return isM(a) ? { m: a.m[0].map((_, j) => a.m.map((r) => r[j])) } : null;
    const b = ev(n.sup, E);
    return b && power(a, b);
  }
  function fenceEv(n, E) {
    const o = n.o ? n.o.s : "", b = n.body;
    if (o === "∣" || o === "∥") {
      const v = ev(b, E);
      if (!v) return null;
      if (isM(v)) return o === "∣" ? det(v.m) : null;
      return v[1] === 0 && v[3] === 0 ? (v[0] < 0 ? minus(v) : v) : [cAbs(v), 0, NaN, NaN];
    }
    if (o === "⌊") { const v = ev(b, E); return v && !isM(v) ? num(Math.floor(v[0])) : null; }
    if (o === "(" && b.k === "frac" && !b.bar) { const p = ev(b.a, E), q = ev(b.b, E); if (!p || !q || !Number.isInteger(p[0]) || !Number.isInteger(q[0])) return null; let r = 1; for (let i = 1; i <= q[0]; i++) r = r * (p[0] - q[0] + i) / i; return num(Math.round(r)); }
    if (b.k === "list") { const v = o === "(" || o === "⟨" ? b.c.filter((q) => q.k !== "sep").map((q) => ev(q, E)) : []; return v.length > 1 && v.every((q) => q && !isM(q)) ? { m: [v] } : null; }
    return o === "{" || !o ? null : ev(b, E);
  }
  function fnEv(n, E) {
    const name = n.f.s, f = FX[name] || FX[ALIAS[name]], a = ev(n.arg, E);
    if (!a) return null;
    if (name === "det") return isM(a) ? det(a.m) : null;
    if (isM(a)) return null;
    let v = f ? lift(f, a) : name === "lg" ? times(lift(FX.ln, a), num(1 / Math.LN10)) : name === "arg" ? [Math.atan2(a[1], a[0]), 0, NaN, NaN] : name === "Re" ? [a[0], 0, a[2], 0] : name === "Im" ? [a[1], 0, a[3], 0] : null;
    if (v && n.sub) { const b = /^(log|ln)$/.test(name) ? ev(n.sub, E) : null; v = b && !isM(b) ? over(v, lift(FX.ln, b)) : null; }
    if (v && n.sup) { if (n.sup.h === "term(− 1)") return null; const p = ev(n.sup, E); v = p && power(v, p); }
    return v;
  }

  /* ---------- екі өрнек тең бе: әріптерге үш түрлі мән беріп салыстырамыз ---------- */
  const close = (a, b, tol) => { const d = Math.hypot(a[0] - b[0], a[1] - b[1]); return d <= (tol || 1e-8) * Math.max(1, Math.hypot(a[0], a[1]), Math.hypot(b[0], b[1])); };
  const ok4 = (a) => isFinite(a[0]) && isFinite(a[1]), der = (a) => [a[2], a[3]];
  function equal(a, b, tol) {                                 // true | false | null (анықталмады)
    if (!a || !b) return null;
    if (isM(a) || isM(b)) {
      if (!isM(a) || !isM(b) || a.m.length !== b.m.length || a.m[0].length !== b.m[0].length) return isM(a) && isM(b) ? false : null;
      const r = a.m.flatMap((l, i) => l.map((q, j) => equal(q, b.m[i][j], tol)));
      return r.includes(false) ? false : r.includes(null) ? null : true;
    }
    if (ok4(a) && ok4(b)) return close(a, b, tol);
    return ok4(der(a)) && ok4(der(b)) && (a[2] || a[3] || b[2] || b[3]) ? close(der(a), der(b), tol) : null;   // ∫: туындылары арқылы
  }
  const intVar = (n) => { if (n.k === "at") return null; if (n.k === "int" && !n.lo && !n.hi) { if (n.dv.length) return nameOf(n.dv[0].v); const d = n.body.k === "frac" && n.body.a.c.findIndex((q, i, l) => isD(q, l[i + 1])); return d >= 0 && n.body.a ? nameOf(n.body.a.c[d + 1]) : null; } for (const q of n.c) { const r = intVar(q); if (r) return r; } return null; };
  const heavy = (n) => /^(int|big)$/.test(n.k) || n.c.some(heavy);
  function sem(n) {                                           // түйіннің үш үлгідегі мәні (бір рет есептеледі)
    if (n.sem === undefined) { const X = intVar(n) || "x", v = [0, 1, 2].map((t) => ev(n, { t, X, pm: t === 2 ? -1 : 1 })); n.sem = v.every(Boolean) && v.some((q) => isM(q) || ok4(q) || ok4(der(q))) ? v : null; n.tol = n.sem && heavy(n) ? 1e-6 : 1e-8; }
    return n.sem;
  }
  /** Екі түйін (не мәндер үштігі) тепе-тең бе. */
  const alike = (u, v) => { const a = u.k ? sem(u) : u.sem, b = v.k ? sem(v) : v.sem; if (!a || !b) return false; const tol = Math.max(u.tol || 1e-8, v.tol || 1e-8); let yes = 0; for (let t = 0; t < 3; t++) { const r = equal(a[t], b[t], tol); if (r === false) return false; if (r) yes++; } return yes > 1; };

  /* =====================================================================
   *  3. Екі жолды сәйкестендіру. Ең ұзын ортақ құрылым таңба қатарынан емес, ағаштан ізделеді: қосылғыш қосылғышқа, көбейткіш көбейткішке. Мәні тең бөліктер
   *     алгебра бойынша жіктеледі: жақша ашылса, әр мүше өзін тудырған екі көбейткіштен шығады; 4/2 = 2 дегенде бөлімдегі 2 жауаптағы 2-ге ұшпайды.
   *     Нәтиже: pairs [{a, b, k}] k: "" - орнын ауыстырды, "f" - таңбасы өзгерді, "c" - көшірмесі, "m" - бір таңбаға қосылды; swaps [{a: […], b: […]}] - бір бөлік екіншісіне айналды;
   *     gone, fresh - жоғалғаны мен жаңасы; sim - жаңа жолдың қанша бөлігі алдыңғыдан келді (0..1).
   * ===================================================================== */
  /** Венгр әдісі: қосынды ұтысы ең үлкен жұптау. Қайтарады: әр i жолға j не -1 (ұтысы оң болса ғана). */
  function assign(g) {
    const m = g.length, n = m ? g[0].length : 0, z = Math.max(m, n);
    if (!m || !n) return g.map(() => -1);
    const u = new Array(z + 1).fill(0), v = new Array(z + 1).fill(0), p = new Array(z + 1).fill(0), way = new Array(z + 1).fill(0), cost = (i, j) => (i <= m && j <= n ? -g[i - 1][j - 1] : 0);
    for (let i = 1; i <= z; i++) {
      p[0] = i;
      let j0 = 0;
      const min = new Array(z + 1).fill(Infinity), used = new Array(z + 1).fill(false);
      do {
        used[j0] = true;
        let d = Infinity, j1 = 0;
        for (let j = 1; j <= z; j++) if (!used[j]) { const c = cost(p[j0], j) - u[p[j0]] - v[j]; if (c < min[j]) { min[j] = c; way[j] = j0; } if (min[j] < d) { d = min[j]; j1 = j; } }
        for (let j = 0; j <= z; j++) if (used[j]) { u[p[j]] += d; v[j] -= d; } else min[j] -= d;
        j0 = j1;
      } while (p[j0]);
      do { const j1 = way[j0]; p[j0] = p[j1]; j0 = j1; } while (j0);
    }
    const out = new Array(m).fill(-1);
    for (let j = 1; j <= n; j++) if (p[j] <= m && p[j] > 0 && g[p[j] - 1][j - 1] > 1e-9) out[p[j] - 1] = j - 1;
    return out;
  }

  const parts = (n) => n.c.filter((q) => !(q.src && (n.k === "prod" ? q.k === "op" : n.k === "eq" ? q.k === "rel" : n.k === "list" ? q.k === "sep" || q.k === "rel" : false)));
  const numeric = (n) => { if (n.fr === undefined) n.fr = free(n, new Set()); return !n.fr.size; };
  const leaves = (n, out) => { out = out || []; if (n.src) out.push(n); else n.c.forEach((q) => leaves(q, out)); return out; };
  const under = (N, r) => N.filter((n) => n.from >= r.from && n.to <= r.to && n.d >= r.d);
  let vid = 0;
  /** Уақытша түйін (бірнеше қосылғыш не көбейткіш бірге): ағашта жоқ, бірақ сәйкестендіруге түйін сияқты қатысады. */
  const virt = (k, o, c) => { c = c.filter(Boolean); const n = Object.assign({ id: "v" + ++vid, k, c, virt: true }, o); n.w = c.reduce((s, q) => s + q.w, 0); n.ids = c.reduce((s, q) => s + q.ids, 0); n.abc = c.reduce((s, q) => s + q.abc, 0); n.h = hash(n); return n; };
  const group = (k, list) => (list.length === 1 ? list[0] : virt(k, {}, list));
  const strip = (n) => { while (n.k === "fence" && n.o && /^[([]$/.test(n.o.s) && n.body.k !== "list" && n.body.k !== "mat" && !(n.body.k === "frac" && !n.body.bar)) n = n.body; return n; };
  const eq3 = (a, b, tol) => { let yes = 0; for (let t = 0; t < 3; t++) { const r = equal(a[t], b[t], tol); if (r === false) return false; if (r) yes++; } return yes > 1; };
  const op3 = (f, a, b) => { const r = [0, 1, 2].map((t) => a[t] && b[t] && f(a[t], b[t])); return r.every(Boolean) ? r : null; };
  const isZero = (a, dOnly) => a.every((v) => !isM(v) && (dOnly || (Math.abs(v[0]) < 1e-9 && Math.abs(v[1]) < 1e-9)) && Math.abs(v[2]) < 1e-9 && Math.abs(v[3]) < 1e-9);

  /* ---------- көбейткіштерге жіктеу ---------- */
  const numF = (f) => numeric(f.n) && f.n.k !== "var";
  const semOf = (n) => sem(n);
  /** Көбейткіштерге жіктеу: { n: негізі, x: көрсеткішті сызатын түйіндер, v: мәні (3 үлгі), e: бүтін көрсеткіш }. Бөлімдегісі - кері мәнімен. */
  function facts(n, e, out, tail) {
    out = out || { f: [], sg: [], bar: [] }; e = e || 1; tail = tail || [];
    const p = strip(n), put = (q, ex, x, val) => { const s = val || semOf(q); out.f.push({ n: q, x: x.concat(tail), v: s && ex !== null ? s.map((z) => (z ? power(z, num(ex)) : null)) : s, e: ex }); };
    if (p.k === "term" && /[+−]/.test(p.sg.s)) { out.sg.push(p.sg); return facts(p.body, e, out, tail); }
    if (p.k === "prod") { let s = e; p.c.forEach((q) => { if (q.k === "op") { s = /[:/÷]/.test(q.s) ? -e : e; return; } facts(q, s, out, tail); }); return out; }
    if (p.k === "frac" && p.bar) { out.bar.push(p.bar); facts(p.a, e, out, tail); facts(p.b, -e, out, tail); return out; }
    if (p.k === "pow" && p.sup && !p.sub && p.sup.k !== "prime" && p.sup.s !== "T" && p.sup.s !== "∘") {
      const m = numeric(p.sup) && semOf(p.sup), k = m && m[0][1] === 0 && Number.isInteger(m[0][0]) && Math.abs(m[0][0]) < 60 ? m[0][0] : null, inner = strip(p.base);
      if (k !== null && (inner.k === "prod" || inner.k === "frac" || (inner.k === "term" && inner !== p.base))) return facts(inner, e * k, out, tail.concat([p.sup]));
      put(p.base, k === null ? null : e * k, [p.sup], k === null ? semOf(e === 1 ? p : virt("frac", { a: virt("num", { s: "1" }, []), b: p, bar: 1 }, [p])) : null);
      return out;
    }
    if (p.k === "root" && Math.abs(e) === 1) {
      const inner = strip(p.body), own = [p.sign, p.idx].filter(Boolean);
      if (inner.k === "pow" && inner.sup && !inner.sub && inner.sup.k !== "prime") { const s = semOf(p); out.f.push({ n: inner.base, x: own.concat([inner.sup], tail), v: s && s.map((z) => power(z, num(e))), e: null, w: p }); return out; }
      const s = semOf(p);
      out.f.push({ n: p.body, x: own.concat(tail), v: s && s.map((z) => power(z, num(e))), e: null, w: p });
      return out;
    }
    if ((p.k === "int" || p.k === "big") && p.body.k === "prod" && !/^(∏|max|min)$/.test(p.op.s)) {   // тұрақты көбейткіш интегралдың алдына шыға алады
      const x = p.k === "int" ? (p.dv.length === 1 ? nameOf(p.dv[0].v) : null) : p.lo && p.lo.k === "eq" ? nameOf(p.lo.c[0]) : null, own = x ? parts(p.body).filter((q) => !free(q, new Set()).has(x)) : [], rest = parts(p.body).filter((q) => own.indexOf(q) < 0);
      if (own.length && !p.body.c.some((q) => q.k === "op" && /[:/÷]/.test(q.s))) { own.forEach((q) => facts(q, e, out, tail)); const body = rest.length ? group("prod", rest) : NIL(); put(virt(p.k, { op: p.op, lo: p.lo, hi: p.hi, body, dv: p.dv }, [p.op, p.lo, p.hi, body.k === "nil" ? null : body].concat(p.dv || [])), e, []); return out; }
    }
    put(p, e, []);
    return out;
  }

  function match(A, B, rootA, rootB) {
    rootA = rootA || A.root; rootB = rootB || B.root;
    const memo = new Map(), NONE = { s: 0, l: 0, own: [], sub: [], slots: [] };
    /** Сәйкестік жинаушы: own - таңба жұптары, sub - ішкі сәйкестіктер, slots - «орнына келді» топтары. */
    const R = (u, v) => ({
      u, v, s: 0, l: 0, own: [], sub: [], slots: [],
      link(x, y, k) { this.own.push([x.i, y.i, k || ""]); if (k !== "m") { this.s += k === "f" ? .06 : y.w; if (k !== "f" && ABC(y)) this.l++; } return this; },
      same(x, y, k) { if (x && y && x.h === y.h) this.link(x, y, k); return this; },
      zip(p, q, k) { const a = leaves(p), b = leaves(q); a.forEach((x, i) => { if (b[i]) this.link(x, b[i], k); }); if (k !== "m") this.s += q.w * .12 + .02; return this; },
      add(r) { this.sub.push(r); this.s += r.s; this.l += r.l; return this; },
      slot(a, b, eq, still) {
        a = a.filter(Boolean); b = b.filter(Boolean);
        if (eq && !still && a.length && b.length) {                     // ln 6 - ln 2 -> ln(6/2): сандар жиыны сол қалпы көшкен
          const x = a.flatMap((n) => leaves(n)).filter(IDENT), y = b.flatMap((n) => leaves(n)).filter(IDENT), nums = (l) => l.filter((t) => t.k === "num").map((t) => t.h).sort().join("|"), pool = x.slice(), got = y.map((t) => { const i = pool.findIndex((q) => q.h === t.h); return i < 0 ? null : pool.splice(i, 1)[0]; });
          if (y.length && got.every(Boolean) && nums(x) === nums(y)) y.forEach((t, i) => this.link(got[i], t));
          const surd = (l) => l.flatMap((n) => leaves(n)).filter((t) => t.k === "surd"), p = surd(a), q = surd(b);
          if (p.length === q.length) p.forEach((t, i) => this.link(t, q[i]));   // √12 -> 2√3
        }
        if (a.length && b.length) this.slots.push({ a, b, eq: !!eq });
        return this;
      },
      /** p мен q бір орында тұр: сәйкесе алса - сәйкестік, әйтпесе бірі екіншісіне айналады. */
      pair(p, q, S) {
        if (!p || !q || p.k === "nil" || q.k === "nil") return this;
        const r = align(p, q, S);
        if (keep(r, p, q, S) || (!S && r !== NONE && p.k === q.k)) { this.add(r); if (r.eq && !r.s && !r.slots.length) this.slot([p], [q], true); } else this.slot([p], [q]);
        return this;
      }
    });

    function align(u, v, S) {
      if (!u || !v || !u.w || !v.w) return NONE;
      const key = u.id + "|" + v.id + "|" + (S ? 1 : 0);
      let r = memo.get(key);
      if (r) return r;
      if (u.h === v.h) {
        r = R(u, v).zip(u, v);
        r.exact = r.eq = true;
      } else {
        memo.set(key, NONE);
        const eq = alike(u, v), S1 = S || eq, better = (q) => { if (q && (q.s > r.s + 1e-9 || (r === NONE && q.slots.length))) r = q; };
        r = flow(u, v, eq);                                   // туынды мен интегралда мүшелер түріне қарап емес, туындысына қарап жұпталады
        if (r) { memo.set(key, r); return r; }
        r = same(u, v, S1, eq);
        if (eq) { better(algebra(u, v)); better(special(u, v)); }
        const open = (n, other, flip) => n.c.forEach((q) => {
          if (!q.ids || (q.src && n.k !== "term" && n.k !== "fence" && !IDENT(q))) return;
          const t = flip ? align(other, q, S1) : align(q, other, S1), c = toll(n, q, other, S1, t);
          if (c !== null && t.s - c > r.s + 1e-9) { r = R(u, v).add(t); r.s -= c; }
        });
        if (!u.src) open(u, v, false);
        if (!v.src) open(v, u, true);
        if (eq) { r = r === NONE ? R(u, v) : r; r.eq = true; }
      }
      memo.set(key, r);
      return r;
    }
    /** Қабығынан шығару (жақша, көбейткіш, бөлім…) құны; null - мұндай сәйкестік жорамал болар еді. */
    function toll(n, q, other, S, t) {
      const eqv = t.eq || t.exact;
      if (n.k === "fence" || n.k === "term") return .02;
      if (!S) return { sum: .1, prod: .1, frac: q === n.b ? .3 : .15, pow: q === n.base ? .1 : .3, root: .15, fnc: .3, mat: .2, eq: .3, list: .1, int: .3, big: .3, acc: .2, post: .2, diff: .6 }[n.k] || .3;
      if (n.k === "prod" || (n.k === "frac" && q === n.a) || (n.k === "pow" && q === n.base) || n.k === "root") return eqv && q.ids > 0 ? .05 : t.l > 0 && !(n.k === "pow" && numeric(n)) ? .1 : numeric(n) && numeric(other) ? null : .1;
      if (n.k === "frac") return q.abc > 0 && t.l > 0 && !numeric(n) ? .25 : null;
      if (n.k === "int" || n.k === "big" || n.k === "at") return t.l > 1 ? .3 : null;
      return eqv ? .1 : null;                                 // қосындыдан бір қосылғыш, функциядан аргумент: тек мәні тең болса
    }
    /** Ішінара ұқсастық жеткілікті ме. */
    function keep(r, u, v, S) {
      if (r.exact || r.eq) return true;
      if (r.s <= 0) return false;
      const q = r.s / Math.min(u.w, v.w);
      if (S) return r.l > 0 ? q >= .2 : q >= .8 && !(u.src && v.src);
      return r.l > 0 ? q >= .18 : q >= (u.k === v.k ? .22 : .5);
    }

    /* ---------- бір түрлі түйіндер: бөлшек бөлшекке, түбір түбірге ---------- */
    function same(u, v, S, eq) {
      if (u.src && v.src) return u.h === v.h ? R(u, v).link(u, v) : u.k === "op" && v.k === "op" && SIGN.test(u.s) && SIGN.test(v.s) ? R(u, v).link(u, v, "f") : NONE;
      if (u.k !== v.k) return NONE;
      const b = R(u, v);
      switch (u.k) {
        case "sum": case "prod": return eq ? NONE : lists(u, v, S);
        case "eq": case "list": return lists(u, v, S);
        case "term": {
          const r = align(u.body, v.body, S);
          if (keep(r, u.body, v.body, S)) b.add(r); else if (S) return NONE; else b.pair(u.body, v.body, S);
          return b.link(u.sg, v.sg, u.sg.s === v.sg.s ? "" : "f");
        }
        case "pow": case "acc": case "post":
          b.pair(u.base || u.body, v.base || v.body, S);
          if (u.sup || v.sup) b.pair(u.sup, v.sup, S);
          if (u.sub || v.sub) b.pair(u.sub, v.sub, S);
          return b.same(u.mark, v.mark).same(u.op, v.op);
        case "frac": {
          const x1 = align(u.a, v.b, S), x2 = align(u.b, v.a, S);
          if (x1.exact && x2.exact && u.a.h !== u.b.h) { b.add(x1).add(x2); b.s -= .4; return b.same(u.bar, v.bar); }   // a/b -> b/a
          b.pair(u.a, v.a, S).pair(u.b, v.b, S);
          return eq || !S || b.sub.length ? b.same(u.bar, v.bar) : b;
        }
        case "root":
          b.pair(u.body, v.body, S);
          if (u.idx || v.idx) b.pair(u.idx, v.idx, S);
          return eq || !S || b.sub.length ? b.same(u.sign, v.sign) : b;
        case "fence": {
          const r = align(u.body, v.body, S);
          if (keep(r, u.body, v.body, S) || eq) b.add(r); else if (S) return NONE; else b.pair(u.body, v.body, S);
          return b.same(u.o, v.o).same(u.z, v.z);
        }
        case "mat": return tables(u, v, S);
        case "fnc":
          if (u.f.h === v.f.h) b.link(u.f, v.f); else b.slot([u.f], [v.f]);
          if (u.sup || v.sup) b.pair(u.sup, v.sup, S);
          if (u.sub || v.sub) b.pair(u.sub, v.sub, S);
          b.pair(u.arg, v.arg, S);
          return b.s > 0 ? b : NONE;
        case "int": case "big": case "at":
          if (u.op) { if (u.op.h === v.op.h) b.link(u.op, v.op); else b.slot([u.op], [v.op]); }
          b.same(u.bar, v.bar).pair(u.lo, v.lo, S).pair(u.hi, v.hi, S).pair(u.body, v.body, S);
          (u.dv || []).forEach((q, i) => b.pair(q, (v.dv || [])[i], S));
          return b;
        case "diff": return b.link(u.c[0], v.c[0]).pair(u.v, v.v, S);
        default: return NONE;
      }
    }
    /** Кесте: ұяшық өз орнында қалады, тек жолдар ауысса ғана бірге жылжиды. */
    function tables(u, v, S) {
      const b = R(u, v), wide = Math.min(u.rows[0].length, v.rows[0].length), rowH = (r) => r.map((q) => q.h).join("|");
      const g = u.rows.map((p, i) => v.rows.map((q, j) => p.reduce((s, c, k) => s + (q[k] && c.h === q[k].h ? c.w : 0), 0) + (i === j ? .9 : 0) + (rowH(p) === rowH(q) ? 1 : 0)));
      assign(g).forEach((j, i) => { if (j >= 0) for (let k = 0; k < wide; k++) b.pair(u.rows[i][k], v.rows[j][k], S); });
      const m = (n) => n.c.filter((q) => q.k === "mark");
      m(u).forEach((q, i) => { if (m(v)[i]) b.link(q, m(v)[i]); });
      b.s += .1;
      return b;
    }
    /** Тізімдер (қосылғыштар, көбейткіштер, теңдік жақтары): ең жақсы жұптау, реті сақталғаны артық; арасында қалғандар бірінің орнына бірі келеді. */
    function lists(u, v, S) {
      const a = parts(u), q = parts(v), b = R(u, v), to = new Array(a.length).fill(-1), from = new Array(q.length).fill(-1);
      if (!a.length || !q.length) return NONE;
      const rs = a.map((x) => q.map((y) => align(x, y, S))), far = (i, j) => Math.min(.12, .03 * Math.abs(i - j)) + (u.k === "eq" && i !== j ? .35 : 0);
      assign(rs.map((l, i) => l.map((r, j) => (keep(r, a[i], q[j], S) ? Math.max(.01, r.s + (r.eq ? .5 : 0) - far(i, j)) : 0)))).forEach((j, i) => { if (j >= 0) { to[i] = j; from[j] = i; b.add(rs[i][j]); if (!rs[i][j].s && !rs[i][j].slots.length) b.slot([a[i]], [q[j]], true); } });
      const gapA = [[]], gapB = [[]], cut = [];
      let top = -1, g = 0;
      a.forEach((p, i) => { if (to[i] > top) { cut.push(to[i]); top = to[i]; gapA.push([]); } else if (to[i] < 0) gapA[gapA.length - 1].push(p); });
      q.forEach((p, j) => { if (g < cut.length && j === cut[g]) { g++; gapB.push([]); } else if (from[j] < 0) gapB[g].push(p); });
      gapA.forEach((x, i) => {
        const y = gapB[i];
        if (!x.length || !y || !y.length || (S && u.k === "sum")) return;
        if (x.length === y.length) x.forEach((p, k) => b.pair(p, y[k], S)); else b.slot(x, y);   // b² - 4ac -> 2² - 4·1·10: a -> 1, c -> 10
      });
      const lead = (n, x) => { const at = n.c.indexOf(x); return at > 0 && n.c[at - 1].src && n.c[at - 1].k !== "txt" ? n.c[at - 1] : null; }, busy = new Set();
      a.forEach((p, i) => {                                   // «·», «=», үтір өзі тіркелген бөлікпен бірге жүреді
        const j = to[i], x = j > 0 && i > 0 && !u.virt && !v.virt ? lead(u, p) : null, y = x && lead(v, q[j]);
        if (y && x.h === y.h && !busy.has(y.i)) { b.link(x, y); busy.add(y.i); }
      });
      if (u.k === "eq" && !busy.size && a.length > 1 && q.length > 1) b.same(u.c[1], v.c[1]);
      return b.own.length || b.sub.length || b.slots.length ? b : NONE;
    }

    /* ---------- мәні тең бөліктер: алгебра ---------- */
    const prod3 = (f) => f.reduce((s, q) => s && q.v && op3(times, s, q.v), [num(1), num(1), num(1)]);
    const xOf = (n) => { const l = [...free(n, new Set())].filter((s) => !/^[CK](_|$)/.test(s)); return l.length === 1 ? l[0] : "x"; };
    /** (…)' не d/dx (…): туындысы алынатын өрнек. */
    const primed = (n) => (n.k === "pow" && n.sup && n.sup.s === "′" && n.base.k === "fence" ? n.base : n.k === "prod" && n.c.length === 2 && n.c[0].k === "frac" && n.c[0].a.s === "d" ? n.c[1] : null);
    /** Қосылғыштар; deep = 1 болса, жақшалар ашылады: (a + b)(c + d) -> ac, ad, bc, bd, әрқайсысы өз көбейткіштерімен. */
    function atoms(n, deep) {
      const p = strip(n), c = p.k === "sum" ? p.c : [p];
      return c.flatMap((q) => (deep ? unfold(q) : [{ n: q, f: null, v: semOf(q) }]));
    }
    const full = (t) => { if (!t.f) { const q = facts(t.n); t.f = q.f; t.sg = q.sg; t.bar = q.bar; } return t; };
    function unfold(q) {
      const F = facts(q), minusN = F.sg.filter((s) => s.s === "−").length;
      let acc = [{ f: [], sg: F.sg.slice(), bar: F.bar, v: [num(1), num(1), num(1)].map((z) => (minusN % 2 ? minus(z) : z)) }];
      for (const f of F.f) {
        let b = strip(f.n), wrap = null;
        if (b.k === "int" || (b.k === "big" && /^(∑|lim)$/.test(b.op.s))) { const i = strip(b.body); if (i.k === "sum") { wrap = b; b = i; } }
        let opts = null;
        if (b.k === "sum" && wrap) opts = b.c.map((t) => { const s = t.k === "term" ? t.sg : null, body = s ? t.body : t, g = facts(virt(wrap.k, { op: wrap.op, lo: wrap.lo, hi: wrap.hi, body, dv: wrap.dv }, [wrap.op, wrap.lo, wrap.hi, body].concat(wrap.dv || []))); return { f: g.f, sg: (s ? [s] : []).concat(g.sg) }; });
        else if (b.k === "sum" && f.e === 1) opts = b.c.map((t) => { const g = facts(t); return { f: g.f, sg: g.sg, bar: g.bar }; });
        else if (b.k === "sum" && (f.e === 2 || f.e === 3) && b.c.length <= 3) {   // (a + b)²: a², 2ab, b²
          opts = [];
          const pick = (from, left, list) => { if (!left) { opts.push(list); return; } for (let i = from; i < b.c.length; i++) pick(i, left - 1, list.concat(i)); };
          pick(0, f.e, []);
          opts = opts.map((l) => {
            const cnt = l.reduce((m, i) => m.set(i, (m.get(i) || 0) + 1), new Map()), o = { f: [], sg: [], c: [1, 1, 2, 6][f.e] };
            cnt.forEach((m, i) => { o.c /= [1, 1, 2, 6][m]; const g = facts(b.c[i]); g.f.forEach((z) => o.f.push({ n: z.n, x: z.x.concat(m > 1 ? f.x : []), v: z.v && z.v.map((y) => power(y, num(m))), e: z.e === null ? null : z.e * m })); for (let k = 0; k < m; k++) o.sg = o.sg.concat(g.sg); });
            if (o.c > 1) o.x = f.x;
            return o;
          });
        }
        if (!opts) opts = [{ f: [f], sg: [] }];
        if (opts.length * acc.length > 40) return [{ n: q, f: null, v: semOf(q) }];
        acc = acc.flatMap((a) => opts.map((o) => { let v = a.v && prod3(o.f) && op3(times, a.v, prod3(o.f)); if (v && o.sg.filter((s) => s.s === "−").length % 2) v = v.map((z) => minus(z)); if (v && o.c > 1) v = v.map((z) => times(z, num(o.c))); return { f: a.f.concat(o.f), sg: a.sg.concat(o.sg), bar: a.bar.concat(o.bar || []), x: (a.x || []).concat(o.x || []), v }; }));
      }
      return acc;
    }
    /** Q-дың әр мүшесі P-ның қай мүшелерінен құралған: алдымен бірдейлері, сосын 2-4 мүшенің қосындысы. */
    function cover(P, Q, single) {
      if (P.length > 14 || Q.length > 14 || P.concat(Q).some((t) => !t.v || t.v.some((z) => !z || isM(z)))) return null;
      const out = [], p = new Set(P), q = new Set(Q), h = (t) => (t.n ? t.n.h : ""), near = (test) => Q.forEach((y, j) => { if (!q.has(y)) return; let best = null; P.forEach((x, i) => { if (p.has(x) && test(x, y) && (!best || Math.abs(i - j) < Math.abs(P.indexOf(best) - j))) best = x; }); if (best) { out.push([[best], [y]]); p.delete(best); q.delete(y); } });
      near((x, y) => x.n && y.n && !x.d && !y.d && h(x) === h(y)); near((x, y) => eq3(x.v, y.v));
      if (single) return { out, p: [...p], q: [...q], done: (2 * out.length) / (P.length + Q.length) };
      const subset = (many, one) => {
        for (let size = 2; size <= Math.min(many.length, 4); size++) {
          const idx = Array.from({ length: size }, (_, i) => i);
          for (;;) {
            const set = idx.map((i) => many[i]);
            if (eq3(set.slice(1).reduce((s, t) => op3(plus, s, t.v), set[0].v), one.v)) return set;
            let i = size - 1;
            while (i >= 0 && idx[i] === many.length - size + i) i--;
            if (i < 0) break;
            idx[i]++;
            for (let j = i + 1; j < size; j++) idx[j] = idx[j - 1] + 1;
          }
        }
        return null;
      };
      [...q].forEach((y) => { const set = subset([...p], y); if (set) { out.push([set, [y]]); q.delete(y); set.forEach((x) => p.delete(x)); } });
      [...p].forEach((x) => { const set = subset([...q], x); if (set) { out.push([[x], set]); p.delete(x); set.forEach((y) => q.delete(y)); } });
      const all = P.length + Q.length, zero = (set) => set.size && isZero([...set].slice(1).reduce((s, t) => op3(plus, s, t.v), [...set][0].v)), free0 = (t) => isZero(t.v, true) && P.concat(Q).some((z) => z.v.some((w) => isNaN(w[0])));
      if (!q.size && zero(p)) p.clear();                      // 2x - 2x жойылады
      if (!p.size && zero(q)) q.clear();
      if (!p.size) q.forEach((t) => { if (free0(t)) q.delete(t); });   // + C
      return { out, p: [...p], q: [...q], done: (all - p.size - q.size) / all };
    }
    /** Мүшенің «+», «−» белгілері: алдымен бірдейі, болмаса алғашқысы өзгеріп ұшады. */
    function signs(b, from, to) {
      from = from.slice(); let hit = false;
      to.forEach((t) => { const i = from.findIndex((s) => s.s === t.s); if (i >= 0) { b.link(from.splice(i, 1)[0], t); hit = true; } });
      if (!hit && from.length && to.length) b.link(from[0], to[0], "f");
    }
    /** Бір не бірнеше мүше (ps) бір мүшеге (q) айналды: негізі бірдей көбейткіштер ұшады, көрсеткіштері мен сандары жаңа мәнге бірігеді. */
    function tie(b, ps, q, more) {
      ps.forEach(full); full(q);
      const left = ps.map((p) => p.f.slice()), rest = q.f.slice(), many = ps.length > 1, drop = (l, x) => l.splice(l.indexOf(x), 1), linked = [];
      const bind = (f, g, k) => { linked.push(f); if (f.n.src || f.n.h === g.n.h) b.zip(f.n, g.n, k); };
      const powers = (fs, g) => {                              // көрсеткіштер: x²·x³ -> x⁵
        const x = fs.flatMap((f) => f.x), y = g.x;
        if (x.length === y.length && x.every((n, i) => n.h === y[i].h)) x.forEach((n, i) => b.zip(n, y[i])); else if (x.length && y.length) { const hit = y.filter((n) => x.some((m) => m.h === n.h && !n.src)); hit.forEach((n) => b.zip(x.find((m) => m.h === n.h), n)); b.slot(x, y, true); }
      };
      q.f.forEach((g) => {
        const isN = numF(g);
        if (isN && many) return;
        const fs = [];
        left.forEach((l) => l.slice().forEach((f) => { if (f.n.h === g.n.h && (isN ? !fs.length && f.v && g.v && eq3(f.v, g.v) : (f.e === null || g.e === null || f.e * g.e > 0))) { fs.push(f); drop(l, f); } }));
        if (!fs.length) return;
        fs.forEach((f, i) => bind(f, g, i ? "m" : ""));
        left.forEach((l) => l.slice().forEach((f) => { if (!isN && f.n.h === g.n.h) { fs.push(f); drop(l, f); } }));   // бөлімдегі дәл сондай негіз қысқарды
        powers(fs, g);
        drop(rest, g);
      });
      if (!many) {
        rest.slice().forEach((g) => { if (g.n.src) return; const f = left[0].find((t) => !t.n.src && t.v && g.v && eq3(t.v, g.v)); if (!f) return; const r = align(f.w || f.n, g.w || g.n, 1); if (r.s > 0) { b.add(r); drop(left[0], f); drop(rest, g); } });
        rest.slice().forEach((g) => { if (g.n.src || !g.v) return; const f = left[0].find((t) => t.n.k === g.n.k && !t.n.src); if (!f) return; const r = align(f.n, g.n, 1); if (keep(r, f.n, g.n, 1) && r.l > 0) { b.add(r); drop(left[0], f); drop(rest, g); powers([f], g); } });
      }
      const nodes = (l) => l.flatMap((f) => [f.n].concat(f.x)), x = left.flatMap(nodes).concat(ps.flatMap((p) => p.x || [])), y = nodes(rest).concat(more || []);
      if (!many && left[0].length > 1 && rest.length > 1) {   // 2·3·x·5 -> 6·5x: көбейтіндісі тең топтар
        rest.slice().forEach((g) => { if (!g.v) return; const l = left[0]; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) if (l[i].v && l[j].v && eq3(op3(times, l[i].v, l[j].v), g.v)) { b.slot(nodes([l[i], l[j]]), nodes([g]), true); drop(rest, g); l.splice(j, 1); l.splice(i, 1); return; } });
        b.slot(left.flatMap(nodes), nodes(rest), true);
      } else if (y.length) b.slot(x.length ? x : linked.length && many ? [] : x, y, true);
      signs(b, ps.flatMap((p) => p.sg), q.sg);
      if (q.bar.length) ps.flatMap((p) => p.bar).slice(0, 4).forEach((t, i) => b.link(t, q.bar[Math.min(i, q.bar.length - 1)], i && i >= q.bar.length ? "m" : ""));
      return b;
    }
    /** ps -> q -дың кері жағы: бір мүше бірнешеуіне бөлінді (қазір A мен B орын ауыстырады). */
    function algebra(u, v) {
      const su = strip(u), sv = strip(v), sums = [su, sv].some((n) => n.k === "sum" || (n.k === "term" && strip(n.body).k === "sum"));
      const ea = semOf(u), eb = semOf(v);
      if (!ea || !eb || ea.some(isM) || eb.some(isM)) return null;
      const inner = (n) => (n.k === "term" ? strip(n.body) : n), deepable = [su, sv].some((n) => /^(prod|frac|pow|int|big|term)$/.test(n.k)) || sums;
      if (sums || (deepable && [su, sv].some((n) => /^(int|big)$/.test(inner(n).k)))) {
        let best = null;
        const P0 = atoms(u, 0), Q0 = atoms(v, 0), one = P0.length > 1 && Q0.length > 1 ? cover(P0, Q0, 1) : null;
        if (one && !one.p.length && !one.q.length) best = one;
        else {
          const rp = one ? one.p : P0, rq = one ? one.q : Q0, wide = (l, deep) => (deep ? l.flatMap((t) => unfold(t.n)) : l);
          for (const [da, db] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
            const P = wide(rp, da), Q = wide(rq, db);
            if (P.length < 2 && Q.length < 2 ? !one || !one.out.length : !one && (P.length < 2 || Q.length < 2)) continue;   // «бүтін көбейтінді = бүтін қосынды» ештеңе айтпайды
            const c = cover(P, Q);
            if (c && one) { c.done = (one.out.length * 2 + c.done * (P.length + Q.length)) / (one.out.length * 2 + P.length + Q.length); }
            if (c && (!best || c.done > best.done + 1e-9 || (c.done > best.done - 1e-9 && c.out.length > best.out.length))) best = c;
          }
          if (best && one) best.out = one.out.concat(best.out);
          if (!best && one && one.out.length) best = one;
        }
        if (!best || best.done < .3) { best = cover(atoms(u, 0), atoms(v, 0)); if (best && best.out.some(([p, q]) => p.length + q.length > 2)) best = null; }   // ∫ f dx -> F + C
        if (!best || best.done < .3) return R(u, v).slot([u], [v], true);
        const b = R(u, v);
        best.out.forEach(([p, q]) => {
          if (p.length === 1 && q.length === 1 && p[0].n && q[0].n && !(p[0].n === u && q[0].n === v)) { const r = align(p[0].n, q[0].n, 1); b.add(r); if (!r.s && !r.slots.length) b.slot([p[0].n], [q[0].n], true); return; }
          if (best.out.length > 1 && p.length + q.length > 2 && p.concat(q).every((t) => t.n)) { const x = group("sum", p.map((t) => t.n)), y = group("sum", q.map((t) => t.n)), r = algebra(x, y); if (r && r.s > 0) { b.add(r); return; } }
          if (q.length === 1) { tie(b, p, q[0]); return; }
          const rest = [];                                    // 5x -> 2x + 3x: әріптері көшеді, сандары бір топ
          full(p[0]);
          q.forEach((t) => { full(t); t.f.forEach((g) => { const f = !numF(g) && p[0].f.find((z) => z.n.h === g.n.h); if (f) { b.zip(f.n, g.n); if (g.x.length && f.x.length) { if (g.x.map((n) => n.h).join() === f.x.map((n) => n.h).join()) g.x.forEach((n, i) => b.zip(f.x[i], n)); else b.slot(f.x, g.x, true); } } else rest.push(g.n, ...g.x); }); signs(b, p[0].sg, t.sg); });
          b.slot(p[0].f.filter((f) => numF(f) || !q.some((t) => t.f.some((g) => g.n.h === f.n.h))).flatMap((f) => [f.n].concat(f.x)), rest, true);
        });
        if (best.p.length && best.q.length) b.slot(best.p.flatMap((t) => (t.n ? [t.n] : full(t).f.flatMap((f) => [f.n].concat(f.x)))), best.q.flatMap((t) => (t.n ? [t.n] : full(t).f.flatMap((f) => [f.n].concat(f.x)))), true);
        return b;
      }
      const p = { n: u }, q = { n: v };
      full(p); full(q);
      if (p.f.length === 1 && q.f.length === 1 && strip(p.f[0].n) === su && strip(q.f[0].n) === sv) return u.k !== v.k || (u.src && v.src) ? R(u, v).slot([u], [v], true) : null;
      return tie(R(u, v), [p], q);
    }

    /* ---------- арнайы ережелер: туынды, шек, интеграл, анықтауыш ---------- */
    /** v = u' (dir = 1) не u = v' (dir = -1) бола ма: xⁿ -> n·xⁿ⁻¹ дегенде көрсеткіш көбейткішке айналады. */
    function calculus(u, v) {
      if (/^(sum|eq|list|term|fence|mat|nil|op|txt)$/.test(u.k) || /^(sum|eq|list|term|fence|mat|nil|op|txt)$/.test(v.k)) return null;
      const x = [...free(u, new Set())].filter((s) => !/^[CK](_|$)/.test(s));
      if (x.length !== 1 && x.indexOf("x") < 0) return null;
      const X = x.length === 1 ? x[0] : "x", at = (n) => { n.dx = n.dx || {}; if (!n.dx[X]) n.dx[X] = [0, 1, 2].map((t) => ev(n, { t, X, pm: 1 })); return n.dx[X]; }, a = at(u), b = at(v), isD = (p, q) => p.every((z, t) => z && q[t] && !isM(z) && !isM(q[t]) && close([z[2], z[3]], q[t], 1e-7) && (Math.abs(z[2]) + Math.abs(z[3]) > 1e-9));
      if (!isD(a, b) && !isD(b, a)) return null;
      const p = full({ n: u }), q = full({ n: v }), r = R(u, v), num1 = [], num2 = [];
      p.f.forEach((f) => {
        const g = !numF(f) && q.f.find((t) => t.n.h === f.n.h && !t.hit);
        if (!g) { num1.push(f.n, ...f.x); return; }
        g.hit = 1;
        r.zip(f.n, g.n);
        if (f.x.length === 1 && g.x.length === 1 && f.x[0].h === g.x[0].h) r.zip(f.x[0], g.x[0]); else { num1.push(...f.x); if (f.x.length && g.x.length) r.slot(f.x, g.x, true, true); else num2.push(...g.x); }
      });
      if (!r.own.length) return null;
      q.f.forEach((g) => { if (!g.hit) num2.push(g.n, ...g.x); delete g.hit; });
      if (num1.length && num2.length) r.slot(num1, num2, true, !isD(a, b));   // x³ -> 3x²: көрсеткіш төмен түседі
      r.shut = [u, v];                                        // қалған цифрлар кездейсоқ ұқсас: 2x -> x² дегенде коэффициент дәрежеге ұшпайды
      return r;
    }
    const holds = (n, test) => test(n) || n.c.some((q) => holds(q, test));
    function flow(u, v, eq) {
      const su = strip(u), sv = strip(v);
      if (!eq) return flux(su, sv, u, v) || calculus(u, v);
      const inner = su.k === "int" && !su.lo && !su.hi && su.body.k !== "nil" && !holds(sv, (n) => n.k === "int") ? su.body : primed(su) && !holds(sv, primed) ? primed(su) : null, r = inner && align(strip(inner), sv, 1);
      return r && (r.s > 0 || r.slots.length) ? Object.assign(R(u, v).add(r), { eq: true }) : null;
    }
    /** (x³ + x²)' = 3x² + 2x: қатынас бүтін өрнекке тексеріледі, сосын әр мүше өз туындысымен (алғашқы функциясымен) жұпталады. */
    function flux(su, sv, u, v) {
      if (su.k !== "sum" && sv.k !== "sum") return null;
      const X = xOf(numeric(su) ? sv : su), P = su.k === "sum" ? su.c : [su], Q = sv.k === "sum" ? sv.c : [sv], val = (n) => { n.dx = n.dx || {}; return n.dx[X] || (n.dx[X] = [0, 1, 2].map((t) => ev(n, { t, X, pm: 1 }))); };
      if (P.concat(Q).some((n) => val(n).some((z) => !z || isM(z)))) return null;
      const d = (n) => ({ n, d: 1, v: val(n).map((z) => [z[2], z[3], 0, 0]) }), w = (n) => ({ n, d: 1, v: val(n).map((z) => [z[0], z[1], 0, 0]) });
      for (const c of [cover(P.map(d), Q.map(w)), cover(P.map(w), Q.map(d))]) {
        if (!c || c.done < 1 || !c.out.some(([p]) => !isZero(p[0].v))) continue;
        const b = R(u, v);
        if (c.out.length < 2 && c.out[0][0].length + c.out[0][1].length > 2) return null;
        c.out.forEach(([p, q]) => { const x = p.map((t) => t.n), y = q.map((t) => t.n), r = x.length + y.length > 2 ? NONE : align(x[0], y[0], 1); if (keep(r, x[0], y[0], 1)) b.add(r); else b.slot(x, y, true); });
        return b;
      }
      return null;
    }
    /** Бір айнымалының орнына мән қою: f(x) -> f(2). Мәннің таңбалары where түйінінен (x -> 2, x = 2, шегі 2) ұшып келеді. */
    function plug(u, v, name, where) {
      const w0 = strip(v), P = u.k === "sum" ? u.c : [u], Q = w0.k === "sum" ? w0.c : [v], put = (n) => [0, 1, 2].map((t) => { const E = { t, X: "x", pm: 1 }, p = ev(where, E); return p && !isM(p) ? ev(n, with_(E, name, [p[0], p[1], 0, 0])) : null; });
      const c = P.length > 1 && !leaves(v).some((t) => t.h === name) ? cover(P.map((n) => ({ n, d: 1, v: put(n) })), Q.map((n) => ({ n, d: 1, v: sem(n) }))) : null;
      if (c && c.done === 1 && c.out.every(([p, q]) => p.length === 1 && q.length === 1)) {   // 4xy - 3y²/2 + 2y, y = 2x -> 8x² - 6x² + 4x
        const b = R(u, v), z = strip(where);
        c.out.forEach(([[p], [q]]) => {
          const x = p.n, y = q.n;
          if (!free(x, new Set()).has(name)) { b.add(align(x, y, 1)); return; }
          const r = align(x, y, 0), body = (n) => (n.k === "term" ? n.body : n), hit = [];
          (function dig(w) { w.slots.forEach((s) => { if (s.a.length === 1 && s.b.length === 1 && nameOf(s.a[0]) === name && strip(s.b[0]).h === z.h) hit.push(strip(s.b[0])); }); w.sub.forEach(dig); })(r);
          signs(b, x.k === "term" ? [x.sg] : [], y.k === "term" ? [y.sg] : []);
          if (hit.length) { b.add(r); hit.forEach((n) => b.zip(z, n)); return; }   // 3y -> 3·2
          const from = leaves(body(x)).concat(leaves(z)), used = new Set();
          leaves(body(y)).forEach((t) => { if (!ABC(t)) return; const f = from.find((w) => w.h === t.h && !used.has(w)); if (f) { used.add(f); b.link(f, t); } });
          b.slot([body(x), z], [body(y)], true, true);
        });
        return b;
      }
      const r = align(u, v, 0), out = [];
      const swap = (s) => { if (s.a.length === 1 && s.b.length === 1 && nameOf(s.a[0]) === name && strip(s.b[0]).h === strip(where).h) out.push([strip(where), strip(s.b[0])]); else if (s.a.some((n) => free(n, new Set()).has(name)) && s.b.every(numeric)) return { a: s.a.concat([where]), b: s.b, eq: true }; return s; };
      const copy = (q) => (q.slots.length || q.sub.length ? Object.assign({}, q, { slots: q.slots.map(swap), sub: q.sub.map(copy) }) : q), b = R(u, v).add(copy(r));
      out.forEach(([p, q]) => b.zip(p, q));
      return b;
    }
    function special(u, v) {
      let r = null;
      const su = strip(u), sv = strip(v);
      if (su.k === "big" && su.op.s === "lim" && su.lo && su.lo.k === "eq" && sv.k !== "big") {
        const to = su.lo.c[2], x = plug(su.body, v, nameOf(su.lo.c[0]), to.k === "pow" && to.sup ? to.base : to);
        if (x.s > (r ? r.s : 0) || !r) r = x;
      }
      if (su.k === "int" && sv.k === "at" && su.lo && su.hi) {
        const b = R(u, v), val = (n) => (n && n.k === "eq" ? n.c[2] : n);
        b.pair(su.lo, val(sv.lo), 1).pair(su.hi, val(sv.hi), 1).pair(strip(su.body), strip(sv.body), 1);
        b.slot([su.op].concat(su.dv), [sv.bar], true);
        r = b;
      }
      if (su.k === "at" && su.lo && su.hi && sv.k === "sum") {  // F(x)|_a^b -> F(b) - F(a)
        const vs = [...free(su.body, new Set())], eqn = su.lo.k === "eq" ? su.lo : null, x = eqn ? nameOf(eqn.c[0]) : vs.length === 1 ? vs[0] : null, val = (n) => (n.k === "eq" ? n.c[2] : n);
        if (x) {
          const F = (n) => { const z = [0, 1, 2].map((t) => { const p = ev(val(n), { t, X: "x", pm: 1 }); return p && !isM(p) ? ev(su.body, with_({ t, X: "x", pm: 1 }, x, [p[0], p[1], 0, 0])) : null; }); return z.every(Boolean) ? z : null; }, hi = F(su.hi), c = sv.c;
          for (let i = 1; hi && i < c.length; i++) {
            const head = c.slice(0, i), tail = c.slice(i), h3 = head.slice(1).reduce((s, t) => s && semOf(t) && op3(plus, s, semOf(t)), semOf(head[0]));
            if (!h3 || !eq3(h3, hi)) continue;
            const b = plug(strip(su.body), group("sum", head), x, val(su.hi)), one = tail.length === 1 && tail[0].k === "term" ? tail[0].body : null;
            if (one) b.add(plug(strip(su.body), one, x, val(su.lo)));
            else b.slot([su.lo], tail, true);
            r = b;
            break;
          }
        }
      }
      const M = su.k === "fence" && su.o && su.o.s === "∣" && su.body.k === "mat" ? su.body : su.k === "fnc" && su.f.s === "det" && strip(su.arg).k === "fence" && strip(su.arg).body.k === "mat" ? strip(su.arg).body : null;
      if (M) { const x = minors(u, v, M); if (x) r = x; }
      const G = su.k === "prod" && parts(su).map((q) => (q.k === "fence" && q.body.k === "mat" ? q.body : null));
      if (G && G.length === 2 && G[0] && G[1] && sv.k === "fence" && sv.body.k === "mat") r = rowsByCols(u, v, G[0], G[1], sv);
      return r;
    }
    /** Анықтауыш: әр көбейтінді өз диагоналінен (ұяшықтарынан) жиналады; минор - өз жолдары мен бағандарынан. */
    function minors(u, v, M) {
      const b = R(u, v), n = M.rows.length, cell = (i, j) => M.rows[i][j], perms = (k) => (k ? perms(k - 1).flatMap((p) => Array.from({ length: k }, (_, i) => [...p.slice(0, i), k - 1, ...p.slice(i)])) : [[]]);
      let hits = 0;
      const terms = strip(v).k === "sum" ? strip(v).c : [strip(v)];
      terms.forEach((t) => {
        const fs = facts(t).f.map((f) => f.n), sub = fs.find((f) => f.k === "fence" && f.body.k === "mat");
        if (sub) {
          const m = sub.body.rows, others = fs.filter((f) => f !== sub);
          for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
            const rest = M.rows.filter((_, p) => p !== i).map((r) => r.filter((_, q) => q !== j));
            if (rest.length !== m.length || !rest.every((r, p) => m[p].length === r.length && r.every((c, q) => c.h === m[p][q].h)) || (others.length === 1 && strip(others[0]).h !== strip(cell(i, j)).h)) continue;
            rest.forEach((r, p) => r.forEach((c, q) => b.zip(c, m[p][q])));
            if (others.length === 1) b.zip(strip(cell(i, j)), strip(others[0]));
            hits++;
            return;
          }
          return;
        }
        if (n > 3 || fs.length !== n) return;
        const p = perms(n).find((s) => { const l = s.map((j, i) => strip(cell(i, j)).h).sort().join("|"); return l === fs.map((f) => strip(f).h).sort().join("|"); });
        if (!p) return;
        const pool = p.map((j, i) => strip(cell(i, j)));
        fs.forEach((f) => { const at = pool.findIndex((c) => c.h === strip(f).h); b.zip(pool[at], strip(f)); pool.splice(at, 1); });
        hits++;
      });
      return hits ? b : null;
    }
    /** Матрицалар көбейтіндісі: (i, j) ұяшығы - бірінші матрицаның i-жолы мен екіншісінің j-бағаны. */
    function rowsByCols(u, v, P, Q, W) {
      const own = strip(u).c.filter((q) => q.k === "fence"), b = R(u, v).same(own[0].o, W.o).same(own[1].z, W.z);
      W.body.rows.forEach((r, i) => r.forEach((cell, j) => {
        const line = P.rows[i] || [], col = Q.rows.map((q) => q[j]).filter(Boolean), t = cell.k === "sum" ? cell.c : [cell], used = new Set();
        if (t.length === line.length && line.length === col.length && t.every((q, k) => { const f = facts(q).f.map((z) => strip(z.n).h), want = [strip(line[k]), strip(col[k])].flatMap((z) => facts(z).f.map((y) => strip(y.n).h)); return f.slice().sort().join("|") === want.sort().join("|"); })) t.forEach((q, k) => { const pool = [strip(line[k]), strip(col[k])].flatMap((z) => facts(z).f.map((y) => strip(y.n))); facts(q).f.forEach((f) => { const at = pool.findIndex((z, m) => z.h === strip(f.n).h && !used.has(k + "." + m)); if (at >= 0) { used.add(k + "." + at); b.zip(pool[at], strip(f.n)); } }); });
        else b.slot(line.concat(col), [cell], true);
      }));
      return b;
    }

    /* ---------- қорытынды: жұптар, орын ауыстырғандар, көшірмелер ---------- */
    const TA = A.T, TB = B.T, inA = TA.slice(rootA.from, rootA.to), inB = TB.slice(rootB.from, rootB.to), a2 = new Array(TA.length).fill(-1), b2 = new Array(TB.length).fill(-1), pairs = [], slots = [], spare = [], boxes = [], seen = new Set(), shutA = new Set(), shutB = new Set();
    const add = (i, j, k) => {
      if (seen.has(i + "," + j)) return;
      seen.add(i + "," + j);
      k = b2[j] >= 0 ? "m" : a2[i] >= 0 && k !== "f" ? "c" : k === "m" || k === "c" ? "" : k;
      pairs.push({ a: i, b: j, k });
      if (a2[i] < 0) a2[i] = j;
      if (b2[j] < 0) b2[j] = i;
    };
    const res = align(rootA, rootB, 0), NA = under(A.N, rootA), NB = under(B.N, rootB);
    (function walkR(r) {
      if (!r || !r.u) return;
      if (!r.u.src && !r.v.src) boxes.push({ u: r.u, v: r.v, eq: !!r.eq, w: r.u.w + r.v.w });
      r.own.forEach(([i, j, k]) => { if (k !== "m") add(i, j, k); });
      r.own.forEach(([i, j, k]) => { if (k === "m") add(i, j, k); });
      r.slots.forEach((q) => slots.push(q));
      if (r.eq && !r.u.src && !r.v.src) spare.push({ a: [r.u], b: [r.v], eq: false });
      if (r.shut) { leaves(r.shut[0]).forEach((t) => shutA.add(t.i)); leaves(r.shut[1]).forEach((t) => shutB.add(t.i)); }
      r.sub.forEach(walkR);
    })(res);
    TA.forEach((t) => { if (t.p && t.p.k === "diff") shutA.add(t.i); }); TB.forEach((t) => { if (t.p && t.p.k === "diff") shutB.add(t.i); });
    boxes.forEach((x) => {                                    // ∫ 1 dx = x: әріп dx-тің өзінен шығады
      const n = strip(x.u), d = x.eq && n.k === "int" && n.dv.length === 1 && n.dv[0].v;
      if (d && d.src && !holds(strip(x.v), (q) => q.k === "int")) leaves(x.v).forEach((t) => { if (t.h === d.h && b2[t.i] < 0) add(d.i, t.i, ""); });
    });
    boxes.push({ u: rootA, v: rootB, eq: !!res.eq, w: 1e9 });
    boxes.sort((p, q) => p.w - q.w);
    const set = (n) => { if (!n.set) n.set = new Set(leaves(n).map((t) => t.i)); return n.set; };
    const bag = (n) => { if (!n.bag) { n.bag = new Map(); leaves(n).forEach((t) => { if (IDENT(t)) n.bag.set(t.h, (n.bag.get(t.h) || 0) + 1); }); } return n.bag; };
    const shared = (u, v) => { let c = 0, m = 0, n = 0; bag(u).forEach((x, h) => { m += x; c += Math.min(x, bag(v).get(h) || 0); }); bag(v).forEach((x) => { n += x; }); return c / Math.max(1, m, n); };
    const info = (n) => leaves(n).reduce((s, t) => s + (t.k === "num" ? (/^[01]$/.test(t.s) ? .25 : t.s.length > 1 ? 1 : .45) : IDENT(t) ? 1 : /^(surd|bar)$/.test(t.k) ? .5 : 0), 0);
    const idle = (map2, n) => leaves(n).every((t) => !IDENT(t) || (map2[t.i] < 0 && !(map2 === a2 ? shutA : shutB).has(t.i))), inMat = (n) => { let p = n.p; while (p && p.k !== "mat") p = p.p; return !!p; };
    const role = (n) => { let p = n.p, q = n; while (p && (p.k === "fence" || p.k === "term")) { q = p; p = p.p; } if (!p) return "top"; return p.k === "pow" ? (q === p.base ? role(p) : q === p.sup ? "sup" : "sub") : p.k === "frac" ? (q === p.b ? "den" : "in") : /^(prod|sum|mat|eq|list)$/.test(p.k) ? (p.p && p.k !== "eq" && p.k !== "list" && p.p.k === "frac" && p === p.p.b ? "den" : p.p && p.p.k === "pow" && p === p.p.sup ? "sup" : "in") : p.k === "root" ? "rad" : p.k === "fnc" ? "arg" : "lim"; };
    const slotted = new Set();
    slots.forEach((q) => q.b.forEach((n) => { if (n.ids === 1) leaves(n).forEach((t) => slotted.add(t.i)); }));
    const home = (p, q) => boxes.find((x) => x.u !== p && x.v !== q && set(x.u).has(leaves(p)[0].i) && set(x.v).has(leaves(q)[0].i)) || boxes[boxes.length - 1];

    const backed = (x, part) => { let hit = 0, a = 0; leaves(x.v).forEach((t) => { if (IDENT(t)) { a += t.w; if (tied.has(t.i)) hit += t.w; } }); return hit >= part * a; }, tied = new Set(pairs.map((p) => p.b));
    /** B-дағы сәйкессіз бөлікке A-дан дәл сондай бөлік іздеу. used = true - алынып қойған бөліктің көшірмесі. */
    function seek(q, used) {
      const cand = NA.filter((p) => p.h === q.h && (used ? !idle(a2, p) : idle(a2, p))), inf = info(q);
      let best = null;
      cand.forEach((p) => {
        const x = home(p, q), cov = shared(x.u, x.v), alikeRole = role(p) === role(q);
        let need;
        if (inf < 1.4 && !x.eq && (used || !(backed(x, .3) && x.u.k === "eq" && x.v.k === "eq") && !(inf >= .9 && cand.length === 1 && q.k === "num" && backed(x, .6)))) return;
        if (inf >= 1.4) need = used ? .3 : .12;
        else if (inf >= .9) need = used ? (x.eq ? .3 : .55) : (x.eq ? .2 : .3);
        else {
          need = used || cand.length > 1 ? .7 : .6;
          if (slotted.has(leaves(q)[0].i) || q.ids !== 1 || (used && (!x.eq || !alikeRole)) || (x.eq && !alikeRole && cov < .99) || inMat(q)) need = 9;
          if (/^[01]$/.test(q.s || "")) need = Math.max(need, .8);
        }
        const score = cov + (alikeRole ? .3 : 0) - .15 * Math.abs(leaves(p)[0].i / inA.length - leaves(q)[0].i / inB.length);
        if (cov >= need && (!best || score > best.score)) best = { p, score };
      });
      return best && best.p;
    }
    const sgOf = (n) => (n.p && n.p.k === "term" && n.p.body === n ? n.p.sg : null);
    for (const used of [false, true]) (function go(n) {
      if (!n.ids) return;
      if (idle(b2, n)) {
        const p = seek(n, used);
        if (p) {
          const x = leaves(p), y = leaves(n), s = sgOf(p), t = sgOf(n);
          y.forEach((q, i) => { if (b2[q.i] < 0) add(x[i].i, q.i, ""); });
          if (t && b2[t.i] < 0 && s && a2[s.i] < 0) add(s.i, t.i, s.h === t.h ? "" : "f");   // таңбасы қосылғышпен бірге: + -> -
          return;
        }
      }
      n.c.forEach(go);
    })(rootB);
    // A-да қалған бөлік B-дағы өз егізіне қосылады: ab + ac -> a(b + c)
    (function go(n) {
      if (!n.ids) return;
      if (idle(a2, n)) {
        const inf = info(n), x = boxes.find((y) => set(y.u).has(leaves(n)[0].i)), t = x && x.eq && inf >= .45 ? NB.filter((q) => q.h === n.h && set(x.v).has(leaves(q)[0].i) && b2[leaves(q)[0].i] >= 0) : [];
        if (t.length && (inf >= .9 || shared(x.u, x.v) >= .7) && !slots.some((s) => s.eq && s.a.some((q) => set(q).has(leaves(n)[0].i)))) { const q = t.sort((c, d) => Math.abs(leaves(c)[0].i - leaves(n)[0].i) - Math.abs(leaves(d)[0].i - leaves(n)[0].i))[0]; leaves(n).forEach((c, d) => { if (a2[c.i] < 0) add(c.i, leaves(q)[d].i, "m"); }); return; }
      }
      n.c.forEach(go);
    })(rootA);

    // Қабық мазмұнымен бірге жүреді: бөлшек сызығы, түбір, жақша, функция аты
    const shell = (n) => (n.src ? null : n.k === "frac" && n.bar ? [n.bar] : n.k === "root" ? [n.sign] : n.k === "fence" && n.o && n.z ? [n.o, n.z] : n.k === "fnc" ? [n.f] : n.k === "int" || n.k === "big" ? [n.op] : null);
    NB.forEach((f) => {
      const own = shell(f);
      if (!own || own.some((t) => b2[t.i] >= 0)) return;
      const cnt = new Map();
      leaves(f).forEach((t) => { if (!IDENT(t) || b2[t.i] < 0 || own.indexOf(t) >= 0) return; let p = TA[b2[t.i]].p; while (p && !(p.k === f.k && shell(p) && shell(p).every((q, i) => q.h === own[i].h))) p = p.p; if (p) cnt.set(p, (cnt.get(p) || 0) + 1); });
      const list = [...cnt].sort((p, q) => q[1] - p[1]).map((p) => p[0]).filter((p) => shell(p).every((q) => a2[q.i] < 0));
      list.slice(0, f.k === "frac" ? 4 : 1).forEach((p) => shell(p).forEach((q, i) => add(q.i, own[i].i, "")));
    });

    // Орнына келген бөліктер: сәйкессіз қалған таңбалар ғана. Мәні тең топта A жағы түгел қатысады (2·5 -> 10 мен 2·3 -> 6 екі рет те 2-ні алады)
    const swaps = [], doneB = new Set(), partner = new Map();
    pairs.forEach((p) => { if (!partner.has(p.a)) partner.set(p.a, []); partner.get(p.a).push(p.b); });
    const isNew = (t) => { const n = t.k === "op" && t.p && t.p.k === "term" && t.p.sg === t ? t.p.body : t; return /^[CK]$/.test((n.k === "pow" ? n.base : n).s || "") && !inA.some((q) => q.h === ((n.k === "pow" ? n.base : n).h)); };
    const size = (q) => q.a.concat(q.b).reduce((s, n) => s + n.w, 0), usedA = new Set();
    slots.sort((p, q) => size(p) - size(q)).concat(spare.map((q) => Object.assign(q, { last: true })).sort((p, q) => size(p) - size(q))).forEach((q) => {
      const y = q.b.flatMap((n) => leaves(n)).filter((t) => b2[t.i] < 0 && !doneB.has(t.i) && !(q.last && isNew(t))), own = new Set(q.b.flatMap((n) => leaves(n).map((t) => t.i)));
      const x = q.a.flatMap((n) => leaves(n)).filter((t) => (q.eq ? !(partner.get(t.i) || []).some((j) => own.has(j)) && (IDENT(t) || a2[t.i] < 0) : a2[t.i] < 0 && !usedA.has(t.i)));
      if (!x.length || !y.length || (!x.some(IDENT) && !y.some(IDENT))) return;
      if (y.every((t) => !IDENT(t)) && q.eq && x.some((t) => a2[t.i] >= 0)) return;
      if (q.last && !(x.some(IDENT) && y.some(IDENT))) return;
      const twin = q.eq || q.last ? y.filter((t) => !IDENT(t)).filter((t) => { const f = x.find((z) => z.h === t.h && a2[z.i] < 0 && !usedA.has(z.i)); if (f) add(f.i, t.i, ""); return !!f; }) : [];
      const y1 = y.filter((t) => twin.indexOf(t) < 0), x1 = twin.length ? x.filter((t) => IDENT(t) || a2[t.i] < 0) : x;
      if (!y1.length || !x1.length || (twin.length && !y1.some(IDENT))) return;
      y1.forEach((t) => doneB.add(t.i)); x1.forEach((t) => usedA.add(t.i));
      swaps.push({ a: [...new Set(x1.map((t) => t.i))], b: y1.map((t) => t.i), eq: q.eq || !!q.last });
    });
    // 3x = 6 -> x = 2: жоғалған көбейткіш (қосылғыш) жаңа санның ішінде
    swaps.forEach((s) => {
      if (s.eq) return;
      const node3 = (T, l) => (l.length === 1 ? sem(T[l[0]]) : null), a = node3(TA, s.a), b = node3(TB, s.b);
      if (!a || !b || a.some(isM) || b.some(isM) || eq3(a, b)) return;
      const g = inA.find((t) => t.k === "num" && a2[t.i] < 0 && !usedA.has(t.i) && [times, over, plus, (p, q) => plus(p, minus(q))].some((f) => { const r = op3(f, a, sem(t)); return r && eq3(r, b); }));
      if (g) { s.a.push(g.i); usedA.add(g.i); }
    });
    const gone = inA.filter((t) => a2[t.i] < 0 && !usedA.has(t.i)).map((t) => t.i), fresh = inB.filter((t) => b2[t.i] < 0 && !doneB.has(t.i)).map((t) => t.i);
    let hit = 0, all = 0;
    inB.forEach((t) => { if (IDENT(t)) { all += t.w; if (b2[t.i] >= 0) hit += t.w; } });
    let core = res;                                           // сыртқы қабықтарсыз сәйкескен бөлік
    while (core.sub.length === 1 && !core.own.length && !core.slots.length) core = core.sub[0];
    const okA = new Set(), okB = new Set(), sumW = (l, f) => l.reduce((t, q) => t + (IDENT(q) && f(q) ? q.w : 0), 0), wide = core.u || rootA;
    pairs.forEach((q) => { okA.add(q.a); if (q.k !== "c") okB.add(q.b); }); swaps.forEach((q) => { if (q.eq) { q.a.forEach((i) => okA.add(i)); q.b.forEach((i) => okB.add(i)); } });
    const total = sumW(leaves(wide), () => 1) + sumW(inB, () => 1), fit = total ? (sumW(leaves(wide), (q) => okA.has(q.i)) + sumW(inB, (q) => okB.has(q.i))) / total : 0;
    return { pairs, swaps, gone, fresh, fit, sim: all ? hit / all : 0, eq: !!res.eq, exact: !!(core.exact && core.v && core.v.to - core.v.from >= rootB.to - rootB.from) };
  }

  /* =====================================================================
   *  4. Шешімнің желісі: әр жолдың әр бөлігі қай жолдан шыққаны. Тізбек (a = b = c) теңдік бойынша бөлініп, әр жағы өз көршісінен өседі.
   *     film(task) -> { lines: [{ step, text, tex, t: ағаш, segs: [{ from, to, prev, links, swaps, gone, fresh, src }] }] }; links [{ l, a, b, k }]: l жолының a таңбасы осы жолдың b таңбасына ұшады.
   * ===================================================================== */
  const isText = (s) => s.includes("$") || /[а-яәғқңөұүһіё]/i.test(s.replace(/\\text\{[^{}]*\}/g, ""));
  const CHAIN = /^[=≈∼→≅⟶]$/;
  /** Ағаштың көрші балаларынан бөлік: a = b (тізбектің басы). */
  function slice(p, c) { const n = virt(p.k, {}, c); n.virt = false; n.id = "s" + n.id; n.from = c[0].from; n.to = c[c.length - 1].to; n.d = p.d; n.p = p.p; return n; }
  const isDef = (q) => q.k === "eq" && q.c.length === 3 && q.c[1].s === "=" && !!nameOf(q.c[0]) && numeric(q.c[2]) && q.c[2].ids === 1;
  const isHead = (n) => !!nameOf(n) || (n.k === "prod" && n.c.length === 2 && nameOf(n.c[0]) && n.c[1].k === "fence") || (n.k === "fence" && !!nameOf(n.body)) || (n.k === "prod" && n.c.length === 2 && /^[Δd]$/.test(n.c[0].s || "")) || (n.k === "frac" && n.a.c.length === 2 && /^[d∂Δ]$/.test(n.a.c[0].s || ""));
  /** Жолды кезек-кезек шығатын бөліктерге бөлу: n - сәйкестендірілетін түйін, from..to - таңбалары (алдындағы «=» пен үтір бірге), prev - тізбектегі алдыңғы жағы. */
  function segments(t) {
    const out = [], root = t.root, cl = root.k === "list" ? root.c : [root];
    let lead = null;
    const put = (n, from, to, prev) => { out.push({ n, from: lead === null ? from : lead, to, prev: prev || null }); lead = null; };
    if (root.k === "list" && cl.every((q) => q.src || isDef(q))) { put(root, root.from, root.to); return out; }   // a = 1, b = 2: бірге шығады
    cl.forEach((q) => {
      if (q.src && q.k !== "num" && q.k !== "var") { if (q.k === "sep" && out.length && lead === null) out[out.length - 1].to = q.to; else if (lead === null) lead = q.from; return; }
      if (q.k !== "eq" || !q.c.every((r, i) => i % 2 === 0 || CHAIN.test(r.s))) { put(q, q.from, q.to); return; }
      const c = q.c, same = alike(c[0], c[2]), head = isHead(c[0]);
      if (c.length === 3 && !same) { put(q, q.from, q.to); return; }
      let i = 2;
      if (same && !head) put(c[0], c[0].from, c[0].to); else { put(c.length === 3 ? q : slice(q, c.slice(0, 3)), c[0].from, c[2].to); i = 4; }
      for (; i < c.length; i += 2) put(c[i], c[i - 1].from, c[i].to, c[i - 2]);
    });
    if (lead !== null) { if (out.length) out[out.length - 1].to = root.to; else put(root, root.from, root.to); }
    return out;
  }

  /** Теңдеудің сол жағы минус оң жағы. */
  const side3 = (n) => { const a = sem(n.c[0]), b = sem(n.c[2]); return a && b ? op3((p, q) => plus(p, minus(q)), a, b) : null; };
  const flat3 = (a) => a && a.every((z) => z && !isM(z) && isFinite(z[0]) && isFinite(z[1]));
  /** v шынымен u-дан шыға ала ма: "eqn" - теңдеу ретінде байланысты (пропорционал, шешімі, туындысы, мән қойылған), true - мәні тең, false - жоқ, null - есептей алмадық. */
  function related(u, v) {
    if (u.h === v.h) return true;
    const ru = rowsOf(u), rv = rowsOf(v);
    if (ru && rv) { const ok = rv.filter((q) => ru.some((p) => p.h === q.h || related(p, q) === true)).length; return ok * 2 >= rv.length ? "eqn" : null; }   // жүйе: жолдарының кемінде жартысы бұрынғыдан
    if (u.k !== "eq" || v.k !== "eq" || u.c.length < 3 || v.c.length < 3) {
      const e = u.k === "eq" ? u.c.filter((q) => !q.src) : [u], a = v.k === "eq" ? null : sem(v);
      if (v.k === "eq") return isHead(v.c[0]) && e.some((q) => sem(q)) && sem(v.c[2]) ? e.some((q) => alike(q, v.c[2])) || (sameTable(u, v.c[2]) ? null : false) : sameTable(u, v) ? null : sem(v.c[0]) && sem(v.c[2]) ? false : null;
      return !a || !e.some((q) => sem(q)) ? null : e.some((q) => alike(q, v)) || (sameTable(u, v) ? null : false);
    }
    const hu = headName(u.c[0]), hv = headName(v.c[0]), E = (t) => ({ t, X: "x", pm: t === 2 ? -1 : 1 });
    if (hu && hv && hv === hu + "′" && u.c[2] && slope(u.c[2], v.c[2])) return "eqn";
    const f = side3(u), g = side3(v);
    if (!flat3(f) || !flat3(g)) return alike(u.c[2], v.c[2]) && hu === hv ? "eqn" : null;
    const r = op3(over, g, f);
    if (flat3(r)) {
      if (close(r[0], r[1]) && close(r[0], r[2])) return "eqn";   // мүше көшірілді, екі жағы бір санға көбейтілді
      const near = (n) => !n.src && sem(n) && flat3(sem(n)) && (eq3(sem(n), r) || eq3(op3(times, sem(n), r), [ONE, ONE, ONE].map((z) => [z[0], z[1], 0, 0])));
      if (leafless(u).concat(leafless(v)).some(near)) return "eqn";   // бөліміне көбейтілді
    }
    const name = nameOf(v.c[0]), at = (n, val) => [0, 1, 2].map((t) => { const p = ev(val, E(t)); return p && !isM(p) ? ev(n, with_(E(t), name, p)) : null; });
    if (name && free(u, new Set()).has(name) && !free(v.c[2], new Set()).has(name)) { const a = at(u.c[0], v.c[2]), b = at(u.c[2], v.c[2]); if (flat3(a) && flat3(b)) return eq3(a.map(cut4), b.map(cut4), 1e-7) ? "eqn" : false; }   // x = 2 - шешімі
    const gonePart = [...free(u, new Set())].filter((x) => !free(v, new Set()).has(x));   // x орнына мән қойылды: f(x) = x² -> f(3) = 3²
    for (const x of gonePart.slice(0, 2)) for (const n of leafless(v, true).slice(0, 12)) {
      const plug1 = (q) => [0, 1, 2].map((t) => { const p = ev(n, E(t)); return p && !isM(p) ? ev(q, with_(E(t), x, [p[0], p[1], 0, 0])) : null; }), a = plug1(u.c[2]), b = sem(v.c[2]);
      if (flat3(a) && flat3(b) && eq3(a.map(cut4), b.map(cut4))) return "eqn";
    }
    return false;
  }
  const steady = (n) => { const a = sem(n); return !!a && flat3(a) && close(a[0], a[1]) && close(a[0], a[2]); };   // мәні айнымалыға тәуелсіз
  const cut4 = (z) => [z[0], z[1], 0, 0];
  /** Теңдеулер жүйесінің жолдары. */
  const rowsOf = (n) => { const m = n.k === "fence" ? n.body : n; return m.k === "mat" && m.rows.every((r) => r.some((q) => q.k === "eq")) ? m.rows.map((r) => r.find((q) => q.k === "eq")) : null; };
  const leafless = (n, any) => { const out = []; (function go(q) { if (q.src ? any && q.k === "num" : q.k !== "eq") out.push(q); q.c.forEach(go); })(n); return out; };
  const sizeOf = (n) => { const q = n.k === "fence" ? n.body : n; return q.k === "mat" ? q.rows.length + "x" + q.rows[0].length : null; };
  const sameTable = (u, v) => { const a = sizeOf(u); return a && a === sizeOf(v); };
  /** v = u' не u = v' (бір айнымалы бойынша). */
  function slope(u, v) {
    const l = [...free(u, new Set()), ...free(v, new Set())].filter((s) => !/^[CK](_|$)/.test(s)), X = l.indexOf("x") >= 0 || !l.length ? "x" : l[0], at = (n) => [0, 1, 2].map((t) => ev(n, { t, X, pm: 1 })), a = at(u), b = at(v), d = (p, q) => p.every((z, t) => z && q[t] && !isM(z) && !isM(q[t]) && close([z[2], z[3]], q[t], 1e-7));
    return d(a, b) || d(b, a);
  }
  /** ± таңбасы бар өрнектің екі тармағы: z = (-2 ± 6i)/2 -> z₁, z₂. Таңбалардың нөмірі өзгермейді. */
  function branch(t, u, sign) {
    const copy = (n, p) => { const c = Object.assign({}, n, { p, sem: undefined, set: undefined, bag: undefined, fr: undefined }), m = new Map(); c.c = n.c.map((q) => { const r = copy(q, c); m.set(q, r); return r; }); ["body", "a", "b", "base", "sup", "sub", "arg", "lo", "hi", "sg", "f", "op", "bar", "sign", "idx", "o", "z", "v"].forEach((k) => { if (m.has(n[k])) c[k] = m.get(n[k]); }); if (n.rows) c.rows = n.rows.map((r) => r.map((q) => m.get(q) || q)); if (n.dv) c.dv = n.dv.map((q) => m.get(q) || q); if (n.src && /^[±∓]$/.test(n.s)) { c.s = (n.s === "±") === sign > 0 ? "+" : "−"; c.h = c.s; c.was = n.s; } else if (!n.src) c.h = hash(c); return c; };
    const root = copy(u, null), T = t.T.slice(), N = [];
    (function go(n) { N.push(n); if (n.src) T[n.i] = n; n.c.forEach(go); })(root);
    return { T, N, root };
  }

  /** Сәйкестікке үміткер түйіннің қанша таңбасы ортақ: толық салыстырмай тұрып сұрыптау үшін. */
  function overlap(u, v) {
    const m = new Map();
    let hit = 0, all = 0;
    leaves(u).forEach((t) => { if (IDENT(t)) m.set(t.h, (m.get(t.h) || 0) + 1); });
    leaves(v).forEach((t) => { if (!IDENT(t)) return; all += t.w; const c = m.get(t.h) || 0; if (c) { hit += t.w; m.set(t.h, c - 1); } });
    return all ? hit / all : 0;
  }
  const weightOf = (n) => leaves(n).reduce((s, t) => s + (t.k === "num" ? (/^[01]$/.test(t.s) ? .25 : t.s.length > 1 ? 1 : .45) : IDENT(t) ? 1 : 0), 0);

  function film(task) {
    const lines = [], defs = new Map();
    const push = (o) => { o.l = lines.length; lines.push(o); return o; };
    const parse = (tex) => { try { return tree(tex); } catch (e) { return null; } };
    const inline = (s) => { const out = []; s.replace(/\$([^$]+)\$/g, (_, x) => { out.push(x); return ""; }); return out; };
    /** Мәтін жолының формулалары - кейінгі жолдарға дерек көзі; әрқайсысы жеке «жол», бірақ экранда сөйлемнің ішінде тұрады. */
    const source = (tex, host) => { const t = parse(tex); if (t) push({ step: host.step, host, tex, t, segs: [], quiet: true }); };
    const q = push({ step: -1, i: 0, text: task.q, segs: [] });
    q.in = inline(task.q).map((x) => (source(x, q), lines.length - 1));
    if (task.tex) { const t = parse(task.tex); push({ step: -1, i: 1, tex: task.tex, t, segs: t ? segments(t).map((s) => plain(s)) : [] }); }
    lines.forEach(learn);
    task.steps.forEach((s, step) => (s.lines || []).forEach((x, i) => {
      if (isText(x)) { const o = push({ step, i, text: x, segs: [] }); o.in = inline(x).map((y) => (source(y, o), lines.length - 1)); o.in.forEach((k) => learn(lines[k])); return; }
      const t = parse(x), o = push({ step, i, tex: x, t, segs: [] });
      if (!t) return;
      o.segs = segments(t);
      o.segs.forEach((g, k) => trace(o, g, k));
      learn(o);
    }));
    return { lines, defs };

    function plain(s) { return Object.assign(s, { links: [], swaps: [], gone: [], fresh: range(s.from, s.to), src: null }); }
    /** x = 2 дегенді есте сақтау: кейін x-тің орнына 2 осы жолдан ұшып келеді. */
    function learn(o) {
      if (!o.t) return;
      (function dig(n) {
        if (n.k === "eq") for (let i = 1; i < n.c.length; i += 2) if (/^[=→≈]$/.test(n.c[i].s)) { const name = headName(n.c[0]), v = n.c[n.c.length - 1]; if (name && v.k !== "nil") { if (!defs.has(name)) defs.set(name, []); defs.get(name).push({ l: o.l, n: v, sides: n.c.filter((_, j) => j % 2 === 0 && j) }); } break; }
        n.c.forEach(dig);
      })(o.t.root);
    }
    function trace(o, g, k) {
      plain(g);
      const cand = [], seen = new Set(), add = (l, u, bonus) => { if (!u || !u.ids || seen.has(l + ":" + u.from + "-" + u.to + u.k)) return; seen.add(l + ":" + u.from + "-" + u.to + u.k); const ov = overlap(u, g.n); cand.push({ l, u, bonus, ov }); };
      if (g.prev) add(o.l, g.prev, .5);
      else {
        for (let l = o.l; l >= 0; l--) {
          const p = lines[l];
          if (!p.t) continue;
          const far = o.l - l - (l < o.l ? lines.slice(l, o.l).filter((x) => x.quiet || !x.t).length : 0), pen = -Math.min(.16, .03 * Math.max(0, far - 1)) + (p.step < 0 ? .06 : 0);
          (p === o ? o.segs.slice(0, k) : p.segs).forEach((s, i, all) => { add(l, s.n, pen + (i === all.length - 1 ? .04 : 0)); if (s.n.k === "eq") s.n.c.forEach((c) => { if (!c.src) add(l, c, pen); }); });
          if (p !== o) { add(l, p.t.root, pen + .02); if (p.t.root.k === "list") p.t.root.c.forEach((c) => add(l, c, pen)); (rowsOf(p.t.root) || []).forEach((c) => add(l, c, pen)); }
        }
        if (g.n.k !== "list" && isHead(g.n.k === "eq" ? g.n.c[0] : g.n) && g.n.k === "eq") g.n.c.forEach((c, i) => { if (i === 2) g.rhs = c; });
      }
      let best = null;
      const top = cand.sort((a, b) => b.ov + b.bonus - a.ov - a.bonus).slice(0, 5).filter((c) => c.ov > .15 || g.prev);
      const half = g.n.k === "eq" && isHead(g.n.c[0]) ? g.n.c[2] : g.n;
      for (const c of top) {
        const A = lines[c.l].t, both = !g.prev && leaves(c.u).some((t) => /^[±∓]$/.test(t.s)) && !leaves(g.n).some((t) => /^[±∓]$/.test(t.s)) ? [1, -1] : [0];
        for (const sign of both) {
          const B = sign ? branch(A, c.u, sign) : null, u = B ? B.root : c.u, rel = g.prev ? true : related(u, g.n), m = match(B || A, o.t, u, g.n), fine = g.prev || (m.exact ? weightOf(g.n) >= .9 : sign ? rel && m.fit >= .3 : rel === "eqn" ? m.fit >= .3 && m.sim >= .3 : rel === true ? m.fit >= .3 && m.sim >= (steady(half) ? .5 : .3) && weightOf(half) >= .9 : rel === null && m.fit >= .72);
          if (!fine) continue;
          const score = .5 * m.fit + .5 * m.sim + (m.eq ? .2 : 0) + (m.exact ? .3 : 0) + (rel ? .2 : 0) + c.bonus;
          if (sign) m.pairs.forEach((p) => { if (/^[±∓]$/.test(A.T[p.a].s)) p.k = "f"; });
          if (!best || score > best.score) best = { l: c.l, u: c.u, m, score };
        }
        if (best && best.m.exact && c.bonus >= 0) break;
      }
      const good = !!best;
      const lead = range(g.from, g.n.from);                   // алдындағы «=», үтір
      g.fresh = lead.concat(good ? [] : range(g.n.from, g.n.to)).concat(range(g.n.to, g.to));
      if (good) {
        const m = best.m;
        g.src = { l: best.l, from: best.u.from, to: best.u.to, sim: m.sim, eq: m.eq };
        g.links = m.pairs.map((p) => ({ l: best.l, a: p.a, b: p.b, k: p.k }));
        g.swaps = m.swaps.map((s) => ({ l: best.l, a: s.a, b: s.b, eq: s.eq }));
        g.gone = m.gone;
        g.fresh = g.fresh.concat(m.fresh);
        g.swaps.forEach((s) => fetch(o, lines[best.l].t, s));
      }
      borrow(o, g);
      if (!good) coefs(o, g);
      g.fresh.sort((a, b) => a - b);
    }
    /** Әріптің орнына мәні келді: мәнін өзі анықталған жолдан алып келеміз. */
    function fetch(o, A, s) {
      const name = headName(nodeAt(A, s.a)), v = name && nodeAt(o.t, s.b), d = v && (defs.get(name) || []).slice().reverse().find((x) => x.sides.some((n) => strip(n).h === strip(v).h));
      if (!d) return;
      const n = d.sides.filter((x) => strip(x).h === strip(v).h).pop(), x = leaves(strip(n)), y = leaves(strip(v));
      s.from = { l: d.l, pairs: x.map((t, i) => [t.i, y[i].i]) };
    }
    /** Бұрынғы жолдардың нәтижесі сол қалпында тұрса, бөлік сол жерден ұшады; теңдіктің жалғасында бәрі көрші жағынан шығады. */
    function borrow(o, g) {
      if (g.prev && g.src && g.src.eq) return;
      const whole = (n) => { const x = leaves(n), l = x.map((t) => g.links.filter((q) => q.b === t.i && q.k !== "m")); return l.every((q) => q.length) && l.every((q, i) => q[0].l === l[0][0].l && q[0].a === l[0][0].a + i); };
      (function take(n) {
        if (!n.ids) return;
        const w = weightOf(n), big = n.ids > 1 && w >= (n.k === "sum" || n.k === "frac" || n.k === "root" ? 1.4 : 1.9), one = n.src && n.k === "num" && w >= .9 && g.fresh.includes(n.i);
        if ((big && !whole(n)) || one) {
          const p = look(n, o, one);
          if (p) {
            const own = new Set(leaves(n).map((t) => t.i));
            g.links = g.links.filter((q) => !own.has(q.b)); g.fresh = g.fresh.filter((i) => !own.has(i));
            g.swaps.forEach((s) => { s.b = s.b.filter((i) => !own.has(i)); }); g.swaps = g.swaps.filter((s) => s.b.length);
            const x = leaves(p.n); leaves(n).forEach((t, i) => g.links.push({ l: p.l, a: x[i].i, b: t.i, k: "c" }));
            return;
          }
        }
        n.c.forEach(take);
      })(g.n);
    }
    /** Дәл сондай бөлік: алдымен бұрынғы жолдардың нәтижесі (соңғы жағы), сосын шарты, сосын жақын жолдар. */
    function look(n, o, one) {
      let best = null;
      lines.forEach((p) => {
        if (!p.t || p === o) return;
        const end = p.segs.length ? p.segs[p.segs.length - 1].n : null, res = end && (end.k === "eq" ? end.c[end.c.length - 1] : end);
        p.t.N.forEach((u) => {
          if (u.h !== n.h) return;
          const last = res && strip(res).h === strip(u).h && u.from >= res.from, s = (last ? 2 : p.step < 0 ? 1.2 : o.l - p.l <= 3 ? 1 : 0) + p.l / 50;
          if (s >= (one ? 2 : 1) && (!best || s > best.s)) best = { l: p.l, n: u, s };
        });
      });
      return best;
    }
    /** a = 1, b = 2, c = 10: коэффициенттер теңдеудің өз мүшелерінен. */
    function coefs(o, g) {
      if (g.n.k !== "list") return;
      const ds = g.n.c.filter((q) => !q.src);
      if (!/^abcd?$/.test(ds.map((q) => q.c[0].s).join(""))) return;
      for (let l = o.l - 1; l >= 0; l--) {
        const p = lines[l].t, e = p && p.root.k === "eq" ? p.root.c.find((c) => c.k === "sum" && free(c, new Set()).size === 1) : null;
        if (!e) continue;
        const deg = new Map();
        e.c.forEach((t) => { const f = facts(t), x = f.f.find((z) => !numeric(z.n)), num1 = f.f.filter((z) => numeric(z.n)); if (num1.length < 2) deg.set(x ? x.e : 0, { sg: f.sg[0], n: num1[0] && num1[0].n }); });
        const N = ds.length - 1;
        ds.forEach((q, i) => { const c = deg.get(N - i), v = strip(q.c[2]), val = v.k === "term" ? v.body : v; if (!c || !c.n || strip(c.n).h !== strip(val).h) return; const x = leaves(strip(c.n)), y = leaves(strip(val)); x.forEach((t, j) => { g.links.push({ l, a: t.i, b: y[j].i, k: "c" }); }); if (v.k === "term" && c.sg) g.links.push({ l, a: c.sg.i, b: v.sg.i, k: "c" }); });
        const got = new Set(g.links.map((z) => z.b));
        g.fresh = g.fresh.filter((j) => !got.has(j));
        if (got.size) g.src = { l, from: e.from, to: e.to, sim: 0, eq: false };
        return;
      }
    }
  }
  const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i);
  const headName = (n) => { if (!n) return null; const s = nameOf(n); if (s) return s; if (n.k === "prod" && n.c.length === 2 && nameOf(n.c[0]) && n.c[1].k === "fence") return n.h; if (n.k === "fence" && nameOf(n.body)) return n.h; return null; };
  /** Таңбалар жиынына дәл келетін түйін (болмаса null). */
  const nodeAt = (t, l) => { const a = Math.min(...l), b = Math.max(...l) + 1; return b - a === l.length ? t.N.find((n) => n.from === a && n.to === b) || null : null; };

  const CORE = { tree, match, ev, sem, alike, equal, free, nameOf, assign, segments, film };
  if (!HAS_DOM) { if (typeof module !== "undefined" && module.exports) module.exports = CORE; return; }
  window.AO17Film = CORE;
})();
