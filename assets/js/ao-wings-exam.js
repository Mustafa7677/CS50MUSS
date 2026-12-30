/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 академия емтиханы мен карточкаларды қайталау (tools/academy/wingexam.py): academy/<академия>/exam.html, review.html.
   Дерек: academy/<академия>/bank.js -> window.AO17Bank[<академия>] (tools/academy/wingkit.py bank()).
   Сақтау: localStorage[data-mk-key].fmt.x = {best, last, n, at, by: {сабақ: [дұрысы, барлығы]}, q: соңғы сұрақтардың кілті, c: үздік (≥80%) нәтиже},
   карточка - .fmt.srs, кестесі ao-wings.js-тегімен бірдей; қате кеткен сұрақ - .fmt.m = {сұрақтың кілті: {box, due, n}} (career.js missed()-пен бірдей):
   карточкадан кейін нақты сұрақ болып қайта келеді, мерзімінде екі рет дұрыс жауап берілгенше. Технология академиясының карточкасы (lessons[].cards,
   techexam.py) - ұғым емес, сабақ сұрағы: кілті зертхана бетіндегі карточкамен бірдей (<сабақ>-<кілт>), сондықтан кестесі екі бетте ортақ. Аяқталмаған емтихан - sessionStorage. Сертификаттағы ат - localStorage["ao17:cert:name"].
   Ештеңе құрылғыдан шықпайды, бет жүктелгенде ештеңе жазылмайды, lessons[...].quiz өзгермейді. */
(function (G) {
  "use strict";

  // ================================================================ 1. таза функциялар (tests/academy/wings-exam.test.js)
  const SIZE = { q: 10, f: 30 }, PASS = 80, DAYS = [0, 1, 3, 7, 14, 30], SESSION = 20, ASK = 10;   // бір сеанстағы карточка мен қате кеткен сұрақ
  const KIND = { q: "Қолдану", f: "Рас-жалған", t: "Ұғым", n: "Есеп", b: "Негізі" };
  const MIX = { q: 0.34, f: 0.24, t: 0.2, n: 0.12, b: 0.1 };   // мақсатты үлес: қорда бар түрлердің арасында бөлінеді
  const hash = (t) => { let x = 2166136261; for (const c of t) x = Math.imul(x ^ c.charCodeAt(0), 16777619); x ^= x >>> 15; x = Math.imul(x, 2246822507); return (x ^ x >>> 13) >>> 0; };
  const nb = (s) => String(s == null ? "" : s).replace(/(\d) (?=\d{3}(?!\d))/g, "$1\u00a0").replace(/(\d) (?=[₸%°]|(?:мин|сағ|млн|млрд|мың|км|кг|га|см|мм|мс|Гц|кГц|В|А|Вт|кВт)(?![\u0400-\u04ffA-Za-z]))/g, "$1\u00a0");
  const numOf = (t) => { const x = String(t == null ? "" : t).replace(/[\s\u00a0₸%]/g, "").replace(/[−–]/g, "-").replace(",", "."); return x && /^-?\d*\.?\d+$/.test(x) ? +x : NaN; };
  const dec = (v) => { const [a, b] = String(+(+v).toPrecision(12)).split("."); return a.replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0") + (b ? "," + b : ""); };
  const shuffle = (a, rnd) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const NUMERIC = (o) => o.every((x) => /^[\d\s\u00a0.,:%₸+−-]+$/.test(x));

  // Қор: әр сұрақтың кілті мәтініне байланады, сондықтан мазмұн жаңарса да ескі кілт басқа сұраққа түспейді
  function pool(bank) {
    const out = [], terms = {}, cards = {};
    const add = (L, t, s, x) => out.push(Object.assign({ k: `${L.sid || L.id}.${t}${hash(s).toString(36)}`, L: L.id, st: L.st, t }, x));
    bank.lessons.forEach((L) => {
      L.quiz.forEach((q) => add(L, "q", q[0], { q: q[0], o: q[1], r: q[2], w: q[3] }));
      L.base.forEach((q) => add(L, "b", q[0], { q: q[0], o: q[1], r: q[2], w: q[3] }));
      L.facts.forEach((f) => add(L, "f", f[0], { q: f[0], r: f[1], w: f[2] }));
      L.num.forEach((n) => add(L, "n", n[0], { q: n[0], v: +n[1], tol: Math.max(+n[2] || 0, 1e-9), unit: n[3], w: n[4] }));
      L.terms.forEach((t) => { const id = `${L.id}-${t[4]}`; terms[id] = { id, L: L.id, st: L.st, kk: t[0], en: t[1], d: t[2], ex: t[3], key: t[4] }; add(L, "t", id, { term: id }); });
      // сұрақ-карточка: [кілт, қордағы сұрақтың нөмірі] не [кілт, сұрақ, жауабы, түсіндірмесі] - жауабы 3D модельдің экранында (own): жаңа болып ұсынылмайды
      (L.cards || []).forEach((c) => { const id = `${L.sid}-${c[0]}`, q = typeof c[1] === "number" ? L.base[c[1]] : null; cards[id] = { id, L: L.id, st: L.st, own: !q, d: q ? q[0] : c[1], kk: q ? q[1][q[2]] : c[2], en: "", ex: (q ? q[3] : c[3]) || "", key: c[0] }; });
    });
    return { items: out, by: Object.fromEntries(out.map((x) => [x.k, x])), terms, deck: Object.keys(cards).length ? cards : terms, bank, lesson: Object.fromEntries(bank.lessons.map((L) => [L.id, L])), stage: Object.fromEntries(bank.stages) };
  }

  // Ұғым сұрағының нұсқалары: дұрыс анықтама және үш жат анықтама (алдымен сол сабақтан, сосын сол модульден, сосын қалғанынан)
  function termOpts(P, id, rnd) {
    const me = P.terms[id], all = Object.values(P.terms).filter((t) => t.key !== me.key && t.d !== me.d);
    const near = (t) => (t.L === me.L ? 0 : t.st === me.st ? 1 : 2), seen = new Set();
    return shuffle([me, ...shuffle(all, rnd).sort((a, b) => near(a) - near(b)).filter((t) => !seen.has(t.key) && seen.add(t.key)).slice(0, 3)], rnd).map((t) => t.id);
  }
  const optsOf = (P, it, rnd) => (it.t === "t" ? termOpts(P, it.term, rnd) : it.t === "f" ? [1, 0] : it.t === "n" ? [] : NUMERIC(it.o) ? it.o.map((_, i) => i) : shuffle(it.o.map((_, i) => i), rnd));

  // Іріктеу: алдымен соңғы жолы түспеген сұрақтар; модуль мен сабақ тең жүктеледі; түрі MIX үлесіне қарай таңдалады
  function compose(P, o) {
    const rnd = o.rnd || Math.random, avoid = new Set(o.avoid || []), mods = o.mods && o.mods.length ? new Set(o.mods) : null;
    const all = shuffle(P.items.filter((x) => !mods || mods.has(x.st)), rnd), n = Math.min(o.n, all.length);
    const size = {}, nL = {}, nS = {}, nT = {}, inS = {}, out = [];
    all.forEach((x) => { size[x.t] = 1; (inS[x.st] = inS[x.st] || new Set()).add(x.L); });
    const share = Object.keys(size).reduce((s, t) => s + MIX[t], 0);
    const take = (list) => {
      while (out.length < n && list.length) {
        const load = (x) => (nS[x.st] || 0) / inS[x.st].size, minS = Math.min(...list.map(load));
        let c = list.filter((x) => load(x) <= minS + 1e-9);
        const minL = Math.min(...c.map((x) => nL[x.L] || 0));
        c = c.filter((x) => (nL[x.L] || 0) === minL);
        const lack = (x) => MIX[x.t] / share * (out.length + 1) - (nT[x.t] || 0), top = Math.max(...c.map(lack)), x = c.find((y) => lack(y) >= top - 1e-9);
        list.splice(list.indexOf(x), 1);
        nL[x.L] = (nL[x.L] || 0) + 1; nS[x.st] = (nS[x.st] || 0) + 1; nT[x.t] = (nT[x.t] || 0) + 1;
        out.push(x);
      }
    };
    take(all.filter((x) => !avoid.has(x.k)));
    take(all.filter((x) => avoid.has(x.k)));
    return shuffle(out, rnd).map((x) => ({ k: x.k, o: optsOf(P, x, rnd) }));
  }

  const answered = (it, a) => (it.t === "n" ? !Number.isNaN(numOf(a)) : a !== undefined && a !== null);
  const isRight = (it, a) => answered(it, a) && (it.t === "n" ? Math.abs(numOf(a) - it.v) <= it.tol + 1e-9 * Math.max(1, Math.abs(it.v)) : it.t === "t" ? a === it.term : a === it.r);
  function score(P, items, ans) {
    const by = {}, st = {}, wrong = [];
    let right = 0;
    items.forEach((x, i) => {
      const it = P.by[x.k], ok = isRight(it, ans[i]) ? 1 : 0;
      const l = (by[it.L] = by[it.L] || [0, 0]), s = (st[it.st] = st[it.st] || [0, 0]);
      l[0] += ok; l[1]++; s[0] += ok; s[1]++; right += ok;
      if (!ok) wrong.push(i);
    });
    return { right, n: items.length, p: items.length ? Math.round(right / items.length * 100) : 0, by, st, wrong };
  }
  const weak = (by, max) => Object.keys(by).filter((k) => by[k][0] / by[k][1] < PASS / 100).sort((a, b) => by[a][0] / by[a][1] - by[b][0] / by[b][1] || by[b][1] - by[a][1] || (a < b ? -1 : 1)).slice(0, max || 3);
  // көзсіз белгілегенде күтілетін пайыз: есепте 0, рас-жалғанда 1/2, таңдауда 1/нұсқа саны
  const blind = (items) => (items.length ? Math.round(items.reduce((s, x) => s + (x.o.length ? 1 / x.o.length : 0), 0) / items.length * 100) : 0);

  const day = (d, now) => { const x = new Date((now || Date.now()) + (d || 0) * 864e5); return new Date(x.getTime() - x.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  function grade(c, g) {   // ao-wings.js-тегі карточканың кестесі: g 0 - білмедім, 1 - қиналдым, 2 - білдім; кезегі келмеген карточка алға жылжымайды
    c = c && typeof c === "object" ? c : { box: 0, n: 0 };
    const n = (c.n || 0) + 1;
    if (g && c.box && c.due > day() && c.due <= day(DAYS[5])) return { box: c.box, due: c.due, n };
    const b = g === 0 ? 1 : g === 1 ? Math.max(1, Math.min(5, c.box || 1)) : Math.min(5, (c.box || 0) + 1);
    return { box: b, due: day(DAYS[b]), n };
  }
  /** Қате кеткен сұрақ (assets/js/career.js missed()-пен бірдей): қате - ертең, мерзімінде дұрыс - 3 күннен кейін, екінші дұрыс - жабылды.
      Жабылғаны box 3 болып қалады: екі құрылғының дерегі біріккенде қате қайта тірілмейді. */
  function missed(m, k, good) {
    const c = obj(m[k]), box = +c.box || 0, n = (+c.n || 0) + 1;
    if (!good) m[k] = { box: 1, due: day(1), n };
    else if (box && box < 3 && !(c.due > day(0))) m[k] = { box: box + 1, due: day(box > 1 ? 0 : 3), n };
    else return false;
    return true;
  }
  /** Қайта келетін сұрақтар: due - бүгінгісі (ескісі бірінші), left - кезегін күтіп тұрғаны, next - солардың ең жақын күні. Қорда жоқ кілт саналмайды. */
  function mistakes(P, m, today) {
    m = obj(m);
    const open = Object.keys(m).filter((k) => P.by[k] && num(obj(m[k]).box) && num(m[k].box) < 3), at = (k) => dueOf(m[k]);
    const due = open.filter((k) => at(k) <= today).sort((a, b) => (at(a) < at(b) ? -1 : at(a) > at(b) ? 1 : 0)), later = open.filter((k) => at(k) > today);
    return { due, left: later.length, next: later.map(at).sort()[0] || "" };
  }
  // localStorage-та бүлінген не бөтен дерек тұруы мүмкін: пішіні дұрысы ғана оқылады
  const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {}), num = (v) => (Number.isFinite(+v) && +v > 0 ? +v : 0), ISO = /^\d{4}-\d\d-\d\d$/;
  const boxOf = (c) => Math.max(1, Math.min(5, Math.round(num(c.box)) || 1)), dueOf = (c) => (ISO.test(c.due) && !Number.isNaN(Date.parse(c.due)) ? c.due : "");   // күні жоқ не бүлінген карточка - бүгінгі
  function record(P, x) {
    x = obj(x);
    if (!num(x.n)) return null;
    const by = {}, cap = (v) => Math.min(100, Math.round(num(v))), c = obj(x.c), has = (v) => Array.isArray(v) && num(v[1]) > 0;
    Object.keys(obj(x.by)).forEach((l) => { if (P.lesson[l] && has(x.by[l])) by[l] = [Math.min(num(x.by[l][0]), num(x.by[l][1])), num(x.by[l][1])]; });
    return { best: cap(x.best), last: cap(x.last), n: num(x.n), by, q: Array.isArray(x.q) ? x.q : [],
      c: cap(c.p) >= PASS && num(c.r) && num(c.n) && num(c.l) && ISO.test(c.d) ? { p: cap(c.p), r: num(c.r), n: num(c.n), l: num(c.l), d: c.d, m: Array.isArray(c.m) ? c.m : [] } : null };
  }
  const gap = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  function overview(P, srs, today) {
    srs = obj(srs);
    const ids = Object.keys(P.deck).filter((id) => srs[id] && typeof srs[id] === "object"), at = Object.fromEntries(ids.map((id) => [id, dueOf(srs[id])])), box = [0, 0, 0, 0, 0], week = [0, 0, 0, 0, 0, 0, 0];
    let later = 0;
    ids.forEach((id) => { const g = at[id] ? Math.max(0, gap(today, at[id])) : 0; box[boxOf(srs[id]) - 1]++; if (g < 7) week[g]++; else later++; });
    const due = ids.filter((id) => at[id] <= today).sort((a, b) => (at[a] < at[b] ? -1 : at[a] > at[b] ? 1 : boxOf(srs[a]) - boxOf(srs[b])));
    const next = ids.map((id) => at[id]).filter((d) => d > today).sort()[0] || "";
    return { ids, box, week, later, due, next, nextN: next ? ids.filter((id) => at[id] === next).length : 0 };
  }
  // теріп жазған ұғымды салыстыру: 2 - дәл, 1 - бір-екі әріп қана айырма, 0 - басқа сөз
  const plain = (s) => String(s).toLowerCase().replace(/ё/g, "е").replace(/[«»"'’().,!?:;\u00a0-]+/g, " ").replace(/\s+/g, " ").trim();
  function dist(a, b) { let p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[b.length]; }
  function match(t, typed) {
    const x = plain(typed);
    if (!x) return 0;
    return Math.max(...[t.kk, t.en].map((w) => { const y = plain(w); return x === y ? 2 : y.length > 4 && dist(x, y) <= (y.length > 10 ? 2 : 1) ? 1 : 0; }));
  }

  const API = { SIZE, PASS, DAYS, SESSION, KIND, hash, nb, numOf, dec, pool, compose, answered, isRight, score, weak, blind, day, grade, missed, mistakes, record, overview, match };
  G.AO17Exam = API;
  if (typeof document === "undefined") return;

  // ================================================================ 2. ортақ бөлік
  const art = document.querySelector("[data-wx]"), app = document.querySelector("[data-wx-app]"), bank = art && (G.AO17Bank || {})[art.dataset.academy];
  if (!app) return;
  if (!bank) {   // дерек келмеді (желі үзілді): беттің сабақ сілтемелері қалады, себебі айтылады
    const w = app.querySelector(".wx-nojs");
    if (w) { w.classList.add("is-on"); w.querySelector("h2").textContent = "Сұрақтар жүктелмеді"; w.querySelector("p").textContent = "Интернетті тексеріп, бетті жаңарт. Әзірге сабақтардан қайталай бер:"; }
    return;
  }
  const AID = art.dataset.academy, KEY = art.dataset.mkKey, TOTAL = +art.dataset.total, P = pool(bank), RUN = `ao17:exam:${AID}`, NAMEKEY = "ao17:cert:name";
  const AGAIN = Object.keys(P.deck).length > 0;   // карточкасы жоқ академияда қайталау беті де жоқ: қатесі жазылмайды
  const $ = (s, r) => (r || app).querySelector(s), $$ = (s, r) => [...(r || app).querySelectorAll(s)];
  const esc = (s) => nb(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const still = () => document.documentElement.classList.contains("reduce-motion") || (G.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const read = (S, k) => { try { const v = JSON.parse(S.getItem(k) || "null"); return v && typeof v === "object" ? v : null; } catch (e) { return null; } };
  const write = (S, k, v) => { try { S.setItem(k, JSON.stringify(v)); } catch (e) { const K = G.CS50KZ; if (K && K.unsaved) K.unsaved(); } };   // бет жұмыс істей береді, тек сақталмайды
  const NOSTORE = { getItem: () => null, setItem() { throw new Error("сақтау бұғатталған"); }, removeItem() {} };
  const local = () => { try { return G.localStorage; } catch (e) { return NOSTORE; } }, sess = () => { try { return G.sessionStorage; } catch (e) { return NOSTORE; } };
  const state = () => { const v = read(local(), KEY); return v && !Array.isArray(v) ? v : {}; };
  const fmt = () => obj(state().fmt);
  function put(fn) { const s = state(); s.fmt = obj(s.fmt); fn(s.fmt); write(local(), KEY, s); }
  const bump = () => { try { if (G.CS50KZ && G.CS50KZ.bump) G.CS50KZ.bump("trainer", 1); } catch (e) { /* қосымша санақ */ } };
  const I = {
    flag: '<path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528"/>',
    left: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>', right: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>', clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    ok: '<circle cx="12" cy="12" r="10"/><path d="m16 9-5.5 5.5L8 12"/>', no: '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>',
    f: '<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
    k: '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>',
    t: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z"/>',
  };
  const ic = (k) => `<svg class="wx-i" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${I[k]}</svg>`;
  const pct = (a) => Math.round(a[0] / a[1] * 100);
  const MONTH = ["қаңтар", "ақпан", "наурыз", "сәуір", "мамыр", "маусым", "шілде", "тамыз", "қыркүйек", "қазан", "қараша", "желтоқсан"], WD = ["жс", "дс", "сс", "ср", "бс", "жм", "сб"];
  const dateKk = (iso) => { const [y, m, d] = iso.split("-").map(Number); return `${y} жылғы ${d} ${MONTH[m - 1]}`; };
  const when = (iso) => { const g = gap(day(), iso); return g <= 0 ? "бүгін" : g === 1 ? "ертең" : `${g} күннен кейін`; };
  // экранның ауысуы: фокус жаңа тақырыпқа көшеді, тақырып көрінбей қалса ғана бет жылжиды
  let born = 0;
  function show(html, focus, mode) {
    app.innerHTML = html;
    born = performance.now();
    art.classList.toggle("is-run", mode === "run");
    if (!focus) return;
    const h = $("[data-focus]");
    if (h) h.focus({ preventScroll: true });
    const y = app.getBoundingClientRect().top;
    if (y < 70 || y > innerHeight * .6) scrollTo({ top: y + scrollY - 84, behavior: still() ? "auto" : "smooth" });
  }
  // қос басудың екінші шертуі мен басулы тұрған Enter жаңа экрандағы батырмаға не нұсқаға түспейді
  app.addEventListener("click", (e) => { if (e.detail > 1 && performance.now() - born < 500) { e.preventDefault(); e.stopPropagation(); } }, true);
  app.addEventListener("keydown", (e) => { if (e.repeat && e.key === "Enter") { e.preventDefault(); e.stopPropagation(); } }, true);
  const bars = (rows) => `<ul class="wx-bars">${rows.map(([t, a, href]) => `<li><span class="wx-bt">${href ? `<a href="${href}">${esc(t)}</a>` : esc(t)}</span><span class="wx-bar" aria-hidden="true"><i style="width:${pct(a)}%"></i></span><b>${a[0]} / ${a[1]}</b></li>`).join("")}</ul>`;

  // сұрақтың мәтіні, нұсқасы мен талдауы: емтихан мен қайталауға ортақ
  const optText = (it, o) => (it.t === "t" ? P.terms[o].d : it.t === "f" ? (o ? "Рас" : "Жалған") : it.o[o]);
  const ask = (it) => (it.t === "t" ? `«${P.terms[it.term].kk}» нені білдіреді?` : it.q);
  const form = (it, opts, a, lead) => `<fieldset><legend tabindex="-1" data-focus>${lead}<span class="wx-kind">${KIND[it.t]}</span><span class="wx-qt">${esc(ask(it))}</span></legend>
          ${it.t === "f" ? '<p class="wx-hint">Бұл тұжырым рас па?</p>' : ""}
          ${it.t === "n" ? `<div class="wx-num"><label for="wx-n">Жауабың</label><span><input id="wx-n" type="text" inputmode="decimal" autocomplete="off" maxlength="24" value="${esc(a || "")}" aria-describedby="wx-nh"><b>${esc(it.unit)}</b></span><p class="wx-hint" id="wx-nh">Бөлшекті үтірмен жаз: 12,5.</p></div>`
          : `<div class="wx-ans${it.t === "f" ? " is-two" : ""}">${opts.map((o, j) => `<label><input type="radio" name="wx-a" value="${j}"${o === a ? " checked" : ""}><span>${esc(optText(it, o))}</span></label>`).join("")}</div>`}</fieldset>`;
  function verdict(it, a, lead) {
    const ok = isRight(it, a), L = P.lesson[it.L], has = answered(it, a);
    const why = (o) => (it.t === "t" ? (o === it.term ? "" : `Бұл - «${P.terms[o].kk}» ұғымының анықтамасы.`) : Array.isArray(it.w) ? it.w[o] : "");
    const T = it.t === "t" ? P.terms[it.term] : null;
    const say = (o) => (it.t === "f" ? (o ? "Тұжырым рас" : "Тұжырым жалған") : optText(it, o));   // «Дұрысы: Жалған» деген шатасу болмасын
    const unit = (v) => `${v}${it.unit === "%" ? "" : " "}${it.unit}`.trim();   // «30%», бірақ «30 ₸»
    const mine = !has ? "Жауап берілмеген." : it.t === "n" ? unit(String(a).trim()) : say(a);
    const right = it.t === "n" ? unit(dec(it.v)) : it.t === "t" ? T.d : say(it.r);
    const exp = it.t === "t" ? (T.ex ? `Мысалы: ${T.ex}` : "") : Array.isArray(it.w) ? it.w[it.r] : it.w;
    return `<li class="${ok ? "is-ok" : "is-no"}"><p class="wx-rk">${ic(ok ? "ok" : "no")}<span>${lead}${KIND[it.t]} · <a href="${L.id}.html">${esc(L.kk)}</a></span></p>
        <p class="wx-rq">${esc(ask(it))}</p>
        <dl>${ok ? "" : `<div><dt>Сенің жауабың</dt><dd>${esc(mine)}${has && why(a) ? `<small>${esc(why(a))}</small>` : ""}</dd></div>`}<div class="r"><dt>${ok ? "Жауабың дұрыс" : "Дұрысы"}</dt><dd>${esc(right)}${exp ? `<small>${esc(exp)}</small>` : ""}</dd></div></dl></li>`;
  }

  // ================================================================ 3. емтихан
  function Exam() {
    const stages = bank.stages.filter(([id]) => P.items.some((x) => x.st === id));
    const inMods = (m) => P.items.filter((x) => m.includes(x.st)).length;
    const full = Math.min(SIZE.f, P.items.length), quick = Math.min(SIZE.q, P.items.length);
    let S = null, tick = 0, dlg = null;
    const save = () => write(sess(), RUN, S);
    const drop = () => { S = null; clearInterval(tick); try { sess().removeItem(RUN); } catch (e) { /* жеке режим */ } };
    const item = (i) => P.by[S.items[i].k];
    const done = (i) => answered(item(i), S.a[i]);

    // ---------------------------------------------------------------- бастау
    function home(focus) {
      clearInterval(tick);
      const x = record(P, fmt().x), by = x ? x.by : {}, kinds = Object.keys(KIND).filter((k) => P.items.some((i) => i.t === k));
      const opt = (v, t, n, d, on) => `<label class="wx-opt"><input type="radio" name="wx-size" value="${v}"${on ? " checked" : ""}><span><b>${t}</b><em>${n}</em><small>${d}</small></span></label>`;
      const last = x ? `<section class="wx-last" aria-labelledby="wx-lh"><h2 id="wx-lh">Соңғы нәтижең</h2>
          <p class="wx-lp"><b>${x.last}%</b><span>${x.n === 1 ? "бір рет тапсырдың" : `үздігі ${x.best}%, барлығы ${x.n} рет тапсырдың`}</span></p>
          ${Object.keys(by).length ? '<p class="wx-hint">Әр сабақтың соңғы нәтижесінен жиналған:</p>' : ""}
          ${bars(stages.map(([id, t]) => [t, Object.keys(by).filter((l) => P.lesson[l].st === id).reduce((s, l) => [s[0] + by[l][0], s[1] + by[l][1]], [0, 0])]).filter((r) => r[1][1]))}
          ${x.c ? '<p><button type="button" class="btn secondary" data-cert>Сертификатты ашу</button></p>' : ""}</section>` : "";
      show(`<div class="wx-home${last ? "" : " is-solo"}"><form class="wx-panel" data-start><h2 tabindex="-1" data-focus>Қалай тапсырасың?</h2>
          <fieldset class="wx-opts"><legend class="mk-sr">Емтиханның көлемі</legend>
            ${opt("q", "Жылдам", `${quick} сұрақ`, "Қай тұсың әлсіз екенін тез байқайсың.", true)}
            ${full > quick ? opt("f", "Толық", `${full} сұрақ`, full < SIZE.f ? "Қордағы сұрақтың бәрі." : "Сұрақтар барлық сабаққа тең бөлінеді.") : ""}
            ${stages.length > 1 ? opt("m", "Модуль бойынша", `<span data-mn>таңда</span>`, "Тек өзің белгілеген модульдерден.") : ""}</fieldset>
          ${stages.length > 1 ? `<fieldset class="wx-mods" hidden><legend>Қай модульдер?</legend>${stages.map(([id, t]) => `<label><input type="checkbox" value="${esc(id)}"><span>${esc(t)}</span></label>`).join("")}</fieldset>` : ""}
          <label class="wx-time"><input type="checkbox" data-time><span><b>Уақытпен тапсыру</b><small>Сұраққа бір минуттан. Белгілемесең, асықпай ойлан.</small></span></label>
          <p class="wx-err" role="alert"></p>
          <p class="wx-acts"><button type="submit" class="btn gold">Емтиханды бастау</button></p></form>
        ${last}
        <section class="wx-rules" aria-labelledby="wx-rh"><h2 id="wx-rh">Қандай сұрақ болады</h2>
          <ul class="wx-kinds">${kinds.map((k) => `<li><b>${KIND[k]}</b><span>${{ q: "жаңа жағдайда қай шешім дұрыс", f: "тұжырымның рас не жалған екенін ажырату", t: "ұғымға дәл анықтамасын табу", n: "жауабын өзің есептеп, санмен жазасың", b: "сабақ тестіндегі негізгі ойлар" }[k]}</span></li>`).join("")}</ul>
          <p>Жауабыңды соңына дейін өзгерте аласың. Дұрысы мен түсіндірмесі тек аяқтаған соң ашылады. Нәтижең осы құрылғыда ғана сақталады.</p>
          <p><a class="wx-more" href="review.html">Алдымен карточкаларды қайталап алу</a></p></section></div>`, focus);
      const f = $("[data-start]"), mods = () => $$(".wx-mods input:checked", f).map((i) => i.value), size = () => f.elements["wx-size"].value;
      const paint = () => {
        if (!$(".wx-mods", f)) return;
        $(".wx-mods", f).hidden = size() !== "m";
        const n = Math.min(SIZE.f, inMods(mods()));
        $("[data-mn]", f).textContent = n ? `${n} сұрақ` : "таңда";
      };
      f.addEventListener("change", () => { $(".wx-err", f).textContent = ""; paint(); });
      paint();
      f.addEventListener("submit", (e) => {
        e.preventDefault();
        const m = size() === "m" ? mods() : [];
        if (size() === "m" && !m.length) { $(".wx-err", f).textContent = "Кемінде бір модульді белгіле."; $(".wx-mods input", f).focus(); return; }
        const n = size() === "q" ? quick : size() === "f" ? full : Math.min(SIZE.f, inMods(m));
        begin(size(), compose(P, { n, mods: m, avoid: (record(P, fmt().x) || {}).q }), m, $("[data-time]", f).checked);
      });
      const c = $("[data-cert]");
      if (c) c.addEventListener("click", () => Certificate(x.c, () => home(true)));
    }

    function begin(m, items, mods, timed) {
      const now = Date.now();
      S = { v: 1, m, mods, items, a: {}, fl: [], i: 0, t0: now, end: timed ? now + items.length * 6e4 : 0 };
      save(); run(true);
    }

    // ---------------------------------------------------------------- тапсыру
    const left = () => Math.max(0, Math.ceil((S.end - Date.now()) / 1000));
    const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
    function run(focus) {
      show(`<div class="wx-run">
          <div class="wx-top"><p class="wx-cnt" aria-live="off"><b data-no></b> <span data-an></span></p>${S.end ? `<p class="wx-clock">${ic("clock")}<span class="mk-sr">Қалған уақыт: </span><b data-clock></b></p>` : ""}<button type="button" class="btn secondary" data-fin>Аяқтау</button><p class="mk-sr" aria-live="assertive" data-say></p></div>
          <div class="wx-q" data-q></div>
          <nav class="wx-map" aria-label="Сұрақтар"><p class="wx-mt">Сұрақтар</p><ol data-map></ol><p class="wx-key"><span class="a">жауап берілген</span><span class="f">белгіленген</span></p></nav></div>`, false, "run");
      question(focus);
      clearInterval(tick);
      if (S.end) { clock(true); tick = setInterval(clock, 500); }
    }
    let said = 0;
    function clock(first) {
      const c = $("[data-clock]");
      if (!c || !S) return clearInterval(tick);
      const n = left();
      c.textContent = mmss(n);
      c.parentNode.classList.toggle("is-low", n <= 60);
      const mark = n <= 60 ? 1 : n <= 300 ? 5 : 0;
      if (first === true) said = mark; else if (mark && mark !== said) { said = mark; $("[data-say]").textContent = `${mark} минут қалды.`; }
      if (n <= 0) { clearInterval(tick); if (dlg) dlg.close(); finish("time"); }
    }
    function map() {
      $("[data-map]").innerHTML = S.items.map((_, i) => { const a = done(i), f = S.fl.includes(i); return `<li><button type="button" data-go="${i}" class="${a ? "is-a" : ""}${f ? " is-f" : ""}"${i === S.i ? ' aria-current="step"' : ""} aria-label="${i + 1}-сұрақ${a ? ", жауап берілген" : ", жауапсыз"}${f ? ", белгіленген" : ""}">${i + 1}</button></li>`; }).join("");
      $("[data-no]").textContent = `${S.i + 1} / ${S.items.length}`;
      $("[data-an]").textContent = `жауап: ${S.items.filter((_, i) => done(i)).length}`;
    }
    function question(focus) {
      const it = item(S.i), x = S.items[S.i], a = S.a[S.i], fl = S.fl.includes(S.i), end = S.i === S.items.length - 1;
      $("[data-q]").innerHTML = `${form(it, x.o, a, `<span class="mk-sr">${S.i + 1}-сұрақ, барлығы ${S.items.length}. </span>`)}
        <div class="wx-nav"><button type="button" class="btn secondary" data-prev${S.i ? "" : " disabled"}>${ic("left")}Алдыңғы</button>
          <button type="button" class="wx-flag" data-flag aria-pressed="${fl}">${ic("flag")}<span>${fl ? "Белгіленген" : "Кейін қараймын"}</span></button>
          <button type="button" class="btn gold" data-next>${end ? "Аяқтау" : "Келесі"}${end ? "" : ic("right")}</button></div>`;
      map();
      born = performance.now();
      if (!focus) return;
      const h = $("[data-focus]"), y = app.getBoundingClientRect().top;
      h.focus({ preventScroll: true });
      if (y < 70 || y > innerHeight * .6) scrollTo({ top: y + scrollY - 84, behavior: still() ? "auto" : "smooth" });
    }
    const go = (i) => { S.i = i; save(); question(true); };
    function set(v) { if (v === undefined || v === "") delete S.a[S.i]; else S.a[S.i] = v; save(); map(); }

    // жауапсыз сұрақ қалса ескерту: кері қайту, бәрібір аяқтау не нәтижесіз шығу
    function askEnd() {
      if (dlg) return;
      const no = S.items.map((_, i) => i).filter((i) => !done(i)), fl = S.fl.filter((i) => !no.includes(i)).sort((a, b) => a - b), nums = (l) => l.map((i) => `<button type="button" data-to="${i}">${i + 1}</button>`).join("");
      const d = document.createElement("dialog");
      d.className = "wx-dlg";
      d.setAttribute("aria-labelledby", "wx-dh");
      d.innerHTML = `<h2 id="wx-dh">${no.length ? `${no.length} сұрақ жауапсыз тұр` : "Емтиханды аяқтайсың ба?"}</h2>
        ${no.length ? `<p>Жауапсыз сұрақ қате болып есептеледі. Нөмірін бассаң, сол сұраққа ораласың.</p><p class="wx-jump">${nums(no)}</p>` : "<p>Барлық сұраққа жауап бердің. Аяқтаған соң жауапты өзгерту мүмкін емес.</p>"}
        ${fl.length ? `<p>«Кейін қараймын» деп белгілегенің:</p><p class="wx-jump">${nums(fl)}</p>` : ""}
        <p class="wx-acts"><button type="button" class="btn ${no.length ? "secondary" : "gold"}" data-end>${no.length ? "Бәрібір аяқтау" : "Аяқтап, нәтижесін көру"}</button><button type="button" class="btn ${no.length ? "gold" : "secondary"}" data-back autofocus>Сұрақтарға оралу</button></p>
        <p><button type="button" class="wx-link" data-quit>Нәтижесіз шығу</button></p>`;
      art.append(d);   // академияның түстері data-academy элементінде тұр
      dlg = d;
      d.addEventListener("close", () => { d.remove(); dlg = null; });
      d.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        const to = b.dataset.to;
        d.close();
        if (b.matches("[data-end]")) finish("self"); else if (b.matches("[data-quit]")) { drop(); home(true); } else if (to) go(+to);
      });
      d.showModal();
    }

    function finish(how) {
      clearInterval(tick);
      if (!S || S.done) return;
      const r = score(P, S.items, S.a);
      S.done = Date.now(); S.how = how;
      if (S.m !== "r") {
        const was = record(P, fmt().x) || { best: 0, n: 0, c: null };
        S.was = was.n ? was.best : null;
        put((f) => {
          const x = f.x = obj(f.x);
          x.best = Math.max(was.best, r.p); x.last = r.p; x.n = was.n + 1; x.at = S.done;
          x.by = Object.assign(obj(x.by), r.by);
          x.q = S.items.map((i) => i.k);
          const m = obj(f.m);   // жауап берілген сұрақтар ғана: қатесі ертең қайта келеді, мерзімінде дұрысы алға жылжиды
          if (AGAIN && S.items.filter((i, j) => done(j) && missed(m, i.k, isRight(item(j), S.a[j]))).length) f.m = m;
          if (r.p >= PASS && (!was.c || r.p > was.c.p || (r.p === was.c.p && r.n >= was.c.n))) x.c = certOf(r);
        });
        bump();
      }
      save(); result(true);
      if (S.m !== "r" && r.p >= PASS && G.CS50KZ && G.CS50KZ.celebrate && !still()) G.CS50KZ.celebrate();
    }
    const certOf = (r) => ({ p: r.p, r: r.right, n: r.n, l: Object.keys(r.by).length, d: day(0, S.done), m: S.m === "m" && S.mods.length < stages.length ? S.mods : [] });

    // ---------------------------------------------------------------- нәтиже
    function meaning(r) {
      const one = Math.round(100 / r.n), w = r.wrong.length;
      if (S.m === "r") return w ? `Әлі ${w} сұрақ қалды. Түсіндірмесін оқып, қайта шешіп көр.` : "Барлық қатеңді түзеттің. Бірнеше күннен кейін жаңа сұрақпен тексеріп көр.";
      const t = r.p >= 90 ? "Материалды жаңа жағдайда да еркін қолданасың." : r.p >= PASS ? "Негізің берік. Қалған олқылық аз: төмендегі түсіндірмелер жеткілікті."
        : r.p >= 60 ? "Негізгі ойды ұстадың, бірақ қолдануда сүрінесің. Төмендегі түсіндірмелерді оқып, қателеріңді қайта шешіп шық."
          : r.p >= 35 ? "Әзірге тек бөлшегі бекіген. Емтиханды қайталаудан бұрын төмендегі сабақтарға орал." : "Бұл сабақтар саған әлі жаңа. Алдымен фильмі мен карточкасынан өт, сосын қайта кел.";
      return `${t} ${r.p < 60 ? `Жауапты кездейсоқ белгілегенде бұл емтиханда шамамен ${blind(S.items)}% шығады.` : r.n <= 15 ? `Сұрақ аз болғандықтан, бір жауап нәтижені ${one}%-ға өзгертеді${S.m === "q" && full > r.n ? ": дәлірек білгің келсе, толық нұсқасын тапсыр" : ""}.` : ""}`.trim();
    }
    const review = (i) => verdict(item(i), S.a[i], `${i + 1}-сұрақ · `);
    function result(focus) {
      const r = score(P, S.items, S.a), again = S.m === "r", wk = again ? [] : weak(r.by), okI = S.items.map((_, i) => i).filter((i) => !r.wrong.includes(i)), min = Math.max(1, Math.round((S.done - S.t0) / 6e4)), took = min <= 180 ? `${min} минут кетті.` : "";   // бет ашық қалса, өткен уақыт ештеңені білдірмейді
      const mods = stages.filter(([id]) => r.st[id]).map(([id, t]) => [t, r.st[id]]);
      const best = S.was == null ? "" : r.p > S.was ? ` Бұрынғы үздігің ${S.was}% еді.` : ` Үздік нәтижең: ${S.was}%.`;
      show(`<div class="wx-res">
          <section class="wx-sum"><p class="wx-pc${r.p < PASS ? " is-low" : ""}" aria-hidden="true">${r.p}<small>%</small></p>
            <div><h2 tabindex="-1" data-focus>${again ? "Қатемен жұмыс" : "Нәтижең"}<span class="mk-sr">: ${r.p}%</span></h2><p class="wx-s1">${r.n} сұрақ, дұрысы ${r.right}. ${S.how === "time" ? "Уақыт бітті, берген жауаптарың есептелді." : took}${again ? " Бұл жаттығу емтихан нәтижеңді өзгертпейді." : best}</p>
            <p>${esc(meaning(r))}</p>
            <p class="wx-acts">${r.wrong.length ? `<button type="button" class="btn gold" data-retry>Қателерді қайта шешу (${r.wrong.length})</button>` : ""}<button type="button" class="btn ${r.wrong.length ? "secondary" : "gold"}" data-new>Жаңа емтихан</button></p></div></section>
          ${!again && r.p >= PASS ? `<section class="wx-cc"><div><h2>Сертификат дайын</h2><p>Аты-жөніңді жазып, сурет етіп сақта не басып шығар. Ол осы емтиханның нәтижесін ғана көрсетеді.</p></div><button type="button" class="btn gold" data-cert>Сертификатты ашу</button></section>` : ""}
          ${wk.length ? `<section class="wx-weak" aria-labelledby="wx-wh"><h2 id="wx-wh">${wk.length > 1 ? "Алдымен осы сабақтарға орал" : "Алдымен осы сабаққа орал"}</h2><ol>${wk.map((id) => `<li><p><a href="${id}.html">${esc(P.lesson[id].kk)}</a><span>дұрысы ${r.by[id][0]} / ${r.by[id][1]}</span></p><p class="wx-go"><a href="${id}.html#wp-f">${ic("f")}Фильмі</a><a href="${id}.html#wp-k">${ic("k")}Карточкасы</a><a href="${id}.html#tool">${ic("t")}Құралы</a></p></li>`).join("")}</ol></section>` : ""}
          ${!again && mods.length > 1 ? `<section class="wx-mres" aria-labelledby="wx-mh"><h2 id="wx-mh">Модуль бойынша</h2>${bars(mods)}</section>` : ""}
          ${r.wrong.length ? `<section class="wx-rev" aria-labelledby="wx-eh"><h2 id="wx-eh">Қателерің және түсіндірмесі</h2>${AGAIN && !again && r.wrong.some(done) ? '<p class="wx-hint">Қате жауап берген сұрақтарың ертең <a href="review.html">қайталау бетінде</a> қайта келеді.</p>' : ""}<ol>${r.wrong.map(review).join("")}</ol></section>` : ""}
          ${okI.length ? `<details class="wx-rev"><summary>Дұрыс жауаптарың (${okI.length})</summary><ol>${okI.map(review).join("")}</ol></details>` : ""}
          <p class="wx-foot"><a href="index.html">Академияға оралу</a><a href="review.html">Карточкаларды қайталау</a></p></div>`, focus, "run");
    }

    // ---------------------------------------------------------------- оқиғалар (app.innerHTML ауысса да бір рет тіркеледі)
    app.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b || !S) return;
      if (b.dataset.go) go(+b.dataset.go);
      else if (b.matches("[data-prev]")) go(S.i - 1);
      else if (b.matches("[data-next]")) { if (S.i < S.items.length - 1) go(S.i + 1); else askEnd(); }
      else if (b.matches("[data-fin]")) askEnd();
      else if (b.matches("[data-flag]")) { const j = S.fl.indexOf(S.i), on = j < 0; if (on) S.fl.push(S.i); else S.fl.splice(j, 1); b.setAttribute("aria-pressed", String(on)); $("span", b).textContent = on ? "Белгіленген" : "Кейін қараймын"; save(); map(); }
      else if (b.matches("[data-retry]")) { const w = score(P, S.items, S.a).wrong; begin("r", shuffle(w, Math.random).map((i) => ({ k: S.items[i].k, o: optsOf(P, P.by[S.items[i].k], Math.random) })), [], false); }
      else if (b.matches("[data-new]")) { drop(); home(true); }
      else if (b.matches("[data-cert]")) Certificate(certOf(score(P, S.items, S.a)), () => result(true));
      else if (b.matches("[data-late]")) finish("time");
    });
    app.addEventListener("change", (e) => { if (S && !S.done && e.target.name === "wx-a") set(S.items[S.i].o[+e.target.value]); });
    app.addEventListener("input", (e) => { if (S && !S.done && e.target.id === "wx-n") { const v = e.target.value.trim(); set(v); $("#wx-nh").textContent = v && Number.isNaN(numOf(v)) ? "Тек санмен жаз: мысалы 12,5." : "Бөлшекті үтірмен жаз: 12,5."; } });
    app.addEventListener("keydown", (e) => { if (S && !S.done && e.target.id === "wx-n" && e.key === "Enter") { e.preventDefault(); $("[data-next]").click(); } });

    // бет жаңартылса, емтихан тоқтаған жерінен жалғасады; қордан алынып тасталған сұрағы болса, ескі сеанс ашылмайды
    const old = read(sess(), RUN);
    const okOpts = (it, o) => Array.isArray(o) && (it.t === "n" ? !o.length : it.t === "t" ? o.includes(it.term) && o.every((id) => P.terms[id]) : it.t === "f" ? o.length === 2 && o.includes(0) && o.includes(1) : o.length === it.o.length && it.o.every((_, i) => o.includes(i)));
    const sane = (s) => s && s.v === 1 && Array.isArray(s.items) && s.items.length && s.items.every((x) => x && P.by[x.k] && okOpts(P.by[x.k], x.o)) && obj(s.a) === s.a && Array.isArray(s.fl) && Array.isArray(s.mods)
      && Number.isInteger(s.i) && s.i >= 0 && s.i < s.items.length && [s.t0, s.end, s.done || 0].every(Number.isFinite) && (s.was == null || Number.isFinite(s.was));
    if (!sane(old)) return home();
    S = old;
    S.items.forEach((x, i) => { if (P.by[x.k].t === "n" ? typeof S.a[i] !== "string" : !x.o.includes(S.a[i])) delete S.a[i]; });   // нұсқада жоқ жауап - жауапсыз сұрақ
    S.fl = S.fl.filter((i) => S.items[i]);
    if (S.done) return result();
    if (S.end && Date.now() >= S.end) return show('<div class="wx-panel"><h2>Уақыт бітті</h2><p>Сен жоқта емтиханның уақыты аяқталды. Берген жауаптарың сақталған.</p><p class="wx-acts"><button type="button" class="btn gold" data-late>Нәтижесін көру</button></p></div>');
    run();
  }

  // ================================================================ 4. сертификат: canvas-қа салынады, сурет не PDF болып сақталады
  const CW = 1684, CH = 1190;   // A4 жатық, 144 dpi
  function draw(cv, c, name) {
    const g = cv.getContext("2d"), INK = "#2a2019", RED = "#7a1f2b", GOLD = "#b98f36", MUTE = "#63574a", X = CW / 2;
    const font = (w, s, f) => { g.font = `${w} ${s}px ${f === "d" ? '"PT Serif", Georgia, serif' : f === "l" ? '"Unbounded", sans-serif' : 'Inter, system-ui, sans-serif'}`; };
    const line = (t, y, w, s, f, col, max) => { let z = s; font(w, z, f); while (max && g.measureText(t).width > max && z > 18) font(w, --z, f); g.fillStyle = col; g.fillText(t, X, y); return z; };
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = "#fbf7ee"; g.fillRect(0, 0, CW, CH);
    // кереге: екі жиектің арасындағы қиғаш тор
    g.save(); g.beginPath(); g.rect(36, 36, CW - 72, CH - 72); g.rect(CW - 84, 84, -(CW - 168), CH - 168); g.clip("evenodd");
    g.strokeStyle = GOLD; g.globalAlpha = .55; g.lineWidth = 2.5; g.beginPath();
    for (let x = 36 - CH; x < CW + CH; x += 32) { g.moveTo(x, 36); g.lineTo(x + CH, 36 + CH); g.moveTo(x, 36); g.lineTo(x - CH, 36 + CH); }
    g.stroke(); g.restore();
    g.strokeStyle = RED; g.lineWidth = 5; g.strokeRect(36, 36, CW - 72, CH - 72); g.lineWidth = 2; g.strokeRect(84, 84, CW - 168, CH - 168);
    // сегіз қанат пен шаңырақ
    g.save(); g.translate(X, 206); g.scale(1.35, 1.35); g.fillStyle = GOLD;
    for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + Math.PI / 4 * i + .07, b = a + Math.PI / 4 - .14; g.beginPath(); g.arc(0, 0, 55, a, b); g.arc(0, 0, 32, b, a, true); g.closePath(); g.fill(); }
    g.translate(-60, -60); g.strokeStyle = RED; g.lineWidth = 3.2; g.beginPath(); g.arc(60, 60, 21, 0, 7); g.stroke();
    g.stroke(new Path2D("M42 52Q60 42 78 52M40 60Q60 50 80 60M52 42Q42 60 52 78M60 40Q50 60 60 80M42 68Q60 78 78 68M68 42Q78 60 68 78")); g.restore();
    g.textAlign = "center"; g.textBaseline = "alphabetic";
    line("AO17", 332, 700, 26, "l", MUTE);
    line("Сертификат", 420, 700, 84, "d", RED);
    line("академия емтиханының нәтижесі", 464, 500, 27, "", MUTE);
    line(name || "Аты-жөнің", 580, 700, 66, "d", name ? INK : "#a3957f", CW - 420);
    g.strokeStyle = GOLD; g.lineWidth = 2; g.beginPath(); g.moveTo(X - 380, 608); g.lineTo(X + 380, 608); g.stroke();
    line(`AO17 платформасында академия емтиханын тапсырды: «${bank.kk}»`, 664, 500, 29, "", INK, CW - 300);
    const facts = [["Нәтиже", `${c.p}%`], ["Дұрыс жауап", `${c.r} / ${c.n}`], ["Қамтылған сабақ", `${c.l} / ${TOTAL}`]], w = 330;
    facts.forEach(([t, v], i) => { const x = X + (i - 1) * w; g.fillStyle = RED; font(700, 62, "d"); g.fillText(v, x, 768); g.fillStyle = MUTE; font(500, 23, ""); g.fillText(t, x, 806); if (i) { g.strokeStyle = "#dccfb4"; g.beginPath(); g.moveTo(x - w / 2, 716); g.lineTo(x - w / 2, 808); g.stroke(); } });
    const mods = (c.m || []).map((m) => P.stage[m]).filter(Boolean);
    if (mods.length) line(`Модуль: ${mods.join(", ")}`, 862, 500, 24, "", INK, CW - 360);
    line(dateKk(c.d), 914, 600, 27, "", INK);
    line("Бұл - AO17 курсының нәтижесі. Мемлекеттік үлгідегі білім туралы құжат емес,", 992, 500, 23, "", MUTE);
    line("біліктілікті растамайды. Емтихан бақылаусыз тапсырылды, атын оқушының өзі жазды.", 1024, 500, 23, "", MUTE);
  }
  const certText = (c, name) => `Сертификат: ${name || "аты жазылмаған"}. AO17 платформасындағы академия емтиханы: «${bank.kk}», нәтиже ${c.p}%, дұрыс жауап ${c.r} / ${c.n}, қамтылған сабақ ${c.l} / ${TOTAL}, ${dateKk(c.d)}. Бұл - AO17 курсының нәтижесі, мемлекеттік үлгідегі құжат емес.`;
  function Certificate(c, back) {
    let name = "";
    try { name = local().getItem(NAMEKEY) || ""; } catch (e) { /* жеке режим */ }
    show(`<div class="wx-cert"><h2 tabindex="-1" data-focus>Сертификат</h2>
        <div class="wx-cf"><label for="wx-name">Аты-жөнің<input id="wx-name" type="text" maxlength="60" autocomplete="name" aria-describedby="wx-nn" value="${esc(name)}"></label>
          <button type="button" class="btn gold" data-png>Сурет етіп сақтау</button><button type="button" class="btn secondary" data-print>Басып шығару / PDF</button></div>
        <p class="wx-hint" id="wx-nn" role="status">Атың тек осы құрылғыда сақталады, ешқайда жіберілмейді.</p>
        <canvas width="${CW}" height="${CH}" role="img"></canvas>
        <p><button type="button" class="wx-link" data-bk>Артқа</button></p></div>`, true, "run");
    const cv = $("canvas"), inp = $("#wx-name"), paint = () => { name = inp.value.trim(); draw(cv, c, name); cv.setAttribute("aria-label", certText(c, name)); };
    paint();
    if (document.fonts && document.fonts.load) Promise.all(['700 60px "PT Serif"', '500 24px Inter', '600 24px Inter', '700 26px Unbounded'].map((f) => document.fonts.load(f, "Әққ AO17 Сертификат"))).then(paint, () => {});
    inp.addEventListener("input", () => { paint(); if (name) inp.removeAttribute("aria-invalid"); try { if (name) local().setItem(NAMEKEY, name); else local().removeItem(NAMEKEY); } catch (e) { /* жеке режим */ } });
    const need = () => { if (name) return true; inp.focus(); inp.setAttribute("aria-invalid", "true"); $(".wx-hint").textContent = "Алдымен аты-жөніңді жаз. Ол тек осы құрылғыда сақталады."; return false; };
    $("[data-png]").addEventListener("click", () => { if (need()) cv.toBlob((b) => { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = `ao17-${AID}-sertifikat.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, "image/png"); });
    $("[data-print]").addEventListener("click", () => { if (need()) print(); });
    $("[data-bk]").addEventListener("click", back);
  }

  // ================================================================ 5. карточкаларды қайталау
  function Review() {
    const TYPE = "ao17:review:type", today = () => day();
    const srs = () => { const s = obj(fmt().srs), o = {}; Object.keys(s).forEach((id) => { if (s[id] && typeof s[id] === "object") o[id] = s[id]; }); return o; };
    const D = P.deck, QA = D !== P.terms;   // QA - карточка ұғым емес, сұрақ пен жауап
    const cards = (id) => Object.keys(D).filter((k) => D[k].L === id && !D[k].own);
    let typing = false, q = [], ms = [], all = 0, done = 0, first = {}, next = {}, open = false, right = 0, asked = 0;
    const wrong = () => mistakes(P, fmt().m, today());
    // мазмұны жаңарып, қордан кеткен сұрақ қайта келе алмайды: оқушы әрекет жасағанда жабылады
    const sweep = (f) => Object.keys(obj(f.m)).forEach((k) => { const c = obj(f.m[k]); if (!P.by[k] && num(c.box) < 3) f.m[k] = { box: 3, due: today(), n: num(c.n) + 1 }; });
    try { typing = !QA && sess().getItem(TYPE) === "1"; } catch (e) { /* жеке режим */ }

    // аяқталмаған сабақ: алдымен басталғаны (форматы не тесті бар), сосын маршрут ретімен біріншісі
    function fresh() {
      const s = srs(), st = state(), w = obj(fmt().w), ls = obj(st.lessons);
      const list = bank.lessons.map((L) => { const c = cards(L.id), id = L.sid || L.id; return { id: L.id, kk: L.kk, all: c.length, left: c.filter((x) => !s[x]), on: !!(w[id] || ls[id]) }; }).filter((L) => L.left.length);
      return { list, pick: list.find((L) => L.left.length < L.all) || list.find((L) => L.on) || list[0] };
    }
    function home(focus) {
      const o = overview(P, srs(), today()), w = wrong(), f = fresh(), n = Math.min(SESSION, o.due.length), top = /^(waves|se|is)$/.test(AID) ? Object.values(obj(state().srs)).filter((c) => c && dueOf(c) <= today()).length : 0;
      const peak = Math.max(1, ...o.week), bpeak = Math.max(1, ...o.box);
      const why = "Тестте не емтиханда қате кеткен сұрақтарың қайта келді: екі рет дұрыс жауап берсең, енді келмейді.", also = w.due.length ? ` мен ${w.due.length} сұрақ` : "";
      const wait = !w.due.length && w.left ? ` Қате кеткен ${w.left} сұрақ кезегін күтіп тұр: ең жақыны ${when(w.next)}.` : "";
      const head = n ? `<h2 tabindex="-1" data-focus>Бүгін ${o.due.length} карточка${also} күтіп тұр</h2><p>${o.due.length > n ? `Бір сеанста ${n} карточкадан артық болмайды: ең ескісінен бастаймыз.` : "Осыдан өтсең, бүгінгі қайталау бітеді."}${also ? ` Карточкадан кейін сұрақтар келеді. ${why}` : wait}</p>`
        : w.due.length ? `<h2 tabindex="-1" data-focus>Бүгін ${w.due.length} сұрақ күтіп тұр</h2><p>${why}${w.due.length > ASK ? ` Бір сеанста ${ASK} сұрақтан артық болмайды.` : ""}</p>`
        : o.ids.length ? `<h2 tabindex="-1" data-focus>Бүгінге бәрі қайталанды</h2><p>Келесі қайталау ${o.next ? `${when(o.next)}: ${o.nextN} карточка` : "әзірге жоқ"}. ${f.pick ? `Қаласаң, жаңа ${QA ? "карточка" : "ұғым"} қос.` : QA ? "Академияның барлық карточкасын бастап қойғансың." : "Академияның барлық ұғымы карточкаңда бар."}${wait}</p>`
          : `<h2 tabindex="-1" data-focus>Карточка әлі жиналмаған</h2><p>Бір сабақтың ${QA ? "сұрақтарынан" : "ұғымдарынан"} баста. Ертеңнен бастап бұл бет кезегі келгенін өзі шығарып отырады.${wait}</p>`;
      const newBtn = (L, c) => `<button type="button" class="btn ${c}" data-new="${L.id}">${esc(`«${L.kk}»`)}: ${L.left.length}\u00a0жаңа карточка</button>`;
      show(`<div class="wx-rh"><section class="wx-panel">${head}
          <p class="wx-acts">${n || w.due.length ? `<button type="button" class="btn gold" data-start>Қайталауды бастау</button>` : f.pick ? newBtn(f.pick, "gold") : ""}</p>
          ${QA ? "" : `<label class="wx-time"><input type="checkbox" data-type${typing ? " checked" : ""}><span><b>Ұғымды теріп жазу</b><small>Іштей айтқаннан қиынырақ, бірақ есте берік қалады.</small></span></label>`}
          ${top ? `<p class="wx-old">Курс бетіндегі 8D жадында да бүгін ${top} ұғым тұр: <a href="index.html#review">сол жерде қайтала</a>.</p>` : ""}</section>
        ${o.ids.length ? `<div class="wx-ov"><section aria-labelledby="wx-bh"><h2 id="wx-bh">Қораптар</h2><p class="wx-hint">Білген сайын карточка келесі қорапқа өтеді де, сиректеу оралады.</p>
            <ul class="wx-bars is-box">${o.box.map((v, i) => `<li><span class="wx-bt">${i + 1}-қорап <small>${DAYS[i + 1]} күн</small></span><span class="wx-bar" aria-hidden="true"><i style="width:${v / bpeak * 100}%"></i></span><b>${v}</b></li>`).join("")}</ul></section>
          <section aria-labelledby="wx-dh7"><h2 id="wx-dh7">Алдағы 7 күн</h2><p class="wx-hint">Кезегі келетін карточка саны${o.later ? `. Одан кейін тағы ${o.later}` : ""}.</p>
            <ol class="wx-week">${o.week.map((v, i) => { const d = new Date(Date.parse(day(i))), t = i === 0 ? "бүгін" : i === 1 ? "ертең" : WD[d.getUTCDay()]; return `<li${i ? "" : ' class="is-now"'}><b>${v || ""}<span class="mk-sr">${v ? "" : "0"} карточка</span></b><i aria-hidden="true" style="height:${v ? Math.max(6, v / peak * 96) : 2}px"></i><span>${t}</span></li>`; }).join("")}</ol></section></div>` : ""}
        ${f.list.length && (n || w.due.length || f.list.length > 1) ? `<details class="wx-new"><summary>Жаңа карточка қосу</summary><ul>${f.list.map((L) => `<li><span>${esc(L.kk)}<small>${L.all - L.left.length} / ${L.all} карточка басталған</small></span><button type="button" class="btn secondary" data-new="${L.id}" aria-label="${esc(L.kk)}: ${L.left.length} жаңа карточканы бастау">Бастау: ${L.left.length}</button></li>`).join("")}</ul></details>` : ""}
        <p class="wx-foot"><a href="index.html">Академияға оралу</a><a href="exam.html">Академия емтиханы</a></p></div>`, focus);
    }
    function begin(ids, keys) {
      q = ids.slice(0, SESSION); ms = (keys || []).slice(0, ASK).map((k) => ({ k, o: optsOf(P, P.by[k], Math.random) }));
      all = q.length + ms.length; done = 0; first = {}; next = {}; right = 0; asked = 0; card(true);
    }
    const bar = (t) => `<div class="wx-top"><p class="wx-cnt"><b>${done} / ${all}</b> <span>${t}</span></p><button type="button" class="btn secondary" data-stop>Тоқтату</button></div>
          <div class="wx-prog" aria-hidden="true"><i style="width:${done / all * 100}%"></i></div>`;
    // ---------------------------------------------------------------- қате кеткен сұрақ: карточкалардан кейін, емтихандағы қалыбымен
    function question() {
      const x = ms[0], it = P.by[x.k];
      open = false;
      show(`<div class="wx-ses">${bar("қате кеткен сұрақ")}<form class="wx-q" data-ans>${form(it, x.o, "", "")}<p class="wx-err" role="alert"></p><p class="wx-acts"><button type="submit" class="btn gold">Тексеру</button></p></form></div>`, true, "run");
    }
    function answer() {
      const x = ms[0], it = P.by[x.k], c = $("[name=wx-a]:checked"), a = it.t === "n" ? $("#wx-n").value : c ? x.o[+c.value] : null;
      if (!answered(it, a)) { $(".wx-err").textContent = it.t === "n" ? "Жауабыңды санмен жаз: мысалы 12,5." : "Алдымен бір нұсқаны таңда."; $("[name=wx-a], #wx-n").focus(); return; }
      const good = isRight(it, a);
      let now = {};
      put((f) => { f.m = obj(f.m); missed(f.m, x.k, good); sweep(f); now = f.m[x.k]; });
      ms.shift(); done++; asked++; if (good) right++;
      show(`<div class="wx-ses">${bar("қате кеткен сұрақ")}<div class="wx-q"><h2 tabindex="-1" data-focus>${good ? "Дұрыс!" : "Бұл жолы қате"}</h2><div class="wx-rev"><ol>${verdict(it, a, "")}</ol></div>
          <p>${!good ? "Түсіндірмесін оқып ал: ертең қайта келеді." : now.box > 2 ? "Екі рет дұрыс жауап бердің: бұл сұрақ енді келмейді." : `Тағы бір рет дұрыс жауап берсең, жабылады: ${when(now.due)} келеді.`}</p>
          <p class="wx-acts"><button type="button" class="btn gold" data-go>${ms.length ? "Келесі сұрақ" : "Қорытындысы"}</button></p></div></div>`, true, "run");
    }
    function card(focus) {
      if (!q.length) return ms.length ? question() : end();
      const t = D[q[0]], c = srs()[q[0]];
      open = false;
      show(`<div class="wx-ses">${bar(c ? `${boxOf(c)}-қорап` : "жаңа карточка")}
          <div class="wx-card"><p class="wx-ck">${QA ? esc(P.lesson[t.L].kk) : "Қай ұғым?"}</p><p class="wx-def" id="wx-df" tabindex="-1" data-focus>${esc(t.d)}</p>
            <div class="wx-back" data-back><div class="wx-shut">${typing ? `<form data-try><label for="wx-t">Ұғымды жаз</label><span><input id="wx-t" type="text" maxlength="60" aria-describedby="wx-df" autocomplete="off" autocapitalize="off" spellcheck="false"><button type="submit" class="btn gold">Тексеру</button></span><p class="wx-hint">Есіңе түспесе, бос қалдырып тексер.</p></form>` : '<p>Іштей айт та, жауабын аш.</p><button type="button" class="btn gold" data-open>Жауабын ашу</button>'}</div></div></div>
          <div data-grade></div><p class="mk-sr" aria-live="polite" data-live></p></div>`, focus, "run");
      if (typing && focus && G.matchMedia && matchMedia("(pointer: fine)").matches) $("#wx-t").focus({ preventScroll: true });
    }
    function reveal(typed) {
      const t = D[q[0]], c = srs()[q[0]] || {}, m = typed === undefined ? -1 : match(t, typed), dd = (g) => { const n = gap(today(), grade(c, g).due); return n === 1 ? "ертең" : `${n} күннен кейін`; };
      open = true;
      $("[data-back]").innerHTML = `<div class="wx-open"><p class="wx-term${QA ? " is-qa" : ""}">${esc(t.kk)}</p>${t.en ? `<p class="wx-en" lang="en">${esc(t.en)}</p>` : ""}${t.ex ? `<p class="wx-exm">${QA ? "" : "Мысалы: "}${esc(t.ex)}</p>` : ""}</div>${m < 0 ? "" : `<p class="wx-typed ${["is-no", "is-mid", "is-ok"][m]}">${ic(m ? "ok" : "no")}<span>${m === 2 ? "Дәл жаздың." : m === 1 ? `Ұғым дұрыс, жазуын салыстыр: «${esc(typed.trim())}».` : typed.trim() ? `Сен жазғаның: «${esc(typed.trim())}».` : "Бұл жолы есіңе түспеді."}</span></p>`}`;
      $("[data-live]").textContent = `Жауабы: ${t.kk}. ${m < 0 ? "" : $(".wx-typed span").textContent}`;   // фокус бағаға көшеді, жауаптың өзі осылай оқылады
      const hint = m < 0 ? -1 : m === 2 ? 2 : m === 1 ? 1 : 0;
      $("[data-grade]").innerHTML = `<p class="wx-gq" id="wx-gq">Қаншалықты есіңде?</p><div class="wx-grade" role="group" aria-labelledby="wx-gq">${["Білмедім", "Қиналдым", "Білдім"].map((x, g) => `<button type="button" data-g="${g}"${g === hint ? ' class="is-hint"' : ""}><b>${x}</b><small>${dd(g)}</small></button>`).join("")}</div>`;
      $(`[data-g="${hint < 0 ? 2 : hint}"]`).focus({ preventScroll: true });
      const r = $("[data-grade]").getBoundingClientRect();
      if (r.bottom > innerHeight - 70) scrollBy({ top: r.bottom - innerHeight + 84, behavior: still() ? "auto" : "smooth" });
    }
    function mark(g) {
      const id = q.shift();
      put((f) => { f.srs = obj(f.srs); f.srs[id] = grade(f.srs[id], g); next[id] = f.srs[id].due; sweep(f); });
      if (first[id] === undefined) first[id] = g;
      if (g === 0) q.push(id); else done++;
      card(true);
    }
    function end() {
      const v = Object.values(first), n = (g) => v.filter((x) => x === g).length, by = {}, hard = Object.keys(first).filter((id) => first[id] === 0), o = overview(P, srs(), today()), w = wrong();
      const more = o.due.length ? `Тағы ${Math.min(SESSION, o.due.length)} карточка` : w.due.length ? `Тағы ${Math.min(ASK, w.due.length)} сұрақ` : "";
      Object.values(next).forEach((d) => { by[d] = (by[d] || 0) + 1; });
      bump();
      show(`<div class="wx-ses"><section class="wx-panel"><h2 tabindex="-1" data-focus>${[v.length ? `${v.length} карточка` : "", asked ? `${asked} сұрақ` : ""].filter(Boolean).join(", ")} өтілді</h2>
          ${!v.length ? "" : `<ul class="wx-tally"><li><b>${n(2)}</b><span>бірден білдің</span></li><li><b>${n(1)}</b><span>қиын болды</span></li><li><b>${n(0)}</b><span>есіңе түспеді</span></li></ul>
          <p>Келесі кезегі: ${Object.keys(by).sort().map((d) => `${when(d)} - ${by[d]} карточка`).join("; ")}.</p>`}
          ${asked ? `<p>Қате кеткен сұрақтардан ${right} / ${asked} дұрыс.${w.left ? ` Кезегін күтіп тұрғаны: ${w.left}, ең жақыны ${when(w.next)}.` : w.due.length ? "" : " Барлық қатең түзетілді."}</p>` : ""}
          ${hard.length ? `<h3>Сабағынан қайта қарап шық</h3><ul class="wx-hard">${hard.map((id) => `<li><a href="${D[id].L}.html#${QA ? "wl-play" : "wp-k"}">${esc(QA ? D[id].d : D[id].kk)}</a><span>${esc(P.lesson[D[id].L].kk)}</span></li>`).join("")}</ul>` : ""}
          <p class="wx-acts">${more ? `<button type="button" class="btn gold" data-start>${more}</button>` : ""}<button type="button" class="btn ${more ? "secondary" : "gold"}" data-home>Қайталау кестесі</button></p></section></div>`, true);
    }
    app.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.matches("[data-start]")) begin(overview(P, srs(), today()).due, wrong().due);
      else if (b.matches("[data-go]")) card(true);
      else if (b.dataset.new) { const s = srs(); begin(cards(b.dataset.new).filter((c) => !s[c])); }
      else if (b.matches("[data-open]")) reveal();
      else if (b.dataset.g && open) mark(+b.dataset.g);
      else if (b.matches("[data-stop], [data-home]")) home(true);
    });
    app.addEventListener("submit", (e) => { e.preventDefault(); if (e.target.matches("[data-try]")) reveal($("#wx-t").value); else if (e.target.matches("[data-ans]")) answer(); });
    app.addEventListener("change", (e) => { if (e.target.matches("[data-type]")) { typing = e.target.checked; try { sess().setItem(TYPE, typing ? "1" : "0"); } catch (er) { /* жеке режим */ } } });
    // 1, 2, 3 пернелері фокус бағалау батырмаларында тұрғанда ғана жұмыс істейді
    app.addEventListener("keydown", (e) => { if (open && /^[123]$/.test(e.key) && e.target.closest(".wx-grade")) { e.preventDefault(); mark(+e.key - 1); } });
    home();
  }

  (art.dataset.wx === "exam" ? Exam : Review)();
})(typeof window === "undefined" ? globalThis : window);
