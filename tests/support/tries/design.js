// Дизайн академиясы: «Сынап көр» сынақтарының шешімдері (tests/e2e/tries.spec.js)
// Өрістен шыққанда (blur) мән аяқталған саналады: теріліп жатқан аралық мәнді сынақ қарамайды
const put = async (f, v) => { await f.fill(String(v)); await f.blur(); };
const fill = async (a, o) => { for (const [k, v] of Object.entries(o)) await put(a.locator(`[name="${k}"]`), v); };
const hex = (a, k, v) => put(a.locator(`[data-hex=${k}]`), v);

module.exports = [
  ["d01", "ornament", async (a) => {
    await fill(a, { n: 6 });
    await a.locator("[name=shape]").selectOption("romb");
    await a.locator("[name=mir]").uncheck();
    await fill(a, { n: 8, sw: 7, bg: "#1e1b4b", fg: "#fde68a" });
  }],
  ["d02", "contrast", async (a) => {
    await hex(a, "fg", "#38bdf8"); await hex(a, "bg", "#ffffff");
    await hex(a, "fg", "#0891b2");
    await hex(a, "fg", "#757575"); await hex(a, "bg", "#000000");
  }],
  ["d03", "palette", async (a) => {
    for (const x of ["analog", "comp", "triad"]) await a.locator("[name=harm]").selectOption(x);
    await hex(a, "base", "#e60000");
  }],
  ["d04", "type", async (a) => {
    await fill(a, { base: 20 });
    await fill(a, { base: 16 });
    await a.locator("[name=ratio]").selectOption("1.5");
    await fill(a, { base: 18, width: 640 });
  }],
  ["d05", "grid", async (a) => {
    await fill(a, { g: 110 });
    await fill(a, { w: 360, c: 4, g: 16, m: 16, k: 4 });
    await fill(a, { w: 1200, c: 10, g: 24, m: 0, k: 2 });
  }],
  ["d06", "wire", async (a) => {
    const add = async (k) => { await a.locator("[name=add]").selectOption(k); await a.locator("[data-add]").click(); };
    await a.locator('[data-mv="-1"][data-i="1"]').click();                       // баннер бірінші
    for (const i of [4, 3]) await a.locator(`[data-mv="-1"][data-i="${i}"]`).click();   // іздеу тақырыптан кейін
    await add("cards"); await add("form");
    for (const n of ["Баннер", "Мәтін блогы", "Футер", "Карточкалар торы", "Пішін"]) await a.getByRole("button", { name: `${n}: алып тастау` }).click();
  }],
  ["d07", "jobs", async (a) => {
    await fill(a, { w: "автобус күтіп тұрғанда", q: "экранда кестені көргім келеді", s: "суықта тұрмай, уақытында шығамын" });
    await fill(a, { q: "келесі рейсті білгім келеді" });
    await a.locator("[data-add]").click();
    await fill(a, { w: "Қашан автобус күтіп тұрғанда,", q: "досыма кешігетінімді айтқым келеді", s: "ол мені босқа күтпейді" });
    await a.locator("[data-add]").click();
  }],
  ["d08", "flow", async (a) => {
    const t = a.locator("[name=t]");
    await t.fill("Кіру\nІздеу\nНәтиже\n? Кітап бар ма?\n- Иә → Кітап беті\n- Жоқ -> Кезекке тұру\nКітап беті\nХабар");
    await t.fill("Іздеу\n? Табылды ма?\n- Иә → Кітап беті\n- Жоқ → Сөзді түзету\nКітап беті\n? Кітап бар ма?\n- Иә → Брондау\n- Жоқ → Кезекке тұру\nХабар");
  }],
  ["d09", "a11y", async (a) => {
    await fill(a, { tw: 120, th: 20 });
    await fill(a, { tw: 20, th: 20, tp: 12 });
    for (const k of ["contrast", "labels", "headings", "lang", "errors", "motion"]) await a.locator(`[name=${k}]`).check();
  }],
  ["d10", "heur", async (a) => {
    const add = async (k, t, s) => { await a.locator(`[name="n_${k}"]`).fill(t); await a.locator(`[name="s_${k}"]`).selectOption(String(s)); };
    await add("help", "Мерзімді ұзарту жолы жазылмаған", 2); await add("minimal", "Баннер үлкен", 2); await add("consistency", "«Кітап» пен «басылым» аралас", 1);
    await add("status", "Брондаудан кейін хабар жоқ", 4); await add("prevention", "Жою батырмасы тым жақын", 3);
  }],
  ["d11", "sus", async (a) => {
    const row = async (p, s) => { for (let q = 0; q < 10; q++) await a.locator(`[data-a="${p}-${q}"]`).selectOption(s[q]); };
    await a.locator("[data-ex]").click();
    await row(4, "3333333333");   // бірдей баға
    await row(4, "2424242424");   // 25 балл: орташасы 68-ден асуы үшін алғашқы екеуі көтеріледі
    await row(0, "5151515151"); await row(1, "5151515151");
    for (const c of await a.locator("[data-ok]").all()) await c.check();
    for (const p of [0, 1, 2, 3]) await row(p, "2424242424");
  }],
  ["d12", "tokens", async (a) => {
    await fill(a, { pre: "shelf" });
    await hex(a, "pr", "#4ade80");
    await hex(a, "pr", "#15803d");
  }],
];
