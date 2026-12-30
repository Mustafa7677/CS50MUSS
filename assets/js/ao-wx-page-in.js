/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
// «Бет рентгені»: құмсалғыштың ішіндегі бөлік. Функция бетте орындалмайды: мәтіні оқушы бетіне бәрінен бұрын салынады (AO17WX.frame, inject).
// Ағашты, өлшемді, каскадты және орналасуды браузердің өзінен оқиды да, ата бетке тек жай дерек жібереді.
//   api - { post, on }, K - AO17WXPageCore(), cfg - { mark, css: [{ f, base, text }], pages: [{ f, from, to, roots, implied: ["tbody@12:0", …] }] }
window.AO17WXPageIn = function (api, K, cfg) {
  "use strict";
  const W = window, D = document, MARK = cfg.mark, EP = Element.prototype;
  // оқушы беті ауыстырып үлгермеген түпнұсқалар
  const getA = EP.getAttribute, hasA = EP.hasAttribute, delA = EP.removeAttribute, gcs = W.getComputedStyle.bind(W), media = W.matchMedia.bind(W), raf = W.requestAnimationFrame.bind(W), later = W.setTimeout.bind(W), supports = CSS.supports.bind(CSS);
  const px = (s) => parseFloat(s) || 0, r1 = (x) => Math.round(x * 100) / 100, HTML = "http://www.w3.org/1999/xhtml";

  // ---------------------------------------------------------------- түйіндердің нөмірі және кодтағы орны
  const ids = new WeakMap(), nodes = new Map(), src = new WeakMap(), tpl = new Set();
  let seq = 0;
  const idOf = (n) => { let i = ids.get(n); if (!i) { ids.set(n, (i = ++seq)); nodes.set(i, new WeakRef(n)); } return i; };
  const node = (i) => { const r = nodes.get(+i); return (r && r.deref()) || null; };
  const take = (el) => { const i = +getA.call(el, MARK); delA.call(el, MARK); if (!src.has(el)) src.set(el, i); if (el.localName === "template" && el.content) tpl.add(el); };
  const strip = (box) => { if (box.nodeType === 1 && hasA.call(box, MARK)) take(box); if (box.querySelectorAll) box.querySelectorAll(`[${MARK}]`).forEach(take); };
  const seen = new MutationObserver((list) => {
    for (const m of list) if (m.type === "attributes") { if (hasA.call(m.target, MARK)) take(m.target); } else m.addedNodes.forEach(strip);
    tpl.forEach((t) => strip(t.content));
    touch();
  });
  seen.observe(D, { childList: true, subtree: true, attributes: true, characterData: true });
  D.addEventListener("DOMContentLoaded", () => { strip(D); tpl.forEach((t) => strip(t.content)); send(); });
  W.addEventListener("load", () => { send(); later(send, 60); });
  for (const e of ["input", "change", "toggle", "transitionend", "animationend"]) W.addEventListener(e, () => touch(), true);

  // ---------------------------------------------------------------- ағаш
  const MAXN = 1500;
  const foreign = (el) => hasA.call(el, "data-wd") || hasA.call(el, "data-wd-boot") || (el.localName === "script" && getA.call(el, "type") === "importmap" && !src.has(el));   // зертхананың өз тегтері
  /** Атрибуттар: құмсалғыш ауыстырған жолдардың орнына оқушы жазғаны. */
  function attrs(el) {
    const out = [];
    for (const { name: n, value: v } of el.attributes) {
      if (n === MARK || n.startsWith("data-wd")) continue;
      if (n === "disabled" && el.localName === "link") continue;
      const o = getA.call(el, "data-wd-" + n);
      out.push([n, String(o !== null ? o : v).slice(0, 400)]);
    }
    for (const n of ["href", "src", "data", "http-equiv"]) { const o = getA.call(el, "data-wd-" + n); if (o !== null && !hasA.call(el, n)) out.push([n, o]); }
    return out;
  }
  let pseudoOn = false, count = 0;
  const tidy = (s) => s.replace(/[ \t\r\n\f]+/g, " ");
  function kid(n) {
    if (n.nodeType === 3) { const x = tidy(n.data); if (x.trim() === "") return null; count++; return { i: idOf(n), t: "text", x: x.length > 160 ? x.slice(0, 160) + "…" : x }; }
    if (n.nodeType === 8) { count++; return { i: idOf(n), t: "c", x: tidy(n.data).trim().slice(0, 120) }; }
    if (n.nodeType !== 1 || foreign(n)) return null;
    return element(n);
  }
  function element(el) {
    count++;
    const o = { i: idOf(el), n: el.localName, a: attrs(el), c: [] }, s = src.get(el);
    if (s !== undefined) o.s = s;
    const st = el.isConnected ? gcs(el) : null;
    if (st) { if (st.display === "none") o.h = 1; else { const d = st.display; if (/flex|grid/.test(d)) o.d = d.replace("inline-", ""); if (st.position !== "static") o.p = st.position; } }
    if (el.localName === "script" || el.localName === "style") { const x = tidy(el.textContent).trim(); if (x) o.c.push({ i: o.i + "x", t: "raw", x: x.slice(0, 60) + (x.length > 60 ? "…" : "") }); return o; }
    if (el.namespaceURI !== HTML && el.localName === "svg") o.svg = 1;
    const ps = (k) => { const x = gcs(el, k).content; if (x && x !== "none" && x !== "normal") { count++; o.c.push({ i: o.i + k, t: "p", n: k, x: x.slice(0, 60) }); } };
    if (pseudoOn && st) ps("::before");
    const list = el.localName === "template" && el.content ? el.content.childNodes : el.childNodes;
    let more = 0;
    for (const n of list) { if (count > MAXN) { more++; continue; } const k = kid(n); if (k) o.c.push(k); }
    if (more) o.more = more;
    if (pseudoOn && st) ps("::after");
    return o;
  }
  // браузердің өзі қосқан тегтер (html, head, tbody…) мен JavaScript қосқандарын ажырату: алдын ала есептелген кілттер
  let implied = null, page = "", roots = {};
  const kind = new WeakMap(), owner = new Map();
  /** Қай HTML файлы ашылып тұр: белгіленген алғашқы элементтің нөмірі бойынша. */
  function which(o) { const first = (x) => { if (x.s !== undefined) return x.s; for (const c of x.c || []) { const r = first(c); if (r !== undefined) return r; } return undefined; }, s = first(o), P = (cfg.pages || []).find((x) => s !== undefined && s >= x.from && s < x.to) || (cfg.pages || [])[0]; if (P) page = P.f; implied = new Set(P ? P.implied : []); roots = (P && P.roots) || {}; }
  function classify(o, up, key) {
    if (o.s === undefined && (o.n === "html" || ((o.n === "head" || o.n === "body") && up && up.n === "html")) && roots[o.n] !== undefined) o.s = roots[o.n];
    const el = node(o.i), nth = {};
    if (el && !kind.has(el)) {
      if (o.s === undefined) kind.set(el, implied.has(key) ? "auto" : "js"); else { const first = owner.get(o.s), f = first && first.deref(); if (f && f !== el) kind.set(el, live ? "js" : "copy"); else { owner.set(o.s, new WeakRef(el)); kind.set(el, live && !el.isConnected ? "js" : "src"); } }
    }
    const k = el && kind.get(el);
    if (k && k !== "src") o.k = k;
    for (const c of o.c) if (c.n && !c.t) { const own = c.s === undefined, n = own ? (nth[c.n] = (nth[c.n] ?? -1) + 1) : 0; classify(c, o, own ? `${c.n}@${o.s === undefined ? key : o.s}:${n}` : ""); }
  }
  let prev = null, live = false, wait = false, silent = 0;
  const index = (o, up, m) => { m.set(o.i, { up, a: o.a ? JSON.stringify(o.a) : "", x: o.x || "", n: o.n || o.t, l: label(o) }); (o.c || []).forEach((c) => index(c, o.i, m)); return m; };
  const label = (o) => { if (o.t) return o.t === "text" ? "«" + o.x.trim().slice(0, 24) + "»" : o.t; const g = (n) => (o.a.find((x) => x[0] === n) || ["", ""])[1]; const id = g("id"), c = g("class").trim(); return o.n + (id ? "#" + id : "") + (c ? "." + c.split(/\s+/).slice(0, 2).join(".") : ""); };
  function touch() { if (!live || wait || silent) return; wait = true; later(() => { wait = false; send(); }, 60); }
  /** Ағаш пен өзгерістер: алдыңғы суретпен салыстырамыз, сондықтан тек нақты айырма көрінеді. */
  function send() {
    if (!D.documentElement) return;
    pseudoOn = rulesHave(/::?(before|after)/i);
    count = 0;
    const root = element(D.documentElement);
    if (!implied || !live) which(root);
    classify(root, null, "html@-:0");
    const now = index(root, 0, new Map()), chg = { add: [], del: [], att: [], txt: [], mov: [] };
    if (prev && live) {
      for (const [i, x] of now) { const p = prev.get(i); if (!p) { if (!chg.add.includes(x.up)) chg.add.push(i); } else { if (p.a !== x.a) chg.att.push(i); if (p.x !== x.x) chg.txt.push(i); if (p.up !== x.up) chg.mov.push(i); } }
      const inner = (i) => { for (let u = now.get(i); u; u = now.get(u.up)) if (chg.add.includes(u.up)) return true; return false; };
      chg.add = chg.add.filter((i) => !inner(i));
      for (const [i, x] of prev) if (!now.has(i) && now.has(x.up)) chg.del.push([i, x.up, x.l]);
    }
    const quiet = !Object.values(chg).some((l) => l.length), same = prev && live && quiet;
    prev = now;
    if (!same) api.post({ t: "tree", root, page, chg: quiet ? null : chg, n: count, more: count > MAXN, dt: !!D.doctype, vw: innerWidth, vh: innerHeight });
    if (D.readyState !== "loading") live = true;
    follow();
  }

  // ---------------------------------------------------------------- стиль ережелері: CSSOM + жазылған мәтіндегі орны
  const own = (x) => x.k !== "decl" || x.p !== "--wd-scheme";   // зертхананың өз қосқаны
  const bank = [], bankOf = new Map();   // бастапқы файлдардағы ережелер
  const sig = (sel, body) => K.key(sel) + "|" + (body || []).filter((d) => d.k === "decl" && own(d)).map((d) => d.p).join(","), ups = (up) => up.map((u) => (u.k === "rule" ? K.key(u.sel) : u.name)).join(">");
  (cfg.css || []).forEach((c) => { K.flat(K.parse(c.text)).forEach(({ r, up }) => { const x = { f: c.f, base: c.base, text: c.text, r, up, sig: sig(r.sel, r.body), ups: ups(up) }; bankOf.set(r, x); bank.push(x); }); });
  const used = new Set(), twin = new WeakMap();
  let lastHit = -1, hits1 = null;
  /** Парақтағы ережеге сәйкес бастапқы ереже: мәтіні мен қасиеттері бірдей, рет бойынша келесісі. */
  function origin(item, up) {
    if (twin.has(item)) return twin.get(item);
    const s = sig(item.sel, item.body), u = ups(up);
    let hit = -1;
    for (const strict of [true, false]) {   // @import шартымен қосылған файлда сыртқы @-ереже артық болады
      const ok = (i) => bank[i].sig === s && !used.has(i) && (!strict || bank[i].ups === u);
      for (let i = lastHit + 1; i < bank.length && hit < 0; i++) if (ok(i)) hit = i;
      for (let i = 0; i <= lastHit && hit < 0; i++) if (ok(i)) hit = i;
      if (hit >= 0) break;
    }
    if (hit < 0) return null;
    lastHit = hit;
    const link = (a, o) => { const x = bankOf.get(o); if (x) { twin.set(a, x); const k = bank.indexOf(x); used.add(k); if (hits1) hits1.push(k); } else twin.set(a, { r: o }); const A = (a.body || []).filter(own), B = (o.body || []).filter(own); if (A.length === B.length) A.forEach((q, i) => (q.body ? link(q, B[i]) : twin.set(q, { r: B[i] }))); };
    link(item, bank[hit].r);
    return bank[hit];
  }
  const scratch = () => { try { return new CSSStyleSheet(); } catch (e) { return null; } };
  const test = scratch(), tmp = D.createElement("i").style;
  /** Бір бөліктен браузер неше ереже жасайды (қате селекторды ол тастап кетеді). */
  const yields = (text) => { try { test.replaceSync(text); return test.cssRules.length; } catch (e) { return 0; } };
  const cache = new WeakMap(), memo = new Map();
  /** Жазбаның толық қасиеттері: «margin: 0 8px» -> margin-top … margin-left. null - браузер түсінбеді. */
  function expand(p, v) {
    if (p.startsWith("--")) return new Map([[p, v]]);
    const k = p + "\u0001" + v;
    if (memo.has(k)) return memo.get(k);
    tmp.cssText = "";
    tmp.setProperty(p, v);
    let out = null;
    if (tmp.length) { out = new Map(); for (const l of [...tmp]) out.set(l, tmp.getPropertyValue(l)); }
    if (memo.size > 4000) memo.clear();
    memo.set(k, out);
    return out;
  }
  const known = (p) => p.startsWith("--") || supports(p, "inherit");
  /** Ереженің ішіндегі жазбалар топтары: ішкі ережеден кейін жазылғандар CSSOM-да бөлек бөлік болып тұрады. */
  const runs = (b) => { const out = [[]]; for (const x of b || []) if (x.k === "decl") { if (own(x)) out[out.length - 1].push(x); } else if (x.k !== "junk") out.push([]); return { list: out, at: 0 }; };
  function cut(R, style) {
    const want = [...style].filter((p) => p !== PROBE && p !== "--wd-scheme");
    let acc = [];
    for (let j = R.at; j < R.list.length; j++) {
      acc = acc.concat(R.list[j]);
      const got = new Set();
      acc.forEach((d) => { const e = expand(d.p, d.v); if (e) for (const k of e.keys()) got.add(k); });
      if (got.size === want.length && want.every((p) => got.has(p))) { R.at = j + 1; return acc; }
    }
    let j = R.at;   // JavaScript өзгерткен ереже: жай ретімен
    while (j < R.list.length - 1 && !R.list[j].length) j++;
    R.at = j + 1;
    return R.list[j] || [];
  }
  /** Бір стиль парағындағы ережелер: { css, style, sels, ctx, layer, item, o, run }. */
  function read(sheet, text) {
    const old = cache.get(sheet), n0 = size(sheet);
    if (old && old.n === n0 && old.text === text) return old.list;
    if (old) { old.hits.forEach((i) => used.delete(i)); lastHit = old.hits.length ? Math.min(...old.hits) - 1 : lastHit; }
    const list = [], items = text === null ? null : K.parse(text);
    hits1 = [];
    const add = (css, item, up, ctx) => {
      const pa = ctx.sel || null, sels = K.parts(css.selectorText).map(([s]) => { const abs = K.full(s, pa && pa.abs), [base, pseudo, rest] = K.tail(abs); return { s: s.trim(), base, pseudo, rest, spec: K.spec(s, pa ? pa.spec : [0, 0, 0]) }; });
      const mine = { abs: sels.map((x) => x.base + x.pseudo + x.rest).join(", "), spec: K.most(sels.map((x) => x.spec)) }, R = item ? runs(item.body) : null;
      const rec = { css, style: css.style, sels, ctx: ctx.list, layer: ctx.layer, item, o: item ? origin(item, up) : null, run: R ? cut(R, css.style) : [], text: item ? K.parts(item.sel).map((x) => x[0].trim()) : null };
      list.push(rec);
      return { list: ctx.list, layer: ctx.layer, sel: mine, rec, R, up: item ? [...up, item] : up };
    };
    /** CSSOM мен мәтіндегі бөліктерді қатар жүріп өтеді: браузер тастап кеткен қате ереже аттап өтіледі. */
    const walk = (rules, body, up, ctx) => {
      const its = body ? body.filter((x) => x.k === "rule" || x.k === "at") : null;
      let k = 0;
      for (const css of rules) {
        const kind1 = css.constructor.name;
        if (css instanceof CSSStyleRule) {
          let it = null;
          if (its) { while (k < its.length) { const x = its[k++]; if (x.k === "rule" && (K.key(x.sel) === K.key(css.selectorText.replace(/^&\s+(?=[^>+~])/, "")) || K.key(x.sel) === K.key(css.selectorText) || yields((ctx.sel ? ".x{" : "") + x.sel + "{}" + (ctx.sel ? "}" : "")) > 0)) { it = x; break; } } }
          const c = add(css, it, up, ctx);
          if (css.cssRules && css.cssRules.length) walk(css.cssRules, it ? it.body : null, c.up, c);
        } else if (kind1 === "CSSNestedDeclarations") { if (ctx.rec) list.push({ ...ctx.rec, css, style: css.style, ctx: ctx.list, layer: ctx.layer, run: ctx.R ? cut(ctx.R, css.style) : [] }); } else if (css.cssRules && !/Keyframes|FontFace|Page|Property|CounterStyle|StartingStyle|ViewTransition|PositionTry/.test(kind1)) {
          let it = null;
          if (its) while (k < its.length) { const x = its[k++]; if (x.k === "at" && x.body && css.cssText.slice(1, 1 + x.name.length).toLowerCase() === x.name) { it = x; break; } }
          const c = { ...ctx, up, R: it ? runs(it.body) : null }, cond = { CSSMediaRule: "media", CSSSupportsRule: "supports", CSSContainerRule: "container", CSSScopeRule: "scope" }[kind1];
          if (cond) c.list = [...ctx.list, { k: cond, t: cond === "scope" ? css.start || "" : css.conditionText }];
          if (kind1 === "CSSLayerBlockRule") c.layer = { css, name: css.name, up: ctx.layer };
          walk(css.cssRules, it ? it.body : null, it ? [...up, it] : up, c);
        } else if (kind1 === "CSSLayerStatementRule") list.push({ names: [...css.nameList], ctx: ctx.list, layer: ctx.layer });
      }
    };
    walk(sheet.cssRules, items, [], { list: [], layer: null, sel: null });
    cache.set(sheet, { n: n0, text, list, hits: hits1 });
    hits1 = null;
    return list;
  }
  const size = (box) => { let n = 0; for (const r of box.cssRules) { n++; if (r.cssRules) n += size(r); } return n; };
  function sheets() {
    const out = [];
    for (const s of [...D.styleSheets, ...(D.adoptedStyleSheets || [])]) { if (s.disabled) continue; try { out.push({ s, media: s.media && s.media.mediaText, list: read(s, s.ownerNode ? s.ownerNode.textContent : null) }); } catch (e) { /* оқылмайтын стиль */ } }
    return out;
  }
  const rulesHave = (re) => { try { return sheets().some((x) => x.list.some((r) => r.sels && r.sels.some((s) => re.test(s.pseudo)))); } catch (e) { return false; } };

  // ---------------------------------------------------------------- бір элементке тиген ережелер
  const PROBE = "--wx-probe";
  try { CSS.registerProperty({ name: PROBE, syntax: "*", inherits: false }); } catch (e) { /* тіркелген */ }
  /** Ережеге уақытша белгі қойып, браузердің өзінен сұраймыз: осы ереже элементке тие ме, қайсысы жеңді. */
  function ask(el, ps, recs, imp) {
    recs.forEach((r, i) => r.style.setProperty(PROBE, String(i + 1), imp ? "important" : ""));
    const v = +gcs(el, ps || null).getPropertyValue(PROBE);
    recs.forEach((r) => r.style.removeProperty(PROBE));
    return v ? recs[v - 1] : null;
  }
  const holds = (c) => (c.k === "media" ? media(c.t).matches : c.k === "supports" ? supports(c.t) : null);
  /** Барлық ереже: ағымдағы шарттармен, қабат ретімен, нөмірімен. */
  function world() {
    const L = K.layers(), all = [], path = new Map();
    const lay = (l) => { if (!l) return null; if (!path.has(l.css)) path.set(l.css, L.path(l.name, lay(l.up) || [])); return path.get(l.css); };
    sheets().forEach((sh, si) => {
      const on = !sh.media || media(sh.media).matches;
      sh.list.forEach((r, ri) => {
        const off = on ? r.ctx.find((c) => holds(c) === false) : { k: "media", t: sh.media };
        if (r.names) { if (!off) r.names.forEach((n) => L.path(n, lay(r.layer) || [])); return; }
        const ghost = !!off;
        all.push({ r, off, si, ri, layer: ghost ? null : lay(r.layer), layerName: r.layer ? names(r.layer) : null, probe: r.ctx.some((c) => c.k === "container" || c.k === "scope") });
      });
    });
    return all;
  }
  const names = (l) => (l ? (names(l.up) ? names(l.up) + "." : "") + (l.name || "атаусыз") : "");
  const fits = (el, s) => { try { return el.matches(s); } catch (e) { return false; } };
  function matched(el, ps, W1) {
    const out = [];
    for (const x of W1) {
      let best = null, state = null;
      for (const [k, s] of x.r.sels.entries()) {
        if ((s.pseudo || "") !== (ps || "")) continue;
        if (fits(el, s.base) && (!s.rest || s.rest === ":hover" === false)) { if (!best || K.cmp(s.spec, best.spec) > 0) best = { k, spec: s.spec }; } else if (!best) { const [b, st] = K.still(s.base); if (st.length && fits(el, b)) state = { k, spec: s.spec, st }; }
      }
      const hit = best || state;
      if (!hit) continue;
      const y = { x, r: x.r, sel: hit.k, spec: hit.spec, off: x.off || (best ? null : { k: "state", t: state.st.join(", ") }) };
      if (!y.off && x.probe && ask(el, ps, [x.r], false) !== x.r) y.off = x.r.ctx.filter((c) => c.k === "container" || c.k === "scope").pop();
      out.push(y);
    }
    return out;
  }

  // ---------------------------------------------------------------- қасиет үшін талас
  /** Ереженің жазбалары: мәтіндегі орнымен. JavaScript не жүгірткі өзгерткен болса, қазіргі мәні CSSOM-нан алынады. */
  function decls(r) {
    const all = new Set([...r.style].filter((p) => p !== PROBE && p !== "--wd-scheme")), left = new Set(all), out = r.run.map((d, i) => ({ d, i, od: (twin.get(d) || {}).r || null, long: expand(d.p, d.v) }));
    for (const x of out) if (x.long) for (const l of x.long.keys()) {
      if (out.some((y) => y.long && y.long.has(l) && (y.d.imp !== x.d.imp ? y.d.imp : y.i > x.i))) { left.delete(l); continue; }   // осы ереженің ішінде-ақ жеңілген
      const now = r.style.getPropertyValue(l);
      if (!all.has(l)) (x.gone = x.gone || new Set()).add(l); else if (now !== x.long.get(l)) (x.over = x.over || new Map()).set(l, now);
      left.delete(l);
    }
    for (const p of left) out.push({ d: { p, v: r.style.getPropertyValue(p), imp: r.style.getPropertyPriority(p) === "important" }, i: 1e6, long: new Map([[p, r.style.getPropertyValue(p)]]), js: true });
    return out;
  }
  const inlineOf = (el) => {
    const s = getA.call(el, "style");
    if (!s) return [];
    return K.parse("x{" + s + "}")[0].body.filter((d) => d.k === "decl").map((d, i) => ({ d: { ...d, from: d.from - 2, to: d.to - 2, va: d.va - 2, vb: d.vb - 2 }, i, long: expand(d.p, d.v) }));
  };
  const covers = (long, p, el) => {
    if (!long) return null;
    if (long.has(p)) return p;
    if (long.has("all") && !p.startsWith("--") && p !== "direction" && p !== "unicode-bidi") return "all";
    let s = null;
    for (const l of long.keys()) if (/inline|block|start|end/.test(l)) { s = s || gcs(el); if (K.physical(l, s.direction, s.writingMode) === p) return l; }
    return null;
  };
  /** Бір қасиетке таласатын жазбалар, күштісінен әлсізіне қарай. */
  function contest(el, ps, p, M, inl) {
    const on = [], off = [];
    for (const m of M) for (const x of m.dec || (m.dec = decls(m.r))) {
      const l = covers(x.long, p, el);
      if (!l && !(x.long === null && (x.d.p === p || (K.physical(x.d.p) === p) || p.startsWith(x.d.p + "-")))) continue;
      if (l && x.gone && x.gone.has(l)) continue;
      const over = l && x.over ? x.over.get(l) : undefined, e = { d: x.d, od: x.od, js: x.js, over, long: l, val: over !== undefined ? over : x.long ? x.long.get(l) : null, m, imp: x.d.imp, spec: m.spec, layer: m.x.layer, at: [m.x.si, m.x.ri, x.i], rec: m.r };
      if (x.long === null) off.push({ ...e, why: known(x.d.p) ? "value" : "name" }); else if (m.off) off.push({ ...e, why: m.off.k, cond: m.off.t }); else on.push(e);
    }
    if (!ps) for (const x of inl) { const l = covers(x.long, p, el); if (l) on.push({ d: x.d, inline: true, long: l, val: x.long.get(l), imp: x.d.imp, spec: [0, 0, 0], layer: null, at: [1e9, 0, x.i] }); else if (x.long === null && x.d.p === p) off.push({ d: x.d, inline: true, imp: x.d.imp, spec: [0, 0, 0], at: [1e9, 0, x.i], why: known(p) ? "value" : "name" }); }
    on.sort((a, b) => K.order(b, a)[0]);
    // тексеру: дәл осы ережелердің ішінен браузердің өзі қайсысын таңдайды
    const top = on[0];
    if (top && !top.inline) {
      const rivals = [...new Set(on.filter((e) => !e.inline && e.imp === top.imp).map((e) => e.rec))];
      if (rivals.length > 1) { const w = ask(el, ps, rivals, top.imp); if (w && w !== top.rec) { const k = on.findIndex((e) => e.rec === w && e.imp === top.imp); if (k > 0) { const [e] = on.splice(k, 1); e.forced = true; on.unshift(e); } } }
    }
    on.forEach((e, i) => { if (i) { const [d, why] = K.order(on[0], e); e.why = on[0].forced || d < 0 ? "near" : why; } });
    return { on, off };
  }

  // ---------------------------------------------------------------- «автор ештеңе жазбаса не болар еді»: браузердің өз стилі
  const trail = (el) => { const out = []; for (let e = el; e && e !== D.documentElement; e = e.parentElement) out.unshift(`:nth-child(${[...e.parentElement.children].indexOf(e) + 1})`); return [":root", ...out].join(" > ") + ":not(#_#_#_#_#_)"; };
  function withRule(el, ps, css, fn) {   // уақытша ереже; ауысу (transition) қосылып кетпеуі үшін ол да тоқтатылады
    const s = scratch();
    if (!s) return null;
    const sel = trail(el) + (ps || ""), was = D.adoptedStyleSheets;
    let out = null;
    try {
      s.replaceSync(`${sel}{${css};transition:none!important}`);
      D.adoptedStyleSheets = [...was, s];
      out = fn(gcs(el, ps || null));
      s.replaceSync(`${sel}{transition:none!important}`);
      gcs(el, ps || null).getPropertyValue("color");
    } finally { D.adoptedStyleSheets = was; }
    return out;
  }
  const HINT = { width: "width", height: "height", "text-align": "align", "background-color": "bgcolor", color: "color", "vertical-align": "valign", "border-top-width": "border", display: "hidden" };
  /** Бірнеше қасиеттің автор стилінсіз мәні: { қасиет: { from: "ua" | "init" | "inherit" | "hint", v } }. */
  function bases(el, ps, list) {
    const out = {}, all = (k) => withRule(el, ps, list.map((p) => `${p}:${k}!important`).join(";"), (s) => list.map((p) => s.getPropertyValue(p))) || [];
    if (!list.length) return out;
    const ua = all("revert"), un = all("unset"), st = gcs(el, ps || null);
    list.forEach((p, i) => { const h = !ps && HINT[p], now = st.getPropertyValue(p); out[p] = h && hasA.call(el, h) && now !== ua[i] ? { from: "hint", v: now, a: h } : ua[i] !== un[i] ? { from: "ua", v: ua[i] } : { from: K.inherited(p) && (ps || el !== D.documentElement) ? "inherit" : "init", v: ua[i] }; });
    return out;
  }
  const base = (el, ps, p) => bases(el, ps, [p])[p];

  /** Бір жазбаның ата бетке жіберілетін көрінісі. */
  function pack(e, el) {
    const o = { p: e.d.p, v: e.d.v, imp: e.imp ? 1 : 0, spec: e.spec, why: e.why || "" };
    if (e.long && e.long !== e.d.p) { o.l = e.long; }
    if (e.val !== null && e.val !== undefined) o.val = e.val;
    if (e.cond) o.cond = e.cond;
    if (e.js) o.js = 1;
    if (e.over !== undefined) o.over = 1;
    if (e.forced) o.forced = 1;
    if (e.inline) { o.inline = 1; o.from = e.d.from; o.to = e.d.to; o.va = e.d.va; o.vb = e.d.vb; const s = src.get(el); if (s !== undefined) o.s = s; return o; }
    const r = e.rec, so = r.o;
    o.sel = r.text ? r.text[e.m.sel] || r.text.join(", ") : e.rec.sels[e.m.sel].s;
    if (e.m.x.layerName) o.layer = e.m.x.layerName;
    if (so) {   // түпнұсқа файлдағы орны
      const up = so.up.filter((u) => u.k === "at").map((u) => `@${u.name} ${u.pre}`.trim()), d = e.od || null;
      o.f = so.f; o.rf = so.base + so.r.from; o.rt = so.base + so.r.to; o.sa = so.base + so.r.sa; o.sb = so.base + so.r.sb; o.bb = so.base + so.r.bb;
      const nest = so.up.filter((u) => u.k === "rule").map((u) => u.sel);
      if (nest.length) o.nest = nest;
      if (up.length) o.up = up;
      if (d && d.p === e.d.p) { o.v = d.v; o.from = so.base + d.from; o.to = so.base + d.to; o.va = so.base + d.va; o.vb = so.base + d.vb; if (/[\n]\s*[\w-]+\s*:/.test(so.text.slice(d.va, d.vb))) o.semi = 1; }
    }
    return o;
  }

  // ---------------------------------------------------------------- әсері жоқ қасиеттер: жазылған, бірақ мұнда жұмыс істемейді
  const REPL = /^(img|video|audio|canvas|iframe|embed|object|input|select|textarea|button|svg|progress|meter)$/;
  function idle(el, ps, p, st) {
    const d = st.display, inl = d === "inline" && !(REPL.test(el.localName) && !ps), up = ps ? el : el.parentElement, ud = up ? gcs(up).display : "block", inFlex = /flex/.test(ud), inGrid = /grid/.test(ud), pos = st.position, abs = pos === "absolute" || pos === "fixed";
    if (d === "none") return p === "display" ? "" : "none";
    if (d === "contents" && /^(width|height|margin|padding|border|background|min-|max-)/.test(p)) return "contents";
    if (inl && /^(min-|max-)?(width|height)$/.test(p)) return "inline-size";
    if (inl && /^margin-(top|bottom)$/.test(p)) return "inline-margin";
    if (/^(top|right|bottom|left)$/.test(p) && pos === "static") return "static";
    if (p === "z-index" && pos === "static" && !inFlex && !inGrid) return "static-z";
    if (/^(justify-content|align-content)$/.test(p) && !/flex|grid/.test(d) && !(p === "align-content" && /block/.test(d))) return "no-flex";
    if (/^(align-items|flex-direction|flex-wrap)$/.test(p) && !(p === "align-items" ? /flex|grid/ : /flex/).test(d)) return "no-flex";
    if (p === "justify-items" && !/grid/.test(d)) return "no-grid";
    if (/^(row-gap|column-gap)$/.test(p) && !/flex|grid/.test(d) && st.columnCount === "auto" && st.columnWidth === "auto") return "no-gap";
    if (/^grid-(template|auto)/.test(p) && !/grid/.test(d)) return "no-grid";
    if (/^flex-(grow|shrink|basis)$/.test(p) && (!inFlex || abs)) return "no-item";
    if (/^(align-self|order)$/.test(p) && !inFlex && !inGrid && !abs) return "no-item";
    if (/^grid-(row|column)-(start|end)$/.test(p) && !inGrid) return "no-cell";
    if (p === "vertical-align" && !/inline|table-cell/.test(d)) return "no-inline";
    if (/^(float|clear)$/.test(p) && (inFlex || inGrid)) return "flex-float";
    if (/^text-align$/.test(p) && inl) return "inline-text";
    if (/^object-(fit|position)$/.test(p) && !/^(img|video|canvas|iframe|embed|object)$/.test(el.localName)) return "no-media";
    if (/^text-overflow$/.test(p) && st.overflowX === "visible") return "no-hide";
    if (/^(border-(top|right|bottom|left)-width)$/.test(p) && st.getPropertyValue(p.replace("width", "style")) === "none" && !ps) return "no-style";
    return "";
  }

  // ---------------------------------------------------------------- «Стиль»: элементтің барлық жазбалары, бір-бірлеп таласы
  const chain = (el) => { const out = []; for (let e = el; e; e = e.parentElement) out.push(e); return out; };
  const BASIC = ["color", "background-color", "font-size", "font-family", "font-weight", "display"];
  /** Анимация не ауысу дәл қазір басқарып тұрған қасиеттер. */
  function moving(el, ps) {
    const out = new Map();
    for (const a of el.getAnimations ? el.getAnimations({ subtree: !!ps }) : []) { const f = a.effect; if (!f || f.target !== el || (f.pseudoElement || "") !== (ps || "")) continue; if (a.playState === "idle" || (a.playState === "finished" && !/forwards|both/.test(f.getTiming().fill))) continue; for (const k of f.getKeyframes()) for (const p of Object.keys(k)) if (!/^(offset|computedOffset|easing|composite)$/.test(p)) out.set(p.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase()), { n: a.animationName || "", tr: W.CSSTransition && a instanceof CSSTransition ? 1 : 0 }); }
    return out;
  }
  function vars(el, v) {   // var(--a): табылған мәні, не «жоқ»
    const out = [], re = /var\(\s*(--[^\s,)]+)\s*(,)?/g;
    for (let m; (m = re.exec(v));) out.push([m[1], gcs(el).getPropertyValue(m[1]).trim(), m[2] ? 1 : 0]);
    return out;
  }
  /** Бір қасиеттің таласы. B - алдын ала есептелген негізгі мәндер (тізім үшін): бар болса, мұраны толық қуаламаймыз. */
  function row(el, ps, p, W1, memoM, B) {
    const M = (e, s) => { const k = idOf(e) + (s || ""); return memoM.get(k) || memoM.set(k, { m: matched(e, s, W1), i: s ? [] : inlineOf(e) }).get(k); };
    const own1 = M(el, ps), c = contest(el, ps, p, own1.m, own1.i), st = gcs(el, ps || null), now = st.getPropertyValue(p), o = { p, now, on: c.on.map((e) => pack(e, el)), off: c.off.map((e) => pack(e, el)), inh: K.inherited(p) ? 1 : 0 };
    const mv = moving(el, ps).get(p), win = c.on[0], w = win ? String(win.val || win.d.v) : "";
    if (mv) o.mv = mv;
    const bas = B && B[p] ? B[p] : !B || /^revert/i.test(w) ? base(el, ps, p) : null;
    if (bas) o.base = bas;
    if (win) { o.win = /^inherit$/i.test(w) || (/^unset$/i.test(w) && o.inh) ? "inherit" : /^(initial|unset)$/i.test(w) ? "init" : /^revert/i.test(w) ? bas.from : "own"; const vs = vars(el, win.d.v); if (vs.length) o.vars = vs; } else o.win = bas ? bas.from : "init";
    if (o.win === "inherit" || (o.inh && !B)) {   // мұра: ең жақын атасынан бастап кімде жазылған
      const up = [], lost = o.win !== "inherit";
      for (const a of ps ? chain(el) : chain(el).slice(1)) {
        const x = M(a, ""), k = contest(a, "", p, x.m, x.i);
        if (k.on.length) { up.push({ i: idOf(a), n: name(a), d: pack(k.on[0], a), v: gcs(a).getPropertyValue(p) }); if (up.length > 2 || !/^inherit$/i.test(k.on[0].val || "")) break; } else if (!lost) { const b = base(a, "", p); if (b.from === "ua" || b.from === "hint") { up.push({ i: idOf(a), n: name(a), ua: 1, v: b.v }); break; } }
      }
      if (up.length) o.up = up;
    }
    const z = win && !mv ? idle(el, ps, p, st) : "";
    if (z) o.idle = z;
    return o;
  }
  const name = (el) => { const id = getA.call(el, "id"), c = (getA.call(el, "class") || "").trim(); return el.localName + (id ? "#" + id : "") + (c ? "." + c.split(/\s+/).slice(0, 2).join(".") : ""); };
  /** Элементтің барлық жазбасы (only берілсе, бір қасиеттің толық таласы). lost - браузер түсінбегендері. */
  function styles(el, ps, only) {
    const W1 = world(), mm = new Map();
    if (only) return { rows: [row(el, ps, only, W1, mm)], lost: [] };
    const own1 = matched(el, ps, W1), inl = ps ? [] : inlineOf(el), st = gcs(el), dir = st.direction, mode = st.writingMode, mine = new Set(), far = new Set(), lost = [], why = (m, d) => (known(d.p) ? "value" : "name");
    mm.set(idOf(el) + (ps || ""), { m: own1, i: inl });
    for (const m of own1) {
      for (const x of m.dec || (m.dec = decls(m.r))) if (x.long) { for (const l of x.long.keys()) if (l !== "all") mine.add(K.physical(l, dir, mode)); } else if (!m.off) lost.push(pack({ d: x.d, od: x.od, m, imp: x.d.imp, spec: m.spec, rec: m.r, why: why(m, x.d) }, el));
      if (!m.off && m.r.item && m.r.css instanceof CSSStyleRule) for (const x of m.r.item.body) if (x.k === "junk") { const o = (twin.get(x) || {}).r; if (o && m.r.o) lost.push({ junk: 1, why: "junk", v: m.r.o.text.slice(o.from, o.to), f: m.r.o.f, from: m.r.o.base + o.from, to: m.r.o.base + o.to, sel: m.r.text ? m.r.text[m.sel] : "" }); }
    }
    for (const x of inl) if (x.long) x.long.forEach((_, l) => { if (l !== "all") mine.add(K.physical(l, dir, mode)); }); else lost.push(pack({ d: x.d, inline: true, imp: x.d.imp, spec: [0, 0, 0], why: why(null, x.d) }, el));
    for (const a of chain(el).slice(ps ? 0 : 1)) { const k = { m: matched(a, "", W1), i: inlineOf(a) }; mm.set(String(idOf(a)), k); for (const x of [...k.m.filter((m) => !m.off).flatMap((m) => m.dec || (m.dec = decls(m.r))), ...k.i]) if (x.long) for (const l of x.long.keys()) if (K.inherited(l) && !l.startsWith("--") && !mine.has(l)) far.add(l); }
    BASIC.forEach((p) => { if (!mine.has(p)) far.add(p); });
    const list = [...mine].slice(0, 200), more = [...far].slice(0, 40), B = bases(el, ps, more);
    return { rows: [...list, ...more].map((p) => row(el, ps, p, W1, mm, B)), lost };
  }

  // ---------------------------------------------------------------- «Қорап»: өлшемдер және шегіністердің бірігуі
  const four = (s, a, b = "") => ["top", "right", "bottom", "left"].map((k) => r1(px(s.getPropertyValue(`${a}-${k}${b}`))));
  const rect = (el) => { const r = el.getBoundingClientRect(); return { x: r1(r.left), y: r1(r.top), w: r1(r.width), h: r1(r.height) }; };
  const flow = (el) => { const s = gcs(el); return s.float === "none" && !/absolute|fixed/.test(s.position) && /^(block|list-item|flow-root|flex|grid|table)$/.test(s.display); };
  const plain = (el) => /^(block|list-item|table-cell|flow-root|inline-block|table-caption)$/.test(gcs(el).display);   // ішінде кәдімгі блоктық ағын бар
  const opens = (el) => { const s = gcs(el); return /^(flow-root|inline-block|table-cell|table-caption|flex|grid|inline-flex|inline-grid)$/.test(s.display) || s.float !== "none" || /absolute|fixed/.test(s.position) || (s.overflowX !== "visible" && s.overflowX !== "clip") || /layout|paint|strict|content/.test(s.contain) || s.containerType !== "normal" || el === D.documentElement; };   // жаңа блоктық контекст
  const next = (el, d) => { for (let e = d > 0 ? el.nextElementSibling : el.previousElementSibling; e; e = d > 0 ? e.nextElementSibling : e.previousElementSibling) { const s = gcs(e); if (s.display === "none" || /absolute|fixed/.test(s.position) || foreign(e)) continue; return s.float === "none" ? e : null; } return null; };
  const between = (a, b) => { for (let n = a.nextSibling; n && n !== b; n = n.nextSibling) if (n.nodeType === 3 && n.data.trim()) return true; return false; };
  const edge = (el, k) => px(gcs(el).getPropertyValue("margin-" + k));
  /** Жоғарғы не төменгі шетке түйісетін бүкіл тізбек: элементтің өзі және шекарасыз бірінші (соңғы) балалары. */
  function reach(el, k) {
    const out = [[el, edge(el, k)]];
    for (let e = el; ;) {
      const s = gcs(e);
      if (opens(e) || !plain(e) || px(s.getPropertyValue(`padding-${k}`)) || px(s.getPropertyValue(`border-${k}-width`))) break;
      if (k === "bottom" && (s.height !== "auto" && declared(e, "height"))) break;
      const kids = [...e.children].filter((x) => gcs(x).display !== "none" && !/absolute|fixed/.test(gcs(x).position) && !foreign(x)), c = k === "top" ? kids[0] : kids[kids.length - 1];
      if (!c || !flow(c)) break;
      let text = false;
      for (let n = k === "top" ? e.firstChild : e.lastChild; n && n !== c; n = k === "top" ? n.nextSibling : n.previousSibling) if (n.nodeType === 3 && n.data.trim()) text = true;
      if (text) break;
      out.push([c, edge(c, k)]);
      e = c;
    }
    return out;
  }
  const declared = (el, p) => { const W1 = world(), c = contest(el, "", p, matched(el, "", W1), inlineOf(el)); return c.on.length > 0 && !/^auto$/.test(c.on[0].val); };
  const joinM = (l) => Math.max(0, ...l) + Math.min(0, ...l);
  function collapse(el) {
    const out = [], up = el.parentElement;
    if (!up || !flow(el) || !plain(up)) return out;
    for (const d of [-1, 1]) {   // көрші бауырымен
      const o = next(el, d);
      if (!o || !flow(o) || between(d < 0 ? o : el, d < 0 ? el : o)) continue;
      const a = d < 0 ? o : el, b = d < 0 ? el : o, A = reach(a, "bottom"), B = reach(b, "top"), list = [...A, ...B].map((x) => x[1]), sum = list.reduce((x, y) => x + y, 0), want = joinM(list), gap1 = b.getBoundingClientRect().top - a.getBoundingClientRect().bottom;
      const nz = [...A, ...B].filter((x) => x[1]);
      if (nz.length > 1 && Math.abs(gap1 - want) < 0.6 && Math.abs(sum - want) > 0.6) out.push({ k: d < 0 ? "prev" : "next", got: r1(gap1), sum: r1(sum), m: nz.map(([e, v]) => ({ i: idOf(e), n: name(e), v: r1(v), up: A.some((x) => x[0] === e) ? 1 : 0 })) });
    }
    for (const k of ["top", "bottom"]) {   // бала шегінісі атасынан шығып кетеді
      const c = reach(el, k);
      if (c.length < 2 || !c.slice(1).some((x) => x[1])) continue;
      const last = c.filter((x) => x[1]).pop(), a = el.getBoundingClientRect(), b = last[0].getBoundingClientRect();
      if (Math.abs(k === "top" ? a.top - b.top : a.bottom - b.bottom) < 0.6) out.push({ k: "kid-" + k, got: r1(joinM(c.map((x) => x[1]))), m: c.filter((x) => x[1]).map(([e, v]) => ({ i: idOf(e), n: name(e), v: r1(v) })) });
    }
    const pc = up !== D.documentElement ? ["top", "bottom"].map((k) => [k, reach(up, k)]) : [];   // өзінің шегінісі атасынан шығып кеткен
    for (const [k, c] of pc) { const at = c.findIndex((x) => x[0] === el); if (at > 0 && edge(el, k) && Math.abs(k === "top" ? up.getBoundingClientRect().top - el.getBoundingClientRect().top : up.getBoundingClientRect().bottom - el.getBoundingClientRect().bottom) < 0.6) out.push({ k: "out-" + k, got: r1(edge(el, k)), m: [{ i: idOf(up), n: name(up), v: r1(edge(up, k)) }] }); }
    return out;
  }
  function geo(el, ps) {   // бет бетіне салынатын төрт қабат
    if (!el || !el.isConnected) return null;
    if (el.nodeType !== 1) { const r = D.createRange(); r.selectNodeContents(el); const l = [...r.getClientRects()].slice(0, 40).map((x) => [r1(x.left), r1(x.top), r1(x.width), r1(x.height)]); return l.length ? { text: 1, rs: l, r: l[0] } : null; }
    const s = gcs(el);
    if (s.display === "none") return null;
    const r = rect(el), o = { r: [r.x, r.y, r.w, r.h], m: four(s, "margin"), b: four(s, "border", "-width"), p: four(s, "padding"), n: name(el) };
    if (s.display === "inline" && !REPL.test(el.localName)) { const l = [...el.getClientRects()].slice(0, 40); if (l.length > 1) o.rs = l.map((x) => [r1(x.left), r1(x.top), r1(x.width), r1(x.height)]); o.m[0] = o.m[2] = 0; }
    if (s.transform !== "none" || s.rotate !== "none" || s.scale !== "none") o.tf = 1;
    return o;
  }
  function boxOf(el, ps) {
    const s = gcs(el, ps || null), g = geo(el), W1 = world(), inl = inlineOf(el), M = matched(el, ps, W1), o = { g, disp: s.display, sizing: s.boxSizing, pos: s.position, float: s.float, over: [s.overflowX, s.overflowY], inline: s.display === "inline" && !REPL.test(el.localName) ? 1 : 0 };
    const w = px(s.width), h = px(s.height);
    if (ps) { o.g = null; o.pw = r1(w); o.ph = r1(h); return o; }
    const cs = [el.clientWidth, el.clientHeight, el.scrollWidth, el.scrollHeight], R = el.getBoundingClientRect(), T = o.g && o.g.tf;
    if (T) { o.g.r = [r1(R.left), r1(R.top), r1(R.width), r1(R.height)]; o.ow = el.offsetWidth; o.oh = el.offsetHeight; }
    o.w = r1(T ? el.offsetWidth : R.width); o.h = r1(T ? el.offsetHeight : R.height);
    if (o.g) { const { b, p } = o.g; o.cw = r1(o.w - b[1] - b[3] - p[1] - p[3]); o.ch = r1(o.h - b[0] - b[2] - p[0] - p[2]); }
    if (cs[2] > cs[0] + 1 && !o.inline && s.overflowX !== "visible" || cs[2] > el.offsetWidth + 1 && !o.inline) o.spillX = cs[2] - cs[0];
    if (cs[3] > cs[1] + 1 && !o.inline && el !== D.documentElement && el !== D.body && (s.overflowY !== "visible" || cs[3] > el.offsetHeight + 1)) o.spillY = cs[3] - cs[1];
    for (const p of ["width", "height", "max-width", "min-width", "max-height", "min-height", "aspect-ratio"]) { const c = contest(el, "", p, M, inl).on[0]; if (c && !/^(auto|none)$/.test(c.val || "")) (o.set = o.set || {})[p] = { v: c.d.v, val: c.val, d: pack(c, el) }; }
    const au = ["margin-left", "margin-right"].map((p) => { const c = contest(el, "", p, M, inl).on[0]; return c && /^auto$/.test(c.val || c.d.v) ? 1 : 0; });
    if (au[0] || au[1]) o.auto = au;
    o.col = collapse(el);
    if (el.parentElement) { const u = gcs(el.parentElement), ur = el.parentElement.getBoundingClientRect(); o.up = { i: idOf(el.parentElement), n: name(el.parentElement), disp: u.display, w: r1(ur.width - px(u.paddingLeft) - px(u.paddingRight) - px(u.borderLeftWidth) - px(u.borderRightWidth)) }; }
    return o;
  }

  // ---------------------------------------------------------------- «Орналасу»: flex, grid, position
  const inner = (el) => { const s = gcs(el), r = el.getBoundingClientRect(), b = four(s, "border", "-width"), p = four(s, "padding"); return { x: r.left + b[3] + p[3], y: r.top + b[0] + p[0], w: el.clientWidth ? el.clientWidth - p[1] - p[3] : r.width - b[1] - b[3] - p[1] - p[3], h: el.clientHeight ? el.clientHeight - p[0] - p[2] : r.height - b[0] - b[2] - p[0] - p[2] }; };
  const items = (el) => { const out = []; for (const c of el.children) { const s = gcs(c); if (foreign(c) || s.display === "none" || /absolute|fixed/.test(s.position)) continue; out.push(c); } return out; };
  /** Уақытша стильмен өлшеу: бала элементтерге css жазылады да, өлшем алынған соң бірден алынады (бет қайта салынбайды). */
  function measure(el, css, fn) {
    const s = scratch(), was = D.adoptedStyleSheets;
    if (!s) return null;
    try { s.replaceSync(`${trail(el)} > *{${css};transition:none!important;animation:none!important}`); D.adoptedStyleSheets = [...was, s]; return fn(); } finally { s.replaceSync(`${trail(el)} > *{transition:none!important}`); void el.offsetWidth; D.adoptedStyleSheets = was; }
  }
  function flexOf(el) {
    const s = gcs(el), row = /^row/.test(s.flexDirection), rev = /reverse$/.test(s.flexDirection), I = inner(el), its = items(el), size1 = (e) => { const r = e.getBoundingClientRect(); return row ? r.width : r.height; };
    const main = row ? I.w : I.h, gapM = px(row ? s.columnGap : s.rowGap), gapC = px(row ? s.rowGap : s.columnGap);
    const a = row ? ["left", "right"] : ["top", "bottom"], mar = (e) => { const c = gcs(e); return px(c.getPropertyValue("margin-" + a[0])) + px(c.getPropertyValue("margin-" + a[1])); };
    const real = its.map(size1), marR = its.map(mar);
    const hyp = measure(el, "flex-grow:0!important;flex-shrink:0!important", () => its.map(size1)) || real;
    const raw = measure(el, `flex-grow:0!important;flex-shrink:0!important;min-${row ? "width" : "height"}:0!important;max-${row ? "width" : "height"}:none!important`, () => its.map(size1)) || hyp;
    const min = measure(el, `flex:0 0 auto!important;${row ? "width" : "height"}:min-content!important;min-${row ? "width" : "height"}:0!important`, () => its.map(size1)) || [];
    const list = its.map((e, i) => { const c = gcs(e), r = rect(e); return { i: idOf(e), n: name(e), size: r1(real[i]), base: r1(raw[i]), hyp: r1(hyp[i]), mar: r1(marR[i]), grow: px(c.flexGrow), shrink: px(c.flexShrink), basis: c.flexBasis, min: r1(min[i] || 0), minW: row ? c.minWidth : c.minHeight, maxW: row ? c.maxWidth : c.maxHeight, order: +c.order || 0, self: c.alignSelf, r: [r.x, r.y, r.w, r.h], pad: r1(row ? px(c.paddingLeft) + px(c.paddingRight) + px(c.borderLeftWidth) + px(c.borderRightWidth) : px(c.paddingTop) + px(c.paddingBottom) + px(c.borderTopWidth) + px(c.borderBottomWidth)), auto: ["margin-" + a[0], "margin-" + a[1]].some((p) => { const k = contest(e, "", p, matched(e, "", world()), inlineOf(e)).on[0]; return k && k.val === "auto"; }) ? 1 : 0 }; });
    // жолдарға бөлу: көрші элемент қосалқы осьте төмен түссе, жаңа жол
    const lines = [], ord = list.map((x, i) => i).sort((p, q) => list[p].order - list[q].order || p - q);
    const cs = (x) => (row ? [x.r[1], x.r[1] + x.r[3]] : [x.r[0], x.r[0] + x.r[2]]), ms = (x) => (row ? x.r[0] : x.r[1]);
    let cur = null, lastM = 0;
    for (const i of ord) { const x = list[i], m = ms(x), back = rev ? m >= lastM : m <= lastM; if (!cur || (s.flexWrap !== "nowrap" && back)) { cur = { it: [], a: 1e9, b: -1e9 }; lines.push(cur); } cur.it.push(i); cur.a = Math.min(cur.a, cs(x)[0]); cur.b = Math.max(cur.b, cs(x)[1]); lastM = m; }
    const L = lines.map((l) => {
      const g = gapM * (l.it.length - 1), sum = l.it.reduce((t, i) => t + list[i].hyp + list[i].mar, 0), basS = l.it.reduce((t, i) => t + list[i].base + list[i].mar, 0), growing = main - g - sum > 0.01, d = divide(l.it.map((i) => list[i]), main - g, growing), exact = d.every((x, k) => Math.abs(x.size - list[l.it[k]].size) < 0.6);
      d.forEach((x, k) => Object.assign(list[l.it[k]], { share: r1(x.share), clamp: x.clamp }));
      return { it: l.it, a: r1(l.a), b: r1(l.b), gap: r1(g), sum: r1(sum), base: r1(basS), free: r1(main - g - basS), grow: growing ? 1 : 0, exact: exact ? 1 : 0, left: r1(main - g - l.it.reduce((t, i) => t + list[i].size + list[i].mar, 0)) };
    });
    return { k: "flex", i: idOf(el), n: name(el), dir: s.flexDirection, wrap: s.flexWrap, jc: s.justifyContent, ai: s.alignItems, ac: s.alignContent, rtl: s.direction === "rtl" ? 1 : 0, gap: [r1(px(s.rowGap)), r1(px(s.columnGap))], gapC: r1(gapC), main: r1(main), I: [r1(I.x), r1(I.y), r1(I.w), r1(I.h)], items: list, lines: L };
  }
  /** CSS Flexbox 9.7: иілгіш өлшемдерді есептеу. Браузердің нәтижесімен салыстырып, дәл келсе ғана түсіндіреміз. */
  function divide(it, room, growing) {
    const X = it.map((x) => { const lo = x.minW === "auto" ? Math.min(x.min, x.hyp) : Math.max(0, px(x.minW)), hi = x.maxW === "none" ? Infinity : px(x.maxW), f = growing ? x.grow : x.shrink; return { x, lo, hi, f, size: x.base, fix: !f || (growing ? x.base > x.hyp : x.base < x.hyp), share: 0, clamp: "" }; });
    X.forEach((y) => { if (y.fix) y.size = y.x.hyp; });
    const init = room - X.reduce((t, y) => t + (y.fix ? y.size : y.x.base) + y.x.mar, 0);
    for (let n = 0; n < 40 && X.some((y) => !y.fix); n++) {
      const live1 = X.filter((y) => !y.fix), sf = live1.reduce((t, y) => t + y.f, 0);
      let free = room - X.reduce((t, y) => t + (y.fix ? y.size : y.x.base) + y.x.mar, 0);
      if (sf < 1 && Math.abs(init * sf) < Math.abs(free)) free = init * sf;
      const w = live1.reduce((t, y) => t + (growing ? y.f : y.f * Math.max(0, y.x.base - y.x.pad)), 0);
      let viol = 0;
      live1.forEach((y) => { y.share = w ? (free * (growing ? y.f : y.f * Math.max(0, y.x.base - y.x.pad))) / w : 0; const t = y.x.base + y.share; y.size = Math.max(y.lo, y.x.pad, Math.min(y.hi, t)); y.v = y.size - t; viol += y.v; });
      live1.forEach((y) => { if (Math.abs(viol) < 1e-6 || (viol > 0 && y.v > 0) || (viol < 0 && y.v < 0)) { y.fix = true; if (Math.abs(viol) >= 1e-6) y.clamp = y.v > 0 ? "min" : "max"; } });
    }
    return X;
  }
  const tracks = (v) => { const out = [], names1 = []; let cur = []; for (const m of v.matchAll(/\[([^\]]*)\]|(-?[\d.]+)px/g)) if (m[1] !== undefined) cur.push(...m[1].split(/\s+/)); else { names1.push(cur); cur = []; out.push(+m[2]); } names1.push(cur); return { t: out, n: names1 }; };
  function gridOf(el) {
    const s = gcs(el), I = inner(el), C = tracks(s.gridTemplateColumns), R = tracks(s.gridTemplateRows), gc = px(s.columnGap), gr = px(s.rowGap), rtl = s.direction === "rtl";
    // сызықтардың орны: тректердің өлшемі, аралығы және туралануы
    const place = (T, g, room, how, start) => { const sum = T.reduce((a, b) => a + b, 0) + g * Math.max(0, T.length - 1), free = room - sum, n = T.length; let at = start, sp = g; if (free > 0.5) { if (/center/.test(how)) at += free / 2; else if (/end|right/.test(how)) at += free; else if (/space-between/.test(how) && n > 1) sp += free / (n - 1); else if (/space-around/.test(how)) { sp += free / n; at += free / n / 2; } else if (/space-evenly/.test(how)) { sp += free / (n + 1); at += free / (n + 1); } } const out = []; for (const t of T) { out.push([at, at + t]); at += t + sp; } return out; };
    let X = place(C.t, gc, I.w, s.justifyContent, I.x);
    if (rtl) X = X.map(([a, b]) => [2 * I.x + I.w - b, 2 * I.x + I.w - a]);
    const Y = place(R.t, gr, I.h, s.alignContent, I.y), its = items(el);
    const areas = measure(el, "place-self:stretch!important;width:auto!important;height:auto!important;margin:0!important;min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;transform:none!important;aspect-ratio:auto!important", () => { const k = tracks(gcs(el).gridTemplateColumns).t, q = tracks(gcs(el).gridTemplateRows).t, J = inner(el), eq = (a, b) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) < 0.6); if (!eq(k, C.t) || !eq(q, R.t)) return null; const dx = I.x - J.x, dy = I.y - J.y; return its.map((e) => { const r = e.getBoundingClientRect(); return [r.left + dx, r.top + dy, r.right + dx, r.bottom + dy]; }); });
    const span = (T, a, b) => { let i = T.findIndex(([, e]) => a < e - 0.6), j = -1; T.forEach(([x], k) => { if (b > x + 0.6) j = k; }); if (i < 0) i = 0; return [i + 1, Math.max(i, j) + 2]; };
    const list = its.map((e, i) => { const c = gcs(e), r = rect(e), A = (areas && areas[i]) || [r.x, r.y, r.x + r.w, r.y + r.h], cx = rtl ? span(X.map(([a, b]) => [-b, -a]), -A[2], -A[0]) : span(X, A[0], A[2]), cy = span(Y, A[1], A[3]), auto = (p) => /^auto$|^span/.test(c.getPropertyValue(p)); return { i: idOf(e), n: name(e), c: cx, r: cy, auto: auto("grid-column-start") && auto("grid-row-start") && auto("grid-column-end") && auto("grid-row-end") ? 1 : 0, half: !(auto("grid-column-start") && auto("grid-column-end")) !== !(auto("grid-row-start") && auto("grid-row-end")) ? 1 : 0, cs: [c.gridColumnStart, c.gridColumnEnd, c.gridRowStart, c.gridRowEnd], order: +c.order || 0, b: [r.x, r.y, r.w, r.h] }; });
    const W1 = world(), M = matched(el, "", W1), inl = inlineOf(el), win = (p) => { const c = contest(el, "", p, M, inl).on[0]; return c ? { v: c.val || c.d.v, d: pack(c, el) } : null; };
    const tc = win("grid-template-columns"), tr = win("grid-template-rows"), ta = s.gridTemplateAreas, area = ta === "none" ? null : [...ta.matchAll(/"([^"]*)"/g)].map((m) => m[1].trim().split(/\s+/));
    return { k: "grid", i: idOf(el), n: name(el), cols: C.t.map(r1), rows: R.t.map(r1), cn: C.n, rn: R.n, X: X.map((x) => x.map(r1)), Y: Y.map((x) => x.map(r1)), gap: [r1(gr), r1(gc)], flow: s.gridAutoFlow, tc, tr, area, items: list, I: [r1(I.x), r1(I.y), r1(I.w), r1(I.h)], ji: s.justifyItems, ai: s.alignItems, rtl: rtl ? 1 : 0, exact: areas ? 1 : 0 };
  }
  const makesCB = (el, fixed) => { const s = gcs(el); if (!fixed && s.position !== "static") return "position: " + s.position; if (s.transform !== "none" || s.translate !== "none" || s.rotate !== "none" || s.scale !== "none") return "transform"; if (s.filter !== "none") return "filter"; if (s.backdropFilter && s.backdropFilter !== "none") return "backdrop-filter"; if (s.perspective !== "none") return "perspective"; if (/transform|perspective|filter/.test(s.willChange)) return "will-change"; if (/paint|layout|strict|content/.test(s.contain)) return "contain"; return ""; };
  function posOf(el) {
    const s = gcs(el), pos = s.position, W1 = world(), M = matched(el, "", W1), inl = inlineOf(el), o = { k: "pos", pos, z: s.zIndex, ins: {}, i: idOf(el), n: name(el) };
    for (const p of ["top", "right", "bottom", "left"]) { const c = contest(el, "", p, M, inl).on[0]; if (c && c.val !== "auto") o.ins[p] = { v: c.val || c.d.v, now: s.getPropertyValue(p) }; }
    if (pos === "absolute" || pos === "fixed") {
      let cb = null, why = "";
      o.way = [];
      for (let e = el.parentElement; e; e = e.parentElement) { why = makesCB(e, pos === "fixed"); o.way.push({ i: idOf(e), n: name(e), pos: gcs(e).position }); if (why && !(e === D.documentElement && !/position/.test(why))) { cb = e; break; } }
      o.why = cb ? why : "";
      if (cb) { const r = cb.getBoundingClientRect(), b = four(gcs(cb), "border", "-width"); o.cb = { i: idOf(cb), n: name(cb), r: [r1(r.left + b[3]), r1(r.top + b[0]), r1(r.width - b[1] - b[3]), r1(r.height - b[0] - b[2])] }; } else o.cb = { i: 0, n: "", r: pos === "fixed" ? [0, 0, D.documentElement.clientWidth, innerHeight] : [r1(-W.scrollX), r1(-W.scrollY), D.documentElement.clientWidth, innerHeight] };
      o.up = el.parentElement ? { i: idOf(el.parentElement), n: name(el.parentElement), pos: gcs(el.parentElement).position } : null;
    } else if (pos === "sticky") {
      let sc = null;
      for (let e = el.parentElement; e && e !== D.body && e !== D.documentElement; e = e.parentElement) { const c = gcs(e); if (/auto|scroll|hidden/.test(c.overflowX + c.overflowY)) { sc = [e, c.overflowY]; break; } }
      const u = el.parentElement;
      o.sc = sc ? { i: idOf(sc[0]), n: name(sc[0]), o: sc[1], can: sc[0].scrollHeight > sc[0].clientHeight + 1 ? 1 : 0 } : null;
      o.up = { i: idOf(u), n: name(u), h: r1(u.getBoundingClientRect().height), room: r1(inner(u).h - el.getBoundingClientRect().height) };
      const r = u.getBoundingClientRect();
      o.cb = { i: idOf(u), n: name(u), r: [r1(r.left), r1(r.top), r1(r.width), r1(r.height)] };
    } else if (pos === "relative") o.off = [r1(px(s.left)), r1(px(s.top))];
    return o;
  }
  /** Блоктық және жолдық ағын: элемент неге осында тұр. */
  function flowOf(el) {
    const s = gcs(el), u = el.parentElement, o = { k: "flow", i: idOf(el), n: name(el), disp: s.display, float: s.float };
    if (u) { const p = next(el, -1); o.up = { i: idOf(u), n: name(u), disp: gcs(u).display, w: r1(inner(u).w) }; if (p) o.prev = { i: idOf(p), n: name(p), disp: gcs(p).display }; }
    o.w = r1(el.getBoundingClientRect().width);
    return o;
  }
  function layout(el) {
    const s = gcs(el), out = { me: idOf(el) }, u = el.parentElement;
    if (s.display === "none") return { me: out.me, none: 1 };
    if (/flex/.test(s.display)) out.own = flexOf(el); else if (/grid/.test(s.display)) out.own = gridOf(el);
    if (u && !/absolute|fixed/.test(s.position)) { const d = gcs(u).display; if (/flex/.test(d)) out.up = flexOf(u); else if (/grid/.test(d)) out.up = gridOf(u); }
    if (s.position !== "static") out.pos = posOf(el);
    if (!out.up && !/absolute|fixed/.test(s.position)) out.flow = flowOf(el);
    return out;
  }

  // ---------------------------------------------------------------- «Қабаттар»: бетті тегіс бөліктерге бөлу
  const stacks = (el, s, up) => { const f = up && /flex|grid/.test(up.display); if (el === D.documentElement) return "root"; if (/fixed|sticky/.test(s.position)) return s.position; if (s.zIndex !== "auto" && (s.position !== "static" || f)) return "z-index"; if (+s.opacity < 1) return "opacity"; if (s.transform !== "none" || s.translate !== "none" || s.rotate !== "none" || s.scale !== "none" || s.perspective !== "none") return "transform"; if (s.filter !== "none" || (s.backdropFilter && s.backdropFilter !== "none")) return "filter"; if (s.isolation === "isolate") return "isolation"; if (s.mixBlendMode !== "normal") return "mix-blend-mode"; if (s.clipPath !== "none" || (s.maskImage && s.maskImage !== "none")) return "clip-path"; if (/transform|opacity|filter|perspective/.test(s.willChange)) return "will-change"; if (/paint|layout|strict|content/.test(s.contain)) return "contain"; if (s.containerType !== "normal") return "container"; return ""; };
  const LOOKS = ["background-color", "background-image", "background-size", "background-position-x", "background-position-y", "background-repeat", "background-origin", "background-clip", "border-top-left-radius", "border-top-right-radius", "border-bottom-right-radius", "border-bottom-left-radius", "box-shadow", "opacity"];
  const FONT = ["font-family", "font-size", "font-weight", "font-style", "letter-spacing", "word-spacing", "color", "text-decoration-line", "text-decoration-color", "text-transform", "text-shadow", "font-variant-caps", "font-feature-settings"];
  const safe = (v) => (/url\(\s*["']?(?!data:image\/)/i.test(v) ? "none" : v.length > 60000 ? "none" : v);
  /** Мәтін түйінін жолдарға бөледі: [[мәтін, x, y, ен, биіктік], …]. */
  function linesOf(t, ox, oy) {
    const s = t.data, out = [], g = D.createRange(), re = /\S+/g;
    let cur = null;
    for (let m, n = 0; (m = re.exec(s)) && n < 1500; n++) {
      g.setStart(t, m.index); g.setEnd(t, m.index + m[0].length);
      const l = g.getClientRects(), r = l[0];
      if (!r) continue;
      if (l.length > 1) { let a = m.index, top = r.top; for (let i = m.index; i < m.index + m[0].length; i++) { g.setStart(t, i); g.setEnd(t, i + 1); const c = g.getClientRects()[0]; if (c && Math.abs(c.top - top) > 2) { push(a, i); a = i; top = c.top; } } push(a, m.index + m[0].length); cur = null; continue; }
      if (cur && Math.abs(cur.top - r.top) < 2) cur.b = m.index + m[0].length; else { if (cur) push(cur.a, cur.b); cur = { a: m.index, b: m.index + m[0].length, top: r.top }; }
    }
    if (cur) push(cur.a, cur.b);
    function push(a, b) { g.setStart(t, a); g.setEnd(t, b); const r = g.getBoundingClientRect(); if (r.width) out.push([tidy(s.slice(a, b)), r1(r.left + ox), r1(r.top + oy), r1(r.width), r1(r.height)]); }
    return out;
  }
  function planes(max) {
    const out = [], ox = W.scrollX, oy = W.scrollY, de = D.documentElement;
    let total = 0, z = 0;
    const visit = (el, depth, sc) => {
      const s = gcs(el);
      if (s.display === "none" || foreign(el)) return;
      total++;
      const r = el.getBoundingClientRect(), up = el.parentElement ? gcs(el.parentElement) : null, ctx = stacks(el, s, up), o = { i: idOf(el), n: name(el), d: depth, x: r1(r.left + ox), y: r1(r.top + oy), w: r1(r.width), h: r1(r.height), s: {}, sc: sc.i, pos: s.position, z: s.zIndex };
      if (ctx) o.ctx = ctx;
      if (s.visibility === "visible" && total <= max && (r.width || r.height)) {
        for (const p of LOOKS) { const v = safe(s.getPropertyValue(p)); if (v && !/^(none|rgba\(0, 0, 0, 0\)|0px|1|auto|0%|repeat|padding-box|border-box|normal)$/.test(v)) o.s[p] = v; }
        const bw = four(s, "border", "-width");
        if (bw.some(Boolean)) { o.bw = bw; o.bs = ["top", "right", "bottom", "left"].map((k) => s.getPropertyValue(`border-${k}-style`)); o.bc = ["top", "right", "bottom", "left"].map((k) => s.getPropertyValue(`border-${k}-color`)); }
        if (el.localName === "img") { const u = el.currentSrc || el.src; o.img = /^data:image\//.test(u) && u.length < 400000 ? u : ""; o.s["object-fit"] = s.objectFit; o.alt = (getA.call(el, "alt") || "").slice(0, 60); } else if (el.localName === "svg") { const q = el.cloneNode(true); q.querySelectorAll("script,foreignObject").forEach((x) => x.remove()); q.setAttribute("xmlns", "http://www.w3.org/2000/svg"); q.setAttribute("width", r.width); q.setAttribute("height", r.height); q.setAttribute("style", `color:${s.color}`); const t = new XMLSerializer().serializeToString(q); o.img = t.length < 100000 ? "data:image/svg+xml;charset=utf-8," + encodeURIComponent(t) : ""; } else if (/^(input|select|textarea)$/.test(el.localName)) { const v = el.localName === "select" ? (el.selectedOptions[0] || { textContent: "" }).textContent : /^(checkbox|radio)$/.test(el.type) ? (el.checked ? "✓" : "") : /^(submit|button|reset)$/.test(el.type) ? el.value : el.type === "password" ? "•".repeat(el.value.length) : el.value || getA.call(el, "placeholder") || ""; o.val = String(v).slice(0, 80); o.f = font(s); if (/^(checkbox|radio)$/.test(el.type)) o.tick = el.type; }
        const T = [];
        if (!/^(svg|textarea|select|script|style)$/.test(el.localName)) for (const n of el.childNodes) if (n.nodeType === 3 && n.data.trim()) T.push(...linesOf(n, ox, oy));
        if (T.length) { o.t = T; o.f = font(s); }
        out.push(o);
      }
      if (el.localName === "svg") return;
      const mine = ctx ? { i: o.i } : sc;
      for (const c of el.children) visit(c, depth + 1, mine);
    };
    const font = (s) => Object.fromEntries(FONT.map((p) => [p, s.getPropertyValue(p)]).filter(([, v]) => v && !/^(none|normal|0px)$/.test(v)));
    if (D.body) visit(D.body, 0, { i: 0 });
    paint(out);
    const bs = D.body ? gcs(D.body) : null, hs = gcs(de), bg = (x) => x && (x.backgroundColor !== "rgba(0, 0, 0, 0)" || x.backgroundImage !== "none");
    return { list: out, total, max, w: Math.max(de.scrollWidth, de.clientWidth), h: Math.max(de.scrollHeight, de.clientHeight), vw: de.clientWidth, vh: innerHeight, bg: safe(bg(hs) ? hs.backgroundColor : bg(bs) ? bs.backgroundColor : "rgb(255, 255, 255)"), bi: safe(bg(hs) ? hs.backgroundImage : bg(bs) ? bs.backgroundImage : "none"), dark: hs.colorScheme === "dark" ? 1 : 0 };
  }
  /** Салыну реті (CSS 2.1, E қосымшасы): әр элементке қабат нөмірі. Бірдей нөмірлілер бір жазықтықта салынады. */
  function paint(list) {
    const by = new Map(list.map((o) => [o.i, o])), kids = new Map(), roots = [];
    list.forEach((o) => { const el = node(o.i), u = el.parentElement && by.get(ids.get(el.parentElement)); if (u) (kids.get(u.i) || kids.set(u.i, []).get(u.i)).push(o); else roots.push(o); });
    let lv = 0;
    const unit = (o) => {   // өз қабаты бар элемент және оның ағындағы балалары
      const neg = [], pos = [], zero = [], flat1 = [];
      const down = (x) => { for (const c of kids.get(x.i) || []) { const zi = c.z === "auto" ? 0 : +c.z, own = c.ctx || c.pos !== "static"; if (own) (zi < 0 && c.ctx ? neg : zi > 0 && c.ctx ? pos : zero).push([zi, c]); else flat1.push(c); if (!own) down(c); } };
      down(o);
      o.lv = lv++;
      neg.sort((a, b) => a[0] - b[0]).forEach((x) => unit(x[1]));
      if (flat1.length) { const l = neg.length ? lv++ : o.lv; flat1.forEach((c) => { c.lv = l; }); }
      zero.forEach((x) => unit(x[1]));
      pos.sort((a, b) => a[0] - b[0]).forEach((x) => unit(x[1]));
    };
    roots.forEach(unit);
  }

  // ---------------------------------------------------------------- тірі өзгерту: жылжытқанда бет бірден өзгереді, код кейін көшіріледі
  const drafts = new Map();   // ереже не элемент -> бастапқы мәндер
  let trial = null;
  const byPlace = (f, at) => { let best = null; for (const sh of sheets()) for (const r of sh.list) if (r.o && r.css instanceof CSSStyleRule && r.o.f === f && r.o.base + r.o.r.from <= at && r.o.base + r.o.r.to > at && (!best || r.o.r.from >= best.o.r.from)) best = r; return best; };
  function tryOut(m) {   // { i, ps, set: { "padding-top": "20px" } } не { rule: { f, at, sel } }
    if (m.rule) { const r = byPlace(m.rule.f, m.rule.at); if (!r) return null; if (!drafts.has(r.css)) drafts.set(r.css, r.css.selectorText); try { r.css.selectorText = m.rule.sel; } catch (e) { return null; } cache.delete(r.css.parentStyleSheet); follow(); return true; }
    const el = node(m.i);
    if (!el) return null;
    const W1 = world(), M = matched(el, m.ps, W1), inl = m.ps ? [] : inlineOf(el), done = {};
    for (const [p, v] of Object.entries(m.set)) {
      const c = contest(el, m.ps, p, M, inl).on[0];
      if (c && !c.inline) { const st = c.rec.style, k = c.long; if (!drafts.has(st)) drafts.set(st, new Map()); const d = drafts.get(st); if (!d.has(k)) d.set(k, [st.getPropertyValue(k), st.getPropertyPriority(k)]); st.setProperty(k, v, c.imp ? "important" : ""); done[p] = pack({ ...c }, el); } else { trial = trial || {}; const key = m.i + (m.ps || ""); trial[key] = trial[key] || {}; trial[key][p] = v; paintTrial(); done[p] = c ? pack(c, el) : null; }
    }
    return done;
  }
  let trialSheet = null;
  function paintTrial() {
    if (!trialSheet) { trialSheet = scratch(); D.adoptedStyleSheets = [...D.adoptedStyleSheets, trialSheet]; }
    trialSheet.replaceSync(Object.entries(trial || {}).map(([k, set]) => { const id = parseInt(k, 10), el = node(id); return el && el.isConnected ? `${trail(el)}${k.slice(String(id).length)}{${Object.entries(set).map(([p, v]) => `${p}:${v}!important`).join(";")}}` : ""; }).join("\n"));
  }
  function undo() {
    drafts.forEach((d, st) => { if (typeof d === "string") { st.selectorText = d; if (st.parentStyleSheet) cache.delete(st.parentStyleSheet); } else d.forEach(([v, pr], k) => (v ? st.setProperty(k, v, pr) : st.removeProperty(k))); });
    drafts.clear();
    trial = null;
    if (trialSheet) { D.adoptedStyleSheets = D.adoptedStyleSheets.filter((x) => x !== trialSheet); trialSheet = null; }
  }
  /** Жаңа жазбаны қай ережеге қосу керек: осы элементке тиетін, шартсыз, ең нақты автор ережесі. */
  function homes(el, ps) { const W1 = world(); return matched(el, ps, W1).filter((m) => !m.off && m.r.css instanceof CSSStyleRule && m.r.o && !m.r.ctx.length && !/^(\*|html|body|:root|&)$/.test((m.r.text || [""])[m.sel])).sort((a, b) => K.cmp(b.spec, a.spec) || b.x.ri - a.x.ri).map((m) => ({ sel: m.r.o.r.sel, spec: m.spec, f: m.r.o.f, bb: m.r.o.base + m.r.o.r.bb, ba: m.r.o.base + m.r.o.r.ba, many: K.parts(m.r.o.r.sel).length > 1 ? 1 : 0, n: hits(m) })); }
  const hits = (m) => { try { return D.querySelectorAll(m.r.sels.map((s) => s.base).join(", ")).length; } catch (e) { return 1; } };

  // ---------------------------------------------------------------- бетті көрсету: тінтуір мен саусақ
  let sel = 0, hov = 0, mul = [], aim = true, queued = false;
  const real = (t) => { let e = t && t.nodeType === 1 ? t : t && t.parentElement; while (e && foreign(e)) e = e.parentElement; return e; };
  W.addEventListener("pointerover", (e) => { if (e.pointerType === "touch" || !aim) return; const el = real(e.composedPath()[0]); if (el) { hov = idOf(el); api.post({ t: "over", i: hov, g: geo(el) }); } }, true);
  D.addEventListener("pointerleave", () => { hov = 0; api.post({ t: "over", i: 0 }); }, true);
  D.documentElement && D.documentElement.addEventListener("pointerleave", () => { hov = 0; api.post({ t: "over", i: 0 }); });
  let down = null;
  W.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY, t: e.composedPath()[0] }; }, true);
  W.addEventListener("pointerup", (e) => { const d = down; down = null; if (!aim || !d || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 10) return; const el = real(d.t) || real(D.elementFromPoint(e.clientX, e.clientY)); if (el) api.post({ t: "pick", i: idOf(el), touch: e.pointerType === "touch" ? 1 : 0 }); }, true);
  // сілтеме беттен алып кетпейді: рентгенде ол - жай элемент
  W.addEventListener("click", (e) => { const a = e.composedPath().find((x) => x.nodeType === 1 && /^(a|area)$/i.test(x.localName) && hasA.call(x, "href")); if (a && !/^#/.test(getA.call(a, "href") || "")) { e.preventDefault(); api.post({ t: "link", h: getA.call(a, "data-wd-href") || getA.call(a, "href") }); } }, true);
  const parseId = (i) => { const m = /^(\d+)(::[\w-]+)?$/.exec(String(i)); return m ? [node(m[1]), m[2] || ""] : [null, ""]; };
  function follow() { if (queued) return; queued = true; raf(() => { queued = false; const o = { t: "geo", sx: W.scrollX, sy: W.scrollY, vw: innerWidth, vh: innerHeight }; if (sel) o.s = geo(parseId(sel)[0]); if (hov) o.h = geo(parseId(hov)[0]); if (mul.length) o.m = mul.map((i) => geo(node(i))).filter(Boolean); api.post(o); }); }
  W.addEventListener("scroll", follow, true);
  W.addEventListener("resize", () => { follow(); api.post({ t: "size", w: innerWidth, h: innerHeight }); });
  if (W.ResizeObserver) D.addEventListener("DOMContentLoaded", () => { if (D.body) new ResizeObserver(follow).observe(D.body); });

  function reveal(el) { if (!el || !el.isConnected) return; const r = (el.nodeType === 1 ? el : el.parentElement).getBoundingClientRect(); if (r.height && (r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth)) { const box = el.nodeType === 1 ? el : el.parentElement; let q = box.parentElement, nest = false; for (; q && q !== D.body && q !== D.documentElement; q = q.parentElement) if (/auto|scroll/.test(gcs(q).overflow)) nest = true; if (nest) box.scrollIntoView({ block: "nearest", inline: "nearest" }); else W.scrollTo({ top: W.scrollY + r.top - Math.max(16, (innerHeight - r.height) / 2), behavior: "instant" }); } }
  const DO = {
    sel(m) { sel = m.i; const [el] = parseId(m.i); if (m.show) reveal(el); const g = el ? geo(el) : null; follow(); return g; },
    hover(m) { hov = m.i; const [el] = parseId(m.i); return el ? geo(el) : null; },
    aim(m) { aim = !!m.on; return aim; },
    /** want: { st, box, lay, homes } - ашық тұрған қойындыға керегі ғана есептеледі. */
    info(m) {
      const [el, ps] = parseId(m.i), w = m.want || {};
      if (!el || !el.isConnected || el.nodeType !== 1) return null;
      const s = gcs(el, ps || null), o = { i: m.i, n: name(el) + ps, tag: el.localName, g: ps ? null : geo(el), disp: s.display, pos: s.position, vis: s.visibility, kids: el.childElementCount, sx: W.scrollX, sy: W.scrollY, vw: innerWidth, vh: innerHeight };
      if (w.st) o.st = styles(el, ps);
      if (w.box) o.box = boxOf(el, ps);
      if (w.lay && !ps) o.lay = layout(el);
      if (w.homes) o.homes = ps ? [] : homes(el, ps);
      return o;
    },
    /** Кодтағы орын бойынша CSS ережесі: қай элементтерге тиіп тұр. */
    rule(m) { const r = byPlace(m.f, m.at); if (!r) return null; let l = []; try { l = [...D.querySelectorAll(r.sels.map((s) => s.base).join(", "))].filter((x) => !foreign(x)); } catch (e) { /* псевдо */ } return { sel: r.o.r.sel, spec: r.sels.map((s) => s.spec), n: l.length, ids: l.slice(0, 80).map(idOf), from: r.o.base + r.o.r.from, to: r.o.base + r.o.r.to, sa: r.o.base + r.o.r.sa, sb: r.o.base + r.o.r.sb, off: r.ctx.find((c) => holds(c) === false) || null }; },
    many(m) { mul = m.ids || []; follow(); return mul.length; },
    scroll(m) { W.scrollTo({ left: m.x, top: m.y, behavior: "instant" }); return true; },
    prop(m) { const [el, ps] = parseId(m.i); if (!el || !el.isConnected) return null; const p = m.p; if (!known(p)) return { bad: 1 }; const l = expand(p, "inherit"); return { rows: [...(l ? l.keys() : [p])].slice(0, 12).map((x) => styles(el, ps, x).rows[0]) }; },
    planes(m) { return planes(m.max || 400); },
    try(m) { const [el, ps] = parseId(m.i); silent++; const r = el ? tryOut({ ...m, i: idOf(el), ps }) : null; silent--; follow(); return r; },
    undo() { undo(); follow(); return true; },
    props() { const s = gcs(D.documentElement); return [...s]; },
    truth(m) { const [el, ps] = parseId(m.i); return el ? gcs(el, ps || null).getPropertyValue(m.p) : null; },
    find(m) { try { return [...D.querySelectorAll(m.s)].filter((x) => !foreign(x)).slice(0, 200).map(idOf); } catch (e) { return null; } },
  };
  api.on((m) => { let r = null, err = ""; try { r = DO[m.t] ? DO[m.t](m) : null; } catch (e) { err = String((e && e.stack) || e); } if (m.rq) api.post({ t: "re", rq: m.rq, r, err }); });
  api.post({ t: "hi" });
};
