// © 2026 AO17 командасы. All Rights Reserved.
// Бота тәлімгер (assets/js/ao-bota-coach.js): Python мен SQL қателеріне бағыттаушы сұрақтар.
// Қате хабарлары Pyodide 0.26 (CPython 3.12) және sql.js шығаратын мәтінмен бірдей.
// node --test tests/academy/coach.test.js
const test = require("node:test");
const assert = require("node:assert");
const path = require("path");
const { execFileSync } = require("child_process");
const C = require(path.join(__dirname, "../..", "assets/js/ao-bota-coach.js"));

const tb = (line, last) => `Traceback (most recent call last):\n  File "<exec>", line ${line}, in <module>\n${last}`;
const py = (code, error, frame) => C.diagnose({ lang: "python", code, error, frame });
const text = (d) => d.steps.map((s) => s.text).join("\n");

test("әр диагноздың үш баспалдағы бар және жауап бірден берілмейді", () => {
  const d = py("count = 0\nprint(cnt)", tb(2, "NameError: name 'cnt' is not defined"));
  assert.deepStrictEqual(d.steps.map((s) => s.k), ["q", "look", "why"]);
  assert.strictEqual(d.kind, "NameError");
  assert.strictEqual(d.line, 2);
  assert.strictEqual(d.src, "print(cnt)");
  assert.ok(!/count/.test(d.steps[0].text), "сұрақта дұрыс атау айтылмайды");
  assert.match(d.steps[1].text, /`count`/);
});

test("NameError: ұқсас атау, кейін берілген мән, тырнақшасыз мәтін, кірістірілген функция", () => {
  assert.match(text(py("total = 5\nprint(Total)", tb(2, "NameError: name 'Total' is not defined"))), /`total`/);
  assert.match(py("print(x)\nx = 3", tb(1, "NameError: name 'x' is not defined")).steps[1].text, /2-жолда/);
  assert.match(py("print(hello)", tb(1, "NameError: name 'hello' is not defined")).steps[1].text, /print\("hello"\)/);
  assert.match(py('n = lenn("abc")', tb(1, "NameError: name 'lenn' is not defined")).steps[1].text, /`len`/);
});

test("TypeError: мәтін + сан, input() ескертуі, айнымалыға берілген кірістірілген атау, None", () => {
  const d = py('age = input("Age: ")\nprint(age + 1)', tb(2, 'TypeError: can only concatenate str (not "int") to str'));
  assert.match(text(d), /input\(\)/);
  assert.match(text(d), /int\(\.\.\.\)/);
  const s = py("list = [1, 2]\nb = list((3, 4))", tb(2, "TypeError: 'list' object is not callable"));
  assert.match(s.steps[1].text, /`list`/);
  assert.match(text(py("x = [3, 1].sort()\nprint(x[0])", tb(2, "TypeError: 'NoneType' object is not subscriptable"))), /sorted/);
});

test("IndexError, KeyError, ZeroDivisionError, ValueError, AttributeError", () => {
  assert.match(text(py("a = [1, 2, 3]\nprint(a[3])", tb(2, "IndexError: list index out of range"))), /len\(x\) - 1/);
  assert.match(text(py('d = {"a": 1}\nprint(d["b"])', tb(2, "KeyError: 'b'"))), /d\.get/);
  assert.match(text(py("print(1 / 0)", tb(1, "ZeroDivisionError: division by zero"))), /if n != 0/);
  assert.match(text(py('n = int("3.5")', tb(1, "ValueError: invalid literal for int() with base 10: '3.5'"))), /float\(\)/);
  assert.match(py("a = []\na.push(1)", tb(2, "AttributeError: 'list' object has no attribute 'push'")).steps[1].text, /`append`/);
  assert.match(py('s = "hi"\ns.uper()', tb(2, "AttributeError: 'str' object has no attribute 'uper'")).steps[1].text, /`upper`/);
});

test("SyntaxError: қос нүкте, = мен ==, print, жабылмаған жақша; IndentationError", () => {
  const syn = (code, line, msg) => py(code, `  File "<exec>", line ${line}\n    ${code.split("\n")[line - 1]}\n    ^\nSyntaxError: ${msg}`);
  assert.match(text(syn("if x > 3\n    print(x)", 1, "expected ':'")), /`:`/);
  assert.match(syn("x = 1\nif x = 1:\n    pass", 2, "invalid syntax. Maybe you meant '==' or ':=' instead of '='?").steps[0].text, /`==`/);
  assert.match(text(syn('print "hi"', 1, "Missing parentheses in call to 'print'. Did you mean print(...)?")), /print\("Сәлем"\)/);
  assert.match(syn('print("a"\nx = 2', 1, "'(' was never closed").steps[1].text, /1-жолда ашылған `\(`/);
  const ind = py("for i in range(3):\nprint(i)", `  File "<exec>", line 2\n    print(i)\n    ^\nIndentationError: expected an indented block after 'for' statement on line 1`);
  assert.strictEqual(ind.kind, "IndentationError");
  assert.match(text(ind), /4 бос орын/);
});

test("белгісіз қате: жалпы сұрақ, хабардың өзі көрсетіледі", () => {
  const d = py("import sys\nsys.exit(2)", tb(2, "SystemExit: 2"));
  assert.strictEqual(d.steps.length, 3);
  assert.match(d.steps[0].text, /SystemExit: 2/);
});

test("айнымалылар кестесі кадрдан алынады, кадр жолы қате жолынан басым", () => {
  const frame = { line: 3, vars: [{ n: "i", v: "3", t: "int" }, { n: "a", v: "[1, 2, 3]", t: "list", len: 3 }] };
  const d = py("a = [1, 2, 3]\nfor i in range(4):\n    print(a[i])", tb(3, "IndexError: list index out of range"), frame);
  assert.strictEqual(d.line, 3);
  assert.strictEqual(d.vars.length, 2);
});

test("SQL: жоқ кесте мен баған, екіұшты баған, синтаксис, толық емес сұрау", () => {
  const tables = { shows: ["id", "title", "year"], ratings: ["show_id", "rating"], people: ["id", "name"] };
  const sql = (code, error) => C.diagnose({ lang: "sql", code, error, tables });
  assert.match(sql("SELECT * FROM show;", "no such table: show").steps[1].text, /`shows`/);
  assert.match(sql("SELECT titel FROM shows;", "no such column: titel").steps[1].text, /`title`/);
  assert.match(sql("SELECT id FROM shows JOIN people ON shows.id = people.id;", "ambiguous column name: id").steps[1].text, /кесте\.id/);
  assert.match(sql("SELECT title year FROM shows WHERE;", 'near ";": syntax error').steps[1].text, /SELECT … FROM/);
  assert.match(sql("SELECT * FROM shows WHERE title = ('Up';", "incomplete input").steps[1].text, /ашылған `\(`/);
});

test("жақша балансы: мәтін мен түсініктеме ішіндегі жақшалар саналмайды", () => {
  assert.strictEqual(C.balance('print("(:")  # )'), "");
  assert.match(C.balance("x = [1, 2\ny = 3"), /1-жолда ашылған `\[`/);
  assert.match(C.balance("x = 1)"), /ашылатын жұбы жоқ/);
});

test("Python көмекшісі: қате кадрындағы айнымалыларды CPython-да дұрыс жинайды", () => {
  const user = "names = ['a', 'b']\nk = 2\nimport math\ndef f(): pass\nprint(names[k])";
  const prog = `${C._pyhelp}
import sys
src = ${JSON.stringify(user)}
try:
    exec(compile(src, "<exec>", "exec"), {})
except Exception:
    sys.last_type, sys.last_value, sys.last_traceback = sys.exc_info()
print(__ao_coach_frame(src))
print(__ao_coach_frame(src))`;
  const out = execFileSync("python3", ["-I", "-c", prog], { encoding: "utf8" }).trim().split("\n");
  const f = JSON.parse(out[0]);
  assert.strictEqual(f.line, 5);
  const names = f.vars.map((v) => v.n).sort();
  assert.deepStrictEqual(names, ["k", "names"], "модуль мен функция кестеге кірмейді");
  assert.strictEqual(f.vars.find((v) => v.n === "names").len, 2);
  assert.strictEqual(out[1], "null", "бір рет оқылған соң sys.last_traceback тазаланады");
});
