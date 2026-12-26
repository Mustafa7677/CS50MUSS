/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 Робот полигоны: физика қозғалтқышы (браузерде, Web Worker-де және Node-та бірдей жұмыс істейді).
   Робот - екі дөңгелекті (differential drive) арба, үстінен қарағандағы 2D әлем, өлшем бірлігі - сантиметр.
   - Уақыт қадамы 10 мс. Робот API-ының әр шақыруы (сенсор оқу да) кемінде бір қадам алады: нағыз контроллердегі цикл сияқты,
     сондықтан «while distance() > 10: drive(50, 50)» циклі уақытты өзі алға жылжытады.
   - Моторда инерция бар (τ = 60 мс), әр дөңгелектің диаметрі сәл өзгеше (seed бойынша ±0.8%): ашық циклмен жүрген робот
     бұрылып кетеді, сенсормен басқарылған робот мақсатқа жетеді. Шу мен ауытқу seed-тен шығады, нәтиже қайталанады.
   - Сенсорлар: алдыңғы, сол және оң қашықтық (сәуле), үш сызық сенсоры (шағылу 0-100), түс сенсоры, жинақталатын гироскоп,
     энкодерлер, қармауыш (grab/release).
   window.AO17Robot (браузер, worker) не module.exports (Node). */
(function (root) {
  "use strict";
  var DT = 0.01, VMAX = 40, R = 9, W = 12, TAU = 0.06, FRAME_EVERY = 2;
  var SENSOR_AHEAD = 7, SENSOR_SIDE = 2.2, GRIP_AHEAD = 13, RANGE_MAX = 250;

  // Түстер: ішкі аты -> RGB және қазақша аты (color() қазақша қайтарады)
  var COLORS = {
    white: { rgb: [244, 241, 234], kk: "ақ" },
    black: { rgb: [27, 27, 27], kk: "қара" },
    red: { rgb: [214, 58, 52], kk: "қызыл" },
    green: { rgb: [47, 158, 87], kk: "жасыл" },
    blue: { rgb: [47, 111, 216], kk: "көк" },
    yellow: { rgb: [242, 194, 48], kk: "сары" },
    gray: { rgb: [150, 156, 162], kk: "сұр" }
  };
  function reflOf(name) { var c = (COLORS[name] || COLORS.white).rgb; return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255 * 100; }

  function rng(seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gaussFn(r) { return function () { var u = 1 - r(), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }; }

  // ---------- геометрия ----------
  function segDist(px, py, ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy, t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    var qx = ax + t * dx, qy = ay + t * dy;
    return { d: Math.hypot(px - qx, py - qy), qx: qx, qy: qy };
  }
  function polyDist(px, py, pts, closed) {
    var best = Infinity, n = pts.length, i, m = closed ? n : n - 1;
    for (i = 0; i < m; i++) { var a = pts[i], b = pts[(i + 1) % n], s = segDist(px, py, a[0], a[1], b[0], b[1]); if (s.d < best) best = s.d; }
    return best;
  }
  function inPoly(px, py, pts) {
    var ins = false, i, j;
    for (i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      var xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
      if (((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi) + xi)) ins = !ins;
    }
    return ins;
  }
  function rayHit(ox, oy, dx, dy, ax, ay, bx, by) {
    var ex = bx - ax, ey = by - ay, den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-12) return Infinity;
    var t = ((ax - ox) * ey - (ay - oy) * ex) / den, u = ((ax - ox) * dy - (ay - oy) * dx) / den;
    return t >= 0 && u >= 0 && u <= 1 ? t : Infinity;
  }
  function inShape(s, x, y) {
    switch (s.type) {
      case "rect": return x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h;
      case "circle": return Math.hypot(x - s.cx, y - s.cy) <= s.r;
      case "poly": return inPoly(x, y, s.pts);
      case "path": return polyDist(x, y, s.pts, !!s.closed) <= s.width / 2;
    }
    return false;
  }
  function floorAt(world, x, y) {
    for (var i = world.floor.length - 1; i >= 0; i--) if (inShape(world.floor[i], x, y)) return world.floor[i].color;
    return "white";
  }

  // Әлемді дайындау: шекара қабырғалары, текшелердің бастапқы күйі
  function prepare(world) {
    var w = world.w, h = world.h, walls = (world.walls || []).slice();
    walls.push({ a: [0, 0], b: [w, 0] }, { a: [w, 0], b: [w, h] }, { a: [w, h], b: [0, h] }, { a: [0, h], b: [0, 0] });
    walls.forEach(function (s) { if (s.t == null) s.t = 2; });
    world.allWalls = walls;
    world.floor = world.floor || [];
    world.cubes = (world.cubes || []).map(function (c, i) { return { id: i, x: c.x, y: c.y, s: c.s || 5, color: c.color, held: false }; });
    return world;
  }

  function TimeLimit() { this.name = "RobotTimeLimit"; this.message = "ROBOT_TIME_LIMIT"; }
  TimeLimit.prototype = Object.create(Error.prototype);

  // ---------- симуляция ----------
  function Sim(world, opts) {
    opts = opts || {};
    this.world = prepare(world);
    this.mission = opts.mission || null;
    this.limit = opts.limit || (this.mission && this.mission.limit) || 120;
    var r = rng((opts.seed || 1) * 7919 + 17);
    this.r = r; this.g = gaussFn(r);
    this.bl = 1 + (r() * 2 - 1) * 0.008; this.br = 1 + (r() * 2 - 1) * 0.008;
    this.drift = (r() * 2 - 1) * 0.02;     // гироскоп дрейфі, °/с
    var s = this.world.start;
    this.x = s.x; this.y = s.y; this.th = s.th || 0; this.th0 = this.th;
    this.vl = 0; this.vr = 0; this.tl = 0; this.tr = 0; this.encL = 0; this.encR = 0; this.e0L = 0; this.e0R = 0;
    this.t = 0; this.steps = 0; this.held = -1; this.led = null;
    this.contact = false; this.collisions = 0; this.logs = []; this.frames = []; this.mem = {};
    this.ended = false;
    if (this.mission && this.mission.init) this.mission.init(this, this.mem);
    this.record();
  }
  var P = Sim.prototype;

  P.front = function (ahead, side) {
    var c = Math.cos(this.th), s = Math.sin(this.th);
    // side > 0 - оң жақ (экран координатында y төмен)
    return [this.x + c * ahead - s * side, this.y + s * ahead + c * side];
  };
  P.spot = function (px, py) {       // сызық сенсорының дағы: 9 нүктенің орташа шағылуы
    var sum = 0, k, rr = 1.1;
    sum += reflOf(floorAt(this.world, px, py));
    for (k = 0; k < 8; k++) { var a = k * Math.PI / 4; sum += reflOf(floorAt(this.world, px + Math.cos(a) * rr, py + Math.sin(a) * rr)); }
    return sum / 9;
  };
  P.lineRaw = function () {
    var L = this.front(SENSOR_AHEAD, -SENSOR_SIDE), C = this.front(SENSOR_AHEAD, 0), Rr = this.front(SENSOR_AHEAD, SENSOR_SIDE);
    return [this.spot(L[0], L[1]), this.spot(C[0], C[1]), this.spot(Rr[0], Rr[1])];
  };
  P.ray = function (angle, fromFront) {
    var a = this.th + angle, dx = Math.cos(a), dy = Math.sin(a);
    var o = fromFront ? [this.x + dx * R, this.y + dy * R] : [this.x + dx * R, this.y + dy * R];
    var best = RANGE_MAX, i, walls = this.world.allWalls;
    for (i = 0; i < walls.length; i++) {
      var wl = walls[i], d = rayHit(o[0], o[1], dx, dy, wl.a[0], wl.a[1], wl.b[0], wl.b[1]);
      if (d < Infinity) { d -= wl.t / 2; if (d < best) best = d; }
    }
    var cubes = this.world.cubes;
    for (i = 0; i < cubes.length; i++) {
      var cb = cubes[i]; if (cb.held) continue;
      var h = cb.s / 2, x0 = cb.x - h, x1 = cb.x + h, y0 = cb.y - h, y1 = cb.y + h;
      var e = [[x0, y0, x1, y0], [x1, y0, x1, y1], [x1, y1, x0, y1], [x0, y1, x0, y0]];
      for (var j = 0; j < 4; j++) { var dd = rayHit(o[0], o[1], dx, dy, e[j][0], e[j][1], e[j][2], e[j][3]); if (dd < best) best = dd; }
    }
    return Math.max(0, best);
  };
  P.gyro = function () { return (this.th - this.th0) * 180 / Math.PI + this.drift * this.t; };

  P.collide = function () {
    var walls = this.world.allWalls, hit = false, i, it;
    for (it = 0; it < 3; it++) {
      for (i = 0; i < walls.length; i++) {
        var wl = walls[i], s = segDist(this.x, this.y, wl.a[0], wl.a[1], wl.b[0], wl.b[1]), need = R + wl.t / 2;
        if (s.d < need) {
          var nx = s.d ? (this.x - s.qx) / s.d : 1, ny = s.d ? (this.y - s.qy) / s.d : 0;
          this.x += nx * (need - s.d); this.y += ny * (need - s.d); hit = true;
        }
      }
    }
    // текшелерді итеру
    var cubes = this.world.cubes;
    for (i = 0; i < cubes.length; i++) {
      var cb = cubes[i]; if (cb.held) continue;
      var cr = cb.s * 0.6, d = Math.hypot(cb.x - this.x, cb.y - this.y), need2 = R + cr;
      if (d < need2) {
        var ux = d ? (cb.x - this.x) / d : 1, uy = d ? (cb.y - this.y) / d : 0, pen = need2 - d;
        cb.x += ux * pen; cb.y += uy * pen;
        for (var k = 0; k < walls.length; k++) {
          var w2 = walls[k], s2 = segDist(cb.x, cb.y, w2.a[0], w2.a[1], w2.b[0], w2.b[1]), nd = cr + w2.t / 2;
          if (s2.d < nd) {
            var mx = s2.d ? (cb.x - s2.qx) / s2.d : 1, my = s2.d ? (cb.y - s2.qy) / s2.d : 0;
            cb.x += mx * (nd - s2.d); cb.y += my * (nd - s2.d);
          }
        }
        d = Math.hypot(cb.x - this.x, cb.y - this.y);
        if (d < need2) { this.x -= ux * (need2 - d); this.y -= uy * (need2 - d); }
      }
    }
    if (hit && !this.contact) this.collisions++;
    this.contact = hit;
  };

  P.record = function () {
    var ln = this.lineRaw();
    var f = { t: this.t, x: this.x, y: this.y, th: this.th, led: this.led, held: this.held, c: this.contact ? 1 : 0,
      d: this.ray(0, true), l: ln[0], m: ln[1], r: ln[2], h: this.gyro() };
    if (this.world.cubes.length) f.cubes = this.world.cubes.map(function (c) { return [c.x, c.y]; });
    this.frames.push(f);
  };

  P.step = function () {
    if (this.t >= this.limit) { this.ended = true; throw new TimeLimit(); }
    var k = 1 - Math.exp(-DT / TAU);
    this.vl += (this.tl - this.vl) * k; this.vr += (this.tr - this.vr) * k;
    var gl = this.vl * this.bl * (1 + this.g() * 0.004), gr = this.vr * this.br * (1 + this.g() * 0.004);
    var v = (gl + gr) / 2, w = (gl - gr) / W, mid = this.th + w * DT / 2;
    this.x += v * Math.cos(mid) * DT; this.y += v * Math.sin(mid) * DT; this.th += w * DT;
    this.encL += this.vl * DT; this.encR += this.vr * DT;
    this.collide();
    if (this.held >= 0) { var c = this.world.cubes[this.held], p = this.front(GRIP_AHEAD, 0); c.x = p[0]; c.y = p[1]; }
    this.t = Math.round((this.t + DT) * 1000) / 1000; this.steps++;
    if (this.mission && this.mission.step) this.mission.step(this, this.mem);
    if (this.steps % FRAME_EVERY === 0) this.record();
  };
  P.ticks = function (n) { for (var i = 0; i < n; i++) this.step(); };

  function clamp(v, lo, hi) { v = Number(v); if (!isFinite(v)) v = 0; return v < lo ? lo : v > hi ? hi : v; }
  function num(v, name) { var n = Number(v); if (!isFinite(n)) throw new TypeError(name + ": сан керек"); return n; }

  // ---------- оқушыға арналған API (Python-нан да осы шақырылады) ----------
  P.drive = function (l, r) { this.tl = clamp(l, -100, 100) / 100 * VMAX; this.tr = clamp(r, -100, 100) / 100 * VMAX; this.step(); };
  P.stop = function () { this.tl = 0; this.tr = 0; this.step(); };
  P.wait = function (s) { var n = Math.max(1, Math.round(num(s, "wait") / DT)); this.ticks(n); };
  P.settle = function () { this.tl = 0; this.tr = 0; for (var i = 0; i < 40; i++) { this.step(); if (Math.abs(this.vl) < 0.2 && Math.abs(this.vr) < 0.2 && i > 5) break; } };
  P.forward = function (cm, speed) {
    cm = num(cm, "forward"); speed = speed == null ? 50 : clamp(Math.abs(speed), 5, 100);
    var dir = cm < 0 ? -1 : 1, goal = Math.abs(cm), e0 = (this.encL + this.encR) / 2, h0 = this.gyro();
    while (true) {
      var done = Math.abs((this.encL + this.encR) / 2 - e0), rest = goal - done;
      if (rest <= 0.15) break;
      var sp = Math.min(speed, Math.max(12, rest * 5)), corr = (this.gyro() - h0) * 1.6 * dir;
      this.tl = dir * clamp(sp - corr, -100, 100) / 100 * VMAX; this.tr = dir * clamp(sp + corr, -100, 100) / 100 * VMAX;
      this.step();
    }
    this.settle();
  };
  P.backward = function (cm, speed) { this.forward(-num(cm, "backward"), speed); };
  P.turn = function (deg, speed) {
    deg = num(deg, "turn"); speed = speed == null ? 40 : clamp(Math.abs(speed), 5, 100);
    var target = this.gyro() + deg, n = 0;
    while (true) {
      var e = target - this.gyro();
      if (Math.abs(e) < 0.35 && Math.abs(this.vl) < 0.6 && Math.abs(this.vr) < 0.6) break;
      var sp = Math.abs(e) < 0.35 ? 0 : clamp(e * 1.2, -speed, speed);
      if (sp && Math.abs(sp) < 4) sp = sp < 0 ? -4 : 4;
      this.tl = sp / 100 * VMAX; this.tr = -sp / 100 * VMAX;
      this.step();
      if (++n > 3000) break;
    }
    this.settle();
  };
  P.turnRight = function (deg, speed) { this.turn(Math.abs(num(deg == null ? 90 : deg, "turn_right")), speed); };
  P.turnLeft = function (deg, speed) { this.turn(-Math.abs(num(deg == null ? 90 : deg, "turn_left")), speed); };
  P.distance = function () { this.step(); return Math.round((this.ray(0, true) + this.g() * 0.4) * 10) / 10; };
  P.distanceLeft = function () { this.step(); return Math.round((this.ray(-Math.PI / 2, true) + this.g() * 0.4) * 10) / 10; };
  P.distanceRight = function () { this.step(); return Math.round((this.ray(Math.PI / 2, true) + this.g() * 0.4) * 10) / 10; };
  P.line = function () {
    this.step(); var g = this.g, v = this.lineRaw();
    return v.map(function (x) { return Math.max(0, Math.min(100, Math.round(x + g() * 1.5))); });
  };
  P.color = function () { this.step(); var p = this.front(SENSOR_AHEAD, 0); return COLORS[floorAt(this.world, p[0], p[1])].kk; };
  P.heading = function () { this.step(); return Math.round((this.gyro() + this.g() * 0.15) * 10) / 10; };
  P.encoders = function () { this.step(); return [Math.round((this.encL - this.e0L) * 10) / 10, Math.round((this.encR - this.e0R) * 10) / 10]; };
  P.resetEncoders = function () { this.e0L = this.encL; this.e0R = this.encR; this.step(); };
  P.grab = function () {
    this.tl = 0; this.tr = 0; this.ticks(25);
    if (this.held >= 0) return true;
    var cubes = this.world.cubes, best = -1, bd = 1e9, c = Math.cos(this.th), s = Math.sin(this.th);
    for (var i = 0; i < cubes.length; i++) {
      var cb = cubes[i], rx = cb.x - this.x, ry = cb.y - this.y, along = rx * c + ry * s, side = -rx * s + ry * c;
      var gap = along - R - cb.s / 2;
      if (gap <= 7 && gap >= -3 && Math.abs(side) <= 6 && Math.hypot(rx, ry) < bd) { bd = Math.hypot(rx, ry); best = i; }
    }
    if (best < 0) return false;
    this.held = best; cubes[best].held = true; this.ticks(15); return true;
  };
  P.release = function () {
    this.tl = 0; this.tr = 0; this.ticks(20);
    if (this.held < 0) return false;
    this.world.cubes[this.held].held = false; this.held = -1; this.ticks(10); return true;
  };
  P.holding = function () { this.step(); return this.held >= 0 ? COLORS[this.world.cubes[this.held].color].kk : null; };
  P.time = function () { return Math.round(this.t * 100) / 100; };
  P.say = function (text) { this.log(String(text)); this.step(); };
  P.setLed = function (c) { this.led = String(c); this.step(); };
  P.log = function (text) {
    var self = this;
    String(text).split("\n").forEach(function (ln, i, arr) { if (i === arr.length - 1 && ln === "") return; self.logs.push({ t: self.t, s: ln }); });
  };

  // Бағдарлама біткенде: моторлар тоқтайды, робот тынады, сосын бағалау
  P.finish = function () {
    try { this.settle(); } catch (e) { if (!(e instanceof TimeLimit)) throw e; }
    if (this.frames.length && this.frames[this.frames.length - 1].t !== this.t) this.record();
    this.ended = true;
    return this.judge();
  };
  P.judge = function () {
    var res = this.mission && this.mission.judge ? this.mission.judge(this, this.mem) : { ok: true, why: "" };
    res.time = this.t; res.collisions = this.collisions;
    return res;
  };

  // Оқушының бағдарламасы үшін функциялар (JS тесттері мен Python көпірі осыны қолданады)
  P.api = function () {
    var s = this;
    return {
      drive: function (l, r) { s.drive(l, r); }, stop: function () { s.stop(); }, wait: function (t) { s.wait(t); },
      forward: function (cm, sp) { s.forward(cm, sp); }, backward: function (cm, sp) { s.backward(cm, sp); },
      turn: function (d, sp) { s.turn(d, sp); }, turn_left: function (d, sp) { s.turnLeft(d, sp); }, turn_right: function (d, sp) { s.turnRight(d, sp); },
      distance: function () { return s.distance(); }, distance_left: function () { return s.distanceLeft(); }, distance_right: function () { return s.distanceRight(); },
      line: function () { return s.line(); }, color: function () { return s.color(); }, heading: function () { return s.heading(); },
      encoders: function () { return s.encoders(); }, reset_encoders: function () { s.resetEncoders(); },
      grab: function () { return s.grab(); }, release: function () { return s.release(); }, holding: function () { return s.holding(); },
      time: function () { return s.time(); }, say: function (x) { s.say(x); }, led: function (c) { s.setLed(c); }
    };
  };

  // JS-пен жазылған бағдарламаны іске қосу (тесттер мен эталон шешімдер үшін)
  function runJs(mission, seed, program) {
    var world = mission.build(seed), sim = new Sim(world, { mission: mission, seed: seed, limit: mission.limit });
    var err = null;
    try { program(sim.api(), sim); } catch (e) { if (!(e instanceof TimeLimit)) err = e; }
    var res = sim.finish();
    if (err) { res.ok = false; res.why = "Қате: " + err.message; }
    res.sim = sim;
    return res;
  }

  var api = { Sim: Sim, TimeLimit: TimeLimit, COLORS: COLORS, reflOf: reflOf, floorAt: floorAt, inShape: inShape, polyDist: polyDist, segDist: segDist,
    rng: rng, runJs: runJs, DT: DT, R: R, W: W, VMAX: VMAX, SENSOR_AHEAD: SENSOR_AHEAD, SENSOR_SIDE: SENSOR_SIDE, GRIP_AHEAD: GRIP_AHEAD };
  root.AO17Robot = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof self !== "undefined" ? self : this);
