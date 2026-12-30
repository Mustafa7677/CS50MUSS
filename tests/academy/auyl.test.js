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

// ---------------------------------------------------------------- академия сабақтары
const CAT = (() => { const W = {}; new Function("window", fs.readFileSync(path.join(__dirname, "../..", "assets/js/ao-catalog.js"), "utf8"))(W); return W.AO_CATALOG; })();
const make = (o) => "KZT1." + Buffer.from(JSON.stringify(o)).toString("base64url");
const withCat = (fn) => { A.setCatalog(CAT); try { fn(); } finally { A.setCatalog(null); } };

test("академия кілті тек каталогпен қабылданады: онда жоқ сабақ, бөтен мекенжай, артық белгі өтпейді", () => {
  const code = A.encodeTask({ t: "Идея", k: ["business:b01", "python:week-2"], f: 1 });
  assert.strictEqual(A.needsCatalog(code), true);
  assert.strictEqual(A.needsCatalog(A.encodeTask({ t: "A", k: ["ai:week-1", "x:ai"] })), false);   // CS50 AI курсы, академия емес
  assert.deepStrictEqual(A.decodeTask(code).k, ["python:week-2"]);   // каталог жүктелмей тұрып сенбейміз
  withCat(() => {
    assert.deepStrictEqual(A.decodeTask(code), { v: 1, c: "", t: "Идея", d: "", m: "", k: ["business:b01", "python:week-2"], f: 1 });
    assert.strictEqual(A.decodeTask(make({ v: 1, t: "x", k: ["business:b99", "nope:b01", "business:../../x", "business:b01/x", "constructor:name", "__proto__:x", ["business:b01"], { a: 1 }] })), null);
    assert.strictEqual(A.decodeTask(make({ v: 2, k: ["business:b01"] })), null);
    assert.strictEqual(A.decodeTask(make({ v: 1, k: "business:b01" })), null);
    assert.strictEqual(A.encodeTask({ k: ["business:b99"] }), null);
    assert.strictEqual(A.decodeTask(A.encodeTask({ t: "a", k: ["x:week-1"], f: 1 })).f, undefined);   // лекцияда фильм шарты жоқ
    assert.strictEqual(A.decodeTask(make({ v: 1, k: CAT.academies.flatMap((a) => a.lessons.map((L) => a.id + ":" + L.id)).slice(0, 60) })).k.length, 40);
  });
});

test("ескі код сол күйі оқылады, жаңа код қысқа; бірдей тапсырма екі пішінде де бір рет жазылады", () => {
  const old = make({ v: 1, c: "", t: "A", d: "", m: "", k: ["x:week-1"] }), now = A.encodeTask({ t: "A", k: ["x:week-1"] });
  assert.ok(now.length < old.length);
  assert.deepStrictEqual(A.decodeTask(old), A.decodeTask(now));
  assert.strictEqual(A.addTask([{ code: old, at: 1 }], now).list.length, 1);
});

test("каталогтағы әр сабақтың кілті мен беті бар", () => withCat(() => {
  for (const a of CAT.academies) for (const L of a.lessons) {
    const k = a.id + ":" + L.id;
    assert.ok(A.validKey(k), k);
    assert.ok(fs.existsSync(path.join(__dirname, "../..", A.itemHref(k))), k + ": " + A.itemHref(k));
  }
}));

test("академия сабағының орындалуы: тест, «фильм + тест», 3D зертхана, Code Exam", () => withCat(() => {
  const lab = CAT.academies.find((a) => a.type === "lab"), L = lab.lessons[0], sec = lab.id + ":" + L.id, qs = Array.from({ length: L.q }, (_, i) => "s:" + i);
  const store = { "ao17:business": { lessons: { b01: { quiz: true }, b02: { quiz: "иә" } }, fmt: { w: { b01: { k: 1 } } } }, "ao17:lab3d": { [L.id]: qs.concat("s:predict", "s:contrast") }, "ao17:codeexam": { lessons: { c01: { done_at: 1 } } } };
  const get = (k) => (k in store ? JSON.stringify(store[k]) : null), st = (k, f, films) => A.status(A.decodeTask(A.encodeTask({ k, f })), {}, "", get, films);
  assert.deepStrictEqual(st(["business:b01", "business:b02", sec, "codeexam:c01"]).items.map((x) => x.done), [true, false, true, true]);
  assert.strictEqual(st(["business:b01"], 1).done, 0);                    // фильмі көрілмеген
  assert.strictEqual(st(["business:b01"], 1, () => false).done, 1);       // фильмі жоқ сабақтан фильм талап етілмейді
  store["ao17:business"].fmt.w.b01.f = 1;
  assert.strictEqual(st(["business:b01"], 1).complete, true);
  store["ao17:lab3d"][L.id].splice(0, 1);
  assert.strictEqual(st([sec]).done, 0);
  store["ao17:business"] = "бұзылған";
  assert.strictEqual(st(["business:b01"]).done, 0);
}));

test("академия бумасы: беттері, дауысының дәл мекенжайы, талаппен жүктелетін файлдары, кэштің аты", () => withCat(() => {
  const xml = fs.readFileSync(path.join(__dirname, "../..", "sitemap.xml"), "utf8"), B = "https://s.kz/CS/";
  const pages = A.academyPages("business", xml);
  assert.ok(pages.includes("academy/business/index.html") && pages.includes("academy/business/b12.html") && pages.every((u) => u.startsWith("academy/business/")));
  assert.ok(A.academyPages("security", xml).filter((u) => u.startsWith("academy/3d/")).length >= 30);
  for (const s of CAT.site || []) assert.ok(A.academyPages(s.id, xml).every((u) => fs.existsSync(path.join(__dirname, "../..", u))), s.id);
  const html = '<audio src="../../assets/audio/business/b01.mp3"></audio><script>{"src":"assets/audio/business/b01.mp3?v=3"}</script><p data-src="assets/js/a.js" data-x="lite.js">';
  assert.deepStrictEqual(A.audioOf(html, B), [B + "assets/audio/business/b01.mp3", B + "assets/audio/business/b01.mp3?v=3"]);
  assert.deepStrictEqual(A.lateOf(html, B + "academy/x/a.html", B), [B + "assets/js/a.js", B + "academy/x/lite.js"]);
  assert.deepStrictEqual(A.lateOf('a{background:url("../img/a.svg")} b{src:url(data:x)} c{background:url(https://z.com/a.png)}', B + "assets/css/a.css", B), [B + "assets/img/a.svg"]);
  assert.deepStrictEqual(A.lateOf('s.src = ROOT + "assets/js/ao-wings-games.js"; x("https://z.com/assets/js/q.js")', B + "assets/js/a.js", B), [B + "assets/js/ao-wings-games.js"]);
  assert.deepStrictEqual(["academy/business/b01.html", "assets/js/a.js", "assets/audio/business/b01.mp3?v=3"].map((u) => A.cacheOf("business", u)), ["ao17-pack-a-business", "ao17-pack-base", "ao17-pack-au-business"]);
  const wings = fs.readdirSync(path.join(__dirname, "../../assets/img/wings")).filter((f) => f.endsWith(".svg")).map((f) => "assets/img/wings/" + f).sort();
  assert.deepStrictEqual([...A.FILM].sort(), wings);   // фильмнің әр кейіпкері мен көрінісі бумада
  for (const f of ["komekshi.html", "assets/js/ao-komekshi.js", ...wings]) assert.ok(A.EXTRA("business").includes(f), f);
  assert.deepStrictEqual([A.isShell('<script data-path="lectures/week-0.html" src="../assets/js/ao-gate.js"></script>'), A.isShell("ao-gate.js" + "x".repeat(5000)), A.isShell("<h1>Сабақ</h1>")], [true, false, false]);
  assert.deepStrictEqual([900, 421 * 1024, 3.7 * 1048576, 352 * 1048576].map(A.size), ["1 КБ", "421 КБ", "3,7 МБ", "352 МБ"]);
}));

test("бүлінген дерек: жоқ күн мерзім болмайды, бағытты бұзатын таңбалар алынады, тізімдегі бөгде жазбалар бетті құлатпайды", () => {
  const day = (d) => A.decodeTask(A.encodeTask({ t: "x", d, k: ["x:week-1"] })).d;
  assert.deepStrictEqual(["2026-02-31", "2026-13-01", "2028-02-29", 5].map(day), ["", "", "2028-02-29", ""]);
  assert.strictEqual(A.decodeTask(A.encodeTask({ t: "а\u202eб", k: ["x:week-1"] })).t, "а б");
  const code = A.encodeTask({ t: "x", k: ["x:week-1"] });
  for (const bad of [null, {}, "x", 5]) assert.strictEqual(A.addTask(bad, code).list.length, 1);
  assert.deepStrictEqual(A.addTask([null, 1, {}, "a"], code).list.map((x) => x.code), [code]);
});

const ROOT = path.join(__dirname, "../.."), read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
test("офлайн тізім (sw.js): CORE беттері қолданатын әр css пен js файлы да тізімде", () => {
  const core = new Set([...read("sw.js").split("// Офлайн беті алдымен")[0].matchAll(/"([\w./-]+\.\w+)"/g)].map((m) => m[1])), miss = new Set();
  const pages = [...core].filter((u) => u.endsWith(".html") && fs.existsSync(path.join(ROOT, u)));
  assert.ok(pages.length > 100, "бет саны " + pages.length);
  for (const u of pages) for (const m of read(u).replace(/<!--[\s\S]*?-->/g, "").matchAll(/<(?:script|link)\b[^>]*?(?:src|href)="(?![a-z]+:|\/\/)([^"#?]+\.(?:js|css))[^"]*"/g)) {
    const f = path.posix.normalize(path.posix.join(path.posix.dirname(u), m[1]));
    if (!core.has(f)) miss.add(`${f} (${u})`);
  }
  assert.deepStrictEqual([...miss], []);
});
