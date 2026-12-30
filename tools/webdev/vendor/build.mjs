/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* «Веб-әзірлеу» зертханасының бөгде кітапханаларын құрады: assets/vendor/{codemirror,sucrase,react,typescript}/.
   Репозиторийде node_modules болмауы үшін бөлек бумада іске қосылады:
     mkdir -p /tmp/wdv && cp -r tools/webdev/vendor/. /tmp/wdv && cd /tmp/wdv && npm ci && node build.mjs <репозиторий жолы>
   Нұсқалар package-lock.json-да бекітілген. Нәтиже қайталанады: екі рет құрса, бірдей файлдар шығады. */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { strip, names, trimDom, cssProps, trimReact } from "./trim.mjs";
import { KEEP, DROP, OWN } from "./dom-list.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url)), NM = path.join(HERE, "node_modules");
const OUT = path.join(path.resolve(process.argv[2] || path.join(HERE, "../../..")), "assets/vendor");
const read = (p) => fs.readFileSync(path.join(NM, p), "utf8");
const ver = (p) => JSON.parse(read(p + "/package.json")).version;
const write = (p, t) => { const f = path.join(OUT, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, t); if (/\.js$/.test(p)) console.log(p.padEnd(28), String(Buffer.byteLength(t)).padStart(9), "байт, gzip", zlib.gzipSync(t, { level: 9 }).length); };
/** IIFE мәтінінің ішінде `</script` мен `<!--` болмауы керек: құмсалғышқа тікелей салынады. */
const inlineSafe = (t) => t.replace(/<\/(script)/gi, "<\\/$1").replace(/<!--/g, "<\\!--").replace(/<(script)/gi, "\\x3c$1");
const common = { bundle: true, minify: true, target: "es2020", legalComments: "none", charset: "ascii", write: false, logLevel: "warning", absWorkingDir: HERE, metafile: true };
async function pack(opt) {
  const r = await build({ ...common, ...opt });
  const used = new Set();
  for (const f of Object.keys(r.metafile.inputs)) { const m = /node_modules\/((?:@[^/]+\/)?[^/]+)\//.exec(f); if (m) used.add(m[1]); }
  return { text: r.outputFiles[0].text, used: [...used].sort() };
}
/** Бір бумадағы лицензиялар: бірдей мәтін бір рет жазылады. */
function licences(dir, title, pkgs, note = "") {
  const by = new Map();
  for (const p of pkgs) {
    const f = fs.readdirSync(path.join(NM, p)).find((x) => /^licen[cs]e/i.test(x));
    if (!f) throw new Error("лицензия файлы жоқ: " + p);
    const t = read(p + "/" + f).replace(/\r/g, "").trim();
    by.set(t, [...(by.get(t) || []), `${p} ${ver(p)}`]);
  }
  write(`${dir}/LICENSE`, `${title}\n\n${note ? note + "\n\n" : ""}` + [...by].map(([t, p]) => `${"=".repeat(72)}\n${p.join(", ")}\n${"=".repeat(72)}\n${t}\n`).join("\n"));
}
const banner = (name, pkgs, lic) => `/*! ${name}: ${pkgs.map((p) => p + " " + ver(p)).join(", ")}. ${lic} (LICENSE осы бумада). Құрылған: tools/webdev/vendor */\n`;

// ---------- 1. Синтаксис талдағыштар және редактор ----------
const LZ = { "@lezer/common": "common", "@lezer/lr": "lr", "@lezer/highlight": "highlight", "@lezer/javascript": "js", "@lezer/html": "html", "@lezer/css": "css" };
const lz = await pack({ entryPoints: ["src/lezer.js"], format: "iife" });
const exportsOf = {};
for (const k in LZ) exportsOf[k] = Object.keys(await import(k)).filter((n) => n !== "default");
const shared = { name: "lezer-global", setup(b) {
  b.onResolve({ filter: /^@lezer\// }, (a) => ({ path: a.path, namespace: "lezer-global" }));
  b.onLoad({ filter: /.*/, namespace: "lezer-global" }, (a) => ({ contents: `const m = window.AO17LZ.${LZ[a.path]};\n` + exportsOf[a.path].map((n) => `export const ${n} = m.${n};`).join("\n") }));
} };
const cm = await pack({ entryPoints: ["src/codemirror.js"], format: "iife", globalName: "AO17CM", plugins: [shared] });
const cmAll = [...new Set([...lz.used, ...cm.used, ...Object.keys(LZ)])].sort();
write("codemirror/lezer.js", banner("Lezer", lz.used, "MIT") + lz.text);
write("codemirror/codemirror.js", banner("CodeMirror", cm.used, "MIT") + cm.text);
licences("codemirror", "CodeMirror 6 және Lezer (редактор мен синтаксис талдағыштар)", cmAll);

// ---------- 2. Sucrase ----------
const stubs = { name: "stubs", setup(b) {
  b.onResolve({ filter: /^ts-interface-checker$/ }, () => ({ path: path.join(HERE, "src/stub-ts-interface-checker.js") }));
  b.onResolve({ filter: /^@jridgewell\/gen-mapping$/ }, () => ({ path: path.join(HERE, "src/stub-gen-mapping.js") }));
} };
const su = await pack({ entryPoints: ["src/sucrase.js"], format: "iife", globalName: "AO17SU", plugins: [stubs] });
write("sucrase/sucrase.js", banner("Sucrase", su.used, "MIT") + su.text);
licences("sucrase", "Sucrase (TypeScript пен JSX-ті JavaScript-ке айналдыру)", su.used);

// ---------- 3. React: құмсалғыш ішінде орындалатын мәтін ----------
const re = await pack({ entryPoints: ["src/react.js"], format: "iife", define: { "process.env.NODE_ENV": '"development"' } });
write("react/react.js", banner("React", re.used, "MIT") + `window.AO17_REACT_SRC = ${JSON.stringify(inlineSafe(re.text)).replace(/<\//g, "<\\/")};\n`);
licences("react", "React (құмсалғышта орындалатын әзірлеуші нұсқасы)", re.used);

// ---------- 4. TypeScript: тек тип тексергіш ----------
const full = read("typescript/lib/typescript.js");
const at = (s) => { const i = full.indexOf(s); if (i < 0) throw new Error("typescript.js өзгерген: " + s); return i; };
let core = full.slice(at("// src/compiler/corePublic.ts"), at("// src/jsTyping/_namespaces/ts.JsTyping.ts"));
const helpers = full.slice(at("var __defProp"), at("// src/typescript/typescript.ts"));
const cut = (head, tail, code) => { const i = core.indexOf(head); if (i < 0 || core.indexOf(head, i + 1) > 0) throw new Error("typescript.js өзгерген: " + head); const j = core.indexOf(tail, i); core = core.slice(0, i) + code + core.slice(j + tail.length); };
cut("var sys = (() => {", "\n})();\n", "var sys = void 0;\n");                                    // файл жүйесі жоқ
cut("function isNodeLikeSystem() {", "\n}\n", "function isNodeLikeSystem() { return false; }\n");
cut("function getTransformers(", "\n}\n", "function getTransformers() { return { scriptTransformers: emptyArray, declarationTransformers: emptyArray }; }\n");   // JavaScript шығарылмайды
cut("function emitFiles(", "\n}\n", "function emitFiles() { throw new Error('emit'); }\n");
cut("function getDeclarationDiagnostics(", "\n}\n", "function getDeclarationDiagnostics() { return emptyArray; }\n");
core = core.replace(/^(var [\w$]+ = )((?:new )?[\w$.]+\()/gm, (_, a, b) => `${a}/* @__PURE__ */ ${b}`);
const API = "createProgram createSourceFile forEachChild flattenDiagnosticMessageText getLineAndCharacterOfPosition getTokenPosOfNode getSourceFileOfNode SyntaxKind SymbolFlags TypeFlags NodeFlags ScriptTarget ScriptKind version".split(" ");
const tsc = await pack({ entryPoints: ["src/ts.js"], format: "iife", treeShaking: true, plugins: [{ name: "ts-core", setup(b) {
  b.onResolve({ filter: /^ts-core$/ }, () => ({ path: "ts-core", namespace: "ts-core" }));
  b.onLoad({ filter: /.*/, namespace: "ts-core" }, () => ({ contents: `${helpers}\n${core}\nexport { ${API.join(", ")} };` }));
} }] });
write("typescript/typescript.js", `/*! TypeScript ${ver("typescript")}, © Microsoft Corporation, Apache-2.0 (LICENSE осы бумада). ӨЗГЕРТІЛГЕН: тек тип тексергіш қалдырылған, файл жүйесі мен JavaScript шығару бөлігі алынған (tools/webdev/vendor/build.mjs) */\n` + tsc.text);

// Тип сипаттамалары: ES кітапханасы, DOM-ның курсқа керек бөлігі, React
const es = new Map();
(function load(n) {
  if (es.has(n)) return;
  es.set(n, "");
  const t = read(`typescript/lib/lib.${n}.d.ts`);
  for (const m of t.matchAll(/\/\/\/ <reference lib="([\w.]+)" \/>/g)) load(m[1]);
  es.set(n, strip(n, t));
  return load;
})("es2024");
for (const n of ["es2025.collection", "es2025.iterator", "es2025.promise"]) es.set(n, strip(n, read(`typescript/lib/lib.${n}.d.ts`)));
const known = new Set();
es.forEach((t, k) => names(k, t).forEach((x) => known.add(x)));
const dom = trimDom(read("typescript/lib/lib.dom.d.ts"), KEEP, DROP, known, OWN);
const isModule = (t) => /^export \{\s*\};$/m.test(t);   // модуль түріндегі сипаттама бөлек файл болып қалуы керек
const lib = { "lib.es.d.ts": [...es.values()].filter((t) => !isModule(t)).join("") };
es.forEach((t, k) => { if (isModule(t)) lib[`lib.${k}.d.ts`] = t; });
lib["lib.dom.d.ts"] = dom;
write("typescript/lib.js", `/*! TypeScript ${ver("typescript")} тип сипаттамалары, © Microsoft Corporation, Apache-2.0 (LICENSE осы бумада). ӨЗГЕРТІЛГЕН: түсіндірмелері мен курсқа керек емес бөлігі алынған */\nself.AO17TSLIB = Object.assign(self.AO17TSLIB || {}, ${JSON.stringify(lib)});\n`);
const react = {
  "node_modules/react/global.d.ts": strip("global.d.ts", read("@types/react/global.d.ts")),
  "node_modules/react/index.d.ts": trimReact(read("@types/react/index.d.ts"), cssProps(read("csstype/index.d.ts"))),
  "node_modules/react/jsx-runtime.d.ts": strip("jsx-runtime.d.ts", read("@types/react/jsx-runtime.d.ts")),
  "node_modules/react-dom/index.d.ts": strip("react-dom.d.ts", read("@types/react-dom/index.d.ts")),
  "node_modules/react-dom/client.d.ts": strip("client.d.ts", read("@types/react-dom/client.d.ts")),
};
write("typescript/lib-react.js", `/*! @types/react ${ver("@types/react")}, @types/react-dom ${ver("@types/react-dom")}, csstype ${ver("csstype")}, MIT (LICENSE осы бумада). ӨЗГЕРТІЛГЕН: түсіндірмелері алынған, CSS қасиеттері ықшамдалған */\nself.AO17TSLIB = Object.assign(self.AO17TSLIB || {}, ${JSON.stringify(react)});\n`);
write("typescript/LICENSE", `TypeScript ${ver("typescript")} (тип тексергіш және тип сипаттамалары)\n\nӨЗГЕРТІЛГЕН (Apache-2.0, 4-бөлім, b тармағы): AO17 командасы компилятордан тек тип тексергішті қалдырды,\nфайл жүйесі, JavaScript шығару және редактор қызметтерінің бөлігін алып тастады; lib.*.d.ts файлдарынан\nтүсіндірмелер мен курсқа керек емес интерфейстер алынды. Рецепті: tools/webdev/vendor/build.mjs, trim.mjs, dom-list.mjs.\nThis distribution is a modified version of TypeScript: only the type checker is kept.\n\n${"=".repeat(72)}\n${read("typescript/LICENSE.txt").replace(/\r/g, "").trim()}\n\n${"=".repeat(72)}\n@types/react ${ver("@types/react")}, @types/react-dom ${ver("@types/react-dom")}\n${"=".repeat(72)}\n${read("@types/react/LICENSE").replace(/\r/g, "").trim()}\n\n${"=".repeat(72)}\ncsstype ${ver("csstype")}\n${"=".repeat(72)}\n${read("csstype/LICENSE").replace(/\r/g, "").trim()}\n`);
write("typescript/ThirdPartyNoticeText.txt", read("typescript/ThirdPartyNoticeText.txt").replace(/\r/g, ""));
console.log("ES бөліктері:", es.size, "· DOM интерфейстері:", KEEP.size);
