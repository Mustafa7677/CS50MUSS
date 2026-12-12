// © 2026 AO17 командасы. All Rights Reserved.
// «Дағдылар паспорты» (assets/js/ao-passport.js): деңгей тек тексерілген дәлелден, «оқыдым» белгісі ұпай бермейді,
// емтихансыз ең жоғары деңгей жоқ, дерек аз болса ескерту, бөлісу сілтемесінде тек деңгей мен сан, қауіпті сілтеме өтпейді.
// node --test tests/academy/passport.test.js
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "../..");
const P = require(path.join(ROOT, "assets/js/ao-passport.js"));
const A = require(path.join(ROOT, "assets/js/ao-acad.js"));
globalThis.AO_CATALOG = JSON.parse(fs.readFileSync(path.join(ROOT, "assets/js/ao-catalog.js"), "utf8").match(/window\.AO_CATALOG = (.*);\s*$/s)[1]);

const store = (o) => (k) => (k in o ? (typeof o[k] === "string" ? o[k] : JSON.stringify(o[k])) : null);
const run = (o, extra = {}) => P.build(Object.assign({ get: store(o), keys: Object.keys(o), tutor: [], digest: A.fromLocal({ getItem: store(o) }),
  academies: A.academies(), lessonState: A.lessonState, href: A.href, cs: {} }, extra));
const sk = (res, id) => res.skills.find((s) => s.id === id);

test("бос браузер: бәрі «Дерек жоқ», бос деп белгіленеді", () => {
  const r = run({});
  assert.strictEqual(r.skills.length, 7);
  assert.ok(r.empty && r.thin);
  r.skills.forEach((s) => { assert.strictEqual(s.level.n, 0); assert.strictEqual(s.points, 0); });
});

test("«оқылды» белгісі мен чек-тізім ұпай бермейді, тек көрсетіледі", () => {
  const o = { "cs50kz:progress": { read: { "week-0": 1, "week-1": 1, "python:week-2": 1 }, quiz: {} },
    "check:/CS50MUSS/lectures/week-1.html:0": [true, true] };
  const r = run(o);
  assert.strictEqual(sk(r, "prog").points, 0);
  assert.strictEqual(sk(r, "prog").level.n, 0);
  assert.ok(sk(r, "prog").self.some((t) => /CS50x: 2 лекция/.test(t)));
  assert.ok(sk(r, "prog").self.some((t) => /чек-тізім/.test(t)));
  assert.ok(!r.empty && r.thin);
});

test("лекция тесті: 70%-дан бастап дәлел, төмені - тек әрекет", () => {
  const r = run({ "cs50kz:progress": { quiz: { "week-1": { best: 7, total: 10 }, "week-2": { best: 6, total: 10 }, "math:week-3": { best: 5, total: 5 }, "zzz:week-1": { best: 5, total: 5 } } } });
  assert.strictEqual(sk(r, "prog").points, 2);
  assert.strictEqual(sk(r, "prog").practice, 1);
  assert.strictEqual(sk(r, "math").points, 2);
  assert.strictEqual(sk(r, "prog").items[0].url, "lectures/week-1.html");
  assert.strictEqual(sk(r, "math").items[0].url, "math/lectures/week-3.html");
});

test("деңгей шектері және емтихансыз «Терең» жоқ", () => {
  assert.strictEqual(P.levelOf(0, false).n, 0);
  assert.strictEqual(P.levelOf(1, false).n, 1);
  assert.strictEqual(P.levelOf(10, false).n, 2);
  assert.strictEqual(P.levelOf(30, false).n, 3);
  const c = P.levelOf(200, false);
  assert.strictEqual(c.n, 3); assert.ok(c.capped);
  assert.strictEqual(P.levelOf(70, true).n, 4);
});

test("CS Universe, AO17 CS сынағы, курс емтиханы - алгоритм мен бағдарламалау дәлелі", () => {
  const lessons = {}; for (let i = 1; i <= 20; i++) lessons["L" + i] = { mastered: 1700000000000 + i, seen: 1 };
  lessons.L21 = { seen: 2 };
  const r = run({ "cs50kz:academy": { lessons }, "ao17cs:exam": { p1: { best: 75, runs: 1 }, p2: { best: 40, runs: 1 } }, "cs50kz:exam:cpp": { best: 90 }, "cs50kz:exam": { best: 50 } },
    { cs: { L1: ["Екілік жүйе", "m01/l01.html"] } });
  const a = sk(r, "algo");
  assert.strictEqual(a.points, 20 * 3 + 8);
  assert.ok(a.exam);
  assert.strictEqual(a.level.n, 3);   // 68 ұпай
  assert.ok(a.items.some((it) => it.url === "academy/m01/l01.html"));
  assert.ok(a.self.some((t) => /1 сабақ ашылған/.test(t)));
  const p = sk(r, "prog");
  assert.strictEqual(p.points, 8);
  assert.ok(p.exam);
  assert.strictEqual(p.practice, 1);   // CS50x емтиханы 50%
});

test("тренажер: IELTS мен SAT Reading - ағылшын, SAT Math - математика, зертхана - алгоритм; сілтеме тексеріледі", () => {
  const tutor = [
    { id: "ielts.reading.tfng", level: "меңгерілді", n: 6, acc: 0.9, title: "T/F/NG", url: "ielts/reading.html" },
    { id: "sat.rw.transitions", level: "үйренуде", n: 4, acc: 0.75, title: "Transitions", url: "javascript:alert(1)" },
    { id: "sat.math.linear", level: "меңгерілді", n: 5, acc: 1, title: "Linear" },
    { id: "cs.dijkstra", level: "үйренуде", n: 2, acc: 1, title: "Dijkstra" },
  ];
  const r = run({}, { tutor });
  assert.strictEqual(sk(r, "en").points, 3 + 1);
  assert.strictEqual(sk(r, "math").points, 3);
  assert.strictEqual(sk(r, "algo").points, 0);
  assert.strictEqual(sk(r, "algo").practice, 1);
  const en = sk(r, "en").items;
  assert.strictEqual(en.find((i) => i.label === "T/F/NG").url, "academy/ielts/reading.html");
  assert.strictEqual(en.find((i) => i.label === "Transitions").url, "");
  assert.strictEqual(P.safeUrl("https://evil.example/x"), "");
  assert.strictEqual(P.safeUrl("../../x.html"), "");
  assert.strictEqual(P.safeUrl("exam.html?course=cpp"), "exam.html?course=cpp");
});

test("академиялар: аяқталған сабақ дағдысына ұпай береді (дағды академиясы - кәсіби, 3D AI - AI)", () => {
  const ai = A.academies().find((a) => a.id === "ai"), L = ai.lessons[0];
  const o = { "ao17:career": { lessons: { c01: { quiz: true, t: 1700000000000 }, c02: { ck: [1] } } }, "ao17:lab3d": { [L.id]: Array.from({ length: L.q }, (_, i) => "q" + i) } };
  const r = run(o);
  assert.strictEqual(sk(r, "pro").points, 2);
  assert.strictEqual(sk(r, "pro").practice, 1);
  assert.strictEqual(sk(r, "ai").points, 2);
  assert.ok(sk(r, "ai").items[0].url.startsWith("academy/3d/"));
});

test("жаттығулар: тек кемінде 2 бөлікті, толық дұрыс жазба дәлел", () => {
  const r = run({ "cs50kz:math:ex": { a: { best: 3, total: 3, ok: true, t: 5 }, b: { best: 1, total: 1, ok: true }, c: { best: 1, total: 4, ok: false } },
    "cs50kz:en:ex": { x: { best: 2, total: 2, ok: true } } });
  assert.strictEqual(sk(r, "math").points, 1);
  assert.strictEqual(sk(r, "math").verified, 1);
  assert.ok(sk(r, "math").self.some((t) => /1 бір қадамдық/.test(t)));
  assert.strictEqual(sk(r, "en").points, 1);
});

test("бөлісу сілтемесі: тек ат, күн, деңгей мен сан; бүлінген код қабылданбайды", () => {
  const r = run({ "cs50kz:exam:cpp": { best: 90 } });
  const code = P.encodeShare(r, "Айгерім Б.", "2026-12-11");
  const d = P.decodeShare(code);
  assert.strictEqual(d.name, "Айгерім Б.");
  assert.strictEqual(d.date, "2026-12-11");
  assert.strictEqual(d.skills.length, 7);
  assert.strictEqual(d.skills.find((s) => s.id === "prog").points, 8);
  assert.ok(d.skills.find((s) => s.id === "prog").exam);
  assert.ok(!JSON.stringify(d).includes("cs50kz"));
  assert.strictEqual(P.decodeShare("v1.@@@"), null);
  assert.strictEqual(P.decodeShare("nope"), null);
  const bad = "v1." + Buffer.from(JSON.stringify({ s: [["prog", 9, 1, 1, 0], ["hack", 1, 1, 1, 0]] })).toString("base64url");
  assert.strictEqual(P.decodeShare(bad), null);
});

test("каталогтағы әр академия дағдыға байланған", () => {
  const ids = P.SKILLS.map((s) => s[0]);
  A.academies().forEach((a) => assert.ok(ids.includes(P.ACADEMY[a.id]), `${a.id}: ACADEMY картасында жоқ`));
});
