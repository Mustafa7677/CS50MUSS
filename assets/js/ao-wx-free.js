/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
// «Рентген» ашық беті (webdev/rentgen.html): бес модульдің бірін таңдау, дайын мысалдар, өз кодың. Қабығы: ao-wx.js.
// Мекенжайдың соңы күйді сақтайды: #page:card - дайын мысал, #page - оқушының өз коды (pg:webdev:rentgen-page, тек осы құрылғыда).
(function () {
  "use strict";
  const X = window.AO17WX, { h, icon, INFO, ORDER } = X;
  const EMPTY = {   // «Бос парақ»: әр модульге лайық бастапқы файл
    page: [{ n: "index.html", s: "<h1>Сәлем!</h1>\n<p>Осы жерге өз кодыңды жаз.</p>\n" }, { n: "style.css", s: "h1 { color: #7a1f2b; }\n" }],
    code: [{ n: "script.js", s: "let n = 1;\nn = n + 1;\nconsole.log(n);\n" }],
    type: [{ n: "main.ts", s: "const at: string = \"Айша\";\nconsole.log(at.length);\n" }],
    component: [{ n: "App.jsx", s: "import { useState } from \"react\";\n\nexport default function App() {\n  const [n, setN] = useState(0);\n  return <button onClick={() => setN(n + 1)}>{n}</button>;\n}\n" }],
    query: [{ n: "query.sql", s: "SELECT 1 + 1 AS n;\n" }],
  };
  const MAX = 60000;   // бір файлдың ең ұзын мәтіні
  const key = (m) => "pg:webdev:rentgen-" + m;
  const read = (m) => { try { const o = JSON.parse(localStorage.getItem(key(m)) || "null"); return o && typeof o === "object" && !Array.isArray(o) ? Object.entries(o).filter(([, s]) => typeof s === "string").map(([n, s]) => ({ n, s })) : null; } catch (e) { return null; } };
  const write = (m, files) => { try { localStorage.setItem(key(m), JSON.stringify(Object.fromEntries(files.map((f) => [f.n, f.s])))); return true; } catch (e) { return false; } };

  X.freePage = async function (box) {
    const S = { m: "", id: "", files: [], db: undefined, own: false };
    let P = null, ed = null;
    const pick = h("div.wx-pick", { role: "radiogroup", "aria-label": "Рентген түрін таңда" }), pre = h("div.wx-pre", { role: "group", "aria-label": "Дайын мысалдар" });
    const about = h("p.wx-about", { "aria-live": "polite" }), work = h("section.wx-sec.wx-free", { "aria-label": "Рентген" });
    box.replaceChildren(pick, pre, about, work);
    const ok = (await Promise.all(ORDER.map(async (n) => [n, await X.exists(n)]))).filter((x) => x[1]).map((x) => x[0]);
    if (!ok.length) { box.replaceChildren(h("p.wx-none", { role: "alert" }, "Рентген жүктелмеді. Интернетті тексеріп, бетті жаңарт.")); return null; }
    const cards = Object.fromEntries(ok.map((n) => [n, h("button.wx-card", { type: "button", role: "radio", "aria-checked": "false", tabindex: -1, "data-m": n, onclick: () => choose(n) },
      h("span.wx-cic", { html: icon(n) }), h("b", null, INFO[n].t), h("span.wx-cab", null, INFO[n].about))]));
    pick.append(...Object.values(cards));
    pick.addEventListener("keydown", (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const i = ok.indexOf(S.m), n = ok[(i + d + ok.length) % ok.length]; choose(n); cards[n].focus(); });

    const p = () => ({ kind: S.kind || INFO[S.m].kind, files: S.files.map((f) => ({ ...f })), db: S.db, lab: null, week: null, set: (n, s) => put(n, s), open: (f, l) => edit(f, l) });
    const hash = () => { const x = "#" + S.m + (S.own ? "" : ":" + S.id); if (location.hash !== x) history.replaceState(null, "", x); };
    /** Модуль ішінен не редактордан келген өзгеріс: енді бұл - оқушының өз коды. */
    function put(name, text) {
      const f = S.files.find((x) => x.n === name);
      if (!f || f.s === text) return;
      f.s = text;
      mine();
      if (ed) ed.set(name, text);
      if (P) P.update(p());
    }
    function mine() { if (!S.own) { S.own = true; S.id = ""; paintPre(); } write(S.m, S.files); hash(); }
    async function choose(m, id) {
      if (m === S.m && id === undefined) return;
      const first = !S.m;
      S.m = m;
      for (const [n, c] of Object.entries(cards)) { c.setAttribute("aria-checked", n === m); c.tabIndex = n === m ? 0 : -1; }
      closeEd();
      if (P) { P.destroy(); P = null; }
      work.replaceChildren(h("p.wx-load", { role: "status" }, "Рентген дайындалып жатыр…"));
      let def;
      try { def = await X.load(m); } catch (e) { console.error(e); if (S.m === m) work.replaceChildren(h("div.wx-fail", { role: "alert" }, h("p", null, "Рентген ашылмады. Интернетті тексеріп, қайта басып көр."), h("button.wx-btn", { type: "button", onclick: () => { S.m = ""; choose(m, id); } }, "Қайталау"))); return; }
      if (S.m !== m) return;
      S.def = def;
      const own = read(m);
      if (id === null && own) take({ files: own }, true); else take(def.presets.find((x) => x.id === id) || (first || !own ? def.presets[0] : null) || { files: own || EMPTY[m] }, !def.presets.length);
    }
    const norm = (x) => (x.files || (x.sql !== undefined ? [{ n: "query.sql", s: x.sql }] : [])).map((f) => ({ n: f.n, s: f.s ?? f.c ?? "", ro: f.ro }));
    function take(x, own) {   // дайын мысал не өз коды
      S.own = !!own;
      S.id = own ? "" : x.id || String(S.def.presets.indexOf(x));
      S.files = norm(x);
      S.db = x.db;
      S.kind = x.kind;
      about.textContent = own ? "Бұл - сенің кодың. Ол тек осы құрылғыда сақталады." : x.about || "";
      closeEd();
      paintPre();
      hash();
      if (P) P.destroy();
      work.replaceChildren(head());
      P = X.panel(work, p(), [S.m], S.m, { bare: true });
    }
    function paintPre() {
      const own = read(S.m), one = (t, on, fn, cls) => h("button.wx-chip" + (cls || ""), { type: "button", "aria-pressed": on, onclick: fn }, t);
      pre.replaceChildren(...S.def.presets.map((x, i) => one(x.t, !S.own && S.id === (x.id || String(i)), () => take(x))), one("Өз кодым", S.own, () => { if (!S.own) take({ files: own || EMPTY[S.m] }, true); edit(); }, ".own"));
      if (S.own) about.textContent = "Бұл - сенің кодың. Ол тек осы құрылғыда сақталады.";
    }
    const edBtn = h("button.wx-btn", { type: "button", "aria-expanded": "false", html: icon("edit") + "<span>Кодты өзгерту</span>", onclick: () => (ed ? closeEd() : edit()) });
    const fullBtn = h("button.wx-ib", { type: "button", "aria-pressed": "false", "aria-label": "Толық экран", title: "Толық экран", html: icon("full"), onclick: () => full(!work.classList.contains("is-full")) });
    const head = () => h("div.wx-head", null, h("strong.wx-title", { html: icon("ray") + `<span>${INFO[S.m].t} рентгені</span>` }), h("span.wx-gap"), edBtn, fullBtn);
    function full(on) { work.classList.toggle("is-full", on); document.documentElement.classList.toggle("wx-lock", on); const t = on ? "Кішірейту" : "Толық экран"; fullBtn.innerHTML = icon(on ? "less" : "full"); fullBtn.title = t; fullBtn.setAttribute("aria-label", t); fullBtn.setAttribute("aria-pressed", on); }
    work.addEventListener("keydown", (e) => { if (e.key === "Escape" && work.classList.contains("is-full") && !e.defaultPrevented) full(false); });

    // ---------- Редактор: CodeMirror, жүктелмесе - кәдімгі мәтін өрісі ----------
    function closeEd() { if (ed) { ed.destroy(); ed = null; } edBtn.setAttribute("aria-expanded", "false"); }
    async function edit(file, line) {
      if (ed) { ed.show(file, line); return; }
      const wrap = h("div.wx-ed"), tabs = h("div.wx-tabs", { role: "tablist", "aria-label": "Файлдар" }), host = h("div.wx-edh"), msg = h("p.wx-edm", { role: "status" });
      wrap.append(tabs, host, h("div.wx-edf", null, msg, h("button.wx-btn", { type: "button", onclick: () => { closeEd(); edBtn.focus(); } }, "Дайын")));
      work.firstElementChild.after(wrap);
      edBtn.setAttribute("aria-expanded", "true");
      const state = {}, me = { view: null, cur: "" };
      ed = me;
      let CM = null;
      const send = X.later(() => { if (!P) return; mine(); P.update(p()); }, 500);
      const typed = (n, s) => { if (s.length > MAX) { msg.textContent = "Файл тым үлкен: рентген 60 000 таңбаға дейін көрсетеді."; return; } msg.textContent = ""; const f = S.files.find((x) => x.n === n); if (f && f.s !== s) { f.s = s; send(); } };
      me.destroy = () => { send.stop(); if (me.view && me.view.destroy) me.view.destroy(); wrap.remove(); };
      me.show = (n, l) => {
        n = S.files.some((f) => f.n === n) ? n : me.cur || S.files[0].n;
        if (n !== me.cur) { if (me.cur && me.view.state) state[me.cur] = me.view.state; me.cur = n; paintTabs(); const f = S.files.find((x) => x.n === n); if (CM) me.view.setState(state[n] || make(n, f.s)); else me.view.value = f.s; }
        if (CM) { if (l) { const ln = me.view.state.doc.line(Math.min(l, me.view.state.doc.lines)); me.view.dispatch({ selection: { anchor: ln.from }, effects: CM.EditorView.scrollIntoView(ln.from, { y: "center" }) }); } me.view.focus(); } else me.view.focus();
        if (l) wrap.scrollIntoView({ block: "nearest" });
      };
      me.set = (n, s) => { if (CM) { if (n === me.cur) { if (me.view.state.doc.toString() !== s) me.view.dispatch({ changes: { from: 0, to: me.view.state.doc.length, insert: s } }); } else delete state[n]; } else if (n === me.cur && me.view.value !== s) me.view.value = s; };
      const lang = (n) => { const e = (/\.(\w+)$/.exec(n) || ["", ""])[1]; return e === "html" ? CM.html({ autoCloseTags: true }) : e === "css" ? CM.css() : e === "sql" ? CM.sql({ dialect: CM.SQLite }) : /^[jt]sx?$/.test(e) ? CM.javascript({ typescript: /^t/.test(e), jsx: /x$/.test(e) }) : []; };
      const make = (n, s) => CM.EditorState.create({ doc: s, extensions: [CM.lineNumbers(), CM.history(), CM.drawSelection(), CM.indentOnInput(), CM.bracketMatching(), CM.closeBrackets(), CM.autocompletion(), CM.highlightActiveLine(), CM.syntaxHighlighting(window.AO17LZ.highlight.classHighlighter), CM.EditorView.lineWrapping, CM.indentUnit.of("  "),
        CM.keymap.of([...CM.closeBracketsKeymap, ...CM.defaultKeymap, ...CM.historyKeymap, ...CM.completionKeymap]), lang(n), CM.EditorView.contentAttributes.of({ "aria-label": "Код: " + n, autocapitalize: "off", spellcheck: "false" }), CM.EditorView.updateListener.of((u) => { if (u.docChanged) typed(n, u.state.doc.toString()); })] });
      const paintTabs = () => tabs.replaceChildren(...S.files.map((f) => h("button.wx-tab", { type: "button", role: "tab", "aria-selected": f.n === me.cur, onclick: () => me.show(f.n) }, f.n)));
      try { await X.libs("editor"); if (ed !== me) return; CM = window.AO17CM; me.view = new CM.EditorView({ parent: host, state: CM.EditorState.create({ doc: "" }) }); } catch (e) {
        if (ed !== me) return;
        me.view = h("textarea.wx-ta", { spellcheck: "false", autocapitalize: "off", "aria-label": "Код", oninput: () => typed(me.cur, me.view.value) });
        host.append(me.view);
      }
      me.show(file, line);
    }

    // ---------- Бастапқы күй: мекенжайдан ----------
    const parse = () => { const m = /^#([a-z]+)(?::([\w-]+))?$/.exec(location.hash); return m && ok.includes(m[1]) ? { m: m[1], id: m[2] === undefined ? null : m[2] } : null; };
    const at = parse() || { m: ok[0], id: undefined };
    addEventListener("hashchange", () => { const x = parse(); if (x && (x.m !== S.m || (x.id === null) !== S.own || (x.id && x.id !== S.id))) { if (x.m === S.m) S.m = ""; choose(x.m, x.id); } });
    await choose(at.m, at.id);
    return { choose, edit, get panel() { return P; }, get state() { return S; } };
  };
})();
