/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
// «Веб-әзірлеу» зертханасы: жоба файлдарын құмсалғышқа салынатын бір HTML мәтінге айналдырады. DOM-ға тимейді, желіге шықпайды.
//   html     - <link>, <style>, <script>, сурет, дыбыс жолдары жобаның өз файлдарына қосылады
//   js/ts/jsx - цикл мен функция басына сақшы қойылады (синтаксис ағашы: assets/vendor/codemirror/lezer.js), типтер мен JSX алынады
//   (assets/vendor/sucrase), import жолдары жоба файлдарына байланады. Жол нөмірлері өзгермейді: қате оқушының өз жолын көрсетеді.
//   prepTest - тексеру өрнегін дайындайды: салыстырудың екі жағы да хабарға шығуы үшін
(function (root) {
  "use strict";
  const CSP = "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; worker-src 'none'; object-src 'none'; form-action 'none'; base-uri 'none'";
  const ext = (f) => (/\.([a-z]+)$/i.exec(f) || ["", ""])[1].toLowerCase();
  const isCode = (f) => /^(js|jsx|ts|tsx|mjs)$/.test(ext(f));
  const lineAt = (s, i) => { let n = 1; for (let k = s.indexOf("\n"); k >= 0 && k < i; k = s.indexOf("\n", k + 1)) n++; return n; };
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  // ---------- Мәтінге түзету енгізу: бір орынға түскендері қосылған ретімен тұрады ----------
  function edits(code) {
    const list = [];
    return {
      add: (at, ins, del = 0) => { list.push({ at, ins, del, o: list.length }); },
      get size() { return list.length; },
      done() {
        list.sort((a, b) => a.at - b.at || a.o - b.o);
        let out = "", i = 0;
        for (const e of list) { if (e.at > i) { out += code.slice(i, e.at); i = e.at; } out += e.ins; i = Math.max(i, e.at + e.del); }
        return out + code.slice(i);
      },
    };
  }

  // ---------- JavaScript, TypeScript, JSX: синтаксис ағашы ----------
  const parsers = {};
  function tree(code, file) {
    const e = ext(file), d = { ts: "ts", tsx: "ts jsx" }[e] || "jsx";
    const P = parsers[d] || (parsers[d] = root.AO17LZ.js.parser.configure({ dialect: d }));
    return P.parse(code);
  }
  const FN = { FunctionDeclaration: 1, FunctionExpression: 1, MethodDeclaration: 1, Property: 1 };
  const LOOP = { ForStatement: 1, WhileStatement: 1, DoStatement: 1 };
  const HEAVY = /\.(?:push|unshift|splice|concat|append\w*|prepend|insert\w*|add|set|log)\s*\(|createElement|\+=|`|\.\.\./;   // айналған сайын жады жинайтын денелер
  const kids = (n) => { const out = []; for (let c = n.firstChild; c; c = c.nextSibling) out.push(c); return out; };
  /** import x from "./a.json" with { type: "json" }: талдағыш бұл бөлікті білмейді, орнына бос орын қалады. */
  const noAttrs = (c) => c.replace(/(\bfrom\s*(["'])[^"'\n]+\2|\bimport\s*(["'])[^"'\n]+\3)(\s+(?:with|assert)\s*\{[^{}]*\})/g, (m, a, _1, _2, b) => a + b.replace(/[^\n]/g, " "));

  /** Сақшы қойылған код және ол туралы мәлімет. loops - сақшы нөмірі -> {f, l}; shift - HTML ішіндегі скрипттің алдындағы жолдар саны. */
  function weave(code, file, loops, shift = 0, name = file) {
    code = noAttrs(code);
    const t = tree(code, file), E = edits(code), info = { bad: null, imports: [], tops: [], esm: false, tla: false, dflt: false, own: new Set() };
    let fnDepth = 0;
    const at = (n) => code.slice(n.from, n.to);
    t.iterate({ enter(n) { if (n.name === "VariableDefinition") info.own.add(at(n)); } });
    const openFn = (body) => {   // "use strict" сияқты нұсқау бірінші тұруы керек
      let pos = body.from + 1;
      for (let c = body.firstChild && body.firstChild.nextSibling; c && c.name === "ExpressionStatement" && c.firstChild && c.firstChild.name === "String" && kids(c).every((x) => x.name === "String" || x.name === ";"); c = c.nextSibling) pos = c.to;
      E.add(pos, (pos > body.from + 1 ? ";" : "") + "__wdF();");
    };
    const place = (s) => /^(?:window\.|document\.|self\.)?location(?:\.href)?$/.test(s.replace(/\s/g, "")) && !info.own.has("location");
    const names = (n) => { const out = []; n.cursor().iterate((c) => { if (c.name === "VariableDefinition") out.push(at(c)); if (/^(FunctionDeclaration|FunctionExpression|ArrowFunction|ClassBody|Block|ParamList|TypeParamList|ObjectType)$/.test(c.name) && c.from > n.from) return false; }); return out; };
    t.iterate({
      enter(r) {
        const n = r.node, k = r.name;
        if (k === "JSXElement" && !info.jsx) {   // sucrase бұл екі қатені көрмейді не түсініксіз айтады
          const c = kids(n), a = c[0], b = c[c.length - 1], tag = (x) => at(x).replace(/^<\/?\s*|[\s/>][\s\S]*$/g, "");
          if (a.name === "JSXOpenTag" && b.name !== "JSXCloseTag") info.jsx = { l: lineAt(code, a.from) + shift, msg: `SyntaxError: Expected corresponding JSX closing tag for <${tag(a)}>.` };
          else if (a.name === "JSXOpenTag" && tag(a) !== tag(b)) info.jsx = { l: lineAt(code, b.from) + shift, msg: `SyntaxError: Expected corresponding JSX closing tag for <${tag(a)}>.` };
        } else if (k === "BinaryExpression" && !info.jsx && /^JSX/.test(n.firstChild.name) && at(n.firstChild.nextSibling) === "<") info.jsx = { l: lineAt(code, n.firstChild.nextSibling.from) + shift, msg: "SyntaxError: Adjacent JSX elements must be wrapped in an enclosing tag. Did you want a JSX fragment <>...</>?" };
        if (r.type.isError) { if (!info.bad) info.bad = { l: lineAt(code, r.from) + shift, at: r.from }; return; }
        if (LOOP[k]) {
          const c = kids(n), body = k === "DoStatement" ? c[1] : c[c.length - 1], head = code.slice(n.from, body ? body.from : n.to) + (k === "DoStatement" ? code.slice(body ? body.to : n.to, n.to) : "");
          if (!body || body.type.isError) return;
          const id = loops.push({ f: name, l: lineAt(code, n.from) + shift }) - 1, g = `${/\b(?:Date\.now|performance\.now|new Date)\b/.test(head) ? "__wdT" : HEAVY.test(at(body)) ? "__wdA" : "__wdL"}(${id});`;
          if (body.name === "Block") E.add(body.from + 1, g); else { E.add(body.from, "{" + g); n.loopEnd = body.to; }
        } else if (k === "ArrowFunction") {
          fnDepth++;
          const b = n.lastChild;
          if (b && b.name === "Block") openFn(b); else if (b && !b.type.isError && b.name !== "Arrow") E.add(b.from, "(__wdF(),");
        } else if (FN[k]) {
          const b = kids(n).find((c) => c.name === "Block");
          if (b) { fnDepth++; openFn(b); }
        } else if (k === "ImportDeclaration" || k === "ExportDeclaration") {
          info.esm = true;
          const s = kids(n).find((c) => c.name === "String"), from = kids(n).some((c) => c.name === "from");
          if (s && (k === "ImportDeclaration" || from)) info.imports.push({ s: at(s).slice(1, -1), from: s.from, to: s.to, l: lineAt(code, s.from) + shift, a: n.from, b: n.to, type: /^(?:import|export)\s+type\b(?!\s*(?:,|from))/.test(at(n)), bare: k === "ImportDeclaration" && !from, dflt: k === "ImportDeclaration" && n.firstChild.nextSibling && n.firstChild.nextSibling.name === "VariableDefinition" });
          if (k === "ImportDeclaration") info.tops.push(...names(n)); else if (kids(n).some((c) => c.name === "default") || /\bas\s+default\b/.test(at(n))) info.dflt = true;
        } else if (k === "DynamicImport") {
          const s = kids(n).find((c) => c.name === "String");
          if (s) info.imports.push({ s: at(s).slice(1, -1), from: s.from, to: s.to, l: lineAt(code, s.from) + shift, dyn: true });
        } else if (k === "AwaitExpression" || (k === "ForStatement" && /^for\s+await\b/.test(at(n)))) { if (!fnDepth) info.tla = true; } else if (k === "AssignmentExpression") {
          const c = kids(n);
          if (c[1] && c[1].name === "Equals" && place(at(c[0]))) E.add(c[0].from, "__wd.loc", c[0].to - c[0].from);
        } else if (k === "CallExpression") {
          const f = n.firstChild, s = at(f).replace(/\s/g, ""), m = /^(?:window\.|document\.|self\.)?location\.(assign|replace|reload)$/.exec(s);
          if (m && !info.own.has("location")) E.add(f.from, m[1] === "reload" ? "__wd.reload" : "__wd.go", f.to - f.from);
          else if (s === "eval" && n.lastChild.name === "ArgList" && n.lastChild.to - n.lastChild.from > 2) { E.add(n.lastChild.from + 1, "__wdE("); E.add(n.lastChild.to - 1, ")"); }
        }
        if (n.parent && (n.parent.name === "Script" || n.parent.name === "ExportDeclaration") && /^(VariableDeclaration|FunctionDeclaration|ClassDeclaration|EnumDeclaration)$/.test(k)) info.tops.push(...names(n));
      },
      leave(r) {
        const n = r.node, k = r.name;
        if (LOOP[k]) {
          const c = kids(n), body = k === "DoStatement" ? c[1] : c[c.length - 1];
          if (body && !body.type.isError && body.name !== "Block") E.add(body.to, "}");
        } else if (k === "ArrowFunction") {
          fnDepth--;
          const b = n.lastChild;
          if (b && b.name !== "Block" && !b.type.isError && b.name !== "Arrow") E.add(b.to, ")");
        } else if (FN[k] && kids(n).some((c) => c.name === "Block")) fnDepth--;
      },
    });
    info.tops = [...new Set(info.tops)];
    return Object.assign(info, { E, src: code });
  }

  /** TypeScript типтері мен JSX алынады. Қате болса {err: {msg, l}}. */
  function strip(code, file, react) {
    const e = ext(file), tr = [];
    if (e === "ts" || e === "tsx") tr.push("typescript");
    if (e === "jsx" || e === "tsx" || (react && e === "js")) tr.push("jsx");
    if (!tr.length) return { code };
    try {
      return { code: root.AO17SU.transform(code, { transforms: tr, jsxRuntime: "automatic", jsxImportSource: "wd-mod:react", production: true, disableESTransforms: true, filePath: file }).code };
    } catch (x) {
      const m = /\((\d+):(\d+)\)\s*$/.exec(x.message || "");
      return { err: { msg: "SyntaxError: " + String(x.message || x).replace(/^Error transforming [^:]*:\s*/, "").replace(/\s*\(\d+:\d+\)\s*$/, "").replace(/^(?:SyntaxError|Error):\s*/, ""), l: m ? +m[1] : 0 } };
    }
  }

  // ---------- Модуль жолдары ----------
  const REACT = ["react", "react-dom", "react-dom/client", "react/jsx-runtime", "react/jsx-dev-runtime"];
  function join(from, spec) {
    const p = spec.startsWith("/") ? [] : from.split("/").slice(0, -1);
    for (const s of spec.split("/")) { if (s === "..") p.pop(); else if (s && s !== ".") p.push(s); }
    return p.join("/");
  }
  function resolve(files, from, spec, bundler) {
    const p = join(from, spec);
    if (has(files, p)) return { f: p };
    const alt = [".js", ".jsx", ".ts", ".tsx", ".json", ".css"].map((x) => p + x).concat([".js", ".jsx", ".ts", ".tsx"].map((x) => p + "/index" + x)).find((x) => has(files, x));
    const ts = p.replace(/\.js$/, ".ts").replace(/\.jsx$/, ".tsx"), tsx = p.replace(/\.js$/, ".tsx"), t = [ts, tsx].find((x) => x !== p && has(files, x));
    if (t) return { f: t };
    if (alt && bundler) return { f: alt };
    return { near: alt || Object.keys(files).find((f) => f.toLowerCase() === p.toLowerCase() || f.split("/").pop() === p.split("/").pop()), p };
  }

  // ---------- HTML: тегтерді ретімен табатын шағын сканер ----------
  const RAW = { script: 1, style: 1, textarea: 1, title: 1, xmp: 1, noembed: 1, noframes: 1 };
  const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0" };
  const decode = (s) => s.replace(/&(?:#x([\da-f]+)|#(\d+)|([a-z]+));?/gi, (m, h, d, n) => (h ? String.fromCodePoint(Math.min(parseInt(h, 16), 0x10ffff)) : d ? String.fromCodePoint(Math.min(+d, 0x10ffff)) : ENT[n] || m));
  const enc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  function scan(h) {
    const out = [];
    let i = 0;
    while ((i = h.indexOf("<", i)) >= 0) {
      if (h.startsWith("<!--", i)) { if (/^<!--?>|^<!--->/.test(h.slice(i, i + 6)) && !h.startsWith("<!-- ", i)) { i = h.indexOf(">", i) + 1; continue; } const e = h.indexOf("-->", i + 4); i = e < 0 ? h.length : e + 3; continue; }
      const m = /^<(\/?)([a-zA-Z][^\s/>]*)/.exec(h.slice(i, i + 90));
      if (!m) { if (/^<[!?/]/.test(h.slice(i, i + 2))) { const e = h.indexOf(">", i); if (/^<!doctype/i.test(h.slice(i, i + 9))) out.push({ n: "!doctype", s: i, e: e < 0 ? h.length : e + 1, attrs: [] }); i = e < 0 ? h.length : e + 1; } else i++; continue; }
      let j = i + m[0].length;
      const attrs = [];
      for (;;) {
        while (j < h.length && /[\s/]/.test(h[j])) j++;
        if (j >= h.length) break;
        if (h[j] === ">") { j++; break; }
        const s = j;
        if (h[j] === "=") j++;
        while (j < h.length && !/[\s/>=]/.test(h[j])) j++;
        const n = h.slice(s, j).toLowerCase();
        let k = j;
        while (k < h.length && /\s/.test(h[k])) k++;
        if (h[k] !== "=") { attrs.push({ n, v: "", s, e: j }); continue; }
        k++;
        while (k < h.length && /\s/.test(h[k])) k++;
        let a, b;
        if (h[k] === '"' || h[k] === "'") { a = k + 1; b = h.indexOf(h[k], a); if (b < 0) b = h.length; j = Math.min(h.length, b + 1); } else { a = k; while (k < h.length && !/[\s>]/.test(h[k])) k++; b = j = k; }
        attrs.push({ n, v: decode(h.slice(a, b)), s, e: j });
      }
      const name = m[2].toLowerCase();
      if (m[1]) out.push({ n: name, close: true, s: i, e: j, attrs: [] }); else {
        const t = { n: name, s: i, e: j, attrs };
        if (RAW[name]) { const re = new RegExp(`</${name}(?=[\\s/>])`, "gi"); re.lastIndex = j; const c = re.exec(h); t.cs = j; t.ce = c ? c.index : h.length; j = t.ce; }
        out.push(t);
      }
      i = j;
    }
    return out;
  }
  const attr = (t, n) => { const a = t.attrs.find((x) => x.n === n); return a ? a.v : null; };

  // ---------- CSS: @import пен url() жобаның өз файлдарына қосылады ----------
  const outside = (u) => /^([a-z][a-z0-9+.-]*:|\/\/)/i.test(u);
  function assetUrl(P, u, from, what) {
    u = u.trim();
    if (!u || /^(data|blob):/i.test(u) || u.startsWith("#")) return u;
    const k = outside(u) ? null : join(from, u.replace(/[?#].*$/, ""));
    if (k && has(P.assets, k)) return P.assets[k];
    const id = "a:" + u;
    if (!P.told.has(id)) { P.told.add(id); P.notes.push(outside(u) ? `${u}: құмсалғышта интернет жоқ, сондықтан сыртқы файл ашылмайды.` : `${what || "Файл"} табылмады (404): ${u}.${list(Object.keys(P.assets))}`); }
    return "data:,";
  }
  const list = (a) => (a.length ? ` Бар файлдар: ${a.slice(0, 8).join(", ")}.` : "");
  function cssText(P, text, from, seen = []) {
    text = text.replace(/@import\s+(?:url\(\s*)?(["']?)([^"')\s;]+)\1\s*\)?\s*([^;]*);/gi, (m, _q, u, cond) => {
      if (outside(u)) { P.notes.push(`@import ${u}: құмсалғышта интернет жоқ, сондықтан сыртқы файл ашылмайды.`); return ""; }
      const f = join(from, u);
      if (!has(P.files, f) || seen.includes(f)) { if (!seen.includes(f)) P.notes.push(`@import табылмады (404): ${u}.${list(Object.keys(P.files).filter((x) => ext(x) === "css"))}`); return ""; }
      const t = cssText(P, P.files[f], f, [...seen, f]), c = cond.trim();
      return c ? `@media ${c} {${t}}` : t;
    });
    return text.replace(/\burl\(\s*(?:"([^"\n]*)"|'([^'\n]*)'|([^)"'\s]+))\s*\)/gi, (m, a, b, c) => { const u = a ?? b ?? c; return /^(data:|#)/i.test(u) ? m : `url("${assetUrl(P, u, from, "Сурет")}")`; });
  }
  const LOOK = /prefers-(?:color-scheme|reduced-motion)|color-scheme\s*:|light-dark\(/i;

  // ---------- Код бөліктері ----------
  /** Екі талдағыштың қайсысы қатені ертерек көрсе, сол жол алынады: себебі әдетте сонда. */
  const syntax = (w, err, file, shift) => { if (w.jsx) return { f: file, l: w.jsx.l, msg: w.jsx.msg }; const a = err.l ? err.l + (shift || 0) : 0, b = w.bad ? w.bad.l : 0; return { f: file, l: a && b ? Math.min(a, b) : a || b, msg: err.msg }; };
  function classicScript(P, code, file, o) {
    const pad = "\n".repeat(o.shift || 0), w = weave(code, o.as || file, P.loops, o.shift || 0, file);
    const s = { f: file, c: "", a: o.a, src: o.src, text: o.src ? undefined : code, defer: o.defer };
    const g = strip(w.E.done(), o.as || file, P.react);
    if (g.err || w.jsx) { P.errors.push(syntax(w, g.err, file, o.shift)); s.skip = true; return s; }
    s.c = pad + g.code;
    if (w.bad) { const r = strip(code, o.as || file, P.react); s.raw = pad + (r.code === undefined ? code : r.code); }
    return s;
  }
  /** Модульді және ол импорттайтын файлдардың бәрін дайындайды. */
  function addModule(P, file, code, o = {}) {
    const key = o.key || file;
    if (has(P.mods, key)) return !P.badMods.has(key);
    P.mods[key] = "";
    const e = ext(o.as || file), done = (c) => { P.mods[key] = c; return true; };
    if (e === "json") { try { JSON.parse(code); } catch (x) { P.errors.push({ f: file, l: 0, msg: `SyntaxError: ${file} ішінде JSON қате жазылған: ${x.message}` }); P.badMods.add(key); return false; } return done("export default " + code); }
    if (e === "css") {
      if (!P.cssSeen.has(file)) { P.cssSeen.add(file); P.addCss.push([file, cssText(P, code, file, [file])]); }
      const names = [...new Set([...code.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].map((m) => m[1]))];
      return done(`export default ${JSON.stringify(Object.fromEntries(names.map((n) => [n, n])))}`);
    }
    if (has(P.assets, file) && !isCode(file)) return done(`export default ${JSON.stringify(P.assets[file])}`);
    if (e === "txt" || e === "sql") return done(`export default ${JSON.stringify(code)}`);
    const w = weave(code, o.as || file, P.loops, o.shift || 0, file), E = w.E;
    let ok = true;
    const bad = (l, msg) => { P.errors.push({ f: file, l, msg }); ok = false; };
    for (const im of w.imports) {
      const put = (f) => E.add(im.from, JSON.stringify("wd-mod:" + f), im.to - im.from);
      if (im.type) continue;
      if (!/^[./]/.test(im.s)) {
        if (REACT.includes(im.s)) { P.useReact = true; put(im.s); continue; }
        if (has(P.files, im.s) || Object.keys(P.files).some((f) => f.replace(/\.\w+$/, "") === im.s)) { bad(im.l, `TypeError: Failed to resolve module specifier "${im.s}". Relative references must start with either "/", "./", or "../".`); continue; }
        bad(im.l, outside(im.s) ? `Error: ${im.s} құмсалғышта ашылмайды: интернет жоқ.` : `Error: «${im.s}» пакеті бұл жерде орнатылмаған. Бар пакеттер: react, react-dom.`);
        continue;
      }
      const r = resolve(P.files, file, im.s, P.bundler);
      if (!r.f) {
        if (has(P.assets, r.p)) { addModule(P, r.p, ""); put(r.p); continue; }
        bad(im.l, `Error: ${im.s} файлы табылмады (404).${r.near ? ` «./${r.near}» деп жазу керек пе?` : list(Object.keys(P.files).filter(isCode).filter((f) => f !== file))}`);
        continue;
      }
      if (!addModule(P, r.f, P.files[r.f])) ok = false;
      put(r.f);
    }
    w.tops = w.tops.filter(Boolean);
    P.tops[key] = w.tops;
    P.dflt[key] = w.dflt;
    const pad = "\n".repeat(o.shift || 0), reg = `__wd.mod(${JSON.stringify(key)},(c)=>eval(c));`;
    // синтаксис қатесі болса, сақшысыз түпнұсқа орындалады: қатені браузердің өзі дәл жолымен айтады
    let raw = null;
    if (w.bad) { const X = edits(w.src); for (const im of w.imports) { if (im.type) continue; const r = REACT.includes(im.s) ? { f: im.s } : resolve(P.files, file, im.s, P.bundler); if (r.f) X.add(im.from, JSON.stringify("wd-mod:" + r.f), im.to - im.from); } raw = X.done(); }
    const g = strip(raw === null ? E.done() : raw, o.as || file, P.react);
    if (g.err || w.jsx) { P.errors.push(syntax(w, g.err, file, o.shift)); P.badMods.add(key); return false; }
    P.mods[key] = pad + reg + g.code;
    if (!ok) P.badMods.add(key);
    return ok;
  }

  // ---------- Бет ----------
  const svgUrl = (t) => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(t);
  const MEDIA = { img: ["src", "srcset"], source: ["src", "srcset"], audio: ["src"], video: ["src", "poster"], track: ["src"], input: ["src"], embed: ["src"] };
  /** HTML-дегі код пен стиль жолдарын ауыстырып, дайын денесін қайтарады. */
  function page(P, h, file) {
    const E = edits(h), T = scan(h), local = (u) => join(file, u.replace(/[?#].*$/, ""));
    const put = (s) => `<script>__wd.run(${P.scripts.push(s) - 1})</script>`;
    const css = (text, a) => { const m = a ? ` media="${enc(a)}"` : ""; return LOOK.test(text) || /<\/style/i.test(text) ? `<style data-wd${m}></style><script>__wd.css(${P.css.push(text) - 1})</script>` : `<style data-wd${m}>${text}</style>`; };
    let doctype = -1;
    for (const t of T) {
      if (t.n === "!doctype") { if (doctype < 0 && !h.slice(0, t.s).replace(/<!--[\s\S]*?-->/g, "").trim()) doctype = t.e; continue; }
      if (t.close) continue;
      for (const a of t.attrs) {
        if (/^on[a-z]+$/.test(a.n) && /\b(?:for|while|do)\b/.test(a.v) && root.AO17LZ) { const w = weave(a.v, "x.js", P.loops, lineAt(h, a.s) - 1, file); if (!w.bad) E.add(a.s, `${a.n}="${enc(w.E.done())}"`, a.e - a.s); }
        if (a.n === "style" && /\burl\(/i.test(a.v)) E.add(a.s, `style="${enc(cssText(P, a.v, file))}"`, a.e - a.s);
      }
      if (t.n === "link") {
        const rel = (attr(t, "rel") || "").toLowerCase().split(/\s+/), href = attr(t, "href");
        if (href === null) continue;
        if (!rel.includes("stylesheet")) { if (rel.some((r) => /^(preload|modulepreload|prefetch|prerender|preconnect|dns-prefetch|manifest)$/.test(r))) { const a = t.attrs.find((x) => x.n === "href"); E.add(a.s, `data-wd-href="${enc(href)}"`, a.e - a.s); } continue; }
        E.add(t.s + 5, " disabled");
        if (rel.includes("alternate") || attr(t, "disabled") !== null) continue;
        if (outside(href)) { P.notes.push(`${href}: құмсалғышта интернет жоқ, сондықтан сыртқы файл ашылмайды.`); continue; }
        const f = local(href);
        if (!has(P.files, f)) { P.notes.push(`Стиль файлы табылмады (404): ${href}.${list(Object.keys(P.files).filter((x) => ext(x) === "css"))}`); continue; }
        P.cssSeen.add(f);
        E.add(t.e, css(cssText(P, P.files[f], f, [f]), attr(t, "media")));
      } else if (t.n === "style") {
        const text = h.slice(t.cs, t.ce), n = cssText(P, text, file);
        if (LOOK.test(n)) { E.add(t.cs, "", t.ce - t.cs); const e = h.indexOf(">", t.ce); E.add(e < 0 ? h.length : e + 1, (e < 0 ? "</style>" : "") + `<script>__wd.css(${P.css.push(n) - 1})</script>`); } else if (n !== text) E.add(t.cs, n, t.ce - t.cs);
      } else if (t.n === "script") {
        const type = (attr(t, "type") || "").trim().toLowerCase(), src = attr(t, "src"), end = (() => { const e = h.indexOf(">", t.ce); return t.ce >= h.length ? h.length : e < 0 ? h.length : e + 1; })();
        const babel = /^(text\/(babel|jsx|typescript)|application\/typescript)$/.test(type), mod = type === "module" || babel;
        if (type && !mod && !/^((text|application)\/(x-)?(java|ecma)script)$/.test(type)) { if (type === "importmap") E.add(t.s, `<script type="wd-importmap">`, t.e - t.s); continue; }
        const a = Object.fromEntries(t.attrs.map((x) => [x.n, x.v])), as = babel ? (/typescript/.test(type) ? "x.tsx" : "x.jsx") : "x.js", over = (s) => E.add(t.s, put(s), end - t.s);
        if (src !== null) {
          if (outside(src)) { P.notes.push(/react|babel/i.test(src) ? `${src}: сыртқы скрипт жүктелмейді. React бұл жерде дайын тұр: import { useState } from "react"` : `${src}: құмсалғышта интернет жоқ, сондықтан сыртқы скрипт жүктелмейді.`); over({ f: src, skip: true, src: true, a, c: "" }); continue; }
          const r = resolve(P.files, file, "./" + src.replace(/[?#].*$/, "").replace(/^\.?\//, ""), false), f = r.f;
          if (!f || !isCode(f)) { P.notes.push(`Скрипт табылмады (404): ${src}.${r.near ? ` «${r.near}» деген файл бар.` : list(Object.keys(P.files).filter(isCode))}`); over({ f: src, skip: true, src: true, a, c: "" }); continue; }
          P.ran.add(f);
          if (mod) { const ok = addModule(P, f, P.files[f]); over({ f, t: "module", src: true, a, skip: !ok, c: "" }); } else over(classicScript(P, P.files[f], f, { a, src: true, defer: attr(t, "defer") !== null || attr(t, "async") !== null }));
        } else {
          const code = h.slice(t.cs, t.ce), shift = lineAt(h, t.cs) - 1;
          if (!code.trim()) { over({ f: file, skip: true, a, text: code, c: "" }); continue; }
          if (mod) { const key = `${file}#${P.scripts.length + 1}`, ok = addModule(P, file, code, { key, as, shift }); over({ f: key, t: "module", a, skip: !ok, text: code, c: "" }); } else over(classicScript(P, code, file, { a, shift, as }));
        }
      } else if (t.n === "meta") {
        const a = t.attrs.find((x) => x.n === "http-equiv");
        if (a && /^(refresh|content-security-policy.*|x-frame-options)$/i.test(a.v)) E.add(a.s, `data-wd-http-equiv="${enc(a.v)}"`, a.e - a.s);
      } else if (t.n === "base" || t.n === "object" || t.n === "iframe") {
        const a = t.attrs.find((x) => x.n === (t.n === "base" ? "href" : t.n === "object" ? "data" : "src"));
        if (a) { E.add(a.s, `data-wd-${a.n}="${enc(a.v)}"`, a.e - a.s); if (t.n !== "base") P.notes.push(`<${t.n}>: ${a.v} құмсалғышта ашылмайды, нағыз бетте ашылады.`); }
      } else if (MEDIA[t.n]) {
        for (const a of t.attrs) {
          if (!MEDIA[t.n].includes(a.n)) continue;
          const v = a.n === "srcset" ? a.v.split(",").map((s) => { const [u, ...d] = s.trim().split(/\s+/); return u ? [assetUrl(P, u, file, "Сурет"), ...d].join(" ") : ""; }).filter(Boolean).join(", ") : assetUrl(P, a.v, file, t.n === "img" || a.n === "poster" ? "Сурет" : "Файл");
          E.add(a.s, `${a.n}="${enc(v)}" data-wd-${a.n}="${enc(a.v)}"`, a.e - a.s);
        }
      }
    }
    const body = E.done(), cut = doctype < 0 ? 0 : doctype;
    return { doctype: doctype >= 0, full: T.some((t) => !t.close && t.n === "html"), piece: !T.some((t) => !t.close && /^(!doctype|html|head|body)$/.test(t.n)), head: h.slice(0, cut), rest: doctype < 0 ? body : body.slice(cut + 0) };
  }

  /** Жоба -> {html, loops, notes, errors}. spec: {files: [{n, c}], kind, page, mode, scheme, store, db, …}. */
  function build(spec) {
    const files = {};
    spec.files.forEach((f) => { files[f.n] = f.c.replace(/\r\n?/g, "\n"); });
    const names = Object.keys(files), kind = spec.kind, react = kind === "react" || names.some((n) => /\.[jt]sx$/.test(n));
    const P = {
      files, react, bundler: react || kind === "ts" || names.some((n) => /\.tsx?$/.test(n)), loops: [], notes: [], errors: [], scripts: [], css: [], mods: {}, badMods: new Set(), tops: {}, dflt: {}, ran: new Set(), cssSeen: new Set(), addCss: [], told: new Set(),
      assets: Object.assign({}, spec.assets, Object.fromEntries(names.filter((n) => ext(n) === "svg").map((n) => [n, svgUrl(files[n])])), Object.fromEntries(names.filter((n) => ext(n) === "vtt").map((n) => [n, "data:text/vtt;charset=utf-8," + encodeURIComponent(files[n])]))),
      useReact: react,
    };
    const pages = names.filter((n) => ext(n) === "html"), pg = spec.page && has(files, spec.page) ? spec.page : has(files, "index.html") ? "index.html" : pages[0];
    const h = pg ? page(P, files[pg], pg) : { doctype: true, full: true, head: "<!DOCTYPE html>", rest: '<html lang="kk"><head><meta charset="utf-8"><title></title></head><body></body></html>' };
    const code = names.filter((n) => isCode(n) && n !== "server.js"), entry = [], cfg = {};
    let app = null;
    const auto = kind !== "web" || h.piece;   // <html> жоқ шағын үзіндіге style.css пен script.js өзі қосылады, толық бетте <link> пен <script> керек
    if (!P.scripts.some((s) => s.src || (s.text || "").trim()) && auto) {   // бетте <script> жоқ: файлдар өзі іске қосылады
      const first = ["main", "index", "script", "app", "solution"].map((b) => code.find((n) => new RegExp(`^(?:src/)?${b}\\.[jt]sx?$`).test(n))).find(Boolean);
      if (react) {
        const main = code.find((n) => /^(?:src\/)?(?:main|index)\.[jt]sx?$/.test(n));
        if (main) { if (addModule(P, main, files[main])) entry.push({ f: main, t: "module", src: true, c: "" }); } else {
          app = code.find((n) => /^(?:src\/)?App\.[jt]sx?$/.test(n)) || code.find((n) => /\.[jt]sx$/.test(n) && /\bexport\s+default\b/.test(files[n])) || code[0];
          if (app && !addModule(P, app, files[app])) app = null; else if (app && !P.dflt[app]) { P.errors.push({ f: app, l: 0, msg: `Error: ${app} ішінде export default жоқ: бетке қай компонентті шығару керегі белгісіз.` }); app = null; }
        }
      } else if (kind === "ts" || code.some((n) => /\.tsx?$/.test(n))) {
        const used = new Set();
        code.forEach((n) => { for (const m of files[n].matchAll(/\bfrom\s*["'](\.[^"']+)["']/g)) { const r = resolve(files, n, m[1], true); if (r.f) used.add(r.f); } });
        const run = first ? [first] : code.filter((n) => !used.has(n)).slice(0, 8);
        run.forEach((n) => { if (addModule(P, n, files[n])) entry.push({ f: n, t: "module", src: true, c: "" }); });
      } else if (code.length) {
        const w = code.map((n) => weave(files[n], n, [], 0));
        if (w.some((x) => x.esm || x.tla)) {
          const used = new Set(w.flatMap((x, i) => x.imports.map((im) => resolve(files, code[i], im.s, false).f)));
          const main = first && !used.has(first) ? first : code.find((n) => !used.has(n)) || code[0];
          if (addModule(P, main, files[main])) entry.push({ f: main, t: "module", src: true, c: "" });
        } else {   // алдымен дайын берілген файл, содан кейін көмекшілер, соңында негізгі script.js
          const given = new Set(spec.files.filter((f) => f.ro).map((f) => f.n)), rank = (n) => (given.has(n) ? 0 : n === first ? 2 : 1);
          [...code].sort((a, b) => rank(a) - rank(b)).forEach((n) => entry.push(classicScript(P, files[n], n, { src: true })));
        }
      }
    }
    if (auto) names.filter((n) => ext(n) === "css" && !P.cssSeen.has(n)).forEach((n) => P.addCss.push([n, cssText(P, files[n], n, [n])]));
    if (has(files, "server.js") && !P.ran.has("server.js")) cfg.server = classicScript(P, files["server.js"], "server.js", { src: true });
    let api;
    if (has(files, "api.json")) try { api = JSON.parse(files["api.json"]); } catch (x) { P.errors.push({ f: "api.json", l: 0, msg: `SyntaxError: api.json ішінде JSON қате жазылған: ${x.message}` }); }
    Object.assign(cfg, {
      mode: spec.mode || "view", tok: "WD~TOKEN", limit: spec.limit, nodoctype: !h.doctype, names, pages, page: pg || "", scheme: spec.scheme, motion: spec.motion, api,
      assets: P.assets, files: Object.fromEntries(names.filter((n) => !/^(html|css)$/.test(ext(n)) && !isCode(n)).map((n) => [n, files[n]])), db: spec.db ? 1 : 0,
      scripts: P.scripts, css: P.css, entry, mods: Object.fromEntries(Object.entries(P.mods).filter(([k]) => !P.badMods.has(k))), tops: P.tops, react: P.useReact ? { app } : 0,
    });
    // doctype жоқ үзінді қазіргі ережемен салынады, ал <html> бар толық бетте doctype ұмытылса, браузердің ескі тәртібі сақталады
    const boot = `<meta data-wd-boot http-equiv="Content-Security-Policy" content="${CSP}">` + (P.useReact ? `<script data-wd-boot>${root.AO17_REACT_SRC || ""}</script>` : "") +
      `<script data-wd-boot>window.AO17WebLabFrame=${root.AO17WebLabFrame};</script>`;
    const start = (store) => `<script>AO17WebLabFrame(${JSON.stringify(Object.assign({}, cfg, { store })).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029")})</script>`;
    const extra = P.addCss.map(([, t]) => (LOOK.test(t) || /<\/style/i.test(t) ? `<style data-wd></style><script>__wd.css(${cfg.css.push(t) - 1})</script>` : `<style data-wd>${t}</style>`)).join("");
    const head = h.doctype ? h.head : h.full ? "" : "<!DOCTYPE html>";
    if (!h.doctype && h.full) cfg.nodoctype = false;
    return { html: (tok, store) => head + boot + start(store).replace("WD~TOKEN", tok) + extra + h.rest, loops: P.loops, notes: P.notes, errors: P.errors, react: P.useReact, page: pg || "", pages, tops: P.tops };
  }

  // ---------- Түсініктемелерді алып тастау (src() мен uses() үшін) ----------
  function bare(file, code) {
    const e = ext(file), gap = (m) => m.replace(/[^\n]/g, "");
    if (e === "html" || e === "svg") return code.replace(/<!--[\s\S]*?-->/g, gap);
    if (e === "css") return code.replace(/\/\*[\s\S]*?\*\//g, gap);
    if (e === "sql") return code.replace(/'(?:[^']|'')*'|"[^"]*"|--[^\n]*|\/\*[\s\S]*?\*\//g, (m) => (/^['"]/.test(m) ? m : ""));
    if (!isCode(file) || !root.AO17LZ) return code;
    const E = edits(code);
    tree(code, file).iterate({ enter(n) { if (n.name === "LineComment" || n.name === "BlockComment") E.add(n.from, gap(code.slice(n.from, n.to)), n.to - n.from); } });
    return E.done();
  }

  // ---------- Тексеру өрнегі ----------
  const CALM = /^(\$|\$\$|text|css|rect|color|near|eq|src|uses|visible|data|Number|String|Boolean|parseInt|parseFloat|Math|Array|Object|JSON|getComputedStyle)$/;
  const PURE = /^(map|filter|every|some|find|findIndex|includes|indexOf|join|slice|trim|toLowerCase|toUpperCase|startsWith|endsWith|split|replace|replaceAll|match|matches|closest|querySelector|querySelectorAll|getAttribute|hasAttribute|contains|test|exec|at|flat|flatMap|reduce|round|abs|max|min|floor|ceil|from|keys|values|entries|toFixed|item|concat|compareDocumentPosition|getPropertyValue|stringify|isArray|fill|toString|localeCompare|supports|getBoundingClientRect)$/;
  /** {code, passive, parts}. passive - бетті өзгертпейтін тексеру (бір терезені бірнешеуі бөлісе алады); parts - reload() бойынша бөліктер. */
  function prepTest(src) {
    const parts = src.split(/^[ \t]*await\s+reload\(\s*\);?|;\s*await\s+reload\(\s*\);?/m).map((s) => s.trim()), out = [];
    let passive = parts.length === 1;
    parts.forEach((c, i) => {
      let code = c;
      if (root.AO17LZ) {
        const one = c.replace(/;\s*$/, ""), expr = !tree(`(${one}\n)`, "x.js").cursor().node.toString().includes("⚠") && !/^\s*(?:const|let|var|return|if|for|while|function|class|await\s+[^;]*;)/.test(one);
        const text = expr ? `(${one}\n)` : one, t = tree(text, "x.js"), E = edits(text);
        const value = (n, or) => {   // нәтиже тұрған жер: салыстырудың екі жағын есте қалдырамыз
          if (!n) return;
          if (n.name === "ParenthesizedExpression") return value(kids(n)[1], or);
          if (n.name === "ConditionalExpression") return;
          if (n.name === "SequenceExpression") return value(n.lastChild, or);
          if (n.name === "CallExpression") { const f = n.firstChild; if (f && /^(eq|near)$/.test(text.slice(f.from, f.to))) E.add(f.from, "__cmp." + text.slice(f.from, f.to), f.to - f.from); return; }
          if (n.name !== "BinaryExpression") return;
          const [a, op, b] = kids(n), o = op && text.slice(op.from, op.to);
          if (o === "&&") { value(a, or); value(b, or); } else if (o === "||") value(a, true); else if (op && op.name === "CompareOp" && /^(===?|!==?|[<>]=?)$/.test(o)) { E.add(n.from, `__cmp.op(${JSON.stringify(o)},`); E.add(op.from, ",", op.to - op.from); E.add(n.to, ")"); }
        };
        if (expr) value(t.topNode.firstChild.firstChild); else t.iterate({ enter(n) { if (n.name === "ReturnStatement") value(kids(n.node)[1]); if (/^(ArrowFunction|FunctionExpression|FunctionDeclaration)$/.test(n.name)) return false; } });
        code = E.done();
        if (expr) code = code.slice(1, -1).replace(/\n$/, "");
        if (passive) {
          const mine = new Set();
          t.iterate({ enter(n) { if (n.name === "VariableDefinition") mine.add(text.slice(n.from, n.to)); } });
          t.iterate({ enter(n) {
            if (/^(AwaitExpression|AssignmentExpression|PostfixExpression|NewExpression|DynamicImport|ForStatement|WhileStatement)$/.test(n.name) || (n.name === "UnaryExpression" && /^(\+\+|--|delete)/.test(text.slice(n.from, n.to)))) passive = false;
            if (n.name === "CallExpression") { const f = n.node.firstChild, s = text.slice(f.from, f.to); if (f.name === "MemberExpression" ? !PURE.test((/\.([\w$]+)$/.exec(s) || ["", ""])[1]) : !(f.name === "VariableName" && (CALM.test(s) || mine.has(s)))) passive = false; }
          } });
        }
      }
      out.push(code);
    });
    return { parts: out, passive: passive && !!root.AO17LZ };
  }
  /** Код құрылымында қате бар ма (жазып жатқанда өзі іске қосылмауы үшін). */
  function broken(file, code) {
    if (!isCode(file) || !root.AO17LZ) return null;
    let at = null;
    const c = noAttrs(code);
    tree(c, file).iterate({ enter(n) { if (at === null && n.type.isError) at = n.from; } });
    return at;
  }
  root.AO17WebLabBuild = { build, scan, bare, prepTest, broken, strip, weave, ext, isCode, join, lineAt, CSP };
})(typeof window !== "undefined" ? window : globalThis);
