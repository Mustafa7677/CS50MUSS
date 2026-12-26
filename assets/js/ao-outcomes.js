/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 «Ашық нәтиже тақтасы» (metrics.html, #outcomes): курстар бойынша оқу нәтижесі - тек жиынтық сандар, адамның аты да, ID-і де жоқ.
   Санақ (main.js track, supabase/schema.sql cs50kz_track) екі жаңа түр жібереді, әрқайсысы құрылғыдан бір рет:
     quiz1 - лекция тестінің БІРІНШІ талпынысы; кілт «курс/себет»;
     exam1 - курстың қорытынды емтиханының БІРІНШІ талпынысы (сұрақтар барлық лекциядан аралас, оқушы көбін көрмеген); кілт «курс/себет».
   Себет (0-4): 0-39%, 40-54%, 55-69%, 70-84%, 85-100%. 70%-дан жоғары (3, 4) - «өтті». Нақты пайыз жіберілмейді.
   Тақта курсты көрсетпейді, егер нәтиже саны MIN-нен аз болса: аз санда орташа мән адастырады және бір адамды тануға болады. */
(function () {
  "use strict";
  const W = typeof window !== "undefined" ? window : globalThis;
  const EDGES = [40, 55, 70, 85];
  const MID = [20, 47, 62, 77, 92];   // себеттің ортасы: орташа мәнді шамамен есептеу үшін
  const MIN = 20;
  const NAMES = { x: "CS50x: информатика", python: "Python", sql: "SQL", ai: "Жасанды интеллект", web: "Веб", cpp: "C++", java: "Java", en: "Ағылшын тілі", math: "Математика" };
  const bucket = (pct) => { const p = Math.max(0, Math.min(100, +pct || 0)); let b = 0; while (b < EDGES.length && p >= EDGES[b]) b++; return b; };
  const key = (course, pct) => `${NAMES[course] ? course : "x"}/${bucket(pct)}`;
  // rows: [{day, kind, key, n}] -> {курс: {quiz: {n, mean, pass}, exam: {n, mean, pass}}}
  function aggregate(rows) {
    const out = {};
    (rows || []).forEach((r) => {
      if (r.kind !== "quiz1" && r.kind !== "exam1") return;
      const m = /^([a-z]+)\/([0-4])$/.exec(String(r.key || ""));
      if (!m || !NAMES[m[1]]) return;
      const c = (out[m[1]] = out[m[1]] || { quiz: [0, 0, 0, 0, 0], exam: [0, 0, 0, 0, 0] });
      c[r.kind === "quiz1" ? "quiz" : "exam"][+m[2]] += Math.max(0, +r.n || 0);
    });
    const stat = (b) => { const n = b.reduce((s, x) => s + x, 0); return { n, mean: n ? Math.round(b.reduce((s, x, i) => s + x * MID[i], 0) / n) : null, pass: n ? Math.round((100 * (b[3] + b[4])) / n) : null, b }; };
    Object.keys(out).forEach((k) => { out[k] = { quiz: stat(out[k].quiz), exam: stat(out[k].exam) }; });
    return out;
  }
  function html(agg, esc) {
    const e = esc || ((s) => String(s));
    const ks = Object.keys(NAMES).filter((k) => agg[k] && (agg[k].quiz.n >= MIN || agg[k].exam.n >= MIN));
    if (!ks.length) return `<p class="oo-wait">Нәтиже тақтасы курста кемінде ${MIN} нәтиже жиналғанда шығады. Аз санда орташа мән адастырады және бір адамды тануға болады.</p>`;
    const cell = (s) => (s.n >= MIN ? `<td>${s.mean}%</td><td>${s.pass}%</td><td>${s.n}</td>` : `<td colspan="3" class="oo-few">${s.n} нәтиже: аз</td>`);
    return `<div class="inv-tablewrap"><table class="oo-t"><caption>Соңғы 30 күн, бірінші талпыныстар</caption><thead><tr><th scope="col" rowspan="2">Курс</th><th scope="colgroup" colspan="3">Лекция тесттері</th><th scope="colgroup" colspan="3">Қорытынды емтихан</th></tr>
      <tr><th scope="col">Орташа</th><th scope="col">70%+</th><th scope="col">Саны</th><th scope="col">Орташа</th><th scope="col">70%+</th><th scope="col">Саны</th></tr></thead>
      <tbody>${ks.map((k) => `<tr><th scope="row">${e(NAMES[k])}</th>${cell(agg[k].quiz)}${cell(agg[k].exam)}</tr>`).join("")}</tbody></table></div>`;
  }
  W.AO17Outcomes = { bucket, key, aggregate, html, MIN, NAMES };
})();
