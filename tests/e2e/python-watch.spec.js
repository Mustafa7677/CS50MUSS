// Аяқталмайтын цикл бетті қатырмайды (main.js, __cs50kz_watch): ойын алаңы, лекциядағы «Іске қосу», жоба зертханасы, Flask.
// Python - tests/node_modules/pyodide: желі керек емес.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { blockFonts } = require("../support/helpers");

const PYDIR = path.join(__dirname, "../node_modules/pyodide/");
const TYPE = { wasm: "application/wasm", js: "application/javascript", json: "application/json" };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

test.beforeEach(async ({ context }) => {
  await blockFonts(context);
  await context.route(/cdn\.jsdelivr\.net\/pyodide\/v0\.26\.4\/full\/([^?]*)/, (r) => {
    const f = r.request().url().match(/full\/([^?]*)/)[1];
    if (!fs.existsSync(PYDIR + f)) return r.fulfill({ status: 404, body: "" });
    return r.fulfill({ status: 200, body: fs.readFileSync(PYDIR + f), headers: { "content-type": TYPE[f.split(".").pop()] || "application/octet-stream", "access-control-allow-origin": "*" } });
  });
});

// сұрақтарға адамша жауап: шамамен 0,3 секундтан кейін
function answer(page, plan) {
  const seen = [];
  page.on("dialog", async (d) => { seen.push([d.type(), d.message()]); const a = plan(d, seen.length); await wait(a.ms || 300); await (a.no ? d.dismiss() : d.accept(a.text)); });
  return seen;
}
const run = async (page, code) => { await page.fill(".pg-editor", code); await page.click(".pg-run"); };

test("ойын алаңы: шексіз цикл сұрақпен тоқтайды, «жоқ» десе жалғасады, келесі код қалыпты жүреді @slow", async ({ page }) => {
  const errs = [], seen = answer(page, (d, n) => ({ no: n === 1 })), out = page.locator(".pg-output");   // collectErrors терезеге өзі жауап береді, сондықтан мұнда қолданылмайды
  page.on("pageerror", (e) => errs.push(e.message));
  await page.goto("playground.html");
  await run(page, "n = 3\nwhile n != 0:\n    print('мияу')");
  await expect(out).toContainText("Бағдарлама тоқтатылды: цикл аяқталмады.", { timeout: 60_000 });
  expect(seen.map((x) => x[0])).toEqual(["confirm", "confirm"]);
  expect(seen[0][1]).toContain("10 секундтан бері тоқтамай жүр");
  const text = await out.innerText();
  expect(text).toContain("мияу");
  expect(text.length).toBeLessThan(2000);              // миллион жол бетке шықпайды
  expect(text).not.toMatch(/Traceback|CS50KZStop/);
  await expect(page.locator(".ao-bota-coach, .bc")).toHaveCount(0);
  await run(page, "print(6 * 7)");
  await expect(out).toHaveText("42");
  await run(page, "for i in range(100000):\n    print(i)");
  await expect(out).toContainText("шығыс тым ұзын: басы ғана көрсетілді");
  expect((await out.innerText()).length).toBeLessThan(62000);
  expect(seen).toHaveLength(2);
  expect(errs).toEqual([]);
});

test("ойланып жауап берген уақыт пен қатені ұстап алатын цикл: input() күтуі есепке кірмейді, except циклді құтқармайды @slow", async ({ page }) => {
  const seen = answer(page, (d) => (d.type() === "prompt" ? { ms: 11_000, text: "4" } : {})), out = page.locator(".pg-output");
  await page.goto("playground.html");
  await run(page, "n = int(input('Сан: '))\ns = 0\nfor i in range(20000):\n    s += n\nprint(s)");
  await expect(out).toContainText("80000", { timeout: 60_000 });
  expect(seen.map((x) => x[0])).toEqual(["prompt"]);
  await run(page, "while True:\n    try:\n        x = int('а')\n    except:\n        pass");
  await expect(out).toContainText("Бағдарлама тоқтатылды", { timeout: 60_000 });
  expect(seen.map((x) => x[0])).toEqual(["prompt", "confirm"]);
});

test("лекция: шексіз цикл мысалы бетті қатырмайды, шығысының басы көрінеді @slow", async ({ page }) => {
  const seen = answer(page, () => ({}));
  await page.goto("python/lectures/week-2.html");
  const pre = page.locator("pre[data-lang=python]", { hasText: "while i != 0:" }).first();
  await pre.locator(".run-btn").click();
  const out = page.locator("pre.run-output").first();
  await expect(out).toContainText("Бағдарлама тоқтатылды", { timeout: 60_000 });
  await expect(out).toContainText("meow");
  await expect(pre.locator(".run-btn")).toBeEnabled();
  expect(seen).toHaveLength(1);
});

test("лекция: ат жоғарыдағы мысалда анықталса, қате хабарының орнына соны айтады; мысал іске қосылған соң код жүреді @slow", async ({ page }) => {
  answer(page, () => ({ text: "Асан", ms: 50 }));
  await page.goto("lectures/week-6.html");
  const pre = page.locator("pre[data-lang=python]", { hasText: 'print("hello,", answer)' }).last(), out = pre.locator("xpath=following-sibling::pre[contains(@class,'run-output')][1]");
  const first = page.locator("pre[data-lang=python]", { hasText: "answer = " }).first();
  await pre.locator(".run-btn").click();
  await expect(out).toHaveText("«answer» жоғарыдағы мысалда анықталған. Алдымен сол кодты іске қос, сосын осыған қайт.", { timeout: 60_000 });
  await first.locator(".run-btn").click();
  await expect(first.locator("xpath=following-sibling::pre[contains(@class,'run-output')][1]")).toBeVisible();
  await expect(first.locator(".run-btn")).toBeEnabled();
  await pre.locator(".run-btn").click();
  await expect(out).toHaveText("hello, Асан");
});

test("жоба зертханасы мен Flask: шексіз цикл тоқтайды, түзетілген код қайта жүреді @slow", async ({ page }) => {
  const errs = [], seen = answer(page, () => ({}));
  page.on("pageerror", (e) => errs.push(e.message));
  await page.goto("projects.html");
  const lab = page.locator('.pj-lab[data-mode="py-text"]').first(), out = lab.locator(".pj-lab-out");
  const put = (l, v) => l.evaluate((t, x) => { t.value = x; t.dispatchEvent(new Event("input", { bubbles: true })); }, v);
  await put(lab.locator("textarea"), "print('басы')\nwhile True:\n    pass");
  await lab.locator(".pj-run").evaluate((b) => b.click());
  await expect(out).toContainText("Бағдарлама тоқтатылды: цикл аяқталмады.", { timeout: 60_000 });
  await expect(out).toContainText("басы");
  await put(lab.locator("textarea"), "print(2 + 2)");
  await lab.locator(".pj-run").evaluate((b) => b.click());
  await expect(out).toHaveText("4");

  await page.goto("flask.html");
  const log = page.locator(".fl-log"), status = page.locator(".fl-status"), code = page.locator(".fl-code"), body = page.frameLocator(".fl-frame").locator("body");
  await page.locator(".fl-run").click();
  await expect(status).toHaveText("200", { timeout: 90_000 });
  const old = await code.inputValue();
  await put(code, 'from flask import Flask\napp = Flask(__name__)\n\n@app.route("/")\ndef index():\n    n = 1\n    while n > 0:\n        n += 1\n    return str(n)\n');   // редактор өзгерісті өзі қайта жүктейді
  await expect(status).toHaveText("500", { timeout: 60_000 });
  await expect(log).toContainText("Бағдарлама тоқтатылды: цикл аяқталмады.");
  await expect(log).not.toContainText("CS50KZStop");
  await put(code, old);
  await expect(status).toHaveText("200", { timeout: 60_000 });
  await expect(body).toContainText("Сәлем, әлем!");
  expect(seen.every((x) => x[0] === "confirm")).toBe(true);
  expect(errs).toEqual([]);
});
