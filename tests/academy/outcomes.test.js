// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды.
// AO17 «Ашық нәтиже тақтасы» (assets/js/ao-outcomes.js): себет, жиынтық, 20-дан аз нәтиже көрсетілмейді, бөтен кілттер алынбайды;
// main.js пен exam.js тек бірінші талпынысты жібереді, supabase/schema.sql жаңа түрлерді қабылдайды.
// node --test tests/academy/outcomes.test.js
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "../..");
require(path.join(ROOT, "assets/js/ao-outcomes.js"));
const O = globalThis.AO17Outcomes;

test("себет: шекаралар 40, 55, 70, 85", () => {
  assert.deepStrictEqual([0, 39.9, 40, 54, 55, 69, 70, 84.9, 85, 100, 140, -3].map(O.bucket), [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 4, 0]);
  assert.strictEqual(O.key("python", 72), "python/3");
  assert.strictEqual(O.key("hack", 10), "x/0");
});

test("жиынтық: орташа, 70%+ үлесі, бөтен кілт пен түр алынбайды", () => {
  const rows = [
    { day: "2026-12-20", kind: "quiz1", key: "python/4", n: 10 }, { day: "2026-12-21", kind: "quiz1", key: "python/2", n: 10 },
    { day: "2026-12-21", kind: "exam1", key: "python/3", n: 5 }, { day: "2026-12-21", kind: "visit", key: "python/4", n: 99 },
    { day: "2026-12-21", kind: "quiz1", key: "evil/4", n: 99 }, { day: "2026-12-21", kind: "quiz1", key: "python/9", n: 99 },
  ];
  const a = O.aggregate(rows);
  assert.deepStrictEqual(Object.keys(a), ["python"]);
  assert.deepStrictEqual(a.python.quiz, { n: 20, mean: 77, pass: 50, b: [0, 0, 10, 0, 10] });
  assert.strictEqual(a.python.exam.n, 5);
});

test("тақта: 20-дан аз нәтиже көрсетілмейді, атау экрандалады", () => {
  assert.match(O.html({}), /кемінде 20 нәтиже/);
  const a = O.aggregate([{ kind: "quiz1", key: "x/4", n: 25 }, { kind: "exam1", key: "x/1", n: 3 }]);
  const h = O.html(a, (s) => s.replace(/:/g, "&#58;"));
  assert.match(h, /CS50x&#58; информатика/);
  assert.match(h, /<td>92%<\/td><td>100%<\/td><td>25<\/td>/);
  assert.match(h, /3 нәтиже: аз/);
});

test("санақ тек бірінші талпыныста; дерекқор жаңа түрлерді қабылдайды", () => {
  const main = fs.readFileSync(path.join(ROOT, "assets/js/main.js"), "utf8"), exam = fs.readFileSync(path.join(ROOT, "assets/js/exam.js"), "utf8");
  assert.match(main, /if \(!prev && questions\.length\) outcome\("quiz1"/);
  assert.match(exam, /if \(!res\.tries\.length && K\.outcome\) K\.outcome\("exam1"/);
  const sql = fs.readFileSync(path.join(ROOT, "supabase/schema.sql"), "utf8");
  assert.strictEqual((sql.match(/'waitlist', 'quiz1', 'exam1'\)/g) || []).length, 2);
  assert.ok(/^[a-z0-9/._-]*$/.test(O.key("math", 50)));   // cs50kz_track кілттің шектеуі
});
