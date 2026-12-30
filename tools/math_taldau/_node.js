// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды.
// «Есеп талдау»: tools/math_taldau_build.py шақырады. Кіріс (stdin, JSON): { tex: [[жол, display]], keys: [[мекен, кілт, дұрыс, қате, кеңес]], mathml: [[жол, display]] }.
// Шығыс: { tex: [[нөмір, қате]], keys: [[мекен, қате]], mathml: [html] }. KaTeX та, тексеруші де - беттің өзіндегі файлдар.
"use strict";
const path = require("path"), ROOT = path.join(__dirname, "..", "..");
const katex = require(path.join(ROOT, "assets/vendor/katex/katex.min.js"));
const T = require(path.join(ROOT, "assets/js/math-taldau.js"));
let raw = "";
process.stdin.setEncoding("utf8"); // әйтпесе бөлік шекарасында кирилл әрпі бұзылады
process.stdin.on("data", (c) => { raw += c; }).on("end", () => {
  const q = JSON.parse(raw), out = { tex: [], keys: [], mathml: [] };
  (q.tex || []).forEach(([s, display], i) => {
    try { katex.renderToString(s, { throwOnError: true, strict: (code) => (/unicodeTextInMathMode|commentAtEnd|htmlExtension/.test(code) ? "error" : "ignore"), displayMode: display, trust: false }); }
    catch (e) { out.tex.push([i, String(e.message).replace(/^KaTeX parse error: /, "")]); }
  });
  const list = (v) => (Array.isArray(v) ? v : [v]), show = (v) => list(v).join(" | ");
  (q.keys || []).forEach(([where, key, good, bad, hints]) => {
    good.forEach((v) => { const r = T.check(key, list(v)); if (!r.ok) out.keys.push([where, `тексеруші дұрыс жауапты қабылдамады: «${show(v)}» (${r.msg || "хабарсыз"})`]); });
    let no = 0;
    bad.forEach((v) => { const r = T.check(key, list(v)); if (r.ok) out.keys.push([where, `тексеруші қате жауапты қабылдап қойды: «${show(v)}»`]); else no++; });
    if (no < Math.min(2, key.k === "choice" ? key.u.length - 1 : 2)) out.keys.push([where, "кемінде екі қате үлгі керек: wrong=[…] бер"]);
    (hints || []).forEach((msg, i) => { const w = key.m[i][0], r = T.check(key, key.k === "set" || key.k === "cset" ? [list(w).map((p) => (Array.isArray(p) ? "(" + p.join(";") + ")" : p)).join(";")] : key.k === "vec" ? ["(" + w.join(";") + ")"] : key.k === "matrix" ? w.flat() : list(w)); if (r.ok) out.keys.push([where, `miss: «${show(w)}» дұрыс жауап болып шықты`]); else if (r.msg !== msg && !r.soft) out.keys.push([where, `miss: «${show(w)}» кеңесі шықпайды (${r.msg || "хабарсыз"})`]); });
    if (key.k !== "choice" && key.k !== "matrix") try { good.forEach((v) => list(v).forEach((w) => katex.renderToString(T.preview(key, w), { throwOnError: true, strict: "ignore" }))); } catch (e) { out.keys.push([where, "алдын ала көру бұзылды: " + e.message]); }
  });
  (q.mathml || []).forEach(([s, display]) => out.mathml.push(katex.renderToString(s, { throwOnError: false, strict: "ignore", displayMode: display, output: "mathml", trust: false })));
  process.stdout.write(JSON.stringify(out));
});
