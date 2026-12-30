// AI Research & AGI академиясы: «Сынап көр» сынақтарының шешімдері (tests/e2e/tries.spec.js)
const slide = (a, name, v) => a.locator(`input[name=${name}]`).evaluate((r, x) => { r.value = x; r.dispatchEvent(new Event("input", { bubbles: true })); r.dispatchEvent(new Event("change", { bubbles: true })); }, String(v));
const train = async (a, page, o) => {
  for (const [k, v] of Object.entries(o)) { const f = a.locator(`[name=${k}]`); if (k === "own") await f.fill(v); else await f.selectOption(v); }
  await a.locator("[data-run]").click();
};
const ok = (a, i) => a.locator(`xpath=following-sibling::section[contains(@class, "mk-try")][1]//li[${i}][contains(@class, "is-ok")]`).waitFor();
module.exports = [
  ["a01", "gd", async (a, page) => {
    await page.emulateMedia({ reducedMotion: "reduce" });   // аралық кадрсыз: нәтиже бірден
    await train(a, page, { lr: "0.7" });
    await train(a, page, { lr: "own", own: "0,65" });
    await train(a, page, { own: "0.72" });
    await train(a, page, { own: "0,76" });
  }],
  ["a02", "mlp", async (a, page) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const lr of ["0.3", "1", "3"]) await train(a, page, { h: "1", lr });
    await train(a, page, { h: "3", lr: "1" });
    await train(a, page, { h: "4", lr: "0.3" });
  }],
  ["a03", "attn", async (a) => {
    await a.locator("[data-ex]").click();
    for (const [k, v] of Object.entries({ s1: "0,71", s2: "−1.06", s3: "1,41", a0: "0,65", a1: "0,5", a2: "0,02", a3: "0,22" })) await a.locator(`[name=${k}]`).fill(v);
    await a.locator("[data-check]").click(); await ok(a, 1);   // бір салмақ қате болса да, төрт ұпай есептеледі
    await a.locator("[name=a1]").fill("0,11"); await a.locator("[name=a1]").press("Enter");
    await slide(a, "q0", 0); await slide(a, "q1", 1.5);
    await slide(a, "q1", 0);
  }],
  ["a04", "claims", async (a) => {
    await a.locator("[name=s4]").fill("88");
    await a.locator("[name=s4]").fill("60,5");
    await a.locator("[name=result]").fill("B моделі үш seed бойынша орташа 86% дәлдік берді, ең кіші нәтижесі 84,1, ең үлкені 87.9 болды.");
  }],
  ["a05", "bigram", async (a) => {
    await a.locator("[data-m='1']").click();
    await a.locator("[data-ctx]").selectOption("кедергіні");
    await a.locator("[data-s]").fill("Робот кітапты оқиды.");
    await a.locator("[data-s]").fill("көреді робот адам");
  }],
  ["a06", "fit", async (a) => {
    await a.locator("[data-d='5']").click(); await a.locator("[data-d='6']").click(); await ok(a, 2);
    await a.locator("[data-d='9']").click(); await slide(a, "x", -0.47); await ok(a, 1);
    await slide(a, "x", -0.99);
  }],
  ["a07", "value", async (a) => {
    const all = a.locator("[data-all]"), base = a.locator("[data-base]");
    await slide(a, "g", 0.3); await all.click();
    await base.click(); await slide(a, "r", -1); await slide(a, "slip", 0.4); await slide(a, "g", 0.97); await all.click(); await ok(a, 2);
    await base.click();
    await slide(a, "g", 0.95); await slide(a, "r", 1); await all.click();
  }],
  ["a08", "bandit", async (a) => {
    const run = a.locator("[data-run]");
    await slide(a, "eps", 0.07); await run.click();
    await slide(a, "eps", 0); await run.click();
    await slide(a, "eps", 0.01); await slide(a, "seed", 4); await run.click();
  }],
];
