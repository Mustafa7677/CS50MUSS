/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 «Бір сабақ - сегіз қанат» (tools/academy/wingkit.py): сабақтың форматтары. Беттің статикалық HTML-і JavaScript-сіз де оқылады
   (фильмнің мәтіні мен сызбасы, комикс, аудио, сөздік); бұл файл оған ойнатқышты, жағдаятты, карточканы және прогресті қосады.
   Дерек: <script id="wg-data">. Прогресс: localStorage[data-mk-key].fmt = {w: {b01: {f: уақыты}}, g, s, q, n, b, l, r, c, srs, t}. Мұның ешқайсысы құрылғыдан шықпайды;
   сабақтың аяқталуы (lessons.b01.quiz) бұрынғыдай тек тестпен өзгереді (assets/js/career.js). Бет жүктелгенде ештеңе жазылмайды. */
(function () {
  "use strict";
  const sec = document.querySelector("[data-wg]"), raw = document.getElementById("wg-data");
  if (!sec || !raw) return;
  let D;
  try { D = JSON.parse(raw.textContent); } catch (e) { return; }
  const art = document.querySelector("[data-mk-key]"), LID = D.id, KEY = art ? art.getAttribute("data-mk-key") : "ao17:" + D.aid;
  const me = document.currentScript && document.currentScript.src;
  const ROOT = me ? me.replace(/assets\/js\/ao-wings\.js(\?.*)?$/, "") : "../../";
  const NAME = { r: "Оқу", f: "Көру", a: "Тыңдау", c: "Комикс", t: "Құрал", s: "Жағдаят", g: "Ойын", k: "Карточка" };
  const WHO = { n: "Қызжібек", m: "Төлеген", b: "Бота" };
  const DAYS = [0, 1, 3, 7, 14, 30];
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const el = (h) => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstElementChild; };
  const mmss = (s) => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  const still = () => document.documentElement.classList.contains("reduce-motion") || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  // нұсқалардың реті: сабақ пен сұраққа байланған тұрақты араластыру. Бәрі сан болса, өз ретімен тұрады
  const hash = (t) => { let x = 2166136261; for (const c of t) x = Math.imul(x ^ c.charCodeAt(0), 16777619); x ^= x >>> 15; x = Math.imul(x, 2246822507); return (x ^ x >>> 13) >>> 0; };
  const order = (opts, key) => { const a = opts.map((_, j) => j); return opts.every((o) => /^[\d\s\u00a0.,:%₸+−-]+$/.test(o)) ? a : a.sort((x, y) => hash(`${D.aid}.${LID}.${key}.${x}`) - hash(`${D.aid}.${LID}.${key}.${y}`)); };
  const count = (k, v) => put((f) => { const g = sub(f, k); g[LID] = Math.max(+g[LID] || 0, v); });   // үздік нәтиже
  const ic = (d, x) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"${x || ""}>${d}</svg>`;
  const I = {
    play: '<path class="fl" d="M7 4.5v15l12.5-7.5z"/>', pause: '<path class="fl" d="M6 4.5h4v15H6zM14 4.5h4v15h-4z"/>',
    prev: '<path d="M17 5v14L8 12zM6 5v14"/>', next: '<path d="M7 5v14l9-7zM18 5v14"/>', full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    slide: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M12 16v4M8 20h8"/>', again: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5"/>', back10: '<path d="M4 12a8 8 0 1 0 2.6-5.9L4 8.5M4 4v4.5h4.5"/>',
  };

  // ================================================================ сақтау: академияның өз кілтіндегі «fmt» өрісі
  const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});   // бүлінген дерек бос күй болып оқылады
  const load = () => { try { return obj(JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { return {}; } };
  const fmt = () => obj(load().fmt);
  function put(fn) {
    const s = load();
    s.fmt = obj(s.fmt);
    fn(s.fmt);
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { const K = window.CS50KZ; if (K && K.unsaved) K.unsaved(); }   // формат жұмыс істей береді, тек сақталмайды
  }
  const sub = (o, k) => (o[k] = obj(o[k]));
  const text = (k) => { const x = obj(fmt()[k])[LID]; return typeof x === "string" ? x : ""; };   // осы сабақта жазылған мәтін: код (c) не түсіндірме (t)
  const raised = () => obj(obj(fmt().w)[LID]);
  const testDone = () => !!(((load().lessons || {})[LID] || {}).quiz);

  // ================================================================ қанаттар
  const ring = $(".wg-ring"), nav = $(".wg-nav", sec), say = $("[data-wg-n]");
  const HAVE = $$("[data-wing]", nav).map((a) => a.getAttribute("data-wing")), ALL = HAVE.length;   // дауысы жоқ сабақта жеті формат
  let lb = null;
  function paint() {
    const w = raised(), n = HAVE.filter((k) => w[k]).length, top = testDone(), t = $("[data-top]", nav);
    Object.keys(NAME).forEach((k) => {
      const q = $(`[data-seg="${k}"]`, ring), a = $(`[data-wing="${k}"]`, nav);
      if (q) { q.classList.toggle("on", !!w[k]); q.classList.toggle("off", !a); }
      if (a) { a.classList.toggle("is-on", !!w[k]); a.querySelector("small").textContent = w[k] ? "көтерілді ✓" : a.dataset.d; }
    });
    ring.classList.toggle("is-top", top);
    t.classList.toggle("is-on", top); t.querySelector("small").textContent = top ? "орнында ✓" : "шаңырағы";
    say.textContent = n === ALL && top ? "Үй толық тігілді!" : `${n} / ${ALL} қанат` + (top ? ", шаңырақ орнында" : n === ALL ? ". Енді шаңырақты көтер: тест" : "");
    if (lb) lb.querySelector("b").textContent = `${n}/${ALL}`;
    Object.keys(foots).forEach(foot);
    return n;
  }
  function raise(k) {
    if (raised()[k]) return false;
    put((f) => { sub(sub(f, "w"), LID)[k] = Date.now(); });
    const n = paint(), K = window.CS50KZ;
    const q = $(`[data-seg="${k}"]`, ring);
    if (q && !still()) { q.classList.add("pop"); setTimeout(() => q.classList.remove("pop"), 900); }
    if (K) {
      if (n === ALL && K.celebrate && !still()) K.celebrate();
      // қалған форматта хабарды көз алдындағы қатар айтады (foot): қалқымалы хабар оның батырмасын жаппасын
      if (K.toast && (n === ALL || k === "a" || k === "s")) K.toast(n === ALL ? "Барлық қанат көтерілді!" : `«${NAME[k]}» қанаты көтерілді: ${n} / ${ALL}`);
      if (K.bump) K.bump("trainer", 1);
    }
    document.dispatchEvent(new CustomEvent("ao17:wing", { detail: { id: LID, aid: D.aid, wing: k, n } }));
    return true;
  }

  const panels = {};
  $$(".wg-p", sec).forEach((p) => { panels[p.getAttribute("data-wp")] = p; });
  const onOpen = {};
  let cur = "";
  const quiet = () => { if (film) film.pause(); if (audio) audio.pause(); };
  // Көрінетін терезе: жабысқақ жолақтардың асты мен төменгі мәзірдің үсті. Қадам ауысқанда жаңа сұрақтың басы (не foot-тың соңы) осының ішінде тұрады
  const bars = () => { const m = $(".bnav"), y = m && m.getBoundingClientRect(); return [Math.max(0, ...$$(".topbar, .lbar, .wg-nav").map((x) => x.getBoundingClientRect()).filter((r) => r.top < 130).map((r) => r.bottom)) + 10, (y && y.height && y.top > innerHeight / 2 ? y.top : innerHeight) - 10]; };
  const glide = (y) => { if (Math.abs(y) > 2) scrollBy({ top: y, behavior: still() ? "auto" : "smooth" }); };
  function keep(box, foot) {
    const [a, b] = bars(), r = box.getBoundingClientRect();
    if (foot) { const f = foot.getBoundingClientRect(); return f.bottom > b ? glide(Math.min(f.bottom - b, f.top - a)) : f.top < a ? glide(f.top - a) : undefined; }
    if (r.top < a || r.top > (a + b) / 2) glide(r.top - a);
  }
  function tab(k) {
    const ul = $("ul", nav);
    $$("[data-wing]", nav).forEach((a) => { if (a.getAttribute("data-wing") !== k) return a.removeAttribute("aria-current"); a.setAttribute("aria-current", "true"); if (ul.scrollWidth > ul.clientWidth) ul.scrollTo({ left: a.parentNode.offsetLeft - (ul.clientWidth - a.offsetWidth) / 2, behavior: still() ? "auto" : "smooth" }); });
  }
  function open(k, move) {
    if (!panels[k]) return;
    if (cur && cur !== k) quiet();
    if (k !== "f") document.body.classList.remove("wv-cine");   // форматтар қатары орнына қайтады: төмендегі өлшем соның астынан басталады
    cur = k;
    Object.keys(panels).forEach((x) => { panels[x].hidden = x !== k; });
    tab(k);
    if (onOpen[k]) { const f = onOpen[k]; onOpen[k] = null; f(); }
    if (k === "f" && film) film.fit();
    if (move) {
      const r = panels[k].getBoundingClientRect(), bar = nav.getBoundingClientRect().bottom;
      if (r.top < bar - 4 || r.top > innerHeight * .6) panels[k].scrollIntoView({ block: "start", behavior: still() ? "auto" : "smooth" });
    }
  }
  nav.addEventListener("click", (e) => {
    const a = e.target.closest("a"), k = a && a.getAttribute("data-wing");
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (!k || !panels[k]) { quiet(); if (k) tab(k); return; }   // Оқу, Құрал, Тест - беттің өз бөлімдері: сілтеме солай апарады, дауыс тоқтайды
    e.preventDefault();
    try { history.replaceState(null, "", "#wp-" + k); } catch (x) { /* file:// */ }
    open(k, true);
  });
  $$("[data-wing]", nav).forEach((a) => { a.dataset.d = a.querySelector("small").textContent; });

  // Қанша уақытың бар: қысқа маршрут
  const PATHS = [["3 минут", ["c", "k"]], ["10 минут", ["f", "g", "k"]], ["Толық", ["f", "r", "c", "t", "s", "g", "k", "a"]]].map((p) => [p[0], p[1].filter((k) => HAVE.includes(k))]);
  const pt = $(".wg-h .wg-time", sec) || el(`<p class="wg-time"><span>Қанша уақытың бар?</span>${PATHS.map((p, i) => `<button type="button" aria-pressed="false" data-path="${i}">${p[0]}</button>`).join("")}</p>`);
  if (!sec.contains(pt)) $(".wg-h", sec).append(pt);
  let way = [];
  pt.addEventListener("click", (e) => {
    const b = e.target.closest("[data-path]");
    if (!b) return;
    const on = b.getAttribute("aria-pressed") !== "true";
    way = on ? PATHS[+b.dataset.path][1] : [];
    $$("[data-path]", pt).forEach((x) => x.setAttribute("aria-pressed", String(x === b && on)));
    nav.classList.toggle("is-way", on);
    $$("[data-wing]", nav).forEach((a) => { const i = way.indexOf(a.getAttribute("data-wing")); if (i < 0) a.removeAttribute("data-no"); else a.setAttribute("data-no", i + 1); });
    if (on && panels[way[0]]) open(way[0], false);
    Object.keys(foots).forEach(foot);
  });

  /* Форматтың соңы тұйық емес: аяқталған жерінде бір негізгі батырма тұрады. Алдымен таңдаған маршруттың келесі қадамы, маршрут жоқ болса - әлі
     көтерілмеген қанат, үш қанаттан (не маршруттан) кейін - тест; тест тапсырылса - келесі сабақ. Маршрут тек ашық бетте, ештеңе сақталмайды. */
  const foots = {}, FULL = PATHS[2][1];
  const SPOT = { f: (x) => $(".wv-bar").before(x), r: (x) => $(".mk-ex").after(x), t: (x) => $("#tool").append(x), top: (x) => $("#quiz .mk-qf").append(x) };
  function nextOf(k) {
    const w = raised(), pick = (a) => { const i = a.indexOf(k), L = a.filter((x) => x !== k && !w[x]); return L.find((x) => a.indexOf(x) > i) || L[0]; };
    return pick(way) || (!testDone() && k !== "top" && (way.length || HAVE.filter((x) => w[x]).length > 2) ? "top" : pick(FULL) || (testDone() ? "" : "top"));
  }
  function foot(k) {
    const w = raised(), n = HAVE.filter((x) => w[x]).length, i = way.filter((x) => w[x]).length, top = testDone(), nx = $(".mk-next"), to = nextOf(k);
    const pn = $('[aria-pressed="true"]', pt), step = (x, c) => `<a class="btn ${c}" href="${esc($(x === "top" ? "[data-top]" : `[data-wing="${x}"]`, nav).getAttribute("href"))}" data-to="${x}">Келесі: ${x === "top" ? "Тест" : NAME[x]}</a>`;
    const les = (c) => (nx ? `<a class="btn ${c}" href="${esc(nx.getAttribute("href"))}">${esc($("small", nx).textContent)}: ${esc($("b", nx).textContent)}</a>` : ""), first = k === "top" || !to;   // бірінші тұратыны: келесі сабақ па, келесі қадам ба
    foots[k].innerHTML = `<p>${pn && k !== "top" ? `«${esc(pn.textContent)}» маршруты${i === way.length ? " аяқталды" : ""}: ${i} / ${way.length} қадам` : n === ALL ? (top ? "Үй толық тігілді" : "Барлық қанат көтерілді") : k === "top" ? `Қалған қанат: ${ALL - n}` : w[k] ? `«${NAME[k]}» қанаты көтерілді: ${n} / ${ALL}` : `${n} / ${ALL} қанат`}</p>`
      + (first ? les("gold") : step(to, "gold")) + (first && to ? step(to, "secondary") : !first && top ? les("secondary") : "");
  }
  function after(k) {
    if (!foots[k]) {
      foots[k] = el('<div class="wg-on" role="group" aria-label="Келесі қадам"></div>');
      foots[k].addEventListener("click", (e) => {
        const a = e.target.closest("[data-to]");
        if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        if (document.fullscreenElement) document.exitFullscreen();
        const x = a.dataset.to, h = panels[x] && $("h3", panels[x]);
        if (film) film.small();
        $(x === "top" ? "[data-top]" : `[data-wing="${x}"]`, nav).click();
        if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
      });
    }
    if (!foots[k].isConnected) (SPOT[k] || ((x) => panels[k].append(x)))(foots[k]);
    foot(k);
  }
  const drop = (k) => { if (foots[k]) foots[k].remove(); };   // формат қайта басталды

  // Сызбаның сөзі ортасынан бөлінбейді: ұяшығына сыймай тұрған сөз болса, қаріп кішірейеді; ең кішісінде де сыймаса, бұрынғыдай бөлінеді
  const tight = (b) => [...b.querySelectorAll("li, b, span, p, th, td, div, small, em, blockquote")].some((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 1 && !e.closest("pre, .wf-code"));
  function snug(b, hi, lo) {
    b.classList.add("is-fit");
    let fs = hi;
    b.style.fontSize = fs + "px";
    while (fs > lo && tight(b)) { fs -= .5; b.style.fontSize = fs + "px"; }
    if (tight(b)) { b.classList.remove("is-fit"); b.style.fontSize = hi > 16 ? "16px" : ""; }
  }

  // Дауыс файлы: алдымен толық алып, жадтан ойнатамыз (орнын ауыстыру серверге тәуелді болмайды, офлайнда да жүреді); үлгермесе, тікелей ағынмен
  const blobs = {}, asks = {};
  const grab = (src, type = "audio/mpeg") => asks[src] || (asks[src] = fetch(ROOT + src).then((r) => { if (!r.ok) throw new Error(r.status); return r.blob(); })
    .then((b) => (blobs[src] = URL.createObjectURL(new Blob([b], { type })))).catch(() => { delete asks[src]; return null; }));
  // Фильмнің кейіпкерлері мен көріністері: тақта режимі алдын ала алған көшірме болса, соны қоямыз (желі үзілсе де, браузер кэшін тазаласа да сурет қалады)
  const pic = (u) => blobs[u.slice(ROOT.length)] || u;
  const keepArt = (names) => Promise.all(names.map((n) => grab(`assets/img/wings/${n}.svg`, "image/svg+xml")));

  // ================================================================ 1. сабақ-фильм
  let film = null, audio = null;
  function Film(panel) {
    const A = D.film.a, list = $(".wv-list", panel), box = $("[data-film]", panel);
    const S = $$(".wv-sc", list).map((li) => ({ h: $("h4", li).textContent, bg: li.getAttribute("data-bg"), fig: $(".wg-box", li),
      u: $$("p[data-who]", li).map((p) => ({ w: p.getAttribute("data-who").toLowerCase(), m: p.getAttribute("data-mood"), t: $("span", p).textContent, el: p })) }));
    // уақыт сызығы: дауыс бар болса - дауыстан, жоқ болса - мәтіннің ұзындығынан
    let t = .4, n = 0;
    S.forEach((s, i) => {
      s.u.forEach((u) => {
        if (A) { u.a = A.u[n][0]; u.b = A.u[n][1]; n++; } else { u.a = t; u.b = t + Math.max(1.8, u.t.length / 13.5); t = u.b + .45; }
      });
      s.a = i ? Math.max(S[i - 1].u[S[i - 1].u.length - 1].b + .15, s.u[0].a - .55) : 0;
      if (!A) t += .5;
    });
    const total = A ? A.d : t;
    S.forEach((s, i) => { s.b = i + 1 < S.length ? S[i + 1].a : total; });
    const cast = new Set(S.flatMap((s) => s.u.map((u) => u.w)));
    const left = cast.has("n") ? "n" : "m";
    const right0 = left === "n" ? (cast.has("m") ? "m" : "b") : "b";
    const file = (w, m, side) => `${ROOT}assets/img/wings/${w === "m" && side === "r" ? "ml" : w}-${m}.svg`;

    const v = el(`<div class="wv" data-st="poster" role="group" aria-label="Сабақ-фильм: ${esc(D.film.t)}">
      <div class="wv-stage"><div class="wv-bg"></div><div class="wv-bg"></div><div class="wv-sh"></div>
        <div class="wv-in"><p class="wv-k" data-k></p><h4 class="wv-h" data-h></h4><div class="wv-fig wg-box" data-f></div>
          <div class="wv-talk"><i class="wv-ac l" data-l></i><p class="wv-cap" data-c><b></b><span></span></p><i class="wv-ac r" data-r></i></div></div>
        <button type="button" class="wv-big" data-big></button><div class="wv-ask" data-ask hidden></div></div><p class="mk-sr" aria-live="polite" data-sr></p>
      <div class="wv-bar"><button type="button" class="wv-b wv-pp" data-pp></button><div class="wv-segs" role="group" aria-label="Сахналар">${S.map((s, i) => `<button type="button" class="wv-s" data-i="${i}" style="flex-grow:${(s.b - s.a).toFixed(1)}" aria-label="${i + 1}-сахна: ${esc(s.h)}" title="${esc(s.h)}"><i></i></button>`).join("")}</div>
        <span class="wv-t" data-tm></span><button type="button" class="wv-b wv-x" data-sp aria-label="Жылдамдығы: 1 есе">1×</button><button type="button" class="wv-b" data-sl aria-pressed="false" aria-label="Слайд режимі" title="Слайд режимі: сахнаны өзің ауыстырасың">${ic(I.slide)}</button><button type="button" class="wv-b" data-fs aria-label="Толық экран" title="Толық экран">${ic(I.full)}</button></div></div>`);
    box.append(v);
    const q = (s) => $(s, v), bgs = $$(".wv-bg", v), figBox = q("[data-f]"), cap = q("[data-c]"), acL = q("[data-l]"), acR = q("[data-r]");
    let au = null, clock = 0, last = 0, playing = false, slide = false, si = -1, ui = null, raf = 0, bgi = 0, rate = 1, ended = false, silent = !A, lit = null, asked = !D.film.ask, pend = null;
    const now = () => (au && !silent ? (pend === null ? au.currentTime : pend) : clock);
    // орнын ауыстыру: сервер бөліп бере алмаса (офлайн, жергілікті сервер), толық жүктелген көшірмесіне көшеміз
    function jump(x) {
      const r = au.seekable, can = au.src.startsWith("blob:") || (r.length && r.end(r.length - 1) >= x);
      if (can) { pend = null; au.currentTime = x; return; }
      pend = x;
      grab(A.src).then((b) => { if (pend === null) return; const t = pend; if (b) au.src = b; pend = null; au.currentTime = t; if (playing && !silent) { const p = au.play(); if (p && p.catch) p.catch(() => {}); } });
    }
    function setBg(name) {
      if (bgs[bgi].dataset.n === name) return;
      bgi = 1 - bgi;
      bgs[bgi].style.backgroundImage = `url("${pic(`${ROOT}assets/img/wings/bg-${name}.svg`)}")`; bgs[bgi].dataset.n = name;
      bgs[bgi].classList.add("on"); bgs[1 - bgi].classList.remove("on");
    }
    function actor(slot, w, m) {
      const f = file(w, m, slot === acR ? "r" : "l");
      if (slot.dataset.f === f) return;
      slot.dataset.f = f; slot.dataset.who = w;
      slot.style.backgroundImage = `url("${pic(f)}")`;
    }
    function fit() {
      const f = figBox.firstElementChild;
      if (!f) return;
      let fs = v.classList.contains("is-slide") ? 26 : 19;
      figBox.classList.add("is-fit");
      figBox.style.fontSize = fs + "px";
      f.style.fontSize = "1em";
      while (fs > 12 && tight(figBox)) { fs -= .5; figBox.style.fontSize = fs + "px"; }
      if (tight(figBox)) figBox.classList.remove("is-fit");
      while (fs > 10 && (figBox.scrollHeight > figBox.clientHeight + 1 || figBox.scrollWidth > figBox.clientWidth + 1)) { fs -= fs > 16 ? 1.5 : .75; figBox.style.fontSize = fs + "px"; }
    }
    function scene(i) {
      if (si === i) return;
      si = i; ui = null;
      const s = S[i];
      q("[data-k]").textContent = `${i + 1} / ${S.length}`;
      q("[data-h]").textContent = s.h;
      setBg(s.bg);
      v.classList.toggle("no-fig", !s.fig);
      figBox.innerHTML = s.fig ? s.fig.innerHTML : "";
      s.ks = [...figBox.querySelectorAll(".wf-k, .wf-draw")].map((e) => [e, parseFloat(e.style.getPropertyValue("--k")) || 0]);
      const mx = s.ks.reduce((m, x) => Math.max(m, x[1]), 0), step = Math.min(1.1, (s.b - s.a) * .6 / (mx + 1));
      s.ks.forEach((x) => { x[2] = s.a + .3 + x[1] * step; });
      const rs = s.u.find((u) => u.w !== left);
      actor(acL, left, "calm"); actor(acR, rs ? rs.w : right0, "calm");
      if (!still()) { figBox.classList.remove("in"); void figBox.offsetWidth; figBox.classList.add("in"); }
      fit();
    }
    function line(u) {
      if (ui === u) return;
      ui = u;
      if (lit) lit.classList.remove("on");
      if (!u) return;
      lit = u.el; lit.classList.add("on");
      const slot = u.w === left ? acL : acR;
      actor(slot, u.w, u.m);
      acL.classList.toggle("on", slot === acL); acR.classList.toggle("on", slot === acR);
      cap.className = "wv-cap " + (slot === acL ? "at-l" : "at-r");
      $("b", cap).textContent = WHO[u.w];
      const ws = u.t.split(/\s+/);
      let c = 0;
      $("span", cap).innerHTML = ws.map((w) => { const x = c / u.t.length; c += w.length + 1; return `<i data-x="${x.toFixed(3)}">${esc(w)}</i>`; }).join(" ");
      u.ws = $$("span i", cap);
    }
    const loud = (x) => (A && A.pk ? +(A.pk[Math.floor(x * 12.5)] || 0) > 2 : Math.sin(x * 21) + Math.sin(x * 13.7) > 0);
    function draw() {
      const x = now();
      let i = S.length - 1;
      while (i > 0 && x < S[i].a) i--;
      scene(i);
      const s = S[i];
      let u = s.u[0];
      s.u.forEach((y) => { if (x >= y.a - .12) u = y; });
      line(u);
      s.ks.forEach((k) => k[0].classList.toggle("on", x >= k[2] || slide));
      if (u.ws) { const p = (x - u.a) / (u.b - u.a); u.ws.forEach((w) => w.classList.toggle("on", p >= +w.dataset.x - .01)); }
      const talk = playing && x >= u.a && x <= u.b && loud(x), slot = u.w === left ? acL : acR, blink = (x % 3.7) < .13;
      [acL, acR].forEach((a) => { a.dataset.fr = a === slot && talk ? "1" : blink && a !== slot ? "2" : "0"; });
      $$(".wv-s", v).forEach((b, j) => { const y = S[j]; b.firstElementChild.style.transform = `scaleX(${Math.max(0, Math.min(1, (x - y.a) / (y.b - y.a))).toFixed(3)})`; if (j === i) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
      q("[data-tm]").textContent = slide ? `${i + 1} / ${S.length}` : `${mmss(x)} / ${mmss(total)}`;
    }
    // болжау сұрағы: фильм өзі тоқтап, жауабыңды күтеді
    const askEnd = D.film.ask ? S[D.film.ask[0]].u[S[D.film.ask[0]].u.length - 1].b + .15 : Infinity;
    function ask() {
      asked = true;
      const [, t, o, r, why] = D.film.ask, bx = q("[data-ask]");
      playing = false; cancelAnimationFrame(raf); if (au && !silent) au.pause();
      state("ask");
      bx.hidden = false;
      bx.innerHTML = `<p class="wv-ak">Болжап көр</p><p class="wv-aq" tabindex="-1">${esc(t)}</p><div class="wv-ao">${order(o, "ask").map((j) => `<button type="button" data-aj="${j}">${esc(o[j])}</button>`).join("")}</div><div class="wv-af" aria-live="polite"></div>`;
      bx.onclick = (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        e.stopPropagation();
        if (b.dataset.aj) {
          $$("[data-aj]", bx).forEach((x) => { x.disabled = true; if (+x.dataset.aj === r) x.classList.add("ok"); else if (x === b) x.classList.add("no"); });
          $(".wv-af", bx).innerHTML = `<p><b>${+b.dataset.aj === r ? "Дұрыс болжадың." : "Болжамың басқаша болды."}</b> ${esc(why)}</p><button type="button" class="wv-go" data-ago>Фильмді жалғастыру</button>`;
          bx.scrollTop = bx.scrollHeight; $("[data-ago]", bx).focus({ preventScroll: true });   // аласа телефонда түсіндірме ұзын болса да, батырмасы көрініп тұрады
        } else if (slide) { bx.hidden = true; state("pause"); go(si + 1); v.focus({ preventScroll: true }); } else { play(); v.focus({ preventScroll: true }); }
      };
      $(".wv-aq", bx).focus({ preventScroll: true });
      if (slide) front();   // слайдта бет жылжып тұруы мүмкін: сұрақ экраннан тыс ашылмайды
    }
    function tick(ts) {
      if (!playing) return;
      if (!au || silent) { clock += Math.min(.25, (ts - (last || ts)) / 1000) * rate; last = ts; if (clock >= total) { clock = total; draw(); finish(); return; } }
      draw();
      if (!asked && now() >= askEnd) return ask();
      raf = requestAnimationFrame(tick);
    }
    // экран оқу құралы: дауыс ойнап тұрғанда үндемейді; дауыссыз фильмде не тоқтап тұрып жылжытқанда - сөзін, слайдта - бүкіл сахнаны айтады
    const hush = () => cap.setAttribute("aria-live", slide || (v.dataset.st === "play" && !silent) ? "off" : "polite");
    const tellSlide = () => { const s = S[Math.max(0, si)]; q("[data-sr]").textContent = slide ? `${si + 1}-слайд, барлығы ${S.length}. ${s.h}${/[.!?]$/.test(s.h) ? "" : "."} ${s.u.map((u) => u.t).join(" ")}` : ""; };
    function state(st) {
      v.dataset.st = st;
      document.body.classList.toggle("wv-on", st === "play" || st === "ask");   // телефонда қалқымалы түйме кейіпкерді жаппайды
      if (st !== "ask") q("[data-ask]").hidden = true;
      hush();
      q("[data-h]").textContent = st === "poster" ? D.film.t : S[Math.max(0, si)].h;
      const p = st === "play";
      q("[data-pp]").innerHTML = ic(p ? I.pause : st === "end" ? I.again : I.play);
      q("[data-pp]").setAttribute("aria-label", p ? "Тоқтату" : st === "end" ? "Қайта көру" : "Ойнату");
      const big = q("[data-big]");
      big.hidden = st === "ask";
      big.innerHTML = p ? "" : ic(st === "end" ? I.again : I.play) + `<span>${st === "end" ? "Қайта көру" : st === "pause" ? "Жалғастыру" : `Фильмді көру<small>${mmss(total)}${A ? ", қазақша дауыспен" : ", мәтінімен"}</small>`}</span>`;
    }
    function finish() { playing = false; ended = true; cancelAnimationFrame(raf); state("end"); told(); }
    const told = () => { if (v.closest(".wt")) return;   // тақта режимінде фильмді сынып көреді: оқушының үлгеріміне кірмейді
      raise("f"); after("f"); if (near) front(); };   // келесі қадамның қатары ойнатқышты биіктетеді: бәрі қайта экранға сыяды
    // Кино күйі: ойнатқыш экранда тұрғанда сабақ жолағы, форматтар қатары мен төменгі мәзір орнын босатады, сурет, сөзі мен батырмалары бірге сыяды (ao-wings.css, .wv-cine)
    let near = false;
    const cine = () => document.body.classList.toggle("wv-cine", near && v.dataset.st !== "poster" && !v.closest(".wt"));
    if ("IntersectionObserver" in window) new IntersectionObserver((es) => { near = es[es.length - 1].intersectionRatio > .5; cine(); }, { threshold: [0, .5] }).observe(v);
    function front() {
      if (v.closest(".wt") || document.fullscreenElement || v.classList.contains("is-full")) return;
      near = true; cine();
      const a = Math.max(0, ($(".topbar") || v).getBoundingClientRect().bottom) + 6, r = v.getBoundingClientRect();
      if (r.top < a - 2 || r.bottom > innerHeight - 4) glide(r.top - a);
    }
    function play() {
      if (slide) setSlide(false);
      if (ended) { ended = false; asked = !D.film.ask; seek(0); } else if (au && !silent && au.ended) return finish();
      if (audio) audio.pause();
      if (A && !au) {
        au = new Audio(blobs[A.src] || ROOT + A.src); au.preload = "auto"; au.playbackRate = rate;
        au.addEventListener("ended", () => { if (v.dataset.st !== "ask") finish(); });   // болжау сұрағы ашық тұрса, жауабын күтеді
        au.addEventListener("error", () => { if (silent) return; clock = au.currentTime || clock; silent = true; last = 0; q("[data-tm]").title = "Дауыс жүктелмеді: мәтінімен ойнап тұр"; });
        au.addEventListener("pause", () => { if (playing && !au.ended && !silent && pend === null) pause(); });
        if (clock) jump(clock);
      }
      playing = true; last = 0; state("play"); front();
      if (au && !silent) { au.playbackRate = rate; const p = au.play(); if (p && p.catch) p.catch(() => { silent = true; last = 0; }); }
      cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
    }
    function pause() { if (!playing) return; playing = false; cancelAnimationFrame(raf); if (au && !silent) au.pause(); state("pause"); draw(); }
    function seek(x) { x = Math.max(0, Math.min(total - .05, x)); clock = x; last = 0; if (au && !silent) jump(x); if (ended && x < total - .1) { ended = false; if (!playing) state("pause"); } if (!playing) { clock = x; draw(); } }
    const go = (i) => { if (v.dataset.st === "ask" && i <= D.film.ask[0]) asked = false; if (slide && !asked && i > D.film.ask[0] && si === D.film.ask[0]) return ask(); i = Math.max(0, Math.min(S.length - 1, i)); if (v.dataset.st === "poster" || v.dataset.st === "ask") state("pause"); seek(S[i].a + (slide || !playing ? .02 : 0)); draw(); if (slide) tellSlide(); if (slide && i === S.length - 1) told(); };
    function setSlide(on) {
      slide = on;
      if (on) { pause(); if (v.dataset.st !== "pause") state("pause"); }
      v.classList.toggle("is-slide", on);
      q("[data-sl]").setAttribute("aria-pressed", String(on));
      draw(); fit(); hush(); tellSlide();
    }
    document.addEventListener("visibilitychange", () => { if (document.hidden && playing && silent) pause(); });
    if (A) ["pointerenter", "touchstart", "focusin"].forEach((n) => v.addEventListener(n, () => grab(A.src), { once: true, passive: true }));   // ниет білінгенде дауысты алдын ала аламыз
    v.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (e.target.closest(".wv-ask")) return;
      if (!b) { if (e.target.closest(".wv-stage")) { if (slide) go(si + 1); else if (playing) pause(); else play(); } return; }
      if (b.matches("[data-big], [data-pp]")) { if (playing) pause(); else play(); if (b.matches("[data-big]")) q("[data-pp]").focus({ preventScroll: true }); }   // үлкен батырма ойнағанда жасырылады: фокус пен бос орын пернесі тоқтатуға көшеді
      else if (b.matches("[data-i]")) go(+b.dataset.i);
      else if (b.matches("[data-sp]")) { const R = [1, 1.25, 1.5, .8]; rate = R[(R.indexOf(rate) + 1) % R.length]; b.textContent = String(rate).replace(".", ",") + "×"; b.setAttribute("aria-label", `Жылдамдығы: ${String(rate).replace(".", ",")} есе`); if (au) au.playbackRate = rate; }
      else if (b.matches("[data-sl]")) setSlide(!slide);
      else if (b.matches("[data-fs]")) full();
    });
    function full() {
      const on = document.fullscreenElement === v || v.classList.contains("is-full");
      if (on) { if (document.fullscreenElement) document.exitFullscreen(); v.classList.remove("is-full"); document.body.classList.remove("wv-lock"); } else if (v.requestFullscreen) v.requestFullscreen().catch(() => { v.classList.add("is-full"); document.body.classList.add("wv-lock"); });
      else { v.classList.add("is-full"); document.body.classList.add("wv-lock"); }   // iPhone: видео емес элементке толық экран жоқ, бүкіл терезені жабамыз
      setTimeout(fit, 60);
    }
    document.addEventListener("fullscreenchange", () => setTimeout(fit, 60));
    v.tabIndex = 0;
    v.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key;
      if (k === " " || k === "k") { if (e.target !== v && e.target.closest("button")) return; e.preventDefault(); if (playing) pause(); else play(); }
      else if (k === "ArrowRight" || k === "PageDown") { e.preventDefault(); e.stopPropagation(); if (slide) go(si + 1); else seek(now() + 5); if (!playing) draw(); }
      else if (k === "ArrowLeft" || k === "PageUp") { e.preventDefault(); e.stopPropagation(); if (slide) go(si - 1); else seek(now() - 5); if (!playing) draw(); }
      else if (k === "f") { e.preventDefault(); full(); }
      else if (k === "Escape" && v.classList.contains("is-full")) { e.preventDefault(); full(); }
    });
    S.forEach((s) => s.u.forEach((u) => { u.el.addEventListener("click", () => { if (String(getSelection())) return; if (v.dataset.st === "poster" || slide) { if (slide) setSlide(false); state("pause"); } seek(u.a); draw(); }); }));
    if (window.ResizeObserver) new ResizeObserver(() => fit()).observe(figBox); else addEventListener("resize", fit);
    $("[data-film-text]", panel).open = false;
    // бастапқы кадр: бірінші сахнаның көрінісі, атауы, екі кейіпкер
    draw();
    state("poster");
    return { play, pause, fit, seek, go, small() { if (v.classList.contains("is-full")) full(); }, __b: (i) => S[i].b - .1, get total() { return total; }, get playing() { return playing; } };
  }

  // ================================================================ 2. тыңдау: әңгіме мен сұрақ-жауап
  function Listen(panel) {
    const box = $("[data-tracks]", panel);
    const T = [];
    const lines = { f: () => $$(".wv-list p[data-who]").map((p) => [p.getAttribute("data-who"), $("span", p).textContent]), q: () => $$("[data-qa] li", panel).map((p) => [p.getAttribute("data-who"), p.textContent]) };
    $$("[data-track]", box).forEach((d) => {
      const k = d.getAttribute("data-track"), a = $("audio", d), M = k === "f" ? D.film.a : D.rec, L = lines[k]();
      a.controls = false;
      const src = M.src, file = a.getAttribute("src"), nm = $("h4", d).textContent;   // екі ойнатқыш бірдей аталмайды: экран оқу құралы қайсысы екенін естиді
      d.setAttribute("role", "group"); d.setAttribute("aria-label", nm);
      grab(src).then((b) => { if (b && a.paused && !a.currentTime) a.src = b; });
      const u = el(`<div class="wa-u"><div class="wa-r"><button type="button" class="wa-pp" aria-label="Ойнату: ${esc(nm)}">${ic(I.play)}</button>
        <div class="wa-w"><canvas aria-hidden="true"></canvas><input type="range" min="0" max="${M.d.toFixed(1)}" step="0.1" value="0" aria-label="Аудионың орны: ${esc(nm)}"></div></div>
        <div class="wa-r wa-c"><button type="button" data-b10 aria-label="10 с артқа: ${esc(nm)}">${ic(I.back10)} 10 с</button><button type="button" data-rt aria-label="Жылдамдығы: 1 есе">1×</button><a href="${esc(file)}" download>Жүктеп алу</a><span class="wa-time">0:00 / ${mmss(M.d)}</span></div>
        <p class="wa-now" data-now hidden></p></div>`);
      d.append(u);
      const cv = $("canvas", u), rg = $("input", u), pp = $(".wa-pp", u), nowEl = $("[data-now]", u), tm = $(".wa-time", u);
      const N = 96, bars = Array.from({ length: N }, (_, i) => { const s = Math.floor(i * M.pk.length / N), e = Math.max(s + 1, Math.floor((i + 1) * M.pk.length / N)); let m = 0; for (let j = s; j < e; j++) m = Math.max(m, +M.pk[j]); return m; });
      function wave() {
        const r = devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
        if (!w) return;
        cv.width = w * r; cv.height = h * r;
        const g = cv.getContext("2d"), cs = getComputedStyle(u), p = a.currentTime / M.d, bw = w / N;
        g.scale(r, r);
        bars.forEach((b, i) => { const bh = Math.max(3, b / 9 * (h - 4)); g.fillStyle = i / N < p ? cs.getPropertyValue("--wa-on") : cs.getPropertyValue("--wa-off"); g.beginPath(); g.roundRect ? g.roundRect(i * bw + 1, (h - bh) / 2, Math.max(1.5, bw - 2), bh, 2) : g.rect(i * bw + 1, (h - bh) / 2, Math.max(1.5, bw - 2), bh); g.fill(); });
      }
      let ln = -2;
      function show() {
        const x = a.currentTime;
        rg.value = x; rg.setAttribute("aria-valuetext", mmss(x)); tm.textContent = `${mmss(x)} / ${mmss(M.d)}`;
        let i = -1;
        M.u.forEach((y, j) => { if (x >= y[0] - .1) i = j; });
        const gap = k === "q" && i >= 0 && L[i][0] === "N" && i < M.u.length - 1 && i > 0 && x > M.u[i][1] + .15;
        const key = gap ? i + .5 : i;
        if (key !== ln) { ln = key; if (i >= 0) { nowEl.hidden = false; nowEl.className = "wa-now" + (gap ? " is-gap" : ""); nowEl.innerHTML = gap ? `<b>Сенің кезегің</b> ${esc(L[i][1])} <em>Жауабын дауыстап айт.</em>` : `<b>${WHO[L[i][0].toLowerCase()]}:</b> ${esc(L[i][1])}`; } }
        wave();
      }
      const setPP = () => { pp.innerHTML = ic(a.paused ? I.play : I.pause); pp.setAttribute("aria-label", `${a.paused ? "Ойнату" : "Тоқтату"}: ${nm}`); };
      pp.addEventListener("click", () => { if (a.paused) { if (film) film.pause(); T.forEach((x) => { if (x !== a) x.pause(); }); const p = a.play(); if (p && p.catch) p.catch(() => { nowEl.hidden = false; nowEl.textContent = "Дауыс жүктелмеді: интернетті тексер. Мәтіні төменде."; }); media(k); } else a.pause(); });
      a.addEventListener("play", setPP); a.addEventListener("pause", setPP); a.addEventListener("timeupdate", show);
      a.addEventListener("ended", () => {   // келесі қадам біткен ойнатқыштың дәл астында шығады; оқушы бетті айналдырып кетсе, орнынан қозғамаймыз
        const r = d.getBoundingClientRect();
        raise("a"); after("a"); d.after(foots.a); setPP();
        if (r.bottom > 0 && r.top < innerHeight) keep(d, foots.a);
      });
      rg.addEventListener("input", () => { a.currentTime = +rg.value; show(); });
      $("[data-b10]", u).addEventListener("click", () => { a.currentTime = Math.max(0, a.currentTime - 10); show(); });
      $("[data-rt]", u).addEventListener("click", (e) => { const R = [1, 1.25, 1.5, .8], r = R[(R.indexOf(a.playbackRate) + 1) % R.length]; a.playbackRate = r; const s = String(r).replace(".", ","); e.currentTarget.textContent = s + "×"; e.currentTarget.setAttribute("aria-label", `Жылдамдығы: ${s} есе`); });
      if (window.ResizeObserver) new ResizeObserver(wave).observe(cv);
      wave();
      T.push(a);
    });
    function media(k) {
      if (!("mediaSession" in navigator) || !window.MediaMetadata) return;
      navigator.mediaSession.metadata = new MediaMetadata({ title: D.kk + (k === "q" ? ": сұрақ-жауап" : ""), artist: "AO17", album: D.ac, artwork: [{ src: ROOT + "assets/img/icon.svg", type: "image/svg+xml" }] });
    }
    return { pause() { T.forEach((a) => a.pause()); } };
  }

  // ================================================================ 3. жағдаят: таңдау, салдар, кейде тармақ (4-мәні - келесі қадамның индексі, -1 - соңы)
  // Соңы ұпайға сай, бірақ салдары ауыр таңдау болса (0 ұпай не оқиғаны ерте үзген әлсіз жол), үздік соңы берілмейді
  function ending(C, log) {
    const N = C.steps.length, o = log.map(([k, j]) => C.steps[k].o[j]), sum = o.reduce((a, x) => a + x[1], 0), max = log.length * 2, sc = max === N * 2 ? sum : Math.round(sum / (max || 1) * N * 2);
    const hurt = C.end.length > 1 && o.some((x) => !x[1] || (x[3] < 0 && x[1] < 2));
    return { sum, max, sc, hurt: hurt && sc >= C.end[0][0], end: C.end.find((x, i) => sc >= x[0] && (i || !hurt)) || C.end[C.end.length - 1] };
  }
  function Case(box) {
    const C = D.case, N = C.steps.length;
    const left = (k) => { const o = k >= 0 && k < N && C.steps[k].o.find((x) => x[1] === 2); return o ? 1 + left(o.length > 3 ? o[3] : k + 1) : 0; };   // үздік жолда қалған шешім: тармақтың қадамы оған түскенде ғана қосылады
    let i = 0, log = [];
    function start(focus) { i = 0; log = []; drop("s"); step(focus); }
    function step(focus) {
      const s = C.steps[i];
      box.innerHTML = `<div class="wc"><p class="wc-n">${log.length + 1}-қадам${C.steps.some((x) => x.o.some((o) => o.length > 3)) ? "" : `, барлығы ${N}`}</p><div class="wc-pr" aria-hidden="true">${Array.from({ length: log.length + left(i) }, (_, j) => `<i class="${j < log.length ? "p" + log[j][2] : j === log.length ? "on" : ""}"></i>`).join("")}</div>
        <p class="wc-q" tabindex="-1">${esc(s.q)}</p><div class="wc-o">${order(s.o.map((o) => o[0]), "case" + i).map((j) => `<button type="button" data-j="${j}">${esc(s.o[j][0])}</button>`).join("")}</div><div class="wc-f" aria-live="polite"></div></div>`;
      if (focus) { $(".wc-q", box).focus({ preventScroll: true }); keep(box); }
    }
    const next = (o) => (o.length > 3 ? o[3] : i + 1);
    function pick(j) {
      const o = C.steps[i].o[j], n = next(o);
      log.push([i, j, o[1]]);
      $$(".wc-o button", box).forEach((b) => { b.disabled = true; if (+b.dataset.j === j) b.classList.add("is-p" + o[1]); });
      $(".wc-f", box).innerHTML = `<p class="wc-r p${o[1]}"><b>${["Салдары ауыр", "Жартылай дұрыс", "Жақсы шешім"][o[1]]}.</b> ${esc(o[2])}</p><button type="button" class="btn gold" data-n="${n}">${n >= 0 && n < N ? "Келесі қадам" : "Қорытындысын көру"}</button>`;
      $("[data-n]", box).focus({ preventScroll: true }); keep(box, $(".wc-f", box));
    }
    function end() {
      const { sum, max, sc, hurt, end: e } = ending(C, log);
      count("s", sc);
      box.innerHTML = `<div class="wc wc-e"><p class="wc-n">Қорытынды: ${sum} / ${max} ұпай</p><p class="wc-t" tabindex="-1">${esc(e[1])}</p><p>${esc(e[2])}</p>${hurt ? '<p class="wc-r p1">Ұпайың көп, бірақ бір шешіміңнің салдары ауыр болды. Үздік соңы оқиғадан ондай қателіксіз өткенде ғана ашылады.</p>' : ""}
        <ol class="wc-l">${log.map(([k, j]) => { const o = C.steps[k].o[j], best = C.steps[k].o.find((x) => x[1] === 2); return `<li class="p${o[1]}"><b>${esc(o[0])}</b>${o[1] < 2 ? `<span>Күштірегі: ${esc(best[0])}</span>` : ""}</li>`; }).join("")}</ol>
        <p><button type="button" class="btn secondary" data-again>Басқаша шешіп көру</button></p></div>`;
      $(".wc-t", box).focus({ preventScroll: true });
      raise("s"); after("s"); keep(box);
    }
    box.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.j) pick(+b.dataset.j);
      else if (b.dataset.n) { i = +b.dataset.n; if (i >= 0 && i < N) step(true); else end(); }
      else if (b.matches("[data-again]")) start(true);
    });
    start();
  }

  // ---------------------------------------------------------------- комикс: соңғы кадрдан кейін сабақтың бір тұжырымы. Қанат жауаптан кейін көтеріледі
  function Comic(panel) {
    const [t, r, why] = D.facts[hash(`${D.aid}.${LID}.comic`) % D.facts.length];
    const box = el(`<div class="wc wc-1"><p class="wc-n">Комикстен кейінгі бір сұрақ: рас па, жалған ба?</p><p class="wc-q">${esc(t)}</p><div class="wc-o is-2"><button type="button" data-j="1">Рас</button><button type="button" data-j="0">Жалған</button></div><div class="wc-f" aria-live="polite"></div></div>`);
    panel.append(box);
    box.addEventListener("click", (e) => {
      const b = e.target.closest("[data-j]");
      if (!b) return;
      const good = +b.dataset.j === r;
      $$("[data-j]", box).forEach((x) => { x.disabled = true; if (+x.dataset.j === r) x.classList.add("is-p2"); else if (x === b) x.classList.add("is-p0"); });
      $(".wc-f", box).innerHTML = `<p class="wc-r p${good ? 2 : 0}" tabindex="-1"><b>${good ? "Дұрыс." : `Дұрысы: ${r ? "рас" : "жалған"}.`}</b> ${esc(why)}</p>`;
      $(".wc-r", box).focus({ preventScroll: true });
      if (window.AO17Career && AO17Career.note) AO17Career.note("f", t, good);
      raise("c"); after("c"); keep(box, foots.c);
    });
  }

  /* ---------------------------------------------------------------- құрал: қанат бір басқаннан емес, жұмыстан көтеріледі.
     Құралдың өз белгісі: «Сынап көр» түгел орындалды, нәтижесі академияның қорытынды пакетіне жарады (career.js, PACK) не күйінде ok бар. Белгісі жоқ
     құралда - кемінде үш түрлі өрісі (өрісі одан аз құралда - біреуі) қолданылып, құрал экранда 40 секунд тұрғанда; белгісі оқушыға көрінбейтін құралда ол әлі шықпаса - 2 минут жұмыстан кейін. «Сынап көр» болса, тек сонымен. */
  function Tool(app) {
    const T = app.getAttribute("data-tool"), FIELD = "button, input, select, textarea", used = new Set();
    const hint = el(`<p class="wg-tq">${$("#tool .mk-try") ? "Бұл қанат «Сынап көр» тапсырмаларының бәрін орындағанда көтеріледі." : "Бұл қанат құралмен жұмыс істегенде көтеріледі: мәндерін не жауаптарын өзгертіп көр де, нәтижесін бір-екі минут зертте."}</p>`);
    app.before(hint);
    const own = () => {   // true - өз белгісі шықты, false - әлі жоқ, null - ондай белгісі мүлде жоқ
      const li = $$("#tool .mk-try li"), s = load(), P = (window.AO17Career || {}).PACK || {}, f = P[T] || P[{ interview: "iv", swimlane: "asis", bottleneck: "tobe", workflow: "flow", model: "api" }[T]];
      if (li.length) return li.every((x) => x.classList.contains("is-ok"));
      if (f) try { return !!f(s); } catch (e) { return false; }
      return s[T] && typeof s[T].ok === "boolean" ? s[T].ok : null;
    };
    const name = (c) => [c.tagName, c.name, c.id, ...Object.entries(c.dataset).flat(), c.tagName === "BUTTON" ? c.textContent.trim().slice(0, 24) : ""].join("|");
    let h = 0, sec = 0, was = null;
    document.addEventListener("ao17:wing", () => { if (raised().t) { clearInterval(h); hint.remove(); } });   // қанатты код зертханасы да көтереді
    const tick = () => {
      const r = app.getBoundingClientRect();
      if (document.hidden || r.bottom < 0 || r.top > innerHeight) return;
      sec++;
      const all = new Set($$(FIELD, app).map(name)).size < 3 ? 1 : 3;   // бір ғана жазу өрісі бар құрал да бар
      if (!(own() === true && was !== true) && !(used.size >= all && sec >= (was !== false ? 40 : $("#tool .mk-try") ? Infinity : 120))) return;
      clearInterval(h); raise("t"); after("t"); hint.remove();
    };
    const on = (e) => {
      const c = e.isTrusted && e.target.closest(`${FIELD}, canvas, svg, [tabindex]`);
      if (!c || !app.contains(c) || raised().t) return;
      if (!h) { was = own(); h = setInterval(tick, 1000); }   // бұрыннан дұрыс тұрған күй (басқа сабақтан не бастапқы мәннен) белгі емес
      if (!/click|pointerdown/.test(e.type) || !c.matches("input, select, textarea")) used.add(name(c));   // өрісті басу - әлі жұмыс емес, мәні өзгергенде саналады
    };
    ["input", "change", "click", "pointerdown"].forEach((t) => app.addEventListener(t, on));
  }

  // ================================================================ 4. карточка: Лейтнер (1, 3, 7, 14, 30 күн)
  const day = (d) => { const x = new Date(Date.now() + (d || 0) * 864e5); return new Date(x.getTime() - x.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  // g: 0 - білмедім, 1 - қиналдым, 2 - білдім. Кезегі келмеген карточка алға жылжымайды: бір күнде екі рет «Білдім» - бір қайталау, ал «Білмедімнен» кейінгі «Білдім» ертең қайта сұралады
  function grade(c, g) {
    c = c && typeof c === "object" ? c : { box: 0, n: 0 };
    const n = (c.n || 0) + 1;
    if (g && c.box && c.due > day() && c.due <= day(DAYS[5])) return { box: c.box, due: c.due, n };
    const b = g === 0 ? 1 : g === 1 ? Math.max(1, Math.min(5, c.box || 1)) : Math.min(5, (c.box || 0) + 1);
    return { box: b, due: day(DAYS[b]), n };
  }
  const inDays = (iso) => { const n = Math.round((new Date(iso) - new Date(day())) / 864e5); return n === 1 ? "ертең" : `${n} күннен кейін`; };
  function Cards(panel) {
    const box = $("[data-cards]", panel);
    $("[data-terms]", panel).open = false;
    let q = D.terms.map((_, i) => i), done = 0, flip = false, res = {};
    const all = q.length;
    function draw(focus) {
      if (!q.length) return end();
      const t = D.terms[q[0]], c = (fmt().srs || {})[`${LID}-${t[4]}`];
      flip = false;
      box.innerHTML = `<div class="wk"><p class="wk-n">${done} / ${all} карточка${c ? ` · ${c.box}-қорап` : ""}</p>
        <button type="button" class="wk-c" data-flip><span class="wk-in"><span class="wk-f"><b>${esc(t[0])}</b><i lang="en">${esc(t[1])}</i><em>Алдымен өзің айт, сосын аудар</em></span><span class="wk-bk" aria-hidden="true"><span>${esc(t[2])}</span>${t[3] ? `<em>Мысалы: ${esc(t[3])}</em>` : ""}</span></span></button>
        <p class="wk-a" hidden>${["Білмедім", "Қиналдым", "Білдім"].map((x, g) => `<button type="button" data-g="${g}">${x}<small>${inDays(grade(c, g).due)}</small></button>`).join("")}</p><p class="mk-sr" aria-live="polite" data-live></p></div>`;
      if (focus) { $("[data-flip]", box).focus({ preventScroll: true }); keep(box); }
    }
    function end() {
      const by = {};
      Object.values(res).forEach((d) => { by[d] = (by[d] || 0) + 1; });
      const txt = Object.keys(by).sort().map((d) => `${inDays(d)} ${by[d]}`).join(", ");
      box.innerHTML = `<div class="wk wk-e"><p class="wc-t" tabindex="-1">Барлық карточка өтілді</p><p>Келесі қайталау: ${txt} карточка.</p><p><button type="button" class="btn secondary" data-re>Тағы бір рет</button> <a class="btn secondary" href="review.html">Академияның барлық карточкасы</a></p></div>`;
      $(".wc-t", box).focus({ preventScroll: true });
      raise("k"); after("k"); keep(box);
    }
    box.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.matches("[data-flip]")) {
        flip = !flip;
        b.classList.toggle("is-flip", flip);
        $(".wk-bk", b).setAttribute("aria-hidden", String(!flip)); $(".wk-f", b).setAttribute("aria-hidden", String(flip));
        $(".wk-a", box).hidden = false; keep(box, $(".wk-a", box));
        const t = D.terms[q[0]];
        $("[data-live]", box).textContent = flip ? t[2] + (t[3] ? ` Мысалы: ${t[3]}` : "") : "";
      } else if (b.dataset.g) {
        const i = q.shift(), g = +b.dataset.g, k = `${LID}-${D.terms[i][4]}`;
        put((f) => { const s = sub(f, "srs"); s[k] = grade(s[k], g); res[k] = s[k].due; });
        if (g === 0) q.push(i); else done++;
        draw(true);
      } else if (b.matches("[data-re]")) { q = D.terms.map((_, i) => i); done = 0; res = {}; drop("k"); draw(true); }
    });
    draw();
  }

  // ================================================================ 5. қолдану сұрақтары: әр нұсқаның өз түсіндірмесі бар
  function Deep(box) {
    let i = 0, ok = 0;
    const Q = D.quiz;
    function show(focus) {
      const [t, o] = Q[i];
      box.innerHTML = `<div class="wq"><p class="wc-n">${i + 1} / ${Q.length}</p><p class="wc-q" tabindex="-1">${esc(t)}</p><div class="wc-o">${order(o, "deep" + i).map((j) => `<button type="button" data-j="${j}">${esc(o[j])}</button>`).join("")}</div><div class="wc-f" aria-live="polite"></div></div>`;
      if (focus) { $(".wc-q", box).focus({ preventScroll: true }); keep(box); }
    }
    box.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.j) {
        const j = +b.dataset.j, [, o, r, why] = Q[i], good = j === r;
        if (good) ok++;
        if (window.AO17Career && AO17Career.note) AO17Career.note("q", Q[i][0], good);   // қатесі review.html-де қайта келеді
        $$(".wc-o button", box).forEach((x) => { x.disabled = true; if (+x.dataset.j === r) x.classList.add("is-p2"); else if (x === b) x.classList.add("is-p0"); });
        $(".wc-f", box).innerHTML = `<p class="wc-r p${good ? 2 : 0}"><b>${good ? "Дұрыс." : "Бұл нұсқа емес."}</b> ${esc(why[j])}</p>${good ? "" : `<p class="wc-r p2"><b>Дұрысы: ${esc(o[r])}${/[.!?]$/.test(o[r]) ? "" : "."}</b> ${esc(why[r])}</p>`}<button type="button" class="btn gold" data-n>${i + 1 < Q.length ? "Келесі сұрақ" : "Нәтижесі"}</button>`;
        $("[data-n]", box).focus({ preventScroll: true }); keep(box, $(".wc-f", box));
      } else if (b.matches("[data-n]")) {
        i++;
        if (i < Q.length) return show(true);
        count("q", ok);
        box.innerHTML = `<div class="wq"><p class="wc-t" tabindex="-1">${ok} / ${Q.length} дұрыс</p><p>${ok === Q.length ? "Білгеніңді жаңа жағдайда да қолдана аласың." : "Қате кеткен сұрақтың түсіндірмесін сабақ мәтінімен салыстыр. Ертең ол <a href=\"review.html\">карточкаларды қайталау</a> бетінде қайта келеді."}</p><button type="button" class="btn secondary" data-re>Қайта шешу</button></div>`;
        $(".wc-t", box).focus({ preventScroll: true }); keep(box);
      } else if (b.matches("[data-re]")) { i = 0; ok = 0; show(true); }
    });
    show();
  }

  // ---------------------------------------------------------------- есеп: санын өзің жазасың
  const numOf = (t) => { const x = String(t).replace(/[\s\u00a0₸%]/g, "").replace(/−/g, "-").replace(",", "."); return x && /^-?\d*\.?\d+$/.test(x) ? +x : NaN; };
  function Nums(ol) {
    const L = $$("li", ol);
    let done = 0;
    L.forEach((li, k) => {
      const inp = $("input", li), ans = +li.getAttribute("data-ans"), tol = Math.max(+li.getAttribute("data-tol") || 0, 1e-9), d = $("details", li);
      const go = el('<button type="button" class="btn secondary">Жауап беру</button>'), out = el('<p class="wn-f" aria-live="polite"></p>');
      let miss = 0, ok = false;
      $(".wn-r", li).append(go); $(".wn-r", li).after(out);
      const check = () => {
        const x = numOf(inp.value);
        if (Number.isNaN(x)) { out.className = "wn-f"; out.textContent = "Жауабыңды санмен жаз. Бөлшекті үтірмен де, нүктемен де жазуға болады."; return; }
        const good = Math.abs(x - ans) <= tol;
        out.className = "wn-f " + (good ? "p2" : "p0");
        if (good) { out.textContent = miss ? "Дұрыс! Енді шешуіңді үлгісімен салыстыр." : "Бірінші рет-ақ дұрыс!"; if (!ok) { ok = true; done++; count("n", done); } d.open = true; return; }
        miss++;
        out.textContent = Math.abs(x) > 0 && (Math.abs(x / ans - 100) < .5 || Math.abs(ans / x - 100) < .5) ? "Пайызды бөлшекке айналдыруды қайта қара: жүз есе айырма бар." : miss < 2 ? "Әзірге дұрыс емес. Шартты қайта оқып, амалдарын қағазға жаз." : "Тағы дұрыс емес. Шешуінің бірінші қадамын қарап ал.";
      };
      go.addEventListener("click", check);
      inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); check(); } });
      inp.setAttribute("aria-label", `${k + 1}-есептің жауабы`);
    });
  }

  // ---------------------------------------------------------------- ағылшынша айту: үлгіні тыңдау, өз дауысыңды жазып салыстыру (жазба ешқайда жіберілмейді)
  function Speak(ol) {
    const canSay = "speechSynthesis" in window && window.SpeechSynthesisUtterance, canRec = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
    let rec = null;
    $$("li", ol).forEach((li) => {
      const row = el('<p class="we-r"></p>'), p = $("[data-en]", li);
      if (canRec) {
        const b = el('<button type="button" class="btn secondary">Жауабымды жазу</button>'), au = el('<audio controls hidden></audio>'), note = el('<span class="we-n" aria-live="polite"></span>');
        b.addEventListener("click", async () => {
          if (rec) { rec.stop(); return; }
          try {
            const st = await navigator.mediaDevices.getUserMedia({ audio: true }), parts = [];
            rec = new MediaRecorder(st);
            rec.ondataavailable = (e) => parts.push(e.data);
            rec.onstop = () => { st.getTracks().forEach((t) => t.stop()); rec = null; b.textContent = "Қайта жазу"; if (au.src) URL.revokeObjectURL(au.src); au.src = URL.createObjectURL(new Blob(parts, { type: parts[0] ? parts[0].type : "audio/webm" })); au.hidden = false; note.textContent = "Жазба дайын. Тыңдап, үлгімен салыстыр."; };
            rec.start(); b.textContent = "Тоқтату"; note.textContent = "Жазылып жатыр...";
            setTimeout(() => { if (rec && rec.state === "recording") rec.stop(); }, 90000);
          } catch (e) { rec = null; note.textContent = "Микрофонға рұқсат берілмеді: дауыстап айтып, үлгісімен салыстыра бер."; }
        });
        row.append(b, au, note);
      }
      if (canSay) {
        const b = el('<button type="button" class="btn secondary">Үлгіні тыңдау</button>');
        b.addEventListener("click", () => { const y = speechSynthesis; y.cancel(); const u = new SpeechSynthesisUtterance(p.textContent), v = y.getVoices().find((x) => /^en/i.test(x.lang)); u.lang = v ? v.lang : "en-US"; if (v) u.voice = v; u.rate = .92; y.speak(u); });
        $("details", li).append(el('<p class="we-r"></p>')); $("details .we-r", li).append(b);
      }
      if (row.childNodes.length) $("details", li).before(row);
    });
  }

  // ---------------------------------------------------------------- қатені тап: қате жолдарды белгілеу
  function Bug(box) {
    const bad = new Map(D.bug.bad), ol = $(".wb-l", box), pre = box.parentNode.querySelector("pre.pro-code"), ans = box.parentNode.querySelector(".pro-ans"), dt = $("details", box) || ans;
    const L = $$("li", ol).map((li, i) => ({ n: i + 1, t: li.textContent.replace(/\u00a0/g, " ") }));
    if (pre && ans) pre.hidden = true;
    ol.innerHTML = L.map((x) => `<li value="${x.n}">${x.t.trim() ? `<button type="button" aria-pressed="false" data-ln="${x.n}">${esc(x.t)}</button>` : "<span>&#160;</span>"}</li>`).join("");
    const go = el('<p class="wb-a"><button type="button" class="btn gold" data-chk>Белгілеп болдым</button> <span class="wb-f" aria-live="polite"></span></p>'), out = $(".wb-f", go);
    ol.after(go);
    let tries = 0, over = false;
    dt.addEventListener("toggle", () => { if (dt.open && !over) { over = true; reveal(); out.textContent = "Түсіндірмесі ашылды: қате жолдар белгіленді."; } });
    const reveal = () => $$("[data-ln]", ol).forEach((b) => { if (bad.has(+b.dataset.ln)) { b.classList.add("is-bad"); if (!b.nextElementSibling) b.after(el(`<em>${esc(bad.get(+b.dataset.ln))}</em>`)); } });
    ol.addEventListener("click", (e) => { const b = e.target.closest("[data-ln]"); if (!b || over || b.classList.contains("is-bad")) return; b.classList.remove("is-ok"); b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true")); });
    $("[data-chk]", go).addEventListener("click", () => {
      if (over) return;
      const on = $$('[aria-pressed="true"]', ol).map((b) => +b.dataset.ln);
      if (!on.length) { out.textContent = "Алдымен қате деп ойлаған жолыңды бас."; return; }
      tries++;
      const hit = on.filter((n) => bad.has(n)), extra = on.filter((n) => !bad.has(n));
      $$("[data-ln]", ol).forEach((b) => { const n = +b.dataset.ln; if (hit.includes(n)) { b.classList.add("is-bad"); if (!b.nextElementSibling) b.after(el(`<em>${esc(bad.get(n))}</em>`)); } else if (extra.includes(n)) { b.classList.add("is-ok"); b.setAttribute("aria-pressed", "false"); } });
      if (hit.length === bad.size) { over = true; out.textContent = `Бәрін таптың: ${bad.size} / ${bad.size}, ${tries} рет белгіледің.`; count("b", tries === 1 && !extra.length ? 2 : 1); dt.open = true; return; }
      out.textContent = `Табылғаны: ${hit.length} / ${bad.size}.` + (extra.length ? ` ${extra.join(", ")}-жолда қате жоқ.` : "") + (tries >= 3 ? " Қиналсаң, төмендегі түсіндірмені аш." : " Тағы ізде.");
    });
  }

  // ---------------------------------------------------------------- код зертханасы: браузердегі Python (Pyodide) не SQLite (sql.js)
  function Lab(box) {
    const T = D.lab, sql = T.lang === "sql", old = text("c"), K = () => window.CS50KZ;
    box.innerHTML = `<textarea class="wl-t" rows="${Math.min(18, Math.max(9, (old || T.starter).split("\n").length + 2))}" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="${sql ? "SQL сұранысы" : "Python коды"}" aria-describedby="wl-keys"></textarea>
      <p class="wl-a"><button type="button" class="btn gold" data-run>Іске қосу</button> <button type="button" class="btn secondary" data-rst>Бастапқы код</button> <span data-ls role="status"></span></p>
      <p class="wl-h" id="wl-keys">Ctrl + Enter - іске қосу. Tab - шегініс; Esc, сосын Tab - редактордан шығу.</p><div class="wl-o" data-lo aria-live="polite"></div>`;
    const ta = $("textarea", box), st = $("[data-ls]", box), out = $("[data-lo]", box), rb = $("[data-run]", box);
    ta.value = old || T.starter;
    let h = 0, busy = false;
    const keep = () => { clearTimeout(h); h = setTimeout(() => put((f) => { sub(f, "c")[LID] = ta.value.slice(0, 6000); }), 600); };
    const ed = window.AO17Editor ? window.AO17Editor.attach(ta, { onRun: run, onInput: keep }) : null;
    if (!ed) { ta.addEventListener("input", keep); $(".wl-h", box).remove(); }
    const list = (rows) => `<ul class="wl-r">${rows.map((r) => `<li class="${r[0] ? "p2" : "p0"}"><b>${r[0] ? "✓" : "✗"} ${esc(r[1])}</b>${r[0] ? "" : `<span>${r[2]}</span>`}</li>`).join("")}</ul>`;
    async function py() {
      for (let i = 0; i < 100 && !(K() && K().getPyodide); i++) await new Promise((r) => setTimeout(r, 100));
      const p = await K().getPyodide(), run = p.globals.get("__cs50kz_run");
      const tail = `\n\nimport json as __j\n__r = []\nfor __e in __j.loads(${JSON.stringify(JSON.stringify(T.tests.map((t) => t[0])))}):\n    try:\n        __r.append([1, repr(eval(__e))])\n    except BaseException as __x:\n        __r.append([0, type(__x).__name__ + ": " + str(__x)])\nprint("\\x01" + __j.dumps(__r))\n`;
      const res = run(ta.value + tail, p.toPy([]), null, null, 3000000, 1), a = res.toJs(); res.destroy(); run.destroy();
      const [txt, rest] = String(a[0]).split("\x01");
      if (!rest) { const m = /line (\d+)/.exec(a[1] || ""), n = m ? +m[1] : 0; if (ed && n) ed.mark(Math.min(n, ta.value.split("\n").length), true); return { bad: a[1] || "Код аяқталмады", txt }; }
      const R = JSON.parse(rest);
      return { txt, rows: T.tests.map((t, i) => [R[i][0] === 1 && R[i][1] === t[1], t[2], R[i][0] ? `<code>${esc(t[0])}</code> → сенде <code>${esc(R[i][1])}</code>, керегі <code>${esc(t[1])}</code>` : `<code>${esc(t[0])}</code> → ${esc(R[i][1])}`]) };
    }
    let lib = null;
    async function db() {
      if (!lib) { const wasm = /^https?:/.test(location.protocol) && typeof WebAssembly === "object"; lib = K().loadScript("assets/vendor/sqljs/" + (wasm ? "sql-wasm.js" : "sql-asm.js")).then(() => window.initSqlJs({ locateFile: (f) => ROOT + "assets/vendor/sqljs/" + f })).catch((e) => { lib = null; throw e; }); }
      const S = await lib, d = new S.Database();
      d.run(T.setup);
      let r;
      try { r = d.exec(ta.value); } catch (e) { d.close(); return { bad: String(e.message || e), txt: "" }; }
      d.close();
      const g = r[r.length - 1], W = T.tests, cell = (x) => (x === null ? "NULL" : typeof x === "number" ? String(Math.round(x * 1e6) / 1e6) : String(x));
      if (!g) return { bad: "Сұраныс бірде-бір жол қайтармады.", txt: "" };
      const A = g.values.map((x) => x.map(cell).join("\u0001")), B = W.rows.map((x) => x.map(cell).join("\u0001")), same = W.ord ? A.join("\n") === B.join("\n") : A.slice().sort().join("\n") === B.slice().sort().join("\n");
      const tb = `<div class="wg-tb" role="region" aria-label="Нәтиже" tabindex="0"><table><thead><tr>${g.columns.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${g.values.slice(0, 12).map((x) => `<tr>${x.map((c) => `<td>${esc(cell(c))}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
      return { html: tb, rows: [[g.columns.length === W.cols, "Баған саны", `керегі ${W.cols}, сенде ${g.columns.length}`], [A.length === B.length, "Жол саны", `керегі ${B.length}, сенде ${A.length}`], [same, W.ord ? "Мәндері мен реті" : "Мәндері", "нәтиженің кемінде бір ұяшығы күтілгеннен басқа"]] };
    }
    async function run() {
      if (busy) return;
      busy = true; rb.setAttribute("aria-disabled", "true"); if (ed) ed.mark(0);   // disabled емес: фокус батырмада қалады
      st.textContent = "Орындалып жатыр. Бірінші рет орта жүктеледі...";
      try {
        const r = await (sql ? db() : py()), ok = !r.bad && r.rows.every((x) => x[0]);
        out.innerHTML = (r.bad ? `<p class="wl-e"><b>Код орындалмады.</b> <code>${esc(r.bad)}</code></p>` : "") + (r.txt && r.txt.trim() ? `<pre class="wl-p" tabindex="0">${esc(r.txt.trim().slice(0, 1500))}</pre>` : "") + (r.html || "") + (r.rows ? list(r.rows) : "") + (ok ? '<p class="wl-k"><b>Барлық тест өтті.</b> Енді кодыңды біреуге түсіндіріп көр: әр жолы не үшін керек?</p>' : "");
        st.textContent = "";
        if (ok) { count("l", 1); raise("t"); after("t"); }
      } catch (e) { st.textContent = ""; out.innerHTML = '<p class="wl-e"><b>Орта жүктелмеді.</b> Интернетті тексеріп, қайта іске қос. Кодың сақталды.</p>'; }
      busy = false; rb.removeAttribute("aria-disabled");
    }
    rb.addEventListener("click", run);
    $("[data-rst]", box).addEventListener("click", () => { ta.value = T.starter; if (ed) ed.refresh(); put((f) => { delete sub(f, "c")[LID]; }); out.innerHTML = ""; ta.focus(); });
  }

  // ---------------------------------------------------------------- дербес тапсырманы өзің бағалау
  function Rubric(t) {
    const say = $("[data-rub-s]"), v = [].concat((fmt().r || {})[LID] || []).slice(0, 4), R = $$("tbody tr", t), H = $$("thead th", t).map((x) => x.textContent);   // телефонда тақырып жолы жасырылады: деңгейдің аты батырманың ішінде тұрады
    const paint = () => { R.forEach((r, i) => $$("button", r).forEach((b, j) => b.setAttribute("aria-pressed", String(v[i] === j)))); const n = R.filter((_, i) => v[i] >= 0).length, s = v.reduce((a, x) => a + (x >= 0 ? x : 0), 0); say.textContent = n ? `Бағаланғаны ${n} / ${R.length}, ұпайы ${s} / ${R.length * 2}.` + (n === R.length && s < R.length * 2 ? " Ең төмен жолдан бастап жақсарт." : "") : ""; };
    R.forEach((r, i) => $$("td", r).forEach((c, j) => { const b = el(`<button type="button" aria-pressed="false" aria-label="${esc(`${$("th", r).textContent}. ${H[j + 1]} ${c.textContent}`)}"><small>${esc(H[j + 1])}</small> ${esc(c.textContent)}</button>`); b.addEventListener("click", () => { v[i] = j; for (let k = 0; k < R.length; k++) if (v[k] === undefined) v[k] = -1; put((f) => { sub(f, "r")[LID] = v; }); paint(); }); c.textContent = ""; c.append(b); }));
    paint();
  }

  // ================================================================ 6. өз сөзіңмен түсіндіру және конспект
  function Teach() {
    const ta = $("[data-teach]"), b = $("[data-sheet]");
    if (ta) {
      ta.value = text("t");
      let h = 0;
      ta.addEventListener("input", () => { clearTimeout(h); h = setTimeout(() => put((f) => { sub(f, "t")[LID] = ta.value.slice(0, 3000); }), 500); });
    }
    if (!b) return;
    b.hidden = false;
    b.addEventListener("click", () => {
      const pts = $$("#teach details li").map((x) => x.textContent), figs = $$(".wg-fig .wg-box").slice(0, 2).map((x) => x.outerHTML);
      const s = el(`<article class="wg-sheet mk" style="${esc(art.getAttribute("style") || "")}"><header><b>${esc(D.kk)}</b><span>${esc(D.ac)}, AO17</span></header><p>${esc(($(".mk-goal") || {}).textContent || "")}</p>${figs.length ? `<div class="ws-f${figs.length > 1 ? " is-2" : ""}">${figs.join("")}</div>` : ""}
        <h3>Ұғымдар</h3><dl>${D.terms.map((t) => `<div><dt>${esc(t[0])}</dt><dd>${esc(t[2])}</dd></div>`).join("")}</dl>
        <h3>${esc(D.order.q)}</h3><ol>${D.order.s.map((x) => `<li>${esc(x)}</li>`).join("")}</ol><h3>Есте қалсын</h3><ul>${pts.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
        <h3>Менің түсіндірмем</h3><div class="wg-lines">${esc(ta ? ta.value : "")}</div><footer>${esc(location.origin + location.pathname)}</footer></article>`);
      const root = document.documentElement, theme = root.getAttribute("data-theme");
      root.setAttribute("data-theme", "light");   // қара тақырыптың түсі қағазға шықпайды
      document.body.append(s);
      // Бір бетке (A4, жиегі 12 мм) сыйғызу: қаріп 10,5-тен 9 пунктке дейін кішірейеді; сыймаса, екі сызбаның биігі алынады;
      // сонда да сыймаса, оқуға ыңғайлы 10 пунктпен екі бет болады
      $$(".wg-box", s).forEach((x) => { x.style.fontSize = ""; if (x.firstElementChild) x.firstElementChild.style.fontSize = ""; });
      const max = 270 * s.offsetWidth / 186, bx = $$(".wg-box", s), F = $(".ws-f", s);
      const fit = () => { let fs = 10.5; s.style.fontSize = ""; while (fs > 9 && s.offsetHeight > max) { fs -= .25; s.style.fontSize = fs + "pt"; } return s.offsetHeight <= max; };
      if (!fit() && bx[1]) {
        bx[bx[0].offsetHeight < bx[1].offsetHeight ? 1 : 0].remove(); F.classList.remove("is-2");
        if (!fit()) { F.style.cssText = "width:60%;margin:6pt auto"; fit(); }
      }
      if (s.offsetHeight > max) s.style.fontSize = "10pt";
      document.body.classList.add("wg-printing");
      const off = () => { document.body.classList.remove("wg-printing"); s.remove(); if (theme === null) root.removeAttribute("data-theme"); else root.setAttribute("data-theme", theme); removeEventListener("afterprint", off); };
      addEventListener("afterprint", off);
      window.print();
      setTimeout(off, 1500);
    });
  }

  // ================================================================ 7. ойындар: бөлек файл, тек ашқанда жүктеледі
  function Games(box) {
    const api = { esc, still, ROOT, best: (g) => ((fmt().g || {})[LID] || {})[g], raise() { const x = raise("g"); after("g"); return x; },
      save(g, v, low, quiet) { let rec = false; put((f) => { const o = sub(sub(f, "g"), LID), old = o[g]; if (old === undefined || (low ? v < old : v > old)) { o[g] = v; rec = true; } }); if (!quiet) raise("g"); after("g"); return rec; } };   // quiet: үздік нәтиже жазылады, қанат көтерілмейді
    if (!window.AO17Games) box.innerHTML = '<p class="mk-nojs" role="status">Ойындар жүктеліп жатыр...</p>';
    lib("assets/js/ao-wings-games.js", () => window.AO17Games).then((G) => { box.innerHTML = ""; G.mount(box, D, api); },
      () => { box.innerHTML = '<p class="mk-nojs">Ойындар жүктелмеді: интернетті тексеріп, бетті жаңарт.</p>'; });
  }
  // сұралғанда ғана жүктелетін файл: got() - файл қосатын нысан
  function lib(rel, got) {
    return got() ? Promise.resolve(got()) : new Promise((ok, no) => { const s = document.createElement("script"); s.src = ROOT + rel; s.onload = () => ok(got()); s.onerror = () => { s.remove(); no(); }; document.head.append(s); });
  }

  // ================================================================ 8. тақта режимі (сыныпта өткізу): батырма басылғанда не ?taqta=1, ?taqta=20 мекенжайында жүктеледі
  function Taqta() {
    const b = $("[data-taqta]"), load = () => lib("assets/js/ao-wings-class.js", () => window.AO17Class);
    if (b) {
      b.hidden = false;
      b.addEventListener("click", () => {
        b.disabled = true;
        load().then((C) => { b.disabled = false; b.focus({ preventScroll: true }); return C.open(D); }, () => { b.disabled = false; b.focus({ preventScroll: true }); const K = window.CS50KZ; if (K && K.toast) K.toast("Тақта режимі жүктелмеді: интернетті тексер."); });
      });
    }
    if (new URLSearchParams(location.search).has("taqta")) load().catch(() => {});   // мекенжаймен келсе, файл сабақты өзі ашады
  }

  // ================================================================ іске қосу
  function seen(node, cb, need) {   // элементтің соңы экранда need миллисекунд тұрса
    if (!node || !("IntersectionObserver" in window)) return;
    let h = 0;
    const io = new IntersectionObserver((es) => es.forEach((e) => { clearTimeout(h); if (e.isIntersecting) h = setTimeout(() => { io.disconnect(); cb(); }, need); }), { threshold: 0 });
    io.observe(node);
  }
  function init() {
    sec.classList.add("js");
    // сабақ жолағынан форматтарға қайту: жолақты main.js (initLessonBar) кейінірек құруы мүмкін
    (function bar(n) {
      const b = $(".lbar");
      if (!b) { if (n < 20) setTimeout(() => bar(n + 1), 150); return; }
      lb = el('<a class="lb-fmt" href="#wings"><span>Формат</span> <b></b></a>');
      b.insertBefore(lb, $(".lb-next, .lb-end", b)); b.classList.add("has-fmt"); paint();
    })(0);
    paint();
    film = Film(panels.f);
    onOpen.a = () => { if ($("[data-track]", panels.a)) audio = Listen(panels.a); };
    onOpen.c = () => Comic(panels.c);
    onOpen.s = () => Case($("[data-case]", panels.s));
    onOpen.g = () => Games($("[data-games]", panels.g));
    onOpen.k = () => Cards(panels.k);
    const h = /^#wp-([a-z])$/.exec(location.hash);
    open(h && panels[h[1]] ? h[1] : "f", false);
    if (h && panels[h[1]]) setTimeout(() => panels[h[1]].scrollIntoView({ block: "start" }), 60);
    addEventListener("hashchange", () => { const x = /^#wp-([a-z])$/.exec(location.hash); if (x && panels[x[1]]) open(x[1], true); });
    const figs = $$(".wg-fig .wg-box"), fsz = () => +(parseFloat(document.documentElement.style.getPropertyValue("--fs")) || 17), refit = () => figs.forEach((b) => { if (b.firstElementChild) b.firstElementChild.style.fontSize = "1em"; snug(b, 16 + Math.max(0, fsz() - 17) * .94, 13); });
    refit();
    let fs0 = fsz();   // «Аа» өлшемі өзгерсе, сызбаның жазуы да ілеседі (сыйғанша)
    new MutationObserver(() => { if (fsz() !== fs0) { fs0 = fsz(); refit(); if (film) film.fit(); } }).observe(document.documentElement, { attributes: true, attributeFilter: ["style"] });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit);
    let rz = 0, wd = innerWidth;
    addEventListener("resize", () => { if (innerWidth === wd) return; wd = innerWidth; clearTimeout(rz); rz = setTimeout(refit, 200); });
    [["[data-bug]", Bug], ["[data-lab]", Lab], ["[data-rub]", Rubric], ["[data-deep]", Deep], ["[data-num]", Nums], ["[data-speak]", Speak]].forEach(([q, f]) => { const x = $(q); if (x) try { f(x); } catch (e) { console.error("AO17 wings", q, e); } });
    Teach(); Taqta();
    // жабық бөлімге апаратын сілтеме (#deep, #num, #teach) сол бөлімді ашады
    const unfold = () => { const x = location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (x && x.matches("details.wg-dt")) x.open = true; };
    unfold(); addEventListener("hashchange", unfold);
    // Оқу: мәтіннің соңына жеттің және бетте кемінде 45 секунд болдың
    const t0 = Date.now(), end = el('<span class="wg-endmark" aria-hidden="true"></span>'), ex = $(".mk-ex");
    if (ex) { ex.append(end); const chk = () => { const left = 45000 - (Date.now() - t0), up = () => { if (raise("r") || way.includes("r")) after("r"); }; if (left > 0) setTimeout(() => seen(end, up, 300), left); else up(); }; seen(end, chk, 1200); }
    const tool = $("#tool .mk-app");
    if (tool && !raised().t) Tool(tool);
    document.addEventListener("ao17:lesson", () => { paint(); if (testDone()) after("top"); });   // тест тапсырылды: келесі сабақ пен қалған қанат
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  window.AO17Wings = { grade, day, DAYS, raise, open, order, keepArt, get film() { return film; } };   // тесттер мен қайталау беті үшін
})();
