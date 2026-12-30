// Акциялар академиясы: «Сынап көр» сынақтарының шешімдері (tests/e2e/tries.spec.js)
const fill = async (a, o) => { for (const k in o) await a.locator(`[name=${k}]`).fill(String(o[k])); };
const drill = async (a, vals) => {
  for (const [k, v] of vals.entries()) await a.locator(`input[name=c${k}][value="${v}"]`).check();
  await a.getByRole("button", { name: "Тексеру" }).click();
};

module.exports = [
  ["s01", "own", async (a) => {
    await fill(a, { p: "60 000" });
    await fill(a, { p: "5 000", n: "4 000 000" });
    await fill(a, { n: 100, q: 60 });
  }],
  ["s02", "market", async (a) => {
    const P = "primary", S = "secondary";
    await drill(a, [S, P, S, P, P, S]);
    await drill(a, [P, S, P, S, S, P]);
  }],
  ["s03", "index", async (a) => {
    await fill(a, { c0: 50 });
    await fill(a, { c0: 500, d0: "−10", d1: 1, d2: 2, d3: 1, d4: "0,5" });
    await fill(a, { c0: 100, c1: 100, c2: 100, c3: 100, c4: 100 });
  }],
  ["s04", "broker", async (a) => {
    await drill(a, [1, 0, 1, 1, 1, 0, 1, 0]);
    await drill(a, [1, 0, 1, 1, 1, 1, 1, 0]);
  }],
  ["s05", "fees", async (a) => {
    await fill(a, { q: 100 });
    await fill(a, { q: 1, p: 250 });
    await fill(a, { c: 0, f: 0, m: "2,5" });
  }],
  ["s06", "div", async (a) => {
    await fill(a, { t: 32 });
    await fill(a, { g: -2, y: 5 });
    await fill(a, { g: -5, y: 3 });
  }],
  ["s07", "pe", async (a) => {
    await fill(a, { e1: "7 000" });
    await fill(a, { s2: 2 });
    await fill(a, { e0: 100 });
  }],
  ["s08", "basket", async (a) => {
    await fill(a, { n: 4 });
    await fill(a, { n: 30, y: 1 });
    await fill(a, { n: 1, y: 30 });
  }],
  ["s09", "horizon", async (a) => {
    await fill(a, { k: 20 });
    await fill(a, { k: 0, sd: 30 });
    await fill(a, { k: 10, mu: 12, sd: 18 });
  }],
  ["s10", "iplan", async (a) => {
    await a.locator("[data-ex]").click();
    await fill(a, { mon: "5 000", yrs: 17 });
    await fill(a, { fall: "30 күн ешнәрсе сатпаймын, сосын жоспарды қайта оқимын" });
    await fill(a, { yrs: 2, share: 0 });
  }],
];
