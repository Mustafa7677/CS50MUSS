// Кванттық есептеу академиясы: «Сынап көр» сынақтарының шешімдері (tests/e2e/tries.spec.js)
const seq = async (a, gs) => { for (const g of gs) await a.locator(`[data-g="${g}"]`).click(); };
const zero = (a) => a.locator("[data-reset]").click();
// ұяшықты керек гейт шыққанша басамыз: cell(q, баған, гейт)
const cell = async (a, q, k, g) => { const b = a.locator(`[data-q="${q}"][data-k="${k}"]`); for (let i = 0; i < 6 && (await b.textContent()).trim() !== g; i++) await b.click(); };
const cnot = async (a, k, c, t) => { await cell(a, c, k, "●"); await cell(a, t, k, "⊕"); };
const slide = (a, o) => a.evaluate((r, v) => { for (const [k, x] of Object.entries(v)) { const i = r.querySelector(`[name="${k}"]`); i.value = String(x); i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true })); } }, o);
// жүктеме көп кезде бет жылжып тұрса, бір басу жоғалуы мүмкін: жол керек күйге келгенше қайталаймыз
const press = async (b, on) => { for (let i = 0; i < 4 && ((await b.getAttribute("aria-pressed")) === "true") !== on; i++) await b.click(); };
const rows = async (a, on) => {   // алдымен қосамыз, сосын артығын аламыз: соңғы жолды алып тастауға болмайды
  for (const want of [true, false]) for (let i = 0; i < 8; i++) if (on.includes(i + 1) === want) await press(a.locator(`button[data-r="${i}"]`), want);
};
module.exports = [
  ["q01", "qubit", async (a) => {
    await seq(a, ["H", "S", "S", "H"]);
    await zero(a); await seq(a, ["H", "X", "H", "Z"]);
    await zero(a); await seq(a, ["H", "T", "H"]);
  }],
  ["q02", "circuit", async (a) => {
    await cell(a, 1, 0, "H"); await cnot(a, 1, 0, 1);
    await a.locator('[data-n="3"]').click();
    await cell(a, 0, 0, "H"); await cell(a, 2, 0, "H"); await cnot(a, 1, 0, 1);
    await a.locator('[data-n="2"]').click(); await a.locator("[data-clear]").click();
    await cell(a, 0, 0, "H"); await cnot(a, 1, 0, 1); await cell(a, 1, 2, "H");
  }],
  ["q03", "grover", async (a) => {
    const it = async (n, k) => { await a.locator("[name=n]").selectOption(n); for (let i = 0; i < k; i++) await a.locator("[data-it]").click(); };
    await it("2", 6);   // N = 4: бірде-бір сынақ жай басумен орындалмайды
    if (await a.locator("xpath=following-sibling::section[1]//li[contains(@class, 'is-ok')]").count()) throw new Error("grover: N = 4");
    await it("3", 2);   // 94,5%, қалғаны −0,088
    await it("3", 6);   // 4-итерацияда 1,2%; 6-итерацияда 99,98%, бәрі теріс
  }],
  ["q04", "bb84", async (a, page) => {
    const ok = (i) => page.locator(".mk-try li").nth(i).evaluate((x) => x.classList.contains("is-ok"));
    const next = () => a.locator("[data-new]").click();
    for (let s = 0; s < 40 && !(await ok(0)); s++) { await next(); await a.locator('[data-dec="keep"]').click(); }
    await a.locator("[name=eve]").check();
    for (let s = 0; s < 40 && !(await ok(1)); s++) await next();
    for (let s = 0; s < 80 && !(await ok(2)); s++) { await a.locator('[data-dec="keep"]').click(); if (!(await ok(2))) await next(); }
  }],
  ["q05", "teleport", async (a) => {
    await a.locator('[data-m="3"]').click(); await a.locator('[data-f="XZ"]').click();
    await a.locator('[data-m="0"]').click(); await a.locator('[data-f="Z"]').click(); await slide(a, { th: 90, ph: 45 });
    await a.locator('[data-m="1"]').click(); await a.locator('[data-f="I"]').click(); await slide(a, { ph: 180 });
  }],
  ["q06", "shor", async (a) => {
    const set = async (o) => { for (const [k, v] of Object.entries(o)) await a.locator(`[name=${k}]`).fill(String(v)); };
    await set({ N: 35, a: 3 });
    await set({ N: 15, a: 7, y: 128 });
    await set({ y: "", N: 21, a: 4 });
  }],
  ["q07", "lwe", async (a) => {
    await rows(a, [1, 4, 5]); await slide(a, { k: 9 });
    await rows(a, [1, 2, 3, 4, 6]); await slide(a, { k: 12 });
    await rows(a, [2, 6]);
  }],
  ["q08", "repeater", async (a) => {
    await slide(a, { L: 550, a: 16 });
    await slide(a, { L: 1000, a: 20, lv: 1 });
    await slide(a, { lv: 5, F: 100 });
  }],
];
