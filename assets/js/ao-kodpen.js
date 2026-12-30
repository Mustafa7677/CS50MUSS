/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
   «Кодпен қазақша»: орыс тілінде оқыған оқушы бағдарламалауды қазақша үйреніп, терминдерді қоса меңгереді.
     * Бағдарламалау курстарының лекцияларында «RU» және «EN» батырмалары: біреуі қосулы болса, мәтіндегі негізгі терминнің
       жанында орысша не ағылшынша аудармасы көрінеді (тінтуір не фокус келгенде; экран оқу құралы әрқашан оқиды). Әр термин бетте бір рет белгіленеді.
     * kodpen.html: үш тілді сөздік (іздеумен) және жаттығу: орысша не ағылшынша термин -> қазақшасы (4 нұсқа, 10 сұрақ).
       Үш рет қатарынан дұрыс табылған термин «меңгерілді» деп саналады.
   Терминдер: assets/data/kodpen-terms.js. Баптау мен прогресс тек осы құрылғыда («ao17:kodpen»).
   Таза функциялар Node-та тексеріледі (tests/academy/kodpen.test.js): module.exports. */
(function (root) {
  "use strict";
  var HAS_DOM = typeof document !== "undefined" && typeof window !== "undefined";
  var KEY = "ao17:kodpen", LET = "а-яәғқңөұүһіёa-z";

  function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  /** Терминдерді мәтіннен табатын функция. Қазақ сөзі жалғау қабылдайды: соңғы сөздің түбірінен басталған сөз сәйкес
      («айнымалы» -> «айнымалылар», «айнымалыда»). Ұзын термин бірінші («екілік іздеу ағашы» «екілік іздеу»-ден бұрын). */
  function matcher(terms) {
    var list = (terms || []).filter(function (t) { return t && t.kz && !t.nohl; }).slice()
      .sort(function (a, b) { return b.kz.length - a.kz.length; });
    if (!list.length) return function () { return []; };
    var src = list.map(function (t) { return escRe(t.kz.toLowerCase()).replace(/\s+/g, "\\s+") + "[" + LET + "]*"; }).join("|");
    var rx = new RegExp("(^|[^" + LET + "])(" + src + ")", "giu");
    return function find(text) {
      var out = [], m, s = String(text);
      rx.lastIndex = 0;
      while ((m = rx.exec(s))) {
        var word = m[2], start = m.index + m[1].length, low = word.toLowerCase().replace(/\s+/g, " ");
        var t = list.filter(function (x) { return low.indexOf(x.kz.toLowerCase()) === 0; })[0];
        if (t) out.push({ start: start, end: start + word.length, term: t });
        if (rx.lastIndex === m.index) rx.lastIndex++;
      }
      return out;
    };
  }

  /** Жаттығу раунды: меңгерілмеген терминдер бірінші, әр сұраққа 4 нұсқа (біреуі дұрыс). from - сұрақ тілі: «ru» не «en».
      rnd - [0,1) генераторы. */
  function quiz(terms, mastered, n, rnd, from) {
    rnd = rnd || Math.random; mastered = mastered || {}; n = n || 10; from = from === "en" ? "en" : "ru";
    var uniq = [], seen = {};
    (terms || []).forEach(function (t) { if (t && t.kz && t.ru && !seen[t.kz]) { seen[t.kz] = 1; uniq.push(t); } });
    var shuffle = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; };
    var pool = shuffle(uniq).sort(function (a, b) { return ((mastered[a.kz] || 0) >= 3) - ((mastered[b.kz] || 0) >= 3); }).slice(0, n);
    return pool.map(function (t) {
      // Мағынасы бірдей терминдер (мыс. «дерекқор» мен «деректер базасы») бір сұрақта бірге нұсқа болмайды
      var wrong = shuffle(uniq.filter(function (x) { return x.kz !== t.kz && x.ru !== t.ru && x.en !== t.en; })).slice(0, 3).map(function (x) { return x.kz; });
      return { from: from, prompt: t[from], ru: t.ru, en: t.en, answer: t.kz, options: shuffle(wrong.concat(t.kz)) };
    });
  }
  /** Жауапты есептеу: дұрыс болса +1 (ең көбі 3), қате болса 0. */
  function grade(mastered, q, pick) {
    var m = Object.assign({}, mastered || {}), ok = pick === q.answer;
    m[q.answer] = ok ? Math.min(3, (m[q.answer] || 0) + 1) : 0;
    return { ok: ok, mastered: m };
  }

  var API = { matcher: matcher, quiz: quiz, grade: grade };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  if (!HAS_DOM) return;
  root.AO17Kodpen = API;

  var K = window.CS50KZ;
  if (!K) return;
  var esc = K.escapeHtml, ROOT = K.ROOT_URL;
  function st() { try { var v = JSON.parse(localStorage.getItem(KEY)); return v && typeof v === "object" ? v : {}; } catch (e) { return {}; } }
  /** Аударма тілі: «ru», «en» не «» (өшік). Бұрынғы {ru: true} баптауы «ru» болып оқылады. */
  function lang() { var s = st(); return s.lang === "ru" || s.lang === "en" ? s.lang : s.ru ? "ru" : ""; }
  function setLang(l) { var s = st(); s.lang = l; delete s.ru; save(s); }
  function save(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* сақтау қолжетімсіз */ } }
  var CSS = [
    ".kp-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;margin:12px 0 0;font-size:.9rem}",
    ".kp-chip{font:inherit;font-weight:700;padding:5px 12px;border-radius:999px;border:1px solid var(--border,#e4dfd0);background:var(--surface,#fff);color:var(--text,#14213d);cursor:pointer}",
    ".kp-chip[aria-pressed=true]{background:var(--accent,#00718a);border-color:var(--accent,#00718a);color:var(--on-accent,#fff)}",
    ".kp-t{position:relative;border-bottom:2px dotted var(--accent,#00718a);cursor:help}",
    ".kp-t:focus{outline:2px solid var(--gold,#f2b705);outline-offset:2px}",
    // Аударма әдепкіде көзге көрінбейді, бірақ экран оқу құралы оқиды (sr-only); бет көлденеңінен ұлғаймайды
    ".kp-ru{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}",
    ".kp-t:hover .kp-ru,.kp-t:focus .kp-ru{left:0;bottom:calc(100% + 6px);z-index:30;width:auto;height:auto;max-width:min(260px,80vw);overflow:visible;clip-path:none;",
    "white-space:normal;padding:3px 9px;border-radius:8px;font-size:.82rem;font-weight:600;line-height:1.3;background:var(--code-bg,#0f1b2d);color:var(--code-text,#e6edf5)}"
  ].join("");
  function css() { if (!document.getElementById("ao-kodpen-css")) { var s = document.createElement("style"); s.id = "ao-kodpen-css"; s.textContent = CSS; document.head.appendChild(s); } }
  function data() { return window.AO17_KODPEN ? Promise.resolve(window.AO17_KODPEN) : K.loadScript("assets/data/kodpen-terms.js").then(function () { return window.AO17_KODPEN || []; }); }

  // ------------------------------------------------------------------ лекция беті: мәтіндегі терминдер
  var SKIP = /^(PRE|CODE|A|BUTTON|SCRIPT|STYLE|H1|H2|H3|H4|KBD|SAMP|TEXTAREA|INPUT|SELECT|SVG|NAV|FIGCAPTION)$/;
  function mark(scope, terms, lg) {
    lg = lg === "en" ? "en" : "ru";
    var find = matcher(terms), done = {}, nodes = [];
    var walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, { acceptNode: function (n) {
      for (var p = n.parentNode; p && p !== scope; p = p.parentNode) if (SKIP.test(p.nodeName) || (p.classList && (p.classList.contains("kp-t") || p.classList.contains("kp-bar")))) return NodeFilter.FILTER_REJECT;
      return n.nodeValue.trim().length > 2 ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    } });
    while (walker.nextNode()) nodes.push(walker.currentNode);
    var count = 0;
    nodes.forEach(function (node) {
      var hits = find(node.nodeValue).filter(function (h) { if (done[h.term.kz]) return false; done[h.term.kz] = 1; return true; });
      if (!hits.length) return;
      var frag = document.createDocumentFragment(), text = node.nodeValue, pos = 0;
      hits.forEach(function (h) {
        frag.appendChild(document.createTextNode(text.slice(pos, h.start)));
        var sp = document.createElement("span"); sp.className = "kp-t"; sp.tabIndex = 0; sp.textContent = text.slice(h.start, h.end);
        var ru = document.createElement("span"); ru.className = "kp-ru"; ru.lang = lg; ru.textContent = " (" + h.term[lg] + ")";
        sp.appendChild(ru); frag.appendChild(sp); pos = h.end; count++;
      });
      frag.appendChild(document.createTextNode(text.slice(pos)));
      node.parentNode.replaceChild(frag, node);
    });
    return count;
  }
  function unmark(scope) {
    Array.prototype.slice.call(scope.querySelectorAll(".kp-t")).forEach(function (sp) {
      var ru = sp.querySelector(".kp-ru"); if (ru) ru.remove();
      sp.replaceWith(document.createTextNode(sp.textContent));
    });
    scope.normalize();
  }
  var head = document.querySelector(".lecture-head"), article = document.querySelector("article.content");
  if (head && article && /\/lectures\//.test(location.pathname)) {
    css();
    var bar = document.createElement("p"), cur = lang();
    bar.className = "kp-bar";
    bar.innerHTML = '<button type="button" class="kp-chip" data-kp-lang="ru" lang="ru">RU · перевод терминов</button>' +
      '<button type="button" class="kp-chip" data-kp-lang="en" lang="en">EN · term translation</button>' +
      '<a href="' + esc(ROOT) + 'kodpen.html">Кодпен қазақша: сөздік пен жаттығу →</a>';
    head.appendChild(bar);
    var sync = function () { bar.querySelectorAll("[data-kp-lang]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-kp-lang") === cur)); }); };
    var apply = function () { unmark(article); if (cur) data().then(function (t) { mark(article, t, cur); }); };
    bar.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("[data-kp-lang]");
      if (!b) return;
      var l = b.getAttribute("data-kp-lang");
      cur = cur === l ? "" : l; setLang(cur); sync(); apply();
    });
    sync();
    if (cur) apply();
  }

  // ------------------------------------------------------------------ kodpen.html: сөздік пен жаттығу
  var page = document.querySelector(".kodpen");
  if (!page) return;
  css();
  var fail = null;
  data().catch(function (e) { fail = e; return []; }).then(function (terms) {
    var tbody = page.querySelector("[data-kp-rows]"), search = page.querySelector("[data-kp-search]"), cnt = page.querySelector("[data-kp-count]"), box = page.querySelector("[data-kp-quiz]");
    // Сөздік - жабық мазмұн (tools/gate.py). Ол ашылмаса, бос кесте мен үнсіз батырма емес, себебі жазылады: рұқсат керек не желі үзілген
    if (!terms.length) {
      var A = window.AO, shut = (window.AO_GATED || []).indexOf("assets/data/kodpen-terms.js") >= 0 && ([401, 403].indexOf((fail || {}).status) >= 0 || !(A && A.hasSession()));
      box.innerHTML = '<p class="kp-count">' + (shut ? 'Жаттығу мен сөздік мұғалімнің сыныбына қосылған аккаунтпен ашылады: <a href="' + esc(K.ROOT_URL || "") + 'login.html?next=kodpen.html">кіру</a>.' : "Жаттығу мен сөздік жүктелмеді. Интернет байланысын тексеріп, бетті жаңарт.") + "</p>";
      page.querySelector("[aria-labelledby=kp-dict-h]").hidden = true;
    }
    var mastered = function () { return st().m || {}; };
    var draw = function () {
      var q = (search.value || "").trim().toLowerCase(), m = mastered();
      var rows = terms.filter(function (t) { return !q || (t.kz + " " + t.ru + " " + t.en).toLowerCase().indexOf(q) >= 0; });
      tbody.innerHTML = rows.map(function (t) { return "<tr><td>" + esc(t.kz) + (m[t.kz] >= 3 ? ' <span class="kp-ok" title="Меңгерілді">✓</span>' : "") + '</td><td lang="ru">' + esc(t.ru) + '</td><td lang="en">' + esc(t.en) + "</td></tr>"; }).join("");
      var got = terms.filter(function (t) { return m[t.kz] >= 3; }).length;
      cnt.textContent = rows.length + " термин көрсетілді. Меңгерілгені: " + got + "/" + terms.length + ".";
    };
    search.addEventListener("input", draw);
    if (terms.length) draw();
    var tgs = page.querySelectorAll("[data-kp-toggle]");
    var syncT = function () { var l = lang(); tgs.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-kp-toggle") === l)); }); };
    tgs.forEach(function (b) {
      b.addEventListener("click", function () {
        var l = b.getAttribute("data-kp-toggle"), next = lang() === l ? "" : l;
        setLang(next); syncT();
        K.toast(next === "ru" ? "Лекцияларда орысша аударма қосулы" : next === "en" ? "Лекцияларда ағылшынша аударма қосулы" : "Аударма өшірілді");
      });
    });
    syncT();
    var qs = [], i = 0, score = 0;
    var ask = function () {
      if (i >= qs.length) {
        box.innerHTML = '<p class="kp-score" role="status"><b>' + score + "/" + qs.length + '</b> дұрыс. <span lang="ru">Верно ' + score + " из " + qs.length + '.</span></p><p><button type="button" class="btn gold" data-kp-start="' + (qs[0] ? qs[0].from : "ru") + '">Тағы бір раунд</button></p>';
        draw(); return;
      }
      var q = qs[i];
      box.innerHTML = '<p class="kp-q"><span class="kp-n">' + (i + 1) + "/" + qs.length + '</span> Қазақшасы қалай? <b lang="' + q.from + '">' + esc(q.prompt) + '</b> <small lang="' + (q.from === "ru" ? "en" : "ru") + '">(' + esc(q.from === "ru" ? q.en : q.ru) + ')</small></p><div class="kp-opts">' +
        q.options.map(function (o) { return '<button type="button" class="kp-opt" data-o="' + esc(o) + '">' + esc(o) + "</button>"; }).join("") + '</div><p class="kp-fb" role="status"></p>';
    };
    box.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("button");
      if (!b) return;
      if (b.hasAttribute("data-kp-start")) { qs = quiz(terms, mastered(), 10, null, b.getAttribute("data-kp-start") || "ru"); i = 0; score = 0; ask(); return; }
      if (!b.classList.contains("kp-opt") || box.querySelector(".kp-opt[disabled]")) return;
      var q = qs[i], r = grade(mastered(), q, b.getAttribute("data-o")), s = st();
      s.m = r.mastered; save(s);
      if (r.ok) score++;
      box.querySelectorAll(".kp-opt").forEach(function (x) { x.disabled = true; if (x.getAttribute("data-o") === q.answer) x.classList.add("ok"); });
      if (!r.ok) b.classList.add("bad");
      box.querySelector(".kp-fb").textContent = r.ok ? "Дұрыс!" : "Дұрысы: " + q.answer;
      setTimeout(function () { i++; ask(); var f = box.querySelector("button"); if (f) f.focus(); }, r.ok ? 700 : 1600);
    });
  });
})(typeof window !== "undefined" ? window : this);
