/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17: оқушының академиялардағы ізі бір жерден есептеледі (window.AO17Me). Кабинет (profile.html), «Менің оқуым» (academy/study.html),
   «Менің шаңырағым» (yurt.js) және «Келесі қадам» (ao-next.js) осы файлды қолданады.
   Бірінші бөлігі - DOM-сыз таза функциялар (tests/academy/wings-me.test.js): дерек тек getItem арқылы оқылады, ештеңе жазылмайды.
     read()   - академиялар: өтілген сабақ, көтерілген қанат, толық үй, емтихан, бүгінгі карточка, қате кеткен сұрақ, келесі сабақ, соңғы әрекет;
     days()   - күн сайынғы белсенділік; stream() - шаңыраққа қосылатын әрекет; badges() - академия жетістіктері;
     pack(), unpack(), mergeInto() - басқа құрылғыға көшіру: тек сабақ id-лері, сандар мен уақыттар (оқушы жазған мәтін кірмейді).
   Екінші бөлігі - кабинеттің көрінісі ([data-me] белгісі бар блоктар). */
(function (root) {
  "use strict";
  const DAY = 864e5, MIN = 6e4, E0 = Date.UTC(2025, 0, 1);
  const WINGS = ["r", "f", "a", "c", "t", "s", "g", "k"];
  const NAME = { r: "Оқу", f: "Көру", a: "Тыңдау", c: "Комикс", t: "Құрал", s: "Жағдаят", g: "Ойын", k: "Карточка" };
  const ANCHOR = { r: "s1", f: "wp-f", a: "wp-a", c: "wp-c", t: "tool", s: "wp-s", g: "wp-g", k: "wp-k" };
  // Академиялар (каталогпен бірдей екенін тест салыстырады). Каталог жүктелмеген бетте де (yurt.html) прогресс саналады
  const COURSES = ["programming", "en", "math"], GUIDES = ["ielts", "sat"];
  const SKILL = ["career", "business", "global", "design", "research", "finance", "ailit", "automation", "mobile", "qa", "world", "agi", "robotics", "quantum", "future", "trading", "stocks", "waves", "se", "is"];
  const LABS = ["ai", "software", "security", "data", "cloud", "gamedev", "engineering"];
  const IDS = [...COURSES, "cs", ...GUIDES, ...LABS, "codeexam", "session", ...SKILL];
  // Бағдарламалау лекцияларының қанаттары «ao17:prog» кілтінде тұр (tools/academy/winglite.py), қалғаны - «ao17:<id>»
  const KEY = (id) => "ao17:" + (id === "programming" ? "prog" : id);
  // Қанат шаңырақтың қай ағынына түседі; аталмағаны - «Академиялар»
  const FLOW = { programming: "prog", cs: "prog", en: "eng", math: "math" };
  const LID = /^[a-z0-9][a-z0-9.-]{0,47}$/, KID = /^[a-z0-9][a-z0-9-]{0,63}$/, ISO = /^\d{4}-\d{2}-\d{2}$/;
  const LAB = "ao17:lab3d", LABAT = "ao17:lab3d-at", CE = "ao17:codeexam", TUTOR = "ao17:tutor:v1", CLOUD = "ao17:acad-cloud";

  const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
  const arr = (v) => (Array.isArray(v) ? v : []);
  const own = (o, k) => (Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined);
  const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : null);
  const J = (get, k) => { try { return obj(JSON.parse(get(k))); } catch (e) { return {}; } };
  const dayKey = (t) => { const d = new Date(t); return new Date(t - d.getTimezoneOffset() * MIN).toISOString().slice(0, 10); };
  // уақыт: миллисекунд, 2025 жылдан бері және ертеңнен әрі емес (сағаты қате құрылғының жазбасы серияны бұзбайды)
  const when = (v, now) => (typeof v === "number" && v >= E0 && v <= now + DAY ? Math.round(v) : 0);
  const wingsOf = (o) => { o = obj(o); return WINGS.filter((k) => own(o, k)); };
  const real = (q) => typeof q === "string" && !/:(predict|contrast)$/.test(q);

  // ================================================================ сабақтардың тізімі (assets/js/ao-catalog.js: ескі және жаңа пішімі)
  function academies(cat) {
    cat = obj(cat);
    const site = arr(cat.site).filter((s) => s && typeof s.id === "string"), by = {}, more = obj(cat.more);
    arr(cat.academies).forEach((a) => { if (a && typeof a.id === "string") by[a.id] = a; });
    const ids = site.length ? site.map((s) => s.id) : Object.keys(by);
    return ids.map((id) => {
      const s = site.find((x) => x.id === id) || {}, a = by[id] || {}, type = a.type || (COURSES.includes(id) ? "course" : GUIDES.includes(id) ? "guide" : id === "cs" ? "cs" : id === "session" ? "session" : "more");
      const lessons = a.lessons ? arr(a.lessons).filter((L) => L && typeof L.id === "string").map((L) => ({ id: L.id, t: String(L.t || L.id), q: num(L.q) || 0, x: !!L.x,
        href: type === "lab" ? `academy/3d/${L.lab}/${L.id}.html` : `academy/${id}/${L.id}.html` }))
        : arr(own(more, id)).filter((r) => Array.isArray(r) && typeof r[1] === "string").map((r) => ({ id: r[1].replace(/^academy\/[a-z]+\//, "").replace(/^academy\//, "").replace(/\.html$/, ""), t: String(r[0]), q: 0, href: r[1], w: typeof r[2] === "string" ? r[2] : "" }));
      return { id, kk: String(s.kk || a.kk || id), type, key: a.key || KEY(id), page: s.h || `academy/${id}/index.html`, a: s.a || "", a2: s.a2 || "", icon: s.i || "", lessons: type === "session" ? [] : lessons, pass: num(cat.pass) || .6 };
    });
  }

  // ================================================================ бір сабақтың күйі: {done, begun, t: өтілген уақыты, at: соңғы әрекет, w: көтерілген қанаттар}
  function source(get, now) {
    const lab = J(get, LAB), labAt = J(get, LABAT), ce = obj(J(get, CE).lessons), cs = obj(J(get, "cs50kz:academy").lessons), pr = J(get, "cs50kz:progress"), cloud = J(get, CLOUD);
    const tutor = {}, sk = obj(J(get, TUTOR).skills);
    Object.keys(sk).forEach((id) => { const s = obj(sk[id]); if (typeof s.url === "string") (tutor[s.url] = tutor[s.url] || []).push(s); });
    const csBy = {};
    Object.keys(cs).forEach((id) => { const m = /\.([a-z]\d+)\.(l\d+)$/.exec(id); if (m) csBy[m[1] + "/" + m[2]] = obj(cs[id]); });
    const base = { done: false, begun: false, t: 0, at: 0 };
    const F = {
      skill(a, L, st) {
        const s = obj(own(obj(st.lessons), L.id)), c = arr(own(obj(own(obj(cloud.k), a.id)), L.id));
        const f = obj(st.fmt), any = ["g", "s", "q", "n", "b", "l", "r", "c", "t"].some((k) => own(obj(f[k]), L.id) !== undefined)
          || (!f.x && missOpen(f.m).some((k) => k.startsWith(L.id + ".b")));   // тестінен қате кеткен сабақ та басталған (емтиханның қатесі - сабақ емес)
        const done = s.quiz === true || c[0] === 1, t = when(s.t, now) || when(c[1], now);
        return { done, begun: !done && (arr(s.ck).length > 0 || any || c.length > 0), t: done ? t : 0, at: done ? t : 0 };
      },
      lab(a, L) {
        const n = Math.max(new Set(arr(own(lab, L.id)).filter(real)).size, num(arr(own(obj(cloud.l), L.id))[0]) || 0), done = L.q > 0 && n >= L.q, t = done ? when(own(labAt, L.id), now) || when(arr(own(obj(cloud.l), L.id))[1], now) : 0;
        return { done, begun: n > 0 && !done, t, at: t };
      },
      ce(a, L) {
        const p = obj(own(ce, L.id)), f = obj(p.fade), x = obj(p.exam), ok = num(x.max) > 0 && num(x.best) / x.max >= a.pass;
        const parts = L.x ? [p.rule, ok, p.recall] : [p.rule, p.trace === 1, f.r2 && f.r3, ok, p.recall], done = parts.every(Boolean), t = done ? when(p.done_at, now) : 0;
        return { done, begun: !done && (parts.some(Boolean) || num(x.best) > 0), t, at: t };
      },
      cs(a, L) { const r = csBy[L.id]; if (!r) return base; const t = when(r.mastered, now); return { done: !!r.mastered, begun: !r.mastered && Object.keys(obj(r.ex)).length > 0, t, at: t }; },
      guide(a, L) {
        const S = tutor[`${a.id}/${L.id}.html`] || [];
        if (!S.length) return base;
        const ok = (s) => { const l3 = arr(s.tries).slice(-3); return l3.length === 3 && l3.every((x) => x === "1") && num(s.ok) / num(s.n) >= .8; }, done = S.every(ok), t = Math.max(0, ...S.map((s) => when(s.last, now)));
        return { done, begun: !done, t: done ? t : 0, at: t };
      },
      course(a, L) {
        const m = /^(?:([a-z]+)\/)?lectures\/([a-z0-9-]+)\.html$/.exec(L.href), k = m ? (m[1] ? m[1] + ":" : "") + m[2] : L.id, v = own(obj(pr.read), k), t = when(v, now);
        return { done: !!v, begun: !v && !!own(obj(pr.quiz), k), t, at: t };
      },
    };
    return (a, L, st) => (F[a.type] || (() => base))(a, L, st);
  }

  /** Сабақтың қанат пен карточка сақталатын id-і (tools/academy/winglite.py: data-wl); белгісіз болса - null. Математикада id каталогтың өзінде тұр. */
  function wingId(a, L) {
    if (a.type === "cs") return L.id.replace("/", ".");
    if (a.type === "guide") return L.id.replace(/^lesson-/, "");
    if (a.type !== "course") return L.id;
    const m = /^(?:([a-z]+)\/)?lectures\/week-(\d+)$/.exec(L.id);
    return !m ? null : a.id === "math" ? L.w || null : a.id === "en" ? new RegExp(`^[abc]\\d-${m[2]}$`) : `${m[1] || "x"}-week-${m[2]}`;
  }
  // Карточка: бүгін не бұрын кезегі келгені
  const dueIds = (srs, today) => { srs = obj(srs); return Object.keys(srs).filter((k) => { const d = obj(srs[k]).due; return typeof d === "string" && ISO.test(d) && d <= today; }); };

  // Қате кеткен сұрақ (fmt.m, assets/js/career.js missed()): box 1-2 - әлі қайта келеді, 3 - түзетілді
  const missOpen = (m) => { m = obj(m); return Object.keys(m).filter((k) => LID.test(k) && [1, 2].includes(obj(m[k]).box)); };

  /** getItem - localStorage.getItem сияқты функция; o: {catalog, info: {академия: {сабақ: "rfactsgk"}} - сабақта бар форматтар, now}. */
  function read(get, o) {
    o = o || {};
    const now = o.now || Date.now(), today = dayKey(now), info = obj(o.info), known = Object.keys(info).length > 0, state = source(get, now), formats = {}, acts = [], recent = [];
    WINGS.forEach((k) => { formats[k] = { n: 0, last: 0 }; });
    const list = academies(o.catalog).map((a, order) => {
      const st = J(get, a.key), f = obj(st.fmt), W = obj(f.w), x = obj(f.x), have = obj(own(info, a.id)), byId = [], R = { done: 0, begun: 0, wings: 0, houses: 0, last: 0 };
      const act = (t) => { if (t) { acts.push(t); if (t > R.last) R.last = t; } return t; };
      const rows = a.lessons.map((L) => {
        const s = state(a, L, st), wid = wingId(a, L), wk = wid instanceof RegExp ? Object.keys(W).find((k) => wid.test(k)) : wid, wo = obj(wk ? own(W, wk) : 0), w = wingsOf(wo);
        // info - сайттың өзі берген тізім (tools/profile_hub.py): онда жоқ сабақтың форматы көрсетілмейді; жеңіл форматты академияда (3D, IELTS, SAT) сан белгісіз, сондықтан «толық үй» айтылмайды
        const all = String(own(have, L.id) || (a.type === "skill" && (w.length || !known) ? "rfactsgk" : "")), hv = WINGS.filter((k) => all.includes(k));
        const wt = w.map((k) => when(wo[k], now)), at = Math.max(s.at, 0, ...wt);
        if (a.type !== "course" && a.type !== "cs" && a.type !== "guide") act(s.t); else if (s.at > R.last) R.last = s.at;   // бұл үшеуінің күндері cs50kz:days ішінде бар
        const r = { id: L.id, t: L.t, href: L.href, done: s.done, begun: !s.done && (s.begun || w.length > 0), pass: s.t, at, w, have: hv, full: s.done && hv.length > 0 && hv.every((k) => w.includes(k)) };
        if (wid) byId.push([wid, r]);
        if (r.done) R.done++; else if (r.begun) R.begun++;
        if (r.full) R.houses++;
        if (at) recent.push(Object.assign({ aid: a.id, kk: a.kk, a: a.a, a2: a.a2, type: a.type }, r));
        return r;
      });
      Object.keys(W).filter((id) => LID.test(id)).forEach((id) => wingsOf(W[id]).forEach((k) => { const t = act(when(obj(W[id])[k], now)); R.wings++; formats[k].n++; if (t > formats[k].last) formats[k].last = t; }));
      act(when(x.at, now));
      // қай сабақтан жалғастыру: басталып, тесті тапсырылмағаны; болмаса соңғы өтілгеннен кейінгісі; болмаса бірінші өтілмегені
      const open = rows.filter((r) => r.begun).sort((p, q) => q.at - p.at)[0];
      let after = -1, top = 0;
      rows.forEach((r, i) => { if (r.done && r.pass > top) { top = r.pass; after = i; } });
      const next = open || rows.find((r, i) => i > after && !r.done) || rows.find((r) => !r.done) || null, best = num(x.best);
      // Дағды және технология академияларының карточкасы бір бетте (review.html) қайталанады; қалған жеңіл форматта карточка сабақтың өзінде тұр: сілтеме карточкасы ең көп сабаққа апарады.
      // Сабағы белгісіз карточка саналмайды: оқушыны ол жоқ бетке жібермейміз.
      const cards = dueIds(f.srs, today), old = dueIds(st.srs, today).length, spot = new Map();
      if (a.type !== "skill") cards.forEach((c) => { const id = c.replace(/-[^-]*$/, ""), x = byId.find((y) => (y[0] instanceof RegExp ? y[0].test(id) : y[0] === id)); if (x) spot.set(x[1], (spot.get(x[1]) || 0) + 1); });
      const deck = a.type === "skill" || a.type === "lab", at = deck ? null : [...spot].sort((p, q) => q[1] - p[1])[0], due = a.type === "skill" ? cards.length : [...spot.values()].reduce((n, x) => n + x, 0);
      const wrong = deck ? missOpen(f.m) : [], miss = wrong.filter((k) => !(f.m[k].due > today)).length;   // miss - бүгін қайта келетіні, missAll - түзетілмегеннің бәрі
      return Object.assign(R, { id: a.id, kk: a.kk, type: a.type, page: a.page, a: a.a, a2: a.a2, icon: a.icon, order, total: rows.length,
        exam: best !== null && best >= 0 ? { best: Math.min(100, Math.round(best)), n: num(x.n) || 0, at: when(x.at, now) } : null,
        due: due + old, dueN: at ? at[1] : due || old, dueHref: at ? `${at[0].href}#wl-play` : due ? `academy/${a.id}/review.html` : a.page,   // dueN - сілтеме ашатын беттегі саны
        miss, missAll: wrong.length, missHref: `academy/${a.id}/review.html`,
        cur: next ? Object.assign({ kind: open ? "begun" : "next" }, next) : null,
        started: R.done + R.begun + R.wings > 0 || best !== null || due + old + wrong.length > 0, finished: rows.length > 0 && R.done === rows.length, rows });
    });
    const sum = (k) => list.reduce((n, a) => n + a[k], 0), started = list.filter((a) => a.started).sort((p, q) => q.last - p.last || p.order - q.order);
    recent.sort((p, q) => q.at - p.at);
    return { now, list, started, formats, tried: WINGS.filter((k) => formats[k].n), wings: sum("wings"), done: sum("done"), houses: sum("houses"), due: sum("due"), miss: sum("miss"), missAll: sum("missAll"), last: Math.max(0, ...list.map((a) => a.last)), recent: recent.slice(0, o.recent || 5), acts };
  }

  // ================================================================ күндер
  /** Барлық әрекет күн бойынша: {"2026-12-29": 4}. Бір әрекет екі рет саналмайды: бет өзі жазған күнделік пен академияның ізінен үлкені алынады. */
  function days(get, o) {
    const now = (o && o.now) || Date.now(), out = {}, add = (d, n) => { if (ISO.test(d) && n > 0) out[d] = Math.max(out[d] || 0, n); }, mine = {};
    const base = J(get, "cs50kz:days"); Object.keys(base).forEach((d) => add(d, num(base[d]) || 0));
    const v = obj(J(get, "cs50kz:en:vstats").days); Object.keys(v).forEach((d) => add(d, Math.ceil((num(obj(v[d]).n) || 0) / 10)));
    const it = obj(J(get, "inside-tech:activity").days); Object.keys(it).forEach((d) => { const x = obj(it[d]); add(d, (num(x.lesson) || 0) + (num(x.review) || 0) + (num(x.problem) || 0) || (num(x.focus) > 0 ? 1 : 0)); });
    stream(get, now).times.forEach((t) => { const d = dayKey(t); mine[d] = (mine[d] || 0) + 1; });
    Object.keys(mine).forEach((d) => add(d, mine[d]));
    return out;
  }
  function streak(map, now) {
    const k = (d) => dayKey(d.getTime()), d = new Date(now || Date.now()); d.setHours(12, 0, 0, 0);
    let cur = 0, best = 0, run = 0, prev = 0;
    if (!map[k(d)]) d.setDate(d.getDate() - 1);
    while (map[k(d)]) { cur++; d.setDate(d.getDate() - 1); }
    Object.keys(map).filter((x) => map[x]).sort().forEach((x) => { const t = Date.parse(x + "T12:00:00Z"); run = t - prev === DAY ? run + 1 : 1; prev = t; best = Math.max(best, run); });
    return { cur, best: Math.max(best, cur), active: Object.keys(map).filter((x) => map[x]).length };
  }

  /** Шаңыраққа: тапсырылған сабақ тесті және көтерілген әр қанат - бір әрекет; by - ағындар бойынша. Курс лекциясының «Оқу» қанаты саналмайды:
      оқылған лекция өз ағынында бар. 3D зертхананың сабақтары мұнда саналмайды: олар «3D зертхана» ағынында бар. */
  function stream(get, now) {
    now = now || Date.now();
    let lessons = 0, wings = 0;
    const by = { prog: 0, eng: 0, math: 0, acad: 0 }, times = [], t = (v) => { v = when(v, now); if (v) times.push(v); };
    IDS.forEach((id) => {
      const st = J(get, KEY(id)), ls = obj(st.lessons), W = obj(obj(st.fmt).w), to = FLOW[id] || "acad", course = COURSES.includes(id);
      Object.keys(ls).forEach((l) => { const s = obj(ls[l]); if (LID.test(l) && (id === "codeexam" ? s.done_at : s.quiz === true)) { lessons++; by[to]++; t(id === "codeexam" ? s.done_at : s.t); } });
      Object.keys(W).forEach((l) => { if (LID.test(l)) wingsOf(W[l]).forEach((k) => { if (!course || k !== "r") { wings++; by[to]++; } t(W[l][k]); }); });
      t(obj(obj(st.fmt).x).at);
    });
    const at = J(get, LABAT); Object.keys(at).forEach((l) => t(at[l]));
    return { lessons, wings, n: lessons + wings, by, times };
  }

  // ================================================================ жетістіктер: тек болған оқиға. Белгілі болса, күнімен
  function badges(R) {
    const ex = Math.max(0, ...R.list.map((a) => (a.exam ? a.exam.best : 0))), acad = R.list.filter((a) => a.type !== "course"), fin = acad.filter((a) => a.finished);
    const near = acad.filter((a) => a.done).sort((p, q) => q.done / q.total - p.done / p.total)[0];
    const B = (id, ic, name, desc, cur, goal, note) => ({ id, ic, name, desc, cur: Math.min(cur, goal), goal, done: cur >= goal, note: note || "" });
    return [
      B("wing", "sprout", "Бірінші қанат", "Бір сабақтың бір форматын соңына дейін өту", R.wings, 1),
      B("eight", "shapes", "Сегіз жолмен оқыған", "Сегіз форматтың әрқайсысын кемінде бір рет өту", R.tried.length, 8),
      B("house", "tent", "Толық тігілген үй", "Бір сабақтың барлық форматы мен тестін өту", R.houses, 1),
      B("exam", "clipboard-check", "Академия емтиханы", "Академия емтиханынан кемінде 80% жинау", ex, 80, "%"),
      fin.length ? B("academy", "graduation-cap", "Академия бітті", "Бір академияның барлық сабақ тестін тапсыру: " + fin.map((a) => a.kk).join(", "), 1, 1)
        : B("academy", "graduation-cap", "Академия бітті", "Бір академияның барлық сабақ тестін тапсыру", near ? near.done : 0, near ? near.total : 1),
    ];
  }

  // ================================================================ көшіру: рұқсат етілген өрістер ғана алынады, сондықтан оқушының мәтіні (fmt.t, fmt.c, құралдарға жазғаны, аты) кірмейді
  const mt = (v) => (typeof v === "number" && v > E0 ? Math.floor((v - E0) / MIN) : 0), unmt = (v) => (num(v) > 0 && v < 1e8 ? E0 + Math.floor(v) * MIN : 0);
  const each = (o, re, fn) => { o = obj(o); const out = {}; Object.keys(o).filter((k) => re.test(k) && !(k in {})).forEach((k) => { const v = fn(o[k], k); if (v !== undefined) out[k] = v; }); return out; };
  const some = (o) => (Object.keys(o).length ? o : undefined);
  const small = (v) => (num(v) !== null && Math.abs(v) < 1e9 ? v : undefined);
  const ints = (v, n) => { const a = arr(v).filter((x) => Number.isInteger(x) && x >= -1 && x < 1000).slice(0, n); return a.length ? a : undefined; };
  const GID = /^[a-zA-Z][a-zA-Z0-9_-]{0,23}$/, QID = /^[\w:.-]{1,48}$/, DATE = (d) => (typeof d === "string" && ISO.test(d) ? Math.round((Date.parse(d) - E0) / DAY) : undefined), unDATE = (n) => (Number.isInteger(n) && Math.abs(n) < 4e4 ? new Date(E0 + n * DAY).toISOString().slice(0, 10) : undefined);
  const strip = (o) => { Object.keys(o).forEach((k) => { if (o[k] === undefined || o[k] === 0) delete o[k]; }); return some(o); };
  const FLAT = ["s", "q", "n", "b", "l"];
  const srsOut = (o, re) => some(each(o, re || KID, (c) => { c = obj(c); const d = DATE(c.due); return d === undefined ? undefined : [Math.max(0, Math.min(9, num(c.box) || 0)), d, Math.max(0, num(c.n) || 0)]; }));
  const srsIn = (o, re) => some(each(o, re || KID, (c) => { const d = unDATE(arr(c)[1]); return d ? { box: Math.max(0, Math.min(9, num(c[0]) || 0)), due: d, n: Math.max(0, num(c[2]) || 0) } : undefined; }));

  /** Академиялардың прогресі ықшам түрде. o.full - көшірме файлы үшін: IELTS пен SAT дағдыларының есебі де қосылады. */
  function pack(get, o) {
    const out = { v: 1 }, k = {};
    IDS.forEach((id) => {
      if (id === "codeexam") return;
      const st = J(get, KEY(id)), f = obj(st.fmt), x = obj(f.x), c = obj(x.c), p = {};
      p.a = some(each(st.lessons, LID, (s) => { s = obj(s); return strip({ q: s.quiz === true ? 1 : 0, t: mt(s.t), d: s.quiz === true && !mt(s.t) ? DATE(s.at) : undefined, c: ints(s.ck, 40) }); }));
      p.w = some(each(f.w, LID, (w) => { const q = wingsOf(w), t = q.map((x) => mt(w[x])), b = Math.min(...t.filter(Boolean)); return q.length ? [q.join(""), b < Infinity ? b : 0, ...t.map((x) => (x ? x - b : -1))] : undefined; }));   // [әріптер, ең ерте минут, одан айырма...]: код пен QR қысқа болады
      p.g = some(each(f.g, LID, (g) => some(each(g, GID, small))));
      FLAT.forEach((q) => { p[q] = some(each(f[q], LID, small)); });
      p.r = some(each(f.r, LID, (r) => ints(r, 8)));
      p.k = srsOut(f.srs); p.o = srsOut(st.srs); p.m = srsOut(f.m, LID);   // m - қате кеткен сұрақтың кілті, қорабы мен күні ғана
      if (num(x.best) !== null) p.x = strip({ b: small(x.best), l: small(x.last), n: small(x.n), t: mt(x.at), y: some(each(x.by, LID, (r) => ints(r, 2))), c: num(c.p) !== null && typeof c.d === "string" && ISO.test(c.d) ? strip({ p: small(c.p), r: small(c.r), n: small(c.n), l: small(c.l), d: c.d, m: arr(c.m).filter((m) => typeof m === "string" && LID.test(m)).slice(0, 40) }) : undefined });
      const r = strip(p);
      if (r) k[id] = r;
    });
    if (some(k)) out.k = k;
    const lab = each(J(get, LAB), LID, (q) => { const a = [...new Set(arr(q).filter((s) => typeof s === "string" && QID.test(s)))].slice(0, 60); return a.length ? a : undefined; });
    if (some(lab)) { out.l = lab; const at = some(each(J(get, LABAT), LID, (t) => mt(t) || undefined)); if (at) out.la = at; }
    const ce = J(get, CE), cl = some(each(ce.lessons, LID, (p) => { p = obj(p); const f = obj(p.fade), e = obj(p.exam); return strip({ u: p.rule ? 1 : 0, a: p.trace === 1 ? 1 : 0, f: (f.r1 ? 1 : 0) + (f.r2 ? 2 : 0) + (f.r3 ? 4 : 0), b: small(e.best), m: small(e.max), e: p.recall ? 1 : 0, t: mt(p.done_at) }); }));
    if (cl) out.c = cl;
    const cc = srsOut(ce.cards); if (cc) out.cc = cc;
    if (o && o.full) {
      const T = J(get, TUTOR), text = (s, n) => (typeof s === "string" ? s.slice(0, n) : "");
      const sk = some(each(T.skills, QID, (s) => { s = obj(s); return num(s.n) > 0 && /^[a-z0-9]+\/[a-z0-9/-]+\.html$/.test(s.url || "") ? { h: text(s.title, 120), u: s.url, n: s.n, k: num(s.ok) || 0, r: arr(s.tries).filter((x) => /^[01h]$/.test(x)).slice(-20).join(""), t: mt(s.last) } : undefined; }));
      if (sk) out.t = sk;
    }
    return Object.keys(out).length > 1 ? out : null;
  }

  /** Ықшам түрден localStorage-тегі пішімге: {кілт: мәні}. Келген дерек сенімсіз, сондықтан әр өріс қайта тексеріледі. */
  function unpack(p) {
    p = obj(p);
    const out = {}, k = obj(p.k);
    if (p.v !== 1) return out;
    IDS.filter((id) => id !== "codeexam" && own(k, id)).forEach((id) => {
      const s = obj(k[id]), x = obj(s.x), c = obj(x.c), f = {};
      const ls = each(s.a, LID, (l) => { l = obj(l); const t = unmt(l.t), at = t ? dayKey(t) : unDATE(l.d); return some(Object.assign({}, l.q === 1 ? { quiz: true } : {}, l.q === 1 && t ? { t } : {}, l.q === 1 && at ? { at } : {}, ints(l.c, 40) ? { ck: ints(l.c, 40) } : {})); });
      f.w = some(each(s.w, LID, (w) => { w = arr(w); const b = num(w[1]) || 0; return some(Object.fromEntries((typeof w[0] === "string" ? w[0].slice(0, 8) : "").split("").map((q, i) => [q, num(w[i + 2]) >= 0 && num(w[i + 2]) !== null ? unmt(b + w[i + 2]) || 1 : 1]).filter((e) => WINGS.includes(e[0])))); }));
      f.g = some(each(s.g, LID, (g) => some(each(g, GID, small))));
      FLAT.forEach((q) => { f[q] = some(each(s[q], LID, small)); });
      f.r = some(each(s.r, LID, (r) => ints(r, 8)));
      f.srs = srsIn(s.k); f.m = srsIn(s.m, LID);
      if (num(x.b) !== null || num(x.n) !== null) f.x = Object.assign({ best: small(x.b) || 0, last: small(x.l) || 0, n: small(x.n) || 1, at: unmt(x.t), by: each(x.y, LID, (r) => (ints(r, 2) && r.length === 2 ? ints(r, 2) : undefined)) },
        num(c.p) !== null && typeof c.d === "string" && ISO.test(c.d) ? { c: { p: c.p, r: small(c.r) || 0, n: small(c.n) || 0, l: small(c.l) || 0, d: c.d, m: arr(c.m).filter((m) => typeof m === "string" && LID.test(m)).slice(0, 40) } } : {});
      Object.keys(f).forEach((q) => { if (f[q] === undefined) delete f[q]; });
      const st = {}, old = srsIn(s.o);
      if (some(ls)) st.lessons = ls;
      if (some(f)) st.fmt = f;
      if (old) st.srs = old;
      if (some(st)) out[KEY(id)] = st;
    });
    const lab = some(each(p.l, LID, (q) => { const a = arr(q).filter((s) => typeof s === "string" && QID.test(s)).slice(0, 60); return a.length ? a : undefined; }));
    if (lab) out[LAB] = lab;
    const at = some(each(p.la, LID, (t) => unmt(t) || undefined));
    if (at) out[LABAT] = at;
    const ce = {}, cl = some(each(p.c, LID, (r) => { r = obj(r); const f = num(r.f) || 0; return some(Object.assign({}, r.u === 1 ? { rule: 1 } : {}, r.a === 1 ? { trace: 1 } : {}, f ? { fade: Object.assign({}, f & 1 ? { r1: 1 } : {}, f & 2 ? { r2: 1 } : {}, f & 4 ? { r3: 1 } : {}) } : {}, num(r.m) > 0 ? { exam: { best: Math.min(r.m, Math.max(0, num(r.b) || 0)), max: r.m } } : {}, r.e === 1 ? { recall: 1 } : {}, unmt(r.t) ? { done_at: unmt(r.t) } : {})); }));
    if (cl) ce.lessons = cl;
    const cc = srsIn(p.cc); if (cc) { Object.values(cc).forEach((c) => delete c.n); ce.cards = cc; }
    if (some(ce)) out[CE] = ce;
    const sk = some(each(p.t, QID, (s) => { s = obj(s); const n = num(s.n); return n > 0 && n < 1e6 && typeof s.u === "string" && /^[a-z0-9]+\/[a-z0-9/-]+\.html$/.test(s.u) ? { title: String(s.h || "").slice(0, 120), url: s.u, tries: String(s.r || "").split("").filter((x) => /^[01h]$/.test(x)).slice(-20), n: Math.floor(n), ok: Math.min(Math.floor(n), Math.max(0, Math.floor(num(s.k) || 0))), last: unmt(s.t) } : undefined; }));
    if (sk) out[TUTOR] = { v: 1, skills: sk, mistakes: [], review: {}, log: [] };
    return out;
  }

  // ---------------------------------------------------------------- біріктіру: әр көрсеткіштің ең жақсысы, уақыттың ертерегі; екі жақта да бар нәрсе жоғалмайды
  const first = (a, b) => { const x = num(a) > E0 ? a : 0, y = num(b) > E0 ? b : 0; return !x ? y || a || b : !y ? a : y < x - MIN ? y : x; };   // көшіргенде уақыт минутқа дейін дөңгелектеледі: бір минуттан кем айырма - сол оқиға
  const both = (a, b, fn) => { a = obj(a); b = obj(b); const o = Object.assign({}, a); Object.keys(b).forEach((k) => { o[k] = own(a, k) === undefined || a[k] === null ? b[k] : fn(a[k], b[k], k); }); return o; };
  const top = (a, b) => Math.max(num(a) || 0, num(b) || 0);
  const card = (a, b) => { a = obj(a); b = obj(b); const x = [num(a.n) || 0, num(a.box) || 0, a.due || ""], y = [num(b.n) || 0, num(b.box) || 0, b.due || ""]; for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i] ? a : b; return a; };
  const lesson = (a, b) => { a = obj(a); b = obj(b); const o = Object.assign({}, b, a); if (a.quiz === true || b.quiz === true) o.quiz = true; const t = first(num(a.t), num(b.t)); if (t) o.t = t; const at = [a.at, b.at].filter((x) => typeof x === "string").sort()[0]; if (at) o.at = at; if (arr(a.ck).length || arr(b.ck).length) o.ck = [...new Set([...arr(a.ck), ...arr(b.ck)])].sort((x, y) => x - y); return o; };
  function exam(a, b) {
    a = obj(a); b = obj(b);
    const late = (num(b.at) || 0) > (num(a.at) || 0) ? b : a, old = late === a ? b : a, c = [obj(a.c), obj(b.c)].sort((x, y) => (num(y.p) || 0) - (num(x.p) || 0))[0];
    const o = Object.assign({}, late, both(late, old, (x) => x), { best: top(a.best, b.best), n: top(a.n, b.n), by: both(late.by, old.by, (x) => x) });
    if (some(c)) o.c = c;
    return o;
  }
  function format(a, b) {
    const o = Object.assign({}, obj(b), obj(a));
    const R = { w: (x, y) => both(x, y, first), g: (x, y) => both(x, y, (p, q, k) => (k === "baige_run" ? Math.min(num(p) === null ? q : p, num(q) === null ? p : q) : top(p, q))), r: (x, y) => { x = arr(x); y = arr(y); return Array.from({ length: Math.max(x.length, y.length) }, (_, i) => Math.max(x[i] === undefined ? -1 : x[i], y[i] === undefined ? -1 : y[i])); } };
    FLAT.forEach((k) => { R[k] = top; });
    Object.keys(R).forEach((k) => { if (some(obj(obj(a)[k])) || some(obj(obj(b)[k]))) o[k] = both(obj(a)[k], obj(b)[k], R[k]); });
    ["srs", "m"].forEach((k) => { if (some(obj(obj(a)[k])) || some(obj(obj(b)[k]))) o[k] = both(obj(a)[k], obj(b)[k], card); });
    if (some(obj(obj(a).x)) && some(obj(obj(b).x))) o.x = exam(a.x, b.x);
    return o;
  }
  /** Бір кілттің екі нұсқасын біріктіру. mine-нің белгісіз өрістері (жазғаны, жоспары, коды) сол күйі қалады. */
  function mergeKey(key, mine, theirs) {
    mine = obj(mine); theirs = obj(theirs);
    if (key === LAB) return both(mine, theirs, (a, b) => [...new Set([...arr(a), ...arr(b)])]);
    if (key === LABAT) return both(mine, theirs, first);
    if (key === CE) return Object.assign({}, theirs, mine, { cards: both(mine.cards, theirs.cards, card), lessons: both(mine.lessons, theirs.lessons, (a, b) => {
      a = obj(a); b = obj(b);
      const o = Object.assign({}, b, a), ex = [obj(a.exam), obj(b.exam)].sort((x, y) => (num(y.best) || 0) / (num(y.max) || 1) - (num(x.best) || 0) / (num(x.max) || 1))[0], d = first(num(a.done_at), num(b.done_at));
      if (a.trace === 1 || b.trace === 1) o.trace = 1;
      if (some(obj(a.fade)) || some(obj(b.fade))) o.fade = Object.assign({}, obj(b.fade), obj(a.fade));
      if (some(ex)) o.exam = ex;
      if (d) o.done_at = d;
      return o;
    }) });
    if (key === TUTOR) return Object.assign({ v: 1, mistakes: [], review: {}, log: [] }, theirs, mine, { skills: both(mine.skills, theirs.skills, (a, b) => ((num(obj(b).n) || 0) > (num(obj(a).n) || 0) ? b : a)) });
    const o = Object.assign({}, theirs, mine);
    if (theirs.lessons || mine.lessons) o.lessons = both(mine.lessons, theirs.lessons, lesson);
    if (theirs.fmt || mine.fmt) o.fmt = format(mine.fmt, theirs.fmt);
    if (theirs.srs) o.srs = both(mine.srs, theirs.srs, card);
    return o;
  }
  /** Келген жинақты (pack нәтижесі) осы құрылғыға қосу; put(кілт, жол) - localStorage.setItem сияқты. Өзгерген академия санын қайтарады. */
  function mergeInto(get, put, packed) {
    const inc = unpack(packed);
    let n = 0;
    Object.keys(inc).forEach((k) => {
      let raw = null; try { raw = get(k); } catch (e) { raw = null; }
      const s = JSON.stringify(mergeKey(k, J(get, k), inc[k]));
      if (s !== raw) { put(k, s); n++; }
    });
    return n;
  }

  const API = { WINGS, NAME, ANCHOR, IDS, SKILL, academies, read, days, streak, stream, badges, pack, unpack, mergeKey, mergeInto, dayKey };
  if (typeof module !== "undefined" && module.exports) { module.exports = API; return; }
  root.AO17Me = API;
  // ================================================================ көрініс (тек [data-me] бар бетте)
  // Белгішелер: Lucide (ISC), tools/academy/data/wing_icons.json
  const ICON = { r: '<path d="M12 5v16"/><path d="M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z"/>',
    f: '<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
    a: '<path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/>',
    c: '<path d="M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/><path d="M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1"/>',
    t: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z"/>',
    s: '<path d="M12 13v8"/><path d="M12 3v3"/><path d="M2.354 10.354a1.207 1.207 0 0 1 0-1.708l2.06-2.06A2 2 0 0 1 5.828 6h12.344a2 2 0 0 1 1.414.586l2.06 2.06a1.207 1.207 0 0 1 0 1.708l-2.06 2.06a2 2 0 0 1-1.414.586H5.828a2 2 0 0 1-1.414-.586z"/>',
    g: '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><path d="M16 8h.01"/><path d="M8 8h.01"/><path d="M8 16h.01"/><path d="M16 16h.01"/><path d="M12 12h.01"/>',
    k: '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>',
    sprout: '<path d="M14 9.536V7a4 4 0 0 1 4-4h1.5a.5.5 0 0 1 .5.5V5a4 4 0 0 1-4 4 4 4 0 0 0-4 4c0 2 1 3 1 5a5 5 0 0 1-1 3"/><path d="M4 9a5 5 0 0 1 8 4 5 5 0 0 1-8-4"/><path d="M5 21h14"/>',
    shapes: '<path d="M8.3 10a.7.7 0 0 1-.626-1.079L11.4 3a.7.7 0 0 1 1.198-.043L16.3 8.9a.7.7 0 0 1-.572 1.1Z"/><rect x="3" y="14" width="7" height="7" rx="1"/><circle cx="17.5" cy="17.5" r="3.5"/>',
    tent: '<path d="M3.5 21 14 3"/><path d="M20.5 21 10 3"/><path d="M15.5 21 12 15l-3.5 6"/><path d="M2 21h20"/>',
    "clipboard-check": '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
    "graduation-cap": '<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>',
    "arrow-right": '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    check: '<path d="M20 6 9 17l-5-5"/>' };
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ico = (n, cls) => `<svg class="me-ic${cls ? " " + cls : ""}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICON[n] || ""}</svg>`;
  const MONTH = ["қаңтар", "ақпан", "наурыз", "сәуір", "мамыр", "маусым", "шілде", "тамыз", "қыркүйек", "қазан", "қараша", "желтоқсан"];
  const dayName = (t, now) => { const a = dayKey(t), d = new Date(t); return a === dayKey(now) ? "бүгін" : a === dayKey(now - DAY) ? "кеше" : `${d.getDate()} ${MONTH[d.getMonth()]}`; };
  const color = (c) => (/^#[0-9a-f]{3,8}$/i.test(c || "") ? c : "");
  const style = (a) => (color(a.a) && color(a.a2) ? ` style="--a:${a.a};--a2:${a.a2}"` : "");
  const ls = (k) => { try { return root.localStorage.getItem(k); } catch (e) { return null; } };
  const src = typeof document !== "undefined" && document.currentScript ? document.currentScript.src : "";
  const ROOT = src ? src.replace(/assets\/js\/ao-wings-me\.js(\?.*)?$/, "") : "";
  const info = () => { const e = document.getElementById("me-info"); try { return obj(JSON.parse(e.textContent)); } catch (x) { return {}; } };
  API.local = (o) => read(ls, Object.assign({ catalog: root.AO_CATALOG, info: info() }, o || {}));

  // Сабақтың сегіз қанаты кішкентай кереге болып: көтерілгені боялған, соңындағы шеңбер - тест
  function marks(L) {
    const n = L.w.filter((k) => L.have.includes(k)).length, t = `${n} / ${L.have.length} қанат, ${L.done ? "тест тапсырылды" : "тест тапсырылмаған"}`;
    return `<span class="me-w" role="img" aria-label="${t}" title="${t}">${L.have.map((k) => `<i${L.w.includes(k) ? ' class="on"' : ""}></i>`).join("")}<b${L.done ? ' class="on"' : ""}></b></span>`;
  }
  API.marks = marks;

  function row(a, R) {
    const L = a.cur, facts = [`${a.done} / ${a.total} сабақ`], p = a.total ? Math.round(100 * a.done / a.total) : 0;
    if (a.wings) facts.push(`${a.wings} қанат`);
    if (a.houses) facts.push(`${a.houses} үй толық тігілді`);
    if (a.exam) facts.push(`емтихан ${a.exam.best}%`);
    const show = L && L.have.length, one = a.due && a.missHref === a.dueHref;   // екеуі бір бетте болса - бір сілтеме
    return `<li class="me-a"${style(a)}><span class="me-ai" aria-hidden="true"><svg viewBox="0 0 48 48" focusable="false">${a.icon}</svg></span>
      <div class="me-am"><h3><a href="${esc(ROOT + a.page)}">${esc(a.kk)}</a></h3>
        <p class="me-bar" role="img" aria-label="Сабақтардың ${p}%-ы өтілді"><i style="width:${p}%"></i></p><p class="me-f">${facts.join(" · ")}</p></div>
      <div class="me-an">${L ? `<p class="me-k">${L.kind === "begun" ? "Басталған сабақ" : "Келесі сабақ"}</p><p class="me-t">${esc(L.t)}</p>${show ? marks(L) : ""}` : `<p class="me-k">Барлық сабақ өтілді</p><p class="me-t">Білгеніңді карточкамен қайталап тұр</p>`}</div>
      <p class="me-go">${a.due ? `<a class="me-due" href="${esc(ROOT + a.dueHref)}">${ico("k")}${a.dueN} карточка${one && a.miss ? `, ${a.miss} сұрақ` : ""}</a>` : ""}${a.miss && !one ? `<a class="me-due" href="${esc(ROOT + a.missHref)}">${ico("clipboard-check")}${a.miss} сұрақты қайта шешу</a>` : ""}${L ? `<a class="btn ${a === R.first ? "gold" : "secondary"}" href="${esc(ROOT + L.href)}" aria-label="${L.kind === "begun" ? "Жалғастыру" : "Бастау"}: ${esc(L.t)}">${L.kind === "begun" ? "Жалғастыру" : "Бастау"}</a>` : ""}</p></li>`;
  }
  const TRY = { r: "сабағының мәтінін сызбасымен бірге оқып шық", f: "сабағының фильмін көр", a: "сабағының әңгімесін жолда тыңдап көр", c: "сабағының комиксін оқы: жиі қате төрт кадрда", t: "сабағының құралына өз дерегіңді салып көр", s: "сабағының жағдаятында шешімді өзің қабылда", g: "сабағының ойынын ойнап көр", k: "сабағының карточкаларын аударып көр" };
  /** Әлі өтілмеген бір формат және соны көрсететін нақты сабақ: {k, id, t, href} не null. */
  API.suggest = function (R) {
    const left = ["f", "c", "g", "k", "a", "s", "t", "r"].filter((k) => !R.tried.includes(k)), pool = [];
    R.started.concat(R.list).forEach((a) => { const h = own(R.info, a.id); if (h && a.rows) a.rows.forEach((L) => { if (own(h, L.id)) pool.push([L, a.cur && a.cur.id === L.id ? 0 : L.done ? 2 : 1]); }); });
    for (const k of left) {
      const L = pool.map((x, i) => [x[0], i, x[1]]).filter((x) => x[0].have.includes(k)).sort((x, y) => x[2] - y[2] || x[1] - y[1])[0];
      if (L) return { k, id: L[0].id, t: L[0].t, href: `${L[0].href}#${ANCHOR[k]}` };
    }
    return null;
  };
  const view = {
    academies(box, R) {
      const A = R.started.filter((a) => a.type !== "course");
      if (!A.length) {
        const h = (R.started.length || Object.keys(API.days(ls)).length) && box.querySelector(".me-start h3");
        if (h) h.textContent = "Тағы бір академия ашып көр: «Мәселеден бастау»";   // лекция оқып жүрген оқушыға бұл - бірінші сабақ емес
        return;
      }
      const wide = box.querySelector(".me-more[open]");
      R.first = A.find((a) => a.cur);
      const cut = A.length > 5 ? 4 : A.length, sum = [`${A.length} академия`, `${A.reduce((n, a) => n + a.done, 0)} сабақ`];
      if (R.wings) sum.push(`${R.wings} қанат`);
      box.querySelector("[data-me-sum]").textContent = sum.join(" · ");
      box.querySelector("[data-me-body]").innerHTML = `<ul class="me-as">${A.slice(0, cut).map((a) => row(a, R)).join("")}</ul>${cut < A.length ? `<details class="me-more"${wide ? " open" : ""}><summary>Тағы ${A.length - cut} академия</summary><ul class="me-as">${A.slice(cut).map((a) => row(a, R)).join("")}</ul></details>` : ""}
        <p class="me-all"><a href="${ROOT}academies.html">Барлық академия</a></p>`;
      box.classList.add("is-on");
    },
    wings(box, R) {
      if (!R.wings && !R.started.some((a) => a.type !== "course")) return;
      const max = Math.max(1, ...WINGS.map((k) => R.formats[k].n)), s = API.suggest(R);
      box.innerHTML = `<h2 id="me-wh">Менің сегіз қанатым</h2>${R.wings ? `<p class="me-note">Әр форматты неше сабақта соңына дейін өттің</p>
        <ul class="me-ch">${WINGS.map((k) => { const n = R.formats[k].n; return `<li class="${n ? "" : "is-0"}">${ico(k)}<b>${NAME[k]}</b><span class="me-cb" aria-hidden="true"><i style="width:${Math.round(100 * n / max)}%"></i></span><em>${n || "жоқ"}<span class="me-sr">${n ? " сабақ" : " әзірге"}</span></em></li>`; }).join("")}</ul>` : `<p class="me-note">Бірде-бір қанат әлі көтерілмеген: форматтың бірін соңына дейін өтсең, осы жерде көрінеді.</p>`}
        ${s ? `<p class="me-try">${ico(s.k)}<span>«${NAME[s.k]}» форматын әлі сынап көрмедің. <a href="${esc(ROOT + s.href)}">«${esc(s.t)}»</a> ${TRY[s.k]}.</span></p>` : R.tried.length === 8 && !R.houses ? `<p class="me-try">${ico("tent")}<span>Сегіз форматты да сынап көрдің. Енді бір сабақтың барлық қанатын көтеріп, тестін тапсыр: үй толық тігіледі.</span></p>` : ""}`;
      box.hidden = false;
    },
    recent(box, R) {
      if (!R.recent.length) return;
      box.innerHTML = `<h2 id="me-rh">Соңғы сабақтар</h2><ol class="me-rs">${R.recent.map((L) => `<li${style(L)}><a href="${esc(ROOT + L.href)}"><b>${esc(L.t)}</b><span>${esc(L.kk)}</span></a><p>${L.have.length && (L.w.length || own(obj(R.info[L.aid]), L.id)) ? marks(L) : `<span class="me-st">${L.done ? "өтілді" : "басталды"}</span>`}<time datetime="${dayKey(L.at)}">${dayName(L.at, R.now)}</time></p></li>`).join("")}</ol>`;
      box.hidden = false;
    },
  };
  API.render = function () {
    const boxes = document.querySelectorAll("[data-me]");
    if (!boxes.length || !root.AO_CATALOG) return null;
    const R = API.local();
    R.info = info();
    boxes.forEach((b) => { const f = view[b.getAttribute("data-me")]; if (f) f(b, R); });
    document.documentElement.classList.toggle("me-new", !R.started.length);
    document.documentElement.classList.toggle("me-back", R.started.length > 0);   // «Келесі қадам» кейін жүктеледі: орнын CSS алдын ала сақтайды
    return R;
  };
  API.icon = ico;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", API.render); else API.render();
  // басқа қойындыда сабақ өтілсе не «Артқа» басып қайтса, бет өзі жаңарады
  const again = () => document.dispatchEvent(new CustomEvent("ao17:me"));
  root.addEventListener("storage", (e) => { if (!e.key || /^ao17:/.test(e.key)) again(); });
  root.addEventListener("pageshow", (e) => { if (e.persisted) again(); });
  document.addEventListener("ao17:me", API.render);
})(typeof window !== "undefined" ? window : globalThis);
