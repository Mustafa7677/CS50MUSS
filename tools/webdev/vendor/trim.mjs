/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
// Тип сипаттамаларын ықшамдау: түсіндірмелері алынады, ал DOM-нан курсқа керек бөлігі ғана қалады.
// Қалған мүшелердің мәтіні ресми файлдағыдай: null-дары да, дәл типтері де сақталады.
import ts from "typescript";

const printer = ts.createPrinter({ removeComments: true, newLine: ts.NewLineKind.LineFeed });
const parse = (name, text) => ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true);
const slim = (s) => s.replace(/^[ \t]+/gm, "").replace(/\n{2,}/g, "\n").trim() + "\n";

/** Түсіндірмесіз, шегініссіз мәтін. */
export function strip(name, text) {
  const sf = parse(name, text);
  return slim(sf.statements.map((s) => printer.printNode(ts.EmitHint.Unspecified, s, sf)).join("\n"));
}

/** Файлдың жоғарғы деңгейінде жарияланған атаулар. */
export function names(name, text) {
  const out = new Set();
  for (const s of parse(name, text).statements) {
    if (s.name) out.add(s.name.text);
    if (ts.isVariableStatement(s)) s.declarationList.declarations.forEach((d) => out.add(d.name.text));
  }
  return out;
}

const left = (n) => { while (ts.isQualifiedName(n) || ts.isPropertyAccessExpression(n)) n = n.left || n.expression; return n.text; };
/** Түйін ішінде аталған, бірақ өз тип параметрі емес типтер. */
function refs(node) {
  const own = new Set(), out = new Set();
  (function walk(n) {
    if (ts.isTypeParameterDeclaration(n)) own.add(n.name.text);
    if (ts.isTypeReferenceNode(n)) out.add(left(n.typeName));
    else if (ts.isTypeQueryNode(n)) out.add(left(n.exprName));
    else if (ts.isExpressionWithTypeArguments(n)) out.add(left(n.expression));
    ts.forEachChild(n, walk);
  })(node);
  own.forEach((x) => out.delete(x));
  return out;
}

/**
 * lib.dom.d.ts: keep тізіміндегі интерфейстер, олардың түсінікті мүшелері және сол типтермен ғана жазылатын айнымалы, функция, тип атаулары.
 * Белгісіз тип аталған мүше түгел алынады (мысалы, WebGL не MathML туралы нұсқасы).
 */
export function trimDom(text, want, drop, globals, own = "", report = null) {
  const mine = names("own.d.ts", own);   // own: тізбегі тым ұзын типтердің ықшам нұсқасы (мысалы, BodyInit ішінен ағындар алынған)
  const sf = parse("dom.d.ts", text), keep = new Set(want), known = new Set([...globals, ...want, ...mine, "this", "globalThis"]), aliases = new Map(), calls = new Map();
  const F = ts.factory;
  for (const s of sf.statements) if (ts.isInterfaceDeclaration(s) && !keep.has(s.name.text) && s.members.length === 1 && ts.isCallSignatureDeclaration(s.members[0])) calls.set(s.name.text, s);   // кері шақыру түрлері
  for (const s of sf.statements) if (ts.isTypeAliasDeclaration(s) && !drop.has(s.name.text) && !mine.has(s.name.text)) aliases.set(s.name.text, s);
  aliases.forEach((_, k) => known.add(k));
  calls.forEach((_, k) => { keep.add(k); known.add(k); });
  for (let again = true; again;) {   // танылмаған типке сүйенген атаулар біртіндеп түседі
    again = false;
    for (const [k, s] of calls) if ([...refs(s)].some((r) => !known.has(r))) { calls.delete(k); keep.delete(k); known.delete(k); again = true; }
    for (const [k, s] of aliases) if ([...refs(s.type)].some((r) => !known.has(r) && !(s.typeParameters || []).some((p) => p.name.text === r))) { aliases.delete(k); known.delete(k); again = true; }
  }
  const ok = (node, extra = []) => ![...refs(node)].some((r) => !known.has(r) && !extra.includes(r));
  const seen = new Set(), used = new Set(), out = [];
  const members = (list, extra) => list.filter((m) => !(m.name && drop.has(m.name.text)) && (ok(m, extra) || (report && refs(m).forEach((r) => known.has(r) || extra.includes(r) || report.set(r, (report.get(r) || 0) + 1)), false)));
  for (const s of sf.statements) {
    if (ts.isInterfaceDeclaration(s) && keep.has(s.name.text)) {
      seen.add(s.name.text);
      const own = (s.typeParameters || []).map((p) => p.name.text);
      const heritage = (s.heritageClauses || []).map((h) => F.updateHeritageClause(h, h.types.filter((t) => known.has(left(t.expression))))).filter((h) => h.types.length);
      out.push(F.updateInterfaceDeclaration(s, s.modifiers, s.name, s.typeParameters, heritage, members(s.members, own)));
    } else if (ts.isVariableStatement(s)) {
      const d = s.declarationList.declarations[0], n = d.name.text;
      if (drop.has(n)) continue;
      if (d.type && ts.isTypeLiteralNode(d.type)) {
        if (!keep.has(n) && !(ok(d.type) && /^(Image|Audio|Option)$/.test(n))) continue;
        const type = F.updateTypeLiteralNode(d.type, F.createNodeArray(members(d.type.members, [])));
        out.push(F.updateVariableStatement(s, s.modifiers, F.updateVariableDeclarationList(s.declarationList, [F.updateVariableDeclaration(d, d.name, d.exclamationToken, type, undefined)])));
      } else if (ok(s)) out.push(s);
    } else if (ts.isFunctionDeclaration(s) && !drop.has(s.name.text) && ok(s)) out.push(s);
  }
  out.forEach((s) => refs(s).forEach((r) => used.add(r)));
  for (let n = -1; n !== used.size;) { n = used.size; aliases.forEach((s, k) => used.has(k) && refs(s).forEach((r) => used.add(r))); }
  aliases.forEach((s, k) => { if (used.has(k) || k === "HeadersInit") out.push(s); });
  const missing = [...keep].filter((k) => !seen.has(k));
  if (missing.length) throw new Error("lib.dom.d.ts ішінде жоқ: " + missing.join(", "));
  return slim(out.map((s) => printer.printNode(ts.EmitHint.Unspecified, s, sf)).join("\n") + "\n" + own);
}

/** csstype-тан React үшін ықшам CSSProperties: әр қасиет аты және тек белгілі сөздерден тұратын мәндердің тізімі. */
export function cssProps(text) {
  const sf = parse("csstype.d.ts", text), props = new Map(), unions = new Map(), data = new Map();
  for (const s of sf.statements) {
    if (ts.isInterfaceDeclaration(s) && /^(StandardLonghandProperties|StandardShorthandProperties)$/.test(s.name.text)) for (const m of s.members) if (m.name && ts.isIdentifier(m.name)) props.set(m.name.text, m.type.getText(sf));
    if (ts.isModuleDeclaration(s) && s.name.text === "DataType") for (const t of s.body.statements) if (ts.isTypeAliasDeclaration(t)) data.set(t.name.text, t.type.getText(sf));
    if (ts.isModuleDeclaration(s) && s.name.text === "Property") for (const t of s.body.statements) if (ts.isTypeAliasDeclaration(t)) unions.set(t.name.text, t.type);
  }
  const lines = [], numeric = (t) => /^(TLength|\(?number)/.test(t) || (/^DataType\.(\w+)/.test(t) && /\bnumber\b|TLength/.test(data.get(RegExp.$1) || ""));
  for (const [p, type] of props) {
    const u = unions.get((/Property\.(\w+)/.exec(type) || [])[1]);
    const parts = u ? (ts.isUnionTypeNode(u) ? u.types : [u]).map((t) => t.getText(sf)) : ["string"];
    const open = parts.some((t) => !/^["']|^Globals$/.test(t)), words = parts.filter((t) => /^["']/.test(t) && !/-(webkit|moz|ms|khtml)-/.test(t));
    const num = parts.some(numeric);
    lines.push(`${p}?: ${open || !words.length ? (num || !u ? "string | number" : "string") : [...words, "G"].join(" | ")} | undefined;`);
  }
  return `type G = "inherit" | "initial" | "unset" | "revert" | "revert-layer";\nexport interface CSSProperties {\n${lines.join("\n")}\n}\n`;
}

/** @types/react/index.d.ts: түсіндірмесіз, csstype-сыз, тәжірибелік бөліктерсіз. */
export function trimReact(text, css) {
  const sf = parse("react.d.ts", text), F = ts.factory;
  const gone = /^(UNSAFE_|DO_NOT_USE|unstable_|experimental_)/;
  const visit = (ctx) => (root) => ts.visitNode(root, function v(n) {
    if (ts.isImportDeclaration(n) && /csstype|prop-types/.test(n.moduleSpecifier.getText(sf))) return undefined;
    if (ts.isInterfaceDeclaration(n) && n.name.text === "CSSProperties") return undefined;
    if (ts.isTypeElement(n) && n.name && ts.isIdentifier(n.name) && gone.test(n.name.text)) return undefined;
    return ts.visitEachChild(n, v, ctx);
  });
  const r = ts.transform(sf, [visit]);
  const t = slim(printer.printFile(r.transformed[0]));
  if (!/declare namespace React \{/.test(t)) throw new Error("React аттар кеңістігі табылмады");
  void F;
  return t.replace("declare namespace React {", "declare namespace React {\n" + css);
}
