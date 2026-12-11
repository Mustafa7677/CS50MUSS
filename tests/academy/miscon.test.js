// © 2026 AO17 командасы. All Rights Reserved.
// AO17 Misconception Engine (assets/js/ao-miscon.js): жиі қате түсініктерді тану, каталогтың дұрыстығы, сабақ сілтемелері.
// Мысалдар нақты сабақтардағы есептерден алынған (math/lectures/week-158, 160, 161, week-1).
// node --test tests/academy/miscon.test.js
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "../..");
const M = require(path.join(ROOT, "assets/js/math-course.js"));
const MC = require(path.join(ROOT, "assets/js/ao-miscon.js"));

const dm = (o) => MC.diagnoseMath(Object.assign({ M }, o));
const id = (o) => { const d = dm(o); return d ? d.id : null; };
const num = (q, user, correct) => id({ type: "num", q, user, correct });

test("бөлшектер: «алым+алым, бөлім+бөлім», ортақ бөлім, бөлу, бүтінге көбейту, аралас сан", () => {
  assert.strictEqual(num("$\\frac12+\\frac13$", "2/5", "5/6"), "frac-add-across");
  assert.strictEqual(num("$\\frac34+\\frac56$", "8/10", "19/12"), "frac-add-across");
  assert.strictEqual(num("$\\frac78-\\frac14$", "6/4", "5/8"), "frac-add-across");
  assert.strictEqual(num("$\\frac12+\\frac13$", "2/6", "5/6"), "frac-no-scale");
  assert.strictEqual(num("$\\frac34+\\frac56$", "8/12", "19/12"), "frac-no-scale");
  assert.strictEqual(num("$\\frac34:\\frac38$", "9/32", 2), "frac-div");
  assert.strictEqual(num("$\\frac34:\\frac38$", "1/2", 2), "frac-div"); // бірінші бөлшек төңкерілді: 4/3 · 3/8
  assert.strictEqual(num("$3:\\frac12$", "3/2", 6), "frac-div");
  assert.strictEqual(num("$3\\cdot\\frac25$", "6/15", "6/5"), "frac-whole-mul");
  assert.strictEqual(num("$2\\frac34$", "10/4", "11/4"), "mixed-number"); // (2·3 + 4)/4 - сабақтағы «жиі қате»
  assert.strictEqual(num("$3\\frac25$", "5/5", "17/5"), "mixed-number"); // (3 + 2)/5
});

test("түбір, дәреже, таңба, амалдар реті", () => {
  assert.strictEqual(num("$\\sqrt{(-4)^2}$", "-4", 4), "sqrt-abs");
  assert.strictEqual(num("$\\sqrt{9+16}$", "7", 5), "sqrt-sum");
  assert.strictEqual(num("$-3^2$", "9", -9), "neg-power");
  assert.strictEqual(num("$(-3)^2$", "-9", 9), "neg-power");
  assert.strictEqual(num("$2^3$", "6", 8), "pow-mul");
  assert.strictEqual(num("$2^3\\cdot2^4$", "4096", 128), "pow-prod");
  assert.strictEqual(num("$5^0$", "0", 1), "zero-pow");
  assert.strictEqual(num("$5-(-2)$", "3", 7), "minus-minus");
  assert.strictEqual(num("$2+3\\cdot4$", "20", 14), "order-ops");
  assert.strictEqual(num("$10-6:2$", "2", 7), "order-ops");
  assert.strictEqual(num("$(-3)\\cdot(-4)$", "-12", 12), "sign-lost");
});

test("өрнектер (expr), ақиқат/жалған (tf) және таңдау (choice)", () => {
  assert.strictEqual(id({ type: "expr", q: "Жақшаны ашыңыз: $(x+3)^2$", user: "x^2+9", correct: "x^2+6x+9" }), "square-of-sum");
  assert.strictEqual(id({ type: "expr", q: "$(2x-1)^2$", user: "4x^2-1", correct: "4x^2-4x+1" }), "square-of-sum");
  assert.strictEqual(id({ type: "expr", q: "Ықшамдаңыз: $\\sqrt{x^2}$", user: "x", correct: "abs(x)" }), "sqrt-abs");
  assert.strictEqual(id({ type: "tf", q: "$(a+b)^2=a^2+b^2$ барлық $a$, $b$ үшін орындалады.", user: "1", correct: false }), "square-of-sum");
  assert.strictEqual(id({ type: "tf", q: "$\\sqrt{9+16}=\\sqrt9+\\sqrt{16}$", user: "1", correct: false }), "sqrt-sum");
  assert.strictEqual(id({ type: "tf", q: "$-3^2=9$", user: "1", correct: false }), "neg-power");
  assert.strictEqual(id({ type: "choice", q: "$\\frac12+\\frac13=?$", user: "$\\frac25$", correct: "$\\frac56$" }), "frac-add-across");
});

test("диагноз жоқ: дұрыс жауап, кездейсоқ қате, оқылмаған есеп, жауаппен сәйкес келмейтін есеп мәтіні", () => {
  assert.strictEqual(num("$\\frac12+\\frac13$", "5/6", "5/6"), null);
  assert.strictEqual(num("$\\frac12+\\frac13$", "1", "5/6"), null);
  assert.strictEqual(num("$\\frac12+\\frac13$", "", "5/6"), null);
  assert.strictEqual(num("Пицца туралы есеп", "2/5", "5/6"), null);
  // есеп мәтіні жауапқа сәйкес келмесе (мысалы, мәтін тек бір бөлігін көрсетеді), диагноз берілмейді
  assert.strictEqual(num("$\\frac12+\\frac13$", "2/5", "1"), null);
  assert.strictEqual(id({ type: "tf", q: "$-3^2=9$", user: "0", correct: false }), null);
  assert.strictEqual(id({ type: "expr", q: "$(x+3)^2$", user: "x^2+6x+9", correct: "x^2+6x+9" }), null);
});

test("есепте берілген қате жауаптар (item.mis) бірінші тексеріледі", () => {
  assert.strictEqual(id({ type: "num", q: "Мәтінді есеп", user: "2/5", correct: "5/6", mis: [{ a: "2/5", m: "frac-add-across" }] }), "frac-add-across");
});

test("түсіндірмеге арналған жолдар оқылатын түрде", () => {
  const d = dm({ type: "num", q: "$\\frac12+\\frac13$", user: "2/5", correct: "5/6" });
  assert.strictEqual(d.from, "1/2 + 1/3");
  assert.strictEqual(d.to, "(1 + 1)/(2 + 3)");
  assert.strictEqual(dm({ type: "num", q: "$\\sqrt{(-4)^2}$", user: "-4", correct: 4 }).to, "−4");
});

test("код: шексіз цикл, шекарадан шығу, рекурсия, нөлге бөлу, бүтін бөлу, float, бір қадам", () => {
  const dc = (o) => { const d = MC.diagnoseCode(o); return d ? d.id : null; };
  assert.strictEqual(dc({ verdict: "TLE", msg: "Операция шегі асты (100000): шексіз цикл не тым баяу алгоритм", lang: "cpp" }), "code-infinite-loop");
  assert.strictEqual(dc({ verdict: "RE", msg: "TimeoutError: бағдарлама тым ұзақ орындалды (шексіз цикл?)", lang: "python" }), "code-infinite-loop");
  assert.strictEqual(dc({ verdict: "RE", msg: "Массив шекарасынан шығу: a[3], ал өлшемі 3 (undefined behavior)", lang: "cpp" }), "code-index-bounds");
  assert.strictEqual(dc({ verdict: "RE", msg: "IndexError: list index out of range", lang: "python" }), "code-index-bounds");
  assert.strictEqual(dc({ verdict: "RE", msg: "Стек толып кетті (stack overflow): рекурсия тоқтамайды не тым терең", lang: "cpp" }), "code-recursion-base");
  assert.strictEqual(dc({ verdict: "RE", msg: "RecursionError: maximum recursion depth exceeded", lang: "python" }), "code-recursion-base");
  assert.strictEqual(dc({ verdict: "RE", msg: "ZeroDivisionError: division by zero", lang: "python" }), "code-zero-div");
  assert.strictEqual(dc({ verdict: "RE", msg: "java.lang.ArithmeticException: / by zero", lang: "java" }), "code-zero-div");
  assert.strictEqual(dc({ verdict: "WA", expected: "3.5", got: "3", lang: "cpp" }), "code-int-division");
  assert.strictEqual(dc({ verdict: "WA", expected: "Орташа: 2.5", got: "Орташа: 2", lang: "java" }), "code-int-division");
  assert.strictEqual(dc({ verdict: "WA", expected: "3", got: "3.0", lang: "python" }), "code-float-division");
  assert.strictEqual(dc({ verdict: "WA", expected: "3", got: "3.0", lang: "cpp" }), null);
  assert.strictEqual(dc({ verdict: "WA", expected: "10", got: "9", lang: "cpp" }), "code-off-by-one");
  assert.strictEqual(dc({ verdict: "WA", expected: "1\n2\n3", got: "1\n2\n3\n4", lang: "python" }), "code-off-by-one");
  assert.strictEqual(dc({ verdict: "WA", expected: "hello", got: "world", lang: "python" }), null);
  assert.strictEqual(dc({ verdict: "WA", expected: "10", got: "7", lang: "cpp" }), null);
  assert.strictEqual(MC.diagnoseCode({ verdict: "TLE", lang: "cpp" }).sure, false);
});

// ---- каталогтың өзін тексеру: әр сұрақтың «дұрыс» нұсқасы шынымен дұрыс, «қате түсінік» нұсқасы - сол қатенің нәтижесі
const ev = (s) => M.evalNumber(String(s).replace(/[−]/g, "-").replace(/·/g, "*").replace(/\s+/g, ""));
test("математика каталогының тексеру сұрақтары есептеп тексерілді", () => {
  const C = MC.CATALOG;
  const eq = (a, b) => Math.abs(a - b) < 1e-9;
  const cases = {
    "frac-add-across": [1 / 2 + 1 / 2, (1 + 1) / (2 + 2)],
    "frac-no-scale": [(1 / 3) * 6, 1], // 1/3 = ?/6: алым 2; қате нұсқа - алымды өзгертпеу (1/6)
    "frac-div": [2 / (1 / 4), 2 * (1 / 4)],
    "frac-whole-mul": [3 * (2 / 5), (3 * 2) / (3 * 5)],
    "mixed-number": [3 + 1 / 2, (3 * 1 + 2) / 2],
    "sqrt-abs": [Math.sqrt((-4) ** 2), -4],
    "sqrt-sum": [Math.sqrt(36 + 64), Math.sqrt(36) + Math.sqrt(64)],
    "neg-power": [-(2 ** 2), (-2) ** 2],
    "pow-mul": [5 ** 2, 5 * 2],
    "zero-pow": [7 ** 0, 0],
    "minus-minus": [-3 - -5, -3 - 5],
    "order-ops": [10 - 6 / 2, (10 - 6) / 2],
    "sign-lost": [(-3) * (-4), -12]
  };
  for (const [k, [good, bad]] of Object.entries(cases)) {
    const c = C[k].check;
    if (k === "frac-no-scale") { assert.strictEqual(c.o[c.a], "2/6"); assert.strictEqual(c.o[c.mis], "1/6"); continue; }
    assert.ok(eq(ev(c.o[c.a]), good), k + ": дұрыс нұсқа " + c.o[c.a]);
    assert.ok(eq(ev(c.o[c.mis]), bad), k + ": қате түсінік нұсқасы " + c.o[c.mis]);
  }
  // мәтіндік нұсқалар
  assert.strictEqual(C["pow-prod"].check.o[C["pow-prod"].check.a], "2⁵ = 32");
  assert.ok(eq(2 ** 2 * 2 ** 3, 32) && eq(2 ** (2 * 3), 64));
  const sq = C["square-of-sum"].check;
  assert.ok(M.equivalent(sq.o[sq.a].replace(/²/g, "^2").replace(/\s/g, ""), "(x+1)^2"));
  assert.ok(M.equivalent(sq.o[sq.mis].replace(/²/g, "^2").replace(/\s/g, ""), "x^2+1^2"));
});

test("каталог құрылымы: әр жазбада атау, түсіндірме, сұрақ, нұсқалар және сабақ бар", () => {
  for (const [k, e] of Object.entries(MC.CATALOG)) {
    assert.ok(e.area === "math" || e.area === "code", k);
    assert.ok(e.title && e.why && e.why.length > 40, k + ": түсіндірме");
    const c = e.check;
    assert.ok(c && c.q && Array.isArray(c.o) && c.o.length >= 2, k + ": сұрақ");
    assert.ok(Number.isInteger(c.a) && Number.isInteger(c.mis) && c.a !== c.mis && c.o[c.a] && c.o[c.mis], k + ": a/mis");
    assert.ok(e.lesson, k + ": сабақ");
  }
});

test("сабақ сілтемелері бар бетке және бар бөлімге апарады", () => {
  const hrefs = [];
  for (const e of Object.values(MC.CATALOG)) {
    if (e.lesson.h) hrefs.push(e.lesson.h);
    else for (const l of Object.values(e.lesson)) hrefs.push(l.h);
  }
  for (const h of new Set(hrefs)) {
    const [file, anchor] = h.split("#");
    const p = path.join(ROOT, file);
    assert.ok(fs.existsSync(p), "файл жоқ: " + file);
    assert.ok(anchor, "бөлім көрсетілмеген: " + h);
    assert.ok(fs.readFileSync(p, "utf8").includes(`id="${anchor}"`), "бөлім жоқ: " + h);
  }
});

test("код сұрақтарының жауаптары: Python бөлуі, range, цикл", () => {
  assert.strictEqual(Math.floor(7 / 2), 3); // 7 // 2
  assert.strictEqual([1, 2, 3, 4].length, 4); // range(1, 5)
  // while n != 0: n -= 2, n = 5 -> 5, 3, 1, -1, ... нөлге ешқашан тең болмайды
  let n = 5, hit = false;
  for (let i = 0; i < 100; i++) { if (n === 0) { hit = true; break; } n -= 2; }
  assert.strictEqual(hit, false);
  const c = MC.CATALOG["code-infinite-loop"].check;
  assert.match(c.o[c.a], /^Жоқ/);
});

test("кез келген сабақтың есептерінде қате-позитив жоқ: дұрыс жауапқа ешқашан диагноз берілмейді", () => {
  const dir = path.join(ROOT, "math/lectures");
  let n = 0;
  for (const f of ["week-158.html", "week-160.html", "week-161.html", "week-1.html"]) {
    const html = fs.readFileSync(path.join(dir, f), "utf8");
    const re = /<div class="math-ex[^"]*" data-type="(num|expr)"[^>]*>[\s\S]*?<script type="application\/json" class="math-ex-data">([\s\S]*?)<\/script>/g;
    let m;
    while ((m = re.exec(html))) {
      const data = JSON.parse(m[2]);
      for (const it of data.items || []) {
        if (it.a == null || it.eq) continue;
        assert.strictEqual(dm({ type: m[1], q: it.q, user: String(it.a), correct: it.a, vars: it.vars }), null, f + ": " + it.q);
        n++;
      }
    }
  }
  assert.ok(n > 20, "тексерілген есептер саны: " + n);
});

// ---- карточка: шағын жалған DOM-мен (браузерсіз) тексеру
function fakeDom() {
  const byId = {};
  class N {
    constructor(tag) { this.tag = tag; this.attrs = {}; this.kids = []; this.parentNode = null; this.listeners = {}; this._text = ""; this.disabled = false;
      const self = this; this.classList = { set: new Set(), add(c) { this.set.add(c); }, remove(c) { this.set.delete(c); }, contains(c) { return this.set.has(c); } };
      Object.defineProperty(this, "className", { get() { return [...self.classList.set].join(" "); }, set(v) { self.classList.set = new Set(String(v).split(/\s+/).filter(Boolean)); } }); }
    set textContent(v) { this._text = String(v); this.kids = []; }
    get textContent() { return this._text + this.kids.map((k) => k.textContent).join(""); }
    setAttribute(k, v) { this.attrs[k] = String(v); if (k === "id") byId[v] = this; if (k === "class") this.className = v; }
    getAttribute(k) { return this.attrs[k]; }
    appendChild(c) { c.parentNode = this; this.kids.push(c); return c; }
    insertBefore(c, ref) { c.parentNode = this; const i = ref ? this.kids.indexOf(ref) : -1; if (i < 0) this.kids.push(c); else this.kids.splice(i, 0, c); return c; }
    get nextSibling() { const p = this.parentNode; if (!p) return null; return p.kids[p.kids.indexOf(this) + 1] || null; }
    remove() { if (this.parentNode) this.parentNode.kids.splice(this.parentNode.kids.indexOf(this), 1); this.parentNode = null; }
    addEventListener(t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); }
    click() { (this.listeners.click || []).forEach((f) => f({})); }
    all(pred, out = []) { this.kids.forEach((k) => { if (pred(k)) out.push(k); k.all(pred, out); }); return out; }
  }
  const text = (t) => { const n = new N("#text"); n._text = t; return n; };
  const head = new N("head"), body = new N("body");
  const document = { head, body, scripts: [], currentScript: { src: "https://site.example/CS50MUSS/assets/js/ao-miscon.js" },
    createElement: (t) => new N(t), createTextNode: text, getElementById: (id) => byId[id] || null };
  return { document, body, N };
}
test("карточка: себебі, тексеру сұрағы, қайталау сабағы; қате түсінікті таңдаса - дәптерге жазылады", () => {
  const vm = require("vm");
  const { document, body } = fakeDom();
  const notes = [];
  const window = { AO17Tutor: { note: (skill, o) => { notes.push({ skill, o }); return true; } } };
  const ctx = { window, document, Object, Array, String, Number, Math, JSON, RegExp, isFinite, Set };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "assets/js/ao-miscon.js"), "utf8"), ctx);
  const A = window.AO17Miscon;
  const fb = body.appendChild(document.createElement("div"));
  const d = A.diagnoseMath({ M, type: "num", q: "$\\frac12+\\frac13$", user: "2/5", correct: "5/6" });
  const card = A.mount(fb, d, { item: "1/2 + 1/3" });
  assert.strictEqual(body.kids[1], card, "карточка жауаптың астында");
  assert.strictEqual(card.attrs["data-miscon"], "frac-add-across");
  assert.match(card.textContent, /Бөлшектерді «алым \+ алым, бөлім \+ бөлім» деп қосу/);
  assert.match(card.textContent, /1\/2 \+ 1\/3 → \(1 \+ 1\)\/\(2 \+ 3\)/);
  const link = card.all((n) => n.tag === "a")[0];
  assert.strictEqual(link.attrs.href, "https://site.example/CS50MUSS/math/lectures/week-158.html#mistakes");
  const btns = card.all((n) => n.tag === "button");
  assert.deepStrictEqual(btns.map((b) => b.textContent), ["2/4", "1", "1/4"]);
  btns[0].click(); // қате түсінік нұсқасы
  assert.ok(btns.every((b) => b.disabled));
  assert.ok(btns[1].classList.contains("ok") && btns[0].classList.contains("bad"));
  const res = card.all((n) => n.classList && n.classList.contains("mc-res"))[0];
  assert.match(res.textContent, /^Иә, дәл осы қате түсінік\. Дұрыс жауабы: 1\./);
  assert.match(res.textContent, /«Қателер дәптеріне» жазылды/);
  assert.strictEqual(notes.length, 1);
  assert.strictEqual(notes[0].skill, "miscon.frac-add-across");
  assert.strictEqual(notes[0].o.url, link.attrs.href);
  // қайта тексеру: ескі карточка алынады, жаңасы біреу ғана
  const card2 = A.mount(fb, d, {});
  assert.strictEqual(body.kids.filter((k) => k.classList.contains("mc-card")).length, 1);
  card2.all((n) => n.tag === "button")[1].click(); // дұрыс нұсқа - дәптерге жазылмайды
  assert.strictEqual(notes.length, 1);
  A.clear(fb);
  assert.strictEqual(body.kids.length, 1);
  // код: тілге сай мысал мен сабақ
  const dc = A.diagnoseCode({ verdict: "RE", msg: "IndexError: list index out of range", lang: "python" });
  const c3 = A.mount(fb, dc, {});
  assert.match(c3.all((n) => n.tag === "a")[0].attrs.href, /python\/lectures\/week-2\.html#lists$/);
  const dl = A.diagnoseCode({ verdict: "TLE", lang: "java" });
  const c4 = A.mount(fb, dl, {});
  assert.match(c4.textContent, /^Мүмкін себебі/);
  assert.match(c4.all((n) => n.tag === "code")[0].textContent, /while \(n != 0\)/);
});
