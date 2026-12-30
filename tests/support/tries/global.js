// Әлемдік нарық академиясы: «Сынап көр» сынақтарының шешімдері (tests/e2e/tries.spec.js)
const fill = async (a, o) => { for (const [k, v] of Object.entries(o)) await a.locator(`[name="${k}"]`).fill(v); };
const pick = async (a, name, vals) => { for (const [i, v] of vals.entries()) if (v !== null) await a.locator(`input[name="${name}${i}"][value="${v}"]`).check(); };
const ex = (a) => a.locator("[data-ex]").click();
module.exports = [
  ["g01", "route", async (a) => {
    await pick(a, "rq", [0, 0, 0, 1, 1, 1]);
    await pick(a, "rq", [2, 2, 0, 2, 2, 1]);
    await pick(a, "rq", [2, 2, 0, 2, 3, 1]);
  }],
  ["g02", "tz", async (a) => {
    await fill(a, { d: "2026-01-15" }); await fill(a, { d: "2026-07-15" });
    await a.getByLabel("Берлин").uncheck(); await a.getByLabel("Нью-Йорк").check();
    await fill(a, { ms: "14", me: "23" });
    await a.getByLabel("Нью-Йорк").uncheck();
    await fill(a, { d: "2026-01-15", ms: "9", me: "18" });
    await a.getByLabel("Токио").check(); await a.getByLabel("Лондон").check();
  }],
  ["g03", "email", async (a) => {
    await ex(a); await fill(a, { detail: "I'm building the weekly sales dashboard." });
    await fill(a, { ask: "help me with it" });
    await a.locator("[name=type]").selectOption("decline");
    await fill(a, { topic: "the invitation", detail: "I am busy with exams until summer.", ask: "speak at the meetup", date: "June" });
  }],
  ["g04", "resume", async (a) => {
    await ex(a);
    const cv = a.locator("[name=cv]"), t = await cv.inputValue(), two = t.replace("- Automated a weekly sales report, saving the team 3 hours a week", "- Developed a bus timetable bot for 60 villagers").replace("- Wrote a README and setup guide for each of 4 projects on GitHub", "- Taught younger pupils to solder simple circuits after class");
    await cv.fill(two);
    await cv.fill(two.replace("used by 2 school teams", "used by school teams").replace(" with 40,000 rows", " for the kitchen").replace("12 CSV", "many CSV").replace(" by 30%", ""));
    await cv.fill(t.replace("- Analyzed 2 years", "- Presented findings to 5 staff members in a 15-minute talk\n- Analyzed 2 years"));
  }],
  ["g05", "headline", async (a) => {
    await ex(a); await fill(a, { stack: "SQL", value: "build clear reports" });
    await fill(a, { target: "village schools", value: "plan bus routes from real data" });
    await fill(a, { role: "HR Analyst" });
  }],
  ["g06", "culture", async (a, page) => {
    const sc = await page.evaluate(() => JSON.parse(document.getElementById("mk-data").textContent).sc.map((x) => x[2])), test = a.getByRole("button", { name: "Тексеру", exact: true });
    await pick(a, "cq", sc.map((x) => (x + 1) % 3)); await test.click();
    await a.getByRole("button", { name: "Жауаптарды тазалау" }).click();
    await pick(a, "cq", sc.map((x, i) => ([0, 3, 4].includes(i) ? x : null))); await test.click();
  }],
  ["g07", "proposal", async (a) => {
    await ex(a);
    await fill(a, { problem: "You copy sales numbers into one report every Monday.", similar: "I automated a similar report for a school.", steps: "Read your export\nBuild the report in Python" });
    await fill(a, { question: "Do you use Excel for this report?" });
    await fill(a, { problem: "You spend every Monday copying sales numbers into one report, and your team waits for it until lunch.", similar: "A school team had a similar problem last month and now gets its report in one click every week.",
      steps: "Read your CRM export and agree on the final table with you\nWrite a Python script that builds your report\nSchedule it for Monday at 8:00 and show your team how to run it\nStay in touch with you for one more week", question: "Which file format does your CRM export?" });
  }],
  ["g08", "usd", async (a) => {
    await fill(a, { hours: "12" });
    await fill(a, { hours: "28", plat: "20" });
    await fill(a, { hours: "25", plat: "10", tax: "50" });
  }],
  ["g09", "contract", async (a) => {
    const all = a.locator("input[type=checkbox]"), set = async (off) => { for (let i = 0; i < 10; i++) await all.nth(i).setChecked(!off.includes(i)); };
    await fill(a, { client: "Mark" });
    await set([4, 5, 6]);   // төлем, түзету, меншік
    await set([3, 4, 5, 6, 8]);   // баға, төлем, түзету, меншік, тоқтату
    await set([8]);
  }],
  ["g10", "i18n", async (a) => {
    await fill(a, { amount: "250" });
    await ex(a);
    const c = a.locator("[name=code]"), t = await c.inputValue();
    await c.fill(t.replace(/label\.textContent = .*/, "label.textContent = t(\"total\", { total: money(total) });"));
    await c.fill('<html lang="en">\n<script>\n  title.append("Welcome back to the shop");\n</script>');
  }],
  ["g11", "sop", async (a) => {
    await ex(a);
    await fill(a, { hook: "In 2025 the river near our village rose twice in one spring. The warning came by phone after the road was already closed, so my father and I built a water sensor from old parts." });
    await fill(a, { background: "I built a sensor with 3 friends, collected 60 days of water levels and compared them with the weather forecast in a small Python notebook." });
    const S = (n) => Array.from({ length: n }, (_, i) => ["river", "level", "sensor", "school", "data"][i % 5]).join(" ") + ".";
    await fill(a, { limit: "150", hook: S(25), background: S(25), field: S(24), program: S(25), goals: S(25), fit: S(25) });
  }],
  ["g12", "iv", async (a) => {
    const go = async (btn, r) => { await a.getByRole("button", { name: btn }).click(); await a.getByRole("button", { name: "Жауап бердім" }).click(); await a.getByLabel(String(r), { exact: true }).check(); await a.getByRole("button", { name: "Сақтау" }).click(); };
    await go("Сұрақ алу", 2); await go("Соңғы сұрақты қайталау", 5); await go("Сұрақ алу", 5);
  }],
];
