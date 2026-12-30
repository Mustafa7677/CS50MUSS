/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 Quantum Computing академиясының 8 симуляторы (tools/academy/quantum.py). Қозғалтқыш - assets/js/career.js
   (window.AO17SkillTools, window.AO17SkillPack). Күй векторы браузерде есептеледі және quantum_content.py-дағы Python есебімен
   бірдей: бір кубит, тізбек (H, X, Z, CNOT), Гровер, BB84 (mulberry32 seed). Күрделі сан - [нақты, жорамал] жұбы.
   Дерек тек осы құрылғыда (localStorage «ao17:quantum»): qubit, circuit, grover, bb84.
   2-модуль (quantum_m2.py, ортақ көмекші assets/js/fsim.js): teleport, shor. 3-модуль (quantum_m3.py): lwe, repeater. */
(function () {
  "use strict";
  const T = window.AO17SkillTools = window.AO17SkillTools || {};
  const dec = (x, d) => Number(x).toFixed(d).replace(".", ",").replace(/^-(0,0+)$/, "$1");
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
    return { g, W: +cv.dataset.w, H: +cv.dataset.h, ink: cs.color || "#222", acc: cs.getPropertyValue("--a2").trim() || "#1d4ed8", soft: cs.getPropertyValue("--a").trim() || "#93c5fd" };
  }
  const bars = (rows) => `<div class="fs-bars">${rows.map(([lab, v, txt]) => `<div class="fs-bar"><span>${lab}</span><i style="width:${Math.max(0, Math.min(1, v)) * 100}%"></i><span>${txt}</span></div>`).join("")}</div>`;

  // ================================================================ 1. Бір кубит
  T.qubit = (root, h) => {
    const D = h.DATA, TG = (D.targets || []).map((t) => Object.assign({}, t, { v: t.s })), N = D.shots || 100;
    let st = h.get("qubit", null);
    if (!st || !Array.isArray(st.seq)) st = { seq: [], got: {}, shot: 0, ok: false };
    if (typeof st.got !== "object" || !st.got) st.got = {};
    st.seq = st.seq.filter((g) => G1[g]).slice(-40);
    root.innerHTML = `<div class="fs-lab"><div><canvas class="fs-cv" width="360" height="360" aria-label="Блох сферасы: кубит күйінің нүктесі"></canvas></div>
      <div class="fs-ctl"><p class="fs-goal">Мақсат: |0⟩-ден бастап 4 мақсат күйге жет (жаһандық фазаға дейін)</p>
        <div class="fs-btns" role="group" aria-label="Гейттер">${Object.keys(G1).map((g) => `<button type="button" data-g="${g}">${g}</button>`).join("")}
          <button type="button" data-reset>|0⟩</button></div>
        <p class="mk-note" data-seq aria-live="polite"></p><div data-amp></div>
        <p class="mk-cta"><button type="button" class="btn" data-shots>${N} рет өлшеу</button></p><div data-hist aria-live="polite"></div>
        <ul class="fs-circ" data-tg></ul></div></div>`;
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
      [["|0⟩", [0, 0, 1.12]], ["|1⟩", [0, 0, -1.18]], ["|+⟩", [1.25, 0, 0]], ["|+i⟩", [0, 1.12, 0]]].forEach(([t, v]) => { const p = pr(v); g.fillText(t, p[0] - 10, p[1] + 4); });
      const v = bloch(s), p = pr(v);
      g.strokeStyle = acc; g.lineWidth = 4; g.beginPath(); g.moveTo(cx, cy); g.lineTo(p[0], p[1]); g.stroke();
      g.fillStyle = acc; g.beginPath(); g.arc(p[0], p[1], 7, 0, 7); g.fill();
    };
    const render = (save, hist) => {
      const s = state(), p1 = ab2(s[1]);
      TG.forEach((t) => { if (samePhase(s, t.v)) st.got[t.k] = true; });
      const ok = TG.every((t) => st.got[t.k]);
      st.ok = !!st.ok || ok;
      root.querySelector("[data-seq]").textContent = "Тізбек: |0⟩" + (st.seq.length ? " → " + st.seq.join(" → ") : "");
      root.querySelector("[data-amp]").innerHTML = `<p class="mk-big">α = ${cstr(s[0])}, β = ${cstr(s[1])}</p>` +
        bars([["P(0)", 1 - p1, dec((1 - p1) * 100, 1) + "%"], ["P(1)", p1, dec(p1 * 100, 1) + "%"]]);
      root.querySelector("[data-tg]").innerHTML = TG.map((t) => `<li class="${st.got[t.k] ? "is-ok" : ""}">${st.got[t.k] ? "✓" : "○"} ${h.esc(t.t)}</li>`).join("");
      if (hist !== undefined) root.querySelector("[data-hist]").innerHTML = hist;
      draw(s);
      if (save) h.put("qubit", st);
    };
    root.querySelectorAll("[data-g]").forEach((b) => b.addEventListener("click", () => { st.seq.push(b.dataset.g); st.seq = st.seq.slice(-40); render(true, ""); }));
    root.querySelector("[data-reset]").addEventListener("click", () => { st.seq = []; render(true, ""); });
    root.querySelector("[data-shots]").addEventListener("click", () => {
      const p1 = ab2(state()[1]), r = mulberry32(77 + (st.shot = (st.shot || 0) + 1));
      let ones = 0; for (let i = 0; i < N; i++) if (r() < p1) ones++;
      render(true, `<p class="mk-note">${N} өлшем: 0 - ${N - ones} рет, 1 - ${ones} рет (күтілгені: 1 - ${dec(p1 * N, 1)} рет)</p>`);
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
    root.innerHTML = `<div class="fs-ctl"><p class="fs-goal">Мақсат: ${TG.map((t) => h.esc(t.t)).join("; ")}</p>
      <div class="fs-btns" role="group" aria-label="Кубит саны"><button type="button" data-n="2">2 кубит</button><button type="button" data-n="3">3 кубит</button>
        <button type="button" data-clear>Тазалау</button></div>
      <div class="fs-circ" data-wires role="group" aria-label="Тізбек: ұяшықты басқан сайын гейт ауысады"></div>
      <p class="mk-note" data-msg aria-live="polite"></p><div class="fs-lab"><div data-state></div><ul class="fs-circ" data-tg></ul></div></div>`;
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
        `<button type="button" class="${col[q] ? "on" : ""}" data-q="${q}" data-k="${k}" aria-label="q${q}, ${k + 1}-баған: ${col[q] || "бос"}">${col[q] || "·"}</button>`).join("")}</div>`).join("");
      const r = run(g, n), msg = root.querySelector("[data-msg]");
      if (r.err) { msg.textContent = `${r.err}-бағанда CNOT толық емес: бір ● және бір ⊕ керек.`; root.querySelector("[data-state]").innerHTML = ""; }
      else {
        msg.textContent = "";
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
    const best = (n) => Math.round(Math.PI / (4 * Math.asin(1 / Math.sqrt(1 << n))) - 0.5);
    root.innerHTML = `<div class="fs-lab"><div data-amp></div>
      <div class="fs-ctl"><p class="fs-goal">Мақсат: N = ${ASK.map((n) => 1 << n).join(" және N = ")} үшін ең аз итерациямен ең жоғары табу ықтималдығын беретін итерация санын тап</p>
        <label><span>Кубит саны</span><select name="n">${NS.map((n) => `<option value="${n}">${n} кубит, N = ${1 << n}</option>`).join("")}</select></label>
        <label><span>Белгіленген элемент</span><select name="m"></select></label>
        <p class="mk-cta"><button type="button" class="btn gold" data-it>Бір итерация</button> <button type="button" class="btn" data-zero>Басынан</button></p>
        <p class="mk-big" data-st aria-live="polite"></p>
        ${ASK.map((n) => `<label class="mk-f"><span>N = ${1 << n}: оптимал итерация саны</span><input name="a${n}" inputmode="numeric" autocomplete="off"></label>`).join("")}
        <p class="mk-cta"><button type="button" class="btn" data-check>Тексеру</button></p><p class="mk-note" data-msg aria-live="polite"></p></div></div>`;
    const sn = root.querySelector("[name=n]"), sm = root.querySelector("[name=m]");
    const fillM = () => { const N = 1 << st.n; sm.innerHTML = Array.from({ length: N }, (_, i) => `<option value="${i}">${ket(i, st.n)}</option>`).join(""); if (st.m >= N) st.m = 0; sm.value = String(st.m); };
    const amps = () => {
      const N = 1 << st.n; let a = Array(N).fill(1 / Math.sqrt(N));
      for (let k = 0; k < st.k; k++) { a[st.m] = -a[st.m]; const mean = a.reduce((x, y) => x + y, 0) / N; a = a.map((v) => 2 * mean - v); }
      return a;
    };
    const render = (save) => {
      const a = amps(), p = a[st.m] * a[st.m];
      root.querySelector("[data-amp]").innerHTML = `<p class="mk-note">Амплитудалар (бағанның ұзындығы - модулі, сан - таңбасымен)</p>` +
        bars(a.map((v, i) => [ket(i, st.n) + (i === st.m ? " ★" : ""), Math.abs(v), dec(v, 3)]));
      root.querySelector("[data-st]").textContent = `${st.k} итерация: белгіленгенді табу ықтималдығы ${dec(p * 100, 1)}%`;
      root.querySelector("[data-it]").disabled = st.k >= MAX;
      if (save) h.put("grover", st);
    };
    sn.value = String(st.n); fillM();
    sn.addEventListener("change", () => { st.n = +sn.value; st.k = 0; fillM(); render(true); });
    sm.addEventListener("change", () => { st.m = +sm.value; st.k = 0; render(true); });
    root.querySelector("[data-it]").addEventListener("click", () => { if (st.k < MAX) st.k++; render(true); });
    root.querySelector("[data-zero]").addEventListener("click", () => { st.k = 0; render(true); });
    ASK.forEach((n) => { root.querySelector(`[name=a${n}]`).value = st.ans[n] || ""; });
    root.querySelector("[data-check]").addEventListener("click", () => {
      let all = true;
      ASK.forEach((n) => {
        const inp = root.querySelector(`[name=a${n}]`), v = String(inp.value).trim(), good = v !== "" && Number(v) === best(n);
        st.ans[n] = v.slice(0, 4); all = all && good;
        inp.closest(".mk-f").classList.remove("is-ok", "is-no"); inp.closest(".mk-f").classList.add(good ? "is-ok" : "is-no");
      });
      st.ok = !!st.ok || all;
      root.querySelector("[data-msg]").textContent = all ? "Дұрыс. Миссия орындалды." : "Әлі емес: итерацияны бір-бірлеп жасап, ықтималдықтың бірінші шыңын тап.";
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
      <label><input type="checkbox" name="eve"> Ева арнада (тыңдаушы)</label>
      <p class="mk-cta"><button type="button" class="btn gold" data-run>Сеансты іске қосу</button> <button type="button" class="btn" data-new>Жаңа сеанс</button></p>
      <p class="mk-big" data-st aria-live="polite"></p><div data-tab></div>
      <p class="mk-cta"><button type="button" class="btn" data-dec="keep">Кілтті қолдану</button> <button type="button" class="btn" data-dec="drop">Кілтті тастау</button></p>
      <p class="mk-note" data-msg aria-live="polite"></p><ul class="fs-circ" data-tg></ul></div>`;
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
    const run = () => {
      st.eve = eveEl.checked; cur = session(st.seed, st.eve);
      root.querySelector("[data-st]").textContent = `${st.seed}-сеанс: електен ${cur.sifted} бит өтті, ${cur.tested} бит тексерілді, қате ${cur.err}, QBER ${dec(cur.qber * 100, 1)}%, кілт ${cur.key} бит`;
      root.querySelector("[data-tab]").innerHTML = `<div class="mk-tw fs-scroll" tabindex="0" role="region" aria-label="Кесте: Алғашқы 16 фотон"><table class="mk-tab fs-tab"><caption>Алғашқы 16 фотон</caption><thead><tr><th scope="col">№</th><th scope="col">Алиса: бит, базис</th>${st.eve ? '<th scope="col">Ева: базис</th>' : ""}<th scope="col">Боб: базис, бит</th><th scope="col">Тағдыры</th></tr></thead><tbody>${
        cur.rows.slice(0, 16).map((x, i) => `<tr class="${x.kept && x.test && x.ab !== x.bb ? "is-no" : x.kept ? "is-ok" : ""}"><td>${i + 1}</td><td>${bit(x.ab)}, ${B(x.aB)}</td>${st.eve ? `<td>${B(x.eB)}</td>` : ""}<td>${B(x.bB)}, ${bit(x.bb)}</td><td>${
          !x.kept ? "базис басқа: тасталды" : x.test ? (x.ab === x.bb ? "тексерілді: сәйкес" : "тексерілді: қате") : "кілтке"}</td></tr>`).join("")}</tbody></table></div>`;
      root.querySelector("[data-msg]").textContent = "Енді шешім таңда: кілтті қолдану не тастау.";
      h.put("bb84", st);
    };
    root.querySelector("[data-run]").addEventListener("click", run);
    root.querySelector("[data-new]").addEventListener("click", () => { st.seed = st.seed % 9999 + 1; run(); });
    eveEl.addEventListener("change", run);
    root.querySelectorAll("[data-dec]").forEach((b) => b.addEventListener("click", () => {
      const msg = root.querySelector("[data-msg]");
      if (!cur) { msg.textContent = "Алдымен сеансты іске қос."; return; }
      const drop = b.dataset.dec === "drop", high = cur.qber > LIM, right = drop === high;
      let t = right ? `Ереже бойынша дұрыс: QBER ${dec(cur.qber * 100, 1)}% ${high ? "шектен жоғары" : "шектен төмен"}.` : `Ереже бойынша қате: QBER ${dec(cur.qber * 100, 1)}%, шек ${dec(LIM * 100, 0)}%.`;
      if (right && !high && cur.eve) t += " Бірақ бұл сеанста Ева болды: тексерілген бит аз болғандықтан ол байқалмады. Ұзынырақ сеанс керек.";
      if (right && !high && !cur.eve) st.clean = true;
      if (right && high && cur.eve) st.caught = true;
      st.ok = !!st.ok || (st.clean && st.caught);
      msg.textContent = t; goals(); h.put("bb84", st);
    }));
    goals();
  };

  // ================================================================ 2-модуль (quantum_m2.py): телепортация және Шор алгоритмі
  const S = window.AO17Sim;
  T.teleport = (root, h) => {
    const FN = { I: "I", X: "X", Z: "Z", XZ: "X, сосын Z" };
    const st0 = h.get("teleport", null), st = st0 && typeof st0 === "object" ? st0 : {};
    const v = { th: 60, ph: 90 };
    ["th", "ph"].forEach((k) => { const x = Number(st[k]); if (isFinite(x) && x >= 0 && x <= (k === "th" ? 180 : 360)) v[k] = x; });
    let m = Number.isInteger(st.m) && st.m >= 0 && st.m < 4 ? st.m : 2, fx = typeof st.fx === "string" && FN[st.fx] ? st.fx : "I";
    const kv = (rows) => rows.map(([a, b]) => `<li><small>${a}</small><b>${b}</b></li>`).join("");
    root.innerHTML = `<div class="fs-lab"><div class="fs-ctl">${S.range("th", "θ", 0, 180, 5, v.th, "°")}${S.range("ph", "φ", 0, 360, 15, v.ph, "°")}
        <ul class="fs-kv" data-psi></ul>
        <p><b>Алисаның өлшемі m₁m₂</b></p><div class="fs-btns" role="group" aria-label="Өлшем">${[0, 1, 2, 3].map((i) => `<button type="button" data-m="${i}">${i.toString(2).padStart(2, "0")}</button>`).join("")}</div>
        <p><b>Бобтың түзетуі</b></p><div class="fs-btns" role="group" aria-label="Түзету">${Object.keys(FN).map((k) => `<button type="button" data-f="${k}">${FN[k]}</button>`).join("")}</div></div>
      <div><ul class="fs-kv" data-kv aria-live="polite"></ul><div class="mk-tw fs-scroll" tabindex="0" role="region" aria-label="Кесте: Төрт нәтиже: Бобтың кубиті түзетуге дейін"><table class="fs-tab"><caption>Төрт нәтиже: Бобтың кубиті түзетуге дейін</caption>
        <thead><tr><th scope="col">m₁m₂</th><th scope="col">Ықтималдық</th><th scope="col">Бобтың кубиті</th></tr></thead><tbody data-tb></tbody></table></div></div></div>
      <h3>Миссия: алты тапсырма</h3><div data-tasks></div>`;
    const ins = [...root.querySelectorAll("input[type=range]")];
    const q2 = (a, b) => `${cstr(a)} |0⟩ + (${cstr(b)}) |1⟩`;
    const draw = () => {
      ins.forEach((i) => { v[i.name] = Number(i.value); root.querySelector(`[data-o="${i.name}"]`).textContent = v[i.name]; });
      const th = v.th * Math.PI / 180, ph = v.ph * Math.PI / 180, a = [Math.cos(th / 2), 0], b = [Math.cos(ph) * Math.sin(th / 2), Math.sin(ph) * Math.sin(th / 2)];
      let s = zero(3);
      s[0] = a; s[4] = b;
      s = apply1(s, "H", 1, 3); s = cnot(s, 1, 2, 3); s = cnot(s, 0, 1, 3); s = apply1(s, "H", 0, 3);
      const res = [0, 1, 2, 3].map((k) => { const amp = [s[k << 1], s[(k << 1) | 1]], p = ab2(amp[0]) + ab2(amp[1]), n = Math.sqrt(p); return [p, amp.map((z) => [z[0] / n, z[1] / n])]; });
      root.querySelector("[data-psi]").innerHTML = kv([["Алисаның ψ күйі", q2(a, b)]]);
      root.querySelector("[data-tb]").innerHTML = res.map(([p, bo], k) => `<tr${k === m ? ' class="on"' : ""}><td>${k.toString(2).padStart(2, "0")}</td><td>${S.dec(p * 100, 1)}%</td><td>${q2(bo[0], bo[1])}</td></tr>`).join("");
      let bob = res[m][1];
      if (fx === "X" || fx === "XZ") bob = [bob[1], bob[0]];
      if (fx === "Z" || fx === "XZ") bob = [bob[0], [-bob[1][0], -bob[1][1]]];
      // сәйкестік |⟨ψ|bob⟩|²
      const ip = [a[0] * bob[0][0] + a[1] * bob[0][1] + b[0] * bob[1][0] + b[1] * bob[1][1], a[0] * bob[0][1] - a[1] * bob[0][0] + b[0] * bob[1][1] - b[1] * bob[1][0]], fid = ab2(ip);
      root.querySelectorAll("[data-m]").forEach((x) => x.setAttribute("aria-pressed", String(+x.dataset.m === m)));
      root.querySelectorAll("[data-f]").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.f === fx)));
      root.querySelector("[data-kv]").innerHTML = kv([["Бобтың кубиті түзетуден кейін", q2(bob[0], bob[1])], ["ψ-мен сәйкестік", S.dec(fid, 3) + (fid > 0.9999 ? " ✓ күй жетті" : "")]]);
      const s0 = h.get("teleport", {}) || {};
      h.put("teleport", Object.assign(s0, { th: v.th, ph: v.ph, m, fx }));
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
        <div class="fs-kv"><label class="mk-f"><span>N (3-${MX})</span><input name="N" inputmode="numeric"></label><label class="mk-f"><span>a</span><input name="a" inputmode="numeric"></label>
          <label class="mk-f"><span>Өлшенген y</span><input name="y" inputmode="numeric"></label></div></div>
      <ul class="fs-kv" data-kv aria-live="polite"></ul><p class="mk-note" data-seq></p><div data-chart></div><p class="mk-note" data-cf aria-live="polite"></p>
      <h3>Миссия: алты тапсырма</h3><div data-tasks></div>`;
    const f = (n) => root.querySelector(`[name="${n}"]`);
    const kv = (rows) => rows.map(([a, b]) => `<li><small>${a}</small><b>${b}</b></li>`).join("");
    const draw = (redraw) => {
      root.querySelectorAll("[data-p]").forEach((b) => { const p = PR[+b.dataset.p]; b.setAttribute("aria-pressed", String(p[0] === N && p[1] === A)); });
      const out = root.querySelector("[data-kv]"), seq = root.querySelector("[data-seq]"), ch = root.querySelector("[data-chart]"), cf = root.querySelector("[data-cf]");
      seq.textContent = ""; ch.innerHTML = ""; cf.textContent = "";
      if (!(N >= 3 && N <= MX) || !(A >= 2 && A < N)) { out.innerHTML = kv([["Дерек", `3 ≤ N ≤ ${MX}, 2 ≤ a < N бүтін сандар`]]); return; }
      let prime = N > 1;
      for (let k = 2; k * k <= N; k++) if (N % k === 0) prime = false;
      if (prime) { out.innerHTML = kv([["N", `${N} - жай сан: оны көбейткішке жіктеуге болмайды`]]); return; }
      const g = gcd(A, N);
      if (g > 1) { out.innerHTML = kv([["ЕҮОБ(a, N)", `${g}: кездейсоқ сәттілік, ${N} = ${g} · ${N / g}. Кванттық бөлік керек емес`]]); return; }
      const xs = [];
      let x = A % N, r = 1;
      while (x !== 1) { xs.push(x); x = x * A % N; r++; }
      xs.push(1);
      let Q = 1;
      while (Q < N * N) Q *= 2;
      seq.textContent = `aˣ mod N, x = 1, 2, …: ${xs.slice(0, 24).join(", ")}${xs.length > 24 ? ", …" : ""}  (кванттық компьютер бұл тізбекті жазбайды: ол тек r-ды QFT шыңдары арқылы береді)`;
      const half = r % 2 ? null : pw(A, r / 2, N);
      const res = r % 2 ? "r тақ: басқа a таңда" : half === N - 1 ? `a^(r/2) = ${half} ≡ −1 (mod ${N}): басқа a таңда` :
        `ЕҮОБ(${half} − 1, ${N}) = ${gcd(half - 1, N)}, ЕҮОБ(${half} + 1, ${N}) = ${gcd(half + 1, N)}`;
      out.innerHTML = kv([["Рет r", String(r)], ["Регистр Q = 2ᵗ ≥ N²", `${Q} (t = ${Math.log2(Q)})`], ["Классикалық соңы", res]]);
      // QFT-дан кейінгі регистрдің үлестірімі (x₀ = 0): P(y) = |Σⱼ e^{2πi·y·j·r/Q}|² / (Q·m)
      const m = Math.ceil(Q / r), P = new Array(Q);
      for (let y = 0; y < Q; y++) { let re = 0, im = 0; for (let j = 0; j < m; j++) { const t = 2 * Math.PI * y * j * r / Q; re += Math.cos(t); im += Math.sin(t); } P[y] = (re * re + im * im) / (Q * m); }
      const top = Math.max(...P);
      ch.innerHTML = S.chart([{ d: P.map((p, y) => [y, p]), cls: "a" }], { x0: 0, x1: Q, y0: 0, y1: Math.ceil(top * 20) / 20, fy: (t) => S.dec(t, 2) }, `QFT-дан кейінгі есептеу регистрінің ықтималдығы, Q = ${Q}`);
      if (Y !== null && Y >= 0 && Y < Q) {
        const [s, d] = limden(Y, Q, N - 1), okr = pw(A, d, N) === 1;
        cf.textContent = `y = ${Y}: P(y) = ${S.dec(P[Y], 4)}. ${Y}/${Q} ≈ ${s}/${d}, демек r-дың үміткері ${d}. Тексеру: ${A}^${d} mod ${N} = ${pw(A, d, N)}${okr ? " - рет табылды ✓" : " - бұл рет емес: еселігін байқа не қайта өлше"}.`;
      } else if (Y !== null) cf.textContent = `y 0 мен ${Q - 1} аралығында болуы керек.`;
      if (redraw !== false) h.put("shor", Object.assign(h.get("shor", {}) || {}, { N, a: A, y: Y }));
    };
    const sync = () => { f("N").value = N; f("a").value = A; f("y").value = Y === null ? "" : Y; };
    root.querySelectorAll("[data-p]").forEach((b) => b.addEventListener("click", () => { [N, A] = PR[+b.dataset.p]; Y = null; sync(); draw(); }));
    ["N", "a", "y"].forEach((k) => f(k).addEventListener("change", () => {
      const n = S.num(f("N").value), a = S.num(f("a").value), y = S.num(f("y").value);
      N = Number.isInteger(n) ? n : 0; A = Number.isInteger(a) ? a : 0; Y = Number.isInteger(y) ? y : null; draw();
    }));
    sync(); draw(false);
    S.tasks(root.querySelector("[data-tasks]"), h, "shor", h.DATA.tasks || [], { hint: "рет пен тізбекті бөлшекті симулятормен тексер", done: "Банкке жауап дайын" });
  };

  // ================================================================ 3-модуль (quantum_m3.py): LWE торлы шифрлау және кванттық қайталағыш
  const kvl = (rows) => rows.map(([a, b]) => `<li><small>${a}</small><b>${b}</b></li>`).join("");
  T.lwe = (root, h) => {
    const D = h.DATA, Q = D.q || 97, A = D.A || [], SK = D.s || [], E = D.e0 || [], B0 = D.base || {};
    const st0 = h.get("lwe", null), st = st0 && typeof st0 === "object" ? st0 : {};
    const okRows = (r) => Array.isArray(r) && r.length > 0 && r.every((i) => Number.isInteger(i) && i >= 0 && i < A.length);
    let rows = okRows(st.rows) ? [...new Set(st.rows)] : (B0.rows || [0]).slice(), bit = st.bit === 0 || st.bit === 1 ? st.bit : (B0.bit === 0 ? 0 : 1);
    const v = { k: Number.isInteger(st.k) && st.k >= 0 && st.k <= 12 ? st.k : (B0.k || 1) };
    const md = (x) => ((x % Q) + Q) % Q, dot = (u, w) => u.reduce((t, x, i) => t + x * w[i], 0);
    root.innerHTML = `<div class="fs-lab"><div class="fs-ctl">${S.range("k", "Шу көбейткіші k", 0, 12, 1, v.k, "")}
        <p><b>Шифрланатын бит</b></p><div class="fs-btns" role="group" aria-label="Бит"><button type="button" data-b="0">0</button><button type="button" data-b="1">1</button></div>
        <p><b>Ашық кілттің жолдары</b> (кемінде біреуін таңда)</p><div class="fs-btns" role="group" aria-label="Жолдар">${A.map((_, i) => `<button type="button" data-r="${i}">${i + 1}</button>`).join("")}</div>
        <p class="mk-note">Құпия кілт s = (${SK.join(", ")}), q = ${Q}. Шынайы жүйеде s жасырын, ал ашық кілт тек (A, b).</p></div>
      <div><div class="mk-tw fs-scroll" tabindex="0" role="region" aria-label="Кесте: Ашық кілт: A жолдары және b = ⟨A, s⟩ + k·e mod ${Q}"><table class="fs-tab"><caption>Ашық кілт: A жолдары және b = ⟨A, s⟩ + k·e mod ${Q}</caption>
        <thead><tr><th scope="col">Жол</th><th scope="col">A</th><th scope="col">e</th><th scope="col">b</th></tr></thead><tbody data-tb></tbody></table></div>
        <ul class="fs-kv" data-kv aria-live="polite"></ul></div></div>
      <h3>Миссия: алты тапсырма</h3><div data-tasks></div>`;
    const ins = [...root.querySelectorAll("input[type=range]")];
    const draw = () => {
      ins.forEach((i) => { v[i.name] = Number(i.value); root.querySelector(`[data-o="${i.name}"]`).textContent = v[i.name]; });
      const b = A.map((r, i) => md(dot(r, SK) + v.k * (E[i] || 0)));
      root.querySelector("[data-tb]").innerHTML = A.map((r, i) => `<tr${rows.includes(i) ? ' class="on"' : ""}><td>${i + 1}</td><td>(${r.join(", ")})</td><td>${v.k * (E[i] || 0)}</td><td>${b[i]}</td></tr>`).join("");
      root.querySelectorAll("button[data-r]").forEach((x) => x.setAttribute("aria-pressed", String(rows.includes(+x.dataset.r))));
      root.querySelectorAll("[data-b]").forEach((x) => x.setAttribute("aria-pressed", String(+x.dataset.b === bit)));
      const u = SK.map((_, j) => md(rows.reduce((t, i) => t + A[i][j], 0))), vv = md(rows.reduce((t, i) => t + b[i], 0) + bit * Math.floor(Q / 2));
      const d = md(vv - dot(u, SK)), got = d > Q / 4 && d < 3 * Q / 4 ? 1 : 0, noise = v.k * rows.reduce((t, i) => t + (E[i] || 0), 0);
      root.querySelector("[data-kv]").innerHTML = kvl([["Шифрмәтін u", `(${u.join(", ")})`], ["Шифрмәтін v", String(vv)],
        ["Ашу: d = v − ⟨u, s⟩ mod " + Q, `${d} (жиналған шу ${noise})`],
        ["Шешім", `${S.dec(Q / 4, 2)} &lt; d &lt; ${S.dec(3 * Q / 4, 2)} болса 1, әйтпесе 0: алынған бит ${got}${got === bit ? " ✓ дұрыс ашылды" : " ✗ шу тым үлкен, бит бұзылды"}`]]);
      h.put("lwe", Object.assign(h.get("lwe", {}) || {}, { rows: rows.slice(), bit, k: v.k }));
    };
    ins.forEach((i) => i.addEventListener("input", draw));
    root.querySelectorAll("button[data-r]").forEach((x) => x.addEventListener("click", () => {
      const i = +x.dataset.r;
      if (rows.includes(i)) { if (rows.length > 1) rows = rows.filter((j) => j !== i); } else rows = [...rows, i].sort((a, c) => a - c);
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
    const big = (x) => x >= 1e4 ? x.toExponential(2).replace(".", ",").replace("e+", " · 10^") : x >= 1 ? S.dec(x, 1) : x.toExponential(2).replace(".", ",").replace("e-", " · 10^-");
    root.innerHTML = `<div class="fs-lab"><div class="fs-ctl">${S.range("L", "Қашықтық L", 50, 2000, 50, v.L, "км")}${S.range("a", "Талшықтың шығыны α, ×0,01", 15, 30, 1, v.a, "дБ/км")}${S.range("lv", "Алмастыру деңгейі", 0, 5, 1, v.lv, "")}
        ${S.range("F", "Сегмент жұбының адалдығы F", 80, 100, 1, v.F, "%")}
        <p class="mk-note">Көз секундына ${big(SRC)} фотон шығарады. Желі 2^деңгей сегментке бөлінеді.</p></div>
      <div><ul class="fs-kv" data-kv aria-live="polite"></ul><div data-chart></div></div></div>
      <h3>Миссия: алты тапсырма</h3><div data-tasks></div>`;
    const ins = [...root.querySelectorAll("input[type=range]")];
    const draw = () => {
      ins.forEach((i) => { v[i.name] = Number(i.value); root.querySelector(`[data-o="${i.name}"]`).textContent = v[i.name]; });
      const seg = 2 ** v.lv, Ls = v.L / seg, direct = SRC * eta(v.L), f0 = v.F / 100, fs = [f0];
      for (let i = 0; i < v.lv; i++) fs.push(swap(fs[i], fs[i]));
      const F = fs[fs.length - 1], Qb = qb(F), yr = 1 / direct / (365.25 * 86400);
      root.querySelector("[data-kv]").innerHTML = kvl([
        ["Шығын", `${S.dec(v.a / 100, 2)} дБ/км, тікелей арна ${S.dec(v.a / 100 * v.L, 0)} дБ`],
        ["Тікелей талшық: өткізу", `${big(100 * eta(v.L))}%`],
        ["Тікелей: фотон/с", direct >= 1 ? big(direct) : `${big(direct)} (бір фотонды ${yr >= 1 ? (yr < 1e4 ? S.dec(yr, 0) : big(yr)) + " жыл" : 1 / direct >= 86400 ? S.dec(1 / direct / 86400, 0) + " тәулік" : S.dec(1 / direct, 1) + " с"} күту)`],
        [`${seg} сегмент, әрқайсысы`, `${S.dec(Ls, 1)} км, өткізу ${S.dec(100 * eta(Ls), 2)}%`],
        ["Ұштардағы жұптың адалдығы", S.dec(F, 4)],
        ["QBER = 2(1 − F)/3", `${S.dec(Qb, 1)}% ${Qb <= TH ? "✓ шектен (" + TH + "%) төмен: кілт таратуға болады" : "✗ шектен (" + TH + "%) жоғары: тазарту (purification) керек"}`]]);
      root.querySelector("[data-chart]").innerHTML = S.chart([{ d: fs.map((x, i) => [i, x]), cls: "a" }], { x0: 0, x1: Math.max(1, v.lv), y0: 0.25, y1: 1, fy: (t) => S.dec(t, 2) },
        "Әр алмастыру деңгейінен кейінгі адалдық");
      h.put("repeater", Object.assign(h.get("repeater", {}) || {}, { L: v.L, a: v.a, lv: v.lv, F: v.F }));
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
