/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 жабық платформасы: мұғалім тесттерінің таза функциялары (window.AOQuiz; docs/PLATFORM.md, «Мұғалім тесттері»).
   Баға мен уақытты тек сервер шешеді (supabase/platform.sql: ao_quiz_*). Мұнда - интерфейске керегі:
     check()      - сұрақтарды сақтамас бұрын тексеру (дерекқордағы ao_test_check-пен бірдей ережелер, сол хабарлар);
     parse()      - мәтіннен импорт («? сұрақ», «* дұрыс», «- қате», «= мәтін жауап», «# сан ± дәлдік», «! түсіндірме»);
     serialize()  - кері түрлендіру (тестті мәтінмен көшіру, басқа мұғаліммен бөлісу);
     items()      - сұрақ талдауы: қанша оқушы дұрыс жауап берді, ең жиі таңдалған қате нұсқа;
     stats()      - тапсырма бойынша жиынтық: бастағаны, тапсырғаны, орташа, медиана, өткені, үлестірім;
     gradebook()  - класс журналы (оқушы × тест, ең жақсы пайыз) - CSV үшін;
     answerText(), correctText(), answered(), clock() - көрсету көмекшілері.
   DOM жоқ: tests/academy/quiz.test.js. */
(function (G) {
  "use strict";
  const TYPES = { one: "Бір дұрыс жауап", many: "Бірнеше дұрыс жауап", text: "Қысқа мәтін жауап", num: "Сан жауап" };
  const REVEAL = { none: "Ұпайды көрсетпеу", score: "Тек ұпай", after_submit: "Ұпай және талдау тапсырған соң", after_close: "Ұпай бірден, талдау мерзім біткен соң" };
  const LIMITS = { questions: 100, options: [2, 8], text: 2000, option: 300, answer: 200, answers: 10, ex: 1000, pts: [0.5, 10] };
  const isObj = (x) => !!x && typeof x === "object" && !Array.isArray(x);
  const isInt = (x) => Number.isInteger(x) && x >= 0 && x < 1e6;
  const isNum = (x) => typeof x === "number" && Number.isFinite(x);
  const trim = (s) => String(s == null ? "" : s).trim();
  const norm = (s) => trim(s).toLowerCase().replace(/\s+/g, " ").replace(/[.!?;,]+$/, "");
  const ptsOf = (q) => (isNum(q && q.pts) ? q.pts : 1);

  // Бір сұрақтың қатесі (null - дұрыс). seen - бұрынғы id-лер жиыны
  function checkOne(q, seen) {
    if (!isObj(q)) return "сұрақ нысан емес";
    if (!/^[a-z0-9]{1,12}$/.test(q.id || "") || seen.has(q.id)) return "id қате не қайталанады";
    if (!TYPES[q.type]) return "түрі белгісіз";
    if (typeof q.q !== "string" || !trim(q.q) || trim(q.q).length > LIMITS.text) return "сұрақ мәтіні бос не тым ұзын";
    if ("pts" in q && !(isNum(q.pts) && q.pts >= LIMITS.pts[0] && q.pts <= LIMITS.pts[1])) return "ұпай 0.5-тен 10-ға дейін";
    if ("ex" in q && (typeof q.ex !== "string" || q.ex.length > LIMITS.ex)) return "түсіндірме 1000 таңбадан аспасын";
    if (q.type === "one" || q.type === "many") {
      if (!Array.isArray(q.o) || q.o.length < LIMITS.options[0] || q.o.length > LIMITS.options[1]) return "2-8 нұсқа керек";
      if (q.o.some((o) => typeof o !== "string" || !trim(o) || trim(o).length > LIMITS.option)) return "нұсқа бос не тым ұзын";
      const n = q.o.length;
      if (q.type === "one") return isInt(q.a) && q.a < n ? null : "дұрыс нұсқа белгіленбеген";
      return Array.isArray(q.a) && q.a.length && q.a.every((x) => isInt(x) && x < n) ? null : "дұрыс нұсқалар белгіленбеген";
    }
    if (q.type === "text") {
      return Array.isArray(q.a) && q.a.length >= 1 && q.a.length <= LIMITS.answers && q.a.every((x) => typeof x === "string" && trim(x) && trim(x).length <= LIMITS.answer)
        ? null : "1-10 дұрыс жауап мәтіні керек";
    }
    return isObj(q.a) && isNum(q.a.v) && (!("tol" in q.a) || (isNum(q.a.tol) && q.a.tol >= 0)) ? null : "дұрыс сан көрсетілмеген";
  }
  // Барлық сұрақ: [{i (1-ден), id, msg}]. Бос массив - бәрі дұрыс.
  function check(questions) {
    if (!Array.isArray(questions)) return [{ i: 0, id: null, msg: "сұрақтар массив болуы керек" }];
    const out = [], seen = new Set();
    if (questions.length > LIMITS.questions) out.push({ i: 0, id: null, msg: "тестте ең көбі 100 сұрақ" });
    questions.forEach((q, k) => {
      const m = checkOne(q, seen);
      if (m) out.push({ i: k + 1, id: q && q.id, msg: m });
      if (q && q.id) seen.add(q.id);
    });
    return out;
  }
  const errText = (e) => (e.i ? `${e.i}-сұрақ: ${e.msg}` : e.msg);

  // Жаңа бос id (q1, q2, …)
  function newId(questions) {
    const used = new Set((questions || []).map((q) => q && q.id));
    for (let i = 1; ; i++) if (!used.has("q" + i)) return "q" + i;
  }
  function blank(type, questions) {
    const id = newId(questions);
    if (type === "many") return { id, type, q: "", o: ["", "", ""], a: [0] };
    if (type === "text") return { id, type, q: "", a: [""] };
    if (type === "num") return { id, type, q: "", a: { v: 0, tol: 0 } };
    return { id, type: "one", q: "", o: ["", "", ""], a: 0 };
  }
  // Мұғалімнің тестін көшіру: сұрақтар терең көшіріледі
  const clone = (x) => JSON.parse(JSON.stringify(x));

  // ---------- мәтіннен импорт ----------
  // Сұрақ «?» деп басталады, қатарынан келген жолдар - оның бөлігі. «? (2) мәтін» - 2 ұпай.
  //   * дұрыс нұсқа   - қате нұсқа   = мәтін жауап (бірнеше болуы мүмкін)   # 3.14 ± 0.01 (не «# 3,14 0,01»)   ! түсіндірме
  // Дұрыс нұсқа біреу болса - «one», бірнешеу болса - «many». Сұрақ мәтіні келесі жолдарға жалғаса алады.
  function parse(text) {
    const qs = [], errors = [];
    let cur = null, line = 0;
    const num = (s) => { const t = trim(s).replace(",", "."); return /^-?\d+(\.\d+)?$/.test(t) ? +t : null; };
    const finish = () => {
      if (!cur) return;
      const q = { id: newId(qs), q: cur.q.join("\n").trim() };
      if (cur.pts != null) q.pts = cur.pts;
      if (cur.num) { q.type = "num"; q.a = cur.num; }
      else if (cur.text.length) { q.type = "text"; q.a = cur.text; }
      else {
        q.o = cur.opts.map((o) => o.t);
        const right = cur.opts.map((o, i) => (o.ok ? i : -1)).filter((i) => i >= 0);
        if (right.length > 1) { q.type = "many"; q.a = right; } else { q.type = "one"; q.a = right.length ? right[0] : -1; }
      }
      if (cur.ex.length) q.ex = cur.ex.join("\n");
      const m = checkOne(q, new Set(qs.map((x) => x.id)));
      if (m) errors.push({ line: cur.line, msg: `${qs.length + 1}-сұрақ (${cur.line}-жол): ${m}` });
      qs.push(q);
      cur = null;
    };
    String(text || "").split(/\r?\n/).forEach((raw) => {
      line++;
      const s = raw.trim();
      if (!s) return;
      const head = s[0], rest = s.slice(1).trim();
      if (head === "?") {
        finish();
        const pm = /^\((\d+(?:[.,]5)?)\)\s*/.exec(rest);
        cur = { line, q: [pm ? rest.slice(pm[0].length) : rest], opts: [], text: [], num: null, ex: [], pts: pm ? +pm[1].replace(",", ".") : null };
        return;
      }
      if (!cur) { errors.push({ line, msg: `${line}-жол: алдымен «?» деп сұрақ жазыңыз` }); return; }
      if (head === "*" || head === "-") cur.opts.push({ t: rest, ok: head === "*" });
      else if (head === "=") cur.text.push(rest);
      else if (head === "#") {
        const m = /^(\S+)\s*(?:±|\+-|\s)\s*(\S+)?$/.exec(rest) || [null, rest, null];
        const v = num(m[1]), tol = m[2] != null ? num(m[2]) : 0;
        if (v == null || tol == null || tol < 0) errors.push({ line, msg: `${line}-жол: сан жауап «# 3.14 ± 0.01» түрінде болсын` });
        else cur.num = { v, tol };
      } else if (head === "!") cur.ex.push(rest);
      else if (!cur.opts.length && !cur.text.length && !cur.num && !cur.ex.length) cur.q.push(s);
      else errors.push({ line, msg: `${line}-жол: түсініксіз жол (басында ? * - = # ! болуы керек)` });
    });
    finish();
    if (!qs.length && !errors.length) errors.push({ line: 0, msg: "Мәтінде сұрақ жоқ: әр сұрақ «?» деп басталады" });
    return { questions: qs, errors };
  }
  function serialize(questions) {
    return (questions || []).map((q) => {
      const out = ["? " + (q.pts != null && q.pts !== 1 ? `(${q.pts}) ` : "") + String(q.q || "").replace(/\n/g, "\n  ")];
      if (q.type === "one" || q.type === "many") {
        const right = new Set(q.type === "one" ? [q.a] : q.a || []);
        (q.o || []).forEach((o, i) => out.push((right.has(i) ? "* " : "- ") + o));
      } else if (q.type === "text") (q.a || []).forEach((a) => out.push("= " + a));
      else if (q.type === "num" && q.a) out.push("# " + q.a.v + (q.a.tol ? " ± " + q.a.tol : ""));
      if (q.ex) String(q.ex).split("\n").forEach((x) => out.push("! " + x));
      return out.join("\n");
    }).join("\n\n");
  }

  // ---------- жауаптар ----------
  function isAnswered(q, a) {
    if (a == null) return false;
    if (q.type === "many") return Array.isArray(a) && a.length > 0;
    if (q.type === "one") return isInt(a);
    return trim(a) !== "";
  }
  const answered = (questions, answers) => (questions || []).filter((q) => isAnswered(q, (answers || {})[q.id])).length;
  // Сервердегі бағалаумен бірдей (тек талдау мен алдын ала көру үшін; бағаны сервер қояды)
  function correct(q, a) {
    if (a == null) return false;
    if (q.type === "one") return isInt(a) && a === q.a;
    if (q.type === "many") {
      if (!Array.isArray(a)) return false;
      const x = [...new Set(a.filter(isInt))].sort((m, n) => m - n), y = [...new Set(q.a)].sort((m, n) => m - n);
      return x.length === y.length && x.every((v, i) => v === y[i]);
    }
    if (q.type === "text") return typeof a === "string" && (q.a || []).some((t) => norm(t) === norm(a));
    const v = typeof a === "number" ? a : /^-?\d{1,15}([.,]\d{1,12})?$/.test(trim(a)) ? +trim(a).replace(",", ".") : null;
    return v != null && Math.abs(v - q.a.v) <= (q.a.tol || 0) + 1e-9;
  }
  function answerText(q, a) {
    if (!isAnswered(q, a)) return "жауап жоқ";
    if (q.type === "one") return (q.o || [])[a] != null ? q.o[a] : "?";
    if (q.type === "many") return a.filter(isInt).map((i) => ((q.o || [])[i] != null ? q.o[i] : "?")).join("; ");
    return trim(a);
  }
  function correctText(q) {
    if (q.type === "one") return (q.o || [])[q.a] || "";
    if (q.type === "many") return (q.a || []).map((i) => (q.o || [])[i]).join("; ");
    if (q.type === "text") return (q.a || []).join(" / ");
    return q.a ? String(q.a.v) + (q.a.tol ? " ± " + q.a.tol : "") : "";
  }
  const maxScore = (questions) => (questions || []).reduce((s, q) => s + ptsOf(q), 0);

  // ---------- нәтижелер ----------
  const pct = (score, max) => (max > 0 && score != null ? Math.round((100 * score) / max) : null);
  // Мүшенің ең жақсы тапсырылған әрекеті (бірдей болса - ертерегі)
  function best(attempts) {
    let b = null;
    (attempts || []).forEach((x) => { if (x.submitted_at && x.score != null && (!b || +x.score > +b.score)) b = x; });
    return b;
  }
  // members - ao_quiz_results().members. Нәтиже: {members, started, submitted, avg, median, pass, bins[5]}
  function stats(members, passPct) {
    const ms = members || [], pcts = [];
    let started = 0, submitted = 0, pass = 0;
    ms.forEach((m) => {
      if ((m.attempts || []).length) started++;
      const b = best(m.attempts);
      if (b) { submitted++; const p = pct(+b.score, +b.max); pcts.push(p); if (p >= (passPct == null ? 70 : passPct)) pass++; }
    });
    const s = [...pcts].sort((a, b) => a - b);
    const median = s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : Math.round((s[s.length / 2 - 1] + s[s.length / 2]) / 2)) : null;
    const bins = [0, 0, 0, 0, 0];
    pcts.forEach((p) => bins[Math.min(4, Math.floor(p / 20))]++);
    return { members: ms.length, started, submitted, avg: pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) : null, median, pass, bins };
  }
  // Сұрақ талдауы: әр мүшенің ең жақсы әрекеті бойынша. [{q, n, right, pct, picks: [санақ әр нұсқаға], wrong: {i, n} | null, blank}]
  function items(questions, members) {
    const rows = (questions || []).map((q) => ({ q, n: 0, right: 0, pct: null, picks: (q.o || []).map(() => 0), wrong: null, blank: 0, texts: {} }));
    (members || []).forEach((m) => {
      const b = best(m.attempts);
      if (!b) return;
      rows.forEach((r) => {
        const a = (b.answers || {})[r.q.id], d = (b.detail || {})[r.q.id];
        const ok = d ? +d.got >= +d.pts && +d.pts > 0 : correct(r.q, a);
        r.n++;
        if (ok) r.right++;
        if (!isAnswered(r.q, a)) { r.blank++; return; }
        if (r.q.type === "one" && r.picks[a] != null) r.picks[a]++;
        else if (r.q.type === "many") a.filter(isInt).forEach((i) => { if (r.picks[i] != null) r.picks[i]++; });
        else if (!ok) { const k = norm(a); r.texts[k] = r.texts[k] || { t: trim(a), n: 0 }; r.texts[k].n++; }   // бірінші кездескен жазылуы
      });
    });
    rows.forEach((r) => {
      r.pct = r.n ? Math.round((100 * r.right) / r.n) : null;
      if (r.q.type === "one" || r.q.type === "many") {
        const ok = new Set(r.q.type === "one" ? [r.q.a] : r.q.a);
        r.picks.forEach((c, i) => { if (!ok.has(i) && c > 0 && (!r.wrong || c > r.wrong.n)) r.wrong = { i, t: r.q.o[i], n: c }; });
      } else {
        Object.values(r.texts).forEach((x) => { if (!r.wrong || x.n > r.wrong.n) r.wrong = { i: null, t: x.t, n: x.n }; });
      }
      delete r.texts;
    });
    return rows;
  }
  // Класс журналы: tests - [{id (тапсырма), title}], members - [{user_id, display_name, email}], rows - ao_quiz_class()
  // Нәтиже: {head, body} - CSV/кесте; ұяшық: пайыз, «басталды», не бос
  function gradebook(tests, members, rows) {
    const by = new Map();
    (rows || []).forEach((r) => by.set(r.assignment_id + "|" + r.user_id, r));
    const head = ["Оқушы", "Email", ...(tests || []).map((t) => t.title), "Орташа, %"];
    const body = (members || []).map((m) => {
      const cells = (tests || []).map((t) => {
        const r = by.get(t.id + "|" + m.user_id);
        if (!r) return "";
        const p = pct(r.best == null ? null : +r.best, +r.max);
        return p != null ? p : r.in_progress ? "басталды" : "";
      });
      const nums = cells.filter((c) => typeof c === "number");
      return [m.display_name || m.email, m.email, ...cells, nums.length ? Math.round(nums.reduce((a, b) => a + b, 0) / nums.length) : ""];
    });
    return { head, body };
  }

  // Қалған уақыт (секунд): ends - сервер уақыты, skew - (сервер - клиент) мс
  const left = (ends, now, skew) => (ends ? Math.max(0, Math.floor((Date.parse(ends) - (now + (skew || 0))) / 1000)) : null);
  const clock = (sec) => { if (sec == null) return ""; const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60, p = (n) => String(n).padStart(2, "0"); return (h ? h + ":" + p(m) : m) + ":" + p(s); };

  const API = { TYPES, REVEAL, LIMITS, check, checkOne, errText, newId, blank, clone, parse, serialize, norm, isAnswered, answered, correct,
    answerText, correctText, maxScore, ptsOf, pct, best, stats, items, gradebook, left, clock };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else G.AOQuiz = API;
})(typeof window !== "undefined" ? window : globalThis);
