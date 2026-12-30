// © 2026 AO17 командасы. All Rights Reserved.
// Оқушының академиялардағы ізі (assets/js/ao-wings-me.js): санау, күндер, шаңырақ ағыны, көшіру және біріктіру.
// node --test tests/academy/wings-me.test.js
const test = require("node:test");
const assert = require("node:assert");
const path = require("path");
const M = require(path.join(__dirname, "../..", "assets/js/ao-wings-me.js"));
global.window = global.window || {};
require(path.join(__dirname, "../..", "assets/js/ao-catalog.js"));
const CAT = global.window.AO_CATALOG || global.AO_CATALOG;

const NOW = new Date(2026, 11, 26, 15, 0, 0).getTime(), DAY = 864e5, H = 36e5;
const day = (n) => M.dayKey(NOW - n * DAY);
const of = (st) => (k) => (k in st ? (typeof st[k] === "string" ? st[k] : JSON.stringify(st[k])) : null);
const all = (t) => Object.fromEntries(M.WINGS.map((k, i) => [k, t + i * 6e4]));
const INFO = { business: { b01: "rfactsgk", b02: "rfctsgk", b03: "rfactsgk" }, agi: { a01: "rfctsgk" } };
const store = () => ({
  "ao17:business": {
    lessons: { b01: { quiz: true, t: NOW - 3 * DAY, at: day(3), ck: [0, 2] }, b02: { quiz: true, t: NOW - 2 * DAY }, b03: { ck: [1] } },
    fmt: { w: { b01: all(NOW - 3 * DAY), b02: Object.fromEntries("rfctsgk".split("").map((k) => [k, NOW - 2 * DAY])), b03: { r: NOW - H, f: NOW - 2 * H, g: NOW - 3 * H } },
      g: { b01: { asyq: 80, baige_run: 42 } }, s: { b01: 3 }, q: { b01: 2 }, r: { b01: [2, 1, -1] },
      t: { b01: "ҚҰПИЯ МӘТІН" }, c: { b01: "ҚҰПИЯ КОД" },
      srs: { "b01-aaaaaa": { box: 1, due: day(0), n: 1 }, "b01-bbbbbb": { box: 2, due: day(-3), n: 2 }, "b01-cccccc": { box: 1, due: day(4), n: 1 } },
      x: { best: 83, last: 70, n: 2, at: NOW - DAY, by: { b01: [3, 4] }, q: ["жеке"] } },
    plan: "ҚҰПИЯ ЖОСПАР",
  },
  "ao17:cert:name": "ҚҰПИЯ АТЫ",
  "ao17:waves": { srs: { "w-1": { box: 1, due: day(1), n: 1 } } },
  "ao17:lab3d": { "ai-1-data": ["q0", "q1", "q1", "z:predict"] },
  "ao17:cs": { fmt: { w: { "m01.l01": { r: NOW - 5 * DAY } } } },
});
const get1 = (R, id) => R.list.find((a) => a.id === id);

test("академия тізімі каталогпен бірдей: шаңырақ пен көшіру ешбір академияны ұмытпайды", () => {
  const site = CAT.site.map((s) => s.id).sort();
  assert.deepStrictEqual([...M.IDS].sort(), site);
  assert.deepStrictEqual([...M.SKILL].sort(), CAT.academies.filter((a) => a.type === "skill").map((a) => a.id).sort());
  const A = M.academies(CAT);
  assert.strictEqual(A.length, site.length);
  A.filter((a) => a.type !== "session").forEach((a) => assert.ok(a.lessons.length > 0, a.id));
  // ескі пішім: site пен more жоқ
  const old = M.academies({ v: 1, academies: CAT.academies });
  assert.strictEqual(old.length, CAT.academies.length);
  assert.deepStrictEqual(M.academies(null), []);
});

test("сабақ, қанат, толық үй, емтихан, карточка, ағымдағы сабақ", () => {
  const R = M.read(of(store()), { catalog: CAT, info: INFO, now: NOW }), b = get1(R, "business");
  assert.strictEqual(b.done, 2);
  assert.strictEqual(b.begun, 1);
  assert.strictEqual(b.wings, 8 + 7 + 3);
  assert.strictEqual(b.houses, 2, "дауысы жоқ сабақтың толық үйі - жеті қанат пен тест");
  assert.deepStrictEqual(b.exam, { best: 83, n: 2, at: NOW - DAY });
  assert.strictEqual(b.due, 2);
  assert.strictEqual(b.dueHref, "academy/business/review.html");
  assert.strictEqual(b.cur.id, "b03");
  assert.strictEqual(b.cur.kind, "begun");
  assert.deepStrictEqual(b.cur.w, ["r", "f", "g"]);
  assert.strictEqual(b.last, NOW - H);
  assert.strictEqual(R.started[0].id, "business");
  assert.strictEqual(get1(R, "waves").due, 1);
  assert.strictEqual(get1(R, "waves").dueHref, get1(R, "waves").page, "ескі карточка академия бетінде қайталанады");
  assert.strictEqual(get1(R, "ai").begun, 1, "болжам сұрағы саналмайды, бірақ шешілген екі сұрақ бар");
  assert.strictEqual(get1(R, "cs").wings, 1);
  assert.strictEqual(get1(R, "cs").cur.id, "m01/l01");
  assert.strictEqual(get1(R, "cs").houses, 0, "форматтары белгісіз академияда толық үй айтылмайды");
  assert.strictEqual(get1(R, "global").started, false);
  assert.strictEqual(R.due, 3);
  assert.deepStrictEqual(R.tried, M.WINGS);
  assert.strictEqual(R.formats.a.n, 1);
  assert.strictEqual(R.formats.r.n, 4);
  assert.deepStrictEqual(R.recent.slice(0, 3).map((x) => x.id), ["b03", "b02", "b01"]);
});

test("келесі сабақ: соңғы өтілгеннен кейінгісі, болмаса бірінші өтілмегені; бәрі өтілсе - жоқ", () => {
  const ls = CAT.academies.find((a) => a.id === "finance").lessons.map((l) => l.id);
  const cur = (o) => get1(M.read(of({ "ao17:finance": { lessons: o } }), { catalog: CAT, now: NOW }), "finance");
  assert.strictEqual(cur({ [ls[0]]: { quiz: true, t: NOW - 9 * DAY }, [ls[4]]: { quiz: true, t: NOW - DAY } }).cur.id, ls[5]);
  assert.strictEqual(cur({ [ls[ls.length - 1]]: { quiz: true, t: NOW - DAY } }).cur.id, ls[0]);
  const done = cur(Object.fromEntries(ls.map((l) => [l, { quiz: true, t: NOW - DAY }])));
  assert.strictEqual(done.cur, null);
  assert.strictEqual(done.finished, true);
});

test("бүлінген сақталым ештеңені құлатпайды және ойдан сан қоспайды", () => {
  const junk = ["{бұзық", "null", "[]", "7", '"мәтін"', "true", '{"lessons":[],"fmt":7}', '{"lessons":{"b01":null,"b02":5,"__proto__":{"quiz":true}},"fmt":{"w":[1],"srs":{"x":null,"y":{"due":5}},"x":[],"g":"a"},"srs":"q"}',
    '{"fmt":{"w":{"b01":"rf","b02":{"z":1,"constructor":2}},"x":{"best":"90"}}}'];
  for (const j of junk) {
    const g = () => j, R = M.read(g, { catalog: CAT, now: NOW });
    assert.strictEqual(R.done + R.wings + R.houses + R.due, 0, j);
    assert.ok(M.badges(R).every((b) => !b.done), j);
    assert.strictEqual(M.stream(g, NOW).n, 0, j);
    assert.deepStrictEqual(M.days(g, { now: NOW }), {}, j);
    assert.deepStrictEqual(M.unpack(JSON.parse(JSON.stringify(M.pack(g) || {}))), {}, j);
  }
  const thrower = () => { throw new Error("SecurityError"); };
  assert.strictEqual(M.read(thrower, { catalog: CAT, now: NOW }).started.length, 0);
  assert.strictEqual(M.read(of(store()), {}).list.length, 0, "каталогсыз да құламайды");
  // келешектегі уақыт (сағаты қате құрылғы) серияны бұзбайды
  const f = of({ "ao17:business": { fmt: { w: { b01: { r: NOW + 900 * DAY } } } } });
  assert.strictEqual(M.stream(f, NOW).wings, 1);
  assert.deepStrictEqual(M.days(f, { now: NOW }), {});
});

test("күндер: бір әрекет екі рет саналмайды, серия мен ең ұзақ серия", () => {
  const st = Object.assign(store(), { "cs50kz:days": { [day(0)]: 5, [day(1)]: 1, [day(9)]: 2, "қате": 4 } });
  const d = M.days(of(st), { now: NOW });
  assert.strictEqual(d[day(0)], 5, "күнделік пен академия ізінің үлкені алынады");
  assert.ok(d[day(2)] >= 8);
  assert.ok(!("қате" in d));
  const s = M.streak(d, NOW);
  assert.strictEqual(s.cur, 4);
  assert.strictEqual(s.best, 4);
  assert.strictEqual(s.active, 6);
  assert.deepStrictEqual(M.streak({}, NOW), { cur: 0, best: 0, active: 0 });
});

test("шаңырақ ағыны: өтілген сабақ пен әр қанат бір әрекет, 3D зертхана қайталанбайды", () => {
  const s = M.stream(of(store()), NOW);
  assert.strictEqual(s.lessons, 2);
  assert.strictEqual(s.wings, 19);
  assert.strictEqual(s.n, 21);
  assert.strictEqual(M.stream(of({ "ao17:lab3d": { "ai-1-data": ["q0", "q1"] } }), NOW).n, 0);
  assert.strictEqual(M.stream(of({ "ao17:codeexam": { lessons: { a: { done_at: NOW }, b: { rule: 1 } } } }), NOW).n, 1);
});

test("жетістіктер: тек болған оқиғаға беріледі", () => {
  const b = (st) => Object.fromEntries(M.badges(M.read(of(st), { catalog: CAT, info: INFO, now: NOW })).map((x) => [x.id, x.done]));
  assert.deepStrictEqual(b({}), { wing: false, eight: false, house: false, exam: false, academy: false });
  assert.deepStrictEqual(b(store()), { wing: true, eight: true, house: true, exam: true, academy: false });
  const lo = store(); lo["ao17:business"].fmt.x.best = 79;
  assert.strictEqual(b(lo).exam, false);
  const is = CAT.academies.find((a) => a.id === "is").lessons;
  assert.strictEqual(b({ "ao17:is": { lessons: Object.fromEntries(is.map((l) => [l.id, { quiz: true, t: NOW }])) } }).academy, true);
});

test("көшіру: оқушы жазған мәтін кірмейді, басқа құрылғыда сол күй қалпына келеді", () => {
  const src = store(), p = M.pack(of(src), { full: true }), json = JSON.stringify(p);
  assert.ok(!/ҚҰПИЯ|жеке/.test(json), "мәтін, код, жоспар, аты, сұрақ кілттері кірмейді");
  const dst = {};
  M.mergeInto((k) => (k in dst ? dst[k] : null), (k, v) => { dst[k] = v; }, JSON.parse(json));
  const pick = (R) => R.list.map((a) => [a.id, a.done, a.begun, a.wings, a.houses, a.due, a.exam && a.exam.best]);
  assert.deepStrictEqual(pick(M.read(of(dst), { catalog: CAT, info: INFO, now: NOW })), pick(M.read(of(src), { catalog: CAT, info: INFO, now: NOW })));
  const b = JSON.parse(dst["ao17:business"]);
  assert.ok(Math.abs(b.lessons.b01.t - src["ao17:business"].lessons.b01.t) < 6e4);
  assert.deepStrictEqual(b.fmt.srs, src["ao17:business"].fmt.srs);
  assert.deepStrictEqual(b.fmt.g, src["ao17:business"].fmt.g);
  assert.ok(!("t" in b.fmt) && !("c" in b.fmt) && !("plan" in b));
  assert.strictEqual(M.pack(() => null), null);
});

test("біріктіру: екі жақтың ең жақсысы қалады, өз мәтінің өшпейді, қайта импорт ештеңе өзгертпейді", () => {
  const A = store(), t = NOW - 6 * DAY, dst = { "ao17:business": JSON.stringify({
    lessons: { b01: { quiz: true, t: NOW - DAY, ck: [5] }, b05: { quiz: true, t } },
    fmt: { w: { b01: { r: t }, b05: { k: t } }, g: { b01: { asyq: 95, baige_run: 60 } }, s: { b01: 9 }, r: { b01: [0, 2, 1] }, t: { b01: "менің мәтінім" },
      srs: { "b01-aaaaaa": { box: 3, due: day(-9), n: 5 }, "b01-dddddd": { box: 1, due: day(0), n: 1 } }, x: { best: 60, last: 60, n: 5, at: NOW - 5 * DAY, by: { b05: [1, 2] } } },
    plan: "менің жоспарым" }) };
  const get = (k) => (k in dst ? dst[k] : null), put = (k, v) => { dst[k] = v; };
  assert.ok(M.mergeInto(get, put, M.pack(of(A))) > 0);
  const b = JSON.parse(dst["ao17:business"]);
  assert.deepStrictEqual(Object.keys(b.lessons).sort(), ["b01", "b02", "b03", "b05"]);
  assert.deepStrictEqual(b.lessons.b01.ck, [0, 2, 5]);
  assert.ok(b.lessons.b01.t < NOW - 2 * DAY, "өтілген уақыттың ертерегі");
  assert.strictEqual(b.fmt.w.b01.r, t);
  assert.strictEqual(Object.keys(b.fmt.w.b01).length, 8);
  assert.deepStrictEqual(b.fmt.g.b01, { asyq: 95, baige_run: 42 }, "бәйгенің уақыты - аз болғаны жақсы");
  assert.strictEqual(b.fmt.s.b01, 9);
  assert.deepStrictEqual(b.fmt.r.b01, [2, 2, 1]);
  assert.strictEqual(b.fmt.srs["b01-aaaaaa"].n, 5);
  assert.strictEqual(Object.keys(b.fmt.srs).length, 4);
  assert.strictEqual(b.fmt.x.best, 83);
  assert.strictEqual(b.fmt.x.last, 70);
  assert.strictEqual(b.fmt.x.n, 5);
  assert.deepStrictEqual(b.fmt.x.by, { b05: [1, 2], b01: [3, 4] });
  assert.strictEqual(b.fmt.t.b01, "менің мәтінім");
  assert.strictEqual(b.plan, "менің жоспарым");
  const snap = JSON.stringify(dst);
  assert.strictEqual(M.mergeInto(get, put, M.pack(of(A))), 0);
  assert.strictEqual(JSON.stringify(dst), snap);
});

test("біріктіру: Code Exam мен дағдылар есебі", () => {
  const a = { lessons: { x1: { rule: 1, trace: "seen", exam: { best: 3, max: 10, lang: "cpp" }, fade: { r2: 1, blanks: { cpp: ["мәтін"] } } } } }, b = { lessons: { x1: { trace: 1, exam: { best: 8, max: 10 }, done_at: NOW, fade: { r3: 1 } } } };
  const m = M.mergeKey("ao17:codeexam", a, b).lessons.x1;
  assert.strictEqual(m.trace, 1);
  assert.strictEqual(m.exam.best, 8);
  assert.deepStrictEqual(m.fade, { r3: 1, r2: 1, blanks: { cpp: ["мәтін"] } });
  assert.strictEqual(m.done_at, NOW);
  const T = { v: 1, skills: { "sat.q": { title: "Тақырып", url: "sat/l1.html", tries: ["1", "1", "1"], n: 3, ok: 3, last: NOW } }, mistakes: [{ t: NOW, text: "ҚҰПИЯ" }], log: [] };
  assert.strictEqual(M.pack(of({ "ao17:tutor:v1": T })), null, "QR мен кодқа дағдылар есебі кірмейді");
  const f = M.pack(of({ "ao17:tutor:v1": T }), { full: true });
  assert.ok(!JSON.stringify(f).includes("ҚҰПИЯ"));
  const u = M.unpack(f)["ao17:tutor:v1"].skills["sat.q"];
  assert.strictEqual(u.n, 3);
  assert.deepStrictEqual(u.tries, ["1", "1", "1"]);
});

test("келген дерек сенімсіз: бөтен кілт, белгі, үлкен сан өтпейді", () => {
  const evil = { v: 1, k: { business: { a: { "<img>": { q: 1 }, b01: { q: "1", t: "x" } }, w: { b01: ["rz<", 5, 0, 1, 2], b02: { r: 1 } }, g: { b01: { "<b>": 5, asyq: "9" } }, k: { "b01-1": ["a", 9e9, 1] }, x: { b: "<script>" } }, theme: { a: { b01: { q: 1 } } } }, l: { a: ["<i>"] } };
  const u = M.unpack(evil);
  assert.deepStrictEqual(Object.keys(u), ["ao17:business"]);
  assert.ok(!/[<>]/.test(JSON.stringify(u)));
  assert.deepStrictEqual(Object.keys(u["ao17:business"].fmt.w), ["b01"]);
  assert.deepStrictEqual(M.unpack({ v: 9, k: evil.k }), {});
  assert.deepStrictEqual(M.unpack("мәтін"), {});
});

// Жеңіл форматтағы беттер (tools/academy/winglite.py): кілті мен сабақ id-і каталогтағыдан бөлек
const LITE = () => ({
  "ao17:prog": { fmt: { w: { "x-week-1": { r: NOW - H, g: NOW - H + 1, k: NOW - H + 2 }, "cpp-week-0": { g: NOW - DAY } } } },
  "ao17:en": { fmt: { w: { "a0-0": { r: NOW - DAY, k: NOW - DAY } }, srs: { "a0-0-aa": { box: 1, due: day(1), n: 1 }, "a0-0-bb": { box: 1, due: day(0), n: 1 }, "a1-28-cc": { box: 1, due: day(0), n: 1 } } } },
  "ao17:math": { fmt: { w: { "precalc-1": { g: NOW } }, srs: { "precalc-1-aa": { box: 1, due: day(0), n: 1 } } } },
  "ao17:cs": { fmt: { w: { "m01.l01": { r: NOW } }, srs: { "m01.l01-ab": { box: 1, due: day(0), n: 1 } } } },
  "ao17:ielts": { fmt: { srs: { "distractors-self-corrections-ab": { box: 1, due: day(0), n: 1 }, "жоқ-сабақ-1": { box: 1, due: day(0), n: 1 } } } },
});

test("жеңіл формат: бағдарламалаудың кілті танылады, карточка сілтемесі карточкасы бар сабаққа апарады", () => {
  const fs = require("fs"), root = path.join(__dirname, "../.."), R = M.read(of(LITE()), { catalog: CAT, info: INFO, now: NOW }), a = (id) => get1(R, id);
  assert.strictEqual(a("programming").wings, 4);
  assert.deepStrictEqual(a("programming").rows.find((r) => r.id === "lectures/week-1").w, ["r", "g", "k"]);
  const want = { en: ["a0-0", 3, 2], cs: ["m01.l01", 1, 1], ielts: ["distractors-self-corrections", 1, 1], math: ["precalc-1", 1, 1] };
  Object.keys(want).forEach((id) => {
    const [wid, due, n] = want[id], [file, hash] = a(id).dueHref.split("#");
    assert.deepStrictEqual([a(id).due, a(id).dueN, hash], [due, n, "wl-play"], id);
    const html = fs.readFileSync(path.join(root, file), "utf8");
    assert.ok(html.includes(`data-wl="${wid}"`) && html.includes('id="wl-play"'), `${id}: ${file}`);
  });
  assert.deepStrictEqual(a("math").rows.find((r) => r.id === "math/lectures/week-0" || /week-0$/.test(r.id)).w, ["g"], "математиканың қанаты өз сабағында көрінеді");
});

test("жеңіл формат: қанат өз ағынына түседі, лекцияны оқу екі рет саналмайды, код пен файл апарады", () => {
  const s = M.stream(of(LITE()), NOW);
  assert.deepStrictEqual(s.by, { prog: 4, eng: 1, math: 1, acad: 0 });
  assert.strictEqual(s.n, 6);
  assert.deepStrictEqual(M.stream(of(store()), NOW).by, { prog: 1, eng: 0, math: 0, acad: 20 });
  const db = {}; M.mergeInto((k) => (k in db ? db[k] : null), (k, v) => { db[k] = v; }, JSON.parse(JSON.stringify(M.pack(of(LITE())))));
  assert.deepStrictEqual(Object.keys(JSON.parse(db["ao17:prog"]).fmt.w).sort(), ["cpp-week-0", "x-week-1"]);
  assert.ok(!("ao17:programming" in db));
});

test("қате кеткен сұрақ: бүгінгісі саналады, тестінен құлаған сабақ басталған болады, екі құрылғы біріккенде түзетілгені қайта тірілмейді", () => {
  const m = { "b02.b1abc": { box: 1, due: day(0), n: 1 }, "b02.q1abc": { box: 2, due: day(-3), n: 2 }, "b01.f1abc": { box: 3, due: day(1), n: 3 }, "b01.tбұзық": { box: 1, due: day(0), n: 1 }, "b01.t2": "бұзық" };
  const get = (o) => (k) => (k in o ? JSON.stringify(o[k]) : null), A = { "ao17:business": { fmt: { m } } };
  const R = M.read(get(A), { catalog: CAT, now: NOW }), b = R.list.find((a) => a.id === "business");
  assert.deepStrictEqual([R.miss, R.missAll, b.miss, b.missAll, b.missHref, b.started], [1, 2, 1, 2, "academy/business/review.html", true]);
  assert.deepStrictEqual([b.cur.id, b.cur.kind], ["b02", "begun"]);
  const p = JSON.parse(JSON.stringify(M.pack(get(A))));
  assert.ok(!/бұзық/.test(JSON.stringify(p)));
  assert.deepStrictEqual(M.unpack(p)["ao17:business"].fmt.m, { "b02.b1abc": m["b02.b1abc"], "b02.q1abc": m["b02.q1abc"], "b01.f1abc": m["b01.f1abc"] });
  const B = { "ao17:business": { fmt: { m: { "b02.b1abc": { box: 3, due: day(0), n: 3 }, "b01.f1abc": { box: 1, due: day(6), n: 1 }, "b03.q9": { box: 1, due: day(-1), n: 1 } } } } };
  for (const [x, y] of [[A, B], [B, A]]) {
    const o = M.mergeKey("ao17:business", x["ao17:business"], y["ao17:business"]).fmt.m;
    assert.deepStrictEqual([o["b02.b1abc"].box, o["b01.f1abc"].box, o["b03.q9"].box, o["b02.q1abc"].box], [3, 3, 1, 2]);
  }
});

test("сабақ тесті күндікте бір-ақ рет: бет жазған әрекет пен тесттің уақыты қосылып кетпейді", () => {
  const t = NOW - 60e3, o = { "ao17:business": { lessons: { b01: { quiz: true, at: day(0), t } } }, "cs50kz:days": { [M.dayKey(t)]: 1 } };
  const get = (k) => (k in o ? JSON.stringify(o[k]) : null);
  assert.strictEqual(M.days(get, { now: NOW })[M.dayKey(t)], 1);
  delete o["cs50kz:days"];
  assert.strictEqual(M.days(get, { now: NOW })[M.dayKey(t)], 1);
});
