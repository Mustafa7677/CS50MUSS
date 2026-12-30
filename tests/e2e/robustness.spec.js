// Төзімділік: жадтағы бүлінген деректер (бұзылған JSON, null, басқа түрдегі мән) ешбір бетті құлатпауы керек.
const { test, expect } = require("@playwright/test");
const { PAGES, blockFonts, collectErrors, settleLogin } = require("../support/helpers");

const KEYS = ["cs50kz:progress", "cs50kz:days", "cs50kz:goal", "cs50kz:cloud", "cs50kz:profile", "cs50kz:exam", "cs50kz:daily",
  "cs50kz:cards", "cs50kz:week", "cs50kz:used", "cs50kz:prefs", "cs50kz:tclasses", "cs50kz:graded", "cs50kz:flask", "cs50kz:bugs",
  "cs50kz:trace", "cs50kz:exam-run", "cs50kz:mixed-best", "cs50kz:weeks-won", "check:/lectures/week-1.html:t1"];
const VALUES = { "бұзылған JSON": "{не JSON", null: "null", "жол": '"x"', "сан": "42", "тізім": "[1,2]", "қате пішін": '{"read":"x","quiz":[1],"last":5,"name":{"a":1},"qs":3}' };

const PARTS = 2, LANES = 4;   // бет мыңнан асады: әр түр екі тестке бөлінген, әр тестте төрт қойынды қатар жүреді, әрқайсысының жады бөлек

for (const [kind, val] of Object.entries(VALUES)) for (let part = 0; part < PARTS; part++) {
  const LIST = PAGES.filter((_u, i) => i % PARTS === part);
  test(`бүлінген жад (${kind}, ${part + 1}/${PARTS}): барлық беттер қатесіз ашылады`, async ({ browser }) => {
    test.setTimeout(Math.max(180_000, LIST.length * 5_000)); // бет саны өскен сайын уақыт шегі де өседі
    const bad = [];
    await Promise.all(Array.from({ length: LANES }, async (_, lane) => {
      const c = await browser.newContext();
      await blockFonts(c);
      await c.addInitScript(([keys, v]) => {
        try { if (!sessionStorage.getItem("seeded")) { keys.forEach((k) => localStorage.setItem(k, v)); sessionStorage.setItem("seeded", "1"); } } catch (e) { /* sandbox iframe */ }
      }, [KEYS, val]);
      const p = await c.newPage();
      const errs = collectErrors(p);
      for (const url of LIST.filter((_u, i) => i % LANES === lane)) {
        errs.length = 0;
        await p.goto(url);
        await settleLogin(p, url);
        await p.waitForTimeout(300);
        if (errs.length) bad.push(`${url}: ${[...new Set(errs)].join(" | ")}`);
      }
      await c.close();
    }));
    expect(bad, bad.join("\n")).toEqual([]);
  });
}
