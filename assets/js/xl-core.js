/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 Exam Lab: оқу қозғалтқышы (window.XLC). Бұл - ереже негізіндегі жүйе, жасанды интеллект емес:
   - әр дағдының меңгерілу ықтималдығы Bayesian Knowledge Tracing (BKT) формуласымен жаңарады;
   - деңгейлер Boss Fight арқылы ашылады (5 есеп, көмексіз, кемінде 80%);
   - әлсіз тақырыптар мен жиі қате түсініктерден жеке жоспар құрылады;
   - Midterm, Endterm, Final емтихандары жаңа сидтермен (бұрын көрмеген нұсқалармен) жиналады;
   - syllabus мәтініндегі кілт сөздер бойынша тақырыптар таңдалады.
   Деректер тек осы құрылғыда сақталады (localStorage, кілті ao17:examlab). */
(function (G) {
  "use strict";
  const XLG = typeof module !== "undefined" && module.exports ? require("./xl-gen.js") : G.XLG;
  const KEY = "ao17:examlab";

  // ================================================================ Емтихан құрылымы
  const EXAMS = {
    midterm: { kk: "Midterm", min: 60, maxLevel: 4, tiers: { algo: ["easy"], boss: ["medium"] },
      sections: [["theory", 15, 20], ["output", 10, 30], ["bug", 5, 20], ["algo", 2, 20], ["boss", 1, 10]] },
    endterm: { kk: "Endterm", min: 75, maxLevel: 6, tiers: { algo: ["easy", "medium"], boss: ["hard"] },
      sections: [["theory", 15, 15], ["output", 10, 25], ["bug", 5, 20], ["algo", 2, 30], ["boss", 1, 10]] },
    final: { kk: "Final", min: 90, maxLevel: 7, tiers: { algo: ["medium", "hard"], boss: ["hard"] },
      sections: [["theory", 20, 20], ["output", 10, 20], ["bug", 5, 20], ["algo", 3, 30], ["boss", 1, 10]] },
  };
  const SECTION = {
    theory: { kk: "Теория және тұзақтар", kinds: ["theory", "trap", "pattern"] },
    output: { kk: "Код нәтижесі", kinds: ["trace"] },
    bug: { kk: "Қатені тап", kinds: ["bug"] },
    algo: { kk: "Алгоритмдік есептер", kinds: ["problem"] },
    boss: { kk: "Boss есебі", kinds: ["problem"] },
  };

  // ================================================================ Күй
  const fresh = () => ({ v: 1, lang: "cpp", exam: "final", examDate: "", skills: {}, boss: {}, seen: {}, history: [], exams: [], misc: {}, syllabus: null });
  let mem = null;
  function load() {
    if (mem) return mem;
    try { const s = G.localStorage && G.localStorage.getItem(KEY); mem = s ? Object.assign(fresh(), JSON.parse(s)) : fresh(); }
    catch (e) { mem = fresh(); }
    return mem;
  }
  function save() { try { G.localStorage && G.localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* жеке режимде сақталмауы мүмкін */ } }
  function reset() { mem = fresh(); save(); return mem; }
  function set(k, v) { load()[k] = v; save(); }

  // ================================================================ BKT
  const BKT = { L0: 0.2, T: 0.15, S: 0.1 };
  const guessOf = (kind) => (kind === "trace" || kind === "problem" ? 0.05 : kind === "bug" ? 0.12 : 0.25);
  function skill(id) { const st = load(); return st.skills[id] || (st.skills[id] = { p: BKT.L0, n: 0, c: 0, t: 0 }); }
  function bkt(p, ok, g) {
    const post = ok ? (p * (1 - BKT.S)) / (p * (1 - BKT.S) + (1 - p) * g) : (p * BKT.S) / (p * BKT.S + (1 - p) * (1 - g));
    return post + (1 - post) * BKT.T;
  }
  // record: бір жауапты тіркеу. hints - ашылған кеңес саны (0-4), exam - емтихан ішінде бе
  function record(item, ok, o) {
    o = o || {};
    const st = load();
    const hints = o.hints || 0;
    // 3-4 кеңес (псевдокод не толық шешім) ашылса, бұл дағдының дербес дәлелі емес: меңгеру үшін «қате» деп саналады
    const evid = ok && hints < 3;
    for (const sk of item.skills || []) {
      const s = skill(sk);
      s.p = bkt(s.p, evid, guessOf(item.kind));
      s.n++; if (ok) s.c++; s.t = Date.now();
    }
    if (!ok && o.misconception) st.misc[o.misconception] = (st.misc[o.misconception] || 0) + 1;
    st.seen[item.id] = 1;
    st.history.push({ t: Date.now(), id: item.id, kind: item.kind, ok: !!ok, h: hints, ex: !!o.exam, lv: item.level });
    if (st.history.length > 600) st.history.splice(0, st.history.length - 600);
    save();
  }
  const mastery = (id) => (load().skills[id] ? load().skills[id].p : BKT.L0);
  const MASTERED = 0.9;

  // ================================================================ Дайындық профилі (5 топ)
  function profile() {
    return XLG.GROUPS.map(([gid, en, kk]) => {
      const sks = Object.keys(XLG.SKILLS).filter((s) => XLG.SKILLS[s][1] === gid);
      const tried = sks.filter((s) => load().skills[s] && load().skills[s].n);
      const pct = Math.round((sks.reduce((a, s) => a + mastery(s), 0) / sks.length) * 100);
      return { id: gid, en, kk, pct, tried: tried.length, total: sks.length };
    });
  }

  // ================================================================ Деңгейлер және Boss
  function levelState(n) {
    const st = load();
    const L = XLG.LEVELS[n - 1];
    const avg = L.skills.reduce((a, s) => a + mastery(s), 0) / L.skills.length;
    const unlocked = n === 1 || !!(st.boss[n - 1] && st.boss[n - 1].passed);
    const ready = avg >= 0.6;
    return { n, unlocked, ready, avg, boss: st.boss[n] || null, passed: !!(st.boss[n] && st.boss[n].passed) };
  }
  function recordBoss(n, score) {   // score: 0..1
    const st = load();
    const b = st.boss[n] || { best: 0, tries: 0, passed: false };
    b.tries++; b.best = Math.max(b.best, score);
    if (score >= 0.8) { if (!b.passed) b.at = Date.now(); b.passed = true; }   // at - алғаш өтілген күн (Skill DNA)
    st.boss[n] = b; save();
    return b;
  }

  // ================================================================ Есеп таңдау
  const langOk = (t, lang) => t.langs.includes(lang);
  function templates(f) { return XLG.list((t) => langOk(t, load().lang) && (!f || f(t))); }
  const hasSyl = () => !!(load().syllabus && load().syllabus.skills && load().syllabus.skills.length);
  const inSyl = (sks) => hasSyl() && sks.some((x) => load().syllabus.skills.includes(x));
  function syllabusOk(t) {
    const sy = load().syllabus;
    if (!sy || !sy.skills || !sy.skills.length) return true;
    return t.skills.some((s) => sy.skills.includes(s)) || t.kind === "theory";
  }
  function newSeed(tid) {   // бұрын көрмеген сид
    const st = load();
    for (let k = 0; k < 50; k++) { const s = 1 + Math.floor(Math.random() * 1e6); if (!st.seen[`${tid}:${s}:${st.lang}`]) return s; }
    return 1 + Math.floor(Math.random() * 1e6);
  }
  function pick(rand, xs) { return xs[Math.floor(rand() * xs.length)]; }
  // Келесі жаттығу: әлсіз дағдыға басымдық, деңгейден аспайды
  function next(o) {
    o = o || {};
    const st = load();
    const lv = o.level || maxUnlocked();
    let pool = templates((t) => t.level <= lv && (!o.kind || t.kind === o.kind) && (!o.skill || t.skills.includes(o.skill)) && (!o.pattern || t.pattern === o.pattern) && syllabusOk(t));
    if (!pool.length) pool = templates((t) => t.level <= lv);
    const w = pool.map((t) => { const m = Math.min(...t.skills.map(mastery)); return (1.15 - m) * (t.level === lv ? 1.5 : 1); });
    let r = Math.random() * w.reduce((a, b) => a + b, 0), t = pool[0];
    for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r <= 0) { t = pool[i]; break; } }
    return XLG.make(t.id, o.seed || newSeed(t.id), st.lang);
  }
  function maxUnlocked() { let n = 1; for (let k = 2; k <= 7; k++) if (levelState(k).unlocked) n = k; return n; }
  function bossSet(n) {   // 5 есеп: деңгей дағдыларынан, көмексіз
    const st = load();
    const L = XLG.LEVELS[n - 1];
    const pool = templates((t) => t.level === n && t.kind !== "theory");
    const by = L.skills.map((s) => pool.filter((t) => t.skills.includes(s))).filter((x) => x.length);
    const out = [];
    for (let i = 0; out.length < 5 && i < 40; i++) {
      const grp = by.length ? by[i % by.length] : pool;
      const t = grp[Math.floor(Math.random() * grp.length)];
      if (!t || (t.kind === "problem" && out.some((x) => x.kind === "problem"))) continue;
      if (out.some((x) => x.tid === t.id) && i < 20) continue;
      out.push(XLG.make(t.id, newSeed(t.id), st.lang));
    }
    return out;
  }

  // ================================================================ Емтихан жинау
  function assemble(type, mode, seedBase) {
    const st = load();
    const E = EXAMS[type];
    seedBase = seedBase || 100000 + Math.floor(Math.random() * 800000);
    let k = 0;
    const rand = XLG.rng(seedBase);
    const sections = E.sections.map(([sid, n, pts]) => {
      const S = SECTION[sid];
      const tiers = E.tiers[sid];
      // деңгей шегі теория, нәтиже және қате бөлімдеріне ғана; алгоритмдік есептер күрделілігі (tier) бойынша таңдалады
      // syllabus-та аталған тақырып деңгейі жоғары болса да кіреді (мысалы Midterm-де мұрагерлік)
      const lvOk = (t) => t.kind === "problem" || t.level <= E.maxLevel || inSyl(t.skills);
      let pool = templates((t) => S.kinds.includes(t.kind) && lvOk(t) && (!tiers || tiers.includes(t.tier)) && syllabusOk(t));
      if (!pool.length) pool = templates((t) => S.kinds.includes(t.kind) && lvOk(t) && (!tiers || tiers.includes(t.tier)));
      const order = rand.shuffle(pool);
      const items = [];
      for (let i = 0; items.length < n && i < n * 12; i++) {
        const t = order[i % order.length];
        if (sid === "theory" && t.kind === "pattern" && items.filter((x) => x.kind === "pattern").length >= Math.ceil(n / 5)) continue;
        let it;
        try { it = XLG.make(t.id, seedBase + (k++), st.lang); } catch (e) { continue; }   // бір шаблон қате берсе, келесісі
        if (it.kind !== "problem" && it.level > E.maxLevel && !inSyl(it.skills) && i < n * 10) continue;   // теория банкінің сұрағы деңгейден асса
        if (it.kind === "theory" && hasSyl() && !inSyl(it.skills) && i < n * 8) continue;               // syllabus-тан тыс теория
        if (items.some((x) => x.id === it.id)) continue;
        items.push(it);
      }
      return { id: sid, kk: S.kk, pts, items };
    });
    return { type, mode: mode || "practice", lang: st.lang, seedBase, min: E.min, sections, started: Date.now() };
  }
  // answers: { [item.id]: жауап }; problem үшін жауап - judge нәтижесі ({passed, total})
  function grade(exam, answers) {
    let score = 0, max = 0;
    const bySkill = {}, bySection = [];
    for (const s of exam.sections) {
      const per = s.items.length ? s.pts / s.items.length : 0;
      let got = 0;
      for (const it of s.items) {
        const a = answers[it.id];
        let frac;
        if (it.kind === "problem") frac = a && a.total ? a.passed / a.total : 0;
        else frac = a !== undefined && a !== null && a !== "" && XLG.check(it, a) ? 1 : 0;
        got += frac * per;
        for (const sk of it.skills) { const b = bySkill[sk] = bySkill[sk] || { got: 0, max: 0 }; b.got += frac; b.max += 1; }
      }
      bySection.push({ id: s.id, kk: s.kk, got: Math.round(got * 10) / 10, max: s.pts });
      score += got; max += s.pts;
    }
    return { score: Math.round(score * 10) / 10, max, pct: Math.round((score / max) * 100), bySection, bySkill };
  }
  function finish(exam, answers, misc) {
    const res = grade(exam, answers);
    for (const s of exam.sections) for (const it of s.items) {
      const a = answers[it.id];
      const ok = it.kind === "problem" ? !!(a && a.total && a.passed === a.total) : a !== undefined && a !== "" && XLG.check(it, a);
      record(it, ok, { exam: true, misconception: misc && misc[it.id] });
    }
    const st = load();
    st.exams.push({ type: exam.type, mode: exam.mode, lang: exam.lang, date: Date.now(), seedBase: exam.seedBase, score: res.score, max: res.max, pct: res.pct, bySection: res.bySection, byGroup: groupPct(res.bySkill),
      syl: st.syllabus && st.syllabus.skills ? st.syllabus.skills.slice() : null });   // билетті қайта жинау үшін керек
    if (st.exams.length > 40) st.exams.splice(0, st.exams.length - 40);
    save();
    return res;
  }
  function groupPct(bySkill) {
    const out = {};
    for (const [sk, v] of Object.entries(bySkill)) { const g = (XLG.SKILLS[sk] || [])[1]; if (!g) continue; const o = out[g] = out[g] || { got: 0, max: 0 }; o.got += v.got; o.max += v.max; }
    for (const g of Object.keys(out)) out[g] = Math.round((out[g].got / out[g].max) * 100);
    return out;
  }
  // Негізгі көрсеткіш: бастапқы диагностика мен дайындықтан кейінгі бұрын көрмеген емтихан
  function progress() {
    const ex = load().exams;
    const pre = ex.find((e) => e.mode === "diagnostic");
    const posts = ex.filter((e) => e.mode === "post");
    const post = posts[posts.length - 1];
    if (!pre || !post) return { pre: pre || null, post: post || null, gain: null };
    const gain = pre.pct >= 100 ? 0 : Math.round(((post.pct - pre.pct) / (100 - pre.pct)) * 100) / 100;
    return { pre, post, delta: post.pct - pre.pct, gain };
  }

  // ================================================================ Әлсіз тақырыптар және жоспар
  function weak(limit) {
    const st = load();
    return Object.keys(XLG.SKILLS)
      .filter((s) => st.skills[s] && st.skills[s].n >= 2 && st.skills[s].p < 0.6)
      .sort((a, b) => mastery(a) - mastery(b))
      .slice(0, limit || 5)
      .map((s) => ({ id: s, kk: XLG.SKILLS[s][0], p: Math.round(mastery(s) * 100), n: st.skills[s].n }));
  }
  function plan() {
    const st = load();
    const w = weak(4);
    const untried = Object.keys(XLG.SKILLS).filter((s) => !st.skills[s] || !st.skills[s].n);
    const days = st.examDate ? Math.max(1, Math.ceil((new Date(st.examDate) - Date.now()) / 864e5)) : null;
    const steps = [];
    for (const s of w) {
      const pat = XLG.PBY && XLG.PBY[s.id];
      steps.push({ skill: s.id, kk: s.kk, why: `меңгеру ${s.p}% (${s.n} жауап)`, todo: [pat ? "Көрнекі түсіндіруді қарап шық (5 жағдай)" : "Visual Debugger-де 2 бағдарламаны қадаммен өт", "6 жаттығу: алдымен кеңессіз, қиналсаң 1-2 кеңес", "Бір мини-тексеріс: 3 есеп кеңессіз"] });
    }
    if (steps.length < 3) for (const s of untried.slice(0, 3 - steps.length)) steps.push({ skill: s, kk: XLG.SKILLS[s][0], why: "әлі тексерілмеген", todo: ["Бір диагностикалық есеп", "Нәтижеге қарай жаттығу"] });
    const misc = Object.entries(st.misc).sort((a, b) => b[1] - a[1]).slice(0, 3);
    return { days, steps, misconceptions: misc, perDay: days ? Math.max(1, Math.ceil((steps.length * 8) / days)) : 8 };
  }

  // ================================================================ Syllabus бейімдеу
  const SYL = [
    ["types", /\b(data types?|variables?|int|double|casting|type conversion)\b|тип|айнымал|переменн/i],
    ["ops", /operator|оператор|инкремент|increment|арифметик/i],
    ["cond", /\bif\b|switch|condition|шарт|услов|ветвл/i],
    ["loop", /\bloops?\b|\bfor\b|while|цикл/i],
    ["nested", /nested|кірістірілген|вложен/i],
    ["arr", /arrays?\b|массив|vector|arraylist/i],
    ["str", /strings?\b|жолдар|строк|char/i],
    ["func", /functions?|methods?|функци|метод|parameter|параметр/i],
    ["matrix", /matri|2d array|двумерн|матриц|екі өлшем/i],
    ["rec", /recurs|рекурс/i],
    ["ptr", /pointer|reference|көрсеткіш|сілтеме|указател|ссылк|new\b|delete\b|dynamic memory|heap/i],
    ["cx", /complexity|big[- ]?o|asymptot|күрделілік|сложност|асимптот/i],
    ["oop", /\bclass(es)?\b|objects?|constructor|encapsulat|класс|объект|конструктор|инкапсул/i],
    ["inherit", /inherit|polymorph|virtual|override|abstract|interface|мұрагер|полиморф|наследов|виртуальн/i],
    ["stat", /\bstatic\b|статик/i],
    ["exc", /exception|try|catch|throw|ерекшелік|исключен/i],
    ["jstr", /equals|string pool|immutable|stringbuilder/i],
    ["mem", /memory|stack and heap|жад|памят|garbage/i],
    ["freq", /hash|map\b|frequency|хеш|жиілік|частот/i],
    ["twoptr", /two pointers?|екі көрсеткіш|два указател|merge/i],
    ["window", /sliding window|жылжымалы|скользящ/i],
    ["prefix", /prefix sum|префикс/i],
    ["bsearch", /binary search|екілік іздеу|бинарн|двоичн/i],
    ["stack", /\bstacks?\b|queues?|стек|очеред|кезек/i],
    ["backtrack", /backtrack|permutation|combination|перебор|бэктрек|орын ауыстыру|комбинатор/i],
    ["dp", /dynamic programming|динамическое программ|динамикалық бағдарлама|memoiz/i],
  ];
  function syllabus(text) {
    const found = SYL.filter(([, re]) => re.test(text)).map(([s]) => s);
    let lang = null;
    if (/\bjava\b/i.test(text) && !/c\+\+|cpp/i.test(text)) lang = "java";
    if (/c\+\+|\bcpp\b/i.test(text) && !/\bjava\b/i.test(text)) lang = "cpp";
    const exam = /\bfinal|финал|қорытынды/i.test(text) ? "final" : /endterm|рубеж|аралық 2/i.test(text) ? "endterm" : /midterm|аралық|промежуточ/i.test(text) ? "midterm" : null;
    return { skills: found, lang, exam };
  }
  function applySyllabus(text) {
    const r = syllabus(text);
    const st = load();
    st.syllabus = r.skills.length ? { skills: r.skills, at: Date.now() } : null;
    if (r.lang) st.lang = r.lang;
    if (r.exam) st.exam = r.exam;
    save();
    return r;
  }

  const XLC = { EXAMS, SECTION, KEY, load, save, reset, set, record, mastery, MASTERED, profile, levelState, recordBoss, next, bossSet, maxUnlocked, assemble, grade, finish, progress, weak, plan, syllabus, applySyllabus, bkt };
  if (typeof module !== "undefined" && module.exports) module.exports = XLC;
  else G.XLC = XLC;
})(typeof window !== "undefined" ? window : globalThis);
