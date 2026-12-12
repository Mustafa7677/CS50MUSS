/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 Quantum Computing академиясының 4 симуляторы (tools/academy/quantum.py). Қозғалтқыш - assets/js/career.js
   (window.AO17SkillTools, window.AO17SkillPack). Күй векторы браузерде есептеледі және quantum_content.py-дағы Python есебімен
   бірдей: бір кубит, тізбек (H, X, Z, CNOT), Гровер, BB84 (mulberry32 seed). Күрделі сан - [нақты, жорамал] жұбы.
   Дерек тек осы құрылғыда (localStorage «ao17:quantum»): qubit, circuit, grover, bb84. */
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
        root.querySelector("[data-state]").innerHTML = `<table class="mk-tab fs-tab"><caption>Күй векторы</caption><thead><tr><th scope="col">Базис</th><th scope="col">Амплитуда</th><th scope="col">Ықтималдық</th></tr></thead><tbody>${
          r.s.map((z, i) => `<tr${ab2(z) > 1e-9 ? ' class="is-ok"' : ""}><td>${ket(i, n)}</td><td>${cstr(z)}</td><td>${dec(ab2(z) * 100, 1)}%</td></tr>`).join("")}</tbody></table>`;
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
      root.querySelector("[data-tab]").innerHTML = `<table class="mk-tab fs-tab"><caption>Алғашқы 16 фотон</caption><thead><tr><th scope="col">№</th><th scope="col">Алиса: бит, базис</th>${st.eve ? '<th scope="col">Ева: базис</th>' : ""}<th scope="col">Боб: базис, бит</th><th scope="col">Тағдыры</th></tr></thead><tbody>${
        cur.rows.slice(0, 16).map((x, i) => `<tr class="${x.kept && x.test && x.ab !== x.bb ? "is-no" : x.kept ? "is-ok" : ""}"><td>${i + 1}</td><td>${bit(x.ab)}, ${B(x.aB)}</td>${st.eve ? `<td>${B(x.eB)}</td>` : ""}<td>${B(x.bB)}, ${bit(x.bb)}</td><td>${
          !x.kept ? "базис басқа: тасталды" : x.test ? (x.ab === x.bb ? "тексерілді: сәйкес" : "тексерілді: қате") : "кілтке"}</td></tr>`).join("")}</tbody></table>`;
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

  window.AO17SkillPack = Object.assign(window.AO17SkillPack || {}, {
    qubit: (s) => !!(s.qubit && s.qubit.ok),
    circuit: (s) => !!(s.circuit && s.circuit.ok),
    grover: (s) => !!(s.grover && s.grover.ok),
    bb84: (s) => !!(s.bb84 && s.bb84.ok),
  });
})();
