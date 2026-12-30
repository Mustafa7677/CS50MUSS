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

test("академия карточкалары: қайталау қатарында, көбі бірінші, екіншісі жалғастырудан кейін", () => {
  const s = { cards: { n: 7, name: "Бизнес мектебі", href: "academy/business/review.html", more: 1 }, reviews: { n: 2, title: "Шаршы теңдеу" },
    courses: [{ name: "CS50x", label: "3-апта", href: "lectures/week-3.html", pct: 25 }], active: true, today: 9 };
  assert.deepStrictEqual(ids(s), ["cards", "continue", "review"]);
  assert.deepStrictEqual(ids(Object.assign({}, s, { cards: { n: 1, href: "x.html" } })), ["review", "continue", "cards"]);
  const c = N.plan(Object.assign({ now: NOW }, s))[0];
  assert.strictEqual(c.href, "academy/business/review.html");
  assert.match(c.title, /^7 карточка/);
  assert.match(c.why, /Басқа сабақтарда тағы 1 карточка/);
  assert.deepStrictEqual(ids(Object.assign({}, s, { assignments: [{ title: "Т", due: NOW + DAY }] })), ["assign", "cards", "continue"]);
});

test("басталған сабақ: 3 қанаттан кейін тестке, аз болса сабаққа апарады; курстан қайсысы жаңа, сол бірінші", () => {
  const L = { id: "b03", t: "Құндылық ұсынысы", kk: "Бизнес мектебі", wings: 5, begun: true, href: "academy/business/b03.html", at: 200 };
  const c = [{ name: "CS50x", label: "3-апта", href: "lectures/week-3.html", pct: 25, at: 100 }];
  let p = N.plan({ now: NOW, lesson: L, courses: c, active: true, today: 1 });
  assert.deepStrictEqual(p.map((x) => x.id), ["test", "goal", "continue"]);
  assert.strictEqual(p[0].href, "academy/business/b03.html#quiz");
  assert.match(p[0].title, /5 қанат көтерілді, шаңырақ қалды/);
  p = N.plan({ now: NOW, lesson: Object.assign({}, L, { at: 50, wings: 2 }), courses: c, active: true, today: 1 });
  assert.deepStrictEqual(p.map((x) => x.id), ["continue", "goal", "lesson"]);
  assert.strictEqual(p[2].href, "academy/business/b03.html");
  assert.match(p[2].why, /2 қанат көтерілді/);
  // беттегі тесттің зәкірі академияға қарай; тесті жоқ бетте «тестке өту» айтылмайды
  assert.strictEqual(N.plan({ now: NOW, lesson: Object.assign({}, L, { quiz: "#s-l" }) })[0].href, "academy/business/b03.html#s-l");
  assert.deepStrictEqual(ids({ lesson: Object.assign({}, L, { quiz: "" }), active: true, today: 9 }), ["lesson"]);
  p = N.plan({ now: NOW, lesson: Object.assign({}, L, { begun: false, wings: 0 }), active: true, today: 9 });
  assert.match(p[0].title, /^Келесі сабақ/);
});

test("collect: AO17Me нәтижесінен карточка мен соңғы академияның сабағы алынады", () => {
  const M = require(path.join(__dirname, "../..", "assets/js/ao-wings-me.js"));
  global.window = global.window || {}; require(path.join(__dirname, "../..", "assets/js/ao-catalog.js"));
  const st = { "ao17:business": JSON.stringify({ lessons: { b01: { quiz: true, t: NOW - DAY } }, fmt: { srs: { "b01-aaaaaa": { box: 1, due: "2026-12-26", n: 1 } } } }),
    "ao17:finance": JSON.stringify({ fmt: { w: { f02: { r: NOW - 10, f: NOW - 20, c: NOW - 30 } } } }) };
  const get = (k) => (k in st ? st[k] : null), me = M.read(get, { catalog: global.window.AO_CATALOG, now: NOW });
  const s = N.collect(get, { now: NOW, me });
  assert.strictEqual(s.active, true);
  assert.deepStrictEqual(s.cards, { n: 1, name: "Бизнес мектебі", href: "academy/business/review.html", more: 0 });
  assert.strictEqual(s.lesson.id, "f02");
  const p = N.plan(s);
  assert.deepStrictEqual(p.map((x) => x.id), ["cards", "test", "goal"]);
  assert.strictEqual(p[1].href, "academy/finance/f02.html#quiz");
  assert.deepStrictEqual(N.plan(N.collect(() => "{бұзық", { now: NOW, me: M.read(() => "{бұзық", { catalog: global.window.AO_CATALOG, now: NOW }) })).map((x) => x.id), ["start", "lecture"]);
});
