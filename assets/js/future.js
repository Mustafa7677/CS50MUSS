/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 Future Systems академиясының 8 моделі (tools/academy/futuresys.py). Қозғалтқыш - assets/js/career.js (window.AO17SkillTools,
   window.AO17SkillPack). Барлық есеп браузерде және future_content.py-дағы Python есебімен бірдей: бағдаршам кезегі, күн станциясы,
   орбита, Айдын көлінің қор-ағын моделі. Деректер ойдан алынған, бетке #mk-data ішінде келеді. Пайдаланушы мәтіні тек h.esc арқылы шығады.
   Дерек тек осы құрылғыда (localStorage «ao17:future»): traffic, solar, orbit, lake, sir, route, grid, ev, tries.
   2-модуль (future_m2.py, ортақ көмекші assets/js/fsim.js): sir, route. 3-модуль (future_m3.py): grid, ev. */
(function () {
  "use strict";
  const T = window.AO17SkillTools = window.AO17SkillTools || {};
  const S = window.AO17Sim;   // fsim.js осы файлдан бұрын жүктеледі
  // бекітілген таңбамен: 1500 -> «1 500», −0.5 -> «−0,5»; −0,0 шықпайды; 1e-9: 1180,35 екілік жүйеде сәл кіші болса да, 1 180,4 болып дөңгелектенеді
  const dec = (x, d) => {
    const v = Number(x), s = (Math.abs(v) + 1e-9).toFixed(d || 0), [a, b] = s.split(".");
    return (v < 0 && Number(s) !== 0 ? "−" : "") + a.replace(/\B(?=(\d{3})+$)/g, "\u00a0") + (b ? "," + b : "");
  };
  const EPS = 1e-9, near = (a, b, tol) => Math.abs(a - b) <= tol * Math.abs(b);
  // Сан мен бірлігі жол соңында бөлінбейді: «20,0 млн ₸», «731 кВт·сағ»
  const nb = (t) => t.replace(/(\d) (?=(?:кВт|МВт|млн|млрд|км|мин|сағ|мс|с|адам|көлік|₸)(?![а-яәғқңөұүһі]))/gi, "$1\u00a0").replace(/(млн|млрд) (?=₸)/g, "$1\u00a0");
  // Күйді түсіндіретін бір сөйлем (бірдей мәтін қайта жазылмайды)
  const say = (root, t, at) => { const el = root.querySelector(at || "[data-msg]"); t = nb(t); if (el.textContent !== t) el.textContent = t; };
  // Құрылғыдағы жазба: бүлінген болса (мәтін, сан, тізім), бос нысан
  const rec = (h, k) => { const v = h.get(k, null); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; };
  // Тапсырмалардың әрқайсысына өз кеңесі: ортақ кеңес таңдау сұрағына не бірінші есепке сай келмейді
  const hinted = (list, hs) => (list || []).map((t, i) => ({ ...t, h: t.h || hs[i] }));
  const kvl = (rows) => rows.map(([a, b]) => `<li><small>${a}</small><b>${b}</b></li>`).join("");
  const MSG = `<p class="mk-note" data-msg aria-live="polite"></p>`;
  // Канвас беттегі шын еніне сай салынады (телефонда жазуы кішіреймейді), айқын пиксельмен; түстер беттің тақырыбынан
  function canvas(cv) {
    const r = window.devicePixelRatio || 1;
    if (!cv.dataset.w) { cv.dataset.w = cv.width; cv.dataset.h = cv.height; }
    const W = cv.clientWidth || +cv.dataset.w, H = Math.max(Math.min(210, W), Math.round(W * cv.dataset.h / cv.dataset.w)), pw = Math.round(W * r), ph = Math.round(H * r);
    if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
    const g = cv.getContext("2d");
    g.setTransform(r, 0, 0, r, 0, 0);
    const cs = getComputedStyle(cv), css = (k, d) => cs.getPropertyValue(k).trim() || d;
    return { g, W, H, ink: cs.color || "#222", acc: css("--fs-a", "#15803d"), amber: css("--fs-b", "#b45309"), red: css("--fs-r", "#b91c1c"), soft: css("--a", "#86efac") };   // түсіндірмедегі (S.legend) түстер: түнгі тақырыпта да бірдей
  }
  // Терезенің ені не тақырып (жарық / түнгі) ауысса, сурет қайта салынады
  function live(cv, redraw) {
    let w = 0;
    if (window.ResizeObserver) new ResizeObserver(() => { if (cv.clientWidth && cv.clientWidth !== w) { w = cv.clientWidth; redraw(); } }).observe(cv);
    if (window.MutationObserver) new MutationObserver(redraw).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const m = window.matchMedia && matchMedia("(prefers-color-scheme: dark)"); if (m && m.addEventListener) m.addEventListener("change", redraw);
  }
  /* Қаланың картасы: ені беттегі шын енімен бірдей, сондықтан телефонда да жазуы 12 px, ал түйін саусаққа сияды. Жазулар сызыққа,
     түйінге және бір-біріне жабысқан орынды өзі айналып өтеді. Қайтарады: түйіннің орны p(n), түйін саны at(n), көшенің саны mid(i). */
  function plan(XY, E, W) {
    const NS = Object.keys(XY), xs = NS.map((n) => XY[n][0]), x0 = Math.min(...xs), x1 = Math.max(...xs), put = [];
    const p = (n) => [28 + (XY[n][0] - x0) / (x1 - x0 || 1) * (W - 56), XY[n][1]];
    const seg = (q, a, b) => { const [dx, dy] = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy); };
    const free = (q) => q[0] < 12 || q[0] > W - 12 || q[1] < 12 || q[1] > 238 ? -1
      : Math.min(...NS.map((n) => Math.hypot(q[0] - p(n)[0], q[1] - p(n)[1]) - 14), ...E.map(([u, w]) => seg(q, p(u), p(w))), ...put.map((o) => Math.hypot(q[0] - o[0], q[1] - o[1]) - 8), 14);
    const best = (qs) => { const v = qs.map(free), q = qs[v.indexOf(Math.max(...v))]; put.push(q); return q; };
    const at = {}, mid = [];
    NS.forEach((n) => { const [x, y] = p(n); at[n] = best(Array.from({ length: 16 }, (_, k) => [x + 27 * Math.sin(k * Math.PI / 8), y + 27 * Math.cos(k * Math.PI / 8)])); });
    E.forEach(([u, w], i) => {
      const [a, b] = [p(u), p(w)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / L, ny = (a[0] - b[0]) / L;
      mid[i] = best([0.5, 0.42, 0.58, 0.34, 0.66].flatMap((t) => [12, -12].map((d) => [a[0] + (b[0] - a[0]) * t + nx * d, a[1] + (b[1] - a[1]) * t + ny * d])));
    });
    return { p, at, mid };
  }
  const frame = (g, P, W, H, ink) => { g.clearRect(0, 0, W, H); g.strokeStyle = ink; g.globalAlpha = 0.35; g.lineWidth = 1; g.strokeRect(P, P, W - 2 * P, H - 2 * P); g.globalAlpha = 1; g.fillStyle = ink; g.font = "12px Inter, sans-serif"; };
  const line = (g, pts, color, w, dash) => { g.strokeStyle = color; g.lineWidth = w; g.setLineDash(dash || []); g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); g.setLineDash([]); };
  const opt = (v, t) => `<option value="${v}">${t}</option>`;
  // Жүгірткі: саны мен бірлігі бірге тұрады, экран оқу құралы да бірлігімен оқиды
  const slider = (root, name, text) => { root.querySelector(`[data-o="${name}"]`).textContent = text; root.querySelector(`input[type=range][name="${name}"]`).setAttribute("aria-valuetext", text); };

  // ================================================================ 1. Бағдаршам
  T.traffic = (root, h) => {
    const D = h.DATA, LAM = D.lam || [0.25, 0.15], S0 = D.sat || 0.5, L = D.lost || 4, PED = D.ped || 15, goal = D.goal || [20, 10];
    let st = h.get("traffic", null);
    if (!st || typeof st !== "object") st = { c: 60, g: 26, ok: false };
    root.innerHTML = `<div class="fs-lab"><div><canvas class="fs-cv" width="520" height="300" role="img" aria-label="Екі бағыттағы кезек ұзындығы, бірінші 10 минут"></canvas>
        ${S.legend([["a", "Солтүстік-оңтүстік"], ["b", "Шығыс-батыс"], ["ref", `Мақсат: ${dec(goal[1], 0)} көлік`]])}${MSG}</div>
      <div class="fs-ctl"><p class="fs-goal">Мақсат: орташа күту ≤ ${dec(goal[0], 0)} с, ең ұзын кезек ≤ ${dec(goal[1], 0)} көлік, әр жасыл ≥ ${PED} с</p>
        <label><span>Цикл ұзындығы</span><select name="c">${(D.cycles || []).map((c) => opt(c, c + " с")).join("")}</select></label>
        <label><span>Солтүстік-оңтүстік жасылы <output data-o="g"></output></span><input type="range" name="g" min="5" max="60" step="1"></label>
        <p class="mk-note" data-ew></p><p class="mk-big" data-st aria-live="polite"></p></div></div>`;
    const cv = root.querySelector("canvas"), sc = root.querySelector("[name=c]"), sg = root.querySelector("[name=g]");
    const sim = (C, gns) => {
      const gew = C - 2 * L - gns, q = [0, 0], tr = [[], []];
      let area = 0, mx = 0, arr = 0;
      for (let t = 0; t < (D.t || 3600); t++) {
        const ph = t % C, green = [ph < gns, gns + L <= ph && ph < gns + L + gew];
        for (let i = 0; i < 2; i++) {
          q[i] += LAM[i]; arr += LAM[i];
          if (green[i]) q[i] -= Math.min(q[i], S0);
          area += q[i]; mx = Math.max(mx, q[i]);
          if (t < 600) tr[i].push(q[i]);
        }
      }
      return { delay: area / arr, mx, end: q[0] + q[1], tr, gew };
    };
    // Бағыттың кезегі сағат бойы өсе ме: бір циклде өтетін көлік сол циклде келетіннен аз болса, өседі
    const jam = (C, g) => [g, C - 2 * L - g].map((x, i) => S0 * x < LAM[i] * C - EPS);
    const tried = h.tries(root, "traffic", [
      ["60 секундтық циклді қалдырып, екі бағыттың да кезегі өспейтін жасыл уақытты тап.", (x) => x.C === 60 && !x.jam.some(Boolean), "Екі ағынға бірге 48 с жасыл керек, ал бұл циклде 52 с бар: артығы 4 с қана, сондықтан дұрыс аралық өте тар."],
      ["Кезек өспейтін, жаяу жүргінші де үлгеретін, бірақ орташа күту 25 секундтан асатын қиылыс құр.", (x) => !x.jam.some(Boolean) && x.ped && x.r.delay > 25, "Қиылыс келген көліктің бәрін өткізеді, ал жүргізуші бәрібір ұзақ күтеді: сыйымдылық пен күту - екі бөлек көрсеткіш, біреуін жақсартсаң, екіншісі нашарлауы мүмкін."],
      ["Кезек өсіп жатсын, бірақ жасылды бар болғаны 1 секунд жылжытсаң, екі бағыт та тынышталсын.", (x) => x.jam.some(Boolean) && [-1, 1].some((d) => !jam(x.C, x.g + d).some(Boolean)), "Шектің бойында 1 секунд бәрін шешеді: 60 с циклде әр айналымда жарты көлік үлгермей қалса, сағат соңында 30 көлік жиналады."],
    ]);
    const limits = () => { const C = +sc.value; sg.max = String(C - 2 * L - 5); if (+sg.value > C - 2 * L - 5) sg.value = String(C - 2 * L - 5); };
    const run = (save) => {
      const C = +sc.value, gns = +sg.value, r = sim(C, gns);
      const ped = gns >= PED && r.gew >= PED, okD = r.delay <= goal[0] + EPS, okQ = r.mx <= goal[1] + EPS, ok = ped && okD && okQ, J = jam(C, gns);
      slider(root, "g", gns + " с");
      root.querySelector("[data-ew]").textContent = `Шығыс-батыс жасылы: ${r.gew} с. Сары және бос уақыт: ${2 * L} с.`;
      root.querySelector("[data-st]").innerHTML = nb(`күту <span class="${okD ? "fs-ok" : "fs-no"}">${dec(r.delay, 1)} с</span> · ең ұзын кезек <span class="${okQ ? "fs-ok" : "fs-no"}">${dec(r.mx, 1)}</span> · жаяу жүргінші <span class="${ped ? "fs-ok" : "fs-no"}">${ped ? "өтеді" : "үлгермейді"}</span>`);
      say(root, ok ? "Мақсатқа жеттің: қиылыс тұрақты, жаяу жүргінші де қауіпсіз." :
        J.some(Boolean) ? `${J[0] && J[1] ? "Екі бағыттың да" : J[0] ? "Солтүстік-оңтүстік" : "Шығыс-батыс"} жасылы келетін көлікке жетпейді: кезек сағат бойы өседі. Сағат соңындағы кезек: ${dec(r.end, 0)} көлік.` :
          !ped ? `Кезек өспейді, бірақ бір бағыттың жасылы ${PED} секундтан қысқа: жаяу жүргінші жолдан өтіп үлгермейді.` :
            !okD ? "Кезек өспейді, бірақ көлік орта есеппен мақсаттағыдан ұзақ күтеді." : "Кезек өспейді, бірақ қызыл кезінде мақсаттағыдан ұзын болып жиналады.");
      const { g, W, H, ink, acc, amber, red } = canvas(cv), P = 30, top = Math.max(12, Math.ceil(Math.max(...r.tr[0], ...r.tr[1]) / 5) * 5);
      const sx = (t) => P + t / 600 * (W - 2 * P), sy = (v) => H - P - v / top * (H - 2 * P);
      frame(g, P, W, H, ink); g.fillText("кезек, көлік", 4, P - 10); g.fillText("0", 16, H - P + 4); g.fillText(String(top), 10, P + 12);
      g.textAlign = "right"; g.fillText("10 мин", W - P, H - 10); g.textAlign = "left";
      line(g, [[P, sy(goal[1])], [W - P, sy(goal[1])]], red, 1.5, [3, 3]);
      line(g, r.tr[0].map((v, t) => [sx(t), sy(v)]), acc, 2.5); line(g, r.tr[1].map((v, t) => [sx(t), sy(v)]), amber, 2, [6, 4]);
      tried({ C, g: gns, r, ped, jam: J });
      if (save) { st = { c: C, g: gns, ok: !!st.ok || ok }; h.put("traffic", st); }
    };
    sc.value = String((D.cycles || []).includes(st.c) ? st.c : 60); limits(); sg.value = String(st.g); limits();
    sc.addEventListener("change", () => { limits(); run(true); });
    sg.addEventListener("input", () => run(false));
    sg.addEventListener("change", () => run(true));
    run(false); live(cv, () => run(false));
  };

  // ================================================================ 2. Күн станциясы
  T.solar = (root, h) => {
    const D = h.DATA, LOAD = D.load || [], SUN = D.sun || [], WEEK = D.week || [], C = D.cost || [0, 0, 0], goal = D.goal || [0.15, 0], EFF = D.eff || 0.9;
    let st = h.get("solar", null);
    if (!st || typeof st !== "object") st = { pv: 80, bat: 0, save: 0, ok: false };
    root.innerHTML = `<div class="fs-lab"><div><canvas class="fs-cv" width="560" height="300" role="img" aria-label="Апта бойы тұтыну, күн өндірісі және батарея заряды"></canvas>
        ${S.legend([["c", "Тұтыну, кВт"], ["a", "Күн панелі, кВт"], ["b", "Батарея заряды (жоғарғы шегі - толық)"]])}${MSG}</div>
      <div class="fs-ctl"><p class="fs-goal">Мақсат: аптада желіден алу ≤ ${dec(goal[0] * 100, 0)}%, бюджет ≤ ${dec(goal[1] / 1e6, 0)} млн ₸</p>
        <label><span>Күн панелі</span><select name="pv">${(D.pv || []).map((v) => opt(v, v + " кВт")).join("")}</select></label>
        <label><span>Батарея</span><select name="bat">${(D.bat || []).map((v) => opt(v, v ? v + " кВт·сағ" : "жоқ")).join("")}</select></label>
        <label style="display:flex;gap:10px;align-items:center;padding:6px 0"><input type="checkbox" name="save" style="flex:none"> Тиімділік шарасы: жүктеме −${dec((D.save || 0) * 100, 0)}%, ${dec(C[2] / 1e6, 0)}\u00a0млн\u00a0₸</label>
        <p class="mk-big" data-st aria-live="polite"></p></div></div>`;
    const cv = root.querySelector("canvas"), sp = root.querySelector("[name=pv]"), sb = root.querySelector("[name=bat]"), ss = root.querySelector("[name=save]");
    const sim = (pv, bat, save) => {
      const load = LOAD.map((x) => x * (1 - (D.save || 0) * save));
      let soc = 0, imp = 0, left = 0, hours = [];
      for (let wk = 0; wk < 2; wk++) {
        imp = 0; left = 0; hours = [];
        WEEK.forEach((f) => {
          for (let hr = 0; hr < 24; hr++) {
            const sun = pv * SUN[hr] * f, net = sun - load[hr];
            let gr = 0;
            if (net >= 0) { const ch = bat ? Math.min(net, (bat - soc) / EFF) : 0; soc += ch * EFF; left += net - ch; }
            else { const dis = Math.min(-net, soc); soc -= dis; gr = -net - dis; }
            imp += gr; hours.push([load[hr], sun, soc, gr]);
          }
        });
      }
      return { share: imp / (load.reduce((a, b) => a + b, 0) * WEEK.length), hours, imp, left };
    };
    const tried = h.tries(root, "solar", [
      ["Батарея қоспай, желіден алуды 33%-дан төмен түсіріп көр.", (x) => !x.bat && x.r.share < 0.33, "Панель түнде өндірмейді: батареясыз ең үлкен панельмен де желіден алу 31%-дан төмен түспейді. Сол ақшаға панель мен батареяны бірге алып, салыстыр."],
      ["Батареяны бір саты үлкейтсең де, желіден алу мүлде өзгермейтін жоба тап.", (x) => { const b = (D.bat || []).find((v) => v > x.bat); return x.bat > 0 && b > 0 && Math.abs(sim(x.pv, b, x.sv).share - x.r.share) < 1e-6; }, "Батарея энергия өндірмейді: панельдің артығы түгел сыйып тұрса не желіден онсыз да ештеңе алынбаса, қосымша орын бос қалады."],
      ["Тиімділік шарасынсыз желіден алуды 15%-ға дейін түсір, сосын бағасына қара.", (x) => !x.sv && x.r.share <= goal[0] + EPS, "Шарасыз ең арзан жолдың бағасы - 39,2 млн ₸: бюджетке 0,2 млн ₸ жетпейді. Енді шараны қосып, жобаны қайта жина."],
    ]);
    const run = (save) => {
      const pv = +sp.value, bat = +sb.value, sv = ss.checked ? 1 : 0, r = sim(pv, bat, sv), cost = pv * C[0] + bat * C[1] + sv * C[2], over = cost - goal[1];
      const ok = r.share <= goal[0] + 1e-12 && cost <= goal[1];
      root.querySelector("[data-st]").innerHTML = nb(`желіден <span class="${r.share <= goal[0] + 1e-12 ? "fs-ok" : "fs-no"}">${dec(r.share * 100, 1)}%</span> (${dec(r.imp, 0)} кВт·сағ) · баға <span class="${cost <= goal[1] ? "fs-ok" : "fs-no"}">${dec(cost / 1e6, 1)} млн ₸</span>`);
      const note = ok ? "Мақсатқа жеттің: мектеп аптасына керек энергияның көбін өзі өндіреді." :
        (over > EPS ? `Бюджеттен асқаны: ${dec(over / 1e6, 1)} млн ₸. ` : "Бюджетке сыяды, бірақ желіден алу әлі көп. ") +
        (r.left >= 0.5 ? `Панельдің ${dec(r.left, 0)} кВт·сағ энергиясы түсте артылып, пайдаланылмай қалды.` : "Панельдің артық энергиясы жоқ: өндірілгеннің бәрі мектепте қалады.");
      say(root, note);
      const { g, W, H, ink, acc, amber } = canvas(cv), P = 30, n = r.hours.length, top = Math.max(30, ...r.hours.map((x) => x[1])) * 1.05, btop = Math.max(bat, 1);
      const sx = (i) => P + i / (n - 1) * (W - 2 * P), sy = (v) => H - P - v / top * (H - 2 * P), sb2 = (v) => H - P - v / btop * (H - 2 * P);
      frame(g, P, W, H, ink); g.fillText("кВт", 4, P - 10); g.fillText("0", 16, H - P + 4); g.fillText(String(Math.floor(top)), 6, P + 12);
      g.textAlign = "center"; WEEK.forEach((f, d) => { g.fillText(f < 1 ? "бұлт" : `${d + 1}-күн`, sx(d * 24 + 12), H - 10); }); g.textAlign = "left";
      g.fillStyle = acc; g.globalAlpha = 0.22; g.beginPath(); g.moveTo(sx(0), sy(0)); r.hours.forEach((x, i) => g.lineTo(sx(i), sy(x[1]))); g.lineTo(sx(n - 1), sy(0)); g.fill(); g.globalAlpha = 1;
      line(g, r.hours.map((x, i) => [sx(i), sy(x[1])]), acc, 1.5);
      g.globalAlpha = 0.7; line(g, r.hours.map((x, i) => [sx(i), sy(x[0])]), ink, 1.5); g.globalAlpha = 1;
      if (bat) line(g, r.hours.map((x, i) => [sx(i), sb2(x[2])]), amber, 2, [6, 4]);
      tried({ pv, bat, sv, r, cost });
      if (save) { st = { pv, bat, save: sv, ok: !!st.ok || ok }; h.put("solar", st); }
    };
    if ((D.pv || []).includes(st.pv)) sp.value = String(st.pv);
    if ((D.bat || []).includes(st.bat)) sb.value = String(st.bat);
    ss.checked = !!st.save;
    [sp, sb, ss].forEach((el) => el.addEventListener("change", () => run(true)));
    run(false); live(cv, () => run(false));
  };

  // ================================================================ 3. Орбита
  T.orbit = (root, h) => {
    const D = h.DATA, MU = D.mu || 398600.4418, R = D.r || 6378.137, TK = D.tasks || [];
    let st = h.get("orbit", null);
    if (!st || typeof st.ans !== "object" || !st.ans) st = { alt: 400, ans: {}, ok: false };
    const LO = 200, HI = 36000, hFrom = (s) => Math.round(LO * Math.pow(HI / LO, s / 1000)), sFrom = (a) => Math.round(1000 * Math.log(a / LO) / Math.log(HI / LO));
    let alt = Math.round(Math.min(HI, Math.max(LO, Number(st.alt) || 400)));
    root.innerHTML = `<div class="fs-lab"><div><canvas class="fs-cv" width="420" height="420" role="img" aria-label="Жер және спутниктің орбитасы масштабпен"></canvas><p class="mk-note" data-now aria-live="polite"></p></div>
      <div class="fs-ctl"><p class="fs-goal">Мақсат: төрт есептің жауабы ${dec(1, 0)}% дәлдікпен (геостационар биіктігі - 0,5%)</p>
        <label><span>Биіктік <output data-o="s"></output></span><input type="range" name="s" min="0" max="1000" step="1"></label>
        ${h.field("alt", "Немесе дәл санын жаз, км", dec(400), "number")}<p class="mk-note" data-lim aria-live="polite" hidden></p>
        <p class="mk-big" data-st aria-live="polite"></p></div></div>
      <h3>Миссия: төрт есеп</h3><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,18rem),1fr));gap:0 18px">
        ${TK.map((t, i) => `<label class="mk-f"><span>${i + 1}. ${h.esc(t.t)}</span><input name="a${i}" type="text" inputmode="decimal" autocomplete="off" maxlength="20" placeholder="${h.esc(t.u)}"><small data-r></small></label>`).join("")}</div>
      <p class="mk-cta"><button type="button" class="btn" data-check>Тексеру</button></p>${MSG}`;
    const cv = root.querySelector("canvas"), rs = root.querySelector("[name=s]"), ra = root.querySelector("[name=alt]"), note = root.querySelector("[data-lim]");
    const orb = (a) => { const r = R + a, Tp = 2 * Math.PI * Math.sqrt(r ** 3 / MU); return { a, Tp, v: Math.sqrt(MU / r), n: 86400 / Tp, ms: 2 * a / 300 }; }, LEO = orb(400);
    const tried = h.tries(root, "orbit", [
      ["Спутник тәулігіне 6 реттен аз айналсын, бірақ сигналдың барып-келуі 50 мс-тан аспасын.", (x) => x.n < 6 && x.ms <= 50 + EPS, "Биіктеген сайын спутник аспанда ұзағырақ көрінеді, бірақ сигнал кешігеді: әр орбита - осы екеуінің арасындағы ымыра."],
      ["Периоды 400 км-дегіден дәл екі есе ұзақ орбитаны тап (1% дәлдікпен).", (x) => near(x.Tp, 2 * LEO.Tp, 0.01), "Биіктік шамамен 11 есе өсті, ал Жер центрінен қашықтық 1,6 есе ғана: период биіктікке емес, осы қашықтыққа тәуелді."],
      ["Жылдамдықты 400 км-дегі жылдамдықтың дәл жартысына түсір (1% дәлдікпен).", (x) => near(x.v, LEO.v / 2, 0.01), "Жылдамдық қашықтықтың квадрат түбіріне қарай кемиді: оны екі есе азайту үшін Жер центрінен төрт есе алыстау керек."],
    ]);
    const draw = () => {
      const x = orb(alt), r = R + alt, km = dec(alt, 0) + " км";
      slider(root, "s", km);
      root.querySelector("[data-st]").textContent = nb(`Период ${x.Tp < 7200 ? dec(x.Tp / 60, 1) + " мин" : dec(x.Tp / 3600, 2) + " сағ"} · жылдамдық ${dec(x.v, 2)} км/с · тәулігіне ${dec(x.n, 2)} айналым · сигнал барып-келуі ${dec(x.ms, 1)} мс`);
      say(root, near(x.Tp, 86164, 0.01) ? "Геостационар орбитаның маңы: период Жердің өз айналуына тең дерлік, бірақ сигнал ширек секундқа жуық кешігеді."
        : alt <= 2000 ? "Төмен орбита: сигнал тез жетеді, бірақ спутник бір қаланың үстінен бірнеше минутта өтіп кетеді."
          : "Орта орбита: сигнал төменгідегіден кешірек жетеді, есесіне спутник аспанда ұзағырақ көрінеді.", "[data-now]");
      const { g, W, H, acc, soft } = canvas(cv), cx = W / 2, cy = H / 2, k = (W / 2 - 16) / Math.max(r, R * 1.6);
      g.clearRect(0, 0, W, H);
      g.fillStyle = soft; g.beginPath(); g.arc(cx, cy, R * k, 0, 7); g.fill();
      g.fillStyle = "#14532d"; g.font = "700 13px Inter, sans-serif"; g.textAlign = "center"; g.fillText("Жер", cx, cy + 4); g.textAlign = "left";
      g.strokeStyle = acc; g.lineWidth = 2; g.setLineDash([5, 4]); g.beginPath(); g.arc(cx, cy, r * k, 0, 7); g.stroke(); g.setLineDash([]);
      const a = -Math.PI / 4; g.fillStyle = acc; g.beginPath(); g.arc(cx + r * k * Math.cos(a), cy + r * k * Math.sin(a), 6, 0, 7); g.fill();
      tried(x);
    };
    const tell = (t) => { note.textContent = t; note.hidden = !t; ra.setAttribute("aria-invalid", String(!!t)); };
    const keep = () => { st.alt = alt; h.put("orbit", st); };
    rs.value = String(sFrom(alt)); ra.value = dec(alt, 0);
    rs.addEventListener("input", () => { alt = hFrom(+rs.value); ra.value = dec(alt, 0); tell(""); draw(); });
    rs.addEventListener("change", keep);
    ra.addEventListener("input", () => {
      const v = S.num(ra.value.replace(/км\s*$/iu, ""));
      if (v === null) { tell(ra.value.trim() ? `Биіктікті санмен жаз. Әзірге есепте ${dec(alt, 0)} км.` : ""); return; }
      alt = Math.round(Math.min(HI, Math.max(LO, v)));
      tell(v < LO || v > HI ? `Биіктік ${dec(LO, 0)} км мен ${dec(HI, 0)} км аралығында болсын. Есепте ${dec(alt, 0)} км.` : "");
      rs.value = String(sFrom(alt)); draw(); keep();
    });
    ra.addEventListener("change", () => { ra.value = dec(alt, 0); tell(""); });
    const ins = TK.map((_, i) => root.querySelector(`[name=a${i}]`));
    ins.forEach((inp, i) => { inp.value = ["string", "number"].includes(typeof st.ans[i]) ? st.ans[i] : ""; inp.addEventListener("input", () => { st.ans[i] = inp.value.slice(0, 20); h.put("orbit", st); }); });
    const check = (save) => {
      let right = 0;
      TK.forEach((t, i) => {
        const inp = ins[i], raw = inp.value.trim(), v = S.num(raw), good = v !== null && near(v, t.a, t.tol), box = inp.closest(".mk-f"), r = box.querySelector("[data-r]");
        st.ans[i] = inp.value.slice(0, 20); if (good) right++;
        box.classList.remove("is-ok", "is-no"); r.className = "";
        if (raw) { box.classList.add(good ? "is-ok" : "is-no"); r.className = good ? "fs-ok" : "fs-no"; }
        r.textContent = !raw ? (save ? "Жауабы жазылмаған" : "") : good ? "✓ Дұрыс" : v === null ? "Тек сан жаз, бірлігін жазба" : "✗ Әлі емес";
      });
      say(root, right === TK.length ? "Төрт есеп те дұрыс. Миссия орындалды." : `${right} / ${TK.length} дұрыс. Радиус Жердің центрінен өлшенетінін ұмытпа.`);
      if (save) { st.ok = !!st.ok || right === TK.length; h.put("orbit", st); }
    };
    root.querySelector("[data-check]").addEventListener("click", () => check(true));
    ins.forEach((x) => x.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); check(true); } }));
    if (ins.some((x) => x.value.trim())) check(false);
    draw(); live(cv, draw);
  };

  // ================================================================ 4. Айдын көлі
  T.lake = (root, h) => {
    const D = h.DATA, goal = D.goal || [0.9, 0.01], MEMO = D.memo || [], MIN = D.min || 8;
    let st = h.get("lake", null);
    if (!st || typeof st !== "object") st = { d: 0, r: 0, g: 0, memo: {}, ok: false };
    if (typeof st.memo !== "object" || !st.memo) st.memo = {};
    const pc = (x) => dec(x * 100, 0) + "%";
    root.innerHTML = `<div class="fs-lab"><div><canvas class="fs-cv" width="520" height="300" role="img" aria-label="Айдын көлінің көлемі 20 жыл бойы"></canvas>
        ${S.legend([["a", "Таңдаған саясатың"], ["c", "Ештеңе өзгермесе"], ["ref", `Мақсат: ${dec(goal[0] * D.v0, 0)} км³`]])}${MSG}</div>
      <div class="fs-ctl"><p class="fs-goal">Мақсат: 20-жылы көлем ≥ ${pc(goal[0])}, бюджет ≤ ${D.budget} млрд ₸, сұраныстың өсуі ≥ ${pc(goal[1])}/жыл</p>
        <label><span>Тамшылатып суару (егістіктің үлесі)</span><select name="d">${(D.drip || []).map((v, i) => opt(i, `${pc(v)} · ${D.costD[i]} млрд ₸`)).join("")}</select></label>
        <label><span>Қала суын қайта пайдалану</span><select name="r">${(D.reuse || []).map((v, i) => opt(i, `${pc(v)} · ${D.costR[i]} млрд ₸`)).join("")}</select></label>
        <label><span>Су сұранысының жылдық өсуі</span><select name="g">${(D.grow || []).map((v, i) => opt(i, pc(v))).join("")}</select></label>
        <p class="mk-big" data-st aria-live="polite"></p></div></div>
      <h3>Қала кеңесіне жазба</h3>
      ${MEMO.map(([k, q]) => `<label class="mk-f"><span>${h.esc(k)}: ${h.esc(q)}</span><textarea name="m-${h.esc(k)}" rows="2" maxlength="2000"></textarea><small data-w="${h.esc(k)}"></small></label>`).join("")}
      <p class="mk-cta"><button type="button" class="btn" data-copy>Көшіру</button></p>`;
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
    const tried = h.tries(root, "lake", [
      ["Бір теңге де жұмсамай, 20-жылы көлде 40 км³-ден көп су қалдыр.", (x) => !x.cost && x.end > 40, "Тегін болып көрінеді, бірақ модельде экономика да өспей қалады. Оның үстіне көл бәрібір кішірейеді: өзен азайып барады."],
      ["10-жылы көл бастапқы 50 км³-ден үлкен, ал 20-жылы 45 км³-ден кіші болатын саясат тап.", (x) => x.V[9] > D.v0 && x.end < 45, "Алғашқы он жылда бұл саясат жеңіске ұқсайды. Сұраныс жыл сайын өсіп, артық суды кейін жеп қояды: ерте қуануға болмайды."],
      ["Сұранысты 2%-бен өсіріп отырып, 20-жылғы көлемді бюджет ішінде 90%-дан асыр.", (x) => x.g > 0.0199 && x.end >= goal[0] * D.v0 && x.cost <= D.budget, "Бар ақша егістікке кетті: алынатын судың 80%-ы сонда, сондықтан әр теңгенің үнемі де сонда көп."],
    ]);
    const memoOk = () => MEMO.every(([k]) => h.words(sel(`m-${k}`).value) >= MIN);
    const run = (save) => {
      const di = +sel("d").value, ri = +sel("r").value, gi = +sel("g").value;
      const d = D.drip[di], r = D.reuse[ri], g = D.grow[gi], V = model(d, r, g), base = model(0, 0, D.grow[0]), cost = D.costD[di] + D.costR[ri];
      const end = V[V.length - 1] / D.v0, pol = end >= goal[0] && cost <= D.budget && g >= goal[1];
      MEMO.forEach(([k]) => {
        const n = h.words(sel(`m-${k}`).value), el = root.querySelector(`[data-w="${k}"]`);
        el.textContent = n >= MIN ? `✓ ${n} сөз` : `${n} сөз, кемінде ${MIN} керек`; el.className = n >= MIN ? "fs-ok" : "";
      });
      const ok = pol && memoOk();
      const lack = goal[0] * D.v0 - V[V.length - 1];
      root.querySelector("[data-st]").innerHTML = nb(`10-жылы ${pc(V[9] / D.v0)} (${dec(V[9], 1)} км³) · 20-жылы <span class="${end >= goal[0] ? "fs-ok" : "fs-no"}">${pc(end)}</span> (${dec(V[V.length - 1], 1)} км³) · баға <span class="${cost <= D.budget ? "fs-ok" : "fs-no"}">${cost} млрд ₸</span> · өсу <span class="${g >= goal[1] ? "fs-ok" : "fs-no"}">${pc(g)}</span>`);
      say(root, ok ? "Саясат пен жазба дайын. Миссия орындалды." : pol ? `Саясат мақсатқа жетті. Енді жазбаның әр бөліміне кемінде ${MIN} сөз жаз.` : "Әлі емес. " + [
        lack > 0 && `20-жылы мақсатқа ${dec(lack, 1)} км³ су жетпейді.`, cost > D.budget && `Бюджеттен асқаны: ${cost - D.budget} млрд ₸.`,
        g < goal[1] && `Экономиканың өсуі талаптан төмен (≥ ${pc(goal[1])}).`].filter(Boolean).join(" "));
      const { g: c, W, H, ink, acc, red } = canvas(cv), P = 32, top = D.v0 * 1.4;
      const sx = (y) => P + y / D.years * (W - 2 * P), sy = (v) => H - P - v / top * (H - 2 * P);
      frame(c, P, W, H, ink); c.fillText("км³", 6, P - 10); c.fillText("0", 18, H - P + 4); c.fillText(String(D.v0), 11, sy(D.v0) + 4);
      c.textAlign = "center"; [0, 5, 10, 15, 20].forEach((y) => c.fillText(y === 20 ? "20-жыл" : String(y), sx(y) - (y === 20 ? 8 : 0), H - P + 16)); c.textAlign = "left";
      line(c, [[P, sy(goal[0] * D.v0)], [W - P, sy(goal[0] * D.v0)]], red, 1.5, [3, 3]);
      c.globalAlpha = 0.45; line(c, [[sx(0), sy(D.v0)], ...base.map((v, y) => [sx(y + 1), sy(v)])], ink, 2); c.globalAlpha = 1;
      line(c, [[sx(0), sy(D.v0)], ...V.map((v, y) => [sx(y + 1), sy(v)])], acc, 3);
      tried({ V, end: V[V.length - 1], g, cost });
      if (save) {
        const memo = {}; MEMO.forEach(([k]) => { memo[k] = sel(`m-${k}`).value.slice(0, 2000); });
        st = { d: di, r: ri, g: gi, memo, ok: !!st.ok || ok }; h.put("lake", st);
      }
    };
    ["d", "r", "g"].forEach((n) => { const el = sel(n); if (el.options[st[n]]) el.value = String(st[n]); el.addEventListener("change", () => run(true)); });
    MEMO.forEach(([k]) => { const el = sel(`m-${k}`); el.value = typeof st.memo[k] === "string" ? st.memo[k] : ""; el.addEventListener("input", () => run(true)); });
    h.copyBtn(root.querySelector("[data-copy]"), () => {
      const di = +sel("d").value, ri = +sel("r").value, gi = +sel("g").value;
      return `Айдын көлі: саясат туралы жазба\nТамшылатып суару: ${pc(D.drip[di])}; қала суын қайта пайдалану: ${pc(D.reuse[ri])}; сұраныстың өсуі: ${pc(D.grow[gi])}/жыл\n` +
        MEMO.map(([k]) => `${k}: ${sel(`m-${k}`).value.trim()}`).join("\n");
    });
    run(false); live(cv, () => run(false));
  };

  // ================================================================ 2-модуль (future_m2.py): SIR моделі және жол желісі
  T.sir = (root, h) => {
    const D = h.DATA, N = D.n || 1e6, I0 = D.i0 || 10, DAYS = D.days || 730, GO = D.goal || 10000, B = D.base || { beta: 0.3, gamma: 0.1, v: 0 };
    const F = [["beta", "β, байланыс/күн", 0.1, 0.5, 0.01, ""], ["gamma", "γ, сауығу/күн", 0.05, 0.25, 0.01, ""], ["v", "Вакцинация", 0, 90, 1, "%"]];
    const st0 = rec(h, "sir"), sv = st0.v && typeof st0.v === "object" ? st0.v : {};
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
    root.innerHTML = `<div class="fs-lab"><div><div data-i></div>${S.legend([["a", "Бір мезгілде ауыратындар, мың адам"], ["ref", "Аурухананың шегі"]])}${MSG}
        <div data-chart></div>${S.legend([["c", "S - жұқтыруы мүмкін"], ["a", "I - ауырып жүр"], ["b", "R - сауыққан не вакцинацияланған"]])}</div><div class="fs-ctl">
        ${F.map(([k, t, a, b, s]) => S.range(k, t, a, b, s, v[k], "")).join("")}
        <p class="fs-btns"><button type="button" data-base>Базалық сценарий</button></p><ul class="fs-kv" data-kv aria-live="polite"></ul></div></div>
      <h3>Миссия: алты тапсырма</h3><div data-tasks></div>`;
    const ins = [...root.querySelectorAll("input[type=range]")], day = (t) => (t ? dec(t, 0) + "-күн" : "0");
    const tried = h.tries(root, "sir", [
      ["Вакцинациясыз, R0 = 3 күйінде қалсын, бірақ шың 100-күннен кейін келсін.", (x) => !x.v && Math.abs(x.R0 - 3) < 0.02 && x.r.pday > 100, "Шыңның биіктігі өзгерген жоқ дерлік: оны R0 белгілейді. Ал β мен γ-ны бірге азайтсаң, сол эпидемия баяуырақ өтеді."],
      ["γ = 0,1 қалсын, вакцинация 40%-дан аспасын, бірақ аурухана толып кетпесін.", (x) => Math.abs(x.gamma - 0.1) < 0.001 && x.v <= 40 && x.r.peak < GO, "Екі шара бірін-бірі жеңілдетеді: байланыс азайған сайын керек вакцинация үлесі де азаяды."],
      ["Аурухана ешқашан толмасын, бірақ екі жылда тұрғындардың 20%-дан көбі ауырып шықсын.", (x) => x.r.peak < GO && x.r.tot / N > 0.2, "Қисықты жайпақтату ауруды жоймайды: ауыратын адам аз емес, бірақ олар бір мезгілде келмейді, сондықтан орын жетеді."],
    ]);
    const calc = () => {
      ins.forEach((i) => { v[i.name] = Number(i.value); slider(root, i.name, i.name === "v" ? dec(v.v, 0) + "%" : dec(v[i.name], 2)); });
      const r = run(v.beta, v.gamma, v.v / 100), R0 = v.beta / v.gamma, pc = (k) => r.hs.filter((_, i) => i % 5 === 0).map((x) => [x[0], x[k] / N * 100]);
      root.querySelector("[data-chart]").innerHTML = S.chart([{ d: pc(1), cls: "c" }, { d: pc(2), cls: "a" }, { d: pc(3), cls: "b" }],
        { x0: 0, x1: DAYS, y0: 0, y1: 100, fy: (t) => t + "%", fx: day }, "S, I, R екі жылда, тұрғындардың пайызымен");
      const top = Math.max(GO * 1.5, r.peak * 1.1), kt = top < 40000 ? 1 : 0, I2 = r.hs[DAYS][2];
      root.querySelector("[data-i]").innerHTML = S.chart([{ d: r.hs.filter((_, i) => i % 2 === 0).map((x) => [x[0], x[2]]), cls: "a" }],
        { x0: 0, x1: DAYS, y0: 0, y1: top, fy: (t) => dec(t / 1000, kt), fx: day }, "Бір мезгілде ауыратындар, мың адаммен, және аурухананың шегі",
        (sx, sy) => `<line class="ref" x1="${sx(0)}" x2="${sx(DAYS)}" y1="${sy(GO)}" y2="${sy(GO)}"/>`);
      say(root, r.pday === 0 ? "Эпидемия өспейді: әр науқас ауруды орта есеппен бір адамға да жұқтырып үлгермейді."
        : r.pday === DAYS ? `Науқас саны екі жыл бойы өсіп, шыңына әлі жеткен жоқ: соңғы күні ${dec(I2, 0)} адам ауырып жүр.`
        : (r.peak < GO ? `Аурухана үлгереді: шыңда бос қалатын орын - ${dec(GO - r.peak, 0)}.` : r.peak < 2 * GO ? `Аурухана толып кетеді: шыңда ${dec(r.peak - GO, 0)} науқасқа орын жетпейді.` : `Шыңда науқас саны аурухана шегінен ${dec(r.peak / GO, 1)} есе көп: орынның бәрі толады.`)
          + (I2 > I0 ? ` Екінші жылдың соңында да ${dec(I2, 0)} адам ауырып жүр: эпидемия әлі біткен жоқ.` : ""));
      root.querySelector("[data-kv]").innerHTML = kvl([["R0 = β/γ", dec(R0, 2)], ["Ұжымдық иммунитет шегі", R0 > 1 ? dec((1 - 1 / R0) * 100, 1) + "%" : "эпидемия өспейді"],
        ["Шың", r.pday ? `${dec(r.peak, 0)} адам, ${r.pday}-күн${r.pday === DAYS ? " (әлі өсіп жатыр)" : ""}` : "шың жоқ"], ["Екі жылда ауырғандар", dec(r.tot / N * 100, 1) + "%"],
        ["Аурухана (≤ " + dec(GO, 0) + ")", r.peak < GO ? "үлгереді ✓" : "толып кетеді"]]);
      tried({ beta: v.beta, gamma: v.gamma, v: v.v, R0, r });
      h.put("sir", Object.assign(rec(h, "sir"), { v: Object.assign({}, v) }));
    };
    ins.forEach((i) => i.addEventListener("input", calc));
    root.querySelector("[data-base]").addEventListener("click", () => { ins.forEach((i) => { i.value = i.name === "v" ? (B.v || 0) * 100 : B[i.name]; }); calc(); });
    calc();
    S.tasks(root.querySelector("[data-tasks]"), h, "sir", hinted(h.DATA.tasks, ["β-ны γ-ға бөл", "алдымен 1/R0-ді тап, сосын айырманы пайызға айналдыр", "«Базалық сценарий» батырмасын басып, кестеден шыңның күнін оқы",
      "базалық сценарийдегі шыңды 1\u00a0000-ға бөл", "базалық сценарийде кестенің «Екі жылда ауырғандар» жолын қара", "β = 0,3, γ = 0,1 күйінде вакцинацияны 1%-дан көтеріп, аурухана алғаш үлгерген үлесті тап"]), { done: "Басқармаға жауап дайын" });
  };

  T.route = (root, h) => {
    const XY = h.DATA.nodes || {}, E = h.DATA.edges || [], NS = Object.keys(XY).sort();
    const st = rec(h, "route");
    let src = NS.includes(st.src) ? st.src : h.DATA.from || "A", dst = NS.includes(st.dst) ? st.dst : h.DATA.to || "F";
    const closed = new Set(Array.isArray(st.closed) ? st.closed.filter((i) => Number.isInteger(i) && i >= 0 && i < E.length) : []);
    // Дейкстра: тең қашықтықта түйін атауы бойынша (Python heapq-тегідей), көршілер атауы бойынша сұрыпталған
    const dij = (s, off) => {
      const adj = {}; NS.forEach((n) => { adj[n] = []; });
      E.forEach(([u, w, c], i) => { if (!(off || closed).has(i)) { adj[u].push([w, c]); adj[w].push([u, c]); } });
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
    root.innerHTML = `<div class="fs-lab"><div><div data-map></div><p class="mk-note">Көшенің үстіндегі сан - сол көшенің минуты, түйіннің жанындағы жуан сан - бастаудан ең қысқа қашықтық.</p>${MSG}</div><div class="fs-ctl"><div class="fs-kv">${sel("src", src)}${sel("dst", dst)}</div>
        <p><b>Көшелер</b> (батырма не сызбадағы сызық көшені жабады, қайта басса - ашады)</p><div class="fs-btns" role="group" aria-label="Көшені жабу">${E.map(([u, w, c], i) => `<button type="button" data-e="${i}">${u}-${w} · ${c} мин</button>`).join("")}</div>
        <ul class="fs-kv" data-kv aria-live="polite"></ul></div></div>
      <h3>Миссия: алты тапсырма</h3><div data-tasks></div>`;
    const trip = (off) => { const d = dij(src, new Set(off)).dist[dst]; return d === undefined ? Infinity : d; };   // жабық көшелер тізімімен сапар уақыты
    const AF = (x) => x.src !== x.dst && "AF".includes(x.src) && "AF".includes(x.dst);
    const tried = h.tries(root, "route", [
      ["A мен F арасын мүлде үз, бірақ мүмкіндігінше аз көше жап.", (x) => AF(x) && x.now === Infinity && x.off.length <= 2, "Станциядан үш көше шығады, ал екі көше жабылса болды, аурухана қол жетпейтін жерде қалады: желінің осалдығы соңында екен."],
      ["Сегіз көшені жапсаң да, A мен F арасы 26 минут болып қалсын.", (x) => AF(x) && x.now === 26 && x.off.length >= 8, "Бүгінгі сапар үш көшеге ғана сүйенеді. Бірақ қалған сегізін керексіз деме: үшеуінің бірі жабылса, айналма жол солардан құралады."],
      ["Екі көшені жап: бірге жапқандағы кешігу жеке-жеке кешігулердің қосындысынан көп болсын, бірақ жол қалсын.", (x) => x.off.length === 2 && x.now < Infinity && x.now - x.free > trip([x.off[0]]) + trip([x.off[1]]) - 2 * x.free, "Бірінші көше жабылғанда екіншісі айналма жол еді. Екі жөндеуді қатар бастасаң, қосалқы жолдың өзі жоғалады."],
    ]);
    let mapW = 0, pl = null;
    const draw = () => {
      const r = dij(src), on = new Set(), off = [...closed].sort((a, b) => a - b), free = trip([]), now = dst in r.dist ? r.dist[dst] : Infinity;
      let p = null;
      if (dst in r.dist) { p = [dst]; while (p[p.length - 1] !== src) p.push(r.prev[p[p.length - 1]]); p.reverse(); for (let i = 1; i < p.length; i++) on.add([p[i - 1], p[i]].sort().join()); }
      const box = root.querySelector("[data-map]"), W = Math.max(280, Math.round(box.clientWidth || 560) - 2);
      if (W !== mapW) { mapW = W; pl = plan(XY, E, W); }
      const halo = "paint-order:stroke;stroke:var(--bg);stroke-width:4px", tx = ([x, y]) => `x="${x.toFixed(1)}" y="${(y + 4.5).toFixed(1)}" text-anchor="middle"`;
      box.innerHTML = `<svg class="fs-svg" viewBox="0 0 ${W} 250" role="img" aria-label="Қаланың жол желісі: ${p ? "ең қысқа жол " + p.join("-") : "жол жоқ"}">` +
        E.map(([u, w, c], i) => { const [x1, y1] = pl.p(u), [x2, y2] = pl.p(w), k = closed.has(i) ? "off" : on.has([u, w].sort().join()) ? "on" : "";
          return `<line class="edge ${k}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/><line data-l="${i}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="transparent" stroke-width="22" style="cursor:pointer"/><text style="pointer-events:none;${halo}" ${tx(pl.mid[i])}>${c}</text>`; }).join("") +
        NS.map((n) => { const [x, y] = pl.p(n); return `<circle class="node" cx="${x}" cy="${y}" r="15"/><text class="nl" x="${x}" y="${y + 4.5}" text-anchor="middle">${n}</text>` +
          (n in r.dist ? `<text ${tx(pl.at[n])} style="pointer-events:none;font-weight:800;${halo}">${r.dist[n]}</text>` : ""); }).join("") + `</svg>`;
      root.querySelectorAll("[data-e]").forEach((b) => { const i = +b.dataset.e, x = closed.has(i), [u, w, c] = E[i]; b.setAttribute("aria-pressed", String(x)); b.textContent = `${x ? "✕ " : ""}${u}-${w} · ${c} мин`; });
      say(root, src === dst ? "Бастауы мен соңы бір түйін: жүретін жол жоқ, екеуін бөлек таңда." : now === Infinity ? "Желі бөлініп қалды: бұл екі түйіннің арасын ешбір ашық көше жалғамайды."
        : now > free ? `Көшелер жабылғалы бұл сапар ${now - free} мин ұзарды: жедел жәрдем айналма жолмен жүреді.`
          : off.length ? "Сапар ұзарған жоқ: жабылған көше бұл жолға керек емес екен." : `Көшелердің бәрі ашық, сапар ${now} мин. Бір көшені жауып көр: жедел жәрдем айналма жол таба ала ма?`);
      root.querySelector("[data-kv]").innerHTML = kvl([["Ең қысқа жол", p ? `${p.join("-")}: ${r.dist[dst]} мин` : "жол жоқ: желі бөлініп қалды"], ["Бекіту реті", r.order.join(", ")],
        ["Жабық көшелер", off.length ? off.map((i) => E[i][0] + "-" + E[i][1]).join(", ") : "жоқ"]]);
      tried({ src, dst, off, free, now });
      h.put("route", Object.assign(rec(h, "route"), { src, dst, closed: off }));
    };
    root.querySelector("[data-src]").addEventListener("change", (e) => { src = e.target.value; draw(); });
    root.querySelector("[data-dst]").addEventListener("change", (e) => { dst = e.target.value; draw(); });
    const toggle = (i) => { if (closed.has(i)) closed.delete(i); else closed.add(i); draw(); };
    root.querySelectorAll("[data-e]").forEach((b) => b.addEventListener("click", () => toggle(+b.dataset.e)));
    root.querySelector("[data-map]").addEventListener("click", (e) => { const i = e.target.getAttribute("data-l"); if (i !== null) toggle(+i); });
    draw();
    if (window.ResizeObserver) new ResizeObserver(([e]) => { if (e.contentRect.width && Math.abs(Math.max(280, Math.round(e.contentRect.width) - 2) - mapW) > 3) draw(); }).observe(root.querySelector("[data-map]"));
    S.tasks(root.querySelector("[data-tasks]"), h, "route", hinted(h.DATA.tasks, ["көшелердің бәрін аш, бастауы A, соңы F болсын", "көшелердің бәрін ашып, A мен F арасындағы қалың сызықты қара", "бастауы A болсын, сосын «Бекіту ретін» A-дан бастап сана",
      "басқа көшелерді ашып, C-E көшесін ғана жап", "төрт көшенің әрқайсысын жеке жауып, сапар неше минутқа ұзарғанын салыстыр", "Дейкстра бекітілген түйінге қайта орала ма? Соны ойлан"]), { done: "Әкімдікке ұсыныс дайын" });
  };

  // ================================================================ 3-модуль (future_m3.py): энергия желісі және электр көлігін зарядтау
  T.grid = (root, h) => {
    const D = h.DATA, LD = D.load || [], SN = D.sun || [], WD = D.wind || [], EF = D.eff || 0.9, B0 = D.base || { pv: 150, wind: 60, cap: 200, pw: 50 };
    const F = [["pv", "Күн станциясы", 0, 300, 10, "МВт"], ["wind", "Жел станциясы", 0, 150, 10, "МВт"], ["cap", "Батареяның сыйымдылығы", 0, 400, 20, "МВт·сағ"],
      ["pw", "Батареяның қуаты", 0, 100, 10, "МВт"]];
    const st = rec(h, "grid");
    const v = Object.assign({}, B0);
    F.forEach(([k, , a, b]) => { const x = Number(st[k]); if (isFinite(x) && x >= a && x <= b) v[k] = x; });
    // future_m3.grid_run-мен бірдей сағаттық баланс
    const run = (pv, wind, cap, pw) => {
      let soc = 0, imp = 0, cur = 0;
      const rows = [];
      for (let t = 0; t < 24; t++) {
        const g = pv * SN[t] + wind * WD[t], d = g - LD[t], i0 = imp, c0 = cur;
        if (d >= 0) { const c = Math.min(d, pw, (cap - soc) / EF); soc += c * EF; cur += d - c; } else { const x = Math.min(-d, pw, soc); soc -= x; imp += -d - x; }
        rows.push([t, g, soc, imp - i0, cur - c0]);
      }
      return { imp, cur, soc, rows };
    };
    root.innerHTML = `<div class="fs-lab"><div><div data-chart></div>${S.legend([["c", "Жүктеме, МВт"], ["a", "Күн мен жел, МВт"], ["b", "Батареяның заряды, МВт·сағ"]])}${MSG}</div><div class="fs-ctl">
        ${F.map(([k, t, a, b, st]) => S.range(k, t, a, b, st, v[k], "")).join("")}
        <p class="fs-btns"><button type="button" data-base>Базалық жоба</button><button type="button" data-nobat>Батареясыз</button></p>
        <ul class="fs-kv" data-kv aria-live="polite"></ul></div></div>
      <h3>Миссия: алты тапсырма</h3><div data-tasks></div>`;
    const ins = [...root.querySelectorAll("input[type=range]")], tot = LD.reduce((a, b) => a + b, 0);
    const tried = h.tries(root, "grid", [
      ["Батареясыз жаңартылатын үлесті 75%-дан асыр. Тасталған энергияны да бақылап отыр.", (x) => !(x.cap && x.pw) && x.part > 75, "Екі станцияны да ең үлкен қылсаң, үлес 89,3%-да тоқтайды, ал өндірілгеннің 43%-ы тасталады."],
      ["Күн станциясын мүлде өшіріп, желіден алуды 900 МВт·сағ-тан төмен түсір.", (x) => !x.pv && x.r.imp < 900, "150 МВт жел мен 150 МВт күн тәулігіне шамалас энергия береді. Бірақ батареясыз жел болса, желіден 895 МВт·сағ алынады, ал күн болса - 1\u00a0180: жел түнде де соғады."],
      ["Ештеңе тасталмайтын (0,0 МВт·сағ), бірақ жаңартылатын үлесі 90%-дан асатын аудан құр.", (x) => x.r.cur < 0.05 && x.part > 90, "Базалық батарея да жеткілікті екен: 120 МВт күн мен 150 МВт жел 95%-ға жеткізеді. Бәрін станциялардың қоспасы шешті."],
    ]);
    const calc = () => {
      ins.forEach((i) => { v[i.name] = Number(i.value); slider(root, i.name, `${dec(v[i.name], 0)} ${F.find(([k]) => k === i.name)[5]}`); });
      const r = run(v.pv, v.wind, v.cap, v.pw), top = Math.max(140, ...r.rows.map((x) => x[1]), ...r.rows.map((x) => x[2])) * 1.05;
      root.querySelector("[data-chart]").innerHTML = S.chart([{ d: LD.map((x, t) => [t, x]), cls: "c" }, { d: r.rows.map((x) => [x[0], x[1]]), cls: "a" },
        { d: r.rows.map((x) => [x[0], x[2]]), cls: "b" }], { x0: 0, x1: 24, y0: 0, y1: Math.ceil(top / 40) * 40, fy: (t) => dec(t, 0), fx: (t) => dec(t, 0) + ":00", xt: [0, 6, 12, 18, 24] },
        "Тәуліктің 24 сағаты: жүктеме, жаңартылатын өндіріс және батареяның заряды");
      const gen = r.rows.reduce((a, x) => a + x[1], 0), part = 100 * (1 - r.imp / tot), peak = (k) => r.rows.reduce((a, x) => (x[k] > a[k] ? x : a)), mi = peak(3), mc = peak(4);
      const half = !v.cap !== !v.pw ? `${v.cap ? "Батареяның қуаты" : "Батареяның сыйымдылығы"} 0 болғандықтан, ол жұмыс істемейді. ` : "";
      say(root, half + (r.imp < 0.05 ? "Аудан бұл тәулікте желіден ештеңе алмады." : `Желіден ең көп алынатын сағат - ${mi[0]}:00 (${dec(mi[3], 1)} МВт).`)
        + (r.cur < 0.05 ? " Тасталған энергия жоқ." : ` Ең көп тасталатын сағат - ${mc[0]}:00 (${dec(mc[4], 1)} МВт).`));
      root.querySelector("[data-kv]").innerHTML = kvl([["Тәуліктік тұтыну", `${dec(tot, 0)} МВт·сағ`], ["Күн мен жел өндірді", `${dec(gen, 1)} МВт·сағ`],
        ["Желіден алынды", `${dec(r.imp, 1)} МВт·сағ`], ["Тасталды (curtailment)", `${dec(r.cur, 1)} МВт·сағ`],
        ["Жаңартылатын үлес", `${dec(part, 2)}%`], ["Тәулік соңындағы заряд", `${dec(r.soc, 1)} МВт·сағ`]]);
      tried({ ...v, r, part });
      h.put("grid", Object.assign(rec(h, "grid"), { pv: v.pv, wind: v.wind, cap: v.cap, pw: v.pw }));
    };
    const setv = (o) => { ins.forEach((i) => { if (o[i.name] !== undefined) i.value = o[i.name]; }); calc(); };
    ins.forEach((i) => i.addEventListener("input", calc));
    root.querySelector("[data-base]").addEventListener("click", () => setv(B0));
    root.querySelector("[data-nobat]").addEventListener("click", () => setv({ cap: 0, pw: 0 }));
    calc();
    S.tasks(root.querySelector("[data-tasks]"), h, "grid", hinted(D.tasks, ["кестедегі «Тәуліктік тұтыну» жолын қара", "күн станциясын 150-ге, желді 0-ге қойып, «Күн мен жел өндірді» жолын оқы", "«Базалық жоба», сосын «Батареясыз» батырмасын басып, желіден алынғанын оқы",
      "«Базалық жоба», сосын «Батареясыз» батырмасын басып, тасталғанын оқы", "«Базалық жоба» батырмасын басып, желіден алынғанын оқы", "базалық жобадағы жаңартылатын үлесті екі ондық таңбамен жаз"]), { done: "Әкімдікке энергия жоспары дайын" });
  };

  T.ev = (root, h) => {
    const D = h.DATA, BL = D.base_load || [], E = D.ev || {}, ARR = E.arr || [], NEED = E.need || 15, P = E.p || 7, LIM = E.lim || 2500;
    const CARS = ARR.reduce((a, x) => a + x[1], 0), tariff = (t) => (t >= 7 && t <= 22 ? E.day || 30 : E.night || 15);
    const F = [["share", "Ақылды көліктер", 0, 100, 10, "%"], ["start", "Түнгі терезенің басталуы", 0, 23, 1, ""], ["len", "Терезенің ұзақтығы", Math.ceil(NEED / P), 10, 1, "сағ"]];   // одан қысқа терезеде 7 кВт зарядтағыш 15 кВт·сағ беріп үлгермейді
    const st = rec(h, "ev");
    const v = { share: E.share || 0, start: E.start === undefined ? 22 : E.start, len: E.len || 8 };
    F.forEach(([k, , a, b]) => { const x = Number(st[k]); if (Number.isInteger(x) && x >= a && x <= b) v[k] = x; });
    // future_m3.ev_load-пен бірдей
    const evl = (share, start, len) => {
      const ld = new Array(24).fill(0);
      ARR.forEach(([h0, n]) => { const n2 = n * (1 - share / 100); let rem = NEED, t = h0; while (rem > 1e-9) { const e = Math.min(P, rem); ld[t % 24] += n2 * e; rem -= e; t++; } });
      for (let k = 0; k < len; k++) ld[(start + k) % 24] += CARS * share / 100 * NEED / len;
      return ld;
    };
    root.innerHTML = `<div class="fs-lab"><div><div data-chart></div>${S.legend([["c", "Үйлер, кВт"], ["a", "Үйлер мен көліктер, кВт"], ["ref", "Трансформатордың шегі"]])}${MSG}</div><div class="fs-ctl">
        ${F.map(([k, t, a, b, s]) => S.range(k, t, a, b, s, v[k], "")).join("")}
        <p class="mk-note">${nb(`${CARS} көлік, әрқайсысына ${NEED} кВт·сағ, зарядтағыш ${P} кВт: бір көлікке кемінде ${Math.ceil(NEED / P)} сағаттық терезе керек. Трансформатор ${dec(LIM, 0)} кВт. Тариф: 07:00-23:00 ${E.day || 30} ₸, түнде ${E.night || 15} ₸.`)}</p>
        <ul class="fs-kv" data-kv aria-live="polite"></ul></div></div>
      <h3>Миссия: алты тапсырма</h3><div data-tasks></div>`;
    const ins = [...root.querySelectorAll("input[type=range]")];
    const FULL = CARS * NEED * (E.day || 30);   // бәрі күндізгі тарифпен зарядталғандағы құн
    const tried = h.tries(root, "ev", [
      ["Барлық көлік ақылды болсын, трансформатор да шыдасын, бірақ энергия құны 180\u00a0000 ₸ күйінде қалсын.", (x) => x.share === 100 && x.pk <= LIM && x.cost >= FULL - 0.5, "Шың мен құн - екі бөлек мақсат. Жүктемені тарату трансформаторды құтқарады, ал тариф тек сағатқа қарайды."],
      ["Барлық көлік ақылды болсын, энергия да арзандасын, бірақ трансформатор бәрібір шыдамасын.", (x) => x.share === 100 && x.cost < FULL - 0.5 && x.pk > LIM + EPS, "Бәрі қысқа терезеге жиналса, шың жоғалмайды, басқа сағатқа көшеді. Сондықтан ақылды жүйе зарядтың уақытын ғана емес, таралуын да басқарады."],
      ["Шыңды 1\u00a0250 кВт-тан төмен түсіретін зарядтау жоспарын тап.", (x) => x.pk < 1250, "Шың үйлердің өз шыңынан 100 кВт қана биік: 400 көлік үйлер аз тұтынатын сағаттарға сыйды, жаңа трансформатор керек болмады."],
    ]);
    const calc = () => {
      ins.forEach((i) => { v[i.name] = Number(i.value); });
      slider(root, "share", v.share + "%"); slider(root, "start", v.start + ":00"); slider(root, "len", v.len + " сағ");
      const ld = evl(v.share, v.start, v.len), totl = BL.map((b, t) => b + ld[t]), pk = Math.max(...totl), ph = totl.findIndex((x) => x > pk - 0.5);
      const cost = ld.reduce((a, e, t) => a + e * tariff(t), 0), energy = ld.reduce((a, b) => a + b, 0), top = Math.max(LIM, pk) * 1.1;
      root.querySelector("[data-chart]").innerHTML = S.chart([{ d: BL.map((b, t) => [t, b]), cls: "c" }, { d: totl.map((x, t) => [t, x]), cls: "a" }],
        { x0: 0, x1: 24, y0: 0, y1: Math.ceil(top / 1000) * 1000, fy: (t) => dec(t, 0), fx: (t) => dec(t, 0) + ":00", xt: [0, 6, 12, 18, 24] }, "Ауданның сағаттық жүктемесі және трансформатордың шегі",
        (sx, sy) => `<line class="ref" x1="${sx(0)}" x2="${sx(24)}" y1="${sy(LIM)}" y2="${sy(LIM)}"/>`);
      const cars = ld[ph];
      say(root, `Шың сағаты - ${ph}:00: үйлер ${dec(BL[ph], 0)} кВт, көліктер ${dec(cars, 0)} кВт. ` + (pk > LIM + EPS ? `Трансформатордан асқаны: ${dec(pk - LIM, 0)} кВт.`
        : `Трансформатор шыдайды, қоры: ${dec(LIM - pk, 0)} кВт.`));
      root.querySelector("[data-kv]").innerHTML = kvl([["Көліктердің энергиясы", `${dec(energy, 0)} кВт·сағ`], ["Шың", `${dec(pk, 0)} кВт, ${ph}:00`],
        ["Трансформатор", `${dec(100 * pk / LIM, 1)}% ${pk <= LIM + EPS ? "✓ шектен аспайды" : "✗ артық жүктеме"}`], ["Бір түнгі энергия құны", `${dec(cost, 0)} ₸`]]);
      tried({ ...v, pk, cost });
      h.put("ev", Object.assign(rec(h, "ev"), { share: v.share, start: v.start, len: v.len }));
    };
    ins.forEach((i) => i.addEventListener("input", calc));
    calc();
    S.tasks(root.querySelector("[data-tasks]"), h, "ev", hinted(D.tasks, ["көлік санын бір көлікке керек энергияға көбейт", "бір көлікке керек энергияны зарядтағыштың қуатына бөл", "ақылды көліктерді 0%-ға қойып, шыңды оқы",
      "бақыланбайтын зарядтың шыңын 2\u00a0500-ге бөліп, пайызға айналдыр", "ақылды көліктерді 100%-ға, терезені 22:00-ге, ұзақтығын 8 сағатқа қой", "бір түнгі құнды екі рет оқы: ақылды көлік 0% және 100% (22:00, 8 сағат), сосын айырмасын тап"]), { done: "Энергия компаниясына ұсыныс дайын" });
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
