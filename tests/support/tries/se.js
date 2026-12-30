// 8D университеті, SE: «Сынап көр» сынақтарының шешімдері (tests/e2e/tries.spec.js). Жүгірткілер 2D болжамынан кейін ғана ашылады
const set = async (a, ...states) => {
  await a.locator(".w8-pred input").first().check();
  await a.locator("[data-predict]").click();
  for (const o of states) for (const [k, v] of Object.entries(o)) await a.locator(`.w8-sls input[name=${k}]`).fill(String(v));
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
  }],
  ["s05", "cocomo", (a) => set(a, { m: 3 }, { m: 1, K: 81 }, { m: 3, K: 20 })],
  ["s06", "team", (a) => set(a, { n: 3 }, { n: 12 }, { n: 7 })],
];
