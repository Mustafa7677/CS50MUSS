// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// AO17 Әлемдік нарық академиясы (tools/academy/global_.py, assets/js/global.js; қозғалтқыш - skillacad.py мен career.js): академия беті және 12 сабақ.
// Тексереміз: беттер мен сілтемелер, JSON-LD Course; прогресс «ao17:global» кілтінде; 12 құрал нақты нәтиже береді (уақыт белдеуі жазғы уақытпен,
// Intl пішімдері, ағылшынша хат, түйіндеме, ұсыныс, мөлшерлеме, шарт); «Әлемдік нарыққа дайын пакет»; басты бет, мәзір, футер,
// бағдарламалар беті (ағылшынша бөлім де); 360px және axe.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { blockFonts, collectErrors } = require("../support/helpers");

const ROOT = path.resolve(__dirname, "../..");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const IDS = Array.from({ length: 12 }, (_, i) => `g${String(i + 1).padStart(2, "0")}`);
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const store = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("ao17:global") || "{}"));
const fill = async (a, o) => { for (const [k, v] of Object.entries(o)) await a.locator(`[name="${k}"]`).fill(v); };

test("академия беті мен 12 сабақ: сілтемелер бар файлға апарады, әр сабақта 4 сұрақ пен бір құрал, JSON-LD Course", () => {
  let quiz = 0;
  const tools = [];
  for (const f of ["index", ...IDS].map((x) => `academy/global/${x}.html`)) {
    const html = read(f), main = html.slice(html.indexOf("<article"), html.indexOf("</article>"));
    expect(html, f).not.toMatch(/INSIDE TECH|Ұстаз/);
    expect(main, f).toContain('data-mk-key="ao17:global"');
    for (const [, h] of main.matchAll(/href="([^"]+)"/g)) {
      if (/^(https?:|mailto:)/.test(h)) continue;
      if (h.startsWith("#")) { expect(main.includes(`id="${h.slice(1)}"`), `${f} ${h}`).toBe(true); continue; }
      expect(fs.existsSync(path.join(ROOT, "academy/global", h.split("#")[0].split("?")[0])), `${f} ${h}`).toBe(true);
    }
    expect(html.indexOf("assets/js/global.js"), f).toBeGreaterThan(0);
    expect(html.indexOf("assets/js/global.js"), f).toBeLessThan(html.indexOf("assets/js/career.js"));
    if (f.endsWith("index.html")) continue;
    const qs = [...main.matchAll(/<fieldset class="mk-q" data-a="(\d)">/g)];
    expect(qs.length, f).toBe(4);
    quiz += qs.length;
    tools.push(main.match(/data-tool="([a-z0-9]+)"/)[1]);
    expect(main.match(/data-ck="/g).length, f).toBe(3);
  }
  expect(tools).toEqual(["route", "tz", "email", "resume", "headline", "culture", "proposal", "usd", "contract", "i18n", "sop", "iv"]);
  const idx = read("academy/global/index.html");
  expect([...idx.matchAll(/data-mk-lid="(g\d\d)"/g)].map((m) => m[1])).toEqual(IDS);
  expect(idx).toContain(`<li><b>${IDS.length}</b><span>сабақ</span></li><li><b>${quiz}</b><span>тест сұрағы</span></li><li><b>${tools.length}</b><span>интерактив құрал</span></li>`);
  expect(idx.match(/data-pack="/g).length).toBe(6);
  const ld = [...idx.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])).find((x) => x["@type"] === "Course");
  expect(ld.name).toBe("AO17 Әлемдік нарық академиясы");
  expect(ld.alternateName).toBe("Global Academy");
});

test("құралдар 1-4: жол таңдау, уақыт белдеуі (жазғы уақытпен), ағылшынша хат, түйіндеме", async ({ page }) => {
  const errors = collectErrors(page);
  // 1. жол: алты жауаптың бәрі бірінші нұсқа - қашықтан жұмыс, бастау сабақтары
  await page.goto("academy/global/g01.html");
  let a = page.locator(".mk-app");
  for (let i = 0; i < 5; i++) await a.locator(`input[name="rq${i}"][value="0"]`).check();
  await expect(a.locator("[data-s]")).toHaveText("5 / 6 сұраққа жауап берілді.");
  await a.locator('input[name="rq5"][value="1"]').check();
  await expect(a.locator("[data-s]")).toHaveText("Саған ең жақын жол: Халықаралық компанияда қашықтан жұмыс");
  await expect(a.locator("[data-next] a").first()).toHaveAttribute("href", "g04.html");
  expect((await store(page)).route.path).toBe("remote");
  await page.reload();
  await expect(page.locator('.mk-app input[name="rq5"][value="1"]')).toBeChecked();

  // 2. уақыт белдеуі: қыста Берлин UTC+1 (4 сағ артта), жазда UTC+2; Нью-Йоркпен ортақ уақыт жоқ
  await page.goto("academy/global/g02.html");
  a = page.locator(".mk-app");
  await a.locator("[name=d]").fill("2026-01-15");
  await expect(a.getByLabel("Берлин")).toBeChecked();   // алғашқы күй - сабақтың мысалы
  await a.getByLabel("Берлин").uncheck();
  await expect(a.locator("[data-m]")).toHaveText("Команданың кемінде бір қаласын таңда.");
  await a.getByLabel("Берлин").check();
  await expect(a.locator("[data-m]")).toHaveText("Ортақ терезе: 13:00-18:00 сенің уақытыңмен, 5 сағ");
  await expect(a.locator(".mk-tz-r").nth(1)).toContainText("UTC+1 · сенен 4 сағ артта");
  await expect(a.locator("[data-t]")).toContainText("08:00 UTC (Қазақстан 13:00, Берлин 09:00)");
  await a.locator("[name=d]").fill("2026-07-15");
  await expect(a.locator("[data-m]")).toHaveText("Ортақ терезе: 12:00-18:00 сенің уақытыңмен, 6 сағ");
  await a.getByLabel("Нью-Йорк").check();
  await expect(a.locator("[data-m]")).toHaveText("Ортақ жұмыс уақыты жоқ");
  await a.getByLabel("Берлин").uncheck(); await a.getByLabel("Нью-Йорк").uncheck(); await a.getByLabel("Токио").check();
  await a.locator("[name=d]").fill("2026-01-15");
  await expect(a.locator("[data-m]")).toHaveText("Ортақ терезе: 09:00-14:00 сенің уақытыңмен, 5 сағ");
  expect((await store(page)).tz.zones).toEqual(["Asia/Tokyo"]);
  // әрқайсысымен бөлек терезе бар, үшеуіне ортақ сәт жоқ; өз кестесі түн ортасынан асса да есептеледі
  await a.getByLabel("Лондон").check();
  await expect(a.locator("[data-m]")).toHaveText("Ортақ жұмыс уақыты жоқ");
  await expect(a.locator("[data-t]")).toContainText("Әр қаламен бөлек ортақ уақытың бар");
  await a.getByLabel("Токио").uncheck(); await a.getByLabel("Лондон").uncheck(); await a.getByLabel("Нью-Йорк").check();
  await fill(a, { ms: "18", me: "2" });
  await expect(a.locator("[data-m]")).toHaveText("Ортақ терезе: 19:00-02:00 сенің уақытыңмен, 7 сағ");
  await expect(a.locator("[data-t]")).toContainText("Нью-Йорк 08.03.2026 күні (айырма 9 сағ болады)");   // сағат ауысатын күннің өзі
  await fill(a, { ms: "9.30" });
  await expect(a.locator(".mk-tz-r").first()).toContainText("09:30-02:00");
  await fill(a, { ms: "жиырма" });
  await expect(a.locator("[data-w]")).toContainText("Есепке 09:00 алынды.");

  // 3. хат: өтініш түрі, тақырып жолы, нақты өтініш; кириллица белгіленеді
  await page.goto("academy/global/g03.html");
  a = page.locator(".mk-app");
  await fill(a, { name: "Anna", me: "Aigerim", topic: "access to the sales dataset", detail: "I'm building the weekly sales dashboard for the marketing team.", ask: "share read access to the dataset", date: "Thursday" });
  await expect(a.locator("[data-o]")).toContainText("Subject: Request: access to the sales dataset");
  await expect(a.locator("[data-o]")).toContainText("Could you share read access to the dataset by Thursday?");
  await expect(a.locator("[data-r] .is-ok")).toHaveCount(5);
  await fill(a, { ask: "Could you please share read access to the dataset?", date: "by Thursday" });   // толық жазса да, сөз қайталанбайды
  await expect(a.locator("[data-o]")).toContainText("Could you share read access to the dataset by Thursday?");
  await a.locator("[name=type]").selectOption("decline");
  await expect(a.locator("[data-o]")).toContainText("Unfortunately, I won't be able to share read access to the dataset this time.");
  await a.locator("[name=detail]").fill("Сәлем, мен дашборд жасап жатырмын.");
  await expect(a.locator("[data-r] .is-no")).toContainText("Барлығы ағылшынша");
  await a.locator("[name=topic]").fill("Important question, please read!");   // сабақтың тестіндегі нашар тақырып
  await expect(a.locator("[data-r] .is-no").first()).toContainText("Тақырып жолы нақты");
  // мысал оқушының мәтінін өшірмейді
  await a.getByRole("button", { name: "Мысалды толтыру" }).click();
  await expect(a.locator("[data-o]")).toContainText("the offer to join the dashboard project");
  expect((await store(page)).email.detail).toBe("Сәлем, мен дашборд жасап жатырмын.");
  await fill(a, { detail: "My exams start next week." });
  await a.getByRole("button", { name: "Өз мәтініме қайту" }).click();
  await expect(a.locator("[name=detail]")).toHaveValue("Сәлем, мен дашборд жасап жатырмын.");
  await a.getByRole("button", { name: "Өңделген мысалға қайту" }).click();   // өңделген мысал да жоғалмайды
  await expect(a.locator("[name=detail]")).toHaveValue("My exams start next week.");
  // мысалдың бір бөлігін өзгерткен хат «бас тарту хатын жаз» сынағын орындамайды; нақты өтініш «бұлдыр» саналмайды
  await a.locator("[name=type]").selectOption("request");
  await fill(a, { topic: "the sales dataset", detail: "I'm building a dashboard.", ask: "share this file", date: "in two days" });
  await expect(a.locator("[data-o]")).toContainText("Could you share this file in two days?");
  await expect(page.locator(".mk-try li").first()).toHaveClass(/is-ok/);
  await expect(page.locator(".mk-try li.is-ok")).toHaveCount(1);

  // 4. түйіндеме: үлгі 8 / 8; туған күн қосылса 7 / 8; I бар тармақ белгіленеді
  await page.goto("academy/global/g04.html");
  a = page.locator(".mk-app");
  await expect(a.locator("[data-s] b")).toHaveText("0 / 8");
  await a.getByRole("button", { name: "Үлгіні қою" }).click();
  await expect(a.locator("[data-s] b")).toHaveText("8 / 8");
  const cv = await a.locator("[name=cv]").inputValue();
  await a.locator("[name=cv]").fill(cv.replace("SUMMARY", "Date of birth: 01.01.2005\n\nSUMMARY").replace("- Built a canteen", "- I built a canteen"));
  await expect(a.locator("[data-s] b")).toHaveText("6 / 8");
  await expect(a.locator("[data-r] .is-no")).toHaveCount(2);
  expect((await store(page)).resume.score).toBe(6);
  expect(errors).toEqual([]);
});

test("құралдар 5-8: LinkedIn, мәдениетаралық жағдаяттар, ұсыныс, долларлық мөлшерлеме", async ({ page }) => {
  const errors = collectErrors(page);
  // 5. тақырып нұсқалары және About
  await page.goto("academy/global/g05.html");
  let a = page.locator(".mk-app");
  await fill(a, { role: "Junior Data Analyst", stack: "Python, SQL, Power BI", value: "turn raw data into clear weekly decisions", target: "small businesses", proof: "automated a weekly report that saves my team 3 hours", open: "remote data roles" });
  await expect(a.locator("[data-h] li").first()).toContainText("Junior Data Analyst | Python · SQL · Power BI | Turn raw data into clear weekly decisions");
  await expect(a.locator("[data-h] li").nth(1)).toContainText("Junior Data Analyst helping small businesses turn raw data into clear weekly decisions");
  await expect(a.locator("[data-o]")).toHaveText("I'm a Junior Data Analyst who helps small businesses turn raw data into clear weekly decisions. I work mainly with Python, SQL and Power BI. Recently, I automated a weekly report that saves my team 3 hours. I'm open to remote data roles.");
  expect((await store(page)).headline.ok).toBe(true);
  for (const [role, art] of [["AI Engineer", "an"], ["SQL Developer", "an"], ["UX Designer", "a"], ["University Tutor", "a"]]) { await fill(a, { role }); await expect(a.locator("[data-o]")).toContainText(`I'm ${art} ${role} who`); }

  // 6. жағдаяттар: дұрыс жауаптар беттің өз дерегінен; бір қате - түсіндірме
  await page.goto("academy/global/g06.html");
  a = page.locator(".mk-app");
  const ans = await page.evaluate(() => JSON.parse(document.getElementById("mk-data").textContent).sc.map((x) => x[2]));
  expect(ans.length).toBe(6);
  for (let i = 0; i < 6; i++) await a.locator(`input[name="cq${i}"][value="${i === 0 ? (ans[0] + 1) % 3 : ans[i]}"]`).check();
  await a.getByRole("button", { name: "Тексеру", exact: true }).click();
  await expect(a.locator("[data-s]")).toHaveText("5 / 6 дұрыс.");
  await expect(a.locator(".mk-cq").first()).toHaveClass(/is-bad/);
  await expect(a.locator(".mk-cq").first().locator(".mk-why")).toContainText("Жақсырақ жауап бар.");
  await a.locator(`input[name="cq0"][value="${ans[0]}"]`).check();
  await a.getByRole("button", { name: "Тексеру", exact: true }).click();
  await expect(a.locator("[data-s]")).toHaveText("6 / 6 дұрыс.");
  expect((await store(page)).culture.best).toBe(6);

  // 7. ұсыныс: клиенттің мәселесінен басталады, 6 / 6; «I am» деп басталса - белгіленеді
  await page.goto("academy/global/g07.html");
  a = page.locator(".mk-app");
  await fill(a, { client: "Mark", me: "Aigerim", problem: "You spend every Monday copying sales numbers into one report.", similar: "I recently automated a similar weekly report in Python for a school team.",
    link: "https://github.com/aigerim-data/weekly-report", steps: "Read your CRM export\nWrite a Python script that builds the report\nSchedule it every Monday at 8:00", time: "4 days", question: "Which file format does your CRM export?" });
  await expect(a.locator("[data-s] b")).toHaveText("6 / 6");
  await expect(a.locator("[data-o]")).toContainText("Hi Mark,\n\nYou spend every Monday copying sales numbers into one report.");
  await expect(a.locator("[data-o]")).toContainText("2. Write a Python script that builds the report");
  await a.locator("[name=problem]").fill("I am the best developer for your project.");
  await expect(a.locator("[data-s] b")).toHaveText("4 / 6");

  // 8. мөлшерлеме: 2000 $ таза, 25 сағ/апта, 10% + 3% → 21,15 $; теңге бағамы өзің енгізгенде ғана
  await page.goto("academy/global/g08.html");
  a = page.locator(".mk-app");
  await fill(a, { net: "2000", hours: "25", plat: "10", pay: "3", proj: "40" });
  const k = a.locator("[data-k] p");
  await expect(k.nth(1)).toContainText("$21,15");
  await expect(k.nth(2)).toContainText("$22 / сағ");
  await expect(k.nth(3)).toContainText("$880");
  await expect(k).toHaveCount(4);
  await expect(a.locator("[data-t]")).toContainText("Салық енгізілмеген");
  await a.locator("[name=kzt]").fill("500");
  await expect(k.nth(4)).toContainText(/1\s000\s000\s₸/);
  await a.locator("[name=tax]").fill("10");
  await expect(a.locator("[data-t]")).not.toContainText("Салық енгізілмеген");
  expect((await store(page)).usd.rate).toBe(23.5);
  await expect(a.locator("[data-t]")).toContainText("онда сағатына $23,88 керек");   // салық толық сомадан алынатын режим
  await fill(a, { hours: "-4" });
  await expect(a.locator("[data-w]")).toHaveText("«Төленетін сағат»: 0 - 100 аралығында жаз, есепке 0 алынды.");
  await expect(a.locator(".mk-out")).not.toContainText(/NaN|Infinity/);
  expect(errors).toEqual([]);
});

test("құралдар 9-12: шарт, локализация (Intl), мотивациялық хат, сұхбат; пакет 6 / 6", async ({ page }) => {
  const errors = collectErrors(page);
  // 9. шарт: белгіленбеген тармақтар клиентке ағылшынша сұрақ болады
  await page.goto("academy/global/g09.html");
  let a = page.locator(".mk-app");
  await a.locator("[name=client]").fill("Mark");
  const boxes = a.locator('input[type=checkbox]');
  await expect(boxes).toHaveCount(10);
  for (let i = 0; i < 8; i++) await boxes.nth(i).check();
  await expect(a.locator("[data-s]")).toHaveText("8 / 10 тармақ бар.");
  await expect(a.locator("[data-o]")).toContainText("Hi Mark,");
  await expect(a.locator("[data-o]")).toContainText("1. If either of us ends the project early, how will completed work be paid?");
  await expect(a.locator("[data-o]")).toContainText("2. Which country's law applies");
  await boxes.nth(8).check(); await boxes.nth(9).check();
  await expect(a.locator("[data-s]")).toHaveText("10 / 10 тармақтың бәрі бар ✓");
  await expect(a.locator("[data-o]")).toHaveText("");

  // 10. локализация: браузердің Intl пішімдері және кодтағы жиі қателер
  await page.goto("academy/global/g10.html");
  a = page.locator(".mk-app");
  await a.locator("[name=day]").fill("2026-03-12");
  const row = (l) => a.locator("tbody tr", { hasText: l });
  await expect(row("en-US").locator("td").nth(0)).toHaveText("1,234.5");
  await expect(row("de-DE").locator("td").nth(0)).toHaveText("1.234,5");
  await expect(row("en-US").locator("td").nth(2)).toHaveText("3/12/26");
  await expect(row("en-GB").locator("td").nth(2)).toHaveText("12/03/2026");
  await expect(row("kk-KZ").locator("td").nth(0)).toHaveText(/^1\s234,5$/);   // сабақтағыдай, браузерде қазақша дерек болмаса да
  await a.getByRole("button", { name: "Үлгі код" }).click();
  await expect(a.locator("[data-s] b")).toHaveText("0 / 6");
  await a.locator("[name=code]").fill('<html lang="en">\n<script>\n  label.textContent = t("total", { total: new Intl.NumberFormat(locale, { style: "currency", currency }).format(total) });\n</script>');
  await expect(a.locator("[data-s] b")).toHaveText("6 / 6");

  await a.locator("[name=amount]").fill("");   // бос өріс «алты елде бірдей сан» болып саналмайды
  await a.locator("[name=code]").click();
  await expect(page.locator(".mk-try li").first()).not.toHaveClass(/is-ok/);

  // 11. мотивациялық хат: сөз саны, шек, жалпы тіркестер
  await page.goto("academy/global/g11.html");
  a = page.locator(".mk-app");
  await a.locator("[name=limit]").fill("50");
  await a.locator("[name=hook]").fill("I have always been passionate about data. Last spring, our school canteen threw away food every day, and nobody knew how much was wasted or why it happened.");
  await a.locator("[name=background]").fill("I collected two months of canteen data, cleaned it in Python and built a dashboard that the kitchen team now checks every morning before cooking.");
  await expect(a.locator("[data-s]")).toContainText("2 / 6 бөлім");
  await expect(a.locator("[data-s]")).toContainText("шектен асты");
  await expect(a.locator("[data-c]")).toContainText("«passionate»");
  await expect(a.locator("[data-c]")).toContainText("«i have always been»");
  await expect(a.locator("[data-o]")).toContainText("## Бастау: оқиға не сұрақ\nI have always been passionate");

  // 12. сұхбат: бес жаттығу, орташа баға
  await page.goto("academy/global/g12.html");
  a = page.locator(".mk-app");
  for (let i = 0; i < 5; i++) {
    await a.getByRole("button", { name: "Сұрақ алу" }).click();
    await expect(a.locator("[data-q]")).not.toHaveText("");
    await a.getByRole("button", { name: "Жауап бердім" }).click();
    await expect(a.locator("[data-hint]")).toContainText("Жақсы жауапта:");
    await a.getByLabel(String(i % 2 ? 4 : 3), { exact: true }).check();
    await a.getByRole("button", { name: "Сақтау" }).click();
  }
  await expect(a.locator("[data-s]")).toHaveText("5 жаттығу · орташа баға 3,4 · Бес жаттығу бар ✓");
  const qs = (await store(page)).iv.map((x) => x.q);
  expect(new Set(qs).size).toBe(5);   // жаңа сұрақтар алдымен

  // пакет: шарт (10), сұхбат (5) бар; түйіндеме, тақырып, ұсыныс, мөлшерлеме - дерекпен
  await page.goto("academy/global/index.html");
  await expect(page.locator("[data-mk-pack]")).toHaveText("2 / 6 дайын");
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem("ao17:global") || "{}");
    Object.assign(s, { resume: { score: 8 }, headline: { ok: true }, proposal: { score: 6 }, usd: { rate: 21.15 } });
    localStorage.setItem("ao17:global", JSON.stringify(s));
  });
  await page.reload();
  await expect(page.locator("[data-mk-pack]")).toHaveText("6 / 6 дайын: халықаралық өтінім беруге болады ✓");
  await page.evaluate(() => localStorage.setItem("ao17:global", "[broken"));
  await page.reload();
  await expect(page.locator("[data-mk-pack]")).toHaveText("0 / 6 дайын");
  expect(errors).toEqual([]);
});

test("басты бет, мәзір, футер және бағдарламалар беті Әлемдік нарық академиясына апарады", async ({ page }) => {
  // академия карталары каталогта: «Платформа туралы» оларды қайталамайды
  await page.goto("academies.html");
  const card = page.locator('#acat-prof a.acat-card[data-id="global"]');
  await expect(card).toHaveAttribute("href", "academy/global/index.html");
  await expect(card.locator(".acat-name")).toHaveText("Әлемдік нарық");
  await expect(card.locator(".acat-facts")).toHaveText(/^12\s+сабақ\s*12\s+құрал/);
  // академияның тура сілтемесі енді футерде емес, басты беттің академиялар тізімінде
  expect(await (await page.request.get("index.html")).text()).toMatch(/<a class="hw-ac" href="academy\/global\/index\.html"[^\n]*<span class="hw-an">Әлемдік нарық<\/span>/);
  await page.click(".course-pill");
  await expect(page.locator('.course-menu .cm-prof .cm-ac[href$="academy/global/index.html"]')).toContainText("Әлемдік нарық");
  await page.goto("programs.html");
  const sec = page.locator(".sch-grid section", { has: page.locator("h3", { hasText: "Әлемдік нарық академиясы" }) });
  await expect(sec.locator('a[href="academy/global/index.html"]')).toHaveCount(1);
  await expect(page.locator(".prg-en a[href=\"academy/global/index.html\"]")).toHaveText("Global Academy");
  await expect(page.locator('select[name="program"] option', { hasText: "шетелде оқуға дайындық" })).toHaveCount(0);
});

test("Ғылыми зерттеу құралдары (сол қозғалтқыш): бөлшек оқырманға үтірмен, есеп нүктемен де, үтірмен де енгізіледі", async ({ page }) => {
  await blockFonts(page);
  await page.goto("academy/research/r08.html");
  let a = page.locator('[data-tool="stats"]');
  await a.locator("[name=x]").fill("16,7 14.2 15 18 16");
  await expect(a.locator("[data-s]")).toHaveText("n = 5, орта = 15,98, SD = 1,48");
  await page.goto("academy/research/r09.html");
  a = page.locator('[data-tool="ttest"]');
  await a.locator("[name=a]").fill("16 17 18 16 19 17");
  await a.locator("[name=b]").fill("14 15 13 14 16 15");
  await expect(a.locator("[data-s] b").last()).toHaveText(/^0,\d{3}$/);
  await expect(a).not.toContainText(/\d\.\d/);
});

test("360px: академия беті мен сабақтар көлденең жылжымайды; axe таза", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, reducedMotion: "reduce" });
  await blockFonts(ctx);
  const page = await ctx.newPage();
  for (const id of ["index", ...IDS]) {
    await page.goto(`academy/global/${id}.html`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), id).toBe(true);
  }
  for (const id of ["index", "g01", "g02", "g04", "g09", "g10", "g12"]) {
    await page.goto(`academy/global/${id}.html`);
    if (id === "g02") await page.locator(".mk-app").getByLabel("Берлин").check();
    if (id === "g12") { await page.getByRole("button", { name: "Сұрақ алу" }).click(); await page.getByRole("button", { name: "Жауап бердім" }).click(); }
    await page.addScriptTag({ content: AXE });
    const v = await page.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
      .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
    expect(v, id).toEqual([]);
  }
  await ctx.close();
});
