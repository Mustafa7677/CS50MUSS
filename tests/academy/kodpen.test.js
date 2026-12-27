// © 2026 AO17 командасы. All Rights Reserved.
// «Кодпен қазақша» (assets/js/ao-kodpen.js, assets/data/kodpen-terms.js): терминдерді мәтіннен табу, жаттығу, сөздіктің дұрыстығы.
// node --test tests/academy/kodpen.test.js
const test = require("node:test");
const assert = require("node:assert");
const path = require("path");
const ROOT = path.join(__dirname, "../..");
global.window = {};
require(path.join(ROOT, "assets/data/kodpen-terms.js"));
const TERMS = global.window.AO17_KODPEN;
const P = require(path.join(ROOT, "assets/js/ao-kodpen.js"));

test("сөздік: әр жолда үш тіл, қазақша термин қайталанбайды, кемінде 100 термин", () => {
  assert.ok(TERMS.length >= 100);
  const seen = new Set();
  for (const t of TERMS) {
    assert.ok(t.kz && t.ru && t.en, JSON.stringify(t));
    assert.match(t.ru, /^[а-яё\- ]+$/i, "орысша: " + t.ru);
    assert.ok(!seen.has(t.kz), "қайталанды: " + t.kz);
    seen.add(t.kz);
  }
});

test("мәтінде жалғау қабылдаған терминді табады, ұзын терминді бірінші алады", () => {
  const find = P.matcher(TERMS);
  const words = (s) => find(s).map((h) => [s.slice(h.start, h.end), h.term.ru]);
  assert.deepStrictEqual(words("Айнымалыға мән береміз, сосын айнымалылар тізімін шығарамыз."),
    [["Айнымалыға", "переменная"], ["мән", "значение"], ["айнымалылар", "переменная"], ["тізімін", "список"]]);
  assert.deepStrictEqual(words("Екілік іздеу ағашында әр түйін"), [["Екілік іздеу ағашында", "двоичное дерево поиска"]]);
  assert.deepStrictEqual(words("екілік іздеу жылдам"), [["екілік іздеу", "двоичный поиск"]]);
});

test("сөздің ортасынан не күнделікті мағынадағы сөзден белгілемейді", () => {
  const find = P.matcher(TERMS);
  assert.deepStrictEqual(find("көмәнді сөз"), [], "сөз ортасындағы «мән» белгіленбейді");
  assert.deepStrictEqual(find("Жауап дұрыс, нәтиже жақсы"), [], "nohl терминдері белгіленбейді");
});

test("жаттығу: 10 сұрақ, 4 түрлі нұсқа, дұрысы ішінде, меңгерілмегендер бірінші", () => {
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const mastered = {}; TERMS.slice(0, TERMS.length - 5).forEach((t) => { mastered[t.kz] = 3; });
  const qs = P.quiz(TERMS, mastered, 10, rnd);
  assert.strictEqual(qs.length, 10);
  for (const q of qs) {
    assert.strictEqual(new Set(q.options).size, 4);
    assert.ok(q.options.includes(q.answer));
  }
  const fresh = TERMS.slice(-5).map((t) => t.kz);
  assert.deepStrictEqual(qs.slice(0, 5).map((q) => q.answer).sort(), fresh.sort());
});

test("жаттығу ағылшынша да: сұрақ ағылшынша термин, нұсқалар қазақша", () => {
  let seed = 3; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const qs = P.quiz(TERMS, {}, 10, rnd, "en");
  for (const q of qs) {
    const t = TERMS.find((x) => x.kz === q.answer);
    assert.strictEqual(q.from, "en");
    assert.strictEqual(q.prompt, t.en);
    const prompts = q.options.map((o) => TERMS.find((x) => x.kz === o).en);
    assert.strictEqual(new Set(prompts).size, 4, "мағынасы бірдей нұсқа жоқ");
  }
  assert.strictEqual(P.quiz(TERMS, {}, 3, rnd)[0].from, "ru", "әдепкі тіл - орысша");
});

test("бағалау: дұрыс жауап +1 (ең көбі 3), қате 0-ге түсіреді", () => {
  const q = { answer: "цикл" };
  let r = P.grade({}, q, "цикл"); r = P.grade(r.mastered, q, "цикл"); r = P.grade(r.mastered, q, "цикл"); r = P.grade(r.mastered, q, "цикл");
  assert.strictEqual(r.mastered["цикл"], 3);
  r = P.grade(r.mastered, q, "функция");
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.mastered["цикл"], 0);
});
