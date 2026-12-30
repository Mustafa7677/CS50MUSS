/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 AI Research & AGI академиясының 6 зертханасы (tools/academy/agi.py). Қозғалтқыш - assets/js/career.js (window.AO17SkillTools,
   window.AO17SkillPack). Барлық есеп браузерде: градиенттік түсу, нейрон желісін үйрету (mulberry32 seed - agi_content.py-мен бірдей),
   attention, талап тексерушісі. Деректер ойдан алынған және бетке #mk-data ішінде келеді. Пайдаланушы мәтіні тек h.esc арқылы шығады.
   Дерек тек осы құрылғыда (localStorage «ao17:agi»): gd, mlp, attn, claims.
   2-модуль (agi_m2.py, ортақ көмекші assets/js/fsim.js): bigram, fit; 3-модуль (agi_m3.py): value, bandit. */
(function () {
  "use strict";
  const T = window.AO17SkillTools = window.AO17SkillTools || {};
  const dec = (x, d) => Number(x).toFixed(d).replace(".", ",");
  const pct = (p) => dec(p * 100, 1) + "%";
  const num = (s) => { const t = String(s || "").trim().replace(",", "."); return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : null; };
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  const still = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;   // қозғалыс азайтылса, «Үйрету» аралық кадрсыз бірден есептейді
  // Канвас: CSS өлшемі бойынша, айқын пиксельмен; түстер беттің тақырыбынан
  function canvas(cv) {
    const r = window.devicePixelRatio || 1, W = cv.width, H = cv.height;
    if (!cv.dataset.dpr) { cv.width = W * r; cv.height = H * r; cv.dataset.dpr = r; cv.dataset.w = W; cv.dataset.h = H; }
    const g = cv.getContext("2d");
    g.setTransform(+cv.dataset.dpr, 0, 0, +cv.dataset.dpr, 0, 0);
    const cs = getComputedStyle(cv);
    return { g, W: +cv.dataset.w, H: +cv.dataset.h, ink: cs.color || "#222", acc: cs.getPropertyValue("--a2").trim() || "#5b21b6", soft: cs.getPropertyValue("--a").trim() || "#c4b5fd" };
  }

  // ================================================================ 1. Градиенттік түсу
  T.gd = (root, h) => {
    const D = h.DATA, X = D.x || [], Y = D.y || [], n = X.length;
    let st = h.get("gd", null);
    if (!st || typeof st.runs !== "object" || !st.runs) st = { runs: {}, ok: false };
    root.innerHTML = `<div class="fs-lab"><div><canvas class="fs-cv" width="480" height="300" data-fit aria-label="Нүктелер және модельдің түзуі"></canvas>
        <canvas class="fs-cv" width="480" height="220" data-loss aria-label="Әр қадамдағы қате (логарифмдік шкала)"></canvas></div>
      <div class="fs-ctl"><p class="fs-goal">Мақсат: ${D.steps} қадамда MSE ≤ ${dec(D.target, 4)}</p>
        <label><span>Оқу жылдамдығы η</span><select name="lr">${(D.lrs || []).map((x) => `<option value="${x}">${dec(x, 2)}</option>`).join("")}</select></label>
        <p class="mk-cta"><button type="button" class="btn gold" data-run>Үйрету</button></p>
        <p class="mk-big" data-st aria-live="polite"></p><p class="mk-note" data-msg aria-live="polite"></p>
        <div class="mk-tw fs-scroll" tabindex="0" role="region" aria-label="Кесте: Сенің тәжірибелерің"><table class="mk-tab fs-tab"><caption>Сенің тәжірибелерің</caption><thead><tr><th scope="col">η</th><th scope="col">Мақсатқа жетті</th><th scope="col">Соңғы MSE</th></tr></thead><tbody data-runs></tbody></table></div></div></div>`;
    const cvF = root.querySelector("[data-fit]"), cvL = root.querySelector("[data-loss]");
    const mse = (w, b) => X.reduce((a, x, i) => a + (w * x + b - Y[i]) ** 2, 0) / n;
    const drawFit = (w, b) => {
      const { g, W, H, ink, acc } = canvas(cvF), P = 34;
      const sx = (x) => P + x * (W - 2 * P), sy = (y) => H - P - (y - 0.4) / 0.6 * (H - 2 * P);
      g.clearRect(0, 0, W, H); g.strokeStyle = ink; g.globalAlpha = 0.35; g.strokeRect(P, P, W - 2 * P, H - 2 * P); g.globalAlpha = 1;
      g.fillStyle = ink; g.font = "12px Inter, sans-serif"; g.fillText("сағат", W - P - 30, H - 10); g.fillText("балл", 4, P - 10);
      X.forEach((x, i) => { g.beginPath(); g.arc(sx(x), sy(Y[i]), 4, 0, 7); g.fill(); });
      g.save(); g.beginPath(); g.rect(P, P, W - 2 * P, H - 2 * P); g.clip();
      g.strokeStyle = acc; g.lineWidth = 3; g.beginPath(); g.moveTo(sx(0), sy(b)); g.lineTo(sx(1), sy(w + b)); g.stroke(); g.restore();
    };
    const drawLoss = (ls) => {
      const { g, W, H, ink, acc } = canvas(cvL), P = 30, lo = -4.5, hi = 2;
      const sy = (m) => { const v = Math.log10(Math.max(m, 1e-9)); return H - P - (Math.min(Math.max(v, lo), hi) - lo) / (hi - lo) * (H - 2 * P); };
      g.clearRect(0, 0, W, H); g.strokeStyle = ink; g.globalAlpha = 0.35; g.strokeRect(P, P, W - 2 * P, H - 2 * P);
      g.setLineDash([5, 4]); g.beginPath(); g.moveTo(P, sy(D.target)); g.lineTo(W - P, sy(D.target)); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
      g.fillStyle = ink; g.font = "12px Inter, sans-serif"; g.fillText("MSE (лог)", 4, P - 10); g.fillText("мақсат", W - P - 44, sy(D.target) - 4);
      g.strokeStyle = acc; g.lineWidth = 2; g.beginPath();
      ls.forEach((m, i) => { const x = P + (i + 1) / D.steps * (W - 2 * P); if (i) g.lineTo(x, sy(m)); else g.moveTo(x, sy(m)); }); g.stroke();
    };
    const table = () => {
      root.querySelector("[data-runs]").innerHTML = Object.keys(st.runs).sort((a, b) => a - b).map((k) => {
        const r = st.runs[k];
        return `<tr class="${r.hit ? "is-ok" : ""}"><td>${dec(+k, 2)}</td><td>${r.hit ? r.hit + "-қадамда" : "жоқ"}</td><td>${r.div ? "жарылды" : dec(r.last, 6)}</td></tr>`;
      }).join("");
    };
    let timer = null;
    root.querySelector("[data-run]").addEventListener("click", () => {
      if (timer) clearInterval(timer);
      const lr = +root.querySelector("[name=lr]").value;
      let w = 0, b = 0, step = 0, hit = 0;
      const ls = [];
      const msg = root.querySelector("[data-msg]");
      msg.textContent = "";
      const tick = () => {
        let gw = 0, gb = 0;
        X.forEach((x, i) => { const e = w * x + b - Y[i]; gw += 2 * e * x; gb += 2 * e; });
        w -= lr * gw / n; b -= lr * gb / n; step++;
        const m = mse(w, b); ls.push(m);
        if (!hit && m <= D.target) hit = step;
        drawFit(w, b); drawLoss(ls);
        root.querySelector("[data-st]").innerHTML = `${step}-қадам: MSE <b>${isFinite(m) && m < 1e6 ? dec(m, 6) : "∞"}</b><br><small>w = ${dec(w, 3)}, b = ${dec(b, 3)}</small>`;
        const div = !isFinite(m) || m > 1e3;
        if (step >= D.steps || div) {
          clearInterval(timer); timer = null;
          st.runs[lr] = { hit, last: m, div };
          if (hit) st.ok = true;
          msg.textContent = div ? "Қате өсіп кетті: оқу жылдамдығы тым үлкен, модель жарылды." : hit ? `Мақсатқа ${hit}-қадамда жеттің ✓` : "60 қадам жетпеді: модель дұрыс бағытта, бірақ баяу.";
          h.put("gd", st); table();
          return true;
        }
        return false;
      };
      if (still()) while (!tick());
      else timer = setInterval(tick, 35);
    });
    drawFit(0, 0); drawLoss([]); table();
  };

  // ================================================================ 2. Нейрон желісі
  T.mlp = (root, h) => {
    const D = h.DATA, TR = D.train || [], TE = D.test || [], [gTr, gTe] = D.goal || [0.95, 0.9];
    let st = h.get("mlp", null);
    if (!st || typeof st.runs !== "object" || !st.runs) st = { runs: {}, ok: false };
    root.innerHTML = `<div class="fs-lab"><canvas class="fs-cv" width="400" height="400" aria-label="Шешім шекарасы: толық дөңгелек - оқу нүктесі, қуыс дөңгелек - тест нүктесі"></canvas>
      <div class="fs-ctl"><p class="fs-goal">Мақсат: оқу дәлдігі ≥ ${pct(gTr)}, тест дәлдігі ≥ ${pct(gTe)}</p>
        <label><span>Жасырын нейрон саны</span><select name="h">${(D.h || []).map((x) => `<option value="${x}"${x === 2 ? " selected" : ""}>${x}</option>`).join("")}</select></label>
        <label><span>Оқу жылдамдығы</span><select name="lr">${(D.lrs || []).map((x) => `<option value="${x}"${x === 1 ? " selected" : ""}>${dec(x, 1)}</option>`).join("")}</select></label>
        <p class="mk-cta"><button type="button" class="btn gold" data-run>Үйрету</button></p>
        <p class="mk-big" data-st aria-live="polite"></p><p class="mk-note" data-msg aria-live="polite"></p>
        <div class="mk-tw fs-scroll" tabindex="0" role="region" aria-label="Кесте: Сенің тәжірибелерің"><table class="mk-tab fs-tab"><caption>Сенің тәжірибелерің</caption><thead><tr><th scope="col">Нейрон</th><th scope="col">η</th><th scope="col">Оқу</th><th scope="col">Тест</th></tr></thead><tbody data-runs></tbody></table></div></div></div>`;
    const cv = root.querySelector("canvas");
    let net = null, timer = null;
    const fwd = (x, y) => {
      const { H, W1, b1, w2 } = net;
      let z = net.b2;
      const hid = new Array(H);
      for (let j = 0; j < H; j++) { hid[j] = Math.tanh(W1[j][0] * x + W1[j][1] * y + b1[j]); z += w2[j] * hid[j]; }
      return [1 / (1 + Math.exp(-z)), hid];
    };
    const acc = (S) => S.reduce((a, [x, y, t]) => a + ((fwd(x, y)[0] >= 0.5) === (t === 1) ? 1 : 0), 0) / S.length;
    const epoch = (lr) => {
      const { H, W1, b1, w2 } = net, n = TR.length;
      const gW = Array.from({ length: H }, () => [0, 0]), gb1 = new Array(H).fill(0), gw2 = new Array(H).fill(0);
      let gb2 = 0;
      for (const [x, y, t] of TR) {
        const [o, hid] = fwd(x, y), d = o - t;
        gb2 += d;
        for (let j = 0; j < H; j++) { gw2[j] += d * hid[j]; const dh = d * w2[j] * (1 - hid[j] * hid[j]); gW[j][0] += dh * x; gW[j][1] += dh * y; gb1[j] += dh; }
      }
      for (let j = 0; j < H; j++) { w2[j] -= lr * gw2[j] / n; b1[j] -= lr * gb1[j] / n; W1[j][0] -= lr * gW[j][0] / n; W1[j][1] -= lr * gW[j][1] / n; }
      net.b2 -= lr * gb2 / n;
    };
    const draw = () => {
      const { g, W, H: Hh, ink, acc: ac } = canvas(cv), N = 50, cw = W / N, ch = Hh / N;
      const sx = (x) => (x + 1) / 2 * W, sy = (y) => (1 - (y + 1) / 2) * Hh;
      g.clearRect(0, 0, W, Hh);
      if (net) {
        for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) {
          const p = fwd(-1 + (i + 0.5) / N * 2, 1 - (k + 0.5) / N * 2)[0];
          g.fillStyle = ac; g.globalAlpha = 0.08 + 0.42 * p; g.fillRect(i * cw, k * ch, cw + 0.5, ch + 0.5);
        }
        g.globalAlpha = 1;
      }
      const dot = ([x, y, t], hollow) => {
        g.beginPath(); g.arc(sx(x), sy(y), hollow ? 5 : 4, 0, 7);
        g.strokeStyle = t ? ac : ink; g.fillStyle = t ? ac : ink; g.lineWidth = 2;
        if (hollow) g.stroke(); else { g.fill(); if (t) { g.strokeStyle = "#fff"; g.lineWidth = 1; g.stroke(); } }
      };
      TR.forEach((p) => dot(p, false)); TE.forEach((p) => dot(p, true));
    };
    const table = () => {
      root.querySelector("[data-runs]").innerHTML = Object.keys(st.runs).map((k) => { const r = st.runs[k], [Hn, lr] = k.split("|");
        return `<tr class="${r.tr >= gTr && r.te >= gTe ? "is-ok" : ""}"><td>${Hn}</td><td>${dec(+lr, 1)}</td><td>${pct(r.tr)}</td><td>${pct(r.te)}</td></tr>`; }).join("");
    };
    root.querySelector("[data-run]").addEventListener("click", () => {
      if (timer) cancelAnimationFrame(timer);
      const H = +root.querySelector("[name=h]").value, lr = +root.querySelector("[name=lr]").value, rnd = mulberry32(D.seed || 7), u = () => rnd() * 2 - 1;
      const W1 = Array.from({ length: H }, () => [u(), u()]), w2 = Array.from({ length: H }, () => u());
      net = { H, W1, b1: new Array(H).fill(0), w2, b2: 0 };
      let ep = 0;
      const msg = root.querySelector("[data-msg]");
      msg.textContent = "";
      const fast = still();
      const tick = () => {
        for (let i = 0; (fast || i < 50) && ep < D.epochs; i++, ep++) epoch(lr);
        draw();
        const a1 = acc(TR), a2 = acc(TE);
        root.querySelector("[data-st]").innerHTML = `${ep} дәуір: оқу <b>${pct(a1)}</b> · тест <b>${pct(a2)}</b>`;
        if (ep < D.epochs) { timer = requestAnimationFrame(tick); return; }
        timer = null;
        st.runs[H + "|" + lr] = { tr: a1, te: a2 };
        const ok = a1 >= gTr && a2 >= gTe;
        if (ok) st.ok = true;
        msg.textContent = ok ? "Мақсатқа жеттің ✓ Енді одан да аз нейронмен жетуге бола ма, тексер." : a1 < gTr ? "Модель оқу жиынын да түсіндіре алмады: сыйымдылық аз (underfitting)." : "Оқу жақсы, тест әлсіз: жалпылау жетпейді.";
        h.put("mlp", st); table();
      };
      tick();
    });
    draw(); table();
  };

  // ================================================================ 3. Attention есептегіші
  T.attn = (root, h) => {
    const D = h.DATA, tok = D.tokens || [], Q = D.q || [], K = D.k || [], V = D.v || [], qi = D.query || 0;
    const row = (i, temp) => {
      const s = K.map((k) => (Q[i][0] * k[0] + Q[i][1] * k[1]) / Math.SQRT2 / temp), m = Math.max(...s), e = s.map((x) => Math.exp(x - m)), z = e.reduce((a, b) => a + b, 0);
      const w = e.map((x) => x / z);
      return { s, w, o: [0, 1].map((d) => w.reduce((a, wj, j) => a + wj * V[j][d], 0)) };
    };
    let st = h.get("attn", null);
    if (!st || typeof st.v !== "object" || !st.v) st = { v: {}, ok: false };
    const vec = (v) => `(${v.map((x) => dec(x, 1)).join("; ")})`;
    root.innerHTML = `<div class="mk-tw fs-scroll" tabindex="0" role="region" aria-label="Кесте: Векторлар (d = 2)"><table class="mk-tab fs-tab"><caption>Векторлар (d = 2)</caption><thead><tr><th scope="col">Токен</th><th scope="col">Q</th><th scope="col">K</th><th scope="col">V</th></tr></thead>
        <tbody>${tok.map((t, i) => `<tr><th scope="row">${h.esc(t)}</th><td>${vec(Q[i])}</td><td>${vec(K[i])}</td><td>${vec(V[i])}</td></tr>`).join("")}</tbody></table></div>
      <h3 class="ln-h">«${h.esc(tok[qi])}» сұранысы: қолмен есепте (0,01 дәлдікпен)</h3>
      <div class="mk-grid2"><div>${tok.map((t, j) => `<label class="mk-f"><span>Ұпай s: ${h.esc(t)}</span><input name="s${j}" inputmode="decimal" autocomplete="off"></label>`).join("")}</div>
        <div>${tok.map((t, j) => `<label class="mk-f"><span>Салмақ a: ${h.esc(t)}</span><input name="a${j}" inputmode="decimal" autocomplete="off"></label>`).join("")}</div></div>
      <p class="mk-cta"><button type="button" class="btn gold" data-check>Тексеру</button></p>
      <p class="mk-big" data-n aria-live="polite"></p>
      <div data-map hidden><h3 class="ln-h">Attention картасы</h3>
        <label class="mk-f fx-in"><span>Температура T</span><select name="temp">${(D.temps || [1]).map((x) => `<option value="${x}"${x === 1 ? " selected" : ""}>${dec(x, 2)}</option>`).join("")}</select></label>
        <div data-heat></div></div>`;
    const inp = (n) => root.querySelector(`[name="${n}"]`);
    tok.forEach((_, j) => { inp("s" + j).value = st.v["s" + j] || ""; inp("a" + j).value = st.v["a" + j] || ""; });
    const heat = () => {
      const temp = +inp("temp").value;
      root.querySelector("[data-heat]").innerHTML = `<div class="mk-tw fs-scroll" tabindex="0" role="region" aria-label="Кесте: Жол - сұраныс, баған - кімге қарайды"><table class="mk-tab fs-tab"><caption>Жол - сұраныс, баған - кімге қарайды</caption><thead><tr><th scope="col"></th>${tok.map((t) => `<th scope="col">${h.esc(t)}</th>`).join("")}<th scope="col">Нәтиже</th></tr></thead>
        <tbody>${tok.map((t, i) => { const r = row(i, temp); return `<tr><th scope="row">${h.esc(t)}</th>${r.w.map((w) => `<td style="background:color-mix(in srgb, var(--a2) ${Math.round(w * 85)}%, transparent);${w > 0.5 ? "color:#fff" : ""}">${dec(w, 2)}</td>`).join("")}<td>${vec(r.o.map((x) => Math.round(x * 100) / 100))}</td></tr>`; }).join("")}</tbody></table></div>`;
    };
    const check = (save) => {
      const ref = row(qi, 1);
      let ok = 0, n = 0;
      tok.forEach((_, j) => {
        [["s", ref.s[j]], ["a", ref.w[j]]].forEach(([p, want]) => {
          const el = inp(p + j), v = num(el.value);
          st.v[p + j] = el.value;
          el.closest(".mk-f").classList.remove("is-ok", "is-no");
          if (el.value.trim() === "") return;
          n++;
          const good = v !== null && Math.abs(v - want) <= 0.0101;
          if (good) ok++;
          el.closest(".mk-f").classList.add(good ? "is-ok" : "is-no");
          el.setAttribute("aria-invalid", good ? "false" : "true");
        });
      });
      const all = ok === tok.length * 2;
      if (all) st.ok = true;
      root.querySelector("[data-n]").innerHTML = n ? `Дұрыс: <b>${ok} / ${tok.length * 2}</b>` + (all ? ". Attention-ды қолмен есептедің ✓" : ". Ұпайды √2-ге бөлуді және softmax-ты тексер.") : "";
      root.querySelector("[data-map]").hidden = !st.ok;
      if (st.ok) heat();
      if (save) h.put("attn", st);
    };
    root.querySelector("[data-check]").addEventListener("click", () => check(true));
    inp("temp").addEventListener("change", heat);
    check(false);
  };

  // ================================================================ 4. Талап тексерушісі және ғылыми жазба
  T.claims = (root, h) => {
    const D = h.DATA, models = D.models || [], claims = D.claims || [], opts = D.opts || [], note = D.note || [], min = D.min || 12;
    let st = h.get("claims", null);
    if (!st || typeof st.ans !== "object" || !st.ans) st = { ans: {}, note: {} };
    const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    root.innerHTML = `<div class="mk-tw fs-scroll" tabindex="0" role="region" aria-label="Кесте: Тәжірибе: тест дәлдігі, % (ойдан алынған)"><table class="mk-tab fs-tab"><caption>Тәжірибе: тест дәлдігі, % (ойдан алынған)</caption>
        <thead><tr><th scope="col">Модель</th><th scope="col">Seed 1</th><th scope="col">Seed 2</th><th scope="col">Seed 3</th><th scope="col">Орташа</th><th scope="col">Аралық</th></tr></thead>
        <tbody>${models.map(([id, name, r]) => `<tr><th scope="row">${h.esc(id)} <small>${h.esc(name)}</small></th>${r.map((x) => `<td>${dec(x, 1)}</td>`).join("")}<td><b>${dec(mean(r), 1)}</b></td><td>${dec(Math.max(...r) - Math.min(...r), 1)}</td></tr>`).join("")}</tbody></table></div>
      <ol class="fx-tasks">${claims.map((c, i) => `<li data-i="${i}"><p>«${h.esc(c.t)}»</p>
        <label class="mk-f"><span>${i + 1}-талаптың бағасы</span><select name="c${i}"><option value="">Таңда...</option>${opts.map(([v, t]) => `<option value="${v}">${h.esc(t)}</option>`).join("")}</select></label>
        <span class="fx-r" data-r aria-live="polite"></span></li>`).join("")}</ol>
      <h3 class="ln-h">Ғылыми жазба</h3>
      ${note.map(([k, q]) => `<label class="mk-f"><span>${h.esc(q)}</span><textarea name="${h.esc(k)}" rows="3"></textarea><small data-w="${h.esc(k)}"></small></label>`).join("")}
      <p class="mk-cta"><button type="button" class="btn gold" data-check>Тексеру</button> <button type="button" class="btn secondary" data-copy>Жазбаны көшіру</button></p>
      <p class="mk-big" data-n aria-live="polite"></p>`;
    claims.forEach((_, i) => { root.querySelector(`[name=c${i}]`).value = st.ans[i] || ""; });
    note.forEach(([k]) => { root.querySelector(`textarea[name="${k}"]`).value = (st.note || {})[k] || ""; });
    const check = (save) => {
      let right = 0, n = 0, full = true;
      claims.forEach((c, i) => {
        const v = root.querySelector(`[name=c${i}]`).value, li = root.querySelector(`li[data-i="${i}"]`), r = li.querySelector("[data-r]");
        st.ans[i] = v; li.classList.remove("is-ok", "is-no");
        if (!v) { r.textContent = ""; return; }
        n++; const ok = v === c.a; if (ok) right++;
        li.classList.add(ok ? "is-ok" : "is-no");
        r.textContent = (ok ? "✓ " : "✗ ") + c.why;
      });
      note.forEach(([k]) => {
        const v = root.querySelector(`textarea[name="${k}"]`).value.trim(), w = h.words(v);
        st.note[k] = v;
        root.querySelector(`[data-w="${k}"]`).textContent = w >= min ? `✓ ${w} сөз` : `${w} сөз, кемінде ${min}`;
        if (w < min) full = false;
      });
      const ok = right >= claims.length - 1 && full;
      root.querySelector("[data-n]").innerHTML = n ? `Талап: <b>${right} / ${claims.length}</b> · жазба ${full ? "толық ✓" : "толық емес"}` + (ok ? ". Зерттеу жобасы дайын ✓" : "") : "";
      if (save) h.put("claims", { ans: st.ans, note: st.note, right, ok: !!h.get("claims", {}).ok || ok });
    };
    root.querySelector("[data-check]").addEventListener("click", () => check(true));
    h.copyBtn(root.querySelector("[data-copy]"), () => note.map(([k, q]) => `${q}\n${root.querySelector(`textarea[name="${k}"]`).value.trim()}`).join("\n\n"));
    check(false);
  };

  // ================================================================ 2-модуль (agi_m2.py): биграмма және артық үйрену
  const S = window.AO17Sim;
  T.bigram = (root, h) => {
    const C = h.DATA.corpus || [], BOS = "<s>", EOS = "</s>";
    const big = new Map(), uni = new Map(), inc = (m, k) => m.set(k, (m.get(k) || 0) + 1);
    C.forEach((s) => { const t = [BOS, ...s.split(" "), EOS]; for (let i = 1; i < t.length; i++) { inc(big, t[i - 1] + "|" + t[i]); inc(uni, t[i - 1]); } });
    // сөздік Python-дағыдай код нүктесі бойынша сұрыпталады (тең жағдайдағы ашкөз таңдау сол ретке тәуелді)
    const V = [...new Set(C.join(" ").split(" ")).add(EOS)].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    const c2 = (a, b) => big.get(a + "|" + b) || 0, c1 = (a) => uni.get(a) || 0;
    const P = (a, b, lap) => lap ? (c2(a, b) + 1) / (c1(a) + V.length) : c1(a) ? c2(a, b) / c1(a) : 0;
    const st0 = h.get("bigram", null), st = st0 && typeof st0 === "object" ? st0 : {};
    let ctx = typeof st.ctx === "string" && (st.ctx === BOS || V.includes(st.ctx)) && st.ctx !== EOS ? st.ctx : "робот", lap = st.lap === true;
    root.innerHTML = `<div class="fs-lab"><div>
        <label class="mk-f"><span>Контекст (алдыңғы сөз)</span><select data-ctx>${[BOS, ...V.filter((w) => w !== EOS)].map((w) => `<option value="${h.esc(w)}">${h.esc(w)}</option>`).join("")}</select></label>
        <div class="fs-btns" role="group" aria-label="Бағалау"><button type="button" data-m="0">MLE</button><button type="button" data-m="1">Лаплас (+1)</button></div>
        <div class="mk-tw fs-scroll" tabindex="0" role="region" aria-label="Кесте: келесі сөздің ықтималдығы"><table class="fs-tab"><caption data-cap></caption><thead><tr><th scope="col">Келесі сөз</th><th scope="col">Саны</th><th scope="col">Ықтималдық</th></tr></thead><tbody data-tb></tbody></table></div>
      </div><div class="fs-ctl">
        <label class="mk-f"><span>Сөйлем</span><input data-s autocomplete="off" value="${h.esc(typeof st.sent === "string" ? st.sent.slice(0, 120) : h.DATA.test || "")}"></label>
        <ul class="fs-kv" data-kv aria-live="polite"></ul>
        <p class="fs-btns"><button type="button" data-g="0">Ашкөз генерация</button><button type="button" data-g="1">Кездейсоқ генерация</button></p>
        <p class="mk-note" data-gen aria-live="polite"></p></div></div>
      <h3>Миссия: бес тапсырма</h3><div data-tasks></div>`;
    const sel = root.querySelector("[data-ctx]"), inp = root.querySelector("[data-s]");
    sel.value = ctx;
    const save = () => h.put("bigram", Object.assign(h.get("bigram", {}) || {}, { ctx, lap, sent: inp.value.slice(0, 120) }));
    const table = () => {
      root.querySelectorAll("[data-m]").forEach((b) => b.setAttribute("aria-pressed", String((b.dataset.m === "1") === lap)));
      root.querySelector("[data-cap]").textContent = `P(келесі | ${ctx}), ${lap ? "Лаплас" : "MLE"}: c(${ctx}) = ${c1(ctx)}, V = ${V.length}`;
      root.querySelector("[data-tb]").innerHTML = V.map((w) => [w, c2(ctx, w), P(ctx, w, lap)]).sort((a, b) => b[2] - a[2])
        .map(([w, c, p]) => `<tr><td>${h.esc(w)}</td><td>${c}</td><td>${S.dec(p, 3)}</td></tr>`).join("");
    };
    const sent = () => {
      const t = [BOS, ...inp.value.trim().split(/\s+/).filter(Boolean), EOS], kv = root.querySelector("[data-kv]");
      if (t.length < 3) { kv.innerHTML = "<li><small>Сөйлем</small><b>сөз жаз</b></li>"; return; }
      const ps = [];
      for (let i = 1; i < t.length; i++) ps.push(P(t[i - 1], t[i], lap));
      const out = t.slice(1).filter((w) => !V.includes(w));
      const prod = ps.reduce((a, b) => a * b, 1), pp = Math.min(...ps) > 0 ? Math.exp(-ps.reduce((a, p) => a + Math.log(p), 0) / ps.length) : Infinity;
      kv.innerHTML = [["Қадамдар", ps.map((p) => S.dec(p, 3)).join(" · ")], ["Сөйлемнің ықтималдығы", prod > 0 && prod < 0.001 ? prod.toExponential(2).replace(".", ",") : S.dec(prod, 4)],
        ["Перплексия", isFinite(pp) ? S.dec(pp, 2) : "∞ (бір қадам нөл)"]].concat(out.length ? [["Сөздікте жоқ", out.map(h.esc).join(", ")]] : [])
        .map(([a, b]) => `<li><small>${a}</small><b>${b}</b></li>`).join("");
    };
    const gen = (rnd) => {
      const out = [];
      let w = BOS;
      for (let k = 0; k < 10; k++) {
        if (rnd) { let r = Math.random(), i = 0; const ps = V.map((b) => P(w, b, false)); while (i < V.length - 1 && r >= ps[i]) { r -= ps[i]; i++; } w = V[i]; }
        else { let bi = 0; V.forEach((b, i) => { if (c2(w, b) > c2(w, V[bi])) bi = i; }); w = V[bi]; }
        if (w === EOS) break;
        out.push(w);
      }
      const s = out.join(" ");
      root.querySelector("[data-gen]").textContent = `${rnd ? "Кездейсоқ (MLE)" : "Ашкөз"}: «${s}»` + (C.includes(s) ? " - корпуста бар" : " - корпуста жоқ, модель өзі құрастырды");
    };
    sel.addEventListener("change", () => { ctx = sel.value; table(); save(); });
    root.querySelectorAll("[data-m]").forEach((b) => b.addEventListener("click", () => { lap = b.dataset.m === "1"; table(); sent(); save(); }));
    inp.addEventListener("input", () => { sent(); save(); });
    root.querySelectorAll("[data-g]").forEach((b) => b.addEventListener("click", () => gen(b.dataset.g === "1")));
    table(); sent();
    S.tasks(root.querySelector("[data-tasks]"), h, "bigram", h.DATA.tasks || [], { hint: "санауды, тегістеуді және </s> қадамын тексер", done: "Тілдік модель зерттелді" });
  };

  T.fit = (root, h) => {
    const TR = h.DATA.train || [], VA = h.DATA.val || [], TE = h.DATA.test || [], MX = h.DATA.max || 9;
    // Гаусс әдісі тірек таңдаумен және қалыпты теңдеулер: agi_m2.py-дағы solve/polyfit-пен бірдей рет
    const solve = (M, b) => {
      const n = M.length, A = M.map((r, i) => r.concat([b[i]]));
      for (let c = 0; c < n; c++) {
        let p = c;
        for (let i = c + 1; i < n; i++) if (Math.abs(A[i][c]) > Math.abs(A[p][c])) p = i;
        [A[c], A[p]] = [A[p], A[c]];
        for (let i = c + 1; i < n; i++) { const f = A[i][c] / A[c][c]; for (let j = c; j <= n; j++) A[i][j] -= f * A[c][j]; }
      }
      const x = new Array(n).fill(0);
      for (let i = n - 1; i >= 0; i--) { let s = 0; for (let j = i + 1; j < n; j++) s += A[i][j] * x[j]; x[i] = (A[i][n] - s) / A[i][i]; }
      return x;
    };
    const pf = (pts, d) => {
      const M = [], b = [];
      for (let i = 0; i <= d; i++) { M.push([]); for (let j = 0; j <= d; j++) M[i].push(pts.reduce((s, [x]) => s + Math.pow(x, i + j), 0)); b.push(pts.reduce((s, [x, y]) => s + y * Math.pow(x, i), 0)); }
      return solve(M, b);
    };
    const ev = (w, x) => w.reduce((s, c, i) => s + c * Math.pow(x, i), 0);
    const mse = (w, pts) => pts.reduce((s, [x, y]) => s + (ev(w, x) - y) ** 2, 0) / pts.length;
    const W = Array.from({ length: MX + 1 }, (_, d) => pf(TR, d));
    const st0 = h.get("fit", null), st = st0 && typeof st0 === "object" ? st0 : {};
    let d = Number.isInteger(st.d) && st.d >= 0 && st.d <= MX ? st.d : 1;
    const seen = new Set(Array.isArray(st.seen) ? st.seen.filter((x) => Number.isInteger(x) && x >= 0 && x <= MX) : []);
    let opened = Number.isInteger(st.opened) && st.opened >= 0 && st.opened <= MX ? st.opened : null;
    root.innerHTML = `<div class="fs-lab"><div><div data-chart></div><div data-leg></div></div><div class="fs-ctl">
        <div class="fs-btns" role="group" aria-label="Көпмүшенің дәрежесі">${W.map((_, i) => `<button type="button" data-d="${i}">${i}</button>`).join("")}</div>
        <div class="mk-tw fs-scroll" tabindex="0" role="region" aria-label="Кесте: Орташа квадрат қате (MSE)"><table class="fs-tab"><caption>Орташа квадрат қате (MSE)</caption><thead><tr><th scope="col">Дәреже</th><th scope="col">Оқу</th><th scope="col">Тексеру</th><th scope="col">Тест</th></tr></thead><tbody data-tb></tbody></table></div>
        <p class="fs-btns"><button type="button" data-open>Тест жиынын ашу</button></p><p class="mk-note" data-note aria-live="polite"></p></div></div>
      <h3>Миссия: төрт тапсырма</h3><div data-tasks></div>`;
    const save = () => h.put("fit", Object.assign(h.get("fit", {}) || {}, { d, seen: [...seen].sort((a, b) => a - b), opened }));
    const draw = () => {
      seen.add(d);
      root.querySelectorAll("[data-d]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.d === d)));
      const cur = [];
      for (let k = 0; k <= 200; k++) { const x = -1 + k / 100; cur.push([x, ev(W[d], x)]); }
      const ser = [{ d: cur, cls: "a" }, { d: TR, cls: "a", dots: true }, { d: VA, cls: "c", dots: true }];
      if (opened !== null) ser.push({ d: TE, cls: "b", dots: true });
      root.querySelector("[data-chart]").innerHTML = S.chart(ser, { x0: -1, x1: 1, y0: -2, y1: 2.5, fx: (v) => S.dec(v, 1), fy: (v) => S.dec(v, 1) },
        `${d}-дәрежелі көпмүше және нүктелер`);
      root.querySelector("[data-leg]").innerHTML = S.legend([["a", `${d}-дәрежелі көпмүше`], ["a", "оқу нүктелері"], ["c", "тексеру нүктелері"]].concat(opened !== null ? [["b", "тест нүктелері"]] : []));
      root.querySelector("[data-tb]").innerHTML = [...seen].sort((a, b) => a - b).map((k) => `<tr${k === d ? ' class="on"' : ""}><td>${k}</td><td>${S.dec(mse(W[k], TR), 3)}</td>` +
        `<td>${S.dec(mse(W[k], VA), 3)}</td><td>${opened === k ? S.dec(mse(W[k], TE), 3) : "жабық"}</td></tr>`).join("");
      root.querySelector("[data-open]").disabled = opened !== null;
      root.querySelector("[data-note]").textContent = opened !== null ? `Тест жиыны ${opened}-дәреже үшін бір рет ашылды. Енді дәрежені өзгерту тестке қарап таңдау болар еді.`
        : seen.size < MX + 1 ? `Кестеде ${seen.size} / ${MX + 1} дәреже. Тест жиыны жабық: дәрежені тексеру қатесі бойынша таңдап, сосын аш.` : "Барлық дәреже кестеде. Енді тексеру қатесі ең аз дәрежені таңда да, тестті аш.";
      save();
    };
    root.querySelectorAll("[data-d]").forEach((b) => b.addEventListener("click", () => { d = +b.dataset.d; draw(); }));
    root.querySelector("[data-open]").addEventListener("click", () => { if (opened === null) { opened = d; draw(); } });
    draw();
    S.tasks(root.querySelector("[data-tasks]"), h, "fit", h.DATA.tasks || [], { hint: "дәрежені тексеру жиынымен таңда және кестеден оқы", done: "Адал баға дайын" });
  };

  // ================================================================ 3-модуль (agi_m3.py): мәнді итерациялау және көп қолды бандит
  const kvs = (rows) => rows.map(([a, b]) => `<li><small>${a}</small><b>${b}</b></li>`).join("");
  // agi_m3.sweep: синхронды итерация, әрекеттер реті U, D, L, R, тайғанау перпендикуляр екі бағытқа тең бөлінеді
  const ACTS = [["U", 0, -1], ["D", 0, 1], ["L", -1, 0], ["R", 1, 0]], PERP = { U: "LR", D: "LR", L: "UD", R: "UD" }, ARR = { U: "↑", D: "↓", L: "←", R: "→" };
  T.value = (root, h) => {
    const G = h.DATA.grid || {}, Wd = G.w || 4, Ht = G.h || 3, wall = (G.wall || [1, 1]).join(","), tol = G.tol || 0.001;
    const term = {}; [G.goal || [3, 0, 10], G.trap || [3, 1, -10]].forEach(([x, y, r]) => { term[x + "," + y] = r; });
    const S0 = []; for (let y = 0; y < Ht; y++) for (let x = 0; x < Wd; x++) if (x + "," + y !== wall) S0.push(x + "," + y);
    const start = (G.start || [0, 2]).join(","), name = (k) => { const [x, y] = k.split(",").map(Number); return "ABC"[y] + (x + 1); };
    const st0 = h.get("value", null), sv = st0 && st0.v && typeof st0.v === "object" ? st0.v : {};
    const v = { g: G.gamma, slip: G.slip, r: G.r };
    ["g", "slip", "r"].forEach((k) => { if (typeof sv[k] === "number" && isFinite(sv[k])) v[k] = sv[k]; });
    const move = (k, a) => {
      const [x0, y0] = k.split(",").map(Number), d = ACTS.find((t) => t[0] === a), x = x0 + d[1], y = y0 + d[2];
      return x < 0 || x >= Wd || y < 0 || y >= Ht || x + "," + y === wall ? k : x + "," + y;
    };
    const q = (V, k, a) => {
      let s = 0;
      [[a, 1 - v.slip]].concat(PERP[a].split("").map((c) => [c, v.slip / 2])).forEach(([b, p]) => { s += p * (v.r + v.g * V[move(k, b)]); });
      return s;
    };
    let V, it, d, first;
    const reset = () => { V = {}; S0.forEach((k) => { V[k] = 0; }); it = 0; d = null; first = null; };
    const sweep = () => {
      const N = {};
      S0.forEach((k) => { N[k] = k in term ? term[k] : Math.max(...ACTS.map((t) => q(V, k, t[0]))); });
      d = Math.max(...S0.map((k) => Math.abs(N[k] - V[k]))); V = N; it++;
      if (first === null && V[start] !== 0) first = it;
    };
    const best = (k) => { let b = "U", bq = -Infinity; ACTS.forEach(([a]) => { const x = q(V, k, a); if (x > bq) { bq = x; b = a; } }); return b; };
    const F = [["g", "Жеңілдік γ", 0.1, 0.99, 0.01, ""], ["slip", "Тайғанау", 0, 0.5, 0.05, ""], ["r", "Әр қадамның сыйақысы", -3, 1, 0.1, ""]];
    root.innerHTML = `<div class="fs-lab"><div><div class="mk-tw fs-scroll" tabindex="0" role="region" aria-label="Кесте: Мән V(s) және ең жақсы әрекет"><table class="fs-tab"><caption>Мән V(s) және ең жақсы әрекет</caption><thead><tr><th scope="col"></th>` +
      Array.from({ length: Wd }, (_, x) => `<th scope="col">${x + 1}</th>`).join("") + `</tr></thead><tbody data-grid></tbody></table></div>
        <p class="mk-note">C1 - старт, A4 - станция (+10), B4 - баспалдақ (−10), B2 - бағана. Робот 1 − тайғанау ықтималдықпен таңдаған бағытқа, қалғанын тең бөліп екі бүйірге жүреді.</p></div>
      <div class="fs-ctl">${F.map(([k, t, a, b, s2, u]) => S.range(k, t, a, b, s2, v[k], u)).join("")}
        <p class="fs-btns"><button type="button" data-one>Бір итерация</button><button type="button" data-all>Жинақталғанша</button><button type="button" data-zero>Нөлден</button></p>
        <p class="fs-btns"><button type="button" data-base>Бастапқы параметрлер</button></p><ul class="fs-kv" data-kv aria-live="polite"></ul></div></div>
      <h3>Зертхана: алты тапсырма</h3><div data-tasks></div>`;
    const ins = [...root.querySelectorAll("input[type=range]")];
    const draw = () => {
      let rows = "";
      for (let y = 0; y < Ht; y++) {
        rows += `<tr><th scope="row">${"ABC"[y]}</th>`;
        for (let x = 0; x < Wd; x++) {
          const k = x + "," + y;
          if (k === wall) rows += "<td>бағана</td>";
          else if (k in term) rows += `<td><b>${term[k] > 0 ? "+" : "−"}${Math.abs(term[k])}</b></td>`;
          else rows += `<td>${k === start ? "<b>" : ""}${S.dec(V[k], 2)}${k === start ? "</b>" : ""}${it ? " " + ARR[best(k)] : ""}</td>`;
        }
        rows += "</tr>";
      }
      root.querySelector("[data-grid]").innerHTML = rows;
      root.querySelector("[data-kv]").innerHTML = kvs([["Итерация", String(it)], ["Ең үлкен өзгеріс", d === null ? "-" : S.dec(d, 4)],
        ["V(C1)", S.dec(V[start], 4)], ["V(C1) алғаш өзгерді", first === null ? "әлі жоқ" : first + "-итерацияда"],
        ["Күй", d !== null && d < tol ? "жинақталды (өзгеріс &lt; " + S.dec(tol, 3) + ")" : "жинақталған жоқ"]]);
    };
    const save = () => h.put("value", Object.assign(h.get("value", {}) || {}, { v: { g: v.g, slip: v.slip, r: v.r } }));
    const read = () => { ins.forEach((i) => { v[i.name] = Number(i.value); root.querySelector(`[data-o="${i.name}"]`).textContent = S.dec(v[i.name], 2); }); };
    ins.forEach((i) => i.addEventListener("input", () => { read(); reset(); draw(); save(); }));
    root.querySelector("[data-one]").addEventListener("click", () => { sweep(); draw(); });
    root.querySelector("[data-all]").addEventListener("click", () => { do sweep(); while (!(d < tol) && it < 1000); draw(); });
    root.querySelector("[data-zero]").addEventListener("click", () => { reset(); draw(); });
    root.querySelector("[data-base]").addEventListener("click", () => {
      ins.forEach((i) => { i.value = { g: G.gamma, slip: G.slip, r: G.r }[i.name]; }); read(); reset(); draw(); save();
    });
    read(); reset(); draw();
    S.tasks(root.querySelector("[data-tasks]"), h, "value", h.DATA.tasks || [], { hint: "тайғанауды, γ-ны және итерация санын тексер", done: "Роботтың саясаты есептелді" });
  };

  // agi_m3.bandit_sim: кездейсоқ, ε-ашкөз, UCB1 (mulberry32 seed, кездейсоқ сандардың реті Python-дағыдай); өкініш әр 100 қадамда жазылады
  const banditRun = (mu, kind, T, eps, seed) => {
    const rnd = mulberry32(seed), k = mu.length, n = Array(k).fill(0), s = Array(k).fill(0), best = Math.max(...mu), curve = [[0, 0]];
    let reg = 0;
    for (let t = 1; t <= T; t++) {
      let a = 0;
      if (kind === "random") a = Math.floor(rnd() * k);
      else if (t <= k) a = t - 1;
      else if (kind === "eps" && rnd() < eps) a = Math.floor(rnd() * k);
      else {
        let bv = -Infinity;
        for (let i = 0; i < k; i++) { const x = s[i] / n[i] + (kind === "ucb" ? Math.sqrt(2 * Math.log(t) / n[i]) : 0); if (x > bv) { bv = x; a = i; } }
      }
      n[a]++; s[a] += rnd() < mu[a] ? 1 : 0; reg += best - mu[a];
      if (t % 100 === 0) curve.push([t, reg]);
    }
    return { reg, n, curve };
  };
  T.bandit = (root, h) => {
    const AR = h.DATA.arms || [], B = h.DATA.base || {}, mu = AR.map((a) => a[1] / 100), N = B.shows || 10000;
    const st0 = h.get("bandit", null), sv = st0 && st0.v && typeof st0.v === "object" ? st0.v : {};
    const v = { eps: B.eps, seed: B.seed };
    ["eps", "seed"].forEach((k) => { if (typeof sv[k] === "number" && isFinite(sv[k])) v[k] = sv[k]; });
    const F = [["eps", "ε (зерттеу үлесі)", 0, 0.5, 0.01, ""], ["seed", "Seed", 1, 50, 1, ""]];
    root.innerHTML = `<div class="fs-lab"><div><div data-chart></div><div data-leg></div>
        <div class="mk-tw fs-scroll" tabindex="0" role="region" aria-label="Кесте: Әр баннер неше рет көрсетілді"><table class="fs-tab"><caption>Әр баннер неше рет көрсетілді</caption><thead><tr><th scope="col">Баннер</th><th scope="col">Шын жиілік</th>
        <th scope="col">Кездейсоқ</th><th scope="col">ε-ашкөз</th><th scope="col">UCB1</th></tr></thead><tbody data-tb></tbody></table></div></div>
      <div class="fs-ctl">${F.map(([k, t, a, b, s2, u]) => S.range(k, t, a, b, s2, v[k], u)).join("")}
        <p class="mk-cta"><button type="button" class="btn gold" data-run>Симуляция</button></p><ul class="fs-kv" data-kv aria-live="polite"></ul></div></div>
      <h3>Жоба: алты есеп</h3><div data-tasks></div>`;
    const ins = [...root.querySelectorAll("input[type=range]")];
    const run = () => {
      ins.forEach((i) => { v[i.name] = Number(i.value); root.querySelector(`[data-o="${i.name}"]`).textContent = i.name === "seed" ? String(v.seed) : S.dec(v.eps, 2); });
      const R = { random: banditRun(mu, "random", N, v.eps, v.seed), eps: banditRun(mu, "eps", N, v.eps, v.seed), ucb: banditRun(mu, "ucb", N, v.eps, v.seed) };
      const top = Math.max(R.random.reg, R.eps.reg, R.ucb.reg) * 1.05 || 1;
      root.querySelector("[data-chart]").innerHTML = S.chart([{ d: R.random.curve, cls: "c" }, { d: R.ucb.curve, cls: "b" }, { d: R.eps.curve, cls: "a" }],
        { x0: 0, x1: N, y0: 0, y1: top, fx: (x) => S.dec(x, 0) }, "Жиынтық өкініш көрсетілім санына қарай");
      root.querySelector("[data-leg]").innerHTML = S.legend([["c", "Кездейсоқ"], ["b", "UCB1"], ["a", `ε-ашкөз, ε = ${S.dec(v.eps, 2)}`]]);
      root.querySelector("[data-tb]").innerHTML = AR.map((a, i) => `<tr><td>${h.esc(a[0])}</td><td>${S.dec(a[1], 1)}%</td><td>${S.dec(R.random.n[i], 0)}</td>` +
        `<td>${S.dec(R.eps.n[i], 0)}</td><td>${S.dec(R.ucb.n[i], 0)}</td></tr>`).join("");
      root.querySelector("[data-kv]").innerHTML = kvs([["Өкініш: кездейсоқ", S.dec(R.random.reg, 1) + " басу"], ["Өкініш: ε-ашкөз", S.dec(R.eps.reg, 1) + " басу"],
        ["Өкініш: UCB1", S.dec(R.ucb.reg, 1) + " басу"], ["ε-ашкөздің төменгі шегі", S.dec(N * v.eps * (Math.max(...mu) - mu.reduce((x, y) => x + y, 0) / mu.length), 1) + " басу"]]);
      h.put("bandit", Object.assign(h.get("bandit", {}) || {}, { v: { eps: v.eps, seed: v.seed } }));
    };
    ins.forEach((i) => i.addEventListener("input", () => { root.querySelector(`[data-o="${i.name}"]`).textContent = i.name === "seed" ? i.value : S.dec(Number(i.value), 2); }));
    root.querySelector("[data-run]").addEventListener("click", run);
    run();
    S.tasks(root.querySelector("[data-tasks]"), h, "bandit", h.DATA.tasks || [], { hint: "күтілетін басуды формуламен есепте", done: "Бандит жобасы дайын" });
  };

  window.AO17SkillPack = Object.assign(window.AO17SkillPack || {}, {
    gd: (s) => !!(s.gd && s.gd.ok),
    mlp: (s) => !!(s.mlp && s.mlp.ok),
    attn: (s) => !!(s.attn && s.attn.ok),
    claims: (s) => !!(s.claims && s.claims.ok),
    bigram: (s) => !!(s.bigram && s.bigram.ok),
    fit: (s) => !!(s.fit && s.fit.ok),
    value: (s) => !!(s.value && s.value.ok),
    bandit: (s) => !!(s.bandit && s.bandit.ok),
  });
})();
