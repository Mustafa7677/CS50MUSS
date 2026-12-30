/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* «Форматтар» кітапханасы (formats.html, tools/academy/winglib.py): сегіз қойынды, сүзгі, күннің топтамасы, ойнатқыш.
   Алғашқы элементтер беттің HTML-інде тұр. Қалғаны сүзгі не «Тағы көрсету» басылғанда ғана assets/data/wings/<бет>.js файлынан келеді:
   файлда үлгі (tpl) мен жолдар бар, мұнда тек орны толтырылады. Мекенжай: #koru, #tyndau, #komiks, #jagdaiat, #oiyn, #kartochka, #qural, #oqu
   (бір әріппен де болады: #f), ?a=business не ?d=money - дайын сүзгі. Прогресс академиялардың өз кілтінен оқылады (ao17:<id>.fmt.w);
   жазылатыны екеу ғана: ойнатқыштың орны (ao17:lib) және соңына дейін тыңдалған аудионың қанаты. Бет жүктелгенде ештеңе жазылмайды. */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const raw = $("#wlb-data"), wrap = $("[data-lib]"), tabs = $("[data-tabs]");
  if (!raw || !wrap || !tabs) return;
  let D;
  try { D = JSON.parse(raw.textContent); } catch (e) { return; }
  const me = document.currentScript && document.currentScript.src, ROOT = me ? me.replace(/assets\/js\/ao-wings-lib\.js(\?.*)?$/, "") : "";
  const el = (h) => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstElementChild; };
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const mmss = (s) => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  const ic = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${d}</svg>`;
  const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : {});
  const read = (k) => { try { return obj(JSON.parse(localStorage.getItem(k) || "{}")); } catch (e) { return {}; } };
  const STEP = 12, WAIT = "Жүктеліп жатыр…", MORE = "Тағы көрсету", today = () => { const x = new Date(); return new Date(x.getTime() - x.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };

  // ================================================================ прогресс (тек оқу)
  let memo = {};
  const fmt = (a) => memo[a] || (memo[a] = obj(read("ao17:" + a).fmt));
  const done = (a, l, c) => !!(l && obj(obj(fmt(a).w)[l])[c]);
  const due = (a, l) => { const s = obj(fmt(a).srs), t = today(); return Object.keys(s).filter((k) => (!l || k.startsWith(l + "-")) && s[k] && s[k].due && s[k].due <= t).length; };
  function mark(li, c) {
    const a = li.dataset.a, l = li.dataset.l, ok = $(".wlb-ok", li), d = $(".wlb-due", li);
    if (ok) ok.hidden = !done(a, l, c);
    if (d) { const n = due(a, l); d.hidden = !n; d.textContent = n ? `бүгін ${n}` : ""; }
  }

  // ================================================================ дерек: формат файлы, бөліктерімен
  const wait = {};
  const load = (src) => wait[src] || (wait[src] = new Promise((ok, no) => { const s = document.createElement("script"); s.src = ROOT + src; s.onload = ok; s.onerror = () => { delete wait[src]; s.remove(); no(new Error(src)); }; document.head.append(s); }));
  const file = (c, i) => `assets/data/wings/${D.f[c].s}${i ? "-" + (i + 1) : ""}.js`;
  const lib = (c) => (window.AO17Lib || {})[c];
  function fill(F, i) {
    const x = F.idx[i], row = F.parts[Math.floor(i / F.n)][i % F.n], A = D.ac[x[0]], v = { aid: x[0], lid: x[1], d: x[2], k: x[3], an: esc(A[0]), a: A[2], a2: A[3] };
    F.cols.forEach((n, j) => { v[n] = row[j]; });
    return F.tpl.replace(/\{([a-z0-9]+)\}/g, (_, n) => v[n]).replace(/(<g [^>]*>)⟦([a-z0-9-]+)⟧/g, (_, g, n) => g + F.ic[n]).replace(/⟦([a-z0-9-]+)⟧/g, (_, n) => ic(F.ic[n]));
  }

  // ================================================================ күй
  const q = new URLSearchParams(location.search), dirs = Object.fromEntries(D.dir), CODES = Object.keys(D.f), has = (o, k) => k !== null && Object.prototype.hasOwnProperty.call(o, k);
  const S = { c: CODES[0], a: has(D.ac, q.get("a")) ? "a:" + q.get("a") : has(dirs, q.get("d")) ? "d:" + q.get("d") : "", t: "", k: {}, new: false };
  const V = {};   // форматтың көрінісі: {shown: көрсетілген саны, all: сүзгіге сай саны, key: көрсетіліп тұрған сүзгі}
  CODES.forEach((c) => { V[c] = { shown: Math.min(D.first[c], D.f[c].n), all: D.f[c].n, key: "" }; });
  const plainKey = "|||0";   // сүзгісіз күй; үш элементке дейін сүзгі жоқ, сондықтан басқа қойындының таңдауы оларды жасырмайды
  const pick = (a) => !S.a || (S.a[0] === "a" ? S.a.slice(2) === a : (D.ac[a] || [])[1] === S.a.slice(2));
  const key = (c) => D.f[c].n < 4 ? plainKey : [S.a, D.f[c].cut ? S.t : "", S.k[c] || "", S.new ? 1 : 0].join("|");

  // ================================================================ сүзгі
  function bar(c) {
    const F = D.f[c], sec = $(`[data-f="${c}"]`, wrap), box = $("[data-bar]", sec);
    if (F.n < 4) return;   // үш элементті сүзудің мәні жоқ
    const groups = D.dir.map(([d, name]) => [d, name, Object.keys(F.c).filter((a) => D.ac[a][1] === d)]).filter((g) => g[2].length);
    const opt = groups.map(([d, name, as]) => `<optgroup label="${esc(name)}">${as.length > 1 ? `<option value="d:${d}">${esc(name)}: бәрі</option>` : ""}${as.map((a) => `<option value="a:${a}">${esc(D.ac[a][0])}</option>`).join("")}</optgroup>`).join("");
    const t = F.cut >= 60 && F.est ? `${Math.max(1, Math.round(F.cut / 60))} минутқа` : `${mmss(F.cut)} минутқа`;
    box.append(el(`<div class="wlb-bar-f" role="group" aria-label="Сүзгі">
      <select class="wlb-fa" data-s="a" aria-label="Академия не бағыт"><option value="">Барлық академия</option>${opt}</select>
      ${F.k.length ? `<select data-s="k" aria-label="Түрі"><option value="">Түрі: бәрі</option>${F.k.map((k) => `<option value="${k[0]}">${esc(k[1])}</option>`).join("")}</select>` : ""}
      ${F.cut ? `<select data-s="t" aria-label="Ұзақтығы"><option value="">Ұзақтығы: бәрі</option><option value="s">${t} дейін</option><option value="l">одан ұзақ</option></select>` : ""}
      <button type="button" class="wlb-tg" data-new aria-pressed="false"><i>${ic('<path d="M20 6 9 17l-5-5"/>')}</i>Әлі өтпегенім</button>
      <p class="wlb-n" data-n aria-live="polite"></p></div>`));
    box.addEventListener("change", (e) => {
      const k = e.target.dataset.s;
      if (!k) return;
      if (k === "k") S.k[c] = e.target.value; else S[k] = e.target.value;
      if (k === "a") address();
      show(c);
    });
    $("[data-new]", box).addEventListener("click", () => { S.new = !S.new; show(c); });
  }
  function address() {
    const u = new URLSearchParams(location.search);
    u.delete("a"); u.delete("d");
    if (S.a) u.set(S.a[0], S.a.slice(2));
    const s = u.toString();
    try { history.replaceState(history.state, "", location.pathname + (s ? "?" + s : "") + "#" + D.f[S.c].s); } catch (e) { /* file:// */ }
  }
  function sync(c) {
    const sec = $(`[data-f="${c}"]`, wrap), F = D.f[c];
    $$("[data-s]", sec).forEach((s) => {
      const v = s.dataset.s === "k" ? S.k[c] || "" : S[s.dataset.s];
      if (s.dataset.s === "a" && v && ![...s.options].some((o) => o.value === v)) {   // бұл форматта жоқ академия: таңдау сақталады, бірақ тізімде шынымен бос екені көрінеді
        s.append(el(`<option value="${esc(v)}">${esc(v[0] === "a" ? D.ac[v.slice(2)][0] : dirs[v.slice(2)])}</option>`));
      }
      s.value = v; s.classList.toggle("is-on", !!v);
    });
    const b = $("[data-new]", sec);
    if (b) b.setAttribute("aria-pressed", String(S.new));
    return F;
  }

  // ================================================================ тізім
  async function show(c, more) {
    const F = sync(c), sec = $(`[data-f="${c}"]`, wrap), list = $("[data-list]", sec), btn = $("[data-more]", sec), num = $("[data-n]", sec), v = V[c], k = key(c);
    const clean = (s) => $$(s, sec).forEach((x) => x.remove());
    clean('.wlb-empty[role="alert"]');
    // тізім мен саны соңғы көрсетілген күйінде: жүктеу белгісінен не қатеден кейін қалпына келеді
    const calm = () => { list.hidden = false; list.setAttribute("aria-busy", "false"); btn.hidden = v.shown >= v.all; count(num, v.shown, v.all, F); };
    if (more && (v.busy || k !== v.key)) return;   // «Тағы көрсету» екі рет басылса, бір рет орындалады; сүзгі жүктеліп жатқанда орындалмайды
    if (!more && k === v.key) { calm(); return; }
    clean(".wlb-empty");
    const get = async (srcs) => {
      v.busy = btn.disabled = true;
      if (more) btn.textContent = WAIT; else { list.setAttribute("aria-busy", "true"); if (num) num.textContent = WAIT; }
      try { await Promise.all(srcs.map(load)); return key(c) === k; } catch (e) {
        if (key(c) !== k) return false;
        clean(".wlb-empty");
        const p = el('<div class="wlb-empty" role="alert"><p>Тізім жүктелмеді. Интернетті тексеріп, қайта көр.</p><button type="button" class="btn secondary">Қайта көру</button></div>');
        $("button", p).addEventListener("click", () => { show(c, more); });
        calm();
        if (!more && k !== plainKey) { list.hidden = btn.hidden = true; if (num) num.textContent = ""; }   // сүзгіге сай келмейтін ескі тізімді нәтиже деп көрсетпейміз
        list.after(p);
        return false;
      } finally { v.busy = btn.disabled = false; if (more) btn.textContent = MORE; }
    };
    const all = F.n <= D.first[c];
    if (!all && !lib(c) && !await get([file(c, 0)])) return;   // жүктелмеді не жүктеліп жатқанда сүзгі өзгерді
    const L = lib(c), test = (a, l, d, t) => pick(a) && (!F.cut || !S.t || (S.t === "s" ? d <= F.cut : d > F.cut)) && (!S.k[c] || S.k[c] === t) && !(S.new && done(a, l, c));
    if (all) {   // бәрі бетте тұр: жасыру жеткілікті
      const its = $$(":scope > li", list);
      let n = 0;
      its.forEach((li) => { const ok = test(li.dataset.a, li.dataset.l, +li.dataset.d, li.dataset.k); li.hidden = !ok; n += ok; });
      v.key = k; v.shown = v.all = n; calm(); empty(n, list, c);
      return;
    }
    const ids = [];
    L.idx.forEach((x, i) => { if (test(x[0], x[1], x[2], x[3])) ids.push(i); });
    const from = more ? v.shown : 0, to = Math.min(ids.length, from + (more ? STEP : Math.max(D.first[c], v.want || 0)));
    const need = [...new Set(ids.slice(from, to).map((i) => Math.floor(i / L.n)))].filter((p) => !L.parts[p]);
    if (need.length && !await get(need.map((p) => file(c, p)))) return;
    const t = document.createElement("template");
    t.innerHTML = ids.slice(from, to).map((i) => fill(L, i)).join("");
    const fresh = [...t.content.children];
    fresh.forEach((li) => dress(li, c));
    if (!more) list.replaceChildren();
    list.append(...fresh);
    v.key = k; v.shown = to; v.all = ids.length; v.want = 0;
    calm();
    empty(ids.length, list, c);
    if (c === "g") aim();
    if (more && fresh[0]) { const a = $("a, summary, button", fresh[0]); if (a) a.focus({ preventScroll: true }); }
  }
  const count = (p, n, all, F) => { if (p) p.textContent = all ? (n < all ? `${n} / ${all} ${F.u}` : `${all} ${F.u}`) : ""; };
  function empty(n, list, c) {
    if (n) return;
    const p = el(`<div class="wlb-empty"><p>${S.new && !S.t && !S.k[c] ? "Мұнда өтпегенің қалмады." : "Бұл сүзгіге сай ештеңе жоқ."}</p><button type="button" class="btn secondary">Сүзгіні тазалау</button></div>`);
    $("button", p).addEventListener("click", () => { S.a = S.t = ""; S.k[c] = ""; S.new = false; address(); show(c); const s = $(`[data-f="${c}"] select`, wrap); if (s) s.focus(); });
    list.after(p);
  }
  function dress(li, c) {
    mark(li, c);
    if (c !== "a") return;
    $$("a.wlb-pl", li).forEach((a) => {   // JavaScript бар: сілтеме ойнату түймесіне айналады
      const b = document.createElement("button");
      b.type = "button"; b.className = a.className; b.innerHTML = a.innerHTML;
      Object.assign(b.dataset, a.dataset);
      b.setAttribute("aria-label", `${$("span", a).textContent}, ${$("b", a).textContent}: ойнату, «${$(".wlb-tx b", li).textContent}»`);
      a.replaceWith(b);
    });
    light();
  }

  // ================================================================ «Ойын»: таңдалған ойын сілтемеге қосылады, сабақ бірден сол ойыннан ашылады (ao-wings-games.js)
  const aim = () => $$('[data-f="g"] [data-list] a[href*="#wp-g"]', wrap).forEach((a) => a.setAttribute("href", a.getAttribute("href").replace(/(\?oyin=[a-z]+)?#wp-g$/, (S.gm ? "?oyin=" + S.gm : "") + "#wp-g")));
  function games() {
    const h = $("[data-gmh]", wrap), was = h && h.textContent, all = $$("[data-gm]", wrap).map((x) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = x.className; b.dataset.gm = x.dataset.gm; b.innerHTML = x.innerHTML; b.setAttribute("aria-pressed", "false");
      x.replaceWith(b);
      return b;
    });
    all.forEach((b) => b.addEventListener("click", () => {
      S.gm = S.gm === b.dataset.gm ? "" : b.dataset.gm;
      all.forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.gm === S.gm)));
      h.textContent = S.gm ? `${$("b", b).textContent}: қай сабақпен ойнайсың?` : was;
      aim();
    }));
  }

  // ================================================================ қойындылар
  function tab(c, how) {
    if (!D.f[c]) return;
    S.c = c;
    $$("[data-tab]", tabs).forEach((a) => { const on = a.dataset.tab === c; a.setAttribute("aria-selected", String(on)); a.tabIndex = on ? 0 : -1; if (on && how === "key") a.focus(); });
    $$(".wlb-p", wrap).forEach((p) => { p.hidden = p.dataset.f !== c; });
    return show(c);
  }
  const code = () => { const h = location.hash.slice(1); return CODES.find((c) => D.f[c].s === h || c === h); };
  tabs.setAttribute("role", "tablist");
  tabs.setAttribute("aria-label", "Сегіз формат");
  $$("li", tabs).forEach((li) => li.setAttribute("role", "presentation"));
  $$("[data-tab]", tabs).forEach((a) => { const id = D.f[a.dataset.tab].s; a.id = "t-" + id; a.setAttribute("role", "tab"); a.setAttribute("aria-controls", id); });
  $$(".wlb-p", wrap).forEach((p) => { p.setAttribute("role", "tabpanel"); p.setAttribute("aria-labelledby", "t-" + p.id); p.tabIndex = -1; });
  wrap.classList.add("is-js");
  tabs.addEventListener("click", (e) => { const a = e.target.closest("[data-tab]"); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); tab(a.dataset.tab); address(); });
  tabs.addEventListener("keydown", (e) => {
    const i = CODES.indexOf(S.c), n = CODES.length, to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: n - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); tab(CODES[(to + n) % n], "key"); address(); } else if (e.key === " ") { e.preventDefault(); e.target.click(); }
  });
  addEventListener("hashchange", () => { const c = code(); if (c) { tab(c); jump(); } });
  const jump = () => tabs.parentNode.scrollIntoView({ block: "start", behavior: "instant" });

  // ================================================================ күннің топтамасы: құрылғының күні тізімдегі жиынтықты таңдайды
  function mix() {
    const box = $(".wlb-mix");
    if (!box || !D.mix.length) return;
    const x = new Date(), day = Math.floor(Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()) / 864e5), M = D.mix[day % D.mix.length];
    $("[data-mix-h]", box).textContent = "Бүгінгі топтама";
    $$("[data-mx]", box).forEach((a, i) => {
      const [u, t, m] = M[i], p = /^academy\/([a-z0-9-]+)\/([a-z0-9-]+)\.html#wp-([a-z])$/.exec(u);
      a.setAttribute("href", u); $("b", a).textContent = t; $(".wlb-m", a).textContent = m;
      a.classList.toggle("is-done", !!(p && done(p[1], p[2], p[3])));
    });
  }

  // ================================================================ карточка: бүгін қайталанатындар
  function dues() {
    const sec = $('[data-f="k"]', wrap);
    if (!sec) return;
    const old = $(".wlb-dueall", sec);
    if (old) old.remove();
    const rows = D.f.k.rv.map((a) => [a, due(a)]).filter((r) => r[1]), n = rows.reduce((s, r) => s + r[1], 0);
    if (n) $(".wlb-l", sec).after(el(`<p class="wlb-dueall"><b>Бүгін ${n} карточканың қайталау күні.</b> ${rows.map((r) => `<a href="academy/${r[0]}/review.html">${esc(D.ac[r[0]][0])}: ${r[1]}</a>`).join(", ")}</p>`));
  }

  // ================================================================ ойнатқыш: бір ғана <audio>
  const LS = "ao17:lib", RATES = [1, 1.25, 1.5, .8];
  const P = { play: '<path d="M6 4.5v15l13-7.5z"/>', pause: '<path d="M7 5v14M17 5v14"/>', next: '<path d="M6 5v14l10-7zM19 5v14"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>' };
  let au = null, ui = null, cur = null, saved = 0, moved = false, heard = 0;   // moved: алға аттап өткен; heard: үзбей тыңдалған жері
  const st = () => read(LS);
  function keep(fn) { const s = st(); fn(s); try { localStorage.setItem(LS, JSON.stringify(s)); } catch (e) { /* жеке режим */ } }
  // тізімдегі барлық аудио, көрініп тұрған ретімен: «келесі» осыдан алады
  const queue = () => $$('[data-f="a"] .wlb-pl', wrap).filter((b) => !b.closest("li").hidden);
  const info = (b) => { const li = b.closest("li"); return { src: b.dataset.src, k: b.dataset.k, d: +b.dataset.d, a: li.dataset.a, l: li.dataset.l, t: $(".wlb-tx b", li).textContent, u: $(".wlb-tx", li).getAttribute("href"), n: $("span", b).textContent, an: D.ac[li.dataset.a][0] }; };
  function light() { $$('[data-f="a"] .wlb-pl', wrap).forEach((b) => { const on = !!cur && b.dataset.src === cur.src; b.classList.toggle("is-on", on); if (b.tagName === "BUTTON") { const run = !!(on && au && !au.paused); b.setAttribute("aria-pressed", String(run)); $("svg", b).innerHTML = run ? P.pause : P.play; } }); }
  function mount() {
    ui = el(`<section class="wlb-play" aria-label="Ойнатқыш"><div>
      <button type="button" class="is-pp" data-pp></button><p><a data-tt></a><span data-ta role="status"></span></p>
      <div class="wlb-sk"><span data-t0>0:00</span><input type="range" min="0" max="1" step="1" value="0" aria-label="Аудионың орны"><span data-t1></span></div>
      <div class="wlb-ct"><button type="button" data-rt></button><button type="button" data-nx aria-label="Келесі аудио">${ic(P.next)}</button><button type="button" data-cl aria-label="Ойнатқышты жабу">${ic(P.x)}</button></div></div></section>`);
    document.body.append(ui);
    document.body.classList.add("wlb-open");
    if (!au) engine();
    $("[data-pp]", ui).addEventListener("click", () => (au.paused ? go() : au.pause()));
    $("[data-nx]", ui).addEventListener("click", next);
    $("[data-cl]", ui).addEventListener("click", close);
    $("[data-rt]", ui).addEventListener("click", () => { const r = RATES[(RATES.indexOf(au.playbackRate) + 1) % RATES.length]; rate(r); keep((s) => { s.r = r; }); });
    $("input", ui).addEventListener("input", (e) => seek(+e.target.value));
    rate(RATES.includes(st().r) ? st().r : 1);
  }
  function engine() {
    au = new Audio(); au.preload = "none";
    ["play", "pause"].forEach((n) => au.addEventListener(n, () => { face(!au.paused); light(); if (au.paused) pos(); else if (cur) cur.over = false; }));
    au.addEventListener("loadedmetadata", place);
    au.addEventListener("timeupdate", () => {
      if (!ui || !cur || au._at !== undefined || au.seeking) return;
      if (!moved) heard = Math.max(heard, au.currentTime);
      clock(au.currentTime);
      if (Date.now() - saved > 5000) pos();
    });
    au.addEventListener("error", () => { if (!ui || !cur) return; au._bad = true; au.pause(); face(false); light(); say("Дауыс жүктелмеді: интернетті тексеріп, қайта бас."); });
    au.addEventListener("ended", () => {
      if (!cur) return;
      const s = "ao17:" + cur.a, v = read(s);   // соңына дейін тыңдалды: сабақ бетіндегідей «Тыңдау» қанаты көтеріледі
      if (!moved) { v.fmt = obj(v.fmt); v.fmt.w = obj(v.fmt.w); const w = (v.fmt.w[cur.l] = obj(v.fmt.w[cur.l])); if (!w.a) { w.a = Date.now(); try { localStorage.setItem(s, JSON.stringify(v)); } catch (e) { /* жеке режим */ } } memo = {}; $$('[data-f="a"] [data-list] > li', wrap).forEach((li) => mark(li, "a")); }
      keep((x) => { delete obj(x.p)[cur.src]; delete obj(x.m)[cur.src]; delete x.last; });
      cur.over = true;
      next();
    });
    addEventListener("pagehide", pos);
  }
  function close() {
    pos(); au.pause();
    const b = queue().find((x) => x.dataset.src === cur.src);
    ui.remove(); ui = null; cur = null; document.body.classList.remove("wlb-open"); light(); resume();
    if ("mediaSession" in navigator) navigator.mediaSession.metadata = null;
    if (b && b.offsetParent) b.focus(); else $('[aria-selected="true"]', tabs).focus();
  }
  const say = (t) => { if (ui) $("[data-ta]", ui).textContent = t; }, by = (x) => `${x.n}, ${x.an}`;
  const face = (on) => { if (!ui) return; const b = $("[data-pp]", ui); b.innerHTML = ic(on ? P.pause : P.play); b.setAttribute("aria-label", on ? "Тоқтату" : "Ойнату"); };
  const rate = (r) => { au.defaultPlaybackRate = au.playbackRate = r; const t = String(r).replace(".", ","), b = $("[data-rt]", ui); b.textContent = t + "×"; b.setAttribute("aria-label", `Жылдамдығы: ${t} есе`); };
  const clock = (x) => { const rg = $("input", ui); rg.value = x; rg.setAttribute("aria-valuetext", mmss(x)); $("[data-t0]", ui).textContent = mmss(x); };
  function pos() {
    if (!cur || cur.over || !au || au._at !== undefined || au.currentTime < 1) return;
    saved = Date.now();
    keep((s) => {
      s.p = obj(s.p); s.m = obj(s.m); delete s.p[cur.src]; delete s.m[cur.src];
      const old = Object.keys(s.p); if (old.length > 39) { delete s.p[old[0]]; delete s.m[old[0]]; }
      s.p[cur.src] = Math.round(au.currentTime); if (moved) s.m[cur.src] = 1;
      s.last = { src: cur.src, k: cur.k, d: cur.d, a: cur.a, l: cur.l, t: cur.t, u: cur.u, n: cur.n, an: cur.an };
    });
  }
  function seek(x) {
    if (x < 1) { moved = false; heard = 0; } else if (x > heard + 2) moved = true;
    au._at = x; clock(x); place();
  }
  // күтіп тұрған орынға қою. Сервер файлды бөліп бере алмаса (офлайн, жергілікті сервер), толық алып, сол көшірмесінен ойнатамыз
  function place() {
    const x = au._at, r = au.seekable;
    if (x === undefined || !cur) return;
    if (au.readyState < 1) { if (au.paused && au.preload === "none") { au.preload = "metadata"; au.load(); } return; }   // «loadedmetadata» осында қайта келеді
    if (au.src.startsWith("blob:") || (r.length && r.end(r.length - 1) >= x)) { delete au._at; au.currentTime = x; return; }
    const src = cur.src;
    if (au._w === src) return;
    au._w = src;
    fetch(ROOT + src).then((y) => { if (!y.ok) throw new Error(y.status); return y.blob(); }).then((b) => {
      if (!cur || au._w !== src) return;
      const on = !au.paused, p = au.defaultPlaybackRate;
      au._w = null;
      au.src = URL.createObjectURL(new Blob([b], { type: "audio/mpeg" })); au.playbackRate = p;
      if (on) go(); else { au.preload = "metadata"; au.load(); }
    }).catch(() => { if (au._w === src) { au._w = null; delete au._at; } });
  }
  function go() {
    if (au._bad) { au._bad = false; const at = +obj(st().p)[cur.src]; if (at) au._at = at; say(by(cur)); au.load(); }
    const p = au.play();
    if (p && p.catch) p.catch(() => { if (au.paused) { face(false); light(); } });
  }
  function start(x) {
    if (!ui) mount(); else pos();
    const s = st(), at = +obj(s.p)[x.src] || 0, back = at > 2 && at < x.d - 3, r = au.defaultPlaybackRate;
    cur = x; moved = back && !!obj(s.m)[x.src]; heard = back ? at : 0; delete au._at; au._w = null; au._bad = false;
    if (au.src.startsWith("blob:")) URL.revokeObjectURL(au.src);
    au.preload = "none"; au.src = ROOT + x.src; au.playbackRate = r;
    const a = $("[data-tt]", ui); a.textContent = x.t; a.href = x.u;
    say(by(x));
    $("input", ui).max = Math.round(x.d); clock(back ? at : 0); $("[data-t1]", ui).textContent = mmss(x.d);
    const rs = $("[data-resume]", wrap); if (rs) rs.hidden = true;
    if (back) au._at = at;
    go(); face(true); light();
    if ("mediaSession" in navigator && window.MediaMetadata) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: x.t, artist: by(x), album: "AO17" });
      const h = (n, f) => { try { navigator.mediaSession.setActionHandler(n, f); } catch (e) { /* қолдау жоқ */ } };
      h("play", go); h("pause", () => au.pause()); h("nexttrack", next);
    }
  }
  async function next() {
    const was = cur;
    let Q = queue(), i = Q.findIndex((b) => b.dataset.src === cur.src);
    if (i === Q.length - 1 && !$('[data-f="a"] [data-more]', wrap).hidden) { const f = document.activeElement; await show("a", true); if (f && f !== document.body) f.focus({ preventScroll: true }); Q = queue(); }
    if (!ui || cur !== was) return;   // жүктелгенше ойнатқыш жабылды не басқасы таңдалды
    const b = Q[i + 1];
    if (b) start(info(b)); else { au.pause(); face(false); say("Тізім аяқталды."); }
  }
  function resume() {
    const p = $("[data-resume]", wrap), s = st(), x = obj(s.last);
    if (!p) return;
    const at = +obj(s.p)[x.src];
    p.hidden = !(at > 2 && x.d > 0 && /^assets\/audio\/[a-z0-9/-]+\.mp3(\?[0-9a-f]+)?$/.test(x.src) && /^academy\/[a-z0-9/-]+\.html#wp-a$/.test(x.u) && has(D.ac, x.a));
    if (p.hidden) return;
    p.replaceChildren(el('<button type="button" class="btn secondary"></button>'));
    p.firstChild.textContent = `Жалғастыру: «${x.t}», ${mmss(at)}`;
    p.firstChild.onclick = () => { start(x); $("[data-pp]", ui).focus(); };
  }
  wrap.addEventListener("click", (e) => {
    const b = e.target.closest("button.wlb-pl");
    if (b) { if (cur && cur.src === b.dataset.src) { if (au.paused) go(); else au.pause(); } else start(info(b)); return; }
    const m = e.target.closest("[data-more]");
    if (m) show(m.closest(".wlb-p").dataset.f, true);
  });

  // ================================================================ бастау
  CODES.forEach((c) => {
    const sec = $(`[data-f="${c}"]`, wrap), F = D.f[c];
    bar(c);
    $$("[data-list] > li", sec).forEach((li) => dress(li, c));
    V[c].key = plainKey;
    $("[data-more]", sec).hidden = V[c].shown >= F.n;
    count($("[data-n]", sec), V[c].shown, F.n, F);
  });
  mix(); dues(); resume(); games();
  // «Артқа» басқанда не бет жаңарғанда тізім сол қалпында ашылады: күй осы бетшенің тарихында ғана тұрады (history.state), сақталмайды
  const snap = () => { try { history.replaceState({ wlb: { t: S.t, k: S.k, n: S.new, c: S.c, shown: V[S.c].shown, y: Math.round(scrollY) } }, ""); } catch (e) { /* file:// */ } };
  addEventListener("pagehide", snap);
  wrap.addEventListener("click", (e) => { if (e.target.closest("a[href]")) snap(); });
  const c0 = code(), old = obj(obj(history.state).wlb);
  if (old.c === (c0 || S.c)) {
    S.t = ["s", "l"].includes(old.t) ? old.t : ""; S.new = !!old.n;
    CODES.forEach((c) => { const v = obj(old.k)[c]; if (D.f[c].k.some((k) => k[0] === v)) S.k[c] = v; });
    if (old.shown > V[old.c].shown) { V[old.c].want = Math.min(old.shown, 240); V[old.c].key = ""; }
    tab(old.c).then(() => scrollTo({ top: +old.y || 0, behavior: "instant" }));
  } else {
    tab(c0 || S.c);
    if (c0) requestAnimationFrame(jump);
  }
  // «Артқа» басылғанда не сабақ басқа бетшеде өтілгенде белгілер жаңарады
  const renew = () => { memo = {}; mix(); dues(); $$(".wlb-p", wrap).forEach((p) => $$("[data-list] > li", p).forEach((li) => mark(li, p.dataset.f))); };
  addEventListener("pageshow", (e) => { if (e.persisted) renew(); });
  addEventListener("storage", (e) => { if (!e.key || (e.key.startsWith("ao17:") && e.key !== LS)) renew(); });
  window.AO17FormatLib = { state: S, tab, show, done, get audio() { return au; }, get now() { return cur; } };   // тесттер үшін
})();
