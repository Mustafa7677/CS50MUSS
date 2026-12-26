/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 Робот полигоны: 12 миссия. Әр миссияда:
   build(seed) - әлем (өлшемдері seed бойынша өзгереді, сондықтан «жатталған» бағдарлама өтпейді, сенсор керек);
   init/step(sim, mem) - жол бойындағы белгілер; judge(sim, mem) -> { ok, why, progress } - автобағалау.
   Миссия өтті деп саналады, егер бағдарлама seeds тізіміндегі барлық нұсқада өтсе.
   Жұлдыздар: 1 - өтті, 2 - соқтығыссыз, 3 - par уақытынан тез. */
(function (root) {
  "use strict";
  var RB = root.AO17Robot || (typeof require === "function" ? require("./robot-sim.js") : null);
  var R = RB.R;

  function rnd(seed, salt) { return RB.rng(seed * 131 + salt * 977 + 5); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
  function inRect(x, y, z) { return x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h; }
  function rect(x, y, w, h, color, label) { return { type: "rect", x: x, y: y, w: w, h: h, color: color, label: label }; }
  function wall(ax, ay, bx, by) { return { a: [ax, ay], b: [bx, by] }; }
  function speedOf(sim) { return Math.abs(sim.vl) + Math.abs(sim.vr); }

  // Ортогональ сынық сызық бойындағы дәліздің қабырғалары (бұрыштарда miter, екі ұшы жабық)
  function corridor(pts, hw) {
    var n = pts.length, L = [], Rr = [], i;
    function nrm(a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return [-dy / l, dx / l]; }
    for (i = 0; i < n; i++) {
      var p = pts[i], nv;
      if (i === 0) nv = nrm(pts[0], pts[1]);
      else if (i === n - 1) nv = nrm(pts[n - 2], pts[n - 1]);
      else { var a = nrm(pts[i - 1], p), b = nrm(p, pts[i + 1]); nv = [a[0] + b[0], a[1] + b[1]]; }
      L.push([p[0] + nv[0] * hw, p[1] + nv[1] * hw]); Rr.push([p[0] - nv[0] * hw, p[1] - nv[1] * hw]);
    }
    var walls = [];
    for (i = 0; i < n - 1; i++) { walls.push(wall(L[i][0], L[i][1], L[i + 1][0], L[i + 1][1])); walls.push(wall(Rr[i][0], Rr[i][1], Rr[i + 1][0], Rr[i + 1][1])); }
    walls.push(wall(L[0][0], L[0][1], Rr[0][0], Rr[0][1]));
    walls.push(wall(L[n - 1][0], L[n - 1][1], Rr[n - 1][0], Rr[n - 1][1]));
    return walls;
  }
  // Сопақ (стадион) пішінді тұйық сызық: түзу бөліктері және жарты шеңберлер
  function stadium(cx, cy, w, h, n) {
    var r = h / 2, s = w / 2 - r, pts = [], i;
    for (i = 0; i <= n; i++) pts.push([cx - s + 2 * s * i / n, cy + r]);
    for (i = 1; i < n; i++) { var a = Math.PI / 2 - Math.PI * i / n; pts.push([cx + s + r * Math.cos(a), cy + r * Math.sin(a)]); }
    for (i = 0; i <= n; i++) pts.push([cx + s - 2 * s * i / n, cy - r]);
    for (i = 1; i < n; i++) { var b = -Math.PI / 2 - Math.PI * i / n; pts.push([cx - s + r * Math.cos(b), cy + r * Math.sin(b)]); }
    return pts;
  }
  function checkpoints(sim, mem, pts, tol) {
    if (mem.cp == null) mem.cp = 0;
    if (mem.cp < pts.length && dist(sim.x, sim.y, pts[mem.cp][0], pts[mem.cp][1]) <= tol) mem.cp++;
  }
  // Кездейсоқ «мінсіз» лабиринт (DFS), seed бойынша
  function maze(cols, rows, seed) {
    var r = rnd(seed, 8), cell = [], x, y;
    for (y = 0; y < rows; y++) { cell.push([]); for (x = 0; x < cols; x++) cell[y].push({ n: true, e: true, s: true, w: true, v: false }); }
    var st = [[0, rows - 1]]; cell[rows - 1][0].v = true;
    while (st.length) {
      var c = st[st.length - 1], cx = c[0], cy = c[1], opts = [];
      if (cy > 0 && !cell[cy - 1][cx].v) opts.push(["n", cx, cy - 1, "s"]);
      if (cx < cols - 1 && !cell[cy][cx + 1].v) opts.push(["e", cx + 1, cy, "w"]);
      if (cy < rows - 1 && !cell[cy + 1][cx].v) opts.push(["s", cx, cy + 1, "n"]);
      if (cx > 0 && !cell[cy][cx - 1].v) opts.push(["w", cx - 1, cy, "e"]);
      if (!opts.length) { st.pop(); continue; }
      var o = opts[Math.floor(r() * opts.length)];
      cell[cy][cx][o[0]] = false; cell[o[2]][o[1]][o[3]] = false; cell[o[2]][o[1]].v = true; st.push([o[1], o[2]]);
    }
    return cell;
  }

  var M = [];

  // 1. Алғашқы қадам
  M.push({
    id: "m01", title: "Алғашқы қадам", skill: "Қозғалыс", par: 8, limit: 20, seeds: [1, 2, 3],
    brief: "Робот жасыл аймаққа жетіп, сонда тоқтауы керек. Аймақ роботтың алдында, шамамен 1 метр жерде.",
    learn: "forward(см) роботты түзу жүргізеді. Ішінде энкодер мен гироскоп бар, сондықтан робот бағытынан таймайды.",
    hint: "forward(100)",
    starter: "from robot import *\n\n# Роботты алға жүргіз\nforward(50)\n",
    build: function () {
      return { w: 200, h: 120, start: { x: 30, y: 60, th: 0 }, floor: [rect(115, 35, 40, 50, "green", "мәре")], walls: [] };
    },
    judge: function (sim) {
      var z = sim.world.floor[0], ok = inRect(sim.x, sim.y, z);
      return { ok: ok, progress: Math.max(0, Math.min(1, (sim.x - 30) / 105)), why: ok ? "Робот жасыл аймақта тоқтады." : sim.x < z.x ? "Робот аймаққа жетпей тоқтады: тағы " + Math.round(z.x - sim.x) + " см жетпеді." : "Робот аймақтан асып кетті." };
    },
    solve: function (r) { r.forward(105); }
  });

  // 2. Шаршы
  M.push({
    id: "m02", title: "Шаршы", skill: "Цикл және бұрылыс", par: 24, limit: 45, seeds: [1, 2, 3],
    brief: "Қабырғасы 60 см шаршыны сал: төрт бұрыштың әрқайсысынан өт (сағат тіліне қарсы: оңға, жоғары, солға, төмен) және бастаған жеріңе орал.",
    learn: "Бірдей әрекеттер қайталанса, for циклі керек. turn_left(90) - солға 90 градус бұрылу.",
    hint: "for i in range(4):\n    forward(60)\n    turn_left(90)",
    starter: "from robot import *\n\nforward(60)\nturn_left(90)\n# қалған үш қабырғасын қос\n",
    build: function () {
      var c = [[110, 110], [110, 50], [50, 50], [50, 110]];
      return { w: 170, h: 160, start: { x: 50, y: 110, th: 0 },
        floor: [{ type: "path", pts: c, closed: true, width: 0.8, color: "gray" }, { type: "circle", cx: 50, cy: 110, r: 12, color: "green", label: "старт" }],
        marks: c.slice(0, 3).map(function (p, i) { return { x: p[0], y: p[1], label: String(i + 1) }; }), walls: [] };
    },
    step: function (sim, mem) { checkpoints(sim, mem, [[110, 110], [110, 50], [50, 50]], 10); if (mem.cp === 3 && dist(sim.x, sim.y, 50, 110) <= 12) mem.back = true; },
    judge: function (sim, mem) {
      var cp = mem.cp || 0, home = dist(sim.x, sim.y, 50, 110) <= 12;
      var ok = cp === 3 && home;
      return { ok: ok, progress: (cp + (home && cp === 3 ? 1 : 0)) / 4, why: ok ? "Шаршы толық салынды." : cp < 3 ? (cp + 1) + "-бұрышқа жетпеді." : "Барлық бұрыштан өтті, бірақ стартқа оралмады." };
    },
    solve: function (r) { for (var i = 0; i < 4; i++) { r.forward(60); r.turn_left(90); } }
  });

  // 3. Қабырға алдында тоқта
  M.push({
    id: "m03", title: "Қабырға алдында тоқта", skill: "Қашықтық сенсоры", par: 9, limit: 25, seeds: [1, 2, 3, 4],
    brief: "Алда қабырға бар, бірақ оған дейінгі қашықтық әр жолы басқа (50-150 см). Қабырғаға тимей, одан 4-12 см жерде тоқта.",
    learn: "distance() алдыңғы сенсордан қабырғаға дейінгі қашықтықты сантиметрмен береді. while циклі шарт орындалғанша жұмыс істейді.",
    hint: "while distance() > 8:\n    drive(50, 50)\nstop()",
    starter: "from robot import *\n\nprint(distance())\n# қабырғаға жақындағанша жүр, сосын тоқта\n",
    build: function (seed) {
      var d = Math.round(lerp(50, 150, rnd(seed, 3)()));
      var wx = 25 + R + d;
      return { w: 220, h: 100, start: { x: 25, y: 50, th: 0 }, floor: [rect(wx - 12, 20, 8, 60, "yellow", "4-12 см")], walls: [wall(wx, 10, wx, 90)], data: { wx: wx } };
    },
    judge: function (sim) {
      var gap = sim.world.data.wx - 1 - (sim.x + R), ok = gap >= 4 && gap <= 12 && sim.collisions === 0;
      return { ok: ok, progress: ok ? 1 : 0.5, why: sim.collisions ? "Робот қабырғаға соғылды." : ok ? "Дәл тоқтады: қабырғаға дейін " + gap.toFixed(1) + " см." : "Қабырғаға дейін " + gap.toFixed(1) + " см қалды, ал керегі 4-12 см." };
    },
    solve: function (r) { while (r.distance() > 8) r.drive(50, 50); r.stop(); }
  });

  // 4. Дәліз
  M.push({
    id: "m04", title: "Дәліз", skill: "Шешім қабылдау", par: 22, limit: 60, seeds: [1, 2, 3],
    brief: "Дәліз екі рет бұрылады, ал әр бөлігінің ұзындығы әр жолы басқа. Дәліздің соңындағы жасыл аймаққа жет.",
    learn: "distance_left() мен distance_right() бүйірдегі қабырғаны өлшейді. if/else бұрылу жағын таңдайды: ашық жаққа бұрыл.",
    hint: "for i in range(3):\n    forward(distance() - 15)\n    if i < 2:\n        if distance_left() > distance_right():\n            turn_left(90)\n        else:\n            turn_right(90)",
    starter: "from robot import *\n\nwhile distance() > 15:\n    drive(45, 45)\nstop()\nprint(distance_left(), distance_right())\n",
    build: function (seed) {
      var r = rnd(seed, 4), L1 = Math.round(lerp(60, 110, r())), L2 = Math.round(lerp(50, 80, r())), L3 = Math.round(lerp(60, 110, r()));
      var up = r() < 0.5, p0 = [25, up ? 120 : 30], p1 = [p0[0] + L1, p0[1]], p2 = [p1[0], p1[1] + (up ? -L2 : L2)], p3 = [p2[0] + L3, p2[1]];
      var end = [p3[0] + 20, p3[1]];
      // бұрыштағы қабырға дәліз центрінен 20 см әрі тұрады
      var pts = [[p0[0] - 18, p0[1]], p1, p2, end];
      var walls = corridor(pts, 20);
      return { w: Math.ceil(end[0] + 30), h: 150, start: { x: p0[0], y: p0[1], th: 0 }, floor: [rect(end[0] - 40, end[1] - 20, 40, 40, "green", "мәре")], walls: walls };
    },
    judge: function (sim) {
      var z = sim.world.floor[0], ok = inRect(sim.x, sim.y, z);
      return { ok: ok, progress: ok ? 1 : Math.min(0.9, sim.x / (z.x + 20)), why: ok ? "Дәлізден өтті." : "Жасыл аймаққа жетпеді." };
    },
    solve: function (r) {
      for (var i = 0; i < 3; i++) {
        r.forward(r.distance() - 15);
        if (i < 2) { if (r.distance_left() > r.distance_right()) r.turn_left(90); else r.turn_right(90); }
      }
    }
  });

  // 5. Сызық бойымен
  M.push({
    id: "m05", title: "Сызық бойымен", skill: "Сызық сенсоры", par: 34, limit: 90, seeds: [1, 2, 3],
    brief: "Қара сопақ сызықты бір айналып шық та, жасыл белгіде тоқта. Сопақтың өлшемі әр жолы басқа.",
    learn: "line() үш сенсордың шағылуын береді: (сол, орта, оң), 0 - қара, 100 - ақ. heading() - жинақталатын бұрыш: толық айналым солға бұрылғанда шамамен -360.",
    hint: "while True:\n    l, c, r = line()\n    if heading() < -300 and color() == \"жасыл\":\n        break\n    if l < 50:\n        drive(10, 45)\n    elif r < 50:\n        drive(45, 10)\n    else:\n        drive(40, 40)\nstop()",
    starter: "from robot import *\n\nfor i in range(20):\n    print(line())\n    drive(30, 30)\n",
    build: function (seed) {
      var r = rnd(seed, 5), w = Math.round(lerp(130, 175, r())), h = Math.round(lerp(70, 95, r()));
      var cx = 110, cy = 70, pts = stadium(cx, cy, w, h, 16);
      var s = w / 2 - h / 2;
      var gx = cx - s + 6;
      return { w: 220, h: 140, start: { x: gx + 12, y: cy + h / 2, th: 0 },
        floor: [{ type: "path", pts: pts, closed: true, width: 2, color: "black" }, rect(gx - 3, cy + h / 2 - 3, 6, 6, "green")],
        data: { cps: [[cx + w / 2, cy], [cx, cy - h / 2], [cx - w / 2, cy]], goal: [gx, cy + h / 2] }, walls: [] };
    },
    step: function (sim, mem) { checkpoints(sim, mem, sim.world.data.cps, 14); },
    judge: function (sim, mem) {
      var cp = mem.cp || 0, g = sim.world.data.goal, home = dist(sim.x, sim.y, g[0], g[1]) <= 16;
      var ok = cp === 3 && home;
      return { ok: ok, progress: (cp + (ok ? 1 : 0)) / 4, why: ok ? "Бір айналым толық, робот белгіде тоқтады." : cp < 3 ? "Робот сызықтан шығып кетті не айналымды аяқтамады." : "Айналым бар, бірақ жасыл белгіде тоқтамады." };
    },
    solve: function (r) {
      while (true) {
        var v = r.line();
        if (r.heading() < -300 && r.color() === "жасыл") break;
        if (v[0] < 50) r.drive(10, 45); else if (v[2] < 50) r.drive(45, 10); else r.drive(40, 40);
      }
      r.stop();
    }
  });

  // 6. Қиылыстарды сана
  M.push({
    id: "m06", title: "Қиылыстарды сана", skill: "Санауыш айнымалы", par: 12, limit: 45, seeds: [1, 2, 3, 4],
    brief: "Сызықты бойлай жүр. Оны бес көлденең сызық кесіп өтеді, олардың арасы әр жолы басқа. Үшінші қиылыста тоқта (робот центрі қиылыстан 10 см-ден алыс болмасын).",
    learn: "Айнымалы санауыш: қиылысқа кірген сәтте (бұрын жоқ, енді бар) бір қосамыз. Бұл - «жиек» (edge) табу.",
    hint: "count = 0\nwas = False\nwhile count < 3:\n    l, c, r = line()\n    now = l < 50 and r < 50\n    if now and not was:\n        count += 1\n    was = now\n    ...\nforward(7)",
    starter: "from robot import *\n\ncount = 0\n# сызықпен жүріп, қиылыстарды сана\n",
    build: function (seed) {
      var r = rnd(seed, 6), xs = [], x = 40;
      for (var i = 0; i < 5; i++) { x += Math.round(lerp(25, 40, r())); xs.push(x); }
      var floor = [{ type: "path", pts: [[10, 60], [xs[4] + 40, 60]], width: 2, color: "black" }];
      xs.forEach(function (cx) { floor.push({ type: "path", pts: [[cx, 45], [cx, 75]], width: 2, color: "black" }); });
      return { w: xs[4] + 50, h: 120, start: { x: 20, y: 60, th: 0 }, floor: floor, data: { xs: xs }, walls: [], marks: [{ x: xs[2], y: 82, label: "3" }] };
    },
    judge: function (sim) {
      var x3 = sim.world.data.xs[2], dx = sim.x - x3, ok = Math.abs(dx) <= 10 && Math.abs(sim.y - 60) < 15;
      return { ok: ok, progress: Math.max(0, Math.min(1, sim.x / x3)), why: ok ? "Үшінші қиылыста тоқтады." : dx < 0 ? "Үшінші қиылысқа " + Math.round(-dx) + " см жетпеді." : "Үшінші қиылыстан " + Math.round(dx) + " см асып кетті." };
    },
    solve: function (r) {
      var count = 0, was = false;
      while (count < 3) {
        var v = r.line(), now = v[0] < 50 && v[2] < 50;
        if (now && !was) count++;
        was = now;
        if (now) r.drive(35, 35); else if (v[0] < 50) r.drive(20, 40); else if (v[2] < 50) r.drive(40, 20); else r.drive(35, 35);
      }
      r.stop(); r.forward(7);
    }
  });

  // 7. Түстерді оқы
  var TILE = ["red", "green", "blue", "yellow"];
  M.push({
    id: "m07", title: "Түстерді оқы", skill: "Түс сенсоры және тізім", par: 45, limit: 60, seeds: [1, 2, 3],
    brief: "Роботтың жолында 6 түсті тақта бар, түстері әр жолы басқа. Тақталардың түсін ретімен print() арқылы шығар (әр түс бір жолға, мысалы: қызыл), сосын қабырға алдында тоқта.",
    learn: "color() астындағы түстің атын қазақша береді: «ақ», «қара», «қызыл», «жасыл», «көк», «сары». Бір тақтаны бір рет қана жазу үшін алдыңғы түсті есте сақта.",
    hint: "last = \"ақ\"\nwhile distance() > 12:\n    forward(4)\n    c = color()\n    if c != \"ақ\" and c != last:\n        print(c)\n    last = c",
    starter: "from robot import *\n\nforward(20)\nprint(color())\n",
    build: function (seed) {
      var r = rnd(seed, 7), tiles = [], floor = [], x = 50;
      for (var i = 0; i < 6; i++) { var c = TILE[Math.floor(r() * 4)]; if (i && c === tiles[i - 1]) c = TILE[(TILE.indexOf(c) + 1) % 4]; tiles.push(c); floor.push(rect(x, 42, 12, 16, c)); x += 22; }
      return { w: x + 40, h: 100, start: { x: 22, y: 50, th: 0 }, floor: floor, walls: [wall(x + 25, 20, x + 25, 80)], data: { tiles: tiles } };
    },
    judge: function (sim) {
      var want = sim.world.data.tiles.map(function (c) { return RB.COLORS[c].kk; });
      var names = {}; Object.keys(RB.COLORS).forEach(function (k) { names[RB.COLORS[k].kk] = 1; });
      var got = sim.logs.map(function (l) { return l.s.trim(); }).filter(function (s) { return names[s]; });
      var ok = got.join(",") === want.join(",") && sim.collisions === 0;
      var right = 0; for (var i = 0; i < want.length && got[i] === want[i]; i++) right++;
      return { ok: ok, progress: right / want.length, why: ok ? "Алты түс те дұрыс оқылды." : sim.collisions ? "Робот қабырғаға соғылды." : "Шыққаны: " + (got.join(", ") || "ештеңе") + ". Керегі: " + want.join(", ") + "." };
    },
    solve: function (r) {
      var last = "ақ";
      while (r.distance() > 12) { r.forward(4); var c = r.color(); if (c !== "ақ" && c !== last) r.say(c); last = c; }
    }
  });

  // 8. Лабиринт
  var CELL = 40;
  M.push({
    id: "m08", title: "Лабиринт", skill: "Алгоритм: оң қол ережесі", par: 75, limit: 240, seeds: [1, 2, 3],
    brief: "Лабиринт 5×3 торкөзден тұрады, әр торкөз 40 см. Сол жақ төменгі бұрыштан шығып, оң жақ жоғарғы бұрыштағы жасыл торкөзге жет. Лабиринт әр жолы басқа.",
    learn: "Оң қол ережесі: оң қолыңды қабырғадан алмай жүрсең, кез келген «мінсіз» лабиринттен шығасың. Әр торкөзде: оң жақ ашық болса - оңға, алды ашық болса - тура, әйтпесе - солға.",
    hint: "while color() != \"жасыл\":\n    if distance_right() > 25:\n        turn_right(90)\n        forward(40)\n    elif distance() > 25:\n        forward(40)\n    else:\n        turn_left(90)",
    starter: "from robot import *\n\nprint(distance_left(), distance(), distance_right())\n",
    build: function (seed) {
      var cols = 5, rows = 3, ox = 10, oy = 10, cell = maze(cols, rows, seed), walls = [], x, y;
      for (y = 0; y < rows; y++) for (x = 0; x < cols; x++) {
        var c = cell[y][x], X = ox + x * CELL, Y = oy + y * CELL;
        if (c.n) walls.push(wall(X, Y, X + CELL, Y));
        if (c.w) walls.push(wall(X, Y, X, Y + CELL));
        if (y === rows - 1 && c.s) walls.push(wall(X, Y + CELL, X + CELL, Y + CELL));
        if (x === cols - 1 && c.e) walls.push(wall(X + CELL, Y, X + CELL, Y + CELL));
      }
      return { w: ox * 2 + cols * CELL, h: oy * 2 + rows * CELL, start: { x: ox + CELL / 2, y: oy + (rows - 0.5) * CELL, th: 0 },
        floor: [rect(ox + (cols - 1) * CELL + 4, oy + 4, CELL - 8, CELL - 8, "green", "шығу")], walls: walls };
    },
    judge: function (sim) {
      var z = sim.world.floor[0], ok = inRect(sim.x, sim.y, { x: z.x - 4, y: z.y - 4, w: z.w + 8, h: z.h + 8 });
      return { ok: ok, progress: ok ? 1 : 0.4, why: ok ? "Лабиринттен шықты." : "Жасыл торкөзге жетпеді." };
    },
    solve: function (r) {
      function center() { var d = r.distance(); if (d < 30) { while (r.distance() > 11.5) r.drive(25, 25); while (r.distance() < 10.5) r.drive(-25, -25); r.stop(); } }
      var n = 0;
      while (r.color() !== "жасыл" && n++ < 60) {
        if (r.distance_right() > 25) { r.turn_right(90); r.forward(40); }
        else if (r.distance() > 25) r.forward(40);
        else r.turn_left(90);
        center();
      }
    }
  });

  // 9. Жүкті жеткіз
  M.push({
    id: "m09", title: "Жүкті жеткіз", skill: "Қармауыш", par: 20, limit: 60, seeds: [1, 2, 3],
    brief: "Алда қызыл текше тұр, оған дейінгі қашықтық әр жолы басқа. Текшені қарма (grab), көк аймаққа алып кел де, сонда қалдыр (release).",
    learn: "grab() текше қармауыштың алдында, 7 см-ден жақын болса ғана ұстайды. holding() - қолдағы текшенің түсі, бос болса None. Кішкентай нысанаға drive() циклімен жүрсең, дөңгелектердің айырмасынан робот сәл бұрылып кетеді: қашықтықты бір рет өлшеп, forward()-пен жүр, ол бағытты гироскоппен ұстайды.",
    hint: "d = distance()\nforward(d - 3)\ngrab()\nturn(180)\nwhile color() != \"көк\":\n    drive(45, 45)\nforward(14)\nrelease()",
    starter: "from robot import *\n\nprint(distance())\n",
    build: function (seed) {
      var cx = Math.round(lerp(90, 170, rnd(seed, 9)()));
      return { w: 210, h: 110, start: { x: 45, y: 55, th: 0 }, floor: [rect(5, 25, 34, 60, "blue", "қойма")], cubes: [{ x: cx, y: 55, color: "red" }], walls: [] };
    },
    judge: function (sim) {
      var c = sim.world.cubes[0], z = sim.world.floor[0], ok = !c.held && inRect(c.x, c.y, z);
      return { ok: ok, progress: ok ? 1 : c.held ? 0.6 : 0.2, why: ok ? "Текше көк аймақта." : c.held ? "Текше әлі роботтың қолында: release() шақыр." : "Текше көк аймақта емес." };
    },
    solve: function (r) {
      r.forward(r.distance() - 3); r.grab(); r.turn(180);
      while (r.color() !== "көк") r.drive(45, 45);
      r.forward(14); r.release(); r.backward(10);
    }
  });

  // 10. Сұрыптау
  var SORT_X = { red: 50, green: 110, blue: 170 }, SLOT_X = [50, 110, 170];
  M.push({
    id: "m10", title: "Сұрыптау зауыты", skill: "Тізім, сөздік, жоспар", par: 95, limit: 240, seeds: [1, 2, 3],
    brief: "Жоғарғы қатарда үш текше тұр (x = 50, 110, 170 см), түстері әр жолы аралас. Төменгі қатарда үш аймақ: қызыл x = 50, жасыл x = 110, көк x = 170. Әр текшені өз түсіндегі аймаққа жеткіз. Робот ортаңғы жолда (y = 95) x = 110 жерде, жоғары қарап тұр.",
    learn: "Сөздік (dict) түстің атын аймақтың орнына айналдырады: zone = {\"қызыл\": 50, \"жасыл\": 110, \"көк\": 170}. Роботтың қай жерде тұрғанын айнымалыда өзің есептеп отыр. Әр бұрылыстың шамалы қатесі жиналады, сондықтан бағытты бастапқы бағытқа қатысты бер: turn(мақсат - heading()).",
    hint: "zone = {\"қызыл\": 50, \"жасыл\": 110, \"көк\": 170}\nx = 110   # роботтың қазіргі x-і\n\ndef face(angle):   # 0 - жоғары, 90 - оңға, 180 - төмен, -90 - солға\n    d = angle - heading()\n    while d > 180: d -= 360\n    while d < -180: d += 360\n    turn(d)\n\ndef go_x(target):\n    global x\n    face(90 if target > x else -90)\n    forward(abs(target - x))\n    x = target",
    starter: "from robot import *\n\nzone = {\"қызыл\": 50, \"жасыл\": 110, \"көк\": 170}\n",
    build: function (seed) {
      var r = rnd(seed, 10), order = ["red", "green", "blue"];
      for (var i = 2; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = order[i]; order[i] = order[j]; order[j] = t; }
      if (order[0] === "red" && order[1] === "green") order = ["green", "blue", "red"];
      return { w: 220, h: 170, start: { x: 110, y: 95, th: -Math.PI / 2 },
        floor: [rect(32, 128, 36, 34, "red"), rect(92, 128, 36, 34, "green"), rect(152, 128, 36, 34, "blue"), { type: "path", pts: [[20, 95], [200, 95]], width: 0.8, color: "gray" }],
        cubes: SLOT_X.map(function (x, k) { return { x: x, y: 30, color: order[k] }; }), walls: [], data: { order: order } };
    },
    judge: function (sim) {
      var good = 0, zs = sim.world.floor;
      sim.world.cubes.forEach(function (c) { var z = zs[["red", "green", "blue"].indexOf(c.color)]; if (!c.held && inRect(c.x, c.y, z)) good++; });
      return { ok: good === 3, progress: good / 3, why: good === 3 ? "Үш текше де өз орнында." : "Өз аймағындағы текше: " + good + " / 3." };
    },
    solve: function (r) {
      var zone = { "қызыл": 50, "жасыл": 110, "көк": 170 }, x = 110;
      function faceTo(dir) {
        // бұрышты бастапқы бағытқа қатысты есептейміз: қателер жиналмайды
        var a = { up: 0, right: 90, down: 180, left: -90 }[dir], d = a - r.heading();
        while (d > 180) d -= 360;
        while (d < -180) d += 360;
        if (Math.abs(d) > 0.5) r.turn(d);
      }
      function goX(t) { if (Math.abs(t - x) < 1) return; faceTo(t > x ? "right" : "left"); r.forward(Math.abs(t - x)); x = t; }
      [50, 110, 170].forEach(function (sx) {
        goX(sx); faceTo("up");
        var went = r.distance() - 3;
        r.forward(went); r.grab();
        var c = r.holding();
        r.backward(went);
        goX(zone[c]); faceTo("down");
        r.forward(48); r.release(); r.backward(48);
      });
    }
  });

  // 11. Жылдам сызық
  M.push({
    id: "m11", title: "Жылдам сызық", skill: "P-реттегіш", par: 16, limit: 22, seeds: [1, 2, 3],
    brief: "Ирек сызықпен мәреге 22 секундтан тез жет. Сызықтан 12 см-ден алыс кетуге болмайды. Иректің биіктігі мен жиілігі әр жолы басқа.",
    learn: "P-реттегіш: қате = сол - оң. Түзету = k × қате. drive(base + түзету, base - түзету). Қате неғұрлым үлкен болса, бұрылыс соғұрлым күшті: робот тербелмей, жылдам жүреді.",
    hint: "base = 55\nk = 0.7\nwhile color() != \"жасыл\":\n    l, c, r = line()\n    err = l - r\n    drive(base + k * err, base - k * err)",
    starter: "from robot import *\n\nwhile color() != \"жасыл\":\n    l, c, r = line()\n    if l < 50:\n        drive(10, 40)\n    elif r < 50:\n        drive(40, 10)\n    else:\n        drive(40, 40)\n",
    build: function (seed) {
      var r = rnd(seed, 11), A = lerp(12, 20, r()), Pd = lerp(95, 130, r()), pts = [], x;
      for (x = 15; x <= 285; x += 2.5) pts.push([x, 70 + A * Math.sin((x - 15) / Pd * 2 * Math.PI)]);
      var e = pts[pts.length - 1];
      return { w: 310, h: 140, start: { x: 22, y: 70 + A * Math.sin(7 / Pd * 2 * Math.PI), th: Math.atan2(A * 2 * Math.PI / Pd * Math.cos(7 / Pd * 2 * Math.PI), 1) },
        floor: [{ type: "path", pts: pts, width: 2, color: "black" }, rect(e[0] - 4, e[1] - 10, 14, 20, "green", "мәре")], walls: [], data: { pts: pts } };
    },
    step: function (sim, mem) { var d = RB.polyDist(sim.x, sim.y, sim.world.data.pts, false); if (d > 12) mem.off = true; },
    judge: function (sim, mem) {
      var z = sim.world.floor[1], arrived = inRect(sim.x + 6, sim.y, { x: z.x - 6, y: z.y - 4, w: z.w + 14, h: z.h + 8 });
      var ok = arrived && !mem.off;
      return { ok: ok, progress: ok ? 1 : Math.min(0.95, sim.x / 285), why: mem.off ? "Робот сызықтан 12 см-ден алыс кетті." : ok ? "Мәреге " + sim.t.toFixed(1) + " секундта жетті." : "22 секундта мәреге жетпеді: жылдамдықты көбейт, ал тербелісті P-реттегішпен азайт." };
    },
    solve: function (r) { while (r.color() !== "жасыл") { var v = r.line(), err = v[0] - v[2]; r.drive(55 + 0.7 * err, 55 - 0.7 * err); } r.stop(); }
  });

  // 12. Құтқарушы робот (финал)
  M.push({
    id: "m12", title: "Финал: құтқарушы робот", skill: "Бәрі бірге", par: 48, limit: 200, seeds: [1, 2, 3],
    brief: "Сызықпен сұр құтқару аймағына дейін жүр. Аймақтың ішінде сары текше («зардап шегуші») бар, оның орны әр жолы басқа. Оны тауып, қарма да, сызықпен кері қайтып, жасыл старт аймағына жеткізіп қалдыр.",
    learn: "Үлкен есепті кішкене функцияларға бөл: follow_until(түс), scan() - бұрылып, ең жақын нәрсенің бағытын табу, go_back(). Энкодер мен гироскоп - роботтың есі.",
    hint: "def follow_until(stop_color):\n    while color() != stop_color:\n        l, c, r = line()\n        err = l - r\n        drive(35 + 0.5 * err, 35 - 0.5 * err)\n    stop()",
    starter: "from robot import *\n\ndef follow_until(stop_color):\n    pass\n",
    build: function (seed) {
      var r = rnd(seed, 12), pts = [[18, 120]], x;
      for (x = 25; x <= 130; x += 3) pts.push([x, 120 - 20 * Math.sin((x - 25) / 105 * Math.PI)]);
      pts.push([140, 120]); pts.push([150, 120]);
      var cx = Math.round(lerp(180, 230, r())), cy = Math.round(lerp(85, 155, r()));
      return { w: 280, h: 220, start: { x: 34, y: 120 - 20 * Math.sin(9 / 105 * Math.PI), th: Math.atan(-20 * Math.PI / 105 * Math.cos(9 / 105 * Math.PI)) },
        floor: [rect(150, 60, 110, 120, "gray", "құтқару аймағы"), rect(4, 100, 26, 40, "green", "старт"), { type: "path", pts: pts, width: 2, color: "black" }],
        cubes: [{ x: cx, y: cy, color: "yellow" }], walls: [], data: { pts: pts } };
    },
    judge: function (sim) {
      var c = sim.world.cubes[0], z = sim.world.floor[1], ok = !c.held && inRect(c.x, c.y, z);
      return { ok: ok, progress: ok ? 1 : c.held ? 0.7 : (sim.x > 150 ? 0.4 : 0.2), why: ok ? "Зардап шегуші құтқарылды." : c.held ? "Текше қолда, бірақ жасыл аймақта қалдырылмады." : "Текше жасыл аймақта емес." };
    },
    solve: function (r) {
      function follow(stopColor, base) {
        while (r.color() !== stopColor) { var v = r.line(), err = v[0] - v[2]; r.drive(base + 0.5 * err, base - 0.5 * err); }
        r.stop();
      }
      follow("сұр", 35);
      r.forward(8);
      var h0 = r.heading(), best = 999, bestH = h0;
      r.turn(-70);
      while (r.heading() < h0 + 70) { r.drive(8, -8); var d = r.distance(); if (d < best) { best = d; bestH = r.heading(); } }
      r.stop();
      r.turn(bestH - r.heading());
      var went = r.distance() - 3;
      r.forward(went); r.grab();
      r.backward(went);
      r.turn(h0 + 180 - r.heading());
      r.forward(14);
      while (r.color() !== "жасыл") { var v = r.line(), err = v[0] - v[2]; if (v[0] > 80 && v[1] > 80 && v[2] > 80) r.drive(30, 30); else r.drive(35 + 0.5 * err, 35 - 0.5 * err); }
      r.forward(12); r.release(); r.backward(10);
    }
  });

  function stars(res, mission, times) {
    if (!res.every(function (x) { return x.ok; })) return 0;
    var s = 1;
    if (res.every(function (x) { return x.collisions === 0; })) s = 2;
    if (s === 2 && res.every(function (x) { return x.time <= mission.par; })) s = 3;
    return s;
  }

  var api = { list: M, byId: function (id) { for (var i = 0; i < M.length; i++) if (M[i].id === id) return M[i]; return null; }, stars: stars, helpers: { corridor: corridor, stadium: stadium, maze: maze } };
  root.AO17RobotMissions = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof self !== "undefined" ? self : this);
