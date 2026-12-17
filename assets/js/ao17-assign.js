/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
// AO17 CS тапсырмалары (supabase/platform.sql: ao_assignments; docs/PLATFORM.md): орындалғаны оқушының прогресінен есептеледі.
//  * сабақ (kind "lesson", target - сабақ id, мысалы «ao17-foundation.m01.l02»): «cs50kz:academy».lessons[id].mastered - меңгерілген уақыты;
//  * сынақ (kind "test", target - режим w1…w12, p1, p2, final): «ao17cs:exam»[режим].best ≥ 70 (өту шегі, tools/academy/ao17exam.py);
//  * академия сабағы (kind "acad", target - «академия/сабақ», мысалы «career/c03», «security/sec-1-caesar»): каталог (assets/js/ao-catalog.js)
//    мен жиынтық (assets/js/ao-acad.js) бойынша - 3D сабақтың барлық тесті шешілсе, дағды сабағының тесті тапсырылса, Code Exam бекеттері біткенде.
//  * мұғалім тесті (kind "quiz", target «t<id>»): күйін сервер береді (ao_my_quiz_results → data.quiz[тапсырма id]), тапсырылса - орындады.
// Күйі: done - орындады; late - мерзімнен кейін орындады; pending - әлі орындамады; overdue - мерзімі өтті.
// Мұғалімде дерек - класс мүшелерінің бұлттағы снимогы (ao_admin_members), оқушыда - өз браузері. Таза функциялар (DOM жоқ).
(function (G) {
  "use strict";
  const PASS = 70;
  const TESTS = ["w1", "w2", "w3", "w4", "w5", "w6", "w7", "w8", "w9", "w10", "w11", "w12", "p1", "p2", "final"];
  const STATE = { done: "Орындады", late: "Кешігіп орындады", pending: "Орындалмаған", overdue: "Мерзімі өтті" };
  const testLabel = (m) => (m === "p1" ? "1-бөлім емтиханы" : m === "p2" ? "2-бөлім емтиханы" : m === "final" ? "Қорытынды емтихан" : `${m.slice(1)}-апта сынағы`);
  const LESSON = /^ao17-foundation\.m(0[1-9]|1[0-2])\.l(0[1-9]|10)$/;
  const ACAD = /^[a-z0-9-]{1,32}\/[a-z0-9-]{1,48}$/;
  const X = () => G.AOAcad;   // академия жиынтығы (assets/js/ao-acad.js) - бетте болмаса, академия тапсырмасы есептелмейді
  // Академия сабағы: каталог жүктелсе, онда бар сабақ қана
  const acadValid = (t) => ACAD.test(t) && (!X() || !G.AO_CATALOG || !!X().find(t));
  const QUIZ = /^t[1-9][0-9]{0,11}$/;
  const valid = (a) => !!a && ((a.kind === "lesson" && LESSON.test(a.target)) || (a.kind === "test" && TESTS.includes(a.target)) || (a.kind === "acad" && acadValid(a.target))
    || (a.kind === "quiz" && QUIZ.test(a.target) && /^[1-9][0-9]{0,11}$/.test(String(a.id))));

  // Сілтеме (сайт түбіріне қатысты): сабақ беті не сынақ режимі; мұғалімге - сабақтың жоспары (ҚМЖ)
  function href(a) {
    if (!valid(a)) return "";
    if (a.kind === "lesson") { const [, m, l] = a.target.split("."); return `academy/${m}/${l}.html`; }
    if (a.kind === "quiz") return `student.html?quiz=${a.id}`;
    if (a.kind === "acad") { const f = X() && X().find(a.target); return f ? X().href(f.a, f.L) : ""; }
    const m = a.target;
    return m === "final" ? "academy/exam.html" : m === "p1" ? "academy/exam.html?part=1" : m === "p2" ? "academy/exam.html?part=2" : `academy/exam.html?w=${m.slice(1)}`;
  }
  function planHref(a) {
    if (!valid(a) || a.kind !== "lesson") return "";
    const [, m, l] = a.target.split(".");
    return `academy/teach/${m}.html#${l}`;
  }
  const lessonOf = (path) => { const m = /^academy\/(m(?:0[1-9]|1[0-2]))\/(l(?:0[1-9]|10))\.html$/.exec(path || ""); return m ? `ao17-foundation.${m[1]}.${m[2]}` : null; };

  // Дерек: {academy: {id: {mastered, score}}, exam: {режим: {best, at, bestAt, runs}}, acad: академиялардың жиынтығы (ao-acad.js)}
  const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : {});
  function fromData(d, acad) {
    d = obj(d);
    const a = obj(d["cs50kz:academy"]);
    return { academy: obj(a.lessons), exam: obj(d["ao17cs:exam"]), acad: obj(acad), quiz: {} };
  }
  const fromRow = (r) => fromData(r && r.snapshot && r.snapshot.d, r && r.snapshot && r.snapshot.a);
  function fromLocal(storage) {
    const get = (k) => { try { return JSON.parse(storage.getItem(k)); } catch (e) { return null; } };
    return fromData({ "cs50kz:academy": get("cs50kz:academy"), "ao17cs:exam": get("ao17cs:exam") }, X() ? X().fromLocal(storage) : null);
  }

  const num = (v) => (v == null || v === "" || !Number.isFinite(+v) ? null : +v);
  const time = (v) => (typeof v === "number" ? v : Date.parse(v) || null);
  function status(a, data, now) {
    data = data || { academy: {}, exam: {}, acad: {} };
    let done = false, at = null, score = null;
    if (valid(a) && a.kind === "lesson") {
      const r = obj(data.academy[a.target]);
      done = !!r.mastered;
      at = done ? time(r.mastered) : null;
      score = num(r.score);
    } else if (valid(a) && a.kind === "quiz") {
      const q = obj(obj(data.quiz)[a.id]);
      done = !!q.submitted;
      at = done ? time(q.last_at) : null;
      score = num(q.best_pct);
    } else if (valid(a) && a.kind === "acad") {
      const f = X() && X().find(a.target);
      if (f) {
        const s = X().lessonState(f.a, f.L, data.acad);
        done = s.state === "done";
        at = done ? s.at : null;
        score = s.score;
      }
    } else if (valid(a)) {
      const x = obj(data.exam[a.target]);
      score = num(x.best);
      done = score != null && score >= PASS;
      at = done ? time(x.bestAt || x.at) : null;
    }
    const due = a && a.due_at ? Date.parse(a.due_at) : null;
    const state = done ? (due && at && at > due ? "late" : "done") : (due && now > due ? "overdue" : "pending");
    return { state, label: STATE[state], score: score == null ? null : Math.max(0, Math.min(100, Math.round(score))), at };
  }

  function summary(a, rows, now) {
    const out = { total: rows.length, done: 0, late: 0, pending: 0, overdue: 0 };
    rows.forEach((r) => { out[status(a, fromRow(r), now).state]++; });
    return out;
  }

  G.AO17Assign = { PASS, TESTS, STATE, testLabel, valid, href, planHref, lessonOf, fromData, fromRow, fromLocal, status, summary };
})(window);
