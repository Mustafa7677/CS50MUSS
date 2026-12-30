// ЖИ сауаттылығы академиясы: «Сынап көр» сынақтарының шешімдері (tests/e2e/tries.spec.js)
const press = (a, name) => a.getByRole("button", { name, exact: true }).click();
// s: әр жағдайға бір таңба, «1» мен «0» - жауап, «-» - бос қалдыру
const answer = async (a, s) => {
  await press(a, "Тазалау");
  for (const [k, v] of [...s].entries()) if (v !== "-") await a.locator(`input[name=c${k}][value="${v}"]`).check();
  await press(a, "Тексеру");
};
const train = async (a, names) => {
  const li = a.locator(".al-items li");
  for (let i = 0; i < await li.count(); i++) await li.nth(i).locator("input").setChecked(names.includes((await li.nth(i).locator("b").innerText()).trim()));
};
const fill = async (a, o) => { for (const [k, v] of Object.entries(o)) await a.locator(`[name=${k}]`).fill(v); };

module.exports = [
  ["a01", "spot", async (a) => {
    await answer(a, "-0-0-0--");
    await answer(a, "11111111");
    await answer(a, "10101011");
  }],
  ["a02", "safe", async (a) => {
    await answer(a, "----10--");
    await answer(a, "00000000");
    await answer(a, "-1--1-1-");
  }],
  ["a03", "teach", async (a) => {
    await train(a, ["Картоп", "Қияр"]);
    await train(a, ["Алмұрт", "Пияз"]);
    await train(a, ["Қарбыз", "Сәбіз", "Картоп", "Пияз"]);
  }],
  ["a04", "prompt", async (a) => {
    const p = a.locator("[name=p]");
    await press(a, "Мысал промпт");
    await p.fill("8-сынып оқушысына Қазақ хандығының құрылуын 5 тармақпен түсіндір, әр тармақта бір дата болсын. Сенімсіз болсаң, соны айт, ойдан шығарма.");
    await p.fill("Сен химиксің. 9-сынып оқушысына тотығуды 3 мысалмен түсіндір. Білмесең, айт.");
    await p.fill("Маған бір қызықты нәрсе туралы айтып берші, өте әдемі әрі терең болсын, мен оны ұзақ уақыт бойы есте сақтап, кейін де ойланып жүрейін, бәрі таңғалсын, рақмет саған");
  }],
  ["a05", "verify", async (a) => {
    await answer(a, "1-1----1");
    await answer(a, "-0--0-0-");
    await answer(a, "11111111");
  }],
  ["a06", "honest", async (a) => {
    await a.locator("[name=u3]").check();
    await fill(a, { tool: "емле тексергіш", mine: "мәтін мен қорытынды." });
    await a.locator("[name=u3]").uncheck(); await a.locator("[name=u2]").check();
    await answer(a, "1-1-1-1-");
  }],
  ["a07", "neuron", async (a) => {
    await fill(a, { b: "-0,3" });
    await fill(a, { w1: "6", w2: "7", b: "-10" });
    await fill(a, { w1: "0", w2: "0", b: "1" });
    for (let i = 0; i < 11; i++) await a.locator("[data-train]").click();
  }],
  ["a08", "knn", async (a) => {
    await fill(a, { x: "4,5", y: "6" });
    await a.locator("[name=k]").selectOption("7");
    await a.locator("[name=k]").selectOption("1");
    await fill(a, { x: "7.5", y: "0" }); await a.locator("[name=k]").selectOption("3");
  }],
  ["a09", "cipher", async (a) => {
    await fill(a, { k: "20" }); await press(a, "Шифрла"); await press(a, "Нәтижені өріске қой");
    await fill(a, { k: "22" }); await press(a, "Шифрла");
    await fill(a, { t: "мұз, тұз, құм", k: "5" }); await press(a, "Шифрла"); await press(a, "Кілтсіз бұз");
    await fill(a, { xt: "Дала", xk: "Дала" });
  }],
];
