/* © 2026 AO17 командасы. All Rights Reserved. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
// Робот полигоны: физика қозғалтқышы мен 12 миссия (node --test tests/academy/robot.test.js)
const test = require("node:test");
const assert = require("node:assert/strict");
const RB = require("../../assets/js/robot-sim.js");
const MS = require("../../assets/js/robot-missions.js");

function flat(w) { return Object.assign({ w: 300, h: 200, start: { x: 50, y: 100, th: 0 }, floor: [], walls: [] }, w || {}); }

test("forward(100) роботты шамамен 100 см алға жылжытады, бағытын ұстайды", () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const s = new RB.Sim(flat(), { seed });
    s.forward(100);
    assert.ok(Math.abs(s.x - 150) < 2.5, "x = " + s.x);
    assert.ok(Math.abs(s.y - 100) < 1.5, "y = " + s.y);
  }
});

test("ашық цикл (drive) дөңгелектердің айырмасынан бұрылып кетеді, forward() кетпейді", () => {
  let maxDrift = 0;
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const s = new RB.Sim(flat({ w: 500 }), { seed });
    for (let i = 0; i < 400; i++) s.drive(50, 50);
    maxDrift = Math.max(maxDrift, Math.abs(s.y - 100));
  }
  assert.ok(maxDrift > 1.5, "кемінде бір нұсқада робот байқалып бұрылуы керек: " + maxDrift);
});

test("turn(90) оңға, turn(-90) солға бұрады; гироскоп жинақталады", () => {
  const s = new RB.Sim(flat(), { seed: 3 });
  s.turn(90);
  assert.ok(Math.abs(s.th * 180 / Math.PI - 90) < 1.5);
  s.turn(-180);
  assert.ok(Math.abs(s.th * 180 / Math.PI + 90) < 2);
  s.turn(-360);
  assert.ok(s.heading() < -400, "heading жинақталады: " + s.heading());
});

test("қашықтық сенсоры қабырғаны өлшейді; қабырға робот үшін өтпейтін", () => {
  const s = new RB.Sim(flat({ walls: [{ a: [120, 50], b: [120, 150] }] }), { seed: 1 });
  const d = s.distance();
  assert.ok(Math.abs(d - (120 - 1 - 59)) < 1.5, "d = " + d);
  for (let i = 0; i < 500; i++) s.drive(80, 80);
  assert.ok(s.x + RB.R <= 119.2, "робот қабырғадан өтпейді: " + s.x);
  assert.ok(s.collisions >= 1);
});

test("сызық сенсоры қара сызықты көреді, түс сенсоры қазақша атайды", () => {
  const w = flat({ floor: [{ type: "path", pts: [[0, 100], [300, 100]], width: 2, color: "black" }, { type: "rect", x: 80, y: 80, w: 20, h: 40, color: "red" }] });
  const s = new RB.Sim(w, { seed: 1 });
  const [l, c, r] = s.line();
  assert.ok(c < 30 && l > 70 && r > 70, [l, c, r].join(","));
  assert.equal(s.color(), "қара");
  s.forward(33);
  assert.equal(s.color(), "қызыл");
});

test("қармауыш тек жақын тұрған текшені ұстайды және оны алып жүреді", () => {
  const w = flat({ cubes: [{ x: 90, y: 100, color: "blue" }] });
  const s = new RB.Sim(w, { seed: 1 });
  assert.equal(s.grab(), false, "алыс текше ұсталмайды");
  s.forward(s.distance() - 3);
  assert.equal(s.grab(), true);
  assert.equal(s.holding(), "көк");
  s.turn(180); s.forward(40);
  const c = s.world.cubes[0];
  assert.ok(c.x < 50, "текше роботпен бірге жүрді: " + c.x);
  s.release();
  assert.equal(s.holding(), null);
});

test("нәтиже seed бойынша қайталанады", () => {
  const m = MS.byId("m05");
  const a = RB.runJs(m, 2, (r) => m.solve(r)), b = RB.runJs(m, 2, (r) => m.solve(r));
  assert.equal(a.time, b.time);
  assert.equal(a.sim.x, b.sim.x);
});

test("уақыт шегі бағдарламаны тоқтатады", () => {
  const m = MS.byId("m01");
  const r = RB.runJs(m, 1, (a) => { while (true) a.drive(0, 0); });
  assert.equal(r.ok, false);
  assert.ok(r.time >= m.limit - 0.02 && r.time < m.limit + 1);
});

for (const m of MS.list) {
  test(m.id + " «" + m.title + "»: эталон шешім барлық нұсқада өтеді", () => {
    assert.ok(m.seeds.length >= 3, "кемінде 3 нұсқа");
    for (const seed of [...m.seeds, 7, 8]) {
      const r = RB.runJs(m, seed, (a) => m.solve(a));
      assert.ok(r.ok, m.id + " seed " + seed + ": " + r.why);
      assert.ok(r.time <= m.par * 1.2 + 1 || m.id === "m08", m.id + " par уақыты шынайы: " + r.time + " / " + m.par);
    }
  });
  test(m.id + ": мәтіндер толық, starter синтаксисі қарапайым", () => {
    for (const k of ["title", "skill", "brief", "learn", "hint", "starter"]) assert.ok(String(m[k] || "").length > 3, k);
    assert.ok(/^from robot import \*/.test(m.starter));
    assert.ok(m.par < m.limit);
  });
}

test("жатталған (сенсорсыз) шешім өзгеретін әлемде барлық нұсқада өтпейді", () => {
  const cases = {
    m03: (a) => a.forward(90),
    m06: (a) => a.forward(110),
    m09: (a) => { a.forward(100); a.grab(); a.turn(180); a.forward(120); a.release(); },
    m07: (a) => { for (const c of ["қызыл", "жасыл", "көк", "сары", "қызыл", "жасыл"]) a.say(c); a.forward(150); }
  };
  for (const id of Object.keys(cases)) {
    const m = MS.byId(id);
    const all = m.seeds.every((seed) => RB.runJs(m, seed, cases[id]).ok);
    assert.equal(all, false, id + ": жатталған шешім өтпеуі керек");
  }
});

test("әр миссияның әлемі seed бойынша өзгереді (m01, m02-ден басқа)", () => {
  for (const m of MS.list) {
    if (m.id === "m01" || m.id === "m02") continue;
    const a = JSON.stringify(m.build(m.seeds[0])), b = JSON.stringify(m.build(m.seeds[1]));
    assert.notEqual(a, b, m.id);
  }
});

test("лабиринт мінсіз: барлық торкөзге жол бар", () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const cell = MS.helpers.maze(5, 3, seed), seen = new Set(["0,2"]), q = [[0, 2]];
    while (q.length) {
      const [x, y] = q.shift();
      const go = (dx, dy, k) => { const nx = x + dx, ny = y + dy, key = nx + "," + ny; if (!cell[y][x][k] && !seen.has(key)) { seen.add(key); q.push([nx, ny]); } };
      go(0, -1, "n"); go(1, 0, "e"); go(0, 1, "s"); go(-1, 0, "w");
    }
    assert.equal(seen.size, 15);
  }
});

test("Python көпірі: worker-дің explain() қатені қазақша түсіндіреді", () => {
  const W = require("../../assets/js/robot-worker.js");
  const e = W.explain({ type: "NameError", message: "Traceback...\n  File \"<exec>\", line 4, in <module>\nNameError: name 'foward' is not defined" });
  assert.equal(e.line, 4);
  assert.match(e.text, /forward/);
  assert.match(W.explain({ message: "  File \"<exec>\", line 2\nIndentationError: expected an indented block" }).text, /Шегініс/);
});
