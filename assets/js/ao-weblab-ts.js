/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
// «Веб-әзірлеу» зертханасы: TypeScript тип тексергіші. Жеке ағында (Worker) жұмыс істейді, сондықтан бетті тоқтатпайды.
// Компилятор assets/vendor/typescript/ ішінде: тек тип тексергіш, JavaScript-ке айналдыруды Sucrase жасайды (ao-weblab.js).
// Сұрау: { id, op: "check" | "complete" | "hover", files: [{ n, c }], react, types, main, file, pos } -> { id, ok, ... }.
// "xray": { files, react, file } -> бір файлдағы атаулардың типтері, тарылу, қателердің себебі («Рентген», ao-wx-type-core.js сипаттайды).
(() => {
  "use strict";
  const inWorker = typeof importScripts === "function" && typeof document === "undefined";
  if (inWorker) importScripts("../vendor/typescript/typescript.js", "../vendor/typescript/lib.js");
  const ts = self.ts, K = ts.SyntaxKind;
  const LIB = () => self.AO17TSLIB;

  // Беттерде кездесетін басқа файл түрлері және тип тексерулерінің екі көмекшісі
  const ENV = `declare module "*.css" { const url: string; export default url; }
declare module "*.svg" { const url: string; export default url; }
declare module "*.png" { const url: string; export default url; }
declare module "*.jpg" { const url: string; export default url; }
`;
  const TEST = `type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
type Expect<T extends true> = T;
`;
  const OPTIONS = {
    strict: true, target: 99, module: 99, moduleResolution: 100, moduleDetection: 3, jsx: 4, noEmit: true, noLib: true, types: [], skipLibCheck: true,
    allowJs: true, resolveJsonModule: true, esModuleInterop: true, allowImportingTsExtensions: true, noErrorTruncation: false, ignoreDeprecations: "6.0",
  };
  const cache = new Map();   // аты -> { text, sf }: кітапхана сипаттамасы бір-ақ рет талданады
  function source(name, text, opt) {
    const old = cache.get(name);
    if (old && old.text === text) return old.sf;
    const kind = { ts: 3, tsx: 4, js: 1, jsx: 2, json: 6 }[name.split(".").pop()];
    const sf = ts.createSourceFile(name, text, opt, true, kind);
    cache.set(name, { text, sf });
    return sf;
  }

  /** files: оқушының файлдары; extra: типтік тексеру үшін файлға жалғанған мәтін. */
  function program(req) {
    const all = new Map();
    const lib = LIB();
    for (const k of Object.keys(lib)) if (req.react || !k.startsWith("node_modules/")) all.set("/" + k, lib[k]);
    all.set("/env.d.ts", ENV);
    if (req.types) all.set("/test.d.ts", TEST);
    for (const f of req.files) if (/\.(tsx?|jsx?|json)$/.test(f.n)) all.set("/" + f.n, f.c);
    const dirs = new Set(["/"]);
    all.forEach((_, n) => { let i = n.length; while ((i = n.lastIndexOf("/", i - 1)) > 0) dirs.add(n.slice(0, i)); });
    const host = {
      getSourceFile: (n, opt) => (all.has(n) ? source(n, all.get(n), opt) : undefined),
      getDefaultLibFileName: () => "/none.d.ts", writeFile() {}, getCurrentDirectory: () => "/", getCanonicalFileName: (n) => n, useCaseSensitiveFileNames: () => true, getNewLine: () => "\n",
      fileExists: (n) => all.has(n), readFile: (n) => all.get(n), directoryExists: (n) => dirs.has(n.replace(/(.)\/$/, "$1")), getDirectories: () => [],
    };
    const roots = [...[...all.keys()].filter((k) => k.startsWith("/lib.") || k.endsWith("/react/global.d.ts")), "/env.d.ts", ...(req.types ? ["/test.d.ts"] : []), ...req.files.filter((f) => /\.tsx?$/.test(f.n)).map((f) => "/" + f.n)];
    return ts.createProgram(roots, OPTIONS, host);
  }

  function row(d, name) {
    const sf = d.file, a = d.start || 0, b = a + (d.length || 0);
    const p = sf ? ts.getLineAndCharacterOfPosition(sf, a) : { line: 0, character: 0 }, q = sf ? ts.getLineAndCharacterOfPosition(sf, b) : p;
    return { file: name || (sf ? sf.fileName.slice(1) : ""), line: p.line + 1, col: p.character + 1, line2: q.line + 1, col2: q.character + 1, start: a, end: b, code: d.code, msg: ts.flattenDiagnosticMessageText(d.messageText, "\n") };
  }

  function check(req) {
    const files = req.files.map((f) => ({ n: f.n, c: f.c }));
    let from = Infinity, at = "", tl = 0;
    if (req.types) {
      const own = /^\s*import\b/m.test(req.types), ext = req.react ? "tsx" : "ts";
      if (own) { at = "types-test." + ext; from = 0; files.push({ n: at, c: req.types }); } else {
        const f = files.find((x) => x.n === req.main) || files.find((x) => /\.tsx?$/.test(x.n));
        at = f.n;
        f.c = f.c.replace(/\s*$/, "\n");
        from = f.c.length;
        tl = f.c.split("\n").length - 1;
        f.c += req.types;
      }
    }
    const pr = program({ ...req, files }), out = [], types = [];
    for (const f of files) {
      const sf = /\.tsx?$/.test(f.n) && pr.getSourceFile("/" + f.n);
      if (!sf) continue;
      const syn = pr.getSyntacticDiagnostics(sf);
      for (const d of [...syn, ...(syn.length ? [] : pr.getSemanticDiagnostics(sf))]) {
        const r = row(d);
        if (f.n === at && r.start >= from) { r.line -= tl; types.push(r); } else out.push(r);
      }
    }
    return { diags: out.slice(0, 60), types };
  }

  // ---------- Автотолықтыру мен меңзер астындағы тип ----------
  const start = (n) => ts.getTokenPosOfNode(n), raw = (x) => String(x || "").replace(/^___/, "__"), nm = (s) => raw(s.escapedName);
  function tokenAt(sf, pos, after) {   // pos-та тұрған ең кіші түйін (after: таңбаның өзі, әйтпесе алдындағысы)
    let node = sf;
    for (;;) {
      let next = null;
      ts.forEachChild(node, (c) => { if (!next && c.pos <= pos && (after ? pos < c.end : pos <= c.end)) next = c; });
      if (!next) return node;
      node = next;
    }
  }
  const KIND = (s) => {
    const f = s.flags, F = ts.SymbolFlags;
    if (f & (F.Function | F.Method)) return "function";
    if (f & F.Class) return "class";
    if (f & (F.Interface | F.TypeAlias | F.TypeParameter)) return "type";
    if (f & F.Enum) return "enum";
    if (f & (F.Property | F.Accessor)) return "property";
    return f & F.Alias ? "namespace" : "variable";
  };
  const short = (s) => (s.length > 90 ? s.slice(0, 88) + "…" : s);
  function complete(req) {
    const pr = program(req), sf = pr.getSourceFile("/" + req.file), ck = pr.getTypeChecker();
    if (!sf) return { items: [] };
    const text = sf.text, word = /[\w$]*$/.exec(text.slice(0, req.pos))[0], from = req.pos - word.length;
    const items = new Map(), F = ts.SymbolFlags;
    const add = (s, node, boost) => {
      const label = nm(s);
      if (!/^[A-Za-z_$][\w$]*$/.test(label) || items.has(label) || (req.types && /^(Equal|Expect)$/.test(label))) return;
      let detail = "";
      if (items.size < 220) try { detail = short(ck.typeToString(ck.getTypeOfSymbolAtLocation(s, node), node)); } catch (e) { /* тип шықпаса, аты жеткілікті */ }
      if (detail === "any" && s.flags & (F.Interface | F.TypeAlias)) detail = "";
      items.set(label, { label, type: KIND(s), detail, boost });
    };
    const before = text.slice(0, from).replace(/\s+$/, "");
    if (/\?\.$|\.$/.test(before) && !/\d\.$/.test(before)) {
      const dot = before.length - (before.endsWith("?.") ? 2 : 1);
      let n = tokenAt(sf, dot);
      while (n.parent && n.parent.end === dot && n.parent.kind !== K.ExpressionStatement) n = n.parent;
      if (n.end !== dot) return { from, items: [] };
      const t = ck.getNonNullableType(ck.getTypeAtLocation(n));
      ck.getPropertiesOfType(ck.getApparentType(t)).forEach((s) => add(s, sf, 1));
      return { from, items: [...items.values()] };
    }
    const node = tokenAt(sf, req.pos);
    if (node.kind === K.StringLiteral || node.kind === K.NoSubstitutionTemplateLiteral) {   // "small" | "large" сияқты нұсқалар
      const t = ck.getContextualType(node), list = t ? (t.types || [t]) : [];
      return { from: start(node) + 1, items: list.filter((x) => typeof x.value === "string").map((x) => ({ label: x.value, type: "constant", detail: "", boost: 3 })) };
    }
    for (let n = node; n; n = n.parent) {   // объектінің не JSX тегінің өрістері
      if (n.kind !== K.ObjectLiteralExpression && n.kind !== K.JsxAttributes && n.kind !== K.JsxOpeningElement && n.kind !== K.JsxSelfClosingElement) { if (n.kind === K.Block || n.kind === K.JsxExpression) break; continue; }
      const box = n.attributes || n;
      if (/[:=]\s*$/.test(text.slice(0, from))) break;
      const t = ck.getContextualType(box);
      if (t) { const has = new Set((box.properties || []).map((p) => p.name && raw(p.name.escapedText || p.name.text))); ck.getPropertiesOfType(ck.getApparentType(ck.getNonNullableType(t))).forEach((s) => has.has(nm(s)) || add(s, sf, 3)); }
      if (n.kind !== K.ObjectLiteralExpression) return { from, items: [...items.values()] };
      break;
    }
    if (!word) return { from, items: [...items.values()] };
    const w = word.toLowerCase();
    let inType = false;   // тип жазылатын жерде тек типтер, код жазылатын жерде тек мәндер ұсынылады
    for (let n = node; n && !inType && n.kind !== K.Block; n = n.parent) inType = n.kind >= K.FirstTypeNode && n.kind <= K.LastTypeNode;
    for (const s of ck.getSymbolsInScope(node, inType ? F.Type | F.Alias : F.Value | F.Alias)) {
      if (!nm(s).toLowerCase().startsWith(w[0])) continue;
      const own = (s.declarations || []).some((d) => { const f = ts.getSourceFileOfNode(d).fileName; return req.files.some((x) => "/" + x.n === f); });
      add(s, node, own ? 2 : 0);
    }
    return { from, items: [...items.values()] };
  }
  function hover(req) {
    const pr = program(req), sf = pr.getSourceFile("/" + req.file), ck = pr.getTypeChecker();
    if (!sf) return {};
    const n = tokenAt(sf, req.pos, true);
    if (n.kind !== K.Identifier) return {};
    const s = ck.getSymbolAtLocation(n);
    if (!s) return {};
    const F = ts.SymbolFlags, type = () => ck.typeToString(ck.getTypeOfSymbolAtLocation(s, n), n);
    let text;
    if (s.flags & F.TypeAlias) text = `type ${nm(s)} = ${ck.typeToString(ck.getDeclaredTypeOfSymbol(s), n, 8388608)}`;
    else if (s.flags & F.Interface) text = `interface ${nm(s)} { ${ck.getPropertiesOfType(ck.getDeclaredTypeOfSymbol(s)).slice(0, 12).map(nm).join("; ")} }`;
    else if (s.flags & F.TypeParameter) text = `${nm(s)} (тип параметрі)`;
    else text = `${nm(s)}: ${type()}`;
    return { from: start(n), to: n.end, text: text.length > 400 ? text.slice(0, 398) + "…" : text };
  }

  let xr = null;
  function xray(req) {   // «Тип рентгені»: алғаш сұралғанда ғана жүктеледі
    if (!self.AO17TSX && inWorker) importScripts("ao-wx-type-core.js");
    xr = xr || self.AO17TSX(ts, program);
    return xr.xray(req);
  }

  function answer(req) {
    if (req.react && !LIB()["node_modules/react/index.d.ts"] && inWorker) importScripts("../vendor/typescript/lib-react.js");
    return { check, complete, hover, xray }[req.op](req);
  }
  if (inWorker) {
    self.onmessage = (e) => {
      const req = e.data;
      let res;
      try { res = { ok: true, ...answer(req) }; } catch (err) { res = { ok: false, error: String((err && err.message) || err) }; }
      self.postMessage({ id: req.id, ...res });
    };
    self.postMessage({ id: 0, ok: true, version: ts.version });
  } else self.AO17TS = { answer };
})();
