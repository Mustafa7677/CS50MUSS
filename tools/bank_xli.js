#!/usr/bin/env node
/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* «Build a Bank»: tools/bank_verify.py-дың браузер интерпретаторы бөлігі. Тапсырмалар файлын оқиды
   ([{id, lang, src, tests: [{input, output}], stop}]), әр бағдарламаны assets/js/xl-interp.js-та әр тестте іске қосады
   (браузердегі тексерушідей: шығыс normOut-пен салыстырылады) және нәтижені JSON болып басады.
   stop: true болса, бірінші құлаған тесттен кейін тоқтайды (типтік қателер үшін). */
"use strict";
const fs = require("fs");
const path = require("path");
const XLI = require(path.join(__dirname, "..", "assets", "js", "xl-interp.js"));

const normOut = (s) => String(s).replace(/\r/g, "").split("\n").map((l) => l.replace(/\s+$/, "")).join("\n").replace(/\n+$/, "");
const jobs = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const steps = Number(process.argv[3]) || 400000;
const out = [];
for (const j of jobs) {
  const res = [];
  for (const t of j.tests) {
    const r = XLI.run(j.src, { lang: j.lang, input: t.input, maxSteps: steps, maxDepth: 3000 });
    const pass = r.ok && normOut(r.out) === normOut(t.output);
    res.push({ pass, steps: r.steps, err: r.ok ? "" : `${r.error.kind}: ${r.error.msg} (${r.error.line})` });
    if (!pass && j.stop) break;
    if (!r.ok && (r.error.kind === "syntax" || r.error.kind === "unsupported")) break;
  }
  out.push({ id: j.id, results: res });
}
process.stdout.write(JSON.stringify(out));
