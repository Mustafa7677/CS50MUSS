// © 2026 AO17 командасы. All Rights Reserved.
// Код оқушысы (assets/js/ao-a11y.js): жол бөлу, шегініс, белгілерді сөзбен айту.
// node --test tests/academy/a11y.test.js
const test = require("node:test");
const assert = require("node:assert");
const { lineText, splitLines, indentOf, sayCode } = require("../../assets/js/ao-a11y.js");

test("жолдарға бөледі, соңғы бос жолдар оқылмайды", () => {
  assert.deepStrictEqual(splitLines("a\r\nb\n\n\n"), ["a", "b"]);
  assert.deepStrictEqual(splitLines(""), [""]);
  assert.deepStrictEqual(splitLines("x\n\ny"), ["x", "", "y"]);
});

test("шегініс: бос орын мен tab (4 бағанға дейін)", () => {
  assert.strictEqual(indentOf("    x"), 4);
  assert.strictEqual(indentOf("\tx"), 4);
  assert.strictEqual(indentOf("  \tx"), 4);
  assert.strictEqual(indentOf("x"), 0);
});

test("ұзын белгілер бірінші танылады", () => {
  assert.strictEqual(sayCode("a == b"), "a тең-тең b");
  assert.strictEqual(sayCode("a != b"), "a тең емес b");
  assert.strictEqual(sayCode("x <= 10"), "x кіші-тең 10");
  assert.strictEqual(sayCode("i++;"), "i плюс-плюс нүктелі үтір");
  assert.strictEqual(sayCode("a && b || c"), "a және b немесе c");
});

test("Python жолы: жақша, қос нүкте, snake_case", () => {
  assert.strictEqual(sayCode("def my_func(x):"), "def my астын сызу func ашу жақша x жабу жақша қос нүкте");
  assert.strictEqual(sayCode('print("Сәлем", i)'), "print ашу жақша тырнақша Сәлем тырнақша үтір i жабу жақша");
});

test("жол мәтіні: нөмір, шегініс, ішке кірді / сыртқа шықты", () => {
  assert.strictEqual(lineText("for i in range(3):", 1, 2, {}, null), "1-жол, барлығы 2. for i in range ашу жақша 3 жабу жақша қос нүкте.");
  assert.strictEqual(lineText("    print(i)", 2, 2, {}, 0), "2-жол, барлығы 2. шегініс 4 бос орын. ішке кірді. print ашу жақша i жабу жақша.");
  assert.strictEqual(lineText("print(i)", 3, 3, {}, 4), "3-жол, барлығы 3. сыртқа шықты. print ашу жақша i жабу жақша.");
  assert.strictEqual(lineText("   ", 4, 5, {}, 4), "4-жол, барлығы 5. Бос жол.");
});

test("белгілерді сөзбен айтпау режимі кодты өз күйінде береді", () => {
  assert.strictEqual(lineText("  x = (a+b)", 1, 1, { words: false }, null), "1-жол, барлығы 1. шегініс 2 бос орын. x = (a+b).");
});

test("C жолы мен түсініктеме", () => {
  assert.strictEqual(sayCode("int main(void) { // басы"), "int main ашу жақша void жабу жақша ашу фигуралы жақша қос қиғаш басы");
  assert.strictEqual(sayCode("printf(\"%i\\n\", x);"), "printf ашу жақша тырнақша пайыз i кері қиғаш n тырнақша үтір x жабу жақша нүктелі үтір");
});
