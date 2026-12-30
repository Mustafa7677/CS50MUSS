/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. Harvard CS50 материалдары мен үшінші тарап компоненттері өз лицензияларымен қалады. */
// AO17 - интерактив элементтер

(function () {
  // Сайттың түбір мекенжайы (main.js-тің орнынан анықталады: file:// пен GitHub Pages-те де жұмыс істейді)
  const ROOT_URL = new URL("../../", document.currentScript.src).href;
  // Курс: CS50x - түбірде (lectures/), басқалары өз қалтасында (python/lectures/ т.б.).
  // CS50x-тің прогресс кілттері бұрынғыдай (week-0), басқа курстарда курс атымен (python:week-0) - шатаспайды.
  const COURSE = (location.pathname.match(/\/(python|sql|ai|web|cpp|java|en|math)\/(?:lectures\/[\w-]+\.html|index\.html)?$/) || location.pathname.match(/\/(en|math)\/[\w-]+\.html$/) || [])[1] || "x";
  const PAGE = (() => { const n = (location.pathname.match(/lectures\/([\w-]+)\.html$/) || [])[1]; return n ? (COURSE === "x" ? n : COURSE + ":" + n) : null; })();
  // Сабақ беті - тыныш: «кино» қабаты (кадр ауысуы, сахналар, ашылу) тек басқа беттерде.
  // Кадр ауысуын CSS өшіреді (style.css: :root.is-lesson::view-transition-*); skipTransition() қолданбаймыз - ол уәдені қабылдамай, консольге қате шығарады
  if (PAGE) document.documentElement.classList.add("is-lesson");

  // Ашық метрикалар (metrics.html): cookie-сіз жалпы санақ. Жіберілетіні тек (түр, академия не бет жолы):
  // ID, IP, құрылғы туралы ештеңе жоқ. Әр түр құрылғыда күніне бір рет. Тек түпнұсқа мекенжайда; DNT/GPC не
  // «cs50kz:noanalytics» болса - мүлде жібермейміз. Кесте мен функциялар: supabase/schema.sql (cs50kz_metrics).
  const METRICS_API = "https://fuzkjjfpknnpauykzfip.supabase.co/rest/v1/rpc/";
  const METRICS_KEY = "sb_publishable_Pc_d_L6MuzJI8_Ugs3QZ1Q_LqnRfzk_";
  function trackingOff() {
    try { if (localStorage.getItem("cs50kz:noanalytics") === "1") return true; } catch (e) { return true; }
    return location.hostname !== "mustafa7677.github.io" || navigator.doNotTrack === "1" || navigator.globalPrivacyControl === true;
  }
  // Ашық нәтиже тақтасы (assets/js/ao-outcomes.js, metrics.html#outcomes): бірінші талпыныстың себеті (0-4), нақты пайыз емес
  function outcome(kind, course, pct) {
    const p = Math.max(0, Math.min(100, +pct || 0)), b = p < 40 ? 0 : p < 55 ? 1 : p < 70 ? 2 : p < 85 ? 3 : 4;
    track(kind, `${/^(x|python|sql|ai|web|cpp|java|en|math)$/.test(course) ? course : "x"}/${b}`);
  }
  function track(kind, key) {
    if (trackingOff()) return;
    const day = new Date().toISOString().slice(0, 10), mark = `${kind}:${key || ""}`;
    let seen;
    try { seen = JSON.parse(localStorage.getItem("cs50kz:sent") || "{}"); } catch (e) { seen = {}; }
    if (!seen || typeof seen !== "object" || seen.d !== day) seen = { d: day, k: [] };
    if (!Array.isArray(seen.k)) seen.k = [];
    if (seen.k.includes(mark)) return;
    seen.k.push(mark);
    try { localStorage.setItem("cs50kz:sent", JSON.stringify(seen)); } catch (e) { return; }
    fetch(METRICS_API + "cs50kz_track", { method: "POST", keepalive: true, headers: { apikey: METRICS_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ p_kind: kind, p_key: key || "" }) }).catch(() => {});
  }
  const SITE_PATH = (() => { try { return decodeURIComponent(location.pathname).replace(/^.*?\/CS50MUSS\//, "").replace(/^\//, "").toLowerCase() || "index.html"; } catch (e) { return ""; } })();
  function trackVisit() {
    const ac = ["en", "math"].includes(COURSE) ? COURSE : (PAGE || /^(python|sql|ai|web|cpp|java)\//.test(SITE_PATH) || SITE_PATH === "programming.html") ? "code" : "site";
    let first = null;
    try { first = localStorage.getItem("cs50kz:first"); if (!first) localStorage.setItem("cs50kz:first", new Date().toISOString().slice(0, 10)); } catch (e) { /* жоқ */ }
    track("visit", "all"); // бүкіл сайт бойынша белсенді құрылғы
    track("visit", ac);
    if (first && first !== new Date().toISOString().slice(0, 10)) track("return", "");
    if (PAGE) track("lesson", SITE_PATH);
  }

  // Көшірмеден қорғау: сайт ресми мекенжайдан тыс жерде ашылса, түпнұсқаға сілтеме беретін ескерту көрсетеді.
  // (Тек GitHub Pages-тегі түпнұсқа, жергілікті сервер және file:// үшін көрсетілмейді. Өз доменіңізді қоссаңыз - тізімге қосыңыз.)
  (function () {
    const OFFICIAL = ["mustafa7677.github.io", "localhost", "127.0.0.1", "[::1]", ""];
    if (OFFICIAL.indexOf(location.hostname) !== -1 || location.protocol === "file:") return;
    const show = () => {
      if (document.getElementById("clone-notice")) return;
      const d = document.createElement("div");
      d.id = "clone-notice"; d.setAttribute("role", "alert");
      d.style.cssText = "position:fixed;left:0;right:0;bottom:0;z-index:99999;background:#7a1010;color:#fff;padding:12px 16px;font:600 15px/1.45 system-ui,sans-serif;text-align:center;box-shadow:0 -6px 24px rgba(0,0,0,.35)";
      d.innerHTML = 'Назар аударыңыз: бұл - «AO17» сайтының <b>көшірмесі</b> болуы мүмкін. Түпнұсқа: <a href="https://mustafa7677.github.io/CS50MUSS/" style="color:#ffd75e">mustafa7677.github.io/CS50MUSS</a>. Авторлары: AO17 командасы (Tutkabayeva Gulzat, Toktybay Dastan, Magzhan Romanov, Kopenova Merey, Sagid Mustafa). © 2026, барлық құқықтар қорғалған; Harvard CS50 аудармалары - CC BY-NC-SA 4.0. Лицензиялар: <a href="https://mustafa7677.github.io/CS50MUSS/copyright.html" style="color:#ffd75e">авторлық құқық беті</a>.';
      document.body.appendChild(d);
    };
    if (document.body) show(); else document.addEventListener("DOMContentLoaded", show);
    new MutationObserver(show).observe(document.documentElement, { childList: true, subtree: true });
  })();

  // Түнгі / күндізгі режим
  const root = document.documentElement;
  try {
    const saved = localStorage.getItem("theme");
    if (saved) root.dataset.theme = saved;
  } catch (e) {}

  // Оқу баптаулары (қаріп өлшемі, жол аралығы, ені, анимация)
  const PREF_KEY = "cs50kz:prefs";
  function applyPrefs(pr) {
    root.style.setProperty("--fs", pr.fs + "px");
    root.style.setProperty("--lh", pr.lh);
    root.style.setProperty("--cw", pr.cw + "px");
    root.classList.toggle("reduce-motion", !!pr.rm);
    // Қолжетімділік: жоғары контраст, оқуға жеңіл мәтін, айқын фокус, код оқушысы батырмалары (assets/js/ao-a11y.js)
    root.classList.toggle("a11y-hc", !!pr.hc);
    root.classList.toggle("a11y-read", !!pr.rd);
    root.classList.toggle("a11y-focus", !!pr.fv);
    root.classList.toggle("a11y-cr", !!pr.cr);
  }
  function loadPrefs() {
    const pr = readJson(PREF_KEY, {});
    return { fs: pr.fs || 17, lh: pr.lh || 1.7, cw: pr.cw || 760, rm: !!pr.rm, hc: !!pr.hc, rd: !!pr.rd, fv: !!pr.fv, cr: !!pr.cr };
  }
  applyPrefs(loadPrefs());
  // Басты беттегі оқиға сахналары тек қозғалыс азайтылмаған кезде ойналады (әйтпесе бәрі соңғы күйінде тұрады)
  if (!loadPrefs().rm && !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) root.classList.add("st-js");
  // Басты беттің ашылу сәті (шаңырақ күнге айналады) сессияда бір рет: қайта келгенде мәтін бірден шығады
  try { if (sessionStorage.getItem("ao17:intro")) root.classList.add("st-seen"); } catch (e) { root.classList.add("st-seen"); }
  // «АЛАШ 1917» өтуінің екінші жартысы: пластина бірінші кадрда тұруы үшін класс осы жерде (body әлі жоқ кезде) қойылады
  try {
    if (root.classList.contains("st-js")) {
      const t = JSON.parse(sessionStorage.getItem("ao17:tx") || "null");
      const nav = (performance.getEntriesByType && performance.getEntriesByType("navigation")[0]) || {};
      if (t && Date.now() - t.t < 5000 && nav.type !== "back_forward") root.classList.add("tx-in", "tx-in-" + t.k);
      else {
        const pt = JSON.parse(sessionStorage.getItem("ao17:portal") || "null");
        if (pt && nav.type === "back_forward" && pt.from === location.pathname) root.classList.add("tx-back", "tx-back-" + pt.k);
      }
      sessionStorage.removeItem("ao17:tx");
    }
  } catch (e) { /* жеке режим */ }
  // Әлсіз құрылғы не трафик үнемдеу: жеңіл режим (қағаз түйіршігі, параллакс, ауыр сүзгілер жоқ; өтулер қысқа)
  try {
    const nc = navigator.connection || {};
    if (nc.saveData || (navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2)) root.classList.add("lite");
  } catch (e) { /* ескі браузер */ }
  // Академия мінезі (Дизайн 5.0): бет қай академияға тиесілі - түсі, фактурасы, өту сипаты осыдан
  root.dataset.ac = /\/en\//.test(location.pathname) ? "en" : /\/math\//.test(location.pathname) ? "math"
    : /\/(python|sql|ai|web|cpp|java)\/|\/lectures\/|\/(programming|courses|playground|practice|debug|flask|projects|map|cheatsheet|exam|games|detective|viz|flashcards)\.html$/.test(location.pathname) ? "code" : "core";
  // ---------- Беттер арасындағы өту грамматикасы (View Transitions, Chrome/Edge/Safari 18+) ----------
  // Әр бет сайт картасында орны бар сахна: деңгейі (басты 0, академия 1, құрал 1.5, курс 2, сабақ 3), тобы, академиясы, реті.
  // Өтудің түрі екі беттің орнынан шығады, сондықтан «артқа» батырмасы өздігінен кері қозғалыс береді:
  //   home - шаңыраққа қайту; iris - шаңырақтан түскен жарық (басты беттен); archive - мұрағат суреті шығады (Алаш);
  //   dive - тереңге: таңдалған карточка жаңа беттің тақырыбына айналады; rise - кері: тақырып карточкаға оралады;
  //   page-f / page-b - сабақтан сабаққа кітап парағы; cross-f / cross-b - академия ауысуы; side-f / side-b - бір деңгейдегі құралдар.
  //   sr-f / sr-b - 8D академиялары: сары жиекті қара шымылдық сабақ нөмірімен экранды кесіп өтеді.
  // Академия өтуі (tx) өзінің «АЛАШ 1917» сахнасымен жүреді, ол кезде браузердің өтуі өшеді.
  const SITE_BASE = (() => {
    const s = document.currentScript && document.currentScript.src;
    return s ? new URL(s).pathname.replace(/assets\/js\/main\.js$/, "") : "/";
  })();
  const TOOLS = ["map.html", "practice.html", "playground.html", "cheatsheet.html", "glossary.html", "flashcards.html", "viz.html", "debug.html", "games.html", "detective.html", "flask.html", "projects.html", "exam.html"];
  const INFO = ["about.html", "alash.html", "certificate.html", "teacher.html", "profile.html", "partners.html", "metrics.html", "copyright.html", "404.html"];
  const AC_ORDER = { code: 0, en: 1, math: 2, core: 3 };
  const SR_ORDER = ["waves", "se", "is"];
  function routeOf(u) {
    let p;
    try { const x = new URL(u, location.href); if (x.origin !== location.origin) return null; p = x.pathname; } catch (e) { return null; }
    if (p.indexOf(SITE_BASE) !== 0) return null;
    p = p.slice(SITE_BASE.length);
    if (p === "" || /\/$/.test(p)) p += "index.html";
    let m;
    if (p === "index.html") return { p, lv: 0, grp: "home", ac: "core", ord: 0 };
    if ((m = p.match(/^(?:(\w+)\/)?lectures\/week-(\d+)\.html$/))) {
      const c = m[1] || "x";
      return { p, lv: 3, grp: "lec:" + c, ac: c === "en" ? "en" : c === "math" ? "math" : "code", ord: +m[2] };
    }
    if ((m = p.match(/^(en|math)\/index\.html$/))) return { p, lv: 1, grp: "hub", ac: m[1], ord: AC_ORDER[m[1]] };
    if (p === "lectures.html") return { p, lv: 2, grp: "course", ac: "code", ord: -1 };   // CS50x курсының беті (бұрын басты бетте)
    if (p === "programming.html" || p === "courses.html") return { p, lv: 1, grp: "hub", ac: "code", ord: 0 };
    if ((m = p.match(/^(python|sql|ai|web|cpp|java)\/index\.html$/))) return { p, lv: 2, grp: "course", ac: "code", ord: "python sql ai web cpp java".split(" ").indexOf(m[1]) };
    if ((m = p.match(/^(en|math)\/(\w+)\.html$/))) return { p, lv: 2, grp: "tool:" + m[1], ac: m[1], ord: m[2].charCodeAt(0) };
    if (TOOLS.indexOf(p) >= 0) return { p, lv: 1.5, grp: "tools", ac: "code", ord: TOOLS.indexOf(p) };
    if (p === "alash.html") return { p, lv: 1.5, grp: "archive", ac: "core", ord: 1 };
    // 8D академиялары (толқын, SE, IS): өз «көрме» өтуі бар (showroom.css, 10-бөлім); деңгейі мен жолы бұрынғыдай
    if ((m = p.match(/^academy\/(waves|se|is)\/(?:index|s(\d+))\.html$/))) return { p, lv: 1.5, grp: "sr", ac: "core", ord: SR_ORDER.indexOf(m[1]) * 100 + (+m[2] || 0), sr: m[1], n: +m[2] || 0 };
    return { p, lv: 1.5, grp: "info", ac: "core", ord: INFO.indexOf(p) };
  }
  function routeKind(fromUrl, toUrl) {
    const a = routeOf(fromUrl), b = routeOf(toUrl);
    if (!a || !b || a.p === b.p) return null;
    if (b.lv === 0) return "home";
    if (a.lv === 0) return "iris";
    // 8D көрмесіне кіру не оның ішінде жүру: шымылдық алға (sr-f) не кері (sr-b) жабылып ашылады
    if (b.grp === "sr") return a.grp === "sr" && b.ord < a.ord ? "sr-b" : "sr-f";
    if (b.grp === "archive") return "archive";
    if (a.grp === b.grp && a.lv === 3) return b.ord > a.ord ? "page-f" : "page-b";
    if (b.lv > a.lv) return "dive";
    if (b.lv < a.lv) return "rise";
    if (a.ac !== b.ac) return AC_ORDER[b.ac] > AC_ORDER[a.ac] ? "cross-f" : "cross-b";
    return b.ord >= a.ord ? "side-f" : "side-b";
  }
  window.AO17Motion = { routeOf, routeKind };
  // Ортақ элемент: «карточка -> тақырып». Ескі бетте басылған сілтеменің карточкасы, жаңа бетте тақырып блогы бір атқа ие болады.
  const HERO_SEL = ".content .lecture-head, .cx-hero, .py-hero, .gx-hero, .ar-head, .nf";
  const CARD_SEL = "[class*='card'], [class*='tile'], .week-card, .pa-path, .cm-row, li";
  let lastLink = null, lastPt = null;
  document.addEventListener("click", (e) => { const a = e.target.closest && e.target.closest("a[href]"); if (a) { lastLink = a; lastPt = e.clientX || e.clientY ? [e.clientX, e.clientY] : null; } }, true);
  const named = [];
  function vtName(el, name) { if (el) { el.style.viewTransitionName = name; named.push(el); } }
  function vtClear() { named.splice(0).forEach((el) => { el.style.viewTransitionName = ""; }); }
  function heroOf(doc) {
    const h = doc.querySelector(HERO_SEL);
    return h ? [h, h.querySelector("h1")] : [null, null];
  }
  function cardFor(url) {
    let link = lastLink && lastLink.isConnected && lastLink.href.split("#")[0] === url.split("#")[0] ? lastLink : null;
    if (!link) link = [...document.querySelectorAll("main a[href], .content a[href], .layout a[href]")].find((a) => a.href.split("#")[0] === url.split("#")[0] && !a.closest(".topbar, .footer, .toc, .pager, .course-menu"));
    if (!link) return [null, null];
    const card = link.closest(CARD_SEL) || link;
    const r = card.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight || r.width > innerWidth * .98) return [null, null];  // экраннан тыс не тым үлкен: ортақ элемент жоқ
    return [card, card.querySelector("h3, h2, strong, b, .title") || null];
  }
  function motionStill() { return root.classList.contains("reduce-motion") || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); }
  window.addEventListener("pageswap", (e) => {
    if (e.viewTransition) quiet(e.viewTransition);
    if (!e.viewTransition || motionStill()) return;
    try {
      const to = e.activation && e.activation.entry && e.activation.entry.url;
      const kind = routeKind(location.href, to);
      if (!kind) return;
      try { sessionStorage.setItem("ao17:vtpt", JSON.stringify(lastPt ? [lastPt[0] / innerWidth, lastPt[1] / innerHeight] : [.5, .4])); } catch (er) { /* жеке режим */ }
      if (kind === "dive") { const [c, t] = cardFor(to); vtName(c, "ao-hero"); if (t) vtName(t, "ao-title"); }
      else if (kind === "rise") { const [h, t] = heroOf(document); vtName(h, "ao-hero"); vtName(t, "ao-title"); }
    } catch (er) { /* ескі браузер */ }
  });
  // 8D шымылдығы: жаңа беттің академиясы мен сабақ нөмірі жазылған тақта; тек өту кезінде көрінеді (showroom.css, 10-бөлім)
  function srCurtain(url) {
    const r = routeOf(url);
    if (!r || r.grp !== "sr" || root.classList.contains("lite")) return null;
    const c = document.createElement("div");
    c.className = "sr-curtain";
    c.setAttribute("aria-hidden", "true");
    const tag = document.createElement("span"), big = document.createElement("b");
    tag.textContent = "8D · " + (r.sr === "waves" ? "WAVES" : r.sr.toUpperCase());
    big.textContent = r.n ? String(r.n).padStart(2, "0") : r.sr === "waves" ? "8D" : r.sr.toUpperCase();
    c.append(tag, big);
    (document.body || root).appendChild(c);
    return c;
  }
  // тоқтатылған ауысудың (терезе өлшемі өзгерді, бет ерте ашылды) уәделері қатемен аяқталады - оларды «ұстамасақ», консольге қате шығады
  const quiet = (vt) => [vt.ready, vt.finished, vt.updateCallbackDone].forEach((p) => { if (p && p.catch) p.catch(() => {}); });
  window.addEventListener("pagereveal", (e) => {
    if (!e.viewTransition) return;
    quiet(e.viewTransition);
    if (root.classList.contains("tx-in") || root.classList.contains("tx-back")) { e.viewTransition.types.add("tx"); return; }
    if (motionStill()) { e.viewTransition.skipTransition(); return; }
    try {
      const from = window.navigation && navigation.activation && navigation.activation.from && navigation.activation.from.url;
      const kind = routeKind(from, location.href);
      if (!kind) return;
      e.viewTransition.types.add(kind);
      root.dataset.vt = kind;
      // сия басылған нүктеден жайылады (жаңа беттің өлшемімен)
      try {
        const pt = JSON.parse(sessionStorage.getItem("ao17:vtpt") || "null") || [.5, .4];
        root.style.setProperty("--vx", (pt[0] * 100).toFixed(1) + "vw");
        root.style.setProperty("--vy", (pt[1] * 100).toFixed(1) + "vh");
      } catch (er) { /* жеке режим */ }
      if (kind === "dive") { const [h, t] = heroOf(document); vtName(h, "ao-hero"); vtName(t, "ao-title"); }
      else if (kind === "rise") { const [c, t] = cardFor(from); vtName(c, "ao-hero"); if (t) vtName(t, "ao-title"); }
      const curtain = /^sr-/.test(kind) ? srCurtain(location.href) : null;
      e.viewTransition.finished.finally(() => { vtClear(); delete root.dataset.vt; if (curtain) curtain.remove(); }).catch(() => {});
    } catch (er) { /* ескі браузер */ }
  });
  // View Transitions жоқ браузерде (Firefox): ақ жарқылсыз, мазмұн қағаздан жұмсақ шығады
  if (!("onpagereveal" in window)) root.classList.add("no-vt");
  // Сілтемеге меңзер тұрғанда келесі бетті алдын ала жүктейміз (тек prefetch: бет орындалмайды, санақ жіберілмейді)
  try {
    if (HTMLScriptElement.supports && HTMLScriptElement.supports("speculationrules")) {
      const sr = document.createElement("script");
      sr.type = "speculationrules";
      sr.textContent = JSON.stringify({ prefetch: [{ source: "document", where: { and: [{ href_matches: SITE_BASE + "*" }, { not: { selector_matches: "[download], [target=_blank]" } }] }, eagerness: "moderate" }] });
      document.head.appendChild(sr);
    }
  } catch (e) { /* қолдамайды */ }

  document.addEventListener("DOMContentLoaded", () => {
    // Жылжыған кезде блоктардың біртіндеп көрінуі және баннердегі сандар
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches || root.classList.contains("reduce-motion");
    if (!still && "IntersectionObserver" in window) {
      // Тапсырма мен сұрақ ешқашан жасырылмайды: оқушы оларды бірден көруі керек
      const items = document.querySelectorAll(".week-card, .feature, .tool, .content h2, .callout");
      // Өлшемді өзіміз оқымаймыз (layout мәжбүрлемейміз): бірінші есепте экраннан тыс тұрғандарын ғана жасырамыз
      const seen = new WeakSet();
      const io = new IntersectionObserver((ents) => {
        ents.forEach((e) => {
          const el = e.target;
          if (!seen.has(el)) {
            seen.add(el);
            if (e.isIntersecting || e.boundingClientRect.top < 0) { io.unobserve(el); return; }
            el.classList.add("reveal");
            el.style.setProperty("--d", (Math.round(e.boundingClientRect.left / 300) % 3) * 70 + "ms");
            return;
          }
          // Экраннан жылдам өтіп кетсе де (жоғарыда қалса) жасырын қалмасын
          if (!e.isIntersecting && e.boundingClientRect.top > 0) return;
          el.classList.add("in");
          io.unobserve(el);
          setTimeout(() => el.classList.remove("reveal", "in"), 900);
        });
      }, { rootMargin: "0px 0px -8% 0px" });
      items.forEach((el) => io.observe(el));
      // Сілтемемен (#бөлім) не жылдам айналдырып секіргенде IntersectionObserver аттап өткен блоктарға хабар бермейді:
      // экраннан жоғары не экранда тұрған, әлі жасырын блоктардың бәрін бірден көрсетеміз.
      let fq = 0;
      const flush = () => {
        fq = 0;
        const h = innerHeight;
        document.querySelectorAll(".reveal:not(.in), .cine-wait:not(.cine-in)").forEach((el) => {
          if (el.getBoundingClientRect().top < h) { el.classList.add(el.classList.contains("reveal") ? "in" : "cine-in"); setTimeout(() => el.classList.remove("reveal", "in", "cine-wait", "cine-in"), 900); }
        });
      };
      const later = () => { if (!fq) fq = setTimeout(flush, 120); };
      addEventListener("scroll", later, { passive: true });
      addEventListener("hashchange", later);
      document.querySelectorAll(".hero-stats [data-count]").forEach((b) => {
        const n = +b.dataset.count, t0 = performance.now();
        const step = (t) => {
          const k = Math.min(1, (t - t0) / 1100);
          b.textContent = Math.round(n * (1 - Math.pow(1 - k, 3)));
          if (k < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    }

    // Басты беттегі аударма прогресі
    const bar = document.querySelector(".progress-bar span");
    if (bar) {
      const cards = document.querySelectorAll(".week-card");
      const ready = document.querySelectorAll(".week-card .status.ready").length;
      const count = document.querySelector(".ready-count");
      if (count) count.textContent = `${ready} / ${cards.length}`;
      requestAnimationFrame(() => (bar.style.width = `${(ready / cards.length) * 100}%`));
    }

    const toggle = document.querySelector(".theme-toggle");
    if (toggle) {
      const isDark = () =>
        root.dataset.theme === "dark" ||
        (!root.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches);
      const render = () => (toggle.textContent = isDark() ? "☀" : "☾");
      render();
      toggle.addEventListener("click", () => {
        root.dataset.theme = isDark() ? "light" : "dark";
        if (root.dataset.theme === "dark") mark("dark");
        try { localStorage.setItem("theme", root.dataset.theme); } catch (e) {}
        render();
      });
    }

    if (window.hljs) document.querySelectorAll("pre code").forEach((el) => window.hljs.highlightElement(el));
    addCopyButtons();
    buildToc();
    initQuizzes();
    initAnswerChecks();
    initChecklists();
    initSearch();
    initLecturePage();
    initDashboard();
    initQuote();
    initCourseHome();
    initWideTables();
    initCourseCards();
    initStory();
    initPortal();
    initJourney();
    initPortalLinks();
    initArrival();
    initTryCode();
    initAlash();
    document.querySelectorAll(".tb").forEach((el) => { // мұғалім сахнасы: көрінгенде бір рет ашылады
      if (!("IntersectionObserver" in window)) return el.classList.add("is-on");
      const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { el.classList.add("is-on"); io.disconnect(); } }, { threshold: 0.25 });
      io.observe(el);
    });
    initGoldenThread();
    initCompass();
    initBottomNav();
    initLessonBar();
    initConstellation();
    initFilm();
    initCinema();
    initFooter();
    initAcademyCode();
    initBeginnerPath();
    initCourseMenu();
    initMathHelper();
    initCheatsheet();
    myCourses(document.querySelector(".my-courses"));
    if (PAGE || document.body.dataset.course) { try { localStorage.setItem("cs50kz:lastcourse", JSON.stringify(COURSE)); } catch (e) {} }
    initAlashPortraits();
    initAlashDoc();
    initResultReplay();
    initHeroDepth();
    initCrumbs();
    initChapters();
    initListMotion();
    initKeyboardArrival();
    document.querySelectorAll(".qt-slot").forEach(miniQuote);
    initPythonRunner();
    initSqlRunner();
    initWebPreview();
    initPlayground();
    initGlossary();
    initCertificate();
    initServiceWorker();
    (window.requestIdleCallback || ((f) => setTimeout(f, 1500)))(trackVisit);
    window.CS50KZ = { track, outcome, trackingOff, logDay, myCourses, unitLabel, parseCode, courseRows, botaSay, ROOT_URL, loadScript, escapeHtml, celebrate, toast, unsaved, mark, check: checkAchievements, getPyodide, getDb, bump: weekBump, profile, achievements: () => achievementList(), totalLectures: () => COURSE_META.reduce((n, c) => n + c.total, 0), COURSE_META, summary: summaryData, certStatus, certId, certVerifyCode, verifiedCourses, CERT_TASKS, ORDER, dayKey, COURSE, readJson };
    if (document.querySelector(".viz, .flashcards, .daily-card, .mixed-quiz, .bug-hunt, .course-map, .trace-quiz, .autograder, .weekly, .sql-grader, .js-grader, .detective, .web-lab, .homepage-check")) loadScript("assets/js/labs.js");
    if (document.querySelector(".flask-lab")) loadScript("assets/js/flask.js");
    if (document.querySelector("pre")) loadScript("assets/js/ao-a11y.js").catch(() => {});   // код оқушысы: экран оқу құралына жол-жолымен
    if (document.querySelector(".exam")) loadScript("assets/js/exam.js");
    if (document.querySelector(".om")) loadScript("assets/js/metrics.js");
    if (document.querySelector(".inv-form")) loadScript("assets/js/feedback.js"); // өтінім формасы бірден жұмыс істесін
    if (document.querySelector(".profile")) loadScript("assets/js/profile.js");
    if (document.querySelector(".bota2")) loadScript("assets/js/ao-bota2.js");   // Бота 2: ЖИ-көмекші (bota2.html, supabase/functions/bota-ai)
    if (document.querySelector(".aa")) loadScript("assets/js/ao-ata.js");   // Ата-анаға апталық есеп (ata-ana.html)
    if (document.querySelector(".ol")) loadScript("assets/js/ao-olimp.js");   // Олимпиадаға дайындық (olimp.html)
    if (document.querySelector(".km")) loadScript("assets/js/ao-komekshi.js");   // Мұғалімнің көмекшісі (komekshi.html)
    // «Кодпен қазақша»: бағдарламалау лекцияларында орысша аударма батырмасы және kodpen.html беті
    if (document.querySelector(".kodpen") || (/^(x|python|sql|ai|web|cpp|java)$/.test(COURSE) && PAGE)) loadScript("assets/js/ao-kodpen.js").catch(() => {});
    // Ауыл режимі: auyl.html беті және мұғалімнің тапсырма QR-коды (#task=KZT1.…) кез келген бетте қабылданады
    if (document.querySelector(".auyl") || /[#&]task=KZT1\./.test(location.hash)) loadScript("assets/js/ao-auyl.js");
    if (document.querySelector("[data-ao-next]")) loadScript("assets/js/ao-next.js");
    // Бұлттық синхрондау: қосылған болса әр бетте, профиль мен мұғалім бетінде әрқашан
    if (readJson("cs50kz:cloud", {}).on || document.querySelector(".profile, .teacher")) loadScript("assets/js/cloud.js").catch(() => {});
    // AO17 аккаунты: кірген болса, прогресс серверге (ao_progress) өзі синхрондалады; жабық платформа беттері ao.js-ті өзі қосады
    let aoAuth = null; try { aoAuth = localStorage.getItem("ao17:auth"); } catch (e) {}
    if (aoAuth && !document.querySelector(".ao-page")) loadScript("assets/js/ao.js").then(() => window.AO.startSync()).catch(() => {});
    // Кері байланыс: бет жүктеліп болған соң, асықпай
    (window.requestIdleCallback || ((f) => setTimeout(f, 800)))(() => loadScript("assets/js/feedback.js").catch(() => {}));
    initAchievements();
    initPrefs();
    initShare();
    initTeacher();
  });

  // Код блоктарына «Көшіру» батырмасы
  function addCopyButtons() {
    document.querySelectorAll("pre:not(.py-win-code):not(.axc-code):not(.mk-pre)").forEach((pre) => {   // .mk-pre: Мансап академиясының құралдарында өз батырмасы бар
      if (pre.closest(".ce")) return;   // Code Exam Academy: шығыс таспасы мен код қадамдары - жауап, көшірілмейді; интерфейсі ағылшынша
      const btn = document.createElement("button");
      btn.className = "copy-btn";
      btn.type = "button";
      btn.textContent = "Көшіру";
      btn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(pre.querySelector("code")?.innerText ?? pre.innerText);
          btn.textContent = "Көшірілді ✓";
        } catch (e) {
          btn.textContent = "Қате";
        }
        setTimeout(() => (btn.textContent = "Көшіру"), 1500);
      });
      pre.appendChild(btn);
    });
  }

  // Мазмұнды h2/h3 тақырыптарынан автоматты түрде құрастыру
  function buildToc() {
    const toc = document.querySelector(".toc ol");
    const content = document.querySelector(".content");
    if (!toc || !content) return;

    const headings = content.querySelectorAll("h2[id], h3[id]");
    headings.forEach((h) => {
      const li = document.createElement("li");
      if (h.tagName === "H3") li.className = "sub";
      const a = document.createElement("a");
      a.href = "#" + h.id;
      a.textContent = h.textContent;
      li.appendChild(a);
      toc.appendChild(li);
    });

    // Телефонда мазмұны жиналып тұрады
    const tocBox = toc.closest(".toc");
    const tocTitle = tocBox && tocBox.querySelector("h4");
    if (tocTitle) {
      const tb = document.createElement("button");
      tb.type = "button";
      tb.className = "toc-toggle";
      tb.textContent = tocTitle.textContent;
      tb.setAttribute("aria-expanded", "false");
      tocTitle.textContent = "";
      tocTitle.appendChild(tb);
      const flip = () => tb.setAttribute("aria-expanded", String(tocBox.classList.toggle("open")));
      tocTitle.addEventListener("click", flip);
      toc.addEventListener("click", (e) => { if (e.target.tagName === "A") tocBox.classList.remove("open"); });
    }

    const links = toc.querySelectorAll("a");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          links.forEach((l) => l.classList.toggle("active", l.getAttribute("href") === "#" + entry.target.id));
        });
      },
      { rootMargin: "-80px 0px -70% 0px" }
    );
    headings.forEach((h) => observer.observe(h));
  }

  // Тест: <div class="question" data-answer="b"> ... <input type="radio" value="b"> ...
  function initQuizzes() {
    document.querySelectorAll(".quiz").forEach((quiz, qi) => {
      quiz.querySelectorAll(".question").forEach((q, i) => {
        q.querySelectorAll("input[type=radio]").forEach((r) => (r.name = `quiz${qi}-q${i}`));
      });

      const btn = quiz.querySelector(".quiz-check");
      const result = quiz.querySelector(".result");
      if (!btn) return;

      btn.addEventListener("click", () => {
        let correct = 0;
        const questions = quiz.querySelectorAll(".question");
        questions.forEach((q) => {
          q.classList.add("answered");
          q.querySelectorAll("label").forEach((l) => l.classList.remove("correct", "wrong"));
          const answer = q.dataset.answer;
          const chosen = q.querySelector("input:checked");
          q.querySelectorAll("input").forEach((input) => {
            if (input.value === answer) input.closest("label").classList.add("correct");
          });
          if (chosen && chosen.value === answer) correct++;
          else if (chosen) chosen.closest("label").classList.add("wrong");
        });
        result.textContent = `Нәтиже: ${correct} / ${questions.length}`;
        result.className = "result " + (correct === questions.length ? "ok" : "bad");
        if (PAGE) {
          const p = Progress.load();
          const prev = p.quiz[PAGE];
          if (!prev && questions.length) outcome("quiz1", COURSE || "x", (100 * correct) / questions.length);   // Ашық нәтиже тақтасы: тек бірінші талпыныс
          if (!prev || correct >= prev.best) p.quiz[PAGE] = { best: correct, total: questions.length };
          Progress.save(p);
          logDay();
          if (correct === questions.length) { celebrate(); botaSay("Керемет! Тестті 100% өттіңіз. Сіз нағыз бағдарламашысыз! 🎉"); }
          checkAchievements();
        }
      });
    });
  }

  // Жауапты тексеру: <div class="answer-check" data-answer="42|қырық екі">
  function initAnswerChecks() {
    document.querySelectorAll(".answer-check").forEach((box) => {
      const input = box.querySelector("input");
      const btn = box.querySelector("button");
      const result = box.querySelector(".result");
      const answers = box.dataset.answer.split("|").map(normalize);
      const check = () => {
        const ok = answers.includes(normalize(input.value));
        result.textContent = ok ? "Дұрыс! ✓" : "Қайталап көріңіз";
        result.className = "result " + (ok ? "ok" : "bad");
      };
      btn.addEventListener("click", check);
      input.addEventListener("keydown", (e) => e.key === "Enter" && check());
    });
  }

  function normalize(s) {
    return s.trim().toLowerCase().replace(/\s+/g, " ");
  }

  // Тапсырманың чек-тізімі: белгіленгендері сақталады
  function initChecklists() {
    document.querySelectorAll(".checklist[data-id]").forEach((list) => {
      const key = "check:" + location.pathname + ":" + list.dataset.id;
      const boxes = [...list.querySelectorAll("input[type=checkbox]")];
      const progress = list.parentElement.querySelector(".progress");
      const state = readJson(key, []);
      boxes.forEach((b, i) => {
        b.checked = !!state[i];
        if (!b.closest("label") && !b.getAttribute("aria-label")) b.setAttribute("aria-label", (b.parentElement.textContent || "").trim().slice(0, 140));
      });

      const update = () => {
        const done = boxes.filter((b) => b.checked).length;
        if (progress) {
          progress.textContent = done === boxes.length
            ? "Барлық тексеруден өтті! 🎉"
            : `Орындалды: ${done} / ${boxes.length}`;
        }
        try { localStorage.setItem(key, JSON.stringify(boxes.map((b) => b.checked))); } catch (e) {}
        if (done === boxes.length) checkAchievements();
      };
      boxes.forEach((b) => b.addEventListener("change", () => {
        update();
        if (b.checked) logDay();
        if (b.checked && boxes.every((x) => x.checked)) quoteCheer("Тапсырма орындалды!"); // тапсырма соңы - ұлағатты сөз
      }));
      update();
    });
  }

  // ---------- Көмекші функциялар ----------
  const loaded = {};
  function loadScript(rel) {
    const src = /^https?:/.test(rel) ? rel : ROOT_URL + rel;
    if (!loaded[src]) {
      // Жабық платформа (dist): жабық дерек файлдары Pages-те жоқ, оларды ao-content функциясы рұқсат болса ғана береді
      const gated = window.AO_GATED && window.AO_GATED.indexOf(rel) >= 0;
      loaded[src] = (gated ? loadScript("assets/js/ao.js").then(() => window.AO.gatedScriptUrl(rel)) : Promise.resolve(src)).then((url) => new Promise((resolve, reject) => {
        const el = document.createElement("script");
        el.src = url;
        el.onload = resolve;
        el.onerror = () => { delete loaded[src]; reject(new Error("script: " + rel)); };
        document.head.appendChild(el);
      })).catch((e) => { delete loaded[src]; throw e; });
    }
    return loaded[src];
  }

  function escapeHtml(s) {
    return String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  }

  // Оқушының прогресі браузерде сақталады (тіркелусіз)
  // Оқушының жеке ID-і: бір рет жасалады, басқа құрылғыға прогреспен бірге көшеді
  function profile() {
    let pr = readJson("cs50kz:profile", {});
    if ( !/^KZ-[0-9A-Z]{4}-[0-9A-Z]{4}$/.test(pr.id || "")) {
      const ABC = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
      const r = new Uint8Array(8);
      (window.crypto || {}).getRandomValues ? crypto.getRandomValues(r) : r.forEach((_, i) => (r[i] = Math.random() * 256));
      const c = [...r].map((x) => ABC[x % ABC.length]).join("");
      pr = { id: `KZ-${c.slice(0, 4)}-${c.slice(4)}`, created: Date.now() };
      try { localStorage.setItem("cs50kz:profile", JSON.stringify(pr)); } catch (e) {}
    }
    return pr;
  }

  const Progress = {
    key: "cs50kz:progress",
    load() {
      const p = readJson(this.key, {});
      const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
      return { read: obj(p.read), quiz: obj(p.quiz), last: obj(p.last).id ? p.last : null, name: typeof p.name === "string" ? p.name : "" };
    },
    save(p) {
      try { localStorage.setItem(this.key, JSON.stringify(p)); } catch (e) {}
    },
    // Орындалған тапсырма (чек-тізім) саны: id = "week-3" (CS50x) не "python:week-3" (басқа курстар)
    tasksDone(id) { return taskMap()[id] || 0; },
  };

  // Барлық «check:<бет>:<тапсырма>» кілттерін бір рет оқып, лекция бойынша толық орындалған тапсырмаларды санайды.
  // Кілттегі бет жолы курсты көрсетеді: .../python/lectures/week-3.html (курс) не .../lectures/week-3.html (CS50x).
  function taskMap() {
    const m = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || !k.startsWith("check:")) continue;
        const h = k.match(/\/(python|sql|ai|web|cpp|java|en|math)\/lectures\/(week-\d+)\.html:/);
        const x = h ? null : k.match(/\/lectures\/(week-\d+|ai)\.html:/);
        const id = h ? h[1] + ":" + h[2] : x ? x[1] : null;
        if (!id) continue;
        const arr = readJson(k, []);
        if (Array.isArray(arr) && arr.length && arr.every(Boolean)) m[id] = (m[id] || 0) + 1;
      }
    } catch (e) {}
    return m;
  }

  function celebrate() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = document.createElement("div");
    box.className = "confetti";
    const colors = ["#f2b705", "#00afca", "#0a4c7a", "#ffd75e", "#3cc8e2"];
    for (let i = 0; i < 80; i++) {
      const c = document.createElement("i");
      c.style.left = Math.random() * 100 + "vw";
      c.style.background = colors[i % colors.length];
      c.style.animationDelay = Math.random() * 0.6 + "s";
      c.style.transform = `rotate(${Math.random() * 360}deg)`;
      box.appendChild(c);
    }
    document.body.appendChild(box);
    setTimeout(() => box.remove(), 3200);
  }

  function toast(text, ms) {
    let stack = document.querySelector(".toast-stack");
    if (!stack) {
      stack = document.createElement("div");
      stack.className = "toast-stack";
      stack.setAttribute("aria-live", "polite");
      document.body.appendChild(stack);
    }
    const t = document.createElement("div");
    t.className = "toast";
    t.textContent = text;
    stack.appendChild(t);
    requestAnimationFrame(() => t.classList.add("show"));
    setTimeout(() => { t.classList.remove("show"); setTimeout(() => t.remove(), 300); }, ms || 2600);
  }
  // Прогресс тек осы құрылғыда сақталады. Жазу мүмкін болмаса (жады толы не браузер бұғаттаған), оқушы бетте бір рет ескертіледі
  let warned = false;
  function unsaved() {
    if (warned) return;
    warned = true;
    toast("Нәтиже сақталмады: браузердің жады толы не сақтауға рұқсат жоқ. Бетті жапсаң, белгі жоғалады.", 9000);
  }

  // ---------- Академиялар мен сабақтардың тізімі (assets/js/ao-catalog.js, tools/academy/platform_catalog.py) ----------
  // Іздеу, курс мәзірі және компас ортақ қолданады; тек керек болғанда жүктеледі.
  const catalog = () => (window.AO_CATALOG && window.AO_CATALOG.site ? Promise.resolve(window.AO_CATALOG) : loadScript("assets/js/ao-catalog.js").then(() => window.AO_CATALOG));
  const styled = {};
  function loadCss(rel) {
    const href = ROOT_URL + rel;
    return (styled[rel] = styled[rel] || new Promise((ok) => {
      if ([...document.styleSheets].some((s) => s.href === href)) return ok();
      const l = document.createElement("link");
      l.rel = "stylesheet"; l.href = href; l.onload = l.onerror = () => ok();
      document.head.appendChild(l);
    }));
  }
  // Қазақ әрпін орысша пернетақтамен терсе де табылады: қ/к, ғ/г, ү ұ/у, ң/н, ө/о, ә/а, і/и, һ/х, ё/е. Ұзындығы өзгермейді (белгілеуге керек).
  const FOLD = { "қ": "к", "ғ": "г", "ү": "у", "ұ": "у", "ң": "н", "ө": "о", "ә": "а", "і": "и", "һ": "х", "ё": "е" };
  const fold = (s) => String(s ?? "").toLowerCase().replace(/[қғүұңөәіһё]/g, (c) => FOLD[c]);
  // Сөз мәтінде қалай тұр: 3 - тұтас сөз, 2 - сөздің басы, 1 - сөздің іші, 0 - жоқ
  const wordRe = new Map();
  function wordAt(hay, w) {
    if (!hay.includes(w)) return 0;
    if (!wordRe.has(w)) {
      if (wordRe.size > 200) wordRe.clear();
      const q = "(^|[^\\p{L}\\p{N}])" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      wordRe.set(w, [new RegExp(q + "($|[^\\p{L}\\p{N}])", "u"), new RegExp(q, "u")]);
    }
    const [all, head] = wordRe.get(w);
    return all.test(hay) ? 3 : head.test(hay) ? 2 : 1;
  }
  // Қысқа сөз басқа сөздің ішінен табылмауы керек: «ҰБТ» - «кубты» емес, «ЖИ» - «жиын» емес (loose: екі әріп - сөздің басы да жарайды)
  const wordHit = (hay, w, loose) => { const t = wordAt(hay, w); return t >= (w.length > 3 ? 1 : w.length === 3 || loose ? 2 : 3) ? t : 0; };
  const catLessons = (cat, id) => {
    const a = cat.academies.find((x) => x.id === id);
    return a ? a.lessons.map((L) => ({ t: L.t, u: a.type === "lab" ? `academy/3d/${L.lab}/${L.id}.html` : `academy/${id}/${L.id}.html` })) : (cat.more[id] || []).map(([t, u]) => ({ t, u }));
  };
  // Академиядағы прогресс: {done, started, total} не null. dg - AOAcad.fromLocal() (бар болса), қалғаны лекциялар мен CS Universe кілттерінен.
  function academyState(id, dg) {
    const cat = window.AO_CATALOG, X = window.AOAcad;
    if (!cat || !cat.site) return null;
    const a = cat.academies.find((x) => x.id === id);
    if (a) return X && dg ? X.academyStats(a, dg) : null;
    const ls = catLessons(cat, id);
    if (id === "cs") {
      const L = readJson("cs50kz:academy", {}).lessons || {};
      const keys = ls.map((x) => Object.keys(L).find((k) => k.endsWith("." + x.u.slice(8, -5).replace("/", ".")))).filter(Boolean);
      const done = keys.filter((k) => L[k] && L[k].mastered).length;
      return { done, started: keys.length - done, total: ls.length };
    }
    if (!/^(programming|en|math)$/.test(id)) return null;   // IELTS, SAT, Сессия: прогресі сабақпен өлшенбейді
    const read = Progress.load().read;
    return { done: ls.filter((x) => read[x.u.replace(/^(?:(\w+)\/)?lectures\/([\w-]+)\.html$/, (m, c, w) => (c ? c + ":" : "") + w)]).length, started: 0, total: ls.length };
  }
  const localDigest = () => { try { return window.AOAcad ? window.AOAcad.fromLocal(window.localStorage) : null; } catch (e) { return null; } };
  const hasAcadProgress = () => { try { return Object.keys(localStorage).some((k) => k.startsWith("ao17:")); } catch (e) { return false; } };
  const withProgress = () => catalog().then((cat) => (hasAcadProgress() && !window.AOAcad ? loadScript("assets/js/ao-acad.js").catch(() => {}) : Promise.resolve()).then(() => cat));

  // ---------- Іздеу (Ctrl+K, «/», AO17Search.open("мәтін"), мекенжайдағы ?search=мәтін) ----------
  // Реті: академиялар, сабақтар, лекциялар, ұғымдар. Академиялар мен сабақтар тізімі іздеу ашылғанда, лекциялардың үлкен
  // индексі (search-index.js) тек бірдеңе жазылғанда жүктеледі. Соңғы іздеулер осы құрылғыда ғана (aosearch:recent), синхрондалмайды.
  let openSearch = null, searchWish = null;
  window.AO17Search = { fold, hit: wordHit, progress: academyState, open: (text) => (openSearch ? openSearch(text) : (searchWish = String(text ?? ""))) };
  function initSearch() {
    const RECENT = "aosearch:recent", IX = "assets/data/search-index.js";
    const CR = { python: "CS50P", sql: "CS50 SQL", ai: "CS50 AI", web: "CS50 Web", cpp: "C++", java: "Java", en: "English", math: "Math", x: "CS50x" };
    const CAP = { a: 5, l: 6, i: 6, g: 4 }, NAMES = { a: "Академиялар", l: "Сабақтар", i: "Лекциялар", g: "Ұғымдар" };
    // Орысша жиі жазылатын сөздер: каталогта тура табылмаса ғана қолданылады
    const ALIAS = { "кредит": "несие", "резюме": "түйіндеме", "собеседование": "сұхбат", "программирование": "бағдарламалау", "безопасность": "қауіпсіздік", "облако": "бұлт", "игра": "ойын", "игры": "ойын", "данные": "дерек",
      "английский": "ағылшын", "финансы": "қаржы", "деньги": "ақша", "робот": "robotics", "исследование": "зерттеу", "тестирование": "тестілеу", "ии": "жасанды интеллект", "карьера": "мансап",
      "питон": "python", "пайтон": "python", "джава": "java", "инглиш": "english", "хакер": "киберқауіпсіздік", "кәсіпкерлік": "бизнес", "стартап": "бизнес", "ұбт": "математика", "ент": "математика", "программист": "бағдарламалау" };
    const SVG = (p, cls = "sr-ic") => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${p}</svg>`;
    const P = { search: '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>', clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>' };
    let modal, box, input, list, live, back = null, items = [], active = -1, scope = "all", DB = null, big = null, job = 0, wide = new Set(), fixed = "", wait = false;
    const recent = () => readJson(RECENT, []).filter((x) => typeof x === "string").slice(0, 5);
    const remember = () => {
      const q = input.value.trim().slice(0, 60);
      if (q.length < 2) return;
      try { localStorage.setItem(RECENT, JSON.stringify([q, ...recent().filter((x) => fold(x) !== fold(q))].slice(0, 5))); } catch (e) { /* жеке режим */ }
    };
    const courseOf = (u) => (/^(python|sql|ai|web|cpp|java|en|math)\//.exec(u) || [])[1] || (/^lectures\//.test(u) ? "x" : "");

    const build = () => {
      modal = document.createElement("div");
      modal.className = "search-modal";
      modal.innerHTML = `
        <div class="search-box" role="dialog" aria-modal="true" aria-label="Іздеу">
          <div class="search-input">${SVG(P.search)}<input type="search" role="combobox" aria-expanded="true" aria-controls="sr-list" aria-autocomplete="list" aria-label="Академия, сабақ не ұғым іздеу" placeholder="Не үйренгің келеді?" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" maxlength="80"><button type="button" class="sr-x" aria-label="Іздеуді жабу">${SVG(P.x)}</button></div>
          <div class="search-scope" role="group" aria-label="Қайдан іздеу">${[["all", "Барлығы"], ["ac", "Академиялар"], ["x", "CS50x"], ["python", "CS50P"], ["sql", "SQL"], ["ai", "AI"], ["web", "Web"], ["cpp", "C++"], ["java", "Java"], ["en", "English"], ["math", "Math"]].map(([c, n]) => `<button type="button" data-s="${c}" class="${c === "all" ? "on" : ""}" aria-pressed="${c === "all"}">${n}</button>`).join("")}</div>
          <div class="search-results" id="sr-list" role="listbox" aria-label="Нәтижелер"></div>
          <div class="search-foot"><p class="sr-live" role="status"></p><span class="sr-keys" aria-hidden="true"><kbd>↑</kbd><kbd>↓</kbd> таңдау <kbd>Enter</kbd> ашу <kbd>Esc</kbd> жабу</span></div>
        </div>`;
      document.body.appendChild(modal);
      box = modal.firstElementChild;
      input = modal.querySelector("input");
      list = modal.querySelector(".search-results");
      live = modal.querySelector(".sr-live");
      modal.addEventListener("click", (e) => { if (e.target === modal) close(); });
      modal.querySelector(".sr-x").addEventListener("click", close);
      let t = 0;
      input.addEventListener("input", () => {
        if (input.value.length === 1 && !input.selectionStart) input.setSelectionRange(1, 1);   // терезе ашыла сала енгізілген әріптен кейін курсор басында қалып қоятын
        wait = false;
        clearTimeout(t);
        t = setTimeout(() => { wide.clear(); run(); }, 90);
      });
      modal.querySelector(".search-scope").addEventListener("click", (e) => {
        const b = e.target.closest("button[data-s]");
        if (!b) return;
        scope = b.dataset.s;
        modal.querySelectorAll(".search-scope button").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", String(x === b)); });
        wide.clear();
        run();
        input.focus();
      });
      list.addEventListener("click", (e) => {
        const o = e.target.closest("[role=option]");
        if (!o) return;
        if (o.dataset.act) { e.preventDefault(); act(o); return; }
        remember();
        used();
        if (o.pathname === location.pathname && o.hash) close();   // осы беттің бөлімі: терезе жабылады
      });
      modal.addEventListener("keydown", (e) => {
        if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); return; }
        if (e.key === "Tab") {   // фокус терезеден шықпайды
          const f = [...box.querySelectorAll("input, button:not([role=option])")].filter((x) => x.offsetParent), i = f.indexOf(document.activeElement);
          if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
          return;
        }
        if (e.target !== input || e.isComposing) return;
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          if (items.length) point((active + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length);
        } else if (e.key === "Enter") {
          e.preventDefault();
          clearTimeout(t);
          if (active < 0 && input.value.trim().length > 1) run();   // жылдам теріп Enter басса да, бірінші нәтиже ашылады
          if (!DB) wait = true;   // тізім әлі жүктеліп жатыр: келген бойда бірінші нәтиже ашылады
          else if (items[active]) items[active].click();
        }
      });
    };
    const act = (o) => {
      const { act: a, v } = o.dataset;
      if (a === "q") { input.value = v; run(); input.focus(); }
      else if (a === "clear") { try { localStorage.removeItem(RECENT); } catch (e) { /* жоқ */ } run(); input.focus(); }
      else if (a === "more") { const i = active; wide.add(v); run(); if (i >= 0) point(Math.min(i, items.length - 1)); }
      else if (a === "big") { lectures(); run(); }
    };
    const point = (i) => {
      if (items[active]) { items[active].classList.remove("active"); items[active].setAttribute("aria-selected", "false"); }
      active = i;
      const o = items[i];
      if (!o) { input.removeAttribute("aria-activedescendant"); return; }
      o.classList.add("active");
      o.setAttribute("aria-selected", "true");
      input.setAttribute("aria-activedescendant", o.id);
      o.scrollIntoView({ block: "nearest" });
    };

    // Терезенің өзінде емес, жабылғанда белгіленеді: жетістік хабары нәтижелерді жаппайды
    const used = () => { if (input.value.trim().length > 1) mark("search"); };
    const open = (text) => {
      if (!modal) build();
      if (modal.classList.contains("open") && text == null) { input.focus(); input.select(); return; }   // Ctrl+K екінші рет: жазылғаны жоғалмайды
      if (!modal.classList.contains("open")) back = document.activeElement;
      box.style.opacity = "0";   // стиль келгенше жыпылықтамайды; фокус бірден (телефонда пернетақта ашылуы үшін)
      const show = () => { box.style.opacity = ""; };
      loadCss("assets/css/academies.css").then(show);
      setTimeout(show, 500);
      modal.classList.add("open");
      document.body.classList.add("no-scroll");
      input.value = typeof text === "string" ? text.trim().slice(0, 80) : "";
      input.focus();
      run();
      withProgress().then((cat) => { DB = DB && DB.cat ? DB : index(cat); }, () => { DB = DB || { A: [], L: [], cat: null }; }).then(() => {
        if (!modal.classList.contains("open")) return;
        run();
        if (wait && items[active]) { wait = false; items[active].click(); }
      });
    };
    const close = () => {
      job++;
      wait = false;
      used();
      modal.classList.remove("open");
      document.body.classList.remove("no-scroll");
      if (back && back.focus && document.contains(back)) back.focus();
    };

    // Каталогтан іздеуге дайын тізім: академия (атауы, сипаттамасы) және әр сабақ (атауы, академиясы)
    function index(cat) {
      const dir = Object.fromEntries(cat.dirs.map((d) => [d[0], d[1]]));
      const A = cat.site.map((s) => ({ s, n: fold(s.kk + " " + s.en), d: fold(s.d + " " + dir[s.g]) })), L = [];
      cat.site.forEach((s) => catLessons(cat, s.id).forEach((x, k) => {
        const c = s.id === "programming" ? courseOf(x.u) : "", m = COURSE_META.find((z) => z.id === c);
        L.push({ t: x.t, u: x.u, s, q: fold(x.t), ctx: fold(s.kk + " " + s.en + (m ? ` ${m.name} ${m.title}` : "")), sub: m ? m.name : `${s.kk}${s.id === "math" || s.id === "cs" || s.h.endsWith("/") ? "" : ` · ${k + 1}-сабақ`}` });
      }));
      return { A, L, cat };
    }
    const byScore = (r) => r.sort((x, y) => y[0] - x[0]).map((x) => x[1]);
    function lookup(ws, loose) {
      const at = (hay, w) => wordHit(hay, w, loose);
      const les = [], per = {};
      for (const x of DB.L) {
        let sc = 0, own = 0, ok = true;
        for (const w of ws) { const t = at(x.q, w); if (t) { own++; sc += t * 10 + (x.q.startsWith(w) ? 5 : 0); } else if (at(x.ctx, w)) sc += 1; else { ok = false; break; } }
        if (!ok) continue;
        if (scope !== "all" && scope !== "ac" && courseOf(x.u) !== scope) continue;
        les.push([own ? sc : 0, x]);   // атауында жоқ, бірақ академиясы не курсы сәйкес сабақ - тізімнің соңында
        if (own) per[x.s.id] = (per[x.s.id] || 0) + 1;
      }
      const ac = [];
      if (scope === "all" || scope === "ac") for (const x of DB.A) {
        const sc = ws.map((w) => at(x.n, w) * 20 + at(x.d, w) * 6);
        if (sc.every(Boolean)) ac.push([1000 + sc.reduce((m, v) => m + v, 0), { s: x.s }]);
        else if (per[x.s.id]) ac.push([Math.min(per[x.s.id], 99), { s: x.s, n: per[x.s.id] }]);
      }
      return { a: byScore(ac), l: byScore(les) };
    }
    // Бір әріптік қате: ұзындығы бірдей не бір әріпке артық-кем
    const near = (a, b) => { if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; const c = a.slice(i), d = b.slice(i);
      return c.slice(1) === d.slice(1) || c === d.slice(1) || c.slice(1) === d || (c[0] === d[1] && c[1] === d[0] && c.slice(2) === d.slice(2)); };
    function find(q) {
      const ws = fold(q).split(/\s+/).filter(Boolean);
      fixed = "";
      const some = (x) => x.a.length || x.l.length;
      let r = lookup(ws);
      if (some(r)) return { ...r, ws };
      const al = ws.map((w) => (Object.entries(ALIAS).find(([k]) => fold(k) === w) || [])[1] || w).join(" "), alw = fold(al).split(" ");
      if (alw.join() !== ws.join() && some((r = lookup(alw)))) { fixed = al; return { ...r, ws: alw }; }
      if (some((r = lookup(ws, true)))) return { ...r, ws };
      for (let k = 1; k <= 3; k++) {   // жалғау: «несиені», «роботтар»
        const t = ws.map((w) => (w.length - k >= 4 ? w.slice(0, -k) : w));
        if (some((r = lookup(t)))) return { ...r, ws: t };
      }
      // Қате терілген сөз: каталогтағы ең жақын сөз (fold түрі -> түпнұсқа жазылуы)
      DB.V = DB.V || new Map([...new Set(DB.cat.site.map((x) => `${x.kk} ${x.en} ${x.d}`).concat(DB.L.map((x) => x.t)).join(" ").toLowerCase().split(/[^\p{L}\p{N}]+/u))].filter((w) => w.length > 3).map((w) => [fold(w), w]));
      const V = [...DB.V.keys()], t = ws.map((w) => (w.length < 5 || DB.V.has(w) ? w : V.find((v) => near(w, v)) || w));
      if (t.join() !== ws.join() && some((r = lookup(t)))) { fixed = t.map((w) => DB.V.get(w) || w).join(" "); return { ...r, ws: t }; }
      return { a: [], l: [], ws };
    }

    // Лекциялар мен ұғымдар: үлкен индекс бір рет жүктеледі, іздеу бөліп жүреді - терезе қатып қалмайды
    function lectures() {
      if (big && big.bad) big = null;   // бұрын жүктелмей қалған: қайта көреді
      let bad = false;
      big = big || Promise.all([loadScript(IX).catch(() => { bad = true; }), loadScript("assets/data/glossary.js").catch(() => {})]).then(() => {
        big.ready = !bad;
        big.bad = bad;
        big.I = (window.CS50KZ_INDEX || []).map((s) => ({ s, h: fold(s.h), t: null }));
        big.G = (window.CS50KZ_GLOSSARY || []).map((s) => ({ s, q: fold(s.kz + " " + s.en) }));
      });
      return big;
    }
    function scan(ws, me) {
      const B = big, hit = [], at = (hay, w) => wordHit(hay, w);
      const G = byScore(B.G.filter((x) => (scope === "all" || courseOf(x.s.url) === scope) && ws.every((w) => at(x.q, w)))
        .map((x) => [ws.reduce((m, w) => m + at(x.q, w) * 10 + (x.q.startsWith(w) ? 5 : 0), 0) - x.q.length / 100, x.s]));
      return new Promise((done) => {
        let i = 0;
        const step = () => {
          if (me !== job) return;
          const end = performance.now() + 14;
          for (; i < B.I.length && performance.now() < end; i++) {
            const x = B.I[i];
            if (scope !== "all" && courseOf(x.s.u) !== scope) continue;
            if (x.t == null) x.t = fold(x.s.t);
            if (!ws.every((w) => at(x.h, w) || at(x.t, w))) continue;
            hit.push([ws.reduce((m, w) => m + at(x.h, w) * 5 + Math.min(5, x.t.split(w).length - 1), 0), x.s]);
          }
          if (i < B.I.length) setTimeout(step, 0); else done({ i: byScore(hit), g: G, bad: B.bad });
        };
        step();
      });
    }

    // Табылған сөзді белгілеу: салыстыру fold() мәтінінде, көрсету түпнұсқасында (ұзындығы бірдей)
    function hl(text, ws) {
      const f = fold(text);
      if (f.length !== text.length) return escapeHtml(text);
      const on = new Uint8Array(text.length);
      ws.forEach((w) => { if (w.length < 2) return; for (let i = f.indexOf(w); i >= 0; i = f.indexOf(w, i + w.length)) on.fill(1, i, i + w.length); });
      let out = "", i = 0;
      while (i < text.length) { let j = i; while (j < text.length && on[j] === on[i]) j++; const s = escapeHtml(text.slice(i, j)); out += on[i] ? `<mark>${s}</mark>` : s; i = j; }
      return out;
    }
    // Формулалы тақырып нәтижеде оқылатын мәтін болады: «$3\\times3$» -> «3×3»
    const SYM = { times: "×", cdot: "·", int: "∫", sum: "Σ", pi: "π", infty: "∞", le: "≤", leq: "≤", ge: "≥", geq: "≥", ne: "≠", neq: "≠", to: "→", alpha: "α", beta: "β", theta: "θ", lambda: "λ", Delta: "Δ", pm: "±", sqrt: "√", in: "∈" };
    const math = (x) => x.replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, "$1/$2").replace(/\\([a-zA-Z]+) ?/g, (m, k) => SYM[k] || "").replace(/\\./g, " ").replace(/[{}]/g, "");
    const plain = (t) => t.replace(/\$([^$\s](?:[^$]{0,200}[^$\s])?)\$/g, (m, x) => math(x)).replace(/\( /g, "(").replace(/ \)/g, ")");
    const snippet = (raw, ws) => { const t = plain(raw); const k = Math.max(0, Math.min(...ws.map((w) => fold(t).indexOf(w)).filter((x) => x >= 0).concat(1e9))) % 1e9, a = Math.max(0, k - 40); return (a ? "…" : "") + hl(t.slice(a, a + 130), ws) + (t.length > a + 130 ? "…" : ""); };
    const tile = (s) => `<span class="sr-av" style="--a:${s.a};--a2:${s.a2}"><svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">${s.i}</svg></span>`;
    const opt = (o, inner, cls = "") => (o.u != null ? `<li role="presentation"><a role="option" aria-selected="false" tabindex="-1" class="sr-a ${cls}" href="${escapeHtml(ROOT_URL + o.u)}">${inner}</a></li>`
      : `<li role="presentation"><button type="button" role="option" aria-selected="false" tabindex="-1" class="sr-a ${cls}" data-act="${o.act}" data-v="${escapeHtml(o.v ?? "")}">${inner}</button></li>`);
    const group = (key, title, rows, cls = "") => (rows.length ? `<ul class="sr-g ${cls}" role="group" aria-label="${title}"><li class="sr-gt" role="presentation">${title}</li>${rows.join("")}</ul>` : "");
    const ROW = {
      a: (x, ws) => opt({ u: x.s.h }, `${tile(x.s)}<span class="sr-b"><b class="sr-h">${hl(x.s.kk, ws)}</b><span class="sr-t">${x.n ? `${x.n} сабағы сәйкес келеді` : escapeHtml(x.s.f)}</span></span>`),
      l: (x, ws) => opt({ u: x.u }, `<i class="sr-dot" style="--a:${x.s.a};--a2:${x.s.a2}" aria-hidden="true"></i><span class="sr-b"><b class="sr-h">${hl(x.t, ws)}</b><span class="sr-t">${escapeHtml(x.sub)}</span></span>`),
      i: (s, ws) => opt({ u: s.u }, `<span class="sr-b"><b class="sr-h">${hl(plain(s.h), ws)}</b><span class="sr-lec">${escapeHtml(CR[courseOf(s.u)] === "CS50x" ? "CS50x · " + s.l : s.l)}</span><span class="sr-t">${snippet(s.t, ws)}</span></span>`),
      g: (s, ws) => opt({ u: s.url }, `<span class="sr-b"><b class="sr-h">${hl(s.kz, ws)} <span class="sr-en" lang="en">${hl(s.en, ws)}</span></b><span class="sr-t">${escapeHtml(s.src)}</span></span>`),
    };
    function paint(html, keep) {
      const top = list.scrollTop, i = active;
      list.innerHTML = html;
      items = [...list.querySelectorAll("[role=option]")];
      items.forEach((o, k) => { o.id = "sr-o" + k; });
      active = -1;
      point(keep === false ? -1 : items.length ? Math.max(0, Math.min(i, items.length - 1)) : -1);
      if (i > 0) list.scrollTop = top;
    }
    const dirRows = () => DB.cat.dirs.map(([k, n, , ic]) => opt({ u: "academies.html?g=" + k }, `${SVG(ic)}<span class="sr-b"><b class="sr-h">${n}</b><span class="sr-t">${DB.cat.site.filter((s) => s.g === k).length} академия</span></span>`));

    function start() {   // бос іздеу: жалғастыру, соңғы іздеулер, алты бағыт
      if (!DB || !DB.cat) { paint(DB ? '<p class="search-hint">Не іздейсің? Кемінде екі әріп жаз.</p>' : "", false); live.textContent = ""; return; }
      const cat = DB.cat, dg = localDigest(), go = [];
      cat.academies.forEach((a) => {
        const st = academyState(a.id, dg);
        if (!st || !(st.done || st.started) || st.done === st.total) return;
        const X = window.AOAcad, state = (L) => X.lessonState(a, L, dg).state, L = a.lessons.find((x) => state(x) === "started") || a.lessons.find((x) => state(x) === "none"), s = cat.site.find((x) => x.id === a.id);
        if (L) go.push([st.last || (st.started ? 1 : 0), opt({ u: X.href(a, L) }, `${tile(s)}<span class="sr-b"><b class="sr-h">${escapeHtml(L.t)}</b><span class="sr-t">${escapeHtml(s.kk)} · ${st.done}\u00a0/\u00a0${st.total}</span></span>`)]);
      });
      courseRows().filter((r) => r.started && !r.done && r.href).forEach((r) => {
        const id = r.c.id === "en" || r.c.id === "math" ? r.c.id : "programming", L = (cat.more[id] || []).find((x) => x[1] === r.href), s = cat.site.find((x) => x.id === id);
        if (L) go.push([0, opt({ u: r.href }, `${tile(s)}<span class="sr-b"><b class="sr-h">${escapeHtml(L[0])}</b><span class="sr-t">${escapeHtml(r.c.name)} · ${r.read}\u00a0/\u00a0${r.c.total}</span></span>`)]);
      });
      const rq = recent(), chips = (rq.length ? rq : ["бизнес", "несие", "кубит", "Python", "сұхбат"]).map((q) => opt({ act: "q", v: q }, (rq.length ? SVG(P.clock) : "") + escapeHtml(q), "sr-chip"));
      if (rq.length) chips.push(opt({ act: "clear" }, "Тізімді тазалау", "sr-chip sr-quiet"));
      paint(group("go", "Жалғастыру", byScore(go).slice(0, 3)) + group("rq", rq.length ? "Соңғы іздеулер" : "Мысалы", chips, "sr-chips") + group("d", "Алты бағыт", dirRows(), "sr-dirs"), false);
      live.textContent = rq.length ? "Соңғы іздеулер осы құрылғыда ғана сақталады" : "";
    }

    function run() {
      const q = input.value.trim(), me = ++job;
      box.classList.toggle("has-q", q.length > 1);
      if (q.length < 2) { start(); return; }
      if (!DB) { live.textContent = "Ізделіп жатыр"; return; }
      const r = DB.cat ? find(q) : { a: [], l: [], ws: fold(q).split(/\s+/).filter(Boolean) };
      const ask = navigator.connection && navigator.connection.saveData && !big && scope !== "ac";   // трафик үнемдеу режимі: үлкен индекс сұраумен
      const qx = r.a.length || r.l.length ? r.ws : fold(q).split(/\s+/).filter(Boolean);   // түзетілген сөз лекцияларға да жүреді
      const draw = (x, busy) => {
        const all = { ...r, i: x ? x.i : [], g: x ? x.g : [] };
        const total = Object.keys(CAP).reduce((n, k) => n + all[k].length, 0);
        let html = Object.keys(CAP).map((k) => {
          const cap = wide.has(k) ? 40 : CAP[k], rows = all[k].slice(0, cap).map((y) => ROW[k](y, k === "a" || k === "l" ? r.ws : qx));
          if (!wide.has(k) && all[k].length > cap) rows.push(opt({ act: "more", v: k }, `Тағы ${Math.min(all[k].length, 40) - cap} нәтиже`, "sr-more"));
          return group(k, NAMES[k], rows);
        }).join("");
        if (ask) html += group("big", NAMES.i, [opt({ act: "big" }, "Лекциялар мен ұғымдардан да іздеу", "sr-more")]);
        const bad = x && x.bad;
        if (busy && !total) html = '<p class="search-hint">Лекциялардан ізделіп жатыр</p>';
        else if (!total && !ask) html = `<div class="search-hint"><b>«${escapeHtml(q)}» табылмады</b><span>${bad ? "Лекциялар жүктелмеді, сондықтан олардан ізделмеді. Интернетті тексеріп, қайта көр." : "Қысқарақ не басқа сөзбен жазып көр, болмаса бағытты таңда."}</span></div>` + (DB.cat ? group("d", "Алты бағыт", dirRows(), "sr-dirs") : "");
        paint(html, !!total);
        const parts = [["a", "академия"], ["l", "сабақ"], ["i", "лекция бөлімі"], ["g", "ұғым"]].filter(([k]) => all[k].length).map(([k, n]) => `${all[k].length} ${n}`);
        live.textContent = (fixed ? `«${fixed}» бойынша: ` : "") + (total ? parts.join(", ") + (busy ? ", лекциялар ізделіп жатыр" : bad ? ", лекциялар жүктелмеді" : "") : busy ? "Лекциялардан ізделіп жатыр" : "Ештеңе табылмады");
      };
      if (scope === "ac" || ask) { draw(null, false); return; }
      draw(null, true);
      const next = () => { if (me === job) scan(qx, me).then((x) => { if (me === job) draw(x, false); }); };
      if (big && big.ready) next(); else setTimeout(() => { if (me === job) lectures().then(next); }, 250);
    }

    openSearch = (t) => open(t);
    document.querySelectorAll(".search-open").forEach((b) => {
      b.addEventListener("click", () => open());
      b.addEventListener("pointerenter", () => { loadCss("assets/css/academies.css"); catalog().catch(() => {}); }, { once: true });
    });
    // Код редакторларындағы Tab (шегініс) пернетақта тұзағы болмасын (WCAG 2.1.2): Esc басқан соң Tab фокусты шығарады
    document.addEventListener("keydown", (e) => {
      const t = e.target;
      if (!t || t.tagName !== "TEXTAREA" || !t.classList.contains("pg-editor") && !t.classList.contains("ag-code")) return;
      if (e.key === "Escape") t.dataset.tabfree = "1";
      else if (e.key === "Tab" && t.dataset.tabfree) e.stopImmediatePropagation();
      else if (e.key !== "Shift") delete t.dataset.tabfree;
    }, true);
    document.addEventListener("keydown", (e) => {
      const el = document.activeElement, typing = /INPUT|TEXTAREA|SELECT/.test(el.tagName) || el.isContentEditable;
      if ((e.key === "k" || e.key === "K" || e.key === "қ" || e.key === "л") && (e.ctrlKey || e.metaKey)) { e.preventDefault(); open(); }
      else if (e.key === "/" && !typing) { e.preventDefault(); open(); }
    });
    const wish = searchWish ?? new URLSearchParams(location.search).get("search");
    if (wish != null) open(wish);   // сілтемемен ашылса, бет ашылғанда ештеңе сақталмайды
  }

  // ---------- Лекция беті: оқу жолағы, уақыт, «Оқыдым», пернетақта ----------
  function initLecturePage() {
    const article = document.querySelector("article.content");
    if (!PAGE || !article) return;
    const p = Progress.load();

    // Оқу уақыты
    const head = article.querySelector(".lecture-head");
    const words = article.innerText.split(/\s+/).length;
    const meta = document.createElement("div");
    meta.className = "lecture-meta";
    // математика сабағында ұзақтық нақты есептелген (.mx-meta, tools/math_pedagogy.py): жалпы бағаны қайталамаймыз
    meta.innerHTML = (head.querySelector(".mx-meta") ? "" : `<span>≈ ${Math.max(5, Math.round(words / 160))} мин оқу</span>`) +
      `<span>${article.querySelectorAll(".question").length} сұрақ</span>` +
      `<span>${article.querySelectorAll(".task").length} тапсырма</span>` +
      (p.read[PAGE] ? '<span class="done">✓ Оқылды</span>' : "") +
      '<span class="print-btn" role="button" tabindex="0">PDF / басып шығару</span>';
    const srcLink = head.querySelector(".source-link"); // дербес курстарда түпнұсқа сілтемесі жоқ
    if (srcLink) srcLink.before(meta); else head.append(meta);
    meta.querySelector(".print-btn").addEventListener("click", () => {
      document.querySelectorAll("details").forEach((d) => (d.open = true));
      print();
    });

    // Оқу прогресінің жолағы
    const bar = document.createElement("div");
    bar.className = "read-bar";
    document.body.appendChild(bar);
    const top = document.createElement("button");
    top.className = "to-top";
    top.type = "button";
    top.setAttribute("aria-label", "Жоғарыға");
    top.textContent = "↑";
    top.addEventListener("click", () => scrollTo({ top: 0 }));
    document.body.appendChild(top);
    let lastSaved = 0;
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      const ratio = max > 0 ? Math.min(1, scrollY / max) : 0;
      bar.style.transform = `scaleX(${ratio})`;
      top.classList.toggle("show", scrollY > 900);
      if (Date.now() - lastSaved > 2000) {
        lastSaved = Date.now();
        const last = { id: PAGE, title: document.querySelector("h1").textContent, num: head.querySelector(".num").textContent, y: Math.round(ratio * 100) };
        if (COURSE === "x") { const q = Progress.load(); q.last = last; Progress.save(q); }
        else try { localStorage.setItem("cs50kz:last:" + COURSE, JSON.stringify(last)); } catch (e) {} // басқа курс CS50x-тің «Жалғастыру»-ын бұзбайды
        if (!onScroll.logged && ratio > 0.1) { onScroll.logged = true; logDay(); }
      }
    };
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    // «Оқыдым» батырмасы
    const pager = article.querySelector(".pager");
    const done = document.createElement("div");
    done.className = "mark-read";
    const render = () => {
      const read = !!Progress.load().read[PAGE];
      done.innerHTML = read
        ? `<div><strong>Бұл лекция оқылды ✓</strong><p>Керемет! Келесі лекцияға өтіңіз.</p></div><button type="button" class="btn secondary">Белгіні алып тастау</button>`
        : `<div><strong>Лекцияны оқып шықтыңыз ба?</strong><p>Белгілеп қойыңыз, прогресіңіз басты бетте көрінеді.</p></div><button type="button" class="btn gold">Оқыдым ✓</button>`;
      done.classList.toggle("is-read", read);
      done.querySelector("button").addEventListener("click", () => {
        const q = Progress.load();
        if (q.read[PAGE]) delete q.read[PAGE];
        else { q.read[PAGE] = Date.now(); track("done", SITE_PATH); celebrate(); toast("Лекция оқылды деп белгіленді 🎉"); weekBump("read"); quoteCheer(); }
        Progress.save(q);
        checkAchievements();
        render();
      });
    };
    render();
    if (pager) pager.before(done);
    if (pager && pager.querySelector("a.next")) {
      const nu = document.createElement("div");
      nu.className = "next-up-h";
      nu.textContent = "Келесі не?";
      pager.before(nu);
    }
    const mini = document.createElement("figure");
    mini.className = "qt-mini";
    done.after(mini);
    miniQuote(mini);
    if (COURSE === "math") return; // математика: «Ботаның кеңесі» өздігінен шықпайды (тек «Көмекші» батырмасы)
    const tip = document.createElement("div");
    tip.className = "bota-tip";
    tip.innerHTML = `<img src="${ROOT_URL}assets/img/seal.svg" alt="" width="56" height="56"><p><b>Ұстаздың кеңесі:</b> ${BOTA_TIPS[(PAGE.length * 7 + new Date().getDate()) % BOTA_TIPS.length]}</p>`;
    done.before(tip);

    // ← → пернелерімен лекциялар арасында жүру
    document.addEventListener("keydown", (e) => {
      if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
      const links = pager ? pager.querySelectorAll("a") : [];
      if (e.key === "ArrowLeft" && links[0]) location.href = links[0].href;
      if (e.key === "ArrowRight" && links[1]) location.href = links[1].href;
    });
  }

  // ---------- Портреттер (Wikimedia Commons, tools/fetch_portraits.py) ----------
  let portraitsP = null;
  const portraits = () => (portraitsP = portraitsP || loadScript("assets/data/portraits.js").then(() => window.CS50KZ_PORTRAITS || {}).catch(() => ({})));
  // Портрет бар болса - сурет, жоқ болса - бас әріптер (монограмма)
  function faceHtml(name, P, cls) {
    const p = P[name];
    const ini = name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2);
    return p
      ? `<span class="${cls} has-img"><img src="${ROOT_URL + p.img}" alt="${escapeHtml(name)}" width="320" height="400" loading="lazy" decoding="async"></span>`
      : `<span class="${cls}" aria-hidden="true">${escapeHtml(ini)}</span>`;
  }
  // ---------- LEVEL A: Алаш мұрағаты - карточка құжатқа жақындайды ----------
  // Карточка орнынан ашылады (FLIP): камера архивтегі құжатқа жақындағандай; жабылғанда орнына қайтады, фокус батырмаға оралады.
  // Құжат - сайттың өз мұрағат карточкасы (түпнұсқа ретінде көрсетілмейді); сурет дерегі Wikimedia Commons-тан.
  function initAlashDoc() {
    const cards = [...document.querySelectorAll(".alash .al-card")];
    if (!cards.length) return;
    cards.forEach((card, i) => {
      const name = card.querySelector("h3").textContent.trim();
      const b = document.createElement("button");
      b.type = "button";
      b.className = "al-open";
      b.textContent = "Құжатты ашу";
      b.setAttribute("aria-label", name + ": мұрағат карточкасын ашу");
      b.addEventListener("click", () => openDoc(card, i, cards.length, b));
      card.appendChild(b);
    });
    function openDoc(card, i, n, opener) {
      const name = card.querySelector("h3").textContent.trim();
      const life = card.querySelector("header small")?.textContent.trim() || "";
      const face = card.querySelector(".al-mono img");
      const dlg = document.createElement("dialog");
      dlg.className = "al-doc";
      dlg.setAttribute("aria-labelledby", "al-doc-h");
      dlg.innerHTML = `<div class="ad-sheet">
        <p class="ad-mast"><span>AO17 мұрағат карточкасы</span><span>№ ${String(i + 1).padStart(2, "0")} / ${n}</span></p>
        <div class="ad-body">
          <figure class="ad-face">${face ? `<img src="${face.currentSrc || face.src}" alt="${escapeHtml(name)}" width="320" height="400">` : `<span class="ad-ini" aria-hidden="true">${escapeHtml(card.querySelector(".al-mono")?.textContent || "")}</span>`}<figcaption class="ad-src"></figcaption></figure>
          <div class="ad-text"><h2 id="al-doc-h">${escapeHtml(name)}</h2><p class="ad-life">${escapeHtml(life)}</p></div>
        </div>
        <button type="button" class="ad-close">Жабу</button>
      </div>`;
      const text = dlg.querySelector(".ad-text");
      card.querySelectorAll("ul, blockquote").forEach((n2) => text.appendChild(n2.cloneNode(true)));
      portraits().then((P) => {
        const p = P[name];
        if (p) dlg.querySelector(".ad-src").innerHTML = `Сурет: ${escapeHtml(p.artist)}, ${escapeHtml(p.license)}${p.src ? `. <a href="${escapeHtml(p.src)}" target="_blank" rel="noopener">Wikimedia Commons</a>` : ""}`;
      });
      document.body.appendChild(dlg);
      const sheet = dlg.querySelector(".ad-sheet");
      const still = motionStill();
      const from = card.getBoundingClientRect();
      dlg.showModal();
      dlg.querySelector(".ad-close").focus();
      const flip = (reverse) => {
        const to = sheet.getBoundingClientRect();
        const dx = from.left + from.width / 2 - (to.left + to.width / 2), dy = from.top + from.height / 2 - (to.top + to.height / 2);
        const k = [{ transform: `translate(${dx}px, ${dy}px) scale(${from.width / to.width}, ${from.height / to.height})`, opacity: .35, filter: "sepia(.6)" }, { transform: "none", opacity: 1, filter: "none" }];
        return sheet.animate(reverse ? k.reverse() : k, { duration: reverse ? 380 : 560, easing: reverse ? "cubic-bezier(.5,0,.75,0)" : "cubic-bezier(.16,1,.3,1)", fill: "both" });
      };
      if (!still) {
        card.style.visibility = "hidden";
        flip(false).finished.then(() => { card.style.visibility = ""; });
        const img = dlg.querySelector(".ad-face img");
        if (img) img.animate([{ transform: "scale(1.18)", filter: "sepia(1) blur(3px)" }, { transform: "none", filter: "sepia(.3)" }], { duration: 900, easing: "cubic-bezier(.16,1,.3,1)", fill: "both" });
        [...text.children].forEach((c, j) => c.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 420, delay: 180 + j * 60, easing: "cubic-bezier(.16,1,.3,1)", fill: "both" }));
      }
      let closing = false;
      const close = () => {
        if (closing) return;
        closing = true;
        const end = () => { dlg.close(); dlg.remove(); card.style.visibility = ""; opener.focus(); };
        if (still) return end();
        card.style.visibility = "hidden";
        flip(true).finished.then(end, end);
      };
      dlg.querySelector(".ad-close").addEventListener("click", close);
      dlg.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
      dlg.addEventListener("click", (e) => { if (e.target === dlg) close(); });
    }
  }
  // Нәтиже жолы (тест, жауап тексеру) әр тексерілгенде қайта «басылады»: бірдей нәтиже де көзге түседі
  function initResultReplay() {
    if (motionStill() || !window.MutationObserver) return;
    const seen = new WeakSet();
    const watch = (el) => {
      if (seen.has(el)) return;
      seen.add(el);
      new MutationObserver(() => el.animate && el.animate([{ opacity: .3, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: "cubic-bezier(.16,1,.3,1)" }))
        .observe(el, { childList: true, characterData: true, subtree: true });
    };
    document.querySelectorAll(".quiz .result, .answer-check .result").forEach(watch);
  }
  // Тақырып блоктарының тереңдігі: меңзер жылжығанда белгі мен сахна қабаттары сәл ығысады (тек тышқан, тек қозғалыс рұқсат болса)
  function initHeroDepth() {
    if (motionStill() || root.classList.contains("lite") || !(window.matchMedia && matchMedia("(pointer: fine)").matches)) return;
    document.querySelectorAll(".content .lecture-head, .cx-hero, .py-hero, .gx-hero").forEach((h) => {
      let raf = 0;
      h.addEventListener("pointermove", (e) => {
        if (raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0;
          const r = h.getBoundingClientRect();
          h.style.setProperty("--mx", ((e.clientX - r.left) / r.width - .5).toFixed(3));
          h.style.setProperty("--my", ((e.clientY - r.top) / r.height - .5).toFixed(3));
        });
      });
      h.addEventListener("pointerleave", () => { h.style.setProperty("--mx", 0); h.style.setProperty("--my", 0); });
    });
  }
  // ---------- Тарау: әр сабақ кино тарауы сияқты («Тарау 03», English курсында «Chapter 03») ----------
  // Сабақ тақтасында: «Тарау 03 ———» жолы. Курс бетіндегі карточкаларда: бұрышта тарау нөмірі.
  // Сабақ ашылғанда (сеанста бір рет): тарау картасы - курс, нөмір, алтын сызық, атау; сосын шымылдық көтеріледі.
  // Тарау картасы жоқ: «қозғалысты азайту», lite режим, артқа/жаңарту, #бөлімге сілтеме, автотест.
  function chapterNo(text) {
    const m = String(text || "").match(/(\d+)\s*-\s*(?:апта|сабақ)/) || String(text || "").match(/(\d+)(?!.*\d)/);
    return m ? String(+m[1]).padStart(2, "0") : "";
  }
  function initChapters() {
    const word = COURSE === "en" ? "Chapter" : "Тарау";
    document.querySelectorAll(".week-card").forEach((card) => {
      const num = card.querySelector(".num"), n = num && chapterNo(num.textContent);
      if (!n || card.querySelector(".wc-chap")) return;
      const el = document.createElement("span");
      el.className = "wc-chap"; el.setAttribute("aria-hidden", "true"); el.textContent = n;
      card.append(el);
    });
    const head = PAGE && document.querySelector("#main .lecture-head");
    const num = head && head.querySelector(".num"), h1 = head && head.querySelector("h1");
    const n = num && chapterNo(num.textContent);
    if (!n || !h1 || head.querySelector(".chap")) return;
    const row = document.createElement("div");
    row.className = "chap";
    row.innerHTML = `<span class="chap-w" aria-hidden="true">${word}</span><span class="chap-n" aria-hidden="true">${n}</span><span class="chap-r" aria-hidden="true"></span>`;
    head.insertBefore(row, num);
    row.append(num);
    head.classList.add("has-chap");
    const navType = ((performance.getEntriesByType && performance.getEntriesByType("navigation")[0]) || {}).type;
    if (motionStill() || root.classList.contains("lite") || navigator.webdriver || location.hash || navType === "back_forward" || navType === "reload") return;
    const key = "ao17-chap:" + PAGE;
    try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, "1"); } catch (e) { return; }
    const meta = COURSE_META.find((x) => x.id === COURSE);
    const card = document.createElement("div");
    card.className = "chap-card";
    card.setAttribute("aria-hidden", "true");
    card.style.setProperty("--lc", getComputedStyle(head).getPropertyValue("--lc") || "#c9a24a");
    card.innerHTML = `<div class="cc-in"><p class="cc-k">${escapeHtml(meta ? meta.name : "AO17")}</p><p class="cc-w">${word}</p><p class="cc-n">${n}</p><span class="cc-r"></span><p class="cc-t">${escapeHtml(h1.textContent.replace(/\s+/g, " ").trim())}</p></div>`;
    document.body.append(card);
    let done = false;
    const close = () => {
      if (done) return; done = true;
      card.classList.add("out");
      removeEventListener("keydown", close); removeEventListener("wheel", close);
      setTimeout(() => card.remove(), 900);
    };
    setTimeout(close, 1900);
    card.addEventListener("pointerdown", close);
    addEventListener("keydown", close);
    addEventListener("wheel", close, { passive: true });
  }
  // ---------- Навигациялық жол: AO17 › академия › курс › сабақ ----------
  // Сайт картасынан (routeOf) құрылады; беттер арасында бір элемент ретінде жылжиды (view-transition-name: ao-crumbs).
  function initCrumbs() {
    const main = document.getElementById("main");
    const r = routeOf(location.href);
    if (!main || !r || r.lv === 0 || main.querySelector(".crumbs, .ac-crumb") || document.querySelector(".nf")) return;   // академия беттерінің өз жолы бар (.ac-crumb)
    const ACAD = { code: ["Бағдарламалау", "programming.html"], en: ["English Academy", "en/index.html"], math: ["Математика", "math/index.html"] };
    const short = (s, n) => { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s; };
    const h1 = document.querySelector("#main h1");
    const num = document.querySelector("#main .lecture-head .num");
    const items = [["AO17", "index.html"]];
    if (r.lv === 3 || r.lv === 2 || r.grp === "hub") {
      const a = ACAD[r.ac];
      if (a && r.grp !== "hub") items.push(a);
      if (r.lv === 3 && r.ac === "code") {
        const c = (r.grp.split(":")[1]) || "x";
        const m = COURSE_META.find((x) => x.id === c);
        if (m) items.push([m.name, c === "x" ? "lectures.html#main" : m.href]);
      }
      items.push([short(r.lv === 3 && num ? num.textContent : h1 && h1.textContent, 42), null]);
    } else {
      items.push([short(h1 && h1.textContent, 42) || document.title.split(" - ")[0], null]);
    }
    const nav = document.createElement("nav");
    nav.className = "crumbs";
    nav.setAttribute("aria-label", "Навигациялық жол");
    nav.innerHTML = "<ol>" + items.map(([t, h], i) => `<li>${h ? `<a href="${ROOT_URL + h}">${escapeHtml(t)}</a>` : `<span aria-current="page">${escapeHtml(t)}</span>`}</li>`).join("") + "</ol>";
    main.insertBefore(nav, main.firstChild);
  }
  // ---------- Академияға келу: интерфейс сахнадан «құрастырылады» (басты беттен өткен соң) ----------
  // code - баспа әрпі терілгендей солдан оңға ашылады; en - жарықтан әріпке айналады; math - сызықтан жазықтыққа жайылады.
  function assembleArrival(kind) {
    const hero = document.querySelector(".cx-hero, .py-hero");
    if (!hero || !hero.animate) return;
    const parts = [...hero.querySelectorAll(":scope h1, :scope .cx-eyebrow, :scope p, :scope .cx-stats > *, :scope .hero-actions > *, :scope .oc-acts > *, :scope .py-win, :scope .cx-orbit")]
      .filter((el, i, a) => !a.some((o) => o !== el && o.contains(el)));
    const E = "cubic-bezier(.16,1,.3,1)";
    parts.forEach((el, i) => {
      const d = 120 + i * 70;
      if (kind === "code") {
        const type = el.matches("h1, p");
        el.animate([{ clipPath: "inset(0 100% 0 0)", opacity: .2 }, { clipPath: "inset(0 0 0 0)", opacity: 1 }], { duration: type ? 620 : 380, delay: d, easing: type ? "steps(16, end)" : E, fill: "backwards" });
      } else if (kind === "en") {
        el.animate([{ opacity: 0, filter: "brightness(2.4) blur(6px)", transform: "translateY(-6px)" }, { opacity: 1, filter: "none", transform: "none" }], { duration: 640, delay: d, easing: E, fill: "backwards" });
      } else {
        el.animate([{ opacity: 0, clipPath: "inset(49% 0 49% 0)", transform: `translate${i % 2 ? "X" : "Y"}(${i % 2 ? 24 : 18}px)` }, { opacity: 1, clipPath: "inset(0 0 0 0)", transform: "none" }], { duration: 560, delay: d, easing: E, fill: "backwards" });
      }
    });
    if (kind === "code") hero.querySelectorAll(".o-i").forEach((o, i) => o.animate([{ opacity: 0, translate: `${(i % 3 - 1) * 90}px ${(i % 2 ? -1 : 1) * 70}px`, scale: .4 }, { opacity: 1, translate: "0 0", scale: 1 }], { duration: 700, delay: 300 + i * 60, easing: "cubic-bezier(.34,1.56,.64,1)", fill: "backwards" }));
  }
  // ---------- Сүзгі, таб, іздеу: тізім ауысқанда жаңа элементтер кезекпен шығады ----------
  // Пайдаланушы сүзгіні басқан соң 450 мс ішінде көрінген не қосылған карточкаларды ғана қозғаймыз (басқа өзгерістерге тимейді).
  function initListMotion() {
    if (motionStill() || !window.MutationObserver) return;
    const CTRL = "[role='tab'], [aria-pressed], [class*='chip'], [class*='filter'], [class*='-tab'], .seg button, [role='group'] > button, .search-input input, [class*='search'] input, input[type='search']";
    const CARDISH = /(card|tile|row|item|term|chip|game|week|g-|gx-)/;
    let until = 0, lists = new Set(), raf = 0;
    const visible = (el) => el.isConnected && !el.hidden && el.offsetParent !== null;
    const flush = () => {
      raf = 0;
      lists.forEach((box) => {
        [...box.children].filter((el) => visible(el) && CARDISH.test(String(el.className))).slice(0, 24)
          .forEach((el, i) => el.animate([{ opacity: 0, transform: "translateY(10px) scale(.985)" }, { opacity: 1, transform: "none" }], { duration: 280, delay: i * 22, easing: "cubic-bezier(.16,1,.3,1)", fill: "backwards" }));
      });
      lists = new Set();
    };
    // өзгерген тізімнің өзін есте сақтаймыз: сүзгіден кейін қалған элементтер қайта орналасады, жаңалары шығады
    const take = (el) => {
      const box = el && el.nodeType === 1 ? el.parentElement : null;
      if (!box || box.closest(".topbar, .game-stage, .course-menu, .toast-stack, .bota-pop") || !CARDISH.test(String(el.className))) return;
      lists.add(box);
      if (!raf) raf = requestAnimationFrame(flush);
    };
    const arm = (e) => { if (e.target.closest && e.target.closest(CTRL)) until = performance.now() + 450; };
    document.addEventListener("click", arm, true);
    document.addEventListener("input", arm, true);
    new MutationObserver((ms) => {
      if (performance.now() > until) return;
      ms.forEach((m) => {
        if (m.type === "childList") m.addedNodes.forEach(take);
        else if (m.attributeName === "hidden") take(m.target);
      });
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });
  }
  // ---------- Пернетақтамен өткен адам жаңа бетте мазмұннан бастайды ----------
  function initKeyboardArrival() {
    document.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && e.target.closest && e.target.closest("a[href]")) try { sessionStorage.setItem("ao17:kbnav", "1"); } catch (er) { /* жеке режим */ }
    }, true);
    let kb = null;
    try { kb = sessionStorage.getItem("ao17:kbnav"); sessionStorage.removeItem("ao17:kbnav"); } catch (er) { /* жеке режим */ }
    if (!kb || location.hash) return;
    const t = document.querySelector("#main h1") || document.getElementById("main");
    if (!t) return;
    if (!t.hasAttribute("tabindex")) t.setAttribute("tabindex", "-1");
    t.focus({ preventScroll: true });
  }
  function initAlashPortraits() {
    if (!document.querySelector(".alash .al-card")) return;
    portraits().then((P) => {
      const used = [];
      document.querySelectorAll(".alash .al-card").forEach((card) => {
        const name = card.querySelector("h3").textContent.trim(), mono = card.querySelector(".al-mono");
        if (!P[name] || !mono) return;
        mono.outerHTML = faceHtml(name, P, "al-mono");
        card.classList.add("has-portrait");
        used.push(name);
      });
      if (!used.length) return;
      const box = document.createElement("details");
      box.className = "al-credits";
      box.innerHTML = `<summary>Суреттердің дерек көзі</summary><ul>${used.map((n) => `<li>${escapeHtml(n)} - ${escapeHtml(P[n].artist)}, ${escapeHtml(P[n].license)}${P[n].src ? `. <a href="${escapeHtml(P[n].src)}" target="_blank" rel="noopener">Wikimedia Commons</a>` : ""}</li>`).join("")}</ul>`;
      document.querySelector(".alash .al-note")?.after(box);
    });
  }

  // ---------- Күн сөзі: Алаш зиялылары мен ағартушылар ----------
  function initQuote() {
    const card = document.querySelector(".qt-card");
    if (!card) return;
    Promise.all([loadScript("assets/data/quotes.js"), portraits()]).then(([, P]) => {
      const Q = window.CS50KZ_QUOTES || [];
      if (!Q.length) return;
      const EVERY = 12_000; // әр сөз 12 секунд тұрады
      // Кезекпен емес, кездейсоқ ретпен: араластырылған тізім, соңына жеткенде қайта араласады
      const shuffle = (prevLast) => {
        const a = Q.map((_, k) => k);
        for (let k = a.length - 1; k > 0; k--) { const r = Math.floor(Math.random() * (k + 1)); [a[k], a[r]] = [a[r], a[k]]; }
        if (a.length > 1 && a[0] === prevLast) [a[0], a[1]] = [a[1], a[0]]; // қатарынан бір сөз қайталанбасын
        return a;
      };
      let order = shuffle(-1), pos = 0, i = order[0], timer = null, hover = false;
      let paused = matchMedia("(prefers-reduced-motion: reduce)").matches; // қозғалысты азайтқандарға өзі ауыспайды
      card.innerHTML = `
        <span class="qt-mark" aria-hidden="true">“</span>
        <div class="qt-top"><small class="qt-label">Ұлағатты сөз</small><span class="qt-count" aria-hidden="true"></span></div>
        <div class="qt-body" aria-live="polite"></div>
        <div class="qt-faces" role="group" aria-label="Тұлғаны таңдау"></div>
        <div class="qt-actions">
          <a class="qt-more" href="${ROOT_URL}alash.html">Тұлғалар туралы →</a>
          <button type="button" class="qt-prev" aria-label="Алдыңғы сөз">‹</button>
          <button type="button" class="qt-play" aria-label="Тоқтату"></button>
          <button type="button" class="qt-next" aria-label="Келесі сөз">›</button>
          <button type="button" class="qt-img">Сурет</button><button type="button" class="qt-copy">Көшіру</button>
        </div>
        <i class="qt-time" aria-hidden="true"></i>`;
      const body = card.querySelector(".qt-body"), bar = card.querySelector(".qt-time"), play = card.querySelector(".qt-play");
      // Тұлғалар жолағы: басқанда сол тұлғаның (келесі) сөзі шығады
      const faces = card.querySelector(".qt-faces");
      const authors = [...new Set(Q.map((q) => q.a))];
      faces.innerHTML = authors.map((a) => `<button type="button" data-a="${escapeHtml(a)}" title="${escapeHtml(a)}" aria-label="${escapeHtml(a)}">${faceHtml(a, P, "qt-face")}</button>`).join("");
      faces.addEventListener("click", (e) => {
        const b = e.target.closest("button[data-a]");
        if (!b) return;
        const own = Q.map((q, k) => (q.a === b.dataset.a ? k : -1)).filter((k) => k >= 0);
        i = own.find((k) => k > i && Q[i].a === b.dataset.a) ?? own[0];
        pos = order.indexOf(i);
        draw();
      });
      const draw = () => {
        const q = Q[i];
        body.innerHTML = `
          <blockquote>${q.t.split(" / ").map(escapeHtml).join("<br>")}</blockquote>
          <figcaption>
            ${faceHtml(q.a, P, "qt-mono")}
            <span><b>${escapeHtml(q.a)}</b><small>${escapeHtml(q.y)}${q.src ? " · " + escapeHtml(q.src) : ""}</small></span>
          </figcaption>
          ${q.cs ? `<p class="qt-cs">${escapeHtml(q.cs)}</p>` : ""}`;
        card.querySelector(".qt-count").textContent = `${pos + 1} / ${Q.length}`;
        faces.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.a === q.a)));
        schedule();
      };
      const running = () => !paused && !hover && !card.querySelector(":focus-visible") && document.visibilityState === "visible";
      function schedule() {
        clearTimeout(timer);
        bar.classList.remove("run"); void bar.offsetWidth; // жолақ анимациясын басынан бастау
        play.innerHTML = paused
          ? '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M4 2.5v11l9-5.5z" fill="currentColor"/></svg>'
          : '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><rect x="3" y="2.5" width="3.5" height="11" rx="1" fill="currentColor"/><rect x="9.5" y="2.5" width="3.5" height="11" rx="1" fill="currentColor"/></svg>';
        play.setAttribute("aria-label", paused ? "Өзі ауыссын" : "Тоқтату");
        card.classList.toggle("is-paused", !running());
        if (!running()) return;
        bar.style.animationDuration = EVERY + "ms";
        bar.classList.add("run");
        timer = setTimeout(() => go(1), EVERY);
      }
      function go(d) {
        pos += d;
        if (pos >= Q.length) { order = shuffle(i); pos = 0; }
        if (pos < 0) pos = Q.length - 1;
        i = order[pos];
        draw();
      }
      draw();
      card.addEventListener("mouseenter", () => { hover = true; schedule(); });
      card.addEventListener("mouseleave", () => { hover = false; schedule(); });
      card.addEventListener("focusout", () => setTimeout(schedule, 0));
      document.addEventListener("visibilitychange", schedule);
      card.addEventListener("click", async (e) => {
        if (e.target.closest(".qt-next")) go(1);
        if (e.target.closest(".qt-prev")) go(-1);
        if (e.target.closest(".qt-play")) { paused = !paused; schedule(); }
        if (e.target.closest(".qt-img")) quoteImage(Q[i]);
        if (e.target.closest(".qt-copy")) {
          const q = Q[i];
          try { await navigator.clipboard.writeText(`«${q.t.replace(/ \/ /g, "\n")}»\n- ${q.a}`); toast("Көшірілді ✓"); } catch (er) {}
        }
      });
      // Телефонда саусақпен солға/оңға сырғыту
      let x0 = null;
      card.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
      card.addEventListener("touchend", (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); });
    }).catch(() => {});
  }

  // Күн сөзін әлеуметтік желіге арналған суретке айналдыру (1080×1350 PNG)
  async function quoteImage(q) {
    const W = 1080, H = 1350, c = document.createElement("canvas");
    c.width = W; c.height = H;
    const g = c.getContext("2d");
    const bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#0a4c7a"); bg.addColorStop(1, "#007f97");
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    // Алтын жиек пен оюлы бұрыштар
    g.strokeStyle = "rgba(242,183,5,.85)"; g.lineWidth = 6; g.strokeRect(48, 48, W - 96, H - 96);
    const horn = (x, y, s) => {
      g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = "rgba(242,183,5,.9)"; g.lineWidth = 3; g.lineCap = "round";
      g.beginPath(); g.moveTo(0, 30); g.bezierCurveTo(0, 0, -30, -14, -42, 2); g.bezierCurveTo(-52, 16, -36, 30, -26, 20); g.stroke();
      g.beginPath(); g.moveTo(0, 30); g.bezierCurveTo(0, 0, 30, -14, 42, 2); g.bezierCurveTo(52, 16, 36, 30, 26, 20); g.stroke();
      g.restore();
    };
    horn(W / 2, 92, 1.2); horn(W / 2, H - 190, 1.2);
    g.fillStyle = "rgba(242,183,5,.6)"; g.font = "bold 360px Georgia, serif"; g.fillText("“", 70, 420);
    // Мәтінді жолдарға бөлу
    const serif = (px) => `600 ${px}px Georgia, "Times New Roman", serif`;
    const wrap = (text, max) => {
      const out = [];
      text.split(" / ").forEach((part) => {
        let line = "";
        part.split(" ").forEach((w) => { const t = line ? line + " " + w : w; if (g.measureText(t).width > max && line) { out.push(line); line = w; } else line = t; });
        out.push(line);
      });
      return out;
    };
    let size = 64, lines;
    do { g.font = serif(size); lines = wrap(q.t, W - 240); size -= 4; } while (lines.length * size * 1.45 > 640 && size > 36);
    size += 4;
    const lh = size * 1.45, top = 300 + (640 - lines.length * lh) / 2;
    g.fillStyle = "#ffffff"; g.font = serif(size);
    lines.forEach((l, k) => g.fillText(l, 120, top + k * lh + size));
    // Портрет (бар болса) - оң жақта, алтын рамкада
    const pr = (window.CS50KZ_PORTRAITS || {})[q.a];
    if (pr) {
      try {
        const im = new Image();
        im.src = ROOT_URL + pr.img;
        await im.decode();
        const px = W - 120 - 176, py = 940, pw = 176, ph = 220;
        g.save(); g.beginPath(); g.roundRect(px - 6, py - 6, pw + 12, ph + 12, 22); g.fillStyle = "#f2b705"; g.fill();
        g.beginPath(); g.roundRect(px, py, pw, ph, 18); g.clip(); g.drawImage(im, px, py, pw, ph); g.restore();
      } catch (e) { /* сурет жүктелмесе - онсыз */ }
    }
    g.fillStyle = "#f2b705"; g.fillRect(120, 1010, 90, 6);
    // Есім портретке тимесін: орын тар болса, қаріп кішірейеді
    const maxW = (pr ? W - 120 - 176 - 40 : W - 120) - 120;
    let fs = 46;
    do { g.font = `700 ${fs}px Unbounded, Inter, system-ui, sans-serif`; fs -= 2; } while (g.measureText(q.a).width > maxW && fs > 26);
    g.fillStyle = "#ffffff"; g.fillText(q.a, 120, 1080);
    g.fillStyle = "rgba(255,255,255,.75)"; g.font = "500 30px Inter, system-ui, sans-serif"; g.fillText(q.y + (q.src ? " · " + q.src : ""), 120, 1126);
    g.fillStyle = "rgba(255,255,255,.85)"; g.font = "700 28px Inter, system-ui, sans-serif"; g.textAlign = "center";
    g.fillText("AO17 · mustafa7677.github.io/CS50MUSS", W / 2, H - 70);
    const blob = await new Promise((r) => c.toBlob(r, "image/png"));
    if (!blob) return;
    const file = new File([blob], "cs50kz-soz.png", { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: q.a }); return; } catch (e) { if (e.name === "AbortError") return; }
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30_000);
    toast("Сурет жүктелді 🖼");
  }
  // Шағын «Ұлағатты сөз» (лекция соңы, жаттығу беті): кездейсоқ сөз, «Тағы бір» батырмасы
  function miniQuote(box) {
    if (!box) return;
    Promise.all([loadScript("assets/data/quotes.js"), portraits()]).then(([, P]) => {
      const Q = window.CS50KZ_QUOTES || [];
      if (!Q.length) return;
      let i = Math.floor(Math.random() * Q.length);
      const draw = () => {
        const q = Q[i];
        box.innerHTML = `${faceHtml(q.a, P, "qt-mono")}
          <div class="qm-body"><small class="qt-label">Ұлағатты сөз</small>
            <blockquote>${q.t.split(" / ").map(escapeHtml).join("<br>")}</blockquote>
            <figcaption><b>${escapeHtml(q.a)}</b> <span>${escapeHtml(q.y)}</span></figcaption>
            <div class="qm-actions"><button type="button" class="qm-next">↻ Тағы бір сөз</button><a href="${ROOT_URL}alash.html">Тұлғалар туралы →</a></div>
          </div>`;
      };
      draw();
      box.addEventListener("click", (e) => {
        if (!e.target.closest(".qm-next")) return;
        let k = i;
        while (Q.length > 1 && k === i) k = Math.floor(Math.random() * Q.length);
        i = k; draw(); box.querySelector(".qm-next").focus();
      });
    }).catch(() => {});
  }

  // Лекция оқылғанда Бота ұлы сөзбен құттықтайды
  function quoteCheer(head = "Жарайсыз!") {
    loadScript("assets/data/quotes.js").then(() => {
      const Q = window.CS50KZ_QUOTES || [];
      if (!Q.length) return;
      const q = Q[Math.floor(Math.random() * Q.length)];
      botaSay(`${head} ${q.a}: «${q.t.replace(/ \/ /g, " ")}»`, "happy");
    }).catch(() => {});
  }

  // Басты беттегі «Бүгінгі мақсат» виджеті
  function drawGoal(box) {
    if (!box) return;
    const g = goalStats(), done = g.today >= g.goal;
    const r = 26, C = 2 * Math.PI * r, frac = Math.min(1, g.today / g.goal);
    box.classList.toggle("done", done);
    box.innerHTML = `
      <svg class="goal-ring" viewBox="0 0 64 64" width="64" height="64" role="img" aria-label="Бүгін ${g.today} / ${g.goal} әрекет">
        <circle cx="32" cy="32" r="${r}" class="goal-bg"/>
        <circle cx="32" cy="32" r="${r}" class="goal-fg" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - frac)}"/>
        <text x="32" y="37" text-anchor="middle">${done ? "✓" : `${Math.min(g.today, g.goal)}/${g.goal}`}</text>
      </svg>
      <div class="goal-txt">
        <b>Бүгінгі мақсат: ${g.goal} әрекет</b>
        <span>${done ? "Орындалды - керемет! 🎉" : g.today ? `Тағы ${g.goal - g.today} әрекет қалды` : "Лекция бөлімі, тест, карточка не тапсырма - бәрі саналады"}${g.streak ? ` · 🔥 ${g.streak} күн қатарынан` : ""}</span>
      </div>
      <div class="goal-pick" role="group" aria-label="Күнделікті мақсат">${goalChoices().map((n) => `<button type="button" data-g="${n}" aria-pressed="${n === g.goal}">${n}</button>`).join("")}</div>`;
    box.querySelectorAll(".goal-pick button").forEach((b) => b.addEventListener("click", () => {
      try { localStorage.setItem("cs50kz:goal", b.dataset.g); } catch (e) {}
      drawGoal(box);
      box.querySelector(`.goal-pick button[data-g="${b.dataset.g}"]`).focus();
    }));
  }

  // Көлденең айналатын кестелер пернетақтамен де айналсын (қолжетімділік: scrollable-region-focusable)
  function initWideTables() {
    const mark = () => document.querySelectorAll(".content table, .content div[style*='overflow-x']").forEach((t) => { if (t.scrollWidth > t.clientWidth + 1 && !t.hasAttribute("tabindex")) t.tabIndex = 0; });
    mark();
    addEventListener("load", mark);
    addEventListener("resize", mark);
  }

  // ---------- Курстың басты беті (python/index.html т.б.): карталарда прогресс ----------
  function initCourseHome() {
    const sw = document.querySelector(".cx-switch a.on");
    if (sw && sw.parentElement.scrollWidth > sw.parentElement.clientWidth) sw.parentElement.scrollLeft = Math.max(0, sw.offsetLeft - 40);
    const c = document.body.dataset.course;
    if (!c) return;
    const p = Progress.load();
    const cards = [...document.querySelectorAll(".week-card[data-id]")];
    let read = 0;
    cards.forEach((card) => {
      const id = c + ":" + card.dataset.id, st = card.querySelector(".status");
      if (card.classList.contains("soon") || !st) return;
      const q = p.quiz[id];
      if (q && !card.querySelector(".card-meta")) {
        const meta = document.createElement("div");
        meta.className = "card-meta";
        meta.innerHTML = `<span>📝 ${q.best}/${q.total}</span>`;
        st.before(meta);
      }
      if (p.read[id]) { read++; card.classList.add("is-read"); st.textContent = "Оқылды ✓"; }
    });
    const ready = cards.filter((x) => !x.classList.contains("soon")).length;
    const bar = document.querySelector(".course-progress");
    if (bar) {
      const pct = ready ? Math.round((read / ready) * 100) : 0;
      const last = readJson("cs50kz:last:" + c, null);
      bar.innerHTML = `<div class="cp2-ring" style="--pct:${pct}"><b>${read}<small>/${ready}</small></b></div>
        <div><b>${read ? "Жарайсыз, жалғастырыңыз!" : "Курсты бастаңыз"}</b><span>${ready} лекция дайын · ${read} оқылды</span></div>
        ${last && last.id && last.id.startsWith(c + ":") ? `<a class="btn gold" href="${ROOT_URL}${c}/lectures/${escapeHtml(last.id.split(":")[1])}.html">Жалғастыру: ${escapeHtml(last.num || "")} →</a>` : ""}`;
    }
  }

  // ---------- Курс таңдағыш (жоғарғы жолақ) және телефондағы мәзір ----------
  const COURSE_META = [
    { id: "x", name: "CS50x", title: "Информатикаға кіріспе", color: "#087a96", total: 12, href: "lectures.html" },
    { id: "python", name: "CS50P", title: "Python бағдарламалау", color: "#3776ab", total: 10, href: "python/index.html" },
    { id: "sql", name: "CS50 SQL", title: "Дерекқорлар", color: "#7c3aed", total: 7, href: "sql/index.html" },
    { id: "ai", name: "CS50 AI", title: "Жасанды интеллект", color: "#c42a68", total: 7, href: "ai/index.html" },
    { id: "web", name: "CS50 Web", title: "Веб-бағдарламалау", color: "#c2410c", total: 9, href: "web/index.html" },
    { id: "cpp", name: "C++", title: "C++ бағдарламалау", color: "#4f46e5", total: 8, href: "cpp/index.html", own: true },
    { id: "java", name: "Java", title: "Java бағдарламалау", color: "#d97706", total: 8, href: "java/index.html", own: true },
    { id: "en", name: "English", title: "Ағылшын тілі A0-C1", color: "#0f766e", total: 48, href: "en/index.html", own: true, nocert: true, unit: "сабақ" },
    { id: "math", name: "Math", title: "Математика", color: "#15803d", total: 162, href: "math/index.html", own: true, nocert: true, unit: "сабақ" },
  ];
  // Ағылшын курсы: лекция белгісі «A1 · 2-сабақ» (week-N -> деңгей мен сабақ)
  const EN_LV = ["A0", "A1", "A2", "B1", "B2", "C1"];
  const EN_PLAN = [[0,1],[0,3],[0,4],[0,6],[1,1],[1,3],[1,5],[1,7],[2,1],[2,3],[2,5],[2,7],[3,1],[3,3],[3,5],[3,7],[4,1],[4,3],[4,5],[4,7],[5,1],[5,3],[5,5],[5,7],[0,2],[0,5],[0,7],[0,8],[1,2],[1,4],[1,6],[1,8],[2,2],[2,4],[2,6],[2,8],[3,2],[3,4],[3,6],[3,8],[4,2],[4,4],[4,6],[4,8],[5,2],[5,4],[5,6],[5,8]]; /* en_plan: week-K -> [деңгей, деңгейдегі нөмір]; tools/en_plan.py-дан build.py жаңартады */
  // Математика: 25 пән, сабақ саны пәнде әртүрлі (жалғыз жоспар: tools/math_plan.py; тест MATH_COUNTS пен COURSE_META.total сәйкестігін тексереді)
  const MATH_COUNTS = [7, 8, 6, 8, 7, 7, 6, 6, 7, 5, 6, 6, 7, 6, 7, 6, 6, 7, 7, 6, 6, 5, 6, 6, 8];
  const MATH_NAMES = ["Precalculus", "Linear Algebra", "Analytic Geometry", "Differential Calculus", "Integral Calculus", "Multivariable Calculus", "Vector Calculus", "Sequences and Series", "Ordinary Differential Equations", "Partial Differential Equations", "Complex Analysis", "Fourier & Laplace Transforms", "Probability Theory", "Mathematical Statistics", "Discrete Mathematics", "Numerical Analysis", "Mathematical Optimization", "Real Analysis", "Abstract Algebra", "Number Theory", "Topology", "Differential Geometry", "Functional Analysis", "Stochastic Processes", "Arithmetic"]; // пән атаулары ТЕК ағылшынша (tools/math_plan.py)
  const mathLabel = (n) => { let i = 0; while (i < MATH_COUNTS.length - 1 && n >= MATH_COUNTS[i]) { n -= MATH_COUNTS[i]; i++; } return `${MATH_NAMES[i]} · ${n + 1}-сабақ`; };
  const unitLabel = (courseId, n) => (courseId === "en" ? (EN_PLAN[n] ? `${EN_LV[EN_PLAN[n][0]]} · ${EN_PLAN[n][1]}-сабақ` : `week-${n}`) : courseId === "math" ? mathLabel(n) : `${n}-апта`);
  function courseReadCount(p, id) {
    return Object.keys(p.read || {}).filter((k) => p.read[k] && (id === "x" ? ORDER.includes(k) : k.startsWith(id + ":"))).length;
  }
  function initCourseMenu() {
    const pill = document.querySelector(".course-pill");
    if (!pill) return;
    let menu = null;
    const close = () => { if (menu) menu.hidden = true; pill.setAttribute("aria-expanded", "false"); };
    // Алты бағыт (каталогтан): бағытты басқанда оның академиялары сол жерде ашылады
    const directions = (box) => catalog().then((cat) => {
      const rel = location.href.startsWith(ROOT_URL) ? location.href.slice(ROOT_URL.length).split(/[?#]/)[0] : "";
      const here = catalogHere(cat, rel);
      box.innerHTML = `<div class="cm-dirs">${cat.dirs.map(([k, n, , ic]) => `<button type="button" class="cm-dir" data-g="${k}" aria-expanded="false" aria-controls="cm-g-${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg><b>${n}</b><span>${cat.site.filter((s) => s.g === k).length}</span></button>`).join("")}</div>` +
        cat.dirs.map(([k, n]) => `<div class="cm-acad cm-list cm-${k}" id="cm-g-${k}" data-g="${k}" role="group" aria-label="${n}" hidden>${cat.site.filter((s) => s.g === k).map((s) =>
          `<a class="cm-ac" href="${ROOT_URL + s.h}" style="--a:${s.a};--a2:${s.a2}"${here && here.id === s.id ? ' aria-current="true"' : ""}><svg viewBox="0 0 48 48" aria-hidden="true">${s.i}</svg><span class="cm-txt"><b>${escapeHtml(s.kk)}</b><small>${escapeHtml(s.f)}</small></span></a>`).join("")}</div>`).join("") +
        `<a class="cm-all" href="${ROOT_URL}academies.html">Барлық ${cat.site.length} академия</a>`;
      const pick = (g) => box.querySelectorAll(".cm-dir").forEach((b) => { const on = b.dataset.g === g && b.getAttribute("aria-expanded") !== "true"; b.setAttribute("aria-expanded", String(on)); box.querySelector("#cm-g-" + b.dataset.g).hidden = !on; });
      box.addEventListener("click", (e) => { const b = e.target.closest(".cm-dir"); if (b) pick(b.dataset.g); });
      if (here) pick(here.g);
    }).catch(() => { box.innerHTML = `<a class="cm-all" href="${ROOT_URL}academies.html">Барлық академия</a>`; });
    const build = () => {
      const p = Progress.load();
      const cur = pill.dataset.course;
      menu = document.createElement("div");
      menu.className = "course-menu";
      menu.id = "course-menu";
      menu.setAttribute("role", "dialog");
      menu.setAttribute("aria-label", "Академиялар мен курстар");
      menu.tabIndex = -1;
      // лекция курстары үш академияға бөлінген: әр топтың басында академия бетіне сілтеме
      const ACAD = { x: ["Бағдарламалау академиясы", "programming.html"], en: ["English Academy", "en/"], math: ["Математика академиясы", "math/"] };
      const rows = COURSE_META.map((c) => {
        const read = courseReadCount(p, c.id), pct = Math.round((read / c.total) * 100);
        const sep = ACAD[c.id] ? `<a class="cm-sep" href="${ROOT_URL + ACAD[c.id][1]}">${ACAD[c.id][0]}</a>` : "";
        return sep + `<a class="cm-row${c.own ? " own" : ""}${c.id === cur ? " on" : ""}" href="${ROOT_URL + c.href}" style="--c:${c.color}"${c.id === cur ? ' aria-current="page"' : ""}>
          <span class="cm-dot" aria-hidden="true"></span>
          <span class="cm-txt"><b>${c.name}</b><small>${escapeHtml(c.title)}</small></span>
          <span class="cm-prog"><i style="width:${pct}%"></i></span><span class="cm-n">${read}/${c.total}</span></a>`;
      }).join("");
      const links = (list) => list.map(([h, n]) => `<a href="${ROOT_URL + h}">${n}</a>`).join("");
      menu.innerHTML = `<div class="cm-head">Академиялар</div><div class="cm-top"></div>
        <div class="cm-head cm-head2">Курстар</div>${rows}
        <a class="cm-all" href="${ROOT_URL}courses.html">Барлық курстар және оқу жолы</a>
        <div class="cm-head cm-head2">Зертханалар мен жобалар</div>
        <div class="cm-more">${links([["academy/course.html", "AO17 CS курсы"], ["academy/3d/index.html", "3D зертханалар"], ["academy/3d/app/index.html", "3D қолданба"], ["academy/labs/index.html", "CS зертханалары"],
          ["academy/pro/index.html", "Кәсіби IT бағдарламалары"], ["academy/comics.html", "Комикстер"], ["academy/methods.html", "Оқу тактикалары"], ["academy/oyu.html", "Ою студиясы"], ["academy/bota.html", "Бота әлемі"],
          ["academy/xray.html", "AO17 X-RAY"], ["academy/morph.html", "AO17 MORPH"], ["academy/study.html", "Менің оқуым"]])}</div>
        <div class="cm-site">${links([["lectures.html#main", "Лекциялар"], ["practice.html", "Жаттығу"], ["games.html", "Ойындар"], ["playground.html", "Сынақ алаңы"], ["glossary.html", "Сөздік"], ["map.html", "CS50x картасы"], ["cheatsheet.html", "Шпаргалка"], ["profile.html", "Профиль"]])}</div>`;
      document.body.appendChild(menu);
      document.addEventListener("focusin", (e) => { if (!menu.hidden && !menu.contains(e.target) && !pill.contains(e.target)) close(); });   // Tab мәзірден шықса, ол бетті жауып тұрмайды
      return directions(menu.querySelector(".cm-top"));
    };
    const warm = () => { loadCss("assets/css/academies.css"); catalog().catch(() => {}); };
    pill.addEventListener("pointerenter", warm, { once: true });
    pill.addEventListener("focus", warm, { once: true });
    pill.addEventListener("click", (e) => {
      e.stopPropagation();
      if (menu && !menu.hidden) { close(); return; }
      const ready = Promise.all([loadCss("assets/css/academies.css"), menu ? null : build()]);
      const r = pill.getBoundingClientRect();
      menu.style.top = Math.round(r.bottom + 8) + "px";
      menu.hidden = false;
      // кең экранда мәзір батырманың астынан ашылады, телефонда экран енімен (academies.css)
      const w = Math.min(440, innerWidth - 24), big = innerWidth > 640;
      menu.style.left = big ? Math.max(12, Math.min(r.left, innerWidth - w - 16)) + "px" : "";
      menu.style.right = big ? "auto" : "";
      menu.style.opacity = "0";
      pill.setAttribute("aria-expanded", "true");
      const show = () => { if (menu.style.opacity === "") return; menu.style.opacity = ""; if (!menu.hidden && !menu.contains(document.activeElement)) (menu.querySelector(".cm-dir") || menu).focus({ preventScroll: true }); };
      ready.then(show);
      setTimeout(show, 600);   // желі баяу болса да мәзір ашылады
    });
    document.addEventListener("click", (e) => { if (menu && !menu.hidden && !menu.contains(e.target)) close(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && menu && !menu.hidden) { close(); pill.focus(); } });
    window.addEventListener("resize", () => { if (menu && !menu.hidden) close(); });
  }
  // Беттің академиясы: түбірге қатысты жол бойынша каталогтағы жолы не undefined
  function catalogHere(cat, rel) {
    const lab = (rel.match(/^academy\/3d\/([^/]+)\//) || [])[1];
    const id = lab ? (cat.academies.find((a) => (a.labs || []).some((x) => x[0] === lab)) || {}).id
      : /^academy\/[msc]\d\d\//.test(rel) ? "cs" : (rel.match(/^academy\/([^/]+)\//) || [])[1] || (rel.match(/^(en|math)\//) || [])[1] || (/^(lectures|python|sql|ai|web|cpp|java)\/|^programming\.html$/.test(rel) ? "programming" : /^academy\/(index\.html)?$/.test(rel) ? "cs" : "");
    return cat.site.find((s) => s.id === id);
  }

  // ---------- Әр беттің тақырып тақтасы: «Бота саяхаты» мультфильмі ----------
  // Басты беттегі оқиғаның жалғасы. Әр курс - бір күндік саяхат: 0-сабақ таң атқанда басталады, соңғы сабақ
  // түнде киіз үйге жетумен аяқталады. Бота жердегі жолақта тұрады, орны - курстағы орныңыз; аспанда курстың
  // шоқжұлдызы. Бет ашылғанда қысқа «кадр» ойналады: төбелер көтеріледі, күн/ай шығады, шоқжұлдыз сызылады,
  // Бота өз орнына жүріп келеді. Қозғалыс азайтылса - бәрі бірден соңғы күйінде (CSS: .fm, style.css).
    const FILM_CON = {
    code: [[[30, 20], [10, 50], [30, 80]], [[60, 14], [44, 86]], [[74, 20], [94, 50], [74, 80]]],
    python: [[[82, 18], [34, 16], [16, 36], [36, 52], [70, 54], [86, 72], [66, 88], [18, 86]]],
    math: [[[12, 24], [88, 24]], [[34, 24], [30, 86]], [[64, 24], [70, 86]]],
    en: [[[16, 88], [50, 12], [84, 88]], [[30, 58], [70, 58]]],
    sql: [[[14, 22], [86, 22], [86, 78], [14, 78], [14, 22]], [[14, 50], [86, 50]], [[50, 22], [50, 78]]],
    ai: [[[14, 28], [50, 16], [86, 50], [50, 84], [14, 72]], [[14, 28], [50, 84]], [[14, 72], [50, 16]]],
    // Жетіқарақшы (Үлкен аю): жалпы беттерге
    sky: [[[6, 34], [24, 26], [40, 36], [54, 44], [58, 74], [86, 80], [92, 50], [54, 44]]],
  };
  // Сахна лекция беттерінде жоқ (мәтінге назар); қалған беттерде Бота - сіздің нақты жолыңыз:
  // курс бетінде сол курстың оқылған сабақтары, жалпы беттерде барлық курстар бойынша.
  function filmInfo() {
    const path = location.pathname;
    const own = (path.match(/\/(python|sql|ai|web|cpp|java|en|math)\//) || [])[1];
    const p0 = Progress.load();
    const metas = own ? COURSE_META.filter((m) => m.id === own) : COURSE_META;
    const total = metas.reduce((a, m) => a + m.total, 0);
    const done = metas.reduce((a, m) => a + courseReadCount(p0, m.id), 0);
    const p = total ? Math.min(1, done / total) : 0;
    const con = { math: "math", en: "en", python: "python", sql: "sql", ai: "ai", web: "code", java: "code", cpp: "code" }[own] || (/\/(lectures|courses|programming)/.test(path) ? "code" : "sky");
    // Саяхат басталмаса - таң; жол жүрген сайын түс, кеш; соңына жақын - түн, киіз үйде от жанып тұр
    const phase = p < 0.2 ? "dawn" : p < 0.5 ? "day" : p < 0.8 ? "dusk" : "night";
    return { p, phase, con, done, total, seed: [...path].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) };
  }
  function filmRand(seed) { let s = seed || 1; return () => ((s = (s * 1103515245 + 12345) >>> 0) / 4294967296); }
  // ---------- Мұрағат тақтасы (Дизайн 6.0): тақырып блогының артқы жоспары ----------
  // Мультфильм (жұлдыз, бұлт, жүрген кейіпкер, киіз үй) алынды. Орнына: шаңырақтан түскен жарық бағаны, академия фактурасы
  // (code - газеттің баспа жолдары, en - қолжазба жолдары, math - циркуль доғалары мен өлшем белгілері) және жарықта қалқыған шаң.
  function filmSky(info) {
    const r = filmRand(info.seed);
    const ac = root.dataset.ac;
    let tex = "";
    if (ac === "en") {
      for (let k = 0; k < 7; k++) {
        const y = 60 + k * 30;
        let d = `M560 ${y}`;
        for (let x = 560; x < 990; x += 18) d += `q4 ${(r() * 10 - 6).toFixed(1)} 9 0t9 0`;
        tex += `<path d="${d}"/>`;
      }
    } else if (ac === "math") {
      for (let k = 0; k < 5; k++) { const rr = 60 + k * 34 + r() * 8; tex += `<circle cx="860" cy="120" r="${rr.toFixed(0)}" pathLength="1" style="--k:${k}"/>`; }
      tex += '<path d="M600 120H990M860 0V300"/>';
      for (let x = 620; x < 990; x += 30) tex += `<path d="M${x} 114v12"/>`;
    } else {
      for (let c = 0; c < 3; c++) for (let k = 0; k < 11; k++) {
        const x0 = 560 + c * 146, w = 120 - (r() < .15 ? r() * 60 : 0), y = 34 + k * 22;
        tex += `<path d="M${x0} ${y}h${w.toFixed(0)}"/>`;
      }
    }
    let dust = "";
    for (let k = 0; k < 12; k++) dust += `<circle cx="${(640 + r() * 300).toFixed(0)}" cy="${(40 + r() * 230).toFixed(0)}" r="${(0.8 + r() * 1.6).toFixed(1)}" style="--d:${(r() * 9).toFixed(1)}s;--dx:${(r() * 40 - 20).toFixed(0)}px"/>`;
    return '<div class="fm-beam" aria-hidden="true"></div>' +
      `<svg class="fm-sky fm-plate" viewBox="0 0 1000 300" preserveAspectRatio="xMaxYMin slice" aria-hidden="true" focusable="false"><g class="fm-tex fm-tex-${ac}">${tex}</g><g class="fm-dust">${dust}</g></svg>`;
  }
  // Төменгі жиек: гравюра сызығы, ортасында ою-ромб; оқылған сабақ саны мөр болып басылады
  function filmGround(info, W) {
    const H = 40, m = W / 2;
    const seal = info.done ? `<g class="fm-seal" transform="translate(34 20)"><circle r="15"/><circle r="11.5" class="fm-seal-in"/><text y="4" text-anchor="middle">${info.done}/${info.total}</text></g>` : "";
    return `<svg class="fm-ground fm-rule" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true" focusable="false">` +
      `<path class="fm-line" d="M${info.done ? 60 : 16} 22H${m - 22}M${m + 22} 22H${W - 16}"/><path class="fm-line fm-line2" d="M${info.done ? 60 : 16} 27H${m - 30}M${m + 30} 27H${W - 16}"/>` +
      `<path class="fm-orn" d="M${m} 13l9 9-9 9-9-9z M${m} 18l4 4-4 4-4-4z"/>${seal}</svg>`;
  }
  // ---------- Әр беттің өз белгісі: тақтаның бос оң жағында алтын эмблема өзі сызылады (басты беттің шаңырағы сияқты) ----------
  // Сызықтар pathLength="1" (style.css: .fm-em), бір нүкте-акцент көгілдір. viewBox: -100..100.
  const P = (d) => `<path class="em-s" d="${d}" pathLength="1"/>`;
  const EMBLEMS = {
    shan: P("M0-62A62 62 0 1 1 0 62A62 62 0 1 1 0-62") + P("M-50-22H50M-50 22H50") + P("M-22-50V50M22-50V50") + '<path class="em-a" d="M0-15L15 0 0 15-15 0Z"/>',
    code: P("M-38-42L-78 0-38 42") + P("M38-42L78 0 38 42") + P("M16-60L-16 60") + '<rect class="em-a" x="50" y="50" width="12" height="20" rx="2"/>',
    book: P("M0-44C-28-62-62-58-84-46V56C-62 44-28 42 0 60") + P("M0-44C28-62 62-58 84-46V56C62 44 28 42 0 60") + P("M0-44V60") + P("M-68-22C-50-30-26-28-14-20M-68 0C-50-8-26-6-14 2M14-20C26-28 50-30 68-22M14 2C26-6 50-8 68 0") + '<path class="em-a" d="M40-52V-12L50-20 60-12V-52Z"/>',
    watch: P("M0-46A58 58 0 1 1 0 70A58 58 0 1 1 0-46") + P("M-12-66H12M0-66V-46") + P("M0-34V-26M58 12H50M0 58V50M-58 12H-50") + P("M0 12L26-16") + '<circle class="em-a" cx="0" cy="12" r="7"/>',
    compass: P("M0-62A10 10 0 1 1 0-42A10 10 0 1 1 0-62") + P("M-5-44L-46 62") + P("M5-44L42 56") + P("M-70 40A80 80 0 0 0 66 34") + '<circle class="em-a" cx="42" cy="58" r="6"/>',
    route: P("M-80 66C-40 10-6 72 20 14S64-50 80-70") + P("M-80 66m-10 0a10 10 0 1 0 20 0a10 10 0 1 0-20 0") + P("M80-70V-96L104-88 80-80") + '<circle class="em-a" cx="20" cy="14" r="7"/>',
    chart: P("M-78-72V70H84") + P("M-54 70V30M-24 70V6M6 70V22M36 70V-14") + P("M-62 6L-24-20 8-6 58-58") + P("M58-58H38M58-58V-38") + '<circle class="em-a" cx="58" cy="-58" r="7"/>',
    target: P("M0-70A70 70 0 1 1 0 70A70 70 0 1 1 0-70") + P("M0-44A44 44 0 1 1 0 44A44 44 0 1 1 0-44") + P("M0-18A18 18 0 1 1 0 18A18 18 0 1 1 0-18") + P("M78-78L6-6M78-78H58M78-78V-58") + '<circle class="em-a" r="6"/>',
    medal: P("M0-74A40 40 0 1 1 0 6A40 40 0 1 1 0-74") + P("M-22 0L-38 76-18 62-4 80") + P("M22 0L38 76 18 62 4 80") + '<path class="em-a" d="M0-56L7-42 22-40 11-29 14-14 0-21-14-14-11-29-22-40-7-42Z"/>',
    card: P("M-78-52H78V52H-78Z") + P("M-36-20A18 18 0 1 1-36 16A18 18 0 1 1-36-20") + P("M-62 40C-56 24-16 24-10 40") + P("M8-16H56M8 4H48M8 24H36") + '<circle class="em-a" cx="62" cy="-38" r="6"/>',
    board: P("M-84-60H84V40H-84Z") + P("M-30 40L-46 80M30 40L46 80") + P("M-64 18L-30-14 0 4 52-36") + '<circle class="em-a" cx="52" cy="-36" r="7"/>',
    lens: P("M-18-70A52 52 0 1 1-18 34A52 52 0 1 1-18-70") + P("M20 20L72 72") + P("M-46-34A34 34 0 0 1-18-52") + '<circle class="em-a" cx="72" cy="72" r="7"/>',
    shield: P("M0-80L62-54V4C62 44 32 66 0 82C-32 66-62 44-62 4V-54Z") + P("M18-14A22 22 0 1 0 18 18") + '<circle class="em-a" cx="0" cy="40" r="5"/>',
    quill: P("M66-80C16-66-26-26-48 52") + P("M66-80C60-24 22 18-48 52") + P("M26-46L2-6M40-58L18-28") + P("M-48 52L-60 74") + P("M-84 82H20") + '<circle class="em-a" cx="-60" cy="74" r="6"/>',
    cards: P("M-70-40L30-62 48 30-52 52Z") + P("M-40-56L60-56 60 40-40 40Z") + P("M-10-70L82-48 64 44-28 22Z") + '<circle class="em-a" cx="10" cy="-8" r="7"/>'
  };
  const EMBLEM_OF = { "about.html": "shan", "alash.html": "quill", "certificate.html": "medal", "cheatsheet.html": "book", "copyright.html": "shield",
    "debug.html": "code", "detective.html": "lens", "exam.html": "watch", "flashcards.html": "cards", "flask.html": "code", "glossary.html": "book",
    "map.html": "route", "metrics.html": "chart", "partners.html": "chart", "playground.html": "code", "practice.html": "target", "profile.html": "card",
    "teacher.html": "board", "viz.html": "chart", "math/exam.html": "watch", "math/ubt.html": "watch", "math/formulas.html": "compass",
    "math/glossary.html": "book", "math/practice.html": "target", "math/route.html": "route" };
  function pageKey() { const m = location.pathname.match(/(?:^|\/)((?:math|en)\/)?([\w-]+\.html)$/); return m ? (m[1] || "") + m[2] : "index.html"; }
  function emblemFor(card) {
    if (!card.classList.contains("lecture-head")) return "";
    const k = pageKey();
    return EMBLEM_OF[k] || (/^en\//.test(k) ? "book" : "");
  }
  // Тақырып сөзбе-сөз маскадан көтеріледі (басты беттің тақырыбымен бір тіл). Ішкі элемент (мысалы, түрлі түсті жол) бүтін бір бірлік.
  function splitTitle(h) {
    if (!h || h.dataset.fx) return;
    h.dataset.fx = "1";
    let i = 0;
    const wrap = (node) => { const o = document.createElement("span"); o.className = "fx-w"; o.style.setProperty("--w", i++); const n = document.createElement("span"); n.append(node); o.append(n); return o; };
    [...h.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const parts = n.textContent.split(/(\s+)/), frag = document.createDocumentFragment();
        parts.forEach((t) => { if (!t) return; frag.append(/^\s+$/.test(t) ? document.createTextNode(t) : wrap(document.createTextNode(t))); });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) n.replaceWith(wrap(n.cloneNode(true)));
    });
  }

  function initFilm() {
    if (PAGE) return;  // лекция беті: мультфильм жоқ
    const cards = document.querySelectorAll(".content .lecture-head, .cx-hero, .py-hero");
    if (!cards.length) return;
    const info = filmInfo();
    const still = root.classList.contains("reduce-motion") || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
    cards.forEach((card) => {
      if (card.querySelector(".fm")) return;
      const box = document.createElement("div");
      box.className = "fm";
      box.setAttribute("aria-hidden", "true");
      box.innerHTML = filmSky(info) + '<div class="fm-floor"></div>';
      card.classList.add("has-film");
      card.dataset.phase = info.phase;
      const ac = /^en\//.test(pageKey()) || COURSE === "en" ? "en" : /^math\//.test(pageKey()) || COURSE === "math" ? "math" : "";
      if (ac) card.dataset.ac = ac;
      card.prepend(box);
      const em = emblemFor(card);
      if (em && EMBLEMS[em]) {
        const e = document.createElement("div");
        e.className = "fm-em fm-em-" + em;
        e.setAttribute("aria-hidden", "true");
        e.innerHTML = `<svg viewBox="-110 -110 220 220" focusable="false"><g class="em-orbit"><circle r="100"/></g><g class="em-art">${EMBLEMS[em]}</g></svg>`;
        card.append(e);
        card.classList.add("has-emblem");
      }
      if (!still) splitTitle(card.querySelector("h1"));
      const floor = box.querySelector(".fm-floor");
      let w = 0;
      const draw = () => {
        const nw = Math.round(card.clientWidth);
        if (!nw || nw === w) return;
        w = nw;
        floor.innerHTML = filmGround(info, w);
      };
      draw();
      if (window.ResizeObserver) new ResizeObserver(draw).observe(card);
      if (still || !("IntersectionObserver" in window)) return;
      card.classList.add("fm-anim");
      // Кадр бір рет ойналады (экранға кіргенде); фондық қозғалыс тек тақта көрініп тұрғанда жүреді
      const io = new IntersectionObserver((es) => es.forEach((e) => {
        card.classList.toggle("fm-vis", e.isIntersecting);
        if (e.isIntersecting) card.classList.add("fm-play");
      }));
      io.observe(card);
    });
  }

  // ---------- «Кино» қабаты: сабақтан басқа беттің бәрі бір фильм сияқты ашылады ----------
  // 1) Бөлім тақырыбы экранға кіргенде астында алтын керуен ізі сызылады.
  // 2) Карточкалар керуендей бірінен соң бірі келеді (бір қатардағылар кезекпен).
  // Тек экраннан төмен тұрғандар жасырылады (бірінші экран жыпылықтамайды); JS кейін салған карточкалар да қамтылады.
  function initCinema() {
    if (PAGE || document.querySelector(".st-scene")) return;  // сабақ пен басты бет (өз оқиғасы бар)
    const still = root.classList.contains("reduce-motion") || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (still || !("IntersectionObserver" in window)) return;
    const CARD = /(^|-)(card|tile|step|feature|tool)$/;
    // Ойын алаңы, тест, форма - интерактивті: олар ешқашан «ашылмайды», бірден тұрады.
    // .reel - дағды академияларының кино-скролы (reel.js): өз қозғалысы бар, екінші қабат керек емес
    const skip = ".topbar, .footer, .has-film, .toc, nav, dialog, .course-menu, .bota-pop, .game-stage, .gx-play, .quiz, form, .tb, .axc-studio, [data-math-app] .mx-loading, .reel";
    const seen = new WeakSet();
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      const el = e.target;
      if (!seen.has(el)) {
        seen.add(el);
        if (e.isIntersecting || e.boundingClientRect.top < 0) { io.unobserve(el); return; }
        el.classList.add("cine-wait");
        return;
      }
      if (!e.isIntersecting && e.boundingClientRect.top > 0) return;
      el.classList.add("cine-in");
      io.unobserve(el);
      setTimeout(() => el.classList.remove("cine-wait", "cine-in"), 1600);
    }), { rootMargin: "0px 0px -6% 0px" });
    const take = (scope) => {
      if (!scope.isConnected || scope.closest(skip)) return;
      [scope, ...scope.querySelectorAll("h2, [class]")].forEach((el) => {
        if (seen.has(el) || el.closest(skip)) return;
        const isHead = el.tagName === "H2";
        if (!isHead && !(el.classList && [...el.classList].some((c) => CARD.test(c)))) return;
        if (!isHead && el.parentElement && el.parentElement.closest("[class*='card'], [class*='tile']")) return;  // карточка ішіндегі ұсақ бөлік емес
        if (isHead) el.classList.add("cine-h");
        else {
          // бір қатардағы бауырларымен кезек: керуен
          const sibs = [...el.parentElement.children];
          el.style.setProperty("--cd", (Math.min(sibs.indexOf(el), 40) % 6) * 75 + "ms");
          el.classList.add("cine-c");
        }
        io.observe(el);
      });
    };
    take(document.body);
    // Ойындар, курс карточкалары т.б. JS-пен кейін салынады: тек жаңа түйіндерді, кадрына бір рет қараймыз
    // Тек бет ашылғандағы алғашқы көрсетілім (курс тізімі, ойындар каталогы); кейінгі өзгерістер - пайдаланушы әрекеті, оларды анимацияламаймыз
    const fresh = new Set();
    let tick = 0;
    const mo = new MutationObserver((ms) => {
      ms.forEach((m) => m.addedNodes.forEach((n) => { if (n.nodeType === 1 && !n.closest(".fm")) fresh.add(n); }));
      if (fresh.size && !tick) tick = requestAnimationFrame(() => { tick = 0; fresh.forEach(take); fresh.clear(); });
    });
    mo.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => mo.disconnect(), 2000);
  }
  // ---------- Төменгі бөлім (tools/build.py footer_block): телефонда төрт баған жиналады ----------
  // Тақырып батырмаға айналады; кең экранда бәрі ашық, JavaScript-сіз де ашық тұрады.
  function initFooter() {
    const cols = [...document.querySelectorAll(".footer .ft-col")], mq = matchMedia("(max-width: 640px)");
    if (!cols.length) return;
    // телефонда құқықтық мәтін де жиналады: © жолы мен сілтемелер көрініп тұрады (HTML-де мәтін толық қалады)
    const lic = document.querySelector(".ft-legal .ft-lic");
    const fold = () => {
      const old = lic && lic.parentElement.querySelector(".ft-more");
      if (!lic || mq.matches === !!old) return;
      lic.hidden = mq.matches;
      if (old) { old.remove(); return; }
      const b = document.createElement("button");
      lic.id = lic.id || "ft-lic";
      b.type = "button"; b.className = "ft-more"; b.textContent = "Авторлар мен лицензия мәтіні";
      b.setAttribute("aria-expanded", "false"); b.setAttribute("aria-controls", lic.id);
      b.addEventListener("click", () => { lic.hidden = !lic.hidden; b.setAttribute("aria-expanded", String(!lic.hidden)); });
      lic.before(b);
    };
    fold();
    mq.addEventListener("change", fold);
    const set = () => cols.forEach((c, i) => {
      const h = c.querySelector("h4"), ul = c.querySelector("ul");
      if (mq.matches === !!h.querySelector("button")) return;
      const t = h.textContent;
      h.textContent = "";
      ul.hidden = mq.matches;
      if (!mq.matches) { h.textContent = t; return; }
      const b = document.createElement("button");
      ul.id = ul.id || "ft-" + i;
      b.type = "button"; b.textContent = t;
      b.setAttribute("aria-expanded", "false"); b.setAttribute("aria-controls", ul.id);
      b.addEventListener("click", () => { ul.hidden = !ul.hidden; b.setAttribute("aria-expanded", String(!ul.hidden)); });
      h.append(b);
    });
    set();
    mq.addEventListener("change", set);
  }

  // ---------- «Үш әлем»: академиялар ортақ деректері ----------
  const ACADEMIES = [
    { id: "code", name: "Бағдарламалау академиясы", href: "programming.html", courses: ["x", "python", "sql", "ai", "web", "cpp", "java"], color: "#7cc4ff" },
    { id: "en", name: "English Academy", href: "en/index.html", courses: ["en"], color: "#fda4af" },
    { id: "math", name: "Математика академиясы", href: "math/index.html", courses: ["math"], color: "#fcd34d" },
  ];
  const motionOff = () => root.classList.contains("reduce-motion") || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const academyProgress = (ac, p) => {
    const metas = COURSE_META.filter((m) => ac.courses.includes(m.id));
    return { done: metas.reduce((a, m) => a + courseReadCount(p, m.id), 0), total: metas.reduce((a, m) => a + m.total, 0) };
  };

  // ---------- Portal Transition: академияға кіру - басқа әлемге ену ----------
  // Карточка (не батырма) экранға жайылып, сол академияның әлеміне айналады: код таңбалары, әріптер не
  // геометрия; сосын бет ауысады (жаңа бет «кадр ауысуымен» ашылады). Ctrl/Cmd/Shift-пен басу - әдеттегідей.
  // ---------- «АЛАШ 1917» өтулері: академияға кіру бір үздіксіз кадр (style.css: «Өтулер») ----------
  // Басылған карточка экранға жайылады (ортақ элемент), сосын академияның тарихи-символдық сахнасы:
  //   code: 1917 жылғы «Қазақ» газеті -> баспа әріптері кодқа айналады;  en: көне хат -> бет аударылады, жазу ағылшын сөздеріне айналады;
  //   math: шаңырақтың уықтары -> координаталық тор мен формулалар.
  // Соңғы кадр («пластина») жаңа бетте бірінші сурет салынғанға дейін дәл қайталанады (html.tx-in, main.js басы), сосын камера ары қарай
  // жылжып, бет ашылады. Артқа қайтқанда кадр кері ойналып, карточкаға жиналады. Кез келген басу/перне - бірден өту.
  const TX_WORDS = "оқу білім мектеп ғылым кітап тіл ұлт болашақ жол жастар ағарту мұғалім өнер еңбек халық газет хат сабақ ой дала елім әліппе есеп жазу оқулық үміт жаңа заман бірлік ұрпақ".split(" ");
  const TX_CODE = ["const", "let", "if", "return", "=>", "{ }", "[ ]", "===", "print()", "for", "while", "import", "class", "def", "true", "null", "fn()", "0x17", "&&", "//", "async", "await", "map()", "len()"];
  const TX_EN = { "оқу": "read", "білім": "knowledge", "мектеп": "school", "ғылым": "science", "кітап": "book", "тіл": "language", "ұлт": "nation", "болашақ": "future",
    "жол": "path", "жастар": "youth", "ағарту": "enlighten", "мұғалім": "teacher", "өнер": "art", "еңбек": "work", "халық": "people", "газет": "news", "хат": "letter",
    "сабақ": "lesson", "ой": "idea", "дала": "steppe", "елім": "home", "әліппе": "alphabet", "есеп": "problem", "жазу": "write", "оқулық": "textbook", "үміт": "hope",
    "жаңа": "new", "заман": "era", "бірлік": "unity", "ұрпақ": "generation" };
  const txPick = (arr, k) => arr[(k * 7 + 3) % arr.length];
  function txScene(kind, name) {
    const words = (n, k0) => Array.from({ length: n }, (_, k) => `<span class="tx-w">${txPick(TX_WORDS, k + k0)}</span>`).join(" ");
    const title = `<div class="tx-title">${name}</div>`;
    if (kind === "code") return `<div class="tx-cam"><div class="tx-news"><div class="tx-mast"><span class="tx-w">ҚАЗАҚ</span></div>` +
      `<div class="tx-dl"><span>№ 1917</span><span>Орынбор</span><span>ағарту</span></div><div class="tx-cols">` +
      [0, 1, 2].map((c) => `<p>${words(34, c * 34)}</p>`).join("") + `</div></div></div>${title}`;
    if (kind === "en") return `<div class="tx-cam"><div class="tx-book"><div class="tx-pg tx-l"><p class="tx-h"><span class="tx-w" data-en="Dear reader,">Құрметті оқушы,</span></p>` +
      `<p>${words(26, 5)}</p></div><div class="tx-pg tx-r"><p>${words(30, 11)}</p></div><div class="tx-pg tx-flip"><p>${words(28, 2)}</p></div></div></div>${title}`;
    const uyk = Array.from({ length: 16 }, (_, k) => {
      // әр уық өз бағытына ең жақын көлденең/тік сызыққа бұрылады (толық айналым жасамайды)
      const a = k * 22.5, hor = k % 2 === 0, idx = Math.floor(k / 2), off = -210 + idx * 60;
      const to = (hor ? [0, 180, 360] : [90, 270]).reduce((m, x) => (Math.abs(x - a) < Math.abs(m - a) ? x : m));
      return `<g class="tx-uyk" style="--a:${a}deg;--to:${to}deg;--tx:-280px;--ty:${off}px"><line x1="0" y1="0" x2="1" y2="0"/></g>`;
    }).join("");
    return `<div class="tx-cam"><svg class="tx-geo" viewBox="-300 -300 600 600" focusable="false"><g class="tx-uyks">${uyk}</g>` +
      `<circle class="tx-ring" r="150"/><path class="tx-kuld" d="M-130-52H130M-130 52H130M-52-130V130M52-130V130"/>` +
      `<g class="tx-axes"><path d="M-290 0H290M282-8L292 0 282 8M0 290V-290M-8-282L0-292 8-282"/></g>` +
      `<g class="tx-f"><text x="118" y="-128">x² + y² = r²</text><text x="-262" y="-170">∑ 1/n²</text><text x="-250" y="196">∫₀¹ f(x) dx</text><text x="168" y="170">π</text></g></svg></div>${title}`;
  }
  function txArriveMark(kind) {
    try { sessionStorage.setItem("ao17:tx", JSON.stringify({ k: kind, t: Date.now() })); sessionStorage.setItem("ao17:portal", JSON.stringify({ k: kind, from: location.pathname })); } catch (e) { /* жеке режим */ }
  }
  function playPassage(kind, a) {
    const ac = ACADEMIES.find((x) => x.id === kind);
    const r = a.getBoundingClientRect(), W = innerWidth, H = innerHeight;
    const tx = document.createElement("div");
    tx.className = "tx tx-" + kind;
    tx.setAttribute("aria-hidden", "true");
    tx.innerHTML = txScene(kind, ac ? ac.name : "") + `<div class="tx-plate plate-${kind}"></div>`;
    document.body.append(tx);
    let gone = false;
    const go = () => { if (gone) return; gone = true; txArriveMark(kind); location.href = a.href; };
    const cut = (e) => { if (e) e.preventDefault(); go(); };
    setTimeout(() => { tx.addEventListener("click", cut); window.addEventListener("keydown", cut, { once: true }); }, 60);
    // 1) күту (anticipation) мен ортақ элемент: карточка сәл басылады, оның шекарасы экранға жайылады
    a.animate([{ transform: "scale(1)" }, { transform: "scale(.97)" }, { transform: "scale(1)" }], { duration: 260, easing: "ease-out" });
    const ins = `inset(${Math.max(0, r.top)}px ${Math.max(0, W - r.right)}px ${Math.max(0, H - r.bottom)}px ${Math.max(0, r.left)}px round 18px)`;
    tx.animate([{ clipPath: ins }, { clipPath: "inset(0px 0px 0px 0px round 0px)" }], { duration: 560, easing: "cubic-bezier(.7, 0, .2, 1)", fill: "forwards" });
    tx.__clip = ins;
    // 2) сахна: класс уақыты CSS-те (tx-morph, tx-dolly); код пен хат үшін сөздер JS-пен ауысады
    const ws = [...tx.querySelectorAll(".tx-w")];
    setTimeout(() => {
      tx.classList.add("tx-morph");
      if (kind === "code") {
        const order = ws.map((w, k) => [w, (k * 37) % ws.length]).sort((p, q) => p[1] - q[1]).map((p) => p[0]);
        let k = 0;
        const step = () => { for (let n = 0; n < 8 && k < order.length; n++, k++) { const w = order[k]; w.textContent = k === 0 ? "<AO17/>" : txPick(TX_CODE, k); w.classList.add("is-code"); } if (k < order.length && !gone) requestAnimationFrame(step); };
        const m = tx.querySelector(".tx-mast .tx-w"); if (m) { m.textContent = "<AO17 />"; m.classList.add("is-code"); }
        requestAnimationFrame(step);
      } else if (kind === "en") {
        ws.forEach((w, k) => setTimeout(() => { w.textContent = w.dataset.en || TX_EN[w.textContent] || w.textContent; w.classList.add("is-en"); }, 120 + (k % 24) * 14));
      }
    }, 520);
    setTimeout(() => {
      tx.classList.add("tx-dolly");
      if (kind === "en") ws.forEach((w, k) => {
        const dx = ((k * 53) % 200 - 100) * 3, dy = ((k * 31) % 140 - 70) * 3;
        w.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${dx}px, ${dy}px) scale(3.2)`, opacity: 0 }], { duration: 340, delay: (k % 9) * 12, easing: "cubic-bezier(.5, 0, .9, .6)", fill: "forwards" });
      });
    }, 980);
    setTimeout(go, 1180);
  }
  // Артқа қайту: кадр кері ойналады - пластина сөнеді, сахна карточканың шекарасына қайта жиналады
  function reversePassage(tx, kind) {
    const card = document.querySelector(`a[data-portal="${kind}"]`);
    tx.classList.remove("tx-dolly", "tx-morph");
    tx.classList.add("tx-back");
    let ins = tx.__clip || "inset(40% 40% 40% 40% round 18px)";
    if (card) { const r = card.getBoundingClientRect(); ins = `inset(${Math.max(0, r.top)}px ${Math.max(0, innerWidth - r.right)}px ${Math.max(0, innerHeight - r.bottom)}px ${Math.max(0, r.left)}px round 18px)`; }
    const an = tx.animate([{ clipPath: "inset(0px 0px 0px 0px round 0px)", opacity: 1 }, { clipPath: ins, opacity: 0.9 }, { clipPath: ins, opacity: 0 }], { duration: 640, easing: "cubic-bezier(.4, 0, .2, 1)", fill: "forwards" });
    an.onfinish = () => tx.remove();
  }
  function initPortalLinks() {
    window.addEventListener("pageshow", (e) => {
      if (!e.persisted) return;
      document.querySelectorAll(".tx").forEach((tx) => { const k = (tx.className.match(/tx-(code|en|math)/) || [])[1]; if (motionOff() || !k) tx.remove(); else reversePassage(tx, k); });
    });
    if (motionOff()) return;
    document.addEventListener("click", (e) => {
      const a = e.target.closest("a[data-portal]");
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === "_blank") return;
      const kind = a.dataset.portal;
      if (!ACADEMIES.find((x) => x.id === kind) || document.querySelector(".tx")) return;
      e.preventDefault();
      playPassage(kind, a);
    });
  }
  // Келу (html.tx-in, басында қойылады): пластина бірінші кадрда тұрады, мұнда камера оны «өтіп», бет ашылады.
  // Артқа келу (html.tx-back): пластина карточкаға жиналады.
  function initArrival() {
    const m = root.className.match(/\btx-(in|back)-(code|en|math)\b/);
    if (!m) return;
    const clean = () => root.classList.remove("tx-in", "tx-back", "tx-in-" + m[2], "tx-back-" + m[2], "tx-go");
    if (m[1] === "in") {
      requestAnimationFrame(() => requestAnimationFrame(() => { root.classList.add("tx-go"); assembleArrival(m[2]); }));
      setTimeout(clean, 900);
      return;
    }
    const card = document.querySelector(`a[data-portal="${m[2]}"]`);
    if (!card || !document.body.animate) { clean(); return; }
    card.scrollIntoView({ block: "center" });
    const r = card.getBoundingClientRect();
    const ins = `inset(${Math.max(0, r.top)}px ${Math.max(0, innerWidth - r.right)}px ${Math.max(0, innerHeight - r.bottom)}px ${Math.max(0, r.left)}px round 18px)`;
    const an = document.body.animate([{ clipPath: "inset(0px 0px 0px 0px round 0px)", opacity: 1 }, { clipPath: ins, opacity: 0.9 }, { clipPath: ins, opacity: 0 }],
      { duration: 640, easing: "cubic-bezier(.4, 0, .2, 1)", fill: "forwards", pseudoElement: "::before" });
    an.onfinish = clean;
  }

  // ---------- Басты бет, код сахнасы: «Өзің жазып көр» - тірі HTML редакторы ----------
  // Сәнді анимацияланған код нағыз редакторға ауысады; нәтиже sandbox iframe-де (скрипт іске қосылмайды).
  const TRY_BASE = "<!doctype html><meta charset=utf-8><style>body{font:15px/1.5 system-ui,sans-serif;margin:12px;color:#0f172a}" +
    "nav{background:#14213d;color:#fff;padding:8px 12px;border-radius:8px;font-weight:700}h1{font-size:24px;margin:12px 0 4px}" +
    "p{margin:0 0 10px;color:#475569}button{background:#f2b705;color:#14213d;border:0;border-radius:8px;padding:8px 14px;font-weight:700}" +
    ".cards{display:flex;gap:8px;margin-top:12px}article{flex:1;border:1px solid #cbd5e1;border-radius:8px;padding:10px;background:#fff}</style>";
  function initTryCode() {
    const btn = document.querySelector(".axc-try");
    if (!btn) return;
    btn.addEventListener("click", () => {
      const studio = btn.closest(".axc-studio"), pre = studio.querySelector(".axc-code"), page = studio.querySelector(".axc-page");
      const ta = document.createElement("textarea");
      ta.className = "axc-input";
      ta.spellcheck = false;
      ta.maxLength = 4000;
      ta.setAttribute("aria-label", "HTML коды: өзгертсең, оң жақта нәтиже бірден жаңарады");
      ta.value = pre.textContent.replace(/\n+$/, "") + "\n<p>Атың: <b>...</b></p>";
      const frame = document.createElement("iframe");
      frame.className = "axc-frame";
      frame.title = "Нәтиже";
      frame.setAttribute("sandbox", "");
      const render = () => { frame.srcdoc = TRY_BASE + ta.value; };
      let t = 0;
      ta.addEventListener("input", () => { clearTimeout(t); t = setTimeout(render, 120); });
      pre.replaceWith(ta);
      page.replaceWith(frame);
      studio.classList.add("is-live");
      btn.remove();
      render();
      ta.focus();
      const end = ta.value.indexOf("...");
      if (end > 0) ta.setSelectionRange(end, end + 3);
      track("demo", "");
    });
  }

  // ---------- Golden Thread: басты беттің алтын жібі ----------
  // Сол жақтағы жіп бүкіл фильмді байланыстырады: дала → шаңырақ → қақпалар → үш академия → сенің жолың.
  // Скролл жіпті толтырады, жеткен сахнаның түйіні жанады; соңғы түйін - барлық академия бойынша прогресіңіз.
  function initGoldenThread() {
    const stops = [["#story", "Дала"], ["#scene-2", "Шаңырақ"], ["#academies", "Үш қақпа"], ["#scene-code", "Код"], ["#scene-en", "English"], ["#scene-math", "Математика"], ["#scene-journey", "Сенің жолың"]]
      .map(([sel, label]) => ({ el: document.querySelector(sel), sel, label })).filter((x) => x.el);
    if (stops.length < 5) return;
    const p = Progress.load();
    const done = ACADEMIES.reduce((a, ac) => a + academyProgress(ac, p).done, 0), total = ACADEMIES.reduce((a, ac) => a + academyProgress(ac, p).total, 0);
    const nav = document.createElement("nav");
    nav.className = "gt";
    nav.setAttribute("aria-label", "Басты беттің сахналары");
    nav.innerHTML = '<span class="gt-rail" aria-hidden="true"><i></i></span><ol>' + stops.map((s, i) =>
      `<li style="--k:${i / (stops.length - 1)}"><a href="${s.sel}"><span class="gt-dot" aria-hidden="true"></span><span class="gt-lab">${s.label}${i === stops.length - 1 ? ` <b>${done}/${total}</b>` : ""}</span></a></li>`).join("") + "</ol>";
    document.body.append(nav);
    const items = [...nav.querySelectorAll("li")];
    nav.querySelector("li:last-child").style.setProperty("--pr", total ? (done / total).toFixed(3) : 0);
    let raf = 0;
    const paint = () => {
      raf = 0;
      const first = stops[0].el.getBoundingClientRect().top + scrollY, last = stops[stops.length - 1].el.getBoundingClientRect().top + scrollY;
      const y = scrollY + innerHeight * 0.45;
      const f = Math.max(0, Math.min(1, (y - first) / Math.max(1, last - first)));
      nav.style.setProperty("--f", f.toFixed(4));
      let cur = 0;
      stops.forEach((s, i) => { if (s.el.getBoundingClientRect().top < innerHeight * 0.45) cur = i; });
      items.forEach((li, i) => { li.classList.toggle("is-past", i <= cur); li.toggleAttribute("aria-current", i === cur); });
    };
    const ask = () => { if (!raf) raf = requestAnimationFrame(paint); };
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    paint();
  }

  // ---------- Smart Compass: бұрыштағы шағын шаңырақ ----------
  // Қай академияда, қай курста, қай сабақта жүргеніңді көрсетеді; басқанда үш академияның прогресі мен
  // жылдам жолдар ашылады. Басты бетте жоқ (онда алтын жіп бар).
  // ---------- Негізгі навигация: бес бөлім (Басты бет, Академиялар, Зертхана, Менің оқуым, Профиль) ----------
  // Телефон мен планшетте (1023px-ге дейін) экранның төменгі жағында, компьютерде (1024px-тен) сол жақтағы ықшам панель.
  // Қай бетте тұрсаң да, сол беттің бөлімі фирмалық түспен белгіленеді (aria-current). Бөлімдер: navSection().
  const NAV = [
    ["home", "index.html", "Басты бет", "Басты"],
    ["acad", "academies.html", "Академиялар", "Академия"],
    ["lab", "lab.html", "Зертхана", "Зертхана"],
    ["learn", "academy/study.html", "Менің оқуым", "Оқуым"],
  ];
  // Профиль төменгі мәзірде емес: шапканың сол жақ жоғарғы бұрышында (initBottomNav), іздеу - оң жақта
  // Түбірге қатысты жол (мысалы, «academy/3d/ai/ai-1.html») -> бөлім. Белгісіз бет - бөлімсіз (ешқайсысы белгіленбейді).
  function navSection(rel) {
    rel = String(rel || "").replace(/^\/+/, "").replace(/(^|\/)index\.html$/, "$1");
    if (rel === "" || rel === "world.html" || rel === "platform.html") return "home";   // «AO17 әлемі» мен «Платформа туралы» басты беттен ашылады
    const any = (list) => list.some((x) => (x.endsWith("/") ? rel.startsWith(x) : rel === x));
    if (any(["lab.html", "playground.html", "viz.html", "games.html", "detective.html", "flask.html", "debug.html", "projects.html",
      "academy/3d/", "academy/labs/", "academy/lab.html", "academy/bota.html", "academy/oyu.html", "academy/xray.html", "academy/models.html",
      "academy/morph.html", "academy/journey.html", "academy/problems.html", "academy/bank/", "academy/examlab/"])) return "lab";
    if (any(["academy/study.html", "student.html", "practice.html", "flashcards.html", "map.html", "exam.html", "cheatsheet.html", "glossary.html",
      "academy/cards.html", "academy/plan.html", "academy/map.html", "academy/passport.html", "academy/exam.html", "academy/methods.html", "academy/learn.html"])) return "learn";
    if (any(["profile.html", "yurt.html", "certificate.html", "login.html", "team.html", "team/", "alash.html", "about.html", "teacher.html", "admin.html", "control.html",
      "academy/certificate.html", "copyright.html", "privacy.html", "terms.html"])) return "me";
    if (any(["academies.html", "academy/", "courses.html", "lectures.html", "programming.html", "programs.html", "en/", "math/", "lectures/", "python/", "sql/", "ai/", "web/", "cpp/", "java/", "qazaqcode/"])) return "acad";
    return "";
  }
  // ---------- Академия сабағының жолағы: артқа, орны мен прогресі, келесі (шапканың астында үнемі көрінеді) ----------
  // Сабақ беттерінің өз сілтемелерінен құрылады (.ac-crumb, .ac-pager / .ce-pager / .mk-next); жаңа бет ойдан қосылмайды.
  // Прогресс тек каталогтағы академияларда (ao-catalog.js, ao-acad.js): N / M сабақ және осы құрылғыда аяқталғаны.
  function initLessonBar() {
    const main = document.getElementById("main");
    const crumb = document.querySelector(".ac-crumb");
    if (!main || !crumb || !/\/academy\//.test(location.pathname)) return;
    const pager = document.querySelector(".ac-pager, .ce-pager") || (document.querySelector(".mk-next, .mk-prev") || {}).parentElement;
    if (!pager) return;
    const links = [...pager.querySelectorAll("a[href]")];
    const next = pager.querySelector(".mk-next, .ce-next") || links.find((a) => /→\s*$/.test(a.textContent));
    const prev = pager.querySelector(".mk-prev, .ce-prev") || links.find((a) => /^\s*←/.test(a.textContent));
    if (!next && !prev) return;
    // артқа: пейджердің ортасындағы мазмұн/карта сілтемесі, болмаса жол картасының соңғы сілтемесі (академия не модуль)
    const mid = links.find((a) => a !== next && a !== prev && !a.matches(".mk-next, .mk-prev, .ce-next, .ce-prev"));
    const crumbs = [...crumb.querySelectorAll("a[href]")];
    const back = mid || crumbs[crumbs.length - 1];
    if (!back) return;
    const tail = (crumb.lastChild && crumb.lastChild.nodeType === 3 ? crumb.lastChild.textContent : "").replace(/^[\s/]+|\s+$/g, "");
    const bar = document.createElement("nav");
    bar.className = "lbar";
    bar.setAttribute("aria-label", "Сабақ навигациясы");
    bar.lang = "kk";
    const name = (back.textContent || "").replace(/[←→]/g, "").trim();
    bar.innerHTML = `<a class="lb-back" href="${escapeHtml(back.href)}" aria-label="Артқа: ${escapeHtml(name)}"><span aria-hidden="true">←</span><span class="lb-name">${escapeHtml(name)}</span></a>
      <span class="lb-pos">${tail && tail.length <= 24 ? escapeHtml(tail) : ""}</span>
      ${next ? `<a class="lb-next" href="${escapeHtml(next.href)}">Келесі <span aria-hidden="true">→</span></a>` : `<span class="lb-end">Соңғы сабақ</span>`}`;
    main.insertBefore(bar, main.firstChild);
    const fit = () => { const tb = document.querySelector(".topbar"); bar.style.top = (tb ? Math.round(tb.getBoundingClientRect().height) : 0) + "px"; };
    fit();
    window.addEventListener("resize", fit, { passive: true });
    // прогресс: каталогтағы академия болса
    const m = location.pathname.match(/\/academy\/(?:3d\/([^/]+)|([^/]+))\/([^/]+)\.html$/);
    if (!m) return;
    const [, lab, aid, lid] = m;
    (window.AOAcad ? Promise.resolve() : loadScript("assets/js/ao-catalog.js").then(() => loadScript("assets/js/ao-acad.js"))).then(() => {
      const X = window.AOAcad;
      if (!X) return;
      const a = X.academies().find((x) => (lab ? x.type === "lab" && (x.lessons || []).some((L) => L.lab === lab && L.id === lid) : x.id === aid));
      const i = a ? (a.lessons || []).findIndex((L) => L.id === lid && (!lab || L.lab === lab)) : -1;
      if (i < 0) return;
      const paint = () => {
        const st = X.academyStats(a, X.fromLocal(window.localStorage));
        const pct = st.total ? Math.round((100 * st.done) / st.total) : 0;
        bar.querySelector(".lb-pos").innerHTML = `<b>${i + 1} / ${st.total}</b><span class="lb-done">${st.done} аяқталды</span><span class="lb-bar" role="progressbar" aria-label="Академиядағы прогресс" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></span>`;
      };
      paint();
      document.addEventListener("ao17:lesson", paint);   // тест тапсырылғанда бірден жаңарады (assets/js/career.js)
    }).catch(() => { /* каталог жүктелмеді - жолақ прогрессіз қалады */ });
  }

  function initBottomNav() {
    const bar = document.querySelector(".topbar");
    if (!bar || document.querySelector(".bnav") || document.body.dataset.bnav === "off") return;
    const ico = {
      home: '<path d="M4 11 12 4l8 7"/><path d="M6 10v10h12V10"/><path d="M10 20v-5h4v5"/>',
      acad: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
      lab: '<path d="M9 3h6"/><path d="M10 3v6L5 18a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3"/><path d="M7.5 14h9"/>',
      learn: '<path d="M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2z"/><path d="M4 20a2 2 0 0 0 2 2h13v-4"/><path d="M9 8h6"/>',
    };
    const rel = location.href.startsWith(ROOT_URL) ? decodeURIComponent(location.pathname.slice(new URL(ROOT_URL).pathname.length)) : "";
    const cur = navSection(rel);
    const here = location.pathname.replace(/\/index\.html$/, "/");
    const nav = document.createElement("nav");
    nav.className = "bnav";
    nav.setAttribute("aria-label", "Негізгі бөлімдер");
    nav.innerHTML = NAV.map(([k, href, full, short]) => {
      const url = new URL(href, ROOT_URL);
      const exact = url.pathname.replace(/\/index\.html$/, "/") === here;
      const on = k === cur;
      return `<a href="${url.href}" data-sec="${k}"${on ? ` class="on" aria-current="${exact ? "page" : "true"}"` : ""}>` +
        `<svg viewBox="0 0 24 24" aria-hidden="true">${ico[k]}</svg><span class="bn-full">${full}</span><span class="bn-short">${short}</span></a>`;
    }).join("");
    document.body.appendChild(nav);
    document.body.classList.add("has-bnav");
    // Профиль - шапканың сол жақ жоғарғы бұрышында (брендтен бұрын); жеке кабинет беттерінде белгіленеді
    const me = bar.querySelector(".nav a.profile-open"), inner = bar.querySelector(".topbar-inner");
    if (me && inner) {
      inner.insertBefore(me, inner.firstChild);
      me.classList.add("is-lead");
      if (cur === "me") {
        me.classList.add("active");
        me.setAttribute("aria-current", new URL(me.href).pathname === location.pathname ? "page" : "true");
      }
    }
  }

  // Компас: қай академияда тұрғаның және басталған академияларың (каталогтан). Сабақ пен лекция бетінде және 1024px-тен тар
  // экранда жоқ: онда мәтінді жабатын еді, ал орныңды сабақ жолағы мен төменгі мәзір көрсетеді.
  function initCompass() {
    if (PAGE || document.querySelector(".st-scene, main.hh, main.acat") || !document.querySelector(".topbar")) return;   // басты бет пен каталогтың өзі - карта
    if (/\/academy\//.test(location.pathname) && document.querySelector(".ac-crumb") && document.querySelector(".ac-pager, .ce-pager, .mk-next, .mk-prev")) return;
    const wide = matchMedia("(min-width: 1024px)");
    const rel = location.href.startsWith(ROOT_URL) ? location.href.slice(ROOT_URL.length).split(/[?#]/)[0] : "";
    const h1 = document.querySelector("h1");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "compass";
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-controls", "compass-panel");
    btn.setAttribute("aria-label", "Компас: қайда тұрмын, қайда барамын");
    btn.innerHTML = '<svg viewBox="-24 -24 48 48" aria-hidden="true"><circle r="17" class="c-ring"/><path class="c-kuld" d="M-15-5H15M-15 5H15M-5-15V15M5-15V15"/><path class="c-mid" d="M0-5 5 0 0 5-5 0Z"/><path class="c-uyk" d="M0-21v-2M0 21v2M-21 0h-2M21 0h2M14.8-14.8l1.4-1.4M-14.8 14.8l-1.4 1.4M14.8 14.8l1.4 1.4M-14.8-14.8l-1.4-1.4"/></svg>';
    const panel = document.createElement("div");
    panel.className = "compass-panel";
    panel.id = "compass-panel";
    panel.hidden = true;
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "Компас");
    const fill = () => withProgress().catch(() => null).then((cat) => {
      const here = cat && catalogHere(cat, rel), dg = localDigest();
      const crumbs = [here && here.kk, h1 && h1.textContent.replace(/\s+/g, " ").trim()].filter((x, i) => x && !(i && here && x.startsWith(here.kk)));
      const rows = cat ? cat.site.map((s) => ({ s, st: academyState(s.id, dg) })).filter((x) => (x.st && x.st.done + x.st.started > 0) || (x.s === here && x.s.h.replace(/index\.html$/, "") !== rel.replace(/index\.html$/, "")))   // басталмаған академияның өз бетінде өзіне сілтеме берілмейді
          
        .sort((x, y) => (y.s === here) - (x.s === here)).slice(0, 5) : [];
      const item = ({ s, st }) => `<li style="--a:${s.a};--p:${st && st.total ? Math.round(100 * st.done / st.total) : 0}%"${s === here ? ' class="is-here"' : ""}><a href="${ROOT_URL + s.h}"><span>${escapeHtml(s.kk)}</span>${st && st.total ? `<em>${st.done}/${st.total}</em><i aria-hidden="true"></i>` : ""}</a></li>`;
      panel.innerHTML =
        `<p class="cp-here"><span>Сен қазір</span>${crumbs.length ? crumbs.map((c) => `<b>${escapeHtml(c)}</b>`).join('<i aria-hidden="true">›</i>') : "<b>Жалпы бет</b>"}</p>` +
        (rows.length ? `<ul class="cp-acs">${rows.map(item).join("")}</ul>` : "") +
        `<p class="cp-go">${cat && rows.length < 2 ? cat.dirs.map(([k, n]) => `<a href="${ROOT_URL}academies.html?g=${k}">${n}</a>`).join("") : `<a href="${ROOT_URL}academies.html">Барлық академия</a>`}<a href="${ROOT_URL}academy/study.html">Менің оқуым</a></p>`;
    });
    const close = () => { panel.hidden = true; btn.setAttribute("aria-expanded", "false"); };
    btn.addEventListener("click", () => {
      if (!panel.hidden) { close(); return; }
      btn.setAttribute("aria-expanded", "true");
      fill().then(() => {
        if (btn.getAttribute("aria-expanded") !== "true") return;
        panel.hidden = false;
        const f = panel.querySelector("a");
        if (f) f.focus();
      });
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) { close(); btn.focus(); } });
    document.addEventListener("click", (e) => { if (!panel.hidden && !panel.contains(e.target) && !btn.contains(e.target)) close(); });
    const place = () => { if (wide.matches) document.body.append(btn, panel); else { close(); btn.remove(); panel.remove(); } };
    wide.addEventListener("change", place);
    place();
  }

  // ---------- Knowledge Constellation: бағдарламалау курстарының жұлдыздар жүйесі ----------
  // Курс - жұлдыз, байланыс - бірінен кейін екіншісін оқу қисынды. Жұлдызға апарсаң (не мақсат таңдасаң),
  // байланысты курстар мен жолдар жанады; басқанда сол курстың маршрутына түседі.
  const CON_POS = { x: [50, 46], python: [28, 30], sql: [12, 64], ai: [36, 80], web: [70, 22], cpp: [76, 70], java: [92, 44] };
  const CON_EDGES = [["x", "python"], ["x", "web"], ["x", "sql"], ["x", "cpp"], ["python", "sql"], ["python", "ai"], ["python", "web"], ["sql", "ai"], ["cpp", "java"], ["web", "java"], ["sql", "web"]];
  function initConstellation() {
    const tracks = [...document.querySelectorAll(".pa-track[data-course]")];
    const anchor = document.getElementById("tracks");
    if (tracks.length < 3 || !anchor) return;
    const info = Object.fromEntries(tracks.map((t) => { const m = COURSE_META.find((x) => x.id === t.dataset.course); return [t.dataset.course, { el: t, name: m ? m.name : t.dataset.course, full: (t.querySelector("h3") || t).textContent.trim(), c: t.style.getPropertyValue("--c") }]; }));
    const sky = document.createElement("div");
    sky.className = "kc";
    const lines = CON_EDGES.filter(([a, b]) => info[a] && info[b]).map(([a, b]) => `<line x1="${CON_POS[a][0]}" y1="${CON_POS[a][1]}" x2="${CON_POS[b][0]}" y2="${CON_POS[b][1]}" data-a="${a}" data-b="${b}"/>`).join("");
    sky.innerHTML = `<p class="kc-hint">Курсқа апарыңыз: онымен байланысты курстар жанады. Басса - маршрутына өтесіз.</p><div class="kc-sky"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">${lines}</svg><ul>` +
      Object.keys(CON_POS).filter((k) => info[k]).map((k) => `<li style="left:${CON_POS[k][0]}%;top:${CON_POS[k][1]}%;--c:${info[k].c}"><a href="#t-${k}" data-k="${k}" aria-label="${info[k].full.replace(/"/g, "&quot;")}: маршрутқа өту"><span class="kc-star" aria-hidden="true"></span><span class="kc-name" aria-hidden="true">${info[k].name.replace(/</g, "&lt;")}</span></a></li>`).join("") + "</ul></div>";
    anchor.after(sky);
    const stars = [...sky.querySelectorAll("a[data-k]")], edges = [...sky.querySelectorAll("line")];
    const light = (keys) => {
      const set = new Set(keys);
      const near = new Set(keys);
      if (keys.length === 1) edges.forEach((l) => { if (set.has(l.dataset.a)) near.add(l.dataset.b); if (set.has(l.dataset.b)) near.add(l.dataset.a); });
      sky.classList.toggle("kc-focus", keys.length > 0);
      stars.forEach((s) => { s.classList.toggle("is-hot", set.has(s.dataset.k)); s.classList.toggle("is-near", near.has(s.dataset.k) && !set.has(s.dataset.k)); });
      edges.forEach((l) => l.classList.toggle("is-hot", near.has(l.dataset.a) && near.has(l.dataset.b) && (set.has(l.dataset.a) || set.has(l.dataset.b) || keys.length > 1)));
    };
    const picked = () => tracks.filter((t) => t.classList.contains("pa-pick")).map((t) => t.dataset.course);
    stars.forEach((s) => {
      s.addEventListener("mouseenter", () => light([s.dataset.k]));
      s.addEventListener("focus", () => light([s.dataset.k]));
      s.addEventListener("mouseleave", () => light(picked()));
      s.addEventListener("blur", () => light(picked()));
    });
    // мақсат таңдалса (бағдарламалау академиясының «Мақсатыңды таңда»), сол маршрут шоқжұлдызда жанады
    new MutationObserver(() => light(picked())).observe(document.querySelector(".pa-tracks") || anchor.parentElement, { attributes: true, subtree: true, attributeFilter: ["class"] });
    light(picked());
  }

  // ---------- 07 «Сенің саяхатың»: үш академияның жолы оқушының нақты прогресімен толады ----------
  function initJourney() {
    const sec = document.getElementById("scene-journey");
    if (!sec) return;
    const p = Progress.load();
    let best = null, any = 0;
    ACADEMIES.forEach((ac) => {
      const pr = academyProgress(ac, p), f = pr.total ? pr.done / pr.total : 0;
      any += pr.done;
      const li = sec.querySelector(`.jr-legend li[data-ac="${ac.id}"]`);
      if (li) { li.querySelector("b").textContent = `${pr.done}/${pr.total}`; li.style.setProperty("--w", (100 * f).toFixed(1) + "%"); }
      // жол бос болса да кішкене бастама көрінсін: саяхат басталатын нүкте
      const road = sec.querySelector(".jr-" + ac.id);
      if (road) road.style.setProperty("--p", Math.max(0.03, f).toFixed(3));
      if (pr.done && f < 1 && (!best || f > best.f)) best = { ac, f };
    });
    const go = sec.querySelector(".jr-go");
    if (go && any) {
      const ac = best ? best.ac : ACADEMIES[0];
      go.href = ac.href;
      go.textContent = "Жалғастыру: " + ac.name;
    }
  }

  // ---------- Басты бет: шаңырақ арқылы өту ----------
  // Скролл сахнаны тек іске қосады (initStory: .is-on): шаңырақ өзі үлкейіп, «камера» ішінен өтеді (CSS: .pt),
  // артынан әр қақпа экранға жеткенде ашылады. Скроллдың орнына байланбайды - анимация өзі соңына дейін ойналады.
  function initPortal() {
    const pt = document.querySelector(".pt");
    if (!pt || !root.classList.contains("st-js")) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting || !pt.classList.contains("is-on")) return;
      setTimeout(() => e.target.classList.add("is-open"), pt.dataset.opened ? 300 : 2100);
      pt.dataset.opened = "1";
      io.unobserve(e.target);
    }), { threshold: 0.4 });
    // сахна әлі басталмаса - басталғанда қайта тексереміз
    new MutationObserver(() => { if (pt.classList.contains("is-on")) pt.querySelectorAll(".ac-card:not(.is-open)").forEach((c) => { io.unobserve(c); io.observe(c); }); })
      .observe(pt, { attributes: true, attributeFilter: ["class"] });
    pt.querySelectorAll(".ac-card").forEach((c) => io.observe(c));
  }

  // ---------- Басты бет: «Білім көші» оқиғасы ----------
  // 1-сахна бірден ойналады; келесі сахналар экранға кіргенде бір рет іске қосылады (.is-on), ал фондық қозғалыс
  // (бұлт, шөп, бүркіт) тек сахна экранда тұрғанда жүреді (.is-vis). Скролл анимацияны басқармайды, тек бастайды.
  // «АЛАШ 1917» кіріспесі (style.css: .ax17): CSS бірінші кадрдан ойнайды (JS-ті күтпейді), мұнда тек өткізу мен тазалау.
  // Кез келген әрекет (басу, перне, скролл, түрту) не «Өткізу» - жарық бірден ашылады. Сессияда бір рет.
  function initAlash() {
    const ax = document.querySelector(".ax17");
    if (!ax) return;
    if (!root.classList.contains("st-js") || root.classList.contains("st-seen")) { ax.remove(); return; }
    try { sessionStorage.setItem("ao17:intro", "1"); } catch (e) { /* жеке режим */ }
    const s1 = document.querySelector(".st-s1");
    const done = () => { ax.remove(); ["keydown", "wheel", "touchstart"].forEach((ev) => window.removeEventListener(ev, cut)); };
    const cut = () => {
      if (ax.classList.contains("ax-cut")) return;
      ax.classList.add("ax-cut");
      if (s1) s1.classList.add("st-skip");
      setTimeout(done, 500);
    };
    ax.querySelector(".ax-skip").addEventListener("click", cut);
    ["keydown", "wheel", "touchstart"].forEach((ev) => window.addEventListener(ev, cut, { once: true, passive: true }));
    ax.addEventListener("click", cut);
    setTimeout(done, 5200);
  }

  function initStory() {
    const scenes = document.querySelectorAll(".st-scene");
    if (!scenes.length) return;
    if (!("IntersectionObserver" in window)) { scenes.forEach((s) => s.classList.add("is-on", "is-vis")); return; }
    scenes[0].classList.add("is-on");
    // Логотип кадры: кез келген әрекет (скролл, басу, перне) оны өткізіп, мәтінді бірден көрсетеді
    const skipIntro = () => scenes[0].classList.add("st-skip");
    ["wheel", "touchstart", "keydown", "pointerdown"].forEach((ev) => window.addEventListener(ev, skipIntro, { once: true, passive: true }));
    const skipBtn = scenes[0].querySelector(".st-skipbtn");
    if (skipBtn) skipBtn.addEventListener("click", () => { skipIntro(); const h = scenes[0].querySelector("h1"); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } });
    const vis = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("is-vis", e.isIntersecting)));
    const on = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("is-on"); on.unobserve(e.target); }
    }), { rootMargin: "0px 0px -22% 0px" });
    scenes.forEach((s) => { vis.observe(s); on.observe(s); });
    // 1-сахнаның тереңдігі: скролл мен тінтуір қабаттарды әртүрлі жылдамдықпен жылжытады
    const s1 = scenes[0];
    if (!root.classList.contains("st-js")) return;
    let raf = 0, px = 0;
    const paint = () => {
      raf = 0;
      const r = s1.getBoundingClientRect();
      s1.style.setProperty("--sy", Math.min(1, Math.max(0, -r.top / r.height)).toFixed(3));
      s1.style.setProperty("--px", px.toFixed(3));
    };
    const ask = () => { if (!raf && s1.classList.contains("is-vis")) raf = requestAnimationFrame(paint); };
    window.addEventListener("scroll", ask, { passive: true });
    if (window.matchMedia && matchMedia("(pointer: fine)").matches) {
      s1.addEventListener("pointermove", (e) => { px = (e.clientX / window.innerWidth - 0.5) * 2; ask(); });
    }
  }

  // ---------- Бағдарламалау академиясы (programming.html): маршруттардағы прогресс және мақсат бойынша жол ----------
  function initAcademyCode() {
    const tracks = document.querySelectorAll(".pa-track");
    if (!tracks.length) return;
    const p = Progress.load();
    tracks.forEach((t) => {
      const items = [...t.querySelectorAll(".pa-line li")];
      let read = 0, next = null;
      items.forEach((li) => {
        const done = !!p.read[li.dataset.id];
        li.classList.toggle("done", done);
        if (done) read++;
        else if (!next) next = li;
      });
      if (next) { next.classList.add("cur"); next.querySelector("a").setAttribute("aria-current", "step"); }
      const total = items.length, pct = total ? Math.round((read / total) * 100) : 0;
      t.querySelector(".pa-bar i").style.width = pct + "%";
      t.querySelector(".pa-stat").textContent = read ? `${read}/${total} оқылды` : `${total} лекция`;
      const go = t.querySelector(".pa-next");
      if (!read) return;
      if (next) {
        go.href = next.querySelector("a").getAttribute("href");
        go.textContent = "Жалғастыру: " + next.querySelector(".pa-t").textContent;
      } else {
        go.href = t.querySelector(".pa-home").getAttribute("href");
        go.textContent = "Аяқталды ✓";
      }
    });
    const data = JSON.parse(document.getElementById("pa-goals-data")?.textContent || "{}");
    const plan = document.querySelector(".pa-plan");
    const buttons = document.querySelectorAll(".pa-goal");
    const pick = (goal, save) => {
      const g = data[goal];
      if (!g || !plan) return;
      buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.goal === goal)));
      tracks.forEach((t) => t.classList.toggle("pa-pick", g.path.includes(t.dataset.course)));
      const steps = g.path.map((id) => {
        const t = document.getElementById("t-" + id), c = COURSE_META.find((m) => m.id === id);
        return `<li style="--c:${c ? c.color : "#087a96"}"><a href="#t-${id}">${escapeHtml(t ? t.querySelector("h3").textContent : id)}</a></li>`;
      }).join("");
      plan.innerHTML = `<ol class="pa-steps">${steps}</ol><p>${escapeHtml(g.note)}</p>`;
      if (save) { try { localStorage.setItem("cs50kz:acad:goal", goal); } catch (e) {} }
    };
    buttons.forEach((b) => b.addEventListener("click", () => pick(b.dataset.goal, true)));
    try { const saved = localStorage.getItem("cs50kz:acad:goal"); if (saved) pick(saved, false); } catch (e) {}
  }

  // ---------- «Менің курстарым»: барлық курс бойынша прогресс және жалғастыру ----------
  // Әр курстың прогресі мен «жалғастыру» сілтемесі (myCourses пен «Келесі қадам» - assets/js/ao-next.js ортақ қолданады)
  function courseRows() {
    const p = Progress.load();
    return COURSE_META.map((c) => {
      const read = courseReadCount(p, c.id);
      const ids = c.id === "x" ? ORDER : Array.from({ length: c.total }, (_, i) => c.id + ":week-" + i);
      const nextId = ids.find((id) => !p.read[id]);
      const lastRaw = c.id === "x" ? p.last : readJson("cs50kz:last:" + c.id, null);
      const lastId = lastRaw && lastRaw.id && !p.read[lastRaw.id] && ids.includes(lastRaw.id) ? lastRaw.id : null;
      const goId = lastId || nextId;
      const href = goId ? (c.id === "x" ? `lectures/${goId}.html` : `${c.id}/lectures/${goId.split(":")[1]}.html`) : null;
      const label = goId ? (goId.split(":").pop() === "ai" ? "AI" : unitLabel(c.id, +goId.split(":").pop().replace("week-", ""))) : "";
      const ex = readJson(c.id === "x" ? "cs50kz:exam" : "cs50kz:exam:" + c.id, {}).best;
      return { c, read, pct: Math.round((read / c.total) * 100), href, label, started: read > 0 || !!lastRaw, done: read === c.total, ex: typeof ex === "number" ? ex : null };
    });
  }
  function myCourses(box, opts = {}) {
    if (!box) return;
    const rows = courseRows();
    const active = rows.filter((r) => r.started);
    if (!active.length && !opts.always) { box.hidden = true; return; }
    box.hidden = false;
    const show = active.length ? active : rows.slice(0, 2);
    box.innerHTML = `<div class="mc-head"><h2>${opts.title || "Менің курстарым"}</h2><a href="${ROOT_URL}courses.html">Барлық курстар →</a></div>
      <div class="mc-grid">${show.map((r) => `
        <article class="mc-card${r.done ? " done" : ""}" style="--c:${r.c.color}">
          <div class="mc-ring" style="--pct:${r.pct}"><b>${r.pct}%</b></div>
          <div class="mc-body">
            <h3>${r.c.name}</h3>
            <p>${escapeHtml(r.c.title)} · ${r.read}/${r.c.total} ${r.c.unit || "лекция"}</p>
            ${r.done && r.c.nocert ? `<a class="mc-btn" href="${ROOT_URL + r.c.href}">Курс аяқталды \u2713: қайталау</a>` : r.done ? `<a class="mc-btn" href="${ROOT_URL}certificate.html${r.c.id === "x" ? "" : "?course=" + r.c.id}">Сертификатты алу 🎓</a>`
              : r.href ? `<a class="mc-btn" href="${ROOT_URL + r.href}">${r.read ? "Жалғастыру" : "Бастау"}: ${r.label} →</a>` : ""}
            ${r.c.nocert ? "" : r.ex != null || r.done ? `<a class="mc-exam" href="${ROOT_URL}exam.html${r.c.id === "x" ? "" : "?course=" + r.c.id}">${r.ex != null ? `📝 Емтихан: ${r.ex}%${r.ex >= 70 ? " ✓" : ""}` : "📝 Қорытынды емтихан"}</a>` : ""}
          </div>
        </article>`).join("")}</div>`;
  }

  // ---------- Курс витринасы: әр курстағы өз прогресі ----------
  function initCourseCards() {
    const p = Progress.load();
    const readOf = (c) => Object.keys(p.read).filter((k) => p.read[k] && (c === "x" ? ORDER.includes(k) : k.startsWith(c + ":"))).length;
    // үш академия карточкасы: академиядағы барлық курс бойынша оқылғаны
    document.querySelectorAll(".ac-card[data-courses]").forEach((card) => {
      const ids = card.dataset.courses.split(",");
      const read = ids.reduce((n, id) => n + readOf(id), 0);
      const total = COURSE_META.filter((c) => ids.includes(c.id)).reduce((n, c) => n + c.total, 0);
      const box = card.querySelector(".ac-prog");
      if (!read || !total || !box) return;
      box.hidden = false;
      box.querySelector("i").style.setProperty("--p", Math.min(100, Math.round((read / total) * 100)) + "%");
      box.querySelector("em").textContent = `${read}/${total} оқылды`;
    });
    // басты беттегі «шаңырақ» тақтайшалары: оқылған үлес жолақпен және мәтінмен
    document.querySelectorAll(".kh-tile[data-total]").forEach((t) => {
      const read = readOf(t.dataset.course), total = +t.dataset.total || 0;
      if (!read || !total) return;
      const pct = Math.min(100, Math.round((read / total) * 100));
      t.classList.add("kh-on");
      t.style.setProperty("--p", pct + "%");
      const meta = t.querySelector(".kh-meta");
      if (meta) meta.textContent = pct === 100 ? `${total}/${total} - аяқталды ✓` : `${read}/${total} оқылды`;
    });
    const cards = document.querySelectorAll(".cx-card[data-total]");
    if (!cards.length) return;
    cards.forEach((card) => {
      const c = card.dataset.course, total = +card.dataset.total || 0;
      const read = readOf(c);
      if (!read || !total) return;
      const pct = Math.min(100, Math.round((read / total) * 100));
      const bar = card.querySelector(".cx-bar"), go = card.querySelector(".cx-go");
      if (bar) { bar.hidden = false; bar.style.setProperty("--p", pct + "%"); bar.title = `${read}/${total} лекция оқылды`; }
      if (go) go.innerHTML = `${pct === 100 ? "Аяқталды ✓" : "Жалғастыру"} <span aria-hidden="true">→</span>`;
      const meta = card.querySelector(".cx-foot > span:first-child");
      if (meta) meta.textContent = `${read}/${total} лекция оқылды`;
    });
  }

  // ---------- «Бір негізгі маршрут»: CS50x/курс → лекция → тапсырма → нәтиже → келесі лекция ----------
  // Статикалық нұсқа build.py-да (route_block); мұнда оқушының прогресі бойынша ағымдағы қадам белгіленеді.
  // Ағымдағы лекция - курстағы бірінші оқылмаған лекция. Қадамдар: 1 курс, 2 лекция ашылды, 3 тапсырма, 4 тест, 5 келесі лекция.
  function routeState(c, list, p) {
    const key = (l) => (c === "x" ? l.id : c + ":" + l.id);
    const readN = list.filter((l) => p.read[key(l)]).length;
    const lastRaw = c === "x" ? p.last : readJson("cs50kz:last:" + c, null);
    const lastId = lastRaw && lastRaw.id;
    const L = list.find((l) => !p.read[key(l)]) || null;
    const next = L ? list[list.indexOf(L) + 1] || null : null;
    const state = { readN, L, next, started: false, done: [false, false, false, false, false], current: 1 };
    if (!L) { state.done = [true, true, true, true, true]; state.current = 0; state.started = true; return state; }
    const tasks = Progress.tasksDone(key(L)), quiz = p.quiz[key(L)];
    const act = lastId === key(L) || tasks > 0 || !!quiz;
    state.started = readN > 0 || act || (!!lastId && (c === "x" ? ORDER.includes(lastId) : lastId.startsWith(c + ":")));
    const d1 = state.started, d2 = d1 && act;
    const d3 = d2 && (tasks > 0 || !L.tasks), d4 = d3 && (!!quiz || !L.quiz);
    state.done = [d1, d2, d3, d4, false];
    state.current = [d1, d2, d3, d4].indexOf(false) + 1 || 5;
    return state;
  }

  function renderRoute(box, c, list) {
    const p = Progress.load();
    const st = routeState(c, list, p), { L, next } = st;
    const steps = [...box.querySelectorAll(".route-step")];
    const certHref = c === "en" || c === "math" ? ROOT_URL + c + "/index.html" : ROOT_URL + "certificate.html" + (c === "x" ? "" : "?course=" + c);
    const setStep = (i, href, title, small) => {
      const li = steps[i - 1];
      if (!li) return;
      const a = li.querySelector("a");
      if (href) a.setAttribute("href", href);
      if (title != null) a.querySelector("b").textContent = title;
      if (small != null) a.querySelector("small").textContent = small;
    };
    const url = (l, hash) => ROOT_URL + l.url + (hash ? "#" + hash : "");
    if (L) {
      setStep(2, url(L), L.num + " лекциясы", L.title);
      setStep(3, url(L, L.task || ""), null, L.tasks ? "Өзің орында" : "Бұл лекцияда тапсырма жоқ");
      setStep(4, url(L, L.quiz ? "quiz" : ""), null, null);
      setStep(5, next ? url(next) : certHref, next ? (c === "en" || c === "math" ? "Келесі сабақ" : "Келесі лекция") : (c === "en" || c === "math" ? "Курс беті" : "Сертификат"), next ? next.num + ": " + next.title : "Курс аяқталады");
    }
    steps.forEach((li, i) => {
      const done = st.done[i], cur = st.current === i + 1;
      li.classList.toggle("is-done", done);
      li.classList.toggle("is-current", cur);
      if (cur) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
      const old = li.querySelector(".route-sr");
      if (old) old.remove();
      const mark = document.createElement("span");
      mark.className = "route-sr";
      mark.textContent = done ? " (орындалды)" : cur ? " (қазір осы қадам)" : "";
      li.querySelector(".route-txt b").after(mark);
      const dot = li.querySelector(".route-dot");
      dot.textContent = done ? "✓" : String(i + 1);
    });
    const go = box.querySelector(".route-go"), note = box.querySelector(".route-note");
    box.dataset.state = !L ? "complete" : st.started ? "progress" : "fresh";
    box.dataset.current = String(st.current);
    if (!L) {
      go.setAttribute("href", certHref);
      go.innerHTML = c === "en" || c === "math" ? 'Курс бетіне оралу <span aria-hidden="true">→</span>' : 'Сертификатты алу <span aria-hidden="true">→</span>';
      note.textContent = c === "math" ? "Курс толық оқылды. Жаттықтырғышта қайталап, формулалар анықтамалығын пайдаланыңыз." : c === "en" ? "Курс толық оқылды. Сөздік карточкаларымен қайталап, жобаңызды аяқтаңыз." : "Курс толық оқылды. Қорытынды емтиханнан өтіп, сертификат алыңыз.";
      return;
    }
    const target = [url(L), url(L), url(L, L.task || ""), url(L, L.quiz ? "quiz" : ""), next ? url(next) : certHref][st.current - 1];
    go.setAttribute("href", target);
    const lab = st.current === 5 && next ? next.num : L.num;
    go.innerHTML = `${st.started ? "Жалғастыру" : "Бастау"}: ${escapeHtml(lab)} <span aria-hidden="true">→</span>`;
    if (st.started) {
      const names = ["Курсты таңдау", "Лекцияны оқу", "Бірінші тапсырма", "Тест пен тексеру нәтижесі", "Келесі лекцияға өту"];
      note.textContent = `${st.current}-қадам: ${names[st.current - 1]}. ${st.readN}/${list.length} лекция оқылды.` +
        (st.current === 5 ? ` «${L.num}» дайын: лекция соңында «Оқыдым» деп белгілеңіз.` : "");
    }
  }

  function initBeginnerPath() {
    document.querySelectorAll(".route[data-route]").forEach((box) => {
      const c = box.dataset.route;
      loadScript(c === "x" ? "assets/data/lectures.js" : c + "/data/lectures.js").then(() => {
        const list = c === "x" ? window.CS50KZ_LECTURES : (window.CS50KZ_COURSE_LECTURES || {})[c];
        if (list && list.length) renderRoute(box, c, list);
      }).catch(() => {});
    });
  }

  // ---------- Басты бет: жеке прогресс панелі ----------
  function initDashboard() {
    const panel = document.querySelector(".dashboard");
    if (!panel) return;
    loadScript("assets/data/lectures.js").then(() => {
      const lectures = window.CS50KZ_LECTURES || [];
      const p = Progress.load();
      const read = lectures.filter((l) => p.read[l.id]).length;
      let qBest = 0, qTotal = 0;
      lectures.forEach((l) => { const q = p.quiz[l.id]; if (q) { qBest += q.best; qTotal += q.total; } });
      const tasks = lectures.reduce((n, l) => n + Progress.tasksDone(l.id), 0);
      const totalTasks = lectures.reduce((n, l) => n + l.tasks, 0);
      const minutes = lectures.filter((l) => !p.read[l.id]).reduce((n, l) => n + l.minutes, 0);
      const pct = lectures.length ? Math.round((read / lectures.length) * 100) : 0;
      const next = lectures.find((l) => !p.read[l.id]);
      const last = p.last && lectures.find((l) => l.id === p.last.id);
      const cont = last && !p.read[last.id] ? last : next;

      panel.innerHTML = `
        <div class="dash-ring" style="--pct:${pct}"><div><b>${pct}%</b><span>курс</span></div></div>
        <div class="dash-main">
          <div class="bota-greet"><img src="${ROOT_URL}assets/img/seal.svg" alt="" width="54" height="54"><div><small>Бота:</small><h3>${greeting(read, lectures.length, p.name)}</h3></div></div>
          <div class="dash-stats">
            <div><b>${read}<small>/${lectures.length}</small></b><span>лекция оқылды</span></div>
            <div><b>${qTotal ? Math.round((qBest / qTotal) * 100) + "%" : "-"}</b><span>тест нәтижесі</span></div>
            <div><b>${tasks}<small>/${totalTasks}</small></b><span>тапсырма тексерілді</span></div>
            <div><b>${Math.round(minutes / 60 * 10) / 10}</b><span>сағат оқу қалды</span></div>
          </div>
          <div class="dash-goal"></div>
          <div class="dash-actions">
            ${cont ? `<a class="btn gold" href="${ROOT_URL + cont.url}">${read || last ? "Жалғастыру" : "Бастау"}: ${escapeHtml(cont.num)} →</a>` : `<a class="btn gold" href="${ROOT_URL}certificate.html">Сертификатты алу 🎓</a>`}
            <a class="btn ghost-dark" href="${ROOT_URL}certificate.html">Сертификат</a>
            <button type="button" class="btn ghost-dark share-progress">Мұғалімге жіберу</button>
          </div>
        </div>`;

      drawGoal(panel.querySelector(".dash-goal"));
      document.addEventListener("cs50kz:day", () => drawGoal(panel.querySelector(".dash-goal")));

      // Әр картаға белгі
      document.querySelectorAll(".week-card").forEach((card) => {
        const id = (card.getAttribute("href").match(/([\w-]+)\.html$/) || [])[1];
        const l = lectures.find((x) => x.id === id);
        if (!l || card.classList.contains("soon")) return;
        const meta = document.createElement("div");
        meta.className = "card-meta";
        const q = p.quiz[id];
        meta.innerHTML = `<span>⏱ ${l.minutes} мин</span>` + (q ? `<span>📝 ${q.best}/${q.total}</span>` : "");
        card.querySelector(".status").before(meta);
        if (p.read[id]) {
          card.classList.add("is-read");
          card.querySelector(".status").textContent = "Оқылды ✓";
        } else {
          card.querySelector(".status").textContent = p.last && p.last.id === id ? "Жалғастыру →" : "Оқу →";
          card.querySelector(".status").classList.remove("ready");
        }
      });
    });
  }

  // ---------- Python кодын браузерде іске қосу (Pyodide) ----------
  let pyodideReady = null;
  function initPythonRunner() {
    const blocks = [...document.querySelectorAll('pre[data-lang="python"]')].filter((pre) => {
      const code = pre.textContent;
      if (pre.hasAttribute("data-norun")) return false;
      return !/numpy|tensorflow|sklearn|nltk|torch|pygame|cv2|django|import (pandas|matplotlib|transformers)|flask|openai|from cs50 import SQL|sys\.argv|import csv|open\(|import requests|qrcode|cowsay|pyttsx3|face_recognition|PIL|speech_recognition|^\s*\.\.\./m.test(code);
    });
    blocks.forEach((pre) => {
      const btn = document.createElement("button");
      btn.className = "run-btn";
      btn.type = "button";
      btn.textContent = "▶ Іске қосу";
      pre.appendChild(btn);
      btn.addEventListener("click", async () => {
        let out = pre.nextElementSibling;
        if (!out || !out.classList.contains("run-output")) {
          out = document.createElement("pre");
          out.className = "run-output";
          pre.after(out);
        }
        if (out.nextElementSibling && out.nextElementSibling.classList.contains("bc")) out.nextElementSibling.remove();
        out.textContent = pyodideReady ? "Орындалып жатыр..." : "Python жүктелуде (бірінші рет ~10 секунд)...";
        mark("python");
        btn.disabled = true;
        try {
          out.textContent = (await runPython(pre.querySelector("code").innerText)) || "(шығыс жоқ)";
          out.classList.remove("err");
        } catch (e) {
          if (e instanceof Event || !pyodideReady) {
            pyodideReady = null;
            out.textContent = "Python жүктелмеді. Интернет байланысын тексеріп, қайта басып көріңіз.";
            out.classList.add("err");
            btn.disabled = false;
            return;
          }
          out.textContent = String(e.message || e).split("\n").filter((l) => !/File "\/lib|_pyodide|pyodide\./.test(l)).join("\n");
          out.classList.add("err");
          coach({ lang: "python", code: pre.querySelector("code").innerText, error: out.textContent, anchor: out });
        }
        btn.disabled = false;
      });
    });
  }

  async function runPython(code) {
    const py = await getPyodide();
    let buf = "";
    py.setStdout({ batched: (s) => (buf += s + "\n") });
    py.setStderr({ batched: (s) => (buf += s + "\n") });
    try {
      if (/^\s*(import|from)\s+sqlite3\b/m.test(code)) { try { await py.loadPackage("sqlite3"); } catch (_) {} }
      await py.runPythonAsync(code);
    } catch (e) {
      e.partial = buf;
      throw e;
    }
    return buf;
  }

  // Бота тәлімгер (assets/js/ao-bota-coach.js): қатеге бағыттаушы сұрақтар. Файл тек қате болғанда жүктеледі.
  function coach(opts) {
    loadScript("assets/js/ao-bota-coach.js").then(async () => {
      if (!window.AO17BotaCoach) return;
      if (opts.lang === "python" && pyodideReady) { try { opts.py = await pyodideReady; } catch (_) { /* Python жоқ */ } }
      window.AO17BotaCoach.show(opts);
    }).catch(() => { /* тәлімгер жүктелмеді: қате хабары бәрібір көрінеді */ });
  }

  // textarea-да n-жолды белгілеу (Бота тәлімгер «қара» қадамында)
  function selectLine(ta, n) {
    const rows = ta.value.split("\n");
    if (n < 1 || n > rows.length) return;
    const start = rows.slice(0, n - 1).reduce((k, r) => k + r.length + 1, 0);
    ta.focus({ preventScroll: true });
    ta.setSelectionRange(start, start + rows[n - 1].length);
  }

  function pythonError(e) {
    return String(e.message || e).split("\n").filter((l) => !/File "\/lib|_pyodide|pyodide\./.test(l)).join("\n");
  }

  async function getPyodide() {
    if (!pyodideReady) {
      const loading = (async () => {
        // Pyodide-ті бірнеше көзден кезекпен жүктейміз: біреуі қолжетімсіз болса (желі, аймақ), келесісіне көшеміз.
        // 1) ресми CDN (барлық пакеттермен, мысалы sqlite3); 2-3) npm бумасы (негізгі Python ғана).
        const SOURCES = ["https://cdn.jsdelivr.net/pyodide/v0.26.4/full/", "https://cdn.jsdelivr.net/npm/pyodide@0.26.4/", "https://unpkg.com/pyodide@0.26.4/"];
        let py = null, lastErr = null;
        for (const base of SOURCES) {
          try {
            await loadScript(base + "pyodide.js");
            py = await window.loadPyodide({ indexURL: base });
            break;
          } catch (e) { lastErr = e; delete window.loadPyodide; }
        }
        if (!py) throw lastErr || new Error("Pyodide жүктелмеді");
        // input() мен cs50 кітапханасын браузерге бейімдеу; __cs50kz_run - автотексеруші қабығы
        py.runPython(`
import builtins
from js import prompt
def _prompt_input(p=""):
    v = prompt(str(p))
    if v is None:
        raise EOFError("енгізу тоқтатылды")
    print(str(p) + v)
    return v
builtins.input = _prompt_input
import builtins, sys, types, io, contextlib

def _cs50_input(p=""):
    return builtins.input(p)

cs50 = types.ModuleType("cs50")
def get_string(p=""): return _cs50_input(p)
def get_int(p=""):
    while True:
        try: return int(_cs50_input(p))
        except ValueError: pass
def get_float(p=""):
    while True:
        try: return float(_cs50_input(p))
        except ValueError: pass
cs50.get_string, cs50.get_int, cs50.get_float = get_string, get_int, get_float
sys.modules["cs50"] = cs50

def __cs50kz_run(src, inputs, argv=None, files=None, limit=2000000, seed=None):
    import os, random
    q = list(inputs)
    if seed is not None:
        random.seed(seed)
    if files:
        for name, text in dict(files).items():
            d = os.path.dirname(name)
            if d:
                os.makedirs(d, exist_ok=True)
            with open(name, "w") as f:
                f.write(text)
            if name.endswith(".py"):  # алдыңғы тесттің модулі кэште қалмасын
                sys.modules.pop(name[:-3].replace("/", "."), None)
    old_argv = sys.argv
    sys.argv = list(argv) if argv else ["student.py"]
    def _inp(p=""):
        if not q:
            raise EOFError("кіріс таусылды: бағдарлама тағы кіріс күтті")
        return q.pop(0)
    count = [0]
    def tracer(frame, event, arg):
        count[0] += 1
        if count[0] > limit:
            raise TimeoutError("бағдарлама тым ұзақ орындалды (шексіз цикл?)")
        return tracer
    buf = io.StringIO()
    old = builtins.input
    builtins.input = _inp
    err = None
    sys.settrace(tracer)
    try:
        with contextlib.redirect_stdout(buf):
            exec(compile(src, "student.py", "exec"), {"__name__": "__main__"})
    except SystemExit as e:
        # sys.exit("хабар") - Python мұны stderr-ге жазады; тесттер үшін шығысқа қосамыз
        if e.code is not None and not isinstance(e.code, int):
            buf.write(str(e.code) + "\\n")
    except BaseException as e:
        err = f"{type(e).__name__}: {e}"
    finally:
        sys.settrace(None)
        builtins.input = old
        sys.argv = old_argv
    return [buf.getvalue(), err]
`);
        return py;
      })();
      pyodideReady = loading;
      loading.catch(() => { if (pyodideReady === loading) pyodideReady = null; });
    }
    return pyodideReady;
  }

  // ---------- Сөздік: сүзгі ----------
  function initGlossary() {
    const box = document.querySelector(".g-search input");
    if (!box) return;
    const rows = [...document.querySelectorAll(".g-row")];
    const letters = [...document.querySelectorAll(".g-letter")];
    const count = document.querySelector(".g-count");
    let course = "all";
    // Әр жолдың курсы: сілтемесінен (python/, sql/, ai/, web/ не CS50x)
    const inCourse = (r, c) => (r.dataset.c || "x").split(" ").includes(c);
    const names = { all: "Барлығы", x: "CS50x", python: "CS50P", sql: "SQL", ai: "AI", web: "Web", cpp: "C++", java: "Java", en: "English", math: "Math" };
    const present = new Set(rows.flatMap((r) => (r.dataset.c || "x").split(" ")));
    const chips = document.createElement("div");
    chips.className = "seg g-courses";
    chips.setAttribute("role", "group");
    chips.setAttribute("aria-label", "Курс");
    chips.innerHTML = Object.keys(names).filter((c) => c === "all" || present.has(c)).map((c) => `<button type="button" data-c="${c}" class="${c === "all" ? "on" : ""}">${names[c]}</button>`).join("");
    document.querySelector(".g-search").after(chips);
    const run = () => {
      const q = box.value.trim().toLowerCase();
      let n = 0;
      rows.forEach((r) => { const ok = (!q || r.dataset.q.includes(q)) && (course === "all" || inCourse(r, course)); r.hidden = !ok; if (ok) n++; });
      letters.forEach((h) => {
        let el = h.nextElementSibling, any = false;
        while (el && el.classList.contains("g-row")) { if (!el.hidden) any = true; el = el.nextElementSibling; }
        h.hidden = !any;
        const a = document.querySelector(`.g-letters a[href="#${h.id}"]`);
        if (a) { if (any) a.removeAttribute("aria-disabled"); else a.setAttribute("aria-disabled", "true"); }
      });
      count.textContent = `${n} термин`;
    };
    chips.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-c]");
      if (!b) return;
      course = b.dataset.c;
      chips.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
      run();
    });
    box.addEventListener("input", run);
    run();
  }

  // ---------- Шпаргалка: курс бойынша сүзу ----------
  function initCheatsheet() {
    const bar = document.querySelector(".cs-courses");
    if (!bar) return;
    const cards = [...document.querySelectorAll(".cs-card[data-c]")];
    const show = (c) => {
      cards.forEach((x) => { x.hidden = c !== "all" && x.dataset.c !== c; });
      bar.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.c === c));
    };
    bar.addEventListener("click", (e) => { const b = e.target.closest("button[data-c]"); if (b) show(b.dataset.c); });
    const fromHash = () => (location.hash.match(/^#(python|sql|ai|web|cpp|java)-/) || [])[1];
    show(fromHash() || "x");
    window.addEventListener("hashchange", () => { const c = fromHash(); if (c) show(c); });
  }

  // ---------- Сертификат ----------
  function initCertificate() {
    const cert = document.querySelector(".certificate");
    if (!cert) return;
    // Әр курстың өз сертификаты: certificate.html?course=python|sql|ai|web|cpp|java
    const q = new URLSearchParams(location.search).get("course");
    const course = ["python", "sql", "ai", "web", "cpp", "java"].includes(q) ? q : "x";
    const note = (c) => `Оқу сертификаты. Түпнұсқа курс: ${c}, Гарвард университеті, David J. Malan (CC BY-NC-SA 4.0). Гарвард университеті берген ресми сертификат емес.`;
    const COURSE_CERT = {
      python: { code: "CS50P", total: 10, what: "«Python бағдарламалау» (CS50P)", topics: "функциялар, шарттар, циклдер, ерекше жағдайлар, кітапханалар, модульдік тесттер, файлдармен жұмыс, тұрақты өрнектер және объектіге бағытталған бағдарламалау" },
      sql: { code: "CS50 SQL", total: 7, what: "«Дерекқорлар» (CS50 SQL)", topics: "SQL сұраулары, кестелерді байланыстыру, дерекқорды жобалау, деректерді жазу, көріністер, индекстер және масштабтау" },
      ai: { code: "CS50 AI", total: 7, what: "«Жасанды интеллект» (CS50 AI)", topics: "іздеу, білім, ықтималдық, оңтайландыру, машиналық оқыту, нейрон желілер және тіл" },
      web: { code: "CS50 Web", total: 9, what: "«Веб-бағдарламалау» (CS50 Web)", topics: "HTML, CSS, Git, Python, Django, SQL, JavaScript, пайдаланушы интерфейстері, тестілеу, CI/CD, масштабтау және қауіпсіздік" },
      // Дербес авторлық курстар: Harvard аудармасы емес, сондықтан Harvard туралы оговорка жоқ
      cpp: { code: "C++", total: 8, own: true, what: "«C++ бағдарламалау»", topics: "жад пен көрсеткіштер, нысандар мен кластар, мұрагерлік, STL контейнерлері, шаблондар, файлдармен жұмыс және өз жобасы" },
      java: { code: "Java", total: 8, own: true, what: "«Java бағдарламалау»", topics: "нысандар мен кластар, интерфейстер, Collections, Stream API, ерекше жағдайлар, көп ағын және өз жобасы" },
    };
    const CC = COURSE_CERT[course];
    const CERT = course === "x"
      ? { src: "assets/data/lectures.js", list: () => window.CS50KZ_LECTURES || [], exam: true }
      : {
          src: `${course}/data/lectures.js`, total: CC.total, exam: true, code: CC.code,
          list: () => ((window.CS50KZ_COURSE_LECTURES || {})[course] || []).map((l) => ({ ...l, id: course + ":" + l.id })),
          intro: `Барлық ${CC.total} лекцияны оқып шыққан соң, атыңыз жазылған ${CC.code} сертификатын басып шығарыңыз не PDF ретінде сақтаңыз.`,
          text: CC.own
            ? `${CC.what} курсының барлық ${CC.total} лекциясын оқып шыққанын растайды: ${CC.topics}.`
            : `${CC.what} курсының қазақ тіліндегі нұсқасының барлық ${CC.total} лекциясын оқып шыққанын растайды: ${CC.topics}.`,
          note: CC.own ? "Бұл сертификат платформа ішіндегі оқу прогресін растайды." : note(CC.code),
        };
    document.querySelectorAll(".cert-switch a").forEach((a) => { const on = a.dataset.c === course; a.classList.toggle("on", on); if (on) a.setAttribute("aria-current", "page"); });
    if (course !== "x") {
      cert.dataset.course = course;
      const set = (sel, t) => { const e = document.querySelector(sel); if (e) e.textContent = t; };
      set(".cert-code", CERT.code); set(".cert-intro", CERT.intro); set(".cert-text", CERT.text); set(".cert-note", CERT.note);
      if (CC.own) { const sg = document.querySelector(".cert-sign + small"); if (sg) sg.textContent = "Курс авторы"; }
      document.title = CERT.code + " сертификаты - AO17";
    }
    loadScript(CERT.src).then(() => {
      const lectures = CERT.list();
      const p = Progress.load();
      const left = lectures.filter((l) => !p.read[l.id]);
      const gate = document.querySelector(".cert-gate");
      const nameInput = document.querySelector(".cert-name-input");
      const nameOut = cert.querySelector(".cert-name");
      const date = cert.querySelector(".cert-date");
      const months = ["қаңтар", "ақпан", "наурыз", "сәуір", "мамыр", "маусым", "шілде", "тамыз", "қыркүйек", "қазан", "қараша", "желтоқсан"];
      const d = new Date();
      date.textContent = `${d.getFullYear()} ж. ${d.getDate()} ${months[d.getMonth()]}`;
      nameInput.value = p.name;
      const sync = () => {
        nameOut.textContent = nameInput.value.trim() || "Сіздің атыңыз";
        const q = Progress.load(); q.name = nameInput.value.trim(); Progress.save(q);
      };
      const examKey = course === "x" ? "cs50kz:exam" : "cs50kz:exam:" + course;
      const ex = readJson(examKey, {});
      const exOut = cert.querySelector(".cert-exam");
      if (exOut && CERT.exam && ex.best >= 70) {
        exOut.hidden = false;
        exOut.innerHTML = `Қорытынды емтихан нәтижесі: <b>${ex.best}%</b>${ex.best >= 90 ? " · <b>үздік</b>" : ""}`;
      }
      nameInput.addEventListener("input", sync);
      sync();
      const done = lectures.length - left.length;
      const steps = lectures.map((l) => `<a href="${ROOT_URL + l.url}" class="cg-step ${p.read[l.id] ? "on" : ""}" title="${escapeHtml(l.num + ": " + l.title)}">${p.read[l.id] ? "✓" : escapeHtml(l.id === "ai" ? "AI" : l.id.replace(/^(\w+:)?week-/, ""))}</a>`).join("");
      const exBest = readJson(examKey, {}).best;
      const exam = !CERT.exam ? "" : exBest >= 70 ? `<span class="cg-exam ok">🎓 Емтихан: ${exBest}%</span>` : `<a class="cg-exam" href="${ROOT_URL}exam.html${course === "x" ? "" : "?course=" + course}">📝 Емтихан ${exBest != null ? `(${exBest}%) - қайта тапсыру` : "- тапсыру"} →</a>`;
      if (left.length || lectures.length < (CERT.total || 0)) {
        cert.classList.add("locked");
        const all = Math.max(lectures.length, CERT.total || 0);
        const more = lectures.length < all ? ` Қалған ${all - lectures.length} лекция ${CC && CC.own ? "жазылып" : "аударылып"} жатыр.` : "";
        gate.innerHTML = `<div class="cg-head"><b>${done} / ${all} лекция оқылды</b>${exam}</div>
          <div class="cg-bar"><span style="width:${(done / all) * 100}%"></span></div>
          <div class="cg-steps">${steps}</div>
          <p>Сертификат ашылу үшін әр лекцияның соңындағы «Оқыдым ✓» батырмасын басыңыз.${left.length ? ` Келесісі: <a href="${ROOT_URL + left[0].url}">${escapeHtml(left[0].num + ": " + left[0].title)} →</a>` : ""}${more}</p>`;
      } else {
        gate.classList.add("open");
        gate.innerHTML = `<div class="cg-head"><b>Құттықтаймыз! 🎉 Барлық ${lectures.length} лекция оқылды</b>${exam}</div><div class="cg-bar"><span style="width:100%"></span></div><p>Атыңызды жазып, сертификатты басып шығарыңыз не PDF ретінде сақтаңыз.</p>`;
        document.querySelector(".cert-print").disabled = false;
      }
      document.querySelector(".cert-print").addEventListener("click", () => print());
      initVerifiedCert({ course, CC, cert, nameInput, learningOk: !(left.length || lectures.length < (CERT.total || 0)), months, note });
    });
  }

  // «Расталған білім сертификаты»: шарт-карточка (4 критерий) + алтын мөрлі сертификат
  function initVerifiedCert({ course, CC, cert, nameInput, learningOk, months, note }) {
    const $ = (sel) => document.querySelector(sel);
    const vc = $(".vcert"), crit = $(".cert-criteria"), reason = $(".cert-reason"), honest = $(".cert-honest"), btn = $(".cert-print"), gate = $(".cert-gate");
    if (!vc) return;
    const meta = COURSE_META.find((m) => m.id === course);
    const st = certStatus(course);
    const c = st.crit;
    const code = course === "x" ? "CS50x" : CC.code;
    const what = course === "x" ? "«Информатикаға кіріспе» (CS50x)" : CC.what;
    const examHref = `${ROOT_URL}exam.html${course === "x" ? "" : "?course=" + course}`;
    const lecHref = `${ROOT_URL}${meta.href}`;
    const rows = [
      { k: "lectures", t: "Лекциялар", num: `лекциялар: ${c.lectures.cur}/${c.lectures.goal}, керек: ${c.lectures.goal}`, frac: c.lectures.cur / (c.lectures.goal || 1), hint: `<a href="${lecHref}">Лекцияларға өту →</a>`, short: "лекциялар" },
      { k: "exam", t: "Қорытынды емтихан", num: `емтихан: ${c.exam.cur == null ? "тапсырылмаған" : c.exam.cur + "%"}, керек: ${c.exam.goal}%`, frac: (c.exam.cur || 0) / c.exam.goal, hint: `<a href="${examHref}">${c.exam.cur == null ? "Емтихан тапсыру" : "Қайта тапсыру"} →</a>`, short: "емтихан" },
      { k: "tasks", t: "Практикалық тапсырмалар", num: `тапсырма: ${c.tasks.cur}/${c.tasks.total}, керек: ${c.tasks.goal} (${Math.round(CERT_RULE.tasks * 100)}%)`, frac: c.tasks.cur / (c.tasks.goal || 1), hint: "Лекция соңындағы тапсырмалардың тексеру тізімін толық белгілеңіз.", short: "тапсырмалар" },
      { k: "quiz", t: "Лекция тесттері", num: `тест: орта ${c.quiz.cur}%, керек: ${c.quiz.goal}% (${c.quiz.taken}/${c.quiz.total} тест тапсырылған)`, frac: c.quiz.cur / c.quiz.goal, hint: "Әр лекцияның соңындағы тестті тапсырыңыз: тапсырылмаған тест 0% болып есептеледі.", short: "тест" },
    ];
    const missing = rows.filter((r) => !c[r.k].ok);
    const okN = rows.length - missing.length;
    crit.innerHTML = `<div class="cc-head"><h2>Расталған сертификат шарттары</h2><span class="cc-count ${st.verified ? "ok" : ""}">${okN} / 4 орындалды</span></div>
      <ul class="cc-list">${rows.map((r) => `<li class="cc-row ${c[r.k].ok ? "ok" : "todo"}" data-k="${r.k}">
        <div class="cc-top"><span class="cc-mark" aria-hidden="true">${c[r.k].ok ? "✓" : "○"}</span><b>${r.t}</b><span class="cc-state">${c[r.k].ok ? "орындалды ✓" : "қалды"}</span></div>
        <div class="cc-num">${escapeHtml(r.num)}</div>
        <div class="cc-bar" role="progressbar" aria-label="${r.t}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.min(100, Math.round(r.frac * 100))}"><i style="width:${Math.min(100, Math.round(r.frac * 100))}%"></i></div>
        ${c[r.k].ok ? "" : `<p class="cc-hint">${r.hint}</p>`}</li>`).join("")}</ul>`;

    // Тек шарттар орындалғанда ғана жеке сертификат толтырылады (және берілген күн сақталады)
    let issued = null;
    if (st.verified) {
      const certs = readJson("cs50kz:certs", {});
      if (!certs[course] || !/^\d{4}-\d{2}-\d{2}$/.test(certs[course].d || "")) {
        certs[course] = { d: dayKey() };
        try { localStorage.setItem("cs50kz:certs", JSON.stringify(certs)); } catch (e) {}
      }
      issued = certs[course].d;
      const id = certId(profile().id, course, issued);
      const q = (c.quiz.cur), t = c.tasks.pct, e = c.exam.cur;
      const set = (sel, v) => { const el = vc.querySelector(sel); if (el) el.textContent = v; };
      const dd = new Date(issued + "T12:00:00");
      set(".vc-code", code);
      set(".vc-text", `${what} курсының барлық ${c.lectures.goal} лекциясын оқып, қорытынды емтиханнан, практикалық тапсырмалардан және лекция тесттерінен белгіленген межеден өткенін растайды.`);
      set(".vc-m-exam", e + "%"); set(".vc-m-tasks", `${t}% (${c.tasks.cur}/${c.tasks.total})`); set(".vc-m-quiz", q + "%");
      set(".vc-date", `${dd.getFullYear()} ж. ${dd.getDate()} ${months[dd.getMonth()]}`);
      set(".vc-id", id.slice(0, 5) + "-" + id.slice(5));
      vc.dataset.certId = id;
      const vcode = certVerifyCode(id, e, t, q);
      set(".vc-vcode", vcode.slice(0, 3) + "-" + vcode.slice(3));
      vc.dataset.verifyCode = vcode;
      set(".vc-note", CC && CC.own ? "Авторлық курс: Sagid Mustafa." : `Түпнұсқа курс: ${code}, Harvard University, David J. Malan (CC BY-NC-SA 4.0). Harvard University берген ресми сертификат емес.`);
      if (CC && CC.own) { const r = vc.querySelector(".vc-sign-role"); if (r) r.textContent = "Курс авторы"; }
    }
    vc.dataset.course = course;
    vc.classList.toggle("is-locked", !st.verified);
    const syncName = () => { const n = vc.querySelector(".vc-name"); if (n) n.textContent = nameInput.value.trim() || "Сіздің атыңыз"; };
    nameInput.addEventListener("input", syncName); syncName();

    // Оқу сертификаты бетінде расталған түрге сілтеме
    const hrefFor = (tier) => `certificate.html?${[course !== "x" ? "course=" + course : "", tier === "verified" ? "tier=verified" : ""].filter(Boolean).join("&")}`.replace(/\?$/, "");
    gate.insertAdjacentHTML("beforeend", `<p class="cg-verify">🏅 <a href="${hrefFor("verified")}" data-tier-link="verified">Расталған білім сертификаты</a>: ${okN} / 4 шарт орындалды${st.verified ? " ✓" : ""}</p>`);

    const learnOnly = [cert, gate, $(".cert-intro")], verOnly = [crit, honest];
    const apply = (tier) => {
      const v = tier === "verified";
      learnOnly.forEach((el) => el && (el.hidden = v));
      verOnly.forEach((el) => el && (el.hidden = !v));
      vc.hidden = !(v && st.verified); // шарт орындалмаса сертификат жасалмайды
      document.querySelectorAll(".cert-tier").forEach((a) => { const on = a.dataset.tier === (v ? "verified" : "learn"); a.classList.toggle("on", on); on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"); a.href = ROOT_URL + hrefFor(a.dataset.tier); });
      document.querySelectorAll(".cert-switch a").forEach((a) => { const cc = a.dataset.c; a.href = ROOT_URL + "certificate.html?" + [cc !== "x" ? "course=" + cc : "", v ? "tier=verified" : ""].filter(Boolean).join("&"); a.href = a.href.replace(/\?$/, ""); });
      const can = v ? st.verified : learningOk;
      btn.disabled = !can;
      btn.textContent = v ? "Басып шығару / PDF (расталған)" : "Басып шығару / PDF";
      reason.hidden = !(v && !st.verified);
      if (v && !st.verified) reason.textContent = `Расталған сертификат әзірге жүктелмейді: орындалмаған шарттар - ${missing.map((r) => r.short).join(", ")}. Жоғарыдағы карточкадан әрқайсысына қанша қалғанын көре аласыз.`;
      document.title = (v ? "Расталған сертификат - " : "") + (course === "x" ? "Сертификат - AO17" : code + " сертификаты - AO17");
    };
    document.querySelector(".cert-tiers").addEventListener("click", (ev) => {
      const a = ev.target.closest(".cert-tier");
      if (!a) return;
      ev.preventDefault();
      apply(a.dataset.tier);
      try { history.replaceState(null, "", hrefFor(a.dataset.tier)); } catch (e) {}
    });
    gate.addEventListener("click", (ev) => {
      const a = ev.target.closest("[data-tier-link]");
      if (!a) return;
      ev.preventDefault(); apply("verified");
      try { history.replaceState(null, "", hrefFor("verified")); } catch (e) {}
    });
    apply(new URLSearchParams(location.search).get("tier") === "verified" ? "verified" : "learn");
  }

  // ---------- Офлайн режим ----------
  function initServiceWorker() {
    if ("serviceWorker" in navigator && location.protocol === "https:") {
      navigator.serviceWorker.register(ROOT_URL + "sw.js").catch(() => {});
    }
  }

  // ---------- SQL браузерде (sql.js - SQLite-тің WebAssembly нұсқасы) ----------
  let sqlReady = null;
  const dbs = {};
  function getSql() {
    if (!sqlReady) {
      const wasm = /^https?:/.test(location.protocol) && typeof WebAssembly === "object";
      sqlReady = loadScript("assets/vendor/sqljs/" + (wasm ? "sql-wasm.js" : "sql-asm.js"))
        .then(() => window.initSqlJs({ locateFile: (f) => ROOT_URL + "assets/vendor/sqljs/" + f }))
        .catch((e) => { sqlReady = null; throw e; });
    }
    return sqlReady;
  }

  async function getDb(name, fresh = false, src = null) {
    const SQL = await getSql();
    if (src) await loadScript(src);
    if (!window.CS50KZ_DB || !window.CS50KZ_DB.favorites) await loadScript("assets/data/db.js");
    if (!window.CS50KZ_DB[name]) throw new Error("дерекқор табылмады: " + name);
    if (fresh || !dbs[name]) {
      if (dbs[name]) dbs[name].close();
      dbs[name] = new SQL.Database();
      dbs[name].run(window.CS50KZ_DB[name]);
    }
    return dbs[name];
  }

  function sqlResultHtml(db, results) {
    if (!results.length) {
      const n = db.getRowsModified();
      return `<p class="sql-msg">✓ Сұрау орындалды${n ? `: ${n} жол өзгерді` : ""}.</p>`;
    }
    return results.map((r) => {
      const rows = r.values.slice(0, 200);
      return `<div class="sql-table"><table><thead><tr>${r.columns.map((c) => `<th>${escapeHtml(c)}</th>`).join("")}</tr></thead>` +
        `<tbody>${rows.map((row) => `<tr>${row.map((v) => `<td>${v === null ? '<span class="null">NULL</span>' : escapeHtml(String(v))}</td>`).join("")}</tr>`).join("")}</tbody></table></div>` +
        `<p class="sql-msg">${r.values.length} жол${r.values.length > 200 ? " (алғашқы 200-і көрсетілді)" : ""}</p>`;
    }).join("");
  }

  function initSqlRunner() {
    document.querySelectorAll('pre[data-lang="sql"]').forEach((pre) => {
      const code = pre.querySelector("code").innerText;
      if (pre.hasAttribute("data-norun")) return;
      // data-db="атауы" (+ data-dbsrc="sql/data/db-week-1.js"): курстың өз демо дерекқоры; әр іске қосу жаңа дерекқорда
      const own = pre.dataset.db || null;
      if (!own && /CREATE TABLE|^\s*\.|\.\.\.|sqlite>/m.test(code)) return;
      const name = own || (/favorites/i.test(code) ? "favorites"
        : /\b(shows|people|stars|ratings|genres)\b/i.test(code) ? "shows" : null);
      if (!name) return;
      const btn = document.createElement("button");
      btn.className = "run-btn";
      btn.type = "button";
      btn.textContent = "▶ Іске қосу";
      pre.appendChild(btn);
      btn.addEventListener("click", async () => {
        let out = pre.nextElementSibling;
        if (!out || !out.classList.contains("sql-output")) {
          out = document.createElement("div");
          out.className = "sql-output";
          pre.after(out);
        }
        out.innerHTML = '<p class="sql-msg">SQLite жүктелуде...</p>';
        try {
          const db = await getDb(name, !!own, pre.dataset.dbsrc || null);
          mark("sql");
          out.innerHTML = sqlResultHtml(db, db.exec(code)) +
            `<p class="sql-db">Дерекқор: <code>${name}.db</code> (демо үлгі)${own ? "" : ` · <a href="${ROOT_URL}playground.html#sql">Сынақ алаңында ашу →</a>`}</p>`;
        } catch (e) {
          out.innerHTML = `<p class="sql-msg err">Қате: ${escapeHtml(String(e.message || e))}</p>`;
        }
      });
    });
  }

  // ---------- HTML/CSS/JS мысалдарын лекцияда көрсету (CS50 Web): қорғалған iframe ----------
  // <pre data-lang="html" data-preview> - беттің өзін көрсетеді; <pre data-lang="javascript" data-run> - console.log шығысын көрсетеді
  function initWebPreview() {
    const mk = (pre, label, build) => {
      const btn = document.createElement("button");
      btn.className = "run-btn";
      btn.type = "button";
      btn.textContent = label;
      pre.appendChild(btn);
      btn.addEventListener("click", () => build(pre.querySelector("code").innerText, btn));
    };
    document.querySelectorAll('pre[data-lang="html"][data-preview], pre[data-lang="css"][data-preview]').forEach((pre) => {
      mk(pre, "▶ Көрсету", (code) => {
        let box = pre.nextElementSibling;
        if (!box || !box.classList.contains("web-preview")) { box = document.createElement("div"); box.className = "web-preview"; pre.after(box); }
        const base = pre.dataset.lang === "css" ? `<div class="demo"><h1>Тақырып</h1><p>Абзац мәтіні, <a href="#">сілтеме</a> және <strong>қою</strong> сөз.</p><ul><li>Бірінші</li><li>Екінші</li></ul></div>` : "";
        const doc = pre.dataset.lang === "css" ? `<!doctype html><meta charset="utf-8"><style>${code}</style>${base}` : code;
        box.innerHTML = '<div class="wp-bar"><i></i><i></i><i></i><span>Нәтиже</span></div>';
        const f = document.createElement("iframe");
        f.setAttribute("sandbox", "allow-scripts");
        f.title = "Мысалдың нәтижесі";
        f.srcdoc = doc;
        box.appendChild(f);
        mark("web");
      });
    });
    document.querySelectorAll('pre[data-lang="javascript"][data-run]').forEach((pre) => {
      mk(pre, "▶ Іске қосу", (code) => {
        let out = pre.nextElementSibling;
        if (!out || !out.classList.contains("run-output")) { out = document.createElement("pre"); out.className = "run-output"; pre.after(out); }
        out.textContent = "";
        const f = document.createElement("iframe");
        f.setAttribute("sandbox", "allow-scripts");
        f.hidden = true;
        const tag = "cs50kz-" + Math.random().toString(36).slice(2);
        const onMsg = (e) => { if (e.source !== f.contentWindow || !e.data || e.data.tag !== tag) return; out.textContent += e.data.line + "\n"; };
        window.addEventListener("message", onMsg);
        setTimeout(() => { window.removeEventListener("message", onMsg); f.remove(); if (!out.textContent) out.textContent = "(шығыс жоқ)"; }, 2500);
        f.srcdoc = `<!doctype html><meta charset="utf-8"><body><script>const __s=(l)=>parent.postMessage({tag:${JSON.stringify(tag)},line:l},"*");
const __f=(a)=>a.map(x=>typeof x==="string"?x:(()=>{try{return JSON.stringify(x)}catch(e){return String(x)}})()).join(" ");
console.log=(...a)=>__s(__f(a));console.error=(...a)=>__s("Қате: "+__f(a));
addEventListener("error",e=>__s("Қате: "+e.message));
try{\n${code.replace(/<\/script/gi, "<\\/script")}\n}catch(e){__s("Қате: "+e.message)}<\/script>`;
        document.body.appendChild(f);
        mark("web");
      });
    });
  }

  // ---------- Сынақ алаңы ----------
  function initPlayground() {
    const pg = document.querySelector(".playground");
    if (!pg) return;
    const EXAMPLES = {
      python: {
        "Сәлем": 'name = input("What\'s your name? ")\nprint(f"hello, {name}")',
        "Марио": 'n = int(input("Height: "))\nfor i in range(1, n + 1):\n    print(" " * (n - i) + "#" * i)',
        "Тиындар": 'cents = int(input("Change owed: "))\ncoins = 0\nfor coin in [25, 10, 5, 1]:\n    coins += cents // coin\n    cents %= coin\nprint(coins)',
        "Фибоначчи": 'def fib(n):\n    a, b = 0, 1\n    for _ in range(n):\n        a, b = b, a + b\n    return a\n\nprint([fib(i) for i in range(15)])',
        "Сөздік": 'phonebook = {"Carter": "+1-617-495-1000", "David": "+1-949-468-2750"}\nname = input("Name: ")\nif name in phonebook:\n    print(f"Number: {phonebook[name]}")\nelse:\n    print("Not found")',
      },
      sql: {
        "Тілдер": "SELECT language, COUNT(*) AS n\nFROM favorites\nGROUP BY language\nORDER BY n DESC;",
        "Ең танымал есеп": "SELECT problem, COUNT(*) AS n\nFROM favorites\nGROUP BY problem\nORDER BY n DESC\nLIMIT 5;",
        "The Office актерлері": "SELECT name FROM people WHERE id IN (\n    SELECT person_id FROM stars WHERE show_id = (\n        SELECT id FROM shows WHERE title = 'The Office' AND year = 2005\n    )\n);",
        "JOIN: рейтинг": "SELECT title, year, rating\nFROM shows\nJOIN ratings ON shows.id = ratings.show_id\nORDER BY rating DESC\nLIMIT 10;",
        "Комедиялар": "SELECT title FROM shows\nJOIN genres ON shows.id = genres.show_id\nWHERE genre = 'Comedy'\nORDER BY title;",
      },
    };
    const tabs = pg.querySelectorAll(".pg-tab");
    const editor = pg.querySelector(".pg-editor");
    const out = pg.querySelector(".pg-output");
    const chips = pg.querySelector(".pg-examples");
    const dbSelect = pg.querySelector(".pg-db");
    const schema = pg.querySelector(".pg-schema");
    let lang = location.hash === "#sql" ? "sql" : location.hash === "#web" ? "web" : "python";

    const store = (k, v) => { try { v === undefined ? (v = localStorage.getItem(k)) : localStorage.setItem(k, v); } catch (e) {} return v; };
    const setLang = (l) => {
      if (editor.value && lang !== "web") store("pg:" + lang, editor.value);
      lang = l;
      pg.dataset.lang = l;
      tabs.forEach((t) => { t.classList.toggle("active", t.dataset.lang === l); t.setAttribute("aria-pressed", String(t.dataset.lang === l)); });
      if (l === "web") { history.replaceState(null, "", "#web"); mark("web"); return; }
      editor.value = store("pg:" + l) || Object.values(EXAMPLES[l])[0];
      chips.innerHTML = Object.keys(EXAMPLES[l]).map((k) => `<button type="button">${escapeHtml(k)}</button>`).join("");
      out.innerHTML = `<p class="sql-msg">${l === "python" ? "Python кодын жазып, «Іске қосу» басыңыз (Ctrl+Enter)." : "SQL сұрауын жазып, «Іске қосу» басыңыз (Ctrl+Enter)."}</p>`;
      if (l === "sql") showSchema();
      history.replaceState(null, "", "#" + l);
    };

    async function showSchema() {
      schema.innerHTML = '<p class="sql-msg">Кестелер жүктелуде...</p>';
      try {
        const db = await getDb(dbSelect.value);
        const tables = db.exec("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")[0]?.values.map((r) => r[0]) || [];
        schema.innerHTML = tables.map((t) => {
          const cols = db.exec(`PRAGMA table_info(${t})`)[0].values.map((c) => `<span>${escapeHtml(c[1])} <small>${escapeHtml(c[2])}</small></span>`).join("");
          const n = db.exec(`SELECT COUNT(*) FROM ${t}`)[0].values[0][0];
          return `<div class="pg-table"><b>${escapeHtml(t)}</b> <small>${n} жол</small><div>${cols}</div></div>`;
        }).join("");
      } catch (e) {
        schema.innerHTML = `<p class="sql-msg err">SQLite жүктелмеді.</p>`;
      }
    }

    async function run() {
      const code = editor.value;
      store("pg:" + lang, code);
      mark(lang);
      if (lang === "python") {
        out.innerHTML = `<pre class="run-output">${pyodideReady ? "Орындалып жатыр..." : "Python жүктелуде (бірінші рет ~10 секунд)..."}</pre>`;
        const box = out.firstChild;
        try {
          box.textContent = (await runPython(code)) || "(шығыс жоқ)";
        } catch (e) {
          box.classList.add("err");
          box.textContent = e instanceof Event || !pyodideReady
            ? "Python жүктелмеді. Интернет байланысын тексеріп, қайта көріңіз."
            : (e.partial || "") + pythonError(e);
          if (e instanceof Event) pyodideReady = null;
          else if (pyodideReady) coach({ lang: "python", code, error: pythonError(e), anchor: box, onLine: (n) => selectLine(editor, n) });
        }
      } else {
        out.innerHTML = '<p class="sql-msg">Орындалып жатыр...</p>';
        try {
          const db = await getDb(dbSelect.value);
          out.innerHTML = sqlResultHtml(db, db.exec(code));
          if (/\b(CREATE|DROP|ALTER)\b/i.test(code)) showSchema();
        } catch (e) {
          out.innerHTML = `<p class="sql-msg err">Қате: ${escapeHtml(String(e.message || e))}</p>`;
          let db = null;
          try { db = await getDb(dbSelect.value); } catch (_) { /* дерекқор жоқ */ }
          coach({ lang: "sql", code, error: String(e.message || e), anchor: out.firstChild, db });
        }
      }
    }

    tabs.forEach((t) => t.addEventListener("click", () => setLang(t.dataset.lang)));
    chips.addEventListener("click", (e) => {
      if (e.target.tagName !== "BUTTON") return;
      editor.value = EXAMPLES[lang][e.target.textContent];
      if (lang === "sql") dbSelect.value = /favorites/.test(editor.value) ? "favorites" : "shows", showSchema();
      run();
    });
    dbSelect.addEventListener("change", showSchema);
    pg.querySelector(".pg-run").addEventListener("click", run);
    pg.querySelector(".pg-reset").addEventListener("click", async () => {
      if (lang === "sql") { await getDb(dbSelect.value, true); showSchema(); toast("Дерекқор бастапқы күйіне келтірілді"); }
      else { editor.value = Object.values(EXAMPLES.python)[0]; store("pg:python", editor.value); }
    });
    editor.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); }
      else if (e.key === "Tab" && !e.shiftKey) {
        e.preventDefault();
        const { selectionStart: a, selectionEnd: b } = editor;
        editor.setRangeText("    ", a, b, "end");
      }
    });
    setLang(lang);
  }

  // ---------- Жетістіктер ----------
  // Жадтан оқу: бүлінген JSON, null не басқа түрдегі мән (мысалы, тізім орнына жол) әдепкі мәнге ауысады
  function readJson(key, def) {
    let v;
    try { v = JSON.parse(localStorage.getItem(key)); } catch (e) { return def; }
    return v != null && (def == null || (Array.isArray(def) ? Array.isArray(v) : typeof def === "object" ? typeof v === "object" && !Array.isArray(v) : typeof v === typeof def)) ? v : def;
  }
  function mark(flag) {
    const used = readJson("cs50kz:used", {});
    if (used[flag]) return;
    used[flag] = Date.now();
    try { localStorage.setItem("cs50kz:used", JSON.stringify(used)); } catch (e) {}
    checkAchievements();
  }

  // ---------- «Расталған білім сертификаты»: курс бойынша өлшенетін шарттар ----------
  // Әр лекциядағы тапсырма (чек-тізім) саны (assets/data/lectures.js, <курс>/data/lectures.js-тағы "tasks"; тест тексереді)
  const CERT_TASKS = {
    x: [1, 5, 4, 4, 4, 2, 5, 3, 1, 2, 2, 1], // ORDER реті бойынша
    python: [5, 5, 5, 4, 6, 4, 4, 5, 3, 3], sql: [4, 3, 3, 2, 3, 1, 2], ai: [2, 2, 2, 1, 2, 3, 4],
    web: [1, 4, 4, 3, 1, 1, 1, 4, 3], cpp: [3, 3, 3, 3, 3, 3, 3, 4], java: [3, 4, 4, 5, 3, 3, 3, 4],
  };
  const CERT_RULE = { exam: 70, tasks: 0.6, quiz: 60 };
  const courseIds = (c) => (c === "x" ? ORDER : Array.from({ length: (COURSE_META.find((m) => m.id === c) || {}).total || 0 }, (_, i) => c + ":week-" + i));
  // Бір курстың күйі: 4 критерий (лекциялар, емтихан, тапсырмалар, лекция тесттері)
  function certStatus(course, p = Progress.load(), tm = taskMap()) {
    const meta = COURSE_META.find((m) => m.id === course);
    const ids = courseIds(course), per = CERT_TASKS[course] || [];
    const read = ids.filter((id) => p.read[id]).length;
    const ex = readJson(course === "x" ? "cs50kz:exam" : "cs50kz:exam:" + course, {}).best;
    const exam = typeof ex === "number" && Number.isFinite(ex) ? ex : null;
    const totalT = per.reduce((n, x) => n + x, 0);
    const doneT = ids.reduce((n, id, i) => n + Math.min(tm[id] || 0, per[i] || 0), 0);
    const needT = Math.ceil(totalT * CERT_RULE.tasks - 1e-9);
    let sum = 0, taken = 0;
    ids.forEach((id) => { const q = p.quiz[id]; if (q && +q.total > 0) { sum += Math.min(1, Math.max(0, +q.best / +q.total)); taken++; } });
    const quizAvg = ids.length ? (sum / ids.length) * 100 : 0;
    const crit = {
      lectures: { cur: read, goal: ids.length, ok: ids.length > 0 && read >= ids.length },
      exam: { cur: exam, goal: CERT_RULE.exam, ok: exam != null && exam >= CERT_RULE.exam },
      tasks: { cur: doneT, goal: needT, total: totalT, pct: totalT ? Math.floor((doneT / totalT) * 100) : 0, ok: totalT > 0 && doneT >= needT },
      quiz: { cur: Math.floor(quizAvg + 1e-9), goal: CERT_RULE.quiz, taken, total: ids.length, ok: ids.length > 0 && quizAvg >= CERT_RULE.quiz - 1e-9 },
    };
    return { course, meta, crit, learning: crit.lectures.ok, verified: Object.values(crit).every((x) => x.ok) };
  }
  const verifiedCourses = () => { const p = Progress.load(), tm = taskMap(); return COURSE_META.filter((c) => !c.nocert && certStatus(c.id, p, tm).verified).map((c) => c.id); };
  // Детерминді қысқа хэш (cyrb53) -> 31 таңбалы әліпби (ұқсас таңбасыз)
  function shortHash(str, len) {
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    let n = 4294967296 * (2097151 & h2) + (h1 >>> 0);
    const ABC = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
    let out = "";
    for (let i = 0; i < len; i++) { out += ABC[n % ABC.length]; n = Math.floor(n / ABC.length); }
    return out;
  }
  const certId = (studentId, course, date) => shortHash(`${studentId}|${course}|${date}`, 10);
  const certVerifyCode = (id, e, t, q) => shortHash(`${id}|${e}|${t}|${q}`, 6);

  function achievementList() {
    const p = Progress.load();
    const read = Object.keys(p.read).filter((k) => ORDER.includes(k)).length; // CS50x лекциялары
    const readAll = Object.keys(p.read).filter((k) => p.read[k]).length;
    const readC = (id) => Object.keys(p.read).filter((k) => p.read[k] && k.startsWith(id + ":")).length;
    const perfect = Object.values(p.quiz).filter((q) => q.best === q.total).length;
    const daily = readJson("cs50kz:daily", {});
    const streak = Math.max(daily.best || 0, daily.streak || 0);
    const cards = Object.values(readJson("cs50kz:cards", {})).filter((b) => b >= 3).length;
    const mixed = readJson("cs50kz:mixed-best", 0);
    const used = readJson("cs50kz:used", {});
    const viz = Object.keys(used).filter((k) => k.startsWith("viz-")).length;
    let tasks = 0;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k.startsWith("check:")) { const a = readJson(k, []); if (a.length && a.every(Boolean)) tasks++; }
      }
    } catch (e) {}
    // AO17 CS: апта сынақтары мен қорытынды емтихан (ao17-exam.js), 3D зертхана (lab3d.js), оқу кестесі (ao17-plan.js)
    const ax = readJson("ao17cs:exam", {});
    const ao17Weeks = Object.keys(ax).filter((k) => /^w\d+$/.test(k) && ax[k] && ax[k].best >= 70).length;
    const lab3 = readJson("ao17:lab3d", {});
    const ao17Lab = Object.keys(lab3).filter((k) => Array.isArray(lab3[k]) && lab3[k].some((q) => !/:(predict|contrast)$/.test(q))).length;
    const A = (id, ico, name, desc, cur, goal) => ({ id, ico, name, desc, cur: Math.min(cur, goal), goal, done: cur >= goal });
    return [
      A("first-read", "📖", "Алғашқы қадам", "Бір лекцияны оқып шығу", readAll, 1),
      A("half", "🌗", "Жарты жол", "6 лекцияны оқу", readAll, 6),
      A("graduate", "🎓", "Курс бітті", "Барлық 12 лекцияны оқу", read, 12),
      A("perfect", "💯", "Мінсіз тест", "Бір лекция тестінен 100%", perfect, 1),
      A("scholar", "🧠", "Білгір", "5 лекция тестінен 100%", perfect, 5),
      A("streak-3", "🔥", "Үш күн қатарынан", "Күннің сұрағына 3 күн қатарынан жауап беру", streak, 3),
      A("streak-7", "🌋", "Бір апта", "7 күн қатарынан", streak, 7),
      A("cards", "🃏", "Сөз шебері", "50 терминді меңгеру", cards, 50),
      A("sniper", "🎯", "Мерген", "Аралас тестте 10/10", mixed, 10),
      A("task", "✅", "Тапсырма орындалды", "Бір тапсырманың барлық тексеруінен өту", tasks, 1),
      A("python", "🐍", "Питонист", "Python кодын іске қосу", used.python ? 1 : 0, 1),
      A("sql", "🗄", "Дерекқор шебері", "SQL сұрауын іске қосу", used.sql ? 1 : 0, 1),
      A("explorer", "📊", "Зерттеуші", "5 түрлі визуализацияны қолдану", viz, 5),
      A("debugger", "🐞", "Қате аңшысы", "«Қатені тап» тренажерінде 20 қатені табу", Object.keys(readJson("cs50kz:bugs", {})).length, 20),
      A("tracer", "🔎", "Компьютер-ми", "«Не шығарады?» тренажерінде 10 жаттығу", Object.keys(readJson("cs50kz:trace", {})).length, 10),
      A("weekly", "🏆", "Апта чемпионы", "Апталық челленджді орындау", readJson("cs50kz:weeks-won", 0), 1),
      A("check50", "✅", "check50 өтті", "Автотексерушіде бір тапсырманың барлық тестінен өту", Object.keys(readJson("cs50kz:graded", {})).length, 1),
      A("detective", "🕵️", "SQL детектив", "«Алтын домбыраның құпиясын» ашу", readJson("cs50kz:used", {}).detective ? 1 : 0, 1),
      A("exam", "📝", "Емтихан тапсырылды", "Қорытынды емтиханнан 70% жинау", (readJson("cs50kz:exam", {}).best || 0) >= 70 ? 1 : 0, 1),
      A("exam-top", "🏆", "Үздік түлек", "Қорытынды емтиханнан 90% жинау", (readJson("cs50kz:exam", {}).best || 0) >= 90 ? 1 : 0, 1),
      A("flask", "🧪", "Flask шебері", "Flask зертханасының 4 тапсырмасынан өту", Object.keys(readJson("cs50kz:flask", {})).length, 4),
      A("detective2", "🚀", "Байқоңыр детективі", "«Байқоңыр құпиясын» ашу", readJson("cs50kz:used", {}).detective2 ? 1 : 0, 1),
      A("nomad", "🐎", "Көшпенді", "Прогресті басқа құрылғыға көшіру кодын жасау", used.sync ? 1 : 0, 1),
      A("helper", "🤝", "Серіктес", "Сайтқа пікір не тапқан қатені жіберу", used.feedback ? 1 : 0, 1),
      A("webdev", "🌐", "Веб-әзірлеуші", "Homepage тексерушісінен барлық талаппен өту", readJson("cs50kz:graded", {}).homepage ? 1 : 0, 1),
      A("search", "🔍", "Іздеуші", "Сайт бойынша іздеуді қолдану", used.search ? 1 : 0, 1),
      A("owl", "🌙", "Түнгі үкі", "Түнгі режимді қосу", used.dark ? 1 : 0, 1),
      A("goal7", "🎯", "Мақсатшыл", "Күнделікті мақсатты 7 күн қатарынан орындау", goalStats().best, 7),
      A("course-python", "🐍", "CS50P түлегі", "CS50P курсының барлық 10 лекциясын оқу", readC("python"), 10),
      A("course-sql", "🗃", "CS50 SQL түлегі", "CS50 SQL курсының барлық 7 лекциясын оқу", readC("sql"), 7),
      A("course-ai", "🤖", "CS50 AI түлегі", "CS50 AI курсының барлық 7 лекциясын оқу", readC("ai"), 7),
      A("course-web", "🕸", "CS50 Web түлегі", "CS50 Web курсының барлық 9 лекциясын оқу", readC("web"), 9),
      A("course-cpp", "⚙️", "C++ түлегі", "C++ курсының барлық 8 лекциясын оқу", readC("cpp"), 8),
      A("course-java", "☕", "Java түлегі", "Java курсының барлық 8 лекциясын оқу", readC("java"), 8),
      A("course-math", "📐", "Математик", "Математика курсының барлық 154 сабағын оқу", readC("math"), 154),
      A("course-en", "🔤", "Ағылшын курсын аяқтады", "Ағылшын тілі курсының барлық 24 сабағын оқу", readC("en"), 24),
      A("builder", "🛠", "Жасаушы", "«Жобалар шеберханасында» бір жобаны аяқтау", Math.min(1, Object.keys((readJson("cs50kz:projects", {}).finished || {})).filter((k) => k !== "all").length), 1),
      A("capstone", "🏗", "Капстоун шебері", "«Жобалар шеберханасының» барлық 4 жобасын аяқтау", Object.keys((readJson("cs50kz:projects", {}).finished || {})).filter((k) => k !== "all").length, 4),
      A("verified", "🏅", "Расталған түлек", "Бірінші «Расталған білім сертификатын» алу (емтихан, тапсырмалар, тест)", verifiedCourses().length, 1),
      A("ao17-quiz", "🧩", "Апта сынағы", "AO17 CS-тің бір апта сынағынан 70% жинау", ao17Weeks, 1),
      A("ao17-weeks", "🗓", "Он екі апта", "AO17 CS-тің 12 апта сынағының бәрінен өту", ao17Weeks, 12),
      A("ao17-lab", "🔬", "3D зерттеуші", "3D зертхананың 10 сабағында тест шешу", ao17Lab, 10),
      A("ao17-final", "🎓", "AO17 CS түлегі", "AO17 CS қорытынды емтиханынан 70% жинап, сертификат алу", ax.final && ax.final.best >= 70 ? 1 : 0, 1),
      A("ao17-plan", "📅", "Жоспарлы оқушы", "AO17 CS оқу кестесін күнтізбеге қосу", used.ao17plan ? 1 : 0, 1),
      A("ao17-explain", "🗣", "Түсіндіруші", "Жаргон детекторынан 5/5 алатын түсіндірме жазу", used.ao17explain ? 1 : 0, 1),
      A("ao17-focus", "⏳", "Фокус шебері", "Фокус таймерімен 4 сессия аяқтау", readJson("ao17cs:focus", {}).total || 0, 4),
      A("ao17-journal", "📓", "Журнал жүргізуші", "Оқу журналына 7 жазба қалдыру", readJson("ao17cs:journal", []).length, 7),
      A("ao17-oyu", "🌀", "Оюшы", "Ою студиясының 4 тапсырмасын орындау", Object.keys(readJson("ao17cs:oyu", {}).done || {}).length, 4),
      A("ao17-bota", "🐫", "Керуенбасы", "Бота әлемінің 8 деңгейінен өту", Object.values(readJson("ao17cs:bota", {}).stars || {}).filter((n) => n > 0).length, 8),
      A("ao17-pred", "🔮", "Болжампаз", "«Болжап көр» бөлімінде 6 болжамды дұрыс табу", Object.values(readJson("ao17cs:bota", {}).pred || {}).filter((n) => n === 1).length, 6),
      A("polyglot", "🌍", "Көпқырлы", "Кемінде 3 түрлі курстан лекция оқу", COURSE_META.filter((c) => (c.id === "x" ? read : readC(c.id)) > 0).length, 3),
    ];
  }

  function checkAchievements() {
    const list = achievementList();
    const seen = readJson("cs50kz:ach-seen", {});
    let changed = false;
    list.filter((a) => a.done && !seen[a.id]).forEach((a, i) => {
      seen[a.id] = Date.now(); changed = true;
      setTimeout(() => toast(`🏅 Жаңа жетістік: ${a.ico} ${a.name}`), 400 + i * 700);
    });
    if (changed) {
      try { localStorage.setItem("cs50kz:ach-seen", JSON.stringify(seen)); } catch (e) {}
      renderAchievements();
    }
  }

  function renderAchievements() {
    document.querySelectorAll(".achievements").forEach((box) => {
      const list = achievementList();
      const done = list.filter((a) => a.done).length;
      if (box.classList.contains("compact")) {
        // Басты бетте ықшам: алынғандар, сосын ең жақын 3 мақсат
        const got = list.filter((a) => a.done);
        const near = list.filter((a) => !a.done).sort((a, b) => b.cur / b.goal - a.cur / a.goal).slice(0, Math.max(3, 8 - got.length));
        box.innerHTML = `<div class="ach-head"><b>Жетістіктер</b><span>${done} / ${list.length}</span></div><div class="ach-row">` +
          got.concat(near).slice(0, 8).map((a) => `<div class="ach-chip ${a.done ? "done" : ""}" title="${escapeHtml(a.name + ": " + a.desc)}"><span>${a.ico}</span><small>${escapeHtml(a.name)}</small>${a.done ? "" : `<i style="width:${(a.cur / a.goal) * 100}%"></i>`}</div>`).join("") +
          `<a class="ach-all" href="${ROOT_URL}practice.html#achievements">Барлығы →</a></div>`;
        return;
      }
      box.innerHTML = `<div class="ach-head"><b>Жетістіктер</b><span>${done} / ${list.length}</span></div><div class="ach-grid">` +
        list.map((a) => `<div class="ach ${a.done ? "done" : ""}" title="${escapeHtml(a.desc)}">
          <span class="ach-ico">${a.ico}</span><b>${escapeHtml(a.name)}</b><small>${escapeHtml(a.desc)}</small>
          ${a.done ? "" : `<span class="ach-bar"><i style="width:${(a.cur / a.goal) * 100}%"></i></span>`}</div>`).join("") + "</div>";
    });
  }

  function initAchievements() {
    // Бұрын-соңды жиналғандары үшін хабарлама шығармаймыз: тек бүгінгі жаңалары
    let was = "";
    try { was = localStorage.getItem("cs50kz:ach-seen"); } catch (e) { /* сақтау бұғатталған: жетістіктер бәрібір көрінеді */ }
    if (was === null) {
      const seen = {};
      achievementList().filter((a) => a.done).forEach((a) => (seen[a.id] = Date.now()));
      try { localStorage.setItem("cs50kz:ach-seen", JSON.stringify(seen)); } catch (e) {}
    }
    renderAchievements();
  }

  // ---------- Оқу баптаулары панелі ----------
  function initPrefs() {
    // шапкадағы «Аа» және профильдегі «Түс пен қаріп» (tools/profile_hub.py) бір панельді ашады
    const btns = document.querySelectorAll(".prefs-open, .ph-prefs");
    if (!btns.length) return;
    let panel;
    const render = () => {
      const pr = loadPrefs();
      panel.innerHTML = `
        <div class="pp-row"><span>Қаріп өлшемі</span><div class="pp-ctl"><button type="button" data-a="fs-">A−</button><b>${pr.fs}</b><button type="button" data-a="fs+">A+</button></div></div>
        <div class="pp-row"><span>Жол аралығы</span><div class="seg"><button type="button" data-lh="1.6" class="${pr.lh == 1.6 ? "on" : ""}">Тығыз</button><button type="button" data-lh="1.7" class="${pr.lh == 1.7 ? "on" : ""}">Қалыпты</button><button type="button" data-lh="1.95" class="${pr.lh == 1.95 ? "on" : ""}">Кең</button></div></div>
        <div class="pp-row"><span>Мәтін ені</span><div class="seg"><button type="button" data-cw="680" class="${pr.cw == 680 ? "on" : ""}">Тар</button><button type="button" data-cw="760" class="${pr.cw == 760 ? "on" : ""}">Қалыпты</button><button type="button" data-cw="900" class="${pr.cw == 900 ? "on" : ""}">Кең</button></div></div>
        <div class="pp-row"><span>Түс</span><div class="seg">${(() => { const d = root.dataset.theme === "dark" || (!root.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches); return `<button type="button" data-th="light" class="${d ? "" : "on"}">☀ Жарық</button><button type="button" data-th="dark" class="${d ? "on" : ""}">☾ Қараңғы</button>`; })()}</div></div>
        <label class="pp-row pp-check"><span>Анимацияны азайту</span><input type="checkbox" data-p="rm" ${pr.rm ? "checked" : ""}></label>
        <label class="pp-row pp-check"><span>Жоғары контраст</span><input type="checkbox" data-p="hc" ${pr.hc ? "checked" : ""}></label>
        <label class="pp-row pp-check"><span>Оқуға жеңіл мәтін</span><input type="checkbox" data-p="rd" ${pr.rd ? "checked" : ""}></label>
        <label class="pp-row pp-check"><span>Айқын фокус жиегі</span><input type="checkbox" data-p="fv" ${pr.fv ? "checked" : ""}></label>
        <label class="pp-row pp-check"><span>Код оқушысы батырмалары</span><input type="checkbox" data-p="cr" ${pr.cr ? "checked" : ""}></label>
        <button type="button" class="pp-reset">Әдепкі баптаулар</button>
        <a class="pp-more" href="${ROOT_URL}accessibility.html">Қолжетімділік туралы</a>`;
    };
    const save = (pr) => { try { localStorage.setItem(PREF_KEY, JSON.stringify(pr)); } catch (e) {} applyPrefs(pr); render(); };
    btns.forEach((btn) => btn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!panel) {
        panel = document.createElement("div");
        panel.className = "prefs-panel";
        panel.setAttribute("role", "dialog");
        panel.setAttribute("aria-label", "Оқу баптаулары");
        document.body.appendChild(panel);
        panel.addEventListener("click", (ev) => {
          ev.stopPropagation();
          const t = ev.target, pr = loadPrefs();
          if (t.dataset.a === "fs-") pr.fs = Math.max(14, pr.fs - 1);
          else if (t.dataset.a === "fs+") pr.fs = Math.min(23, pr.fs + 1);
          else if (t.dataset.lh) pr.lh = +t.dataset.lh;
          else if (t.dataset.cw) pr.cw = +t.dataset.cw;
          else if (t.dataset.th) {
            root.dataset.theme = t.dataset.th;
            if (t.dataset.th === "dark") mark("dark");
            try { localStorage.setItem("theme", t.dataset.th); } catch (e) {}
            const tg = document.querySelector(".theme-toggle");
            if (tg) tg.textContent = t.dataset.th === "dark" ? "☀" : "☾";
            render();
            return;
          }
          else if (t.classList.contains("pp-reset")) { save({ fs: 17, lh: 1.7, cw: 760, rm: false, hc: false, rd: false, fv: false, cr: false }); return; }
          else if (t.type === "checkbox" && t.dataset.p) pr[t.dataset.p] = t.checked;
          else return;
          save(pr);
        });
        document.addEventListener("click", () => panel.classList.remove("open"));
        document.addEventListener("keydown", (ev) => ev.key === "Escape" && panel.classList.remove("open"));
      }
      render();
      panel.classList.toggle("open");
    }));
    // профильдегі офлайн режим жолы: service worker осы браузерде тіркелген бе (main.js оны https-те тіркейді)
    const off = document.getElementById("ph-off");
    if (off && "serviceWorker" in navigator) {
      navigator.serviceWorker.getRegistration().then((r) => {
        off.textContent = r ? "Офлайн режим қосулы: негізгі беттер мен курстар желісіз де ашылады."
          : "Офлайн режим бұл браузерде әлі қосылмаған: сайт интернетпен ашылғанда өзі қосылады.";
        off.hidden = false;
      }).catch(() => {});
    }
  }

  // ---------- Прогресті мұғалімге жіберу ----------
  const ORDER = ["week-0", "week-1", "week-2", "week-3", "week-4", "week-5", "week-6", "week-7", "ai", "week-8", "week-9", "week-10"];
  function b64url(str) { return btoa(unescape(encodeURIComponent(str))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function unb64url(s) { s = s.replace(/-/g, "+").replace(/_/g, "/"); return decodeURIComponent(escape(atob(s + "===".slice((s.length + 3) % 4)))); }
  function summaryData(name) {
    const p = Progress.load();
    const daily = readJson("cs50kz:daily", {});
    // Басқа курстар: {sql: {r: "1100000", q: "5/8,,..."}}: тек қатысқан курстар (мұғалім кестесі курсты таңдап көреді)
    const cs = {};
    COURSE_META.filter((c) => c.id !== "x").forEach((c) => {
      const ids = Array.from({ length: c.total }, (_, i) => c.id + ":week-" + i);
      if (ids.some((id) => p.read[id] || p.quiz[id])) {
        cs[c.id] = { r: ids.map((id) => (p.read[id] ? 1 : 0)).join(""), q: ids.map((id) => (p.quiz[id] ? `${p.quiz[id].best}/${p.quiz[id].total}` : "")).join(",") };
      }
    });
    return {
      v: 1, n: name ?? p.name ?? "", i: profile().id,
      r: ORDER.map((id) => (p.read[id] ? 1 : 0)).join(""),
      q: ORDER.map((id) => (p.quiz[id] ? `${p.quiz[id].best}/${p.quiz[id].total}` : "")).join(","),
      t: ORDER.reduce((n, id) => n + Progress.tasksDone(id), 0),
      s: Math.max(daily.streak || 0, daily.best || 0),
      a: achievementList().filter((a) => a.done).length,
      e: readJson("cs50kz:exam", {}).best ?? null,
      d: new Date().toISOString().slice(0, 10),
      ...(Object.keys(cs).length ? { c: cs } : {}),
      // w: «Расталған білім сертификаты» алынған курстар (v - код нұсқасы, сондықтан басқа әріп)
      ...(verifiedCourses().length ? { w: verifiedCourses() } : {}),
    };
  }
  function progressCode(name) {
    return "KZ1." + b64url(JSON.stringify(summaryData(name)));
  }
  function parseCode(code) {
    const m = String(code).trim().match(/KZ1\.([A-Za-z0-9_-]+)/);
    if (!m) return null;
    try {
      const d = JSON.parse(unb64url(m[1]));
      if (!d || d.v !== 1 || typeof d.n !== "string") return null;
      // Код оқушыдан келеді: сандар мен жолдарды қатаң тексереміз
      const num = (x) => (Number.isFinite(+x) ? Math.max(0, Math.round(+x)) : 0);
      return {
        v: 1, n: d.n.slice(0, 60),
        i: /^KZ-[0-9A-Z]{4}-[0-9A-Z]{4}$/.test(d.i || "") ? d.i : null,
        r: /^[01]{0,12}$/.test(d.r) ? d.r.padEnd(12, "0") : "0".repeat(12),
        q: /^[\d/,]*$/.test(d.q || "") ? d.q : "",
        t: num(d.t), s: num(d.s), a: num(d.a),
        e: d.e == null || !Number.isFinite(+d.e) ? null : Math.min(100, num(d.e)),
        d: String(d.d || "").slice(0, 10),
        w: Array.isArray(d.w) ? COURSE_META.map((c) => c.id).filter((id) => d.w.includes(id)) : [],
      };
    } catch (e) { return null; }
  }

  function initShare() {
    document.addEventListener("click", async (e) => {
      if (!e.target.closest(".share-progress")) return;
      const p = Progress.load();
      const modal = document.createElement("div");
      modal.className = "search-modal open";
      modal.innerHTML = `<div class="search-box share-box" role="dialog" aria-modal="true" aria-label="Прогресті жіберу">
        <h3>Прогресті мұғалімге жіберу</h3>
        <p class="sql-msg">Мұғалім QR-кодты телефон камерасымен сканерлейді не кодты өзінің <a href="${ROOT_URL}teacher.html">мұғалім бетіне</a> қояды. Ешқандай тіркелу жоқ, деректер тек кодтың ішінде.</p>
        <input class="share-name" type="text" maxlength="40" placeholder="Аты-жөніңіз" value="${escapeHtml(p.name || "")}" aria-label="Аты-жөніңіз">
        <div class="share-qr"></div>
        <div class="share-code"><code></code><button type="button" class="btn gold share-copy">Көшіру</button></div>
        <button type="button" class="btn secondary share-close">Жабу</button>
      </div>`;
      document.body.appendChild(modal);
      const nameIn = modal.querySelector(".share-name");
      if (!window.qrcode) await loadScript("assets/vendor/qrcode/qrcode.js").catch(() => {});
      const update = () => {
        const name = nameIn.value.trim() || "Аты жоқ";
        const q = Progress.load(); q.name = nameIn.value.trim(); Progress.save(q);
        const code = progressCode(name);
        modal.querySelector(".share-code code").textContent = code;
        if (window.qrcode) {
          const qr = window.qrcode(0, "M");
          qr.addData(ROOT_URL + "teacher.html#add=" + code);
          qr.make();
          modal.querySelector(".share-qr").innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
        }
      };
      nameIn.addEventListener("input", update);
      update();
      modal.querySelector(".share-copy").addEventListener("click", async () => {
        try { await navigator.clipboard.writeText(modal.querySelector(".share-code code").textContent); toast("Код көшірілді ✓"); } catch (err) { toast("Көшіру мүмкін болмады"); }
      });
      const close = () => modal.remove();
      modal.querySelector(".share-close").addEventListener("click", close);
      modal.addEventListener("click", (ev) => ev.target === modal && close());
    });
  }

  // ---------- Мұғалім беті ----------
  function initTeacher() {
    const box = document.querySelector(".teacher");
    if (!box) return;
    const KEY = "cs50kz:class";
    let cls = readJson(KEY, []);
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cls)); } catch (e) {} render(); };
    const add = (text) => {
      let added = 0, bad = 0;
      String(text).split(/\s+/).filter(Boolean).forEach((tok) => {
        const d = parseCode(tok);
        if (!d) { if (/KZ1\./.test(tok)) bad++; return; }
        // Бір оқушы - бір жол: алдымен ID бойынша, ID жоқ ескі кодтарда аты бойынша
        const i = cls.findIndex((x) => (d.i && x.i) ? x.i === d.i : x.n.toLowerCase() === d.n.toLowerCase());
        if (i >= 0) cls[i] = d; else cls.push(d);
        added++;
      });
      save();
      toast(added ? `${added} оқушы қосылды/жаңартылды` : bad ? "Код қате" : "Код табылмады");
    };
    const render = () => {
      const tbody = box.querySelector("tbody");
      box.querySelector(".t-count").textContent = `${cls.length} оқушы`;
      if (!cls.length) { tbody.innerHTML = `<tr><td colspan="8" class="t-empty">Әзірге оқушы жоқ. Оқушының кодын жоғарыға қойыңыз не QR-кодын сканерлеңіз.</td></tr>`; return; }
      const rows = cls.slice().sort((a, b) => b.r.split("1").length - a.r.split("1").length);
      tbody.innerHTML = rows.map((d) => {
        const read = (d.r.match(/1/g) || []).length;
        const qs = d.q.split(",").filter(Boolean).map((x) => x.split("/").map(Number));
        const qpct = qs.length ? Math.round((qs.reduce((n, x) => n + x[0], 0) / qs.reduce((n, x) => n + x[1], 0)) * 100) + "%" : "-";
        return `<tr><td><b>${escapeHtml(d.n)}</b>${d.i ? `<small class="t-id">${d.i}</small>` : ""}</td>
          <td><div class="t-cells">${d.r.split("").map((c, i) => `<i class="${c === "1" ? "on" : ""}" title="${ORDER[i]}"></i>`).join("")}</div><small>${read}/12</small></td>
          <td>${qpct}</td><td>${d.t}</td><td>🔥 ${d.s}</td><td>🏅 ${d.a}</td><td>${d.e != null ? `<b class="${d.e >= 70 ? "t-pass" : ""}">${d.e}%</b>` : "-"}${(d.w || []).length ? `<small class="t-verified" title="Расталған білім сертификаты">🏅 Расталған: ${d.w.map((id) => escapeHtml((COURSE_META.find((c) => c.id === id) || {}).name || id)).join(", ")}</small>` : ""}</td><td><small>${escapeHtml(d.d)}</small> <button type="button" class="t-del" data-n="${escapeHtml(d.n)}" data-i="${d.i || ""}" aria-label="Өшіру">✕</button></td></tr>`;
      }).join("");
    };
    box.querySelector(".t-add").addEventListener("click", () => { add(box.querySelector(".t-input").value); box.querySelector(".t-input").value = ""; });
    box.addEventListener("click", (e) => {
      if (e.target.classList.contains("t-del")) {
        const { n, i } = e.target.dataset;
        cls = cls.filter((x) => (i ? x.i !== i : x.n !== n)); save();
      }
    });
    box.querySelector(".t-csv").addEventListener("click", () => {
      const head = ["Аты", "ID", ...ORDER, "Тест", "Тапсырма", "Стрик", "Жетістік", "Емтихан", "Расталған", "Күні"];
      const lines = [head.join(",")].concat(cls.map((d) => [JSON.stringify(d.n), d.i || "", ...d.r.split(""), JSON.stringify(d.q), d.t, d.s, d.a, d.e ?? "", (d.w || []).join(" "), d.d].join(",")));
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob(["﻿" + lines.join("\n")], { type: "text/csv" }));
      a.download = "cs50kz-synyp.csv";
      a.click();
    });
    box.querySelector(".t-clear").addEventListener("click", () => { if (confirm("Бүкіл сынып тізімін өшіру керек пе?")) { cls = []; save(); } });
    const m = location.hash.match(/add=(KZ1\.[A-Za-z0-9_-]+)/);
    if (m) { add(m[1]); history.replaceState(null, "", location.pathname); }
    render();
  }

  // ---------- Бота ----------
  function greeting(read, total, name) {
    const h = new Date().getHours();
    const hi = h < 5 ? "Түн жарымы болды" : h < 12 ? "Қайырлы таң" : h < 18 ? "Қайырлы күн" : "Қайырлы кеш";
    const who = name ? ", " + escapeHtml(name.split(" ")[0]) : "";
    if (!read) return `${hi}${who}! Курсты бірге бастайық па?`;
    if (read === total) return `${hi}${who}! Сіз бүкіл курсты бітірдіңіз! 🎓`;
    if (read >= total / 2) return `${hi}${who}! Жартысынан астын өттіңіз, тоқтамаңыз!`;
    return `${hi}${who}! Жақсы бастадыңыз, жалғастырайық!`;
  }

  const BOTA_TIPS = [
    "Тапсырманы бастамас бұрын, оны қағазға псевдокод ретінде жазып көріңіз.",
    "Код жұмыс істемесе, резеңке үйрекке (не маған!) түсіндіріп көріңіз: қате көбіне сөйлеп тұрғанда табылады.",
    "Компилятордың бірінші қате хабарламасынан бастаңыз: қалғандары көбіне соның салдары.",
    "printf пен print - ең қарапайым әрі ең күшті дебаггер. Айнымалының мәнін басып шығарыңыз!",
    "Шешімді көшірмеңіз: 30 минут өзіңіз ойлансаңыз, ол 3 сағат оқығаннан пайдалы.",
    "Әр функция бір ғана іс істесін. Функция ұзын болса, оны бөліңіз.",
    "Шаршасаңыз, демалыңыз. Миыңыз мәселені ұйықтап жатқанда да шешеді.",
    "Айнымалыға түсінікті ат беріңіз: x емес, height немесе coins.",
    "check50-ге дейін өзіңіз тексеріңіз: шеткі жағдайларды (0, теріс сан, бос жол) ұмытпаңыз.",
    "Флэш-карточкалармен күніне 10 минут терминдерді қайталаңыз: аз-аздан, бірақ күнде.",
    "Қиналсаңыз, «Кеңес» бөлімін ашыңыз, шешімді тек соңында қараңыз.",
    "Код - адамдарға арналған мәтін, компьютер оны тек орындайды. Әдемі жазыңыз!",
  ];

  function botaSay(text, mood = "happy", opts) {
    // Математика беттерінде көмекші ӨЗІ шықпайды: тек «Көмекші» батырмасын басқанда (opts.manual)
    if (COURSE === "math" && !(opts && opts.manual)) return;
    const old = document.querySelector(".bota-pop");
    if (old) old.remove();
    const b = document.createElement("div");
    b.className = "bota-pop" + (opts && opts.manual ? " math-help-pop" : "");
    if (opts && opts.manual) b.setAttribute("role", "status");
    b.innerHTML = `<img src="${ROOT_URL}assets/img/seal.svg" alt="" width="64" height="64"><p>${escapeHtml(text)}</p><button type="button" aria-label="Жабу">✕</button>`;
    document.body.appendChild(b);
    requestAnimationFrame(() => b.classList.add("show"));
    const close = () => { b.classList.remove("show"); setTimeout(() => b.remove(), 300); };
    b.querySelector("button").addEventListener("click", close);
    setTimeout(close, opts && opts.manual ? 20000 : 6500);
  }

  // ---------- Математика: «Көмекші» батырмасы (көмекші өзі шықпайды, тек басқанда) ----------
  const MATH_HELP = {
    lesson: ["Осы сабақта: «{h}». Алдымен интуицияны оқыңыз, қорытып шығаруды жауып қойып өзіңіз қайталап көріңіз.",
      "Есептерде алдымен өзіңіз шешіп көріңіз. Қиын болса, «Кеңес» және «Келесі қадам» батырмаларын біртіндеп ашыңыз.",
      "Формуланы жаттамаңыз: оның шартын және қайдан шыққанын түсініңіз. Жиі қателер бөлімін міндетті оқыңыз.",
      "Қажет ұғым ұмыт болса, «Қысқаша еске салу» бөліміне оралыңыз: ол сабақтың өзінде жазылған."],
    index: ["Пәнді таңдаңыз: пәндер бір-біріне байланбайды, кез келгенін ашып оқи беруге болады.",
      "Жоғарыдағы мазмұннан пәнге тез өтуге болады. Әр пәнде сабақтарды 1, 2, 3 ретімен оқыған ыңғайлы."],
    formulas: ["Пәнді таңдап немесе іздеу жолына сөз жазып, керек формуланы табыңыз. Әр формуланың шарты мен сабағына сілтеме бар."],
    glossary: ["Терминді іздеңіз: қазақша да, ағылшынша да жұмыс істейді. Анықтаманың жанында қай сабақта түсіндірілгені көрсетілген."],
    practice: ["Пәнді және қиындықты таңдап, «Серияны бастау» батырмасын басыңыз. Әр сайын сандар өзгереді.", "Қате болса, жауабын көрмей тұрып қайта ойланыңыз: кеңес пен қадамдық шешім өз қалауыңызбен ашылады."],
  };
  function initMathHelper() {
    if (COURSE !== "math" || document.querySelector(".math-help-btn")) return;
    const kind = PAGE ? "lesson" : (location.pathname.match(/\/(formulas|glossary|practice)\.html$/) || [])[1] || "index";
    const btn = document.createElement("button");
    btn.type = "button"; btn.className = "math-help-btn";
    btn.setAttribute("aria-label", "Көмекші");
    btn.innerHTML = '<span aria-hidden="true">💡</span><b>Көмекші</b>';
    let n = 0;
    btn.addEventListener("click", () => {
      const open = document.querySelector(".math-help-pop");
      const list = MATH_HELP[kind];
      if (open && n >= list.length) { open.remove(); n = 0; return; }
      const h1 = (document.querySelector("h1") || {}).textContent || "";
      botaSay(list[n % list.length].replace("{h}", h1.trim()), "think", { manual: true });
      n++;
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") { const o = document.querySelector(".math-help-pop"); if (o) o.remove(); } });
    document.body.appendChild(btn);
  }

  // ---------- Апталық челлендж: санағыштар ----------
  function weekId(d = new Date()) {
    // ISO апта нөмірі
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const day = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - day);
    const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
    return t.getUTCFullYear() + "-W" + Math.ceil(((t - y0) / 86400000 + 1) / 7);
  }
  // Белсенділік күнтізбесі: күн сайын неше әрекет жасалды (лекция, тест, тапсырма, жаттықтырушы…)
  function dayKey(d = new Date()) { return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10); }
  function logDay(n = 1) {
    const days = readJson("cs50kz:days", {});
    const t = dayKey();
    const before = days[t] || 0;
    days[t] = before + n;
    const keys = Object.keys(days).sort();
    while (keys.length > 400) delete days[keys.shift()];
    try { localStorage.setItem("cs50kz:days", JSON.stringify(days)); } catch (e) {}
    const goal = goalOf();
    if (before < goal && days[t] >= goal) {
      // Бота басқа нәрсе айтып тұрса (мысалы, тапсырма сөзі), соны жаппай күтеміз
      const say = (tries = 0) => {
        if (document.querySelector(".bota-pop") && tries < 6) return setTimeout(() => say(tries + 1), 2500);
        celebrate();
        const g = goalStats();
        botaSay(`🎯 Бүгінгі мақсат орындалды! ${g.streak > 1 ? g.streak + " күн қатарынан - " : ""}Ертең де келіңіз, жалғастырамыз.`, "wow");
        checkAchievements();
      };
      setTimeout(say, 900);
    }
    document.dispatchEvent(new CustomEvent("cs50kz:day"));
  }
  // Күнделікті мақсат: күніне неше әрекет (әдепкі 3)
  // (функция - const болса, бет ерте жүктелгенде TDZ қатесі шығуы мүмкін)
  function goalChoices() { return [1, 3, 5, 10]; }
  function goalOf() { const g = +readJson("cs50kz:goal", 3); return goalChoices().includes(g) ? g : 3; }
  function goalStats() {
    const days = readJson("cs50kz:days", {}), goal = goalOf();
    const ok = (k) => (+days[k] || 0) >= goal;
    const d = new Date();
    const today = +days[dayKey(d)] || 0;
    let streak = 0;
    if (!ok(dayKey(d))) d.setDate(d.getDate() - 1);
    while (ok(dayKey(d))) { streak++; d.setDate(d.getDate() - 1); }
    let best = 0, run = 0, prev = null;
    Object.keys(days).sort().forEach((k) => {
      const t = new Date(k + "T12:00:00");
      run = ok(k) ? (prev && Math.round((t - prev) / 86_400_000) === 1 && run ? run + 1 : 1) : 0;
      best = Math.max(best, run); prev = t;
    });
    return { goal, today, streak, best: Math.max(best, streak) };
  }
  function weekBump(key, n = 1) {
    logDay(n);
    const w = readJson("cs50kz:week", {});
    const id = weekId();
    const cur = w.id === id ? w : { id, read: 0, cards: 0, trainer: 0, daily: 0, done: false };
    cur[key] = (cur[key] || 0) + n;
    try { localStorage.setItem("cs50kz:week", JSON.stringify(cur)); } catch (e) {}
    document.dispatchEvent(new CustomEvent("cs50kz:week"));
  }
  window.CS50KZ_weekId = weekId;
})();
