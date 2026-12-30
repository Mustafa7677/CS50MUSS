/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
// «Бет рентгені»: таза есеп бөлігі. DOM-ға тимейді, сондықтан бетте де, құмсалғыштың ішінде де, node-та да бірдей орындалады
// (құмсалғышқа функцияның мәтіні беріледі: AO17WXPageCore.toString()).
//   parse(css)     - CSS мәтіні -> ережелер ағашы, әр бөліктің файлдағы орнымен (браузердің CSSOM-ы орнын айтпайды)
//   spec(sel)      - селектордың нақтылығы [id, класс, тег]: :is, :not, :has, :where, :nth-child(… of …), & есепке алынады
//   mark(html)     - ашатын тегтерге нөмір қояды: кейін әр элементтің кодтағы орны белгілі болады
//   order          - екі жазбаның қайсысы күшті және неге (каскад реті)
(function (root) {
  "use strict";
  root.AO17WXPageCore = function () {
    // ---------- CSS мәтінін бөліктеп оқу ----------
    /** t[i] орнынан бір бүтін бөлікті (түсініктеме, жол, жақша, url) аттап өтеді де, келесі орынды қайтарады. */
    function hop(t, i) {
      const c = t[i], n = t.length;
      if (c === "/" && t[i + 1] === "*") { const e = t.indexOf("*/", i + 2); return e < 0 ? n : e + 2; }
      if (c === '"' || c === "'") { for (i++; i < n; i++) { if (t[i] === "\\") i++; else if (t[i] === c) return i + 1; else if (t[i] === "\n") return i; } return n; }
      if (c === "\\") return Math.min(n, i + 2);
      if ((c === "u" || c === "U") && !/[\w-]/.test(t[i - 1] || "") && /^url\(\s*[^"'\s)]/i.test(t.slice(i, i + 40))) { for (i += 4; i < n && t[i] !== ")"; i++) if (t[i] === "\\") i++; return Math.min(n, i + 1); }
      if (c === "(" || c === "[") { const z = c === "(" ? ")" : "]"; i++; while (i < n && t[i] !== z) { if (t[i] === "}" && z === "]") return i; i = hop(t, i); } return Math.min(n, i + 1); }
      return i + 1;
    }
    const gap = (t, i) => { for (;;) { while (i < t.length && /\s/.test(t[i])) i++; if (t[i] === "/" && t[i + 1] === "*") { const e = t.indexOf("*/", i + 2); i = e < 0 ? t.length : e + 2; } else return i; } };
    const bare = (s) => s.replace(/\/\*[\s\S]*?(?:\*\/|$)/g, " ");
    /** Үтірмен бөлінген бөліктер (жақша ішіндегі үтір саналмайды): [[мәтін, басы, соңы], …]. */
    function parts(s, sep = ",") {
      const out = []; let a = 0, i = 0;
      while (i < s.length) { if (s[i] === sep) { out.push([s.slice(a, i), a, i]); a = ++i; } else i = hop(s, i); }
      out.push([s.slice(a), a, s.length]);
      return out;
    }
    const trimmed = (t, a, b) => {   // шеттегі бос орын мен түсініктеме кірмейді
      a = Math.min(gap(t, a), b);
      for (;;) { while (b > a && /\s/.test(t[b - 1])) b--; if (t[b - 1] !== "/" || t[b - 2] !== "*") return [a, b]; const o = t.lastIndexOf("/*", b - 2); if (o < a) return [a, b]; b = o; }
    };

    /** Ағаш: { k: "rule", sel, sa, sb, from, to, body }, { k: "at", name, pre, pa, pb, from, to, body | null }, { k: "decl", p, v, imp, from, to, va, vb, semi }, { k: "junk", from, to }. */
    function parse(t) {
      let i = 0;
      const n = t.length;
      function decl(a, b, semi) {
        [a, b] = trimmed(t, a, b);
        if (a >= b) return null;
        const c = t.slice(a, b), m = /^(--[^\s:;{}]*|-?[a-zA-Z_][\w-]*)\s*(?:\/\*[\s\S]*?\*\/\s*)?:/.exec(c);
        if (!m) return { k: "junk", from: a, to: b, semi };
        const custom = m[1].startsWith("--");
        let [va, vb] = trimmed(t, a + m[0].length, b);
        const im = /!\s*(?:\/\*[\s\S]*?\*\/\s*)?important\s*$/i.exec(t.slice(va, vb));
        if (im) [va, vb] = trimmed(t, va, va + im.index);
        return { k: "decl", p: custom ? m[1] : m[1].toLowerCase(), v: bare(t.slice(va, vb)).trim(), imp: !!im, from: a, to: b, va, vb, semi };
      }
      function list(top) {
        const out = [];
        for (;;) {
          i = gap(t, i);
          if (i >= n) return out;
          if (t[i] === "}" && !top) return out;
          if (top && (t.startsWith("<\u0021--", i) || t.startsWith("-->", i))) { i += t[i] === "<" ? 4 : 3; continue; }
          if (t[i] === ";" && !top) { i++; continue; }
          const from = i;
          if (t[i] === "@" && /[a-zA-Z-]/.test(t[i + 1] || "")) {
            const name = /^@[\w-]+/.exec(t.slice(i, i + 60))[0].slice(1).toLowerCase();
            i += name.length + 1;
            const p0 = i;
            while (i < n && t[i] !== ";" && t[i] !== "{" && !(t[i] === "}" && !top)) i = hop(t, i);
            const [pa, pb] = trimmed(t, p0, i), at = { k: "at", name, pre: bare(t.slice(pa, pb)).trim(), pa, pb, from, to: i, body: null };
            if (t[i] === "{") { i++; at.body = list(false); at.open = i >= n; if (i < n) i++; } else if (t[i] === ";") i++;
            at.to = i;
            out.push(at);
            continue;
          }
          const custom = !top && /^--[^\s:;{}]*\s*:/.test(t.slice(i, i + 200));
          let deep = 0;
          while (i < n) {   // жазба ма, әлде ереже ме: «;», «{», «}» белгісінің қайсысы бұрын келеді
            const c = t[i];
            if (custom) { if (c === "{") deep++; else if (c === "}") { if (!deep) break; deep--; } else if (c === ";" && !deep) break; } else if (c === "{" || (!top && (c === ";" || c === "}"))) break;
            i = hop(t, i);
          }
          if (t[i] === "{" && !custom) {
            const [sa, sb] = trimmed(t, from, i), r = { k: "rule", sel: bare(t.slice(sa, sb)).replace(/\s+/g, " ").trim(), sa, sb, from: sa, to: 0, body: null };
            i++;
            r.ba = i;
            r.body = list(false);
            r.bb = i;
            r.open = i >= n;   // жабатын «}» табылмады
            if (i < n) i++;
            r.to = i;
            out.push(r);
          } else if (top) { out.push({ k: "junk", from, to: i }); } else { const semi = t[i] === ";", d = decl(from, i, semi); if (d) out.push(d); if (semi) i++; }
        }
      }
      return list(true);
    }

    // ---------- Нақтылық ----------
    const NAME = /^(?:\\.|[\w\u0080-\uffff-])+/;
    const word = (s, i) => { const m = NAME.exec(s.slice(i)); return m ? m[0] : ""; };
    const plus = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
    const cmp = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
    const most = (list) => list.reduce((m, x) => (cmp(x, m) > 0 ? x : m), [0, 0, 0]);
    const OLD = /^(?:before|after|first-line|first-letter)$/i;
    /** Бір селектордың нақтылығы. up - «&» орнындағы сыртқы селектордың нақтылығы. */
    function spec(s, up = [0, 0, 0]) {
      let r = [0, 0, 0], i = 0;
      while (i < s.length) {
        const c = s[i];
        if (c === "#") { r[0]++; i += 1 + word(s, i + 1).length; } else if (c === ".") { r[1]++; i += 1 + word(s, i + 1).length; } else if (c === "[") { r[1]++; i = hop(s, i); } else if (c === "&") { r = plus(r, up); i++; } else if (c === ":") {
          const el = s[i + 1] === ":", a = i + (el ? 2 : 1), name = word(s, a), low = name.toLowerCase();
          i = a + name.length;
          let arg = null;
          if (s[i] === "(") { const e = hop(s, i); arg = s.slice(i + 1, e - 1); i = e; }
          const inner = () => most(parts(arg).map(([x]) => spec(x, up)));
          if (el || OLD.test(low)) { r[2]++; if (low === "slotted" && arg) r = plus(r, inner()); } else if (low === "where") { /* салмағы жоқ */ } else if (arg !== null && /^(?:is|not|has|matches|-webkit-any|-moz-any)$/.test(low)) r = plus(r, inner()); else if (arg !== null && /^nth-(?:last-)?child$/.test(low)) { r[1]++; const m = /\sof\s([\s\S]+)$/i.exec(arg); if (m) r = plus(r, most(parts(m[1]).map(([x]) => spec(x, up)))); } else if (arg !== null && /^host(?:-context)?$/.test(low)) { r[1]++; r = plus(r, inner()); } else r[1]++;
        } else if (c === "*") { i++; if (s[i] === "|") i++; } else if (c === "|") i++; else {
          const w = word(s, i);
          if (w && !/^\d/.test(w)) { i += w.length; if (s[i] === "|" && s[i + 1] !== "=" && s[i + 1] !== "|") i++; else r[2]++; } else i = w ? i + w.length : hop(s, i);
        }
      }
      return r;
    }
    const hasAmp = (s) => { for (let i = 0; i < s.length;) { if (s[i] === "&") return true; if (s[i] === "(") { i++; continue; } i = hop(s, i); } return false; };
    /** Ішке салынған селекторды толық қалпына келтіреді: «& b», «> i», «b» -> «:is(сыртқы) b». */
    function full(s, up) {
      s = s.trim();
      if (!up) return s;
      if (hasAmp(s)) { let out = ""; for (let i = 0; i < s.length;) { if (s[i] === "&") { out += `:is(${up})`; i++; } else if (s[i] === "(") { out += "("; i++; } else { const j = hop(s, i); out += s.slice(i, j); i = j; } } return out; }
      return `:is(${up}) ${s}`;
    }
    /** Соңындағы псевдоэлементті бөледі: «.a::before» -> [".a", "::before"]. */
    function tail(s) {
      s = s.trim();
      for (let i = 0; i < s.length;) {
        if (s[i] === ":") {
          const el = s[i + 1] === ":", w = word(s, i + (el ? 2 : 1));
          if (el || OLD.test(w)) { const e = i + (el ? 2 : 1) + w.length, z = s[e] === "(" ? hop(s, e) : e, head = s.slice(0, i); return [(head === "" || /[\s>+~]$/.test(head) ? head + "*" : head).trim(), "::" + w.toLowerCase() + s.slice(e, z), s.slice(z).trim()]; }
          i += (el ? 2 : 1) + w.length || i + 1;
        } else i = hop(s, i);
      }
      return [s, "", ""];
    }
    const STATE = /:(hover|focus-visible|focus-within|focus|active|target|visited|checked|disabled|enabled|invalid|valid|user-invalid|user-valid|placeholder-shown|open|popover-open|modal|autofill|indeterminate|out-of-range|in-range|required|optional|read-only|read-write|empty)(?![\w-])/gi;
    /** Күй псевдокластары (:hover …) алынған селектор: «қазір емес, бірақ солай болса тиер еді» дегенді тексеру үшін. */
    function still(s) {
      const got = [];
      let out = "", i = 0;
      while (i < s.length) {
        STATE.lastIndex = i;
        const m = s[i] === ":" && s[i - 1] !== ":" ? STATE.exec(s) : null;
        if (m && m.index === i) { got.push(m[1].toLowerCase()); i += m[0].length; if (/(?:^|[\s>+~(,])$/.test(out)) out += "*"; } else if (s[i] === "[" || s[i] === '"' || s[i] === "'" || s[i] === "\\") { const j = hop(s, i); out += s.slice(i, j); i = j; } else out += s[i++];
      }
      return [out, got];
    }

    // ---------- Қабаттар (@layer) ----------
    /** Қабат ағашы: атаулар алғаш кездескен ретімен нөмір алады. path("a.b", сыртқы жол) -> [нөмір, нөмір]. */
    function layers() {
      const top = { kids: new Map(), names: [] };
      let anon = 0;
      return {
        path(name, up = []) {
          let node = top;
          const out = [];
          for (const k of up) { node = [...node.kids.values()][k]; out.push(k); }
          for (const w of name ? name.split(".") : ["\u0000" + ++anon]) {
            if (!node.kids.has(w)) { node.kids.set(w, { kids: new Map(), i: node.kids.size }); }
            node = node.kids.get(w);
            out.push(node.i);
          }
          return out;
        },
      };
    }
    /** Кәдімгі жазба үшін: қай қабат күшті (> 0 - a). Қабатсыз стиль ең күшті, кейін жазылған қабат алдыңғысынан күшті. */
    function layerCmp(a, b) {
      a = a || []; b = b || [];
      for (let k = 0; ; k++) {
        const x = a[k], y = b[k];
        if (x === undefined && y === undefined) return 0;
        if (x === undefined) return 1;
        if (y === undefined) return -1;
        if (x !== y) return x - y;
      }
    }

    // ---------- Каскад реті ----------
    /** Екі жазбаны салыстырады: [> 0 - a күшті, себебі]. Жазба: { imp, inline, layer, spec, near, at: [стиль, ереже, жол] }. */
    function order(a, b) {
      if (a.imp !== b.imp) return [a.imp ? 1 : -1, "imp"];
      if (!!a.inline !== !!b.inline) return [a.inline ? 1 : -1, "inline"];
      const l = layerCmp(a.layer, b.layer) * (a.imp ? -1 : 1);
      if (l) return [l, "layer"];
      const s = cmp(a.spec, b.spec);
      if (s) return [s, "spec"];
      if (a.near !== undefined && b.near !== undefined && a.near !== b.near) return [b.near - a.near, "near"];
      for (let k = 0; k < 3; k++) if (a.at[k] !== b.at[k]) return [a.at[k] - b.at[k], k === 2 ? "same" : "order"];
      return [0, "order"];
    }

    // ---------- Логикалық қасиеттер: margin-inline-start -> margin-left (мәтін бағытына қарай) ----------
    const SIDES = { ltr: { "inline-start": "left", "inline-end": "right", "block-start": "top", "block-end": "bottom" }, rtl: { "inline-start": "right", "inline-end": "left", "block-start": "top", "block-end": "bottom" } };
    function physical(p, dir = "ltr", mode = "horizontal-tb") {
      if (!/^horizontal/.test(mode)) return p;
      const s = SIDES[dir] || SIDES.ltr;
      let m;
      if ((m = /^(margin|padding|scroll-margin|scroll-padding)-((?:inline|block)-(?:start|end))$/.exec(p))) return `${m[1]}-${s[m[2]]}`;
      if ((m = /^inset-((?:inline|block)-(?:start|end))$/.exec(p))) return s[m[1]];
      if ((m = /^border-((?:inline|block)-(?:start|end))-(width|style|color)$/.exec(p))) return `border-${s[m[1]]}-${m[2]}`;
      if ((m = /^(min-|max-)?(inline|block)-size$/.exec(p))) return (m[1] || "") + (m[2] === "inline" ? "width" : "height");
      if ((m = /^border-(start|end)-(start|end)-radius$/.exec(p))) return `border-${m[1] === "start" ? "top" : "bottom"}-${s["inline-" + m[2]]}-radius`;
      return p;
    }
    const INHERITED = new Set(("color font-family font-size font-weight font-style font-stretch font-variant-caps font-variant-ligatures font-variant-numeric font-variant-east-asian font-variant-alternates font-variant-position font-variant-emoji font-size-adjust font-kerning font-optical-sizing font-feature-settings font-variation-settings font-palette font-synthesis-weight font-synthesis-style line-height letter-spacing word-spacing text-align text-align-last text-indent text-transform text-shadow text-wrap-mode text-wrap-style white-space-collapse white-space word-break overflow-wrap line-break hyphens hyphenate-character tab-size direction writing-mode text-orientation visibility cursor pointer-events list-style-type list-style-position list-style-image border-collapse border-spacing caption-side empty-cells quotes orphans widows color-scheme accent-color caret-color user-select fill stroke stroke-width stroke-linecap stroke-linejoin stroke-dasharray stroke-opacity fill-opacity fill-rule text-anchor text-rendering text-underline-position text-underline-offset text-decoration-skip-ink text-emphasis-color text-emphasis-style text-emphasis-position image-rendering image-orientation interpolate-size scrollbar-color -webkit-font-smoothing -webkit-text-fill-color -webkit-text-stroke-color -webkit-text-stroke-width").split(" "));
    const inherited = (p) => p.startsWith("--") || INHERITED.has(p);

    /** Салыстыруға арналған қысқа пішін: браузер ережені өзгертіп жазса да («a>b» мен «a > b»), сәйкесін табуға болады. */
    const key = (s) => bare(s).replace(/["']/g, "").replace(/\s+/g, "").toLowerCase();
    /** Ағаштағы стиль ережелерінің бәрі, жазылған ретімен: { r, up: [сыртқы бөліктер] }. */
    function flat(items, up = [], out = []) { for (const r of items) { if (r.k === "rule") { out.push({ r, up }); flat(r.body, [...up, r], out); } else if (r.k === "at" && r.body) flat(r.body, [...up, r], out); } return out; }

    // ---------- HTML: ашатын тегтерге нөмір ----------
    /** tags - AO17WebLabBuild.scan(html). Тег атауынан кейін name="нөмір" қойылады. noscript пен iframe ішіндегі мәтін өзгермейді. */
    function mark(html, tags, name, first = 0) {
      let out = "", at = 0, skip = -1;
      const list = [];
      tags.forEach((t, i) => {
        if (t.close || t.n[0] === "!") return;
        if (t.s < skip) return;
        if (t.n === "noscript" || t.n === "iframe") { const e = html.toLowerCase().indexOf("</" + t.n, t.e); skip = e < 0 ? html.length : e; }
        const p = t.s + 1 + t.n.length;
        out += html.slice(at, p) + ` ${name}="${i + first}"`;
        at = p;
        list.push(i + first);
      });
      return { html: out + html.slice(at), list };
    }

    return { hop, bare, parts, parse, spec, cmp, most, full, tail, still, layers, layerCmp, order, physical, inherited, key, flat, mark, word };
  };
})(typeof window !== "undefined" ? window : globalThis);
