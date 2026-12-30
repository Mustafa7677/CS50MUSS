// Бизнес мектебі: «Сынап көр» сынақтарының шешімдері (tests/e2e/tries.spec.js)
const fill = async (a, o) => { for (const [k, v] of Object.entries(o)) { const f = a.locator(`[name=${k}]`); await f.fill(v); await f.blur(); } };
const row = async (a, sel, i, o) => { for (const [k, v] of Object.entries(o)) { const f = a.locator(sel).nth(i).locator(`[data-${k}]`); if (k === "fc") await f.selectOption(v); else await f.fill(v); } };
// Сынақ теріп болған соң ғана тексеріледі (900 мс үнсіздік не өрістен шығу): әр қадам дәл өз сынағын орындағанын күтеміз
const ok = (a, i) => a.locator(`xpath=following-sibling::section[contains(@class, "mk-try")][1]//li[${i}][contains(@class, "is-ok")]`).waitFor();
module.exports = [
  ["b01", "problem", async (a) => {
    await a.locator("[data-ex]").click();
    await fill(a, { pain: "тамаққа тапсырыс беретін бот жоқ" }); await ok(a, 1);
    await fill(a, { who: "ауылдан қатынайтын 9-11 сынып оқушылары", when: "аптасына үш рет", pain: "кешкі автобусты өткізіп алады", now: "көрші көлікті күтеді", cost: "екі сағат" }); await ok(a, 2);
    await fill(a, { who: "ауылдан қатынайтын оқушылар", pain: "автобусты өткізіп алады" });
  }],
  ["b02", "cust", async (a) => {
    const q = a.locator("[name=q]");
    await q.fill("Өткен аптада асханада қанша рет болдың?"); await ok(a, 1);
    await q.fill("Соңғы рет кезекте қанша уақыт тұрдың?"); await ok(a, 2);
    await q.fill("Соңғы рет мектеп сайтынан мәзірді қалай іздедің?");
  }],
  ["b03", "vp", async (a) => {
    await a.locator("[data-ex]").click();
    await fill(a, { benefit: "көңілді демалу" }); await ok(a, 1);
    await fill(a, { seg: "порция санын болжай алмайтын мектеп асханасы", pains: "тамақ артылып қалады\nпорция саны белгісіз\nкезекке адам жетпейді", benefit: "порция санын кешке біліп отыру", alt: "көзбен шамалау", diff: "тізім дайын келеді" }); await ok(a, 2);
    await fill(a, { seg: "автобус күтетін оқушылар", product: "Жол-хат", cat: "кесте хабарламасы", benefit: "аялдамада тоңбау", alt: "жолға қарап тұру", diff: "нақты уақыт" });
  }],
  ["b04", "canvas", async (a) => {
    await a.locator("[data-ex]").click();
    await fill(a, { costs: "Сервер мен жол: айына 45 000 ₸" }); await ok(a, 1);
    await fill(a, { segment: "Ата-аналар, қолданатыны - балалары", revenue: "Ата-ана айына 500 ₸ төлейді" }); await ok(a, 2);
    await fill(a, { problem: "Автобус кешігеді, оқушы аялдамада тоңады", uvp: "Автобус келгенде ғана далаға шығасың", solution: "Кестені жүргізушінің хабарымен жаңарту", channels: "Мектеп чаты мен сынып жетекшілері", metrics: "Аптасына екі рет қараған оқушы саны", advantage: "Жүргізушілермен жеке келісім" });
  }],
  ["b05", "price", async (a) => {
    await fill(a, { price: "12 000" }); await ok(a, 1);
    await fill(a, { cost: "12000", price: "30000" }); await ok(a, 2);
    await fill(a, { cost: "40000" });
  }],
  ["b06", "unit", async (a) => {
    await fill(a, { arpu: "15000", gm: "60", churn: "2,2", cac: "36000" }); await ok(a, 2);
    await fill(a, { cac: "27000" }); await ok(a, 1);
    await fill(a, { cac: "900000" });
  }],
  ["b07", "mvp", async (a) => {
    const T = ".mk-task";
    await row(a, T, 3, { fc: "Must" }); await row(a, T, 2, { fc: "Should" }); await ok(a, 1);
    await row(a, T, 3, { fc: "Should" }); await row(a, T, 2, { fc: "Must" });
    await row(a, T, 0, { fh: "3" }); await row(a, T, 1, { fh: "8" }); await row(a, T, 2, { fh: "2,5" }); await ok(a, 2);
    for (let i = 0; i < 2; i++) await a.getByRole("button", { name: "Мүмкіндік қосу" }).click();
    for (let i = 0; i < 8; i++) await row(a, T, i, { fn: `Менің ойым ${i + 1}`, fc: i < 2 ? "Must" : "Could", fh: "9" });
  }],
  ["b08", "funnel", async (a) => {
    const c = a.locator("[data-sc]");
    await c.nth(2).fill("54"); await c.nth(3).fill("40"); await ok(a, 2);
    await c.nth(3).fill("5"); await ok(a, 1);
    for (const [i, v] of ["1000", "500", "100", "90"].entries()) await c.nth(i).fill(v);
  }],
  ["b09", "channels", async (a) => {
    const R = "tbody tr";
    await row(a, R, 5, { i: "10", c: "2", e: "3" }); await ok(a, 3);
    await row(a, R, 2, { i: "4", c: "6", e: "5" }); await ok(a, 2);
    for (const n of ["Аялдамадағы хабарландыру", "Сынып сағаты"]) { await a.getByRole("button", { name: "Арна қосу" }).click(); await a.locator(R).last().locator("[data-n]").fill(n); }
    await row(a, R, 7, { i: "9", c: "9", e: "9" });
  }],
  ["b10", "runway", async (a) => {
    await fill(a, { g: "3" }); await ok(a, 1);
    await fill(a, { g: "5" }); await a.locator("[data-ca]").nth(2).fill("9 700"); await ok(a, 2);
    await a.locator("[data-ca]").nth(2).fill("20 000"); await fill(a, { g: "15", cash: "20000" });
  }],
  ["b11", "pitch", async (a) => {
    const t = a.locator("textarea");
    await a.locator("[data-ex]").click();
    await fill(a, { ask: "Мектеп директорынан бір айлық пилотқа рұқсат сұраймыз.", model: "Бірінші ай тегін, содан кейін мектеп айына 15 000 ₸ төлейді." }); await ok(a, 1);
    for (let i = 0; i < 10; i++) await t.nth(i).fill(`${i + 1}-слайд туралы қысқа да анық тоғыз сөзден тұратын бір ой 12`);
  }],
  ["b12", "equity", async (a) => {
    const R = "tbody tr";
    await row(a, R, 1, { ro: "3", ri: "3" }); await ok(a, 1);
    await a.getByRole("button", { name: "Адам қосу" }).click();
    await row(a, R, 3, { n: "Сәуле", h: "1", ro: "1", ri: "1" }); await ok(a, 2);
    await a.getByRole("button", { name: "Сәуле: өшіру" }).click();
    await row(a, R, 0, { m: "1 000" });
  }],
];
