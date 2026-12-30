// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// Академия емтиханы мен қайталаудың таза функциялары (assets/js/ao-wings-exam.js): қор, іріктеу, баға, сан оқу, карточка кестесі.
// node --test tests/academy/wings-exam.test.js
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "../..");
require(path.join(ROOT, "assets/js/ao-wings-exam.js"));
const X = globalThis.AO17Exam;

// жасанды қор: 12 сабақ, 4 модуль (wingkit.bank() пішімі). Мазмұны дайын болмаса да, үлкен қорды тексеруге керек
const NAMES = ["Мәселеден бастау", "Клиентпен сөйлесу", "Құндылық ұсынысы", "Бизнес модель", "Баға қою", "Бірлік экономикасы", "Алғашқы нұсқа", "Сынақ пен өлшем", "Дизайн және сенім", "Сату әңгімесі", "Жарнама мен арна", "Серіктестік және заң"];
const STAGES = [["idea", "Идея"], ["model", "Модель"], ["product", "Өнім"], ["launch", "Іске қосу"]];
const lesson = (kk, i) => {
  const id = "b" + String(i + 1).padStart(2, "0"), n = i + 1;
  return {
    id, kk, st: STAGES[Math.floor(i / 3)][0],
    terms: [0, 1, 2, 3, 4, 5].map((k) => [`ұғым ${n}.${k}`, `term ${n}.${k}`, `${n}-сабақтың ${k + 1}-ұғымына берілген сынақ анықтамасы.`, `${n}.${k} мысалы.`, `${(i * 16 + k).toString(16).padStart(6, "0")}`]),
    quiz: [0, 1, 2, 3].map((k) => [`${n}-сабақ, ${k + 1}-қолдану сұрағы: қай шешім дұрыс?`, ["Бірінші нұсқа", "Екінші нұсқа", "Үшінші нұсқа", "Төртінші нұсқа"], (i + k) % 4, ["Бірінші нұсқаның себебі.", "Екінші нұсқаның себебі.", "Үшінші нұсқаның себебі.", "Төртінші нұсқаның себебі."]]),
    base: [0, 1, 2].map((k) => [`${n}-сабақ, ${k + 1}-негізгі сұрақ қандай?`, ["Алғашқы жауап", "Ортаңғы жауап", "Соңғы жауап"], (i + k) % 3, "Негізгі сұрақтың түсіндірмесі."]),
    facts: [0, 1, 2, 3, 4, 5, 6, 7].map((k) => [`${n}-сабақтың ${k + 1}-тұжырымы.`, k % 2, `${k + 1}-тұжырымның себебі.`]),
    num: [0, 1].map((k) => [`${n} × ${k + 2},5 неге тең?`, n * (k + 2.5), 0.01, "₸", `${n} рет ${k + 2},5.`]),
  };
};
const BIG = ({ id: "business", kk: "Бизнес мектебі", a: "#fcd34d", a2: "#b45309", stages: STAGES, lessons: NAMES.map(lesson) });
const bank12 = BIG;

const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const P = X.pool(bank12), count = (l, f) => l.reduce((o, x) => { const k = f(P.by[x.k]); o[k] = (o[k] || 0) + 1; return o; }, {});
const spread = (o) => Math.max(...Object.values(o)) - Math.min(...Object.values(o));

test("қор: кілттер бірегей, әр түрі бар", () => {
  assert.strictEqual(Object.keys(P.by).length, P.items.length);
  assert.deepStrictEqual([...new Set(P.items.map((x) => x.t))].sort(), ["b", "f", "n", "q", "t"]);
  assert.strictEqual(Object.keys(P.terms).length, bank12.lessons.reduce((s, L) => s + L.terms.length, 0));
});

test("іріктеу: көлемі дәл, қайталанбайды, модуль мен сабаққа тең бөлінеді, түрлері аралас", () => {
  for (let s = 1; s <= 40; s++) {
    for (const n of [10, 30]) {
      const l = X.compose(P, { n, rnd: rng(s) });
      assert.strictEqual(l.length, n);
      assert.strictEqual(new Set(l.map((x) => x.k)).size, n);
      const st = count(l, (x) => x.st), le = count(l, (x) => x.L), t = count(l, (x) => x.t);
      assert.strictEqual(Object.keys(st).length, 4);
      assert.ok(spread(st) <= 1, `модуль теңгерімі ${JSON.stringify(st)}`);
      assert.ok(spread(le) <= 1, `сабақ теңгерімі ${JSON.stringify(le)}`);
      assert.strictEqual(Object.keys(le).length, Math.min(n, 12));
      assert.ok(t.q >= t.b && t.q >= 3 * n / 10 - 1 && Object.keys(t).length === 5, `түрлері ${JSON.stringify(t)}`);
    }
  }
});

test("іріктеу: қор жетсе, соңғы емтиханның бірде-бір сұрағы қайталанбайды; жетпесе - алдымен жаңасы", () => {
  for (let s = 1; s <= 20; s++) {
    const a = X.compose(P, { n: 30, rnd: rng(s) }).map((x) => x.k), b = X.compose(P, { n: 30, rnd: rng(s + 99), avoid: a }).map((x) => x.k);
    assert.strictEqual(b.filter((k) => a.includes(k)).length, 0);
  }
  const small = X.pool({ ...bank12, lessons: bank12.lessons.slice(0, 1) }), n = small.items.length, seen = small.items.slice(0, n - 5).map((x) => x.k);
  const c = X.compose(small, { n: 10, rnd: rng(3), avoid: seen }).map((x) => x.k);
  assert.strictEqual(c.filter((k) => !seen.includes(k)).length, 5);
  assert.strictEqual(X.compose(small, { n: 30, rnd: rng(4) }).length, Math.min(30, n));
});

test("іріктеу: таңдалған модульден ғана", () => {
  const l = X.compose(P, { n: 30, mods: ["model"], rnd: rng(5) });
  assert.deepStrictEqual(Object.keys(count(l, (x) => x.st)), ["model"]);
  assert.ok(spread(count(l, (x) => x.L)) <= 1);
});

test("нұсқалар: дұрысы әрдайым бар, орны өзгеріп тұрады, ұғымда төрт түрлі анықтама", () => {
  const pos = {};
  for (let s = 1; s <= 60; s++) for (const x of X.compose(P, { n: 30, rnd: rng(s) })) {
    const it = P.by[x.k];
    if (it.t === "n") { assert.deepStrictEqual(x.o, []); continue; }
    const r = it.t === "t" ? it.term : it.r;
    assert.ok(x.o.includes(r));
    assert.strictEqual(new Set(x.o).size, x.o.length);
    if (it.t === "t") { assert.strictEqual(x.o.length, 4); assert.strictEqual(new Set(x.o.map((id) => P.terms[id].d)).size, 4); pos[x.o.indexOf(r)] = 1; }
    if (it.t === "f") assert.deepStrictEqual(x.o, [1, 0]);
  }
  assert.strictEqual(Object.keys(pos).length, 4);
});

test("сан: ондық үтір, бос орын, бірлік, минус; санға ұқсамаса - NaN", () => {
  assert.strictEqual(X.numOf("12,5"), 12.5);
  assert.strictEqual(X.numOf(" 80 829 ₸"), 80829);
  assert.strictEqual(X.numOf("10\u00a0000"), 10000);
  assert.strictEqual(X.numOf("−3.25"), -3.25);
  assert.strictEqual(X.numOf("24%"), 24);
  for (const s of ["", "  ", "он", "1,2,3", "-", undefined, null]) assert.ok(Number.isNaN(X.numOf(s)), String(s));
  assert.strictEqual(X.dec(80829), "80\u00a0829");
  assert.strictEqual(X.dec(0.1 + 0.2), "0,3");
  assert.strictEqual(X.dec(-1234.5), "-1\u00a0234,5");
});

test("баға: рұқсат етілген ауытқу, жауапсыз - қате, сабақ пен модуль есебі", () => {
  const n = P.items.find((x) => x.t === "n");
  assert.ok(X.isRight(n, String(n.v)) && X.isRight(n, String(n.v + n.tol)));
  assert.ok(!X.isRight(n, String(n.v + n.tol * 1.5 + 1)) && !X.isRight(n, "") && !X.isRight(n, undefined));
  const f = P.items.find((x) => x.t === "f" && x.r === 0);
  assert.ok(X.answered(f, 0) && X.isRight(f, 0) && !X.isRight(f, 1) && !X.isRight(f, undefined));
  const l = X.compose(P, { n: 30, rnd: rng(9) }), right = (x) => { const it = P.by[x.k]; return it.t === "n" ? String(it.v).replace(".", ",") : it.t === "t" ? it.term : it.r; };
  const all = Object.fromEntries(l.map((x, i) => [i, right(x)])), r = X.score(P, l, all);
  assert.deepStrictEqual([r.right, r.p, r.wrong.length], [30, 100, 0]);
  delete all[0]; delete all[7];
  const q = X.score(P, l, all);
  assert.deepStrictEqual([q.right, q.p, q.wrong], [28, 93, [0, 7]]);
  for (const by of [q.by, q.st]) assert.deepStrictEqual(Object.values(by).reduce((s, a) => [s[0] + a[0], s[1] + a[1]], [0, 0]), [28, 30]);
});

test("әлсіз сабақтар: 80%-дан төменгілері, ең нашары бірінші", () => {
  assert.deepStrictEqual(X.weak({ a: [4, 4], b: [1, 3], c: [4, 5], d: [0, 1], e: [2, 3], f: [1, 2] }), ["d", "b", "f"]);
  assert.deepStrictEqual(X.weak({ a: [5, 5] }), []);
  assert.strictEqual(X.blind([{ o: [1, 0] }, { o: [] }, { o: [1, 2, 3, 4] }]), 25);
});

test("карточка кестесі сабақ беттегімен (ao-wings.js) бірдей", () => {
  const src = fs.readFileSync(path.join(ROOT, "assets/js/ao-wings.js"), "utf8");
  const cut = (re) => { const m = re.exec(src); assert.ok(m, `ao-wings.js-те табылмады: ${re}`); return m[0]; };
  const W = new Function(`${cut(/const DAYS = \[[^\]]+\];/)}\n${cut(/const day = \(d\) =>.*;/)}\n${cut(/function grade\(c, g\) \{[\s\S]*?\n {2}\}/)}\nreturn { DAYS, day, grade };`)();
  assert.deepStrictEqual(X.DAYS, W.DAYS);
  for (const c of [undefined, null, { box: 0, n: 0 }, { box: 1, n: 1 }, { box: 3, n: 5 }, { box: 5, n: 9 }, { box: 1, due: X.day(1), n: 1 }, { box: 4, due: X.day(9), n: 4 }, { box: 2, due: X.day(0), n: 2 }, { box: 2, due: "2999-01-01", n: 2 }, { box: 2, due: "zz", n: 2 }])
    for (const g of [0, 1, 2]) assert.deepStrictEqual(X.grade(c, g), W.grade(c, g));
  // кезегі келмеген карточка алға жылжымайды, келгені мен бүлінгені жылжиды, «Білмедім» әрқашан ертеңге қайтарады
  assert.deepStrictEqual(X.grade({ box: 1, due: X.day(1), n: 1 }, 2), { box: 1, due: X.day(1), n: 2 });
  assert.deepStrictEqual(X.grade({ box: 4, due: X.day(9), n: 4 }, 1), { box: 4, due: X.day(9), n: 5 });
  assert.deepStrictEqual(X.grade({ box: 4, due: X.day(9), n: 4 }, 0), { box: 1, due: X.day(1), n: 5 });
  assert.deepStrictEqual(X.grade({ box: 1, due: X.day(0), n: 1 }, 2), { box: 2, due: X.day(3), n: 2 });
  assert.deepStrictEqual(X.grade({ box: 2, due: "2999-01-01", n: 2 }, 2), { box: 3, due: X.day(7), n: 3 });
  assert.strictEqual(X.day(3), W.day(3));
});

test("қайталау шолуы: бүгінгісі мен кешіккені, қораптар, жеті күн; бөтен кілт саналмайды", () => {
  const ids = Object.keys(P.terms), t = "2026-03-10", srs = { [ids[0]]: { box: 1, due: "2026-03-08", n: 1 }, [ids[1]]: { box: 2, due: t, n: 2 }, [ids[2]]: { box: 3, due: "2026-03-16", n: 2 }, [ids[3]]: { box: 5, due: "2026-04-09", n: 6 }, "b01-жоқ": { box: 1, due: t, n: 1 } };
  const o = X.overview(P, srs, t);
  assert.deepStrictEqual(o.due, [ids[0], ids[1]]);
  assert.deepStrictEqual(o.box, [1, 1, 1, 0, 1]);
  assert.deepStrictEqual(o.week, [2, 0, 0, 0, 0, 0, 1]);
  assert.deepStrictEqual([o.later, o.next, o.nextN], [1, "2026-03-16", 1]);
  assert.deepStrictEqual(X.overview(P, {}, t).due, []);
});

test("есеп: рұқсат шегіндегі жауап ондық бөлшектің қателігінен құламайды", () => {
  const n = (v, tol) => ({ t: "n", v, tol });
  assert.ok(X.isRight(n(5.1, 0.1), "5,2") && X.isRight(n(5.1, 0.1), "5") && X.isRight(n(0.3, 1e-9), "0,3"));
  assert.ok(!X.isRight(n(5.1, 0.1), "5,21") && !X.isRight(n(144, 1e-9), "144,001"));
});

test("бүлінген дерек: нәтиже мен карточка жазбасы бетті құлатпайды, бөтен мәтін өтпейді", () => {
  for (const x of [null, undefined, 5, "x", [], [1], {}, { n: "көп" }, { n: -1 }]) assert.strictEqual(X.record(P, x), null);
  const evil = "<img src=x onerror=alert(1)>", r = X.record(P, { n: 2, best: evil, last: 900, by: { b01: [5, 3], b02: evil, b03: [1, 0], zz: [1, 2], b04: [evil, 4] }, q: 7, c: { p: 90, r: 9, n: 10, l: 4, d: evil } });
  assert.deepStrictEqual(r, { best: 0, last: 100, n: 2, by: { b01: [3, 3], b04: [0, 4] }, q: [], c: null });
  const c = { p: 90, r: 9, n: 10, l: 4, d: "2026-03-10", m: ["idea"] };
  assert.deepStrictEqual(X.record(P, { n: 1, best: 90, last: 90, c }).c, c);
  assert.strictEqual(X.record(P, { n: 1, c: { ...c, p: 70 } }).c, null, "80%-дан төмен нәтижеге сертификат жоқ");
  const ids = Object.keys(P.terms), t = "2026-03-10", o = X.overview(P, { [ids[0]]: { box: "үш", due: 5 }, [ids[1]]: { box: 99, due: "2026-99-99" }, [ids[2]]: {}, [ids[3]]: null, [ids[4]]: "x" }, t);
  assert.deepStrictEqual([o.due.length, o.box, o.week[0], o.later, o.next, o.nextN], [3, [2, 0, 0, 0, 1], 3, 0, "", 0]);
  for (const bad of [null, [], "x", 3]) assert.deepStrictEqual(X.overview(P, bad, t).due, []);
});

test("теріп жазу: дәл, жазу қатесі, басқа сөз, ағылшыншасы", () => {
  const t = { kk: "аннуитеттік төлем", en: "annuity payment" };
  assert.strictEqual(X.match(t, " Аннуитеттік  төлем. "), 2);
  assert.strictEqual(X.match(t, "ануитеттік төлем"), 1);
  assert.strictEqual(X.match(t, "annuity payment"), 2);
  assert.strictEqual(X.match(t, "сараланған төлем"), 0);
  assert.strictEqual(X.match(t, ""), 0);
  assert.strictEqual(X.match({ kk: "қор", en: "stock" }, "қол"), 0, "қысқа сөзде бір әріп - басқа сөз");
});

test("wingexam.py мен JS-тің көлемі бірдей", () => {
  const m = /QUICK, FULL = (\d+), (\d+)/.exec(fs.readFileSync(path.join(ROOT, "tools/academy/wingexam.py"), "utf8"));
  assert.deepStrictEqual([X.SIZE.q, X.SIZE.f], [+m[1], +m[2]]);
});

// ---------------------------------------------------------------- қате кеткен сұрақ: сабақ тесті (career.js) мен қайталау (ao-wings-exam.js)
const vm = require("vm");
const W = (() => {   // career.js бетсіз: тек таза функциялары алынады
  const window = {}, document = { querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, addEventListener() {}, readyState: "loading", currentScript: null };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "assets/js/career.js"), "utf8"), { window, document, console, localStorage: { getItem: () => null, setItem() {} } });
  return window.AO17Career;
})();
const same = (x) => JSON.parse(JSON.stringify(x));

test("қате сұрақ: ертең, сосын 3 күннен кейін, екінші дұрыс жауаптан соң келмейді; екі файлдың ережесі бірдей", () => {
  for (const f of [X.missed, W.missed]) {
    const m = {};
    assert.strictEqual(f(m, "b01.q1", true), false, "дұрыс жауап жазылмайды");
    assert.deepStrictEqual(m, {});
    f(m, "b01.q1", false);
    assert.deepStrictEqual(same(m), { "b01.q1": { box: 1, due: X.day(1), n: 1 } });
    assert.strictEqual(f(m, "b01.q1", true), false, "кезегі келмей берілген дұрыс жауап есептелмейді");
    m["b01.q1"].due = X.day(0); f(m, "b01.q1", true);
    assert.deepStrictEqual(same(m["b01.q1"]), { box: 2, due: X.day(3), n: 2 });
    m["b01.q1"].due = X.day(-4); f(m, "b01.q1", true);
    assert.deepStrictEqual(same(m["b01.q1"]), { box: 3, due: X.day(0), n: 3 });
    f(m, "b01.q1", true); assert.strictEqual(m["b01.q1"].n, 3);
    f(m, "b01.q1", false);
    assert.deepStrictEqual(same(m["b01.q1"]), { box: 1, due: X.day(1), n: 4 }, "қайта қателессе, қайта оралады");
  }
});

test("қайта келетін сұрақтар: ескісі бірінші, жабылғаны, бүлінгені мен қорда жоғы саналмайды", () => {
  const k = P.items.slice(0, 5).map((x) => x.k), d = X.day(0);
  const m = { [k[0]]: { box: 1, due: d, n: 1 }, [k[1]]: { box: 2, due: X.day(-2), n: 2 }, [k[2]]: { box: 3, due: X.day(-2), n: 3 }, [k[3]]: { box: 1, due: X.day(2), n: 1 }, [k[4]]: "бұзық", "b01.qжоқ": { box: 1, due: d, n: 1 } };
  assert.deepStrictEqual(X.mistakes(P, m, d), { due: [k[1], k[0]], left: 1, next: X.day(2) });
  assert.deepStrictEqual(X.mistakes(P, "бұзық", d), { due: [], left: 0, next: "" });
});

test("тесттегі жаңа сұрақ: барлық академияның әр сабағында жетерлік, дұрысы біреу ғана, кілті қордан табылады", () => {
  let n = 0;
  for (const id of fs.readdirSync(path.join(ROOT, "academy")).filter((x) => fs.existsSync(path.join(ROOT, "academy", x, "bank.js")) && fs.existsSync(path.join(ROOT, "academy", x, "review.html")))) {
    const window = {};
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, "academy", id, "bank.js"), "utf8"), { window });
    const B = same(window.AO17Bank[id]), Q = X.pool(B);
    if (B.lessons.some((L) => L.cards)) continue;   // технология академиясы: тесті зертхана бетінде (tests/e2e/tech-exam.spec.js)
    for (const L of B.lessons) {
      n++;
      L.base.forEach((q) => assert.ok(Q.by[W.qkey(L.id, "b", q[0].replace(/ /g, "\u00a0"))], "беттегі бөлінбейтін бос орын кілтті өзгертпейді"));
      const l = same(W.spares(L)), truth = Object.fromEntries(L.facts.map((f) => [f[0], f[1]]));
      assert.ok(l.length >= 12, `${id}/${L.id}: ${l.length}`);
      assert.deepStrictEqual(l.slice(0, L.quiz.length).map((x) => x.t), L.quiz.map(() => "q"));
      assert.strictEqual(new Set(l.map((x) => x.t + x.s)).size, l.length);
      for (const x of l) {
        assert.ok(Q.by[W.qkey(L.id, x.t, x.s)], `${id}/${L.id}: ${x.q}`);
        assert.strictEqual(x.o.filter((o) => o[1]).length, 1);
        assert.ok(x.o.length >= 3 && new Set(x.o.map((o) => o[0])).size === x.o.length);
        if (x.t === "f") { const r = truth[x.o.find((o) => o[1])[0]]; assert.strictEqual(x.q, r ? "Қай тұжырым рас?" : "Қай тұжырым жалған?"); assert.ok(x.o.filter((o) => !o[1]).every((o) => truth[o[0]] !== r)); }
      }
    }
  }
  assert.ok(n >= 197);
});
