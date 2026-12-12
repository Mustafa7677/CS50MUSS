/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* «Build a Bank» миссиясы (academy/bank/*.html). Дерек - бетке build кезінде жазылған <script id="bnk-data">.
   Кезең беті: редактор (assets/js/ao17-editor.js), өз кірісіңмен іске қосу, тесттерден өткізу (assets/js/xl-interp.js,
   Exam Lab-тың тексерушісіндей: шығыс жолма-жол, жол соңындағы бос орын ескерілмейді), бірінші құлаған тесттің айырмасы,
   өткен соң код шолуы, типтік қателер және AO17 эталоны. Басты бет: кезеңдердің күйі және жалғастыру.
   Прогресс пен код тек осы құрылғыда: localStorage «ao17:bank». */
(function () {
  "use strict";
  var KEY = "ao17:bank";
  var root = document.querySelector(".bnk");
  var dataEl = document.getElementById("bnk-data");
  if (!root || !dataEl) return;
  (function () { // ao-miscon.js фонда жүктеледі (қате тесттің себебін түсіндіру үшін)
    if (window.AO17Miscon) return;
    var me = [].slice.call(document.scripts).filter(function (x) { return /\/assets\/js\/bank\.js/.test(x.src); })[0];
    if (!me) return;
    var sc = document.createElement("script");
    sc.src = me.src.replace(/bank\.js(\?.*)?$/, "ao-miscon.js"); sc.async = true;
    document.head.appendChild(sc);
  })();
  var D = JSON.parse(dataEl.textContent);
  var LN = { cpp: "C++", java: "Java" };

  function load() { try { var s = JSON.parse(localStorage.getItem(KEY) || "{}"); return s && typeof s === "object" ? s : {}; } catch (e) { return {}; } }
  var S = load();
  if (!S.stages || typeof S.stages !== "object") S.stages = {};
  if (S.lang !== "java") S.lang = "cpp";
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* жеке режим: прогресс тек осы бетте */ } }
  function $(s, r) { return (r || root).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || root).querySelectorAll(s)); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function st(id) {
    var s = S.stages[id];
    if (!s || typeof s !== "object") s = S.stages[id] = {};
    ["code", "passed", "best"].forEach(function (k) { if (!s[k] || typeof s[k] !== "object") s[k] = {}; });
    return s;
  }
  function passed(id, lang) { var s = S.stages[id]; return !!(s && s.passed && s.passed[lang || S.lang]); }
  function started(id) { var s = S.stages[id]; return !!(s && s.code && s.code[S.lang]); }
  function normOut(s) { return String(s).replace(/\r/g, "").split("\n").map(function (l) { return l.replace(/\s+$/, ""); }).join("\n").replace(/\n+$/, ""); }

  // ---------------------------------------------------------------- ортақ: күйлер және тіл
  function paintStatus() {
    $$("[data-bk-ss]").forEach(function (el) {
      var id = el.getAttribute("data-bk-ss"), other = S.lang === "cpp" ? "java" : "cpp", t = "", c = "";
      if (passed(id)) { t = "өтті"; c = "ok"; }
      else if (passed(id, other)) { t = LN[other] + "-да өтті"; c = "half"; }
      else if (started(id)) { t = "басталды"; c = "go"; }
      el.textContent = t;
      el.className = "bnk-ss" + (c ? " " + c : "");
    });
    var tot = $("[data-bk-total]");
    if (tot) tot.textContent = "өткен кезең (" + LN[S.lang] + "): " + D.ids.filter(function (id) { return passed(id); }).length + ", барлығы " + D.ids.length;
  }
  var onLang = [];
  function setLang(l) {
    S.lang = l === "java" ? "java" : "cpp";
    save();
    $$("[data-bk-lang]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-bk-lang") === S.lang)); });
    $$("[data-bk-only]").forEach(function (el) { el.hidden = el.getAttribute("data-bk-only") !== S.lang; });
    paintStatus();
    onLang.forEach(function (f) { f(); });
  }
  $$("[data-bk-lang]").forEach(function (b) { b.addEventListener("click", function () { setLang(b.getAttribute("data-bk-lang")); }); });

  // ---------------------------------------------------------------- басты бет
  if (D.home) {
    var go = $("[data-bk-go]");
    var paintGo = function () {
      if (!go) return;
      var next = D.ids.filter(function (id) { return !passed(id); })[0];
      var any = D.ids.some(function (id) { return passed(id) || started(id); });
      if (!next) { go.textContent = "Миссия орындалды: 6-кезеңді қайта ашу"; go.href = D.ids[D.ids.length - 1] + ".html"; }
      else { go.textContent = any ? "Жалғастыру: " + (D.ids.indexOf(next) + 1) + "-кезең" : "1-кезеңнен бастау"; go.href = next + ".html"; }
    };
    onLang.push(paintGo);
    var reset = $("[data-bk-reset]");
    if (reset) reset.addEventListener("click", function () {
      if (!window.confirm("Build a Bank миссиясының осы құрылғыдағы барлық коды мен прогресі өшірілсін бе?")) return;
      try { localStorage.removeItem(KEY); } catch (e) { /* бос */ }
      S = { lang: S.lang, stages: {} };
      save();
      setLang(S.lang);
    });
    setLang(S.lang);
    return;
  }

  // ---------------------------------------------------------------- кезең беті
  var id = D.stage, n = D.n;
  var ta = $("[data-bk-src]"), inp = $("[data-bk-in]"), statusEl = $("[data-bk-status]"), resEl = $("[data-bk-res]");
  var lock = $("[data-bk-lock]"), ide = $("[data-bk-ide]"), ownBtn = $('[data-bk-start="own"]');
  var timer = 0;
  function persist() { st(id).code[S.lang] = ta.value; clearTimeout(timer); timer = setTimeout(function () { save(); paintStatus(); }, 400); }
  var ed = window.AO17Editor ? window.AO17Editor.attach(ta, { braces: true, onRun: run, onInput: persist }) : null;
  if (!ed) ta.addEventListener("input", persist);

  function unlocked() { return n === 1 || passed(D.prev) || !!st(id).open; }
  function ownPrev() { var p = D.prev && S.stages[D.prev]; return p && p.passed && p.passed[S.lang] && p.code && p.code[S.lang] ? p.code[S.lang] : ""; }
  function setValue(text) { ta.value = text; if (ed) { ed.refresh(); ed.mark(0); } }
  function replaceCode(text) {   // Ctrl+Z жұмыс істесін: мәтінді execCommand арқылы ауыстырамыз
    var ok = false;
    ta.focus();
    ta.select();
    try { ok = document.execCommand("insertText", false, text); } catch (e) { ok = false; }
    if (!ok) setValue(text);
    ta.setSelectionRange(0, 0);
    ta.scrollTop = 0;
    persist();
    say("Код ауыстырылды. Қайтару: Ctrl+Z.");
  }
  function say(t, cls) { statusEl.textContent = t; statusEl.className = "bnk-status" + (cls ? " " + cls : ""); }

  function paintStage() {
    var open = unlocked();
    if (lock) lock.hidden = open;
    ide.hidden = !open;
    if (ownBtn) ownBtn.hidden = !ownPrev();
    var s = st(id);
    setValue(s.code[S.lang] || ownPrev() || D.start[S.lang]);
    var done = passed(id);
    $("[data-bk-after]").hidden = !done;
    $("[data-bk-after-lock]").hidden = done;
    if (done) $("[data-bk-ref] code").textContent = D.ref[S.lang];
    var rv = (s.review && s.review[S.lang]) || [];
    $$("[data-bk-rv]").forEach(function (c) { c.checked = !!rv[+c.getAttribute("data-bk-rv")]; });
    resEl.innerHTML = "";
    $("[data-bk-runout]").hidden = true;
    say("");
  }
  onLang.push(paintStage);

  var unlockBtn = $("[data-bk-unlock]");
  if (unlockBtn) unlockBtn.addEventListener("click", function () { st(id).open = true; save(); paintStage(); ta.focus(); });
  $$("[data-bk-start]").forEach(function (b) {
    b.addEventListener("click", function () { replaceCode(b.getAttribute("data-bk-start") === "own" ? ownPrev() : D.start[S.lang]); });
  });
  $$("[data-bk-rv]").forEach(function (c) {
    c.addEventListener("change", function () {
      var s = st(id);
      if (!s.review || typeof s.review !== "object") s.review = {};
      var rv = s.review[S.lang] || [];
      rv[+c.getAttribute("data-bk-rv")] = c.checked;
      s.review[S.lang] = rv;
      save();
    });
  });

  var KIND = { syntax: "Компиляция қатесі", unsupported: "Интерпретатор бұл мүмкіндікті қолдамайды", limit: "Операция шегі асты", runtime: "Орындау қатесі", "throw": "Ұсталмаған ерекшелік", ub: "Анықталмаған әрекет" };
  var VERDICT = { AC: "Қабылданды", WA: "Қате жауап", TLE: "Операция шегі асты", RE: "Орындау қатесі", CE: "Компиляция қатесі", UNSUP: "Интерпретатор қолдамайды" };
  function exec(input) {
    if (!window.XLI) return { ok: false, out: "", error: { kind: "runtime", msg: "Интерпретатор жүктелмеді: бетті жаңарт.", line: 0 }, steps: 0 };
    try { return window.XLI.run(ta.value, { lang: S.lang, input: input, maxSteps: D.steps, maxDepth: 3000 }); }
    catch (e) { return { ok: false, out: "", error: { kind: "runtime", msg: String(e && e.message || e), line: 0 }, steps: 0 }; }
  }
  function errText(e) { return (KIND[e.kind] || "Қате") + (e.line ? ", " + e.line + "-жол" : "") + ": " + e.msg; }

  function run() {
    var r = exec(inp.value);
    var box = $("[data-bk-runout]"), out = $("[data-bk-out]");
    box.hidden = false;
    out.textContent = r.out ? r.out : "(бос шығыс)";
    if (r.ok) { say("Орындалды: " + r.steps + " операция.", "ok"); if (ed) ed.mark(0); }
    else { say(errText(r.error), "bad"); if (ed && r.error.line) ed.mark(r.error.line, true); }
  }
  $("[data-bk-run]").addEventListener("click", run);

  function windowOf(lines, k, mark) {
    var a = Math.max(0, k - 3), b = Math.min(lines.length, k + 4), h = "";
    if (a > 0) h += '<span class="bnk-dl bnk-dots">...</span>';
    for (var i = a; i < b; i++) h += '<span class="bnk-dl' + (i === k && mark ? " bnk-dx" : "") + '"><span class="bnk-dn">' + (i + 1) + "</span>" + (esc(lines[i]) || " ") + "</span>";
    if (b < lines.length) h += '<span class="bnk-dl bnk-dots">...</span>';
    return h || '<span class="bnk-dl bnk-dots">(бос)</span>';
  }

  function check() {
    var tests = D.tests, res = [], first = null;
    for (var i = 0; i < tests.length; i++) {
      var t = tests[i], r = exec(t.input), v;
      if (r.ok) v = normOut(r.out) === normOut(t.output) ? "AC" : "WA";
      else v = { limit: "TLE", syntax: "CE", unsupported: "UNSUP" }[r.error.kind] || "RE";
      res.push(v);
      if (v !== "AC" && !first) first = { i: i, v: v, r: r };
      if (v === "CE" || v === "UNSUP") break;
    }
    var ok = res.filter(function (v) { return v === "AC"; }).length;
    var s = st(id);
    s.best[S.lang] = Math.max(s.best[S.lang] || 0, ok);
    var h = '<p class="bnk-verdict ' + (ok === tests.length ? "ok" : "bad") + '">' + ok + " / " + tests.length + " тест өтті</p>";
    h += '<ol class="bnk-tests" aria-label="Тесттер">' + tests.map(function (t, k) {
      var v = res[k];
      var c = v === undefined ? "skip" : v === "AC" ? "ok" : "bad";
      return '<li class="' + c + '"><span class="bnk-tn">' + (k + 1) + "</span>" + esc(t.tag) + '<span class="bnk-tvv">' + (v === undefined ? "іске қосылмады" : VERDICT[v]) + "</span></li>";
    }).join("") + "</ol>";
    if (first) {
      var t = tests[first.i], r = first.r;
      h += '<div class="bnk-fail"><h3>' + (first.i + 1) + "-тест, «" + esc(t.tag) + "»: " + VERDICT[first.v] + "</h3>";
      if (first.v === "WA") {
        var a = normOut(t.output).split("\n"), b = normOut(r.out).split("\n"), k = 0;
        if (normOut(r.out) === "") b = [];
        while (k < a.length && k < b.length && a[k] === b[k]) k++;
        h += "<p>" + (k >= b.length ? "Шығыс ерте бітті: күтілгені " + a.length + " жол, сенікі " + b.length + " жол." :
          k >= a.length ? "Шығыста артық жол бар: күтілгені " + a.length + " жол, сенікі " + b.length + " жол." :
          "Шығыстың " + (k + 1) + "-жолы басқаша.") + "</p>";
        h += '<div class="bnk-diff"><div><p class="bnk-io-l">Күтілген</p><pre class="bnk-pre bnk-outp" tabindex="0">' + windowOf(a, k, true) +
             '</pre></div><div><p class="bnk-io-l">Сенің шығысың</p><pre class="bnk-pre bnk-outp" tabindex="0">' + windowOf(b, k, true) + "</pre></div></div>";
      } else {
        h += '<p class="bnk-err">' + esc(errText(r.error)) + "</p>";
        if (first.v === "TLE") h += "<p>Бір тестке " + D.steps + " операция беріледі; эталонға шамамен 12 000 жетеді. Шексіз цикл бар ма, тексер.</p>";
        if (ed && r.error.line) ed.mark(r.error.line, true);
      }
      var lines = t.input.replace(/\n$/, "").split("\n").length;
      h += '<details class="bnk-tin"><summary>Тесттің кірісі: ' + lines + " жол</summary>" + '<pre class="bnk-pre" tabindex="0"><code>' + esc(t.input) + "</code></pre></details>";
      h += '<p class="bnk-act"><button type="button" class="btn secondary" data-bk-use="' + first.i + '">Осы кірісті «Іске қосу» өрісіне қою</button></p></div>';
    }
    resEl.innerHTML = h;
    // Misconception Engine: жиі қатені таныса (шексіз цикл, шекарадан шығу, бүтін бөлу...), себебін түсіндіретін карточка
    if (first && window.AO17Miscon) {
      var mc = window.AO17Miscon.diagnoseCode({ verdict: first.v, msg: first.r.ok ? "" : first.r.error.msg, expected: tests[first.i].output, got: first.r.ok ? first.r.out : null, lang: S.lang });
      var fh = $(".bnk-fail h3", resEl);
      if (mc && fh) window.AO17Miscon.mount(fh, mc, { item: (D.title || id) + ": " + tests[first.i].tag, lang: S.lang });
    }
    var use = $("[data-bk-use]", resEl);
    if (use) use.addEventListener("click", function () {
      inp.value = tests[+use.getAttribute("data-bk-use")].input;
      var det = inp.closest("details");
      if (det) det.open = true;
      inp.focus();
    });
    if (ok === tests.length) {
      var was = passed(id);
      s.passed[S.lang] = true;
      save();
      paintStatus();
      $("[data-bk-after]").hidden = false;
      $("[data-bk-after-lock]").hidden = true;
      $("[data-bk-ref] code").textContent = D.ref[S.lang];
      say(was ? "Барлық тест өтті." : "Кезең өтті: төменде код шолуы, типтік қателер және AO17 эталоны.", "ok");
      if (ed) ed.mark(0);
    } else {
      save();
      paintStatus();
      say(ok + " / " + tests.length + " тест өтті.", "bad");
    }
  }
  $("[data-bk-check]").addEventListener("click", function () {
    say("Тексеріліп жатыр...");
    setTimeout(check, 20);   // мәртебе экранға шықсын
  });

  setLang(S.lang);
})();
