/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 жабық платформасы: академиялардағы прогрестің ықшам жиынтығы (window.AOAcad; docs/PLATFORM.md, «Академия журналы»).
   Академиялар прогресті оқушының браузерінде сақтайды: «ao17:lab3d» (3D зертхана), «ao17:<академия>» (дағды және кәсіби
   академиялар), «ao17:codeexam». Оқушы жабық платформаға кірген болса, ao.js digest() жиынтығын ao_progress.snapshot.a-ға
   қосады, сонда класс мұғалімі журналда көреді. Жиынтықта тек сабақ id-лері мен сандар бар: шешілген сұрақ саны, тест
   тапсырылды ма, Code Exam бекеттері мен емтихан ұпайы, сабақтың аяқталған уақыты. Құралдарға жазылған мәтін, жоспар,
   түйіндеме, жауаптар мен код жиынтыққа КІРМЕЙДІ.
   Мұғалім панелі мен оқушы кабинеті жиынтықты каталогпен (assets/js/ao-catalog.js) салыстырып, сабақтың күйін есептейді.
   Таза функциялар (DOM жоқ): tests/academy/acad.test.js. */
(function (G) {
  "use strict";
  // skillacad қозғалтқышындағы академиялар (дағды, кәсіби IT, болашақ, нарық, 8D): tools/academy/platform_catalog.py бұл тізімді каталогпен салыстырады
  const SKILL = ["career", "business", "global", "design", "research", "finance", "ailit", "automation", "mobile", "qa", "world", "agi", "robotics", "quantum", "future", "trading", "stocks", "waves", "se", "is"];
  const LID = /^[a-z0-9-]{1,48}$/, SID = /^[a-z]\d\d$/, TARGET = /^([a-z0-9-]{1,32})\/([a-z0-9-]{1,48})$/;
  const MAXN = 999, MAXLAB = 400, CACHE = "ao17:acad-cloud";
  const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : {});
  const ms = (v) => { const n = typeof v === "number" ? v : typeof v === "string" ? Date.parse(v) : NaN; return Number.isFinite(n) && n > 0 ? Math.round(n) : 0; };
  const int = (v) => { const n = Math.floor(typeof v === "number" ? v : NaN); return Number.isFinite(n) && n > 0 ? Math.min(n, MAXN) : 0; };
  const real = (q) => typeof q === "string" && !/:(predict|contrast)$/.test(q);
  const empty = () => ({ v: 1, l: {}, k: {}, c: {} });

  // Браузердегі прогрестен жиынтық. getItem - localStorage.getItem сияқты функция.
  //   l: {3D сабақ: [шешілген сұрақ саны, аяқталған уақыты]}
  //   k: {академия: {сабақ: [тест тапсырылды 1/0, аяқталған уақыты]}} - тек басталған не аяқталған сабақтар
  //   c: {сабақ: [rule, trace, fade, емтихан ұпайы, емтиханның ең жоғары ұпайы, recall, аяқталған уақыты]}
  // Әр жолдың соңғы саны - аяқталған уақыты (мс, белгісіз болса 0).
  function digest(getItem) {
    const J = (k) => { try { return JSON.parse(getItem(k)); } catch (e) { return null; } };
    const out = empty();
    const lab = obj(J("ao17:lab3d")), labAt = obj(J("ao17:lab3d-at"));
    Object.keys(lab).filter((id) => LID.test(id) && Array.isArray(lab[id])).slice(0, MAXLAB).forEach((id) => {
      const n = new Set(lab[id].filter(real)).size;
      if (n) out.l[id] = [Math.min(n, MAXN), ms(labAt[id])];
    });
    SKILL.forEach((aid) => {
      const ls = obj(obj(J("ao17:" + aid)).lessons), r = {};
      Object.keys(ls).filter((id) => SID.test(id)).forEach((id) => {
        const s = obj(ls[id]), done = s.quiz === true;
        if (done || (Array.isArray(s.ck) && s.ck.length)) r[id] = [done ? 1 : 0, done ? ms(s.t) || ms(s.at) : 0];
      });
      if (Object.keys(r).length) out.k[aid] = r;
    });
    const ce = obj(obj(J("ao17:codeexam")).lessons);
    Object.keys(ce).filter((id) => SID.test(id)).forEach((id) => {
      const p = obj(ce[id]), f = obj(p.fade), x = obj(p.exam);
      const row = [p.rule ? 1 : 0, p.trace === 1 ? 1 : 0, f.r2 && f.r3 ? 1 : 0, int(x.best), int(x.max), p.recall ? 1 : 0, ms(p.done_at)];
      if (row.slice(0, 6).some(Boolean)) out.c[id] = row;
    });
    return out;
  }

  // Екі жиынтықты біріктіру (оқушы бірнеше құрылғыда оқиды): сандар мен белгілер - үлкені, аяқталған уақыты - ертерегі.
  const clean = (r) => (Array.isArray(r) && r.length >= 2 && r.length <= 8 ? r.map((v, i) => (i === r.length - 1 ? ms(v) : int(v))) : null);
  function leaf(a, b) {
    a = clean(a); b = clean(b);
    if (!a || !b || a.length !== b.length) return a || b;
    return a.map((x, i) => (i === a.length - 1 ? (x && b[i] ? Math.min(x, b[i]) : x || b[i]) : Math.max(x, b[i])));
  }
  function each(A, B, ok, put) {
    A = obj(A); B = obj(B);
    new Set(Object.keys(A).concat(Object.keys(B))).forEach((id) => { if (!ok.test(id) || id in {}) return; const r = leaf(A[id], B[id]); if (r) put(id, r); });
  }
  function merge(x, y) {
    x = obj(x); y = obj(y);
    const out = empty();
    each(x.l, y.l, LID, (id, r) => { if (Object.keys(out.l).length < MAXLAB) out.l[id] = r; });
    each(x.c, y.c, SID, (id, r) => { out.c[id] = r; });
    SKILL.forEach((aid) => { const r = {}; each(obj(x.k)[aid], obj(y.k)[aid], SID, (id, v) => { r[id] = v; }); if (Object.keys(r).length) out.k[aid] = r; });
    return out;
  }

  // Каталог (assets/js/ao-catalog.js): тапсырманың нысанасы «академия/сабақ», мысалы «career/c03», «security/sec-1-caesar»
  const cat = () => obj(G.AO_CATALOG);
  const academies = () => (Array.isArray(cat().academies) ? cat().academies : []);
  function find(target) {
    const m = TARGET.exec(typeof target === "string" ? target : "");
    if (!m) return null;
    const a = academies().find((x) => x.id === m[1]);
    const L = a && (a.lessons || []).find((x) => x.id === m[2]);
    return L ? { a, L } : null;
  }
  const href = (a, L) => (a.type === "lab" ? `academy/3d/${L.lab}/${L.id}.html` : `academy/${a.id}/${L.id}.html`);

  // Курс кестесі (мұғалім панелі: «Бүкіл академияны курс ретінде беру»): сабақтар ретімен аптасына per-ден топталады,
  // әр аптаның сабақтарының мерзімі - сол аптаның соңғы күні, 23:59 (жергілікті уақыт). start - басталатын күн «ЖЖЖЖ-АА-КК»,
  // from - қай сабақтан (1-ден). Жарамсыз дерек - бос тізім. Бұрын берілгенін панель өткізеді (дерекқорда да unique).
  const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
  function plan(a, start, per, from) {
    const m = DAY.exec(typeof start === "string" ? start : "");
    const n = Number(per), f = from == null || from === "" ? 1 : Number(from);
    if (!a || !Array.isArray(a.lessons) || !m || !Number.isInteger(n) || n < 1 || n > 7 || !Number.isInteger(f) || f < 1) return [];
    const y = +m[1], mo = +m[2] - 1, d = +m[3], d0 = new Date(y, mo, d);
    if (d0.getFullYear() !== y || d0.getMonth() !== mo || d0.getDate() !== d) return [];   // 2026-02-30 сияқты күн жоқ
    return a.lessons.slice(f - 1).map((L, i) => {
      const week = Math.floor(i / n) + 1;
      return { week, target: `${a.id}/${L.id}`, title: `${L.t} (${a.kk})`.slice(0, 160), due_at: new Date(y, mo, d + 7 * week - 1, 23, 59).toISOString() };
    });
  }

  // Сабақтың күйі: state - done | started | none; score - 0..100 не null; at - аяқталған уақыты (мс) не null; part - «3 / 5»
  function lessonState(a, L, dg) {
    dg = obj(dg);
    let done = false, started = false, score = null, at = 0, part = "";
    if (a.type === "lab") {
      const r = obj(dg.l)[L.id], n = Array.isArray(r) ? int(r[0]) : 0, q = int(L.q);
      started = n > 0;
      done = q > 0 && n >= q;
      score = started && q ? Math.round((100 * Math.min(n, q)) / q) : null;
      at = done ? ms(r[1]) : 0;
      part = started ? `${Math.min(n, q)} / ${q}` : "";
    } else if (a.type === "skill") {
      const r = obj(obj(dg.k)[a.id])[L.id];
      started = Array.isArray(r);
      done = started && int(r[0]) === 1;
      at = done ? ms(r[1]) : 0;
    } else if (a.type === "ce") {
      const r = obj(dg.c)[L.id];
      if (Array.isArray(r)) {
        const best = int(r[3]), max = int(r[4]), b = (v) => int(v) > 0;
        const exam = max > 0 && best / max >= (typeof cat().pass === "number" ? cat().pass : 0.6);
        const parts = L.x ? [b(r[0]), exam, b(r[5])] : [b(r[0]), b(r[1]), b(r[2]), exam, b(r[5])];
        const k = parts.filter(Boolean).length;
        started = k > 0 || best > 0;
        done = k === parts.length;
        score = max ? Math.round((100 * Math.min(best, max)) / max) : null;
        at = done ? ms(r[6]) : 0;
        part = `${k} / ${parts.length}`;
      }
    }
    return { state: done ? "done" : started ? "started" : "none", score, at: at || null, part };
  }

  // Академия бойынша жиынтық: аяқталған, басталған, барлығы; score - басталған сабақтардың орташа ұпайы; last - соңғы аяқталған уақыты
  function academyStats(a, dg) {
    let done = 0, started = 0, sum = 0, n = 0, last = 0;
    (a.lessons || []).forEach((L) => {
      const s = lessonState(a, L, dg);
      if (s.state === "done") done++;
      else if (s.state === "started") started++;
      if (s.score != null) { sum += s.score; n++; }
      if (s.at && s.at > last) last = s.at;
    });
    return { done, started, total: (a.lessons || []).length, score: n ? Math.round(sum / n) : null, last: last || null };
  }

  // Мұғалімнің журналы: класс мүшесінің бұлттағы жиынтығы (ao_admin_members: snapshot.a)
  const fromRow = (r) => (r && r.snapshot && r.snapshot.a && typeof r.snapshot.a === "object" ? r.snapshot.a : empty());
  // Оқушының өз құрылғысы: браузердегі прогресс + бұлттан тартылған жиынтық (басқа құрылғыда оқығаны, ao.js сақтайды)
  function fromLocal(storage) {
    if (!storage) return empty();
    const get = (k) => { try { return storage.getItem(k); } catch (e) { return null; } };
    let cloud = null;
    try { cloud = JSON.parse(get(CACHE)); } catch (e) { cloud = null; }
    return merge(digest(get), cloud);
  }

  const API = { SKILL, TARGET, CACHE, digest, merge, find, href, plan, lessonState, academyStats, academies, fromRow, fromLocal };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else G.AOAcad = API;
})(typeof window !== "undefined" ? window : globalThis);
