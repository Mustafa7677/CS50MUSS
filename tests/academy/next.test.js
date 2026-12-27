// © 2026 AO17 командасы. All Rights Reserved.
// Бір кабинет: «Келесі қадам» (assets/js/ao-next.js) - басымдық реті және осы құрылғыдағы деректі оқу.
// node --test tests/academy/next.test.js
const test = require("node:test");
const assert = require("node:assert");
const path = require("path");
const N = require(path.join(__dirname, "../..", "assets/js/ao-next.js"));

const NOW = Date.UTC(2026, 11, 26, 9, 0, 0), DAY = 86400000;
const ids = (s) => N.plan(Object.assign({ now: NOW }, s)).map((x) => x.id);

test("жаңа оқушы: бастау және бірінші лекция", () => {
  assert.deepStrictEqual(ids({}), ["start", "lecture"]);
});

test("басымдық: мерзімі жақын тапсырма > қайталау > жалғастыру > мақсат > қателер, ең көбі 3", () => {
  const s = {
    assignments: [{ title: "Тест 2", due: NOW + DAY, href: "student.html" }, { title: "Алыс", due: NOW + 9 * DAY }],
    reviews: { n: 2, title: "Шаршы теңдеу" }, courses: [{ name: "CS50x", label: "3-апта", href: "lectures/week-3.html", pct: 25 }],
    active: true, today: 1, goal: 3, streak: 4, mistakes: 5,
  };
  assert.deepStrictEqual(ids(s), ["assign", "review", "continue"]);
  assert.deepStrictEqual(ids(Object.assign({}, s, { assignments: [] })), ["review", "continue", "goal"]);
  const p = N.plan(Object.assign({ now: NOW }, s, { assignments: [], reviews: {} }));
  assert.deepStrictEqual(p.map((x) => x.id), ["continue", "goal", "mistakes"]);
  assert.match(p[1].why, /5 күндік серия/);
});

test("тапсырма: 2 күннен алыс болса шықпайды, мерзімі өтсе «Қазір орындау», орындалғаны есепке алынбайды", () => {
  assert.ok(!ids({ assignments: [{ title: "A", due: NOW + 3 * DAY }], active: true }).includes("assign"));
  const late = N.plan({ now: NOW, assignments: [{ title: "A", due: NOW - DAY }, { title: "B", due: NOW + 3600e3 }] })[0];
  assert.strictEqual(late.cta, "Қазір орындау");
  assert.match(late.why, /Тағы 1 тапсырма/);
  assert.ok(!ids({ assignments: [{ title: "A", due: NOW, done: true }] }).includes("assign"));
});

test("бүгінгі мақсат орындалса, ол ұсынылмайды", () => {
  assert.ok(!ids({ active: true, today: 3, goal: 3, streak: 2 }).includes("goal"));
});

test("collect: қайталау кезегі, апталық қателер, серия, басталған курс", () => {
  const key = (d) => new Date(d).toISOString().slice(0, 10);
  const store = {
    "cs50kz:goal": "1",
    "cs50kz:days": JSON.stringify({ [key(NOW - DAY)]: 2, [key(NOW - 2 * DAY)]: 1 }),
    "ao17:tutor:v1": JSON.stringify({
      v: 1, skills: { "sat.q": { title: "Шаршы теңдеу", url: "sat/l1.html" } },
      review: { "sat.q|1": { skill: "sat.q", due: NOW - 10 }, "sat.q|2": { skill: "sat.q", due: NOW + DAY } },
      mistakes: [{ t: NOW - DAY }, { t: NOW - 30 * DAY }], log: [],
    }),
  };
  const rows = [{ c: { name: "CS50P" }, label: "2-апта", href: "python/lectures/week-2.html", pct: 20, started: true, done: false },
                { c: { name: "SQL" }, label: "", href: null, pct: 100, started: true, done: true }];
  const s = N.collect((k) => (k in store ? store[k] : null), { now: NOW, courses: rows });
  assert.strictEqual(s.reviews.n, 1);
  assert.strictEqual(s.reviews.href, "academy/sat/l1.html");
  assert.strictEqual(s.mistakes, 1);
  assert.strictEqual(s.streak, 2);
  assert.strictEqual(s.courses.length, 1);
  assert.strictEqual(s.active, true);
  const steps = N.plan(s);
  assert.deepStrictEqual(steps.map((x) => x.id), ["review", "continue", "goal"]);
});

test("collect: бүлінген дерек құламайды", () => {
  const s = N.collect(() => "{бұзық", { now: NOW });
  assert.strictEqual(s.active, false);
  assert.deepStrictEqual(N.plan(s).map((x) => x.id), ["start", "lecture"]);
});
