/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 академиясының басты беті (tools/academy/structure.py, skillacad.py, academies.py): «Жалғастыру», прогресс пен қанаттардың белгісі,
   маршруттың аккордеоны, бүгінгі қайталау саны және «Жолда тыңда» ойнатқышы. JavaScript-сіз бет толық ашық тұрады: модульдер ашық, аудио - сілтемелер.
   Дерек тек оқылады: дағды академиясы - localStorage[data-mk-key] (lessons, fmt.w, fmt.srs), технология академиясы - «ao17:lab3d», карточкасы - «ao17:<академия>».fmt.srs.
   Бет жүктелгенде ештеңе жазылмайды. Жазылатыны: тыңдағанда fmt.pl = {k: бөлім, t: секунд, r: жылдамдық, m: түрі} және бітірген бөлімнің fmt.w.<сабақ>.a. */
(function () {
  "use strict";
  const main = document.querySelector("#main.hb");
  if (!main) return;
  const $ = (s, r) => (r || main).querySelector(s), $$ = (s, r) => [...(r || main).querySelectorAll(s)];
  const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : {});
  const read = (k) => { try { return obj(JSON.parse(localStorage.getItem(k) || "{}")); } catch (e) { return {}; } };
  const el = (h) => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstElementChild; };
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const mmss = (s) => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  const still = () => document.documentElement.classList.contains("reduce-motion") || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const KEY = main.getAttribute("data-mk-key"), LAB = "ao17:lab3d", CARDS = KEY || "ao17:" + main.getAttribute("data-academy");
  const rows = $$("a[data-mk-lid], a[data-lid]");

  // ================================================================ 1. сабақтардың күйі
  function lessons() {
    const s = read(KEY || LAB), ls = obj(s.lessons), w = obj(obj(s.fmt).w);
    return rows.map((a) => {
      const name = $("b", a).textContent;
      if (!KEY) {   // 3D зертхана: шешілген сұрақтар тізімі
        const id = a.getAttribute("data-lid"), q = +a.getAttribute("data-q"), arr = Array.isArray(s[id]) ? s[id] : [], n = arr.filter((x) => !/:(predict|contrast)$/.test(x)).length;
        return { a, id, name, has: a.getAttribute("data-w") || "", n, q, up: {}, done: !!q && n >= q, touched: arr.length ? 1 : 0 };
      }
      const id = a.getAttribute("data-mk-lid"), l = obj(ls[id]), up = obj(w[id]), has = a.getAttribute("data-w") || "";
      const times = Object.values(up).concat(l.at, l.t).map(Number).filter((x) => x > 0);
      return { a, id, name, has, up, done: !!l.quiz, touched: times.length ? Math.max(...times) : (l.ck || []).length ? 1 : 0 };
    });
  }
  // келесі қадам: соңғы ашылған, бірақ тесті тапсырылмаған сабақ; болмаса - тізімдегі бірінші аяқталмаған сабақ
  function next(L) {
    const open = L.filter((x) => x.touched && !x.done).sort((x, y) => y.touched - x.touched);
    return open[0] || L.find((x) => !x.done) || null;
  }
  let L = lessons(), cur = next(L);

  const go = $("[data-go]"), go0 = go ? go.getAttribute("href") : "";
  function paint() {
    L = lessons(); cur = next(L);
    const done = L.filter((x) => x.done).length, any = L.some((x) => x.touched || x.done);
    if (go && any) {
      const exam = $('.hb-doors a[href="exam.html"]');
      if (cur) { go.href = cur.a.getAttribute("href"); go.innerHTML = `<span>Жалғастыру: ${esc(cur.name)}</span>`; } else if (exam) { go.href = "exam.html"; go.textContent = "Академия емтиханына өту"; }
      else { go.href = $("#pack") ? "#pack" : "#project"; go.textContent = "Қорытынды жобаға өту"; }
    } else if (go) { go.href = go0; go.textContent = "Бірінші сабақтан бастау"; }
    const bar = $("[data-bar]");
    if (bar) { bar.hidden = !any; bar.firstElementChild.style.width = done / L.length * 100 + "%"; }

    // сабақ жолдарындағы қанаттар, кіріспедегі шаңырақ
    let lit = 0, all = 0;
    L.forEach((x) => {
      if (!KEY) {   // 3D сабақ: шешілген сұрақтың үлесі доғамен
        const arc = $(".hb-arc .on", x.a);
        if (arc) arc.style.strokeDasharray = x.q ? Math.min(100, x.n / x.q * 100) + " 100" : "0 100";
        x.a.classList.toggle("is-cur", any && x === cur);
        return;
      }
      const n = [...x.has].filter((k) => x.up[k]).length;
      all += x.has.length; lit += n;
      [...x.has].forEach((k) => {
        const q = $(`[data-seg="${k}"]`, x.a), c = $(`[data-c="${x.id}.${k}"]`);
        if (q) q.classList.toggle("on", !!x.up[k]);
        if (c) c.classList.toggle("on", !!x.up[k]);
      });
      const top = $(".hb-top", x.a), cap = $(`[data-t="${x.id}"]`), solo = $(`[data-c="${x.id}.-"]`);
      [top, cap, solo].forEach((e) => { if (e) e.classList.toggle("on", x.done); });
      x.a.classList.toggle("is-cur", any && x === cur);
      let sr = $("[data-sr]", x.a);
      if (!sr && (n || x.done) && x.has) { sr = el('<span class="sr-only" data-sr></span>'); x.a.append(sr); }
      if (sr) sr.textContent = ` ${n} / ${x.has.length} қанат`;
    });
    const cap = $("[data-rose]");
    if (cap && any) cap.textContent = (all ? `${lit} / ${all} қанат, ` : "") + `${done} / ${L.length} тест`;
    const kul = $(".hb-kul");
    if (kul) kul.classList.toggle("on", !!L.length && done === L.length);

    // модульдердің санағышы
    $$("[data-m]").forEach((m) => {
      const box = m.closest("details"), mine = L.filter((x) => box.contains(x.a)), d = mine.filter((x) => x.done).length;
      m.dataset.m = m.dataset.m || m.textContent;
      if (d) { m.textContent = `${d} / ${mine.length} сабақ`; m.classList.toggle("is-full", d === mine.length); } else m.textContent = m.dataset.m;
    });

    // формат қатары: әр формат кезекті сабақтан ашылады, кереге өткен сабақтың үлесіне қарай тұтасады
    $$("[data-f]").forEach((a) => {
      const k = a.getAttribute("data-f"), have = L.filter((x) => x.has.includes(k));
      if (!have.length) return;
      const n = have.filter((x) => x.up[k]).length;
      const to = cur && cur.has.includes(k) && !cur.up[k] ? cur : have.find((x) => !x.up[k]) || cur || have[0], use = have.includes(to) ? to : have[0];
      a.dataset.h = a.dataset.h || a.getAttribute("href").split("#")[0];
      a.href = !KEY && k === "t" ? a.dataset.h + "#" + use.id : use.a.getAttribute("href") + a.hash;
      a.title = "Ашылады: " + use.name;
      $(".hb-ker > i", a).style.width = n / have.length * 100 + "%";
      $("[data-n]", a).textContent = n ? `${n} / ${have.length} сабақ` : "";
    });

    // бүгінгі қайталау
    const due = $("[data-due]");
    if (due) {
      due.dataset.t = due.dataset.t || due.textContent;
      const now = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
      const srs = Object.values(obj(obj(read(CARDS).fmt).srs)).filter((c) => c && c.due), n = srs.filter((c) => c.due <= now).length;
      due.innerHTML = n ? `<strong>Бүгін ${n} карточка күтіп тұр.</strong>` : srs.length ? "Бүгінге карточка жоқ: келесісі кезегі келгенде шығады." : esc(due.dataset.t);
      due.closest("a").classList.toggle("is-due", !!n);
    }
  }
  paint();
  // «Артқа» басқанда бет жадтан сол күйінде шығады: сабақта прогресс өзгерсе, бет толық жаңарады (career.js пен lab3d.js белгілері де)
  const raw = () => { try { return (localStorage.getItem(KEY || LAB) || "") + (localStorage.getItem(CARDS) || ""); } catch (e) { return null; } };
  let left = null;
  addEventListener("pagehide", () => { left = raw(); });
  addEventListener("pageshow", (e) => { if (e.persisted && raw() !== left) location.reload(); });
  addEventListener("storage", (e) => { if (!e.key || e.key === CARDS || e.key === LAB) paint(); });

  // ================================================================ 2. аккордеон: ағымдағы модуль ашық, қалғаны бір басу жерде
  const mods = $$(".acx-stage > details, .acx-lab > details"), here = (cur || L[0] || {}).a;
  mods.forEach((d) => { d.open = !!here && d.contains(here); });
  if (!mods.some((d) => d.open) && mods[0]) mods[0].open = true;
  const all = $("[data-all]");
  if (all && mods.length > 1) {
    const label = () => { const o = mods.every((d) => d.open); all.textContent = o ? "Бәрін жинау" : "Бәрін ашу"; all.setAttribute("aria-expanded", String(o)); };
    all.hidden = false; label();
    all.addEventListener("click", () => { const o = !mods.every((d) => d.open); mods.forEach((d) => { d.open = o; }); label(); });
    mods.forEach((d) => d.addEventListener("toggle", label));
  }
  // зәкір (#route, #method, #st-..., #lab-...) жиналған бөліктің ішінде болса, соны ашып, орнына апарады
  function unfold(id, how) {
    let t = null;
    try { t = id && document.getElementById(decodeURIComponent(id)); } catch (e) { return; }
    if (!t || !main.contains(t)) return;
    for (let d = t.closest("details"); d; d = d.parentElement.closest("details")) d.open = true;
    const own = t.matches("details") ? t : t.matches(".acx-stage, .acx-lab") ? $("details", t) : null;
    if (own) own.open = true;
    (t.matches("section.amt, section.reel, nav.ac-path") ? t.closest("details") || t : t).scrollIntoView({ block: "start", behavior: still() ? "instant" : how });
  }
  if (location.hash.length > 1) unfold(location.hash.slice(1), "instant");
  addEventListener("hashchange", () => unfold(location.hash.slice(1), "smooth"));
  main.addEventListener("click", (e) => { const a = e.target.closest('a[href^="#"]'); if (a && a.getAttribute("href") === location.hash) unfold(location.hash.slice(1), "smooth"); });

  // ================================================================ 3. «Жолда тыңда»: бүкіл академия бір тізімде
  const box = $("[data-au]");
  if (box) Player(box);
  function Player(box) {
    const T = $$("[data-tr]", box).map((a) => { const k = a.getAttribute("data-tr"); return { a, k, lid: k.split(".")[0], kind: k.split(".")[1], d: +a.getAttribute("data-d"), src: a.href, t: $("b", a).textContent, s: $("span", a).textContent }; });
    if (!T.length) return;
    const ic = (d, x) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"${x || ""}>${d}</svg>`;
    const I = { play: '<path class="fl" d="M7 4.5v15l12.5-7.5z"/>', pause: '<path class="fl" d="M6 4.5h4v15H6zM14 4.5h4v15h-4z"/>', prev: '<path d="M17 5v14L8 12zM6 5v14"/>', next: '<path d="M7 5v14l9-7zM18 5v14"/>', back: '<path d="M4 12a8 8 0 1 0 2.6-5.9L4 8.5M4 4v4.5h4.5"/>' };
    const kinds = [...new Set(T.map((x) => x.kind))], MODE = [["", "Бәрі"], ["f", "Әңгіме"], ["q", "Сұрақ-жауап"]];
    const ui = el(`<div class="hb-pl" role="group" aria-label="Аудио ойнатқыш">
      <button type="button" class="hb-pp" data-pp aria-label="Ойнату">${ic(I.play)}</button>
      <div class="hb-now"><p><b data-t></b><span data-s></span></p><input type="range" min="0" max="1" step="0.5" value="0" data-r aria-label="Аудионың орны"><p class="hb-tm"><span data-c>0:00</span><span data-e></span></p></div>
      <div class="hb-ctl"><button type="button" data-pv aria-label="Алдыңғы бөлім">${ic(I.prev)}</button><button type="button" data-b aria-label="10 секунд артқа">${ic(I.back)}</button><button type="button" data-nx aria-label="Келесі бөлім">${ic(I.next)}</button><button type="button" data-sp aria-label="Жылдамдығы: 1 есе">1×</button></div>
      ${kinds.length > 1 ? `<div class="hb-md" role="group" aria-label="Нені тыңдаймыз">${MODE.map(([k, n]) => `<button type="button" data-md="${k}" aria-pressed="false">${n}</button>`).join("")}</div>` : ""}
      <p class="hb-er" data-er role="status"></p></div>`);
    $("[data-ui]", box).append(ui);
    const q = (s) => $(s, ui), au = new Audio(), rg = q("[data-r]");
    au.preload = "none";
    const sv = obj(obj(read(KEY).fmt).pl);
    let mode = kinds.length > 1 && kinds.includes(sv.m) ? sv.m : "", i = Math.max(0, T.findIndex((x) => x.k === sv.k)), rate = [1, 1.25, 1.5, .8].includes(sv.r) ? sv.r : 1, want = T[i].k === sv.k && sv.t > 0 && sv.t < T[i].d - 1 ? +sv.t : 0, seek = false, saved = 0, blob = "", ask = 0;
    const list = () => T.filter((x) => !mode || x.kind === mode);
    function save() {
      const s = read(KEY);
      s.fmt = obj(s.fmt);
      s.fmt.pl = { k: T[i].k, t: Math.round(pos()), r: rate, m: mode };
      try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* жеке режим: ойнай береді, тек орны сақталмайды */ }
    }
    const pos = () => (want || (au.src ? au.currentTime : 0));
    function show() {
      const x = T[i], t = pos();
      rg.max = x.d; if (!seek) rg.value = t;
      rg.style.setProperty("--v", Math.min(100, t / x.d * 100) + "%");
      rg.setAttribute("aria-valuetext", mmss(t) + " / " + mmss(x.d));
      q("[data-c]").textContent = mmss(t); q("[data-e]").textContent = mmss(x.d);
      q("[data-t]").textContent = x.t; q("[data-s]").textContent = x.s;
      const on = !au.paused && !!au.src, pp = q("[data-pp]");
      if (pp.dataset.on !== String(on)) { pp.dataset.on = on; pp.innerHTML = ic(on ? I.pause : I.play); pp.setAttribute("aria-label", on ? "Тоқтату" : "Ойнату"); }
      const l = list(), j = l.indexOf(x);
      q("[data-pv]").disabled = j <= 0; q("[data-nx]").disabled = j < 0 || j >= l.length - 1;
      T.forEach((y) => { y.a.parentNode.hidden = !l.includes(y); if (y === x) y.a.setAttribute("aria-current", "true"); else y.a.removeAttribute("aria-current"); });
      $$("[data-md]", ui).forEach((b) => b.setAttribute("aria-pressed", String(b.getAttribute("data-md") === mode)));
      const sp = String(rate).replace(".", ",");
      q("[data-sp]").textContent = sp + "×"; q("[data-sp]").setAttribute("aria-label", `Жылдамдығы: ${sp} есе`);
    }
    function media() {
      if (!("mediaSession" in navigator) || !window.MediaMetadata) return;
      const me = document.querySelector('script[src*="ao-wings-hub.js"]'), M = navigator.mediaSession, h = $("h1");
      M.metadata = new MediaMetadata({ title: T[i].t, artist: `AO17: ${T[i].s}`, album: h ? h.textContent : "", artwork: me ? [{ src: new URL("../img/icon.svg", me.src).href, type: "image/svg+xml" }] : [] });
      [["play", play], ["pause", () => au.pause()], ["previoustrack", () => step(-1)], ["nexttrack", () => step(1)], ["seekbackward", () => jump(pos() - 10)], ["seekforward", () => jump(pos() + 10)], ["seekto", (d) => jump(d.seekTime)]].forEach(([n, f]) => { try { M.setActionHandler(n, f); } catch (e) { /* бұл браузерде жоқ */ } });
    }
    function play() {
      q("[data-er]").textContent = "";
      if (!au.src) { au.src = T[i].src; au.playbackRate = rate; }
      const p = au.play();
      if (p && p.catch) p.catch((e) => { if (e.name === "NotSupportedError") fail(); else show(); });
      media();
    }
    // файл жүктелмесе, ойнатқыш тыңдалған орнын сақтап, бастапқы күйіне қайтады: келесі басқанда қайта жүктейді
    function fail() {
      if (!au.src) return;
      want = Math.min(pos(), T[i].d - 1); ask++;
      au.pause(); au.removeAttribute("src"); au.load();
      q("[data-er]").textContent = "Дауыс жүктелмеді: интернетті тексеріп, қайта басып көр.";
      show();
    }
    // орнын ауыстыру: сервер файлды бөліп бере алмаса (офлайн көшірме), толық жүктеп алып, жадтан ойнатамыз
    function jump(t) {
      t = Math.min(T[i].d - .5, Math.max(0, t || 0));
      if (!au.src || !au.readyState) { want = t; if (au.src) return; show(); return; }
      const r = au.seekable;
      if (au.src.startsWith("blob:") || (r.length && r.end(r.length - 1) >= t)) { want = 0; au.currentTime = t; show(); return; }
      want = t;
      const id = ++ask, was = !au.paused;
      fetch(T[i].src).then((x) => { if (!x.ok) throw new Error(x.status); return x.blob(); }).then((b) => {
        if (id !== ask) return;
        if (blob) URL.revokeObjectURL(blob);
        blob = URL.createObjectURL(new Blob([b], { type: "audio/mpeg" }));
        au.src = blob; au.playbackRate = rate;
        if (was) play(); else au.load();
      }).catch(() => { if (id === ask) { want = 0; show(); } });
    }
    function pick(j, start) {
      const on = start || (!au.paused && !!au.src);
      au.pause(); ask++; i = j; want = 0; au.removeAttribute("src"); saved = 0;
      if (on) play();
      show(); save();
    }
    function step(d) { const l = list(), j = l.indexOf(T[i]) + d; if (l[j]) pick(T.indexOf(l[j]), false); }
    au.addEventListener("loadedmetadata", () => { au.playbackRate = rate; if (want) jump(want); });
    au.addEventListener("error", () => { if (au.error) fail(); });
    au.addEventListener("play", show);
    au.addEventListener("pause", () => { show(); if (au.src && !au.ended) save(); });
    au.addEventListener("timeupdate", () => { show(); if (Date.now() - saved > 5000) { saved = Date.now(); save(); } });
    au.addEventListener("ended", () => {
      const x = T[i], s = read(KEY);   // бөлімді соңына дейін тыңдаған адам сол сабақтың «Тыңдау» қанатын көтереді (сабақ бетіндегідей)
      s.fmt = obj(s.fmt); s.fmt.w = obj(s.fmt.w); s.fmt.w[x.lid] = obj(s.fmt.w[x.lid]);
      if (!s.fmt.w[x.lid].a) { s.fmt.w[x.lid].a = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* жеке режим */ } paint(); }
      const l = list(), j = l.indexOf(x);
      if (l[j + 1]) pick(T.indexOf(l[j + 1]), true); else show();
    });
    q("[data-pp]").addEventListener("click", () => { if (au.paused || !au.src) play(); else au.pause(); });
    q("[data-pv]").addEventListener("click", () => step(-1));
    q("[data-nx]").addEventListener("click", () => step(1));
    q("[data-b]").addEventListener("click", () => jump(pos() - 10));
    q("[data-sp]").addEventListener("click", () => { const R = [1, 1.25, 1.5, .8]; rate = R[(R.indexOf(rate) + 1) % R.length]; au.playbackRate = rate; show(); save(); });
    rg.addEventListener("input", () => { seek = true; q("[data-c]").textContent = mmss(+rg.value); rg.style.setProperty("--v", rg.value / rg.max * 100 + "%"); });
    rg.addEventListener("change", () => { seek = false; jump(+rg.value); show(); });
    ui.addEventListener("click", (e) => { const b = e.target.closest("[data-md]"); if (!b) return; mode = b.getAttribute("data-md"); if (mode && T[i].kind !== mode) { const j = T.findIndex((x) => x.kind === mode && x.lid === T[i].lid); pick(j < 0 ? T.findIndex((x) => x.kind === mode) : j, false); } else { show(); save(); } });
    $(".hb-tl", box).addEventListener("toggle", (e) => { const o = $("ol", e.target), a = $("[aria-current]", o); if (e.target.open && a) o.scrollTop += a.getBoundingClientRect().top - o.getBoundingClientRect().top; });
    $(".hb-tl ol", box).addEventListener("click", (e) => { const a = e.target.closest("[data-tr]"); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); pick(T.findIndex((x) => x.a === a), true); });
    show();
  }
})();
