/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 AI Research & AGI академиясының 8 зертханасы (tools/academy/agi.py). Қозғалтқыш - assets/js/career.js (window.AO17SkillTools,
   window.AO17SkillPack). Барлық есеп браузерде: градиенттік түсу, нейрон желісін үйрету (mulberry32 seed - agi_content.py-мен бірдей),
   attention, талап тексерушісі. Деректер ойдан алынған және бетке #mk-data ішінде келеді. Пайдаланушы мәтіні тек h.esc арқылы шығады.
   Дерек тек осы құрылғыда (localStorage «ao17:agi»): gd, mlp, attn, claims, bigram, fit, value, bandit, tries.
   2-модуль (agi_m2.py, ортақ көмекші assets/js/fsim.js): bigram, fit; 3-модуль (agi_m3.py): value, bandit. */
(function () {
  "use strict";
  const T = window.AO17SkillTools = window.AO17SkillTools || {};
  // бекітілген таңбамен: 1500 -> «1 500», −0.5 -> «−0,5»; −0,00 шықпайды
  const dec = (x, d) => {
    const v = Number(x), s = Math.abs(v).toFixed(d), [a, b] = s.split(".");
    return (v < 0 && Number(s) !== 0 ? "−" : "") + a.replace(/\B(?=(\d{3})+$)/g, "\u00a0") + (b ? "," + b : "");
  };
  const pct = (p) => dec(p * 100, 1) + "%", pct0 = (p) => dec(p * 100, 1).replace(/,0$/, "") + "%";   // кестеде «90,0%», сөйлемде «90%»
  const num = (s) => { const t = String(s || "").replace(/[\s\u00a0]/g, "").replace("−", "-").replace(",", "."); return /^[-+]?(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : null; };
  const S = window.AO17Sim;   // fsim.js осы файлдан бұрын жүктеледі
  const obj = (v) => v && typeof v === "object" && !Array.isArray(v) ? v : null;
  // сақталған тәжірибелер кестесінен бүлінген жолдар алынады: «NaN» бетке шықпайды
  const isNum = (x) => typeof x === "number" && isFinite(x), clean = (o, ok) => Object.fromEntries(Object.entries(obj(o) || {}).filter(([k, r]) => obj(r) && ok(k, r)));
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  const still = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;   // қозғалыс азайтылса, «Үйрету» аралық кадрсыз бірден есептейді
  // Жазу түсі мен екпін түсі: түнгі тақырыпта қою күлгін көрінбейді, ашық реңі алынады
  function tone(el) {
    const cs = getComputedStyle(el), v = (k, d) => cs.getPropertyValue(k).trim() || d, ink = cs.color || "#222";
    const dark = (ink.match(/\d+(\.\d+)?/g) || []).slice(0, 3).every((c) => +c > 140);
    return { ink, acc: dark ? v("--a", "#c4b5fd") : v("--a2", "#5b21b6") };
  }
  // Канвас беттегі шын еніне сай салынады (телефонда жазуы кішіреймейді), айқын пиксельмен; түстер беттің тақырыбынан
  function canvas(cv) {
    const r = window.devicePixelRatio || 1;
    if (!cv.dataset.w) { cv.dataset.w = cv.width; cv.dataset.h = cv.height; }
    const W = cv.clientWidth || +cv.dataset.w, H = Math.round(W * cv.dataset.h / cv.dataset.w), pw = Math.round(W * r), ph = Math.round(H * r);
    if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
    const g = cv.getContext("2d");
    g.setTransform(r, 0, 0, r, 0, 0);
    return { g, W, H, ...tone(cv) };
  }
  // Терезенің ені не тақырып (жарық / түнгі) ауысса, сурет қайта салынады
  function live(cv, redraw) {
    let w = 0;
    if (cv && window.ResizeObserver) new ResizeObserver(() => { if (cv.clientWidth && cv.clientWidth !== w) { w = cv.clientWidth; redraw(); } }).observe(cv);
    if (window.MutationObserver) new MutationObserver(redraw).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  }
  const dotLeg = (items) => `<p class="fs-leg">${items.map(([style, t]) => `<span><i style="width:10px;height:10px;box-sizing:border-box;border-radius:50%;opacity:1;${style}"></i>${t}</span>`).join("")}</p>`;

  // ================================================================ 1. Градиенттік түсу
  T.gd = (root, h) => {
    const D = h.DATA, X = D.x || [], Y = D.y || [], n = X.length, LO = 0.001, HI = 2;
    const st = obj(h.get("gd", null)) || {};
    st.runs = clean(st.runs, (k, r) => +k >= LO && +k <= HI && isNum(r.last) && isNum(r.hit));
    st.ok = !!st.ok;
    const eta = (x) => dec(x, 3).replace(/0$/, "");
    root.innerHTML = `<div class="fs-lab"><div><canvas class="fs-cv" width="480" height="300" data-fit role="img" aria-label="Нүктелер және модельдің түзуі"></canvas>
        <canvas class="fs-cv" width="480" height="220" data-loss role="img" aria-label="Әр қадамдағы қате (логарифмдік шкала)"></canvas></div>
      <div class="fs-ctl"><p class="fs-goal">Мақсат: ${D.steps} қадамда MSE ≤ ${dec(D.target, 4)}</p>
        <label><span>Оқу жылдамдығы η</span><select name="lr">${(D.lrs || []).map((x) => `<option value="${x}">${dec(x, 2)}</option>`).join("")}<option value="own">Өз мәнім</option></select></label>
        <label data-ownbox hidden><span>Өз мәнім, η</span><input name="own" type="text" inputmode="decimal" autocomplete="off" maxlength="12"></label>
        <p class="mk-cta"><button type="button" class="btn gold" data-run>Үйрету</button></p>
        <p class="mk-big" data-st></p><p class="mk-note" data-msg aria-live="polite"></p>
        <div class="mk-tw fs-scroll" tabindex="0" role="region" aria-label="Кесте: Сенің тәжірибелерің" data-tw><table class="mk-tab fs-tab"><caption>Сенің тәжірибелерің</caption><thead><tr><th scope="col">η</th><th scope="col">Мақсатқа жетті</th><th scope="col">Соңғы MSE</th></tr></thead><tbody data-runs></tbody></table></div></div></div>`;
    const $ = (s) => root.querySelector(s), cvF = $("[data-fit]"), cvL = $("[data-loss]"), sel = $("[name=lr]"), own = $("[name=own]"), msg = $("[data-msg]");
    const mse = (w, b) => X.reduce((a, x, i) => a + (w * x + b - Y[i]) ** 2, 0) / n, m0 = mse(0, 0);
    // толық жүріс: [w, b, MSE] әр қадамда; қате 1 000-нан асса, модель жарылды деп тоқтаймыз
    const sim = (lr) => {
      const P = []; let w = 0, b = 0, hit = 0, div = false;
      while (P.length < D.steps && !div) {
        let gw = 0, gb = 0;
        X.forEach((x, i) => { const e = w * x + b - Y[i]; gw += 2 * e * x; gb += 2 * e; });
        w -= lr * gw / n; b -= lr * gb / n;
        const m = mse(w, b); P.push([w, b, m]);
        if (!hit && m <= D.target) hit = P.length;
        div = !isFinite(m) || m > 1e3;
      }
      return { P, hit, div, last: P[P.length - 1][2] };
    };
    const grew = (r) => !!r && (r.div || r.last > m0);
    const tried = h.tries(root, "gd", [
      ["Оқу жылдамдығы 0,5-тен үлкен болсын, бірақ мақсатқа 0,5-тің өзінен көбірек қадаммен жетсін.", (x) => x.lr > 0.5001 && x.r.hit > sim(0.5).hit, "Қадам тым кең болса, модель шұңқырдың түбінен әрлі-берлі асып жүреді: жылдамдықты көбейту әрқашан уақыт үнемдемейді."],
      ["«Өз мәнім» өрісімен рекорд жаса: мақсатқа 26 қадамнан ерте жет.", (x) => x.r.hit > 0 && x.r.hit < 26, "Ең тез мәндер 0,61 мен 0,67 арасында, ал дайын тізімде олар жоқ еді: іздеу торы сирек болса, ең жақсысын өткізіп аласың."],
      ["Айырмасы 0,05-тен аспайтын екі жылдамдықты сына: бірі мақсатқа жетсін, екіншісінде соңғы қате бастапқыдан да үлкен болсын.", (x) => { const k = Object.keys(x.runs); return k.some((a) => x.runs[a].hit && k.some((b) => grew(x.runs[b]) && Math.abs(a - b) < 0.0501)); }, "Жақсы мән мен жарылатын мәннің арасы өте жақын: бұл деректе шек 0,756 маңында жатыр."],
    ]);
    const axes = (g, W, H, L, B, T0, ink) => { g.strokeStyle = ink; g.lineWidth = 1; g.globalAlpha = 0.35; g.strokeRect(L, T0, W - L - 12, H - T0 - B); g.globalAlpha = 1; g.fillStyle = ink; g.font = "12px Inter, sans-serif"; };
    const drawFit = (w, b) => {
      const { g, W, H, ink, acc } = canvas(cvF), L = 38, B = 38, T0 = 26, R = 12;
      const sx = (x) => L + x * (W - L - R), sy = (y) => H - B - (y - 0.4) / 0.6 * (H - T0 - B);
      g.clearRect(0, 0, W, H); axes(g, W, H, L, B, T0, ink);
      g.textAlign = "left"; g.fillText("балл", 6, 16);
      g.textAlign = "right"; [0.4, 0.6, 0.8, 1].forEach((y) => g.fillText(dec(y, 1), L - 6, sy(y) + 4)); g.fillText("дайындық (сағат ÷ 10)", W - R, H - 5);
      g.textAlign = "center"; [0, 0.5].forEach((x) => g.fillText(dec(x, 1), sx(x), H - B + 15)); g.fillText("1,0", sx(1) - 8, H - B + 15);
      X.forEach((x, i) => { g.beginPath(); g.arc(sx(x), sy(Y[i]), 4, 0, 7); g.fill(); });
      g.save(); g.beginPath(); g.rect(L, T0, W - L - R, H - T0 - B); g.clip();
      g.strokeStyle = acc; g.lineWidth = 3; g.beginPath(); g.moveTo(sx(0), sy(b)); g.lineTo(sx(1), sy(w + b)); g.stroke(); g.restore();
      // түзу 0,4-1 балл аралығынан шығып кетсе, график бос қалғандай көрінбесін
      const out = Math.max(b, w + b) < 0.4 ? "модельдің түзуі төменде, графиктен тыс" : Math.min(b, w + b) > 1 ? "модельдің түзуі жоғарыда, графиктен тыс" : "";
      if (out) { g.fillStyle = acc; g.textAlign = "right"; g.fillText(out, W - R - 6, out.includes("төмен") ? H - B - 8 : T0 + 16); }
      cvF.setAttribute("aria-label", `Он нүкте және модельдің түзуі: w = ${dec(w, 3)}, b = ${dec(b, 3)}`);
    };
    const drawLoss = (ls) => {
      const { g, W, H, ink, acc } = canvas(cvL), L = 52, B = 26, T0 = 26, R = 12, lo = -4.5, hi = 3;
      const sx = (i) => L + i / D.steps * (W - L - R), sy = (m) => { const v = Math.log10(Math.min(Math.max(m, 1e-9), 1e9)); return H - B - (Math.min(Math.max(v, lo), hi) - lo) / (hi - lo) * (H - T0 - B); };
      g.clearRect(0, 0, W, H); axes(g, W, H, L, B, T0, ink);
      g.textAlign = "left"; g.fillText("MSE (әр бөлік - 100 есе айырма)", 6, 16);
      g.textAlign = "right"; [[100, "100"], [1, "1"], [0.01, "0,01"], [0.0001, "0,0001"]].forEach(([m, s]) => g.fillText(s, L - 6, sy(m) + 4)); g.fillText(`${D.steps}-қадам`, W - R, H - 8);
      g.setLineDash([5, 4]); g.strokeStyle = ink; g.globalAlpha = 0.6; g.beginPath(); g.moveTo(L, sy(D.target)); g.lineTo(W - R, sy(D.target)); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
      g.fillText("мақсат", W - R - 4, sy(D.target) - 5);
      g.strokeStyle = acc; g.lineWidth = 2.5; g.beginPath();
      [m0].concat(ls).forEach((m, i) => { if (i) g.lineTo(sx(i), sy(m)); else g.moveTo(sx(i), sy(m)); }); g.stroke();
      if (!ls.length) { g.fillStyle = acc; g.beginPath(); g.arc(sx(0), sy(m0), 4, 0, 7); g.fill(); }
    };
    const table = () => {
      const ks = Object.keys(st.runs).sort((a, b) => a - b);
      $("[data-tw]").hidden = !ks.length;
      $("[data-runs]").innerHTML = ks.map((k) => {
        const r = st.runs[k];
        return `<tr class="${r.hit ? "is-ok" : ""}"><td>${eta(+k)}</td><td>${r.hit ? +r.hit + "-қадамда" : "жоқ"}</td><td>${r.div ? "жарылды" : dec(r.last, r.last > 1 ? 1 : 6)}</td></tr>`;
      }).join("");
    };
    let timer = null, now = null, at = 0;
    const paint = () => {
      const q = now && at ? now.r.P[at - 1] : [0, 0, m0];
      drawFit(q[0], q[1]); drawLoss(now ? now.r.P.slice(0, at).map((p) => p[2]) : []);
      $("[data-st]").innerHTML = `${now ? `η = ${eta(now.lr)}, ` : ""}${at}-қадам: MSE <b>${dec(q[2], q[2] > 10 ? 1 : 6)}</b><br><small>w = ${dec(q[0], 3)}, b = ${dec(q[1], 3)}</small>`;
    };
    const say = ({ lr, r }) => {
      const wavy = r.P.some((p, i) => i && p[2] > r.P[i - 1][2]);
      return r.div ? `Қате ${r.P.length} қадамда 1 000-нан асып кетті: оқу жылдамдығы тым үлкен, модель жарылды.`
        : r.last > m0 ? `Қате азаюдың орнына өсіп барады: басында ${dec(m0, 3)} болса, енді ${dec(r.last, 3)}. Бұл жылдамдық шектен асқан.`
          : r.hit ? `Мақсатқа ${r.hit}-қадамда жеттің ✓${wavy || lr >= 0.68 ? " Бірақ қадам кең: модель түптен әрлі-берлі асып барып тынышталды." : ""}`
            : lr > 0.6 ? `${D.steps} қадам жетпеді: модель түптің екі жағына секіріп, әрең жақындап келеді. Қадамы тым кең.` : `${D.steps} қадам жетпеді: модель дұрыс бағытта, бірақ баяу.`;
    };
    const start = "Әзірге w = 0, b = 0: модель бәріне 0 балл деп тұр, сондықтан түзуі графиктен төмен қалды. «Үйрету» бассаң, ол нүктелерге қарай көтеріледі.";
    const pick = () => {   // [мән, хабар]
      if (sel.value !== "own") return [+sel.value, ""];
      const x = num(own.value);
      if (x === null) return [null, own.value.trim() ? "Өз мәнің сан болсын: мысалы, 0,6." : "Өз мәніңді жаз: мысалы, 0,6."];
      const y = Math.min(HI, Math.max(LO, Math.round(x * 1000) / 1000));
      return [y, y !== x ? `Жылдамдық ${eta(LO)}-${HI} аралығында, үтірден кейін үш таңбаға дейін алынады. Есепке ${eta(y)} кірді. ` : ""];
    };
    const ownBox = () => { $("[data-ownbox]").hidden = sel.value !== "own"; };
    sel.addEventListener("change", () => { ownBox(); if (sel.value === "own" && !own.value) own.value = "0,6"; });
    own.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); $("[data-run]").click(); } });
    $("[data-run]").addEventListener("click", () => {
      if (timer) clearInterval(timer);
      timer = null;
      const [lr, warn] = pick();
      own.setAttribute("aria-invalid", String(lr === null));
      if (lr === null) { msg.textContent = warn; own.focus(); return; }
      now = { lr, r: sim(lr) }; at = 0; msg.textContent = warn;
      const tick = () => {
        at++; paint();
        if (at < now.r.P.length) return false;
        clearInterval(timer); timer = null;
        const { hit, div, last } = now.r, more = Object.keys(st.runs).filter((k) => !(D.lrs || []).includes(+k));
        if (!(lr in st.runs) && more.length >= 16) delete st.runs[more[0]];
        st.runs[lr] = { hit, last, div }; st.last = lr;
        if (hit) st.ok = true;
        msg.textContent = warn + say(now);
        h.put("gd", st); table();
        tried({ lr, r: now.r, runs: st.runs });
        return true;
      };
      if (still()) while (!tick());
      else timer = setInterval(tick, 35);
    });
    // бетке қайта оралғанда соңғы тәжірибе орнында тұрады
    if (typeof st.last === "number" && st.last >= LO && st.last <= HI && st.last in st.runs) {
      now = { lr: st.last, r: sim(st.last) }; at = now.r.P.length;
      if ((D.lrs || []).includes(st.last)) sel.value = String(st.last); else { sel.value = "own"; own.value = eta(st.last); }
    }
    ownBox(); paint(); table();
    msg.textContent = now ? say(now) : start;
    live(cvF, paint);
  };

  // ================================================================ 2. Нейрон желісі
  T.mlp = (root, h) => {
    const D = h.DATA, TR = D.train || [], TE = D.test || [], [gTr, gTe] = D.goal || [0.95, 0.9];
    const st = obj(h.get("mlp", null)) || {};
    st.runs = clean(st.runs, (k, r) => /^\d+\|\d(\.\d+)?$/.test(k) && [r.tr, r.te].every((x) => isNum(x) && x >= 0 && x <= 1));
    st.ok = !!st.ok;
    root.innerHTML = `<div class="fs-lab"><div><canvas class="fs-cv" width="400" height="400" role="img" aria-label="Шешім шекарасы"></canvas><div data-leg></div></div>
      <div class="fs-ctl"><p class="fs-goal">Мақсат: оқу дәлдігі ≥ ${pct0(gTr)}, тест дәлдігі ≥ ${pct0(gTe)}</p>
        <label><span>Жасырын нейрон саны</span><select name="h">${(D.h || []).map((x) => `<option value="${x}"${x === 2 ? " selected" : ""}>${x}</option>`).join("")}</select></label>
        <label><span>Оқу жылдамдығы</span><select name="lr">${(D.lrs || []).map((x) => `<option value="${x}"${x === 1 ? " selected" : ""}>${dec(x, 1)}</option>`).join("")}</select></label>
        <p class="mk-cta"><button type="button" class="btn gold" data-run>Үйрету</button></p>
        <p class="mk-big" data-st></p><p class="mk-note" data-msg aria-live="polite"></p>
        <div class="mk-tw fs-scroll" tabindex="0" role="region" aria-label="Кесте: Сенің тәжірибелерің" data-tw><table class="mk-tab fs-tab"><caption>Сенің тәжірибелерің</caption><thead><tr><th scope="col">Нейрон</th><th scope="col">η</th><th scope="col">Оқу</th><th scope="col">Тест</th></tr></thead><tbody data-runs></tbody></table></div></div></div>`;
    const cv = root.querySelector("canvas"), msg = root.querySelector("[data-msg]"), inH = root.querySelector("[name=h]"), inL = root.querySelector("[name=lr]");
    const tried = h.tries(root, "mlp", [
      ["Жасырын нейронды біреу қалдыр да, үш жылдамдықтың бәрін сына: оқу дәлдігі 70%-дан аса ма?", (x) => (D.lrs || []).every((l) => x.runs["1|" + l]), "Үшеуі де 70% берді: кедергі жылдамдықта емес, модельдің сыйымдылығында."],
      ["Оқу нүктелерінің бәрін дәл табатын, бірақ тест нүктелерінің кемінде 10%-ын шатастыратын желі тап.", (x) => x.tr > 0.9999 && x.te < 0.9001, "40 тест нүктесінің кемінде төртеуі қате шықты. Оқу бағанындағы 100% жаңа нүктелер туралы ештеңеге кепіл болмайды."],
      ["Кестеге екі желі шығар: оқу дәлдігі төменірегі тестте керісінше жеңсін.", (x) => { const r = Object.values(x.runs); return r.some((a) => r.some((b) => a.tr < b.tr - 0.001 && a.te > b.te + 0.001)); }, "Оқу бағанымен таңдасаң, тестте ұтылғанын алар едің. Бірақ 40 нүктенің біреуі-ақ 2,5%: аз айырмаға қарап асығыс қорытынды жасама."],
    ]);
    let net = null, timer = null, ep = 0;
    const init = () => {
      const H = +inH.value, rnd = mulberry32(D.seed || 7), u = () => rnd() * 2 - 1;
      const W1 = Array.from({ length: H }, () => [u(), u()]), w2 = Array.from({ length: H }, () => u());
      net = { H, W1, b1: new Array(H).fill(0), w2, b2: 0 }; ep = 0;
    };
    const fwd = (x, y) => {
      const { H, W1, b1, w2 } = net;
      let z = net.b2;
      const hid = new Array(H);
      for (let j = 0; j < H; j++) { hid[j] = Math.tanh(W1[j][0] * x + W1[j][1] * y + b1[j]); z += w2[j] * hid[j]; }
      return [1 / (1 + Math.exp(-z)), hid];
    };
    const acc = (S) => S.reduce((a, [x, y, t]) => a + ((fwd(x, y)[0] >= 0.5) === (t === 1) ? 1 : 0), 0) / (S.length || 1);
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
      net.b2 -= lr * gb2 / n; ep++;
    };
    const draw = () => {
      const { g, W, H: Hh, ink, acc: ac } = canvas(cv), N = 50, cw = W / N, ch = Hh / N, dp = window.devicePixelRatio || 1, edge = (v) => Math.round(v * dp) / dp;   // шаршылар арасында жолақ көрінбейді
      const sx = (x) => (x + 1) / 2 * (W - 14) + 7, sy = (y) => (1 - (y + 1) / 2) * (Hh - 14) + 7;   // шеттегі нүкте кесілмейді
      const ux = (p) => (p - 7) / (W - 14) * 2 - 1, uy = (p) => 1 - (p - 7) / (Hh - 14) * 2;
      g.clearRect(0, 0, W, Hh);
      for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) {
        g.fillStyle = ac; g.globalAlpha = 0.04 + 0.42 * fwd(ux((i + 0.5) * cw), uy((k + 0.5) * ch))[0]; g.fillRect(edge(i * cw), edge(k * ch), edge((i + 1) * cw) - edge(i * cw), edge((k + 1) * ch) - edge(k * ch));
      }
      g.globalAlpha = 1;
      const dot = ([x, y, t], hollow) => {
        g.beginPath(); g.arc(sx(x), sy(y), hollow ? 5 : 4, 0, 7);
        g.strokeStyle = t ? ac : ink; g.fillStyle = t ? ac : ink; g.lineWidth = 2;
        if (hollow) g.stroke(); else { g.fill(); if (t) { g.strokeStyle = "#fff"; g.lineWidth = 1; g.stroke(); } }
      };
      TR.forEach((p) => dot(p, false)); TE.forEach((p) => dot(p, true));
      root.querySelector("[data-leg]").innerHTML = dotLeg([[`border:0;background:${ac}`, "1-класс (ішкі)"], ["border:0;background:currentColor", "0-класс (сыртқы)"], ["border:2px solid currentColor", "қуыс дөңгелек: тест"], [`border:0;border-radius:2px;background:${ac};opacity:.45`, "желі «1-класс» дейтін аймақ"]]);
    };
    const table = () => {
      const ks = Object.keys(st.runs).sort((a, b) => parseFloat(a) - parseFloat(b) || a.split("|")[1] - b.split("|")[1]);
      root.querySelector("[data-tw]").hidden = !ks.length;
      root.querySelector("[data-runs]").innerHTML = ks.map((k) => { const r = st.runs[k], [Hn, lr] = k.split("|");
        return `<tr class="${r.tr >= gTr && r.te >= gTe ? "is-ok" : ""}"><td>${+Hn}</td><td>${dec(+lr, 1)}</td><td>${pct(r.tr)}</td><td>${pct(r.te)}</td></tr>`; }).join("");
    };
    const show = () => {
      draw();
      const tr = acc(TR), te = acc(TE);
      root.querySelector("[data-st]").innerHTML = `${dec(ep, 0)} дәуір: оқу <b>${pct(tr)}</b> · тест <b>${pct(te)}</b>`;
      cv.setAttribute("aria-label", `Шешім шекарасы. Жасырын нейрон саны ${net.H}, ${dec(ep, 0)} дәуір, оқу дәлдігі ${pct(tr)}, тест дәлдігі ${pct(te)}. Толы дөңгелек - оқу нүктесі, қуыс дөңгелек - тест нүктесі.`);
      return { tr, te };
    };
    // үш нейрон тұйық шекараға жетеді (s2): одан көп болып та үйренбесе, кінә сыйымдылықта емес, қадамның кеңдігінде
    const say = ({ tr, te }) => tr >= gTr && te >= gTe ? "Мақсатқа жеттің ✓" + (net.H > 3 ? " Бұдан аз нейрон да жеткілікті ме, тексеріп көр." : " Нейронды бұдан да азайтсаң не болатынын тексер.")
      : tr < gTr ? `Модель оқу нүктелерінің ${pct0(1 - tr)}-ын өзі де дұрыс ажырата алмай тұр. ` + (net.H < 3 ? "Сыйымдылығы аз: бұл - жеткіліксіз үйрену (underfitting)." : "Мұнша нейрон тұйық шекараға жетеді, демек кінә оқу жылдамдығында болуы мүмкін: дәл осы нейрон санымен кішірегін сына.")
        : `Оқу мен тесттің арасы ${dec((tr - te) * 100, 1)} пайыздық тармақ: жаңа нүктеде әлі сүрінеді.`;
    const fresh = () => {
      if (timer) cancelAnimationFrame(timer);
      timer = null; init(); show();
      msg.textContent = "Бұл әлі үйренбеген желі: салмақтары кездейсоқ, сондықтан түсті аймақ нүктелерге сай емес. «Үйрету» басып, шекараның қалай иілгенін қара.";
    };
    inH.addEventListener("change", fresh); inL.addEventListener("change", fresh);
    root.querySelector("[data-run]").addEventListener("click", () => {
      if (timer) cancelAnimationFrame(timer);
      init();
      const H = net.H, lr = +inL.value, fast = still();
      msg.textContent = "";
      const tick = () => {
        for (let i = 0; (fast || i < 50) && ep < D.epochs; i++) epoch(lr);
        const a = show();
        if (ep < D.epochs) { timer = requestAnimationFrame(tick); return; }
        timer = null;
        st.runs[H + "|" + lr] = a; st.last = [H, lr];
        if (a.tr >= gTr && a.te >= gTe) st.ok = true;
        msg.textContent = say(a);
        h.put("mlp", st); table();
        tried({ ...a, runs: st.runs });
      };
      tick();
    });
    const last = Array.isArray(st.last) && (D.h || []).includes(st.last[0]) && (D.lrs || []).includes(st.last[1]) ? st.last : null;
    if (last) { inH.value = String(last[0]); inL.value = String(last[1]); }
    fresh(); table();
    if (last) setTimeout(() => {   // бетке қайта оралғанда соңғы желі сол seed-пен қайта үйретіледі
      if (timer || ep || inH.value !== String(last[0]) || inL.value !== String(last[1])) return;
      while (ep < D.epochs) epoch(last[1]);
      msg.textContent = say(show());
    }, 60);
    live(cv, draw);
  };

  // ================================================================ 3. Attention есептегіші
  T.attn = (root, h) => {
    const D = h.DATA, tok = D.tokens || [], Q = D.q || [], K = D.k || [], V = D.v || [], qi = D.query || 0, Q0 = Q[qi] || [0, 0];
    const row = (q, temp) => {
      const s = K.map((k) => (q[0] * k[0] + q[1] * k[1]) / Math.SQRT2 / temp), m = Math.max(...s), e = s.map((x) => Math.exp(x - m)), z = e.reduce((a, b) => a + b, 0);
      const w = e.map((x) => x / z);
      return { s, w, o: [0, 1].map((d) => w.reduce((a, wj, j) => a + wj * V[j][d], 0)) };
    };
    const st = obj(h.get("attn", null)) || {};
    if (!obj(st.v)) st.v = {};
    st.ok = !!st.ok;
    const vec = (v, d) => `(${v.map((x) => dec(x, d || 1)).join("; ")})`, me = h.esc(tok[qi]);
    const ref = row(Q0, 1), side = (v) => (v < 0 ? `(${dec(v, 1)})` : dec(v, 1));
    const q0 = Array.isArray(st.q) && st.q.length === 2 && st.q.every((x) => typeof x === "number" && Math.abs(x) <= 3) ? st.q : Q0;
    const t0 = (D.temps || [1]).includes(st.temp) ? st.temp : 1;
    root.innerHTML = `<div class="mk-tw fs-scroll" tabindex="0" role="region" aria-label="Кесте: Векторлар (d = 2)"><table class="mk-tab fs-tab"><caption>Векторлар (d = 2)</caption><thead><tr><th scope="col">Токен</th><th scope="col">Q</th><th scope="col">K</th><th scope="col">V</th></tr></thead>
        <tbody>${tok.map((t, i) => `<tr><th scope="row">${h.esc(t)}</th><td>${vec(Q[i])}</td><td>${vec(K[i])}</td><td>${vec(V[i])}</td></tr>`).join("")}</tbody></table></div>
      <h3 class="ln-h">«${me}» сұранысы: қолмен есепте (0,01 дәлдікпен)</h3>
      <p class="mk-note">Бірінші ұпайдың үлгісі: (${side(Q0[0])} · ${side(K[0][0])} + ${side(Q0[1])} · ${side(K[0][1])}) / √2 ≈ ${dec(ref.s[0], 2)}. <button type="button" class="btn secondary" data-ex>Үлгіні өріске қою</button></p>
      <div class="mk-grid2"><div>${tok.map((t, j) => h.field("s" + j, "Ұпай s: " + t, "", "number")).join("")}</div>
        <div>${tok.map((t, j) => h.field("a" + j, "Салмақ a: " + t, "", "number")).join("")}</div></div>
      <p class="mk-cta"><button type="button" class="btn gold" data-check>Тексеру</button></p>
      <p class="mk-big" data-n aria-live="polite"></p>
      <div data-map hidden><h3 class="ln-h">Attention картасы</h3>
        <div class="mk-grid2 fs-ctl"><label class="mk-f"><span>Температура T</span><select name="temp">${(D.temps || [1]).map((x) => `<option value="${x}"${x === t0 ? " selected" : ""}>${dec(x, 2)}</option>`).join("")}</select></label>
          <div>${S.range("q0", `«${me}» сұранысы, 1-сан`, -3, 3, 0.5, q0[0])}${S.range("q1", `«${me}» сұранысы, 2-сан`, -3, 3, 0.5, q0[1])}
            <p class="fs-btns"><button type="button" data-q0>Кестедегі Q-ға қайту</button></p></div></div>
        <div data-heat></div><p class="mk-note" data-hm aria-live="polite"></p></div>`;
    const inp = (n) => root.querySelector(`[name="${n}"]`);
    const tried = h.tries(root, "attn", [
      ["Төрт ұпайдың бәрін қолмен есептеп, дұрыс тап. Қайсысы нөлден төмен түсті?", (x) => x.sOk === tok.length, "Теріс ұпай да салмақсыз қалмайды: softmax оны кішкентай, бірақ оң санға айналдырады."],
      [`Карта ашылған соң «${tok[qi]}» сұранысын өзгерт: енді ең көп «${tok[1]}» сөзіне қарасын.`, (x) => x.w && x.w.every((w, j) => j === 1 || w < x.w[1] - 0.001), "K мен V орнында тұр, тек сұраныс бұрылды: кімге қарау Q мен K бағыттарының жақындығына байланысты."],
      [`T мәнін 1-ден асырмай-ақ, «${tok[qi]}» төрт сөзге де тең қарайтын сұраныс тап.`, (x) => x.w && x.temp <= 1 && Math.max(...x.w) - Math.min(...x.w) < 0.01, "Нөлдік сұраныс ешкімді ажыратпайды: ұпайлар тең, сондықтан T қандай болса да әр салмақ 0,25."],
    ]);
    tok.forEach((_, j) => ["s", "a"].forEach((p) => { inp(p + j).maxLength = 12; inp(p + j).value = typeof st.v[p + j] === "string" ? st.v[p + j] : ""; }));
    // әр өрістің бағасы түспен ғана емес, сөзбен де айтылады; aria-invalid тек санға ұқсамайтын жауапқа қойылады
    const mark = (el, c, t) => {
      const box = el.closest(".mk-f"); let m = box.querySelector("small");
      if (!m) { m = document.createElement("small"); box.append(m); }
      box.classList.remove("is-ok", "is-no"); if (c) box.classList.add(c);
      m.textContent = t || ""; m.hidden = !t;
      if (t === "✗ сан емес") el.setAttribute("aria-invalid", "true"); else el.removeAttribute("aria-invalid");
    };
    let sOk = 0;
    const heat = (user) => {
      const temp = +inp("temp").value, q = [+inp("q0").value, +inp("q1").value], R = tok.map((_, i) => row(i === qi ? q : Q[i], temp)), w = R[qi].w;
      ["q0", "q1"].forEach((k, i) => { root.querySelector(`[data-o="${k}"]`).textContent = dec(q[i], 1); inp(k).setAttribute("aria-valuetext", dec(q[i], 1)); });
      root.querySelector("[data-heat]").innerHTML = `<div class="mk-tw fs-scroll" tabindex="0" role="region" aria-label="Кесте: Жол - сұраныс, баған - кімге қарайды"><table class="mk-tab fs-tab"><caption>Жол - сұраныс, баған - кімге қарайды</caption><thead><tr><th scope="col"><span class="mk-sr">Сұраныс</span></th>${tok.map((t) => `<th scope="col">${h.esc(t)}</th>`).join("")}<th scope="col">Нәтиже</th></tr></thead>
        <tbody>${tok.map((t, i) => `<tr><th scope="row">${h.esc(t)}</th>${R[i].w.map((x) => `<td style="background:color-mix(in srgb, var(--a) ${Math.round(x * 60)}%, transparent)${x > 0.5 ? ";font-weight:700" : ""}">${dec(x, 2)}</td>`).join("")}<td>${R[i].o.map((x) => dec(x, 2)).join(";<br>")}</td></tr>`).join("")}</tbody></table></div>`;
      const mx = Math.max(...w), top = tok.filter((_, j) => mx - w[j] < 0.0005);
      root.querySelector("[data-hm]").textContent = top.length === tok.length ? `«${tok[qi]}» ешкімді таңдамады: төрт салмақ тең, нәтиже V векторларының жай орташасы.`
        : `«${tok[qi]}» ең көп қарайтын сөз: ${top.map((t) => `«${t}»`).join(", ")}, салмағы ${dec(mx, 2)}. ` + (mx > 0.8 ? "Нәтиже сол сөздің V векторымен бірдей дерлік." : mx < 0.4 ? "Назар шашыраңқы: нәтиже бірнеше V векторының қоспасы." : "Қалған сөздердің V векторлары да нәтижеге аздап қосылды.");
      if (user) { st.temp = temp; st.q = q; h.put("attn", st); }
      tried({ sOk, w, temp });
    };
    const check = (save) => {
      let ok = 0, n = 0, bad = 0, aNo = 0, sNo = 0;
      sOk = 0;
      tok.forEach((_, j) => {
        [["s", ref.s[j]], ["a", ref.w[j]]].forEach(([p, want]) => {
          const el = inp(p + j), v = num(el.value);
          st.v[p + j] = el.value;
          if (el.value.trim() === "") { mark(el); return; }
          n++;
          const good = v !== null && Math.abs(v - want) <= 0.0101;
          if (good) { ok++; if (p === "s") sOk++; } else if (v === null) bad++; else if (p === "s") sNo++; else aNo++;
          mark(el, good ? "is-ok" : "is-no", good ? "✓ дұрыс" : v === null ? "✗ сан емес" : "✗ қайта есепте");
        });
      });
      const all = ok === tok.length * 2;
      if (all) st.ok = true;
      const tip = all ? "Attention-ды қолмен есептедің ✓" : bad ? "Санға ұқсамайтын жауап бар: цифр, бір үтір не нүкте және керек болса минус қана жаз." : sNo ? "Ұпайды қайта қара: q мен k векторларын мүшелеп көбейтіп қос, сосын √2-ге бөл. Теріс белгіні ұмытпа."
        : aNo && sOk < tok.length ? "Салмақ төрт ұпайға бірге тәуелді: алдымен ұпайларды түгел тап." : aNo ? "Ұпайлар дұрыс. Салмақта softmax-ты қара: әр e дәрежесін төртеуінің қосындысына бөл." : "Жазғаның дұрыс, енді қалған өрістерді толтыр.";
      root.querySelector("[data-n]").innerHTML = n ? `Дұрыс: <b>${ok} / ${tok.length * 2}</b>. ${tip}` : save ? "Әзірге бәрі бос: ең болмаса бір ұпай жаз." : "";
      root.querySelector("[data-map]").hidden = !st.ok;
      if (st.ok) heat(); else tried({ sOk });
      if (save) h.put("attn", st);
    };
    root.querySelector("[data-ex]").addEventListener("click", () => { inp("s0").value = dec(ref.s[0], 2); check(true); });
    root.querySelector("[data-check]").addEventListener("click", () => check(true));
    root.querySelectorAll('[name^="s"], [name^="a"]').forEach((e) => {
      e.addEventListener("input", () => mark(e));   // ескі баға жаңа санға қарап тұрмасын
      e.addEventListener("keydown", (k) => { if (k.key === "Enter") { k.preventDefault(); root.querySelector("[data-check]").click(); } });
    });
    inp("temp").addEventListener("change", () => heat(true));
    ["q0", "q1"].forEach((k) => inp(k).addEventListener("input", () => heat(true)));
    root.querySelector("[data-q0]").addEventListener("click", () => { inp("q0").value = Q0[0]; inp("q1").value = Q0[1]; heat(true); });
    check(false);
  };

  // ================================================================ 4. Талап тексерушісі және ғылыми жазба
  T.claims = (root, h) => {
    const D = h.DATA, models = D.models || [], claims = D.claims || [], opts = D.opts || [], note = D.note || [], min = D.min || 12;
    const st = obj(h.get("claims", null)) || {};
    if (!obj(st.ans)) st.ans = {};
    if (!obj(st.note)) st.note = {};
    const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length, span = (a) => Math.max(...a) - Math.min(...a);
    const M = Object.fromEntries(models.map(([id, , r]) => [id, r])), A = M.A || [0], B = M.B || [0], C = M.C || [0];
    root.innerHTML = `<div class="mk-tw fs-scroll" tabindex="0" role="region" aria-label="Кесте: Тәжірибе: тест дәлдігі, % (ойдан алынған)"><table class="mk-tab fs-tab"><caption>Тәжірибе: тест дәлдігі, % (ойдан алынған)</caption>
        <thead><tr><th scope="col">Модель</th><th scope="col">Seed 1</th><th scope="col">Seed 2</th><th scope="col">Seed 3</th><th scope="col">Орташа</th><th scope="col">Аралық</th></tr></thead>
        <tbody>${models.map(([id, name, r]) => `<tr><th scope="row">${h.esc(id)}<br><small>${h.esc(name)}</small></th>${r.map((x) => `<td>${dec(x, 1)}</td>`).join("")}<td><b>${dec(mean(r), 1)}</b></td><td>${dec(span(r), 1)}</td></tr>`).join("")}</tbody></table></div>
      <p class="mk-note">Аралық - ең үлкен seed пен ең кіші seed-тің айырмасы, пайыздық тармақпен.</p>
      <h3 class="ln-h">Ойша тәжірибе: B-ға төртінші seed қосылса</h3>
      <div class="fx-in">${h.field("s4", "B, seed 4: тест дәлдігі, %", "87,5", "number")}</div><p class="mk-note" data-s4 aria-live="polite"></p>
      <h3 class="ln-h">Алты талап: қайсысын дерек қолдайды?</h3>
      <ol class="fx-tasks">${claims.map((c, i) => `<li data-i="${i}"><p>«${h.esc(c.t)}»</p>
        <label class="mk-f"><span>${i + 1}-талаптың бағасы</span><select name="c${i}"><option value="">Таңда...</option>${opts.map(([v, t]) => `<option value="${v}">${h.esc(t)}</option>`).join("")}</select></label>
        <span class="fx-r" data-r aria-live="polite"></span></li>`).join("")}</ol>
      <h3 class="ln-h">Ғылыми жазба</h3>
      <details class="mk-note"><summary>Үлгі: басқа зерттеудің жазбасы</summary><ul class="mk-tips"><li><b>Гипотеза.</b> Бұршақты күн сайын суарса, екі күнде бір суарғаннан биік өседі деп күттім.</li><li><b>Әдіс.</b> Екі топқа он бұршақтан бөлдім, топырағы мен жарығы бірдей, бойын үш апта бойы сызғышпен өлшедім.</li>
        <li><b>Нәтиже.</b> Күн сайынғы топтың орташа бойы 21 см (17-24), екіншісінікі 20 см (15-25): аралықтары қабаттасып жатыр.</li><li><b>Шектеу.</b> Бір сорт пен бір терезе ғана болды, қысқы жарықта бәлкім басқаша шығар: келесіде отыз бұршақ егемін.</li></ul></details>
      ${note.map(([k, q]) => `<label class="mk-f"><span>${h.esc(q)}</span><textarea name="${h.esc(k)}" rows="3" maxlength="2000"></textarea><small data-w="${h.esc(k)}"></small></label>`).join("")}
      <p class="mk-cta"><button type="button" class="btn gold" data-check>Тексеру</button> <button type="button" class="btn secondary" data-copy>Жазбаны көшіру</button></p>
      <p class="mk-big" data-n aria-live="polite"></p>`;
    const sel = (i) => root.querySelector(`[name=c${i}]`), area = (k) => root.querySelector(`textarea[name="${k}"]`), s4 = root.querySelector("[name=s4]");
    const tried = h.tries(root, "claims", [
      ["Ойша тәжірибеде B-ға төртінші seed қос: орташасы C моделінің орташасынан асып кетсін.", (x) => x.b !== null && x.b > mean(C) + 1e-9, "Бір ғана жаңа өлшем C мен B-ның орнын ауыстырып жіберді."],
      ["Енді B-ның орташасын A-дан төмен түсіретін төртінші seed тап. Ол қаншалықты нашар болуы керек?", (x) => x.b !== null && x.b < mean(A) - 1e-9, "Ол үшін 66,8-ден де төмен сан керек екен: B-ның қалған seed-терінің ең нашарынан да 17 тармақтан астам кем."],
      ["«Нәтиже» бөлігіне B туралы жаз: орташа мәні қанша, ең кіші және ең үлкен seed-і қанша екені көрінсін.", (x) => {
        const v = (x.note.result || "").replace(/(\d)\.(?=\d)/g, "$1,"), has = (n) => new RegExp(`(?<![\\d,])${dec(n, 1).replace(/,0$/, "(?:,0)?")}(?!,?\\d)`).test(v);
        return h.words(v) >= min && /(?<!\p{L})[BbВ](?!\p{L})/u.test(v) && /орта/i.test(v) && [mean(B), Math.min(...B), Math.max(...B)].every(has);
      }, "Үш сан қатар тұрса, оқырман 87,9-ды жалғыз көргендей алданбайды."],
    ]);
    if (typeof st.s4 === "string") s4.value = st.s4;
    s4.maxLength = 12;
    claims.forEach((_, i) => { sel(i).value = st.ans[i] || ""; });
    note.forEach(([k]) => { area(k).value = typeof st.note[k] === "string" ? st.note[k] : ""; });
    const texts = () => Object.fromEntries(note.map(([k]) => [k, area(k).value.trim()]));
    let b4 = null;
    const two = (x) => dec(x, 3).replace(/0{1,2}$/, "");   // төрт санның орташасы дәл жазылады: 86,425
    const extra = () => {
      const raw = s4.value.trim(), x = num(raw.replace("%", "")), good = x !== null && x >= 0 && x <= 100;
      const line = (r) => `B-ның орташасы ${two(mean(r))}, аралығы ${two(span(r))}. Салыстыр: A-ның орташасы ${two(mean(A))}, C-нің орташасы ${two(mean(C))}.`;
      s4.setAttribute("aria-invalid", String(!!raw && !good));
      b4 = good ? mean([...B, x]) : null;
      root.querySelector("[data-s4]").textContent = !raw ? `Әзірге үш seed: ${line(B)} Төртінші санды өзің ойлап жаз да, не өзгергенін қара.`
        : !good ? `Дәлдік 0 мен 100 аралығындағы сан болсын. Әзірге үш seed есепте: ${line(B)}`
          : `Төрт seed: ${line([...B, x])} ${Math.abs(b4 - mean(B)) < 0.005 ? "Бұл өлшем орташаны іс жүзінде өзгертпеді." : `Бір өлшем орташаны ${two(Math.abs(b4 - mean(B)))} тармаққа ${b4 < mean(B) ? "төмендетті" : "көтерді"}.`}`;
    };
    const count = () => {
      let full = true;
      note.forEach(([k]) => {
        const w = h.words(area(k).value);
        root.querySelector(`[data-w="${k}"]`).textContent = w >= min ? `✓ ${w} сөз` : `${w} сөз, кемінде ${min}`;
        if (w < min) full = false;
      });
      return full;
    };
    const mark = (i) => {
      const c = claims[i], v = sel(i).value, li = root.querySelector(`li[data-i="${i}"]`), r = li.querySelector("[data-r]");
      li.classList.remove("is-ok", "is-no");
      if (!v) { r.textContent = ""; return 0; }
      const ok = v === c.a;
      li.classList.add(ok ? "is-ok" : "is-no");
      r.textContent = (ok ? "✓ " : "✗ ") + c.why;
      return ok ? 1 : 0;
    };
    const save = () => { st.note = texts(); st.s4 = s4.value; h.put("claims", st); };
    const check = (user) => {
      let right = 0, n = 0;
      claims.forEach((_, i) => { st.ans[i] = sel(i).value; if (st.ans[i]) n++; right += mark(i); });
      const full = count(), ok = right >= claims.length - 1 && full, short = note.filter(([k]) => h.words(area(k).value) < min).length;
      root.querySelector("[data-n]").innerHTML = n || user ? `Талап: <b>${right} / ${claims.length}</b> · жазба ${full ? "толық ✓" : "толық емес"}. `
        + (ok ? "Зерттеу жобасы дайын ✓" : right < claims.length - 1 ? n < claims.length ? "Баға берілмеген талап қалды: кестеден тиісті қатарды тап." : "Қызыл белгіленген талаптың түсіндірмесін оқып, бағаңды қайта қара." : `Жазбаның ${short} бөлігінде сөз аз.`) : "";
      if (user) { st.right = right; st.ok = !!st.ok || ok; save(); }
    };
    root.querySelector("[data-check]").addEventListener("click", () => check(true));
    claims.forEach((_, i) => sel(i).addEventListener("change", () => {   // жаңа таңдаудың жанында ескі түсіндірме қалмасын
      const li = root.querySelector(`li[data-i="${i}"]`); li.classList.remove("is-ok", "is-no"); li.querySelector("[data-r]").textContent = "";
    }));
    root.addEventListener("input", (e) => {
      if (e.target === s4) extra(); else if (e.target.tagName !== "TEXTAREA") return;
      count(); save(); tried({ b: b4, note: st.note });
    });
    h.copyBtn(root.querySelector("[data-copy]"), () => note.map(([k, q]) => `${q}\n${area(k).value.trim()}`).join("\n\n"));
    extra(); check(false);
  };

  // ================================================================ 2-модуль (agi_m2.py): биграмма және артық үйрену
  T.bigram = (root, h) => {
    const C = h.DATA.corpus || [], BOS = "<s>", EOS = "</s>";
    const big = new Map(), uni = new Map(), inc = (m, k) => m.set(k, (m.get(k) || 0) + 1);
    C.forEach((s) => { const t = [BOS, ...s.split(" "), EOS]; for (let i = 1; i < t.length; i++) { inc(big, t[i - 1] + "|" + t[i]); inc(uni, t[i - 1]); } });
    // сөздік Python-дағыдай код нүктесі бойынша сұрыпталады (тең жағдайдағы ашкөз таңдау сол ретке тәуелді)
    const V = [...new Set(C.join(" ").split(" ")).add(EOS)].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    const c2 = (a, b) => big.get(a + "|" + b) || 0, c1 = (a) => uni.get(a) || 0;
    const P = (a, b, lap) => lap ? (c2(a, b) + 1) / (c1(a) + V.length) : c1(a) ? c2(a, b) / c1(a) : 0;
    const st = obj(h.get("bigram", null)) || {};
    let ctx = typeof st.ctx === "string" && (st.ctx === BOS || V.includes(st.ctx)) && st.ctx !== EOS ? st.ctx : "робот", lap = st.lap === true;
    root.innerHTML = `<div class="fs-lab"><div>
        <label class="mk-f"><span>Контекст (алдыңғы сөз)</span><select data-ctx>${[BOS, ...V.filter((w) => w !== EOS)].map((w) => `<option value="${h.esc(w)}">${h.esc(w)}</option>`).join("")}</select></label>
        <div class="fs-btns" role="group" aria-label="Бағалау"><button type="button" data-m="0">MLE</button><button type="button" data-m="1">Лаплас (+1)</button></div>
        <div class="mk-tw fs-scroll" tabindex="0" role="region" aria-label="Кесте: келесі сөздің ықтималдығы"><table class="mk-tab fs-tab"><caption data-cap></caption><thead><tr><th scope="col">Келесі сөз</th><th scope="col">Саны</th><th scope="col">Ықтималдық</th></tr></thead><tbody data-tb></tbody></table></div>
      </div><div class="fs-ctl">
        <label class="mk-f"><span>Сөйлем</span><input data-s type="text" autocomplete="off" maxlength="120" value="${h.esc(typeof st.sent === "string" ? st.sent.slice(0, 120) : h.DATA.test || "")}"></label>
        <ul class="fs-kv" data-kv aria-live="polite"></ul><p class="mk-note" data-say aria-live="polite"></p>
        <p class="fs-btns"><button type="button" data-g="0">Ашкөз генерация</button><button type="button" data-g="1">Кездейсоқ генерация</button></p>
        <p class="mk-note" data-gen aria-live="polite"></p></div></div>
      <h3>Миссия: бес тапсырма</h3><div data-tasks></div>`;
    const sel = root.querySelector("[data-ctx]"), inp = root.querySelector("[data-s]");
    const tried = h.tries(root, "bigram", [
      ["MLE-де ықтималдығы 1 болып тұрған, бірақ Лапласта 0,2-ден төмен түсетін жалғасы бар контекст тап.", (x) => x.lap && V.some((w) => P(x.ctx, w, false) > 0.999 && P(x.ctx, w, true) < 0.2), "Ол жұп корпуста бір-ақ рет кездескен. Дерек аз болған сайын тегістеу бағаны қаттырақ түсіреді."],
      ["Лапласқа ауысқанда нашарлайтын сөйлем жаз: перплексиясы MLE-дегіден кемінде екі есе үлкен болсын.", (x) => x.lap && isFinite(x.pp[0]) && x.pp[1] >= 2 * x.pp[0], "Тегістеу ықтималдықты көрген жұптан алып, көрмегенге береді: таныс сөйлемге модель көбірек таң қалады."],
      ["Корпустағы сөздерден ғана кемінде үш сөзді сөйлем құр: Лапласта перплексиясы 11-ден асып кетсін.", (x) => x.lap && x.len >= 3 && x.known && x.pp[1] > V.length, "Сөздікте 11 белгі бар: теңдей кездейсоқ болжам дәл 11 берер еді. Модель мұнда одан да қатты жаңылды."],
    ]);
    const steps = (t, l) => t.slice(1).map((w, i) => P(t[i], w, l));
    const perp = (ps) => Math.min(...ps) > 0 ? Math.exp(-ps.reduce((a, p) => a + Math.log(p), 0) / ps.length) : Infinity;
    // «Робот жолды көреді.» - бас әріп пен тыныс белгісі корпустағы сөзді бөтен етпесін
    const read = () => [BOS, ...(inp.value.toLowerCase().match(/[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*/gu) || []), EOS];
    const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹", tiny = (p) => { const [m, e] = p.toExponential(2).split("e"); return `${m.replace(".", ",")} · 10⁻${String(Math.abs(+e)).split("").map((c) => SUP[+c]).join("")}`; };
    sel.value = ctx;
    const save = () => h.put("bigram", Object.assign(h.get("bigram", {}) || {}, { ctx, lap, sent: inp.value.slice(0, 120) }));
    const table = () => {
      root.querySelectorAll("[data-m]").forEach((b) => b.setAttribute("aria-pressed", String((b.dataset.m === "1") === lap)));
      root.querySelector("[data-cap]").textContent = `P(келесі | ${ctx}), ${lap ? "Лаплас" : "MLE"}: c(${ctx}) = ${c1(ctx)}, V = ${V.length}`;
      root.querySelector("[data-tb]").innerHTML = V.map((w) => [w, c2(ctx, w), P(ctx, w, lap)]).sort((a, b) => b[2] - a[2])
        .map(([w, c, p]) => `<tr><td>${h.esc(w)}</td><td>${c}</td><td>${dec(p, 3)}</td></tr>`).join("");
    };
    const sent = () => {
      const t = read(), kv = root.querySelector("[data-kv]"), say = root.querySelector("[data-say]");
      if (t.length < 3) { kv.innerHTML = "<li><small>Сөйлем</small><b>бос</b></li>"; say.textContent = "Корпустың сөздерінен сөйлем жаз: мысалы, робот жолды табады."; return; }
      const ps = steps(t, lap), pp = perp(ps), prod = ps.reduce((a, b) => a * b, 1), out = [...new Set(t.slice(1).filter((w) => !V.includes(w)))];
      kv.innerHTML = [["Қадамдар", ps.map((p) => dec(p, 3)).join("\u00a0· ")], ["Сөйлемнің ықтималдығы", prod === 0 ? "0" : prod < 0.001 ? tiny(prod) : dec(prod, 4)],
        ["Перплексия", isFinite(pp) ? dec(pp, 2) : "∞ (бір қадам нөл)"]].concat(out.length ? [["Сөздікте жоқ", out.map(h.esc).join(", ")]] : [])
        .map(([a, b]) => `<li><small>${a}</small><b style="overflow-wrap:anywhere">${b}</b></li>`).join("");
      const z = ps.findIndex((p) => p === 0);
      say.textContent = z >= 0 ? (z === 0 ? `Корпуста «${t[1]}» сөзінен басталатын сөйлем жоқ.` : t[z + 1] === EOS ? `Корпуста «${t[z]}» сөзімен біткен сөйлем жоқ.` : `Модель «${t[z]} ${t[z + 1]}» жұбын корпустан таппады.`) + ` Бір қадам нөл болса, бүкіл көбейтінді де нөл.`
        : `Модель әр қадамда шамамен ${dec(pp, 1)} тең нұсқаның бірін таңдағандай қиналды. ` + (pp > V.length ? `Бұл ${V.length} белгінің арасынан көзжұмбай таңдағаннан да нашар.` : pp < 2.5 ? "Сөйлемдегі жұптардың бәрі оған таныс." : lap ? pp < 5.2 ? "Тегістеу кезінде таныс сөйлемнің өзі осыған жақын шығады: MLE-мен салыстыр." : "Тегістеу сөйлемді «мүмкін» деп қалдырды, бірақ модель оған анық таң қалады." : "Сөйлем оған жартылай ғана таныс.");
      if (out.length) say.textContent += " Сөздікте жоқ сөзі бар сөйлемнің бағасына сенуге болмайды.";
    };
    const now = () => { const t = read(); tried({ ctx, lap, len: t.length - 2, pp: t.length < 3 ? [NaN, NaN] : [perp(steps(t, false)), perp(steps(t, true))], known: t.length > 2 && t.every((w) => w === BOS || V.includes(w)) }); };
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
    sel.addEventListener("change", () => { ctx = sel.value; table(); save(); now(); });
    root.querySelectorAll("[data-m]").forEach((b) => b.addEventListener("click", () => { lap = b.dataset.m === "1"; table(); sent(); save(); now(); }));
    inp.addEventListener("input", () => { sent(); save(); now(); });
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
    const st = obj(h.get("fit", null)) || {};
    let d = Number.isInteger(st.d) && st.d >= 0 && st.d <= MX ? st.d : 1;
    const seen = new Set(Array.isArray(st.seen) ? st.seen.filter((x) => Number.isInteger(x) && x >= 0 && x <= MX) : []);
    let ask = false, opened = Number.isInteger(st.opened) && st.opened >= 0 && st.opened <= MX ? st.opened : null;
    const X0 = typeof st.x === "number" && Math.abs(st.x) <= 1 ? st.x : 0, lo = Math.min(...TR.map((p) => p[0])), hi = Math.max(...TR.map((p) => p[0]));
    root.innerHTML = `<div class="fs-lab"><div><div data-chart></div><div data-leg></div>
        <div class="fs-ctl">${S.range("x", "Болжам нүктесі x", -1, 1, 0.01, X0)}<p class="mk-note" data-px aria-live="polite"></p></div></div><div class="fs-ctl">
        <div class="fs-btns" role="group" aria-label="Көпмүшенің дәрежесі">${W.map((_, i) => `<button type="button" data-d="${i}">${i}</button>`).join("")}</div>
        <div class="mk-tw fs-scroll" tabindex="0" role="region" aria-label="Кесте: Орташа квадраттық қате (MSE)"><table class="mk-tab fs-tab"><caption>Орташа квадраттық қате (MSE)</caption><thead><tr><th scope="col">Дәреже</th><th scope="col">Оқу</th><th scope="col">Тексеру</th><th scope="col">Тест</th></tr></thead><tbody data-tb></tbody></table></div>
        <p class="mk-note" data-say aria-live="polite"></p><p class="fs-btns"><button type="button" data-open>Тест жиынын ашу</button><button type="button" data-again hidden>Басынан бастау</button></p><p class="mk-note" data-note aria-live="polite"></p></div></div>
      <h3>Миссия: төрт тапсырма</h3><div data-tasks></div>`;
    const save = () => h.put("fit", Object.assign(h.get("fit", {}) || {}, { d, seen: [...seen].sort((a, b) => a - b), opened, x: +rx.value }));
    const rx = root.querySelector("[name=x]"), E = W.map((w) => [mse(w, TR), mse(w, VA)]);
    const tried = h.tries(root, "fit", [
      ["9-дәрежені таңда да, x-ті қуыс дөңгелек (тексеру нүктесі) тұрған жерге қой: қисық оған жақын өтсін, айырмасы 0,3-тен аспасын.", (x) => x.d === MX && VA.some(([a, y]) => Math.abs(a - x.x) < 0.0151 && Math.abs(ev(W[MX], a) - y) <= 0.3), "Тоғыз тексеру нүктесінің екеуінде ғана осылай сәті түседі. Модель бір сәтті нүктемен емес, барлық нүктенің орташа қатесімен бағаланады."],
      ["Кестеге көрші екі дәреже шығар: оқу қателерінің айырмасы 0,001-ден аз, ал тексеру қателерінің айырмасы 10-нан көп болсын.", (x) => x.pair((a, b) => Math.abs(a[0] - b[0]) < 0.001 && Math.abs(a[1] - b[1]) > 10), "Оқу бағанына қарасаң, екеуі егіз. Бұрын көрмеген нүктелерде олар мүлде бөлек модель болып шықты."],
      ["x-ті жылжытып, 3- және 9-дәреженің болжамы 100-ден көп алшақтайтын жерді тап.", (x) => Math.abs(ev(W[3], x.x) - ev(W[MX], x.x)) > 100, "Оқу нүктелері −0,65 пен 0,76 аралығында ғана. Одан тыс жерде 9-дәрежелі қисықты ұстап тұрған ештеңе жоқ."],
    ]);
    const now = () => tried({ d, x: +rx.value, pair: (f) => [...seen].some((k) => seen.has(k - 1) && f(E[k - 1], E[k])) });
    // дәл сол x-те үш модель не дейді: шеттегі «ұшып кету» графикте кесіледі, санда көрінеді
    const point = () => {
      const x = +rx.value, big = (v) => dec(v, Math.abs(v) >= 100 ? 0 : 2);
      root.querySelector('[data-o="x"]').textContent = dec(x, 2); rx.setAttribute("aria-valuetext", dec(x, 2));
      root.querySelector("[data-px]").textContent = [...new Set([1, 3, MX, d])].sort((a, b) => a - b).map((k) => `${k}-дәреже: ŷ = ${big(ev(W[k], x))}`).join("; ") + ". "
        + VA.filter(([a]) => Math.abs(a - x) < 0.0051).map(([, y]) => `Осы жердегі тексеру нүктесі: y = ${dec(y, 2)}. `).join("")
        + (x < lo - 1e-9 || x > hi + 1e-9 ? "Бұл жерде оқу нүктесі жоқ: модель көрмеген аймаққа болжам айтып тұр." : "Бұл жер оқу нүктелерінің арасында.");
    };
    const draw = () => {
      seen.add(d);
      root.querySelectorAll("[data-d]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.d === d)));
      // графиктен шыққан бөлігі сызылмайды: әйтпесе қисық шетінде −2 не 2 болып түзеліп қалғандай көрінер еді
      const runs = [[]], edge = (a, b, y) => [a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]), y], cap = (v) => Math.max(-2, Math.min(2, v));
      let pv = null;
      for (let k = 0; k <= 400; k++) {
        const x = -1 + k / 200, p = [x, ev(W[d], x)], inn = Math.abs(p[1]) <= 2, was = pv && Math.abs(pv[1]) <= 2;
        if (inn) { if (pv && !was) runs.push([edge(pv, p, cap(pv[1]))]); runs[runs.length - 1].push(p); }
        else if (was) runs[runs.length - 1].push(edge(pv, p, cap(p[1])));
        pv = p;
      }
      const px = +rx.value, ser = [{ d: [[px, -2], [px, 2]], cls: "ref" }, ...runs.filter((q) => q.length > 1).map((q) => ({ d: q, cls: "a" })), { d: TR, cls: "a", dots: true }, { d: VA, cls: "c", dots: true }];
      if (opened !== null) ser.push({ d: TE, cls: "b", dots: true });
      root.querySelector("[data-chart]").innerHTML = S.chart(ser, { x0: -1, x1: 1, y0: -2, y1: 2, fx: (v) => dec(v, 1), fy: (v) => dec(v, 1) },
        `${d}-дәрежелі көпмүше және нүктелер`);
      root.querySelector("[data-leg]").innerHTML = S.legend([["a", `${d}-дәрежелі көпмүше`], ["ref", "болжам нүктесі x"], ["a", "оқу нүктелері", "dot"], ["c", "тексеру нүктелері", "dot"]].concat(opened !== null ? [["b", "тест нүктелері", "dot"]] : []));
      root.querySelector("[data-tb]").innerHTML = [...seen].sort((a, b) => a - b).map((k) => `<tr${k === d ? ' class="on"' : ""}><td>${k}</td><td>${dec(E[k][0], 3)}</td>` +
        `<td>${dec(E[k][1], 3)}</td><td>${opened === k ? dec(mse(W[k], TE), 3) : "жабық"}</td></tr>`).join("");
      const bo = root.querySelector("[data-open]");
      bo.disabled = opened !== null; bo.textContent = ask ? `Иә, ${d}-дәреже үшін ашу` : "Тест жиынын ашу";
      root.querySelector("[data-again]").hidden = opened === null;
      const worse = opened !== null && E.some((e) => e[1] < E[opened][1]);
      root.querySelector("[data-note]").textContent = ask ? `Тест жиыны бір-ақ рет ашылады. Қазір ${d}-дәреже таңдалып тұр, кестеде ${seen.size} / ${MX + 1} дәреже бар. Таңдауың осы болса, тағы бір бас.`
        : worse ? `Тест жиыны ${opened}-дәреже үшін ашылды, бірақ тексеру қатесі одан аз дәреже бар. Нағыз зерттеуде тест екінші рет ашылмайды, ал зертханада «Басынан бастау» батырмасын басуға болады.`
        : opened !== null ? `Тест жиыны ${opened}-дәреже үшін бір рет ашылды. Енді дәрежені өзгерту тестке қарап таңдау болар еді.`
        : seen.size < MX + 1 ? `Кестеде ${seen.size} / ${MX + 1} дәреже. Тест жиыны жабық: дәрежені тексеру қатесі бойынша таңдап, сосын аш.` : "Барлық дәреже кестеде. Енді тексеру қатесі ең аз дәрежені таңда да, тестті аш.";
      const [e0, e1] = E[d], k = e1 / e0;
      root.querySelector("[data-say]").textContent = `${d}-дәреже: ` + (e0 > 0.3 ? "оқу нүктелерінің өзіне де жуымайды, модель тым қарапайым." : k > 5 ? `тексеру қатесі оқу қатесінен ${k >= 100 ? dec(k, 0) : dec(k, 1)} есе үлкен, көрмеген нүктелерде қатты адасады.` : k > 2.5 ? `оқу қатесі аз, ал тексеру қатесі одан ${dec(k, 1)} есе үлкен.` : "оқу мен тексеру қателері бір-біріне жақын.");
      point(); save(); now();
    };
    rx.addEventListener("input", draw);
    root.querySelectorAll("[data-d]").forEach((b) => b.addEventListener("click", () => { d = +b.dataset.d; ask = false; draw(); }));
    root.querySelector("[data-open]").addEventListener("click", () => { if (opened !== null) return; if (ask) opened = d; ask = !ask; draw(); if (opened !== null) root.querySelector("[data-again]").focus(); });   // өшірілген батырмада фокус жоғалмасын
    root.querySelector("[data-again]").addEventListener("click", () => { seen.clear(); opened = null; ask = false; d = 1; draw(); root.querySelector('[data-d="1"]').focus(); });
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
    const sv = obj((obj(h.get("value", null)) || {}).v) || {};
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
    // барлық әрекет тең болса, жебе салынбайды: робот бұл торда әлі ештеңе білмейді
    const best = (k) => { let b = "", bq = -Infinity, w = Infinity; ACTS.forEach(([a]) => { const x = q(V, k, a); if (x > bq + 1e-9) { bq = x; b = a; } w = Math.min(w, x); }); return bq - w > 1e-9 ? b : ""; };
    const F = [["g", "Жеңілдік γ", 0.1, 0.99, 0.01, ""], ["slip", "Тайғанау", 0, 0.5, 0.05, ""], ["r", "Әр қадамның сыйақысы", -3, 1, 0.1, ""]];
    const at = (n) => S0.find((k) => name(k) === n), done = () => d !== null && d < tol, base = (k) => Math.abs(v[k] - { g: G.gamma, slip: G.slip, r: G.r }[k]) < 1e-9;
    root.innerHTML = `<div class="fs-lab"><div><div class="mk-tw fs-scroll" tabindex="0" role="region" aria-label="Кесте: Мән V(s) және ең жақсы әрекет"><table class="mk-tab fs-tab"><caption>Мән V(s) және ең жақсы әрекет</caption><thead><tr><th scope="col"><span class="mk-sr">Қатар</span></th>` +
      Array.from({ length: Wd }, (_, x) => `<th scope="col">${x + 1}</th>`).join("") + `</tr></thead><tbody data-grid></tbody></table></div>
        <p class="mk-note">C1 - старт, A4 - станция (+10), B4 - баспалдақ (−10), B2 - бағана. <span data-slip></span></p><p class="mk-note" data-say aria-live="polite"></p></div>
      <div class="fs-ctl">${F.map(([k, t, a, b, s2, u]) => S.range(k, t, a, b, s2, v[k], u)).join("")}
        <p class="fs-btns"><button type="button" data-one>Бір итерация</button><button type="button" data-all>Жинақталғанша</button><button type="button" data-zero>Нөлден</button></p>
        <p class="fs-btns"><button type="button" data-base>Бастапқы параметрлер</button></p><ul class="fs-kv" data-kv aria-live="polite"></ul></div></div>
      <h3>Зертхана: алты тапсырма</h3><div data-tasks></div>`;
    const ins = [...root.querySelectorAll("input[type=range]")];
    const tried = h.tries(root, "value", [
      ["Тек γ-ны кеміт: есеп жинақталғанда V(C1) 0,05-тен төмен түссін, яғни станция старттан «көрінбей» қалсын.", (x) => x.done && base("slip") && base("r") && v.g < G.gamma && x.V[start] < 0.05, "Әр қадам сыйлықты γ есе азайтады: γ = 0,4 болса, бес қадамнан кейін 10-нан 0,1 ғана қалады, тайғанау оны тағы кемітеді."],
      ["Қадам сыйақысы −1 болғанда C2 торындағы жебе оңға қарайды. Айыппұлды өзгертпей, тайғанау мен γ-ны баптап, жебені солға бұр.", (x) => x.done && Math.abs(v.r + 1) < 1e-9 && x.pi(at("C2")) === "L", "Еден тайғақ болса, баспалдақтың жанынан өту қауіпті. γ 1-ге жақын болса, робот алыстағыны да ескереді: сонда ұзақ жолдың айыппұлын төлеген тиімді."],
      ["Сыйақы мен γ-ны сәтсіз қой: робот станцияның іргесіндегі A3-тен де оған қарай жүргісі келмесін.", (x) => x.done && x.pi(at("A3")) !== "R" && x.pi(at("A3")) !== "", "Әр қадамға ұпай берсең, роботқа мақсатқа жетпей жүре берген тиімді: ол ниетіңді емес, жазған сыйақыңды орындайды."],
    ]);
    const say = () => {
      const p = Math.round((1 - v.slip) * 100), a3 = best(at("A3"));
      root.querySelector("[data-slip]").textContent = v.slip > 0 ? `Робот таңдаған бағытына ${p}% ықтималдықпен жүреді, екі бүйірдің әрқайсысына ${dec(v.slip * 50, 1).replace(/,0$/, "")}% ықтималдықпен таяды.` : "Еден тайғақ емес: робот әрқашан таңдаған бағытына жүреді.";
      root.querySelector("[data-say]").textContent = !it ? "Әзірге барлық мән 0: робот ештеңе білмейді. «Бір итерация» басып, станцияның +10-ы көрші торларға қалай тарайтынын бақыла."
        : !done() ? it >= 1000 ? "1 000 итерация өтті, мәндер әлі өзгеріп тұр." : V[start] === 0 ? "Станцияның хабары әлі старт торына жетпеді: тағы итерация керек." : "Мәндер әлі өзгеріп жатыр: тағы итерация бас не «Жинақталғанша» жібер."
          : a3 && a3 !== "R" ? "Жинақталды, бірақ робот станцияға барғысы келмейді: жүре берген оған тиімдірек."
            : `Жинақталды. Старттан қарағанда алдағы сыйақылардың құны орта есеппен ${dec(V[start], 2)}. ` + (V[start] < 0 ? "Мән теріс: жолдың айыппұлы сыйлықтан қымбатқа түседі." : V[start] < 0.5 ? v.r < 0 ? "Бұл нөлге жақын: сыйлықтың бәрі дерлік жолдың айыппұлына кетті." : "Бұл нөлге жақын: станцияның +10-ы мұндай қашықтықтан әрең сезіледі." : "Жебелер - осы мәндерден шыққан саясат.");
    };
    const draw = () => {
      let rows = "";
      for (let y = 0; y < Ht; y++) {
        rows += `<tr><th scope="row">${"ABC"[y]}</th>`;
        for (let x = 0; x < Wd; x++) {
          const k = x + "," + y;
          if (k === wall) rows += "<td>бағана</td>";
          else if (k in term) rows += `<td><b>${term[k] > 0 ? "+" : "−"}${Math.abs(term[k])}</b></td>`;
          else rows += `<td>${k === start ? "<b>" : ""}${dec(V[k], 2)}${k === start ? "</b>" : ""}${it && best(k) ? " " + ARR[best(k)] : ""}</td>`;
        }
        rows += "</tr>";
      }
      root.querySelector("[data-grid]").innerHTML = rows;
      root.querySelector("[data-kv]").innerHTML = kvs([["Итерация", dec(it, 0)], ["Ең үлкен өзгеріс", d === null ? "-" : dec(d, d < 0.01 ? 6 : 4)],
        ["V(C1)", dec(V[start], 4)], ["V(C1) алғаш өзгерді", first === null ? "әлі жоқ" : first + "-итерацияда"],
        ["Күй", d !== null && d < tol ? "жинақталды (өзгеріс &lt; " + dec(tol, 3) + ")" : "жинақталған жоқ"]]);
      say(); tried({ V, done: done(), pi: best });
    };
    const save = () => h.put("value", Object.assign(h.get("value", {}) || {}, { v: { g: v.g, slip: v.slip, r: v.r } }));
    const read = () => { ins.forEach((i) => { v[i.name] = Number(i.value); root.querySelector(`[data-o="${i.name}"]`).textContent = dec(v[i.name], 2); i.setAttribute("aria-valuetext", dec(v[i.name], 2)); }); };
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
    const sv = obj((obj(h.get("bandit", null)) || {}).v) || {};
    const v = { eps: B.eps, seed: B.seed };
    ["eps", "seed"].forEach((k) => { if (typeof sv[k] === "number" && isFinite(sv[k])) v[k] = sv[k]; });
    const F = [["eps", "ε (зерттеу үлесі)", 0, 0.5, 0.01, ""], ["seed", "Seed", 1, 50, 1, ""]];
    root.innerHTML = `<div class="fs-lab"><div><div data-chart></div><div data-leg></div>
        <div class="mk-tw fs-scroll" tabindex="0" role="region" aria-label="Кесте: Әр баннер неше рет көрсетілді"><table class="mk-tab fs-tab"><caption>Әр баннер неше рет көрсетілді</caption><thead><tr><th scope="col">Баннер</th><th scope="col">Шын жиілік</th>
        <th scope="col">Кездейсоқ</th><th scope="col">ε-ашкөз</th><th scope="col">UCB1</th></tr></thead><tbody data-tb></tbody></table></div></div>
      <div class="fs-ctl">${F.map(([k, t, a, b, s2, u]) => S.range(k, t, a, b, s2, v[k], u)).join("")}
        <p class="mk-cta"><button type="button" class="btn gold" data-run>Симуляция</button></p><p class="mk-note" data-say aria-live="polite"></p><ul class="fs-kv" data-kv aria-live="polite"></ul></div></div>
      <h3>Жоба: алты есеп</h3><div data-tasks></div>`;
    const ins = [...root.querySelectorAll("input[type=range]")];
    const tried = h.tries(root, "bandit", [
      ["Seed 17 орнында тұрсын: ε-ны баптап, ε-ашкөздің өкінішін 30 басудан төмен түсір.", (x) => v.seed === 17 && x.eps.reg < 30, "Аз зерттесе, нашар баннерге ұзақ сеніп қалады, көп зерттесе, кездейсоқ көрсетілімге басу жоғалтады: ең жақсысы ортада."],
      ["Зерттеуді мүлде өшіріп, ε-ашкөзді кездейсоқ таңдаудан да көп жоғалтатын жағдайға жеткіз.", (x) => v.eps === 0 && x.eps.reg > x.random.reg, "Алғаш басылған баннер бірден «ең жақсы» болып көрінді де, қалғаны қайта сыналмады."],
      ["ε нөлден үлкен болсын, бірақ осы жолы UCB1 ε-ашкөзден аз жоғалтсын.", (x) => v.eps > 0 && x.ucb.reg < x.eps.reg, "Сабақтағы 31 мен 174 - бір ғана жарыстың есебі. ε не seed ауысса, жеңімпаз да ауыса алады."],
    ]);
    const label = () => ins.forEach((i) => { const s = i.name === "seed" ? i.value : dec(+i.value, 2); root.querySelector(`[data-o="${i.name}"]`).textContent = s; i.setAttribute("aria-valuetext", s); });
    const say = root.querySelector("[data-say]");
    let last = "", told = "";
    const run = () => {
      label();
      ins.forEach((i) => { v[i.name] = Number(i.value); });
      const R = { random: banditRun(mu, "random", N, v.eps, v.seed), eps: banditRun(mu, "eps", N, v.eps, v.seed), ucb: banditRun(mu, "ucb", N, v.eps, v.seed) };
      const top = Math.ceil(Math.max(R.random.reg, R.eps.reg, R.ucb.reg) * 1.02 / 40) * 40 || 40;
      root.querySelector("[data-chart]").innerHTML = S.chart([{ d: R.random.curve, cls: "c" }, { d: R.ucb.curve, cls: "b" }, { d: R.eps.curve, cls: "a" }],
        { x0: 0, x1: N, y0: 0, y1: top, fx: (x) => dec(x, 0) }, "Жиынтық өкініш көрсетілім санына қарай");
      root.querySelector("[data-leg]").innerHTML = S.legend([["c", "Кездейсоқ"], ["b", "UCB1"], ["a", `ε-ашкөз, ε = ${dec(v.eps, 2)}`]]);
      root.querySelector("[data-tb]").innerHTML = AR.map((a, i) => `<tr><td>${h.esc(a[0])}</td><td>${dec(a[1], 1)}%</td><td>${dec(R.random.n[i], 0)}</td>` +
        `<td>${dec(R.eps.n[i], 0)}</td><td>${dec(R.ucb.n[i], 0)}</td></tr>`).join("");
      root.querySelector("[data-kv]").innerHTML = kvs([["Өкініш: кездейсоқ", dec(R.random.reg, 1) + " басу"], ["Өкініш: ε-ашкөз", dec(R.eps.reg, 1) + " басу"],
        ["Өкініш: UCB1", dec(R.ucb.reg, 1) + " басу"], ["ε-ашкөздің күтілетін ең аз өкініші", dec(N * v.eps * (Math.max(...mu) - mu.reduce((x, y) => x + y, 0) / mu.length), 1) + " басу"]]);
      h.put("bandit", Object.assign(h.get("bandit", {}) || {}, { v: { eps: v.eps, seed: v.seed } }));
      const o = [["кездейсоқ таңдау", R.random.reg], ["ε-ашкөз", R.eps.reg], ["UCB1", R.ucb.reg]].sort((a, b) => a[1] - b[1]);
      last = `ε = ${dec(v.eps, 2)}, seed ${v.seed}`;
      say.textContent = told = `Осы жарыста (${last}) ең аз басу жоғалтқан: ${o[0][0]}, ең көп жоғалтқан: ${o[2][0]}. ` + (v.eps === 0 ? "ε = 0 болғанда ε-ашкөз мүлде зерттемейді." : R.eps.n.indexOf(Math.max(...R.eps.n)) === mu.indexOf(Math.max(...mu)) ? "ε-ашкөз ең жақсы баннерді көбірек көрсетті." : "ε-ашкөз көбіне ең жақсы емес баннерді көрсетті.");
      tried(R);
    };
    ins.forEach((i) => i.addEventListener("input", () => { label(); say.textContent = ins.every((x) => +x.value === v[x.name]) ? told : `Төмендегі сандар мен график әлі ${last} үшін. Нәтижесін болжап көр де, «Симуляция» бас.`; }));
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
