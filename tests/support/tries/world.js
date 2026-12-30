// AO17 World Simulator: «Сынап көр» сынақтарының шешімдері (tests/e2e/tries.spec.js)
const fill = async (a, o) => { for (const k of Object.keys(o)) await a.locator(`[name="${k}"]`).fill(String(o[k])); };
const pick = async (a, o) => { for (const k of Object.keys(o)) await a.locator(`[name="${k}"]`).selectOption(o[k]); };
const tick = async (a, on, off = []) => { for (const k of on) await a.locator(`[name="${k}"]`).check(); for (const k of off) await a.locator(`[name="${k}"]`).uncheck(); };
const slide = fill;   // жүгірткі: Playwright fill() мәнді қойып, input оқиғасын береді

module.exports = [
  ["w01", "fx", async (a) => {
    await pick(a, { lcur: "TRY" });
    await pick(a, { lcur: "EUR" }); await fill(a, { ln: 7 });
    await fill(a, { lr: "12,0" }); await pick(a, { lf: "12" });
  }],
  ["w02", "ledger", async (a) => {
    const run = async (o) => { await a.locator("[data-reset]").click(); await pick(a, o); await a.locator("[data-run]").click(); };
    await run({ d0: "ok", d1: "ok", d6: "ok" });
    await run({ d1: "ok" });
    await run({ d0: "ok", d1: "ok", d2: "ok" });
  }],
  ["w03", "fraud", async (a) => {
    await tick(a, ["g", "v"], ["a"]);
    await pick(a, { amt: "800000" });                // шекті өзгерткенде сома ережесі өзі қосылады
    if (!(await a.locator("[name=a]").isChecked())) throw new Error("fraud: шек өзгерді, ереже қосылмады");
    await tick(a, [], ["g", "v"]);
    await pick(a, { amt: "1000000" }); await pick(a, { amt: "800000" });   // бұрын дәлдік мүлде болмаған: «өсті» деп саналмайды
    if ((await a.locator("xpath=following-sibling::section[contains(@class, 'mk-try')][1]//li").nth(2).getAttribute("class") || "").includes("is-ok")) throw new Error("fraud: 1 000 000 -> 800 000 үшінші сынақты орындап қойды");
    await pick(a, { amt: "200000" }); await pick(a, { amt: "100000" });
  }],
  ["w04", "launch", async (a) => {
    await tick(a, ["kyc", "aml", "backup", "limits", "ads"]);
    await tick(a, ["mfa", "pentest", "fraud"], ["backup", "ads"]);
    await tick(a, ["backup", "oncall"], ["kyc"]);
  }],
  ["w05", "unit", async (a) => {
    await slide(a, { arpu: 5900, margin: 83 });   // 6,004 ай: панельде «6,0 ай» тұр, сынақ оны қабылдайды
    await slide(a, { arpu: 3000, margin: 80, churn: 1 });
    await slide(a, { arpu: 4900, churn: 12, cac: 40000 });
  }],
  ["w06", "abtest", async (a) => {
    await fill(a, { na: "100", xa: "3", nb: "100", xb: "6" });
    await fill(a, { na: "20 000", xa: "1000", nb: "20.000", xb: "1 120" });
    await fill(a, { na: "1 000 000", xa: "50 000", nb: "1000000", xb: "51000" });
  }],
  ["w07", "bayes", async (a) => {
    await slide(a, { sens: 99.5 });
    await slide(a, { sens: 90, spec: 98.5 });
    await slide(a, { sens: 99.6, spec: 99.7, prev: 0.3 });   // PPV 49,97%: жартысынан сәл көбі жалған
  }],
  ["w08", "queue", async (a) => {
    await slide(a, { mu: 3 });
    await slide(a, { mu: 2.5, c: 5, lam: 9.5 });
    await slide(a, { lam: 24, c: 11 });
  }],
];
