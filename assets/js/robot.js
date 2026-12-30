/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 Робот полигоны: бет (robot.html). Миссия тізімі, Python редакторы, полигонның суреті мен анимациясы,
   уақыт сызығы, телеметрия графигі, нәтиже мен жұлдыздар. Бағдарлама robot-worker.js ішінде орындалады. */
(function () {
  "use strict";
  var RB = window.AO17Robot, MS = window.AO17RobotMissions;
  var root = document.querySelector(".rb");
  if (!root || !RB || !MS) return;
  var $ = function (s) { return root.querySelector(s); };
  var KEY = "ao17:robot:v1";
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  var store = load(); store.stars = store.stars || {}; store.code = store.code || {};
  function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* жеке режим */ } }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  var els = {
    list: $("[data-rb-list]"), num: $("[data-rb-num]"), title: $("[data-rb-title]"), skill: $("[data-rb-skill]"), brief: $("[data-rb-brief]"),
    learn: $("[data-rb-learn]"), code: $("[data-rb-code]"), run: $("[data-rb-run]"), check: $("[data-rb-check]"), stop: $("[data-rb-stop]"),
    reset: $("[data-rb-reset]"), hint: $("[data-rb-hint]"), hintbox: $("[data-rb-hintbox]"), seeds: $("[data-rb-seeds]"), speed: $("[data-rb-speed]"),
    canvas: $("[data-rb-canvas]"), play: $("[data-rb-play]"), scrub: $("[data-rb-scrub]"), clock: $("[data-rb-clock]"), tele: $("[data-rb-tele]"),
    chart: $("[data-rb-chart]"), result: $("[data-rb-result]"), out: $("[data-rb-console]")
  };
  var ed = window.AO17Editor ? window.AO17Editor.attach(els.code, { onRun: function () { run(false); }, onInput: function () { store.code[mission.id] = els.code.value; save(); } }) : null;
  if (!ed) els.code.addEventListener("input", function () { store.code[mission.id] = els.code.value; save(); });

  var mission = null, seedIdx = 0, world = null, frames = null, logs = [], playT = 0, playing = false, lastTs = 0, runId = 0, runs = {}, collAt = [];

  // ---------- миссия тізімі ----------
  function starText(n) { return "★★★".slice(0, n) + "☆☆☆".slice(0, 3 - n); }
  function renderList() {
    els.list.innerHTML = MS.list.map(function (m, i) {
      var s = store.stars[m.id] || 0;
      return '<li><button type="button" class="rb-card' + (s ? " done" : "") + '" data-id="' + m.id + '"' + (mission && mission.id === m.id ? ' aria-current="true"' : "") + '>' +
        '<span class="rb-cn">' + (i + 1) + '</span><span class="rb-ct"><b>' + esc(m.title) + '</b><small>' + esc(m.skill) + '</small></span>' +
        '<span class="rb-cs" aria-label="' + s + ' жұлдыз">' + starText(s) + '</span></button></li>';
    }).join("");
  }
  els.list.addEventListener("click", function (e) { var b = e.target.closest("[data-id]"); if (b) { open(b.dataset.id); history.replaceState(null, "", "#" + b.dataset.id); els.title.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" }); } });

  function open(id) {
    var m = MS.byId(id) || MS.list[0];
    stopRun();
    mission = m; seedIdx = 0; store.last = m.id; save();
    var i = MS.list.indexOf(m);
    els.num.textContent = (i + 1) + "/" + MS.list.length;
    els.title.textContent = m.title; els.skill.textContent = m.skill;
    els.brief.textContent = m.brief; els.learn.textContent = m.learn;
    els.hint.textContent = m.hint; els.hintbox.open = false;
    els.code.value = store.code[m.id] != null ? store.code[m.id] : m.starter;
    if (ed) { ed.refresh(); ed.mark(0); }
    els.seeds.innerHTML = m.seeds.map(function (s, k) { return '<button type="button" data-k="' + k + '" aria-pressed="' + (k === 0) + '">Нұсқа ' + (k + 1) + "</button>"; }).join("");
    els.result.innerHTML = '<p class="rb-par">Уақыт шегі: ' + m.limit + " с. ★★★ үшін: " + m.par + " секундтан тез, соқтығыссыз, барлық " + m.seeds.length + " нұсқада.</p>";
    els.out.textContent = "";
    renderList(); preview();
  }
  els.seeds.addEventListener("click", function (e) {
    var b = e.target.closest("[data-k]"); if (!b) return;
    seedIdx = +b.dataset.k;
    els.seeds.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
    var r = runs.last && runs.last.results[seedIdx];
    if (r && r.frames && runs.last.mission === mission.id) show(r); else preview();
  });
  els.reset.addEventListener("click", function () {
    if (els.code.value !== mission.starter && !confirm("Кодты бастапқы күйге қайтару керек пе? Өзгерістерің өшеді.")) return;
    els.code.value = mission.starter; delete store.code[mission.id]; save(); if (ed) ed.refresh();
  });

  function preview() {
    world = mission.build(mission.seeds[seedIdx]);
    var sim = new RB.Sim(world, { seed: mission.seeds[seedIdx], mission: null });
    frames = sim.frames; logs = []; playT = 0; collAt = [];
    world = sim.world;
    setTimeline(false); draw();
  }

  // ---------- worker ----------
  var worker = null, ready = false, watchdog = 0, booting = false;
  function getWorker() {
    if (worker) return worker;
    worker = new Worker("assets/js/robot-worker.js");
    ready = false;
    worker.onmessage = onMsg;
    worker.onerror = function (e) { fail("Python іске қосылмады: " + (e.message || "белгісіз қате")); };
    return worker;
  }
  function warm() { if (!worker && !booting) { booting = true; getWorker().postMessage({ cmd: "boot" }); } }
  els.code.addEventListener("focus", warm);

  function busy(on) {
    els.run.disabled = on; els.check.disabled = on; els.stop.hidden = !on;
    els.list.querySelectorAll("button").forEach(function (b) { b.disabled = on; });
  }
  function run(all) {
    if (runs.active) return;
    var id = ++runId, seeds = all ? mission.seeds.slice() : [mission.seeds[seedIdx]];
    runs.active = { id: id, all: all, mission: mission.id, seeds: seeds, results: [], start: Date.now() };
    busy(true); pause();
    if (ed) ed.mark(0);
    els.out.textContent = "";
    els.result.innerHTML = '<p class="rb-wait">' + (ready ? "Бағдарлама орындалып жатыр..." : "Python жүктелуде (бірінші рет шамамен 10 секунд)...") + "</p>";
    getWorker().postMessage({ cmd: "run", id: id, mission: mission.id, seeds: seeds, code: els.code.value });
    arm();
  }
  function arm() {
    clearTimeout(watchdog);
    watchdog = setTimeout(function () {
      if (!runs.active) return;
      if (!ready) { arm(); return; }
      // робот командасы жоқ Python цикл (мысалы, while True: pass) уақытты алға жылжытпайды
      worker.terminate(); worker = null; ready = false; booting = false;
      var a = runs.active; runs.active = null; busy(false);
      els.result.innerHTML = '<p class="rb-bad">Бағдарлама 15 секундта бітпеді. Ішінде робот командасы жоқ шексіз цикл болуы мүмкін (мысалы, <code>while True:</code> ішінде тек есептеу). Циклдің ішінде сенсорды оқы не drive/wait шақыр.</p>';
      if (a.results.length) finishRun(a);
    }, 15000);
  }
  function stopRun() {
    if (!runs.active) return;
    clearTimeout(watchdog);
    if (worker) { worker.terminate(); worker = null; ready = false; booting = false; }
    runs.active = null; busy(false);
  }
  els.stop.addEventListener("click", function () { stopRun(); els.result.innerHTML = '<p class="rb-wait">Тоқтатылды.</p>'; });
  els.run.addEventListener("click", function () { run(false); });
  els.check.addEventListener("click", function () { run(true); });

  function fail(text) {
    clearTimeout(watchdog);
    if (worker) { worker.terminate(); worker = null; }
    ready = false; booting = false;
    runs.active = null; busy(false);
    els.result.innerHTML = '<p class="rb-bad">' + esc(text) + "</p>";
  }
  function onMsg(e) {
    var d = e.data || {};
    if (d.type === "ready") { ready = true; booting = false; if (runs.active) { els.result.innerHTML = '<p class="rb-wait">Бағдарлама орындалып жатыр...</p>'; arm(); } return; }
    if (d.type === "fail") { if (d.id == null && !runs.active) { worker = null; booting = false; return; } fail(d.text); return; }
    var a = runs.active; if (!a || d.id !== a.id) return;
    if (d.type === "seed") {
      a.results.push(d); arm();
      if (a.results.length === 1) { seedIdx = mission.seeds.indexOf(d.seed); markSeed(); show(d, true); }
      renderResult(a, false);
    }
    if (d.type === "done") { clearTimeout(watchdog); runs.active = null; busy(false); finishRun(a); }
  }
  function markSeed() { els.seeds.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", String(+x.dataset.k === seedIdx)); }); }

  function finishRun(a) {
    runs.last = a;
    renderResult(a, true);
    var err = a.results.filter(function (r) { return r.error; })[0];
    if (err && err.error.line && ed) ed.mark(err.error.line, true);
    if (a.all && a.results.length === a.seeds.length && !err) {
      var s = MS.stars(a.results, mission);
      if (s > (store.stars[mission.id] || 0)) { store.stars[mission.id] = s; save(); renderList(); }
      if (s && window.CS50KZ && window.CS50KZ.celebrate) try { window.CS50KZ.celebrate(); } catch (e) { /* міндетті емес */ }
      // бірінші сәтсіз нұсқаны көрсетеміз: қатені сол жерден іздеу оңай
      var bad = a.results.filter(function (r) { return !r.ok; })[0];
      if (bad && bad !== a.results[0]) { seedIdx = mission.seeds.indexOf(bad.seed); markSeed(); show(bad, true); }
    }
  }
  function renderResult(a, done) {
    var html = "", rs = a.results;
    var err = rs.filter(function (r) { return r.error; })[0];
    if (err) {
      html += '<p class="rb-bad"><b>' + esc(err.error.type) + (err.error.line ? " (" + err.error.line + "-жол)" : "") + ":</b> " + esc(err.error.text) + "</p>";
      if (err.error.raw && err.error.raw !== err.error.text) html += '<p class="rb-raw">Python: <code>' + esc(err.error.raw) + "</code></p>";
    }
    html += '<ul class="rb-seedres">' + rs.map(function (r) {
      return '<li class="' + (r.ok ? "ok" : "bad") + '"><b>Нұсқа ' + (mission.seeds.indexOf(r.seed) + 1) + ":</b> " + (r.ok ? "өтті" : "өтпеді") + ". " + esc(r.why) +
        ' <span class="rb-meta">' + r.time.toFixed(1).replace(".", ",") + " с" + (r.collisions ? ", соқтығыс: " + r.collisions : "") + "</span></li>";
    }).join("") + "</ul>";
    if (done && a.all && rs.length === a.seeds.length && !err) {
      var s = MS.stars(rs, mission);
      if (s) {
        var next = MS.list[MS.list.indexOf(mission) + 1];
        html = '<p class="rb-win"><span class="rb-bigstars" aria-hidden="true">' + starText(s) + "</span> Миссия орындалды: " + s + " жұлдыз." +
          (s < 3 ? (s === 1 ? " ★★ үшін соқтығыссыз өт." : " ★★★ үшін әр нұсқада " + mission.par + " секундтан тез өт.") : " Керемет!") + "</p>" + html +
          (next ? '<p><button type="button" class="btn secondary" data-next="' + next.id + '">Келесі миссия: ' + esc(next.title) + "</button></p>" : "<p>Бұл - соңғы миссия. Барлық миссияны ★★★-ке жеткізіп көр!</p>");
      } else html = '<p class="rb-bad">Барлық нұсқада өтпеді: бағдарлама кейбір нұсқада ғана жұмыс істейді. Сенсорды қолдан, сандарды жаттама.</p>' + html;
    } else if (done && !a.all && rs.length && rs[0].ok && !err) {
      html += '<p class="rb-note">Бұл нұсқада өтті. Енді «Тексеру: барлық нұсқа» батырмасын бас: жұлдыз тек сонда беріледі.</p>';
    }
    els.result.innerHTML = html;
  }
  els.result.addEventListener("click", function (e) { var b = e.target.closest("[data-next]"); if (b) { open(b.dataset.next); history.replaceState(null, "", "#" + b.dataset.next); els.title.scrollIntoView({ block: "start" }); } });

  // ---------- көрсету ----------
  function show(r, autoplay) {
    world = mission.build(r.seed); world = new RB.Sim(world, { seed: r.seed }).world;
    frames = r.frames && r.frames.length ? r.frames : frames;
    logs = r.logs || [];
    collAt = []; for (var i = 1; i < frames.length; i++) if (frames[i].c && !frames[i - 1].c) collAt.push(frames[i].t);
    playT = 0; setTimeline(true);
    if (autoplay && !reduce) play(); else { playT = frames[frames.length - 1].t; sync(); }
  }
  function setTimeline(on) {
    var end = frames && frames.length ? frames[frames.length - 1].t : 0;
    els.scrub.max = String(end); els.scrub.value = "0"; els.scrub.disabled = !on || !end; els.play.disabled = !on || !end;
    els.clock.textContent = "0.0 с"; sync();
  }
  function frameAt(t) {
    var lo = 0, hi = frames.length - 1;
    while (lo < hi) { var mid = (lo + hi + 1) >> 1; if (frames[mid].t <= t) lo = mid; else hi = mid - 1; }
    return lo;
  }
  function play() {
    if (!frames || frames.length < 2) return;
    if (playT >= frames[frames.length - 1].t) playT = 0;
    playing = true; els.play.textContent = "❚❚"; els.play.setAttribute("aria-label", "Кідірту");
    lastTs = 0; requestAnimationFrame(tick);
  }
  function pause() { playing = false; els.play.textContent = "▶"; els.play.setAttribute("aria-label", "Ойнату"); }
  function tick(ts) {
    if (!playing) return;
    if (lastTs) playT += (ts - lastTs) / 1000 * (+els.speed.value || 1);
    lastTs = ts;
    var end = frames[frames.length - 1].t;
    if (playT >= end) { playT = end; pause(); }
    sync();
    if (playing) requestAnimationFrame(tick);
  }
  els.play.addEventListener("click", function () { if (playing) pause(); else play(); });
  els.scrub.addEventListener("input", function () { pause(); playT = +els.scrub.value; sync(); });

  function sync() {
    if (!frames || !frames.length) return;
    var i = frameAt(playT), f = frames[i];
    els.scrub.value = String(playT); els.clock.textContent = playT.toFixed(1).replace(".", ",") + " с";
    draw(i);
    var p = sensorPoint(f), col = RB.COLORS[RB.floorAt(world, p[0], p[1])].kk, hits = 0;
    collAt.forEach(function (t) { if (t <= f.t) hits++; });
    var set = function (k, v) { var dd = els.tele.querySelector('[data-k="' + k + '"]'); if (dd) dd.textContent = v; };
    set("d", f.d >= 249.9 ? "250+ см" : f.d.toFixed(1).replace(".", ",") + " см");
    set("line", Math.round(f.l) + " · " + Math.round(f.m) + " · " + Math.round(f.r));
    set("color", col); set("h", f.h.toFixed(1).replace(".", ",") + "°"); set("c", String(hits));
    var shown = logs.filter(function (l) { return l.t <= f.t + 1e-6; });
    els.out.textContent = shown.map(function (l) { return "[" + l.t.toFixed(2) + " с] " + l.s; }).join("\n");
    els.out.scrollTop = els.out.scrollHeight;
    chart(f.t);
  }
  function sensorPoint(f) { return [f.x + Math.cos(f.th) * RB.SENSOR_AHEAD, f.y + Math.sin(f.th) * RB.SENSOR_AHEAD]; }

  // ---------- сурет ----------
  var FILL = { white: "#f4f1ea", black: "#1b1b1b", red: "#d63a34", green: "#2f9e57", blue: "#2f6fd8", yellow: "#f2c230", gray: "#a3a9af" };
  function fit(cv, aspect) {
    var w = cv.clientWidth || 600, h = Math.round(w * aspect), dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.height = h + "px"; }
    return { w: w, h: h, dpr: dpr };
  }
  function draw(fi) {
    if (!world) return;
    var cv = els.canvas, sz = fit(cv, world.h / world.w), c = cv.getContext("2d"), k = sz.w / world.w;
    c.setTransform(sz.dpr * k, 0, 0, sz.dpr * k, 0, 0);
    c.fillStyle = FILL.white; c.fillRect(0, 0, world.w, world.h);
    c.strokeStyle = "rgba(20,33,61,.07)"; c.lineWidth = 0.3; c.beginPath();
    for (var gx = 10; gx < world.w; gx += 10) { c.moveTo(gx, 0); c.lineTo(gx, world.h); }
    for (var gy = 10; gy < world.h; gy += 10) { c.moveTo(0, gy); c.lineTo(world.w, gy); }
    c.stroke();
    world.floor.forEach(function (s) {
      c.fillStyle = FILL[s.color] || "#999"; c.strokeStyle = FILL[s.color] || "#999";
      if (s.type === "rect") c.fillRect(s.x, s.y, s.w, s.h);
      else if (s.type === "circle") { c.beginPath(); c.arc(s.cx, s.cy, s.r, 0, Math.PI * 2); c.fill(); }
      else if (s.type === "poly") { c.beginPath(); s.pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); }
      else if (s.type === "path") {
        c.lineWidth = s.width; c.lineJoin = "round"; c.lineCap = "round"; c.beginPath();
        s.pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
        if (s.closed) c.closePath(); c.stroke();
      }
      if (s.label && s.type === "rect") { c.fillStyle = "rgba(255,255,255,.9)"; c.font = "600 4.2px Inter, sans-serif"; c.textAlign = "center"; c.fillText(s.label, s.x + s.w / 2, s.y + s.h / 2 + 1.5); }
    });
    (world.marks || []).forEach(function (m) {
      c.fillStyle = "#14213d"; c.beginPath(); c.arc(m.x, m.y, 3.2, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#fff"; c.font = "700 4px Inter, sans-serif"; c.textAlign = "center"; c.fillText(m.label, m.x, m.y + 1.4);
    });
    c.lineCap = "round";
    world.allWalls.forEach(function (wl) {
      c.strokeStyle = "rgba(0,0,0,.18)"; c.lineWidth = wl.t + 1.6; c.beginPath(); c.moveTo(wl.a[0] + 0.8, wl.a[1] + 0.8); c.lineTo(wl.b[0] + 0.8, wl.b[1] + 0.8); c.stroke();
      c.strokeStyle = "#3b4a63"; c.lineWidth = wl.t; c.beginPath(); c.moveTo(wl.a[0], wl.a[1]); c.lineTo(wl.b[0], wl.b[1]); c.stroke();
    });
    if (!frames || !frames.length) return;
    var i = fi == null ? 0 : fi, f = frames[i];
    // із
    if (i > 0) {
      c.strokeStyle = "rgba(0,113,138,.55)"; c.lineWidth = 0.7; c.setLineDash([1.6, 1.2]); c.beginPath();
      for (var j = 0; j <= i; j += 2) { var q = frames[j]; if (j) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); }
      c.lineTo(f.x, f.y); c.stroke(); c.setLineDash([]);
    }
    // текшелер
    world.cubes.forEach(function (cb, n) {
      var pos = f.cubes ? f.cubes[n] : [cb.x, cb.y], h = cb.s / 2;
      c.fillStyle = "rgba(0,0,0,.2)"; c.fillRect(pos[0] - h + 0.7, pos[1] - h + 0.7, cb.s, cb.s);
      c.fillStyle = FILL[cb.color]; c.fillRect(pos[0] - h, pos[1] - h, cb.s, cb.s);
      c.strokeStyle = "rgba(0,0,0,.45)"; c.lineWidth = 0.4; c.strokeRect(pos[0] - h, pos[1] - h, cb.s, cb.s);
    });
    drawRobot(c, f);
  }
  function drawRobot(c, f) {
    var R = RB.R, cs = Math.cos(f.th), sn = Math.sin(f.th);
    // қашықтық сәулесі
    var fx = f.x + cs * R, fy = f.y + sn * R, d = Math.min(f.d, 250);
    c.strokeStyle = d < 249 ? "rgba(214,58,52,.6)" : "rgba(214,58,52,.18)"; c.lineWidth = 0.5; c.setLineDash([2, 1.5]);
    c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx + cs * d, fy + sn * d); c.stroke(); c.setLineDash([]);
    if (d < 249) { c.fillStyle = "#d63a34"; c.beginPath(); c.arc(fx + cs * d, fy + sn * d, 1, 0, Math.PI * 2); c.fill(); }
    c.save(); c.translate(f.x, f.y); c.rotate(f.th);
    c.fillStyle = "rgba(0,0,0,.22)"; c.beginPath(); c.arc(0.8, 0.8, R, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#11182b"; c.fillRect(-4.5, -RB.W / 2 - 1.6, 9, 2.4); c.fillRect(-4.5, RB.W / 2 - 0.8, 9, 2.4);   // дөңгелектер
    c.fillStyle = f.c ? "#b3261e" : "#1d3557"; c.beginPath(); c.arc(0, 0, R - 0.6, 0, Math.PI * 2); c.fill();
    c.strokeStyle = "#f2b705"; c.lineWidth = 1.4; c.beginPath(); c.arc(0, 0, R - 0.6, -0.9, 0.9); c.stroke();     // алдыңғы бампер
    c.fillStyle = "#f2b705"; c.beginPath(); c.moveTo(5, 0); c.lineTo(-1, -3); c.lineTo(-1, 3); c.closePath(); c.fill();  // бағыт
    // қармауыш
    c.strokeStyle = "#cbd5e1"; c.lineWidth = 0.9;
    var open = f.held < 0 ? 4 : 2.9;
    c.beginPath(); c.moveTo(R - 1, -open); c.lineTo(RB.GRIP_AHEAD + 2, -open); c.moveTo(R - 1, open); c.lineTo(RB.GRIP_AHEAD + 2, open); c.stroke();
    // сызық сенсорлары
    [[-RB.SENSOR_SIDE, f.l], [0, f.m], [RB.SENSOR_SIDE, f.r]].forEach(function (p) {
      var v = Math.max(0, Math.min(100, p[1])) / 100, g = Math.round(40 + v * 200);
      c.fillStyle = "rgb(" + g + "," + g + "," + g + ")"; c.strokeStyle = "#f2b705"; c.lineWidth = 0.35;
      c.beginPath(); c.arc(RB.SENSOR_AHEAD, p[0], 0.9, 0, Math.PI * 2); c.fill(); c.stroke();
    });
    if (f.led) { var ledC = { "қызыл": "#ff5a52", "жасыл": "#3ee07f", "көк": "#5aa2ff", "сары": "#ffd447", red: "#ff5a52", green: "#3ee07f", blue: "#5aa2ff", yellow: "#ffd447" }[f.led] || "#ffffff";
      c.fillStyle = ledC; c.beginPath(); c.arc(-4, 0, 1.6, 0, Math.PI * 2); c.fill(); }
    c.restore();
    if (f.c) { c.strokeStyle = "rgba(214,58,52,.8)"; c.lineWidth = 0.8; c.beginPath(); c.arc(f.x, f.y, R + 2.5, 0, Math.PI * 2); c.stroke(); }
  }
  function chart(t) {
    var cv = els.chart, sz = fit(cv, 0.18), c = cv.getContext("2d");
    c.setTransform(sz.dpr, 0, 0, sz.dpr, 0, 0); c.clearRect(0, 0, sz.w, sz.h);
    if (!frames || frames.length < 2) return;
    var end = frames[frames.length - 1].t || 1, W = sz.w, H = sz.h - 4;
    function lineOf(key, max, color) {
      c.strokeStyle = color; c.lineWidth = 1.4; c.beginPath();
      var step = Math.max(1, Math.floor(frames.length / W));
      for (var i = 0; i < frames.length; i += step) { var f = frames[i], x = f.t / end * W, y = 2 + H - Math.min(1, f[key] / max) * H; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
      c.stroke();
    }
    lineOf("d", 250, "#d63a34"); lineOf("l", 100, "#2f6fd8"); lineOf("m", 100, "#8b5cf6"); lineOf("r", 100, "#2f9e57");
    var x = t / end * W; c.strokeStyle = "#f2b705"; c.lineWidth = 2; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, sz.h); c.stroke();
  }
  var rz = 0;
  window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { sync(); if (!frames) draw(); }, 120); });

  // ---------- бастау ----------
  var start = (location.hash || "").slice(1);
  open(MS.byId(start) ? start : (store.last && MS.byId(store.last) ? store.last : "m01"));
  root.classList.add("rb-ready");
})();
