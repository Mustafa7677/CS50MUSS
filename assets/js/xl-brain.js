/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 Exam Lab: дағдылар картасы (window.XLB, «AO17 Brain» 1-нұсқасы). Бұл - ереже негізіндегі граф, жасанды интеллект емес:
   - әр дағдының алғышарттары (қай дағдыға сүйенеді) және AO17-нің C++ мен Java дәрістеріндегі нақты бөлімі (апта, якорь, тақырып);
   - күйі: дәлелденген (меңгеру ≥ 90%), үйреніп жатыр, тексерілмеген не бұл тілде тапсырмасы жоқ;
   - келесі қадам: алғышарттары бекіген, бірақ әлі дәлелденбеген дағдылар;
   - түп себеп: әлсіз дағдының алғышарттарының ішінде де тексерілген әрі әлсіз дағды болса, алдымен соны бекіту ұсынылады.
   Дәріс тақырыптары мен якорьлері tools/academy/examlab.py-де дәрістің өз h2 тақырыбымен салыстырылады (validate). */
(function (G) {
  "use strict";
  const XLG = typeof module !== "undefined" && module.exports ? require("./xl-gen.js") : G.XLG;
  const XLC = typeof module !== "undefined" && module.exports ? require("./xl-core.js") : G.XLC;

  // id: [алғышарттар, C++ дәрістері, Java дәрістері]; дәріс: [апта, якорь, тақырып]. Паттерн дағдыларының негізгі көзі - паттерндер беті.
  const GRAPH = {
    types: [[], [[0, "types", "Айнымалылар мен типтер"], [0, "overflow", "Толып кету"]], [[0, "types", "Айнымалылар және примитив типтер"], [0, "casting", "Типтерді түрлендіру"]]],
    ops: [["types"], [[0, "arithmetic", "Арифметика"]], [[0, "operators", "Операторлар"]]],
    cond: [["ops"], [[1, "conditions", "if, else if, else"], [1, "switch", "switch және тернарлы оператор"]], [[1, "if", "Шарттар: if, else if, else"], [1, "switch", "switch: көп таңдау"]]],
    loop: [["cond"], [[1, "loops", "Циклдер: for, while, do-while"]], [[1, "loops", "Циклдер: while, do-while, for"]]],
    nested: [["loop"], [[1, "loops", "Циклдер: for, while, do-while"]], [[1, "loops", "Циклдер: while, do-while, for"]]],
    arr: [["loop"], [[2, "c-array", "C-массив"], [2, "vector", "std::vector"]], [[2, "arrays", "Массивтер"], [2, "arraylist", "ArrayList"]]],
    str: [["arr"], [[2, "string", "std::string"]], [[2, "strings", "String: өзгермейтін мәтін"]]],
    func: [["cond"], [[1, "functions", "Функциялар"], [1, "by-value", "Мәнмен беру"]], [[1, "methods", "Әдістер"]]],
    matrix: [["nested", "arr"], [[2, "2d", "Екі өлшемді контейнерлер"]], [[2, "arrays2d", "Екі өлшемді массивтер"]]],
    rec: [["func"], [[1, "recursion", "Рекурсияға кіріспе"]], [[1, "recursion", "Рекурсия"]]],
    ptr: [["arr", "func"], [[3, "pointers", "Көрсеткіш: * және &"], [3, "references", "Сілтеме (reference)"], [3, "arithmetic", "Көрсеткіш арифметикасы және массив"]], [[2, "memory", "Жад: примитив пен сілтеме"]]],
    cx: [["nested"], [[6, "bigo", "Күрделілік: Big-O"]], [[5, "bigo", "Операциялар күрделілігі (Big-O)"]]],
    oop: [["func"], [[4, "constructor", "Конструктор және инициализация тізімі"], [4, "encapsulation", "Инкапсуляция: Банк шоты"]], [[3, "first-class", "Алғашқы класс"], [3, "constructors", "Конструкторлар және this"]]],
    stat: [["oop"], [[4, "static", "static мүшелер"]], [[3, "static", "static: нысанға емес, класқа тиесілі"]]],
    jstr: [["str", "oop"], [], [[2, "strings", "String: өзгермейтін мәтін"], [3, "object-methods", "toString, equals, hashCode"]]],
    exc: [["func"], [[7, "exceptions", "Ерекше жағдайлар: try, catch, throw"]], [[6, "try", "try, catch және finally"], [6, "checked", "Checked және unchecked қателер"]]],
    mem: [["ptr", "oop"], [[3, "stack-heap", "Stack және heap"], [3, "new-delete", "new және delete"]], [[3, "references", "Нысан жадта: стек, үйме және сілтемелер"], [3, "gc", "Жинақтаушы (garbage collection)"]]],
    inherit: [["oop"], [[5, "virtual", "virtual және override"], [5, "poly", "Көрсеткіш не сілтеме арқылы полиморфизм"], [5, "virtual-dtor", "Виртуалды деструктор"]], [[4, "extends", "extends және super"], [4, "override", "Әдісті қайта анықтау"], [4, "polymorphism", "Полиморфизм"]]],
    freq: [["arr"], [[6, "associative", "map, unordered_map және set"]], [[5, "map", "Map: кілт және мән"]]],
    twoptr: [["arr"], [], []],
    window: [["twoptr"], [], []],
    prefix: [["arr"], [], []],
    bsearch: [["arr", "cx"], [[2, "searching", "Іздеу"]], [[2, "algorithms", "Қарапайым іздеу және сұрыптау алгоритмдері"]]],
    stack: [["arr"], [[6, "adapters", "Контейнер адаптерлері: stack, queue, priority_queue"]], [[5, "queue", "Queue, Deque және PriorityQueue"]]],
    backtrack: [["rec"], [], []],
    dp: [["rec", "arr"], [], []],
    complex: [["dp", "window", "bsearch"], [], []],
  };
  const READY = 0.6;          // алғышарт «бекіді»: меңгеру кемінде 60%
  const levelOf = (s) => (XLG.LEVELS.find((L) => L.skills.includes(s)) || { n: 0 }).n;
  const pre = (s) => (GRAPH[s] ? GRAPH[s][0] : []);
  const after = (s) => Object.keys(GRAPH).filter((x) => GRAPH[x][0].includes(s));   // осы дағдыға сүйенетіндер
  const lessons = (s, lang) => (GRAPH[s] ? GRAPH[s][lang === "java" ? 2 : 1] : []).map(([w, a, t]) => ({ week: w, anchor: a, title: t, href: `${lang === "java" ? "java" : "cpp"}/lectures/week-${w}.html#${a}` }));
  const count = (s, lang) => XLG.list((t) => t.langs.includes(lang) && t.skills.includes(s)).length;   // бұл тілдегі шаблон саны

  function state(s, lang) {
    const st = XLC.load().skills[s];
    if (!count(s, lang)) return "na";
    if (!st || !st.n) return "untested";
    return st.p >= XLC.MASTERED ? "proven" : "learning";
  }
  // Келесі қадам: алғышарттары бекіген, бірақ әлі дәлелденбеген дағдылар (деңгей бойынша, сосын меңгеру бойынша)
  function frontier(lang, limit) {
    return Object.keys(GRAPH)
      .filter((s) => count(s, lang) && XLC.mastery(s) < XLC.MASTERED && pre(s).every((p) => !count(p, lang) || XLC.mastery(p) >= READY))
      .sort((a, b) => levelOf(a) - levelOf(b) || XLC.mastery(b) - XLC.mastery(a))
      .slice(0, limit || 3);
  }
  // Түп себеп: әлсіз дағдының ата-бабаларының ішіндегі тексерілген (кемінде 2 жауап) әрі әлсіз, ал өз алғышарттары бекіген дағдылар
  function roots(s, lang) {
    const out = [], seen = new Set();
    const st = XLC.load().skills;
    const weakT = (x) => st[x] && st[x].n >= 2 && XLC.mastery(x) < READY;
    const walk = (x) => {
      for (const p of pre(x)) {
        if (seen.has(p) || !count(p, lang)) continue;
        seen.add(p);
        if (weakT(p) && !pre(p).some((q) => count(q, lang) && weakT(q))) out.push(p);
        walk(p);
      }
    };
    walk(s);
    return out.sort((a, b) => levelOf(a) - levelOf(b));
  }
  // Graf тексерісі (тесттер мен build үшін): белгісіз алғышарт, деңгейі жоғары алғышарт, цикл
  function check() {
    const errs = [];
    const ids = Object.keys(XLG.SKILLS);
    for (const s of ids) if (!GRAPH[s]) errs.push(`картада жоқ дағды: ${s}`);
    for (const s of Object.keys(GRAPH)) {
      if (!XLG.SKILLS[s]) errs.push(`белгісіз дағды: ${s}`);
      for (const p of pre(s)) {
        if (!GRAPH[p]) errs.push(`${s}: белгісіз алғышарт ${p}`);
        else if (levelOf(p) > levelOf(s)) errs.push(`${s} (${levelOf(s)}-деңгей) алғышарты ${p} жоғары деңгейде (${levelOf(p)})`);
      }
    }
    const mark = {};
    const dfs = (s, path) => {
      if (mark[s] === 1) { errs.push(`цикл: ${path.concat(s).join(" → ")}`); return; }
      if (mark[s] === 2) return;
      mark[s] = 1; for (const p of pre(s)) if (GRAPH[p]) dfs(p, path.concat(s)); mark[s] = 2;
    };
    for (const s of Object.keys(GRAPH)) dfs(s, []);
    return errs;
  }

  const XLB = { GRAPH, READY, pre, after, lessons, count, state, frontier, roots, levelOf, check };
  if (typeof module !== "undefined" && module.exports) module.exports = XLB;
  else G.XLB = XLB;
})(typeof window !== "undefined" ? window : globalThis);
