// Қолжетімділік (WCAG 2 A/AA): әр бет жарық және түнгі режимде axe-core-мен тексеріледі.
// Серьёзный/критикалық бұзушылық болса - тест құлайды (контраст, ARIA, айналатын аймақтар т.б.).
const { test, expect } = require("@playwright/test");
const { PAGES, blockFonts, addAxe } = require("../support/helpers");

const LANES = 2;   // бет мыңнан асады: екі қойынды қатар жүреді, әрқайсысының жады бөлек

for (const scheme of ["light", "dark"]) {
  test(`a11y: барлық беттер (${scheme})`, async ({ browser }) => {
    test.setTimeout(Math.max(600_000, PAGES.length * 12_000)); // бет саны өскен сайын уақыт шегі де өседі; математика сабағы (KaTeX + сызбалар) бір бетке ~8 с алады
    const problems = [];
    await Promise.all(Array.from({ length: LANES }, async (_, lane) => {
      const c = await browser.newContext({ colorScheme: scheme, reducedMotion: "reduce" });
      await blockFonts(c);
      const p = await c.newPage();
      // Профильде күнтізбе толы болсын
      await p.goto("index.html");
      await p.evaluate(() => localStorage.setItem("cs50kz:days", JSON.stringify({ [CS50KZ.dayKey()]: 4 })));
      for (const url of PAGES.filter((_u, i) => i % LANES === lane)) {
        await p.goto(url);
        await p.waitForTimeout(500);
        await addAxe(p);   // сайттың адресінен: платформа беттерінде CSP inline скриптті орындамайды
        const v = await p.evaluate(async () =>
          (await axe.run(document, { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
            .filter((x) => x.impact === "serious" || x.impact === "critical")
            .map((x) => `${x.id} (${x.nodes.length}): ${x.nodes[0].target.join(" ")}`));
        v.forEach((x) => problems.push(`${url}: ${x}`));
      }
      await c.close();
    }));
    expect(problems, problems.join("\n")).toEqual([]);
  });
}
