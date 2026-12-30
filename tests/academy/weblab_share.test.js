// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды.
// «Бөліс» (assets/js/ao-weblab-share.js): жобаны сілтемеге айналдыру және қайта ашу. Тәуелсіз салыстыру - node-тың zlib кітапханасы.
// node --test tests/academy/weblab_share.test.js
const test = require("node:test");
const assert = require("node:assert");
const zlib = require("node:zlib");
const crypto = require("node:crypto");
const path = require("node:path");
const S = require(path.join(__dirname, "../../assets/js/ao-weblab-share.js"));

// қайталанатын кездейсоқ сандар
const rng = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rand = rng(17), int = (n) => Math.floor(rand() * n);
const noise = (n, top = 256) => Uint8Array.from({ length: n }, () => int(top));
const same = (a, b, m) => assert.ok(Buffer.from(a).equals(Buffer.from(b)), m || "байттар басқа");
const fails = (f, codes, m) => { try { f(); } catch (e) { assert.ok(codes.includes(e.code), `${m || ""} күтпеген қате: ${e.code || e.stack}`); assert.match(e.message, /[а-яәіңғүұқөһ]/i); return e.code; } assert.fail((m || "") + " қате болуы керек еді"); };

const HTML = `<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="utf-8">
  <title>Ауыл мерекесі</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <h1>Ауыл мерекесі 🎉 👩‍🌾 «Наурыз»</h1>
  <p>Ән, күй, көкпар; "тырнақша" &amp; 'дәйекше' \\ кері сызық\tтабуляция</p>
  <script>
    const s = "<\/script><script>alert(1)<\/script>", t = \`\${1 + 1}\`;
    console.log("</script>", s);
  </script>
</body>
</html>
`;
const CSS = "body { margin: 0; font-family: system-ui, sans-serif; }\n.card::before { content: \"\\201C ✓\"; }\r\n/* соңы бос жол */\n\n";
const FAIR = { t: "Ауыл мерекесі", k: "web", f: [["index.html", HTML], ["style.css", CSS], ["js/app.js", "// Әлем\nconst қала = 'Ақтөбе';\n"]] };
const view = (p) => ({ t: p.t, k: p.k, v: p.v || "", d: p.d || "", f: p.f });
const LINK = "https://example.org/webdev/zhumys.html";

test("base64url: node-тың Buffer нәтижесімен бірдей, әр ұзындықта", () => {
  for (let n = 0; n < 70; n++) { const b = noise(n), s = S.b64(b); assert.strictEqual(s, Buffer.from(b).toString("base64url")); same(S.unb64(s), b); }
  fails(() => S.unb64("ab+d"), ["data"]);
  fails(() => S.unb64("abcde"), ["cut"]);
  fails(() => S.unb64("абвг"), ["data"]);
});

test("41 таңбалы жазу: кері оқылады, QR-дың «әріп пен сан» режиміне және сілтеменің # бөлігіне сай", () => {
  for (let n = 1; n < 90; n++) {
    const b = n === 1 ? Uint8Array.of(255) : noise(n), s = S.b41(b);
    same(S.unb41(s), b);
    assert.match(s, /^[0-9A-Z$*\-/:]+E$/);
    assert.strictEqual(new URL("https://a.b/#P=2." + s).hash, "#P=2." + s);
    assert.strictEqual(decodeURIComponent(s), s);
  }
  same(S.unb41(S.b41(Uint8Array.of(255, 255, 0, 0, 255, 255))), Uint8Array.of(255, 255, 0, 0, 255, 255));
  const s = S.b41(noise(40));
  for (let i = 1; i < s.length; i++) if (s[i - 1] !== "E") fails(() => S.unb41(s.slice(0, i)), ["cut"], "қиылған орны " + i);
  fails(() => S.unb41("::::::E"), ["data"]);
  fails(() => S.unb41("ab0E"), ["data"]);
});

test("CRC-32: белгілі мән және бөліп есептеу", () => {
  assert.strictEqual(S.crc32(Buffer.from("123456789")), 0xcbf43926);
  assert.strictEqual(S.crc32(new Uint8Array(0)), 0);
  const b = noise(1000);
  assert.strictEqual(S.crc32(b.subarray(400), S.crc32(b.subarray(0, 400))), S.crc32(b));
  if (zlib.crc32) for (let n = 0; n < 50; n++) { const x = noise(n * 7); assert.strictEqual(S.crc32(x), zlib.crc32(x)); }
});

// ---------------------------------------------------------------- қысу мен ашу
const SAMPLES = () => {
  const words = "және үшін бар бет код тег элемент <p> </p> { color: red; } const let => ;\n".split(" ");
  const out = [new Uint8Array(0), Uint8Array.of(0), Uint8Array.of(7, 7), Buffer.from("aaa"), Buffer.from("a".repeat(5000)), Buffer.from("ab".repeat(3000)), noise(1), noise(300), noise(70000), noise(5000, 3), Buffer.from(HTML + CSS), Buffer.from(HTML.repeat(40))];
  for (let i = 0; i < 25; i++) out.push(Buffer.from(Array.from({ length: 1 + int(900) }, () => words[int(words.length)]).join(rand() < 0.5 ? " " : "")));
  out.push(Buffer.from(Array.from({ length: 60000 }, () => words[int(words.length)]).join(" ")));
  return out;
};
test("өз қысқышымыз: zlib дұрыс ашады (кәдімгі және «best» жолы)", () => {
  SAMPLES().forEach((b, i) => {
    const z = S.deflate(b);
    same(zlib.inflateRawSync(z), b, "үлгі " + i);
    same(S.inflate(z), b, "үлгі " + i);
    if (b.length <= 20000) { const y = S.deflate(b, { best: true }); same(zlib.inflateRawSync(y), b, "best " + i); same(S.inflate(y), b); }
  });
});
test("өз қысқышымыз сөздікпен: zlib те сол сөздікпен ашады, нәтиже zlib-тен ұзын емес", () => {
  const dict = Buffer.from(S.squeeze(S.DICT)), b = Buffer.from(S.squeeze(HTML + CSS));
  for (const best of [false, true]) { const z = S.deflate(b, { dict, best }); same(zlib.inflateRawSync(z, { dictionary: dict }), b); same(S.inflate(z, 1e6, dict), b); }
  assert.ok(S.deflate(b, { dict, best: true }).length <= zlib.deflateRawSync(b, { level: 9, dictionary: dict }).length);
  assert.ok(S.deflate(b, { best: true }).length <= zlib.deflateRawSync(b, { level: 9 }).length);
});
test("өз ашқышымыз: zlib-тің барлық деңгейі мен стратегиясы", () => {
  const C = zlib.constants, L = SAMPLES();
  for (const strategy of [C.Z_DEFAULT_STRATEGY, C.Z_FILTERED, C.Z_HUFFMAN_ONLY, C.Z_RLE, C.Z_FIXED]) for (const level of [0, 1, 6, 9]) for (const i of [0, 1, 3, 4, 8, 9, 10, 11, 20, L.length - 1]) same(S.inflate(zlib.deflateRawSync(L[i], { level, strategy }), 5e6), L[i], `${strategy}/${level}/${i}`);
});
test("ашқыш: кез келген жерден қиылса «үзілген» дейді, артық байтты байқайды", () => {
  const b = Buffer.from(HTML), z = zlib.deflateRawSync(b);
  for (let i = 0; i < z.length; i++) fails(() => S.inflate(z.subarray(0, i)), ["cut"], "байт " + i);
  fails(() => S.inflate(Buffer.concat([z, Buffer.from([1])])), ["data"]);
  fails(() => S.inflate(Uint8Array.of(7)), ["data"]);
});
test("ашқыш: кездейсоқ бүлінген дерек белгісіз қате бермейді және тұрып қалмайды", () => {
  const z = zlib.deflateRawSync(Buffer.from(HTML + CSS));
  for (let i = 0; i < 3000; i++) { const x = Uint8Array.from(z); for (let k = 1 + int(3); k--;) x[int(x.length)] ^= 1 << int(8); try { S.inflate(x, 200000); } catch (e) { assert.ok(["cut", "data", "big"].includes(e.code), e.stack); } }
  for (let i = 0; i < 3000; i++) try { S.inflate(noise(1 + int(200)), 200000); } catch (e) { assert.ok(["cut", "data", "big"].includes(e.code), e.stack); }
});
test("ашқыш: «архив бомбасы» шекке жеткенде тоқтайды", () => {
  const bomb = zlib.deflateRawSync(Buffer.alloc(200 * 1024 * 1024), { level: 9 }), t = process.hrtime.bigint();
  fails(() => S.inflate(bomb), ["big"]);
  assert.ok(Number(process.hrtime.bigint() - t) / 1e6 < 1500, "тым ұзақ ашылды");
  fails(() => S.decode("#p=1." + bomb.toString("base64url").slice(0, 390000)), ["big", "cut"]);
});

// ---------------------------------------------------------------- 1-пішім
test("1-пішім: қазақ мәтіні, эмодзи, </script> байтына дейін сақталады", async () => {
  const code = await S.encode(FAIR), P = S.decode(`${LINK}#p=${code}`);
  assert.match(code, /^1\.[\w-]+$/);
  assert.deepStrictEqual(view(P), view(FAIR));
  P.f.forEach(([, c], i) => same(Buffer.from(c), Buffer.from(FAIR.f[i][1])));
  assert.deepStrictEqual(view(S.decode(S.encodeSync(FAIR))), view(FAIR));
});
test("1-пішімді бөтен құрал да оқиды: base64url, deflate-raw, JSON", async () => {
  const o = JSON.parse(zlib.inflateRawSync(Buffer.from((await S.encode(FAIR)).slice(2), "base64url")).toString("utf8"));
  assert.deepStrictEqual(o.f, FAIR.f);
  assert.strictEqual(o.t, "Ауыл мерекесі");
  const own = "1." + zlib.deflateRawSync(Buffer.from(JSON.stringify({ t: "Бөтен", k: "js", f: [["a.js", "1"]] }))).toString("base64url");
  assert.deepStrictEqual(view(S.decode(own)), { t: "Бөтен", k: "js", v: "", d: "", f: [["a.js", "1"]] });
});
test("ескі браузер: CompressionStream жоқ кездегі сілтеме де, бар кездегісі де ашылады", async () => {
  const old = globalThis.CompressionStream;
  const a = await S.encode(FAIR);
  try { globalThis.CompressionStream = undefined; const b = await S.encode(FAIR); assert.deepStrictEqual(view(S.decode(b)), view(FAIR)); assert.strictEqual(b, S.encodeSync(FAIR)); globalThis.CompressionStream = class { constructor() { throw new TypeError("deflate-raw"); } }; assert.deepStrictEqual(view(S.decode(await S.encode(FAIR))), view(FAIR)); } finally { globalThis.CompressionStream = old; }
  assert.deepStrictEqual(view(S.decode(a)), view(FAIR));
});
test("ерекше мәтіндер: \\0, жұпсыз суррогат, BOM, U+2028, CRLF, бос файл", async () => {
  const odd = ["", "\0", "a\0b", "\ud83d", "\udc00\ud83d", "\ufeff<h1>", "\u2028\u2029", "\r\n\r", "\u200d\u200b", "ﷺ𝒳𓀀🏳️‍🌈", "\u007f\u0001\u001b[31m", "%41%zz #p=1.x&p=2", "\ue000\uffff"];
  for (const c of odd) {
    const p = { t: "x", k: "web", f: [["a.html", c]] };
    assert.strictEqual(S.decode(await S.encode(p)).f[0][1], c, JSON.stringify(c));
    const t = S.tiny(p);
    if (t) assert.strictEqual(S.decode("#P=2." + S.b41(t)).f[0][1], c, "2-пішім " + JSON.stringify(c)); else assert.match(c, /[\0\ud800-\udfff]/);
  }
});
test("кездейсоқ жобалар: екі пішім де дәл қайтарады", async () => {
  const pieces = ["<p>", "</p>\n", "Қала", "ауыл ", "{ color: #7c3aed; }", "=> {", "</script>", "🎈", "\t", "\"", "'", "`${", "ё", "ұ", "—", "1234", "\r\n", "&amp;", "中", "𝕏"];
  for (let i = 0; i < 120; i++) {
    const n = 1 + int(5), p = { t: Array.from({ length: int(5) }, () => pieces[int(pieces.length)]).join(""), k: ["web", "js", "ts", "react", "sql"][int(5)], v: ["", "console", "page", "both"][int(4)], d: rand() < 0.2 ? "mektep" : "", f: Array.from({ length: n }, (_, k) => [`f${k}/a-${k}.${["html", "css", "js"][int(3)]}`, Array.from({ length: int(200) }, () => pieces[int(pieces.length)]).join("")]) };
    const want = view(S.project(p));
    assert.deepStrictEqual(view(S.decode(await S.encode(p))), want);
    assert.deepStrictEqual(view(S.decode("2." + S.b41(S.tiny(p)))), want);
    assert.deepStrictEqual(view(S.decode("#p=2." + S.b64(S.tiny(p)))), want);
  }
});

// ---------------------------------------------------------------- сілтеменің жолдағы тағдыры
test("сілтеме хабарламадан әртүрлі күйде келеді: бос орын, жаңа жол, соңындағы нүкте, пайызбен жазу, қосымша параметр", async () => {
  const c = await S.encode(FAIR), q = "2." + S.b41(S.tiny(FAIR)), want = view(FAIR);
  const forms = [c, `#p=${c}`, `${LINK}#p=${c}`, ` ${LINK}#p=${c} \n`, `${LINK}#p=${c}.`, `(${LINK}#p=${c})`, `${LINK}#p=${c}&utm_source=x`, `${LINK}?a=1#x=2&p=${c}`, `${LINK}#p=${c.slice(0, 90)}\n${c.slice(90)}`, `${LINK}%23p%3D${c}`, q, `#P=${q}`, `${LINK}#P=${q}`, `${LINK}#P=${encodeURIComponent(q)}`, `${LINK}#P=${q}&x=1`];
  for (const f of forms) assert.deepStrictEqual(view(S.decode(f)), want, f.slice(0, 60));
});
test("бүлінген сілтеме: қай жерден үзілсе де, қай таңбасы өзгерсе де түсінікті қате", async () => {
  const c = await S.encode(FAIR), q = "2." + S.b41(S.tiny(FAIR)), abc = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  for (let i = 0; i < c.length; i++) fails(() => S.decode("#p=" + c.slice(0, i)), ["cut", "empty", "data"], "1/" + i);
  for (let i = 0; i < q.length; i++) if (q[i - 1] !== "E") fails(() => S.decode("#P=" + q.slice(0, i)), ["cut", "empty", "data"], "2/" + i);
  let caught = 0;
  for (let i = 2; i < c.length; i++) { const x = c.slice(0, i) + abc[(abc.indexOf(c[i]) + 1 + int(62)) % 64] + c.slice(i + 1); let P = null; try { P = S.decode("#p=" + x); } catch (e) { assert.ok(["cut", "data", "shape", "big"].includes(e.code), e.stack); caught++; } if (P) assert.deepStrictEqual(P.f, FAIR.f, "бүлінген код байқалмай өтті"); }
  assert.ok(caught > c.length * 0.9);
  assert.strictEqual(fails(() => S.decode(""), ["empty"]), "empty");
  fails(() => S.decode("#p="), ["empty"]);
  fails(() => S.decode("#section-2"), ["empty"]);
  fails(() => S.decode("#p=9.abc"), ["version"]);
  fails(() => S.decode("#p=abc"), ["data"]);
  fails(() => S.decode("#p=1." + "A".repeat(500000)), ["big"]);
});
const raw = (o) => "#p=1." + zlib.deflateRawSync(Buffer.from(typeof o === "string" ? o : JSON.stringify(o))).toString("base64url");
test("бөтен қолмен жасалған сілтеме: пішіні жобаға сай болмаса ашылмайды", () => {
  const ok = { t: "a", k: "web", f: [["index.html", "x"]] };
  assert.strictEqual(S.decode(raw(ok)).f.length, 1);
  const wrong = [null, 1, "x", [], {}, { ...ok, k: "py" }, { ...ok, k: "__proto__" }, { ...ok, k: "constructor" }, { ...ok, t: { a: 1 } }, { ...ok, f: {} }, { ...ok, f: [] }, { ...ok, f: [["a.html"]] }, { ...ok, f: [["a.html", 1]] }, { ...ok, f: [["../a.html", ""]] }, { ...ok, f: [["/etc/passwd", ""]] }, { ...ok, f: [["a//b.js", ""]] }, { ...ok, f: [["a/", ""]] }, { ...ok, f: [["__proto__", ""]] }, { ...ok, f: [["constructor", ""]] }, { ...ok, f: [["a<b>.html", ""]] }, { ...ok, f: [["javascript:alert(1)", ""]] }, { ...ok, f: [["x".repeat(81), ""]] }, { ...ok, f: [["a.js", ""], ["a.js", ""]] }, { ...ok, f: Array.from({ length: 61 }, (_, i) => [`a${i}.js`, ""]) }];
  for (const o of wrong) fails(() => S.decode(raw(JSON.stringify(o))), ["shape"], JSON.stringify(o).slice(0, 60));
  fails(() => S.decode(raw("{\"t\":")), ["data"]);
  fails(() => S.decode(raw({ ...ok, c: 5 })), ["data"]);
  fails(() => S.decode(raw({ ...ok, f: [["a.js", "x".repeat(210000)]] })), ["big"]);
  const extra = S.decode(raw({ ...ok, v: "evil", d: "../x", zz: 1, t: "Аты\u202eexe\n<b>" }));
  assert.deepStrictEqual(view(extra), { t: "Аты exe <b>", k: "web", v: "", d: "", f: [["index.html", "x"]] });
});

// ---------------------------------------------------------------- жоба
test("project: үш түрлі кіріс, шектер, түсінікті қате", () => {
  const want = [["index.html", "a"], ["b.css", "c"]];
  for (const f of [want, { "index.html": "a", "b.css": "c" }, [{ n: "index.html", c: "a" }, { n: "b.css", s: "c" }]]) assert.deepStrictEqual(S.project({ files: f }).f, want);
  assert.strictEqual(S.project({ files: { "a.html": "қ".repeat(1024) } }).size, 2048);
  fails(() => S.project({ files: {} }), ["files"]);
  assert.match(fails(() => S.project({ files: { "сурет.html": "" } }), ["names"]), /names/);
  fails(() => S.project({ files: { "a b.html": "" } }), ["names"]);
  assert.strictEqual(S.project({ files: { "a.html": "x".repeat(200 * 1024) } }).size, 204800);
  fails(() => S.project({ files: { "a.html": "x".repeat(200 * 1024 + 1) } }), ["big"]);
  assert.strictEqual(S.project({ t: "ұ".repeat(500), files: { "a.html": "" } }).t.length, 120);
});
test("200 КБ код та сілтемеге айналып, қайта ашылады", async () => {
  const big = Array.from({ length: 9000 }, () => ["<li>", "Алма ", "нан ", "сүт ", int(1e6) + "", "</li>\n"][int(6)]).join("").slice(0, 90000), p = { k: "web", t: "Үлкен", f: [["index.html", big], ["b.html", big.slice(0, 20000)]] };
  assert.deepStrictEqual(view(S.decode(await S.encode(p))), view(p));
  assert.deepStrictEqual(view(S.decode(S.encodeSync(p))), view(p));
});
test("kindOf мен titleOf: жобаның түрі мен атауын файлдарынан табады", () => {
  const K = (o) => S.kindOf(Object.entries(o));
  assert.strictEqual(K({ "index.html": "", "app.js": "" }), "web");
  assert.strictEqual(K({ "main.js": "" }), "js");
  assert.strictEqual(K({ "main.ts": "" }), "ts");
  assert.strictEqual(K({ "index.html": "", "main.ts": "" }), "ts");
  assert.strictEqual(K({ "App.jsx": "", "style.css": "" }), "react");
  assert.strictEqual(K({ "main.js": "import { useState } from \"react\";" }), "react");
  assert.strictEqual(K({ "query.sql": "" }), "sql");
  assert.strictEqual(S.titleOf([["a.css", ""], ["index.html", "<title> Ауыл\n &amp; қала </title>"]]), "Ауыл & қала");
  assert.strictEqual(S.titleOf([["index.html", "<h1 class='x'>Менің <em>бетім</em></h1>"]]), "Менің бетім");
  assert.strictEqual(S.titleOf([["App.jsx", "return <h1>Кітаптар</h1>"]]), "Кітаптар");
  assert.strictEqual(S.titleOf([["main.js", "1"]]), "");
});

// ---------------------------------------------------------------- 2-пішім (QR): қатып қалған нұсқа
test("бір байттық жазу: кез келген мәтін қайтады, қазақ мәтіні екі есеге жуық қысқа", () => {
  for (const s of ["", "ABC", "Сәлем, әлем!", "👋🏽 中文 ₸ «»", "\n\t~", "ÿþ\u0080", HTML]) assert.strictEqual(S.stretch(S.squeeze(s)), s);
  assert.strictEqual(S.squeeze("Қазақстан").length, 9);
});
test("таратылған QR-кодтар мәңгі ашылуы керек: сөздік пен пішім өзгермеген", () => {
  assert.strictEqual(crypto.createHash("sha256").update(S.DICT).digest("hex"), "__HASH__", "DICT өзгерген: бұрын басылған QR-кодтар ашылмай қалады");
  assert.deepStrictEqual(view(S.decode("#P=__OLD__")), { t: "Сәлем", k: "web", v: "", d: "", f: [["index.html", "<!DOCTYPE html>\n<html lang=\"kk\">\n<body>\n  <h1>Сәлем, Ақтау! 🌊</h1>\n</body>\n</html>\n"]] });
});
test("QR жазуы шағын беттерде 1-пішімнен кемінде екі есе қысқа орын алады", () => {
  const code = S.encodeSync(FAIR), t = S.tiny(FAIR), bits1 = code.length * 8, bits2 = Math.ceil(S.b41(t).length * 5.5);
  assert.ok(bits2 * 2 < bits1, `${bits2} / ${bits1}`);
});
