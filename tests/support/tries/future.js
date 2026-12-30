// Future Systems академиясы: «Сынап көр» сынақтарының шешімдері (tests/e2e/tries.spec.js)
const pick = (a, n, v) => a.locator(`select[name=${n}]`).selectOption(v);
const slide = async (a, o) => { for (const [k, v] of Object.entries(o)) await a.locator(`input[type=range][name=${k}]`).fill(String(v)); };
module.exports = [
  ["f01", "traffic", async (a) => {
    await slide(a, { g: 32 });
    await pick(a, "c", "110"); await slide(a, { g: 57 });
    await pick(a, "c", "80"); await slide(a, { g: 39 });
  }],
  ["f02", "solar", async (a) => {
    await pick(a, "pv", "140");
    await pick(a, "pv", "40"); await pick(a, "bat", "120");
    await pick(a, "pv", "100");
  }],
  ["f03", "orbit", async (a) => {
    for (const km of ["7 000", "4400", "20 700,5"]) await a.locator("[name=alt]").fill(km);
  }],
  ["f04", "lake", async (a) => {
    await pick(a, "g", "2");
    await pick(a, "d", "1"); await pick(a, "g", "1"); await pick(a, "r", "1");
    await pick(a, "r", "0"); await pick(a, "g", "0"); await pick(a, "d", "3");
  }],
  ["f05", "sir", async (a) => {
    await slide(a, { beta: 0.15, gamma: 0.05 });
    await slide(a, { beta: 0.2, gamma: 0.1, v: 40 });
    await slide(a, { beta: 0.4, gamma: 0.25, v: 26 });
  }],
  ["f06", "route", async (a) => {
    const e = async (...ids) => { for (const i of ids) await a.locator(`[data-e="${i}"]`).click(); };
    await e(8, 9); await e(8, 9);                       // E-F мен G-F: аурухана бөлініп қалды
    await e(0, 2, 3, 4, 5, 7, 9, 10);                   // A-C-E-F-тен басқасының бәрі
    await e(0, 2, 3, 5, 7, 9, 10); await e(1);          // A-C мен B-E
  }],
  ["f07", "grid", async (a) => {
    await a.locator("[data-nobat]").click(); await slide(a, { pv: 250, wind: 120 });
    await slide(a, { pv: 0, wind: 150 });
    await a.locator("[data-base]").click(); await slide(a, { pv: 120, wind: 150 });
  }],
  ["f08", "ev", async (a) => {
    await slide(a, { share: 100, start: 8 });
    await slide(a, { start: 22, len: 3 });
    await slide(a, { start: 23, len: 8 });
  }],
];
