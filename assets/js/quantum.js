/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 Quantum Computing академиясының 8 симуляторы (tools/academy/quantum.py). Қозғалтқыш - assets/js/career.js
   (window.AO17SkillTools, window.AO17SkillPack). Күй векторы браузерде есептеледі және quantum_content.py-дағы Python есебімен
   бірдей: бір кубит, тізбек (H, X, Z, CNOT), Гровер, BB84 (mulberry32 seed). Күрделі сан - [нақты, жорамал] жұбы.
   Әр құралда «Сынап көр» сынақтары бар (h.tries): шешімдері tests/support/tries/quantum.js.
   Дерек тек осы құрылғыда (localStorage «ao17:quantum»): qubit, circuit, grover, bb84.
   2-модуль (quantum_m2.py, ортақ көмекші assets/js/fsim.js): teleport, shor. 3-модуль (quantum_m3.py): lwe, repeater. */
(function () {
  "use strict";
  const T = window.AO17SkillTools = window.AO17SkillTools || {};
  // тұрақты ондық таңбамен: 0.5 -> «0,500», 3169 -> «3 169», теріс санда «−» (дөңгелектегенде нөл болса, таңбасыз)
  const NF = {};
  const dec = (x, d) => {
    const t = (NF[d] = NF[d] || new Intl.NumberFormat("ru-RU", { minimumFractionDigits: d, maximumFractionDigits: d })).format(Math.abs(x));
    return (x < 0 && /[1-9]/.test(t) ? "−" : "") + t;
  };
  const R2 = Math.SQRT1_2;
  const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const ab2 = (a) => a[0] * a[0] + a[1] * a[1];
  const cstr = (z) => {
    const re = Math.abs(z[0]) < 5e-4 ? 0 : z[0], im = Math.abs(z[1]) < 5e-4 ? 0 : z[1];
    if (!im) return dec(re, 3);
    if (!re) return dec(im, 3) + "i";
    return `${dec(re, 3)} ${im < 0 ? "−" : "+"} ${dec(Math.abs(im), 3)}i`;
  };
  // екі мүшелі күй сабақтағыдай жазылады: «0,866|0⟩ − 0,500i|1⟩»; нөлге тең мүше жазылмайды
  const term = (z) => {
    const re = Math.abs(z[0]) < 5e-4 ? 0 : z[0], im = Math.abs(z[1]) < 5e-4 ? 0 : z[1], neg = re && im ? false : re + im < 0;
    return { nil: !re && !im, neg, t: re && im ? `(${cstr(z)})` : dec(Math.abs(re + im), 3) + (im ? "i" : "") };
  };
  const lin = (a, b) => {
    const A = term(a), B = term(b), head = (x, k) => (x.neg ? "−" : "") + x.t + k;
    return B.nil ? head(A, "|0⟩") : A.nil ? head(B, "|1⟩") : `${head(A, "|0⟩")} ${B.neg ? "−" : "+"} ${B.t}|1⟩`;
  };
  const E = Math.cos(Math.PI / 4);
  const G1 = {
    X: [[[0, 0], [1, 0]], [[1, 0], [0, 0]]],
    Y: [[[0, 0], [0, -1]], [[0, 1], [0, 0]]],
    Z: [[[1, 0], [0, 0]], [[0, 0], [-1, 0]]],
    H: [[[R2, 0], [R2, 0]], [[R2, 0], [-R2, 0]]],
    S: [[[1, 0], [0, 0]], [[0, 0], [0, 1]]],
    T: [[[1, 0], [0, 0]], [[0, 0], [E, E]]],
  };
  const zero = (n) => Array.from({ length: 1 << n }, (_, i) => (i ? [0, 0] : [1, 0]));
  function apply1(s, g, q, n) {
    const m = G1[g], bit = n - 1 - q, out = s.map((z) => z.slice());
    for (let i = 0; i < s.length; i++) if (!((i >> bit) & 1)) {
      const j = i | (1 << bit), a = s[i], b = s[j];
      out[i] = add(mul(m[0][0], a), mul(m[0][1], b)); out[j] = add(mul(m[1][0], a), mul(m[1][1], b));
    }
    return out;
  }
  function cnot(s, c, t, n) {
    const bc = n - 1 - c, bt = n - 1 - t, out = s.map((z) => z.slice());
    for (let i = 0; i < s.length; i++) if ((i >> bc) & 1 && !((i >> bt) & 1)) { const j = i | (1 << bt); out[i] = s[j]; out[j] = s[i]; }
    return out;
  }
  const samePhase = (a, b) => {
    let re = 0, im = 0;
    a.forEach((x, i) => { const y = b[i]; re += x[0] * y[0] + x[1] * y[1]; im += x[0] * y[1] - x[1] * y[0]; });
    return Math.abs(Math.hypot(re, im) - 1) < 1e-6;
  };
  const ket = (i, n) => "|" + i.toString(2).padStart(n, "0") + "⟩";
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function canvas(cv) {
    const r = window.devicePixelRatio || 1, W = cv.width, H = cv.height;
    if (!cv.dataset.dpr) { cv.width = W * r; cv.height = H * r; cv.dataset.dpr = r; cv.dataset.w = W; cv.dataset.h = H; }
    const g = cv.getContext("2d");
    g.setTransform(+cv.dataset.dpr, 0, 0, +cv.dataset.dpr, 0, 0);
    const cs = getComputedStyle(cv);
    return { g, W: +cv.dataset.w, H: +cv.dataset.h, ink: cs.color || "#222", acc: cs.getPropertyValue("--fs-a").trim() || "#1d4ed8", soft: cs.getPropertyValue("--a").trim() || "#93c5fd" };
  }
  const near = (a, b) => Math.abs(a - b) < 1e-6;
  const own = (o, k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k);
  const SUP = (n) => String(n).replace(/./g, (c) => (c === "-" ? "⁻" : "⁰¹²³⁴⁵⁶⁷⁸⁹"[c]));   // 7^12 орнына сабақтағыдай 7¹²
  const LIST = 'class="fs-circ" style="list-style:none;padding:0"';   // белгісі (✓ не ○) жолдың өзінде
  const kvl = (rows) => rows.map(([a, b]) => `<li><small>${a}</small><b>${b}</b></li>`).join("");
  /* Жүгірткі. S.range-ден айырмасы: мән бірлігімен бірге жазылады (0,20 дБ/км) және экран оқығыш та дәл соны айтады (aria-valuetext).
     show(мән) - бірлігімен жазылған мәтін; draw ішінде read(name) мәнді оқып, жазуын жаңартады. */
  const slide = (name, t, min, max, step, v, show) => `<label for="q-${name}"><span>${t} <output data-o="${name}">${show(v)}</output></span>` +
    `<input type="range" id="q-${name}" name="${name}" min="${min}" max="${max}" step="${step}" value="${v}" aria-label="${t}" style="margin:0;min-height:28px"></label>`;
  const readSlide = (root, i, show) => { const x = Number(i.value), t = show(x); root.querySelector(`[data-o="${i.name}"]`).textContent = t; i.setAttribute("aria-valuetext", t); return x; };
  const ON = ' class="on" style="background:color-mix(in srgb, var(--a) 30%, var(--surface));font-weight:700"';   // кестеде таңдалған жол
  const bars = (rows) => `<div class="fs-bars">${rows.map(([lab, v, txt, neg]) => `<div class="fs-bar"><span>${lab}</span><i style="width:${Math.max(0, Math.min(1, v)) * 100}%${neg ? ";box-sizing:border-box;background:none;border:2px solid var(--fs-a)" : ""}"></i><span>${txt}</span></div>`).join("")}</div>`;

  // ================================================================ 1. Бір кубит
  T.qubit = (root, h) => {
    const D = h.DATA, TG = (D.targets || []).map((t) => Object.assign({}, t, { v: t.s })), N = D.shots || 100, MAX = 40;
    let st = h.get("qubit", null);
    if (!st || !Array.isArray(st.seq)) st = { seq: [], got: {}, shot: 0, ok: false };
    if (typeof st.got !== "object" || !st.got) st.got = {};
    st.seq = st.seq.filter((g) => own(G1, g)).slice(0, MAX);
    root.innerHTML = `<div class="fs-lab"><div><canvas class="fs-cv" width="360" height="360" role="img" aria-label="Блох сферасы"></canvas></div>
      <div class="fs-ctl"><p class="fs-goal">Мақсат: |0⟩-ден бастап 4 мақсат күйге жет (жаһандық фаза есепке алынбайды)</p>
        <div class="fs-btns" role="group" aria-label="Гейттер">${Object.keys(G1).map((g) => `<button type="button" data-g="${g}">${g}</button>`).join("")}
          <button type="button" data-undo>← Артқа</button> <button type="button" data-reset aria-label="Басынан: |0⟩">|0⟩</button></div>
        <p class="mk-note" data-seq aria-live="polite"></p><div data-amp></div><p class="mk-note" data-why aria-live="polite"></p>
        <p class="mk-cta"><button type="button" class="btn" data-shots>${N} рет өлшеу</button></p><div data-hist aria-live="polite"></div>
        <ul ${LIST} data-tg></ul></div></div>`;
    const tried = h.tries(root, "qubit", [
      ["X пен Y гейтін баспай-ақ кубитті |1⟩ күйіне жеткіз.", (x) => !x.seq.some((g) => g === "X" || g === "Y") && x.p1 > 1 - 1e-6, "Фазаны өзгерту өлшемде өздігінен көрінбейді, бірақ екі H-тың арасында ол 0-ді 1-ге айналдыра алады."],
      ["Кемінде 4 гейттен кейін |0⟩-ге қайт: ішінде H болсын, қатар тұрған екі гейт бірдей болмасын.", (x) => x.seq.length >= 4 && x.seq.includes("H") && x.seq.every((g, i) => !i || g !== x.seq[i - 1]) && x.p1 < 1e-6, "Гейт ақпаратты жоймайды, сондықтан әр тізбектің кері жолы бар. Өлшеудің кері жолы жоқ."],
      ["P(1) 0%-ға да, 50%-ға да, 100%-ға да тең болмайтын күй тап.", (x) => [0, .5, 1].every((p) => Math.abs(x.p1 - p) > .01), "X, Y, Z, H, S қанша қайталанса да, күй сферадағы алты нүктеден шықпайды. H-тан кейінгі T жаңа нүктеге апарады, ал тағы бір H ықтималдықты өзгертеді."],
    ]);
    const cv = root.querySelector("canvas");
    const state = () => st.seq.reduce((s, g) => apply1(s, g, 0, 1), zero(1));
    const bloch = (s) => {
      const a = s[0], b = s[1], ra = Math.sqrt(ab2(a)), th = 2 * Math.acos(Math.min(1, ra));
      const ph = ra > 1e-9 && ab2(b) > 1e-12 ? Math.atan2(b[1], b[0]) - Math.atan2(a[1], a[0]) : 0;
      return [Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)];
    };
    const draw = (s) => {
      const { g, W, H, ink, acc } = canvas(cv), cx = W / 2, cy = H / 2 + 6, R = 120;
      const pr = ([x, y, z]) => [cx + y * R - x * R * 0.35, cy - z * R + x * R * 0.25];
      g.clearRect(0, 0, W, H); g.strokeStyle = ink; g.globalAlpha = 0.45; g.lineWidth = 1;
      g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke();
      g.beginPath(); for (let k = 0; k <= 64; k++) { const t = k / 64 * 2 * Math.PI, p = pr([Math.cos(t), Math.sin(t), 0]); k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.stroke();
      [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((v) => { const p = pr(v), q = pr(v.map((c) => -c)); g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(p[0], p[1]); g.stroke(); });
      g.globalAlpha = 1; g.fillStyle = ink; g.font = "13px Inter, sans-serif";
      [["|0⟩", [0, 0, 1.12]], ["|1⟩", [0, 0, -1.18]], ["|+⟩", [1.25, 0, 0]], ["|+i⟩", [0, 1.2, 0]]].forEach(([t, v]) => { const p = pr(v); g.fillText(t, p[0] - 10, p[1] + 4); });
      const v = bloch(s), p = pr(v);
      g.strokeStyle = acc; g.lineWidth = 4; g.beginPath(); g.moveTo(cx, cy); g.lineTo(p[0], p[1]); g.stroke();
      g.fillStyle = acc; g.beginPath(); g.arc(p[0], p[1], 7, 0, 7); g.fill();
    };
    const render = (save, hist) => {
      const s = state(), p1 = ab2(s[1]);
      TG.forEach((t) => { if (samePhase(s, t.v)) st.got[t.k] = true; });
      const ok = TG.every((t) => st.got[t.k]);
      st.ok = !!st.ok || ok;
      const full = st.seq.length >= MAX, [bx, by, bz] = bloch(s);
      root.querySelector("[data-seq]").textContent = "Тізбек: |0⟩" + (st.seq.length ? " → " + st.seq.join(" → ") : "") + (full ? `. Тізбек толды: ең көбі ${MAX} гейт. «Артқа» не «|0⟩» батырмасын бас.` : "");
      root.querySelectorAll("[data-g]").forEach((b) => { b.disabled = full; });
      root.querySelector("[data-undo]").disabled = !st.seq.length;
      root.querySelector("[data-why]").textContent = p1 < 1e-6 ? "Нүкте солтүстік полюсте: қанша өлшесең де, 0 шығады." + (st.seq.length ? "" : " H батырмасын бас та, нүктенің қайда көшкенін қара.")
        : p1 > 1 - 1e-6 ? "Нүкте оңтүстік полюсте: қанша өлшесең де, 1 шығады."
        : near(p1, .5) ? "Күй экваторда: 0 мен 1 бірдей жиі шығады. Нүктенің экватордың қай тұсында тұрғанын фаза анықтайды."
        : `Күй полюс пен экватордың арасында: ${p1 < .5 ? "0" : "1"} жиірек шығады, бірақ екінші нәтиже де болады.`;
      cv.setAttribute("aria-label", `Блох сферасы, күй нүктесі: x = ${dec(bx, 2)}, y = ${dec(by, 2)}, z = ${dec(bz, 2)}`);
      root.querySelector("[data-amp]").innerHTML = `<p class="mk-big">α = ${cstr(s[0])}; β = ${cstr(s[1])}</p>` +
        bars([["P(0)", 1 - p1, dec((1 - p1) * 100, 1) + "%"], ["P(1)", p1, dec(p1 * 100, 1) + "%"]]);
      root.querySelector("[data-tg]").innerHTML = TG.map((t) => `<li class="${st.got[t.k] ? "is-ok" : ""}">${st.got[t.k] ? "✓" : "○"} ${h.esc(t.t).replace(/e\^\{([^}]*)\}/g, "e<sup>$1</sup>")}</li>`).join("");
      if (hist !== undefined) root.querySelector("[data-hist]").innerHTML = hist;
      draw(s);
      if (save) h.put("qubit", st);
      tried({ seq: st.seq, p1 });
    };
    // күндізгі не түнгі түр ауысса, сфера жаңа түспен қайта салынады
    new MutationObserver(() => draw(state())).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    root.querySelectorAll("[data-g]").forEach((b) => b.addEventListener("click", () => { if (st.seq.length < MAX) st.seq.push(b.dataset.g); render(true, ""); }));
    root.querySelector("[data-undo]").addEventListener("click", () => { st.seq.pop(); render(true, ""); });
    root.querySelector("[data-reset]").addEventListener("click", () => { st.seq = []; render(true, ""); });
    root.querySelector("[data-shots]").addEventListener("click", () => {
      const p1 = ab2(state()[1]), r = mulberry32(77 + (st.shot = (Number.isInteger(st.shot) ? st.shot : 0) + 1)), sd = Math.sqrt(N * p1 * (1 - p1));
      let ones = 0; for (let i = 0; i < N; i++) if (r() < p1) ones++;
      render(true, `<p class="mk-note">${N} өлшем: 0 - ${N - ones} рет, 1 - ${ones} рет. ${sd < .01 ? "Мұнда кездейсоқтық жоқ: нәтиже алдын ала белгілі." : `Есепте 1-дің орташа саны - ${h.dec(p1 * N)}, одан ${h.dec(sd)} шамасында ауытқу қалыпты жағдай.`}</p>`);
    });
    render(false, "");
  };

  // ================================================================ 2. Тізбек құрастырғыш
  T.circuit = (root, h) => {
    const D = h.DATA, TG = D.targets || [], C = D.cols || 6, CELLS = D.cells || ["", "H", "X", "Z", "●", "⊕"];
    let st = h.get("circuit", null);
    if (!st || typeof st.c !== "object" || !st.c) st = { n: 2, c: {}, got: {}, ok: false };
    if (typeof st.got !== "object" || !st.got) st.got = {};
    if (st.n !== 2 && st.n !== 3) st.n = 2;
    root.innerHTML = `<div class="fs-ctl"><p class="fs-goal">Мақсат: төмендегі ${TG.length === 3 ? "үш" : TG.length} күйдің әрқайсысын құр</p>
      <div class="fs-btns" role="group" aria-label="Кубит саны"><button type="button" data-n="2">2 кубит</button><button type="button" data-n="3">3 кубит</button>
        <button type="button" data-clear>Тазалау</button></div>
      <div class="fs-circ" data-wires role="group" aria-label="Тізбек: ұяшықты басқан сайын гейт ауысады"></div>
      <p class="mk-note" data-msg aria-live="polite"></p><div class="fs-lab"><div data-state></div><ul ${LIST} data-tg></ul></div></div>`;
    const tried = h.tries(root, "circuit", [
      ["Тізбекте H та, CNOT та тұрсын, бірақ бірде-бір кубит шатаспасын.", (x) => x.all.includes("H") && x.all.includes("●") && !x.mixed.length, "CNOT әрдайым шатастыра бермейді: басқарушысы анық 0 не 1 болса, не нысанасы |+⟩ күйінде тұрса, кубиттер бөлек қалады."],
      ["3 кубиттің екеуін ғана шатастыр. Үшіншісі суперпозицияда, бірақ бөлек тұрсын.", (x) => x.n === 3 && x.mixed.length === 2 && x.ones.some((p, q) => !x.mixed.includes(q) && p > .01 && p < .99), "Суперпозиция мен шатасу - екі бөлек нәрсе: бір кубиттің өзі суперпозицияда бола алады, ал шатасуға кемінде екі кубит керек."],
      ["2 кубит: төрт базистің әрқайсысы 25% болсын, соған қарамай кубиттер шатасып тұрсын.", (x) => x.n === 2 && x.mixed.length === 2 && x.s.every((z) => Math.abs(ab2(z) - .25) < 1e-6), "Ықтималдықтары бірдей екі күйдің бірі шатасқан, бірі бөлек болуы мүмкін: айырмасы - амплитуданың таңбасында."],
    ]);
    // кубиттің жеке күйі «таза» болмаса, ол басқасымен шатасқан: тазалығы r00² + r11² + 2|r01|² < 1
    const single = (s, q, n) => {
      const bit = n - 1 - q; let a = 0, b = 0, c = [0, 0];
      s.forEach((z, i) => { if ((i >> bit) & 1) b += ab2(z); else { a += ab2(z); const w = s[i | (1 << bit)]; c = add(c, mul(z, [w[0], -w[1]])); } });
      return { one: b, mixed: a * a + b * b + 2 * ab2(c) < 1 - 1e-6 };
    };
    const grid = () => {
      const n = st.n; let g = st.c[n];
      if (!Array.isArray(g) || g.length !== C || g.some((col) => !Array.isArray(col) || col.length !== n)) g = st.c[n] = Array.from({ length: C }, () => Array(n).fill(""));
      g.forEach((col) => col.forEach((x, q) => { if (!CELLS.includes(x)) col[q] = ""; }));
      return g;
    };
    const run = (g, n) => {
      let s = zero(n);
      for (let k = 0; k < g.length; k++) {
        const col = g[k], c = col.indexOf("●"), t = col.indexOf("⊕");
        const nc = col.filter((x) => x === "●").length, nt = col.filter((x) => x === "⊕").length;
        if ((nc || nt) && !(nc === 1 && nt === 1)) return { err: k + 1 };
        col.forEach((x, q) => { if (G1[x]) s = apply1(s, x, q, n); });
        if (nc) s = cnot(s, c, t, n);
      }
      return { s };
    };
    const render = (save) => {
      const n = st.n, g = grid();
      root.querySelectorAll("[data-n]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.n === n)));
      root.querySelector("[data-wires]").innerHTML = Array.from({ length: n }, (_, q) => `<div class="fs-wire"><b>q${q}</b>${g.map((col, k) =>
        `<button type="button" class="${col[q] ? "on" : ""}" data-q="${q}" data-k="${k}" aria-label="q${q}, ${k + 1}-баған: ${{ "": "бос", "●": "CNOT басқарушысы", "⊕": "CNOT нысанасы" }[col[q]] || col[q]}">${col[q] || "·"}</button>`).join("")}</div>`).join("");
      const r = run(g, n), msg = root.querySelector("[data-msg]");
      if (r.err) { msg.textContent = `${r.err}-бағанда CNOT толық емес: бір бағанда дәл бір ● және бір ⊕ тұруы керек.`; root.querySelector("[data-state]").innerHTML = ""; }
      else {
        const one = Array.from({ length: n }, (_, q) => single(r.s, q, n)), mixed = one.flatMap((x, q) => (x.mixed ? [q] : [])), all = g.flat().filter(Boolean), top = r.s.findIndex((z) => ab2(z) > 1 - 1e-6);
        const free = one.flatMap((x, q) => (x.mixed ? [] : ["q" + q]));
        msg.textContent = !all.length ? "Тізбек әзірге бос. q0 жолының бірінші ұяшығын бас: басқан сайын гейт ауысады."
          : mixed.length ? `Шатасқан кубиттер: ${mixed.map((q) => "q" + q).join(", ")}${free.length ? `; бөлек тұрғаны: ${free.join(", ")}` : ""}. Шатасқандарын жеке-жеке күйге жіктеп жаза алмайсың.`
          : top >= 0 ? `Шатасу жоқ, кездейсоқтық та жоқ: өлшесең, әрқашан ${ket(top, n)} шығады.` : "Шатасу жоқ: әр кубиттің өз күйі бар, бірін өлшеу екіншісінің ықтималдығын өзгертпейді.";
        tried({ n, s: r.s, all, mixed, ones: one.map((x) => x.one) });
        TG.forEach((t) => { if (t.n === n && samePhase(r.s, t.s)) st.got[t.k] = true; });
        root.querySelector("[data-state]").innerHTML = `<div class="mk-tw fs-scroll" tabindex="0" role="region" aria-label="Кесте: Күй векторы"><table class="mk-tab fs-tab"><caption>Күй векторы</caption><thead><tr><th scope="col">Базис</th><th scope="col">Амплитуда</th><th scope="col">Ықтималдық</th></tr></thead><tbody>${
          r.s.map((z, i) => `<tr${ab2(z) > 1e-9 ? ' class="is-ok"' : ""}><td>${ket(i, n)}</td><td>${cstr(z)}</td><td>${dec(ab2(z) * 100, 1)}%</td></tr>`).join("")}</tbody></table></div>`;
      }
      const ok = TG.every((t) => st.got[t.k]); st.ok = !!st.ok || ok;
      root.querySelector("[data-tg]").innerHTML = TG.map((t) => `<li class="${st.got[t.k] ? "is-ok" : ""}">${st.got[t.k] ? "✓" : "○"} ${h.esc(t.t)}</li>`).join("") +
        (ok ? "<li><b>Миссия орындалды.</b></li>" : "");
      if (save) h.put("circuit", st);
    };
    root.querySelector("[data-wires]").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-q]"); if (!b) return;
      const g = grid(), q = +b.dataset.q, k = +b.dataset.k;
      g[k][q] = CELLS[(CELLS.indexOf(g[k][q]) + 1) % CELLS.length];
      render(true);
      const nb = root.querySelector(`[data-q="${q}"][data-k="${k}"]`); if (nb) nb.focus();
    });
    root.querySelectorAll("[data-n]").forEach((b) => b.addEventListener("click", () => { st.n = +b.dataset.n; render(true); }));
    root.querySelector("[data-clear]").addEventListener("click", () => { st.c[st.n] = null; render(true); });
    render(false);
  };

  // ================================================================ 3. Гровер
  T.grover = (root, h) => {
    const D = h.DATA, NS = D.ns || [2, 3, 4], MAX = D.maxit || 6, ASK = D.ask || [3, 4];
    let st = h.get("grover", null);
    if (!st || typeof st.ans !== "object" || !st.ans) st = { n: 2, m: 0, k: 0, ans: {}, ok: false };
    if (!NS.includes(st.n)) st.n = NS[0];
    if (!Number.isInteger(st.k) || st.k < 0 || st.k > MAX) st.k = 0;
    if (!Number.isInteger(st.m) || st.m < 0) st.m = 0;
    const best = (n) => Math.round(Math.PI / (4 * Math.asin(1 / Math.sqrt(1 << n))) - 0.5);
    root.innerHTML = `<div class="fs-lab"><div data-amp></div>
      <div class="fs-ctl"><p class="fs-goal">Мақсат: N = ${ASK.map((n) => 1 << n).join(" және N = ")} үшін ықтималдықтың алғашқы шыңын беретін итерация санын тап</p>
        <label><span>Кубит саны</span><select name="n">${NS.map((n) => `<option value="${n}">${n} кубит, N = ${1 << n}</option>`).join("")}</select></label>
        <label><span>Белгіленген элемент</span><select name="m"></select></label>
        <p class="mk-cta"><button type="button" class="btn gold" data-it>Бір итерация</button> <button type="button" class="btn" data-zero>Басынан</button></p>
        <p class="mk-big" data-st aria-live="polite"></p><p class="mk-note" data-why aria-live="polite"></p>
        ${ASK.map((n) => `<label class="mk-f"><span>N = ${1 << n}: алғашқы шыңға дейінгі итерация саны</span><input name="a${n}" type="text" inputmode="numeric" autocomplete="off"></label>`).join("")}
        <p class="mk-cta"><button type="button" class="btn" data-check>Тексеру</button></p><p class="mk-note" data-msg aria-live="polite"></p></div></div>`;
    const tried = h.tries(root, "grover", [
      ["Кубит санын да ауыстырып көр: итерация жасағанда табу ықтималдығы кездейсоқ таңдаудан төмен түссін.", (x) => x.k > 0 && x.p < x.p0 - .005, "Көбірек жұмыс кейде мүлде жұмыс істемегеннен нашар: тоқтайтын сәтті алдын ала есептеу керек."],
      ["Белгіленген элементтің амплитудасы оң, қалғандарынікі теріс болсын, ал табу ықтималдығы 90%-дан ассын.", (x) => x.at > 0 && x.rest < -.001 && x.p > .9, "Күй дәл шыңнан сәл асып бұрылды. Итерация саны бүтін болғандықтан, ең жақсы сәттің өзінде ықтималдық 100%-ға жетпеуі мүмкін."],
      ["Барлық амплитуда теріс болсын, соған қарамай табу ықтималдығы 99%-дан ассын.", (x) => x.at < 0 && x.rest < -.001 && x.p > .99, "Ортақ минус - жаһандық фаза: ықтималдық амплитуданың квадраты болғандықтан, өлшем оны көрмейді. Бірақ бұл шыңға оракул үш есе көп шақырылды."],
    ]);
    const sn = root.querySelector("[name=n]"), sm = root.querySelector("[name=m]");
    const fillM = () => { const N = 1 << st.n; sm.innerHTML = Array.from({ length: N }, (_, i) => `<option value="${i}">${ket(i, st.n)}</option>`).join(""); if (st.m >= N) st.m = 0; sm.value = String(st.m); };
    const amps = (kk) => {
      const N = 1 << st.n; let a = Array(N).fill(1 / Math.sqrt(N));
      for (let k = 0; k < kk; k++) { a[st.m] = -a[st.m]; const mean = a.reduce((x, y) => x + y, 0) / N; a = a.map((v) => 2 * mean - v); }
      return a;
    };
    const render = (save) => {
      const a = amps(st.k), p = a[st.m] * a[st.m], p0 = 1 / (1 << st.n), pc = (x) => dec(x * 100, 1) + "%", b = st.k ? amps(st.k - 1)[st.m] ** 2 : 0;
      root.querySelector("[data-amp]").innerHTML = `<p class="mk-note">Амплитудалар: бағанның ұзындығы - модулі, іші бос баған - теріс</p>` +
        bars(a.map((v, i) => [ket(i, st.n) + (i === st.m ? " ★" : ""), Math.abs(v), dec(v, 3), v < -5e-4]));
      root.querySelector("[data-st]").textContent = `${st.k} итерация: белгіленгенді табу ықтималдығы ${pc(p)}`;
      root.querySelector("[data-why]").textContent = (!st.k ? `Әзірге барлық элемент тең: көзді жұмып бірін таңдасаң да, дәл осындай мүмкіндік бар.`
        : near(p, b) ? "Соңғы итерация ықтималдықты өзгертпеді." : p > b ? `Соңғы итерация көмектесті: ${pc(b)} → ${pc(p)}.` : `Соңғы итерация зиян келтірді: ${pc(b)} → ${pc(p)}.`)
        + (st.k && p < p0 - 1e-6 ? ` Енді кездейсоқ таңдаған тиімдірек (${pc(p0)}).` : "") + (st.k >= MAX ? ` Құрал ең көбі ${MAX} итерация жасайды: «Басынан» батырмасын бас.` : "");
      root.querySelector("[data-it]").disabled = st.k >= MAX;
      if (save) h.put("grover", st);
      tried({ n: st.n, k: st.k, p, p0, at: a[st.m], rest: a[st.m ? 0 : 1] });
    };
    sn.value = String(st.n); fillM();
    sn.addEventListener("change", () => { st.n = +sn.value; st.k = 0; fillM(); render(true); });
    sm.addEventListener("change", () => { st.m = +sm.value; st.k = 0; render(true); });
    root.querySelector("[data-it]").addEventListener("click", () => { if (st.k < MAX) st.k++; render(true); });
    root.querySelector("[data-zero]").addEventListener("click", () => { st.k = 0; render(true); });
    ASK.forEach((n) => { root.querySelector(`[name=a${n}]`).value = /^(string|number)$/.test(typeof st.ans[n]) ? st.ans[n] : ""; });
    root.querySelector("[data-check]").addEventListener("click", () => {
      let all = true, odd = false;
      ASK.forEach((n) => {
        const inp = root.querySelector(`[name=a${n}]`), v = String(inp.value).trim(), x = S.num(v), num = Number.isInteger(x) && x >= 0, good = num && x === best(n), f = inp.closest(".mk-f");
        st.ans[n] = v.slice(0, 8); all = all && good; odd = odd || !num;
        f.classList.remove("is-ok", "is-no"); if (v) f.classList.add(good ? "is-ok" : "is-no");
      });
      st.ok = !!st.ok || all;
      root.querySelector("[data-msg]").textContent = all ? "Дұрыс. Миссия орындалды." : odd ? "Екі өріске де бүтін сан жаз, мысалы 1." : "Әлі емес: итерацияны бір-бірлеп жасап, ықтималдықтың бірінші шыңын тап.";
      h.put("grover", st);
    });
    render(false);
  };

  // ================================================================ 4. BB84
  T.bb84 = (root, h) => {
    const D = h.DATA, N = D.n || 64, LIM = D.limit || 0.11;
    let st = h.get("bb84", null);
    if (!st || typeof st !== "object") st = { seed: 1, eve: false, clean: false, caught: false, ok: false };
    st.seed = Math.max(1, Math.min(9999, Math.round(+st.seed || 1)));
    root.innerHTML = `<div class="fs-ctl"><p class="fs-goal">Мақсат: тыңдаушысыз да, тыңдаушымен де кемінде бір сеансты дұрыс бағала (шек: QBER > ${dec(LIM * 100, 0)}% болса, кілт тасталады)</p>
      <label style="display:flex;align-items:center;gap:8px;min-height:2.4rem"><input type="checkbox" name="eve" style="width:20px;height:20px;flex:none"> Ева арнада (тыңдаушы)</label>
      <p class="mk-cta"><button type="button" class="btn gold" data-run>Сеансты іске қосу</button> <button type="button" class="btn" data-new>Жаңа сеанс</button></p>
      <p class="mk-big" data-st aria-live="polite"></p><div data-tab></div>
      <p class="mk-cta"><button type="button" class="btn" data-dec="keep">Кілтті қолдану</button> <button type="button" class="btn" data-dec="drop">Кілтті тастау</button></p>
      <p class="mk-note" data-msg aria-live="polite"></p><ul ${LIST} data-tg></ul></div>`;
    const tried = h.tries(root, "bb84", [
      ["Кілті 15 биттен қысқа сеанс тап та, ереже бойынша дұрыс шешім таңда.", (x) => x.key < 15 && !!x.dec && (x.dec === "drop") === (x.qber > LIM), "Базистің сәйкес келуі - кездейсоқтық, оған қоса електен өткен биттің жартысы тексеруге жұмсалады. Ұзын кілтке көп фотон керек."],
      ["Ева тұрған сеанста тексерілген биттің үштен бірінен көбі қате шықсын.", (x) => x.eve && x.qber > 1 / 3, "Ева да, ереже де сол, бірақ қысқа сеанста қате үлесі кең ауытқиды: бір сеансқа қарап қорытынды жасау қиын."],
      ["Ева арнада тұрсын, ал ереже соған қарамай «Кілтті қолдану» шешімін дұрыс десін.", (x) => x.eve && x.dec === "keep" && x.qber <= LIM, "Шектен төмен QBER - Еваның жоқтығының дәлелі емес. Тексерілген бит неғұрлым көп болса, оның жасырынуы соғұрлым қиын."],
    ]);
    const eveEl = root.querySelector("[name=eve]");
    eveEl.checked = !!st.eve;
    let cur = null;
    const B = (x) => (x ? "×" : "+"), bit = (x) => (x ? "1" : "0");
    const session = (seed, eve) => {
      const r = mulberry32(1000 + seed), rows = [], sift = [];
      for (let i = 0; i < N; i++) {
        const ab = r() < 0.5, aB = r() < 0.5, bB = r() < 0.5, eB = r() < 0.5, er = r() < 0.5, br = r() < 0.5;
        let pb = ab, pB = aB;
        if (eve) { pb = eB === aB ? ab : er; pB = eB; }
        const bb = bB === pB ? pb : br, kept = aB === bB;
        const row = { ab, aB, eB, bB, bb, kept, test: false };
        if (kept) { row.test = sift.length % 2 === 0; sift.push(row); }
        rows.push(row);
      }
      const test = sift.filter((x) => x.test), err = test.filter((x) => x.ab !== x.bb).length;
      return { rows, sifted: sift.length, tested: test.length, err, key: sift.length - test.length, qber: test.length ? err / test.length : 0, eve };
    };
    const goals = () => {
      root.querySelector("[data-tg]").innerHTML = [["clean", "Тыңдаушысыз сеанс: кілт дұрыс қабылданды"], ["caught", "Тыңдаушымен сеанс: Ева қатеден табылып, кілт тасталды"]]
        .map(([k, t]) => `<li class="${st[k] ? "is-ok" : ""}">${st[k] ? "✓" : "○"} ${t}</li>`).join("") + (st.ok ? "<li><b>Миссия орындалды.</b></li>" : "");
    };
    const run = (e) => {
      const again = e && e.currentTarget && e.currentTarget.dataset.run !== undefined;
      st.eve = eveEl.checked; cur = session(st.seed, st.eve);
      root.querySelector("[data-st]").textContent = `${st.seed}-сеанс: електен ${cur.sifted} бит өтті, ${cur.tested} бит тексерілді, қате ${cur.err}, QBER ${dec(cur.qber * 100, 1)}%, кілт ${cur.key} бит`;
      root.querySelector("[data-tab]").innerHTML = `<div class="mk-tw fs-scroll" tabindex="0" role="region" aria-label="Кесте: Алғашқы 16 фотон"><table class="mk-tab fs-tab"><caption>Алғашқы 16 фотон</caption><thead><tr><th scope="col">№</th><th scope="col">Алиса: бит, базис</th>${st.eve ? '<th scope="col">Ева: базис</th>' : ""}<th scope="col">Боб: базис, бит</th><th scope="col">Тағдыры</th></tr></thead><tbody>${
        cur.rows.slice(0, 16).map((x, i) => `<tr class="${x.kept && x.test && x.ab !== x.bb ? "is-no" : x.kept ? "is-ok" : ""}"><td>${i + 1}</td><td>${bit(x.ab)}, ${B(x.aB)}</td>${st.eve ? `<td>${B(x.eB)}</td>` : ""}<td>${B(x.bB)}, ${bit(x.bb)}</td><td>${
          !x.kept ? "тасталды" : x.test ? (x.ab === x.bb ? "тексерілді ✓" : "тексерілді: қате") : "кілтке"}</td></tr>`).join("")}</tbody></table></div><p class="mk-note">Базистері сәйкес келмеген фотон тасталады, қалғанының жартысы ашық тексеріледі, жартысы кілтке кетеді.</p>`;
      root.querySelector("[data-msg]").textContent = (again ? "Сеанс нөмірі сол болғандықтан, нәтиже қайталанды: жаңасын «Жаңа сеанс» береді. " : "") + `Тексерілген ${cur.tested} биттің әр қатесі QBER-ге ${dec(100 / cur.tested, 1)}% қосады. Енді шешім таңда: кілтті қолдану не тастау.`;
      h.put("bb84", st);
      tried({ ...cur, dec: "" });
    };
    root.querySelector("[data-run]").addEventListener("click", run);
    root.querySelector("[data-new]").addEventListener("click", (e) => { st.seed = st.seed % 9999 + 1; run(e); });
    eveEl.addEventListener("change", run);
    root.querySelectorAll("[data-dec]").forEach((b) => b.addEventListener("click", () => {
      const msg = root.querySelector("[data-msg]");
      const drop = b.dataset.dec === "drop", high = cur.qber > LIM, right = drop === high;
      let t = right ? `Ереже бойынша дұрыс: QBER ${dec(cur.qber * 100, 1)}% ${high ? "шектен жоғары" : "шектен төмен"}.` : `Ереже бойынша қате: QBER ${dec(cur.qber * 100, 1)}%, шек ${dec(LIM * 100, 0)}%.`;
      if (right && !high && cur.eve) t += " Бірақ бұл сеанста Ева болды: тексерілген бит аз болғандықтан ол байқалмады. Ұзынырақ сеанс керек.";
      if (right && !high && !cur.eve) st.clean = true;
      if (right && high && cur.eve) st.caught = true;
      st.ok = !!st.ok || (st.clean && st.caught);
      msg.textContent = t; goals(); h.put("bb84", st);
      tried({ ...cur, dec: b.dataset.dec });
    }));
    goals(); run();
  };

  // ================================================================ 2-модуль (quantum_m2.py): телепортация және Шор алгоритмі
  const S = window.AO17Sim;
  T.teleport = (root, h) => {
    const FN = { I: "Ештеңе (I)", X: "X", Z: "Z", XZ: "X, сосын Z" };
    const st0 = h.get("teleport", null), st = st0 && typeof st0 === "object" ? st0 : {};
    const v = { th: 60, ph: 90 };
    ["th", "ph"].forEach((k) => { const x = Number(st[k]); if (isFinite(x) && x >= 0 && x <= (k === "th" ? 180 : 360)) v[k] = x; });
    let m = Number.isInteger(st.m) && st.m >= 0 && st.m < 4 ? st.m : 2, fx = own(FN, st.fx) ? st.fx : "I";
    const kv = kvl, deg = (x) => x + "°";
    root.innerHTML = `<div class="fs-lab"><div class="fs-ctl">${slide("th", "θ: |0⟩ мен |1⟩ үлесі", 0, 180, 5, v.th, deg)}${slide("ph", "φ: |1⟩ мүшесінің фазасы", 0, 360, 15, v.ph, deg)}
        <ul class="fs-kv" data-psi></ul>
        <p><b>Алисаның өлшемі m₁m₂</b></p><div class="fs-btns" role="group" aria-label="Өлшем">${[0, 1, 2, 3].map((i) => `<button type="button" data-m="${i}">${i.toString(2).padStart(2, "0")}</button>`).join("")}</div>
        <p><b>Бобтың түзетуі</b></p><div class="fs-btns" role="group" aria-label="Түзету">${Object.keys(FN).map((k) => `<button type="button" data-f="${k}">${FN[k]}</button>`).join("")}</div></div>
      <div><ul class="fs-kv" data-kv aria-live="polite"></ul><p class="mk-note" data-why aria-live="polite"></p><div class="mk-tw fs-scroll" tabindex="0" role="region" aria-label="Кесте: Төрт нәтиже: Бобтың кубиті түзетуге дейін"><table class="fs-tab"><caption>Төрт нәтиже: Бобтың кубиті түзетуге дейін</caption>
        <thead><tr><th scope="col">m₁m₂</th><th scope="col"><abbr title="Ықтималдық" style="text-decoration:none">P</abbr></th><th scope="col">Бобтың кубиті</th></tr></thead><tbody data-tb></tbody></table></div></div></div>
      <h3>Миссия: алты тапсырма</h3><div data-tasks></div>`;
    const ins = [...root.querySelectorAll("input[type=range]")];
    const tried = h.tries(root, "teleport", [
      ["Өлшем 11 болсын. ψ полюсте де, экваторда да тұрмасын, ал сәйкестік 1-ге жетсін.", (x) => x.m === 3 && x.fid > .9999 && ![0, 90, 180].includes(x.th), "ψ қандай болса да, түзету өзгермейді: ол тек Алисаның екі битіне байланысты. Сондықтан Боб ψ-ді білмей-ақ түзете алады."],
      ["Өлшем 00, түзету керек емес, бірақ Боб Z жасап қойды. Сәйкестік 0 болатын ψ тап.", (x) => x.m === 0 && x.fx === "Z" && x.fid < 1e-6, "Z сфераны z осінің айналасында 180°-қа бұрады: экватордағы нүкте қарама-қарсы бетке өтеді, ал полюстегі ψ орнынан қозғалмайды."],
      ["Өлшем 01, түзету I: сонда да сәйкестік 1 болатын ψ тап.", (x) => x.m === 1 && x.fx === "I" && x.fid > .9999, "Керек гейт кейбір ψ-ді мүлде өзгертпейді, сондықтан оны ұмытқан хаттама да дұрыс көрінеді. Бір ғана күймен сынау аз."],
    ]);
    const q2 = lin;
    const draw = () => {
      ins.forEach((i) => { v[i.name] = readSlide(root, i, deg); });
      const th = v.th * Math.PI / 180, ph = v.ph * Math.PI / 180, a = [Math.cos(th / 2), 0], b = [Math.cos(ph) * Math.sin(th / 2), Math.sin(ph) * Math.sin(th / 2)];
      let s = zero(3);
      s[0] = a; s[4] = b;
      s = apply1(s, "H", 1, 3); s = cnot(s, 1, 2, 3); s = cnot(s, 0, 1, 3); s = apply1(s, "H", 0, 3);
      const res = [0, 1, 2, 3].map((k) => { const amp = [s[k << 1], s[(k << 1) | 1]], p = ab2(amp[0]) + ab2(amp[1]), n = Math.sqrt(p); return [p, amp.map((z) => [z[0] / n, z[1] / n])]; });
      root.querySelector("[data-psi]").innerHTML = kv([["Алисаның ψ күйі", q2(a, b)]]);
      root.querySelector("[data-tb]").innerHTML = res.map(([p, bo], k) => `<tr${k === m ? ON : ""}><td>${k.toString(2).padStart(2, "0")}</td><td>${dec(p * 100, 1)}%</td><td>${q2(bo[0], bo[1])}</td></tr>`).join("");
      let bob = res[m][1];
      if (fx === "X" || fx === "XZ") bob = [bob[1], bob[0]];
      if (fx === "Z" || fx === "XZ") bob = [bob[0], [-bob[1][0], -bob[1][1]]];
      // сәйкестік |⟨ψ|bob⟩|²
      const ip = [a[0] * bob[0][0] + a[1] * bob[0][1] + b[0] * bob[1][0] + b[1] * bob[1][1], a[0] * bob[0][1] - a[1] * bob[0][0] + b[0] * bob[1][1] - b[1] * bob[1][0]], fid = ab2(ip);
      root.querySelectorAll("[data-m]").forEach((x) => x.setAttribute("aria-pressed", String(+x.dataset.m === m)));
      root.querySelectorAll("[data-f]").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.f === fx)));
      root.querySelector("[data-kv]").innerHTML = kv([["Бобтың кубиті түзетуден кейін", q2(bob[0], bob[1])], ["ψ-мен сәйкестік", dec(fid, 3) + (fid > 0.9999 ? " ✓ күй жетті" : "")]]);
      root.querySelector("[data-why]").textContent = fid > .9999 ? `Бобтың кубиті енді дәл ψ${ip[0] < .9999 ? " (жазылуындағы айырма - жаһандық фаза ғана)" : ""}. Осы түзету басқа ψ үшін де жарай ма? θ мен φ-ді жылжытып көр.`
        : fid < 1e-6 ? "Боб ψ-ге қарама-қарсы күй алды: түзету қате."
        : `Күй әлі ψ емес. «Бұл ψ ме?» деп өлшесек, жауап ${dec(fid * 100, 1)}% ықтималдықпен «иә» болар еді.`;
      const s0 = h.get("teleport", {}) || {};
      h.put("teleport", Object.assign(s0, { th: v.th, ph: v.ph, m, fx }));
      tried({ th: v.th, ph: v.ph, m, fx, fid });
    };
    ins.forEach((i) => i.addEventListener("input", draw));
    root.querySelectorAll("[data-m]").forEach((x) => x.addEventListener("click", () => { m = +x.dataset.m; draw(); }));
    root.querySelectorAll("[data-f]").forEach((x) => x.addEventListener("click", () => { fx = x.dataset.f; draw(); }));
    draw();
    S.tasks(root.querySelector("[data-tasks]"), h, "teleport", h.DATA.tasks || [], { hint: "m₁ Z-ке, m₂ X-ке жауап береді", done: "Телепортация түсіндірілді" });
  };

  T.shor = (root, h) => {
    const PR = h.DATA.presets || [], MX = h.DATA.max || 45;
    const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
    const pw = (a, e, n) => { let r = 1 % n; a %= n; while (e > 0) { if (e & 1) r = r * a % n; a = a * a % n; e >>= 1; } return r; };
    // Fraction(y, q).limit_denominator(N - 1) (Python-дағы алгоритм): бөлімі шектеулі ең жақын бөлшек
    const limden = (y, q, mx) => {
      const g = gcd(y, q); let n = y / g, d = q / g;
      if (d <= mx) return [n, d];
      const n0 = n, d0 = d;
      let p0 = 0, q0 = 1, p1 = 1, q1 = 0;
      for (;;) { const a = Math.floor(n / d), q2 = q0 + a * q1; if (q2 > mx) break; [p0, q0, p1, q1] = [p1, q1, p0 + a * p1, q2]; [n, d] = [d, n - a * d]; }
      const k = Math.floor((mx - q0) / q1), b1 = [p0 + k * p1, q0 + k * q1], b2 = [p1, q1];
      const dist = (f) => Math.abs(f[0] * d0 - n0 * f[1]) / f[1];
      return dist(b2) <= dist(b1) ? b2 : b1;
    };
    const st0 = h.get("shor", null), st = st0 && typeof st0 === "object" ? st0 : {};
    let N = Number.isInteger(st.N) && st.N >= 3 && st.N <= MX ? st.N : 15, A = Number.isInteger(st.a) && st.a >= 2 && st.a < N ? st.a : 7, Y = Number.isInteger(st.y) ? st.y : null;
    root.innerHTML = `<div class="fs-ctl"><div class="fs-btns" role="group" aria-label="Мысал">${PR.map(([n, a], i) => `<button type="button" data-p="${i}">N = ${n}, a = ${a}</button>`).join("")}</div>
        <div class="fs-kv"><label class="mk-f"><span>N (3-${MX})</span><input name="N" type="text" inputmode="numeric" autocomplete="off"></label><label class="mk-f"><span>a (2 ≤ a &lt; N)</span><input name="a" type="text" inputmode="numeric" autocomplete="off"></label>
          <label class="mk-f"><span>Өлшенген y</span><input name="y" type="text" inputmode="numeric" autocomplete="off"></label></div></div>
      <p class="mk-big" data-sum aria-live="polite"></p><ul class="fs-kv" data-kv aria-live="polite"></ul><p class="mk-note" data-seq></p><div data-chart></div><p class="mk-note" data-cf aria-live="polite"></p>
      <h3>Миссия: алты тапсырма</h3><div data-tasks></div>`;
    const tried = h.tries(root, "shor", [
      ["35-ті a = 2-ден басқа сан алып жікте: a мен 35-тің 1-ден үлкен ортақ бөлгіші болмасын.", (x) => x.N === 35 && x.a !== 2 && x.win, "Жарамды a біреу емес: сондықтан алгоритм a-ны кездейсоқ таңдайды да, сәтсіз болса, жаңасын алады."],
      ["Биік шыңға түскен y тап, бірақ бөлшек одан r емес, басқа сан шығарсын (y = 0 саналмайды).", (x) => x.y > 0 && x.py > .4 * x.top && x.d !== x.r, "Өлшем дұрыс, бірақ бөлшек қысқарып, r-дың бөлгіші ғана қалды. Сондықтан әр жауап тексеріледі."],
      ["a мен N ортақ бөлгішсіз болсын, бірақ r тақ шығып, жіктеу тоқтап қалсын.", (x) => x.r > 1 && x.r % 2 === 1, "Тәсіл a-ны r/2 дәрежеге шығарады, ал тақ r екіге бөлінбейді. Мұндай сәтсіздік қалыпты: a ауысады, жұмыс жалғасады."],
    ]);
    const f = (n) => root.querySelector(`[name="${n}"]`), sum = (t) => { root.querySelector("[data-sum]").textContent = t; };
    const kv = kvl;
    const draw = (redraw) => {
      root.querySelectorAll("[data-p]").forEach((b) => { const p = PR[+b.dataset.p]; b.setAttribute("aria-pressed", String(p[0] === N && p[1] === A)); });
      const out = root.querySelector("[data-kv]"), seq = root.querySelector("[data-seq]"), ch = root.querySelector("[data-chart]"), cf = root.querySelector("[data-cf]");
      seq.textContent = ""; ch.innerHTML = ""; cf.textContent = "";
      out.innerHTML = "";
      if (!(N >= 3 && N <= MX)) { sum(`N өрісіне 3 пен ${MX} аралығындағы бүтін сан жаз.`); return; }
      if (!(A >= 2 && A < N)) { sum(`a өрісіне 2 мен ${N - 1} аралығындағы бүтін сан жаз.`); return; }
      let prime = N > 1;
      for (let k = 2; k * k <= N; k++) if (N % k === 0) prime = false;
      if (prime) { sum(`${N} - жай сан: оны көбейткіштерге жіктеуге болмайды. Құрама сан таңда, мысалы 21.`); return; }
      const g = gcd(A, N);
      if (g > 1) { sum(`Кездейсоқ сәттілік: ${N} = ${g} · ${N / g}. Мұнда кванттық бөлік керек болмай қалды.`); out.innerHTML = kv([["ЕҮОБ(a, N)", String(g)]]); return; }
      const xs = [];
      let x = A % N, r = 1;
      while (x !== 1) { xs.push(x); x = x * A % N; r++; }
      xs.push(1);
      let Q = 1;
      while (Q < N * N) Q *= 2;
      seq.textContent = `aˣ mod N, x = 1, 2, …: ${xs.slice(0, 24).join(", ")}${xs.length > 24 ? ", …" : ""}  (кванттық компьютер бұл тізбекті жазбайды: ол тек r-ды QFT шыңдары арқылы береді)`;
      const half = r % 2 ? null : pw(A, r / 2, N);
      const any = () => { for (let b = 2; b < N - 1; b++) if (gcd(b, N) === 1 && b * b % N === 1) return true; return false; };   // ±1-ден басқа 1-дің түбірі жоқ болса, көбейткіш ешқашан шықпайды
      const win = half !== null && half !== N - 1, g1 = win ? gcd(half - 1, N) : 1;
      sum(win ? `Сәтті: ${N} = ${g1} · ${N / g1}.` : any() ? "Бұл a көбейткіш бермейді: басқа a таңда."
        : `N = ${N} үшін ешбір a жарамайды: Шор тәсілі тақ әрі кемі екі түрлі жай бөлгіші бар N-ге арналған. Басқа N таңда.`);
      const res = r % 2 ? "r тақ: r/2 бүтін сан емес, a^(r/2) есептелмейді" : !win ? `a^(r/2) = ${half} ≡ −1 (mod ${N})` :
        `ЕҮОБ(${half} − 1, ${N}) = ${gcd(half - 1, N)}, ЕҮОБ(${half} + 1, ${N}) = ${gcd(half + 1, N)}`;
      out.innerHTML = kv([["Рет r", String(r)], ["Регистр Q = 2ᵗ ≥ N²", `${dec(Q, 0)} (t = ${Math.log2(Q)})`], ["Классикалық соңы", res]]);
      // QFT-дан кейінгі регистрдің үлестірімі (x₀ = 0): P(y) = |Σⱼ e^{2πi·y·j·r/Q}|² / (Q·m)
      const m = Math.ceil(Q / r), P = new Array(Q);
      for (let y = 0; y < Q; y++) { let re = 0, im = 0; for (let j = 0; j < m; j++) { const t = 2 * Math.PI * y * j * r / Q; re += Math.cos(t); im += Math.sin(t); } P[y] = (re * re + im * im) / (Q * m); }
      const top = Math.max(...P);
      ch.innerHTML = S.chart([{ d: P.map((p, y) => [y, p]), cls: "a" }], { x0: 0, x1: Q, y0: 0, y1: Math.ceil(top * 20) / 20, fy: (t) => dec(t, 2), fx: (t) => dec(t, 0) }, `QFT-дан кейінгі есептеу регистрінің ықтималдығы, Q = ${dec(Q, 0)}`);
      let d = null;
      if (Y !== null && Y >= 0 && Y < Q) {
        let s; [s, d] = limden(Y, Q, N - 1);
        const back = pw(A, d, N);
        cf.textContent = `y = ${Y}: P(y) = ${dec(P[Y], 4)}${P[Y] < .001 ? " (мұндай y іс жүзінде шықпайды)" : ""}. ` + (!Y ? "Бірақ y = 0 рет туралы ештеңе айтпайды: қайта өлше."
          : `${Y}/${Q} ${s * Q === Y * d ? "=" : "≈"} ${s}/${d}, демек r-дың үміткері ${d}. Тексеру: ${A}${SUP(d)} mod ${N} = ${back}${d === r ? " - рет табылды ✓" : back === 1 ? ` - бірақ бұл ең кіші дәреже емес: рет ${r}, ал ${d} - оның еселігі` : " - бұл рет емес: еселігін байқа не қайта өлше"}.`);
      } else if (Y !== null) cf.textContent = `y өрісіне 0 мен ${dec(Q - 1, 0)} аралығындағы бүтін сан жаз.`;
      else cf.textContent = `Енді өлшеп көр: графиктегі бір шыңның нөмірін y өрісіне жаз, мысалы ${Math.round(Q / r)}.`;
      tried({ N, a: A, r, win, y: Y, d, top, py: d === null ? 0 : P[Y] });
      if (redraw !== false) h.put("shor", Object.assign(h.get("shor", {}) || {}, { N, a: A, y: Y !== null && Y >= 0 && Y < Q ? Y : null }));
    };
    const sync = () => { f("N").value = N; f("a").value = A; f("y").value = Y === null ? "" : Y; };
    root.querySelectorAll("[data-p]").forEach((b) => b.addEventListener("click", () => { [N, A] = PR[+b.dataset.p]; Y = null; sync(); draw(); }));
    ["N", "a", "y"].forEach((k) => f(k).addEventListener("input", () => {
      const int = (x) => { const t = S.num(f(x).value); return Number.isInteger(t) ? t : -1; };
      N = int("N"); A = int("a"); Y = f("y").value.trim() ? int("y") : null; draw();
    }));
    sync(); draw(false);
    S.tasks(root.querySelector("[data-tasks]"), h, "shor", h.DATA.tasks || [], { hint: "рет пен тізбекті бөлшекті симулятормен тексер", done: "Банкке жауап дайын" });
  };

  // ================================================================ 3-модуль (quantum_m3.py): LWE торлы шифрлау және кванттық қайталағыш
  T.lwe = (root, h) => {
    const D = h.DATA, Q = D.q || 97, A = D.A || [], SK = D.s || [], E = D.e0 || [], B0 = D.base || {};
    const st0 = h.get("lwe", null), st = st0 && typeof st0 === "object" ? st0 : {};
    const okRows = (r) => Array.isArray(r) && r.length > 0 && r.every((i) => Number.isInteger(i) && i >= 0 && i < A.length);
    let rows = okRows(st.rows) ? [...new Set(st.rows)] : (B0.rows || [0]).slice(), bit = st.bit === 0 || st.bit === 1 ? st.bit : (B0.bit === 0 ? 0 : 1);
    const v = { k: Number.isInteger(st.k) && st.k >= 0 && st.k <= 12 ? st.k : (B0.k || 1) };
    const md = (x) => ((x % Q) + Q) % Q, dot = (u, w) => u.reduce((t, x, i) => t + x * w[i], 0);
    root.innerHTML = `<div class="fs-lab"><div class="fs-ctl">${slide("k", "Шу көбейткіші k", 0, 12, 1, v.k, String)}
        <p><b>Шифрланатын бит</b></p><div class="fs-btns" role="group" aria-label="Бит"><button type="button" data-b="0">0</button><button type="button" data-b="1">1</button></div>
        <p><b>Ашық кілттің жолдары</b> (кемінде біреуін таңда)</p><div class="fs-btns" role="group" aria-label="Жолдар">${A.map((_, i) => `<button type="button" data-r="${i}">${i + 1}</button>`).join("")}</div>
        <p class="mk-note">Құпия кілт s = (${SK.join(", ")}), q = ${Q}. Шынайы жүйеде s жасырын, ал ашық кілт тек (A, b).</p></div>
      <div><div class="mk-tw fs-scroll" tabindex="0" role="region" aria-label="Кесте: Ашық кілт: A жолдары және b = ⟨A, s⟩ + k·e mod ${Q}"><table class="fs-tab"><caption>Ашық кілт: A жолдары және b = ⟨A, s⟩ + k·e mod ${Q}</caption>
        <thead><tr><th scope="col">Жол</th><th scope="col">A</th><th scope="col">e</th><th scope="col">b</th></tr></thead><tbody data-tb></tbody></table></div>
        <ul class="fs-kv" data-kv aria-live="polite"></ul><p class="mk-note" data-why aria-live="polite"></p>
        <p class="mk-note">Шешім ережесі: ${dec(Q / 4, 2)} &lt; d &lt; ${dec(3 * Q / 4, 2)} болса 1, әйтпесе 0.</p></div></div>
      <h3>Миссия: алты тапсырма</h3><div data-tasks></div>`;
    const tried = h.tries(root, "lwe", [
      ["Дәл үш жол таңда да, бит қате ашылатындай ет.", (x) => x.n === 3 && !x.ok[x.bit], "Аз жол да шифрды бұзуы мүмкін: қателерінің таңбасы бірдей болса, шу бір бағытқа жиналады."],
      ["k = 12 болсын, кемінде бес жол таңда. Соған қарамай бит дұрыс ашылсын.", (x) => x.k === 12 && x.n >= 5 && x.ok[x.bit], "Плюс пен минус қателер бірін-бірі жояды: маңыздысы - шудың әр жолдағы шамасы емес, жиынтығы."],
      ["Сол бір жолдар мен k-да 0 биті дұрыс, ал 1 биті қате ашылсын. Теріс қателі жолдарға қара.", (x) => x.ok[0] && !x.ok[1], "97 тақ сан, сондықтан 48 - оның дәл жартысы емес. 1 биті төменгі шекараға сәл жақын тұр, сондықтан теріс шуға осалырақ."],
    ]);
    const ins = [...root.querySelectorAll("input[type=range]")];
    const draw = (e) => {
      ins.forEach((i) => { v[i.name] = readSlide(root, i, String); });
      const b = A.map((r, i) => md(dot(r, SK) + v.k * (E[i] || 0)));
      root.querySelector("[data-tb]").innerHTML = A.map((r, i) => `<tr${rows.includes(i) ? ON : ""}><td>${i + 1}</td><td>(${r.join(", ")})</td><td>${dec(v.k * (E[i] || 0), 0)}</td><td>${b[i]}</td></tr>`).join("");
      root.querySelectorAll("button[data-r]").forEach((x) => x.setAttribute("aria-pressed", String(rows.includes(+x.dataset.r))));
      root.querySelectorAll("[data-b]").forEach((x) => x.setAttribute("aria-pressed", String(+x.dataset.b === bit)));
      const u = SK.map((_, j) => md(rows.reduce((t, i) => t + A[i][j], 0))), vb = [0, 1].map((x) => md(rows.reduce((t, i) => t + b[i], 0) + x * Math.floor(Q / 2))), vv = vb[bit];
      const read = (x) => { const y = md(x - dot(u, SK)); return [y, y > Q / 4 && y < 3 * Q / 4 ? 1 : 0]; }, [d, got] = read(vv), noise = v.k * rows.reduce((t, i) => t + (E[i] || 0), 0);
      root.querySelector("[data-kv]").innerHTML = kvl([["Шифрмәтін u", `(${u.join(", ")})`], ["Шифрмәтін v", String(vv)],
        ["Ашу: d = v − ⟨u, s⟩ mod " + Q, String(d)], ["Жиналған шу", dec(noise, 0)],
        ["Алынған бит", `${got} ${got === bit ? "✓ дұрыс ашылды" : "✗ бит бұзылды"}`]]);
      const gap = Math.min(Math.abs(d - Q / 4), Math.abs(d - 3 * Q / 4));
      root.querySelector("[data-why]").textContent = (e === "last" ? "Кемінде бір жол таңдаулы қалсын: онсыз шифрлайтын ештеңе жоқ. " : "")
        + (got !== bit ? `Шифрланған бит ${bit} еді: жиналған шу d-ны шешім шекарасынан асырып жіберді.` : `Бит аман. d мен шешім шекарасының арасы: ${dec(gap, 2)}. ${gap < 6 ? "Шу сәл өссе, шифр бұзылуы мүмкін." : "Шуға әлі орын бар."}`);
      h.put("lwe", Object.assign(h.get("lwe", {}) || {}, { rows: rows.slice(), bit, k: v.k }));
      tried({ n: rows.length, k: v.k, bit, ok: vb.map((x, i) => read(x)[1] === i) });
    };
    ins.forEach((i) => i.addEventListener("input", draw));
    root.querySelectorAll("button[data-r]").forEach((x) => x.addEventListener("click", () => {
      const i = +x.dataset.r;
      if (rows.includes(i) && rows.length === 1) { draw("last"); return; }
      if (rows.includes(i)) rows = rows.filter((j) => j !== i); else rows = [...rows, i].sort((a, c) => a - c);
      draw();
    }));
    root.querySelectorAll("[data-b]").forEach((x) => x.addEventListener("click", () => { bit = +x.dataset.b; draw(); }));
    draw();
    S.tasks(root.querySelector("[data-tasks]"), h, "lwe", D.tasks || [], { hint: "бәрін mod 97 бойынша есепте, теріс қалдықты 97 қосып түзет", done: "Банкке постквантық шифрдың негізі түсіндірілді" });
  };

  T.repeater = (root, h) => {
    const B0 = h.DATA.base || {}, SRC = B0.src || 1e9, TH = B0.qber || 11;
    const st0 = h.get("repeater", null), st = st0 && typeof st0 === "object" ? st0 : {};
    const v = { L: B0.L || 1000, a: Math.round((B0.alpha || 0.2) * 100), lv: B0.levels || 3, F: Math.round((B0.F || 0.95) * 100) };
    [["L", 50, 2000], ["a", 15, 30], ["lv", 0, 5], ["F", 80, 100]].forEach(([k, a, b]) => { const x = Number(st[k]); if (Number.isInteger(x) && x >= a && x <= b) v[k] = x; });
    const eta = (L) => Math.pow(10, -v.a / 100 * L / 10), swap = (a, b) => a * b + (1 - a) * (1 - b) / 3, qb = (F) => 100 * 2 * (1 - F) / 3;
    const big = (x) => { if (x < 1e4 && x >= .01) return h.dec(Number(x.toPrecision(3)), 4); const [m, e] = x.toExponential(2).split("e"); return `${dec(m, 2)}\u00a0·\u00a010${SUP(+e)}`; };
    const wait = (t) => (t <= 1.0001 ? "1 с не одан аз" : t < 60 ? dec(t, 1) + " с" : t < 3600 ? dec(t / 60, 1) + " мин" : t < 86400 ? dec(t / 3600, 1) + " сағат" : t < 365.25 * 86400 ? dec(t / 86400, 0) + " тәулік" : (t / 86400 / 365.25 < 1e4 ? dec(t / 86400 / 365.25, 0) : big(t / 86400 / 365.25)) + " жыл");
    const U = { L: (x) => dec(x, 0) + " км", a: (x) => dec(x / 100, 2) + " дБ/км", lv: String, F: (x) => x + "%" };
    root.innerHTML = `<div class="fs-lab"><div class="fs-ctl">${slide("L", "Қашықтық L", 50, 2000, 50, v.L, U.L)}${slide("a", "Талшықтың шығыны α", 15, 30, 1, v.a, U.a)}${slide("lv", "Алмастыру деңгейі", 0, 5, 1, v.lv, U.lv)}
        ${slide("F", "Сегмент жұбының адалдығы F", 80, 100, 1, v.F, U.F)}
        <p class="mk-note">Көз секундына ${big(SRC)} фотон шығарады. Желі 2<sup>деңгей</sup> сегментке бөлінеді.</p></div>
      <div><p class="mk-big" data-why aria-live="polite"></p><ul class="fs-kv" data-kv aria-live="polite"></ul><div data-chart></div></div></div>
      <h3>Миссия: алты тапсырма</h3><div data-tasks></div>`;
    const tried = h.tries(root, "repeater", [
      ["500 км-ден ұзақ жолда тікелей талшықпен-ақ секундына кемінде бір фотон жеткіз.", (x) => x.L > 500 && x.direct > .999, "Шығын 0,2-ден 0,15 дБ/км-ге түссе, 600 км-де ағын мың есе өседі: децибел логарифмдік өлшем."],
      ["Қашықтық 1 000 км, F = 95%: сегмент саны бірден көп болсын, ал QBER шектен төмен түссін.", (x) => x.L === 1000 && x.F === 95 && x.lv > 0 && x.Qb <= TH, "Алмастыру азайса, адалдық сақталады, бірақ сегмент ұзарып, өткізуі күрт кемиді: бірін алсаң, екіншісінен ұтыласың."],
      ["Ұзындығы кемінде 1 000 км желі құр: сегменттің өткізуі 10%-дан жоғары, QBER шектен төмен.", (x) => x.L >= 1000 && x.es > .1 && x.Qb <= TH, "Сегмент қысқарса, алмастыру көбейеді, сондықтан жұптың адалдығы мінсізге жақын болуы керек. Ретранслятордың қиыны - осы."],
    ]);
    const ins = [...root.querySelectorAll("input[type=range]")];
    const draw = () => {
      ins.forEach((i) => { v[i.name] = readSlide(root, i, U[i.name]); });
      const seg = 2 ** v.lv, Ls = v.L / seg, direct = SRC * eta(v.L), f0 = v.F / 100, fs = [f0];
      for (let i = 0; i < v.lv; i++) fs.push(swap(fs[i], fs[i]));
      const F = fs[fs.length - 1], Qb = qb(F), safe = Qb <= TH, flows = SRC * eta(Ls) > .999;
      root.querySelector("[data-why]").textContent = (safe && flows ? `Кілт таратуға болады: QBER ${dec(Qb, 1)}%, шек ${TH}%.` : safe ? `QBER шектен төмен (${dec(Qb, 1)}%), бірақ кілт іс жүзінде шықпайды: ${v.lv ? "бір сегменттен" : "бұл жолдан"} секундына бір фотон да өтпейді.` : `Қауіпсіз кілт шықпайды: QBER ${dec(Qb, 1)}%, шек ${TH}%. ${v.lv ? "Не алмастыруды азайту, не жұптарды тазарту керек." : "Алмастыру жоқ, демек жұптың өзі нашар: оны тазарту керек."}`)
        + (v.lv ? ` Бір сегмент тікелей арнадан ${big(eta(Ls) / eta(v.L))} есе көп өткізеді.` : " Желі бөлінбеген: фотон бүкіл жолды тоқтаусыз өтуі керек.");
      root.querySelector("[data-kv]").innerHTML = kvl([
        ["Тікелей арнаның шығыны", `${dec(v.a / 100 * v.L, 1).replace(/,0$/, "")} дБ`],
        ["Тікелей арнаның өткізуі", `${big(100 * eta(v.L))}%`],
        ["Тікелей ағын", `${big(direct)} фотон/с`], ["Бір фотонды күту", wait(1 / direct)],
        [`Сегмент саны: ${seg}, әрқайсысы`, `${dec(Ls, 1)} км, өткізуі ${eta(Ls) >= 1e-4 ? dec(100 * eta(Ls), 2) : big(100 * eta(Ls))}%`],
        ["Ұштардағы жұптың адалдығы", dec(F, 4)],
        ["QBER = 2(1 − F)/3", `${dec(Qb, 1)}% ${safe ? "✓ шектен төмен" : "✗ шектен жоғары"}`]]);
      root.querySelector("[data-chart]").innerHTML = S.chart([{ d: fs.map((x, i) => [i, x]), cls: "a" }, { d: fs.map((x, i) => [i, x]), cls: "a", dots: true }], { x0: 0, x1: Math.max(1, v.lv), y0: 0.25, y1: 1, fy: (t) => dec(t, 2), xt: v.lv ? fs.map((_, i) => i) : [0, 1] },
        `Әр алмастыру деңгейінен кейінгі адалдық: ${fs.map((x) => dec(x, 2)).join("; ")}`)
        + '<p class="mk-note">График: көлденеңі - алмастыру деңгейі, тігі - адалдық.</p>';
      h.put("repeater", Object.assign(h.get("repeater", {}) || {}, { L: v.L, a: v.a, lv: v.lv, F: v.F }));
      tried({ L: v.L, lv: v.lv, F: v.F, direct, es: eta(Ls), Qb });
    };
    ins.forEach((i) => i.addEventListener("input", draw));
    draw();
    S.tasks(root.querySelector("[data-tasks]"), h, "repeater", h.DATA.tasks || [], { hint: "өткізу 10^(−αL/10), алмастыру F₁F₂ + (1 − F₁)(1 − F₂)/3", done: "Желі жобасы бағаланды" });
  };

  window.AO17SkillPack = Object.assign(window.AO17SkillPack || {}, {
    qubit: (s) => !!(s.qubit && s.qubit.ok),
    circuit: (s) => !!(s.circuit && s.circuit.ok),
    grover: (s) => !!(s.grover && s.grover.ok),
    bb84: (s) => !!(s.bb84 && s.bb84.ok),
    teleport: (s) => !!(s.teleport && s.teleport.ok),
    shor: (s) => !!(s.shor && s.shor.ok),
    lwe: (s) => !!(s.lwe && s.lwe.ok),
    repeater: (s) => !!(s.repeater && s.repeater.ok),
  });
})();
