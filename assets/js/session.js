/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
 * AO17 Сессия академиясы (academy/session/): университеттің аралық бақылауына (1- және 2-рубежка) және сессия емтиханына дайындық.
 *
 * Беттер: index.html - сессия жоспарлаушысы, дайындық деңгейі, бүгінгі жоспар, әлсіз тақырыптар, қорытынды баға калькуляторы;
 *         code.html  - бағдарламалау (C++ не Java) рубежкасының уақытпен өтетін сынағы (теория бөлімі) және Exam Lab-тағы практикалық бөлім;
 *         math.html  - математика рубежкасы: сынақтың өзін math-course.js (data-math-app="session") жасайды, нәтижені осы файлдың API-імен жазады.
 * Сұрақтар жаңадан ойдан жазылмайды: бағдарламалауда - C++ және Java курстарының тест банкі (assets/data/quiz.js, AO17 авторлық курстары),
 * математикада - математика курсының емтихан банкі (assets/data/math-exam-*.js, жауаптары tools/math_verify.py-мен тексерілген).
 * Дерек тек осы құрылғыда: localStorage «ao17:session». Ешқайда жіберілмейді. Жасанды интеллект қолданылмайды: бәрі ереже негізінде.
 */
(function () {
  "use strict";
  var KEY = "ao17:session";
  var KINDS = {
    rk1: { name: "1-рубежка", full: "1-аралық бақылау (1-рубежка)", exam: "midterm" },
    rk2: { name: "2-рубежка", full: "2-аралық бақылау (2-рубежка)", exam: "endterm" },
    final: { name: "Сессия", full: "Сессия: қорытынды емтихан", exam: "final" }
  };
  var LANGS = { cpp: "C++", java: "Java" };
  /* Кредиттік жүйенің әріптік бағасы (100 балдық шкала). Шегі университетте өзгеше болуы мүмкін. */
  var SCALE = [[95, "A", 4.0], [90, "A-", 3.67], [85, "B+", 3.33], [80, "B", 3.0], [75, "B-", 2.67], [70, "C+", 2.33], [65, "C", 2.0], [60, "C-", 1.67], [55, "D+", 1.33], [50, "D", 1.0], [0, "F", 0]];
  var PASS = 50;

  function load() {
    var s;
    try { s = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { s = null; }
    if (!s || typeof s !== "object") s = {};
    if (!Array.isArray(s.exams)) s.exams = [];
    if (!s.res || typeof s.res !== "object") s.res = {};
    if (!s.weak || typeof s.weak !== "object") s.weak = {};
    return s;
  }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* жеке режим: сақталмайды */ } }
  function grade(p) {
    for (var i = 0; i < SCALE.length; i++) if (p >= SCALE[i][0]) return { letter: SCALE[i][1], gpa: SCALE[i][2], pass: p >= PASS };
    return { letter: "F", gpa: 0, pass: false };
  }
  /* Сынақтың нәтижесін жазу. topics: [{key, title, href, ok, n}] - тақырып бойынша дұрыс/барлығы. */
  function record(track, subj, kind, pct, topics, sec) {
    var s = load(), k = track + ":" + subj + ":" + kind;
    var list = Array.isArray(s.res[k]) ? s.res[k] : [];
    list.push({ p: pct, ts: Date.now(), sec: sec || 0 });
    s.res[k] = list.slice(-20);
    (topics || []).forEach(function (t) {
      var w = s.weak[t.key] || { bad: 0, good: 0 };
      w.bad += t.n - t.ok; w.good += t.ok; w.t = t.title; w.u = t.href; w.ts = Date.now(); w.track = track; w.subj = subj;
      if (w.bad > 0) s.weak[t.key] = w;
      else delete s.weak[t.key];
    });
    save(s);
    if (window.CS50KZ && window.CS50KZ.logDay) try { window.CS50KZ.logDay(); } catch (e) { /* */ }
    return s;
  }
  /* Дайындық деңгейі: соңғы үш нәтиженің орташасы (жаңасының салмағы көп) */
  function readiness(s, track, subj, kind) {
    var list = s.res[track + ":" + subj + ":" + kind] || [];
    if (!list.length) return null;
    var last = list.slice(-3), w = 0, sum = 0;
    last.forEach(function (x, i) { var k = i + 1; w += k; sum += x.p * k; });
    return { p: Math.round(sum / w), n: list.length, best: list.reduce(function (m, x) { return Math.max(m, x.p); }, 0), last: list[list.length - 1].p };
  }
  function daysLeft(date) {
    if (!date) return null;
    var p = String(date).split("-");
    if (p.length !== 3) return null;
    var d = new Date(+p[0], +p[1] - 1, +p[2]), t = new Date(); t.setHours(0, 0, 0, 0);
    return Math.round((d - t) / 864e5);
  }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  /* Пәннің тақырыптарын рубежкаға бөлу: 1-рубежка - бірінші жартысы, 2-рубежка - қалғаны, сессия - бәрі. */
  function range(count, kind) {
    var half = Math.ceil(count / 2), out = [], i;
    var a = kind === "rk2" ? half + 1 : 1, b = kind === "rk1" ? half : count;
    for (i = a; i <= b; i++) out.push(i);
    return out;
  }
  function root() { return (window.CS50KZ && window.CS50KZ.ROOT_URL) || new URL("../../", document.currentScript ? document.currentScript.src : location.href).href; }
  var ROOT0 = document.currentScript ? new URL("../../", document.currentScript.src).href : null;
  function R() { return ROOT0 || root(); }
  function loadData(rel) {
    if (window.CS50KZ && window.CS50KZ.loadScript) return window.CS50KZ.loadScript(rel).then(function () { return true; }, function () { return false; });
    return new Promise(function (res) { var el = document.createElement("script"); el.src = R() + rel; el.onload = function () { res(true); }; el.onerror = function () { res(false); }; document.head.appendChild(el); });
  }
  function h(tag, attrs) {
    var e = document.createElement(tag), k, kids = Array.prototype.slice.call(arguments, 2);
    for (k in attrs || {}) {
      var v = attrs[k];
      if (v === false || v == null) continue;
      if (k === "class") e.className = v;
      else if (k === "html") e.innerHTML = v;
      else if (k === "text") e.textContent = v;
      else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? "" : v);
    }
    (function add(list) { list.forEach(function (c) { if (c == null || c === false) return; if (Array.isArray(c)) add(c); else e.append(c.nodeType ? c : document.createTextNode(c)); }); })(kids);
    return e;
  }
  function fmtClock(sec) { sec = Math.max(0, sec); return Math.floor(sec / 60) + ":" + ("0" + sec % 60).slice(-2); }
  function q(name) { try { return new URLSearchParams(location.search).get(name); } catch (e) { return null; } }

  /* Пәндер каталогы: математика - math/data/plan.js (университет пәндері, мектеп арифметикасынсыз), бағдарламалау - C++/Java курс жоспары */
  function subjects() {
    var out = [];
    var C = window.CS50KZ_COURSE_LECTURES || {};
    Object.keys(LANGS).forEach(function (l) {
      var lec = C[l] || [];
      out.push({ track: "code", id: l, name: "Бағдарламалау: " + LANGS[l], count: lec.length || 8,
        topics: lec.map(function (x, i) { return { no: i + 1, title: x.title || ("Апта " + i), href: R() + (x.url || (l + "/lectures/week-" + i + ".html")) }; }) });
    });
    var P = window.CS50KZ_MATH_PLAN;
    if (P && P.subjects) P.subjects.forEach(function (s) {
      if (s.slug === "arith") return;
      out.push({ track: "math", id: s.slug, name: "Математика: " + s.en, count: s.count, color: s.color,
        topics: s.lessons.map(function (t, i) { return { no: i + 1, title: t, href: R() + "math/lectures/week-" + (s.start + i) + ".html" }; }) });
    });
    return out;
  }
  function subjOf(track, id) { return subjects().filter(function (x) { return x.track === track && x.id === id; })[0] || null; }
  function mockHref(track, id, kind) {
    return track === "code" ? "code.html?lang=" + id + "&k=" + kind : "math.html?s=" + id + "&k=" + kind;
  }

  /* =====================================================================
   *  Басты бет: сессия жоспарлаушысы
   * ===================================================================== */
  function hub(box) {
    var subs = subjects();
    var trackSel = h("select", { id: "ss-track", "data-ss-track": "" }, h("option", { value: "math", text: "Математика" }), h("option", { value: "code", text: "Бағдарламалау" }));
    var subjSel = h("select", { id: "ss-subj", "data-ss-subj": "" });
    var kindSel = h("select", { id: "ss-kind", "data-ss-kind": "" }, Object.keys(KINDS).map(function (k) { return h("option", { value: k, text: KINDS[k].full }); }));
    var dateIn = h("input", { type: "date", id: "ss-date", "data-ss-date": "" });
    var addBtn = h("button", { type: "submit", class: "btn gold", text: "Жоспарға қосу" });
    var msg = h("p", { class: "ss-msg", role: "status", "aria-live": "polite" });
    var fillSubj = function () {
      subjSel.textContent = "";
      subs.filter(function (s) { return s.track === trackSel.value; }).forEach(function (s) { subjSel.append(h("option", { value: s.id, text: s.name.replace(/^[^:]+: /, "") })); });
    };
    trackSel.addEventListener("change", fillSubj);
    fillSubj();
    var form = h("form", { class: "ss-form", "data-ss-form": "" },
      h("label", null, h("span", { text: "Бағыт" }), trackSel),
      h("label", null, h("span", { text: "Пән" }), subjSel),
      h("label", null, h("span", { text: "Бақылау" }), kindSel),
      h("label", null, h("span", { text: "Күні" }), dateIn),
      addBtn);
    var list = h("div", { class: "ss-exams", "data-ss-exams": "", "aria-live": "polite" });
    var today = h("div", { class: "ss-today", "data-ss-today": "" });
    box.append(form, msg, list, today);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!dateIn.value) { msg.textContent = "Бақылаудың күнін таңдаңыз."; dateIn.focus(); return; }
      var s = load();
      var dup = s.exams.some(function (x) { return x.track === trackSel.value && x.subj === subjSel.value && x.kind === kindSel.value; });
      if (dup) {
        s.exams.forEach(function (x) { if (x.track === trackSel.value && x.subj === subjSel.value && x.kind === kindSel.value) x.date = dateIn.value; });
        msg.textContent = "Бұл бақылау жоспарда бар еді: күні жаңартылды.";
      } else {
        s.exams.push({ id: "e" + Date.now().toString(36), track: trackSel.value, subj: subjSel.value, kind: kindSel.value, date: dateIn.value });
        msg.textContent = "Жоспарға қосылды.";
      }
      save(s); paint();
    });
    function paint() {
      var s = load();
      list.textContent = ""; today.textContent = "";
      var ex = s.exams.slice().sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
      if (!ex.length) {
        list.append(h("p", { class: "ss-empty", text: "Жоспар әзірге бос. Жоғарыда бірінші бақылауыңды қос: пәнін, түрін және күнін. Сосын осы жерде қанша күн қалғаны, дайындық деңгейің және күн сайынғы жоспар шығады." }));
        return;
      }
      ex.forEach(function (x) {
        var sub = subjOf(x.track, x.subj); if (!sub) return;
        var d = daysLeft(x.date), r = readiness(s, x.track, x.subj, x.kind), K = KINDS[x.kind] || KINDS.rk1;
        var dl = d == null ? "" : d < 0 ? "өтті" : d === 0 ? "бүгін" : d + " күн қалды";
        var lvl = r ? r.p : null, g = lvl == null ? null : grade(lvl);
        var state = lvl == null ? "none" : lvl >= 70 ? "good" : lvl >= PASS ? "mid" : "low";
        var del = h("button", { type: "button", class: "ss-x", "aria-label": "Жоспардан алып тастау: " + sub.name + ", " + K.name, title: "Алып тастау", text: "×" });
        del.addEventListener("click", function () { var s2 = load(); s2.exams = s2.exams.filter(function (y) { return y.id !== x.id; }); save(s2); paint(); });
        list.append(h("article", { class: "ss-card ss-" + state + (d != null && d < 0 ? " ss-past" : ""), "data-ss-exam": x.track + ":" + x.subj + ":" + x.kind, style: sub.color ? "--sc:" + sub.color : null },
          h("header", null, h("p", { class: "ss-kind", text: K.name }), h("h3", { text: sub.name }), del),
          h("p", { class: "ss-when" }, h("b", { text: dl }), h("span", { text: " · " + x.date })),
          h("div", { class: "ss-meter", role: "img", "aria-label": lvl == null ? "Дайындық әлі өлшенбеген" : "Дайындық деңгейі " + lvl + " балл" }, h("i", { style: "--w:" + (lvl || 0) + "%" })),
          h("p", { class: "ss-ready", text: lvl == null ? "Дайындық әлі өлшенбеген: бір сынақ тапсыр." : "Дайындық: " + lvl + "/100 (" + g.letter + ") · сынақ саны " + r.n + " · үздігі " + r.best }),
          h("p", { class: "ss-act" }, h("a", { class: "btn secondary", href: mockHref(x.track, x.subj, x.kind), text: "Сынақ тапсыру" }))));
      });
      /* Бүгінгі жоспар: ең жақын (өтпеген) бақылау. Тақырыптар қалған күндерге бөлінеді, әлсізі бірінші. */
      var next = ex.filter(function (x) { var d = daysLeft(x.date); return d != null && d >= 0; })[0];
      if (!next) return;
      var sub = subjOf(next.track, next.subj); if (!sub) return;
      var d = daysLeft(next.date), nums = range(sub.count, next.kind);
      var tps = nums.map(function (n) { return sub.topics[n - 1]; }).filter(Boolean);
      var wkey = function (t) { return next.track + ":" + next.subj + ":" + t.no; };
      var weakness = function (t) { var w = s.weak[wkey(t)]; return w ? w.bad / Math.max(1, w.bad + w.good) : -1; };
      tps.sort(function (a, b) { return weakness(b) - weakness(a) || a.no - b.no; });
      var studyDays = Math.max(1, d - 1);   /* соңғы күн - толық сынаққа */
      var per = Math.max(1, Math.ceil(tps.length / studyDays));
      var todays = d <= 1 ? [] : tps.slice(0, per);
      today.append(h("h3", { text: "Бүгінгі жоспар: " + sub.name + ", " + KINDS[next.kind].name }),
        d <= 1 ? h("p", { text: d === 0 ? "Бақылау бүгін. Тыныш бол: бір қысқа қайталау және ұйқыңды қанық." : "Бақылау ертең. Бүгін бір толық сынақ тапсырып, тек қате жауаптардың түсіндірмесін қайтала." }) :
          h("p", { text: "Қалған " + d + " күнге " + tps.length + " тақырып: күніне " + per + " тақырып, әлсіздері бірінші. Соңғы күн - толық сынаққа." }),
        todays.length ? h("ol", { class: "ss-plan" }, todays.map(function (t) {
          var w = s.weak[wkey(t)];
          return h("li", null, h("a", { href: t.href, text: t.title }), w ? h("span", { class: "ss-wk", text: " · қате: " + w.bad }) : null);
        })) : null,
        h("p", { class: "ss-act" }, h("a", { class: "btn gold", href: mockHref(next.track, next.subj, next.kind), text: d <= 1 ? "Толық сынақ" : "Тақырыпты оқып, сынақ тапсыру" })));
    }
    paint();
    return paint;
  }

  /* Әлсіз тақырыптар (қате дәптері) */
  function weakView(box) {
    function paint() {
      var s = load();
      box.textContent = "";
      var items = Object.keys(s.weak).map(function (k) { var w = s.weak[k]; return { k: k, w: w, r: w.bad / Math.max(1, w.bad + w.good) }; })
        .filter(function (x) { return x.w.bad > 0; }).sort(function (a, b) { return b.r - a.r || b.w.bad - a.w.bad; });
      if (!items.length) { box.append(h("p", { class: "ss-empty", text: "Әзірге бос. Сынақта қате жіберілген тақырыптар осында жиналады, ең әлсізі бірінші." })); return; }
      box.append(h("ul", { class: "ss-weak" }, items.slice(0, 12).map(function (x) {
        var sub = subjOf(x.w.track, x.w.subj);
        var done = h("button", { type: "button", class: "btn secondary ss-sm", text: "Қайталадым" });
        done.addEventListener("click", function () { var s2 = load(); delete s2.weak[x.k]; save(s2); paint(); });
        return h("li", { "data-ss-weak": x.k },
          h("span", { class: "ss-wr", style: "--w:" + Math.round(x.r * 100) + "%", "aria-hidden": "true" }),
          h("span", { class: "ss-wt" }, h("a", { href: x.w.u, text: x.w.t }), h("small", { text: (sub ? sub.name : "") + " · қате " + x.w.bad + ", дұрыс " + x.w.good })),
          done);
      })));
    }
    paint();
    return paint;
  }

  /* Қорытынды баға калькуляторы: ОРД = (РК1 + РК2) / 2; қорытынды = ОРД·w + емтихан·(1 - w). Әдепкі w = 0,6. */
  function calc(box) {
    var s = load(), c = s.calc || {};
    var r1 = h("input", { type: "number", min: "0", max: "100", step: "1", inputmode: "numeric", id: "ss-r1", value: c.r1 != null ? c.r1 : "" });
    var r2 = h("input", { type: "number", min: "0", max: "100", step: "1", inputmode: "numeric", id: "ss-r2", value: c.r2 != null ? c.r2 : "" });
    var w = h("input", { type: "number", min: "10", max: "90", step: "5", inputmode: "numeric", id: "ss-w", value: c.w != null ? c.w : 60 });
    var out = h("div", { class: "ss-cout", "data-ss-calc": "", role: "status", "aria-live": "polite" });
    box.append(h("div", { class: "ss-cin" },
      h("label", { for: "ss-r1" }, h("span", { text: "1-рубежка" }), r1),
      h("label", { for: "ss-r2" }, h("span", { text: "2-рубежка" }), r2),
      h("label", { for: "ss-w" }, h("span", { text: "Рейтингтің үлесі, %" }), w)), out);
    function num(el) { var v = parseFloat(String(el.value).replace(",", ".")); return isFinite(v) ? Math.max(0, Math.min(100, v)) : null; }
    function paint() {
      var a = num(r1), b = num(r2), wt = num(w); if (wt == null || wt < 10 || wt > 90) wt = 60;
      var s2 = load(); s2.calc = { r1: a, r2: b, w: wt }; save(s2);
      out.textContent = "";
      if (a == null || b == null) { out.append(h("p", { class: "ss-empty", text: "Екі рубежканың балын жаз: допуск пен емтиханда қанша балл керегі шығады." })); return; }
      var ord = (a + b) / 2, W = wt / 100, ok = ord >= PASS;
      out.append(h("p", { class: "ss-ord" }, "Рейтинг (ОРД): ", h("b", { text: (Math.round(ord * 10) / 10) + "" }), ok ? " · допуск бар" : " · допуск жоқ: рейтинг " + PASS + "-ден төмен"));
      if (!ok) { out.append(h("p", { text: "Көп университетте емтиханға жіберу үшін рейтинг кемінде " + PASS + " болуы керек. Оқытушыңмен қайта тапсыру мүмкіндігін сөйлес." })); return; }
      var rows = SCALE.filter(function (x) { return x[0] >= PASS; }).map(function (x) {
        var need = Math.max(PASS, Math.ceil((x[0] - ord * W) / (1 - W)));
        return h("tr", null, h("th", { scope: "row", text: x[1] }), h("td", { text: x[0] + "+" }), h("td", { text: need > 100 ? "мүмкін емес" : need + "" }));
      });
      out.append(h("div", { class: "ss-tw" }, h("table", { class: "ss-table" },
        h("caption", { text: "Емтиханда кемінде қанша балл керек (емтиханның өзі де кемінде " + PASS + ")" }),
        h("thead", null, h("tr", null, h("th", { text: "Баға" }), h("th", { text: "Қорытынды" }), h("th", { text: "Емтихан" }))),
        h("tbody", null, rows))));
    }
    [r1, r2, w].forEach(function (el) { el.addEventListener("input", paint); });
    paint();
  }

  /* =====================================================================
   *  Бағдарламалау рубежкасы (code.html): теория бөлімі + Exam Lab-тағы практикалық бөлім
   * ===================================================================== */
  var CODE_MODE = { rk1: { per: 4, min: 20 }, rk2: { per: 4, min: 20 }, final: { per: 3, min: 30 } };
  function codeApp(box) {
    var lang = LANGS[q("lang")] ? q("lang") : "cpp", kind = KINDS[q("k")] ? q("k") : "rk1";
    var seg = function (name, opts, cur) {
      return h("fieldset", { class: "ss-seg" }, h("legend", { text: name }), Object.keys(opts).map(function (k) {
        return h("label", null, h("input", { type: "radio", name: "ss-" + name, value: k, checked: k === cur }), h("span", { text: opts[k].name || opts[k] }));
      }));
    };
    var langF = seg("Тіл", LANGS, lang), kindF = seg("Бақылау", KINDS, kind);
    var info = h("div", { class: "ss-info", "data-ss-info": "" });
    var start = h("button", { type: "button", class: "btn gold", "data-ss-start": "", text: "Теория сынағын бастау" });
    var hist = h("div", { class: "ss-hist", "data-ss-hist": "" });
    var stage = h("div", { class: "ss-stage", "data-ss-stage": "" });
    box.append(h("div", { class: "ss-set" }, langF, kindF), info, h("p", { class: "ss-act" }, start), hist, stage);
    var sync = function () {
      lang = (langF.querySelector("input:checked") || {}).value || "cpp";
      kind = (kindF.querySelector("input:checked") || {}).value || "rk1";
      try { history.replaceState(null, "", "?lang=" + lang + "&k=" + kind); } catch (e) { /* */ }
      var sub = subjOf("code", lang), M = CODE_MODE[kind], nums = range(sub ? sub.count : 8, kind);
      info.textContent = "";
      info.append(h("p", { text: KINDS[kind].full + ", " + LANGS[lang] + ": " + nums.length + " тақырып, теория бөлімі - " + nums.length * M.per + " сұрақ, " + M.min + " минут." }),
        h("ol", { class: "ss-topics", start: String(nums[0]) }, nums.map(function (n) { var t = sub && sub.topics[n - 1]; return t ? h("li", null, h("a", { href: t.href, text: t.title })) : null; })),
        h("p", { class: "ss-xl" }, "Практикалық бөлім (код жазу, «код не басады?», қатені тап) - Exam Lab-тың ", h("b", { text: KINDS[kind].exam[0].toUpperCase() + KINDS[kind].exam.slice(1) }), " құрылымындағы емтиханы: ",
          h("a", { href: R() + "academy/examlab/exam.html?lang=" + lang + "&type=" + KINDS[kind].exam, "data-ss-xl": "", text: "практикалық бөлімді тапсыру" }), "."));
      paintHist();
      stage.textContent = "";
    };
    function paintHist() {
      var r = readiness(load(), "code", lang, kind);
      hist.textContent = "";
      if (r) hist.append(h("p", { class: "ss-count", text: "Сынақ саны: " + r.n + " · үздігі: " + r.best + " · соңғысы: " + r.last + " · дайындық: " + r.p + "/100" }));
    }
    langF.addEventListener("change", sync); kindF.addEventListener("change", sync);
    sync();
    start.addEventListener("click", function () {
      stage.textContent = "";
      stage.append(h("p", { class: "ss-empty", text: "Сұрақтар жүктелуде..." }));
      loadData("assets/data/quiz.js").then(function (ok) {
        var bank = (window.CS50KZ_QUIZ || []).filter(function (x) { return x.u && x.u.indexOf(lang + "/lectures/") === 0; });
        stage.textContent = "";
        if (!ok || !bank.length) { stage.append(h("p", { class: "ss-empty", text: "Сұрақтар банкі жүктелмеді. Интернетті тексеріп, қайталап көр (жабық платформада бұл банк сабаққа рұқсат болса ашылады)." })); return; }
        runCode(stage, bank);
      });
    });
    function runCode(stage, bank) {
      var sub = subjOf("code", lang), M = CODE_MODE[kind], nums = range(sub ? sub.count : 8, kind), seq = [];
      nums.forEach(function (n) {
        var pool = shuffle(bank.filter(function (x) { return x.u.indexOf("/week-" + (n - 1) + ".html") > 0; }));
        pool.slice(0, M.per).forEach(function (x) { seq.push({ n: n, x: x }); });
      });
      shuffle(seq);
      var left = M.min * 60, total = left, ended = false;
      var clock = h("span", { class: "ss-clock", role: "timer", "aria-live": "off", text: fmtClock(left) });
      var fs = h("fieldset", { class: "ss-run" }, h("legend", { class: "sr-only", text: "Теория сынағы" }));
      var built = seq.map(function (y, i) {
        var order = shuffle(y.x.o.map(function (_o, j) { return j; }));
        var name = "ssq" + i;
        var card = h("section", { class: "ss-q", "aria-label": "Сұрақ " + (i + 1) },
          h("p", { class: "ss-qh" }, h("b", { text: (i + 1) + "." }), " ", h("span", { class: "ss-chip", text: (sub && sub.topics[y.n - 1] ? sub.topics[y.n - 1].title : y.x.l) })),
          h("div", { class: "ss-qt", html: y.x.q }),
          y.x.k ? h("div", { class: "ss-code", html: y.x.k }) : null,
          h("div", { class: "ss-opts" }, order.map(function (j) { return h("label", null, h("input", { type: "radio", name: name, value: String(j) }), h("span", { html: y.x.o[j] })); })),
          h("div", { class: "ss-expl", hidden: true }));
        fs.append(card);
        return { y: y, card: card, name: name };
      });
      var res = h("div", { class: "ss-res", role: "status", "aria-live": "polite" });
      var submit = h("button", { type: "button", class: "btn gold", "data-ss-submit": "", text: "Тапсыру және тексеру" });
      stage.append(h("div", { class: "ss-bar" }, h("b", { text: KINDS[kind].name + " · " + LANGS[lang] }), h("span", { class: "ss-chip", text: built.length + " сұрақ" }), clock),
        h("p", { class: "ss-note", text: "Уақыт біткенде сынақ өзі тапсырылады. Жауаптар соңында тексеріледі; бос сұрақ қате саналады. Өту шегі - " + PASS + " балл." }),
        fs, h("p", { class: "ss-act" }, submit), res);
      var tick = setInterval(function () {
        left--;
        clock.textContent = fmtClock(left);
        if (left === 300) { clock.classList.add("ss-late"); clock.setAttribute("aria-label", "5 минут қалды"); }
        if (left <= 0) finish();
      }, 1000);
      function finish() {
        if (ended) return; ended = true; clearInterval(tick);
        var score = 0, per = {};
        built.forEach(function (b) {
          var pick = fs.querySelector('input[name="' + b.name + '"]:checked'), ok = !!pick && +pick.value === b.y.x.a;
          if (ok) score++;
          b.card.classList.add(ok ? "ok" : "bad");
          var right = b.card.querySelector('input[value="' + b.y.x.a + '"]'); if (right) right.parentNode.classList.add("ss-right");
          var ex = b.card.querySelector(".ss-expl"); ex.hidden = false; ex.innerHTML = (ok ? "" : "<b>Дұрыс жауап:</b> " + b.y.x.o[b.y.x.a] + ". ") + (b.y.x.e || "");
          per[b.y.n] = per[b.y.n] || { ok: 0, n: 0 }; per[b.y.n].n++; if (ok) per[b.y.n].ok++;
        });
        fs.disabled = true; submit.disabled = true;
        var pct = Math.round(score / built.length * 100), g = grade(pct);
        var topics = Object.keys(per).map(function (n) { var t = sub.topics[n - 1]; return { key: "code:" + lang + ":" + n, title: t.title, href: t.href, ok: per[n].ok, n: per[n].n, no: +n }; });
        record("code", lang, kind, pct, topics, total - Math.max(0, left));
        paintHist();
        result(res, pct, g, score, built.length, total - Math.max(0, left), topics, function () { stage.textContent = ""; runCode(stage, bank); },
          h("p", { class: "ss-xl" }, "Енді практикалық бөлім: ", h("a", { href: R() + "academy/examlab/exam.html?lang=" + lang + "&type=" + KINDS[kind].exam, text: "Exam Lab-та " + KINDS[kind].exam + " емтиханын тапсыру" }), "."));
      }
      submit.addEventListener("click", function () {
        var empty = built.filter(function (b) { return !fs.querySelector('input[name="' + b.name + '"]:checked'); }).length;
        if (empty && !submit.dataset.armed) {
          submit.dataset.armed = "1"; submit.textContent = "Бәрібір тапсыру";
          res.textContent = ""; res.append(h("p", { class: "ss-fail", text: empty + " сұраққа жауап берілмеген: олар қате саналады. Тапсыру үшін батырманы тағы бір рет бас." }));
          return;
        }
        finish();
      });
    }
  }

  /* Нәтиже блогы: екі сынақ та (бағдарламалау мен математика) осыны қолданады */
  function result(res, pct, g, score, n, sec, topics, again, extra) {
    var weak = topics.filter(function (t) { return t.ok < t.n; }).sort(function (a, b) { return a.ok / a.n - b.ok / b.n; });
    res.textContent = "";
    res.append(h("div", { class: "ss-score " + (g.pass ? "ss-pass" : "ss-failc") },
      h("p", { class: "ss-big" }, h("b", { "data-ss-score": "", text: pct + "" }), h("span", { text: "/100" })),
      h("p", { class: "ss-letter" }, "Баға: ", h("b", { "data-ss-letter": "", text: g.letter }), " · GPA " + g.gpa.toFixed(2)),
      h("p", { text: score + " / " + n + " дұрыс · уақыт " + Math.floor(sec / 60) + " мин " + sec % 60 + " с" }),
      h("p", { class: g.pass ? "ss-ok" : "ss-fail", text: g.pass ? (pct >= 70 ? "Жақсы дайындық. Әлсіз тақырыптарды жауып, келесі сынақта бағаңды көтер." : "Өту шегінен асты, бірақ қор аз. Әлсіз тақырыптарды қайтала.") : "Өту шегіне (" + PASS + ") жетпеді. Төмендегі тақырыптардан баста, сосын жаңа нұсқаны тапсыр." })),
      h("div", { class: "ss-tw" }, h("table", { class: "ss-table" }, h("caption", { text: "Тақырыптар бойынша" }),
        h("thead", null, h("tr", null, h("th", { text: "Тақырып" }), h("th", { text: "Дұрыс" }), h("th", { text: "" }))),
        h("tbody", null, topics.slice().sort(function (a, b) { return a.no - b.no; }).map(function (t) {
          var bad = t.ok < t.n;
          return h("tr", { class: bad ? "weak" : "" }, h("td", null, h("a", { href: t.href, text: t.title })), h("td", { text: t.ok + " / " + t.n }), h("td", { text: bad ? "қайтала" : "✓" }));
        })))),
      weak.length ? h("p", { class: "ss-note", text: "Қате тақырыптар «Әлсіз тақырыптар» тізіміне жазылды: оны академияның басты бетінен көресің." }) : null,
      extra || null,
      h("p", { class: "ss-act" }, h("button", { type: "button", class: "btn", "data-ss-again": "", text: "Жаңа нұсқа", onclick: again }), " ", h("a", { class: "btn secondary", href: "index.html", text: "Сессия жоспарына" })));
    res.scrollIntoView({ block: "start" });
  }

  window.AO17_SESSION = { KEY: KEY, KINDS: KINDS, SCALE: SCALE, PASS: PASS, load: load, save: save, grade: grade, record: record, readiness: readiness, range: range, daysLeft: daysLeft, result: result, h: h, fmtClock: fmtClock };

  function init() {
    var el;
    if ((el = document.querySelector("[data-ss-hub]"))) {
      var p1 = hub(el), wb = document.querySelector("[data-ss-weakbox]"), p2 = wb ? weakView(wb) : null;
      var cb = document.querySelector("[data-ss-calcbox]"); if (cb) calc(cb);
      var reset = document.querySelector("[data-ss-reset]");
      if (reset) reset.addEventListener("click", function () {
        if (!reset.dataset.armed) { reset.dataset.armed = "1"; reset.textContent = "Иә, бәрін өшіру"; return; }
        try { localStorage.removeItem(KEY); } catch (e) { /* */ }
        reset.dataset.armed = ""; reset.textContent = "Деректі өшіру"; p1(); if (p2) p2();
        var cb2 = document.querySelector("[data-ss-calcbox]"); if (cb2) { cb2.textContent = ""; calc(cb2); }
      });
    }
    if ((el = document.querySelector("[data-ss-code]"))) codeApp(el);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
