/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 8D университеті: IS - ақпараттық жүйелер (tools/academy/uni_is.py). Алты сабақтың 8D студиясы:
   SQL және JOIN, индекс және B-ағаш, нормализация, IP желі және ішкі желілер, құпиясөз энтропиясы, кезек және жүктеме.
   Қозғалтқыш - assets/js/uni8d.js (осы файлдан бұрын жүктеледі). Таза функциялар мен генераторлар: window.AO17Uni8D.COURSES.is. */
(function (G) {
  "use strict";
  const U = G.AO17Uni8D;
  if (!U) return;
  const { dec, pick, int } = U;

  // ================================================================ таза функциялар
  const P = {
    cross: (c, o) => c * o,
    inner: (o) => o, // әр тапсырыстың дәл бір клиенті бар (сыртқы кілт)
    btree: (n, m) => { let h = 0, cap = 1; while (cap < n) { cap *= m; h++; } return Math.max(1, h); },
    scan: (n) => n, // full scan: жолдың бәрі (LIMIT 1 болса ғана орташа n / 2)
    flat: (c, o, k) => o * (k + 2),        // бір кесте: әр тапсырыс жолында клиенттің k өрісі қайталанады
    norm: (c, o, k) => c * (k + 1) + o * 3, // екі кесте: клиенттер (id + k өріс), тапсырыстар (id, клиент_id, сома)
    hosts: (pre) => Math.max(0, 2 ** (32 - pre) - 2),
    entropy: (L, N) => L * Math.log2(N),
    rho: (lam, s, c) => (lam * s) / (60 * c),
    little: (lam, W) => (lam / 60) * W,
  };
  const ALPH = [0, 10, 26, 36, 62, 94];
  const ALNAME = ["", "тек цифрлар", "кіші әріптер", "кіші әріп + цифр", "әріп (кіші, бас) + цифр", "+ белгілер"];
  const mask = (pre) => { const v = pre === 0 ? 0 : (0xffffffff << (32 - pre)) >>> 0; return [24, 16, 8, 0].map((s) => (v >>> s) & 255).join("."); };

  const L = {
    // ---------------------------------------------------------------- 1. SQL және JOIN
    sql: {
      id: "i01", h: 300, cam: { target: [0, 1.2, 0], yaw: -0.6, pitch: 0.55 },
      params: [{ k: "c", t: "Клиенттер саны", min: 2, max: 12, step: 1, v: 5, u: "" }, { k: "o", t: "Тапсырыстар саны", min: 2, max: 16, step: 1, v: 8, u: "" }, { k: "j", t: "JOIN түрі (0: CROSS, 1: INNER ... ON)", min: 0, max: 1, step: 1, v: 0, u: "", fmt: (v) => (v ? "INNER JOIN ... ON" : "CROSS JOIN") }],
      read: (p) => `${p.j ? "INNER JOIN" : "CROSS JOIN"}: ${dec(p.j ? P.inner(p.o) : P.cross(p.c, p.o), 0)} жол. ${p.j ? "Әр тапсырыс өз клиентімен ғана қосылды." : "Әр клиент әр тапсырыспен қосылды, көбі мағынасыз."}`,
      goal: (p) => p.j === 1 && p.c >= 4 && p.o >= 6,
      draw3d(S, p, t, C, floor) {
        floor(S, 5, 1, C);
        const dx = Math.min(0.75, 8 / p.c), dz = Math.min(0.55, 8 / p.o);
        for (let i = 0; i < p.c; i++) S.box((i - (p.c - 1) / 2) * dx, 0, -(p.o / 2) * dz - 0.9, dx * 0.8, 0.5, 0.5, C.a1, { label: i === 0 ? "клиент" : null });
        for (let r = 0; r < p.o; r++) S.box(-(p.c / 2) * dx - 0.9, 0, (r - (p.o - 1) / 2) * dz, 0.5, 0.5, dz * 0.8, C.a, { label: r === 0 ? "тапсырыс" : null });
        for (let r = 0; r < p.o; r++) {
          const own = (r * 3 + 1) % p.c;
          for (let i = 0; i < p.c; i++) {
            const hit = i === own;
            if (p.j && !hit) continue;
            S.box((i - (p.c - 1) / 2) * dx, 0, (r - (p.o - 1) / 2) * dz, dx * 0.7, hit ? 0.9 : 0.25, dz * 0.7, hit ? C.ok : C.gray, { alpha: hit ? 0.95 : 0.45 });
          }
        }
        S.text([0, 2.2, 0], `${dec(p.j ? P.inner(p.o) : P.cross(p.c, p.o), 0)} жол`, p.j ? C.ok : C.warn, { bold: true });
      },
      formula: { show: (p) => `CROSS JOIN жол саны = клиент × тапсырыс = ${p.c} × ${p.o}`, ask: "Неше жол?", u: "", ans: (p) => P.cross(p.c, p.o), tol: 0, abs: 0.5 },
      code: {
        task: "Әр тапсырысты өз клиентімен ғана қосатын шартты таңда.",
        pre: "SELECT c.name, o.total\nFROM clients c\nJOIN orders o ON ", post: ";",
        opts: [["o.client_id = c.id", (p) => P.inner(p.o)], ["o.id = c.id", (p) => Math.min(p.o, p.c)], ["1 = 1", (p) => P.cross(p.c, p.o)], ["o.client_id <> c.id", (p) => P.cross(p.c, p.o) - p.o]],
        probe: (p, fn) => [["жол саны", fn(p)], ["10 клиент, 30 тапсырыс", fn({ c: 10, o: 30 })]],
        why: "Сыртқы кілт (client_id) клиенттің бастапқы кілтіне (id) тең болғанда ғана жолдар қосылады: нәтижеде тапсырыс қанша болса, сонша жол.",
      },
    },
    // ---------------------------------------------------------------- 2. Индекс және B-ағаш
    btree: {
      id: "i02", h: 320, cam: { target: [0, 2, 0], yaw: -0.35, pitch: 0.3 },
      params: [{ k: "e", t: "Жазба саны n = 10^e", min: 2, max: 9, step: 1, v: 6, u: "", fmt: (v) => dec(10 ** v, 0) }, { k: "m", t: "Түйіннің тармақтануы m", min: 2, max: 500, step: 1, v: 10, u: "" }],
      read: (p) => { const n = 10 ** p.e; return `Индекспен: ${P.btree(n, p.m)} деңгей (диск оқу). Индекссіз: ${dec(P.scan(n), 0)} жолдың бәрі тексеріледі.`; },
      goal: (p) => p.e >= 6 && P.btree(10 ** p.e, p.m) <= 3,
      draw3d(S, p, t, C) {
        const h = P.btree(10 ** p.e, p.m), show = Math.min(p.m, 5), lv = Math.min(h, 4);
        let row = [[0, 0]];
        for (let d = 0; d < lv; d++) {
          const y = 4.6 - d * 1.3, w = Math.max(0.35, 1.8 - d * 0.4), next = [];
          row.forEach(([x, z], i) => {
            S.box(x, y, z, w, 0.35, 0.5, d === lv - 1 ? C.ok : i === 0 ? C.warn : C.a, { alpha: i === 0 ? 1 : 0.7, label: i === 0 && d === 0 ? `m = ${p.m}` : null });
            if (d < lv - 1) for (let k = 0; k < show && next.length < 30; k++) {
              const nx = x + (k - (show - 1) / 2) * (6.5 / Math.pow(show, d + 1)), nz = z + (d % 2 ? (k - (show - 1) / 2) * 0.4 : 0);
              S.line([x, y, z], [nx, y - 0.95, nz], i === 0 && k === 0 ? C.warn : C.mute, i === 0 && k === 0 ? 2.4 : 1);
              next.push([nx, nz]);
            }
          });
          row = next;
        }
        S.text([-4.2, 4.8, 0], `${h} деңгей`, h <= 3 ? C.ok : C.bad, { bold: true });
        if (h > lv) S.text([0, 4.6 - lv * 1.3, 0], `... тағы ${h - lv} деңгей`, C.fg);
      },
      formula: { show: (p) => `h = ⌈log_m n⌉ = ⌈log_${p.m} ${dec(10 ** p.e, 0)}⌉`, ask: "Неше деңгей?", u: "", ans: (p) => P.btree(10 ** p.e, p.m), tol: 0, abs: 0.5 },
      code: {
        task: "Деңгей санын есептейтін функция: әр деңгей сыйымдылықты m есе көбейтеді.",
        pre: "function height(n, m) {\n  let h = 0, cap = 1;\n  while (cap < n) {\n    cap = ", post: ";\n    h++;\n  }\n  return h;\n}",
        opts: [["cap * m", (n, m) => P.btree(n, m)], ["cap + m", (n, m) => Math.ceil((n - 1) / m)], ["cap * 2", (n) => P.btree(n, 2)], ["m", (n, m) => (m >= n ? 1 : Infinity)]],
        probe: (p, fn) => [[`height(10^${p.e}, ${p.m})`, fn(10 ** p.e, p.m)], ["height(10^9, 100)", fn(1e9, 100)]],
        why: "Сыйымдылық m, m², m³ болып өседі, сондықтан миллиард жазбаға 100-тармақты ағашта 5 деңгей жетеді.",
      },
    },
    // ---------------------------------------------------------------- 3. Нормализация
    norm: {
      id: "i03", h: 300, cam: { target: [0, 1.2, 0], yaw: -0.65, pitch: 0.45 },
      params: [{ k: "c", t: "Клиенттер саны", min: 2, max: 40, step: 1, v: 10, u: "" }, { k: "o", t: "Тапсырыстар саны", min: 5, max: 200, step: 5, v: 60, u: "" }, { k: "k", t: "Клиенттің өрісі (аты, телефон...)", min: 1, max: 8, step: 1, v: 4, u: "" }],
      read: (p) => { const f = P.flat(p.c, p.o, p.k), n = P.norm(p.c, p.o, p.k); return `Бір кесте: ${f} ұяшық. Екі кесте: ${n} ұяшық. Үнем: ${dec((1 - n / f) * 100, 0)}%.`; },
      goal: (p) => 1 - P.norm(p.c, p.o, p.k) / P.flat(p.c, p.o, p.k) >= 0.5 && p.c >= 5,
      draw3d(S, p, t, C, floor) {
        floor(S, 5, 1, C);
        const f = P.flat(p.c, p.o, p.k), n = P.norm(p.c, p.o, p.k), k = 4.5 / f;
        S.box(-2.4, 0, 0, 1.8, f * k, 1.8, C.bad, { alpha: 0.8, label: `${f}` });
        S.text([-2.4, -0.45, 1.3], "бір кесте", C.fg, { bold: true });
        S.box(1.6, 0, 0, 1.6, p.o * 3 * k, 1.6, C.a, { alpha: 0.85, label: `${p.o * 3}` });
        S.box(3.6, 0, 0, 1.2, p.c * (p.k + 1) * k, 1.2, C.a1, { alpha: 0.85, label: `${p.c * (p.k + 1)}` });
        S.line([2.4, 0.4, 0], [3.0, 0.4, 0], C.ok, 2.4);
        S.text([2.6, -0.45, 1.3], "тапсырыс + клиент", C.fg, { bold: true });
        S.text([0.5, Math.max(f * k, 1) + 0.6, 0], `үнем ${dec((1 - n / f) * 100, 0)}%`, n <= f / 2 ? C.ok : C.warn, { bold: true });
      },
      formula: { show: (p) => `Бір кестедегі ұяшық = тапсырыс × (k + 2) = ${p.o} × (${p.k} + 2)`, ask: "Неше ұяшық?", u: "", ans: (p) => P.flat(p.c, p.o, p.k), tol: 0, abs: 0.5 },
      code: {
        task: "Нормаланған екі кестенің ұяшық санын есепте: клиенттер (id және k өріс) мен тапсырыстар (id, client_id, сома).",
        pre: "const cells = c * (k + 1) + o * ", post: ";",
        opts: [["3", (p) => P.norm(p.c, p.o, p.k)], ["(k + 2)", (p) => p.c * (p.k + 1) + p.o * (p.k + 2)], ["1", (p) => p.c * (p.k + 1) + p.o], ["c", (p) => p.c * (p.k + 1) + p.o * p.c]],
        probe: (p, fn) => [["ұяшық", fn(p)], ["c = 100, o = 5000, k = 6", fn({ c: 100, o: 5000, k: 6 })]],
        why: "Тапсырыс жолында клиенттің өрістері енді жоқ, тек оның id-і (сыртқы кілт) тұрады: үш баған.",
      },
    },
    // ---------------------------------------------------------------- 4. IP желі және ішкі желілер
    subnet: {
      id: "i04", h: 300, cam: { target: [0, 0.8, 0], yaw: -0.5, pitch: 0.6 },
      params: [{ k: "n", t: "Префикс /n", min: 20, max: 30, step: 1, v: 24, u: "", fmt: (v) => `/${v}` }, { k: "need", t: "Бөлімдегі құрылғы саны", min: 2, max: 500, step: 1, v: 50, u: "" }],
      read: (p) => `/${p.n} = маска ${mask(p.n)}: ${dec(P.hosts(p.n), 0)} хост. Бөлімге ${p.need} керек, ${P.hosts(p.n) >= p.need ? `${dec(P.hosts(p.n) - p.need, 0)} бос қалады` : "жетпейді"}.`,
      goal: (p) => P.hosts(p.n) >= p.need && P.hosts(p.n + 1) < p.need && p.need >= 20,
      draw3d(S, p, t, C, floor) {
        floor(S, 5, 1, C);
        const total = 2 ** (32 - p.n), cols = Math.ceil(Math.sqrt(Math.min(total, 1024))), shown = Math.min(total, 1024), d = 9 / cols;
        for (let i = 0; i < shown; i++) {
          const x = ((i % cols) - (cols - 1) / 2) * d, z = (Math.floor(i / cols) - (cols - 1) / 2) * d;
          const role = i === 0 || i === total - 1 ? C.gray : i <= p.need ? C.ok : C.a;
          S.box(x, 0, z, d * 0.8, i === 0 || i === total - 1 ? 0.5 : 0.18, d * 0.8, role, { alpha: i <= p.need ? 0.95 : 0.4 });
        }
        S.text([0, 1.6, 0], `/${p.n}: ${dec(P.hosts(p.n), 0)} хост`, P.hosts(p.n) >= p.need ? C.ok : C.bad, { bold: true });
        if (total > 1024) S.text([0, 1, 0], `(алғашқы 1024 адрес көрсетілді)`, C.fg);
      },
      formula: { show: (p) => `Хост саны = 2^(32 − n) − 2 = 2^${32 - p.n} − 2`, ask: "Неше хост?", u: "", ans: (p) => P.hosts(p.n), tol: 0, abs: 0.5 },
      code: {
        task: "Желі адресі мен broadcast адресі хостқа берілмейді. Хост санын есептейтін өрнекті аяқта.",
        pre: "const hosts = 2 ** (32 - n) - ", post: ";",
        opts: [["2", (n) => P.hosts(n)], ["1", (n) => 2 ** (32 - n) - 1], ["0", (n) => 2 ** (32 - n)], ["n", (n) => 2 ** (32 - n) - n]],
        probe: (p, fn) => [[`n = ${p.n}`, fn(p.n)], ["n = 26", fn(26)]],
        why: "Бірінші адрес - желінің өзі, соңғысы - broadcast. Қалғандары ғана компьютерлерге беріледі.",
      },
    },
    // ---------------------------------------------------------------- 5. Құпиясөз энтропиясы
    entropy: {
      id: "i05", h: 300, cam: { target: [0, 1.6, 0], yaw: -0.55, pitch: 0.35 },
      params: [{ k: "L", t: "Құпиясөз ұзындығы L", min: 4, max: 20, step: 1, v: 8, u: "таңба" }, { k: "a", t: "Әліпби (1-5)", min: 1, max: 5, step: 1, v: 2, u: "", fmt: (v) => `${ALPH[v]}: ${ALNAME[v]}` }],
      read: (p) => { const H = P.entropy(p.L, ALPH[p.a]), yrs = Math.pow(2, H - 1) / 1e10 / 31557600; return `H = ${dec(H, 1)} бит. Секундына 10 млрд болжам жасайтын құрылғыға орташа ${yrs < 1 / 365 ? "бір күннен аз" : yrs < 1 ? `${dec(yrs * 365, 0)} күн` : `${dec(yrs, yrs < 100 ? 1 : 0)} жыл`} керек.`; },
      goal: (p) => P.entropy(p.L, ALPH[p.a]) >= 60 && p.L <= 12,
      draw3d(S, p, t, C, floor) {
        floor(S, 5, 1, C);
        const H = P.entropy(p.L, ALPH[p.a]), dx = Math.min(0.6, 10 / p.L), per = Math.log2(ALPH[p.a]);
        for (let i = 0; i < p.L; i++) S.box((i - (p.L - 1) / 2) * dx, 0, 0, dx * 0.8, per * 0.45, 0.8, H >= 60 ? C.ok : H >= 40 ? C.warn : C.bad, { label: i === p.L - 1 ? `${dec(per, 2)} бит` : null });
        S.line([-5, 60 / p.L * 0.45, -0.6], [5, 60 / p.L * 0.45, -0.6], C.a, 2, [6, 4]);
        S.text([-4.6, 60 / p.L * 0.45 + 0.3, -0.6], "60 бит үшін бір таңба", C.fg, { align: "left" });
        S.text([0, 3.6, 0], `H = ${dec(H, 1)} бит`, H >= 60 ? C.ok : C.bad, { bold: true });
      },
      formula: { show: (p) => `H = L · log₂ N = ${p.L} · log₂ ${ALPH[p.a]}`, ask: "H неше бит?", u: "бит", ans: (p) => P.entropy(p.L, ALPH[p.a]), tol: 0.01, abs: 0.05 },
      code: {
        task: "Кездейсоқ құпиясөздің энтропиясын есептейтін функцияны аяқта.",
        pre: "function bits(L, N) {\n  return L * ", post: ";\n}",
        opts: [["Math.log2(N)", (L, N) => P.entropy(L, N)], ["N", (L, N) => L * N], ["Math.log10(N)", (L, N) => L * Math.log10(N)], ["Math.sqrt(N)", (L, N) => L * Math.sqrt(N)]],
        probe: (p, fn) => [[`bits(${p.L}, ${ALPH[p.a]})`, fn(p.L, ALPH[p.a])], ["bits(12, 62)", fn(12, 62)]],
        why: "Әр таңба log₂ N бит береді, ұзындық бойынша олар қосылады. Ұзындықты бір таңбаға арттыру әліпбиді кеңейтуден жиі тиімдірек.",
      },
    },
    // ---------------------------------------------------------------- 6. Кезек және жүктеме
    queue: {
      id: "i06", h: 300, cam: { target: [0, 1, 0], yaw: -0.6, pitch: 0.45 },
      params: [{ k: "lam", t: "Сағатына келетін адам λ", min: 10, max: 200, step: 5, v: 60, u: "адам/сағ" }, { k: "s", t: "Бір адамға қызмет уақыты", min: 2, max: 20, step: 1, v: 6, u: "мин" }, { k: "c", t: "Терезе саны c", min: 1, max: 15, step: 1, v: 5, u: "" }],
      read: (p) => { const r = P.rho(p.lam, p.s, p.c); return `ρ = ${dec(r, 2)} (${dec(r * 100, 0)}%). ${r >= 1 ? "Кезек шексіз өседі: терезе жетпейді." : r > 0.85 ? "Тым тығыз: аздаған толқын үлкен кезек тудырады." : r < 0.6 ? "Терезелер көп уақыт бос тұрады." : "Жақсы теңгерім."}`; },
      goal: (p) => { const r = P.rho(p.lam, p.s, p.c); return r >= 0.6 && r <= 0.85 && p.lam >= 60; },
      draw3d(S, p, t, C, floor) {
        floor(S, 5, 1, C);
        const r = P.rho(p.lam, p.s, p.c), dx = Math.min(1, 9 / p.c), busy = Math.min(p.c, Math.round(r * p.c));
        for (let i = 0; i < p.c; i++) {
          const x = (i - (p.c - 1) / 2) * dx;
          S.box(x, 0, -1.5, dx * 0.8, 1.2, 0.6, i < busy ? C.a : C.gray, { alpha: i < busy ? 0.95 : 0.5 });
          if (i < busy) { S.box(x, 0, -0.6, 0.28, 0.7, 0.28, C.a1); S.box(x, 0.75, -0.6, 0.22, 0.22, 0.22, C.a1); }
        }
        const qlen = r >= 1 ? 14 : Math.min(14, Math.round((r * r) / (1 - r) * 2));
        for (let j = 0; j < qlen; j++) { const z = 0.4 + j * 0.5, x = Math.sin(j * 1.7 + t * 0.6) * 0.25; S.box(x, 0, z, 0.26, 0.6, 0.26, r > 0.85 ? C.bad : C.warn); S.box(x, 0.65, z, 0.2, 0.2, 0.2, r > 0.85 ? C.bad : C.warn); }
        S.text([0, 2.4, 0], `ρ = ${dec(r, 2)}`, r >= 0.6 && r <= 0.85 ? C.ok : C.bad, { bold: true });
      },
      formula: { show: (p) => `ρ = λ · s / (60 · c) = ${p.lam} · ${p.s} / (60 · ${p.c})`, ask: "ρ неге тең?", u: "", ans: (p) => P.rho(p.lam, p.s, p.c), tol: 0.01, abs: 0.006 },
      code: {
        task: "Терезелердің жүктемесін есепте: сағатына келетін жұмысты (минутпен) терезелердің сағаттық уақытына бөл.",
        pre: "const rho = lam * s / (", post: ");",
        opts: [["60 * c", (p) => P.rho(p.lam, p.s, p.c)], ["c", (p) => (p.lam * p.s) / p.c], ["60", (p) => (p.lam * p.s) / 60], ["60 + c", (p) => (p.lam * p.s) / (60 + p.c)]],
        probe: (p, fn) => [["ρ", fn(p)], ["λ = 90, s = 4, c = 8", fn({ lam: 90, s: 4, c: 8 })]],
        why: "Бір сағатта c терезе бірге 60 · c минут жұмыс істей алады. Келген жұмыс λ · s минут. Қатынасы - жүктеме.",
      },
    },
  };

  // ================================================================ 7D: есептер
  const GEN = {
    i01: [
      (R) => { const c = int(R, 3, 40), o = int(R, 5, 60); return { q: `clients кестесінде ${c} жол, orders кестесінде ${o} жол. CROSS JOIN неше жол береді?`, ans: c * o, u: "", tol: 0, abs: 0.5, how: `${c} × ${o} = ${c * o}.` }; },
      (R) => { const c = int(R, 5, 50), o = int(R, 20, 300); return { q: `${c} клиент, ${o} тапсырыс, әр тапсырыстың клиенті бар. orders JOIN clients ON orders.client_id = clients.id неше жол береді?`, ans: o, u: "", tol: 0, abs: 0.5, how: `Әр тапсырыс дәл бір клиентпен қосылады: ${o} жол.` }; },
      (R) => { const c = int(R, 8, 40), w = int(R, 2, c - 3), o = int(R, 30, 200); return { q: `${c} клиент, оның ішінде тапсырысы жоқ клиент саны: ${w}. Барлығы ${o} тапсырыс. clients LEFT JOIN orders неше жол береді?`, ans: o + w, u: "", tol: 0, abs: 0.5, how: `${o} жұп + тапсырысы жоқ ${w} клиент (NULL-мен) = ${o + w}.` }; },
    ],
    i02: [
      (R) => { const e = int(R, 3, 9), m = pick(R, [10, 100, 1000]); const h = P.btree(10 ** e, m); return { q: `Кестеде 10^${e} жазба, B-ағаштың тармақтануы ${m}. Іздеуге неше деңгей оқылады?`, ans: h, u: "", tol: 0, abs: 0.5, how: `⌈log_${m} 10^${e}⌉ = ⌈${e} / ${dec(Math.log10(m), 0)}⌉ = ${h}.` }; },
      (R) => { const n = pick(R, [1e4, 1e5, 1e6, 2e6, 5e6]); return { q: `Индекс жоқ, кестеде ${dec(n, 0)} жол. Ізделетін мән бірегей, сұраныста LIMIT 1 бар, сондықтан іздеу табылған жолда тоқтайды. Орташа неше жол тексеріледі? (n / 2)`, ans: n / 2, u: "", tol: 0, abs: 0.5, how: `${dec(n, 0)} / 2 = ${dec(n / 2, 0)}. LIMIT 1 болмаса, ${dec(n, 0)} жолдың бәрі оқылар еді.` }; },
      (R) => { const m = pick(R, [50, 100, 200, 400]), h = pick(R, [2, 3, 4]); return { q: `Тармақтануы ${m} болатын B-ағаш ${h} деңгейде ең көп дегенде неше жазбаны таба алады? (m^h)`, ans: m ** h, u: "", tol: 0, abs: 0.5, how: `${m}^${h} = ${dec(m ** h, 0)}.` }; },
    ],
    i03: [
      (R) => { const o = int(R, 10, 500), k = int(R, 2, 8); return { q: `Бір кестеде ${o} тапсырыс, әр жолда тапсырыстың 2 өрісі және клиенттің ${k} өрісі. Неше ұяшық?`, ans: P.flat(0, o, k), u: "", tol: 0, abs: 0.5, how: `${o} × (${k} + 2) = ${P.flat(0, o, k)}.` }; },
      (R) => { const c = int(R, 5, 80), o = int(R, 50, 600), k = int(R, 2, 7); return { q: `Нормаланған схемада: ${c} клиент (id + ${k} өріс) және ${o} тапсырыс (id, client_id, сома). Барлығы неше ұяшық?`, ans: P.norm(c, o, k), u: "", tol: 0, abs: 0.5, how: `${c} · ${k + 1} + ${o} · 3 = ${P.norm(c, o, k)}.` }; },
      (R) => { const c = int(R, 5, 40), o = int(R, 100, 600), k = int(R, 3, 7); const s = (1 - P.norm(c, o, k) / P.flat(c, o, k)) * 100; return { q: `${c} клиент, ${o} тапсырыс, клиенттің ${k} өрісі. Нормализация ұяшықтың неше пайызын үнемдейді?`, ans: s, u: "%", tol: 0.01, abs: 0.2, how: `Бір кесте ${P.flat(c, o, k)}, екі кесте ${P.norm(c, o, k)}: 1 − ${P.norm(c, o, k)} / ${P.flat(c, o, k)} = ${dec(s, 1)}%.` }; },
    ],
    i04: [
      (R) => { const n = int(R, 20, 30); return { q: `/${n} ішкі желісінде неше хост адресі бар?`, ans: P.hosts(n), u: "", tol: 0, abs: 0.5, how: `2^${32 - n} − 2 = ${P.hosts(n)}.` }; },
      (R) => { const need = int(R, 5, 1000); let n = 30; while (P.hosts(n) < need) n--; return { q: `Бөлімде ${need} құрылғы бар. Ең кіші қай ішкі желі жетеді? Префикс n-ді жаз (/n).`, ans: n, u: "", tol: 0, abs: 0.5, how: `/${n}: ${P.hosts(n)} хост ≥ ${need}, ал /${n + 1}: ${P.hosts(n + 1)} хост жетпейді.` }; },
      (R) => { const n = int(R, 22, 28), k = pick(R, [2, 4, 8]); const b = Math.log2(k); return { q: `/${n} желісін ${k} тең ішкі желіге бөлдік. Әрбір ішкі желіде неше хост бар?`, ans: P.hosts(n + b), u: "", tol: 0, abs: 0.5, how: `${k} = 2^${b}, жаңа префикс /${n + b}: 2^${32 - n - b} − 2 = ${P.hosts(n + b)}.` }; },
    ],
    i05: [
      (R) => { const L = int(R, 4, 12); return { q: `Тек цифрлардан (N = 10) тұратын ${L} таңбалы кездейсоқ PIN. Энтропия неше бит?`, ans: P.entropy(L, 10), u: "бит", tol: 0.01, abs: 0.05, how: `${L} · log₂ 10 = ${L} · 3,3219 = ${dec(P.entropy(L, 10), 2)}.` }; },
      (R) => { const N = pick(R, [26, 36, 62, 94]), L = int(R, 6, 16); return { q: `Әліпбиі ${N} таңба, ұзындығы ${L}. H = L · log₂ N = ?`, ans: P.entropy(L, N), u: "бит", tol: 0.01, abs: 0.05, how: `${L} · log₂ ${N} = ${L} · ${dec(Math.log2(N), 4)} = ${dec(P.entropy(L, N), 2)}.` }; },
      (R) => { const N = pick(R, [10, 26, 36, 62]), T = pick(R, [40, 60, 72, 80]); const L = Math.ceil(T / Math.log2(N)); return { q: `${T} бит алу үшін ${N} таңбалы әліпбиде кемінде неше таңба керек?`, ans: L, u: "таңба", tol: 0, abs: 0.5, how: `${T} / log₂ ${N} = ${dec(T / Math.log2(N), 2)}, жоғары дөңгелектейміз: ${L}.` }; },
    ],
    i06: [
      (R) => { const lam = int(R, 4, 30) * 5, s = int(R, 2, 12), c = int(R, 2, 12); return { q: `Сағатына ${lam} адам келеді, бір адамға ${s} минут, ${c} терезе. Жүктеме ρ = ?`, ans: P.rho(lam, s, c), u: "", tol: 0.01, abs: 0.006, how: `${lam} · ${s} / (60 · ${c}) = ${dec(P.rho(lam, s, c), 3)}.` }; },
      (R) => { const lam = int(R, 6, 30) * 5, s = int(R, 3, 12), r = pick(R, [0.7, 0.75, 0.8, 0.85]); const c = Math.ceil((lam * s) / (60 * r)); return { q: `Сағатына ${lam} адам, қызмет ${s} минут. ρ ≤ ${dec(r, 2)} болу үшін кемінде неше терезе керек?`, ans: c, u: "", tol: 0, abs: 0.5, how: `c ≥ ${lam} · ${s} / (60 · ${dec(r, 2)}) = ${dec((lam * s) / (60 * r), 2)} → ${c}.` }; },
      (R) => { const lam = int(R, 6, 30) * 5, W = int(R, 4, 30); return { q: `Литтл заңы: L = λ · W. Сағатына ${lam} адам келеді, әрқайсысы орталықта орташа ${W} минут болады. Ішінде орташа неше адам бар?`, ans: P.little(lam, W), u: "адам", tol: 0.01, abs: 0.05, how: `λ = ${lam} / 60 = ${dec(lam / 60, 3)} адам/мин, L = ${dec(lam / 60, 3)} · ${W} = ${dec(P.little(lam, W), 2)}.` }; },
    ],
  };

  U.register({ ns: "is", lessons: L, gen: GEN, P });
})(typeof window !== "undefined" ? window : globalThis);
