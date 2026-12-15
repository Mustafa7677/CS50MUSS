// © 2026 AO17 командасы. All Rights Reserved.
// Оқушы кабинетінің есептері (assets/js/ao-student.js): «Жалғастыру», тапсырмалардың реті мен сандары, күнтізбе,
// хабарламалар, AO17 CS сынақтарының нәтижесі. node --test tests/academy/student.test.js
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "../..");
const CAT = JSON.parse(fs.readFileSync(path.join(ROOT, "assets/js/ao-catalog.js"), "utf8").match(/window\.AO_CATALOG = (.*);\s*$/s)[1]);
globalThis.AO_CATALOG = CAT;
const X = require(path.join(ROOT, "assets/js/ao-acad.js"));
const S = require(path.join(ROOT, "assets/js/ao-student.js"));
const DAY = 86400000;
const now = new Date(2026, 11, 15, 10, 0).getTime();   // 15 желтоқсан 2026, 10:00 (жергілікті)

test("resume: ештеңе басталмаса - null", () => {
  assert.strictEqual(S.resume(X, { v: 1, l: {}, k: {}, c: {} }), null);
  assert.strictEqual(S.resume(null, {}), null);
});

test("resume: басталған сабағы бар академия аяқталғанынан бұрын, сол басталған сабақ ұсынылады", () => {
  const dg = { v: 1, l: {}, k: { career: { c01: [1, now - DAY], c02: [1, now - 2 * DAY] }, finance: { f02: [0, 0] } }, c: {} };
  const r = S.resume(X, dg);
  assert.strictEqual(r.a.id, "finance");
  assert.strictEqual(r.L.id, "f02");
  assert.strictEqual(r.kind, "started");
});

test("resume: тек аяқталғандар болса - соңғы оқылған академияның келесі сабағы", () => {
  const dg = { v: 1, l: {}, k: { career: { c01: [1, now - 5 * DAY] }, design: { d01: [1, now - DAY], d02: [1, now - DAY + 1] } }, c: {} };
  const r = S.resume(X, dg);
  assert.strictEqual(r.a.id, "design");
  assert.strictEqual(r.L.id, "d03");
  assert.strictEqual(r.kind, "next");
  assert.strictEqual(r.done, 2);
  assert.strictEqual(r.total, CAT.academies.find((a) => a.id === "design").lessons.length);
});

test("resume: академияның бәрі аяқталса, ол ұсынылмайды", () => {
  const a = CAT.academies.find((x) => x.id === "career");
  const all = Object.fromEntries(a.lessons.map((L) => [L.id, [1, now - DAY]]));
  assert.strictEqual(S.resume(X, { v: 1, l: {}, k: { career: all }, c: {} }), null);
});

const asg = (id, state, due, created) => ({ a: { id, due_at: due == null ? null : new Date(due).toISOString(), created_at: new Date(created || now - 9 * DAY).toISOString() }, state });
function run(list) {
  const st = Object.fromEntries(list.map((x) => [x.a.id, x.state]));
  return S.agenda(list.map((x) => x.a), (a) => ({ state: st[a.id] }), now);
}

test("agenda: ашық тапсырмалар - мерзімі өткені, жақыны, мерзімсізі; сандары дұрыс", () => {
  const ag = run([asg(1, "done", now - DAY), asg(2, "pending", null), asg(3, "pending", now + 5 * DAY), asg(4, "overdue", now - DAY),
    asg(5, "pending", now + DAY), asg(6, "late", now - 3 * DAY), asg(7, "overdue", now - 4 * DAY)]);
  assert.deepStrictEqual(ag.open.map((x) => x.a.id), [7, 4, 5, 3, 2]);
  assert.strictEqual(ag.next.a.id, 7);
  assert.deepStrictEqual([ag.total, ag.done, ag.overdue, ag.soon], [7, 2, 2, 1]);
  assert.strictEqual(S.agenda(null, () => ({}), now).next, null);
});

test("calendar: 14 күн бүгіннен, апта күні қазақша, мерзімдер өз күнінде", () => {
  const ag = run([asg(1, "pending", now + 2 * DAY), asg(2, "pending", now + 2 * DAY + 3600e3), asg(3, "pending", now + 40 * DAY), asg(4, "overdue", now - DAY)]);
  const cal = S.calendar(ag.open, now, 14);
  assert.strictEqual(cal.length, 14);
  assert.strictEqual(cal[0].key, "2026-12-15");
  assert.strictEqual(cal[0].wd, "Сс");   // 15.12.2026 - сейсенбі
  assert.ok(cal[0].today);
  assert.strictEqual(cal[2].items.length, 2);
  assert.strictEqual(cal.reduce((n, c) => n + c.items.length, 0), 2);   // 40 күннен кейінгі мен өткені кірмейді
  assert.strictEqual(cal[13].key, "2026-12-28");
  assert.strictEqual(S.calendar([], new Date(2026, 1, 27, 23, 30).getTime(), 3).map((c) => c.key).join(), "2026-02-27,2026-02-28,2026-03-01");
});

test("notices: мерзімі өтті, 48 сағатта бітеді, соңғы кіруден кейінгі жаңа тапсырма; бірінші кіргенде «жаңа» жоқ", () => {
  const list = [asg(1, "overdue", now - DAY), asg(2, "pending", now + DAY), asg(3, "pending", now + 9 * DAY, now - 3600e3),
    asg(4, "done", now + DAY, now - 3600e3), asg(5, "pending", null, now - 9 * DAY)];
  const ag = run(list);
  assert.deepStrictEqual(S.notices(ag, now - DAY, now).map((n) => [n.kind, n.x.a.id]), [["overdue", 1], ["soon", 2], ["new", 3]]);
  assert.deepStrictEqual(S.notices(ag, 0, now).map((n) => n.kind), ["overdue", "soon"]);
});

test("exams: режимдер ретімен, жарамсыз жазба сүзіледі, финал ≥ 70 - сертификат", () => {
  const r = S.exams({ final: { best: 82 }, w2: { best: 40.4 }, w1: { best: 100 }, zz: { best: 99 }, p1: { best: "x" }, p2: {} });
  assert.deepStrictEqual(r.rows, [{ mode: "w1", best: 100, pass: true }, { mode: "w2", best: 40, pass: false }, { mode: "final", best: 82, pass: true }]);
  assert.strictEqual(r.certificate, true);
  assert.strictEqual(S.exams({ final: { best: 69 } }).certificate, false);
  assert.deepStrictEqual(S.exams(null), { rows: [], certificate: false });
});
