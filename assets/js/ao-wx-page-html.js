/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
// «Бет рентгені»: HTML мәтіні мен браузер ағашының арасындағы байланыс.
// Мәтінді браузердің өзі талдайды (DOMParser). Әр тегтің алдына белгі-түсініктеме қойылады, сондықтан әр элементтің кодта қай жерде
// басталып, қай жерде біткені, ал қате болса, браузер оны қалай түзеткені нақты белгілі болады.
//   AO17WXPageHtml(K, scan).read(html, base) -> { tags: { нөмір: { s, e, a, to, n, by } }, implied: ["tbody@12:0"], notes: [{ s, e, l, i, t, k }] }
(function () {
  "use strict";
  const VOID = /^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/, RAW = /^(script|style|textarea|title|xmp|noembed|noframes|iframe|noscript)$/;
  // жабатын тегі жазылмаса да дұрыс элементтер
  const MAY = /^(html|head|body|p|li|dt|dd|option|optgroup|thead|tbody|tfoot|tr|td|th|colgroup|caption|rt|rp)$/;
  const FORMAT = /^(a|b|big|code|em|font|i|nobr|s|small|strike|strong|tt|u)$/;
  const HOME = { tr: "table", td: "tr", th: "tr", thead: "table", tbody: "table", tfoot: "table", caption: "table", col: "table", colgroup: "table" };

  window.AO17WXPageHtml = function (K, scan) {
    const MARK = "data-wxs", NOTE = "wx~";

    function read(html, base = 0) {
      const all = scan(html), tags = {}, notes = [], skip = [];
      let gate = -1;
      // ---------- белгілер қойылған көшірме ----------
      const toks = [];
      all.forEach((t, i) => {
        if (t.n[0] === "!" || t.s < gate) return;
        if (!t.close && (t.n === "noscript" || t.n === "iframe")) { const c = html.toLowerCase().indexOf("</" + t.n, t.e); gate = c < 0 ? html.length : c; skip.push([t.e, gate]); }
        toks.push({ ...t, i: i + base });
      });
      let out = "", at = 0, m = 0;
      const pts = [];   // белгі -> { s: орны, tok: келесі тег (не null) }
      const put = (pos, tok) => { out += `<!--${NOTE}${m}-->`; pts[m++] = { s: pos, tok }; };
      const copy = (to) => { for (const [a, b] of skip) if (at < b && to > a) { out += html.slice(at, Math.max(at, a)) + " ".repeat(Math.max(0, Math.min(b, to) - Math.max(at, a))); at = Math.min(b, to); } out += html.slice(at, to); at = Math.max(at, to); };
      toks.forEach((t) => {
        const raw = t.close && RAW.test(t.n);
        copy(t.s);
        if (!raw) put(t.s, t);
        if (!t.close) { const p = t.s + 1 + t.n.length; copy(p); out += ` ${MARK}="${t.i}"`; }
        copy(t.e);
        if (t.close) put(t.e, null);
      });
      copy(html.length);
      put(html.length, null);
      const doc = new DOMParser().parseFromString(out, "text/html");

      // ---------- белгілердің ағаштағы орны ----------
      const els = new Map(), copies = new Map(), order = [], where = [], host = new Map();
      const walk = (n) => {
        for (const c of n.childNodes) {
          if (c.nodeType === 8 && c.data.startsWith(NOTE)) where[+c.data.slice(NOTE.length)] = c.parentNode; else if (c.nodeType === 1) {
            const k = c.getAttribute(MARK);
            if (k === null) order.push([null, c]); else if (els.has(+k)) { copies.set(+k, (copies.get(+k) || 0) + 1); order.push([null, c]); } else { els.set(+k, c); order.push([+k, c]); }
            if (c.localName === "template" && c.content) host.set(c.content, c);
            walk(host.has(c.content) ? c.content : c);
          }
        }
      };
      walk(doc);
      const inside = new Map();   // элемент -> ішіндегі ең соңғы белгі
      where.forEach((p, k) => { for (let e = p; e; e = e.parentNode || host.get(e)) inside.set(e, Math.max(inside.get(e) ?? -1, k)); });
      const line = (o) => { let n = 1; for (let k = html.indexOf("\n"); k >= 0 && k < o; k = html.indexOf("\n", k + 1)) n++; return n; };
      const note = (k, t, s, e, i, sub) => notes.push({ k, t, s, e, i, l: line(s), sub });

      // ---------- әр элементтің соңы ----------
      const byTok = new Map(toks.map((t) => [t.i, t]));
      const foreign = (el) => el.namespaceURI !== "http://www.w3.org/1999/xhtml";
      for (const t of toks) {
        if (t.close) continue;
        const el = els.get(t.i), r = tags[t.i] = { s: t.s, e: t.e, to: t.e, a: t.e, n: t.n, by: "void" };
        if (!el) { r.by = "lost"; continue; }
        if (!foreign(el) && VOID.test(t.n)) continue;
        if (RAW.test(t.n) && !foreign(el)) { const c = toks.find((x) => x.close && x.n === t.n && x.s >= t.e); r.a = c ? c.s : html.length; r.to = c ? c.e : html.length; r.by = c ? "self" : "eof"; continue; }
        if (foreign(el) && /\/>$/.test(html.slice(t.s, t.e))) continue;
        const last = inside.get(el);
        if (last === undefined) continue;
        if (last === pts.length - 1) { r.to = r.a = html.length; r.by = "eof"; continue; }
        const c = pts[last].tok || (pts[last + 1] || {}).tok;
        if (c && c.close && c.n === t.n && !(pts[last].tok === null)) { r.a = c.s; r.to = c.e; r.by = "self"; c.used = true; } else if (c) { r.a = r.to = c.s; r.by = c.close ? "close" : "open"; r.who = c; } else { r.a = r.to = pts[last].s; r.by = "close"; }
      }

      // ---------- түзетулер туралы есеп ----------
      const tag = (n) => `<${n}>`, end = (n) => `</${n}>`;
      const usedBy = (c) => { const k = pts.findIndex((p) => p.tok === c); return k < 0 ? null : [where[k], where[k + 1]]; };
      const strays = [], drop = (n, from) => { const k = strays.findIndex((c) => c.n === n && c.s >= from); if (k >= 0) strays.splice(k, 1); return k >= 0; };
      /** Кейін жазылған жабатын тег браузер қайта ашқан көшірмені жауып тұр ма. */
      const later = (t, from) => toks.some((c) => { if (!c.close || c.n !== t.n || c.s <= from) return false; const p = usedBy(c); for (let e = p && p[0]; e && e.getAttribute; e = e.parentNode) if (e.getAttribute(MARK) === String(t.i)) return true; return false; });
      for (const c of toks) {
        if (!c.close || c.used || /^(html|body|head)$/.test(c.n) || RAW.test(c.n) || VOID.test(c.n) && c.n !== "br") continue;
        const p = usedBy(c);
        if (p && p[0] === p[1]) strays.push(c);
      }
      for (const t of toks) {
        if (t.close) continue;
        const r = tags[t.i], el = els.get(t.i), n = t.n;
        const twice = t.attrs.filter((a, k) => t.attrs.findIndex((b) => b.n === a.n) < k);
        if (twice.length) note("twice", `${tag(n)} ішінде ${twice[0].n} екі рет жазылған. Браузер біріншісін алды да, екіншісін елемеді.`, twice[0].s, twice[0].e, t.i);
        const eaten = t.attrs.find((a) => /[<>]/.test(a.v) && /\n/.test(a.v) && !/^(srcdoc|style|onclick|d|content)$/.test(a.n));
        if (eaten) strays.splice(0, strays.length, ...strays.filter((c) => c.s < eaten.s));
        if (eaten) note("quote", `${eaten.n} мәнінің тырнақшасы жабылмаған сияқты: браузер келесі тегтерді де осы мәннің ішіне алып кетті.`, eaten.s, Math.min(eaten.e, eaten.s + 60), t.i);
        if (r.by === "lost") {
          if (n === "form") note("lost", "Форманың ішінде форма бола алмайды: браузер ішкі <form> тегін елемеді.", t.s, t.e, null); else if (HOME[n]) note("lost", `${tag(n)} тек ${tag(HOME[n])} ішінде жұмыс істейді. Мұнда браузер тегті алып тастап, мәтінін ғана қалдырды.`, t.s, t.e, null); else if (/^(html|head|body)$/.test(n)) note("lost", `${tag(n)} бетте біреу-ақ болады. Браузер екіншісін жеке элемент қылмады.`, t.s, t.e, null); else note("lost", `Браузер ${tag(n)} тегін бұл жерде қабылдамады.`, t.s, t.e, null);
          drop(n, t.s);   // оның жабатын тегі де артық болып қалады: бір қате туралы екі рет айтпаймыз
          continue;
        }
        if (typeof HTMLUnknownElement !== "undefined" && el instanceof HTMLUnknownElement) note("unknown", `Браузер ${tag(n)} деген тегті білмейді. Ол мазмұнын көрсетеді, бірақ ешқандай ерекше мән бермейді.`, t.s, t.e, t.i);
        if (eaten) continue;
        if (!foreign(el) && !VOID.test(n) && /\/>$/.test(html.slice(t.s, t.e)) && r.by !== "self") note("slash", `${tag(n + "/")} HTML-де жабылған тег емес: қиғаш сызық еленбейді, элемент ашық қалды.`, t.s, t.e, t.i);
        else if (RAW.test(n) && r.by === "eof") note("open", `${tag(n)} жабылмаған. Одан кейінгі мәтіннің бәрі соның ішінде қалды.`, t.s, t.e, t.i);
        else if (r.by === "open" && n === "a" && r.who.n === "a") { drop(n, r.to); note("nest", "Сілтеменің ішінде сілтеме бола алмайды. Браузер біріншісін екіншісінің алдында жапты.", t.s, t.e, t.i, r.who.i); }
        else if (r.by === "open" && n === "p") { const k = strays.findIndex((c) => c.n === "p" && c.s > r.to); if (k >= 0 && r.who.n !== "p") { strays.splice(k, 1); note("block", `${tag(r.who.n)} абзацтың ішінде тұра алмайды. Браузер <p> элементін ${tag(r.who.n)} алдында жапты, ал артық </p> бос абзацқа айналды.`, t.s, t.e, t.i, r.who.i); } } else if (r.by === "open" && !MAY.test(n)) { drop(n, r.to); note("nest", `${tag(n)} жабылмай тұрып ${tag(r.who.n)} ашылды. Браузер ${n === r.who.n ? "біріншісін" : tag(n) + " элементін"} сол жерде жапты.`, t.s, t.e, t.i, r.who.i); }
        else if (r.by === "eof" && !MAY.test(n)) note("open", `${tag(n)} жабылмаған: ${end(n)} жоқ. Браузер одан кейінгінің бәрін соның ішіне салды.`, t.s, t.e, t.i);
        else if (r.by === "close" && !MAY.test(n)) {
          const c = r.who, again = copies.get(t.i) || 0, more = again ? `, сосын оны ${again > 1 ? again + " рет " : ""}қайта ашты` : "";
          if (!c) note("open", `${tag(n)} жабылмаған: ${end(n)} жоқ.`, t.s, t.e, t.i);
          else if (/^h[1-6]$/.test(n) && /^h[1-6]$/.test(c.n)) note("mix", `${tag(n)} ашылып, ${end(c.n)} болып жабылған. Браузер мұны кешіріп, тақырыпты сол жерде жапты.`, t.s, t.e, t.i);
          else if (later(t, c.s) || drop(n, c.s)) note("cross", `Жабылу реті қате: ${tag(n)} соңғы болып ашылды, бірақ ${end(c.n)} бұрын келді. Браузер алдымен ${tag(n)} элементін жапты${more}.`, t.s, t.e, t.i);
          else note("open", `${tag(n)} жабылмаған: ${end(n)} жоқ. Браузер оны ${end(c.n)} алдында өзі жапты${FORMAT.test(n) ? more : ""}.`, t.s, t.e, t.i);
        }
      }
      for (const c of strays) note("stray", c.n === "p" ? "Артық </p>: ашылған абзац жоқ. Браузер осы жерге бос <p></p> қойды." : c.n === "br" ? "</br> деген тег жоқ. Браузер оны <br> деп түсінді." : `Артық ${end(c.n)}: сәйкес ашылған тег жоқ. Браузер оны елемеді.`, c.s, c.e, null);
      // кестенің ішіне сыймайтын нәрсе алдына шығып кетеді
      for (const t of toks) { if (t.close || t.n !== "table" || !els.has(t.i)) continue; const T = els.get(t.i), R = tags[t.i]; const out1 = toks.find((x) => !x.close && x.s > R.e && x.s < R.to && els.has(x.i) && !T.contains(els.get(x.i))); if (out1) note("foster", `${tag(out1.n)} кестенің ішінде, бірақ ұяшықтан тыс жазылған. Браузер оны кестенің алдына шығарып қойды.`, out1.s, out1.e, out1.i); }
      toks.forEach((t, j) => {   // ұяшықтан тыс жалаңаш мәтін
        const z = toks[j + 1];
        if (!z || (!t.close && RAW.test(t.n))) return;
        const text = html.slice(t.e, z.s).replace(/<!--[\s\S]*?-->/g, ""), k = pts.findIndex((p) => p.tok === z), at1 = k >= 0 && where[k];
        if (text.trim() && at1 && /^(table|tbody|thead|tfoot|tr)$/.test(at1.localName || "")) note("foster", "Кестенің ішінде, бірақ ұяшықтан тыс мәтін жазылған. Браузер оны кестенің алдына шығарып қойды.", t.e + (/^\s*/.exec(html.slice(t.e, z.s))[0].length), z.s, null);
      });
      notes.sort((a, b) => a.s - b.s);

      // ---------- браузердің өзі қосқан элементтер: JavaScript қосқандарынан ажырату үшін ----------
      const implied = [];
      const keys = (el, k0) => {
        const nth = {};
        for (const c of (el.localName === "template" && el.content ? el.content : el).children) {
          const k = c.getAttribute(MARK);
          if (k !== null) keys(c, k); else { const n = (nth[c.localName] = (nth[c.localName] ?? -1) + 1), key = `${c.localName}@${k0}:${n}`; implied.push(key); keys(c, key); }
        }
      };
      if (doc.documentElement.getAttribute(MARK) === null) implied.push("html@-:0");
      keys(doc.documentElement, doc.documentElement.getAttribute(MARK) ?? "html@-:0");
      return { tags, implied, notes };
    }

    /** Барлық файлды дайындайды: HTML файлдарындағы тегтерге нөмір қойылады, стильдердің орны жиналады. */
    function prepare(files) {
      const out = { files: [], tags: {}, notes: [], pages: [], css: [], mark: "data-wx-" + Math.random().toString(36).slice(2, 7) };
      let base = 0;
      for (const f of files) {
        if (/\.css$/i.test(f.n)) { out.css.push({ f: f.n, base: 0, text: f.s }); out.files.push(f); continue; }
        if (!/\.html?$/i.test(f.n)) { out.files.push(f); continue; }
        const tags = scan(f.s), r = read(f.s, base), m = K.mark(f.s, tags, out.mark, base);
        for (const [i, t] of Object.entries(r.tags)) out.tags[i] = { ...t, f: f.n };
        r.notes.forEach((x) => out.notes.push({ ...x, f: f.n }));
        const roots = {};   // <html>, <head>, <body>: құмсалғыш олардың тегін өзі жаза алады
        for (const [i, t] of Object.entries(r.tags)) if (/^(html|head|body)$/.test(t.n) && t.by !== "lost" && !(t.n in roots)) roots[t.n] = +i;
        out.pages.push({ f: f.n, from: base, to: base + tags.length, implied: r.implied, roots });
        for (const t of tags) if (t.n === "style" && !t.close) out.css.push({ f: f.n, base: t.cs, text: f.s.slice(t.cs, t.ce) });
        out.files.push({ ...f, s: m.html });
        base += tags.length;
      }
      return out;
    }
    return { read, prepare };
  };
})();
