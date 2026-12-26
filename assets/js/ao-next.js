/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
   AO17 бір кабинет: кабинет беттерінің (profile.html, academy/study.html, yurt.html, student.html) ортақ басы.
     * Кабинет қойындылары: төрт бет бір кабинеттің бөлімдері сияқты бір қатардан ашылады.
     * «Келесі қадам»: оқушының бүкіл сайттағы ізінен бір негізгі әрекет және ең көбі екі қосымша әрекет.
       Реті: мерзімі өткен/жақын мектеп тапсырмасы, бүгін қайталайтын дағдылар, басталған курсты жалғастыру,
       бүгінгі мақсат пен серияны сақтау, соңғы аптадағы қателер, ештеңе басталмаса - бастау.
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

  /** signals: { now, assignments: [{title, due, href, done}], reviews: {n, title, href}, courses: [{name, label, href, pct}],
      today, goal, streak, mistakes, active } -> [{id, title, why, href, cta}] (ең көбі 3). */
  function plan(s) {
    s = s || {};
    var now = s.now || Date.now(), out = [];
    var open = arr(s.assignments).filter(function (a) { return a && !a.done && a.due; }).sort(function (a, b) { return a.due - b.due; });
    var urgent = open.filter(function (a) { return a.due - now < 2 * DAY; });
    if (urgent.length) {
      var a = urgent[0], late = a.due < now;
      out.push({ id: "assign", title: a.title, why: (late ? "Мұғалім берген тапсырманың мерзімі өтті." : "Мұғалім берген тапсырма " + inDays(a.due, now) + " бітеді.") + (urgent.length > 1 ? " Тағы " + (urgent.length - 1) + " тапсырма күтіп тұр." : ""), href: a.href || "student.html", cta: late ? "Қазір орындау" : "Тапсырмаға өту" });
    }
    var rv = obj(s.reviews);
    if (rv.n > 0) out.push({ id: "review", title: rv.n === 1 ? "Бір дағдыны қайталау" : plural(rv.n, "дағдыны қайталау"), why: "Аралықпен қайталау уақыты келді" + (rv.title ? ": " + rv.title : "") + ". Қайталау есте ұзақ сақтайды.", href: rv.href || "academy/study.html#st-review", cta: "Қайталау" });
    var cs = arr(s.courses).filter(function (c) { return c && c.href; });
    if (cs.length) {
      var c = cs[0];
      out.push({ id: "continue", title: c.name + ": " + c.label, why: "Курстың " + (c.pct || 0) + "%-ы өтілді. Тоқтаған жеріңізден жалғастырыңыз.", href: c.href, cta: "Жалғастыру" });
    }
    var goal = s.goal || 3, today = s.today || 0;
    if (s.active && today < goal) {
      var left = goal - today;
      out.push({ id: "goal", title: "Бүгінгі мақсат: тағы " + left + " әрекет", why: s.streak > 0 ? "Бүгін мақсатқа жетсеңіз, " + (s.streak + 1) + " күндік серия жалғасады." : "Күн сайынғы аз қадам ұзақ серияға айналады.", href: "practice.html", cta: "Жылдам жаттығу" });
    }
    if (s.mistakes > 0) out.push({ id: "mistakes", title: "Қателер дәптері: " + s.mistakes, why: "Соңғы аптадағы қателерді қайта қарау оларды қайталамауға көмектеседі.", href: "academy/study.html#st-notebook", cta: "Қарау" });
    if (!s.active && !out.length) {
      out.push({ id: "start", title: "Оқуды бастау", why: "Әлі бірде-бір сабақ басталмаған. Бағытыңызды таңдап, бірінші сабақтан бастаңыз.", href: "academies.html", cta: "Бағыт таңдау" });
      out.push({ id: "lecture", title: "Бағдарламалаудан бастау", why: "CS50x-тің бірінші лекциясы: екілік жүйе мен Scratch.", href: "lectures/week-0.html", cta: "0-апта" });
    }
    return out.slice(0, 3);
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
  /** getItem - localStorage.getItem сияқты; courses - CS50KZ.courseRows() (бетте ғана); assignments - бар болса. */
  function collect(get, opts) {
    opts = opts || {};
    var now = opts.now || Date.now(), g = goalStats(get, now);
    var T = obj(J(get, "ao17:tutor:v1", {})), review = obj(T.review), skills = obj(T.skills);
    var due = Object.keys(review).map(function (k) { return review[k]; }).filter(function (r) { return r && r.due && r.due <= now; }).sort(function (a, b) { return a.due - b.due; });
    var first = due.length ? obj(skills[due[0].skill]) : {};
    var mistakes = arr(T.mistakes).filter(function (m) { return m && m.t > now - 7 * DAY; }).length;
    var courses = arr(opts.courses).filter(function (r) { return r.started && !r.done && r.href; })
      .map(function (r) { return { name: r.c ? r.c.name : r.name, label: r.label, href: r.href, pct: r.pct }; });
    return {
      now: now, goal: g.goal, today: g.today, streak: g.streak, active: g.active || courses.length > 0 || Object.keys(skills).length > 0,
      reviews: { n: due.length, title: first.title || "", href: first.url ? "academy/" + first.url : "" },
      mistakes: mistakes, courses: courses, assignments: arr(opts.assignments)
    };
  }

  // ------------------------------------------------------------------ бет
  var TABS = [["profile.html", "Кабинет"], ["academy/study.html", "Менің оқуым"], ["yurt.html", "Шаңырақ"], ["student.html", "Мектеп кабинеті"]];
  var CSS = [
    ".nx-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 16px;padding:4px;border:1px solid var(--border,#e4dfd0);border-radius:999px;background:var(--surface,#fff);width:fit-content;max-width:100%}",
    ".nx-tabs a{padding:7px 14px;border-radius:999px;font-size:.9rem;font-weight:600;color:var(--muted,#56627a);text-decoration:none}",
    ".nx-tabs a:hover{color:var(--text,#14213d);background:var(--bg,#f7f5ef)}",
    ".nx-tabs a[aria-current=page]{color:var(--on-accent,#fff);background:var(--accent,#00718a)}",
    ".nx{margin:0 0 24px;padding:18px 20px;border:1px solid var(--border,#e4dfd0);border-left:4px solid var(--gold,#f2b705);border-radius:var(--radius,16px);background:var(--surface,#fff);box-shadow:var(--shadow,none)}",
    ".nx h2{margin:0 0 10px;font-size:1.05rem}",
    ".nx-main{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px}",
    ".nx-main b{display:block;font-size:1.15rem;color:var(--text,#14213d)}",
    ".nx-main p,.nx-more p{margin:2px 0 0;color:var(--muted,#56627a);font-size:.92rem}",
    ".nx-more{list-style:none;margin:14px 0 0;padding:12px 0 0;border-top:1px solid var(--border,#e4dfd0);display:grid;gap:10px}",
    ".nx-more a{font-weight:600}",
    "@media (max-width:560px){.nx-tabs{border-radius:16px}}"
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
        '<div class="nx-main"><div><b>' + esc(m.title) + "</b><p>" + esc(m.why) + '</p></div><a class="btn gold" href="' + esc(rootUrl + m.href) + '">' + esc(m.cta) + " →</a></div>" +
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
    var steps = el.getAttribute("data-ao-next-plan") === "off" ? [] : plan(collect(get, { courses: K.courseRows ? K.courseRows() : [] }));
    render(el, steps, K.ROOT_URL);
  }

  var API = { plan: plan, collect: collect, init: init };
  if (HAS_DOM) { root.AO17Next = API; if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init(); }
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof window !== "undefined" ? window : this);
