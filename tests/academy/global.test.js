// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE, COPYRIGHT.md қараңыз.
// Халықаралық жұмыс академиясының таза функциялары: assets/js/global.js (уақыт белдеулерінің қиылысуы, белдеудің ығысуы, ағылшын артиклі).
// node --test tests/academy/global.test.js
const test = require("node:test");
const assert = require("node:assert");
const path = require("path");
globalThis.window = globalThis;
require(path.join(__dirname, "../..", "assets/js/global.js"));
const { overlap, offMin, article } = globalThis.AO17Global;

test("ортақ уақыт: UTC минутымен берілген аралықтардың қиылысуы", () => {
  assert.deepStrictEqual(overlap([240, 780], [[540, 1020]]), [540, 780], "Алматы 9-18 және Лондон 9-17 (қыста): ортақ 4 сағат");
  assert.strictEqual(overlap([0, 60], [[120, 180]]), null, "қиылыспайды");
  assert.strictEqual(overlap([0, 60], [[60, 120]]), null, "шеттері ғана түйіседі: ортақ минут жоқ");
  assert.deepStrictEqual(overlap([1380, 1860], [[0, 480]]), [1440, 1860], "түн ортасынан асатын кесте келесі күнмен салыстырылады");
  assert.deepStrictEqual(overlap([0, 600], [[500, 1500]]), [500, 600], "екі қиылысудың ұзыны алынады");
  assert.deepStrictEqual(overlap([240, 780], [[540, 1020], [600, 700]]), [600, 700], "үш адамға ортақ аралық");
  assert.strictEqual(overlap([240, 780], [[540, 1020], [800, 900]]), null, "біреуі сыймаса, ортақ уақыт жоқ");
});

test("белдеудің ығысуы: жазғы уақыт пен жарты сағаттық белдеу", () => {
  const jan = new Date(Date.UTC(2026, 0, 15, 12)), jul = new Date(Date.UTC(2026, 6, 15, 12));
  assert.strictEqual(offMin("Asia/Almaty", jan), 300);
  assert.strictEqual(offMin("Asia/Almaty", jul), 300, "Қазақстанда жазғы уақыт жоқ");
  assert.strictEqual(offMin("America/New_York", jan), -300);
  assert.strictEqual(offMin("America/New_York", jul), -240);
  assert.strictEqual(offMin("Asia/Kolkata", jul), 330);
});

test("a не an: жазылуына емес, айтылуына қарайды", () => {
  for (const w of ["Data Analyst", "UX designer", "QA engineer", "university tutor", "European project manager", "UI developer", "one-page site"]) assert.strictEqual(article(w), "a", w);
  for (const w of ["AI engineer", "SQL developer", "HTML developer", "engineer", "honest review", "hourly rate", "unusual role", "ML engineer", "open-source maintainer"]) assert.strictEqual(article(w), "an", w);
});
