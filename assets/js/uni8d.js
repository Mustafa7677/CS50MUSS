/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 8D университеті: SE (бағдарламалық инженерия) және IS (ақпараттық жүйелер) курстарының ортақ қозғалтқышы
   (tools/academy/uni_se.py, uni_is.py). Әр сабақтың «8D студиясы» бір ұғымды сегіз өлшеммен ашады:
   1D оқиға, 2D болжам, 3D көру (тышқанмен не саусақпен айналатын нағыз 3D сахна және жүгірткілер), 4D рөл (тапсырыс берушімен,
   тимлидпен диалог), 5D формула (тірі сандармен), 6D код, 7D есептер (бейімделетін 3 деңгей), 8D түсіндіру мен жады (аралықты қайталау).
   Курстың сабақтары бөлек файлда (assets/js/uni8d-se.js, uni8d-is.js): олар осы файлдан кейін жүктеліп, AO17Uni8D.register(...) шақырады.
   Қозғалтқыш - assets/js/career.js: ол курстың файлынан кейін жүктеліп, window.AO17SkillTools-тағы құралдарды (root, h) деп шақырады.
   Сыртқы кітапхана жоқ, желісіз жұмыс істейді. Дерек тек осы құрылғыда (localStorage, кілті беттің data-mk-key-інде). */
(function (G) {
  "use strict";

  // ================================================================ сандар
  const dec = (x, d) => {
    let s = Number(x).toFixed(d == null ? 2 : d);
    if (s.indexOf(".") >= 0) s = s.replace(/0+$/, "").replace(/\.$/, "");
    const [a, b] = s.replace("-", "").split(".");
    const g = a.length > 4 ? a.replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0") : a;   // «10 000» жол соңында бөлінбейді
    return (Number(x) < 0 && Number(s) !== 0 ? "−" : "") + g + (b ? "," + b : "");
  };
  const num = (v) => {
    const t = String(v == null ? "" : v).replace(/[\s  ]/g, "").replace("−", "-").replace(",", ".");
    return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : null;
  };
  // Оқушының жауабы: «11 қадам», «/27», «≈ 90,3», «50%» да сан. Бүтін жауапта «499.500» пен «1,000,000» мыңдық бөлгіш болуы мүмкін: екі оқылуы да қаралады
  function answers(raw, whole) {
    const t = String(raw == null ? "" : raw).trim().replace(/^[≈~=/]+\s*/, "").replace(/\s*(?:%|\p{L}[\p{L}\s.-]*)$/u, "").replace(/\s/g, ""), v = num(t);
    const out = v == null ? [] : [v];
    if (whole && /^\d{1,3}([.,]\d{3})+$/.test(t)) out.push(Number(t.replace(/[.,]/g, "")));
    return out;
  }
  const noNum = (raw) => (String(raw || "").trim() ? "Тек санмен жаз, мысалы 12 не 0,75." : "Сан енгіз.");
  // дұрыс жауап өз көлеміне лайық дәлдікпен жазылады: 115,4 (115,448 емес), бірақ 0,813
  const near = (a, whole) => dec(a, whole ? 0 : Math.abs(a) >= 100 ? 1 : Math.abs(a) >= 10 ? 2 : 3);
  // сайттың ортақ сілтеме түсі құралдың қараңғы фонында оқылмайды: астын сызу қалады, түсі мәтіндікі болады
  const plain = (el) => el.querySelectorAll("a").forEach((a) => { a.style.color = "inherit"; });
  const dmy = (d) => String(d || "").replace(/^(\d{4})-(\d\d)-(\d\d)$/, "$3.$2.$1");
  // Enter - сол жолдың «Тексеру» батырмасы
  const onEnter = (inp, btn) => inp.addEventListener("keydown", (e) => { if (e.key === "Enter" && !btn.disabled) { e.preventDefault(); btn.click(); } });
  // жауап дұрыс па: tol - салыстырмалы қателік, abs - абсолют шек (бүтін жауапта abs: 0.01: дөңгелектелмеген «6,5 спринт» қабылданбайды)
  const close = (a, b, tol, abs) => a != null && Math.abs(a - b) <= Math.max((tol || 0) * Math.abs(b), abs == null ? 1e-6 : abs);
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const pick = (R, arr) => arr[Math.floor(R() * arr.length)];
  const int = (R, a, b) => a + Math.floor(R() * (b - a + 1));
  const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  const addDays = (iso, n) => { const d = new Date(iso + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

  // ================================================================ аралықты қайталау (Лейтнер) және бейімделу
  const INTERVAL = [0, 1, 3, 7, 14, 30];
  function srsAnswer(card, ok, day) {
    const box = ok ? Math.min(5, (card.box || 1) + 1) : 1;
    return { box, due: addDays(day, ok ? INTERVAL[box] : 1), n: (card.n || 0) + 1 };
  }
  const srsDue = (srs, day) => Object.keys(srs || {}).filter((k) => (srs[k].due || "") <= day).sort();
  // Құрылғыдағы жазба бүлінсе де студия мен карталар ашылады: қате түрдегі мән алынып тасталады
  const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
  const cards = (srs) => Object.fromEntries(Object.entries(isObj(srs) ? srs : {}).filter(([, c]) => isObj(c) && [1, 2, 3, 4, 5].includes(c.box) && /^\d{4}-\d\d-\d\d$/.test(c.due) && !isNaN(Date.parse(c.due))));
  const whole = (v, lo, hi, d) => (Number.isInteger(v) && v >= lo && v <= hi ? v : d);
  function adapt(st, ok) {
    const s = Object.assign({ lvl: 1, streak: 0, top: 0 }, st);
    if (ok) {
      s.streak++;
      if (s.lvl === 3) s.top = 1;
      if (s.streak >= 2 && s.lvl < 3) { s.lvl++; s.streak = 0; }
    } else { s.streak = 0; s.lvl = Math.max(1, s.lvl - 1); }
    return s;
  }

  // ================================================================ кішкентай 3D: проекция, жүзелердің тереңдігі бойынша сұрыптау
  // Әлемнің координаттары: x оңға, y жоғары, z бізге қарай. Камера target нүктесін yaw (тік ось) пен pitch (көлденең ось) бұрышымен айналады.
  function hexRgb(c) {
    const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(c || "").trim());
    if (!m) return [109, 40, 217];
    let h = m[1]; if (h.length === 3) h = h.split("").map((x) => x + x).join("");
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  }
  const rgba = (c, k, a) => { const [r, g, b] = hexRgb(c); const f = (v) => Math.max(0, Math.min(255, Math.round(v * k))); return `rgba(${f(r)},${f(g)},${f(b)},${a == null ? 1 : a})`; };
  function scene() {
    const prims = [];
    return {
      prims,
      // қорап: орталығы табанында (x, z), биіктігі y-тен жоғары
      box(x, y, z, w, hgt, d, col, o) { prims.push({ t: "box", x, y, z, w, h: Math.max(0.001, hgt), d, col, o: o || {} }); },
      line(a, b, col, w, dash) { prims.push({ t: "line", a, b, col, w: w || 1.5, dash }); },
      dot(p, r, col) { prims.push({ t: "dot", p, r: r || 4, col }); },
      text(p, txt, col, o) { prims.push({ t: "text", p, txt, col, o: o || {} }); },
      // сахнаның тақырыбы: айналдырғанда да, жүгірткіні шетіне жеткізгенде де орнынан қозғалмайды
      hud(txt, col) { prims.push({ t: "hud", p: [0, 0, 0], txt, col }); },
    };
  }
  function camera(cam, W, H) {
    const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), T = cam.target || [0, 0, 0];
    const F = cam.dist || 16, S = (cam.zoom || 1) * Math.min(W / 13, H / 11);   // телефонда сахнаның бұрыштары да сыяды
    return (p) => {
      const x0 = p[0] - T[0], y0 = p[1] - T[1], z0 = p[2] - T[2];
      const x1 = x0 * cy + z0 * sy, z1 = -x0 * sy + z0 * cy;
      const y2 = y0 * cp - z1 * sp, z2 = y0 * sp + z1 * cp;
      const k = F / (F - z2);
      return [W / 2 + x1 * k * S, H * 0.56 - y2 * k * S, z2];
    };
  }
  function render(ctx, W, H, sc, cam, C) {
    const pr = camera(cam, W, H), items = [], say = (txt, x, y, color, align, bold) => label(ctx, txt, x, y, color, align, bold, W, H, C.bg);
    let row = 0;
    sc.prims.forEach((q) => {
      if (q.t === "box") {
        const { x, y, z, w, h, d } = q, x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, y1 = y + h;
        const V = [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]].map(pr);
        const faces = [[4, 5, 6, 7, 1.12], [3, 2, 6, 7, 0.92], [0, 1, 5, 4, 0.78], [1, 2, 6, 5, 0.84], [0, 3, 7, 4, 0.7], [0, 1, 2, 3, 0.55]];
        faces.forEach((f) => {
          const P = f.slice(0, 4).map((i) => V[i]);
          const area = (P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[2][0] - P[0][0]) * (P[1][1] - P[0][1]);
          if (Math.abs(area) < 0.01) return;
          items.push({ z: P.reduce((s, v) => s + v[2], 0) / 4, draw: () => {
            ctx.beginPath(); P.forEach((v, i) => (i ? ctx.lineTo(v[0], v[1]) : ctx.moveTo(v[0], v[1]))); ctx.closePath();
            ctx.fillStyle = rgba(q.col, f[4], q.o.alpha == null ? 0.92 : q.o.alpha); ctx.fill();
            ctx.strokeStyle = rgba(q.col, 0.5, 0.55); ctx.lineWidth = 0.8; ctx.stroke();
          } });
        });
        if (q.o.label != null) { const c = pr([x, y1 + 0.25, z]); items.push({ z: c[2] + 50, draw: () => say(q.o.label, c[0], c[1], C.fg, "center") }); }
      } else if (q.t === "line") {
        const a = pr(q.a), b = pr(q.b);
        items.push({ z: (a[2] + b[2]) / 2 - 0.01, draw: () => { ctx.beginPath(); ctx.setLineDash(q.dash || []); ctx.strokeStyle = q.col; ctx.lineWidth = q.w; ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.setLineDash([]); } });
      } else if (q.t === "dot") {
        const a = pr(q.p);
        items.push({ z: a[2], draw: () => { ctx.beginPath(); ctx.fillStyle = q.col; ctx.arc(a[0], a[1], q.r * (16 / (16 - a[2])), 0, 2 * Math.PI); ctx.fill(); } });
      } else if (q.t === "text") {
        const a = pr(q.p);
        items.push({ z: a[2] + 100, draw: () => say(q.txt, a[0], a[1], q.col || C.fg, q.o.align || "center", q.o.bold) });
      } else if (q.t === "hud") {
        const y = 22 + 18 * row++;
        items.push({ z: 1e6, draw: () => say(q.txt, W / 2, y, q.col || C.fg, "center", 14) });
      }
    });
    items.sort((m, n) => m.z - n.z).forEach((it) => it.draw());
  }
  // жазу сахнаның шетінен шықпайды, ал астындағы кубик пен сызықтан жиегі ажыратады
  function label(ctx, txt, x, y, color, align, bold, W, H, bg) {
    ctx.font = `${bold ? "700 " : ""}${bold > 1 ? bold : 12}px Inter, system-ui, sans-serif`; ctx.textAlign = align || "left";
    const w = ctx.measureText(txt).width, half = align === "center" ? w / 2 : 0, rest = w - half;
    if (w + 8 < W) x = Math.max(half + 4, Math.min(W - rest - 4, x));
    y = Math.max(14, Math.min(H - 6, y));
    ctx.lineWidth = 4; ctx.lineJoin = "round"; ctx.strokeStyle = bg; ctx.strokeText(txt, x, y);
    ctx.fillStyle = color; ctx.fillText(txt, x, y);
  }
  function fit(cv) {
    const dpr = Math.min(2, G.devicePixelRatio || 1), W = Math.max(260, cv.clientWidth || 600), H = Number(cv.dataset.h) || 280;
    if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.height = H + "px"; }
    const ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    return { ctx, W, H };
  }
  function colors(el, cv) {
    const cs = getComputedStyle(el), hex = (k, d) => { const v = cs.getPropertyValue(k).trim(); return /^#[0-9a-f]{6}$/i.test(v) ? v : d; };
    const a2 = cs.getPropertyValue("--a2").trim(), a1 = cs.getPropertyValue("--a").trim();
    return { fg: cs.color || "#222", bg: getComputedStyle(cv).backgroundColor, okT: hex("--ok", "#16a34a"), badT: hex("--bad", "#dc2626"), a: /^#/.test(a2) ? a2 : "#0369a1", a1: /^#/.test(a1) ? a1 : "#7dd3fc", mute: "rgba(127,127,127,.5)",
      ok: "#16a34a", bad: "#dc2626", warn: "#d97706", gray: "#94a3b8" };
  }
  // еден: тор сызықтары
  function floor(S, n, step, C) {
    const m = n * step;
    for (let i = -n; i <= n; i++) { S.line([i * step, 0, -m], [i * step, 0, m], C.mute, 0.6); S.line([-m, 0, i * step], [m, 0, i * step], C.mute, 0.6); }
  }

  // ================================================================ курстарды тіркеу
  const DIMS = [["Оқиға", "story"], ["Болжам", "predict"], ["3D көру", "see"], ["Рөл", "role"], ["Формула", "formula"], ["Код", "code"], ["Есептер", "real"], ["Түсіндіру және жады", "teach"]];
  const COURSES = {};
  const TOOLS = G.AO17SkillTools = G.AO17SkillTools || {};

  function octagon(done, opts) {
    const o = opts || {}, R = 46, r = 26, c = 50;
    const seg = DIMS.map((d, i) => {
      const a0 = -Math.PI / 2 - Math.PI / 8 + i * Math.PI / 4, a1 = a0 + Math.PI / 4;
      const pt = (rad, a) => `${(c + rad * Math.cos(a)).toFixed(1)},${(c + rad * Math.sin(a)).toFixed(1)}`;
      const poly = `<polygon class="w8-seg${done[i] ? " is-on" : ""}" points="${pt(R, a0)} ${pt(R, a1)} ${pt(r, a1)} ${pt(r, a0)}"></polygon>`;
      return o.link ? `<a href="#${o.link}-d${i + 1}" aria-label="${i + 1}D: ${d[0]}${done[i] ? ", орындалды" : ""}">${poly}</a>` : poly;
    }).join("");
    const n = done.filter(Boolean).length;
    return `<svg class="w8-oct" viewBox="0 0 100 100" role="${o.link ? "group" : "img"}" aria-label="8D: ${n} / 8 өлшем">${seg}<text aria-hidden="true" x="50" y="55" text-anchor="middle" class="w8-oct-n">${n}D</text></svg>`;
  }
  const reduce = () => G.matchMedia && G.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function gen(course, id, level, seed) {
    const C0 = COURSES[course], arr = C0 && C0.gen[id];
    if (!arr) return null;
    const lv = Math.max(1, Math.min(3, Math.round(level) || 1));
    const g = arr[lv - 1](rng(seed >>> 0));
    return Object.assign({ level: lv }, g);
  }

  function studio(course, key) {
    return function (root, h) {
      const CO = COURSES[course], L = CO.lessons[key], id = L.id, D = h.DATA || {}, esc = h.esc;
      const obj = (k) => { const v = h.get(k, {}); return isObj(v) ? v : {}; };
      const save = (k, sub, v) => { const o = obj(k); o[sub] = v; h.put(k, o); };
      const dims = () => { const a = obj("d8")[id]; return Array.isArray(a) && a.length === 8 ? a.map(Boolean) : [0, 0, 0, 0, 0, 0, 0, 0].map(Boolean); };
      const p = {}; L.params.forEach((q) => { p[q.k] = q.v; });
      const saved = obj("params")[id]; if (saved) L.params.forEach((q) => { const v = saved[q.k]; if (typeof v === "number" && v >= q.min && v <= q.max && Number.isInteger((v - q.min) / q.step)) p[q.k] = v; });
      const P0 = `u8-${id}`, pr = D.predict || { q: "", opts: [], ok: 0, why: "" }, ro = D.role || { who: "", say: "", opts: [], ok: 0, fb: [] };
      const fmtv = (q) => (q.fmt ? q.fmt(p[q.k]) : q.step < 1 ? dec(p[q.k], q.step < 0.1 ? 2 : 1) : dec(p[q.k], 0));
      // Қадамы көп жүгірткіні телефонда саусақпен дәл қою қиын: жанында бір қадамдық − және + батырмалары тұрады
      const sliders = L.params.map((q) => {
        const inp = `<input type="range" id="${P0}-${q.k}" name="${q.k}" min="${q.min}" max="${q.max}" step="${q.step}" value="${p[q.k]}">`, fine = (q.max - q.min) / q.step > 50;
        const btn = (d, s, w) => `<button type="button" class="btn secondary" data-st="${d}" data-k="${q.k}" aria-label="${esc(q.t)}: ${w}">${s}</button>`;
        return `<div class="w8-sl"><label for="${P0}-${q.k}">${esc(q.t)}: <b data-v="${q.k}"></b> ${esc(q.u || "")}</label>${fine ? `<div class="u8-rot">${btn(-1, "−", "бір қадам кеміту")}${inp}${btn(1, "+", "бір қадам арттыру")}</div>` : inp}</div>`;
      }).join("");
      const codeOrder = L.code.opts.map((_, i) => (i + (parseInt(id.replace(/\D/g, ""), 10) || 0)) % L.code.opts.length);
      const card = (n, body) => `<section class="w8-d" id="${P0}-d${n}" data-d="${n}" aria-labelledby="${P0}-h${n}"><h3 id="${P0}-h${n}"><span class="w8-dn">${n}D</span> ${esc(DIMS[n - 1][0])} <span class="w8-ok" data-ok="${n}" aria-hidden="true"></span></h3>${body}</section>`;
      root.innerHTML = `<div class="w8 u8">
        <div class="w8-head"><div data-oct></div><div><p class="w8-n" data-count aria-live="polite"></p><p class="w8-tip">Бір ұғым - сегіз өлшем. Әр өлшем орындалғанда сегізбұрыштың бір бөлігі жанады. Ретімен жүр: алдымен болжа, сосын 3D-де өзің басқарып көр, тапсырыс берушімен сөйлес, формуланы есепте, кодты толықтыр, есептер шығар, ал соңында досыңа түсіндір.</p></div></div>
        ${card(1, `<div class="w8-story">${D.story || ""}</div><p><button type="button" class="btn gold" data-accept>Миссияны қабылдаймын</button></p>`)}
        ${card(2, `<fieldset class="w8-pred"><legend>${esc(pr.q)}</legend>${pr.opts.map((o, i) => `<label class="mk-opt"><input type="radio" name="${P0}-pr" value="${i}"> <span>${esc(o)}</span></label>`).join("")}</fieldset>
          <p><button type="button" class="btn secondary" data-predict>Болжамымды бекітемін</button></p><p class="w8-why" data-why aria-live="polite" hidden></p>`)}
        ${card(3, `<p class="w8-goal"><b>Мақсат:</b> ${esc(D.goal || "")} <span data-goal aria-live="polite"></span></p>
          <p class="w8-lock" data-lock>Жүгірткілер 2D-де болжам жасаған соң ашылады: сонда нәтижені өз ойыңмен салыстырасың.</p>
          <div class="u8-stage"><canvas class="w8-cv u8-cv" height="${L.h || 280}" data-h="${L.h || 280}" tabindex="0" role="img" aria-label="${esc(D.see || "3D сахна")}. Айналдыру: тышқанмен не саусақпен сүйре не көрсеткі пернелерін бас."></canvas>
          <p class="u8-rot"><button type="button" class="btn secondary" data-rot="-1" aria-label="Солға айналдыру">⟲</button> <button type="button" class="btn secondary" data-rot="1" aria-label="Оңға айналдыру">⟳</button> <button type="button" class="btn secondary" data-tilt aria-label="Жоғарыдан / қырынан: көру бұрышын ауыстыру">Жоғарыдан / қырынан</button> <span class="w8-note">3D сахнаны сүйреп айналдыр.</span></p></div>
          <p class="w8-read" data-read aria-live="polite"></p>
          <div class="w8-sls">${sliders}</div>
          <p class="w8-goal" data-tr hidden></p>`)}
        ${card(4, `<div class="u8-chat"><p class="u8-who">${esc(ro.who)}</p><p class="u8-say">${esc(ro.say)}</p></div>
          <fieldset class="w8-pred"><legend>Сен не дейсің?</legend>${ro.opts.map((o, i) => `<label class="mk-opt"><input type="radio" name="${P0}-ro" value="${i}"> <span>${esc(o)}</span></label>`).join("")}</fieldset>
          <p><button type="button" class="btn secondary" data-role>Жауап беремін</button></p><p class="w8-why" data-rfb hidden></p>`)}
        ${card(5, `<p class="w8-f" data-fshow></p><label class="mk-f w8-in"><span>${esc(L.formula.ask)}${L.formula.u ? ", " + esc(L.formula.u) : ""}</span><input name="fa" inputmode="decimal" autocomplete="off"></label>
          <p><button type="button" class="btn secondary" data-fcheck>Тексеру</button> <span class="w8-msg" data-fmsg aria-live="polite"></span></p>
          <p class="w8-note">Сандар 3D-дегі жүгірткілерден алынады: жүгірткіні жылжытсаң, есеп те өзгереді.</p>`)}
        ${card(6, `<p>${esc(L.code.task || "Бос орынға дұрыс өрнекті таңда да, кодты іске қос: нәтиже 3D модельмен бірдей шығуы керек.")}</p>
          <pre class="w8-code"><code>${esc(L.code.pre)}<select name="code" aria-label="Бос орынға өрнек"><option value="">___</option>${codeOrder.map((i) => `<option value="${i}">${esc(L.code.opts[i][0])}</option>`).join("")}</select>${esc(L.code.post)}</code></pre>
          <p><button type="button" class="btn secondary" data-run>Кодты іске қосу</button></p><div class="w8-out" data-cout aria-live="polite"></div>`)}
        ${card(7, `<p>${esc(D.real || "")}</p><div class="w8-real" data-real></div>`)}
        ${card(8, `<p>${esc(D.teach || "")}</p><p class="w8-note">Кемінде 30 сөз жаз және осы терминдердің кемінде екеуін қолдан: ${(D.terms || []).map((x) => `<b>${esc(x[0])}</b>`).join(", ")}. Мәтін тек осы құрылғыда сақталады.</p>
          <label class="mk-f"><span>Досыңа түсіндіргендей жаз</span><textarea name="teach" rows="5"></textarea></label>
          <p><button type="button" class="btn gold" data-teach>Түсіндірмені тексеру</button> <span class="w8-msg" data-tmsg aria-live="polite"></span></p>`)}
      </div>`;

      const $ = (s) => root.querySelector(s);
      root.querySelectorAll(".w8-sl .u8-rot").forEach((x) => { x.style.flexWrap = "nowrap"; });
      root.querySelectorAll(".w8-sls input").forEach((x) => { x.style.margin = "0"; });
      // телефонда бос орын экраннан тыс қалмайды: жол бүктеледі, ал бетке қосылатын «Көшіру» батырмасына жоғарыдан орын бар
      Object.assign($(".w8-code").style, { whiteSpace: "pre-wrap", overflowWrap: "anywhere", paddingTop: "46px" });
      Object.assign($(".w8-code code").style, { whiteSpace: "inherit", overflowWrap: "inherit" });
      const setDim = (n) => { const a = dims(); if (a[n - 1]) return; a[n - 1] = true; save("d8", id, a); paint(); };
      function paint() {
        const a = dims();
        $("[data-oct]").innerHTML = octagon(a, { link: P0 });
        const n = a.filter(Boolean).length;
        $("[data-count]").textContent = n === 8 ? "8D толық: сегіз өлшемнің бәрі орындалды ✓" : `${n} / 8 өлшем орындалды`;
        root.querySelectorAll("[data-ok]").forEach((el) => { const on = a[+el.getAttribute("data-ok") - 1]; el.textContent = on ? "✓" : ""; el.closest(".w8-d").classList.toggle("is-on", !!on); });
      }

      // 1D
      $("[data-accept]").addEventListener("click", () => setDim(1));

      // 2D: болжамнан кейін 3D ашылады
      const lock = (on) => { root.querySelectorAll(".w8-sls input, .w8-sls button").forEach((i) => { i.disabled = on; }); $("[data-lock]").hidden = !on; };
      const prSaved = whole(obj("pred")[id], 0, pr.opts.length - 1, null);
      const showWhy = (i) => { const w = $("[data-why]"); w.hidden = false; w.textContent = (+i === pr.ok ? "Дұрыс болжадың. " : "Болжамың басқа еді, бұл қалыпты: енді 3D-де өзің көр. ") + pr.why; };
      if (prSaved != null) { const r = root.querySelector(`input[name="${P0}-pr"][value="${prSaved}"]`); if (r) r.checked = true; showWhy(prSaved); lock(false); } else lock(true);
      $("[data-predict]").addEventListener("click", () => {
        const c = root.querySelector(`input[name="${P0}-pr"]:checked`);
        if (!c) { const w = $("[data-why]"); w.hidden = false; w.textContent = "Алдымен бір нұсқаны таңда."; return; }
        save("pred", id, +c.value); showWhy(c.value); lock(false); setDim(2);
      });

      // 3D: сахна, камера, жүгірткілер, мақсат
      const cv = $("canvas"), cam = Object.assign({ yaw: -0.6, pitch: 0.42, dist: 18, zoom: 1, target: [0, 1.5, 0] }, L.cam || {});
      let raf = 0, visible = true, spin = !reduce(), t0 = performance.now(), lastRead = 0;
      const frame = (now) => {
        raf = 0;
        if (spin) cam.yaw += 0.0025;
        const { ctx, W, H } = fit(cv), Cc = colors(root, cv), S = scene();
        L.draw3d.call(L, S, p, (now - t0) / 1000, Cc, floor);
        render(ctx, W, H, S, cam, Cc);
        if (spin && visible && !document.hidden) raf = requestAnimationFrame(frame);
      };
      const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
      if ("IntersectionObserver" in G) new IntersectionObserver((es) => { visible = es.some((e) => e.isIntersecting); if (visible) kick(); }).observe(cv);
      document.addEventListener("visibilitychange", kick);
      G.addEventListener("resize", kick);
      let drag = null;
      cv.addEventListener("pointerdown", (e) => { drag = [e.clientX, e.clientY]; spin = false; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* */ } });
      cv.addEventListener("pointermove", (e) => {
        if (!drag) return;
        cam.yaw += (e.clientX - drag[0]) * 0.01; cam.pitch = Math.max(-0.2, Math.min(1.45, cam.pitch + (e.clientY - drag[1]) * 0.008));
        drag = [e.clientX, e.clientY]; kick();
      });
      const endDrag = () => { drag = null; };
      cv.addEventListener("pointerup", endDrag); cv.addEventListener("pointercancel", endDrag);
      cv.addEventListener("keydown", (e) => {
        const k = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08] }[e.key];
        if (!k) return; e.preventDefault(); spin = false; cam.yaw += k[0]; cam.pitch = Math.max(-0.2, Math.min(1.45, cam.pitch + k[1])); kick();
      });
      root.querySelectorAll("[data-rot]").forEach((b) => b.addEventListener("click", () => { spin = false; cam.yaw += 0.35 * +b.getAttribute("data-rot"); kick(); }));
      $("[data-tilt]").addEventListener("click", () => { spin = false; cam.pitch = cam.pitch > 1 ? 0.42 : 1.4; kick(); });
      // «Сынап көр» (құрал конфигінің tries өрісі) жүгірткі тұрған соң тексеріледі: сүйреп не пернемен басып өткен мән саналмайды.
      // Толық тізім студияның астында қалады, сондықтан кезектегі сынақ пен жаңа ғана орындалғанының түйіні жүгірткілердің қасында да тұрады
      const tried = L.tries ? h.tries(root, key, L.tries) : null, box = tried && root.nextElementSibling;
      let was = null;
      const nextTry = () => {
        const li = [...box.querySelectorAll("li")], on = li.map((x) => x.classList.contains("is-ok")), i = on.indexOf(false), el = $("[data-tr]");
        if (was && was.join() === on.join()) return;
        const fresh = was ? li.filter((x, j) => on[j] && !was[j]) : [];
        was = on; el.hidden = false;
        el.innerHTML = `${fresh.map((x) => `<b>${li.indexOf(x) + 1}-сынақ орындалды ✓</b> ${x.querySelector("small").innerHTML}<br>`).join("")}${i < 0 ? `Сынақтың бәрін орындадың: түйіндері студияның астындағы <a href="#${P0}-try">«Сынап көр»</a> тізімінде.` : `<b>${i + 1}-сынақ:</b> ${li[i].querySelector("span").innerHTML} <a href="#${P0}-try">Бәрі:\u00a0${on.filter(Boolean).length}\u00a0/\u00a0${li.length}</a>`}`;
        plain(el);
      };
      if (box) {
        box.id = `${P0}-try`; box.style.scrollMarginTop = "80px"; nextTry();
        new MutationObserver(nextTry).observe(box, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
      }
      const readOut = () => { $("[data-read]").textContent = L.read.call(L, p); lastRead = Date.now(); };
      const update = (fromUser) => {
        L.params.forEach((q) => {
          const v = fmtv(q); $(`[data-v="${q.k}"]`).textContent = v;
          $(`.w8-sls input[name="${q.k}"]`).setAttribute("aria-valuetext", q.u ? `${v} ${q.u}` : v);
        });
        clearTimeout(update.tm);
        if (!fromUser || Date.now() - lastRead > 400) readOut(); else update.tm = setTimeout(readOut, 420);
        $("[data-goal]").textContent = L.goal.call(L, p) ? " Мақсатқа жеттің ✓" : "";
        $("[data-fshow]").textContent = L.formula.show.call(L, p);
        if (fromUser) {
          const o = obj("params"); o[id] = Object.assign({}, p); h.put("params", o);
          $("[data-fmsg]").textContent = "";                       // ескі санның жауабы жаңа санға жүрмейді
          if ($("[data-cout] table")) run(false);
        }
        kick();
      };
      let rest = 0;
      const settled = () => {
        clearTimeout(rest); rest = 0;
        if (L.goal.call(L, p)) setDim(3);
        if (tried) tried({ ...p });
      };
      const settle = () => { clearTimeout(rest); rest = setTimeout(settled, 600); };   // «+» батырмасын не пернені қатар-қатар басқанда жолдағы мәндер саналмайды
      G.addEventListener("pagehide", () => { if (rest) settled(); }, true);
      root.querySelectorAll(".w8-sls input").forEach((inp) => {
        inp.addEventListener("input", () => { p[inp.name] = Number(inp.value); update(true); });
        inp.addEventListener("change", settle);
      });
      root.querySelectorAll("[data-st]").forEach((b) => b.addEventListener("click", () => {
        const inp = $(`.w8-sls input[name="${b.dataset.k}"]`);
        if (b.dataset.st > 0) inp.stepUp(); else inp.stepDown();
        ["input", "change"].forEach((x) => inp.dispatchEvent(new Event(x, { bubbles: true })));
      }));

      // 4D рөл: диалог
      $("[data-role]").addEventListener("click", () => {
        const c = root.querySelector(`input[name="${P0}-ro"]:checked`), w = $("[data-rfb]");
        w.hidden = false;
        if (!c) { w.textContent = "Алдымен бір жауапты таңда."; return; }
        const i = +c.value, ok = i === ro.ok;
        w.textContent = (ok ? "Кәсіби жауап ✓ " : "Бұл жауап қиындық тудырады. ") + ((ro.fb || [])[i] || "");
        w.classList.toggle("u8-good", ok);
        if (ok) setDim(4);
      });

      // 5D формула
      $("[data-fcheck]").addEventListener("click", () => {
        const F = L.formula, raw = $('[name="fa"]').value, vs = answers(raw, !F.tol), a = F.ans.call(L, p), m = $("[data-fmsg]");
        if (!vs.length) { m.textContent = noNum(raw); return; }
        if (vs.some((v) => close(v, a, F.tol, F.abs))) { m.textContent = `Дұрыс: ${near(a, !F.tol)}${F.u ? " " + F.u : ""} ✓`; setDim(5); return; }
        // жиі қате: формуланың бір бөлігі ұмытылса, қай бөлігі екенін айтамыз
        const slip = (F.slips ? F.slips.call(L, p) : []).find(([x]) => isFinite(x) && vs.some((v) => close(v, x, F.tol ? 0.004 : 0, 0.006)));
        m.textContent = "Әлі емес. " + (slip ? slip[1] : "Формуладағы сандарды қайта қойып көр, бөлшектеу мен дөңгелектеуге назар аудар.");
      });
      onEnter($('[name="fa"]'), $("[data-fcheck]"));

      // 6D код
      function run(user) {
        const s = root.querySelector('[name="code"]').value, out = $("[data-cout]");
        if (s === "") { out.textContent = "Алдымен бос орынға өрнек таңда."; return; }
        const mine = L.code.probe.call(L, p, L.code.opts[+s][1]), want = L.code.probe.call(L, p, L.code.opts[0][1]);
        const ok = +s === 0, show = (v) => (typeof v === "number" ? (isFinite(v) ? dec(v, 4) : "шексіз") : String(v));
        out.innerHTML = `<table class="mk-tab"><thead><tr><th>Шама</th><th>Сенің кодың</th><th>3D модель</th></tr></thead><tbody>${mine.map((r, i) => `<tr><td>${esc(r[0])}</td><td>${esc(show(r[1]))}</td><td>${esc(show(want[i][1]))}</td></tr>`).join("")}</tbody></table>
          <p class="${ok ? "w8-good" : "w8-bad"}">${ok ? "Код модельмен бірдей нәтиже берді ✓" : "Нәтиже модельден өзгеше: формуланы 5D-мен салыстырып, басқа өрнекті байқап көр."}</p>${ok && L.code.why ? `<p class="w8-note">${esc(L.code.why)}</p>` : ""}`;
        if (ok && user) setDim(6);
      }
      $("[data-run]").addEventListener("click", () => run(true));
      $('[name="code"]').addEventListener("change", () => { $("[data-cout]").textContent = ""; });

      // 7D бейімделетін есептер
      const realBox = $("[data-real]");
      function realRender(e) {
        const r0 = obj("real")[id] || {}, st = { lvl: whole(r0.lvl, 1, 3, 1), streak: whole(r0.streak, 0, 1e6, 0), top: whole(r0.top, 0, 1, 0), seed: whole(r0.seed, 0, 4294967295, 1 + Math.floor(Math.random() * 1e6)), miss: whole(r0.miss, 0, 1, 0) };
        const g = gen(course, id, st.lvl, st.seed);
        realBox.innerHTML = `<p class="w8-lvl">Деңгей ${g.level} / 3 ${"●".repeat(g.level)}${"○".repeat(3 - g.level)} · дұрыс жауаптар сериясы: ${st.streak}</p>
          <p class="w8-q" data-seed="${st.seed}" data-level="${g.level}">${esc(g.q)}</p>
          <label class="mk-f w8-in"><span>Жауап${g.u ? ", " + esc(g.u) : ""}</span><input name="ra" inputmode="decimal" autocomplete="off"></label>
          <p><button type="button" class="btn secondary" data-rcheck>Тексеру</button> <span class="w8-msg" data-rmsg aria-live="polite"></span></p><p class="w8-how" data-how hidden></p>`;
        save("real", id, st);
        const inp = realBox.querySelector('[name="ra"]'), chk = realBox.querySelector("[data-rcheck]");
        onEnter(inp, chk);
        if (e) inp.focus();
        let last = null;
        chk.addEventListener("click", () => {
          const vs = answers(inp.value, !g.tol), m = realBox.querySelector("[data-rmsg]"), how = realBox.querySelector("[data-how]");
          if (!vs.length) { m.textContent = noNum(inp.value); return; }
          const ok = vs.some((v) => close(v, g.ans, g.tol, g.abs));
          if (!ok && last === vs[0]) return;   // батырма екі рет басылып кетсе, екінші мүмкіндік жанбайды
          last = vs[0];
          if (!ok && !st.miss) { st.miss = 1; save("real", id, st); m.textContent = !g.tol && vs.some((v) => v % 1 && Math.abs(v - g.ans) < 1) ? "Жақындадың: мұнда жауап бүтін сан, қай жаққа дөңгелектейтініңді ойла." : "Әлі емес. Тағы бір байқап көр: шартты қайта оқы, бірліктерді тексер."; return; }
          const ns = adapt(st, ok); ns.seed = 1 + Math.floor(Math.random() * 1e6); ns.miss = 0;
          save("real", id, ns);
          how.hidden = false; how.textContent = "Шешімі: " + g.how;
          m.textContent = ok ? (ns.lvl > st.lvl ? "Дұрыс ✓ Келесі деңгейге өттің." : "Дұрыс ✓") : "Бұл жолы шықпады: шешімін оқы. " + (ns.lvl < st.lvl ? "Деңгей бір саты төмендеді: екі дұрыс жауап оны қайтарады." : "Осы деңгейде тағы бір есеп шығар.");
          if (ns.top) setDim(7);
          const next = document.createElement("button"); next.type = "button"; next.className = "btn secondary"; next.textContent = "Келесі есеп"; next.setAttribute("data-rnext", "");
          next.addEventListener("click", realRender); m.after(" ", next);
          chk.disabled = true; inp.disabled = true; next.focus({ preventScroll: true });
        });
      }
      realRender();

      // 8D түсіндіру және жады
      const ta = root.querySelector('[name="teach"]'), tSaved = obj("teach")[id];
      if (typeof tSaved === "string") ta.value = tSaved;
      ta.addEventListener("input", () => save("teach", id, ta.value));   // «Тексеру» басылмай бет жабылса да мәтін жоғалмайды
      $("[data-teach]").addEventListener("click", () => {
        const txt = ta.value, w = h.words(txt), low = txt.toLowerCase(), m = $("[data-tmsg]");
        const used = (D.terms || []).filter((x) => x.slice(1).some((stem) => low.indexOf(stem) >= 0)).map((x) => x[0]);
        save("teach", id, txt);
        if (w < 30 || used.length < 2) { m.textContent = `Әзірге ${w} сөз, терминдер: ${used.length ? used.join(", ") : "жоқ"}. Кемінде 30 сөз және 2 термин керек.`; return; }
        const srs = cards(obj("srs"));
        if (!srs[id]) { srs[id] = { box: 1, due: addDays(today(), 1), n: 0 }; h.put("srs", srs); }
        m.textContent = `Түсіндірмең сақталды: ${w} сөз, терминдер: ${used.join(", ")} ✓ Ұғым 8D жадына қосылды: курс бетінде ${srs[id].due > today() ? `${dmy(srs[id].due)} күні` : "бүгін"} қайталайсың.`;
        setDim(8);
      });

      paint();
      update(false);
      kick();
    };
  }

  // ================================================================ курс беті: 8D картасы және бүгінгі қайталау
  function titles() { const el = document.getElementById("u8-titles"); try { return el ? JSON.parse(el.textContent) : {}; } catch (e) { return {}; } }
  function toolMap(root, h) {
    const T = titles(), d8 = h.get("d8", {}) || {};
    const ids = Object.keys(T);
    const full = ids.filter((i) => Array.isArray(d8[i]) && d8[i].filter(Boolean).length === 8).length;
    const left = (i) => 8 - (Array.isArray(d8[i]) ? d8[i].filter(Boolean).length : 0), next = ids.filter((i) => left(i) > 0).sort((a, b) => left(a) - left(b) || a.localeCompare(b))[0];
    const tip = !next ? "Бәрі толық: енді төмендегі 8D жадын күн сайын қарап тұр." : left(next) === 8 ? `Бастайтын жер: <a href="${next}.html#tool">${h.esc(T[next])}</a>.` : `Аяқтауға ең жақыны: <a href="${next}.html#tool">${h.esc(T[next])}</a>, қалған өлшем саны: ${left(next)}.`;
    root.innerHTML = `<p class="mk-big" aria-live="polite"><b>${full} / ${ids.length}</b> сабақ 8D толық</p><p>${tip}</p>
      <ol class="w8-map">${ids.map((i) => { const a = Array.isArray(d8[i]) ? d8[i].map(Boolean) : [0, 0, 0, 0, 0, 0, 0, 0].map(Boolean); return `<li><a href="${i}.html#tool">${octagon(a)}<span>${h.esc(T[i])}</span></a></li>`; }).join("")}</ol>`;
    plain(root.querySelector("p + p"));
  }
  function toolReview(course) {
    return function (root, h) {
      const T = titles();
      function render(e) {
        const srs = cards(h.get("srs", {})), day = today(), due = srsDue(srs, day).filter((k) => T[k]);
        const all = Object.keys(srs).filter((k) => T[k]);
        if (!due.length) {
          const next = all.map((k) => srs[k].due).sort()[0];
          root.innerHTML = `<p class="mk-big"><b>Бүгін қайталайтын карта жоқ</b></p><p>${all.length ? `Жадта ${all.length} карта. Келесі қайталау: ${h.esc(dmy(next))}.` : "Сабақтың 8D-сінде түсіндірме жазсаң, ұғым осында қайталауға түседі."}</p>
            ${all.length ? `<ul class="w8-boxes">${all.map((k) => `<li>${h.esc(T[k])}: ${srs[k].box}-қорап, ${h.esc(dmy(srs[k].due))}</li>`).join("")}</ul>` : ""}`;
          return;
        }
        const k = due[0], c = srs[k], seed = (Number(String(day).replace(/-/g, "")) + k.charCodeAt(k.length - 1) * 31) >>> 0;
        const g = gen(course, k, Math.min(3, c.box), seed);
        root.innerHTML = `<p class="mk-big"><b>Бүгін: ${due.length}</b> карта</p>
          <div class="w8-rv"><p class="w8-lvl">${h.esc(T[k])} · ${c.box}-қорап · есеп деңгейі ${g.level}</p><p class="w8-q" data-seed="${seed}" data-level="${g.level}" data-lesson="${k}">${h.esc(g.q)}</p>
          <label class="mk-f w8-in"><span>Жауап${g.u ? ", " + h.esc(g.u) : ""}</span><input name="rv" inputmode="decimal" autocomplete="off"></label>
          <p><button type="button" class="btn gold" data-rv>Тексеру</button> <span class="w8-msg" data-rvmsg aria-live="polite"></span></p><p class="w8-how" data-how hidden></p></div>`;
        const inp = root.querySelector('[name="rv"]'), chk = root.querySelector("[data-rv]");
        onEnter(inp, chk);
        if (e) inp.focus();
        chk.addEventListener("click", () => {
          const vs = answers(inp.value, !g.tol), m = root.querySelector("[data-rvmsg]");
          if (!vs.length) { m.textContent = noNum(inp.value); return; }
          const ok = vs.some((v) => close(v, g.ans, g.tol, g.abs)), s2 = cards(h.get("srs", {}));
          s2[k] = srsAnswer(c, ok, day); h.put("srs", s2);
          const how = root.querySelector("[data-how]"); how.hidden = false; how.textContent = "Шешімі: " + g.how;
          m.textContent = ok ? `Дұрыс ✓ Карта ${s2[k].box}-қорапқа өтті, келесі қайталау ${dmy(s2[k].due)}.` : "Қате: карта 1-қорапқа қайтты, ертең қайталайсың.";
          chk.disabled = true; inp.disabled = true;
          const nx = document.createElement("button"); nx.type = "button"; nx.className = "btn secondary"; nx.textContent = "Келесі карта"; nx.addEventListener("click", render); m.after(" ", nx); nx.focus({ preventScroll: true });
        });
      }
      render();
    };
  }

  // «8D куәлігі»: пакеттің ережелері (сол беттің дерегімен есептеледі)
  const fullCount = (s) => Object.values(s.d8 || {}).filter((a) => Array.isArray(a) && a.filter(Boolean).length === 8).length;
  G.AO17SkillPack = Object.assign(G.AO17SkillPack || {}, {
    u8one: (s) => fullCount(s) >= 1,
    u8half: (s) => fullCount(s) >= 3,
    u8srs: (s) => Object.values(cards(s.srs)).filter((c) => c.box >= 2).length >= 3,
    u8all: (s) => fullCount(s) >= 6,
  });

  // курс: { ns, lessons: {құрал: конфиг}, gen: {сабақ: [3 генератор]}, P: {таза функциялар} }
  function register(C) {
    COURSES[C.ns] = C;
    Object.keys(C.lessons).forEach((k) => { TOOLS[k] = studio(C.ns, k); });
    TOOLS.map8d = toolMap;
    TOOLS.review = toolReview(C.ns);
  }

  G.AO17Uni8D = { register, gen: (ns, id, lv, seed) => gen(ns, id, lv, seed), COURSES, adapt, srsAnswer, srsDue, INTERVAL, close, num, answers, dec, rng, pick, int, addDays, scene, camera, DIMS };
})(typeof window !== "undefined" ? window : globalThis);
