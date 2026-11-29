/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
// Мұғалім панелі, «Ашылатын мазмұн»: курстың беттерін топтау - жүздеген бет бір тізімде тұрмасын.
//  * AO17 CS: апта бойынша («1-апта · Логика және пайымдау»), Senior - модуль бойынша; апта атаулары assets/js/ao17-modules.js-тен
//    (tools/academy_build.py curriculum.py-дан жасайды); қалған беттер - «Құралдар мен бағалау».
//  * Басқа курстар: «Лекциялар» және «Курс беттері». 20-дан көп бет болса - ондықтарға бөлінеді («Лекциялар 1-10»).
// Таза функция (DOM жоқ): ao-ui.js қолданады, tests/e2e/ao-content.spec.js тексереді.
(function () {
  "use strict";
  const MAX = 20, CHUNK = 10;
  const RANK = { m: 0, s: 1, lectures: 2, other: 3 };

  function group(course, pages, names) {
    names = names || {};
    const map = new Map();
    const add = (key, rank, n, title, p) => {
      if (!map.has(key)) map.set(key, { key, rank, n, title, pages: [] });
      map.get(key).pages.push(p);
    };
    (pages || []).forEach((p) => {
      const path = String(p && p.path || "");
      const m = course === "academy" ? /^academy\/([ms])(\d\d)\//.exec(path) : null;
      if (m) {
        const id = m[1] + m[2], n = +m[2];
        add(id, RANK[m[1]], n, (m[1] === "m" ? `${n}-апта` : `Senior ${n}`) + (names[id] ? ` · ${names[id]}` : ""), p);
      } else if (/(^|\/)lectures\//.test(path)) add("lectures", RANK.lectures, 0, "Лекциялар", p);
      else add("other", RANK.other, 0, course === "academy" ? "Құралдар мен бағалау" : "Курс беттері", p);
    });
    const out = [];
    [...map.values()].sort((a, b) => a.rank - b.rank || a.n - b.n).forEach((g) => {
      if (g.pages.length <= MAX) { out.push({ key: g.key, title: g.title, pages: g.pages }); return; }
      for (let i = 0; i < g.pages.length; i += CHUNK) {
        const part = g.pages.slice(i, i + CHUNK);
        out.push({ key: `${g.key}:${i / CHUNK + 1}`, title: `${g.title} ${i + 1}-${i + part.length}`, pages: part });
      }
    });
    return out;
  }

  // Топтың күйі: беттердің ерекше рұқсаттары (курс жазбасынан бөлек)
  function overrides(pages, grants) {
    let open = 0, closed = 0;
    (pages || []).forEach((p) => { const g = grants && grants["page:" + p.path]; if (g) { if (g.open) open++; else closed++; } });
    return { open, closed };
  }

  window.AOGroups = { MAX, CHUNK, group, overrides };
})();
