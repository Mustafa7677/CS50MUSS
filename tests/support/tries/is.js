// 8D университеті, IS: «Сынап көр» сынақтарының шешімдері (tests/e2e/tries.spec.js). Жүгірткілер 2D болжамынан кейін ғана ашылады.
// Сынақ жүгірткі 0,6 секунд тұрған соң ғана есептеледі (жолдағы мән саналмайды), сондықтан әр күйден кейін белгісін күтеміз
const { expect } = require("@playwright/test");
const done = (a, n) => expect(a.locator("xpath=following-sibling::section[contains(@class, 'mk-try')][1]//li[contains(@class, 'is-ok')]")).toHaveCount(n);
const set = async (a, ...states) => {
  await a.locator(".w8-pred input").first().check();
  await a.locator("[data-predict]").click();
  for (const [i, o] of states.entries()) {
    for (const [k, v] of Object.entries(o)) await a.locator(`.w8-sls input[name=${k}]`).fill(String(v));
    await done(a, i + 1);
  }
};
module.exports = [
  ["i01", "sql", (a) => set(a, { c: 5, o: 12 }, { j: 1, o: 8, c: 12 }, { c: 11 })],
  ["i02", "btree", (a) => set(a, { e: 9, m: 200 }, { e: 6, m: 32 }, { e: 5, m: 400 })],
  ["i03", "norm", (a) => set(a, { o: 170 }, { c: 40, o: 50 }, { c: 20, o: 200, k: 8 })],
  ["i04", "subnet", (a) => set(a, { n: 27, need: 29 }, { need: 15 }, { n: 30 })],
  ["i05", "entropy", (a) => set(a, { L: 12 }, { a: 1, L: 19 }, { a: 3, L: 12 })],
  ["i06", "queue", (a) => set(a, { lam: 45 }, { lam: 120, c: 10 }, { lam: 80, s: 3, c: 5 })],
];
