// QA академиясы: «Сынап көр» сынақтарының шешімдері (tests/e2e/tries.spec.js)
const pick = (a, name, v) => a.locator(`[name="${name}"]`).selectOption(String(v));
const press = (a, name) => a.getByRole("button", { name, exact: true }).click();

const qty = async (a, v, exp) => { await a.locator("[name=v]").fill(v); await pick(a, "exp", exp ? 1 : 0); await press(a, "Тест қосу"); };
const code = async (a, c, s, d, exp) => {
  for (const [k, v] of [["c", c], ["s", s], ["d", d]]) await a.locator(`[name=${k}]`).fill(String(v));
  await pick(a, "exp", exp ? 1 : 0); await press(a, "Тест қосу");
};
const report = async (a, area, sev) => {
  await pick(a, "area", area);
  await a.locator("[name=title]").fill("Себетте талап бұзылып тұр");
  await a.locator("[name=steps]").fill("Тауар қос\nӘрекетті қайтала\nСоманы қара");
  await a.locator("[name=expected]").fill("Талаптағыдай нәтиже шығады");
  await a.locator("[name=actual]").fill("Талаптан өзге нәтиже шықты");
  await pick(a, "sev", sev); await press(a, "Репортты жіберу");
};
const kase = async (a, req, type, tech, data) => {
  await pick(a, "req", req); await pick(a, "type", type); await pick(a, "tech", tech);
  await a.locator("[name=title]").fill(`${req} талабының келесі тексерісі`);
  await a.locator("[name=steps]").fill("Тапсырыс бетін аш\nДеректі енгіз");
  await a.locator("[name=data]").fill(data);
  await a.locator("[name=expected]").fill("Экранда талаптағы мән көрінеді");
  await press(a, "Тест жағдайын қосу");
};

module.exports = [
  ["q01", "quality", async (a) => {
    for (const [i, v] of [[5, 6], [4, 5], [11, 5], [0, 0], [1, 1], [2, 3], [3, 4], [6, 7], [7, 2]]) await pick(a, `q${i}`, v);
  }],
  ["q02", "reqs", async (a) => {
    const two = ["оңай", "бірден", "көп", "жылдам", "әдетте", "болуы мүмкін"];
    for (const w of two) await press(a, w);
    await press(a, "Тексеру");
    for (const w of ["тез", "барлық қажетті", "тиісті", "қажет болса"]) await press(a, w);
    await press(a, "Тексеру");
  }],
  ["q03", "bva", async (a) => {
    await qty(a, "7", true); await qty(a, "500", false);
    for (let i = 0; i < 2; i++) await a.locator("[data-del]").first().click();
    for (const [v, e] of [["0", 0], ["1", 1], ["20", 1], ["21", 0], ["5.0", 0]]) await qty(a, v, e);
  }],
  ["q04", "dtable", async (a) => {
    await pick(a, "dt4", 3); await press(a, "Тексеру");
    await pick(a, "dt6", 3); await press(a, "Тексеру");
    await pick(a, "dt4", ""); await pick(a, "dt2", 2); await press(a, "Тексеру");
  }],
  ["q05", "pyramid", async (a) => {
    const lv = (id, v) => a.locator(`[name="lv-${id}"][value="${v}"]`).check();
    for (let i = 1; i <= 10; i++) await lv(`c${i}`, 0);
    for (const i of [5, 6, 7]) await lv(`c${i}`, 1);
    for (const i of [8, 9, 10]) await lv(`c${i}`, 2);
    await lv("c4", 1);
  }],
  ["q06", "arena", async (a) => {
    const add = (n) => a.locator(".qa-prods li", { hasText: n }).getByRole("button", { name: "Себетке" }).click();
    for (let i = 0; i < 3; i++) await add("Киіз сырмақ");
    await press(a, "Қайта бастау");
    for (let i = 0; i < 6; i++) await add("Кесе жиынтығы");
    for (let i = 0; i < 2; i++) { await a.locator("[data-pc]").fill("SHEBER10"); await press(a, "Қолдану"); }
    for (let i = 0; i < 3; i++) await add("Шағын кілем");
    await report(a, "delivery", 2); await report(a, "promo", 1); await report(a, "stock", 1);
  }],
  ["q07", "release", async (a) => {
    const t = async (on, ...ids) => { for (const id of ids) await a.locator(`[data-t="${id}"]`).setChecked(on); };
    await t(true, "T10", "T14", "T13", "T12", "T09");
    await press(a, "Релизді шығару");
    await t(false, "T10", "T14", "T13", "T12", "T09"); await t(true, "T02", "T05", "T07");
    await press(a, "Релизді шығару");
    await t(true, "T10", "T13");
    await press(a, "Релизді шығару");
  }],
  ["q08", "cases", async (a) => {
    await kase(a, "R6", "pos", "Шекаралық мән", "15 000 ₸");
    await kase(a, "R6", "pos", "Шешім кестесі", "18 000 ₸, стандарт жеткізу");
    await kase(a, "R6", "pos", "Қате болжау", "15 000 ₸, промокодпен");
    await kase(a, "R6", "neg", "Шекаралық мән", "14 999 ₸");
  }],
  ["q09", "promo", async (a) => {
    await code(a, "SHEBER10", 100, -5, false);
    await a.locator("[data-del]").first().click();
    await code(a, "ABCDEFGHIJKL", "5 000", 0, true);
    await code(a, "ABC123", 8000, 5, true); await code(a, "sheber10", 8000, 5, false);
    await code(a, "SHEBER10", 4999, 5, false); await code(a, "SHEBER10", 8000, -1, false);
  }],
  ["q10", "plan", async (a) => {
    await a.locator("[name=scope]").fill("Себет 1.5: себет пен төлем, 360 және 1280 px");
    await a.locator("[name=notInScope]").fill("Пікірлер: тәуекелі төмен\nПрофиль: тәуекелі төмен, өзгеріс жоқ\nЖүктеме: орташа тәуекел");
    await a.locator("[name=exit]").fill("Тәуекелі 6 және жоғары аймақтың тесті орындалды\nАшық критикалық ақау саны 0");
  }],
];
