// 8D университеті, SE: «Сынап көр» сынақтарының шешімдері (tests/e2e/tries.spec.js). Жүгірткілер 2D болжамынан кейін ғана ашылады.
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
  ["s01", "bigo", (a) => set(a, { k: 7 }, { k: 11 }, { k: 12 })],
  ["s02", "hash", (a) => set(a, { m: 15 }, { m: 16, n: 32 }, { m: 14, n: 9 })],
  ["s03", "mccabe", (a) => set(a, { d: 0, tc: 1 }, { d: 8, tc: 8 }, { d: 11, tc: 12 })],
  // velocity-ді телефондағыдай «+» батырмасымен дәл қою
  ["s04", "scrum", async (a) => {
    await set(a, { w: 1 });
    const plus = a.getByRole("button", { name: "Velocity (бір спринтте): бір қадам арттыру" });
    await plus.click(); await plus.click();
    await done(a, 2);
    await a.locator(".w8-sls input[name=v]").fill("18");
  }],
  ["s05", "cocomo", (a) => set(a, { m: 3 }, { m: 1, K: 81 }, { m: 3, K: 20 })],
  ["s06", "team", (a) => set(a, { n: 3 }, { n: 12 }, { n: 7 })],
];
