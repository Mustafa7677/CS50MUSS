// © 2026 AO17 командасы. All Rights Reserved.
// Ауыл режимі (assets/js/ao-auyl.js): тапсырма коды, орындалу, интернетсіз жүктеу тізімі.
// node --test tests/academy/auyl.test.js
const test = require("node:test");
const assert = require("node:assert");
const path = require("path");
const fs = require("fs");
const A = require(path.join(__dirname, "../..", "assets/js/ao-auyl.js"));

test("тапсырма коды: кодтау мен қайта оқу, қазақ әріптері сақталады", () => {
  const code = A.encodeTask({ c: "9 Ә сынып", t: "Python: циклдер", d: "2026-12-30", m: "Тестті де орында", k: ["python:week-2", "x:week-3", "x:ai"] });
  assert.match(code, /^KZT1\.[A-Za-z0-9_-]+$/);
  const t = A.decodeTask("https://example.org/index.html#task=" + code);
  assert.deepStrictEqual(t, { v: 1, c: "9 Ә сынып", t: "Python: циклдер", d: "2026-12-30", m: "Тестті де орында", k: ["python:week-2", "x:week-3", "x:ai"] });
});

test("тапсырма коды сырттан келеді: жарамсыз кілт, сілтеме, күн, бос тізім қабылданбайды", () => {
  assert.strictEqual(A.encodeTask({ k: [] }), null);
  const evil = "KZT1." + Buffer.from(JSON.stringify({ v: 1, t: "x", k: ["javascript:alert(1)", "../x:week-1", "python:ai", "zz:week-1"] })).toString("base64url");
  assert.strictEqual(A.decodeTask(evil), null);
  const mixed = "KZT1." + Buffer.from(JSON.stringify({ v: 1, t: "<b>x</b>", d: "ертең", k: ["sql:week-1", "sql:week-1", "bad"] })).toString("base64url");
  assert.deepStrictEqual(A.decodeTask(mixed), { v: 1, c: "", t: "<b>x</b>", d: "", m: "", k: ["sql:week-1"] });
  assert.strictEqual(A.decodeTask("KZT1.@@@"), null);
  assert.strictEqual(A.decodeTask("KZ1.abc"), null);
});

test("сабақ сілтемесі мен прогресс кілті курс бойынша дұрыс", () => {
  assert.strictEqual(A.itemHref("x:week-3"), "lectures/week-3.html");
  assert.strictEqual(A.itemHref("x:ai"), "lectures/ai.html");
  assert.strictEqual(A.itemHref("math:week-40"), "math/lectures/week-40.html");
  assert.strictEqual(A.progressId("x:week-3"), "week-3");
  assert.strictEqual(A.progressId("python:week-2"), "python:week-2");
  for (const k of ["x:week-0", "x:ai", "python:week-9", "sql:week-6", "cpp:week-7", "en:week-47", "math:week-161"]) {
    assert.ok(fs.existsSync(path.join(__dirname, "../..", A.itemHref(k))), k + " беті бар");
  }
});

test("орындалу оқылған лекциялардан есептеледі, мерзімі өтсе белгіленеді", () => {
  const t = A.decodeTask(A.encodeTask({ t: "A", d: "2026-12-20", k: ["x:week-1", "python:week-0"] }));
  const s = A.status(t, { "week-1": true }, "2026-12-26");
  assert.strictEqual(s.done, 1);
  assert.strictEqual(s.total, 2);
  assert.strictEqual(s.late, true);
  assert.strictEqual(A.status(t, { "week-1": true, "python:week-0": true }, "2026-12-26").late, false);
});

test("тапсырмалар тізімі: бірдей код қайталанбайды, жаңасы басында", () => {
  const c1 = A.encodeTask({ t: "A", k: ["x:week-1"] }), c2 = A.encodeTask({ t: "B", k: ["x:week-2"] });
  let r = A.addTask([], c1); r = A.addTask(r.list, c2); r = A.addTask(r.list, c1);
  assert.deepStrictEqual(r.list.map((x) => A.decodeTask(x.code).t), ["A", "B"]);
  assert.strictEqual(A.addTask(r.list, "қате").added, false);
});

test("интернетсіз жүктеу: sitemap жолдары және беттің өз файлдары", () => {
  const xml = fs.readFileSync(path.join(__dirname, "../..", "sitemap.xml"), "utf8");
  const all = A.packUrls(xml, ""), acad = A.packUrls(xml, "academy/");
  assert.ok(all.length > 500 && acad.length > 100 && acad.every((u) => u.startsWith("academy/")));
  assert.ok(all.every((u) => !/^[a-z]+:/i.test(u)));
  const html = '<script src="../assets/js/main.js"></script><link rel="stylesheet" href="../assets/css/style.css"><link rel="canonical" href="x.html">' +
    '<img src="../assets/img/bota.svg"><script src="https://cdn.example.com/a.js"></script><source src="../film/a.mp4">';
  assert.deepStrictEqual(A.assetsOf(html, "https://s.kz/CS/academy/a.html", "https://s.kz/CS/"),
    ["https://s.kz/CS/assets/js/main.js", "https://s.kz/CS/assets/css/style.css", "https://s.kz/CS/assets/img/bota.svg"]);
});
