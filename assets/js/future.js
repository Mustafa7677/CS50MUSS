/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 Future Systems академиясының 8 моделі (tools/academy/futuresys.py). Қозғалтқыш - assets/js/career.js (window.AO17SkillTools,
   window.AO17SkillPack). Барлық есеп браузерде және future_content.py-дағы Python есебімен бірдей: бағдаршам кезегі, күн станциясы,
   орбита, Айдын көлінің қор-ағын моделі. Деректер ойдан алынған, бетке #mk-data ішінде келеді. Пайдаланушы мәтіні тек h.esc арқылы шығады.
   Дерек тек осы құрылғыда (localStorage «ao17:future»): traffic, solar, orbit, lake.
   2-модуль (future_m2.py, ортақ көмекші assets/js/fsim.js): sir, route. 3-модуль (future_m3.py): grid, ev. */
(function () {
  "use strict";
  const T = window.AO17SkillTools = window.AO17SkillTools || {};
  const dec = (x, d) => Number(x).toFixed(d).replace(".", ",");
  const grp = (x) => Math.round(x).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  const num = (s) => { const t = String(s || "").trim().replace(/\s/g, "").replace(",", "."); return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : null; };
  function canvas(cv) {
    const r = window.devicePixelRatio || 1, W = cv.width, H = cv.height;
    if (!cv.dataset.dpr) { cv.width = W * r; cv.height = H * r; cv.dataset.dpr = r; cv.dataset.w = W; cv.dataset.h = H; }
    const g = cv.getContext("2d");
    g.setTransform(+cv.dataset.dpr, 0, 0, +cv.dataset.dpr, 0, 0);
    const cs = getComputedStyle(cv);
    return { g, W: +cv.dataset.w, H: +cv.dataset.h, ink: cs.color || "#222", acc: cs.getPropertyValue("--a2").trim() || "#15803d", soft: cs.getPropertyValue("--a").trim() || "#86efac" };
  }
  const frame = (g, P, W, H, ink) => { g.clearRect(0, 0, W, H); g.strokeStyle = ink; g.globalAlpha = 0.35; g.lineWidth = 1; g.strokeRect(P, P, W - 2 * P, H - 2 * P); g.globalAlpha = 1; g.fillStyle = ink; g.font = "12px Inter, sans-serif"; };
  const line = (g, pts, color, w) => { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  const opt = (v, t) => `<option value="${v}">${t}</option>`;

  // ================================================================ 1. Бағдаршам
  T.traffic = (root, h) => {
    const D = h.DATA, LAM = D.lam || [0.25, 0.15], S = D.sat || 0.5, L = D.lost || 4, PED = D.ped || 15, goal = D.goal || [20, 10];
    let st = h.get("traffic", null);
    if (!st || typeof st !== "object") st = { c: 60, g: 26, ok: false };
    root.innerHTML = `<div class="fs-lab"><div><canvas class="fs-cv" width="520" height="300" aria-label="Екі бағыттағы кезек ұзындығы, бірінші 10 минут"></canvas></div>
      <div class="fs-ctl"><p class="fs-goal">Мақсат: орташа күту ≤ ${dec(goal[0], 0)} с, ең ұзын кезек ≤ ${dec(goal[1], 0)} көлік, әр жасыл ≥ ${PED} с</p>
        <label><span>Цикл ұзындығы</span><select name="c">${(D.cycles || []).map((c) => opt(c, c + " с")).join("")}</select></label>
        <label><span>Солтүстік-оңтүстік жасылы <output data-o></output></span><input type="range" name="g" min="5" max="60" step="1"></label>
        <p class="mk-note" data-ew></p><p class="mk-big" data-st aria-live="polite"></p><p class="mk-note" data-msg aria-live="polite"></p></div></div>`;
    const cv = root.querySelector("canvas"), sc = root.querySelector("[name=c]"), sg = root.querySelector("[name=g]");
    const sim = (C, gns) => {
      const gew = C - 2 * L - gns, q = [0, 0], tr = [[], []];
      let area = 0, mx = 0, arr = 0;
      for (let t = 0; t < (D.t || 3600); t++) {
        const ph = t % C, green = [ph < gns, gns + L <= ph && ph < gns + L + gew];
        for (let i = 0; i < 2; i++) {
          q[i] += LAM[i]; arr += LAM[i];
          if (green[i]) q[i] -= Math.min(q[i], S);
          area += q[i]; mx = Math.max(mx, q[i]);
          if (t < 600) tr[i].push(q[i]);
        }
      }
      return { delay: area / arr, mx, end: q[0] + q[1], tr, gew };
    };
    const limits = () => { const C = +sc.value; sg.max = String(C - 2 * L - 5); if (+sg.value > C - 2 * L - 5) sg.value = String(C - 2 * L - 5); };
    const run = (save) => {
      const C = +sc.value, gns = +sg.value, r = sim(C, gns);
      const ped = gns >= PED && r.gew >= PED, ok = ped && r.delay <= goal[0] && r.mx <= goal[1];
      root.querySelector("[data-o]").textContent = gns + " с";
      root.querySelector("[data-ew]").textContent = `Шығыс-батыс жасылы: ${r.gew} с. Сары және бос уақыт: ${2 * L} с.`;
      root.querySelector("[data-st]").innerHTML = `күту <span class="${r.delay <= goal[0] ? "fs-ok" : "fs-no"}">${dec(r.delay, 1)} с</span> · ең ұзын кезек <span class="${r.mx <= goal[1] ? "fs-ok" : "fs-no"}">${dec(r.mx, 1)}</span> · жаяу жүргінші <span class="${ped ? "fs-ok" : "fs-no"}">${ped ? "өтеді" : "үлгермейді"}</span>`;
      root.querySelector("[data-msg]").textContent = ok ? "Мақсатқа жеттің: қиылыс тұрақты, жаяу жүргінші де қауіпсіз." :
        r.end > 5 ? `Кезек сағат бойы өсіп жатыр (соңында ${dec(r.end, 0)} көлік): бір бағыттың сыйымдылығы жетпейді.` : "Әлі емес: циклді не жасылды өзгерт.";
      const { g, W, H, ink, acc, soft } = canvas(cv), P = 30, top = Math.max(12, Math.ceil(Math.max(...r.tr[0], ...r.tr[1]) / 5) * 5);
      const sx = (t) => P + t / 600 * (W - 2 * P), sy = (v) => H - P - v / top * (H - 2 * P);
      frame(g, P, W, H, ink); g.fillText("кезек, көлік", 4, P - 10); g.fillText("10 мин", W - P - 36, H - 10); g.fillText(String(top), 6, P + 4);
      g.setLineDash([5, 4]); line(g, [[P, sy(goal[1])], [W - P, sy(goal[1])]], ink, 1); g.setLineDash([]);
      line(g, r.tr[0].map((v, t) => [sx(t), sy(v)]), acc, 2.5); line(g, r.tr[1].map((v, t) => [sx(t), sy(v)]), soft, 2.5);
      g.fillStyle = acc; g.fillText("С-О", W - P - 70, P + 14); g.fillStyle = soft; g.fillText("Ш-Б", W - P - 34, P + 14);
      if (save) { st = { c: C, g: gns, ok: !!st.ok || ok }; h.put("traffic", st); }
    };
    sc.value = String((D.cycles || []).includes(st.c) ? st.c : 60); limits(); sg.value = String(st.g); limits();
    sc.addEventListener("change", () => { limits(); run(true); });
    sg.addEventListener("input", () => run(false));
    sg.addEventListener("change", () => run(true));
    run(false);
  };

  // ================================================================ 2. Күн станциясы
  T.solar = (root, h) => {
    const D = h.DATA, LOAD = D.load || [], SUN = D.sun || [], WEEK = D.week || [], C = D.cost || [0, 0, 0], goal = D.goal || [0.15, 0], EFF = D.eff || 0.9;
    let st = h.get("solar", null);
    if (!st || typeof st !== "object") st = { pv: 80, bat: 0, save: 0, ok: false };
    root.innerHTML = `<div class="fs-lab"><div><canvas class="fs-cv" width="560" height="300" aria-label="Апта бойы тұтыну, күн өндірісі және батарея заряды"></canvas></div>
      <div class="fs-ctl"><p class="fs-goal">Мақсат: аптада желіден алу ≤ ${dec(goal[0] * 100, 0)}%, бюджет ≤ ${grp(goal[1] / 1e6)} млн ₸</p>
        <label><span>Күн панелі</span><select name="pv">${(D.pv || []).map((v) => opt(v, v + " кВт")).join("")}</select></label>
        <label><span>Батарея</span><select name="bat">${(D.bat || []).map((v) => opt(v, v ? v + " кВт·сағ" : "жоқ")).join("")}</select></label>
        <label><input type="checkbox" name="save"> Тиімділік шарасы: жүктеме −${dec((D.save || 0) * 100, 0)}%, ${grp(C[2] / 1e6)} млн ₸</label>
        <p class="mk-big" data-st aria-live="polite"></p><p class="mk-note" data-msg aria-live="polite"></p></div></div>`;
    const cv = root.querySelector("canvas"), sp = root.querySelector("[name=pv]"), sb = root.querySelector("[name=bat]"), ss = root.querySelector("[name=save]");
    const sim = (pv, bat, save) => {
      const load = LOAD.map((x) => x * (1 - (D.save || 0) * save));
      let soc = 0, imp = 0, hours = [];
      for (let wk = 0; wk < 2; wk++) {
        imp = 0; hours = [];
        WEEK.forEach((f) => {
          for (let hr = 0; hr < 24; hr++) {
            const sun = pv * SUN[hr] * f, net = sun - load[hr];
            let gr = 0;
            if (net >= 0) { const ch = bat ? Math.min(net, (bat - soc) / EFF) : 0; soc += ch * EFF; }
            else { const dis = Math.min(-net, soc); soc -= dis; gr = -net - dis; }
            imp += gr; hours.push([load[hr], sun, soc, gr]);
          }
        });
      }
      return { share: imp / (load.reduce((a, b) => a + b, 0) * WEEK.length), hours, imp };
    };
    const run = (save) => {
      const pv = +sp.value, bat = +sb.value, sv = ss.checked ? 1 : 0, r = sim(pv, bat, sv), cost = pv * C[0] + bat * C[1] + sv * C[2];
      const ok = r.share <= goal[0] + 1e-12 && cost <= goal[1];
      root.querySelector("[data-st]").innerHTML = `желіден <span class="${r.share <= goal[0] + 1e-12 ? "fs-ok" : "fs-no"}">${dec(r.share * 100, 1)}%</span> (${grp(r.imp)} кВт·сағ) · баға <span class="${cost <= goal[1] ? "fs-ok" : "fs-no"}">${dec(cost / 1e6, 1)} млн ₸</span>`;
      root.querySelector("[data-msg]").textContent = ok ? "Мақсатқа жеттің: мектеп аптаның көп бөлігін өз энергиясымен өтеді." :
        cost > goal[1] ? "Бюджеттен асып кетті: арзанырақ жолды ойла." : "Желіден алу әлі көп: графиктен оның қай сағаттарда болатынын қара.";
      const { g, W, H, ink, acc, soft } = canvas(cv), P = 30, n = r.hours.length, top = Math.max(30, ...r.hours.map((x) => x[1])) * 1.05, btop = Math.max(bat, 1);
      const sx = (i) => P + i / (n - 1) * (W - 2 * P), sy = (v) => H - P - v / top * (H - 2 * P), sb2 = (v) => H - P - v / btop * (H - 2 * P);
      frame(g, P, W, H, ink); g.fillText("кВт·сағ", 4, P - 10);
      WEEK.forEach((f, d) => { g.fillText(f < 1 ? "бұлт" : String(d + 1), sx(d * 24 + 9), H - 10); });
      g.fillStyle = soft; g.globalAlpha = 0.5; g.beginPath(); g.moveTo(sx(0), sy(0)); r.hours.forEach((x, i) => g.lineTo(sx(i), sy(x[1]))); g.lineTo(sx(n - 1), sy(0)); g.fill(); g.globalAlpha = 1;
      line(g, r.hours.map((x, i) => [sx(i), sy(x[0])]), ink, 1.5);
      if (bat) { g.setLineDash([4, 3]); line(g, r.hours.map((x, i) => [sx(i), sb2(x[2])]), acc, 2); g.setLineDash([]); }
      g.fillStyle = ink; g.fillText("тұтыну", W - P - 150, P + 14); g.fillStyle = acc; if (bat) g.fillText("батарея", W - P - 92, P + 14); g.fillStyle = ink; g.fillText("күн", W - P - 30, P + 14);
      if (save) { st = { pv, bat, save: sv, ok: !!st.ok || ok }; h.put("solar", st); }
    };
    if ((D.pv || []).includes(st.pv)) sp.value = String(st.pv);
    if ((D.bat || []).includes(st.bat)) sb.value = String(st.bat);
    ss.checked = !!st.save;
    [sp, sb, ss].forEach((el) => el.addEventListener("change", () => run(true)));
    run(false);
  };

  // ================================================================ 3. Орбита
  T.orbit = (root, h) => {
    const D = h.DATA, MU = D.mu || 398600.4418, R = D.r || 6378.137, TK = D.tasks || [];
    let st = h.get("orbit", null);
    if (!st || typeof st.ans !== "object" || !st.ans) st = { alt: 400, ans: {}, ok: false };
    const hFrom = (s) => Math.round(200 * Math.pow(36000 / 200, s / 1000)), sFrom = (a) => Math.round(1000 * Math.log(a / 200) / Math.log(36000 / 200));
    root.innerHTML = `<div class="fs-lab"><div><canvas class="fs-cv" width="420" height="420" aria-label="Жер және спутниктің орбитасы масштабпен"></canvas></div>
      <div class="fs-ctl"><p class="fs-goal">Мақсат: төрт есептің жауабы ${dec(1, 0)}% дәлдікпен (геостационар биіктігі - 0,5%)</p>
        <label><span>Биіктік <output data-o></output></span><input type="range" name="s" min="0" max="1000" step="1"></label>
        <p class="mk-big" data-st aria-live="polite"></p>
        ${TK.map((t, i) => `<label class="mk-f"><span>${i + 1}. ${h.esc(t.t)}</span><input name="a${i}" inputmode="decimal" autocomplete="off" placeholder="${h.esc(t.u)}"></label>`).join("")}
        <p class="mk-cta"><button type="button" class="btn" data-check>Тексеру</button></p><p class="mk-note" data-msg aria-live="polite"></p></div></div>`;
    const cv = root.querySelector("canvas"), rs = root.querySelector("[name=s]");
    const draw = (alt) => {
      const r = R + alt, Tp = 2 * Math.PI * Math.sqrt(r ** 3 / MU), v = Math.sqrt(MU / r);
      root.querySelector("[data-o]").textContent = grp(alt) + " км";
      root.querySelector("[data-st]").textContent = `Период ${Tp < 7200 ? dec(Tp / 60, 1) + " мин" : dec(Tp / 3600, 2) + " сағ"} · жылдамдық ${dec(v, 2)} км/с · тәулігіне ${dec(86400 / Tp, 2)} айналым · сигнал барып-келуі ${dec(2 * alt / 300, 1)} мс`;
      const { g, W, H, ink, acc, soft } = canvas(cv), cx = W / 2, cy = H / 2, S = (W / 2 - 16) / Math.max(r, R * 1.6);
      g.clearRect(0, 0, W, H);
      g.fillStyle = soft; g.beginPath(); g.arc(cx, cy, R * S, 0, 7); g.fill();
      g.fillStyle = ink; g.font = "12px Inter, sans-serif"; g.fillText("Жер", cx - 10, cy + 4);
      g.strokeStyle = acc; g.lineWidth = 2; g.setLineDash([5, 4]); g.beginPath(); g.arc(cx, cy, r * S, 0, 7); g.stroke(); g.setLineDash([]);
      const a = -Math.PI / 4; g.fillStyle = acc; g.beginPath(); g.arc(cx + r * S * Math.cos(a), cy + r * S * Math.sin(a), 6, 0, 7); g.fill();
    };
    rs.value = String(sFrom(Math.min(36000, Math.max(200, st.alt || 400))));
    rs.addEventListener("input", () => draw(hFrom(+rs.value)));
    rs.addEventListener("change", () => { st.alt = hFrom(+rs.value); h.put("orbit", st); });
    TK.forEach((t, i) => { root.querySelector(`[name=a${i}]`).value = st.ans[i] || ""; });
    root.querySelector("[data-check]").addEventListener("click", () => {
      let right = 0;
      TK.forEach((t, i) => {
        const inp = root.querySelector(`[name=a${i}]`), v = num(inp.value), good = v !== null && Math.abs(v - t.a) <= t.tol * Math.abs(t.a);
        st.ans[i] = String(inp.value).slice(0, 20); if (good) right++;
        inp.closest(".mk-f").classList.remove("is-ok", "is-no"); inp.closest(".mk-f").classList.add(good ? "is-ok" : "is-no");
      });
      st.ok = !!st.ok || right === TK.length;
      root.querySelector("[data-msg]").textContent = right === TK.length ? "Төрт есеп те дұрыс. Миссия орындалды." : `${right} / ${TK.length} дұрыс. Радиус Жердің центрінен өлшенетінін ұмытпа.`;
      h.put("orbit", st);
    });
    draw(hFrom(+rs.value));
  };

  // ================================================================ 4. Айдын көлі
  T.lake = (root, h) => {
    const D = h.DATA, goal = D.goal || [0.9, 0.01], MEMO = D.memo || [], MIN = D.min || 8;
    let st = h.get("lake", null);
    if (!st || typeof st !== "object") st = { d: 0, r: 0, g: 0, memo: {}, ok: false };
    if (typeof st.memo !== "object" || !st.memo) st.memo = {};
    const pc = (x) => dec(x * 100, 0) + "%";
    root.innerHTML = `<div class="fs-lab"><div><canvas class="fs-cv" width="520" height="300" aria-label="Айдын көлінің көлемі 20 жыл бойы"></canvas></div>
      <div class="fs-ctl"><p class="fs-goal">Мақсат: 20-жылы көлем ≥ ${pc(goal[0])}, бюджет ≤ ${D.budget} млрд ₸, сұраныстың өсуі ≥ ${pc(goal[1])}/жыл</p>
        <label><span>Тамшылатып суару (егістіктің үлесі)</span><select name="d">${(D.drip || []).map((v, i) => opt(i, `${pc(v)} · ${D.costD[i]} млрд ₸`)).join("")}</select></label>
        <label><span>Қала суын қайта пайдалану</span><select name="r">${(D.reuse || []).map((v, i) => opt(i, `${pc(v)} · ${D.costR[i]} млрд ₸`)).join("")}</select></label>
        <label><span>Су сұранысының жылдық өсуі</span><select name="g">${(D.grow || []).map((v, i) => opt(i, pc(v))).join("")}</select></label>
        <p class="mk-big" data-st aria-live="polite"></p><p class="mk-note" data-msg aria-live="polite"></p></div></div>
      <h3>Қала кеңесіне жазба</h3>
      ${MEMO.map(([k, q]) => `<label class="mk-f"><span>${h.esc(k)}: ${h.esc(q)}</span><textarea name="m-${h.esc(k)}" rows="2"></textarea><small data-w="${h.esc(k)}"></small></label>`).join("")}
      <p class="mk-cta"><button type="button" class="btn" data-copy>Жазбаны көшіру</button></p>`;
    const cv = root.querySelector("canvas"), sel = (n) => root.querySelector(`[name=${n}]`);
    const model = (d, r, g) => {
      let V = D.v0; const out = [];
      for (let y = 0; y < D.years; y++) {
        const dem = D.w0 * Math.pow(1 + g, y), use = dem * D.farm * (1 - 0.4 * d) + dem * (1 - D.farm) * (1 - r);
        V = Math.max(0, V + D.in0 * Math.pow(1 - D.drop, y) - use - D.e * Math.pow(V, 2 / 3));
        out.push(V);
      }
      return out;
    };
    const memoOk = () => MEMO.every(([k]) => h.words(sel(`m-${k}`).value) >= MIN);
    const run = (save) => {
      const di = +sel("d").value, ri = +sel("r").value, gi = +sel("g").value;
      const d = D.drip[di], r = D.reuse[ri], g = D.grow[gi], V = model(d, r, g), base = model(0, 0, D.grow[0]), cost = D.costD[di] + D.costR[ri];
      const end = V[V.length - 1] / D.v0, pol = end >= goal[0] && cost <= D.budget && g >= goal[1];
      MEMO.forEach(([k]) => {
        const n = h.words(sel(`m-${k}`).value), el = root.querySelector(`[data-w="${k}"]`);
        el.textContent = `${n} сөз`; el.className = n >= MIN ? "fs-ok" : "";
      });
      const ok = pol && memoOk();
      root.querySelector("[data-st]").innerHTML = `20-жылы <span class="${end >= goal[0] ? "fs-ok" : "fs-no"}">${pc(end)}</span> (${dec(V[V.length - 1], 1)} км³) · баға <span class="${cost <= D.budget ? "fs-ok" : "fs-no"}">${cost} млрд ₸</span> · өсу <span class="${g >= goal[1] ? "fs-ok" : "fs-no"}">${pc(g)}</span>`;
      root.querySelector("[data-msg]").textContent = ok ? "Саясат пен жазба дайын. Миссия орындалды." : pol ? `Саясат мақсатқа жетті. Енді жазбаның әр бөліміне кемінде ${MIN} сөз жаз.` : "Әлі емес: тетіктердің үйлесімін ізде.";
      const { g: c, W, H, ink, acc } = canvas(cv), P = 32, top = D.v0 * 1.4;
      const sx = (y) => P + y / D.years * (W - 2 * P), sy = (v) => H - P - v / top * (H - 2 * P);
      frame(c, P, W, H, ink); c.fillText("км³", 6, P - 10); c.fillText("жыл", W - P - 20, H - 10);
      [0, 5, 10, 15, 20].forEach((y) => c.fillText(String(y), sx(y) - 4, H - P + 14));
      c.setLineDash([5, 4]); line(c, [[P, sy(goal[0] * D.v0)], [W - P, sy(goal[0] * D.v0)]], ink, 1); c.setLineDash([]);
      c.globalAlpha = 0.45; line(c, [[sx(0), sy(D.v0)], ...base.map((v, y) => [sx(y + 1), sy(v)])], ink, 2); c.globalAlpha = 1;
      line(c, [[sx(0), sy(D.v0)], ...V.map((v, y) => [sx(y + 1), sy(v)])], acc, 3);
      if (save) {
        const memo = {}; MEMO.forEach(([k]) => { memo[k] = sel(`m-${k}`).value.slice(0, 2000); });
        st = { d: di, r: ri, g: gi, memo, ok: !!st.ok || ok }; h.put("lake", st);
      }
    };
    ["d", "r", "g"].forEach((n) => { const el = sel(n); if (el.options[st[n]]) el.value = String(st[n]); el.addEventListener("change", () => run(true)); });
    MEMO.forEach(([k]) => { const el = sel(`m-${k}`); el.value = st.memo[k] || ""; el.addEventListener("input", () => run(true)); });
    h.copyBtn(root.querySelector("[data-copy]"), () => {
      const di = +sel("d").value, ri = +sel("r").value, gi = +sel("g").value;
      return `Айдын көлі: саясат туралы жазба\nТамшылатып суару: ${pc(D.drip[di])}; қала суын қайта пайдалану: ${pc(D.reuse[ri])}; сұраныстың өсуі: ${pc(D.grow[gi])}/жыл\n` +
        MEMO.map(([k]) => `${k}: ${sel(`m-${k}`).value.trim()}`).join("\n");
    });
    run(false);
  };

  // ================================================================ 2-модуль (future_m2.py): SIR моделі және жол желісі
  const S = window.AO17Sim;
  T.sir = (root, h) => {
    const D = h.DATA, N = D.n || 1e6, I0 = D.i0 || 10, DAYS = D.days || 730, GO = D.goal || 10000, B = D.base || { beta: 0.3, gamma: 0.1, v: 0 };
    const F = [["beta", "β, байланыс/күн", 0.1, 0.5, 0.01, ""], ["gamma", "γ, сауығу/күн", 0.05, 0.25, 0.01, ""], ["v", "Вакцинация", 0, 90, 1, "%"]];
    const st0 = h.get("sir", null), sv = st0 && st0.v && typeof st0.v === "object" ? st0.v : {};
    const v = { beta: B.beta, gamma: B.gamma, v: (B.v || 0) * 100 };
    F.forEach(([k, , a, b]) => { const x = Number(sv[k]); if (isFinite(x) && x >= a && x <= b) v[k] = x; });
    // күндік Эйлер қадамы (future_m2.sir-мен бірдей)
    const run = (beta, gamma, vac) => {
      let R = vac * N, Sx = N - R - I0, I = I0, peak = I, pday = 0, tot = I0;
      const hs = [[0, Sx, I, R]];
      for (let d = 1; d <= DAYS; d++) {
        const nw = beta * Sx * I / N, rc = gamma * I;
        Sx -= nw; I += nw - rc; R += rc; tot += nw;
        if (I > peak) { peak = I; pday = d; }
        hs.push([d, Sx, I, R]);
      }
      return { peak, pday, tot, hs };
    };
    root.innerHTML = `<div class="fs-lab"><div><div data-chart></div><div data-leg></div><div data-i></div></div><div class="fs-ctl">
        ${F.map(([k, t, a, b, s, u]) => S.range(k, t, a, b, s, v[k], u)).join("")}
        <p class="fs-btns"><button type="button" data-base>Базалық сценарий</button></p><ul class="fs-kv" data-kv aria-live="polite"></ul></div></div>
      <h3>Миссия: алты тапсырма</h3><div data-tasks></div>`;
    const ins = [...root.querySelectorAll("input[type=range]")];
    const calc = () => {
      ins.forEach((i) => { v[i.name] = Number(i.value); root.querySelector(`[data-o="${i.name}"]`).textContent = S.dec(v[i.name], i.name === "v" ? 0 : 2); });
      const r = run(v.beta, v.gamma, v.v / 100), R0 = v.beta / v.gamma, pc = (k) => r.hs.filter((_, i) => i % 5 === 0).map((x) => [x[0], x[k] / N * 100]);
      root.querySelector("[data-chart]").innerHTML = S.chart([{ d: pc(1), cls: "c" }, { d: pc(2), cls: "a" }, { d: pc(3), cls: "b" }],
        { x0: 0, x1: DAYS, y0: 0, y1: 100, fy: (t) => t + "%" }, "S, I, R екі жылда, тұрғындардың пайызымен");
      root.querySelector("[data-leg]").innerHTML = S.legend([["c", "S - жұқтыруы мүмкін"], ["a", "I - ауырып жүр"], ["b", "R - сауыққан не вакцинацияланған"]]);
      const top = Math.max(GO * 1.5, r.peak * 1.1);
      root.querySelector("[data-i]").innerHTML = S.chart([{ d: r.hs.filter((_, i) => i % 2 === 0).map((x) => [x[0], x[2]]), cls: "a" }],
        { x0: 0, x1: DAYS, y0: 0, y1: top, fy: (t) => S.dec(t / 1000, 0) + " мың" }, "Бір мезгілде ауыратындар және аурухананың шегі",
        (sx, sy) => `<line class="ref" x1="${sx(0)}" x2="${sx(DAYS)}" y1="${sy(GO)}" y2="${sy(GO)}"/>`);
      root.querySelector("[data-kv]").innerHTML = [["R0 = β/γ", S.dec(R0, 2)], ["Ұжымдық иммунитет шегі", R0 > 1 ? S.dec((1 - 1 / R0) * 100, 1) + "%" : "эпидемия өспейді"],
        ["Шың", `${S.dec(r.peak, 0)} адам, ${r.pday}-күн`], ["Екі жылда ауырғандар", S.dec(r.tot / N * 100, 1) + "%"],
        ["Аурухана (≤ " + S.dec(GO, 0) + ")", r.peak < GO ? "үлгереді ✓" : "толып кетеді"]].map(([a, b]) => `<li><small>${a}</small><b>${b}</b></li>`).join("");
      h.put("sir", Object.assign(h.get("sir", {}) || {}, { v: Object.assign({}, v) }));
    };
    ins.forEach((i) => i.addEventListener("input", calc));
    root.querySelector("[data-base]").addEventListener("click", () => { ins.forEach((i) => { i.value = i.name === "v" ? (B.v || 0) * 100 : B[i.name]; }); calc(); });
    calc();
    S.tasks(root.querySelector("[data-tasks]"), h, "sir", h.DATA.tasks || [], { hint: "базалық сценарийді (β = 0,3, γ = 0,1) және бірлікті тексер", done: "Басқармаға жауап дайын" });
  };

  T.route = (root, h) => {
    const XY = h.DATA.nodes || {}, E = h.DATA.edges || [], NS = Object.keys(XY).sort();
    const st0 = h.get("route", null), st = st0 && typeof st0 === "object" ? st0 : {};
    let src = NS.includes(st.src) ? st.src : h.DATA.from || "A", dst = NS.includes(st.dst) ? st.dst : h.DATA.to || "F";
    const closed = new Set(Array.isArray(st.closed) ? st.closed.filter((i) => Number.isInteger(i) && i >= 0 && i < E.length) : []);
    // Дейкстра: тең қашықтықта түйін атауы бойынша (Python heapq-тегідей), көршілер атауы бойынша сұрыпталған
    const dij = (s) => {
      const adj = {}; NS.forEach((n) => { adj[n] = []; });
      E.forEach(([u, w, c], i) => { if (!closed.has(i)) { adj[u].push([w, c]); adj[w].push([u, c]); } });
      Object.values(adj).forEach((a) => a.sort((x, y) => (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : x[1] - y[1])));
      const dist = { [s]: 0 }, prev = {}, done = new Set(), order = [];
      for (;;) {
        let u = null;
        NS.forEach((n) => { if (!done.has(n) && n in dist && (u === null || dist[n] < dist[u])) u = n; });
        if (u === null) break;
        done.add(u); order.push(u);
        adj[u].forEach(([w, c]) => { if (dist[u] + c < (w in dist ? dist[w] : Infinity)) { dist[w] = dist[u] + c; prev[w] = u; } });
      }
      return { dist, prev, order };
    };
    const sel = (name, val) => `<label class="mk-f"><span>${name === "src" ? "Бастау" : "Соңы"}</span><select data-${name}>${NS.map((n) => `<option${n === val ? " selected" : ""}>${n}</option>`).join("")}</select></label>`;
    root.innerHTML = `<div class="fs-lab"><div><div data-map></div></div><div class="fs-ctl"><div class="fs-kv">${sel("src", src)}${sel("dst", dst)}</div>
        <p><b>Көшелер</b> (батырма көшені жабады не ашады)</p><div class="fs-btns" role="group" aria-label="Көшелер">${E.map(([u, w, c], i) => `<button type="button" data-e="${i}">${u}-${w} · ${c}</button>`).join("")}</div>
        <ul class="fs-kv" data-kv aria-live="polite"></ul></div></div>
      <h3>Миссия: алты тапсырма</h3><div data-tasks></div>`;
    const draw = () => {
      const r = dij(src), on = new Set();
      let p = null;
      if (dst in r.dist) { p = [dst]; while (p[p.length - 1] !== src) p.push(r.prev[p[p.length - 1]]); p.reverse(); for (let i = 1; i < p.length; i++) on.add([p[i - 1], p[i]].sort().join()); }
      const xy = (n) => XY[n] || [0, 0];
      root.querySelector("[data-map]").innerHTML = `<svg class="fs-svg" viewBox="0 0 560 250" role="img" aria-label="Қаланың жол желісі: ${p ? "ең қысқа жол " + p.join("-") : "жол жоқ"}">` +
        E.map(([u, w, c], i) => { const [x1, y1] = xy(u), [x2, y2] = xy(w), k = closed.has(i) ? "off" : on.has([u, w].sort().join()) ? "on" : "";
          return `<line class="edge ${k}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/><text x="${(x1 + x2) / 2 + 6}" y="${(y1 + y2) / 2 - 6}">${c}</text>`; }).join("") +
        NS.map((n) => { const [x, y] = xy(n); return `<circle class="node" cx="${x}" cy="${y}" r="15"/><text class="nl" x="${x}" y="${y + 4.5}" text-anchor="middle">${n}</text>` +
          (n in r.dist ? `<text x="${x}" y="${y + (y > 180 ? -22 : 30)}" text-anchor="middle">${r.dist[n]}</text>` : ""); }).join("") + `</svg>`;
      root.querySelectorAll("[data-e]").forEach((b) => b.setAttribute("aria-pressed", String(closed.has(+b.dataset.e))));
      root.querySelector("[data-kv]").innerHTML = [["Ең қысқа жол", p ? `${p.join("-")}: ${r.dist[dst]} мин` : "жол жоқ: желі бөлініп қалды"], ["Бекіту реті", r.order.join(", ")],
        ["Жабық көшелер", closed.size ? [...closed].sort((a, b) => a - b).map((i) => E[i][0] + "-" + E[i][1]).join(", ") : "жоқ"]].map(([a, b]) => `<li><small>${a}</small><b>${b}</b></li>`).join("");
      h.put("route", Object.assign(h.get("route", {}) || {}, { src, dst, closed: [...closed].sort((a, b) => a - b) }));
    };
    root.querySelector("[data-src]").addEventListener("change", (e) => { src = e.target.value; draw(); });
    root.querySelector("[data-dst]").addEventListener("change", (e) => { dst = e.target.value; draw(); });
    root.querySelectorAll("[data-e]").forEach((b) => b.addEventListener("click", () => { const i = +b.dataset.e; if (closed.has(i)) closed.delete(i); else closed.add(i); draw(); }));
    draw();
    S.tasks(root.querySelector("[data-tasks]"), h, "route", h.DATA.tasks || [], { hint: "A-дан F-ке, көшелердің бәрі ашық күйде тексер", done: "Әкімдікке ұсыныс дайын" });
  };

  // ================================================================ 3-модуль (future_m3.py): энергия желісі және электр көлігін зарядтау
  const kvl = (rows) => rows.map(([a, b]) => `<li><small>${a}</small><b>${b}</b></li>`).join("");
  T.grid = (root, h) => {
    const D = h.DATA, LD = D.load || [], SN = D.sun || [], WD = D.wind || [], EF = D.eff || 0.9, B0 = D.base || { pv: 150, wind: 60, cap: 200, pw: 50 };
    const F = [["pv", "Күн станциясы", 0, 300, 10, "МВт"], ["wind", "Жел станциясы", 0, 150, 10, "МВт"], ["cap", "Батареяның сыйымдылығы", 0, 400, 20, "МВт·сағ"],
      ["pw", "Батареяның қуаты", 0, 100, 10, "МВт"]];
    const st0 = h.get("grid", null), st = st0 && typeof st0 === "object" ? st0 : {};
    const v = Object.assign({}, B0);
    F.forEach(([k, , a, b]) => { const x = Number(st[k]); if (isFinite(x) && x >= a && x <= b) v[k] = x; });
    // future_m3.grid_run-мен бірдей сағаттық баланс
    const run = (pv, wind, cap, pw) => {
      let soc = 0, imp = 0, cur = 0;
      const rows = [];
      for (let t = 0; t < 24; t++) {
        const g = pv * SN[t] + wind * WD[t], d = g - LD[t];
        if (d >= 0) { const c = Math.min(d, pw, (cap - soc) / EF); soc += c * EF; cur += d - c; } else { const x = Math.min(-d, pw, soc); soc -= x; imp += -d - x; }
        rows.push([t, g, soc]);
      }
      return { imp, cur, soc, rows };
    };
    root.innerHTML = `<div class="fs-lab"><div><div data-chart></div><div data-leg></div></div><div class="fs-ctl">
        ${F.map(([k, t, a, b, st, u]) => S.range(k, t, a, b, st, v[k], u)).join("")}
        <p class="fs-btns"><button type="button" data-base>Базалық жоба</button><button type="button" data-nobat>Батареясыз</button></p>
        <ul class="fs-kv" data-kv aria-live="polite"></ul></div></div>
      <h3>Миссия: алты тапсырма</h3><div data-tasks></div>`;
    const ins = [...root.querySelectorAll("input[type=range]")], tot = LD.reduce((a, b) => a + b, 0);
    const calc = () => {
      ins.forEach((i) => { v[i.name] = Number(i.value); root.querySelector(`[data-o="${i.name}"]`).textContent = v[i.name]; });
      const r = run(v.pv, v.wind, v.cap, v.pw), top = Math.max(140, ...r.rows.map((x) => x[1]), v.cap) * 1.05;
      root.querySelector("[data-chart]").innerHTML = S.chart([{ d: LD.map((x, t) => [t, x]), cls: "c" }, { d: r.rows.map((x) => [x[0], x[1]]), cls: "a" },
        { d: r.rows.map((x) => [x[0], x[2]]), cls: "b" }], { x0: 0, x1: 23, y0: 0, y1: Math.ceil(top / 20) * 20, fx: (t) => S.dec(t, 0) + ":00" },
        "Тәуліктің 24 сағаты: жүктеме, жаңартылатын өндіріс және батареяның заряды");
      root.querySelector("[data-leg]").innerHTML = S.legend([["c", "Жүктеме, МВт"], ["a", "Күн мен жел, МВт"], ["b", "Батареяның заряды, МВт·сағ"]]);
      const gen = r.rows.reduce((a, x) => a + x[1], 0);
      root.querySelector("[data-kv]").innerHTML = kvl([["Тәуліктік тұтыну", `${S.dec(tot, 0)} МВт·сағ`], ["Күн мен жел өндірді", `${S.dec(gen, 1)} МВт·сағ`],
        ["Желіден алынды", `${S.dec(r.imp, 1)} МВт·сағ`], ["Тасталды (curtailment)", `${S.dec(r.cur, 1)} МВт·сағ`],
        ["Жаңартылатын үлес", `${S.dec(100 * (1 - r.imp / tot), 2)}%`], ["Тәулік соңындағы заряд", `${S.dec(r.soc, 1)} МВт·сағ`]]);
      h.put("grid", Object.assign(h.get("grid", {}) || {}, { pv: v.pv, wind: v.wind, cap: v.cap, pw: v.pw }));
    };
    const setv = (o) => { ins.forEach((i) => { if (o[i.name] !== undefined) i.value = o[i.name]; }); calc(); };
    ins.forEach((i) => i.addEventListener("input", calc));
    root.querySelector("[data-base]").addEventListener("click", () => setv(B0));
    root.querySelector("[data-nobat]").addEventListener("click", () => setv({ cap: 0, pw: 0 }));
    calc();
    S.tasks(root.querySelector("[data-tasks]"), h, "grid", D.tasks || [], { hint: "базалық жобаны (150, 60, 200, 50) және «Батареясыз» батырмасын қолдан", done: "Әкімдікке энергия жоспары дайын" });
  };

  T.ev = (root, h) => {
    const D = h.DATA, BL = D.base_load || [], E = D.ev || {}, ARR = E.arr || [], NEED = E.need || 15, P = E.p || 7, LIM = E.lim || 2500;
    const CARS = ARR.reduce((a, x) => a + x[1], 0), tariff = (t) => (t >= 7 && t <= 22 ? E.day || 30 : E.night || 15);
    const F = [["share", "Ақылды көліктер", 0, 100, 10, "%"], ["start", "Түнгі терезе басталады, сағат", 0, 23, 1, ""], ["len", "Терезенің ұзақтығы", 1, 10, 1, "сағ"]];
    const st0 = h.get("ev", null), st = st0 && typeof st0 === "object" ? st0 : {};
    const v = { share: E.share || 0, start: E.start === undefined ? 22 : E.start, len: E.len || 8 };
    F.forEach(([k, , a, b]) => { const x = Number(st[k]); if (Number.isInteger(x) && x >= a && x <= b) v[k] = x; });
    // future_m3.ev_load-пен бірдей
    const evl = (share, start, len) => {
      const ld = new Array(24).fill(0);
      ARR.forEach(([h0, n]) => { const n2 = n * (1 - share / 100); let rem = NEED, t = h0; while (rem > 1e-9) { const e = Math.min(P, rem); ld[t % 24] += n2 * e; rem -= e; t++; } });
      for (let k = 0; k < len; k++) ld[(start + k) % 24] += CARS * share / 100 * NEED / len;
      return ld;
    };
    root.innerHTML = `<div class="fs-lab"><div><div data-chart></div><div data-leg></div></div><div class="fs-ctl">
        ${F.map(([k, t, a, b, s, u]) => S.range(k, t, a, b, s, v[k], u)).join("")}
        <p class="mk-note">${CARS} көлік, әрқайсысына ${NEED} кВт·сағ, зарядтағыш ${P} кВт. Трансформатор ${S.dec(LIM, 0)} кВт. Тариф: 07:00-23:00 ${E.day || 30} ₸, түнде ${E.night || 15} ₸.</p>
        <ul class="fs-kv" data-kv aria-live="polite"></ul></div></div>
      <h3>Миссия: алты тапсырма</h3><div data-tasks></div>`;
    const ins = [...root.querySelectorAll("input[type=range]")];
    const calc = () => {
      ins.forEach((i) => { v[i.name] = Number(i.value); root.querySelector(`[data-o="${i.name}"]`).textContent = v[i.name]; });
      const ld = evl(v.share, v.start, v.len), totl = BL.map((b, t) => b + ld[t]), pk = Math.max(...totl), ph = totl.indexOf(pk);
      const cost = ld.reduce((a, e, t) => a + e * tariff(t), 0), energy = ld.reduce((a, b) => a + b, 0), top = Math.max(LIM, pk) * 1.1;
      root.querySelector("[data-chart]").innerHTML = S.chart([{ d: BL.map((b, t) => [t, b]), cls: "c" }, { d: totl.map((x, t) => [t, x]), cls: "a" }],
        { x0: 0, x1: 23, y0: 0, y1: Math.ceil(top / 500) * 500, fx: (t) => S.dec(t, 0) + ":00" }, "Ауданның сағаттық жүктемесі және трансформатордың шегі",
        (sx, sy) => `<line class="ref" x1="${sx(0)}" x2="${sx(23)}" y1="${sy(LIM)}" y2="${sy(LIM)}"/>`);
      root.querySelector("[data-leg]").innerHTML = S.legend([["c", "Үйлер, кВт"], ["a", "Үйлер мен көліктер, кВт"]]);
      root.querySelector("[data-kv]").innerHTML = kvl([["Көліктердің энергиясы", `${S.dec(energy, 0)} кВт·сағ`], ["Шың", `${S.dec(pk, 0)} кВт, ${ph}:00`],
        ["Трансформатор", `${S.dec(100 * pk / LIM, 1)}% ${pk <= LIM ? "✓ шектен төмен" : "✗ артық жүктеме"}`], ["Бір түнгі энергия құны", `${S.dec(cost, 0)} ₸`]]);
      h.put("ev", Object.assign(h.get("ev", {}) || {}, { share: v.share, start: v.start, len: v.len }));
    };
    ins.forEach((i) => i.addEventListener("input", calc));
    calc();
    S.tasks(root.querySelector("[data-tasks]"), h, "ev", D.tasks || [], { hint: "алдымен ақылды үлесті 0-ге, сосын 100-ге (22:00, 8 сағат) қой", done: "Энергия компаниясына ұсыныс дайын" });
  };

  window.AO17SkillPack = Object.assign(window.AO17SkillPack || {}, {
    traffic: (s) => !!(s.traffic && s.traffic.ok),
    solar: (s) => !!(s.solar && s.solar.ok),
    orbit: (s) => !!(s.orbit && s.orbit.ok),
    lake: (s) => !!(s.lake && s.lake.ok),
    sir: (s) => !!(s.sir && s.sir.ok),
    route: (s) => !!(s.route && s.route.ok),
    grid: (s) => !!(s.grid && s.grid.ok),
    ev: (s) => !!(s.ev && s.ev.ok),
  });
})();
