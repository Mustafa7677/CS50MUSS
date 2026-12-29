// Бизнес мектебі: «Сынап көр» сынақтарының шешімдері (tests/e2e/tries.spec.js)
module.exports = [
  ["b06", "unit", async (a) => {
    for (const [k, v] of [["arpu", "15000"], ["gm", "60"], ["churn", "2,2"], ["cac", "36000"]]) await a.locator(`[name=${k}]`).fill(v);
    await a.locator("[name=cac]").fill("27000");
    await a.locator("[name=cac]").fill("900000");
  }],
];
