/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
   AO17 бір кабинет: кабинет беттерінің (profile.html, academy/study.html, yurt.html, student.html) ортақ басы.
     * Кабинет қойындылары: төрт бет бір кабинеттің бөлімдері сияқты бір қатардан ашылады.
     * «Келесі қадам»: оқушының бүкіл сайттағы ізінен бір негізгі әрекет және ең көбі екі қосымша әрекет.
       Реті: мерзімі өткен/жақын мектеп тапсырмасы, бүгін қайталайтын дағдылар мен карточкалар, басталған сабақ не курсты жалғастыру
       (қанаты көтеріліп, тесті қалған сабақ бірден тестке апарады), бүгінгі мақсат пен серия, соңғы аптадағы қателер, ештеңе басталмаса - бастау.
   student.html-де (data-ao-next-plan="off") тек қойындылар: тапсырмалар мен мерзімдерді мектеп кабинетінің өзі көрсетеді.
   Дерек тек осы құрылғыда (localStorage), ешқайда жіберілмейді. Бетте [data-ao-next] болса, main.js осы файлды жүктейді.
   plan(signals) - DOM-сыз таза функция (tests/academy/next.test.js): module.exports. */
(function (root) {
  "use strict";
  var HAS_DOM = typeof document !== "undefined" && typeof window !== "undefined";
  var DAY = 86400000;

  function obj(v) { return v && typeof v === "object" && !Array.isArray(v) ? v : {}; }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function plural(n, w) { return n + " " + w; }
  function inDays(t, now) {
    var d = Math.ceil((t - now) / DAY);
    return d < 0 ? "мерзімі өтті" : d === 0 ? "бүгін" : d === 1 ? "ертең" : d + " күннен кейін";
  }

  /** signals: { now, assignments: [{title, due, href, done}], reviews: {n, title, href}, cards: {n, name, href, more}, courses: [{name, label, href, pct, at}],
      lesson: {id, t, kk, wings, begun, href, quiz, at}, today, goal, streak, mistakes, active } -> [{id, title, why, href, cta}] (ең көбі 3).
      cards - бүгін қайталайтын карточкалар (n - href ашатын беттегі саны, more - басқа сабақтардағысы), lesson.quiz - беттегі тесттің зәкірі ("" - тесті жоқ), lesson - академиядағы басталған не келесі сабақ (екеуін де ao-wings-me.js есептейді). */
  function plan(s) {
    s = s || {};
    var now = s.now || Date.now(), out = [];
    var open = arr(s.assignments).filter(function (a) { return a && !a.done && a.due; }).sort(function (a, b) { return a.due - b.due; });
    var urgent = open.filter(function (a) { return a.due - now < 2 * DAY; });
    if (urgent.length) {
      var a = urgent[0], late = a.due < now;
      out.push({ id: "assign", title: a.title, why: (late ? "Мұғалім берген тапсырманың мерзімі өтті." : "Мұғалім берген тапсырма " + inDays(a.due, now) + " бітеді.") + (urgent.length > 1 ? " Тағы " + (urgent.length - 1) + " тапсырма күтіп тұр." : ""), href: a.href || "student.html", cta: late ? "Қазір орындау" : "Тапсырмаға өту" });
    }
    // қайталау: дағдылар (IELTS, SAT) мен академия карточкалары; көбі бірінші тұрады, екіншісі «жалғастырудан» кейін
    var rv = obj(s.reviews), cd = obj(s.cards), again = [];
    if (rv.n > 0) again.push({ n: rv.n, id: "review", title: rv.n === 1 ? "Бір дағдыны қайталау" : plural(rv.n, "дағдыны қайталау"), why: "Аралықпен қайталау уақыты келді" + (rv.title ? ": " + rv.title : "") + ". Қайталау есте ұзақ сақтайды.", href: rv.href || "academy/study.html#st-review", cta: "Қайталау" });
    if (cd.n > 0) again.push({ n: cd.n, id: "cards", title: plural(cd.n, "карточканы қайталау"), why: (cd.name ? cd.name + ": " : "") + "бүгін қайталайтын күні келді." + (cd.more > 0 ? " Басқа сабақтарда тағы " + cd.more + " карточка күтіп тұр." : ""), href: cd.href || "academies.html", cta: "Карточкаларды ашу" });
    again.sort(function (a, b) { return b.n - a.n; });
    if (again[0]) out.push(again[0]);
    // жалғастыру: академиядағы сабақ пен курс; соңғы ашылғаны бірінші
    var cs = arr(s.courses).filter(function (c) { return c && c.href; }), go = [], L = obj(s.lesson);
    if (cs.length) {
      var c = cs[0];
      go.push({ at: +c.at || 0, id: "continue", title: c.name + ": " + c.label, why: "Курстың " + (c.pct || 0) + "%-ы өтілді. Тоқтаған жеріңнен жалғастыр.", href: c.href, cta: "Жалғастыру" });
    }
    if (L.href) {
      var w = +L.wings || 0, name = "«" + L.t + "»", at = +L.at || 0;
      if (L.begun && w >= 3 && L.quiz !== "") go.push({ at: at, id: "test", title: name + ": " + w + " қанат көтерілді, шаңырақ қалды", why: L.kk + ". Сабақ тестін тапсырсаң, үйдің төбесі орнына қонады.", href: L.href + (L.quiz || "#quiz"), cta: "Тестке өту" });
      else if (L.begun) go.push({ at: at, id: "lesson", title: name + " сабағын жалғастыру", why: L.kk + ". " + (w ? w + " қанат көтерілді, келесісін өзің таңда." : "Сабақ басталған, тесті әлі тапсырылмаған."), href: L.href, cta: "Жалғастыру" });
      else go.push({ at: at, id: "lesson", title: "Келесі сабақ: " + name, why: L.kk + ". Алдыңғы сабағың өтілген.", href: L.href, cta: "Сабақты ашу" });
    }
    go.sort(function (a, b) { return b.at - a.at; });
    if (go[0]) out.push(go[0]);
    if (again[1]) out.push(again[1]);
    var goal = s.goal || 3, today = s.today || 0;
    if (s.active && today < goal) {
      var left = goal - today;
      out.push({ id: "goal", title: "Бүгінгі мақсат: тағы " + left + " әрекет", why: s.streak > 0 ? "Бүгін мақсатқа жетсең, " + (s.streak + 1) + " күндік серия жалғасады." : "Күн сайынғы аз қадам ұзақ серияға айналады.", href: "practice.html", cta: "Жылдам жаттығу" });
    }
    if (go[1]) out.push(go[1]);
    if (s.mistakes > 0) out.push({ id: "mistakes", title: "Қателер дәптері: " + s.mistakes, why: "Соңғы аптадағы қателерді қайта қарасаң, олар қайталанбайды.", href: "academy/study.html#st-notebook", cta: "Қарау" });
    if (!s.active && !out.length) {
      out.push({ id: "start", title: "Бірінші сабақ: «Мәселеден бастау»", why: "Бизнес мектебінің алғашқы сабағы. Фильмнен, комикстен не ойыннан баста: реті өз еркіңде.", href: "academy/business/b01.html", cta: "Сабақты бастау" });
      out.push({ id: "lecture", title: "Немесе бағдарламалаудан баста", why: "CS50x-тің бірінші лекциясы: екілік жүйе мен Scratch.", href: "lectures/week-0.html", cta: "0-апта" });
    }
    return out.slice(0, 3).map(function (x) { return { id: x.id, title: x.title, why: x.why, href: x.href, cta: x.cta }; });
  }

  // ------------------------------------------------------------------ осы құрылғыдағы дерек
  function J(get, k, d) { try { var v = JSON.parse(get(k)); return v == null ? d : v; } catch (e) { return d; } }
  function dayKey(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function goalStats(get, now) {
    var days = obj(J(get, "cs50kz:days", {})), goal = +J(get, "cs50kz:goal", 3);
    if ([1, 3, 5, 10].indexOf(goal) < 0) goal = 3;
    var ok = function (k) { return (+days[k] || 0) >= goal; }, d = new Date(now), today = +days[dayKey(d)] || 0, streak = 0;
    if (!ok(dayKey(d))) d.setDate(d.getDate() - 1);
    while (ok(dayKey(d))) { streak++; d.setDate(d.getDate() - 1); }
    return { goal: goal, today: today, streak: streak, active: Object.keys(days).length > 0 };
  }
  /** AO17Me.read() нәтижесінен екі белгі: бүгінгі карточка және академиядағы сабақ (басталғаны, болмаса соңғы академияның келесісі). */
  function academies(R) {
    var out = { cards: {}, lesson: {}, active: false, course: 0 };
    if (!R || !R.started) return out;
    var A = R.started.filter(function (a) { return a.type !== "course"; }), due = R.started.filter(function (a) { return a.due > 0; }).sort(function (a, b) { return b.dueN - a.dueN; });
    out.active = A.length > 0;
    out.course = Math.max.apply(null, [0].concat(R.started.filter(function (a) { return a.type === "course"; }).map(function (a) { return a.last; })));
    if (due.length) out.cards = { n: due[0].dueN, name: due[0].kk, href: due[0].dueHref, more: R.due - due[0].dueN };
    var begun = A.filter(function (a) { return a.cur && a.cur.kind === "begun"; }).sort(function (a, b) { return b.cur.at - a.cur.at; })[0], x = begun || A.filter(function (a) { return a.cur; })[0];
    if (x) out.lesson = { id: x.cur.id, t: x.cur.t, kk: x.kk, wings: x.cur.w.length, begun: !!begun, href: x.cur.href, quiz: x.type === "skill" ? "#quiz" : x.type === "cs" ? "#s-l" : "", at: begun ? x.cur.at : x.last };
    return out;
  }
  /** getItem - localStorage.getItem сияқты; courses - CS50KZ.courseRows() (бетте ғана); assignments - бар болса; me - AO17Me.read() нәтижесі (бар болса). */
  function collect(get, opts) {
    opts = opts || {};
    var now = opts.now || Date.now(), g = goalStats(get, now), ac = academies(opts.me);
    var T = obj(J(get, "ao17:tutor:v1", {})), review = obj(T.review), skills = obj(T.skills);
    var due = Object.keys(review).map(function (k) { return review[k]; }).filter(function (r) { return r && r.due && r.due <= now; }).sort(function (a, b) { return a.due - b.due; });
    var first = due.length ? obj(skills[due[0].skill]) : {};
    var mistakes = arr(T.mistakes).filter(function (m) { return m && m.t > now - 7 * DAY; }).length;
    var courses = arr(opts.courses).filter(function (r) { return r.started && !r.done && r.href; })
      .map(function (r) { return { name: r.c ? r.c.name : r.name, label: r.label, href: r.href, pct: r.pct, at: ac.course }; });
    return {
      now: now, goal: g.goal, today: g.today, streak: g.streak, active: g.active || courses.length > 0 || ac.active || Object.keys(skills).length > 0,
      reviews: { n: due.length, title: first.title || "", href: first.url ? "academy/" + first.url : "" },
      cards: ac.cards, lesson: ac.lesson,
      mistakes: mistakes, courses: courses, assignments: arr(opts.assignments)
    };
  }

  // ------------------------------------------------------------------ бет
  var TABS = [["profile.html", "Кабинет"], ["academy/study.html", "Менің оқуым"], ["yurt.html", "Шаңырақ"], ["student.html", "Мектеп кабинеті"]];
  var CSS = [
    ".nx-tabs{display:flex;flex-wrap:wrap;gap:4px;margin:0 0 18px;padding:4px;border:1px solid var(--border);border-radius:var(--radius,16px);background:var(--surface);width:fit-content;max-width:100%}",
    ".nx-tabs a{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 16px;border-radius:12px;font-size:.95rem;font-weight:600;color:var(--muted);text-decoration:none}",
    ".nx-tabs a:hover{color:var(--text);background:var(--bg)}",
    ".nx-tabs a[aria-current=page]{color:var(--on-accent);background:var(--accent)}",
    ".nx{margin:0 0 28px;padding:22px 24px;border:1px solid var(--border);border-radius:var(--radius,16px);background:var(--surface)}",
    ".content .nx h2{margin:0 0 4px;font:600 .9rem/1.4 var(--font,Inter,sans-serif);color:var(--gold-text)}",
    ".nx-main{display:flex;align-items:center;justify-content:space-between;gap:14px 24px}",
    ".nx-main>div{min-width:0}.nx-main .btn{flex:none;min-height:44px}",
    ".nx-main b{display:block;font:700 1.35rem/1.25 var(--display);color:var(--text)}",
    ".nx-main p,.nx-more p{margin:4px 0 0;color:var(--muted);font-size:.95rem;line-height:1.45}",
    ".content .nx-more{list-style:none;margin:18px 0 0;padding:6px 0 0;border-top:1px solid var(--border);display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:0 28px}",
    ".nx-more li{margin:0;padding:6px 0}",
    ".nx-more a{display:inline-flex;align-items:center;min-height:44px;padding:8px 0;box-sizing:border-box;font-weight:600;line-height:1.4}.nx-more p{margin:-5px 0 4px;font-size:.9rem}",
    "@media (max-width:620px){.nx{padding:18px}.nx-main{flex-direction:column;align-items:stretch}.nx-main .btn{justify-content:center;text-align:center}.nx-tabs{display:grid;grid-template-columns:1fr 1fr;width:auto}.nx-tabs a{padding:0 8px;text-align:center}}"
  ].join("");

  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (ch) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]; }); }
  function here(rootUrl) {
    var p = location.href.split(/[?#]/)[0];
    for (var i = 0; i < TABS.length; i++) if (p === rootUrl + TABS[i][0]) return TABS[i][0];
    return "";
  }
  function render(el, steps, rootUrl) {
    if (!document.getElementById("ao-next-css")) { var st = document.createElement("style"); st.id = "ao-next-css"; st.textContent = CSS; document.head.appendChild(st); }
    var cur = here(rootUrl), html = "";
    if (!el.hasAttribute("data-ao-next-notabs")) {
      html += '<nav class="nx-tabs" aria-label="Кабинет бөлімдері">' + TABS.map(function (t) {
        return '<a href="' + esc(rootUrl + t[0]) + '"' + (t[0] === cur ? ' aria-current="page"' : "") + ">" + t[1] + "</a>";
      }).join("") + "</nav>";
    }
    if (steps.length) {
      var m = steps[0];
      html += '<section class="nx" aria-labelledby="nx-h" data-ao-next-first="' + esc(m.id) + '"><h2 id="nx-h">Келесі қадам</h2>' +
        '<div class="nx-main"><div><b>' + esc(m.title) + "</b><p>" + esc(m.why) + '</p></div><a class="btn gold" href="' + esc(rootUrl + m.href) + '">' + esc(m.cta) + "</a></div>" +
        (steps.length > 1 ? '<ul class="nx-more">' + steps.slice(1).map(function (s) {
          return '<li data-ao-next-step="' + esc(s.id) + '"><a href="' + esc(rootUrl + s.href) + '">' + esc(s.title) + "</a><p>" + esc(s.why) + "</p></li>";
        }).join("") + "</ul>" : "") + "</section>";
    }
    el.innerHTML = html;
  }
  function init() {
    var el = document.querySelector("[data-ao-next]"), K = window.CS50KZ;
    if (!el || !K) return;
    var get = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
    // Мектеп кабинетінде (student.html) тапсырмалар мен мерзімдерді кабинеттің өзі көрсетеді: мұнда тек қойындылар
    var steps = el.getAttribute("data-ao-next-plan") === "off" ? [] : plan(collect(get, { courses: K.courseRows ? K.courseRows() : [], me: window.AO17Me && window.AO_CATALOG ? window.AO17Me.local() : null }));
    render(el, steps, K.ROOT_URL);
  }

  var API = { plan: plan, collect: collect, init: init };
  if (HAS_DOM) { root.AO17Next = API; if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
    document.addEventListener("ao17:me", init); }
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof window !== "undefined" ? window : this);
