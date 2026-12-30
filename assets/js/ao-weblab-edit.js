/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
// «Веб-әзірлеу» зертханасының редакторы: CodeMirror 6 (assets/vendor/codemirror) баптауы, қазақша жазулар, автотолықтыру,
// қате белгілері, телефон пернетақтасының үстіндегі таңбалар қатары. Оқушы кодқа алғаш тигенде ғана жүктеледі (ao-weblab.js, edit()).
(() => {
  "use strict";
  const C = window.AO17CM, { EditorState, EditorView } = C;
  const extOf = (f) => (/\.([a-z]+)$/i.exec(f) || ["", ""])[1].toLowerCase();

  // ---------- Көрінісі: ашылғанға дейінгі <pre> қорабымен бірдей, сондықтан код секірмейді ----------
  const theme = EditorView.theme({
    "&": { backgroundColor: "var(--code-bg)", color: "var(--code-text)", fontSize: "var(--lab-fs)", isolation: "isolate" },
    "&.cm-focused": { outline: "none" },
    "&.cm-focused::after": { content: '""', position: "absolute", inset: "0", border: "3px solid var(--gold)", pointerEvents: "none", zIndex: "300" },   // жол нөмірлерінің үстінен де көрінеді
    ".cm-scroller": { fontFamily: "var(--mono)", fontVariantLigatures: "none", fontFeatureSettings: '"calt" 0, "liga" 0', lineHeight: "var(--lab-lh)", overflow: "auto" },
    ".cm-content, .cm-content:focus-visible": { padding: "10px 0", caretColor: "#ffd98a", outline: "none" },
    ".cm-line": { padding: "0 12px 0 10px" },
    ".cm-gutters": { backgroundColor: "var(--code-bg)", color: "var(--code-dim)", border: "0" },
    ".cm-lineNumbers .cm-gutterElement": { minWidth: "var(--lab-gut)", padding: "0 8px 0 0", boxSizing: "border-box", opacity: ".8" },
    ".cm-activeLine": { backgroundColor: "rgb(255 255 255 / .045)" },
    ".cm-activeLineGutter": { backgroundColor: "transparent", color: "var(--code-text)" },
    ".cm-cursor, .cm-dropCursor": { borderLeftColor: "#ffd98a", borderLeftWidth: "2px" },
    "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection": { backgroundColor: "rgb(201 162 74 / .34)" },
    "&.cm-focused .cm-matchingBracket": { backgroundColor: "rgb(201 162 74 / .3)", outline: "1px solid rgb(201 162 74 / .6)" },
    "&.cm-focused .cm-nonmatchingBracket": { backgroundColor: "rgb(255 110 100 / .3)" },
    ".cm-lintRange-error": { backgroundImage: "none", textDecoration: "underline wavy #ff8a80 1.5px", textUnderlineOffset: "4px" },
    ".cm-lintRange-warning": { backgroundImage: "none", textDecoration: "underline wavy #f5c542 1.5px", textUnderlineOffset: "4px" },
    ".cm-lintPoint-error:after": { borderBottomColor: "#ff8a80" },
    ".cm-lintPoint-warning:after": { borderBottomColor: "#f5c542" },
    ".cm-tooltip": { zIndex: "120", maxWidth: "min(460px, calc(100vw - 24px))", border: "1px solid var(--border)", borderRadius: "10px", backgroundColor: "var(--surface)", color: "var(--text)", boxShadow: "0 8px 28px rgb(20 10 0 / .28)", fontFamily: "var(--font)", overflow: "hidden" },
    ".cm-diagnostic": { padding: "9px 12px", borderLeft: "4px solid var(--bad)", fontSize: "14px", lineHeight: "1.45", whiteSpace: "pre-wrap", overflowWrap: "anywhere" },
    ".cm-diagnostic-warning": { borderLeftColor: "var(--gold)" },
    ".cm-diagnostic code": { fontSize: "13px" },
    ".cm-tooltip.cm-tooltip-autocomplete > ul": { maxHeight: "216px", fontFamily: "var(--mono)", fontSize: "14px" },
    ".cm-tooltip.cm-tooltip-autocomplete > ul > li": { display: "flex", alignItems: "center", gap: "10px", minHeight: "32px", padding: "4px 12px", color: "var(--text)" },
    ".cm-tooltip-autocomplete ul li[aria-selected]": { backgroundColor: "var(--accent) !important", color: "var(--on-accent) !important" },
    ".cm-completionDetail": { marginLeft: "auto", color: "inherit", opacity: ".78", fontStyle: "normal", fontFamily: "var(--font)", fontSize: "12.5px", overflow: "hidden", textOverflow: "ellipsis" },
    ".cm-completionMatchedText": { textDecoration: "none", fontWeight: "700" },
    ".cm-completionIcon": { display: "none" },
    ".cm-type": { padding: "8px 12px", fontFamily: "var(--mono)", fontSize: "13.5px", whiteSpace: "pre-wrap", overflowWrap: "anywhere" },
    ".cm-placeholder": { color: "var(--code-dim)" },
  }, { dark: true });
  const touch = EditorView.theme({ ".cm-tooltip.cm-tooltip-autocomplete > ul > li": { minHeight: "44px" } });
  const phrases = EditorState.phrases.of({ Completions: "Ұсыныстар", Diagnostics: "Қателер", "No diagnostics": "Қате жоқ", "Control character": "Басқару таңбасы", "Selection deleted": "Белгіленген мәтін өшірілді", close: "жабу", to: "-", unfold: "ашу", "folded code": "жиналған код" });

  // ---------- Автотолықтыру: JavaScript ----------
  const NAMES = "console document Math JSON Object Array String Number Boolean Date Map Set Promise RegExp Error Intl parseInt parseFloat isNaN fetch setTimeout setInterval clearTimeout clearInterval requestAnimationFrame structuredClone alert confirm prompt URL URLSearchParams FormData Event CustomEvent AbortController getComputedStyle matchMedia location history navigator crypto";
  let globals = null;
  function scope() {   // беттің өз атаулары мен сақталған кілттері көрінбейді: тек браузердің ортақ атаулары
    if (globals) return globals;
    const store = { getItem() {}, setItem() {}, removeItem() {}, clear() {}, key() {}, length: 0 };
    globals = { localStorage: store, sessionStorage: store };
    NAMES.split(" ").forEach((k) => { if (k in window) globals[k] = window[k]; });
    globals.window = Object.assign({ addEventListener() {}, innerWidth: 0, innerHeight: 0, scrollY: 0, scrollTo() {} }, globals);
    return globals;
  }
  // Айнымалының түрі белгісіз болса, ең жиі керек өрістер мен әдістер ұсынылады
  const MEMBERS = Object.entries({
    textContent: "элементтің мәтіні", innerHTML: "ішіндегі HTML", value: "өрістің мәні", checked: "жалауша қосулы ма", classList: "класс тізімі", style: "элемент стилі", dataset: "data- атрибуттары", id: "", href: "", src: "", disabled: "", hidden: "", children: "бала элементтер", parentElement: "сыртқы элемент", target: "оқиға болған элемент", key: "басылған перне",
    addEventListener: "оқиғаны тыңдау", removeEventListener: "", querySelector: "ішінен біреуін табу", querySelectorAll: "ішінен бәрін табу", closest: "сыртынан іздеу", matches: "", append: "соңына қосу", prepend: "басына қосу", before: "", after: "", remove: "өшіру", replaceChildren: "", setAttribute: "", getAttribute: "", focus: "", preventDefault: "әдепкі әрекетті тоқтату", stopPropagation: "",
    length: "ұзындығы", push: "соңына қосу", pop: "соңғысын алу", shift: "біріншісін алу", unshift: "басына қосу", slice: "бөлігін көшіру", splice: "өшіру не қосу", concat: "", join: "мәтінге жалғау", map: "әрқайсысын түрлендіру", filter: "іріктеу", reduce: "бір мәнге жинау", forEach: "әрқайсысын аралау", find: "біріншісін табу", findIndex: "", some: "біреуі сай ма", every: "бәрі сай ма", includes: "ішінде бар ма", indexOf: "орны", sort: "реттеу", toSorted: "реттелген көшірме", reverse: "", flat: "", flatMap: "", at: "", keys: "", values: "", entries: "",
    toUpperCase: "бас әріпке", toLowerCase: "кіші әріпке", trim: "шеткі бос орынды алу", split: "бөліктерге бөлу", replace: "", replaceAll: "", startsWith: "", endsWith: "", padStart: "", repeat: "", toFixed: "бөлшек таңбасы", toLocaleString: "", get: "", set: "", has: "", add: "", delete: "", size: "", then: "", catch: "", finally: "", json: "жауапты оқу", ok: "жауап сәтті ме", status: "жауап коды",
  }).map(([label, detail]) => ({ label, detail, type: "property", boost: detail ? 1 : 0 }));
  const KNOWN = new Map(MEMBERS.filter((m) => m.detail).map((m) => [m.label, m]));
  const OLD = /^(?:queryCommand\w*|execCommand|captureEvents|releaseEvents|webkit\w*|moz\w*|on[a-z]{3,}|[A-Z]+_[A-Z_]+|(?:fg|bg|alink|vlink|link)Color|applets|anchors|xml\w+|escape|unescape|__\w+)$/;   // ескірген не бұл курста кездеспейтін атаулар
  /** Браузердің дайын нысандары: ескіргені алынады, жиі керегі жоғары тұрып, қазақша түсіндіріледі. */
  const scopeSource = (() => { let src = null; return (ctx) => { const r = (src = src || C.scopeCompletionSource(scope()))(ctx); return r && Object.assign({}, r, { options: r.options.filter((x) => !OLD.test(x.label)).map((x) => (KNOWN.has(x.label) ? Object.assign({}, x, { detail: KNOWN.get(x.label).detail, boost: 5 }) : x)) }); }; })();
  function memberSource(ctx) {
    const m = ctx.matchBefore(/([\w$\])]+)\??\.\w*$/);
    if (!m) return null;
    const head = /^([\w$]+)/.exec(m.text);
    if (head && head[1] in scope() && !/[)\]]/.test(m.text)) return null;
    return { from: ctx.pos - /\w*$/.exec(m.text)[0].length, options: MEMBERS, validFor: /^\w*$/ };
  }
  const HOOKS = [["useState", "const [${мән}, set${Мән}] = useState(${});", "күй"], ["useEffect", "useEffect(() => {\n  ${}\n}, [${}]);", "эффект"], ["useRef", "const ${ref} = useRef(${null});", "сілтеме"]].map(([label, tpl, detail]) => C.snippetCompletion(tpl.replace("${мән}", "${value}").replace("set${Мән}", "set${Value}"), { label, detail, type: "function", boost: 2 }));
  const hookSource = C.ifNotIn(["String", "TemplateString", "LineComment", "BlockComment", ".", "PropertyName", "ImportDeclaration", "JSXText"], (ctx) => { const w = ctx.matchBefore(/use\w*$/); return w ? { from: w.from, options: HOOKS, validFor: /^\w*$/ } : null; });

  // ---------- Қате белгілері ----------
  const mark = (view, from, to, message, severity = "error") => { const n = view.state.doc.length; from = Math.max(0, Math.min(from, n)); return { from, to: Math.max(from, Math.min(n, to)), severity, message, renderMessage: () => { const x = document.createElement("div"); x.innerHTML = window.AO17WebLab._.md(message); return x; } }; };
  const lineEnd = (view, pos) => view.state.doc.lineAt(Math.min(pos, view.state.doc.length)).to;
  const AsyncFn = Object.getPrototypeOf(async () => {}).constructor;
  /** JavaScript пен JSX: орны синтаксис ағашынан, себебі браузердің өз талдағышынан алынады (код орындалмайды). */
  function jsLint(o, name) {
    return (view) => {
      const code = view.state.doc.toString(), at = o.build().broken(name, code);
      let msg = "", pos = at;
      if (!/\.[jt]sx$/.test(name) && !o.react() && !/^\s*(?:import|export)\b/m.test(code)) { try { new AsyncFn(code); return []; } catch (e) { if (!(e instanceof SyntaxError)) return []; msg = "SyntaxError: " + e.message; } } else if (window.AO17SU) { const r = o.build().strip(code, name, o.react()); if (r.err) { msg = r.err.msg; if (r.err.l && r.err.l <= view.state.doc.lines) { const p = view.state.doc.line(r.err.l).from; if (pos === null || p < pos) pos = p; } } else return []; }
      if (pos === null) return [];
      const from = Math.min(pos, code.length), line = view.state.doc.lineAt(from), a = from >= line.to && line.length ? Math.max(line.from, line.to - 1) : from;
      return [mark(view, a, Math.max(a + 1, Math.min(line.to, a + 1)), (msg && o.explain({ msg })) || "Осы жерде код құрылымы бұзылған. Жабылмай қалған жақша не тырнақша, артық таңба жоқ па?")];
    };
  }
  /** CSS: браузер түсінбейтін қасиет пен мән. */
  const PROPS = () => (PROPS.list = PROPS.list || (() => { const s = document.documentElement.style, out = new Set(); for (const k in s) if (/^[a-z]/i.test(k) && typeof s[k] === "string") out.add(k.replace(/^webkit/, "-webkit").replace(/[A-Z]/g, (m) => "-" + m.toLowerCase())); return [...out].filter((x) => /^[a-z]/.test(x)); })());
  function nearest(word, list) {
    let best = "", d = 3;
    for (const x of list) {
      if (Math.abs(x.length - word.length) > 2) continue;
      const row = [...Array(x.length + 1).keys()];
      for (let i = 1; i <= word.length; i++) { let p = row[0]; row[0] = i; for (let j = 1; j <= x.length; j++) { const t = row[j]; row[j] = Math.min(row[j] + 1, row[j - 1] + 1, p + (word[i - 1] === x[j - 1] ? 0 : 1)); p = t; } }
      if (row[x.length] < d) { d = row[x.length]; best = x; }
    }
    return best;
  }
  function cssLint(view) {
    const out = [], doc = view.state.doc, text = (n) => doc.sliceString(n.from, n.to);
    C.syntaxTree(view.state).iterate({ enter(n) {
      if (n.name === "AtRule" || n.name === "KeyframesStatement") { if (/^@(font-face|property|counter-style|page|font-feature-values)/i.test(doc.sliceString(n.from, n.from + 24))) return false; }
      if (n.name !== "Declaration" || out.length > 8) return undefined;
      const p = n.node.getChild("PropertyName") || n.node.getChild("VariableName");
      if (!p) return undefined;
      const prop = text(p).toLowerCase(), all = doc.sliceString(p.to, n.to), i = all.indexOf(":");
      if (prop.startsWith("--") || prop.startsWith("-") || i < 0) return undefined;
      const raw = all.slice(i + 1).replace(/\/\*[\s\S]*?\*\//g, " "), value = raw.replace(/!\s*important/i, "").replace(/;\s*$/, "").trim();
      if (!value || /var\(|env\(|\$|anchor\(|attr\(/.test(value)) return undefined;
      const next = /\n\s*([a-z-]+)\s*:/.exec(raw);
      if (next) { const at = p.to + i + 1 + all.slice(i + 1).search(/\s*\n/); out.push(mark(view, at - 1, at, `Осы жолдың соңында \`;\` жоқ, сондықтан \`${next[1]}\` қасиеті де жұмыс істемейді.`)); return undefined; }
      if (CSS.supports(prop, value)) return undefined;
      const known = CSS.supports(prop, "inherit");
      const m = known ? (/^-?\d+(\.\d+)?$/.test(value) && +value !== 0 && CSS.supports(prop, value + "px") ? `\`${value}\` санының өлшем бірлігі жоқ. Мысалы: \`${value}px\`.` : `\`${value}\` мәні \`${prop}\` қасиетіне сай емес: браузер бұл жолды елемейді.`) : `\`${prop}\` деген CSS қасиеті жоқ.${nearest(prop, PROPS()) ? ` \`${nearest(prop, PROPS())}\` деп жазғың келді ме?` : ""}`;
      out.push(known ? mark(view, p.to + i + 1 + (all.slice(i + 1).length - all.slice(i + 1).trimStart().length), n.to, m, "warning") : mark(view, p.from, p.to, m, "warning"));
      return undefined;
    } });
    return out;
  }
  function htmlLint(view) {
    const out = [], doc = view.state.doc, text = (n) => doc.sliceString(n.from, n.to);
    C.syntaxTree(view.state).iterate({ enter(n) {
      if (out.length > 5 || n.name === "Script" || n.name === "StyleSheet") return false;
      if (n.name === "MismatchedCloseTag") out.push(mark(view, n.from, n.to, `\`${text(n)}\` жабатын тегі ашылған тегке сай емес: атауын не орнын тексер.`));
      else if (n.name === "Element") { const a = n.node.getChild("OpenTag"), last = n.node.lastChild; if (a && last && last.type.isError && last.from === last.to && !n.node.getChild("CloseTag")) { const t = a.getChild("TagName"); if (t) out.push(mark(view, a.from, a.to, `\`<${text(t)}>\` тегі жабылмаған: \`</${text(t)}>\` қайда тұруы керек?`)); } }
      return undefined;
    } });
    return out;
  }

  // ---------- TypeScript: белгі, ұсыныс, тип ----------
  const textOf = (o, i, view) => o.files.map((f, k) => ({ n: f.n, c: k === i ? view.state.doc.toString() : f.c }));
  const tsLint = (o, i) => async (view) => {
    const doc = view.state.doc, name = o.files[i].n;
    let r;
    try { r = await o.ts({ op: "check", files: textOf(o, i, view), react: o.react() }, 30000); } catch (e) { return []; }
    if (view.state.doc !== doc) return [];
    return r.diags.filter((d) => d.file === name).slice(0, 20).map((d) => mark(view, d.start, d.end > d.start ? d.end : d.start + 1, `${o.explain({ code: d.code, msg: d.msg }) || ""}${o.explain({ code: d.code, msg: d.msg }) ? "\n" : ""}\`TS${d.code}\` ${d.msg.split("\n").slice(0, 3).join("\n").replace(/`/g, "'")}`));
  };
  const tsSource = (o, i) => async (ctx) => {
    const w = ctx.matchBefore(/[\w$]*$/), prev = ctx.state.sliceDoc(Math.max(0, w.from - 1), w.from);
    if (!ctx.explicit && !w.text && prev !== "." && prev !== '"') return null;
    if (/\d/.test(w.text[0] || "")) return null;
    const inside = C.syntaxTree(ctx.state).resolveInner(ctx.pos, -1).name;
    if (/Comment|TemplateString|RegExp|JSXText/.test(inside) || (inside === "String" && !ctx.explicit && prev !== '"')) return null;
    let r;
    try { r = await o.ts({ op: "complete", files: o.files.map((f, k) => ({ n: f.n, c: k === i ? ctx.state.doc.toString() : f.c })), react: o.react(), file: o.files[i].n, pos: ctx.pos }, 30000); } catch (e) { return null; }
    if (ctx.aborted || !r.items.length) return null;
    return { from: r.from, options: r.items, validFor: /^[\w$]*$/ };
  };
  const tsHover = (o, i) => C.hoverTooltip(async (view, pos) => {
    let r;
    try { r = await o.ts({ op: "hover", files: textOf(o, i, view), react: o.react(), file: o.files[i].n, pos }, 30000); } catch (e) { return null; }
    if (!r.text) return null;
    return { pos: r.from, end: r.to, above: true, create() { const dom = document.createElement("div"); dom.className = "cm-type"; dom.textContent = r.text; return { dom }; } };
  }, { hoverTime: 450 });

  // ---------- SQL: сұраудағы кестелердің бағандары алдымен, содан кейін кестелер мен жиі керек сөздер ----------
  const WORDS = "SELECT:таңдау|FROM:қай кестеден|WHERE:шарт|ORDER BY:реттеу|GROUP BY:топтау|HAVING:топтың шарты|LIMIT:жол саны|OFFSET:өткізіп жіберу|DISTINCT:қайталанбасын|AS:басқа ат|AND|OR|NOT|IN|BETWEEN|LIKE:үлгіге сай|IS NULL:мәні жоқ|IS NOT NULL:мәні бар|NULL:бос мән|ASC:өсуімен|DESC:кемуімен|JOIN:кестені жалғау|INNER JOIN|LEFT JOIN:сол кестенің бәрі қалады|CROSS JOIN|ON:жалғау шарты|USING|CASE:шартпен таңдау|WHEN|THEN|ELSE|END|UNION|UNION ALL|EXCEPT|INTERSECT|EXISTS|WITH:уақытша кесте|RECURSIVE|INSERT INTO:жол қосу|VALUES:мәндер|UPDATE:жолды өзгерту|SET:жаңа мән|DELETE FROM:жолды өшіру|RETURNING|CREATE TABLE:кесте құру|CREATE INDEX:индекс құру|CREATE VIEW:көрініс құру|CREATE TRIGGER|IF NOT EXISTS|IF EXISTS|DROP TABLE:кестені өшіру|ALTER TABLE:кестені өзгерту|ADD COLUMN|RENAME TO|PRIMARY KEY:бірегей кілт|FOREIGN KEY:сыртқы кілт|REFERENCES:қай кестеге|NOT NULL:бос болмайды|UNIQUE:қайталанбайды|DEFAULT:әдепкі мән|CHECK:тексеру шарты|INTEGER:бүтін сан|TEXT:мәтін|REAL:бөлшек сан|BLOB|BEGIN:транзакцияның басы|COMMIT:өзгерісті сақтау|ROLLBACK:өзгерісті қайтару|EXPLAIN QUERY PLAN:сұраудың жоспары|PARTITION BY"
    .split("|").map((x) => { const [label, detail] = x.split(":"); return { label, detail, type: "keyword", boost: -2 }; });
  const FUNCS = "COUNT:саны|SUM:қосындысы|AVG:орташасы|MIN:ең кішісі|MAX:ең үлкені|ROUND:дөңгелектеу|ABS:модулі|LENGTH:ұзындығы|UPPER:латын әрпін үлкейту|LOWER:латын әрпін кішірейту|SUBSTR:мәтіннің бөлігі|REPLACE:ауыстыру|TRIM:шеткі бос орынды алу|COALESCE:алғашқы бос емес мән|IFNULL|NULLIF|IIF:шартпен таңдау|CAST|DATE:күн|DATETIME|STRFTIME:күнді пішімдеу|JULIANDAY|GROUP_CONCAT:мәтінге біріктіру|INSTR|PRINTF|ROW_NUMBER:жолдың нөмірі|RANK:орны|DENSE_RANK|LAG:алдыңғы жол|LEAD:келесі жол"
    .split("|").map((x) => { const [label, detail] = x.split(":"); return C.snippetCompletion(/^(ROW_NUMBER|RANK|DENSE_RANK)$/.test(label) ? `${label}() OVER (\${})` : `${label}(\${})`, { label, detail, type: "function", boost: -1 }); });
  let dialect = null;
  const sqlLang = (w) => (dialect = dialect || C.SQLDialect.define({ keywords: w.words, types: w.types, builtin: w.fns, operatorChars: "*+-%<>!=&|/~", identifierQuotes: "`\"", specialVar: "@:?$" })).language;
  const sqlSource = (o) => async (ctx) => {
    const w = ctx.matchBefore(/[\w\u0400-\u04ff]*$/), prev = ctx.state.sliceDoc(Math.max(0, w.from - 1), w.from);
    if ((!ctx.explicit && !w.text && prev !== ".") || /^\d/.test(w.text) || /String|Comment/.test(C.syntaxTree(ctx.state).resolveInner(ctx.pos, -1).name)) return null;
    const T = await o.tables(), doc = ctx.state.doc.toString(), a = doc.lastIndexOf(";", w.from - 1) + 1, z = doc.indexOf(";", ctx.pos), st = doc.slice(a, z < 0 ? undefined : z), before = doc.slice(a, w.from);
    if (ctx.aborted) return null;
    const cols = (t, boost) => t.cols.map((c) => ({ label: c.n, detail: t.n, type: "property", boost: c.fk ? boost - 0.5 : boost })), valid = /^[\w\u0400-\u04ff]*$/;
    if (prev === ".") {
      const q = /([\w\u0400-\u04ff]+)\.$/.exec(before), at = q && (new RegExp(`\\b(\\w+)\\s+(?:as\\s+)?${q[1]}\\b(?!\\s*\\.)`, "i").exec(st) || [])[1], t = q && (T.find((x) => x.n.toLowerCase() === q[1].toLowerCase()) || T.find((x) => at && x.n.toLowerCase() === at.toLowerCase()));
      return t ? { from: w.from, options: cols(t, 1), validFor: valid } : null;
    }
    const used = T.filter((t) => new RegExp(`\\b${t.n}\\b`, "i").test(st)), wants = /\b(?:from|join|update|into|table|references)\s+$/i.test(before);
    const options = [...(wants ? [] : (used.length ? used : T).flatMap((t) => cols(t, used.length ? 4 : 0))), ...T.map((t) => ({ label: t.n, detail: "кесте", type: "type", boost: wants ? 6 : 1 })), ...(wants ? [] : FUNCS), ...WORDS];
    const seen = new Map();   // бірнеше кестеде бар баған бір рет шығады
    for (const x of options) { const k = x.type === "property" ? "c:" + x.label : x.type + x.label; if (seen.has(k)) seen.get(k).detail += ", " + x.detail; else seen.set(k, Object.assign({}, x)); }
    return { from: w.from, options: [...seen.values()], validFor: valid };
  };

  // ---------- Телефон: таңбалар қатары (бет бойынша біреу) ----------
  const SYM = { html: "< > / = \" ' ! - # . : ; ( ) { } [ ] & $", css: "{ } : ; # . - ( ) , % \" ' [ ] = > < * / $ @", sql: "* , ( ) ' = < > . ; % _ - + / \" : $", js: "( ) { } [ ] ; : = \" ' ` < > / . , + - * ! & | $ _" };
  let bar = null, owner = null;
  function keysFor(view, name) {
    if (!bar) {
      bar = document.createElement("div");
      bar.className = "wdl-keys up";
      bar.setAttribute("role", "toolbar");
      bar.setAttribute("aria-label", "Код таңбалары");
      bar.addEventListener("mousedown", (e) => e.preventDefault());   // редактордың фокусы мен пернетақта жабылмайды
      bar.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b && owner) { b.act(owner); owner.focus(); } });
      if (bar.showPopover) bar.popover = "manual";
      const vv = window.visualViewport;
      if (vv) ["resize", "scroll"].forEach((t) => vv.addEventListener(t, placeKeys));
    }
    owner = view;
    const e = extOf(name), list = SYM[/^(html|svg)$/.test(e) ? "html" : e === "css" ? "css" : e === "sql" ? "sql" : "js"].split(" ");
    bar.innerHTML = "";
    const add = (t, label, act, cls) => { const b = document.createElement("button"); b.type = "button"; b.textContent = t; b.setAttribute("aria-label", label); if (cls) b.className = cls; b.act = act; bar.append(b); };
    add("Tab", "Шегініс қосу", (v) => { if (C.completionStatus(v.state) === "active") C.acceptCompletion(v); else C.indentMore(v); }, "w");
    list.forEach((c) => add(c, `${c} таңбасы`, (v) => typeText(v, c)));
    add("←", "Меңзерді солға", (v) => move(v, -1));
    add("→", "Меңзерді оңға", (v) => move(v, 1));
    add("↶", "Қайтару", (v) => C.undo(v));
    add("↷", "Қайталау", (v) => C.redo(v));
    if (!bar.isConnected) document.body.append(bar);
    if (bar.showPopover && !bar.matches(":popover-open")) try { bar.showPopover(); } catch (x) { /* ескі браузер */ }
    bar.hidden = false;
    placeKeys();
  }
  function placeKeys() { if (!bar || bar.hidden) return; const v = window.visualViewport, h = v ? v.height : innerHeight, top = v ? v.offsetTop : 0; bar.style.top = Math.round(top + h - bar.offsetHeight) + "px"; }
  function hideKeys(view) { if (!bar || owner !== view) return; owner = null; if (bar.hidePopover && bar.matches(":popover-open")) try { bar.hidePopover(); } catch (x) { /* жабық */ } bar.hidden = true; }
  const move = (v, d) => { const p = Math.max(0, Math.min(v.state.doc.length, v.state.selection.main.head + d)); v.dispatch({ selection: { anchor: p }, scrollIntoView: true, userEvent: "select" }); };
  function typeText(v, s) {   // кәдімгі теру сияқты: жақша өзі жабылады, ұсыныс ашылады
    const { from, to } = v.state.selection.main;
    const ins = () => v.state.update({ changes: { from, to, insert: s }, selection: { anchor: from + s.length }, userEvent: "input.type", scrollIntoView: true });
    if (!v.state.facet(EditorView.inputHandler).some((h) => h(v, from, to, s, ins))) v.dispatch(ins());
  }

  // ---------- Өзі қосылған жабатын тег: оқушы оны қолмен терсе де, екі рет жазылмайды ----------
  const eatFx = C.StateEffect.define();
  const auto = C.StateField.define({   // tags - редактор қосқан жабатын тегтер, eat - </ терілгенде өзі толған, енді қайта терілуі мүмкін бөлік
    create: () => ({ tags: [], eat: null }),
    update(v, tr) {
      let { tags, eat } = v;
      if (tr.docChanged) { tags = tags.map((t) => ({ text: t.text, at: tr.changes.mapPos(t.at, 1) })).filter((t) => tr.newDoc.sliceString(t.at, t.at + t.text.length) === t.text); eat = null; } else if (tr.selection) eat = null;
      if (tr.isUserEvent("input.complete")) tr.changes.iterChanges((_a, _b, from, _to, ins) => { const t = ins.toString(); if (/^<\/[\w.:-]*>$/.test(t)) tags = [...tags, { at: from, text: t }]; else if (/^[\w.:-]+>$/.test(t)) eat = { text: t, n: 0 }; });
      for (const e of tr.effects) if (e.is(eatFx)) eat = e.value;
      return tags === v.tags && eat === v.eat ? v : { tags, eat };
    },
  });
  const overtype = C.Prec.highest(EditorView.inputHandler.of((view, from, to, text) => {
    const st = view.state, v = st.field(auto, false);
    if (!v || view.composing || from !== to || st.readOnly) return false;
    if (v.eat) {
      const left = v.eat.text.slice(v.eat.n);
      if (left.startsWith(text)) { view.dispatch({ effects: eatFx.of(left === text ? null : { text: v.eat.text, n: v.eat.n + text.length }) }); return true; }
      if (!v.eat.n) return false;
      const ins = v.eat.text.slice(0, v.eat.n) + text;   // басқа сөз екен: жұтылған әріптер қайтады
      view.dispatch({ changes: { from, insert: ins }, selection: { anchor: from + ins.length }, userEvent: "input.type", scrollIntoView: true });
      return true;
    }
    if (text !== "/" || st.sliceDoc(from - 1, from) !== "<") return false;
    const gap = /^\s*/.exec(st.sliceDoc(from, from + 400))[0].length, tag = v.tags.find((t) => t.at === from + gap);
    if (!tag) return false;
    const line = st.doc.lineAt(from), blank = gap && !st.sliceDoc(line.from, from - 1).trim(), a = blank ? line.from : from - 1, b = blank ? st.doc.lineAt(tag.at).from : from;
    view.dispatch({ changes: { from: a, to: b }, selection: { anchor: tag.at + tag.text.length - (b - a) }, effects: eatFx.of({ text: tag.text.slice(2), n: 0 }), userEvent: "input.type", scrollIntoView: true });
    return true;
  }));

  // ---------- Редакторды құру ----------
  function language(o, i) {
    const f = o.files[i], e = extOf(f.n), quiet = o.spec.type === "fix", out = [];
    const comp = (...src) => src.filter(Boolean);
    if (e === "html" || e === "svg") { out.push(C.html({ matchClosingTags: true })); if (!f.ro && !quiet && e === "html") out.push(C.linter(htmlLint, { delay: 900 })); } else if (e === "css") { out.push(C.css()); if (!f.ro && !quiet) out.push(C.linter(cssLint, { delay: 900 })); } else if (e === "sql") {
      out.push(sqlLang(o.sqlWords));
      return { ext: out, source: [sqlSource(o)] };
    } else if (e === "ts" || e === "tsx") {
      out.push(C.javascript({ typescript: true, jsx: e === "tsx" }), C.linter(tsLint(o, i), { delay: 650 }), tsHover(o, i));
      return { ext: out, source: [tsSource(o, i), e === "tsx" ? hookSource : null].filter(Boolean) };
    } else if (/^(js|jsx|mjs)$/.test(e)) {
      const S = C.javascript({ jsx: true }), data = C.jsxLanguage.data;
      out.push(S, data.of({ autocomplete: scopeSource }), data.of({ autocomplete: memberSource }), ...comp(o.react() && data.of({ autocomplete: hookSource })));
      if (!f.ro) out.push(C.linter(jsLint(o, f.n), { delay: 900 }));
    }
    return { ext: out, source: null };
  }
  /** Ұсыныс терілген сөздің дәл өзі болса, Enter оны «қабылдамай», бірден жаңа жолға өтеді. */
  function plainEnter(v) {
    if (C.completionStatus(v.state) !== "active") return false;
    const s = C.selectedCompletion(v.state), at = v.state.selection.main.head;
    if (s && !s.apply && v.state.sliceDoc(at - s.label.length, at) === s.label) C.closeCompletion(v);
    return false;
  }
  function create(L, box, o) {
    const api = (o.api = { view: null }), states = [];
    const build = o.build;
    o.build = typeof build === "function" ? build : () => build;
    const soft = window.matchMedia("(pointer: coarse)").matches;
    let cur = o.cur;
    const make = (i) => {
      const f = o.files[i], lang = language(o, i);
      return EditorState.create({
        doc: f.c,
        extensions: [
          C.Prec.highest(C.keymap.of([{ key: "Mod-Enter", run: () => { o.onrun(); return true; } }, { key: "Mod-Shift-Enter", run: () => { o.oncheck(); return true; } }, { key: "Enter", run: plainEnter }, { key: "Tab", run: (v) => C.completionStatus(v.state) === "active" && C.acceptCompletion(v) }])),
          C.lineNumbers(), C.highlightActiveLineGutter(), C.highlightSpecialChars(), C.history(), C.drawSelection(), EditorState.allowMultipleSelections.of(true), C.indentOnInput(), C.bracketMatching(), C.highlightActiveLine(),
          EditorState.tabSize.of(2), C.indentUnit.of("  "), EditorView.lineWrapping, phrases, theme, ...(soft ? [touch] : []), C.syntaxHighlighting(o.painter()),
          ...(f.ro ? [EditorState.readOnly.of(true)] : [auto, overtype, C.closeBrackets(), C.autocompletion({ activateOnTypingDelay: 120, maxRenderedOptions: 60, ...(lang.source ? { override: lang.source } : {}) })]),
          ...lang.ext,
          C.tooltips({ position: "fixed", parent: L.box }),
          C.keymap.of([...C.closeBracketsKeymap, ...C.completionKeymap, ...C.historyKeymap, ...C.defaultKeymap.filter((k) => k.key !== "Mod-Enter"), C.indentWithTab]),
          EditorView.contentAttributes.of({ "aria-label": `${o.label}: ${f.n}${f.ro ? ", тек оқуға" : ""}`, "aria-describedby": "wdl-esc", spellcheck: "false", autocapitalize: "off", autocorrect: "off", autocomplete: "off", translate: "no", ...(f.ro ? { "aria-readonly": "true" } : {}) }),
          EditorView.scrollMargins.of(() => (bar && !bar.hidden && owner === api.view ? { bottom: 60 } : null)),
          EditorView.updateListener.of((u) => { if (u.docChanged) o.onchange(cur, u.state.doc.toString()); if (u.focusChanged && soft) { if (u.view.hasFocus) { if (!f.ro) keysFor(u.view, f.n); } else setTimeout(() => { if (!u.view.hasFocus) hideKeys(u.view); }, 80); } }),
        ],
      });
    };
    if (!document.getElementById("wdl-esc")) { const p = document.createElement("p"); p.id = "wdl-esc"; p.className = "sr-only"; p.textContent = "Tab пернесі шегініс қосады. Редактордан шығу үшін алдымен Escape, содан кейін Tab бас. Кодты іске қосу: Ctrl + Enter."; document.body.append(p); }
    const view = (api.view = new EditorView({ state: make(cur), parent: box }));
    states[cur] = view.state;
    return Object.assign(api, {
      open(i) { if (i === cur) return; states[cur] = view.state; cur = i; view.setState(states[i] || make(i)); if (soft && view.hasFocus) { if (o.files[i].ro) hideKeys(view); else keysFor(view, o.files[i].n); } },
      reset(files, i) { o.files = files; states.length = 0; cur = Math.min(i, files.length - 1); view.setState(make(cur)); },
      write(i, text) { if (i === cur) view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text }, userEvent: "input" }); else { const st = states[i] || make(i); states[i] = st.update({ changes: { from: 0, to: st.doc.length, insert: text }, userEvent: "input" }).state; o.onchange(i, text); } },
      focus: () => view.focus(), measure: () => view.requestMeasure(),
      goto(line, col, soft2) {
        const d = view.state.doc, l = d.line(Math.max(1, Math.min(d.lines, line | 0 || 1))), at = Math.min(l.to, l.from + (col > 0 ? col - 1 : soft2 ? l.length : 0));
        view.focus();
        view.dispatch({ selection: { anchor: at }, effects: EditorView.scrollIntoView(at, { y: "nearest", yMargin: 40 }), userEvent: "select" });
      },
      lint: () => C.forceLinting(view), destroy() { hideKeys(view); view.destroy(); },
    });
  }
  window.AO17WebLabEdit = { create, CM: C };
})();
