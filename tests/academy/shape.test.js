// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды.
// Бөтен деректің пішінін тексеру (assets/js/ao-shape.js): бай прогресс түгел өтеді, скрипт пен бөтен кілт өтпейді, CSV формуласы мәтін болады.
// node --test tests/academy/shape.test.js
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs"), path = require("path");
const S = require("../../assets/js/ao-shape.js");
const R = require("../support/rich-progress.js");
const BAD = `<img src=x onerror="(window.__x=window.__x||[]).push(1)">`;
const all = () => ({ ...R.progress(), ...R.drafts() });

test("бай прогресс: әр кілт түрі бір мәнін де жоғалтпай өтеді", () => {
  Object.entries(all()).forEach(([k, v]) => {
    assert.ok(S.known(k), "сызбада жоқ: " + k);
    assert.deepStrictEqual(S.clean(k, v), v, k);
    assert.deepStrictEqual(S.clean(k, JSON.parse(JSON.stringify(v))), v, k);
  });
  assert.deepStrictEqual(S.data(all()), all());
});

test("ескі код: JSON-сыз сақталатын мәтін сан не объект болып келсе де мәтін күйінде қалады", () => {
  assert.strictEqual(S.clean("pg:python", 123), "123");
  assert.strictEqual(S.clean("cs50kz:pj-lab:p1", { a: 1 }), '{"a":1}');
  assert.ok(S.isRaw("cs50kz:first") && S.isRaw("cs50kz:acad:goal") && S.isRaw("pg:python") && S.isRaw("cs50kz:pj-lab:p1"));
  assert.ok(!S.isRaw("pg:web") && !S.isRaw("cs50kz:progress"));
  Object.keys(all()).forEach((k) => assert.strictEqual(S.isRaw(k), R.RAW.test(k), k));
});

// Еркін мәтін өрістері: оларда < болуы заңды (код, жазба, тақырып), бет оларды мәтін ретінде шығарады
const FREE = /^(?:ag:|pg:|hp:files|flask:files|flask:task-files:|cs50kz:(?:pj-lab:|mystery|en:(?:skills:)?draft:))/;
const strings = (v, p = "", out = []) => {
  if (typeof v === "string") out.push([p, v]);
  else if (v && typeof v === "object") Object.entries(v).forEach(([k, x]) => { out.push([p + "/key", k]); strings(x, p + "/" + k, out); });
  return out;
};

test("уланған мәндер: сан, белгі, id, күн орнындағы скрипт түсіп қалады", () => {
  Object.entries(all()).forEach(([k, v]) => {
    if (FREE.test(k)) return;
    const c = S.clean(k, R.poison(v, BAD, "values"));
    const left = strings(c === undefined ? null : c).filter(([, s]) => /[<>]/.test(s)).map(([p]) => p);
    // қалуы мүмкін жалғыз орындар - еркін мәтін: соңғы лекцияның атауы мен нөмірі, оқушының кодтары мен ойлары
    left.forEach((p) => assert.match(p, /\/(?:title|num|code|reflect\/\d+)$/, k + p));
  });
});

test("уланған кілттер: бөтен кілт те түсіп қалады", () => {
  Object.entries(all()).forEach(([k, v]) => {
    if (v === null || typeof v !== "object") return;
    const c = S.clean(k, R.poison(v, BAD, "keys"));
    strings(c === undefined ? null : c).filter(([p]) => p.endsWith("/key")).forEach(([, s]) => assert.doesNotMatch(s, /[<>"]/, k));
  });
});

test("бөтен және арнайы кілттер сақталмайды", () => {
  const d = JSON.parse(`{"__proto__":{"a":1},"constructor":1,"prototype":1,"cs50kz:${"x".repeat(5)}":1,"cs50kz:cloud":{"on":true},"cs50kz:profile":{"id":"KZ-AAAA-AAAA"},
    "cs50kz:class":[],"cs50kz:tclasses":[],"cs50kz:prefs":{},"cs50kz:exam-run":{"qs":[]},"cs50kz:exam-run:python":{"qs":[{"q":"<img>"}]},"theme":"dark","ao17:auth":"x","ao17:tutor:v1":{},
    "flask:url":"/","cs50kz:days":{"__proto__":5,"constructor":5,"2025-12-01":3},"check:/a.html:<b>":[true]}`);
  assert.deepStrictEqual(S.data(d), { "cs50kz:days": { "2025-12-01": 3 } });
  assert.strictEqual({}.a, undefined);
  ["__proto__", "constructor", "prototype", "toString", "hasOwnProperty", "", null, 5].forEach((k) => assert.strictEqual(S.clean(k, { a: 1 }), undefined, String(k)));
  const L = S.clean("cs50kz:academy", JSON.parse('{"v":1,"lessons":{"__proto__":{"score":5},"constructor":{"score":5},"m.l1":{"score":5}}}'));
  assert.deepStrictEqual(Object.keys(L.lessons), ["m.l1"]);
  assert.strictEqual(Object.getPrototypeOf(L.lessons), Object.prototype);
});

test("шектер: сандар ақылға сыйымды аралықта, белгілер true/false", () => {
  const ex = (best) => S.clean("cs50kz:exam", { best, tries: [] });
  assert.deepStrictEqual(ex(85), { best: 85, tries: [] });
  ["85", 101, -1, NaN, Infinity, [85], { a: 1 }, true].forEach((b) => assert.deepStrictEqual(ex(b), { tries: [] }, String(b)));
  assert.strictEqual(S.clean("cs50kz:goal", 1e9), undefined);
  assert.strictEqual(S.clean("cs50kz:weeks-won", "3"), undefined);
  assert.deepStrictEqual(S.clean("cs50kz:progress", { quiz: { "week-1": { best: "5", total: 6 }, "week-2": { best: 5, total: 6, x: BAD } }, read: { "week-1": "1", "week-2": true }, name: 5, last: BAD }),
    { read: { "week-2": true }, quiz: { "week-2": { best: 5, total: 6 } } });
  assert.deepStrictEqual(S.clean("check:/a/week-1.html:tasks", [true, BAD, 1, null, false, {}]), [true, false, true, false, false, false]);
  assert.deepStrictEqual(S.clean("cs50kz:days", { "2025-13-01": 1, "2025-12-32": 1, "2025-12-05": 1, "2025-12-5": 1 }), { "2025-12-05": 1 });
  assert.strictEqual(S.clean("cs50kz:days", { [BAD]: 1 }), undefined);
  assert.deepStrictEqual(S.clean("cs50kz:days", {}), {});
  assert.strictEqual(S.clean("ag:cash", "x".repeat(300000)).length, 200000);
});

test("код иесі: ID, аты, кіру кілті", () => {
  assert.deepStrictEqual(S.account({ id: "KZ-AB12-CD34", n: " Нұрлан ", c: { s: "ABCD2345", k: "K7M2PQ" } }), { id: "KZ-AB12-CD34", n: "Нұрлан", s: "ABCD2345", k: "K7M2PQ" });
  assert.deepStrictEqual(S.account({ id: BAD, n: BAD, c: { s: BAD, k: BAD } }), { id: null, n: `img src=x onerror="(window.__x=window.__x||[]).push(1)"`, s: null, k: null });
  assert.deepStrictEqual(S.account({ id: ["KZ-AB12-CD34"], n: {}, c: { s: ["ABCD2345"] } }), { id: null, n: "", s: null, k: null });
  assert.deepStrictEqual(S.account(null), { id: null, n: "", s: null, k: null });
  assert.strictEqual(S.account({ c: { s: "ABCD2345" } }).s, null, "ID-сіз кілт қабылданбайды");
  assert.strictEqual(S.name("А\u202eб\u0000в\n<b>г</b> " + "я".repeat(80)).length, 60);
  assert.strictEqual(S.name("А\u202eб\n<b>г"), "А б b г");
});

test("мұғалім бетінің жолы: сандар ғана, белгісіз мән бос", () => {
  const ok = { v: 1, n: "Дана", i: "KZ-AB12-CD34", r: "110000000000", q: "5/6,3/6,,,,,,,,,,", t: 4, s: 2, a: 7, e: 80, d: "2025-12-29", w: ["x", "sql"] };
  assert.deepStrictEqual(S.row(ok), ok);
  assert.deepStrictEqual(S.row(R.poison(ok, BAD)), { v: 1, n: S.name(BAD), i: null, r: "000000000000", q: "", t: 0, s: 0, a: 0, e: null, d: "", w: [] });
  assert.deepStrictEqual(S.row({ n: "Дана", q: undefined, t: [[BAD]], s: "3", e: "70" }), { v: 1, n: "Дана", i: null, r: "000000000000", q: "", t: 0, s: 3, a: 0, e: 70, d: "", w: [] });
  assert.strictEqual(S.row(null), null);
  assert.strictEqual(S.row({ n: 5 }), null);
});

test("бұлттағы сынып деректері: тапсырма, хабарлама, сынып көрінісі", () => {
  assert.deepStrictEqual(S.cls.task({ lecture: "sql:week-2", due: "2026-01-10", note: "Оқы <3" }), { lecture: "sql:week-2", due: "2026-01-10", note: "Оқы <3" });
  assert.strictEqual(S.cls.task({ lecture: '"><img src=x>', due: null, note: "" }), null);
  assert.deepStrictEqual(S.cls.msg({ text: "Ертең бақылау", set: "2026-01-10T08:00:00.123456+00:00" }), { text: "Ертең бақылау", set: "2026-01-10T08:00:00.123456+00:00" });
  const p = { size: 20, rank: 3, my_read: 5, avg_read: 4.5, max_read: 11, active7: 9, task_done: null };
  assert.deepStrictEqual(S.cls.pulse(p), p);
  assert.strictEqual(S.cls.pulse({ ...p, rank: BAD }), null);
  assert.strictEqual(S.cls.code(BAD), null);
  assert.strictEqual(S.cls.task(null), null);
});

test("бағдарлама кодтары: marks оларды бөледі, белгі мен мәтін қалады, бастапқы жинақ өзгермейді", () => {
  const d = S.data(all()), before = JSON.stringify(d), m = S.marks(d);
  assert.strictEqual(JSON.stringify(d), before);
  Object.keys(d).forEach((k) => {
    if (/^(?:ag|pg|hp|flask):|^cs50kz:pj-lab:/.test(k)) { assert.ok(S.isProgram(k), k); assert.ok(!(k in m), k); }
    else if (k !== "cs50kz:academy") { assert.ok(!S.isProgram(k), k); assert.deepStrictEqual(m[k], d[k], k); }
  });
  assert.ok(/"code":/.test(JSON.stringify(d["cs50kz:academy"])) && !/"code":/.test(JSON.stringify(m["cs50kz:academy"])));
  assert.deepStrictEqual(Object.keys(m["cs50kz:academy"].lessons), Object.keys(d["cs50kz:academy"].lessons));
});

test("тест нәтижелерінің жолы: бөлшек емес не 100%-дан асқан бөлік бос, орны сақталады", () => {
  assert.strictEqual(S.quizzes("5/6,,3/3"), "5/6,,3/3");
  assert.strictEqual(S.quizzes("5/0,/,9/3,1/2/3,//,2/4"), ",,,,,2/4");
  assert.strictEqual(S.quizzes({}), "");
  assert.strictEqual(S.row({ n: "Дана", q: "1/0,5/6" }).q, ",5/6");
});

test("сілтеме: сайттың өз беті ғана", () => {
  ["lectures/week-1.html", "../python/lectures/week-0.html#quiz", "/CS50MUSS/academy/index.html?a=1&b=2", "index.html", "cs/m01/l01.html", "lectures/"].forEach((u) => assert.strictEqual(S.page(u), u));
  ["javascript:alert(1)", " javascript:alert(1)", "java\nscript:alert(1)", "//evil.kz/x.html", "/\\evil.kz", "https://evil.kz/x.html", "data:text/html,x", "a/../../x.html", "x.html\" onclick=\"", "", null, 5, {}].forEach((u) => assert.strictEqual(S.page(u), undefined, String(u)));
  const T = (url) => S.tutor({ v: 1, skills: { "cs.a": { title: "А", url, tries: ["1", "0", "h"], n: 3, ok: 2, last: R.T } } }).skills["cs.a"].url;
  assert.strictEqual(T("https://mustafa7677.github.io/CS50MUSS/lectures/week-3.html"), "../lectures/week-3.html");
  assert.strictEqual(T("javascript:alert(document.domain)//https://mustafa7677.github.io/CS50MUSS/x.html"), undefined);
  assert.strictEqual(T("https://mustafa7677.github.io.evil.kz/CS50MUSS/x.html"), undefined);
});

test("репетитор көшірмесі: бай көшірме түгел өтеді, уланғаны өтпейді", () => {
  const t = {
    v: 1, skills: { "sat.math.quadratic": { title: "Квадрат функция", url: "sat/quadratic.html", tries: ["1", "0", "h", "1"], n: 4, ok: 3, last: R.T } },
    mistakes: [{ skill: "cs.binary", item: "x² < 3 & vertex(3,-2)", error: "sign-h,k", note: "Таңбаны шатастырдың: -(-2) > 0", t: R.T, title: "Екілік", url: "../lectures/week-0.html" }],
    review: { "cs.binary|x² < 3 & vertex(3,-2)": { box: 2, seen: true, skill: "cs.binary", item: "x² < 3 & vertex(3,-2)", due: R.T } },
    log: [{ skill: "cs.binary", ok: false, hints: 1, t: R.T }],
  };
  assert.deepStrictEqual(S.tutor(t), t);
  assert.deepStrictEqual(S.tutor(R.poison({ ...t, v: 1 }, BAD)), undefined);
  const p = R.poison(t, BAD); p.v = 1;
  assert.deepStrictEqual(S.tutor(p), { v: 1, skills: {}, mistakes: [], review: {}, log: [] });
  assert.deepStrictEqual(S.tutor({ v: 1, skills: {} }), { v: 1, skills: {}, mistakes: [], review: {}, log: [] });
  [null, 5, [], { v: 2, skills: {} }, { v: 1 }, { v: 1, skills: [] }].forEach((x) => assert.strictEqual(S.tutor(x), undefined));
});

test("CSV ұяшығы: формула мәтінге айналады, тырнақша екі еселенеді", () => {
  assert.strictEqual(S.cell('=HYPERLINK("http://evil.kz";"А")'), `"'=HYPERLINK(""http://evil.kz"";""А"")"`);
  ["=1+1", "+7", "-1+2", "@SUM(A1)"].forEach((v) => assert.strictEqual(S.cell(v), "'" + v));
  assert.strictEqual(S.cell("\t=1"), `"'\t=1"`);
  assert.strictEqual(S.cell("\r=1"), `"'\r=1"`);
  assert.strictEqual(S.cell('Айгүл "Гүл"'), '"Айгүл ""Гүл"""');
  assert.strictEqual(S.cell("а;=1"), '"а;=1"');
  assert.strictEqual(S.cell("а,=1"), '"а,=1"');
  assert.strictEqual(S.cell(-5), "-5");
  assert.strictEqual(S.cell(null), "");
  assert.strictEqual(S.cell("Дана"), "Дана");
});

test("сызба толық: беттер сақтайтын әр cs50kz: кілті не сызбада, не жергілікті тізімде", () => {
  // Тек осы құрылғыда қалатын кілттер мен оқиғалардың аттары (кодқа да, бұлтқа да кірмейді)
  const LOCAL = new Set(["cs50kz:prefs", "cs50kz:exam-run", "cs50kz:class", "cs50kz:profile", "cs50kz:theme", "cs50kz:cloud", "cs50kz:tclasses",
    "cs50kz:cloud-login", "cs50kz:day", "cs50kz:synced", "cs50kz:pulse", "cs50kz:lectures", "cs50kz:math:stage"]);
  const dir = path.join(__dirname, "../../assets/js"), miss = [];
  fs.readdirSync(dir).filter((f) => f.endsWith(".js") && f !== "ao-shape.js").forEach((f) => {
    const src = fs.readFileSync(path.join(dir, f), "utf8");
    for (const m of src.matchAll(/(["'`])(cs50kz:[a-z0-9][a-z0-9:-]*)(["'`$]?)/g)) {
      const k = m[2], open = m[3] !== m[1] || k.endsWith(":");   // «cs50kz:last:» + курс: жалғасы бар кілт
      if (LOCAL.has(k.replace(/:$/, ""))) continue;
      if (!(open ? S.known(k + "x") || S.known(k + (k.endsWith(":") ? "a" : ":a")) || S.known(k) : S.known(k))) miss.push(f + ": " + k);
    }
  });
  assert.deepStrictEqual([...new Set(miss)], []);
});

test("CSV жасайтын әр файл сол ережемен жазады: = + - @ таб, CR алдына апостроф", () => {
  const dir = path.join(__dirname, "../..", "assets/js");
  const makers = fs.readdirSync(dir).filter((f) => f.endsWith(".js") && /text\/csv|download = .*\.csv/.test(fs.readFileSync(path.join(dir, f), "utf8")));
  assert.ok(makers.includes("main.js") && makers.includes("cloud.js") && makers.length >= 4, makers.join());
  makers.forEach((f) => {
    const s = fs.readFileSync(path.join(dir, f), "utf8");
    assert.ok(/(?:SHAPE|AO17Shape)\.cell\b/.test(s) || s.includes("/^[=+\\-@\\t\\r]/"), `${f}: CSV ұяшығы тексерусіз (AO17Shape.cell керек)`);
  });
});
