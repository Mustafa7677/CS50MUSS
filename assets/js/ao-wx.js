/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
// «Рентген»: оқушы кодының ішін көрсететін модульдердің ортақ қабығы. Бұл файл шағын: модульдің өзі (ao-wx-<атауы>.js) ашылғанда ғана жүктеледі.
//   Модуль:   AO17WX.add("page", { title, can(p), mount(box, p) -> { update(p), destroy() }, presets: [{ id, t, about, files | sql, db }] })
//             p = { kind, files: [{ n, s, ro }], db, lab | null, week, set(файл, мәтін), open(файл, жол) }
//   Ортақ:    timeline (уақыт жолағы), code (бояулы код), split (бағаналар), say (қадамның сөйлемі), frame (құмсалғыш), libs (кітапханалар)
//   Сабақта:  AO17WebLab.hook арқылы құралдар қатарына «Рентген» батырмасы қосылады; <figure data-xray="code"> панельді бірден ашады
//   Ашық бет: webdev/rentgen.html -> AO17WX.free(қорап)
(function () {
  "use strict";
  if (window.AO17WX) return;
  const D = document, me = D.currentScript;
  const ROOT = me && me.src ? me.src.replace(/assets\/js\/ao-wx\.js.*$/, "") : "";

  // ---------- Модульдер: атауы, бір сөйлемі, белгісі. Файл жоқ болса, модуль көрсетілмейді ----------
  const INFO = {
    page: { t: "Бет", about: "Код, ағаш және бет - бір нәрсенің үш көрінісі. Элементті басып, өлшемін, стилін, орнын көр.", kind: "web" },
    code: { t: "Код", about: "JavaScript уақытын алға да, артқа да жүргіз: әр қадамда айнымалы, жад және кезек.", kind: "js" },
    type: { t: "Тип", about: "Кез келген атауды басып, TypeScript оны осы жерде қандай тип деп тұрғанын біл.", kind: "ts" },
    component: { t: "Компонент", about: "React компоненттерінің қайсысы қайта салынды және неге: себебі мен реті.", kind: "react" },
    query: { t: "Сұрау", about: "SELECT-ті дерекқор қалай орындайды: жолдар біріктіріледі, сүзіледі, топталады.", kind: "sql" },
  };
  const ORDER = Object.keys(INFO);
  const ICON = {
    page: '<rect x="4" y="6" width="24" height="20" rx="3"/><path d="M4 12h24M9 17h7M9 21h4"/><rect x="19" y="16" width="5" height="6" rx="1"/>',
    code: '<circle cx="16" cy="17" r="10"/><path d="M16 11v6l4 3M13 3h6M16 3v4"/>',
    type: '<path d="M5 9V6h14v3M12 6v18M9 24h6"/><path d="M20 16h7M20 21h7M23.5 13v11" opacity=".55"/>',
    component: '<rect x="11" y="4" width="10" height="7" rx="2"/><rect x="4" y="20" width="10" height="7" rx="2"/><rect x="18" y="20" width="10" height="7" rx="2"/><path d="M16 11v5M9 20v-4h14v4"/>',
    query: '<ellipse cx="16" cy="8" rx="10" ry="4"/><path d="M6 8v8c0 2.2 4.5 4 10 4s10-1.8 10-4V8M6 16v8c0 2.2 4.5 4 10 4s10-1.8 10-4v-8"/>',
    ray: '<path d="M7 5H4v3M25 5h3v3M7 27H4v-3M25 27h3v-3M2 16h28"/><rect x="10" y="9" width="12" height="14" rx="2"/>',
    first: '<path d="M9 8v16M23 8l-10 8 10 8z"/>', prev: '<path d="M21 8l-10 8 10 8z"/>', play: '<path d="M11 7l13 9-13 9z"/>', pause: '<path d="M11 8v16M21 8v16"/>', next: '<path d="M11 8l10 8-10 8z"/>', last: '<path d="M23 8v16M9 8l10 8-10 8z"/>',
    full: '<path d="M6 12V6h6M20 6h6v6M26 20v6h-6M12 26H6v-6"/>', less: '<path d="M12 6v6H6M20 6v6h6M26 20h-6v6M6 20h6v6"/>', close: '<path d="M8 8l16 16M24 8L8 24"/>', edit: '<path d="M6 26l1.5-6L21 6.5 25.5 11 12 24.5zM18 9.5l4.5 4.5"/>',
  };
  const icon = (n) => `<svg class="wx-i" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n] || ""}</svg>`;

  // ---------- Ұсақ көмекшілер ----------
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  /** h("button.wx-btn", { onclick, title }, "мәтін", түйін…): қысқа элемент жасаушы. html атрибуты ішін HTML ретінде салады. */
  function h(sel, attrs, ...kids) {
    const [tag, ...cls] = sel.split("."), el = D.createElement(tag || "div");
    if (cls.length) el.className = cls.join(" ");
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === null || v === undefined || (v === false && !k.startsWith("aria-"))) continue;
      if (k === "html") el.innerHTML = v; else if (/^on/.test(k)) el.addEventListener(k.slice(2), v); else if (k === "style" && typeof v === "object") for (const [a, b] of Object.entries(v)) el.style.setProperty(a, b); else el.setAttribute(k, v === true && !k.startsWith("aria-") ? "" : v);
    }
    for (const c of kids.flat()) if (c !== null && c !== undefined && c !== false) el.append(c);
    return el;
  }
  let seq = 0;
  const uid = (p) => (p || "wx") + "-" + ++seq;
  const calm = () => (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) || D.documentElement.classList.contains("reduce-motion");
  const ext = (f) => (/\.([a-z]+)$/i.exec(f) || ["", ""])[1].toLowerCase();
  const later = (fn, ms) => { let t = 0; const f = (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; f.stop = () => clearTimeout(t); return f; };

  // ---------- Файл жүктеу ----------
  const got = {};
  const once = (k, fn) => got[k] || (got[k] = fn().catch((e) => { delete got[k]; throw e; }));
  const script = (rel) => once(rel, () => (window.CS50KZ && CS50KZ.loadScript ? CS50KZ.loadScript(rel) : new Promise((ok, no) => { const s = h("script", { src: ROOT + rel }); s.onload = ok; s.onerror = () => { s.remove(); no(new Error("жүктелмеді: " + rel)); }; D.head.append(s); })));
  const style = (rel) => once("css:" + rel, () => new Promise((ok) => { if (D.querySelector(`link[href$="${rel}"]`)) return ok(); const l = h("link", { rel: "stylesheet", href: ROOT + rel }); l.onload = l.onerror = () => ok(); D.head.append(l); }));
  const V = "assets/vendor/", LIB = {
    lezer: [V + "codemirror/lezer.js", () => window.AO17LZ], editor: [V + "codemirror/codemirror.js", () => window.AO17CM, "lezer"], sucrase: [V + "sucrase/sucrase.js", () => window.AO17SU],
    react: [V + "react/react.js", () => window.AO17_REACT_SRC], build: ["assets/js/ao-weblab-build.js", () => window.AO17WebLabBuild], box: ["assets/js/ao-weblab-frame.js", () => window.AO17WebLabFrame],
  };
  /** await AO17WX.libs("lezer", "sucrase"): керек кітапханалар бір-ақ рет жүктеледі. */
  async function libs(...names) {
    for (const n of names) { const L = LIB[n]; if (!L) throw new Error("белгісіз кітапхана: " + n); if (L[1]()) continue; if (L[2]) await libs(L[2]); if (!L[1]()) await script(L[0]); }
  }

  // ---------- Модульдерді тіркеу және жүктеу ----------
  const mods = {}, want = {};
  function add(name, def) {
    mods[name] = Object.assign({ name, title: (INFO[name] || {}).t || name, can: () => true, presets: [] }, def);
    if (want[name]) want[name].ok(mods[name]);
    return mods[name];
  }
  /** Модульдің коды мен стилі. Файл жоқ не бұзылған болса, қате қайтады. */
  function load(name) {
    if (mods[name]) return Promise.resolve(mods[name]);
    if (!want[name]) {
      const w = want[name] = {};
      w.p = new Promise((ok, no) => { w.ok = ok; w.no = no; });
      Promise.all([style(`assets/css/ao-wx-${name}.css`), script(`assets/js/ao-wx-${name}.js`)]).then(() => { if (!mods[name]) throw new Error(`ao-wx-${name}.js: AO17WX.add шақырылмаған`); }).catch((e) => { delete want[name]; w.no(e); });
    }
    return want[name].p;
  }
  const there = {};
  /** Файл сайтта бар ма. Байланыс жоқ болса «бар» деп есептейміз: ашқанда кэштен келуі мүмкін. */
  const exists = (name) => (mods[name] ? Promise.resolve(true) : there[name] || (there[name] = fetch(ROOT + `assets/js/ao-wx-${name}.js`, { method: "HEAD" }).then((r) => r.status !== 404, () => true)));

  // ---------- Қай модуль сай келеді ----------
  const hasJs = (p) => p.files.some((f) => (/^(js|mjs|jsx|ts|tsx)$/.test(ext(f.n)) && (f.s || "").trim()) || (ext(f.n) === "html" && /<script\b[^>]*>\s*[^\s<]/i.test(f.s || "")));
  function fits(p) {
    const k = p.kind, has = (re) => p.files.some((f) => re.test(ext(f.n)));
    const out = k === "sql" ? ["query"] : k === "react" ? ["component", ...(has(/^tsx?$/) ? ["type"] : [])] : k === "ts" ? ["type", "code"] : k === "js" ? ["code", ...(has(/^html$/) ? ["page"] : [])] : [...(has(/^html$/) ? ["page"] : []), ...(hasJs(p) ? ["code"] : []), ...(has(/^tsx?$/) ? ["type"] : [])];
    return out.filter((n) => !mods[n] || mods[n].can(p));
  }

  // ---------- Уақыт жолағы ----------
  /** timeline(box, { n, at, on(i, by), label(i), ms, wait(i), marks: [{ i, t, cls }], keys: Element }) -> { el, at, n, go, set, play, stop, playing, destroy } */
  function timeline(box, o) {
    let n = Math.max(1, o.n || 1), at = Math.min(Math.max(0, o.at || 0), n - 1), timer = 0, frame = 0, speed = 1, marks = o.marks || [];
    const name = (i) => (o.label ? String(o.label(i) ?? "") : "");
    const btn = (k, t, fn) => h("button.wx-tb", { type: "button", "aria-label": t, title: t, html: icon(k), onclick: fn });
    const first = btn("first", "Басына", () => user(0)), prev = btn("prev", "Бір қадам артқа", () => user(at - 1)), play = btn("play", "Ойнату", () => (timer ? stop() : start())), next = btn("next", "Бір қадам алға", () => user(at + 1)), last = btn("last", "Соңына", () => user(n - 1));
    play.classList.add("wx-play");
    const range = h("input.wx-range", { type: "range", min: 0, max: n - 1, value: at, "aria-label": "Қадам" }), ticks = h("div.wx-ticks", { "aria-hidden": "true" });
    const pos = h("span.wx-pos"), rate = h("button.wx-rate", { type: "button", title: "Ойнату жылдамдығы", onclick: () => { speed = { 1: 2, 2: 4, 4: 0.5, 0.5: 1 }[speed]; paintRate(); } });
    const el = h("div.wx-time", { role: "group", "aria-label": "Уақыт жолағы" }, h("div.wx-tbs", null, first, prev, play, next, last), h("div.wx-track", null, range, ticks), pos, rate);
    const paintRate = () => { const s = String(speed).replace(".", ","); rate.textContent = "×" + s; rate.setAttribute("aria-label", `Ойнату жылдамдығы ${s}`); };
    function paint() {
      range.max = n - 1;
      if (+range.value !== at) range.value = at;
      range.setAttribute("aria-valuetext", `${at + 1}-қадам, барлығы ${n}. ${name(at)}`);
      range.style.setProperty("--p", n > 1 ? (at / (n - 1)) * 100 + "%" : "0%");
      pos.textContent = `${at + 1} / ${n}`;
      first.disabled = prev.disabled = at === 0;
      next.disabled = last.disabled = at === n - 1;
    }
    const paintMarks = () => ticks.replaceChildren(...marks.slice(0, 400).map((m) => h("i" + (m.cls ? "." + m.cls : ""), { style: { left: (n > 1 ? (m.i / (n - 1)) * 100 : 0) + "%" }, title: m.t })));
    const tell = (by) => { if (o.on) o.on(at, by); };
    function go(i, by = "set") {
      i = Math.min(Math.max(0, i), n - 1);
      if (i === at) return;
      at = i;
      paint();
      if (by === "drag") { if (!frame) frame = requestAnimationFrame(() => { frame = 0; tell("user"); }); } else tell(by);   // жылдам сырғытқанда бір кадрға бір рет
    }
    const user = (i) => { stop(); go(i, "user"); };
    const btnPlay = () => { play.innerHTML = icon(timer ? "pause" : "play"); const t = timer ? "Тоқтату" : "Ойнату"; play.setAttribute("aria-label", t); play.title = t; };
    function step() { timer = 0; if (!el.isConnected || at >= n - 1) { btnPlay(); return; } go(at + 1, "play"); plan(); }
    const plan = () => { if (at >= n - 1) { timer = 0; btnPlay(); return; } timer = setTimeout(step, (o.wait ? o.wait(at) : o.ms || 700) / speed); };
    function start() { if (n < 2) return; if (at >= n - 1) go(0, "play"); plan(); btnPlay(); }
    function stop() { if (timer) { clearTimeout(timer); timer = 0; btnPlay(); } }
    range.addEventListener("input", () => { stop(); go(+range.value, "drag"); });
    const field = (t) => t.closest && t.closest("input:not([type=range]),textarea,select,[contenteditable],.cm-editor");
    const onKey = (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || field(e.target)) return;
      const k = e.key, busy = e.target.closest && e.target.closest("[role=tab],[role=tree],[role=treeitem],[role=slider],[role=radio],[data-wx-keys]");
      if (busy && !el.contains(e.target)) return;
      if (k === "ArrowLeft") user(at - 1); else if (k === "ArrowRight") user(at + 1); else if (k === "Home") user(0); else if (k === "End") user(n - 1); else if (k === " " && !(e.target.closest && e.target.closest("button,a,summary"))) { if (timer) stop(); else start(); } else return;
      e.preventDefault();
    };
    const keyOn = o.keys || el;
    keyOn.addEventListener("keydown", onKey);
    paintRate(); paint(); paintMarks();
    box.append(el);
    return {
      el, get at() { return at; }, get n() { return n; }, get playing() { return !!timer; }, go: (i) => { stop(); go(i, "set"); }, play: start, stop,
      set(x) { stop(); if (x.n !== undefined) n = Math.max(1, x.n); if (x.marks) marks = x.marks; if (x.label) o.label = x.label; at = Math.min(Math.max(0, x.at === undefined ? at : x.at), n - 1); paint(); paintMarks(); },
      destroy() { stop(); cancelAnimationFrame(frame); keyOn.removeEventListener("keydown", onKey); el.remove(); },
    };
  }

  // ---------- Бояу: Lezer ағашынан бөліктер [басы, соңы, класы] ----------
  const parsers = {};
  function parser(lang) {
    if (parsers[lang]) return parsers[lang];
    const L = window.AO17LZ, js = (d) => L.js.parser.configure(d ? { dialect: d } : {});
    return parsers[lang] = lang === "html" || lang === "svg" ? L.html.parser.configure({ wrap: L.html.configureNesting([{ tag: "script", parser: js() }, { tag: "style", parser: L.css.parser }]) }) : lang === "css" ? L.css.parser : lang === "ts" ? js("ts") : lang === "tsx" ? js("ts jsx") : js("jsx");
  }
  const SQLKW = /^(select|from|where|join|left|right|full|inner|outer|cross|natural|on|using|group|by|having|order|asc|desc|limit|offset|union|all|intersect|except|with|recursive|as|distinct|and|or|not|in|is|null|like|glob|between|exists|case|when|then|else|end|insert|into|values|update|set|delete|create|table|index|view|drop|alter|primary|foreign|key|references|unique|check|default|begin|commit|rollback|transaction|over|partition|rows|range|unbounded|preceding|following|current|row|window|filter|explain|query|plan|if|collate|cast)$/i;
  function sqlTokens(code) {
    const out = [], re = /--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|'(?:[^']|'')*'?|"(?:[^"]|"")*"?|\b\d+(?:\.\d+)?\b|[\p{L}_][\p{L}\p{N}_$]*|[<>=!|+\-*/%]+/gu;
    for (let m; (m = re.exec(code));) { const s = m[0], c = /^(--|\/\*)/.test(s) ? "tok-comment" : s[0] === "'" ? "tok-string" : /^\d/.test(s) ? "tok-number" : SQLKW.test(s) ? "tok-keyword" : /^[\p{L}_"]/u.test(s) ? (code[re.lastIndex] === "(" ? "tok-propertyName" : "tok-variableName") : "tok-operator"; out.push([m.index, re.lastIndex, c]); }
    return out;
  }
  function tokens(code, lang) {
    if (lang === "sql") return sqlTokens(code);
    if (!window.AO17LZ || !/^(html|svg|css|js|mjs|jsx|ts|tsx|json)$/.test(lang)) return [];
    const out = [], H = window.AO17LZ.highlight;
    H.highlightTree(parser(lang).parse(code), H.classHighlighter, (a, b, c) => { out.push([a, b, c]); });
    return out;
  }
  const paintText = (code, toks) => { let s = "", i = 0; for (const [a, b, c] of toks) { if (a > i) s += esc(code.slice(i, a)); s += `<span class="${c}">${esc(code.slice(a, b))}</span>`; i = b; } return s + esc(code.slice(i)); };
  /** Бояулы HTML мәтін (lezer жүктелмесе, жай мәтін). */
  const highlight = (code, lang) => paintText(code, tokens(code, lang || "js"));

  // ---------- Код көрінісі ----------
  /** code(box, [{ n, s }], { gutter(файл, жол), pick({ file, line, offset }), hover(дәл сондай | null), label }) -> { el, line, range, clear, show, set, offset } */
  function code(box, files, o = {}) {
    const el = h("div.wx-code"), tabs = h("div.wx-tabs", { role: "tablist", "aria-label": "Файлдар" }), body = h("div.wx-src", { tabindex: 0, role: "region" });
    const S = {};
    let cur = "", id = uid("wxs");
    body.id = id;
    el.append(tabs, body);
    box.append(el);
    const starts = (s) => { const a = [0]; for (let i = s.indexOf("\n"); i >= 0; i = s.indexOf("\n", i + 1)) a.push(i + 1); return a; };
    const lineOf = (f, off) => { const a = S[f].at; let lo = 0, hi = a.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (a[m] <= off) lo = m; else hi = m - 1; } return lo + 1; };
    /** Бір жолдың HTML-і: бояу бөліктері мен белгілердің шектері бойынша бөлінеді. */
    function lineHtml(F, n) {
      const a = F.at[n - 1], b = n < F.at.length ? F.at[n] - 1 : F.s.length, text = F.s.slice(a, b);
      const cuts = new Set([a, b]), T = F.tl[n] || [], M = F.marks.filter((m) => m.from < b && m.to > a || (m.from === m.to && m.from >= a && m.from <= b));
      T.forEach(([x, y]) => { cuts.add(Math.max(a, x)); cuts.add(Math.min(b, y)); });
      M.forEach((m) => { cuts.add(Math.max(a, m.from)); cuts.add(Math.min(b, m.to)); });
      const c = [...cuts].sort((x, y) => x - y);
      let out = "", t = 0;
      if (!M.length) return paintText(text, T.map(([x, y, k]) => [Math.max(a, x) - a, Math.min(b, y) - a, k])) || "\u200b";
      for (let i = 0; i < c.length - 1; i++) {
        const x = c[i], y = c[i + 1];
        while (t < T.length && T[t][1] <= x) t++;
        const k = t < T.length && T[t][0] <= x ? T[t][2] : "", ms = M.filter((m) => m.from <= x && m.to >= y);
        let s = esc(F.s.slice(x, y));
        if (k) s = `<span class="${k}">${s}</span>`;
        for (const m of ms) s = `<mark class="wx-m ${m.cls}${m.from === x ? " a" : ""}${m.to === y ? " b" : ""}">${s}</mark>`;
        out += s;
      }
      return out || "\u200b";
    }
    function prep(F) {
      F.at = starts(F.s);
      F.tl = {};
      for (const t of tokens(F.s, ext(F.n) || o.lang || "js")) for (let l = lineOf(F.n, t[0]), e = lineOf(F.n, Math.max(t[0], t[1] - 1)); l <= e; l++) (F.tl[l] = F.tl[l] || []).push(t);
    }
    const row = (F, n) => { const g = o.gutter ? o.gutter(F.n, n) : null, r = h("div.wx-ln", { "data-l": n }); const no = h("span.wx-no", { "aria-hidden": "true" }, String(n)); r.append(no); if (o.gutter) { const c = h("span.wx-gut"); if (g instanceof Node) c.append(g); else if (g) c.innerHTML = g; r.append(c); } r.append(h("code", { html: lineHtml(F, n) })); for (const [cls, l] of Object.entries(F.lines)) if (l.has(n)) r.classList.add(cls); return r; };
    function draw() {
      const F = S[cur];
      body.setAttribute("aria-label", (o.label || "Код") + ": " + cur);
      if (!F) return body.replaceChildren();
      if (!F.at) prep(F);
      body.style.setProperty("--wx-d", String(F.at.length).length + "ch");
      body.replaceChildren(...F.at.map((_, i) => row(F, i + 1)));
    }
    const repaint = (F, a, b) => { if (F.n !== cur || !F.at) return; for (let n = lineOf(F.n, a), e = lineOf(F.n, Math.max(a, b)); n <= e; n++) { const r = body.children[n - 1]; if (r) r.lastChild.innerHTML = lineHtml(F, n); } };
    function show(name) { if (!S[name] || cur === name) return; cur = name; [...tabs.children].forEach((t) => { const on = t.dataset.f === name; t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; }); draw(); }
    function reveal(n) {   // тек өз қорабын жылжытады, бетті емес
      const r = body.children[n - 1];
      if (!r || !body.clientHeight) return;
      const top = r.offsetTop - body.offsetTop, h1 = r.offsetHeight;
      if (top < body.scrollTop + h1 || top + h1 * 2 > body.scrollTop + body.clientHeight) body.scrollTo({ top: Math.max(0, top - body.clientHeight / 2), behavior: calm() ? "auto" : "smooth" });
    }
    function set(list) {
      const keep = cur;
      for (const k of Object.keys(S)) delete S[k];
      list.forEach((f) => { S[f.n] = { n: f.n, s: String(f.s ?? f.c ?? "").replace(/\r\n?/g, "\n"), marks: [], lines: {}, at: null }; });
      tabs.replaceChildren(...list.map((f) => h("button.wx-tab", { type: "button", role: "tab", "data-f": f.n, "aria-controls": id, "aria-selected": "false", tabindex: -1, onclick: () => show(f.n) }, f.n)));
      tabs.hidden = list.length < 2;
      cur = "";
      show(S[keep] ? keep : (list[0] || {}).n);
      if (!list.length) draw();
    }
    const arrows = (e) => { const i = [...tabs.children].indexOf(e.target), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (i < 0 || !d) return; e.preventDefault(); e.stopPropagation(); const t = tabs.children[(i + d + tabs.children.length) % tabs.children.length]; t.click(); t.focus(); };
    tabs.addEventListener("keydown", arrows);
    /** Нүктедегі таңбаның файлдағы орны. */
    function offset(x, y, target) {
      const r = target && target.closest && target.closest(".wx-ln");
      if (!r || !body.contains(r)) return null;
      const F = S[cur], n = +r.dataset.l, box = r.lastChild;
      let node = null, off = 0;
      if (D.caretPositionFromPoint) { const p = D.caretPositionFromPoint(x, y); if (p) { node = p.offsetNode; off = p.offset; } } else if (D.caretRangeFromPoint) { const p = D.caretRangeFromPoint(x, y); if (p) { node = p.startContainer; off = p.startOffset; } }
      let k = 0;
      if (node && box.contains(node)) { const g = D.createRange(); g.selectNodeContents(box); g.setEnd(node, off); k = g.toString().replace(/\u200b/g, "").length; } else if (!target.closest("code")) k = 0; else k = Infinity;
      const a = F.at[n - 1], b = n < F.at.length ? F.at[n] - 1 : F.s.length;
      return { file: cur, line: n, offset: Math.min(b, a + k), text: F.s.slice(a, b) };
    }
    if (o.pick) body.addEventListener("click", (e) => { if (String(getSelection()) && !getSelection().isCollapsed) return; const p = offset(e.clientX, e.clientY, e.target); if (p) o.pick(p, e); });
    if (o.hover) { let f = 0; body.addEventListener("pointermove", (e) => { if (e.pointerType === "touch" || f) return; f = requestAnimationFrame(() => { f = 0; o.hover(offset(e.clientX, e.clientY, e.target)); }); }); body.addEventListener("pointerleave", (e) => { if (e.pointerType !== "touch") { cancelAnimationFrame(f); f = 0; o.hover(null); } }); }
    set(files);
    if (!window.AO17LZ && files.some((f) => ext(f.n) !== "sql")) libs("lezer").then(() => { if (el.isConnected || box.isConnected) { for (const F of Object.values(S)) F.at = null; draw(); } }, () => {});
    return {
      el, body, get file() { return cur; }, show, set, offset, lineOf: (f, off) => { if (S[f] && !S[f].at) prep(S[f]); return S[f] ? lineOf(f, off) : 0; },
      /** Жолды белгілейді және көрсетеді. Бір класс - бір белгі: жаңасы ескісін ауыстырады. n = null болса, белгі алынады. */
      line(file, n, cls = "on", scroll = true) {
        for (const F of Object.values(S)) { delete F.lines[cls]; }
        [...body.children].forEach((r) => r.classList.remove(cls));
        if (n === null || n === undefined || !S[file]) return;
        const list = [].concat(n);
        S[file].lines[cls] = new Set(list);
        if (scroll) show(file);
        if (file !== cur) return;
        list.forEach((k) => { const r = body.children[k - 1]; if (r) r.classList.add(cls); });
        if (scroll && list.length) reveal(list[0]);
      },
      /** Мәтін бөлігін белгілейді (бірнешеуі бола алады). */
      range(file, from, to, cls = "on", scroll = false) { const F = S[file]; if (!F) return; if (!F.at) prep(F); F.marks.push({ from, to, cls }); if (scroll) { show(file); reveal(lineOf(file, from)); } repaint(F, from, to); },
      clear(cls) { for (const F of Object.values(S)) { if (cls) { delete F.lines[cls]; } else F.lines = {}; const old = F.marks; F.marks = cls ? old.filter((m) => m.cls !== cls) : []; if (F.n === cur) old.filter((m) => !cls || m.cls === cls).forEach((m) => repaint(F, m.from, m.to)); } [...body.children].forEach((r) => { if (cls) r.classList.remove(cls); else r.className = "wx-ln"; }); },
      gutter() { if (o.gutter) draw(); },
      destroy() { el.remove(); },
    };
  }

  // ---------- Бағаналар: кең жерде қатар, тар жерде қойындылар ----------
  /** split(box, [{ id, t, w }], { min }) -> { el, col: { id: Element }, show(id), narrow, on(fn), destroy } */
  function split(box, cols, o = {}) {
    const el = h("div.wx-split"), bar = h("div.wx-tabs.wx-stabs", { role: "tablist" }), row = h("div.wx-cols"), col = {}, pane = {}, tab = {}, subs = [];
    let cur = o.first || cols[0].id, narrow = null;
    cols.forEach((c) => {
      const pid = uid("wxc"), tid = uid("wxt");
      tab[c.id] = h("button.wx-tab", { type: "button", role: "tab", id: tid, "aria-controls": pid, onclick: () => show(c.id) }, c.t);
      col[c.id] = h("div.wx-colb");
      pane[c.id] = h("section.wx-col", { id: pid, "data-c": c.id, style: { "--w": String(c.w || 1) } }, h("h3.wx-colh", null, c.t), col[c.id]);
    });
    bar.append(...Object.values(tab));
    row.append(...Object.values(pane));
    el.append(bar, row);
    box.append(el);
    function paint() {
      el.classList.toggle("is-narrow", !!narrow);
      bar.hidden = !narrow;
      for (const c of cols) {
        const on = c.id === cur;
        tab[c.id].setAttribute("aria-selected", on);
        tab[c.id].tabIndex = on ? 0 : -1;
        pane[c.id].hidden = narrow && !on;
        if (narrow) { pane[c.id].setAttribute("role", "tabpanel"); pane[c.id].setAttribute("aria-labelledby", tab[c.id].id); } else { pane[c.id].removeAttribute("role"); pane[c.id].setAttribute("aria-label", c.t); pane[c.id].removeAttribute("aria-labelledby"); }
      }
    }
    function show(id, quiet) { if (!pane[id] || id === cur) return; cur = id; paint(); if (!quiet) subs.forEach((f) => f({ narrow, cur })); }
    bar.addEventListener("keydown", (e) => { const ids = cols.map((c) => c.id), i = ids.indexOf(cur), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); show(ids[(i + d + ids.length) % ids.length]); tab[cur].focus(); });
    const fit = () => { const w = el.clientWidth; if (!w) return; const n = w < (o.min || 640); if (n !== narrow) { narrow = n; paint(); subs.forEach((f) => f({ narrow, cur })); } };
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    narrow = (box.clientWidth || innerWidth) < (o.min || 640);
    paint();
    return { el, col, show, get narrow() { return !!narrow; }, get cur() { return cur; }, on: (f) => { subs.push(f); }, destroy() { ro.disconnect(); el.remove(); } };
  }

  // ---------- Қазіргі қадамның сөйлемі ----------
  /** const say = AO17WX.say(box); say("Мәтін") не say(түйін). Экран оқу құралына мәтін тынышталғанда бір-ақ рет беріледі. */
  function say(box) {
    const see = h("p.wx-say"), hear = h("p.sr-only", { role: "status", "aria-live": "polite" });
    const tell = later((t) => { hear.textContent = t; }, 450);
    box.append(see, hear);
    const f = (x, html) => { if (x instanceof Node) see.replaceChildren(x); else if (html) see.innerHTML = x; else see.textContent = x ?? ""; tell(see.textContent); };
    f.el = see;
    f.destroy = () => { tell.stop(); see.remove(); hear.remove(); };
    return f;
  }

  // ---------- Құмсалғыш: оқушы коды тек осында орындалады ----------
  const CSPTAG = "<meta data-wd-boot";
  /** frame(el, files, { inject, kind, page, limit, w, h, scheme, assets, title, p }) -> F = { iframe, send, on, sys, ready, notes, errors, page, reload(files), destroy }.
      inject - «(api) => {…}» функциясының мәтіні (не функцияның өзі): құмсалғышта бәрінен бұрын орындалады, api = { post(хабар), on(функция) }.
      p.lab берілсе, сабақтың өз қозғалтқышы (lab.frame) қолданылады. */
  function frame(el, files, o = {}) {
    if (o.p && o.p.lab && o.p.lab.frame && !o.own) return o.p.lab.frame(el, files, o);
    const F = { iframe: null, notes: [], errors: [], loops: [], page: o.page || "" }, subs = [], sys = [];
    let tok = "", port = null, wire = null, out = [], dead = false, store = {}, turn = 0, onMsg = null;
    F.on = (f) => { subs.push(f); return F; };
    F.sys = (f) => { sys.push(f); return F; };   // құмсалғыштың өз хабарлары: { t: "ready" | "log" | "dead" | "size" | "nav" … }
    F.send = (m) => { if (wire) wire.postMessage(m); else out.push(m); };
    F.sysSend = (m) => { if (port) port.postMessage(m); };
    F.destroy = () => { dead = true; removeEventListener("message", onMsg); if (port) port.close(); if (wire) wire.close(); if (F.iframe) F.iframe.remove(); port = wire = null; };
    async function run(list) {
      const my = ++turn;
      await libs("lezer", "sucrase", "box", "build");
      const react = o.kind === "react" || list.some((f) => /\.[jt]sx$/.test(f.n));
      if (react) await libs("react");
      if (dead || my !== turn) return F;
      const spec = { files: list.map((f) => ({ n: f.n, c: String(f.s ?? f.c ?? "") })), kind: o.kind || "web", page: F.page, mode: "view", limit: o.limit, scheme: o.scheme, motion: o.motion, assets: o.assets };
      const b = window.AO17WebLabBuild.build(spec);
      Object.assign(F, { notes: b.notes, errors: b.errors, loops: b.loops, page: b.page });
      tok = uid("t") + Math.random().toString(36).slice(2);
      let html = b.html(tok, store);
      if (o.inject) {
        const src = (typeof o.inject === "function" ? String(o.inject) : o.inject).replace(/<\/(script)/gi, "<\\/$1").replace(/<!--/g, "<\\!--");
        const boot = `<script data-wd-boot>(function(){var c=new MessageChannel(),q=[],f=null;c.port1.onmessage=function(e){if(f)f(e.data);else q.push(e.data)};window.parent.postMessage({wx:"${tok}"},"*",[c.port2]);(${src})({post:function(m){c.port1.postMessage(m)},on:function(g){f=g;q.splice(0).forEach(g)}})})()</script>`;
        const i = html.indexOf(">", html.indexOf(CSPTAG)) + 1;
        html = html.slice(0, i) + boot + html.slice(i);
      }
      if (port) port.close();
      if (wire) wire.close();
      port = wire = null;
      const fr = h("iframe.wx-frame", { sandbox: "allow-scripts allow-forms", title: o.title || "Бет", scrolling: o.scrolling });
      if (o.w) fr.style.width = o.w + "px";
      if (o.h) fr.style.height = o.h + "px";
      fr.srcdoc = html;
      if (F.iframe && F.iframe.isConnected) F.iframe.replaceWith(fr); else el.append(fr);
      F.iframe = fr;
      return F;
    }
    onMsg = (e) => {
      if (!F.iframe || e.source !== F.iframe.contentWindow || !e.data || !e.ports[0]) return;
      if (e.data.wd === tok) {
        port = e.ports[0];
        port.onmessage = (x) => { const m = x.data; if (m.t === "store") store = { l: m.l, s: m.s, a: m.a }; if (m.t === "nav") { if (m.page) F.page = m.page; F.reload(); } sys.forEach((f) => f(m)); };
      } else if (e.data.wx === tok) { wire = e.ports[0]; wire.onmessage = (x) => subs.forEach((f) => f(x.data)); out.splice(0).forEach((m) => wire.postMessage(m)); }
    };
    addEventListener("message", onMsg);
    let last = files;
    F.reload = (list) => { if (list) last = list; return (F.ready = run(last)); };
    F.reload();
    F.ready.catch(() => {});
    return F;
  }

  // ---------- Модульдер панелі (сабақта да, ашық бетте де бір) ----------
  /** panel(host, p, names, first) -> { el, open(name), update(p), destroy, cur }. */
  function panel(host, p, names, first, o = {}) {
    const el = h("div.wx-panel"), bar = h("div.wx-tabs.wx-mods", { role: "tablist", "aria-label": "Рентген түрлері" }), box = h("div.wx-body");
    let cur = "", inst = null, turn = 0;
    el.append(bar, box);
    host.append(el);
    const tabs = names.map((n) => h("button.wx-tab", { type: "button", role: "tab", "data-m": n, "aria-selected": "false", tabindex: -1, onclick: () => open(n) }, INFO[n].t));
    bar.append(...tabs);
    bar.hidden = names.length < 2 || !!o.bare;
    bar.addEventListener("keydown", (e) => { const i = names.indexOf(cur), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); const n = names[(i + d + names.length) % names.length]; open(n); tabs[names.indexOf(n)].focus(); });
    const drop = () => { if (inst) { try { inst.destroy(); } catch (e) { console.error(e); } inst = null; } };
    const fail = (n, e) => { console.error(e); box.replaceChildren(h("div.wx-fail", { role: "alert" }, h("p", null, "Рентген ашылмады. Интернетті тексеріп, қайта басып көр."), h("button.wx-btn", { type: "button", onclick: () => { cur = ""; open(n); } }, "Қайталау"))); };
    async function open(n) {
      if (!names.includes(n)) n = names[0];
      if (n === cur) return;
      cur = n;
      const my = ++turn;
      tabs.forEach((t) => { const on = t.dataset.m === n; t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; });
      drop();
      box.replaceChildren(h("p.wx-load", { role: "status" }, "Рентген дайындалып жатыр…"));
      try {
        const def = await load(n);
        if (my !== turn) return;
        box.replaceChildren();
        const room = h("div.wx-mod", { "data-mod": n });
        box.append(room);
        inst = def.can(p) ? def.mount(room, p) || {} : null;
        if (!inst) room.append(h("p.wx-none", null, "Бұл кодқа мұндай рентген сай келмейді."));
      } catch (e) { if (my === turn) fail(n, e); }
      if (o.on) o.on(n);
    }
    open(first || names[0]);
    return {
      el, open, get cur() { return cur; }, get inst() { return inst; },
      update(q) { p = q; if (inst && inst.update) try { inst.update(p); } catch (e) { fail(cur, e); } else if (!inst && cur) { const n = cur; cur = ""; open(n); } },
      destroy() { turn++; drop(); el.remove(); },
    };
  }

  // ---------- Сабақтағы зертхана: «Рентген» батырмасы мен панелі ----------
  function onLab(lab) {
    const read = () => ({ kind: lab.kind, files: lab.files(), db: lab.db, lab, week: lab.week, set: (n, s) => lab.set(n, s), open: (f, l) => lab.open(f, l) });
    let P = null, sec = null;
    const names = () => fits(read());
    if (!names().length || !lab.bar) return;
    const btn = h("button.wl-btn.wx-open", { type: "button", "aria-expanded": "false", html: icon("ray") + "<span>Рентген</span>", onclick: () => (sec ? close() : show()) });
    lab.bar.append(btn);
    const onKey = (e) => { if (e.key === "Escape" && sec && sec.classList.contains("is-full")) { e.stopPropagation(); full(false); } };
    function full(on) { sec.classList.toggle("is-full", on); D.documentElement.classList.toggle("wx-lock", on); const b = sec.querySelector("[data-full]"), t = on ? "Кішірейту" : "Толық экран"; b.innerHTML = icon(on ? "less" : "full"); b.setAttribute("aria-label", t); b.title = t; b.setAttribute("aria-pressed", on); }
    function show(first) {
      const list = names();
      if (sec || !list.length) return;
      sec = h("section.wx-sec", { "aria-label": "Рентген" });
      const head = h("div.wx-head", null, h("strong.wx-title", { html: icon("ray") + "<span>Рентген</span>" }), h("span.wx-gap"),
        h("button.wx-ib", { type: "button", "data-full": "", "aria-pressed": "false", "aria-label": "Толық экран", title: "Толық экран", html: icon("full"), onclick: () => full(!sec.classList.contains("is-full")) }),
        h("button.wx-ib", { type: "button", "aria-label": "Рентгенді жабу", title: "Жабу", html: icon("close"), onclick: () => { close(); btn.focus(); } }));
      sec.append(head);
      sec.addEventListener("keydown", onKey);
      lab.root.after(sec);
      P = panel(sec, read(), list, first);
      btn.setAttribute("aria-expanded", "true");
    }
    function close() { if (!sec) return; if (sec.classList.contains("is-full")) full(false); P.destroy(); sec.remove(); sec = P = null; btn.setAttribute("aria-expanded", "false"); }
    const fresh = later(() => { if (P) P.update(read()); }, 600);
    lab.on("change", fresh);
    lab.on("run", () => { fresh.stop(); if (P) P.update(read()); });
    lab.on("destroy", () => { fresh.stop(); close(); btn.remove(); });
    const fig = lab.root.closest("[data-xray]") || (lab.root.matches && lab.root.matches("[data-xray]") ? lab.root : null);
    if (fig) style("assets/css/ao-wx.css").then(() => show(fig.dataset.xray));
    lab.xray = { show, close, get panel() { return P; } };
  }
  const attach = () => { if (!window.AO17WebLab || !AO17WebLab.hook) return false; style("assets/css/ao-wx.css"); AO17WebLab.hook((lab) => { try { onLab(lab); } catch (e) { console.error(e); } }); return true; };
  if (!attach()) { let n = 0; const t = setInterval(() => { if (attach() || ++n > 60) clearInterval(t); }, 250); }

  window.AO17WX = { add, load, exists, fits, mods, INFO, ORDER, timeline, code, split, say, frame, panel, libs, script, style, highlight, tokens, h, esc, icon, uid, later, calm, ROOT };

  // ---------- Ашық бет: модуль таңдау, мысалдар, өз кодың ----------
  AO17WX.free = async function (box) {
    await Promise.all([style("assets/css/ao-wx.css"), script("assets/js/ao-wx-free.js")]);
    return AO17WX.freePage(box);
  };
  const start = () => D.querySelectorAll("[data-wx-free]").forEach((b) => { if (!b.dataset.on) { b.dataset.on = "1"; AO17WX.free(b); } });
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", start); else start();
})();
