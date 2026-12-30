// Мобильді қосымша инженериясы академиясы: «Сынап көр» сынақтарының шешімдері (tests/e2e/tries.spec.js).
// 7-сабақта сол «model» құралы басқа тізіммен («api» кілті) жүреді: оны mobile.spec.js тексереді.
module.exports = [
  ["m01", "device", async (a) => {
    const n = async (v) => { await a.locator("[name=n]").fill(v); await a.locator("[name=n]").blur(); };   // терілген сан өрістен шыққанда саналады
    await n("3");
    await a.locator("[name=mode]").selectOption("expanded");
    await a.locator("[name=h]").fill("48");
    await a.locator("[name=scale]").selectOption("2");
    await n("2");
    await n("6");
  }],
  ["m02", "nulls", async (a) => {
    for (const [i, v] of [[5, 1], [6, 1], [2, 0], [4, 0], [10, 0], [3, 2], [7, 2], [11, 2]]) await a.locator(`[name=nl${i}][value="${v}"]`).check();
  }],
  ["m03", "pipeline", async (a) => {
    const add = (op) => a.locator(`[data-add="${op}"]`).click(), clear = async () => { while (await a.locator("[data-del]").count()) await a.locator("[data-del]").first().click(); };
    await add("length");
    await clear();
    await add("where"); await add("where"); await add("map");
    await a.locator('li[data-i="1"] [data-arg]').selectOption("health");
    await clear();
    await add("where"); await add("take"); await a.locator('li[data-i="1"] [data-arg]').selectOption("2");
    await clear();
    await add("take"); await a.locator("[data-arg]").selectOption("2"); await add("where");
  }],
  ["m04", "model", async (a) => {
    await a.locator("[name=json]").fill('[{"name": "а", "goal": 7, "done": 4}, {"name": "ә", "goal": 3, "done": 1}, {"name": "б", "goal": 0.5, "done": 1}]');
    await a.locator('tr[data-i="1"] [data-k=type]').selectOption("double");
    await a.locator('tr[data-i="1"] [data-k=name]').fill("goalPerWeek");
    await a.locator('tr[data-i="2"] [data-k=nullable]').check();
    await a.locator('tr[data-i="2"] [data-k=key]').fill("dnoe");
  }],
  ["m05", "loop", async (a) => {
    const p3 = a.locator('[data-p="2"]'), p4 = a.locator('[data-p="3"]');
    await p3.locator("[data-step]").click();
    for (let i = 0; i < 3; i++) await p3.locator("[data-next]").click();
    await p4.locator("[data-step]").click();
    for (let i = 0; i < 4; i++) await p4.locator("[data-next]").click();
    await p4.locator("[data-step]").click();
    for (const o of ["a", "f", "c", "d", "b", "e"]) await p4.locator(`[data-o="${o}"]`).click();
    await p4.locator("[data-ck]").click();
  }],
  ["m06", "phone", async (a) => {
    const code = a.locator("[name=code]"), start = await code.inputValue(), run = async (c) => { await code.fill(c); await a.locator("[data-run]").click(); };
    await run(start.replaceAll("width: 160", "width: 130"));
    await a.locator("[name=dev]").selectOption("412");
    await run("Scaffold(body: Row(children: [Expanded(flex: 2, child: Text('Бүгін')), Expanded(child: Text('Апта')), Expanded(child: Text('Ай'))]))");
  }],
  ["m08", "net", async (a) => {
    await a.locator("[name=timeout]").selectOption("2");
    await a.locator("[name=loading]").check();
    await a.locator("[name=error]").check();
    await a.locator("[name=timeout]").selectOption("5");
    await a.locator("[name=retries]").selectOption("1");
  }],
  ["m09", "streak", async (a) => {
    for (const [o, x] of [["-5", "0"], ["-1, -1, -3", "1"], ["0, 1", "1"]]) {
      await a.locator("[name=offs]").fill(o);
      await a.locator("[name=exp]").fill(x);
      await a.locator("form button[type=submit]").click();
    }
  }],
  ["m10", "passport", async (a) => {
    await a.locator("[name=goal]").fill("Оқушылар күнделікті әдетін 10 секундта белгілейді");
    await a.locator("[name=notInScope]").fill("Синхрондау жоқ, өйткені сервер әлі дайын емес\nХабарландыру жоқ\nТек қазақ тілі");
  }],
];
