/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* Басты бет (index.html, tools/home_hub.py hub_html, assets/css/ao-wings-home.css). Бет JavaScript-сіз де толық оқылады; бұл файл:
     1) киіз үй мен форматтардың қойындыларын байланыстырады: қабырғаны таңдасаң, астындағы үлгі сол форматқа ауысады;
     2) үлгінің шағын әрекеттері: аудио мен мәтіні, сөйлемді ережемен тексеру, «рас-жалған», карточка;
     3) прогресі бар оқушыға «Жалғастыру» жолағы: келесі қадам (assets/js/ao-next.js, кабинетпен бір ереже), бүгінгі мақсат, қатарынан күн, қалған қанаттар.
   Дерек тек осы құрылғыдағы localStorage-тан оқылады, мұнда ештеңе жазылмайды. Есептейтін файлдар (ao-catalog.js, ao-wings-me.js, ao-next.js)
   бірдеңе оқылған болса ғана жүктеледі. Лекциялардағы прогресті main.js myCourses() .my-courses-қа салады. */
(function () {
  "use strict";
  const hub = document.querySelector("main.hw");
  if (!hub) return;
  const $ = (s, r) => (r || hub).querySelector(s), $$ = (s, r) => [...(r || hub).querySelectorAll(s)];
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const base = new URL("../../", document.currentScript ? document.currentScript.src : location.href).href;
  const still = () => document.documentElement.classList.contains("reduce-motion") || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ic = (d) => `<svg class="hw-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${d}</svg>`;
  const mmss = (s) => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };

  // ================================================================ 1. киіз үй мен қойындылар
  const yurt = $(".yurt"), cap = $("[data-cap]"), capT = $("[data-cap-t]"), idle = capT.textContent;
  const tabs = $$(".hw-tabs a[data-w]"), box = $(".hw-ps"), demo = $("#demo");
  const NAME = {}, WHAT = {};
  tabs.forEach((a) => { NAME[a.dataset.w] = $("b", a).textContent; WHAT[a.dataset.w] = $("small", a).textContent; });
  const wall = (k) => $(`a[data-w="${k}"]`, yurt);
  const TITLE = {};   // форматтың атауы: киіз үйдегі сегіз қабырғаның жазуынан
  $$("a.yw", yurt).forEach((a) => { TITLE[a.dataset.w] = a.getAttribute("aria-label").split(":")[0]; });
  let cur = "", rest = "", audio = null;
  box.classList.add("is-js");
  $$(".yw", yurt).forEach((a, i) => a.style.setProperty("--i", i));

  function say(k) {
    if (!k) { capT.innerHTML = rest || esc(idle); return; }
    capT.innerHTML = k === "top" ? "<b>Шаңырақ</b>: сабақтың тесті. Ол орнына қойылса, сабақ аяқталды." : `<b>${esc(NAME[k])}</b>: ${esc(WHAT[k])}`;
  }
  function open(k, how) {
    if (!NAME[k]) return;
    if (audio && k !== "a") audio.pause();
    cur = k;
    $$(".hw-p", box).forEach((p) => p.classList.toggle("on", p.dataset.p === k));
    tabs.forEach((a) => (a.dataset.w === k ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
    if (how) {
      $$(".yw, [data-spill]", yurt).forEach((e) => e.classList.toggle("cur", (e.dataset.w || e.dataset.spill) === k));
      yurt.classList.remove("is-rise");
    }
    if (how === "go") {
      (innerWidth < 860 ? $(".hw-stage") : demo).scrollIntoView({ block: "start", behavior: still() ? "auto" : "smooth" });
      const h = $(`#dm-${k} h3`);
      h.setAttribute("tabindex", "-1");
      h.focus({ preventScroll: true });
    }
  }
  const plain = (e) => !(e.ctrlKey || e.metaKey || e.shiftKey || e.button);
  $(".hw-tabs").addEventListener("click", (e) => {
    const a = e.target.closest("a[data-w]");
    if (!a || !plain(e)) return;
    e.preventDefault();
    open(a.dataset.w, "tab");
  });
  // Сенсорлы экранда бірінші түрту қабырғаны жағып, атын айтады және үлгіні ауыстырады; екіншісі (не астындағы сілтеме) үлгіге түсіреді.
  let touch = false;
  yurt.addEventListener("pointerdown", (e) => { touch = e.pointerType === "touch"; if (touch) cap.setAttribute("role", "status"); });
  document.addEventListener("keydown", () => { touch = false; });
  yurt.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-w]"), k = a && a.getAttribute("data-w");
    if (!a || !plain(e)) return;
    if (k === "top" || !NAME[k]) {
      if (touch && !a.classList.contains("cur")) { e.preventDefault(); a.classList.add("cur"); say("top"); capT.insertAdjacentHTML("beforeend", ` <a href="${esc(a.getAttribute("href"))}">Тестті ашу</a>`); }
      return;
    }
    e.preventDefault();
    wall("top").classList.remove("cur");
    if (touch && cur + "!" !== k + a.dataset.tap) {
      $$(".yw", yurt).forEach((x) => { x.dataset.tap = ""; });
      a.dataset.tap = "!";
      open(k, "wall"); say(k);
      capT.insertAdjacentHTML("beforeend", ` <a href="#dm-${k}" data-go="${k}">Байқап көру</a>`);
      return;
    }
    open(k, "go");
  });
  cap.addEventListener("click", (e) => { const a = e.target.closest("[data-go]"); if (a) { e.preventDefault(); open(a.dataset.go, "go"); } });
  const over = (e) => { const a = e.target.closest("a[data-w]"); if (a && e.pointerType !== "touch") say(a.getAttribute("data-w")); };
  yurt.addEventListener("pointerover", over);
  yurt.addEventListener("focusin", (e) => { if (!touch) over(e); });
  yurt.addEventListener("pointerleave", (e) => { if (e.pointerType !== "touch") say(""); });
  yurt.addEventListener("focusout", (e) => { if (!touch && !yurt.contains(e.relatedTarget)) say(""); });
  const fromHash = () => { const m = /^#dm-(\w)$/.exec(location.hash); if (m) open(m[1], "tab"); };
  window.addEventListener("hashchange", fromHash);
  fromHash();

  // ================================================================ іздеу: сайттың өз іздеуі жазған сөзіңмен ашылады
  $(".hw-q").addEventListener("submit", (e) => {
    const b = document.querySelector(".search-open"), q = $("#hw-q").value.trim();
    if (!b) return;   // іздеу терезесі жоқ болса, форма каталогты сол сөзбен ашады
    e.preventDefault();
    b.click();
    const inp = document.querySelector(".search-modal input[type=search], .search-modal input");
    if (inp && q) { inp.value = q; inp.dispatchEvent(new Event("input", { bubbles: true })); }
  });

  // ================================================================ 2. үлгінің шағын әрекеттері
  // Тыңдау: өз ойнатқышымыз; қателік болса, браузердің ойнатқышы қалады
  (function () {
    const w = $("[data-au]"), list = $("[data-say]");
    if (!w) return;
    audio = $("audio", w);
    const L = $$("li", list).map((li) => ({ li, a: +li.dataset.a, b: +li.dataset.b })), D = L[L.length - 1].b + .8;
    const P = '<path d="M7 4.5v15l12.5-7.5z"/>', S = '<path d="M6 4.5h4v15H6zM14 4.5h4v15h-4z"/>';
    audio.hidden = true;
    w.insertAdjacentHTML("beforeend", `<div class="hw-pl"><button type="button" aria-label="Ойнату">${ic(P)}</button><input type="range" min="0" max="${Math.ceil(D)}" step="1" value="0" aria-label="Аудионың орны"><span>0:00 / ${mmss(D)}</span></div>`);
    const b = $(".hw-pl button", w), r = $("input", w), t = $("span", w);
    const len = () => (isFinite(audio.duration) && audio.duration ? audio.duration : D);
    let on = null;
    const draw = () => {
      r.value = audio.currentTime; r.max = Math.ceil(len());
      t.textContent = `${mmss(audio.currentTime)} / ${mmss(len())}`; r.setAttribute("aria-valuetext", t.textContent);
      const x = L.find((l) => audio.currentTime >= l.a - .1 && audio.currentTime < l.b + .3);
      if (!x || x === on) return;
      if (on) on.li.classList.remove("on");
      on = x; x.li.classList.add("on");
      list.scrollTo({ top: x.li.offsetTop - 70, behavior: still() ? "auto" : "smooth" });
    };
    b.addEventListener("click", () => { if (audio.paused) { const p = audio.play(); if (p && p.catch) p.catch(() => {}); } else audio.pause(); });
    r.addEventListener("input", () => { audio.currentTime = +r.value; draw(); });
    ["play", "pause", "ended"].forEach((n) => audio.addEventListener(n, () => { b.innerHTML = ic(audio.paused ? P : S); b.setAttribute("aria-label", audio.paused ? "Ойнату" : "Тоқтату"); }));
    audio.addEventListener("timeupdate", draw);
    audio.addEventListener("error", () => { audio.hidden = false; $(".hw-pl", w).remove(); }, { once: true });
  })();

  // Құрал: үш қарапайым ереже (сабақтағы толық құрал бес белгіні тексереді)
  (function () {
    const w = $("[data-tool]");
    if (!w) return;
    const t = $("textarea", w), li = $$("[data-chk] li", w), nl = "[\\p{L}]*";
    const SOL = new RegExp(`(?:^|[^\\p{L}])(?:бот(?:${"ты|тың|пен|ым|ымыз|тар" + nl})?|сайт${nl}|платформа${nl}|қосымша(?:${"ны|ның|мен|мыз|сы|лар" + nl})?|бағдарлама${nl}|құрылғы${nl}|app|AI)(?![\\p{L}])`, "iu");
    const WHEN = /\d|күн|апта|сайын|жиі|үзіліс|сабақ|таңерте|кеш|минут|сағат|рет/iu;
    $(".hw-try", w).hidden = false;
    const draw = () => {
      const v = t.value.trim(), n = v ? v.split(/\s+/).length : 0;
      const r = [n >= 5 && n <= 20 && !/[.!?]\s+\S/.test(v), WHEN.test(v), !SOL.test(v)];
      li.forEach((x, i) => { x.className = v ? (r[i] ? "ok" : "no") : ""; x.setAttribute("aria-label", x.textContent + (v ? (r[i] ? ": иә" : ": жоқ") : "")); });
    };
    t.addEventListener("input", draw);
    w.addEventListener("click", (e) => { const b = e.target.closest("[data-put]"); if (b) { t.value = b.dataset.put; draw(); } });
  })();

  // Ойын: рас-жалған
  (function () {
    const ol = $("[data-tf]");
    if (!ol) return;
    const Q = $$("li", ol).map((x) => ({ t: $("p", x).textContent, ok: x.dataset.ok === "1", why: $("details p", x).lastChild.textContent.trim() }));
    const w = document.createElement("div");
    w.className = "hw-rd";
    ol.replaceWith(w);
    let i = 0, res = [];
    function show(focus) {
      const dots = Q.map((_, j) => `<i class="${j < res.length ? (res[j] ? "y" : "n") : j === i ? "c" : ""}"></i>`).join("");
      if (i >= Q.length) {
        const n = res.filter(Boolean).length;
        w.innerHTML = `<div class="hw-dots" aria-hidden="true">${dots}</div><p class="hw-st" tabindex="-1">${n} / ${Q.length} дұрыс. ${n === Q.length ? "Негізгі ойды ұстадың!" : "Қате кеткен тұжырымның себебін сабақтан оқып шық."}</p><p><button type="button" class="btn secondary" data-re>Қайта ойнау</button></p>`;
      } else {
        w.innerHTML = `<div class="hw-dots" aria-hidden="true">${dots}</div><p class="hw-st" tabindex="-1"><span class="sr-only">${i + 1} / ${Q.length}. </span>${esc(Q[i].t)}</p><div class="hw-yn"><button type="button" data-v="1">Рас</button><button type="button" data-v="0">Жалған</button></div><div class="hw-fb" aria-live="polite"></div>`;
      }
      if (focus) $(".hw-st", w).focus({ preventScroll: true });
    }
    w.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.matches("[data-re]")) { i = 0; res = []; return show(true); }
      if (b.matches("[data-n]")) { i++; return show(true); }
      const q = Q[i], good = (b.dataset.v === "1") === q.ok;
      res[i] = good;
      $$(".hw-yn button", w).forEach((x) => { x.disabled = true; if ((x.dataset.v === "1") === q.ok) x.classList.add("ok"); else if (x === b) x.classList.add("no"); });
      $$(".hw-dots i", w)[i].className = good ? "y" : "n";
      $(".hw-fb", w).innerHTML = `<p><b>${good ? "Дұрыс таптың." : `Жоқ, бұл ${q.ok ? "рас" : "жалған"}.`}</b> ${esc(q.why)}</p><button type="button" class="btn gold" data-n>${i + 1 < Q.length ? "Келесі" : "Қорытынды"}</button>`;
      $("[data-n]", w).focus({ preventScroll: true });
    });
    show();
  })();

  // Карточка: аударып қарау
  (function () {
    const w = $("[data-cards]");
    if (!w) return;
    const T = $$("dl > div", w).map((d) => ({ t: $("dt", d).firstChild.textContent, en: $("dt span", d).textContent, d: $("dd", d).textContent }));
    let i = 0, back = false;
    w.innerHTML = '<div class="hw-kb"><button type="button" class="hw-fc" aria-live="polite"></button><p class="hw-kn"><span></span><button type="button" class="btn secondary">Келесі карточка</button></p></div>';
    const f = $(".hw-fc", w), n = $(".hw-kn span", w);
    const draw = (fl) => {
      f.innerHTML = back ? `<span>${esc(T[i].d)}</span><small lang="en">${esc(T[i].en)}</small>` : `<b>${esc(T[i].t[0].toUpperCase() + T[i].t.slice(1))}</b><small>Өзің айтып көр, сосын аудар</small>`;
      n.textContent = `${i + 1} / ${T.length}`;
      f.classList.remove("fl");
      if (fl) { void f.offsetWidth; f.classList.add("fl"); }
    };
    f.addEventListener("click", () => { back = !back; draw(true); });
    $(".hw-kn button", w).addEventListener("click", () => { i = (i + 1) % T.length; back = false; draw(); });
    draw();
  })();

  // ================================================================ 3. тұрақты оқушы
  const get = (k) => { try { return window.localStorage.getItem(k); } catch (e) { return null; } };
  const J = (k) => { try { const v = JSON.parse(get(k)); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch (e) { return {}; } };
  const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : {});
  const keys = [];
  try { for (let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i) || ""); } catch (e) { /* жеке режим */ }
  // «Артқа» басылып, бет жадтан қайта ашылса, жолақ ескі күйінде қалмайды
  const state = () => keys.filter((k) => /^(ao17:|inside-tech:|cs50kz:(progress|last|cloud|days|goal|academy|en:|math:))/.test(k)).concat("cs50kz:progress").map(get).join();
  const seen = state(), count = keys.length;
  if (get("ao17:auth")) hub.classList.add("is-in");   // кірген адамға «кіру керек» белгісі керек емес
  window.addEventListener("pageshow", (e) => { if (e.persisted && (seen !== state() || localStorage.length !== count)) location.reload(); });
  const p = J("cs50kz:progress"), main = $("[data-main]"), strip = $("[data-back]");
  const name = typeof p.name === "string" && p.name.trim() ? p.name.trim().split(/\s+/)[0] : "";
  const read = Object.keys(obj(p.read)).filter((k) => p.read[k]);
  let lecture = p.last && typeof p.last.id === "string" && /^(?:(?:python|sql|ai|web|cpp|java|en|math):)?(?:week-\d{1,3}|ai)$/.test(p.last.id) ? p.last.id : "";
  // басқа курстардың соңғы беті өз кілтінде (cs50kz:last:<курс>), CS50x-тің соңғысы болмаса - соны аламыз
  for (const k of keys) {
    const m = k.match(/^cs50kz:last:(python|sql|ai|web|cpp|java|en|math)$/);
    if (!m || lecture) continue;
    const w = String(J(k).id || "").replace(m[1] + ":", "");   // main.js «python:week-3» деп жазады
    if (/^week-\d{1,3}$/.test(w)) lecture = m[1] + ":" + w;
  }

  // Бірдеңе оқыған ба: академия (бетте тұрған 35-тің кілті), лекция, IELTS пен SAT, CS Universe, жаттығу не белсенді күн
  const some = (o) => Object.keys(obj(o)).length > 0, ids = $$(".hw-ac[data-id]").map((a) => a.dataset.id).concat("prog", "tutor:v1", "lab3d");
  const back = read.length > 0 || !!lecture || some(p.quiz) || ids.some((id) => some(J("ao17:" + id))) || some(J("cs50kz:academy").lessons)
    || ["days", "en:ex", "math:ex"].some((k) => some(J("cs50kz:" + k))) || [J("cs50kz:en:vstats"), J("inside-tech:activity")].some((o) => some(o.days));
  if (!back) { if (!still() && !cur) yurt.classList.add("is-rise"); return; }

  // Батырма мен жолақтың орны бірден дайын, сондықтан бет секірмейді; есептейтін файлдар жүктелгенше (не желі жоқта) екеуі соңғы лекцияға не «Менің оқуым» бетіне апарады
  const fresh = [main.getAttribute("href"), main.textContent], study = base + "academy/study.html", hi = name ? `Қайта қош келдің, ${esc(name)}!` : "Қайта қош келдің!";
  const BOOK = '<path d="M12 7v14M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>';
  const [lc, lw] = lecture.includes(":") ? lecture.split(":") : ["", lecture], early = lecture ? `${base}${lc ? lc + "/" : ""}lectures/${lw}.html` : study;
  hub.dataset.state = "back";
  main.href = early;
  main.textContent = "Жалғастыру";
  strip.innerHTML = `${ic(BOOK)}<div><p class="hw-bk">${hi}</p><h2>Тоқтаған жеріңнен жалғастыр</h2></div><div class="hw-ba"><a class="btn gold" href="${esc(early)}">Жалғастыру</a></div><p class="hw-bm"><a href="${esc(study)}">Менің оқуым</a></p>`;
  strip.hidden = false;

  const load = (rel) => new Promise((ok, bad) => { const s = document.createElement("script"); s.src = base + rel; s.onload = ok; s.onerror = bad; document.head.appendChild(s); });
  // Дауысы әзірге жазылмаған сабақта «Тыңдау» жоқ: бар сабақтардың тізімі бетте тұр (home_hub.py: data-voiced="business finance:f07,f08")
  const voice = (hub.dataset.voiced || "").split(" ").map((x) => x.split(":"));
  const voiced = (aid, lid) => voice.some(([a, l]) => a === aid && (!l || l.split(",").includes(lid)));
  const need = (g, rel) => (window[g] ? null : load(rel));
  Promise.all([need("AO_CATALOG", "assets/js/ao-catalog.js"), need("AO17Me", "assets/js/ao-wings-me.js"), need("AO17Next", "assets/js/ao-next.js")]).then(() => {
    // Негізгі әрекет кабинет пен «Менің оқуым» бетіндегімен бір ережеден (ao-next.js); мақсат пен қатарынан күн жолақта бөлек тұр
    const Me = window.AO17Me, { signals: S, me: R, steps } = window.AO17Next.local({ goalShown: true }), step = steps[0];
    if (!step || step.id === "start") {   // кілт бар, бірақ ештеңе оқылмаған: бәрі жаңа қолданушыдағыдай
      hub.dataset.state = "new"; strip.hidden = true; main.setAttribute("href", fresh[0]); main.textContent = fresh[1];
      return;
    }
    // академия карточкаларындағы прогресс
    R.started.filter((a) => a.type !== "course" && a.total && a.done + a.begun).forEach((a) => {
      const c = $(`.hw-ac[data-id="${a.id}"]`);
      if (c) c.insertAdjacentHTML("beforeend", `<span class="hw-ap" style="--p:${Math.round((100 * a.done) / a.total)}%">${a.done} / ${a.total} сабақ аяқталды<i></i></span>`);
    });
    // сабақтың қанаттары: көтерілгені, барлығы, қалғаны
    const wings = (L) => { const all = ["f", "r", "c", "t", "s", "g", "k", "a"].filter((k) => k !== "a" || L.w.includes("a") || voiced(L.aid, L.id)); return { up: L.w.length, all: all.length, left: all.filter((k) => !L.w.includes(k)) }; };
    const winged = R.recent.filter((L) => L.type === "skill" && L.w.length), last = winged[0], now = winged.find((L) => step.href.split("#")[0] === L.href);
    const more = steps.slice(1).map((x) => [x.href, x.title]);
    if (last) {
      const w = wings(last);
      yurt.classList.add("is-back");
      if (w.all < 8) wall("a").classList.add("off");
      last.w.forEach((k) => $$(`[data-w="${k}"], [data-spill="${k}"]`, yurt).forEach((e) => e.classList.add("on")));
      if (last.done) wall("top").classList.add("on");
      rest = `Соңғы сабағыңда <b>${w.up} / ${w.all} қанат</b> көтерілді${last.done ? ", шаңырақ орнында" : ""}.`;
      if (!cur) say("");
      if (last.done && w.left.length) more.push([`${last.href}#${Me.ANCHOR[w.left[0]]}`, `«${last.t}» сабағында ${w.left.length} қанат қалды`]);   // тесті тапсырылған сабақ: қосымша сілтеме ғана
    }
    more.push(["academy/study.html", "Менің оқуым"]);
    const href = base + step.href, bar = now && wings(now);
    main.href = href;
    main.setAttribute("aria-label", `Жалғастыру: ${step.title}`);
    strip.innerHTML = `${bar ? `<div class="hw-bw" aria-hidden="true">${Array.from({ length: bar.all }, (_, i) => `<i${i < bar.up ? ' class="on"' : ""}></i>`).join("")}</div>` : ["cards", "review", "miss"].includes(step.id) ? Me.icon("k", "hw-ic") : ic(BOOK)}
      <div><p class="hw-bk">${hi}</p><h2>${esc(step.title)}</h2><p>${bar ? `${bar.up} / ${bar.all} қанат. ` : ""}${esc(step.why)}</p></div>
      <div class="hw-ba"><a class="btn gold" href="${esc(href)}">${esc(step.cta)}</a></div>
      <div class="hw-day"><p>${S.today >= S.goal ? `Бүгінгі мақсат орындалды: <b>${S.today}</b> әрекет` : `Бүгінгі мақсат: <b>${S.today} / ${S.goal}</b> әрекет`}</p><i style="--p:${Math.min(100, Math.round((100 * S.today) / S.goal))}%" aria-hidden="true"></i>${S.streak ? `<p><b>${S.streak}</b> күн қатарынан</p>` : ""}</div>
      <p class="hw-bm">${more.map((x) => `<a href="${esc(base + x[0])}">${esc(x[1])}</a>`).join("")}</p>`;
  }).catch(() => { /* желі жоқ: батырма мен жолақ жоғарыда қойылған күйінде қалады */ });
})();
