// © 2026 AO17 командасы. All Rights Reserved.
// Жабық платформаның академия жиынтығы (assets/js/ao-acad.js) және каталогы (assets/js/ao-catalog.js).
// Тексеріледі: жиынтыққа тек id мен сан кіреді (құралдың мәтіні жоқ), жарамсыз дерек сүзіледі, екі құрылғының жиынтығы
// жоғалмай біріктіріледі, сабақтың күйі (3D, дағды, Code Exam) дұрыс есептеледі, каталог пен беттер сәйкес.
// node --test tests/academy/acad.test.js
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "../..");
const X = require(path.join(ROOT, "assets/js/ao-acad.js"));

// Каталог - браузерге арналған файл: «window.AO_CATALOG = {...};» жолындағы JSON
const CAT = JSON.parse(fs.readFileSync(path.join(ROOT, "assets/js/ao-catalog.js"), "utf8").match(/window\.AO_CATALOG = (.*);\s*$/s)[1]);
globalThis.AO_CATALOG = CAT;   // find(), lessonState() каталогты globalThis-тен алады (Node-та G = globalThis)
const storage = (o) => (k) => (k in o ? (typeof o[k] === "string" ? o[k] : JSON.stringify(o[k])) : null);
const ac = (id) => CAT.academies.find((a) => a.id === id);

test("каталог: 17 академия, топтар, беттер бар, id-лер дерекқордың шектеуіне сай", () => {
  assert.strictEqual(CAT.v, 1);
  assert.strictEqual(CAT.academies.length, 17);
  assert.deepStrictEqual(CAT.groups.map((g) => g[0]), ["tech", "skill", "pro", "intl"]);
  assert.deepStrictEqual(CAT.academies.filter((a) => a.type === "skill").map((a) => a.id), X.SKILL);
  const total = CAT.academies.reduce((n, a) => n + a.lessons.length, 0);
  assert.strictEqual(total, 257);
  for (const a of CAT.academies) {
    for (const L of a.lessons) {
      const t = `${a.id}/${L.id}`;
      assert.match(t, X.TARGET, t);
      assert.match(t, /^[a-z0-9-]{1,32}\/[a-z0-9-]{1,48}$/, t);   // supabase/platform.sql: ao_assignments_target_check
      assert.ok(fs.existsSync(path.join(ROOT, X.href(a, L))), X.href(a, L));
      if (a.type === "lab") assert.ok(L.q > 0, t);
    }
  }
  assert.strictEqual(X.href(ac("security"), ac("security").lessons[0]), "academy/3d/sec/sec-1-caesar.html");
  assert.strictEqual(X.href(ac("career"), ac("career").lessons[2]), "academy/career/c03.html");
  assert.strictEqual(X.href(ac("codeexam"), ac("codeexam").lessons[9]), "academy/codeexam/c10.html");
});

test("digest: тек сабақ id-лері мен сандар; құралдың мәтіні, жарамсыз кілттер мен жауаптар кірмейді", () => {
  const d = X.digest(storage({
    "ao17:lab3d": { "sec-1-caesar": ["a:q1", "a:q2", "a:q2", "a:predict", "b:contrast"], "BAD KEY": ["q1"], "web-1-internet": "x", "db-1-select": [] },
    "ao17:lab3d-at": { "sec-1-caesar": 1765000000000 },
    "ao17:career": { lessons: { c01: { quiz: true, ck: [1, 2], at: "2026-12-01" }, c02: { ck: [0] }, c03: { quiz: false }, x99: { quiz: true }, "../c04": { quiz: true } },
      cv: { name: "Ару Сапарова", phone: "+7 700 000 00 00" }, star: [{ s: "құпия мәтін" }] },
    "ao17:business": "бұзылған JSON {",
    "ao17:design": { lessons: { d01: { quiz: true, at: "2026-11-30", t: 1764500000000 } } },
    "ao17:codeexam": { lessons: { c01: { rule: 1, trace: 1, fade: { r2: 1, r3: 1, blanks: { cpp: ["x = 1"] } }, exam: { best: 4, max: 5, last: 3, lang: "cpp" }, recall: 1, done_at: 1765100000000 },
      c02: { rule: 1, trace: "seen" }, c03: {} }, cards: { "c01-1": { due: "2026-12-12" } }, lang: "java" },
    "ao17:unknown": { lessons: { u01: { quiz: true } } },
  }));
  assert.deepStrictEqual(d, {
    v: 1,
    l: { "sec-1-caesar": [2, 1765000000000] },
    k: { career: { c01: [1, Date.parse("2026-12-01")], c02: [0, 0], x99: [1, 0] }, design: { d01: [1, 1764500000000] } },   // x99: пішіні дұрыс, каталогта жоқ - журнал көрсетпейді
    c: { c01: [1, 1, 1, 4, 5, 1, 1765100000000], c02: [1, 0, 0, 0, 0, 0, 0] },
  });
  const text = JSON.stringify(d);
  for (const secret of ["Ару", "700", "құпия", "x = 1", "cpp", "java", "due"]) assert.ok(!text.includes(secret), secret);
});

test("digest: бос не қолжетімсіз localStorage - бос жиынтық, қате лақтырмайды", () => {
  assert.deepStrictEqual(X.digest(() => null), { v: 1, l: {}, k: {}, c: {} });
  assert.deepStrictEqual(X.digest(() => { throw new Error("SecurityError"); }), { v: 1, l: {}, k: {}, c: {} });
  assert.deepStrictEqual(X.fromLocal(null), { v: 1, l: {}, k: {}, c: {} });
});

test("merge: екі құрылғының прогресі жоғалмайды; сан - үлкені, аяқталған уақыт - ертерегі; жарамсыз жолдар сүзіледі", () => {
  const a = { v: 1, l: { "sec-1-caesar": [6, 2000], "net-1-x": [1, 0] }, k: { career: { c01: [1, 5000] } }, c: { c01: [1, 0, 0, 3, 5, 0, 0] } };
  const b = { v: 1, l: { "sec-1-caesar": [4, 1000], "ai-1-data": [8, 3000], "Bad": [1, 0] }, k: { career: { c01: [1, 0], c02: [0, 0] }, hack: { x01: [1, 0] } },
    c: { c01: [0, 1, 1, 4, 5, 1, 7000], c02: ["1", null] } };
  assert.deepStrictEqual(X.merge(a, b), {
    v: 1,
    l: { "sec-1-caesar": [6, 1000], "net-1-x": [1, 0], "ai-1-data": [8, 3000] },
    k: { career: { c01: [1, 5000], c02: [0, 0] } },
    c: { c01: [1, 1, 1, 4, 5, 1, 7000], c02: [0, 0] },
  });
  assert.deepStrictEqual(X.merge(a, null), X.merge(a, {}));
  assert.deepStrictEqual(X.merge(null, "x"), { v: 1, l: {}, k: {}, c: {} });
  assert.deepStrictEqual(X.merge(X.merge(a, b), b), X.merge(a, b));   // қайталап біріктіру нәтижені өзгертпейді
});

test("fromLocal: құрылғыдағы прогресс бұлттан тартылған жиынтықпен (басқа құрылғы) біріктіріледі", () => {
  const ls = { getItem: storage({ "ao17:lab3d": { "ai-1-data": ["q1"] }, [X.CACHE]: { v: 1, l: { "ai-1-data": [8, 9000], "web-1-internet": [2, 0] }, k: {}, c: {} } }) };
  assert.deepStrictEqual(X.fromLocal(ls).l, { "ai-1-data": [8, 9000], "web-1-internet": [2, 0] });
});

test("lessonState: 3D сабақ барлық тест шешілгенде, дағды сабағы тест тапсырылғанда, Code Exam барлық бекет біткенде", () => {
  const sec = ac("security"), L1 = sec.lessons[0], L3 = sec.lessons[3];   // sec-1-caesar, sec-4-hash: 6 сұрақтан
  const dg = { v: 1, l: { [L1.id]: [L1.q, 1765000000000], [L3.id]: [2, 0] }, k: { career: { c01: [1, 1764000000000], c02: [0, 0] } },
    c: { c01: [1, 1, 1, 3, 5, 1, 1765100000000], c02: [1, 1, 1, 2, 5, 1, 0], c10: [1, 0, 0, 5, 5, 1, 1765200000000] } };
  assert.deepStrictEqual(X.lessonState(sec, L1, dg), { state: "done", score: 100, at: 1765000000000, part: `${L1.q} / ${L1.q}` });
  const s2 = X.lessonState(sec, L3, dg);
  assert.strictEqual(s2.state, "started");
  assert.strictEqual(s2.part, `2 / ${L3.q}`);
  assert.strictEqual(s2.at, null);
  assert.deepStrictEqual(X.lessonState(sec, sec.lessons[2], dg), { state: "none", score: null, at: null, part: "" });
  const car = ac("career");
  assert.deepStrictEqual(X.lessonState(car, car.lessons[0], dg), { state: "done", score: null, at: 1764000000000, part: "" });
  assert.strictEqual(X.lessonState(car, car.lessons[1], dg).state, "started");
  assert.strictEqual(X.lessonState(car, car.lessons[2], dg).state, "none");
  const ce = ac("codeexam");
  assert.deepStrictEqual(X.lessonState(ce, ce.lessons[0], dg), { state: "done", score: 60, at: 1765100000000, part: "5 / 5" });   // 3/5 = 60% = өту шегі
  assert.deepStrictEqual(X.lessonState(ce, ce.lessons[1], dg), { state: "started", score: 40, at: null, part: "4 / 5" });   // 2/5 < 60%
  assert.ok(ce.lessons[9].x, "c10 - модуль емтиханы");
  assert.deepStrictEqual(X.lessonState(ce, ce.lessons[9], dg), { state: "done", score: 100, at: 1765200000000, part: "3 / 3" });   // емтихан сабағында 3 бекет
  const st = X.academyStats(sec, dg);
  assert.deepStrictEqual(st, { done: 1, started: 1, total: 30, score: Math.round((100 + Math.round((100 * 2) / L3.q)) / 2), last: 1765000000000 });
  assert.deepStrictEqual(X.academyStats(car, {}), { done: 0, started: 0, total: 12, score: null, last: null });
});

test("find: тек каталогтағы сабақ; жарамсыз нысана - null", () => {
  assert.strictEqual(X.find("career/c03").L.id, "c03");
  assert.strictEqual(X.find("security/sec-1-caesar").a.id, "security");
  for (const t of ["career/c99", "career", "../x", "Career/c01", "career/c01/x", "examlab/x01", null, 5]) assert.strictEqual(X.find(t), null, String(t));
});
