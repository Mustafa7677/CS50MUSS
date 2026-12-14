/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 8D университеті: SE - бағдарламалық инженерия (tools/academy/uni_se.py). Алты сабақтың 8D студиясы:
   алгоритм күрделілігі, хэш-кесте, цикломатикалық күрделілік және тест, Scrum және жоспарлау, COCOMO бағалауы, команда және Брукс заңы.
   Қозғалтқыш - assets/js/uni8d.js (осы файлдан бұрын жүктеледі). Таза функциялар мен генераторлар: window.AO17Uni8D.COURSES.se. */
(function (G) {
  "use strict";
  const U = G.AO17Uni8D;
  if (!U) return;
  const { dec, pick, int } = U;

  // ================================================================ таза функциялар
  const P = {
    binSteps: (n) => Math.floor(Math.log2(n)) + 1,
    bubble: (n) => n * (n - 1) / 2,
    load: (n, m) => n / m,
    probeHit: (n, m) => 1 + n / m / 2,
    mccabe: (E, N, Pn) => E - N + 2 * (Pn || 1),
    flow: (d) => ({ N: 3 * d + 2, E: 4 * d + 1 }),
    sprints: (B, v) => Math.ceil(B / v),
    cocomo: (K, t) => { const c = [[2.4, 1.05, 2.5, 0.38], [3.0, 1.12, 2.5, 0.35], [3.6, 1.2, 2.5, 0.32]][(t || 1) - 1]; const E = c[0] * Math.pow(K, c[1]); const T = c[2] * Math.pow(E, c[3]); return { E, T, P: E / T }; },
    channels: (n) => n * (n - 1) / 2,
  };
  const MODES = ["", "органикалық", "жартылай тәуелсіз", "ендірілген"];
  // хэш-кестеге түсетін кілттер: тұрақты, оқушы әр ашқанда бірдей көреді
  const KEY = (i) => (i * 37 + 11) % 97;

  const L = {
    // ---------------------------------------------------------------- 1. Алгоритм күрделілігі
    bigo: {
      id: "s01", h: 300, cam: { target: [0, 1.6, 0], yaw: -0.75, pitch: 0.38 },
      params: [{ k: "k", t: "Деректер саны n = 2^k", min: 3, max: 14, step: 1, v: 5, u: "", fmt: (v) => dec(2 ** v, 0) }],
      read: (p) => { const n = 2 ** p.k; return `n = ${dec(n, 0)}: сызықтық іздеу ${dec(n, 0)} қадам, бинар іздеу ${P.binSteps(n)} қадам, көпіршікпен сұрыптау ${dec(P.bubble(n), 0)} салыстыру.`; },
      goal: (p) => p.k >= 10,
      draw3d(S, p, t, C, floor) {
        floor(S, 5, 1, C);
        const algos = [["O(log n)", (n) => P.binSteps(n), C.ok], ["O(n)", (n) => n, C.a], ["O(n²)", (n) => P.bubble(n), C.bad]];
        const ks = []; for (let k = 3; k <= p.k; k++) ks.push(k);
        const dz = Math.min(0.7, 8 / ks.length);
        algos.forEach(([nm, f, col], ai) => {
          const x = (ai - 1) * 2.6;
          ks.forEach((k, j) => {
            const v = f(2 ** k), hh = Math.log10(v + 1) * 0.75, z = (j - (ks.length - 1) / 2) * dz;
            S.box(x, 0, z, 1.4, hh, dz * 0.8, col, { alpha: j === ks.length - 1 ? 0.95 : 0.55, label: j === ks.length - 1 ? dec(v, 0) : null });
          });
          S.text([x, -0.55, (ks.length / 2) * dz + 0.6], nm, C.fg, { bold: true });
        });
        S.text([-4.8, 0.2, -4.6], "биіктік: log₁₀(қадам)", C.fg, { align: "left" });
      },
      formula: { show: (p) => `Бинар іздеудің ең көп қадамы = ⌊log₂ n⌋ + 1 = ⌊log₂ ${dec(2 ** p.k, 0)}⌋ + 1`, ask: "Неше қадам?", u: "", ans: (p) => P.binSteps(2 ** p.k), tol: 0, abs: 0.5 },
      code: {
        task: "Бинар іздеу әр қадамда іздейтін аралықты екіге бөледі. Қадамды санайтын функцияның бос орнын толтыр.",
        pre: "function steps(n) {\n  let s = 0;\n  while (n >= 1) {\n    n = ", post: ";\n    s++;\n  }\n  return s;\n}",
        opts: [["Math.floor(n / 2)", (n) => { let s = 0; while (n >= 1) { n = Math.floor(n / 2); s++; } return s; }], ["n - 1", (n) => n], ["n - 2", (n) => Math.ceil(n / 2)], ["Math.floor(n / 4)", (n) => { let s = 0; while (n >= 1) { n = Math.floor(n / 4); s++; } return s; }]],
        probe: (p, fn) => [[`steps(${dec(2 ** p.k, 0)})`, fn(2 ** p.k)], ["steps(1 000 000)", fn(1000000)]],
        why: "Аралық әр қадамда екі есе қысқарады, сондықтан миллион элементке 20 қадам жетеді: бұл - O(log n).",
      },
    },
    // ---------------------------------------------------------------- 2. Хэш-кесте
    hash: {
      id: "s02", h: 300, cam: { target: [0, 1.2, 0], yaw: -0.5, pitch: 0.5 },
      params: [{ k: "n", t: "Элемент саны n", min: 1, max: 40, step: 1, v: 18, u: "" }, { k: "m", t: "Себет (bucket) саны m", min: 2, max: 16, step: 1, v: 4, u: "" }],
      read: (p) => { const cnt = Array(p.m).fill(0); for (let i = 0; i < p.n; i++) cnt[KEY(i) % p.m]++; return `α = n / m = ${dec(P.load(p.n, p.m), 2)}, ең ұзын тізбек ${Math.max(...cnt)}, табылатын кілтті іздеу ≈ ${dec(P.probeHit(p.n, p.m), 2)} салыстыру.`; },
      goal: (p) => p.n >= 12 && P.load(p.n, p.m) <= 0.75,
      draw3d(S, p, t, C, floor) {
        floor(S, 5, 1, C);
        const cnt = Array(p.m).fill(0), dx = Math.min(1, 9.5 / p.m);
        for (let i = 0; i < p.n; i++) {
          const b = KEY(i) % p.m, x = (b - (p.m - 1) / 2) * dx;
          S.box(x, cnt[b] * 0.42, 0, dx * 0.8, 0.36, 0.8, cnt[b] >= 2 ? C.warn : C.a);
          cnt[b]++;
        }
        for (let b = 0; b < p.m; b++) { const x = (b - (p.m - 1) / 2) * dx; S.box(x, -0.12, 0, dx * 0.9, 0.1, 1.1, C.gray, { alpha: 0.7 }); S.text([x, -0.4, 0.9], String(b), C.fg); }
        S.text([0, Math.max(...cnt, 1) * 0.42 + 0.9, 0], `α = ${dec(P.load(p.n, p.m), 2)}`, C.fg, { bold: true });
      },
      formula: { show: (p) => `Толу коэффициенті α = n / m = ${p.n} / ${p.m}`, ask: "α неге тең?", u: "", ans: (p) => P.load(p.n, p.m), tol: 0.01, abs: 0.006 },
      code: {
        task: "Хэш функция кілтті себеттің нөміріне айналдырады. Нөмір 0-ден m − 1-ге дейін болуы керек.",
        pre: "function bucket(key) {\n  return key % ", post: ";\n}",
        opts: [["m", (p, k) => k % p.m], ["n", (p, k) => k % p.n], ["(m + 1)", (p, k) => k % (p.m + 1)], ["(m - 1)", (p, k) => k % (p.m - 1)]],
        probe: (p, fn) => [11, 48, 85].map((k) => [`bucket(${k})`, fn(p, k)]),
        why: "Қалдық әрқашан 0...m − 1 аралығында: кілт кестенің шегінен шықпайды.",
      },
    },
    // ---------------------------------------------------------------- 3. Цикломатикалық күрделілік
    mccabe: {
      id: "s03", h: 320, cam: { target: [0, 2.4, 0], yaw: -0.4, pitch: 0.25 },
      params: [{ k: "d", t: "Шарт саны (if, while, for)", min: 0, max: 14, step: 1, v: 6, u: "" }, { k: "tc", t: "Жазылған тест саны", min: 0, max: 16, step: 1, v: 3, u: "" }],
      read: (p) => { const f = P.flow(p.d), M = P.mccabe(f.E, f.N); return `Граф: N = ${f.N} түйін, E = ${f.E} қыр. M = ${M}: базистік жолдарды жабуға кемінде ${M} тест керек, сенде ${p.tc}.`; },
      goal: (p) => { const f = P.flow(p.d), M = P.mccabe(f.E, f.N); return M <= 10 && p.d >= 3 && p.tc >= M; },
      draw3d(S, p, t, C) {
        const d = p.d, step = Math.min(0.9, 5.4 / (d + 1)), top = 5;
        let prev = [0, top, 0]; S.box(0, top - 0.15, 0, 0.5, 0.3, 0.5, C.gray, { label: "басы" });
        const M = d + 1, covered = Math.min(p.tc, M);
        for (let i = 0; i < d; i++) {
          const y = top - (i + 1) * step * 1.6, ok = i < covered - 1;
          const dn = [0, y, 0], th = [1.6, y - step * 0.6, 0.8], mg = [0, y - step * 1.1, 0];
          S.line(prev, dn, C.mute, 1.2);
          S.box(dn[0], dn[1] - 0.18, 0, 0.42, 0.36, 0.42, C.warn);
          S.box(th[0], th[1] - 0.14, th[2], 0.34, 0.28, 0.34, ok ? C.ok : C.a1);
          S.line(dn, th, ok ? C.ok : C.a, 1.6); S.line(th, mg, ok ? C.ok : C.a, 1.6); S.line(dn, mg, C.a, 1.6, [4, 3]);
          prev = mg;
        }
        const end = [0, top - (d + 1) * step * 1.6, 0];
        S.line(prev, end, C.mute, 1.2); S.box(end[0], end[1] - 0.15, 0, 0.5, 0.3, 0.5, C.gray, { label: "соңы" });
        S.text([-3.2, top, 0], `M = ${M}`, C.fg, { bold: true });
        S.text([-3.2, top - 0.6, 0], `тест: ${p.tc}`, p.tc >= M ? C.ok : C.bad, { bold: true });
      },
      formula: { show: (p) => { const f = P.flow(p.d); return `M = E − N + 2 = ${f.E} − ${f.N} + 2`; }, ask: "M неге тең?", u: "", ans: (p) => { const f = P.flow(p.d); return P.mccabe(f.E, f.N); }, tol: 0, abs: 0.5 },
      code: {
        task: "Бір функцияның басқару графы үшін Маккейб формуласын аяқта.",
        pre: "function complexity(E, N) {\n  return E - N + ", post: ";\n}",
        opts: [["2", (E, N) => E - N + 2], ["1", (E, N) => E - N + 1], ["0", (E, N) => E - N], ["N", (E, N) => E]],
        probe: (p, fn) => { const f = P.flow(p.d); return [[`complexity(${f.E}, ${f.N})`, fn(f.E, f.N)], ["complexity(13, 11)", fn(13, 11)]]; },
        why: "Бір функцияда P = 1, сондықтан M = E − N + 2P = E − N + 2. Бұл шарт санына бірді қосқанмен тең.",
      },
    },
    // ---------------------------------------------------------------- 4. Scrum және жоспарлау
    scrum: {
      id: "s04", h: 300, cam: { target: [0, 1.6, 0], yaw: -0.55, pitch: 0.35 },
      params: [{ k: "B", t: "Бэклог, story point", min: 20, max: 300, step: 10, v: 130, u: "SP" }, { k: "v", t: "Velocity (бір спринтте)", min: 5, max: 60, step: 1, v: 20, u: "SP" }, { k: "w", t: "Спринт ұзақтығы", min: 1, max: 4, step: 1, v: 2, u: "апта" }],
      read: (p) => { const n = P.sprints(p.B, p.v); return `${n} спринт × ${p.w} апта = ${n * p.w} апта. Соңғы спринтте ${p.B - (n - 1) * p.v} SP қалады.`; },
      goal: (p) => P.sprints(p.B, p.v) * p.w <= 12 && p.v <= 30,
      draw3d(S, p, t, C, floor) {
        floor(S, 5, 1, C);
        const n = P.sprints(p.B, p.v), dx = Math.min(1.1, 9 / (n + 1)), k = 4.5 / p.B;
        for (let i = 0; i <= n; i++) {
          const rem = Math.max(0, p.B - i * p.v), x = (i - n / 2) * dx;
          S.box(x, 0, 0, dx * 0.7, rem * k, 1, i === n ? C.ok : C.a, { label: i === 0 || i === n ? `${rem}` : null });
          if (i < n) S.line([x, Math.max(0, p.B - i * p.v) * k, 0.6], [x + dx, Math.max(0, p.B - (i + 1) * p.v) * k, 0.6], C.warn, 2);
          S.text([x, -0.45, 0.8], String(i), C.fg);
        }
        const lim = 12 / p.w;
        if (lim <= n) S.line([(lim - n / 2) * dx, 0, -1], [(lim - n / 2) * dx, 5, -1], C.bad, 2, [5, 4]);
        S.text([0, 5.4, 0], "Burndown: спринт сайын қалған SP", C.fg, { bold: true });
      },
      formula: { show: (p) => `Спринт саны = ⌈B / v⌉ = ⌈${p.B} / ${p.v}⌉`, ask: "Неше спринт керек?", u: "", ans: (p) => P.sprints(p.B, p.v), tol: 0, abs: 0.5 },
      code: {
        task: "Жартылай орындалған спринт болмайды: бөлшек шықса, тағы бір спринт керек.",
        pre: "const sprints = ", post: ";\nconst weeks = sprints * w;",
        opts: [["Math.ceil(B / v)", (p) => Math.ceil(p.B / p.v)], ["Math.floor(B / v)", (p) => Math.floor(p.B / p.v)], ["B / v", (p) => p.B / p.v], ["Math.round(B / v)", (p) => Math.round(p.B / p.v)]],
        probe: (p, fn) => [["sprints", fn(p)], ["weeks", fn(p) * p.w], ["B = 125, v = 20", fn({ B: 125, v: 20 })], ["B = 130, v = 40", fn({ B: 130, v: 40 })]],
        why: "Math.ceil жоғары қарай дөңгелектейді: 6,5 спринт деген - іс жүзінде 7 спринт.",
      },
    },
    // ---------------------------------------------------------------- 5. COCOMO: жобаның көлемін бағалау
    cocomo: {
      id: "s05", h: 300, cam: { target: [0, 0.8, 0], yaw: -0.7, pitch: 0.55 },
      params: [{ k: "K", t: "Код көлемі", min: 2, max: 120, step: 1, v: 40, u: "KLOC" }, { k: "m", t: "Жобаның түрі (1, 2, 3)", min: 1, max: 3, step: 1, v: 1, u: "", fmt: (v) => `${v}: ${MODES[v]}` }],
      read: (p) => { const r = P.cocomo(p.K, p.m); return `E = ${dec(r.E, 1)} адам-ай, T = ${dec(r.T, 1)} ай, орташа команда ${dec(r.P, 1)} адам.`; },
      goal: (p) => P.cocomo(p.K, p.m).T <= 12 && P.cocomo(p.K + 1, p.m).T > 12,
      draw3d(S, p, t, C, floor) {
        floor(S, 5, 1, C);
        const r = P.cocomo(p.K, p.m), ppl = Math.max(1, Math.round(r.P)), mon = Math.ceil(r.T);
        const dx = Math.min(0.8, 8 / ppl), dz = Math.min(0.5, 8 / mon);
        for (let i = 0; i < ppl; i++) for (let j = 0; j < mon; j++) S.box((i - (ppl - 1) / 2) * dx, 0, (j - (mon - 1) / 2) * dz, dx * 0.85, 0.12, dz * 0.85, j < 12 ? C.a : C.bad, { alpha: 0.75 });
        for (let i = 0; i < ppl; i++) { const x = (i - (ppl - 1) / 2) * dx, z = (mon / 2) * dz + 0.5; S.box(x, 0, z, 0.32, 0.8, 0.32, C.a1); S.box(x, 0.85, z, 0.26, 0.26, 0.26, C.a1); }
        S.text([0, 2.2, 0], `${ppl} адам × ${mon} ай ≈ ${dec(r.E, 0)} адам-ай`, C.fg, { bold: true });
        S.text([(ppl / 2) * dx + 0.8, 0.2, 0], "ай →", C.fg);
      },
      formula: { show: (p) => { const c = [[2.4, 1.05], [3.0, 1.12], [3.6, 1.2]][p.m - 1]; return `E = a · KLOC^b = ${dec(c[0], 1)} · ${p.K}^${dec(c[1], 2)}`; }, ask: "Еңбек сыйымдылығы E", u: "адам-ай", ans: (p) => P.cocomo(p.K, p.m).E, tol: 0.02 },
      code: {
        task: "Органикалық жоба үшін еңбекті есептейтін жолды аяқта (a = 2,4, b = 1,05).",
        pre: "const effort = 2.4 * Math.pow(KLOC, ", post: ");   // адам-ай",
        opts: [["1.05", (K) => 2.4 * Math.pow(K, 1.05)], ["0.38", (K) => 2.4 * Math.pow(K, 0.38)], ["2", (K) => 2.4 * K * K], ["1 / 1.05", (K) => 2.4 * Math.pow(K, 1 / 1.05)]],
        probe: (p, fn) => [[`KLOC = ${p.K}`, fn(p.K)], ["KLOC = 10", fn(10)]],
        why: "Дәреже 1-ден сәл үлкен: жоба екі есе үлкейсе, еңбек екі еседен сәл көп өседі (байланыс пен интеграция қосылады).",
      },
    },
    // ---------------------------------------------------------------- 6. Команда және Брукс заңы
    team: {
      id: "s06", h: 300, cam: { target: [0, 1.8, 0], yaw: 0, pitch: 0.5 },
      params: [{ k: "n", t: "Командадағы адам саны", min: 2, max: 20, step: 1, v: 9, u: "" }],
      read: (p) => `${p.n} адам: ${P.channels(p.n)} байланыс арнасы, әр адам ${p.n - 1} адаммен келісуі керек.`,
      goal: (p) => p.n >= 5 && P.channels(p.n) <= 15,
      draw3d(S, p, t, C) {
        const n = p.n, R = 3.2, pts = [];
        for (let i = 0; i < n; i++) { const a = (2 * Math.PI * i) / n; pts.push([R * Math.cos(a), 1.8 + 0.9 * Math.sin(3 * a), R * Math.sin(a)]); }
        const many = P.channels(n) > 15;
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) S.line(pts[i], pts[j], many ? "rgba(220,38,38,.35)" : "rgba(22,163,74,.55)", 1);
        pts.forEach((q) => { S.box(q[0], q[1] - 0.25, q[2], 0.4, 0.5, 0.4, C.a); S.box(q[0], q[1] + 0.3, q[2], 0.3, 0.3, 0.3, C.a1); });
        S.text([0, 4.6, 0], `${P.channels(n)} арна`, many ? C.bad : C.ok, { bold: true });
      },
      formula: { show: (p) => `Арна саны = n(n − 1) / 2 = ${p.n} · ${p.n - 1} / 2`, ask: "Неше арна?", u: "", ans: (p) => P.channels(p.n), tol: 0, abs: 0.5 },
      code: {
        task: "Әр жұп адамның арасында бір арна бар. Жұптар санын есептейтін өрнекті аяқта.",
        pre: "const channels = n * (n - 1) / ", post: ";",
        opts: [["2", (n) => n * (n - 1) / 2], ["1", (n) => n * (n - 1)], ["n", (n) => n - 1], ["4", (n) => n * (n - 1) / 4]],
        probe: (p, fn) => [[`n = ${p.n}`, fn(p.n)], ["n = 50", fn(50)]],
        why: "Әр адам n − 1 адаммен байланысады, бірақ әр арнаны екі рет санап қоймау үшін 2-ге бөлеміз.",
      },
    },
  };

  // ================================================================ 7D: есептер (сабақ, деңгей 1-3, тұқым) -> {q, ans, u, tol, abs, how}
  const GEN = {
    s01: [
      (R) => { const k = int(R, 6, 20), n = 2 ** k; return { q: `Сұрыпталған тізімде ${dec(n, 0)} элемент бар. Бинар іздеу ең көп дегенде неше қадам жасайды?`, ans: k + 1, u: "", tol: 0, abs: 0.5, how: `⌊log₂ ${dec(n, 0)}⌋ + 1 = ${k} + 1 = ${k + 1}.` }; },
      (R) => { const n = pick(R, [10, 20, 40, 50, 100, 200, 500]); return { q: `Көпіршікпен сұрыптау ${n} элементті ең нашар жағдайда неше рет салыстырады? (n(n − 1) / 2)`, ans: P.bubble(n), u: "", tol: 0, abs: 0.5, how: `${n} · ${n - 1} / 2 = ${dec(P.bubble(n), 0)}.` }; },
      (R) => { const tt = pick(R, [2, 3, 4, 5]), c = pick(R, [2, 3, 4, 5, 10]); return { q: `O(n²) алгоритм n элементті ${tt} секундта өңдейді. Деректер ${c} есе көбейсе, шамамен неше секунд кетеді?`, ans: tt * c * c, u: "с", tol: 0.01, how: `Уақыт n²-қа пропорционал: ${tt} · ${c}² = ${tt * c * c} с.` }; },
    ],
    s02: [
      (R) => { const m = pick(R, [8, 16, 32, 64, 100]), n = int(R, 3, m * 2); return { q: `Хэш-кестеде ${m} себет және ${n} элемент. Толу коэффициенті α = ?`, ans: n / m, u: "", tol: 0.01, abs: 0.006, how: `α = n / m = ${n} / ${m} = ${dec(n / m, 3)}.` }; },
      (R) => { const n = pick(R, [30, 75, 120, 300, 750, 1500]), a = pick(R, [0.5, 0.75]); const m = Math.ceil(n / a); return { q: `${n} элементті α ≤ ${dec(a, 2)} болатындай сақтау үшін кемінде неше себет керек?`, ans: m, u: "", tol: 0, abs: 0.5, how: `m ≥ n / α = ${n} / ${dec(a, 2)} = ${dec(n / a, 2)}, жоғары дөңгелектейміз: ${m}.` }; },
      (R) => { const m = pick(R, [10, 20, 50]), n = m * pick(R, [1, 2, 3, 4]); return { q: `Тізбекті хэш-кестеде ${n} элемент, ${m} себет. Бар кілтті іздеуге орташа неше салыстыру кетеді? (1 + α / 2)`, ans: P.probeHit(n, m), u: "", tol: 0.01, how: `α = ${dec(n / m, 2)}, 1 + α / 2 = ${dec(P.probeHit(n, m), 3)}.` }; },
    ],
    s03: [
      (R) => { const d = int(R, 1, 15); return { q: `Функцияда ${d} шарт (if, while, for) бар, басқа тармақ жоқ. Цикломатикалық күрделілік M = ?`, ans: d + 1, u: "", tol: 0, abs: 0.5, how: `M = шарт саны + 1 = ${d} + 1 = ${d + 1}.` }; },
      (R) => { const N = int(R, 6, 30), E = N + int(R, 0, 12); return { q: `Басқару графында ${E} қыр және ${N} түйін бар (бір функция). M = ?`, ans: E - N + 2, u: "", tol: 0, abs: 0.5, how: `M = E − N + 2 = ${E} − ${N} + 2 = ${E - N + 2}.` }; },
      (R) => { const N = int(R, 10, 40), E = N + int(R, 2, 14), Pn = int(R, 2, 4); return { q: `Модульдің графында ${E} қыр, ${N} түйін және ${Pn} байланыспаған бөлік (функция) бар. M = E − N + 2P = ?`, ans: E - N + 2 * Pn, u: "", tol: 0, abs: 0.5, how: `${E} − ${N} + 2 · ${Pn} = ${E - N + 2 * Pn}.` }; },
    ],
    s04: [
      (R) => { const B = int(R, 4, 40) * 10, v = int(R, 12, 45); return { q: `Бэклогта ${B} SP, командының velocity-і ${v} SP. Неше спринт керек?`, ans: P.sprints(B, v), u: "", tol: 0, abs: 0.5, how: `⌈${B} / ${v}⌉ = ⌈${dec(B / v, 2)}⌉ = ${P.sprints(B, v)}.` }; },
      (R) => { const B = int(R, 6, 30) * 10, v = int(R, 15, 40), w = pick(R, [1, 2, 3]); const n = P.sprints(B, v); return { q: `Бэклог ${B} SP, velocity ${v} SP, спринт ${w} апта. Релизге неше апта кетеді?`, ans: n * w, u: "апта", tol: 0, abs: 0.5, how: `${n} спринт × ${w} апта = ${n * w} апта.` }; },
      (R) => { const B = int(R, 10, 30) * 10, w = pick(R, [2, 3]), W = w * pick(R, [3, 4, 5, 6]); const k = W / w, v = Math.ceil(B / k); return { q: `${B} SP-ті ${W} аптада, ${w} апталық спринттермен бітіру керек. Velocity кемінде қанша болуы керек?`, ans: v, u: "SP", tol: 0, abs: 0.5, how: `${W} / ${w} = ${k} спринт, ⌈${B} / ${k}⌉ = ${v} SP.` }; },
    ],
    s05: [
      (R) => { const K = pick(R, [5, 10, 20, 32, 50, 80]); const E = P.cocomo(K, 1).E; return { q: `Органикалық жоба, ${K} KLOC. COCOMO бойынша еңбек E = 2,4 · KLOC^1,05 = ? (адам-ай)`, ans: E, u: "адам-ай", tol: 0.02, how: `2,4 · ${K}^1,05 = ${dec(E, 2)} адам-ай.` }; },
      (R) => { const E = pick(R, [24, 40, 60, 100, 150]); const T = 2.5 * Math.pow(E, 0.38); return { q: `Еңбек ${E} адам-ай. Жобаның ұзақтығы T = 2,5 · E^0,38 = ? (ай)`, ans: T, u: "ай", tol: 0.02, how: `2,5 · ${E}^0,38 = ${dec(T, 2)} ай.` }; },
      (R) => { const K = pick(R, [8, 16, 25, 40, 60]); const r = P.cocomo(K, 1); return { q: `Органикалық жоба, ${K} KLOC. Орташа команда неше адам? (P = E / T)`, ans: r.P, u: "адам", tol: 0.03, how: `E = ${dec(r.E, 2)}, T = ${dec(r.T, 2)}, P = ${dec(r.P, 2)}.` }; },
    ],
    s06: [
      (R) => { const n = int(R, 3, 30); return { q: `Командада ${n} адам. Неше байланыс арнасы бар?`, ans: P.channels(n), u: "", tol: 0, abs: 0.5, how: `${n} · ${n - 1} / 2 = ${P.channels(n)}.` }; },
      (R) => { const n = int(R, 4, 12), k = int(R, 1, 5); const d = P.channels(n + k) - P.channels(n); return { q: `${n} адамдық командаға ${k} адам қосылды. Арна саны нешеге өседі?`, ans: d, u: "", tol: 0, abs: 0.5, how: `${P.channels(n + k)} − ${P.channels(n)} = ${d}.` }; },
      (R) => { const n = int(R, 4, 25), c = P.channels(n); return { q: `Командада ${c} байланыс арнасы бар. Командада неше адам?`, ans: n, u: "адам", tol: 0, abs: 0.5, how: `n(n − 1) / 2 = ${c} → n = (1 + √(1 + 8 · ${c})) / 2 = ${n}.` }; },
    ],
  };

  U.register({ ns: "se", lessons: L, gen: GEN, P });
})(typeof window !== "undefined" ? window : globalThis);
