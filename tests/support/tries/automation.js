// AI және бизнесті автоматтандыру академиясы: «Сынап көр» сынақтарының шешімдері (tests/e2e/tries.spec.js)
const fill = async (a, o) => { for (const [k, v] of Object.entries(o)) { const f = a.locator(`[name="${k}"]`); await f.fill(v); await f.blur(); } };
const row = async (a, i, o) => { for (const [k, v] of Object.entries(o)) await a.locator(`tr[data-i="${i}"] [name=${k}]`).fill(v); };
const rate = async (a, i, o) => { for (const [k, v] of Object.entries(o)) await a.locator(`tr[data-i="${i}"] [data-k=${k}]`).selectOption(v); };
const step = async (a, t, lane, type) => { await a.locator("[name=t]").fill(t); await a.locator("[name=lane]").selectOption(lane); await a.locator("[name=type]").selectOption(type); await a.getByRole("button", { name: "Қосу", exact: true }).click(); };
const M = "Қолдау маманы";
// a02 мен a06 (swimlane), a03 пен a07 (bottleneck) бір құралды қолданады. Екінші сабақтың белгілері «asis» пен «tobe» кілтінде: tries.spec оның
// сақталғанын бетті жаңартып тексереді, ал tries[құрал] жазбасы бірінші сабақтан қалады, сондықтан реті маңызды.
module.exports = [
  ["a01", "sipoc", async (a) => {
    await a.locator("[data-ex]").click();
    await fill(a, { p: "Хат" });
    await fill(a, { trigger: "Оқушы кітап сұрады", s: "Оқушы, қойма", i: "Оқушы билеті, кітап атауы", p: "1. Билетті тексер\n2. Кітапты тап\n3. Мерзімін жаз\n4. Кітапты бер", o: "Кітап мерзімімен берілді", c: "Оқушы", owner: "Кітапханашы" });
  }],
  ["a02", "swimlane", async (a) => {
    await a.getByRole("button", { name: "8-қадамды жоғары" }).click();   // «Клиентке жазады» маманның өз қадамдарына дейін көтеріледі
    for (const i of [7, 6]) await a.getByRole("button", { name: `${i}-қадамды жоғары` }).click();
    await a.getByRole("button", { name: "Картаны тазалау" }).click();
    await a.getByRole("button", { name: "Мысал картаны салу" }).click();
    for (const i of [6, 3, 2]) await a.getByRole("button", { name: `${i}-қадамды өшіру` }).click();
    await a.getByRole("button", { name: "Картаны тазалау" }).click();
    await step(a, "Форма толтырады", "Клиент", "manual");
    for (const [t, k] of [["Өтінімді оқиды", "manual"], ["Тапсырысты табады", "manual"], ["Сома аз ба?", "decision"], ["Клиентке жазады", "manual"]]) await step(a, t, M, k);
    await step(a, "Ақшаны қайтарады", "Жүйе", "system");
  }],
  ["a03", "bottleneck", async (a) => {
    await row(a, 1, { n: "3" });
    await a.locator("[data-reset]").click();
    await row(a, 0, { n: "1" }); await row(a, 3, { n: "1" });
    await row(a, 0, { n: "2" }); await row(a, 1, { n: "5" }); await row(a, 2, { n: "2" }); await row(a, 3, { n: "3" });
  }],
  ["a04", "matrix", async (a) => {
    await rate(a, 1, { risk: "2", rule: "4" });
    await rate(a, 0, { rule: "1", data: "5", risk: "5" });
    await rate(a, 1, { risk: "5" });
    for (const t of ["Шағымды өңдеу", "Сирек есеп", "Жұмыс уақытына жауап"]) { await a.locator("[name=t]").fill(t); await a.getByRole("button", { name: "Қосу" }).click(); }
    const all = { vol: "4", rule: "4", data: "4", stab: "4", risk: "2" };   // ұсыныс бес баға түгел қойылғанда ғана шығады
    await rate(a, 2, { ...all, data: "1" }); await rate(a, 3, { ...all, vol: "1" }); await rate(a, 4, all);
  }],
  ["a05", "roi", async (a) => {
    await fill(a, { build: "6 000 000", share: "80", save: "7,5" });
    await a.locator("[data-back]").click();
    await fill(a, { share: "8" });
    await fill(a, { build: "100 000", share: "11", run: "120000" });
  }],
  ["a06", "swimlane", async (a) => {
    await a.getByRole("button", { name: "Әселдің нұсқасынан бастау" }).click();
    await step(a, "Нөмірі бар ма?", M, "decision");
    for (const t of ["Нөмірін сұрайды", "CRM-нен іздейді", "Қойма кестесінен іздейді", "Сайттан іздейді"]) await step(a, t, M, "manual");
    await step(a, "Сома 50 000 ₸-ден көп пе?", M, "decision");
    await step(a, "Клиенттің жауабын күтеді", "Клиент", "wait");
    await step(a, "Жауапты оқиды", M, "manual");
    await step(a, "Түстен кейінгі тексерісті күтеді", "Менеджер", "wait");
  }],
  ["a07", "bottleneck", async (a) => {   // 3-сабақтан кейін «Қазір» өзгерген: алдымен мысал қайтады, сосын «Жаңаға» көшіріледі
    await a.getByRole("tab", { name: "Қазір (as-is)" }).click(); await a.locator("[data-reset]").click();
    await a.getByRole("tab", { name: "Жаңа (to-be)" }).click(); await a.locator("[data-reset]").click();
    await row(a, 1, { min: "4" });
    await row(a, 1, { min: "0,5" }); await row(a, 2, { min: "1" }); await row(a, 3, { min: "2" });
    await row(a, 1, { min: "7", n: "1" });
  }],
  ["a08", "workflow", async (a) => {
    const run = () => a.getByRole("button", { name: "Іске қосу: 12 өтінім" }).click();
    await fill(a, { "kw-delivery": "курьер, мекенжай, күнін" }); await run();
    await a.locator("[name=dedupe]").uncheck(); await fill(a, { limit: "10 000" }); await run();
    await a.locator("[data-back]").click();
    await fill(a, { "kw-refund": "", "kw-delivery": "", "kw-question": "" }); await run();
  }],
  ["a09", "reqs", async (a) => {
    const ok = "Берілгені: хатта нөмір бар. Егер нөмір жүйеде болса, онда сомасы 1 минут ішінде қосылады.", no = "Берілгені: нөмір жүйеде жоқ. Егер іздеу 2 рет нәтижесіз болса, онда өтінім маманға түседі.";
    await a.locator("[name=role]").selectOption("бухгалтер");
    await fill(a, { want: "қайтару тізімінің күн сайын дайын келгенін", why: "жүйеден қолмен көшіруге 40 минут кетеді", crit: `${ok}\n${no}` });
    await fill(a, { why: "жүйемен жұмыс ыңғайлы болады" });
    await fill(a, { why: "қолмен көшіруге 40 минут кетеді", crit: `${ok}\n${no}\nБерілгені: жүйе 30 секунд жауап бермейді. Егер кідіріс қайталанса, онда бухгалтерге хабар барады.` });
  }],
  ["a10", "proposal", async (a) => {
    await fill(a, { problem: "Кешке түскен өтінім 12 жұмыс сағатын күтеді", not: "Ашулы клиентпен сөйлесу адамда қалады, себебі оған түсіністік керек",
      risks: "1) Автоматты үлес аз шығады - алдымен шағын сынақ өткіземіз\n2) Санатты қате жіктейді: күмәндісі адамға барады\n3) Жүйе істен шығады - өтінімді қолмен өңдейміз" });
  }],
];
