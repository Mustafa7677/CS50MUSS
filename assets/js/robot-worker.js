/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 Робот полигоны: оқушының Python бағдарламасын Web Worker ішінде орындайды.
   Python (Pyodide) мен физика қозғалтқышы бір жерде, синхронды: drive(), distance() т.б. шақырылған сайын симуляция
   алға жылжиды да, барлық кадр жазылады. Бет кадрларды кейін анимация ретінде көрсетеді, сондықтан бағдарлама
   нақты уақыттан әлдеқайда тез орындалады, ал нәтиже әр жолы бірдей (seed). Шексіз циклды бет worker-ді тоқтатып ұстайды.
   Хабарлама: { cmd: "run", id, mission, seeds, code } -> { type: "seed", ... } әр нұсқаға, соңында { type: "done" }. */
/* global importScripts, loadPyodide, AO17Robot, AO17RobotMissions */
"use strict";
var NODE = typeof importScripts === "undefined";
if (NODE) { global.AO17Robot = require("./robot-sim.js"); global.AO17RobotMissions = require("./robot-missions.js"); }
else importScripts("robot-sim.js", "robot-missions.js");

var SOURCES = ["https://cdn.jsdelivr.net/pyodide/v0.26.4/full/", "https://cdn.jsdelivr.net/npm/pyodide@0.26.4/", "https://unpkg.com/pyodide@0.26.4/"];
var py = null, booting = null, cur = null;

var BRIDGE = {
  drive: function (l, r) { cur.drive(l, r); }, stop: function () { cur.stop(); }, wait: function (s) { cur.wait(s); },
  forward: function (cm, sp) { cur.forward(cm, sp); }, backward: function (cm, sp) { cur.backward(cm, sp); },
  turn: function (d, sp) { cur.turn(d, sp); }, turn_left: function (d, sp) { cur.turnLeft(d, sp); }, turn_right: function (d, sp) { cur.turnRight(d, sp); },
  distance: function () { return cur.distance(); }, distance_left: function () { return cur.distanceLeft(); }, distance_right: function () { return cur.distanceRight(); },
  line: function () { return cur.line(); }, color: function () { return cur.color(); }, heading: function () { return cur.heading(); },
  encoders: function () { return cur.encoders(); }, reset_encoders: function () { cur.resetEncoders(); },
  grab: function () { return cur.grab(); }, release: function () { return cur.release(); }, holding: function () { return cur.holding(); },
  time: function () { return cur.time(); }, say: function (x) { cur.say(x); }, led: function (c) { cur.setLed(c); }
};

// robot модулі: Python жағындағы жұқа қабат (сандарды тексереді, JS тізімін Python кортежіне айналдырады)
var ROBOT_PY = [
  "import sys, types, _rb",
  "m = types.ModuleType('robot')",
  "def _n(v, name):",
  "    if isinstance(v, bool) or not isinstance(v, (int, float)):",
  "        raise TypeError(name + '() сан күтеді, ал берілгені: ' + repr(v))",
  "    return float(v)",
  "def drive(left, right): _rb.drive(_n(left, 'drive'), _n(right, 'drive'))",
  "def stop(): _rb.stop()",
  "def wait(seconds): _rb.wait(_n(seconds, 'wait'))",
  "def forward(cm, speed=50): _rb.forward(_n(cm, 'forward'), _n(speed, 'forward'))",
  "def backward(cm, speed=50): _rb.backward(_n(cm, 'backward'), _n(speed, 'backward'))",
  "def turn(degrees, speed=40): _rb.turn(_n(degrees, 'turn'), _n(speed, 'turn'))",
  "def turn_left(degrees=90, speed=40): _rb.turn_left(_n(degrees, 'turn_left'), _n(speed, 'turn_left'))",
  "def turn_right(degrees=90, speed=40): _rb.turn_right(_n(degrees, 'turn_right'), _n(speed, 'turn_right'))",
  "def distance(): return _rb.distance()",
  "def distance_left(): return _rb.distance_left()",
  "def distance_right(): return _rb.distance_right()",
  "def line(): return tuple(_rb.line().to_py())",
  "def color(): return str(_rb.color())",
  "def heading(): return _rb.heading()",
  "def encoders(): return tuple(_rb.encoders().to_py())",
  "def reset_encoders(): _rb.reset_encoders()",
  "def grab(): return bool(_rb.grab())",
  "def release(): return bool(_rb.release())",
  "def holding():",
  "    v = _rb.holding()",
  "    return None if v is None else str(v)",
  "def time(): return _rb.time()",
  "def say(*args): _rb.say(' '.join(str(a) for a in args))",
  "def led(color): _rb.led(str(color))",
  "__all__ = ['drive','stop','wait','forward','backward','turn','turn_left','turn_right','distance','distance_left','distance_right','line','color','heading','encoders','reset_encoders','grab','release','holding','time','say','led']",
  "for _k in __all__: setattr(m, _k, globals()[_k])",
  "m.__all__ = __all__",
  "sys.modules['robot'] = m"
].join("\n");

// Node тесттері: дайын Pyodide-ты беріп, сол көпірді қолдану
function attach(pyodide) {
  py = pyodide;
  py.registerJsModule("_rb", BRIDGE);
  py.setStdout({ batched: function (s) { if (cur) cur.log(s); } });
  py.setStderr({ batched: function (s) { if (cur) cur.log(s); } });
  py.runPython(ROBOT_PY);
  booting = Promise.resolve(py);
  return py;
}

function boot() {
  if (booting) return booting;
  booting = (async function () {
    var last = null;
    for (var i = 0; i < SOURCES.length; i++) {
      try {
        importScripts(SOURCES[i] + "pyodide.js");
        return attach(await loadPyodide({ indexURL: SOURCES[i] }));
      } catch (e) { last = e; }
    }
    booting = null;
    throw last || new Error("Python жүктелмеді");
  })();
  return booting;
}

var API_NAMES = ["drive", "stop", "wait", "forward", "backward", "turn", "turn_left", "turn_right", "distance", "distance_left", "distance_right", "line", "color", "heading", "encoders", "reset_encoders", "grab", "release", "holding", "time", "say", "led", "print", "range", "while", "for", "if", "elif", "else", "True", "False", "None", "break", "def", "return", "abs", "round", "len"];
function lev(a, b) {
  var m = a.length, n = b.length, d = [], i, j;
  for (i = 0; i <= m; i++) { d.push([i]); }
  for (j = 1; j <= n; j++) d[0][j] = j;
  for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}
function explain(e) {
  var msg = String((e && e.message) || e), lines = msg.trim().split("\n"), lastLine = lines[lines.length - 1] || msg;
  var ln = null, re = /File "<exec>", line (\d+)/g, mm;
  while ((mm = re.exec(msg))) ln = +mm[1];
  var type = (e && e.type) || (lastLine.match(/^(\w+(?:Error|Exception)?)\b/) || [])[1] || "Қате";
  var kk = lastLine, m;
  if ((m = lastLine.match(/NameError: name '([^']+)' is not defined/))) {
    var name = m[1], best = null, bd = 3;
    API_NAMES.forEach(function (a) { var d = lev(name, a); if (d < bd) { bd = d; best = a; } });
    kk = "«" + name + "» деген ат анықталмаған." + (best ? " Мүмкін, " + best + " деп жазғың келген шығар?" : " Айнымалыны алдымен мән беріп жаса, ал функцияны from robot import * арқылы қос.");
  } else if (/IndentationError/.test(lastLine)) kk = "Шегініс қатесі: бір блоктың жолдары бірдей шегіністе болуы керек (әдетте 4 бос орын).";
  else if (/SyntaxError/.test(lastLine)) kk = "Синтаксис қатесі: жақшаны, тырнақшаны, if/while/for/def соңындағы қос нүктені (:) тексер.";
  else if (/ZeroDivisionError/.test(lastLine)) kk = "Нөлге бөлуге болмайды.";
  else if ((m = lastLine.match(/TypeError: (.*)/))) kk = "Түр қатесі: " + m[1];
  else if (/KeyError/.test(lastLine)) kk = "Сөздікте мұндай кілт жоқ: " + lastLine.replace(/^KeyError:\s*/, "");
  else if (/RecursionError/.test(lastLine)) kk = "Функция өзін-өзі шексіз шақырып жатыр.";
  return { type: type, line: ln, text: kk, raw: lastLine };
}

async function runOne(mission, seed, code, withFrames) {
  var world = mission.build(seed), sim = new AO17Robot.Sim(world, { mission: mission, seed: seed, limit: mission.limit });
  cur = sim;
  var error = null, timeUp = false;
  try {
    var g = py.globals.get("dict")();
    py.runPython(code, { globals: g });
    g.destroy();
  } catch (e) {
    if (sim.ended || /ROBOT_TIME_LIMIT/.test(String(e && e.message))) timeUp = true;
    else error = explain(e);
  }
  var res = sim.finish();
  cur = null;
  if (error) { res.ok = false; res.why = "Бағдарламада қате бар, сондықтан робот тоқтады."; }
  if (timeUp && !res.ok) res.why = "Уақыт бітті (" + mission.limit + " с). " + res.why;
  return { seed: seed, ok: !!res.ok, why: res.why, progress: res.progress || 0, time: res.time, collisions: res.collisions, error: error, timeUp: timeUp,
    logs: sim.logs, frames: withFrames ? sim.frames : null };
}

if (NODE) module.exports = { attach: attach, runOne: runOne, explain: explain };
else self.onmessage = async function (ev) {
  var d = ev.data || {};
  if (d.cmd === "boot") { try { await boot(); self.postMessage({ type: "ready" }); } catch (e) { self.postMessage({ type: "fail", text: String(e && e.message || e) }); } return; }
  if (d.cmd !== "run") return;
  try { await boot(); } catch (e) { self.postMessage({ type: "fail", id: d.id, text: "Python жүктелмеді: интернетті тексеріп, бетті қайта аш." }); return; }
  self.postMessage({ type: "ready", id: d.id });
  var mission = AO17RobotMissions.byId(d.mission);
  if (!mission) { self.postMessage({ type: "fail", id: d.id, text: "Миссия табылмады" }); return; }
  for (var i = 0; i < d.seeds.length; i++) {
    var r = await runOne(mission, d.seeds[i], String(d.code || ""), true);
    r.type = "seed"; r.id = d.id; r.index = i;
    self.postMessage(r);
    if (r.error) break;     // синтаксис не ат қатесі барлық нұсқада бірдей болады
  }
  self.postMessage({ type: "done", id: d.id });
};
