/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* «Ойын мен карточка» бөлімінің екінші сатысы: assets/js/ao-wings-lite.js батырма басылғанда ғана жүктейді.
   Ойын - ортақ assets/js/ao-wings-games.js (AO17Games.mount). Карточка - осында: аралықпен қайталау кестесі ao-wings.js-тегімен бірдей,
   кілті fmt.srs["<сабақ>-<кілт>"] = {box, due, n}. Математикада формуланы бетте тұрған KaTeX салады (CS50KZ_MATH.renderMath). */
(function () {
  "use strict";
  const DAYS = [0, 1, 3, 7, 14, 30];
  const day = (d) => { const x = new Date(Date.now() + (d || 0) * 864e5); return new Date(x.getTime() - x.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const box = (c) => Math.max(0, Math.min(5, +(c || {}).box || 0));
  const grade = (c, g) => {   // кезегі келмеген карточка алға жылжымайды (ao-wings.js-тегі ереже)
    const n = (+(c || {}).n || 0) + 1;
    if (g && box(c) && c.due > day() && c.due <= day(DAYS[5])) return { box: box(c), due: c.due, n };
    const b = g === 0 ? 1 : g === 1 ? Math.max(1, box(c)) : Math.min(5, box(c) + 1);
    return { box: b, due: day(DAYS[b]), n };
  };
  const when = (n) => (n <= 0 ? "бүгін" : n === 1 ? "ертең" : `${n} күннен кейін`);
  const gap = (iso) => Math.round((Date.parse(iso) - Date.parse(day())) / 864e5) || 0;

  function cards(host, D, api) {
    const esc = api.esc, srs = () => api.sub(api.fmt(), "srs"), id = (c) => `${D.id}-${c[0]}`, $ = (s) => host.querySelector(s);
    const today = day(), all = D.cards.map((_, i) => i), first = all.filter((i) => { const c = srs()[id(D.cards[i])]; return !c || (c.due || "") <= today; });
    let q = [], total = 0, done = 0, plan = {};
    function begin(list) { q = list.slice(); total = q.length; done = 0; plan = {}; draw(true); }
    function draw(focus) {
      if (!q.length) return end(focus);
      const c = D.cards[q[0]], s = srs()[id(c)];
      host.innerHTML = `<div class="wl-c"><p class="wl-n"><span>${done} / ${total} карточка</span>${s ? `<span>${box(s)}-қорап</span>` : "<span>жаңа</span>"}</p>
        <div class="wl-f" tabindex="-1" data-front><b${D.aid === "en" ? ' lang="en"' : ""}>${esc(c[1])}</b>${c[2] ? `<span>${esc(c[2])}</span>` : ""}</div>
        <button type="button" class="btn gold" data-open>Жауабын ашу</button>
        <div class="wl-bk" data-back hidden><p>${esc(c[3])}</p>${c[4] ? `<small>${esc(c[4])}</small>` : ""}</div>
        <p class="wl-g" data-grade hidden>${["Білмедім", "Қиналдым", "Білдім"].map((t, g) => `<button type="button" data-g="${g}">${t}<small>${g ? when(gap(grade(s, g).due)) : "қазір тағы"}</small></button>`).join("")}</p></div>`;
      if (focus) $("[data-front]").focus({ preventScroll: true });
    }
    function open() {
      if (!$("[data-open]")) return;
      $("[data-open]").remove(); $("[data-back]").hidden = $("[data-grade]").hidden = false;
      $("[data-back]").tabIndex = -1; $("[data-back]").focus({ preventScroll: true });
      host.scrollIntoView({ block: "nearest", behavior: api.still() ? "auto" : "smooth" });
    }
    function mark(g) {
      const i = q.shift(), k = id(D.cards[i]);
      api.put((f) => { const s = api.sub(f, "srs"); s[k] = grade(s[k], g); plan[k] = s[k].due; });
      if (g === 0) q.push(i); else done++;   // білмегені осы отырыста қайта келеді
      draw(true);
    }
    function end(focus) {
      const n = {}, s = srs(), ids = D.cards.map(id).filter((k) => s[k]);
      ids.forEach((k) => { const d = Math.max(0, gap(s[k].due)); n[d] = (n[d] || 0) + 1; });
      const next = Object.keys(n).map(Number).sort((a, b) => a - b).map((d) => `${when(d)} ${n[d]}`).join(", ");
      host.innerHTML = `<div class="wl-c wl-e"><p class="wl-t" tabindex="-1">${total ? "Барлық карточка өтілді" : "Бүгінге карточка жоқ"}</p><p>Келесі қайталау: ${next} карточка.</p><p><button type="button" class="btn secondary" data-re>Бәрін қазір қайта қарау</button></p></div>`;
      if (focus || !total) $(".wl-t").focus({ preventScroll: true });
      if (total) api.raise("k");
    }
    host.onclick = (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.matches("[data-open]")) open(); else if (b.dataset.g) mark(+b.dataset.g); else if (b.matches("[data-re]")) begin(all);
    };
    host.onkeydown = (e) => { if (/^[123]$/.test(e.key) && $("[data-grade]") && !$("[data-grade]").hidden) { e.preventDefault(); mark(+e.key - 1); } };
    if (first.length) begin(first); else end(true);
  }

  // Формула: ойын мен карточка әр сұрақта бетті қайта салады, KaTeX сол заматта іске қосылады (экранға шикі TeX шықпайды)
  function math(host) {
    const M = window.CS50KZ_MATH;
    if (!M || !M.renderMath) return;
    const mo = new MutationObserver(() => { if (/\$/.test(host.textContent)) M.renderMath(host); mo.takeRecords(); });
    mo.observe(host, { childList: true, subtree: true });
  }

  window.AO17LiteOpen = async function (k, host, D, api, load, still) {
    if (!document.querySelector("[data-wl-css]")) {
      await new Promise((ok) => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = api.ROOT + "assets/css/ao-wings-lite-cards.css"; l.dataset.wlCss = ""; l.onload = l.onerror = ok; document.head.append(l); });
    }
    if (k !== "k" && !window.AO17Games) await load("assets/js/ao-wings-games.js");
    if (!still()) return;
    if (host.__ug) host.__ug();
    const el = document.createElement("div");   // әр ашылғанда таза элемент: ескі ойынның тыңдаушысы қалмайды
    host.replaceChildren(el);
    if (D.m) math(el);
    if (k === "k") return cards(el, D, api);
    const g = () => api.sub(api.sub(api.fmt(), "g"), D.id);
    const wrap = el;
    host.__ug = () => { if (wrap.__ug) wrap.__ug(); host.__ug = null; };
    window.AO17Games.mount(el, D, {
      esc: api.esc, still: api.still, ROOT: api.ROOT, best: (n) => g()[n], raise: () => api.raise("g"),
      save(n, v, low, quiet) {
        let rec = false;
        api.put((f) => { const o = api.sub(api.sub(f, "g"), D.id), old = o[n]; if (old === undefined || (low ? v < old : v > old)) { o[n] = v; rec = true; } });
        if (!quiet) api.raise("g");
        return rec;
      },
    });
  };
})();
