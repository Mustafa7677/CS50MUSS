// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// Жеңіл форматтардың дерегі (tools/academy/winglite.py), зертхана сұрақтарын араластыру (lab3d.py) және тапсырма тестін бүлдірмеу (academy_build.py).
// node --test tests/academy/wings-lite.test.js
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const ROOT = path.join(__dirname, "../..");
const py = (code) => execFileSync("python3", ["-B", "-c", `import sys\nsys.path[:0]=[r'${ROOT}/tools', r'${ROOT}/tools/academy']\n${code}`], { encoding: "utf8", maxBuffer: 1 << 26 }).trim();
const LOGIC = require(path.join(ROOT, "assets/js/ao-wings-games.js")).logic;

const files = [...fs.readdirSync(path.join(ROOT, "assets/data")).filter((f) => /^(math|en|cs)-lite-/.test(f)).map((f) => "assets/data/" + f), "academy/sat/lite.js", "academy/ielts/lite.js",
  ...fs.readdirSync(path.join(ROOT, "academy/3d")).map((d) => `academy/3d/${d}/lite.js`).filter((f) => fs.existsSync(path.join(ROOT, f)))];
const D = files.flatMap((f) => { const w = {}; new Function("window", fs.readFileSync(path.join(ROOT, f), "utf8"))(w); return Object.values(w.AO17Lite).map((d) => Object.assign(d, { f })); });

test("дерек: жауап индексі, қайталанбайтын нұсқа мен кілт, бос не сынық мәтін жоқ", () => {
  assert.ok(files.length >= 60 && D.length > 560, `${files.length} файл, ${D.length} сабақ`);
  for (const d of D) {
    const at = `${d.f} ${d.id}`;
    for (const [q, o, a, w] of d.quiz) { assert.ok(o[a] !== undefined && w.length === o.length && new Set(o).size === o.length, `${at}: ${q}`); }
    assert.equal(new Set(d.cards.map((c) => c[0])).size, d.cards.length, at);
    assert.ok(d.cards.length === 0 || d.cards.length >= 3, at);
    if (d.order) assert.equal(new Set(d.order.s).size, d.order.s.length, at);
    if (d.sort) for (const [, b] of d.sort.items) assert.ok(d.sort.bins[b], at);
    for (const t of d.terms) assert.ok(!t[2].toLowerCase().includes(t[0].toLowerCase()), `${at}: «${t[0]}» сипаттамасы жауабын айтып тұр`);
    const all = JSON.stringify([d.terms, d.facts, d.order, d.sort, d.quiz, d.cards]);
    assert.ok(!/<\/?(?:b|i|p|em|strong|code|span|sub|sup|br|a|div|small|u|li|ul|ol|table|t[drh])(?:\s+[a-z-]+=[^>]*)?>|undefined|\*\*|&[a-z]+;|[—–]/i.test(all.replace(/\$[^$]*\$/g, "")), at);
    if (!d.m) assert.ok(!all.includes("$") && !/\\\\[a-z]{2,}/.test(all), `${at}: формула жүктелмейтін бетте TeX бар`);
  }
});

test("жолақтағы ойын тізімі қозғалтқыштың өз шартымен бірдей", () => {
  const got = JSON.parse(py("import json, winglite as W, academy_build as A, guide_build as G\nprint(json.dumps({r: {k: [W.games(d), W.duel(d)] for k, d in g.items()} for r, g in W.groups(A.load_lessons(), G.load()).items()}))"));
  let n = 0;
  for (const d of D) {
    const pool = LOGIC.duelPool(d).flat().length, t = d.terms.length >= 4;
    const want = [t && "asyq", d.facts.length >= 4 && "baige", d.order && d.order.s.length >= 3 && "keruen", t && "bestas", d.sort && d.sort.items.length >= 4 && "qoi", pool >= 6 && "arqan"].filter(Boolean);
    assert.deepEqual(got[d.f][d.id], [want, pool], `${d.f} ${d.id}`);
    n += want.length;
  }
  assert.ok(n > 900);
});

test("математика: ойын мен карточкадағы әр формуланы KaTeX қатесіз салады", () => {
  const katex = require(path.join(ROOT, "assets/vendor/katex/katex.min.js"));
  let n = 0;
  for (const d of D.filter((x) => x.m)) {
    const walk = (x) => {
      if (Array.isArray(x)) return x.forEach(walk);
      if (typeof x !== "string") return;
      assert.equal((x.match(/\$/g) || []).length % 2, 0, `${d.id}: ${x}`);
      for (const [, tex] of x.matchAll(/\$([^$]+)\$/g)) { n++; assert.doesNotThrow(() => katex.renderToString(tex, { throwOnError: true, strict: "ignore" }), `${d.id}: ${tex}`); }
    };
    walk([d.terms, d.facts, d.quiz, d.cards, d.order ? [d.order.q, d.order.s] : []]);
  }
  assert.ok(n > 3000, String(n));
});

test("сабақтан бөлек тұрғанда да түсінікті: формуладан тыс TeX, жоғалған үтір, «Негіздеме», мәтінсіз қалған сұрақ жоқ", () => {
  for (const d of D) {
    const walk = (x, at) => {
      if (Array.isArray(x)) return x.forEach((y) => walk(y, at));
      if (typeof x !== "string") return;
      assert.ok(!/[\d]\{\}/.test(x), `${at}: ондық үтір жоғалған: ${x}`);
      assert.ok(!/\\[A-Za-z]{2,}|[_^]\{/.test(x.replace(/\$[^$]*\$/g, "")), `${at}: формуладан тыс TeX: ${x}`);
    };
    walk([d.terms, d.facts, d.order ? [d.order.q, d.order.s] : [], d.sort ? d.sort.items : [], d.quiz, d.cards], `${d.f} ${d.id}`);
    for (const t of [...d.terms.map((x) => x[2]), ...d.cards.map((x) => x[3])]) assert.ok(!/^Негіздеме/.test(t), `${d.id}: анықтаманың орнында дәлел тұр: ${t}`);
    for (const [q] of d.quiz) {
      assert.ok(!/^транскрипт|жоспары бойынша|^(?:which choice (?:completes|best states)|as used in)/i.test(q), `${d.id}: мәтінсіз сұрақ: ${q}`);
      if (d.m) assert.ok(/[а-яәғқңөұүһі]{3}/i.test(q.replace(/\$[^$]*\$/g, "")), `${d.id}: сұрағы жоқ формула: ${q}`);
    }
  }
});

test("сүзгі сынық мәтінді өткізбейді, бүтінін өткізеді", () => {
  const r = JSON.parse(py(`import json, winglite as W
bad = ["", "Жауабы:", "а, б,", "«ашық", "(ашық", "<b>x</b>", "**x**", "$x", "\\\\frac12", ", басы жоқ", "x" * 60]
good = ["1 + 1 = 10: 0 жаз, 1 тасы.", "∀a (a R a).", "log(n)", "2 : 3 қатынасы"]
print(json.dumps([[W.ok(t, 2, 200) for t in bad], [W.ok(t, 2, 200) for t in good], W.ok("[0; 1) аралығы $x$", 2, 90, True), W.cut("Бір. Екі $a.b$ бар. Үш.", 18), W.mask("жай сан", "prime number", "Екі бөлгіші бар сан жай сан (prime number) деп аталады.")]))`));
  assert.ok(r[0].every((x) => x === false), JSON.stringify(r[0]));
  assert.ok(r[1].every((x) => x === true), JSON.stringify(r[1]));
  assert.equal(r[2], true);
  assert.equal(r[3], "Бір. Екі $a.b$ бар.");
  assert.equal(r[4], "Екі бөлгіші бар сан [...] деп аталады.");
});

test("lab3d.shuffle: тұрақты, нұсқалары мен дұрыс жауабы сақталады, «Екеуі де» соңында қалады", () => {
  const r = JSON.parse(py(`import json, copy, lab3d as L
q = {"id": "a", "question": "?", "options": ["Екеуі де", "бір", "екі", "үш"], "answer": 1, "explain": "e"}
def run():
    out = []
    for i in range(40):
        c = copy.deepcopy(q); L.shuffle(c, "k%d" % i); out.append(c)
    return out
print(json.dumps([run(), run()]))`));
  assert.deepEqual(r[0], r[1]);
  const pos = new Set();
  for (const q of r[0]) { assert.equal(q.options[q.answer], "бір"); assert.equal(q.options[3], "Екеуі де"); assert.equal(q.id, "a"); assert.equal(q.explain, "e"); pos.add(q.answer); }
  assert.deepEqual([...pos].sort(), [0, 1, 2]);
});

test("шешім тексерілгенде тапсырманың тесті өзгермейді (with_item: ортақ әдепкі тізім)", () => {
  const r = JSON.parse(py(`import json, academy_build as A
L = next(x for x in A.load_lessons() if x["id"].endswith("m07.l04"))
ex = [e for e in [*L["exercises"], *L["assessment"]] if e["type"] == "pycode"]
a = json.dumps(ex, sort_keys=True)
errs = []
for e in ex: A.check_exercise(e, "t", errs)
print(json.dumps([a == json.dumps(ex, sort_keys=True), len(ex), errs]))`));
  assert.ok(r[1] > 0);
  assert.deepEqual([r[0], r[2]], [true, []]);
  const page = fs.readFileSync(path.join(ROOT, "academy/m07/l04.html"), "utf8");
  const data = JSON.parse(page.match(/id="ac-data">([\s\S]*?)<\/script>/)[1]);
  const t = [...data.exercises, ...data.assessment].filter((e) => e.type === "pycode").flatMap((e) => e.tests).filter((x) => Array.isArray(x.args) && Array.isArray(x.args[0]));
  for (const x of t) if (Array.isArray(x.expect)) assert.ok(x.args[0].length <= x.expect.length, JSON.stringify(x));
});
