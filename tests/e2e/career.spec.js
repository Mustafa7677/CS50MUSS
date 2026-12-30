// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// AO17 Мансап академиясы (tools/academy/career.py, assets/js/career.js): академия беті және 12 сабақ.
// Тексереміз: беттер мен сілтемелер, сандар беттің өз тізімінен; тест (қате жауапта түсіндірме, бәрі дұрыс болғанда сабақ аяқталады),
// тізім мен прогресс «ao17:career» кілтінде; 12 құралдың әрқайсысы нақты нәтиже береді; «Өтінімге дайын пакет» құралдардың
// дерегінен белгіленеді; басты бет, мәзір, футер, бағдарламалар беті; 360px және axe.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { blockFonts, collectErrors } = require("../support/helpers");

const ROOT = path.resolve(__dirname, "../..");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const IDS = Array.from({ length: 12 }, (_, i) => `c${String(i + 1).padStart(2, "0")}`);
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const store = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("ao17:career") || "{}"));

test("академия беті мен 12 сабақ: сілтемелер бар файлға апарады, сандар тізімнен, әр сабақта 4 сұрақ пен бір құрал", () => {
  let quiz = 0;
  const tools = new Set();
  for (const f of ["index", ...IDS].map((x) => `academy/career/${x}.html`)) {
    const html = read(f), main = html.slice(html.indexOf("<article"), html.indexOf("</article>"));
    expect(html, f).not.toMatch(/INSIDE TECH|Ұстаз/);
    for (const [, h] of main.matchAll(/href="([^"]+)"/g)) {
      if (/^(https?:|mailto:)/.test(h)) continue;
      if (h.startsWith("#")) { expect(main.includes(`id="${h.slice(1)}"`), `${f} ${h}`).toBe(true); continue; }
      expect(fs.existsSync(path.join(ROOT, "academy/career", h.split("#")[0].split("?")[0])), `${f} ${h}`).toBe(true);
    }
    if (f.endsWith("index.html")) continue;
    const qs = [...main.matchAll(/<fieldset class="mk-q" data-a="(\d)">/g)];
    expect(qs.length, f).toBe(4);
    quiz += qs.length;
    const tool = main.match(/data-tool="([a-z]+)"/);
    expect(tool, f).not.toBeNull();
    tools.add(tool[1]);
    expect(main.match(/data-ck="/g).length, f).toBe(3);
  }
  expect(tools.size).toBe(12);
  const idx = read("academy/career/index.html");
  expect([...idx.matchAll(/data-mk-lid="(c\d\d)"/g)].map((m) => m[1])).toEqual(IDS);
  expect(idx).toContain(`<li><b>${IDS.length}</b><span>сабақ</span></li><li><b>${quiz}</b><span>тест сұрағы</span></li><li><b>${tools.size}</b><span>интерактив құрал</span></li>`);
  expect(idx.match(/data-pack="/g).length).toBe(6);
});

test("тест: толық емес жауап тексерілмейді, бәрі дұрыс болғанда сабақ аяқталады; тізім сақталады; академия бетінде прогресс", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("academy/career/c01.html");
  await expect(page.locator("[data-mk-state]")).toHaveText("Тест әлі тапсырылмаған · Тізім: 0 / 3");
  const qs = page.locator(".mk-q");
  const ans = await qs.evaluateAll((fs) => fs.map((f) => f.getAttribute("data-a")));
  // бірінші сұраққа қате жауап, қалғаны бос
  await qs.nth(0).locator(`input:not([value="${ans[0]}"])`).first().check();
  await page.getByRole("button", { name: "Тексеру", exact: true }).click();
  // толық емес жауап тексерілмейді: әйтпесе дұрысын бір-бірлеп байқап табуға болады. Фокус жауапсыз сұраққа барады
  await expect(page.locator("[data-mk-qres]")).toHaveText("Жауапсыз сұрақ: 3. Бәріне жауап берсең, бірге тексереміз.");
  await expect(qs.nth(0)).not.toHaveClass(/is-bad|is-ok/);
  await expect(page.locator(".mk-why:visible")).toHaveCount(0);
  await expect(qs.nth(1).locator("input").first()).toBeFocused();
  for (let i = 0; i < 4; i++) await qs.nth(i).locator(`input[value="${ans[i]}"]`).check();
  await page.getByRole("button", { name: "Тексеру", exact: true }).click();
  await expect(page.locator("[data-mk-qres]")).toHaveText("4 / 4 дұрыс. Сабақ аяқталды ✓");
  await expect(page.locator(".mk-q.is-ok")).toHaveCount(4);
  await page.locator(".mk-cl input").first().check();
  await expect(page.locator("[data-mk-state]")).toHaveText("Сабақтың тесті тапсырылды ✓ · Тізім: 1 / 3");
  await page.reload();
  await expect(page.locator(".mk-cl input").first()).toBeChecked();
  await expect(page.locator("[data-mk-state]")).toHaveClass(/is-done/);
  // екінші сабақ: тек тізім - «басталды»
  await page.goto("academy/career/c02.html");
  await page.locator(".mk-cl input").nth(1).check();
  await page.goto("academy/career/index.html");
  await expect(page.locator("[data-mk-prog]")).toHaveText("Сенің прогресің: 1 / 12 сабақ аяқталды, 1 басталды.");
  await expect(page.locator('[data-mk-lid="c01"]')).toHaveClass(/is-done/);
  await expect(page.locator('[data-mk-lid="c02"]')).toHaveClass(/is-started/);
  await expect(page.locator("[data-mk-pack]")).toHaveText("0 / 6 дайын");
  expect(errors).toEqual([]);
});

test("тест: жауабы ашылған сұрақ есептелмейді, орнына сол сабақтың басқа сұрағы шығады; қатесі қайталауға, алғашқы тапсыру күндікке жазылады", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("academy/career/c01.html");
  const live = page.locator(".mk-q:not([disabled])"), btn = page.getByRole("button", { name: "Тексеру", exact: true }), res = page.locator("[data-mk-qres]");
  // ok - дұрыс жауап берілетін сұрақтардың реті, қалғаны әдейі қате
  const fill = async (ok) => { for (let i = 0, n = await live.count(); i < n; i++) { const a = await live.nth(i).getAttribute("data-a"); await live.nth(i).locator(ok.includes(i) ? `input[value="${a}"]` : `input:not([value="${a}"])`).first().check(); } };
  const day = await page.evaluate(() => AO17Career && new Date(Date.now() + 864e5 - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10));
  await fill([1, 2]);
  await btn.click();
  await expect(res).toHaveText("2 / 4 дұрыс. Жаңа сұрақ: 2.");
  await expect(page.locator(".mk-again")).toBeFocused();
  await expect(page.locator(".mk-q.is-bad .mk-why").first()).toContainText("Дұрысы:");
  await expect(page.locator(".mk-q.is-bad .is-right")).toHaveCount(2);
  await expect(live).toHaveCount(2);                                      // ескі сұрақтар жабық, жаңасы сол қалыпта
  const texts = await page.locator(".mk-q").evaluateAll((l) => l.map((q) => [...q.querySelectorAll("legend, .mk-opt")].map((x) => x.textContent).join("|")));
  expect(new Set(texts).size).toBe(6);
  let s = await store(page);
  expect(s.lessons).toBeUndefined();
  expect(Object.entries(s.fmt.m).map(([k, c]) => [/^c01\.b[a-z0-9]+$/.test(k), c])).toEqual([[true, { box: 1, due: day, n: 1 }], [true, { box: 1, due: day, n: 1 }]]);
  // жаңасының біреуі де қате: тағы бір жаңа сұрақ
  await fill([1]);
  await btn.click();
  await expect(res).toHaveText("3 / 4 дұрыс. Жаңа сұрақ: 1.");
  await expect(page.locator(".mk-q:visible")).toHaveCount(6);
  expect((await store(page)).lessons).toBeUndefined();
  await fill([0]);
  await btn.click();
  await expect(res).toHaveText("Жаңа сұрақтың жауабы дұрыс. Сабақ аяқталды ✓");
  await expect(page.locator(".mk-later a")).toHaveAttribute("href", "review.html");
  await expect(page.locator("[data-mk-state]")).toHaveClass(/is-done/);
  s = await store(page);
  expect(s.lessons.c01.quiz).toBe(true);
  expect(Object.keys(s.fmt.m)).toHaveLength(3);
  const sum = () => page.evaluate(() => Object.values(JSON.parse(localStorage.getItem("cs50kz:days"))));
  expect(await sum()).toEqual([1]);
  // сабақты қайта тапсыру - жаңа әрекет емес
  await page.reload();
  await fill([0, 1, 2, 3]);
  await btn.click();
  await expect(res).toHaveText("4 / 4 дұрыс. Сабақ аяқталды ✓");
  expect(await sum()).toEqual([1]);
  expect(errors).toEqual([]);
});

test("тест: бетті жаңартқанда жауабы ашылған сұрақ қайта берілмейді, орнында бірден жаңасы тұрады; бүлінген жазба тестті тоқтатпайды", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("academy/career/c01.html");
  const live = page.locator(".mk-q:not([disabled])"), btn = page.getByRole("button", { name: "Тексеру", exact: true });
  const fill = async (bad) => { for (let i = 0, n = await live.count(); i < n; i++) { const a = await live.nth(i).getAttribute("data-a"); await live.nth(i).locator(bad.includes(i) ? `input:not([value="${a}"])` : `input[value="${a}"]`).first().check(); } };
  const seen = await page.locator(".mk-q legend").nth(1).textContent();
  await fill([1]);
  await btn.click();
  await expect(page.locator(".mk-again")).toContainText("3 / 4 дұрыс.");
  await fill([0]);   // жаңасы да қате: оның да жауабы ашылды
  const second = await page.locator(".mk-q.is-new legend").first().textContent();
  await btn.click();
  await expect(page.locator(".mk-q.is-new")).toHaveCount(2);
  await page.reload();
  await expect(page.locator(".mk-again")).toHaveText("Өткен жолы қате кеткен сұрақтың орнына жаңа сұрақ берілді.");
  await expect(live).toHaveCount(4);
  await expect(page.locator(".mk-q:visible")).toHaveCount(4);
  await expect(live.nth(1)).toHaveClass(/is-new/);
  expect([seen, second]).not.toContain(await live.nth(1).locator("legend").textContent());
  await fill([]);
  await btn.click();
  await expect(page.locator("[data-mk-qres]")).toHaveText("4 / 4 дұрыс. Сабақ аяқталды ✓");
  // тест тапсырылған соң сол төрт сұрақ бұрынғы орнында
  await page.reload();
  await expect(page.locator(".mk-q.is-new")).toHaveCount(0);
  for (const v of ['{"lessons":null,"fmt":7}', '{"lessons":{"c01":{"ck":{"a":1}}},"fmt":{"m":[1]}}']) {
    await page.evaluate((x) => localStorage.setItem("ao17:career", x), v);
    await page.reload();
    await fill([]);
    await btn.click();
    await expect(page.locator("[data-mk-state]")).toHaveText("Сабақтың тесті тапсырылды ✓ · Тізім: 0 / 3");
  }
  expect(errors).toEqual([]);
});

test("тест телефонда: себебі, қате сұрақ пен «Шаңырақ көтерілді» хабары жабысқақ жолақтардың арасында көрініп тұрады", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("academy/robotics/r01.html");
  const live = page.locator(".mk-q:not([disabled])"), btn = page.getByRole("button", { name: "Тексеру", exact: true });
  const fill = async (bad) => { for (let i = 0, n = await live.count(); i < n; i++) { const a = await live.nth(i).getAttribute("data-a"); await live.nth(i).locator(bad.includes(i) ? `input:not([value="${a}"])` : `input[value="${a}"]`).first().check(); } };
  // жолақтың астынан төменгі мәзірге дейінгі аралықта түгел көріне ме
  const seen = (sel) => expect.poll(() => page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return r.height > 0 && r.top >= document.querySelector(".lbar").getBoundingClientRect().bottom && r.bottom <= document.querySelector(".bnav").getBoundingClientRect().top; }, sel)).toBe(true);
  await live.nth(0).locator("input").first().check();
  await btn.click();
  await expect(page.locator(".mk-again")).toHaveText("Жауапсыз сұрақ: 3. Бәріне жауап берсең, бірге тексереміз.");
  await seen(".mk-again");
  await live.nth(1).locator("input").first().check();                       // хабар ескірмейді: жауап берген сайын саны азаяды
  await expect(page.locator(".mk-again")).toContainText("Жауапсыз сұрақ: 2.");
  await fill([2]);
  await expect(page.locator("[data-mk-qres]")).toHaveText("Бәріне жауап бердің. Енді «Тексеру» батырмасын бас.");
  await btn.click();
  await expect(page.locator(".mk-again")).toContainText("3 / 4 дұрыс.");
  await seen(".mk-again");
  expect(await page.locator(".mk-again").evaluate((e) => e.nextElementSibling.classList.contains("is-bad"))).toBe(true);
  await fill([]);
  await btn.click();
  const won = page.locator(".mk-qa.is-won");
  await expect(won.locator("b")).toHaveText("Шаңырақ көтерілді!");
  await expect(won.locator("b")).toBeFocused();
  await expect(won.locator("svg .wg-top")).toHaveCount(1);
  await expect(btn).toHaveCount(0);
  await seen(".mk-qa.is-won");
});

test("тест: wg-data жоқ бетте сол төрт сұрақ бұрынғыдай қайта шешіледі", async ({ page }) => {
  await page.route("**/academy/career/c01.html", async (r) => { const x = await r.fetch(); await r.fulfill({ response: x, body: (await x.text()).replace('id="wg-data"', 'id="wg-none"') }); });
  await page.goto("academy/career/c01.html");
  const qs = page.locator(".mk-q"), ans = await qs.evaluateAll((fs) => fs.map((f) => f.getAttribute("data-a")));
  await qs.nth(0).locator(`input:not([value="${ans[0]}"])`).first().check();
  await page.getByRole("button", { name: "Тексеру", exact: true }).click();
  await expect(page.locator("[data-mk-qres]")).toHaveText("0 / 4 дұрыс. Жауапсыз сұрақ: 3.");
  await expect(qs.nth(0).locator(".mk-why")).toBeVisible();
  for (let i = 0; i < 4; i++) await qs.nth(i).locator(`input[value="${ans[i]}"]`).check();
  await page.getByRole("button", { name: "Тексеру", exact: true }).click();
  await expect(page.locator("[data-mk-qres]")).toHaveText("4 / 4 дұрыс. Сабақ аяқталды ✓");
  await expect(qs).toHaveCount(4);
});

test("құралдар: дағды бағасы, 12 апталық жоспар, жоба идеясы, README тексерушісі, кейс-стади", async ({ page }) => {
  const errors = collectErrors(page);
  // 1. дағдылар: үш академия, пайызы кемиді, сілтемесі академия бетіне
  await page.goto("academy/career/c01.html");
  const app = page.locator(".mk-app");
  for (const k of ["code", "algo", "math", "data", "sys", "visual", "en", "team"]) await app.locator(`input[name=${k}]`).fill(["data", "math"].includes(k) ? "5" : "1");
  const bars = app.locator(".mk-bars li");
  await expect(bars).toHaveCount(3);
  const pct = await bars.locator("b").allInnerTexts();
  expect(pct.map((x) => parseInt(x, 10))).toEqual([...pct.map((x) => parseInt(x, 10))].sort((a, b) => b - a));
  await expect(bars.first().locator("a")).toHaveAttribute("href", /academy\/(data|ai)\/index\.html$/);
  await expect(app.locator("[data-n]")).toContainText("English Academy");   // ағылшын 1: кеңес
  expect((await store(page)).skills.data).toBe(5);
  // 2. жоспар: аптасына 2 сағат - 24 апта, екі аптадан; әр апта мансап сабағымен
  await page.goto("academy/career/c02.html");
  await page.locator("select[name=ac]").selectOption("data");
  await page.locator("input[name=h]").fill("2");
  await expect(page.locator(".mk-plan-h")).toContainText("24 апта");
  await expect(page.locator(".mk-plan tbody tr")).toHaveCount(12);
  await expect(page.locator(".mk-plan tbody tr").first().locator("th")).toHaveText("1-2");
  await expect(page.locator(".mk-plan tbody tr").first().locator("a")).toHaveAttribute("href", "c01.html");
  await expect(page.locator(".mk-plan tbody tr").last()).toContainText("Жоба");
  await page.locator("input[name=h]").fill("6");
  await expect(page.locator(".mk-plan-h")).toContainText("12 апта");
  await expect(page.locator(".mk-plan tbody tr").nth(3).locator("th")).toHaveText("4");
  // 3. идея: алты белгі және бір сөйлемдік сипаттама
  await page.goto("academy/career/c03.html");
  await page.locator("input[name=name]").fill("Кезекшілік боты");
  await page.locator("input[name=user]").fill("сыныбым");
  await page.locator("input[name=problem]").fill("кім қай күні кезекші екенін еске салады");
  await expect(page.locator(".mk-tips li")).toHaveCount(6);
  for (const k of ["user", "problem", "demo", "core", "mvp", "own"]) await page.locator(`.mk-cks input[name=ck_${k}]`).check();
  await expect(page.locator("[data-s]")).toContainText("6 / 6");
  await expect(page.locator("[data-p]")).toHaveText("«Кезекшілік боты» - сыныбым үшін: кім қай күні кезекші екенін еске салады.");
  await expect(page.locator(".mk-tips li")).toHaveCount(0);
  // 4. README: әлсіз мысал - аз ұпай, толық README - 9 / 9 және пакеттің тармағы
  await page.goto("academy/career/c04.html");
  await page.getByRole("button", { name: "Әлсіз мысалды қою" }).click();
  await expect(page.locator("[data-s] b")).toHaveText(/^[0-3] \/ 9$/);
  await page.locator("textarea[name=t]").fill([
    "# Village Weather", "", "Shows farmers in my village which days are good for watering, based on a 7-day forecast.", "",
    "![Screenshot](docs/screen.png)", "", "Demo: https://example.github.io/village-weather", "", "## Features", "- 7-day forecast", "- Watering days", "- Works offline", "",
    "## Run", "```bash", "pip install -r requirements.txt", "python app.py", "```", "", "## Built with", "Python, Flask, SQLite", "", "## License", "MIT", "", "## Author", "Aigerim, github.com/aigerim",
  ].join("\n"));
  await expect(page.locator("[data-s] b")).toHaveText("9 / 9");
  await expect(page.locator(".mk-res .is-no")).toHaveCount(0);
  expect((await store(page)).readme.best).toBe(9);
  // 5. кейс-стади: Markdown, нәтижеде сан болмаса - ескерту
  await page.goto("academy/career/c05.html");
  await page.locator("input[name=title]").fill("Кезекшілік боты");
  await page.locator("textarea[name=problem]").fill("Сыныпта кезекшілікті ешкім есте сақтамайды");
  await page.locator("textarea[name=result]").fill("Кезекшілікті ұмыту әлдеқайда азайды");
  await expect(page.locator("[data-s]")).toContainText("Нәтижеде сан жоқ");
  await page.locator("textarea[name=result]").fill("Екі аптада ұмыту 9 реттен 1 ретке түсті");
  await expect(page.locator("[data-s]")).not.toContainText("Нәтижеде сан жоқ");
  await expect(page.locator(".mk-pre")).toContainText("## Кезекшілік боты");
  await expect(page.locator(".mk-pre")).toContainText("**Нәтиже.** Екі аптада ұмыту 9 реттен 1 ретке түсті");
  expect(errors).toEqual([]);
});

test("құралдар: түйіндеме, тармақ тексерушісі, хат пен өтінімдер кестесі", async ({ page }) => {
  const errors = collectErrors(page);
  // 6. түйіндеме: алдын ала көрініс, ағылшынша тақырыптар, ескертулер
  await page.goto("academy/career/c06.html");
  const cv = page.locator(".mk-cv-sheet");
  await expect(page.locator("[data-w]")).toContainText("Аты-жөні мен email - міндетті.");
  await page.locator("input[name=name]").fill("Айгерім Сейтқали");
  await page.locator("input[name=email]").fill("aigerim@example.com");
  await page.locator("input[name=sl]").fill("Python, JavaScript");
  await page.locator("input[name=p1n]").fill("Village Weather");
  await page.locator("input[name=p1l]").fill("github.com/aigerim/weather");
  await page.locator("textarea[name=p1b]").fill("Built a Flask app that marks watering days from a 7-day forecast");
  await page.locator("input[name=p2n]").fill("Duty Bot");
  await page.locator("textarea[name=p2b]").fill("Automated duty reminders for 28 students");
  await expect(cv.locator("h3")).toHaveText("Айгерім Сейтқали");
  await expect(cv.locator("h4")).toHaveText(["Дағдылар", "Жобалар"]);
  await expect(page.locator("[data-w]")).toContainText("Әр жобаның жанында сілтеме болсын.");
  await page.locator("select[name=hl]").selectOption("en");
  await expect(cv.locator("h4")).toHaveText(["Skills", "Projects"]);
  await expect(cv).toContainText("Programming: Python, JavaScript");
  expect((await store(page)).cv.ok).toBe(true);
  await page.reload();
  await expect(page.locator("input[name=name]")).toHaveValue("Айгерім Сейтқали");
  // 7. тармақтар: етістік (қазақша 1-жақ және ағылшынша), сан, ұзындық
  const chk = await page.evaluate(() => [
    "Сайттың бэкендіне жауапты болдым",
    "Flask-та тапсырыс API-ін жазып, жауап уақытын 900 мс-тен 120 мс-ке қысқарттым",
    "Automated the weekly report with Python, cutting it from 2 hours to 5 minutes",
    "Responsible for the website backend and many other things",
  ].map((l) => AO17Career.checkBullet(l).ok));
  expect(chk).toEqual([false, true, true, false]);
  await page.goto("academy/career/c07.html");
  await page.locator("textarea[name=t]").fill("Сайттың бэкендіне жауапты болдым\nFlask-та тапсырыс API-ін жазып, жауап уақытын 900 мс-тен 120 мс-ке қысқарттым");
  await expect(page.locator("[data-s]")).toHaveText("1 / 2 тармақ күшті.");
  await expect(page.locator(".mk-app .mk-res li").first()).toContainText("Әлсіз етістік");
  // 8. хат: сөз саны; өтінімдер: қосу, кезеңді ауыстыру, өшіру, қайта ашқанда сақталған
  await page.goto("academy/career/c08.html");
  await page.locator("input[name=co]").fill("Дала Логистика");
  await page.locator("input[name=ro]").fill("Junior Data Analyst");
  await expect(page.locator(".mk-pre")).toContainText("Дала Логистика компаниясындағы Junior Data Analyst лауазымына");
  await page.locator("select[name=lg]").selectOption("en");
  await expect(page.locator(".mk-pre")).toContainText("I'm applying for the Junior Data Analyst position at Дала Логистика.");
  const form = page.locator("[data-add]");
  for (const c of ["Alfa", "Beta", "Gamma", "Delta", "Epsilon", "Zeta"]) {
    await form.locator("input[name=c]").fill(c);
    await form.getByRole("button", { name: "Қосу" }).click();
  }
  await expect(page.locator("[data-apps] tr")).toHaveCount(6);
  await page.locator("[data-apps] tr").first().locator("select").selectOption("Сұхбатқа шақырды");
  await expect(page.locator("[data-sum]")).toHaveText("Барлығы 6: жіберілді - 5, сұхбатқа шақырды - 1.");
  await page.getByRole("button", { name: "Zeta: өшіру" }).click();
  await page.reload();
  await expect(page.locator("[data-apps] tr")).toHaveCount(5);
  await expect(page.locator("[data-sum]")).toHaveText("Барлығы 5: жіберілді - 5.");
  expect(errors).toEqual([]);
});

test("құралдар: STAR, сұхбат тренажері, баға есептеуіші, командалық ағылшын", async ({ page }) => {
  const errors = collectErrors(page);
  // 9. STAR: ескертулер және сақтау
  await page.goto("academy/career/c09.html");
  await page.locator("textarea[name=s]").fill("Мектепте біз сыныппен бірге үлкен жоба жасадық, ол үшін бір ай уақыт болды, бәрі бір кестемен жұмыс істеді");
  await page.locator("textarea[name=a]").fill("Біз жасадық, біз тексердік, біз жібердік");
  await page.locator("textarea[name=r]").fill("Жоба жақсы өтті");
  const tips = page.locator("[data-t]");
  await expect(tips).toContainText("Әрекет бөлігі қысқа");
  await expect(tips).toContainText("Нәтижеде сан жоқ");
  await expect(tips).toContainText("Әрекетте «біз» көп");
  await page.getByRole("button", { name: "Жауапты сақтау" }).click();
  await expect(page.locator("[data-l] li")).toHaveCount(1);
  expect((await store(page)).star.length).toBe(1);
  // 10. сұхбат: сұрақ, уақыт, жақсы жауаптың тармақтары, баға, статистика
  await page.goto("academy/career/c10.html");
  await page.locator("select[name=c]").selectOption("Python");
  await page.getByRole("button", { name: "Сұрақ алу" }).click();
  await expect(page.locator("[data-cat]")).toHaveText("Python");
  await expect(page.locator("[data-q]")).not.toBeEmpty();
  await page.getByRole("button", { name: "Жауап бердім" }).click();
  await expect(page.locator("[data-pts] li").first()).toBeVisible();
  await page.locator("[data-eval]").getByRole("button", { name: "Сақтау" }).click();
  await expect(page.locator("[data-m]")).toHaveText("Үш өлшемнің бәрін бағала.");
  for (let i = 0; i < 3; i++) await page.locator(`.mk-rate input[name=r${i}][value="4"]`).check();
  await page.locator("[data-eval]").getByRole("button", { name: "Сақтау" }).click();
  await expect(page.locator(".mk-score[data-st]")).toHaveText("1 жаттығу, орташа баға 12,0 / 12.");
  // 11. баға: ашылғанда сабақтың мысалы тұр: (400 000 + 40 000) / (20 × 52 / 12) ≈ 5 077 ₸; 20 сағат + 25% = 25 сағ ≈ 126 923 ₸
  await page.goto("academy/career/c11.html");
  await expect(page.locator("input[name=inc]")).toHaveValue("400 000");
  await expect(page.locator(".mk-big[data-h]")).toHaveText(/^5\s077\s₸ \/ сағат$/);
  await expect(page.locator("[data-p]")).toHaveText(/^25\sсағ \(20 \+ 25% қор\) · 126\s923\s₸$/);
  await expect(page.locator(".mk-pre")).toContainText(/50% алдын ала \(63\s462\s₸\)/);
  await page.locator("input[name=inc]").fill("400.000");                     // мыңдықты нүктемен жазса да сол сан
  await expect(page.locator(".mk-big[data-h]")).toHaveText(/^5\s077\s₸ \/ сағат$/);
  await page.locator("input[name=hw]").fill("200");                          // шектен тыс сан үнсіз ауыспайды
  await expect(page.locator("[data-t]")).toContainText("Ақылы сағат: 1-80 аралығында болсын. Әзірге есепте 80 сағ.");
  await page.locator("input[name=hw]").fill("20");
  while (await page.locator(".mk-task").count()) await page.locator(".mk-task button").first().click();
  await page.reload();
  await expect(page.locator(".mk-task")).toHaveCount(0);                      // өшірілген тапсырма қайта шықпайды
  await page.locator("input[name=tax]").fill("10");
  await expect(page.locator(".mk-big[data-h]")).toHaveText(/^5\s641\s₸ \/ сағат$/);
  // 12. командалық ағылшын: үлгі және шартты бөлік
  expect(await page.evaluate(() => [AO17Career.fill("A {x?is {x}.|none.}", { x: "ok" }), AO17Career.fill("A {x?is {x}.|none.}", {})])).toEqual(["A is ok.", "A none."]);
  await page.goto("academy/career/c12.html");
  await expect(page.locator(".mk-pre")).toHaveText("Yesterday I finished the login form. Today I'm going to add tests for the login form. No blockers.");
  await page.locator("input[name=b]").fill("waiting for the API key");
  await expect(page.locator(".mk-pre")).toHaveText("Yesterday I finished the login form. Today I'm going to add tests for the login form. Blocker: waiting for the API key.");
  expect(await page.locator("select[name=k] option").count()).toBe(5);
  await page.locator("input[name=y]").fill("fixed the header.");              // нүктесі қосарланбайды
  await expect(page.locator(".mk-pre")).toHaveText("Yesterday I fixed the header. Today I'm going to add tests for the login form. Blocker: waiting for the API key.");
  await page.reload();
  await expect(page.locator("input[name=b]")).toHaveValue("waiting for the API key");
  expect(errors).toEqual([]);
});

test("мысал батырмасы оқушының мәтінін өшірмейді, тиіспеген мысал пакетке кірмейді", async ({ page }) => {
  await page.goto("academy/career/c05.html");
  const p = page.locator("textarea[name=problem]"), ex = page.locator("[data-ex]");
  await p.fill("Әжем дәрі ішу уақытын ұмытып қалады");
  await ex.click();
  await expect(p).toHaveValue(/^Сыныпта кім қай күні кезекші/);
  await expect(page.locator("[data-s] b")).toHaveText("6 / 6");
  expect((await store(page)).case.filled).toBe(1);
  await ex.click();
  await expect(p).toHaveValue("Әжем дәрі ішу уақытын ұмытып қалады");
  await page.goto("academy/career/c06.html");
  await page.locator("[data-ex]").click();
  await expect(page.locator(".mk-cv-sheet h3")).toHaveText("Айгерім Сейтқали");
  expect((await store(page)).cv.ok).toBe(false);
  // тексеруші: «Python 3», «қатысты», «сайтым» шатастырмайды; STAR: «сағаттық» - «біз» емес
  await page.goto("academy/career/c07.html");
  expect(await page.evaluate(() => ["Жобаға қатысты деректі жинап, 20 автотест жаздым", "Оқушыларға көмектесетін бот жасап, 30 сұраққа жауап жаздым", "Python 3 тілінде мектепке арналған үлкен сайт жасадым", "Менің сайтым 20 беттен тұрады және өте әдемі көрінеді",
    "Responsible for 20 reports and many other things in class", "• Cleaned 12 000 records of the school attendance log"].map((l) => AO17Career.checkBullet(l).ok))).toEqual([true, true, false, false, false, true]);
  await page.goto("academy/career/c09.html");
  await page.locator("textarea[name=a]").fill("Екі сағаттық жұмысты бір сағаттық скриптке ауыстырдым");
  await expect(page.locator("[data-w]")).toContainText("«біз» түріндегі сөз: 0");
  await page.reload();
  await expect(page.locator("textarea[name=a]")).toHaveValue(/^Екі сағаттық/);   // сақталмаған жауап та жоғалмайды
});

test("құралдар: бүлінген жазбада да ашылады; түйіндеме бос бетсіз басылады; өшірілген өтінім қайтарылады; сәл өзгерген мысал сынаққа есептелмейді", async ({ page }) => {
  test.setTimeout(120_000);
  const errors = collectErrors(page);
  const bad = ["x", [null, 1, "a", {}], { q: {}, tasks: [1, null], v: [1], text: {}, h: {}, user: {} }];
  for (const id of IDS) for (const v of bad) {
    await page.goto(`academy/career/${id}.html`);
    await page.evaluate((x) => localStorage.setItem("ao17:career", JSON.stringify(Object.fromEntries(["skills", "plan", "idea", "readme", "case", "cv", "bullet", "letter", "apps", "star", "star_now", "iv", "rate", "phrases", "tries"].map((k) => [k, x])))), v);
    await page.reload();
    await expect(page.locator(".mk-app .mk-nojs"), `${id} ${JSON.stringify(v)}`).toHaveCount(0);
    expect(await page.locator(".mk-app").innerText(), id).not.toMatch(/NaN|undefined|\[object/);
  }
  const ok = page.locator(".mk-try li.is-ok");
  // 6. басу: көшірмесі ғана, беттің басқа бөлігі орын алмайды. Беттің қанша бөлігін алатыны өлшенеді
  await page.evaluate(() => localStorage.removeItem("ao17:career"));
  await page.goto("academy/career/c06.html");
  await page.locator("[data-ex]").click();
  await expect(page.locator("[data-z]")).toHaveText(/^Мәтіні: 5\d\d таңба\. Басып шығарғанда бір А4 беттің шамамен [45]\d%-ын алады\.$/);
  await page.evaluate(() => { window.print = () => {}; const st = window.setTimeout; window.setTimeout = (f, t, ...a) => t >= 1000 ? 0 : st(f, t, ...a); });
  await page.locator(".mk-app [data-print]").click();
  const pdf = (await page.pdf({ preferCSSPageSize: true })).toString("latin1");
  expect(pdf.match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
  await page.reload();
  await page.locator("textarea[name=p1b]").fill("Built a Flask page for bus routes, 4 stops\n".repeat(60));
  await page.locator("input[name=p1n]").fill("Bus");
  await expect(page.locator("[data-w]")).toContainText("Мәтін бір беттен асып тұр");
  // 8. өтінім қателесіп өшірілсе, орнына қайтады; мысалға бір сөз қосу өз жобаң емес
  await page.goto("academy/career/c08.html");
  for (const c of ["Alfa", "Beta"]) { await page.locator("[data-add] input[name=c]").fill(c); await page.locator("[data-add] button").click(); }
  await page.getByRole("button", { name: "Beta: өшіру" }).click();
  await page.locator("[data-apps] [data-undo]").click();
  expect((await store(page)).apps.map((a) => a.c)).toEqual(["Beta", "Alfa"]);
  await page.locator("[data-ex]").click();
  await page.locator("textarea[name=proj]").press("End");
  await page.locator("textarea[name=proj]").pressSequentially(" ғой");
  await expect(ok).toHaveCount(0);
  await page.goto("academy/career/c05.html");
  await page.locator("[data-ex]").click();
  for (const k of ["solution", "result"]) await page.locator(`textarea[name=${k}]`).pressSequentially(" ғой");
  await expect(ok).toHaveCount(0);
  // 9. бір сөйлемді қайталап ұзарту жарамайды; 11. «5-6» үнсіз 5 болып оқылмайды; 12. «in two days» - дәл мерзім
  await page.goto("academy/career/c09.html");
  await page.locator("[data-ex]").click();
  const act = await page.locator("textarea[name=a]").inputValue();
  await page.locator("textarea[name=a]").fill(`${act} ${act}`);
  await expect(page.locator("[data-t]")).toContainText("Бір сөйлем екі рет тұр");
  await expect(ok).toHaveCount(1);
  await page.goto("academy/career/c11.html");
  await page.locator("input[name=hw]").fill("5-6");
  await expect(page.locator("[data-t]")).toContainText("Ақылы сағат: тек санмен жаз. Әзірге есепте 20 сағ.");
  await page.goto("academy/career/c12.html");
  await page.locator("select[name=k]").selectOption("estimate");
  await page.locator("input[name=time]").fill("in two days");
  await expect(page.locator("[data-t] li")).toHaveCount(0);
  await page.locator("input[name=time]").fill("soon");
  await expect(page.locator("[data-t] li")).toHaveText(["Мерзімді дәл ата: by Thursday, in two days."]);
  expect(errors).toEqual([]);
});

test("«Өтінімге дайын пакет»: алты тармақ құралдардың дерегінен белгіленеді", async ({ page }) => {
  await page.goto("academy/career/index.html");
  await page.evaluate(() => localStorage.setItem("ao17:career", JSON.stringify({
    cv: { ok: true }, readme: { best: 7 }, case: { filled: 6 }, star: [{}, {}], iv: [1, 2, 3, 4, 5].map(() => ({ q: "q", sc: 8 })), apps: [1, 2, 3, 4, 5].map((i) => ({ c: "c" + i })),
  })));
  await page.reload();
  await expect(page.locator(".mk-pack-l li.is-done")).toHaveCount(5);
  await expect(page.locator('[data-pack="star"]')).not.toHaveClass(/is-done/);
  await expect(page.locator("[data-mk-pack]")).toHaveText("5 / 6 дайын");
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem("ao17:career")); s.star.push({}); localStorage.setItem("ao17:career", JSON.stringify(s)); });
  await page.reload();
  await expect(page.locator("[data-mk-pack]")).toHaveText("6 / 6 дайын: өтінім беруге болады ✓");
  // бұзылған дерек: бет құламайды
  await page.evaluate(() => localStorage.setItem("ao17:career", "[1,2"));
  await page.reload();
  await expect(page.locator("[data-mk-pack]")).toHaveText("0 / 6 дайын");
});

test("басты бет, мәзір, футер және бағдарламалар беті Мансап академиясына апарады", async ({ page }) => {
  // академия карталары каталогта: «Платформа туралы» оларды қайталамайды
  await page.goto("academies.html");
  const card = page.locator('#acat-prof a.acat-card[data-id="career"]');
  await expect(card).toHaveAttribute("href", "academy/career/index.html");
  await expect(card.locator(".acat-name")).toHaveText("Мансап");
  await expect(card.locator(".acat-facts")).toHaveText(/^12\s+сабақ\s*12\s+құрал/);
  // академияның тура сілтемесі енді футерде емес, басты беттің академиялар тізімінде
  expect(await (await page.request.get("index.html")).text()).toMatch(/<a class="hw-ac" href="academy\/career\/index\.html"[^\n]*<span class="hw-an">Мансап<\/span>/);
  await page.click(".course-pill");
  await expect(page.locator(".course-menu .cm-dir", { hasText: "Кәсіп" })).toHaveCount(1);
  await expect(page.locator('.course-menu .cm-prof .cm-ac[href$="academy/career/index.html"]')).toHaveCount(1);
  await page.goto("programs.html");
  const sec = page.locator(".sch-grid section", { has: page.locator("h3", { hasText: "Мансап академиясы" }) });
  await expect(sec.locator('a[href="academy/career/index.html"]')).toHaveCount(1);
  await expect(page.locator('select[name="program"] option', { hasText: "Мансап академиясы" })).toHaveCount(1);
});

test("360px: академия беті мен сабақтар көлденең жылжымайды; axe таза", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, reducedMotion: "reduce" });
  await blockFonts(ctx);
  const page = await ctx.newPage();
  for (const id of ["index", ...IDS]) {
    await page.goto(`academy/career/${id}.html`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), id).toBe(true);
  }
  for (const id of ["index", "c06", "c10"]) {
    await page.goto(`academy/career/${id}.html`);
    if (id === "c10") { await page.getByRole("button", { name: "Сұрақ алу" }).click(); await page.getByRole("button", { name: "Жауап бердім" }).click(); }
    await page.addScriptTag({ content: AXE });
    const v = await page.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
      .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
    expect(v, id).toEqual([]);
  }
  await ctx.close();
});

test("құрылғының жады толса, оқушы нәтижесі сақталмағанын біледі: ескерту бір рет шығады", async ({ page }) => {
  await blockFonts(page.context());
  await page.addInitScript(() => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) { if (k === "ao17:career") throw new DOMException("толы", "QuotaExceededError"); return set.call(this, k, v); };
  });
  await page.goto("academy/career/c01.html");
  await expect(page.locator(".toast")).toHaveCount(0);                     // бет ашылғанда ескерту жоқ
  await page.locator("[data-ck]").first().check();
  await expect(page.locator(".toast")).toContainText("Нәтиже сақталмады");
  await page.locator("[data-ck]").nth(1).check();
  await expect(page.locator(".toast")).toHaveCount(1);
});
