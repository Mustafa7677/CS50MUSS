/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
// «Веб-әзірлеу» курсының код зертханасы: мысалдар, «Алдымен болжа», тапсырмалар (HTML, CSS, JavaScript, TypeScript, React, SQL).
// Бет <script defer src="…/ao-weblab.js"> мен ao-weblab.css қосады, қалғанын осы файл керек кезінде ғана жүктейді:
//   ao-weblab-build.js  жоба файлдарынан құмсалғыштың HTML мәтінін жасайды        ao-weblab-frame.js  құмсалғыштың ішіндегі бөлік
//   ao-weblab-edit.js   редактор (assets/vendor/codemirror)                        ao-weblab-err.js    қатенің қазақша түсіндірмесі
//   ao-weblab-ts.js     типтерді тексеретін ағын (assets/vendor/typescript)        ao-weblab-sql.js    SQLite ағыны (assets/vendor/sqljs)
//   ao-weblab-alan.js   «Код алаңы» беті
// Оқушының коды тек түпнұсқасы бөлек iframe ішінде орындалады (sandbox="allow-scripts allow-forms", CSP желіні жабады). Сипаттамасы: docs/WEBDEV.md.
(() => {
  "use strict";
  if (window.AO17WebLab) return;
  let K = null;   // main.js: window.CS50KZ
  const J = "assets/js/", V = "assets/vendor/";
  const B = () => window.AO17WebLabBuild;
  const qsa = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const el = (tag, cls, html) => { const x = document.createElement(tag); if (cls) x.className = cls; if (html !== undefined) x.innerHTML = html; return x; };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const extOf = (f) => (/\.([a-z]+)$/i.exec(f) || ["", ""])[1].toLowerCase();
  /** Кеңес, хабар мен қорытындының шағын белгілеуі: `код`, **қою**, [мәтін](сілтеме). */
  const md = (s) => String(s ?? "").split(/(`[^`]+`)/).map((x) => (/^`[^`]+`$/.test(x) ? `<code>${esc(x.slice(1, -1))}</code>` : esc(x).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/\[([^\]]+)\]\(((?:https?:\/\/|#|[\w.-]*\/?)[^\s)]*)\)/g, '<a href="$2">$1</a>'))).join("").replace(/\n/g, "<br>");
  const ICON = {
    run: '<path d="M7 4.8v14.4a.8.8 0 0 0 1.2.7l11.4-7.2a.8.8 0 0 0 0-1.4L8.2 4.1A.8.8 0 0 0 7 4.8z" fill="currentColor" stroke="none"/>', check: '<path d="M4 12.5 9.5 18 20 6.5"/>', reset: '<path d="M4 9a8 8 0 1 1-.6 5"/><path d="M4 4v5h5"/>',
    full: '<path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/>', small: '<path d="M4 9h5V4M20 9h-5V4M4 15h5v5M20 15h-5v5"/>', hint: '<path d="M9 18h6M10 21h4"/><path d="M8.6 15a6.4 6.4 0 1 1 6.8 0c-.6.4-.9 1-.9 1.6H9.5c0-.6-.3-1.2-.9-1.6z"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>', aim: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>', edit: '<path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17z"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  };
  const icon = (n) => `<svg class="wdl-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICON[n]}</svg>`;
  const button = (cls, ic, text, label) => { const b = el("button", cls, (ic ? icon(ic) : "") + (text ? `<span>${esc(text)}</span>` : "")); b.type = "button"; if (label) b.setAttribute("aria-label", label); return b; };

  // ---------------------------------------------------------------- керек файлды керек кезінде жүктеу
  const LIB = {
    core: () => Promise.all([K.loadScript(J + "ao-weblab-build.js"), K.loadScript(J + "ao-weblab-frame.js")]),
    err: () => K.loadScript(J + "ao-weblab-err.js"), lz: () => K.loadScript(V + "codemirror/lezer.js"), su: () => K.loadScript(V + "sucrase/sucrase.js"), react: () => K.loadScript(V + "react/react.js"),
    edit: () => lib("lz").then(() => K.loadScript(V + "codemirror/codemirror.js")).then(() => K.loadScript(J + "ao-weblab-edit.js")), db: () => K.loadScript("assets/data/webdev-db.js"), alan: () => K.loadScript(J + "ao-weblab-alan.js"),
  };
  const got = {};
  const lib = (k) => (got[k] = got[k] || Promise.resolve().then(LIB[k]).catch((e) => { got[k] = null; throw e; }));
  const isReact = (files, kind) => kind === "react" || files.some((f) => /\.[jt]sx$/.test(f.n) || (/\.js$/.test(f.n) && /\bfrom\s*["']react/.test(f.c)));
  function needs(files, kind) {
    const list = ["core"], html = files.filter((f) => extOf(f.n) === "html").map((f) => f.c).join("\n");
    if (files.some((f) => /\.[jt]sx?$/.test(f.n)) || /<script|\son[a-z]+\s*=/i.test(html)) list.push("lz");
    if (files.some((f) => /\.(tsx?|jsx)$/.test(f.n)) || /text\/(babel|jsx|typescript)/i.test(html)) list.push("su");
    if (isReact(files, kind)) list.push("react");
    return Promise.all(list.map(lib));
  }
  /** Жеке ағын. Ашылмаса (file:// беті), сол код беттің өзінде орындалады. ms - жауап күту уақыты: өтсе ағын тоқтатылады. */
  function service(file, plainLibs, name) {
    let w = null, n = 0, wait = new Map(), plain = null, up = false;
    const drop = (why) => { if (w) w.terminate(); w = null; up = false; const old = wait; wait = new Map(); old.forEach((p) => p[1](new Error(why))); };
    const open = () => {
      w = new Worker(K.ROOT_URL + file);
      w.onmessage = (e) => { up = true; const p = wait.get(e.data.id); if (!p) return; wait.delete(e.data.id); if (e.data.ok) p[0](e.data); else p[1](new Error(e.data.error)); };
      w.onerror = (e) => { e.preventDefault(); drop(up ? "worker" : "load"); };
    };
    return async (req, ms) => {
      if (!plain && !w) try { open(); } catch (e) { for (const f of plainLibs(req)) await K.loadScript(f); plain = (r) => window[name].answer(r); }
      if (plain) return plain(req);
      const id = ++n;
      return new Promise((ok, no) => {
        const t = ms ? setTimeout(() => { if (wait.has(id)) drop("timeout"); }, ms) : 0;
        wait.set(id, [(r) => { clearTimeout(t); ok(r); }, (e) => { clearTimeout(t); no(e); }]);
        w.postMessage(Object.assign({}, req, { id }));
      });
    };
  }
  const tsCall = service(J + "ao-weblab-ts.js", (r) => [V + "typescript/typescript.js", V + "typescript/lib.js", ...(r.react ? [V + "typescript/lib-react.js"] : []), J + "ao-weblab-ts.js"], "AO17TS");
  const sqlCall = service(J + "ao-weblab-sql.js", () => [V + "sqljs/" + (/^https?:/.test(location.protocol) && typeof WebAssembly === "object" ? "sql-wasm.js" : "sql-asm.js"), J + "ao-weblab-sql.js"], "AO17SQL");
  const SQL_MS = 5000;
  let sqlUp = null;
  const sqlReady = () => (sqlUp = sqlUp || sqlCall({ op: "ready" }).catch((e) => { sqlUp = null; throw e; }));
  async function dbOf(name) {
    if (!name || name === "bos") return { key: "", db: "" };
    if (!(window.CS50KZ_WEBDEV_DB || {})[name]) await lib("db");
    const db = (window.CS50KZ_WEBDEV_DB || {})[name];
    if (!db) throw new Error(`«${name}» деген дерекқор жоқ`);
    return { key: name, db };
  }
  const sql = async (req) => { await sqlReady(); return sqlCall(req, SQL_MS); };
  /** Дерекқордың кестелері скриптінен оқылады: [{n, cols: [{n, t, pk, fk}]}]. */
  function schemaOf(db) {
    const out = [];
    for (const m of (db || "").matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?["`[]?(\w+)["`\]]?\s*\(([\s\S]*?)\)\s*(?:strict|without\s+rowid)?\s*;/gi)) {
      const parts = [], cols = [];
      let d = 0, cur = "";
      for (const c of m[2].replace(/--[^\n]*/g, "") + ",") { if (c === "(") d++; if (c === ")") d--; if (c === "," && !d) { parts.push(cur.trim()); cur = ""; } else cur += c; }
      for (const x of parts) {
        const far = (/references\s+["`[]?(\w+)/i.exec(x) || [])[1] || "", list = (/\(([^)]*)\)/.exec(x) || ["", ""])[1].split(",").map((y) => y.replace(/["`[\]\s]/g, ""));
        if (/^(?:constraint\s+\w+\s+)?(?:primary\s+key|foreign\s+key|unique|check)\b/i.test(x)) { cols.forEach((c) => { if (list.includes(c.n)) { if (/foreign\s+key/i.test(x)) c.fk = far; if (/primary\s+key/i.test(x)) c.pk = true; } }); continue; }
        const c = /^["`[]?([\w\u0400-\u04ff]+)["`\]]?\s*([a-z]*)/i.exec(x);
        if (c) cols.push({ n: c[1], t: c[2].toUpperCase(), pk: /primary\s+key/i.test(x), fk: far });
      }
      out.push({ n: m[1], cols });
    }
    return out;
  }

  // ---------------------------------------------------------------- кезек: бірден тым көп терезе ашылмайды
  function line(max) {
    let on = 0;
    const q = [];
    const next = () => { while (on < max && q.length) { on++; const f = q.shift(); f(() => { on--; next(); }); } };
    return (f) => { q.push(f); next(); };
  }
  const boots = line(2);

  // ---------------------------------------------------------------- құмсалғыш терезесі
  let seq = 0;
  /** built - B().build() нәтижесі; o: {box, title, width, height, store, on(хабар), db}. Хабарлар бөтен кодтан келеді, сондықтан тек дерек ретінде оқылады. */
  function sandbox(built, o) {
    const f = document.createElement("iframe"), tok = "t" + (++seq) + Math.random().toString(36).slice(2), S = { el: f, store: o.store || {}, alive: true };
    f.setAttribute("sandbox", "allow-scripts allow-forms");
    f.setAttribute("allow", "");
    f.setAttribute("referrerpolicy", "no-referrer");
    f.title = o.title || "Нәтиже";
    if (o.hidden) { f.tabIndex = -1; f.setAttribute("aria-hidden", "true"); }
    if (o.width) f.style.width = o.width + "px";
    if (o.height) f.style.height = o.height + "px";
    let port = null, sess = 0, loads = 0;
    const early = [];
    const rpc = async (m) => {
      let r;
      try {
        if (!sess) { const id = ++seq; await sql(Object.assign({ op: "open", sess: id }, await dbOf(o.db))); sess = id; }
        r = { res: (await sql({ op: "exec", sess, mode: String(m.mode), q: String(m.q).slice(0, 20000), p: Array.isArray(m.p) ? m.p.slice(0, 200) : [] })).res };
      } catch (e) { r = { err: e.message === "timeout" ? "Сұрау 5 секундта бітпеді" : e.message }; if (e.message === "timeout") sess = 0; }
      S.send({ t: "rpc", id: m.id, res: r.res, err: r.err });
    };
    const take = (m) => {
      if (!S.alive || !m || typeof m !== "object" || typeof m.t !== "string") return;
      if (m.t === "rpc") { if (o.db) rpc(m); return; }
      if (m.t === "store") { S.store = { l: m.l, s: m.s, a: m.a }; if (o.on) o.on(m, S); return; }
      if (o.on) o.on(m, S);
    };
    const hello = (e) => {
      if (port || e.source !== f.contentWindow || !e.data || e.data.wd !== tok || !e.ports[0]) return;
      port = e.ports[0];
      port.onmessage = (x) => take(x.data);
      early.splice(0).forEach((x) => port.postMessage(x));
    };
    window.addEventListener("message", hello);
    f.addEventListener("load", () => { if (++loads > 1 && S.alive && o.on) o.on({ t: "gone" }, S); });
    S.send = (m) => { if (port) port.postMessage(m); else early.push(m); };
    S.mute = () => { S.alive = false; window.removeEventListener("message", hello); if (port) { port.onmessage = null; port.close(); } if (sess) sqlCall({ op: "close", sess }).catch(() => {}); };
    S.kill = () => { if (S.alive) S.mute(); f.remove(); };
    f.srcdoc = built.html(tok, S.store);
    o.box.append(f);
    return S;
  }
  /** Бет ішіндегі терезе басқа сайтқа өте алмайды: about: ғана рұқсат (құмсалғыш - about:srcdoc). */
  function closeDoors() {
    if (document.querySelector("meta[data-wdl]")) return;
    const m = el("meta");
    m.httpEquiv = "Content-Security-Policy";
    m.content = "frame-src about:";
    m.dataset.wdl = "";
    document.head.append(m);
  }
  let stage = null;   // тексеру терезелері тұратын көрінбейтін орын: көлемі нағыз, сондықтан өлшемдер де нағыз
  const backstage = () => { if (!stage || !stage.isConnected) { stage = el("div", "wdl-stage"); stage.setAttribute("aria-hidden", "true"); document.body.append(stage); } return stage; };

  // ---------------------------------------------------------------- кодты бояу: редактор ашылмай тұрғанда да, үлгі шешімде де
  let hl = null;
  function painter() {
    if (hl) return hl;
    const { tags: t, tagHighlighter } = window.AO17LZ.highlight;
    return (hl = tagHighlighter([
      { tag: [t.comment, t.docComment], class: "wt-c" }, { tag: [t.keyword, t.moduleKeyword, t.controlKeyword, t.operatorKeyword, t.definitionKeyword, t.modifier, t.self, t.null, t.atom], class: "wt-k" },
      { tag: [t.string, t.special(t.string), t.regexp, t.attributeValue, t.url], class: "wt-s" }, { tag: [t.number, t.bool, t.unit, t.color, t.constant(t.name)], class: "wt-n" },
      { tag: [t.function(t.variableName), t.function(t.propertyName), t.function(t.definition(t.variableName)), t.definition(t.function(t.variableName)), t.special(t.variableName), t.standard(t.name), t.labelName], class: "wt-f" },
      { tag: [t.tagName, t.angleBracket], class: "wt-t" }, { tag: [t.attributeName, t.className, t.typeName, t.namespace], class: "wt-a" }, { tag: [t.definition(t.propertyName), t.propertyName], class: "wt-p" }, { tag: [t.documentMeta, t.meta, t.processingInstruction], class: "wt-c" }, { tag: [t.character, t.escape], class: "wt-n" },
    ]));
  }
  const HLP = {};
  const parserOf = (f) => {
    const L = window.AO17LZ, e = extOf(f);
    if (e === "css") return L.css.parser;
    if (/^(js|jsx|mjs)$/.test(e)) return (HLP.js = HLP.js || L.js.parser.configure({ dialect: "jsx" }));
    if (e === "ts") return (HLP.ts = HLP.ts || L.js.parser.configure({ dialect: "ts" }));
    if (e === "tsx") return (HLP.tsx = HLP.tsx || L.js.parser.configure({ dialect: "ts jsx" }));
    if (e === "html" || e === "svg") return (HLP.html = HLP.html || L.html.parser.configure({ wrap: L.html.configureNesting([{ tag: "script", parser: L.js.parser }, { tag: "style", parser: L.css.parser }]) }));
    return null;
  };
  const SQLW = {   // редактор да, дайын код та SQL-ді осы тізіммен бояйды
    words: "select from where and or not in is null like between as distinct order by group having limit offset join inner left right full outer cross on using union all except intersect case when then else end insert into values update set delete create table view index unique primary key foreign references default check constraint drop alter add column rename to if exists begin commit rollback transaction with recursive over partition rows range unbounded preceding following current row explain query plan asc desc pragma returning trigger after before autoincrement collate glob conflict do nothing true false",
    types: "integer int text real blob numeric",
    fns: "count sum avg min max total round abs length upper lower substr replace trim coalesce ifnull nullif iif cast date time datetime strftime julianday group_concat instr printf random row_number rank dense_rank ntile lag lead first_value last_value",
  };
  const sqlCls = new Map([["words", "wt-k"], ["types", "wt-a"], ["fns", "wt-f"]].flatMap(([k, c]) => SQLW[k].split(" ").map((w) => [w, /^(true|false)$/.test(w) ? "wt-n" : c])));
  /** Кодты жол-жолымен бояйды: әр жол бөлек <span class="wdl-l">, нөмірін CSS қояды. */
  function paint(code, file) {
    const out = [""], push = (s, cls) => s.split("\n").forEach((x, i) => { if (i) out.push(""); if (x) out[out.length - 1] += cls ? `<span class="${cls}">${esc(x)}</span>` : esc(x); });
    const e = extOf(file);
    if (e === "sql" || e === "json") {
      const re = e === "sql" ? /(--[^\n]*|\/\*[\s\S]*?\*\/)|('(?:[^']|'')*'?|"[^"]*")|\b(\d+(?:\.\d+)?)\b|\b([a-z_]\w*)\b/gi : /(\/\/[^\n]*)|("(?:[^"\\\n]|\\.)*"(?=\s*:))|("(?:[^"\\\n]|\\.)*")|(-?\b\d+(?:\.\d+)?\b)|\b(true|false|null)\b/g;
      let i = 0;
      for (const m of code.matchAll(re)) {
        push(code.slice(i, m.index));
        i = m.index + m[0].length;
        push(m[0], e === "sql" ? (m[1] ? "wt-c" : m[2] ? "wt-s" : m[3] ? "wt-n" : sqlCls.get(m[4].toLowerCase()) || ""): m[1] ? "wt-c" : m[2] ? "wt-p" : m[3] ? "wt-s" : m[4] ? "wt-n" : "wt-k");
      }
      push(code.slice(i));
    } else {
      const p = window.AO17LZ && parserOf(file);
      if (!p) push(code); else {
        let i = 0;
        window.AO17LZ.highlight.highlightTree(p.parse(code), painter(), (a, b, cls) => { if (a > i) push(code.slice(i, a)); push(code.slice(a, b), cls); i = b; });
        push(code.slice(i));
      }
    }
    return out.map((l) => `<span class="wdl-l">${l || "\u200b"}\n</span>`).join("");
  }

  // ---------------------------------------------------------------- сақтау: белгілер cs50kz:webdev ішінде (бұлтпен көшеді), код тек осы құрылғыда
  const KEY = "cs50kz:webdev", DRAFT = (id) => "pg:webdev:" + id;
  const recOf = (id) => { const r = K.readJson(KEY, {})[id]; return r && typeof r === "object" ? r : {}; };
  function record(id, f) {
    const all = K.readJson(KEY, {}), r = Object.assign({ ok: 0, n: 0, t: 0 }, all[id]);
    f(r);
    r.t = Date.now();
    all[id] = r;
    try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) { K.unsaved(); }
    return r;
  }
  const loadDraft = (id) => { const d = K.readJson(DRAFT(id), null); return d && typeof d === "object" && !Array.isArray(d) ? d : null; };
  function saveDraft(id, files) { try { if (files) localStorage.setItem(DRAFT(id), JSON.stringify(files)); else localStorage.removeItem(DRAFT(id)); } catch (e) { K.unsaved(); } }

  // ---------------------------------------------------------------- SQL нәтижесін салыстыру
  const cell = (v) => (typeof v === "number" ? (Number.isInteger(v) ? String(v) : String(Math.round(v * 1e6) / 1e6)) : v === null ? "\u0000NULL" : String(v));
  const showCell = (v) => (v === null || v === undefined ? "NULL" : String(v));
  const rowsWord = (n) => `${n} жол`;
  /** Бос жол - бәрі сәйкес. got, want - кестелер тізімі. */
  function differ(got, want, t, what) {
    const G = got.filter((x) => x.cols), W = want.filter((x) => x.cols), where = (i) => (what ? `${what[i] || "Кесте"}. ` : W.length > 1 ? `${i + 1}-кесте. ` : "");
    if (!G.length && W.length) return "Сұрау кесте қайтармады. Дерек SELECT арқылы шығады.";
    if (G.length !== W.length) return `Нәтижеде ${G.length} кесте бар, ал ${W.length} болуы керек.`;
    for (let i = 0; i < W.length; i++) {
      const g = G[i], w = W[i], p = where(i);
      if (g.cols.length !== w.cols.length) return `${p}Баған саны ${g.cols.length}, ал керегі ${w.cols.length}.`;
      if (t.cols) { const k = w.cols.findIndex((c, j) => c.toLowerCase() !== g.cols[j].toLowerCase()); if (k >= 0) return `${p}${k + 1}-бағанның аты \`${g.cols[k]}\`, ал керегі \`${w.cols[k]}\`.`; }
      if (g.n !== w.n) return `${p}${rowsWord(g.n)} шықты, ал керегі ${w.n}.`;
      const a = g.rows.map((r) => r.map(cell).join("\u0001")), b = w.rows.map((r) => r.map(cell).join("\u0001"));
      const sa = [...a].sort(), sb = [...b].sort();
      if (sa.some((x, k) => x !== sb[k])) {
        const left = new Map();
        b.forEach((x) => left.set(x, (left.get(x) || 0) + 1));
        const k = a.findIndex((x) => { const n = left.get(x) || 0; if (n) left.set(x, n - 1); return !n; }), r = g.rows[Math.max(0, k)];
        const near = w.rows.find((y) => cell(y[0]) === cell(r[0]) && !a.includes(y.map(cell).join("\u0001")));
        return near && near.length > 1 ? `${p}\`${showCell(r[0])}\` деп басталатын жолда ${near.map((v, j) => [v, j]).filter(([v, j]) => cell(v) !== cell(r[j])).slice(0, 2).map(([v, j]) => `\`${g.cols[j]}\` мәні \`${showCell(r[j])}\`, ал керегі \`${showCell(v)}\``).join("; ")}.` : `${p}Жол саны дұрыс, бірақ мына жол артық: \`${r.map(showCell).join(" | ")}\`.`;
      }
      if (t.order && a.some((x, k) => x !== b[k])) return `${p}Жолдар дұрыс, бірақ реті басқа. ORDER BY бөлігін тексер.`;
    }
    return "";
  }
  const lastSet = (sets) => sets.filter((x) => x.cols).slice(-1);   // генератордың тексерісі де осылай (tools/webdev/db.py): соңғы SELECT салыстырылады
  function differLast(got, want, t) {
    const msg = differ(lastSet(got), lastSet(want), t);
    return msg && got.some((x) => x.cols && !differ([x], lastSet(want), t)) ? "Дұрыс кесте шықты, бірақ одан кейін тағы бір сұрау тұр. Тексеріске соңғы SELECT алынады." : msg;
  }
  /** SQL тапсырмасының барлық тексерісі: берілген дерекқорда, екінші нұсқада және скрипттен кейінгі күйде. */
  async function gradeSql(t, code, onTest) {
    const ref = t.files.filter((f) => f.l === "sql" && !f.ro).map((f) => f.r ?? f.s).join("\n"), out = [];
    const put = (n, msg, err) => { const r = { n, ok: !msg, msg: msg || "", err }; out.push(r); if (onTest) onTest(r, out.length - 1); return r.ok; };
    const run = async (name, q) => sql(Object.assign({ op: "run", sql: q, probe: t.probe }, await dbOf(name)));
    const probes = (t.probe || "").split(";").map((s) => /\bfrom\s+([\w]+)/i.exec(s)).filter(Boolean).map((m) => `\`${m[1]}\` кестесі`);
    let g;
    try { g = await run(t.db, code); } catch (e) { g = { sets: [], err: { msg: e.message, stop: true } }; }
    if (g.err) { put("Сұрау қатесіз орындалады", g.err.stop ? stopText(g.err.msg) : `${g.err.line ? g.err.line + "-жол. " : ""}\`${g.err.msg}\``, g.err); return { tests: out, ok: false, ran: g }; }
    if (!code.replace(/--[^\n]*|\/\*[\s\S]*?\*\//g, "").trim()) { put("Сұрау жазылған", "Әзірге сұрау жоқ."); return { tests: out, ok: false, ran: g }; }
    put("Сұрау қатесіз орындалады", "");
    const w = await run(t.db, ref);
    if (t.probe) put("Кестелердің соңғы күйі дұрыс", differ(g.probe || [], w.probe || [], t, probes)); else put("Нәтиже дұрыс", differLast(g.sets, w.sets, t));
    if (t.db2 && out.every((x) => x.ok)) {
      let msg;
      try { const g2 = await run(t.db2, code), w2 = await run(t.db2, ref); msg = g2.err ? `Басқа деректе қате шықты: \`${g2.err.msg}\`` : t.probe ? differ(g2.probe || [], w2.probe || [], t, probes) : differLast(g2.sets, w2.sets, t); if (msg && !g2.err) msg = `Дерек өзгергенде жауап дұрыс болмай қалды. ${msg} Жауапты қолмен жазып қоймадың ба?`; } catch (e) { msg = stopText(e.message); }
      put("Дерек өзгерсе де дұрыс жұмыс істейді", msg);
    }
    return { tests: out, ok: out.every((x) => x.ok), ran: g };
  }
  const stopText = (m) => (m === "timeout" ? "Сұрау 5 секундта бітпеді, сондықтан тоқтатылды. Рекурсия тоқтайтын шарт бар ма, JOIN шарты жазылған ба?" : m === "load" ? "SQL қозғалтқышы жүктелмеді. Интернетті тексеріп, қайта бас." : m);

  // ---------------------------------------------------------------- қателер туралы мәтін
  const explain = (o) => (window.AO17WebLabErr ? window.AO17WebLabErr.explain(o) : "");
  function deadText(m, loops) {   // цикл не функция сақшысы тоқтатты
    const at = loops[m.id];
    return m.id < 0 ? { msg: "Бағдарлама 2 секундтан ұзақ істеді, сондықтан тоқтатылды.", why: "Функция өзін тым көп рет шақырып тұр. Рекурсияның тоқтау шартын және шақыру санын тексер." }
      : { at: at && { f: at.f, l: at.l }, msg: m.why === "count" ? `Цикл тоқтатылды: ол миллиондаған рет айналып кетті.` : `Цикл тоқтатылды: ол 2 секундтан ұзақ айналды.`, why: "Циклдің шарты қашан жалған болады? Айнымалы әр айналғанда сол шартқа жақындауы керек, мысалы `i++` түсіп қалмады ма?" };
  }

  // ---------------------------------------------------------------- тексеру: web, js, ts, react
  const shared = (files, only) => Object.fromEntries(files.filter((f) => !only || !f.ro).map((f) => [f.n, B().bare(f.n, f.c)]));
  /** types блогының қателерін оқушыға түсінікті сөйлемге айналдырады: түсініктеме жолы сол жағдайдың атауы болады. */
  function typeTests(types, block) {
    const L = block.split("\n"), up = (n) => { for (let i = n - 1; i >= 0 && i > n - 5; i--) { const m = /^\s*\/\/\s*(?!@ts)(.+)$/.exec(L[i]); if (m) return m[1].trim(); if (L[i].trim() && !/^\s*\/\/\s*@ts/.test(L[i])) break; } return ""; };
    return types.slice(0, 3).map((d) => { const s = up(d.line - 1), code = (L[d.code === 2578 ? d.line : d.line - 1] || "").trim().slice(0, 90); return `${s ? s + ". " : ""}${d.code === 2578 ? `TypeScript мына жолда қате табуы керек еді, бірақ типтер оны өткізіп жіберді: \`${code}\`` : d.code === 2344 ? (s ? "Тип күткендегідей емес." : `Тип күткендегідей емес: \`${code}\``) : `\`${code}\` жолында: ${explain({ code: d.code, msg: d.msg }) || "`" + d.msg.split("\n")[0] + "`"}`}`; });
  }
  let turn = 0;
  /** t - тапсырма дерегі, files - тексерілетін файлдар. onTest(нәтиже, орны) әр тексеруден кейін. Қайтарады {ok, tests, errs, stop}. */
  async function grade(t, files, onTest, alive = () => true) {
    if (t.kind === "sql") return gradeSql(t, files.filter((f) => f.l === "sql").map((f) => f.c).join("\n"), onTest);
    await Promise.all([needs(files, t.kind), lib("lz"), lib("err").catch(() => {})]);
    const tests = [], errs = [], tsKind = files.some((f) => /\.tsx?$/.test(f.n)), pre = [];
    if (tsKind) {
      const main = files.filter((f) => /\.tsx?$/.test(f.n) && !f.ro)[0];
      pre.push(async () => {
        const r = await tsCall({ op: "check", files: files.map((f) => ({ n: f.n, c: f.c })), react: isReact(files, t.kind), types: t.types, main: main && main.n }, 40000);
        const out = [{ n: "Типтерде қате жоқ", ok: !r.diags.length, msg: r.diags.length ? r.diags.slice(0, 2).map((d) => `${d.file}, ${d.line}-жол. ${explain({ code: d.code, msg: d.msg }) || "`" + d.msg.split("\n")[0] + "`"}`).join("\n") : "", diags: r.diags }];
        if (t.types) { const bad = r.types.length ? typeTests(r.types, t.types) : []; out.push({ n: "Типтер талапқа сай", ok: !bad.length, msg: bad.join("\n") }); }
        return out;
      });
    }
    const first = tsKind ? (t.types ? 2 : 1) : 0;
    for (let i = 0; i < first; i++) tests.push(null);
    const put = (i, r) => { tests[i] = r; if (onTest) onTest(r, i); };
    const types = pre.length ? pre[0]().then((rs) => rs.forEach((r, i) => put(i, r)), (e) => { for (let i = 0; i < first; i++) put(i, { n: i ? "Типтер талапқа сай" : "Типтерде қате жоқ", ok: false, msg: e.message === "load" ? "TypeScript жүктелмеді. Интернетті тексеріп, қайта бас." : `Типтер тексерілмеді: ${e.message}`, infra: true }); }) : null;
    const built = B().build({ kind: t.kind, files, mode: "test", limit: 1500, db: t.db && t.kind !== "sql" ? t.db : "" });
    built.errors.forEach((e) => errs.push({ at: { f: e.f, l: e.l }, msg: e.msg }));
    const src = shared(files, true), all = shared(files), jobs = (t.tests || []).map((x, i) => ({ i: i + first, n: x.n, w: x.w || t.w || 1024, p: B().prepTest(x.c) }));
    jobs.forEach(() => tests.push(null));
    const W = (n) => Math.max(200, Math.min(2400, n | 0));
    const groups = [], calm = {};
    jobs.forEach((j) => { if (j.p.passive) { if (!calm[j.w]) groups.push((calm[j.w] = [j])); else calm[j.w].push(j); } else groups.push([j]); });
    const box = backstage(), live = new Set();
    /** Бір терезе: оқушы коды жаңадан іске қосылады, содан кейін тексерулер кезекпен жүреді. */
    const one = (g, store, part) => new Promise((done) => {
      let k = 0, timer = 0, over = false;
      const end = (v) => { if (over) return; over = true; clearTimeout(timer); live.delete(S); S.kill(); done(v); };
      const watch = (ms) => { clearTimeout(timer); timer = setTimeout(() => { for (; k < g.length; k++) put(g[k].i, { n: g[k].n, ok: false, msg: "Код жауап бермеді: бағдарлама ұзақ істеп қалды.", hang: true }); end(); }, ms); };
      const next = () => { if (!alive()) return end(); if (k >= g.length) return end(); watch(9000); S.send({ t: "test", id: k, code: g[k].p.parts[part], files: src, all }); };
      const S = sandbox(built, { box, hidden: true, width: W(g[0].w), height: 768, store, db: t.db, title: "Тексеру терезесі", on(m) {
        if (over) return;
        if (m.t === "log") { for (const x of Array.isArray(m.l) ? m.l : []) if (x.k === "err" && errs.length < 5 && !errs.some((e) => e.msg === x.msg)) errs.push({ at: x.at, msg: String(x.msg || "").slice(0, 600) }); } else if (m.t === "dead") { const d = deadText(m, built.loops); if (!errs.some((e) => e.stop)) errs.unshift(Object.assign({ stop: true }, d)); for (; k < g.length; k++) put(g[k].i, { n: g[k].n, ok: false, msg: d.msg }); end(); } else if (m.t === "gone") { for (; k < g.length; k++) put(g[k].i, { n: g[k].n, ok: false, msg: "Бет басқа мекенжайға өтіп кетті." }); end(); } else if (m.t === "res") {
          const x = g[k], r = { n: x.n, ok: m.ok === true, msg: String(m.msg || "").slice(0, 700), kind: String(m.kind || ""), out: String(m.out || "") };
          if (part < x.p.parts.length - 1) { if (m.kind === "error" || m.kind === "syntax" || (m.msg && !m.ok)) { put(x.i, r); return end(); } setTimeout(() => { const st = S.store; end({ store: st }); }, 0); return; }
          put(x.i, r);
          k++;
          next();
        }
      } });
      live.add(S);
      next();
    });
    const lane = line(3);
    await Promise.all(groups.map((g) => new Promise((ok) => lane(async (free) => {
      try {
        if (alive()) { let st = {}; for (let p = 0; p < g[0].p.parts.length; p++) { const r = await one(g, st, p); if (!r || !r.store) break; st = r.store; } }
      } finally { free(); ok(); }
    }))));
    await types;
    return { ok: tests.every((x) => x && x.ok), tests, errs, stop: !alive(), notes: built.notes };
  }

  // ---------------------------------------------------------------- зертхана: бір мысал не бір тапсырма
  const KINDS = { web: "page", react: "page", js: "console", ts: "console", sql: "table" };
  const WIDTHS = [["Телефон", 360], ["Планшет", 768], ["Компьютер", 1200]];
  const isTouch = matchMedia("(pointer: coarse)");
  let uid = 0;
  /** Беттегі зертхана. spec: {id, mode: live | task | predict | free, kind, view, files: [{n, c, s, ro}], …}. */
  function lab(host, spec) {
    const L = { spec, id: spec.id, uid: ++uid, turn: 0, page: "", box: null, frame: null, old: null, ed: null, touched: false, near: false, ran: false, width: spec.w && spec.w < 700 ? spec.w : 0, store: {}, cur: 0, open: false };
    const kind = spec.kind, view = spec.view || KINDS[kind] || "page", isSql = kind === "sql", task = spec.mode === "task";
    L.view = view;
    L.files = spec.files.map((f) => ({ n: f.n, l: f.l || extOf(f.n), s: f.s, c: f.c ?? f.s, ro: !!f.ro }));
    L.home = task ? Math.max(0, L.files.findIndex((f) => !f.ro)) : 0;   // тапсырма оқушы жазатын файлдан ашылады
    L.cur = L.home;
    const id = "wdl" + L.uid, box = (L.box = el("div", "wdl"));
    Object.assign(box.dataset, { kind, view, mode: spec.mode, pane: "code" });
    if (spec.title) { box.setAttribute("role", "group"); box.setAttribute("aria-label", spec.title); }

    // --- файл қойындылары мен код
    const top = el("div", "wdl-top"), tabs = el("div", "wdl-tabs"), tools = el("div", "wdl-tools"), code = el("div", "wdl-code"), st = el("pre", "wdl-st"), stc = el("code");
    st.append(stc);
    code.append(st);
    code.id = id + "c";
    const many = () => L.files.length > 1;
    function drawTabs() {
      tabs.innerHTML = "";
      if (many()) { tabs.setAttribute("role", "tablist"); tabs.setAttribute("aria-label", "Файлдар"); code.setAttribute("role", "tabpanel"); } else { tabs.removeAttribute("role"); tabs.removeAttribute("aria-label"); code.removeAttribute("role"); code.removeAttribute("aria-labelledby"); }
      L.files.forEach((f, i) => {
        const b = el(many() ? "button" : "span", "wdl-tab", `${esc(f.n)}${f.ro ? '<small>дайын</small>' : ""}`);
        if (many()) {
          b.type = "button"; b.id = `${id}t${i}`;
          b.setAttribute("role", "tab"); b.setAttribute("aria-controls", code.id);
          b.addEventListener("click", () => openFile(i, true));
          b.addEventListener("keydown", (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d && e.key !== "Home" && e.key !== "End") return; e.preventDefault(); const n = e.key === "Home" ? 0 : e.key === "End" ? L.files.length - 1 : (i + d + L.files.length) % L.files.length; openFile(n); tabs.children[n].focus(); });
        }
        tabs.append(b);
      });
      markTab();
    }
    const markTab = () => [...tabs.children].forEach((b, i) => { const on = i === L.cur; b.classList.toggle("on", on); if (many()) { b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; if (on) code.setAttribute("aria-labelledby", b.id); } });
    function openFile(i, focus) {
      if (!L.files[i]) return;
      L.cur = i;
      markTab();
      if (L.ed) { L.ed.open(i); if (focus && !isTouch.matches) L.ed.focus(); } else drawCode();
      if (L.onfile) L.onfile(i);
    }
    const drawCode = () => { stc.innerHTML = paint(L.files[L.cur].c, L.files[L.cur].n); };
    L.redraw = () => { drawTabs(); if (L.cur >= L.files.length) L.cur = 0; markTab(); if (L.ed) L.ed.reset(L.files, L.cur); else drawCode(); };

    // --- нәтиже: бет, консоль, кесте
    const res = el("div", "wdl-res"), bar = el("div", "wdl-rbar"), pageBox = el("div", "wdl-page"), con = el("div", "wdl-con"), conList = el("div", "wdl-lines"), table = el("div", "wdl-table"), book = el("div", "wdl-book"), goal = el("div", "wdl-goal");
    const label = el("span", "wdl-rl", isSql ? "Нәтиже" : view === "console" ? "Консоль" : "Нәтиже"), address = el("span", "wdl-addr");
    bar.append(label);
    res.setAttribute("role", "region");
    res.setAttribute("aria-label", view === "console" ? "Консоль" : "Нәтиже");
    con.append(...(view === "console" ? [conList] : [el("div", "wdl-ch", "Консоль"), conList]));
    conList.tabIndex = 0;
    conList.setAttribute("role", "region");
    conList.setAttribute("aria-label", "Консоль жолдары");
    goal.hidden = true;
    let sizeBox = null;
    // ені ауысатын батырмалар тапсырмада, код алаңында және ені маңызды мысалда ғана: қалған жерде артық
    const byWidth = spec.mode === "task" || spec.mode === "free" || spec.w || L.files.some((f) => /@media|@container|\d(?:vw|cqi|cqw)\b|clamp\(|auto-fi[lt]|flex-wrap|srcset|<picture|matchMedia|innerWidth/.test(f.s));
    if (!isSql && view !== "console") {
      bar.append(address);
      sizeBox = el("div", "wdl-sizes");
      sizeBox.setAttribute("role", "group");
      sizeBox.setAttribute("aria-label", "Экранның ені");
      WIDTHS.forEach(([n, w]) => { const b = button("wdl-size", "", n); b.dataset.w = w; b.title = `${w} px`; b.addEventListener("click", () => { L.width = L.width === w ? 0 : w; fit(); }); sizeBox.append(b); });
      if (byWidth) bar.append(sizeBox);
    }
    res.append(bar, ...(isSql ? [table, book] : view === "console" ? [con] : [pageBox, con]), goal);
    if (view === "page") con.hidden = true;
    /** Беттің <title> мәтіні нәтиже үстінде тұрады, браузер қойындысындағыдай. */
    const name = (t) => { if (view === "console") return; const x = String(t || "").replace(/\s+/g, " ").trim().slice(0, 80); label.textContent = x || "Нәтиже"; label.classList.toggle("is-title", !!x); label.title = x ? "Беттің <title> мәтіні" : ""; if (!L.width) address.textContent = L.page && L.page !== "index.html" ? L.page : ""; };

    // --- SQL: дерекқордың кестелері қолдың астында, алғашқы жолдарын да көруге болады
    const bookB = isSql && button("wdl-size", "", "Кестелер");
    book.hidden = true;
    if (bookB) { bookB.setAttribute("aria-pressed", "false"); bookB.addEventListener("click", () => tables(book.hidden)); bar.append(bookB); }
    async function tables(on) {
      book.hidden = !on;
      table.hidden = on;
      bookB.setAttribute("aria-pressed", String(on));
      const db = spec.db || "bos";
      if (!on || book.dataset.db === db) return;
      book.dataset.db = db;
      book.innerHTML = "";
      let T;
      try { T = schemaOf((await dbOf(db)).db); } catch (e) { delete book.dataset.db; book.append(el("p", "wdl-note", "Дерекқор жүктелмеді. Интернетті тексеріп, қайта бас.")); return; }
      if (!T.length) { book.append(el("p", "wdl-note", "Дерекқор бос: кестені өзің құрасың.")); return; }
      T.forEach((t) => {
        const b = el("button", "wdl-tb", `<b>${esc(t.n)}</b><span>${t.cols.map((c) => `${esc(c.n)}${c.fk ? ` → ${esc(c.fk)}` : ""}`).join(", ")}</span>`), rows = el("div", "wdl-table");
        b.type = "button";
        b.setAttribute("aria-expanded", "false");
        rows.hidden = true;
        b.addEventListener("click", async () => {
          rows.hidden = !rows.hidden;
          b.setAttribute("aria-expanded", String(!rows.hidden));
          if (rows.hidden || rows.childElementCount) return;
          try { drawSets(rows, (await sql(Object.assign({ op: "run", sql: `SELECT * FROM "${t.n}" LIMIT 5; SELECT count(*) AS n FROM "${t.n}"` }, await dbOf(db)))).sets.slice(0, 1)); } catch (e) { rows.append(el("p", "wdl-note", stopText(e.message))); return; }
          const all = rows.querySelector(".wdl-n");
          if (all) all.textContent = "Алғашқы жолдары";
        });
        book.append(b, rows);
      });
    }
    L.tables = tables;

    // --- батырмалар
    const acts = el("div", "wdl-acts"), runB = button("wdl-b run", "run", "Іске қосу"), checkB = task && button("wdl-b check", "check", "Тексеру"), resetB = button("wdl-b quiet reset", "reset", "Бастапқы күй"), fullB = button("wdl-ic", "full", "", "Толық экран");
    runB.title = "Ctrl + Enter";
    fullB.setAttribute("aria-pressed", "false");
    const targetB = task && spec.target !== false && button("wdl-b quiet", "aim", "Күтілетін нәтиже");
    if (targetB) targetB.setAttribute("aria-expanded", "false");
    acts.append(runB, ...(checkB ? [checkB] : []), ...(targetB ? [targetB] : []), resetB);
    tools.append(fullB);
    top.append(tabs, tools);
    const sw = el("div", "wdl-sw");   // телефонда: Код | Нәтиже
    sw.setAttribute("role", "group");
    sw.setAttribute("aria-label", "Не көрсету керек");
    [["code", "Код"], ["res", "Нәтиже"]].forEach(([k, n]) => { const b = button("", "", n); b.dataset.pane = k; b.setAttribute("aria-pressed", String(k === "code")); b.addEventListener("click", () => pane(k)); sw.append(b); });
    const pane = (k) => { box.dataset.pane = k; qsa("button", sw).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.pane === k))); if (k === "res") fit(); else if (L.ed) L.ed.measure(); };
    const grid = el("div", "wdl-grid"), ask = el("div", "wdl-ask"), say = el("p", "wdl-say");
    ask.hidden = true;
    say.setAttribute("role", "status");
    grid.append(code, res);
    box.append(top, sw, grid, acts, ask, say);
    host.append(box);
    Object.assign(L, { host, code, res, pageBox, acts, tools, tabs, say, pane, openFile, conList, resetB, runB });

    // --- терезенің көлемі: таңдалған ен тар орынға сыймаса, кішірейтіліп көрсетіледі
    let tall = spec.h || 0;
    function fit() {
      if (!sizeBox) return;
      const room = pageBox.clientWidth;
      qsa("button", sizeBox).forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.w === L.width)));
      const w = L.width || room, k = room && w > room ? room / w : 1;
      box.classList.toggle("is-sized", !!L.width);
      const min = L.width ? Math.min(560, Math.max(240, (L.width < 700 ? 480 : 420) * k)) : 0;
      for (const f of [L.frame, L.old]) {
        if (!f) continue;
        const h = Math.max(min, pageBox.clientHeight || 0);
        Object.assign(f.el.style, L.width ? { width: w + "px", height: h / k + "px", transform: k < 1 ? `scale(${k})` : "", left: k < 1 ? "0" : Math.max(0, (room - w) / 2) + "px" } : { width: "", height: "", transform: "", left: "" });
      }
      pageBox.style.minHeight = Math.max(min, height()) + "px";
      address.textContent = L.width ? `${L.width} px${k < 0.99 ? `, ${Math.round(k * 100)}%` : ""}` : L.page && L.page !== "index.html" ? L.page : "";
    }
    const height = () => (spec.h ? spec.h : Math.min(box.classList.contains("is-full") ? 900 : 460, Math.max(spec.mode === "live" || spec.mode === "predict" ? 56 : 200, tall)));
    L.fit = fit;
    if (window.ResizeObserver && sizeBox) new ResizeObserver(() => fit()).observe(pageBox);

    // --- консоль жолдары
    let lines = 0;
    function clearCon() { conList.innerHTML = ""; lines = 0; if (view === "page") con.hidden = true; conList.classList.add("empty"); }
    const place = (at) => { if (!at || !L.files.some((f) => f.n === at.f)) return null; const b = button("wdl-at", "", `${at.f}${at.l ? ":" + at.l : ""}`, `${at.f} файлының ${at.l || 1}-жолына өту`); b.addEventListener("click", () => L.goto(at.f, at.l, at.c)); return b; };
    function print(x) {
      if (lines > 800) return;
      lines++;
      con.hidden = false;
      conList.classList.remove("empty");
      const k = String(x.k), r = el("div", "wdl-ln is-" + k.replace(/\W/g, ""));
      if (x.g) r.style.paddingLeft = 12 + Math.min(6, x.g | 0) * 16 + "px";
      if (k === "table" && Array.isArray(x.rows)) {
        const t = el("div", "wdl-ctab");
        t.tabIndex = 0;
        t.setAttribute("role", "group");
        t.setAttribute("aria-label", "console.table кестесі");
        t.innerHTML = `<table><thead><tr>${x.head.map((c) => `<th scope="col">${esc(c)}</th>`).join("")}</tr></thead><tbody>${x.rows.map((c) => `<tr>${c.map((v) => `<td>${esc(v)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
        r.append(t);
      } else {
        const p = el("div", "wdl-tx");
        if (k === "net") { const s = +x.status || 0; p.append(el("b", s >= 400 ? "bad" : "ok", String(s))); }
        for (const [c, s] of Array.isArray(x.p) ? x.p.slice(0, 3000) : []) { const n = el("span", c ? "wc-" + String(c).replace(/\W/g, "") : ""); n.textContent = String(s); p.append(n); }
        r.append(p);
        const a = place(x.at);
        if (a) r.append(a);
        const plain = (Array.isArray(x.p) ? x.p : []).map((y) => y[1]).join(""), why = x.why || (k === "err" ? explain({ msg: x.msg || plain }) : (k === "error" || k === "warn") && isReact(L.files, kind) ? explain({ msg: plain }) : "");
        if (why) r.append(el("p", "wdl-why", md(why)));
      }
      const stick = conList.scrollHeight - conList.scrollTop - conList.clientHeight < 40;
      conList.append(r);
      if (stick) conList.scrollTop = conList.scrollHeight;
    }
    const note = (s) => print({ k: "note", p: [["", s]] });
    L.print = print;
    L.note = note;
    L.goto = (file, l, c) => { const i = L.files.findIndex((f) => f.n === file); if (i < 0) return; pane("code"); edit(() => { openFile(i); L.ed.goto(l || 1, c || 0); }); };

    // --- іске қосу
    const status = (s) => { say.textContent = s || ""; };
    const busy = (on, text) => { runB.disabled = false; box.classList.toggle("is-busy", on); if (text !== undefined) status(text); };
    const failLoad = (e, again) => {
      busy(false);
      const p = el("div", "wdl-fail", `<p>${esc(e && e.kz ? e.kz : "Құрал жүктелмеді. Интернет байланысын тексеріп, қайта көр. Бұрын ашылған беттер байланыссыз да жұмыс істейді.")}</p>`), b = button("wdl-b quiet", "reset", "Қайта көру");
      b.addEventListener("click", () => { p.remove(); again(); });
      p.append(b);
      qsa(".wdl-fail", box).forEach((x) => x.remove());
      acts.after(p);
    };
    function drop() { if (L.frame) L.frame.kill(); if (L.old) L.old.kill(); L.frame = L.old = null; }
    /** Терезені ашып, хабарларын консоль мен бетке таратады. */
    function openFrame(built, my, target) {
      const put = target || pageBox, hidden = !target && view === "console";
      if (!target) { if (L.old) L.old.kill(); L.old = L.frame; if (L.old) L.old.mute(); }
      const old = target ? null : L.old;
      let shown = false;
      const show = () => { if (shown) return; shown = true; S.el.classList.remove("wait"); if (old) old.kill(); if (L.old === old) L.old = null; };
      const S = sandbox(built, { box: hidden ? hush() : put, hidden, db: spec.db, store: target ? {} : L.store, title: target ? "Күтілетін нәтиже" : "Нәтиже беті", width: hidden ? 1024 : 0, height: hidden ? 768 : 0, on(m) {
        if (target) { if (m.t === "ready" || m.t === "size") target.style.height = Math.min(460, Math.max(80, +m.h || 0)) + "px"; return; }
        if (my !== L.turn) return;
        if (m.t === "log") (Array.isArray(m.l) ? m.l : []).forEach(print);
        else if (m.t === "clear") clearCon();
        else if (m.t === "store") L.store = S.store;
        else if (m.t === "title") name(m.s); else if (m.t === "ready") { tall = Math.min(3000, +m.h || 0); name(m.title); show(); fit(); busy(false); if (L.onready) L.onready(m); } else if (m.t === "size") { tall = Math.min(3000, +m.h || 0); fit(); } else if (m.t === "dead") { const d = deadText(m, built.loops); show(); busy(false); print({ k: "err", p: [["", d.msg]], at: d.at, why: d.why }); status("Бағдарлама тоқтатылды."); } else if (m.t === "nav") { L.page = String(m.page || L.page); run("nav").then(() => { if (m.hash && L.frame) L.frame.send({ t: "hash", hash: String(m.hash).slice(1) }); }); } else if (m.t === "sent") {
          const data = `${String(m.method)} ${String(m.action || L.page || "осы бет")}${m.q ? "\n" + String(m.q).replace(/&/g, "\n") : ""}`;
          run("nav").then(() => note(`Форма жіберілді: ${data}\nБраузер формадағы деректі сервермен бөлісіп, бетті қайта ашады. JavaScript-пен өңдесең, оқиғаны preventDefault() арқылы тоқтат.`));
        } else if (m.t === "gone") { note("Код бетті басқа мекенжайға апармақ болды. Құмсалғышта басқа сайт ашылмайды, нәтиже қайта салынды."); run("nav"); }
      } });
      if (target) return S;
      L.frame = S;
      if (!hidden) { S.el.classList.add("wait"); setTimeout(show, 900); }
      setTimeout(() => { if (my === L.turn) busy(false); }, 1500);
      return S;
    }
    let hushBox = null;
    const hush = () => { if (!hushBox) { hushBox = el("div", "wdl-hush"); hushBox.setAttribute("aria-hidden", "true"); box.append(hushBox); } return hushBox; };

    async function run(why) {
      const my = ++L.turn, byHand = why === "hand";
      const files = L.files.map((f) => ({ n: f.n, l: f.l, c: f.c, ro: f.ro }));
      L.ran = true;
      if (why !== "nav") { L.page = ""; if (byHand) L.store = {}; }
      busy(true, byHand ? "Орындалып жатыр…" : "");
      if (byHand) pane("res");
      if (isSql) { if (byHand) tables(false); return runSql(files, my, byHand); }
      try { await needs(files, kind); } catch (e) { if (my === L.turn) failLoad(e, () => run(why)); return; }
      lib("err").catch(() => {});
      if (my !== L.turn) return;
      const built = B().build({ kind, files, page: L.page, mode: "view", db: spec.db || "" });
      if (built.errors.length) await lib("err").catch(() => {});
      if (my !== L.turn) return;
      L.built = built;
      clearCon();
      const typed = files.some((f) => /\.tsx?$/.test(f.n));
      if (typed) typeLines(files, my, built);
      (typed ? built.errors.filter((e) => !/^SyntaxError/.test(e.msg)) : built.errors).forEach((e) => print({ k: "err", p: [["", e.msg]], msg: e.msg, at: { f: e.f, l: e.l } }));
      built.notes.forEach(note);
      openFrame(built, my);
      if (byHand) status("Орындалды.");
    }
    /** TypeScript: тип қателері консольдің басында тұрады, код бәрібір орындалады (tsc сияқты). */
    async function typeLines(files, my, built) {
      const wait = el("div", "wdl-ln is-note", '<div class="wdl-tx">Типтер тексеріліп жатыр…</div>');
      const slow = setTimeout(() => { if (my === L.turn) { con.hidden = false; conList.prepend(wait); } }, 350);
      let r = null, err = "";
      try { r = await tsCall({ op: "check", files: files.map((f) => ({ n: f.n, c: f.c })), react: isReact(files, kind) }, 40000); } catch (e) { err = e.message; }
      clearTimeout(slow);
      wait.remove();
      await lib("err").catch(() => {});
      if (my !== L.turn) return;
      const keep = [...conList.children], D = r ? r.diags : [];
      if (err) print({ k: "note", p: [["", err === "load" ? "TypeScript жүктелмеді, сондықтан типтер тексерілген жоқ. Код бәрібір орындалды." : `Типтер тексерілмеді: ${err}`]] });
      if (!D.length) built.errors.filter((e) => /^SyntaxError/.test(e.msg)).forEach((e) => print({ k: "err", p: [["", e.msg]], msg: e.msg, at: { f: e.f, l: e.l } }));
      D.slice(0, 8).forEach((d) => print({ k: "err", p: [["wt", `TS${d.code} `], ["", d.msg]], msg: "", at: { f: d.file, l: d.line, c: d.col }, why: explain({ code: d.code, msg: d.msg }) }));
      if (D.length > 8) note(`Тағы ${D.length - 8} тип қатесі бар.`);
      [...conList.children].filter((x) => !keep.includes(x)).reverse().forEach((x) => conList.prepend(x));
      box.dataset.types = D.length ? "bad" : "ok";
    }
    async function runSql(files, my, byHand) {
      const text = files.filter((f) => f.l === "sql").map((f) => f.c).join("\n");
      let r;
      try { r = await sql(Object.assign({ op: "run", sql: text, probe: task ? spec.probe : "" }, await dbOf(spec.db))); } catch (e) { r = { sets: [], err: { msg: e.message, stop: true } }; }
      await lib("err").catch(() => {});
      if (my !== L.turn) return;
      busy(false);
      table.innerHTML = "";
      if (r.err && r.err.msg === "load") { failLoad({ kz: "SQL қозғалтқышы жүктелмеді. Интернет байланысын тексеріп, қайта көр." }, () => run("hand")); return; }
      drawSets(table, r.sets, r.err);
      if (!r.sets.length && !r.err && !byHand) tables(true);   // сұрау әлі жоқ: алдымен кестелерді көрсетеміз
      if (r.err) {
        const p = el("div", "wdl-ln is-err"), t = el("div", "wdl-tx");
        t.textContent = r.err.stop ? stopText(r.err.msg) : r.err.msg;
        p.append(t);
        const a = r.err.line && place({ f: files.find((f) => f.l === "sql").n, l: r.err.line });
        if (a) p.append(a);
        const why = r.err.stop ? "" : explain({ msg: r.err.msg, kind: "sql" });
        if (why) p.append(el("p", "wdl-why", md(why)));
        table.append(p);
      } else if (task && spec.probe && r.probe) { table.append(el("p", "wdl-sub", "Скрипттен кейінгі күйі")); drawSets(table, r.probe); }
      if (byHand) status(r.err ? "Сұрауда қате бар." : `Орындалды. ${r.sets.filter((x) => x.cols).map((x) => rowsWord(x.n)).join(", ")}`);
      if (L.onready) L.onready(r);
    }

    // --- редактор
    let wanted = [];
    function edit(then) {
      if (L.ed) { if (then) then(); return; }
      if (then) wanted.push(then);
      if (L.open) return;
      L.open = true;
      box.classList.add("is-opening");
      Promise.all([lib("edit"), lib("core"), lib("err").catch(() => {})]).catch(() => null).then((ok) => {
        if (!box.isConnected) return;
        box.classList.remove("is-opening");
        const o = { files: L.files, cur: L.cur, label: `${spec.title ? spec.title + ". " : ""}Код редакторы`, onchange: changed, onrun: () => run("hand"), oncheck: () => task && check(), ts: tsCall, react: () => isReact(L.files, kind), kind, spec, painter, sqlWords: SQLW, build: B, explain, tables: async () => schemaOf((await dbOf(spec.db)).db), lib, touch: isTouch };
        try { if (ok) L.ed = window.AO17WebLabEdit.create(L, code, o); } catch (e) { qsa(".cm-editor", code).forEach((x) => x.remove()); }
        const simple = !L.ed;
        if (simple) L.ed = plainEditor(L, code, o);   // толық редактор ашылмаса да, оқушы жұмысын жалғастырады
        st.hidden = true;
        box.classList.add("is-edit");
        if (simple) { got.edit = null; status("Толық редактор жүктелмеді, қарапайымы ашылды. Код бәрібір орындалады."); }
        wanted.splice(0).forEach((f) => f());
      });
    }
    L.edit = edit;
    let saveT = 0, autoT = 0;
    const dirty = () => (spec.starter ? L.files.length !== spec.starter.length || spec.starter.some((x) => !L.files.some((f) => f.n === x.n && f.c === x.s)) : L.files.some((f) => f.c !== f.s));
    const keep = () => { clearTimeout(saveT); saveT = 0; resetB.hidden = !dirty(); if (spec.save === false || !L.touched) return; saveDraft(L.id, dirty() || (L.extra && spec.db !== "bos") ? Object.assign(L.extra ? L.extra() : {}, Object.fromEntries(L.files.filter((f) => !f.ro).map((f) => [f.n, f.c]))) : null); };
    L.keep = keep;
    function changed(i, text) {
      L.files[i].c = text;
      L.touched = true;
      resetB.hidden = !dirty();
      clearTimeout(saveT);
      if (spec.save !== false) saveT = setTimeout(keep, 500);
      clearTimeout(autoT);
      // HTML мен CSS өзгерсе, бет өзі жаңарады; код (JS, TS, SQL) тек «Іске қосу» арқылы орындалады
      if (kind === "web" && view !== "console" && /^(html|css|svg)$/.test(L.files[i].l) && L.ran) autoT = setTimeout(() => run("auto"), 650);
      if (L.onchange) L.onchange(i);
    }
    window.addEventListener("pagehide", () => { if (saveT) keep(); });
    resetB.hidden = !dirty();

    // --- бастапқы күй: алдымен сұрайды
    function askReset() {
      if (!ask.hidden) { ask.hidden = true; return; }
      ask.innerHTML = `<p>Жазған кодың өшіп, бастапқы күйі қайтады.</p>`;
      const yes = button("wdl-b", "", "Иә, қайтар"), no = button("wdl-b quiet", "", "Жоқ, қалсын");
      yes.addEventListener("click", () => { ask.hidden = true; L.files.forEach((f) => { f.c = f.s; }); if (L.onreset) L.onreset(); L.touched = false; saveDraft(L.id, null); resetB.hidden = true; L.redraw(); clearTests(); run("auto"); status("Бастапқы күйге қайтты."); runB.focus(); });
      no.addEventListener("click", () => { ask.hidden = true; resetB.focus(); });
      ask.append(yes, no);
      ask.hidden = false;
      no.focus();
    }

    // --- толық экран: зертхана беттің үстіне шығады, терезе қайта жүктелмейді
    let state = null;
    function full(on) {
      if (box.classList.contains("is-full") === on) return;
      if (on && task && !state) {   // толық экранда тапсырманың шарты бірге көрінеді
        state = el("details", "wdl-state", "<summary>Тапсырманың шарты</summary><div></div>");
        for (const x of host.closest(".wd-task").children) if (!x.matches(".task-head, .wd-lab")) { const c = x.cloneNode(true); qsa("[id]", c).forEach((y) => y.removeAttribute("id")); c.removeAttribute("id"); state.lastChild.append(c); }
        state.open = innerWidth > 900;
        top.after(state);
      }
      if (state) state.hidden = !on;
      box.classList.toggle("is-full", on);
      document.documentElement.classList.toggle("wdl-lock", on);
      fullB.setAttribute("aria-pressed", String(on));
      fullB.innerHTML = icon(on ? "small" : "full");
      fullB.setAttribute("aria-label", on ? "Толық экраннан шығу" : "Толық экран");
      if (box.showPopover) { if (on) { box.setAttribute("popover", "manual"); box.showPopover(); } else { try { box.hidePopover(); } catch (e) { /* жабылып қойған */ } box.removeAttribute("popover"); } }
      if (on) box.addEventListener("keydown", trap); else box.removeEventListener("keydown", trap);
      setTimeout(() => { fit(); if (L.ed) L.ed.measure(); fullB.focus({ preventScroll: true }); if (!on) box.scrollIntoView({ block: "nearest" }); }, 30);
    }
    const trap = (e) => {
      if (e.key === "Escape" && !e.defaultPrevented && !(e.target.closest && e.target.closest(".cm-editor"))) { e.preventDefault(); full(false); return; }
      if (e.key !== "Tab" || e.defaultPrevented) return;
      const list = qsa("button,a[href],[tabindex],textarea,iframe,.cm-content", box).filter((x) => x.tabIndex >= 0 && !x.disabled && x.getClientRects().length), a = list[0], z = list[list.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    };
    L.full = full;

    // --- тексеру, кеңес, үлгі шешім
    let list = null, help = null, checking = 0;
    const clearTests = () => { if (list) { list.remove(); list = null; } };
    function drawTest(li, r) {
      li.className = r.ok ? "ok" : "bad";
      li.innerHTML = `<span class="wdl-m" aria-hidden="true">${r.ok ? "✓" : "✗"}</span><div><span class="sr-only">${r.ok ? "Өтті: " : "Өтпеді: "}</span>${md(r.n)}${!r.ok ? `<p>${md(r.msg || (r.kind === "error" || r.kind === "syntax" ? "Тексеру кезінде қате шықты." : "Бұл талап әзірге орындалмаған."))}</p>` : ""}${!r.ok && r.err && !r.err.stop ? `<p>${md(explain({ msg: r.err.msg, kind: "sql" }))}</p>` : ""}</div>`;
    }
    async function check() {
      const my = ++checking, files = L.files.map((f) => ({ n: f.n, l: f.l, c: f.c, ro: f.ro }));
      keep();
      clearTests();
      list = el("div", "wdl-tests", '<p class="wdl-sumup">Тексеріліп жатыр…</p><ol></ol>');
      const ol = list.querySelector("ol"), head = list.querySelector(".wdl-sumup"), mine = list;
      say.after(list);
      checkB.setAttribute("aria-busy", "true");
      status("Тексеріліп жатыр…");
      let r;
      const row = (i) => { while (ol.children.length <= i) ol.append(el("li", "wait", '<span class="wdl-m" aria-hidden="true">·</span><div>…</div>')); return ol.children[i]; };
      try { r = await grade(spec, files, (t, i) => { if (my === checking) drawTest(row(i), t); }, () => my === checking); } catch (e) {
        if (my !== checking) return;
        checkB.removeAttribute("aria-busy");
        clearTests();
        failLoad(e, check);
        return;
      }
      if (my !== checking || mine !== list) return;
      checkB.removeAttribute("aria-busy");
      r.tests.forEach((t, i) => t && drawTest(row(i), t));
      const good = r.tests.filter((x) => x && x.ok).length, infra = r.tests.some((x) => x && x.infra);
      head.textContent = r.ok ? "Бәрі дұрыс. Тапсырма орындалды!" : `Орындалған талап: ${good} / ${r.tests.length}`;
      list.classList.add(r.ok ? "is-ok" : "is-bad");
      if (!r.ok && r.errs && r.errs.length) {   // код қатемен тоқтаса, себебі бәрінен бұрын тұрады
        const e = r.errs[0], p = el("div", "wdl-ln is-err"), t = el("div", "wdl-tx"), why = e.why || explain({ msg: e.msg });
        t.textContent = e.msg;
        p.append(t);
        const a = place(e.at);
        if (a) p.append(a);
        if (why) p.append(el("p", "wdl-why", md(why)));
        head.after(p);
      }
      if (infra) return status("Тексеру толық өтпеді: интернетті тексер.");
      const was = recOf(L.id).ok, now = record(L.id, (x) => { x.n = Math.min(1e6, (x.n || 0) + 1); if (r.ok) x.ok = 1; });
      status(r.ok ? "Бәрі дұрыс. Тапсырма орындалды!" : `Орындалған талап: ${good}, барлығы: ${r.tests.length}.${(r.tests.find((x) => x && !x.ok) || {}).n ? " Бірінші орындалмағаны: " + r.tests.find((x) => x && !x.ok).n.replace(/[`*]/g, "") : ""}`);
      if (r.ok) { if (spec.after) list.append(el("div", "wdl-after", `<p>${md(spec.after)}</p>`)); if (!was) { K.celebrate(); K.logDay(1); } }
      drawHelp(now);
      if (r.ok && !was) document.dispatchEvent(new CustomEvent("ao17:weblab", { detail: { id: L.id, ok: true } }));
      const y = list.getBoundingClientRect();
      if (!box.classList.contains("is-full") && (y.top > innerHeight - 120 || y.top < 60)) list.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
      if (box.classList.contains("is-full")) list.scrollIntoView({ block: "nearest" });
    }
    L.check = check;
    let hints = 0;
    function drawHelp(rec) {
      if (!task) return;
      if (!help) { help = el("div", "wdl-help"); box.append(help); }
      const H = spec.hints || [], ready = rec.ok || (rec.n || 0) >= 3;
      if (!help.childElementCount) {
        const row = el("div", "wdl-hr"), hb = button("wdl-b quiet hint", "hint", ""), sb = button("wdl-b quiet sol", "eye", "Үлгі шешім"), box2 = el("ol", "wdl-hints"), sol = el("div", "wdl-sol");
        const name = () => { hb.querySelector("span").textContent = hints ? `Келесі кеңес (${hints} / ${H.length})` : `Кеңес (${H.length})`; hb.hidden = hints >= H.length || !H.length; };
        hb.append(el("span"));
        hb.addEventListener("click", () => { box2.append(el("li", "", md(H[hints++]))); name(); status("Кеңес: " + H[hints - 1].replace(/[`*]/g, "")); });
        name();
        sb.setAttribute("aria-expanded", "false");
        sb.addEventListener("click", () => { const on = sol.hidden; if (on && !sol.childElementCount) drawSolution(sol); sol.hidden = !on; sb.setAttribute("aria-expanded", String(on)); if (on && !recOf(L.id).ok) record(L.id, (x) => { x.s = 1; }); });
        sol.hidden = true;
        row.append(hb, sb, el("span", "wdl-lock-note", "Үлгі шешім тапсырма орындалғанда не үш рет тексергеннен кейін ашылады."));
        help.append(row, box2, sol);
      }
      help.querySelector(".sol").hidden = !ready;
      help.querySelector(".wdl-lock-note").hidden = ready;
    }
    function drawSolution(sol) {
      const list = spec.files.filter((f) => !f.ro && f.r !== undefined && f.r !== f.s);
      const show = list.length ? list : spec.files.filter((f) => !f.ro);
      sol.innerHTML = "<p>Бір дұрыс нұсқасы. Сенікі басқаша жазылса да, тексеруден өтсе - дұрыс.</p>";
      show.forEach((f) => {
        const w = el("figure", "wdl-solf", `<figcaption>${esc(f.n)}</figcaption>`), p = el("pre", "wdl-st"), c = button("wdl-ic", "copy", "", `${f.n} көшіру`);
        p.innerHTML = `<code>${paint(f.r ?? f.s, f.n)}</code>`;
        c.addEventListener("click", async () => { try { await navigator.clipboard.writeText(f.r ?? f.s); K.toast("Көшірілді"); } catch (e) { K.toast("Көшіру мүмкін болмады"); } });
        w.querySelector("figcaption").append(c);
        w.append(p);
        sol.append(w);
      });
      if (spec.after) sol.append(el("p", "", md(spec.after)));
    }

    // --- күтілетін нәтиже: үлгіден жасалған бет, консоль не кесте
    let goalS = null;
    async function target() {
      const on = goal.hidden;
      goal.hidden = !on;
      targetB.setAttribute("aria-expanded", String(on));
      if (!on) { if (goalS) goalS.kill(); goalS = null; goal.innerHTML = ""; fit(); return; }
      pane("res");
      goal.innerHTML = '<div class="wdl-rbar"><span class="wdl-rl">Күтілетін нәтиже</span></div>';
      const files = spec.files.map((f) => ({ n: f.n, l: f.l, c: f.r ?? f.s }));
      try {
        if (isSql) { const r = await sql(Object.assign({ op: "run", sql: files.filter((f) => f.l === "sql").map((f) => f.c).join("\n"), probe: spec.probe || "" }, await dbOf(spec.db))), t = el("div", "wdl-table"); drawSets(t, spec.probe ? r.probe || [] : r.sets); goal.append(t); return; }
        await needs(files, kind);
        const built = B().build({ kind, files, mode: "view", db: spec.db || "" });
        if (view === "console") {
          const c = el("div", "wdl-con"), ls = el("div", "wdl-lines"), h = hush();
          c.append(ls);
          goal.append(c);
          goalS = sandbox(built, { box: h, hidden: true, width: 1024, height: 768, db: spec.db, on(m) { if (m.t !== "log") return; for (const x of m.l) if (/^(log|info|warn|error|table|err)$/.test(x.k)) { const r = el("div", "wdl-ln"), p = el("div", "wdl-tx"); p.textContent = x.k === "table" ? x.rows.map((y) => y.join("  ")).join("\n") : x.p.map((y) => y[1]).join(""); r.append(p); ls.append(r); } } });
          setTimeout(() => { if (!ls.childElementCount && !goal.hidden) ls.innerHTML = '<div class="wdl-ln is-note"><div class="wdl-tx">Үлгі консольге ештеңе шығармайды: талап шарттың ішінде жазылған.</div></div>'; }, 1500);
        } else { const p = el("div", "wdl-page"); goal.append(p); if (L.width) p.style.maxWidth = L.width + "px"; goalS = openFrame(built, L.turn, p); }
      } catch (e) { goal.append(el("p", "wdl-note", "Күтілетін нәтиже ашылмады. Қайта басып көр.")); }
    }

    // --- оқиғалар
    runB.addEventListener("click", () => run("hand"));
    if (checkB) checkB.addEventListener("click", check);
    if (targetB) targetB.addEventListener("click", target);
    resetB.addEventListener("click", askReset);
    fullB.addEventListener("click", () => full(!box.classList.contains("is-full")));
    box.addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && !e.defaultPrevented) { e.preventDefault(); if (e.shiftKey && task) check(); else run("hand"); } });
    st.addEventListener("click", (e) => { if (getSelection().toString()) return; const at = lineAtPoint(st, e.clientY); edit(() => { L.ed.focus(); L.ed.goto(at, 0, true); }); });
    ["pointerenter", "touchstart"].forEach((t) => st.addEventListener(t, () => { if (!L.ed) lib("edit").catch(() => {}); }, { once: true, passive: true }));
    drawTabs();
    stc.textContent = L.files[L.cur].c;
    lib("lz").catch(() => {}).then(() => { if (!L.ed) drawCode(); });
    if (task) drawHelp(recOf(L.id));
    Object.assign(L, { run, drop, target, status, clearCon, fitNow: fit });
    /** Зертхананы біржола жабу (код алаңында жоба түрі ауысқанда). */
    L.stop = () => { L.turn++; checking++; clearTimeout(autoT); clearTimeout(saveT); saveT = 0; if (box.classList.contains("is-full")) full(false); drop(); if (goalS) goalS.kill(); if (L.ed && L.ed.destroy) L.ed.destroy(); [io, far].forEach((x) => x && x.unobserve(host)); labs.splice(labs.indexOf(L), 1); box.remove(); };
    /** Көрінуге жақындағанда іске қосылады, алыстағанда терезесі жабылады (телефонның жады босайды). */
    L.show = () => { L.near = true; if (L.asleep || !L.ran) { L.asleep = false; if (spec.auto !== false) boots(async (free) => { try { if (L.near && !L.frame) await run("auto"); await sleep(60); } finally { free(); } }); } if (task || spec.mode === "free") edit(); };
    L.hide = () => { L.near = false; if (!L.frame || box.contains(document.activeElement) || box.classList.contains("is-full")) return; if (view === "console") { drop(); return; } L.asleep = true; L.turn++; drop(); };
    labs.push(L);
    return L;
  }
  const lineAtPoint = (pre, y) => { const L = qsa(".wdl-l", pre); let i = L.findIndex((x) => x.getBoundingClientRect().bottom >= y); if (i < 0) i = L.length - 1; return i + 1; };
  const labs = [];

  function drawSets(box, sets, err) {
    if (!sets.length && !err) box.append(el("p", "wdl-note", "Сұрау әзірге жазылмаған."));
    const many = sets.filter((x) => x.cols).length > 1;
    let k = 0;
    sets.forEach((s) => {
      if (!s.cols) { box.append(el("p", "wdl-did", `${esc(s.did || "Сұрау")} орындалды${/^(INSERT|UPDATE|DELETE|REPLACE)$/.test(s.did) ? `: ${s.n} жол ${s.did === "INSERT" ? "қосылды" : s.did === "DELETE" ? "өшірілді" : "өзгерді"}` : ""}.`)); return; }
      k++;
      const max = 200, w = el("div", "wdl-set"), num = s.cols.map((_, i) => s.rows.length && s.rows.every((r) => r[i] === null || typeof r[i] === "number"));
      w.tabIndex = 0;
      w.setAttribute("role", "group");
      w.setAttribute("aria-label", `Сұрау нәтижесі${many ? `, ${k}-кесте` : ""}: ${rowsWord(s.n)}`);
      w.innerHTML = `<table><thead><tr>${s.cols.map((c, i) => `<th scope="col"${num[i] ? ' class="num"' : ""}>${esc(c)}</th>`).join("")}</tr></thead><tbody>${s.rows.slice(0, max).map((r) => `<tr>${r.map((v, i) => `<td${num[i] ? ' class="num"' : ""}>${v === null ? '<span class="null">NULL</span>' : v instanceof Uint8Array ? `<span class="null">BLOB, ${v.length} байт</span>` : esc(v)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
      box.append(w, el("p", "wdl-n", `${rowsWord(s.n)}${s.n > max ? `, алғашқы ${max} жолы көрсетілді` : ""}`));
    });
  }

  /** Толық редактор жүктелмегенде: кәдімгі мәтін өрісі. */
  function plainEditor(L, box, o) {
    const t = el("textarea", "wdl-plain");
    let cur = o.cur;
    Object.assign(t, { spellcheck: false, autocapitalize: "off", autocomplete: "off" });
    t.setAttribute("aria-label", o.label);
    const load = () => { t.value = o.files[cur].c; t.readOnly = !!o.files[cur].ro; t.rows = Math.min(30, Math.max(6, t.value.split("\n").length + 1)); };
    t.addEventListener("input", () => o.onchange(cur, t.value));
    box.append(t);
    load();
    return { open(i) { cur = i; load(); }, reset(files, i) { cur = i; load(); }, focus: () => t.focus(), measure() {}, goto(l) { const at = t.value.split("\n").slice(0, l - 1).join("\n").length + (l > 1 ? 1 : 0); t.focus(); t.setSelectionRange(at, at); }, marks() {} };
  }

  // ---------------------------------------------------------------- бет: мысал, болжау, тапсырма
  let data = null;
  const weekOf = (id) => (/^(w\d+)-/.exec(id) || [])[1];
  const loadWeek = (w) => K.loadScript(`assets/data/webdev-${w.slice(1)}.js`).then(() => (data = (window.CS50KZ_WEBDEV || {})[w] || { live: {}, tasks: {} }));
  const filesOf = (box) => qsa("pre[data-file]", box).map((p) => { const c = (p.querySelector("code") || p).textContent.replace(/\n$/, ""); return { n: p.dataset.file, l: extOf(p.dataset.file), s: c, c }; });
  const specOf = (x, mode) => ({ id: x.dataset.wd, mode, kind: x.dataset.kind || "web", view: x.dataset.view || "", h: +x.dataset.h || 0, w: +x.dataset.w || 0, db: x.dataset.db || "", error: x.dataset.error === "expected", files: filesOf(x), save: false });

  function live(fig) {
    const src = fig.querySelector(".wd-src");
    if (!src || fig.dataset.on) return;
    fig.dataset.on = "1";
    const s = specOf(fig, "live"), host = el("div", "wd-host"), L = lab(host, s);
    src.hidden = true;
    src.after(host);
    const e = button("wdl-b quiet tryit", "edit", "Өзгертіп көр");
    e.addEventListener("click", () => { L.pane("code"); L.edit(() => L.ed.focus()); });
    L.acts.querySelector(".run").after(e);
    watch(L, fig);
    return L;
  }
  function predict(box) {
    const src = box.querySelector(".wd-src"), fs = box.querySelector("fieldset"), why = box.querySelector(".wd-why");
    if (!src || !fs || box.dataset.on) return;
    box.dataset.on = "1";
    const s = Object.assign(specOf(box, "predict"), { auto: false }), host = el("div", "wd-host"), L = lab(host, s), right = fs.dataset.a, go = button("wdl-b check", "check", "Жауабымды тексеру"), out = el("p", "wdl-verdict");
    src.hidden = true;
    src.after(host);
    L.box.classList.add("is-closed");   // жауап бергенше нәтиже көрінбейді
    out.setAttribute("role", "status");
    go.disabled = true;
    fs.after(go, out);
    qsa("input", fs).forEach((r) => { r.checked = false; r.addEventListener("change", () => { go.disabled = false; }); });
    go.addEventListener("click", () => {
      const pick = qsa("input", fs).find((r) => r.checked);
      if (!pick) return;
      const ok = pick.value === right;
      qsa("label", fs).forEach((l) => { const r = l.querySelector("input"); r.disabled = true; if (r.value === right) l.classList.add("ok"); else if (r === pick) l.classList.add("bad"); });
      go.remove();
      out.className = "wdl-verdict " + (ok ? "ok" : "bad");
      out.textContent = ok ? "Дұрыс болжадың. Нәтижесі жоғарыда шықты." : "Басқаша болып шықты. Жоғарыдағы нәтижеге қара.";
      if (why) why.hidden = false;
      L.box.classList.remove("is-closed");
      s.auto = true;
      watch(L, box);
      L.run("auto").then(() => L.pane("res"));
      const e = button("wdl-b quiet tryit", "edit", "Өзгертіп көр");
      e.addEventListener("click", () => { L.pane("code"); L.edit(() => L.ed.focus()); });
      L.acts.querySelector(".run").after(e);
    });
    return L;
  }
  function task(sec) {
    const host = sec.querySelector(".wd-lab"), id = sec.dataset.wd, key = id.replace(/^w\d+-/, ""), t = data && data.tasks[key];
    if (!host || sec.dataset.on) return;
    if (!t) { host.innerHTML = '<p class="wdl-note">Бұл тапсырманың дерегі табылмады. Бетті жаңартып көр.</p>'; return; }
    sec.dataset.on = "1";
    host.textContent = "";
    const d = loadDraft(id), spec = Object.assign({}, t, { id, mode: "task", h: t.height || 0, target: t.kind === "sql" || (t.view || KINDS[t.kind]) !== "console" || t.files.some((f) => /console\.\w+\(/.test(f.r ?? f.s)) });
    spec.files = t.files.map((f) => Object.assign({}, f, { c: !f.ro && d && typeof d[f.n] === "string" ? d[f.n] : f.s }));
    const L = lab(host, spec);
    L.touched = !!d;
    done(sec, recOf(id).ok);
    watch(L, sec);
    return L;
  }
  function done(sec, ok) {
    const h = sec.querySelector(".task-head");
    if (h && ok && !h.querySelector(".wdl-done")) h.append(el("span", "wdl-done", `${icon("check")}<span>Орындалды</span>`));
    const all = qsa(".wd-task[data-wd]"), n = all.filter((x) => recOf(x.dataset.wd).ok).length, at = document.getElementById("exercises");
    if (!at || !all.length) return;
    let p = document.querySelector(".wdl-total");
    if (!p) { p = el("p", "wdl-total"); at.after(p); }
    p.innerHTML = `<span class="wdl-meter" aria-hidden="true"><i style="width:${Math.round((n / all.length) * 100)}%"></i></span><span>Орындалған тапсырма: ${n} / ${all.length}</span>`;
  }

  // ---------------------------------------------------------------- көрінуге жақын зертханалар ғана жұмыс істейді
  const seen = new WeakMap();
  let io = null, far = null;
  function watch(L, node) {
    seen.set(node, L);
    if (!window.IntersectionObserver) { L.show(); return; }
    if (!io) {
      io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) seen.get(e.target).show(); }), { rootMargin: "350px 0px" });
      far = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) seen.get(e.target).hide(); }), { rootMargin: "1400px 0px" });
    }
    io.observe(node);
    far.observe(node);
  }

  // ---------------------------------------------------------------- өзін-өзі тексеру: әр тапсырманың бастапқы коды өтпейді, үлгісі өтеді, мысалдар қатесіз ашылады
  /** Бір жобаны терезеде орындап, консолін қайтарады. */
  async function probe(s, ms = 900) {
    await Promise.all([needs(s.files, s.kind), lib("err").catch(() => {})]);
    const built = B().build({ kind: s.kind, files: s.files, mode: "test", db: s.db || "" }), errs = built.errors.map((e) => `${e.f}:${e.l} ${e.msg}`);
    return new Promise((ok) => {
      const out = { logs: [], errs, notes: built.notes };
      let S = null;
      const end = () => { clearTimeout(t); S.kill(); ok(out); };
      const t = setTimeout(end, 9000);
      S = sandbox(built, { box: backstage(), hidden: true, width: s.w || 800, height: 768, db: s.db, on(m) {
        if (m.t === "log") m.l.forEach((x) => { if (x.k === "err") errs.push(`${x.at ? x.at.f + ":" + x.at.l + " " : ""}${x.msg}`); else if (x.k === "note") out.notes.push(x.p.map((y) => y[1]).join("")); }); else if (m.t === "dead") { errs.push(deadText(m, built.loops).msg); setTimeout(end, 50); } else if (m.t === "ready") setTimeout(() => S.send({ t: "out", id: 1 }), ms); else if (m.t === "out") { out.logs = m.logs; end(); } else if (m.t === "gone") { errs.push("бет басқа мекенжайға өтті"); end(); }
      } });
    });
  }
  /** week: "w0" не 0. Беті ашық тұруы керек (мысалдар беттен оқылады). only - тек осы id. Нәтиже: әр мысал, болжау, тапсырма туралы жазба. */
  async function selftest(week, only) {
    const w = /^\d+$/.test(String(week)) ? "w" + week : String(week), D = await loadWeek(w), out = [], mine = (id) => id.startsWith(w + "-") && (!only || [].concat(only).some((x) => x === id || x === id.slice(w.length + 1)));
    const plain = (h) => { const d = el("div"); d.innerHTML = h.replace(/<br\s*\/?>/gi, "\n"); return d.textContent; };
    for (const x of qsa(".wd-live[data-wd], .wd-predict[data-wd]")) {
      const id = x.dataset.wd, t0 = performance.now();
      if (!mine(id)) continue;
      const s = specOf(x, "live"), isP = x.matches(".wd-predict"), r = { id, type: isP ? "predict" : "live", kind: s.kind, ok: true, notes: [] };
      try {
        if (s.kind === "sql") {
          const q = await sql(Object.assign({ op: "run", sql: s.files.map((f) => f.c).join("\n") }, await dbOf(s.db)));
          if (!!q.err !== s.error) { r.ok = false; r.msg = q.err ? `${q.err.line}-жол: ${q.err.msg}` : "қате күтілген еді, бірақ сұрау орындалды"; }
        } else {
          const o = await probe(s);
          r.notes = o.notes;
          if (s.files.some((f) => /\.tsx?$/.test(f.n))) (await tsCall({ op: "check", files: s.files.map((f) => ({ n: f.n, c: f.c })), react: isReact(s.files, s.kind) }, 60000)).diags.forEach((d) => o.errs.push(`${d.file}:${d.line} TS${d.code} ${d.msg}`));
          const loud = o.errs.concat(s.error ? o.logs.filter((l) => /^Uncaught|Error/.test(l)) : []);
          if (!isP && !s.error && o.errs.length) { r.ok = false; r.msg = o.errs.slice(0, 3).join(" | "); } else if (s.error && !loud.length) { r.ok = false; r.msg = "қате күтілген еді (@ error: expected), бірақ код қатесіз орындалды"; }
          if (isP && (s.view || KINDS[s.kind]) === "console") {
            const right = qsa("fieldset label", x)[+x.querySelector("fieldset").dataset.a], want = plain(right.querySelector("span").innerHTML).trim(), have = o.logs.join("\n").trim();
            const err = o.errs.map((e) => e.replace(/^\S+:\d+ /, ""));
            if (have !== want && !(err.length && (want === err[0] || err[0].startsWith(want)))) { r.ok = false; r.msg = `консольде ${JSON.stringify(have || err[0] || "")}, ал белгіленген жауап ${JSON.stringify(want)}`; }
          } else if (isP && o.errs.length && !s.error) r.notes = r.notes.concat(o.errs);
        }
      } catch (e) { r.ok = false; r.msg = String((e && e.message) || e); }
      r.ms = Math.round(performance.now() - t0);
      out.push(r);
    }
    for (const key of Object.keys(D.tasks)) {
      const id = `${w}-${key}`, t = D.tasks[key], t0 = performance.now(), r = { id, type: "task", kind: t.kind, ok: false, startFails: false, refPasses: false, tests: [] };
      if (!mine(id)) continue;
      try {
        const side = (k) => t.files.map((f) => ({ n: f.n, l: f.l, ro: f.ro, c: k === "r" ? f.r ?? f.s : f.s }));
        const a = await grade(t, side("s")), b = await grade(t, side("r"));
        r.startFails = !a.ok;
        r.refPasses = b.ok;
        const n = Math.max(a.tests.length, b.tests.length);
        for (let i = 0; i < n; i++) { const x = a.tests[i], y = b.tests[i]; r.tests.push({ n: (y || x || {}).n, start: !!(x && x.ok), ref: !!(y && y.ok), startMsg: x && !x.ok ? x.msg : "", refMsg: y && !y.ok ? y.msg || y.kind : "" }); }
        r.errs = (b.errs || []).map((e) => `${e.at ? e.at.f + ":" + e.at.l + " " : ""}${e.msg}`);
        r.notes = b.notes || [];
        r.ok = r.startFails && r.refPasses && !r.errs.length;
        if (!r.startFails) r.msg = "бастапқы код барлық тексеруден өтіп кетті"; else if (!r.refPasses) r.msg = "үлгі шешім өтпеді"; else if (r.errs.length) r.msg = "үлгі шешім жұмыс істегенде қате шығады: " + r.errs[0];
      } catch (e) { r.msg = String((e && e.message) || e); }
      r.ms = Math.round(performance.now() - t0);
      out.push(r);
    }
    return out;
  }

  // ---------------------------------------------------------------- басталуы
  /** Басқа бетке зертхана қою: spec = {id, kind, files: [{n, s}], view, w, h, db, mode: "free" | "live", title, save}. Қайтарғаны - басқару нысаны. */
  function mount(host, spec) {
    closeDoors();
    const s = Object.assign({ mode: "free", save: false }, spec);
    s.files = s.files.map((f) => ({ n: f.n, l: extOf(f.n), s: f.s ?? f.c ?? "", c: f.c ?? f.s ?? "", ro: f.ro }));
    const L = lab(host, s);
    watch(L, host);
    return L;
  }
  let ok;
  const ready = new Promise((r) => { ok = r; });
  async function start() {
    K = window.CS50KZ;
    if (!K) { ok(); return; }   // main.js жүктелмеген бет: зертхана ашылмайды, бірақ ready күтушіні тоқтатып қоймайды
    const L = qsa(".wd-live[data-wd]"), P = qsa(".wd-predict[data-wd]"), T = qsa(".wd-task[data-wd]"), alan = document.querySelector("[data-wd-alan], .wd-alan");
    if (L.length || P.length || T.length || alan) closeDoors();
    L.forEach(live);
    P.forEach(predict);
    if (alan) lib("alan").then(() => window.AO17WebLabAlan.start(alan)).catch(() => { alan.innerHTML = '<p class="wdl-note">Код алаңы ашылмады. Интернетті тексеріп, бетті жаңарт.</p>'; });
    if (T.length) {
      const w = weekOf(T[0].dataset.wd), load = () => loadWeek(w).then(() => { T.forEach(task); }).catch(() => {
        T.forEach((x) => { const h = x.querySelector(".wd-lab"), b = button("wdl-b quiet", "reset", "Қайта көру"); h.innerHTML = '<p class="wdl-note">Тапсырма жүктелмеді. Интернет байланысын тексер.</p>'; b.addEventListener("click", load); h.append(b); });
      });
      await load();
    }
    document.addEventListener("ao17:weblab", (e) => { const s = T.find((x) => x.dataset.wd === e.detail.id); if (s) done(s, true); });
    ok();
  }
  window.AO17WebLab = { ready, selftest, mount, labs, version: 1, _: { grade, paint, md, esc, el, button, icon, lib, loadDraft, saveDraft, needs, sql, dbOf, probe, line, extOf, get K() { return K; } } };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(start, 0)); else setTimeout(start, 0);
})();
