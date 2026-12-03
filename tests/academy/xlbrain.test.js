// © 2026 AO17 командасы. All Rights Reserved.
// AO17 Exam Lab: дағдылар картасының (assets/js/xl-brain.js) тексерісі.
// Граф: әр дағды картада, алғышарт белгілі әрі деңгейі жоғары емес, цикл жоқ. Дәріс сілтемесі: якорь дәрісте бар және тақырып дәрістің
// өз h2 тақырыбымен бірдей. Ережелер: келесі қадам (frontier) және түп себеп (roots) күтілгендей таңдалады.
// node --test tests/academy/xlbrain.test.js
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "../..");
const XLG = require(path.join(ROOT, "assets/js/xl-gen.js"));
require(path.join(ROOT, "assets/js/xl-traps.js"));
require(path.join(ROOT, "assets/js/xl-problems.js"));
const XLC = require(path.join(ROOT, "assets/js/xl-core.js"));
const XLB = require(path.join(ROOT, "assets/js/xl-brain.js"));

const unescape = (s) => s.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
function h2(lang, week, anchor) {
  const f = path.join(ROOT, lang, "lectures", `week-${week}.html`);
  const m = fs.readFileSync(f, "utf8").match(new RegExp(`<h2 id="${anchor.replace(/[-]/g, "\\-")}"[^>]*>([\\s\\S]*?)</h2>`));
  return m ? unescape(m[1]) : null;
}
function state(skills) {   // таза күй + берілген дағдылар
  const st = XLC.reset();
  for (const [id, p, n] of skills) st.skills[id] = { p, n, c: 0, t: 1 };
  return st;
}

test("граф: барлық дағды бар, алғышарттар дұрыс, цикл жоқ", () => {
  assert.deepStrictEqual(XLB.check(), []);
  assert.deepStrictEqual(Object.keys(XLB.GRAPH).sort(), Object.keys(XLG.SKILLS).sort());
});

test("дәріс сілтемелері: якорь бар, тақырып дәрістің h2-сімен бірдей", () => {
  let n = 0;
  for (const s of Object.keys(XLB.GRAPH)) for (const lang of ["cpp", "java"]) for (const l of XLB.lessons(s, lang)) {
    assert.match(l.href, new RegExp(`^${lang}/lectures/week-[0-7]\\.html#[a-z0-9-]+$`), `${s}/${lang}`);
    assert.strictEqual(h2(lang, l.week, l.anchor), l.title, `${s}: ${lang} ${l.week}-апта #${l.anchor}`);
    n++;
  }
  assert.ok(n >= 40, `дәріс сілтемесі тым аз: ${n}`);
});

test("әр дағдының үйренетін көзі бар: дәріс не паттерн беті (аралас есептер - алғышарттары арқылы)", () => {
  for (const s of Object.keys(XLB.GRAPH)) for (const lang of ["cpp", "java"]) {
    if (!XLB.count(s, lang) || s === "complex") continue;
    assert.ok(XLB.lessons(s, lang).length || (XLG.PBY && XLG.PBY[s]), `${s} (${lang}): дәріс те, паттерн да жоқ`);
  }
});

test("тілге байланысты: Java жолдарының тапсырмасы C++-та жоқ", () => {
  state([]);
  assert.strictEqual(XLB.state("jstr", "cpp"), "na");
  assert.strictEqual(XLB.state("jstr", "java"), "untested");
});

test("күйлер және келесі қадам", () => {
  state([]);
  assert.deepStrictEqual(XLB.frontier("cpp", 3), ["types"]);   // жаңа студент: тек алғышарты жоқ дағды
  state([["types", 0.95, 5], ["ops", 0.7, 3]]);
  assert.strictEqual(XLB.state("types", "cpp"), "proven");
  assert.strictEqual(XLB.state("ops", "cpp"), "learning");
  assert.deepStrictEqual(XLB.frontier("cpp", 3), ["ops", "cond"]);   // ops (70%) бекіді, бірақ дәлелденбеген; cond-тың алғышарты ops бекіді
});

test("түп себеп: ең терең тексерілген әлсіз алғышарт", () => {
  state([["cond", 0.8, 4], ["func", 0.3, 4], ["rec", 0.35, 3], ["arr", 0.7, 3], ["dp", 0.3, 2]]);
  assert.deepStrictEqual(XLB.roots("dp", "cpp"), ["func"]);   // rec те әлсіз, бірақ оның алғышарты func әлсіз: себеп func-та
  assert.deepStrictEqual(XLB.roots("rec", "cpp"), ["func"]);
  assert.deepStrictEqual(XLB.roots("func", "cpp"), []);       // cond бекіген
  state([["rec", 0.35, 3], ["dp", 0.3, 2]]);
  assert.deepStrictEqual(XLB.roots("dp", "cpp"), ["rec"]);    // func тексерілмеген: болжам жасалмайды
});

test("Boss алғаш өтілген күн мен емтихандағы syllabus сақталады (Skill DNA дәлелдері)", () => {
  XLC.reset();
  XLC.recordBoss(2, 0.6);
  assert.strictEqual(XLC.load().boss[2].at, undefined);
  XLC.recordBoss(2, 0.8);
  const at = XLC.load().boss[2].at;
  assert.ok(at > 0);
  XLC.recordBoss(2, 1);
  assert.strictEqual(XLC.load().boss[2].at, at);
  XLC.set("syllabus", { skills: ["rec", "arr"], at: 1 });
  const ex = XLC.assemble("midterm", "practice", 777);
  XLC.finish(ex, {});
  const last = XLC.load().exams.at(-1);
  assert.deepStrictEqual(last.syl, ["rec", "arr"]);
  assert.strictEqual(last.seedBase, 777);
});
