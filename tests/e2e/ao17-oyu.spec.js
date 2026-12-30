// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// Ою студиясы (tools/academy/oyu.py, assets/py/oyu_turtle.py, assets/js/ao17-oyu.js). Python (Pyodide) жергілікті бумадан
// беріледі (routePyodide). Тексереміз: галерея build кезінде салынған (Python-сыз да көрінеді); код нағыз Python-да орындалып,
// сурет салынады; тапсырма шешімі «Дәл келді!», қате сурет - ұқсастық пайызы; Python қатесі жол нөмірімен; шексіз цикл бетті
// қатырмайды; import turtle; сілтемемен бөлісу; SVG жүктеу; курс беті мен бет ережесі; 360px, axe.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const ROOT = path.resolve(__dirname, "../..");
const { blockFonts, collectErrors, routePyodide } = require("../support/helpers");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, "academy/oyu.html"), "utf8").match(/<script type="application\/json" id="oy-data">([\s\S]*?)<\/script>/)[1].replace(/<\\\//g, "</"));
// тапсырма шешімдері (тест үшін; бетке шешім жазылмайды - тек мақсат суреті)
const SOL = {
  square: "for _ in range(4):\n    forward(100)\n    left(90)\n",
  star: "for _ in range(8):\n    forward(150)\n    left(135)\n",
};

async function open(page, url = "academy/oyu.html") {
  await blockFonts(page.context());
  await routePyodide(page.context());
  await page.goto(url);
  await expect(page.locator("[data-oy-status]")).toHaveText(/Python дайын|Дайын:/, { timeout: 90_000 });
}
async function runCode(page, code) {
  await page.locator("[data-oy-code]").fill(code);
  await page.locator("[data-oy-run]").click();
}

test("галерея мен тапсырмалар Python жүктелмей-ақ көрінеді: 6 ою build кезінде салынған, 8 тапсырманың мақсаты бар", async ({ page }) => {
  await blockFonts(page.context());
  await page.route(/pyodide/, (r) => r.abort());   // Python жоқ болса да бет толық
  await page.goto("academy/oyu.html");
  await expect(page.locator(".oy-ex")).toHaveCount(6);
  for (const t of await page.locator(".oy-ex svg").all()) expect(await t.locator("polyline, polygon, circle").count()).toBeGreaterThan(0);
  await expect(page.locator(".oy-task")).toHaveCount(8);
  expect(DATA.tasks.every((t) => t.target.length > 0 && t.starter && !("solution" in t))).toBe(true);
  await expect(page.locator(".oy-cmds tr")).toHaveCount(13);
});

test("код Python-да орындалады, сурет сызылады; тапсырма: дұрыс шешім - «Дәл келді», бастапқы код - ұқсастық пайызы", async ({ page }) => {
  test.setTimeout(150_000);
  const errs = collectErrors(page);
  await open(page);
  // бастапқы күй: қошқар мүйіз сызылған
  await expect(page.locator("[data-oy-draw] polyline")).not.toHaveCount(0);
  await page.locator('[data-task="square"]').click();
  await expect(page.locator('[data-task="square"]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("[data-oy-target] polyline")).toHaveCount(1);
  await expect(page.locator("[data-oy-code]")).toHaveValue(DATA.tasks[0].starter);
  await page.locator("[data-oy-check]").click();
  await expect(page.locator("[data-oy-verdict]")).toHaveText(/^Әлі ұқсамайды: ұқсастық \d+%/);
  await runCode(page, SOL.square);
  await expect(page.locator("[data-oy-status]")).toHaveText("Дайын: 4 қозғалыс");
  await page.locator("[data-oy-check]").click();
  await expect(page.locator("[data-oy-verdict]")).toHaveText("Дәл келді! «Шаршы» тапсырмасы орындалды.");
  await expect(page.locator('[data-task="square"]')).toHaveClass(/is-done/);
  // оңға бұрылып салса, шаршы басқа ширекте шығады: мақсатпен ұқсамайды
  await runCode(page, "for _ in range(4):\n    forward(100)\n    right(90)\n");
  await page.locator("[data-oy-check]").click();
  await expect(page.locator("[data-oy-verdict]")).toHaveText(/^Әлі ұқсамайды/);
  // жұлдыз
  await page.locator('[data-task="star"]').click();
  await runCode(page, SOL.star);
  await page.locator("[data-oy-check]").click();
  await expect(page.locator("[data-oy-verdict]")).toHaveText("Дәл келді! «Сегіз қырлы жұлдыз» тапсырмасы орындалды.");
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem("ao17cs:oyu")));
  expect(Object.keys(st.done).sort()).toEqual(["square", "star"]);
  expect(st.code.star).toBe(SOL.star);
  // жетістік: 4 тапсырмадан кейін
  expect(await page.evaluate(() => window.CS50KZ.achievements().find((a) => a.id === "ao17-oyu").cur)).toBe(2);
  expect(errs).toEqual([]);
});

test("Python қатесі жол нөмірімен, шексіз цикл тоқтатылады, import turtle мен print жұмыс істейді", async ({ page }) => {
  test.setTimeout(150_000);
  await open(page);
  await runCode(page, "forward(50)\nleft(90\n");
  await expect(page.locator("[data-oy-out]")).toHaveText(/^Қате \(2-жол\): Синтаксис қатесі/);
  await expect(page.locator("[data-oy-out]")).toContainText("Кеңес: Жақша сәйкес емес");
  await expect(page.locator("[data-oy-status]")).toHaveText("Қате бар");
  // ортақ редактор: жол нөмірлері, қате жолы қызылмен белгіленген (2-жол: 14 + 24 px)
  await expect(page.locator(".ae-gut")).toHaveText(/^1\n2\n3\n$/);
  await expect(page.locator(".ae-hl")).toHaveClass(/bad/);
  expect(await page.locator(".ae-hl").evaluate((e) => e.style.transform)).toBe("translateY(38px)");
  // Enter шегіністі сақтайды, Esc + Tab редактордан шығарады
  const ta = page.locator("[data-oy-code]");
  await ta.fill("");
  await ta.focus();
  await page.keyboard.type("for i in range(4):");
  await page.keyboard.press("Enter");
  await expect(ta).toHaveValue("for i in range(4):\n    ");
  await expect(page.locator(".ae-hl")).toBeHidden();   // код өзгерді: белгі алынды
  await page.keyboard.press("Escape");
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => document.activeElement && document.activeElement.matches("[data-oy-code]"))).toBe(false);
  await runCode(page, "forwad(100)\n");
  await expect(page.locator("[data-oy-out]")).toContainText("Кеңес: «forwad» деген атау жоқ");
  await runCode(page, "for _ in range(4.5):\n    forward(10)\n");
  await expect(page.locator("[data-oy-out]")).toContainText("Кеңес: range() бүтін сан қабылдайды");
  await runCode(page, "forward(50)\nleft\nforward(50)\n");
  await expect(page.locator("[data-oy-out]")).toHaveText("Ескерту (2-жол): «left» жақшасыз жазылған: команда орындалмады. left(...) деп жаз.");
  await runCode(page, "x = 0\nwhile True:\n    x += 1\n");
  await expect(page.locator("[data-oy-out]")).toContainText("шексіз цикл болуы мүмкін");
  await runCode(page, "while True:\n    forward(1)\n");
  await expect(page.locator("[data-oy-out]")).toContainText("Тым көп қозғалыс");
  await runCode(page, "import turtle\nturtle.color('көк')\nturtle.circle(80)\nprint('Сәлем, ою!')\n");
  await expect(page.locator("[data-oy-out]")).toHaveText("Сәлем, ою!\n");
  await expect(page.locator("[data-oy-draw] polyline")).toHaveAttribute("stroke", "#1d6ea6");
  await runCode(page, "from turtle import *\nfillcolor('алтын')\nbegin_fill()\nfor _ in range(3):\n    fd(80); lt(120)\nend_fill()\n");
  await expect(page.locator("[data-oy-draw] polygon")).toHaveAttribute("fill", "#c99a2e");
});

test("сілтемемен бөлісу: код сілтемеде, ашқанда сол сурет; галереядан ою ашылады; SVG жүктеледі", async ({ page, context }) => {
  test.setTimeout(150_000);
  await open(page);
  await page.locator('[data-example="tort"]').click();
  await expect(page.locator("[data-oy-code]")).toHaveValue(DATA.examples.find((e) => e.id === "tort").code);
  const code = "color('қызыл')\nfor _ in range(6):\n    forward(90)\n    left(60)\n# Алаш\n";
  await runCode(page, code);
  await page.locator("[data-oy-share]").click();
  const link = await page.locator("[data-oy-link]").inputValue();
  expect(link).toMatch(/academy\/oyu\.html#k=[A-Za-z0-9_-]+$/);
  const [dl] = await Promise.all([page.waitForEvent("download"), page.locator("[data-oy-svgdl]").click()]);
  expect(dl.suggestedFilename()).toBe("ao17-oyu.svg");
  expect(fs.readFileSync(await dl.path(), "utf8")).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"[\s\S]*<polyline[\s\S]*#b3262e/);
  const p2 = await context.newPage();
  await p2.goto(link.replace(/^https?:\/\/[^/]+\//, "/"));
  await expect(p2.locator("[data-oy-code]")).toHaveValue(code);
  await expect(p2.locator("[data-oy-status]")).toHaveText(/^Дайын:/, { timeout: 90_000 });
  await expect(p2.locator("[data-oy-draw] polyline")).toHaveCount(1);
});

test("бөлісу сілтемесіндегі бөтен код беттің өзіне жетпейді: js модулі мен ішкі атаулар жабық, кәдімгі Python жұмыс істейді", async ({ page }) => {
  test.setTimeout(150_000);
  await blockFonts(page.context());
  await routePyodide(page.context());
  await page.goto("about.html");
  await page.evaluate(() => localStorage.setItem("ao17:secret-test", "SESSION"));
  const steal = "import js\njs.window.__x = js.localStorage.getItem('ao17:secret-test')\n";
  await page.goto("academy/oyu.html#k=" + Buffer.from(steal).toString("base64url"));   // сілтемедегі код өзі іске қосылады
  await expect(page.locator("[data-oy-out]")).toHaveText("Қате (1-жол): Студияда «js» модулі жоқ: turtle, math, random, time ғана бар.", { timeout: 90_000 });
  const evil = ["import sys", "import pyodide", "__import__('js')", "__builtins__", "forward.__globals__", "().__class__.__mro__", "getattr(forward, 'x')", "eval('1')", "open('x')", "globals()",
    "import random\nrandom._os.system", "print('{0.__globals__}'.format(forward))", "f = str.format\nprint(f('{0.__globals__}', forward))", "print(*map(str.format, ['{0.__class__}'], [1]))",
    "try:\n    1/0\nexcept Exception as e:\n    e.__traceback__.tb_frame.f_globals", "g = (i for i in [1])\ng.gi_frame", "forward.__g\uff4cobals__", "match forward:\n    case object(__globals__=g): print(g)"];
  for (const code of evil) {
    await runCode(page, "print('ок')\n" + code + "\n");
    await expect(page.locator("[data-oy-out]"), code).toContainText(/Қате \(\d+-жол\)/);
  }
  expect(await page.evaluate(() => window.__x)).toBeUndefined();
  await runCode(page, "import random, math\nclass Гүл:\n    def __init__(self, r): self.r = r\n    def __str__(self): return 'гүл {:.1f}'.format(self.r)\nг = Гүл(math.pi)\ncircle(random.randint(20, 40))\nprint(г, sorted([3, 1]), '__{}__'.format(5))\n");
  await expect(page.locator("[data-oy-out]")).toHaveText("гүл 3.1 [1, 3] __5__\n");
});

test("«Суретті болжа»: нұсқа таңдау, тексеру, түсіндірме, студияда ашу - Python-сыз", async ({ page }) => {
  await blockFonts(page.context());
  await page.route(/pyodide/, (r) => r.abort());   // үш сурет build кезінде салынған
  const errs = collectErrors(page);
  await page.goto("academy/oyu.html");
  await expect(page.locator("[data-opz]")).toHaveCount(6);
  expect(DATA.pred.map((z) => z.ans)).toEqual([1, 0, 2, 1, 2, 0]);   // дұрыс жауап әр орында кездеседі
  await expect(page.locator("[data-oy-ptitle]")).toHaveText("1. Үшбұрыш па, шаршы ма? · бұрыш");
  await expect(page.locator(".oy-pln")).toHaveCount(3);
  for (let i = 0; i < 3; i++) expect(await page.locator(`[data-oy-og="${i}"] polyline`).count()).toBeGreaterThan(0);
  const chk = page.locator("[data-oy-pcheck]"), msg = page.locator("[data-oy-pmsg]");
  await expect(chk).toBeDisabled();
  await page.locator(".oy-popt").nth(1).click();
  await expect(page.locator(".oy-popt").nth(1)).toHaveClass(/is-sel/);
  await chk.click();
  await expect(msg).toHaveText(/^Дұрыс! Үш рет 120 градусқа бұрылу - толық айналым/);
  await expect(page.locator(".oy-popt").nth(1)).toHaveClass(/is-ok/);
  await expect(page.locator('[data-opz="angle"]')).toHaveClass(/is-ok/);
  // қате таңдау: дұрысы жасыл, таңдалғаны қызыл, түсіндірме
  await page.locator('[data-opz="dir"]').click();
  await expect(chk).toBeDisabled();
  await page.locator(".oy-popt").nth(0).click();
  await chk.click();
  await expect(msg).toHaveText(/^Дұрыс жауап - Б\. right\(\) сағат тілімен бұрады/);
  await expect(page.locator(".oy-popt").nth(2)).toHaveClass(/is-ok/);
  await expect(page.locator(".oy-popt").nth(0)).toHaveClass(/is-bad/);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("ao17cs:oyu")).pred)).toEqual({ angle: 1, dir: 0 });
  // студияда ашу: код редакторға түседі
  await page.locator("[data-oy-pstudio]").click();
  await expect(page.locator("[data-oy-code]")).toHaveValue(DATA.pred.find((z) => z.id === "dir").code);
  expect(errs).toEqual([]);
});

test("курс бетінде Python апталарында студия сілтемесі; бет ережесі: жария", async ({ page }) => {
  await blockFonts(page.context());
  await page.goto("academy/course.html");
  for (const w of [6, 7, 9]) await expect(page.locator(`#w${w} .crs-oyu a`)).toHaveAttribute("href", "oyu.html");
  await expect(page.locator(".crs-oyu")).toHaveCount(3);
  const out = execFileSync("python3", ["-c", "import sys; sys.path.insert(0, 'tools'); import gate; print(gate.page_rule('academy/oyu.html'))"], { cwd: ROOT, encoding: "utf8" }).trim();
  expect(out).toBe("None");
});

for (const scheme of ["light", "dark"]) {
  test(`360px, ${scheme}: студия көлденең жылжымайды, axe таза`, async ({ browser }) => {
    test.setTimeout(150_000);
    const c = await browser.newContext({ viewport: { width: 360, height: 760 }, colorScheme: scheme, reducedMotion: "reduce" });
    await blockFonts(c);
    await routePyodide(c);
    const p = await c.newPage();
    const errs = collectErrors(p);
    await p.goto("academy/oyu.html");
    await expect(p.locator("[data-oy-status]")).toHaveText(/Python дайын|Дайын:/, { timeout: 90_000 });
    await p.locator('[data-task="horn"]').click();
    await p.locator("[data-oy-check]").click();
    expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    await p.addScriptTag({ content: AXE });
    const v = await p.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
      .filter((x) => x.impact === "serious" || x.impact === "critical").map((x) => `${x.id}: ${x.nodes[0].target.join(" ")}`));
    expect(v, v.join("\n")).toEqual([]);
    expect(errs).toEqual([]);
    await c.close();
  });
}
