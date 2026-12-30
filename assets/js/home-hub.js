/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* Басты бет (index.html, tools/home_hub.py hub_html, assets/css/ao-wings-home.css). Бет JavaScript-сіз де толық оқылады; бұл файл:
     1) киіз үй мен форматтардың қойындыларын байланыстырады: қабырғаны таңдасаң, астындағы үлгі сол форматқа ауысады;
     2) үлгінің шағын әрекеттері: аудио мен мәтіні, сөйлемді ережемен тексеру, «рас па, жалған ба», карточка;
     3) прогресі бар оқушыға «Жалғастыру» жолағы: соңғы сабақ, көтерілген қанаттар, бүгінгі карточкалар, келесі қадам.
   Дерек тек осы құрылғыдағы localStorage-тан оқылады, мұнда ештеңе жазылмайды. Каталог (ao-catalog.js, ao-acad.js, ao-student.js)
   академияда прогресс бар болса ғана жүктеледі. Лекциялардағы прогресті main.js myCourses() .my-courses-қа салады. */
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

  // Ойын: рас па, жалған ба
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
  const state = () => keys.filter((k) => /^(ao17:|cs50kz:(progress|last|cloud))/.test(k)).concat("cs50kz:progress").map(get).join();
  const seen = state(), count = keys.length;
  window.addEventListener("pageshow", (e) => { if (e.persisted && (seen !== state() || localStorage.length !== count)) location.reload(); });
  const p = J("cs50kz:progress"), main = $("[data-main]"), strip = $("[data-back]");
  const name = typeof p.name === "string" && p.name.trim() ? p.name.trim().split(/\s+/)[0] : "";
  const read = Object.keys(obj(p.read)).filter((k) => p.read[k]);
  let lecture = p.last && typeof p.last.id === "string" && /^(?:(?:python|sql|ai|web|cpp|java|en|math):)?(?:week-\d{1,3}|ai)$/.test(p.last.id) ? p.last.id : "";
  // басқа курстардың соңғы беті өз кілтінде (cs50kz:last:<курс>), CS50x-тің соңғысы болмаса - соны аламыз
  for (const k of keys) {
    const m = k.match(/^cs50kz:last:(python|sql|ai|web|cpp|java|en|math)$/);
    if (!m || lecture) continue;
    const o = J(k);
    if (typeof o.id === "string" && /^week-\d{1,3}$/.test(o.id)) lecture = m[1] + ":" + o.id;
  }

  // Форматтар: академия кілтіндегі fmt.w - {сабақ: {қанат: уақыты}}, fmt.srs - карточкалардың кестесі (assets/js/ao-wings.js)
  const day = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const now = Date.now(), WINGS = Object.keys(TITLE), when = (v) => (typeof v === "number" && v > 0 && v <= now + 864e5 ? v : 0);
  const visits = [], due = {};   // visits - форматы ашылған сабақтар (кейін жаңасы алынады), due - {академия: {сабақ: бүгінгі карточка саны}}
  keys.forEach((k) => {
    const m = /^ao17:([a-z0-9-]{1,32})$/.exec(k);
    if (!m) return;
    const s = J(k), f = obj(s.fmt), W = obj(f.w);
    Object.keys(W).forEach((lid) => {
      const w = obj(W[lid]), up = WINGS.filter((x) => when(w[x])), L = obj(obj(s.lessons)[lid]);
      if (/^[a-z]\d\d$/.test(lid) && up.length) visits.push({ aid: m[1], lid, up, test: !!L.quiz, t: Math.max(when(L.t), ...up.map((x) => w[x])) });
    });
    const srs = obj(f.srs);
    Object.keys(srs).forEach((c) => {
      const lid = c.split("-")[0], d = obj(srs[c]).due;
      if (typeof d === "string" && /^\d{4}-\d\d-\d\d$/.test(d) && d <= day && /^[a-z]\d\d$/.test(lid)) { const x = due[m[1]] = due[m[1]] || {}; x[lid] = (x[lid] || 0) + 1; }
    });
  });
  visits.sort((x, y) => y.t - x.t);
  const acad = keys.some((k) => k.startsWith("ao17:"));
  const back = acad || read.length > 0 || !!lecture;
  if (!back) { if (!still() && !cur) yurt.classList.add("is-rise"); return; }
  hub.dataset.state = "back";
  const go = (href, label) => { main.href = href; main.textContent = label || "Жалғастыру"; };
  if (lecture) {
    const [c, w] = lecture.includes(":") ? lecture.split(":") : ["", lecture];
    go(base + (c ? `${c}/lectures/${w}.html` : `lectures/${w}.html`));
  }
  if (!acad) return;

  const load = (rel) => new Promise((ok, bad) => { const s = document.createElement("script"); s.src = base + rel; s.onload = ok; s.onerror = bad; document.head.appendChild(s); });
  // Дауысы әзірге жазылмаған сабақта «Тыңдау» жоқ: бар сабақтардың тізімі бетте тұр (home_hub.py: data-voiced="business finance:f07,f08")
  const voice = (hub.dataset.voiced || "").split(" ").map((x) => x.split(":"));
  const voiced = (aid, lid) => voice.some(([a, l]) => a === aid && (!l || l.split(",").includes(lid)));
  const need = (g, rel) => () => (window[g] ? null : load(rel));
  Promise.resolve().then(need("AO_CATALOG", "assets/js/ao-catalog.js")).then(need("AOAcad", "assets/js/ao-acad.js")).then(need("AOStudent", "assets/js/ao-student.js")).then(() => {
    const X = window.AOAcad, S = window.AOStudent;
    if (!X || !S) return;
    const dg = X.fromLocal(window.localStorage);
    // академия карточкаларындағы прогресс
    X.academies().forEach((a) => {
      const c = $(`.hw-ac[data-id="${a.id}"]`), st = c && X.academyStats(a, dg);
      if (!st || !st.total || !(st.done || st.started)) return;
      c.insertAdjacentHTML("beforeend", `<span class="hw-ap" style="--p:${Math.round((100 * st.done) / st.total)}%">${st.done} / ${st.total} сабақ аяқталды<i></i></span>`);
    });
    // соңғы сабақ: форматы ашылған сабақ, ол толық біткен болса - келесісі
    const ORDER = ["f", "r", "c", "t", "s", "g", "k", "a"], AT = { r: "#s1", t: "#tool" };
    const last = visits.find((x) => X.find(`${x.aid}/${x.lid}`)), next = S.resume(X, dg);
    let v = null;
    if (last && !(next && next.last > last.t)) {   // содан кейін басқа сабақтың тесті тапсырылса, жолақ соны жалғастырады
      const hit = X.find(`${last.aid}/${last.lid}`), have = ORDER.filter((k) => k !== "a" || last.up.includes("a") || voiced(last.aid, last.lid));
      const k = have.find((x) => !last.up.includes(x));
      if (k || !last.test) {
        v = { a: hit.a, L: hit.L, up: last.up, n: last.up.length, all: have.length, test: last.test, hash: k ? AT[k] || "#wp-" + k : "#quiz",
          step: k ? `Келесі қадам: ${TITLE[k]}` : "Келесі қадам: тест, шаңырақты көтер", k: "Соңғы сабағың" };
      }
    }
    if (!v && next) v = { a: next.a, L: next.L, hash: "", step: `${next.done} / ${next.total} сабақ аяқталды`, k: next.kind === "started" ? "Басталған сабақ" : "Келесі сабақ" };
    if (!v) return;
    const href = base + X.href(v.a, v.L) + v.hash;
    go(href);
    if (v.up) {
      yurt.classList.add("is-back");
      if (v.all < 8) wall("a").classList.add("off");
      v.up.forEach((k) => $$(`[data-w="${k}"], [data-spill="${k}"]`, yurt).forEach((e) => e.classList.add("on")));
      if (v.test) wall("top").classList.add("on");
      rest = `Соңғы сабағыңда <b>${v.n} / ${v.all} қанат</b> көтерілді${v.test ? ", шаңырақ орнында" : ""}.`;
      if (!cur) say("");
    }
    // бүгінгі карточка: бір сабақтікі болса - сол сабаққа, бірнешеуінікі болса - академияның қайталау бетіне (саны сол бетте көрінетінімен бірдей)
    const cards = Object.keys(due).map((aid) => {
      const l = Object.keys(due[aid]).filter((x) => X.find(`${aid}/${x}`));
      return { n: l.reduce((n, x) => n + due[aid][x], 0), to: `academy/${aid}/` + (l.length === 1 ? `${l[0]}.html#wp-k` : "review.html") };
    }).filter((x) => x.n).sort((x, y) => y.n - x.n)[0];
    strip.innerHTML = `${v.up ? `<div class="hw-bw" aria-hidden="true">${Array.from({ length: v.all }, (_, i) => `<i${i < v.n ? ' class="on"' : ""}></i>`).join("")}</div>` : `<svg class="hw-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7v14M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/></svg>`}
      <div><p class="hw-bk">${name ? `Қайта қош келдің, ${esc(name)}! ` : ""}${v.k}</p>
        <h2><a href="${esc(base + X.href(v.a, v.L))}">${esc(v.L.t || v.L.id)}</a></h2>
        <p class="hw-bm"><span>${esc(v.a.kk)}</span>${v.up ? `<span>${v.n} / ${v.all} қанат${v.test ? ", шаңырақ орнында" : ""}</span>` : ""}${cards ? `<a href="${esc(base + cards.to)}">Бүгін қайталайтын ${cards.n} карточка</a>` : ""}<a href="${esc(base)}academy/study.html">Менің прогресім</a></p></div>
      <div class="hw-ba"><a class="btn gold" href="${esc(href)}">Жалғастыру</a><span>${esc(v.step)}</span></div>`;
    strip.hidden = false;
  }).catch(() => { /* желі жоқ: жолақ жасырын қалады */ });
})();
