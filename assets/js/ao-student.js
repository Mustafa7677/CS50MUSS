/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 жабық платформасы: оқушы кабинетінің есептері (window.AOStudent; docs/PLATFORM.md, «Оқушы кабинеті»).
   Кабинет (assets/js/ao-ui.js, renderStudent) осы таза функциялармен:
     resume()   - «Жалғастыру»: басталған не соңғы оқылған академиядағы келесі сабақ;
     agenda()   - тапсырмалар: мерзімі өткені, жақындағысы, келесі орындалатыны, сандары;
     calendar() - алдағы күндер бойынша мерзімдер (жергілікті күн);
     notices()  - хабарламалар: мерзімі өтті, 48 сағатта бітеді, соңғы кіруден кейін берілген жаңа тапсырма;
     exams()    - AO17 CS сынақтарының ең жоғары нәтижесі және сертификатқа жеткені.
   Дерек оқушының өз құрылғысында (assets/js/ao-acad.js, assets/js/ao17-assign.js) және ao_my_assignments-те;
   бұл файл ешнәрсе сақтамайды және жібермейді. DOM жоқ: tests/academy/student.test.js. */
(function (G) {
  "use strict";
  const DAY = 86400000, SOON = 2 * DAY;
  const OPEN = { overdue: 0, pending: 1 };
  const WEEK = ["Жс", "Дс", "Сс", "Ср", "Бс", "Жм", "Сб"];   // Date.getDay(): 0 - жексенбі
  const EXAMS = ["w1", "w2", "w3", "w4", "w5", "w6", "w7", "w8", "w9", "w10", "w11", "w12", "p1", "p2", "final"];
  const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : {});
  const time = (v) => { const n = typeof v === "number" ? v : Date.parse(v); return Number.isFinite(n) && n > 0 ? n : null; };
  const pad = (n) => String(n).padStart(2, "0");
  const dayKey = (t) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

  // «Жалғастыру». X - AOAcad, dg - жиынтық (X.fromLocal). Басталған сабағы бар академия бірінші, содан соң соңғы аяқталғаны жаңасы.
  // Нәтиже: {a, L, kind: "started" | "next", done, total, last} не null (ештеңе басталмаған не бәрі аяқталған).
  function resume(X, dg) {
    if (!X || typeof X.academies !== "function") return null;
    let best = null;
    X.academies().forEach((a, order) => {
      const lessons = Array.isArray(a.lessons) ? a.lessons : [];
      let started = null, next = null, done = 0, last = 0;
      lessons.forEach((L) => {
        const s = X.lessonState(a, L, dg);
        if (s.state === "done") { done++; if (s.at && s.at > last) last = s.at; }
        else if (s.state === "started" && !started) started = L;
        else if (s.state === "none" && !next) next = L;
      });
      if (!done && !started) return;
      const L = started || next;
      if (!L) return;
      const c = { a, L, kind: started ? "started" : "next", done, total: lessons.length, last: last || null, order };
      const rank = (x) => [x.kind === "started" ? 1 : 0, x.last || 0, -x.order];
      if (!best || cmp(rank(c), rank(best)) > 0) best = c;
    });
    if (best) delete best.order;
    return best;
  }
  function cmp(x, y) { for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] > y[i] ? 1 : -1; return 0; }

  // Тапсырмалар. rows - ao_my_assignments, status(a) - AO17Assign.status-тың нәтижесі.
  // open: орындалмағандары - алдымен мерзімі өткені, содан мерзімі жақыны, мерзімсізі соңында.
  function agenda(rows, status, now) {
    const items = (Array.isArray(rows) ? rows : []).map((a) => ({ a, s: status(a), due: time(a && a.due_at) }));
    const open = items.filter((x) => x.s.state in OPEN).sort((x, y) =>
      OPEN[x.s.state] - OPEN[y.s.state] || (x.due == null) - (y.due == null) || (x.due || 0) - (y.due || 0));
    const count = (f) => items.filter(f).length;
    return {
      items, open, next: open[0] || null,
      total: items.length,
      done: count((x) => x.s.state === "done" || x.s.state === "late"),
      overdue: count((x) => x.s.state === "overdue"),
      soon: count((x) => x.s.state === "pending" && x.due != null && x.due - now <= SOON),
    };
  }

  // Алдағы days күн (бүгіннен бастап): әр күннің кілті «ЖЖЖЖ-АА-КК», апта күні, айдың күні және сол күні бітетін ашық тапсырмалар.
  function calendar(open, now, days) {
    const n = Math.max(1, Math.min(31, Math.floor(days) || 14));
    const d0 = new Date(now); d0.setHours(12, 0, 0, 0);   // күндізгі сағат: жаз/қыс уақытына ауысқанда күн өткізіп алмайды
    const out = [];
    for (let i = 0; i < n; i++) {
      const d = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + i, 12);
      out.push({ key: dayKey(d.getTime()), wd: WEEK[d.getDay()], day: d.getDate(), today: i === 0, items: [] });
    }
    const by = Object.fromEntries(out.map((c) => [c.key, c]));
    (open || []).forEach((x) => { if (x.due != null && by[dayKey(x.due)]) by[dayKey(x.due)].items.push(x); });
    return out;
  }

  // Хабарламалар: seen - оқушы кабинетті соңғы ашқан уақыты (бірінші кіргенде 0 - бәрі «жаңа» деп белгіленбейді)
  function notices(ag, seen, now) {
    const out = [];
    ag.open.forEach((x) => {
      if (x.s.state === "overdue") out.push({ kind: "overdue", x });
      else if (x.due != null && x.due - now <= SOON) out.push({ kind: "soon", x });
    });
    const s = time(seen);
    if (s) ag.items.forEach((x) => {
      const c = time(x.a && x.a.created_at);
      if (c && c > s && x.s.state in OPEN && !out.some((o) => o.x === x)) out.push({ kind: "new", x });
    });
    return out;
  }

  // AO17 CS сынақтары («ao17cs:exam»): тапсырылған режимдер ретімен, ең жоғары ұпайы; final ≥ pass - сертификат
  function exams(exam, pass) {
    const E = obj(exam), p = typeof pass === "number" ? pass : 70;
    const rows = EXAMS.filter((m) => Number.isFinite(+obj(E[m]).best) && obj(E[m]).best !== null && obj(E[m]).best !== "")
      .map((m) => { const best = Math.max(0, Math.min(100, Math.round(+E[m].best))); return { mode: m, best, pass: best >= p }; });
    const fin = rows.find((r) => r.mode === "final");
    return { rows, certificate: !!(fin && fin.pass) };
  }

  const API = { DAY, SOON, WEEK, EXAMS, resume, agenda, calendar, notices, exams, dayKey };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else G.AOStudent = API;
})(typeof window !== "undefined" ? window : globalThis);
