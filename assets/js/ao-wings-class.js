/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 «Тақта режимі»: сабақ бетін бір проекторда өткізетін толық экранды слайдтар (docs/WINGS.md, сабақ беті - tools/academy/wingkit.py).
   Слайдтар сабақта шынымен бар бөлімдерден ғана құралады: мақсат пен болжам, фильм (беттің өз ойнатқышы осында көшіп келеді, бөлек код жоқ),
   комикс, сызба, жағдаят (қол санау), талданған үлгі не құрал, топтық ойын (ao-wings-games.js, «Арқан тарту»), үш шығу сұрағы, қорытынды мен үй тапсырмасының QR-ы.
   Ашылуы: AO17Class.open(D) не мекенжайда ?taqta=1 (?taqta=20 - қысқа жоспар). Файл тек сұралғанда жүктеледі.
   Пернелер: ← → PageUp PageDown (пульт), бос орын, 1-4 (қол қосу, фильмнің сұрағында нұсқа таңдау), F не F5 толық экран, «.» не B қара экран, N ескерту, Esc жабу.
   Оқушылар туралы ештеңе сақталмайды: слайдтың орны мен қол саны осы қойындының sessionStorage-ында ғана, бет кездейсоқ жаңарса, сабақ сол жерінен жалғасады. Таза функциялар Node-та тексеріледі: tests/academy/wings-class.test.js. */
(function () {
  "use strict";
  const DOM = typeof document !== "undefined" && typeof window !== "undefined";
  const W = DOM ? window : globalThis;

  // ================================================================ таза функциялар: уақыт жоспары, қол санау
  // Салмағы - 45 және 20 минуттық сабақтағы үлесі; фильмнің уақыты өз ұзақтығынан, жағдаяттікі шешім санынан шығады (кестеде - төрт шешім).
  // Академия бетіндегі «Сыныпта қолдану» да осы кестені оқиды: tools/academy/structure.py, schedule
  const STEPS = {
    start: ["Кіріспе", 4, 2], film: ["Фильм", 0, 0], comic: ["Комикс", 5, 3], fig: ["Сызба", 3, 2], case: ["Жағдаят", 10, 6], model: ["Үлгі", 6, 4],
    tool: ["Құрал", 7, 5], game: ["Топтық ойын", 6, 4], exit: ["Шығу сұрақтары", 4, 3], end: ["Қорытынды", 3, 2],
  };
  const ORDER = Object.keys(STEPS), FIXED = ["start", "exit", "end"];
  /** Қай қадамдар бірден қосулы тұрады: 45 минутта - бәрі (үлгі болса, құрал қосымша), 20 минутта - фильм, жағдаят, ойын (ойын жоқ болса, комикс).
      Бес шешімді жағдаят 20 минутқа ойынмен бірге сыймайды: ойын өшулі тұрады, мұғалім қаласа, өзі қосады. */
  function picks(have, total, steps) {
    const on = (k) => FIXED.includes(k) || (total > 30 ? !(k === "tool" && have.includes("model")) : ["film", "case"].includes(k) || (k === (have.includes("game") ? "game" : "comic") && !(have.includes("case") && steps > 4)));
    return ORDER.filter((k) => have.includes(k) && on(k));
  }
  /** Әр қадамның минуты: қосындысы дәл total, әр қадам кемінде 1 минут. sec - фильмнің ұзақтығы (секунд), steps - жағдаяттың шешім саны. */
  function schedule(kinds, total, sec, steps) {
    const long = total > 30, ks = ORDER.filter((k) => kinds.includes(k)), out = {}, w = (k) => STEPS[k][long ? 1 : 2];
    let left = total, rest = ks.filter((k) => k !== "film");
    if (ks.includes("film")) { out.film = Math.max(1, Math.min(Math.ceil((sec || 90) / 60) + (long ? 2 : 1), Math.floor(total / 3))); left -= out.film; }
    if (ks.includes("case")) {   // рөлге 1 минут, қалғаны әр шешімге тең; басқа қадамдар үшін қысқармайды
      const need = Math.round(1 + (steps || 4) * (w("case") - 1) / 4);
      rest = rest.filter((k) => k !== "case");
      out.case = Math.max(1, Math.min(left - rest.length, Math.max(need, Math.round(left * need / rest.reduce((s, k) => s + w(k), need))))); left -= out.case;
    }
    const sum = rest.reduce((s, k) => s + w(k), 0), raw = rest.map((k) => [k, left * w(k) / sum]);
    raw.forEach(([k, v]) => { out[k] = Math.max(1, Math.floor(v)); });
    let d = left - rest.reduce((s, k) => s + out[k], 0);
    const by = raw.slice().sort((a, b) => (b[1] % 1) - (a[1] % 1) || b[1] - a[1]);
    for (let i = 0; d > 0 && by.length; i++, d--) out[by[i % by.length][0]]++;
    while (d < 0) { const k = rest.slice().sort((a, b) => out[b] - out[a])[0]; if (out[k] < 2) break; out[k]--; d++; }
    return ks.map((k) => [k, out[k]]);
  }
  /** Жағдаяттың үздік жолындағы шешім саны: тармақтың қосымша қадамы жоспарға кірмейді (wingkit.py, case_way дәл осылай санайды) */
  const way = (C) => { let n = 0; for (let i = 0; i >= 0 && i < C.steps.length; n++) { const o = C.steps[i].o.find((x) => x[1] === 2) || []; i = o.length > 3 ? o[3] : i + 1; } return n; };
  /** Бір шешімді талқылауға қанша секунд қалады: рөлге 1 минут, әр шешімде қол санау мен салдарын оқуға 40 секунд. 30-дан аз болса, 0. */
  const talk = (min, steps) => { const x = (min - 1) * 60 / steps - 40; return x < 25 ? 0 : Math.min(180, Math.max(1, Math.floor((x + 10) / 30)) * 30); };
  const sum = (a) => a.reduce((s, x) => s + (+x || 0), 0);
  /** Ең көп қол көтерілген нұсқа; қол жоқ болса -1. Тең болса - біріншісі. */
  const top = (votes) => (sum(votes) ? votes.indexOf(Math.max(...votes.map((v) => +v || 0))) : -1);
  const share = (n, all) => (all ? Math.round(n / all * 100) : 0);
  /** Шығу сұрақтарының қорытындысы: {rows: [[дұрысы, барлығы, пайызы], ...], low: 60 пайызға жетпеген сұрақтардың реті}. */
  function tally(rows) {
    const r = rows.map(([votes, ok]) => { const all = sum(votes); return [+votes[ok] || 0, all, share(+votes[ok] || 0, all)]; });
    return { rows: r, low: r.map((x, i) => (x[1] && x[2] < 60 ? i : -1)).filter((i) => i >= 0), any: r.some((x) => x[1]) };
  }
  /** Жағдаяттың соңы: ao-wings.js-тегі есеппен бірдей (тармақталған жолда ұпай қадам санына келтіріледі). */
  function ending(C, log) {
    const N = C.steps.length, got = sum(log.map((x) => C.steps[x.i].o[x.j][1])), max = log.length * 2;
    const sc = max === N * 2 ? got : Math.round(got / (max || 1) * N * 2);
    const hurt = C.end.length > 1 && log.some((x) => { const o = C.steps[x.i].o[x.j]; return !o[1] || (o[3] < 0 && o[1] < 2); });   // салдары ауыр таңдаудан кейін үздік соңы берілмейді
    return { got, max, end: C.end.find((x, i) => sc >= x[0] && (i || !hurt)) || C.end[C.end.length - 1] };
  }

  /** Қойындының жадынан оқылған күйді осы сабаққа сәйкестендіру: бүлінгені не сабақ жаңарғанда ескіргені алынбайды. Жоспары танылмаса - null. */
  function sane(x, have, C) {
    if (!x || !Array.isArray(x.on) || ![45, 20].includes(x.total)) return null;
    const obj = (o) => (o && typeof o === "object" && !Array.isArray(o) ? o : {}), n = (v) => Math.max(0, +v || 0), votes = {}, k = obj(x.case), log = k.log;
    Object.entries(obj(x.votes)).forEach(([q, v]) => { if (Array.isArray(v)) votes[q] = v.map((c) => Math.min(999, Math.floor(n(c)))); });
    let i = 0;
    const known = C && Array.isArray(log) && log.every((l) => { const o = l && l.i === i && C.steps[i] && C.steps[i].o[l.j]; if (o) i = o.length > 3 ? o[3] : i + 1; return !!o; });
    const ok = known && (k.show === "q" ? !!C.steps[i] : log.length > 0 && (k.show === "r" || (k.show === "end" && !C.steps[i])));
    return { total: x.total, on: ORDER.filter((q) => have.includes(q) && (FIXED.includes(q) || x.on.includes(q))), at: Math.floor(n(x.at)), st: (Array.isArray(x.st) ? x.st : []).map(n), votes, case: ok ? { log, show: k.show } : null, exit: obj(x.exit), claim: !!x.claim, quiet: !!x.quiet };
  }

  /** Нұсқалардың тақтадағы реті: сабақ бетіндегімен бірдей (ao-wings.js, order). Мұғалімнің басылған жоспарындағы әріптер де осыдан шығады (ao-komekshi.js). */
  const hash = (t) => { let x = 2166136261; for (const c of t) x = Math.imul(x ^ c.charCodeAt(0), 16777619); x ^= x >>> 15; x = Math.imul(x, 2246822507); return (x ^ x >>> 13) >>> 0; };
  function order(opts, key, aid, lid) {
    const a = opts.map((_, j) => j), h = (x) => hash(`${aid}.${lid}.${key}.${x}`);
    return opts.every((o) => /^[\d\s\u00a0.,:%₸+−-]+$/.test(o)) ? a : a.sort((x, y) => h(x) - h(y));
  }
  /** «10-15 минут» жолдың соңында екіге бөлінбейді: сызықшаның қасына көрінбейтін біріктіргіш қойылады. */
  const glue = (s) => s.replace(/(\d)([-−])(?=\d)/g, "$1\u2060$2\u2060");

  const API = { STEPS, ORDER, FIXED, picks, schedule, talk, way, top, share, tally, ending, sane, order, glue };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  W.AO17Class = API;
  if (!DOM) return;

  // ================================================================ көмекшілер
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const el = (h) => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstElementChild; };
  const mmss = (s) => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  const cap = (s) => s.slice(0, 1).toUpperCase() + s.slice(1);
  const me = document.currentScript && document.currentScript.src;
  const ROOT = me && /assets\/js\/ao-wings-class\.js/.test(me) ? me.replace(/assets\/js\/ao-wings-class\.js.*$/, "") : (W.CS50KZ && W.CS50KZ.ROOT_URL) || "../../";
  const LET = ["A", "B", "C", "D", "E"];
  const ic = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${d}</svg>`;
  const I = {
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', left: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>', right: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', check: '<path d="M20 6 9 17l-5-5"/>',
    note: '<path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719"/>',
    hand: '<path d="M18 11V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2"/><path d="M14 10V4a2 2 0 0 0-2-2 2 2 0 0 0-2 2v2"/><path d="M10 10.5V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
  };
  const script = (rel, ready) => (ready() ? Promise.resolve() : new Promise((ok, no) => {
    const s = document.createElement("script"); s.src = ROOT + rel; s.onload = () => (ready() ? ok() : no(new Error(rel))); s.onerror = () => no(new Error(rel)); document.head.append(s);
  }));
  const style = (f) => new Promise((ok) => {
    if ($(`link[rel=stylesheet][href*="${f}"]`)) return ok();
    const l = document.createElement("link"); l.rel = "stylesheet"; l.href = `${ROOT}assets/css/${f}`; l.onload = ok; l.onerror = () => { l.remove(); ok(); }; document.head.append(l);
  });
  /** SVG көшірмесі: ішкі id-лер қайталанбайды, әйтпесе градиент пен қиынды жасырын түпнұсқаға сілтеп, көрінбей қалады. */
  let uid = 0;
  function copy(node) {
    const n = ++uid, ids = $$("[id]", node).map((x) => x.id);
    let h = node.outerHTML;
    ids.forEach((id) => { const q = id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); h = h.replace(new RegExp(`(id="|href="#|url\\(["']?#|url\\(&quot;#)${q}(?=["')&])`, "g"), `$1${id}-t${n}`); });
    return el(h);
  }

  // ================================================================ сабақта не бар
  function read(D) {
    const art = $("#main") || document.body, L = { D: D || {} };
    L.kk = L.D.kk || ($("h1", art) || {}).textContent || "";
    L.ac = L.D.ac || ($(".ac-crumb a:last-of-type", art) || {}).textContent || "";
    const g = $(".mk-goal", art);
    L.goal = g ? g.textContent.replace(/^\s*Мақсат(ы)?:\s*/, "").trim() : "";
    L.film = $("[data-film] .wv");
    L.comic = $$("#wp-c .cx-p").map((p) => ({ wide: p.classList.contains("cx-wide"), svg: $("svg.cx-art-w", p) || $("svg", p), cap: ($(".cx-cap", p) || {}).textContent || "", alt: ($(".cx-pt", p) || {}).textContent || "",
      say: $$(".cx-b", p).map((b) => { const w = ($(".cx-who", b) || {}).textContent || ""; return [w.replace(/\s*\(.*$/, "").replace(/:\s*$/, "").trim(), b.textContent.slice(w.length).trim()]; }) })).filter((p) => p.svg);
    const f = $(".wg-fig");
    L.fig = f && $(".wg-box", f) ? { box: $(".wg-box", f), cap: ($("figcaption", f) || {}).textContent || "" } : null;
    const m = $("#model");
    L.model = m && $(".wm li", m) ? { t: $("h2", m).textContent.replace(/^Талданған үлгі:\s*/, ""), lead: ($(".mk-ti", m) || {}).textContent || "", parts: $$(".wm > li", m).map((li) => [$(".wm-f", li), $(".wm-n", li).textContent]) } : null;
    const t = $("#tool"), app = t && $(".mk-app", t);
    L.tool = app && !$(".mk-nojs", app) ? { app, t: $("h2", t).textContent.replace(/^(\d+\.\s*)?[^:]*:\s*/, "").replace(/\s*\d+ мин$/, ""), lead: ($(".mk-ti", t) || {}).textContent || "" } : null;
    // шығу сұрақтары: қолдану сұрақтары, олар жоқ болса - сабақтың өз тесті
    const base = $$("#quiz .mk-q").map((q) => { const o = $$(".mk-opt span", q).map((x) => x.textContent), w = ($(".mk-why", q) || {}).textContent || ""; return [($("legend", q) || {}).textContent.replace(/^\s*\d+\s*/, ""), o, +q.getAttribute("data-a"), o.map(() => w)]; });
    L.exit = (L.D.quiz && L.D.quiz.length >= 3 ? L.D.quiz : base).slice(0, 3);
    L.claim = (L.D.facts || []).find((x) => !x[1]) || null;
    L.points = $$("#teach details li").map((x) => x.textContent);
    if (!L.points.length) L.points = $$("#check .mk-cl span").map((x) => x.textContent).slice(0, 3);
    L.have = ORDER.filter((k) => FIXED.includes(k) || (k === "comic" ? L.comic.length > 1 : k === "case" ? !!L.D.case : k === "game" ? tug(L.D) : !!L[k]));
    L.sec = Math.round(L.D.film && L.D.film.a ? L.D.film.a.d : W.AO17Wings && W.AO17Wings.film ? W.AO17Wings.film.total : 90);   // басылған жоспардағы санмен бірдей (wingplan.py)
    L.steps = L.D.case ? way(L.D.case) : 0;
    return L;
  }
  /** «Арқан тартуға» сұрақ жете ме: шарты ao-wings-games.js-тің өзінікімен бірдей */
  const tug = (D) => { try { return !!W.AO17Games.mount && W.AO17Games.logic.duelPool(D).flat().length >= 6; } catch (e) { return false; } };

  // ================================================================ сабақтың күйі: құрылғыға жазылмайды, осы қойынды жабылғанда өшеді
  let S = null;   // {L, total, on, plan, at: кадр, st: [қадамға кеткен секунд], votes, case, exit, claim}
  const KEY = "ao17:taqta:" + location.pathname, SAVED = ["total", "on", "at", "st", "votes", "case", "exit", "claim", "quiet"];
  const keep = () => { if (S && S.started) try { sessionStorage.setItem(KEY, JSON.stringify(SAVED.reduce((o, k) => ({ ...o, [k]: S[k] }), { ms: Date.now() }))); } catch (e) { /* жад жабық: күй тек ашық бетте */ } };
  const forget = () => { try { sessionStorage.removeItem(KEY); } catch (e) { /* жад жабық */ } };
  /** Бет жаңарған не «артқа» арқылы қайтқан болса - үзілген сабақ. Сілтемемен жаңадан келгенде - жаңа сынып, жаңа жоспар. */
  function recall() {
    try {
      const x = JSON.parse(sessionStorage.getItem(KEY)), nav = performance.getEntriesByType("navigation")[0];
      return x && nav && nav.type !== "navigate" && Date.now() - x.ms < 36e5 ? x : null;
    } catch (e) { return null; }
  }
  let box = null, frames = [], live = null, tick = 0, opener = null, inertd = [];

  /** Қол санау: әр нұсқаның жолы - сан өрісі мен «қосу, азайту» батырмалары. Саны тек жадта. */
  function hands(key, opts, pick) {
    const was = S.votes[key], v = (S.votes[key] = was && was.length === opts.length ? was : opts.map(() => 0));
    const u = el(`<ul class="wt-o">${opts.map((o, j) => `<li><i class="wt-bar"></i><b class="wt-l" aria-hidden="true">${LET[j]}</b>${pick ? `<button type="button" class="wt-tx" data-p="${j}">${esc(o)}</button>` : `<span class="wt-tx">${esc(o)}</span>`}
      <span class="wt-n" role="group" aria-label="${LET[j]} нұсқасына көтерілген қол"><button type="button" data-d="-1" data-v="${j}" aria-label="Бір қол азайту">−</button><input type="text" inputmode="numeric" maxlength="3" value="${v[j] || 0}" data-v="${j}" aria-label="${LET[j]}: қол саны"><button type="button" data-d="1" data-v="${j}" aria-label="Бір қол қосу">+</button></span></li>`).join("")}</ul>`);
    const paint = () => { const all = sum(v); $$("li", u).forEach((li, j) => { $(".wt-bar", li).style.transform = `scaleX(${all ? v[j] / all : 0})`; const f = $("input", li); if (document.activeElement !== f || +f.value !== v[j]) f.value = v[j]; }); };
    const set = (j, n) => { v[j] = Math.max(0, Math.min(999, n || 0)); paint(); }, told = (j) => tell(`${LET[j]}: ${v[j]} қол`);
    u.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.d) { set(+b.dataset.v, v[+b.dataset.v] + +b.dataset.d); told(+b.dataset.v); } else if (pick) pick(+b.dataset.p);
    });
    u.addEventListener("input", (e) => { const n = parseInt(e.target.value.replace(/\D/g, ""), 10); v[+e.target.dataset.v] = Math.max(0, Math.min(999, n || 0)); paint(); });
    u.addEventListener("focusin", (e) => { if (e.target.matches("input")) e.target.select(); });
    paint();
    return { u, v, add: (j) => { if (j < v.length) { set(j, v[j] + 1); told(j); } } };
  }
  const head = (t, x) => `<h2 class="wt-h${x ? " " + x : ""}" tabindex="-1">${esc(t)}</h2>`;

  // ================================================================ кадрлар. draw(host) - кадрды салады; {next, prev} true қайтарса, кадр ішінде қалады
  const F = {
    start(L) {
      const out = [{ note: "Мақсатты бір оқушы дауыстап оқысын.", draw(h) {
        h.append(el(`<div class="wt-goal"><div><p class="wt-ac">${esc(L.ac)}</p>${head(L.kk, "is-xl")}${L.goal ? `<p class="wt-gl"><b>Бүгінгі мақсат</b>${esc(L.goal)}</p>` : ""}</div></div>`));
        const r = $(".wg-ring"); if (r) { const g = copy(r); $$(".wg-q", g).forEach((q) => q.classList.remove("on", "off", "pop")); g.classList.remove("is-top"); const w = el('<div class="wt-ring"></div>'); w.append(g); $(".wt-goal", h).append(w); }
      } }];
      if (L.claim) out.push({ note: "Дұрыс жауабын айтпаңыз: сабақ соңында осы сөйлемге қайта ораласыздар.", draw(h) {
        h.append(el(`<div class="wt-claim">${head("Келісесің бе?")}<blockquote>${esc(L.claim[0])}</blockquote></div>`));
        const a = hands("claim0", ["Келісемін", "Келіспеймін"]); a.u.classList.add("is-2"); h.append(a.u); return { add: a.add };
      } });
      return out;
    },
    film(L) {
      const ask = (L.D.film || {}).ask;
      const mid = ask ? " Ортасында фильм өзі тоқтап, сұрақ қояды." : "", note = "«Келесі» фильмді бастайды, бос орын тоқтатады." + mid;
      return [{ cls: "is-film", note, draw(h) {
        const v = L.film, at = document.createComment("wv"), w = el(`<div class="wt-film mk"><h2 class="mk-sr wt-h" tabindex="-1">Сабақ-фильм</h2><div class="wg-p"></div></div>`), f = W.AO17Wings && W.AO17Wings.film;
        v.before(at); $(".wg-p", w).append(v); h.append(w);
        v.tabIndex = -1;   // пернелерді мұнда қабық тыңдайды: фокустың жақтауы проекторда фильмді қоршап тұрмайды
        setTimeout(() => { if (f) f.fit(); }, 80);
        if (!f) return { leave() { v.tabIndex = 0; at.replaceWith(v); } };
        const st = () => v.dataset.st, bx = $(".wv-ask", v), segs = $$(".wv-s", v), scene = () => segs.findIndex((b) => b.hasAttribute("aria-current")), slide = () => v.classList.contains("is-slide");
        const pick = (b) => { if (!b || b.disabled) return false; b.click(); say("Неге солай? Бір оқушы түсіндірсін. «Келесі» фильмді жалғастырады."); return true; };
        let hint = 0;
        const word = () => say({ ask: $("[data-ago]", bx) ? "«Келесі» фильмді жалғастырады." : "Алдымен сынып жауап берсін: 1-3 - сынып таңдаған нұсқа, «Келесі» - дұрыс жауабы.", play: "Бос орын фильмді тоқтатады." + mid, pause: "«Келесі» фильмді жалғастырады.", end: "Фильм бітті. Басты ойын бір оқушы бір сөйлеммен айтсын." }[st()] || note), eye = new MutationObserver(() => { hint = 0; word(); });
        word();   // басқа слайдтан қайтып келгенде де ескерту фильмнің күйіне сай
        eye.observe(v, { attributes: true, attributeFilter: ["data-st"] });
        const ctl = {
          // Пультпен: бастау, сұрақтың жауабын ашу, жалғастыру; келесі слайд - фильм біткенде не екі рет басқанда
          next() {
            if (st() === "ask") {
              const on = $("[data-ago]", bx);
              if (on) on.click(); else if (pick($(`[data-aj="${ask[3]}"]`, bx))) $(".wv-af b", bx).textContent = "Дұрыс жауабы осы.";
              return true;
            }
            if (slide()) { const i = scene(); if (i >= segs.length - 1) return false; f.go(i + 1); return true; }
            if (st() === "poster" || st() === "pause") { f.play(); return true; }
            if (st() === "end" || Date.now() - hint < 6e3) return false;
            hint = Date.now(); say("Фильм әлі жүріп жатыр. Келесі қадамға өту үшін тағы бір рет басыңыз.");
            return true;
          },
          // Артқа: сұрақтан - оның алдындағы сахнаға (сұрақ қайта қойылады), сахнадан - алдыңғы сахнаға, бірінші сахнадан - алдыңғы слайдқа
          prev() {
            const i = scene();
            if (st() === "ask") { f.go(i); if (!slide()) f.play(); return true; }
            if (st() === "poster" || st() === "end" || i < 1) return false;
            f.go(i - 1); return true;
          },
          add(j) { if (st() === "ask") pick($$("[data-aj]", bx)[j]); },
          space() { if (st() === "ask") ctl.next(); else if (f.playing) f.pause(); else f.play(); },
          pause() { f.pause(); },
          fit() { f.fit(); }, leave() { eye.disconnect(); f.pause(); v.tabIndex = 0; at.replaceWith(v); f.fit(); },
        };
        return ctl;
      } }];
    },
    comic(L) {
      const P = L.comic, n = P.length, out = [];
      // сурет өз пропорциясын сақтайды: мәтін сыймаса, қаріп емес, сурет кішірейеді (settle)
      const pic = (p, w) => { const x = copy(p.svg), v = (x.getAttribute("viewBox") || "0 0 16 9").split(/[\s,]+/).map(Number), b = $(".wt-pic", w); x.removeAttribute("style"); b.style.setProperty("--r", v[2] / v[3]); b.append(x); return { pic: b }; };
      P.forEach((p, i) => {
        if (i === n - 1) {
          const who = [...new Set(p.say.map((s) => s[0]).filter(Boolean))];
          out.push({ note: "Бір минут жұппен ойлансын, екі-үш болжамды тыңдаңыз. Содан кейін соңғы кадрды ашыңыз.", draw(h) {
            const w = el(`<div class="wt-cx is-ask"><div class="wt-pic"></div><div>${head("Не дер едің?")}<p>Соңғы кадрда ${esc(who.join(" пен ") || "кейіпкер")} сөйлейді. Ол не айтады деп ойлайсың? Көршіңе бір сөйлеммен айт.</p></div></div>`);
            if (who.length > 1) $("p", w).textContent = `Соңғы кадрда ${who.slice(0, -1).join(", ")} және ${who[who.length - 1]} сөйлейді. Олар не айтады деп ойлайсың? Көршіңе бір сөйлеммен айт.`;
            h.append(w); return pic(P[i - 1], w);
          } });
        }
        out.push({ note: i ? (i === n - 1 ? "Ережені бір оқушы өз сөзімен қайталасын." : "") : "Репликаларды рөлге бөліп оқытуға болады.", draw(h) {
          const w = el(`<div class="wt-cx${p.wide ? " is-wide" : ""}"><h2 class="mk-sr wt-h" tabindex="-1">Комикс, ${i + 1}-кадр</h2><div class="wt-pic"></div><div class="wt-say">${p.cap ? `<p class="wt-cap">${esc(p.cap)}</p>` : ""}<div>${p.say.map((s) => `<p>${s[0] ? `<b>${esc(s[0])}</b>` : ""}${esc(s[1])}</p>`).join("")}</div>${p.alt ? `<p class="wt-alt">${esc(p.alt)}</p>` : ""}</div></div>`);
          h.append(w); return pic(p, w);
        } });
      });
      return out;
    },
    fig(L) {
      return [{ cls: "is-fig", note: "Алдымен сынып өзі оқысын: не байқадың? Түсіндірмесі келесі басқанда шығады.", draw(h) {
        const w = el(`<div class="wt-fig">${head("Сызбаны бір сөйлеммен оқы")}<div class="wt-box"></div><p class="wt-rv" hidden>${esc(L.fig.cap)}</p></div>`), c = copy(L.fig.box), rv = $(".wt-rv", w);
        c.removeAttribute("style"); $$("[style*=font-size]", c).forEach((x) => { x.style.fontSize = ""; });
        $(".wt-box", w).append(c); h.append(w);
        return { fig: c, next() { if (!rv.hidden) return false; rv.hidden = false; return true; }, prev() { if (rv.hidden) return false; rv.hidden = true; return true; } };
      } }];
    },
    case(L) {
      const C = L.D.case;
      const sec = talk((S.plan.find((x) => x[0] === "case") || [0, 10])[1], L.steps);
      const run = { note: (sec ? `Топтар ${{ 30: "30 секунд", 60: "бір минут", 90: "бір жарым минут", 120: "екі минут", 150: "екі жарым минут", 180: "үш минут" }[sec]} ақылдасып, қол көтереді.` : "Бұл қадамға уақыт аз бөлінген: ақылдаспай, бірден қол көтерсін.") + " «Келесі» ең көп дауыс алғанын ашады, нұсқаның өзін басуға да болады.", draw(h) {
        const st = (S.case = S.case || { log: [], show: "q" });
        let hint = 0;
        const cur = () => { const l = st.log[st.log.length - 1]; if (!l) return 0; const o = C.steps[l.i].o[l.j]; return o.length > 3 ? o[3] : l.i + 1; };
        const ctl = { add() {}, next, prev };
        function pick(j) { st.log.push({ i: cur(), j }); st.show = "r"; paint(); }
        function paint() {
          h.innerHTML = ""; hint = 0; ctl.add = () => {};
          if (st.show === "q") {
            const i = cur(), s = C.steps[i], ix = order(s.o.map((o) => o[0]), "case" + i, L.D.aid, L.D.id);
            h.append(el(`<div class="wt-q">${head(s.q, "is-q")}</div>`));
            const a = hands("case" + i, ix.map((j) => s.o[j][0]), (k) => pick(ix[k])); a.u.classList.add("is-pick"); h.append(a.u); ctl.add = a.add;
            ctl.vote = () => { const k = top(a.v); return k < 0 ? -1 : ix[k]; };
          } else if (st.show === "r") {
            const l = st.log[st.log.length - 1], o = C.steps[l.i].o[l.j];
            h.append(el(`<div class="wt-r p${o[1]}">${head(["Салдары ауыр", "Жартылай дұрыс", "Жақсы шешім"][o[1]])}<p class="wt-ch">${esc(o[0])}</p><p class="wt-cq">${esc(o[2])}</p></div>`));
          } else {
            const e = ending(C, st.log);
            h.append(el(`<div class="wt-e"><div>${head(e.end[1], "is-xl")}<p>${esc(e.end[2])}</p></div><ol class="wt-log" aria-label="Сыныптың таңдаулары">${st.log.map((l) => { const o = C.steps[l.i].o[l.j]; return `<li class="p${o[1]}">${esc(o[0])}</li>`; }).join("")}</ol><p class="wt-sc">${e.got} / ${e.max} ұпай</p></div>`));
          }
          say(st.show === "q" ? run.note : st.show === "r" ? "Неге бұлай болды? Бір топ себебін айтсын, екіншісі толықтырсын." : "Қай қадамда басқаша шешер едіңдер? Артқа қайтып, басқа таңдауды да көруге болады.");
          settle(true);
        }
        function next() {
          if (st.show === "q") {
            const j = ctl.vote();
            if (j >= 0) { pick(j); return true; }
            if (hint++) return false;
            say("Алдымен қолды санаңыз не нұсқаның бірін басыңыз. Өткізіп жіберу үшін тағы бір рет басыңыз.");
            return true;
          }
          if (st.show === "r") { const n = cur(); st.show = n >= 0 && n < C.steps.length ? "q" : "end"; paint(); return true; }
          return false;
        }
        function prev() {
          if (st.show === "r") { st.log.pop(); st.show = "q"; paint(); return true; }
          if (st.show === "end" || st.log.length) { st.show = "r"; paint(); return true; }
          return false;
        }
        paint();
        return ctl;
      } };
      return [{ note: "Сыныпты 4-5 адамнан топқа бөліңіз. Рөлді бір оқушы оқысын.", draw(h) { h.append(el(`<div class="wt-role">${head(C.t, "is-xl")}<p>${esc(C.role)}</p></div>`)); } }, run];
    },
    model(L) {
      const M = L.model, n = M.parts.length;
      return M.parts.map(([f, why], i) => ({ note: "Алдымен сынып айтсын: неге дәл солай жазылған? Түсіндірмесі келесі басқанда шығады.", draw(h) {
        const w = el(`<div class="wt-md">${head(cap(M.t))}<p class="wt-st" role="img" aria-label="${i + 1}-үзінді, барлығы ${n}">${M.parts.map((_, j) => `<i${j <= i ? ' class="on"' : ""}></i>`).join("")}</p>${!i && M.lead ? `<p class="wt-ld">${esc(M.lead)}</p>` : ""}<div class="wt-f"></div><p class="wt-rv" hidden><b>Неге солай?</b> ${esc(why)}</p></div>`), c = f.cloneNode(true), rv = $(".wt-rv", w);
        c.className = "wt-fx" + (f.classList.contains("is-code") ? " is-code" : "");
        $(".wt-f", w).append(c); h.append(w);
        return { next() { if (!rv.hidden) return false; rv.hidden = false; return true; }, prev() { if (rv.hidden) return false; rv.hidden = true; return true; } };
      } }));
    },
    tool(L) {
      return [{ cls: "is-tool", note: "Дерегін сынып айтады, сіз енгізесіз. Нәтижесін сұраңыз: сан неге осылай шықты?", draw(h) {
        const a = L.tool.app, at = document.createComment("mk-app"), w = el(`<div class="wt-tool">${head(cap(L.tool.t))}<div class="mk"><div class="mk-tool" role="region" aria-label="Құрал" tabindex="-1"></div></div></div>`);
        a.before(at); $(".mk-tool", w).append(a); h.append(w);
        dispatchEvent(new Event("resize"));
        return { leave() { at.replaceWith(a); dispatchEvent(new Event("resize")); } };
      } }];
    },
    game(L) {
      return [{ cls: "is-game", note: "Сыныпты екі топқа бөліңіз. Әр сұрақта алдымен топ ақылдасады, жауабын бір адам айтады.", draw(h) {
        // Басқа слайдқа өтіп қайтса, ойын сол жерінен жалғасады. Нәтижесі сақталмайды: api.save бос, сынып ойнағаны оқушының үлгеріміне кірмейді
        let w = S.game;
        if (!w) {
          w = S.game = el('<div class="wt-game"><h2 class="mk-sr" tabindex="-1">Топтық ойын</h2><div></div></div>');
          const host = w.lastElementChild, go = () => { const b = $('[data-game="arqan"]', host); if (b) { eye.disconnect(); b.click(); } }, eye = new MutationObserver(go);
          eye.observe(host, { childList: true, subtree: true });
          h.append(w);
          W.AO17Games.mount(host, L.D, { esc, ROOT, still, best: () => undefined, save: () => false, raise() {} });
        } else h.append(w);
        // Сұрақтың мәтіні ұзын болса, ойын түгел сыйғанша кішірейеді (4:3 проекторда үлкейтіліп тұрады)
        const m = $(".wt-m", box), fit = () => {
          const g = $(".ug", w);
          if (!g || innerWidth <= 700 || !w.isConnected) return;
          g.style.zoom = "";
          for (let z = +getComputedStyle(g).zoom || 1; z > .8 && m.scrollHeight > m.clientHeight + 1;) g.style.zoom = z = Math.max(.8, z - .05);
        }, eye = new MutationObserver(() => requestAnimationFrame(fit));
        eye.observe(w, { childList: true, subtree: true });
        return { fit, leave() { eye.disconnect(); } };
      } }];
    },
    exit(L) {
      const Q = L.exit, ix = Q.map((q, i) => order(q[1], "deep" + i, L.D.aid, L.D.id)), done = (S.exit = S.exit || {});
      const out = Q.map((q, i) => ({ note: "Қол санап болған соң ғана «Келесіні» басыңыз: дұрыс жауабы мен себебі шығады.", draw(h) {
        h.append(el(`<div class="wt-q">${head(q[0], "is-q")}</div>`));
        const a = hands("exit" + i, ix[i].map((j) => q[1][j])), ok = ix[i].indexOf(q[2]), w = el(`<p class="wt-rv" hidden><b>${LET[ok]}.</b> ${esc(q[3][q[2]])}</p>`);
        h.append(a.u, w);
        const show = (on) => { done[i] = on; w.hidden = !on; a.u.classList.toggle("is-done", on); $$("li", a.u).forEach((li, j) => li.classList.toggle("is-ok", on && j === ok)); };
        if (done[i]) show(true);
        return { add(j) { if (!done[i]) a.add(j); }, next() { if (done[i]) return false; show(true); return true; }, prev() { if (!done[i]) return false; show(false); return true; } };
      } }));
      const T = () => tally(Q.map((q, i) => [S.votes["exit" + i] || [], ix[i].indexOf(q[2])]));
      out.push({ skip: () => !T().any, note: "Бұл сандар тек осы ашық бетте тұрады: бет жабылғанда өшеді.", draw(h) {
        const t = T();
        h.append(el(`<div class="wt-res">${head("Сынып қалай жауап берді")}<ol>${t.rows.map((r, i) => (r[1] ? `<li${r[2] < 60 ? ' class="is-low"' : ""}><span>${i + 1}. ${esc(Q[i][0])}</span><i><b style="--v:${r[2] / 100}"></b></i><em>${r[0]} / ${r[1]}</em></li>` : "")).join("")}</ol><p>${t.low.length ? `${t.low.map((i) => i + 1).join(", ").replace(/, (\d)$/, " және $1")}-сұрақ қиын болды: келесі сабақты ${t.low.length > 1 ? "солардан" : "содан"} бастаңыз.` : "Көпшілігі дұрыс жауап берді: келесі сабаққа өтуге болады."}</p></div>`));
      } });
      return out;
    },
    end(L) {
      const out = [];
      if (L.claim) out.push({ note: "Бас кезде кім қалай ойлағанын салыстырыңыз: пікірін өзгерткен оқушы себебін айтсын.", draw(h) {
        h.append(el(`<div class="wt-claim">${head("Ал енді келісесің бе?")}<blockquote>${esc(L.claim[0])}</blockquote></div>`));
        const a = hands("claim1", ["Келісемін", "Келіспеймін"]), b = S.votes.claim0 || [0, 0], w = el('<div class="wt-rv" hidden></div>');
        a.u.classList.add("is-2"); h.append(a.u, w);
        const show = (on) => {
          S.claim = on; w.hidden = !on; a.u.classList.toggle("is-done", on); $$("li", a.u)[1].classList.toggle("is-ok", on);
          const x = sum(b), y = sum(a.v);
          w.innerHTML = `<p><b>Бұл сөйлем бұрыс.</b> ${esc(L.claim[2])}</p>` + (x && y ? `<dl class="wt-ba"><div><dt>Сабаққа дейін</dt><dd><i style="--v:${b[1] / x}"></i>${b[1]} / ${x} дұрыс</dd></div><div><dt>Сабақтан кейін</dt><dd><i style="--v:${a.v[1] / y}"></i>${a.v[1]} / ${y} дұрыс</dd></div></dl>` : "");
        };
        if (S.claim) show(true);
        return { add(j) { if (!S.claim) a.add(j); }, next() { if (S.claim) return false; show(true); return true; }, prev() { if (!S.claim) return false; show(false); return true; } };
      } });
      out.push({ note: "Оқушылар телефон камерасымен сканерлейді: сабақ ашылады, тапсырма олардың құрылғысына жазылады.", draw(h) {
        const url = location.origin + location.pathname, w = el(`<div class="wt-sum"><div>${head(L.points.length ? "Есте қалсын" : "Бүгінгі сабақ бітті")}<ul>${L.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul></div><figure class="wt-qr"><div class="wt-qi" role="img" aria-label="Үй тапсырмасының QR-коды"></div><figcaption><b>Үй тапсырмасы</b>${L.film ? "Фильмді қайта көр де, тестті тапсыр." : "Сабақты қайта оқы да, тестті тапсыр."}<small>${esc(url.replace(/^https?:\/\//, ""))}</small></figcaption></figure></div>`);
        h.append(w);
        qr(url, L).then((svg) => { $(".wt-qi", w).innerHTML = svg; settle(); }, () => { $(".wt-qi", w).remove(); });
      } });
      return out;
    },
  };
  /** Үй тапсырмасы: сабақтың сілтемесі және KZT1 коды (assets/js/ao-auyl.js). Сканерлегенде сабақ ашылады, тапсырма оқушының өз құрылғысына жазылады. */
  async function qr(url, L) {
    await script("assets/vendor/qrcode/qrcode.js", () => W.qrcode);
    let hash = "";
    try {
      await script("assets/js/ao-auyl.js", () => W.AO17Auyl);
      const c = L.D.aid && W.AO17Auyl.encodeTask({ t: L.kk, k: [`${L.D.aid}:${L.D.id}`], f: L.film ? 1 : 0 });
      if (c) hash = "#task=" + c;
    } catch (e) { /* кодсыз сілтеме де сабақты ашады */ }
    const q = W.qrcode(0, "L"); q.addData(url + hash); q.make();
    return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  }
  /** Фильмнің кейіпкерлері мен көріністері алдын ала алынады (аттары ao-wings.js, file мен setBg-дегідей): әйтпесе желі үзілсе, бос фонда сөз ғана қалар еді. */
  function art() {
    const u = $$(".wv-list p[data-who]").map((p) => [p.getAttribute("data-who").toLowerCase(), p.getAttribute("data-mood")]), n = u.some((x) => x[0] === "n");
    const all = $$(".wv-list [data-bg]").map((s) => "bg-" + s.getAttribute("data-bg")).concat(u.map(([w, m]) => `${w === "m" && n ? "ml" : w}-${m}`));
    // calm - үндемей тұрған кейіпкер. Суреттерге сілтеме сақталады: әйтпесе браузер жадын тазалағанда олар да кетіп, желі үзілсе қайта алынбайды
    S.pics = ["n-calm", "m-calm", "ml-calm", "b-calm", ...all].filter((f, i, a) => a.indexOf(f) === i).map((f) => Object.assign(new Image(), { src: `${ROOT}assets/img/wings/${f}.svg` }));
  }
  const still = () => document.documentElement.classList.contains("reduce-motion") || matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ================================================================ қабық: жоғарыда жоспар мен уақыт, төменде ескерту мен бағыт
  function shell() {
    const art = $("#main"), cs = art ? art.getAttribute("style") || "" : "";
    const u = el(`<div class="wt" role="dialog" aria-modal="true" aria-label="Тақта режимі: ${esc(S.L.kk)}"><header class="wt-top"><nav aria-label="Сабақтың жоспары"><ol class="wt-rail"></ol></nav><p class="wt-ck" data-wtck role="timer" aria-live="off"></p>
      <button type="button" class="wt-i" data-wta="full" aria-label="Толық экран" title="Толық экран (F)">${ic(I.full)}</button><button type="button" class="wt-i" data-wta="close" aria-label="Тақта режимін жабу" title="Жабу (Esc)">${ic(I.x)}</button></header>
      <div class="wt-m" role="region" aria-label="Слайд" tabindex="-1"><section class="wt-s"></section></div><p class="mk-sr" aria-live="polite" data-wtsr></p>
      <footer class="wt-ft"><button type="button" class="wt-i" data-wta="note" aria-pressed="true" aria-label="Мұғалімге ескерту" title="Ескертуді жасыру не көрсету (N)">${ic(I.note)}</button><p class="wt-note" data-wtnote aria-live="polite"></p><p class="wt-c" data-wtc></p><button type="button" class="wt-b" data-wta="prev" aria-label="Артқа">${ic(I.left)}</button><button type="button" class="wt-b is-go" data-wta="next"><span>Келесі</span>${ic(I.right)}</button></footer></div>`);
    (cs.match(/--a2?\s*:[^;]+/g) || []).forEach((d) => { const [k, v] = d.split(":"); u.style.setProperty(k.trim(), v.trim()); });
    u.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.matches(".wt-dark")) return dark();
      const a = b.dataset.wta;
      if (a === "next") go(1); else if (a === "prev") go(-1); else if (a === "close") close(); else if (a === "full") full(); else if (a === "note") note();
      else if (a === "begin") begin(); else if (a === "min") { S.total = +b.dataset.wtm; S.on = picks(S.L.have, S.total, S.L.steps); prep(); $(`[data-wtm="${S.total}"]`, box).focus(); }
      else if (b.dataset.wts) jump(+b.dataset.wts);
    });
    u.addEventListener("change", (e) => { const k = e.target.dataset.wtk; if (!k) return; S.on = ORDER.filter((x) => (x === k ? e.target.checked : S.on.includes(x))); prep(); const f = $(`[data-wtk="${k}"]`, box); if (f) f.focus(); });
    u.addEventListener("mousedown", (e) => { if (e.detail > 1 && !e.target.closest("input, textarea, .mk-tool")) e.preventDefault(); });   // екі рет басқанда жаңа слайдтың мәтіні белгіленіп қалмасын
    return u;
  }
  function keys(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target === document ? document.body : e.target, typing = t.matches("textarea, select, input:not([type=button]):not([type=checkbox]):not([type=radio])"), count = t.matches(".wt-n input"), k = e.key;
    const take = () => { e.preventDefault(); e.stopPropagation(); };
    if ($(".wt-dark", box)) { take(); return dark(); }   // қара экраннан кез келген перне қайтарады, слайд орнында қалады
    if (k === "Tab") return trap(e);
    if (k === "F5" && !e.shiftKey) { take(); if (!S.started) begin(); else if (!document.fullscreenElement) full(); return; }   // пульттің «көрсетуді бастау» түймесі: бет жаңармайды
    if (S.started && (k === "." || e.code === "Period" || e.code === "KeyB") && (!typing || count)) { take(); return dark(); }
    if (k === "Escape" && $(".ug.is-full", box)) return;
    if (k === "Escape") { take(); if (document.fullscreenElement) document.exitFullscreen(); else close(); return; }
    if (k === "PageDown") { take(); return go(1); }
    if (k === "PageUp") { take(); return go(-1); }
    if (typing && !count) return;
    if (t.closest(".ug")) return;   // ойынның өз пернелері; слайдты PageUp, PageDown ауыстырады
    if (k === "ArrowRight") { take(); return go(1); }
    if (k === "ArrowLeft") { take(); return go(-1); }
    if (count && k === "Enter") { take(); t.blur(); $(".wt-h", box).focus({ preventScroll: true }); return; }
    if (count) return;
    if (k === " " || k === "Enter") { if (t.closest("button, a, summary, input, [role=button]")) return; take(); if (k === " " && live && live.space) live.space(); else go(1); return; }
    if (e.code === "KeyF") { take(); return full(); }
    if (e.code === "KeyN") { take(); return note(); }
    if (/^[1-5]$/.test(k) && live && live.add) { take(); live.add(+k - 1); }
  }
  function trap(e) {
    const f = $$("button, input, select, textarea, a[href], summary, [tabindex='0']", box).filter((x) => !x.disabled && x.getClientRects().length), a = f[0], z = f[f.length - 1];
    if (!f.length) return;
    if (e.shiftKey && (document.activeElement === a || !f.includes(document.activeElement))) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && (document.activeElement === z || !f.includes(document.activeElement))) { e.preventDefault(); a.focus(); }
  }
  function full() {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (box.requestFullscreen) box.requestFullscreen().catch(() => { /* рұқсат берілмесе, терезе ішінде қалады */ });
  }
  /** Қара экран (пульттің «.» не B түймесі): сынып экранға емес, мұғалімге қарайды. Фильм тоқтайды, уақыт жүре береді. */
  function dark() {
    const d = $(".wt-dark", box);
    if (d) { d.remove(); const t = $(".wt-s .wt-h", box); if (t) t.focus({ preventScroll: true }); return; }
    if (live && live.pause) live.pause();
    const b = el('<button type="button" class="wt-dark"><span>Экран қара. Қайтару үшін кез келген пернені не экранды басыңыз.</span></button>');
    box.append(b); b.focus({ preventScroll: true });
  }
  function note() { S.quiet = !S.quiet; box.classList.toggle("no-note", S.quiet); $("[data-wta=note]", box).setAttribute("aria-pressed", String(!S.quiet)); settle(); }
  const say = (t) => { $("[data-wtnote]", box).textContent = t; };
  const tell = (t) => { const p = $("[data-wtsr]", box); p.textContent = ""; setTimeout(() => { p.textContent = t; }, 60); };   // экранда ашылған жауапты экран оқу құралы да айтады

  // ---------------------------------------------------------------- дайындық: уақыт пен қадамдар
  function prep() {
    const L = S.L, plan = schedule(S.on, S.total, L.sec, L.steps), m = Object.fromEntries(plan);
    box.classList.add("is-prep");
    leave();
    const h = $(".wt-s", box);
    h.className = "wt-s is-prep"; h.innerHTML = "";
    h.append(el(`<div class="wt-pp"><div class="wt-pa"><p class="wt-ac">${esc(L.ac)}</p>${head(L.kk, "is-xl")}<p>Сабақтың барлық форматы тақтаға шығатын слайдтарға айналды. Уақытын таңдаңыз, керек емес қадамды алып тастаңыз.</p>
      <p class="wt-seg" role="group" aria-label="Сабақтың ұзақтығы">${[45, 20].map((x) => `<button type="button" data-wta="min" data-wtm="${x}" aria-pressed="${x === S.total}">${x} минут</button>`).join("")}</p>
      <p><button type="button" class="wt-b is-go" data-wta="begin"><span>Сабақты бастау</span>${ic(I.right)}</button></p>
      <p class="wt-keys"><kbd>←</kbd> <kbd>→</kbd> не пульт - слайд, <kbd>1</kbd>-<kbd>4</kbd> - қол қосу, <kbd>F</kbd> - толық экран, <kbd>B</kbd> - қара экран, <kbd>N</kbd> - ескерту, <kbd>Esc</kbd> - жабу</p></div>
      <div class="wt-pb"><h3 id="wt-pl">Жоспар</h3><ul aria-labelledby="wt-pl">${L.have.map((k) => `<li class="${m[k] ? "" : "is-off"}"><label><input type="checkbox" data-wtk="${k}"${m[k] ? " checked" : ""}${FIXED.includes(k) ? " disabled" : ""}><span>${STEPS[k][0]}${what(k)}</span></label><b>${m[k] ? m[k] + " мин" : ""}</b></li>`).join("")}</ul></div></div>`));
    settle(true);
  }
  function what(k) {
    const L = S.L, D = L.D;
    const t = { start: L.claim ? "мақсат және бір сөйлемге дауыс" : "мақсат", film: D.film ? `«${D.film.t}», ${mmss(L.sec)}` : mmss(L.sec), comic: `${L.comic.length} кадр және болжам`, fig: "басты сызбаны бірге оқу", case: D.case ? `«${D.case.t}», ${L.steps} шешім` : "",
      model: L.model ? `${L.model.t}, ${L.model.parts.length} үзінді` : "", tool: L.tool ? L.tool.t : "", game: "екі топ, арқан тарту", exit: `${L.exit.length} сұрақ, қол санау`, end: "үй тапсырмасының QR-коды" }[k];
    return t ? `<small>${esc(t)}</small>` : "";
  }

  // ---------------------------------------------------------------- жүріс
  function build() {
    S.plan = schedule(S.on, S.total, S.L.sec, S.L.steps);
    frames = [];
    S.plan.forEach(([k], s) => { const fs = F[k](S.L); fs.forEach((f, i) => frames.push({ ...f, k, s, i, n: fs.length })); });
    $(".wt-rail", box).innerHTML = S.plan.map(([k, m], s) => `<li style="flex-grow:${m}"><button type="button" data-wts="${s}" aria-label="${STEPS[k][0]}, ${m} минут"><i><u></u></i><span>${STEPS[k][0]} <small>${m}</small></span></button></li>`).join("");
  }
  function begin() {
    // «Сабақты бастау» - жаңа сынып: алдыңғысының қолы, таңдауы мен ойыны қалмайды
    Object.assign(S, { started: true, at: 0, st: [], votes: {}, case: null, exit: null, claim: false, game: null, last: performance.now() });
    build();
    box.classList.remove("is-prep");
    if (!document.fullscreenElement && innerWidth > 900) full();
    show(0);
  }
  function leave() { if (live && live.leave) live.leave(); live = null; }
  function show(i, end) {
    leave();
    S.at = i;
    const f = frames[i], h = $(".wt-s", box);
    h.className = "wt-s " + (f.cls || ""); h.innerHTML = "";
    say(f.note || "");
    live = f.draw(h) || {};
    if (end && live.next) while (!["case", "film"].includes(f.k) && live.next()) { /* артқа қайтқанда ашылған күйінде тұрады */ }
    $("[data-wtc]", box).textContent = f.n > 1 ? `${f.i + 1} / ${f.n}` : "";
    $$(".wt-rail li", box).forEach((li, s) => { li.className = s < f.s ? "is-past" : s === f.s ? "is-on" : ""; const b = $("button", li); if (s === f.s) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current"); });
    $("[data-wta=prev]", box).setAttribute("aria-label", i ? "Артқа" : "Жоспарға қайту");
    $("[data-wta=next] span", box).textContent = i === frames.length - 1 ? "Аяқтау" : f.k === "game" ? "Келесі қадам" : "Келесі";
    time();
    settle(true);
  }
  function go(d) {
    if (!S.started) { if (d > 0) begin(); return; }
    if (d > 0 && live.next && live.next()) { settle(); const m = $(".wt-m", box), r = $(".wt-rv:not([hidden])", m); if (r) tell(r.textContent); if (r && m.scrollHeight > m.clientHeight + 1) r.scrollIntoView({ block: "end" }); return; }   // телефонда жауаптың түсіндірмесі көрінсін
    if (d < 0 && live.prev && live.prev()) return settle();
    let i = S.at + d;
    while (frames[i] && frames[i].skip && frames[i].skip()) i += d;
    if (i >= frames.length) { close(); S = null; forget(); return; }   // сабақ аяқталды: келесі ашқанда жаңа сынып, жаңа жоспар
    if (i >= 0) show(i, d < 0); else { S.started = false; forget(); prep(); }   // бірінші слайдтан артқа - жоспарды өзгертуге
  }
  function jump(s) { const i = frames.findIndex((f) => f.s === s); if (i >= 0) show(i); }

  // Уақыт: қадамға қанша қалғаны. Дыбыс та, жыпылық та жоқ: асып кетсе, тек түсі өзгереді
  function time() {
    if (!S || !S.started || !box) return;
    const now = performance.now(), s = frames[S.at].s;
    S.st[s] = (S.st[s] || 0) + (now - S.last) / 1000; S.last = now;
    const left = S.plan[s][1] * 60 - S.st[s], c = $("[data-wtck]", box);
    c.classList.toggle("is-over", left < 0);
    c.innerHTML = `<b>${left < 0 ? "+" : ""}${mmss(Math.abs(left))}</b><small>${left < 0 ? "артық" : "қалды"}</small>`;
    $$(".wt-rail u", box).forEach((u, i) => { u.style.transform = `scaleX(${i < s ? 1 : i > s ? 0 : Math.min(1, S.st[s] / (S.plan[s][1] * 60))})`; });
    keep();
  }

  // Мәтіннің көлемі: ең кішісі - соңғы партадан оқылатын өлшем (1366×768-де 28 px); орын болса, өседі
  /** Құрал мен ойынның үлкейткіші: 1280×720-да 1,6, экранмен бірге өседі, сондықтан кез келген проекторда экранның бірдей үлесін алады. */
  const scale = () => box.style.setProperty("--z", Math.max(1, Math.min(innerHeight / 450, innerWidth / 706)).toFixed(3));
  function settle(focus) {
    if (!box) return;
    scale();
    const m = $(".wt-m", box), h = $(".wt-s", box), hi = h.matches(".is-film, .is-tool, .is-game, .is-prep") ? 1 : h.matches(".is-fig") ? 1.1 : 1.4;
    let k = hi;
    const fits = () => { h.style.setProperty("--k", k.toFixed(2)); if (live && live.fig) figure(live.fig); return m.scrollHeight <= m.clientHeight + 1 && m.scrollWidth <= m.clientWidth + 1; };
    const pc = live && live.pic;
    if (pc) pc.style.removeProperty("--ph");
    h.classList.remove("is-tight");
    if (focus) glueAll(h);
    while (!fits() && k > (pc ? 1.05 : 1)) k = Math.max(1, k - .05);
    if (!pc && innerWidth > 700 && !fits()) { h.classList.add("is-tight"); if (!h.matches(".is-tool, .is-game")) { while (!fits() && k > .8) k -= .04; while (k < 1.3 && fits()) k += .04; if (!fits()) { k -= .04; fits(); } } }   // ұзын мәтін: алдымен тақырып пен аралық тарылады, қиылып қалғанша қаріп сәл кішірейеді
    for (let ph = innerHeight * .52; pc && ph > innerHeight * .2 && !fits(); ph -= 14) pc.style.setProperty("--ph", ph + "px");
    m.tabIndex = m.scrollHeight > m.clientHeight + 1 ? 0 : -1;
    if (live && live.fit) live.fit();
    if (focus) { m.scrollTop = 0; const t = $(".wt-h", h); if (t) t.focus({ preventScroll: true }); }
  }
  function glueAll(h) {
    const w = document.createTreeWalker(h, NodeFilter.SHOW_TEXT, (n) => (n.parentElement.closest(".wt-box, .wt-pic, .mk, .ug, .wt-qr, pre, code, .is-code") ? 2 : 1));
    while (w.nextNode()) { const n = w.currentNode, s = glue(n.data); if (s !== n.data) n.data = s; }
  }
  function figure(b) {
    const host = b.parentNode, wf = b.firstElementChild, net = b.querySelector(".wf-netb"), orb = b.querySelector(".wf-orb"), rg = document.createRange();
    const texts = [...b.querySelectorAll("li, b, span, p, th, td, small, em")].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())).map((e) => { let q = e; while (q !== b && getComputedStyle(q).display === "inline") q = q.parentElement; return [e, q]; });
    // Сыймай тұр: биіктігі асты, не бір жазу өз ұяшығынан не слайдтың шетінен шықты (байланыс сызықтары есепке кірмейді)
    const over = () => { const h = host.getBoundingClientRect(); return b.scrollHeight > host.clientHeight + 1 || (net && net.clientHeight < fs * 12) || (orb && orb.clientWidth < fs * 16.5) || texts.some(([e, q]) => { rg.selectNodeContents(e); const r = rg.getBoundingClientRect(), c = q.getBoundingClientRect(); return r.right > Math.min(c.right, h.right) + 1 || r.left < Math.max(c.left, h.left) - 1; }); };
    if (innerWidth <= 700) { b.classList.remove("is-fit"); b.style.fontSize = "16px"; return; }   // телефонда сызба беттегі қалпында, слайд жылжиды
    let fs = Math.min(46, innerHeight / 16);
    b.classList.add("is-fit");
    if (wf) wf.style.fontSize = "1em";
    // График пен шам: сызбаның өзі бос орынға сыйып кішірейеді, жазуы емес (әйтпесе түсіндірмесі шыққанда шеті қиылатын)
    const big = b.querySelector("svg.wf-chart, svg.wf-cnd"), plot = () => {
      if (net) net.style.maxWidth = host.clientHeight * 2 + "px";
      if (!big) return;
      const v = big.viewBox.baseVal, ax = b.querySelector(".wf-ax"), wide = wf.clientWidth * (b.querySelector(".wf-leg") ? .64 : 1);
      const w = Math.min(wide, Math.max(host.clientHeight * .4, host.clientHeight - (ax ? ax.offsetHeight : 0) - 4) * v.width / v.height);
      big.style.maxHeight = "none"; big.style.width = w + "px"; big.style.height = w * v.height / v.width + "px";
    };
    const set = () => { b.style.fontSize = fs + "px"; plot(); };
    set();
    while (fs > 18 && over()) { fs -= 1; set(); }
  }

  // ================================================================ ашу, жабу
  function open(D, o) {
    if (box) return Promise.resolve(box);
    o = o || {};
    if (!D) { const raw = $("#wg-data"); try { D = raw ? JSON.parse(raw.textContent) : null; } catch (e) { D = null; } }
    opener = document.activeElement;
    const game = D && D.facts ? script("assets/js/ao-wings-games.js", () => W.AO17Games).catch(() => {}) : Promise.resolve();
    // Ойынның стилі де, QR-код пен фильмнің дауысы да алдын ала: сабақ ортасында интернет үзілсе, бәрі орнында
    return Promise.all([style("ao-wings-class.css"), D && D.facts ? style("ao-wings-games.css") : 0, game]).then(() => {
      if (box) return box;
      const L = read(D);
      const old = S ? null : sane(recall(), L.have, L.D.case);
      if (old) S = { ...old, L, started: true }; else if (!S) { const total = +o.minutes === 20 ? 20 : 45; S = { L, total, on: picks(L.have, total, L.steps), votes: {} }; } else S.L = L;
      box = shell();
      document.body.append(box);
      inertd = [...document.body.children].filter((x) => x !== box && !x.inert && x.tagName !== "SCRIPT");
      inertd.forEach((x) => { x.inert = true; });
      document.documentElement.classList.add("wt-on");
      box.classList.toggle("no-note", !!S.quiet);
      const on = () => { build(); S.last = performance.now(); show(Math.min(S.at, frames.length - 1)); };
      if (old) { try { on(); } catch (e) { forget(); S = { L, total: old.total, on: S.on, votes: {} }; prep(); } } else if (S.started) on(); else prep();   // сақталған күй жаңарған сабаққа сәйкес келмесе - жоспардан басталады
      if (L.film) { L.film.dispatchEvent(new Event("pointerenter")); art(); }
      qr(location.origin + location.pathname, L).catch(() => {});
      tick = setInterval(time, 1000);
      const q = new URLSearchParams(location.search);   // мекенжайы бар күй: телефондағы «артқа» беттен шығармай, режимді жабады, бет жаңарса, қайта ашылады
      if (!q.has("taqta")) { q.set("taqta", S.total === 20 ? "20" : "1"); try { history[(history.state || {}).wt ? "replaceState" : "pushState"]({ wt: 1 }, "", location.pathname + "?" + q + location.hash); } catch (e) { /* file:// */ } }
      // Перне құжатта тыңдалады: бос жерді басқанда фокус body-ге түсіп, пульт үнсіз қалатын
      document.addEventListener("keydown", keys, true);
      addEventListener("resize", onSize, true);   // құралдың өз тыңдаушысынан бұрын: ол жаңа үлкейткішпен өлшенеді
      addEventListener("pagehide", time);
      document.addEventListener("fullscreenchange", onSize);
      return box;
    });
  }
  let rz = 0;
  const onSize = () => { if (box) scale(); clearTimeout(rz); rz = setTimeout(() => settle(), 90); };
  function close() {
    if (!box) return;
    time(); leave();
    clearInterval(tick);
    document.removeEventListener("keydown", keys, true); removeEventListener("resize", onSize, true); removeEventListener("pagehide", time); document.removeEventListener("fullscreenchange", onSize);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    inertd.forEach((x) => { x.inert = false; });
    document.documentElement.classList.remove("wt-on");
    box.remove(); box = null;
    const q = new URLSearchParams(location.search);
    if (q.has("taqta")) { q.delete("taqta"); try { history.replaceState(history.state, "", location.pathname + (q.size ? "?" + q : "") + location.hash); } catch (e) { /* file:// */ } }
    if (opener && opener.isConnected && opener !== document.body) opener.focus();
  }
  Object.assign(API, { open, close, read });
  Object.defineProperties(API, { on: { get: () => !!box }, state: { get: () => S } });   // Object.assign геттердің сол сәттегі мәнін ғана көшірер еді

  addEventListener("popstate", () => { const m = new URLSearchParams(location.search).get("taqta"); if (box && !m) close(); else if (!box && m) open(null, { minutes: m }); });

  // ?taqta=1: файл жүктелген бойда ашылады. Фильм ойнатқышын ao-wings.js DOMContentLoaded-те құрады, сондықтан соны күтеміз
  const min = new URLSearchParams(location.search).get("taqta");
  if (min) { const go1 = () => setTimeout(() => open(null, { minutes: min }), 0); if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go1); else go1(); }
})();
