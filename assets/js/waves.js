/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 8D академиясы: толқын мен дыбыс (tools/academy/waves.py). Әр сабақтың «8D студиясы» бір ұғымды сегіз өлшеммен ашады:
   1D оқиға, 2D болжам, 3D көру (қолмен басқарылатын симуляция), 4D есту (Web Audio), 5D формула (тірі сандармен), 6D код,
   7D нақты әлем (бейімделетін 3 деңгейлі есеп), 8D түсіндіру және жады (Лейтнер қораптарымен аралықты қайталау).
   Қозғалтқыш - assets/js/career.js: ол осы файлдан кейін жүктеліп, window.AO17SkillTools-тағы құралдарды (root, h) деп шақырады.
   Академия бетінде екі қосымша құрал бар: «map8d» (8D картасы) және «review» (бүгінгі қайталау).
   Физиканың таза функциялары мен есеп генераторлары window.AO17Waves арқылы ашық (tests/academy/waves.test.js).
   Дыбыс тек оқушы батырманы басқанда қосылады, қаттылығы шектеулі. Дерек тек осы құрылғыда: localStorage «ao17:waves». */
(function (G) {
  "use strict";
  const TAU = 2 * Math.PI;
  const V_AIR = 343;   // 20 °C ауадағы дыбыс жылдамдығы, м/с
  const MU = 0.0006;   // модельдегі ішектің сызықтық тығыздығы, кг/м (0,6 г/м)

  // ================================================================ физика (таза функциялар)
  const P = {
    period: (f) => 1 / f,
    soundSpeed: (T) => 331.3 + 0.606 * T,
    wavelength: (v, f) => v / f,
    stringF: (n, L, F, mu) => n / (2 * L) * Math.sqrt(F / mu),
    fretL: (L, p) => L * Math.pow(2, -p / 12),
    beat: (f1, f2) => Math.abs(f1 - f2),
    squareA: (n) => (n % 2 ? 1 / n : 0),
    sawA: (n) => 1 / n,
    gain: (r, z) => 1 / Math.sqrt((1 - r * r) ** 2 + (2 * z * r) ** 2),
    peakR: (z) => (z < Math.SQRT1_2 ? Math.sqrt(1 - 2 * z * z) : 0),
    pendulumT: (L, g) => TAU * Math.sqrt(L / (g || 9.81)),
    dopplerApproach: (f, vs, v) => f * (v || V_AIR) / ((v || V_AIR) - vs),
    dopplerRecede: (f, vs, v) => f * (v || V_AIR) / ((v || V_AIR) + vs),
    dopplerSpeed: (fa, fr, v) => (v || V_AIR) * (fa - fr) / (fa + fr),
    alias: (f, fs) => Math.abs(f - fs * Math.round(f / fs)),
    // N бит дәл 2^N деңгей береді (−1 мен 1 арасы тең бөлікке бөлінеді, өлшем бөліктің ортасына дөңгелектенеді)
    quant: (x, bits) => { const n = Math.pow(2, bits), k = Math.min(n - 1, Math.max(0, Math.floor((x + 1) / 2 * n + 1e-9))); return (2 * k + 1) / n - 1; },
    // өлшемдердің бәрі тонның нөл нүктесіне түсе ме (f = fₛ/2, fₛ, 3fₛ/2 ...): ондай жазбада тон мүлде қалмайды
    silent: (f, fs) => { const k = 2 * f / fs; return k > 0.5 && Math.abs(k - Math.round(k)) < 1e-9; },
    /* өтіп бара жатқан көз: D - көзден тыңдаушының тұсына дейінгі жол (өтіп кетсе, теріс), d - жолдан тыңдаушыға дейін.
       Құлаққа қазір жеткен дыбыс бұрынырақ шыққан: оның шыққан нүктесін табамыз (r - сол дыбыстың жүрген жолы) */
    dopplerPass: (f, vs, D, d) => { const M = vs / V_AIR, q = 1 - M * M, r = (D * M + Math.sqrt(D * D * M * M + q * (D * D + d * d))) / q; return f / (1 - M * (D + M * r) / r); },
    snr: (bits) => 6.02 * bits + 1.76,
    wavBytes: (rate, bits, ch, sec) => rate * bits / 8 * ch * sec,
    oddHarmonicsBelow: (f0, top) => Math.floor((Math.floor(top / f0) + 1) / 2),
  };

  // ================================================================ сандар
  const dec = (x, d) => {
    if (!Number.isFinite(Number(x))) return x === Infinity ? "∞" : x === -Infinity ? "−∞" : "?";
    let s = Number(x).toFixed(d == null ? 2 : d);
    if (s.indexOf(".") >= 0) s = s.replace(/0+$/, "").replace(/\.$/, "");
    const [a, b] = s.replace("-", "").split(".");
    const g = a.length > 4 ? a.replace(/\B(?=(\d{3})+(?!\d))/g, " ") : a;
    return (Number(x) < 0 && Number(s) !== 0 ? "−" : "") + g + (b ? "," + b : "");
  };
  const num = (v) => {
    const t = String(v == null ? "" : v).replace(/\s/g, "").replace(/^[−–]/, "-").replace(",", ".");
    return /^[-+]?(?:\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : null;
  };
  const noNum = (v) => (String(v).trim() ? "Тек сан жаз, бірлігін қоспа. Ондық үтір де, нүкте де жарайды." : "Алдымен жауабыңды жаз.");
  // жауап дұрыс па: tol - салыстырмалы қателік, abs - абсолют шек (нөлге жақын жауаптар үшін)
  const close = (a, b, tol, abs) => a != null && Math.abs(a - b) <= Math.max((tol || 0) * Math.abs(b), abs == null ? 1e-6 : abs);
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  // сан мен оның бірлігі жол соңында бөлінбейді
  const nb = (t) => String(t).replace(/([\p{L}₀₁₂ₙₛζλ]) ([=≈]) (?=[\d−])/gu, "$1\u00a0$2\u00a0").replace(/(\d) (?=\d{3}(?!\d)|(?:Гц|МГц|мс|м\/с|км\/сағ|км|см|мм|м|дБ|бит|с|Н|МБ|°C|%)(?![\p{L}]))/gu, "$1\u00a0");
  const dmy = (iso) => String(iso || "").replace(/^(\d{4})-(\d\d)-(\d\d)$/, "$3.$2.$1");
  const pick = (R, arr) => arr[Math.floor(R() * arr.length)];
  const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  const addDays = (iso, n) => { const d = new Date(iso + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

  // ================================================================ 7D: нақты әлемнің есептері (сабақ, деңгей 1-3, тұқым) -> {q, ans, u, tol, abs, how}
  const GEN = {
    w01: [
      (R) => { const f = pick(R, [110, 200, 250, 400, 500]); return { q: `Камертон ${f} Гц жиілікпен тербеледі. Оның периоды неше миллисекунд?`, ans: 1000 / f, u: "мс", tol: 0.01, how: `T = 1 / f = 1 / ${f} с = ${dec(1000 / f, 3)} мс.` }; },
      (R) => { const T = pick(R, [2, 2.5, 4, 8, 10]); return { q: `Ішектің тербеліс периоды ${dec(T, 1)} мс. Жиілігі неше герц?`, ans: 1000 / T, u: "Гц", tol: 0.01, how: `f = 1 / T = 1 / ${dec(T / 1000, 4)} с = ${dec(1000 / T, 1)} Гц.` }; },
      (R) => { const f = pick(R, [196, 220, 262, 330, 440]), t = pick(R, [1.5, 2, 3]); return { q: `Домбыраның ішегі ${f} Гц-пен ${dec(t, 1)} секунд дірілдеді. Ол неше рет толық тербелді?`, ans: f * t, u: "рет", tol: 0, abs: 0.5, how: `N = f · t = ${f} · ${dec(t, 1)} = ${dec(f * t, 0)}.` }; },
    ],
    w02: [
      (R) => { const t = pick(R, [3, 6, 9, 12]); return { q: `Найзағай жарқылынан ${t} секунд кейін күн күркіреді. Дыбыс жылдамдығы 343 м/с. Найзағай неше километр жерде?`, ans: V_AIR * t / 1000, u: "км", tol: 0.02, how: `s = v · t = 343 · ${t} = ${dec(V_AIR * t, 0)} м ≈ ${dec(V_AIR * t / 1000, 2)} км. Жарық бізге бірден жетеді деп алуға болады.` }; },
      (R) => { const T = pick(R, [-20, 0, 20, 30]), t = pick(R, [1, 2, 3]); const v = P.soundSpeed(T); return { q: `Ауа температурасы ${dec(T, 0)} °C. Шатқалда айқайлап, жаңғырығын ${t} секундтан кейін естідің. Жартасқа дейін неше метр? (v = 331,3 + 0,606 · T)`, ans: v * t / 2, u: "м", tol: 0.02, how: `v = 331,3 + 0,606 · (${dec(T, 0)}) = ${dec(v, 1)} м/с. Дыбыс барып-қайтады: d = v · t / 2 = ${dec(v * t / 2, 0)} м.` }; },
      (R) => { const f = pick(R, [2, 3, 5]); return { q: `Медициналық УДЗ аппараты ${f} МГц жиілікте жұмыс істейді. Дене тінінде дыбыс 1540 м/с жүреді. Толқын ұзындығы неше миллиметр?`, ans: 1540 / (f * 1e6) * 1000, u: "мм", tol: 0.02, how: `λ = v / f = 1540 / ${dec(f * 1e6, 0)} = ${dec(1540 / f / 1e6, 6)} м = ${dec(1540 / f / 1000, 3)} мм. Толқын неғұрлым қысқа болса, сурет соғұрлым ұсақ бөлшекті көрсетеді.` }; },
    ],
    w03: [
      (R) => { const f = pick(R, [110, 147, 196, 220]); return { q: `Ашық ішек ${f} Гц береді. Ішекті дәл ортасынан бассаң (тербелетін бөлігі жарты), жиілік неше герц болады?`, ans: 2 * f, u: "Гц", tol: 0.01, how: `f ∝ 1 / L: ұзындық 2 есе қысқарса, жиілік 2 есе артады: ${2 * f} Гц. Бұл - бір октава.` }; },
      (R) => { const f = pick(R, [110, 147, 196]), k = pick(R, [4, 9, 2.25]); return { q: `Ішектің негізгі жиілігі ${f} Гц. Керілу күшін ${dec(k, 2)} есе арттырсақ, жиілік неше герц болады?`, ans: f * Math.sqrt(k), u: "Гц", tol: 0.01, how: `f ∝ √F: жиілік √${dec(k, 2)} = ${dec(Math.sqrt(k), 2)} есе артады: ${dec(f * Math.sqrt(k), 1)} Гц.` }; },
      (R) => { const L = pick(R, [0.6, 0.7, 0.8]), F = pick(R, [40, 50, 80]); const f = P.stringF(1, L, F, MU); return { q: `Ішектің ұзындығы ${dec(L, 1)} м, керілу күші ${F} Н, сызықтық тығыздығы 0,6 г/м. Негізгі жиілігі неше герц?`, ans: f, u: "Гц", tol: 0.02, how: `v = √(F/μ) = √(${F} / 0,0006) = ${dec(Math.sqrt(F / MU), 1)} м/с; f₁ = v / 2L = ${dec(f, 1)} Гц.` }; },
    ],
    w04: [
      (R) => { const f1 = pick(R, [196, 220, 247]), d = pick(R, [1, 2, 3, 4]); return { q: `Екі ішек ${f1} Гц және ${f1 + d} Гц береді. Секундына неше соғу естіледі?`, ans: d, u: "соғу/с", tol: 0, abs: 0.05, how: `f_соғу = |f₁ − f₂| = |${f1} − ${f1 + d}| = ${d}.` }; },
      (R) => { const b = pick(R, [2, 3, 5]); return { q: `Бірінші ішек 220 Гц. Екіншісімен бірге секундына ${b} соғу естіледі. Екінші ішекті сәл тартқанда (жиілігі артқанда) соғу жиілей түсті. Екінші ішектің бастапқы жиілігі неше герц?`, ans: 220 + b, u: "Гц", tol: 0, abs: 0.05, how: `Мүмкін екі жауап: ${220 - b} не ${220 + b} Гц. Жиілікті арттырғанда айырма өсті, демек екінші ішек онсыз да жоғары: ${220 + b} Гц. Күйге келтіру үшін оны босату керек.` }; },
      (R) => { const d = pick(R, [0.5, 1.5, 2.5]), t = pick(R, [10, 20]); return { q: `Екі камертон 440 Гц және ${dec(440 + d, 1)} Гц. ${t} секундта неше соғу естіледі?`, ans: d * t, u: "соғу", tol: 0, abs: 0.5, how: `Секундына ${dec(d, 1)} соғу, ${t} секундта ${dec(d * t, 0)}.` }; },
    ],
    w05: [
      (R) => { const f = pick(R, [110, 147, 220]), n = pick(R, [2, 3, 5]); return { q: `Нотаның негізгі жиілігі ${f} Гц. Оның ${n}-гармоникасы неше герц?`, ans: n * f, u: "Гц", tol: 0, abs: 0.5, how: `fₙ = n · f₀ = ${n} · ${f} = ${n * f} Гц.` }; },
      (R) => { const n = pick(R, [3, 5, 7, 9]); return { q: `Тік бұрышты толқында ${n}-гармониканың амплитудасы бірінші гармоникадан неше есе кіші?`, ans: n, u: "есе", tol: 0, abs: 0.01, how: `Тік бұрышты толқында тек тақ гармоникалар бар, амплитудасы 1/n: ${n}-гармоника ${n} есе әлсіз.` }; },
      (R) => { const f = pick(R, [220, 440, 1000, 2500]); const k = P.oddHarmonicsBelow(f, 20000); return { q: `Тік бұрышты толқынның негізгі жиілігі ${dec(f, 0)} Гц. 20 000 Гц-ке дейін оның неше гармоникасы бар (біріншісін қоса)?`, ans: k, u: "гармоника", tol: 0, abs: 0.01, how: `Тақ n үшін n · ${dec(f, 0)} ≤ 20 000: n ≤ ${Math.floor(20000 / f)}, оның ішінде ${k} тақ сан бар.` }; },
    ],
    w06: [
      (R) => { const L = pick(R, [1.6, 2, 3.6]); const T = P.pendulumT(L); return { q: `Әткеншектің арқаны ${dec(L, 1)} м (маятник деп ал, g = 9,81 м/с²). Оны қанша секунд сайын итерген дұрыс?`, ans: T, u: "с", tol: 0.02, how: `Меншікті период T = 2π√(L/g) = ${dec(T, 2)} с. Осы ырғақпен итерсең, резонанс болады.` }; },
      (R) => { const z = pick(R, [0.04, 0.1, 0.2, 0.25]); return { q: `Өшу коэффициенті ζ = ${dec(z, 2)}. Жүйені дәл өз жиілігімен (r = 1) тербелтсек, амплитуда дәл сондай тұрақты күш беретін ауытқудан неше есе үлкен?`, ans: 1 / (2 * z), u: "есе", tol: 0.01, how: `r = 1 болғанда A/A₀ = 1 / (2ζ) = ${dec(1 / (2 * z), 1)}.` }; },
      (R) => { const z = pick(R, [0.1, 0.3]), r = pick(R, [0.5, 2]); const g = P.gain(r, z); return { q: `ζ = ${dec(z, 1)}, мәжбүрлеуші жиілік меншікті жиіліктің ${dec(r, 1)} есесі. Күшейту A/A₀ қанша?`, ans: g, u: "", tol: 0.02, how: `A/A₀ = 1 / √((1 − r²)² + (2ζr)²) = ${dec(g, 3)}.` }; },
    ],
    w07: [
      (R) => { const f = pick(R, [500, 600, 800]), vs = pick(R, [20, 25, 30]); const h = P.dopplerApproach(f, vs); return { q: `Сиренасы ${f} Гц жедел жәрдем көлігі саған ${vs} м/с жылдамдықпен жақындап келеді (v = 343 м/с). Сен неше герц естисің?`, ans: h, u: "Гц", tol: 0.002, how: `f' = f · v / (v − vₛ) = ${f} · 343 / ${343 - vs} = ${dec(h, 1)} Гц.` }; },
      (R) => { const f = pick(R, [500, 600, 800]), vs = pick(R, [20, 25, 30]); const h = P.dopplerRecede(f, vs); return { q: `Сиренасы ${f} Гц көлік қасыңнан өтіп, ${vs} м/с жылдамдықпен алыстап барады (v = 343 м/с). Сен неше герц естисің?`, ans: h, u: "Гц", tol: 0.002, how: `f' = f · v / (v + vₛ) = ${f} · 343 / ${343 + vs} = ${dec(h, 1)} Гц.` }; },
      (R) => { const vs = pick(R, [15, 20, 30]); const fa = Math.round(P.dopplerApproach(700, vs) * 10) / 10, fr = Math.round(P.dopplerRecede(700, vs) * 10) / 10; const ans = P.dopplerSpeed(fa, fr); return { q: `Көлік жақындағанда сирена ${dec(fa, 1)} Гц, алыстағанда ${dec(fr, 1)} Гц естілді (v = 343 м/с). Көліктің жылдамдығы неше м/с?`, ans, u: "м/с", tol: 0.03, how: `vₛ = v · (fₐ − f_r) / (fₐ + f_r) = 343 · ${dec(fa - fr, 1)} / ${dec(fa + fr, 1)} = ${dec(ans, 1)} м/с (≈ ${dec(ans * 3.6, 0)} км/сағ).` }; },
    ],
    w08: [
      (R) => { const f = pick(R, [4000, 8000, 15000, 20000]); return { q: `Сигналдағы ең жоғары жиілік ${dec(f, 0)} Гц. Оны бұрмаламай жазу үшін дискретизация жиілігі неше герцтен асуы керек?`, ans: 2 * f, u: "Гц", tol: 0, abs: 0.5, how: `Найквист-Котельников теоремасы: fₛ > 2 · f_max = ${dec(2 * f, 0)} Гц.` }; },
      (R) => { const f = pick(R, [5500, 6000, 7000, 9000]); const a = P.alias(f, 8000); return { q: `Дыбыс 8000 Гц-пен дискретталады. ${dec(f, 0)} Гц-тік тон жазбада қандай жиілік болып естіледі?`, ans: a, u: "Гц", tol: 0, abs: 0.5, how: `f_жалған = |f − fₛ · round(f / fₛ)| = |${f} − 8000 · ${Math.round(f / 8000)}| = ${dec(a, 0)} Гц.` }; },
      (R) => { const m = pick(R, [1, 2, 5]); const b = P.wavBytes(44100, 16, 2, m * 60) / 1e6; return { q: `Концертті 44 100 Гц, 16 бит, стерео форматта ${m} минут жаздың (WAV, сығылмаған). Файл неше мегабайт (1 МБ = 10⁶ байт)?`, ans: b, u: "МБ", tol: 0.02, how: `44 100 · 2 байт · 2 канал · ${m * 60} с = ${dec(b * 1e6, 0)} байт ≈ ${dec(b, 1)} МБ.` }; },
    ],
  };
  function gen(id, level, seed) {
    const g = GEN[id];
    const lv = Math.min(3, Math.max(1, level | 0 || 1));
    const t = g[lv - 1](rng((seed >>> 0) || 1));
    return Object.assign({ level: lv }, t);
  }

  // ================================================================ 8D жады: Лейтнер қораптары (1-5)
  const INTERVAL = [0, 1, 3, 7, 14, 30];   // қорап -> келесі қайталауға дейінгі күн
  function srsAnswer(card, ok, day) {
    const box = ok ? Math.min(5, (card.box || 1) + 1) : 1;
    return { box, due: addDays(day, ok ? INTERVAL[box] : 1), n: (card.n || 0) + 1 };
  }
  // бүлінген жазба қайталауды тоқтатпайды: карта емес мән алынып тасталады, қорап пен күн қалпына келеді
  function srsClean(srs, day) {
    const o = {};
    if (srs && typeof srs === "object" && !Array.isArray(srs)) Object.keys(srs).forEach((k) => {
      const c = srs[k];
      if (c && typeof c === "object" && !Array.isArray(c)) o[k] = { box: [1, 2, 3, 4, 5].includes(c.box) ? c.box : 1, due: /^\d{4}-\d\d-\d\d$/.test(c.due) && !isNaN(Date.parse(c.due)) ? c.due : day, n: Number.isFinite(c.n) ? c.n : 0 };
    });
    return o;
  }
  const srsDue = (srs, day) => Object.keys(srs || {}).filter((k) => (srs[k].due || "") <= day).sort();

  // ================================================================ 7D бейімделу: дұрыс жауап сериясы деңгейді көтереді, қате төмендетеді
  function adapt(st, ok) {
    const s = Object.assign({ lvl: 1, streak: 0, top: 0 }, st);
    if (ok) {
      s.streak++;
      if (s.lvl === 3) s.top = 1;
      if (s.streak >= 2 && s.lvl < 3) { s.lvl++; s.streak = 0; }
    } else { s.streak = 0; s.lvl = Math.max(1, s.lvl - 1); }
    return s;
  }

  // ================================================================ сабақтардың студиясы
  const DIMS = [["Оқиға", "story"], ["Болжам", "predict"], ["Көру", "see"], ["Есту", "hear"], ["Формула", "formula"], ["Код", "code"], ["Нақты әлем", "real"], ["Түсіндіру және жады", "teach"]];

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

  // ---------------------------------------------------------------- Web Audio: бір контекст, шектеулі қаттылық
  let AC = null;
  function audio() {
    if (AC) return AC;
    const C = G.AudioContext || G.webkitAudioContext;
    if (!C) return null;
    try { AC = new C(); } catch (e) { AC = null; }
    return AC;
  }
  function master(ac, level) {
    const g = ac.createGain();
    g.gain.setValueAtTime(0, ac.currentTime);
    g.gain.linearRampToValueAtTime(level == null ? 0.12 : level, ac.currentTime + 0.08);
    g.connect(ac.destination);
    return g;
  }
  function fadeStop(ac, g, nodes) {
    try { g.gain.cancelScheduledValues(ac.currentTime); g.gain.setValueAtTime(g.gain.value, ac.currentTime); g.gain.linearRampToValueAtTime(0, ac.currentTime + 0.06); } catch (e) { /* түйін жабылған */ }
    setTimeout(() => { nodes.forEach((n) => { try { n.stop && n.stop(); } catch (e) { /* тоқтап қойған */ } try { n.disconnect(); } catch (e) { /* */ } }); try { g.disconnect(); } catch (e) { /* */ } }, 90);
  }
  function tone(ac, f, level) {
    const g = master(ac, level), o = ac.createOscillator();
    o.frequency.value = f; o.connect(g); o.start();
    return { o, g, set: (fr, lv) => { o.frequency.setTargetAtTime(fr, ac.currentTime, 0.02); if (lv != null) g.gain.setTargetAtTime(lv, ac.currentTime, 0.03); }, stop: () => fadeStop(ac, g, [o]) };
  }
  // Карплюс-Стронг: шертілген ішектің дыбысы (буфер браузерде есептеледі)
  function pluck(ac, f, seconds) {
    const sr = ac.sampleRate, n = Math.floor(sr * (seconds || 1.6)), N = Math.max(2, Math.round(sr / f));
    const buf = ac.createBuffer(1, n, sr), d = buf.getChannelData(0), R = rng(17), line = new Float32Array(N);
    for (let i = 0; i < N; i++) line[i] = R() * 2 - 1;
    for (let i = 0, k = 0; i < n; i++, k = (k + 1) % N) { const nx = line[(k + 1) % N]; d[i] = line[k]; line[k] = 0.996 * 0.5 * (line[k] + nx); }
    const s = ac.createBufferSource(), g = master(ac, 0.22);
    s.buffer = buf; s.connect(g); s.start();
    s.onended = () => { try { g.disconnect(); } catch (e) { /* */ } };
  }

  // ---------------------------------------------------------------- canvas
  function fit(cv) {
    const dpr = Math.min(2, G.devicePixelRatio || 1), W = Math.max(260, cv.clientWidth || 600), H = Number(cv.dataset.h) || 220;   // canvas.height пиксель тығыздығымен өзгереді, сондықтан бастапқы биіктік data-h-та
    if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.height = H + "px"; }
    const ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    return { ctx, W, H };
  }
  function colors(el) {
    const cs = getComputedStyle(el);
    return { fg: cs.color || "#222", a: cs.getPropertyValue("--a2").trim() || "#7c3aed", a1: cs.getPropertyValue("--a").trim() || "#c4b5fd", mute: "rgba(127,127,127,.45)", bg: cs.getPropertyValue("--bg").trim() || "#fff" };
  }
  function line(ctx, pts, color, w, dash) {
    ctx.beginPath(); ctx.strokeStyle = color; ctx.lineWidth = w || 2; ctx.setLineDash(dash || []);
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); ctx.setLineDash([]);
  }
  function label(ctx, txt, x, y, color, align, bg) {
    ctx.font = "12px Inter, system-ui, sans-serif"; ctx.textAlign = "left";
    // жазу экраннан шықпайды: ені өлшеніп, шетке тисе ішке жылжытылады
    const w = ctx.measureText(txt).width, W = ctx.canvas.width / ctx.getTransform().a, l = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
    const at = Math.max(4, Math.min(W - w - 4, l));
    if (bg) { ctx.fillStyle = bg; ctx.fillRect(at - 4, y - 12, w + 8, 17); }   // сызықтардың үстіндегі жазу оқылсын
    ctx.fillStyle = color; ctx.fillText(txt, at, y);
  }
  // жиі тербелісті бағандармен салу: әр пиксель бағанасында min/max
  function dense(ctx, x0, x1, ymid, amp, fn, t0, t1, color) {
    ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.beginPath();
    const cols = Math.max(1, Math.floor(x1 - x0)), sub = 12;
    for (let c = 0; c < cols; c++) {
      let lo = Infinity, hi = -Infinity;
      for (let s = 0; s <= sub; s++) { const t = t0 + (t1 - t0) * (c + s / sub) / cols, v = fn(t); if (v < lo) lo = v; if (v > hi) hi = v; }
      ctx.moveTo(x0 + c + 0.5, ymid - hi * amp); ctx.lineTo(x0 + c + 0.5, ymid - lo * amp);
    }
    ctx.stroke();
  }

  // ================================================================ сабақтардың конфигурациясы
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const harm = (p) => [1, 2, 3, 4, 5, 6, 7, 8].map((n) => p["a" + n]);
  const LESSONS = {
    tone: {
      id: "w01",
      params: [{ k: "f", t: "Жиілік f", min: 110, max: 880, step: 1, v: 220, u: "Гц" }, { k: "A", t: "Амплитуда A", min: 0, max: 1, step: 0.05, v: 0.6, u: "" }],
      read: (p) => `f = ${p.f} Гц, период T = ${dec(1000 / p.f, 2)} мс, амплитуда A = ${dec(p.A, 2)}.`,
      mean: (p) => {
        if (!p.A) return "Амплитуда нөл: ауаны итеретін ештеңе жоқ, сондықтан дыбыс та жоқ.";
        const st = 12 * Math.log2(p.f / 440), a = Math.abs(st);
        return `Бір секундқа ${p.f} толық тербеліс сыяды. ${a < 0.05 ? `Бұл - ${p.f === 440 ? "дәл" : "дерлік"} «ля» нотасы.` : `«Ля» нотасынан (440 Гц) шамамен ${dec(a, 1)} жарты тон ${st < 0 ? "төмен, дыбысы жуанырақ" : "жоғары, дыбысы жіңішкерек"}.`}`;
      },
      tries: [
        ["Экранда 10 мс көрінеді. Оған дәл үш толық тербеліс сыйғыз.", (p) => Math.abs(p.f - 300) <= 3, "10 мс - секундтың жүзден бірі. Үш тербеліс сыйса, секундына үш жүз болғаны: жиілік дегеніміз осы санақ."],
        ["Период 2 мс-тан ұзақ, бірақ 2,1 мс-тан қысқа болсын, ал дыбыс мүлде естілмесін.", (p) => 1000 / p.f > 2 && 1000 / p.f < 2.1 && p.A === 0, "Период пен жиілік дыбыстың бар-жоғын айтпайды: ауытқу нөл болса, олар тек қағаздағы сан."],
        ["f-ті тағы 100 Гц-ке көтергенде T 0,2 мс-тан аз қысқаратын ең төменгі жиілікті тап (±15 Гц).", (p) => Math.abs(p.f - 659) <= 15, "Шегі 659 Гц шамасында. 110 Гц-тен 210 Гц-ке өту периодты 4,3 мс қысқартады, ал 700-ден 800-ге өту - бар болғаны 0,18 мс. T = 1 / f түзу сызық емес."],
      ],
      goal: (p) => Math.abs(p.f - 440) <= 2 && p.A >= 0.3,
      draw(ctx, W, H, p, t, C) {
        const mid = H / 2, fv = p.f / 220;   // экранда 220 есе баяу
        const y = mid - p.A * 70 * Math.sin(TAU * fv * t);
        line(ctx, [[34, mid - 80], [34, mid + 80]], C.mute, 1, [3, 4]);
        ctx.fillStyle = C.a; ctx.beginPath(); ctx.arc(34, y, 10, 0, TAU); ctx.fill();
        label(ctx, "220 есе баяу", 34, 14, C.fg, "center");
        const x0 = 80, x1 = W - 12, ms = 10;
        line(ctx, [[x0, mid], [x1, mid]], C.mute, 1);
        const pts = []; for (let x = x0; x <= x1; x++) { const tt = (x - x0) / (x1 - x0) * ms / 1000; pts.push([x, mid - p.A * 70 * Math.sin(TAU * p.f * tt)]); }
        line(ctx, pts, C.a, 2);
        const Tpx = (1000 / p.f) / ms * (x1 - x0);
        line(ctx, [[x0, mid + 84], [x0 + Tpx, mid + 84]], C.fg, 1.5);
        label(ctx, `T = ${dec(1000 / p.f, 2)} мс`, x0 + Tpx / 2, mid + 98, C.fg, "center");
        label(ctx, "уақыт: 0 ... 10 мс", x1, 14, C.fg, "right");
      },
      sound: (ac, p) => { const s = tone(ac, p.f, 0.14 * p.A); return { set: (q) => s.set(q.f, 0.14 * q.A), stop: s.stop }; },
      formula: { show: (p) => `T = 1 / f = 1 / ${p.f} Гц`, ask: "Қазіргі f үшін T неше миллисекунд?", u: "мс", ans: (p) => 1000 / p.f, tol: 0.01 },
      code: {
        pre: "// t секундтағы ауытқу\nfunction y(t) {\n  return A * Math.sin(", post: " * t);\n}",
        opts: [["2 * Math.PI * f", (p, t) => p.A * Math.sin(TAU * p.f * t)], ["f", (p, t) => p.A * Math.sin(p.f * t)], ["Math.PI * f", (p, t) => p.A * Math.sin(Math.PI * p.f * t)], ["2 * Math.PI / f", (p, t) => p.A * Math.sin(TAU / p.f * t)]],
        probe: (p, fn) => [["y(T/4)", fn(p, 1 / p.f / 4)]],
      },
    },
    wave: {
      id: "w02",
      params: [{ k: "f", t: "Жиілік f", min: 50, max: 2000, step: 1, v: 440, u: "Гц" }, { k: "T", t: "Ауа температурасы", min: -40, max: 40, step: 1, v: 20, u: "°C" }],
      read: (p) => { const v = P.soundSpeed(p.T); return `v = ${dec(v, 1)} м/с, f = ${p.f} Гц, толқын ұзындығы λ = ${dec(v / p.f, 3)} м.`; },
      mean: (p) => {
        const lam = P.soundSpeed(p.T) / p.f, dv = P.soundSpeed(p.T) - P.soundSpeed(20);
        return `${lam > 4 ? "Бір толқын 4 метрлік экранға сыймайды: бас дыбыстың толқыны бөлмедей ұзын." : `4 метрлік экранға шамамен ${dec(4 / lam, 1)} толқын сыяды.`} ${dv ? `20 °C-пен салыстырғанда жылдамдық айырмасы ${dv > 0 ? "+" : ""}${dec(dv, 1)} м/с, сондықтан толқын ${dec(Math.abs(dv) / P.soundSpeed(20) * 100, 1)}%-ға ${dv > 0 ? "ұзарды" : "қысқарды"}.` : "Ауа жылынса не суыса, толқын да өзгереді: температураны жылжытып көр."}`;
      },
      tries: [
        ["Толқыны 4 метрлік экранға сыймайтын тон тап.", (p) => P.soundSpeed(p.T) / p.f > 4, "Бас дыбыстың толқыны бөлмедей ұзын, сондықтан ол бұрыш пен есіктің жиегін оңай айналып өтеді. Қабырға да бас дыбысты нашар ұстайды: көрші бөлмеден көбіне бас қана естіледі."],
        ["Ауаны −40 °C-қа дейін суыт та, толқын ұзындығын 1 метрге (±2%) келтір.", (p) => p.T === -40 && Math.abs(P.soundSpeed(p.T) / p.f - 1) <= 0.02, "λ = v / f: ауа v-ны өзгертті, сен f-пен орнын толтырдың. Бір ұзындыққа әр ауа райында әртүрлі нота сәйкес келеді."],
        ["440 Гц-ке тимей, толқын ұзындығын 0,8 метрден асыр.", (p) => p.f === 440 && P.soundSpeed(p.T) / p.f > 0.8, "20 °C-тан 35 °C-қа дейін жылыған ауа толқынды 3%-ға жуық қана ұзартады. Жиіліктің әсері әлдеқайда күшті, бірақ күйге келтіруде 3% те көп: бұл жарты тонның жартысындай."],
      ],
      goal: (p) => Math.abs(P.soundSpeed(p.T) / p.f - 1) <= 0.02,
      draw(ctx, W, H, p, t, C) {
        const v = P.soundSpeed(p.T), lam = v / p.f, span = 4, k = TAU / (lam / span * W), wv = TAU * 0.6;
        const amp = Math.min(12, 0.6 / k);   // бөлшектер бірін-бірі басып озбайды: a · k < 1
        for (let row = 0; row < 5; row++) for (let i = 0; i < 70; i++) {
          const x0 = (i + 0.5) / 70 * W, x = x0 + amp * Math.sin(k * x0 - wv * t);
          ctx.fillStyle = C.a; ctx.globalAlpha = 0.85; ctx.fillRect(x - 1.5, 26 + row * 14, 3, 3);
        }
        ctx.globalAlpha = 1;
        // қысым бөлшектер жиі тұрған жерде жоғары: тығыздық cos = −1 болғанда ең үлкен
        const mid = 150, pts = []; for (let x = 0; x <= W; x += 1) pts.push([x, mid + 30 * Math.cos(k * x - wv * t)]);
        line(ctx, [[0, mid], [W, mid]], C.mute, 1); line(ctx, pts, C.a, 2);
        const lpx = lam / span * W;
        if (lpx < W - 20) { line(ctx, [[10, mid + 44], [10 + lpx, mid + 44]], C.fg, 1.5); label(ctx, `λ = ${dec(lam, 2)} м`, 10 + lpx / 2, mid + 60, C.fg, "center"); }
        else label(ctx, `λ = ${dec(lam, 2)} м (экраннан ұзын)`, 10, mid + 60, C.fg);
        label(ctx, "ауа бөлшектері (экран ені 4 м)", 8, 14, C.fg); label(ctx, "қысым", W - 8, 112, C.fg, "right");
      },
      sound: (ac, p) => { const s = tone(ac, p.f, 0.1); return { set: (q) => s.set(q.f), stop: s.stop }; },
      formula: { show: (p) => `v = 331,3 + 0,606 · (${dec(p.T, 0)});  λ = v / f = v / ${p.f}`, ask: "λ неше сантиметр?", u: "см", ans: (p) => 100 * P.soundSpeed(p.T) / p.f, tol: 0.02 },
      code: {
        pre: "const v = 331.3 + 0.606 * T;   // м/с\nconst lambda = ", post: ";   // метр",
        opts: [["v / f", (p) => P.soundSpeed(p.T) / p.f], ["v * f", (p) => P.soundSpeed(p.T) * p.f], ["f / v", (p) => p.f / P.soundSpeed(p.T)], ["1 / f", (p) => 1 / p.f]],
        probe: (p, fn) => [["lambda, м", fn(p)]],
      },
    },
    string: {
      id: "w03",
      params: [{ k: "n", t: "Мода n", min: 1, max: 6, step: 1, v: 1, u: "" }, { k: "F", t: "Керілу күші F", min: 20, max: 120, step: 1, v: 60, u: "Н" }, { k: "p", t: "Перне (жарты тон)", min: 0, max: 12, step: 1, v: 0, u: "" }],
      L: 0.7,
      len: (p) => P.fretL(0.7, p.p),
      read(p) { const L = this.len(p); return `L = ${dec(L, 3)} м, n = ${p.n}, f₁ = ${dec(P.stringF(1, L, p.F, MU), 1)} Гц, fₙ = ${dec(P.stringF(p.n, L, p.F, MU), 1)} Гц, түйін саны ${p.n + 1}.`; },
      mean(p) {
        const f1 = P.stringF(1, this.len(p), p.F, MU), d = f1 - 220;
        return `${p.n === 1 ? "Ішек тұтас бір доға болып тербеледі." : `Ішек ${p.n} тең бөлікке бөлініп тербеледі. Дыбысы негізгі жиіліктен ${p.n} есе жоғары.`} ${Math.abs(d) <= 2 ? "Негізгі жиілік 220 Гц-ке күйленген." : `Негізгі жиілік 220 Гц-тен ${dec(Math.abs(d), 1)} Гц ${d > 0 ? "жоғары" : "төмен"}.`}`;
      },
      tries: [
        ["Керілу мен пернеге тимей, 1000 Гц-тен жоғары дыбыс шығар.", (p) => p.F === 60 && p.p === 0 && P.stringF(p.n, 0.7, 60, MU) > 1000, "Ашық ішектің өзінде биік дыбыстар жасырынып тұр. Түйін тұрған жерге саусақ ұшын жеңіл тигізіп шертсең, негізгі дыбыс өшіп, солар қалады: бұл - флажолет."],
        ["5-пернені басып тұрып, негізгі жиілікті бәрібір 220 Гц-ке (±2 Гц) келтір.", (p) => p.p === 5 && Math.abs(P.stringF(1, P.fretL(0.7, 5), p.F, MU) - 220) <= 2, "Бір нотаға бірнеше жол апарады: перне биіктеткен дыбысты босаңқы ішек орнына қайтарды. Ол үшін керілу 60 Н-дан 32 Н-ға дейін, екі есеге жуық азайды."],
        ["Ашық ішектің 3-модасындағы дыбысты (677,6 Гц ± 3 Гц) 2-модада қайтала, F = 60 Н қалсын.", (p) => p.n === 2 && p.F === 60 && Math.abs(P.stringF(2, P.fretL(0.7, p.p), 60, MU) - 677.6) <= 3, "7 жарты тон жиілікті 1,498 есе көтереді, бұл 3 / 2-ге өте жақын. Домбыраның екі ішегін квинтаға күйлегенде де дәл осы аралықты іздейді."],
      ],
      goal(p) { return p.n === 3 && Math.abs(P.stringF(1, this.len(p), p.F, MU) - 220) <= 2; },
      draw(ctx, W, H, p, t, C) {
        const L = this.len(p), x0 = 20, xb = W - 20, xp = xb - (xb - x0) * L / 0.7, mid = H / 2 - 10, amp = 50 * (reduce() ? 1 : Math.cos(TAU * 0.7 * t));   // қозғалыссыз режимде ішек шеткі қалпында тұрады
        line(ctx, [[x0, mid], [xp, mid]], C.mute, 2);
        ctx.fillStyle = C.fg; ctx.fillRect(x0 - 4, mid - 16, 4, 32); ctx.fillRect(xb, mid - 16, 4, 32);
        if (p.p) { ctx.fillStyle = C.a; ctx.beginPath(); ctx.arc(xp, mid, 6, 0, TAU); ctx.fill(); label(ctx, `перне: ${p.p} жарты тон`, xp, mid - 60, C.fg, "center"); }
        const wave = (h) => { const pts = []; for (let i = 0; i <= 240; i++) pts.push([xp + (xb - xp) * i / 240, mid - h * Math.sin(p.n * Math.PI * i / 240)]); return pts; };
        line(ctx, wave(50), C.mute, 1, [4, 4]); line(ctx, wave(-50), C.mute, 1, [4, 4]);   // шеткі қалпы: шоқтар бірден көрінеді
        line(ctx, wave(amp), C.a, 2.5);
        for (let i = 0; i <= p.n; i++) { const x = xp + (xb - xp) * i / p.n; ctx.fillStyle = C.fg; ctx.beginPath(); ctx.arc(x, mid, 3.5, 0, TAU); ctx.fill(); }
        label(ctx, `түйін: ${p.n + 1} · шоқ: ${p.n}`, x0, H - 10, C.fg);
        label(ctx, `fₙ = ${dec(P.stringF(p.n, L, p.F, MU), 1)} Гц`, W - 20, H - 10, C.fg, "right");
      },
      sound(ac, p) { const self = this, s = tone(ac, P.stringF(p.n, self.len(p), p.F, MU), 0.1); return { set: (q) => s.set(P.stringF(q.n, self.len(q), q.F, MU)), stop: s.stop }; },
      extra: { label: "Ішекті шерту", run(ac, p) { pluck(ac, P.stringF(1, this.len(p), p.F, MU), 1.8); } },
      formula: { show(p) { return `fₙ = n / (2L) · √(F / μ) = ${p.n} / (2 · ${dec(this.len(p), 3)}) · √(${p.F} / 0,0006)`; }, ask: "fₙ неше герц?", u: "Гц", ans(p) { return P.stringF(p.n, this.len(p), p.F, MU); }, tol: 0.01 },
      code: {
        pre: "// L - метр, F - ньютон, mu - кг/м\nconst f1 = ", post: " / (2 * L);",
        opts: [["Math.sqrt(F / mu)", (p, L) => Math.sqrt(p.F / MU) / (2 * L)], ["F / mu", (p, L) => p.F / MU / (2 * L)], ["Math.sqrt(mu / F)", (p, L) => Math.sqrt(MU / p.F) / (2 * L)], ["Math.sqrt(F * mu)", (p, L) => Math.sqrt(p.F * MU) / (2 * L)]],
        probe(p, fn) { return [["f1, Гц", fn(p, this.len(p))]]; },
      },
    },
    beats: {
      id: "w04",
      params: [{ k: "f2", t: "Екінші ішек f₂", min: 212, max: 228, step: 0.1, v: 223.5, u: "Гц" }],
      f1: 220,
      read: (p) => `f₁ = 220 Гц, f₂ = ${dec(p.f2, 1)} Гц, секундына ${dec(P.beat(220, p.f2), 1)} соғу.`,
      mean: (p) => {
        const d = P.beat(220, p.f2);
        return d < 0.05 ? "Екі ішек бір нотада: толқу жоқ, дыбыс тегіс." : `Бір «уау» ${dec(1 / d, 2)} с созылады. ${d < 1 ? "Соғу өте баяу: оны байқау үшін ұзағырақ тыңда." : d <= 5 ? "Мұндай соғуды іштей санап шығуға болады." : "Соғу жиі: құлақ оны санай алмай, діріл деп қабылдай бастайды."}`;
      },
      tries: [
        ["Бір «уау» 4 секундтан ұзақ созылсын, бірақ соғу мүлде жоғалып кетпесін.", (p) => { const d = P.beat(220, p.f2); return d > 0.05 && d < 0.249; }, "0,2 Гц айырманы екі нотаны кезек тыңдап білу қиын. Соғу оны 5 секундтық толқуға айналдырып, санауға келетін етті."],
        ["Досың 10 секундта 13 соғу санады. Оның екінші ішегінің жиілігін қой.", (p) => Math.abs(P.beat(220, p.f2) - 1.3) < 0.05, "Бұл сұрақтың екі дұрыс жауабы бар: 218,7 Гц және 221,3 Гц. Ұзақ санаған сайын айырма да дәлірек шығады."],
        ["Секундына 3,5 соғу қалсын, ал екінші ішек біріншіден төмен тұрсын.", (p) => p.f2 < 220 && Math.abs(P.beat(220, p.f2) - 3.5) < 0.05, "Соғуға қарап екі күйді ажырата алмайсың. Сондықтан музыкант ішекті сәл бұрап, соғудың жиілегенін не сирегенін тыңдайды."],
      ],
      goal: (p) => Math.abs(p.f2 - 220) <= 0.25,
      draw(ctx, W, H, p, t, C) {
        const d = p.f2 - 220, span = 2;
        const f1 = (tt) => Math.sin(TAU * 220 * tt), f2 = (tt) => Math.sin(TAU * p.f2 * tt);
        dense(ctx, 10, W - 10, 32, 12, f1, 0, span, C.mute);
        dense(ctx, 10, W - 10, 76, 12, f2, 0, span, C.mute);
        dense(ctx, 10, W - 10, 146, 24, (tt) => f1(tt) + f2(tt), 0, span, C.a);
        const env = []; for (let x = 10; x <= W - 10; x += 2) { const tt = (x - 10) / (W - 20) * span; env.push([x, 146 - 48 * Math.abs(Math.cos(Math.PI * d * tt))]); }
        line(ctx, env, C.fg, 1.2, [4, 3]);
        const ph = 10 + ((t % span) / span) * (W - 20); line(ctx, [[ph, 94], [ph, H - 24]], C.fg, 1);
        label(ctx, "f₁ = 220 Гц", 12, 14, C.fg); label(ctx, `f₂ = ${dec(p.f2, 1)} Гц`, 12, 58, C.fg);
        label(ctx, `қосындысы: 2 секундта ${dec(Math.abs(d) * span, 1)} соғу`, 12, H - 8, C.fg);
      },
      sound: (ac, p) => {
        const g = master(ac, 0.1), a = ac.createOscillator(), b = ac.createOscillator();
        a.frequency.value = 220; b.frequency.value = p.f2; a.connect(g); b.connect(g); a.start(); b.start();
        return { set: (q) => b.frequency.setTargetAtTime(q.f2, ac.currentTime, 0.02), stop: () => fadeStop(ac, g, [a, b]) };
      },
      formula: { show: (p) => `f_соғу = |f₁ − f₂| = |220 − ${dec(p.f2, 1)}|`, ask: "Секундына неше соғу?", u: "соғу/с", ans: (p) => P.beat(220, p.f2), tol: 0.01, abs: 0.05 },
      code: {
        pre: "// екі ішектің соғу жиілігі\nconst beat = ", post: ";",
        opts: [["Math.abs(f1 - f2)", (a, b) => Math.abs(a - b)], ["f1 + f2", (a, b) => a + b], ["(f1 + f2) / 2", (a, b) => (a + b) / 2], ["f1 - f2", (a, b) => a - b]],
        probe: (p, fn) => [[`f1 = 220, f2 = ${dec(p.f2, 1)}`, fn(220, p.f2)], [`f1 = ${dec(p.f2, 1)}, f2 = 220`, fn(p.f2, 220)]],
      },
    },
    timbre: {
      id: "w05",
      params: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ k: "a" + n, t: `${n}-гармоника`, min: 0, max: 1, step: 0.01, v: n === 1 ? 1 : 0, u: "" })),
      presets: [["Таза синус (сыбызғыға жақын)", [1, 0, 0, 0, 0, 0, 0, 0]], ["Тік бұрышты", [1, 2, 3, 4, 5, 6, 7, 8].map(P.squareA)], ["Домбыраға ұқсас (модель)", [1, 0.62, 0.48, 0.3, 0.22, 0.12, 0.08, 0.05]]],
      read: (p) => `${harm(p).map((a, i) => `a${"₁₂₃₄₅₆₇₈"[i]} = ${dec(a, 2)}`).join("; ")}. ${p.a1 ? `Ара тісті мақсаттан ауытқуы: ${dec(LESSONS.timbre.err(p), 3)}.` : "1-гармоника нөл, сондықтан мақсатпен салыстыратын негіз жоқ."}`,
      mean: (p) => {
        const on = harm(p).map((a, i) => (a > 0 ? i + 1 : 0)).filter(Boolean), g = on.reduce(gcd, 0);
        if (!on.length) return "Барлық гармоника нөлде: дыбыс жоқ. Кемінде біреуін көтер.";
        if (on.length === 1) return `Бір ғана гармоника қалды: ${on[0] * 220} Гц-тік таза синус, «бояуы» жоқ.`;
        if (g > 1) return `Қосындысы секундына ${g * 220} рет қайталанады: нотаның өзі биіктеп кетті.`;
        if (!p.a1) return "220 Гц-тің өзі жоқ, бірақ толқын бәрібір секундына 220 рет қайталанады: нота сақталды.";
        if (LESSONS.timbre.err(p) <= 0.06) return "Ара тісті толқынға өте жақын: ащы, ызыңдаған дыбыс.";
        return on.every((n) => n % 2) ? "Жұп гармоникалар жоқ: дыбыс «қуыс», кларнетке ұқсас." : "Нота сол қалпында, 220 Гц: гармоникалар оның «бояуын» ғана өзгертеді.";
      },
      tries: [
        ["Тек жұп гармоникаларды қалдыр, кемінде екеуі 0,1-ден кем болмасын. Графиктің неше рет қайталанғанын сана.", (p) => { const a = harm(p); return [0, 2, 4, 6].every((i) => !a[i]) && a.filter((x) => x >= 0.0999).length >= 2; }, "Толқын секундына 220 емес, 440 рет қайталанады, сондықтан құлақ оны бояуы бөлек сол нота емес, октава жоғары нота деп естиді. 4 пен 8 ғана қалса, тағы бір октава жоғары."],
        ["1-гармониканы мүлде өшір, бірақ толқын бәрібір секундына 220 рет қайталансын. Қосылған гармоникалар 0,1-ден кем болмасын.", (p) => { const on = harm(p).map((a, i) => (a >= 0.0999 ? i + 1 : 0)).filter(Boolean); return !p.a1 && harm(p).every((a) => !a || a >= 0.0999) && on.length >= 2 && on.reduce(gcd, 0) === 1; }, "Дыбыста 220 Гц жоқ, ал құлақ нотаны көбіне бәрібір 220 Гц деп естиді. Кішкентай динамик жеткізе алмайтын басты да осылай «естиміз»."],
        ["Төрт гармониканы нөлде қалдырып, ара тісті мақсаттан ауытқуды 0,12-ден азайт.", (p) => p.a1 > 0 && harm(p).filter((a) => !a).length === 4 && LESSONS.timbre.err(p) < 0.12, "Алғашқы төрт гармоника толқынның негізгі пішінін береді, жоғарылары тек қырын өткірлейді."],
      ],
      err: (p) => { const a = harm(p), m = Math.max(1e-9, a[0]); return Math.sqrt(a.reduce((s, x, i) => s + (x / m - P.sawA(i + 1)) ** 2, 0) / 8); },
      goal(p) { return p.a1 > 0 && this.err(p) <= 0.06; },
      draw(ctx, W, H, p, t, C) {
        const a = harm(p), mx = a.reduce((s, x) => s + x, 0) || 1, mid = 72, w = W - 20;
        const pts = []; for (let x = 0; x <= w; x += 1.5) { const ph = x / w * 2; pts.push([10 + x, mid - 46 / mx * a.reduce((s, an, i) => s + an * Math.sin(TAU * (i + 1) * (ph + t * 0.3)), 0)]); }
        line(ctx, [[10, mid], [W - 10, mid]], C.mute, 1); line(ctx, pts, C.a, 2);
        const bw = (W - 40) / 8, base = H - 18;
        for (let i = 0; i < 8; i++) {
          const x = 20 + i * bw, h = a[i] * 70, tg = P.sawA(i + 1) * 70 * (a[0] || 1);
          ctx.fillStyle = C.a; ctx.fillRect(x + 4, base - h, bw - 10, h);
          ctx.strokeStyle = C.fg; ctx.setLineDash([3, 3]); ctx.strokeRect(x + 4, base - tg, bw - 10, tg); ctx.setLineDash([]);
          label(ctx, String(i + 1), x + bw / 2 - 2, base + 13, C.fg, "center");
        }
        label(ctx, "үзік сызық: мақсат (ара тісті)", W - 10, 14, C.fg, "right");
      },
      sound: (ac, p) => {
        const g = master(ac, 0.1), o = ac.createOscillator();
        const apply = (q) => { const im = new Float32Array(9), re = new Float32Array(9); harm(q).forEach((a, i) => { im[i + 1] = a; }); try { o.setPeriodicWave(ac.createPeriodicWave(re, im)); } catch (e) { /* бос спектр */ } };
        o.frequency.value = 220; apply(p); o.connect(g); o.start();
        return { set: apply, stop: () => fadeStop(ac, g, [o]) };
      },
      top: (p) => { const a = harm(p), m = Math.max(...a); return m > 0 ? a.map((x, i) => (x === m ? i + 1 : 0)).filter(Boolean) : []; },   // тең күшті бірнеше гармоника болуы мүмкін
      formula: {
        show: (p) => { const n = LESSONS.timbre.top(p); return `x(t) = Σ aₙ · sin(2π · n · f₀ · t),  f₀ = 220 Гц; ${n.length ? `ең күшті${n.length > 1 ? "лері тең" : ""}: n = ${n.join(", ")}` : "бәрі нөлде"}`; },
        ask: "Ең күшті гармониканың жиілігі неше герц?", u: "Гц", ans: (p) => { const n = LESSONS.timbre.top(p); return n.length ? 220 * n[0] : null; }, also: (p) => LESSONS.timbre.top(p).map((n) => 220 * n), none: "Барлық гармоника нөлде: алдымен 3D-де біреуін көтер.", tol: 0, abs: 0.5,
      },
      code: {
        pre: "for (let n = 1; n <= 8; n++)\n  y += a[n] * Math.sin(2 * Math.PI * ", post: " * t);",
        opts: [["n * f0", (n) => n * 220], ["f0 / n", (n) => 220 / n], ["f0 + n", (n) => 220 + n], ["n", (n) => n]],
        probe: (p, fn) => [["3-гармониканың жиілігі, Гц", fn(3)], ["5-гармониканың жиілігі, Гц", fn(5)]],
      },
    },
    resonance: {
      id: "w06",
      params: [{ k: "r", t: "Жиіліктер қатынасы r = f / f₀", min: 0.2, max: 2.5, step: 0.01, v: 0.6, u: "" }, { k: "z", t: "Өшу ζ", min: 0.03, max: 0.7, step: 0.01, v: 0.25, u: "" }],
      read: (p) => `r = ${dec(p.r, 2)}, ζ = ${dec(p.z, 2)}, күшейту A/A₀ = ${dec(P.gain(p.r, p.z), 2)}; ең үлкені r ≈ ${dec(P.peakR(p.z), 2)} тұсында.`,
      mean: (p) => {
        const g = P.gain(p.r, p.z), pk = P.gain(P.peakR(p.z), p.z);
        if (g >= 0.95 * pk && pk > 1.2) return "Итеру жүйенің өз ырғағына түсті: әр итеріс алдыңғысына қосылып, тербеліс жиналады.";
        if (g >= 1 && pk <= 1.2) return "Өшу күшті: шың бар, бірақ өте аласа, сондықтан тербеліс жинала алмайды.";
        if (g < 1) return p.r > 1 ? "Итеру тым жиі: жүк ілесіп үлгермейді, тұрақты күш беретін ауытқудан да аз тербеледі." : "Өшу күшті: тербеліс жинала алмайды.";
        if (p.r > P.peakR(p.z) && p.r <= 1) return "Итеру өз ырғағына жақын, бірақ өшу энергияның көбін жұтады: шың аласа әрі жайпақ.";
        return p.r < 1 ? "Итеру баяу: жүк күшке ілесіп қана қозғалады, тербеліс аз жиналады." : "Итеру өз ырғағынан жиілеп кетті: күштің бір бөлігі тербеліске кедергі жасайды.";
      },
      tries: [
        ["Өшу ζ = 0,25 қалсын. Күшейтуді 2-ден асыр.", (p) => p.z === 0.25 && P.gain(p.r, p.z) > 2.0005, "r = 1 болғанда күшейту дәл 2, ал шыңы сәл солға ығысқан: r ≈ 0,94 тұсында 2,07. Өшу күшейген сайын шың осылай жылжиды."],
        ["Өшуді ең аз мәнге түсір де, күшейтуді бәрібір 0,5-тен төмен ұста.", (p) => p.z === 0.03 && P.gain(p.r, p.z) < 0.5, "Меншікті жиіліктен әлдеқайда жиі итерсең, жүйе үлгермейді. Аспап пен моторды дірілден қорғайтын жұмсақ тірек осыған сүйенеді."],
        ["r = 1 қалпында күшейтуді 1-ден асырма.", (p) => p.r === 1 && P.gain(p.r, p.z) <= 1.0005, "Өшу жеткілікті болса, дәл өз ырғағында итерген күш те тербелісті өсіре алмайды. Ғимараттағы демпфердің міндеті осы."],
      ],
      goal: (p) => { if (p.z > 0.2) return false; const pk = P.gain(P.peakR(p.z), p.z); return P.gain(p.r, p.z) >= 0.95 * pk; },
      draw(ctx, W, H, p, t, C) {
        const x0 = 110, x1 = W - 12, y0 = H - 24, top = 18, gmax = Math.max(4, P.gain(P.peakR(p.z), p.z) * 1.05);
        const X = (r) => x0 + (r - 0.2) / 2.3 * (x1 - x0), Y = (g) => y0 - Math.min(g, gmax) / gmax * (y0 - top);
        line(ctx, [[x0, y0], [x1, y0]], C.mute, 1); line(ctx, [[x0, y0], [x0, top]], C.mute, 1);
        const mark = [2, 5, 10, 15].filter((g) => g <= gmax * 0.95).pop();   // тік осьтің белгілері: 1 (тұрақты күштегі ауытқу) және дөңгелек сан
        [1, mark].forEach((g) => { line(ctx, [[x0, Y(g)], [x1, Y(g)]], C.mute, 0.5); label(ctx, String(g), x0 - 6, Y(g) + 4, C.fg, "right"); });
        label(ctx, "A/A₀", x0 + 4, 14, C.fg); label(ctx, "r = 2", X(2), y0 + 14, C.fg, "center");
        const pts = []; for (let r = 0.2; r <= 2.5; r += 0.01) pts.push([X(r), Y(P.gain(r, p.z))]);
        line(ctx, pts, C.a, 2);
        line(ctx, [[X(1), y0], [X(1), top]], C.mute, 1, [3, 3]); label(ctx, "r = 1", X(1), y0 + 14, C.fg, "center");
        ctx.fillStyle = C.fg; ctx.beginPath(); ctx.arc(X(p.r), Y(P.gain(p.r, p.z)), 5, 0, TAU); ctx.fill();
        const g = P.gain(p.r, p.z), amp = Math.min(1, g / gmax) * 70, y = H / 2 + amp * Math.sin(TAU * 0.8 * p.r * t);
        line(ctx, [[46, 8], [46, y - 12]], C.mute, 2, [2, 2]);
        ctx.fillStyle = C.a; ctx.fillRect(30, y - 12, 32, 24);
        label(ctx, "A/A₀ = " + dec(g, 2), 46, H - 6, C.fg, "center");
      },
      sound: (ac, p) => {
        const lv = (q) => 0.03 + 0.12 * Math.min(1, P.gain(q.r, q.z) / P.gain(P.peakR(0.03), 0.03) * 3);
        const s = tone(ac, 300 * p.r, lv(p));
        return { set: (q) => s.set(300 * q.r, lv(q)), stop: s.stop };
      },
      formula: { show: (p) => `A / A₀ = 1 / √((1 − r²)² + (2ζr)²),  r = ${dec(p.r, 2)}, ζ = ${dec(p.z, 2)}`, ask: "Қазіргі күшейту A/A₀ қанша?", u: "", ans: (p) => P.gain(p.r, p.z), tol: 0.03 },
      code: {
        pre: "const gain = 1 / Math.sqrt((1 - r * r) ** 2 + ", post: ");",
        opts: [["(2 * z * r) ** 2", (p) => P.gain(p.r, p.z)], ["2 * z * r", (p) => 1 / Math.sqrt((1 - p.r * p.r) ** 2 + 2 * p.z * p.r)], ["z * r", (p) => 1 / Math.sqrt((1 - p.r * p.r) ** 2 + p.z * p.r)], ["(z * r) ** 2", (p) => 1 / Math.sqrt((1 - p.r * p.r) ** 2 + (p.z * p.r) ** 2)]],
        probe: (p, fn) => [["gain", fn(p)]],
      },
    },
    doppler: {
      id: "w07",
      params: [{ k: "f", t: "Сирена жиілігі f", min: 300, max: 1000, step: 10, v: 700, u: "Гц" }, { k: "vs", t: "Көліктің жылдамдығы", min: 0, max: 100, step: 0.5, v: 25, u: "м/с" }],
      read: (p) => `f = ${p.f} Гц, vₛ = ${dec(p.vs, 1)} м/с (${dec(p.vs * 3.6, 0)} км/сағ): жақындағанда ${dec(P.dopplerApproach(p.f, p.vs), 1)} Гц, алыстағанда ${dec(P.dopplerRecede(p.f, p.vs), 1)} Гц.`,
      goal: (p) => Math.abs(P.dopplerApproach(p.f, p.vs) / p.f - Math.pow(2, 1 / 12)) <= 0.004,
      heard: 0, u: 0.25, last: 0, W: 600,
      mean: (p) => {
        if (!p.vs) return "Көлік орнында тұр: толқындар жан-жаққа бірдей тарайды, нота өзгермейді.";
        const st = (x) => dec(Math.abs(12 * Math.log2(x / p.f)), 2);
        return `Алдындағы шыңдар сығылды, артындағылары созылды. Нотаның ығысуы: жақындағанда +${st(P.dopplerApproach(p.f, p.vs))}, алыстағанда −${st(P.dopplerRecede(p.f, p.vs))} жарты тон.`;
      },
      tries: [
        ["700 Гц сиренаны ауыстырмай, жақындағандағы дыбысты 800 Гц-ке (±3 Гц) жеткіз.", (p) => p.f === 700 && Math.abs(P.dopplerApproach(p.f, p.vs) - 800) <= 3, "Ол үшін көлік шамамен 154 км/сағ жүруі керек. Қаладағы баяу көліктің ығысуы әлдеқайда аз."],
        ["Жақындағанда қосылған герц алыстағанда кеміген герцтен кемінде 1,5 есе көп болсын.", (p) => p.vs > 0 && (P.dopplerApproach(p.f, p.vs) - p.f) / (p.f - P.dopplerRecede(p.f, p.vs)) >= 1.4999, "Екі ығысу тең емес, айырмасы жылдамдықпен бірге өседі. Сирена жиілігін өзгерткенде бұл қатынас өзгермейді: байқап көр."],
        ["600 Гц-тен төмен сирена саған 700 Гц (±3 Гц) болып естілсін, көлік 200 км/сағ-тан аспасын.", (p) => p.f < 600 && p.vs * 3.6 <= 200 && Math.abs(P.dopplerApproach(p.f, p.vs) - 700) <= 3, "Естілген бір санға қарап сиренаның өзін де, жылдамдықты да таба алмайсың: ол үшін екінші өлшем керек."],
      ],
      // көліктің жолдағы орны u (0-1): дыбыс та, сурет те осы бір сағатпен жүреді, сондықтан сурет экраннан шығып кетсе де, нота өзгере береді
      go(p) {
        const now = (G.performance || Date).now() / 1000, dt = Math.min(0.2, Math.max(0, now - this.last)); this.last = now;
        if (p.vs) { this.u += dt / (12 - 0.06 * p.vs); if (this.u > 1) this.u = 0; } else this.u = Math.min(0.8, Math.max(0.2, this.u));
      },
      at(p) { const W = this.W, xs = -24 + this.u * (W + 48); this.heard = P.dopplerPass(p.f, p.vs, W / 2 - xs, 124); return xs; },
      draw(ctx, W, H, p, t, C) {
        if (!reduce()) this.go(p);
        this.W = W;
        const xs = this.at(p), M = p.vs / V_AIR, ys = 70, xo = W / 2, yo = ys + 124, ph = (t * 1.4) % 1;
        // әр шеңбер көз бұрын тұрған нүктеден тарайды: радиусы r болса, көз содан бері M · r жол жүрді
        for (let k = 0; (k + ph) * 26 < W * 1.1; k++) {
          const rr = (k + ph) * 26;
          ctx.strokeStyle = C.a; ctx.globalAlpha = Math.max(0.12, 0.9 - rr / W); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(xs - M * rr, ys, rr, 0, TAU); ctx.stroke();
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = C.fg; ctx.fillRect(xs - 16, ys - 8, 32, 16); ctx.fillStyle = "#e11d48"; ctx.fillRect(xs - 4, ys - 13, 8, 5);
        ctx.fillStyle = C.a; ctx.beginPath(); ctx.arc(xo, yo, 8, 0, TAU); ctx.fill(); label(ctx, "сен", xo + 14, yo + 4, C.fg, "left", C.bg);
        label(ctx, `қазір естілетіні: ${dec(this.heard, 0)} Гц`, 10, 18, C.fg, "left", C.bg);
      },
      sound(ac, p) {
        const self = this, s = tone(ac, p.f, 0.08); let q = p;
        const id = setInterval(() => { self.go(q); self.at(q); s.set(self.heard); }, 50);
        return { set: (x) => { q = x; }, stop: () => { clearInterval(id); s.stop(); } };
      },
      formula: { show: (p) => `f' = f · v / (v − vₛ) = ${p.f} · 343 / (343 − ${dec(p.vs, 1)})`, ask: "Жақындағанда неше герц естисің?", u: "Гц", ans: (p) => P.dopplerApproach(p.f, p.vs), tol: 0.002 },
      code: {
        pre: "// көз бақылаушыға жақындап келеді\nconst heard = f * v / (", post: ");",
        opts: [["v - vs", (p) => p.f * V_AIR / (V_AIR - p.vs)], ["v + vs", (p) => p.f * V_AIR / (V_AIR + p.vs)], ["vs - v", (p) => p.f * V_AIR / (p.vs - V_AIR)], ["v * vs", (p) => p.f * V_AIR / (V_AIR * p.vs)]],
        probe: (p, fn) => [["heard, Гц", fn(p)]],
      },
    },
    sample: {
      id: "w08",
      params: [{ k: "f", t: "Тон жиілігі f", min: 100, max: 3000, step: 10, v: 440, u: "Гц" }, { k: "fs", t: "Дискретизация fₛ", min: 500, max: 8000, step: 10, v: 4000, u: "Гц" }, { k: "b", t: "Бит тереңдігі", min: 2, max: 16, step: 1, v: 8, u: "бит" }],
      read: (p) => `f = ${p.f} Гц, fₛ = ${p.fs} Гц, Найквист шегі ${dec(p.fs / 2, 0)} Гц, ${P.silent(p.f, p.fs) ? "жазбада тон жоқ" : `естілетіні ${dec(P.alias(p.f, p.fs), 0)} Гц`}, ${p.b} бит${P.silent(p.f, p.fs) ? "" : `: сигнал/шу ≈ ${dec(P.snr(p.b), 1)} дБ`}, секундына ${dec(p.fs * p.b, 0)} бит.`,
      mean: (p) => {
        if (P.silent(p.f, p.fs)) return "Өлшемдердің бәрі толқынның нөл нүктесіне түсті: жазбада тонның ізі де қалмады.";
        const noise = p.b <= 4 ? ` Бит аз: деңгей саны ${2 ** p.b} ғана, дөңгелектеу шуы анық естіледі.` : "";
        return (p.f < p.fs / 2 ? `Тон шектен төмен: жазбада өз қалпында қалады, бір тербеліске ${dec(p.fs / p.f, 1)} өлшем келеді.` : "Тон шектен жоғары: дәл осы нүктелерден төменірек, жалған тон да өте алады, жазбада сол естіледі.") + noise;
      },
      tries: [
        ["440 Гц тон өз қалпында қалсын, сигнал/шу 60 дБ-ден ассын, бірақ секундына 10 000 биттен аз жұмсалсын.", (p) => p.f === 440 && 440 < p.fs / 2 && P.snr(p.b) > 60 && p.fs * p.b < 10000, "fₛ тонды сақтайды, бит шуды азайтады, ал көлем - екеуінің көбейтіндісі. 44 100 Гц, 16 биттік жазба бір арнаға 705 600 бит жұмсайды."],
        ["440 Гц тонға тимей, оны жазбада 100 Гц шамасында (±10 Гц) естілтетін fₛ тап.", (p) => p.f === 440 && !P.silent(p.f, p.fs) && Math.abs(P.alias(p.f, p.fs) - 100) <= 10, "Екі өлшемнің арасында толқын бір толық тербеліске жуық жасап үлгереді. Сондықтан жазбада 440 пен fₛ-тің айырмасы ғана қалады."],
        ["Тон бар, өлшем де бар, бірақ жазба мүлде үнсіз болып шықсын.", (p) => P.silent(p.f, p.fs), "Өлшеу ырғағы толқынның ырғағына дәл түсіп қалды: әр өлшем нөл нүктесін ғана көрді. Кинода доңғалақтың тоқтап көрінуі де осындай."],
      ],
      goal: (p) => p.fs > 2 * p.f && p.fs <= 2 * p.f + 20,
      draw(ctx, W, H, p, t, C) {
        const n = 16, Tw = n / p.fs, mid = H / 2 - 8, amp = 70, x0 = 10, x1 = W - 10, mute = P.silent(p.f, p.fs);
        const X = (tt) => x0 + tt / Tw * (x1 - x0);
        if (p.b <= 4) for (let k = 0; k < 2 ** p.b; k++) { const y = mid - amp * ((2 * k + 1) / 2 ** p.b - 1); line(ctx, [[x0, y], [x1, y]], C.mute, 0.5); }
        dense(ctx, x0, x1, mid, amp, (tt) => Math.sin(TAU * p.f * tt), 0, Tw, C.mute);
        const fa = p.f - p.fs * Math.round(p.f / p.fs), pts = [];
        for (let x = x0; x <= x1; x += 1.5) { const tt = (x - x0) / (x1 - x0) * Tw; pts.push([x, mute ? mid : mid - amp * Math.sin(TAU * fa * tt)]); }
        line(ctx, pts, C.a, 2, [6, 4]);
        for (let k = 0; k <= n; k++) { const tt = k / p.fs, v = P.quant(Math.sin(TAU * p.f * tt), p.b); line(ctx, [[X(tt), mid], [X(tt), mid - amp * v]], C.fg, 1); ctx.fillStyle = C.fg; ctx.beginPath(); ctx.arc(X(tt), mid - amp * v, 3.5, 0, TAU); ctx.fill(); }
        label(ctx, "сұр: тон · нүкте: өлшем · үзік: естілетіні", x0, H - 6, C.fg);
      },
      sound: (ac, p) => {
        const g = master(ac, 0.1); let src = null;
        const build = (q) => {
          const sr = ac.sampleRate, len = Math.floor(sr * 1), buf = ac.createBuffer(1, len, sr), d = buf.getChannelData(0);
          for (let i = 0; i < len; i++) { const k = Math.floor(i * q.fs / sr); d[i] = P.quant(Math.sin(TAU * q.f * k / q.fs), q.b) * 0.8; }
          const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(g); s.start();
          if (src) { try { src.stop(); src.disconnect(); } catch (e) { /* */ } }
          src = s;
        };
        build(p);
        let tm = null;
        return { set: (q) => { clearTimeout(tm); tm = setTimeout(() => build(q), 120); }, stop: () => { clearTimeout(tm); fadeStop(ac, g, src ? [src] : []); } };
      },
      formula: { show: (p) => `f_жалған = |f − fₛ · round(f / fₛ)| = |${p.f} − ${p.fs} · round(${dec(p.f / p.fs, 3)})|`, ask: "f_жалған неше герц?", u: "Гц", ans: (p) => P.alias(p.f, p.fs), tol: 0.01, abs: 1 },
      code: {
        pre: "// дискреттелген тонның естілетін жиілігі\nconst fa = Math.abs(f - fs * Math.round(", post: "));",
        opts: [["f / fs", (p) => P.alias(p.f, p.fs)], ["fs / f", (p) => Math.abs(p.f - p.fs * Math.round(p.fs / p.f))], ["f * fs", (p) => Math.abs(p.f - p.fs * Math.round(p.f * p.fs))], ["f - fs", (p) => Math.abs(p.f - p.fs * Math.round(p.f - p.fs))]],
        probe: (p, fn) => [["fa, Гц", fn(p)]],
      },
    },
  };
  const BY_ID = {}; Object.keys(LESSONS).forEach((k) => { BY_ID[LESSONS[k].id] = k; });

  // ---------------------------------------------------------------- студияның өзі
  const reduce = () => G.matchMedia && G.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function studio(key) {
    return function (root, h) {
      const L = LESSONS[key], id = L.id, D = h.DATA || {}, esc = h.esc;
      const obj = (k) => { const v = h.get(k, {}); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; };
      const save = (k, sub, v) => { const o = obj(k); o[sub] = v; h.put(k, o); };
      const dims = () => { const a = obj("d8")[id]; return Array.isArray(a) && a.length === 8 ? a.map(Boolean) : [0, 0, 0, 0, 0, 0, 0, 0].map(Boolean); };
      const p = {}; L.params.forEach((q) => { p[q.k] = q.v; });
      const saved = obj("params")[id]; if (saved) L.params.forEach((q) => { if (typeof saved[q.k] === "number" && saved[q.k] >= q.min && saved[q.k] <= q.max) p[q.k] = saved[q.k]; });
      const P0 = `w8-${id}`, NO = parseInt(id.slice(1), 10) || 0;
      // қадамы ұсақ жүгірткіні саусақпен дәл қою қиын: оған бір қадамдық «−» және «+» батырмалары қосылады
      const nudge = (q, d, t) => `<button type="button" class="mk-x" style="color:var(--text);flex:none;width:40px;height:40px" data-nudge="${d}" data-k="${q.k}" aria-label="${esc(q.t)}: ${t}">${d < 0 ? "−" : "+"}</button>`;
      const isFine = (q) => (q.max - q.min) / q.step > 120, any = L.params.some(isFine);   // қатар тұрған жүгірткілер бір биіктікте
      const sliders = L.params.map((q) => {
        const fine = isFine(q), inp = `<input type="range" name="${q.k}" min="${q.min}" max="${q.max}" step="${q.step}" value="${p[q.k]}" aria-labelledby="${P0}-l-${q.k}"${any ? ' style="min-height:40px"' : ""}>`;
        return `<div class="w8-sl"><span><span id="${P0}-l-${q.k}">${esc(q.t)}</span>: <b data-v="${q.k}"></b> ${esc(q.u)}</span>${fine ? `<span style="display:flex;align-items:center;gap:8px">${nudge(q, -1, "бір қадам азайту")}${inp}${nudge(q, 1, "бір қадам арттыру")}</span>` : inp}</div>`;
      }).join("");
      const presets = L.presets ? `<p class="w8-pre">${L.presets.map((x, i) => `<button type="button" class="btn secondary" data-preset="${i}">${esc(x[0])}</button>`).join(" ")}</p>` : "";
      const pr = D.predict || { q: "", opts: [], ok: 0, why: "" };
      // дұрыс өрнек тізімде әрдайым бірінші тұрмасын: ретті сабақ нөмірімен бұрамыз (мәні - бастапқы индекс)
      const codeOrder = L.code.opts.map((_, i) => (i + NO) % L.code.opts.length);
      const shift = [0, 1, 2, 1, 0, 2, 1, 0, 2][NO] || 0, predOrder = pr.opts.map((_, i) => (i + shift) % pr.opts.length);   // болжамда да дұрыс нұсқа әр сабақта әр орында
      const card = (n, body) => `<section class="w8-d" id="${P0}-d${n}" data-d="${n}" aria-labelledby="${P0}-h${n}"><h3 id="${P0}-h${n}"><span class="w8-dn">${n}D</span> ${esc(DIMS[n - 1][0])} <span class="w8-ok" data-ok="${n}" aria-hidden="true"></span></h3>${body}</section>`;
      root.innerHTML = `<div class="w8" style="--w8-a:var(--a2)">
        <div class="w8-head"><div data-oct></div><div><p class="w8-n" data-count aria-live="polite"></p><p class="w8-tip">Бір ұғым - сегіз өлшем. Әр өлшем орындалғанда сегізбұрыштың бір бөлігі жанады. Ретімен жүр: алдымен болжайсың, сосын көріп, естіп, есептеп тексересің, соңында өз сөзіңмен түсіндіресің.</p></div></div>
        ${card(1, `<div class="w8-story">${D.story || ""}</div><p><button type="button" class="btn gold" data-accept>Миссияны қабылдаймын</button></p>`)}
        ${card(2, `<fieldset class="w8-pred"><legend>${esc(pr.q)}</legend>${predOrder.map((i) => `<label class="mk-opt"><input type="radio" name="${P0}-pr" value="${i}"> <span>${esc(pr.opts[i])}</span></label>`).join("")}</fieldset>
          <p><button type="button" class="btn secondary" data-predict>Болжамымды бекітемін</button></p><p class="w8-why" data-why aria-live="polite" hidden></p>`)}
        ${card(3, `<p class="w8-goal"><b>Мақсат:</b> ${esc(D.goal || "")} <span data-goal aria-live="polite"></span></p>
          <p class="w8-lock" data-lock>Жүгірткілер 2D-де болжам жасаған соң ашылады: сонда нәтижені өз ойыңмен салыстырасың.</p>
          <canvas class="w8-cv" height="${L.h || 220}" data-h="${L.h || 220}" role="img" aria-label="${esc(D.see || "Симуляция")}"></canvas>
          <p class="w8-read" data-read aria-live="polite"></p><p class="w8-read" data-mean aria-live="polite" style="font-weight:600"></p>
          <div class="w8-sls">${sliders}</div>${presets}`)}
        ${card(4, `<p>${esc(D.hear || "")}</p><p class="w8-btns"><button type="button" class="btn gold" data-sound aria-pressed="false">Дыбысты қосу</button>${L.extra ? ` <button type="button" class="btn secondary" data-extra>${esc(L.extra.label)}</button>` : ""}
          <button type="button" class="btn secondary" data-deaf>Дыбыссыз: көзбен «тыңдау»</button></p>
          <p class="w8-note">Құлаққаппен тыңдасаң, алдымен дыбысын бәсеңдет. Дыбыс тек батырманы басқанда шығады.</p><p class="w8-msg" data-hmsg aria-live="polite"></p><div class="w8-eye" data-eye hidden><div class="w8-eyebar" data-eyebar></div><p data-eyetxt></p></div>`)}
        ${card(5, `<p class="w8-f" data-fshow></p><label class="mk-f w8-in"><span>${esc(L.formula.ask)}</span><input type="text" name="fa" inputmode="decimal" autocomplete="off"></label>
          <p><button type="button" class="btn secondary" data-fcheck>Тексеру</button> <span class="w8-msg" data-fmsg aria-live="polite"></span></p>
          <p class="w8-note">Сандар 3D-дегі жүгірткілерден алынады: жүгірткіні жылжытсаң, есеп те өзгереді.</p>`)}
        ${card(6, `<p>Симуляцияны жүргізетін код осындай. Бос орынға дұрыс өрнекті таңда да, кодты іске қос: нәтижесі симуляциямен сәйкес келуі керек.</p>
          <pre class="w8-code"><code>${esc(L.code.pre)}<select name="code" aria-label="Бос орынға өрнек"><option value="">___</option>${codeOrder.map((i) => `<option value="${i}">${esc(L.code.opts[i][0])}</option>`).join("")}</select>${esc(L.code.post)}</code></pre>
          <p><button type="button" class="btn secondary" data-run>Кодты іске қосу</button></p><div class="w8-out" data-cout aria-live="polite"></div>`)}
        ${card(7, `<p>${esc(D.real || "")}</p><div class="w8-real" data-real></div>`)}
        ${card(8, `<p>${esc(D.teach || "")}</p><p class="w8-note">Кемінде 30 сөз жаз және осы терминдердің кемінде екеуін қолдан: ${(D.terms || []).map((x) => `<b>${esc(x[0])}</b>`).join(", ")}. Мәтін тек осы құрылғыда сақталады.</p>
          <label class="mk-f"><span>Досыңа түсіндіргендей жаз</span><textarea name="teach" rows="5" maxlength="5000"></textarea></label>
          <p><button type="button" class="btn gold" data-teach>Түсіндірмені тексеру</button> <span class="w8-msg" data-tmsg aria-live="polite"></span></p>`)}
      </div>`;

      const $ = (s) => root.querySelector(s);
      const setDim = (n) => {
        const a = dims(); if (a[n - 1]) return; a[n - 1] = true; save("d8", id, a); paint();
      };
      function paint() {
        const a = dims();
        $("[data-oct]").innerHTML = octagon(a, { link: P0 });
        const n = a.filter(Boolean).length;
        $("[data-count]").textContent = n === 8 ? "8D толық: сегіз өлшемнің бәрі орындалды ✓" : `${n} / 8 өлшем орындалды`;
        root.querySelectorAll("[data-ok]").forEach((el) => { const on = a[+el.getAttribute("data-ok") - 1]; el.textContent = on ? "✓" : ""; el.closest(".w8-d").classList.toggle("is-on", !!on); });
      }

      // 1D оқиға
      $("[data-accept]").addEventListener("click", () => setDim(1));

      // 2D болжам: 3D болжамнан кейін ашылады
      const lock = (on) => { root.querySelectorAll(".w8-sls input, [data-nudge], [data-preset]").forEach((i) => { i.disabled = on; }); $("[data-lock]").hidden = !on; };
      const prSaved = obj("pred")[id];
      const showWhy = (i) => { const w = $("[data-why]"); w.hidden = false; w.textContent = (+i === pr.ok ? "Дұрыс болжадың. " : "Болжамың басқа еді, бұл қалыпты: енді 3D-де өзің көр. ") + pr.why; };
      if (pr.opts[prSaved] != null && typeof prSaved === "number") { const r = root.querySelector(`input[name="${P0}-pr"][value="${prSaved}"]`); if (r) r.checked = true; showWhy(prSaved); lock(false); } else lock(true);
      $("[data-predict]").addEventListener("click", () => {
        const c = root.querySelector(`input[name="${P0}-pr"]:checked`);
        if (!c) { const w = $("[data-why]"); w.hidden = false; w.textContent = "Алдымен бір нұсқаны таңда."; return; }
        save("pred", id, +c.value); showWhy(c.value); lock(false); setDim(2);
      });

      // 3D көру: canvas, жүгірткілер, мақсат
      const cv = $("canvas"), C0 = () => colors(root);
      let snd = null, t0 = performance.now(), visible = true, raf = 0, lastRead = 0;
      const frame = (now) => {
        raf = 0;
        const { ctx, W, H } = fit(cv);
        L.draw.call(L, ctx, W, H, p, reduce() ? 0.35 : Math.max(0, now - t0) / 1000, C0());
        if (!reduce() && visible && !document.hidden) raf = requestAnimationFrame(frame);
      };
      const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
      if ("IntersectionObserver" in G) new IntersectionObserver((es) => { visible = es.some((e) => e.isIntersecting); if (visible) kick(); }).observe(cv);
      document.addEventListener("visibilitychange", kick);
      G.addEventListener("resize", kick);
      const shown = (q) => dec(p[q.k], q.step < 0.1 ? 2 : q.step < 1 ? 1 : 0);
      const say = () => { $("[data-read]").textContent = nb(L.read.call(L, p)); $("[data-mean]").textContent = nb(L.mean.call(L, p)); };
      const tried = h.tries(root, key, L.tries);
      let ansWas = L.formula.ans.call(L, p);
      const update = (fromUser) => {
        L.params.forEach((q) => { const el = root.querySelector(`[data-v="${q.k}"]`); if (el) el.textContent = shown(q); const inp = root.querySelector(`.w8-sls input[name="${q.k}"]`); if (inp) inp.setAttribute("aria-valuetext", `${shown(q)} ${q.u}`.trim()); });
        const now = Date.now();
        if (!fromUser || now - lastRead > 400) { clearTimeout(update.tm); say(); lastRead = now; } else { clearTimeout(update.tm); update.tm = setTimeout(say, 420); }
        const ok = L.goal.call(L, p);
        $("[data-goal]").textContent = ok ? " Мақсатқа жеттің ✓" : "";
        $("[data-fshow]").textContent = nb(L.formula.show.call(L, p));
        const ans = L.formula.ans.call(L, p);   // сан өзгерсе, 5D мен 6D-дегі бұрынғы баға ескіреді
        if (fromUser && ans !== ansWas) { $("[data-fmsg]").textContent = ""; $("[data-cout]").textContent = ""; }
        ansWas = ans;
        if (snd) snd.set(p);
        if (fromUser) { const o = obj("params"); o[id] = Object.assign({}, p); h.put("params", o); }
        eye();
        kick();
      };
      // мақсат пен сынақ жүгірткі тоқтаған жерге қарайды, жолай өтіп кеткен мән саналмайды
      const settle = () => { if (L.goal.call(L, p)) setDim(3); tried(Object.assign({}, p)); };
      root.querySelectorAll(".w8-sls input").forEach((inp) => inp.addEventListener("input", () => { p[inp.name] = Number(inp.value); update(true); }));
      root.querySelectorAll(".w8-sls input").forEach((inp) => inp.addEventListener("change", settle));
      root.querySelectorAll("[data-nudge]").forEach((b) => b.addEventListener("click", () => {
        const inp = root.querySelector(`.w8-sls input[name="${b.dataset.k}"]`), was = inp.value;
        if (b.dataset.nudge < 0) inp.stepDown(); else inp.stepUp();
        if (inp.value !== was) ["input", "change"].forEach((t) => inp.dispatchEvent(new Event(t, { bubbles: true })));
      }));
      root.querySelectorAll("[data-preset]").forEach((b) => b.addEventListener("click", () => {
        L.presets[+b.getAttribute("data-preset")][1].forEach((v, i) => { p["a" + (i + 1)] = v; const inp = root.querySelector(`input[name="a${i + 1}"]`); if (inp) inp.value = v; });
        update(true); settle();
      }));

      // 4D есту
      const sb = $("[data-sound]"), hmsg = $("[data-hmsg]");
      sb.addEventListener("click", () => {
        if (snd) { snd.stop(); snd = null; sb.setAttribute("aria-pressed", "false"); sb.textContent = "Дыбысты қосу"; return; }
        const ac = audio();
        if (!ac) { hmsg.textContent = "Бұл браузерде Web Audio жоқ. «Дыбыссыз» батырмасымен көзбен тыңдауға болады."; return; }
        const go = () => { if (snd) return; snd = L.sound.call(L, ac, p); sb.setAttribute("aria-pressed", "true"); sb.textContent = "Дыбысты өшіру"; hmsg.textContent = "Жүгірткілерді жылжытып, дыбыстың қалай өзгеретінін тыңда."; setTimeout(() => { if (snd) setDim(4); }, 1200); };
        if (ac.state === "suspended" && ac.resume) ac.resume().then(go, go); else go();
      });
      document.addEventListener("visibilitychange", () => { if (document.hidden && snd) sb.click(); });   // басқа бетке өтсең, дыбыс артыңнан қалмайды
      if (L.extra) $("[data-extra]").addEventListener("click", () => { const ac = audio(); if (!ac) { hmsg.textContent = "Бұл браузерде Web Audio жоқ. «Дыбыссыз» батырмасымен көзбен тыңдауға болады."; return; } const go = () => { L.extra.run.call(L, ac, p); setDim(4); }; if (ac.state === "suspended" && ac.resume) ac.resume().then(go, go); else go(); });
      function eye() {
        const box = $("[data-eye]"); if (box.hidden) return;
        const txt = L.read.call(L, p); $("[data-eyetxt]").textContent = nb("Құлақ осыны естиді: " + txt);
        const f = L.id === "w08" ? (P.silent(p.f, p.fs) ? 0 : P.alias(p.f, p.fs)) : p.f || p.f2 || (L.id === "w03" ? P.stringF(p.n, L.len(p), p.F, MU) : L.id === "w06" ? 300 * p.r : 220);
        $("[data-eyebar]").style.setProperty("--w8-hz", Math.max(0.2, Math.min(12, f / 80)).toFixed(2));
      }
      $("[data-deaf]").addEventListener("click", () => { const box = $("[data-eye]"); box.hidden = false; eye(); setDim(4); });

      // 5D формула
      $("[data-fcheck]").addEventListener("click", () => {
        const raw = root.querySelector('[name="fa"]').value, v = num(raw), a = L.formula.ans.call(L, p), m = $("[data-fmsg]");
        if (a == null) { m.textContent = L.formula.none; return; }
        if (v == null) { m.textContent = noNum(raw); return; }
        const hit = (L.formula.also ? L.formula.also(p) : [a]).find((x) => close(v, x, L.formula.tol, L.formula.abs));
        if (hit != null) { m.textContent = nb(`Дұрыс: ${dec(hit, 3)} ${L.formula.u}`.trim() + " ✓"); setDim(5); }
        else if (L.formula.u && a && [1000, 0.001, 100, 0.01].some((k) => close(v * k, a, 0.02, 0))) m.textContent = `Әлі емес. Цифрлары дұрыс, бірақ бірлігі басқа: керегі - ${L.formula.u}.`;
        else m.textContent = "Әлі емес. Формуладағы сандарды қайта қойып көр, бірліктерге назар аудар.";
      });

      // 6D код
      $("[data-run]").addEventListener("click", () => {
        const s = root.querySelector('[name="code"]').value, out = $("[data-cout]");
        if (s === "") { out.textContent = "Алдымен бос орынға өрнек таңда."; return; }
        const pick_ = L.code.opts[+s][1], good = L.code.opts[0][1];
        const rows = L.code.probe.call(L, p, pick_), want = L.code.probe.call(L, p, good);
        const ok = +s === 0, twin = !ok && rows.every((r, i) => dec(r[1], 4) === dec(want[i][1], 4));   // қате өрнек кей санда кездейсоқ дәл түседі
        out.innerHTML = `<table class="mk-tab"><thead><tr><th scope="col">Шама</th><th scope="col">Сенің кодың</th><th scope="col">Симуляция</th></tr></thead><tbody>${rows.map((r, i) => `<tr><td>${esc(r[0])}</td><td>${esc(dec(r[1], 4))}</td><td>${esc(dec(want[i][1], 4))}</td></tr>`).join("")}</tbody></table>
          <p class="${ok ? "w8-good" : "w8-bad"}">${ok ? "Код симуляциямен бірдей нәтиже берді ✓ Бұл өрнек 5D-дегі формуламен бірдей." : twin ? "Дәл осы сандарда нәтиже сәйкес келіп қалды, бірақ өрнек басқа. 3D-де жүгірткіні жылжытып, кодты қайта іске қос." : "Нәтиже симуляциядан өзгеше: формуланы 5D-мен салыстырып, басқа өрнекті байқап көр."}</p>`;
        if (ok) setDim(6);
      });

      // 7D нақты әлем: бейімделетін есептер
      const realBox = $("[data-real]");
      function realRender() {
        const st = { lvl: 1, streak: 0, top: 0, seed: 1 + Math.floor(Math.random() * 1e6), miss: 0 }, was = obj("real")[id];
        if (was && typeof was === "object") Object.keys(st).forEach((k) => { if (Number.isInteger(was[k]) && was[k] >= 0) st[k] = was[k]; });   // бүлінген жазбадан тек сандар алынады
        st.lvl = Math.min(3, Math.max(1, st.lvl));
        const g = gen(id, st.lvl, st.seed);
        realBox.innerHTML = `<p class="w8-lvl">Деңгей ${g.level} / 3 ${"●".repeat(g.level)}${"○".repeat(3 - g.level)} · қатарынан дұрыс жауап: ${st.streak}</p>
          <p class="w8-q" data-seed="${st.seed}" data-level="${g.level}">${esc(nb(g.q))}</p>
          <label class="mk-f w8-in"><span>Жауап${g.u ? ", " + esc(g.u) : ""}</span><input type="text" name="ra" inputmode="decimal" autocomplete="off"></label>
          <p><button type="button" class="btn secondary" data-rcheck>Тексеру</button> <span class="w8-msg" data-rmsg aria-live="polite"></span></p><p class="w8-how" data-how hidden></p>`;
        save("real", id, st);
        realBox.querySelector("[data-rcheck]").addEventListener("click", () => {
          const raw = realBox.querySelector('[name="ra"]').value, v = num(raw), m = realBox.querySelector("[data-rmsg]"), how = realBox.querySelector("[data-how]");
          if (v == null) { m.textContent = noNum(raw); return; }
          const ok = close(v, g.ans, g.tol, g.abs);
          if (!ok && !st.miss) { st.miss = 1; save("real", id, st); m.textContent = "Әлі емес. Тағы бір байқап көр: формуладағы бірліктерді тексер."; return; }
          const ns = adapt(st, ok); ns.seed = 1 + Math.floor(Math.random() * 1e6); ns.miss = 0;
          save("real", id, ns);
          how.hidden = false; how.textContent = nb("Шешімі: " + g.how);
          m.textContent = ok ? (ns.lvl > st.lvl ? "Дұрыс ✓ Келесі деңгейге өттің." : "Дұрыс ✓") : ns.lvl < st.lvl ? "Бұл жолы шықпады: шешімін оқы. Келесі есеп бір деңгей жеңіл болады." : "Бұл жолы шықпады: шешімін оқы да, келесі есепті байқап көр.";
          if (ns.top) setDim(7);
          const next = document.createElement("button"); next.type = "button"; next.className = "btn secondary"; next.textContent = "Келесі есеп"; next.setAttribute("data-rnext", "");
          next.addEventListener("click", realRender); m.after(" ", next);
          realBox.querySelector("[data-rcheck]").disabled = true;
        });
      }
      realRender();

      // 8D түсіндіру және жады
      const ta = root.querySelector('[name="teach"]'), tSaved = obj("teach")[id];
      if (typeof tSaved === "string") ta.value = tSaved;
      ta.addEventListener("input", () => save("teach", id, ta.value));   // «Тексеру» басылмай бет жабылса да, мәтін жоғалмайды
      $("[data-teach]").addEventListener("click", () => {
        const txt = ta.value, w = h.words(txt), low = txt.toLowerCase(), m = $("[data-tmsg]");
        const used = (D.terms || []).filter((x) => x.slice(1).some((stem) => low.indexOf(stem) >= 0)).map((x) => x[0]);
        const uniq = new Set(low.match(/[\p{L}\p{N}]+/gu) || []).size;
        save("teach", id, txt);
        if (w >= 30 && uniq < 15) { m.textContent = `${w} сөз бар, бірақ әртүрлісі ${uniq} ғана. Бір сөзді қайталамай, өз ойыңды жаз.`; return; }
        if (w < 30 || used.length < 2) { m.textContent = `${w} сөз, терминдер: ${used.length ? used.join(", ") : "жоқ"}. Кемінде 30 сөз және 2 термин керек.`; return; }
        const srs = srsClean(obj("srs"), today()), was = !!srs[id];
        if (!was) { srs[id] = { box: 1, due: addDays(today(), 1), n: 0 }; h.put("srs", srs); }
        m.textContent = `Жақсы түсіндірме: ${w} сөз, терминдер: ${used.join(", ")} ✓ ${was ? "Ұғым 8D жадында тұр: келесі қайталау" : "Ұғым 8D жадына қосылды: академия бетінде қайталайтын күнің"} - ${dmy(srs[id].due)}.`;
        setDim(8);
      });

      // жауап өрісінде Enter «Тексеру» батырмасын басады
      root.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" || !e.target.matches('[name="fa"], [name="ra"]')) return;
        e.preventDefault();
        const b = e.target.name === "fa" ? $("[data-fcheck]") : $("[data-rnext]") || $("[data-rcheck]"); b.click();
        if (b.hasAttribute("data-rnext")) $('[name="ra"]').focus();
      });

      paint();
      update(false);
      kick();
    };
  }

  // ================================================================ академия беті: 8D картасы және бүгінгі қайталау
  function titles() { const el = document.getElementById("w8-titles"); try { return el ? JSON.parse(el.textContent) : {}; } catch (e) { return {}; } }
  function toolMap(root, h) {
    const T = titles(), d8 = h.get("d8", {}) || {};
    const ids = Object.keys(T);
    const full = ids.filter((i) => Array.isArray(d8[i]) && d8[i].filter(Boolean).length === 8).length;
    root.innerHTML = `<p class="mk-big" aria-live="polite"><b>${full} / ${ids.length}</b> сабақ 8D толық</p>
      <ol class="w8-map">${ids.map((i) => { const a = Array.isArray(d8[i]) ? d8[i].map(Boolean) : [0, 0, 0, 0, 0, 0, 0, 0].map(Boolean); return `<li><a href="${i}.html#tool">${octagon(a)}<span>${h.esc(T[i])}</span></a></li>`; }).join("")}</ol>`;
  }
  function toolReview(root, h) {
    const T = titles();
    function render() {
      const day = today(), srs = srsClean(h.get("srs", {}), day), due = srsDue(srs, day).filter((k) => T[k]);
      const all = Object.keys(srs).filter((k) => T[k]);
      if (!due.length) {
        const next = all.map((k) => srs[k].due).sort()[0];
        root.innerHTML = `<p class="mk-big"><b>Бүгін қайталайтын карта жоқ</b></p><p>${all.length ? `Жадта ${all.length} карта. Келесі қайталау: ${h.esc(dmy(next))}.` : "Сабақтың 8D-сінде түсіндірме жазсаң, ұғым осында қайталауға түседі."}</p>
          ${all.length ? `<ul class="w8-boxes">${all.map((k) => `<li>${h.esc(T[k])}: ${srs[k].box || 1}-қорап, ${h.esc(dmy(srs[k].due))}</li>`).join("")}</ul>` : ""}`;
        return;
      }
      const k = due[0], c = srs[k], seed = (Number(String(day).replace(/-/g, "")) + k.charCodeAt(2) * 31) >>> 0;
      const g = gen(k, Math.min(3, c.box || 1), seed);
      root.innerHTML = `<p class="mk-big"><b>Бүгін: ${due.length}</b> карта</p>
        <div class="w8-rv"><p class="w8-lvl">${h.esc(T[k])} · ${c.box || 1}-қорап · есеп деңгейі ${g.level}</p><p class="w8-q" data-seed="${seed}" data-level="${g.level}" data-lesson="${k}">${h.esc(nb(g.q))}</p>
        <label class="mk-f w8-in"><span>Жауап${g.u ? ", " + h.esc(g.u) : ""}</span><input type="text" name="rv" inputmode="decimal" autocomplete="off"></label>
        <p><button type="button" class="btn gold" data-rv>Тексеру</button> <span class="w8-msg" data-rvmsg aria-live="polite"></span></p><p class="w8-how" data-how hidden></p></div>`;
      root.querySelector("[data-rv]").addEventListener("click", () => {
        const raw = root.querySelector('[name="rv"]').value, v = num(raw), m = root.querySelector("[data-rvmsg]");
        if (v == null) { m.textContent = noNum(raw); return; }
        const ok = close(v, g.ans, g.tol, g.abs), s2 = srsClean(h.get("srs", {}), day);
        s2[k] = srsAnswer(c, ok, day); h.put("srs", s2);
        const how = root.querySelector("[data-how]"); how.hidden = false; how.textContent = nb("Шешімі: " + g.how);
        m.textContent = ok ? `Дұрыс ✓ Карта ${s2[k].box}-қорапқа өтті, келесі қайталау: ${dmy(s2[k].due)}.` : `Қате: карта 1-қорапқа қайтты, ертең қайталайсың.`;
        root.querySelector("[data-rv]").disabled = true;
        const nx = document.createElement("button"); nx.type = "button"; nx.className = "btn secondary"; nx.textContent = due.length > 1 ? "Келесі карта" : "Аяқтау"; nx.setAttribute("data-rvnext", ""); nx.addEventListener("click", render); m.after(" ", nx);
      });
      root.querySelector('[name="rv"]').addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); (root.querySelector("[data-rvnext]") || root.querySelector("[data-rv]")).click(); } });
    }
    render();
  }

  const TOOLS = G.AO17SkillTools = G.AO17SkillTools || {};
  Object.keys(LESSONS).forEach((k) => { TOOLS[k] = studio(k); });
  TOOLS.map8d = toolMap;
  TOOLS.review = toolReview;

  // «8D куәлігі»: пакеттің ережелері
  const fullCount = (s) => Object.values(s.d8 || {}).filter((a) => Array.isArray(a) && a.filter(Boolean).length === 8).length;
  G.AO17SkillPack = Object.assign(G.AO17SkillPack || {}, {
    d8one: (s) => fullCount(s) >= 1,
    d8half: (s) => fullCount(s) >= 4,
    srs3: (s) => Object.values(s.srs || {}).filter((c) => c && c.box >= 2).length >= 3,
    d8all: (s) => fullCount(s) >= 8,
  });

  G.AO17Waves = { P, gen, GEN, adapt, srsAnswer, srsDue, srsClean, INTERVAL, close, num, dec, addDays, LESSONS: Object.keys(LESSONS).map((k) => LESSONS[k].id), BY_ID };
})(typeof window !== "undefined" ? window : globalThis);
