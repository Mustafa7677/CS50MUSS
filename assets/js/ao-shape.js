/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
// AO17 - бөтен жерден келген деректің пішінін тексеру: прогресс коды, сілтеме, QR, файл, бұлт, мұғалімге есеп-код.
// Ереже біреу: тізімде бар кілт пен пішінге сай мән ғана өтеді, қалғаны сақталмайды. Сан - шегі бар сан, белгі - true/false,
// id - id үлгісі, күн - күн, сілтеме - сайттың өз беті (схемасыз, // жоқ), еркін мәтін - ұзындығы шектелген жол.
// Объект кілттері де тексеріледі (олар да бетке шығады); __proto__, constructor, prototype өтпейді.
// Таза функциялар: DOM да, localStorage та жоқ. Сақтайтын жерлер: profile.js (importCode, applyData), cloud.js, ao.js, ao-study.js,
// academy.js, main.js (мұғалім беті). Жаңа cs50kz: кілті қосылса, оны осы сызбаға да қосу керек: tests/academy/shape.test.js тексереді.
(function (root, make) {
  const api = make(root);
  if (typeof module === "object" && module.exports) module.exports = api; else root.AO17Shape = api;
})(typeof window !== "undefined" ? window : globalThis, function (root) {
  "use strict";
  // ---------- Мән тексергіштері: таза мәнді қайтарады, сай келмесе - undefined ----------
  const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
  const num = (lo, hi) => (v) => (typeof v === "number" && v >= lo && v <= hi ? v : undefined);   // NaN мен шексіздік те өтпейді
  const int = (lo, hi) => (v) => (Number.isInteger(v) && v >= lo && v <= hi ? v : undefined);
  const bool = (v) => (typeof v === "boolean" ? v : undefined);
  const str = (re) => (v) => (typeof v === "string" && re.test(v) ? v : undefined);
  const text = (max) => (v) => (typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").slice(0, max) : undefined);
  const nil = (f) => (v) => (v === null ? null : f(v));
  const any = (...fs) => (v) => { for (const f of fs) { const x = f(v); if (x !== undefined) return x; } return undefined; };
  const BADKEY = /^(?:__proto__|constructor|prototype)$/;
  /** Кілттері алдын ала белгісіз сөздік: кілт үлгіге, мән f-ке сай болса ғана қалады. */
  const map = (re, f, max = 5000) => (v) => {
    if (!isObj(v)) return undefined;
    const out = {};
    let n = 0;
    for (const k of Object.keys(v)) {
      if (BADKEY.test(k) || !re.test(k)) continue;
      const x = f(v[k]);
      if (x === undefined) continue;
      out[k] = x;
      if (++n >= max) break;
    }
    return out;
  };
  /** Өрістері белгілі жазба: басқа өріс алынып тасталады; need ішіндегісі жоқ не қате болса, жазба түгел өтпейді. */
  const rec = (fields, need = []) => (v) => {
    if (!isObj(v)) return undefined;
    const out = {};
    for (const k of Object.keys(fields)) {
      if (!Object.prototype.hasOwnProperty.call(v, k)) continue;
      const x = fields[k](v[k]);
      if (x !== undefined) out[k] = x;
    }
    return need.every((k) => out[k] !== undefined) ? out : undefined;
  };
  const arr = (f, max) => (v) => (Array.isArray(v) ? v.slice(-max).map((x) => f(x)).filter((x) => x !== undefined) : undefined);

  // ---------- Сайттың ортақ үлгілері ----------
  const ID = /^[A-Za-z0-9][\w.:-]{0,79}$/;
  const LEC = /^(?:[a-z]{1,12}:)?[a-z0-9][a-z0-9-]{0,40}$/;                                    // week-3, ai, sql:week-0
  const DAY = /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/;
  const YMD = /^\d{4}-\d{1,2}-\d{1,2}$/;                                                        // «күн сұрағы»: 2026-3-7
  const TERM = /^[^<>"`&\\\u0000-\u001f\u007f]{1,80}$/;                                         // глоссарий термині: «pass by value», «ASCII», «ε»
  const PAGE = /^(?:\/|(?:\.\.\/){1,3})?(?=[\w-])(?:[\w-]+\/)*(?:[\w-]+(?:\.[\w-]+)*\.html)?(?:\?[\w\-=&%.]*)?(?:#[\w\-.%]*)?$/;
  const FILE = /^(?!.*\.\.)[\w-][\w\-./]{0,79}$/;
  const KZID = /^KZ-[0-9A-Z]{4}-[0-9A-Z]{4}$/, SECRET = /^[0-9A-Z]{8}$/, CLS = /^[0-9A-Z]{4,12}$/;
  const ms = num(0, 4102444800000);                                                            // 1970-2100
  const flag = any(bool, ms);                                                                   // true/false не белгі қойылған уақыт
  const pct = num(0, 100), count = num(0, 1e7);
  const when = any(ms, str(/^\d{4}-\d\d-\d\d(?:T\d\d:\d\d(?::\d\d(?:\.\d{1,6})?)?(?:Z|[+-]\d\d:?\d\d)?)?$/));
  /** Аты-жөні: басқару таңбалары, жазу бағытын бұратын таңбалар мен < > атта болмайды. */
  const name = (v) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60) : undefined);
  /** Сайттың өз беті: «lectures/week-1.html#quiz», «../python/index.html», «/academy/x.html». Схемасы, // не .. бар жол өтпейді. */
  const page = (v) => (typeof v === "string" && v.length <= 300 && PAGE.test(v) ? v : undefined);
  /** Сол, бірақ сайттың толық мекенжайын да қабылдап, салыстырмалыға айналдырады (қателер дәптері сабақты толық мекенжаймен сақтайды). */
  const pageAbs = (v) => {
    const own = typeof v === "string" && /^https:\/\/mustafa7677\.github\.io\/CS50MUSS\/(.*)$/.exec(v);
    if (own) return page("../" + own[1]);
    const here = root.location && root.location.origin;
    return page(here && /^https?:/.test(here) && typeof v === "string" && v.startsWith(here + "/") ? v.slice(here.length) : v);
  };

  // ---------- Кілттердің сызбасы ----------
  const last = rec({ id: str(LEC), title: text(200), num: any(text(60), num(0, 999)), y: num(0, 1e7) }, ["id"]);
  const exam = rec({ best: nil(pct), tries: arr(rec({ p: pct, d: str(/^\d{1,2}\.\d{1,2}\.\d{4}$/), s: count }, ["p"]), 20) });
  const doneMap = map(ID, flag);
  const drill = map(ID, rec({ best: count, total: count, ok: flag, t: ms }));                    // математика мен ағылшын жаттығулары
  const mystery = rec({ notes: text(20000), hints: int(0, 100), solved: bool, q: text(20000) });
  const depth = rec({ path: str(/^[a-z]{1,12}$/), seen: map(ID, arr(int(1, 10), 10)) });
  const LEVEL = /^(?:A0|A1|A2|B1|B2|C1)$/;
  const answer = rec({ ok: flag, rev: flag, tries: count, t: ms, code: text(20000) });
  const lesson = rec({
    ex: map(/^[a-z]{1,16}:\d{1,3}$/, answer, 200), reflect: map(/^\d{1,3}$/, text(4000), 50), seen: ms, score: pct, mastered: flag,
    review: rec({ step: int(0, 20), due: ms }, ["due"]),
  });
  /** CS Universe: { v: 1, lessons: { "ao17-foundation.m01.l01": {...} } }. ex пен reflect әрқашан болады: academy.js соларға сүйенеді. */
  const academy = (v) => {
    const a = rec({ v: int(1, 1), lessons: map(ID, lesson) }, ["lessons"])(v);
    if (!a) return undefined;
    a.v = 1;
    Object.keys(a.lessons).forEach((id) => { const l = a.lessons[id]; l.ex = l.ex || {}; l.reflect = l.reflect || {}; });
    return a;
  };
  const files = map(FILE, text(200000), 60);
  const week = rec({ id: str(/^\d{4}-W\d{2}$/), read: count, cards: count, trainer: count, daily: count, done: bool }, ["id"]);
  /** Бет өз жолын JSON-сыз, сол күйі сақтайтын мәтін. Ескі кодтарда JSON.parse одан сан не объект шығарып жіберген болуы мүмкін. */
  const plain = (v) => text(200000)(typeof v === "string" ? v : JSON.stringify(v));

  const KEYS = {
    "cs50kz:progress": rec({ read: map(LEC, flag), quiz: map(LEC, rec({ best: count, total: count, at: ms }, ["best", "total"])), last: nil(last), name }),
    "cs50kz:lastcourse": str(/^[a-z]{1,12}$/),
    "cs50kz:days": map(DAY, count),
    "cs50kz:certs": map(/^[a-z]{1,12}$/, rec({ d: str(DAY) }, ["d"])),
    "cs50kz:used": doneMap, "cs50kz:ach-seen": doneMap, "cs50kz:graded": doneMap, "cs50kz:flask": doneMap,
    "cs50kz:bugs": map(/^\d{1,4}$/, flag), "cs50kz:trace": map(/^\d{1,4}$/, flag),
    "cs50kz:projects": rec({ done: doneMap, finished: doneMap }),
    "cs50kz:goal": int(1, 100), "cs50kz:noanalytics": int(1, 1),
    "cs50kz:sent": rec({ d: str(DAY), k: arr(str(/^[a-z0-9-]{1,24}:[^<>"'`&\\\u0000-\u001f\u007f]{0,200}$/), 500) }, ["d"]),
    "cs50kz:exam": exam,
    "cs50kz:cards": map(TERM, num(0, 10)),
    "cs50kz:daily": rec({ day: nil(str(YMD)), ok: nil(bool), streak: count, best: count, last: nil(str(YMD)) }),
    "cs50kz:mixed-best": count, "cs50kz:weeks-won": count, "cs50kz:week": week,
    "cs50kz:mystery": mystery, "cs50kz:mystery2": mystery,
    "cs50kz:games": map(ID, rec({ best: num(0, 1e9), plays: count, xp: num(0, 1e9), last: ms })), "cs50kz:games:mute": int(0, 1),
    "cs50kz:en:glevel": int(0, 5), "cs50kz:en:ex": drill, "cs50kz:math:ex": drill,
    "cs50kz:en:vocab": map(ID, rec({ b: num(0, 10), due: ms, m: any(num(0, 1), bool), n: count, x: count, t: ms }, ["b"])),
    "cs50kz:en:vstats": rec({ goal: num(1, 1000), days: map(DAY, rec({ n: count, ok: count })) }),
    "cs50kz:en:phr": map(ID, rec({ ok: count, x: count, t: ms })),
    "cs50kz:en:placement": rec({ t: ms, est: int(0, 5), upper: int(0, 5), below: bool, rec: int(0, 5), got: count, total: count }, ["est"]),
    "cs50kz:en:skills": map(LEVEL, rec({ dict: arr(int(0, 500), 500), talk: pct, speak: arr(int(0, 500), 500), read: pct, write: bool })),
    "cs50kz:en:skills:lv": str(LEVEL),
    "cs50kz:math:seed": map(ID, int(1, 4294967296)),
    "cs50kz:math:practice": rec({ best: pct, n: count, last: pct }),
    "cs50kz:math:exam": map(ID, rec({ best: pct, last: pct, n: count, ts: ms })),
    "cs50kz:math:ubt": rec({ hist: arr(rec({ pct, ts: ms, mode: str(ID), blocks: map(ID, pct, 60) }, ["pct"]), 30) }, ["hist"]),
    "cs50kz:math:depth": depth, "cs50kz:academy:depth": depth, "cs50kz:academy": academy,
    "ao17cs:exam": map(/^[a-z][a-z0-9-]{0,15}$/, rec({ best: nil(pct), last: nil(pct), at: nil(when), bestAt: nil(when), runs: count, first: nil(pct), firstAt: nil(when) })),
    // код жобалары: тек толық көшірме файлында болады
    "pg:web": files, "hp:files": files, "flask:files": files, "flask:task": nil(str(ID)),
    // JSON-сыз сақталатын кілттер
    "cs50kz:first": str(DAY), "cs50kz:acad:goal": str(ID),
  };
  const FAMILY = [
    [/^cs50kz:last:[a-z]{1,12}$/, last],
    [/^cs50kz:exam:[a-z]{1,12}$/, exam],
    [/^cs50kz:en:(?:draft|skills:draft):[A-Za-z0-9][\w.:-]{0,119}$/, text(20000)],
    [/^cs50kz:pj-lab:[A-Za-z0-9][\w.:-]{0,79}$/, plain],
    // check:<беттің жолы>:<тізімнің id-і> = [true, false, ...]; орны маңызды, сондықтан бөтен мән false болады
    [/^check:[^\s<>"'`&\\\u0000-\u001f\u007f]{0,300}:[A-Za-z0-9][\w.-]{0,79}$/, (v) => (Array.isArray(v) ? v.slice(0, 300).map((x) => x === true || x === 1) : undefined)],
    [/^ag:[A-Za-z0-9][\w.:-]{0,79}$/, text(200000)],
    [/^pg:[a-z]{1,12}$/, plain],
    [/^flask:task-files:[A-Za-z0-9][\w.:-]{0,79}$/, files],
  ];
  const RAW = /^(?:cs50kz:(?:first|acad:goal|pj-lab:.+)|pg:(?!web$)[a-z]+)$/;
  const has = (k) => Object.prototype.hasOwnProperty.call(KEYS, k);
  const shapeOf = (k) => (typeof k !== "string" ? null : has(k) ? KEYS[k] : (FAMILY.find((f) => f[0].test(k)) || [])[1] || null);

  /** Бір кілттің мәні: пішінге сай бөлігі ғана қайтады; кілт белгісіз не мән түгел жарамсыз болса - undefined. */
  function clean(key, value) {
    const f = shapeOf(key);
    if (!f || value === undefined) return undefined;
    const v = f(value);
    // бәрі алынып тасталса, бос қалдық та сақталмайды (мән басынан бос болса - бос күйінде өтеді)
    const size = (x) => (x !== null && typeof x === "object" ? Object.keys(x).length : 1);
    return v !== undefined && !size(v) && size(value) ? undefined : v;
  }
  /** Кодтағы не бұлттағы бүкіл жинақ: { кілт: мән }. */
  function data(d) {
    const out = {};
    if (isObj(d)) Object.keys(d).slice(0, 5000).forEach((k) => { const v = clean(k, d[k]); if (v !== undefined) out[k] = v; });
    return out;
  }
  /** Оқушы өзі іске қосатын бағдарлама кодтары (Python, веб, Flask, академия жауабының коды). Python сайттың өз бетінде орындалады,
   *  сондықтан бөтен бағдарлама оқушының кіру сессиясына жете алады: profile.js оны «Иә» деген жауаптан кейін ғана қосады. */
  const PROGRAM = /^(?:(?:ag|pg|hp|flask):|cs50kz:pj-lab:|cs50kz:academy$)/;
  const isProgram = (k) => PROGRAM.test(k);
  /** clean/data-дан өткен жинақ, бірақ бағдарлама кодтарысыз: академия жауаптарының белгілері қалады, коды алынады. */
  function marks(d) {
    const out = {};
    Object.keys(d).forEach((k) => {
      if (k === "cs50kz:academy") out[k] = JSON.parse(JSON.stringify(d[k], (f, v) => (f === "code" ? undefined : v)));
      else if (!isProgram(k)) out[k] = d[k];
    });
    return out;
  }
  /** Код иесі: ID, аты және (бар болса) бұлтқа кіру кілті мен сынып коды. Сай келмегені null. */
  function account(o) {
    o = isObj(o) ? o : {};
    const c = isObj(o.c) ? o.c : {}, id = str(KZID)(o.id) || null;
    return { id, n: name(o.n) || "", s: (id && str(SECRET)(c.s)) || null, k: str(CLS)(c.k) || null };
  }
  /** Тест нәтижелерінің жолы: «5/6,,3/4». Бөлшекке ұқсамаған бөлік бос болады (NaN% пен 500% шықпасын), орны сақталады. */
  const quizzes = (q) => (typeof q === "string" ? q : "").slice(0, 2000).split(",").map((x) => { const m = /^(\d{1,4})\/([1-9]\d{0,3})$/.exec(x); return m && +m[1] <= +m[2] ? x : ""; }).join(",");
  /** Мұғалімге есеп-код (KZ1) пен мұғалім бетінде сақталған жол: сандар теріс емес бүтін, жолдар белгілі үлгіде. */
  function row(d) {
    if (!isObj(d) || typeof d.n !== "string") return null;
    const n = (x) => ((typeof x === "number" || typeof x === "string") && Number.isFinite(+x) ? Math.min(1e6, Math.max(0, Math.round(+x))) : 0);
    const s = (x, re) => (typeof x === "string" && re.test(x) ? x : "");
    return {
      v: 1, n: name(d.n) || "Аты жоқ", i: str(KZID)(d.i) || null,
      r: s(d.r, /^[01]{0,12}$/).padEnd(12, "0"), q: quizzes(s(d.q, /^[\d/,]{0,400}$/)),
      t: n(d.t), s: n(d.s), a: n(d.a), e: d.e == null || !Number.isFinite(+d.e) ? null : Math.min(100, n(d.e)),
      d: s(d.d, /^\d{4}-\d\d-\d\d$/), w: arr(str(/^[a-z]{1,12}$/), 20)(d.w) || [],
    };
  }
  /** Бұлттан келген сынып деректері: тапсырма, хабарлама, «сынып көрінісі». */
  const cls = {
    code: (v) => str(CLS)(v) || null,
    title: (v) => name(v) || null,
    task: (v) => rec({ lecture: str(LEC), due: nil(str(DAY)), note: nil(text(300)) }, ["lecture"])(v) || null,
    msg: (v) => rec({ text: text(600), set: nil(when) }, ["text"])(v) || null,
    pulse: (v) => rec({ size: count, rank: count, my_read: count, avg_read: count, max_read: count, active7: count, task_done: nil(count) }, ["size", "rank", "my_read", "avg_read", "max_read"])(v) || null,
  };
  /** Зертханалар репетиторының көшірмесі («Менің оқуым» беті, ao-tutor.js). */
  const SKILL = str(ID), ITEM = text(300);
  const tutor = (v) => {
    if (!isObj(v) || v.v !== 1 || !isObj(v.skills)) return undefined;
    return {
      v: 1,
      skills: map(ID, rec({ title: text(200), url: pageAbs, tries: arr(str(/^[01h]$/), 20), n: count, ok: count, last: ms }, ["tries", "n", "ok"]))(v.skills),
      mistakes: arr(rec({ skill: SKILL, item: ITEM, error: text(120), note: text(2000), t: ms, title: text(200), url: pageAbs }, ["skill", "error", "t"]), 200)(v.mistakes) || [],
      review: map(/^[A-Za-z0-9][\w.:-]{0,79}\|[^\u0000-\u001f]{0,300}$/, rec({ box: int(0, 4), seen: bool, skill: SKILL, item: ITEM, due: ms }, ["box", "skill", "due"]))(v.review) || {},
      log: arr(rec({ skill: SKILL, ok: bool, hints: int(0, 10), t: ms }, ["skill", "t"]), 300)(v.log) || [],
    };
  };
  /** CSV ұяшығы: Excel мен Google Sheets =, +, -, @ (не табуляция, CR) деп басталған мәнді формула деп оқиды - ол мәтін болып тырнақшаға алынады. */
  const cell = (v, sep = ",") => {
    let s = v == null ? "" : String(v);
    if (typeof v !== "number" && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /["\n\r\t;,]/.test(s) || s.includes(sep) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };

  return { clean, data, marks, isProgram, account, row, cls, tutor, academy, quizzes, page, name, cell, known: (k) => !!shapeOf(k), isRaw: (k) => RAW.test(k) };
});
