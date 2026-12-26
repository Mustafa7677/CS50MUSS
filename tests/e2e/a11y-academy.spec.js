// Қолжетімділік: академиялардың басты беттері (academy/*.html, academy/<код>/index.html) жарық және түнгі режимде axe-core-мен.
// a11y.spec.js түбірдегі, лекция мен курс беттерін тексереді; мұнда academy/** қамтылады. Ауыр не сыни бұзушылық болса - тест құлайды.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { ROOT, blockFonts, routePyodide, addAxe } = require("../support/helpers");

const A = path.join(ROOT, "academy");
const PAGES = [
  ...fs.readdirSync(A).filter((f) => f.endsWith(".html")).map((f) => "academy/" + f),
  ...fs.readdirSync(A, { withFileTypes: true }).filter((d) => d.isDirectory() && fs.existsSync(path.join(A, d.name, "index.html"))).map((d) => `academy/${d.name}/index.html`),
  "accessibility.html",
].sort();
const HALVES = [PAGES.filter((_, i) => i % 2 === 0), PAGES.filter((_, i) => i % 2 === 1)];

for (const scheme of ["light", "dark"]) {
  HALVES.forEach((pages, h) => {
    test(`a11y: академиялар (${scheme}, ${h + 1}/2)`, async ({ browser }) => {
      test.setTimeout(Math.max(300_000, pages.length * 15_000));
      const c = await browser.newContext({ colorScheme: scheme, reducedMotion: "reduce" });
      await blockFonts(c);
      await routePyodide(c);
      const p = await c.newPage();
      const problems = [];
      for (const url of pages) {
        await p.goto(url);
        await p.waitForTimeout(500);
        await addAxe(p);
        const v = await p.evaluate(async () =>
          (await axe.run(document, { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
            .filter((x) => x.impact === "serious" || x.impact === "critical")
            .map((x) => `${x.id} (${x.nodes.length}): ${x.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`));
        v.forEach((x) => problems.push(`${url}: ${x}`));
      }
      await c.close();
      expect(problems, problems.join("\n")).toEqual([]);
    });
  });
}
