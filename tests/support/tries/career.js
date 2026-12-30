// Мансап академиясы: «Сынап көр» сынақтарының шешімдері (tests/e2e/tries.spec.js)
const fill = async (a, o) => { for (const [k, v] of Object.entries(o)) { const f = a.locator(`[name=${k}]`); await f.fill(v); await f.blur(); } };
const README = (title, about) => [title, "", about, "", "![Screenshot](docs/screen.png)", "", "Demo: https://example.github.io/duty", "", "## Features", "- Daily reminder", "",
  "## Run", "```bash", "pip install -r requirements.txt", "python app.py", "```", "", "## Built with", "Python, Flask", "", "## License", "MIT", "", "## Author", "Aigerim, aigerim@example.com"].join("\n");

module.exports = [
  ["c01", "skills", async (a) => {
    await fill(a, { code: "2", data: "5", math: "4" });
    await fill(a, { code: "3", data: "3", math: "3", sys: "5" });
    for (const k of ["code", "algo", "math", "data", "sys", "visual", "en", "team"]) await fill(a, { [k]: k === "math" || k === "data" ? "5" : "1" });
  }],
  ["c02", "plan", async (a) => {
    await fill(a, { h: "3,5" });
    await fill(a, { h: "5" });
    await a.locator("[name=ac]").selectOption("engineering");
    await fill(a, { h: "8,5" });
  }],
  ["c03", "idea", async (a) => {
    await a.locator("[data-ex]").click();
    await fill(a, { user: "көршім Асан", problem: "егінін қай күні суаруға болатынын айтады" });
    for (const k of ["user", "problem"]) await a.locator(`[name=ck_${k}]`).check();
    await fill(a, { name: "Кезекшілік боты", user: "сыныбым", problem: "кезекші екенін таңертең еске салады" });
    for (const k of ["user", "problem", "core", "own"]) await a.locator(`[name=ck_${k}]`).check();
  }],
  ["c04", "readme", async (a) => {
    await a.locator("[data-ex]").click();
    await a.locator("textarea").fill("# my project\n\nthis is my project i made it for school\n\n## how to use\njust run it\n\n## License\nMIT\n\n## Author\nAigerim");
    await a.locator("textarea").fill(README("# Duty Bot", "Reminds my classmates every morning who is on duty."));
    await a.locator("textarea").fill(README("# Duty Bot", "My bot."));
  }],
  ["c05", "case", async (a) => fill(a, {
    title: "Ауылдағы ауа райы", problem: "Ата-анам егінді қай күні суаруға болатынын білмейтін.", role: "Бетті де, серверді де жалғыз жасадым.",
    solution: "Дайын қосымшаның орнына өз бетімді жасадым, өйткені онда біздің ереже жоқ.", result: "Қате суару айына 5 реттен 1 ретке азайды.", learned: "Болжам кешіксе, кешегі деректі көрсетемін.",
  })],
  ["c06", "cv", async (a) => {
    await a.locator("[data-ex]").click();
    await a.locator("[name=hl]").selectOption("en");
    await a.locator("[name=hl]").selectOption("kk");
    await a.locator("[name=hl]").selectOption("en");
    await fill(a, {
      sum: "Junior developer with three small working projects.", edu: "High school, grade 11", spk: "Kazakh (native), English (B1)",
      p1n: "Bus Times", p1l: "github.com/example/bus", p1b: "Built a Flask page for 4 village bus routes\nReduced page load from 3 s to 1 s",
      p2n: "Book Swap", p2l: "github.com/example/swap", p2b: "Designed a SQLite schema for 300 school books\nWrote 20 unit tests with pytest",
      p3n: "Quiz Bot", p3l: "github.com/example/quiz", p3b: "Automated weekly quizzes for 28 classmates",
    });
  }],
  ["c07", "bullet", async (a) => {
    const t = a.locator("textarea");
    await t.fill("12 тест жаздым.");
    await t.fill(["HTML/CSS-пен мектеп сайтының 5 бетін жасап, телефонда оқылуын түзеттім", "Automated the weekly report with Python, cutting it from 120 to 5 minutes", "Pandas-пен 12 000 жазбалық журналды тазалап, есепті 5 минутқа қысқарттым"].join("\n"));
  }],
  ["c08", "apps", async (a) => {
    await fill(a, { proj: "Flask-та кезекшілік ботын жасап, ұмытылған кезекшілікті 9 реттен 1 ретке түсірдім.", co: "Самал Софт", ro: "Junior Backend Developer", fact: "Оқу кестесіне арналған ашық кітапханаңыздың құжатын оқып шықтым.", nm: "Айгерім" });
    await fill(a, { co: "Тау Дерек", fact: "Мектептерге арналған тегін есеп беру қосымшаңызды сыныбымда қолданып көрдім." });
  }],
  ["c09", "star", async (a) => {
    await a.locator("[data-ex]").click();
    const old = await a.locator("[name=a]").inputValue();
    await fill(a, { a: old + " Одан кейін сервердің жадын да қарадым, өйткені қате сонда да көрінуі мүмкін еді. Журналға әр жазудың уақытын қостым, сонда қай қадамда кідіріс болғанын бірден көрдім. Соңында досымнан ботты өз телефонынан ашып көруін сұрадым, ал өзім журналға қарап отырдым. Бір баптауды бөлек файлға шығардым да, екінші көшірмесін дайындап қойдым. Көрмеге барар алдында зарядтағышты, ұзартқышты және интернетсіз жұмыс істейтін қысқа бейнежазбаны да сөмкеге салдым." });
    await fill(a, { r: "Демо 12 рет қатесіз өтті. Енді әр өзгерістен кейін тестті іске қосамын." });
    await fill(a, { r: "Көрмеде ботты 12 рет көрсеттім, бірде-бір қате шықпады. Содан бері әр өзгерістен кейін тестті іске қосамын, ал демоны 3 күн бұрын дайындаймын." });
  }],
  ["c10", "interview", async (a, page) => {
    await page.clock.install();
    const round = async (cat, n, sec) => {
      await a.locator("[name=c]").selectOption(cat);
      await a.locator("[data-next]").click();
      await page.clock.runFor(sec * 1000);
      await a.locator("[data-done]").click();
      for (const i of [0, 1, 2]) await a.locator(`input[name=r${i}][value="${n}"]`).check();
      await a.locator("[data-save]").click();
    };
    await round("Git және команда", 2, 20);
    await round("Python", 3, 75);
    await round("Git және команда", 3, 20);
  }],
  ["c11", "rate", async (a) => {
    await fill(a, { hw: "14" });
    await fill(a, { hw: "20" });
    await a.locator("[data-th]").nth(1).fill("2,5");
    await a.locator("[data-th]").nth(2).fill("1.5");
    await fill(a, { tax: "20", hw: "25" });
  }],
  ["c12", "phrases", async (a) => {
    await fill(a, { b: "waiting for the test keys from Dana" });
    await a.locator("[name=k]").selectOption("review");
    await fill(a, { idea: "move this check into the form", reason: "it would catch the error before the request" });
    await a.locator("[name=k]").selectOption("help");
    await fill(a, { goal: "connect to the local database", tried: "checked the password and restarted Postgres", error: "FATAL: role \"app\" does not exist" });
  }],
];
