// Робототехника академиясы: «Сынап көр» сынақтарының шешімдері (tests/e2e/tries.spec.js)
const pick = async (a, o) => { for (const [k, v] of Object.entries(o)) await a.locator(`select[name=${k}]`).selectOption(v); };
const set = async (a, o) => { for (const [k, v] of Object.entries(o)) await a.locator(`[name=${k}]`).fill(v); };   // жүгірткі де, сан өрісі де
module.exports = [
  ["r01", "sensor", async (a) => {
    await pick(a, { k: "avg" }); for (const p of ["5", "7", "9", "5"]) await pick(a, { p });   // төртеуін де көріп, ең жақсысына қайту керек
    await pick(a, { k: "med", p: "7" });
    await pick(a, { k: "avg", p: "9" }); await pick(a, { k: "exp", p: "0.8" });
  }],
  ["r02", "pid", async (a) => {
    for (const [kp, ki, kd] of [["2", "0", "4"], ["40", "0", "8"], ["2", "5", "8"]]) { await pick(a, { kp, ki, kd }); await a.locator("[data-run]").click(); }
  }],
  ["r03", "arm", async (a) => {
    await set(a, { t1n: "-100" });
    await set(a, { t1n: "48,9", t2n: "110,5" });
    await set(a, { t2n: "-20" });
  }],
  ["r04", "plan", async (a) => {
    const box = (x, y) => a.locator(`[data-x="${x}"][data-y="${y}"]`).click(), run = () => a.locator("[data-run]").click();
    await box(10, 3); await run();
    await a.locator("[data-reset]").click();
    await box(5, 7); await box(13, 5); await run();
    await box(12, 4); await box(13, 3); await run();
  }],
  ["r05", "odo", async (a) => {
    await set(a, { vl: "0.2", vr: "0.3", t: "19" });
    await set(a, { vl: "0.6", vr: "0.6", t: "25", e: "0.5" });
    await set(a, { vl: "-0.2", vr: "0.2", t: "30", e: "3" });
  }],
  ["r06", "kalman", async (a) => {
    const b = (q, r) => a.locator(`[data-q="${q}"]`).click().then(() => a.locator(`[data-r="${r}"]`).click());
    await b("0.01", "0.5");
    await b("5", "0.5");
    await b("0.05", "2");
  }],
  ["r07", "conv", async (a) => {
    await set(a, { i: "1", j: "3" });
    await a.locator('[data-k="sharp"]').click(); await set(a, { i: "2", j: "2" });
    await a.locator('[data-k="mag"]').click(); await set(a, { th: "290" });
  }],
  ["r08", "detect", async (a) => {
    await set(a, { score: "0.6" });
    await set(a, { score: "0.8" });
    await set(a, { score: "0.35", nms: "0.25" });
  }],
];
