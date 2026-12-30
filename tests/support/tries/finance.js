// Қаржылық сауаттылық академиясы: «Сынап көр» сынақтарының шешімдері (tests/e2e/tries.spec.js)
// Сынақ сан теріліп біткенде ғана есептеледі (assets/js/finance.js, calm): өрістен шығамыз
const set = async (a, o) => { for (const k of Object.keys(o)) { const f = a.locator(`[name="${k}"]`); if (await f.evaluate((e) => e.tagName) === "SELECT") await f.selectOption(o[k]); else { await f.fill(o[k]); await f.blur(); } } };
const example = (a) => a.locator("[data-ex]").click();

module.exports = [
  ["f01", "goal", async (a) => {
    await set(a, { name: "Велосипед", amount: "95 000", have: "5000", months: "6", income: "120000" });
    await set(a, { amount: "8000", have: "0", months: "2", income: "6000" });
    await set(a, { amount: "478 000", have: "", months: "8", income: "120 000" });
  }],
  ["f02", "budget", async (a) => {
    const sum = (n) => ({ fill: async (v) => { const f = a.getByLabel(`${n}-жол: сомасы`); await f.fill(v); await f.blur(); } });
    await example(a);
    await set(a, { income: "105600" });
    await sum(5).fill("9600");                       // қалау 15 600, жинақ 36 000
    await sum(2).fill("2800"); await sum(5).fill("25680"); await sum(8).fill("0"); await sum(7).fill("21120");   // 50 / 30 / 20
    await sum(7).fill("60000");
  }],
  ["f03", "leak", async (a) => {
    await a.locator("[name=d]").fill("Сусын, 600, 8\nЖеткізу, 900, 4\nВидео жазылым, 2500, 1\nОйын, 1500, 1");
    await a.locator("[name=d]").blur();
    await a.locator("[name=d]").fill("Сусын, 600 ₸, 30 рет");
    await set(a, { r: "26" });
  }],
  ["f04", "cushion", async (a) => {
    await set(a, { need: "54 000", k: "3", have: "12000", add: "16000" });
    await set(a, { need: "36000", add: "6000" });
    await set(a, { need: "50000", k: "6", have: "190000", add: "5000" });
  }],
  ["f05", "compound", async (a) => {
    await set(a, { add: "0", r: "7,2" });
    await set(a, { P: "0", add: "5000", r: "10", y: "16" });
    await set(a, { r: "14.5" });
  }],
  ["f06", "inflation", async (a) => {
    await set(a, { n: "9" });
    await set(a, { t: "9" });
    await set(a, { n: "40", i: "20" });
  }],
  ["f07", "loan", async (a) => {
    await set(a, { n: "24" });
    await set(a, { n: "16" });
    await set(a, { S: "300000", n: "84" });
  }],
  ["f08", "apr", async (a) => {
    await example(a);
    await set(a, { bf1: "5000", bfm: "0" });
    await set(a, { bf1: "30000", an: "48", bn: "48" });
    await set(a, { br: "0", bfm: "7000" });
  }],
  ["f09", "scam", async (a) => {
    for (let k = 0; k < 8; k++) await a.locator(`input[name=c${k}][value="${k === 1 || k === 4 ? 0 : 1}"]`).check();
    await a.getByRole("button", { name: "Тексеру", exact: true }).click();
    await example(a);
    await a.locator("[name=msg]").fill(await a.locator("[name=msg]").inputValue() + " Алдымен 2 000 теңге төлеңіз, досыңызды шақырыңыз!");
    await a.locator("[name=msg]").blur();
    await a.locator("[name=msg]").fill("Достым, тез кел, доп ойнаймыз");
  }],
  ["f10", "risk", async (a) => {
    await a.getByRole("button", { name: "Тек акция" }).click();
    await set(a, { y: "2" });
    await set(a, { y: "10", dep: "20", bond: "30" });
    await set(a, { dep: "0", bond: "90" });
  }],
  ["f11", "payslip", async (a) => {
    await set(a, { deduct: "129 750" });
    await set(a, { gross: "148000" });
    await set(a, { deduct: "0", gross: "189400" });
  }],
  ["f12", "plan", async (a) => {
    await set(a, { r1: "Табыс түскен күні 25%-ын жинаққа аударамын", r2: "Қымбат зат алмас бұрын 24 сағат күтемін", r3: "Жазылымдарды әр айдың 5-күні тексеремін" });
    await set(a, { r1: "Егер табыс түссе, 25%-ын сол күні жинаққа аударамын", r2: "Зат 10 000 теңгеден қымбат болса, бір тәулік күтемін" });
    await set(a, { debt: "Тиімді мөлшерлемесі 25%-дан асатын несие алмаймын", day: "5" });
  }],
];
