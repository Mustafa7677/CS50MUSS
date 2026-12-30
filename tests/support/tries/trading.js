// Трейдинг академиясы: «Сынап көр» сынақтарының шешімдері (tests/e2e/tries.spec.js). 3-сабақтың («book3») сынақтары: tests/e2e/trading-academy.spec.js
const fill = async (a, o) => { for (const k in o) { const f = a.locator(`[name=${k}]`); await f.fill(String(o[k])); await f.blur(); } };   // өрістен шыққанда мән аяқталған саналады
const pick = async (a, o) => { for (const k in o) await a.locator(`[name=${k}]`).selectOption(o[k]); };
const price = async (a) => parseFloat((await a.locator("[data-hud] span").nth(1).locator("b").textContent()).replace(/\s/g, "").replace(",", "."));

module.exports = [
  ["t01", "edge", async (a) => {
    await fill(a, { p: 60 });
    await fill(a, { p: 30, w: 3000 });
    await fill(a, { p: 52, w: 1000, c: 30 });
  }],
  ["t02", "book", async (a) => {
    await fill(a, { q: 100 });
    await fill(a, { q: 360 });
    await pick(a, { s: "sell" });
    await fill(a, { q: 1500 });
  }],
  ["t04", "candle", async (a) => {
    await fill(a, { o: 960 });
    await fill(a, { o: 1006, c: 1000 });
    await fill(a, { hi: 1070, lo: 950, c: "1003,5" });
  }],
  ["t05", "trend", async (a) => {
    await pick(a, { tf: "5" });
    for (const [k, v] of ["up", "down", "flat", "up", "flat", "down", "up", "flat"].entries()) await a.locator(`input[name=r${k}][value=${v}]`).check();
    await a.getByRole("button", { name: "Тексеру" }).click();
  }],
  ["t06", "levels", async (a) => {
    await fill(a, { s: 955, r: 1040 });
    await fill(a, { s: 980 });
    await fill(a, { s: 964, r: 1030 });
  }],
  ["t07", "ind", async (a) => {
    await fill(a, { f: 2, s: 3 });
    await fill(a, { f: 5, s: 10 });
    await pick(a, { m: "flat" });
    await a.locator("[data-n]").click();
  }],
  ["t08", "vol", async (a) => {
    await fill(a, { k: 4 });
    await pick(a, { m: "news" });
    await fill(a, { k: "1,5", rk: 2 });
    await pick(a, { m: "calm" });
    await fill(a, { k: "0,5", rk: 1 });
  }],
  ["t09", "costs", async (a) => {
    await fill(a, { n: 1 });
    await fill(a, { n: 10, sz: 15000 });
    await fill(a, { n: 40, sz: 250000 });
  }],
  ["t10", "rr", async (a) => {
    await fill(a, { t: 1080 });
    await fill(a, { t: 1005, p: 70 });
    await fill(a, { s: 1020, t: 940, p: 25 });
  }],
  ["t11", "size", async (a) => {
    await fill(a, { s: 940 });
    await fill(a, { s: 990 });
    await fill(a, { acc: 300000, s: 980 });
  }],
  ["t12", "ruin", async (a) => {
    await fill(a, { rk: 2 });
    await a.locator("[data-rk='10']").click();
    await fill(a, { p: 70 });
    await fill(a, { lev: 40 });
  }],
  ["t13", "bias", async (a) => {
    for (const [k, v] of ["fomo", "revenge", "hold", "over", "allin", "gambler", "ok", "ok"].entries()) await a.locator(`input[name=b${k}][value=${v}]`).check();
    await a.getByRole("button", { name: "Тексеру" }).click();
  }],
  ["t14", "plan", async (a) => {
    await a.locator("[data-ex]").click();
    await fill(a, { set: "MA20 MA50-ден жоғары тұрғанда, баға MA20-ға тиіп, өсу шамымен жабылса", stp: "Соңғы шұңқырдан 1 ATR төмен", no: "Жаңалық сәтінде, шаршаған кезде, екі шығыннан кейін" });
  }],
  ["t15", "game", async (a) => {
    await fill(a, { q: 10 });
    await a.locator("[data-a=long]").click();
    await a.locator("[data-a=close]").click();
    await fill(a, { sl: Math.floor(await price(a) * 0.97) });
    await a.locator("[data-a=size]").click();
    await a.locator("[data-a=long]").click();
    await a.locator("[data-m='3']").click();   // құлдырау нарығы
    for (let i = 0; i < 8; i++) await a.locator("[data-a=next5]").click();
    await fill(a, { q: 10 });
    await a.locator("[data-a=short]").click();
    await a.locator("[data-a=next5]").click();
    await a.locator("[data-a=close]").click();
  }],
  ["t16", "review", async (a) => {
    await fill(a, { r: "4 -1 -1 -1 4 -1 -1" });
    await fill(a, { r: "9 -1 -1 -1 -1 -1 -1" });
    await fill(a, { r: "2 2 2 2 -1 2 2 2 2 2" });
  }],
];
