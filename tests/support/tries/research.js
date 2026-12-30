// Ғылыми зерттеу академиясы: «Сынап көр» сынақтарының шешімдері (tests/e2e/tries.spec.js)
const fill = async (a, o) => { for (const [k, v] of Object.entries(o)) { const f = a.locator(`[name="${k}"]`); if ((await f.evaluate((e) => e.tagName)) === "SELECT") await f.selectOption(v); else await f.fill(v); } };
// Құрал мәтін өрісін жазып болған соң (0,9 секунд) тексереді: әр шешімнен кейін сол сынақтың белгісін күтеміз
const done = (a, i) => a.locator(`xpath=following-sibling::section[contains(@class, "mk-try")][1]//li[${i}][contains(@class, "is-ok")]`).waitFor();
const A = "12 14 15 15 16 17 17 18 19 20 21", B = "11 12 13 13 14 14 14 15 15 16 16 17";
module.exports = [
  ["r01", "rq", async (a) => {
    await fill(a, { q: "9-сынып оқушыларының ұйқы уақыты мен математикадан балы арасында байланыс бар ма?" });
    await done(a, 1);
    await fill(a, { q: "Қысқа ұйқы оқушының тест балына әсер ете ме?" });
    await done(a, 2);
    await fill(a, { q: "Музыка тыңдау жоғары сынып оқушыларының көңіл күйіне әсер ете ме?" });
    await done(a, 3);
  }],
  ["r02", "search", async (a) => {
    await fill(a, { ex: "covid" });
    await done(a, 1);
    await fill(a, { ex: "", c1: "ventilation, airflow, CO2", c2: "attention, focus, concentration", c3: "school, classroom, pupils" });
    await done(a, 2);
    await fill(a, { c1: "желдету, таза ауа", c2: "зейін, назар", c3: "" });
    await done(a, 3);
  }],
  ["r03", "craap", async (a) => {
    await fill(a, { t: "Жарнама мақала", c: "5", r: "5", a: "5", ac: "5", p: "1" });
    await a.locator("[data-add]").click();
    await fill(a, { t: "Белгісіз блог", c: "5", r: "2", a: "1", ac: "1", p: "1" });
    await a.locator("[data-add]").click();
  }],
  ["r04", "hypo", async (a) => {
    await fill(a, { iv: "ұйқыны бір сағатқа ұзартса", dv: "диктанттағы қате саны", dir: "down", why: "ми жақсырақ демалады", ctrl: "мәтін, уақыт, сынып, мұғалім, кабинет" });
    await done(a, 2);
    await fill(a, { dv: "оқушының көңіл күйі" });
    await done(a, 3);
  }],
  ["r05", "groups", async (a, page) => {
    await a.locator("[name=k]").selectOption("3");
    await a.locator("[name=k]").selectOption("2");
    const li = page.locator(".mk-try li").nth(1);
    for (let s = 1; s < 60 && !/is-ok/.test((await li.getAttribute("class")) || ""); s++) { await fill(a, { seed: String(s) }); await a.locator("[name=seed]").blur(); }
    await done(a, 1);
    for (const c of await a.locator("input[type=checkbox]").all()) await c.check();
    await fill(a, { ids: "Айгүл\nБерік\nСәуле\nДархан" });
  }],
  ["r06", "sample", async (a) => {
    await fill(a, { N: "120" });
    await done(a, 1);
    await fill(a, { N: "60 000" });
    await done(a, 2);
    await fill(a, { N: "100", rr: "50" });
    await done(a, 3);
  }],
  ["r07", "survey", async (a) => {
    await a.locator("[data-add]").click();
    await fill(a, { sc: "f", q: "Үзілісте кабинет қаншалықты жиі желдетіледі?" });
    await a.locator("[data-add]").click();
    await done(a, 2);
    await fill(a, { sc: "5", q: "Кабинеттің ауасы таза" });
    await done(a, 3);
    await fill(a, { q: "Желдету пайдалы және қажет екенімен келісесіз бе?" });
  }],
  ["r08", "stats", async (a) => {
    await fill(a, { x: "1 2 3 4 90" });
    await done(a, 1);
    await fill(a, { x: "17 18 18 18,5 18,5 19 19 20" });
    await done(a, 2);
    await fill(a, { x: `${A} 35 28 30 32 33` });
    await done(a, 3);
  }],
  ["r09", "ttest", async (a) => {
    await fill(a, { a: "14 17 20", b: "13 14,5 16" });
    await done(a, 1);
    await fill(a, { a: `${A} ${A}`, b: `${B} ${B}` });
    await done(a, 2);
    await fill(a, { a: A.replace("21", "60"), b: B });
    await done(a, 3);
  }],
  ["r10", "chart", async (a) => {
    await a.locator("[name=y0]").uncheck();
    await fill(a, { type: "line", d: "Қаңтар, 14\nАқпан, 15,5\nНаурыз, 17" });
    await done(a, 2);
    await a.locator("[name=y0]").check();
    await done(a, 1);
    await fill(a, { type: "bar", d: "Қаңтар, −14\nШілде, 21,5" });
  }],
  ["r11", "cite", async (a) => {
    const add = () => a.locator("[data-add]").click();
    await fill(a, { ty: "journal", au: "Lee, Min-Jun", yr: "2021", ti: "Sample article", jn: "Sample Journal", vol: "3", doi: "10.1000/xyz123" });
    await done(a, 1);
    await add();
    await fill(a, { ty: "book", au: "Смағұлова, Айгүл", ti: "Үлгі кітап", pub: "Мектеп", doi: "" });
    await add();
    await fill(a, { ty: "web", au: "Үлгі ұйым", yr: "n.d.", ti: "Үлгі бет", doi: "https://example.org/page" });
    await add();
  }],
  ["r12", "abstract", async (a) => {
    await a.locator("[data-exm]").click();
    await fill(a, { intro: "Мақсат - желдетудің зейінге әсерін тексеру.", meth: "24 оқушы кездейсоқ екі топқа бөлінді.", res: "Орташа балл 16,73 және 14,17 (p = 0,016; d = 1,14).", disc: "Дерек болжамды қолдайды. Іріктеме шағын." });
    await done(a, 1);
    await done(a, 2);
    await fill(a, { disc: "Желдету зейінді жақсартатынын дәлелдедік." });
  }],
];
