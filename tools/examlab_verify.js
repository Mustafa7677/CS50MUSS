#!/usr/bin/env node
/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* Exam Lab генераторларын нақты компиляторлармен тексеру.
   Әр шаблоннан N сид × әр тіл нұсқа жасалады. Әр нұсқаның «тексерістері» (код, кіріс, күтілетін нәтиже) жиналып,
   C++ нұсқалары бір файлға (әрқайсысы өз namespace-інде), Java нұсқалары бір файлға (әрқайсысы өз static класында)
   біріктіріледі де, g++ -std=c++17 және javac арқылы компиляцияланады. Нәтиже интерпретатордың жауабымен салыстырылады.
   Қолданылуы: node tools/examlab_verify.js [сид саны=8] [шаблон сүзгісі]  →  docs/examlab-verify.json
   Компилятор жоқ болса, скрипт мұны айтып, тоқтайды (нәтиже «тексерілмеді» болып қалады). */
"use strict";
const fs = require("fs"), path = require("path"), os = require("os"), cp = require("child_process");
const ROOT = path.resolve(__dirname, "..");
const JS = path.join(ROOT, "assets/js");
global.XLI = require(path.join(JS, "xl-interp.js"));
const XLG = require(path.join(JS, "xl-gen.js"));
for (const extra of ["xl-traps.js", "xl-problems.js"]) if (fs.existsSync(path.join(JS, extra))) require(path.join(JS, extra));

const N = +process.argv[2] || 8;
const FILTER = process.argv[3] || "";
const PN = +process.env.XLV_PSEEDS || 6;
const OUT = path.join(ROOT, "docs/examlab-verify.json");
const has = (c) => { try { cp.execSync(c + " --version", { stdio: "ignore" }); return true; } catch (e) { return false; } };
if (!has("g++") || !has("javac")) { console.log("g++ не javac табылмады: тексеріс өткізілмеді."); process.exit(2); }

// ------------------------------------------------------------------ тексерістер
// {tid, seed, lang, role, code, input, expect, mode}: mode "out" - шығыс дәл сәйкес; "throw" - Java ерекшелігі; "differs" - дұрыс шығыстан өзгеше
function checksOf(it) {
  const base = { tid: it.tid, seed: it.seed, lang: it.lang };
  if (it.cx) return it.cx.programs.map((code, i) => Object.assign({}, base, { role: "cx" + it.cx.ns[i], code, input: "", expect: XLI.run(code, { lang: it.lang, maxSteps: 2e7 }).out, mode: "out", cx: it.cx, cxN: it.cx.ns[i] }));
  if (it.checks) return it.checks.map((c) => Object.assign({}, base, c));
  if (it.kind === "trace") return [Object.assign({}, base, { role: "trace", code: it.code, input: it.input || "", expect: it.answer, mode: "out" })];
  if (it.kind === "bug") {
    const r = [Object.assign({}, base, { role: "fixed", code: it.fixed, input: it.input || "", expect: it.goodOut, mode: "out" })];
    if (it.badKind === "output") r.push(Object.assign({}, base, { role: "buggy", code: it.code, input: it.input || "", expect: XLI.run(it.code, { lang: it.lang, input: it.input || "", maxSteps: 3e6 }).out, mode: "out" }));
    else if (it.badKind === "throw" && it.lang === "java") r.push(Object.assign({}, base, { role: "buggy", code: it.code, input: it.input || "", expect: it.goodOut, mode: "throw" }));
    else if (it.badKind === "limit") r.push(Object.assign({}, base, { role: "buggy", code: it.code, input: it.input || "", expect: "", mode: "skip" }));
    // ub: нақты компилятордың нәтижесі анықталмаған, сондықтан салыстырылмайды (интерпретатор ub деп таныды)
    return r;
  }
  return [];
}

// ------------------------------------------------------------------ C++: бір файл, әр бағдарлама өз namespace-інде
// Бірдей кодты бір рет компиляциялаймыз. Java-да барлығы бір JVM-де орындалады, ал static өрістер іске қосулар арасында
// сақталады: сондықтан тек есептердің коды (static күйді main-де қайта бастайды) біріктіріледі, қалғаны әрқашан жеке класс.
function uniqCodes(list, javaSafe) {
  const U = [], at = new Map();
  const idx = list.map((c, i) => {
    const key = !javaSafe || c.norm || c.mode === "wa" ? c.code : c.code + "\u0000" + i;
    if (!at.has(key)) { at.set(key, U.length); U.push(c.code); }
    return at.get(key);
  });
  return { U, idx };
}
function cppBundle(list) {
  const inc = new Set();
  const { U, idx } = uniqCodes(list);
  const parts = U.map((codeTxt, i) => {
    const lines = codeTxt.split("\n");
    const body = [];
    for (const l of lines) {
      const m = l.match(/^#include\s*<(\w+)>/);
      if (m) { inc.add(m[1]); continue; }
      if (/^using namespace std;/.test(l)) continue;
      body.push(l);
    }
    return `namespace p${i} {\n${body.join("\n").replace(/\bint main\(\)/, "int main_()")}\n}`;
  });
  inc.add("cstdlib"); inc.add("cstring"); inc.add("iostream");
  return [...inc].sort().map((h) => `#include <${h}>`).join("\n") + "\nusing namespace std;\n\n" + parts.join("\n\n") +
    `\n\nint main(int argc, char** argv) {\n    int k = atoi(argv[1]);\n    switch (k) {\n${list.map((_, i) => `        case ${i}: return p${idx[i]}::main_();`).join("\n")}\n    }\n    return 99;\n}\n`;
}
// ------------------------------------------------------------------ Java: бір файл, әр бағдарлама өз static класында, бір JVM-де
function javaBundle(list) {
  const { U, idx } = uniqCodes(list, true);
  const parts = U.map((codeTxt, i) => {
    let s = codeTxt.replace(/^import java\.util\.\*;\s*/m, "");
    s = s.replace(/^(abstract |final )?(class|interface) /gm, (m0, mod, kw) => `static ${mod || ""}${kw} `);
    s = s.replace(/^public class Main \{/m, "static class Main {");
    return `static class P${i} {\n${s}\n}`;
  });
  return `import java.util.*;\nimport java.io.*;\n\npublic class AllXL {\n${parts.join("\n\n")}\n\n` +
    `    static String[] INPUT;\n    public static void main(String[] args) throws Exception {\n        INPUT = new String[${list.length}];\n` +
    `        String dir = args[0];\n        PrintStream real = System.out;\n        StringBuilder rep = new StringBuilder();\n` +
    `        for (int k = 0; k < ${list.length}; k++) {\n            ByteArrayOutputStream bo = new ByteArrayOutputStream();\n            System.setOut(new PrintStream(bo, true, "UTF-8"));\n` +
    `            File inf = new File(dir, "in" + k + ".txt");\n            System.setIn(inf.exists() ? new FileInputStream(inf) : new ByteArrayInputStream(new byte[0]));\n            String exc = "";\n` +
    `            long t0 = System.nanoTime();\n            try { run(k); } catch (Throwable t) { exc = t.getClass().getSimpleName(); }\n            long ms = (System.nanoTime() - t0) / 1000000;\n            System.out.flush();\n` +
    `            try (FileOutputStream fo = new FileOutputStream(new File(dir, "out" + k + ".txt"))) { fo.write(bo.toByteArray()); }\n` +
    `            rep.append(k).append("\\t").append(exc).append("\\t").append(ms).append("\\n");\n        }\n        System.setOut(real);\n        System.out.print(rep);\n    }\n` +
    `    static void run(int k) throws Exception {\n        switch (k) {\n${list.map((_, i) => `            case ${i}: P${idx[i]}.Main.main(new String[0]); break;`).join("\n")}\n        }\n    }\n}\n`;
}

function runCpp(list, dir) {
  const res = [];
  for (let s = 0; s < list.length; s += 150) {
    const chunk = list.slice(s, s + 150);
    const src = path.join(dir, `all${s}.cpp`), bin = path.join(dir, `all${s}`);
    fs.writeFileSync(src, cppBundle(chunk));
    const c = cp.spawnSync("g++", ["-std=c++17", "-O0", "-w", "-o", bin, src], { encoding: "utf8" });
    if (c.status !== 0) { chunk.forEach((x) => res.push({ ce: c.stderr.slice(0, 600) })); continue; }
    chunk.forEach((x, i) => {
      const t0 = process.hrtime.bigint();
      const r = cp.spawnSync(bin, [String(i)], { input: x.input || "", encoding: "utf8", timeout: 5000 });
      res.push({ out: r.stdout, code: r.status, sig: r.signal, ms: Number(process.hrtime.bigint() - t0) / 1e6 });
    });
  }
  return res;
}
function runJava(list, dir) {
  const res = [];
  for (let s = 0; s < list.length; s += 300) {
    const chunk = list.slice(s, s + 300);
    const d = path.join(dir, "j" + s);
    fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(path.join(d, "AllXL.java"), javaBundle(chunk));
    chunk.forEach((x, i) => { if (x.input) fs.writeFileSync(path.join(d, `in${i}.txt`), x.input); });
    const c = cp.spawnSync("javac", ["-nowarn", "-encoding", "UTF-8", "-J-Xss16m", "AllXL.java"], { cwd: d, encoding: "utf8" });
    if (c.status !== 0) { chunk.forEach(() => res.push({ ce: c.stderr.slice(0, 1200) })); continue; }
    const r = cp.spawnSync("java", ["-Xss16m", "-cp", d, "AllXL", d], { encoding: "utf8", timeout: 120000 });
    const exc = {};
    const tms = {};
    for (const l of (r.stdout || "").split("\n")) { const [k, e, ms] = l.split("\t"); if (k !== "") { exc[k] = e || ""; tms[k] = +ms || 0; } }
    chunk.forEach((x, i) => {
      const f = path.join(d, `out${i}.txt`);
      res.push({ out: fs.existsSync(f) ? fs.readFileSync(f, "utf8") : "", exc: exc[i] || "", ms: tms[i] || 0 });
    });
  }
  return res;
}

// ------------------------------------------------------------------ компиляция қатесі күтілетін бағдарламалар: әрқайсысы жеке компиляцияланады
async function compileFails(list, dir) {
  const util = require("util"), execFile = util.promisify(cp.execFile);
  const uniq = new Map();
  list.forEach((c, i) => { if (!uniq.has(c.code)) uniq.set(c.code, []); uniq.get(c.code).push(i); });
  const res = new Array(list.length);
  const jobs = [...uniq.entries()];
  let k = 0;
  async function worker() {
    while (k < jobs.length) {
      const [codeTxt, idx] = jobs[k], n = k++;
      const d = path.join(dir, "ce" + n);
      fs.mkdirSync(d, { recursive: true });
      let ok, msg = "";
      try {
        if (list[idx[0]].lang === "cpp") { fs.writeFileSync(path.join(d, "a.cpp"), codeTxt); await execFile("g++", ["-std=c++17", "-fsyntax-only", "a.cpp"], { cwd: d }); }
        else { fs.writeFileSync(path.join(d, "Main.java"), codeTxt); await execFile("javac", ["-nowarn", "-encoding", "UTF-8", "Main.java"], { cwd: d }); }
        ok = false; msg = "компиляциядан өтіп кетті";
      } catch (e) { const err = String(e.stderr || ""); ok = /error/.test(err); msg = (err.match(/error:?[^\n]*/) || [""])[0]; }
      for (const i of idx) res[i] = { ok, msg };
    }
  }
  await Promise.all([1, 2, 3, 4].map(worker));
  return res;
}
function cxClass(c) {   // операция санының өсуі мәлімделген класқа ең жақын ба
  const F = XLG.CXF, [n1, n2] = c.ns;
  const obs = Math.log(c.counts[1] / c.counts[0]);
  let best = null, bd = 1e9;
  for (const k of Object.keys(F)) { const d = Math.abs(Math.log(F[k](n2) / F[k](n1)) - obs); if (d < bd) { bd = d; best = k; } }
  return best;
}

// ------------------------------------------------------------------ негізгі
(async () => {
const t0 = Date.now();
const items = [], checks = [];
const genErr = [];
for (const t of XLG.TPL) {
  if (FILTER && !t.id.includes(FILTER)) continue;
  const NS = t.kind === "problem" ? Math.min(N, PN) : N;   // есептер ауыр: интерпретатор әр TLE шешімді шекке дейін жүргізеді
  for (const lang of t.langs) for (let seed = 1; seed <= NS; seed++) {
    try { const it = XLG.make(t.id, seed, lang); items.push(it); for (const c of checksOf(it)) checks.push(c); }
    catch (e) { genErr.push(`${t.id}:${seed}:${lang}: ${e.message}`); }
  }
}
// Visual Debugger-дің мысал бағдарламалары (xl-samples.js): интерпретатордың нәтижесі нақты компилятормен бірдей болуы керек
let samples = 0;
const XLS = fs.existsSync(path.join(JS, "xl-samples.js")) ? require(path.join(JS, "xl-samples.js")) : null;
if (XLS && !FILTER) for (const lang of ["cpp", "java"]) for (const [id, , , code] of XLS[lang]) {
  const r = XLI.run(code, { lang, maxSteps: 3e6 });
  if (!r.ok) { genErr.push(`dbg-${id}:${lang}: интерпретатор қатесі: ${r.error.msg}`); continue; }
  samples++;
  checks.push({ tid: "dbg-" + id, seed: 0, lang, role: "sample", code, input: "", expect: r.out, mode: "out" });
}
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "xlv-"));
const runnable = (c) => c.mode === "out" || c.mode === "throw" || c.mode === "wa";
const cpp = checks.filter((c) => c.lang === "cpp" && runnable(c)), java = checks.filter((c) => c.lang === "java" && runnable(c));
const ces = checks.filter((c) => c.mode === "ce");
if (process.env.XLV_SELFTEST) {   // бір қате шешімді эталонмен алмастырамыз: тексеруші «ұсталмады» деп айтуы керек
  const w = cpp.find((c) => c.mode === "wa");
  if (w) { const ref = cpp.find((c) => c.tid === w.tid && c.seed === w.seed && c.role.startsWith("ref:")); for (const c of cpp) if (c.mode === "wa" && c.tid === w.tid && c.seed === w.seed && c.group === w.group) c.code = ref.code; }
}
const rc = runCpp(cpp, dir), rj = runJava(java, dir);
const fails = [];
const per = {};
const waGroups = new Map();
const refMs = { cpp: 0, java: 0 };
function judge(c, r) {
  if (c.mode === "wa") {   // қате шешім: топтағы кемінде бір тест құлауы керек
    const key = `${c.tid}:${c.seed}:${c.lang}:${c.group}`;
    const g = waGroups.get(key) || { c, caught: false, ce: "" };
    if (r.ce) g.ce = r.ce;
    else if (r.exc || r.sig || (r.code !== 0 && r.code !== undefined) || XLG.normOut(r.out) !== XLG.normOut(c.expect)) g.caught = true;
    waGroups.set(key, g);
    return;
  }
  if (c.norm && !r.ce) refMs[c.lang] = Math.max(refMs[c.lang], r.ms || 0);
  const p = per[c.tid] = per[c.tid] || { checks: 0, pass: 0 };
  p.checks++;
  let ok, why = "";
  if (r.ce) { ok = false; why = "компиляция қатесі: " + r.ce; }
  else if (c.mode === "throw") { ok = !!r.exc || (r.code !== 0 && r.code !== undefined); why = "ерекшелік күтілді"; }
  else if (c.mode === "out") {
    if (r.exc || (r.code !== 0 && r.code !== undefined && c.lang === "cpp") || r.sig) { ok = false; why = `құлады: ${r.exc || r.sig || "код " + r.code}`; }
    else if (c.norm) { ok = XLG.normOut(r.out) === XLG.normOut(c.expect); if (!ok) why = "эталон оракулмен келіспейді"; }
    else { ok = r.out === c.expect; if (!ok) why = XLG.normOut(r.out) === XLG.normOut(c.expect) ? "тек бос орындар өзгеше" : "шығыс өзгеше"; }
  }
  if (ok) p.pass++;
  else fails.push({ id: `${c.tid}:${c.seed}:${c.lang}:${c.role}`, why, interp: c.expect, real: r.out, code: c.code });
}
if (process.env.XLV_SELFTEST) {   // тексерушінің өзін тексеру: екі шығыс қатесі және (есептер болса) бір «ұсталмаған қате шешім» табылуы керек
  cpp[0].expect += "x"; java[0].expect += "x";
}
cpp.forEach((c, i) => judge(c, rc[i]));
java.forEach((c, i) => judge(c, rj[i]));
for (const [key, g] of waGroups) {
  const p = per[g.c.tid] = per[g.c.tid] || { checks: 0, pass: 0 };
  p.checks++;
  if (g.caught && !g.ce) p.pass++;
  else fails.push({ id: key + ":wrong", why: g.ce ? "қате шешім компиляцияланбады: " + g.ce.slice(0, 300) : "қате шешім барлық тесттен өтіп кетті (тесттер оны ұстамайды)", interp: "", real: "", code: g.c.code });
}
// Браузердегі тексеруші: эталон интерпретаторда барлық тесттен шегінің үштен бірінен аз қадаммен өтуі керек, қате шешімдер құлауы керек
let judgeChecks = 0;
const judgeFails = [];
if (XLG.judge) for (const it of items) if (it.kind === "problem") {
  judgeChecks++;
  const j = XLG.judge(it, it.ref, it.lang);
  if (j.verdict !== "AC") judgeFails.push(`${it.id}: эталон интерпретаторда ${j.verdict}`);
  else if (j.maxSteps * 3 > it.limit.steps) judgeFails.push(`${it.id}: эталон шекке тым жақын (${j.maxSteps} / ${it.limit.steps})`);
  for (const w of it.wrong) {
    judgeChecks++;
    const jw = XLG.judge(it, w.code, it.lang, { stopOnFail: true });
    if (jw.verdict === "AC" || jw.verdict === "CE" || jw.verdict === "UNSUP") judgeFails.push(`${it.id}: «${w.id}» қате шешімі тексерушіде ${jw.verdict}`);
    else if (w.kind === "tle" && jw.verdict !== "TLE" && jw.verdict !== "RE") judgeFails.push(`${it.id}: «${w.id}» уақыт шегінен аспады (${jw.verdict})`);
  }
}
for (const f of judgeFails) fails.push({ id: f.split(":").slice(0, 3).join(":") + ":judge", why: f, interp: "", real: "", code: "" });
const rce = await compileFails(ces, dir);
ces.forEach((c, i) => {
  const p = per[c.tid] = per[c.tid] || { checks: 0, pass: 0 };
  p.checks++;
  if (rce[i].ok) p.pass++; else fails.push({ id: `${c.tid}:${c.seed}:${c.lang}:${c.role}`, why: "компиляция қатесі күтілді: " + rce[i].msg, interp: "", real: "", code: c.code });
});
// Big-O: бір нұсқаның екі n мәніндегі санауыштары
const cxGroups = new Map();
for (const c of checks) if (c.cx) { const key = `${c.tid}:${c.seed}:${c.lang}`; if (!cxGroups.has(key)) cxGroups.set(key, { cx: c.cx, counts: [] }); cxGroups.get(key).counts.push(Number(c.expect)); }
let cxPass = 0;
for (const [key, g] of cxGroups) { const got = cxClass({ ns: g.cx.ns, counts: g.counts }); if (got === g.cx.claim) cxPass++; else fails.push({ id: key + ":cx", why: `күрделілік ${g.cx.claim} деп берілген, санау ${got} көрсетті (${g.counts.join(" → ")})`, interp: "", real: "", code: "" }); }
fs.rmSync(dir, { recursive: true, force: true });

const byKind = {};
for (const it of items) byKind[it.kind] = (byKind[it.kind] || 0) + 1;
const tpls = new Set(items.map((i) => i.tid));
const report = {
  date: new Date().toISOString().slice(0, 10),
  seedsPerTemplate: N,
  seedsPerProblem: Math.min(N, PN),
  templates: tpls.size,
  variants: items.length,
  byKind,
  checks: checks.length,
  compiled: cpp.length + java.length + ces.length,
  compileErrorChecks: ces.length,
  bigOChecks: cxGroups.size,
  bigOPass: cxPass,
  wrongSolutions: waGroups.size,
  debuggerSamples: samples,
  judgeChecks,
  refMaxMs: { cpp: Math.round(refMs.cpp), java: Math.round(refMs.java) },
  pass: cpp.filter((c) => c.mode !== "wa").length + java.filter((c) => c.mode !== "wa").length + waGroups.size + judgeChecks + ces.length + cxGroups.size - fails.length,
  fail: fails.length,
  generatorErrors: genErr.length,
  compilers: { cpp: cp.execSync("g++ --version").toString().split("\n")[0], java: (cp.execSync("javac -version 2>&1").toString().match(/javac [\d.]+/) || ["javac"])[0] },
  seconds: Math.round((Date.now() - t0) / 1000),
};
console.log(JSON.stringify(report, null, 1));
for (const g of genErr.slice(0, 20)) console.log("ГЕН:", g);
for (const f of fails.slice(0, 15)) console.log(`\nҚАТЕ ${f.id} (${f.why})\n--- интерпретатор:\n${f.interp}\n--- нақты:\n${f.real}`);
if (process.env.XLV_DUMP) fs.writeFileSync(process.env.XLV_DUMP, JSON.stringify(fails, null, 1));
if (!FILTER) fs.writeFileSync(OUT, JSON.stringify(report, null, 1) + "\n");
process.exit(fails.length || genErr.length ? 1 : 0);
})();
